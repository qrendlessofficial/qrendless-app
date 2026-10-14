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

    // ─── v57: Cache warmup REMOVED — matches big-site App Shell model ────────
    // (Twitter / Instagram / Spotify / iLovePDF pattern)
    //
    // WHAT WAS HERE (v53): after the SW activated, this block fetched ALL
    // precache entries in the background (incl. ~112 blog images) so offline
    // worked even for unvisited pages. This ran once per browser (gated by
    // localStorage 'qrendless-cache-warmup-v53').
    //
    // WHY REMOVED:
    //   1. It caused a ~200-request one-time burst per new user → at scale
    //      this alone hit the Cloudflare Pages free 100k/day limit at ~500
    //      new visitors/day.
    //   2. Big PWA sites (Twitter/Instagram/Spotify/iLovePDF) do NOT warm
    //      up content — they precache the app shell at SW install, then let
    //      runtime caching (NetworkFirst for HTML, CacheFirst for images)
    //      populate everything else ON-DEMAND as the user actually visits.
    //      Their per-new-user cost is ~30 requests (shell only), so they
    //      never burst at any traffic level.
    //   3. The warmup was largely REDUNDANT: the app-shell HTML pages are
    //      ALREADY in the SW precache (injected by scripts/inject-html-
    //      precache.mjs), so they work offline instantly without warming.
    //      Only the blog images were "extra" — and warming 112 blog images
    //      nobody asked for is exactly the non-standard aggressive behavior.
    //
    // RESULT: offline now follows the standard PWA contract — the app shell
    // (~24 pages + all JS/CSS/fonts/images in precache) works offline
    // instantly after install; every other page (blog, tools the user
    // visits) is cached at runtime on first visit and available offline
    // thereafter. This is the same model every major PWA uses. Per-new-user
    // install cost drops from ~200 → ~30 requests (app shell precache at
    // SW install, which is unavoidable and standard).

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
