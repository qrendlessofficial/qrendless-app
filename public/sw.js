// QREndless Service Worker - Cache-First App Shell (v4)
// ────────────────────────────────────────────────────────────────────────────
// Strategy (Item 2.3 — offline page caching):
//   • App shell (HTML, CSS, JS, images, fonts) → CACHE-FIRST.
//     Serve from cache immediately; fall back to network only on cache miss.
//     Every successful network response is cached for next time.
//     This means a user who refreshes while OFFLINE sees the app instead of
//     a browser error page — as long as they've visited once while online.
//   • API calls (/api/*) → NETWORK-ONLY (never cached; data must be fresh).
//   • Google Fonts (cross-origin) → CACHE-FIRST with a dedicated cache.
//
// Bumping CACHE_NAME invalidates all previously cached assets from v1–v3.
//
// v4 changes (master implementation prompt Item 2.3):
//   - Switched app shell from network-first → cache-first so offline refresh
//     works reliably. Network-first required a network roundtrip on every
//     load, which failed hard when offline.
//   - Pre-cache the main page + static assets on install.
//   - API requests explicitly excluded from caching (data integrity).

const CACHE_NAME = 'qrendless-v5';
const OFFLINE_URL = '/';
const FONT_CACHE_NAME = 'qrendless-fonts-v5';

// Pre-cached on install so the app shell is available offline after the FIRST
// visit. (We can't list every hashed JS/CSS chunk because their names change
// on each build — those get cached on first fetch via the runtime handler.)
const PRECACHE_URLS = [
  '/',
  '/favicon.svg',
  '/favicon.ico',
  '/manifest.json',
];

// Cross-origin Google Fonts — cached in a separate cache to avoid
// opaque-response confusion. Versioned URLs make them safe to cache forever.
const FONT_URL_PATTERNS = [
  /^https:\/\/fonts\.googleapis\.com\//,
  /^https:\/\/fonts\.gstatic\.com\//,
];

// Same-origin API routes — NEVER cached. These return dynamic data (short-link
// redirects, scan results) that must always be fresh.
const API_PATH_PATTERN = /^\/api\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // addAll is atomic: if ANY URL fails, none are cached. We use individual
      // put() calls so a single 404 (e.g., favicon.ico missing in dev) doesn't
      // break the whole precache.
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {
            /* ignore individual precache failures */
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Delete ALL old caches (any cache whose name !== current CACHE_NAME / FONT_CACHE_NAME)
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== FONT_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only intercept GET. POST/PUT/DELETE pass through to the network.
  if (req.method !== 'GET') return;

  // ── Google Fonts: cache-first (cross-origin, immutable, versioned) ──
  if (FONT_URL_PATTERNS.some((re) => re.test(url.href))) {
    event.respondWith(
      caches.open(FONT_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh.status === 200) cache.put(req, fresh.clone());
          return fresh;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // ── API routes: network-only (never cache dynamic data) ──
  if (url.origin === self.location.origin && API_PATH_PATTERN.test(url.pathname)) {
    event.respondWith(fetch(req).catch(() => new Response(
      JSON.stringify({ error: 'offline' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )));
    return;
  }

  // ── App shell (HTML/CSS/JS/images on same origin): cache-first ──
  // This is the core of Item 2.3. Serve from cache immediately; only hit the
  // network on a cache miss. Cache every successful response so subsequent
  // offline loads succeed.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) {
        // Stale-while-revalidate: return cache immediately, refresh in background.
        fetch(req)
          .then((fresh) => {
            if (fresh && fresh.status === 200) {
              cache.put(req, fresh.clone()).catch(() => { /* ignore */ });
            }
          })
          .catch(() => { /* offline — keep serving cache */ });
        return cached;
      }
      // Cache miss — go to network.
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200 && fresh.type !== 'opaque') {
          cache.put(req, fresh.clone()).catch(() => { /* ignore */ });
        }
        return fresh;
      } catch {
        // Offline + cache miss. For navigation requests, fall back to the
        // cached root page so the user sees the app instead of a browser
        // error. For other assets, return a 503.
        if (req.mode === 'navigate') {
          const offlinePage = await cache.match(OFFLINE_URL);
          if (offlinePage) return offlinePage;
        }
        return new Response('Offline and resource not cached.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain' },
        });
      }
    })
  );
});
