// ─── Custom Service Worker Message Handler (v40n) ──────────────────────────
// This file is imported by the main SW via workboxOptions.importScripts.
// It adds a message handler for 'CLEAR_CACHES_AND_SKIP_WAITING' that:
//   1. Clears ALL SW caches (caches.keys() + caches.delete())
//   2. Calls self.skipWaiting() to activate the new SW immediately
//
// This is called by SWUpdateNotifier.handleUpdateNow() when the user clicks
// "Update Now" on the PWA update notification.
//
// Without this, the old SW's precache entries persist even after the new SW
// activates → SW serves stale HTML → user sees old version after deploy.

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_CACHES_AND_SKIP_WAITING') {
    // Clear ALL caches
    event.waitUntil(
      (async () => {
        try {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
          console.log('[Custom SW] Cleared all caches:', cacheNames);
        } catch (e) {
          console.error('[Custom SW] Failed to clear caches:', e);
        }
        // Activate the new SW immediately
        self.skipWaiting();
      })()
    );
  }

  // Also handle the standard SKIP_WAITING message (for backward compatibility)
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ─── On activate: clear old caches ──────────────────────────────────────────
// When the new SW activates, clean up ALL old cache entries.
// This is a belt-and-suspenders approach alongside cleanupOutdatedCaches.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        // Delete ALL caches — the new SW will re-populate them on next fetch.
        // This ensures no stale HTML/JS from the old SW persists.
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.log('[Custom SW] Activated — cleared all old caches:', cacheNames);
        // Take control of all clients immediately
        await self.clients.claim();
      } catch (e) {
        console.error('[Custom SW] Activate cleanup failed:', e);
      }
    })()
  );
});
