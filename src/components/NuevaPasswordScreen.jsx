import ShoplyMark from './ShoplyMark.jsx';

export default function NuevaPasswordScreen({ pass1, pass2, error, onPass1, onPass2, onGuardar }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px 24px' }}>
      <div style={{ background: '#f0e6dc', borderRadius: 22, padding: '22px 20px 24px' }}>
        <ShoplyMark />
        <div style={{ font: '700 22px/1.25 Poppins,sans-serif', color: '#3d4653', marginTop: 14 }}>
          Elegí una contraseña nueva
        </div>
        <input
          value={pass1} onChange={onPass1} placeholder="Contraseña nueva" type="password"
          style={inputStyle({ marginTop: 16 })}
        />
        <input
          value={pass2} onChange={onPass2} placeholder="Repetí la contraseña" type="password"
          style={inputStyle({ marginTop: 9 })}
        />
        <div
          onClick={onGuardar}
          style={{
            marginTop: 14, background: '#f97a5a', borderRadius: 999, padding: 15, textAlign: 'center',
            color: '#fff', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em',
            textTransform: 'uppercase', cursor: 'pointer',
          }}
        >
          Guardar contraseña
        </div>
        {error && (
          <div style={{ font: '400 11px/1.5 Poppins,sans-serif', color: '#c0554a', marginTop: 10, textAlign: 'center' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function inputStyle(extra) {
  return {
    width: '100%', boxSizing: 'border-box', border: '1px solid rgba(0,0,0,.09)', borderRadius: 999,
    padding: '13px 16px', font: '400 13px/1 Poppins,sans-serif', color: '#3d4653', background: '#fff',
    outline: 'none', ...extra,
  };
}
