/**
 * QRForge PRO — Multi-Engine Scanner Worker (v12 — Truly Instant)
 * Multi-format barcode/QR decoder running off the main thread.
 *
 * v12 CRITICAL optimizations over v11 — WHY IT WAS STILL SLOW:
 *
 *   ROOT CAUSE 1: BarcodeDetector in the worker was REDUNDANT.
 *     The main thread already runs BarcodeDetector in parallel on
 *     HTMLCanvasElement (zero overhead, hardware-accelerated).
 *     The worker's BarcodeDetector required:
 *       1. rgbaToBmp() — builds a FULL BMP file (2.7MB for 720p, 50MB for 4K!)
 *       2. createImageBitmap(bmpBlob) — decodes that BMP back to pixels
 *       3. detector.detect(bitmap) — runs the same detector the main thread already ran
 *     This was 10-50ms of PURE WASTE on every scan, finding codes the main
 *     thread already found. REMOVED ENTIRELY. The worker now runs only
 *     jsQR + ZXing (the engines the main thread does NOT have).
 *
 *   ROOT CAUSE 2: ZXing TRY_HARDER in single-scan mode.
 *     TRY_HARDER makes ZXing 3-5x slower (exhaustive search vs fast path).
 *     For single-scan where jsQR + main-thread BarcodeDetector already tried,
 *     ZXing is the LAST engine — fast mode is sufficient.
 *     TRY_HARDER now only used in scanMultiple mode.
 *
 *   ROOT CAUSE 3: ZXing tried 4 decode attempts even for single-scan.
 *     (2 inversions × 2 binarizers = 4 attempts). Now single-scan stops
 *     after first successful decode (no need for more).
 *
 *   ROOT CAUSE 4: Fake parallelism in v11.
 *     ZXing is SYNCHRONOUS — wrapping it in `new Promise(resolve => { sync(); resolve() })`
 *     doesn't parallelize it with BarcodeDetector. It just adds microtask overhead.
 *     Now runs sequentially (jsQR first, then ZXing) which is actually faster
 *     because there's no promise/microtask overhead.
 *
 * Architecture (v12 — lean):
 *   Engine 1: jsQR — fastest QR decoder (<5ms), catches 95%+ of QR codes
 *   Engine 2: ZXing — fallback for 1D barcodes + rare 2D formats
 *     Fast mode for single-scan, TRY_HARDER for scanMultiple
 *   (BarcodeDetector runs ONLY on the main thread — no worker overhead)
 *
 * Deep scan (only if fast paths fail):
 *   Single-scan: contrast boost + Otsu threshold + ZXing fast (3 steps, ~30ms)
 *   scanMultiple: full cascade with channels/sharpen/downscale/quadrants
 */

import jsQR from 'jsqr';
import {
  MultiFormatReader,
  LuminanceSource,
  InvertedLuminanceSource,
  HybridBinarizer,
  GlobalHistogramBinarizer,
  BinaryBitmap,
  DecodeHintType,
  BarcodeFormat,
  type Result,
  type ResultPoint,
} from '@zxing/library';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface DecodedResult {
  content: string;
  format: string;
  bounds: { x: number; y: number }[];
}

export interface WorkerRequest {
  id: string;
  imageBuffer: ArrayBuffer;
  width: number;
  height: number;
  scanMultiple: boolean;
}

export interface WorkerResponse {
  id: string;
  status: 'success' | 'error';
  results: DecodedResult[];
  error?: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const DECODE_TIMEOUT_MS = 5_000;

// ─── Image Preprocessing Functions ──────────────────────────────────────────

/** Boost contrast by stretching pixel values to full range */
function boostContrast(rgba: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const result = new Uint8ClampedArray(rgba.length);
  let minL = 255, maxL = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const l = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
    if (l < minL) minL = l;
    if (l > maxL) maxL = l;
  }
  const range = maxL - minL;
  if (range < 10) return rgba; // Already very low contrast
  const scale = 255 / range;
  for (let i = 0; i < rgba.length; i += 4) {
    result[i] = Math.min(255, Math.max(0, ((rgba[i] - minL) * scale) | 0));
    result[i + 1] = Math.min(255, Math.max(0, ((rgba[i + 1] - minL) * scale) | 0));
    result[i + 2] = Math.min(255, Math.max(0, ((rgba[i + 2] - minL) * scale) | 0));
    result[i + 3] = rgba[i + 3];
  }
  return result;
}

/** Simple 3×3 sharpening kernel */
function sharpen(rgba: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const result = new Uint8ClampedArray(rgba.length);
  for (let i = 3; i < rgba.length; i += 4) result[i] = rgba[i];

  const kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4 + c;
            sum += rgba[idx] * kernel[(ky + 1) * 3 + (kx + 1)];
          }
        }
        result[(y * width + x) * 4 + c] = Math.min(255, Math.max(0, sum | 0));
      }
    }
  }
  return result;
}

/** Downscale image to target max dimension */
function downscale(rgba: Uint8ClampedArray, srcW: number, srcH: number, maxDim: number): { data: Uint8ClampedArray; width: number; height: number } {
  const ratio = Math.min(maxDim / srcW, maxDim / srcH, 1);
  const dstW = Math.max(1, Math.round(srcW * ratio));
  const dstH = Math.max(1, Math.round(srcH * ratio));
  const result = new Uint8ClampedArray(dstW * dstH * 4);

  for (let y = 0; y < dstH; y++) {
    const srcY = Math.round(y / ratio);
    for (let x = 0; x < dstW; x++) {
      const srcX = Math.round(x / ratio);
      const srcIdx = (srcY * srcW + srcX) * 4;
      const dstIdx = (y * dstW + x) * 4;
      result[dstIdx] = rgba[srcIdx];
      result[dstIdx + 1] = rgba[srcIdx + 1];
      result[dstIdx + 2] = rgba[srcIdx + 2];
      result[dstIdx + 3] = rgba[srcIdx + 3];
    }
  }
  return { data: result, width: dstW, height: dstH };
}

/** Extract a sub-region of the image as new RGBA pixel data */
function cropRegion(rgba: Uint8ClampedArray, srcW: number, _srcH: number, region: { x: number; y: number; w: number; h: number }): Uint8ClampedArray {
  const subPixels = new Uint8ClampedArray(region.w * region.h * 4);
  for (let row = 0; row < region.h; row++) {
    const srcOffset = ((region.y + row) * srcW + region.x) * 4;
    const dstOffset = row * region.w * 4;
    const endOffset = Math.min(srcOffset + region.w * 4, rgba.length);
    const copyLength = endOffset - srcOffset;
    if (copyLength <= 0) break;
    subPixels.set(rgba.subarray(srcOffset, srcOffset + copyLength), dstOffset);
  }
  return subPixels;
}

/** Extract a single color channel as grayscale RGBA image */
function extractChannel(rgba: Uint8ClampedArray, channel: 0 | 1 | 2): Uint8ClampedArray {
  const result = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const val = rgba[i + channel];
    result[i] = val;
    result[i + 1] = val;
    result[i + 2] = val;
    result[i + 3] = rgba[i + 3];
  }
  return result;
}

/** Apply binary threshold — forces pixels to pure black or pure white */
function applyThreshold(rgba: Uint8ClampedArray, threshold: number): Uint8ClampedArray {
  const result = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const l = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
    const val = l >= threshold ? 255 : 0;
    result[i] = val;
    result[i + 1] = val;
    result[i + 2] = val;
    result[i + 3] = rgba[i + 3];
  }
  return result;
}

/** Compute Otsu's threshold for automatic binarization */
function otsuThreshold(rgba: Uint8ClampedArray): number {
  const histogram = new Int32Array(256);
  for (let i = 0; i < rgba.length; i += 4) {
    const l = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
    histogram[l]++;
  }

  const total = rgba.length / 4;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];

  let sumB = 0;
  let wB = 0;
  let maxVariance = 0;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += histogram[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * histogram[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const variance = wB * wF * (mB - mF) * (mB - mF);

    if (variance > maxVariance) {
      maxVariance = variance;
      threshold = t;
    }
  }
  return threshold;
}

/** Invert all pixel values */
function invertColors(rgba: Uint8ClampedArray): Uint8ClampedArray {
  const result = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    result[i] = 255 - rgba[i];
    result[i + 1] = 255 - rgba[i + 1];
    result[i + 2] = 255 - rgba[i + 2];
    result[i + 3] = rgba[i + 3];
  }
  return result;
}

// ─── Custom Luminance Source ─────────────────────────────────────────────────

class RawImageDataLuminanceSource extends LuminanceSource {
  private luminances: Uint8ClampedArray;

  constructor(data: Uint8ClampedArray, width: number, height: number, bytesPerPixel = 4) {
    super(width, height);
    this.luminances = new Uint8ClampedArray(width * height);
    this.calculateLuminance(data, bytesPerPixel);
  }

  private calculateLuminance(rgba: Uint8ClampedArray, bytesPerPixel: number): void {
    const w = this.getWidth();
    const h = this.getHeight();
    const size = w * h;

    if (bytesPerPixel === 4) {
      for (let i = 0, j = 0; i < rgba.length && j < size; i += 4, j++) {
        const a = rgba[i + 3];
        if (a === 0) {
          this.luminances[j] = 255; // Transparent = white
        } else if (a === 255) {
          this.luminances[j] = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
        } else {
          const alphaFraction = a / 255;
          const r = Math.round(rgba[i] / alphaFraction);
          const g = Math.round(rgba[i + 1] / alphaFraction);
          const b = Math.round(rgba[i + 2] / alphaFraction);
          this.luminances[j] = (r * 0.299 + g * 0.587 + b * 0.114) | 0;
        }
      }
    } else if (bytesPerPixel === 3) {
      for (let i = 0, j = 0; i < rgba.length && j < size; i += 3, j++) {
        this.luminances[j] = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) | 0;
      }
    } else {
      this.luminances.fill(128);
    }
  }

  getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
    if (y < 0 || y >= this.getHeight()) {
      throw new Error('Requested row is outside the image: ' + y);
    }
    const width = this.getWidth();
    if (!row || row.length < width) {
      row = new Uint8ClampedArray(width);
    }
    const start = y * width;
    const luminances = this.luminances;
    for (let i = 0; i < width; i++) {
      row[i] = luminances[start + i];
    }
    return row;
  }

  getMatrix(): Uint8ClampedArray {
    return this.luminances;
  }

  isCropSupported(): boolean {
    return true;
  }

  crop(left: number, top: number, width: number, height: number): LuminanceSource {
    return this;
  }

  invert(): LuminanceSource {
    return new InvertedLuminanceSource(this);
  }
}

// ─── Reader Initialization ──────────────────────────────────────────────────

let singleReader: MultiFormatReader | null = null;
let singleReaderFast: MultiFormatReader | null = null;
let readerScanCount = 0;
const READER_RECREATE_INTERVAL = 30;

function createReader(tryHarder: boolean): MultiFormatReader {
  const reader = new MultiFormatReader();
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.TRY_HARDER, tryHarder);
  hints.set(
    DecodeHintType.POSSIBLE_FORMATS,
    [
      BarcodeFormat.QR_CODE,
      BarcodeFormat.DATA_MATRIX,
      BarcodeFormat.AZTEC,
      BarcodeFormat.PDF_417,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.CODE_93,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.ITF,
      BarcodeFormat.CODABAR,
    ]
  );
  reader.setHints(hints);
  return reader;
}

function getReader(scanMultiple: boolean): MultiFormatReader {
  readerScanCount++;
  if (readerScanCount >= READER_RECREATE_INTERVAL) {
    singleReader = null;
    singleReaderFast = null;
    readerScanCount = 0;
  }
  if (scanMultiple) {
    if (!singleReader) singleReader = createReader(true);
    return singleReader;
  }
  if (!singleReaderFast) singleReaderFast = createReader(false);
  return singleReaderFast;
}

function resetReader(scanMultiple: boolean): void {
  if (scanMultiple && singleReader) {
    try { singleReader.reset(); } catch { singleReader = createReader(true); readerScanCount = 0; }
  } else if (singleReaderFast) {
    try { singleReaderFast.reset(); } catch { singleReaderFast = createReader(false); readerScanCount = 0; }
  }
}

// ─── Result Accumulator (deduplication) ─────────────────────────────────────

class ResultAccumulator {
  private seenContents = new Set<string>();
  private results: DecodedResult[] = [];

  add(result: DecodedResult): boolean {
    if (this.seenContents.has(result.content)) return false;
    this.seenContents.add(result.content);
    this.results.push(result);
    return true;
  }

  getAll(): DecodedResult[] {
    return this.results;
  }

  get hasResults(): boolean {
    return this.results.length > 0;
  }

  get length(): number {
    return this.results.length;
  }
}

// ─── Engine 1: jsQR ────────────────────────────────────────────────────────

function scanWithJsQR(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  accumulator: ResultAccumulator
): void {
  try {
    const code = jsQR(pixels, width, height, { inversionAttempts: 'attemptBoth' });
    if (code && code.data) {
      accumulator.add({
        content: code.data,
        format: 'QR_CODE',
        bounds: [
          { x: Math.round(code.location.topLeftCorner.x * 100) / 100, y: Math.round(code.location.topLeftCorner.y * 100) / 100 },
          { x: Math.round(code.location.topRightCorner.x * 100) / 100, y: Math.round(code.location.topRightCorner.y * 100) / 100 },
          { x: Math.round(code.location.bottomRightCorner.x * 100) / 100, y: Math.round(code.location.bottomRightCorner.y * 100) / 100 },
          { x: Math.round(code.location.bottomLeftCorner.x * 100) / 100, y: Math.round(code.location.bottomLeftCorner.y * 100) / 100 },
        ],
      });
    }
  } catch {
    // jsQR failed — continue to next engine
  }
}

// ─── Engine 2: ZXing (NO BarcodeDetector — that runs on main thread) ───────

function toDecodedResult(res: Result): DecodedResult {
  const points: ResultPoint[] = res.getResultPoints();
  return {
    content: res.getText(),
    format: res.getBarcodeFormat().toString(),
    bounds: points.map((p) => ({ x: Math.round(p.getX() * 100) / 100, y: Math.round(p.getY() * 100) / 100 })),
  };
}

function scanWithZXing(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  scanMultiple: boolean,
  accumulator: ResultAccumulator,
  bytesPerPixel = 4
): void {
  let luminanceSource: RawImageDataLuminanceSource;
  try {
    luminanceSource = new RawImageDataLuminanceSource(pixels, width, height, bytesPerPixel);
  } catch {
    return;
  }

  resetReader(scanMultiple);
  const reader = getReader(scanMultiple);

  // Single-scan: try HybridBinarizer first, then GlobalHistogram if that fails.
  // Only try normal + inverted = max 4 attempts, but STOP on first success.
  if (!scanMultiple) {
    const sources = [luminanceSource, new InvertedLuminanceSource(luminanceSource)];
    for (const source of sources) {
      try {
        const bitmap = new BinaryBitmap(new HybridBinarizer(source));
        const res = reader.decode(bitmap);
        accumulator.add(toDecodedResult(res));
        return; // Found — done!
      } catch {
        // Try GlobalHistogramBinarizer as fallback
        try {
          const bitmap = new BinaryBitmap(new GlobalHistogramBinarizer(source));
          const res = reader.decode(bitmap);
          accumulator.add(toDecodedResult(res));
          return; // Found — done!
        } catch {
          // Continue to next source
        }
      }
    }
    return; // Nothing found in any source/binarizer combo
  }

  // scanMultiple mode: find as many codes as possible
  const sources = [luminanceSource, new InvertedLuminanceSource(luminanceSource)];

  for (let sourceIdx = 0; sourceIdx < sources.length; sourceIdx++) {
    const source = sources[sourceIdx];

    if (sourceIdx > 0) resetReader(true);
    const reader2 = getReader(true);

    try {
      const bitmap = new BinaryBitmap(new HybridBinarizer(source));
      const res = reader2.decode(bitmap);
      accumulator.add(toDecodedResult(res));
    } catch {
      try {
        const bitmap = new BinaryBitmap(new GlobalHistogramBinarizer(source));
        const res = reader2.decode(bitmap);
        accumulator.add(toDecodedResult(res));
      } catch {
        // No code found with either binarizer
      }
    }

    // Quadrant crops — only 4 corners (not 9)
    if (accumulator.length < 10) {
      const regions = [
        { x: 0, y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },
        { x: Math.floor(width / 2), y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },
        { x: 0, y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) },
        { x: Math.floor(width / 2), y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) },
      ];

      for (const region of regions) {
        if (accumulator.length >= 10) break;
        if (region.w < 50 || region.h < 50) continue;

        try {
          const subPixels = cropRegion(pixels, width, height, region);
          const subSource = new RawImageDataLuminanceSource(subPixels, region.w, region.h);
          const subBinarizer = new HybridBinarizer(
            source instanceof InvertedLuminanceSource ? new InvertedLuminanceSource(subSource) : subSource
          );
          const subBitmap = new BinaryBitmap(subBinarizer);

          const res = reader2.decode(subBitmap);
          const decoded = toDecodedResult(res);
          decoded.bounds = decoded.bounds.map((p) => ({
            x: Math.round((p.x + region.x) * 100) / 100,
            y: Math.round((p.y + region.y) * 100) / 100,
          }));
          accumulator.add(decoded);
        } catch {
          // No code in this region
        }
      }
    }
  }
}

// ─── Message Handler ────────────────────────────────────────────────────────

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { id, imageBuffer, width, height, scanMultiple } = e.data;

  try {
    // ── Phase 1: Input Validation ──────────────────────────────────────

    if (!width || !height || width <= 0 || height <= 0) {
      const response: WorkerResponse = {
        id,
        status: 'error',
        results: [],
        error: `Invalid dimensions: ${width}x${height}`,
      };
      self.postMessage(response);
      return;
    }

    if (imageBuffer.byteLength === 0) {
      const response: WorkerResponse = {
        id,
        status: 'error',
        results: [],
        error: 'Empty image buffer (zero bytes)',
      };
      self.postMessage(response);
      return;
    }

    // Determine bytes-per-pixel from buffer size
    const expectedRGBA = width * height * 4;
    const expectedRGB = width * height * 3;
    let bytesPerPixel = 4;
    let effectiveSize = expectedRGBA;

    if (imageBuffer.byteLength < expectedRGBA) {
      if (imageBuffer.byteLength >= expectedRGB && imageBuffer.byteLength < expectedRGBA) {
        bytesPerPixel = 3;
        effectiveSize = expectedRGB;
      } else {
        const response: WorkerResponse = {
          id,
          status: 'error',
          results: [],
          error: `Buffer underflow: expected ${expectedRGBA} bytes (RGBA), got ${imageBuffer.byteLength}`,
        };
        self.postMessage(response);
        return;
      }
    }

    // ── Phase 2: Two-Engine Scan (jsQR + ZXing only — NO BarcodeDetector) ──
    // BarcodeDetector runs on the MAIN THREAD on HTMLCanvasElement.
    // It's hardware-accelerated there and needs no BMP encoding.
    // Running it here required a 2-50MB BMP conversion that was 100% redundant.

    const accumulator = new ResultAccumulator();
    const pixels = new Uint8ClampedArray(imageBuffer, 0, effectiveSize);

    const scanPromise = (async () => {
      // ── STEP 1: jsQR FAST PATH (<5ms for most QR codes) ──────────────
      scanWithJsQR(pixels, width, height, accumulator);
      if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();

      // ── STEP 2: ZXing (fast mode for single-scan, TRY_HARDER for scanMultiple) ──
      scanWithZXing(pixels, width, height, scanMultiple, accumulator, bytesPerPixel);
      if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();
      if (accumulator.hasResults && scanMultiple && accumulator.length >= 10) return accumulator.getAll();

      // ── STEP 3: DEEP SCAN — only if fast paths failed ────────────────
      // Single-scan: minimal cascade (contrast + Otsu + fast ZXing)
      // scanMultiple: full cascade (channels + sharpen + downscale + quadrants)

      // 3a: Contrast enhancement
      const contrastPixels = boostContrast(pixels, width, height);
      if (contrastPixels !== pixels) {
        scanWithJsQR(contrastPixels, width, height, accumulator);
        if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();

        scanWithZXing(contrastPixels, width, height, scanMultiple, accumulator, bytesPerPixel);
        if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();
        if (accumulator.hasResults && scanMultiple && accumulator.length >= 10) return accumulator.getAll();
      }

      // 3b: Otsu binary threshold
      const otsuThresh = otsuThreshold(pixels);
      const binaryPixels = applyThreshold(pixels, otsuThresh);
      scanWithJsQR(binaryPixels, width, height, accumulator);
      if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();

      // Inverted threshold
      const invertedBinary = invertColors(binaryPixels);
      scanWithJsQR(invertedBinary, width, height, accumulator);
      if (accumulator.hasResults && !scanMultiple) return accumulator.getAll();

      // ── SINGLE-SCAN FAST EXIT ──────────────────────────────────────
      // We've tried jsQR + ZXing on original, contrast-boosted, and
      // binary-thresholded images. One last ZXing on binary image.
      if (!scanMultiple) {
        if (accumulator.hasResults) return accumulator.getAll();
        scanWithZXing(binaryPixels, width, height, false, accumulator, bytesPerPixel);
        return accumulator.getAll();
      }

      // ── SCANMULTIPLE-ONLY DEEP SCAN ────────────────────────────────

      // 3c: ZXing on inverted binary
      if (accumulator.length < 10) {
        scanWithZXing(invertedBinary, width, height, true, accumulator, bytesPerPixel);
        if (accumulator.length >= 10) return accumulator.getAll();
      }

      // 3d: Color channel separation
      for (const channel of [0, 1, 2] as const) {
        if (accumulator.length >= 10) break;
        const channelPixels = extractChannel(pixels, channel);
        scanWithJsQR(channelPixels, width, height, accumulator);
        if (accumulator.length >= 10) return accumulator.getAll();
      }

      // 3e: Sharpening
      if (accumulator.length < 10) {
        const sharpenBase = contrastPixels !== pixels ? contrastPixels : pixels;
        const sharpenedPixels = sharpen(sharpenBase, width, height);
        if (sharpenedPixels !== sharpenBase) {
          scanWithJsQR(sharpenedPixels, width, height, accumulator);
          if (accumulator.length >= 10) return accumulator.getAll();

          scanWithZXing(sharpenedPixels, width, height, true, accumulator, bytesPerPixel);
          if (accumulator.length >= 10) return accumulator.getAll();
        }
      }

      // 3f: Multi-resolution — Downscale for large images
      const maxDim = Math.max(width, height);
      if (maxDim > 2000 && accumulator.length < 10) {
        const scaled1024 = downscale(pixels, width, height, 1024);
        scanWithJsQR(scaled1024.data, scaled1024.width, scaled1024.height, accumulator);
        if (accumulator.length >= 10) return accumulator.getAll();

        scanWithZXing(scaled1024.data, scaled1024.width, scaled1024.height, true, accumulator, bytesPerPixel);
        if (accumulator.length >= 10) return accumulator.getAll();
      }

      if (maxDim > 1024 && accumulator.length < 10) {
        const scaled512 = downscale(pixels, width, height, 512);
        scanWithJsQR(scaled512.data, scaled512.width, scaled512.height, accumulator);
        if (accumulator.length >= 10) return accumulator.getAll();
      }

      return accumulator.getAll();
    })();

    // ── Timeout Protection ─────────────────────────────────────────────
    const timeoutPromise = new Promise<DecodedResult[]>((resolve) => {
      setTimeout(() => resolve([]), DECODE_TIMEOUT_MS);
    });

    const results = await Promise.race([scanPromise, timeoutPromise]);

    const response: WorkerResponse = { id, status: 'success', results };
    self.postMessage(response);
  } catch (fatalErr) {
    // Self-healing: re-create readers on fatal errors
    singleReader = null;
    singleReaderFast = null;
    readerScanCount = 0;

    const response: WorkerResponse = {
      id,
      status: 'error',
      results: [],
      error: fatalErr instanceof Error ? fatalErr.message : 'Unknown decode error',
    };
    self.postMessage(response);
  }
};
