/**
 * QREndless — Shared Framer Motion Animation Variants
 * 
 * Single source of truth for animation variants used across
 * landing pages and tool components. Previously duplicated in
 * 9-10 files with identical definitions.
 *
 * ─── Mobile Scroll Performance ────────────────────────────────────────────
 * Stagger animations with many children (10+ items × 0.06s = 0.6s burst)
 * can cause visible jank on mobile when a section scrolls into view,
 * because each child triggers a layout+paint recalculation.
 *
 * Mitigations applied here:
 *   1. Reduced stagger delay (0.06 → 0.03) — halves the burst window
 *   2. Reduced child animation duration (0.4 → 0.25) — faster settle
 *   3. Reduced y-travel (16 → 8) — less pixels to composite
 *   4. prefers-reduced-motion handled via CSS in globals.css
 *      (animation-duration: 0.01ms + transition-duration: 0.01ms)
 */

// ─── Fade Up (most common — used in all landing pages) ──────────────────────

export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.03, duration: 0.35, ease: [0.25, 0.4, 0.25, 1] as [number, number, number, number] },
  }),
};

// ─── Stagger Container ──────────────────────────────────────────────────────
// Reduced from 0.06s to 0.03s stagger — halves the animation burst window.
// With 10 children: old = 0.6s burst, new = 0.3s burst.

export const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } },
};

// ─── Stagger Child ──────────────────────────────────────────────────────────
// Reduced y-travel from 16→8 and duration from 0.4→0.25.
// Less pixel travel = less compositor work per frame.

export const staggerChild = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' as const } },
};

// ─── List Variants (TypeList / CategoryGrid families) ───────────────────────

export const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.02 } },
};

export const listItemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
};

// ─── Search Result ──────────────────────────────────────────────────────────

export const searchResultVariants = {
  hidden: { opacity: 0, y: 4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.15 } },
};
