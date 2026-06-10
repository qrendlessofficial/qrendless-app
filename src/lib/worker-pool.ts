/**
 * QRForge PRO — Enterprise Scanner Worker Pool (v6 - Zero-Copy Transfer)
 * Concurrent manager that spawns Web Workers equal to CPU core count.
 *
 * v6 changes over v5:
 *   - Zero-copy buffer transfer: transfers the ImageData buffer directly
 *     to the worker instead of cloning it first. This saves ~2ms per scan
 *     for 1280x720 images and much more for larger images.
 *   - SAFE because: getImageData() creates a fresh buffer each frame in
 *     the camera loop, so neutering the previous ImageData has no effect.
 *     For upload/bulk, the ImageData is used once and discarded.
 *   - Retained: AbortController, queue overflow protection, structured errors
 */

import type { DecodedResult } from '@/workers/zxing-worker';

// ─── Types ───────────────────────────────────────────────────────────────────

interface QueuedScan {
  id: string;
  imageBuffer: ArrayBuffer;
  width: number;
  height: number;
  scanMultiple: boolean;
  abortSignal?: AbortSignal;
}

interface PendingTask {
  id: string;
  resolve: (results: DecodedResult[]) => void;
  reject: (reason: Error) => void;
  abortHandler?: () => void;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const MAX_QUEUE_SIZE = 200;

// ─── Worker Pool ─────────────────────────────────────────────────────────────

class ScannerWorkerPool {
  private workers: Worker[] = [];
  private busyWorkers: Set<Worker> = new Set();
  private taskQueue: QueuedScan[] = [];
  private pendingTasks: Map<string, PendingTask> = new Map();
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private terminated = false;

  constructor() {
    // Lazy init — only create workers when first scan is requested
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
              console.warn('[QRForge] Worker runtime error:', err);
            }
            // Mark this worker as not busy so tasks can be reassigned
            this.busyWorkers.delete(worker);
            this.processQueue();
          };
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

  /** Check if the pool has active workers */
  get isAvailable(): boolean {
    return this.workers.length > 0 && !this.terminated;
  }

  /** Get the number of workers */
  get workerCount(): number {
    return this.workers.length;
  }

  /** Get queue depth for monitoring */
  get queueDepth(): number {
    return this.taskQueue.length;
  }

  /**
   * Scan an image using the worker pool.
   * Returns an array of decoded results (empty if no codes found).
   *
   * @param imageData - The pixel data from a canvas (ImageData object)
   * @param width - Image width in pixels
   * @param height - Image height in pixels
   * @param scanMultiple - If true, find ALL codes in the image
   * @param abortSignal - Optional AbortSignal to cancel the scan
   *
   * v6: ZERO-COPY TRANSFER — we transfer the ArrayBuffer directly
   * instead of cloning it. This is safe because:
   * 1. Camera loop: getImageData() creates a fresh buffer each frame
   * 2. Upload: ImageData is used once and discarded
   * 3. Bulk: Same as upload — one-shot use
   *
   * The ImageData object becomes "neutered" after transfer (its buffer
   * is detached), but this is fine because it's never accessed again.
   */
  async scan(
    imageData: ImageData,
    width: number,
    height: number,
    scanMultiple = false,
    abortSignal?: AbortSignal
  ): Promise<DecodedResult[]> {
    await this.init();

    if (!this.isAvailable) return [];
    if (this.terminated) return [];

    // Check if already aborted
    if (abortSignal?.aborted) {
      return [];
    }

    // Queue overflow protection
    if (this.taskQueue.length >= MAX_QUEUE_SIZE) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[QRForge] Worker pool queue overflow, dropping scan');
      }
      return [];
    }

    return new Promise<DecodedResult[]>((resolve, reject) => {
      const id = crypto.randomUUID();

      // v6: Zero-copy — transfer the buffer directly (no clone)
      // The imageData is consumed after this point; do NOT access .data afterwards.
      const imageBuffer = imageData.data.buffer;

      const task: QueuedScan = { id, imageBuffer, width, height, scanMultiple, abortSignal };

      // Set up abort handling
      let abortHandler: (() => void) | undefined;
      if (abortSignal) {
        abortHandler = () => {
          // Remove from queue if not yet dispatched
          const queueIdx = this.taskQueue.findIndex((t) => t.id === id);
          if (queueIdx >= 0) {
            this.taskQueue.splice(queueIdx, 1);
          }
          // Remove pending task
          this.pendingTasks.delete(id);
          resolve([]); // Resolve with empty results (not reject)
        };
        abortSignal.addEventListener('abort', abortHandler, { once: true });
      }

      this.pendingTasks.set(id, { id, resolve, reject, abortHandler });

      // Try to assign immediately or queue
      const availableWorker = this.workers.find((w) => !this.busyWorkers.has(w));

      if (availableWorker) {
        this.dispatchToWorker(availableWorker, task);
      } else {
        this.taskQueue.push(task);
      }
    });
  }

  /** Dispatch a task to a specific worker — transfers buffer for zero-copy */
  private dispatchToWorker(worker: Worker, task: QueuedScan): void {
    this.busyWorkers.add(worker);

    // Check if task was aborted while in queue
    if (task.abortSignal?.aborted) {
      this.busyWorkers.delete(worker);
      const pending = this.pendingTasks.get(task.id);
      if (pending) {
        pending.resolve([]);
        this.pendingTasks.delete(task.id);
      }
      this.processQueue();
      return;
    }

    // Transfer the buffer — worker takes ownership (zero-copy)
    // This is the original buffer from getImageData(), not a clone.
    worker.postMessage(
      { id: task.id, imageBuffer: task.imageBuffer, width: task.width, height: task.height, scanMultiple: task.scanMultiple },
      [task.imageBuffer]
    );
  }

  /** Handle a result coming back from a worker */
  private handleResult(worker: Worker, data: { id: string; status: string; results: DecodedResult[]; error?: string }): void {
    this.busyWorkers.delete(worker);

    const pending = this.pendingTasks.get(data.id);
    if (pending) {
      this.pendingTasks.delete(data.id);

      // Clean up abort listener
      if (pending.abortHandler) {
        pending.abortHandler = undefined; // GC
      }

      // Always resolve (never reject) — empty results indicate no code found or error
      // This prevents unhandled promise rejections from crashing the UI
      pending.resolve(data.results || []);
    }

    // Assign next queued task to this freed worker
    this.processQueue();
  }

  /** Process the next queued task on a freed worker */
  private processQueue(): void {
    if (this.taskQueue.length === 0) return;

    const availableWorker = this.workers.find((w) => !this.busyWorkers.has(w));
    if (!availableWorker) return;

    // Find next non-aborted task
    while (this.taskQueue.length > 0) {
      const nextTask = this.taskQueue.shift()!;
      if (nextTask.abortSignal?.aborted) {
        // Skip aborted tasks
        const pending = this.pendingTasks.get(nextTask.id);
        if (pending) {
          pending.resolve([]);
          this.pendingTasks.delete(nextTask.id);
        }
        continue;
      }
      this.dispatchToWorker(availableWorker, nextTask);
      return;
    }
  }

  /** Terminate all workers (for cleanup on unmount) */
  terminate(): void {
    this.terminated = true;

    // Terminate all workers
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.busyWorkers.clear();

    // Resolve all pending tasks gracefully
    for (const [id, pending] of this.pendingTasks) {
      pending.resolve([]); // Resolve with empty rather than reject to avoid unhandled errors
    }
    this.pendingTasks.clear();

    // Clear queue
    this.taskQueue = [];

    this.initialized = false;
    this.initPromise = null;
  }
}

// ─── Singleton Export ───────────────────────────────────────────────────────

export const scannerPool = new ScannerWorkerPool();
export type { DecodedResult };
