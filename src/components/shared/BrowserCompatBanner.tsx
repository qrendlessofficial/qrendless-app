'use client';

/**
 * BrowserCompatBanner (Item 6.3)
 * ─────────────────────────────────────────────────────────────────────────────
 * On first load, checks for required browser APIs (Canvas 2D, Blob,
 * URL.createObjectURL, sessionStorage, File API). If any are missing,
 * shows a dismissable amber banner recommending Chrome/Firefox. The
 * dismissal is stored in sessionStorage so it only shows once per session.
 *
 * Sticky at the top so it doesn't push the app layout down — it overlays
 * the top edge.
 *
 * Implementation note: uses a lazy useState initializer (not
 * setState-in-useEffect) so we don't trigger cascading renders on mount.
 */

import { useState, useCallback } from 'react';
import { X, AlertTriangle } from '@/components/shared/sprite-icons';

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
