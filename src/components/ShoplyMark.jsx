import { tr } from '../lib/idioma.js';
export default function ShoplyMark({ height = 44 }) {
  const width = height * (300 / 76);
  return (
    <svg width={width} height={height} viewBox="0 0 300 76" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="76" height="76" rx="21" fill="var(--escenaBoton)" />
      <path d="M17 24h5.5l3 6M25.5 30h34l-4.5 16H31L25.5 30z" stroke="#f0e6dc" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="33" cy="55" r="4" fill="#f0e6dc" />
      <circle cx="52" cy="55" r="4" fill="#f0e6dc" />
      <path d="M40 30V17.5a2.5 2.5 0 0 1 2.5-2.5H56a2.5 2.5 0 0 1 2.5 2.5V30" fill="#fff" stroke="#f97a5a" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M45 21h9M45 26h6" stroke="#f97a5a" strokeWidth="3" strokeLinecap="round" />
      <text x="92" y="42" fontFamily="Poppins, system-ui, sans-serif" fontSize="34" fontWeight="800" letterSpacing="-0.7" fill="var(--texto)">Shoply</text>
      <text x="92" y="58" fontFamily="Poppins, system-ui, sans-serif" fontSize="9" fontWeight="500" letterSpacing="2" fill="var(--gris)">{tr('LA LISTA VA CON VOS')}</text>
    </svg>
  );
}
