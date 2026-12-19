// Toujours la dernière version quand il y a Internet ; la copie gardée seulement quand il n'y en a pas. Les prix ne passent jamais par ici.
const GARDE = 'stryxtrade';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope) || u.pathname.endsWith('/version.json')) return;
  e.respondWith((async () => {
    const boite = await caches.open(GARDE);
    try { const r = await fetch(e.request.mode === 'navigate' ? u.href : e.request, { cache: 'no-cache' }); if (r.ok) boite.put(u.origin + u.pathname, r.clone()); return r; }
    catch (x) { const r = await boite.match(u.origin + u.pathname); if (r) return r; throw x; }
  })());
});
