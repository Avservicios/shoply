import { BotonGrande, C, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

export default function ConfirmDialog({ open, mensaje, onConfirmar, onCancelar, textoConfirmar = tr('Quitar'), textoCancelar = tr('Cancelar') }) {
  return (
    <div
      onClick={onCancelar}
      style={{
        position: 'absolute', inset: 0, zIndex: 70, background: 'rgba(25,29,36,.6)', padding: 24,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: open ? 1 : 0, visibility: open ? 'visible' : 'hidden', transition: 'opacity 220ms ease, visibility 220ms',
      }}
    >
      <div role="alertdialog" aria-modal="true" aria-label={mensaje} onClick={e => e.stopPropagation()}
        style={{ background: C.tarjeta, color: C.texto, borderRadius: 28, padding: '26px 20px 20px', width: '100%', maxWidth: 340 }}>
        <div style={{ font: texto(600, 19, 1.4), textAlign: 'center', overflowWrap: 'anywhere' }}>{mensaje}</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
          <BotonGrande secundario onClick={onCancelar} style={{ flex: 1, padding: '0 8px' }}>{textoCancelar}</BotonGrande>
          <BotonGrande onClick={onConfirmar} style={{ flex: 1, padding: '0 8px' }}>{textoConfirmar}</BotonGrande>
        </div>
      </div>
    </div>
  );
}
