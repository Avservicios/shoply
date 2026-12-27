// Busca productos por nombre en catálogos públicos. Solo viajan las palabras: ni la foto, ni la cuenta, ni la ubicación.
import { monedaActual } from './idioma.js';
import { limpiar, pedir } from './catalogos.js';

const PC = 'https://d3e6htiiul5ek9.cloudfront.net/prod/productos?';
// Precios Claros busca en las sucursales cercanas a un punto: van fijos Buenos Aires y Córdoba, que tienen cadenas distintas
const ZONAS = ['&lat=-34.604&lng=-58.382', '&lat=-31.420&lng=-64.189'];
const MAX_PALABRAS = 5, MAX_FILAS = 8;
const RUIDO = new Set(('contenido neto industria argentina gluten libre sabor sabores producto productos marca registrada elaborado elaborada envasado envasada origen '
  + 'ingredientes informacion nutricional energia valor porcion grasas grasa saturadas trans sodio azucares calorias exceso alto bajo fuente vitamina vitaminas '
  + 'desde nuevo nueva natural para como con sin los las del por una und tipo peso lote vencimiento consumir preferentemente antes conservar lugar fresco seco '
  + 'www com ministerio salud escurrido calidad original').split(' '));

const plano = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const trozos = t => plano(t).split(/[^a-z0-9]+/).filter(Boolean);

// EAN-8, UPC o EAN-13 con su dígito de control: los catálogos traen también códigos internos.
export function codigoValido(c) {
  if (!/^(\d{8}|\d{12,13})$/.test(c || '')) return false;
  const d = [...c].map(Number), control = d.pop();
  return (10 - d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === control;
}

// Una letra de más, de menos o cambiada.
function casi(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const coincide = (p, t) => t === p || (p.length >= 4 && t.startsWith(p)) || (t.length >= 4 && p.startsWith(t)) || (p.length >= 5 && casi(p, t));

function medidas(t) {
  return [...plano(t).matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|grs?|g|ml|cm3|cc|lts?|l)\b/g)].map(m => {
    const n = parseFloat(m[1].replace(',', '.'));
    return Math.round(/^(kg|l)/.test(m[2]) ? n * 1000 : n);
  });
}

// renglones: [{ texto, alto }] del lector, o [{ texto }] si lo escribió la persona.
function palabrasDe(renglones) {
  const max = Math.max(...renglones.map(r => r.alto || 1)), pesos = new Map();
  renglones.forEach(r => trozos(r.texto).forEach(p => {
    if (p.length < 3 || RUIDO.has(p) || !/[a-z]/.test(p) || /\d/.test(p) || !/[aeiouy]/.test(p)) return;
    const peso = (0.4 + 0.6 * (r.alto || 1) / max) * Math.min(1.4, 0.5 + p.length / 8);
    if (!(pesos.get(p) >= peso)) pesos.set(p, peso);
  }));
  return [...pesos].sort((a, b) => b[1] - a[1]).slice(0, MAX_PALABRAS);
}

// Palabras que traen cientos de productos: se consultan últimas, primero va la marca.
const COMUNES = new Set('leche yerba mate cerveza vino aceite arroz fideos harina azucar galletitas chocolate dulce queso yogur pan agua jugo gaseosa cafe te sal salsa tomate jabon shampoo papel polvo entero entera light clasico clasica suave lata botella paquete bolsa avena manteca crema mani lentejas garbanzos arvejas choclo atun miel mayonesa ketchup mermelada lavandina detergente desodorante suavizante almendras almendra coco vainilla frutilla naranja limon girasol oliva pollo carne'.split(' '));

// Precios Claros corta el acceso por un rato si se le pregunta mucho, y ahí tampoco andarían los precios:
// van pocas consultas, de a una o dos, y se frena apenas aparece algo bueno.
const MAX_CONSULTAS = 5, PAUSA_MS = 60000;
let cortadoHasta = 0;
const guardadas = new Map();

function claros() {
  if (monedaActual() !== 'ARS') return async () => []; // solo tiene supermercados argentinos
  let quedan = MAX_CONSULTAS;
  const pagina = async (zona, texto, limite) => {
    const url = `${PC}limit=${limite}${zona}&string=${encodeURIComponent(texto)}`;
    if (guardadas.has(url)) return guardadas.get(url);
    if (quedan <= 0 || Date.now() < cortadoHasta) return null;
    quedan--;
    let r;
    try { r = await pedir(url); } catch (e) { cortadoHasta = Date.now() + PAUSA_MS; throw e; }
    if (!r.productos) return null;
    const filas = r.productos.map(x => ({ codigo: x.id, nombre: limpiar(x.nombre), marca: limpiar(x.marca), foto: 'https://imagenes.preciosclaros.gob.ar/productos/' + x.id + '.jpg', fuente: 'Precios Claros', extra: 0.3 }));
    guardadas.set(url, filas);
    return filas;
  };
  // un solo producto con datos rotos hace fallar la página entera: con una más corta suele andar
  return async (zona, texto) => (await pagina(zona, texto, 30)) || (await pagina(zona, texto, 10)) || [];
}

async function abierto(palabras) {
  const r = await pedir('https://search.openfoodfacts.org/search?page_size=15&fields=code,product_name,brands,quantity,image_front_small_url&q=' + encodeURIComponent(palabras.slice(0, 4).map(x => x[0]).join(' ')));
  return (r.hits || []).filter(x => x.product_name).map(x => {
    const marca = limpiar(String([].concat(x.brands || [])[0] || '').replace(/^xx:/, '')), base = limpiar(String([].concat(x.product_name)[0]));
    const nombre = [base, marca && !plano(base).includes(plano(marca)) && marca, x.quantity && !medidas(base).length && limpiar(String(x.quantity))].filter(Boolean).join(' ');
    return { codigo: String(x.code), nombre, marca, foto: x.image_front_small_url, fuente: 'Open Food Facts', extra: /^779/.test(x.code) ? 0.1 : -0.4 };
  });
}

export async function buscarProductos(renglones) {
  const palabras = palabrasDe(renglones);
  if (!palabras.length) return [];
  const tamanos = medidas(renglones.map(r => r.texto).join(' '));
  // el catálogo busca trozos: con el comienzo alcanza y se perdona una letra mal leída más adelante
  const raiz = x => (renglones[0].alto && x.length > 6 ? x.slice(0, Math.ceil(x.length * 0.7)) : x);
  const vistos = new Map();
  let a, b, c, juntas = false; // juntas: ya apareció uno que tiene las dos palabras principales
  const sumar = filas => filas.forEach(x => {
    if (!x.nombre || vistos.has(x.codigo)) return;
    const t = trozos(x.nombre + ' ' + x.marca);
    const dan = palabras.filter(([p]) => t.some(y => coincide(p, y)));
    if (!dan.length) return;
    juntas = juntas || (dan.some(d => raiz(d[0]) === a) && dan.some(d => raiz(d[0]) === b));
    const igual = medidas(x.nombre).some(m => tamanos.includes(m));
    // a igual coincidencia, primero los nombres sin palabras de más
    const puntos = dan.reduce((a, [, peso]) => a + peso, 0) + x.extra + (igual ? 0.6 : 0) - t.length * 0.02;
    vistos.set(x.codigo, { nombre: x.nombre, marca: x.marca, foto: x.foto, fuente: x.fuente, codigo: codigoValido(x.codigo) ? x.codigo : null, clave: x.codigo, puntos });
  });

  const buscar = claros(), fallas = [];
  const probar = async (...cosas) => (await Promise.allSettled(cosas)).forEach(r => (r.reason ? fallas.push(r.reason) : sumar(r.value)));
  [a, b, c] = [...palabras].sort((x, y) => COMUNES.has(x[0]) - COMUNES.has(y[0])).map(x => raiz(x[0]));
  await probar(abierto(palabras), buscar(ZONAS[0], a));
  if (b && !juntas) await probar(buscar(ZONAS[0], b), buscar(ZONAS[1], a));
  else if (!vistos.size) await probar(buscar(ZONAS[1], a));
  if (c && !vistos.size) await probar(buscar(ZONAS[0], c));
  if (!vistos.size && fallas.length) throw fallas[0];
  const filas = [...vistos.values()].sort((x, y) => y.puntos - x.puntos);
  return filas.filter(x => x.puntos >= filas[0].puntos * 0.5).slice(0, MAX_FILAS);
}

// Un nombre razonable con lo leído, por si no aparece en ningún catálogo.
export function nombreLeido(renglones) {
  const t = renglones.map(r => limpiar(r.texto)).filter(x => trozos(x).some(p => p.length >= 3 && !RUIDO.has(p) && /[aeiouy]/.test(p))).slice(0, 3).join(' ').slice(0, 60).toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
