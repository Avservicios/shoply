// Base de mentira para la muestra: todo vive en la memoria de la página y arranca de cero al recargar.
const hace = d => new Date(Date.now() - d * 86400000);
const dia = d => { const x = hace(d); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
let n = 100;
const id = () => 'm' + ++n;
const e = {
  hogarId: 'h1', moneda: 'ARS', presupuesto: 45000, comparte: true,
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
const mov = [{ motivo: 'canje', puntos: -50, detalle: 'Dos facturas de regalo · Panadería Sol', creado_en: hace(4) }, { motivo: 'compra', puntos: 25, detalle: 'Panadería Sol', creado_en: hace(5) }, { motivo: 'compra', puntos: 25, detalle: 'Panadería Sol', creado_en: hace(6) }, { motivo: 'compra', puntos: 16, detalle: 'Almacén Don Luis', creado_en: hace(3) }, { motivo: 'resena', puntos: 5, detalle: 'Súper del Barrio', creado_en: hace(8) }, { motivo: 'compra', puntos: 21, detalle: 'Súper del Barrio', creado_en: hace(9) }, ...[28, 30, 25, 27, 28].map((puntos, i) => ({ motivo: 'compra', puntos, detalle: i % 2 ? 'Verdulería La Huerta' : 'Súper del Barrio', creado_en: hace(16 + i * 7) }))];
const opiniones = {
  s1: [{ id: 'r1', puntaje: 5, texto: 'Don Luis siempre te guarda lo que encargás. Buenos precios en fiambres.', creada_en: hace(4), respuesta: '¡Gracias! Los viernes entra fiambre fresco.' }, { id: 'r2', puntaje: 4, texto: 'Atienden rápido, a la tarde se llena.', creada_en: hace(12) }],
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
  setMoneda: p => { e.moneda = p.moneda; e.presupuesto = p.monto; },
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
  { local_id: 'l3', nombre: 'Súper del Barrio', metros: 420, precio: 3450, visto_en: hace(1), es_aca: false, casas: 3, raro: false, mio_en: null, oficial: true },
  { local_id: 'l1', nombre: 'Almacén Don Luis', metros: 90, precio: 3700, visto_en: hace(2), es_aca: true, casas: 2, raro: false, mio_en: new Date() }];
export const localesCerca = async () => [];
export const vincularLocal = async (_, c) => { e.stores.find(x => x.id === c).localId = 'l' + c; return 'l' + c; };
export const ubicacion = async () => ({ lat: -34.6037, lng: -58.3816 });

// ── Panel para comercios ──
const enDias = n => { const d = new Date(Date.now() + n * 864e5); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const OFERTAS = [
  { id: 'o1', nombre: 'Almacén Don Luis', texto: 'Llevando dos fiambres, el pan va de regalo.', hasta: enDias(4), metros: null, de_casa: true, propia: false },
  { id: 'o2', nombre: 'Verdulería La Huerta', texto: 'Cajón de tomate perita a mitad de precio.', hasta: enDias(0), metros: null, de_casa: false, propia: false },
  { id: 'o3', nombre: 'Súper del Barrio', texto: 'Martes de bebidas: 20% menos en toda la góndola.', hasta: enDias(1), metros: null, de_casa: false, propia: false },
];
let denunciadas = [{ id: 'o9', nombre: 'Mayorista Norte', texto: 'Aceite gratis para todos.', denuncias: 3, oculta: true }];
const RUBRO = ['almacen', 'verduleria', 'almacen'], METROS = [90, 180, 1420];
// con mapa, la zona de ejemplo queda lejos de todo si se corre más de lo que se pide
const enZona = (lista, pos, km) => lista.map((o, i) => ({ ...o, rubro: RUBRO[i], metros: pos ? METROS[i] : null })).filter((_, i) => METROS[i] <= km * 1000 && (!pos || Math.abs(pos.lat + 34.6037) * 111 <= km));
export const ofertasCerca = async (_, pos, km) => enZona(OFERTAS, pos, km);
export const denunciarOferta = async () => {};
export const publicarOferta = async (texto, hasta) => { negocio.ofertas = negocio.ofertas.concat({ id: id(), texto, hasta, oculta: false }).sort((a, b) => a.hasta.localeCompare(b.hasta)); };
export const crearDescuento = async (titulo, puntos, cupo) => { negocio.descuentos = negocio.descuentos.concat({ id: id(), titulo, puntos, cupo, entregados: 0, usados: 0 }); };
export const quitarDescuento = async i => { negocio.descuentos = negocio.descuentos.filter(d => d.id !== i); };
const enCaja = { ABC234: { titulo: '15% en golosinas', estado: 'vale', usado_en: null, vence_en: new Date(Date.now() + 864e5) } };
export const revisarCodigo = async c => (enCaja[c] ? { ...enCaja[c] } : null);
export const usarCodigo = async c => { Object.assign(enCaja[c], { estado: 'usado', usado_en: new Date() }); negocio.descuentos[0].usados++; };
export const quitarOferta = async i => { negocio.ofertas = negocio.ofertas.filter(o => o.id !== i); };
export const ofertasDenunciadas = async () => structuredClone(denunciadas);
export const resolverOferta = async i => { denunciadas = denunciadas.filter(o => o.id !== i); };
const LOCALES = { s1: { telefono: '351 555 0101', horario: 'Lunes a sábado de 8 a 13 y de 17 a 21', direccion: 'Mitre 450', precios: [{ nombre: 'Jamón cocido', unidad: 'kg', precio: 12900 }, { nombre: 'Leche entera La Serenísima 1 Lt', unidad: 'u', precio: 1950 }, { nombre: 'Queso cremoso', unidad: 'kg', precio: 9800 }] } };
let negocio = {
  nombre: 'Kiosco La Esquina', estado: 'aprobado', contacto: '351 555 0199', rubro: 'kiosco', casas: 14,
  ficha: { telefono: '351 555 0199', horario: 'Todos los días de 7 a 23', direccion: null },
  precios: [
    { id: 'p1', codigo: '7790895000997', nombre: 'Coca Cola Sabor Original 2.25 Lt', unidad: 'u', precio: 3600, actualizado_en: hace(2), vencido: false },
    { id: 'p2', codigo: null, nombre: 'Pan francés', unidad: 'kg', precio: 2800, actualizado_en: hace(0), vencido: false },
    { id: 'p3', codigo: '7793704000911', nombre: 'Yerba Mate Suave con Palo Playadito 500 Gr', unidad: 'u', precio: 4100, actualizado_en: hace(34), vencido: true },
  ],
  por_usar: 3,
  envio: { activo: true, precio: 1200, km: 2, minimo: 0, nota: 'De 9 a 21. Efectivo o transferencia.' },
  descuentos: [{ id: 'g1', titulo: '15% en golosinas', puntos: 100, cupo: 30, entregados: 9, usados: 6 }],
  ofertas: [{ id: 'f1', texto: 'Dos gaseosas y te llevás una picada.', hasta: enDias(3), oculta: false }],
  resenas: [
    { id: 'q1', puntaje: 5, texto: 'Siempre abierto y con buena onda.', creada_en: hace(1), respuesta: null },
    { id: 'q2', puntaje: 3, texto: 'A veces no tienen cambio.', creada_en: hace(7), respuesta: 'Tenés razón, ahora también aceptamos transferencia.' },
    { id: 'q3', puntaje: 4, texto: null, creada_en: hace(20), respuesta: null },
  ],
};
let pedidos = [
  { id: 'd1', nombre: 'Verdulería La Huerta', lat: -34.6052, lng: -58.383, contacto: '351 555 0142', estado: 'pendiente', pedido_en: hace(1) },
  { id: 'd2', nombre: 'Almacén Don Luis', lat: -34.6037, lng: -58.3816, contacto: '351 555 0101', estado: 'aprobado', pedido_en: hace(12) },
];
export const miComercio = async () => structuredClone({ comercio: negocio, administra: true, pendientes: pedidos.filter(p => p.estado === 'pendiente').length + denunciadas.length });
export const localesParaPedir = async () => [{ id: 'l1', nombre: 'Almacén Don Luis', metros: 12 }, { id: 'l3', nombre: 'Súper del Barrio', metros: 140 }];
export const pedirComercio = async (_, nom, contacto, local, rubro) => {
  if (local === 'l1') throw Object.assign(new Error('ese local ya tiene responsable'), { code: 'P0002' });
  negocio = { nombre: local ? 'Súper del Barrio' : nom, contacto, rubro, estado: 'pendiente' };
};
export const dejarComercio = async () => { negocio = null; };
export const guardarFicha = async f => { negocio.ficha = { ...f }; negocio.rubro = f.rubro; };
export const guardarPrecioLocal = async p => {
  const x = { ...p, codigo: p.codigo || null, id: p.id || id(), actualizado_en: new Date(), vencido: false };
  negocio.precios = negocio.precios.filter(y => y.id !== x.id && (!x.codigo || y.codigo !== x.codigo)).concat(x).sort((a, b) => a.nombre.localeCompare(b.nombre));
};
export const borrarPrecioLocal = async i => { negocio.precios = negocio.precios.filter(p => p.id !== i); };
export const confirmarPreciosLocal = async () => { negocio.precios.forEach(p => Object.assign(p, { actualizado_en: new Date(), vencido: false })); };
export const responderResena = async (i, t) => { negocio.resenas.find(r => r.id === i).respuesta = t || null; };
export const solicitudesComercios = async () => structuredClone(pedidos);
export const resolverSolicitud = async (i, si) => { pedidos = si ? pedidos.map(p => (p.id === i ? { ...p, estado: 'aprobado' } : p)) : pedidos.filter(p => p.id !== i); };

let codigos = [{ id: 'k0', codigo: 'H7K2MP', titulo: 'Dos facturas de regalo', comercio: 'Panadería Sol', puntos: 50, vence_en: new Date(Date.now() + 3 * 864e5) }];
const premios = [
  { id: 'v1', nombre: 'Almacén Don Luis', titulo: '10% en fiambres', puntos: 100, quedan: 12, metros: null, de_casa: true, ya: false },
  { id: 'v2', nombre: 'Verdulería La Huerta', titulo: '1 kg de papas gratis', puntos: 50, quedan: 0, metros: null, de_casa: false, ya: false },
  { id: 'v3', nombre: 'Súper del Barrio', titulo: '$ 5.000 menos en compras de más de $ 30.000', puntos: 400, quedan: 80, metros: null, de_casa: false, ya: false },
];
export const descuentosCerca = async (_, pos, km) => enZona(premios, pos, km);
export const canjear = async (_, i) => {
  const p = premios.find(x => x.id === i);
  p.ya = true; p.quedan--;
  codigos = codigos.concat({ id: 'k' + i, premio: i, codigo: 'R4T9XC', titulo: p.titulo, comercio: p.nombre, puntos: p.puntos, vence_en: new Date(Date.now() + 7 * 864e5) });
  mov.unshift({ motivo: 'canje', codigo: 'k' + i, puntos: -p.puntos, detalle: p.titulo + ' · ' + p.nombre, creado_en: new Date() });
};
export const devolverCanje = async i => {
  const k = codigos.find(x => x.id === i), p = premios.find(x => x.id === k.premio), m = mov.findIndex(x => x.codigo === i);
  if (p) { p.ya = false; p.quedan++; }
  if (m >= 0) mov.splice(m, 1);
  codigos = codigos.filter(x => x !== k);
};
// ── Envíos a domicilio: acá el comercio contesta solo, a los pocos segundos ──
export const ritmoPedidos = 2000;
const enMin = m => new Date(Date.now() - m * 60000);
const LLEVAN = [
  { id: 'l1', nombre: 'Almacén Don Luis', precio: 1500, km: 3, minimo: 0, nota: 'De 9 a 13 y de 17 a 20', de_casa: true },
  { id: 'l3', nombre: 'Súper del Barrio', precio: 2600, km: 5, minimo: 15000, nota: 'Pagás con tarjeta al recibir', de_casa: true },
];
const LOCAL = { l1: 's1', l3: 's3' };
let mios = [{ id: 'e0', comercio: 'Almacén Don Luis', estado: 'entregado', items: [{ nombre: 'Pan francés', cantidad: 1, unidad: 'kg', precio: 2800 }], envio: 1500, total: 2800, moneda: 'ARS', creado_en: hace(6), actualizado_en: hace(6) }];
export const enviosCerca = async (_, pos) => LLEVAN.map(l => ({ ...l, metros: pos ? { l1: 90, l3: 420 }[l.id] : null }));
export const cotizarEnvio = async (_, l, items) => items.map(i => (i.prices || {})[LOCAL[l]] ?? null);
export const pedirEnvio = async (_, l, items) => {
  const x = LLEVAN.find(y => y.id === l);
  mios.unshift({ id: id(), comercio: x.nombre, estado: 'nuevo', items: items.map(i => ({ nombre: i.name, cantidad: i.qty, unidad: i.unit, precio: (i.prices || {})[LOCAL[l]] ?? null })), envio: x.precio, total: null, moneda: e.moneda, creado_en: new Date(), telefono: '351 555 0101', lista: items.map(i => i.id), local: LOCAL[l] });
};
const anotarEntrega = p => {
  const van = e.items.filter(x => p.lista.includes(x.id) && !x.locked), k = id();
  van.forEach(x => Object.assign(x, { locked: true, done: true, unitPrice: p.items[p.lista.indexOf(x.id)].precio, boughtName: p.comercio, boughtDate: dia(0), envio: p.id }));
  e.sessions.unshift({ id: k, store: p.local, storeName: p.comercio, total: p.total + p.envio, fecha: dia(0), count: van.length });
  mov.unshift({ motivo: 'compra', puntos: 10 + Math.min(20, van.length), detalle: p.comercio, creado_en: new Date(), compra: k });
  Object.assign(p, { compra: k, sumado: p.total + p.envio, tachados: van.length, actualizado_en: new Date() });
};
export const noLlegoEnvio = async i => {
  const p = mios.find(x => x.id === i);
  e.items.filter(x => x.envio === i).forEach(x => Object.assign(x, { locked: false, done: false, unitPrice: null, envio: null }));
  e.sessions = e.sessions.filter(x => x.id !== p.compra);
  mov.splice(mov.findIndex(m => m.compra === p.compra), 1);
  Object.assign(p, { compra: null, sumado: null });
};
export const pedidosCasa = async () => {
  mios.filter(p => ['nuevo', 'aceptado', 'en_camino'].includes(p.estado)).forEach(p => {
    const s = (Date.now() - p.creado_en) / 1000;
    p.estado = s < 7 ? 'nuevo' : s < 14 ? 'aceptado' : s < 24 ? 'en_camino' : 'entregado';
    if (s >= 7) p.total = Math.round(p.items.reduce((a, i) => a + (i.precio ?? 2000) * i.cantidad, 0));
    if (p.estado === 'entregado') anotarEntrega(p);
  });
  return structuredClone(mios);
};
export const cancelarEnvio = async i => { mios.find(p => p.id === i).estado = 'cancelado'; };
let llegan = [
  { id: 'w1', estado: 'nuevo', items: [{ nombre: 'Coca Cola Sabor Original 2.25 Lt', cantidad: 2, unidad: 'u', precio: 3600 }, { nombre: 'Pan francés', cantidad: 0.5, unidad: 'kg', precio: 2800 }, { nombre: 'Hielo', cantidad: 1, unidad: 'u', precio: null }], envio: 1200, total: null, moneda: 'ARS', metros: 640, direccion: 'Belgrano 812, 2.º B', telefono: '351 555 0123', nota: 'Pago con transferencia.', lat: -34.606, lng: -58.386, creado_en: enMin(4), actualizado_en: enMin(4) },
  { id: 'w0', estado: 'entregado', items: [{ nombre: 'Pan francés', cantidad: 1, unidad: 'kg', precio: 2800 }], envio: 1200, total: 2800, moneda: 'ARS', metros: 300, creado_en: enMin(190), actualizado_en: enMin(150) },
];
export const pedidosLocal = async () => structuredClone(llegan);
export const moverEnvio = async (i, estado, total, motivo) => {
  const p = llegan.find(x => x.id === i);
  Object.assign(p, { estado, motivo, total: total || p.total, actualizado_en: new Date() });
};
export const configurarEnvio = async x => { negocio.envio = { ...x }; };
export const misPuntos = async () => ({ canjes_quedan: 2 - codigos.length, codigos: codigos.slice(), total: mov.reduce((a, m) => a + m.puntos, 0), movimientos: mov.slice() });
export const puntajes = async () => Object.entries(opiniones).filter(([, l]) => l.length).map(([c, l]) => ({ comercio_id: c, cantidad: l.length, promedio: l.reduce((a, r) => a + r.puntaje, 0) / l.length, mio: (l.find(r => r.mia) || {}).puntaje || null }));
export const resenas = async (_, c) => ({ puede: e.sessions.some(x => x.store === c), publica: true, propio: false, local: LOCALES[c] || null, ofertas: c === 's1' ? OFERTAS.slice(0, 1) : [], resenas: (opiniones[c] || []).slice().sort((a, b) => !!b.mia - !!a.mia) });
export const resenar = async (_, c, puntaje, texto) => {
  if (!(opiniones[c] ||= []).some(r => r.mia)) mov.unshift({ motivo: 'resena', puntos: 5, detalle: nombre(c), creado_en: new Date() });
  opiniones[c] = opiniones[c].filter(r => !r.mia).concat({ id: id(), puntaje, texto, creada_en: new Date(), mia: true, de_casa: true });
};
export const borrarResena = async c => { opiniones[c] = opiniones[c].filter(r => !r.mia); };
export const denunciarResena = async () => {};
