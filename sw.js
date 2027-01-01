const CACHE_NAME = 'dylan-srs-pwa-v32.0';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.v30.min.css?v=32',
  './css/csm-theme.v30.min.css?v=32',
  './js/01-state-tts.v30.min.js?v=32',
  './js/02-srs-core.v30.min.js?v=32',
  './js/03-review-combat.v30.min.js?v=32',
  './js/04-vocab-sync-podcast.v30.min.js?v=32',
  './js/05-csm-tactile.v30.min.js?v=32',
  './js/06-v24-pro.v30.min.js?v=32',
  './js/06-v26-pro.v30.min.js?v=32',
  './assets/banner-samurai.webp',
  './assets/banner-squad.png',
  './assets/csm-denji-run.png',
  './assets/csm-denji-sit.png',
  './assets/csm-pochita-run.png',
  './assets/csm-pochita-sleep.png',
  './assets/hero-nana.webp',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-64.png',
  './assets/porsche-lizard.webp',
  './assets/porsche-noir.webp',
  './assets/porsche-red.webp',
  './assets/porsche-sakura.webp',
  './assets/strip-01.webp',
  './assets/strip-02.webp',
  './assets/strip-03.webp',
  './assets/wing-d1.webp',
  './assets/wing-d2.webp',
  './assets/wing-d3.webp',
  './assets/wing-d4.webp',
  './assets/wing-r1.webp',
  './assets/wing-r2.webp',
  './assets/wing-r3.webp',
  './assets/wing-r4.webp',
  './assets/wing-s1.webp',
  './assets/wing-s2.webp',
  './assets/wing-s3.webp',
  './assets/wing-s4.webp',
  './assets/wing-v1.webp',
  './assets/wing-v2.webp',
  './assets/wing-v3.webp',
  './assets/wing-v4.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('dylan-srs-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range') || /\.(mp4|webm|ogg)$/i.test(url.pathname)) return;

  const isHtmlNav = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (isHtmlNav) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  if (
    url.pathname.includes('/css/') ||
    url.pathname.includes('/js/') ||
    url.pathname.endsWith('/manifest.webmanifest')
  ) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req).then((resp) => {
            if (resp && resp.ok && resp.type === 'basic') {
              cache.put(req, resp.clone()).catch(() => {});
            }
            return resp;
          }).catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
  }
});
