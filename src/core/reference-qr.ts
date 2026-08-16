/**
 * QREndless — Reference QR Generator (v2 — Worker Compatible)
 * ────────────────────────────────────────────────────────────
 * Generates a reference QR code from decoded text using QRCode.create().
 *
 * v2 KEY CHANGE: Uses QRCode.create() to get the raw QR module matrix,
 * then builds ImageData directly from it — NO CANVAS NEEDED.
 * This works in Web Workers (no DOM dependencies).
 *
 * This is the KEY fix for self-verification failures:
 *   - Original image has logo covering some modules → wrong sampled values
 *   - Reference QR has correct values → use those for rebuilding
 */

import QRCode from 'qrcode';

export class ReferenceQR {
  /**
   * Generate a reference QR and return its ImageData.
   * Uses QRCode.create() + manual ImageData construction (no canvas).
   * Works in Web Workers.
   */
  static async generate(
    text: string,
    size: number
  ): Promise<ImageData | null> {
    try {
      // Use QRCode.create() to get the raw module matrix
      const qr = QRCode.create(text, {
        errorCorrectionLevel: 'M',
      });

      const moduleCount = qr.modules.size;

      // Calculate pixel dimensions with margin=2 modules on each side
      const totalModules = moduleCount + 4; // +4 for 2-module margin each side
      const moduleSize = Math.floor(size / totalModules);
      const actualSize = moduleSize * totalModules;

      if (moduleSize < 1) {
        console.warn('[ReferenceQR] Size too small for module count');
        return null;
      }

      // Build ImageData directly from QR matrix
      const data = new Uint8ClampedArray(actualSize * actualSize * 4);

      // Fill with white (background + margin)
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255;     // R
        data[i + 1] = 255; // G
        data[i + 2] = 255; // B
        data[i + 3] = 255; // A
      }

      // Paint QR modules (skip margin area)
      const marginOffset = 2 * moduleSize; // 2-module margin
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          const isDark = qr.modules.get(row, col) === 1;

          if (isDark) {
            // Paint this module as black
            const startY = marginOffset + row * moduleSize;
            const startX = marginOffset + col * moduleSize;

            for (let py = startY; py < startY + moduleSize; py++) {
              for (let px = startX; px < startX + moduleSize; px++) {
                const idx = (py * actualSize + px) * 4;
                data[idx] = 0;       // R
                data[idx + 1] = 0;   // G
                data[idx + 2] = 0;   // B
                // Alpha already 255 from fill
              }
            }
          }
        }
      }

      return new ImageData(data, actualSize, actualSize);
    } catch (e) {
      console.warn('[ReferenceQR] Generation failed:', e);
      return null;
    }
  }

  /**
   * Sample module value from reference QR at a given position.
   * Returns 1 for dark module, 0 for light module.
   */
  static sampleModuleValue(
    refData: ImageData,
    pixelX: number,
    pixelY: number,
    moduleWidth: number,
    moduleHeight: number
  ): 0 | 1 {
    // Sample center of module (inner 50%)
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
   * Build correctBits array for all modules using reference QR.
   * This gives us the TRUE module values even for logo-covered areas.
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
