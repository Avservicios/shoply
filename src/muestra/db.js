// Base de mentira para la muestra: todo vive en la memoria de la página y arranca de cero al recargar.
const hace = d => new Date(Date.now() - d * 86400000);
const dia = d => { const x = hace(d); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
let n = 100;
const id = () => 'm' + ++n;
const e = {
  hogarId: 'h1', presupuesto: 45000, comparte: true,
  cats: [['c1', 'Frescos', '#f8a5c2'], ['c2', 'Almacén', '#b39ddb'], ['c3', 'Bebidas', '#4dd0e1'], ['c4', 'Ferretería', '#ffb74d'], ['c5', 'Farmacia', '#81c784']].map(([i, name, color]) => ({ id: i, name, color })),
  stores: [
    { id: 's1', name: 'Almacén Don Luis', localId: 'l1', lat: -34.6037, lng: -58.3816 },
    { id: 's2', name: 'Verdulería La Huerta', localId: 'l2', lat: -34.6052, lng: -58.383 },
    { id: 's3', name: 'Súper del Barrio', localId: 'l3', lat: -34.601, lng: -58.379 },
  ],
  items: [], sessions: [
    { id: 'k1', store: 's1', storeName: 'Almacén Don Luis', total: 18400, fecha: dia(3), count: 6 },
    { id: 'k2', store: 's3', storeName: 'Súper del Barrio', total: 32750, fecha: dia(9), count: 11 },
  ],
};
const item = (name, cat, qty, unit, mas) => ({ id: id(), name, cat, qty, unit, unitPrice: null, priceStore: null, priceStoreName: null, done: false, locked: false, boughtName: '—', boughtDate: null, code: 'sin código', prices: {}, seen: {}, ...mas });
e.items = [
  item('Tomate', 'c1', 1, 'kg', { prices: { s2: 2400 } }),
  item('Leche entera La Serenísima 1 Lt', 'c1', 2, 'u', { code: '7790742333605', prices: { s1: 1950, s3: 1790 } }),
  item('Yerba Mate Suave con Palo Playadito 500 Gr', 'c2', 1, 'u', { code: '7793704000911', prices: { s1: 3900, s3: 3650 } }),
  item('Fideos tirabuzón', 'c2', 2, 'u', { prices: { s1: 1400 } }),
];
const mov = [{ motivo: 'compra', puntos: 16, detalle: 'Almacén Don Luis', creado_en: hace(3) }, { motivo: 'resena', puntos: 5, detalle: 'Súper del Barrio', creado_en: hace(8) }, { motivo: 'compra', puntos: 21, detalle: 'Súper del Barrio', creado_en: hace(9) }, ...[28, 30, 25, 27, 28].map((puntos, i) => ({ motivo: 'compra', puntos, detalle: i % 2 ? 'Verdulería La Huerta' : 'Súper del Barrio', creado_en: hace(16 + i * 7) }))];
const opiniones = {
  s1: [{ id: 'r1', puntaje: 5, texto: 'Don Luis siempre te guarda lo que encargás. Buenos precios en fiambres.', creada_en: hace(4) }, { id: 'r2', puntaje: 4, texto: 'Atienden rápido, a la tarde se llena.', creada_en: hace(12) }],
  s2: [{ id: 'r3', puntaje: 4, texto: 'La fruta llega fresca los martes y viernes.', creada_en: hace(6) }],
  s3: [{ id: 'r4', puntaje: 3, texto: null, creada_en: hace(8), mia: true, de_casa: true }, { id: 'r5', puntaje: 4, texto: 'Mucha variedad. Las cajas son lentas.', creada_en: hace(15) }],
};

export const sesion = async () => ({ user: { id: 'u1' } });
export const entrar = sesion, registrar = sesion;
export const salir = async () => {}, enviarRecuperacion = salir, actualizarPassword = salir;
export const alCambiarAuth = async () => () => {};
export const crearInvitacion = async () => 'muestra', aceptarInvitacion = async () => 'h1', asegurarHogar = async () => 'h1';
export const miembros = async () => [{ email: 'vos@ejemplo.com', rol: 'dueño', desde: hace(60), soy_yo: true }, { email: 'familia@ejemplo.com', rol: 'miembro', desde: hace(40), soy_yo: false }];
export const cache = () => null, pendientes = () => 0, sincronizar = async () => 0, escuchar = async () => () => {};
export const cargar = async () => structuredClone(e);

const uno = i => e.items.find(x => x.id === i) || {};
const nombre = s => (e.stores.find(x => x.id === s) || {}).name || '—';
const OPS = {
  addItem: p => { const igual = e.items.find(x => x.name === p.name); e.items.push(item(p.name, p.cat, p.qty, p.unit, { code: p.code || 'sin código', prices: igual ? igual.prices : {} })); },
  setQty: p => { uno(p.id).qty = p.qty; }, setDone: p => { uno(p.id).done = p.done; }, editItem: p => { Object.assign(uno(p.id), { name: p.name, cat: p.cat }); },
  delItem: p => { e.items = e.items.filter(x => x.id !== p.id); },
  setPrice: p => { Object.assign(uno(p.id), { unitPrice: p.precio, priceStore: p.comercio, priceStoreName: nombre(p.comercio), done: true }); },
  addCat: p => { e.cats.push({ id: id(), name: p.name, color: p.color }); }, delCat: p => { e.cats = e.cats.filter(x => x.id !== p.id); },
  addStore: p => { e.stores.push({ id: id(), name: p.name, localId: null, lat: p.lat ?? null, lng: p.lng ?? null }); },
  moverStore: p => { Object.assign(e.stores.find(x => x.id === p.id), { lat: p.lat, lng: p.lng }); }, delStore: p => { e.stores = e.stores.filter(x => x.id !== p.id); },
  setBudget: p => { e.presupuesto = p.monto; },
  guardarPrecio: p => { e.items.filter(x => x.name === p.name).forEach(x => { x.prices = { ...x.prices, [p.comercio]: p.precio }; }); },
  compartirPrecio: () => ({ data: true }),
  cerrar: p => {
    const van = e.items.filter(x => x.done && !x.locked && x.unitPrice != null), total = van.reduce((a, x) => a + x.unitPrice * x.qty, 0);
    van.forEach(x => Object.assign(x, { locked: true, boughtName: nombre(p.comercio), boughtDate: dia(0) }));
    e.sessions.unshift({ id: id(), store: p.comercio, storeName: nombre(p.comercio), total, fecha: dia(0), count: van.length });
    mov.unshift({ motivo: 'compra', puntos: 10 + Math.min(20, van.length), detalle: nombre(p.comercio), creado_en: new Date() });
  },
};
export const op = async (que, p) => OPS[que](p) || {};

const PRODUCTOS = { 7790895000997: { nombre: 'Coca Cola Sabor Original 2.25 Lt', marca: 'COCA COLA', unidad: 'u' } };
export const buscarProducto = async c => { await new Promise(r => setTimeout(r, 500)); return PRODUCTOS[c] || null; };
export const altaProducto = async p => { PRODUCTOS[p.codigo] = p; };
export const participar = async (_, si) => { e.comparte = si; };
export const mejoresPrecios = async () => [
  { local_id: 'l3', nombre: 'Súper del Barrio', metros: 420, precio: 3450, visto_en: hace(1), es_aca: false, casas: 3, raro: false, mio_en: null },
  { local_id: 'l1', nombre: 'Almacén Don Luis', metros: 90, precio: 3700, visto_en: hace(2), es_aca: true, casas: 2, raro: false, mio_en: new Date() }];
export const localesCerca = async () => [];
export const vincularLocal = async (_, c) => { e.stores.find(x => x.id === c).localId = 'l' + c; return 'l' + c; };
export const ubicacion = async () => ({ lat: -34.6037, lng: -58.3816 });

export const misPuntos = async () => ({ total: mov.reduce((a, m) => a + m.puntos, 0), movimientos: mov.slice() });
export const puntajes = async () => Object.entries(opiniones).filter(([, l]) => l.length).map(([c, l]) => ({ comercio_id: c, cantidad: l.length, promedio: l.reduce((a, r) => a + r.puntaje, 0) / l.length, mio: (l.find(r => r.mia) || {}).puntaje || null }));
export const resenas = async (_, c) => ({ puede: e.sessions.some(x => x.store === c), publica: true, resenas: (opiniones[c] || []).slice().sort((a, b) => !!b.mia - !!a.mia) });
export const resenar = async (_, c, puntaje, texto) => {
  if (!(opiniones[c] ||= []).some(r => r.mia)) mov.unshift({ motivo: 'resena', puntos: 5, detalle: nombre(c), creado_en: new Date() });
  opiniones[c] = opiniones[c].filter(r => !r.mia).concat({ id: id(), puntaje, texto, creada_en: new Date(), mia: true, de_casa: true });
};
export const borrarResena = async c => { opiniones[c] = opiniones[c].filter(r => !r.mia); };
export const denunciarResena = async () => {};
