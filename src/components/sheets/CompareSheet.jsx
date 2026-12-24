import { bottomSheetStyle } from './sheetStyle.js';

export default function CompareSheet({ open, name, barcode, rows, nota, onClose, onEliminar }) {
  return (
    <div style={bottomSheetStyle(open)}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4' }}>Comparar precios</div>
        <div style={{ font: '600 19px/1.3 Poppins,sans-serif', color: '#3d4653', marginTop: 8 }}>{name}</div>
        <div style={{ font: "400 10.5px/1.4 'IBM Plex Mono',monospace", color: '#a2a9b4', marginTop: 4 }}>{barcode}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{ font: '500 12px/1.2 Poppins,sans-serif', color: '#3d4653', width: 66 }}>{r.store}</div>
            <div style={{ flex: 1, height: 24, borderRadius: 8, background: '#f6f1ec', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
              <div style={{ height: '100%', borderRadius: 8, background: r.fill, width: r.pct }} />
            </div>
            <div style={{ font: "600 12px/1 'IBM Plex Mono',monospace", color: '#3d4653', width: 64, textAlign: 'right' }}>{r.price}</div>
          </div>
        ))}
      </div>
      <div style={{ font: '400 11.5px/1.5 Poppins,sans-serif', color: '#f97a5a', marginTop: 16, textAlign: 'center' }}>{nota}</div>
      <div
        onClick={onClose}
        style={{ marginTop: 16, background: '#f6f1ec', borderRadius: 999, padding: 14, textAlign: 'center', color: '#3d4653', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
      >
        Cerrar
      </div>
      {onEliminar && (
        <div
          onClick={onEliminar}
          style={{ marginTop: 14, textAlign: 'center', font: '500 11.5px/1.4 Poppins,sans-serif', color: '#c0554a', cursor: 'pointer' }}
        >
          Quitar de la lista
        </div>
      )}
    </div>
  );
}
