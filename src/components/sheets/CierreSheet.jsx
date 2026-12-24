import { BotonGrande, C, Hoja, Icono, Nota, alto, texto } from '../ui.jsx';

// Lo que se ve al cerrar una compra: cuánto fue, cómo quedó el presupuesto y qué falta.
export default function CierreSheet({ open, datos, onSeguir, onGasto, onClose }) {
  const d = datos || {};
  const faltan = d.faltan || [];
  const fila = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: `1px solid ${C.linea}`, font: texto(400, 16) };
  return (
    <Hoja open={open} titulo="Compra cerrada" onClose={onClose}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingBottom: alto(10, 2, 16) }}>
        <span aria-hidden="true" className={open ? 'sello' : undefined} style={{ width: 60, height: 60, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.acento, color: C.sobreAcento, boxShadow: C.relieve }}>
          <Icono n="ok" s={36} w={3} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ font: texto(700, 32, 1.15), letterSpacing: '-0.5px' }}>{d.total}</div>
          <Nota style={{ overflowWrap: 'anywhere', lineHeight: 1.35 }}>{d.cuantos} en {d.comercio}</Nota>
        </div>
      </div>
      <div style={fila}>
        <span style={{ color: C.gris }}>{d.excedido ? 'Te pasaste del presupuesto' : 'Te quedaron'}</span>
        <span style={{ font: texto(600, 16), flex: 'none', color: d.excedido ? C.error : C.texto }}>{d.diferencia}</span>
      </div>
      <div style={{ ...fila, display: 'block' }}>
        {faltan.length === 0 ? 'No falta nada de la lista.' : (
          <>
            <span style={{ fontWeight: 600 }}>{faltan.length === 1 ? 'Falta 1 producto' : 'Faltan ' + faltan.length + ' productos'}</span>
            <Nota style={{ overflowWrap: 'anywhere', lineHeight: 1.4 }}>
              {faltan.slice(0, 4).join(', ')}{faltan.length > 4 ? ' y ' + (faltan.length - 4) + ' más' : ''}
              {d.proximo ? '. Dejamos elegido ' + d.proximo + ' para seguir.' : ''}
            </Nota>
          </>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <BotonGrande secundario onClick={onGasto} style={{ flex: 'none', width: 'auto', padding: '0 16px', font: texto(600, 16, 1.2) }}>Ver gasto</BotonGrande>
        <BotonGrande onClick={onSeguir} style={{ flex: 1, width: 'auto', padding: '0 6px', font: texto(600, 16, 1.2) }}>{faltan.length ? 'Seguir comprando' : 'Listo'}</BotonGrande>
      </div>
    </Hoja>
  );
}
