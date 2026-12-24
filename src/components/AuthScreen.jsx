import ShoplyMark from './ShoplyMark.jsx';
import { alto, Boton, C, Campo, Nota, texto } from './ui.jsx';

export function PantallaIngreso({ titulo, bajada, error, onEnviar, accion, enlaces = [], pie, children }) {
  return (
    <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', background: C.escena, display: 'flex', padding: 'calc(env(safe-area-inset-top, 0px) + 12px) 16px calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
      <div style={{ margin: 'auto', width: '100%', maxWidth: 460 }}>
        <form onSubmit={e => { e.preventDefault(); onEnviar(); }} style={{ background: C.tarjeta, color: C.texto, borderRadius: 28, boxShadow: C.sombra, padding: `${alto(14, 2.8, 24)} 20px` }}>
          <ShoplyMark height={44} />
          <h1 style={{ margin: `${alto(8, 2, 20)} 0 0`, font: texto(700, 24, 1.25) }}>{titulo}</h1>
          {bajada && <Nota style={{ fontSize: 16, marginTop: 8, overflowWrap: 'anywhere' }}>{bajada}</Nota>}
          {children && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: alto(8, 1.8, 16) }}>{children}</div>}
          {error && <div role="alert" style={{ font: texto(500, 15, 1.45), color: C.error, marginTop: 12 }}>{error}</div>}
          {accion && (
            <button type="submit" style={{ width: '100%', minHeight: alto(48, 7, 56), marginTop: alto(10, 1.8, 16), borderRadius: 28, background: C.acento, color: C.sobreAcento, font: texto(600, 17), cursor: 'pointer', boxShadow: C.relieve }}>{accion}</button>
          )}
          {enlaces.map((e, i) => (
            <Boton key={i} onClick={e.onClick} style={{ width: '100%', minHeight: 44, marginTop: i ? 0 : 4, font: texto(500, 16) }}>{e.texto}</Boton>
          ))}
        </form>
        {pie && <div style={{ font: texto(400, 14, 1.4), color: '#dfe3e6', margin: '10px 12px 0', textAlign: 'center' }}>{pie}</div>}
      </div>
    </main>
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
      <main role="status" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.escena, color: '#fff', font: texto(500, 17) }}>
        Cargando la lista de la casa…
      </main>
    );
  }

  const volver = [{ texto: 'Volver a entrar', onClick: onVolverLogin }];
  if (recuperarAbierto && recuperarEnviado) {
    return (
      <PantallaIngreso titulo="Revisá tu email" onEnviar={onVolverLogin} enlaces={volver}
        bajada={<>Te mandamos un link a <strong>{recuperarEmail}</strong> para elegir una contraseña nueva.</>} />
    );
  }
  if (recuperarAbierto) {
    return (
      <PantallaIngreso titulo="Recuperar contraseña" bajada="Te mandamos un link para elegir una contraseña nueva."
        error={authError} onEnviar={onEnviarRecuperacion} accion="Enviar instrucciones" enlaces={volver}>
        <Campo value={recuperarEmail} onChange={onRecuperarEmail} placeholder="tu@email.com" etiqueta="Email" type="email" autoComplete="email" />
      </PantallaIngreso>
    );
  }

  const enlaces = [{ texto: authAlterna, onClick: onAlterna }];
  if (!modoAlta) enlaces.push({ texto: '¿Olvidaste tu contraseña?', onClick: onAbrirRecuperar });
  return (
    <PantallaIngreso titulo={authTitulo} error={authError} onEnviar={onAuth} accion={authAccion} enlaces={enlaces}
      pie="La lista, las categorías y los precios se comparten entre todos los miembros de la casa.">
      <Campo value={email} onChange={onEmail} placeholder="tu@email.com" etiqueta="Email" type="email" autoComplete="email" />
      <Campo value={pass} onChange={onPass} placeholder="Contraseña" type="password" autoComplete={modoAlta ? 'new-password' : 'current-password'} />
      {modoAlta && <Campo value={casa} onChange={onCasa} placeholder="Nombre de la casa" />}
    </PantallaIngreso>
  );
}
