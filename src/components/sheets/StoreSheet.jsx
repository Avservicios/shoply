import { Boton, C, Campo, Hoja, Icono, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

const usar = { minHeight: 46, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), flex: 'none', cursor: 'pointer', boxShadow: C.relieve };
const recuadro = { width: '100%', minHeight: 72, marginTop: 14, padding: '10px 14px', borderRadius: 20, background: C.fondo, boxShadow: C.hundido, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' };

export default function StoreSheet({
  open, storePick, storeDraft, onStoreDraft, onStoreDraftOk,
  onMapa, onClose,
}) {
  return (
    <Hoja open={open} titulo={tr('¿Dónde estás comprando?')} onClose={onClose}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {storePick.map(p => (
          <Boton key={p.name} onClick={p.onPick} aria-pressed={p.elegido}
            style={{ minHeight: 50, padding: '6px 20px', borderRadius: 25, font: texto(600, 17), background: p.elegido ? C.activo : C.fondo, color: p.elegido ? C.sobreActivo : C.texto }}>
            {p.name}
          </Boton>
        ))}
      </div>
      <form onSubmit={e => { e.preventDefault(); onStoreDraftOk(); }} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Campo value={storeDraft} onChange={onStoreDraft} placeholder={tr('Otro comercio')} style={{ flex: 1 }} />
        <button type="submit" style={usar}>{tr('Usar')}</button>
      </form>
      <button type="button" onClick={onMapa} style={{ ...recuadro, color: C.texto, cursor: 'pointer' }}>
        <span style={{ color: C.acentoTexto }}><Icono n="pin" s={28} /></span>
        <span>
          <span style={{ display: 'block', font: texto(600, 16) }}>{tr('Detectar por ubicación')}</span>
          <span style={{ display: 'block', font: texto(400, 14, 1.4), color: C.gris }}>{tr('Elegí en el mapa entre los locales cercanos')}</span>
        </span>
      </button>
    </Hoja>
  );
}
