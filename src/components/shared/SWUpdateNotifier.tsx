'use client';

/**
 * SWUpdateNotifier — PWA Update Notification System (v20)
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects when a new Service Worker has been installed and activated,
 * then shows a toast notification prompting the user to refresh.
 *
 * v20 CHANGES (reverted v19's "show to all users" mistake):
 *   • RESTORED the isRunningAsInstalledPWA() guard — update notifications
 *     ONLY appear to installed PWA users (display-mode: standalone).
 *     This is the standard pattern used by Twitter, Spotify, Facebook,
 *     Notion — big sites NEVER show update popups to casual browser
 *     visitors. Browser visitors always get the latest version on page
 *     refresh automatically, so showing them an "update available"
 *     notification is confusing and annoying.
 *   • KEPT the v19 improvements: immediate check on page load (2s delay),
 *     5-minute periodic check (was 60 min), SKIP_WAITING message to
 *     waiting SW, SW → page message listener, larger badge touch target.
 *
 * Why ONLY for installed PWA users?
 *   • Browser visitors always get the latest HTML/JS on page refresh
 *   • Installed PWA users have cached versions — they need to know about updates
 *   • Showing update notifications to casual visitors is confusing and annoying
 *   • Twitter/Spotify/Facebook all follow this same pattern
 *
 * Why NO auto-refresh?
 *   • User might be filling a QR code form → auto-refresh LOSES their data
 *   • User might be scanning with camera → auto-refresh kills the scan
 *   • User might be generating bulk QR codes → auto-refresh loses everything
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
 *   • Every 5 minutes while tab is active (periodic check) — PWA only
 *   • Immediately on page load (2s delay after mount) — PWA only
 *   • When user switches back to this tab (visibility change) — PWA only
 *   • When user comes back online (online event) — PWA only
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
// v19: Reduced from 60 minutes to 5 minutes for faster update discovery
const UPDATE_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

// localStorage key for tracking dismissed updates (so we can show badge)
const UPDATE_DISMISSED_KEY = 'qrendless-sw-update-dismissed';

// ─── Helper: is app running as installed PWA? ────────────────────────────────
// v20: RESTORED — update notifications should ONLY show to installed PWA users.
// This is the standard pattern used by Twitter, Spotify, Facebook, Notion.
// Browser visitors always get the latest version on page refresh — they don't
// need update notifications (it's confusing and annoying for casual visitors).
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
  // v20: Badge shows ONLY for installed PWA users who dismissed an update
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

      // ── v20 CRITICAL GUARD: Only show update notifications to installed PWA users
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

    // ── 2. Listen for SW → page messages (updatefound + waiting SW) ────
    // When the SW finds an update, it can message the page directly.
    // This is faster than waiting for controllerchange.
    // v20: Only process messages for installed PWA users (consistent with guard)
    const handleMessage = (event: MessageEvent) => {
      if (!isRunningAsInstalledPWA()) return;
      if (event.data?.type === 'SW_UPDATE_AVAILABLE') {
        // The new SW is waiting — tell it to skipWaiting
        if (sw.controller) {
          sw.controller.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    };

    sw.addEventListener('message', handleMessage);

    // ── 3. Check for SW updates immediately on page load + periodically ──
    // v19: Check immediately on mount (not just every 5 min).
    // Also check for waiting SW (installed but not yet activated).
    // v20: Only run checks for installed PWA users — browser visitors get
    // fresh content on every page load anyway.
    const checkForUpdate = async () => {
      // Skip for browser visitors — they don't need proactive update checks
      if (!isRunningAsInstalledPWA()) return;
      try {
        const registration = await sw.getRegistration();
        if (registration) {
          // Force update check — browser fetches sw.js fresh (Cache: no-store)
          await registration.update();

          // Check if there's a waiting SW (installed but not yet active)
          if (registration.waiting) {
            // Tell the waiting SW to skip waiting → activates immediately
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      } catch {
        // SW update check failed — ignore silently
      }
    };

    // Check immediately on page load (v19 — was previously only periodic)
    // Small delay to let the page finish loading first
    // v20: Only fires for installed PWA users (checkForUpdate guards internally)
    const initialCheckTimer = setTimeout(checkForUpdate, 2000);

    // Start periodic checks (v19: every 5 min instead of 60 min)
    // v20: checkForUpdate guards internally — only runs for PWA users
    const updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);

    // ── 4. Check on visibility change (tab switch back) ────────────────
    // Big sites do this: when user returns to the tab, check for updates
    // v20: Only for installed PWA users (checkForUpdate guards internally)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 5. Check when coming back online ────────────────────────────────
    // When a user was offline (e.g., subway, airplane) and comes back
    // online, this is the perfect time to check for SW updates.
    // v20: Only for installed PWA users (checkForUpdate guards internally)
    const handleOnline = () => {
      checkForUpdate();
    };

    window.addEventListener('online', handleOnline);

    // ── 6. Cleanup ──────────────────────────────────────────────────────
    return () => {
      clearTimeout(initialCheckTimer);
      sw.removeEventListener('controllerchange', handleControllerChange);
      sw.removeEventListener('message', handleMessage);
      clearInterval(updateInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [handleUpdateNow, handleDismiss]);

  // ── Render: Subtle update badge when notification was dismissed ───────
  // v20: Badge shows ONLY for installed PWA users (showBadge is gated above)
  if (showBadge && !updateAvailable) {
    return (
      <button
        type="button"
        onClick={handleUpdateNow}
        className="fixed bottom-4 right-4 z-[60] h-12 w-12 sm:h-10 sm:w-10 rounded-full
                   bg-primary text-primary-foreground shadow-lg shadow-primary/30
                   flex items-center justify-center
                   hover:scale-110 active:scale-95
                   transition-all duration-200
                   animate-[bounce-in_0.4s_ease-out]
                   touch-manipulation"
        style={{ WebkitTapHighlightColor: 'transparent' }}
        aria-label="Update available — click to refresh"
        title="A new version is available. Click to update."
      >
        <RefreshCw className="h-5 w-5 sm:h-4 sm:w-4" />
        {/* Pulse ring to draw attention */}
        <span className="absolute inset-0 rounded-full animate-ping bg-primary/30" />
      </button>
    );
  }

  // This component renders nothing when no update is pending
  return null;
}
