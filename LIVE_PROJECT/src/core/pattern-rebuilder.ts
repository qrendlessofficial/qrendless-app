/**
 * QREndless — Pattern Rebuilder
 * ──────────────────────────────
 * Rebuilds removed sections using LEARNED pattern templates.
 * Uses actual pixel data from the same QR code, not generic shapes.
 *
 * This is the KEY module that makes the output visually seamless:
 *   - Learned black template → used for dark modules
 *   - Learned white template → used for light modules
 *   - Only pixels in the removal mask are replaced
 *   - Everything else stays pixel-perfect
 */

import type { PatternTemplate, ModuleInfo } from './types';

export class PatternRebuilder {
  /**
   * Rebuild removed sections using LEARNED pattern templates
   * Uses actual pixel data, not generic shapes
   */
  static rebuild(
    imageData: ImageData,
    removalMask: Uint8Array,
    moduleGrid: ModuleInfo[],
    templates: PatternTemplate,
    correctBits: Uint8Array
  ): number {
    const width = imageData.width;
    let rebuiltModules = 0;

    for (const mod of moduleGrid) {
      // Only rebuild data modules that had pixels removed
      if (mod.type !== 'data') continue;

      // Check if this module has any removed pixels
      if (!this.moduleHasRemovedPixels(mod, removalMask, width)) continue;

      // Get correct bit value from RS decoding (or from grid)
      const bitValue = correctBits[mod.index] ?? mod.value;

      // Choose template based on bit value
      const template = bitValue === 1 ? templates.black : templates.white;

      // Paste template pixels
      this.pasteTemplate(
        imageData,
        template,
        templates.moduleWidth,
        templates.moduleHeight,
        mod.pixelX,
        mod.pixelY,
        removalMask
      );

      rebuiltModules++;
    }

    console.log(`Rebuilt ${rebuiltModules} modules with learned pattern`);
    return rebuiltModules;
  }

  /**
   * Check if a module has any removed pixels in the mask
   */
  private static moduleHasRemovedPixels(
    mod: ModuleInfo,
    mask: Uint8Array,
    width: number
  ): boolean {
    const startX = Math.floor(mod.pixelX);
    const startY = Math.floor(mod.pixelY);
    const endX = Math.floor(mod.pixelX + mod.pixelWidth);
    const endY = Math.floor(mod.pixelY + mod.pixelHeight);

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        if (mask[y * width + x] === 1) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Paste template pixels into image at specified position.
   * Only overwrites pixels that are in the removal mask.
   */
  private static pasteTemplate(
    imageData: ImageData,
    template: Uint8ClampedArray,
    templateWidth: number,
    templateHeight: number,
    posX: number,
    posY: number,
    mask: Uint8Array
  ): void {
    const imgWidth = imageData.width;

    for (let dy = 0; dy < templateHeight; dy++) {
      for (let dx = 0; dx < templateWidth; dx++) {
        const px = Math.floor(posX + dx);
        const py = Math.floor(posY + dy);

        // Bounds check
        if (px < 0 || px >= imgWidth || py < 0 || py >= imageData.height) continue;

        // Only replace if in removal mask
        if (mask[py * imgWidth + px] !== 1) continue;

        const templateIdx = (dy * templateWidth + dx) * 4;
        const imageIdx = (py * imgWidth + px) * 4;

        // Check template bounds
        if (templateIdx + 3 >= template.length) continue;

        imageData.data[imageIdx] = template[templateIdx];         // R
        imageData.data[imageIdx + 1] = template[templateIdx + 1]; // G
        imageData.data[imageIdx + 2] = template[templateIdx + 2]; // B
        imageData.data[imageIdx + 3] = 255;                        // A (fully opaque)
      }
    }
  }
}
