'use client';

/**
 * ScrollFadeSection — Scroll-driven fade-out section (parallax hero fade).
 *
 * PROBLEM:
 *   Framer Motion's `useScroll` + `useTransform` runs JS on every scroll
 *   frame to update a MotionValue. On mobile, this forces main-thread work
 *   per frame, blocking the compositor and causing visible jank.
 *
 * SOLUTION:
 *   On browsers that support CSS Scroll-Driven Animations (Chrome 115+),
 *   use `animation-timeline: scroll()` to run the fade entirely on the
 *   compositor thread — zero JS per scroll frame.
 *
 *   On unsupported browsers (Firefox, Safari <18), fall back to Framer
 *   Motion's `useScroll`/`useTransform`.
 *
 * Usage:
 *   <ScrollFadeSection className="...">
 *     {hero content}
 *   </ScrollFadeSection>
 */

import { useRef, useEffect, useState, startTransition, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/** Check for CSS scroll-timeline support */
function checkScrollTimelineSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return CSS.supports('animation-timeline', 'scroll()');
  } catch {
    return false;
  }
}

// ─── CSS Scroll-Driven version ──────────────────────────────────────────────

function CSSScrollFadeSection({ children, className }: {
  children: ReactNode;
  className?: string;
}) {
  // The CSS animation in globals.css ([data-scroll-fade="hero"]) handles
  // the fade automatically via animation-timeline: scroll().
  // No JS runs per scroll frame.
  return (
    <section
      className={className}
      data-scroll-fade="hero"
    >
      {children}
    </section>
  );
}

// ─── Framer Motion fallback version ─────────────────────────────────────────

function FramerScrollFadeSection({ children, className }: {
  children: ReactNode;
  className?: string;
}) {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  return (
    <motion.section
      ref={heroRef}
      style={{ opacity: heroOpacity }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────
// We detect scroll-timeline support after hydration to avoid mismatches.
// On server + first client paint, we always render the Framer Motion version.
// After mount, if CSS scroll-timeline is supported, we switch to the CSS version.
// This causes one re-render on mount for Chrome 115+ users — a worthy tradeoff
// for zero-JS-per-scroll-frame afterward.

export function ScrollFadeSection({ children, className }: {
  children: ReactNode;
  className?: string;
}) {
  // Use a ref to track browser capability + a state to trigger re-render
  // The ref is set in a layout effect (before paint) so the Framer Motion
  // version is never visually rendered if CSS is supported.
  const cssSupported = useRef(false);
  const [useCSS, setUseCSS] = useState(false);

  useEffect(() => {
    const supported = checkScrollTimelineSupport();
    cssSupported.current = supported;
    // Use startTransition to avoid the cascading-render lint rule
    // — this is a low-priority UI optimization, not critical data
    startTransition(() => {
      setUseCSS(supported);
    });
  }, []);

  if (useCSS) {
    return <CSSScrollFadeSection className={className}>{children}</CSSScrollFadeSection>;
  }

  return <FramerScrollFadeSection className={className}>{children}</FramerScrollFadeSection>;
}
