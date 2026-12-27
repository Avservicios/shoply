// Idioma de este aparato y moneda de la casa. Los textos se escriben en español en el código: tr() busca
// la traducción en idiomas/en.js o idiomas/pt.js y, si falta alguna, deja el español.
const CLAVE = 'shoply-idioma-v1';
export const IDIOMAS = [['es', 'Español'], ['en', 'English'], ['pt', 'Português']];
const CARGA = { en: () => import('./idiomas/en.js'), pt: () => import('./idiomas/pt.js') };
const REGION = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };

let idioma = 'es', dic = {}, moneda = 'ARS';
const oyentes = new Set();
export const alCambiarIdioma = f => { oyentes.add(f); return () => oyentes.delete(f); };
export const idiomaActual = () => idioma;
export const region = () => (idioma === 'en' && moneda === 'GBP' ? 'en-GB' : REGION[idioma]);

export function tr(texto, ...datos) {
  const limpio = texto.trim(), hallado = dic[limpio];
  const t = hallado == null ? texto : texto.replace(limpio, () => hallado);
  return datos.length ? t.replace(/\{(\d)\}/g, (_, i) => datos[i]) : t;
}

async function usar(id) {
  dic = CARGA[id] ? (await CARGA[id]()).default : {};
  idioma = id;
  document.documentElement.lang = region();
}
// Antes de dibujar la app: el idioma elegido o, si no se eligió, el del teléfono.
export async function prepararIdioma() {
  let id = null;
  try { id = localStorage.getItem(CLAVE); } catch (e) {}
  if (!IDIOMAS.some(([x]) => x === id)) id = (navigator.language || '').slice(0, 2).toLowerCase();
  if (!CARGA[id]) id = 'es';
  try { await usar(id); } catch (e) { console.error('[idioma]', e); }
}
export async function cambiarIdioma(id) {
  await usar(id);
  try { localStorage.setItem(CLAVE, id); } catch (e) {}
  oyentes.forEach(f => f());
}

// Por moneda: cómo se escriben los números, decimales, presupuesto inicial, de a cuánto sube,
// montos rápidos del teclado y desde qué ahorro vale la pena ir a un segundo comercio.
const MONEDAS = {
  ARS: ['es-AR', 0, 35000, 5000, [500, 1000, 2500, 5000], 1000],
  BOB: ['es-BO', 2, 400, 50, [5, 10, 20, 50], 15],
  BRL: ['pt-BR', 2, 300, 50, [5, 10, 20, 50], 10],
  CLP: ['es-CL', 0, 50000, 5000, [500, 1000, 2000, 5000], 2000],
  COP: ['es-CO', 0, 200000, 20000, [2000, 5000, 10000, 20000], 8000],
  CRC: ['es-CR', 0, 30000, 5000, [500, 1000, 2000, 5000], 1500],
  DOP: ['es-DO', 0, 3000, 500, [50, 100, 200, 500], 100],
  // nl-NL: coma decimal y el € adelante, para que al borrar se vaya un número y no el signo
  EUR: ['nl-NL', 2, 100, 10, [1, 2, 5, 10], 3],
  GBP: ['en-GB', 2, 100, 10, [1, 2, 5, 10], 3],
  GTQ: ['es-GT', 2, 400, 50, [5, 10, 20, 50], 15],
  MXN: ['es-MX', 2, 1000, 100, [10, 20, 50, 100], 40],
  PEN: ['es-PE', 2, 200, 20, [2, 5, 10, 20], 5],
  PYG: ['es-PY', 0, 300000, 50000, [5000, 10000, 20000, 50000], 15000],
  USD: ['en-US', 2, 100, 10, [1, 2, 5, 10], 3],
  UYU: ['es-UY', 0, 2000, 200, [50, 100, 200, 500], 100],
};
const dato = i => (id = moneda) => (MONEDAS[id] || MONEDAS.ARS)[i];
export const presupuestoInicial = dato(2), pasoPresupuesto = dato(3), montosRapidos = dato(4), ahorroMinimo = dato(5);
const decimales = dato(1);

const armados = {};
const formato = (id, opciones) => (armados[id + JSON.stringify(opciones)] ||= new Intl.NumberFormat(MONEDAS[id][0], opciones));
export const monedaActual = () => moneda;
export function ponerMoneda(id) { moneda = MONEDAS[id] ? id : 'ARS'; }
export const plata = (n, id = moneda) => formato(id, { style: 'currency', currency: id, currencyDisplay: 'narrowSymbol', minimumFractionDigits: decimales(id), maximumFractionDigits: decimales(id) })
  .format(n || 0).replace(/\s/g, '\u00a0');
export const miles = n => formato(moneda, { maximumFractionDigits: 0 }).format(n);
export const numero = (n, maximo = 3, minimo = 0) => formato(moneda, { useGrouping: false, minimumFractionDigits: minimo, maximumFractionDigits: maximo }).format(n);
export const simbolo = (id = moneda) => formato(id, { style: 'currency', currency: id, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(p => p.type === 'currency').value;
export const nombreMoneda = id => {
  try { return new Intl.DisplayNames([region()], { type: 'currency' }).of(id); } catch (e) { return id; }
};
export const listaMonedas = () => Object.keys(MONEDAS).map(id => ({ id, nombre: nombreMoneda(id).replace(/^./, x => x.toUpperCase()), simbolo: simbolo(id) })).sort((a, b) => a.nombre.localeCompare(b.nombre, region()));

// Los importes se escriben solo con números: donde hay centavos, los dos últimos son los centavos (450 es 4,50).
export const aMonto = cifras => (parseInt(String(cifras).replace(/\D/g, ''), 10) || 0) / 10 ** decimales();
export const escribirMonto = texto => aMonto(texto.replace(/\D/g, '').slice(0, 8));
export const aCifras = n => (n ? String(Math.round(n * 10 ** decimales())) : '');

// La moneda con la que nace una casa: la del lugar que dice el teléfono.
const POR_HUSO = [[/Argentina|Buenos_Aires/, 'ARS'], [/Montevideo/, 'UYU'], [/Santiago|Punta_Arenas/, 'CLP'], [/Asuncion/, 'PYG'], [/La_Paz/, 'BOB'], [/Lima/, 'PEN'], [/Bogota/, 'COP'],
  [/Costa_Rica/, 'CRC'], [/Santo_Domingo/, 'DOP'], [/Guatemala/, 'GTQ'], [/Guayaquil|Panama|New_York|Chicago|Denver|Los_Angeles|Phoenix/, 'USD'], [/London/, 'GBP'], [/Madrid|Canary|Lisbon|Paris|Rome|Berlin|Dublin/, 'EUR'],
  [/Mexico_City|Monterrey|Tijuana|Cancun|Merida|Chihuahua|Hermosillo|Mazatlan/, 'MXN'], [/Sao_Paulo|Bahia|Fortaleza|Recife|Manaus|Belem|Cuiaba|Campo_Grande|Porto_Velho|Maceio|Araguaina|Rio_Branco/, 'BRL']];
export function monedaDelLugar() {
  const huso = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  return (POR_HUSO.find(([re]) => re.test(huso)) || [0, 'ARS'])[1];
}

// Las categorías con las que nace una casa están guardadas en español; las que crea la persona no se tocan.
const DE_FABRICA = ['Frescos', 'Almacén', 'Bebidas', 'Ferretería', 'Farmacia'];
export const nombreCat = n => (DE_FABRICA.includes(n) ? tr(n) : n);
// 'u' se escribe distinto en cada idioma; kg y L, no.
export const unidad = u => (u === 'u' ? tr('u') : u);
