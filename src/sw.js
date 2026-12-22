/* Service worker du Dernier Lampiste. La version et la liste des fichiers sont remplies à la construction (vite.config.ts). */
const CACHE = 'lampiste-__VERSION__';
const FICHIERS = __FICHIERS__;
/* ignoreVary : sans lui, un serveur qui répond « Vary: Origin » rend les scripts introuvables hors ligne. */
const OPTIONS = { cacheName: CACHE, ignoreSearch: true, ignoreVary: true };

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith('lampiste-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

/** La page : le réseau d'abord (3 s au plus), sinon la copie. Le reste : la copie d'abord. */
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    e.respondWith((async () => {
      const copie = await caches.match('./', OPTIONS);
      const reseau = fetch(request);
      if (!copie) return reseau;
      const attente = new Promise((r) => setTimeout(() => r(copie), 3000));
      return Promise.race([reseau.catch(() => copie), attente]);
    })());
    return;
  }
  e.respondWith(caches.match(request, OPTIONS).then((r) => r || fetch(request)));
});
