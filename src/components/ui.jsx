// Piezas visuales compartidas por todas las pantallas.
import { useLayoutEffect, useRef } from 'react';
import { useDeslizar, useReacomodo } from '../lib/animar.js';
import { useArrastre } from '../lib/arrastre.js';
import { fmt } from '../lib/format.js';
import { aMonto, numero, tr } from '../lib/idioma.js';

// Cada color es una variable de styles.css, así cambia con el tema y el modo.
export const C = Object.fromEntries([
  'texto', 'gris', 'borde', 'error', 'fondo', 'tarjeta',
  'campo', 'linea', 'pista', 'acento', 'sobreAcento', 'acentoTexto',
  'acentoSuave', 'activo', 'sobreActivo', 'cab', 'sobreCab', 'sobreCabSuave',
  'cabBoton', 'sobreCabBoton', 'cabAccion', 'sobreCabAccion', 'cabAlerta', 'franja',
  'escena', 'escenaBoton', 'mezcla', 'radioCab', 'fuente',
  'sombra', 'relieve', 'hundido',
].map(n => [n, `var(--${n})`]));
export const texto = (peso, px, alto = 1.35) => `${peso} ${px}px/${alto} ${C.fuente}`;

// Medida que acompaña el alto visible del teléfono: en pantallas bajas se achica hasta min.
export const alto = (min, dvh, max) => `clamp(${min}px, ${dvh}dvh, ${max}px)`;
const FILA = alto(48, 7.8, 70);
const DOS_RENGLONES = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };

const TRAZOS = {
  lista: <><path d="M9 6h11" /><path d="M9 12h11" /><path d="M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  carro: <><path d="M3 4h2.5l2.2 11h10l2-8H6.3" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="16.5" cy="19.5" r="1.4" /></>,
  gasto: <><path d="M5 20V11" /><path d="M12 20V4" /><path d="M19 20v-6" /></>,
  ajustes: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  ok: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  abajo: <path d="M6 9l6 6 6-6" />,
  codigo: <path d="M4 6v12M8 6v12M11 6v12M15 6v12M20 6v12" />,
  pin: <><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  mira: <><circle cx="12" cy="12" r="6" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></>,
  camara: <><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  lupa: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  estrella: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  regalo: <><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" /><path d="M12 7C9 7 7.5 6 7.5 4.5S10.500 2.500 12 7c1.500-4.500 4.500-4 4.500-2.500S15 7 12 7z" /></>,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.500v5l3.200 2" /></>,
  telefono: <path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.500 1.500C10.500 20.500 3.500 13.500 3.500 5.500A1.500 1.500 0 0 1 5 4z" />,
  campana: <><path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" /><path d="M10 20.500h4" /></>,
  moto: <><circle cx="6" cy="17" r="2.700" /><circle cx="18" cy="17" r="2.700" /><path d="M8.700 17h5l2-6h-3M15 7h2l1.300 7.300M4 11h5l2 3" /></>,
  borrar: <><path d="M9 5h11v14H9l-6-7z" /><path d="M12 9.5l5 5M17 9.5l-5 5" /></>,
  tacho: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  hoja: <><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z" /><path d="M5 19l8-8" /></>,
  caja: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  botella: <><path d="M10 3h4v4l2 3v11H8V10l2-3z" /><path d="M8 14h8" /></>,
  llave: <path d="M14.5 6.5a4 4 0 0 1 5-2L17 7l1 2 2 .5 2-2a4 4 0 0 1-6 4.5L8 20a2.1 2.1 0 0 1-3-3l8-7.5a4 4 0 0 1 1.5-3z" />,
  cruz: <path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z" />,
};

export function Icono({ n, s = 24, w = 2, lleno }) {
  return (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill={lleno ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', display: 'block' }}>
      {TRAZOS[n]}
    </svg>
  );
}

export function Boton({ onClick, style, etiqueta, children, ...resto }) {
  // todo botón con fondo propio lleva relieve
  const relieve = style && style.background && style.background !== 'transparent' && !resto.disabled;
  return (
    <button type="button" onClick={onClick} aria-label={etiqueta}
      style={{ cursor: 'pointer', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: relieve ? C.relieve : undefined, ...style }} {...resto}>
      {children}
    </button>
  );
}

export function BotonGrande({ secundario, style, ...p }) {
  return (
    <Boton {...p} style={{
      width: '100%', minHeight: alto(46, 7, 56), padding: '0 20px', borderRadius: 28, gap: 8, font: texto(600, 17, 1.2),
      background: secundario ? C.fondo : C.acento, color: secundario ? C.texto : C.sobreAcento, ...style,
    }} />
  );
}

// Botón principal que, mientras falta un dato, se apaga y dice cuál.
export function BotonConDato({ falta, children, style, ...p }) {
  return <BotonGrande {...p} disabled={!!falta} style={{ ...style, ...(falta ? { background: C.pista, color: C.gris, boxShadow: C.hundido } : {}) }}>{falta || children}</BotonGrande>;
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
      width: '100%', minWidth: 0, height: alto(46, 7, 54), border: `1px solid ${C.borde}`, borderRadius: 18, padding: '0 16px',
      font: texto(400, 17, 1.2), color: C.texto, background: C.campo, boxShadow: C.hundido, ...style,
    }} />
  );
}

// Cinco estrellas para elegir. Se tocan con el dedo o se recorren con las flechas del teclado.
export function Estrellas({ valor, onElegir }) {
  const mover = e => {
    const paso = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const todas = [...e.currentTarget.children];
    todas[(todas.indexOf(document.activeElement) + paso + 5) % 5].focus();
  };
  return (
    <div role="radiogroup" aria-label={tr('Puntuación')} onKeyDown={mover} style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 296, marginLeft: -7 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Boton key={n} role="radio" aria-checked={valor === n} tabIndex={n === (valor || 1) ? 0 : -1} onClick={() => onElegir(n)} etiqueta={n === 1 ? tr('1 estrella') : tr('{0} estrellas', n)}
          style={{ width: 48, height: 48, color: n <= valor ? C.acentoTexto : C.gris }}><Icono n="estrella" s={34} w={1.6} lleno={n <= valor} /></Boton>
      ))}
    </div>
  );
}
export const Puntaje = ({ valor, cuantas }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, font: texto(600, 15), flex: 'none' }}>
    <span style={{ color: C.acentoTexto }}><Icono n="estrella" s={18} lleno /></span>
    {numero(Number(valor), 1, cuantas == null ? 0 : 1)}
    {cuantas != null && <span style={{ font: texto(400, 14), color: C.gris }}>{cuantas === 1 ? tr('1 reseña') : tr('{0} reseñas', cuantas)}</span>}
  </span>
);

export function Contador({ valor, onMenos, onMas }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: C.fondo, borderRadius: 26, padding: 2, boxShadow: C.hundido }}>
      <BotonIcono n="menos" s={22} onClick={onMenos} etiqueta={tr('Menos cantidad')} />
      <div style={{ font: texto(600, 18), minWidth: 56, padding: '0 8px', textAlign: 'center' }}>{valor}</div>
      <BotonIcono n="mas" s={22} onClick={onMas} etiqueta={tr('Más cantidad')} style={{ background: C.acento, color: C.sobreAcento }} />
    </div>
  );
}

export function Encabezado({ children, style }) {
  return (
    <header className="cab" style={{
      flex: 'none', background: C.cab, color: C.sobreCab, borderRadius: C.radioCab,
      boxShadow: `inset 0 env(safe-area-inset-top, 0px) 0 ${C.franja}, ${C.sombra}`, // el iPhone escribe la hora en blanco acá
      padding: `calc(env(safe-area-inset-top, 0px) + ${alto(8, 1.6, 18)}) 20px ${alto(10, 2, 20)}`, ...style,
    }}>{children}</header>
  );
}
export const Titulo = ({ children }) => <h1 style={{ margin: 0, font: texto(700, 24, 1.25) }}>{children}</h1>;
export const Subtitulo = ({ children, style }) => <h2 style={{ margin: 0, font: texto(600, 18), display: 'flex', alignItems: 'center', gap: 10, ...style }}>{children}</h2>;

export function Cuerpo({ children, conPie }) {
  return (
    <main className="cuerpo" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: `${alto(8, 1.8, 18)} 16px ${conPie ? '4px' : alto(10, 2.4, 24)}`, display: 'flex', flexDirection: 'column', gap: alto(6, 1.5, 16) }}>
      {children}
    </main>
  );
}

export function Tarjeta({ children, style, className, marco }) {
  return <div ref={marco} className={className} style={{ background: C.tarjeta, borderRadius: 24, flex: 'none', boxShadow: C.sombra, ...style }}>{children}</div>;
}

export function Barra({ pct, color = C.acento, alto = 12, fondo = C.pista, crece }) {
  return (
    <div style={{ height: alto, borderRadius: alto / 2, background: fondo, overflow: 'hidden', boxShadow: C.hundido }}>
      <div className={crece == null ? undefined : 'crece'} style={{ animationDelay: crece == null ? undefined : crece * 70 + 'ms', width: Math.min(100, Math.max(0, pct)) + '%', height: '100%', borderRadius: alto / 2, background: color, transition: 'width 300ms ease' }} />
    </div>
  );
}

const ICONO_CAT = {
  frescos: 'hoja', 'almacén': 'caja', bebidas: 'botella', 'ferretería': 'llave', farmacia: 'cruz',
  fresh: 'hoja', groceries: 'caja', drinks: 'botella', hardware: 'llave', pharmacy: 'cruz', 'mercearia': 'caja', ferragens: 'llave', 'farmácia': 'cruz',
};
export function InsigniaCat({ nombre, color, iniciales, lado = 36 }) {
  const n = ICONO_CAT[(nombre || '').trim().toLowerCase()];
  return (
    <span aria-hidden="true" style={{
      width: lado, height: lado, borderRadius: '50%', background: color, color: '#2e3643', flex: 'none', boxShadow: C.relieve,
      display: 'flex', alignItems: 'center', justifyContent: 'center', font: texto(600, 14, 1),
    }}>{n ? <Icono n={n} s={Math.round(lado * 0.58)} /> : iniciales}</span>
  );
}

export function GrillaCats({ cats }) {
  return (
    <div role="group" aria-label={tr('Categoría')} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, marginTop: 10 }}>
      {cats.map(c => (
        <Boton key={c.name} onClick={c.onPick} aria-pressed={c.elegida} style={{
          justifyContent: 'flex-start', gap: 8, minHeight: alto(46, 6.6, 56), padding: '4px 8px', borderRadius: 18, font: texto(600, 15, 1.2), fontSize: 'clamp(13px, 4vw, 15px)',
          background: c.elegida ? C.acentoSuave : C.fondo, border: `2px solid ${c.elegida ? C.acento : 'transparent'}`,
        }}>
          <InsigniaCat nombre={c.name} color={c.color} iniciales={c.initials} />
          <span style={{ minWidth: 0, textAlign: 'left', overflowWrap: 'anywhere' }}>{c.name}</span>
        </Boton>
      ))}
    </div>
  );
}

// Importe que llega contando a su valor nuevo.
export function Monto({ children: t }) {
  const ref = useRef(null);
  const previo = useRef(t);
  useLayoutEffect(() => {
    const n = x => (/\d/.test(x) ? aMonto(x) : NaN);
    const de = n(previo.current), a = n(t);
    previo.current = t;
    if (de === a || isNaN(de) || isNaN(a) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nodo = ref.current.firstChild, inicio = performance.now();
    let cuadro = requestAnimationFrame(function paso(ahora) {
      const k = Math.min(1, Math.max(0, (ahora - inicio) / 420));
      nodo.nodeValue = k === 1 ? t : fmt(de + (a - de) * (1 - (1 - k) ** 3));
      if (k < 1) cuadro = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [t]);
  return <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>{t}</span>;
}

const Marca = ({ si }) => <span aria-hidden="true" className="marca" data-si={si ? '' : undefined}><Icono n="ok" s={18} w={3} /></span>;

// Lo que se ve detrás de un producto al correrlo con el dedo. El tilde y "Quitar de la lista" hacen lo mismo sin gesto.
export function Deslizable({ it, fila, radio, children }) {
  const ref = useDeslizar(it.onToggle, it.onQuitar);
  return (
    <div data-id={it.id} data-fila={fila ? '1' : undefined} className="desliza" style={{ position: 'relative', borderRadius: radio }}>
      <div aria-hidden="true" className="tras" style={{ background: it.done ? C.activo : C.acento, color: it.done ? C.sobreActivo : C.sobreAcento, borderRadius: radio }}><span><Icono n="ok" s={22} w={3} />{fila && (it.done ? tr('Destildar') : tr('Tildar'))}</span></div>
      <div aria-hidden="true" className="tras" style={{ background: C.error, color: C.tarjeta, borderRadius: radio, justifyContent: 'flex-end' }}><span>{fila && tr('Quitar')}<Icono n="tacho" s={22} /></span></div>
      <div ref={ref} style={{ position: 'relative', height: '100%', touchAction: 'pan-y' }}>{children}</div>
    </div>
  );
}

// Tarjeta con filas de productos que se reacomodan solas.
export function ListaProductos({ clave = '', children }) {
  return <Tarjeta marco={useReacomodo(clave)} style={{ position: 'relative', overflow: 'hidden' }}>{children}</Tarjeta>;
}

// Fila de producto: tilde a la izquierda, detalle al tocar el nombre, dato a la derecha.
export function FilaProducto({ it, detalle, derecha, primera }) {
  return (
    <Deslizable it={it} fila>
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: FILA, padding: '0 14px 0 6px', borderTop: primera ? 'none' : `1px solid ${C.linea}` }}>
      <Boton onClick={it.onToggle} etiqueta={(it.done ? tr('Destildar ') : tr('Tildar ')) + it.name} aria-pressed={it.done} style={{ width: 46, height: 46, flex: 'none' }}>
        <span style={{
          width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: it.done ? C.acento : 'transparent', border: it.done ? 'none' : `2px solid ${C.borde}`, color: C.sobreAcento, boxShadow: it.done ? C.relieve : C.hundido, transition: 'background 180ms ease',
        }}><Marca si={it.done} /></span>
      </Boton>
      <button type="button" onClick={it.onCompare} style={{ flex: 1, minWidth: 0, minHeight: 46, textAlign: 'left', cursor: 'pointer', color: C.texto, padding: '4px 0' }}>
        <span style={{ ...DOS_RENGLONES, font: texto(600, 17, 1.25), overflowWrap: 'anywhere' }}>{it.name}</span>
        <span style={{ display: 'block', font: texto(400, 14, 1.3), color: C.gris }}>{detalle}</span>
      </button>
      {derecha}
    </div>
    </Deslizable>
  );
}

// Fila que abre su contenido en una ventana, así la pantalla no crece.
export function Seccion({ abierta, onAbrir, onCerrar, titulo, resumen, children }) {
  return (
    <Tarjeta>
      <button type="button" onClick={onAbrir} aria-haspopup="dialog"
        style={{ width: '100%', minHeight: alto(44, 7.2, 60), padding: '4px 14px 4px 18px', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', color: C.texto }}>
        <span style={{ flex: 1, font: texto(600, 17) }}>{titulo}</span>
        {resumen && <span style={{ font: texto(400, 15), color: C.gris, flex: 'none' }}>{resumen}</span>}
        <span style={{ transform: 'rotate(-90deg)' }}><Icono n="abajo" s={22} /></span>
      </button>
      <div onClick={onCerrar} style={{ position: 'absolute', inset: 0, zIndex: 40, background: 'rgba(25,29,36,.55)', opacity: abierta ? 1 : 0, visibility: abierta ? 'visible' : 'hidden', transition: 'opacity 420ms cubic-bezier(0.32, 0.72, 0, 1), visibility 420ms' }} />
      <Hoja open={abierta} titulo={titulo} onClose={onCerrar}>{children}</Hoja>
    </Tarjeta>
  );
}

export function YaComprados({ items }) {
  return (
    <Tarjeta style={{ padding: '2px 18px' }}>
      {items.map((it, i) => (
        <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{it.name}</div>
            <div style={{ font: texto(400, 14, 1.3), color: C.gris }}>{it.hint}</div>
          </div>
          <div style={{ font: texto(600, 16), flex: 'none' }}>{it.lockedTotal}</div>
        </div>
      ))}
    </Tarjeta>
  );
}

// Hoja siempre montada: abre y cierra deslizando. Cerrada queda oculta también para el teclado.
export const deslizar = open => ({
  transform: open ? 'translateY(0)' : 'translateY(100%)', visibility: open ? 'visible' : 'hidden', willChange: 'transform',
  transition: `transform ${open ? 500 : 420}ms cubic-bezier(0.32, 0.72, 0, 1), visibility 0s linear ${open ? '0s' : '420ms'}`,
});

// La rayita de arriba: avisa que la ventana se puede bajar con el dedo.
export const Tirador = ({ color = C.borde }) => (
  <div aria-hidden="true" style={{ height: 14, display: 'flex', justifyContent: 'center', alignItems: 'center', touchAction: 'none' }}>
    <span style={{ width: 38, height: 5, borderRadius: 3, background: color, opacity: 0.6 }} />
  </div>
);

// Oscurece lo que quedó atrás cuando una ventana se abre arriba de otra.
export const Velo = ({ open, onClick }) => (
  <div onClick={onClick} style={{ position: 'absolute', inset: 0, zIndex: 58, background: 'rgba(25,29,36,.55)', opacity: open ? 1 : 0, visibility: open ? 'visible' : 'hidden', transition: 'opacity 420ms cubic-bezier(0.32, 0.72, 0, 1), visibility 420ms' }} />
);

export function Hoja({ open, titulo, onClose, children }) {
  const ref = useArrastre(onClose);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={titulo} style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, maxHeight: '94%', overflowY: 'auto',
      background: C.tarjeta, color: C.texto, borderRadius: '28px 28px 0 0', overscrollBehavior: 'contain', boxShadow: '0 -10px 34px rgba(46,54,67,.28)',
      padding: `2px max(20px, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + ${alto(10, 2, 18)}) max(20px, env(safe-area-inset-left, 0px))`, ...deslizar(open),
      opacity: 0.999, // con un mapa adentro, Chrome da por tapado lo de atrás y deja blancas las esquinas redondeadas
    }}>
      <Tirador />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: alto(6, 1.4, 12) }}>
        <h2 style={{ flex: 1, minWidth: 0, margin: 0, font: texto(700, 22, 1.25), overflowWrap: 'anywhere' }}>{titulo}</h2>
        <BotonIcono n="cerrar" s={22} onClick={onClose} etiqueta={tr('Cerrar')} style={{ background: C.fondo }} />
      </div>
      {children}
    </div>
  );
}

export function Elegir({ nombre, valor, lista, onElegir }) {
  return (
    <div role="group" aria-label={nombre} style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 24, background: C.fondo, boxShadow: C.hundido }}>
      {lista.map(([id, t]) => (
        <Boton key={id} aria-pressed={valor === id} onClick={() => onElegir(id)}
          style={{ flex: 1, minWidth: 44, minHeight: 44, padding: '0 4px', borderRadius: 21, font: texto(600, 15), background: valor === id ? C.activo : 'transparent', color: valor === id ? C.sobreActivo : C.texto }}>{t}</Boton>
      ))}
    </div>
  );
}

// Lista desplegable: la abre el propio teléfono.
export const Lista = ({ rotulo, valor, onElegir, children }) => (
  <label style={{ display: 'block' }}>
    <span style={{ display: 'block', font: texto(600, 15), marginBottom: 4 }}>{rotulo}</span>
    <span style={{ position: 'relative', display: 'block' }}>
      <select value={valor} onChange={e => onElegir(e.target.value)} style={{ width: '100%', minHeight: 48, appearance: 'none', border: `1px solid ${C.borde}`, borderRadius: 18, padding: '0 44px 0 16px', font: texto(400, 17, 1.2), color: valor ? C.texto : C.gris, background: C.campo, boxShadow: C.hundido, cursor: 'pointer', textOverflow: 'ellipsis' }}>{children}</select>
      <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex' }}><Icono n="abajo" s={20} /></span>
    </span>
  </label>
);

// Una entre varias, con el círculo a la izquierda. Van adentro de un role="radiogroup".
export function Opcion({ elegida, primera, onElegir, detalle, children }) {
  return (
    <button type="button" role="radio" aria-checked={elegida} onClick={onElegir}
      style={{ width: '100%', minHeight: 48, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: primera ? 'none' : `1px solid ${C.linea}` }}>
      <span style={{ width: 24, height: 24, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: elegida ? C.acento : 'transparent', color: C.sobreAcento, border: elegida ? 'none' : `2px solid ${C.borde}` }}>{elegida && <Icono n="ok" s={16} w={3} />}</span>
      <span style={{ flex: 1, minWidth: 0, font: texto(500, 16, 1.25), overflowWrap: 'anywhere' }}>{children}</span>
      {detalle && <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{detalle}</span>}
    </button>
  );
}

export const Nota = ({ children, style }) => <div style={{ font: texto(400, 15, 1.5), color: C.gris, ...style }}>{children}</div>;

export function Chips({ children }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', flex: 'none', margin: '-6px -16px', padding: '6px 16px' }}>{children}</div>;
}
export const Chip = ({ activo, style, ...p }) => (
  <Boton {...p} style={{ minHeight: 44, maxWidth: 260, padding: '4px 16px', borderRadius: 22, gap: 6, flex: 'none', font: texto(600, 15, 1.2), background: activo ? C.activo : C.tarjeta, color: activo ? C.sobreActivo : C.texto, ...style }} />
);

// Acción principal siempre a la vista, entre el contenido y las pestañas.
export const Pie = ({ children }) => <div className="pie" style={{ flex: 'none', padding: '4px 16px 24px' }}>{children}</div>;

export function Aviso({ texto: t, onCerrar }) {
  return (
    <div role="status" style={{ flex: 'none', background: C.activo, color: C.sobreActivo, borderRadius: 18, boxShadow: C.sombra, padding: '2px 4px 2px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, font: texto(500, 15, 1.35), padding: '6px 0' }}>{t}</div>
      <BotonIcono n="cerrar" s={20} lado={44} onClick={onCerrar} etiqueta={tr('Cerrar aviso')} />
    </div>
  );
}
