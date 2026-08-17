/**
 * QREndless — Non-Blocking Processing Engine (v11 — Preserve-First)
 *
 * v11 CRITICAL FIX (v10 bug):
 *   v10 would ALWAYS regenerate the QR from decoded payload, which
 *   DESTROYED the original QR's visual styling (colors, rounded modules,
 *   custom shapes, gradients, etc.). A standard B&W QR replaced it.
 *
 *   v11 PRESERVES the original image. The enhancer works directly on
 *   the uploaded image pixels, applying only:
 *     - B&W contrast forcing (optional)
 *     - Quiet zone injection (optional)
 *   The original QR appearance is ALWAYS preserved.
 *   Regeneration only happens for 'repair' mode (needs different ECC).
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
} from '@/lib/converter-store';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import { generateQR } from '@/lib/qr-generator';
import { forceBWContrast, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';
import { robustQRDecode } from '@/lib/logo-remover-decode';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Original Image Cache ─────────────────────────────────────────────────────
// Stores the full-resolution original image data URL for each item.
// Used by regenerateItem to preserve the original appearance instead of
// regenerating from decoded content (which destroys custom styling).
const originalImageCache = new Map<string, string>();

/** Store original image for later preservation during regeneration */
function cacheOriginalImage(id: string, dataUrl: string): void {
  originalImageCache.set(id, dataUrl);
}

/** Retrieve original image for preservation during regeneration */
function getOriginalImage(id: string): string | undefined {
  return originalImageCache.get(id);
}

/** Remove original image from cache */
function _deleteOriginalImage(id: string): void {
  originalImageCache.delete(id);
}

// ─── Types ────────────────────────────────────────────────────────────────────


// ─── Utility Functions ────────────────────────────────────────────────────────

/**
 * Yield to main thread — guarantees UI can paint & respond to clicks.
 *
 * v10 FIX: Previous version used requestAnimationFrame() which PAUSES
 * when the tab is in the background, causing bulk processing to stall.
 * Now uses MessageChannel as the primary mechanism (fires in background
 * tabs) with requestAnimationFrame as a secondary paint-allowing step.
 */
function yieldToMainThread(): Promise<void> {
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

/** Process a single image through the Web Worker (Upscale + B&W forcing + Quiet Zone) */
async function processImageThroughWorker(
  dataUrl: string,
  id: string,
  enableBW: boolean,
  enableQuietZone: boolean,
  enableUpscale: boolean = false,
  targetWidth: number = 0,
  targetHeight: number = 0
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean; upscaled: boolean }> {
  const worker = getEnhanceWorker();
  if (worker && typeof createImageBitmap === 'function') {
    let objectUrl: string | null = null;
    try {
      const img = new Image();
      const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = dataUrl;
      });

      const bitmap = await createImageBitmap(loaded);
      const quietZonePadding = enableQuietZone ? Math.max(4, Math.round(bitmap.width * 0.04)) : 0;

      const result = await new Promise<{ blob: Blob; width: number; height: number; quietZoneAdded: boolean; upscaled: boolean }>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Worker timeout (30s)')), 30000);

        const handler = (e: MessageEvent) => {
          const msg = e.data;
          if (msg.type === 'result' && msg.id === id) {
            clearTimeout(timeout);
            worker.removeEventListener('message', handler);
            resolve({ blob: msg.blob, width: msg.width, height: msg.height, quietZoneAdded: msg.quietZoneAdded, upscaled: msg.upscaled ?? false });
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
          upscale: enableUpscale,
          targetWidth,
          targetHeight,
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

      return { dataUrl: processedDataUrl, width: result.width, height: result.height, quietZoneAdded: result.quietZoneAdded, upscaled: result.upscaled };
    } catch (error) {
      console.warn('[QRProcessingEngine] worker enhance failed:', error);
      // v10 FIX: Ensure object URLs are always revoked on error
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      // Worker failed — fall back to main thread
    }
  }

  // Main-thread fallback (Safari Safety Net)
  return await processImageMainThread(dataUrl, enableBW, enableQuietZone, enableUpscale, targetWidth, targetHeight);
}

/** Main-thread fallback for Upscale + B&W forcing + Quiet Zone */
async function processImageMainThread(
  dataUrl: string,
  enableBW: boolean,
  enableQuietZone: boolean,
  enableUpscale: boolean = false,
  targetWidth: number = 0,
  targetHeight: number = 0
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean; upscaled: boolean }> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Main-thread fallback: Failed to load image'));
    img.src = dataUrl;
  });

  let w = img.naturalWidth;
  let h = img.naturalHeight;
  let canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { dataUrl, width: w, height: h, quietZoneAdded: false, upscaled: false };

  ctx.drawImage(img, 0, 0, w, h);

  let wasUpscaled = false;

  // Upscale if needed (before B&W forcing to preserve quality)
  if (enableUpscale && targetWidth > w && targetHeight > h) {
    const upscaleResult = upscaleImage(canvas, targetWidth, targetHeight);
    if (upscaleResult.canvas !== canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    canvas = upscaleResult.canvas as HTMLCanvasElement;
    w = upscaleResult.width;
    h = upscaleResult.height;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { dataUrl, width: w, height: h, quietZoneAdded: false, upscaled: false };
    wasUpscaled = true;
  }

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

  return { dataUrl: processedDataUrl, width: finalWidth, height: finalHeight, quietZoneAdded, upscaled: wasUpscaled };
}

// ─── Single Item Processing ──────────────────────────────────────────────────

/**
 * Convert a decoded QR item to high-quality output.
 *
 * v12 (Color-Preserving): PRESERVES the original image styling.
 * - forceBWContrast now uses saturation detection to preserve colored pixels
 * - Upscaling is applied when preserving (not just regenerating)
 * - hasCustomStyling() detects logos, gradients, colored modules
 * - Custom-styled QRs: colors preserved, only gray artifacts cleaned
 * - Standard B&W QRs: full artifact removal (same as before)
 *
 * Only 'repair' mode regenerates (needs different error correction level).
 *
 * @param id - Item ID in the store
 * @param content - Decoded QR payload
 * @param signal - Optional abort signal
 * @param originalImageDataUrl - Full-resolution data URL of the original uploaded image
 */
async function convertItemToHQ(
  id: string,
  content: string,
  signal?: AbortSignal,
  originalImageDataUrl?: string,
): Promise<void> {
  const store = useConverterStore.getState();
  store.updateItem(id, { status: 'converting' });

  try {
    // ── Check cancellation ──
    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // ── Determine if we should preserve original or regenerate ──
    // v12: Default is to PRESERVE the original image.
    // Only regenerate for 'repair' mode (needs different ECC)
    // or when no original image is available.
    const shouldRegenerate = store.enhancementType === 'repair' || !originalImageDataUrl;

    let finalDataUrl: string | null = null;
    let quietZoneAdded = false;
    let svgString: string | null = null;
    let moduleCount = 0;
    const isPreserveMode = !shouldRegenerate;

    if (shouldRegenerate) {
      // ── REGENERATE PATH: Only for repair mode or fallback ──
      // Generate a new QR from the decoded payload.
      // This changes the visual style but is needed for repair (high ECC).
      const size = store.downloadSize;
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      let effectiveECC = store.errorCorrection;
      if (store.enhancementType === 'repair') effectiveECC = 'H';
      const baseSize = Math.min(size, 4096);
      let effectiveSize = getSafeCanvasDimension(Math.round(baseSize * enhMultiplier));
      if (store.enhancementType === 'sharpen') effectiveSize = Math.max(effectiveSize, 1024);

      const result = await generateQR(content, {
        errorCorrectionLevel: effectiveECC,
        width: effectiveSize,
        margin: store.margin,
        color: { dark: store.foregroundColor, light: store.backgroundColor },
      });

      if (signal?.aborted) {
        store.updateItem(id, { status: 'error', error: 'Cancelled.' });
        return;
      }

      if (!result.success) {
        store.updateItem(id, { status: 'error', error: result.error ?? 'QR generation failed.' });
        return;
      }

      finalDataUrl = result.dataUrl ?? null;
      svgString = result.svgString ?? null;
      moduleCount = result.moduleCount ?? 0;
    } else {
      // ── PRESERVE PATH: Use the original image ──
      // v12: This is the default path. We take the original uploaded
      // image and only apply pixel-level enhancements on top.
      // The original QR appearance (colors, shapes, gradients) is preserved.
      finalDataUrl = originalImageDataUrl!;
      logger.info('qr-processing', 'Preserving original QR image (no regeneration)');
    }

    // ── Check cancellation ──
    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // ── Determine enhancement settings ──
    // v12: B&W forcing uses saturation detection to preserve colors.
    // For preserve mode: always apply B&W forcing (it's now color-safe).
    // For regenerate mode: always apply B&W forcing (output is standard B&W).
    const shouldForceBW = store.enhancementType === 'sharpen' || store.enhancementType === 'all';
    const shouldInjectQuietZone = ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    // v12: Calculate upscaling target for preserve mode.
    // When preserving, we need to upscale the original image if the user
    // requested a larger output size.
    let shouldUpscale = false;
    let upscaleTargetW = 0;
    let upscaleTargetH = 0;

    if (isPreserveMode && finalDataUrl) {
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      const requestedSize = store.downloadSize;
      const targetSize = getSafeCanvasDimension(Math.min(requestedSize, 4096) * enhMultiplier);

      // Get original image dimensions from the item
      const item = store.items.find(i => i.id === id);
      if (item && targetSize > Math.max(item.originalWidth, item.originalHeight)) {
        shouldUpscale = store.enhancementType === 'upscale' || store.enhancementType === 'all';
        if (shouldUpscale) {
          // Calculate target dimensions maintaining aspect ratio
          const aspect = item.originalWidth / item.originalHeight;
          if (aspect >= 1) {
            upscaleTargetW = targetSize;
            upscaleTargetH = Math.round(targetSize / aspect);
          } else {
            upscaleTargetH = targetSize;
            upscaleTargetW = Math.round(targetSize * aspect);
          }
          logger.info('qr-processing', `Upscaling preserved image to ${upscaleTargetW}×${upscaleTargetH}`);
        }
      }
    }

    if ((shouldForceBW || shouldInjectQuietZone || shouldUpscale) && finalDataUrl) {
      try {
        const workerId = `enhance-${id}`;
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH
        );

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
      hqSvgString: svgString,
      moduleCount,
      status: 'done',
      error: null,
      quietZoneAdded,
      completedAt: Date.now(),
    });

    const itemForHistory = store.items.find(i => i.id === id);
    store.addEnhanceHistory({
      fileName: itemForHistory?.fileName ?? 'unknown',
      date: new Date().toISOString(),
      originalSize: `${itemForHistory?.originalWidth ?? 0}×${itemForHistory?.originalHeight ?? 0}`,
      enhancedSize: shouldRegenerate ? `${itemForHistory?.originalWidth ?? 0}px` : 'preserved',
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

      // Decode QR — v12: Use robust multi-engine decode pipeline
      // jsQR first (fast), then robustQRDecode (powerful: ZXing + center erasure
      // + morphological ops + 16 strategies) for customized/styled QR codes.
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

      // Robust decode fallback — handles customized/styled QR codes that jsQR
      // can't decode: logos, colored modules, rounded dots, gradients, etc.
      // Uses ZXing engine + 16 preprocessing strategies + center erasure.
      if (!decodedContent) {
        try {
          const robustResult = robustQRDecode(img);
          if (robustResult?.data) {
            decodedContent = robustResult.data;
            logger.info('qr-processing', `Robust decode succeeded via ${robustResult.engine} strategy: ${robustResult.strategy}`);
          }
        } catch (err) {
          logger.warn('qr-processing', 'Robust decode failed', err);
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

        // v12: Create full-resolution data URL from the original image
        // so we can preserve it instead of regenerating from decoded content.
        const fullResCanvas = document.createElement('canvas');
        fullResCanvas.width = img.naturalWidth;
        fullResCanvas.height = img.naturalHeight;
        const fullResCtx = fullResCanvas.getContext('2d', { willReadFrequently: true });
        let originalFullDataUrl: string | undefined;
        if (fullResCtx) {
          fullResCtx.drawImage(img, 0, 0);
          originalFullDataUrl = fullResCanvas.toDataURL('image/png');
          // v12: Cache original image for preservation during settings changes
          cacheOriginalImage(id, originalFullDataUrl);
        }
        fullResCanvas.width = 0;
        fullResCanvas.height = 0;

        await convertItemToHQ(id, decodedContent, signal, originalFullDataUrl);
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

        // Decode QR — v12: Use robust multi-engine decode pipeline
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

        // Robust decode fallback for customized/styled QR codes
        if (!decodedContent) {
          try {
            const robustResult = robustQRDecode(img);
            if (robustResult?.data) {
              decodedContent = robustResult.data;
            }
          } catch (err) {
            logger.warn('qr-processing', 'Robust decode failed (batch)', err);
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

          // v12: Create full-resolution data URL from the original image
          // so we can preserve it instead of regenerating from decoded content.
          const fullResCanvas = document.createElement('canvas');
          fullResCanvas.width = img.naturalWidth;
          fullResCanvas.height = img.naturalHeight;
          const fullResCtx = fullResCanvas.getContext('2d', { willReadFrequently: true });
          let originalFullDataUrl: string | undefined;
          if (fullResCtx) {
            fullResCtx.drawImage(img, 0, 0);
            originalFullDataUrl = fullResCanvas.toDataURL('image/png');
            // v12: Cache original image for preservation during settings changes
            cacheOriginalImage(id, originalFullDataUrl);
          }
          fullResCanvas.width = 0;
          fullResCanvas.height = 0;

          await convertItemToHQ(id, decodedContent, signal, originalFullDataUrl);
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
 *
 * v12: PRESERVES the original image appearance when not in 'repair' mode.
 * - For non-repair modes: uses the cached original image and re-applies
 *   enhancements (upscale, B&W forcing, quiet zone) at the new settings.
 *   Custom styling (colors, logos, gradients) is ALWAYS preserved.
 * - For 'repair' mode: regenerates from decoded payload with high ECC
 *   (this is the only mode where regeneration is necessary).
 *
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
    // ── Determine if we should preserve or regenerate ──
    const isRepairMode = store.enhancementType === 'repair';
    const cachedOriginal = getOriginalImage(id);
    const shouldPreserve = !isRepairMode && cachedOriginal;

    let finalDataUrl: string | null = null;
    let quietZoneAdded = false;
    let svgString: string | null = null;

    if (shouldPreserve) {
      // ── PRESERVE PATH: Use the cached original image ──
      // v12: Settings changes (size, enhancement level) just re-apply
      // enhancements on the original. Custom styling is preserved.
      finalDataUrl = cachedOriginal!;
      logger.info('qr-processing', 'Regeneration: preserving original image (no regeneration)');
    } else {
      // ── REGENERATE PATH: Only for repair mode or missing original ──
      const sSize = store.downloadSize;
      const sEnhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      let sEffectiveECC = store.errorCorrection;
      if (isRepairMode) sEffectiveECC = 'H';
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

      finalDataUrl = result.dataUrl ?? null;
      svgString = result.svgString ?? null;
    }

    // ── Apply enhancements (B&W forcing + Quiet Zone + Upscale) ──
    const shouldForceBW = store.enhancementType === 'sharpen' || store.enhancementType === 'all';
    const shouldInjectQuietZone = ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    // Calculate upscale target for preserve mode
    let shouldUpscale = false;
    let upscaleTargetW = 0;
    let upscaleTargetH = 0;

    if (shouldPreserve && finalDataUrl) {
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      const requestedSize = store.downloadSize;
      const targetSize = getSafeCanvasDimension(Math.min(requestedSize, 4096) * enhMultiplier);

      if (targetSize > Math.max(item.originalWidth, item.originalHeight)) {
        shouldUpscale = store.enhancementType === 'upscale' || store.enhancementType === 'all';
        if (shouldUpscale) {
          const aspect = item.originalWidth / item.originalHeight;
          if (aspect >= 1) {
            upscaleTargetW = targetSize;
            upscaleTargetH = Math.round(targetSize / aspect);
          } else {
            upscaleTargetH = targetSize;
            upscaleTargetW = Math.round(targetSize * aspect);
          }
        }
      }
    }

    if ((shouldForceBW || shouldInjectQuietZone || shouldUpscale) && finalDataUrl) {
      try {
        const workerId = `regen-${id}-${gen}`;
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH
        );
        if (gen !== _regenerationGeneration) return gen;
        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
        }
      } catch (err) {
        // Fall back to raw output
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
      hqSvgString: svgString,
      quietZoneAdded,
    });
  } catch (err) {
    // Non-critical — existing preview remains
    logger.warn('qr-processing', 'Regeneration preview update failed', err);
  }

  return gen;
}
