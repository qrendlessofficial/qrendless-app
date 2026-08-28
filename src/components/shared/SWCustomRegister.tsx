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
 *   This component runs BEFORE next-pwa's registration (because it's a
 *   'use client' component that runs on mount). If the SW is already
 *   registered, the browser will reuse the existing registration.
 *
 *   We also set register() to check for updates on every navigation.
 */

import { useEffect } from 'react';

export function SWCustomRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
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

    // v40o: Also check for updates on every navigation (page load)
    // This ensures the browser checks for a new SW on every page visit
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
  }, []);

  return null;
}
