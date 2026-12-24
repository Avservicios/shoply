import { BotonIcono, C, Icono, texto } from './ui.jsx';

const ICONOS = { lista: 'lista', comprando: 'carro', gasto: 'gasto', ajustes: 'ajustes' };

export default function TabBar({ tabs, onScan }) {
  const items = tabs.map(t => (
    <button key={t.id} type="button" onClick={t.onPick} aria-current={t.activa ? 'page' : undefined}
      style={{ flex: 1, minWidth: 0, minHeight: 56, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer', color: t.activa ? C.acentoTexto : C.gris, font: texto(t.activa ? 600 : 500, 13, 1.2), fontSize: 'clamp(12px, 3.5vw, 13px)' }}>
      <Icono n={ICONOS[t.id]} s={26} />
      {t.name}
    </button>
  ));
  items.splice(2, 0, (
    <div key="escanear" style={{ flex: 'none', width: 78, display: 'flex', justifyContent: 'center' }}>
      <BotonIcono n="codigo" s={30} lado={74} onClick={onScan} etiqueta="Escanear producto"
        style={{ background: C.acento, color: C.sobreAcento, border: `5px solid ${C.tarjeta}`, marginTop: -36 }} />
    </div>
  ));
  return (
    <nav aria-label="Secciones" style={{ flex: 'none', position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', background: C.tarjeta, borderRadius: '26px 26px 0 0', padding: '8px 6px calc(env(safe-area-inset-bottom, 0px) + 10px)', boxShadow: '0 -4px 18px rgba(46,54,67,.08)' }}>
      {items}
    </nav>
  );
}
