'use client';

/**
 * OrientationLock — Locks PWA to portrait orientation (v46)
 * ─────────────────────────────────────────────────────────────────────────
 *
 * The manifest.json "orientation": "portrait" locks the PWA on install.
 * But for browser visitors (not installed PWA), we need additional measures:
 *
 * 1. Screen Orientation API (screen.orientation.lock):
 *    - Works on Android Chrome (PWA mode)
 *    - Locks orientation programmatically
 *    - Falls back gracefully if not supported
 *
 * 2. CSS rotation warning:
 *    - When device is in landscape, show a "Rotate device" overlay
 *    - Uses CSS media query: @media (orientation: landscape) and max-height
 *    - Only shows on small screens (mobile) in landscape
 *
 * 3. manifest.json "orientation": "portrait":
 *    - Locks orientation for installed PWA on all platforms
 *    - Already set in manifest.json
 */

import { useEffect, useState } from 'react';

export function OrientationLock() {
  const [showRotateWarning, setShowRotateWarning] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // v46: Try to lock orientation using Screen Orientation API
    // Works on Android Chrome PWA mode
    const lockOrientation = async () => {
      try {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          await screen.orientation.lock('portrait');
        }
      } catch {
        // Expected to fail on:
        // - iOS Safari (doesn't support programmatic lock)
        // - Desktop browsers (no orientation to lock)
        // - Browser mode (not PWA — needs user gesture)
        // The manifest.json "orientation": "portrait" handles PWA mode
      }
    };

    lockOrientation();

    // v46: Show "Rotate device" warning when in landscape on mobile
    const checkOrientation = () => {
      const isLandscape = window.matchMedia('(orientation: landscape)').matches;
      const isMobileScreen = window.innerWidth < 768; // Mobile/tablet width
      const isShortScreen = window.innerHeight < 500; // Landscape height is short
      setShowRotateWarning(isLandscape && isMobileScreen && isShortScreen);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', () => {
      setTimeout(checkOrientation, 100); // Delay for orientation to settle
    });

    return () => {
      window.removeEventListener('resize', checkOrientation);
    };
  }, []);

  // v46: Rotate device warning overlay (landscape on mobile)
  if (showRotateWarning) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center gap-4 p-6"
        style={{ touchAction: 'none' }}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          {/* Rotate icon — animated */}
          <svg
            className="h-16 w-16 text-primary animate-[spin_2s_ease-in-out_infinite]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
            <line x1="12" y1="18" x2="12" y2="18" />
          </svg>
          <div>
            <p className="text-lg font-bold text-foreground mb-1">
              Rotate your device
            </p>
            <p className="text-sm text-muted-foreground">
              QREndlessPro works best in portrait mode
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
