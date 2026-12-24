import { alto, Boton, BotonGrande, C, Campo, Contador, Hoja, InsigniaCat, texto } from '../ui.jsx';

export default function AddItemSheet({
  open, name, onName, cats, qtyLabel, onQtyUp, onQtyDown, units, onClose, onAdd,
}) {
  return (
    <Hoja open={open} titulo="Agregar insumo" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); onAdd(); }}>
        <Campo value={name} onChange={onName} placeholder="Nombre del insumo" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, marginTop: 10 }}>
          {cats.map(c => (
            <Boton key={c.name} onClick={c.onPick} aria-pressed={c.elegida} style={{
              justifyContent: 'flex-start', gap: 8, minHeight: alto(46, 6.6, 56), padding: '4px 8px', borderRadius: 18, font: texto(600, 15, 1.2), fontSize: 'clamp(13px, 4vw, 15px)',
              background: c.elegida ? C.acentoSuave : C.fondo, border: `2px solid ${c.elegida ? C.acento : 'transparent'}`,
            }}>
              <InsigniaCat nombre={c.name} color={c.color} iniciales={c.initials} />
              <span style={{ minWidth: 0, textAlign: 'left', overflowWrap: 'anywhere' }}>{c.name}</span>
            </Boton>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 0 8px' }}>
          <span style={{ font: texto(600, 17) }}>Cantidad</span>
          <Contador valor={qtyLabel} onMenos={onQtyDown} onMas={onQtyUp} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {units.map(u => (
            <Boton key={u.name} onClick={u.onPick} aria-pressed={u.elegida} etiqueta={u.nombreLargo} style={{
              flex: 1, height: 46, borderRadius: 16, font: texto(600, 16), background: u.elegida ? C.activo : C.fondo, color: u.elegida ? C.sobreActivo : C.texto,
            }}>{u.name}</Boton>
          ))}
        </div>
        <BotonGrande onClick={onAdd} style={{ marginTop: 12 }}>Agregar a la lista</BotonGrande>
      </form>
    </Hoja>
  );
}
