'use client';

/**
 * SWUpdateNotifier — PWA Update Notification System (v19)
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects when a new Service Worker has been installed and activated,
 * then shows a toast notification prompting the user to refresh.
 *
 * v19 CHANGES (user feedback: "update popup doesn't show on mobile"):
 *   • Removed the isRunningAsInstalledPWA() guard — now ALL users
 *     (browser visitors + installed PWA users) see update notifications.
 *     Previously, mobile browser visitors never saw the popup because
 *     the guard blocked them. Now everyone is notified instantly.
 *   • Added immediate update check on page load (registration.update()
 *     called on mount, not just every 5 minutes).
 *   • Reduced periodic check from 60 minutes to 5 minutes.
 *   • Added SW → page message communication (SKIP_WAITING message).
 *   • Notification is more visible on mobile (larger touch targets).
 *
 * Why NO auto-refresh?
 *   • User might be filling a QR code form → auto-refresh LOSES their data
 *   • User might be scanning with camera → auto-refresh kills the scan
 *   • User might be generating bulk QR codes → auto-refresh loses everything
 *
 * Update flow:
 *   1. Developer pushes new code → Cloudflare builds → new sw.js deployed
 *   2. User's browser detects new sw.js (Cache Rule = Bypass for /sw.js)
 *   3. New SW installs (skipWaiting) and activates (clientsClaim)
 *   4. This component detects the controller change → shows toast to ALL users
 *   5. User clicks "Update Now" → page reloads with new code + new SW
 *   6. If user dismisses, a small update badge appears — they can update later
 *
 * Update discovery triggers (v19 — more aggressive):
 *   • Immediately on page load (registration.update() on mount)
 *   • Every 5 minutes while tab is active (reduced from 60 min)
 *   • When user switches back to this tab (visibility change)
 *   • When user comes back online (online event)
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
  // v19: Badge shows for ALL users who dismissed an update (not just PWA)
  const [showBadge, setShowBadge] = useState(() => hasDismissedUpdate());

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
    // v19: Show notification to ALL users (removed PWA-only guard).
    const handleControllerChange = () => {
      // Don't show toast if this is the very first SW install
      // (the page just loaded for the first time — no "update" to report)
      if (!sw.controller) return;

      // Track that an update was detected
      trackPWAUpdateAvailable();

      setUpdateAvailable(true);
      setShowBadge(false);

      // Dismiss any existing toast
      if (toastIdRef.current) {
        toast.dismiss(toastIdRef.current);
      }

      // Show a persistent toast with Update and Dismiss buttons
      // v19: Show to ALL users — browser visitors on mobile need this too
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
    const handleMessage = (event: MessageEvent) => {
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
    const checkForUpdate = async () => {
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
    const initialCheckTimer = setTimeout(checkForUpdate, 2000);

    // Start periodic checks (v19: every 5 min instead of 60 min)
    const updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);

    // ── 4. Check on visibility change (tab switch back) ────────────────
    // Big sites do this: when user returns to the tab, check for updates
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 5. Check when coming back online ────────────────────────────────
    // When a user was offline (e.g., subway, airplane) and comes back
    // online, this is the perfect time to check for SW updates.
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
  // v19: Badge shows for ALL users (not just PWA)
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
