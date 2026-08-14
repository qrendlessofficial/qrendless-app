'use client';

import { useEffect, useRef } from 'react';

// ─── Scroll Position Save/Restore on Route Changes ───────────────────────────
// Strategy:
//   1. saveScrollPosition() is called BEFORE every navigation (in nav click handlers)
//   2. In the popstate handler (AppPageShell), we call saveScrollPosition BEFORE setState
//   3. This hook detects forward vs back navigation and scrolls accordingly

interface ScrollEntry {
  scrollTop: number;
}

const scrollCache = new Map<string, ScrollEntry>();

/** Find the scroll container in the DOM */
function findScrollEl(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector('[data-scroll-root] .overflow-y-auto') as HTMLElement | null;
}

/**
 * Save the current scroll position for the given path.
 * MUST be called BEFORE the mode store update that triggers navigation,
 * because the mode update causes React to unmount the scroll container.
 */
export function saveScrollPosition(path: string) {
  const el = findScrollEl();
  if (el) {
    scrollCache.set(path, { scrollTop: el.scrollTop });
  }
}

/**
 * Get the cached scroll position for a path.
 * Used by AppPageShell's popstate handler to determine if restoration is needed.
 */
export function getScrollPosition(path: string): number | undefined {
  return scrollCache.get(path)?.scrollTop;
}

/**
 * Hook for scroll restoration on route changes.
 * Call once in AppPageShell.
 *
 * The `pendingRestore` param is set by AppPageShell's popstate handler
 * to tell this hook to restore scroll position after the next render.
 *
 * @param currentPath - The current URL pathname
 * @param pendingRestore - If true, restore scroll position after render
 */
export function useScrollRestoration(currentPath: string, pendingRestore: boolean) {
  const prevPathRef = useRef(currentPath);

  // Handle route changes
  useEffect(() => {
    const prevPath = prevPathRef.current;

    if (pendingRestore) {
      // Popstate — restore saved position
      const entry = scrollCache.get(currentPath);
      const targetScrollTop = entry ? entry.scrollTop : 0;
      let attempts = 0;
      const tryRestore = () => {
        const elNow = findScrollEl();
        attempts++;
        if (elNow && elNow.scrollHeight > elNow.clientHeight) {
          elNow.scrollTop = targetScrollTop;
        } else if (attempts < 30) {
          requestAnimationFrame(tryRestore);
        }
      };
      requestAnimationFrame(() => requestAnimationFrame(tryRestore));
    } else if (prevPath !== currentPath) {
      // Forward navigation — scroll to top
      requestAnimationFrame(() => {
        const elNow = findScrollEl();
        if (elNow) elNow.scrollTop = 0;
      });
    }

    prevPathRef.current = currentPath;
  }, [currentPath, pendingRestore]);

  // Save scroll position on scroll events (immediate, no debounce)
  useEffect(() => {
    const el = findScrollEl();
    if (!el) return;

    const onScroll = () => {
      scrollCache.set(currentPath, { scrollTop: el.scrollTop });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
    };
  }, [currentPath]);
}
