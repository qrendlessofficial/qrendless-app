/**
 * QREndless — Client-Side Decode Retry Utility
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Replaces the server-side /api/scan fallback with aggressive client-side
 * preprocessing. When the initial jsQR decode fails on a downscaled image,
 * this utility tries multiple preprocessing strategies before giving up:
 *
 * Strategy (Option B — client-side retry pipeline):
 *   1. Upscale image to 2x via Canvas → try jsQR with attemptBoth
 *   2. Apply grayscale + contrast enhancement → try jsQR
 *   3. Apply threshold binarization (pure black/white) → try jsQR
 *   4. Try original dimensions (not downscaled) with contrast → try jsQR
 *
 * This mirrors what the server-side WASM pipeline was doing (resize +
 * jsQR with attemptBoth), but now entirely in the browser — no image data
 * ever leaves the client.
 *
 * Security impact: After this change, NO QR/image data is sent to any
 * server endpoint. The /api/scan route has been deleted entirely.
 */

import jsQR from 'jsqr';
import { logger } from '@/lib/logger';

// ─── Preprocessing Helpers ──────────────────────────────────────────────────

/**
 * Render an HTMLImageElement onto a canvas at specified dimensions and
 * return the ImageData. Canvas memory is released after extraction.
 */
function renderToCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
): ImageData | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  // Release canvas memory
  canvas.width = 0;
  canvas.height = 0;

  return imageData;
}

/**
 * Apply grayscale conversion to RGBA pixel data.
 * Converts each pixel to luminance using standard weights:
 *   L = 0.299R + 0.587G + 0.114B
 * Then writes L back to all three channels (R=G=B=L) for jsQR,
 * which works on luminance data.
 */
function applyGrayscale(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    data[i] = lum;     // R
    data[i + 1] = lum; // G
    data[i + 2] = lum; // B
    // Alpha (data[i+3]) untouched
  }
}

/**
 * Apply contrast enhancement to RGBA pixel data.
 * Uses a simple linear contrast stretch centered at 128:
 *   newValue = clamp(factor * (value - 128) + 128)
 *
 * A factor of 1.5 provides noticeable enhancement without creating
 * artifacts that would confuse jsQR's pattern detection.
 */
function applyContrast(data: Uint8ClampedArray, factor: number = 1.5): void {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, Math.round(factor * (data[i] - 128) + 128)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round(factor * (data[i + 1] - 128) + 128)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round(factor * (data[i + 2] - 128) + 128)));
  }
}

/**
 * Apply threshold binarization to RGBA pixel data.
 * Converts each pixel to pure black (0) or pure white (255) based on
 * whether its luminance falls below or above the threshold.
 *
 * This is the most aggressive preprocessing — it strips all gradient
 * information and creates a stark black/white image that jsQR can
 * sometimes decode when softer approaches fail. Useful for low-contrast
 * or partially damaged QR codes.
 *
 * Alpha channel is set to 255 (fully opaque) to ensure jsQR sees all
 * pixels.
 */
function applyThreshold(data: Uint8ClampedArray, threshold: number = 128): void {
  for (let i = 0; i < data.length; i += 4) {
    // Compute luminance from original RGB (before thresholding)
    const lum = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    const bw = lum >= threshold ? 255 : 0;
    data[i] = bw;     // R
    data[i + 1] = bw; // G
    data[i + 2] = bw; // B
    data[i + 3] = 255; // A — fully opaque
  }
}

/**
 * Attempt jsQR decode on ImageData with specified inversion mode.
 * Returns decoded content string or null.
 */
function tryDecode(
  imageData: ImageData,
  inversionAttempts: 'attemptBoth' | 'dontInvert' | 'onlyInvert' = 'attemptBoth',
): string | null {
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts,
  });
  return code?.data || null;
}

// ─── Main Retry Pipeline ────────────────────────────────────────────────────

/**
 * Aggressive client-side decode retry pipeline.
 *
 * When the initial jsQR decode on a downscaled image fails, this function
 * tries multiple preprocessing strategies to recover the QR content.
 * All processing happens entirely in the browser — no server calls.
 *
 * @param img - The HTMLImageElement containing the QR image
 * @param maxDim - Maximum dimension for downscaled images (typically MAX_IMAGE_DIMENSION)
 * @returns Decoded content string, or null if all attempts fail
 *
 * Pipeline steps:
 *   1. Upscale 2x → jsQR attemptBoth
 *   2. Upscale 2x + grayscale + contrast → jsQR attemptBoth
 *   3. Upscale 2x + grayscale + threshold binarization → jsQR attemptBoth
 *   4. Original dimensions + grayscale + contrast → jsQR attemptBoth
 *   5. Original dimensions + grayscale + threshold → jsQR attemptBoth
 *   6. Upscale 3x + grayscale + contrast → jsQR attemptBoth (for very small QRs)
 */
export function clientSideDecodeRetry(
  img: HTMLImageElement,
  maxDim: number = 2048,
): string | null {
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;

  // ─── Step 1: Upscale 2x ─────────────────────────────────────────────────
  // Small/low-res QR codes often become decodable when upscaled.
  {
    const w = Math.min(origW * 2, maxDim);
    const h = Math.min(origH * 2, maxDim);
    const imageData = renderToCanvas(img, w, h);
    if (imageData) {
      const result = tryDecode(imageData, 'attemptBoth');
      if (result) {
        logger.log('client-side-decode', 'Step 1 (upscale 2x) succeeded');
        return result;
      }
    }
  }

  // ─── Step 2: Upscale 2x + grayscale + contrast ──────────────────────────
  // Grayscale simplifies the image, contrast makes dark/light regions more
  // distinct — helpful for washed-out or overexposed QR photos.
  {
    const w = Math.min(origW * 2, maxDim);
    const h = Math.min(origH * 2, maxDim);
    const imageData = renderToCanvas(img, w, h);
    if (imageData) {
      applyGrayscale(imageData.data);
      applyContrast(imageData.data, 1.5);
      const result = tryDecode(imageData, 'attemptBoth');
      if (result) {
        logger.log('client-side-decode', 'Step 2 (upscale + grayscale + contrast) succeeded');
        return result;
      }
    }
  }

  // ─── Step 3: Upscale 2x + grayscale + threshold ──────────────────────────
  // The most aggressive preprocessing — pure black/white. Works for
  // low-contrast images where gradient information confuses jsQR.
  {
    const w = Math.min(origW * 2, maxDim);
    const h = Math.min(origH * 2, maxDim);
    const imageData = renderToCanvas(img, w, h);
    if (imageData) {
      applyGrayscale(imageData.data);
      applyThreshold(imageData.data, 128);
      const result = tryDecode(imageData, 'attemptBoth');
      if (result) {
        logger.log('client-side-decode', 'Step 3 (upscale + grayscale + threshold) succeeded');
        return result;
      }
    }
  }

  // ─── Step 4: Original dimensions + grayscale + contrast ──────────────────
  // Sometimes downscaled images lose critical detail. Try the original
  // resolution with contrast enhancement. Skip if original is too large.
  if (origW <= maxDim && origH <= maxDim) {
    const imageData = renderToCanvas(img, origW, origH);
    if (imageData) {
      applyGrayscale(imageData.data);
      applyContrast(imageData.data, 1.5);
      const result = tryDecode(imageData, 'attemptBoth');
      if (result) {
        logger.log('client-side-decode', 'Step 4 (original + grayscale + contrast) succeeded');
        return result;
      }
    }
  }

  // ─── Step 5: Original dimensions + grayscale + threshold ─────────────────
  if (origW <= maxDim && origH <= maxDim) {
    const imageData = renderToCanvas(img, origW, origH);
    if (imageData) {
      applyGrayscale(imageData.data);
      applyThreshold(imageData.data, 128);
      const result = tryDecode(imageData, 'attemptBoth');
      if (result) {
        logger.log('client-side-decode', 'Step 5 (original + grayscale + threshold) succeeded');
        return result;
      }
    }
  }

  // ─── Step 6: Upscale 3x + grayscale + contrast ──────────────────────────
  // For very small QR codes (e.g., <100px), 3x upscale may be needed.
  // Cap at maxDim to avoid creating huge canvases on memory-constrained
  // devices.
  {
    const w = Math.min(origW * 3, maxDim);
    const h = Math.min(origH * 3, maxDim);
    // Only do this if it actually produces a larger canvas than step 2
    if (w > origW * 2 || h > origH * 2) {
      const imageData = renderToCanvas(img, w, h);
      if (imageData) {
        applyGrayscale(imageData.data);
        applyContrast(imageData.data, 1.5);
        const result = tryDecode(imageData, 'attemptBoth');
        if (result) {
          logger.log('client-side-decode', 'Step 6 (upscale 3x + grayscale + contrast) succeeded');
          return result;
        }
      }
    }
  }

  // All attempts exhausted — the QR image genuinely cannot be decoded
  logger.warn('client-side-decode', 'All client-side retry attempts failed');
  return null;
}
