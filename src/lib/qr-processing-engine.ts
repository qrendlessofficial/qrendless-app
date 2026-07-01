/**
 * QRForge PRO — Non-Blocking Processing Engine (v9 — Infinite Scale)
 *
 * PHASE 3 HARDENING:
 * - Async chunking with yield between EVERY file (not just between chunks)
 * - OffscreenCanvas Web Worker for B&W + Quiet Zone (keeps UI at 60fps)
 * - Safari Safety Net: main-thread fallback with yield between steps
 * - Error Isolation: each file wrapped in try/catch, never kills bulk process
 * - AbortController: bulk processing can be cancelled
 * - Memory Safety: canvas elements nulled after use, ObjectURLs always revoked
 * - BlobCache integration: hqDataUrl → Blob stored outside state
 * - Tiny thumbnails: originalDataUrl = 192px JPEG (~2KB), previewDataUrl = 512px JPEG (~15KB)
 */

import jsQR from 'jsqr';
import {
  useConverterStore,
  CHUNK_SIZES,
  ENHANCEMENT_LEVEL_INFO,
  blobCache,
  THUMBNAIL_MAX_PX,
  THUMBNAIL_JPEG_QUALITY,
  PREVIEW_MAX_PX,
  PREVIEW_JPEG_QUALITY,
  MAX_ITEMS,
  type ErrorCorrection,
  type EnhancementType,
  type ItemStatus,
} from '@/lib/converter-store';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import { generateQR } from '@/lib/qr-generator';
import { forceBWContrast, injectQuietZone } from '@/lib/enhance-utils';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FileProcessResult {
  id: string;
  success: boolean;
  error?: string;
}

// ─── Utility Functions ────────────────────────────────────────────────────────

/** Yield to main thread — guarantees UI can paint & respond to clicks */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

/** Create a tiny JPEG thumbnail from an HTMLImageElement */
function createThumbnail(img: HTMLImageElement, maxPx: number, quality: number): string {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const ratio = Math.min(maxPx / w, maxPx / h, 1);
  const tw = Math.max(1, Math.round(w * ratio));
  const th = Math.max(1, Math.round(h * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (ctx) {
    ctx.drawImage(img, 0, 0, tw, th);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    // Null out canvas references for GC
    ctx.clearRect(0, 0, tw, th);
    return dataUrl;
  }
  // Fallback: return a 1x1 pixel
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
}

/** Create a preview JPEG from a full-res data URL */
function createPreviewFromDataUrl(dataUrl: string, maxPx: number, quality: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const result = createThumbnail(img, maxPx, quality);
      resolve(result);
    };
    img.onerror = () => resolve(dataUrl); // Fallback to original
    img.src = dataUrl;
  });
}

/** Downscale image for jsQR scanning */
function downscaleForScan(img: HTMLImageElement, maxDim: number): ImageData | null {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  // Null out for GC
  ctx.clearRect(0, 0, w, h);
  return imageData;
}

/** Detect content type from decoded string */
export function detectType(content: string): string {
  const trimmed = content.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'URL';
  if (/^mailto:/i.test(trimmed)) return 'Email';
  if (/^tel:/i.test(trimmed)) return 'Phone';
  if (/^WIFI:/i.test(trimmed)) return 'WiFi';
  if (/^BEGIN:VCARD/i.test(trimmed)) return 'vCard';
  if (/^smsto:/i.test(trimmed)) return 'SMS';
  if (/^geo:/i.test(trimmed)) return 'Location';
  return 'Text';
}

/** Get emoji for content type */
export function getTypeEmoji(type: string): string {
  const map: Record<string, string> = {
    URL: '🔗', Email: '✉️', Phone: '📞', WiFi: '📶',
    vCard: '👤', SMS: '💬', Location: '📍',
  };
  return map[type] || '📝';
}

/** Check if JS heap is approaching limits */
function isMemoryTight(): boolean {
  try {
    const perf = performance as typeof performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } };
    if (perf.memory) {
      return (perf.memory.usedJSHeapSize / perf.memory.jsHeapSizeLimit) > 0.8;
    }
  } catch { /* not available in all browsers */ }
  return false;
}

/** Get safe max canvas dimension based on device capabilities */
function getSafeCanvasDimension(requested: number): number {
  const maxDim = Math.min(requested, 8192);
  if (maxDim > 4096 && isMemoryTight()) return 4096;
  return maxDim;
}

// ─── Web Worker Manager ──────────────────────────────────────────────────────

const supportsOffscreenCanvas = typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined';

let _enhanceWorker: Worker | null = null;

function getEnhanceWorker(): Worker | null {
  if (!supportsOffscreenCanvas) return null;
  if (_enhanceWorker) return _enhanceWorker;
  try {
    _enhanceWorker = new Worker(
      new URL('@/workers/enhance-worker.ts', import.meta.url),
      { type: 'module' }
    );
    return _enhanceWorker;
  } catch {
    return null;
  }
}

function terminateEnhanceWorker(): void {
  if (_enhanceWorker) {
    _enhanceWorker.terminate();
    _enhanceWorker = null;
  }
}

/** Process a single image through the Web Worker (B&W forcing + Quiet Zone) */
async function processImageThroughWorker(
  dataUrl: string,
  id: string,
  enableBW: boolean,
  enableQuietZone: boolean
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean }> {
  const worker = getEnhanceWorker();
  if (worker && typeof createImageBitmap === 'function') {
    try {
      const img = new Image();
      const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = dataUrl;
      });

      const bitmap = await createImageBitmap(loaded);
      const quietZonePadding = enableQuietZone ? Math.max(4, Math.round(bitmap.width * 0.04)) : 0;

      const result = await new Promise<{ blob: Blob; width: number; height: number; quietZoneAdded: boolean }>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Worker timeout')), 30000);

        const handler = (e: MessageEvent) => {
          const msg = e.data;
          if (msg.type === 'result' && msg.id === id) {
            clearTimeout(timeout);
            worker.removeEventListener('message', handler);
            resolve({ blob: msg.blob, width: msg.width, height: msg.height, quietZoneAdded: msg.quietZoneAdded });
          } else if (msg.type === 'error' && msg.id === id) {
            clearTimeout(timeout);
            worker.removeEventListener('message', handler);
            reject(new Error(msg.message));
          }
        };

        worker.addEventListener('message', handler);
        worker.postMessage({
          imageBitmap: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          forceBW: enableBW,
          quietZone: enableQuietZone,
          quietZonePadding,
          id,
        });
      });

      // Convert blob back to data URL
      const url = URL.createObjectURL(result.blob);
      const finalImg = new Image();
      await new Promise<void>((resolve, reject) => {
        finalImg.onload = () => resolve();
        finalImg.onerror = () => reject(new Error('Failed to load processed image'));
        finalImg.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = result.width;
      canvas.height = result.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) ctx.drawImage(finalImg, 0, 0);
      URL.revokeObjectURL(url);

      const processedDataUrl = canvas.toDataURL('image/png');
      // Null out for GC
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return { dataUrl: processedDataUrl, width: result.width, height: result.height, quietZoneAdded: result.quietZoneAdded };
    } catch {
      // Worker failed — fall back to main thread
    }
  }

  // Main-thread fallback (Safari Safety Net)
  return await processImageMainThread(dataUrl, enableBW, enableQuietZone);
}

/** Main-thread fallback for B&W forcing + Quiet Zone */
async function processImageMainThread(
  dataUrl: string,
  enableBW: boolean,
  enableQuietZone: boolean
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean }> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Main-thread fallback: Failed to load image'));
    img.src = dataUrl;
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { dataUrl, width: w, height: h, quietZoneAdded: false };

  ctx.drawImage(img, 0, 0, w, h);

  if (enableBW) {
    const imageData = ctx.getImageData(0, 0, w, h);
    forceBWContrast(imageData);
    ctx.putImageData(imageData, 0, 0);
  }

  let quietZoneAdded = false;
  let finalWidth = w;
  let finalHeight = h;
  let finalCanvas = canvas;

  if (enableQuietZone) {
    const padding = Math.max(4, Math.round(w * 0.04));
    const qzResult = injectQuietZone(canvas, padding);
    finalCanvas = qzResult.canvas as HTMLCanvasElement;
    finalWidth = qzResult.width;
    finalHeight = qzResult.height;
    quietZoneAdded = true;
  }

  const processedDataUrl = finalCanvas.toDataURL('image/png');
  // Null out for GC
  if (finalCanvas !== canvas) {
    const fCtx = finalCanvas.getContext('2d');
    fCtx?.clearRect(0, 0, finalCanvas.width, finalCanvas.height);
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  return { dataUrl: processedDataUrl, width: finalWidth, height: finalHeight, quietZoneAdded };
}

// ─── Single Item Processing ──────────────────────────────────────────────────

/** Convert a decoded QR item to high-quality output */
async function convertItemToHQ(id: string, content: string): Promise<void> {
  const store = useConverterStore.getState();
  store.updateItem(id, { status: 'converting' });

  try {
    const size = store.downloadSize;
    const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    let effectiveECC = store.errorCorrection;
    if (store.enhancementType === 'repair') effectiveECC = 'H';
    let effectiveSize = getSafeCanvasDimension(Math.min(8192, Math.round(size * enhMultiplier)));
    if (store.enhancementType === 'sharpen') effectiveSize = Math.max(effectiveSize, 2048);

    const result = await generateQR(content, {
      errorCorrectionLevel: effectiveECC,
      width: effectiveSize,
      margin: store.margin,
      color: { dark: store.foregroundColor, light: store.backgroundColor },
    });

    if (!result.success) {
      store.updateItem(id, { status: 'error', error: result.error ?? 'QR generation failed.' });
      return;
    }

    // B&W Contrast Forcing + Quiet Zone
    let finalDataUrl = result.dataUrl ?? null;
    let quietZoneAdded = false;

    const shouldForceBW = store.enhancementType === 'sharpen' || store.enhancementType === 'all'
      || (store.foregroundColor === '#000000' && store.backgroundColor === '#ffffff');
    const shouldInjectQuietZone = ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    if ((shouldForceBW || shouldInjectQuietZone) && finalDataUrl) {
      try {
        const workerId = `enhance-${id}`;
        const processed = await processImageThroughWorker(finalDataUrl, workerId, shouldForceBW, shouldInjectQuietZone);
        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
        }
      } catch {
        // Fall back to raw QR output — still valid, just no B&W/QZ
      }
    }

    // Store HQ output in BlobCache (NOT in Zustand state)
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      // Free the full-res data URL string — it's now in BlobCache
      finalDataUrl = null;
    }

    // Create lightweight preview
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqData = await blobCache.getDataUrl(hqBlobKey);
      if (hqData) {
        previewDataUrl = await createPreviewFromDataUrl(hqData, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
      }
    }

    store.updateItem(id, {
      previewDataUrl,
      hqBlobKey,
      hqSvgString: result.svgString ?? null,
      moduleCount: result.moduleCount ?? 0,
      status: 'done',
      error: null,
      quietZoneAdded,
      completedAt: Date.now(),
    });

    store.addEnhanceHistory({
      fileName: store.items.find(i => i.id === id)?.fileName ?? 'unknown',
      date: new Date().toISOString(),
      originalSize: `${store.items.find(i => i.id === id)?.originalWidth ?? 0}×${store.items.find(i => i.id === id)?.originalHeight ?? 0}`,
      enhancedSize: `${effectiveSize}px`,
      format: store.outputFormat,
    });

    // Increment convert count
    useConverterStore.setState((s) => ({ convertCount: s.convertCount + 1 }));
  } catch (err) {
    store.updateItem(id, {
      status: 'error',
      error: err instanceof Error ? err.message : 'Conversion failed.',
    });
  }
}

// ─── Bulk Processing Engine (AbortController + Per-File Yield) ──────────────

let _abortController: AbortController | null = null;

/** Cancel any in-progress bulk processing */
export function cancelBulkProcessing(): void {
  if (_abortController) {
    _abortController.abort();
    _abortController = null;
    useConverterStore.getState().setBulkState({ isBulkProcessing: false });
    toast.info('Bulk processing cancelled');
  }
}

/** Check if bulk processing is currently active */
export function isBulkProcessingActive(): boolean {
  return useConverterStore.getState().isBulkProcessing;
}

/**
 * Process files for QR enhancement — NON-BLOCKING, CANCELLABLE, MEMORY-SAFE
 *
 * Key improvements over v8:
 * 1. Yield between EVERY file (not just between chunks)
 * 2. AbortController for cancellation
 * 3. Each file in try/catch — single failure never kills the batch
 * 4. Tiny thumbnails in state (192px JPEG ~2KB vs old 384px JPEG ~50KB)
 * 5. hqDataUrl stored in BlobCache (outside state) — only materialized for download
 * 6. Automatic memory downshift when heap > 80%
 */
export async function processFilesForConversion(files: File[]): Promise<void> {
  const store = useConverterStore.getState();

  // Validate files
  const validFiles = files.filter((f) => {
    if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
      toast.error(`Unsupported: ${f.name}`);
      return false;
    }
    if (f.size > MAX_FILE_SIZE) {
      toast.error(`Too large: ${f.name} (max 50MB)`);
      return false;
    }
    return true;
  });

  if (validFiles.length === 0) return;

  // Check if already processing
  if (store.isBulkProcessing) {
    toast.warning('Already processing — please wait for current batch to finish');
    return;
  }

  // Set up AbortController
  _abortController = new AbortController();
  const signal = _abortController.signal;

  // Memory safety — downshift chunk size if tight
  let effectiveChunkSize = store.deviceSpeed === 'fast' ? CHUNK_SIZES.fast
    : store.deviceSpeed === 'slow' ? CHUNK_SIZES.slow
    : CHUNK_SIZES.average;
  if (isMemoryTight() && effectiveChunkSize > 1) {
    effectiveChunkSize = 1;
    if (validFiles.length > 1) {
      toast.warning('Low memory detected — processing one at a time', { duration: 4000 });
    }
  }

  const totalFiles = validFiles.length;
  const isBulk = totalFiles > 1;

  if (isBulk) {
    store.setBulkState({
      isBulkProcessing: true,
      bulkProgress: 0,
      bulkCurrentFile: 0,
      bulkTotalFiles: totalFiles,
      currentChunk: 0,
      totalChunks: Math.ceil(totalFiles / effectiveChunkSize),
    });
  }

  let processedCount = 0;

  try {
    // Process each file with yield between EVERY file
    for (let i = 0; i < totalFiles; i++) {
      // ── Cancellation check ──
      if (signal.aborted) break;

      const file = validFiles[i];
      let objectUrl: string | null = null;

      try {
        objectUrl = URL.createObjectURL(file);
        const img = new Image();

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load image.'));
          img.src = objectUrl;
        });

        // ── Yield BEFORE heavy work ──
        await yieldToMainThread();

        // ── Create tiny thumbnail for state ──
        const originalDataUrl = createThumbnail(img, THUMBNAIL_MAX_PX, THUMBNAIL_JPEG_QUALITY);

        // Add item to store
        const id = store.addItem({
          fileName: file.name,
          fileSize: file.size,
          originalDataUrl,
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          decodedContent: null,
          decodedType: 'text',
          moduleCount: 0,
        });

        // ── Yield before jsQR scan ──
        await yieldToMainThread();

        // ── Decode QR ──
        const scanData = downscaleForScan(img, MAX_IMAGE_DIMENSION);
        let decodedContent: string | null = null;

        if (scanData) {
          const code = jsQR(scanData.data, scanData.width, scanData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (code?.data) {
            decodedContent = code.data;
          }
        }

        // ── Server-side fallback if jsQR fails ──
        if (!decodedContent) {
          try {
            const scanCanvas = document.createElement('canvas');
            const scanSize = Math.min(img.naturalWidth, img.naturalHeight, 2000);
            scanCanvas.width = scanSize;
            scanCanvas.height = scanSize;
            const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
            if (scanCtx) {
              scanCtx.drawImage(img, 0, 0, scanSize, scanSize);
              const base64 = scanCanvas.toDataURL('image/png').split(',')[1];
              scanCtx.clearRect(0, 0, scanSize, scanSize);

              const controller = new AbortController();
              const fetchTimeout = setTimeout(() => controller.abort(), 15000);

              const response = await fetch('/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: base64 }),
                signal: controller.signal,
              });
              clearTimeout(fetchTimeout);

              const result = await response.json();
              if (result.success && typeof result.data?.content === 'string') {
                decodedContent = result.data.content;
              }
            }
          } catch {
            // Server fallback failed — will be caught as "no QR found"
          }
        }

        // ── Yield before enhancement ──
        await yieldToMainThread();

        if (!decodedContent) {
          store.updateItem(id, { status: 'error', error: 'No QR code found in this image.' });
        } else {
          store.updateItem(id, {
            decodedContent,
            decodedType: detectType(decodedContent),
          });
          await convertItemToHQ(id, decodedContent);
        }
      } catch (err) {
        // ── Error Isolation: single failure never kills bulk process ──
        const itemId = store.items[store.items.length - 1]?.id;
        if (itemId) {
          store.updateItem(itemId, {
            status: 'error',
            error: err instanceof Error ? err.message : 'Processing failed.',
          });
        }
      } finally {
        // ── Aggressive RAM Cleanup ──
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        processedCount++;

        if (isBulk && !signal.aborted) {
          store.setBulkState({
            bulkCurrentFile: processedCount,
            bulkProgress: Math.round((processedCount / totalFiles) * 100),
            currentChunk: Math.ceil(processedCount / effectiveChunkSize),
          });
        }
      }

      // ── Yield between EVERY file ──
      await yieldToMainThread();
    }
  } finally {
    // Cleanup
    terminateEnhanceWorker();
    _abortController = null;

    if (isBulk) {
      const finalStore = useConverterStore.getState();
      finalStore.setBulkState({
        isBulkProcessing: false,
        bulkProgress: signal.aborted ? finalStore.bulkProgress : 100,
        bulkCurrentFile: signal.aborted ? finalStore.bulkCurrentFile : totalFiles,
      });
      if (!signal.aborted) {
        toast.success(`Enhanced ${processedCount} QR codes`);
      }
    }
  }
}

// ─── Live Regeneration Engine ─────────────────────────────────────────────────

/** Generation counter to cancel stale regeneration work */
let _regenerationGeneration = 0;

/**
 * Regenerate a specific item's HQ output when settings change.
 * Uses generation counter to cancel stale work.
 * Returns the new generation number.
 */
export async function regenerateItem(id: string, generation: number): Promise<number> {
  const gen = ++_regenerationGeneration;
  if (gen !== generation + 1) return gen; // Stale call

  const store = useConverterStore.getState();
  const item = store.items.find(i => i.id === id);
  if (!item || !item.decodedContent || item.status !== 'done') return gen;

  // Debounce is handled by the caller (useEffect with setTimeout)

  try {
    const sSize = store.downloadSize;
    const sEnhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    let sEffectiveECC = store.errorCorrection;
    if (store.enhancementType === 'repair') sEffectiveECC = 'H';
    let sEffectiveSize = getSafeCanvasDimension(Math.min(8192, Math.round(sSize * sEnhMultiplier)));
    if (store.enhancementType === 'sharpen') sEffectiveSize = Math.max(sEffectiveSize, 2048);

    const result = await generateQR(item.decodedContent, {
      errorCorrectionLevel: sEffectiveECC,
      width: sEffectiveSize,
      margin: store.margin,
      color: { dark: store.foregroundColor, light: store.backgroundColor },
    });

    // Stale check after async generateQR
    if (gen !== _regenerationGeneration) return gen;
    if (!result.success) return gen;

    // Apply B&W + Quiet Zone
    let finalDataUrl = result.dataUrl ?? null;
    let quietZoneAdded = false;

    const shouldForceBW = store.enhancementType === 'sharpen' || store.enhancementType === 'all'
      || (store.foregroundColor === '#000000' && store.backgroundColor === '#ffffff');
    const shouldInjectQuietZone = ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    if ((shouldForceBW || shouldInjectQuietZone) && finalDataUrl) {
      try {
        const workerId = `regen-${id}-${gen}`;
        const processed = await processImageThroughWorker(finalDataUrl, workerId, shouldForceBW, shouldInjectQuietZone);
        if (gen !== _regenerationGeneration) return gen;
        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
        }
      } catch {
        // Fall back to raw QR output
      }
    }

    if (gen !== _regenerationGeneration) return gen;

    // Store in BlobCache
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      finalDataUrl = null; // Free the string
    }

    // Create lightweight preview
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqData = await blobCache.getDataUrl(hqBlobKey);
      if (hqData) {
        previewDataUrl = await createPreviewFromDataUrl(hqData, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
      }
    }

    if (gen !== _regenerationGeneration) return gen;

    // Clean up old blob cache entry
    if (item.hqBlobKey) blobCache.delete(item.hqBlobKey);

    store.updateItem(id, {
      previewDataUrl,
      hqBlobKey,
      hqSvgString: result.svgString ?? null,
      quietZoneAdded,
    });
  } catch {
    // Non-critical — existing preview remains
  }

  return gen;
}

/** Get current regeneration generation counter */
export function getRegenerationGeneration(): number {
  return _regenerationGeneration;
}

/** Increment and return new generation counter (for cancelling stale work) */
export function nextRegenerationGeneration(): number {
  return ++_regenerationGeneration;
}

// ─── Stress Test Generator ────────────────────────────────────────────────────

/**
 * Generate dummy File objects for stress testing.
 * Creates N QR-like images (black square with white border on a canvas).
 */
export function generateStressTestFiles(count: number): File[] {
  const files: File[] = [];
  for (let i = 0; i < count; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 500;
    const ctx = canvas.getContext('2d')!;
    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 500, 500);
    // Black QR-like pattern (21x21 modules)
    const moduleSize = Math.floor(500 / 25);
    const offset = Math.floor((500 - moduleSize * 21) / 2);
    ctx.fillStyle = '#000000';
    // Finder patterns (top-left, top-right, bottom-left)
    for (const [ox, oy] of [[0, 0], [18, 0], [0, 18]]) {
      const x = offset + (ox * moduleSize);
      const y = offset + (oy * moduleSize);
      ctx.fillRect(x, y, moduleSize * 7, moduleSize * 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + moduleSize, y + moduleSize, moduleSize * 5, moduleSize * 5);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + moduleSize * 2, y + moduleSize * 2, moduleSize * 3, moduleSize * 3);
    }
    // Random data modules
    for (let row = 0; row < 21; row++) {
      for (let col = 0; col < 21; col++) {
        // Skip finder pattern areas
        if ((row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7)) continue;
        if (Math.random() > 0.5) {
          ctx.fillRect(offset + col * moduleSize, offset + row * moduleSize, moduleSize, moduleSize);
        }
      }
    }

    // Convert to blob
    const dataUrl = canvas.toDataURL('image/png');
    const byteString = atob(dataUrl.split(',')[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let j = 0; j < byteString.length; j++) {
      ia[j] = byteString.charCodeAt(j);
    }
    const blob = new Blob([ab], { type: 'image/png' });
    files.push(new File([blob], `stress-test-qr-${i + 1}.png`, { type: 'image/png' }));

    // Null out for GC
    ctx.clearRect(0, 0, 500, 500);
  }
  return files;
}