/**
 * QREndless — Enhance Utils (Pure Functions) — v2 Color-Preserving
 *
 * Pure pixel-processing helpers for QR code enhancement.
 * Extracted from enhance-worker.ts so they can be imported
 * on the main thread WITHOUT triggering the Worker's `self` reference
 * during SSR (where `self` is undefined).
 *
 * v2 CRITICAL FIX:
 *   v1 `forceBWContrast` forced EVERY pixel to pure black/white,
 *   destroying custom QR styling (colors, logos, gradients, rounded modules).
 *
 *   v2 uses SATURATION DETECTION:
 *   - Gray/achromatic pixels (R≈G≈B, low saturation) → force to B&W
 *     (these are standard QR pixels with JPEG artifacts)
 *   - Colored pixels (high saturation) → PRESERVE as-is
 *     (these are custom styling: logos, colored modules, gradients)
 *   - Very dark/light colored pixels → snap to pure black/white
 *     (removes artifacts near edges without destroying colors)
 *
 * These are used by both:
 *   - The OffscreenCanvas Web Worker (enhance-worker.ts)
 *   - The main-thread fallback in QualityConverterApp.tsx
 */

// ─── Saturation Threshold ─────────────────────────────────────────────────────
// Pixels with saturation above this are considered "colored" and preserved.
// 0.10 = 10% saturation — catches pure grays while preserving most colors.
// Even subtle pastel QR colors typically have >15% saturation.
const COLOR_SATURATION_THRESHOLD = 0.10;

// ─── B&W Contrast Forcing (Color-Preserving) ──────────────────────────────────

/**
 * Force gray/achromatic pixels to pure black or white, while PRESERVING
 * colored pixels (custom QR styling, logos, gradients).
 *
 * For gray pixels (R≈G≈B, low saturation):
 *   Forces to pure black or white based on luminance threshold.
 *   This removes JPEG artifacts and anti-aliasing from standard B&W QR areas.
 *
 * For colored pixels (high saturation):
 *   ALWAYS preserved as-is — no luminance-based snapping.
 *   Colored pixels are custom QR styling (logos, colored modules, gradients)
 *   and must never be converted to B&W regardless of how dark/light they are.
 *
 * This guarantees:
 *   - Standard B&W QRs: full artifact removal (same behavior as v1)
 *   - Colored/custom QRs: styling ALWAYS preserved
 *   - QRs with logos: logo colors ALWAYS preserved
 *   - QRs with gradients: gradient ALWAYS preserved
 */
export function forceBWContrast(imageData: ImageData): ImageData {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];

    // Fast path: pure black or pure white — no change needed
    if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
      continue;
    }

    // Compute saturation: (max - min) / max
    // 0 = pure gray (R=G=B), 1 = fully saturated color
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;

    if (saturation > COLOR_SATURATION_THRESHOLD) {
      // ── Colored pixel: ALWAYS preserve custom styling ──
      // This pixel has significant color (logo, colored module, gradient).
      // Never convert it to B&W regardless of luminance.
      continue;
    }

    // ── Gray/achromatic pixel: force to pure B&W ──
    // This is the standard QR artifact removal path.
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const val = lum < 128 ? 0 : 255;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    // alpha stays the same
  }
  return imageData;
}

// ─── Custom Styling Detection ─────────────────────────────────────────────────

/**
 * Detect if an image has significant custom styling (non-B&W pixels).
 * Returns true if >5% of non-white pixels are colored (saturated).
 *
 * This is used to decide whether to apply full B&W forcing or
 * color-preserving enhancement.
 */
export function hasCustomStyling(imageData: ImageData): boolean {
  const { data } = imageData;
  let totalNonWhite = 0;
  let coloredNonWhite = 0;

  // Sample every 4th pixel for speed (still statistically significant)
  for (let i = 0; i < data.length; i += 16) { // step 4 pixels (16 bytes)
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // Skip white/near-white pixels (background)
    if (lum > 230) continue;

    totalNonWhite++;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;

    if (saturation > COLOR_SATURATION_THRESHOLD) {
      coloredNonWhite++;
    }
  }

  if (totalNonWhite === 0) return false;

  // If >5% of dark pixels are colored, consider it custom-styled
  return (coloredNonWhite / totalNonWhite) > 0.05;
}

// ─── Image Upscaling (Preserving Quality) ─────────────────────────────────────

/**
 * Upscale an image to a target size using high-quality canvas interpolation.
 * Preserves the original appearance (colors, shapes, logos) while increasing
 * resolution.
 *
 * @param sourceCanvas - Source canvas or OffscreenCanvas
 * @param targetWidth - Target width in pixels
 * @param targetHeight - Target height in pixels
 * @returns New canvas at target size with the upscaled image
 */
export function upscaleImage(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas,
  targetWidth: number,
  targetHeight: number
): { canvas: HTMLCanvasElement | OffscreenCanvas; width: number; height: number } {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  // No upscaling needed if already at target size or larger
  if (srcW >= targetWidth && srcH >= targetHeight) {
    return { canvas: sourceCanvas, width: srcW, height: srcH };
  }

  let newCanvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== 'undefined' && sourceCanvas instanceof OffscreenCanvas) {
    newCanvas = new OffscreenCanvas(targetWidth, targetHeight);
  } else {
    newCanvas = document.createElement('canvas');
    newCanvas.width = targetWidth;
    newCanvas.height = targetHeight;
  }

  const ctx = newCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  if (!ctx) return { canvas: sourceCanvas, width: srcW, height: srcH };

  // Use high-quality interpolation
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Draw source scaled up to target size
  ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

  return { canvas: newCanvas, width: targetWidth, height: targetHeight };
}

// ─── Quiet Zone Detection & Injection ─────────────────────────────────────────

/**
 * Check whether the image border is mostly white (has a quiet zone).
 * Returns true if a quiet zone is detected.
 */
export function hasQuietZone(imageData: ImageData, threshold = 0.85): boolean {
  const { width, height, data } = imageData;
  const borderWidth = Math.max(1, Math.floor(width * 0.04));
  const borderHeight = Math.max(1, Math.floor(height * 0.04));

  let whiteCount = 0;
  let totalSampled = 0;

  // Sample top border
  for (let y = 0; y < borderHeight; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Sample bottom border
  for (let y = height - borderHeight; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Sample left border
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < borderWidth; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Sample right border
  for (let y = 0; y < height; y++) {
    for (let x = width - borderWidth; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  if (totalSampled === 0) return true;
  return (whiteCount / totalSampled) >= threshold;
}

/**
 * Inject a white quiet zone around the image.
 * Creates a new canvas with padding, draws the original image centered,
 * filling the padding with pure white.
 */
export function injectQuietZone(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas,
  paddingPx: number
): { canvas: HTMLCanvasElement | OffscreenCanvas; width: number; height: number } {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const newW = srcW + paddingPx * 2;
  const newH = srcH + paddingPx * 2;

  let newCanvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== 'undefined' && sourceCanvas instanceof OffscreenCanvas) {
    newCanvas = new OffscreenCanvas(newW, newH);
  } else {
    newCanvas = document.createElement('canvas');
    newCanvas.width = newW;
    newCanvas.height = newH;
  }

  const ctx = newCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  if (!ctx) return { canvas: sourceCanvas, width: srcW, height: srcH };

  // Fill with white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, newW, newH);

  // Draw original centered
  ctx.drawImage(sourceCanvas, paddingPx, paddingPx, srcW, srcH);

  return { canvas: newCanvas, width: newW, height: newH };
}
