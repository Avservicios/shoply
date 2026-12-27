import React from 'react';
import ReactDOM from 'react-dom/client';
import { camaraDeMentira } from './lectores.js';
import { prepararIdioma } from '../lib/idioma.js';
import '../styles.css';

// La página de la muestra no puede tocar el historial del navegador ni la cámara: se imitan.
const pila = [null];
try {
  window.history.pushState = st => { pila.push(st); };
  window.history.go = k => { for (; k < 0 && pila.length > 1; k++) pila.pop(); setTimeout(() => window.dispatchEvent(new PopStateEvent('popstate', { state: pila[pila.length - 1] }))); };
} catch (e) {}
try { Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => camaraDeMentira() } }); } catch (e) {}

prepararIdioma().then(() => import('../App.jsx')).then(({ default: App }) => ReactDOM.createRoot(document.getElementById('root')).render(<App />));
