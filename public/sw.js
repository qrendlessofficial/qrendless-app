/* ===================================================================
   QREndless SAFE-SW-V3-OFFLINE - hand-written, never generated.
   HTML = network-first, assets = cache-first, caches = buildId-named.
   =================================================================== */
var VERSION_URL = '/version.json';
var VCHECK_GAP = 60 * 60 * 1000; /* 1 hour */
var PAGES_LIMIT = 4000;  /* every sitemap page (1769) + its RSC flight
                            payload (1769) + headroom for new tools/blogs */
var STATIC_LIMIT = 1200; /* room for ALL build chunks (lazy libs incl.) +
                            the measured 311 page-referenced assets */
var lastCheck = 0;
var curStatic = null;
var curPages = null;
var trimTick = 0;

var OFFLINE_HTML = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
'<title>Offline - QREndless</title><style>html,body{margin:0;padding:0}' +
'body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#fff;' +
'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;' +
'text-align:center;box-sizing:border-box}main{max-width:440px}' +
'h1{font-size:22px;margin:0 0 12px}p{font-size:14px;line-height:1.6;opacity:.75;' +
'margin:0 0 24px}a{display:inline-block;background:#2224d4;color:#fff;' +
'text-decoration:none;font-weight:600;padding:12px 22px;border-radius:9999px;' +
'font-size:14px}</style></head><body><main><h1>You are offline</h1>' +
'<p>This page was not saved for offline use yet. Every tool you opened ' +
'before - and everything saved with Save all tools for offline - still ' +
'works with zero internet.</p><a href="/">Go to homepage</a></main></body></html>';

function isStaticAsset(url) {
  var p = url.pathname;
  return p.indexOf('/_next/static/') === 0 ||
         p.indexOf('/images/') === 0 ||
         p.indexOf('/demo-images/') === 0 ||
         p.indexOf('/fonts/') === 0 ||
         p.indexOf('/js/') === 0 ||
         p.indexOf('/icon-') === 0 ||
         p === '/favicon.ico' ||
         p === '/favicon.svg' ||
         p === '/pdf-worker.min.mjs' ||
         p === '/manifest.json';
}

/* RSC flight payload (trailingSlash:true + output:'export' layout):
   EVERY client-side navigation fetches /<path>/index.txt with Accept
   text/x-component - NOT html, NOT a static asset. Without handling,
   offline taps on any internal link died silently (the "only 3 tools
   work offline" bug). Cache them in the pages cache, network-first. */
function isFlightUrl(url) {
  return url.pathname.endsWith('/index.txt');
}

function flightPathFor(pathname) {
  return pathname.endsWith('/') ? pathname + 'index.txt'
                                : pathname + '/index.txt';
}

function trimCache(name, limit) {
  if (!name) return Promise.resolve();
  /* Throttled: cache.keys() per put was O(n²) across a full 1769-page
     pack (3M+ key listings on a phone). Every 25th put is plenty -
     FIFO overshoot stays within 25 entries of the cap. */
  trimTick++;
  if (trimTick % 25 !== 0) return Promise.resolve();
  return caches.open(name).then(function (cache) {
    return cache.keys().then(function (keys) {
      if (keys.length <= limit) return null;
      return Promise.all(keys.slice(0, keys.length - limit).map(function (k) {
        return cache.delete(k);
      }));
    });
  }).catch(function () {});
}

function readBuild() {
  return fetch(VERSION_URL, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { return (j && j.buildId) ? String(j.buildId) : null; })
    .catch(function () { return null; });
}

function adoptBuild(build) {
  curStatic = 'qre-static-' + build;
  curPages = 'qre-pages-' + build;
}

function purgeNonCurrent() {
  return caches.keys().then(function (names) {
    return Promise.all(names.map(function (n) {
      if (n === curStatic || n === curPages) return null;
      return caches.delete(n);
    }));
  }).catch(function () {});
}

function syncBuildCaches(force) {
  var now = Date.now();
  if (!force && now - lastCheck < VCHECK_GAP) return Promise.resolve();
  lastCheck = now;
  return readBuild().then(function (build) {
    if (!build) return null;
    if (curStatic === 'qre-static-' + build) return null;
    adoptBuild(build);
    return purgeNonCurrent().then(function () {
      return caches.open(curStatic);
    }).then(function () {
      return caches.open(curPages);
    });
  }).catch(function () {});
}

function warmPageAssets(htmlText) {
  if (!htmlText) return;
  /* Same-origin assets a page references directly (architecture table:
     the page's own JS/CSS/fonts/images so it is FULLY offline-capable,
     not just the HTML). Lazy-loaded chunks and /pdf-worker.min.mjs are
     covered by the offline pack's asset-manifest phase. */
  var re = /\/(?:_next\/static\/[^"'\s\\<>]+?|images\/[^"'\s\\<>]+?|demo-images\/[^"'\s\\<>]+?|fonts\/[^"'\s\\<>]+?|js\/[^"'\s\\<>]+?)\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico|ttf)/g;
  var seen = {};
  var found = [];
  var m;
  while ((m = re.exec(htmlText)) !== null) {
    if (!seen[m[0]]) { seen[m[0]] = 1; found.push(m[0]); }
  }
  if (!found.length) return;
  var name = curStatic || 'qre-static-tmp';
  caches.open(name).then(function (cache) {
    /* Limited concurrency (4): a warm storm of dozens of parallel
       fetches starves the browser's per-host connection pool and can
       interrupt in-flight page puts. Sequential batches keep the
       warming reliable and burst-free. */
    var queue = found.slice(0);
    function next() {
      var p = queue.shift();
      if (!p) return Promise.resolve();
      return cache.match(p).then(function (hit) {
        if (hit) return null;
        return fetch(new Request(self.location.origin + p, { cache: 'no-store' }))
          .then(function (r) {
            if (r && r.ok) { try { return cache.put(p, r); } catch (e) {} }
            return null;
          }).catch(function () {});
      }).catch(function () {}).then(function () {
        return next();
      });
    }
    return Promise.all([next(), next(), next(), next()]);
  }).catch(function () {});
}

function warmFlight(pageUrl) {
  /* Fetch and store the page's RSC flight payload (/path/index.txt) so
     OFFLINE client-side navigation (tapping links inside the site)
     works, not just cold loads. Runs in waitUntil chained after
     warmPageAssets - one extra sequential fetch per page, no burst. */
  try {
    var fp = flightPathFor(new URL(pageUrl).pathname);
    var furl = self.location.origin + fp;
    var name = curPages || 'qre-pages-tmp';
    caches.open(name).then(function (cache) {
      return cache.match(fp).then(function (hit) {
        if (hit) return null;
        return fetch(furl, { cache: 'no-store' }).then(function (r) {
          if (r && r.ok) {
            try { return cache.put(new Request(furl, { method: 'GET' }), r); }
            catch (e) {}
          }
          return null;
        });
      });
    }).catch(function () {});
  } catch (e) {}
}

function networkFirstPage(req, event, isFlight) {
  return (async function () {
    syncBuildCaches(false);
    var cached = null;
    try {
      cached = await caches.match(req, { ignoreSearch: true });
    } catch (e) {}
    var fresh = null;
    try {
      if (cached) {
        /* Slow-network guard: if a saved copy exists, give the
           network 3.5s, else serve the copy. No copy -> keep
           waiting for the network (never fake an offline page
           on a slow first visit). */
        fresh = await Promise.race([
          fetch(req),
          new Promise(function (resolve) {
            setTimeout(function () { resolve(null); }, 3500);
          })
        ]);
      } else {
        fresh = await fetch(req);
      }
    } catch (e) {}
    if (fresh && fresh.ok && fresh.type !== 'opaqueredirect') {
      var name = curPages || 'qre-pages-tmp';
      try {
        var cache = await caches.open(name);
        /* Await the put: guarantees the offline copy is fully stored
           while the connection is alive. Floating puts can lose the
           stream race under rapid fetches and fail silently. Body is
           buffered by the clone, so the page render start is not
           delayed.
           Rebuild the request for storage: Cache.put rejects browser
           navigation requests (mode 'navigate'). Keyed by the CLEAN
           URL (query stripped) so every later navigation to the page
           matches the copy regardless of tracking params.
           (Found by the real-browser offline test - without this,
           zero navigations would ever be stored.) */
        var path = '/';
        try { path = new URL(req.url).pathname; } catch (e) {}
        var cleanUrl = self.location.origin + path;
        await cache.put(new Request(cleanUrl, { method: 'GET' }),
                        fresh.clone());
      } catch (e) {}
      if (!isFlight) {
        try {
          var warmP = fresh.clone().text().then(function (t) {
            warmPageAssets(t);
            return warmFlight(req.url);
          }).then(function () {
            return trimCache(name, PAGES_LIMIT);
          }).catch(function () {});
          if (event && event.waitUntil) { event.waitUntil(warmP); }
        } catch (e) {}
      }
      return fresh;
    }
    if (fresh) return fresh; /* non-ok or redirect: pass through */
    if (cached) return cached; /* timeout won, or network died */
    if (isFlight) {
      /* Router expects a flight payload - never feed it HTML. An
         empty 504 is the honest, safe answer for a never-saved page. */
      return new Response('', { status: 504, statusText: 'Offline' });
    }
    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8',
                 'Cache-Control': 'no-store' }
    });
  })();
}

function cacheFirst(req, limit, allowOpaque) {
  return (async function () {
    try {
      var hit = await caches.match(req);
      if (hit) return hit;
      var fresh = await fetch(req);
      if (fresh && (fresh.ok || (allowOpaque && fresh.type === 'opaque'))) {
        var name = curStatic || 'qre-static-tmp';
        try {
          var cache = await caches.open(name);
          await cache.put(req, fresh.clone());
          trimCache(name, limit);
        } catch (e) {}
      }
      return fresh;
    } catch (e) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })();
}

self.addEventListener('install', function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var build = await readBuild();
    if (build) {
      adoptBuild(build);
      await purgeNonCurrent();
      try { await caches.open(curStatic); } catch (e) {}
      try { await caches.open(curPages); } catch (e) {}
      lastCheck = Date.now();
    }
    /* build unreadable (rare, transient): never purge blindly and
       never cache under a wrong name - lastCheck stays 0 so the very
       next navigation re-checks /version.json and adopts the real
       build (purge still happens then, one navigation later). */
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  if (url.origin !== self.location.origin) {
    var h = url.hostname;
    if (h === 'fonts.googleapis.com' || h === 'fonts.gstatic.com') {
      event.respondWith(cacheFirst(req, STATIC_LIMIT, true));
    }
    return; /* all other cross-origin: never touched, never cached.
               Opaque cache.put is allowed ONLY for the two font
               hosts above - tiny, count-capped files. */
  }

  /* RSC flight FIRST - a router fetch never carries text/html and must
     never be mistaken for a passthrough (the offline-navigation bug). */
  if (isFlightUrl(url)) {
    event.respondWith(networkFirstPage(req, event, true));
    return;
  }

  var accept = '';
  try { accept = req.headers.get('accept') || ''; } catch (e) {}
  var isNav = req.mode === 'navigate' || accept.indexOf('text/html') !== -1;
  if (isNav) { event.respondWith(networkFirstPage(req, event, false)); return; }

  if (isStaticAsset(url)) { event.respondWith(cacheFirst(req, STATIC_LIMIT, false)); return; }

  /* version.json, update-guard.js, sitemap.xml, robots.txt, ads, GA,
     CF beacon, anything else: pure network passthrough. */
});
/* =================== END OF sw.js =================== */
