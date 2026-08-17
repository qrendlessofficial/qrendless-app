/**
 * QREndless — QR Decoder
 * ────────────────────────
 * Decodes QR codes using the existing robust multi-strategy pipeline
 * (jsQR + ZXing) from logo-remover-decode.ts
 */

import type { QRDecodedData } from './types';
import { robustQRDecodeFromImageData } from '@/lib/logo-remover-decode';

export class QRDecoder {
  /**
   * Decode QR from ImageData using dual-engine approach
   * @param imageData - The image data to decode
   * @param deadlineMs - Optional deadline timestamp (performance.now() value).
   *   If provided, the decode will bail out early if the deadline is exceeded,
   *   returning null instead of trying remaining strategies.
   */
  static async decode(imageData: ImageData, deadlineMs?: number): Promise<QRDecodedData | null> {
    try {
      // Use the robust multi-strategy decoder (works directly with ImageData)
      const result = robustQRDecodeFromImageData(imageData, deadlineMs);

      if (result && result.data) {
        const version = this.estimateVersion(result.data.length);
        const moduleCount = this.getModuleCount(version);

        // Estimate module size and position from image dimensions
        const width = imageData.width;
        const height = imageData.height;
        const qrSize = Math.min(width, height);
        const moduleSize = qrSize / moduleCount;
        const offset = (qrSize - moduleCount * moduleSize) / 2;

        return {
          text: result.data,
          version,
          ecLevel: 'M', // Default assumption
          moduleSize,
          moduleCount,
          location: {
            topLeft: { x: offset, y: offset },
            topRight: { x: offset + (moduleCount - 1) * moduleSize, y: offset },
            bottomLeft: { x: offset, y: offset + (moduleCount - 1) * moduleSize },
            bottomRight: { x: offset + (moduleCount - 1) * moduleSize, y: offset + (moduleCount - 1) * moduleSize },
          }
        };
      }
    } catch (e) {
      console.warn('QR decode error:', e);
    }

    return null;
  }

  /**
   * Estimate QR version from payload length
   */
  private static estimateVersion(payloadLength: number): number {
    // Rough estimation based on data capacity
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

  /**
   * Get module count from QR version
   */
  static getModuleCount(version: number): number {
    return 17 + (version * 4); // v1=21, v2=25, v3=29, etc.
  }
}
