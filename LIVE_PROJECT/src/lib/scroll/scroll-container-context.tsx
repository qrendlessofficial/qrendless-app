'use client';

import { createContext, useContext, useCallback, type RefObject } from 'react';

// ─── Scroll Container Context ────────────────────────────────────────────────
// Provides a reference to the REAL scrollable element in the app.
// The app uses a nested overflow-y-auto div (NOT window/body) as the scroll
// container. This context lets any component read that ref instead of
// assuming window or document.scrollingElement.

interface ScrollContainerContextValue {
  /** Ref to the actual scrollable element (the .overflow-y-auto div) */
  scrollRef: RefObject<HTMLDivElement | null>;
  /** Imperative getter — resolves the current scroll element (works after mount) */
  getScrollEl: () => HTMLElement | null;
}

const ScrollContainerCtx = createContext<ScrollContainerContextValue | null>(null);

export function ScrollContainerProvider({
  children,
  scrollRef,
}: {
  children: React.ReactNode;
  scrollRef: RefObject<HTMLDivElement | null>;
}) {
  const getScrollEl = useCallback(() => scrollRef.current, [scrollRef]);

  return (
    <ScrollContainerCtx.Provider value={{ scrollRef, getScrollEl }}>
      {children}
    </ScrollContainerCtx.Provider>
  );
}

/**
 * Hook to get the scroll container ref and imperative getter.
 * Returns null if used outside a ScrollContainerProvider (graceful fallback).
 */
export function useScrollContainer() {
  return useContext(ScrollContainerCtx);
}

/**
 * Hook that returns a function to find the scroll container.
 * Tries context first, then falls back to DOM query.
 * Safe to call from any component at any time.
 */
export function useResolveScrollEl() {
  const ctx = useScrollContainer();
  return useCallback((): HTMLElement | null => {
    if (ctx?.getScrollEl) {
      const el = ctx.getScrollEl();
      if (el) return el;
    }
    // Fallback: find the scroll container in the DOM
    if (typeof document !== 'undefined') {
      return document.querySelector('[data-scroll-root] .overflow-y-auto') as HTMLElement | null;
    }
    return null;
  }, [ctx]);
}
