// Dónde conviene comprar la lista: junta los precios que informan los supermercados (Precios Claros),
// los de las otras casas y los propios, y calcula cuánto saldría todo en cada comercio.
import { pedir } from './catalogos.js';
import { ahorroMinimo } from './idioma.js';
import { metros, mismo, plano, sucursales } from './locales.js';

export const RADIOS = [1, 3, 10, 30];
const DIA = 86400000, MAX_KM = 30, POR_CADENA = 3, MAX_SUCURSALES = 50, A_LA_VEZ = 6, FILAS = 6;
const esCodigo = c => /^\d{8,14}$/.test(c || '');
const codigoDe = it => (it.unit === 'u' && esCodigo(it.code) ? it.code : null);

// Puntos a 10 y 22 km en todas las direcciones: en una ciudad densa las sucursales más cercanas no pasan de pocos km.
const alrededor = pos => [[10, 4], [22, 6]].flatMap(([km, n]) => Array.from({ length: n }, (_, i) => {
  const a = (2 * Math.PI * i) / n;
  return { lat: pos.lat + (km / 111) * Math.cos(a), lng: pos.lng + (km / (111 * Math.cos(pos.lat * Math.PI / 180))) * Math.sin(a) };
}));

async function enTandas(lista, f) {
  const salida = [], cola = lista.map((x, i) => [x, i]);
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => {
    for (let t; (t = cola.shift());) salida[t[1]] = await f(t[0]).catch(() => f(t[0])).then(value => ({ value }), reason => ({ reason }));
  }));
  return salida;
}

// Solo viajan la zona redondeada (unos 100 metros) y los códigos de barras.
export async function preciosDeSupermercados(pos, items) {
  const codigos = [...new Set(items.map(codigoDe).filter(Boolean))];
  if (!codigos.length) return [];
  const lat = pos.lat.toFixed(3), lng = pos.lng.toFixed(3);
  const dentro = l => metros(pos, l) <= MAX_KM * 1000;
  let todas = await sucursales(lat, lng);
  if (todas.length >= 30 && todas.every(dentro)) {
    const mas = await Promise.allSettled([30, 60, 90].map(n => sucursales(lat, lng, n)));
    const cercanas = mas.flatMap(r => r.value || []);
    todas = todas.concat(cercanas);
    if (cercanas.length >= 90 && cercanas.every(dentro)) {
      const lejos = await enTandas(alrededor(pos), p => sucursales(p.lat.toFixed(3), p.lng.toFixed(3)));
      todas = todas.concat(lejos.flatMap(r => r.value || []));
    }
  }
  todas = [...new Map(todas.map(l => [l.id, l])).values()];
  const porCadena = {};
  const elegidas = todas.filter(dentro).sort((a, b) => metros(pos, a) - metros(pos, b))
    .map(l => ({ l, puesto: (porCadena[l.nombre] = (porCadena[l.nombre] || 0) + 1) })).filter(x => x.puesto <= POR_CADENA)
    .sort((a, b) => a.puesto - b.puesto).slice(0, MAX_SUCURSALES).map(x => x.l); // si no entran todas, que haya al menos una de cada cadena
  if (!elegidas.length) return [];
  const ids = elegidas.map(l => l.id).join(','), precios = {};
  const r = await enTandas(codigos, async codigo => {
    const d = await pedir(`https://d3e6htiiul5ek9.cloudfront.net/prod/producto?limit=50&id_producto=${codigo}&array_sucursales=${ids}`);
    (d.sucursales || []).forEach(s => {
      const p = Number(s.preciosProducto && s.preciosProducto.precioLista);
      if (p > 0) (precios[`${s.comercioId}-${s.banderaId}-${s.id}`] ||= {})[codigo] = p;
    });
  });
  if (r.every(x => x.reason)) throw r[0].reason;
  return elegidas.filter(l => precios[l.id]).map(l => ({ ...l, precios: precios[l.id] }));
}

// Un precio visto esta semana le gana al informado; uno más viejo, no.
function elegirPrecio(lista, ahora) {
  const visto = lista.filter(x => x.origen !== 'super').sort((a, b) => b.visto - a.visto);
  if (visto[0] && ahora - visto[0].visto <= 7 * DIA) return visto[0];
  return lista.find(x => x.origen === 'super') || visto[0];
}

// comunidad: [{ codigo, filas }] de mejores_precios. Devuelve los comercios con el precio de cada producto.
export function juntarLugares({ pos, supers, comunidad, stores, items, ahora = Date.now() }) {
  const lugares = supers.map(l => ({ ...l, clave: l.id, cadena: l.nombre, metros: metros(pos, l), por: {} }));
  const nuevo = l => { lugares.push({ por: {}, ...l }); return lugares[lugares.length - 1]; };
  const anotar = (l, it, dato) => (l.por[it.id] ||= []).push(dato);
  const deCodigo = c => items.filter(it => codigoDe(it) === c);

  lugares.forEach(l => Object.entries(l.precios).forEach(([c, p]) => deCodigo(c).forEach(it => anotar(l, it, { p, origen: 'super' }))));

  if (pos) {
    stores.filter(st => st.lat != null).forEach(st => {
      const sitio = { nombre: st.name, lat: Number(st.lat), lng: Number(st.lng) };
      const l = lugares.filter(x => !x.propio && x.lat != null && mismo(x, sitio)).sort((a, b) => metros(a, sitio) - metros(b, sitio))[0]
        || nuevo({ ...sitio, clave: 'c' + st.id, metros: metros(pos, sitio) });
      Object.assign(l, { propio: st.id, localId: st.localId, nombre: st.name });
    });
  }
  comunidad.forEach(({ codigo, filas }) => filas.filter(f => !f.raro).forEach(f => {
    const st = stores.find(x => x.localId && x.localId === f.local_id);
    const l = lugares.find(x => x.localId === f.local_id || (st && x.propio === st.id))
      || lugares.find(x => !x.localId && !x.propio && plano(x.nombre) === plano(f.nombre) && Math.abs(x.metros - f.metros) <= 60)
      || nuevo({ nombre: st ? st.name : f.nombre, clave: 'l' + f.local_id, metros: f.metros, propio: st && st.id });
    l.localId = f.local_id;
    const visto = new Date(f.visto_en).getTime();
    deCodigo(codigo).forEach(it => anotar(l, it, { p: Number(f.precio), origen: f.oficial ? 'comercio' : 'casa', visto }));
  }));
  lugares.filter(l => l.propio).forEach(l => items.forEach(it => {
    const p = it.prices && it.prices[l.propio], dato = it.seen && it.seen[l.propio];
    const visto = dato ? new Date(dato.fecha).getTime() : 0;
    if (!(p > 0) || !visto || ahora - visto > 30 * DIA || (dato.unidad && dato.unidad !== it.unit)) return;
    anotar(l, it, { p, origen: 'propio', visto });
  }));

  return lugares.map(({ por, precios, ...l }) => ({
    ...l, precios: Object.fromEntries(Object.entries(por).map(([id, lista]) => [id, elegirPrecio(lista, ahora)])),
  })).filter(l => Object.keys(l.precios).length);
}

const medio = v => { const o = v.slice().sort((a, b) => a - b); return (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2; };

export function comparar(lugares, items, km, aca) {
  const cerca = lugares.filter(l => l.metros <= km * 1000);
  const medios = {};
  items.forEach(it => {
    const v = cerca.filter(l => l.precios[it.id]).map(l => l.precios[it.id].p);
    if (v.length) medios[it.id] = medio(v);
  });
  const comparables = items.filter(it => medios[it.id] != null), sin = items.filter(it => medios[it.id] == null);
  const orden = cerca.map(l => ({
    ...l, esAca: !!l.propio && l.propio === aca, con: comparables.filter(it => l.precios[it.id]).length,
    // a lo que no tiene precio ahí se le pone el valor medio, para comparar parejo
    total: comparables.reduce((a, it) => a + it.qty * (l.precios[it.id] ? l.precios[it.id].p : medios[it.id]), 0),
  })).filter(l => l.con * 2 >= comparables.length) // con menos de la mitad, el total sería casi todo adivinado
  // primero los que tienen casi todos los precios: no se recomienda un total a medio adivinar
  const piso = Math.max(0, ...orden.map(l => l.con)) * 0.8;
  orden.forEach(l => { l.completo = l.con >= piso; });
  orden.sort((a, b) => b.completo - a.completo || a.total - b.total || b.con - a.con || a.metros - b.metros);
  const cadenas = new Set();
  const unicas = orden.filter(l => {
    const repetida = l.cadena && cadenas.has(l.cadena);
    if (l.cadena) cadenas.add(l.cadena);
    return !repetida || l.esAca;
  });
  const filas = unicas.filter((l, i) => i < FILAS || l.esAca);
  return { filas, comparables, sin, dividir: dividir(filas[0], cerca, comparables) };
}

// Una segunda parada solo cuenta con precios conocidos en los dos lugares, y si el ahorro justifica el viaje.
function dividir(base, cerca, items) {
  if (!base) return null;
  let mejor = null;
  cerca.filter(l => l.clave !== base.clave).forEach(l => {
    const alla = items.filter(it => base.precios[it.id] && l.precios[it.id] && l.precios[it.id].p < base.precios[it.id].p);
    const ahorro = alla.reduce((a, it) => a + it.qty * (base.precios[it.id].p - l.precios[it.id].p), 0);
    if (!mejor || ahorro > mejor.ahorro || (ahorro === mejor.ahorro && l.metros < mejor.lugar.metros)) mejor = { lugar: l, alla, ahorro };
  });
  if (!mejor || mejor.ahorro < Math.max(ahorroMinimo(), base.total * 0.05) || mejor.alla.length === items.length) return null;
  return { ...mejor, aca: items.filter(it => !mejor.alla.includes(it)) };
}
