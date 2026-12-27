import { useEffect, useRef, useState } from 'react';
import { distancia } from '../../lib/format.js';
import { buscarLocales, metros } from '../../lib/locales.js';
import Mapa from '../Mapa.jsx';
import { Boton, BotonConDato, BotonGrande, BotonIcono, C, Campo, Hoja, Icono, Nota, alto, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

const ACA = 60;     // a esta distancia se supone que la persona ya está en el local
const LEJOS = 350;  // cuánto hay que correr el mapa para ofrecer buscar en la zona nueva
const BAJADA_MS = 450;

export default function MapaSheet({ open, propios, onUbicacion, onElegir, onClose }) {
  const [montado, setMontado] = useState(false); // sigue a la vista mientras la ventana baja
  useEffect(() => {
    if (open) { setMontado(true); return; }
    const t = setTimeout(() => setMontado(false), BAJADA_MS);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <Hoja open={open} titulo={tr('¿En qué local estás?')} onClose={onClose}>
      {montado && <Contenido propios={propios} onUbicacion={onUbicacion} onElegir={onElegir} />}
    </Hoja>
  );
}

function Contenido({ propios, onUbicacion, onElegir }) {
  const [paso, setPaso] = useState('ubicando'); // ubicando | sinUbicacion | mapa
  const [yo, setYo] = useState(null);
  const [centro, setCentro] = useState(null);   // a dónde llevar el mapa
  const [mira, setMira] = useState(null);       // dónde quedó el mapa
  const [zona, setZona] = useState(null);       // dónde se buscó
  const [cerca, setCerca] = useState([]);
  const [estado, setEstado] = useState('buscando'); // buscando | listo | error
  const [locales, setLocales] = useState([]);
  const [elegido, setElegido] = useState(null);
  const [nuevo, setNuevo] = useState(null);     // nombre del local que no figura
  const [sinMapa, setSinMapa] = useState(false);
  const [falla, setFalla] = useState('');
  const [guardando, setGuardando] = useState(false);
  const vivo = useRef(true);
  const lista = useRef(null);

  const buscar = async pos => {
    setZona(pos);
    setEstado('buscando');
    try {
      const l = await buscarLocales(pos);
      if (!vivo.current) return;
      setCerca(l);
      setEstado('listo');
    } catch (e) {
      console.error('[locales]', e);
      if (vivo.current) { setCerca([]); setEstado('error'); }
    }
  };
  const ubicar = async () => {
    setPaso('ubicando');
    try {
      const pos = await onUbicacion();
      if (!vivo.current) return;
      setYo(pos); setCentro(pos); setMira(pos); setPaso('mapa');
      buscar(pos);
    } catch (e) { if (vivo.current) setPaso('sinUbicacion'); }
  };
  useEffect(() => {
    vivo.current = true;
    ubicar();
    return () => { vivo.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // los comercios de la casa van primero en el mapa y reemplazan al mismo local encontrado afuera
  useEffect(() => {
    if (!zona) return;
    const mios = propios.filter(p => metros(zona, p) <= 1500).map(p => ({ ...p, propio: p.id, tipo: tr('Ya lo usás'), icono: 'pin' }));
    const otros = cerca.filter(l => !mios.some(p => metros(p, l) <= 30));
    setLocales(mios.concat(otros).sort((a, b) => metros(zona, a) - metros(zona, b)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zona, cerca]);

  useEffect(() => {
    if (estado !== 'listo' || !yo) return;
    setElegido(e => {
      if (locales.some(l => l.id === e)) return e;
      return locales[0] && metros(yo, locales[0]) <= ACA ? locales[0].id : null;
    });
  }, [estado, locales, yo]);

  const elegir = id => {
    setElegido(id);
    const fila = lista.current && [...lista.current.children].find(f => f.dataset.id === id);
    if (fila) lista.current.scrollTop = fila.offsetTop - 8;
  };
  const guardar = async local => {
    if (guardando) return;
    setFalla('');
    setGuardando(true);
    const ok = await onElegir(local).catch(e => { console.error('[elegirLocal]', e); return false; });
    if (!vivo.current) return;
    setGuardando(false);
    if (!ok) setFalla(tr('No pudimos guardar el comercio. Revisá la conexión y probá de nuevo.'));
  };

  if (paso === 'ubicando') return <div role="status" style={{ font: texto(500, 16), padding: '20px 0 26px' }}>{tr('Buscando dónde estás…')}</div>;
  if (paso === 'sinUbicacion') {
    return (
      <>
        <Nota style={{ marginBottom: 14 }}>{tr('No pudimos ubicarte. Prendé la ubicación del celular, dale permiso a Shoply y probá de nuevo.')}</Nota>
        <BotonGrande onClick={ubicar}>{tr('Probar de nuevo')}</BotonGrande>
      </>
    );
  }

  const actual = locales.find(l => l.id === elegido);
  const otraZona = nuevo == null && estado !== 'buscando' && metros(zona, mira) > LEJOS;
  const sobreMapa = { position: 'absolute', zIndex: 1, background: C.tarjeta, color: C.texto };
  const nombre = (nuevo || '').trim();

  return (
    <>
      {!sinMapa && (
        <div data-sin-arrastre="" style={{ position: 'relative', isolation: 'isolate', height: alto(150, nuevo == null ? 34 : 30, 340), borderRadius: 22, overflow: 'hidden', background: C.fondo, boxShadow: C.hundido }}>
          <div style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate' }}>
            <Mapa yo={yo} centro={centro} locales={nuevo == null ? locales : NADA} elegido={elegido} onElegir={elegir} onMover={setMira} onFalla={() => setSinMapa(true)} />
          </div>
          {nuevo != null && <span aria-hidden="true" className="mira"><Icono n="pin" s={40} /></span>}
          {otraZona && (
            <Boton onClick={() => buscar(mira)} style={{ ...sobreMapa, top: 8, left: '50%', transform: 'translateX(-50%)', minHeight: 44, padding: '0 16px', borderRadius: 22, font: texto(600, 14), whiteSpace: 'nowrap' }}>{tr('Buscar en esta zona')}</Boton>
          )}
          <BotonIcono n="mira" s={22} lado={44} etiqueta={tr('Volver a donde estoy')} onClick={() => setCentro({ ...yo })} style={{ ...sobreMapa, right: 8, bottom: 26 }} />
        </div>
      )}

      {falla && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginTop: 8 }}>{falla}</div>}

      {nuevo == null ? (
        <>
          <div ref={lista} role="group" aria-label={tr('Locales cercanos')} style={{ position: 'relative', height: alto(104, 20, 210), overflowY: 'auto', overscrollBehavior: 'contain', margin: '8px 0' }}>
            {estado === 'buscando' && <div role="status" style={{ font: texto(500, 15), color: C.gris, padding: '14px 4px' }}>{tr('Buscando locales…')}</div>}
            {estado === 'error' && (
              <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Nota style={{ flex: 1 }}>{tr('No pudimos traer los locales.')}</Nota>
                <Boton onClick={() => buscar(zona)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 22, background: C.fondo, font: texto(600, 15) }}>{tr('Reintentar')}</Boton>
              </div>
            )}
            {estado === 'listo' && !locales.length && <Nota style={{ padding: '10px 4px' }}>{tr('No encontramos locales por acá. Podés agregarlo vos.')}</Nota>}
            {estado !== 'buscando' && locales.map(l => (
              <button key={l.id} data-id={l.id} type="button" aria-pressed={l.id === elegido} onClick={() => setElegido(l.id)}
                style={{ width: '100%', minHeight: 50, padding: '4px 12px', borderRadius: 16, display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', color: C.texto, background: l.id === elegido ? C.acentoSuave : 'transparent' }}>
                <span style={{ color: l.id === elegido ? C.acentoTexto : C.gris }}><Icono n={l.icono} s={20} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{l.nombre}</span>
                  <span style={{ display: 'block', font: texto(400, 14, 1.3), color: C.gris }}>{[l.tipo && tr(l.tipo), l.calle].filter(Boolean).join(' · ')}</span>
                </span>
                <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{distancia(metros(yo, l))}</span>
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario onClick={() => { setNuevo(''); setFalla(''); }} style={{ flex: 'none', width: 'auto', padding: '0 16px', font: texto(600, 16, 1.2) }}>{tr('No está')}</BotonGrande>
            <BotonConDato falta={guardando ? tr('Guardando…') : !actual && tr('Elegí un local')} onClick={() => guardar(actual)} style={{ flex: 1, minWidth: 0, width: 'auto', padding: '0 12px', font: texto(600, 16, 1.2) }}>
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{actual && tr('Usar {0}', actual.nombre)}</span>
            </BotonConDato>
          </div>
          <Nota style={{ fontSize: 12, lineHeight: 1.35, marginTop: 8 }}>{tr('Para mostrar el mapa consultamos servicios externos con tu ubicación aproximada, sin tus datos.')}</Nota>
        </>
      ) : (
        <form onSubmit={e => { e.preventDefault(); if (nombre) guardar({ nombre, calle: '', ...(sinMapa ? yo : mira) }); }}>
          <Nota style={{ margin: '10px 0 6px' }}>{sinMapa ? tr('Se guarda en el lugar donde estás ahora.') : tr('Mové el mapa hasta que la marca quede sobre el local.')}</Nota>
          <Campo value={nuevo} maxLength={60} onChange={e => setNuevo(e.target.value)} etiqueta={tr('Nombre del local')} placeholder={tr('Nombre, por ejemplo Chino de Mitre')} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <BotonGrande secundario onClick={() => setNuevo(null)} style={{ flex: 'none', width: 'auto', padding: '0 20px', font: texto(600, 16, 1.2) }}>{tr('Volver')}</BotonGrande>
            <BotonConDato type="submit" onClick={undefined} falta={guardando ? tr('Guardando…') : nombre.length < 2 && tr('Poné el nombre')} style={{ flex: 1, width: 'auto', font: texto(600, 16, 1.2) }}>{tr('Agregar local')}</BotonConDato>
          </div>
        </form>
      )}
    </>
  );
}
const NADA = [];
