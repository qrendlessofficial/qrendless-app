/**
 * QREndless — Enhance Utils (Pure Functions) — v3 True-Preserve
 *
 * Pure pixel-processing helpers for QR code enhancement.
 *
 * v3 CRITICAL FIX:
 *   v2's forceBWContrast with saturation detection STILL changed custom QRs:
 *   - Anti-aliased edges (rounded modules) got snapped to B&W → jagged edges
 *   - Subtle gray decorative elements got destroyed
 *   - Gray pixels between color regions got forced to B&W
 *
 *   v3 approach: forceBWContrast is ONLY for repair mode.
 *   For preserve mode, we do ZERO pixel modification.
 *   The only operations in preserve mode are:
 *     - Upscaling (high-quality interpolation, preserves appearance)
 *     - Quiet zone injection (adds white border, doesn't modify interior)
 *
 *   This GUARANTEES the original QR appearance is 100% preserved.
 */

// ─── B&W Contrast Forcing (Only for Repair Mode) ──────────────────────────────

/**
 * Force all pixels to pure black or white.
 * Used ONLY in repair mode where we regenerate a standard B&W QR.
 *
 * For standard QR pixels: removes JPEG artifacts and anti-aliasing.
 * For colored pixels: also forces to B&W (this is intentional for repair).
 *
 * WARNING: This DESTROYS custom styling. Only use for repair mode.
 */
export function forceBWContrast(imageData: ImageData): ImageData {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];

    // Fast path: pure black or pure white — no change needed
    if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
      continue;
    }

    // Force to pure B&W based on luminance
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
 */
export function hasCustomStyling(imageData: ImageData): boolean {
  const { data } = imageData;
  let totalNonWhite = 0;
  let coloredNonWhite = 0;

  // Sample every 4th pixel for speed
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // Skip white/near-white pixels (background)
    if (lum > 230) continue;

    totalNonWhite++;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;

    if (saturation > 0.10) {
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

  // Sample borders efficiently (sample every other pixel for speed)
  const step = 2;

  // Top border
  for (let y = 0; y < borderHeight; y++) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Bottom border
  for (let y = height - borderHeight; y < height; y++) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Left border
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < borderWidth; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Right border
  for (let y = 0; y < height; y += step) {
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
