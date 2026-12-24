import { bottomSheetStyle } from './sheetStyle.js';

export default function PriceSheet({
  open, itemName, itemHint, draftLabel, draftNota, montosRapidos, keys, onClose, onOk,
}) {
  return (
    <div style={bottomSheetStyle(open, { padding: '20px 22px calc(env(safe-area-inset-bottom, 0px) + 20px)' })}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ font: '600 15px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{itemName}</div>
        <div style={{ font: '400 11px/1.4 Poppins,sans-serif', color: '#a2a9b4', marginTop: 3 }}>{itemHint}</div>
        <div style={{ font: '700 32px/1.2 Poppins,sans-serif', color: '#f97a5a', marginTop: 10 }}>{draftLabel}</div>
        <div style={{ font: '400 11px/1.4 Poppins,sans-serif', color: '#a2a9b4', marginTop: 4 }}>{draftNota}</div>
      </div>
      <div style={{ display: 'flex', gap: 7, marginTop: 14 }}>
        {montosRapidos.map((m, i) => (
          <div
            key={i} onClick={m.onTap}
            style={{ flex: 1, textAlign: 'center', padding: '10px 0', borderRadius: 12, background: '#f6f1ec', color: '#3d4653', font: "500 11.5px/1 'IBM Plex Mono',monospace", cursor: 'pointer' }}
          >
            {m.label}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 10 }}>
        {keys.map((k, i) => (
          <div
            key={i} onClick={k.onTap}
            style={{ padding: '13px 0', textAlign: 'center', borderRadius: 14, background: k.bg, color: k.color, font: "600 17px/1 'IBM Plex Mono',monospace", cursor: 'pointer', userSelect: 'none' }}
          >
            {k.label}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 9, marginTop: 12 }}>
        <div
          onClick={onClose}
          style={{ width: 52, borderRadius: 999, background: '#f6f1ec', padding: '14px 0', textAlign: 'center', color: '#a2a9b4', font: '600 14px/1 Poppins,sans-serif', cursor: 'pointer' }}
        >
          ×
        </div>
        <div
          onClick={onOk}
          style={{ flex: 1, background: '#f97a5a', borderRadius: 999, padding: 14, textAlign: 'center', color: '#fff', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Guardar y tildar
        </div>
      </div>
    </div>
  );
}
