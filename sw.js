// Service worker: makes the portfolio installable and usable offline.
// Pages/CSS/JS: network first (always fresh when online), cache as backup.
// Images: cache first (fast), saved as you browse.
const VERSION = 'v10';
const CORE = 'core-' + VERSION;
const IMG = 'img-' + VERSION;
const CORE_FILES = ['/', '/index.html', '/styles.css', '/script.js', '/projects-data.js', '/projects-meta.js', '/assistant.js',
  '/manifest.webmanifest', '/avatar.svg', '/images/profile.png', '/icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CORE && k !== IMG).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // fonts, social links: browser default
  if (url.pathname.startsWith('/downloads/')) return;   // app installers: never cache
  if (url.pathname.startsWith('/shann-photo-studio/')) return;   // photo editor: large files, browser default

  if (req.destination === 'image') {
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CORE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('/index.html'))));
});
