/* GURI service worker — offline fallback + caching for static assets.
 * Navigation: network first, falls back to the cached app shell, then offline.html.
 * Static assets (/assets/*, icons, fonts): cache first.
 * Property photos (cross-origin): stale-while-revalidate with a size cap.
 */
const VERSION = 'guri-v1';
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const IMAGE_CACHE = `${VERSION}-images`;
const SHELL = ['./', './index.html', './offline.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const IMAGE_LIMIT = 120;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trimCache(name, limit) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length > limit) await cache.delete(keys[0]);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // App navigations: network first, fall back to shell, then offline page.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(async () => (await caches.match('./index.html')) || (await caches.match('./offline.html'))),
    );
    return;
  }

  // Same-origin static assets: cache first.
  if (url.origin === self.location.origin && (url.pathname.includes('/assets/') || url.pathname.startsWith('/icons/'))) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(ASSET_CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  // Property photos and map tiles are not cached for privacy and freshness, except photos.
  if (req.destination === 'image' && url.hostname.endsWith('pexels.com') || (req.destination === 'image' && url.hostname.includes('supabase'))) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        const network = fetch(req).then((res) => {
          if (res.ok || res.type === 'opaque') {
            cache.put(req, res.clone());
            trimCache(IMAGE_CACHE, IMAGE_LIMIT);
          }
          return res;
        });
        return hit || network.catch(() => new Response('', { status: 504 }));
      }),
    );
  }
});
