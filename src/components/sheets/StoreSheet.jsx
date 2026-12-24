import { bottomSheetStyle } from './sheetStyle.js';

export default function StoreSheet({
  open, storePick, storeDraft, onStoreDraft, onStoreDraftOk,
  geoIdle, geoBuscando, geoListo, onGeo, geoNombre, geoDetalle, onGeoUsar, onClose,
}) {
  return (
    <div style={bottomSheetStyle(open)}>
      <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4', textAlign: 'center' }}>
        ¿Dónde estás comprando?
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {storePick.map((p, i) => (
          <div
            key={i} onClick={p.onPick}
            style={{ padding: '10px 14px', borderRadius: 999, background: p.bg, border: `1px solid ${p.border}`, color: '#3d4653', font: '500 12px/1 Poppins,sans-serif', cursor: 'pointer' }}
          >
            {p.name}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <input
          value={storeDraft} onChange={onStoreDraft} placeholder="Escribir otro comercio"
          style={{ flex: 1, border: '1px solid rgba(0,0,0,.09)', borderRadius: 999, padding: '12px 15px', font: '400 12.5px/1 Poppins,sans-serif', color: '#3d4653', background: '#faf7f4', outline: 'none' }}
        />
        <div
          onClick={onStoreDraftOk}
          style={{ padding: '12px 18px', borderRadius: 999, background: '#3d4653', color: '#fff', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        >
          Usar
        </div>
      </div>
      <div style={{ marginTop: 14, background: '#faf7f4', borderRadius: 16, padding: '14px 16px' }}>
        {geoIdle && (
          <div onClick={onGeo} style={{ display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' }}>
            <div style={{ width: 32, height: 32, borderRadius: 999, background: 'rgba(74,144,226,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <div style={{ width: 10, height: 10, borderRadius: 999, background: '#4a90e2' }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ font: '500 12.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>Detectar por ubicación</div>
              <div style={{ font: '400 10.5px/1.4 Poppins,sans-serif', color: '#a2a9b4' }}>Trae el comercio más cercano</div>
            </div>
          </div>
        )}
        {geoBuscando && (
          <div style={{ font: '500 12.5px/1.4 Poppins,sans-serif', color: '#4a90e2' }}>Buscando comercios cerca…</div>
        )}
        {geoListo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{ flex: 1 }}>
              <div style={{ font: '500 12.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{geoNombre}</div>
              <div style={{ font: '400 10.5px/1.4 Poppins,sans-serif', color: '#a2a9b4' }}>{geoDetalle}</div>
            </div>
            <div
              onClick={onGeoUsar}
              style={{ padding: '10px 14px', borderRadius: 999, background: '#4a90e2', color: '#fff', font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', cursor: 'pointer' }}
            >
              Usar
            </div>
          </div>
        )}
      </div>
      <div
        onClick={onClose}
        style={{ marginTop: 14, background: '#f6f1ec', borderRadius: 999, padding: 13, textAlign: 'center', color: '#a2a9b4', font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
      >
        Cancelar
      </div>
    </div>
  );
}
