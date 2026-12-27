// Panel para comercios (supabase/panel_comercios.sql): pedirlo, cargar precios, publicar ofertas, dar descuentos por puntos, llevar pedidos, responder reseñas y poner los datos.
import { useEffect, useRef, useState } from 'react';
import { RUBROS } from '../../lib/rubros.js';
import { fmt, haceCuanto, hastaCuando, hoyISO } from '../../lib/format.js';
import { Boton, BotonConDato, BotonGrande, BotonIcono, C, Campo, Chip, Chips, Elegir, Icono, Lista, Nota, Opcion, Puntaje, Seccion, texto } from '../ui.jsx';
import { Dato, columna, enlace, useEnvio } from '../formulario.jsx';
import { EnviosLocal } from './EnviosLocal.jsx';
import { escribirMonto, simbolo, tr, unidad as nombreUnidad } from '../../lib/idioma.js';

const opinion = { width: '100%', display: 'block', resize: 'none', border: `1px solid ${C.borde}`, borderRadius: 18, padding: '12px 14px', background: C.campo, boxShadow: C.hundido, color: C.texto, font: texto(400, 16, 1.35) };
const Rubro = ({ valor, onElegir }) => (
  <Lista rotulo={tr('Rubro')} valor={valor} onElegir={onElegir}>
    {!valor && <option value="">{tr('Elegí uno')}</option>}
    {Object.entries(RUBROS).map(([id, t]) => <option key={id} value={id}>{tr(t)}</option>)}
  </Lista>
);

// ─────────────── Pedirlo ───────────────
function Pedir({ rechazado, hacer }) {
  const envio = useEnvio();
  const [sitio, setSitio] = useState(null); // { pos, locales }
  const [local, setLocal] = useState(null); // id, o 'otro'
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [rubro, setRubro] = useState('');
  const falta = local === 'otro' && nombre.trim().length < 2 ? tr('Poné el nombre') : !rubro ? tr('Elegí el rubro') : contacto.replace(/\D/g, '').length < 6 ? tr('Poné un teléfono') : '';

  if (!sitio) {
    return (
      <div style={columna}>
        {rechazado && <div style={{ font: texto(600, 15, 1.4) }}>{tr('No pudimos confirmar que {0} sea tuyo. Podés volver a pedirlo.', rechazado)}</div>}
        <div style={{ font: texto(400, 16, 1.45) }}>{tr('Si tenés un negocio, cargá tus precios y ofertas para que los vean las casas de la zona, y respondé tus reseñas. Es gratis.')}</div>
        <Nota>{tr('Pedilo desde el local, así lo ubicamos en el mapa. Después te llamamos para confirmar que es tuyo.')}</Nota>
        {envio.aviso}
        <BotonGrande disabled={envio.enviando} onClick={() => envio.hacer(async () => {
          const s = await hacer.ubicar();
          setSitio(s);
          setLocal(s.locales.length ? null : 'otro');
        })}><Icono n="pin" s={22} />{envio.enviando ? tr('Buscando…') : tr('Estoy en mi local')}</BotonGrande>
      </div>
    );
  }
  return (
    <form style={columna} onSubmit={e => { e.preventDefault(); if (local && !falta) envio.hacer(() => hacer.pedir(sitio.pos, nombre.trim(), contacto.trim(), local === 'otro' ? null : local, rubro)); }}>
      {sitio.locales.length > 0 && (
        <div role="radiogroup" aria-label={tr('Tu local')}>
          <div style={{ font: texto(600, 16), marginBottom: 2 }}>{tr('¿Cuál es tu local?')}</div>
          {sitio.locales.map(l => [l.id, l.nombre, l.metros + ' m']).concat([['otro', tr('No está en la lista'), '']]).map(([id, n, m], i) => (
            <Opcion key={id} elegida={local === id} primera={!i} onElegir={() => setLocal(id)} detalle={m}>{n}</Opcion>
          ))}
        </div>
      )}
      {local === 'otro' && <Dato rotulo={tr('Nombre del local')} value={nombre} maxLength={60} onChange={e => setNombre(e.target.value)} placeholder={tr('Como lo conocen los vecinos')} />}
      <Rubro valor={rubro} onElegir={setRubro} />
      <Dato rotulo={tr('Teléfono para llamarte')} type="tel" inputMode="tel" autoComplete="tel" value={contacto} maxLength={40} onChange={e => setContacto(e.target.value)} />
      <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{tr('Lo ve solo quien revisa el pedido en Shoply.')}</Nota>
      {envio.aviso}
      <BotonConDato type="submit" falta={!local ? tr('Elegí tu local') : falta || (envio.enviando ? tr('Enviando…') : '')}>{tr('Pedir el panel')}</BotonConDato>
    </form>
  );
}

// ─────────────── Precios ───────────────
const NUEVO = { id: null, codigo: '', nombre: '', unidad: 'u', precio: '' };
function Precios({ precios, hacer }) {
  const envio = useEnvio();
  const [p, setP] = useState(NUEVO);
  const [filtro, setFiltro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const arriba = useRef(null), turno = useRef(0);
  const poner = x => { envio.limpiar(); setP(a => ({ ...a, ...x })); };
  const vencidos = precios.filter(x => x.vencido).length;
  const falta = p.nombre.trim().length < 2 ? tr('Poné el nombre') : !(Number(p.precio) > 0) ? tr('Poné el precio') : envio.enviando ? tr('Guardando…') : '';
  const visibles = precios.filter(x => x.nombre.toLowerCase().includes(filtro.trim().toLowerCase()));

  const leido = async codigo => {
    const ya = precios.find(x => x.codigo === codigo), t = ++turno.current;
    if (ya) { poner({ ...ya, precio: '' }); return; } // para poner el precio nuevo directamente
    poner({ codigo, unidad: 'u' });
    setBuscando(true);
    const nombre = await hacer.buscarNombre(codigo);
    if (t !== turno.current) return;
    setBuscando(false);
    if (nombre) setP(a => (a.codigo === codigo && !a.nombre.trim() ? { ...a, nombre } : a));
  };
  const vaciar = () => { turno.current++; setBuscando(false); setP(NUEVO); };

  return (
    <div style={columna}>
      {vencidos > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px 4px 14px', borderRadius: 18, background: C.acentoSuave }}>
          <span style={{ flex: 1, font: texto(500, 15, 1.35) }}>{vencidos === 1 ? tr('1 precio tiene más de 30 días y ya no se muestra.') : tr('{0} precios tienen más de 30 días y ya no se muestran.', vencidos)}</span>
          <Boton disabled={envio.enviando} onClick={() => envio.hacer(hacer.confirmarPrecios, tr('Listo, se muestran de nuevo.'))} style={{ ...enlace, color: C.texto, textDecoration: 'underline', textUnderlineOffset: 3 }}>{tr('Siguen iguales')}</Boton>
        </div>
      )}
      <form ref={arriba} style={{ ...columna, gap: 8 }} onSubmit={async e => {
        e.preventDefault();
        if (!falta && await envio.hacer(() => hacer.guardarPrecio({ ...p, nombre: p.nombre.trim(), precio: Number(p.precio) }), p.id ? tr('Precio actualizado.') : tr('Precio publicado.'))) vaciar();
      }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Campo etiqueta={tr('Producto')} placeholder={buscando ? tr('Buscando el nombre…') : tr('Producto')} value={p.nombre} maxLength={120} onChange={e => poner({ nombre: e.target.value })} style={{ flex: 1 }} />
          <BotonIcono n="codigo" onClick={() => hacer.escanear(leido)} etiqueta={tr('Escanear el código del producto')} style={{ background: C.fondo, color: C.acentoTexto }} />
        </div>
        {p.codigo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 16, font: texto(400, 15), color: C.gris }}>
            <span style={{ flex: 1 }}>{tr('Código {0}', p.codigo)}</span>
            <Boton onClick={() => poner({ codigo: '' })} etiqueta={tr('Quitar el código')} style={{ ...enlace, color: C.texto }}>{tr('Quitar')}</Boton>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Campo etiqueta={tr('Precio')} placeholder={simbolo() + ' ' + tr('Precio')} inputMode="numeric" value={p.precio ? fmt(p.precio) : ''} onChange={e => poner({ precio: escribirMonto(e.target.value) || '' })} style={{ flex: 1 }} />
          {!p.codigo && <div style={{ flex: 'none', width: 156 }}><Elegir nombre={tr('Se vende por')} valor={p.unidad} onElegir={unidad => poner({ unidad })} lista={[['u', nombreUnidad('u')], ['kg', 'kg'], ['L', 'L']]} /></div>}
        </div>
        {envio.aviso}
        <BotonConDato type="submit" falta={falta}>{p.id ? tr('Guardar cambios') : tr('Publicar precio')}</BotonConDato>
        {p.id && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Boton onClick={() => { envio.limpiar(); vaciar(); }} style={{ ...enlace, color: C.texto }}>{tr('Cancelar')}</Boton>
            <Boton disabled={envio.enviando} onClick={async () => { if (await envio.hacer(() => hacer.borrarPrecio(p.id), tr('Producto quitado.'))) vaciar(); }} style={{ ...enlace, color: C.error }}>{tr('Quitar producto')}</Boton>
          </div>
        )}
      </form>

      {!precios.length && <Nota>{tr('Los productos con código aparecen cuando alguien los escanea cerca. Los sueltos, como frutas o fiambres, se ven en la ficha de tu local.')}</Nota>}
      {precios.length > 10 && <Campo type="search" etiqueta={tr('Buscar en tus precios')} placeholder={tr('Buscar en tus precios')} value={filtro} onChange={e => setFiltro(e.target.value)} />}
      {precios.length > 0 && (
        <div>
          {visibles.map((x, i) => (
            <button key={x.id} type="button" aria-label={tr('Cambiar {0}, {1}', x.nombre, fmt(x.precio))} onClick={() => { envio.limpiar(); turno.current++; setBuscando(false); setP({ ...x, codigo: x.codigo || '', precio: String(Math.round(x.precio)) }); arriba.current.scrollIntoView({ block: 'nearest' }); }}
              style={{ width: '100%', minHeight: 54, padding: '6px 0', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', color: C.texto, borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{x.nombre}</span>
                <span style={{ font: texto(400, 14, 1.4), color: C.gris }}>{x.vencido ? tr('Vencido · ') : ''}{haceCuanto(x.actualizado_en)}</span>
              </span>
              <span style={{ font: texto(700, 16), flex: 'none', color: x.vencido ? C.gris : C.texto }}>{fmt(x.precio)}{x.unidad !== 'u' && <span style={{ fontWeight: 400 }}> / {x.unidad}</span>}</span>
              <span style={{ transform: 'rotate(-90deg)', color: C.gris }}><Icono n="abajo" s={18} /></span>
            </button>
          ))}
          {!visibles.length && <Nota>{tr('Ningún producto se llama así.')}</Nota>}
        </div>
      )}
    </div>
  );
}

// ─────────────── Ofertas ───────────────
const enDias = n => { const d = new Date(); return hoyISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
function Ofertas({ ofertas, hacer }) {
  const envio = useEnvio();
  const [t, setT] = useState('');
  const [dias, setDias] = useState(6);
  const quedan = 90 - t.length;
  const publicar = async e => {
    e.preventDefault();
    if (t.trim().length >= 5 && await envio.hacer(() => hacer.publicarOferta(t.trim(), enDias(dias)), tr('Oferta publicada.'))) setT('');
  };
  return (
    <div style={columna}>
      {ofertas.length >= 3 ? <Nota>{tr('Tenés 3 ofertas publicadas, que es el máximo. Para sumar otra, quitá una.')}</Nota> : (
        <form style={columna} onSubmit={publicar}>
          <label>
            <span style={{ display: 'block', font: texto(600, 15), marginBottom: 4 }}>{tr('¿Qué ofrecés?')}</span>
            <textarea value={t} onChange={e => { envio.limpiar(); setT(e.target.value); }} maxLength={90} rows={2} placeholder={tr('Tomate perita a mitad de precio')} style={opinion} />
          </label>
          {quedan <= 30 && <Nota style={{ fontSize: 14, lineHeight: 1.35 }}>{quedan === 1 ? tr('Queda 1 letra.') : tr('Quedan {0} letras.', quedan)}</Nota>}
          <Elegir nombre={tr('Cuánto dura')} valor={dias} onElegir={setDias} lista={[[0, tr('Hoy')], [2, tr('3 días')], [6, tr('7 días')], [29, tr('30 días')]]} />
          <Nota style={{ lineHeight: 1.35 }}>{tr('La ven las casas de la zona, {0}.', hastaCuando(enDias(dias)))}</Nota>
          <BotonConDato type="submit" falta={envio.enviando ? tr('Publicando…') : t.trim().length < 5 ? tr('Escribí la oferta') : ''}>{tr('Publicar oferta')}</BotonConDato>
        </form>
      )}
      {envio.aviso}
      {ofertas.length > 0 && (
        <div>
          {ofertas.map((o, i) => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16, 1.3), overflowWrap: 'anywhere' }}>{o.texto}</div>
                <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{o.oculta ? tr('Oculta: la denunciaron y la estamos revisando') : tr('Se ve {0}', hastaCuando(o.hasta))}</div>
              </div>
              <Boton disabled={envio.enviando} etiqueta={tr('Quitar la oferta {0}', o.texto)} onClick={() => hacer.confirmar(tr('¿Quitar esta oferta? Las casas dejan de verla.'), () => envio.hacer(() => hacer.quitarOferta(o.id), tr('Oferta quitada.')), { textoConfirmar: tr('Quitar'), textoCancelar: tr('Cancelar') })} style={{ ...enlace, color: C.gris }}>{tr('Quitar')}</Boton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────── Descuentos ───────────────
function Caja({ hacer }) {
  const envio = useEnvio();
  const [codigo, setCodigo] = useState('');
  const [hallado, setHallado] = useState(null); // { estado, titulo } o { estado: 'no' }
  const limpio = codigo.replace(/[^A-Z0-9]/g, '');
  const dice = hallado && {
    vale: hallado.titulo, no: tr('No encontramos ese código en tu local. Revisá que esté bien escrito.'),
    usado: tr('Ese código ya se usó {0}.', haceCuanto(hallado.usado_en)), vencido: tr('Ese código venció {0}.', haceCuanto(hallado.vence_en)),
  }[hallado.estado];
  return (
    <section style={{ ...columna, gap: 8 }}>
      <form style={{ ...columna, gap: 8 }} onSubmit={e => { e.preventDefault(); if (limpio.length === 6 && !envio.enviando) envio.hacer(async () => setHallado(await hacer.revisarCodigo(limpio) || { estado: 'no' })); }}>
        <span style={{ font: texto(600, 16) }}>{tr('Código del cliente')}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <Campo etiqueta={tr('Código del cliente')} placeholder="ABC 234" value={codigo} maxLength={9} autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onChange={e => { envio.limpiar(); setHallado(null); setCodigo(e.target.value.toUpperCase()); }} style={{ flex: 1, minWidth: 0, letterSpacing: 2 }} />
          <BotonGrande type="submit" secundario disabled={limpio.length !== 6 || envio.enviando} style={{ flex: 'none', width: 'auto', padding: '0 18px' }}>{tr('Revisar')}</BotonGrande>
        </div>
      </form>
      {hallado && <div role="status" style={{ font: texto(600, hallado.estado === 'vale' ? 18 : 15, 1.35), color: hallado.estado === 'vale' ? C.texto : C.error, overflowWrap: 'anywhere' }}>{dice}</div>}
      {envio.aviso}
      {hallado && hallado.estado === 'vale' && (
        <BotonGrande disabled={envio.enviando} onClick={async () => { if (await envio.hacer(() => hacer.usarCodigo(limpio), tr('Código usado. Hacele el descuento.'))) setCodigo(''); setHallado(null); }}>
          <Icono n="ok" s={22} />{envio.enviando ? tr('Guardando…') : tr('Aplicar el descuento')}
        </BotonGrande>
      )}
    </section>
  );
}

function DescuentosDelLocal({ descuentos, porUsar, hacer }) {
  const envio = useEnvio();
  const [abierto, setAbierto] = useState(false);
  const [t, setT] = useState('');
  const [puntos, setPuntos] = useState(100);
  const [cupo, setCupo] = useState(30);
  const crear = async e => {
    e.preventDefault();
    if (t.trim().length >= 5 && await envio.hacer(() => hacer.crearDescuento(t.trim(), puntos, cupo), tr('Descuento publicado.'))) { setT(''); setAbierto(false); }
  };
  return (
    <div style={{ ...columna, gap: 14 }}>
      {(descuentos.length > 0 || porUsar > 0) && <Caja hacer={hacer} />}
      {!descuentos.length && porUsar > 0 && <Nota>{tr('{0} Respetalos hasta que venzan.', porUsar === 1 ? tr('Queda 1 código sin usar.') : tr('Quedan {0} códigos sin usar.', porUsar))}</Nota>}
      {!descuentos.length && !porUsar && !abierto && <Nota>{tr('Ofrecé un descuento a cambio de puntos. La casa te muestra un código en la caja y vos lo revisás acá.')}</Nota>}
      {descuentos.length > 0 && (
        <section style={{ borderTop: `1px solid ${C.linea}`, paddingTop: 10 }}>
          <h3 style={{ margin: 0, font: texto(600, 16) }}>{tr('Tus descuentos')}</h3>
          {descuentos.map((d, i) => (
            <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: i ? `1px solid ${C.linea}` : 'none' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16, 1.3), overflowWrap: 'anywhere' }}>{d.titulo}</div>
                <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{tr('{0} puntos · este mes: {1} de {2} canjeados, {3} {4}', d.puntos, d.entregados, d.cupo, d.usados, d.usados === 1 ? tr('usado') : tr('usados'))}</div>
              </div>
              <Boton disabled={envio.enviando} etiqueta={tr('Quitar el descuento {0}', d.titulo)} onClick={() => hacer.confirmar(tr('¿Quitar "{0}"? Los códigos ya canjeados valen hasta que venzan: tenés que respetarlos.', d.titulo), () => envio.hacer(() => hacer.quitarDescuento(d.id), tr('Descuento quitado.')), { textoConfirmar: tr('Quitar'), textoCancelar: tr('Cancelar') })} style={{ ...enlace, color: C.gris }}>{tr('Quitar')}</Boton>
            </div>
          ))}
        </section>
      )}
      {envio.aviso}
      {abierto ? (
        <form style={columna} onSubmit={crear}>
          <Dato rotulo={tr('¿Qué descuento das?')} value={t} maxLength={60} onChange={e => { envio.limpiar(); setT(e.target.value); }} placeholder={tr('10% en fiambres')} />
          <div><div style={{ font: texto(600, 15), marginBottom: 4 }}>{tr('Cuántos puntos cuesta')}</div><Elegir nombre={tr('Cuántos puntos cuesta')} valor={puntos} onElegir={setPuntos} lista={[50, 100, 200, 400].map(n => [n, String(n)])} /></div>
          <Nota style={{ lineHeight: 1.35 }}>{tr('Una compra suma entre 11 y 30 puntos.')}</Nota>
          <div><div style={{ font: texto(600, 15), marginBottom: 4 }}>{tr('Cuántos das por mes, como máximo')}</div><Elegir nombre={tr('Cuántos por mes')} valor={cupo} onElegir={setCupo} lista={[10, 30, 100, 300].map(n => [n, String(n)])} /></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario onClick={() => setAbierto(false)} style={{ flex: 'none', width: 'auto' }}>{tr('Cancelar')}</BotonGrande>
            <BotonConDato type="submit" falta={envio.enviando ? tr('Publicando…') : t.trim().length < 5 ? tr('Escribí el descuento') : ''} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>{tr('Publicar')}</BotonConDato>
          </div>
        </form>
      ) : descuentos.length >= 3 ? <Nota>{tr('Podés tener 3 a la vez. Para sumar otro, quitá uno.')}</Nota>
        : <BotonGrande secundario={descuentos.length > 0} onClick={() => { envio.limpiar(); setAbierto(true); }}><Icono n="mas" s={22} />{tr('Nuevo descuento')}</BotonGrande>}
    </div>
  );
}

// ─────────────── Reseñas ───────────────
function Resena({ r, primera, hacer }) {
  const envio = useEnvio();
  const [abierta, setAbierta] = useState(false);
  const [t, setT] = useState('');
  const igual = t.trim() === (r.respuesta || '');
  return (
    <article style={{ borderTop: primera ? 'none' : `1px solid ${C.linea}`, padding: '4px 0 10px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <Puntaje valor={r.puntaje} />
        <span style={{ flex: 1, font: texto(400, 14), color: C.gris }}>{haceCuanto(r.creada_en)}</span>
        {!abierta && <Boton onClick={() => { envio.limpiar(); setT(r.respuesta || ''); setAbierta(true); }} style={enlace}>{r.respuesta ? tr('Cambiar respuesta') : tr('Responder')}</Boton>}
      </div>
      <div style={{ font: texto(400, 16, 1.4), overflowWrap: 'anywhere', color: r.texto ? C.texto : C.gris }}>{r.texto || tr('Sin comentario.')}</div>
      {!abierta && r.respuesta && <div style={{ font: texto(400, 15, 1.4), marginTop: 6, overflowWrap: 'anywhere' }}><strong style={{ fontWeight: 600 }}>{tr('Tu respuesta: ')}</strong>{r.respuesta}</div>}
      {envio.aviso}
      {abierta && (
        <form style={{ ...columna, gap: 8, marginTop: 8 }} onSubmit={async e => { e.preventDefault(); if (!igual && await envio.hacer(() => hacer.responder(r.id, t.trim()))) setAbierta(false); }}>
          <textarea value={t} onChange={e => setT(e.target.value)} maxLength={300} rows={3} aria-label={tr('Tu respuesta')} placeholder={tr('La ven todos los que miran tus reseñas')} style={opinion} />
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario onClick={() => setAbierta(false)} style={{ flex: 'none', width: 'auto' }}>{tr('Cancelar')}</BotonGrande>
            <BotonConDato type="submit" falta={envio.enviando ? tr('Guardando…') : igual ? (r.respuesta ? tr('Sin cambios') : tr('Escribí la respuesta')) : ''} style={{ flex: 1, width: 'auto', padding: '0 8px', font: texto(600, 16, 1.2) }}>{t.trim() ? tr('Responder') : tr('Borrar respuesta')}</BotonConDato>
          </div>
        </form>
      )}
    </article>
  );
}

// ─────────────── Datos ───────────────
function Datos({ ficha, rubro, nombre, hacer }) {
  const envio = useEnvio();
  const inicial = { telefono: '', horario: '', direccion: '', rubro, ...Object.fromEntries(Object.entries(ficha || {}).filter(([, v]) => v)) };
  const [f, setF] = useState(inicial);
  const poner = k => e => { envio.limpiar(); const v = e.target.value; setF(a => ({ ...a, [k]: v })); };
  const igual = Object.keys(inicial).every(k => f[k].trim() === inicial[k]);
  return (
    <form style={columna} onSubmit={e => { e.preventDefault(); if (!igual) envio.hacer(() => hacer.guardarFicha(f), tr('Datos guardados.')); }}>
      <Nota>{tr('Los ven las casas que tienen tu local entre sus comercios.')}</Nota>
      <Rubro valor={f.rubro} onElegir={v => { envio.limpiar(); setF(a => ({ ...a, rubro: v })); }} />
      <Dato rotulo={tr('Teléfono o WhatsApp')} type="tel" inputMode="tel" value={f.telefono} maxLength={40} onChange={poner('telefono')} />
      <Dato rotulo={tr('Horario')} value={f.horario} maxLength={120} onChange={poner('horario')} placeholder={tr('Lunes a sábado de 8 a 20')} />
      <Dato rotulo={tr('Dirección')} value={f.direccion} maxLength={120} onChange={poner('direccion')} />
      {envio.aviso}
      {!igual && <BotonConDato type="submit" falta={envio.enviando ? tr('Guardando…') : ''}>{tr('Guardar datos')}</BotonConDato>}
      <Boton onClick={() => hacer.confirmar(tr('¿Dejar el panel de {0}? Se borran tus precios, ofertas, descuentos, envíos, datos y respuestas. Las reseñas quedan.', nombre), () => envio.hacer(hacer.dejar), { textoConfirmar: tr('Dejar'), textoCancelar: tr('Cancelar') })}
        style={{ ...enlace, color: C.gris, alignSelf: 'center' }}>{tr('Dejar el panel')}</Boton>
    </form>
  );
}

function Panel({ c, desdeAviso, avisos, pedidos, nuevos, abierta, hacer }) {
  const [vista, setVista] = useState(nuevos || desdeAviso ? 'envios' : 'precios');
  // con un pedido esperando abre ahí, sin sacar a nadie de lo que está haciendo
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (nuevos && !abierta) setVista('envios'); }, [nuevos, abierta]);
  useEffect(() => { if (desdeAviso) setVista('envios'); }, [desdeAviso]);
  const sinResponder = c.resenas.filter(r => !r.respuesta).length;
  const promedio = c.resenas.length ? c.resenas.reduce((a, r) => a + r.puntaje, 0) / c.resenas.length : 0;
  return (
    <div style={{ ...columna, gap: 12 }}>
      <div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 12px' }}>
          <h3 style={{ margin: 0, font: texto(700, 19, 1.25), overflowWrap: 'anywhere' }}>{c.nombre}</h3>
          {c.resenas.length > 0 && <Puntaje valor={promedio} cuantas={c.resenas.length} />}
        </div>
        <Nota style={{ lineHeight: 1.35 }}>{c.casas ? tr('{0} casas te tienen entre sus comercios.', c.casas) : tr('Cuando 3 casas te agreguen, vas a ver acá cuántas son.')}</Nota>
      </div>
      <Chips>
        {[['precios', tr('Precios')], ['envios', nuevos ? tr('Envíos ({0})', nuevos) : tr('Envíos')], ['ofertas', tr('Ofertas')], ['descuentos', tr('Descuentos')], ['resenas', tr('Reseñas')], ['datos', tr('Datos')]].map(([id, t]) => (
          <Chip key={id} activo={vista === id} aria-pressed={vista === id} onClick={e => { setVista(id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }} style={vista === id ? undefined : { background: C.fondo }}>{t}</Chip>
        ))}
      </Chips>
      {vista === 'precios' && <Precios precios={c.precios} hacer={hacer} />}
      {vista === 'ofertas' && <Ofertas ofertas={c.ofertas} hacer={hacer} />}
      {vista === 'descuentos' && <DescuentosDelLocal descuentos={c.descuentos} porUsar={c.por_usar} hacer={hacer} />}
      {vista === 'envios' && <EnviosLocal avisos={avisos} envio={c.envio} pedidos={pedidos} hacer={hacer} />}
      {vista === 'resenas' && (c.resenas.length
        ? <div>{sinResponder > 0 && <Nota>{sinResponder === 1 ? tr('Te queda 1 sin responder.') : tr('Te quedan {0} sin responder.', sinResponder)}</Nota>}{c.resenas.map((r, i) => <Resena key={r.id} r={r} primera={!i} hacer={hacer} />)}</div>
        : <Nota>{tr('Todavía no tenés reseñas. Las escriben las casas que compraron en tu local.')}</Nota>)}
      {vista === 'datos' && <Datos ficha={c.ficha} rubro={c.rubro} nombre={c.nombre} hacer={hacer} />}
    </div>
  );
}

export function MiComercio({ desdeAviso, seccion, comercio: c, pedidos, avisos, hacer }) {
  const envio = useEnvio();
  const estado = c ? c.estado : '', nuevos = pedidos.filter(p => p.estado === 'nuevo').length;
  return (
    <Seccion {...seccion} titulo={tr('Mi comercio')} resumen={nuevos ? (nuevos === 1 ? tr('1 pedido nuevo') : tr('{0} pedidos nuevos', nuevos)) : estado === 'aprobado' ? tr('Activo') : estado === 'pendiente' ? tr('En revisión') : tr('Sumalo')}>
      {estado === 'aprobado' && <Panel c={c} desdeAviso={desdeAviso} avisos={avisos} pedidos={pedidos} nuevos={nuevos} abierta={seccion.abierta} hacer={hacer} />}
      {estado === 'pendiente' && (
        <div style={columna}>
          <div style={{ font: texto(600, 17, 1.35), overflowWrap: 'anywhere' }}>{tr('Estamos revisando {0}', c.nombre)}</div>
          <Nota>{tr('Te vamos a llamar al {0} para confirmar que es tuyo. Cuando esté listo, el panel aparece acá.', c.contacto)}</Nota>
          {envio.aviso}
          <BotonGrande secundario disabled={envio.enviando} onClick={() => envio.hacer(hacer.dejar)}>{tr('Cancelar el pedido')}</BotonGrande>
        </div>
      )}
      {(!c || estado === 'rechazado') && <Pedir rechazado={c && c.nombre} hacer={hacer} />}
    </Seccion>
  );
}

// ─────────────── Solo para administradores ───────────────
export function PedidosComercios({ seccion, pendientes, hacer }) {
  const envio = useEnvio();
  const [lista, setLista] = useState(null);
  const [denunciadas, setDenunciadas] = useState([]);
  const [falla, setFalla] = useState(false);
  const traer = () => { setFalla(false); return Promise.all([hacer.solicitudes(), hacer.denunciadas()]).then(([p, d]) => { setLista(p); setDenunciadas(d); }, e => { console.error('[pedidos]', e); setFalla(true); }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (seccion.abierta) { envio.limpiar(); traer(); } }, [seccion.abierta]);
  const resolver = (p, si, listo) => envio.hacer(async () => { await hacer.resolver(p.id, si); await traer(); }, listo);
  const mirar = (o, quitar, listo) => envio.hacer(async () => { await hacer.resolverOferta(o.id, quitar); await traer(); }, listo);
  const grupo = (titulo, filas, acciones) => filas.length > 0 && (
    <section>
      <h3 style={{ margin: '4px 0 0', font: texto(600, 16) }}>{titulo}</h3>
      {filas.map((p, i) => (
        <div key={p.id} style={{ borderTop: i ? `1px solid ${C.linea}` : 'none', padding: '8px 0' }}>
          <div style={{ font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{p.nombre}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 16px', font: texto(400, 15), color: C.gris }}>
            <a href={'tel:' + p.contacto.replace(/[^\d+]/g, '')} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: C.acentoTexto, fontWeight: 600 }}>{p.contacto}</a>
            <a href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=18/${p.lat}/${p.lng}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: C.acentoTexto, fontWeight: 600 }}>{tr('Ver en el mapa')}</a>
            <span>{haceCuanto(p.pedido_en)}</span>
          </div>
          {acciones(p)}
        </div>
      ))}
    </section>
  );
  const l = lista || [];
  return (
    <Seccion {...seccion} titulo={tr('Pedidos de comercios')} resumen={pendientes ? pendientes + (pendientes === 1 ? tr(' nuevo') : tr(' nuevos')) : tr('Ninguno nuevo')}>
      <div style={columna}>
        <Nota>{tr('Antes de aprobar, llamá o pasá por el local para confirmar que es de quien lo pide.')}</Nota>
        {envio.aviso}
        {!lista && !falla && <Nota>{tr('Buscando pedidos…')}</Nota>}
        {falla && <Boton onClick={traer} style={{ minHeight: 46, borderRadius: 18, background: C.fondo, font: texto(600, 15) }}>{tr('No pudimos traer los pedidos. Reintentar')}</Boton>}
        {lista && !l.length && !denunciadas.length && <div style={{ font: texto(600, 16) }}>{tr('No hay pedidos.')}</div>}
        {grupo(tr('Para revisar'), l.filter(p => p.estado === 'pendiente'), p => (
          <div style={{ display: 'flex', gap: 8 }}>
            <BotonGrande secundario disabled={envio.enviando} onClick={() => hacer.confirmar(tr('¿Rechazar el pedido de {0}?', p.nombre), () => resolver(p, false, tr('Pedido rechazado.')), { textoConfirmar: tr('Rechazar'), textoCancelar: tr('Cancelar') })} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{tr('Rechazar')}</BotonGrande>
            <BotonGrande disabled={envio.enviando} onClick={() => hacer.confirmar(tr('¿Confirmaste que {0} es de quien lo pide?', p.nombre), () => resolver(p, true, tr('{0} ya tiene su panel.', p.nombre)), { textoConfirmar: tr('Sí, aprobar'), textoCancelar: tr('Todavía no') })} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{tr('Aprobar')}</BotonGrande>
          </div>
        ))}
        {denunciadas.length > 0 && (
          <section>
            <h3 style={{ margin: '4px 0 0', font: texto(600, 16) }}>{tr('Ofertas denunciadas')}</h3>
            {denunciadas.map((o, i) => (
              <div key={o.id} style={{ borderTop: i ? `1px solid ${C.linea}` : 'none', padding: '8px 0' }}>
                <div style={{ font: texto(500, 16, 1.35), overflowWrap: 'anywhere' }}>{o.texto}</div>
                <div style={{ font: texto(400, 15, 1.35), color: C.gris, margin: '2px 0 8px' }}>{o.nombre} · {o.denuncias === 1 ? tr('1 denuncia') : tr('{0} denuncias', o.denuncias)}{o.oculta ? tr(' · oculta') : ''}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <BotonGrande secundario disabled={envio.enviando} onClick={() => mirar(o, false, tr('La oferta sigue publicada.'))} style={{ flex: 1, width: 'auto', padding: '0 8px' }}>{tr('Está bien')}</BotonGrande>
                  <BotonGrande secundario disabled={envio.enviando} onClick={() => hacer.confirmar(tr('¿Quitar la oferta de {0}?', o.nombre), () => mirar(o, true, tr('Oferta quitada.')), { textoConfirmar: tr('Quitar'), textoCancelar: tr('Cancelar') })} style={{ flex: 1, width: 'auto', padding: '0 8px', color: C.error }}>{tr('Quitar oferta')}</BotonGrande>
                </div>
              </div>
            ))}
          </section>
        )}
        {grupo(tr('Con panel'), l.filter(p => p.estado === 'aprobado'), p => (
          <Boton disabled={envio.enviando} etiqueta={tr('Quitar el panel de {0}', p.nombre)} onClick={() => hacer.confirmar(tr('¿Quitarle el panel a {0}? Se borran sus precios, ofertas, descuentos, envíos, datos y respuestas.', p.nombre), () => resolver(p, false, tr('Panel quitado.')), { textoConfirmar: tr('Quitar'), textoCancelar: tr('Cancelar') })} style={{ ...enlace, padding: 0, color: C.gris }}>{tr('Quitar panel')}</Boton>
        ))}
      </div>
    </Seccion>
  );
}
