// Capa de datos Supabase para la app de compras del hogar.
// Login email+contraseña, realtime, y cola offline en localStorage.
import { createClient } from '@supabase/supabase-js';

import { idiomaActual, monedaDelLugar, presupuestoInicial, tr } from './lib/idioma.js';

const SUPABASE_URL = 'https://brgsvnxuvdupnjtwghqq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nNfKdMxaN3hNqqfXHncHHA_jCcfgG02'; // clave pública: los datos los protege RLS
const QUEUE_KEY = 'compras-casa-cola-v1';
const CACHE_KEY = 'compras-casa-cache-v1';

let sb = null;
export async function client() {
  if (sb) return sb;
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return sb;
}

export async function sesion() {
  const c = await client();
  const { data } = await c.auth.getSession();
  return data.session || null;
}
export async function entrar(email, pass) {
  const c = await client();
  const { data, error } = await c.auth.signInWithPassword({ email, password: pass });
  if (error) throw error;
  return data.session;
}
export async function registrar(email, pass, nombreHogar) {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email, password: pass });
  if (error) throw error;
  if (data.session) await asegurarHogar(nombreHogar || tr('Mi casa'));
  return data.session;
}
export async function salir() { const c = await client(); await c.auth.signOut(); }

export async function enviarRecuperacion(email) {
  const c = await client();
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + import.meta.env.BASE_URL });
  if (error) throw error;
}
export async function actualizarPassword(nuevaPass) {
  const c = await client();
  const { error } = await c.auth.updateUser({ password: nuevaPass });
  if (error) throw error;
}
// cb(event) se llama con cada cambio de auth de Supabase; nos importa 'PASSWORD_RECOVERY'
// (el usuario volvió del link del mail de recuperación).
export async function alCambiarAuth(cb) {
  const c = await client();
  const { data } = c.auth.onAuthStateChange((event) => cb(event));
  return () => data.subscription.unsubscribe();
}

export async function crearInvitacion(hogarId) {
  const c = await client();
  const { data, error } = await c.rpc('crear_invitacion', { p_hogar: hogarId });
  if (error) throw error;
  return data; // código
}
export async function aceptarInvitacion(codigo) {
  const c = await client();
  const { data, error } = await c.rpc('aceptar_invitacion', { p_codigo: codigo });
  if (error) throw error;
  return data; // hogarId
}

export async function miembros(hogarId) {
  const c = await client();
  const { data, error } = await c.rpc('miembros_hogar', { p_hogar: hogarId });
  if (error) throw error;
  return data || [];
}

export async function asegurarHogar(nombre) {
  const c = await client();
  // la última casa a la que se sumó: si aceptó una invitación, esa gana sobre la propia vacía
  const { data: ses } = await c.auth.getSession();
  const { data: mios, error: errMios } = await c.from('hogar_miembros').select('hogar_id')
    .eq('user_id', ses.session.user.id).order('creado_en', { ascending: false }).limit(1);
  if (errMios) throw errMios; // sin esto, un error de red crearía una casa duplicada
  if (mios && mios.length) return mios[0].hogar_id;
  // crear_hogar() inserta hogar + membresía + catálogos iniciales en una transacción
  const { data, error } = await c.rpc('crear_hogar', { p_nombre: nombre || 'Mi casa' });
  if (error) throw error;
  const moneda = monedaDelLugar(); // la base la crea en pesos argentinos
  if (moneda !== 'ARS') await c.from('hogares').update({ moneda, presupuesto_compra: presupuestoInicial(moneda) }).eq('id', data);
  return data;
}

// ── Lectura completa del estado del hogar ──
export async function cargar(hogarId) {
  const c = await client();
  const [hg, cats, coms, items, compras, precios] = await Promise.all([
    c.from('hogares').select('*').eq('id', hogarId).single(),
    c.from('categorias').select('*').eq('hogar_id', hogarId).order('orden'),
    c.from('comercios').select('*').eq('hogar_id', hogarId).order('nombre'),
    c.from('lista_items').select('*').eq('hogar_id', hogarId).order('creado_en'),
    c.from('compras').select('*').eq('hogar_id', hogarId).order('fecha', { ascending: false }),
    c.from('v_ultimo_precio').select('*').eq('hogar_id', hogarId),
  ]);
  // sin esto, una lectura fallida se vería como una casa vacía (y pisaría la copia guardada)
  const falla = [hg, cats, coms, items, compras, precios].find(r => r.error);
  if (falla) throw falla.error;
  const mapaPrecios = {}, vistos = {};
  const archivados = new Set((coms.data || []).filter(x => x.archivado).map(x => x.id));
  const nombreCom = id => ((coms.data || []).find(k => k.id === id) || {}).nombre || '—';
  (precios.data || []).forEach(p => {
    if (archivados.has(p.comercio_id) || !(Number(p.precio_unitario) > 0)) return;
    mapaPrecios[p.nombre] = mapaPrecios[p.nombre] || {};
    mapaPrecios[p.nombre][p.comercio_id] = Number(p.precio_unitario);
    (vistos[p.nombre] ||= {})[p.comercio_id] = { fecha: p.registrado_en, unidad: p.unidad };
  });
  const estado = {
    hogarId, moneda: (hg.data && hg.data.moneda) || 'ARS',
    presupuesto: hg.data ? Number(hg.data.presupuesto_compra) : 35000,
    // null: la base todavía no tiene corrido supabase/comunidad.sql
    comparte: hg.data && 'comparte_precios' in hg.data ? hg.data.comparte_precios : null,
    cats: (cats.data || []).map(x => ({ id: x.id, name: x.nombre, color: x.color })),
    stores: (coms.data || []).filter(x => !x.archivado).map(x => ({ id: x.id, name: x.nombre, localId: x.local_id || null, lat: x.lat, lng: x.lng })),
    items: (items.data || []).map(x => {
      const compra = x.compra_id ? (compras.data || []).find(k => k.id === x.compra_id) : null;
      return {
      id: x.id, name: x.nombre, cat: x.categoria_id, qty: Number(x.cantidad), unit: x.unidad,
      unitPrice: x.precio_unitario == null ? null : Number(x.precio_unitario),
      priceStore: x.precio_comercio_id, done: !!x.tildado,
      priceStoreName: x.precio_comercio_id ? nombreCom(x.precio_comercio_id) : null,
      locked: !!x.compra_id, boughtName: compra ? nombreCom(compra.comercio_id) : '—', boughtDate: compra ? compra.fecha : null,
      code: x.codigo_barras || 'sin código', prices: mapaPrecios[x.nombre] || {}, seen: vistos[x.nombre] || {},
      };
    }),
    sessions: (compras.data || []).filter(x => x.cerrada_en).map(x => ({
      id: x.id, store: x.comercio_id, storeName: nombreCom(x.comercio_id),
      total: Number(x.total), fecha: x.fecha, count: (items.data || []).filter(i => i.compra_id === x.id).length,
    })),
  };
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(estado)); } catch (e) {}
  return estado;
}
export function cache() {
  try { const t = localStorage.getItem(CACHE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}

// ── Escrituras, con cola offline ──
const OPS = {
  addItem: (c, p) => c.from('lista_items').insert({
    hogar_id: p.hogarId, categoria_id: p.cat, nombre: p.name, cantidad: p.qty, unidad: p.unit,
    codigo_barras: p.code && p.code !== 'sin código' ? p.code : null,
  }),
  setQty: (c, p) => c.from('lista_items').update({ cantidad: p.qty }).eq('id', p.id),
  setDone: (c, p) => c.from('lista_items').update({ tildado: p.done }).eq('id', p.id),
  editItem: (c, p) => c.from('lista_items').update({ nombre: p.name, categoria_id: p.cat }).eq('id', p.id),
  delItem: (c, p) => c.from('lista_items').delete().eq('id', p.id),
  setPrice: (c, p) => c.from('lista_items').update({
    precio_unitario: p.precio, precio_comercio_id: p.comercio, tildado: true,
  }).eq('id', p.id),
  addCat: (c, p) => c.from('categorias').insert({ hogar_id: p.hogarId, nombre: p.name, color: p.color }),
  delCat: (c, p) => c.from('categorias').delete().eq('id', p.id),
  addStore: async (c, p) => {
    const r = await c.from('comercios').insert({ hogar_id: p.hogarId, nombre: p.name, lat: p.lat, lng: p.lng });
    // el nombre ya existe: si estaba archivado, vuelve
    if (r.error && r.error.code === '23505') return c.from('comercios').update({ archivado: false, ...(p.lat != null && { lat: p.lat, lng: p.lng }) }).eq('hogar_id', p.hogarId).eq('nombre', p.name);
    return r;
  },
  moverStore: (c, p) => c.from('comercios').update({ lat: p.lat, lng: p.lng }).eq('id', p.id),
  // con compras no se puede borrar sin perder el historial: se archiva (supabase/arreglos.sql)
  delStore: async (c, p) => {
    const r = await c.from('comercios').delete().eq('id', p.id);
    if (r.error && r.error.code === '23503') return c.from('comercios').update({ archivado: true }).eq('id', p.id);
    return r;
  },
  setMoneda: (c, p) => c.from('hogares').update({ moneda: p.moneda, presupuesto_compra: p.monto }).eq('id', p.hogarId),
  setBudget: (c, p) => c.from('hogares').update({ presupuesto_compra: p.monto }).eq('id', p.hogarId),
  cerrar: async (c, p) => {
    const compra = { p_hogar: p.hogarId, p_comercio: p.comercio };
    const r = await c.rpc('cerrar_compra', { ...compra, p_fecha: p.fecha });
    if (!r.error || r.error.code !== 'PGRST202') return r;
    // la base todavía no tiene corrido el último supabase/arreglos.sql: se corrige la fecha después de cerrar
    const vieja = await c.rpc('cerrar_compra', compra);
    if (vieja.data && p.fecha) await c.from('compras').update({ fecha: p.fecha }).eq('id', vieja.data);
    return vieja;
  },
  guardarPrecio: (c, p) => c.from('precios').insert({
    hogar_id: p.hogarId, comercio_id: p.comercio, nombre: p.name, precio_unitario: p.precio, unidad: p.unit,
  }),
  compartirPrecio: (c, p) => c.rpc('compartir_precio', {
    p_hogar: p.hogarId, p_comercio: p.comercio, p_codigo: p.code, p_precio: p.precio, p_visto: p.visto,
  }),
};

function cola() { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; } }
function guardarCola(q) { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {} }
export function pendientes() { return cola().length; }

// La base rechazó el dato en sí: reintentar daría siempre lo mismo y trabaría la cola.
const sinArreglo = e => /^(22|23)\d{3}$|^22P02$|^PGRST204$/.test((e && e.code) || '');

export async function op(nombre, params) {
  const fn = OPS[nombre];
  if (!fn) throw new Error('op desconocida: ' + nombre);
  if (!navigator.onLine) { guardarCola(cola().concat([{ nombre, params }])); return { encolado: true }; }
  try {
    const c = await client();
    const r = await fn(c, params);
    if (r && r.error) throw r.error;
    return r;
  } catch (e) {
    if (sinArreglo(e)) { console.error('[' + nombre + ']', e); return { rechazado: true, error: e.message }; }
    guardarCola(cola().concat([{ nombre, params }]));
    return { encolado: true, error: e.message };
  }
}

export async function sincronizar() {
  const q = cola();
  if (!q.length || !navigator.onLine) return 0;
  guardarCola([]);
  const fallidas = [];
  for (const t of q) {
    try {
      const c = await client();
      const r = await OPS[t.nombre](c, t.params);
      if (r && r.error) throw r.error;
    } catch (e) { if (!sinArreglo(e)) fallidas.push(t); }
  }
  guardarCola(fallidas);
  return q.length - fallidas.length;
}

// ── Realtime ──
export async function escuchar(hogarId, onCambio) {
  const c = await client();
  const topic = 'hogar-' + hogarId;
  // El cliente reutiliza el canal si ya existe uno con este topic (de un intento
  // anterior en la misma pestaña, HMR, etc.) — hay que sacarlo antes o `canal.on(...)`
  // explota porque ese canal ya está `subscribe()`-ado.
  const previo = c.getChannels().find(ch => ch.topic === 'realtime:' + topic);
  if (previo) await c.removeChannel(previo);
  const canal = c.channel(topic);
  ['lista_items', 'categorias', 'comercios', 'compras', 'hogares'].forEach(tabla => {
    canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, () => onCambio(tabla));
  });
  canal.subscribe();
  return () => c.removeChannel(canal);
}

// ── Productos por código de barras (base compartida) ──
export async function buscarProducto(codigo) {
  const c = await client();
  const { data } = await c.from('productos').select('*').eq('codigo_barras', codigo).maybeSingle();
  return data || null;
}
export async function altaProducto(p) {
  const c = await client();
  const { data } = await c.from('productos').insert({
    codigo_barras: p.codigo, nombre: p.nombre, marca: p.marca || null, unidad: p.unidad || 'u',
  }).select('*').single();
  return data;
}
// ── Precios compartidos entre casas (supabase/comunidad.sql) ──
export async function participar(hogarId, si) {
  const c = await client();
  const { error } = await c.from('hogares').update({ comparte_precios: si }).eq('id', hogarId).select('id').single();
  if (error) throw error;
}
async function rpc(nombre, params) {
  const c = await client();
  const { data, error } = await c.rpc(nombre, params);
  if (error) throw error;
  return data;
}
export const mejoresPrecios = (hogarId, codigo, comercio, pos) => rpc('mejores_precios', {
  p_hogar: hogarId, p_codigo: codigo, p_comercio: comercio, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null,
});
export const localesCerca = (hogarId, pos) => rpc('locales_cerca', { p_hogar: hogarId, p_lat: pos.lat, p_lng: pos.lng });
export const vincularLocal = (hogarId, comercio, pos, nombre, local) => rpc('vincular_local', {
  p_hogar: hogarId, p_comercio: comercio, p_lat: pos.lat, p_lng: pos.lng, p_nombre: nombre, p_local: local,
});

// ── Reseñas y puntos (supabase/resenas_puntos.sql) ──
export const misPuntos = () => rpc('mis_puntos');
export const puntajes = hogarId => rpc('puntajes_comercios', { p_hogar: hogarId });
export const resenas = (hogarId, comercio) => rpc('resenas_comercio', { p_hogar: hogarId, p_comercio: comercio });
export const resenar = (hogarId, comercio, puntaje, texto) => rpc('resenar', { p_hogar: hogarId, p_comercio: comercio, p_puntaje: puntaje, p_texto: texto || null });
export const borrarResena = comercio => rpc('borrar_resena', { p_comercio: comercio });
export const denunciarResena = (hogarId, comercio, resena) => rpc('denunciar_resena', { p_hogar: hogarId, p_comercio: comercio, p_resena: resena });

// ── Panel para comercios (supabase/panel_comercios.sql) ──
export const miComercio = () => rpc('mi_comercio');
export const localesParaPedir = pos => rpc('locales_para_pedir', { p_lat: pos.lat, p_lng: pos.lng });
export const pedirComercio = (pos, nombre, contacto, local, rubro) => rpc('pedir_comercio', { p_lat: pos.lat, p_lng: pos.lng, p_nombre: nombre, p_contacto: contacto, p_local: local, p_rubro: rubro });
export const dejarComercio = () => rpc('dejar_comercio');
export const guardarFicha = f => rpc('guardar_ficha', { p_telefono: f.telefono, p_horario: f.horario, p_direccion: f.direccion, p_rubro: f.rubro });
export const guardarPrecioLocal = p => rpc('guardar_precio_local', { p_codigo: p.codigo || null, p_nombre: p.nombre, p_unidad: p.unidad, p_precio: p.precio, p_id: p.id });
export const borrarPrecioLocal = id => rpc('borrar_precio_local', { p_id: id });
export const confirmarPreciosLocal = () => rpc('confirmar_precios_local');
export const responderResena = (resena, texto) => rpc('responder_resena', { p_resena: resena, p_texto: texto });
export const publicarOferta = (texto, hasta) => rpc('publicar_oferta', { p_texto: texto, p_hasta: hasta });
export const quitarOferta = id => rpc('quitar_oferta', { p_id: id });
export const ofertasDenunciadas = () => rpc('ofertas_denunciadas');
export const resolverOferta = (id, quitar) => rpc('resolver_oferta', { p_id: id, p_quitar: quitar });
export const denunciarOferta = id => rpc('denunciar_oferta', { p_id: id });
// pos: opcional y redondeada a unos 100 metros. Sin ella, busca cerca de los comercios de la casa.
export const ofertasCerca = (hogarId, pos, km) => rpc('ofertas_cerca', { p_hogar: hogarId, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null, p_km: km });
export const crearDescuento = (titulo, puntos, cupo) => rpc('crear_descuento', { p_titulo: titulo, p_puntos: puntos, p_cupo: cupo });
export const quitarDescuento = id => rpc('quitar_descuento', { p_id: id });
export const revisarCodigo = codigo => rpc('revisar_codigo', { p_codigo: codigo });
export const usarCodigo = codigo => rpc('usar_codigo', { p_codigo: codigo });
export const descuentosCerca = (hogarId, pos, km) => rpc('descuentos_cerca', { p_hogar: hogarId, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null, p_km: km });
export const canjear = (hogarId, descuento) => rpc('canjear', { p_hogar: hogarId, p_descuento: descuento });
export const devolverCanje = id => rpc('devolver_canje', { p_id: id });
// ── Envíos a domicilio ──
// Después de mover un pedido, el servidor manda los avisos que quedaron anotados. Si falla, el pedido vale igual.
const avisar = async () => { const { data, error } = await (await client()).functions.invoke('avisar'); if (error) throw error; return data; };
const conAviso = async hecho => { const r = await hecho; avisar().catch(e => console.warn('[avisos]', e.message)); return r; };
export const claveAvisos = async () => (await avisar()).clave;
export const guardarAviso = (endpoint, p256dh, auth) => rpc('guardar_aviso', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_idioma: idiomaActual() });
export const quitarAviso = endpoint => rpc('quitar_aviso', { p_endpoint: endpoint });
export const configurarEnvio = e => rpc('configurar_envio', { p_activo: e.activo, p_precio: e.precio, p_km: e.km, p_minimo: e.minimo, p_nota: e.nota });
export const pedidosLocal = () => rpc('pedidos_local');
export const moverEnvio = (id, estado, total = null, motivo = null) => conAviso(rpc('mover_envio', { p_id: id, p_estado: estado, p_total: total, p_motivo: motivo }));
export const enviosCerca = (hogarId, pos) => rpc('envios_cerca', { p_hogar: hogarId, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null });
export const cotizarEnvio = (hogarId, local, items) => rpc('cotizar_envio', { p_hogar: hogarId, p_local: local, p_items: paraPedir(items) });
export const pedirEnvio = (hogarId, local, items, d, nota) => conAviso(rpc('pedir_envio', { p_hogar: hogarId, p_local: local, p_items: paraPedir(items), p_direccion: d.direccion, p_telefono: d.telefono, p_nota: nota, p_lat: d.lat, p_lng: d.lng, p_zona: Intl.DateTimeFormat().resolvedOptions().timeZone || null }));
export const pedidosCasa = hogarId => rpc('pedidos_casa', { p_hogar: hogarId });
export const cancelarEnvio = id => conAviso(rpc('cancelar_envio', { p_id: id }));
export const noLlegoEnvio = id => rpc('no_llego_envio', { p_id: id });
const paraPedir = items => items.map(i => ({ id: i.id, nombre: i.name.slice(0, 120), cantidad: i.qty, unidad: i.unit, codigo: /^\d{8,14}$/.test(i.code) ? i.code : null }));

export const solicitudesComercios = () => rpc('solicitudes_comercios');
export const resolverSolicitud = (id, aprobar) => rpc('resolver_solicitud', { p_id: id, p_aprobar: aprobar });

// precisa: exige el GPS, para no ubicar un comercio a varias cuadras
export async function ubicacion(precisa = false, gps = precisa) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(Object.assign(new Error('sin geolocalización'), { code: 2 }));
    navigator.geolocation.getCurrentPosition(
      p => (precisa && p.coords.accuracy > 150
        ? rej(Object.assign(new Error('ubicación imprecisa'), { code: 'imprecisa' }))
        : res({ lat: p.coords.latitude, lng: p.coords.longitude })),
      e => rej(e), { timeout: gps ? 15000 : 8000, enableHighAccuracy: gps });
  });
}
