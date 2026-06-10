/**
 * QRForge PRO — Scanner Worker Pool
 * Concurrent manager that spawns Web Workers equal to CPU core count.
 * Distributes scan tasks across workers for zero-UI-freeze bulk processing.
 *
 * Architecture:
 *   - Spawns (hardwareConcurrency - 2) workers, minimum 2
 *   - Tasks are queued and dispatched to the first available worker
 *   - Uses Transferable ArrayBuffers for ZERO-COPY image data transfer
 *   - Singleton pattern: import { scannerPool } from './worker-pool'
 */

import type { DecodedResult } from '@/workers/zxing-worker';

// ─── Task Queue ─────────────────────────────────────────────────────────────

interface PendingTask {
  id: string;
  resolve: (results: DecodedResult[]) => void;
}

// ─── Worker Pool ────────────────────────────────────────────────────────────

class ScannerWorkerPool {
  private workers: Worker[] = [];
  private busyWorkers: Set<Worker> = new Set();
  private taskQueue: PendingTask[] = [];
  private resolvers: Map<string, (results: DecodedResult[]) => void> = new Map();
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    // Lazy init — only create workers when first scan is requested
    // This avoids issues during SSR or before the browser is ready
  }

  /** Initialize the worker pool (called lazily on first scan) */
  private async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve) => {
      try {
        const workerCount = Math.max(2, (navigator.hardwareConcurrency || 4) - 2);

        for (let i = 0; i < workerCount; i++) {
          const worker = new Worker(
            new URL('../workers/zxing-worker.ts', import.meta.url)
          );
          worker.onmessage = (e) => this.handleResult(worker, e.data);
          worker.onerror = (err) => {
            if (process.env.NODE_ENV === 'development') {
              console.warn('[QRForge] Worker error:', err);
            }
          };
          this.workers.push(worker);
        }

        if (process.env.NODE_ENV === 'development') {
          console.log(`[QRForge] Scanner Worker Pool: ${workerCount} workers spawned`);
        }
      } catch (err) {
        // Fallback: if workers can't be created, we'll use main-thread fallback
        if (process.env.NODE_ENV === 'development') {
          console.warn('[QRForge] Worker Pool init failed, will use main-thread fallback:', err);
        }
      }

      this.initialized = true;
      resolve();
    });

    return this.initPromise;
  }

  /** Check if the pool has active workers */
  get isAvailable(): boolean {
    return this.workers.length > 0;
  }

  /** Get the number of workers */
  get workerCount(): number {
    return this.workers.length;
  }

  /**
   * Scan an image using the worker pool.
   * Returns an array of decoded results (empty if no codes found).
   *
   * @param imageData - The pixel data from a canvas
   * @param width - Image width in pixels
   * @param height - Image height in pixels
   * @param scanMultiple - If true, find ALL codes in the image
   */
  async scan(
    imageData: ImageData,
    width: number,
    height: number,
    scanMultiple = false
  ): Promise<DecodedResult[]> {
    await this.init();

    if (!this.isAvailable) {
      return [];
    }

    return new Promise<DecodedResult[]>((resolve) => {
      const id = crypto.randomUUID();
      this.resolvers.set(id, resolve);

      // Clone the buffer for transfer (original stays usable by caller)
      const bufferCopy = imageData.data.buffer.slice(0);

      const task: PendingTask = { id, resolve };
      this.taskQueue.push(task);

      // Try to assign immediately if a worker is free
      this.assignWork(id, bufferCopy, width, height, scanMultiple);
    });
  }

  /** Assign a task to the first available worker */
  private assignWork(
    id: string,
    imageBuffer: ArrayBuffer,
    width: number,
    height: number,
    scanMultiple: boolean
  ): void {
    const availableWorker = this.workers.find((w) => !this.busyWorkers.has(w));

    if (!availableWorker) {
      // All workers busy — task stays in queue, will be assigned when one frees
      return;
    }

    this.busyWorkers.add(availableWorker);

    // Transfer the buffer (zero-copy) — worker takes ownership
    availableWorker.postMessage(
      { id, imageBuffer, width, height, scanMultiple },
      [imageBuffer]
    );
  }

  /** Handle a result coming back from a worker */
  private handleResult(worker: Worker, data: { id: string; status: string; results: DecodedResult[] }): void {
    this.busyWorkers.delete(worker);

    const resolver = this.resolvers.get(data.id);
    if (resolver) {
      this.resolvers.delete(data.id);
      resolver(data.results);
    }

    // Process next task in queue
    this.processQueue(worker);
  }

  /** Process the next queued task on a freed worker */
  private processQueue(worker: Worker): void {
    if (this.taskQueue.length === 0) return;

    const task = this.taskQueue.shift()!;
    // The task's image buffer was already stored when it was queued
    // We need to restructure: store the payload with the task
    // Actually, let's redesign the queue to hold the full payload
  }

  /** Terminate all workers (for cleanup on unmount) */
  terminate(): void {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.busyWorkers.clear();
    this.taskQueue = [];
    this.resolvers.clear();
    this.initialized = false;
    this.initPromise = null;
  }
}

// ─── Refined Pool with Full Payload Queue ───────────────────────────────────

interface QueuedScan {
  id: string;
  imageBuffer: ArrayBuffer;
  width: number;
  height: number;
  scanMultiple: boolean;
}

class RefinedScannerWorkerPool {
  private workers: Worker[] = [];
  private busyWorkers: Set<Worker> = new Set();
  private taskQueue: QueuedScan[] = [];
  private resolvers: Map<string, (results: DecodedResult[]) => void> = new Map();
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    // Lazy init
  }

  private async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve) => {
      try {
        const workerCount = Math.max(2, (navigator.hardwareConcurrency || 4) - 2);

        for (let i = 0; i < workerCount; i++) {
          const worker = new Worker(
            new URL('../workers/zxing-worker.ts', import.meta.url)
          );
          worker.onmessage = (e) => this.handleResult(worker, e.data);
          this.workers.push(worker);
        }

        if (process.env.NODE_ENV === 'development') {
          console.log(`[QRForge] Scanner Worker Pool: ${workerCount} workers spawned`);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[QRForge] Worker Pool init failed:', err);
        }
      }

      this.initialized = true;
      resolve();
    });

    return this.initPromise;
  }

  get isAvailable(): boolean {
    return this.workers.length > 0;
  }

  get workerCount(): number {
    return this.workers.length;
  }

  async scan(
    imageData: ImageData,
    width: number,
    height: number,
    scanMultiple = false
  ): Promise<DecodedResult[]> {
    await this.init();

    if (!this.isAvailable) return [];

    return new Promise<DecodedResult[]>((resolve) => {
      const id = crypto.randomUUID();
      this.resolvers.set(id, resolve);

      const bufferCopy = imageData.data.buffer.slice(0);

      const task: QueuedScan = { id, imageBuffer: bufferCopy, width, height, scanMultiple };

      // Try to assign immediately or queue
      const availableWorker = this.workers.find((w) => !this.busyWorkers.has(w));

      if (availableWorker) {
        this.busyWorkers.add(availableWorker);
        availableWorker.postMessage(
          { id, imageBuffer: task.imageBuffer, width, height, scanMultiple },
          [task.imageBuffer]
        );
      } else {
        this.taskQueue.push(task);
      }
    });
  }

  private handleResult(worker: Worker, data: { id: string; results: DecodedResult[] }): void {
    this.busyWorkers.delete(worker);

    const resolver = this.resolvers.get(data.id);
    if (resolver) {
      this.resolvers.delete(data.id);
      resolver(data.results);
    }

    // Assign next queued task to this freed worker
    if (this.taskQueue.length > 0) {
      const nextTask = this.taskQueue.shift()!;
      this.busyWorkers.add(worker);
      worker.postMessage(
        {
          id: nextTask.id,
          imageBuffer: nextTask.imageBuffer,
          width: nextTask.width,
          height: nextTask.height,
          scanMultiple: nextTask.scanMultiple,
        },
        [nextTask.imageBuffer]
      );
    }
  }

  terminate(): void {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.busyWorkers.clear();
    this.taskQueue = [];
    this.resolvers.clear();
    this.initialized = false;
    this.initPromise = null;
  }
}

// ─── Singleton Export ───────────────────────────────────────────────────────

export const scannerPool = new RefinedScannerWorkerPool();
export type { DecodedResult };
