'use client';

/**
 * SWCustomRegister - portrait orientation lock + SAFE-SW-V3 registration
 *
 * File 38 (TRUE OFFLINE PWA SAFE-SW-V3): re-adds production-only service
 * worker registration for public/sw.js (marker SAFE-SW-V3-OFFLINE).
 * The Android portrait orientation lock stays and always runs FIRST:
 * the registration block sits after it, so its early returns can never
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

    // ---- SAFE-SW-V3-OFFLINE registration (production only) ----
    // R5: never register in dev (NODE_ENV is inlined at build time).
    // updateViaCache:'none' pairs with the sw.js no-store header so any
    // future sw.js change is picked up on the very next navigation.
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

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
