// Deslizar una ventana hacia abajo con el dedo para cerrarla, como en iPhone.
import { useEffect, useRef } from 'react';

const QUEDA_ARRIBA = 0.28; // fracción de su alto que hay que bajarla para que se cierre
const TIRON = 0.35;        // o soltarla con esta velocidad (px/ms)

export function useArrastre(onClose) {
  const ref = useRef(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;

  useEffect(() => {
    const el = ref.current;
    let g = null; // gesto en curso

    const conScroll = t => {
      for (let n = t; n && n !== el.parentElement; n = n.parentElement) if (n.scrollTop > 0) return true;
      return false;
    };
    const inicio = e => {
      g = null;
      if (e.touches.length !== 1 || conScroll(e.target) || e.target.closest('[data-sin-arrastre]')) return;
      const t = e.touches[0];
      g = { x: t.clientX, y: t.clientY, dy: 0, activo: false, ultY: t.clientY, ultT: e.timeStamp, t0: e.timeStamp, v: 0 };
    };
    const mover = e => {
      if (!g) return;
      const t = e.touches[0];
      const dy = t.clientY - g.y;
      if (!g.activo) {
        if (Math.abs(dy) < 2 && Math.abs(t.clientX - g.x) < 2) return;
        if (dy <= Math.abs(t.clientX - g.x)) { g = null; return; } // va para arriba o al costado: no es cerrar
        g.activo = true;
        el.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      const dt = e.timeStamp - g.ultT;
      if (dt > 0) { g.v = (t.clientY - g.ultY) / dt; g.ultY = t.clientY; g.ultT = e.timeStamp; }
      g.dy = Math.max(0, dy);
      el.style.transform = `translateY(${g.dy}px)`;
    };
    const fin = e => {
      if (!g || !g.activo) { g = null; return; }
      const quieto = e.timeStamp - g.ultT > 90;
      const cierra = e.type === 'touchend' && (g.dy > el.offsetHeight * QUEDA_ARRIBA || (!quieto && g.v > 0 && g.dy > 24 && Math.max(g.v, g.dy / (g.ultT - g.t0 || 1)) > TIRON));
      g = null;
      // React repone el resto al cerrar; el recorrido sigue desde donde quedó el dedo
      el.style.transition = 'transform 420ms cubic-bezier(0.32, 0.72, 0, 1)';
      if (cierra) cerrar.current();
      else el.style.transform = 'translateY(0)';
    };
    el.addEventListener('touchstart', inicio, { passive: true });
    el.addEventListener('touchmove', mover, { passive: false });
    el.addEventListener('touchend', fin);
    el.addEventListener('touchcancel', fin);
    return () => {
      el.removeEventListener('touchstart', inicio);
      el.removeEventListener('touchmove', mover);
      el.removeEventListener('touchend', fin);
      el.removeEventListener('touchcancel', fin);
    };
  }, []);
  return ref;
}
