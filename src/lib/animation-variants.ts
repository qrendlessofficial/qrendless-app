/**
 * QREndless — Shared Framer Motion Animation Variants
 * 
 * Single source of truth for animation variants used across
 * landing pages and tool components. Previously duplicated in
 * 9-10 files with identical definitions.
 */

// ─── Fade Up (most common — used in all landing pages) ──────────────────────

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.5, ease: [0.25, 0.4, 0.25, 1] },
  }),
};

// ─── Stagger Container ──────────────────────────────────────────────────────

export const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

// ─── Stagger Child ──────────────────────────────────────────────────────────

export const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

// ─── List Variants (TypeList / CategoryGrid families) ───────────────────────

export const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.03 } },
};

export const listItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ─── Grid Variants (CategoryGrid families) ──────────────────────────────────

export const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

export const gridItemVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
};

// ─── Search Result ──────────────────────────────────────────────────────────

export const searchResultVariants = {
  hidden: { opacity: 0, y: 4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
};
