export function fmt(n, moneda = '$') {
  return moneda + '\u00a0' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function ini(name) {
  const w = (name || '').trim().split(/\s+/);
  return (w.length > 1 ? (w[0][0] + w[1][0]) : (name || '').slice(0, 2)).toUpperCase();
}

export function qtyLabel(it) {
  return cantidad(it.qty) + ' ' + it.unit;
}

export const cantidad = q => String(Math.round(q * 1000) / 1000).replace('.', ',');

// Lo que se pesa o se mide va de a medio (y de a cuarto por debajo de uno); el resto, de a uno.
export function otraCantidad(q, unidad, d) {
  if (unidad === 'u') return Math.max(1, Math.round(q) + d);
  const paso = q < 1 || (q === 1 && d < 0) ? 0.25 : 0.5;
  return Math.max(0.25, q + d * paso);
}

export function storeName(stores, id) {
  const s = stores.find(x => x.id === id);
  return s ? s.name : '—';
}

export function priceIn(it, store) {
  return (it.prices && it.prices[store] != null) ? it.prices[store] : null;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function mesActual(d = new Date()) {
  const m = MESES[d.getMonth()];
  return m.charAt(0).toUpperCase() + m.slice(1) + ' ' + d.getFullYear();
}

// 'YYYY-MM-DD' en la fecha local del navegador (no UTC, para que "hoy" no se
// corra un día en husos horarios negativos como Argentina).
export function hoyISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// fechaISO viene de una columna `date` de Postgres, ej. '2026-08-15'.
export function fechaCorta(fechaISO) {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dia = DIAS[dt.getDay()];
  return dia.charAt(0).toUpperCase() + dia.slice(1) + ' ' + d + ' de ' + MESES[m - 1];
}

export const distancia = m => (m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km');

export function haceCuanto(fecha, ahora = new Date()) {
  const dia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const n = Math.round((dia(ahora) - dia(new Date(fecha))) / 86400000);
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días';
}
