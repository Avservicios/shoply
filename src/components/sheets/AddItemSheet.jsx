import { useLayoutEffect, useRef } from 'react';
import MejoresPrecios from './MejoresPrecios.jsx';
import { alto, Boton, BotonConDato, BotonIcono, C, Contador, Hoja, Icono, InsigniaCat, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

const SEPARA = alto(8, 1.4, 12);
const recuadro = { border: `1px solid ${C.borde}`, borderRadius: 18, background: C.campo, boxShadow: C.hundido, display: 'flex', alignItems: 'center', padding: '0 2px 0 14px', minHeight: 50 };
const JUSTO = 'clamp(13px, 3.9vw, 15px)'; // que el código y sus dos acciones entren en un renglón
const accion = { height: 44, minWidth: 44, padding: '0 clamp(2px, calc(5vw - 14px), 8px)', borderRadius: 14, flex: 'none', font: texto(600, 15), fontSize: JUSTO };

// Crece hasta mostrar el nombre entero: los de los catálogos son largos.
function Nombre({ value, onChange, onEnter, placeholder }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const ajustar = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
    ajustar();
    window.addEventListener('resize', ajustar);
    return () => window.removeEventListener('resize', ajustar);
  }, [value]);
  return (
    <textarea ref={ref} rows={1} value={value} onChange={onChange} placeholder={placeholder} aria-label={tr('Nombre del insumo')} enterKeyHint="done"
      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter(); } }}
      style={{ flex: 1, minWidth: 0, display: 'block', resize: 'none', overflow: 'hidden', border: 0, margin: 0, padding: '12px 0', background: 'transparent', color: C.texto, font: texto(400, 17, 1.3), outline: 'none' }} />
  );
}

// El margen de abajo de la ventana, que el botón fijo también tapa.
const ABAJO = `calc(env(safe-area-inset-bottom, 0px) + ${alto(10, 2, 18)})`;

export default function AddItemSheet({
  open, name, onName, estado, fuente, comunidad, onEtiqueta, onBuscar, codigo, oferta, onCodigo, onEscanear, cats, qtyLabel, onQtyUp, onQtyDown, units, onClose, onAdd,
}) {
  const falta = !name.trim();
  const buscando = estado === 'buscando';
  const nota = estado === 'nuevo' ? tr('No lo encontramos. Escribí el nombre o leé la etiqueta.')
    : estado === 'hallado' && fuente ? tr('Encontrado en {0}. Si hace falta, corregilo.', fuente) : '';
  const propuesto = !codigo && oferta && oferta.codigo;
  return (
    <Hoja open={open} titulo={tr('Agregar insumo')} onClose={onClose}>
      {/* no es un form: los precios de abajo traen el suyo y no pueden ir uno dentro de otro */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: SEPARA }}>
        <div>
        <div className="campo-nombre" style={recuadro}>
          <Nombre value={name} onChange={onName} onEnter={onAdd} placeholder={buscando ? tr('Buscando el producto…') : tr('Nombre del insumo')} />
          <BotonIcono n="lupa" s={22} lado={44} onClick={onBuscar} disabled={falta} etiqueta={tr('Buscar nombre')} style={{ color: falta ? C.gris : C.texto }} />
          <BotonIcono n="camara" s={24} lado={44} onClick={onEtiqueta} etiqueta={tr('Leer etiqueta')} style={{ color: C.acentoTexto }} />
        </div>
        {nota && <div role="status" style={{ font: texto(400, 14, 1.35), color: C.gris, padding: '4px 14px 0' }}>{nota}</div>}
        </div>

        <div role="status" style={{ ...recuadro, gap: 4, paddingRight: 'clamp(2px, calc(5vw - 14px), 6px)' }}>
          <span style={{ color: codigo ? C.acentoTexto : C.gris, marginRight: 4 }}><Icono n={codigo ? 'ok' : 'codigo'} s={20} /></span>
          <span style={{ flex: 1, minWidth: 0, font: texto(400, codigo || propuesto ? 12 : 15, 1.25), color: C.gris }}>
            {codigo ? tr('Agregado') : propuesto ? tr('Encontrado') : tr('Código de barras')}
            {(codigo || propuesto) && <span style={{ display: 'block', font: texto(600, 15, 1.25), fontSize: JUSTO, color: C.texto }}>{codigo || propuesto}</span>}
          </span>
          <Boton onClick={onEscanear} etiqueta={codigo ? tr('Cambiar el código: escanear otro') : tr('Escanear el código del envase')} style={{ ...accion, color: propuesto ? C.texto : C.acentoTexto }}>{codigo ? tr('Cambiar') : tr('Escanear')}</Boton>
          {propuesto && <Boton onClick={() => onCodigo(propuesto)} etiqueta={tr('Agregar el código')} style={{ ...accion, color: C.acentoTexto }}>{tr('Agregar')}</Boton>}
          {codigo && <Boton onClick={() => onCodigo('')} etiqueta={tr('Quitar el código')} style={accion}>{tr('Quitar')}</Boton>}
        </div>

        {codigo && comunidad && <MejoresPrecios {...comunidad} />}

        <div role="group" aria-label={tr('Categoría')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))', gap: 4 }}>
          {cats.map(c => (
            <Boton key={c.name} onClick={c.onPick} aria-pressed={c.elegida} style={{
              flexDirection: 'column', justifyContent: 'flex-start', gap: 4, minHeight: 60, padding: '6px 0', borderRadius: 16,
              background: c.elegida ? C.acentoSuave : 'transparent', boxShadow: c.elegida ? `inset 0 0 0 2px ${C.acento}` : 'none',
            }}>
              <InsigniaCat nombre={c.name} color={c.color} iniciales={c.initials} lado={30} />
              <span style={{ width: '100%', font: texto(c.elegida ? 600 : 500, 12, 1.2), textAlign: 'center', overflowWrap: 'anywhere' }}>{c.name}</span>
            </Boton>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div role="group" aria-label={tr('Cantidad')} style={{ flex: '1 0 auto' }}><Contador valor={qtyLabel} onMenos={onQtyDown} onMas={onQtyUp} /></div>
          <div role="group" aria-label={tr('Unidad')} style={{ flex: '1 0 140px', display: 'flex', padding: 3, borderRadius: 26, background: C.fondo, boxShadow: C.hundido }}>
            {units.map(u => (
              <Boton key={u.name} onClick={u.onPick} aria-pressed={u.elegida} etiqueta={u.nombreLargo} style={{
                flex: 1, minWidth: 44, height: 46, borderRadius: 23, font: texto(600, 16), background: u.elegida ? C.activo : 'transparent', color: u.elegida ? C.sobreActivo : C.texto,
              }}>{u.name}</Boton>
            ))}
          </div>
        </div>

        {/* si no entra todo, el botón queda a la vista y lo demás se desliza por debajo */}
        <div style={{ position: 'sticky', bottom: `calc(-1 * ${ABAJO})`, zIndex: 1, background: C.tarjeta, paddingTop: 6, marginTop: -6, paddingBottom: ABAJO, marginBottom: `calc(-1 * ${ABAJO})` }}>
          <BotonConDato falta={falta && (buscando ? tr('Buscando…') : tr('Poné el nombre'))} onClick={onAdd}>{tr('Agregar a la lista')}</BotonConDato>
        </div>
      </div>
    </Hoja>
  );
}
