/* Network first for the page, cache first for built files. The build fills in the version and the file list. */
const CACHE = 'last-forecast-v__VERSION__';
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', /*FILES*/];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('last-forecast-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  if (q.mode === 'navigate') { e.respondWith(fetch(q).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); } return r; }).catch(() => caches.match('./', { ignoreVary: true }))); return; }
  e.respondWith(caches.match(q, { ignoreVary: true }).then(h => h || fetch(q)));
});
