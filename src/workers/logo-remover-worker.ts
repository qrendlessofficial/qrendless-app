/**
 * QREndless — Logo Remover Web Worker
 * ──────────────────────────────────────
 * Runs the entire QR Logo Remover pipeline OFF the main thread.
 * This prevents UI freezing during heavy pixel operations.
 *
 * Architecture:
 *   Main Thread: Load file → ImageData → send to worker (zero-copy transfer)
 *   Worker: Run Steps 2-9 pipeline → send result ImageData back (zero-copy transfer)
 *   Main Thread: Render result
 *
 * WORKER SAFETY:
 *   - Image is loaded on the MAIN THREAD (ImageData sent to worker)
 *   - Worker receives ImageData directly — skips Step 1 (no File/Image needed)
 *   - All pixel operations use TypedArrays (no DOM)
 *   - ImageData→Blob conversion uses OffscreenCanvas (worker-safe)
 *   - No DOM APIs are used: no Image, document, URL.createObjectURL, HTMLCanvasElement
 *
 * Messages:
 *   → { type: 'process', id, imageDataBuffer, width, height }
 *   ← { type: 'progress', id, step }
 *   ← { type: 'complete', id, result }
 *   ← { type: 'error', id, error }
 *   → { type: 'cancel', id }
 */

import { QRLogoRemover } from '../core/qr-logo-remover';
import type { ProcessingResult, ProcessingStep } from '../core/types';

// Active processing tracker for cancellation
let activeAbortController: AbortController | null = null;

// Re-export types needed for message passing
export type WorkerMessage =
  | { type: 'process'; id: string; imageDataBuffer: ArrayBuffer; width: number; height: number }
  | { type: 'cancel'; id: string };

export type WorkerResponse =
  | { type: 'progress'; id: string; step: ProcessingStep }
  | { type: 'complete'; id: string; result: SerializableProcessingResult }
  | { type: 'error'; id: string; error: string };

/**
 * ProcessingResult without ImageData (can't be cloned across worker boundary).
 * The output image data is transferred separately as an ArrayBuffer.
 */
export interface SerializableProcessingResult {
  success: boolean;
  outputImageDataBuffer?: ArrayBuffer;
  outputWidth?: number;
  outputHeight?: number;
  logosRemoved: number;
  logoPositions: string[];
  originalPayload?: string;
  decodedPayload?: string;
  payloadMatch: boolean;
  processingTimeMs: number;
  steps: ProcessingStep[];
  error?: string;
}

self.addEventListener('message', async (e: MessageEvent<WorkerMessage>) => {
  const { type, id } = e.data;

  if (type === 'cancel') {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    return;
  }

  if (type === 'process') {
    const { imageDataBuffer, width, height } = e.data;

    // Reconstruct ImageData from transferred buffer
    const imageData = new ImageData(
      new Uint8ClampedArray(imageDataBuffer),
      width,
      height
    );

    // Set up abort controller for cancellation
    activeAbortController = new AbortController();

    try {
      const remover = new QRLogoRemover();
      remover.setAbortSignal(activeAbortController.signal);

      // Call processFromImageData() — skips Step 1 (image already loaded by main thread)
      // This avoids any DOM API usage (no Image, no document, no URL.createObjectURL)
      const result = await remover.processFromImageData(imageData, (step) => {
        self.postMessage({
          type: 'progress',
          id,
          step,
        } satisfies WorkerResponse);
      });

      // Transfer the result ImageData buffer (zero-copy)
      const serializableResult: SerializableProcessingResult = {
        success: result.success,
        logosRemoved: result.logosRemoved,
        logoPositions: result.logoPositions,
        originalPayload: result.originalPayload,
        decodedPayload: result.decodedPayload,
        payloadMatch: result.payloadMatch,
        processingTimeMs: result.processingTimeMs,
        steps: result.steps,
        error: result.error,
      };

      if (result.outputImageData) {
        // Transfer the buffer (zero-copy)
        serializableResult.outputImageDataBuffer = result.outputImageData.data.buffer;
        serializableResult.outputWidth = result.outputImageData.width;
        serializableResult.outputHeight = result.outputImageData.height;
      }

      self.postMessage(
        { type: 'complete', id, result: serializableResult } satisfies WorkerResponse,
        // Transfer list for zero-copy
        serializableResult.outputImageDataBuffer ? [serializableResult.outputImageDataBuffer] : []
      );
    } catch (error: unknown) {
      self.postMessage({
        type: 'error',
        id,
        error: error instanceof Error ? error.message : 'Unknown processing error',
      } satisfies WorkerResponse);
    } finally {
      activeAbortController = null;
    }
  }
});
