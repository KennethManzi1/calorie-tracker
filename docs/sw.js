// Network first, so updates arrive on the next open. The saved copy is for when there is no connection.
const SHELL = 'ct-shell', PHOTOS = 'ct-photos';
const FILES = ['./', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.includes('/_blob/')) { e.respondWith(caches.open(PHOTOS).then(c => c.match(u.href)).then(r => r || new Response('', { status: 404 }))); return; }
  // Never store the address that carries a sign-in code.
  const page = e.request.mode === 'navigate', key = page ? self.registration.scope : e.request;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !(page && u.search)) { const copy = r.clone(); e.waitUntil(caches.open(SHELL).then(c => c.put(key, copy))); } return r; })
    .catch(() => caches.open(SHELL).then(c => c.match(key)).then(r => r || Response.error())));
});
