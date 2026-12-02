/* Steno + TNPSC Drill — service worker (works on GitHub Pages, any sub-path) */
const VERSION = 'steno-drill-v4';          // bump this (v2, v3 ...) whenever you upload a new index.html
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];
const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // addAll would fail the whole install if one file is missing, so add one by one
    await Promise.all(CORE.map(u => cache.add(u).catch(() => {})));
    try { await cache.add(new Request(JSZIP, { mode: 'no-cors' })); } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Only handle same-origin files and the JSZip CDN; let everything else (e.g. Firebase sync) go straight to network
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && req.url !== JSZIP) return;

  // Page loads: network first (so new uploads show up), fall back to cache when offline
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req.url, { cache: 'no-cache' });   // skip the browser/GitHub HTTP cache so updates show up at once
        const cache = await caches.open(VERSION);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (_) {
        return (await caches.match('./index.html')) || (await caches.match('./')) ||
               new Response('Offline', { status: 503, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Everything else: cache first, refresh in background
  e.respondWith((async () => {
    const cached = await caches.match(req);
    const network = fetch(req).then(async (res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        const cache = await caches.open(VERSION);
        cache.put(req, res.clone());
      }
      return res;
    }).catch(() => null);
    return cached || (await network) || new Response('', { status: 504 });
  })());
});
