import { Boton, BotonConDato, C, Campo, Contador, GrillaCats, Hoja, texto } from '../ui.jsx';

export default function AddItemSheet({
  open, name, onName, cats, qtyLabel, onQtyUp, onQtyDown, units, onClose, onAdd,
}) {
  return (
    <Hoja open={open} titulo="Agregar insumo" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); onAdd(); }}>
        <Campo value={name} onChange={onName} placeholder="Nombre del insumo" />
        <GrillaCats cats={cats} />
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
        <BotonConDato falta={!name.trim() && 'Poné el nombre'} onClick={onAdd} style={{ marginTop: 12 }}>Agregar a la lista</BotonConDato>
      </form>
    </Hoja>
  );
}
