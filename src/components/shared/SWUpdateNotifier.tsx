'use client';

/**
 * SWUpdateNotifier — Professional PWA Update Notification System
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects when a new Service Worker has been installed and activated,
 * then shows a toast notification prompting the user to refresh.
 *
 * IMPORTANT: Update notifications ONLY appear for installed PWA users
 * (display-mode: standalone). Regular browser visitors always get the
 * latest version on page refresh — they don't need update notifications.
 *
 * This follows the same pattern used by major offline-capable apps:
 *
 *   Facebook, Twitter, Instagram, WhatsApp Web, Spotify, Pinterest:
 *     1. Detect new version available
 *     2. Show a non-intrusive notification: "A new version is available"
 *     3. User clicks "Update" or "Refresh" on THEIR terms
 *     4. NO auto-refresh — user stays in control
 *     5. ONLY shown to installed PWA users — never to casual browser visitors
 *
 * Why NO auto-refresh?
 *   • User might be filling a QR code form → auto-refresh LOSES their data
 *   • User might be scanning with camera → auto-refresh kills the scan
 *   • User might be generating bulk QR codes → auto-refresh loses everything
 *   • Big sites NEVER force-refresh — it breaks trust and loses user work
 *
 * Why ONLY for installed PWA users?
 *   • Browser visitors always get the latest HTML/JS on page refresh
 *   • Installed PWA users have cached versions — they need to know about updates
 *   • Showing update notifications to casual visitors is confusing and annoying
 *   • Twitter/Spotify/Facebook all follow this same pattern
 *
 * Update flow:
 *   1. Developer pushes new code → Cloudflare builds → new sw.js deployed
 *   2. Installed PWA user's browser detects new sw.js (Cache Rule = Bypass)
 *   3. New SW installs (skipWaiting) and activates (clientsClaim)
 *   4. This component detects the controller change → checks standalone mode
 *   5. If standalone → shows toast. If browser → silently applies (no toast)
 *   6. User clicks "Update Now" → page reloads with new code + new SW
 *   7. If user dismisses, a small update badge appears — they can update later
 *
 * Update discovery triggers:
 *   • Every 60 minutes while tab is active (periodic check)
 *   • When user switches back to this tab (visibility change)
 *   • When user comes back online (online event — was offline, now connected)
 *   • Browser's built-in check on navigation (~24h intervals)
 *
 * GA4 Events (tracked automatically when GA4 is available):
 *   pwa_update_available  → New version detected, notification shown
 *   pwa_update_applied    → User clicked "Update Now" and page reloaded
 *   pwa_update_dismissed  → User dismissed the update notification
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { trackPWAUpdateAvailable, trackPWAUpdateApplied, trackPWAUpdateDismissed } from '@/lib/pwa-analytics';

// How often to check for SW updates (ms)
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000; // 60 minutes

// localStorage key for tracking dismissed updates (so we can show badge)
const UPDATE_DISMISSED_KEY = 'qrendless-sw-update-dismissed';

// ─── Helper: is app running as installed PWA? ────────────────────────────────
// This is the key guard — update notifications should ONLY show to
// installed PWA users, not casual browser visitors.
function isRunningAsInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// ─── Helper: check if a previously dismissed update exists ────────────────
function hasDismissedUpdate(): boolean {
  try {
    return !!localStorage.getItem(UPDATE_DISMISSED_KEY);
  } catch {
    return false;
  }
}

export function SWUpdateNotifier() {
  const toastIdRef = useRef<string | number | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  // Initialize badge from localStorage (lazy initializer — no synchronous setState)
  // Badge should also only show for installed PWA users
  const [showBadge, setShowBadge] = useState(() => isRunningAsInstalledPWA() && hasDismissedUpdate());

  const handleUpdateNow = useCallback(() => {
    // Track that user applied the update
    trackPWAUpdateApplied();

    // Clear the dismissed flag
    try {
      localStorage.removeItem(UPDATE_DISMISSED_KEY);
    } catch {
      // Ignore
    }

    // Reload to apply the new SW
    window.location.reload();
  }, []);

  const handleDismiss = useCallback(() => {
    // Track that user dismissed the update
    trackPWAUpdateDismissed();

    // Save dismissal so we can show a subtle badge later
    try {
      localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString());
    } catch {
      // Ignore
    }

    // Dismiss the toast
    if (toastIdRef.current) {
      toast.dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }

    // Show a small badge instead
    setUpdateAvailable(false);
    setShowBadge(true);
  }, []);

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

      // ── CRITICAL GUARD: Only show update notifications to installed PWA users
      // Regular browser visitors always get the latest version on page refresh.
      // They don't need update notifications — it's confusing and annoying.
      // This is the same pattern as Twitter, Spotify, Facebook, Notion.
      if (!isRunningAsInstalledPWA()) {
        // Browser visitor — new SW will apply silently on next page load.
        // No notification needed.
        return;
      }

      // Track that an update was detected
      trackPWAUpdateAvailable();

      setUpdateAvailable(true);
      setShowBadge(false);

      // Dismiss any existing toast
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
      }

      // Show a persistent toast with Update and Dismiss buttons
      // This is the same pattern as Facebook, Twitter, Instagram:
      //   - Non-intrusive notification
      //   - User chooses when to update
      //   - NO auto-refresh (preserves user's in-progress work)
      toastIdRef.current = toast(
        <div className="flex items-center gap-2.5">
          <div className="shrink-0 h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground leading-tight">
              Update available
            </p>
            <p className="text-xs text-muted-foreground leading-tight mt-0.5">
              A new version of QREndlessPro is ready
            </p>
          </div>
        </div>,
        {
          duration: Infinity, // Stay until user acts (no auto-refresh!)
          action: {
            label: 'Update Now',
            onClick: handleUpdateNow,
          },
          cancel: {
            label: 'Later',
            onClick: handleDismiss,
          },
          dismissible: true,
          onDismiss: handleDismiss,
          className: 'sw-update-toast',
        }
      );
    };

    sw.addEventListener('controllerchange', handleControllerChange);

    // ── 2. Periodic update check (only for installed PWA users) ─────────
    // The browser checks for SW updates on navigation and ~24h intervals.
    // We add more frequent checks so background tabs discover updates faster.
    // Only run periodic checks for installed PWA users — browser visitors
    // get fresh content on every page load anyway.
    let updateInterval: ReturnType<typeof setInterval> | null = null;

    const checkForUpdate = async () => {
      // Skip for browser visitors — they don't need proactive update checks
      if (!isRunningAsInstalledPWA()) return;
      try {
        const registration = await sw.getRegistration();
        if (registration) {
          await registration.update();
        }
      } catch {
        // SW update check failed — ignore silently
      }
    };

    // Start periodic checks (only fires for installed PWA users)
    updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);

    // ── 3. Check on visibility change (tab switch back) ────────────────
    // Big sites do this: when user returns to the tab, check for updates
    // Only for installed PWA users
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 4. Check when coming back online ────────────────────────────────
    // When a user was offline (e.g., subway, airplane) and comes back
    // online, this is the perfect time to check for SW updates.
    // Only for installed PWA users
    const handleOnline = () => {
      checkForUpdate();
    };

    window.addEventListener('online', handleOnline);

    // ── 5. Cleanup ──────────────────────────────────────────────────────
    return () => {
      sw.removeEventListener('controllerchange', handleControllerChange);
      if (updateInterval) clearInterval(updateInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [handleUpdateNow, handleDismiss]);

  // ── Render: Subtle update badge when notification was dismissed ───────
  // This is the "reminder" pattern used by Twitter and Pinterest:
  //   - User dismissed the toast → they'll see a small update indicator
  //   - Clicking it triggers the update (reload)
  //   - It's unobtrusive but always visible until the user updates
  //   - ONLY shown for installed PWA users (showBadge is gated above)
  if (showBadge && !updateAvailable) {
    return (
      <button
        type="button"
        onClick={handleUpdateNow}
        className="fixed bottom-4 right-4 z-[60] h-10 w-10 rounded-full
                   bg-primary text-primary-foreground shadow-lg shadow-primary/30
                   flex items-center justify-center
                   hover:scale-110 active:scale-95
                   transition-all duration-200
                   animate-[bounce-in_0.4s_ease-out]"
        aria-label="Update available — click to refresh"
        title="A new version is available. Click to update."
      >
        <RefreshCw className="h-4 w-4" />
        {/* Pulse ring to draw attention */}
        <span className="absolute inset-0 rounded-full animate-ping bg-primary/30" />
      </button>
    );
  }

  // This component renders nothing when no update is pending
  return null;
}
