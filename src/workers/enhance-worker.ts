/**
 * QREndless — Enhance Worker (OffscreenCanvas) — v8 Pure Upscale
 *
 * Runs heavy pixel-processing in a background thread so the UI stays at 60fps.
 * Handles:
 *  1. Upscaling               — NEAREST-NEIGHBOR interpolation (preserves pixel grid)
 *  2. Contrast Forcing         — OPTIONAL, disabled by default in v20 (preserves original colors)
 *  3. Quiet Zone Injection    — adds 4-module white border if missing (all + repair modes)
 *  4. Progress reporting      — sends % updates back to the main thread
 *
 * v8 UPDATE (v20 engine):
 *   Contrast forcing is DISABLED by default (forceBW=false from v20 engine).
 *   Enhancement = pure nearest-neighbor upscaling ONLY.
 *   Original colors, logos, and gradients are PRESERVED exactly.
 *
 * v7/v6/v5/v4 fixes preserved:
 *   - Main preview shows original (v17)
 *   - Contrast forcing respects user fg/bg colors when enabled
 *   - Nearest-neighbor upscaling (imageSmoothingEnabled=false)
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EnhanceWorkerInput {
  imageBitmap: ImageBitmap;
  width: number;
  height: number;
  forceBW: boolean;       // apply contrast forcing with custom colors (v20: always false for non-repair)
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
    // Log input parameters for debugging
    console.log(`[Worker ${id}] Input: ${width}×${height}, forceBW=${enableBW}, upscale=${enableUpscale} target=${targetWidth}×${targetHeight}, quietZone=${quietZone}`);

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

    // Stage 1.5: Upscaling — NEAREST-NEIGHBOR to preserve exact pixel grid
    // This is the PRIMARY enhancement in v20: pure upscale, no color changes.
    if (enableUpscale && targetWidth > width && targetHeight > height) {
      ctx.postMessage({ type: 'progress', id, percent: 25, stage: 'Upscaling...' } satisfies EnhanceWorkerProgress);

      console.log(`[Worker ${id}] Upscaling: ${width}×${height} → ${targetWidth}×${targetHeight}`);
      const upscaleResult = upscaleImage(offscreen, targetWidth, targetHeight);
      offscreen = upscaleResult.canvas as OffscreenCanvas;
      currentWidth = upscaleResult.width;
      currentHeight = upscaleResult.height;
      wasUpscaled = true;

      console.log(`[Worker ${id}] Upscaled to: ${currentWidth}×${currentHeight}`);

      // Re-get context after upscaling
      offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) throw new Error('OffscreenCanvas 2D context unavailable after upscale');
    } else if (enableUpscale) {
      console.log(`[Worker ${id}] Upscale requested but target (${targetWidth}×${targetHeight}) not larger than source (${width}×${height}) — SKIPPING`);
    }

    // Stage 2: Contrast Forcing (v20: DISABLED by default — preserve original colors)
    // Only runs if forceBW=true (which only happens in repair mode in v20)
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
        console.log(`[Worker ${id}] Result: ${currentWidth}×${currentHeight}, upscaled=${wasUpscaled}, quietZone=${quietZoneAdded}, blobSize=${blob.size}`);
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
    console.log(`[Worker ${id}] Result: ${currentWidth}×${currentHeight}, upscaled=${wasUpscaled}, quietZone=${quietZoneAdded}, blobSize=${blob.size}`);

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
    console.error(`[Worker ${id}] Error:`, err);
    ctx.postMessage({
      type: 'error',
      id,
      message: err instanceof Error ? err.message : 'Worker processing failed',
    } satisfies EnhanceWorkerError);
  }
};

export {};
