import { useState } from 'react';
import { Aviso, Barra, Boton, BotonGrande, BotonIcono, C, Campo, Chip, Chips, Cuerpo, Encabezado, FilaProducto, Icono, InsigniaCat, ListaProductos, Monto, Pie, Tarjeta, alto, texto } from '../ui.jsx';
import { fmt } from '../../lib/format.js';

const TOPE = 8; // dígitos, igual que el teclado de precios

// Un producto por vez, bien grande, para usar con una mano en el pasillo.
function Enfoque({ it }) {
  const [precio, setPrecio] = useState(it.unitPrice || it.precioRef || 0);
  const agregar = e => { e.preventDefault(); if (precio) it.onPonerPrecio(precio); };
  return (
    <Tarjeta className="entra" style={{ padding: `${alto(12, 2.2, 20)} 16px`, borderRadius: 26 }}>
      <form onSubmit={agregar}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <button type="button" onClick={it.onCompare} style={{ flex: 1, minWidth: 0, minHeight: 46, textAlign: 'left', cursor: 'pointer', color: C.texto }}>
            <span style={{ display: 'block', font: texto(800, it.name.length > 24 ? 19 : 28, 1.1), overflowWrap: 'anywhere' }}>{it.name}</span>
            <span style={{ display: 'block', font: texto(400, 16), color: C.gris, marginTop: 2 }}>{it.precioRef ? 'Última vez, ' + it.hint : 'Todavía sin precio acá'}</span>
          </button>
          {it.cat && <InsigniaCat nombre={it.cat.name} color={it.cat.color} iniciales={it.cat.name.slice(0, 2).toUpperCase()} lado={44} />}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: alto(6, 1.4, 14), font: texto(600, 15) }}>
          <label style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', marginBottom: 4 }}>Precio por {it.unit}</span>
            <Campo etiqueta={'Precio por ' + it.unit} inputMode="numeric" placeholder="$" value={precio ? fmt(precio) : ''}
              onChange={e => setPrecio(parseInt(e.target.value.replace(/\D/g, '').slice(0, TOPE), 10) || 0)}
              style={{ height: alto(48, 7.4, 60), border: `2px solid ${C.texto}`, padding: '0 12px', font: texto(700, 24, 1.2), fontSize: 'clamp(19px, 6vw, 24px)' }} />
          </label>
          <div style={{ flex: 'none' }}>
            <span style={{ display: 'block', marginBottom: 4 }}>Cantidad</span>
            <div style={{ height: alto(48, 7.4, 60), display: 'flex', alignItems: 'center', borderRadius: 18, background: C.fondo, boxShadow: C.hundido }}>
              <BotonIcono n="menos" s={22} lado={46} onClick={it.onDec} etiqueta="Menos cantidad" />
              <span style={{ font: texto(700, 20), minWidth: 24, textAlign: 'center' }}>{it.qty}</span>
              <BotonIcono n="mas" s={22} lado={46} onClick={it.onInc} etiqueta="Más cantidad" />
            </div>
          </div>
        </div>
        <button type="submit" disabled={!precio} style={{
          width: '100%', minHeight: alto(50, 7.4, 60), marginTop: alto(8, 1.6, 16), borderRadius: 22, font: texto(700, 19, 1.2), cursor: 'pointer', boxShadow: precio ? C.relieve : C.hundido,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          background: precio ? C.acento : C.pista, color: precio ? C.sobreAcento : C.gris,
        }}>
          {precio ? <><Icono n="ok" w={3} />Al carrito, {fmt(precio * it.cuanto)}</> : 'Poné el precio'}
        </button>
      </form>
    </Tarjeta>
  );
}

export default function ComprandoGondola({
  comercioActual, onOpenStoreSheet, excedido, restanteLabel, pct, totalLabel, presupuestoMonto,
  avisoVisible, avisoTexto, onCerrarAviso, compraItems, onCerrarCompra,
}) {
  const [elegido, setElegido] = useState(null);
  const [verCarrito, setVerCarrito] = useState(false);
  const faltan = compraItems.filter(it => !it.done);
  const carrito = compraItems.filter(it => it.done);
  const actual = faltan.find(it => it.id === elegido) || faltan[0];
  const despues = faltan.filter(it => it !== actual);
  const n = compraItems.length;
  const fichas = despues.map(it => (
    <Chip key={it.id} onClick={() => { setElegido(it.id); setVerCarrito(false); }}>
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</span>
      <span style={{ color: C.gris, flex: 'none' }}>{it.qtyLabel}</span>
    </Chip>
  ));

  return (
    <>
      <Encabezado>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Boton onClick={onOpenStoreSheet} etiqueta={'Comprando en ' + comercioActual} style={{ minHeight: 44, minWidth: 0, gap: 6, font: texto(700, 18) }}>
            <Icono n="pin" s={22} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{comercioActual}</span><Icono n="abajo" s={20} />
          </Boton>
          <span style={{ font: texto(500, 14, 1.3), color: C.sobreCabSuave, flex: 'none', textAlign: 'right' }}>Gastado <Monto>{totalLabel}</Monto><br />de {presupuestoMonto}</span>
        </div>
        <h1 style={{ margin: '0 0 6px', font: texto(800, 32, 1.15), fontSize: 'clamp(24px, min(8.6vw, 6.5dvh), 34px)', letterSpacing: '-0.5px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}>
          {excedido ? 'Te pasaste' : 'Quedan'} <Monto>{restanteLabel}</Monto>
        </h1>
        <Barra pct={pct} color={C.cabAccion} fondo="rgba(255,255,255,.75)" alto={10} />
      </Encabezado>
      <Cuerpo conPie={n > 0}>
        {avisoVisible && <Aviso texto={avisoTexto} onCerrar={onCerrarAviso} />}
        {carrito.length > 0 && actual && (
          <Chips>
            <Chip activo={verCarrito} aria-pressed={verCarrito} onClick={() => setVerCarrito(v => !v)}><Icono n="carro" s={18} />Carrito {carrito.length}</Chip>
            {despues.length > 0 && <span style={{ font: texto(500, 14, 1.2), color: C.gris, flex: 'none' }}>Después</span>}
            {fichas}
          </Chips>
        )}
        {!carrito.length && despues.length > 0 && <Chips><span style={{ font: texto(500, 14, 1.2), color: C.gris, flex: 'none' }}>Después</span>{fichas}</Chips>}
        {actual && !verCarrito && <Enfoque key={actual.id + comercioActual} it={actual} />}
        {!actual && (
          <Tarjeta style={{ padding: '14px 22px', textAlign: 'center' }}>
            <div style={{ font: texto(700, 20) }}>{n ? 'Ya está todo en el carrito' : 'No queda nada por comprar'}</div>
            <div style={{ font: texto(400, 15, 1.4), color: C.gris, marginTop: 2 }}>{n ? 'Cuando pagues, cerrá la compra.' : 'Lo que agregues a la lista aparece acá.'}</div>
          </Tarjeta>
        )}
        {carrito.length > 0 && (verCarrito || !actual) && (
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
