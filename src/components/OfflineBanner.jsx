import { C, texto } from './ui.jsx';

export default function OfflineBanner({ text, onSync }) {
  return (
    <button type="button" className="pie" onClick={onSync} style={{ flex: 'none', margin: '0 16px 26px', minHeight: 44, padding: '8px 16px', borderRadius: 18, background: C.activo, color: C.sobreActivo, font: texto(500, 15, 1.4), cursor: 'pointer' }}>
      {text}
    </button>
  );
}
