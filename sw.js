const CACHE = 'podometer-v4';
const FILES = ['./index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

// Mise à jour notification persistante depuis la page
self.addEventListener('message', e => {
  if (!e.data) return;

  if (e.data.type === 'UPDATE_STEPS') {
    const { steps, calories, distance } = e.data;
    self.registration.showNotification('🚶 Podomètre actif', {
      body: `${Number(steps).toLocaleString('fr-FR')} pas  ·  ${calories} kcal  ·  ${distance} km`,
      icon: './icon.svg',
      badge: './icon.svg',
      tag: 'pedo-live',
      renotify: false,
      silent: true,
      requireInteraction: true,
      actions: [
        { action: 'open', title: '📱 Ouvrir' },
        { action: 'stop', title: '⏹ Arrêter' }
      ]
    });
  }

  if (e.data.type === 'CLEAR_NOTIF') {
    self.registration.getNotifications({ tag: 'pedo-live' })
      .then(list => list.forEach(n => n.close()));
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'stop') {
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      clients.forEach(c => c.postMessage({ type: 'STOP_FROM_NOTIF' }));
    });
  } else {
    e.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
        if (clients.length > 0) return clients[0].focus();
        return self.clients.openWindow('./index.html');
      })
    );
  }
});
