/* Keeps the pages already opened (and the most useful ones) for when there is no network. Pages come from the network first, files with a version from the phone. */
const C = 'acquaviva-gate-20261217', CORE = ['index.html', 'orari.html', 'utili.html', 'contatti.html', 'visita/mangiare.html', 'eventi/index.html', 'servizi/rifiuti.html', 'servizi/municipio.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('acquaviva-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const keep = x => { if (x.ok && x.status === 200) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; };
  if (r.mode === 'navigate') e.respondWith(fetch(r).then(keep).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match(new URL('index.html', self.registration.scope).href))));
  else if (u.pathname.includes('/assets/')) e.respondWith(caches.match(r).then(x => x || fetch(r).then(keep)));
});
