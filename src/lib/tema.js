// Apariencia elegida en este aparato: tema (colores, letra y pantallas) y modo claro/oscuro.
// Los colores de cada combinación están en styles.css.
import { useSyncExternalStore } from 'react';

const CLAVE = 'shoply-apariencia-v1';
export const TEMAS = [['shoply', 'Shoply'], ['gondola', 'Góndola']];
export const MODOS = [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Sistema']];
const BARRA = { shoply: '#2e3643', gondola: '#17211b' };

const valido = (lista, v, defecto) => (lista.some(([id]) => id === v) ? v : defecto);
function leer() {
  let g = {};
  try { g = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) {}
  return { tema: valido(TEMAS, g.tema, 'shoply'), modo: valido(MODOS, g.modo, 'sistema') };
}

let actual = leer();
const oyentes = new Set();
const sistema = window.matchMedia('(prefers-color-scheme: dark)');

function aplicar() {
  const oscuro = actual.modo === 'oscuro' || (actual.modo === 'sistema' && sistema.matches);
  const raiz = document.documentElement;
  raiz.dataset.tema = actual.tema;
  raiz.dataset.modo = oscuro ? 'oscuro' : 'claro';
  colorBarra();
}

// Color de la barra de estado del teléfono: el del tema, o uno propio mientras se ve la carga.
export function colorBarra(color) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = color || BARRA[actual.tema];
}
sistema.addEventListener('change', () => { actual = { ...actual }; aplicar(); oyentes.forEach(f => f()); });
aplicar();

export function cambiarApariencia(cambio) {
  actual = { ...actual, ...cambio };
  try { localStorage.setItem(CLAVE, JSON.stringify(actual)); } catch (e) {}
  aplicar();
  oyentes.forEach(f => f());
}

const suscribir = f => { oyentes.add(f); return () => oyentes.delete(f); };
export const useApariencia = () => useSyncExternalStore(suscribir, () => actual);
