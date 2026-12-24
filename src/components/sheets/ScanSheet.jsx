import { useEffect, useRef, useState } from 'react';
import { iniciarEscaneo, normalizarCodigo } from '../../lib/escaner.js';

function CornerBracket({ side }) {
  const base = { position: 'absolute', width: 22, height: 22, borderColor: '#f97a5a', borderStyle: 'solid', borderWidth: 0, zIndex: 2 };
  const bySide = {
    tl: { top: 10, left: 10, borderLeftWidth: 3, borderTopWidth: 3, borderRadius: '6px 0 0 0' },
    tr: { top: 10, right: 10, borderRightWidth: 3, borderTopWidth: 3, borderRadius: '0 6px 0 0' },
    bl: { bottom: 10, left: 10, borderLeftWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 0 6px' },
    br: { bottom: 10, right: 10, borderRightWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 6px 0' },
  };
  return <div style={{ ...base, ...bySide[side] }} />;
}

function inputStyle(extra) {
  return {
    width: '100%', boxSizing: 'border-box', border: '1px solid rgba(0,0,0,.09)', borderRadius: 999,
    padding: '12px 15px', font: '400 13px/1 Poppins,sans-serif', color: '#3d4653', background: '#faf7f4', outline: 'none', ...extra,
  };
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

  return (
    <div style={{
      position: 'absolute', inset: 0, background: '#3d4653', zIndex: 60, display: 'flex', flexDirection: 'column',
      transform: open ? 'translateY(0)' : 'translateY(100%)',
      transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
      pointerEvents: open ? 'auto' : 'none',
    }}>
      <div style={{ background: '#f0e6dc', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 22px 16px', textAlign: 'center', flex: 'none' }}>
        <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.12em', textTransform: 'uppercase', color: '#3d4653' }}>
          Escanear producto
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 20 }}>
        {escaneando && (
          <div style={{ width: '100%', maxWidth: 340, height: 230, flex: 'none', borderRadius: 22, position: 'relative', overflow: 'hidden', background: '#000', boxShadow: '0 10px 26px rgba(0,0,0,.24)' }}>
            <video ref={videoRef} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', display: camError ? 'none' : 'block' }} />
            {!camError && (
              <>
                <CornerBracket side="tl" /><CornerBracket side="tr" /><CornerBracket side="bl" /><CornerBracket side="br" />
                <div style={{
                  position: 'absolute', left: 24, right: 24, top: '50%', height: 2, background: '#f4525c', zIndex: 2,
                  boxShadow: '0 0 12px 2px rgba(244,82,92,.55)', animation: 'scanline 1.1s ease-in-out infinite alternate',
                }} />
              </>
            )}
            {camError && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, textAlign: 'center' }}>
                <div style={{ font: '400 11.5px/1.5 Poppins,sans-serif', color: '#e8dfd6' }}>{camError}</div>
              </div>
            )}
          </div>
        )}

        {escaneando && !camError && (
          <div style={{ font: '500 13px/1.5 Poppins,sans-serif', color: '#e8dfd6' }}>Apuntá al código, a unos 15 cm y con buena luz</div>
        )}
        {escaneando && linterna && (
          <div
            onClick={() => {
              const on = !linterna.on;
              linterna.usar(on).then(() => setLinterna({ ...linterna, on })).catch(() => setLinterna(null));
            }}
            style={{ padding: '11px 18px', borderRadius: 999, background: linterna.on ? '#f97a5a' : 'rgba(255,255,255,.12)', color: '#fff', font: '600 11px/1 Poppins,sans-serif', cursor: 'pointer' }}
          >
            {linterna.on ? 'Apagar linterna' : 'Prender linterna'}
          </div>
        )}
        {escaneando && (
          <div style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 340 }}>
            <input
              value={codigoManual} onChange={e => setCodigoManual(e.target.value)} inputMode="numeric"
              placeholder="O escribí el número" style={inputStyle({ flex: 1, minWidth: 0, width: 'auto' })}
            />
            <div
              onClick={usarManual}
              style={{ display: 'flex', alignItems: 'center', background: '#f97a5a', borderRadius: 999, padding: '13px 18px', color: '#fff', font: '600 11px/1 Poppins,sans-serif', cursor: 'pointer' }}
            >Buscar</div>
          </div>
        )}
        {escaneando && camError && (
          <div style={{ font: '500 12.5px/1.4 Poppins,sans-serif', color: '#e8dfd6', textAlign: 'center' }}>
            Revisá el permiso de cámara del navegador, o escaneá "otro" para reintentar.
          </div>
        )}

        {scanBuscando && (
          <div style={{ font: '500 13px/1.5 Poppins,sans-serif', color: '#e8dfd6' }}>Buscando el producto…</div>
        )}

        {producto && (
          <div style={{ background: '#fff', borderRadius: 20, padding: 18, width: 264, boxShadow: '0 10px 26px rgba(0,0,0,.24)' }}>
            <div style={{ font: "400 10px/1 'IBM Plex Mono',monospace", color: '#a2a9b4' }}>Código {scanCodigo}</div>
            <div style={{ font: '600 15px/1.35 Poppins,sans-serif', color: '#3d4653', marginTop: 7 }}>{producto.nombre}</div>
            {producto.marca && (
              <div style={{ font: '400 11px/1.4 Poppins,sans-serif', color: '#a2a9b4', marginTop: 3 }}>{producto.marca}</div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <div
                onClick={onClose}
                style={{ width: 44, borderRadius: 999, background: '#f6f1ec', padding: '12px 0', textAlign: 'center', color: '#a2a9b4', font: '600 13px/1 Poppins,sans-serif', cursor: 'pointer' }}
              >×</div>
              <div
                onClick={onAgregarEncontrado}
                style={{ flex: 1, background: '#4a90e2', borderRadius: 999, padding: 12, textAlign: 'center', color: '#fff', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
              >Agregar</div>
            </div>
          </div>
        )}

        {noEncontrado && (
          <div style={{ background: '#fff', borderRadius: 20, padding: 18, width: 264, boxShadow: '0 10px 26px rgba(0,0,0,.24)' }}>
            <div style={{ font: "400 10px/1 'IBM Plex Mono',monospace", color: '#a2a9b4' }}>Código {scanCodigo}</div>
            <div style={{ font: '400 11.5px/1.5 Poppins,sans-serif', color: '#8b8079', marginTop: 6 }}>
              {fuente
                ? 'Lo encontramos en ' + fuente + '. Si hace falta, corregí el nombre.'
                : 'No lo encontramos. Ponele nombre y lo agregamos para la próxima vez.'}
            </div>
            <input
              value={nombreManual} onChange={onNombreManual} placeholder="Nombre del producto" autoFocus={!fuente}
              style={inputStyle({ marginTop: 10 })}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <div
                onClick={onClose}
                style={{ width: 44, borderRadius: 999, background: '#f6f1ec', padding: '12px 0', textAlign: 'center', color: '#a2a9b4', font: '600 13px/1 Poppins,sans-serif', cursor: 'pointer' }}
              >×</div>
              <div
                onClick={onAgregarManual}
                style={{ flex: 1, background: '#4a90e2', borderRadius: 999, padding: 12, textAlign: 'center', color: '#fff', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
              >Agregar</div>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '0 20px calc(env(safe-area-inset-bottom, 0px) + 24px)', flex: 'none' }}>
        <div
          onClick={() => { setIntento(n => n + 1); onRetry(); }}
          style={{ padding: '13px 22px', borderRadius: 999, background: 'rgba(255,255,255,.12)', color: '#e8dfd6', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Escanear otro
        </div>
        <div
          onClick={onClose}
          style={{ width: 46, height: 46, borderRadius: 999, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f97a5a', font: '600 17px/1 Poppins,sans-serif', cursor: 'pointer' }}
        >
          ×
        </div>
      </div>
    </div>
  );
}
