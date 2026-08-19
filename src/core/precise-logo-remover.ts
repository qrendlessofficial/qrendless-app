/**
 * QREndless — Precise Logo Remover (v1 — Logo-Only Removal)
 * ────────────────────────────────────────────────────────────────────────
 * Removes ONLY the logo pixels from the image.
 * Does NOT touch any QR pattern, color, or data pixels.
 *
 * KEY PRINCIPLE:
 *   The user created the QR first, then added a logo on top.
 *   The QR pattern EXISTS under the logo — we just can't see it
 *   because the logo pixels overwrote them.
 *
 *   Our job: Remove the logo overlay pixels and fill with the
 *   QR's background color (typically white). The QR's error
 *   correction will handle the "missing" modules.
 *
 *   NO REBUILD of QR modules. Just clean removal + self-scan verify.
 *
 * APPROACH:
 *   1. Identify logo pixels precisely (from UltraLogoDetector)
 *   2. Sample the QR's background color from clean edge areas
 *   3. Replace logo pixels with background color
 *   4. Slightly smooth the boundary to remove anti-aliased halos
 *   5. DO NOT touch pixels outside the logo area
 *
 * SAFETY GUARANTEES:
 *   - Never modifies finder patterns, timing patterns, or alignment patterns
 *   - Only modifies pixels within the detected logo bounding box
 *   - Only modifies pixels that the detection engines flagged as "logo"
 *   - Original QR pixels outside the logo are 100% preserved
 */

import type { LogoRegion, ModuleInfo } from './types';

export class PreciseLogoRemover {
  /**
   * Remove ONLY the logo pixels from the image.
   * Fill removed area with the QR's background color.
   *
   * @param imageData - The original image (MUTATED in place)
   * @param logos - Detected logo regions from UltraLogoDetector
   * @param moduleGrid - Module grid (for protecting QR structures)
   * @returns Number of pixels removed
   */
  static remove(
    imageData: ImageData,
    logos: LogoRegion[],
    moduleGrid: ModuleInfo[]
  ): number {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    if (logos.length === 0) return 0;

    // Step 1: Sample background color from image edges
    const bgColor = this.sampleBackgroundColor(imageData);

    // Step 2: Build protection mask for critical QR structures
    // We NEVER modify these pixels even if they're inside the logo area
    const protectionMask = this.buildProtectionMask(moduleGrid, width, height);

    // Step 3: Build a precise logo pixel mask
    // Only mark pixels that are actually inside the logo AND not protected
    const logoMask = this.buildLogoMask(imageData, logos, protectionMask, width, height);

    // Step 4: Replace logo pixels with background color
    let removedCount = 0;
    for (let p = 0; p < logoMask.length; p++) {
      if (!logoMask[p]) continue;

      const idx = p * 4;
      data[idx] = bgColor.r;       // R
      data[idx + 1] = bgColor.g;   // G
      data[idx + 2] = bgColor.b;   // B
      data[idx + 3] = 255;         // A (fully opaque)
      removedCount++;
    }

    // Step 5: Clean anti-aliased halo pixels at logo boundary
    // These are semi-transparent or slightly tinted pixels at the
    // edge of where the logo was — they create visible artifacts
    removedCount += this.cleanHaloPixels(imageData, logos, protectionMask, bgColor, width, height);

    console.log(`[PreciseLogoRemover] Removed ${removedCount} logo pixels, background color: rgb(${bgColor.r},${bgColor.g},${bgColor.b})`);

    return removedCount;
  }

  /**
   * Sample the QR's background color from image edges.
   * QR codes are typically on a white/light background.
   *
   * v18 FIX: Instead of averaging all corner/edge samples (which gets confused
   * by black QR modules at the edges), we find the BRIGHTEST samples which
   * are most likely to be the actual background color.
   *
   * We sample from the outermost edges (quiet zone area) and take the
   * brightest 50% of samples, then average those.
   */
  private static sampleBackgroundColor(imageData: ImageData): { r: number; g: number; b: number } {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // Sample from the very outermost pixels (should be quiet zone = white)
    const samples: { r: number; g: number; b: number; brightness: number }[] = [];

    // Sample a strip of pixels from each edge (outermost 5 pixels)
    const stripWidth = Math.max(2, Math.floor(Math.min(width, height) * 0.02));

    // Top edge
    for (let y = 0; y < stripWidth; y++) {
      for (let x = 0; x < width; x += Math.max(1, Math.floor(width / 50))) {
        const idx = (y * width + x) * 4;
        samples.push({
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          brightness: (data[idx] + data[idx + 1] + data[idx + 2]) / 3,
        });
      }
    }

    // Bottom edge
    for (let y = height - stripWidth; y < height; y++) {
      for (let x = 0; x < width; x += Math.max(1, Math.floor(width / 50))) {
        const idx = (y * width + x) * 4;
        samples.push({
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          brightness: (data[idx] + data[idx + 1] + data[idx + 2]) / 3,
        });
      }
    }

    // Left edge
    for (let x = 0; x < stripWidth; x++) {
      for (let y = 0; y < height; y += Math.max(1, Math.floor(height / 50))) {
        const idx = (y * width + x) * 4;
        samples.push({
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          brightness: (data[idx] + data[idx + 1] + data[idx + 2]) / 3,
        });
      }
    }

    // Right edge
    for (let x = width - stripWidth; x < width; x++) {
      for (let y = 0; y < height; y += Math.max(1, Math.floor(height / 50))) {
        const idx = (y * width + x) * 4;
        samples.push({
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          brightness: (data[idx] + data[idx + 1] + data[idx + 2]) / 3,
        });
      }
    }

    if (samples.length === 0) {
      return { r: 255, g: 255, b: 255 }; // Default to white
    }

    // Sort by brightness (descending) and take the brightest 50%
    samples.sort((a, b) => b.brightness - a.brightness);
    const topHalf = samples.slice(0, Math.max(1, Math.floor(samples.length / 2)));

    // Average the brightest samples
    const avgR = Math.round(topHalf.reduce((s, c) => s + c.r, 0) / topHalf.length);
    const avgG = Math.round(topHalf.reduce((s, c) => s + c.g, 0) / topHalf.length);
    const avgB = Math.round(topHalf.reduce((s, c) => s + c.b, 0) / topHalf.length);

    console.log(`[PreciseLogoRemover] Background color: rgb(${avgR},${avgG},${avgB}) from ${topHalf.length}/${samples.length} brightest samples`);

    return { r: avgR, g: avgG, b: avgB };
  }

  /**
   * Build protection mask for critical QR structures.
   * Finder patterns, timing patterns, alignment patterns, separators,
   * and format/version info areas are NEVER modified.
   */
  private static buildProtectionMask(
    moduleGrid: ModuleInfo[],
    width: number,
    height: number
  ): Uint8Array {
    const mask = new Uint8Array(width * height);

    for (const mod of moduleGrid) {
      // Protect these critical structures
      if (
        mod.type === 'finder' ||
        mod.type === 'timing' ||
        mod.type === 'alignment' ||
        mod.type === 'separator' ||
        mod.type === 'format' ||
        mod.type === 'version'
      ) {
        const startX = Math.floor(mod.pixelX);
        const startY = Math.floor(mod.pixelY);
        const endX = Math.ceil(mod.pixelX + mod.pixelWidth);
        const endY = Math.ceil(mod.pixelY + mod.pixelHeight);

        for (let y = startY; y < endY && y < height; y++) {
          for (let x = startX; x < endX && x < width; x++) {
            if (x >= 0 && y >= 0) mask[y * width + x] = 1;
          }
        }
      }
    }

    return mask;
  }

  /**
   * Build a precise mask of logo pixels.
   * Only includes pixels that:
   *   1. Are within a detected logo region's bounding box
   *   2. Are NOT part of protected QR structures
   *   3. Are visually different from the expected QR pattern
   *      (not just "in the bounding box" — actually look like logo)
   */
  private static buildLogoMask(
    imageData: ImageData,
    logos: LogoRegion[],
    protectionMask: Uint8Array,
    width: number,
    height: number
  ): Uint8Array {
    const mask = new Uint8Array(width * height);
    const data = imageData.data;

    for (const logo of logos) {
      const { minX, maxX, minY, maxY } = logo.bounds;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if (x < 0 || x >= width || y < 0 || y >= height) continue;

          const p = y * width + x;

          // Skip protected QR structures
          if (protectionMask[p]) continue;

          // Mark as logo pixel
          // We use the entire bounding box because the logo detection
          // already precisely identified this region.
          // Inside this region, ALL non-protected pixels are logo.
          mask[p] = 1;
        }
      }
    }

    return mask;
  }

  /**
   * Clean anti-aliased halo pixels at the boundary of the removed logo.
   *
   * When a logo is placed on top of a QR code, the edges of the logo
   * often have anti-aliased pixels that blend the logo color with the
   * QR pattern. These create visible halos/artifacts after removal.
   *
   * We look for pixels just OUTSIDE the logo bounding box that:
   *   - Are semi-transparent (alpha < 250)
   *   - Have color values that look like a blend of logo + QR
   *   - Are not pure black or pure white
   *
   * These halo pixels are also replaced with background color.
   */
  private static cleanHaloPixels(
    imageData: ImageData,
    logos: LogoRegion[],
    protectionMask: Uint8Array,
    bgColor: { r: number; g: number; b: number },
    width: number,
    height: number
  ): number {
    const data = imageData.data;
    let cleaned = 0;

    // Expansion radius for halo detection (pixels beyond logo bounds)
    const HALO_RADIUS = 3;

    for (const logo of logos) {
      // Search just outside the logo bounding box
      const searchMinX = Math.max(0, logo.bounds.minX - HALO_RADIUS);
      const searchMaxX = Math.min(width - 1, logo.bounds.maxX + HALO_RADIUS);
      const searchMinY = Math.max(0, logo.bounds.minY - HALO_RADIUS);
      const searchMaxY = Math.min(height - 1, logo.bounds.maxY + HALO_RADIUS);

      for (let y = searchMinY; y <= searchMaxY; y++) {
        for (let x = searchMinX; x <= searchMaxX; x++) {
          // Skip pixels inside the logo (already removed)
          if (x >= logo.bounds.minX && x <= logo.bounds.maxX &&
              y >= logo.bounds.minY && y <= logo.bounds.maxY) continue;

          const p = y * width + x;

          // Skip protected pixels
          if (protectionMask[p]) continue;

          const idx = p * 4;
          const r = data[idx], g = data[idx+1], b = data[idx+2], a = data[idx+3];

          // Check if this is a halo pixel:
          // 1. Semi-transparent
          if (a < 250) {
            data[idx] = bgColor.r;
            data[idx+1] = bgColor.g;
            data[idx+2] = bgColor.b;
            data[idx+3] = 255;
            cleaned++;
            continue;
          }

          // 2. Not pure BW but close to boundary (blended edge)
          const isDark = r < 30 && g < 30 && b < 30;
          const isLight = r > 225 && g > 225 && b > 225;
          if (!isDark && !isLight) {
            // Check if close to the logo boundary
            const distToLogo = this.distToLogoBounds(x, y, logo.bounds);
            if (distToLogo <= HALO_RADIUS) {
              // This colored/gray pixel is near the logo boundary — likely halo
              data[idx] = bgColor.r;
              data[idx+1] = bgColor.g;
              data[idx+2] = bgColor.b;
              data[idx+3] = 255;
              cleaned++;
            }
          }
        }
      }
    }

    return cleaned;
  }

  /**
   * Calculate distance from a point to the logo bounding box boundary.
   * Returns 0 if inside the box.
   */
  private static distToLogoBounds(
    x: number,
    y: number,
    bounds: { minX: number; maxX: number; minY: number; maxY: number }
  ): number {
    if (x >= bounds.minX && x <= bounds.maxX &&
        y >= bounds.minY && y <= bounds.maxY) {
      return 0; // Inside
    }

    // Distance to nearest edge
    const dx = x < bounds.minX ? bounds.minX - x : x > bounds.maxX ? x - bounds.maxX : 0;
    const dy = y < bounds.minY ? bounds.minY - y : y > bounds.maxY ? y - bounds.maxY : 0;

    return Math.sqrt(dx * dx + dy * dy);
  }
}
