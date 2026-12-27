import { useLayoutEffect, useRef } from 'react';
import { animar } from '../lib/animar.js';
import { BotonIcono, C, Icono, texto } from './ui.jsx';
import { tr } from '../lib/idioma.js';

// "Comprando" es más largo que "Lista": se reparten la misma mitad, así el escáner queda en el centro.
const LUGAR = { lista: 0.76, comprando: 1.24 };
const ICONOS = { lista: 'lista', comprando: 'carro', gasto: 'gasto', ajustes: 'ajustes' };

// Cada ícono hace su propio gesto al elegirlo.
const GESTOS = {
  lista: partes => partes.slice(0, 3).forEach((p, i) => {
    p.style.transformOrigin = '9px 0';
    animar(p, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 280, { delay: i * 60, fill: 'backwards' });
  }),
  comprando: (_, svg) => animar(svg, [{ transform: 'translateX(-8px) rotate(-6deg)' }, { transform: 'translateX(2px) rotate(3deg)' }, { transform: 'none' }], 420),
  gasto: partes => partes.forEach((p, i) => {
    p.style.transformOrigin = '0 20px';
    animar(p, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 320, { delay: i * 60, fill: 'backwards' });
  }),
  ajustes: partes => partes.slice(-2).forEach((p, i) => animar(p, [{ transform: `translateX(${i ? 6 : -6}px)` }, { transform: 'none' }], 380)),
};

export default function TabBar({ tabs, enCarrito, onScan }) {
  const nav = useRef(null);
  const previo = useRef(null);
  const contados = useRef(enCarrito);
  const activa = tabs.find(t => t.activa).id;

  useLayoutEffect(() => {
    const boton = nav.current.querySelector('[aria-current]');
    const antes = previo.current;
    previo.current = boton;
    if (!antes || antes === boton) return;
    const a = antes.getBoundingClientRect(), b = boton.getBoundingClientRect();
    animar(boton.querySelector('.pastilla'), [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], 360);
    const svg = boton.querySelector('svg');
    GESTOS[activa]([...svg.children], svg);
  }, [activa]);

  useLayoutEffect(() => {
    if (enCarrito > contados.current) {
      animar(nav.current.querySelector('.carrito'), [{ transform: 'none' }, { transform: 'translateY(2px) scale(1.14)' }, { transform: 'none' }], 320);
    }
    contados.current = enCarrito;
  }, [enCarrito]);

  const items = tabs.map(t => {
    const cuenta = t.id === 'comprando' && enCarrito > 0 ? enCarrito : 0;
    return (
      <button key={t.id} type="button" onClick={t.onPick} aria-current={t.activa ? 'page' : undefined}
        aria-label={cuenta ? tr('{0}, {1} en el carrito', t.name, cuenta) : undefined}
        style={{ position: 'relative', flex: `${LUGAR[t.id] || 1} 1 0`, minWidth: 0, minHeight: 52, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, cursor: 'pointer', color: t.activa ? C.acentoTexto : C.gris, font: texto(t.activa ? 600 : 500, 13, 1.2), fontSize: 'clamp(12px, 3.5vw, 13px)' }}>
        {t.activa && <span aria-hidden="true" className={t.id === 'comprando' ? 'pastilla larga' : 'pastilla'} />}
        <span className={t.id === 'comprando' ? 'carrito' : undefined} style={{ position: 'relative', zIndex: 1 }}>
          <Icono n={ICONOS[t.id]} s={24} />
          {cuenta > 0 && <span aria-hidden="true" className="cuenta">{cuenta}</span>}
        </span>
        <span style={{ position: 'relative', zIndex: 1 }}>{t.name}</span>
      </button>
    );
  });
  items.splice(2, 0, (
    <div key="escanear" className="escanear" style={{ position: 'relative', zIndex: 2, flex: 'none', width: 78, display: 'flex', justifyContent: 'center' }}>
      <BotonIcono n="codigo" s={30} lado={70} onClick={onScan} etiqueta={tr('Escanear producto')}
        style={{ background: C.acento, color: C.sobreAcento, border: `5px solid ${C.tarjeta}`, marginTop: -26 }} />
    </div>
  ));
  return (
    <nav ref={nav} className="pestanas" aria-label={tr('Secciones')} style={{ flex: 'none', position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', background: C.tarjeta, borderRadius: '26px 26px 0 0', padding: '4px 6px max(6px, calc(env(safe-area-inset-bottom, 0px) - 8px))', boxShadow: `inset 0 1px 0 rgba(255,255,255,.12), 0 -1px 2px rgba(20,25,32,.05), 0 -6px 20px rgba(20,25,32,.08)` }}>
      {items}
    </nav>
  );
}
