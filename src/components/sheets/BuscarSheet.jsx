import { useEffect, useRef, useState } from 'react';
import { buscarProductos, nombreLeido } from '../../lib/buscador.js';
import { iniciarEscaneo } from '../../lib/escaner.js';
import { cerrarLector, fotoDeArchivo, fotoDeVideo, lectorGuardado, leerEtiqueta } from '../../lib/lector.js';
import { useArrastre } from '../../lib/arrastre.js';
import { vibrar } from '../../lib/animar.js';
import { alto, Boton, BotonGrande, BotonIcono, C, Campo, Icono, Nota, Tirador, deslizar, texto } from '../ui.jsx';

const SUBIDA_MS = 400; // la cámara arranca cuando la ventana ya subió
const CAMARA = { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } };

async function abrirCamara(video) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sin cámara');
  const stream = await navigator.mediaDevices.getUserMedia({ video: CAMARA });
  video.srcObject = stream;
  await video.play().catch(() => {});
  return { detener: () => { stream.getTracks().forEach(t => t.stop()); video.srcObject = null; } };
}

function Fila({ p, primera, onClick }) {
  const [sinFoto, setSinFoto] = useState(!p.foto);
  return (
    <button type="button" onClick={onClick} style={{ width: '100%', minHeight: 64, padding: '6px 0', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: primera ? 'none' : `1px solid ${C.linea}` }}>
      <span style={{ width: 48, height: 48, flex: 'none', borderRadius: 12, overflow: 'hidden', background: sinFoto ? C.fondo : '#fff', color: C.gris, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {sinFoto ? <Icono n="caja" s={24} /> : <img src={p.foto} alt="" loading="lazy" onError={() => setSinFoto(true)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{p.nombre}</span>
        <span style={{ display: 'block', font: texto(400, 14, 1.3), color: C.gris }}>{p.codigo ? 'Código ' + p.codigo : 'Sin código de barras'}</span>
      </span>
    </button>
  );
}

// pedido: { modo: 'etiqueta' | 'nombre' | 'codigo', texto }
export default function BuscarSheet({ pedido, onClose, onElegir, onCodigo }) {
  const videoRef = useRef(null), archivoRef = useRef(null), vuelta = useRef(0);
  const ref = useArrastre(onClose);
  const [paso, setPaso] = useState('camara'); // camara | leyendo | buscando | lista
  const [ultimo, setUltimo] = useState(pedido); // sigue a la vista mientras la ventana baja
  const [viva, setViva] = useState(false);
  const [falla, setFalla] = useState('');
  const [avance, setAvance] = useState(100);
  const [bajar, setBajar] = useState(false);
  const [frase, setFrase] = useState('');
  const [filas, setFilas] = useState([]);
  const [error, setError] = useState('');
  const open = !!pedido;
  const modo = (pedido || ultimo || {}).modo;
  const enCamara = open && paso === 'camara' && modo !== 'nombre';

  const buscar = async renglones => {
    const v = ++vuelta.current;
    setError('');
    setPaso('buscando');
    try {
      const r = await buscarProductos(renglones);
      if (v !== vuelta.current) return;
      setFilas(r);
    } catch (e) {
      if (v !== vuelta.current) return;
      setFilas([]);
      setError('No pudimos buscar en internet. Probá de nuevo en un ratito.');
    }
    setPaso('lista');
  };

  useEffect(() => {
    if (!open) { vuelta.current++; cerrarLector(); return; }
    setUltimo(pedido);
    setFilas([]);
    setError('');
    setFalla('');
    setFrase(pedido.texto || '');
    if (pedido.modo === 'nombre') buscar([{ texto: pedido.texto }]);
    else setPaso('camara');
    if (pedido.modo === 'etiqueta') lectorGuardado().then(x => setBajar(!x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido]);

  useEffect(() => {
    if (!enCamara) return;
    let activo = true, sesion = null;
    setViva(false);
    setFalla('');
    const espera = setTimeout(() => {
      const abrir = modo === 'codigo'
        ? iniciarEscaneo(videoRef.current, c => { if (activo) { activo = false; vibrar(35); onCodigo(c); } })
        : abrirCamara(videoRef.current);
      abrir.then(x => { sesion = x; if (!activo) x.detener(); })
        .catch(() => { if (activo) setFalla('No pudimos usar la cámara. Revisá el permiso.'); });
    }, SUBIDA_MS);
    return () => { activo = false; clearTimeout(espera); if (sesion) sesion.detener(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enCamara, modo]);

  const leer = async hacerFoto => {
    const v = ++vuelta.current;
    setError('');
    let renglones;
    try {
      const foto = await createImageBitmap(await hacerFoto());
      if (v !== vuelta.current) return;
      setAvance(bajar ? 0 : 100);
      setPaso('leyendo');
      renglones = await leerEtiqueta(foto, n => { if (v === vuelta.current) setAvance(n); });
      if (v !== vuelta.current) return;
      setBajar(false);
    } catch (e) {
      console.warn('[lector]', e);
      if (v !== vuelta.current) return;
      setFilas([]);
      setError('No pudimos leer la etiqueta. Revisá la conexión o escribí el nombre.');
      setPaso('lista');
      return;
    }
    const nombre = nombreLeido(renglones);
    setFrase(nombre);
    if (nombre) { buscar(renglones); return; }
    setFilas([]);
    setError('No encontramos texto en la foto. Acercate a la marca, con buena luz.');
    setPaso('lista');
  };

  const titulo = modo === 'codigo' ? 'Escanear código' : modo === 'nombre' ? 'Buscar producto' : 'Leer etiqueta';
  const lados = 'max(16px, env(safe-area-inset-right, 0px))';
  const abajo = `calc(env(safe-area-inset-bottom, 0px) + ${alto(10, 1.8, 16)})`;
  const vidrio = { background: 'rgba(20,25,32,.62)', color: '#fff', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' };
  const camara = modo !== 'nombre' && paso === 'camara';
  const espera = paso === 'buscando' ? 'Buscando en internet…' : avance < 100 ? `Bajando el lector… ${avance} %` : 'Leyendo la etiqueta…';

  return (
    <>
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 58, background: 'rgba(25,29,36,.55)', opacity: open ? 1 : 0, visibility: open ? 'visible' : 'hidden', transition: 'opacity 420ms cubic-bezier(0.32, 0.72, 0, 1), visibility 420ms' }} />
    <div ref={ref} role="dialog" aria-modal="true" aria-label={titulo} style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 60, maxHeight: '94%', overflowX: 'hidden', overflowY: camara ? 'hidden' : 'auto', overscrollBehavior: 'contain',
      height: camara ? 'max(56dvh, 280px)' : 'auto', borderRadius: '28px 28px 0 0', boxShadow: '0 -10px 34px rgba(20,25,32,.32)',
      background: camara ? C.escena : C.tarjeta, color: camara ? '#fff' : C.texto, ...deslizar(open),
    }}>
      {camara ? (
        <>
          <video ref={videoRef} muted playsInline onPlaying={() => setViva(true)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: viva && !falla ? 1 : 0, transition: 'opacity 350ms ease' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0 }}><Tirador color="#fff" /></div>
          <div style={{ position: 'absolute', left: 'max(16px, env(safe-area-inset-left, 0px))', right: 72, top: 22, font: texto(600, 16), textShadow: '0 1px 4px rgba(0,0,0,.7)' }}>
            {falla ? '' : !viva ? 'Abriendo la cámara…' : modo === 'codigo' ? 'Apuntá al código de barras' : 'Encuadrá la marca y el nombre'}
          </div>
          <BotonIcono n="cerrar" s={20} lado={44} onClick={onClose} etiqueta="Cerrar" style={{ ...vidrio, position: 'absolute', right: lados, top: 14 }} />
          {falla && <div role="alert" style={{ position: 'absolute', inset: '64px 24px 130px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', font: texto(500, 16, 1.4) }}>{falla}</div>}
          {modo === 'etiqueta' && (
            <div style={{ position: 'absolute', left: lados, right: lados, bottom: abajo }}>
              {bajar && <div style={{ ...vidrio, width: 'fit-content', margin: '0 auto 8px', padding: '6px 12px', borderRadius: 14, font: texto(500, 14, 1.35), textAlign: 'center' }}>La primera vez se bajan unos 30 MB. Mejor con wifi.</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <Boton onClick={() => archivoRef.current.click()} style={{ ...vidrio, flex: 2, minHeight: 50, borderRadius: 25, font: texto(600, 16, 1.2) }}>Elegir foto</Boton>
                <Boton onClick={() => { vibrar(20); leer(() => fotoDeVideo(videoRef.current)); }} disabled={!viva || !!falla}
                  style={{ flex: 3, minHeight: 50, borderRadius: 25, gap: 8, font: texto(600, 17, 1.2), background: viva && !falla ? C.acento : C.escenaBoton, color: viva && !falla ? C.sobreAcento : '#fff' }}>
                  <Icono n="camara" s={22} />Leer
                </Boton>
              </div>
            </div>
          )}
        </>
      ) : (
        <div style={{ padding: `2px max(20px, env(safe-area-inset-right, 0px)) ${abajo} max(20px, env(safe-area-inset-left, 0px))` }}>
          <Tirador />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <h2 style={{ flex: 1, minWidth: 0, margin: 0, font: texto(700, 22, 1.25) }}>{paso === 'lista' && filas.length ? '¿Cuál es?' : titulo}</h2>
            <BotonIcono n="cerrar" s={22} onClick={onClose} etiqueta="Cerrar" style={{ background: C.fondo }} />
          </div>
          {paso !== 'lista' ? (
            <div role="status" style={{ minHeight: 140, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, textAlign: 'center' }}>
              <div style={{ font: texto(600, 18) }}>{espera}</div>
              {paso === 'leyendo' && <Nota>La foto no sale de tu celular.</Nota>}
            </div>
          ) : (
            <>
              <form onSubmit={e => { e.preventDefault(); if (frase.trim()) buscar([{ texto: frase }]); }} style={{ display: 'flex', gap: 8 }}>
                <Campo value={frase} onChange={e => setFrase(e.target.value)} placeholder="Marca y producto" style={{ flex: 1 }} />
                <button type="submit" style={{ minHeight: 46, padding: '0 16px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer', boxShadow: C.relieve }}>Buscar</button>
              </form>
              {(error || !filas.length) && <Nota style={{ margin: '12px 0' }}>{error || 'No encontramos ese producto. Probá con la marca y una palabra más.'}</Nota>}
              {filas.length > 0 && <div style={{ marginTop: 6 }}>{filas.map((p, i) => <Fila key={p.clave} p={p} primera={!i} onClick={() => onElegir(p)} />)}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {modo === 'etiqueta' && <BotonGrande secundario onClick={() => setPaso('camara')} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>Otra foto</BotonGrande>}
                {frase.trim() && <BotonGrande secundario onClick={() => onElegir({ nombre: frase.trim() })} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>Usar lo escrito</BotonGrande>}
              </div>
            </>
          )}
        </div>
      )}
      <input ref={archivoRef} type="file" accept="image/*" aria-label="Elegir foto" hidden onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) leer(() => fotoDeArchivo(f)); }} />
    </div>
    </>
  );
}
