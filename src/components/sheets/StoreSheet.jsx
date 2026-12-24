import { Boton, C, Campo, Hoja, Icono, Nota, texto } from '../ui.jsx';

const usar = { minHeight: 46, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), flex: 'none', cursor: 'pointer', boxShadow: C.relieve };
const recuadro = { width: '100%', minHeight: 72, marginTop: 14, padding: '10px 14px', borderRadius: 20, background: C.fondo, boxShadow: C.hundido, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' };

export default function StoreSheet({
  open, storePick, storeDraft, onStoreDraft, onStoreDraftOk,
  geoIdle, geoBuscando, geoListo, onGeo, geoNombre, geoDetalle, onGeoUsar, onClose,
}) {
  return (
    <Hoja open={open} titulo="¿Dónde estás comprando?" onClose={onClose}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {storePick.map(p => (
          <Boton key={p.name} onClick={p.onPick} aria-pressed={p.elegido}
            style={{ minHeight: 50, padding: '6px 20px', borderRadius: 25, font: texto(600, 17), background: p.elegido ? C.activo : C.fondo, color: p.elegido ? C.sobreActivo : C.texto }}>
            {p.name}
          </Boton>
        ))}
      </div>
      <form onSubmit={e => { e.preventDefault(); onStoreDraftOk(); }} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Campo value={storeDraft} onChange={onStoreDraft} placeholder="Otro comercio" style={{ flex: 1 }} />
        <button type="submit" style={usar}>Usar</button>
      </form>
      {geoIdle && (
        <button type="button" onClick={onGeo} style={{ ...recuadro, color: C.texto, cursor: 'pointer' }}>
          <span style={{ color: C.acentoTexto }}><Icono n="pin" s={28} /></span>
          <span>
            <span style={{ display: 'block', font: texto(600, 16) }}>Detectar por ubicación</span>
            <span style={{ display: 'block', font: texto(400, 14, 1.4), color: C.gris }}>Trae el comercio más cercano</span>
          </span>
        </button>
      )}
      {geoBuscando && <div role="status" style={{ ...recuadro, font: texto(500, 16) }}>Buscando comercios cerca…</div>}
      {geoListo && (
        <div style={recuadro}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: texto(600, 16) }}>{geoNombre}</div>
            <Nota style={{ fontSize: 14 }}>{geoDetalle}</Nota>
          </div>
          {onGeoUsar && <Boton onClick={onGeoUsar} style={usar}>Usar</Boton>}
        </div>
      )}
    </Hoja>
  );
}
