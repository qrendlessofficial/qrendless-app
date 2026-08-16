/**
 * React hook for QR Logo Remover Web Worker.
 * Handles worker lifecycle, message passing, and cancellation.
 */

'use client';

import { useRef, useCallback, useState } from 'react';
import type { ProcessingStep } from '@/core/types';

// Types matching the worker's messages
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

type _WorkerMessageType = 'process' | 'cancel';
type _WorkerResponseType = 'progress' | 'complete' | 'error';

interface WorkerProcessMessage {
  type: 'process';
  id: string;
  imageDataBuffer: ArrayBuffer;
  width: number;
  height: number;
}

interface WorkerCancelMessage {
  type: 'cancel';
  id: string;
}

type WorkerMessage = WorkerProcessMessage | WorkerCancelMessage;

interface WorkerProgressResponse {
  type: 'progress';
  id: string;
  step: ProcessingStep;
}

interface WorkerCompleteResponse {
  type: 'complete';
  id: string;
  result: SerializableProcessingResult;
}

interface WorkerErrorResponse {
  type: 'error';
  id: string;
  error: string;
}

type WorkerResponse = WorkerProgressResponse | WorkerCompleteResponse | WorkerErrorResponse;

export interface LogoRemoverWorkerResult {
  /** Reconstructed ImageData from worker result */
  outputImageData?: ImageData;
  success: boolean;
  logosRemoved: number;
  logoPositions: string[];
  originalPayload?: string;
  decodedPayload?: string;
  payloadMatch: boolean;
  processingTimeMs: number;
  steps: ProcessingStep[];
  error?: string;
}

export function useLogoRemoverWorker() {
  const workerRef = useRef<Worker | null>(null);
  const [processing, setProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<ProcessingStep | null>(null);

  /**
   * Get or create the Web Worker
   */
  const getWorker = useCallback((): Worker => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL('../workers/logo-remover-worker.ts', import.meta.url),
        { type: 'module' }
      );
    }
    return workerRef.current;
  }, []);

  /**
   * Process an image using the Web Worker.
   * Returns a promise that resolves with the result.
   *
   * @param imageData - The input image data (from ImageLoader)
   * @param onProgress - Callback for progress updates
   * @returns Promise with the processing result
   */
  const processImage = useCallback((
    imageData: ImageData,
    onProgress?: (step: ProcessingStep) => void
  ): Promise<LogoRemoverWorkerResult> => {
    return new Promise((resolve, reject) => {
      const worker = getWorker();
      const id = Math.random().toString(36).slice(2);

      setProcessing(true);
      setCurrentStep(null);

      // Clone the ImageData buffer for transfer (zero-copy)
      const buffer = imageData.data.buffer.slice(0);

      const handleMessage = (e: MessageEvent<WorkerResponse>) => {
        const data = e.data;
        if (data.id !== id) return;

        switch (data.type) {
          case 'progress': {
            setCurrentStep(data.step);
            onProgress?.(data.step);
            break;
          }
          case 'complete': {
            worker.removeEventListener('message', handleMessage);
            setProcessing(false);
            setCurrentStep(null);

            const result = data.result;

            // Reconstruct ImageData from transferred buffer
            let outputImageData: ImageData | undefined;
            if (result.outputImageDataBuffer && result.outputWidth && result.outputHeight) {
              outputImageData = new ImageData(
                new Uint8ClampedArray(result.outputImageDataBuffer),
                result.outputWidth,
                result.outputHeight
              );
            }

            resolve({
              outputImageData,
              success: result.success,
              logosRemoved: result.logosRemoved,
              logoPositions: result.logoPositions,
              originalPayload: result.originalPayload,
              decodedPayload: result.decodedPayload,
              payloadMatch: result.payloadMatch,
              processingTimeMs: result.processingTimeMs,
              steps: result.steps,
              error: result.error,
            });
            break;
          }
          case 'error': {
            worker.removeEventListener('message', handleMessage);
            setProcessing(false);
            setCurrentStep(null);
            reject(new Error(data.error));
            break;
          }
        }
      };

      worker.addEventListener('message', handleMessage);

      // Send image data to worker (transfer the buffer for zero-copy)
      const message: WorkerProcessMessage = {
        type: 'process',
        id,
        imageDataBuffer: buffer,
        width: imageData.width,
        height: imageData.height,
      };

      worker.postMessage(message, [buffer]);
    });
  }, [getWorker]);

  /**
   * Cancel the current processing
   */
  const cancelProcessing = useCallback(() => {
    const worker = workerRef.current;
    if (worker) {
      worker.postMessage({ type: 'cancel', id: 'cancel' } satisfies WorkerCancelMessage);
    }
    setProcessing(false);
    setCurrentStep(null);
  }, []);

  /**
   * Terminate the worker (cleanup)
   */
  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setProcessing(false);
    setCurrentStep(null);
  }, []);

  return {
    processImage,
    cancelProcessing,
    terminateWorker,
    processing,
    currentStep,
  };
}
