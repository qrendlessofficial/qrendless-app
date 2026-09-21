'use client';

/**
 * ServiceWorkerRegister
 * ─────────────────────────────────────────────────────────────────────────────
 * Mounts once on the client and registers /sw.js. The service worker uses a
 * network-first strategy with cache fallback, so the app stays usable on
 * flaky connections (audit edge case 12 — PWA / offline support).
 *
 * Why a component (not a script tag)?  Next.js App Router doesn't run inline
 * scripts during SSR for layout reliably; a client component with useEffect
 * is the documented pattern and works in dev + production.
 *
 * The SW itself caches the renderer JS, fonts, and frame templates as they're
 * fetched, so even a hard refresh on a flaky connection can complete offline.
 */

import { useEffect } from 'react';
import { logger } from '@/lib/logger';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;
    // Don't register in dev — Next.js dev server doesn't serve /sw.js with
    // the right MIME type and HMR conflicts with cached assets. The SW is
    // production-only.
    if (process.env.NODE_ENV !== 'production') return;

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => {
          // Silent — SW registration failure is non-fatal. The app still works
          // online; it just won't have offline support.
          logger.warn('[SW] registration failed:', err);
        });
    };

    // Wait for window load so the SW doesn't compete with initial page render.
    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
      return () => window.removeEventListener('load', register);
    }
  }, []);

  return null;
}
