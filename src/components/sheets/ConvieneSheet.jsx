import { BotonGrande, C, Hoja, Nota, texto } from '../ui.jsx';

// Cuánto saldría en cada comercio cercano lo que falta comprar de la lista.
export default function ConvieneSheet({ open, estado, filas, ahorro, notas, onReintentar, onClose }) {
  return (
    <Hoja open={open} titulo="¿Dónde conviene comprar?" onClose={onClose}>
      {estado === 'buscando' && <div role="status" style={{ font: texto(500, 16, 1.4), padding: '10px 0 16px' }}>Comparando tu lista cerca de vos…</div>}
      {(estado === 'error' || estado === 'sinUbicacion') && (
        <>
          <Nota style={{ marginBottom: 12 }}>
            {estado === 'error' ? 'No pudimos comparar los precios. Revisá la conexión y probá de nuevo.' : 'Necesitamos tu ubicación para buscar comercios cerca. Se usa solo para esta búsqueda y no se guarda.'}
          </Nota>
          <BotonGrande onClick={onReintentar}>{estado === 'error' ? 'Reintentar' : 'Usar mi ubicación'}</BotonGrande>
        </>
      )}
      {estado === 'listo' && !filas.length && (
        <Nota style={{ paddingBottom: 8 }}>
          Todavía no hay precios suficientes cerca para comparar tu lista. Se suman cuando vos u otras casas cargan precios escaneando los productos.
        </Nota>
      )}
      {estado === 'listo' && filas.length > 0 && (
        <>
          {ahorro && <div style={{ font: texto(600, 16, 1.4), marginBottom: 8 }}>{ahorro}</div>}
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderRadius: 20, background: C.fondo, boxShadow: C.hundido, overflow: 'hidden' }}>
            {filas.map((f, i) => (
              <li key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 54, padding: '6px 14px', borderTop: i ? `1px solid ${C.linea}` : 'none', background: f.mejor ? C.acentoSuave : 'transparent' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{f.nombre}</div>
                  <div style={{ font: texto(400, 14, 1.3), color: f.mejor ? C.texto : C.gris }}>{f.detalle}</div>
                </div>
                <span style={{ font: texto(700, f.mejor ? 21 : 17, 1.2), flex: 'none' }}>{f.total}</span>
              </li>
            ))}
          </ol>
          {notas.map(n => <Nota key={n} style={{ fontSize: 14, lineHeight: 1.4, marginTop: 6 }}>{n}</Nota>)}
        </>
      )}
    </Hoja>
  );
}
