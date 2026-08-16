/**
 * QREndless — Logo Remover Web Worker
 * ──────────────────────────────────────
 * Runs the entire QR Logo Remover pipeline OFF the main thread.
 * This prevents UI freezing during heavy pixel operations.
 *
 * Architecture:
 *   Main Thread: Load file → ImageData → send to worker (zero-copy transfer)
 *   Worker: Run 9-step pipeline → send result ImageData back (zero-copy transfer)
 *   Main Thread: Render result
 *
 * Messages:
 *   → { type: 'process', id, imageData, width, height }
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

      // Create a virtual File object for the pipeline
      // The pipeline expects a File, but we already have ImageData
      // We'll use a modified approach: pass imageData directly
      const result = await processFromImageData(remover, imageData, (step) => {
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

/**
 * Process from ImageData directly (instead of from File).
 * This is the worker path — we already have ImageData from the main thread.
 *
 * Re-implements the QRLogoRemover.process() pipeline but starts from
 * ImageData instead of File, skipping Step 1 (Load Image).
 */
async function processFromImageData(
  remover: QRLogoRemover,
  imageData: ImageData,
  onProgress: (step: ProcessingStep) => void
): Promise<ProcessingResult> {
  // We need to call the internal process method.
  // Since we can't pass a File with the imageData, we use a trick:
  // Create a minimal wrapper that delegates to the existing pipeline.
  //
  // The simplest approach: use QRLogoRemover's process() with a synthetic File.
  // But ImageLoader.loadFromFile() would need to decode the File again.
  //
  // Better approach: Call process() with a Blob that wraps the ImageData.
  // We create a canvas, put ImageData on it, convert to Blob,
  // then pass that Blob as a File.

  // In a worker, we can use OffscreenCanvas for this
  const canvas = new OffscreenCanvas(imageData.width, imageData.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot create OffscreenCanvas context');

  ctx.putImageData(imageData, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const file = new File([blob], 'qr-input.png', { type: 'image/png' });

  return remover.process(file, onProgress);
}
