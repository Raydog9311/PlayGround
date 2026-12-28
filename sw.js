// Ember the Dragon — offline app-shell service worker.
// Everything the game needs is cached locally on first visit so it can be
// replayed with no network connection.
const VERSION = 'ember-dragon-v4';
const FONT_DIR = './assets/fonts/';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/main.js',
  './js/terrain.js',
  './js/layout.js',
  './js/models.js',
  './js/world.js',
  './js/fx.js',
  './js/audio.js',
  './vendor/three/three.module.min.js',
  './vendor/three/three.core.min.js',
  `${FONT_DIR}fredoka-latin-500-normal.woff2`,
  `${FONT_DIR}fredoka-latin-600-normal.woff2`,
  `${FONT_DIR}fredoka-latin-700-normal.woff2`,
  `${FONT_DIR}lilita-one-latin-400-normal.woff2`,
  `${FONT_DIR}nunito-latin-600-normal.woff2`,
  `${FONT_DIR}nunito-latin-700-normal.woff2`,
  `${FONT_DIR}nunito-latin-800-normal.woff2`,
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => { /* best-effort: missing optional asset shouldn't break install */ })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // Navigations: network first, fall back to the cached shell when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  // Static assets: cache-first, then quietly refresh the cache in the background.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
