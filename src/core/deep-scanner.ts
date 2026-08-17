/**
 * QREndless — Deep Scanner (v3 — Structural + Pixel Detection)
 * ────────────────────────────────────────────────────────────────
 * Scans ENTIRE image to find ALL logos/watermarks at ANY position.
 *
 * v3 DETECTION STRATEGIES:
 *   Strategy 1 — PIXEL ANOMALY (legacy, works for colored/transparent logos):
 *     - Semi-transparent pixels (alpha < 250)
 *     - Non-binary colors (grays, colors, gradients)
 *     - Channel differences
 *
 *   Strategy 2 — STRUCTURAL COMPARISON (NEW, works for opaque black logos):
 *     - Generate reference QR from decoded payload
 *     - Compare each module's actual value vs expected value
 *     - Modules that disagree with reference = logo-covered
 *     - Large connected blobs of disagreements = logo region
 *
 * v3 PERFORMANCE OPTIMIZATIONS:
 *   1. Downsample large images to 800px max for pixel scanning
 *   2. Use Int32Array for flood fill stack (no GC pressure)
 *   3. Flat pixel arrays in flood fill (push x,y pairs, not objects)
 *   4. Inline anomaly counting (no separate reduce() pass)
 *   5. Early termination for very large anomaly regions
 */

import type { LogoRegion, LogoPosition, Pixel, BoundingBox } from './types';

// Maximum scan resolution — larger images are downsampled
const MAX_SCAN_DIM = 800;
// Minimum pixels for a valid logo blob
const MIN_LOGO_SIZE = 50;
// Maximum pixels for a single anomaly region (QR module noise, not logo)
const MAX_ANOMALY_REGION = 500000;

export class DeepScanner {
  /**
   * Deep scan ENTIRE image to find ALL logos/watermarks.
   * No position bias - scans every pixel.
   *
   * OPTIMIZED: Downsamples large images for fast scanning,
   * then scales coordinates back to original resolution.
   */
  static scan(imageData: ImageData): LogoRegion[] {
    const origWidth = imageData.width;
    const origHeight = imageData.height;

    // SPEED FIX 1: Downsample large images
    let workingData = imageData;
    let scale = 1;

    if (origWidth > MAX_SCAN_DIM || origHeight > MAX_SCAN_DIM) {
      scale = MAX_SCAN_DIM / Math.max(origWidth, origHeight);
      workingData = this.downsample(imageData, scale);
      console.log(`[DeepScanner] Downsampled from ${origWidth}x${origHeight} to ${workingData.width}x${workingData.height} (scale=${scale.toFixed(3)})`);
    }

    const width = workingData.width;
    const height = workingData.height;

    console.log(`[DeepScanner] Pixel-anomaly scanning ${width}x${height} image...`);
    const scanStart = performance.now();

    // Step 1: Build anomaly map (with inline counting)
    const { map: anomalyMap, count: anomalyCount } = this.buildAnomalyMapFast(workingData);
    console.log(`[DeepScanner] Found ${anomalyCount} anomalous pixels in ${(performance.now() - scanStart).toFixed(1)}ms`);

    // Step 2: Find all connected blobs (fast typed-array flood fill)
    const blobs = this.findAllBlobsFast(anomalyMap, width, height);
    console.log(`[DeepScanner] Found ${blobs.length} blobs in ${(performance.now() - scanStart).toFixed(1)}ms`);

    // Step 3: Filter valid logo candidates
    const logos = blobs
      .filter(blob => blob.pixelCount >= MIN_LOGO_SIZE)
      .map((blob, idx) => this.blobToLogoRegion(blob, idx, width, height, scale, origWidth, origHeight));

    const totalTime = performance.now() - scanStart;
    console.log(`[DeepScanner] Pixel scan complete: ${logos.length} valid logo(s) in ${totalTime.toFixed(1)}ms`);
    logos.forEach(logo => {
      console.log(`  - ${logo.position} (${logo.pixelCount} pixels, bounds: ${logo.bounds.width}x${logo.bounds.height})`);
    });

    return logos;
  }

  /**
   * STRUCTURAL LOGO DETECTION (v3 — the key fix for opaque black logos)
   * ─────────────────────────────────────────────────────────────────────
   * Instead of looking at pixel colors, we COMPARE the image against
   * a reference QR generated from the decoded payload.
   *
   * How it works:
   *   1. We have the decoded payload and the QR module grid
   *   2. We have a reference QR generated from that payload
   *   3. For each module, we check: does the image's actual value match the reference?
   *   4. If a large connected region disagrees → it's a logo
   *
   * This detects opaque black logos because:
   *   - Black logo on WHITE QR module → reference=0 (light), actual=1 (dark) → DISAGREE
   *   - Black logo on BLACK QR module → reference=1 (dark), actual=1 (dark) → agree (invisible)
   *   → The disagreeing modules form the logo shape → detected!
   *
   * @param imageData - The original image
   * @param moduleGrid - Module grid with positions and sampled values
   * @param correctBits - Correct module values from reference QR (1=dark, 0=light)
   * @param moduleSize - Size of each QR module in pixels
   */
  static scanStructural(
    imageData: ImageData,
    moduleGrid: Array<{ pixelX: number; pixelY: number; pixelWidth: number; pixelHeight: number; value: number; type: string; gridX: number; gridY: number }>,
    correctBits: Uint8Array,
    moduleSize: number
  ): LogoRegion[] {
    console.log(`[DeepScanner] Structural scanning: comparing ${moduleGrid.length} modules against reference QR...`);
    const scanStart = performance.now();

    const width = imageData.width;
    const height = imageData.height;

    // Build disagreement map at module level
    // disagreement[gridIdx] = 1 means this module disagrees with reference
    const totalModules = moduleGrid.length;
    const disagreementMap = new Uint8Array(totalModules);

    let disagreeCount = 0;
    let dataDisagreeCount = 0;

    for (let i = 0; i < totalModules; i++) {
      const mod = moduleGrid[i];
      const expected = correctBits[i];

      // Sample actual pixel brightness at module center
      const actual = this.sampleModuleBright(imageData, mod.pixelX, mod.pixelY, mod.pixelWidth, mod.pixelHeight);

      if (actual !== expected) {
        disagreementMap[i] = 1;
        disagreeCount++;
        if (mod.type === 'data') dataDisagreeCount++;
      }
    }

    console.log(`[DeepScanner] Module disagreements: ${disagreeCount} total, ${dataDisagreeCount} data modules (${(dataDisagreeCount / totalModules * 100).toFixed(1)}%)`);

    if (disagreeCount === 0) {
      console.log(`[DeepScanner] No structural disagreements found — QR matches reference perfectly`);
      return [];
    }

    // Find connected blobs of disagreeing modules using flood fill on the module grid
    // We need to know the moduleCount (grid width/height) for grid-based flood fill
    const maxGridX = Math.max(...moduleGrid.map(m => m.gridX));
    const maxGridY = Math.max(...moduleGrid.map(m => m.gridY));
    const gridW = maxGridX + 1;
    const gridH = maxGridY + 1;

    const visited = new Uint8Array(totalModules);
    const logoRegions: LogoRegion[] = [];
    const MIN_DISAGREE_MODULES = 4; // At least 4 modules disagreeing to be a logo

    for (let startIdx = 0; startIdx < totalModules; startIdx++) {
      if (visited[startIdx] || !disagreementMap[startIdx]) continue;

      // Flood fill to find connected region of disagreeing modules
      const stack: number[] = [startIdx];
      const regionModules: number[] = []; // indices of modules in this region
      let minGX = Infinity, maxGX = -Infinity;
      let minGY = Infinity, maxGY = -Infinity;

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (visited[idx] || !disagreementMap[idx]) continue;

        visited[idx] = 1;
        const mod = moduleGrid[idx];
        regionModules.push(idx);

        if (mod.gridX < minGX) minGX = mod.gridX;
        if (mod.gridX > maxGX) maxGX = mod.gridX;
        if (mod.gridY < minGY) minGY = mod.gridY;
        if (mod.gridY > maxGY) maxGY = mod.gridY;

        // Add 4-connected neighbors in grid space
        if (mod.gridX > 0) {
          const leftIdx = moduleGrid.findIndex(m => m.gridX === mod.gridX - 1 && m.gridY === mod.gridY);
          if (leftIdx >= 0 && !visited[leftIdx]) stack.push(leftIdx);
        }
        if (mod.gridX < gridW - 1) {
          const rightIdx = moduleGrid.findIndex(m => m.gridX === mod.gridX + 1 && m.gridY === mod.gridY);
          if (rightIdx >= 0 && !visited[rightIdx]) stack.push(rightIdx);
        }
        if (mod.gridY > 0) {
          const upIdx = moduleGrid.findIndex(m => m.gridX === mod.gridX && m.gridY === mod.gridY - 1);
          if (upIdx >= 0 && !visited[upIdx]) stack.push(upIdx);
        }
        if (mod.gridY < gridH - 1) {
          const downIdx = moduleGrid.findIndex(m => m.gridX === mod.gridX && m.gridY === mod.gridY + 1);
          if (downIdx >= 0 && !visited[downIdx]) stack.push(downIdx);
        }
      }

      // Only consider regions with enough disagreeing modules
      if (regionModules.length < MIN_DISAGREE_MODULES) continue;

      // Convert module region to pixel bounding box
      // Expand by 1 module on each side for safety margin
      const expandModules = 1;
      const pixelMinX = Math.max(0, Math.min(...regionModules.map(i => moduleGrid[i].pixelX)) - moduleSize * expandModules);
      const pixelMinY = Math.max(0, Math.min(...regionModules.map(i => moduleGrid[i].pixelY)) - moduleSize * expandModules);
      const pixelMaxX = Math.min(width - 1, Math.max(...regionModules.map(i => moduleGrid[i].pixelX + moduleGrid[i].pixelWidth)) + moduleSize * expandModules);
      const pixelMaxY = Math.min(height - 1, Math.max(...regionModules.map(i => moduleGrid[i].pixelY + moduleGrid[i].pixelHeight)) + moduleSize * expandModules);

      // Generate pixel list for the bounding box
      const pixels: Pixel[] = [];
      for (let y = pixelMinY; y <= pixelMaxY; y++) {
        for (let x = pixelMinX; x <= pixelMaxX; x++) {
          pixels.push({ x, y });
        }
      }

      const centerX = (pixelMinX + pixelMaxX) / 2;
      const centerY = (pixelMinY + pixelMaxY) / 2;

      logoRegions.push({
        id: logoRegions.length,
        pixels,
        bounds: {
          minX: pixelMinX,
          maxX: pixelMaxX,
          minY: pixelMinY,
          maxY: pixelMaxY,
          width: pixelMaxX - pixelMinX + 1,
          height: pixelMaxY - pixelMinY + 1,
        },
        centerX,
        centerY,
        position: this.classifyPosition(centerX, centerY, width, height),
        pixelCount: pixels.length,
      });
    }

    const totalTime = performance.now() - scanStart;
    console.log(`[DeepScanner] Structural scan complete: ${logoRegions.length} logo region(s) in ${totalTime.toFixed(1)}ms`);
    logoRegions.forEach(logo => {
      console.log(`  - ${logo.position} (${logo.pixelCount} pixels, bounds: ${logo.bounds.width}x${logo.bounds.height})`);
    });

    return logoRegions;
  }

  /**
   * Sample a module's brightness at its center pixel.
   * Returns 1 for dark module, 0 for light module.
   */
  private static sampleModuleBright(
    imageData: ImageData,
    pixelX: number,
    pixelY: number,
    pixelWidth: number,
    pixelHeight: number
  ): 0 | 1 {
    const centerX = Math.floor(pixelX + pixelWidth * 0.5);
    const centerY = Math.floor(pixelY + pixelHeight * 0.5);

    if (centerX < 0 || centerX >= imageData.width || centerY < 0 || centerY >= imageData.height) {
      return 0;
    }

    const idx = (centerY * imageData.width + centerX) * 4;
    const r = imageData.data[idx];
    const g = imageData.data[idx + 1];
    const b = imageData.data[idx + 2];
    const brightness = (r + g + b) / 3;

    return brightness < 128 ? 1 : 0;
  }

  /**
   * Downsample image using nearest-neighbor interpolation.
   * Pure JS — no canvas needed (works in Web Workers).
   */
  private static downsample(imageData: ImageData, scale: number): ImageData {
    const newWidth = Math.floor(imageData.width * scale);
    const newHeight = Math.floor(imageData.height * scale);
    const srcWidth = imageData.width;
    const srcData = imageData.data;

    const newData = new Uint8ClampedArray(newWidth * newHeight * 4);
    const invScale = 1 / scale;

    for (let y = 0; y < newHeight; y++) {
      const srcY = Math.min(Math.floor(y * invScale), imageData.height - 1);
      for (let x = 0; x < newWidth; x++) {
        const srcX = Math.min(Math.floor(x * invScale), srcWidth - 1);
        const srcIdx = (srcY * srcWidth + srcX) * 4;
        const dstIdx = (y * newWidth + x) * 4;
        newData[dstIdx] = srcData[srcIdx];
        newData[dstIdx + 1] = srcData[srcIdx + 1];
        newData[dstIdx + 2] = srcData[srcIdx + 2];
        newData[dstIdx + 3] = srcData[srcIdx + 3];
      }
    }

    return new ImageData(newData, newWidth, newHeight);
  }

  /**
   * Build anomaly map with inline counting (avoids separate reduce() pass).
   * Anomaly = 1 (potential logo pixel), 0 = normal QR pixel.
   */
  private static buildAnomalyMapFast(imageData: ImageData): { map: Uint8Array; count: number } {
    const width = imageData.width;
    const height = imageData.height;
    const map = new Uint8Array(width * height);
    const data = imageData.data;
    let count = 0;

    // Threshold constants (inlined for speed)
    const ALPHA_MIN = 250;
    const DARK_MAX = 30;
    const LIGHT_MIN = 225;
    const COLOR_DIFF = 20;

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      // Check 1: Semi-transparent
      if (a < ALPHA_MIN) { map[p] = 1; count++; continue; }

      // Check 2: Not pure black or pure white
      const isDark = r < DARK_MAX && g < DARK_MAX && b < DARK_MAX;
      const isLight = r > LIGHT_MIN && g > LIGHT_MIN && b > LIGHT_MIN;

      if (!isDark && !isLight) { map[p] = 1; count++; continue; }

      // Check 3: Colored (channel difference)
      const maxDiff = Math.max(
        r > g ? r - g : g - r,
        g > b ? g - b : b - g,
        r > b ? r - b : b - r
      );
      if (maxDiff > COLOR_DIFF) { map[p] = 1; count++; }
    }

    return { map, count };
  }

  /**
   * Find all connected blobs using fast typed-array flood fill.
   * Uses Int32Array for stack (no GC pressure from push/pop).
   */
  private static findAllBlobsFast(
    map: Uint8Array,
    width: number,
    height: number
  ): { pixels: Int32Array; pixelCount: number; bounds: BoundingBox }[] {
    const totalPixels = width * height;
    const visited = new Uint8Array(totalPixels);
    const blobs: { pixels: Int32Array; pixelCount: number; bounds: BoundingBox }[] = [];

    // Pre-allocate flood fill stack (reused across blobs)
    const stack = new Int32Array(totalPixels);

    for (let startIdx = 0; startIdx < totalPixels; startIdx++) {
      if (visited[startIdx] || !map[startIdx]) continue;

      // Found unvisited anomaly — trace the blob
      let stackTop = 0;
      stack[stackTop++] = startIdx;

      // Flat pixel storage: [x0, y0, x1, y1, ...]
      // Pre-allocate generously, track actual count
      const pixels = new Int32Array(totalPixels * 2);
      let pixelCount = 0;

      const startX = startIdx % width;
      const startY = (startIdx / width) | 0;
      let minX = startX, maxX = startX;
      let minY = startY, maxY = startY;

      while (stackTop > 0) {
        const idx = stack[--stackTop];
        if (visited[idx] || !map[idx]) continue;

        visited[idx] = 1;
        const x = idx % width;
        const y = (idx / width) | 0;

        // Store as flat x,y pair
        const p2 = pixelCount * 2;
        pixels[p2] = x;
        pixels[p2 + 1] = y;
        pixelCount++;

        // Update bounds
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        // Early termination: region too large to be a logo
        if (pixelCount > MAX_ANOMALY_REGION) break;

        // Add 4-connected neighbors
        if (x + 1 < width) stack[stackTop++] = idx + 1;
        if (x > 0) stack[stackTop++] = idx - 1;
        if (y + 1 < height) stack[stackTop++] = idx + width;
        if (y > 0) stack[stackTop++] = idx - width;
      }

      if (pixelCount >= MIN_LOGO_SIZE) {
        // Copy only the used portion of the pixels array
        const usedPixels = new Int32Array(pixelCount * 2);
        usedPixels.set(pixels.subarray(0, pixelCount * 2));

        blobs.push({
          pixels: usedPixels,
          pixelCount,
          bounds: {
            minX, maxX, minY, maxY,
            width: maxX - minX + 1,
            height: maxY - minY + 1,
          }
        });
      }
    }

    return blobs;
  }

  /**
   * Convert blob to LogoRegion with position classification.
   * Scales coordinates back to original image resolution.
   */
  private static blobToLogoRegion(
    blob: { pixels: Int32Array; pixelCount: number; bounds: BoundingBox },
    id: number,
    scanWidth: number,
    scanHeight: number,
    scale: number,
    origWidth: number,
    origHeight: number
  ): LogoRegion {
    const invScale = 1 / scale;

    // Scale bounds back to original resolution
    const scaledBounds: BoundingBox = {
      minX: Math.floor(blob.bounds.minX * invScale),
      maxX: Math.floor(blob.bounds.maxX * invScale),
      minY: Math.floor(blob.bounds.minY * invScale),
      maxY: Math.floor(blob.bounds.maxY * invScale),
      width: Math.floor(blob.bounds.width * invScale),
      height: Math.floor(blob.bounds.height * invScale),
    };

    // Scale pixels back to original resolution
    const scaledPixels: Pixel[] = [];
    for (let i = 0; i < blob.pixelCount; i++) {
      const p2 = i * 2;
      scaledPixels.push({
        x: Math.floor(blob.pixels[p2] * invScale),
        y: Math.floor(blob.pixels[p2 + 1] * invScale),
      });
    }

    const centerX = (scaledBounds.minX + scaledBounds.maxX) / 2;
    const centerY = (scaledBounds.minY + scaledBounds.maxY) / 2;

    return {
      id,
      pixels: scaledPixels,
      bounds: scaledBounds,
      centerX,
      centerY,
      position: this.classifyPosition(centerX, centerY, origWidth, origHeight),
      pixelCount: blob.pixelCount,
    };
  }

  /**
   * Classify logo position: center, corner, or edge
   */
  static classifyPosition(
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
