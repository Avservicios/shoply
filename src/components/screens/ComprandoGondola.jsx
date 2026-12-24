import { useState } from 'react';
import { Aviso, Barra, Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Deslizable, Encabezado, FilaProducto, Icono, InsigniaCat, ListaProductos, Monto, Pie, Tarjeta, alto, texto } from '../ui.jsx';
import { useReacomodo } from '../../lib/animar.js';
import { fmt } from '../../lib/format.js';

const TOPE = 8; // dígitos, igual que el teclado de precios

const casilla = alto(46, 6.4, 50);

// Precio, cantidad y al carrito en un solo renglón, para usar con una mano en el pasillo.
function TarjetaCompra({ it }) {
  const [precio, setPrecio] = useState(it.unitPrice || it.precioRef || 0);
  const alCarrito = () => { if (precio) it.onPonerPrecio(precio); else it.onToggle(); };
  const total = precio && it.cuanto !== 1 ? 'Son ' + fmt(precio * it.cuanto) : null;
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
            <Campo etiqueta={'Precio por ' + it.unit + ' de ' + it.name} inputMode="numeric" placeholder={'$ por ' + it.unit} value={precio ? fmt(precio) : ''}
              onChange={e => setPrecio(parseInt(e.target.value.replace(/\D/g, '').slice(0, TOPE), 10) || 0)}
              style={{ flex: 1, width: 0, height: casilla, borderRadius: 16, padding: '0 10px', font: texto(700, 19, 1.2), fontSize: 'clamp(16px, 4.9vw, 19px)' }} />
            <div role="group" aria-label={'Cantidad de ' + it.name} style={{ flex: 'none', height: casilla, display: 'flex', alignItems: 'center', borderRadius: 16, background: C.fondo, boxShadow: C.hundido }}>
              <BotonIcono n="menos" s={20} lado={44} onClick={it.onDec} etiqueta="Menos cantidad" />
              <span style={{ font: texto(700, 18), minWidth: 20, textAlign: 'center' }}>{it.qty}</span>
              <BotonIcono n="mas" s={20} lado={44} onClick={it.onInc} etiqueta="Más cantidad" />
            </div>
            <button type="submit" disabled={!precio} aria-label={'Poner en el carrito ' + it.name} style={{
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
          <Boton onClick={onOpenStoreSheet} etiqueta={sinComercio ? 'Elegir comercio' : 'Comprando en ' + comercioActual} style={{ minHeight: 44, minWidth: 0, gap: 6, font: texto(700, 18) }}>
            <Icono n="pin" s={22} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sinComercio ? 'Elegir comercio' : comercioActual}</span><Icono n="abajo" s={20} />
          </Boton>
          <span style={{ font: texto(500, 14, 1.3), color: C.sobreCabSuave, flex: 'none', textAlign: 'right' }}>Gastado <Monto>{totalLabel}</Monto><br />de {presupuestoMonto}</span>
        </div>
        <h1 style={{ margin: '0 0 6px', font: texto(800, 32, 1.15), fontSize: 'clamp(24px, min(8.6vw, 6.5dvh), 34px)', letterSpacing: '-0.5px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}>
          {excedido ? 'Te pasaste' : 'Quedan'} <Monto>{restanteLabel}</Monto>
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
            <div style={{ font: texto(700, 20) }}>{n ? 'Ya está todo en el carrito' : 'No queda nada por comprar'}</div>
            <div style={{ font: texto(400, 15, 1.4), color: C.gris, marginTop: 2 }}>{n ? 'Cuando pagues, cerrá la compra.' : 'Lo que agregues a la lista aparece acá.'}</div>
          </Tarjeta>
        )}
        {carrito.length > 0 && <h2 style={{ margin: '2px 4px -4px', font: texto(700, 16, 1.25) }}>En el carrito</h2>}
        {carrito.length > 0 && (
          <ListaProductos>
            {carrito.map((it, i) => (
              <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hintCompra} derecha={(
                <Boton onClick={it.onPrice} etiqueta={'Cambiar precio de ' + it.name} style={{ minHeight: 48, flex: 'none', font: texto(700, 17) }}>{it.subtotalLabel}</Boton>
              )} />
            ))}
          </ListaProductos>
        )}
      </Cuerpo>
      {n > 0 && (
        <Pie>
          <BotonGrande secundario={faltan.length > 0} onClick={onCerrarCompra} style={faltan.length ? { background: 'transparent', border: `2px solid ${C.texto}` } : {}}>Cerrar compra</BotonGrande>
        </Pie>
      )}
    </>
  );
}
