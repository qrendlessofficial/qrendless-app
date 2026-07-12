/**
 * QRForge PRO - Shared Visual Scaling Utilities
 * Ensures consistent visual representation of QR code size across ALL previews:
 * - Main showcase preview (QRPreview.tsx)
 * - Custom edit preview (PrintSizeSelector.tsx)
 * - Any future preview components
 *
 * Uses piecewise-linear interpolation anchored at the 4 standard presets (S/M/L/XL)
 * so that preset sizes match exactly, and custom sizes interpolate smoothly.
 */

// ─── Anchor points: downloadSize → visual fraction (0-1) ──────────────────────
// These define the exact visual proportion for each standard preset size.
// Custom sizes between these points are linearly interpolated.

const SIZE_VISUAL_ANCHORS = [
  { size: 0,    fraction: 0.10 },   // Zero — minimal
  { size: 21,   fraction: 0.15 },   // Tiny minimum
  { size: 64,   fraction: 0.18 },   // Minimum — tiny
  { size: 256,  fraction: 0.25 },   // S preset
  { size: 512,  fraction: 0.35 },   // M preset
  { size: 1024, fraction: 0.48 },   // L preset
  { size: 1536, fraction: 0.60 },   // XL preset
  { size: 2048, fraction: 0.74 },   // 2K preset
  { size: 3840, fraction: 0.92 },   // 4K / Maximum — Ultra HD
  { size: 4096, fraction: 0.95 },   // Absolute maximum
];

/**
 * Convert download size (px) to visual fraction (0-1).
 * Uses piecewise-linear interpolation between anchor points.
 * This ensures S/M/L/XL presets match exactly, and custom sizes
 * interpolate smoothly and consistently.
 */
export function downloadSizeToVisualFraction(size: number): number {
  const clampedSize = Math.max(SIZE_VISUAL_ANCHORS[0].size, Math.min(SIZE_VISUAL_ANCHORS[SIZE_VISUAL_ANCHORS.length - 1].size, size));

  for (let i = 1; i < SIZE_VISUAL_ANCHORS.length; i++) {
    if (clampedSize <= SIZE_VISUAL_ANCHORS[i].size) {
      const prev = SIZE_VISUAL_ANCHORS[i - 1];
      const curr = SIZE_VISUAL_ANCHORS[i];
      const t = (clampedSize - prev.size) / (curr.size - prev.size);
      return prev.fraction + t * (curr.fraction - prev.fraction);
    }
  }

  return SIZE_VISUAL_ANCHORS[SIZE_VISUAL_ANCHORS.length - 1].fraction;
}

/**
 * Convert visual fraction (0-1) back to download size (px).
 * Inverse of downloadSizeToVisualFraction — used for drag-to-resize.
 * Uses piecewise-linear interpolation between anchor points.
 */
export function visualFractionToDownloadSize(fraction: number): number {
  const clampedFraction = Math.max(SIZE_VISUAL_ANCHORS[0].fraction, Math.min(SIZE_VISUAL_ANCHORS[SIZE_VISUAL_ANCHORS.length - 1].fraction, fraction));

  for (let i = 1; i < SIZE_VISUAL_ANCHORS.length; i++) {
    if (clampedFraction <= SIZE_VISUAL_ANCHORS[i].fraction) {
      const prev = SIZE_VISUAL_ANCHORS[i - 1];
      const curr = SIZE_VISUAL_ANCHORS[i];
      const t = (clampedFraction - prev.fraction) / (curr.fraction - prev.fraction);
      return Math.round(prev.size + t * (curr.size - prev.size));
    }
  }

  return SIZE_VISUAL_ANCHORS[SIZE_VISUAL_ANCHORS.length - 1].size;
}

/**
 * Convert download size (px) to visual percentage string for CSS width.
 * Used by QRPreview showcase mode.
 */
export function downloadSizeToVisualPercent(size: number): number {
  return downloadSizeToVisualFraction(size) * 100;
}

/**
 * Convert download size (px) to visual pixel size within a container.
 * Used by PrintSizeSelector interactive canvas.
 */
export function downloadSizeToVisualPixels(size: number, containerSize: number): number {
  return downloadSizeToVisualFraction(size) * containerSize;
}

/**
 * Convert visual pixel size back to download size (px).
 * Inverse of downloadSizeToVisualPixels — used for drag-to-resize in PrintSizeSelector.
 */
export function visualPixelsToDownloadSize(visualSize: number, containerSize: number): number {
  const fraction = containerSize > 0 ? visualSize / containerSize : 0;
  return visualFractionToDownloadSize(fraction);
}

/**
 * Get the size label (S/M/L/XL) for a given download size.
 * Used for display purposes only — visual scaling is always continuous.
 */
export function getSizeLabel(size: number): { label: string; desc: string } {
  if (size === 0) return { label: '0', desc: 'Zero' };
  if (size <= 21) return { label: 'XS', desc: 'Micro' };
  if (size <= 256) return { label: 'S', desc: 'Small' };
  if (size <= 512) return { label: 'M', desc: 'Medium' };
  if (size <= 1024) return { label: 'L', desc: 'Large' };
  if (size <= 1536) return { label: 'XL', desc: 'Extra Large' };
  if (size <= 2048) return { label: '2K', desc: 'Full HD' };
  if (size <= 3840) return { label: '4K', desc: 'Ultra HD' };
  return { label: '4K+', desc: 'Maximum' };
}

// ─── Size range constants ──────────────────────────────────────────────────────

export const SIZE_MIN = 0;
export const SIZE_MAX = 4096;

// ─── Step sizes for +/- buttons ────────────────────────────────────────────────

export const SIZE_STEPS = [0, 21, 64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 2560, 3072, 3840, 4096];

export function getNextSizeUp(current: number): number {
  for (const s of SIZE_STEPS) {
    if (s > current) return s;
  }
  return SIZE_MAX;
}

export function getNextSizeDown(current: number): number {
  for (let i = SIZE_STEPS.length - 1; i >= 0; i--) {
    if (SIZE_STEPS[i] < current) return SIZE_STEPS[i];
  }
  return SIZE_MIN;
}

// ─── Print size helpers ────────────────────────────────────────────────────────

export function pxToMm(px: number): number {
  return Math.round((px / 300) * 25.4);
}

export function mmToPx(mm: number): number {
  return Math.round((mm / 25.4) * 300);
}

export function calculateScanDistance(qrSizePx: number): string {
  if (qrSizePx <= 0) return '0cm';
  const mmSize = pxToMm(qrSizePx);
  const distanceCm = (mmSize / 100) * 10;
  if (distanceCm < 100) return `${Math.round(distanceCm)}cm`;
  const distanceM = distanceCm / 100;
  return `${Math.round(distanceM * 10) / 10}m`.replace(/\.0m$/, 'm');
}

export function recommendECC(qrSizePx: number): 'L' | 'M' | 'Q' | 'H' {
  if (qrSizePx <= 0) return 'H';
  const mmSize = pxToMm(qrSizePx);
  if (mmSize < 25) return 'H';
  if (mmSize < 50) return 'Q';
  if (mmSize < 100) return 'M';
  return 'L';
}

// ─── Print-medium box visual scaling ─────────────────────────────────────────
// Uses LOGARITHMIC scaling so small print sizes (25-70mm) show CLEAR visual
// differences instead of being compressed into a tiny range.
// Range: 10mm → 1000mm maps to 25% → 92% of the preview container.

const BOX_MM_MIN = 10;
const BOX_MM_MAX = 1000;
const BOX_PERCENT_MIN = 25;
const BOX_PERCENT_MAX = 92;
const LOG_MM_MIN = Math.log(BOX_MM_MIN);
const LOG_MM_MAX = Math.log(BOX_MM_MAX);

/**
 * Convert mm size to visual box percentage for the print-medium container.
 * Uses logarithmic scaling for excellent visual spread across all print sizes.
 *
 * Examples:
 *   25mm → ~38%  (Business Card — small)
 *   35mm → ~43%  (Badge)
 *   51mm → ~49%  (Sticker)
 *   70mm → ~53%  (Phone)
 *   105mm → ~59% (Postcard)
 *   148mm → ~64% (Flyer)
 *   200mm → ~69% (Door Sign)
 *   210mm → ~69% (A4 Poster)
 *   600mm → ~85% (Banner)
 */
export function mmToBoxPercent(mm: number): number {
  const clamped = Math.max(BOX_MM_MIN, Math.min(BOX_MM_MAX, mm));
  const t = (Math.log(clamped) - LOG_MM_MIN) / (LOG_MM_MAX - LOG_MM_MIN);
  return BOX_PERCENT_MIN + t * (BOX_PERCENT_MAX - BOX_PERCENT_MIN);
}

/**
 * Inverse of mmToBoxPercent — convert box percentage back to mm.
 * Used for drag-to-resize: drag position → box % → mm → px (download size).
 */
export function boxPercentToMm(percent: number): number {
  const clamped = Math.max(BOX_PERCENT_MIN, Math.min(BOX_PERCENT_MAX, percent));
  const t = (clamped - BOX_PERCENT_MIN) / (BOX_PERCENT_MAX - BOX_PERCENT_MIN);
  return Math.exp(LOG_MM_MIN + t * (LOG_MM_MAX - LOG_MM_MIN));
}

/**
 * Get a descriptive print size category label from mm.
 */
export function getPrintSizeCategory(mm: number): { emoji: string; label: string } {
  if (mm <= 20)  return { emoji: '💳', label: 'Mini' };
  if (mm <= 40)  return { emoji: '🏷️', label: 'Small' };
  if (mm <= 70)  return { emoji: '📱', label: 'Medium' };
  if (mm <= 120) return { emoji: '📬', label: 'Large' };
  if (mm <= 200) return { emoji: '🖼️', label: 'Poster' };
  if (mm <= 400) return { emoji: '🪧', label: 'Display' };
  return { emoji: '🪧', label: 'Banner' };
}

// ─── Mobile-responsive box scaling ───────────────────────────────────────────
// On mobile screens, the QR box needs to use a LARGER percentage range
// because the container is narrower. These constants define the mobile-optimized
// range so the QR code is always clearly visible and size differences are apparent.

const BOX_MOBILE_PERCENT_MIN = 40;
const BOX_MOBILE_PERCENT_MAX = 85;

const LOG_BOX_MOBILE_MIN = Math.log(BOX_MM_MIN);
const LOG_BOX_MOBILE_MAX = Math.log(BOX_MM_MAX);

/**
 * Mobile-responsive variant of mmToBoxPercent.
 * Uses a wider range (45%-98%) instead of (25%-92%) so the QR code
 * is always clearly visible on narrow mobile screens.
 */
export function mmToBoxPercentMobile(mm: number): number {
  const clamped = Math.max(BOX_MM_MIN, Math.min(BOX_MM_MAX, mm));
  const t = (Math.log(clamped) - LOG_BOX_MOBILE_MIN) / (LOG_BOX_MOBILE_MAX - LOG_BOX_MOBILE_MIN);
  return BOX_MOBILE_PERCENT_MIN + t * (BOX_MOBILE_PERCENT_MAX - BOX_MOBILE_PERCENT_MIN);
}

/**
 * Inverse of mmToBoxPercentMobile — convert box percentage back to mm.
 * Used for drag-to-resize on mobile.
 */
export function boxPercentMobileToMm(percent: number): number {
  const clamped = Math.max(BOX_MOBILE_PERCENT_MIN, Math.min(BOX_MOBILE_PERCENT_MAX, percent));
  const t = (clamped - BOX_MOBILE_PERCENT_MIN) / (BOX_MOBILE_PERCENT_MAX - BOX_MOBILE_PERCENT_MIN);
  return Math.exp(LOG_BOX_MOBILE_MIN + t * (LOG_BOX_MOBILE_MAX - LOG_BOX_MOBILE_MIN));
}
