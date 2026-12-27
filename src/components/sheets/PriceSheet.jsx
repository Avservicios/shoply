import { Boton, BotonConDato, C, Hoja, Icono, Nota, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

export default function PriceSheet({
  open, sinPrecio, itemName, itemHint, draftLabel, draftNota, montosRapidos, keys, onClose, onOk,
}) {
  return (
    <Hoja open={open} titulo={itemName} onClose={onClose}>
      <Nota style={{ marginTop: -12 }}>{itemHint}</Nota>
      <div style={{ textAlign: 'center', margin: '0 0 8px' }}>
        <div aria-live="polite" style={{ font: texto(700, 38, 1.2), letterSpacing: '-1px' }}>{draftLabel}</div>
        <Nota>{draftNota}</Nota>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {montosRapidos.map(m => (
          <Boton key={m.label} onClick={m.onTap} style={{ flex: 1, height: 46, borderRadius: 23, border: `1.5px solid ${C.borde}`, font: texto(600, 15) }}>{m.label}</Boton>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, margin: '8px 0 10px' }}>
        {keys.map(k => (
          <Boton key={k.label} onClick={k.onTap} etiqueta={k.label === '←' ? tr('Borrar') : undefined}
            style={{ height: 'clamp(44px, 6.9dvh, 56px)', borderRadius: 18, background: k.label === '←' ? C.acentoSuave : C.fondo, color: k.label === '←' ? C.acentoTexto : C.texto, font: texto(600, 24, 1), userSelect: 'none', touchAction: 'manipulation' }}>
            {k.label === '←' ? <Icono n="borrar" s={28} /> : k.label}
          </Boton>
        ))}
      </div>
      <BotonConDato falta={sinPrecio && tr('Poné el precio')} onClick={onOk}>{tr('Guardar precio')}</BotonConDato>
    </Hoja>
  );
}
