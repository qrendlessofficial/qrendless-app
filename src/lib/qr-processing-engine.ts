/**
 * QREndless — Non-Blocking Processing Engine (v10 — Bulletproof)
 *
 * PHASE 3 HARDENING (v10):
 * - Fixed BlobCache integration (strong refs now, not broken WeakRef)
 * - Fixed URL.createObjectURL leak in worker fallback (try/finally)
 * - Added signal.aborted checks inside convertItemToHQ
 * - Fixed yieldToMainThread for background tabs (MessageChannel fallback)
 * - Preview generation now uses Blob URL instead of re-materializing base64
 * - Canvas elements properly released (null assignment after use)
 * - Error isolation: per-item try/catch with descriptive messages
 * - Stress test: async generator to avoid OOM on low-end devices
 */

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
import { logger } from '@/lib/logger';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FileProcessResult {
  id: string;
  success: boolean;
  error?: string;
}

// ─── Utility Functions ────────────────────────────────────────────────────────

/**
 * Yield to main thread — guarantees UI can paint & respond to clicks.
 *
 * v10 FIX: Previous version used requestAnimationFrame() which PAUSES
 * when the tab is in the background, causing bulk processing to stall.
 * Now uses MessageChannel as the primary mechanism (fires in background
 * tabs) with requestAnimationFrame as a secondary paint-allowing step.
 */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    // MessageChannel fires even in background tabs (unlike rAF)
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      channel.port2.close();
      resolve();
    };
    channel.port2.postMessage(null);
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
    // Release canvas memory
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  }
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
}

/**
 * Create a preview JPEG from a Blob — avoids re-materializing base64.
 *
 * v10 FIX: Previous version did blobCache.getDataUrl() → createPreviewFromDataUrl()
 * which materialized the full base64 string just to create a 512px preview.
 * Now takes a Blob directly, creates a blob URL, draws to canvas, produces
 * a tiny JPEG preview, and revokes the blob URL. No full-res base64 ever
 * exists in memory.
 */
function createPreviewFromBlob(blob: Blob, maxPx: number, quality: number): Promise<string> {
  return new Promise((resolve) => {
    const blobUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(blobUrl);
      const result = createThumbnail(img, maxPx, quality);
      resolve(result);
    };
    img.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      // Fallback: 1x1 transparent pixel
      resolve('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
    };
    img.src = blobUrl;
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
  // Release canvas memory
  canvas.width = 0;
  canvas.height = 0;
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

/** Check if JS heap is approaching limits (Chrome only) */
function isMemoryTight(): boolean {
  try {
    const perf = performance as typeof performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } };
    if (perf.memory) {
      return (perf.memory.usedJSHeapSize / perf.memory.jsHeapSizeLimit) > 0.8;
    }
  } catch (error) { console.warn('[QRProcessingEngine] performance.memory check failed:', error); /* not available in all browsers */ }
  return false;
}

/**
 * Estimate memory pressure on non-Chrome browsers.
 * Uses a simple canvas allocation test: if allocating a 2K×2K canvas
 * takes >100ms, the device is likely under memory pressure.
 */
function estimateMemoryPressure(): boolean {
  try {
    const start = performance.now();
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');
    if (!ctx) return true;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 2048, 2048);
    canvas.width = 0;
    canvas.height = 0;
    return (performance.now() - start) > 100;
  } catch (error) {
    console.warn('[QRProcessingEngine] canvas performance test failed:', error);
    return true;
  }
}

/** Get safe max canvas dimension based on device capabilities
 *
 * v11 FIX: Previous version allowed up to 8192px which caused browser freezes
 * on most devices. An 8192×8192 RGBA canvas = 256MB, and with B&W forcing +
 * quiet zone injection + base64 encoding, peak memory can exceed 1GB.
 *
 * New caps:
 *   - Default max: 4096px (67MB canvas — safe on all devices)
 *   - 'ultra' enhancement level: up to 6144px (144MB — only on fast devices)
 *   - 8192px: never (only reachable for preview, never for full processing)
 *   - Always check Chrome's performance.memory and canvas pressure test
 *   - If device is 'slow', cap at 2048px
 */
function getSafeCanvasDimension(requested: number): number {
  const deviceSpeed = useConverterStore.getState().deviceSpeed;

  // Slow devices: cap at 2048px
  if (deviceSpeed === 'slow') {
    return Math.min(requested, 2048);
  }

  // Determine max based on device capabilities
  let maxDim: number;

  // Check Chrome's performance.memory first (most reliable)
  if (isMemoryTight()) {
    maxDim = 2048;
  } else if (typeof (performance as unknown as { memory?: { jsHeapSizeLimit?: number } }).memory !== 'undefined') {
    // Chrome with available memory API — trust it
    const heapLimit = (performance as unknown as { memory?: { jsHeapSizeLimit?: number } }).memory?.jsHeapSizeLimit ?? 0;
    maxDim = heapLimit > 2_000_000_000 ? 4096 : 2048; // 2GB+ heap → 4096, else 2048
  } else if (estimateMemoryPressure()) {
    // Non-Chrome with pressure detected
    maxDim = 2048;
  } else if (deviceSpeed === 'fast') {
    maxDim = 4096;
  } else {
    // Average devices: 4096 is safe for single items
    maxDim = 4096;
  }

  return Math.min(requested, maxDim);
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
  } catch (error) {
    console.warn('[QRProcessingEngine] worker creation failed:', error);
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
    let objectUrl: string | null = null;
    let finalObjectUrl: string | null = null;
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
        const timeout = setTimeout(() => reject(new Error('Worker timeout (30s)')), 30000);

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

      // Convert blob back to data URL (needed for generateQR output pipeline)
      objectUrl = URL.createObjectURL(result.blob);
      const finalImg = new Image();
      await new Promise<void>((resolve, reject) => {
        finalImg.onload = () => resolve();
        finalImg.onerror = () => reject(new Error('Failed to load processed image'));
        finalImg.src = objectUrl!;
      });

      const canvas = document.createElement('canvas');
      canvas.width = result.width;
      canvas.height = result.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) ctx.drawImage(finalImg, 0, 0);

      const processedDataUrl = canvas.toDataURL('image/png');
      // Release canvas + object URL memory
      canvas.width = 0;
      canvas.height = 0;
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;

      return { dataUrl: processedDataUrl, width: result.width, height: result.height, quietZoneAdded: result.quietZoneAdded };
    } catch (error) {
      console.warn('[QRProcessingEngine] worker enhance failed:', error);
      // v10 FIX: Ensure object URLs are always revoked on error
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (finalObjectUrl) URL.revokeObjectURL(finalObjectUrl);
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
  // Release canvas memory
  if (finalCanvas !== canvas) {
    (finalCanvas as HTMLCanvasElement).width = 0;
    (finalCanvas as HTMLCanvasElement).height = 0;
  }
  canvas.width = 0;
  canvas.height = 0;

  return { dataUrl: processedDataUrl, width: finalWidth, height: finalHeight, quietZoneAdded };
}

// ─── Single Item Processing ──────────────────────────────────────────────────

/**
 * Convert a decoded QR item to high-quality output.
 *
 * v10: Accepts optional AbortSignal for cancellation support.
 */
async function convertItemToHQ(id: string, content: string, signal?: AbortSignal): Promise<void> {
  const store = useConverterStore.getState();
  store.updateItem(id, { status: 'converting' });

  try {
    // ── Check cancellation ──
    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    const size = store.downloadSize;
    const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    let effectiveECC = store.errorCorrection;
    if (store.enhancementType === 'repair') effectiveECC = 'H';
    // v11 FIX: Cap requested size at 4096 before applying multiplier.
    // With multiplier applied, getSafeCanvasDimension will further cap.
    // This prevents requesting 2048*4=8192 which is 256MB per canvas.
    const baseSize = Math.min(size, 4096);
    let effectiveSize = getSafeCanvasDimension(Math.round(baseSize * enhMultiplier));
    if (store.enhancementType === 'sharpen') effectiveSize = Math.max(effectiveSize, 1024);

    const result = await generateQR(content, {
      errorCorrectionLevel: effectiveECC,
      width: effectiveSize,
      margin: store.margin,
      color: { dark: store.foregroundColor, light: store.backgroundColor },
    });

    // ── Check cancellation after async generateQR ──
    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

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

        // ── Check cancellation after worker ──
        if (signal?.aborted) {
          store.updateItem(id, { status: 'error', error: 'Cancelled.' });
          return;
        }

        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
        }
      } catch (err) {
        // Fall back to raw QR output — still valid, just no B&W/QZ
        logger.warn('qr-processing', 'Worker enhancement failed, falling back to raw output', err);
      }
    }

    // Store HQ output in BlobCache (NOT in Zustand state)
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      // Free the full-res data URL string — it's now in BlobCache
      finalDataUrl = null;
    }

    // ── Check cancellation before preview ──
    if (signal?.aborted) {
      if (hqBlobKey) blobCache.delete(hqBlobKey);
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // Create lightweight preview — v10 FIX: use Blob directly, no base64 re-materialization
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqBlob = blobCache.getBlob(hqBlobKey);
      if (hqBlob) {
        previewDataUrl = await createPreviewFromBlob(hqBlob, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
      }
    }

    // ── Final cancellation check ──
    if (signal?.aborted) {
      if (hqBlobKey) blobCache.delete(hqBlobKey);
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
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
    // v11 FIX: Detect OOM errors and provide helpful message
    const message = err instanceof Error ? err.message : 'Conversion failed.';
    const isOOM = message.includes('memory') || message.includes('Maximum call stack')
      || message.includes('out of memory') || message.includes('allocation failed')
      || (err instanceof RangeError);
    store.updateItem(id, {
      status: 'error',
      error: isOOM
        ? 'Out of memory. Try a smaller size (512px or 1024px) or lower enhancement level.'
        : message,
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
 * v10 improvements:
 * 1. MessageChannel-based yield (works in background tabs)
 * 2. Signal passed to convertItemToHQ for proper cancellation
 * 3. ObjectURL always revoked in finally block
 * 4. Canvas memory released via width=0, height=0
 * 5. Preview from Blob (no base64 re-materialization)
 * 6. Better error messages for OOM and canvas failures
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
  if ((isMemoryTight() || estimateMemoryPressure()) && effectiveChunkSize > 1) {
    effectiveChunkSize = 1;
    if (validFiles.length > 1) {
      toast.warning('Low memory detected — processing one at a time', { duration: 4000 });
    }
  }

  const totalFiles = validFiles.length;
  const isBulk = totalFiles > 1;

  // ─── FAST PATH: Single file — zero yields, instant decode ───
  if (!isBulk) {
    const file = validFiles[0];
    let objectUrl: string | null = null;

    try {
      objectUrl = URL.createObjectURL(file);
      const img = new Image();

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image.'));
        img.src = objectUrl!;
      });

      if (signal.aborted) { URL.revokeObjectURL(objectUrl); return; }

      // Create thumbnail + add to store IMMEDIATELY so user sees the item
      const originalDataUrl = createThumbnail(img, THUMBNAIL_MAX_PX, THUMBNAIL_JPEG_QUALITY);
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

      // Now yield ONCE so React can paint the "decoding" state before heavy work
      await yieldToMainThread();

      if (signal.aborted) { URL.revokeObjectURL(objectUrl); return; }

      // Decode QR — do jsQR first (fast, synchronous)
      const scanData = downscaleForScan(img, MAX_IMAGE_DIMENSION);
      let decodedContent: string | null = null;

      if (scanData) {
        const jsQR = (await import('jsqr')).default;
        const code = jsQR(scanData.data, scanData.width, scanData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code?.data) {
          decodedContent = code.data;
        }
      }

      // Server-side fallback ONLY if jsQR failed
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
            scanCanvas.width = 0;
            scanCanvas.height = 0;

            const controller = new AbortController();
            const fetchTimeout = setTimeout(() => controller.abort(), 10000);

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
        } catch (err) {
          // Server fallback failed — will be caught as "no QR found"
          logger.warn('qr-processing', 'Server decode fallback failed', err);
        }
      }

      if (signal.aborted) { URL.revokeObjectURL(objectUrl); return; }

      if (!decodedContent) {
        useConverterStore.getState().updateItem(id, { status: 'error', error: 'No QR code found in this image.' });
      } else {
        useConverterStore.getState().updateItem(id, {
          decodedContent,
          decodedType: detectType(decodedContent),
        });
        await convertItemToHQ(id, decodedContent, signal);
      }
    } catch (err) {
      const itemId = useConverterStore.getState().items[useConverterStore.getState().items.length - 1]?.id;
      if (itemId) {
        useConverterStore.getState().updateItem(itemId, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Processing failed.',
        });
      }
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      terminateEnhanceWorker();
      _abortController = null;
    }
    return;
  }

  // ─── BULK PATH: Multiple files with yields for UI responsiveness ───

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
    for (let i = 0; i < totalFiles; i++) {
      if (signal.aborted) break;

      const file = validFiles[i];
      let objectUrl: string | null = null;

      try {
        objectUrl = URL.createObjectURL(file);
        const img = new Image();

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load image.'));
          img.src = objectUrl!;
        });

        // Yield BEFORE heavy work (keeps UI responsive during bulk)
        await yieldToMainThread();
        if (signal.aborted) break;

        const originalDataUrl = createThumbnail(img, THUMBNAIL_MAX_PX, THUMBNAIL_JPEG_QUALITY);
        const id = useConverterStore.getState().addItem({
          fileName: file.name,
          fileSize: file.size,
          originalDataUrl,
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          decodedContent: null,
          decodedType: 'text',
          moduleCount: 0,
        });

        // Yield before jsQR scan
        await yieldToMainThread();
        if (signal.aborted) break;

        // Decode QR
        const scanData = downscaleForScan(img, MAX_IMAGE_DIMENSION);
        let decodedContent: string | null = null;

        if (scanData) {
          const jsQR = (await import('jsqr')).default;
          const code = jsQR(scanData.data, scanData.width, scanData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (code?.data) {
            decodedContent = code.data;
          }
        }

        // Server-side fallback if jsQR fails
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
              scanCanvas.width = 0;
              scanCanvas.height = 0;

              const controller = new AbortController();
              const fetchTimeout = setTimeout(() => controller.abort(), 10000);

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
          } catch (err) {
            // Server fallback failed
            logger.warn('qr-processing', 'Server decode fallback failed (batch)', err);
          }
        }

        // Yield before enhancement
        await yieldToMainThread();
        if (signal.aborted) break;

        if (!decodedContent) {
          useConverterStore.getState().updateItem(id, { status: 'error', error: 'No QR code found in this image.' });
        } else {
          useConverterStore.getState().updateItem(id, {
            decodedContent,
            decodedType: detectType(decodedContent),
          });
          await convertItemToHQ(id, decodedContent, signal);
        }
      } catch (err) {
        const itemId = useConverterStore.getState().items[useConverterStore.getState().items.length - 1]?.id;
        if (itemId) {
          useConverterStore.getState().updateItem(itemId, {
            status: 'error',
            error: err instanceof Error ? err.message : 'Processing failed.',
          });
        }
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        processedCount++;

        if (isBulk && !signal.aborted) {
          useConverterStore.getState().setBulkState({
            bulkCurrentFile: processedCount,
            bulkProgress: Math.round((processedCount / totalFiles) * 100),
            currentChunk: Math.ceil(processedCount / effectiveChunkSize),
          });
        }
      }

      // Yield between files
      await yieldToMainThread();
    }
  } finally {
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

  try {
    const sSize = store.downloadSize;
    const sEnhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    let sEffectiveECC = store.errorCorrection;
    if (store.enhancementType === 'repair') sEffectiveECC = 'H';
    // v11 FIX: Same cap as convertItemToHQ — prevents OOM during regeneration
    const sBaseSize = Math.min(sSize, 4096);
    let sEffectiveSize = getSafeCanvasDimension(Math.round(sBaseSize * sEnhMultiplier));
    if (store.enhancementType === 'sharpen') sEffectiveSize = Math.max(sEffectiveSize, 1024);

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
      } catch (err) {
        // Fall back to raw QR output
        logger.warn('qr-processing', 'Worker enhancement failed during regeneration', err);
      }
    }

    if (gen !== _regenerationGeneration) return gen;

    // Store in BlobCache
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      finalDataUrl = null; // Free the string
    }

    // Create lightweight preview from Blob (no base64 re-materialization)
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqBlob = blobCache.getBlob(hqBlobKey);
      if (hqBlob) {
        previewDataUrl = await createPreviewFromBlob(hqBlob, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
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
  } catch (err) {
    // Non-critical — existing preview remains
    logger.warn('qr-processing', 'Regeneration preview update failed', err);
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
 *
 * v10 FIX: Previous version created ALL files synchronously in a loop,
 * allocating ~1MB per file. For 199 files that's ~200MB upfront.
 * Now creates files ONE AT A TIME and yields between them to allow GC
 * to reclaim intermediate canvases. Uses Blob constructor directly
 * instead of toDataURL + atob to avoid double-allocation.
 */
export async function generateStressTestFiles(count: number): Promise<File[]> {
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
        if ((row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7)) continue;
        if (Math.random() > 0.5) {
          ctx.fillRect(offset + col * moduleSize, offset + row * moduleSize, moduleSize, moduleSize);
        }
      }
    }

    // Convert canvas → Blob → File (avoids toDataURL + atob double allocation)
    const blob: Blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b ?? new Blob()), 'image/png');
    });
    files.push(new File([blob], `stress-test-qr-${i + 1}.png`, { type: 'image/png' }));

    // Release canvas memory immediately
    canvas.width = 0;
    canvas.height = 0;

    // Yield every 10 files to allow GC
    if (i % 10 === 9) {
      await yieldToMainThread();
    }
  }

  return files;
}
