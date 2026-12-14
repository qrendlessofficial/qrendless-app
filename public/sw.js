/* ===================================================================
   QREndless SAFE-SW-V5-NOPACK — hand-written, never generated.

   MINIMAL APP-SHELL SERVICE WORKER: PWA installability only.
   No fetch handler, no caching, NO OFFLINE SUPPORT. Every network
   request goes straight to the network — nothing is stored or served
   from cache by this file.

   On activate it permanently deletes every cache left behind by the
   retired offline architecture (all legacy qre-* caches, including
   the old offline pack caches), so stale offline data is fully
   removed from user devices.
   =================================================================== */
var LEGACY_CACHE_PREFIX = 'qre-';

function deleteLegacyCaches() {
  return caches.keys().then(function (names) {
    return Promise.all(names.map(function (n) {
      if (n.indexOf(LEGACY_CACHE_PREFIX) === 0) return caches.delete(n);
      return null;
    }));
  }).catch(function () {});
}

self.addEventListener('install', function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    await deleteLegacyCaches();
    await self.clients.claim();
  })());
});

/* Legacy clients (older installed pages) may still send pack cleanup
   messages. Acknowledge them by purging every legacy cache — which the
   activate handler already guarantees — and ignore everything else. */
self.addEventListener('message', function (event) {
  var d = event.data || {};
  if (d && d.type === 'QRE_PACK_CLEANUP') {
    if (event.waitUntil) {
      try { event.waitUntil(deleteLegacyCaches()); } catch (e) {}
    }
  }
});

/* Intentionally NO fetch handler:
   every request bypasses the service worker and hits the network. */
/* =================== END OF sw.js =================== */
