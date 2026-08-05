'use client';

/**
 * SWUpdateNotifier — Professional PWA Auto-Update System
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects when a new Service Worker has been installed and activated,
 * then shows a toast notification prompting the user to refresh.
 *
 * This is how professional offline apps (Twitter, Instagram, Spotify) work:
 *   1. Developer pushes new code → Cloudflare builds → new sw.js deployed
 *   2. User's browser detects new sw.js (Cache Rule = Bypass, always fresh)
 *   3. New SW installs (skipWaiting) and activates (clientsClaim)
 *   4. This component detects the controller change → shows toast
 *   5. User clicks "Refresh" → page reloads with new code + new SW
 *   6. If user ignores, auto-refreshes after 15 seconds
 *
 * Also checks for updates every 60 minutes while the tab is active,
 * so even background tabs discover new versions.
 *
 * Flow:
 *   Push code → Build → Deploy → Browser detects → SW updates → Toast → Reload
 *   ─────────────────────────────────────────────────────────────────────
 *   Fully automatic. No manual steps needed by anyone.
 */

import { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

// How often to check for SW updates (ms)
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000; // 60 minutes
// Auto-refresh delay after showing toast (ms) — 0 = disabled
const AUTO_REFRESH_DELAY = 15_000;

export function SWUpdateNotifier() {
  const toastIdRef = useRef<string | number | null>(null);
  const autoRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    const sw = navigator.serviceWorker;

    // ── 1. Detect when a NEW SW takes control ───────────────────────────
    // With skipWaiting + clientsClaim, the new SW activates immediately.
    // The controllerchange event fires when the active SW changes.
    const handleControllerChange = () => {
      // Don't show toast if this is the very first SW install
      // (the page just loaded for the first time — no "update" to report)
      if (!sw.controller) return;

      // Clear any existing auto-refresh timer
      if (autoRefreshTimerRef.current) {
        clearTimeout(autoRefreshTimerRef.current);
        autoRefreshTimerRef.current = null;
      }

      // Show a persistent toast with a Refresh button
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
      }

      toastIdRef.current = toast('App updated!', {
        description: 'A new version is available. Refresh to get the latest features.',
        duration: Infinity, // Stay until user acts
        icon: <RefreshCw className="h-4 w-4 animate-spin" />,
        action: {
          label: 'Refresh',
          onClick: () => {
            window.location.reload();
          },
        },
        dismissible: true,
      });

      // Auto-refresh after delay if user doesn't act
      if (AUTO_REFRESH_DELAY > 0) {
        autoRefreshTimerRef.current = setTimeout(() => {
          window.location.reload();
        }, AUTO_REFRESH_DELAY);
      }
    };

    sw.addEventListener('controllerchange', handleControllerChange);

    // ── 2. Periodic update check ────────────────────────────────────────
    // The browser checks for SW updates on navigation and ~24h intervals.
    // We add more frequent checks so background tabs discover updates faster.
    let updateInterval: ReturnType<typeof setInterval> | null = null;

    const checkForUpdate = async () => {
      try {
        const registration = await sw.getRegistration();
        if (registration) {
          await registration.update();
        }
      } catch {
        // SW update check failed — ignore silently
      }
    };

    // Start periodic checks
    updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);

    // Also check on visibility change (when user switches back to this tab)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 3. Cleanup ──────────────────────────────────────────────────────
    return () => {
      sw.removeEventListener('controllerchange', handleControllerChange);
      if (updateInterval) clearInterval(updateInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (autoRefreshTimerRef.current) clearTimeout(autoRefreshTimerRef.current);
    };
  }, []);

  // This component renders nothing — it only sets up listeners
  return null;
}
