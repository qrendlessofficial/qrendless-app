/**
 * QREndless — Ultra QR Decoder for Logo Remover
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * ULTRA-powerful multi-strategy decoding pipeline designed to handle ANY QR code:
 *   - Standard QR codes with simple logo
 *   - Custom/stylized QR codes (rounded dots, circles, diamonds, etc.)
 *   - QR codes with large/complex logos
 *   - QR codes with colored patterns
 *   - QR codes with non-standard module shapes
 *   - QR codes with opaque black logos covering center
 *   - QR codes with heavy visual noise
 *
 * Dual-Engine Decoders:
 *   - jsQR: Fast, good for standard QR codes
 *   - ZXing: Powerful, good for non-standard/stylized QR codes
 *   - ZXing TRY_HARDER: Maximum effort mode
 *
 * Pipeline strategies (16 strategies × 3 scales × 2 engines = ~96 attempts):
 *   1.  Direct decode (no preprocessing)
 *   2.  Grayscale + contrast
 *   3.  Grayscale + threshold (128)
 *   4.  Center erasure (15%, 25%, 35%, 45%, 55%)
 *   5.  Center erasure + grayscale + contrast
 *   6.  Center erasure + grayscale + threshold
 *   7.  Morphological close (fill rounded dots)
 *   8.  Morph close + center erasure
 *   9.  Multiple threshold sweeps (80, 100, 128, 150, 180, 200)
 *   10. Morph close + center erasure + all thresholds
 *   11. ZXing TRY_HARDER mode
 *   12. Morph close + center erasure + TRY_HARDER
 *   13. Aggressive contrast (2.5x) + threshold
 *   14. Inverse decode (white-on-black QR)
 *   15. Multi-region erasure (erase multiple areas)
 *   16. Maximum effort (all preprocessing + TRY_HARDER)
 *
 * Returns the decoded data + which strategy succeeded (for UX feedback).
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
} from '@zxing/library';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DecodeResult {
  data: string;
  strategy: string;
  engine: 'jsqr' | 'zxing';
}

// ─── Preprocessing Helpers ──────────────────────────────────────────────────

/**
 * Render an HTMLImageElement onto a canvas and return ImageData.
 */
function renderToCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
): ImageData | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * Clone ImageData so we don't mutate the original.
 */
function cloneImageData(src: ImageData): ImageData {
  return new ImageData(
    new Uint8ClampedArray(src.data),
    src.width,
    src.height,
  );
}

/**
 * Apply grayscale conversion.
 */
function applyGrayscale(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
}

/**
 * Apply contrast enhancement.
 */
function applyContrast(data: Uint8ClampedArray, factor: number = 1.5): void {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, (factor * (data[i] - 128) + 128) | 0));
    data[i + 1] = Math.min(255, Math.max(0, (factor * (data[i + 1] - 128) + 128) | 0));
    data[i + 2] = Math.min(255, Math.max(0, (factor * (data[i + 2] - 128) + 128) | 0));
  }
}

/**
 * Apply threshold binarization (pure black/white).
 */
function applyThreshold(data: Uint8ClampedArray, threshold: number = 128): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
    const bw = lum >= threshold ? 255 : 0;
    data[i] = bw;
    data[i + 1] = bw;
    data[i + 2] = bw;
    data[i + 3] = 255;
  }
}

/**
 * Erase center region of image (fill with white).
 * This removes the logo area so the decoder can read the QR data.
 * centerRatio is the fraction of the image dimension to erase (0.0-1.0).
 */
function eraseCenter(data: Uint8ClampedArray, w: number, h: number, centerRatio: number): void {
  const eraseW = Math.round(w * centerRatio);
  const eraseH = Math.round(h * centerRatio);
  const startX = Math.round((w - eraseW) / 2);
  const startY = Math.round((h - eraseH) / 2);
  const endX = startX + eraseW;
  const endY = startY + eraseH;

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const idx = (y * w + x) * 4;
      data[idx] = 255;     // R - white
      data[idx + 1] = 255; // G
      data[idx + 2] = 255; // B
      data[idx + 3] = 255; // A
    }
  }
}

/**
 * Morphological dilation — expands dark regions.
 * This fills gaps in rounded dots/circles, making them more square-like
 * so jsQR/ZXing can detect them as standard QR modules.
 *
 * Uses a 3x3 structuring element (cross pattern: N,E,S,W + center).
 */
function applyDilation(data: Uint8ClampedArray, w: number, h: number): void {
  const src = new Uint8ClampedArray(data);
  // Process only R channel (after grayscale, R=G=B)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      // If any neighbor is dark (below threshold), make this pixel dark too
      const threshold = 128;
      const center = src[idx];
      const north = src[((y - 1) * w + x) * 4];
      const south = src[((y + 1) * w + x) * 4];
      const east = src[(y * w + x + 1) * 4];
      const west = src[(y * w + x - 1) * 4];

      const minVal = Math.min(center, north, south, east, west);
      if (minVal < threshold) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 255;
      }
    }
  }
}

/**
 * Apply morphological closing (dilation then erosion).
 * This fills small gaps AND smooths boundaries, perfect for
 * converting rounded dots into filled squares.
 */
function applyMorphClose(data: Uint8ClampedArray, w: number, h: number, iterations: number = 1): void {
  for (let iter = 0; iter < iterations; iter++) {
    // Dilation pass
    applyDilation(data, w, h);
    // Erosion pass (shrink dark regions back)
    const src = new Uint8ClampedArray(data);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const threshold = 128;
        const center = src[idx];
        const north = src[((y - 1) * w + x) * 4];
        const south = src[((y + 1) * w + x) * 4];
        const east = src[(y * w + x + 1) * 4];
        const west = src[(y * w + x - 1) * 4];

        const maxVal = Math.max(center, north, south, east, west);
        if (maxVal >= threshold) {
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = 255;
        }
      }
    }
  }
}

// ─── Decode Engines ────────────────────────────────────────────────────────

/**
 * Try jsQR decode on ImageData.
 */
function tryJsQR(imageData: ImageData): string | null {
  try {
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    return code?.data || null;
  } catch {
    return null;
  }
}

/**
 * Custom LuminanceSource from RGBA pixel data.
 * Implements all abstract methods required by ZXing's LuminanceSource.
 */
class RGBALuminanceSource extends LuminanceSource {
  private luminances: Uint8ClampedArray;

  constructor(
    rgbaData: Uint8ClampedArray,
    width: number,
    height: number,
  ) {
    super(width, height);
    // Pre-compute luminance array from RGBA data
    this.luminances = new Uint8ClampedArray(width * height);
    const size = width * height;
    for (let i = 0, j = 0; i < rgbaData.length && j < size; i += 4, j++) {
      const a = rgbaData[i + 3];
      if (a === 0) {
        this.luminances[j] = 255; // Transparent = white
      } else if (a === 255) {
        this.luminances[j] = (rgbaData[i] * 0.299 + rgbaData[i + 1] * 0.587 + rgbaData[i + 2] * 0.114) | 0;
      } else {
        const alphaFraction = a / 255;
        const r = Math.round(rgbaData[i] / alphaFraction);
        const g = Math.round(rgbaData[i + 1] / alphaFraction);
        const b = Math.round(rgbaData[i + 2] / alphaFraction);
        this.luminances[j] = (r * 0.299 + g * 0.587 + b * 0.114) | 0;
      }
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

  crop(_left: number, _top: number, _width: number, _height: number): LuminanceSource {
    return this;
  }

  invert(): LuminanceSource {
    return new InvertedLuminanceSource(this);
  }
}

/**
 * Try ZXing decode on ImageData.
 * ZXing is much more powerful than jsQR for non-standard QR patterns.
 */
function tryZXing(imageData: ImageData, tryHarder: boolean = false): string | null {
  try {
    const source = new RGBALuminanceSource(imageData.data, imageData.width, imageData.height);

    // Try with HybridBinarizer first (better for most cases)
    const results = [true, false]; // [normal, inverted]
    const binarizers = [true, false]; // [hybrid, globalHistogram]

    for (const inverted of results) {
      for (const useHybrid of binarizers) {
        try {
          const luminanceSource = inverted
            ? new InvertedLuminanceSource(source)
            : source;

          const binarizer = useHybrid
            ? new HybridBinarizer(luminanceSource)
            : new GlobalHistogramBinarizer(luminanceSource);

          const bitmap = new BinaryBitmap(binarizer);
          const reader = new MultiFormatReader();

          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
          if (tryHarder) {
            hints.set(DecodeHintType.TRY_HARDER, true);
          }
          reader.setHints(hints);

          const result = reader.decode(bitmap);
          if (result?.getText()) {
            return result.getText();
          }
        } catch {
          // Continue trying next combination
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Try both jsQR and ZXing on the same ImageData.
 */
function tryBothEngines(imageData: ImageData, tryHarder: boolean = false): DecodeResult | null {
  // Try jsQR first (faster)
  const jsqrResult = tryJsQR(imageData);
  if (jsqrResult) {
    return { data: jsqrResult, strategy: '', engine: 'jsqr' };
  }

  // Then try ZXing (more powerful)
  const zxingResult = tryZXing(imageData, tryHarder);
  if (zxingResult) {
    return { data: zxingResult, strategy: '', engine: 'zxing' };
  }

  return null;
}

// ─── Strategy Pipeline ──────────────────────────────────────────────────────

/**
 * Center erasure ratios to try (fraction of image to erase from center).
 * From small (just the very center) to large (covers a big logo).
 */
const CENTER_RATIOS = [0.15, 0.25, 0.35, 0.45, 0.55];

/**
 * Threshold values to try for binarization.
 */
const THRESHOLDS = [80, 100, 128, 150, 180, 200];

/**
 * Resize ImageData using nearest-neighbor interpolation.
 * Pure JS — no canvas/DOM needed (works in Web Workers).
 */
function resizeImageData(src: ImageData, targetW: number, targetH: number): ImageData | null {
  const srcW = src.width;
  const srcH = src.height;
  const srcData = src.data;
  const newData = new Uint8ClampedArray(targetW * targetH * 4);

  const xRatio = srcW / targetW;
  const yRatio = srcH / targetH;

  for (let y = 0; y < targetH; y++) {
    const srcY = Math.min(Math.floor(y * yRatio), srcH - 1);
    for (let x = 0; x < targetW; x++) {
      const srcX = Math.min(Math.floor(x * xRatio), srcW - 1);
      const srcIdx = (srcY * srcW + srcX) * 4;
      const dstIdx = (y * targetW + x) * 4;
      newData[dstIdx] = srcData[srcIdx];
      newData[dstIdx + 1] = srcData[srcIdx + 1];
      newData[dstIdx + 2] = srcData[srcIdx + 2];
      newData[dstIdx + 3] = srcData[srcIdx + 3];
    }
  }

  return new ImageData(newData, targetW, targetH);
}

/**
 * Internal strategy pipeline runner.
 * Takes base ImageData and runs all 12 strategies.
 */
function runStrategies(baseImageData: ImageData, scale: number, deadlineMs?: number): DecodeResult | null {
  const w = baseImageData.width;
  const h = baseImageData.height;

  // Helper to check deadline between strategies (lightweight, no yield)
  const checkDeadline = (): boolean => {
    if (deadlineMs && performance.now() > deadlineMs) {
      console.log(`[Decode] Deadline exceeded during strategy pipeline@${scale}x, bailing out`);
      return true;
    }
    return false;
  };

  // ─── Strategy 1: Direct decode (no preprocessing) ────────────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `direct@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 2: Grayscale + contrast ──────────────────────────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyContrast(cloned.data, 1.5);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `gray+contrast@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 3: Grayscale + threshold (standard) ──────────────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, 128);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `gray+thresh128@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 4: Center erasure (various sizes) ───────────────────────
  if (checkDeadline()) return null;
  for (const ratio of CENTER_RATIOS) {
    const cloned = cloneImageData(baseImageData);
    eraseCenter(cloned.data, w, h, ratio);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `erase${Math.round(ratio * 100)}%@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 5: Center erasure + grayscale + contrast ────────────────
  if (checkDeadline()) return null;
  for (const ratio of CENTER_RATIOS) {
    const cloned = cloneImageData(baseImageData);
    eraseCenter(cloned.data, w, h, ratio);
    applyGrayscale(cloned.data);
    applyContrast(cloned.data, 1.5);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `erase${Math.round(ratio * 100)}%+gray+contrast@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 6: Center erasure + grayscale + threshold ───────────────
  if (checkDeadline()) return null;
  for (const ratio of CENTER_RATIOS) {
    for (const thresh of [128, 150]) {
      const cloned = cloneImageData(baseImageData);
      eraseCenter(cloned.data, w, h, ratio);
      applyGrayscale(cloned.data);
      applyThreshold(cloned.data, thresh);
      const result = tryBothEngines(cloned, false);
      if (result) {
        result.strategy = `erase${Math.round(ratio * 100)}%+gray+thresh${thresh}@${scale}x`;
        return result;
      }
    }
  }

  // ─── Strategy 7: Morphological close (fill rounded dots) ─────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, 128);
    applyMorphClose(cloned.data, w, h, 2);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `morphclose@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 8: Morphological close + center erasure ────────────────
  if (checkDeadline()) return null;
  for (const ratio of CENTER_RATIOS) {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, 128);
    applyMorphClose(cloned.data, w, h, 2);
    eraseCenter(cloned.data, w, h, ratio);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `morphclose+erase${Math.round(ratio * 100)}%@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 9: Multiple threshold sweeps ────────────────────────────
  if (checkDeadline()) return null;
  for (const thresh of THRESHOLDS) {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, thresh);
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `gray+thresh${thresh}@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 10: Morph close + center erasure + all thresholds ──────
  if (checkDeadline()) return null;
  for (const ratio of [0.25, 0.35, 0.45]) {
    for (const thresh of THRESHOLDS) {
      const cloned = cloneImageData(baseImageData);
      applyGrayscale(cloned.data);
      applyThreshold(cloned.data, thresh);
      applyMorphClose(cloned.data, w, h, 2);
      eraseCenter(cloned.data, w, h, ratio);
      const result = tryBothEngines(cloned, false);
      if (result) {
        result.strategy = `morph+erase${Math.round(ratio * 100)}%+thresh${thresh}@${scale}x`;
        return result;
      }
    }
  }

  // ─── Strategy 11: ZXing TRY_HARDER mode ──────────────────────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyContrast(cloned.data, 2.0);
    const result = tryBothEngines(cloned, true);
    if (result) {
      result.strategy = `tryharder@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 12: Morph close + center erasure + TRY_HARDER ──────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, 128);
    applyMorphClose(cloned.data, w, h, 3);
    eraseCenter(cloned.data, w, h, 0.35);
    const result = tryBothEngines(cloned, true);
    if (result) {
      result.strategy = `morph3+erase35%+tryharder@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 13: Aggressive contrast (2.5x) + threshold ────────────
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyContrast(cloned.data, 2.5);
    applyThreshold(cloned.data, 128);
    const result = tryBothEngines(cloned, true);
    if (result) {
      result.strategy = `aggressive-contrast+thresh@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 14: Inverse decode (white-on-black QR) ────────────────
  // Some QR codes are inverted (white modules on black background)
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    // Invert the image
    for (let i = 0; i < cloned.data.length; i += 4) {
      cloned.data[i] = 255 - cloned.data[i];
      cloned.data[i + 1] = 255 - cloned.data[i + 1];
      cloned.data[i + 2] = 255 - cloned.data[i + 2];
    }
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `inverse@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 15: Multi-region erasure ──────────────────────────────
  // Erase multiple regions (center + top-center) for off-center logos
  if (checkDeadline()) return null;
  for (const ratio of [0.25, 0.35]) {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyThreshold(cloned.data, 128);
    eraseCenter(cloned.data, w, h, ratio);
    // Also erase top-center region (common logo position)
    const eraseW = Math.round(w * ratio * 0.6);
    const eraseH = Math.round(h * ratio * 0.4);
    const startX = Math.round((w - eraseW) / 2);
    for (let y = 0; y < eraseH; y++) {
      for (let x = startX; x < startX + eraseW; x++) {
        const idx = (y * w + x) * 4;
        cloned.data[idx] = 255; cloned.data[idx+1] = 255; cloned.data[idx+2] = 255; cloned.data[idx+3] = 255;
      }
    }
    const result = tryBothEngines(cloned, false);
    if (result) {
      result.strategy = `multi-erase${Math.round(ratio * 100)}%@${scale}x`;
      return result;
    }
  }

  // ─── Strategy 16: Maximum effort (all preprocessing + TRY_HARDER) ───
  if (checkDeadline()) return null;
  {
    const cloned = cloneImageData(baseImageData);
    applyGrayscale(cloned.data);
    applyContrast(cloned.data, 2.0);
    applyThreshold(cloned.data, 128);
    applyMorphClose(cloned.data, w, h, 3);
    eraseCenter(cloned.data, w, h, 0.45);
    const result = tryBothEngines(cloned, true);
    if (result) {
      result.strategy = `maxeffort@${scale}x`;
      return result;
    }
  }

  return null;
}

/**
 * Main robust decode pipeline for logo remover.
 *
 * @param img - The HTMLImageElement containing the QR code
 * @returns DecodeResult with data + strategy info, or null if all fail
 */
export function robustQRDecode(img: HTMLImageElement, deadlineMs?: number): DecodeResult | null {
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;
  const maxDim = 3072; // Allow larger than default for better quality

  // v13: Add deadline to prevent browser freeze
  const startTime = performance.now();
  const effectiveDeadline = deadlineMs ?? 4000; // Default 4s deadline

  // Scale factors to try — start with 1x (fastest), then larger scales
  const scales = [1, 1.5, 2];

  for (const scale of scales) {
    // Check deadline before each scale attempt
    if (performance.now() - startTime > effectiveDeadline) {
      console.log('[Decode] Deadline exceeded, bailing out');
      return null;
    }

    const w = Math.min(Math.round(origW * scale), maxDim);
    const h = Math.min(Math.round(origH * scale), maxDim);
    const baseImageData = renderToCanvas(img, w, h);
    if (!baseImageData) continue;

    const remainingMs = effectiveDeadline - (performance.now() - startTime);
    const result = runStrategies(baseImageData, scale, Math.max(remainingMs, 0));
    if (result) return result;
  }

  // All strategies exhausted
  return null;
}

/**
 * Robust decode pipeline from ImageData (no HTMLImageElement needed).
 * Used by the modular v8 QRLogoRemover pipeline.
 *
 * @param imageData - The ImageData of the QR code
 * @returns DecodeResult with data + strategy info, or null if all fail
 */
export function robustQRDecodeFromImageData(
  imageData: ImageData,
  deadlineMs?: number
): DecodeResult | null {
  const origW = imageData.width;
  const origH = imageData.height;
  const maxDim = 3072;

  // Scale factors to try (1x, 1.5x, 2x for better quality)
  const scales = [1, 1.5, 2];

  for (const scale of scales) {
    // Check deadline before each scale attempt
    if (deadlineMs && performance.now() > deadlineMs) {
      console.log('[Decode] Deadline exceeded before scale attempt, bailing out');
      return null;
    }

    const w = Math.min(Math.round(origW * scale), maxDim);
    const h = Math.min(Math.round(origH * scale), maxDim);

    let baseImageData: ImageData;
    if (scale === 1) {
      baseImageData = imageData;
    } else {
      const resized = resizeImageData(imageData, w, h);
      if (!resized) continue;
      baseImageData = resized;
    }

    const result = runStrategies(baseImageData, scale, deadlineMs);
    if (result) return result;
  }

  // All strategies exhausted
  return null;
}
