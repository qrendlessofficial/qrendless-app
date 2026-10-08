// ─── Custom Service Worker Message Handler (v40n) ──────────────────────────
// This file is imported by the main SW via workboxOptions.importScripts.
//
// CRITICAL FIX (offline PWA): The previous version deleted ALL caches on
// activate, which destroyed the runtime caches (spa-navigation, next-static-chunks,
// static-assets) that are essential for offline functionality. Now we only
// delete caches that don't match the current SW version, preserving runtime
// caches so the PWA works offline.
//
// Also defines self.fallback() — the handlerDidError callback used by all
// runtime caching routes. When a request fails AND there's no cache match,
// this serves /offline.html for navigation requests (so users see a proper
// "You're offline" page instead of the browser's "This site can't be reached").

// ─── Define self.fallback for handlerDidError ───────────────────────────────
// Used by all Workbox runtime routes when both network and cache fail.
// For navigation requests: serve the cached /offline.html fallback page.
// For other requests: return a Response.error() (browser handles gracefully).
self.fallback = async (request) => {
  try {
    // Only serve offline.html for navigation (HTML page) requests
    if (request.mode === 'navigate' || request.destination === 'document') {
      const cache = await caches.open('offline-fallback');
      let cachedResponse = await cache.match('/offline.html');
      if (!cachedResponse) {
        // Try to cache /offline.html on first failure (if it's in precache)
        const precache = await caches.keys();
        for (const name of precache) {
          if (name.includes('precache')) {
            const pc = await caches.open(name);
            cachedResponse = await pc.match('/offline.html');
            if (cachedResponse) {
              await cache.put('/offline.html', cachedResponse.clone());
              break;
            }
          }
        }
      }
      if (cachedResponse) {
        return cachedResponse;
      }
    }
  } catch (e) {
    console.error('[Custom SW] Fallback failed:', e);
  }
  return Response.error();
};

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_CACHES_AND_SKIP_WAITING') {
    // Clear ALL caches (explicit user-triggered update — they want a clean slate)
    event.waitUntil(
      (async () => {
        try {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
          console.log('[Custom SW] Cleared all caches (user update):', cacheNames);
        } catch (e) {
          console.error('[Custom SW] Failed to clear caches:', e);
        }
        self.skipWaiting();
      })()
    );
  }

  // Standard SKIP_WAITING message (backward compatibility)
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ─── On activate: clear stale HTML cache + preserve static asset caches ────
// v54: Now CLEARS the 'spa-navigation' cache on activate. This is the cache
// that held old HTML pages from the previous NetworkFirst strategy. With
// NetworkOnly, this cache is no longer used — clearing it ensures:
//   1. No stale HTML remains in the SW's Cache Storage
//   2. Even the old SW (if still running during the update race condition)
//      can't serve stale cached HTML (cache is empty → falls through to network)
// Other caches (next-static-chunks, static-assets) are PRESERVED for offline.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        // v54: Delete stale HTML cache from the old NetworkFirst strategy
        const deleted = await caches.delete('spa-navigation');
        if (deleted) {
          console.log('[Custom SW] Cleared stale HTML cache (spa-navigation) — users will see latest version');
        }
        // Take control of all clients immediately
        await self.clients.claim();
        console.log('[Custom SW] Activated — static asset caches preserved, HTML cache cleared');
      } catch (e) {
        console.error('[Custom SW] Activate failed:', e);
      }
    })()
  );
});
