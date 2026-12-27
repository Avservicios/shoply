import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { prepararIdioma } from './lib/idioma.js';
import './styles.css';
import './lib/tema.js';

// En iPhone la ventana puede quedar corrida al cerrarse el teclado.
document.addEventListener('focusout', () => setTimeout(() => {
  if (!document.activeElement || document.activeElement.tagName !== 'INPUT') window.scrollTo(0, 0);
}, 50));

prepararIdioma().then(() => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
));
