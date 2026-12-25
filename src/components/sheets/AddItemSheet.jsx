import { AyudaNombre, Boton, BotonConDato, C, Campo, Contador, GrillaCats, Hoja, Icono, texto } from '../ui.jsx';

const chico = { minHeight: 44, padding: '0 12px', borderRadius: 16, flex: 'none', background: C.fondo, font: texto(600, 15) };

export default function AddItemSheet({
  open, name, onName, onEtiqueta, onBuscar, codigo, oferta, onCodigo, onEscanear, cats, qtyLabel, onQtyUp, onQtyDown, units, onClose, onAdd,
}) {
  return (
    <Hoja open={open} titulo="Agregar insumo" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); onAdd(); }}>
        <Campo value={name} onChange={onName} placeholder="Nombre del insumo" />
        <AyudaNombre onEtiqueta={onEtiqueta} onNombre={onBuscar} falta={!name.trim()} />
        {(codigo || oferta) && (
          <div className="aparece" role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, padding: '4px 6px 4px 12px', borderRadius: 18, border: `1px solid ${C.borde}` }}>
            <Icono n={codigo ? 'ok' : 'codigo'} s={22} />
            <div style={{ flex: 1, minWidth: 0, font: texto(600, 15, 1.25) }}>
              {codigo ? 'Código agregado' : '¿Agregar el código?'}
              {(codigo || oferta.codigo) && <div style={{ font: texto(400, 14, 1.3), color: C.gris }}>{codigo || oferta.codigo}</div>}
            </div>
            {codigo ? <Boton onClick={() => onCodigo('')} style={chico}>Quitar</Boton> : (
              <>
                <Boton onClick={onEscanear} etiqueta="Escanear el código del envase" style={chico}>Escanear</Boton>
                {oferta.codigo && <Boton onClick={() => onCodigo(oferta.codigo)} etiqueta="Agregar el código" style={{ ...chico, background: C.acento, color: C.sobreAcento }}>Agregar</Boton>}
              </>
            )}
          </div>
        )}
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
