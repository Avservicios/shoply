import { useState } from 'react';
import { Aviso, Barra, Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Deslizable, Encabezado, FilaProducto, Icono, InsigniaCat, ListaProductos, Monto, Pie, Tarjeta, alto, texto } from '../ui.jsx';
import { useReacomodo } from '../../lib/animar.js';
import { fmt } from '../../lib/format.js';
import { escribirMonto, simbolo, tr, unidad } from '../../lib/idioma.js';


const casilla = alto(46, 6.4, 50);

// Precio, cantidad y al carrito en un solo renglón, para usar con una mano en el pasillo.
function TarjetaCompra({ it }) {
  const [precio, setPrecio] = useState(it.unitPrice || it.precioRef || 0);
  const alCarrito = () => { if (precio) it.onPonerPrecio(precio); else it.onToggle(); };
  const largo = precio && fmt(precio).length > 8; // con centavos no entra a tamaño completo
  const total = precio && it.cuanto !== 1 ? tr('Son {0}', fmt(precio * it.cuanto)) : null;
  return (
    <Deslizable it={{ ...it, onToggle: alCarrito }} radio={22}>
      <Tarjeta style={{ padding: `${alto(6, 1.2, 12)} 12px ${alto(8, 1.4, 12)}`, borderRadius: 22 }}>
        <form onSubmit={e => { e.preventDefault(); if (precio) alCarrito(); }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" onClick={it.onCompare} style={{ flex: 1, minWidth: 0, minHeight: 44, textAlign: 'left', cursor: 'pointer', color: C.texto }}>
              <span style={{ display: 'block', font: texto(700, 17, 1.2), overflowWrap: 'anywhere' }}>{it.name}</span>
              <span style={{ display: 'block', font: texto(400, 14, 1.3), color: C.gris }}>{total || it.hint}</span>
            </button>
            {it.cat && <InsigniaCat nombre={it.cat.name} color={it.cat.color} iniciales={it.cat.name.slice(0, 2).toUpperCase()} lado={30} />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: alto(4, 0.9, 8) }}>
            <Campo etiqueta={tr('Precio por {0} de {1}', unidad(it.unit), it.name)} inputMode="numeric" placeholder={tr('{0} por {1}', simbolo(), unidad(it.unit))} value={precio ? fmt(precio) : ''}
              onChange={e => setPrecio(escribirMonto(e.target.value))}
              style={{ flex: 1, width: 0, height: casilla, borderRadius: 16, padding: largo ? '0 5px' : '0 10px', font: texto(700, 19, 1.2), fontSize: largo ? 16 : 'clamp(16px, 4.9vw, 19px)' }} />
            <div role="group" aria-label={tr('Cantidad de {0}', it.name)} style={{ flex: 'none', height: casilla, display: 'flex', alignItems: 'center', borderRadius: 16, background: C.fondo, boxShadow: C.hundido }}>
              <BotonIcono n="menos" s={20} lado={44} onClick={it.onDec} etiqueta={tr('Menos cantidad')} />
              <span style={{ font: texto(700, 18), minWidth: 20, textAlign: 'center' }}>{it.qty}</span>
              <BotonIcono n="mas" s={20} lado={44} onClick={it.onInc} etiqueta={tr('Más cantidad')} />
            </div>
            <button type="submit" disabled={!precio} aria-label={tr('Poner en el carrito {0}', it.name)} style={{
              flex: 'none', width: alto(50, 7.2, 56), height: casilla, borderRadius: 16, cursor: 'pointer', boxShadow: precio ? C.relieve : C.hundido, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: precio ? C.acento : C.pista, color: precio ? C.sobreAcento : C.gris,
            }}><Icono n="ok" s={26} w={3} /></button>
          </div>
        </form>
      </Tarjeta>
    </Deslizable>
  );
}

export default function ComprandoGondola({
  comercioActual, sinComercio, onOpenStoreSheet, excedido, restanteLabel, pct, totalLabel, presupuestoMonto,
  avisoVisible, avisoTexto, onCerrarAviso, compraItems, onCerrarCompra,
}) {
  const faltan = compraItems.filter(it => !it.done);
  const carrito = compraItems.filter(it => it.done);
  const n = compraItems.length;
  const pila = useReacomodo(comercioActual);

  return (
    <>
      <Encabezado>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Boton onClick={onOpenStoreSheet} etiqueta={sinComercio ? tr('Elegir comercio') : tr('Comprando en {0}', comercioActual)} style={{ minHeight: 44, minWidth: 0, gap: 6, font: texto(700, 18) }}>
            <Icono n="pin" s={22} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sinComercio ? tr('Elegir comercio') : comercioActual}</span><Icono n="abajo" s={20} />
          </Boton>
          <span style={{ font: texto(500, 14, 1.3), color: C.sobreCabSuave, flex: 'none', textAlign: 'right' }}>{tr('Gastado ')}<Monto>{totalLabel}</Monto><br />{tr('de ')}{presupuestoMonto}</span>
        </div>
        <h1 style={{ margin: '0 0 6px', font: texto(800, 32, 1.15), fontSize: 'clamp(24px, min(8.6vw, 6.5dvh), 34px)', letterSpacing: '-0.5px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}>
          {excedido ? tr('Te pasaste') : tr('Quedan')} <Monto>{restanteLabel}</Monto>
        </h1>
        <Barra pct={pct} color={C.cabAccion} fondo={`color-mix(in srgb, ${C.sobreCab} 20%, ${C.cab})`} alto={10} />
      </Encabezado>
      <Cuerpo conPie={n > 0}>
        {avisoVisible && <Aviso texto={avisoTexto} onCerrar={onCerrarAviso} />}
        {faltan.length > 0 && (
          <div ref={pila} style={{ position: 'relative', flex: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {faltan.map(it => <TarjetaCompra key={it.id + comercioActual} it={it} />)}
          </div>
        )}
        {!faltan.length && (
          <Tarjeta style={{ padding: '14px 22px', textAlign: 'center' }}>
            <div style={{ font: texto(700, 20) }}>{n ? tr('Ya está todo en el carrito') : tr('No queda nada por comprar')}</div>
            <div style={{ font: texto(400, 15, 1.4), color: C.gris, marginTop: 2 }}>{n ? tr('Cuando pagues, cerrá la compra.') : tr('Lo que agregues a la lista aparece acá.')}</div>
          </Tarjeta>
        )}
        {carrito.length > 0 && <h2 style={{ margin: '2px 4px -4px', font: texto(700, 16, 1.25) }}>{tr('En el carrito')}</h2>}
        {carrito.length > 0 && (
          <ListaProductos>
            {carrito.map((it, i) => (
              <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hintCompra} derecha={(
                <Boton onClick={it.onPrice} etiqueta={tr('Cambiar precio de {0}', it.name)} style={{ minHeight: 48, flex: 'none', font: texto(700, 17) }}>{it.subtotalLabel}</Boton>
              )} />
            ))}
          </ListaProductos>
        )}
      </Cuerpo>
      {n > 0 && (
        <Pie>
          <BotonGrande secundario={faltan.length > 0} onClick={onCerrarCompra} style={faltan.length ? { background: 'transparent', border: `2px solid ${C.texto}` } : {}}>{tr('Cerrar compra')}</BotonGrande>
        </Pie>
      )}
    </>
  );
}
