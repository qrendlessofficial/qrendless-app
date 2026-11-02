/**
 * QREndless — Barcode Enhancer Processing Engine
 *
 * SAME-TO-SAME copy of the QR Enhancer engine (qr-processing-engine.ts v20)
 * running on the same architecture: BlobCache pipeline, Web-Worker pure
 * upscale, bulk chunking, reEnhanceOriginal. Only two stages are
 * symbology-aware:
 *
 *   1. DECODE  — 4-stage pipeline: native BarcodeDetector (Chrome/Edge/
 *                Android, hardware-accelerated) → ZXing MultiFormatReader
 *                (ALL 1D + 2D symbologies) → ZXing padded retry (synthetic
 *                quiet zone for cropped EAN/UPC) → jsQR + robust QR fallback.
 *   2. REGEN   — repair mode regenerates via bwip-js using the detected
 *                symbology (instead of the qrcode library).
 *
 * Everything else is identical to the QR Enhancer engine.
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
} from '@/lib/barcode-converter-store';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import { forceContrast, forceBWContrast, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';

// ─── Symbology mapping (ZXing format → bwip-js bcid + display label) ─────────

const ZXING_TO_BWIP: Record<string, string> = {
  CODE_128: 'code128',
  CODE_39: 'code39',
  CODE_93: 'code93',
  EAN_13: 'ean13',
  EAN_8: 'ean8',
  UPC_A: 'upca',
  UPC_E: 'upce',
  ITF: 'interleaved2of5',
  CODABAR: 'rationalizedCodabar',
  DATA_MATRIX: 'datamatrix',
  QR_CODE: 'qrcode',
  PDF_417: 'pdf417',
  AZTEC: 'aztec',
};

const ZXING_TO_LABEL: Record<string, string> = {
  CODE_128: 'Code 128',
  CODE_39: 'Code 39',
  CODE_93: 'Code 93',
  EAN_13: 'EAN-13',
  EAN_8: 'EAN-8',
  UPC_A: 'UPC-A',
  UPC_E: 'UPC-E',
  ITF: 'ITF',
  CODABAR: 'Codabar',
  DATA_MATRIX: 'Data Matrix',
  QR_CODE: 'QR Code',
  PDF_417: 'PDF417',
  AZTEC: 'Aztec',
};

/** Display label → bwip-js bcid (used by repair-mode regeneration) */
const LABEL_TO_BWIP: Record<string, string> = {
  'Code 128': 'code128',
  'Code 39': 'code39',
  'Code 93': 'code93',
  'EAN-13': 'ean13',
  'EAN-8': 'ean8',
  'UPC-A': 'upca',
  'UPC-E': 'upce',
  'ITF': 'interleaved2of5',
  'ITF-14': 'itf14',
  'Codabar': 'rationalizedCodabar',
  'Data Matrix': 'datamatrix',
  'QR Code': 'qrcode',
  'PDF417': 'pdf417',
  'Aztec': 'aztec',
};

/** Map a ZXing BarcodeFormat name + content to a display label. */
export function getSymbologyLabel(format: string, content: string): string {
  if (format === 'ITF' && /^\d{14}$/.test(content.trim())) return 'ITF-14';
  return ZXING_TO_LABEL[format] ?? 'Barcode';
}

/** Map a display label back to the bwip-js bcid for regeneration. */
export function symbologyToBwip(label: string): string {
  return LABEL_TO_BWIP[label] ?? 'code128';
}

// ─── bwip-js regeneration (repair mode) ──────────────────────────────────────

interface BwipModule {
  toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => HTMLCanvasElement;
  toSVG: (opts: Record<string, unknown>) => string;
}

let _bwipPromise: Promise<BwipModule> | null = null;

function getBwip(): Promise<BwipModule> {
  if (!_bwipPromise) {
    _bwipPromise = import('bwip-js').then((mod) => ((mod as { default?: BwipModule }).default ?? mod) as BwipModule);
  }
  return _bwipPromise;
}

const TWO_D_SYMBOLOGIES = new Set(['qrcode', 'datamatrix', 'pdf417', 'aztec']);

/** ECC → bwip-js eclevel mapping per symbology family */
function applyEclevel(bcid: string, ecc: string, opts: Record<string, unknown>): void {
  if (bcid === 'qrcode') {
    opts.eclevel = ecc; // L | M | Q | H
  } else if (bcid === 'pdf417') {
    opts.eclevel = ecc === 'L' ? 1 : ecc === 'Q' ? 5 : ecc === 'H' ? 7 : 3;
  } else if (bcid === 'aztec') {
    opts.eclevel = ecc === 'L' ? 15 : ecc === 'Q' ? 33 : ecc === 'H' ? 45 : 23;
  }
  // datamatrix + 1D symbologies have fixed ECC — no option needed
}

/**
 * Render a barcode symbol to a canvas at approximately opts.targetWidth px
 * wide (content only, no padding). Uses a probe pass at scale 2 to measure
 * the natural symbol size, then re-renders at the computed scale.
 */
async function renderBarcodeCanvas(
  bcid: string,
  content: string,
  opts: { targetWidth: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<HTMLCanvasElement> {
  const bwip = await getBwip();
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);

  const baseOpts = (scale: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      bcid,
      text: content,
      scale,
      barcolor: opts.foregroundColor,
      backgroundcolor: opts.backgroundColor,
    };
    if (!is2D) {
      o.includetext = true;
      o.textxalign = 'center';
    }
    applyEclevel(bcid, opts.eclevel ?? 'M', o);
    return o;
  };

  // Probe pass — measure natural symbol width at scale 2
  const probe = document.createElement('canvas');
  bwip.toCanvas(probe, baseOpts(2));
  const naturalW = probe.width || 100;
  probe.width = 0;
  probe.height = 0;

  const contentW = Math.max(64, Math.min(4096, opts.targetWidth));
  let scale = contentW / (naturalW / 2);
  scale = Math.max(0.5, Math.min(scale, 24));

  const out = document.createElement('canvas');
  bwip.toCanvas(out, baseOpts(scale));
  return out;
}

/**
 * Regenerate a clean barcode from decoded content using bwip-js.
 * Returns PNG dataUrl + optional SVG string (vector).
 */
export async function generateBarcode(
  content: string,
  symbologyLabel: string,
  opts: { targetWidth: number; margin: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<{ success: boolean; dataUrl?: string; svgString?: string; error?: string }> {
  try {
    const bcid = symbologyToBwip(symbologyLabel);
    const canvas = await renderBarcodeCanvas(bcid, content, opts);

    // Quiet-zone padding (repair mode) — margin units → 2% of content width each
    let finalCanvas: HTMLCanvasElement = canvas;
    const padPx = Math.round(Math.max(64, Math.min(4096, opts.targetWidth)) * Math.min(opts.margin, 5) * 0.02);
    if (padPx > 0) {
      const padded = document.createElement('canvas');
      padded.width = canvas.width + padPx * 2;
      padded.height = canvas.height + padPx * 2;
      const pctx = padded.getContext('2d');
      if (pctx) {
        pctx.fillStyle = opts.backgroundColor;
        pctx.fillRect(0, 0, padded.width, padded.height);
        pctx.drawImage(canvas, padPx, padPx);
        finalCanvas = padded;
      }
    }

    const dataUrl = finalCanvas.toDataURL('image/png');
    finalCanvas.width = 0;
    finalCanvas.height = 0;
    if (finalCanvas !== canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }

    // Vector SVG (best-effort — repair mode fallback)
    const bwip = await getBwip();
    const is2D = TWO_D_SYMBOLOGIES.has(bcid);
    const svgOpts: Record<string, unknown> = {
      bcid,
      text: content,
      barcolor: opts.foregroundColor,
    };
    if (!is2D) {
      svgOpts.includetext = true;
      svgOpts.textxalign = 'center';
    }
    applyEclevel(bcid, opts.eclevel ?? 'M', svgOpts);
    let svgString: string | undefined;
    try {
      svgString = bwip.toSVG(svgOpts);
    } catch {
      // SVG optional — PNG dataUrl is the primary output
    }

    return { success: true, dataUrl, svgString };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Barcode generation failed. The decoded content may not match the detected symbology.',
    };
  }
}
import { robustQRDecode } from '@/lib/logo-remover-decode';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Constants ─────────────────────────────────────────────────────────────────

/** Maximum dimension for images stored in memory (prevents OOM) */
const MAX_STORE_DIMENSION = 4096;

/** Maximum dimension for original image cache (prevents memory bloat) */
const MAX_CACHE_DIMENSION = 2048;

/** Deadline for robust QR decode (ms) — don't freeze the browser */
const ROBUST_DECODE_DEADLINE_MS = 4000;

// ─── Original Image Cache ─────────────────────────────────────────────────────
// v14: Stores the original File/Blob KEY in BlobCache (NOT a canvas-rendered data URL).
// This guarantees the output is byte-identical to the uploaded file for preserve mode.
const originalBlobKeyCache = new Map<string, string>(); // id → blobCache key
const originalDataUrlCache = new Map<string, string>(); // id → data URL (for repair mode regeneration fallback)

/** Store original blob key for zero-change preservation */
function cacheOriginalBlobKey(id: string, blobKey: string): void {
  originalBlobKeyCache.set(id, blobKey);
}

/** Retrieve original blob key for zero-change preservation */
function getOriginalBlobKey(id: string): string | undefined {
  return originalBlobKeyCache.get(id);
}

/** Store original data URL (for repair mode regeneration fallback) */
function cacheOriginalDataUrl(id: string, dataUrl: string): void {
  originalDataUrlCache.set(id, dataUrl);
}

/** Retrieve original data URL (for repair mode regeneration) */
function getOriginalDataUrl(id: string): string | undefined {
  return originalDataUrlCache.get(id);
}

/** Remove original image from cache */
function deleteOriginalImage(id: string): void {
  originalBlobKeyCache.delete(id);
  originalDataUrlCache.delete(id);
}

// ─── Utility Functions ────────────────────────────────────────────────────────

/**
 * Yield to main thread — guarantees UI can paint & respond to clicks.
 * Uses MessageChannel (fires in background tabs unlike rAF).
 */
function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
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
    // v15: Nearest-neighbor for QR preview — preserves exact pixel grid
    // Combined with imageRendering:'crisp-edges' CSS, this ensures pixel-perfect display
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, tw, th);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  }
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
}

/**
 * Create a preview JPEG from a Blob — avoids re-materializing base64.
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
      resolve('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
    };
    img.src = blobUrl;
  });
}

/** Downscale image for QR scanning — limits to maxDim for speed */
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
  canvas.width = 0;
  canvas.height = 0;
  return imageData;
}

// ─── Native BarcodeDetector (Stage 0) ────────────────────────────────────────
// Same proven engine as the site Scanner: hardware-accelerated, available in
// Chrome / Edge / Opera / Android (80%+ of users). Catches symbologies the
// ZXing port struggles with (Codabar, UPC-E).

type NativeBarcodeDetector = {
  detect(image: HTMLCanvasElement | HTMLImageElement | ImageBitmap | Blob): Promise<Array<{
    rawValue: string;
    format: string;
  }>>;
};

let _nativeDetector: NativeBarcodeDetector | null = null;
let _nativeDetectorChecked = false;

function getNativeDetector(): NativeBarcodeDetector | null {
  if (_nativeDetectorChecked) return _nativeDetector;
  _nativeDetectorChecked = true;
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return null;
  try {
    const DetectorClass = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => NativeBarcodeDetector }).BarcodeDetector;
    _nativeDetector = new DetectorClass({
      formats: ['qr_code', 'aztec', 'data_matrix', 'pdf417',
        'code_128', 'code_39', 'code_93',
        'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'codabar'],
    });
  } catch (error) {
    logger.warn('barcode-enhancer', 'BarcodeDetector init failed', error);
    _nativeDetector = null;
  }
  return _nativeDetector;
}

/** Map BarcodeDetector format names → ZXing-style format names */
const BD_TO_ZXING: Record<string, string> = {
  qr_code: 'QR_CODE',
  aztec: 'AZTEC',
  data_matrix: 'DATA_MATRIX',
  pdf417: 'PDF_417',
  code_128: 'CODE_128',
  code_39: 'CODE_39',
  code_93: 'CODE_93',
  ean_13: 'EAN_13',
  ean_8: 'EAN_8',
  upc_a: 'UPC_A',
  upc_e: 'UPC_E',
  itf: 'ITF',
  codabar: 'CODABAR',
};

/** Build an ImageData with a white border — rescues EAN/UPC images whose
 *  quiet zone was cropped away (ZXing requires leading/trailing whitespace). */
function padForScan(img: HTMLImageElement, maxDim: number): ImageData | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;
  const pad = Math.max(40, Math.round(Math.max(w, h) * 0.12));
  const scale = Math.min(1, maxDim / Math.max(w + pad * 2, h + pad * 2));
  const outW = Math.max(1, Math.round((w + pad * 2) * scale));
  const outH = Math.max(1, Math.round((h + pad * 2) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  const drawW = Math.round(w * scale);
  const drawH = Math.round(h * scale);
  ctx.drawImage(img, Math.round((outW - drawW) / 2), Math.round((outH - drawH) / 2), drawW, drawH);
  const data = ctx.getImageData(0, 0, outW, outH);
  canvas.width = 0;
  canvas.height = 0;
  return data;
}

/**
 * Fast multi-symbology barcode decode with deadline.
 *
 * Pipeline:
 * 1. ZXing MultiFormatReader — ALL 1D + 2D symbologies (Code 128, Code 39,
 *    EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Data Matrix, QR, PDF417,
 *    Aztec), normal/inverted × hybrid/global binarizer combinations.
 * 2. jsQR — fast QR-symbology fallback.
 * 3. robustQRDecode with deadline — power path for complex QR images.
 *
 * Returns { content, format } or null.
 */
async function decodeBarcode(img: HTMLImageElement): Promise<{ content: string; format: string } | null> {
  const startTime = performance.now();

  // ── Stage 0: Native BarcodeDetector (hardware-accelerated, Chrome/Edge/Android) ──
  try {
    const detector = getNativeDetector();
    if (detector) {
      const results = await detector.detect(img);
      const hit = results.find((r) => r.rawValue);
      if (hit) {
        logger.info('barcode-enhancer', `BarcodeDetector decode succeeded (${hit.format}) in ${Math.round(performance.now() - startTime)}ms`);
        return { content: hit.rawValue, format: BD_TO_ZXING[hit.format] ?? 'UNKNOWN' };
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'BarcodeDetector decode failed', err);
  }

  // ── Stage 1: ZXing MultiFormatReader (all symbologies) ──
  try {
    const scanData = downscaleForScan(img, 2048);
    if (scanData) {
      const {
        MultiFormatReader,
        LuminanceSource,
        InvertedLuminanceSource,
        HybridBinarizer,
        GlobalHistogramBinarizer,
        BinaryBitmap,
        DecodeHintType,
        BarcodeFormat,
      } = await import('@zxing/library');

      // Custom LuminanceSource from RGBA data
      class QuickRGBALuminanceSource extends LuminanceSource {
        private luminances: Uint8ClampedArray;
        constructor(rgbaData: Uint8ClampedArray, width: number, height: number) {
          super(width, height);
          this.luminances = new Uint8ClampedArray(width * height);
          const size = width * height;
          for (let i = 0, j = 0; i < rgbaData.length && j < size; i += 4, j++) {
            const a = rgbaData[i + 3];
            if (a === 0) {
              this.luminances[j] = 255;
            } else {
              this.luminances[j] = (rgbaData[i] * 0.299 + rgbaData[i + 1] * 0.587 + rgbaData[i + 2] * 0.114) | 0;
            }
          }
        }
        getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
          if (y < 0 || y >= this.getHeight()) throw new Error('Row outside image: ' + y);
          const width = this.getWidth();
          if (!row || row.length < width) row = new Uint8ClampedArray(width);
          const start = y * width;
          for (let i = 0; i < width; i++) row[i] = this.luminances[start + i];
          return row;
        }
        getMatrix(): Uint8ClampedArray { return this.luminances; }
        isCropSupported(): boolean { return true; }
        crop(): LuminanceSource { return this; }
        invert(): LuminanceSource { return new InvertedLuminanceSource(this); }
      }

      const source = new QuickRGBALuminanceSource(scanData.data, scanData.width, scanData.height);

      // All barcode format keys (strip numeric reverse-mapping keys)
      const allFormats = Object.keys(BarcodeFormat)
        .filter((k) => isNaN(Number(k)))
        .map((k) => (BarcodeFormat as unknown as Record<string, number>)[k]);

      // Try combinations: normal/inverted × hybrid/globalHistogram
      const combinations = [
        { inv: false, hybrid: true },
        { inv: true, hybrid: true },
        { inv: false, hybrid: false },
        { inv: true, hybrid: false },
      ];

      for (const { inv, hybrid } of combinations) {
        try {
          const lumSource = inv ? new InvertedLuminanceSource(source) : source;
          const binarizer = hybrid
            ? new HybridBinarizer(lumSource)
            : new GlobalHistogramBinarizer(lumSource);
          const bitmap = new BinaryBitmap(binarizer);
          const reader = new MultiFormatReader();
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, allFormats);
          hints.set(DecodeHintType.TRY_HARDER, true);
          reader.setHints(hints);
          const result = reader.decode(bitmap);
          if (result?.getText()) {
            const fmt = (BarcodeFormat as unknown as Record<number, string>)[result.getBarcodeFormat()] ?? 'UNKNOWN';
            logger.info('barcode-enhancer', `ZXing decode succeeded (${fmt}) in ${Math.round(performance.now() - startTime)}ms`);
            return { content: result.getText(), format: fmt };
          }
        } catch {
          // Try next combination
        }
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'ZXing MultiFormat decode failed', err);
  }

  // ── Stage 1b: ZXing retry with synthetic quiet zone ──
  // EAN-8/13 and UPC-A/E guard detection requires leading/trailing whitespace.
  // Cropped or tightly-rendered images fail Stage 1 — retry with a white border.
  try {
    const paddedData = padForScan(img, 2048);
    if (paddedData) {
      const {
        MultiFormatReader,
        LuminanceSource,
        InvertedLuminanceSource,
        HybridBinarizer,
        GlobalHistogramBinarizer,
        BinaryBitmap,
        DecodeHintType,
        BarcodeFormat,
      } = await import('@zxing/library');

      class PaddedRGBALuminanceSource extends LuminanceSource {
        private luminances: Uint8ClampedArray;
        constructor(rgbaData: Uint8ClampedArray, width: number, height: number) {
          super(width, height);
          this.luminances = new Uint8ClampedArray(width * height);
          const size = width * height;
          for (let i = 0, j = 0; i < rgbaData.length && j < size; i += 4, j++) {
            const a = rgbaData[i + 3];
            if (a === 0) {
              this.luminances[j] = 255;
            } else {
              this.luminances[j] = (rgbaData[i] * 0.299 + rgbaData[i + 1] * 0.587 + rgbaData[i + 2] * 0.114) | 0;
            }
          }
        }
        getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
          if (y < 0 || y >= this.getHeight()) throw new Error('Row outside image: ' + y);
          const width = this.getWidth();
          if (!row || row.length < width) row = new Uint8ClampedArray(width);
          const start = y * width;
          for (let i = 0; i < width; i++) row[i] = this.luminances[start + i];
          return row;
        }
        getMatrix(): Uint8ClampedArray { return this.luminances; }
        isCropSupported(): boolean { return true; }
        crop(): LuminanceSource { return this; }
        invert(): LuminanceSource { return new InvertedLuminanceSource(this); }
      }

      const paddedSource = new PaddedRGBALuminanceSource(paddedData.data, paddedData.width, paddedData.height);
      const allFormatsPadded = Object.keys(BarcodeFormat)
        .filter((k) => isNaN(Number(k)))
        .map((k) => (BarcodeFormat as unknown as Record<string, number>)[k]);

      for (const { inv, hybrid } of [
        { inv: false, hybrid: true },
        { inv: true, hybrid: true },
        { inv: false, hybrid: false },
        { inv: true, hybrid: false },
      ]) {
        try {
          const lumSource = inv ? new InvertedLuminanceSource(paddedSource) : paddedSource;
          const binarizer = hybrid
            ? new HybridBinarizer(lumSource)
            : new GlobalHistogramBinarizer(lumSource);
          const bitmap = new BinaryBitmap(binarizer);
          const reader = new MultiFormatReader();
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, allFormatsPadded);
          hints.set(DecodeHintType.TRY_HARDER, true);
          reader.setHints(hints);
          const result = reader.decode(bitmap);
          if (result?.getText()) {
            const fmt = (BarcodeFormat as unknown as Record<number, string>)[result.getBarcodeFormat()] ?? 'UNKNOWN';
            logger.info('barcode-enhancer', `ZXing padded retry succeeded (${fmt}) in ${Math.round(performance.now() - startTime)}ms`);
            return { content: result.getText(), format: fmt };
          }
        } catch {
          // Try next combination
        }
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'ZXing padded retry failed', err);
  }

  // ── Stage 2: jsQR (QR-symbology fast path) ──
  try {
    const scanData = downscaleForScan(img, 2048);
    if (scanData) {
      const jsQR = (await import('jsqr')).default;
      const code = jsQR(scanData.data, scanData.width, scanData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (code?.data) {
        logger.info('barcode-enhancer', `jsQR decode succeeded in ${Math.round(performance.now() - startTime)}ms`);
        return { content: code.data, format: 'QR_CODE' };
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'jsQR decode failed', err);
  }

  // ── Stage 3: Robust decode with deadline (power path) ──
  // Only if we still have time left
  const elapsed = performance.now() - startTime;
  const remainingBudget = ROBUST_DECODE_DEADLINE_MS - elapsed;

  if (remainingBudget > 500) { // Only if at least 500ms budget remains
    try {
      const robustResult = robustQRDecode(img);
      if (robustResult?.data) {
        logger.info('barcode-enhancer', `Robust decode succeeded via ${robustResult.engine} strategy: ${robustResult.strategy} in ${Math.round(performance.now() - startTime)}ms`);
        return { content: robustResult.data, format: 'QR_CODE' };
      }
    } catch (err) {
      logger.warn('barcode-enhancer', 'Robust decode failed', err);
    }
  }

  logger.info('barcode-enhancer', `All decode attempts failed in ${Math.round(performance.now() - startTime)}ms`);
  return null;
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
  } catch { /* not available in all browsers */ }
  return false;
}

/**
 * Estimate memory pressure on non-Chrome browsers.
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
  } catch {
    return true;
  }
}

/** Get safe max canvas dimension based on device capabilities */
function getSafeCanvasDimension(requested: number): number {
  const deviceSpeed = useConverterStore.getState().deviceSpeed;

  if (deviceSpeed === 'slow') {
    return Math.min(requested, 2048);
  }

  let maxDim: number;

  if (isMemoryTight()) {
    maxDim = 2048;
  } else if (typeof (performance as unknown as { memory?: { jsHeapSizeLimit?: number } }).memory !== 'undefined') {
    const heapLimit = (performance as unknown as { memory?: { jsHeapSizeLimit?: number } }).memory?.jsHeapSizeLimit ?? 0;
    maxDim = heapLimit > 2_000_000_000 ? 4096 : 2048;
  } else if (estimateMemoryPressure()) {
    maxDim = 2048;
  } else if (deviceSpeed === 'fast') {
    maxDim = 4096;
  } else {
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

/** Process a single image through the Web Worker */
async function processImageThroughWorker(
  dataUrl: string,
  id: string,
  enableBW: boolean,
  enableQuietZone: boolean,
  enableUpscale: boolean = false,
  targetWidth: number = 0,
  targetHeight: number = 0,
  foregroundColor: string = '#000000',
  backgroundColor: string = '#FFFFFF'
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
          foregroundColor,
          backgroundColor,
          quietZone: enableQuietZone,
          quietZonePadding,
          upscale: enableUpscale,
          targetWidth,
          targetHeight,
          id,
        });
      });

      // v14: Convert blob back to data URL using FileReader (NO canvas round-trip).
      // The old code loaded blob → Image → canvas.drawImage → toDataURL,
      // which altered pixels via alpha premultiplication and sRGB conversion.
      // FileReader.readAsDataURL preserves the exact bytes from the worker.
      const processedDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read worker output blob'));
        reader.readAsDataURL(result.blob);
      });

      return { dataUrl: processedDataUrl, width: result.width, height: result.height, quietZoneAdded: result.quietZoneAdded, upscaled: result.upscaled };
    } catch (error) {
      console.warn('[QRProcessingEngine] worker enhance failed:', error);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      // Worker failed — fall back to main thread
    }
  }

  // Main-thread fallback
  return await processImageMainThread(dataUrl, enableBW, enableQuietZone, enableUpscale, targetWidth, targetHeight, foregroundColor, backgroundColor);
}

/** Main-thread fallback for Upscale + Contrast forcing + Quiet Zone */
async function processImageMainThread(
  dataUrl: string,
  enableBW: boolean,
  enableQuietZone: boolean,
  enableUpscale: boolean = false,
  targetWidth: number = 0,
  targetHeight: number = 0,
  foregroundColor: string = '#000000',
  backgroundColor: string = '#FFFFFF'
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

  // Contrast forcing with user's chosen foreground/background colors
  if (enableBW) {
    const imageData = ctx.getImageData(0, 0, w, h);
    forceContrast(imageData, foregroundColor, backgroundColor);
    ctx.putImageData(imageData, 0, 0);
  }

  let quietZoneAdded = false;
  let finalWidth = w;
  let finalHeight = h;
  let finalCanvas = canvas;

  if (enableQuietZone) {
    const padding = Math.max(4, Math.round(w * 0.04));
    const qzResult = injectQuietZone(canvas, padding, backgroundColor);
    finalCanvas = qzResult.canvas as HTMLCanvasElement;
    finalWidth = qzResult.width;
    finalHeight = qzResult.height;
    quietZoneAdded = true;
  }

  const processedDataUrl = finalCanvas.toDataURL('image/png');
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
 * v14 (True-Preserve + Zero-Change):
 *
 * PRESERVE PATH (default — sharpen/upscale/all modes):
 *   - Uses the ORIGINAL File/Blob stored directly in BlobCache
 *   - ZERO canvas round-trips → ZERO pixel modification
 *   - Output is byte-identical to the uploaded file
 *   - If upscaling is needed: uses nearest-neighbor interpolation
 *     (imageSmoothingEnabled=false) to preserve exact pixel grid
 *
 * REPAIR PATH (repair mode only):
 *   - Decodes the QR content
 *   - Regenerates with high ECC (changes visual style by design)
 *   - Applies forceBWContrast (output is standard B&W)
 *
 * @param id - Item ID in the store
 * @param content - Decoded QR payload
 * @param signal - Optional abort signal
 * @param originalBlobKey - BlobCache key for the ORIGINAL uploaded file (v14: zero-change)
 * @param originalImageDataUrl - Canvas-rendered data URL (fallback for repair mode)
 */
async function convertItemToHQ(
  id: string,
  content: string,
  signal?: AbortSignal,
  originalBlobKey?: string,
  originalImageDataUrl?: string,
): Promise<void> {
  const store = useConverterStore.getState();
  store.updateItem(id, { status: 'converting' });

  try {
    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // ── Determine if we should preserve original or regenerate ──
    const isRepairMode = store.enhancementType === 'repair';
    const shouldRegenerate = isRepairMode || !originalBlobKey;

    let finalDataUrl: string | null = null;
    let quietZoneAdded = false;
    let svgString: string | null = null;
    let moduleCount = 0;
    // v15: removed usedOriginalBlob flag (zero-change path removed)

    if (shouldRegenerate) {
      // ── REGENERATE PATH: Only for repair mode ──
      const size = store.downloadSize;
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      let effectiveECC = store.errorCorrection;
      if (isRepairMode) effectiveECC = 'H';
      const baseSize = Math.min(size, 4096);
      let effectiveSize = getSafeCanvasDimension(Math.round(baseSize * enhMultiplier));

      const symbology = store.items.find(i => i.id === id)?.decodedType ?? 'Code 128';
      const result = await generateBarcode(content, symbology, {
        targetWidth: effectiveSize,
        margin: store.margin,
        foregroundColor: store.foregroundColor,
        backgroundColor: store.backgroundColor,
        eclevel: effectiveECC,
      });

      if (signal?.aborted) {
        store.updateItem(id, { status: 'error', error: 'Cancelled.' });
        return;
      }

      if (!result.success) {
        store.updateItem(id, { status: 'error', error: result.error ?? 'Barcode generation failed.' });
        return;
      }

      finalDataUrl = result.dataUrl ?? null;
      svgString = result.svgString ?? null;
      moduleCount = result.moduleCount ?? 0;
    } else {
      // ── PRESERVE PATH (v14: Zero-Change) ──
      // We have the original blob in BlobCache. We'll use it directly
      // unless upscaling is needed. This avoids ALL canvas round-trips.
      logger.info('qr-processing', `Preserving original QR image (mode: ${store.enhancementType})`);
    }

    if (signal?.aborted) {
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // ── Determine enhancement settings ──
    // v20 FIX: DISABLE forceContrast completely.
    // User requirement: "nothing change colour logo anything only inhance"
    // Enhancement = PURE upscaling ONLY. Original colors, logos, gradients are PRESERVED.
    // forceContrast was destroying original colors by forcing all pixels to fg/bg.
    // - sharpen: nearest-neighbor upscale ONLY (preserves original colors)
    // - upscale: nearest-neighbor upscale ONLY (preserves original colors)
    // - all:     nearest-neighbor upscale + quiet zone (preserves original colors)
    // - repair:  Regenerate from decoded content with high ECC
    const enhType = store.enhancementType;
    const shouldForceBW = false; // v20: NEVER force colors — preserve original exactly
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    // Calculate upscaling target — v20: ALWAYS upscale by multiplier, output > input
    let shouldUpscale = false;
    let upscaleTargetW = 0;
    let upscaleTargetH = 0;

    // Get original image dimensions from the item
    const item = store.items.find(i => i.id === id);
    if (item) {
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      const originalMaxDim = Math.max(item.originalWidth, item.originalHeight);

      if (enhType !== 'repair') {
        shouldUpscale = true;
        const aspect = item.originalWidth / item.originalHeight;
        // v20 FIX: Output = original * multiplier (guarantees output > input)
        // Also respect the downloadSize setting as a minimum target.
        // Capped by safe canvas dimension to prevent OOM.
        const requestedSize = store.downloadSize;
        const outputByMultiplier = originalMaxDim * enhMultiplier;
        const outputByRequest = requestedSize;
        const rawOutputSize = Math.max(outputByMultiplier, outputByRequest);
        const outputSize = getSafeCanvasDimension(rawOutputSize);
        if (aspect >= 1) {
          upscaleTargetW = outputSize;
          upscaleTargetH = Math.round(outputSize / aspect);
        } else {
          upscaleTargetH = outputSize;
          upscaleTargetW = Math.round(outputSize * aspect);
        }
        logger.info('qr-processing', `v20 Enhancement: ${item.originalWidth}×${item.originalHeight} → ${upscaleTargetW}×${upscaleTargetH} (multiplier=${enhMultiplier}x, pure upscale, no color change)`);
      }
    }

    const anyActualWork = shouldForceBW || shouldInjectQuietZone || shouldUpscale;

    // v20: Enhancement = pure nearest-neighbor upscale. No color changes.
    // Preview shows original (v17). Enhanced output has same pixels but at higher resolution.

    // For non-repair modes, load the original blob for processing (upscale only)
    if (!isRepairMode && anyActualWork && originalBlobKey && !finalDataUrl) {
      const originalBlob = blobCache.getBlob(originalBlobKey);
      if (originalBlob) {
        // Load blob → Image for enhancement (pure upscaling, no color change)
        const blobUrl = URL.createObjectURL(originalBlob);
        try {
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Failed to load original blob for enhancement'));
            img.src = blobUrl;
          });

          // Create canvas and draw original
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            // Convert to data URL for worker processing
            finalDataUrl = canvas.toDataURL('image/png');
          }
          canvas.width = 0;
          canvas.height = 0;
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      }
    }

    // For repair mode or when we need the data URL but don't have it
    if (!finalDataUrl && originalImageDataUrl) {
      finalDataUrl = originalImageDataUrl;
    }

    // Send to worker if there's actual work to do
    if (anyActualWork && finalDataUrl) {
      try {
        const workerId = `enhance-${id}`;
        logger.info('qr-processing', `v20 Sending to worker: forceBW=${shouldForceBW}, quietZone=${shouldInjectQuietZone}, upscale=${shouldUpscale} target=${upscaleTargetW}×${upscaleTargetH}`);
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH,
          store.foregroundColor, store.backgroundColor
        );

        if (signal?.aborted) {
          store.updateItem(id, { status: 'error', error: 'Cancelled.' });
          return;
        }

        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
          logger.info('qr-processing', `v20 Worker result: ${processed.width}×${processed.height}, upscaled=${processed.upscaled}, quietZone=${processed.quietZoneAdded}`);
        }
      } catch (err) {
        logger.warn('qr-processing', 'Worker enhancement failed, falling back to raw output', err);
      }
    }

    // Store HQ output in BlobCache
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      finalDataUrl = null;
    }

    if (signal?.aborted) {
      if (hqBlobKey) blobCache.delete(hqBlobKey);
      store.updateItem(id, { status: 'error', error: 'Cancelled.' });
      return;
    }

    // Create lightweight preview
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqBlob = blobCache.getBlob(hqBlobKey);
      if (hqBlob) {
        previewDataUrl = await createPreviewFromBlob(hqBlob, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
      }
    }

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
      enhancedSize: shouldUpscale ? `${upscaleTargetW}×${upscaleTargetH}` : `${itemForHistory?.originalWidth ?? 0}×${itemForHistory?.originalHeight ?? 0}`,
      format: store.outputFormat,
    });

    useConverterStore.setState((s) => ({ convertCount: s.convertCount + 1 }));
  } catch (err) {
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
 * v13 improvements:
 * 1. True-preserve: never modifies original QR pixels in non-repair modes
 * 2. Fast decode: jsQR → ZXing → robust (with deadline)
 * 3. Memory-safe: limits image dimensions, proper cleanup
 * 4. Error isolation: per-item try/catch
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

  // ─── FAST PATH: Single file ───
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

      // Create thumbnail + add to store IMMEDIATELY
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

      // Yield so React can paint the "decoding" state
      await yieldToMainThread();

      if (signal.aborted) { URL.revokeObjectURL(objectUrl); return; }

      // v13: Fast multi-engine decode
      const decoded = await decodeBarcode(img);
      const decodedContent = decoded?.content ?? null;

      if (signal.aborted) { URL.revokeObjectURL(objectUrl); return; }

      if (!decodedContent) {
        useConverterStore.getState().updateItem(id, { status: 'error', error: 'No barcode found in this image.' });
      } else {
        useConverterStore.getState().updateItem(id, {
          decodedContent,
          decodedType: decoded ? getSymbologyLabel(decoded.format, decodedContent) : 'text',
        });

        // v14: Store the ORIGINAL File/Blob directly in BlobCache.
        // This avoids the canvas round-trip (drawImage → toDataURL) which alters pixels
        // via alpha premultiplication and color space conversion.
        // For preserve mode, the output will be byte-identical to the uploaded file.
        const originalBlobKey = blobCache.cacheBlob(file);
        cacheOriginalBlobKey(id, originalBlobKey);

        // Also create a canvas-rendered version as fallback for repair mode
        // (repair mode needs a re-encoded image for regeneration)
        let originalFullDataUrl: string | undefined;
        if (img.naturalWidth <= MAX_STORE_DIMENSION && img.naturalHeight <= MAX_STORE_DIMENSION) {
          const fullResCanvas = document.createElement('canvas');
          fullResCanvas.width = img.naturalWidth;
          fullResCanvas.height = img.naturalHeight;
          const fullResCtx = fullResCanvas.getContext('2d', { willReadFrequently: true });
          if (fullResCtx) {
            fullResCtx.drawImage(img, 0, 0);
            originalFullDataUrl = fullResCanvas.toDataURL('image/png');
            cacheOriginalDataUrl(id, originalFullDataUrl);
          }
          fullResCanvas.width = 0;
          fullResCanvas.height = 0;
        }

        await convertItemToHQ(id, decodedContent, signal, originalBlobKey, originalFullDataUrl);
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

  // ─── BULK PATH: Multiple files ───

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

        await yieldToMainThread();
        if (signal.aborted) break;

        // v13: Fast multi-engine decode
        const decoded = await decodeBarcode(img);
      const decodedContent = decoded?.content ?? null;

        await yieldToMainThread();
        if (signal.aborted) break;

        if (!decodedContent) {
          useConverterStore.getState().updateItem(id, { status: 'error', error: 'No barcode found in this image.' });
        } else {
          useConverterStore.getState().updateItem(id, {
            decodedContent,
            decodedType: decoded ? getSymbologyLabel(decoded.format, decodedContent) : 'text',
          });

          // v14: Store the ORIGINAL File/Blob directly in BlobCache (zero-change)
          const originalBlobKey = blobCache.cacheBlob(file);
          cacheOriginalBlobKey(id, originalBlobKey);

          // Canvas-rendered fallback for repair mode
          let originalFullDataUrl: string | undefined;
          if (img.naturalWidth <= MAX_STORE_DIMENSION && img.naturalHeight <= MAX_STORE_DIMENSION) {
            const fullResCanvas = document.createElement('canvas');
            fullResCanvas.width = img.naturalWidth;
            fullResCanvas.height = img.naturalHeight;
            const fullResCtx = fullResCanvas.getContext('2d', { willReadFrequently: true });
            if (fullResCtx) {
              fullResCtx.drawImage(img, 0, 0);
              originalFullDataUrl = fullResCanvas.toDataURL('image/png');
              cacheOriginalDataUrl(id, originalFullDataUrl);
            }
            fullResCanvas.width = 0;
            fullResCanvas.height = 0;
          }

          await convertItemToHQ(id, decodedContent, signal, originalBlobKey, originalFullDataUrl);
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
        toast.success(`Enhanced ${processedCount} barcodes`);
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
 * v14: TRUE zero-change preservation for ALL non-repair modes.
 * - For non-repair modes without upscaling: uses original blob directly (byte-identical)
 * - For non-repair modes with upscaling: loads from original blob, nearest-neighbor upscale
 * - For repair mode: regenerates from decoded payload with high ECC
 *
 * Returns the new generation number.
 */
export async function regenerateItem(id: string, generation: number): Promise<number> {
  const gen = ++_regenerationGeneration;
  // Staleness check: if a newer regeneration was already started, skip this one
  // (The per-checkpoint staleness guards at lines 1190/1281/1292/1310 handle mid-flight cancellation)

  const store = useConverterStore.getState();
  const item = store.items.find(i => i.id === id);
  if (!item || !item.decodedContent || item.status !== 'done') return gen;

  try {
    const isRepairMode = store.enhancementType === 'repair';
    const originalBlobKey = getOriginalBlobKey(id);
    const shouldPreserve = !isRepairMode && originalBlobKey;

    let finalDataUrl: string | null = null;
    let quietZoneAdded = false;
    let svgString: string | null = null;

    if (shouldPreserve) {
      // ── PRESERVE PATH (v14: Zero-Change) ──
      logger.info('qr-processing', `Regeneration: preserving original image (mode: ${store.enhancementType})`);
    } else {
      // ── REGENERATE PATH: Only for repair mode ──
      const sSize = store.downloadSize;
      const sEnhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
      let sEffectiveECC = store.errorCorrection;
      if (isRepairMode) sEffectiveECC = 'H';
      const sBaseSize = Math.min(sSize, 4096);
      let sEffectiveSize = getSafeCanvasDimension(Math.round(sBaseSize * sEnhMultiplier));

      const result = await generateBarcode(item.decodedContent, item.decodedType, {
        targetWidth: sEffectiveSize,
        margin: store.margin,
        foregroundColor: store.foregroundColor,
        backgroundColor: store.backgroundColor,
        eclevel: sEffectiveECC,
      });

      if (gen !== _regenerationGeneration) return gen;
      if (!result.success) return gen;

      finalDataUrl = result.dataUrl ?? null;
      svgString = result.svgString ?? null;
    }

    // Enhancement settings
    // v20 FIX: DISABLE forceContrast completely — preserve original colors exactly.
    // Enhancement = PURE upscaling ONLY. No color changes, no logo removal.
    const enhType = store.enhancementType;
    const shouldForceBW = false; // v20: NEVER force colors — preserve original exactly
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    // Calculate upscale target — v20: ALWAYS upscale by multiplier, output > input
    let shouldUpscale = false;
    let upscaleTargetW = 0;
    let upscaleTargetH = 0;

    const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    const originalMaxDim = Math.max(item.originalWidth, item.originalHeight);

    // v20: Always upscale for non-repair modes — output = original * multiplier
    if (enhType !== 'repair') {
      shouldUpscale = true;
      const aspect = item.originalWidth / item.originalHeight;
      // v20 FIX: Output = original * multiplier (guarantees output > input)
      const requestedSize = store.downloadSize;
      const outputByMultiplier = originalMaxDim * enhMultiplier;
      const outputByRequest = requestedSize;
      const rawOutputSize = Math.max(outputByMultiplier, outputByRequest);
      const outputSize = getSafeCanvasDimension(rawOutputSize);
      if (aspect >= 1) {
        upscaleTargetW = outputSize;
        upscaleTargetH = Math.round(outputSize / aspect);
      } else {
        upscaleTargetH = outputSize;
        upscaleTargetW = Math.round(outputSize * aspect);
      }
      logger.info('qr-processing', `v20 Regen: ${item.originalWidth}×${item.originalHeight} → ${upscaleTargetW}×${upscaleTargetH} (multiplier=${enhMultiplier}x)`);
    }

    const anyActualWork = shouldForceBW || shouldInjectQuietZone || shouldUpscale;

    // v20: Enhancement = pure nearest-neighbor upscale. No color changes.

    // For non-repair modes, load the original blob for processing (upscale only)
    if (shouldPreserve && anyActualWork && originalBlobKey && !finalDataUrl) {
      const originalBlob = blobCache.getBlob(originalBlobKey);
      if (originalBlob) {
        const blobUrl = URL.createObjectURL(originalBlob);
        try {
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Failed to load original blob'));
            img.src = blobUrl;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            finalDataUrl = canvas.toDataURL('image/png');
          }
          canvas.width = 0;
          canvas.height = 0;
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      }
    }

    // Fallback to canvas-rendered data URL
    if (!finalDataUrl) {
      const cachedDataUrl = getOriginalDataUrl(id);
      if (cachedDataUrl) finalDataUrl = cachedDataUrl;
    }

    // Send to worker if actual work needed
    if (anyActualWork && finalDataUrl) {
      try {
        const workerId = `regen-${id}-${gen}`;
        logger.info('qr-processing', `v20 Regen worker: forceBW=${shouldForceBW}, quietZone=${shouldInjectQuietZone}, upscale=${shouldUpscale} target=${upscaleTargetW}×${upscaleTargetH}`);
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH,
          store.foregroundColor, store.backgroundColor
        );
        if (gen !== _regenerationGeneration) return gen;
        if (processed.dataUrl && processed.width > 0) {
          finalDataUrl = processed.dataUrl;
          quietZoneAdded = processed.quietZoneAdded;
          logger.info('qr-processing', `v20 Regen result: ${processed.width}×${processed.height}, upscaled=${processed.upscaled}`);
        }
      } catch (err) {
        logger.warn('qr-processing', 'Worker enhancement failed during regeneration', err);
      }
    }

    if (gen !== _regenerationGeneration) return gen;

    // Store in BlobCache
    let hqBlobKey: string | null = null;
    if (finalDataUrl) {
      hqBlobKey = blobCache.cacheDataUrl(finalDataUrl);
      finalDataUrl = null;
    }

    // Create lightweight preview from Blob
    let previewDataUrl: string | null = null;
    if (hqBlobKey) {
      const hqBlob = blobCache.getBlob(hqBlobKey);
      if (hqBlob) {
        previewDataUrl = await createPreviewFromBlob(hqBlob, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);
      }
    }

    if (gen !== _regenerationGeneration) return gen;

    // Clean up old blob cache entry (but NOT the original blob key)
    if (item.hqBlobKey && item.hqBlobKey !== originalBlobKey) blobCache.delete(item.hqBlobKey);

    store.updateItem(id, {
      previewDataUrl,
      hqBlobKey,
      hqSvgString: svgString,
      quietZoneAdded,
    });
  } catch (err) {
    logger.warn('qr-processing', 'Regeneration preview update failed', err);
  }

  return gen;
}

// ─── Re-Enhance Original On-Demand (v21) ─────────────────────────────────────

/**
 * v21: Re-enhance the original uploaded image on-demand.
 *
 * Used by the download function when the enhanced blob (hqBlobKey) has been
 * GC'd. Instead of falling back to regenerating from decodedContent (which
 * produces a COMPLETELY DIFFERENT QR code), this function re-runs the
 * enhancement pipeline on the original uploaded image.
 *
 * This guarantees the downloaded QR is the SAME QR the user uploaded,
 * just at higher resolution — never a regenerated/different QR.
 *
 * @param id - Item ID in the store
 * @returns The enhanced Blob, or null if the original is unavailable
 */
export async function reEnhanceOriginal(id: string): Promise<Blob | null> {
  const store = useConverterStore.getState();
  const item = store.items.find(i => i.id === id);
  if (!item) return null;

  const originalBlobKey = getOriginalBlobKey(id);
  if (!originalBlobKey) {
    logger.warn('qr-processing', `v21 reEnhanceOriginal: no originalBlobKey for item ${id}`);
    return null;
  }

  const originalBlob = blobCache.getBlob(originalBlobKey);
  if (!originalBlob) {
    logger.warn('qr-processing', `v21 reEnhanceOriginal: original blob GC'd for item ${id}`);
    return null;
  }

  // Load the original blob into an Image
  const blobUrl = URL.createObjectURL(originalBlob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load original blob for re-enhancement'));
      img.src = blobUrl;
    });

    // Create canvas and draw original
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0);
    let finalDataUrl = canvas.toDataURL('image/png');
    canvas.width = 0;
    canvas.height = 0;

    // Calculate enhancement settings (same as convertItemToHQ)
    const enhType = store.enhancementType;
    const isRepairMode = enhType === 'repair';
    const shouldForceBW = false; // v20: never force colors
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

    let shouldUpscale = false;
    let upscaleTargetW = 0;
    let upscaleTargetH = 0;

    const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    const originalMaxDim = Math.max(item.originalWidth, item.originalHeight);

    if (enhType !== 'repair') {
      shouldUpscale = true;
      const aspect = item.originalWidth / item.originalHeight;
      const requestedSize = store.downloadSize;
      const outputByMultiplier = originalMaxDim * enhMultiplier;
      const outputByRequest = requestedSize;
      const rawOutputSize = Math.max(outputByMultiplier, outputByRequest);
      const outputSize = getSafeCanvasDimension(rawOutputSize);
      if (aspect >= 1) {
        upscaleTargetW = outputSize;
        upscaleTargetH = Math.round(outputSize / aspect);
      } else {
        upscaleTargetH = outputSize;
        upscaleTargetW = Math.round(outputSize * aspect);
      }
    }

    const anyActualWork = shouldForceBW || shouldInjectQuietZone || shouldUpscale;
    if (!anyActualWork) {
      // No enhancement needed — return original blob
      return originalBlob;
    }

    // Send to worker for enhancement
    const workerId = `rehance-${id}-${Date.now()}`;
    logger.info('qr-processing', `v21 reEnhanceOriginal: ${item.originalWidth}×${item.originalHeight} → ${upscaleTargetW}×${upscaleTargetH}`);
    const processed = await processImageThroughWorker(
      finalDataUrl, workerId,
      shouldForceBW, shouldInjectQuietZone,
      shouldUpscale, upscaleTargetW, upscaleTargetH,
      store.foregroundColor, store.backgroundColor
    );

    if (processed.dataUrl && processed.width > 0) {
      // Convert data URL back to blob
      const byteString = atob(processed.dataUrl.split(',')[1]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const enhancedBlob = new Blob([ab], { type: 'image/png' });

      // Cache it for future downloads
      const newHqBlobKey = blobCache.cacheBlob(enhancedBlob);

      // v21: Also create a preview data URL for compare mode
      const newPreviewDataUrl = await createPreviewFromBlob(enhancedBlob, PREVIEW_MAX_PX, PREVIEW_JPEG_QUALITY);

      store.updateItem(id, { hqBlobKey: newHqBlobKey, previewDataUrl: newPreviewDataUrl });

      logger.info('qr-processing', `v21 reEnhanceOriginal: done, ${processed.width}×${processed.height}, blob=${enhancedBlob.size}b, preview=${!!newPreviewDataUrl}`);
      return enhancedBlob;
    }

    return null;
  } catch (err) {
    logger.error('qr-processing', `v21 reEnhanceOriginal failed`, err);
    return null;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}
