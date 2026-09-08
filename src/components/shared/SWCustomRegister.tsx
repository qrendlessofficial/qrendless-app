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
        // Check if SW is already registered
        const existingReg = await navigator.serviceWorker.getRegistration();
        if (existingReg) {
          // v40o: Force update check on every page load.
          // The browser only checks for SW updates once every 24h by default.
          // This forces an immediate check so users get new SW within seconds.
          await existingReg.update().catch(() => {});
        } else {
          // Register SW with updateViaCache: 'none'
          // This tells the browser to NEVER use HTTP cache for sw.js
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
