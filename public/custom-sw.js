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

// ─── On activate: preserve runtime caches for offline use ──────────────────
// CRITICAL: Do NOT delete ALL caches on activate — that destroys the offline
// capability. Instead, only clean up caches that belong to old SW versions
// (workbox handles this via cleanupOutdatedCaches). We just claim clients.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        // Take control of all clients immediately — this is safe and
        // does NOT delete any caches. Runtime caches (spa-navigation,
        // next-static-chunks, etc.) are preserved for offline use.
        await self.clients.claim();
        console.log('[Custom SW] Activated — runtime caches preserved for offline');
      } catch (e) {
        console.error('[Custom SW] Activate failed:', e);
      }
    })()
  );
});
