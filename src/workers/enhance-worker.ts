/**
 * QREndless — Enhance Worker (OffscreenCanvas) — v5 Active Enhancement
 *
 * Runs heavy pixel-processing in a background thread so the UI stays at 60fps.
 * Handles:
 *  1. B&W Contrast Forcing    — for ALL enhancement modes (sharpen/upscale/all/repair)
 *  2. Upscaling               — NEAREST-NEIGHBOR interpolation (preserves pixel grid)
 *  3. Quiet Zone Injection    — adds 4-module white border if missing (all + repair modes)
 *  4. Progress reporting      — sends % updates back to the main thread
 *
 * v5 UPDATE (v15 engine):
 *   B&W contrast forcing is now applied for ALL enhancement modes, not just repair.
 *   This cleans anti-aliased edges in uploaded QR images, producing crisp modules.
 *
 * v4 CRITICAL FIX preserved:
 *   Upscaling uses imageSmoothingEnabled=false (nearest-neighbor).
 *   QR codes are pixel art — smooth interpolation blurs module boundaries.
 *   Nearest-neighbor preserves the exact pixel grid.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EnhanceWorkerInput {
  imageBitmap: ImageBitmap;
  width: number;
  height: number;
  forceBW: boolean;       // apply B&W contrast forcing (ONLY for repair mode)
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

import { forceBWContrast, hasQuietZone, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';

// Re-export for convenience
export { forceBWContrast, injectQuietZone };

// ─── Worker message handler ───────────────────────────────────────────────────

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<EnhanceWorkerInput>) => {
  const msg = e.data;
  if (!msg || !msg.id) return;

  const {
    imageBitmap, width, height,
    forceBW: enableBW, quietZone, quietZonePadding,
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

    // Stage 1.5: Upscaling (before B&W forcing to preserve quality)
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

    // Stage 2: B&W Contrast Forcing (ONLY for repair mode)
    // In preserve mode, forceBW is false, so this is SKIPPED entirely.
    if (enableBW) {
      ctx.postMessage({ type: 'progress', id, percent: 50, stage: 'Enhancing...' } satisfies EnhanceWorkerProgress);

      const imageData = offCtx.getImageData(0, 0, currentWidth, currentHeight);
      forceBWContrast(imageData);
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
        const result = injectQuietZone(offscreen, quietZonePadding);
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
