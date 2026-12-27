import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icono } from './ui.jsx';
import { tr } from '../lib/idioma.js';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mapa de OpenStreetMap con un pin por local. La lista de abajo ofrece lo mismo sin tocar el mapa.
export default function Mapa({ yo, centro, zoom = 16, etiqueta = tr('Mapa de locales cercanos. Los mismos locales están en la lista de abajo.'), locales, elegido, onElegir, onMover, onFalla }) {
  const caja = useRef(null);
  const m = useRef(null); // { L, mapa, pines }
  const avisos = useRef({});
  avisos.current = { onElegir, onMover, onFalla };
  const [listo, setListo] = useState(false);
  const [pines, setPines] = useState([]);

  useEffect(() => {
    let vivo = true, mapa = null;
    import('../lib/leaflet.js').then(L => {
      if (!vivo) return;
      mapa = L.map(caja.current, { zoomControl: false, attributionControl: true, zoomAnimation: !quieto(), fadeAnimation: !quieto() }).setView([centro.lat, centro.lng], zoom);
      mapa.attributionControl.setPrefix(false);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, className: 'calles', attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>',
      }).addTo(mapa);
      mapa.on('moveend', () => { const c = mapa.getCenter(); avisos.current.onMover({ lat: c.lat, lng: c.lng }, mapa.getZoom()); });
      m.current = { L, mapa };
      setListo(true);
    }).catch(e => { console.error('[mapa]', e); if (vivo) avisos.current.onFalla(); });
    return () => { vivo = false; m.current = null; if (mapa) mapa.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!listo || !yo) return;
    const { L, mapa } = m.current;
    const punto = L.circleMarker([yo.lat, yo.lng], { radius: 8, className: 'yo', interactive: false }).addTo(mapa);
    return () => { if (m.current) punto.remove(); };
  }, [listo, yo]);

  useEffect(() => {
    if (!listo) return;
    m.current.mapa.setView([centro.lat, centro.lng], undefined, { animate: !quieto() });
  }, [listo, centro]);

  useEffect(() => {
    if (!listo) return;
    const { L, mapa } = m.current;
    const nuevos = locales.map(l => {
      const el = document.createElement('div');
      el.className = 'pin';
      const pin = L.marker([l.lat, l.lng], { icon: L.divIcon({ html: el, className: '', iconSize: [44, 44], iconAnchor: [22, 22] }), keyboard: false, title: l.nombre })
        .on('click', () => avisos.current.onElegir(l.id)).addTo(mapa);
      return { l, el, pin };
    });
    setPines(nuevos);
    return () => { if (m.current) nuevos.forEach(p => p.pin.remove()); };
  }, [listo, locales]);

  useEffect(() => {
    for (const { l, el, pin } of pines) {
      const si = l.id === elegido;
      el.classList.toggle('elegido', si);
      el.classList.toggle('propio', !!l.propio);
      pin.setZIndexOffset(si ? 2000 : l.propio ? 1000 : 0);
      if (si && m.current && !m.current.mapa.getBounds().pad(-0.12).contains(pin.getLatLng())) m.current.mapa.panTo(pin.getLatLng(), { animate: !quieto() });
    }
  }, [pines, elegido]);

  return (
    <>
      <div ref={caja} role="region" aria-label={etiqueta} style={{ position: 'absolute', inset: 0 }} />
      {pines.map(({ l, el }) => createPortal(<span><Icono n={l.icono} s={18} /></span>, el, l.id))}
    </>
  );
}
