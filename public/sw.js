/* Randomizer service worker.
   __BUILD_ID__ is replaced at build time so each release owns a separate cache. */
const BUILD_ID = '__BUILD_ID__';
const CACHE = 'randomizer-' + BUILD_ID;
const CORE = ['/', '/index.html', '/offline.html', '/manifest.webmanifest', '/favicon.svg', '/favicon.ico', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png'];
const ASSET_RE = /assets\/[\w.\-]+\.(?:js|css)/g;

async function fetchInto(cache, url, scan) {
  try {
    const res = await fetch(url, { cache: 'reload' });
    if (!res.ok) return [];
    const found = scan ? ((await res.clone().text()).match(ASSET_RE) || []) : [];
    await cache.put(url, res);
    return found;
  } catch (e) {
    return [];
  }
}

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(CORE.map((url) => fetchInto(cache, url, false)));
  const index = await cache.match('/index.html');
  if (!index) throw new Error('index.html could not be cached');
  const html = await index.clone().text();
  const first = Array.from(new Set(html.match(ASSET_RE) || []));
  const found = await Promise.all(first.map((a) => fetchInto(cache, '/' + a, a.endsWith('.js'))));
  const lazy = new Set();
  found.forEach((list) => list.forEach((a) => { if (first.indexOf(a) === -1) lazy.add(a); }));
  await Promise.all(Array.from(lazy).map((a) => fetchInto(cache, '/' + a, false)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('randomizer-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function handleNavigation(request) {
  const cache = await caches.open(CACHE);
  const shell = await cache.match('/index.html');
  if (shell) return shell;
  try {
    return await fetch(request);
  } catch (e) {
    const offline = await cache.match('/offline.html');
    return offline || new Response('Offline', { status: 503 });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res && res.ok && res.type === 'basic') cache.put(request, res.clone());
    return res;
  } catch (e) {
    return new Response('', { status: 504 });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { event.respondWith(handleNavigation(req)); return; }
  event.respondWith(cacheFirst(req));
});
