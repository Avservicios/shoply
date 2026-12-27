// La pestaña Envíos del panel de comercios: los pedidos que llegan y cuánto cobra por llevarlos.
import { useState } from 'react';
import { Boton, BotonConDato, BotonGrande, C, Elegir, Icono, Nota, Opcion, texto } from '../ui.jsx';
import { Avisos } from '../Avisos.jsx';
import { Dato, columna, enlace, useEnvio } from '../formulario.jsx';
import { cuantos } from '../Envios.jsx';
import { MOTIVOS, enCurso, enMoneda, estadoLocal, sumar } from '../../lib/envios.js';
import { aTantos, cantidad, fmt, hacePoco } from '../../lib/format.js';
import { escribirMonto, simbolo, tr, unidad } from '../../lib/idioma.js';

const liga = { display: 'inline-flex', alignItems: 'center', minHeight: 44, color: C.acentoTexto, font: texto(600, 15), textUnderlineOffset: 3, overflowWrap: 'anywhere' };

function Pedido({ p, hacer }) {
  const envio = useEnvio();
  const plata = enMoneda(p), { monto, sin } = sumar(p.items);
  const [total, setTotal] = useState(sin ? 0 : monto);
  const [rechazar, setRechazar] = useState(false);
  const [motivo, setMotivo] = useState('');
  const mover = (estado, ...mas) => envio.hacer(() => hacer.moverEnvio(p.id, estado, ...mas));
  return (
    <article style={{ border: `1px solid ${C.linea}`, borderRadius: 18, padding: '12px 14px', ...columna, gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <h4 style={{ flex: 1, margin: 0, font: texto(700, 18, 1.3) }}>{estadoLocal(p)}</h4>
        <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{hacePoco(p.creado_en)}</span>
      </div>
      <div>
        {p.items.map((i, k) => (
          <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'baseline', padding: '4px 0', font: texto(400, 16, 1.35) }}>
            <span style={{ flex: 'none', minWidth: 48, fontWeight: 600 }}>{cantidad(i.cantidad)} {unidad(i.unidad)}</span>
            <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{i.nombre}</span>
            {i.precio != null && <span style={{ flex: 'none' }}>{plata(i.precio * i.cantidad)}</span>}
          </div>
        ))}
      </div>
      {p.nota && <div style={{ font: texto(500, 16, 1.4), overflowWrap: 'anywhere' }}>{p.nota}</div>}
      <div>
        <a href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=18/${p.lat}/${p.lng}`} target="_blank" rel="noopener noreferrer" style={liga}>{p.direccion}</a>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 14px', font: texto(400, 15), color: C.gris }}>
          <span>{aTantos(p.metros)}</span><a href={'tel:' + p.telefono.replace(/[^\d+]/g, '')} style={liga}>{p.telefono}</a>
        </div>
      </div>
      {p.estado !== 'nuevo' && <div style={{ font: texto(700, 18, 1.35) }}>{tr('Cobrar {0}', plata(p.total + p.envio))}<span style={{ font: texto(400, 14), color: C.gris }}> · {tr('con {0} de envío', plata(p.envio))}</span></div>}
      {rechazar ? (
        <>
          <div role="radiogroup" aria-label={tr('Por qué no podés')}>{Object.entries(MOTIVOS).map(([id, t], i) => <Opcion key={id} elegida={motivo === id} primera={!i} onElegir={() => setMotivo(id)}>{tr(t)}</Opcion>)}</div>
          {envio.aviso}
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario onClick={() => setRechazar(false)} style={{ flex: 'none', width: 'auto' }}>{tr('Volver')}</BotonGrande>
            <BotonConDato falta={!motivo ? tr('Elegí el motivo') : envio.enviando ? tr('Guardando…') : ''} onClick={() => mover('rechazado', null, motivo)} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>{tr('Avisar que no')}</BotonConDato>
          </div>
        </>
      ) : p.estado === 'nuevo' ? (
        <form style={{ ...columna, gap: 8 }} onSubmit={e => { e.preventDefault(); if (total > 0) mover('aceptado', total); }}>
          <Dato rotulo={tr('Cuánto suman los productos')} inputMode="numeric" placeholder={simbolo()} value={total ? fmt(total) : ''} onChange={e => setTotal(escribirMonto(e.target.value))} />
          <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{tr('Sin el envío, que son {0}. La casa ve el total y puede cancelar antes de que salga.', plata(p.envio))}</Nota>
          {envio.aviso}
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario onClick={() => { envio.limpiar(); setRechazar(true); }} style={{ flex: 'none', width: 'auto', padding: '0 16px' }}>{tr('No puedo')}</BotonGrande>
            <BotonConDato type="submit" falta={!(total > 0) ? tr('Poné el total') : envio.enviando ? tr('Guardando…') : ''} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{tr('Aceptar')}</BotonConDato>
          </div>
        </form>
      ) : (
        <>
          {envio.aviso}
          <div style={{ display: 'flex', gap: 8 }}>
            {p.estado === 'aceptado' && <BotonGrande secundario onClick={() => { envio.limpiar(); setRechazar(true); }} style={{ flex: 'none', width: 'auto', padding: '0 16px' }}>{tr('No puedo')}</BotonGrande>}
            <BotonGrande disabled={envio.enviando} onClick={() => mover(p.estado === 'aceptado' ? 'en_camino' : 'entregado')} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{p.estado === 'aceptado' ? tr('Ya salió') : tr('Ya lo entregué')}</BotonGrande>
          </div>
        </>
      )}
    </article>
  );
}

const KM = [1, 2, 3, 5, 10];
function Configurar({ envio: e, onListo, onCancelar, hacer }) {
  const envio = useEnvio();
  const [precio, setPrecio] = useState(e ? e.precio : null);
  const [km, setKm] = useState(e ? Number(e.km) : 2);
  const [minimo, setMinimo] = useState(e ? e.minimo : 0);
  const [nota, setNota] = useState((e && e.nota) || '');
  const monto = f => ev => { envio.limpiar(); f(/\d/.test(ev.target.value) ? escribirMonto(ev.target.value) : null); };
  return (
    <form style={columna} onSubmit={async ev => { ev.preventDefault(); if (precio != null && await envio.hacer(() => hacer.configurarEnvio({ activo: true, precio, km, minimo: minimo || 0, nota: nota.trim() }))) onListo(); }}>
      <Dato rotulo={tr('Cuánto cobrás el envío')} inputMode="numeric" value={precio != null ? fmt(precio) : ''} onChange={monto(setPrecio)} placeholder={tr('Poné 0 si es gratis')} />
      <div><div style={{ font: texto(600, 15), marginBottom: 4 }}>{tr('Hasta cuántos kilómetros')}</div><Elegir nombre={tr('Hasta cuántos kilómetros')} valor={km} onElegir={setKm} lista={KM.map(k => [k, String(k)])} /></div>
      <Dato rotulo={tr('Compra mínima (opcional)')} inputMode="numeric" value={minimo ? fmt(minimo) : ''} onChange={monto(setMinimo)} />
      <Dato rotulo={tr('Horario y formas de pago (opcional)')} value={nota} maxLength={120} onChange={ev => setNota(ev.target.value)} placeholder={tr('De 9 a 13. Efectivo o transferencia.')} />
      {envio.aviso}
      <div style={{ display: 'flex', gap: 8 }}>
        <BotonGrande secundario onClick={onCancelar} style={{ flex: 'none', width: 'auto' }}>{tr('Cancelar')}</BotonGrande>
        <BotonConDato type="submit" falta={precio == null ? tr('Poné el precio') : envio.enviando ? tr('Guardando…') : ''} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>{e && e.activo ? tr('Guardar') : tr('Recibir pedidos')}</BotonConDato>
      </div>
    </form>
  );
}

export function EnviosLocal({ envio: e, pedidos, hacer, avisos }) {
  const envio = useEnvio();
  const [abierto, setAbierto] = useState(false);
  const activos = pedidos.filter(enCurso), viejos = pedidos.filter(p => !enCurso(p));
  const andando = e && e.activo;
  return (
    <div style={{ ...columna, gap: 14 }}>
      {activos.map(p => <Pedido key={p.id} p={p} hacer={hacer} />)}
      {!e && !abierto && (
        <>
          <div style={{ font: texto(400, 16, 1.45) }}>{tr('Llevá los pedidos con tu gente. Vos ponés cuánto cobrás el envío y hasta dónde llegás, y te pagan a vos cuando entregás.')}</div>
          <BotonGrande onClick={() => setAbierto(true)}><Icono n="moto" s={22} />{tr('Hacer envíos')}</BotonGrande>
        </>
      )}
      {andando && !activos.length && !abierto && (
        <div>
          <div style={{ font: texto(600, 17, 1.35) }}>{tr('No hay pedidos en curso')}</div>
          <Nota style={{ lineHeight: 1.4 }}>{tr('Un pedido sin respuesta vence a las 3 horas.')}</Nota>
        </div>
      )}
      {andando && !abierto && <Avisos avisos={avisos} para="comercio" />}
      {abierto && <Configurar envio={e} hacer={hacer} onListo={() => setAbierto(false)} onCancelar={() => setAbierto(false)} />}
      {e && !abierto && (
        <section style={{ borderTop: activos.length || andando ? `1px solid ${C.linea}` : 'none', paddingTop: activos.length || andando ? 10 : 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: texto(600, 16, 1.3) }}>{andando ? tr('Recibís pedidos') : tr('Envíos en pausa')}</div>
              <div style={{ font: texto(400, 15, 1.4), color: C.gris, overflowWrap: 'anywhere' }}>{[e.precio ? tr('Envío {0}', fmt(e.precio)) : tr('Envío gratis'), tr('hasta {0} km', cantidad(e.km)), e.minimo > 0 && tr('mínimo {0}', fmt(e.minimo)), e.nota].filter(Boolean).join(' · ')}</div>
            </div>
            <Boton onClick={() => { envio.limpiar(); setAbierto(true); }} etiqueta={tr('Cambiar los envíos')} style={enlace}>{tr('Cambiar')}</Boton>
          </div>
          {envio.aviso}
          {andando ? <Boton disabled={envio.enviando} onClick={() => envio.hacer(() => hacer.configurarEnvio({ ...e, activo: false }))} style={{ ...enlace, padding: 0, color: C.gris }}>{tr('Pausar')}</Boton>
            : <BotonGrande disabled={envio.enviando} onClick={() => envio.hacer(() => hacer.configurarEnvio({ ...e, activo: true }))} style={{ marginTop: 10 }}>{tr('Volver a recibir pedidos')}</BotonGrande>}
        </section>
      )}
      {viejos.length > 0 && (
        <details>
          <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', listStyle: 'none', font: texto(600, 16) }}><span style={{ flex: 1 }}>{tr('Terminados en los últimos 2 días')}</span><Icono n="abajo" s={20} /></summary>
          {viejos.map(p => (
            <div key={p.id} style={{ display: 'flex', gap: 12, alignItems: 'baseline', padding: '6px 0', font: texto(400, 16, 1.35) }}>
              <span style={{ flex: 1 }}>{estadoLocal(p)}<span style={{ display: 'block', font: texto(400, 14, 1.35), color: C.gris }}>{cuantos(p.items.length)} · {hacePoco(p.actualizado_en)}</span></span>
              {p.estado === 'entregado' && p.total != null && <span style={{ fontWeight: 600 }}>{enMoneda(p)(p.total + p.envio)}</span>}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
