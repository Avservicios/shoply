import { useEffect, useState } from 'react';
import { ini } from '../../lib/format.js';
import { Barra, Boton, BotonConDato, C, Campo, Contador, GrillaCats, Hoja, Nota, texto } from '../ui.jsx';
import { tr } from '../../lib/idioma.js';

function Editor({ name, cat, cats, onGuardar }) {
  const [nombre, setNombre] = useState(name);
  const [elegida, setElegida] = useState(cat);
  const listo = nombre.trim();
  const guardar = () => { if (listo) onGuardar(listo, elegida); };
  return (
    <form onSubmit={e => { e.preventDefault(); guardar(); }}>
      <Campo value={nombre} onChange={e => setNombre(e.target.value)} etiqueta={tr('Nombre')} placeholder={tr('Nombre')} />
      <GrillaCats cats={cats.map(c => ({ name: c.name, color: c.color, initials: ini(c.name), elegida: c.id === elegida, onPick: () => setElegida(c.id) }))} />
      <BotonConDato falta={!listo && tr('Poné el nombre')} onClick={guardar} style={{ marginTop: 12 }}>{tr('Guardar')}</BotonConDato>
    </form>
  );
}


export default function CompareSheet({ open, id, cat, cats, onEditar, name, barcode, qtyLabel, onQtyUp, onQtyDown, rows, nota, onClose, onEliminar }) {
  const [editando, setEditando] = useState(false);
  useEffect(() => setEditando(false), [id]);
  if (editando && id) {
    return (
      <Hoja open={open} titulo={tr('Editar producto')} onClose={onClose}>
        <Editor key={id} name={name} cat={cat} cats={cats} onGuardar={(n, c) => { onEditar(n, c); setEditando(false); }} />
      </Hoja>
    );
  }
  const boton = { minHeight: 52, marginTop: 14, borderRadius: 26, border: `1.5px solid ${C.borde}`, font: texto(600, 16) };
  return (
    <Hoja open={open} titulo={name} onClose={onClose}>
      {barcode && <Nota style={{ marginTop: -12 }}>{barcode}</Nota>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0 20px' }}>
        <span style={{ font: texto(600, 17) }}>{tr('Cantidad')}</span>
        <Contador valor={qtyLabel} onMenos={onQtyDown} onMas={onQtyUp} />
      </div>
      <h3 style={{ margin: '0 0 12px', font: texto(600, 17) }}>{tr('Precios por comercio')}</h3>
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
        <div style={{ display: 'flex', gap: 8 }}>
          <Boton onClick={() => setEditando(true)} style={{ ...boton, flex: 2 }}>{tr('Editar')}</Boton>
          <Boton onClick={onEliminar} style={{ ...boton, flex: 3, color: C.error }}>{tr('Quitar de la lista')}</Boton>
        </div>
      )}
    </Hoja>
  );
}
