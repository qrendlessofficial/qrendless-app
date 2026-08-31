/**
 * QREndless — QR Decoder (v5 — Dual Engine: jsQR + ZXing)
 * ────────────────────────────────────────────────────────────
 * Decodes QR codes using DUAL ENGINE approach:
 *   - jsQR: Fast, returns accurate corner positions (primary)
 *   - ZXing: Powerful, handles stylized/non-standard QRs (fallback)
 *
 * KEY v5 CHANGE: Added ZXing as fallback engine.
 *   - jsQR is fast and returns corner positions for bilinear mapping
 *   - ZXing (TRY_HARDER) is more powerful for stylized QRs
 *   - If jsQR fails, try ZXing; if ZXing succeeds, estimate corners
 *
 * v4 preserved: Uses jsQR's corner positions (topLeftCorner, etc.)
 * for bilinear interpolation to map any module (row, col) to its
 * exact pixel position. Works for ALL QR code types including
 * rotated, skewed, and stylized QR codes.
 */

import jsQR from 'jsqr';
import type { QRDecodedData } from './types';

interface QRLocation {
  topLeftCorner: { x: number; y: number };
  topRightCorner: { x: number; y: number };
  bottomLeftCorner: { x: number; y: number };
  bottomRightCorner: { x: number; y: number };
  topLeftFinderPattern?: { x: number; y: number };
  topRightFinderPattern?: { x: number; y: number };
  bottomLeftFinderPattern?: { x: number; y: number };
  bottomRightAlignmentPattern?: { x: number; y: number };
}

export class QRDecoder {
  /**
   * Decode QR from ImageData using DUAL ENGINE (jsQR + ZXing)
   */
  static async decode(imageData: ImageData, _deadlineMs?: number): Promise<QRDecodedData | null> {
    // ─── ENGINE 1: jsQR (primary — fast, accurate positions) ───
    // Strategy 1: jsQR direct
    const direct = this.tryJsQR(imageData);
    if (direct) return direct;

    // Strategy 2: jsQR with grayscale + contrast
    const contrast = this.preprocessForDecode(imageData);
    const contrastResult = this.tryJsQR(contrast);
    if (contrastResult) return contrastResult;

    // Strategy 3: jsQR with center erasure (for heavily logo-covered QR)
    for (const ratio of [0.15, 0.25, 0.35, 0.45]) {
      const erased = this.eraseCenter(imageData, ratio);
      const erasedResult = this.tryJsQR(erased);
      if (erasedResult) return erasedResult;
    }

    // Strategy 4: threshold
    const thresholded = this.threshold(imageData, 128);
    const threshResult = this.tryJsQR(thresholded);
    if (threshResult) return threshResult;

    // Strategy 5: threshold + center erasure
    for (const ratio of [0.25, 0.35]) {
      const erased = this.eraseCenter(thresholded, ratio);
      const erasedResult = this.tryJsQR(erased);
      if (erasedResult) return erasedResult;
    }

    // ─── ENGINE 2: ZXing (fallback — powerful, TRY_HARDER) ───
    // jsQR failed — try ZXing which handles stylized/non-standard QRs better
    const zxingResult = await this.tryZXing(imageData);
    if (zxingResult) return zxingResult;

    // ZXing with center erasure
    for (const ratio of [0.25, 0.35, 0.45]) {
      const erased = this.eraseCenter(imageData, ratio);
      const zxingErased = await this.tryZXing(erased);
      if (zxingErased) return zxingErased;
    }

    return null;
  }

  /**
   * Try jsQR decode on ImageData
   */
  private static tryJsQR(imageData: ImageData): QRDecodedData | null {
    try {
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (code && code.data && code.location) {
        return this.buildFromJsQR(code);
      }
    } catch {
      // Continue
    }
    return null;
  }

  /**
   * Try ZXing decode (v5: fallback engine for stylized QRs)
   * Uses TRY_HARDER mode for maximum decode power.
   * If successful, estimates corner positions from the decoded text.
   */
  private static async tryZXing(imageData: ImageData): Promise<QRDecodedData | null> {
    try {
      const zxing = await import('@zxing/library');
      const luminanceSource = new zxing.RGBLuminanceSource(
        imageData.data,
        imageData.width,
        imageData.height
      );
      const binaryBitmap = new zxing.BinaryBitmap(
        new zxing.HybridBinarizer(luminanceSource)
      );

      const hints = new Map();
      hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, [zxing.BarcodeFormat.QR_CODE]);
      hints.set(zxing.DecodeHintType.TRY_HARDER, true);

      const reader = new zxing.MultiFormatReader();
      reader.setHints(hints);

      const result = reader.decode(binaryBitmap);
      if (result && result.getText()) {
        const text = result.getText();
        console.log(`[QRDecoder] ZXing decoded: ${text.slice(0, 60)}`);

        // Get result points for corner estimation
        const points = result.getResultPoints();
        if (points && points.length >= 3) {
          // ZXing returns 3-4 points: finder patterns (TL, TR, BL) + optional alignment (BR)
          const tl = { x: points[0].x, y: points[0].y };
          const tr = { x: points[1].x, y: points[1].y };
          const bl = { x: points[2].x, y: points[2].y };
          // Estimate BR corner from TL, TR, BL
          const br = points.length >= 4
            ? { x: points[3].x, y: points[3].y }
            : { x: tr.x + (bl.x - tl.x), y: bl.y + (tr.y - tl.y) };

          return this.buildFromCorners(text, { tl, tr, bl, br });
        }
        // Fallback: no points, estimate from image dimensions
        return this.buildFromText(text, imageData.width, imageData.height);
      }
    } catch (e) {
      console.log('[QRDecoder] ZXing failed:', e instanceof Error ? e.message : String(e));
    }
    return null;
  }

  /**
   * Build QRDecodedData from jsQR result using BILINEAR INTERPOLATION.
   * Uses jsQR's four corner positions to accurately map any module
   * to its pixel position, handling rotation and skew.
   */
  private static buildFromJsQR(code: { data: string; location: QRLocation }): QRDecodedData | null {
    try {
      const text = code.data;
      const loc = code.location;

      const tl = loc.topLeftCorner;
      const tr = loc.topRightCorner;
      const bl = loc.bottomLeftCorner;
      const br = loc.bottomRightCorner;

      return this.buildFromCorners(text, { tl, tr, bl, br });
    } catch (e) {
      console.warn('[QRDecoder] buildFromJsQR failed:', e);
      return null;
    }
  }

  /**
   * Build QRDecodedData from four corner positions.
   * Shared between jsQR and ZXing results.
   */
  private static buildFromCorners(
    text: string,
    corners: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } }
  ): QRDecodedData | null {
    try {
      const { tl, tr, bl, br } = corners;

      const version = this.estimateVersion(text.length);
      const moduleCount = this.getModuleCount(version);

      // Compute moduleSize from corner distances
      const topWidth = Math.sqrt((tr.x - tl.x) ** 2 + (tr.y - tl.y) ** 2);
      const leftHeight = Math.sqrt((bl.x - tl.x) ** 2 + (bl.y - tl.y) ** 2);
      const moduleSize = (topWidth + leftHeight) / 2 / moduleCount;

      console.log(`[QRDecoder] v${version}, ${moduleCount}×${moduleCount}, moduleSize≈${moduleSize.toFixed(1)}px`);
      console.log(`[QRDecoder] Corners: TL(${tl.x.toFixed(0)},${tl.y.toFixed(0)}) TR(${tr.x.toFixed(0)},${tr.y.toFixed(0)}) BL(${bl.x.toFixed(0)},${bl.y.toFixed(0)}) BR(${br.x.toFixed(0)},${br.y.toFixed(0)})`);

      return {
        text,
        version,
        ecLevel: 'M',
        moduleSize,
        moduleCount,
        location: {
          topLeft: { x: tl.x, y: tl.y },
          topRight: { x: tr.x, y: tr.y },
          bottomLeft: { x: bl.x, y: bl.y },
          bottomRight: { x: br.x, y: br.y },
        },
        // Store corners for bilinear mapping
        _corners: { tl, tr, bl, br },
      } as QRDecodedData & { _corners: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } } };
    } catch (e) {
      console.warn('[QRDecoder] buildFromCorners failed:', e);
      return null;
    }
  }

  /**
   * Fallback: Build QRDecodedData from just text (no corner positions).
   * Estimates corners from image dimensions.
   */
  private static buildFromText(text: string, width: number, height: number): QRDecodedData | null {
    try {
      const version = this.estimateVersion(text.length);
      const moduleCount = this.getModuleCount(version);

      // Estimate QR size as 80% of min image dimension
      const qrSize = Math.min(width, height) * 0.8;
      const moduleSize = qrSize / moduleCount;
      const offsetX = (width - qrSize) / 2;
      const offsetY = (height - qrSize) / 2;

      const tl = { x: offsetX, y: offsetY };
      const tr = { x: offsetX + qrSize, y: offsetY };
      const bl = { x: offsetX, y: offsetY + qrSize };
      const br = { x: offsetX + qrSize, y: offsetY + qrSize };

      console.log(`[QRDecoder] Fallback (text-only): v${version}, ${moduleCount}×${moduleCount}`);

      return {
        text,
        version,
        ecLevel: 'M',
        moduleSize,
        moduleCount,
        location: {
          topLeft: tl,
          topRight: tr,
          bottomLeft: bl,
          bottomRight: br,
        },
        _corners: { tl, tr, bl, br },
      } as QRDecodedData & { _corners: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } } };
    } catch (e) {
      console.warn('[QRDecoder] buildFromText failed:', e);
      return null;
    }
  }

  /**
   * Map a module (row, col) to its center pixel position using bilinear interpolation.
   * Uses the four corners of the QR code from jsQR.
   */
  static moduleToPixel(
    corners: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } },
    moduleCount: number,
    row: number,
    col: number
  ): { x: number; y: number } {
    // Normalize to [0, 1] range
    // Module center at (row, col) → u = (col + 0.5) / moduleCount, v = (row + 0.5) / moduleCount
    const u = (col + 0.5) / moduleCount;
    const v = (row + 0.5) / moduleCount;

    // Bilinear interpolation: P = (1-u)(1-v)*TL + u*(1-v)*TR + (1-u)*v*BL + u*v*BR
    const w00 = (1 - u) * (1 - v);
    const w10 = u * (1 - v);
    const w01 = (1 - u) * v;
    const w11 = u * v;

    return {
      x: w00 * corners.tl.x + w10 * corners.tr.x + w01 * corners.bl.x + w11 * corners.br.x,
      y: w00 * corners.tl.y + w10 * corners.tr.y + w01 * corners.bl.y + w11 * corners.br.y,
    };
  }

  /**
   * Map a module (row, col) to its bounding pixel rectangle using bilinear interpolation.
   * Returns the four corners of the module in pixel space.
   */
  static moduleToPixelBounds(
    corners: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } },
    moduleCount: number,
    row: number,
    col: number
  ): { minX: number; minY: number; maxX: number; maxY: number } {
    // Get all four corners of the module
    const tl = this.moduleToPixel(corners, moduleCount, row, col); // top-left of module
    // Adjust: for the top-left corner of the module, use (col, row) not (col+0.5, row+0.5)
    const u0 = col / moduleCount;
    const u1 = (col + 1) / moduleCount;
    const v0 = row / moduleCount;
    const v1 = (row + 1) / moduleCount;

    const corners_fn = (u: number, v: number) => ({
      x: (1 - u) * (1 - v) * corners.tl.x + u * (1 - v) * corners.tr.x + (1 - u) * v * corners.bl.x + u * v * corners.br.x,
      y: (1 - u) * (1 - v) * corners.tl.y + u * (1 - v) * corners.tr.y + (1 - u) * v * corners.bl.y + u * v * corners.br.y,
    });

    const p00 = corners_fn(u0, v0);
    const p10 = corners_fn(u1, v0);
    const p01 = corners_fn(u0, v1);
    const p11 = corners_fn(u1, v1);

    return {
      minX: Math.floor(Math.min(p00.x, p10.x, p01.x, p11.x)),
      minY: Math.floor(Math.min(p00.y, p10.y, p01.y, p11.y)),
      maxX: Math.ceil(Math.max(p00.x, p10.x, p01.x, p11.x)),
      maxY: Math.ceil(Math.max(p00.y, p10.y, p01.y, p11.y)),
    };
  }

  private static preprocessForDecode(src: ImageData): ImageData {
    const data = new Uint8ClampedArray(src.data);
    for (let i = 0; i < data.length; i += 4) {
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
      const contrasted = Math.min(255, Math.max(0, (1.5 * (lum - 128) + 128) | 0));
      data[i] = contrasted;
      data[i + 1] = contrasted;
      data[i + 2] = contrasted;
    }
    return new ImageData(data, src.width, src.height);
  }

  private static threshold(src: ImageData, thresh: number): ImageData {
    const data = new Uint8ClampedArray(src.data);
    for (let i = 0; i < data.length; i += 4) {
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
      const bw = lum >= thresh ? 255 : 0;
      data[i] = bw;
      data[i + 1] = bw;
      data[i + 2] = bw;
      data[i + 3] = 255;
    }
    return new ImageData(data, src.width, src.height);
  }

  private static eraseCenter(src: ImageData, ratio: number): ImageData {
    const data = new Uint8ClampedArray(src.data);
    const w = src.width;
    const h = src.height;
    const eraseW = Math.round(w * ratio);
    const eraseH = Math.round(h * ratio);
    const startX = Math.round((w - eraseW) / 2);
    const startY = Math.round((h - eraseH) / 2);

    for (let y = startY; y < startY + eraseH; y++) {
      for (let x = startX; x < startX + eraseW; x++) {
        const idx = (y * w + x) * 4;
        data[idx] = 255; data[idx + 1] = 255; data[idx + 2] = 255; data[idx + 3] = 255;
      }
    }

    return new ImageData(data, w, h);
  }

  static estimateVersion(payloadLength: number): number {
    if (payloadLength <= 17) return 1;
    if (payloadLength <= 32) return 2;
    if (payloadLength <= 53) return 3;
    if (payloadLength <= 78) return 4;
    if (payloadLength <= 106) return 5;
    if (payloadLength <= 134) return 6;
    if (payloadLength <= 154) return 7;
    if (payloadLength <= 192) return 8;
    if (payloadLength <= 230) return 9;
    if (payloadLength <= 271) return 10;
    if (payloadLength <= 311) return 11;
    if (payloadLength <= 366) return 12;
    if (payloadLength <= 419) return 13;
    if (payloadLength <= 483) return 14;
    return 15;
  }

  static getModuleCount(version: number): number {
    return 17 + (version * 4);
  }
}
