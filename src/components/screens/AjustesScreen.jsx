function inputStyle(extra) {
  return {
    border: '1px solid rgba(0,0,0,.09)', borderRadius: 999, padding: '12px 15px',
    font: '400 12.5px/1 Poppins,sans-serif', color: '#3d4653', background: '#faf7f4', outline: 'none', ...extra,
  };
}

function CrearBtn({ onClick, children }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '12px 18px', borderRadius: 999, background: '#f97a5a', color: '#fff', font: '600 11px/1 Poppins,sans-serif',
        letterSpacing: '.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center',
      }}
    >
      {children}
    </div>
  );
}

function Seccion({ open, onToggle, label, resumen, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: 20, padding: '16px 18px', boxShadow: '0 6px 18px rgba(0,0,0,.14)' }}>
      <div onClick={onToggle} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
        <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4' }}>{label}</div>
        <div style={{ flex: 1, font: '400 10.5px/1 Poppins,sans-serif', color: '#c0c5ce' }}>{resumen}</div>
        <div style={{
          font: '600 13px/1 Poppins,sans-serif', color: '#a2a9b4', lineHeight: 1,
          transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}>⌄</div>
      </div>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          {children}
        </div>
      </div>
    </div>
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
      <div style={{ background: '#f0e6dc', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 22px 18px', borderRadius: '0 0 26px 26px', flex: 'none', textAlign: 'center' }}>
        <div style={{ font: '600 17px/1.2 Poppins,sans-serif', color: '#3d4653' }}>Ajustes</div>
        <div style={{ font: '400 11.5px/1.3 Poppins,sans-serif', color: '#8b8079', marginTop: 3 }}>Categorías, comercios y presupuesto</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Seccion open={catsOpen} onToggle={onToggleCats} label="Categorías" resumen={catsResumen}>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 10 }}>
            {catsEdit.map((c, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '10px 0', borderBottom: '1px solid rgba(0,0,0,.05)' }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 10, background: c.color, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', font: '600 10.5px/1 Poppins,sans-serif', color: '#fff', flex: 'none',
                }}>{c.initials}</div>
                <div style={{ flex: 1, font: '500 13.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{c.name}</div>
                <div style={{ font: '400 10.5px/1 Poppins,sans-serif', color: '#a2a9b4' }}>{c.countLabel}</div>
                <div onClick={c.onDelete} style={{ font: '500 11px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer' }}>Quitar</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <input value={newCat} onChange={onNewCat} placeholder="Nueva categoría" style={inputStyle({ flex: 1 })} />
            <CrearBtn onClick={onAddCat}>Crear</CrearBtn>
          </div>
        </Seccion>

        <Seccion open={storesOpen} onToggle={onToggleStores} label="Comercios" resumen={storesResumen}>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 10 }}>
            {storesEdit.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 0', borderBottom: '1px solid rgba(0,0,0,.05)' }}>
                <div style={{ width: 8, height: 8, borderRadius: 999, background: '#f97a5a', flex: 'none' }} />
                <div style={{ flex: 1, font: '500 13.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{s.name}</div>
                <div onClick={s.onDelete} style={{ font: '500 11px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer' }}>Quitar</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <input value={newStore} onChange={onNewStore} placeholder="Nuevo comercio" style={inputStyle({ flex: 1 })} />
            <CrearBtn onClick={onAddStore}>Crear</CrearBtn>
          </div>
        </Seccion>

        <div style={{ background: '#fff', borderRadius: 20, padding: '16px 18px', boxShadow: '0 6px 18px rgba(0,0,0,.14)' }}>
          <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4' }}>Presupuesto por compra</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14 }}>
            <div
              onClick={onBudgetDown}
              style={{ width: 38, height: 38, borderRadius: 999, background: '#f6f1ec', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '500 18px/1 Poppins,sans-serif', color: '#a2a9b4', cursor: 'pointer' }}
            >−</div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: '#faf7f4', border: '1px solid rgba(0,0,0,.08)', borderRadius: 14, padding: '9px 10px' }}>
              <div style={{ font: '600 16px/1 Poppins,sans-serif', color: '#a2a9b4' }}>$</div>
              <input
                value={budgetInput} onChange={onBudgetType} onBlur={onBudgetBlur} inputMode="numeric"
                style={{ width: '100%', minWidth: 0, border: 'none', background: 'transparent', outline: 'none', textAlign: 'center', font: '700 20px/1.2 Poppins,sans-serif', color: '#3d4653' }}
              />
            </div>
            <div
              onClick={onBudgetUp}
              style={{ width: 38, height: 38, borderRadius: 999, background: 'rgba(249,122,90,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '500 18px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer' }}
            >+</div>
          </div>
        </div>

        <Seccion open={miembrosOpen} onToggle={onToggleMiembros} label="Miembros de la casa" resumen={miembrosResumen}>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 10 }}>
            {(miembros || []).map(m => (
              <div key={m.email} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '10px 0', borderBottom: '1px solid rgba(0,0,0,.05)' }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 999, background: '#3d4653', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', font: '600 10.5px/1 Poppins,sans-serif', color: '#fff', flex: 'none',
                }}>{m.initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: '500 13px/1.3 Poppins,sans-serif', color: '#3d4653', wordBreak: 'break-word' }}>{m.email}{m.soyYo && ' (vos)'}</div>
                  <div style={{ font: '400 10.5px/1.4 Poppins,sans-serif', color: '#8b8079' }}>{m.detalle}</div>
                </div>
              </div>
            ))}
            {(miembrosError || !miembros) && (
              <div style={{ font: '400 11.5px/1.5 Poppins,sans-serif', color: '#8b8079' }}>{miembrosError || 'Cargando…'}</div>
            )}
          </div>
        </Seccion>

        <div style={{ background: '#fff', borderRadius: 20, padding: '16px 18px', boxShadow: '0 6px 18px rgba(0,0,0,.14)' }}>
          <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4' }}>Sumar a alguien</div>
          <div style={{ font: '400 11.5px/1.4 Poppins,sans-serif', color: '#8b8079', marginTop: 6 }}>
            Generá un link para invitar a otro miembro a esta casa.
          </div>
          <div
            onClick={invitando ? undefined : onInvitar}
            style={{
              marginTop: 12, background: '#f97a5a', borderRadius: 999, padding: 13, textAlign: 'center', color: '#fff',
              font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase',
              cursor: invitando ? 'default' : 'pointer', opacity: invitando ? 0.6 : 1, transition: 'opacity 200ms ease',
            }}
          >
            {invitando ? 'Generando…' : 'Generar y copiar link'}
          </div>
          {inviteMsg && (
            <div style={{ font: '400 11.5px/1.5 Poppins,sans-serif', color: '#3d4653', marginTop: 10, wordBreak: 'break-word' }}>
              {inviteMsg}
            </div>
          )}
        </div>

        <div
          onClick={onSalir}
          style={{
            background: '#fff', borderRadius: 20, padding: 15, textAlign: 'center', font: '600 11px/1 Poppins,sans-serif',
            letterSpacing: '.08em', textTransform: 'uppercase', color: '#a2a9b4', cursor: 'pointer', boxShadow: '0 6px 18px rgba(0,0,0,.14)',
          }}
        >
          Salir de la cuenta
        </div>
      </div>
    </>
  );
}
