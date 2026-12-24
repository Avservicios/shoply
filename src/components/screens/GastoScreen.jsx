function HistRow({ title, sub, total, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 16px', borderTop: '1px solid rgba(0,0,0,.05)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ font: '500 13.5px/1.3 Poppins,sans-serif', color: '#3d4653' }}>{title}</div>
        <div style={{ font: '400 10.5px/1.4 Poppins,sans-serif', color: '#a2a9b4' }}>{sub}</div>
      </div>
      <div style={{ font: "600 13px/1 'IBM Plex Mono',monospace", color }}>{total}</div>
    </div>
  );
}

export default function GastoScreen({ mes, totalMesLabel, ahorroNota, compraCursoLabel, tiles, hayCerradas, sesiones, historial }) {
  return (
    <>
      <div style={{ background: '#f0e6dc', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 22px 18px', borderRadius: '0 0 26px 26px', flex: 'none', textAlign: 'center' }}>
        <div style={{ font: '600 17px/1.2 Poppins,sans-serif', color: '#3d4653' }}>Gasto de la casa</div>
        <div style={{ font: '400 11.5px/1.3 Poppins,sans-serif', color: '#8b8079', marginTop: 3 }}>{mes}</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: '20px 18px', boxShadow: '0 6px 18px rgba(0,0,0,.14)', textAlign: 'center' }}>
          <div style={{ font: '400 11px/1.3 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', color: '#a2a9b4' }}>Total del mes</div>
          <div style={{ font: '700 32px/1.2 Poppins,sans-serif', color: '#3d4653', marginTop: 4 }}>{totalMesLabel}</div>
          <div style={{ font: '400 11.5px/1.4 Poppins,sans-serif', color: '#f97a5a', marginTop: 4 }}>{ahorroNota}</div>
        </div>

        <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#9aa3af', padding: '2px 4px 0' }}>
          {compraCursoLabel}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11 }}>
          {tiles.map((t, i) => (
            <div key={i} style={{ background: '#fff', borderRadius: 18, padding: 15, boxShadow: '0 6px 18px rgba(0,0,0,.14)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 13, background: t.color, display: 'flex', alignItems: 'center',
                justifyContent: 'center', font: '600 12px/1 Poppins,sans-serif', color: '#fff',
              }}>{t.initials}</div>
              <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', color: '#3d4653' }}>{t.name}</div>
              <div style={{ font: "500 12px/1 'IBM Plex Mono',monospace", color: '#f97a5a' }}>{t.total}</div>
              <div style={{ font: '400 10px/1 Poppins,sans-serif', color: '#a2a9b4' }}>{t.share}</div>
            </div>
          ))}
        </div>

        {hayCerradas && (
          <div style={{ background: '#fff', borderRadius: 20, padding: '6px 4px', boxShadow: '0 6px 18px rgba(0,0,0,.14)' }}>
            <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4', padding: '14px 16px 8px' }}>
              Salida de hoy, por comercio
            </div>
            {sesiones.map((x, i) => <HistRow key={i} title={x.title} sub={x.sub} total={x.total} color="#f97a5a" />)}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 20, padding: '6px 4px', boxShadow: '0 6px 18px rgba(0,0,0,.14)' }}>
          <div style={{ font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#a2a9b4', padding: '14px 16px 8px' }}>
            Compras anteriores
          </div>
          {historial.map((h, i) => <HistRow key={i} title={h.title} sub={h.sub} total={h.total} color="#3d4653" />)}
        </div>
      </div>
    </>
  );
}
