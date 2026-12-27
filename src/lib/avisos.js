// Avisos en este celular con la app cerrada (Web Push). Los manda supabase/functions/avisar y los muestra public/avisos-sw.js.
const registro = async () => ('serviceWorker' in navigator ? navigator.serviceWorker.getRegistration() : null);
const instalada = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const enB64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// no: este navegador no puede. iphone: hay que instalarla antes. bloqueado, apagado o prendido.
export async function estadoAvisos() {
  if (esIPhone() && !instalada()) return 'iphone';
  if (!('PushManager' in window) || !('Notification' in window)) return 'no';
  const r = await registro();
  if (!r) return 'no';
  if (Notification.permission === 'denied') return 'bloqueado';
  return Notification.permission === 'granted' && await r.pushManager.getSubscription() ? 'prendido' : 'apagado';
}

const guardar = (db, s) => { const { endpoint, keys } = s.toJSON(); return db.guardarAviso(endpoint, keys.p256dh, keys.auth); };

export async function prenderAvisos(db) {
  // el permiso se pide primero: el navegador solo lo muestra recién tocado el botón
  if (await Notification.requestPermission() !== 'granted') return;
  const [r, clave] = await Promise.all([registro(), db.claveAvisos()]);
  let s = await r.pushManager.getSubscription();
  if (s && enB64(s.options.applicationServerKey) !== clave) { await s.unsubscribe(); s = null; }
  s = s || await Promise.race([
    r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave }),
    new Promise((_, mal) => { setTimeout(() => mal(new Error('el celular no respondió')), 60000); }), // la primera vez puede tardar
  ]);
  try { await guardar(db, s); } catch (e) { await s.unsubscribe(); throw e; }
}

// Al abrir la app: el navegador puede haber cambiado la dirección, o la persona el idioma.
export async function renovarAvisos(db) {
  if (await estadoAvisos() === 'prendido') await guardar(db, await (await registro()).pushManager.getSubscription());
}

export async function apagarAvisos(db) {
  const r = await registro(), s = r && r.pushManager && await r.pushManager.getSubscription();
  if (!s) return;
  await db.quitarAviso(s.endpoint).catch(e => console.warn('[avisos]', e.message)); // sin la dirección, el servidor la olvida al primer rechazo
  await s.unsubscribe();
}

// f(abrir): llegó algo, o tocaron un aviso (abrir: 'comercio' o 'envios').
export function escucharAvisos(f) {
  if (!('serviceWorker' in navigator)) return () => {};
  const oir = e => { if (e.data && e.data.shoply) f(e.data.shoply === 'abrir' ? e.data.abrir : null); };
  navigator.serviceWorker.addEventListener('message', oir);
  return () => navigator.serviceWorker.removeEventListener('message', oir);
}
