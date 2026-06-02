/**
 * QRForge PRO — Enhance Worker (OffscreenCanvas)
 *
 * Runs heavy pixel-processing in a background thread so the UI stays at 60fps.
 * Handles:
 *  1. B&W Contrast Forcing  — strips JPEG artifacts, guarantees pure black/white
 *  2. Quiet Zone Injection   — adds 4-module white border if missing
 *  3. Progress reporting     — sends % updates back to the main thread
 *
 * Fallback: if OffscreenCanvas is unavailable the main thread can do the same
 * work using the exported `forceBWContrast()` and `injectQuietZone()` helpers.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EnhanceWorkerInput {
  imageBitmap: ImageBitmap;
  width: number;
  height: number;
  forceBW: boolean;       // apply pure B&W contrast forcing
  quietZone: boolean;     // add white border if missing
  quietZonePadding: number; // pixels of padding (4% of width)
  id: string;             // item id for progress tracking
}

export interface EnhanceWorkerProgress {
  type: 'progress';
  id: string;
  percent: number;
  stage: string;
}

export interface EnhanceWorkerResult {
  type: 'result';
  id: string;
  blob: Blob;
  width: number;
  height: number;
  quietZoneAdded: boolean;
}

export interface EnhanceWorkerError {
  type: 'error';
  id: string;
  message: string;
}

export type EnhanceWorkerMessage =
  | EnhanceWorkerInput
  | { type: 'terminate' };

// ─── Pure helpers (exported for main-thread fallback) ─────────────────────────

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

/**
 * Check whether the image border is mostly white (has a quiet zone).
 * Returns true if a quiet zone is detected.
 */
function hasQuietZone(imageData: ImageData, threshold = 0.85): boolean {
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

// ─── Worker message handler ───────────────────────────────────────────────────

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<EnhanceWorkerInput>) => {
  const msg = e.data;
  if (!msg || !msg.id) return;

  const { imageBitmap, width, height, forceBW, quietZone, quietZonePadding, id } = msg;

  try {
    // Stage 1: Create OffscreenCanvas and draw the image
    ctx.postMessage({ type: 'progress', id, percent: 10, stage: 'Rendering...' } satisfies EnhanceWorkerProgress);

    const offscreen = new OffscreenCanvas(width, height);
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) throw new Error('OffscreenCanvas 2D context unavailable');

    offCtx.drawImage(imageBitmap, 0, 0, width, height);

    // Close the bitmap to free memory immediately
    imageBitmap.close();

    // Stage 2: B&W Contrast Forcing
    let quietZoneAdded = false;
    if (forceBW) {
      ctx.postMessage({ type: 'progress', id, percent: 30, stage: 'Forcing B&W...' } satisfies EnhanceWorkerProgress);

      const imageData = offCtx.getImageData(0, 0, width, height);
      forceBWContrast(imageData);
      offCtx.putImageData(imageData, 0, 0);
    }

    // Stage 3: Quiet Zone Injection
    if (quietZone) {
      ctx.postMessage({ type: 'progress', id, percent: 60, stage: 'Adding Quiet Zone...' } satisfies EnhanceWorkerProgress);

      // Check if quiet zone exists
      const checkData = offCtx.getImageData(0, 0, width, height);
      const needsQuietZone = !hasQuietZone(checkData);

      if (needsQuietZone && quietZonePadding > 0) {
        const result = injectQuietZone(offscreen, quietZonePadding);
        // Redraw on the original offscreen with new dimensions
        const newOffscreen = result.canvas as OffscreenCanvas;
        ctx.postMessage({ type: 'progress', id, percent: 80, stage: 'Finalizing...' } satisfies EnhanceWorkerProgress);

        const blob = await newOffscreen.convertToBlob({ type: 'image/png' });
        ctx.postMessage({
          type: 'result',
          id,
          blob,
          width: result.width,
          height: result.height,
          quietZoneAdded: true,
        } satisfies EnhanceWorkerResult);
        return;
      }
    }

    // Stage 4: Convert to blob
    ctx.postMessage({ type: 'progress', id, percent: 90, stage: 'Encoding PNG...' } satisfies EnhanceWorkerProgress);

    const blob = await offscreen.convertToBlob({ type: 'image/png' });

    ctx.postMessage({
      type: 'result',
      id,
      blob,
      width,
      height,
      quietZoneAdded: false,
    } satisfies EnhanceWorkerResult);
  } catch (err) {
    ctx.postMessage({
      type: 'error',
      id,
      message: err instanceof Error ? err.message : 'Worker processing failed',
    } satisfies EnhanceWorkerError);
  }
};

export {};
