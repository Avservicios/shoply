export default function OfflineBanner({ text, onSync }) {
  return (
    <div
      onClick={onSync}
      style={{
        margin: '0 16px 6px', background: 'rgba(255,255,255,.12)', borderRadius: 12, padding: '9px 12px',
        font: '500 10.5px/1.4 Poppins,sans-serif', color: '#e8dfd6', cursor: 'pointer', flex: 'none', textAlign: 'center',
      }}
    >
      {text}
    </div>
  );
}
