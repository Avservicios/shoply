import { useEffect } from 'react';
import { colorBarra } from '../lib/tema.js';
import { tr } from '../lib/idioma.js';

const FONDO = '#2e3643';

// Pantalla de carga. Continúa la que arma Android con el ícono de la app, que no se puede sacar: por eso
// usa su mismo fondo (background_color del manifest), los colores del ícono y el centro exacto, en cualquier tema.
// El carrito se borra, se dibuja la casa, el papelito queda de puerta y entra el nombre (styles.css, .inicio).
export default function Inicio() {
  useEffect(() => { colorBarra(FONDO); return () => colorBarra(); }, []);
  return (
    <main role="status" className="inicio" style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: FONDO, color: '#fff', textAlign: 'center' }}>
      <svg aria-hidden="true" width="152" height="152" viewBox="0 0 76 76" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect width="76" height="76" rx="21" fill="#3d4653" />
        <g stroke="#f0e6dc" strokeWidth="3.4">
          <path className="casa" pathLength="1" d="M15 38 38 18l23 20" />
          <path className="casa" pathLength="1" d="M21.5 33v24.5h33V33" />
          <path className="carro" pathLength="1" d="M17 24h5.5l3 6" />
          <path className="carro" pathLength="1" d="M25.5 30h34l-4.5 16H31L25.5 30z" />
        </g>
        <rect className="ventana" x="34" y="29.5" width="8" height="6.5" rx="1.5" fill="#ffd84a" />
        <g className="detalle" fill="#f0e6dc"><circle cx="33" cy="55" r="4" /><circle cx="52" cy="55" r="4" /></g>
        <path className="papel" d="M40 30V17.5a2.5 2.5 0 0 1 2.5-2.5H56a2.5 2.5 0 0 1 2.5 2.5V30" fill="#fff" stroke="#f97a5a" strokeWidth="3.2" />
        <path className="detalle" d="M45 21h9M45 26h6" stroke="#f97a5a" strokeWidth="3" />
      </svg>
      <div style={{ position: 'absolute', top: 'calc(50% + 88px)', left: 16, right: 16 }}>
        <div aria-label="Shoply" className="nombre" style={{ font: '700 40px/1.3 Poppins, system-ui, sans-serif', letterSpacing: '-.5px' }}>
          {[...'Shoply'].map((l, i) => <span key={i} aria-hidden="true" style={{ '--i': i }}>{l}</span>)}
        </div>
        <div className="demora" style={{ font: '400 15px/1.4 Poppins, system-ui, sans-serif', color: '#d9dde4' }}>{tr('Cargando la lista de la casa…')}</div>
      </div>
    </main>
  );
}
