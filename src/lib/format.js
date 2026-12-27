import { numero, plata, region, tr, unidad } from './idioma.js';

export const fmt = n => plata(n);

export function ini(name) {
  const w = (name || '').trim().split(/\s+/);
  return (w.length > 1 ? (w[0][0] + w[1][0]) : (name || '').slice(0, 2)).toUpperCase();
}

export function qtyLabel(it) {
  return cantidad(it.qty) + ' ' + unidad(it.unit);
}

export const cantidad = q => numero(q);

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

const nombre = (d, que) => new Intl.DateTimeFormat(region(), { [que]: 'long' }).format(d);
const mayuscula = t => t.charAt(0).toUpperCase() + t.slice(1);

export const mesActual = (d = new Date()) => mayuscula(nombre(d, 'month')) + ' ' + d.getFullYear();

// 'YYYY-MM-DD' en la fecha local del navegador (no UTC, para que "hoy" no se
// corra un día en husos horarios negativos como Argentina).
export function hoyISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// fechaISO viene de una columna `date` de Postgres, ej. '2026-08-15'.
const deISO = f => { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d); };
const diaYMes = d => tr('{0} {1} de {2}', nombre(d, 'weekday'), d.getDate(), nombre(d, 'month'));
export const fechaCorta = fechaISO => mayuscula(diaYMes(deISO(fechaISO)));

// Hasta qué día vale algo: 'solo por hoy', 'hasta mañana', 'hasta el domingo 3' o, si falta más de una semana, 'hasta el domingo 24 de enero'.
export function hastaCuando(fechaISO, ahora = new Date()) {
  const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  if (fechaISO <= hoyISO(ahora)) return tr('solo por hoy');
  if (fechaISO === hoyISO(manana)) return tr('hasta mañana');
  const d = deISO(fechaISO);
  const cerca = fechaISO <= hoyISO(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 6)); // en la semana, sobra el mes
  return tr('hasta el {0}', cerca ? tr('{0} {1}', nombre(d, 'weekday'), d.getDate()) : diaYMes(d));
}

export const distancia = m => (m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : numero(m / 1000, 1, 1) + ' km');

const diasDesde = (fecha, ahora) => {
  const dia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((dia(ahora) - dia(new Date(fecha))) / 86400000);
};
export const esHoy = (fecha, ahora = new Date()) => diasDesde(fecha, ahora) <= 0;
export function haceCuanto(fecha, ahora = new Date()) {
  const n = diasDesde(fecha, ahora);
  return n <= 0 ? tr('hoy') : n === 1 ? tr('ayer') : tr('hace {0} días', n);
}
// Lo mismo, contando minutos y horas: para seguir un pedido.
export function hacePoco(fecha, ahora = new Date()) {
  const min = Math.floor((ahora - new Date(fecha)) / 60000);
  return min < 1 ? tr('recién') : min < 60 ? tr('hace {0} min', min) : min < 720 ? tr('hace {0} h', Math.floor(min / 60)) : haceCuanto(fecha, ahora);
}
// 'a 180 m', para ir en medio de un renglón
export const aTantos = metros => tr('A {0}', distancia(metros)).replace(/^A /, 'a ');
