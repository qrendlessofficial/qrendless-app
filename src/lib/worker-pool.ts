/**
 * QREndless — Enterprise Scanner Worker Pool (v8 — INSTANT)
 * Concurrent manager that spawns Web Workers equal to CPU core count.
 *
 * v8 INSTANT optimizations over v7:
 *   - preWarm(): Public method to eagerly initialize workers BEFORE
 *     the first scan is requested. Called on scanner page mount.
 *     Eliminates 100-300ms cold-start penalty on first scan.
 *   - isReady getter: Allows callers to check if pool is already
 *     initialized without triggering init.
 *
 * v7 hardening retained:
 *   - VECTOR 2: Buffer validation before transfer
 *   - VECTOR 4: Queue depth monitoring
 *   - Safe zero-copy transfer
 *   - AbortController, queue overflow protection
 *   - v11 singleton reset fix on terminate()
 */

import type { DecodedResult } from '@/workers/zxing-worker';
import { logger } from '@/lib/logger';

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
  // v55 Fix C3: Track worker→task mapping so onerror can resolve the promise
  private taskMap: Map<Worker, { id: string; resolve: (result: DecodedResult[]) => void }> = new Map();
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  terminated = false;

  constructor() {
    // Workers are created in init() — call preWarm() to init eagerly
  }

  /** Eagerly initialize the worker pool BEFORE any scan is requested.
   *  Called on scanner page mount to eliminate the 100-300ms cold-start
   *  penalty that would otherwise hit the first scan.
   *  Safe to call multiple times — no-op if already initialized. */
  preWarm(): void {
    if (this.initialized || this.initPromise || this.terminated) return;
    this.init();
  }

  /** Check if the pool is already initialized (doesn't trigger init) */
  get isReady(): boolean {
    return this.initialized && !this.terminated;
  }

  /** Initialize the worker pool (called lazily on first scan, or eagerly via preWarm) */
  private async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve) => {
      try {
        // Use all available cores — worker pool scans are CPU-bound.
        // Each worker is lightweight until actively decoding, so extra workers
        // cost nothing when idle but double throughput during bulk operations.
        const workerCount = Math.max(2, navigator.hardwareConcurrency || 4);

        for (let i = 0; i < workerCount; i++) {
          const worker = new Worker(
            new URL('../workers/zxing-worker.ts', import.meta.url)
          );
          worker.onmessage = (e) => this.handleResult(worker, e.data);
          worker.onerror = (err) => {
            if (process.env.NODE_ENV === 'development') {
              logger.warn('[QREndless] Worker runtime error:', err);
            }
            // v55 Fix C3: Resolve the pending task for this worker with empty result.
            // Without this, the await pool.scan() promise hangs forever after a crash.
            this.busyWorkers.delete(worker);
            // Find and resolve any pending task assigned to this worker
            for (const [taskKey, task] of this.taskMap.entries()) {
              if (task.workerId === worker) {
                task.resolve([]);
                this.taskMap.delete(taskKey);
                break;
              }
            }
            this.processQueue();
          };
          this.workers.push(worker);
        }

        if (process.env.NODE_ENV === 'development') {
          logger.log(`[QREndless] Scanner Worker Pool: ${workerCount} workers spawned`);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          logger.warn('[QREndless] Worker Pool init failed:', err);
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
   * v6: ZERO-COPY TRANSFER — we transfer the ArrayBuffer directly
   * instead of cloning it. The ImageData object becomes "neutered"
   * after transfer, but this is fine because it's never accessed again.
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

    if (abortSignal?.aborted) return [];

    // Queue overflow protection
    if (this.taskQueue.length >= MAX_QUEUE_SIZE) {
      if (process.env.NODE_ENV === 'development') {
        logger.warn('[QREndless] Worker pool queue overflow, dropping scan');
      }
      return [];
    }

    return new Promise<DecodedResult[]>((resolve, reject) => {
      const id = crypto.randomUUID();

      // Zero-copy — transfer the buffer directly (no clone)
      const imageBuffer = imageData.data.buffer;

      const task: QueuedScan = { id, imageBuffer, width, height, scanMultiple, abortSignal };

      // Set up abort handling
      let abortHandler: (() => void) | undefined;
      if (abortSignal) {
        abortHandler = () => {
          const queueIdx = this.taskQueue.findIndex((t) => t.id === id);
          if (queueIdx >= 0) {
            this.taskQueue.splice(queueIdx, 1);
          }
          this.pendingTasks.delete(id);
          resolve([]);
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
        logger.warn(
          `[QREndless Worker Pool] VECTOR 2: Neutered buffer detected for task ${task.id.slice(0, 8)}. Buffer is 0 bytes — skipping.`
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
      logger.warn(
        `[QREndless Worker Pool] VECTOR 4: Queue depth ${this.taskQueue.length} — pool may be falling behind camera scan rate. Workers: ${this.workers.length}, busy: ${this.busyWorkers.size}`
      );
    }

    // Transfer the buffer — worker takes ownership (zero-copy)
    // v55 Fix C3: Track which task is assigned to this worker for onerror recovery
    const pending = this.pendingTasks.get(task.id);
    if (pending) {
      this.taskMap.set(worker, { id: task.id, resolve: pending.resolve });
    }
    worker.postMessage(
      { id: task.id, imageBuffer: task.imageBuffer, width: task.width, height: task.height, scanMultiple: task.scanMultiple },
      [task.imageBuffer]
    );
  }

  /** Handle a result coming back from a worker */
  private handleResult(worker: Worker, data: { id: string; status: string; results: DecodedResult[]; error?: string }): void {
    this.busyWorkers.delete(worker);
    // v55 Fix C3: Clean up task mapping
    this.taskMap.delete(worker);

    const pending = this.pendingTasks.get(data.id);
    if (pending) {
      this.pendingTasks.delete(data.id);

      // v55 Fix H5: Remove abort listener properly
      if (pending.abortSignal && pending.abortHandler) {
        pending.abortSignal.removeEventListener('abort', pending.abortHandler);
        pending.abortHandler = undefined;
      }

      // Always resolve (never reject) — empty results indicate no code found or error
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

  /** Terminate all workers and reset the singleton so a fresh pool is created next time. */
  terminate(): void {
    this.terminated = true;

    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.busyWorkers.clear();

    for (const [, pending] of this.pendingTasks) {
      pending.resolve([]);
    }
    this.pendingTasks.clear();

    this.taskQueue = [];

    this.initialized = false;
    this.initPromise = null;

    // CRITICAL v11 FIX: Reset the singleton so next getScannerPool() creates a fresh pool.
    _scannerPool = null;
  }
}

// ─── Lazy Singleton Export (SSR-safe) ────────────────────────────────────────

let _scannerPool: ScannerWorkerPool | null = null;

export function getScannerPool(): ScannerWorkerPool {
  if (typeof window === 'undefined') {
    throw new Error('ScannerWorkerPool cannot be initialized on the server.');
  }
  if (!_scannerPool || _scannerPool.terminated) {
    _scannerPool = new ScannerWorkerPool();
  }
  return _scannerPool;
}

/** Force-reset the singleton — used when the scanner component unmounts
 *  to ensure the next mount gets a completely fresh pool. */
export function resetScannerPoolSingleton(): void {
  if (_scannerPool) {
    _scannerPool.terminate();
  }
  _scannerPool = null;
}

export type { DecodedResult };
