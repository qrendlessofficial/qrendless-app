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
  MAX_ITEMS,
  registerItemCleanupHook,
} from '@/lib/barcode-converter-store';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import { forceContrast, forceBWContrast, injectQuietZone, upscaleImage, sharpenImage } from '@/lib/enhance-utils';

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
  AZTEC: 'azteccode',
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
  'Aztec': 'azteccode',
};

/** ITF-14 check digit validation (MOD 10, weights 3/1 from the left). */
function isValidItf14CheckDigit(d14: string): boolean {
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(d14[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10 === Number(d14[13]);
}

/** Map a ZXing BarcodeFormat name + content to a display label. */
export function getSymbologyLabel(format: string, content: string): string {
  // ITF-14 label only when the payload is 14 digits WITH a valid check digit —
  // otherwise regeneration as itf14 would hard-fail; plain ITF regenerates fine.
  if (format === 'ITF' && /^\d{14}$/.test(content.trim()) && isValidItf14CheckDigit(content.trim())) return 'ITF-14';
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

const TWO_D_SYMBOLOGIES = new Set(['qrcode', 'datamatrix', 'pdf417', 'azteccode']);

/** ECC → bwip-js eclevel mapping per symbology family */
function applyEclevel(bcid: string, ecc: string, opts: Record<string, unknown>): void {
  if (bcid === 'qrcode') {
    opts.eclevel = ecc; // L | M | Q | H
  } else if (bcid === 'pdf417') {
    opts.eclevel = ecc === 'L' ? 1 : ecc === 'Q' ? 5 : ecc === 'H' ? 7 : 3;
  } else if (bcid === 'azteccode') {
    opts.eclevel = ecc === 'L' ? 15 : ecc === 'Q' ? 33 : ecc === 'H' ? 45 : 23;
  }
  // datamatrix + 1D symbologies have fixed ECC — no option needed
}

/** 2D symbologies that render as square symbol grids (moduleCount is meaningful). */
const SQUARE_2D_SYMBOLOGIES = new Set(['qrcode', 'datamatrix', 'azteccode']);

/**
 * Render a barcode symbol to a canvas at approximately opts.targetWidth px
 * wide (content only, no padding). Uses a probe pass at scale 2 to measure
 * the natural symbol size, then re-renders at the computed scale.
 *
 * Returns the canvas plus the natural module count (probe width / scale) —
 * the real grid size for square 2D symbols, 0 for 1D / rectangular ones.
 */
async function renderBarcodeCanvas(
  bcid: string,
  content: string,
  opts: { targetWidth: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<{ canvas: HTMLCanvasElement; moduleCount: number }> {
  const bwip = await getBwip();
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);

  const baseOpts = (scale: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      bcid,
      text: bcid === 'rationalizedCodabar' ? oneDNormalizeCodabarContent(content) : content,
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
  const moduleCount = SQUARE_2D_SYMBOLOGIES.has(bcid) ? Math.round(naturalW / 2) : 0;
  return { canvas: out, moduleCount };
}

/**
 * Regenerate a clean barcode from decoded content using bwip-js.
 * Returns PNG dataUrl + optional SVG string (vector).
 */
export async function generateBarcode(
  content: string,
  symbologyLabel: string,
  opts: { targetWidth: number; margin: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<{ success: boolean; dataUrl?: string; svgString?: string; moduleCount?: number; error?: string }> {
  try {
    const bcid = symbologyToBwip(symbologyLabel);
    const rendered = await renderBarcodeCanvas(bcid, content, opts);
    const canvas = rendered.canvas;
    const realModuleCount = rendered.moduleCount;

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
      text: bcid === 'rationalizedCodabar' ? oneDNormalizeCodabarContent(content) : content,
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

    return { success: true, dataUrl, svgString, moduleCount: realModuleCount };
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
  // v23: bounded retention — evict the oldest entry when over the cap.
  if (originalDataUrlCache.size > ORIGINAL_DATA_URL_CACHE_LIMIT) {
    const oldest = originalDataUrlCache.keys().next().value;
    if (oldest !== undefined) originalDataUrlCache.delete(oldest);
  }
}

/** Retrieve original data URL (for repair mode regeneration) */
function getOriginalDataUrl(id: string): string | undefined {
  return originalDataUrlCache.get(id);
}

// v23 AUDIT FIX (crash/lag): the data-URL side table previously grew without
// bound — every processed item retained its full-res PNG data URL (multi-MB
// for large uploads) for the whole session. At the 500-item cap that is
// multi-GB of retained strings → tab crash. Now FIFO-capped at MAX_ITEMS:
// the items array can never hold more than MAX_ITEMS live items, so an entry
// for an ACTIVE item is only ever evicted by an even older (already removed)
// item. Eviction order = insertion order = oldest (most likely dead) first.
const ORIGINAL_DATA_URL_CACHE_LIMIT = MAX_ITEMS;

/** Remove original image from cache */
function deleteOriginalImage(id: string): void {
  originalBlobKeyCache.delete(id);
  originalDataUrlCache.delete(id);
}

// v23 AUDIT FIX (crash/lag): the store now notifies the engine when an item
// leaves state (removeItem / clearItems / resetAll / 500-cap trim). Without
// this hook the ORIGINAL uploaded File stayed in BlobCache and both side
// tables grew forever — the biggest memory leak in the bulk pipeline.
registerItemCleanupHook((id) => {
  const blobKey = originalBlobKeyCache.get(id);
  if (blobKey) blobCache.delete(blobKey); // drop the uploaded File blob itself
  deleteOriginalImage(id);
});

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

// ─── Stage 1c: Pure-JS 1D row decoders (UPC-E, Codabar, EAN/UPC-A insurance) ──
// zxing-js 0.23 ships UPCEReader/CodaBarReader ports that fail even on clean
// renders, and the native BarcodeDetector (Stage 0) is unavailable on Firefox/
// Safari/iOS — in those browsers only the QR fallbacks (jsQR/robust) fire,
// which users experience as "only QR works". These width/grid decoders close
// that gap in every browser. Tables ported from ZXing's Apache-2.0 source.
// Validation is strict (structure + check digit), so false positives are
// effectively impossible; a multi-row vote requires 2 agreeing rows.

/** EAN/UPC digit bit patterns (7 modules, 1 = bar). L = odd parity. */
const ONE_D_L_BITS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
/** G = even parity (used by EAN-13 left half + UPC-E digits). */
const ONE_D_G_BITS = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
/** R = right-half patterns (complement of L). */
const ONE_D_R_BITS = ONE_D_L_BITS.map((b) => b.split('').map((c) => (c === '1' ? '0' : '1')).join(''));
/** EAN-13 first digit from left-half L/G parity bitfield. */
const ONE_D_EAN13_FIRST_DIGIT = [0x00, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x1a];
/** UPC-E parity → (number system, check digit) tables. */
const ONE_D_UPCE_NUMSYS_CHECK: ReadonlyArray<readonly number[]> = [
  [0x38, 0x34, 0x32, 0x31, 0x2c, 0x26, 0x23, 0x2a, 0x29, 0x25],
  [0x07, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x01],
];
/** Codabar character encodings (7 elements, n = narrow, w = wide). */
const ONE_D_CODABAR_CHARS: Record<string, string> = {
  nnnnnww: '0', nnnnwwn: '1', nnnwnnw: '2', wwnnnnn: '3', nnwnnwn: '4',
  wnnnnwn: '5', nwnnnnw: '6', nwnnwnn: '7', nwwnnnn: '8', wnnwnnn: '9',
  nnnwwnn: '-', nnwwnnn: '$', wnnnwnw: ':', wnwnnnw: '/', wnwnwnn: '.',
  nnwwwww: '+', nnwwnwn: 'A', nwnwnnw: 'B', nnnwnww: 'C', nnnwwwn: 'D',
};

/** Guard/mid structure probes per symbol length (moduleIndex, expectedBit). */
const ONE_D_STRUCTURE_CHECKS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  95: [[0, 1], [1, 0], [2, 1], [45, 0], [46, 1], [47, 0], [48, 1], [49, 0], [92, 1], [93, 0], [94, 1]],
  67: [[0, 1], [1, 0], [2, 1], [31, 0], [32, 1], [33, 0], [34, 1], [35, 0], [64, 1], [65, 0], [66, 1]],
  51: [[0, 1], [1, 0], [2, 1], [45, 0], [46, 1], [47, 0], [48, 1], [49, 0], [50, 1]],
};

function oneDRowLuminance(data: Uint8ClampedArray, width: number, y: number): Float32Array {
  const base = y * width * 4;
  const lum = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const i = base + x * 4;
    lum[x] = data[i + 3] === 0 ? 255 : data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }
  return lum;
}

function oneDRowThreshold(lum: Float32Array, width: number): number | null {
  let min = 255;
  let max = 0;
  for (let x = 0; x < width; x++) {
    if (lum[x] < min) min = lum[x];
    if (lum[x] > max) max = lum[x];
  }
  if (max - min < 96) return null;
  return (min + max) / 2;
}

function oneDSampleLum(lum: Float32Array, width: number, x: number): number | null {
  if (x < 0 || x > width - 1) return null;
  const x0 = Math.floor(x);
  const x1 = Math.min(width - 1, x0 + 1);
  const f = x - x0;
  return lum[x0] * (1 - f) + lum[x1] * f;
}

/** Average luminance across a module slot (3 sub-samples, ±25% of module). */
function oneDSampleModuleAvg(lum: Float32Array, width: number, cx: number, module: number): number | null {
  let sum = 0;
  for (const off of [-0.25, 0, 0.25]) {
    const v = oneDSampleLum(lum, width, cx + off * module);
    if (v === null) return null;
    sum += v;
  }
  return sum / 3;
}

function oneDSampleModuleBits(lum: Float32Array, width: number, start: number, module: number, count: number, t: number, invert: boolean): Uint8Array | null {
  const bits = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const v = oneDSampleModuleAvg(lum, width, start + (i + 0.5) * module, module);
    if (v === null) return null;
    const dark = invert ? v > t : v < t;
    bits[i] = dark ? 1 : 0;
  }
  return bits;
}

/** Sub-pixel run extraction from one row. Returns runs (dark-first) + start x. */
function oneDExtractRuns(lum: Float32Array, width: number, invert: boolean, t: number): { runs: number[]; startX: number } | null {
  const isDark = (v: number) => (invert ? v > t : v < t);
  let firstDark = -1;
  let darkCount = 0;
  for (let x = 0; x < width; x++) {
    if (isDark(lum[x])) darkCount++;
    if (firstDark < 0 && isDark(lum[x])) firstDark = x;
  }
  if (firstDark < 0) return null;
  if (darkCount < width * 0.12 || darkCount > width * 0.88) return null;
  const edges = [Math.max(0, firstDark - 0.5)];
  let curDark = true;
  for (let x = firstDark + 1; x < width; x++) {
    const d = isDark(lum[x]);
    if (d !== curDark) {
      const a = lum[x - 1];
      const b = lum[x];
      const da = invert ? a - t : t - a;
      const db = invert ? b - t : t - b;
      const denom = da - db;
      const frac = denom !== 0 ? Math.min(1, Math.max(0, da / denom)) : 0.5;
      edges.push(x - 1 + frac);
      curDark = d;
    }
  }
  edges.push(width - 0.5);
  const runs: number[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const w = edges[i + 1] - edges[i];
    if (w > 0.04) runs.push(w);
  }
  if (runs.length % 2 === 0) runs.pop(); // drop trailing light quiet zone
  if (runs.length < 8) return null;
  const startX = edges[0];
  // merge sub-noise runs (< 45% of the narrowest) into the smaller neighbour
  let narrow = Infinity;
  for (const r of runs) if (r < narrow) narrow = r;
  if (narrow >= 2.5) {
    const out = runs.slice();
    let changed = true;
    while (changed && out.length > 23) {
      changed = false;
      let minR = Infinity;
      for (const r of out) if (r < minR) minR = r;
      for (let i = 0; i < out.length; i++) {
        if (out[i] < minR * 0.45) {
          if (i === 0) out[1] += out[0];
          else if (i === out.length - 1) out[i - 1] += out[i];
          else if (out[i - 1] <= out[i + 1]) out[i - 1] += out[i];
          else out[i + 1] += out[i];
          out.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    runs.length = 0;
    runs.push(...out);
  }
  return { runs, startX };
}

function oneDUpcCheckDigit(d11: string): number {
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += Number(d11[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

function oneDEan13CheckDigit(d12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

function oneDEan8CheckDigit(d7: string): number {
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += Number(d7[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

/** EAN-13 parse: 95 bits = 101 + 6×7 (L/G) + 01010 + 6×7 (R) + 101. */
function oneDParseEan13(bits: Uint8Array): string | null {
  if (bits[0] !== 1 || bits[1] !== 0 || bits[2] !== 1) return null;
  if (bits[45] !== 0 || bits[46] !== 1 || bits[47] !== 0 || bits[48] !== 1 || bits[49] !== 0) return null;
  if (bits[92] !== 1 || bits[93] !== 0 || bits[94] !== 1) return null;
  let lg = 0;
  let left = '';
  for (let d = 0; d < 6; d++) {
    const seg = bits.slice(3 + d * 7, 3 + d * 7 + 7).join('');
    const li = ONE_D_L_BITS.indexOf(seg);
    if (li >= 0) { left += li; continue; }
    const gi = ONE_D_G_BITS.indexOf(seg);
    if (gi >= 0) { left += gi; lg |= 1 << (5 - d); continue; }
    return null;
  }
  let right = '';
  for (let d = 0; d < 6; d++) {
    const seg = bits.slice(50 + d * 7, 50 + d * 7 + 7).join('');
    const ri = ONE_D_R_BITS.indexOf(seg);
    if (ri < 0) return null;
    right += ri;
  }
  let first = -1;
  for (let d = 0; d < 10; d++) if (ONE_D_EAN13_FIRST_DIGIT[d] === lg) first = d;
  if (first < 0) return null;
  const content = String(first) + left + right;
  if (oneDEan13CheckDigit(content.slice(0, 12)) !== Number(content[12])) return null;
  return content;
}

/** EAN-8 parse: 67 bits = 101 + 4×7 (L) + 01010 + 4×7 (R) + 101. */
function oneDParseEan8(bits: Uint8Array): string | null {
  if (bits[0] !== 1 || bits[1] !== 0 || bits[2] !== 1) return null;
  if (bits[31] !== 0 || bits[32] !== 1 || bits[33] !== 0 || bits[34] !== 1 || bits[35] !== 0) return null;
  if (bits[64] !== 1 || bits[65] !== 0 || bits[66] !== 1) return null;
  let left = '';
  for (let d = 0; d < 4; d++) {
    const seg = bits.slice(3 + d * 7, 3 + d * 7 + 7).join('');
    const li = ONE_D_L_BITS.indexOf(seg);
    if (li < 0) return null;
    left += li;
  }
  let right = '';
  for (let d = 0; d < 4; d++) {
    const seg = bits.slice(36 + d * 7, 36 + d * 7 + 7).join('');
    const ri = ONE_D_R_BITS.indexOf(seg);
    if (ri < 0) return null;
    right += ri;
  }
  const content = left + right;
  if (oneDEan8CheckDigit(content.slice(0, 7)) !== Number(content[7])) return null;
  return content;
}

/** UPC-E parse: 51 bits = 101 + 6×7 (L/G) + 010101. Returns 8-digit form. */
function oneDParseUpcE(bits: Uint8Array): string | null {
  if (bits[0] !== 1 || bits[1] !== 0 || bits[2] !== 1) return null;
  for (let i = 0; i < 6; i++) {
    if (bits[45 + i] !== (i % 2 === 0 ? 0 : 1)) return null;
  }
  let lg = 0;
  let digits = '';
  for (let d = 0; d < 6; d++) {
    const seg = bits.slice(3 + d * 7, 3 + d * 7 + 7).join('');
    const li = ONE_D_L_BITS.indexOf(seg);
    if (li >= 0) { digits += li; continue; }
    const gi = ONE_D_G_BITS.indexOf(seg);
    if (gi >= 0) { digits += gi; lg |= 1 << (5 - d); continue; }
    return null;
  }
  let numsys = -1;
  let check = -1;
  outer: for (let ns = 0; ns <= 1; ns++) {
    for (let d = 0; d < 10; d++) {
      if (ONE_D_UPCE_NUMSYS_CHECK[ns][d] === lg) { numsys = ns; check = d; break outer; }
    }
  }
  if (numsys < 0) return null;
  const upce = String(numsys) + digits + String(check);
  const dd = upce.slice(1, 7).split('').map(Number);
  const last = dd[5];
  let core: string;
  switch (last) {
    case 0: case 1: case 2: core = String(dd[0]) + dd[1] + last + '0000' + dd[2] + dd[3] + dd[4]; break;
    case 3: core = String(dd[0]) + dd[1] + dd[2] + '00000' + dd[3] + dd[4]; break;
    case 4: core = String(dd[0]) + dd[1] + dd[2] + dd[3] + '00000' + dd[4]; break;
    default: core = String(dd[0]) + dd[1] + dd[2] + dd[3] + dd[4] + '0000' + dd[5]; break;
  }
  if (oneDUpcCheckDigit(String(numsys) + core) !== check) return null;
  return upce;
}

/** Codabar row decode (width classification). Returns data WITHOUT start/stop. */
function oneDDecodeCodabarRuns(runs: number[]): string | null {
  if (runs.length < 23) return null;
  let narrow = Infinity;
  for (const r of runs) if (r < narrow) narrow = r;
  if (narrow < 0.5) return null;
  const freq = new Map<number, number>();
  for (const r of runs) {
    if (r >= narrow * 0.7 && r <= narrow * 1.45) freq.set(r, (freq.get(r) || 0) + 1);
  }
  let bestN = narrow;
  let bestC = -1;
  for (const [v, c] of freq) if (c > bestC) { bestC = c; bestN = v; }
  narrow = bestN;
  const classes: Array<'n' | 'w' | null> = [];
  for (const r of runs) {
    const q = r / narrow;
    if (q >= 0.6 && q < 1.65) classes.push('n');
    else if (q >= 1.65 && q < 3.5) classes.push('w');
    else classes.push(null);
  }
  let pos = 0;
  let out = '';
  const readChar = (): string | null => {
    if (pos + 7 > classes.length) return null;
    let pat = '';
    for (let k = 0; k < 7; k++) {
      const c = classes[pos + k];
      if (!c) return null;
      pat += c;
    }
    pos += 7;
    return ONE_D_CODABAR_CHARS[pat] ?? null;
  };
  const first = readChar();
  if (!first || !'ABCD'.includes(first)) return null;
  for (;;) {
    if (pos >= classes.length) return null;
    if (classes[pos] !== 'n') return null; // inter-character gap must be a narrow space
    pos++;
    const ch = readChar();
    if (!ch) return null;
    if ('ABCD'.includes(ch)) {
      return pos === classes.length && out.length > 0 ? out : null;
    }
    if (!'0123456789-$:/.+'.includes(ch)) return null;
    out += ch;
    if (out.length > 32) return null;
  }
}

/**
 * Grid-decode an EAN/UPC symbol (two-phase):
 *  Phase 1 — geometry-derived module candidates: the row's LAST dark run is
 *  the final guard bar, so module ≈ (lastBarStart − firstBarStart)/knownIndex
 *  (92 for EAN-13, 64 for EAN-8, 50 for UPC-E). Probes only guard/mid module
 *  centres (~11 samples) across a narrow ±3.5% width sweep.
 *  Phase 2 — full module sampling + parse around structural hits.
 */
function oneDGridDecode(
  lum: Float32Array,
  width: number,
  t: number,
  anchorX: number,
  narrow: number,
  symbolBits: number,
  parse: (bits: Uint8Array) => string | null,
  invert: boolean,
  budget: { probes: number },
  lastBarStart: number,
): string | null {
  if (narrow < 1.2) return null; // below reliable module size
  const candidates: number[] = [];
  if (lastBarStart > anchorX + 20) {
    for (const div of [92, 64, 50]) {
      const m = (lastBarStart - anchorX) / div;
      if (m >= 1.2 && m >= narrow * 0.6 && m <= narrow * 3.2) candidates.push(m);
    }
  }
  candidates.push(narrow);
  const checks = ONE_D_STRUCTURE_CHECKS[symbolBits];

  const tryStructure = (module: number): number | null => {
    for (let off = -0.7 * narrow; off <= 0.7 * narrow; off += 0.08 * narrow) {
      if (budget.probes <= 0) return null;
      budget.probes--;
      let ok = true;
      for (const [idx, bit] of checks) {
        const v = oneDSampleModuleAvg(lum, width, anchorX + off + (idx + 0.5) * module, module);
        if (v === null) { ok = false; break; }
        const dark = invert ? v > t : v < t;
        if ((dark ? 1 : 0) !== bit) { ok = false; break; }
      }
      if (ok) return off;
    }
    return null;
  };

  for (const mc of candidates) {
    for (let f = 0.965; f <= 1.035; f += 0.005) {
      const modW = mc * f;
      const offHit = tryStructure(modW);
      if (offHit === null) continue;
      for (let df = -0.008; df <= 0.008; df += 0.002) {
        const m2 = modW * (1 + df);
        for (let off = offHit - 0.1 * narrow; off <= offHit + 0.1 * narrow; off += 0.04 * narrow) {
          const bits = oneDSampleModuleBits(lum, width, anchorX + off, m2, symbolBits, t, invert);
          if (!bits) continue;
          const content = parse(bits);
          if (content) return content;
        }
      }
    }
  }
  // fallback: wide coarse sweep with the run-based module estimate
  for (let f = 0.78; f <= 1.45; f += 0.025) {
    const modW = narrow * f;
    const offHit = tryStructure(modW);
    if (offHit === null) continue;
    for (let df = -0.02; df <= 0.02; df += 0.004) {
      const m2 = modW * (1 + df);
      for (let off = offHit - 0.12 * narrow; off <= offHit + 0.12 * narrow; off += 0.05 * narrow) {
        const bits = oneDSampleModuleBits(lum, width, anchorX + off, m2, symbolBits, t, invert);
        if (!bits) continue;
        const content = parse(bits);
        if (content) return content;
      }
    }
  }
  return null;
}

/**
 * Code 93 row decode (v23 — pure-JS fallback).
 *
 * zxing-js's Code93Reader fails on most clean Code 93 renders (verified against
 * every scale of bwip-js output), so this run-based decoder fills the gap. The
 * width table was derived mechanically from ZXing's CHARACTER_ENCODINGS and
 * cross-verified element-for-element against bwip-js's own code93_encs — two
 * independent battle-tested sources agree.
 *
 * Each character is 6 elements of 1-4 modules, always 9 modules total; the stop
 * pattern appends one extra 1-module bar. C and K check digits (mod 47) are
 * validated before any result is returned.
 */
const ONE_D_CODE93_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%abcd*';
const ONE_D_CODE93_WIDTHS: Record<string, string> = {
  '0': '131112', '1': '111213', '2': '111312', '3': '111411', '4': '121113',
  '5': '121212', '6': '121311', '7': '111114', '8': '131211', '9': '141111',
  A: '211113', B: '211212', C: '211311', D: '221112', E: '221211', F: '231111',
  G: '112113', H: '112212', I: '112311', J: '122112', K: '132111', L: '111123',
  M: '111222', N: '111321', O: '121122', P: '131121', Q: '212112', R: '212211',
  S: '211122', T: '211221', U: '221121', V: '222111', W: '112122', X: '112221',
  Y: '122121', Z: '123111', '-': '121131', '.': '311112', ' ': '311211',
  $: '321111', '/': '112131', '+': '113121', '%': '211131',
  a: '121221', b: '312111', c: '311121', d: '122211', '*': '111141',
};

/** Full-ASCII expansion — mirrors zxing-js Code93Reader.decodeExtended exactly. */
function oneDCode93Expand(raw: string): string | null {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c >= 'a' && c <= 'd') {
      if (i >= raw.length - 1) return null;
      const n = raw[++i];
      const code = n.charCodeAt(0);
      if (c === 'a') {
        // $A-$Z → 1..26
        if (n < 'A' || n > 'Z') return null;
        out += String.fromCharCode(code - 64);
      } else if (c === 'b') {
        // %A-%E → 27..31, %F-%J → ; <=> ?, %K-%O → [\]^_, %P-%T → {|}~DEL,
        // %U → NUL, %V → @, %W → `, %X-%Z → DEL
        if (n >= 'A' && n <= 'E') out += String.fromCharCode(code - 38);
        else if (n >= 'F' && n <= 'J') out += String.fromCharCode(code - 11);
        else if (n >= 'K' && n <= 'O') out += String.fromCharCode(code + 16);
        else if (n >= 'P' && n <= 'T') out += String.fromCharCode(code + 43);
        else if (n === 'U') out += '\0';
        else if (n === 'V') out += '@';
        else if (n === 'W') out += '`';
        else if (n >= 'X' && n <= 'Z') out += '\x7F';
        else return null;
      } else if (c === 'c') {
        // /A-/O → !..,  /Z → :
        if (n >= 'A' && n <= 'O') out += String.fromCharCode(code - 32);
        else if (n === 'Z') out += ':';
        else return null;
      } else {
        // +A-+Z → a-z
        if (n < 'A' || n > 'Z') return null;
        out += String.fromCharCode(code + 32);
      }
    } else {
      out += c;
    }
  }
  return out;
}

/** Decode a run-length sequence as Code 93. Returns expanded content. */
function oneDDecodeCode93Runs(runs: number[]): string | null {
  // minimum: start(6) + 1 data char(6) + C(6) + K(6) + stop(6) + final bar(1)
  if (runs.length < 13) return null;
  let narrow = Infinity;
  for (const r of runs) if (r < narrow) narrow = r;
  if (narrow < 0.5) return null;
  // frequency-refined module estimate (same technique as the Codabar decoder)
  const freq = new Map<number, number>();
  for (const r of runs) {
    if (r >= narrow * 0.7 && r <= narrow * 1.45) freq.set(r, (freq.get(r) || 0) + 1);
  }
  let bestN = narrow;
  let bestC = -1;
  for (const [v, c] of freq) if (c > bestC) { bestC = c; bestN = v; }
  narrow = bestN;

  const quant = (r: number): number | null => {
    const q = r / narrow;
    const w = Math.round(q);
    return w >= 1 && w <= 4 && Math.abs(q - w) <= 0.45 ? w : null;
  };

  const readChar = (pos: number): string | null => {
    if (pos + 6 > runs.length) return null;
    let key = '';
    let sum = 0;
    for (let k = 0; k < 6; k++) {
      const w = quant(runs[pos + k]);
      if (w === null) return null;
      key += w;
      sum += w;
    }
    if (Math.abs(sum - 9) > 1) return null; // every char encodes exactly 9 modules
    return ONE_D_CODE93_WIDTHS[key] ?? null;
  };

  // try each plausible start boundary (bars sit at even run indices)
  for (let s = 0; s <= 4; s += 2) {
    if (readChar(s) !== '*') continue;
    const chars: string[] = [];
    let pos = s + 6;
    let valid = false;
    while (pos + 7 <= runs.length) {
      const ch = readChar(pos);
      if (ch === null) break;
      if (ch === '*') {
        // stop char: must be followed by exactly one 1-module bar ending the symbol
        const finalBar = quant(runs[pos + 6]);
        if (finalBar !== null && finalBar <= 2 && (pos + 7 === runs.length || pos + 8 === runs.length)) {
          valid = true;
        }
        break;
      }
      chars.push(ch);
      pos += 6;
      if (chars.length > 48) break; // sane length guard
    }
    if (!valid || chars.length < 3) continue; // at least 1 data char + C + K

    // validate C and K (mod 47) over the RAW alphabet values
    const cChar = chars[chars.length - 2];
    const kChar = chars[chars.length - 1];
    const vals = chars.slice(0, chars.length - 2).map(d => ONE_D_CODE93_ALPHABET.indexOf(d));
    if (vals.some(v => v < 0)) continue;
    const cVal = ONE_D_CODE93_ALPHABET.indexOf(cChar);
    const kVal = ONE_D_CODE93_ALPHABET.indexOf(kChar);
    if (cVal < 0 || kVal < 0) continue;
    let cSum = 0;
    for (let i = 0; i < vals.length; i++) cSum += vals[vals.length - 1 - i] * (i + 1);
    if (cSum % 47 !== cVal) continue;
    const kSeq = [...vals, cVal];
    let kSum = 0;
    for (let i = 0; i < kSeq.length; i++) kSum += kSeq[kSeq.length - 1 - i] * (i + 1);
    if (kSum % 47 !== kVal) continue;

    const expanded = oneDCode93Expand(chars.slice(0, chars.length - 2).join(''));
    if (expanded === null) continue;
    return expanded;
  }
  return null;
}

/**
 * Stage 1c driver — scans rows across the symbol body, votes across rows and
 * requires 2 agreeing checksum-valid rows (or one when the budget ran out).
 * Decodes UPC-E + Codabar + Code 93 (broken in zxing-js) and EAN-13/EAN-8/UPC-A
 * as an insurance path when ZXing is unavailable.
 */
function oneDDecode1DFallback(data: Uint8ClampedArray, width: number, height: number): { content: string; format: string } | null {
  const start = Math.round(height * 0.2);
  const end = Math.round(height * 0.8);
  const step = Math.max(1, Math.round((end - start) / 12));
  const votes = new Map<string, number>();
  const budget = { probes: 24000 };
  const vote = (format: string, content: string) => {
    const key = format + ':' + content;
    votes.set(key, (votes.get(key) || 0) + 1);
  };

  const bestVote = (): { content: string; format: string } | null => {
    let best: { key: string; count: number } | null = null;
    for (const [key, count] of votes) {
      if (!best || count > best.count) best = { key, count };
    }
    if (!best) return null;
    const idx = best.key.indexOf(':');
    return { format: best.key.slice(0, idx), content: best.key.slice(idx + 1) };
  };

  const runRows = (inverts: boolean[]): { content: string; format: string } | null => {
    for (let y = start; y <= end; y += step) {
      const lum = oneDRowLuminance(data, width, y);
      const t = oneDRowThreshold(lum, width);
      if (t === null) continue;
      for (const invert of inverts) {
        const ext = oneDExtractRuns(lum, width, invert, t);
        if (!ext) continue;
        const cab = oneDDecodeCodabarRuns(ext.runs);
        if (cab) vote('CODABAR', cab);
        const c93 = oneDDecodeCode93Runs(ext.runs);
        if (c93) vote('CODE_93', c93);
        let narrow = Infinity;
        for (const r of ext.runs) if (r < narrow) narrow = r;
        const anchors: number[] = [];
        let e = ext.startX;
        for (let i = 0; i < Math.min(ext.runs.length, 10); i++) {
          if (i % 2 === 0) anchors.push(e);
          e += ext.runs[i];
        }
        let lastBarStart = ext.startX;
        for (let i = 0; i < ext.runs.length - 1; i++) lastBarStart += ext.runs[i];
        for (const ax of anchors.slice(0, 2)) {
          const e13 = oneDGridDecode(lum, width, t, ax, narrow, 95, oneDParseEan13, invert, budget, lastBarStart);
          if (e13) vote('EAN_13', e13);
          const e8 = oneDGridDecode(lum, width, t, ax, narrow, 67, oneDParseEan8, invert, budget, lastBarStart);
          if (e8) vote('EAN_8', e8);
          const ue = oneDGridDecode(lum, width, t, ax, narrow, 51, oneDParseUpcE, invert, budget, lastBarStart);
          if (ue) vote('UPC_E', ue);
          if (e13 || e8 || ue) break;
        }
      }
      // early exit once a checksum-valid result is confirmed by 2+ rows
      for (const [, count] of votes) {
        if (count >= 2) return bestVote();
      }
    }
    return null;
  };

  const first = runRows([false]);
  if (first) return first;
  if (budget.probes > 6000) {
    const second = runRows([true]);
    if (second) return second;
  }
  return bestVote();
}

/** Codabar regeneration requires start/stop chars (A–D) — add standard A…B. */
export function oneDNormalizeCodabarContent(content: string): string {
  return /^[A-D]/.test(content) ? content : 'A' + content + 'B';
}

/** 3×3 unsharp sharpen on luminance (5c − n−s−e−w), written back as gray RGBA. */
function oneDSharpenImageData(src: ImageData): ImageData {
  const w = src.width;
  const h = src.height;
  const data = src.data;
  const lum = new Float32Array(w * h);
  for (let i = 0, j = 0; j < w * h; i += 4, j++) {
    lum[j] = data[i + 3] === 0 ? 255 : data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const j = y * w + x;
      const c = lum[j];
      const n = y > 0 ? lum[j - w] : c;
      const s = y < h - 1 ? lum[j + w] : c;
      const e = x > 0 ? lum[j - 1] : c;
      const wv = x < w - 1 ? lum[j + 1] : c;
      const v = Math.max(0, Math.min(255, 5 * c - n - s - e - wv));
      const i = j * 4;
      out[i] = out[i + 1] = out[i + 2] = v;
      out[i + 3] = 255;
    }
  }
  return new ImageData(out, w, h);
}

/** Compact ZXing retry on a prepared ImageData (used by the sharpen pass). */
async function oneDZxingRetryDecode(data: Uint8ClampedArray, width: number, height: number): Promise<{ content: string; format: string } | null> {
  try {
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

    class RetryRGBALuminanceSource extends LuminanceSource {
      private luminances: Uint8ClampedArray;
      constructor(rgba: Uint8ClampedArray, w: number, h: number) {
        super(w, h);
        this.luminances = new Uint8ClampedArray(w * h);
        const size = w * h;
        for (let i = 0, j = 0; i < rgba.length && j < size; i += 4, j++) {
          const a = rgba[i + 3];
          this.luminances[j] = a === 0 ? 255 : (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
        }
      }
      getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
        if (y < 0 || y >= this.getHeight()) throw new Error('Row outside image: ' + y);
        const w = this.getWidth();
        if (!row || row.length < w) row = new Uint8ClampedArray(w);
        const start = y * w;
        for (let i = 0; i < w; i++) row[i] = this.luminances[start + i];
        return row;
      }
      getMatrix(): Uint8ClampedArray { return this.luminances; }
      isCropSupported(): boolean { return true; }
      crop(): LuminanceSource { return this; }
      invert(): LuminanceSource { return new InvertedLuminanceSource(this); }
    }

    const source = new RetryRGBALuminanceSource(data, width, height);
    const allFormats = Object.keys(BarcodeFormat)
      .filter((k) => isNaN(Number(k)))
      .map((k) => (BarcodeFormat as unknown as Record<string, number>)[k]);
    for (const { inv, hybrid } of [
      { inv: false, hybrid: true },
      { inv: true, hybrid: true },
      { inv: false, hybrid: false },
      { inv: true, hybrid: false },
    ]) {
      try {
        const lumSource = inv ? new InvertedLuminanceSource(source) : source;
        const binarizer = hybrid ? new HybridBinarizer(lumSource) : new GlobalHistogramBinarizer(lumSource);
        const bitmap = new BinaryBitmap(binarizer);
        const reader = new MultiFormatReader();
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, allFormats);
        hints.set(DecodeHintType.TRY_HARDER, true);
        reader.setHints(hints);
        const result = reader.decode(bitmap);
        if (result?.getText()) {
          const fmt = (BarcodeFormat as unknown as Record<number, string>)[result.getBarcodeFormat()] ?? 'UNKNOWN';
          return { content: result.getText(), format: fmt };
        }
      } catch {
        // Try next combination
      }
    }
  } catch {
    // ZXing unavailable — the 1D fallback below still covers EAN/UPC/Codabar
  }
  return null;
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
  // v22: the 2048px RGBA raster is computed ONCE and shared with Stage 1c.
  let scanData: ImageData | null = null;
  try {
    scanData = downscaleForScan(img, 2048);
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

  // ── Stage 1c: Pure-JS 1D row decoders (UPC-E, Codabar, EAN insurance) ──
  // Decodes symbologies the ZXing port cannot (UPC-E, Codabar) and provides
  // an EAN/UPC-A insurance path for browsers where ZXing fails to load.
  // v22: reuses the Stage 1 raster (no second 2048px downscale).
  try {
    const fd = scanData ?? downscaleForScan(img, 2048);
    if (fd) {
      const fallback = oneDDecode1DFallback(fd.data, fd.width, fd.height);
      if (fallback) {
        logger.info('barcode-enhancer', `1D fallback decode succeeded (${fallback.format}) in ${Math.round(performance.now() - startTime)}ms`);
        return fallback;
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', '1D fallback decode failed', err);
  }

  // ── Stage 1d: Sharpened retry (rescues blurry photo uploads) ──
  // A 3×3 unsharp pass restores bar-edge contrast enough for ZXing and the
  // 1D fallback to read images that fail all previous stages.
  try {
    const fd2 = downscaleForScan(img, 1600);
    if (fd2) {
      const sharpened = oneDSharpenImageData(fd2);
      const retry = (await oneDZxingRetryDecode(sharpened.data, sharpened.width, sharpened.height))
        ?? oneDDecode1DFallback(sharpened.data, sharpened.width, sharpened.height);
      if (retry) {
        logger.info('barcode-enhancer', `Sharpened retry decode succeeded (${retry.format}) in ${Math.round(performance.now() - startTime)}ms`);
        return retry;
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'Sharpened retry decode failed', err);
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
 * v22: cached for 60s — a 2048×2048 probe canvas on every item was wasteful
 * during bulk processing on Firefox/Safari.
 */
let _memPressureCache: { value: boolean; at: number } | null = null;
function estimateMemoryPressure(): boolean {
  if (_memPressureCache && (Date.now() - _memPressureCache.at) < 60_000) {
    return _memPressureCache.value;
  }
  let value = false;
  try {
    const start = performance.now();
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');
    if (!ctx) value = true;
    else {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 2048, 2048);
      value = (performance.now() - start) > 100;
    }
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    value = true;
  }
  _memPressureCache = { value, at: Date.now() };
  return value;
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
  backgroundColor: string = '#FFFFFF',
  enableSharpen: boolean = false
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean; upscaled: boolean }> {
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

      const result = await new Promise<{ blob: Blob; width: number; height: number; quietZoneAdded: boolean; upscaled: boolean }>((resolve, reject) => {
        // v23 AUDIT FIX: the timeout path previously left the message handler
        // attached — one leaked listener per timed-out item during long bulk
        // runs. Every exit path now detaches it.
        const timeout = setTimeout(() => {
          worker.removeEventListener('message', handler);
          reject(new Error('Worker timeout (30s)'));
        }, 30000);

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
          sharpen: enableSharpen,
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
      // Worker failed — fall back to main thread
    }
  }

  // Main-thread fallback
  return await processImageMainThread(dataUrl, enableBW, enableQuietZone, enableUpscale, targetWidth, targetHeight, foregroundColor, backgroundColor, enableSharpen);
}

/** Main-thread fallback for Upscale + Sharpen + Contrast forcing + Quiet Zone */
async function processImageMainThread(
  dataUrl: string,
  enableBW: boolean,
  enableQuietZone: boolean,
  enableUpscale: boolean = false,
  targetWidth: number = 0,
  targetHeight: number = 0,
  foregroundColor: string = '#000000',
  backgroundColor: string = '#FFFFFF',
  enableSharpen: boolean = false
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

  // v22: color-preserving sharpen (Sharpen / All modes) — after upscale, before quiet zone
  if (enableSharpen) {
    const imageData = ctx.getImageData(0, 0, w, h);
    sharpenImage(imageData, 0.6);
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
      // v22: Repair mode respects the user-selected ECC level. Selecting the
      // Repair type in the UI auto-sets ECC to H (the documented default), but
      // the ECC buttons keep real, immediate effect afterwards.
      const effectiveECC = store.errorCorrection;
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
    // - sharpen: nearest-neighbor upscale + color-preserving unsharp (v22 — real sharpening)
    // - upscale: nearest-neighbor upscale ONLY (preserves original colors)
    // - all:     nearest-neighbor upscale + sharpen + quiet zone (preserves original colors)
    // - repair:  Regenerate from decoded content with the selected ECC
    const enhType = store.enhancementType;
    const shouldForceBW = false; // v20: NEVER force colors — preserve original exactly
    const shouldSharpen = enhType === 'sharpen' || enhType === 'all'; // v22: real sharpening
    // v23 AUDIT FIX: 'png-transparent' removed from the quiet-zone list — the
    // injector paints an opaque background, which destroyed the alpha channel
    // the Transparent PNG format promises. Quiet zone applies to opaque
    // raster outputs only; transparent output keeps its original alpha.
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp'].includes(store.outputFormat);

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
        logger.info('qr-processing', `v22 Sending to worker: forceBW=${shouldForceBW}, quietZone=${shouldInjectQuietZone}, upscale=${shouldUpscale} target=${upscaleTargetW}×${upscaleTargetH}, sharpen=${shouldSharpen}`);
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH,
          store.foregroundColor, store.backgroundColor,
          shouldSharpen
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
    // v23 AUDIT FIX: track the item created by THIS invocation. The old catch
    // handler grabbed items[items.length - 1] — when an upload failed BEFORE
    // addItem ran (corrupt/unsupported file), it wrongly flagged the previous
    // unrelated item as errored.
    let currentItemId: string | null = null;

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
      currentItemId = id;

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
      const itemId = currentItemId;
      if (itemId) {
        useConverterStore.getState().updateItem(itemId, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Processing failed.',
        });
      } else {
        // v23 AUDIT FIX: no item exists yet — the image itself failed to load
        // (corrupt/unsupported bytes). Previously this failure was SILENT:
        // no item, no toast — the file just vanished. Surface it.
        toast.error(`Could not read ${file.name}`, { description: 'The file appears to be corrupted or is not a readable image.' });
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
      // v23 AUDIT FIX: per-file item tracking — see single-file path comment.
      let currentItemId: string | null = null;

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
        currentItemId = id;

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
        const itemId = currentItemId;
        if (itemId) {
          useConverterStore.getState().updateItem(itemId, {
            status: 'error',
            error: err instanceof Error ? err.message : 'Processing failed.',
          });
        } else {
          // v23 AUDIT FIX: silent-failure guard — see single-file path comment.
          toast.error(`Could not read ${file.name}`, { description: 'The file appears to be corrupted or is not a readable image.' });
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
      // v22: Repair mode respects the user-selected ECC level (UI auto-sets H on type click)
      const sEffectiveECC = store.errorCorrection;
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
    const shouldSharpen = enhType === 'sharpen' || enhType === 'all'; // v22: real sharpening
    // v23: 'png-transparent' excluded — see convertItemToHQ (alpha preservation)
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp'].includes(store.outputFormat);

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
        logger.info('qr-processing', `v22 Regen worker: forceBW=${shouldForceBW}, quietZone=${shouldInjectQuietZone}, upscale=${shouldUpscale} target=${upscaleTargetW}×${upscaleTargetH}, sharpen=${shouldSharpen}`);
        const processed = await processImageThroughWorker(
          finalDataUrl, workerId,
          shouldForceBW, shouldInjectQuietZone,
          shouldUpscale, upscaleTargetW, upscaleTargetH,
          store.foregroundColor, store.backgroundColor,
          shouldSharpen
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
  // v23 AUDIT FIX (accuracy): when the original File blob has TTL-expired but
  // the canvas-rendered data-URL side table still holds the image, use it —
  // previously this returned null and the download silently fell through to
  // content regeneration (a visually DIFFERENT barcode).
  const fallbackDataUrl = originalBlob ? null : getOriginalDataUrl(id);
  if (!originalBlob && !fallbackDataUrl) {
    logger.warn('qr-processing', `v21 reEnhanceOriginal: original blob GC'd for item ${id}`);
    return null;
  }

  // Load the original blob into an Image
  const blobUrl = originalBlob ? URL.createObjectURL(originalBlob) : null;
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load original blob for re-enhancement'));
      img.src = blobUrl ?? (fallbackDataUrl as string);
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
    const shouldSharpen = enhType === 'sharpen' || enhType === 'all'; // v22: real sharpening
    // v23: 'png-transparent' excluded — see convertItemToHQ (alpha preservation)
    const shouldInjectQuietZone = (enhType === 'all' || isRepairMode) && ['png', 'jpg', 'webp'].includes(store.outputFormat);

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
      if (originalBlob) return originalBlob;
      // v23: blob expired but the rendered data URL exists — materialize it
      try {
        return await (await fetch(fallbackDataUrl as string)).blob();
      } catch {
        return null;
      }
    }

    // Send to worker for enhancement
    const workerId = `rehance-${id}-${Date.now()}`;
    logger.info('qr-processing', `v22 reEnhanceOriginal: ${item.originalWidth}×${item.originalHeight} → ${upscaleTargetW}×${upscaleTargetH}, sharpen=${shouldSharpen}`);
    const processed = await processImageThroughWorker(
      finalDataUrl, workerId,
      shouldForceBW, shouldInjectQuietZone,
      shouldUpscale, upscaleTargetW, upscaleTargetH,
      store.foregroundColor, store.backgroundColor,
      shouldSharpen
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
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  }
}
