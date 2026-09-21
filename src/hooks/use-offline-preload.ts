'use client';

/**
 * useOfflinePreload — Proactive tool chunk preloader
 *
 * When the user first visits the site with a network connection, this hook
 * silently loads all 7 tool chunks in the background. Once loaded, the
 * service worker's CacheFirst strategy caches them permanently. This means
 * every tool works offline on the very first offline session — not just
 * the tools the user has already visited.
 *
 * Strategy:
 *   1. Wait for the page to be idle (requestIdleCallback)
 *   2. Check if we've already preloaded (localStorage flag)
 *   3. If not, dynamically import each tool component with low priority
 *   4. The service worker intercepts the chunk requests and caches them
 *   5. Set a localStorage flag so we don't re-preload on every visit
 *
 * We also re-preload when the service worker updates (new chunks with new
 * hashes), detected by listening for the `controllerchange` event.
 */

import { useEffect, useRef } from 'react';

const PRELOAD_KEY = 'qrendless-offline-preloaded';
const PRELOAD_VERSION_KEY = 'qrendless-offline-preload-version';
// Bump this version when the app is significantly updated to force re-preload
const PRELOAD_VERSION = '2';

// Lightweight preload — just triggers the dynamic import so the chunk
// is fetched and cached by the service worker. We don't need the component.
const TOOL_CHUNKS = [
  () => import('@/components/qr/PremiumHomePage'),
  () => import('@/components/qr/QRGeneratorLandingPage'),
  () => import('@/components/qr/BulkQRLandingPage'),
  () => import('@/components/qr/CustomizeLandingPage'),
  () => import('@/components/qr/ScannerLandingPage'),
  () => import('@/components/qr/EnhancerLandingPage'),
  () => import('@/components/qr/DecoderLandingPage'),
];

export function useOfflinePreload() {
  const hasPreloaded = useRef(false);

  useEffect(() => {
    // Don't preload if already done this session (ref guard prevents double
    // invocation in React Strict Mode)
    if (hasPreloaded.current) return;
    hasPreloaded.current = true;

    // Check if already preloaded with the current version
    try {
      const preloaded = localStorage.getItem(PRELOAD_KEY);
      const version = localStorage.getItem(PRELOAD_VERSION_KEY);
      if (preloaded === '1' && version === PRELOAD_VERSION) {
        // Already preloaded with this version — skip
        return;
      }
    } catch {
      // localStorage might be unavailable (private browsing)
    }

    // Don't preload if offline — no point trying to fetch chunks
    if (!navigator.onLine) return;

    const preloadAll = () => {
      // Use requestIdleCallback for non-blocking preload
      const ric = typeof requestIdleCallback === 'function'
        ? requestIdleCallback
        : (cb: () => void) => setTimeout(cb, 2000);

      ric(() => {
        // Load chunks with a small stagger to avoid overwhelming the network
        TOOL_CHUNKS.forEach((loader, i) => {
          setTimeout(() => {
            loader().then(() => {
              // Chunk loaded and cached by service worker
            }).catch(() => {
              // Chunk load failed — not critical, user can still load it later
            });
          }, i * 300); // 300ms stagger between each chunk load
        });

        // Mark as preloaded after a short delay
        setTimeout(() => {
          try {
            localStorage.setItem(PRELOAD_KEY, '1');
            localStorage.setItem(PRELOAD_VERSION_KEY, PRELOAD_VERSION);
          } catch {
            // Ignore localStorage errors
          }
        }, TOOL_CHUNKS.length * 300 + 2000);
      });
    };

    preloadAll();

    // Re-preload when a new service worker takes over (new chunks)
    const handleControllerChange = () => {
      try {
        localStorage.removeItem(PRELOAD_KEY);
        localStorage.removeItem(PRELOAD_VERSION_KEY);
      } catch { /* ignore */ }
      // The new SW will serve new chunks on next page load
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, []);
}
