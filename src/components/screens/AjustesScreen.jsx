import { useState } from 'react';
import { MODOS, TEMAS, cambiarApariencia, useApariencia } from '../../lib/tema.js';
import { Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Elegir, Seccion, Encabezado, Icono, InsigniaCat, Lista, Nota, Puntaje, Subtitulo, Tarjeta, Titulo, alto, texto } from '../ui.jsx';
import { fmt } from '../../lib/format.js';
import { IDIOMAS, cambiarIdioma, idiomaActual, listaMonedas, pasoPresupuesto, simbolo, tr } from '../../lib/idioma.js';

const fila = i => ({ display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, borderTop: i ? `1px solid ${C.linea}` : 'none' });

function Quitar({ que, onClick }) {
  return <Boton onClick={onClick} etiqueta={tr('Quitar {0}', que)} style={{ minHeight: 48, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>{tr('Quitar')}</Boton>;
}

function Nuevo({ valor, onCambio, onCrear, placeholder }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onCrear(); }} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
      <Campo value={valor} onChange={onCambio} placeholder={placeholder} style={{ flex: 1 }} />
      <button type="submit" style={{ minHeight: 46, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer', boxShadow: C.relieve }}>{tr('Crear')}</button>
    </form>
  );
}

// Miniatura con los colores reales del tema: las variables se resuelven por los data-* de cada tarjeta.
function MiniTema({ id }) {
  return (
    <span aria-hidden="true" data-tema={id} data-modo={document.documentElement.dataset.modo} className="mini-tema"
      style={{ display: 'block', height: 76, borderRadius: 14, overflow: 'hidden', background: C.fondo, border: `1px solid ${C.borde}` }}>
      <span style={{ display: 'block', height: 24, background: C.cab, borderRadius: id === 'shoply' ? '0 0 12px 12px' : 0 }} />
      {id === 'shoply' ? (
        <span style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '8px 10px' }}>
          {[0, 1].map(i => <span key={i} style={{ display: 'block', height: 14, borderRadius: 7, background: i ? C.tarjeta : C.acento }} />)}
        </span>
      ) : (
        <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: '8px 10px' }}>
          {['#81c784', C.acento].map(c => <span key={c} style={{ height: 34, borderRadius: 9, background: c }} />)}
        </span>
      )}
    </span>
  );
}

function Apariencia(ventana) {
  const { tema, modo } = useApariencia();
  return (
    <Seccion {...ventana} titulo={tr('Apariencia')} resumen={TEMAS.find(([id]) => id === tema)[1] + ', ' + tr(MODOS.find(([id]) => id === modo)[1]).toLowerCase()}>
      <div role="group" aria-label={tr('Tema')} style={{ display: 'flex', gap: 10 }}>
        {TEMAS.map(([id, nombre]) => (
          <button key={id} type="button" aria-pressed={tema === id} onClick={() => cambiarApariencia({ tema: id })}
            style={{ flex: 1, minWidth: 0, padding: 8, borderRadius: 20, cursor: 'pointer', color: C.texto, border: `2px solid ${tema === id ? C.acentoTexto : C.linea}` }}>
            <MiniTema id={id} />
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, paddingTop: 4, font: texto(600, 16) }}>
              {tema === id && <Icono n="ok" s={18} w={3} />}{nombre}
            </span>
          </button>
        ))}
      </div>
      <div role="group" aria-label={tr('Modo')} style={{ display: 'flex', gap: 4, marginTop: 12, padding: 4, borderRadius: 20, background: C.fondo }}>
        {MODOS.map(([id, nombre]) => (
          <Boton key={id} aria-pressed={modo === id} onClick={() => cambiarApariencia({ modo: id })}
            style={{ flex: 1, minHeight: 46, borderRadius: 16, font: texto(600, 15), background: modo === id ? C.activo : 'transparent', color: modo === id ? C.sobreActivo : C.texto }}>{tr(nombre)}</Boton>
        ))}
      </div>
    </Seccion>
  );
}

function Idioma({ moneda, onMoneda, ...ventana }) {
  const idioma = idiomaActual(), [falla, setFalla] = useState(false);
  return (
    <Seccion {...ventana} titulo={tr('Idioma y moneda')} resumen={IDIOMAS.find(([id]) => id === idioma)[1] + ', ' + moneda}>
      <div style={{ font: texto(600, 15), marginBottom: 4 }}>{tr('Idioma')}</div>
      <Elegir nombre={tr('Idioma')} valor={idioma} onElegir={id => { setFalla(false); cambiarIdioma(id).catch(e => { console.error('[idioma]', e); setFalla(true); }); }} lista={IDIOMAS} />
      {falla && <div role="alert" style={{ font: texto(600, 15, 1.35), color: C.error, marginTop: 6 }}>{tr('No pudimos cargar ese idioma. Revisá la conexión y probá de nuevo.')}</div>}
      <Nota style={{ fontSize: 14, lineHeight: 1.35, margin: '6px 0 12px' }}>{tr('Cambia solo en este teléfono. Lo que escribe cada persona no se traduce.')}</Nota>
      <Lista rotulo={tr('Moneda de la casa')} valor={moneda} onElegir={onMoneda}>
        {listaMonedas().map(m => <option key={m.id} value={m.id}>{m.nombre} ({m.simbolo})</option>)}
      </Lista>
      <Nota style={{ fontSize: 14, lineHeight: 1.35, marginTop: 6 }}>{tr('Vale para todos los miembros de la casa.')}</Nota>
    </Seccion>
  );
}

export default function AjustesScreen({
  abierta, onAbrir,
  catsResumen, catsEdit, newCat, onNewCat, onAddCat,
  storesResumen, storesEdit, storesError, newStore, onNewStore, onAddStore,
  budgetInput, onBudgetType, onBudgetBlur, onBudgetUp, onBudgetDown,
  miembrosResumen, onAbrirMiembros, miembros, miembrosError,
  invitando, inviteMsg, onInvitar, onSalir,
  comparte, comparteError, onParticipar, comerciosUbicar, puntos, onPuntos, canje, comercio, extra, moneda, onMoneda,
}) {
  const seccion = (id, alAbrir) => ({
    abierta: abierta === id,
    onAbrir: () => { if (alAbrir) alAbrir(); onAbrir(id); },
    onCerrar: () => onAbrir(null),
  });
  return (
    <>
      <Encabezado><Titulo>{tr('Ajustes')}</Titulo></Encabezado>
      <Cuerpo>
        <Tarjeta style={{ padding: `${alto(8, 1.6, 16)} 18px ${alto(10, 1.8, 18)}` }}>
          <Subtitulo>{tr('Presupuesto por compra')}</Subtitulo>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
            <BotonIcono n="menos" lado={48} onClick={onBudgetDown} etiqueta={tr('Bajar {0}', fmt(pasoPresupuesto()))} style={{ background: C.fondo }} />
            <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 0, bottom: 0, display: 'flex', alignItems: 'center', font: texto(600, 20), color: C.gris }}>{simbolo()}</span>
              <Campo etiqueta={tr('Presupuesto por compra')} value={budgetInput} onChange={onBudgetType} onBlur={onBudgetBlur} inputMode="numeric"
                style={{ padding: `0 8px 0 ${22 + simbolo().length * 12}px`, font: texto(700, 24, 1.2), fontSize: 'clamp(18px, 5.6vw, 24px)' }} />
            </div>
            <BotonIcono n="mas" lado={48} onClick={onBudgetUp} etiqueta={tr('Subir {0}', fmt(pasoPresupuesto()))} style={{ background: C.acentoSuave, color: C.acentoTexto }} />
          </div>
        </Tarjeta>

        {puntos && (
          <Seccion {...seccion('puntos', onPuntos)} titulo={tr('Mis puntos')} resumen={tr('{0} puntos', puntos.total)}>
            <div style={{ font: texto(700, 32, 1.15), letterSpacing: '-0.5px' }}>{tr('{0} puntos', puntos.total)}</div>
            {canje}
            {canje && <h3 style={{ margin: 0, font: texto(600, 17, 1.3) }}>{tr('Cómo sumar')}</h3>}
            <div style={{ margin: '10px 0 4px', padding: '4px 14px', borderRadius: 18, background: C.fondo, boxShadow: C.hundido }}>
              {[[tr('Cerrar una compra'), '10'], [tr('Cada producto, hasta 20'), '1'], [tr('Primera reseña de un comercio'), '5']].map(([que, n], i) => (
                <div key={que} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: i ? `1px solid ${C.linea}` : 'none', font: texto(400, 15) }}>
                  <span>{que}</span><span style={{ fontWeight: 600, flex: 'none' }}>+{n}</span>
                </div>
              ))}
            </div>
            <Nota style={{ fontSize: 14 }}>{tr('Cuentan hasta 3 compras y 3 reseñas por día.')}</Nota>
            <div style={{ marginTop: 12 }}>
              {canje && puntos.movimientos.length > 0 && <h3 style={{ margin: 0, font: texto(600, 17, 1.3) }}>{tr('Movimientos')}</h3>}
              {puntos.movimientos.map((m, i) => (
                <div key={i} style={fila(i)}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{m.titulo}</div>
                    <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{m.fecha}</div>
                  </div>
                  <span style={{ font: texto(700, 17), flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{m.puntos > 0 ? '+' : '−'}{Math.abs(m.puntos)}</span>
                </div>
              ))}
              {!puntos.movimientos.length && <Nota>{tr('Todavía no tenés puntos. Cerrá una compra para empezar.')}</Nota>}
            </div>
          </Seccion>
        )}

        <Idioma {...seccion('idioma')} moneda={moneda} onMoneda={onMoneda} />
        {extra && extra(seccion)}

        <Apariencia {...seccion('apariencia')} />

        <Seccion {...seccion('sumar')} titulo={tr('Sumar a alguien')}>
          <div style={{ font: texto(400, 15, 1.5), color: C.gris, margin: '0 0 12px' }}>{tr('Generá un link para invitar a otra persona a esta casa. Sirve una sola vez.')}</div>
          <BotonGrande onClick={onInvitar} disabled={invitando} style={{ opacity: invitando ? 0.6 : 1 }}>{invitando ? tr('Generando…') : tr('Generar y copiar link')}</BotonGrande>
          {inviteMsg && <div role="status" style={{ font: texto(500, 15, 1.5), marginTop: 12, overflowWrap: 'anywhere' }}>{inviteMsg}</div>}
        </Seccion>

        <Seccion {...seccion('miembros', onAbrirMiembros)} titulo={tr('Miembros de la casa')} resumen={miembrosResumen}>
          {(miembros || []).map((m, i) => (
            <div key={m.email} style={{ ...fila(i), padding: '8px 0' }}>
              <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: '50%', background: C.activo, color: C.sobreActivo, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', font: texto(600, 15) }}>{m.initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16), overflowWrap: 'anywhere' }}>{m.email}{m.soyYo && tr(' (vos)')}</div>
                <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{m.detalle}</div>
              </div>
            </div>
          ))}
          {(miembrosError || !miembros) && <div style={{ font: texto(400, 15, 1.5), color: C.gris }}>{miembrosError || tr('Cargando…')}</div>}
        </Seccion>

        <Seccion {...seccion('cats')} titulo={tr('Categorías')} resumen={catsResumen}>
          {catsEdit.map((c, i) => (
            <div key={c.name} style={fila(i)}>
              <InsigniaCat nombre={c.name} color={c.color} iniciales={c.initials} lado={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16), overflowWrap: 'anywhere' }}>{c.name}</div>
                <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{c.countLabel}</div>
              </div>
              <Quitar que={c.name} onClick={c.onDelete} />
            </div>
          ))}
          <Nuevo valor={newCat} onCambio={onNewCat} onCrear={onAddCat} placeholder={tr('Nueva categoría')} />
        </Seccion>

        <Seccion {...seccion('stores')} titulo={tr('Comercios')} resumen={storesResumen}>
          {!storesEdit.length && <Nota>{tr('Agregá los negocios donde comprás. Vas a poder comparar sus precios y, al cerrar una compra, puntuarlos.')}</Nota>}
          {storesEdit.map((s, i) => (
            <div key={s.name} style={fila(i)}>
              {s.onResenas ? (
                <button type="button" onClick={s.onResenas} aria-label={tr('Reseñas de {0}', s.name)} style={{ flex: 1, minWidth: 0, minHeight: 62, padding: '8px 0', textAlign: 'left', cursor: 'pointer', color: C.texto }}>
                  <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{s.name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 2, color: s.puntaje ? C.texto : C.gris }}>
                    {s.puntaje ? <Puntaje valor={s.puntaje.promedio} cuantas={s.puntaje.cantidad} /> : <span style={{ font: texto(400, 14) }}>{tr('Sin reseñas')}</span>}
                    <span style={{ transform: 'rotate(-90deg)', color: C.gris }}><Icono n="abajo" s={16} /></span>
                  </span>
                </button>
              ) : <div style={{ flex: 1, minWidth: 0, font: texto(600, 16), overflowWrap: 'anywhere' }}>{s.name}</div>}
              <Quitar que={s.name} onClick={s.onDelete} />
            </div>
          ))}
          {storesError && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginTop: 8 }}>{storesError}</div>}
          <Nuevo valor={newStore} onCambio={onNewStore} onCrear={onAddStore} placeholder={tr('Nuevo comercio')} />
        </Seccion>

        {comparte != null && (
          <Seccion {...seccion('comunidad')} titulo={tr('Precios compartidos')} resumen={comparte ? tr('Participás') : tr('No participás')}>
            <div style={{ font: texto(400, 15, 1.45), color: C.gris }}>
              {tr('Al escanear un producto ves dónde está más barato cerca, y los precios que cargás con código de barras los ven las otras casas que participan.')}
            </div>
            <div style={{ font: texto(400, 15, 1.45), color: C.gris, marginTop: 8 }}>{tr('Se comparten el producto, el precio, el comercio, su ubicación y la fecha. Nunca tu nombre, tu mail, tu lista ni tus gastos.{0}', comparte && tr(' Si dejás de participar, se borran los precios que compartió tu casa.'))}</div>
            {comparteError && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginTop: 8 }}>{comparteError}</div>}
            <BotonGrande secundario={comparte} onClick={onParticipar} style={{ marginTop: 12 }}>{comparte ? tr('Dejar de participar') : tr('Participar')}</BotonGrande>
            {comparte && (
              <div style={{ marginTop: 12 }}>
                {comerciosUbicar.map((c, i) => (
                  <div key={c.id} style={fila(i)}>
                    <div style={{ flex: 1, minWidth: 0, font: texto(600, 16), overflowWrap: 'anywhere' }}>{c.name}</div>
                    <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{c.ubicado ? tr('En el mapa') : tr('Sin ubicar')}</span>
                    <Boton onClick={c.onUbicar} etiqueta={(c.ubicado ? tr('Cambiar ubicación de ') : tr('Ubicar ')) + c.name} style={{ minHeight: 48, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>{c.ubicado ? tr('Cambiar') : tr('Ubicar')}</Boton>
                  </div>
                ))}
              </div>
            )}
          </Seccion>
        )}

        {comercio && comercio(seccion)}

        <BotonGrande secundario onClick={onSalir} style={{ background: 'transparent', border: `1.5px solid ${C.borde}`, flex: 'none', minHeight: alto(44, 6.6, 54) }}>{tr('Salir de la cuenta')}</BotonGrande>
      </Cuerpo>
    </>
  );
}
