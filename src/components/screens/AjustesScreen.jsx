import { MODOS, TEMAS, cambiarApariencia, useApariencia } from '../../lib/tema.js';
import { Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Seccion, Encabezado, Icono, InsigniaCat, Nota, Puntaje, Subtitulo, Tarjeta, Titulo, alto, texto } from '../ui.jsx';

const fila = i => ({ display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, borderTop: i ? `1px solid ${C.linea}` : 'none' });

function Quitar({ que, onClick }) {
  return <Boton onClick={onClick} etiqueta={'Quitar ' + que} style={{ minHeight: 48, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>Quitar</Boton>;
}

function Nuevo({ valor, onCambio, onCrear, placeholder }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onCrear(); }} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
      <Campo value={valor} onChange={onCambio} placeholder={placeholder} style={{ flex: 1 }} />
      <button type="submit" style={{ minHeight: 46, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer', boxShadow: C.relieve }}>Crear</button>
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
    <Seccion {...ventana} titulo="Apariencia" resumen={TEMAS.find(([id]) => id === tema)[1] + ', ' + MODOS.find(([id]) => id === modo)[1].toLowerCase()}>
      <div role="group" aria-label="Tema" style={{ display: 'flex', gap: 10 }}>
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
      <div role="group" aria-label="Modo" style={{ display: 'flex', gap: 4, marginTop: 12, padding: 4, borderRadius: 20, background: C.fondo }}>
        {MODOS.map(([id, nombre]) => (
          <Boton key={id} aria-pressed={modo === id} onClick={() => cambiarApariencia({ modo: id })}
            style={{ flex: 1, minHeight: 46, borderRadius: 16, font: texto(600, 15), background: modo === id ? C.activo : 'transparent', color: modo === id ? C.sobreActivo : C.texto }}>{nombre}</Boton>
        ))}
      </div>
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
  comparte, comparteError, onParticipar, comerciosUbicar, puntos, extra,
}) {
  const seccion = (id, alAbrir) => ({
    abierta: abierta === id,
    onAbrir: () => { if (alAbrir) alAbrir(); onAbrir(id); },
    onCerrar: () => onAbrir(null),
  });
  return (
    <>
      <Encabezado><Titulo>Ajustes</Titulo></Encabezado>
      <Cuerpo>
        <Tarjeta style={{ padding: `${alto(8, 1.6, 16)} 18px ${alto(10, 1.8, 18)}` }}>
          <Subtitulo>Presupuesto por compra</Subtitulo>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
            <BotonIcono n="menos" lado={48} onClick={onBudgetDown} etiqueta="Bajar $ 5.000" style={{ background: C.fondo }} />
            <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 0, bottom: 0, display: 'flex', alignItems: 'center', font: texto(600, 20), color: C.gris }}>$</span>
              <Campo etiqueta="Presupuesto por compra" value={budgetInput} onChange={onBudgetType} onBlur={onBudgetBlur} inputMode="numeric"
                style={{ padding: '0 8px 0 34px', font: texto(700, 24, 1.2), fontSize: 'clamp(18px, 5.6vw, 24px)' }} />
            </div>
            <BotonIcono n="mas" lado={48} onClick={onBudgetUp} etiqueta="Subir $ 5.000" style={{ background: C.acentoSuave, color: C.acentoTexto }} />
          </div>
        </Tarjeta>

        {puntos && (
          <Seccion {...seccion('puntos')} titulo="Mis puntos" resumen={puntos.total + ' puntos'}>
            <div style={{ font: texto(700, 32, 1.15), letterSpacing: '-0.5px' }}>{puntos.total} puntos</div>
            <div style={{ margin: '10px 0 4px', padding: '4px 14px', borderRadius: 18, background: C.fondo, boxShadow: C.hundido }}>
              {[['Cerrar una compra', '10'], ['Cada producto, hasta 20', '1'], ['Primera reseña de un comercio', '5']].map(([que, n], i) => (
                <div key={que} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: i ? `1px solid ${C.linea}` : 'none', font: texto(400, 15) }}>
                  <span>{que}</span><span style={{ fontWeight: 600, flex: 'none' }}>+{n}</span>
                </div>
              ))}
            </div>
            <Nota style={{ fontSize: 14 }}>Cuentan hasta 3 compras y 3 reseñas por día.</Nota>
            <div style={{ marginTop: 12 }}>
              {puntos.movimientos.map((m, i) => (
                <div key={i} style={fila(i)}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{m.titulo}</div>
                    <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{m.fecha}</div>
                  </div>
                  <span style={{ font: texto(700, 17), flex: 'none', fontVariantNumeric: 'tabular-nums' }}>+{m.puntos}</span>
                </div>
              ))}
              {!puntos.movimientos.length && <Nota>Todavía no tenés puntos. Cerrá una compra para empezar.</Nota>}
            </div>
          </Seccion>
        )}

        {extra && extra(seccion)}

        <Apariencia {...seccion('apariencia')} />

        <Seccion {...seccion('sumar')} titulo="Sumar a alguien">
          <div style={{ font: texto(400, 15, 1.5), color: C.gris, margin: '0 0 12px' }}>Generá un link para invitar a otra persona a esta casa. Sirve una sola vez.</div>
          <BotonGrande onClick={onInvitar} disabled={invitando} style={{ opacity: invitando ? 0.6 : 1 }}>{invitando ? 'Generando…' : 'Generar y copiar link'}</BotonGrande>
          {inviteMsg && <div role="status" style={{ font: texto(500, 15, 1.5), marginTop: 12, overflowWrap: 'anywhere' }}>{inviteMsg}</div>}
        </Seccion>

        <Seccion {...seccion('miembros', onAbrirMiembros)} titulo="Miembros de la casa" resumen={miembrosResumen}>
          {(miembros || []).map((m, i) => (
            <div key={m.email} style={{ ...fila(i), padding: '8px 0' }}>
              <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: '50%', background: C.activo, color: C.sobreActivo, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', font: texto(600, 15) }}>{m.initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: texto(600, 16), overflowWrap: 'anywhere' }}>{m.email}{m.soyYo && ' (vos)'}</div>
                <div style={{ font: texto(400, 14, 1.4), color: C.gris }}>{m.detalle}</div>
              </div>
            </div>
          ))}
          {(miembrosError || !miembros) && <div style={{ font: texto(400, 15, 1.5), color: C.gris }}>{miembrosError || 'Cargando…'}</div>}
        </Seccion>

        <Seccion {...seccion('cats')} titulo="Categorías" resumen={catsResumen}>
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
          <Nuevo valor={newCat} onCambio={onNewCat} onCrear={onAddCat} placeholder="Nueva categoría" />
        </Seccion>

        <Seccion {...seccion('stores')} titulo="Comercios" resumen={storesResumen}>
          {!storesEdit.length && <Nota>Agregá los negocios donde comprás. Vas a poder comparar sus precios y, al cerrar una compra, puntuarlos.</Nota>}
          {storesEdit.map((s, i) => (
            <div key={s.name} style={fila(i)}>
              {s.onResenas ? (
                <button type="button" onClick={s.onResenas} aria-label={'Reseñas de ' + s.name} style={{ flex: 1, minWidth: 0, minHeight: 62, padding: '8px 0', textAlign: 'left', cursor: 'pointer', color: C.texto }}>
                  <span style={{ display: 'block', font: texto(600, 16, 1.25), overflowWrap: 'anywhere' }}>{s.name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 2, color: s.puntaje ? C.texto : C.gris }}>
                    {s.puntaje ? <Puntaje valor={s.puntaje.promedio} cuantas={s.puntaje.cantidad} /> : <span style={{ font: texto(400, 14) }}>Sin reseñas</span>}
                    <span style={{ transform: 'rotate(-90deg)', color: C.gris }}><Icono n="abajo" s={16} /></span>
                  </span>
                </button>
              ) : <div style={{ flex: 1, minWidth: 0, font: texto(600, 16), overflowWrap: 'anywhere' }}>{s.name}</div>}
              <Quitar que={s.name} onClick={s.onDelete} />
            </div>
          ))}
          {storesError && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginTop: 8 }}>{storesError}</div>}
          <Nuevo valor={newStore} onCambio={onNewStore} onCrear={onAddStore} placeholder="Nuevo comercio" />
        </Seccion>

        {comparte != null && (
          <Seccion {...seccion('comunidad')} titulo="Precios compartidos" resumen={comparte ? 'Participás' : 'No participás'}>
            <div style={{ font: texto(400, 15, 1.45), color: C.gris }}>
              Al escanear un producto ves dónde está más barato cerca, y los precios que cargás con código de barras los ven las otras casas que participan.
            </div>
            <div style={{ font: texto(400, 15, 1.45), color: C.gris, marginTop: 8 }}>
              Se comparten el producto, el precio, el comercio, su ubicación y la fecha. Nunca tu nombre, tu mail, tu lista ni tus gastos.
              {comparte && ' Si dejás de participar, se borran los precios que compartió tu casa.'}
            </div>
            {comparteError && <div role="alert" style={{ font: texto(500, 15, 1.4), color: C.error, marginTop: 8 }}>{comparteError}</div>}
            <BotonGrande secundario={comparte} onClick={onParticipar} style={{ marginTop: 12 }}>{comparte ? 'Dejar de participar' : 'Participar'}</BotonGrande>
            {comparte && (
              <div style={{ marginTop: 12 }}>
                {comerciosUbicar.map((c, i) => (
                  <div key={c.id} style={fila(i)}>
                    <div style={{ flex: 1, minWidth: 0, font: texto(600, 16), overflowWrap: 'anywhere' }}>{c.name}</div>
                    <span style={{ font: texto(400, 14), color: C.gris, flex: 'none' }}>{c.ubicado ? 'En el mapa' : 'Sin ubicar'}</span>
                    <Boton onClick={c.onUbicar} etiqueta={(c.ubicado ? 'Cambiar ubicación de ' : 'Ubicar ') + c.name} style={{ minHeight: 48, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>{c.ubicado ? 'Cambiar' : 'Ubicar'}</Boton>
                  </div>
                ))}
              </div>
            )}
          </Seccion>
        )}

        <BotonGrande secundario onClick={onSalir} style={{ background: 'transparent', border: `1.5px solid ${C.borde}`, flex: 'none', minHeight: alto(44, 6.6, 54) }}>Salir de la cuenta</BotonGrande>
      </Cuerpo>
    </>
  );
}
