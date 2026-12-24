import { MODOS, TEMAS, cambiarApariencia, useApariencia } from '../../lib/tema.js';
import { Boton, BotonGrande, BotonIcono, C, Campo, Cuerpo, Desplegable, Encabezado, Icono, InsigniaCat, Subtitulo, Tarjeta, Titulo, texto } from '../ui.jsx';

const fila = i => ({ display: 'flex', alignItems: 'center', gap: 12, minHeight: 60, borderTop: i ? `1px solid ${C.linea}` : 'none' });

function Quitar({ que, onClick }) {
  return <Boton onClick={onClick} etiqueta={'Quitar ' + que} style={{ minHeight: 48, padding: '0 4px', flex: 'none', font: texto(600, 15), color: C.acentoTexto }}>Quitar</Boton>;
}

function Nuevo({ valor, onCambio, onCrear, placeholder }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onCrear(); }} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
      <Campo value={valor} onChange={onCambio} placeholder={placeholder} style={{ flex: 1 }} />
      <button type="submit" style={{ minHeight: 54, padding: '0 20px', borderRadius: 18, background: C.acento, color: C.sobreAcento, font: texto(600, 16), cursor: 'pointer' }}>Crear</button>
    </form>
  );
}

// Miniatura con los colores reales del tema: las variables se resuelven por los data-* de cada tarjeta.
function MiniTema({ id }) {
  return (
    <span aria-hidden="true" data-tema={id} data-modo={document.documentElement.dataset.modo} className="mini-tema"
      style={{ display: 'block', height: 84, borderRadius: 14, overflow: 'hidden', background: C.fondo, border: `1px solid ${C.borde}` }}>
      <span style={{ display: 'block', height: 30, background: C.cab, borderRadius: id === 'shoply' ? '0 0 12px 12px' : 0 }} />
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

function Apariencia() {
  const { tema, modo } = useApariencia();
  return (
    <Tarjeta style={{ padding: 18 }}>
      <Subtitulo>Apariencia</Subtitulo>
      <div role="group" aria-label="Tema" style={{ display: 'flex', gap: 10, marginTop: 14 }}>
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
    </Tarjeta>
  );
}

export default function AjustesScreen({
  catsOpen, catsResumen, onToggleCats, catsEdit, newCat, onNewCat, onAddCat,
  storesOpen, storesResumen, onToggleStores, storesEdit, newStore, onNewStore, onAddStore,
  budgetInput, onBudgetType, onBudgetBlur, onBudgetUp, onBudgetDown,
  miembrosOpen, miembrosResumen, onToggleMiembros, miembros, miembrosError,
  invitando, inviteMsg, onInvitar, onSalir,
}) {
  return (
    <>
      <Encabezado><Titulo>Ajustes</Titulo></Encabezado>
      <Cuerpo>
        <Tarjeta style={{ padding: 18 }}>
          <Subtitulo>Presupuesto por compra</Subtitulo>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <BotonIcono n="menos" lado={52} onClick={onBudgetDown} etiqueta="Bajar $ 5.000" style={{ background: C.fondo }} />
            <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 0, height: 58, display: 'flex', alignItems: 'center', font: texto(600, 20), color: C.gris }}>$</span>
              <Campo etiqueta="Presupuesto por compra" value={budgetInput} onChange={onBudgetType} onBlur={onBudgetBlur} inputMode="numeric"
                style={{ height: 58, padding: '0 8px 0 34px', font: texto(700, 24, 1.2), fontSize: 'clamp(18px, 5.6vw, 24px)' }} />
            </div>
            <BotonIcono n="mas" lado={52} onClick={onBudgetUp} etiqueta="Subir $ 5.000" style={{ background: C.acentoSuave, color: C.acentoTexto }} />
          </div>
        </Tarjeta>

        <Apariencia />

        <Tarjeta style={{ padding: 18 }}>
          <Subtitulo>Sumar a alguien</Subtitulo>
          <div style={{ font: texto(400, 15, 1.5), color: C.gris, margin: '4px 0 14px' }}>Generá un link para invitar a otra persona a esta casa. Sirve una sola vez.</div>
          <BotonGrande onClick={onInvitar} disabled={invitando} style={{ opacity: invitando ? 0.6 : 1 }}>{invitando ? 'Generando…' : 'Generar y copiar link'}</BotonGrande>
          {inviteMsg && <div role="status" style={{ font: texto(500, 15, 1.5), marginTop: 12, overflowWrap: 'anywhere' }}>{inviteMsg}</div>}
        </Tarjeta>

        <Desplegable abierto={miembrosOpen} onToggle={onToggleMiembros} titulo="Miembros de la casa" resumen={miembrosResumen}>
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
        </Desplegable>

        <Desplegable abierto={catsOpen} onToggle={onToggleCats} titulo="Categorías" resumen={catsResumen}>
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
        </Desplegable>

        <Desplegable abierto={storesOpen} onToggle={onToggleStores} titulo="Comercios" resumen={storesResumen}>
          {storesEdit.map((s, i) => (
            <div key={s.name} style={fila(i)}>
              <span style={{ color: C.acentoTexto }}><Icono n="pin" /></span>
              <div style={{ flex: 1, minWidth: 0, font: texto(600, 16), overflowWrap: 'anywhere' }}>{s.name}</div>
              <Quitar que={s.name} onClick={s.onDelete} />
            </div>
          ))}
          <Nuevo valor={newStore} onCambio={onNewStore} onCrear={onAddStore} placeholder="Nuevo comercio" />
        </Desplegable>

        <BotonGrande secundario onClick={onSalir} style={{ background: 'transparent', border: `1.5px solid ${C.borde}`, flex: 'none' }}>Salir de la cuenta</BotonGrande>
      </Cuerpo>
    </>
  );
}
