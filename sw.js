const CACHE = 'podometer-v2';
const FILES = ['./index.html', './manifest.json', './icon.svg'];

// Installation & cache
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
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});

// Réception des pas depuis la page principale
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'UPDATE_STEPS') {
    const { steps, calories, distance } = e.data;
    // Mise à jour de la notification persistante
    self.registration.showNotification('Podomètre actif 🚶', {
      body: `${steps.toLocaleString('fr-FR')} pas  •  ${calories} kcal  •  ${distance} km`,
      icon: './icon.svg',
      badge: './icon.svg',
      tag: 'pedometer-live',       // même tag = remplace la notif précédente
      renotify: false,
      silent: true,
      requireInteraction: true,    // reste visible, ne disparaît pas
      actions: [
        { action: 'open', title: '📱 Ouvrir' },
        { action: 'stop', title: '⏹ Arrêter' }
      ],
      data: { steps, calories, distance }
    });
  }

  if (e.data && e.data.type === 'CLEAR_NOTIF') {
    self.registration.getNotifications({ tag: 'pedometer-live' })
      .then(notifs => notifs.forEach(n => n.close()));
  }
});

// Clic sur la notification
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'stop') {
    // Envoyer signal d'arrêt à la page
    self.clients.matchAll({ type: 'window' }).then(clients => {
      clients.forEach(c => c.postMessage({ type: 'STOP_FROM_NOTIF' }));
    });
  } else {
    // Ouvrir / focus l'app
    e.waitUntil(
      self.clients.matchAll({ type: 'window' }).then(clients => {
        if (clients.length > 0) return clients[0].focus();
        return self.clients.openWindow('./index.html');
      })
    );
  }
});
