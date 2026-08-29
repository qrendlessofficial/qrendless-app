'use client';

/**
 * OrientationLock — CSS-based rotation lock (v47)
 * ─────────────────────────────────────────────────────────────────────────
 * Like big apps (Twitter, Instagram): when user rotates to landscape on mobile,
 * the app ROTATES BACK to portrait using CSS transform.
 *
 * How it works:
 * - Detects landscape orientation on small screens (mobile)
 * - Applies CSS transform: rotate(90deg) to the body
 * - Scales to fill the viewport
 * - The app appears in portrait even when device is rotated
 *
 * This is NOT the same as the Screen Orientation API (which doesn't work
 * on iOS). This uses pure CSS — works on ALL browsers and ALL devices.
 *
 * manifest.json "orientation": "portrait" handles installed PWA mode.
 * This component handles BROWSER mode (when user visits the site).
 */

import { useEffect, useState } from 'react';

export function OrientationLock() {
  const [isLandscapeMobile, setIsLandscapeMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkOrientation = () => {
      // Only apply rotation lock on mobile-sized screens
      // Desktop screens in landscape are normal — don't rotate
      const isMobileWidth = Math.min(window.innerWidth, window.innerHeight) < 768;
      const isLandscape = window.innerWidth > window.innerHeight;
      setIsLandscapeMobile(isLandscape && isMobileWidth);
    };

    checkOrientation();

    // Listen to resize and orientationchange
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', () => {
      setTimeout(checkOrientation, 100);
    });

    return () => {
      window.removeEventListener('resize', checkOrientation);
    };
  }, []);

  // Apply CSS rotation when in landscape on mobile
  useEffect(() => {
    if (isLandscapeMobile) {
      // Rotate the entire page back to portrait
      document.documentElement.style.cssText = `
        position: fixed;
        top: 0;
        left: 100%;
        width: 100vh;
        height: 100vw;
        transform-origin: top left;
        transform: rotate(-90deg);
        overflow: hidden;
        z-index: 99999;
      `;
    } else {
      // Restore normal styles
      document.documentElement.style.cssText = '';
    }

    return () => {
      document.documentElement.style.cssText = '';
    };
  }, [isLandscapeMobile]);

  return null;
}
