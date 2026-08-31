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
 * work using the exported `forceBWContrast()` and `injectQuietZone()` helpers
 * from `@/lib/enhance-utils`.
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

// ─── Import pure helpers from shared module ────────────────────────────────────

import { forceBWContrast, hasQuietZone, injectQuietZone } from '@/lib/enhance-utils';

// Re-export for convenience (but main-thread code should import from @/lib/enhance-utils directly)
export { forceBWContrast, injectQuietZone };

// ─── Worker message handler ───────────────────────────────────────────────────

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<EnhanceWorkerInput>) => {
  const msg = e.data;
  if (!msg || !msg.id) return;

  const { imageBitmap, width, height, forceBW: enableBW, quietZone, quietZonePadding, id } = msg;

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
    if (enableBW) {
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
