// Vuelve · service worker solo para notificaciones. No guarda copias de la web: las actualizaciones llegan siempre al momento.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Vuelve', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Vuelve', {
    body: d.body || '', icon: 'icon-192.png?v=3', badge: 'icon-192.png?v=3', tag: d.tag || undefined, renotify: !!d.tag,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // Siempre en la dirección oficial, aunque el aviso se registrara desde la antigua dirección de github.io
  const base = /github\.io$/.test(self.location.hostname) ? 'https://vuelvehaciati.com/' : self.registration.scope;
  const url = new URL((e.notification.data && e.notification.data.url) || './', base).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if (c.url.startsWith(base)) { c.focus(); return c.navigate ? c.navigate(url) : null; } }
    return self.clients.openWindow(url);
  }));
});
