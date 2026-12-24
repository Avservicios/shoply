// Piezas visuales compartidas por todas las pantallas.
// Cada color es una variable de styles.css, así cambia con el tema y el modo.
export const C = Object.fromEntries([
  'texto', 'gris', 'borde', 'error', 'fondo', 'tarjeta',
  'campo', 'linea', 'pista', 'acento', 'sobreAcento', 'acentoTexto',
  'acentoSuave', 'activo', 'sobreActivo', 'cab', 'sobreCab', 'sobreCabSuave',
  'cabBoton', 'sobreCabBoton', 'cabAccion', 'sobreCabAccion', 'cabAlerta', 'franja',
  'escena', 'escenaBoton', 'mezcla', 'radioCab', 'fuente',
].map(n => [n, `var(--${n})`]));
export const texto = (peso, px, alto = 1.35) => `${peso} ${px}px/${alto} ${C.fuente}`;

const TRAZOS = {
  lista: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  carro: <><path d="M3 4h2.5l2.2 11h10l2-8H6.3" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="16.5" cy="19.5" r="1.4" /></>,
  gasto: <path d="M5 20V11M12 20V4M19 20v-6" />,
  ajustes: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  ok: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  abajo: <path d="M6 9l6 6 6-6" />,
  codigo: <path d="M4 6v12M8 6v12M11 6v12M15 6v12M20 6v12" />,
  pin: <><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  borrar: <><path d="M9 5h11v14H9l-6-7z" /><path d="M12 9.5l5 5M17 9.5l-5 5" /></>,
  hoja: <><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z" /><path d="M5 19l8-8" /></>,
  caja: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  botella: <><path d="M10 3h4v4l2 3v11H8V10l2-3z" /><path d="M8 14h8" /></>,
  llave: <path d="M14.5 6.5a4 4 0 0 1 5-2L17 7l1 2 2 .5 2-2a4 4 0 0 1-6 4.5L8 20a2.1 2.1 0 0 1-3-3l8-7.5a4 4 0 0 1 1.5-3z" />,
  cruz: <path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z" />,
};

export function Icono({ n, s = 24, w = 2 }) {
  return (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', display: 'block' }}>
      {TRAZOS[n]}
    </svg>
  );
}

export function Boton({ onClick, style, etiqueta, children, ...resto }) {
  return (
    <button type="button" onClick={onClick} aria-label={etiqueta}
      style={{ cursor: 'pointer', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }} {...resto}>
      {children}
    </button>
  );
}

export function BotonGrande({ secundario, style, ...p }) {
  return (
    <Boton {...p} style={{
      width: '100%', minHeight: 56, padding: '0 20px', borderRadius: 28, gap: 8, font: texto(600, 17, 1.2),
      background: secundario ? C.fondo : C.acento, color: secundario ? C.texto : C.sobreAcento, ...style,
    }} />
  );
}

export function BotonIcono({ n, s = 24, lado = 48, style, ...p }) {
  return (
    <Boton {...p} style={{ width: lado, height: lado, borderRadius: '50%', flex: 'none', ...style }}>
      <Icono n={n} s={s} />
    </Boton>
  );
}

// 16 px o más: con menos, el iPhone hace zoom solo al tocar el campo.
export function Campo({ style, etiqueta, ...p }) {
  return (
    <input aria-label={etiqueta || p.placeholder} {...p} style={{
      width: '100%', minWidth: 0, height: 54, border: `1.5px solid ${C.borde}`, borderRadius: 18, padding: '0 16px',
      font: texto(400, 17, 1.2), color: C.texto, background: C.campo, ...style,
    }} />
  );
}

export function Contador({ valor, onMenos, onMas }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: C.fondo, borderRadius: 26, padding: 2 }}>
      <BotonIcono n="menos" s={22} onClick={onMenos} etiqueta="Restar uno" />
      <div style={{ font: texto(600, 18), minWidth: 56, textAlign: 'center' }}>{valor}</div>
      <BotonIcono n="mas" s={22} onClick={onMas} etiqueta="Sumar uno" style={{ background: C.acento, color: C.sobreAcento }} />
    </div>
  );
}

export function Encabezado({ children, style }) {
  return (
    <header style={{
      flex: 'none', background: C.cab, color: C.sobreCab, borderRadius: C.radioCab,
      boxShadow: `inset 0 env(safe-area-inset-top, 0px) 0 ${C.franja}`, // el iPhone escribe la hora en blanco acá
      padding: 'calc(env(safe-area-inset-top, 0px) + 24px) 22px 24px', ...style,
    }}>{children}</header>
  );
}
export const Titulo = ({ children }) => <h1 style={{ margin: 0, font: texto(700, 26, 1.25) }}>{children}</h1>;
export const Subtitulo = ({ children, style }) => <h2 style={{ margin: 0, font: texto(600, 18), display: 'flex', alignItems: 'center', gap: 10, ...style }}>{children}</h2>;

export function Cuerpo({ children }) {
  return (
    <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 16px 44px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {children}
    </main>
  );
}

export function Tarjeta({ children, style }) {
  return <div style={{ background: C.tarjeta, borderRadius: 24, flex: 'none', ...style }}>{children}</div>;
}

export function Barra({ pct, color = C.acento, alto = 12, fondo = C.pista }) {
  return (
    <div style={{ height: alto, borderRadius: alto / 2, background: fondo, overflow: 'hidden' }}>
      <div style={{ width: Math.min(100, Math.max(0, pct)) + '%', height: '100%', borderRadius: alto / 2, background: color, transition: 'width 300ms ease' }} />
    </div>
  );
}

const ICONO_CAT = { frescos: 'hoja', 'almacén': 'caja', bebidas: 'botella', 'ferretería': 'llave', farmacia: 'cruz' };
export function InsigniaCat({ nombre, color, iniciales, lado = 36 }) {
  const n = ICONO_CAT[(nombre || '').trim().toLowerCase()];
  return (
    <span aria-hidden="true" style={{
      width: lado, height: lado, borderRadius: '50%', background: color, color: '#2e3643', flex: 'none',
      display: 'flex', alignItems: 'center', justifyContent: 'center', font: texto(600, 14, 1),
    }}>{n ? <Icono n={n} s={Math.round(lado * 0.58)} /> : iniciales}</span>
  );
}

// Fila de producto: tilde a la izquierda, detalle al tocar el nombre, dato a la derecha.
export function FilaProducto({ it, detalle, derecha, primera }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 72, padding: '0 14px 0 8px', borderTop: primera ? 'none' : `1px solid ${C.linea}` }}>
      <Boton onClick={it.onToggle} etiqueta={(it.done ? 'Destildar ' : 'Tildar ') + it.name} aria-pressed={it.done} style={{ width: 48, height: 56, flex: 'none' }}>
        <span style={{
          width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: it.done ? C.acento : 'transparent', border: it.done ? 'none' : `2px solid ${C.borde}`, color: C.sobreAcento,
        }}>{it.done && <Icono n="ok" s={18} w={3} />}</span>
      </Boton>
      <button type="button" onClick={it.onCompare} style={{ flex: 1, minWidth: 0, minHeight: 56, textAlign: 'left', cursor: 'pointer', color: C.texto, padding: '8px 0' }}>
        <span style={{ display: 'block', font: texto(600, 17), overflowWrap: 'anywhere' }}>{it.name}</span>
        <span style={{ display: 'block', font: texto(400, 14, 1.4), color: C.gris }}>{detalle}</span>
      </button>
      {derecha}
    </div>
  );
}

// Mosaico del tema Góndola: tocarlo tilda; la cantidad abre el detalle.
export function Mosaico({ it, color }) {
  return (
    <div style={{ position: 'relative', borderRadius: 26, background: it.done ? C.acento : `color-mix(in srgb, ${color} ${C.mezcla}, ${C.tarjeta})`, color: it.done ? C.sobreAcento : C.texto }}>
      <button type="button" onClick={it.onToggle} aria-pressed={it.done} aria-label={(it.done ? 'Destildar ' : 'Tildar ') + it.name}
        style={{ width: '100%', height: '100%', minHeight: 144, padding: '58px 14px 14px', borderRadius: 26, textAlign: 'left', cursor: 'pointer', color: 'inherit', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <span style={{ position: 'absolute', left: 14, top: 14, width: 32, height: 32, borderRadius: '50%', border: '2px solid currentColor', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {it.done && <Icono n="ok" s={18} w={3} />}
        </span>
        <span style={{ font: texto(700, it.name.length > 22 ? 17 : 21, 1.15), overflowWrap: 'anywhere' }}>{it.name}</span>
        <span style={{ font: texto(500, 14, 1.3), marginTop: 4 }}>{it.hint}</span>
      </button>
      <Boton onClick={it.onCompare} etiqueta={'Cantidad y precios de ' + it.name}
        style={{ position: 'absolute', right: 6, top: 6, minHeight: 48, minWidth: 56, padding: '0 10px', font: texto(700, 17), textDecoration: 'underline', textUnderlineOffset: 4, textDecorationThickness: 1 }}>
        {it.qtyLabel}
      </Boton>
    </div>
  );
}

export function Desplegable({ abierto, onToggle, titulo, resumen, children }) {
  return (
    <Tarjeta>
      <button type="button" onClick={onToggle} aria-expanded={!!abierto}
        style={{ width: '100%', minHeight: 64, padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', color: C.texto }}>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', font: texto(600, 17) }}>{titulo}</span>
          {resumen && <span style={{ display: 'block', font: texto(400, 14, 1.4), color: C.gris }}>{resumen}</span>}
        </span>
        <span style={{ transform: abierto ? 'rotate(180deg)' : 'none', transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)' }}><Icono n="abajo" /></span>
      </button>
      <div style={{ display: 'grid', gridTemplateRows: abierto ? '1fr' : '0fr', transition: 'grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1), visibility 320ms', visibility: abierto ? 'visible' : 'hidden' }}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}><div style={{ padding: '0 18px 18px' }}>{children}</div></div>
      </div>
    </Tarjeta>
  );
}

// Lo ya pagado queda guardado pero plegado, para que no tape lo que falta.
export function YaComprados({ items, abierto, onToggle }) {
  if (!items.length) return null;
  return (
    <Desplegable abierto={abierto} onToggle={onToggle} titulo="Ya comprados" resumen={items.length === 1 ? '1 insumo' : items.length + ' insumos'}>
      {items.map((it, i) => (
        <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 58, borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: texto(500, 16), color: C.gris, textDecoration: 'line-through', overflowWrap: 'anywhere' }}>{it.name}</div>
            <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{it.hint}</div>
          </div>
          <div style={{ font: texto(600, 16), color: C.gris, flex: 'none' }}>{it.lockedTotal}</div>
        </div>
      ))}
    </Desplegable>
  );
}

// Hoja siempre montada: abre y cierra deslizando. Cerrada queda oculta también para el teclado.
export const deslizar = open => ({
  transform: open ? 'translateY(0)' : 'translateY(100%)', visibility: open ? 'visible' : 'hidden',
  transition: `transform 340ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear ${open ? '0s' : '340ms'}`,
});

export function Hoja({ open, titulo, onClose, children }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, maxHeight: '94%', overflowY: 'auto',
      background: C.tarjeta, color: C.texto, borderRadius: '28px 28px 0 0', boxShadow: '0 -10px 34px rgba(46,54,67,.28)',
      padding: '14px 20px calc(env(safe-area-inset-bottom, 0px) + 20px)', ...deslizar(open),
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h2 style={{ flex: 1, minWidth: 0, margin: 0, font: texto(700, 22, 1.25), overflowWrap: 'anywhere' }}>{titulo}</h2>
        <BotonIcono n="cerrar" s={22} onClick={onClose} etiqueta="Cerrar" style={{ background: C.fondo }} />
      </div>
      {children}
    </div>
  );
}

export const Nota = ({ children, style }) => <div style={{ font: texto(400, 15, 1.5), color: C.gris, ...style }}>{children}</div>;
