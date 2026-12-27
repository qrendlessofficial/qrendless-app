'use client';

/**
 * WaveSmoothScroll — WAVE THEME smooth-scroll engine (SCROLL_LOCK parity).
 * ─────────────────────────────────────────────────────────────────────────────
 * Ports the AI Studio "Wave" reference scroll behaviour 1:1
 * (incoming/wave/index.html inline Lenis + config/designTokens.ts SCROLL_LOCK):
 *
 *   duration 1.5s · easing t => min(1, 1.001 - 2^(-10t)) · lerp 0.08
 *   vertical orientation/gesture · wheelMultiplier 1 · touchMultiplier 2
 *   touch stays NATIVE (wave smoothTouch:false → syncTouch:false) so mobile
 *   scrolling is untouched and 100% safe.
 *
 * Safety contract (zero-break):
 *   - Skips entirely when the user prefers reduced motion.
 *   - `allowNestedScroll: true` — every nested scrollable element (tool app
 *     shells, PDF viewers, dropdown panels, thumb rails) scrolls NATIVELY
 *     exactly as before; Lenis only smooths the root document scroller.
 *   - `data-lenis-prevent` zones (mobile drawer, preset rails…) stay native.
 *   - Exposes `window.lenis` for scroll utilities (scrollToTopWave parity).
 *   - Purely client-side, zero UI, zero URL/SEO/security impact.
 */

import { useEffect } from 'react';

declare global {
  interface Window {
    lenis?: {
      scrollTo: (
        target: number | string | HTMLElement,
        options?: { offset?: number; immediate?: boolean; duration?: number; lock?: boolean }
      ) => void;
      raf: (time: number) => void;
      stop?: () => void;
      start?: () => void;
      destroy?: () => void;
    };
  }
}

export default function WaveSmoothScroll() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let disposed = false;
    let rafId = 0;
    let instance: WaveSmoothScrollLenis | null = null;

    type WaveSmoothScrollLenis = {
      raf: (time: number) => void;
      scrollTo: (
        target: number | string | HTMLElement,
        options?: { offset?: number; immediate?: boolean; duration?: number }
      ) => void;
      stop?: () => void;
      start?: () => void;
      destroy: () => void;
    };

    (async () => {
      try {
        const { default: Lenis } = await import('lenis');
        if (disposed) return;

        instance = new Lenis({
          // ── WAVE SCROLL_LOCK (designTokens.ts) — exact values ──
          duration: 1.5,
          lerp: 0.08,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          wheelMultiplier: 1,
          touchMultiplier: 2,
          syncTouch: false, // wave smoothTouch:false — native touch scrolling
          infinite: false,
          // Tool shells / viewers / rails scroll natively (zero-break contract)
          allowNestedScroll: true,
        }) as unknown as WaveSmoothScrollLenis;

        window.lenis = instance;
        document.documentElement.classList.add('lenis');

        const raf = (time: number) => {
          instance?.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);
      } catch {
        // Lenis failed to load — native scrolling continues untouched.
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      try {
        instance?.destroy();
      } catch {
        // Ignore destroy races during fast navigations
      }
      delete window.lenis;
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    };
  }, []);

  return null;
}
