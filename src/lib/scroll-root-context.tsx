'use client';

/**
 * useInViewViewport — provides viewport config for Framer Motion's `whileInView`.
 *
 * Problem:
 *   Framer Motion's `whileInView` uses Intersection Observer with the
 *   **viewport** as the default root. When content lives inside a custom
 *   scrollable container (overflow-y-auto), the Observer may not fire
 *   correctly because the elements are geometrically within the viewport
 *   but visually clipped by the container's overflow.
 *
 *   Sections with `initial="hidden"` (opacity: 0) stay invisible forever
 *   because the Intersection Observer never triggers the "visible" state.
 *
 * Solution:
 *   This hook returns a viewport config that attempts to set `root` to
 *   the nearest scrollable ancestor. If the root can't be resolved, it
 *   still works — the key fix is that sections should NOT use
 *   `initial="hidden"`. Instead, use `initial="visible"` or no initial
 *   state so content is always visible even if the observer fails.
 */

import { useMemo, type RefObject } from 'react';

/**
 * Hook — returns a `viewport` config object for Framer Motion's
 * `whileInView` that includes the scroll root ref.
 *
 * Usage:
 *   const vp = useInViewViewport({ once: true, margin: '-60px' });
 *   <motion.section whileInView="visible" viewport={vp} />
 */
export function useInViewViewport(
  opts: { once?: boolean; margin?: string; amount?: number | 'some' | 'all' } = {}
) {
  // Create a stable ref whose `.current` resolves to the scroll container.
  // Using a getter so it's lazily evaluated when Framer Motion reads it
  // in its useEffect (after DOM mount).
  const rootRef = useMemo((): RefObject<Element | null> => {
    let _cached: Element | null | undefined = undefined;
    return {
      get current() {
        if (_cached !== undefined) return _cached;
        // Find the scrollable container in the DOM
        const scrollEl = document.querySelector('.overflow-y-auto');
        _cached = scrollEl || null;
        return _cached;
      },
      set current(_val: Element | null) {
        _cached = _val;
      },
    };
  }, []);

  return {
    ...opts,
    root: rootRef,
  };
}

// Backward compatibility exports
export function useScrollRoot() {
  const { root } = useInViewViewport();
  return root;
}

export function ScrollRootProvider({
  children,
}: {
  scrollRef?: RefObject<Element | null>;
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
