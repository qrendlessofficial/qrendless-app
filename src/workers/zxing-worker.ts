/**
 * QRForge PRO — ZXing Web Worker (v5 - Destructive Engineering Hardened)
 * Multi-format barcode/QR decoder running off the main thread.
 *
 * v5 hardening over v4:
 *   - Corrupt payload resilience: catches ALL errors including
 *     zero-byte images, truncated data, and malformed pixel arrays
 *   - Never crashes: always returns a valid WorkerResponse
 *   - Dimension validation: rejects zero/negative width/height
 *   - Buffer size verification: ensures buffer matches width*height*4
 *   - Single reader re-creation on persistent errors (self-healing)
 */

import {
  MultiFormatReader,
  RGBLuminanceSource,
  HybridBinarizer,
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

// ─── Reader Initialization ──────────────────────────────────────────────────

let singleReader: MultiFormatReader | null = null;
let readerErrorCount = 0;
const MAX_READER_ERRORS = 10;

function getReader(): MultiFormatReader {
  // Self-healing: re-create reader after persistent errors
  if (!singleReader || readerErrorCount >= MAX_READER_ERRORS) {
    singleReader = new MultiFormatReader();
    const hints = new Map<DecodeHintType, unknown>();
    hints.set(DecodeHintType.TRY_HARDER, true);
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
        BarcodeFormat.RSS_14,
        BarcodeFormat.RSS_EXPANDED,
      ]
    );
    singleReader.setHints(hints);
    readerErrorCount = 0;
  }
  return singleReader;
}

// ─── Helper: Convert Result to DecodedResult ────────────────────────────────

function toDecodedResult(res: Result): DecodedResult {
  const points: ResultPoint[] = res.getResultPoints();
  return {
    content: res.getText(),
    format: res.getBarcodeFormat().toString(),
    bounds: points.map((p) => ({ x: Math.round(p.getX() * 100) / 100, y: Math.round(p.getY() * 100) / 100 })),
  };
}

// ─── Multi-scan: Try cropping different regions ─────────────────────────────

function decodeMultipleFromBitmap(
  bitmap: BinaryBitmap,
  width: number,
  height: number,
  pixels: Uint8ClampedArray
): DecodedResult[] {
  const results: DecodedResult[] = [];
  const seenContents = new Set<string>();
  const reader = getReader();

  // 1. Try full image decode
  try {
    const res = reader.decode(bitmap);
    const decoded = toDecodedResult(res);
    if (!seenContents.has(decoded.content)) {
      seenContents.add(decoded.content);
      results.push(decoded);
    }
  } catch {
    // No code found in full image — try sub-regions
  }

  // 2. Try quadrant crops for multiple codes
  const regions = [
    { x: 0, y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },
    { x: Math.floor(width / 2), y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },
    { x: 0, y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) },
    { x: Math.floor(width / 2), y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) },
    { x: Math.floor(width * 0.1), y: Math.floor(height * 0.1), w: Math.floor(width * 0.8), h: Math.floor(height * 0.8) },
    // Additional scan regions for better multi-code coverage
    { x: 0, y: 0, w: Math.floor(width * 0.6), h: Math.floor(height * 0.6) },
    { x: Math.floor(width * 0.4), y: 0, w: Math.floor(width * 0.6), h: Math.floor(height * 0.6) },
    { x: 0, y: Math.floor(height * 0.4), w: Math.floor(width * 0.6), h: Math.floor(height * 0.6) },
    { x: Math.floor(width * 0.4), y: Math.floor(height * 0.4), w: Math.floor(width * 0.6), h: Math.floor(height * 0.6) },
  ];

  for (const region of regions) {
    if (region.w < 50 || region.h < 50) continue;

    try {
      // Extract sub-image data
      const subPixels = new Uint8ClampedArray(region.w * region.h * 4);
      for (let row = 0; row < region.h; row++) {
        const srcOffset = ((region.y + row) * width + region.x) * 4;
        const dstOffset = row * region.w * 4;
        // Bounds check to prevent OOB reads on corrupt data
        const endOffset = Math.min(srcOffset + region.w * 4, pixels.length);
        if (srcOffset >= pixels.length) continue;
        const copyLength = endOffset - srcOffset;
        if (copyLength <= 0) continue;
        subPixels.set(pixels.subarray(srcOffset, srcOffset + copyLength), dstOffset);
      }

      const subSource = new RGBLuminanceSource(subPixels, region.w, region.h);
      const subBinarizer = new HybridBinarizer(subSource);
      const subBitmap = new BinaryBitmap(subBinarizer);

      const res = reader.decode(subBitmap);
      const decoded = toDecodedResult(res);

      // Adjust bounds back to full image coordinates
      decoded.bounds = decoded.bounds.map((p) => ({
        x: Math.round((p.x + region.x) * 100) / 100,
        y: Math.round((p.y + region.y) * 100) / 100,
      }));

      if (!seenContents.has(decoded.content)) {
        seenContents.add(decoded.content);
        results.push(decoded);
      }
    } catch {
      // No code in this region — continue
    }
  }

  return results;
}

// ─── Message Handler ────────────────────────────────────────────────────────

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { id, imageBuffer, width, height, scanMultiple } = e.data;

  try {
    // ── Phase 1: Input Validation ────────────────────────────────────

    // Dimension check: reject zero/negative dimensions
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

    // Buffer size verification: ensure buffer matches expected size
    const expectedSize = width * height * 4;
    if (imageBuffer.byteLength < expectedSize) {
      const response: WorkerResponse = {
        id,
        status: 'error',
        results: [],
        error: `Buffer underflow: expected ${expectedSize} bytes, got ${imageBuffer.byteLength}`,
      };
      self.postMessage(response);
      return;
    }

    // Zero-byte buffer check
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

    // ── Phase 2: Build ZXing Binary Bitmap ───────────────────────────

    const pixels = new Uint8ClampedArray(imageBuffer, 0, expectedSize);

    let luminanceSource: RGBLuminanceSource;
    let binarizer: HybridBinarizer;
    let bitmap: BinaryBitmap;

    try {
      luminanceSource = new RGBLuminanceSource(pixels, width, height);
      binarizer = new HybridBinarizer(luminanceSource);
      bitmap = new BinaryBitmap(binarizer);
    } catch (bitmapErr) {
      // Corrupt pixel data that ZXing can't process
      const response: WorkerResponse = {
        id,
        status: 'error',
        results: [],
        error: `Bitmap construction failed: ${bitmapErr instanceof Error ? bitmapErr.message : 'corrupt data'}`,
      };
      self.postMessage(response);
      return;
    }

    // ── Phase 3: Decode ──────────────────────────────────────────────

    let results: DecodedResult[] = [];

    if (scanMultiple) {
      results = decodeMultipleFromBitmap(bitmap, width, height, pixels);
    } else {
      try {
        const reader = getReader();
        const res = reader.decode(bitmap);
        results = [toDecodedResult(res)];
      } catch {
        // No code found — normal, not an error
      }
    }

    // Reset error count on success
    readerErrorCount = 0;

    const response: WorkerResponse = { id, status: 'success', results };
    self.postMessage(response);
  } catch (fatalErr) {
    // ── Phase 4: Fatal Error Recovery ────────────────────────────────
    // This catches ANY unhandled error — we NEVER let the worker crash.
    // Increment error count for self-healing reader re-creation.
    readerErrorCount++;

    const response: WorkerResponse = {
      id,
      status: 'error',
      results: [],
      error: fatalErr instanceof Error ? fatalErr.message : 'Unknown decode error',
    };
    self.postMessage(response);
  }
};
