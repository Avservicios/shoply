export default function TabBar({ tabs }) {
  return (
    <div style={{ flex: 'none', padding: '8px 16px calc(env(safe-area-inset-bottom, 0px) + 16px)' }}>
      <div style={{ background: '#fff', borderRadius: 999, padding: '9px 10px', display: 'flex', gap: 4, boxShadow: '0 6px 18px rgba(0,0,0,.18)' }}>
        {tabs.map(t => (
          <div
            key={t.id}
            onClick={t.onPick}
            style={{
              flex: 1, textAlign: 'center', padding: '9px 0', borderRadius: 999,
              background: t.bg, color: t.color, font: '600 11px/1 Poppins,sans-serif', cursor: 'pointer',
            }}
          >
            {t.name}
          </div>
        ))}
      </div>
    </div>
  );
}
