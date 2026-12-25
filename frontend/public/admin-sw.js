/* Notifications of the dashboard on phones and computers. Nothing is kept offline. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data.json(); } catch { /* shown with the name only */ }
  event.waitUntil(self.registration.showNotification(data.title || 'A-FRAME DREAM', {
    body: data.body || '',
    icon: '/brand/app-192.png',
    badge: '/brand/app-badge.png',
    dir: 'auto',
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    data: { url: data.url || '/admin' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window' })).find((c) => new URL(c.url).pathname.startsWith('/admin'));
    if (!open) return self.clients.openWindow(url.href);
    await open.focus();
    // The page moves by itself, so that nothing being written is lost to a reload.
    open.postMessage({ type: 'open', url: url.pathname + url.search });
  })());
});
