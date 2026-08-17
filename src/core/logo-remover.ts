/**
 * QREndless — Logo Remover
 * ─────────────────────────
 * Builds a removal mask from detected logos.
 * Protects critical QR structures (finder, timing, alignment, separator)
 * from being modified — ONLY logo pixels are marked for removal.
 * Dilates mask to cover anti-aliased edges.
 */

import type { LogoRegion, ModuleInfo } from './types';

export class LogoRemover {
  /**
   * Build removal mask from detected logos
   * Excludes finder patterns and other critical QR structures
   */
  static buildRemovalMask(
    imageData: ImageData,
    logos: LogoRegion[],
    moduleGrid: ModuleInfo[]
  ): Uint8Array {
    const width = imageData.width;
    const height = imageData.height;
    const mask = new Uint8Array(width * height);

    // Mark all logo pixels for removal
    for (const logo of logos) {
      for (const pixel of logo.pixels) {
        mask[pixel.y * width + pixel.x] = 1;
      }
    }

    // CRITICAL: Unmark pixels that belong to protected QR structures
    this.protectCriticalStructures(mask, moduleGrid, width);

    // Clear the entire logo area with background color before painting
    // This prevents semi-transparent ghost/blur artifacts
    this.clearLogoArea(imageData, logos, moduleGrid);

    // Dilate mask by 2 pixels to cover anti-aliased edges
    return this.dilateMask(mask, width, height, 2);
  }

  /**
   * Protect finder patterns, timing patterns, etc.
   */
  private static protectCriticalStructures(
    mask: Uint8Array,
    moduleGrid: ModuleInfo[],
    width: number
  ): void {
    for (const mod of moduleGrid) {
      // Protect these structures - NEVER remove them
      if (
        mod.type === 'finder' ||
        mod.type === 'timing' ||
        mod.type === 'alignment' ||
        mod.type === 'separator'
      ) {
        const startX = Math.floor(mod.pixelX);
        const startY = Math.floor(mod.pixelY);
        const endX = Math.ceil(mod.pixelX + mod.pixelWidth);
        const endY = Math.ceil(mod.pixelY + mod.pixelHeight);

        for (let y = startY; y < endY; y++) {
          for (let x = startX; x < endX; x++) {
            mask[y * width + x] = 0; // Unmark - don't remove
          }
        }
      }
    }
  }

  /**
   * Clear the entire logo area with background color BEFORE painting modules.
   * This prevents semi-transparent ghost/blur artifacts from the logo
   * showing through the newly painted modules.
   */
  private static clearLogoArea(
    imageData: ImageData,
    logos: LogoRegion[],
    moduleGrid: ModuleInfo[]
  ): void {
    const width = imageData.width;
    const data = imageData.data;

    // Sample background color from image edges (typically white)
    let bgColorR = 255, bgColorG = 255, bgColorB = 255;

    // Sample from corners to get actual background color
    const samples: number[] = [];
    const samplePositions = [
      [0, 0], [width - 1, 0], [0, imageData.height - 1], [width - 1, imageData.height - 1]
    ];
    for (const [sx, sy] of samplePositions) {
      const idx = (sy * width + sx) * 4;
      samples.push((data[idx] + data[idx + 1] + data[idx + 2]) / 3);
    }
    const avgBg = samples.reduce((a, b) => a + b, 0) / samples.length;
    bgColorR = bgColorG = bgColorB = Math.round(avgBg);

    // Estimate module size for expansion
    const moduleSize = moduleGrid.length > 0 ? moduleGrid[0].pixelWidth : 10;
    const expand = Math.ceil(moduleSize * 2); // Expand by 2 module widths

    for (const logo of logos) {
      const x1 = Math.max(0, logo.bounds.minX - expand);
      const y1 = Math.max(0, logo.bounds.minY - expand);
      const x2 = Math.min(width - 1, logo.bounds.maxX + expand);
      const y2 = Math.min(imageData.height - 1, logo.bounds.maxY + expand);

      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const idx = (y * width + x) * 4;
          data[idx] = bgColorR;
          data[idx + 1] = bgColorG;
          data[idx + 2] = bgColorB;
          data[idx + 3] = 255; // Fully opaque
        }
      }
    }
  }

  /**
   * Dilate mask by N pixels to cover anti-aliased edges
   */
  private static dilateMask(
    mask: Uint8Array,
    width: number,
    height: number,
    pixels: number
  ): Uint8Array {
    let current = mask;

    for (let iter = 0; iter < pixels; iter++) {
      const next = new Uint8Array(current.length);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = y * width + x;

          if (current[idx] === 1) {
            next[idx] = 1;
            continue;
          }

          // Check 4 neighbors
          if (
            (x > 0 && current[idx - 1] === 1) ||
            (x < width - 1 && current[idx + 1] === 1) ||
            (y > 0 && current[idx - width] === 1) ||
            (y < height - 1 && current[idx + width] === 1)
          ) {
            next[idx] = 1;
          }
        }
      }

      current = next;
    }

    return current;
  }
}
