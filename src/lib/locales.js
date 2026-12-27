// Locales cercanos para el mapa. Se consulta con la ubicación redondeada a unos 100 metros
// y sin ningún dato de la casa ni de la cuenta.
import { pedir, limpiar } from './catalogos.js';
import { monedaActual } from './idioma.js';

export const plano = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function metros(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.sqrt(h)));
}

const TIPOS = {
  supermarket: ['Supermercado', 'carro'], wholesale: ['Mayorista', 'carro'], convenience: ['Almacén', 'caja'], general: ['Almacén', 'caja'],
  deli: ['Fiambrería', 'caja'], cheese: ['Quesería', 'caja'], kiosk: ['Kiosco', 'caja'], greengrocer: ['Verdulería', 'hoja'], farm: ['Verdulería', 'hoja'],
  marketplace: ['Feria', 'hoja'], butcher: ['Carnicería', 'caja'], seafood: ['Pescadería', 'caja'], bakery: ['Panadería', 'caja'],
  beverages: ['Bebidas', 'botella'], alcohol: ['Bebidas', 'botella'], pharmacy: ['Farmacia', 'cruz'], chemist: ['Perfumería', 'cruz'],
  hardware: ['Ferretería', 'llave'], doityourself: ['Ferretería', 'llave'],
};
const ETIQUETAS = Object.keys(TIPOS).map(t => '&osm_tag=' + (t === 'pharmacy' || t === 'marketplace' ? 'amenity:' : 'shop:') + t);
const RADIO = 1500, MAXIMO = 60;

// Comercios de barrio: Photon, un buscador público sobre OpenStreetMap.
async function openStreetMap(lat, lng, etiquetas, km) {
  const r = await pedir(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&radius=${km}&limit=50${etiquetas.join('')}`);
  return r.features.filter(f => f.properties.name && TIPOS[f.properties.osm_value]).map(({ properties: p, geometry: g }) => ({
    nombre: limpiar(p.name), calle: limpiar([p.street, p.housenumber].filter(Boolean).join(' ')),
    tipo: TIPOS[p.osm_value][0], icono: TIPOS[p.osm_value][1], lat: g.coordinates[1], lng: g.coordinates[0],
  }));
}

const titulo = t => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase()) : t);
const CADENAS = { 'supermercados dia': 'DIA', express: 'Carrefour Express', market: 'Carrefour Market', 'hipermercado carrefour': 'Carrefour' };

// Sucursales de las cadenas que informan precios al Estado argentino.
export async function sucursales(lat, lng, desde = 0) {
  if (monedaActual() !== 'ARS') return [];
  const r = await pedir(`https://d3e6htiiul5ek9.cloudfront.net/prod/sucursales?lat=${lat}&lng=${lng}&limit=30${desde ? '&offset=' + desde : ''}`);
  return r.sucursales.map(s => {
    const marca = limpiar(s.banderaDescripcion), farmacia = /farmacity/i.test(marca);
    return {
      id: s.id, nombre: CADENAS[plano(marca)] || titulo(limpiar(marca.replace(/\bs\.?\s?a\.?(\s?i\.?\s?c\.?.*)?$/i, ''))),
      calle: titulo(limpiar((s.direccion || '').replace(/\(.*|\bNone\b/g, ''))),
      tipo: farmacia ? 'Farmacia' : 'Supermercado', icono: farmacia ? 'cruz' : 'carro', lat: Number(s.lat), lng: Number(s.lng),
    };
  }).filter(l => l.nombre && l.lat && l.lng);
}

// El mismo local puede venir de las dos fuentes, con el nombre escrito distinto.
export const mismo = (a, b) => {
  const d = metros(a, b);
  if (d > 120) return false;
  const x = plano(a.nombre).replace(/^super(mercados?)?\s+/, ''), y = plano(b.nombre).replace(/^super(mercados?)?\s+/, '');
  return x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ');
};

export async function buscarLocales(pos) {
  const lat = pos.lat.toFixed(3), lng = pos.lng.toFixed(3);
  const fuentes = await Promise.allSettled([
    openStreetMap(lat, lng, ETIQUETAS, 1),
    openStreetMap(lat, lng, ['&osm_tag=shop:supermarket', '&osm_tag=shop:wholesale'], 1.5), // en zonas densas no entran entre los 50 más cercanos
    sucursales(lat, lng),
  ]);
  if (fuentes.every(f => f.status === 'rejected')) throw fuentes[0].reason;
  const lista = [];
  for (const l of fuentes.flatMap(f => f.value || [])) {
    if (metros(pos, l) <= RADIO && !lista.some(x => mismo(x, l))) lista.push({ ...l, id: `${l.lat},${l.lng},${l.nombre}` });
  }
  return lista.sort((a, b) => metros(pos, a) - metros(pos, b)).slice(0, MAXIMO);
}
