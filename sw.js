// build 6917cbf067 (2026-12-26T17:14:38Z)
const CACHE_NAME = 'wd-pwa-6917cbf067';
const PRECACHE_URLS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStatic = /\/(icon-192\.png|icon-512\.png|manifest\.webmanifest)$/.test(url.pathname);
  if (isStatic) {
    const netPromise = fetch(req).then((resp) => {
      if (resp && resp.ok && resp.status === 200 && resp.type === 'basic') {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => null);
    event.waitUntil(netPromise);
    event.respondWith(
      caches.match(req).then((cached) =>
        cached || netPromise.then((fresh) => fresh || new Response('Offline', { status: 503, statusText: 'Offline' }))
      )
    );
    return;
  }

  const netReq = req.mode === 'navigate' ? req.url : req;
  event.respondWith(
    fetch(netReq, { cache: 'no-store' })
      .then((resp) => {
        if (resp && resp.ok && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return (await caches.match('./index.html')) || (await caches.match('./'));
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
