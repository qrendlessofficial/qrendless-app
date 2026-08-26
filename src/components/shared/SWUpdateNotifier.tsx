'use client';

/**
 * SWUpdateNotifier — PWA Update Notification System (v21)
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects when a new Service Worker is available and shows a toast notification
 * prompting the user to refresh.
 *
 * v21 CHANGES (user feedback: "PWA doesn't popup update available instantly"):
 *   • Added `updatefound` event listener on the SW registration — this fires
 *     the INSTANT a new SW is discovered (before it even installs), which is
 *     much earlier than `controllerchange` (which fires only after activation).
 *     This is how Twitter/Spotify/Facebook detect updates so fast.
 *   • Added `statechange` listener on the installing/installing SW — detects
 *     when the new SW transitions to 'installed' (waiting) state.
 *   • When new SW is detected as 'waiting', immediately show the toast
 *     (don't wait for controllerchange).
 *   • When user clicks "Update Now", post SKIP_WAITING to the waiting SW,
 *     THEN reload — this ensures the new SW activates before reload.
 *   • Reduced initial check delay from 2s to 500ms.
 *   • Added check on pagehide/beforeunload to cache the update check.
 *
 * Why ONLY for installed PWA users?
 *   • Browser visitors always get the latest HTML/JS on page refresh
 *   • Installed PWA users have cached versions — they need to know about updates
 *   • Showing update notifications to casual visitors is confusing and annoying
 *   • Twitter/Spotify/Facebook all follow this same pattern
 *
 * Update detection chain (v21 — much faster):
 *   1. Page loads → 500ms later, registration.update() checks for new sw.js
 *   2. Browser fetches sw.js (Cache: no-store) → finds new version
 *   3. `updatefound` event fires → new SW is installing
 *   4. `statechange` fires → new SW state is 'installed' (waiting)
 *   5. Toast shows "Update available" immediately
 *   6. User clicks "Update Now" → SKIP_WAITING message → new SW activates
 *   7. `controllerchange` fires → page reloads with new version
 *
 * Update discovery triggers (v21 — instant):
 *   • 500ms after page load (immediate check)
 *   • `updatefound` event on registration (INSTANT detection)
 *   • `statechange` event on installing SW (INSTANT state transitions)
 *   • Every 5 minutes while tab is active (periodic)
 *   • When user switches back to tab (visibilitychange)
 *   • When user comes back online (online event)
 *   • Browser's built-in check on navigation (~24h)
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { trackPWAUpdateAvailable, trackPWAUpdateApplied, trackPWAUpdateDismissed } from '@/lib/pwa-analytics';

// How often to check for SW updates (ms)
const UPDATE_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Initial check delay (ms) — v21: reduced from 2s to 500ms
const INITIAL_CHECK_DELAY = 500;

// localStorage key for tracking dismissed updates (so we can show badge)
const UPDATE_DISMISSED_KEY = 'qrendless-sw-update-dismissed';

// ─── Helper: is app running as installed PWA? ────────────────────────────────
function isRunningAsInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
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
  const waitingSWRef = useRef<ServiceWorker | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [showBadge, setShowBadge] = useState(() => isRunningAsInstalledPWA() && hasDismissedUpdate());

  // ── Show the update toast ──────────────────────────────────────────────
  // Centralized so both updatefound and controllerchange can trigger it.
  const showUpdateToast = useCallback(() => {
    // Only for installed PWA users
    if (!isRunningAsInstalledPWA()) return;
    // Don't show twice
    if (toastIdRef.current) return;

    trackPWAUpdateAvailable();
    setUpdateAvailable(true);
    setShowBadge(false);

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
        duration: Infinity,
        action: {
          label: 'Update Now',
          onClick: () => {
            // v21: Tell the waiting SW to skip waiting BEFORE reload
            // This ensures the new SW activates before the page reloads,
            // so the reload gets the new version.
            if (waitingSWRef.current) {
              waitingSWRef.current.postMessage({ type: 'SKIP_WAITING' });
            }
            // Small delay to let the SW process the message
            setTimeout(() => {
              trackPWAUpdateApplied();
              try { localStorage.removeItem(UPDATE_DISMISSED_KEY); } catch {}
              window.location.reload();
            }, 100);
          },
        },
        cancel: {
          label: 'Later',
          onClick: () => {
            trackPWAUpdateDismissed();
            try { localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString()); } catch {}
            if (toastIdRef.current) { toast.dismiss(toastIdRef.current); toastIdRef.current = null; }
            setUpdateAvailable(false);
            setShowBadge(true);
          },
        },
        dismissible: true,
        onDismiss: () => {
          trackPWAUpdateDismissed();
          try { localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString()); } catch {}
          if (toastIdRef.current) { toast.dismiss(toastIdRef.current); toastIdRef.current = null; }
          setUpdateAvailable(false);
          setShowBadge(true);
        },
        className: 'sw-update-toast',
      }
    );
  }, []);

  const handleUpdateNow = useCallback(() => {
    // For the badge click — same as toast action
    if (waitingSWRef.current) {
      waitingSWRef.current.postMessage({ type: 'SKIP_WAITING' });
    }
    setTimeout(() => {
      trackPWAUpdateApplied();
      try {
        localStorage.removeItem(UPDATE_DISMISSED_KEY);
        localStorage.removeItem('qrendless-build-version');
      } catch {}
      window.location.reload();
    }, 100);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;
    // v21: Only run all update detection for installed PWA users
    if (!isRunningAsInstalledPWA()) return;

    const sw = navigator.serviceWorker;

    // ── 1. controllerchange — new SW has taken control ─────────────────
    // This fires AFTER the new SW activates. If we reach here without
    // showing the toast yet (e.g., SW auto-activated), show it now.
    const handleControllerChange = () => {
      if (!sw.controller) return;
      // If toast already shown, just reload the page to apply the new SW
      if (updateAvailable || toastIdRef.current) {
        // Already notified — reload to apply
        window.location.reload();
      }
    };

    sw.addEventListener('controllerchange', handleControllerChange);

    // ── 2. Get registration and set up updatefound + statechange listeners ──
    sw.getRegistration().then((reg) => {
      if (!reg) return;

      // ── updatefound: fires when a NEW SW starts installing ──
      // This is the EARLIEST signal that an update is available.
      const handleUpdateFound = () => {
        const installingSW = reg.installing;
        if (!installingSW) return;

        // Listen for state changes on the installing SW
        const handleStateChange = () => {
          if (installingSW.state === 'installed') {
            // New SW is installed but waiting → show toast immediately
            waitingSWRef.current = reg.waiting || installingSW;
            showUpdateToast();
          }
        };

        installingSW.addEventListener('statechange', handleStateChange);
        // Check current state in case it already transitioned
        handleStateChange();
      };

      reg.addEventListener('updatefound', handleUpdateFound);

      // ── Check if there's already a waiting SW (e.g., from previous visit) ──
      if (reg.waiting) {
        waitingSWRef.current = reg.waiting;
        showUpdateToast();
      }
    });

    // ── 3. Listen for SW → page messages ────────────────────────────────
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SW_UPDATE_AVAILABLE') {
        // The SW itself detected an update — show toast
        showUpdateToast();
      }
      if (event.data?.type === 'SKIP_WAITING_SUCCESS') {
        // SW confirmed skip waiting — reload to apply
        window.location.reload();
      }
    };

    sw.addEventListener('message', handleMessage);

    // ── 4. Force update check ───────────────────────────────────────────
    const checkForUpdate = async () => {
      if (!isRunningAsInstalledPWA()) return;
      try {
        const reg = await sw.getRegistration();
        if (reg) {
          await reg.update();
          // Check for waiting SW after update check
          if (reg.waiting && !toastIdRef.current) {
            waitingSWRef.current = reg.waiting;
            showUpdateToast();
          }
        }
      } catch {
        // ignore
      }
    };

    // ── 4b. Version.json check (FALLBACK — works even when SW is throttled) ──
    // v25: iOS Safari throttles SW update checks to every 24h.
    // This fetches /version.json with a cache-busting query param (?t=timestamp)
    // to bypass ALL caching (SW precache, runtime cache, browser cache).
    // If the buildId changed → new deploy detected → show toast.
    //
    // This works because:
    // 1. The cache-busting param (?t=1234567890) makes each request unique
    // 2. The SW can't serve a cached response for a URL it hasn't seen
    // 3. next.config.ts has a NetworkFirst rule for /version.json
    // 4. Even if the SW intercepts it, NetworkFirst always tries network first
    const VERSION_KEY = 'qrendless-build-version';
    const checkVersion = async () => {
      if (!isRunningAsInstalledPWA()) return;
      if (toastIdRef.current) return; // Already showing toast
      try {
        // Cache-busting: unique URL per request forces network fetch
        const cacheBustUrl = '/version.json?t=' + Date.now();
        const response = await fetch(cacheBustUrl, { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        const currentBuildId = data?.buildId;
        if (!currentBuildId) return;

        const storedBuildId = localStorage.getItem(VERSION_KEY);
        if (storedBuildId && storedBuildId !== currentBuildId) {
          // New version detected! Show toast.
          showUpdateToast();
        } else if (!storedBuildId) {
          // First visit — store the current version
          localStorage.setItem(VERSION_KEY, currentBuildId);
        }
      } catch {
        // Network error or version.json not found — ignore
      }
    };

    // Check version 1s after mount (let page finish loading first)
    const versionCheckTimer = setTimeout(checkVersion, 1000);
    // Check version every 2 minutes (more frequent than SW check)
    const versionInterval = setInterval(checkVersion, 2 * 60 * 1000);

    // v21: Check 500ms after mount (was 2s)
    const initialCheckTimer = setTimeout(checkForUpdate, INITIAL_CHECK_DELAY);

    // Periodic check every 5 minutes
    const updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);

    // ── 5. Check on visibility change (tab switch back) ─────────────────
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
        checkVersion(); // v25: Also check version.json
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 6. Check when coming back online ─────────────────────────────────
    const handleOnline = () => {
      checkForUpdate();
      checkVersion(); // v25: Also check version.json
    };

    window.addEventListener('online', handleOnline);

    // ── 7. Cleanup ───────────────────────────────────────────────────────
    return () => {
      clearTimeout(initialCheckTimer);
      clearTimeout(versionCheckTimer);
      sw.removeEventListener('controllerchange', handleControllerChange);
      sw.removeEventListener('message', handleMessage);
      clearInterval(updateInterval);
      clearInterval(versionInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [showUpdateToast, updateAvailable]);

  // ── Render: Subtle update badge when notification was dismissed ───────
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
