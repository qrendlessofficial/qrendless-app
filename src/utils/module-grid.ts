/**
 * QREndless — Module Grid Builder
 * ────────────────────────────────
 * Builds a complete QR module grid from decoded QR data.
 * Maps each module position to pixel coordinates and classifies
 * the module type (finder, timing, alignment, format, version, separator, data).
 */

import type { ModuleInfo, QRDecodedData } from '../core/types';

export class ModuleGridBuilder {
  /**
   * Build complete module grid from decoded QR data
   */
  static build(decoded: QRDecodedData): ModuleInfo[] {
    const modules: ModuleInfo[] = [];
    const moduleCount = decoded.moduleCount;
    const moduleSize = decoded.moduleSize;
    const startX = decoded.location.topLeft.x;
    const startY = decoded.location.topLeft.y;

    for (let gy = 0; gy < moduleCount; gy++) {
      for (let gx = 0; gx < moduleCount; gx++) {
        const index = gy * moduleCount + gx;
        const pixelX = startX + gx * moduleSize;
        const pixelY = startY + gy * moduleSize;

        modules.push({
          index,
          gridX: gx,
          gridY: gy,
          pixelX,
          pixelY,
          pixelWidth: Math.ceil(moduleSize),
          pixelHeight: Math.ceil(moduleSize),
          value: 0, // Will be sampled
          type: this.classifyModule(gx, gy, moduleCount, decoded.version),
        });
      }
    }

    return modules;
  }

  /**
   * Sample module values from image
   */
  static sampleValues(
    modules: ModuleInfo[],
    imageData: ImageData
  ): void {
    for (const mod of modules) {
      mod.value = this.sampleModuleValue(imageData, mod);
    }
  }

  private static sampleModuleValue(imageData: ImageData, mod: ModuleInfo): 0 | 1 {
    // Sample center of module (inner 40% for rounded-dot QRs)
    const innerRatio = 0.4;
    const centerX = Math.floor(mod.pixelX + mod.pixelWidth * (0.5));
    const centerY = Math.floor(mod.pixelY + mod.pixelHeight * (0.5));

    if (centerX < 0 || centerX >= imageData.width) return 0;
    if (centerY < 0 || centerY >= imageData.height) return 0;

    const idx = (centerY * imageData.width + centerX) * 4;
    const r = imageData.data[idx];
    const g = imageData.data[idx + 1];
    const b = imageData.data[idx + 2];
    const brightness = (r + g + b) / 3;

    return brightness < 128 ? 1 : 0;
  }

  /**
   * Classify module type by position
   */
  private static classifyModule(
    x: number,
    y: number,
    count: number,
    version: number
  ): ModuleInfo['type'] {
    // Finder patterns (7x7 in three corners)
    if (this.isInFinderPattern(x, y, count)) return 'finder';

    // Separators (around finder patterns)
    if (this.isInSeparator(x, y, count)) return 'separator';

    // Timing patterns (row 6 and column 6)
    if (x === 6 || y === 6) return 'timing';

    // Alignment patterns (version 2+)
    if (version >= 2 && this.isInAlignmentPattern(x, y, count, version)) {
      return 'alignment';
    }

    // Format info areas
    if (this.isInFormatInfo(x, y, count)) return 'format';

    // Version info (version 7+)
    if (version >= 7 && this.isInVersionInfo(x, y, count)) return 'version';

    return 'data';
  }

  private static isInFinderPattern(x: number, y: number, count: number): boolean {
    // Top-left finder
    if (x < 7 && y < 7) return true;
    // Top-right finder
    if (x >= count - 7 && y < 7) return true;
    // Bottom-left finder
    if (x < 7 && y >= count - 7) return true;
    return false;
  }

  private static isInSeparator(x: number, y: number, count: number): boolean {
    // Around top-left finder
    if ((x === 7 && y < 8) || (y === 7 && x < 8)) return true;
    // Around top-right finder
    if ((x === count - 8 && y < 8) || (y === 7 && x >= count - 8)) return true;
    // Around bottom-left finder
    if ((x === 7 && y >= count - 8) || (y === count - 8 && x < 8)) return true;
    return false;
  }

  private static isInAlignmentPattern(
    x: number,
    y: number,
    count: number,
    version: number
  ): boolean {
    const positions = this.getAlignmentPositions(version);
    for (const py of positions) {
      for (const px of positions) {
        if (Math.abs(x - px) <= 2 && Math.abs(y - py) <= 2) {
          // Not overlapping finder patterns
          if (px < 8 && py < 8) continue;
          if (px < 8 && py >= count - 8) continue;
          if (px >= count - 8 && py < 8) continue;
          return true;
        }
      }
    }
    return false;
  }

  private static getAlignmentPositions(version: number): number[] {
    // Simplified - full table exists in ISO 18004
    const table: Record<number, number[]> = {
      1: [],
      2: [6, 18],
      3: [6, 22],
      4: [6, 26],
      5: [6, 30],
      6: [6, 34],
      7: [6, 22, 38],
      8: [6, 24, 42],
      9: [6, 26, 46],
      10: [6, 28, 50],
      11: [6, 30, 54],
      12: [6, 32, 58],
      13: [6, 34, 62],
      14: [6, 26, 46, 66],
      15: [6, 26, 48, 70],
    };
    return table[version] || [];
  }

  private static isInFormatInfo(x: number, y: number, count: number): boolean {
    // Around top-left finder
    if (x === 8 && y <= 8) return true;
    if (y === 8 && x <= 8) return true;
    // Right side
    if (y === 8 && x >= count - 8) return true;
    // Bottom
    if (x === 8 && y >= count - 7) return true;
    return false;
  }

  private static isInVersionInfo(x: number, y: number, count: number): boolean {
    // Top-right 3x6 block
    if (x >= count - 11 && x <= count - 9 && y <= 5) return true;
    // Bottom-left 6x3 block
    if (y >= count - 11 && y <= count - 9 && x <= 5) return true;
    return false;
  }
}
