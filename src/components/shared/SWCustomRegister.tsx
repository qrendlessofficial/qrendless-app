'use client';

/**
 * SWCustomRegister - portrait orientation lock
 *
 * SW registration removed (File 33 v3 PWA zero-worker fix).
 * This component now only manages the Android portrait orientation lock.
 * The file name and export are unchanged so the layout.tsx import stays valid.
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
  }, []);

  return null;
}
