import { useState } from 'react';
import { useApariencia } from '../../lib/tema.js';
import { Boton, BotonGrande, BotonIcono, C, Chip, Chips, Cuerpo, Encabezado, FilaProducto, GrillaProductos, Icono, InsigniaCat, ListaProductos, Monto, Mosaico, Nota, Tarjeta, Titulo, YaComprados, alto, texto } from '../ui.jsx';

export default function ListaScreen({ estimado, estimadoNota, cobertura, porComprar, faltan, grupos, comprados, comprarDeNuevo, onOpenAdd, onConviene }) {
  const gondola = useApariencia().tema === 'gondola';
  const [filtro, setFiltro] = useState(null);
  const verComprados = filtro === 'comprados' && comprados.length > 0;
  const activo = grupos.some(g => g.id === filtro) ? filtro : null; // la categoría filtrada pudo vaciarse
  const visibles = (activo ? grupos.filter(g => g.id === activo) : grupos).flatMap(g => g.items.map(it => ({ it, g }))).sort((a, b) => a.it.done - b.it.done); // lo tildado, al final
  const sinPrecios = estimado === '—';
  const cuantos = faltan === 0 ? 'Todo listo' : faltan === 1 ? 'Falta 1' : 'Faltan ' + faltan;

  return (
    <>
      <Encabezado>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          {gondola ? <h1 style={{ margin: 0, font: texto(800, 36, 1.1), letterSpacing: '-1px' }}>{cuantos}</h1> : <Titulo>Lista de la casa</Titulo>}
          <BotonIcono n="mas" s={26} onClick={onOpenAdd} etiqueta="Agregar insumo" style={{ background: C.cabAccion, color: C.sobreCabAccion, borderRadius: gondola ? 18 : '50%' }} />
        </div>
        {porComprar > 0 && (onConviene ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
            <div style={{ minWidth: 0 }}>
              {!sinPrecios && <div style={{ font: texto(700, gondola ? 22 : 28, 1.2) }}><Monto>{estimado}</Monto></div>}
              <div style={{ font: texto(400, 14, 1.3), color: C.sobreCabSuave }}>
                {[!gondola && cuantos, sinPrecios ? 'sin precios cargados' : cobertura || 'estimado'].filter(Boolean).join(' · ')}
              </div>
            </div>
            <Boton onClick={onConviene} aria-haspopup="dialog" style={{ flex: 'none', minHeight: 44, padding: '0 12px 0 9px', borderRadius: 22, gap: 6, background: C.cabBoton, color: C.sobreCabBoton, font: texto(600, 14, 1.2) }}>
              <Icono n="pin" s={18} />Dónde conviene
            </Boton>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0 12px', marginTop: 2 }}>
            <span style={{ font: sinPrecios ? texto(500, 16) : texto(700, gondola ? 22 : 28, 1.25) }}>{sinPrecios ? 'Todavía no hay precios cargados' : <Monto>{estimado}</Monto>}</span>
            {!gondola && <span style={{ font: texto(600, 17) }}>{cuantos}</span>}
            {!sinPrecios && <span style={{ flexBasis: '100%', font: texto(400, 14, 1.3), color: C.sobreCabSuave }}>{estimadoNota ? 'Estimado, ' + estimadoNota.charAt(0).toLowerCase() + estimadoNota.slice(1) : 'Estimado de la compra'}</span>}
          </div>
        ))}
      </Encabezado>

      <Cuerpo>
        {(grupos.length > 1 || comprados.length > 0) && (
          <Chips>
            <Chip activo={!activo && !verComprados} aria-pressed={!activo && !verComprados} onClick={() => setFiltro(null)}>Todo</Chip>
            {grupos.map(g => <Chip key={g.id} activo={activo === g.id} aria-pressed={activo === g.id} onClick={() => setFiltro(g.id)}>{g.name}</Chip>)}
            {comprados.length > 0 && <Chip activo={verComprados} aria-pressed={verComprados} onClick={() => setFiltro('comprados')}>Comprados {comprados.length}</Chip>}
          </Chips>
        )}

        {grupos.length === 0 && !verComprados && (
          <Tarjeta style={{ padding: `${alto(18, 3.2, 28)} 22px`, textAlign: 'center' }}>
            <div style={{ font: texto(600, 19) }}>No falta nada en casa</div>
            <div style={{ font: texto(400, 16, 1.5), color: C.gris, margin: '6px 0 16px' }}>Agregá lo que haya que comprar, o escaneá el producto con el botón de abajo.</div>
            <BotonGrande onClick={onOpenAdd}><Icono n="mas" />Agregar insumo</BotonGrande>
          </Tarjeta>
        )}

        {!verComprados && visibles.length > 0 && (gondola ? (
          <GrillaProductos clave={activo}>
            {visibles.map(({ it, g }) => <Mosaico key={it.id} it={it} color={g.color} />)}
          </GrillaProductos>
        ) : (
          <ListaProductos clave={activo}>
            {visibles.map(({ it, g }, i) => (
              <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hint} derecha={(
                <>
                  <span style={{ font: texto(600, 17), flex: 'none', marginRight: 6 }}>{it.qtyLabel}</span>
                  <InsigniaCat nombre={g.name} color={g.color} iniciales={g.initials} lado={30} />
                </>
              )} />
            ))}
          </ListaProductos>
        ))}

        {(verComprados || !grupos.length) && comprarDeNuevo.length > 0 && (
          <Chips>
            <span style={{ font: texto(500, 14, 1.2), color: C.gris, flex: 'none' }}>De nuevo</span>
            {comprarDeNuevo.map(f => (
              <Chip key={f.label} onClick={f.onAdd} etiqueta={'Volver a comprar ' + f.label}>
                <Icono n="mas" s={18} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.label}</span>
              </Chip>
            ))}
          </Chips>
        )}
        {verComprados && <><YaComprados items={comprados} /><Nota style={{ fontSize: 14, textAlign: 'center' }}>Lo comprado en los últimos 30 días</Nota></>}
      </Cuerpo>
    </>
  );
}
