import { Boton, C, Campo, Icono, Nota, texto } from '../ui.jsx';
import { fmt } from '../../lib/format.js';
import { aMonto, simbolo, tr } from '../../lib/idioma.js';

const linea = { width: '100%', minHeight: 46, padding: '4px 14px', borderRadius: 18, background: C.fondo, gap: 10, justifyContent: 'flex-start', textAlign: 'left', font: texto(600, 15, 1.3) };

// Lo que cargaron las casas que participan, dentro del resultado del lector.
export default function MejoresPrecios({ estado, filas, nota, onActivar, onUbicarme, onReintentar, comercio, ubicado, onUbicarComercio, precioAca, onPrecioAca, onGuardarPrecio, guardado, confirmar }) {
  if (estado === 'inactiva') {
    return <Boton onClick={onActivar} style={linea}><Icono n="pin" s={22} />{tr('Ver los mejores precios cerca')}</Boton>;
  }
  return (
    <section aria-label={tr('Mejores precios cerca')}>
      {estado === 'buscando' && <Nota>{tr('Buscando precios cerca…')}</Nota>}
      {estado === 'error' && <Boton onClick={onReintentar} style={linea}>{tr('No pudimos traer los precios. Reintentar')}</Boton>}
      {estado === 'sinUbicacion' && <Boton onClick={onUbicarme} style={linea}><Icono n="pin" s={22} />{tr('Buscar precios cerca de mí')}</Boton>}
      {estado === 'listo' && !filas.length && <Nota>{tr('Todavía nadie cargó el precio de este producto cerca.')}</Nota>}
      {estado === 'listo' && filas.length > 0 && (
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderRadius: 18, background: C.fondo, boxShadow: C.hundido, overflow: 'hidden' }}>
          {filas.map((f, i) => (
            <li key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 46, padding: '4px 14px', borderTop: i ? `1px solid ${C.linea}` : 'none', background: f.mejor ? C.acentoSuave : 'transparent' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 15, 1.25), overflowWrap: 'anywhere' }}>{f.nombre}</div>
                <div style={{ font: texto(400, 14, 1.25), color: f.mejor ? C.texto : C.gris }}>{f.detalle}</div>
              </div>
              <span style={{ font: texto(700, f.mejor ? 20 : 16, 1.2), flex: 'none' }}>{f.precio}</span>
            </li>
          ))}
        </ol>
      )}
      {nota && <Nota style={{ fontSize: 14, marginTop: 4 }}>{nota}</Nota>}

      {comercio && !ubicado && (
        <Boton onClick={onUbicarComercio} style={{ ...linea, marginTop: 8 }}><Icono n="pin" s={22} />{tr('Ubicar ')}{comercio}{tr(' para compartir precios')}</Boton>
      )}
      {comercio && ubicado && !guardado && confirmar && (
        <div role="group" aria-label={confirmar.pregunta} style={{ marginTop: 8 }}>
          <div style={{ font: texto(600, 15, 1.35), marginBottom: 6 }}>{confirmar.pregunta}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Boton onClick={confirmar.onIgual} style={{ ...linea, flex: 1, justifyContent: 'center' }}><Icono n="ok" s={18} w={3} />{tr('Sigue igual')}</Boton>
            <Boton onClick={confirmar.onCambio} style={{ ...linea, flex: 1, justifyContent: 'center' }}>{tr('Cambió')}</Boton>
          </div>
        </div>
      )}
      {comercio && ubicado && (guardado || !confirmar) && (guardado ? <div role="status" style={{ font: texto(600, 15, 1.4), marginTop: 8 }}>{guardado}</div> : (
        <form onSubmit={e => { e.preventDefault(); onGuardarPrecio(); }} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Campo value={precioAca && fmt(aMonto(precioAca))} onChange={onPrecioAca} inputMode="numeric" placeholder={simbolo() + tr(' en {0}', comercio)} style={{ flex: 1 }} />
          <Boton type="submit" disabled={!precioAca} style={{ minHeight: 46, padding: '0 16px', borderRadius: 18, background: C.fondo, color: precioAca ? C.texto : C.gris, font: texto(600, 15), flex: 'none' }}>{tr('Compartir')}</Boton>
        </form>
      ))}
    </section>
  );
}
