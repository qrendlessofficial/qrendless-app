/**
 * QREndless — Shared Types
 *
 * Single source of truth for types used across multiple Zustand stores.
 * Extracted to eliminate duplication and ensure consistency.
 *
 * Naming convention:
 * - Generic names (AppStep, ErrorCorrection, DownloadFormat) for universally shared types
 */

// ─── App Step ────────────────────────────────────────────────────────────────
// Shared by qr-store.ts and customize-store.ts

export type AppStep = 'choose-type' | 'enter-data' | 'download';

// ─── Error Correction ────────────────────────────────────────────────────────
// Shared by converter-store.ts

export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';

// ─── Download Format ─────────────────────────────────────────────────────────
// Unified superset of OutputFormat (converter-store) and format used in qr-store.ts.

export type DownloadFormat = 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';
