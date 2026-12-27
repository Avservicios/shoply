import { useEffect, useState } from 'react';
import { Boton, BotonGrande, C, Chip, Hoja, Icono, Nota, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

function Producto({ p }) {
  return (
    <li style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '5px 0' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ font: texto(500, 15, 1.3), overflowWrap: 'anywhere' }}>{p.nombre}</div>
        <div style={{ font: texto(400, 13, 1.3), color: C.gris }}>{p.nota}</div>
      </div>
      {p.total && <span style={{ font: texto(600, 15, 1.3), flex: 'none' }}>{p.total}</span>}
    </li>
  );
}

function Lugar({ f, primero, abierto, onAbrir, eligiendo, onComprar }) {
  return (
    <li style={{ borderTop: primero ? 'none' : `1px solid ${C.linea}` }}>
      <Boton onClick={onAbrir} aria-expanded={abierto} style={{ width: '100%', minHeight: 58, gap: 10, padding: '6px 10px 6px 14px', textAlign: 'left', background: f.mejor ? C.acentoSuave : 'transparent', boxShadow: 'none' }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{f.nombre}</span>
          <span style={{ display: 'block', font: texto(400, 14, 1.3), color: f.mejor ? C.texto : C.gris }}>{f.detalle}</span>
        </span>
        <span style={{ font: texto(700, f.mejor ? 21 : 17, 1.2), flex: 'none' }}>{f.total}</span>
        <span style={{ flex: 'none', transform: abierto ? 'rotate(180deg)' : 'none' }}><Icono n="abajo" s={20} /></span>
      </Boton>
      {abierto && (
        <div style={{ padding: '6px 14px 14px', background: C.tarjeta }}>
          {f.calle && <div style={{ font: texto(400, 14, 1.35), color: C.gris, padding: '2px 0 4px' }}>{f.calle}</div>}
          <ul style={{ listStyle: 'none', margin: '0 0 10px', padding: 0 }}>{f.productos.map(p => <Producto key={p.id} p={p} />)}</ul>
          <BotonGrande onClick={onComprar} disabled={eligiendo}>{eligiendo ? tr('Un momento…') : tr('Comprar acá')}</BotonGrande>
        </div>
      )}
    </li>
  );
}

// Cuánto saldría en cada comercio cercano lo que falta comprar de la lista.
export default function ConvieneSheet({ open, estado, radios, filas, ahorro, dividir, notas, vacio, errorElegir, eligiendo, onReintentar, onClose }) {
  const [abierto, setAbierto] = useState(null);
  const [verDos, setVerDos] = useState(false);
  useEffect(() => { if (open) { setAbierto(null); setVerDos(false); } }, [open]);
  return (
    <Hoja open={open} titulo={tr('¿Dónde conviene comprar?')} onClose={onClose}>
      {estado === 'buscando' && <div role="status" style={{ font: texto(500, 16, 1.4), padding: '10px 0 16px' }}>{tr('Comparando tu lista cerca de vos…')}</div>}
      {(estado === 'error' || estado === 'sinUbicacion') && (
        <>
          <Nota style={{ marginBottom: 12 }}>
            {estado === 'error' ? tr('No pudimos comparar los precios. Revisá la conexión y probá de nuevo.') : tr('Necesitamos tu ubicación para buscar comercios cerca. Se usa solo para esta búsqueda y no se guarda.')}
          </Nota>
          <BotonGrande onClick={onReintentar}>{estado === 'error' ? tr('Reintentar') : tr('Usar mi ubicación')}</BotonGrande>
        </>
      )}
      {estado === 'listo' && (
        <>
          <div role="group" aria-label={tr('Distancia máxima')} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
            <span style={{ font: texto(500, 15, 1.2), color: C.gris, marginRight: 2 }}>{tr('Hasta')}</span>
            {radios.map(r => (
              <Chip key={r.km} activo={r.elegido} aria-pressed={r.elegido} onClick={() => { setAbierto(null); setVerDos(false); r.onElegir(); }}
                style={{ flex: 1, padding: '4px 2px', whiteSpace: 'nowrap', ...(r.elegido ? {} : { background: C.fondo }) }}>{tr('{0} km', r.km)}</Chip>
            ))}
          </div>
          {!filas.length && <Nota style={{ paddingBottom: 8 }}>{vacio}</Nota>}
          {ahorro && <div style={{ font: texto(600, 16, 1.4), marginBottom: 8 }}>{ahorro}</div>}
          {errorElegir && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginBottom: 8 }}>{errorElegir}</div>}
          {filas.length > 0 && (
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderRadius: 20, background: C.fondo, boxShadow: C.hundido, overflow: 'hidden' }}>
              {filas.map((f, i) => (
                <Lugar key={f.id} f={f} primero={!i} abierto={abierto === f.id} onAbrir={() => setAbierto(abierto === f.id ? null : f.id)}
                  eligiendo={eligiendo} onComprar={f.onComprar} />
              ))}
            </ol>
          )}
          {dividir && (
            <div style={{ marginTop: 12, borderRadius: 20, border: `1px solid ${C.borde}`, overflow: 'hidden' }}>
              <Boton onClick={() => setVerDos(!verDos)} aria-expanded={verDos} style={{ width: '100%', minHeight: 58, gap: 10, padding: '8px 10px 8px 14px', textAlign: 'left' }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', font: texto(600, 16, 1.25) }}>{dividir.titulo}</span>
                  <span style={{ display: 'block', font: texto(400, 14, 1.3), color: C.gris }}>{dividir.detalle}</span>
                </span>
                <span style={{ flex: 'none', transform: verDos ? 'rotate(180deg)' : 'none' }}><Icono n="abajo" s={20} /></span>
              </Boton>
              {verDos && (
                <div style={{ padding: '0 14px 12px' }}>
                  {dividir.partes.map(p => (
                    <div key={p.id} style={{ marginTop: 8 }}>
                      <div style={{ font: texto(700, 15, 1.3) }}>{p.titulo}</div>
                      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{p.productos.map(x => <Producto key={x.id} p={x} />)}</ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {notas.map(n => <Nota key={n} style={{ fontSize: 14, lineHeight: 1.4, marginTop: 8 }}>{n}</Nota>)}
        </>
      )}
    </Hoja>
  );
}
