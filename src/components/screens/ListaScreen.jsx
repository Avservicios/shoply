import { useState } from 'react';
import { useApariencia } from '../../lib/tema.js';
import { Boton, BotonGrande, BotonIcono, C, Cuerpo, Encabezado, FilaProducto, Icono, InsigniaCat, Mosaico, Subtitulo, Tarjeta, Titulo, YaComprados, texto } from '../ui.jsx';

const Dato = ({ titulo, valor, derecha }) => (
  <div style={{ textAlign: derecha ? 'right' : 'left' }}>
    <div style={{ font: texto(400, 15), color: C.sobreCabSuave }}>{titulo}</div>
    <div style={{ font: texto(700, 32, 1.2) }}>{valor}</div>
  </div>
);

export default function ListaScreen({ estimado, estimadoNota, porComprar, faltan, grupos, comprados, comprarDeNuevo, onOpenAdd }) {
  const gondola = useApariencia().tema === 'gondola';
  const [filtro, setFiltro] = useState(null);
  const [verComprados, setVerComprados] = useState(false);
  const activo = grupos.some(g => g.id === filtro) ? filtro : null; // la categoría filtrada pudo vaciarse
  const visibles = activo ? grupos.filter(g => g.id === activo) : grupos;
  const chips = [{ id: null, name: 'Todo' }, ...grupos];

  return (
    <>
      {gondola ? (
        <Encabezado>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <h1 style={{ margin: 0, font: texto(800, 40, 1.05), letterSpacing: '-1px' }}>{faltan === 0 ? 'Todo listo' : faltan === 1 ? 'Falta 1' : 'Faltan ' + faltan}</h1>
            <BotonIcono n="mas" s={28} lado={56} onClick={onOpenAdd} etiqueta="Agregar insumo" style={{ background: C.cabAccion, color: C.sobreCabAccion, borderRadius: 20 }} />
          </div>
          {porComprar > 0 && <div style={{ font: texto(500, 18), marginTop: 6 }}>{estimado === '—' ? 'Todavía no hay precios cargados' : 'Unos ' + estimado + ' en total'}</div>}
          {porComprar > 0 && estimado !== '—' && estimadoNota && <div style={{ font: texto(500, 15), color: C.sobreCabSuave }}>{estimadoNota}</div>}
        </Encabezado>
      ) : (
        <Encabezado>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Titulo>Lista de la casa</Titulo>
            <BotonIcono n="mas" s={26} onClick={onOpenAdd} etiqueta="Agregar insumo" style={{ background: C.cabAccion, color: C.sobreCabAccion }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 14 }}>
            <Dato titulo="Estimado" valor={estimado} />
            <Dato titulo="Por comprar" valor={porComprar} derecha />
          </div>
          {estimadoNota && <div style={{ font: texto(400, 14), color: C.sobreCabSuave, marginTop: 4 }}>{estimadoNota}</div>}
        </Encabezado>
      )}

      <Cuerpo>
        {grupos.length > 1 && (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 'none', margin: '0 -16px', padding: '0 16px' }}>
            {chips.map(c => (
              <Boton key={c.id || 'todo'} onClick={() => setFiltro(c.id)} aria-pressed={activo === c.id}
                style={{ height: 44, padding: '0 18px', borderRadius: 22, flex: 'none', font: texto(600, 15), background: activo === c.id ? C.activo : C.tarjeta, color: activo === c.id ? C.sobreActivo : C.texto }}>
                {c.name}
              </Boton>
            ))}
          </div>
        )}

        {grupos.length === 0 && (
          <Tarjeta style={{ padding: '28px 22px', textAlign: 'center' }}>
            <div style={{ font: texto(600, 19) }}>No falta nada en casa</div>
            <div style={{ font: texto(400, 16, 1.5), color: C.gris, margin: '6px 0 18px' }}>Agregá lo que haya que comprar, o escaneá el producto con el botón de abajo.</div>
            <BotonGrande onClick={onOpenAdd}><Icono n="mas" />Agregar insumo</BotonGrande>
          </Tarjeta>
        )}

        {visibles.map(g => (
          <section key={g.id} style={{ flex: 'none' }}>
            <Subtitulo style={{ margin: '0 4px 10px' }}>
              <InsigniaCat nombre={g.name} color={g.color} iniciales={g.initials} />
              <span style={{ flex: 1 }}>{g.name}</span>
              <span style={{ font: texto(400, 15), color: C.gris }}>{g.countLabel}</span>
            </Subtitulo>
            {gondola ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                {g.items.map(it => <Mosaico key={it.id} it={it} color={g.color} />)}
              </div>
            ) : (
              <Tarjeta style={{ padding: '4px 0' }}>
                {g.items.map((it, i) => (
                  <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hint}
                    derecha={<div style={{ font: texto(600, 17), flex: 'none' }}>{it.qtyLabel}</div>} />
                ))}
              </Tarjeta>
            )}
          </section>
        ))}

        {comprarDeNuevo.length > 0 && (
          <section style={{ flex: 'none' }}>
            <Subtitulo style={{ margin: '0 4px 10px' }}>Comprar de nuevo</Subtitulo>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {comprarDeNuevo.map(f => (
                <Boton key={f.label} onClick={f.onAdd} style={{ minHeight: 46, padding: '6px 16px', borderRadius: 23, background: C.tarjeta, gap: 6, font: texto(500, 16) }}>
                  <Icono n="mas" s={18} />{f.label}
                </Boton>
              ))}
            </div>
          </section>
        )}
        <YaComprados items={comprados} abierto={verComprados} onToggle={() => setVerComprados(v => !v)} />
      </Cuerpo>
    </>
  );
}
