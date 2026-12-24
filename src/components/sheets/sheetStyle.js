// Hoja siempre montada; abrir/cerrar es una transición de transform, no un mount/unmount,
// así entra y sale deslizando en vez de aparecer/desaparecer de golpe.
export function bottomSheetStyle(open, extra) {
  return {
    position: 'absolute', left: 0, right: 0, bottom: 0, background: '#fff', borderRadius: '28px 28px 0 0',
    padding: '22px 22px calc(env(safe-area-inset-bottom, 0px) + 20px)', zIndex: 50, boxShadow: '0 -10px 34px rgba(0,0,0,.28)',
    transform: open ? 'translateY(0)' : 'translateY(100%)',
    transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
    pointerEvents: open ? 'auto' : 'none',
    ...extra,
  };
}
