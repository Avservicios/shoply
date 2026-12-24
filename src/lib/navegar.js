// Cambiar de pantalla deslizando el dedo. La pantalla acompaña al dedo y, al soltar, pasa o vuelve a su lugar.
// Los productos, el mapa y las filas que se corren de costado tienen su propio gesto y quedan afuera.
import { BORDE, SUAVE, TIRON, quieto, vibrar } from './animar.js';

const alcanza = dx => Math.abs(dx) > Math.min(window.innerWidth * 0.28, 140); // con el teléfono acostado, no más de 140 px
const SALIDA_MS = 130, VUELTA_MS = 260;
const PROPIO = '.desliza, .leaflet-container, input, textarea, select, [role=dialog], [role=alertdialog]';
const partes = () => document.querySelectorAll('.app-shell > :is(.cuerpo, .resumen, .pie)');

const correDeCostado = e => {
  for (let n = e; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
  }
  return false;
};

// vecina(1) es la pantalla de la derecha y vecina(-1) la de la izquierda; null si no hay o si hay algo abierto encima.
export function escucharNavegacion({ libre, vecina, ir }) {
  let g = null, reloj = 0;

  const poner = (x, ms) => partes().forEach(p => {
    p.style.transition = ms ? `transform ${ms}ms ${SUAVE}, opacity ${ms}ms linear` : 'none';
    p.style.transform = x ? `translateX(${x}px)` : 'none';
  });
  const limpiar = () => partes().forEach(p => { p.style.transition = p.style.transform = p.style.opacity = ''; });

  const inicio = e => {
    if (e.touches.length !== 1) { if (g && g.activo) soltar(false); g = null; return; }
    g = null;
    const t = e.touches[0];
    if (reloj || !libre() || !e.target.closest || !e.target.closest('.app-shell') || e.target.closest(PROPIO)) return;
    if (t.clientX < BORDE || t.clientX > window.innerWidth - BORDE || correDeCostado(e.target)) return;
    g = { x: t.clientX, y: t.clientY, dx: 0, activo: false, ultX: t.clientX, ultT: e.timeStamp, v: 0 };
  };
  const mover = e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.activo) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5) { g = null; return; } // está bajando la pantalla
      g.activo = true;
      g.x = t.clientX;
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - g.ultT;
    if (dt > 0) { g.v = (t.clientX - g.ultX) / dt; g.ultX = t.clientX; g.ultT = e.timeStamp; }
    g.dx = dx;
    const hay = vecina(dx < 0 ? 1 : -1) != null;
    poner(hay ? dx : dx * 0.2); // en las puntas ofrece resistencia
    const listo = hay && alcanza(dx);
    if (listo && !g.listo) vibrar(8);
    g.listo = listo;
  };
  const soltar = va => {
    const lado = g.dx < 0 ? 1 : -1, destino = va ? vecina(lado) : null;
    g = null;
    if (destino == null) {
      poner(0, quieto() ? 0 : VUELTA_MS);
      reloj = setTimeout(() => { reloj = 0; limpiar(); }, VUELTA_MS);
      return;
    }
    const pasar = () => { reloj = 0; limpiar(); ir(destino, lado); };
    if (quieto()) { pasar(); return; }
    poner(-lado * window.innerWidth * 0.6, SALIDA_MS);
    partes().forEach(p => { p.style.opacity = 0; });
    reloj = setTimeout(pasar, SALIDA_MS);
  };
  const fin = e => {
    if (!g || !g.activo) { g = null; return; }
    const { dx, v, ultT } = g;
    const tiron = e.timeStamp - ultT < 90 && Math.abs(dx) > 36 && v * dx > 0 && Math.abs(v) > TIRON;
    // si al final volvió para atrás, se arrepintió
    const vuelve = v * dx < 0 && Math.abs(v) > TIRON;
    soltar(e.type === 'touchend' && !vuelve && (alcanza(dx) || tiron));
  };

  document.addEventListener('touchstart', inicio, { passive: true });
  document.addEventListener('touchmove', mover, { passive: false });
  document.addEventListener('touchend', fin);
  document.addEventListener('touchcancel', fin);
  return () => {
    if (reloj) { clearTimeout(reloj); limpiar(); }
    document.removeEventListener('touchstart', inicio);
    document.removeEventListener('touchmove', mover);
    document.removeEventListener('touchend', fin);
    document.removeEventListener('touchcancel', fin);
  };
}
