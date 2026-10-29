'use client';

/**
 * OfflineBanner + BrowserCompatBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Two top-of-page banners that mount once at the app root:
 *
 * 1. OfflineBanner (Item 2.1)
 *    Listens to window `online` / `offline` events. When the browser goes
 *    offline, shows a non-dismissable yellow banner reassuring the user that
 *    their work is safe. When back online, hides the banner and fires a
 *    one-time "Back online" toast.
 *
 * 2. BrowserCompatBanner (Item 6.3)
 *    On first load, checks for required browser APIs (Canvas 2D, Blob,
 *    URL.createObjectURL, sessionStorage, File API). If any are missing,
 *    shows a dismissable amber banner recommending Chrome/Firefox. The
 *    dismissal is stored in sessionStorage so it only shows once per session.
 *
 * Both banners are sticky at the top so they don't push the app layout down
 * — they overlay the top edge. This keeps the app shell stable when
 * connectivity flips on/off.
 *
 * Implementation note: both components use lazy useState initializers (not
 * setState-in-useEffect) so we don't trigger cascading renders on mount.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { WifiOff, X, AlertTriangle } from '@/components/shared/sprite-icons';
import { toast } from 'sonner';

// ─── OfflineBanner ───────────────────────────────────────────────────────────
//
// DESIGN (revised):
//   The previous implementation initialized `isOffline` from
//   `!navigator.onLine` on mount. `navigator.onLine` is notoriously unreliable
//   — it returns `false` in headless browsers, sandboxed previews, corporate
//   proxies that block the Network Information API, and some mobile carriers'
//   captive portals. This caused the banner to show on EVERY page load even
//   when the user had a working connection — which they reported as
//   "irritating".
//
//   FIX: we no longer show the banner based on the initial `navigator.onLine`
//   value. We only show it when the browser fires an actual `offline` EVENT
//   (a real online→offline transition). This eliminates the false-positive on
//   mount while still catching genuine mid-session disconnects.
//
//   We also added a close (X) button so the user can dismiss the banner if it
//   fires spuriously or if they simply don't want to see it. A dismissed
//   banner stays hidden for the current offline episode; the next genuine
//   offline transition (after a reconnect) re-enables it.

export function OfflineBanner() {
  // Initial state is ALWAYS false — we never show on mount. Only a real
  // `offline` event turns it on. (See design note above.)
  const [isOffline, setIsOffline] = useState<boolean>(false);
  // Whether the user dismissed the current offline episode. Reset to false
  // on every new offline transition and on reconnect.
  const [dismissed, setDismissed] = useState<boolean>(false);
  // Track whether we've EVER been offline this session — we only toast
  // "Back online" if we actually went offline first.
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    const handleOffline = () => {
      wasOfflineRef.current = true;
      // New offline episode → reset dismissed so the banner shows again
      // (unless the user dismisses this new episode too).
      setDismissed(false);
      setIsOffline(true);
    };
    const handleOnline = () => {
      // Only toast if we were actually offline — not on every initial load.
      if (wasOfflineRef.current) {
        toast.success('Back online', { duration: 2500 });
      }
      setIsOffline(false);
      setDismissed(false);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Hidden when online, or when the user dismissed the current episode.
  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 left-0 right-0 z-[60] bg-amber-400 text-amber-950 px-4 py-2 flex items-center justify-between gap-2 text-sm font-medium shadow-md"
    >
      <div className="flex items-center gap-2 flex-1 min-w-0 justify-center sm:justify-center">
        <WifiOff className="h-4 w-4 shrink-0" />
        <span className="text-center truncate">
          You are offline — but QREndless continues to work fully. Your design is safe.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline banner"
        title="Dismiss"
        className="shrink-0 p-1 rounded hover:bg-amber-500/60 active:bg-amber-500 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── BrowserCompatBanner ─────────────────────────────────────────────────────

const COMPAT_DISMISSED_KEY = 'qrendless-compat-warning-dismissed';

/** Returns a list of missing required browser APIs, or an empty array if all are present. */
function getMissingApis(): string[] {
  const missing: string[] = [];
  try {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('2d')) missing.push('Canvas 2D');
  } catch { missing.push('Canvas 2D'); }
  if (typeof window.Blob === 'undefined') missing.push('Blob');
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    missing.push('URL.createObjectURL');
  }
  try {
    // sessionStorage access can throw in private mode in some browsers.
    if (typeof window.sessionStorage === 'undefined') missing.push('sessionStorage');
  } catch { missing.push('sessionStorage'); }
  if (typeof window.File === 'undefined') missing.push('File API');
  return missing;
}

interface CompatState {
  show: boolean;
  missing: string[];
}

export function BrowserCompatBanner() {
  // Lazy init: compute missing APIs + dismissed flag ONCE during first render.
  // This avoids setState-in-useEffect (which the React Compiler flags as a
  // cascading-render risk). Since this is a 'use client' component, the
  // lazy initializer runs in the browser where document/sessionStorage exist.
  const [state, setState] = useState<CompatState>(() => {
    if (typeof window === 'undefined') return { show: false, missing: [] };
    try {
      const dismissed = sessionStorage.getItem(COMPAT_DISMISSED_KEY) === '1';
      if (dismissed) return { show: false, missing: [] };
      const missingApis = getMissingApis();
      return { show: missingApis.length > 0, missing: missingApis };
    } catch {
      return { show: true, missing: ['sessionStorage'] };
    }
  });

  const dismiss = useCallback(() => {
    try { sessionStorage.setItem(COMPAT_DISMISSED_KEY, '1'); } catch { /* ignore */ }
    setState({ show: false, missing: [] });
  }, []);

  if (!state.show) return null;

  return (
    <div
      role="alert"
      className="fixed top-0 left-0 right-0 z-[55] bg-orange-100 dark:bg-orange-950/80 border-b border-orange-300 dark:border-orange-800 text-orange-900 dark:text-orange-100 px-4 py-2.5 flex items-start sm:items-center justify-between gap-3 text-sm"
    >
      <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
        <span className="text-xs sm:text-sm">
          Some features may not work in this browser (missing: {state.missing.join(', ')}).
          For best results, use Chrome or Firefox.
        </span>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss browser compatibility warning"
        className="shrink-0 p-1 rounded hover:bg-orange-200 dark:hover:bg-orange-900 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
