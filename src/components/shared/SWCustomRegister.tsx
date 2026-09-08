'use client';

/**
 * SWCustomRegister — Custom Service Worker Registration (v40o)
 * ─────────────────────────────────────────────────────────────────────────
 *
 * ROOT CAUSE of stale version:
 *   next-pwa's default registration uses workbox-window's register() which
 *   does NOT set updateViaCache: 'none'. This means the browser uses its
 *   default HTTP cache when fetching sw.js. Even though we set
 *   Cache-Control: no-store on sw.js, the browser may still serve a cached
 *   copy for up to 24 hours (SW spec: browsers check for SW updates at most
 *   once every 24h).
 *
 * FIX:
 *   This component registers the SW DIRECTLY using navigator.serviceWorker.register()
 *   with updateViaCache: 'none'. This tells the browser to ALWAYS fetch sw.js
 *   from the network (bypassing HTTP cache) when checking for updates.
 *
 *   We also call reg.update() on every page load to force the browser to
 *   check for a new SW (bypassing the 24h throttle).
 */

import { useEffect } from 'react';

export function SWCustomRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // v48: Lock orientation to portrait on mobile.
    // Tries screen.orientation.lock('portrait') — works on Android Chrome.
    // Fails silently on iOS (not supported) and desktop (no orientation).
    // manifest.json 'orientation':'portrait' handles installed PWA mode.
    const lockOrientation = async () => {
      try {
        if (screen.orientation && typeof (screen.orientation as any).lock === 'function') {
          await (screen.orientation as any).lock('portrait');
        }
      } catch {
        // Expected to fail on iOS Safari and desktop browsers — ignore
      }
    };
    lockOrientation();

    // Re-lock on orientation change (when user rotates back)
    window.addEventListener('orientationchange', () => {
      setTimeout(lockOrientation, 100);
    });

    if (!('serviceWorker' in navigator)) return;
    // Only register in production (dev doesn't have a SW)
    if (process.env.NODE_ENV !== 'production') return;

    const registerSW = async () => {
      try {
        // v52: AGGRESSIVE SW CLEANUP — fix stuck/broken SW from previous versions
        // If the existing SW is stuck (installing/waiting but not active), unregister
        // it and start fresh. This fixes devices where the old broken SW (1,620-page
        // precache) is still stuck and blocking the new SW from activating.
        const existingReg = await navigator.serviceWorker.getRegistration();
        if (existingReg) {
          // Check if SW is stuck (has installing/waiting but no active, or active is old)
          const hasStuckInstalling = existingReg.installing && !existingReg.active;
          const hasStuckWaiting = existingReg.waiting && !existingReg.active;

          if (hasStuckInstalling || hasStuckWaiting) {
            console.warn('[SWCustomRegister] Stuck SW detected — unregistering for fresh install');
            await existingReg.unregister();
            // Clear all caches to remove stale precache from old SW
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map(k => caches.delete(k)));
            }
            // Register fresh
            await navigator.serviceWorker.register('/sw.js', {
              scope: '/',
              updateViaCache: 'none',
            });
          } else {
            // SW is healthy — just check for updates
            await existingReg.update().catch(() => {});
          }
        } else {
          // No SW registered — register fresh
          await navigator.serviceWorker.register('/sw.js', {
            scope: '/',
            updateViaCache: 'none', // ← KEY: always fetch sw.js from network
          });
        }
      } catch (e) {
        console.warn('[SWCustomRegister] SW registration failed:', e);
      }
    };

    // Register on mount
    registerSW();

    // ─── CRITICAL: Handle SW controllerchange ──────────────────────────────
    // When a SW first activates, it doesn't control the current page until the
    // NEXT navigation. For PWA users who install + go offline immediately,
    // this means the SW can't serve cached content → "You are offline" page.
    //
    // FIX: Listen for controllerchange. When the SW takes control, reload the
    // page so the SW intercepts the navigation and serves from cache.
    // This ensures offline works on the FIRST session after install.
    if (!navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // SW just took control — reload so it intercepts this navigation
        // Only reload once (avoid infinite loop if SW keeps changing)
        if (!sessionStorage.getItem('sw-reloaded')) {
          sessionStorage.setItem('sw-reloaded', '1');
          window.location.reload();
        }
      });
    }

    // ─── v52: One-time cache warmup for precached pages ──────────────────
    // After SW activates, silently fetch all 15 precached pages in the
    // background so they're in the browser HTTP cache + SW precache.
    // This ensures offline works even if the user hasn't visited each page.
    // Only runs once per SW version (tracked in localStorage).
    if (navigator.serviceWorker.controller) {
      const CACHE_WARMUP_KEY = 'qrendless-cache-warmup-v52';
      if (!localStorage.getItem(CACHE_WARMUP_KEY)) {
        localStorage.setItem(CACHE_WARMUP_KEY, '1');
        const criticalPages = [
          '/', '/qr-generator/', '/qr-customize/', '/bulk-qr/',
          '/qr-scanner/', '/qr-decoder/', '/qr-enhancer/',
          '/about/', '/contact/', '/privacy/', '/terms/',
          '/disclaimer/', '/cookies/', '/blog/', '/sitemap-page/',
        ];
        // Fetch each page silently in background (SW will cache them)
        criticalPages.forEach((path) => {
          fetch(path, { cache: 'force-cache' }).catch(() => {});
        });
      }
    }

    // v40o: Also check for updates on every navigation (page load)
    const checkUpdate = () => {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg) reg.update().catch(() => {});
      });
    };

    // Check on visibility change (when user returns to the tab)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkUpdate();
    });

    // Check on online event
    window.addEventListener('online', checkUpdate);

    return () => {
      document.removeEventListener('visibilitychange', checkUpdate);
      window.removeEventListener('online', checkUpdate);
    };
  }, []);

  return null;
}
