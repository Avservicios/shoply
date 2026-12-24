function ComprandoItemRow({ it }) {
  if (it.locked) {
    return (
      <div style={{ background: 'rgba(255,255,255,.08)', borderRadius: 16, padding: '11px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 23, height: 23, borderRadius: 999, background: 'rgba(255,255,255,.16)', flex: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ width: 8, height: 7, borderRadius: 2, background: '#c7ccd4' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: '500 13.5px/1.3 Poppins,sans-serif', color: '#c7ccd4', textDecoration: 'line-through' }}>{it.name}</div>
          <div style={{ font: "400 10px/1.4 'IBM Plex Mono',monospace", color: '#8b93a0' }}>{it.hint}</div>
        </div>
        <div style={{ font: "600 12px/1 'IBM Plex Mono',monospace", color: '#c7ccd4', flex: 'none' }}>{it.lockedTotal}</div>
      </div>
    );
  }
  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: '11px 12px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 4px 14px rgba(0,0,0,.12)' }}>
      {it.pending && (
        <div onClick={it.onToggle} style={{ width: 23, height: 23, borderRadius: 999, border: '2px solid #e2ddd7', flex: 'none', cursor: 'pointer' }} />
      )}
      {it.done && (
        <div
          onClick={it.onToggle}
          style={{
            width: 23, height: 23, borderRadius: 999, background: '#f97a5a', flex: 'none', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#fff', font: '600 11px/1 Poppins,sans-serif', cursor: 'pointer',
          }}
        >✓</div>
      )}
      <div onClick={it.onCompare} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
        <div style={{ font: '500 13.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{it.name}</div>
        <div style={{ font: "400 10px/1.4 'IBM Plex Mono',monospace", color: '#a2a9b4' }}>{it.hint}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#f6f1ec', borderRadius: 999, padding: '3px 8px', flex: 'none' }}>
        <div onClick={it.onDec} style={{ font: '500 15px/1 Poppins,sans-serif', color: '#a2a9b4', cursor: 'pointer', userSelect: 'none', width: 11, textAlign: 'center' }}>−</div>
        <div style={{ font: "500 11.5px/1 'IBM Plex Mono',monospace", color: '#3d4653', minWidth: 36, textAlign: 'center' }}>{it.qtyLabel}</div>
        <div onClick={it.onInc} style={{ font: '500 15px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer', userSelect: 'none', width: 11, textAlign: 'center' }}>+</div>
      </div>
      {it.hasPrice && (
        <div onClick={it.onPrice} style={{ font: "600 12.5px/1 'IBM Plex Mono',monospace", color: '#3d4653', minWidth: 58, textAlign: 'right', cursor: 'pointer', flex: 'none' }}>
          {it.subtotalLabel}
        </div>
      )}
      {it.noPrice && (
        <div onClick={it.onPrice} style={{ padding: '7px 10px', borderRadius: 999, background: 'rgba(249,122,90,.14)', color: '#f97a5a', font: '500 10.5px/1 Poppins,sans-serif', cursor: 'pointer', flex: 'none' }}>
          Poner $
        </div>
      )}
    </div>
  );
}

export default function ComprandoScreen({
  salidaLabel, presupuestoMonto, comercioActual, onOpenStoreSheet, bandBg, restanteLabel,
  totalLabel, miniBars, avanceNota, avisoVisible, avisoTexto, onCerrarAviso,
  compraItems, onOpenScan, onCerrarCompra,
}) {
  return (
    <>
      <div style={{ background: '#f0e6dc', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 22px 16px', flex: 'none', textAlign: 'center' }}>
        <div style={{ font: '400 11.5px/1.3 Poppins,sans-serif', color: '#8b8079' }}>{salidaLabel}</div>
        <div style={{ font: '700 30px/1.2 Poppins,sans-serif', color: '#3d4653', marginTop: 2 }}>{presupuestoMonto}</div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
          <div
            onClick={onOpenStoreSheet}
            style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 8px 8px 15px', borderRadius: 999, background: '#3d4653', cursor: 'pointer', maxWidth: '100%' }}
          >
            <div style={{ font: '500 12.5px/1 Poppins,sans-serif', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{comercioActual}</div>
            <div style={{
              width: 22, height: 22, borderRadius: 999, background: 'rgba(255,255,255,.18)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', font: '600 11px/1 Poppins,sans-serif', color: '#fff', flex: 'none',
            }}>⌄</div>
          </div>
        </div>
      </div>

      <div style={{ background: bandBg, padding: '14px 22px 40px', marginTop: -4, flex: 'none', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div style={{ font: '400 11px/1.3 Poppins,sans-serif', color: 'rgba(255,255,255,.85)' }}>Queda del presupuesto</div>
        <div style={{ font: '700 22px/1.2 Poppins,sans-serif', color: '#fff', marginTop: 2 }}>{restanteLabel}</div>
      </div>

      <div style={{ margin: '-28px 16px 0', background: '#fff', borderRadius: 18, padding: '16px 18px', flex: 'none', boxShadow: '0 8px 22px rgba(0,0,0,.18)', position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ font: '400 10.5px/1.3 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', color: '#a2a9b4' }}>Gastado</div>
            <div style={{ font: "600 22px/1.2 'IBM Plex Mono',monospace", color: '#3d4653', marginTop: 3 }}>{totalLabel}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 44 }}>
            {miniBars.map((b, i) => (
              <div key={i} style={{ width: 7, borderRadius: 3, background: b.color, height: b.h }} />
            ))}
          </div>
        </div>
        <div style={{ font: '400 10.5px/1.4 Poppins,sans-serif', color: '#a2a9b4', marginTop: 10 }}>{avanceNota}</div>
      </div>

      {avisoVisible && (
        <div onClick={onCerrarAviso} style={{ margin: '12px 16px 0', background: '#4a90e2', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 'none' }}>
          <div style={{ flex: 1, font: '500 11.5px/1.5 Poppins,sans-serif', color: '#fff' }}>{avisoTexto}</div>
          <div style={{ font: '600 13px/1 Poppins,sans-serif', color: 'rgba(255,255,255,.8)' }}>×</div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px 8px', display: 'flex', flexDirection: 'column', gap: 9 }}>
        {compraItems.map(it => <ComprandoItemRow key={it.id} it={it} />)}
      </div>

      <div style={{ padding: '8px 20px 4px', display: 'flex', gap: 9, flex: 'none' }}>
        <div
          onClick={onOpenScan}
          style={{ flex: 1, background: 'rgba(255,255,255,.12)', borderRadius: 999, padding: 14, textAlign: 'center', color: '#f0e6dc', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Escanear
        </div>
        <div
          onClick={onCerrarCompra}
          style={{ flex: 1, background: '#f97a5a', borderRadius: 999, padding: 14, textAlign: 'center', color: '#fff', font: '600 11.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer', boxShadow: '0 6px 16px rgba(249,122,90,.35)' }}
        >
          Cerrar compra
        </div>
      </div>
    </>
  );
}
