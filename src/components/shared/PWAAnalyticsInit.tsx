'use client';

/**
 * PWAAnalyticsInit
 * ─────────────────────────────────────────────────────────────────────────────
 * Client component that initializes PWA analytics on mount.
 * Tracks sessions when running as an installed PWA.
 * Renders nothing — pure side-effect component.
 */

import { useEffect } from 'react';
import { initPWAAnalytics } from '@/lib/pwa-analytics';

export function PWAAnalyticsInit() {
  useEffect(() => {
    initPWAAnalytics();
  }, []);

  return null;
}
