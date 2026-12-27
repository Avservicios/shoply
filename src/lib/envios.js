// Envíos a domicilio: los hace cada comercio con su gente (supabase/panel_comercios.sql).
import { plata, tr } from './idioma.js';

export const enCurso = p => ['nuevo', 'aceptado', 'en_camino'].includes(p.estado);
// Terminó hace poco y hay algo que contar: no pudo ser, o llegó y entró en el gasto.
export const paraContar = p => ['rechazado', 'vencido'].includes(p.estado) || (p.estado === 'entregado' && p.sumado != null && Date.now() - new Date(p.actualizado_en) < 2 * 86400000);
export const PASOS = ['nuevo', 'aceptado', 'en_camino', 'entregado'];
const ESTADOS = {
  nuevo: 'Esperando que lo acepte', aceptado: 'Lo está preparando', en_camino: 'En camino', entregado: 'Entregado',
  rechazado: 'No puede llevarlo', cancelado: 'Lo cancelaste', vencido: 'No contestó',
};
const DEL_LOCAL = { nuevo: 'Pedido nuevo', aceptado: 'Para preparar', en_camino: 'En camino', entregado: 'Entregado', rechazado: 'No lo llevaste', cancelado: 'Lo canceló la casa', vencido: 'Venció sin respuesta' };
export const MOTIVOS = { sin_reparto: 'Ahora no hay reparto', sin_stock: 'Falta mercadería', lejos: 'Queda lejos', otro: 'Otro motivo' };
export const estadoCasa = p => tr(ESTADOS[p.estado]);
export const estadoLocal = p => tr(DEL_LOCAL[p.estado]);

// Cuánto suman los productos con precio y cuántos quedan sin saber.
export function sumar(items) {
  const con = items.filter(i => i.precio != null);
  return { monto: con.reduce((a, i) => a + i.precio * i.cantidad, 0), sin: items.length - con.length };
}
export const enMoneda = p => n => plata(n, p.moneda);

// Dónde recibe esta casa. Queda solo en este teléfono: { direccion, telefono, lat, lng }
const ENTREGA = 'shoply-entrega-v1';
export const entregaGuardada = () => { try { return JSON.parse(localStorage.getItem(ENTREGA)); } catch (e) { return null; } };
export const guardarEntrega = d => { try { if (d) localStorage.setItem(ENTREGA, JSON.stringify(d)); else localStorage.removeItem(ENTREGA); } catch (e) {} };
