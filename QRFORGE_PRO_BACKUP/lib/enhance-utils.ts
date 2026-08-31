/**
 * QRForge PRO — Enhance Utils (Pure Functions)
 *
 * Pure pixel-processing helpers for QR code enhancement.
 * Extracted from enhance-worker.ts so they can be imported
 * on the main thread WITHOUT triggering the Worker's `self` reference
 * during SSR (where `self` is undefined).
 *
 * These are used by both:
 *   - The OffscreenCanvas Web Worker (enhance-worker.ts)
 *   - The main-thread fallback in QualityConverterApp.tsx
 */

// ─── B&W Contrast Forcing ─────────────────────────────────────────────────────

/**
 * Force every pixel to pure black or pure white based on 50% brightness threshold.
 * This strips JPEG artifacts, anti-aliasing, and any gray sub-pixels — guaranteeing
 * that phone cameras can read the QR code even in low-light conditions.
 */
export function forceBWContrast(imageData: ImageData): ImageData {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const val = lum < 128 ? 0 : 255;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    // alpha stays the same
  }
  return imageData;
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
