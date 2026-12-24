// Movimientos cortos de la interfaz. Todos se apagan si el celular pide menos animaciones.
import { useEffect, useLayoutEffect, useRef } from 'react';

export const SUAVE = 'cubic-bezier(0.32, 0.72, 0, 1)';
export const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animar(el, cuadros, ms, opciones) {
  if (!el || !el.animate || quieto()) return null;
  return el.animate(cuadros, { duration: ms, easing: SUAVE, ...opciones });
}

export function vibrar(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* iPhone no la ofrece */ }
}

// Lista que se reacomoda: cada hijo con data-id viaja desde donde estaba hasta su lugar nuevo.
// Al cambiar la clave (otro filtro) no se anima: es otra lista.
export function useReacomodo(clave) {
  const ref = useRef(null);
  const antes = useRef(null);
  useLayoutEffect(() => {
    const cont = ref.current;
    if (!cont) { antes.current = null; return; }
    const pos = new Map();
    for (const el of cont.children) if (el.dataset.id) pos.set(el.dataset.id, { x: el.offsetLeft, y: el.offsetTop });
    const previo = antes.current;
    antes.current = { clave, pos, ancho: cont.offsetWidth };
    if (!previo || previo.clave !== clave || previo.ancho !== cont.offsetWidth) return;
    const mismos = previo.pos.size === pos.size && [...pos.keys()].every(k => previo.pos.has(k));
    for (const el of cont.children) {
      const id = el.dataset.id;
      if (!id) continue;
      const a = previo.pos.get(id), b = pos.get(id);
      if (!a) { animar(el, [{ opacity: 0 }, { opacity: 1 }], 300); continue; }
      if (Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2) continue;
      const t = new DOMMatrixReadOnly(getComputedStyle(el).transform); // si ya venía viajando, sigue desde ahí
      if (el.viaje) el.viaje.cancel();
      const baja = b.y > a.y;
      // al tildar, primero se ve dibujar la marca y después baja
      const viaje = animar(el, [{ transform: `translate(${a.x - b.x + t.m41}px, ${a.y - b.y + t.m42}px)` }, { transform: 'none' }], 380, { delay: mismos ? 200 : 0, fill: 'backwards' });
      if (!viaje) continue;
      el.viaje = viaje;
      if (baja) { el.style.zIndex = 1; if (el.dataset.fila) el.style.background = 'var(--tarjeta)'; }
      const fin = () => { if (el.viaje === viaje) { el.viaje = null; el.style.zIndex = ''; el.style.background = ''; } };
      viaje.onfinish = fin;
    }
  });
  return ref;
}

export const BORDE = 24;     // el borde de la pantalla es del gesto "atrás" del teléfono
const ALCANZA = 0.36; // fracción del ancho que hay que correrlo
export const TIRON = 0.5;    // o soltarlo con esta velocidad (px/ms)

// Correr un producto con el dedo: a la derecha lo tilda, a la izquierda lo quita.
export function useDeslizar(onDerecha, onIzquierda) {
  const ref = useRef(null);
  const acciones = useRef(null);
  acciones.current = { onDerecha, onIzquierda };

  useEffect(() => {
    const el = ref.current, marco = el.parentElement;
    let g = null, reloj = 0;

    const limpiar = () => {
      el.style.transition = el.style.transform = el.style.background = marco.style.overflow = '';
      delete marco.dataset.lado; delete marco.dataset.listo;
    };
    const inicio = e => {
      g = null;
      if (e.touches.length !== 1 || reloj) return;
      const t = e.touches[0];
      if (t.clientX < BORDE || t.clientX > window.innerWidth - BORDE) return;
      g = { x: t.clientX, y: t.clientY, dx: 0, activo: false, ultX: t.clientX, ultT: e.timeStamp, v: 0 };
    };
    const mover = e => {
      if (!g) return;
      const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.activo) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.3) { g = null; return; } // está bajando la lista
        g.activo = true;
        g.x = t.clientX;
        el.style.transition = 'none';
        if (marco.dataset.fila) el.style.background = 'var(--tarjeta)';
        marco.style.overflow = 'hidden';
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (e.cancelable) e.preventDefault();
      const dt = e.timeStamp - g.ultT;
      if (dt > 0) { g.v = (t.clientX - g.ultX) / dt; g.ultX = t.clientX; g.ultT = e.timeStamp; }
      g.dx = dx;
      el.style.transform = `translateX(${dx}px)`;
      marco.dataset.lado = dx > 0 ? 'derecha' : 'izquierda';
      const listo = Math.abs(dx) > el.offsetWidth * ALCANZA;
      if (listo && !marco.dataset.listo) vibrar(8);
      if (listo) marco.dataset.listo = '1'; else delete marco.dataset.listo;
    };
    const fin = e => {
      if (!g || !g.activo) { g = null; return; }
      const { dx, v, ultT } = g, tiron = e.timeStamp - ultT < 90 && Math.abs(dx) > 32 && v * dx > 0 && Math.abs(v) > TIRON;
      g = null;
      const va = e.type === 'touchend' && (Math.abs(dx) > el.offsetWidth * ALCANZA || tiron);
      const quita = va && dx < 0;
      el.style.transition = `transform ${quita ? 180 : 280}ms ${SUAVE}`;
      el.style.transform = quita ? 'translateX(-105%)' : 'translateX(0)';
      if (va && !quita) acciones.current.onDerecha();
      reloj = setTimeout(() => {
        reloj = 0;
        if (quita) acciones.current.onIzquierda();
        else limpiar();
      }, quita ? 180 : 280);
    };
    el.addEventListener('touchstart', inicio, { passive: true });
    el.addEventListener('touchmove', mover, { passive: false });
    el.addEventListener('touchend', fin);
    el.addEventListener('touchcancel', fin);
    return () => {
      if (reloj) clearTimeout(reloj);
      el.removeEventListener('touchstart', inicio);
      el.removeEventListener('touchmove', mover);
      el.removeEventListener('touchend', fin);
      el.removeEventListener('touchcancel', fin);
    };
  }, []);
  return ref;
}
