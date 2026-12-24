import { useState } from 'react';
import { Barra, Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Encabezado, FilaProducto, Icono, InsigniaCat, Subtitulo, Tarjeta, YaComprados, texto } from '../ui.jsx';
import { fmt } from '../../lib/format.js';

const TOPE = 8; // dígitos, igual que el teclado de precios

// Un producto por vez, bien grande, para usar con una mano en el pasillo.
function Enfoque({ it }) {
  const [precio, setPrecio] = useState(it.unitPrice || it.precioRef || 0);
  const agregar = e => { e.preventDefault(); if (precio) it.onPonerPrecio(precio); };
  return (
    <Tarjeta style={{ padding: 20, borderRadius: 28 }}>
      <form onSubmit={agregar}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <button type="button" onClick={it.onCompare} style={{ flex: 1, minWidth: 0, minHeight: 56, textAlign: 'left', cursor: 'pointer', color: C.texto }}>
            <span style={{ display: 'block', font: texto(800, it.name.length > 24 ? 24 : 32, 1.1), overflowWrap: 'anywhere' }}>{it.name}</span>
            <span style={{ display: 'block', font: texto(400, 16), color: C.gris, marginTop: 4 }}>{it.precioRef ? 'Última vez, ' + it.hint : 'Todavía sin precio acá'}</span>
          </button>
          {it.cat && <InsigniaCat nombre={it.cat.name} color={it.cat.color} iniciales={it.cat.name.slice(0, 2).toUpperCase()} lado={56} />}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16, font: texto(600, 16) }}>
          <label style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', marginBottom: 6 }}>Precio por {it.unit}</span>
            <Campo etiqueta={'Precio por ' + it.unit} inputMode="numeric" placeholder="$" value={precio ? fmt(precio) : ''}
              onChange={e => setPrecio(parseInt(e.target.value.replace(/\D/g, '').slice(0, TOPE), 10) || 0)}
              style={{ height: 60, border: `2px solid ${C.texto}`, padding: '0 12px', font: texto(700, 24, 1.2), fontSize: 'clamp(19px, 6vw, 24px)' }} />
          </label>
          <div style={{ flex: 'none' }}>
            <span style={{ display: 'block', marginBottom: 6 }}>Cantidad</span>
            <div style={{ height: 60, display: 'flex', alignItems: 'center', borderRadius: 18, background: C.fondo }}>
              <BotonIcono n="menos" s={22} lado={46} onClick={it.onDec} etiqueta="Restar uno" />
              <span style={{ font: texto(700, 20), minWidth: 24, textAlign: 'center' }}>{it.qty}</span>
              <BotonIcono n="mas" s={22} lado={46} onClick={it.onInc} etiqueta="Sumar uno" />
            </div>
          </div>
        </div>
        <button type="submit" disabled={!precio} style={{
          width: '100%', minHeight: 62, marginTop: 16, borderRadius: 22, font: texto(700, 19, 1.2), cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          background: precio ? C.acento : C.pista, color: precio ? C.sobreAcento : C.gris,
        }}>
          {precio ? <><Icono n="ok" w={3} />Al carrito, {fmt(precio * it.qty)}</> : 'Poné el precio'}
        </button>
      </form>
    </Tarjeta>
  );
}

export default function ComprandoGondola({
  comercioActual, onOpenStoreSheet, excedido, restanteLabel, pct, totalLabel, presupuestoMonto,
  avisoVisible, avisoTexto, onCerrarAviso, compraItems, comprados, onCerrarCompra,
}) {
  const [elegido, setElegido] = useState(null);
  const [verComprados, setVerComprados] = useState(false);
  const faltan = compraItems.filter(it => !it.done);
  const carrito = compraItems.filter(it => it.done);
  const actual = faltan.find(it => it.id === elegido) || faltan[0];
  const despues = faltan.filter(it => it !== actual);
  const n = compraItems.length;

  return (
    <>
      <Encabezado style={{ padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 20px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Boton onClick={onOpenStoreSheet} etiqueta={'Comprando en ' + comercioActual} style={{ minHeight: 48, minWidth: 0, gap: 6, font: texto(700, 19) }}>
            <Icono n="pin" s={22} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{comercioActual}</span><Icono n="abajo" s={20} />
          </Boton>
          {n > 0 && <span style={{ font: texto(600, 17), flex: 'none' }}>{carrito.length} de {n}</span>}
        </div>
        <h1 style={{ margin: 0, font: texto(800, 36, 1.15), fontSize: 'clamp(28px, 9.6vw, 38px)', letterSpacing: '-0.5px', color: pct > 90 ? C.cabAlerta : C.sobreCab }}>
          {excedido ? 'Te pasaste' : 'Quedan'} {restanteLabel}
        </h1>
        <div style={{ font: texto(500, 16), color: C.sobreCabSuave, marginTop: 2 }}>Gastado {totalLabel} de {presupuestoMonto}</div>
        <div style={{ marginTop: 12 }}><Barra pct={pct} color={C.cabAccion} fondo="rgba(255,255,255,.75)" /></div>
      </Encabezado>
      <Cuerpo>
        {avisoVisible && (
          <div role="status" style={{ flex: 'none', background: C.activo, color: C.sobreActivo, borderRadius: 20, padding: '6px 6px 6px 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, font: texto(500, 16, 1.4), padding: '8px 0' }}>{avisoTexto}</div>
            <BotonIcono n="cerrar" s={20} lado={44} onClick={onCerrarAviso} etiqueta="Cerrar aviso" />
          </div>
        )}
        {actual ? <Enfoque key={actual.id + comercioActual} it={actual} /> : (
          <Tarjeta style={{ padding: '26px 22px', textAlign: 'center' }}>
            <div style={{ font: texto(700, 22) }}>{n ? 'Ya está todo en el carrito' : 'No queda nada por comprar'}</div>
            <div style={{ font: texto(400, 16, 1.5), color: C.gris, marginTop: 6 }}>{n ? 'Cuando pagues, cerrá la compra.' : 'Lo que agregues a la lista aparece acá.'}</div>
          </Tarjeta>
        )}
        {despues.length > 0 && (
          <section style={{ flex: 'none' }}>
            <Subtitulo style={{ margin: '0 4px 10px' }}>Después</Subtitulo>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {despues.map(it => (
                <Boton key={it.id} onClick={() => setElegido(it.id)} style={{ justifyContent: 'space-between', gap: 12, minHeight: 58, padding: '8px 18px', borderRadius: 18, background: C.tarjeta, textAlign: 'left' }}>
                  <span style={{ font: texto(600, 18, 1.25), minWidth: 0, overflowWrap: 'anywhere' }}>{it.name}</span>
                  <span style={{ font: texto(500, 16), color: C.gris, flex: 'none' }}>{it.qtyLabel}</span>
                </Boton>
              ))}
            </div>
          </section>
        )}
        {carrito.length > 0 && (
          <section style={{ flex: 'none' }}>
            <Subtitulo style={{ margin: '0 4px 10px' }}>En el carrito</Subtitulo>
            <Tarjeta style={{ padding: '4px 0' }}>
              {carrito.map((it, i) => (
                <FilaProducto key={it.id} it={it} primera={i === 0} detalle={it.hintCompra} derecha={(
                  <Boton onClick={it.onPrice} etiqueta={'Cambiar precio de ' + it.name} style={{ minHeight: 48, flex: 'none', font: texto(700, 17) }}>{it.subtotalLabel}</Boton>
                )} />
              ))}
            </Tarjeta>
          </section>
        )}
        {n > 0 && <BotonGrande secundario={faltan.length > 0} onClick={onCerrarCompra} style={{ flex: 'none', ...(faltan.length ? { background: 'transparent', border: `2px solid ${C.texto}` } : {}) }}>Cerrar compra</BotonGrande>}
        <YaComprados items={comprados} abierto={verComprados} onToggle={() => setVerComprados(v => !v)} />
      </Cuerpo>
    </>
  );
}
