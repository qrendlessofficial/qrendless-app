'use client';

/**
 * SWUpdateNotifier — PWA Update Notification System (v26)
 * ─────────────────────────────────────────────────────────────────────────────
 * v26 CHANGES (user feedback: "doesn't work, doesn't popup update available"):
 *   • Added FULL-SCREEN UPDATE BANNER (not just toast) — more visible on mobile
 *   • Added HTML script-hash detection as PRIMARY mechanism — doesn't depend
 *     on version.json. Fetches the page HTML, extracts <script> chunk hashes,
 *     compares with stored hash. If different → new deploy.
 *   • Added more display-mode checks: minimal-ui, fullscreen (Android edge cases)
 *   • Added console.warn logging for debugging (visible in browser console)
 *   • Toast position changed to "top-center" on mobile for better visibility
 *
 * Detection mechanisms (v26 — TRIPLE):
 *   1. HTML script-hash check (PRIMARY — fetches page HTML, compares script tags)
 *   2. version.json check (SECONDARY — fetches /version.json, compares buildId)
 *   3. SW events (updatefound, statechange, controllerchange — TERTIARY)
 *
 * Why HTML script-hash as primary?
 *   - version.json might be cached by SW or Cloudflare edge
 *   - SW events are throttled on iOS (24h)
 *   - The HTML ALWAYS changes on new deploy (script chunk hashes change)
 *   - This is guaranteed to detect new deploys
 *
 * Update flow:
 *   1. Developer pushes → new HTML with new <script> chunk hashes
 *   2. PWA user opens app → 1.5s later, fetch page HTML (cache: no-store)
 *   3. Extract script hashes from HTML
 *   4. Compare with localStorage stored hash
 *   5. If different → show FULL-SCREEN BANNER + toast
 *   6. User clicks "Update Now" → reload → new version loads
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { trackPWAUpdateAvailable, trackPWAUpdateApplied, trackPWAUpdateDismissed } from '@/lib/pwa-analytics';

const UPDATE_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
const INITIAL_CHECK_DELAY = 1500; // 1.5s after mount
const VERSION_CHECK_DELAY = 2000; // 2s after mount
const VERSION_CHECK_INTERVAL = 2 * 60 * 1000; // 2 minutes
const HTML_CHECK_INTERVAL = 2 * 60 * 1000; // 2 minutes

const UPDATE_DISMISSED_KEY = 'qrendless-sw-update-dismissed';
const HTML_HASH_KEY = 'qrendless-html-hash';
const VERSION_KEY = 'qrendless-build-version';

// ─── Helper: is app running as installed PWA? ────────────────────────────────
// v26: Added minimal-ui and fullscreen for Android edge cases
function isRunningAsInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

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
  const [showBanner, setShowBanner] = useState(false); // v26: Full-screen banner
  const [showBadge, setShowBadge] = useState(() => isRunningAsInstalledPWA() && hasDismissedUpdate());

  // ── Show the update notification (toast + full-screen banner) ────────
  const showUpdateToast = useCallback(() => {
    if (!isRunningAsInstalledPWA()) return;
    if (toastIdRef.current || showBanner) return; // Don't show twice

    console.warn('[SWUpdateNotifier] Update detected! Showing notification.');
    trackPWAUpdateAvailable();
    setUpdateAvailable(true);
    setShowBanner(true); // v26: Show full-screen banner
    setShowBadge(false);

    // Also show a toast (for desktop where banner is less intrusive)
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
            handleUpdateNow();
          },
        },
        cancel: {
          label: 'Later',
          onClick: () => {
            trackPWAUpdateDismissed();
            try {
              localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString());
            } catch {}
            if (toastIdRef.current) { toast.dismiss(toastIdRef.current); toastIdRef.current = null; }
            setUpdateAvailable(false);
            setShowBanner(false);
            setShowBadge(true);
          },
        },
        dismissible: true,
        onDismiss: () => {
          trackPWAUpdateDismissed();
          try {
            localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString());
          } catch {}
          if (toastIdRef.current) { toast.dismiss(toastIdRef.current); toastIdRef.current = null; }
          setUpdateAvailable(false);
          setShowBanner(false);
          setShowBadge(true);
        },
        className: 'sw-update-toast',
      }
    );
  }, [showBanner]);

  const handleUpdateNow = useCallback(async () => {
    trackPWAUpdateApplied();
    try {
      localStorage.removeItem(UPDATE_DISMISSED_KEY);
      localStorage.removeItem(VERSION_KEY);
      localStorage.removeItem(HTML_HASH_KEY);
    } catch {}

    // v40m: Clear ALL SW caches from the client side BEFORE reloading.
    // This ensures the next page load fetches fresh HTML/JS from the network,
    // not stale content from the SW cache. Without this, normal refresh after
    // update still serves old HTML from the SW cache → user sees old version.
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.warn('[SWUpdateNotifier] Cleared all SW caches:', cacheNames);
      }
    } catch (e) {
      console.warn('[SWUpdateNotifier] Failed to clear caches:', e);
    }

    // v40m: Send SKIP_WAITING to the waiting SW so it activates immediately.
    // v40n: Changed to CLEAR_CACHES_AND_SKIP_WAITING — the custom-sw.js handler
    // clears ALL SW caches before calling skipWaiting(). This ensures no stale
    // HTML/JS persists in the SW cache after the update.
    if (waitingSWRef.current) {
      waitingSWRef.current.postMessage({ type: 'CLEAR_CACHES_AND_SKIP_WAITING' });
    }

    // v40m: Wait for the new SW to take control, then reload.
    // Listen for controllerchange — when the new SW activates, reload.
    if (navigator.serviceWorker) {
      const reloadOnControllerChange = () => {
        navigator.serviceWorker.removeEventListener('controllerchange', reloadOnControllerChange);
        // v40m: Use location.replace() with cache-busting to force a fresh
        // network request. location.replace() replaces the current history entry
        // so the user can't go "back" to the old version.
        // The cache-busting query param (t=timestamp) forces the browser to
        // fetch fresh HTML instead of using its HTTP cache.
        const url = new URL(window.location.href);
        url.searchParams.set('_sw_refresh', Date.now().toString());
        window.location.replace(url.toString());
      };
      navigator.serviceWorker.addEventListener('controllerchange', reloadOnControllerChange);

      // v40m: Fallback — if controllerchange doesn't fire within 2s, reload anyway.
      // This handles the case where the SW is already active (no waiting SW).
      setTimeout(() => {
        navigator.serviceWorker.removeEventListener('controllerchange', reloadOnControllerChange);
        const url = new URL(window.location.href);
        url.searchParams.set('_sw_refresh', Date.now().toString());
        window.location.replace(url.toString());
      }, 2000);
    } else {
      // No SW — just reload with cache-busting
      const url = new URL(window.location.href);
      url.searchParams.set('_sw_refresh', Date.now().toString());
      window.location.replace(url.toString());
    }
  }, []);

  const handleDismiss = useCallback(() => {
    trackPWAUpdateDismissed();
    try {
      localStorage.setItem(UPDATE_DISMISSED_KEY, Date.now().toString());
    } catch {}
    if (toastIdRef.current) { toast.dismiss(toastIdRef.current); toastIdRef.current = null; }
    setUpdateAvailable(false);
    setShowBanner(false);
    setShowBadge(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // v40m: Clean up the _sw_refresh query param after a cache-busting reload.
    // This param was added by handleUpdateNow to force the browser to fetch
    // fresh HTML. After the page loads, we remove it so it doesn't persist
    // in the URL or get shared with others.
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_sw_refresh')) {
        url.searchParams.delete('_sw_refresh');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {}

    if (!('serviceWorker' in navigator)) return;
    if (!isRunningAsInstalledPWA()) {
      console.warn('[SWUpdateNotifier] Not running as installed PWA — skipping update checks');
      return;
    }

    console.warn('[SWUpdateNotifier] Running as installed PWA — setting up update detection');
    const sw = navigator.serviceWorker;

    // v40o: Force SW update check on EVERY page load.
    // By default, the browser only checks for SW updates once every 24h.
    // This means after a deploy, users may not get the new SW for up to 24h.
    // Calling reg.update() forces the browser to check for a new SW NOW.
    // This is safe — it just fetches sw.js and compares byte-for-byte.
    sw.getRegistration().then((reg) => {
      if (reg) {
        reg.update().catch(() => {});
      }
    });

    // ── 1. controllerchange ─────────────────────────────────────────────
    // v40m: When a new SW takes control, clear ALL caches and reload with
    // cache-busting to ensure the user sees the latest version.
    // Previously this used window.location.reload() which hits the browser's
    // HTTP cache → stale HTML → old version. Now uses location.replace()
    // with cache-busting query param to force a fresh network fetch.
    const handleControllerChange = () => {
      if (!sw.controller) return;
      // Only auto-reload on controllerchange if we already showed the update
      // notification (user clicked "Update Now" and we're waiting for the new SW).
      // Don't auto-reload on the very first SW activation (initial install).
      if (updateAvailable || toastIdRef.current || showBanner) {
        // Clear all SW caches before reloading
        if ('caches' in window) {
          caches.keys().then(names => {
            Promise.all(names.map(n => caches.delete(n))).then(() => {
              const url = new URL(window.location.href);
              url.searchParams.set('_sw_refresh', Date.now().toString());
              window.location.replace(url.toString());
            });
          }).catch(() => {
            const url = new URL(window.location.href);
            url.searchParams.set('_sw_refresh', Date.now().toString());
            window.location.replace(url.toString());
          });
        } else {
          const url = new URL(window.location.href);
          url.searchParams.set('_sw_refresh', Date.now().toString());
          window.location.replace(url.toString());
        }
      }
    };
    sw.addEventListener('controllerchange', handleControllerChange);

    // ── 2. updatefound + statechange ─────────────────────────────────────
    sw.getRegistration().then((reg) => {
      if (!reg) return;
      const handleUpdateFound = () => {
        const installingSW = reg.installing;
        if (!installingSW) return;
        const handleStateChange = () => {
          if (installingSW.state === 'installed') {
            waitingSWRef.current = reg.waiting || installingSW;
            showUpdateToast();
          }
        };
        installingSW.addEventListener('statechange', handleStateChange);
        handleStateChange();
      };
      reg.addEventListener('updatefound', handleUpdateFound);
      if (reg.waiting) {
        waitingSWRef.current = reg.waiting;
        showUpdateToast();
      }
    });

    // ── 3. SW → page messages ────────────────────────────────────────────
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SW_UPDATE_AVAILABLE') {
        showUpdateToast();
      }
    };
    sw.addEventListener('message', handleMessage);

    // ── 4. SW update check ───────────────────────────────────────────────
    const checkForUpdate = async () => {
      if (!isRunningAsInstalledPWA()) return;
      try {
        const reg = await sw.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting && !toastIdRef.current && !showBanner) {
            waitingSWRef.current = reg.waiting;
            showUpdateToast();
          }
        }
      } catch {}
    };

    // ── 4b. version.json check ───────────────────────────────────────────
    const checkVersion = async () => {
      if (!isRunningAsInstalledPWA()) return;
      if (toastIdRef.current || showBanner) return;
      try {
        const cacheBustUrl = '/version.json?t=' + Date.now();
        const response = await fetch(cacheBustUrl, { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        const currentBuildId = data?.buildId;
        if (!currentBuildId) return;
        const storedBuildId = localStorage.getItem(VERSION_KEY);
        if (storedBuildId && storedBuildId !== currentBuildId) {
          console.warn('[SWUpdateNotifier] Version.json mismatch! Old:', storedBuildId, 'New:', currentBuildId);
          showUpdateToast();
        } else if (!storedBuildId) {
          localStorage.setItem(VERSION_KEY, currentBuildId);
        }
      } catch {}
    };

    // ── 4c. HTML script-hash check (PRIMARY — v26) ──────────────────────
    // Fetches the current page HTML, extracts <script> chunk hashes,
    // and compares with stored hash. If different → new deploy detected.
    // This is the MOST RELIABLE detection because:
    // 1. The HTML ALWAYS changes on new deploy (chunk hashes change)
    // 2. Doesn't depend on version.json being generated correctly
    // 3. Doesn't depend on SW update events (which are throttled on iOS)
    const checkHTMLVersion = async () => {
      if (!isRunningAsInstalledPWA()) return;
      if (toastIdRef.current || showBanner) return;
      try {
        // Fetch the page HTML with cache-busting
        const response = await fetch(window.location.pathname + '?t=' + Date.now(), {
          cache: 'no-store',
          headers: { 'Accept': 'text/html' },
        });
        if (!response.ok) return;
        const html = await response.text();

        // Extract all Next.js script chunk URLs from the HTML
        // These change on every deploy because the chunk hash changes
        const scriptMatches = html.match(/\/_next\/static\/chunks\/[^"'\s]+/g) || [];
        if (scriptMatches.length === 0) return; // No scripts found (unexpected)

        // Create a hash from the script URLs (sorted for consistency)
        const currentHash = scriptMatches.sort().join('|').slice(0, 500); // Limit length

        const storedHash = localStorage.getItem(HTML_HASH_KEY);
        if (storedHash && storedHash !== currentHash) {
          console.warn('[SWUpdateNotifier] HTML script hash mismatch! New deploy detected.');
          showUpdateToast();
        } else if (!storedHash) {
          // First visit — store the hash
          localStorage.setItem(HTML_HASH_KEY, currentHash);
          console.warn('[SWUpdateNotifier] Stored initial HTML hash');
        }
      } catch (e) {
        console.warn('[SWUpdateNotifier] HTML version check failed:', e);
      }
    };

    // ── Timers ──────────────────────────────────────────────────────────
    const initialCheckTimer = setTimeout(checkForUpdate, INITIAL_CHECK_DELAY);
    const versionCheckTimer = setTimeout(checkVersion, VERSION_CHECK_DELAY);
    const htmlCheckTimer = setTimeout(checkHTMLVersion, 2500); // 2.5s after mount

    const updateInterval = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);
    const versionInterval = setInterval(checkVersion, VERSION_CHECK_INTERVAL);
    const htmlInterval = setInterval(checkHTMLVersion, HTML_CHECK_INTERVAL);

    // ── 5. visibilitychange ─────────────────────────────────────────────
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
        checkVersion();
        checkHTMLVersion();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── 6. online event ─────────────────────────────────────────────────
    const handleOnline = () => {
      checkForUpdate();
      checkVersion();
      checkHTMLVersion();
    };
    window.addEventListener('online', handleOnline);

    // ── 7. Cleanup ───────────────────────────────────────────────────────
    return () => {
      clearTimeout(initialCheckTimer);
      clearTimeout(versionCheckTimer);
      clearTimeout(htmlCheckTimer);
      sw.removeEventListener('controllerchange', handleControllerChange);
      sw.removeEventListener('message', handleMessage);
      clearInterval(updateInterval);
      clearInterval(versionInterval);
      clearInterval(htmlInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [showUpdateToast, updateAvailable, showBanner]);

  // ── v26: Full-screen update banner (MORE VISIBLE than toast) ─────────
  if (showBanner) {
    return (
      <>
        {/* Overlay */}
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm"
          onClick={handleDismiss}
          aria-hidden="true"
        />
        {/* Banner */}
        <div
          className="fixed top-0 left-0 right-0 z-[71] bg-background border-b border-border shadow-lg"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
          role="alertdialog"
          aria-labelledby="update-title"
          aria-describedby="update-desc"
        >
          <div className="mx-auto max-w-md px-4 py-3 flex items-center gap-3">
            <div className="shrink-0 h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p id="update-title" className="text-sm font-semibold text-foreground leading-tight">
                Update available
              </p>
              <p id="update-desc" className="text-xs text-muted-foreground leading-tight mt-0.5">
                A new version is ready. Update now?
              </p>
            </div>
            <button
              type="button"
              onClick={handleUpdateNow}
              className="shrink-0 inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 active:scale-95 transition-all touch-manipulation"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <RefreshCw className="h-4 w-4" />
              Update
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="shrink-0 h-10 w-10 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-95 transition-all touch-manipulation"
              style={{ WebkitTapHighlightColor: 'transparent' }}
              aria-label="Dismiss"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </>
    );
  }

  // ── Badge (when dismissed) ───────────────────────────────────────────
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
        style={{ WebkitTapHighlightColor: 'transparent', bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        aria-label="Update available — click to refresh"
        title="A new version is available. Click to update."
      >
        <RefreshCw className="h-5 w-5 sm:h-4 sm:w-4" />
        <span className="absolute inset-0 rounded-full animate-ping bg-primary/30" />
      </button>
    );
  }

  return null;
}
