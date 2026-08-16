/**
 * QREndless — Reference QR Generator
 * ─────────────────────────────────────
 * Generates a standard (square-module) QR code from decoded text.
 * Used to get CORRECT module values for logo-covered areas where
 * the original image has wrong data (logo pixels, not QR data).
 *
 * This is the KEY fix for self-verification failures:
 *   - Original image has logo covering some modules → wrong sampled values
 *   - Reference QR has correct values → use those for rebuilding
 */

import QRCode from 'qrcode';

export class ReferenceQR {
  /**
   * Generate a reference QR and return its ImageData
   */
  static async generate(
    text: string,
    size: number
  ): Promise<ImageData | null> {
    try {
      // Generate QR as data URL
      const dataUrl = await QRCode.toDataURL(text, {
        width: size,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#FFFFFF' },
      });

      // Load into Image element
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load reference QR'));
      });

      // Render to canvas and get ImageData
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (e) {
      console.warn('Reference QR generation failed:', e);
      return null;
    }
  }

  /**
   * Sample module value from reference QR at a given position
   * Returns 1 for dark module, 0 for light module
   */
  static sampleModuleValue(
    refData: ImageData,
    pixelX: number,
    pixelY: number,
    moduleWidth: number,
    moduleHeight: number
  ): 0 | 1 {
    // Sample center of module (inner 40%)
    const centerX = Math.floor(pixelX + moduleWidth * 0.5);
    const centerY = Math.floor(pixelY + moduleHeight * 0.5);

    if (centerX < 0 || centerX >= refData.width || centerY < 0 || centerY >= refData.height) {
      return 0;
    }

    const idx = (centerY * refData.width + centerX) * 4;
    const r = refData.data[idx];
    const g = refData.data[idx + 1];
    const b = refData.data[idx + 2];
    const brightness = (r + g + b) / 3;

    return brightness < 128 ? 1 : 0;
  }

  /**
   * Build correctBits array for all modules using reference QR
   * This gives us the TRUE module values even for logo-covered areas
   */
  static buildCorrectBits(
    refData: ImageData,
    moduleGrid: Array<{ pixelX: number; pixelY: number; pixelWidth: number; pixelHeight: number }>,
    refOffsetX: number,
    refOffsetY: number,
    refModuleSize: number
  ): Uint8Array {
    const correctBits = new Uint8Array(moduleGrid.length);

    for (let i = 0; i < moduleGrid.length; i++) {
      const mod = moduleGrid[i];
      // Map module position to reference QR coordinates
      const refPixelX = refOffsetX + mod.pixelX;
      const refPixelY = refOffsetY + mod.pixelY;
      correctBits[i] = this.sampleModuleValue(
        refData,
        refPixelX,
        refPixelY,
        refModuleSize,
        refModuleSize
      );
    }

    return correctBits;
  }
}
