// Keeps a copy of the site so it still opens (with the Kitty game) when there is no internet.
// Network first: visitors always get the latest version when online.
const CACHE = 'afia-site-v2';
const CORE = [
  './',
  'index.html',
  'style.css',
  'script.js',
  'intro.js',
  'game.js',
  'assets/afia.jpg',
  'assets/afia-cover.jpg',
  'assets/logos/buet.svg',
  'assets/logos/dcc.svg',
  'assets/logos/ywca-crop.png',
  'assets/projects/iron-spider.jpg',
  'assets/projects/iron-spider-2.jpg',
  'assets/projects/lfr.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // leave Google Fonts etc. alone
  if (/\.(pdf|mp4)$/i.test(url.pathname)) return;        // don't store big files
  if (url.searchParams.has('probe')) return;             // connection check: always ask the real network

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then(hit =>
          hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())
        )
      )
  );
});
