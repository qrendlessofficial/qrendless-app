import { SCROLL_LOCK } from './designTokens';

export interface QrendlessLenisInstance {
  scrollTo: (
    target: number | string | HTMLElement,
    options?: {
      offset?: number;
      immediate?: boolean;
      duration?: number;
    }
  ) => void;
  raf: (time: number) => void;
  stop?: () => void;
  start?: () => void;
}

export type WaveLenisInstance = QrendlessLenisInstance;

declare global {
  interface Window {
    lenis?: QrendlessLenisInstance;
  }
}

/**
 * Scroll smoothly to the top of the page using the locked QREndless Lenis controller
 * (with graceful native smooth fallback if Lenis has not initialized).
 */
export function scrollToTopWave(immediate = false): void {
  if (typeof window === 'undefined') return;
  if (window.lenis) {
    window.lenis.scrollTo(0, {
      immediate,
      duration: immediate ? 0 : SCROLL_LOCK.routeTopDuration,
    });
    return;
  }
  window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
}
export const scrollToTopQrendless = scrollToTopWave;

/**
 * Scroll smoothly to a DOM element or element ID with locked sticky-header offset.
 */
export function scrollToElementWave(
  target: HTMLElement | string,
  offset: number = SCROLL_LOCK.stickyHeaderOffset
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const element =
    typeof target === 'string'
      ? document.getElementById(target.startsWith('#') ? target.slice(1) : target)
      : target;

  if (!element) return;

  if (window.lenis) {
    window.lenis.scrollTo(element, {
      offset,
      duration: SCROLL_LOCK.anchorDuration,
    });
    return;
  }

  const top = element.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}
export const scrollToElementQrendless = scrollToElementWave;

/**
 * Lock page scrolling (both body overflow and QREndless Lenis) for full-screen modals/drawers,
 * returning an idempotent cleanup function that restores the prior state.
 */
export function acquireScrollLockWave(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  window.lenis?.stop?.();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    document.body.style.overflow = prevOverflow;
    window.lenis?.start?.();
  };
}
export const acquireScrollLockQrendless = acquireScrollLockWave;

