/**
 * QRForge PRO — ZXing Web Worker
 * Multi-format barcode/QR decoder running off the main thread.
 *
 * Supports: QR, Micro QR, Data Matrix, Aztec, PDF417, Code128,
 *           Code39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, RSS
 *
 * Communication protocol:
 *   Main → Worker: { id, imageBuffer, width, height, scanMultiple, hints }
 *   Worker → Main: { id, status: 'success'|'error', results: DecodedResult[] }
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
}

// ─── Reader Initialization ──────────────────────────────────────────────────

const singleReader = new MultiFormatReader();

// Configure hints for maximum format support + try harder
const defaultHints = new Map<DecodeHintType, unknown>();
defaultHints.set(DecodeHintType.TRY_HARDER, true);
defaultHints.set(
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
singleReader.setHints(defaultHints);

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

  // 1. Try full image decode
  try {
    const res = singleReader.decode(bitmap);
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
    { x: 0, y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },       // top-left
    { x: Math.floor(width / 2), y: 0, w: Math.floor(width / 2), h: Math.floor(height / 2) },  // top-right
    { x: 0, y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) },  // bottom-left
    { x: Math.floor(width / 2), y: Math.floor(height / 2), w: Math.floor(width / 2), h: Math.floor(height / 2) }, // bottom-right
    { x: Math.floor(width * 0.1), y: Math.floor(height * 0.1), w: Math.floor(width * 0.8), h: Math.floor(height * 0.8) }, // center 80%
  ];

  for (const region of regions) {
    if (region.w < 50 || region.h < 50) continue; // Skip tiny regions

    try {
      // Extract sub-image data
      const subPixels = new Uint8ClampedArray(region.w * region.h * 4);
      for (let row = 0; row < region.h; row++) {
        const srcOffset = ((region.y + row) * width + region.x) * 4;
        const dstOffset = row * region.w * 4;
        subPixels.set(pixels.subarray(srcOffset, srcOffset + region.w * 4), dstOffset);
      }

      const subSource = new RGBLuminanceSource(subPixels, region.w, region.h);
      const subBinarizer = new HybridBinarizer(subSource);
      const subBitmap = new BinaryBitmap(subBinarizer);

      const res = singleReader.decode(subBitmap);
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
    // Reconstruct Uint8ClampedArray from transferred buffer
    const pixels = new Uint8ClampedArray(imageBuffer);

    // Build ZXing binary bitmap
    const luminanceSource = new RGBLuminanceSource(pixels, width, height);
    const binarizer = new HybridBinarizer(luminanceSource);
    const bitmap = new BinaryBitmap(binarizer);

    let results: DecodedResult[] = [];

    if (scanMultiple) {
      // Decode ALL codes in the image using multi-region scanning
      results = decodeMultipleFromBitmap(bitmap, width, height, pixels);
    } else {
      // Single decode (faster for camera frames)
      try {
        const res = singleReader.decode(bitmap);
        results = [toDecodedResult(res)];
      } catch {
        // No code found — normal, not an error
      }
    }

    const response: WorkerResponse = { id, status: 'success', results };
    self.postMessage(response);
  } catch {
    // Decode failure is normal (no code in image, corrupted data, etc.)
    const response: WorkerResponse = { id, status: 'error', results: [] };
    self.postMessage(response);
  }
};
