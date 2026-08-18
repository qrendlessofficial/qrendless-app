/**
 * QREndless — Enhance Worker (OffscreenCanvas) — v7 Original Preview Preserve
 *
 * Runs heavy pixel-processing in a background thread so the UI stays at 60fps.
 * Handles:
 *  1. Contrast Forcing         — with user's chosen fg/bg colors (ALL modes)
 *  2. Upscaling               — NEAREST-NEIGHBOR interpolation (preserves pixel grid)
 *  3. Quiet Zone Injection    — adds 4-module white border if missing (all + repair modes)
 *  4. Progress reporting      — sends % updates back to the main thread
 *
 * v7 UPDATE (v17 engine):
 *   Main preview now ALWAYS shows original uploaded QR (originalDataUrl).
 *   This worker's output is used for compare mode enhanced side + download only.
 *
 * v6 UPDATE preserved:
 *   Contrast forcing now respects user's foreground/background color settings.
 *   Instead of always forcing to pure B&W, dark pixels → fg color, light pixels → bg color.
 *
 * v5/v4 fixes preserved:
 *   - B&W contrast for ALL enhancement modes (not just repair)
 *   - Nearest-neighbor upscaling (imageSmoothingEnabled=false)
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EnhanceWorkerInput {
  imageBitmap: ImageBitmap;
  width: number;
  height: number;
  forceBW: boolean;       // apply contrast forcing with custom colors
  foregroundColor: string; // hex color for dark/QR modules (e.g. '#000000', '#FF0000')
  backgroundColor: string; // hex color for light/background (e.g. '#FFFFFF', '#FFFF00')
  quietZone: boolean;     // add white border if missing
  quietZonePadding: number; // pixels of padding (4% of width)
  upscale: boolean;       // upscale to target size
  targetWidth: number;    // target width for upscaling
  targetHeight: number;   // target height for upscaling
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
  upscaled: boolean;
}

export interface EnhanceWorkerError {
  type: 'error';
  id: string;
  message: string;
}

export type EnhanceWorkerMessage =
  | EnhanceWorkerInput
  | { type: 'terminate' };

// ─── Import pure helpers from shared module ────────────────────────────────────

import { forceContrast, forceBWContrast, hasQuietZone, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';

// Re-export for convenience
export { forceContrast, forceBWContrast, injectQuietZone };

// ─── Worker message handler ───────────────────────────────────────────────────

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<EnhanceWorkerInput>) => {
  const msg = e.data;
  if (!msg || !msg.id) return;

  const {
    imageBitmap, width, height,
    forceBW: enableBW, foregroundColor, backgroundColor,
    quietZone, quietZonePadding,
    upscale: enableUpscale, targetWidth, targetHeight,
    id
  } = msg;

  try {
    // Stage 1: Create OffscreenCanvas and draw the image
    ctx.postMessage({ type: 'progress', id, percent: 10, stage: 'Rendering...' } satisfies EnhanceWorkerProgress);

    let offscreen = new OffscreenCanvas(width, height);
    let offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) throw new Error('OffscreenCanvas 2D context unavailable');

    offCtx.drawImage(imageBitmap, 0, 0, width, height);

    // Close the bitmap to free memory immediately
    imageBitmap.close();

    let currentWidth = width;
    let currentHeight = height;
    let wasUpscaled = false;

    // Stage 1.5: Upscaling (before contrast forcing to preserve quality)
    if (enableUpscale && targetWidth > width && targetHeight > height) {
      ctx.postMessage({ type: 'progress', id, percent: 25, stage: 'Upscaling...' } satisfies EnhanceWorkerProgress);

      const upscaleResult = upscaleImage(offscreen, targetWidth, targetHeight);
      offscreen = upscaleResult.canvas as OffscreenCanvas;
      currentWidth = upscaleResult.width;
      currentHeight = upscaleResult.height;
      wasUpscaled = true;

      // Re-get context after upscaling
      offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) throw new Error('OffscreenCanvas 2D context unavailable after upscale');
    }

    // Stage 2: Contrast Forcing with user's chosen colors
    // v16: Uses forceContrast with foreground/background colors instead of always B&W
    if (enableBW) {
      ctx.postMessage({ type: 'progress', id, percent: 50, stage: 'Enhancing...' } satisfies EnhanceWorkerProgress);

      const imageData = offCtx.getImageData(0, 0, currentWidth, currentHeight);
      forceContrast(imageData, foregroundColor || '#000000', backgroundColor || '#FFFFFF');
      offCtx.putImageData(imageData, 0, 0);
    }

    // Stage 3: Quiet Zone Injection
    let quietZoneAdded = false;
    if (quietZone) {
      ctx.postMessage({ type: 'progress', id, percent: 70, stage: 'Checking Quiet Zone...' } satisfies EnhanceWorkerProgress);

      // Check if quiet zone exists
      const checkData = offCtx.getImageData(0, 0, currentWidth, currentHeight);
      const needsQuietZone = !hasQuietZone(checkData);

      if (needsQuietZone && quietZonePadding > 0) {
        ctx.postMessage({ type: 'progress', id, percent: 80, stage: 'Adding Quiet Zone...' } satisfies EnhanceWorkerProgress);
        const result = injectQuietZone(offscreen, quietZonePadding, backgroundColor || '#FFFFFF');
        const newOffscreen = result.canvas as OffscreenCanvas;
        currentWidth = result.width;
        currentHeight = result.height;
        quietZoneAdded = true;

        ctx.postMessage({ type: 'progress', id, percent: 90, stage: 'Finalizing...' } satisfies EnhanceWorkerProgress);

        const blob = await newOffscreen.convertToBlob({ type: 'image/png' });
        ctx.postMessage({
          type: 'result',
          id,
          blob,
          width: currentWidth,
          height: currentHeight,
          quietZoneAdded,
          upscaled: wasUpscaled,
        } satisfies EnhanceWorkerResult);
        return;
      }
    }

    // Stage 4: Convert to blob
    ctx.postMessage({ type: 'progress', id, percent: 95, stage: 'Encoding PNG...' } satisfies EnhanceWorkerProgress);

    const blob = await offscreen.convertToBlob({ type: 'image/png' });

    ctx.postMessage({
      type: 'result',
      id,
      blob,
      width: currentWidth,
      height: currentHeight,
      quietZoneAdded,
      upscaled: wasUpscaled,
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
