import { Barra, Boton, C, Contador, Hoja, Nota, texto } from '../ui.jsx';

export default function CompareSheet({ open, name, barcode, qtyLabel, onQtyUp, onQtyDown, rows, nota, onClose, onEliminar }) {
  return (
    <Hoja open={open} titulo={name} onClose={onClose}>
      {barcode && <Nota style={{ marginTop: -12 }}>{barcode}</Nota>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0 20px' }}>
        <span style={{ font: texto(600, 17) }}>Cantidad</span>
        <Contador valor={qtyLabel} onMenos={onQtyDown} onMas={onQtyUp} />
      </div>
      <h3 style={{ margin: '0 0 12px', font: texto(600, 17) }}>Precios por comercio</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {rows.map(r => (
          <div key={r.store}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, font: texto(r.barato ? 600 : 400, 16), marginBottom: 6 }}>
              <span>{r.store}</span><span>{r.price}</span>
            </div>
            <Barra pct={r.pct} color={r.barato ? C.acento : C.borde} />
          </div>
        ))}
      </div>
      <Nota style={{ marginTop: rows.length ? 16 : 0 }}>{nota}</Nota>
      {onEliminar && (
        <Boton onClick={onEliminar} style={{ width: '100%', minHeight: 52, marginTop: 14, borderRadius: 26, border: `1.5px solid ${C.borde}`, font: texto(600, 16), color: C.error }}>
          Quitar de la lista
        </Boton>
      )}
    </Hoja>
  );
}
