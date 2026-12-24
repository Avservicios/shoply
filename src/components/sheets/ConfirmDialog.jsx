export default function ConfirmDialog({ open, mensaje, onConfirmar, onCancelar, textoConfirmar = 'Quitar', textoCancelar = 'Cancelar' }) {
  return (
    <div
      onClick={onCancelar}
      style={{
        position: 'absolute', inset: 0, zIndex: 70, background: 'rgba(25,29,36,.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 30,
        opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none',
        transition: 'opacity 220ms ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 22, padding: '22px 20px', width: '100%', maxWidth: 280,
          boxShadow: '0 14px 34px rgba(0,0,0,.3)',
          transform: open ? 'scale(1)' : 'scale(0.92)',
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div style={{ font: '500 14px/1.5 Poppins,sans-serif', color: '#3d4653', textAlign: 'center' }}>{mensaje}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <div
            onClick={onCancelar}
            style={{ flex: 1, background: '#f6f1ec', borderRadius: 999, padding: 13, textAlign: 'center', color: '#a2a9b4', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', cursor: 'pointer' }}
          >{textoCancelar}</div>
          <div
            onClick={onConfirmar}
            style={{ flex: 1, background: '#f97a5a', borderRadius: 999, padding: 13, textAlign: 'center', color: '#fff', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', cursor: 'pointer' }}
          >{textoConfirmar}</div>
        </div>
      </div>
    </div>
  );
}
