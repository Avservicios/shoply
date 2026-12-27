// Avisos de pedidos: llegan aunque la app esté cerrada. Lo carga el service worker de la app.
const deLaApp = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(self.registration.scope) && !c.url.includes('/web/'));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { /* sin contenido: se avisa igual */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo || 'Shoply', { body: d.cuerpo || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.pedido, renotify: !!d.pedido, data: { abrir: d.abrir } }),
    deLaApp().then(cs => cs.forEach(c => c.postMessage({ shoply: 'pedidos' }))),
  ]));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const abrir = (e.notification.data || {}).abrir || '';
  e.waitUntil(deLaApp().then(([c]) => {
    if (!c) return self.clients.openWindow(self.registration.scope + (abrir ? '?abrir=' + abrir : ''));
    c.postMessage({ shoply: 'abrir', abrir });
    return c.focus();
  }));
});
