/**
 * QREndless — Pattern Learner
 * ────────────────────────────
 * Learns the QR's actual pixel pattern from clean (undamaged) areas.
 * Returns REAL pixel templates, not fake defaults.
 *
 * How it works:
 *   1. Find modules NOT covered by any logo
 *   2. Extract actual pixel data from those clean modules
 *   3. Average all dark module samples → black template
 *   4. Average all light module samples → white template
 *   5. Result: templates that perfectly match the QR's style
 */

import type { LogoRegion, PatternTemplate, ModuleInfo } from './types';

export class PatternLearner {
  private static readonly MIN_SAMPLES = 20;

  /**
   * Learn the QR's actual pixel pattern from clean areas
   * Returns REAL pixel templates, not fake defaults
   */
  static learn(
    imageData: ImageData,
    moduleGrid: ModuleInfo[],
    logoRegions: LogoRegion[]
  ): PatternTemplate | null {
    console.log('Learning QR pattern from clean modules...');

    // Build set of pixels covered by logos (fast lookup)
    const logoPixelSet = this.buildLogoPixelSet(logoRegions, imageData.width);

    // Collect real pixel samples
    const blackSamples: Uint8ClampedArray[] = [];
    const whiteSamples: Uint8ClampedArray[] = [];

    for (const mod of moduleGrid) {
      // Skip if part of logo
      if (this.isModuleInLogos(mod, logoPixelSet, imageData.width)) continue;

      // Only sample data modules (skip finder/timing/alignment)
      if (mod.type !== 'data') continue;

      // Extract actual pixel data from this module
      const pixels = this.extractModulePixels(
        imageData,
        mod.pixelX,
        mod.pixelY,
        mod.pixelWidth,
        mod.pixelHeight
      );

      if (mod.value === 1) {
        blackSamples.push(pixels);
      } else {
        whiteSamples.push(pixels);
      }
    }

    console.log(`Collected: ${blackSamples.length} black, ${whiteSamples.length} white samples`);

    // Need enough samples
    if (blackSamples.length < this.MIN_SAMPLES || whiteSamples.length < this.MIN_SAMPLES) {
      console.warn(`Insufficient samples (need ${this.MIN_SAMPLES}+ each)`);
      return null;
    }

    // Average pixel arrays to create master templates
    const moduleWidth = moduleGrid[0].pixelWidth;
    const moduleHeight = moduleGrid[0].pixelHeight;
    const templateSize = moduleWidth * moduleHeight * 4; // RGBA

    const blackTemplate = this.averagePixelArrays(blackSamples, templateSize);
    const whiteTemplate = this.averagePixelArrays(whiteSamples, templateSize);

    // Calculate confidence based on variance
    const blackVariance = this.calculateVariance(blackSamples, blackTemplate);
    const whiteVariance = this.calculateVariance(whiteSamples, whiteTemplate);
    const avgVariance = (blackVariance + whiteVariance) / 2;
    const confidence = Math.max(0, 1 - (avgVariance / 10000)); // Normalize

    console.log(`Pattern learned with confidence: ${(confidence * 100).toFixed(1)}%`);

    return {
      black: blackTemplate,
      white: whiteTemplate,
      moduleWidth,
      moduleHeight,
      sampleCount: blackSamples.length + whiteSamples.length,
      confidence,
    };
  }

  /**
   * Extract raw pixel data from a module region
   */
  private static extractModulePixels(
    imageData: ImageData,
    x: number,
    y: number,
    width: number,
    height: number
  ): Uint8ClampedArray {
    const pixels = new Uint8ClampedArray(width * height * 4);
    const srcWidth = imageData.width;

    let dstIdx = 0;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        const srcX = Math.floor(x + dx);
        const srcY = Math.floor(y + dy);

        if (srcX < 0 || srcX >= srcWidth || srcY < 0 || srcY >= imageData.height) {
          dstIdx += 4;
          continue;
        }

        const srcIdx = (srcY * srcWidth + srcX) * 4;
        pixels[dstIdx++] = imageData.data[srcIdx];
        pixels[dstIdx++] = imageData.data[srcIdx + 1];
        pixels[dstIdx++] = imageData.data[srcIdx + 2];
        pixels[dstIdx++] = imageData.data[srcIdx + 3];
      }
    }

    return pixels;
  }

  /**
   * Average multiple pixel arrays to get master template
   */
  private static averagePixelArrays(
    samples: Uint8ClampedArray[],
    size: number
  ): Uint8ClampedArray {
    const avg = new Uint8ClampedArray(size);
    const count = samples.length;

    for (let i = 0; i < size; i++) {
      let sum = 0;
      for (let s = 0; s < count; s++) {
        sum += samples[s][i];
      }
      avg[i] = Math.round(sum / count);
    }

    return avg;
  }

  /**
   * Calculate variance to measure pattern consistency
   */
  private static calculateVariance(
    samples: Uint8ClampedArray[],
    template: Uint8ClampedArray
  ): number {
    let totalVariance = 0;
    let count = 0;

    for (const sample of samples) {
      for (let i = 0; i < sample.length; i++) {
        const diff = sample[i] - template[i];
        totalVariance += diff * diff;
        count++;
      }
    }

    return count > 0 ? totalVariance / count : 0;
  }

  /**
   * Build fast lookup set of logo pixels
   */
  private static buildLogoPixelSet(logos: LogoRegion[], width: number): Set<number> {
    const set = new Set<number>();
    for (const logo of logos) {
      for (const pixel of logo.pixels) {
        set.add(pixel.y * width + pixel.x);
      }
    }
    return set;
  }

  /**
   * Check if module overlaps any logo
   */
  private static isModuleInLogos(
    mod: ModuleInfo,
    logoPixelSet: Set<number>,
    width: number
  ): boolean {
    const startX = Math.floor(mod.pixelX);
    const startY = Math.floor(mod.pixelY);
    const endX = Math.floor(mod.pixelX + mod.pixelWidth);
    const endY = Math.floor(mod.pixelY + mod.pixelHeight);

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        if (logoPixelSet.has(y * width + x)) {
          return true;
        }
      }
    }

    return false;
  }
}
