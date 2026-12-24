// Keeps every page usable without signal. scripts/build.mjs fills in the two values below.
const VERSION = 'dev';
const SHELL = [];
const CACHE = `furrow-${VERSION}`;

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'furrow-media').map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('.mp4')) return;
  if (/\.(woff2|webp|png|jpg|svg|bin)$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open('furrow-media').then((c) => c.put(e.request, copy))); }
      return r;
    })));
    return;
  }
  // Fresh page when there is signal, saved page when there is none.
  e.respondWith(fetch(e.request).catch(async () => (await caches.match(url.pathname)) || (await caches.match('/'))));
});
