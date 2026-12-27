// Dónde buscar ofertas y descuentos: cerca de los comercios de la casa, de donde se está o de un punto del mapa.
import { useState } from 'react';
import Mapa from './Mapa.jsx';
import { Boton, BotonGrande, C, Elegir, Icono, Nota, Opcion, alto, texto } from './ui.jsx';
import { tr } from '../lib/idioma.js';

export const KM = [1, 3, 5, 10, 20];
const DONDE = { comercios: 'Cerca de mis comercios', gps: 'Cerca de donde estoy', mapa: 'Cerca de un lugar del mapa' };
const LEJOS = { lat: -34.6037, lng: -58.3816, lejos: true }; // si no hay de dónde partir, el mapa abre alejado

export function Zona({ pref, inicio, onUbicacion, onCambiar }) {
  const [abierta, setAbierta] = useState(false);
  const [modo, setModo] = useState(pref.modo);
  const [km, setKm] = useState(pref.km);
  const [centro, setCentro] = useState(null);
  const [mira, setMira] = useState(null);
  const [sinMapa, setSinMapa] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [falla, setFalla] = useState('');

  const abrir = () => { setModo(pref.modo); setKm(pref.km); setCentro(null); setMira(null); setSinMapa(false); setFalla(''); setAbierta(true); if (pref.modo === 'mapa') situar(); };
  const situar = async () => {
    const c = (pref.modo === 'mapa' && pref.zona) || inicio || await onUbicacion().catch(() => LEJOS);
    setMira(c);
    setCentro(c);
  };
  const elegir = m => { setModo(m); setFalla(''); if (m === 'mapa' && !centro) situar(); };
  const guardar = async () => {
    if (buscando) return;
    setBuscando(true);
    setFalla('');
    try {
      await onCambiar({ modo, km, pos: modo === 'mapa' ? mira : null });
      setAbierta(false);
    } catch (e) {
      console.warn('[zona]', e.message);
      setFalla([1, 2, 3].includes(e.code) ? tr('No pudimos ubicarte. Revisá el permiso de ubicación o elegí un lugar del mapa.') : tr('No pudimos buscar en esa zona. Revisá la conexión y probá de nuevo.'));
    }
    setBuscando(false);
  };

  if (!abierta) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <span style={{ color: C.acentoTexto, flex: 'none' }}><Icono n="pin" s={20} /></span>
        <span style={{ flex: 1, minWidth: 0, font: texto(400, 15, 1.35) }}>{tr('{0}, hasta {1} km', tr(DONDE[pref.modo]), pref.km)}</span>
        <Boton onClick={abrir} etiqueta={tr('Cambiar la zona')} style={{ minHeight: 44, padding: '0 8px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>{tr('Cambiar')}</Boton>
      </div>
    );
  }
  return (
    <section aria-label={tr('Zona')} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 14, borderBottom: `1px solid ${C.linea}` }}>
      <div role="radiogroup" aria-label={tr('Dónde buscar')}>
        {Object.entries(DONDE).map(([id, t], i) => <Opcion key={id} elegida={modo === id} primera={!i} onElegir={() => elegir(id)}>{tr(t)}</Opcion>)}
      </div>
      {modo === 'mapa' && !sinMapa && (
        <>
          <div data-sin-arrastre="" style={{ position: 'relative', isolation: 'isolate', height: alto(150, 30, 280), borderRadius: 22, overflow: 'hidden', background: C.fondo, boxShadow: C.hundido }}>
            {centro && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate' }}>
                <Mapa centro={centro} zoom={centro.lejos ? 10 : 13} etiqueta={tr('Mapa para elegir la zona. Se mueve también con las flechas del teclado.')} locales={NADA} onMover={setMira} onFalla={() => setSinMapa(true)} />
              </div>
            )}
            <span aria-hidden="true" className="mira"><Icono n="pin" s={40} /></span>
          </div>
          <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{tr('Mové el mapa hasta que la marca quede en la zona, por ejemplo la de tu trabajo.')}</Nota>
        </>
      )}
      {modo === 'mapa' && sinMapa && <div role="alert" style={{ font: texto(600, 15, 1.35), color: C.error }}>{tr('No pudimos abrir el mapa. Revisá la conexión.')}</div>}
      <div>
        <div style={{ font: texto(600, 15), marginBottom: 4 }}>{tr('Hasta cuántos kilómetros')}</div>
        <Elegir nombre={tr('Hasta cuántos kilómetros')} valor={km} onElegir={setKm} lista={KM.map(k => [k, String(k)])} />
      </div>
      {falla && <div role="alert" style={{ font: texto(600, 15, 1.35), color: C.error }}>{falla}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <BotonGrande secundario onClick={() => setAbierta(false)} style={{ flex: 'none', width: 'auto' }}>{tr('Cancelar')}</BotonGrande>
        <BotonGrande disabled={buscando || (modo === 'mapa' && (!mira || sinMapa))} onClick={guardar} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{buscando ? tr('Buscando…') : tr('Buscar acá')}</BotonGrande>
      </div>
      {modo === 'mapa' && <Nota style={{ fontSize: 12, lineHeight: 1.35 }}>{tr('OpenStreetMap recibe la zona que mirás para mandar el mapa, sin tus datos.')}</Nota>}
    </section>
  );
}
const NADA = [];
