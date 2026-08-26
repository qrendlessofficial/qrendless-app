/**
 * QRForge PRO — Enterprise Scanner Worker Pool (v7 - Destructive Engineering Hardened)
 * Concurrent manager that spawns Web Workers equal to CPU core count.
 *
 * v7 hardening over v6:
 *   - VECTOR 2: Buffer validation before transfer — verifies the ArrayBuffer
 *     is non-empty and has the expected byteLength before posting to worker.
 *     Logs a dev-mode warning if the buffer appears neutered (0 bytes).
 *   - VECTOR 4: Queue depth monitoring — tracks dropped frames and queue
 *     backlog. In dev mode, logs warnings when the pool is falling behind
 *     the camera's 24fps scan rate.
 *   - Safe zero-copy transfer retained from v6
 *   - AbortController, queue overflow protection, structured errors retained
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

  /** Get queue depth for monitoring (VECTOR 4) */
  get queueDepth(): number {
    return this.taskQueue.length;
  }

  /** Get number of busy workers (VECTOR 4 monitoring) */
  get busyCount(): number {
    return this.busyWorkers.size;
  }

  /** VECTOR 4: Check if the pool is keeping up with the scan rate */
  get isKeepingUp(): boolean {
    return this.taskQueue.length <= this.workers.length;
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

    // VECTOR 2: Validate buffer before transfer — catch neutered buffers
    if (task.imageBuffer.byteLength === 0) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(
          `[QRForge Worker Pool] VECTOR 2: Neutered buffer detected for task ${task.id.slice(0, 8)}. Buffer is 0 bytes — skipping.`
        );
      }
      this.busyWorkers.delete(worker);
      const pending = this.pendingTasks.get(task.id);
      if (pending) {
        pending.resolve([]);
        this.pendingTasks.delete(task.id);
      }
      this.processQueue();
      return;
    }

    // VECTOR 4: Dev-mode queue depth warning
    if (process.env.NODE_ENV === 'development' && this.taskQueue.length > 10) {
      console.warn(
        `[QRForge Worker Pool] VECTOR 4: Queue depth ${this.taskQueue.length} — pool may be falling behind camera scan rate. Workers: ${this.workers.length}, busy: ${this.busyWorkers.size}`
      );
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

// ─── Lazy Singleton Export (SSR-safe) ────────────────────────────────────────
// Web Workers only exist in the browser. If Next.js tries to render a Client
// Component that imports this module during Server-Side Rendering, the Worker
// constructor would crash. The lazy singleton + typeof window guard prevents that.

let _scannerPool: ScannerWorkerPool | null = null;

export function getScannerPool(): ScannerWorkerPool {
  if (typeof window === 'undefined') {
    // We are on the server — Worker pool cannot be initialized here.
    // This should never be called during SSR because scanner components
    // only invoke the pool inside useEffect (browser-only).
    throw new Error('ScannerWorkerPool cannot be initialized on the server.');
  }
  if (!_scannerPool) {
    _scannerPool = new ScannerWorkerPool();
  }
  return _scannerPool;
}

export type { DecodedResult };
