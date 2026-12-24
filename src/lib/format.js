export function fmt(n, moneda = '$') {
  return moneda + '\u00a0' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function ini(name) {
  const w = (name || '').trim().split(/\s+/);
  return (w.length > 1 ? (w[0][0] + w[1][0]) : (name || '').slice(0, 2)).toUpperCase();
}

export function qtyLabel(it) {
  return it.qty + ' ' + it.unit;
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
