import { bottomSheetStyle } from './sheetStyle.js';

export default function AddItemSheet({
  open, name, onName, cats, qtyLabel, onQtyUp, onQtyDown, units, onClose, onAdd,
}) {
  return (
    <div style={bottomSheetStyle(open)}>
      <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4', textAlign: 'center' }}>
        Agregar insumo
      </div>
      <input
        value={name} onChange={onName} placeholder="Nombre del insumo"
        style={{
          width: '100%', boxSizing: 'border-box', border: '1px solid rgba(0,0,0,.09)', borderRadius: 999, padding: '13px 16px',
          font: '400 13.5px/1 Poppins,sans-serif', color: '#3d4653', background: '#faf7f4', outline: 'none', marginTop: 14,
        }}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 14 }}>
        {cats.map((c, i) => (
          <div
            key={i} onClick={c.onPick}
            style={{ borderRadius: 16, padding: '13px 10px', background: c.cardBg, display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', border: `1px solid ${c.border}` }}
          >
            <div style={{
              width: 30, height: 30, borderRadius: 10, background: c.color, display: 'flex', alignItems: 'center',
              justifyContent: 'center', font: '600 10.5px/1 Poppins,sans-serif', color: '#fff', flex: 'none',
            }}>{c.initials}</div>
            <div style={{ font: '500 11.5px/1.2 Poppins,sans-serif', color: c.textColor }}>{c.name}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
        <div style={{ font: '400 12px/1 Poppins,sans-serif', color: '#a2a9b4' }}>Cantidad</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f6f1ec', borderRadius: 999, padding: '6px 12px' }}>
          <div onClick={onQtyDown} style={{ font: '500 16px/1 Poppins,sans-serif', color: '#a2a9b4', cursor: 'pointer', width: 13, textAlign: 'center' }}>−</div>
          <div style={{ font: "500 13px/1 'IBM Plex Mono',monospace", color: '#3d4653', minWidth: 44, textAlign: 'center' }}>{qtyLabel}</div>
          <div onClick={onQtyUp} style={{ font: '500 16px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer', width: 13, textAlign: 'center' }}>+</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        {units.map((u, i) => (
          <div
            key={i} onClick={u.onPick}
            style={{ flex: 1, textAlign: 'center', padding: '10px 0', borderRadius: 12, background: u.bg, color: u.color, font: "500 12px/1 'IBM Plex Mono',monospace", cursor: 'pointer' }}
          >
            {u.name}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 9, marginTop: 16 }}>
        <div
          onClick={onClose}
          style={{ width: 52, borderRadius: 999, background: '#f6f1ec', padding: '14px 0', textAlign: 'center', color: '#a2a9b4', font: '600 14px/1 Poppins,sans-serif', cursor: 'pointer' }}
        >
          ×
        </div>
        <div
          onClick={onAdd}
          style={{ flex: 1, background: '#f97a5a', borderRadius: 999, padding: 14, textAlign: 'center', color: '#fff', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Agregar a la lista
        </div>
      </div>
    </div>
  );
}
