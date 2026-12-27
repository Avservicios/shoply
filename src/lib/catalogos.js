// Busca un código de barras en catálogos públicos de internet. Solo se envía el
// código: nada de la casa, la cuenta ni la ubicación.
import { idiomaActual, monedaActual } from './idioma.js';

const ESPERA_MS = 6000;

export async function pedir(url) {
  const corte = new AbortController();
  const t = setTimeout(() => corte.abort(), ESPERA_MS);
  try { return await (await fetch(url, { signal: corte.signal })).json(); } finally { clearTimeout(t); }
}

export const limpiar = t => (t || '').replace(/\s+/g, ' ').trim();

// Precios Claros: productos de supermercados argentinos. No es una API documentada,
// así que puede cambiar. Exige una ubicación: va fija el centro de Buenos Aires.
async function preciosClaros(codigo) {
  if (monedaActual() !== 'ARS') return null;
  const r = await pedir('https://d3e6htiiul5ek9.cloudfront.net/prod/producto?limit=1&lat=-34.6037&lng=-58.3816&id_producto=' + codigo);
  const nombre = limpiar(r.producto && r.producto.nombre);
  return nombre ? { nombre, marca: limpiar(r.producto.marca), fuente: 'Precios Claros' } : null;
}

// Open Food Facts y sus hermanas (cosmética, limpieza, mascotas): base mundial colaborativa.
async function openFoodFacts(codigo) {
  const r = await pedir('https://world.openfoodfacts.org/api/v2/product/' + codigo
    + '?product_type=all&fields=product_name,product_name_' + idiomaActual() + ',brands,quantity&app_name=Shoply');
  const p = r.product || {};
  const base = limpiar(p['product_name_' + idiomaActual()] || p.product_name);
  if (!base) return null;
  const marca = limpiar((p.brands || '').split(',')[0]);
  const partes = [base];
  if (marca && !base.toLowerCase().includes(marca.toLowerCase())) partes.push(marca);
  if (p.quantity && !base.includes(p.quantity)) partes.push(limpiar(p.quantity));
  return { nombre: partes.join(' '), marca, fuente: 'Open Food Facts' };
}

export async function buscarEnInternet(codigo) {
  if (!/^\d{8,14}$/.test(codigo)) return null;
  // se piden a la vez para no sumar esperas; gana Precios Claros si lo tiene
  const respaldo = openFoodFacts(codigo).catch(() => null);
  return (await preciosClaros(codigo).catch(() => null)) || respaldo;
}
