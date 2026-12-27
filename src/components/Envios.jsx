// Pedir que un comercio lleve lo de la lista a casa, y seguir el pedido.
import { useEffect, useRef, useState } from 'react';
import Mapa from './Mapa.jsx';
import { Boton, BotonConDato, BotonGrande, C, Icono, Nota, Opcion, alto, texto } from './ui.jsx';
import { Avisos } from './Avisos.jsx';
import { Dato, columna, enlace, useEnvio } from './formulario.jsx';
import { MOTIVOS, PASOS, enCurso, enMoneda, estadoCasa, paraContar, sumar } from '../lib/envios.js';
import { aTantos, cantidad, fmt, hacePoco } from '../lib/format.js';
import { tr, unidad } from '../lib/idioma.js';

const LEJOS = { lat: -34.6037, lng: -58.3816, lejos: true };
const NADA = [];
const sub = { margin: 0, font: texto(600, 17, 1.3) };
const seccion = { ...columna, gap: 6, borderTop: `1px solid ${C.linea}`, paddingTop: 12 };
const Fila = ({ izq, der, fuerte }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, font: texto(fuerte ? 700 : 400, fuerte ? 18 : 16, 1.4) }}>
    <span style={{ flex: 1, minWidth: 0 }}>{izq}</span><span style={{ flex: 'none' }}>{der}</span>
  </div>
);
export const cuantos = n => (n === 1 ? tr('1 producto') : tr('{0} productos', n));

// ─────────────── Un pedido ───────────────
function Pedido({ p, hacer }) {
  const envio = useEnvio();
  const plata = enMoneda(p), paso = PASOS.indexOf(p.estado), { monto, sin } = sumar(p.items);
  const total = p.total != null ? p.total : sin ? null : monto;
  return (
    <article style={{ borderRadius: 18, background: enCurso(p) ? C.acentoSuave : C.fondo, padding: '14px 14px 6px' }}>
      <div style={{ font: texto(500, 15, 1.35), overflowWrap: 'anywhere' }}>{p.comercio} · {hacePoco(p.creado_en)}</div>
      <div role="status" style={{ font: texto(700, 20, 1.3), margin: '2px 0 8px' }}>{estadoCasa(p)}</div>
      {paso >= 0 && (
        <div aria-hidden="true" style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
          {PASOS.map((x, i) => <span key={x} style={{ flex: 1, height: 6, borderRadius: 3, background: i <= paso ? C.acento : C.pista }} />)}
        </div>
      )}
      {p.estado === 'rechazado' && p.motivo && p.motivo !== 'otro' && <div style={{ font: texto(400, 16, 1.4) }}>{tr(MOTIVOS[p.motivo])}.</div>}
      <details>
        <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', listStyle: 'none', font: texto(500, 16) }}>
          <span style={{ flex: 1 }}>{cuantos(p.items.length)}</span><Icono n="abajo" s={18} />
        </summary>
        {p.items.map((i, k) => <Fila key={k} izq={<span style={{ overflowWrap: 'anywhere' }}>{i.nombre}</span>} der={cantidad(i.cantidad) + ' ' + unidad(i.unidad)} />)}
      </details>
      {(enCurso(p) || p.estado === 'entregado') && (
        <>
          <Fila izq={p.total != null || !total ? tr('Productos') : tr('Productos, estimado')} der={total ? plata(total) : tr('a confirmar')} />
          <Fila izq={tr('Envío')} der={plata(p.envio)} />
          {total != null && total > 0 && <Fila fuerte izq={tr('Total')} der={plata(total + p.envio)} />}
        </>
      )}
      {p.estado === 'nuevo' && <Nota style={{ color: C.texto, marginTop: 4, lineHeight: 1.4 }}>{tr('El comercio te confirma el total al aceptarlo.')}</Nota>}
      {p.estado === 'aceptado' && <Nota style={{ color: C.texto, marginTop: 4, lineHeight: 1.4 }}>{tr('Podés cancelarlo hasta que salga.')}</Nota>}
      {p.estado === 'en_camino' && <Nota style={{ color: C.texto, marginTop: 4, lineHeight: 1.4 }}>{tr('Se lo pagás a quien te lo trae.')}</Nota>}
      {p.estado === 'entregado' && p.sumado != null && (
        <Nota style={{ color: C.texto, marginTop: 4, lineHeight: 1.4 }}>
          {p.tachados === 1 ? tr('Tachamos 1 producto de la lista y sumamos el total al gasto.') : p.tachados > 1 ? tr('Tachamos {0} productos de la lista y sumamos el total al gasto.', p.tachados) : tr('Sumamos el total al gasto.')}
        </Nota>
      )}
      {envio.aviso}
      {p.estado === 'entregado' && p.sumado != null && (
        <Boton disabled={envio.enviando} onClick={() => hacer.confirmar(tr('¿No te llegó el pedido de {0}? Lo sacamos del gasto y los productos vuelven a la lista.', p.comercio), () => envio.hacer(() => hacer.noLlego(p.id)), { textoConfirmar: tr('No me llegó'), textoCancelar: tr('Volver') })}
          style={{ ...enlace, padding: '0 4px', color: C.texto }}>{tr('No me llegó')}</Boton>
      )}
      {enCurso(p) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 }}>
          {p.telefono ? <a href={'tel:' + p.telefono.replace(/[^\d+]/g, '')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, color: C.texto, font: texto(600, 15), textUnderlineOffset: 3 }}><Icono n="telefono" s={18} />{tr('Llamar al comercio')}</a> : <span />}
          {p.estado !== 'en_camino' && (
            <Boton disabled={envio.enviando} onClick={() => hacer.confirmar(tr('¿Cancelar el pedido a {0}?', p.comercio), () => envio.hacer(() => hacer.cancelar(p.id)), { textoConfirmar: tr('Cancelar pedido'), textoCancelar: tr('Volver') })}
              style={{ ...enlace, padding: '0 4px', color: C.texto }}>{tr('Cancelar pedido')}</Boton>
          )}
        </div>
      )}
    </article>
  );
}

// ─────────────── A dónde ───────────────
function Entrega({ guardada, inicio, onUbicacion, onListo, onCancelar }) {
  const envio = useEnvio();
  const [direccion, setDireccion] = useState(guardada ? guardada.direccion : '');
  const [telefono, setTelefono] = useState(guardada ? guardada.telefono : '');
  const [centro, setCentro] = useState(guardada || inicio || LEJOS);
  const [punto, setPunto] = useState(guardada && { lat: guardada.lat, lng: guardada.lng });
  const [sinMapa, setSinMapa] = useState(false);
  const [lejos, setLejos] = useState(false); // con el mapa tan alejado, la marca puede errar por kilómetros
  const tocado = useRef(false); // el mapa también avisa al abrirse: solo vale lo que movió la persona
  const mover = (p, zoom) => { if (tocado.current) { setPunto(p); setLejos(zoom < 15); } };
  const tocar = () => { tocado.current = true; };
  const falta = direccion.trim().length < 5 ? tr('Poné la dirección') : telefono.replace(/\D/g, '').length < 6 ? tr('Poné un teléfono') : !punto ? tr('Marcá tu casa en el mapa') : lejos ? tr('Acercá el mapa a tu casa') : envio.enviando ? tr('Buscando…') : '';
  const aca = () => envio.hacer(async () => { const p = await onUbicacion(); tocado.current = false; setPunto(p); setLejos(false); setCentro(p); });
  return (
    <form style={columna} onSubmit={e => { e.preventDefault(); if (!falta) envio.hacer(() => onListo({ direccion: direccion.trim(), telefono: telefono.trim(), lat: punto.lat, lng: punto.lng })); }}>
      <Dato rotulo={tr('Dirección')} value={direccion} maxLength={160} autoComplete="street-address" onChange={e => setDireccion(e.target.value)} placeholder={tr('Calle, número y piso')} />
      <Dato rotulo={tr('Tu teléfono')} type="tel" inputMode="tel" autoComplete="tel" value={telefono} maxLength={40} onChange={e => setTelefono(e.target.value)} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ font: texto(600, 15) }}>{tr('Tu casa en el mapa')}</span>
        <Boton disabled={envio.enviando} onClick={aca} style={enlace}>{tr('Estoy en casa')}</Boton>
      </div>
      {sinMapa ? <Nota>{punto ? tr('Ya tenemos tu ubicación.') : tr('No pudimos abrir el mapa. Tocá "Estoy en casa" cuando estés ahí.')}</Nota> : (
        <>
          <div data-sin-arrastre="" onPointerDownCapture={tocar} onKeyDownCapture={tocar} onWheelCapture={tocar} style={{ position: 'relative', isolation: 'isolate', height: alto(150, 28, 260), borderRadius: 22, overflow: 'hidden', background: C.fondo, boxShadow: C.hundido }}>
            <div style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate' }}>
              <Mapa key={centro.lat + ',' + centro.lng} centro={centro} zoom={centro.lejos ? 10 : 16} etiqueta={tr('Mapa para marcar tu casa. Se mueve también con las flechas del teclado.')} locales={NADA} onMover={mover} onFalla={() => setSinMapa(true)} />
            </div>
            <span aria-hidden="true" className="mira"><Icono n="pin" s={40} /></span>
          </div>
          <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{tr('Mové el mapa hasta que la marca quede en tu casa. OpenStreetMap recibe la zona que mirás para mandar el mapa, sin tus datos.')}</Nota>
        </>
      )}
      {envio.aviso}
      <div style={{ display: 'flex', gap: 8 }}>
        {onCancelar && <BotonGrande secundario onClick={onCancelar} style={{ flex: 'none', width: 'auto' }}>{tr('Cancelar')}</BotonGrande>}
        <BotonConDato type="submit" falta={falta} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>{tr('Ver quién llega')}</BotonConDato>
      </div>
      <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{tr('Queda guardado en este teléfono. Lo ve solo el comercio al que le pidas.')}</Nota>
    </form>
  );
}

// ─────────────── Pedir ───────────────
function Pedir({ envios, items, entrega, inicio, ocupados, hacer }) {
  const envio = useEnvio();
  const [cambiando, setCambiando] = useState(false);
  const [elegido, setElegido] = useState(null);
  const [sin, setSin] = useState([]); // ids que no se piden
  const [precios, setPrecios] = useState({}); // por comercio: { id del insumo: precio }
  const [nota, setNota] = useState('');
  const libres = (envios || []).filter(e => !ocupados.includes(e.nombre));
  const local = libres.find(e => e.id === elegido) || (libres.length === 1 ? libres[0] : null);
  const pedidos = items.filter(i => !sin.includes(i.id));
  const clave = local && local.id + items.map(i => i.id + i.qty).join();

  useEffect(() => {
    if (!local || !items.length || precios[clave]) return undefined;
    let vivo = true;
    hacer.cotizar(local.id, items).then(r => { if (vivo) setPrecios(p => ({ ...p, [clave]: Object.fromEntries(items.map((i, k) => [i.id, r[k]])) })); }, e => console.warn('[envio]', e.message));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  if (!entrega || cambiando) {
    return (
      <section style={columna}>
        <h3 style={sub}>{tr('¿A dónde te lo llevan?')}</h3>
        <Entrega guardada={entrega} inicio={inicio} onUbicacion={hacer.ubicar} onCancelar={entrega ? () => setCambiando(false) : null}
          onListo={async d => { await hacer.entregar(d); setCambiando(false); }} />
      </section>
    );
  }
  const de = local && precios[clave];
  const { monto, sin: aConfirmar } = sumar(pedidos.map(i => ({ precio: de ? de[i.id] : null, cantidad: i.qty })));
  const falta = !local ? tr('Elegí el comercio') : !pedidos.length ? tr('Elegí al menos un producto') : !aConfirmar && monto < local.minimo ? tr('Faltan {0} para el mínimo', fmt(local.minimo - monto)) : envio.enviando ? tr('Enviando…') : '';
  return (
    <form style={{ ...columna, gap: 14 }} onSubmit={e => { e.preventDefault(); if (!falta) envio.hacer(async () => { await hacer.pedir(local.id, pedidos, nota.trim()); setNota(''); setSin([]); setElegido(null); }); }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: C.acentoTexto, flex: 'none' }}><Icono n="pin" s={20} /></span>
        <span style={{ flex: 1, minWidth: 0, font: texto(500, 16, 1.3), overflowWrap: 'anywhere' }}>{entrega.direccion}</span>
        <Boton onClick={() => setCambiando(true)} etiqueta={tr('Cambiar la dirección')} style={enlace}>{tr('Cambiar')}</Boton>
      </div>
      {!libres.length ? (
        <div>
          <div style={{ font: texto(600, 17, 1.35) }}>{ocupados.length ? tr('No hay otro comercio que llegue a tu casa') : tr('Todavía ningún comercio llega a tu casa')}</div>
          <Nota style={{ lineHeight: 1.4 }}>{tr('Cuando uno de la zona haga envíos, lo vas a ver acá.')}</Nota>
        </div>
      ) : (
        <>
          <section style={seccion}>
            <h3 style={sub}>{tr('¿Quién te lo lleva?')}</h3>
            <div role="radiogroup" aria-label={tr('Comercio')}>
              {libres.map((e, i) => (
                <Opcion key={e.id} elegida={local === e} primera={!i} onElegir={() => { envio.limpiar(); setElegido(e.id); }} detalle={<span style={{ font: texto(600, 16), color: C.texto }}>{e.precio ? fmt(e.precio) : tr('Gratis')}</span>}>
                  <span style={{ display: 'block', padding: '8px 0' }}>{e.nombre}
                    <span style={{ display: 'block', font: texto(400, 14, 1.4), color: C.gris }}>{[e.metros != null && aTantos(e.metros), e.minimo > 0 && tr('mínimo {0}', fmt(e.minimo)), e.nota].filter(Boolean).join(' · ')}</span>
                  </span>
                </Opcion>
              ))}
            </div>
          </section>
          <section style={seccion}>
            <h3 style={sub}>{tr('¿Qué pedís?')}</h3>
            <div>
              {items.map((it, i) => {
                const va = !sin.includes(it.id), precio = de && de[it.id];
                return (
                  <button key={it.id} type="button" role="checkbox" aria-checked={va} onClick={() => setSin(s => (va ? s.concat(it.id) : s.filter(x => x !== it.id)))}
                    style={{ width: '100%', minHeight: 50, padding: '6px 0', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
                    <span style={{ width: 24, height: 24, borderRadius: 7, flex: 'none', display: 'grid', placeItems: 'center', background: va ? C.acento : 'transparent', color: C.sobreAcento, border: va ? 'none' : `2px solid ${C.borde}` }}>{va && <Icono n="ok" s={16} w={3} />}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', font: texto(500, 16, 1.25), overflowWrap: 'anywhere' }}>{it.name}</span>
                      <span style={{ font: texto(400, 14, 1.35), color: C.gris }}>{cantidad(it.qty)} {unidad(it.unit)}</span>
                    </span>
                    {de && <span style={{ flex: 'none', font: texto(precio != null ? 600 : 400, precio != null ? 16 : 14), color: precio != null ? C.texto : C.gris }}>{precio != null ? fmt(precio * it.qty) : tr('a confirmar')}</span>}
                  </button>
                );
              })}
            </div>
            <Dato rotulo={tr('Algo que deba saber (opcional)')} value={nota} maxLength={200} onChange={e => setNota(e.target.value)} placeholder={tr('Timbre 2. Pago en efectivo.')} />
          </section>
          {local && (
            <section style={seccion}>
              <Fila izq={tr('Productos')} der={monto ? fmt(monto) : tr('a confirmar')} />
              <Fila izq={tr('Envío')} der={local.precio ? fmt(local.precio) : tr('Gratis')} />
              {monto > 0 && !aConfirmar && <Fila fuerte izq={tr('Total')} der={fmt(monto + local.precio)} />}
              {aConfirmar > 0 && <Nota style={{ lineHeight: 1.4 }}>{aConfirmar === 1 ? tr('Falta el precio de 1 producto: te lo confirma el comercio.') : tr('Falta el precio de {0} productos: te los confirma el comercio.', aConfirmar)}</Nota>}
            </section>
          )}
          {envio.aviso}
          <BotonConDato type="submit" falta={falta}>{local && tr('Pedir a {0}', local.nombre)}</BotonConDato>
          <Nota style={{ fontSize: 14, lineHeight: 1.4 }}>{tr('Le pagás al comercio cuando lo recibís. Cuando te lo entrega, se tacha de la lista y se suma al gasto. Solo ese comercio ve lo que pedís, tu dirección y tu teléfono. Los dos se borran cuando el pedido termina.')}</Nota>
        </>
      )}
    </form>
  );
}

// envios y pedidos: null mientras se buscan. items: lo que falta comprar.
export function Envios({ envios, pedidos, error, items, entrega, inicio, hacer, avisos }) {
  const activos = (pedidos || []).filter(enCurso), viejos = (pedidos || []).filter(p => !enCurso(p));
  if (error) return <Boton onClick={hacer.abrir} style={{ width: '100%', minHeight: 46, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>{tr('No pudimos traer los envíos. Reintentar')}</Boton>;
  return (
    <div style={{ ...columna, gap: 16 }}>
      {activos.map(p => <Pedido key={p.id} p={p} hacer={hacer} />)}
      {(activos.length > 0 || avisos.estado === 'prendido') && <Avisos avisos={avisos} para="casa" />}
      {!activos.length && viejos[0] && paraContar(viejos[0]) && <Pedido p={viejos[0]} hacer={hacer} />}
      {items.length > 0 ? (activos.length ? (
        <details>
          <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', listStyle: 'none', font: texto(600, 16) }}><span style={{ flex: 1 }}>{tr('Pedir a otro comercio')}</span><Icono n="abajo" s={20} /></summary>
          <Pedir envios={envios} items={items} entrega={entrega} inicio={inicio} ocupados={activos.map(p => p.comercio)} hacer={hacer} />
        </details>
      ) : <Pedir envios={envios} items={items} entrega={entrega} inicio={inicio} ocupados={NADA} hacer={hacer} />)
        : !activos.length && <Nota>{tr('No falta nada en la lista. Agregá lo que quieras pedir.')}</Nota>}
      {viejos.length > 0 && (
        <details>
          <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', listStyle: 'none', font: texto(600, 16) }}><span style={{ flex: 1 }}>{tr('Pedidos anteriores')}</span><Icono n="abajo" s={20} /></summary>
          {viejos.map(p => <Fila key={p.id} izq={<>{p.comercio}<span style={{ display: 'block', font: texto(400, 14, 1.35), color: C.gris }}>{estadoCasa(p)} · {hacePoco(p.creado_en)}</span></>} der={p.total != null && p.estado === 'entregado' ? enMoneda(p)(p.total + p.envio) : ''} />)}
        </details>
      )}
    </div>
  );
}

// El renglón de la pantalla Lista. pedido: el que hay que contar; sin él, invita a pedir.
export function AvisoEnvios({ pedido, nuevos, onAbrir }) {
  const fuerte = pedido || nuevos > 0;
  return (
    <button type="button" onClick={onAbrir} aria-haspopup="dialog"
      style={{ flex: 'none', width: '100%', minHeight: 48, padding: '6px 14px 6px 16px', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', borderRadius: 18, color: C.texto, background: fuerte ? C.acentoSuave : 'transparent' }}>
      <Icono n="moto" s={22} />
      <span style={{ flex: 1, minWidth: 0, font: texto(600, 15, 1.3), overflowWrap: 'anywhere' }}>{nuevos > 0 ? (nuevos === 1 ? tr('Tu comercio tiene 1 pedido nuevo') : tr('Tu comercio tiene {0} pedidos nuevos', nuevos)) : pedido ? pedido.comercio + ': ' + estadoCasa(pedido).replace(/^./, x => x.toLowerCase()) : tr('Pedir que te lo lleven')}</span>
      <span style={{ transform: 'rotate(-90deg)', flex: 'none' }}><Icono n="abajo" s={20} /></span>
    </button>
  );
}
