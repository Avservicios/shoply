import ShoplyMark from './ShoplyMark.jsx';

function Card({ children }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px 24px' }}>
      <div style={{ background: '#f0e6dc', borderRadius: 22, padding: '22px 20px 24px' }}>
        <ShoplyMark />
        {children}
      </div>
    </div>
  );
}

function ErrorText({ children }) {
  if (!children) return null;
  return (
    <div style={{ font: '400 11px/1.5 Poppins,sans-serif', color: '#c0554a', marginTop: 10, textAlign: 'center' }}>
      {children}
    </div>
  );
}

function BotonPrincipal({ onClick, children }) {
  return (
    <div
      onClick={onClick}
      style={{
        marginTop: 14, background: '#f97a5a', borderRadius: 999, padding: 15, textAlign: 'center',
        color: '#fff', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em',
        textTransform: 'uppercase', cursor: 'pointer',
      }}
    >
      {children}
    </div>
  );
}

function Enlace({ onClick, children, marginTop = 12 }) {
  return (
    <div
      onClick={onClick}
      style={{ marginTop, textAlign: 'center', font: '500 11.5px/1.4 Poppins,sans-serif', color: '#8b8079', cursor: 'pointer' }}
    >
      {children}
    </div>
  );
}

export default function AuthScreen({
  loading, modoAlta, email, pass, casa, authError,
  authTitulo, authAccion, authAlterna,
  onEmail, onPass, onCasa, onAlterna, onAuth,
  recuperarAbierto, recuperarEnviado, recuperarEmail,
  onRecuperarEmail, onAbrirRecuperar, onEnviarRecuperacion, onVolverLogin,
}) {
  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ font: '500 12.5px/1.5 Poppins,sans-serif', color: '#c7ccd4' }}>
          Cargando la lista de la casa…
        </div>
      </div>
    );
  }

  if (recuperarAbierto) {
    if (recuperarEnviado) {
      return (
        <Card>
          <div style={{ font: '700 22px/1.25 Poppins,sans-serif', color: '#3d4653', marginTop: 8 }}>
            Revisá tu email
          </div>
          <div style={{ font: '400 12.5px/1.6 Poppins,sans-serif', color: '#8b8079', marginTop: 10 }}>
            Te mandamos un link a <strong>{recuperarEmail}</strong> para elegir una contraseña nueva.
          </div>
          <Enlace onClick={onVolverLogin} marginTop={16}>Volver a entrar</Enlace>
        </Card>
      );
    }
    return (
      <Card>
        <div style={{ font: '700 22px/1.25 Poppins,sans-serif', color: '#3d4653', marginTop: 8 }}>
          Recuperar contraseña
        </div>
        <div style={{ font: '400 12.5px/1.6 Poppins,sans-serif', color: '#8b8079', marginTop: 8 }}>
          Te mandamos un link para elegir una contraseña nueva.
        </div>
        <input
          value={recuperarEmail} onChange={onRecuperarEmail} placeholder="tu@email.com" type="email"
          style={inputStyle({ marginTop: 16 })}
        />
        <BotonPrincipal onClick={onEnviarRecuperacion}>Enviar instrucciones</BotonPrincipal>
        <Enlace onClick={onVolverLogin}>Volver a entrar</Enlace>
        <ErrorText>{authError}</ErrorText>
      </Card>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '30px 24px' }}>
      <div style={{ background: '#f0e6dc', borderRadius: 22, padding: '22px 20px 24px' }}>
        <ShoplyMark />
        <div style={{ font: '700 22px/1.25 Poppins,sans-serif', color: '#3d4653', marginTop: 14 }}>
          {authTitulo}
        </div>
        <input
          value={email} onChange={onEmail} placeholder="tu@email.com" type="email"
          style={inputStyle({ marginTop: 16 })}
        />
        <input
          value={pass} onChange={onPass} placeholder="Contraseña" type="password"
          style={inputStyle({ marginTop: 9 })}
        />
        {modoAlta && (
          <input
            value={casa} onChange={onCasa} placeholder="Nombre de la casa"
            style={inputStyle({ marginTop: 9 })}
          />
        )}
        <BotonPrincipal onClick={onAuth}>{authAccion}</BotonPrincipal>
        <Enlace onClick={onAlterna}>{authAlterna}</Enlace>
        {!modoAlta && <Enlace onClick={onAbrirRecuperar} marginTop={8}>¿Olvidaste tu contraseña?</Enlace>}
        <ErrorText>{authError}</ErrorText>
      </div>
      <div style={{ font: '400 10.5px/1.6 Poppins,sans-serif', color: '#8b93a0', marginTop: 14, textAlign: 'center' }}>
        La lista, las categorías y los precios se comparten entre todos los miembros de la casa.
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
