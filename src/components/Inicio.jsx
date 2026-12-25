import { C, texto } from './ui.jsx';

// Pantalla de carga: el carrito del logo se borra, se dibuja la casa y el papelito de la lista queda de puerta.
// El movimiento está en styles.css (.inicio). Se repite mientras carga; App la muestra un mínimo (INICIO_MS).
export default function Inicio() {
  return (
    <main role="status" className="inicio" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16, background: C.escena, color: '#fff', textAlign: 'center' }}>
      <svg aria-hidden="true" width="128" height="128" viewBox="0 0 76 76" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect width="76" height="76" rx="21" fill="var(--escenaBoton)" />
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
      <div style={{ font: texto(700, 28, 1.2) }}>Shoply</div>
      <div style={{ font: texto(400, 15, 1.4), color: '#d9dde4' }}>Cargando la lista de la casa…</div>
    </main>
  );
}
