// Bocetos de los 8 objetivos a futuro. Solo existen en la muestra (vite --mode muestra): la app publicada no los incluye.
import { useEffect, useRef, useState } from 'react';
import { Barra, Boton, BotonConDato, BotonGrande, C, Campo, Chip, Icono, Nota, Puntaje, Seccion, texto } from '../components/ui.jsx';
import { distancia, fmt } from '../lib/format.js';

const DIBUJOS = {
  anuncio: <><path d="M4 10v4h3l8 4.500V5.500L7 10z" /><path d="M18.500 9.500a4 4 0 0 1 0 5M7 14l1.500 5" /></>,
  moto: <><circle cx="6" cy="17" r="2.700" /><circle cx="18" cy="17" r="2.700" /><path d="M8.700 17h5l2-6h-3M15 7h2l1.300 7.300M4 11h5l2 3" /></>,
  tarjeta: <><rect x="3" y="6" width="18" height="13" rx="2.500" /><path d="M3 10.500h18M7 15h3" /></>,
  globo: <><circle cx="12" cy="12" r="8.500" /><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17" /></>,
  tienda: <><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9.500 20v-5h5v5" /></>,
  web: <><rect x="3" y="4.500" width="18" height="15" rx="2.500" /><path d="M3 9h18M6 6.800h.01M8.500 6.800h.01" /></>,
};
const Dibujo = ({ n, s = 24 }) => (DIBUJOS[n]
  ? <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>{DIBUJOS[n]}</svg>
  : <Icono n={n} s={s} />);

const caja = { border: `1px solid ${C.linea}`, borderRadius: 18, padding: 14 };
const columna = { display: 'flex', flexDirection: 'column', gap: 12 };
const fuerte = { font: texto(600, 16, 1.3), overflowWrap: 'anywhere' };
const chico = { font: texto(400, 14, 1.4), color: C.gris };
const Sub = ({ children }) => <h3 style={{ margin: '4px 0 0', font: texto(600, 17) }}>{children}</h3>;
const Opciones = ({ lista, valor, onElegir, nombre }) => (
  <div role="group" aria-label={nombre} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    {lista.map(([id, t]) => <Chip key={id} activo={id === valor} aria-pressed={id === valor} onClick={() => onElegir(id)} style={id === valor ? undefined : { background: C.fondo }}>{t}</Chip>)}
  </div>
);
const Renglon = ({ izq, der, detalle, grande }) => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'baseline', font: texto(grande ? 700 : 400, grande ? 19 : 16, 1.4) }}>
    <span style={{ flex: 1, minWidth: 0 }}>{izq}{detalle && <span style={{ ...chico, display: 'block' }}>{detalle}</span>}</span><span style={{ flex: 'none' }}>{der}</span>
  </div>
);
const Hecho = ({ titulo, children }) => (
  <div role="status" className="aparece" style={{ ...caja, background: C.acentoSuave, borderColor: 'transparent' }}>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...fuerte }}><span style={{ color: C.acentoTexto }}><Icono n="ok" s={22} /></span>{titulo}</div>
    <div style={{ font: texto(400, 15, 1.45), marginTop: 4 }}>{children}</div>
  </div>
);

const PREMIOS = [
  { id: 'a', titulo: '10% en frescos', local: 'Verdulería La Huerta', puntos: 60 },
  { id: 'b', titulo: '$ 2.000 de descuento', local: 'Almacén Don Luis', puntos: 120 },
  { id: 'c', titulo: '2x1 en gaseosas', local: 'Súper del Barrio', puntos: 150 },
  { id: 'd', titulo: 'Envío gratis', local: 'Cadetería', puntos: 300 },
];
function Descuentos({ puntos }) {
  const [canjes, setCanjes] = useState([]);
  const saldo = puntos - canjes.reduce((a, c) => a + c.puntos, 0), ultimo = canjes[canjes.length - 1];
  return (
    <>
      <div style={{ font: texto(700, 34, 1.1) }}>{saldo} <span style={{ font: texto(500, 17) }}>puntos disponibles</span></div>
      {ultimo && <Hecho titulo={ultimo.titulo}>Mostrá este código en {ultimo.local}: <b style={{ fontSize: 19, letterSpacing: 1 }}>SHOP-{ultimo.id.toUpperCase()}4{canjes.length}7</b></Hecho>}
      {PREMIOS.map(p => {
        const ya = canjes.includes(p), falta = p.puntos - saldo;
        return (
          <div key={p.id} style={{ ...caja, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={fuerte}>{p.titulo}</div><div style={chico}>{p.local} · {p.puntos} puntos</div>
              {!ya && falta > 0 && <div style={{ marginTop: 8 }}><Barra pct={saldo / p.puntos * 100} alto={8} /></div>}
            </div>
            {ya || falta > 0 ? <span style={{ ...chico, flex: 'none' }}>{ya ? 'Canjeado' : `Faltan ${falta}`}</span>
              : <Boton onClick={() => setCanjes([...canjes, p])} etiqueta={'Canjear ' + p.titulo} style={{ minHeight: 44, padding: '0 16px', borderRadius: 22, background: C.acento, color: C.sobreAcento, font: texto(600, 15) }}>Canjear</Boton>}
          </div>
        );
      })}
    </>
  );
}

const AVISOS = [
  { id: 1, local: 'Verdulería La Huerta', m: 180, texto: 'Cajón de tomate perita a mitad de precio hasta el domingo.', color: '#c5432f', tipo: 'Frescos' },
  { id: 2, local: 'Almacén Don Luis', m: 90, texto: 'Llevando dos fiambres, el pan va de regalo.', color: '#8a5a1c', tipo: 'Almacén' },
  { id: 3, local: 'Súper del Barrio', m: 420, texto: 'Martes de bebidas: 20% menos en toda la góndola.', color: '#1d5fa8', tipo: 'Bebidas' },
  { id: 4, local: 'Farmacia Central', m: 2600, texto: 'Protector solar con 30% de descuento.', color: '#1f7a55', tipo: 'Farmacia' },
  { id: 5, local: 'Mayorista Norte', m: 7800, texto: 'Aceite por caja al precio más bajo del mes.', color: '#5b3d99', tipo: 'Almacén' },
];
const Aviso = ({ a, children }) => (
  <article style={{ borderRadius: 18, overflow: 'hidden', border: `1px solid ${C.linea}` }}>
    <div style={{ background: a.color, color: '#fff', padding: '18px 16px', font: texto(700, 20, 1.25), overflowWrap: 'anywhere' }}>{a.texto}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', minHeight: 52 }}>
      <div style={{ flex: 1, minWidth: 0 }}><div style={fuerte}>{a.local}</div><div style={chico}>Publicidad · a {distancia(a.m)}</div></div>{children}
    </div>
  </article>
);
function Publicidad() {
  const [tipo, setTipo] = useState('Todo');
  const [guardados, setGuardados] = useState([]);
  const lista = AVISOS.filter(a => a.m < 1000 && (tipo === 'Todo' || a.tipo === tipo));
  return (
    <>
      <Opciones nombre="Rubro" valor={tipo} onElegir={setTipo} lista={['Todo', 'Frescos', 'Almacén', 'Bebidas'].map(t => [t, t])} />
      {lista.map(a => (
        <Aviso key={a.id} a={a}>
          <Boton aria-pressed={guardados.includes(a.id)} etiqueta={'Guardar el aviso de ' + a.local} onClick={() => setGuardados(g => (g.includes(a.id) ? g.filter(x => x !== a.id) : [...g, a.id]))}
            style={{ minHeight: 44, padding: '0 14px', borderRadius: 22, background: C.fondo, font: texto(600, 15) }}>{guardados.includes(a.id) ? 'Guardado' : 'Guardar'}</Boton>
        </Aviso>
      ))}
    </>
  );
}

const VIAJES = { bici: ['Bici', 1800, 35], moto: ['Moto', 2600, 20], auto: ['Auto', 4300, 25] };
const PASOS = ['Buscando cadete', 'Yendo al comercio', 'En camino a tu casa', 'Entregado'];
function Cadeteria() {
  const [en, setEn] = useState('moto');
  const [paso, setPaso] = useState(-1);
  useEffect(() => {
    if (paso < 0 || paso > 2) return;
    const t = setTimeout(() => setPaso(paso + 1), 2200);
    return () => clearTimeout(t);
  }, [paso]);
  const [, precio, minutos] = VIAJES[en];
  if (paso >= 0) return (
    <>
      <div role="status" style={{ font: texto(700, 22, 1.25) }}>{PASOS[paso]}</div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, ...columna }}>
        {PASOS.map((p, i) => (
          <li key={p} style={{ display: 'flex', gap: 12, alignItems: 'center', font: texto(i === paso ? 600 : 400, 16), color: i <= paso ? C.texto : C.gris }}>
            <span style={{ width: 28, height: 28, borderRadius: 14, flex: 'none', display: 'grid', placeItems: 'center', background: i <= paso ? C.acento : C.pista, color: C.sobreAcento }}>{i <= paso && <Icono n="ok" s={18} />}</span>{p}
          </li>
        ))}
      </ol>
      <div style={{ ...caja, display: 'flex', alignItems: 'center', gap: 12 }}><Dibujo n="moto" s={30} /><div style={{ flex: 1 }}><div style={fuerte}>Cadete de ejemplo</div><div style={chico}>{VIAJES[en][0]} · llega en {minutos} min</div></div><Puntaje valor={4.8} /></div>
      <BotonGrande secundario onClick={() => setPaso(-1)}>{paso === 3 ? 'Pedir otro envío' : 'Cancelar el envío'}</BotonGrande>
    </>
  );
  return (
    <>
      <div style={{ ...caja, ...columna, gap: 10 }}>
        <Renglon izq="Retira en" der="Almacén Don Luis" /><Renglon izq="Entrega en" der="Tu casa" /><Renglon izq="Recorrido" der="1,4 km" />
      </div>
      <Sub>¿Cómo lo llevan?</Sub>
      <Opciones nombre="Vehículo" valor={en} onElegir={setEn} lista={Object.entries(VIAJES).map(([k, v]) => [k, v[0]])} />
      <Renglon grande izq="Envío" detalle={`Llega en ${minutos} minutos`} der={fmt(precio)} />
      <BotonGrande onClick={() => setPaso(0)}>Pedir cadete</BotonGrande>
    </>
  );
}

const CARRITO = [['Leche entera 1 Lt', 2, 1950], ['Yerba Playadito 500 Gr', 1, 3900], ['Fideos tirabuzón', 2, 1400]];
function Comprar() {
  const [cant, setCant] = useState(CARRITO.map(x => x[1]));
  const [entrega, setEntrega] = useState('retiro');
  const [medio, setMedio] = useState('qr');
  const [pago, setPago] = useState('');
  const reloj = useRef(0);
  useEffect(() => () => clearTimeout(reloj.current), []);
  const envio = entrega === 'envio' ? 2600 : 0, total = CARRITO.reduce((a, x, i) => a + x[2] * cant[i], 0);
  if (pago === 'listo') return (
    <>
      <Hecho titulo="Compra de ejemplo confirmada">Pedido 0042 en Almacén Don Luis. No se cobró nada: es una muestra.</Hecho>
      <Renglon grande izq="Total" der={fmt(total + envio)} />
      <Renglon izq="Puntos que sumarías" der="+13" />
      <BotonGrande secundario onClick={() => setPago('')}>Volver al carrito</BotonGrande>
    </>
  );
  return (
    <>
      <div style={fuerte}>Almacén Don Luis</div>
      {CARRITO.map(([n, , p], i) => (
        <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ font: texto(500, 16, 1.3) }}>{n}</div><div style={chico}>{fmt(p)} cada uno</div></div>
          <Boton etiqueta={'Menos ' + n} disabled={!cant[i]} onClick={() => setCant(cant.map((c, j) => (j === i ? c - 1 : c)))} style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo }}><Icono n="menos" s={20} /></Boton>
          <span style={{ width: 24, textAlign: 'center', font: texto(600, 17) }}>{cant[i]}</span>
          <Boton etiqueta={'Más ' + n} onClick={() => setCant(cant.map((c, j) => (j === i ? c + 1 : c)))} style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo }}><Icono n="mas" s={20} /></Boton>
        </div>
      ))}
      <Opciones nombre="Entrega" valor={entrega} onElegir={setEntrega} lista={[['retiro', 'Lo retiro'], ['envio', 'Con envío']]} />
      <Sub>¿Cómo pagás?</Sub>
      <Opciones nombre="Medio de pago" valor={medio} onElegir={setMedio} lista={[['qr', 'Billetera o QR'], ['tarjeta', 'Tarjeta guardada'], ['efectivo', 'Efectivo']]} />
      {envio > 0 && <Renglon izq="Envío" der={fmt(envio)} />}
      <Renglon grande izq="Total" der={fmt(total + envio)} />
      <BotonConDato falta={!total ? 'El carrito está vacío' : pago ? 'Procesando…' : ''} onClick={() => { setPago('va'); reloj.current = setTimeout(() => setPago('listo'), 1200); }}>{medio === 'efectivo' ? 'Hacer el pedido' : 'Pagar'} (ejemplo)</BotonConDato>
    </>
  );
}

const PAISES = { AR: ['Argentina', 'ARS', 'es-AR', 1], UY: ['Uruguay', 'UYU', 'es-UY', 0.03], BR: ['Brasil', 'BRL', 'pt-BR', 0.004], US: ['Estados Unidos', 'USD', 'en-US', 0.0007], ES: ['España', 'EUR', 'es-ES', 0.0006] };
const TEXTOS = {
  es: { lista: 'Lista', comprar: 'Comprando', gasto: 'Gasto', falta: 'Te faltan 4 productos', total: 'Total estimado', leche: 'Leche entera', pan: 'Pan', boton: 'Agregar producto' },
  en: { lista: 'List', comprar: 'Shopping', gasto: 'Spending', falta: '4 items left', total: 'Estimated total', leche: 'Whole milk', pan: 'Bread', boton: 'Add item' },
  pt: { lista: 'Lista', comprar: 'Comprando', gasto: 'Gastos', falta: 'Faltam 4 produtos', total: 'Total estimado', leche: 'Leite integral', pan: 'Pão', boton: 'Adicionar produto' },
};
function Idiomas() {
  const [idioma, setIdioma] = useState('es');
  const [pais, setPais] = useState('AR');
  const t = TEXTOS[idioma], [, moneda, region, cambio] = PAISES[pais];
  const plata = n => new Intl.NumberFormat(region, { style: 'currency', currency: moneda, maximumFractionDigits: moneda === 'ARS' ? 0 : 2 }).format(n * cambio);
  return (
    <>
      <Sub>Idioma</Sub>
      <Opciones nombre="Idioma" valor={idioma} onElegir={setIdioma} lista={[['es', 'Español'], ['en', 'English'], ['pt', 'Português']]} />
      <Sub>País</Sub>
      <Opciones nombre="País" valor={pais} onElegir={setPais} lista={Object.entries(PAISES).map(([k, v]) => [k, v[0]])} />
      <div lang={idioma} style={{ ...caja, ...columna, gap: 8, background: C.fondo }}>
        <div style={{ display: 'flex', gap: 16, font: texto(600, 15) }}><span style={{ color: C.acentoTexto }}>{t.lista}</span><span>{t.comprar}</span><span>{t.gasto}</span></div>
        <div style={{ font: texto(700, 20) }}>{t.falta}</div>
        <Renglon izq={t.leche} der={plata(1950)} /><Renglon izq={t.pan} der={plata(2800)} /><Renglon grande izq={t.total} der={plata(4750)} />
        <div style={{ textAlign: 'center', padding: 12, borderRadius: 24, background: C.acento, color: C.sobreAcento, font: texto(600, 16) }}>{t.boton}</div>
      </div>
      <Nota>Los cambios de moneda son aproximados, solo para el ejemplo.</Nota>
    </>
  );
}

function Zona() {
  const [zona, setZona] = useState('');
  const [km, setKm] = useState(1);
  const lista = AVISOS.map(a => ({ ...a, m: zona === 'norte' ? 8200 - a.m : a.m })).filter(a => a.m <= km * 1000).sort((a, b) => a.m - b.m);
  if (!zona) return (
    <>
      <Nota>Con tu permiso, la app mira dónde estás y trae solo lo que tenés cerca. Si preferís no darlo, elegís la zona a mano.</Nota>
      <BotonGrande onClick={() => setZona('centro')}><Icono n="mira" s={22} />Usar mi ubicación (ejemplo)</BotonGrande>
      <BotonGrande secundario onClick={() => setZona('norte')}>Elegir Zona Norte</BotonGrande>
    </>
  );
  return (
    <>
      <Opciones nombre="Zona" valor={zona} onElegir={setZona} lista={[['centro', 'Centro'], ['norte', 'Zona Norte']]} />
      <Opciones nombre="Distancia" valor={km} onElegir={setKm} lista={[1, 3, 10].map(k => [k, `Hasta ${k} km`])} />
      <Sub>{lista.length === 1 ? '1 promoción cerca' : `${lista.length} promociones cerca`}</Sub>
      {lista.map(a => <Aviso key={a.id} a={a} />)}
      {!lista.length && <Nota>Nada a esta distancia. Probá con más kilómetros.</Nota>}
    </>
  );
}

const VENTAS = [['Lun', 42], ['Mar', 58], ['Mié', 51], ['Jue', 66], ['Vie', 93], ['Sáb', 120], ['Dom', 37]];
function Proveedores() {
  const [vista, setVista] = useState('ventas');
  const [aviso, setAviso] = useState('');
  const [mio, setMio] = useState(null);
  const [stock, setStock] = useState([['Leche entera 1 Lt', 1950, true], ['Yerba Playadito 500 Gr', 3900, true], ['Queso cremoso x kg', 9800, false]]);
  const total = VENTAS.reduce((a, v) => a + v[1], 0), max = Math.max(...VENTAS.map(v => v[1]));
  return (
    <>
      <div style={fuerte}>Almacén Don Luis</div>
      <Opciones nombre="Panel" valor={vista} onElegir={setVista} lista={[['ventas', 'Ventas'], ['productos', 'Productos'], ['avisos', 'Publicidad']]} />
      {vista === 'ventas' && (
        <>
          <div><div style={{ font: texto(700, 30, 1.15) }}>{fmt(total * 1000)}</div><div style={chico}>vendidos esta semana en 86 pedidos</div></div>
          {VENTAS.map(([d, v]) => (
            <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 10, font: texto(v === max ? 600 : 400, 15) }}>
              <span style={{ width: 34 }}>{d}</span><div style={{ flex: 1 }}><Barra pct={v / max * 100} color={v === max ? C.acento : C.gris} /></div><span style={{ width: 78, textAlign: 'right' }}>{fmt(v * 1000)}</span>
            </div>
          ))}
        </>
      )}
      {vista === 'productos' && stock.map(([n, p, hay], i) => (
        <div key={n} style={{ ...caja, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={fuerte}>{n}</div><div style={chico}>{fmt(p)}</div></div>
          <Boton aria-pressed={hay} etiqueta={`${n}: ${hay ? 'hay stock' : 'sin stock'}`} onClick={() => setStock(stock.map((x, j) => (j === i ? [x[0], x[1], !x[2]] : x)))}
            style={{ minHeight: 44, padding: '0 14px', borderRadius: 22, font: texto(600, 15), background: hay ? C.acentoSuave : C.fondo }}>{hay ? 'Hay stock' : 'Sin stock'}</Boton>
        </div>
      ))}
      {vista === 'avisos' && (
        <form onSubmit={e => { e.preventDefault(); if (aviso.trim()) { setMio(aviso.trim()); setAviso(''); } }} style={columna}>
          <Campo etiqueta="Texto del aviso" value={aviso} maxLength={90} onChange={e => setAviso(e.target.value)} placeholder="Ej: 2x1 en fideos" />
          <BotonConDato type="submit" falta={!aviso.trim() && 'Escribí el aviso'}>Publicar aviso (ejemplo)</BotonConDato>
          {mio && <><Sub>Así lo ven tus vecinos</Sub><Aviso a={{ local: 'Almacén Don Luis', m: 90, texto: mio, color: '#8a5a1c' }} /></>}
        </form>
      )}
    </>
  );
}

const PLANES = [['Casas', 'Gratis', 'Lista, precios, puntos y descuentos.'], ['Comercio', '$ 9.900 por mes', 'Panel de ventas, productos y 4 avisos por mes.'], ['Comercio Plus', '$ 24.900 por mes', 'Avisos sin límite, varias sucursales y envíos.']];
function Web() {
  const [vista, setVista] = useState('web');
  const [plan, setPlan] = useState('');
  return (
    <>
      <Opciones nombre="Parte" valor={vista} onElegir={setVista} lista={[['web', 'Página web'], ['pagos', 'Planes y cobros']]} />
      {vista === 'web' ? (
        <div style={{ borderRadius: 18, overflow: 'hidden', border: `1px solid ${C.linea}` }}>
          <div style={{ background: C.cab, color: C.sobreCab, padding: '22px 18px 26px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, font: texto(700, 20) }}><Icono n="carro" s={26} />Shoply</div>
            <div style={{ font: texto(700, 28, 1.1), margin: '16px 0 8px' }}>La compra de tu casa, entre todos.</div>
            <div style={{ font: texto(400, 16, 1.45) }}>Armá la lista, encontrá dónde sale menos y sumá puntos en los negocios de tu barrio.</div>
            <div style={{ display: 'inline-block', marginTop: 16, padding: '12px 20px', borderRadius: 24, background: C.acento, color: C.sobreAcento, font: texto(600, 16) }}>Abrir la app</div>
          </div>
          <div style={{ padding: 18, ...columna }}>
            {[['lista', 'Una lista para toda la casa', 'Lo que agrega uno, lo ven todos.'], ['lupa', 'Precios de tu zona', 'Compará antes de salir.'], ['regalo', 'Puntos por comprar', 'Cambialos por descuentos.']].map(([i, t, d]) => (
              <div key={t} style={{ display: 'flex', gap: 12 }}><span style={{ color: C.acentoTexto }}><Icono n={i} s={26} /></span><div><div style={fuerte}>{t}</div><div style={chico}>{d}</div></div></div>
            ))}
            <div style={{ background: C.fondo, borderRadius: 16, padding: 14 }}><div style={fuerte}>¿Tenés un negocio?</div><div style={chico}>Sumalo y mostrale tus ofertas al barrio.</div></div>
          </div>
        </div>
      ) : (
        <>
          {plan && <Hecho titulo={'Plan ' + plan + ' elegido'}>Acá se abriría la página segura del servicio de cobro. En la muestra no se cobra nada.</Hecho>}
          {PLANES.map(([n, p, d]) => (
            <div key={n} style={caja}>
              <Renglon grande izq={n} der="" /><div style={{ font: texto(600, 16) }}>{p}</div><div style={{ ...chico, margin: '4px 0 10px' }}>{d}</div>
              {n !== 'Casas' && <BotonGrande secundario={plan !== n} onClick={() => setPlan(n)}>Elegir {n}</BotonGrande>}
            </div>
          ))}
          <Nota>Los precios son inventados.</Nota>
        </>
      )}
    </>
  );
}

const IDEAS = [
  { id: 'descuentos', icono: 'regalo', titulo: 'Descuentos con puntos', Vista: Descuentos, falta: 'Acordar con cada comercio qué descuento da y comprobar las compras, para que nadie sume puntos sin comprar.' },
  { id: 'publicidad', icono: 'anuncio', titulo: 'Publicidad de los locales', Vista: Publicidad, falta: 'Cuentas para comercios y alguien que revise los avisos antes de mostrarlos.' },
  { id: 'cadeteria', icono: 'moto', titulo: 'Cadetería', Vista: Cadeteria, falta: 'Acuerdo con una cadetería o cadetes propios, seguros y seguimiento por GPS.' },
  { id: 'comprar', icono: 'carro', titulo: 'Comprar y pagar', Vista: Comprar, falta: 'Cuenta de cobros a nombre de tu negocio (por ejemplo, Mercado Pago), facturación y comercios con productos cargados.' },
  { id: 'idiomas', icono: 'globo', titulo: 'Idiomas y países', Vista: Idiomas, falta: 'Traducir todos los textos y buscar una fuente de precios en cada país. No depende de terceros para empezar.' },
  { id: 'zona', icono: 'pin', titulo: 'Promociones de tu zona', Vista: Zona, falta: 'Que haya comercios publicando. La app ya sabe pedir la ubicación.' },
  { id: 'proveedores', icono: 'tienda', titulo: 'Panel para comercios', Vista: Proveedores, falta: 'Cuentas de comercio separadas de las casas y verificar que cada local sea de quien dice.' },
  { id: 'web', icono: 'web', titulo: 'Pagos y página web', Vista: Web, falta: 'Para la web, un dominio. Para cobrar, una cuenta de cobros, términos y política de privacidad.' },
];

export default function Futuro({ seccion, puntos }) {
  const [id, setId] = useState('');
  const s = seccion('futuro'), idea = IDEAS.find(x => x.id === id), arriba = useRef(null);
  useEffect(() => { if (!s.abierta) setId(''); }, [s.abierta]);
  useEffect(() => { const d = arriba.current && arriba.current.closest('[role=dialog]'); if (d) d.scrollTop = 0; }, [id]);
  return (
    <Seccion {...s} titulo="Lo que viene" resumen="8 ideas">
      <div ref={arriba} style={columna}>
        {!idea && (
          <>
            <Nota>Bocetos para recorrer. Los comercios, precios y ventas son inventados.</Nota>
            <div>
              {IDEAS.map((x, i) => (
                <button key={x.id} type="button" onClick={() => setId(x.id)} style={{ width: '100%', minHeight: 52, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: i ? `1px solid ${C.linea}` : 0 }}>
                  <span style={{ color: C.acentoTexto, display: 'flex' }}><Dibujo n={x.icono} s={26} /></span>
                  <span style={{ flex: 1, font: texto(600, 16) }}>{x.titulo}</span><span style={{ transform: 'rotate(-90deg)' }}><Icono n="abajo" s={20} /></span>
                </button>
              ))}
            </div>
          </>
        )}
        {idea && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Boton onClick={() => setId('')} etiqueta="Volver a las ideas" style={{ width: 44, height: 44, borderRadius: 22, background: C.fondo, flex: 'none' }}><span style={{ transform: 'rotate(90deg)', display: 'flex' }}><Icono n="abajo" s={22} /></span></Boton>
              <h3 style={{ margin: 0, flex: 1, font: texto(700, 19, 1.25) }}>{idea.titulo}</h3><span style={{ ...chico, flex: 'none' }}>Muestra</span>
            </div>
            <idea.Vista puntos={puntos} />
            <div style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 10 }}><div style={{ font: texto(600, 15) }}>Qué falta para que funcione</div><Nota>{idea.falta}</Nota></div>
          </>
        )}
      </div>
    </Seccion>
  );
}
