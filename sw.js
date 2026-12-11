// Navidad 2026 — service worker (offline)
const VER = 'ab875e25f3';
const SHELL = 'vn26-shell-' + VER;
const PHOTOS = 'vn26-photos-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './c.bin',
  './family.jpg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'].concat(["t/bayern21-1.bin", "t/bayern22-1.bin", "t/disney-1.bin", "t/disney-2.bin", "t/disney-3.bin", "t/disney-4.bin", "t/disney-5.bin", "t/eiffel-1.bin", "t/eiffel-2.bin", "t/eiffel-3.bin", "t/eiffel-4.bin", "t/eiffel-5.bin", "t/eurostar-1.bin", "t/eurostar-2.bin", "t/eurostar-3.bin", "t/eurostar-4.bin", "t/eurostar-5.bin", "t/ice-1.bin", "t/saintechapelle-1.bin", "t/saintechapelle-2.bin", "t/saintechapelle-3.bin", "t/saintechapelle-4.bin", "t/saintechapelle-5.bin", "t/seguro-1.bin", "t/seguro-2.bin", "t/seguro-3.bin", "t/seguro-4.bin", "t/seguro-5.bin"].map(p => './' + p));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vn26-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    const isNav = req.mode === 'navigate' || url.pathname.endsWith('/index.html');
    const isData = url.pathname.endsWith('/c.bin');
    if (isData && url.searchParams.has('fresh')) {
      // explicit refresh from the app: network, then update the cache
      e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(SHELL).then(c => c.put('./c.bin', cp)); } return r; }));
      return;
    }
    if (isNav || isData) {
      // instant from cache, update in the background (stale-while-revalidate)
      const key = isNav ? './' : './c.bin';
      e.respondWith(caches.open(SHELL).then(c => c.match(key, { ignoreSearch: true }).then(hit => {
        const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
        if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
        return net.catch(() => caches.match('./index.html'));
      })));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' ||
      (url.hostname === 'drive.google.com' && url.pathname === '/thumbnail') || url.hostname.endsWith('wikimedia.org')) {
    e.respondWith(caches.open(PHOTOS).then(c => c.match(req.url).then(hit => hit || fetch(req.url, url.hostname.startsWith('fonts') ? undefined : { mode: 'no-cors' }).then(r => { c.put(req.url, r.clone()); return r; }))));
  }
});
