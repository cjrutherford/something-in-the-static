// Something in the Static PWA Service Worker
//
// Strategy:
//   - navigation: network-first, so a new deploy is visible on the next launch;
//     falls back to the cached app shell, then to a self-contained offline page.
//   - static assets: stale-while-revalidate, so scripts/styles/images boot offline.
//   - cross-origin and non-GET traffic is never intercepted or cached.
//
// Bump CACHE_VERSION whenever the routing/precache logic changes. The activate
// handler deletes older app caches, so a stale shell cannot survive a deploy.
const CACHE_PREFIX = 'aetheria-vpet-';
const CACHE_VERSION = 'v10';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

// Derive the deployment base from the worker's own URL. This keeps the same
// worker working at `/` and at a subpath such as `/repo-name/` without a
// build-time template. BASE_PATH always ends with `/`.
const BASE_PATH = self.location.pathname.replace(/\/sw\.js$/, '/') || '/';

function appPath(relative = '') {
  return `${BASE_PATH}${String(relative).replace(/^\.?\//, '')}`;
}

// GitHub Pages also hosts a journal at the root. Its HTML must never
// replace the offline game, even when visited after installation.
const INDEX_PATH = appPath(self.GAME_FILE || 'index.html');
const GAME_URL = self.GAME_FILE ? INDEX_PATH : BASE_PATH;
const ASSETS_PATH = appPath('assets/');
const SW_PATH = appPath('sw.js');
const VERSION_PATH = appPath('version.json');

// The shell is fetched during install. Hashed build assets (Vite's
// assets/index-*.js and *.css) are discovered from index.html in
// precacheBuildAssets(), because those requests happen before this worker
// controls the page and would otherwise be missing on a first offline launch.
const STATIC_ASSETS = [
  BASE_PATH,
  INDEX_PATH,
  appPath('favicon-16x16.png'),
  appPath('favicon-32x32.png'),
  appPath('boot-guard.js'),
  appPath('manifest.json'),
  appPath('pwa-192x192.png'),
  appPath('pwa-512x512.png'),
  appPath('pwa-maskable-512x512.png')
];

const PRECACHE_PATHS = new Set(STATIC_ASSETS);
const MAX_CACHE_ENTRIES = 80;

function isCacheable(response) {
  // Only complete, same-origin (basic) 200 responses. This deliberately
  // excludes opaque, CORS and redirected/partial responses.
  return !!response && response.status === 200 && response.type === 'basic';
}

function isStaticAsset(url, request) {
  if (url.pathname === VERSION_PATH) return false;
  if (url.pathname.startsWith(ASSETS_PATH)) return true;
  if (['script', 'style', 'font', 'image', 'manifest', 'worker'].includes(request.destination)) return true;
  return /\.(?:js|mjs|css|png|jpe?g|webp|svg|ico|woff2?|json|aether)$/i.test(url.pathname);
}

async function precacheBuildAssets(cache) {
  // Fetch the deployed shell directly (bypass the HTTP cache) so the cached
  // copy and the asset list match the deploy that installed this worker.
  const indexResponse = await fetch(INDEX_PATH, { cache: 'reload' });
  if (!indexResponse.ok) return;

  const html = await indexResponse.clone().text();
  await cache.put(INDEX_PATH, indexResponse.clone());
  await cache.put(BASE_PATH, indexResponse.clone());

  const assets = new Set();
  const assetPattern = /(?:src|href)=["']([^"'?#]+)["']/g;
  let match;
  while ((match = assetPattern.exec(html))) {
    const raw = match[1];
    if (!/\.(?:js|mjs|css)(?:$|\?)/i.test(raw) && !raw.includes('assets/')) continue;
    try {
      assets.add(new URL(raw, self.location.origin + BASE_PATH).pathname);
    } catch {
      // Ignore malformed attribute values.
    }
  }

  // Best-effort: one missing optional asset must not abort the whole install.
  // Lazily imported chunks (the pixel sprite engine and its species batches)
  // never appear in index.html, so follow the chunk names each script names
  // until no new ones turn up. Otherwise a first offline launch has no art.
  const assetDir = new URL('assets/', self.location.origin + BASE_PATH).pathname;
  const chunkPattern = /["'`](?:\.\/|assets\/)([\w.-]+\.(?:js|css))["'`]/g;
  const seen = new Set();
  let wave = [...assets];
  while (wave.length) {
    wave.forEach(url => seen.add(url));
    const found = await Promise.allSettled(wave.map(async (assetUrl) => {
      const response = await fetch(assetUrl, { cache: 'reload' });
      if (!isCacheable(response)) return [];
      await cache.put(assetUrl, response.clone());
      if (!/\.m?js$/i.test(assetUrl)) return [];
      const names = [];
      for (const m of (await response.text()).matchAll(chunkPattern)) names.push(assetDir + m[1]);
      return names;
    }));
    wave = [...new Set(found.flatMap(r => (r.status === 'fulfilled' ? r.value : [])))].filter(u => !seen.has(u));
  }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);

  // Per-asset so a single 404 (e.g. a host without favicon.svg) cannot block
  // install and leave the app without any service worker.
  await Promise.allSettled(
    STATIC_ASSETS.map(async (url) => {
      const response = await fetch(url, { cache: 'reload' });
      if (isCacheable(response)) await cache.put(url, response);
    })
  );

  await precacheBuildAssets(cache).catch(() => {
    // Offline boot still works after the next successful navigation; install
    // should not fail because asset discovery failed.
  });
}

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHE_ENTRIES) return;

  const removable = keys.filter((request) => {
    try {
      return !PRECACHE_PATHS.has(new URL(request.url).pathname);
    } catch {
      return true;
    }
  });
  const excess = keys.length - MAX_CACHE_ENTRIES;
  await Promise.all(removable.slice(0, excess).map((request) => cache.delete(request)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

function createOfflineResponse() {
  const html = `<!doctype html>
<html lang="en" data-aetheria-offline="true">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#07090e">
<title>Something in the Static — Offline</title>
<style>
  :root { color-scheme: dark; }
  html, body { height: 100%; margin: 0; }
  body {
    display: grid; place-items: center; padding: 24px;
    background: #07090e; color: #f8fafc;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  .card {
    width: min(520px, 100%); box-sizing: border-box; padding: 22px;
    border: 1px solid #f43f5e; border-radius: 16px; background: #0d1422;
    box-shadow: 0 0 40px rgba(244, 63, 94, 0.12);
  }
  h1 { margin: 0 0 10px; color: #f43f5e; font-size: 1.05rem; letter-spacing: 0.06em; }
  p { margin: 0 0 14px; color: #cbd5e1; font-size: 0.85rem; line-height: 1.55; }
  a[role="button"] {
    display: inline-block; padding: 9px 16px; border-radius: 10px;
    border: 1px solid #38bdf8; background: #0ea5e9; color: #fff;
    font: inherit; font-weight: 700; text-decoration: none; cursor: pointer;
  }
</style>
</head>
<body>
  <main class="card" role="alert">
    <h1>SOMETHING IN THE STATIC // OFFLINE</h1>
    <p>The sanctuary shell has not been cached on this device yet. Reconnect to the network and reload once; Something in the Static will then launch offline.</p>
    <a href="" role="button">RETRY CONNECTION</a>
  </main>
</body>
</html>`;

  return new Response(html, {
    status: 503,
    statusText: 'Service Unavailable',
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function createOfflineAssetResponse() {
  return new Response('', {
    status: 504,
    statusText: 'Gateway Timeout',
    headers: { 'Cache-Control': 'no-store' }
  });
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (isCacheable(response) && (!self.GAME_FILE || new URL(request.url).pathname === INDEX_PATH)) {
      // Await the write: the worker may be stopped as soon as the response is
      // returned, so a fire-and-forget put could leave the shell stale.
      await cache.put(INDEX_PATH, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(INDEX_PATH);
    if (cached) return cached;
    return createOfflineResponse();
  }
}

function revalidate(request, url) {
  return fetch(request).then(async (response) => {
    if (isCacheable(response) && isStaticAsset(url, request)) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
        await trimCache(cache);
      } catch {
        // A cache write failure must never turn a good network response into
        // an error for the page.
      }
    }
    return response;
  });
}

function handleAsset(event, request, url) {
  const network = revalidate(request, url);
  // Registered synchronously with the event so the background refresh is not
  // killed when the cached response is served immediately.
  event.waitUntil(network.catch(() => {}));

  event.respondWith(
    (async () => {
      let cached = null;
      try {
        cached = await caches.match(request, { cacheName: CACHE_NAME });
      } catch {
        // Fall through to the network if CacheStorage is unavailable.
      }
      if (cached) return cached;
      try {
        return await network;
      } catch {
        return createOfflineAssetResponse();
      }
    })()
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin (PeerJS, CDNs), the worker script itself, or
  // the deployment version manifest. Intercepting sw.js can pin an old worker
  // and delay deploys; caching version.json would hide available updates.
  if (url.origin !== self.location.origin) return;
  if (url.pathname === SW_PATH || url.pathname === VERSION_PATH) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  handleAsset(event, request, url);
});

// Handle Android / PWA Companion Notification Actions (Feed, Clean, Open Bubble)
self.addEventListener('notificationclick', (event) => {
  const action = event.notification.data?.sanctuary ? 'sanctuary' : event.action || 'open_bubble';
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (self.GAME_FILE && new URL(client.url).pathname !== INDEX_PATH) continue;
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'AETHERIA_NOTIFICATION_ACTION',
            action
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        const targetUrl = action === 'sanctuary' ? GAME_URL : action === 'open_bubble'
          ? `${GAME_URL}?mode=bubble`
          : `${GAME_URL}?mode=bubble&care=${encodeURIComponent(action)}`;
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
