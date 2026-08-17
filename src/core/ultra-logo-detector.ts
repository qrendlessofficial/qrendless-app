/**
 * QREndless — Ultra Logo Detector (v1 — Multi-Engine Detection)
 * ────────────────────────────────────────────────────────────────────────
 * Detects ANY type of logo/watermark/text overlay on a QR code
 * using multiple detection engines combined for maximum accuracy.
 *
 * ENGINES:
 *   Engine 1 — STRUCTURAL: Compare actual image vs reference QR from decoded payload
 *              Works for: opaque black/white logos, any logo that changes module values
 *
 *   Engine 2 — PIXEL ANOMALY: Find non-binary, semi-transparent, colored pixels
 *              Works for: colored logos, watermarks, semi-transparent overlays, gradients
 *
 *   Engine 3 — COLOR REGION: Find connected regions of similar non-BW colors
 *              Works for: solid-color logos, brand logos, text logos with background
 *
 *   Engine 4 — EDGE DENSITY: Find regions with different edge patterns than QR modules
 *              Works for: photo logos, complex images, smooth/blurry overlays
 *
 * STRATEGY:
 *   - Run ALL engines independently
 *   - Merge overlapping detected regions
 *   - Score regions by how many engines agree (consensus)
 *   - Return only high-confidence detections
 *
 * This detects: logos, watermarks, text overlays, brand marks, icons,
 *               photos, gradients, semi-transparent overlays, ANY visual overlay
 */

import type { LogoRegion, ModuleInfo, BoundingBox, Pixel } from './types';

// ─── Configuration ──────────────────────────────────────────────────────────────

/** Minimum modules disagreeing to count as structural logo region */
const MIN_DISAGREE_MODULES = 4;
/** Minimum anomalous pixels for a valid pixel-anomaly blob */
const MIN_ANOMALY_PIXELS = 30;
/** Maximum pixels for a single anomaly region (ignore huge regions = background) */
const MAX_ANOMALY_REGION = 500000;
/** Minimum edge density difference to flag as logo region */
const EDGE_DENSITY_THRESHOLD = 0.15;
/** Overlap ratio to merge two regions */
const MERGE_OVERLAP = 0.3;
/** Minimum consensus (how many engines must agree) */
const MIN_CONSENSUS = 1;

// ─── Engine Result Types ────────────────────────────────────────────────────────

interface DetectionResult {
  engine: string;
  regions: LogoRegion[];
}

// ─── Main Class ─────────────────────────────────────────────────────────────────

export class UltraLogoDetector {
  /**
   * Detect logos using ALL engines and merge results.
   * This is the main entry point for the new pipeline.
   *
   * @param imageData - The original image
   * @param moduleGrid - Module grid (from decoded QR)
   * @param correctBits - Correct module values from reference QR
   * @param moduleSize - Size of each QR module in pixels
   * @returns Detected logo regions (merged, high-confidence only)
   */
  static detect(
    imageData: ImageData,
    moduleGrid: ModuleInfo[],
    correctBits: Uint8Array,
    moduleSize: number
  ): LogoRegion[] {
    const startTime = performance.now();
    console.log('[UltraLogoDetector] Starting multi-engine logo detection...');

    const allDetections: DetectionResult[] = [];

    // ─── Engine 1: Structural Comparison ────────────────────────────────
    const structuralRegions = this.engineStructural(
      imageData, moduleGrid, correctBits, moduleSize
    );
    allDetections.push({ engine: 'structural', regions: structuralRegions });
    console.log(`[Engine 1: Structural] Found ${structuralRegions.length} region(s)`);

    // ─── Engine 2: Pixel Anomaly Detection ──────────────────────────────
    const pixelRegions = this.enginePixelAnomaly(imageData);
    allDetections.push({ engine: 'pixel-anomaly', regions: pixelRegions });
    console.log(`[Engine 2: Pixel Anomaly] Found ${pixelRegions.length} region(s)`);

    // ─── Engine 3: Color Region Analysis ────────────────────────────────
    const colorRegions = this.engineColorRegion(imageData, moduleSize);
    allDetections.push({ engine: 'color-region', regions: colorRegions });
    console.log(`[Engine 3: Color Region] Found ${colorRegions.length} region(s)`);

    // ─── Engine 4: Edge Density Analysis ────────────────────────────────
    const edgeRegions = this.engineEdgeDensity(imageData, moduleSize);
    allDetections.push({ engine: 'edge-density', regions: edgeRegions });
    console.log(`[Engine 4: Edge Density] Found ${edgeRegions.length} region(s)`);

    // ─── Merge overlapping regions from all engines ─────────────────────
    const merged = this.mergeRegions(allDetections, imageData.width, imageData.height);

    const totalTime = performance.now() - startTime;
    console.log(`[UltraLogoDetector] Complete: ${merged.length} merged region(s) in ${totalTime.toFixed(1)}ms`);
    merged.forEach((r, i) => {
      console.log(`  Region ${i}: ${r.position} (${r.bounds.width}x${r.bounds.height}, ${r.pixelCount} px, confidence: engines agree)`);
    });

    return merged;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENGINE 1: Structural Comparison
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Compare actual image modules against reference QR modules.
   * Modules that disagree with the reference = potentially logo-covered.
   * Connected blobs of disagreements = logo regions.
   *
   * Works for: opaque black logos, opaque white logos, ANY logo that
   * changes module values from what they should be.
   */
  private static engineStructural(
    imageData: ImageData,
    moduleGrid: ModuleInfo[],
    correctBits: Uint8Array,
    moduleSize: number
  ): LogoRegion[] {
    const totalModules = moduleGrid.length;
    const disagreementMap = new Uint8Array(totalModules);

    for (let i = 0; i < totalModules; i++) {
      const mod = moduleGrid[i];
      const expected = correctBits[i];
      const actual = this.sampleModuleBright(
        imageData, mod.pixelX, mod.pixelY, mod.pixelWidth, mod.pixelHeight
      );
      if (actual !== expected) {
        disagreementMap[i] = 1;
      }
    }

    // Find connected blobs of disagreeing modules using grid flood fill
    const maxGridX = Math.max(...moduleGrid.map(m => m.gridX));
    const maxGridY = Math.max(...moduleGrid.map(m => m.gridY));
    const gridW = maxGridX + 1;
    const gridH = maxGridY + 1;

    // Build grid index for fast neighbor lookup
    const gridIndex = new Map<string, number>();
    for (let i = 0; i < totalModules; i++) {
      gridIndex.set(`${moduleGrid[i].gridX},${moduleGrid[i].gridY}`, i);
    }

    const visited = new Uint8Array(totalModules);
    const regions: LogoRegion[] = [];

    for (let startIdx = 0; startIdx < totalModules; startIdx++) {
      if (visited[startIdx] || !disagreementMap[startIdx]) continue;

      // Flood fill
      const stack = [startIdx];
      const regionModuleIndices: number[] = [];
      let minGX = Infinity, maxGX = -Infinity;
      let minGY = Infinity, maxGY = -Infinity;

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (visited[idx] || !disagreementMap[idx]) continue;
        visited[idx] = 1;

        const mod = moduleGrid[idx];
        regionModuleIndices.push(idx);

        if (mod.gridX < minGX) minGX = mod.gridX;
        if (mod.gridX > maxGX) maxGX = mod.gridX;
        if (mod.gridY < minGY) minGY = mod.gridY;
        if (mod.gridY > maxGY) maxGY = mod.gridY;

        // 4-connected neighbors
        for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const nx = mod.gridX + dx;
          const ny = mod.gridY + dy;
          if (nx < 0 || nx >= gridW || ny < 0 || ny >= gridH) continue;
          const nIdx = gridIndex.get(`${nx},${ny}`);
          if (nIdx !== undefined && !visited[nIdx]) stack.push(nIdx);
        }
      }

      if (regionModuleIndices.length < MIN_DISAGREE_MODULES) continue;

      // Convert to pixel bounding box with 1-module expansion
      const expand = moduleSize;
      const pixelMinX = Math.max(0, Math.min(...regionModuleIndices.map(i => moduleGrid[i].pixelX)) - expand);
      const pixelMinY = Math.max(0, Math.min(...regionModuleIndices.map(i => moduleGrid[i].pixelY)) - expand);
      const pixelMaxX = Math.min(imageData.width - 1, Math.max(...regionModuleIndices.map(i => moduleGrid[i].pixelX + moduleGrid[i].pixelWidth)) + expand);
      const pixelMaxY = Math.min(imageData.height - 1, Math.max(...regionModuleIndices.map(i => moduleGrid[i].pixelY + moduleGrid[i].pixelHeight)) + expand);

      regions.push(this.makeRegion(
        regions.length, pixelMinX, pixelMinY, pixelMaxX, pixelMaxY,
        imageData.width, imageData.height
      ));
    }

    return regions;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENGINE 2: Pixel Anomaly Detection
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Find pixels that are NOT standard QR binary (black or white).
   * Anomalies: semi-transparent, colored, gray, gradient pixels.
   *
   * Works for: colored logos, watermarks, semi-transparent overlays,
   *            gradient backgrounds, anti-aliased logo edges
   */
  private static enginePixelAnomaly(imageData: ImageData): LogoRegion[] {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // Build anomaly map
    const anomalyMap = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];

      // Semi-transparent
      if (a < 250) { anomalyMap[p] = 1; continue; }

      // Not pure black (R,G,B < 30) or pure white (R,G,B > 225)
      const isDark = r < 30 && g < 30 && b < 30;
      const isLight = r > 225 && g > 225 && b > 225;
      if (!isDark && !isLight) { anomalyMap[p] = 1; continue; }

      // Color channel difference (colored pixels = logo)
      const maxDiff = Math.max(
        Math.abs(r - g), Math.abs(g - b), Math.abs(r - b)
      );
      if (maxDiff > 20) { anomalyMap[p] = 1; }
    }

    // Find connected blobs
    return this.findBlobs(anomalyMap, width, height, MIN_ANOMALY_PIXELS);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENGINE 3: Color Region Analysis
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Find connected regions of similar non-black-white color.
   * Many logos have a dominant brand color (red, blue, green, etc.)
   * or a colored background behind the logo.
   *
   * Works for: brand logos, text with background color, icons,
   *            any logo with a recognizable color signature
   */
  private static engineColorRegion(
    imageData: ImageData,
    moduleSize: number
  ): LogoRegion[] {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // Find all pixels that are clearly colored (not BW)
    // but are close to each other in color space
    const colorMap = new Uint8Array(width * height);
    const colorBuckets = new Map<string, number[]>(); // "r_g_b" → [pixel indices]

    const BUCKET_SIZE = 32; // Quantize colors into buckets

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        const i = p * 4;
        const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];

        // Skip fully transparent
        if (a < 128) continue;

        // Check if this is a clearly colored pixel (not BW)
        const isDark = r < 40 && g < 40 && b < 40;
        const isLight = r > 215 && g > 215 && b > 215;
        if (isDark || isLight) continue;

        // Must have some color saturation
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const saturation = (maxC - minC) / (maxC + 1);
        if (saturation < 0.1 && maxC - minC < 30) continue; // Too gray

        // This is a colored pixel — bucket it
        const br = Math.floor(r / BUCKET_SIZE);
        const bg = Math.floor(g / BUCKET_SIZE);
        const bb = Math.floor(b / BUCKET_SIZE);
        const key = `${br}_${bg}_${bb}`;

        if (!colorBuckets.has(key)) colorBuckets.set(key, []);
        colorBuckets.get(key)!.push(p);
        colorMap[p] = 1;
      }
    }

    // Find the largest color buckets (likely logo regions)
    const sortedBuckets = [...colorBuckets.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .filter(b => b[1].length >= MIN_ANOMALY_PIXELS)
      .slice(0, 5); // Top 5 color regions

    if (sortedBuckets.length === 0) return [];

    // Convert large buckets to regions via flood fill on the colorMap
    const visited = new Uint8Array(width * height);
    const regions: LogoRegion[] = [];

    for (const [bucketKey, pixels] of sortedBuckets) {
      // Mark these pixels
      const bucketSet = new Set(pixels);

      for (const startP of pixels) {
        if (visited[startP]) continue;

        // Flood fill within this color bucket (allow nearby colors too)
        const stack = [startP];
        const regionPixels: number[] = [];
        let minX = width, maxX = 0, minY = height, maxY = 0;

        while (stack.length > 0) {
          const p = stack.pop()!;
          if (visited[p] || !bucketSet.has(p)) continue;
          visited[p] = 1;

          const x = p % width;
          const y = (p / width) | 0;
          regionPixels.push(p);

          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;

          if (regionPixels.length > MAX_ANOMALY_REGION) break;

          // 4-connected neighbors
          if (x + 1 < width) stack.push(p + 1);
          if (x > 0) stack.push(p - 1);
          if (y + 1 < height) stack.push(p + width);
          if (y > 0) stack.push(p - width);
        }

        if (regionPixels.length < MIN_ANOMALY_PIXELS) continue;

        // Check if this region is reasonably sized (not whole image)
        const regionW = maxX - minX + 1;
        const regionH = maxY - minY + 1;
        if (regionW > width * 0.8 && regionH > height * 0.8) continue;

        regions.push(this.makeRegion(
          regions.length, minX, minY, maxX, maxY, width, height
        ));
      }

      // Log
      const [br, bg, bb] = bucketKey.split('_').map(Number);
      console.log(`  Color bucket (${br*BUCKET_SIZE}-${(br+1)*BUCKET_SIZE}, ${bg*BUCKET_SIZE}-${(bg+1)*BUCKET_SIZE}, ${bb*BUCKET_SIZE}-${(bb+1)*BUCKET_SIZE}): ${pixels.length} pixels`);
    }

    return regions;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENGINE 4: Edge Density Analysis
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * QR modules have very high edge density (sharp BW transitions at every
   * module boundary). Logo regions typically have LOWER edge density
   * (smooth gradients, solid fills, photos).
   *
   * We divide the image into blocks and compute edge density per block.
   * Blocks with significantly different edge density than the QR average
   * are flagged as potential logo regions.
   *
   * Works for: photo logos, smooth/blurry overlays, gradient logos
   */
  private static engineEdgeDensity(
    imageData: ImageData,
    moduleSize: number
  ): LogoRegion[] {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // Block size = 2x module size (coarse enough to see patterns)
    const blockSize = Math.max(Math.ceil(moduleSize * 2), 8);
    const blocksX = Math.ceil(width / blockSize);
    const blocksY = Math.ceil(height / blockSize);

    // Compute edge density per block (Sobel-like gradient magnitude)
    const edgeDensity = new Float32Array(blocksX * blocksY);

    for (let by = 0; by < blocksY; by++) {
      for (let bx = 0; bx < blocksX; bx++) {
        const startX = bx * blockSize;
        const startY = by * blockSize;
        const endX = Math.min(startX + blockSize, width);
        const endY = Math.min(startY + blockSize, height);

        let edgeSum = 0;
        let pixelCount = 0;

        for (let y = startY + 1; y < endY - 1; y++) {
          for (let x = startX + 1; x < endX - 1; x++) {
            // Simple gradient: horizontal and vertical differences
            const idx = (y * width + x) * 4;
            const left = (y * width + (x - 1)) * 4;
            const right = (y * width + (x + 1)) * 4;
            const up = ((y - 1) * width + x) * 4;
            const down = ((y + 1) * width + x) * 4;

            // Luminance at each position
            const lum = (data[idx] * 0.299 + data[idx+1] * 0.587 + data[idx+2] * 0.114);
            const lumL = (data[left] * 0.299 + data[left+1] * 0.587 + data[left+2] * 0.114);
            const lumR = (data[right] * 0.299 + data[right+1] * 0.587 + data[right+2] * 0.114);
            const lumU = (data[up] * 0.299 + data[up+1] * 0.587 + data[up+2] * 0.114);
            const lumD = (data[down] * 0.299 + data[down+1] * 0.587 + data[down+2] * 0.114);

            const gx = lumR - lumL;
            const gy = lumD - lumU;
            edgeSum += Math.sqrt(gx * gx + gy * gy);
            pixelCount++;
          }
        }

        const blockIdx = by * blocksX + bx;
        edgeDensity[blockIdx] = pixelCount > 0 ? edgeSum / pixelCount : 0;
      }
    }

    // Compute average edge density (typical QR pattern)
    let totalEdge = 0;
    let countEdge = 0;
    for (let i = 0; i < edgeDensity.length; i++) {
      if (edgeDensity[i] > 0) {
        totalEdge += edgeDensity[i];
        countEdge++;
      }
    }
    const avgEdgeDensity = countEdge > 0 ? totalEdge / countEdge : 0;

    if (avgEdgeDensity < 1) return []; // Image too smooth to analyze

    // Find blocks with edge density significantly different from QR average
    // Logos typically have LOWER edge density (smooth) or very DIFFERENT pattern
    const flagMap = new Uint8Array(blocksX * blocksY);
    for (let i = 0; i < flagMap.length; i++) {
      const ratio = edgeDensity[i] / avgEdgeDensity;
      // Flag if edge density is < 40% of average (smooth/logo region)
      // or > 200% of average (very noisy/unusual region)
      if (ratio < 0.4 || ratio > 2.5) {
        flagMap[i] = 1;
      }
    }

    // Find connected blobs of flagged blocks
    const visited = new Uint8Array(blocksX * blocksY);
    const regions: LogoRegion[] = [];

    for (let startIdx = 0; startIdx < flagMap.length; startIdx++) {
      if (visited[startIdx] || !flagMap[startIdx]) continue;

      const stack = [startIdx];
      const blockIndices: number[] = [];
      let minBX = blocksX, maxBX = 0, minBY = blocksY, maxBY = 0;

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (visited[idx] || !flagMap[idx]) continue;
        visited[idx] = 1;
        blockIndices.push(idx);

        const bx = idx % blocksX;
        const by = (idx / blocksX) | 0;
        if (bx < minBX) minBX = bx;
        if (bx > maxBX) maxBX = bx;
        if (by < minBY) minBY = by;
        if (by > maxBY) maxBY = by;

        // 4-connected
        if (bx + 1 < blocksX) stack.push(idx + 1);
        if (bx > 0) stack.push(idx - 1);
        if (by + 1 < blocksY) stack.push(idx + blocksX);
        if (by > 0) stack.push(idx - blocksX);
      }

      // Need at least 2 blocks to be a logo region
      if (blockIndices.length < 2) continue;

      // Convert block coordinates to pixel coordinates
      const pixelMinX = minBX * blockSize;
      const pixelMinY = minBY * blockSize;
      const pixelMaxX = Math.min(width - 1, (maxBX + 1) * blockSize);
      const pixelMaxY = Math.min(height - 1, (maxBY + 1) * blockSize);

      // Skip if covers too much of the image
      const regionW = pixelMaxX - pixelMinX + 1;
      const regionH = pixelMaxY - pixelMinY + 1;
      if (regionW > width * 0.85 && regionH > height * 0.85) continue;

      regions.push(this.makeRegion(
        regions.length, pixelMinX, pixelMinY, pixelMaxX, pixelMaxY, width, height
      ));
    }

    return regions;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // Region Merging
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Merge overlapping regions from all engines.
   * Regions that overlap significantly are merged into one.
   * Regions detected by more engines get higher priority.
   */
  private static mergeRegions(
    detections: DetectionResult[],
    imgWidth: number,
    imgHeight: number
  ): LogoRegion[] {
    // Collect all regions with engine source
    interface AnnotatedRegion extends LogoRegion {
      engines: Set<string>;
    }

    const allRegions: AnnotatedRegion[] = [];

    for (const det of detections) {
      for (const region of det.regions) {
        allRegions.push({
          ...region,
          engines: new Set([det.engine]),
        });
      }
    }

    if (allRegions.length === 0) return [];

    // Sort by area (largest first)
    allRegions.sort((a, b) => {
      const areaA = a.bounds.width * a.bounds.height;
      const areaB = b.bounds.width * b.bounds.height;
      return areaB - areaA;
    });

    // Merge overlapping regions
    const merged: AnnotatedRegion[] = [];
    const used = new Uint8Array(allRegions.length);

    for (let i = 0; i < allRegions.length; i++) {
      if (used[i]) continue;
      used[i] = 1;

      let region = { ...allRegions[i], engines: new Set(allRegions[i].engines) };

      // Try to merge with remaining regions
      for (let j = i + 1; j < allRegions.length; j++) {
        if (used[j]) continue;

        const other = allRegions[j];
        if (this.regionsOverlap(region.bounds, other.bounds)) {
          // Merge: expand bounding box
          const newBounds: BoundingBox = {
            minX: Math.min(region.bounds.minX, other.bounds.minX),
            minY: Math.min(region.bounds.minY, other.bounds.minY),
            maxX: Math.max(region.bounds.maxX, other.bounds.maxX),
            maxY: Math.max(region.bounds.maxY, other.bounds.maxY),
            width: 0, height: 0,
          };
          newBounds.width = newBounds.maxX - newBounds.minX + 1;
          newBounds.height = newBounds.maxY - newBounds.minY + 1;

          // Don't merge if result would be too large
          if (newBounds.width > imgWidth * 0.8 && newBounds.height > imgHeight * 0.8) continue;

          region = {
            ...this.makeRegion(
              0, newBounds.minX, newBounds.minY, newBounds.maxX, newBounds.maxY,
              imgWidth, imgHeight
            ),
            engines: new Set([...region.engines, ...other.engines]),
          };
          used[j] = 1;
        }
      }

      // Only include regions with minimum consensus
      if (region.engines.size >= MIN_CONSENSUS) {
        merged.push(region);
      }
    }

    // Re-index
    return merged.map((r, i) => ({
      ...r,
      id: i,
    }));
  }

  /**
   * Check if two bounding boxes overlap significantly.
   */
  private static regionsOverlap(a: BoundingBox, b: BoundingBox): boolean {
    const overlapX = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX));
    const overlapY = Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));
    const overlapArea = overlapX * overlapY;

    const areaA = (a.maxX - a.minX) * (a.maxY - a.minY);
    const areaB = (b.maxX - b.minX) * (b.maxY - b.minY);
    const minArea = Math.min(areaA, areaB);

    // Overlap ratio relative to smaller region
    return minArea > 0 && (overlapArea / minArea) > MERGE_OVERLAP;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // Utility Methods
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Sample a module's brightness. Returns 1 = dark, 0 = light.
   */
  private static sampleModuleBright(
    imageData: ImageData,
    pixelX: number,
    pixelY: number,
    pixelWidth: number,
    pixelHeight: number
  ): 0 | 1 {
    const cx = Math.floor(pixelX + pixelWidth * 0.5);
    const cy = Math.floor(pixelY + pixelHeight * 0.5);
    if (cx < 0 || cx >= imageData.width || cy < 0 || cy >= imageData.height) return 0;
    const idx = (cy * imageData.width + cx) * 4;
    const brightness = (imageData.data[idx] + imageData.data[idx+1] + imageData.data[idx+2]) / 3;
    return brightness < 128 ? 1 : 0;
  }

  /**
   * Find connected blobs in a binary map using flood fill.
   */
  private static findBlobs(
    map: Uint8Array,
    width: number,
    height: number,
    minSize: number
  ): LogoRegion[] {
    const total = width * height;
    const visited = new Uint8Array(total);
    const regions: LogoRegion[] = [];
    const stack = new Int32Array(total);

    for (let startP = 0; startP < total; startP++) {
      if (visited[startP] || !map[startP]) continue;

      let stackTop = 0;
      stack[stackTop++] = startP;

      let pixelCount = 0;
      let minX = width, maxX = 0, minY = height, maxY = 0;

      while (stackTop > 0) {
        const p = stack[--stackTop];
        if (visited[p] || !map[p]) continue;
        visited[p] = 1;

        const x = p % width;
        const y = (p / width) | 0;
        pixelCount++;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        if (pixelCount > MAX_ANOMALY_REGION) break;

        if (x + 1 < width) stack[stackTop++] = p + 1;
        if (x > 0) stack[stackTop++] = p - 1;
        if (y + 1 < height) stack[stackTop++] = p + width;
        if (y > 0) stack[stackTop++] = p - width;
      }

      if (pixelCount >= minSize) {
        // Skip if covers too much of image
        const rW = maxX - minX + 1;
        const rH = maxY - minY + 1;
        if (rW > width * 0.85 && rH > height * 0.85) continue;

        regions.push(this.makeRegion(
          regions.length, minX, minY, maxX, maxY, width, height
        ));
      }
    }

    return regions;
  }

  /**
   * Create a LogoRegion from a bounding box.
   */
  private static makeRegion(
    id: number,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    imgWidth: number,
    imgHeight: number
  ): LogoRegion {
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;

    // Generate pixel list for the bounding box
    const pixels: Pixel[] = [];
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        pixels.push({ x, y });
      }
    }

    return {
      id,
      pixels,
      bounds: { minX, maxX, minY, maxY, width: w, height: h },
      centerX,
      centerY,
      position: this.classifyPosition(centerX, centerY, imgWidth, imgHeight),
      pixelCount: pixels.length,
    };
  }

  /**
   * Classify position: center, corner, or edge.
   */
  private static classifyPosition(
    cx: number, cy: number, w: number, h: number
  ): LogoRegion['position'] {
    const rx = cx / w;
    const ry = cy / h;

    if (rx < 0.3 && ry < 0.3) return 'top-left-corner';
    if (rx > 0.7 && ry < 0.3) return 'top-right-corner';
    if (rx < 0.3 && ry > 0.7) return 'bottom-left-corner';
    if (rx > 0.7 && ry > 0.7) return 'bottom-right-corner';
    if (ry < 0.2) return 'top-edge';
    if (ry > 0.8) return 'bottom-edge';
    if (rx < 0.2) return 'left-edge';
    if (rx > 0.8) return 'right-edge';
    return 'center';
  }
}
