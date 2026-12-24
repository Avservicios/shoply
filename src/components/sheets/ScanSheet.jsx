import { useEffect, useRef, useState } from 'react';
import { iniciarEscaneo, normalizarCodigo } from '../../lib/escaner.js';
import { Boton, BotonGrande, BotonIcono, C, Campo, Nota, deslizar, texto } from '../ui.jsx';

function CornerBracket({ side }) {
  const base = { position: 'absolute', width: 30, height: 30, borderColor: '#fff', borderStyle: 'solid', borderWidth: 0, zIndex: 2 };
  const bySide = {
    tl: { top: 10, left: 10, borderLeftWidth: 3, borderTopWidth: 3, borderRadius: '6px 0 0 0' },
    tr: { top: 10, right: 10, borderRightWidth: 3, borderTopWidth: 3, borderRadius: '0 6px 0 0' },
    bl: { bottom: 10, left: 10, borderLeftWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 0 6px' },
    br: { bottom: 10, right: 10, borderRightWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 6px 0' },
  };
  return <div style={{ ...base, ...bySide[side] }} />;
}

export default function ScanSheet({
  open, scanCodigo, scanBuscando, producto, noEncontrado, fuente,
  nombreManual, onNombreManual,
  onDecoded, onRetry, onClose, onAgregarEncontrado, onAgregarManual,
}) {
  const videoRef = useRef(null);
  const [camError, setCamError] = useState('');
  const [linterna, setLinterna] = useState(null); // { usar, on } si el equipo tiene
  const [intento, setIntento] = useState(0); // reabre la cámara aunque no haya leído nada
  const [codigoManual, setCodigoManual] = useState('');
  const escaneando = open && !scanCodigo;

  useEffect(() => {
    if (!escaneando) return;
    setCamError('');
    setLinterna(null);
    setCodigoManual('');
    let activo = true;
    let sesion = null;
    iniciarEscaneo(videoRef.current, codigo => {
      if (!activo) return;
      activo = false;
      onDecoded(codigo);
    }).then(x => {
      sesion = x;
      if (!activo) x.detener();
      else if (x.linterna) setLinterna({ usar: x.linterna, on: false });
    }).catch(e => { if (activo) setCamError(e.message || 'No pudimos usar la cámara'); });

    return () => {
      activo = false;
      if (sesion) sesion.detener();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escaneando, intento]);

  const usarManual = () => {
    const c = codigoManual.replace(/\D/g, '');
    if (c.length >= 6) onDecoded(normalizarCodigo(c));
  };

  const faltaNombre = !producto && !(nombreManual || '').trim();
  const claro = { font: texto(500, 16, 1.5), color: '#fff', textAlign: 'center' };
  return (
    <div role="dialog" aria-modal="true" aria-label="Escanear producto" style={{
      position: 'absolute', inset: 0, background: C.escena, zIndex: 60, display: 'flex', flexDirection: 'column', ...deslizar(open),
    }}>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: 'calc(env(safe-area-inset-top, 0px) + 10px) 20px 4px', color: '#fff' }}>
        <h2 style={{ flex: 1, margin: 0, font: texto(700, 24, 1.25) }}>Escanear producto</h2>
        <BotonIcono n="cerrar" onClick={onClose} etiqueta="Cerrar" style={{ background: C.escenaBoton, color: '#fff' }} />
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', padding: '6px 20px' }}>
        <div style={{ margin: 'auto', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'clamp(8px, 2dvh, 18px)' }}>
          {escaneando && (
            <div style={{ width: '100%', height: 'clamp(110px, 32dvh, 270px)', flex: 'none', borderRadius: 28, position: 'relative', overflow: 'hidden', background: '#000' }}>
              <video ref={videoRef} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', display: camError ? 'none' : 'block' }} />
              {!camError && (
                <>
                  <CornerBracket side="tl" /><CornerBracket side="tr" /><CornerBracket side="bl" /><CornerBracket side="br" />
                  <div style={{ position: 'absolute', left: 24, right: 24, top: '50%', height: 3, borderRadius: 2, background: '#ff6b45', zIndex: 2, animation: 'scanline 1.1s ease-in-out infinite alternate' }} />
                </>
              )}
              {camError && (
                <div role="alert" style={{ ...claro, position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>{camError}</div>
              )}
            </div>
          )}
          {escaneando && (
            <div style={claro}>
              {camError ? 'Revisá el permiso de cámara del navegador y reintentá.' : 'Apuntá al código, a unos 15 cm y con buena luz'}
            </div>
          )}
          {escaneando && linterna && (
            <Boton
              onClick={() => {
                const on = !linterna.on;
                linterna.usar(on).then(() => setLinterna({ ...linterna, on })).catch(() => setLinterna(null));
              }}
              aria-pressed={linterna.on}
              style={{ minHeight: 48, padding: '0 22px', borderRadius: 24, background: linterna.on ? '#fff' : C.escenaBoton, color: linterna.on ? '#17211b' : '#fff', font: texto(600, 16) }}
            >{linterna.on ? 'Apagar linterna' : 'Prender linterna'}</Boton>
          )}
          {escaneando && (
            <form onSubmit={e => { e.preventDefault(); usarManual(); }} style={{ display: 'flex', gap: 8, width: '100%' }}>
              <Campo value={codigoManual} onChange={e => setCodigoManual(e.target.value)} inputMode="numeric" placeholder="Escribir código" style={{ flex: 1 }} />
              <button type="submit" style={{ minHeight: 46, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer' }}>Buscar</button>
            </form>
          )}

          {scanBuscando && <div role="status" style={{ ...claro, fontSize: 18 }}>Buscando el producto…</div>}

          {(producto || noEncontrado) && (
            <div style={{ background: C.tarjeta, color: C.texto, borderRadius: 28, padding: '22px 20px', width: '100%' }}>
              <Nota>Código {scanCodigo}</Nota>
              {producto ? (
                <>
                  <div style={{ font: texto(700, 22, 1.3), marginTop: 6, overflowWrap: 'anywhere' }}>{producto.nombre}</div>
                  {producto.marca && <Nota style={{ fontSize: 16 }}>{producto.marca}</Nota>}
                </>
              ) : (
                <>
                  <div style={{ font: texto(500, 16, 1.5), margin: '6px 0 12px' }}>
                    {fuente
                      ? 'Lo encontramos en ' + fuente + '. Si hace falta, corregí el nombre.'
                      : 'No lo encontramos. Ponele nombre y lo agregamos para la próxima vez.'}
                  </div>
                  <Campo value={nombreManual} onChange={onNombreManual} placeholder="Nombre del producto" autoFocus={!fuente} />
                </>
              )}
              <BotonGrande onClick={producto ? onAgregarEncontrado : onAgregarManual} disabled={faltaNombre}
                style={{ marginTop: 16, ...(faltaNombre ? { background: C.pista, color: C.gris } : {}) }}>
                {faltaNombre ? 'Poné el nombre' : 'Agregar a la lista'}
              </BotonGrande>
            </div>
          )}
        </div>
      </div>

      <div style={{ flex: 'none', padding: '8px 20px calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
        <BotonGrande onClick={() => { setIntento(n => n + 1); onRetry(); }} style={{ background: C.escenaBoton, color: '#fff' }}>
          {escaneando ? 'Reiniciar cámara' : 'Escanear otro'}
        </BotonGrande>
      </div>
    </div>
  );
}
