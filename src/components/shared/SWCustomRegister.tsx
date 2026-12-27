'use client';

/**
 * SWCustomRegister - portrait orientation lock + minimal SW registration
 *
 * Registers public/sw.js (minimal app-shell service worker: PWA
 * installability only — no caching, no offline behavior).
 * The Android portrait orientation lock always runs FIRST: the
 * registration block sits after it, so its early returns can never
 * skip the lock.
 */

import { useEffect } from 'react';

// Some TS DOM libs omit lock(); feature-detect via this safe typed view.
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: string) => Promise<void>;
};

export function SWCustomRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Lock orientation to portrait on mobile.
    // Tries screen.orientation.lock('portrait') - works on Android Chrome.
    // Fails silently on iOS (not supported) and desktop (no orientation).
    // manifest.json 'orientation' handles installed PWA mode.
    const lockOrientation = async () => {
      try {
        const orientation = screen.orientation as LockableOrientation | undefined;
        if (orientation && typeof orientation.lock === 'function') {
          await orientation.lock('portrait');
        }
      } catch {
        // Expected to fail on iOS Safari and desktop browsers - ignore
      }
    };
    lockOrientation();

    // Re-lock on orientation change (when user rotates back)
    window.addEventListener('orientationchange', () => {
      setTimeout(lockOrientation, 100);
    });

    // ---- Minimal SW registration (production only) ----
    // R5: never register in dev (NODE_ENV is inlined at build time).
    // updateViaCache:'none' pairs with the sw.js no-store header so any
    // future sw.js change is picked up on the very next navigation.
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

    // Best-effort storage persistence so locally saved user work
    // (auto-save, settings) is not evicted under storage pressure.
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(function () {});
    }
    const registerSW = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch(function () {});
    };
    if (document.readyState === 'complete') {
      registerSW();
    } else {
      window.addEventListener('load', registerSW, { once: true });
    }
  }, []);

  return null;
}
