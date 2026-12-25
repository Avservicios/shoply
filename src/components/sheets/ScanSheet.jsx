import { useEffect, useRef, useState } from 'react';
import { iniciarEscaneo, normalizarCodigo } from '../../lib/escaner.js';
import { alto, AyudaNombre, Boton, BotonGrande, BotonIcono, C, Campo, Chip, Chips, Nota, Tirador, deslizar, texto } from '../ui.jsx';
import MejoresPrecios from './MejoresPrecios.jsx';
import { vibrar } from '../../lib/animar.js';
import { useArrastre } from '../../lib/arrastre.js';

const SUBIDA_MS = 400;
const LEIDO_MS = 220; // lo que tarda el recuadro en cerrarse sobre el código

function CornerBracket({ side }) {
  const base = { position: 'absolute', width: 30, height: 30, borderColor: '#fff', borderStyle: 'solid', borderWidth: 0, zIndex: 2 };
  const bySide = {
    tl: { top: 0, left: 0, borderLeftWidth: 3, borderTopWidth: 3, borderRadius: '6px 0 0 0' },
    tr: { top: 0, right: 0, borderRightWidth: 3, borderTopWidth: 3, borderRadius: '0 6px 0 0' },
    bl: { bottom: 0, left: 0, borderLeftWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 0 6px' },
    br: { bottom: 0, right: 0, borderRightWidth: 3, borderBottomWidth: 3, borderRadius: '0 0 6px 0' },
  };
  return <div style={{ ...base, ...bySide[side] }} />;
}

export default function ScanSheet({
  open, scanCodigo, scanBuscando, producto, noEncontrado, fuente,
  nombreManual, onNombreManual, onEtiqueta, onBuscar, comunidad, cats,
  onDecoded, onRetry, onClose, onAgregarEncontrado, onAgregarManual,
}) {
  const videoRef = useRef(null);
  const [camError, setCamError] = useState('');
  const [linterna, setLinterna] = useState(null); // { usar, on } si el equipo tiene
  const [intento, setIntento] = useState(0); // reabre la cámara aunque no haya leído nada
  const [codigoManual, setCodigoManual] = useState('');
  const [viva, setViva] = useState(false); // ya hay imagen de la cámara
  const [escribir, setEscribir] = useState(false);
  const [leido, setLeido] = useState(false);
  const ref = useArrastre(onClose);
  const escaneando = open && !scanCodigo;

  useEffect(() => {
    if (!escaneando) return;
    setCamError('');
    setLinterna(null);
    setCodigoManual('');
    setViva(false);
    setEscribir(false);
    setLeido(false);
    let aviso = 0;
    let activo = true;
    let sesion = null;
    // la cámara arranca cuando la ventana ya subió: abrirla antes traba la animación
    const espera = setTimeout(() => iniciarEscaneo(videoRef.current, codigo => {
      if (!activo) return;
      activo = false;
      vibrar(35);
      setLeido(true);
      aviso = setTimeout(() => onDecoded(codigo), LEIDO_MS);
    }).then(x => {
      sesion = x;
      if (!activo && !aviso) x.detener();
      else if (activo && x.linterna) setLinterna({ usar: x.linterna, on: false });
    }).catch(e => { if (activo) setCamError(e.message || 'No pudimos usar la cámara'); }), SUBIDA_MS);

    return () => {
      activo = false;
      clearTimeout(espera);
      clearTimeout(aviso);
      aviso = 0;
      if (sesion) sesion.detener();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escaneando, intento]);

  const usarManual = () => {
    const c = codigoManual.replace(/\D/g, '');
    if (c.length >= 6) onDecoded(normalizarCodigo(c));
  };

  const faltaNombre = !producto && !(nombreManual || '').trim();
  const oscuro = !scanCodigo || scanBuscando;
  const vidrio = { background: 'rgba(20,25,32,.62)', color: '#fff', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' };
  const lados = 'max(16px, env(safe-area-inset-right, 0px))';
  const abajo = `calc(env(safe-area-inset-bottom, 0px) + ${alto(8, 1.6, 14)})`;
  const hayResultado = producto || noEncontrado;

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Escanear producto" style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, overflowX: 'hidden',
      overflowY: hayResultado ? 'auto' : 'hidden', overscrollBehavior: 'contain',
      minHeight: 'max(40dvh, 220px)', height: hayResultado ? 'auto' : 'max(40dvh, 220px)', maxHeight: '94%',
      borderRadius: '28px 28px 0 0', boxShadow: '0 -10px 34px rgba(20,25,32,.32)',
      background: oscuro ? C.escena : C.tarjeta, color: oscuro ? '#fff' : C.texto, ...deslizar(open),
    }}>
      {/* el video queda montado mientras la ventana baja, para que no parpadee */}
      {!scanCodigo && (
        <>
          <video ref={videoRef} muted playsInline onPlaying={() => setViva(true)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: viva && !camError ? 1 : 0, transition: 'opacity 350ms ease' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 3 }}><Tirador color="#fff" /></div>
          <BotonIcono n="cerrar" s={20} lado={44} onClick={onClose} etiqueta="Cerrar" style={{ ...vidrio, position: 'absolute', right: lados, top: 14, zIndex: 3 }} />
          {camError ? (
            <div role="alert" style={{ position: 'absolute', inset: '56px 24px 76px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center', font: texto(500, 16, 1.4) }}>
              {camError}
              <Boton onClick={() => { setIntento(n => n + 1); onRetry(); }} style={{ ...vidrio, background: C.escenaBoton, minHeight: 46, padding: '0 20px', borderRadius: 23, font: texto(600, 16) }}>Reintentar</Boton>
            </div>
          ) : (
            <>
              <div style={{ position: 'absolute', left: 'max(16px, env(safe-area-inset-left, 0px))', right: 72, top: 22, zIndex: 3, font: texto(600, 16), textShadow: '0 1px 4px rgba(0,0,0,.7)' }}>
                {viva ? 'Apuntá al código de barras' : 'Abriendo la cámara…'}
              </div>
              <div aria-hidden="true" style={{ position: 'absolute', left: '12%', right: '12%', top: 64, bottom: `calc(env(safe-area-inset-bottom, 0px) + 72px)`, overflow: 'hidden', pointerEvents: 'none', opacity: viva ? 1 : 0, transform: leido ? 'scale(.8)' : 'none', transition: `opacity 350ms ease, transform ${LEIDO_MS}ms cubic-bezier(0.32, 0.72, 0, 1)` }}>
                <CornerBracket side="tl" /><CornerBracket side="tr" /><CornerBracket side="bl" /><CornerBracket side="br" />
                <div style={{ position: 'absolute', inset: '0 14px', visibility: leido ? 'hidden' : 'visible', borderTop: '2px solid #ff6b45', animation: escaneando && viva ? 'scanline 1.3s ease-in-out infinite alternate' : 'none' }} />
              </div>
            </>
          )}
          <div style={{ position: 'absolute', left: lados, right: lados, bottom: abajo, zIndex: 3 }}>
            {escribir ? (
              <form onSubmit={e => { e.preventDefault(); usarManual(); }} style={{ display: 'flex', gap: 8 }}>
                <Campo autoFocus value={codigoManual} onChange={e => setCodigoManual(e.target.value)} inputMode="numeric" placeholder="Número del código" style={{ flex: 1 }} />
                <button type="submit" style={{ minHeight: 46, padding: '0 18px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer', boxShadow: C.relieve }}>Buscar</button>
              </form>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <Boton onClick={() => setEscribir(true)} style={{ ...vidrio, minHeight: 46, padding: '0 20px', borderRadius: 23, font: texto(600, 16) }}>Escribir código</Boton>
                {linterna && (
                  <Boton
                    onClick={() => {
                      const on = !linterna.on;
                      linterna.usar(on).then(() => setLinterna({ ...linterna, on })).catch(() => setLinterna(null));
                    }}
                    aria-pressed={linterna.on}
                    style={{ ...vidrio, minHeight: 46, padding: '0 20px', borderRadius: 23, font: texto(600, 16), ...(linterna.on ? { background: '#fff', color: '#17211b' } : {}) }}
                  >Linterna</Boton>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {scanCodigo && scanBuscando && (
        <div role="status" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', font: texto(600, 18) }}>Buscando el producto…</div>
      )}

      {scanCodigo && hayResultado && (
        <div className="aparece" style={{ padding: `2px ${lados} ${abajo}` }}>
          <Tirador />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Nota style={{ flex: 1, lineHeight: 1.35 }}>
              {producto ? 'Código ' + scanCodigo : fuente ? 'Lo encontramos en ' + fuente + '. Si hace falta, corregí el nombre.' : 'No lo encontramos. Leé la etiqueta o escribí el nombre, y queda guardado para la próxima.'}
            </Nota>
            <BotonIcono n="cerrar" s={20} lado={44} onClick={onClose} etiqueta="Cerrar" style={{ background: C.fondo }} />
          </div>
          {producto ? (
            <div style={{ margin: '6px 0 0' }}>
              <div style={{ font: texto(700, 21, 1.25), overflowWrap: 'anywhere' }}>{producto.nombre}</div>
              {producto.marca && <Nota>{producto.marca}</Nota>}
            </div>
          ) : (
            <div style={{ marginTop: 8 }}>
              <Campo value={nombreManual} onChange={onNombreManual} placeholder="Nombre del producto" />
              {onEtiqueta && <AyudaNombre onEtiqueta={onEtiqueta} onNombre={onBuscar} falta={faltaNombre} />}
              <Nota style={{ fontSize: 14, marginTop: 4 }}>Código {scanCodigo}</Nota>
            </div>
          )}
          <div role="group" aria-label="Categoría" style={{ marginTop: 8 }}>
            <Chips>{cats.map(c => <Chip key={c.name} activo={c.elegida} aria-pressed={c.elegida} onClick={c.onPick} style={c.elegida ? {} : { background: C.fondo }}>{c.name}</Chip>)}</Chips>
          </div>
          {comunidad && <MejoresPrecios {...comunidad} />}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <BotonGrande secundario onClick={() => { setIntento(n => n + 1); onRetry(); }} style={{ flex: 2, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>Otro</BotonGrande>
            <BotonGrande onClick={producto ? onAgregarEncontrado : onAgregarManual} disabled={faltaNombre}
              style={{ flex: 5, width: 'auto', padding: '0 8px', ...(faltaNombre ? { background: C.pista, color: C.gris } : {}) }}>
              {faltaNombre ? 'Poné el nombre' : 'Agregar a la lista'}
            </BotonGrande>
          </div>
        </div>
      )}
    </div>
  );
}
