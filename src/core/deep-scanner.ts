/**
 * QREndless — Deep Scanner
 * ──────────────────────────
 * Scans ENTIRE image to find ALL logos/watermarks at ANY position.
 * No center bias — scans every pixel and uses flood-fill blob detection.
 *
 * Detection strategies:
 *   1. Semi-transparent pixels (alpha < 255)
 *   2. Non-binary colors (grays, colors, gradients)
 *   3. Unexpected patterns vs QR module grid
 */

import type { LogoRegion, LogoPosition, Pixel, BoundingBox } from './types';

export class DeepScanner {
  private static readonly MIN_LOGO_SIZE = 50; // minimum pixels for a valid logo blob
  private static readonly ANOMALY_THRESHOLD = {
    darkMax: 30,
    lightMin: 225,
    colorDiff: 20,
    alphaMin: 250,
  };

  /**
   * Deep scan ENTIRE image to find ALL logos/watermarks
   * NO position bias - scans every pixel
   */
  static scan(imageData: ImageData): LogoRegion[] {
    const width = imageData.width;
    const height = imageData.height;

    console.log(`Deep scanning ${width}x${height} image...`);

    // Step 1: Build anomaly map
    const anomalyMap = this.buildAnomalyMap(imageData);
    const anomalyCount = anomalyMap.reduce((sum, v) => sum + v, 0);
    console.log(`Found ${anomalyCount} anomalous pixels`);

    // Step 2: Find all connected blobs
    const blobs = this.findAllBlobs(anomalyMap, width, height);
    console.log(`Found ${blobs.length} blobs`);

    // Step 3: Filter valid logo candidates
    const logos = blobs
      .filter(blob => blob.pixels.length >= this.MIN_LOGO_SIZE)
      .map((blob, idx) => this.blobToLogoRegion(blob, idx, width, height));

    console.log(`Filtered to ${logos.length} valid logo(s):`);
    logos.forEach(logo => {
      console.log(`  - ${logo.position} (${logo.pixelCount} pixels, bounds: ${logo.bounds.width}x${logo.bounds.height})`);
    });

    return logos;
  }

  /**
   * Build anomaly map: 1 = anomaly (potential logo), 0 = normal QR pixel
   */
  private static buildAnomalyMap(imageData: ImageData): Uint8Array {
    const width = imageData.width;
    const height = imageData.height;
    const map = new Uint8Array(width * height);
    const data = imageData.data;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        if (this.isAnomalous(r, g, b, a)) {
          map[y * width + x] = 1;
        }
      }
    }

    return map;
  }

  /**
   * Check if a pixel is anomalous (not part of clean QR)
   */
  private static isAnomalous(r: number, g: number, b: number, a: number): boolean {
    const t = this.ANOMALY_THRESHOLD;

    // Check 1: Semi-transparent (definitely not QR)
    if (a < t.alphaMin) return true;

    // Check 2: Not pure black or pure white
    const isDefinitelyDark = r < t.darkMax && g < t.darkMax && b < t.darkMax;
    const isDefinitelyLight = r > t.lightMin && g > t.lightMin && b > t.lightMin;

    if (!isDefinitelyDark && !isDefinitelyLight) return true;

    // Check 3: Colored (not pure black/white)
    const maxDiff = Math.max(
      Math.abs(r - g),
      Math.abs(g - b),
      Math.abs(r - b)
    );
    if (maxDiff > t.colorDiff) return true;

    return false;
  }

  /**
   * Find all connected blobs using iterative flood fill
   * Works anywhere in image - corners, edges, center, multiple
   */
  private static findAllBlobs(
    map: Uint8Array,
    width: number,
    height: number
  ): { pixels: Pixel[]; bounds: BoundingBox }[] {
    const visited = new Uint8Array(width * height);
    const blobs: { pixels: Pixel[]; bounds: BoundingBox }[] = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const key = y * width + x;
        if (visited[key] === 1) continue;
        if (map[key] === 0) continue;

        // Found unvisited anomaly - trace the blob
        const blob = this.floodFill(x, y, map, visited, width, height);
        if (blob.pixels.length > 0) {
          blobs.push(blob);
        }
      }
    }

    return blobs;
  }

  /**
   * Iterative flood fill (avoids stack overflow on large blobs)
   */
  private static floodFill(
    startX: number,
    startY: number,
    map: Uint8Array,
    visited: Uint8Array,
    width: number,
    height: number
  ): { pixels: Pixel[]; bounds: BoundingBox } {
    const pixels: Pixel[] = [];
    const stack: number[] = [startY * width + startX];

    let minX = startX, maxX = startX;
    let minY = startY, maxY = startY;

    while (stack.length > 0) {
      const key = stack.pop()!;

      if (visited[key] === 1) continue;
      if (map[key] === 0) continue;

      const x = key % width;
      const y = Math.floor(key / width);

      visited[key] = 1;
      pixels.push({ x, y });

      // Update bounds
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      // Check 4 neighbors (add to stack)
      if (x + 1 < width) stack.push(y * width + (x + 1));
      if (x - 1 >= 0) stack.push(y * width + (x - 1));
      if (y + 1 < height) stack.push((y + 1) * width + x);
      if (y - 1 >= 0) stack.push((y - 1) * width + x);
    }

    return {
      pixels,
      bounds: {
        minX, maxX, minY, maxY,
        width: maxX - minX + 1,
        height: maxY - minY + 1,
      }
    };
  }

  /**
   * Convert blob to LogoRegion with position classification
   */
  private static blobToLogoRegion(
    blob: { pixels: Pixel[]; bounds: BoundingBox },
    id: number,
    imageWidth: number,
    imageHeight: number
  ): LogoRegion {
    const centerX = (blob.bounds.minX + blob.bounds.maxX) / 2;
    const centerY = (blob.bounds.minY + blob.bounds.maxY) / 2;

    return {
      id,
      pixels: blob.pixels,
      bounds: blob.bounds,
      centerX,
      centerY,
      position: this.classifyPosition(centerX, centerY, imageWidth, imageHeight),
      pixelCount: blob.pixels.length,
    };
  }

  /**
   * Classify logo position: center, corner, or edge
   */
  private static classifyPosition(
    cx: number,
    cy: number,
    width: number,
    height: number
  ): LogoPosition {
    const rx = cx / width;   // 0.0 to 1.0
    const ry = cy / height;  // 0.0 to 1.0

    // Corner detection (within 30% of corner)
    if (rx < 0.3 && ry < 0.3) return 'top-left-corner';
    if (rx > 0.7 && ry < 0.3) return 'top-right-corner';
    if (rx < 0.3 && ry > 0.7) return 'bottom-left-corner';
    if (rx > 0.7 && ry > 0.7) return 'bottom-right-corner';

    // Edge detection
    if (ry < 0.2) return 'top-edge';
    if (ry > 0.8) return 'bottom-edge';
    if (rx < 0.2) return 'left-edge';
    if (rx > 0.8) return 'right-edge';

    return 'center';
  }
}
