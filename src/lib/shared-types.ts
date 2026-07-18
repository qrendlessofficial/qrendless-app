/**
 * QREndless — Shared Types
 *
 * Single source of truth for types used across multiple Zustand stores.
 * Extracted to eliminate duplication and ensure consistency.
 *
 * Naming convention:
 * - Generic names (AppStep, ErrorCorrection, DownloadFormat) for universally shared types
 * - "Restyle" prefix for types specific to the Restyle tool that would collide
 *   with the Customize tool's richer type definitions (e.g., DotStyle has 61 options
 *   in customize-store vs 6 in restyle-store)
 */

// ─── App Step ────────────────────────────────────────────────────────────────
// Shared by qr-store.ts and customize-store.ts

export type AppStep = 'choose-type' | 'enter-data' | 'download';

// ─── Error Correction ────────────────────────────────────────────────────────
// Shared by restyle-store.ts and converter-store.ts

export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';

// ─── Restyle-Specific Types ──────────────────────────────────────────────────
// Prefixed with "Restyle" to avoid collision with customize-store's richer types.
// customize-store has DotStyle (61 options) and GradientType (5 options including
// conic/diamond/spiral); restyle has smaller subsets.

/** 6-option dot style for the Restyle tool (vs 61 in Customize) */
export type RestyleDotStyle = 'square' | 'rounded' | 'dots' | 'classy' | 'classy-rounded' | 'extra-rounded';

/** 3-option gradient type for the Restyle tool (vs 5 in Customize) */
export type RestyleGradientType = 'none' | 'linear' | 'radial';

/** Unified corner style for the Restyle tool (was CornerStyle/CornerSquareStyle/CornerDotStyle) */
export type RestyleCornerStyle = 'square' | 'dot' | 'extra-rounded';

// ─── Download Format ─────────────────────────────────────────────────────────
// Unified superset of ExportFormat (qr-protect-store) and OutputFormat (converter-store).
// Also matches the format used in qr-store.ts.

export type DownloadFormat = 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';
