'use client';

/**
 * Detects CSS Scroll-Driven Animations support (animation-timeline: scroll()).
 *
 * Browsers that support this can run scroll-linked animations entirely on
 * the compositor thread — zero JS per scroll frame. This is the key to
 * eliminating scroll jank from parallax/fade-on-scroll effects.
 *
 * Support status (2025):
 *   ✅ Chrome 115+ (stable)
 *   ✅ Edge 115+
 *   ✅ Opera 101+
 *   ❌ Firefox — behind flag (layout.css.scroll-driven-animations.enabled)
 *   ❌ Safari 18+ — partial support (scroll(), but not view())
 *
 * For unsupported browsers, we fall back to Framer Motion useScroll/useTransform.
 */

let cached: boolean | undefined;

export function useScrollTimelineSupport(): boolean {
  if (cached !== undefined) return cached;

  if (typeof window === 'undefined') {
    return false;
  }

  try {
    // Check if animation-timeline is supported by testing CSS support
    cached = CSS.supports('animation-timeline', 'scroll()');
  } catch {
    cached = false;
  }

  return cached;
}
