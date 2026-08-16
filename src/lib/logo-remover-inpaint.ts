/**
 * QREndless — Pixel-Level Logo Inpainting Engine (v3 — Multi-Strategy Detection)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Removes ONLY the logo from a QR code while preserving the original style.
 *
 * ARCHITECTURE (A → Z):
 *
 *   PHASE 1: Reference QR Generation
 *     - Generate a standard QR from the decoded data
 *     - Extract the binary module matrix (dark/light per cell)
 *     - Map the grid onto the ORIGINAL image via finder pattern detection
 *
 *   PHASE 2: Color & Style Sampling
 *     - Sample fg/bg colors from finder patterns (corners)
 *     - Detect module shape (square, circle, rounded, diamond)
 *
 *   PHASE 3: Logo Detection (4 strategies, cascade)
 *     Strategy A: Center Variance Analysis
 *       - QR data has HIGH variance (alternating dark/light)
 *       - Logo areas have LOW variance (uniform color)
 *       - Find the largest low-variance region in center = logo
 *
 *     Strategy B: Module Mismatch Detection
 *       - Compare each module's average brightness vs reference expectation
 *       - Mismatches in center = logo-covered modules
 *       - Uses adaptive threshold (not just fg/bg midpoint)
 *
 *     Strategy C: Color Homogeneity Scan
 *       - Logo = large connected region of similar color
 *       - QR data = mixed dark/light modules
 *       - Find largest homogeneous region in center
 *
 *     Strategy D: Forced Center Replacement (fallback)
 *       - If all detection fails, assume logo in center 20-30%
 *       - "Nuclear option" that always works
 *
 *   PHASE 4: Inpaint (paint correct modules in logo area)
 *     - Only modify pixels within the detected logo bounds
 *     - Paint using original colors and detected module shape
 *     - Everything outside logo stays pixel-perfect
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InpaintResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  logoBounds: { x: number; y: number; w: number; h: number } | null;
  logoDetected: boolean;
  /** Which detection strategy found the logo */
  detectionStrategy: string;
}

interface RGB { r: number; g: number; b: number; }

type ModuleShape = 'square' | 'circle' | 'rounded' | 'diamond';

interface ModuleGrid {
  moduleCount: number;
  offsetX: number;
  offsetY: number;
  moduleSize: number;
  /** Binary module data from reference: 1 = dark, 0 = light */
  modules: Uint8Array;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// ─── PHASE 1: Reference QR + Module Grid ─────────────────────────────────────

/**
 * Generate a reference QR code and extract its binary module matrix.
 * Maps the grid onto the ORIGINAL image by detecting finder patterns.
 */
async function generateReferenceGrid(
  data: string,
  origWidth: number,
  origHeight: number,
  origImageData: Uint8ClampedArray,
): Promise<ModuleGrid | null> {
  try {
    const QRCode = await import('qrcode');

    // Try multiple EC levels — the original QR may use any level
    const ecLevels = ['M', 'H', 'Q', 'L'] as const;

    for (const ecLevel of ecLevels) {
      try {
        const refSize = 1024;
        const dataUrl: string = await QRCode.toDataURL(data, {
          errorCorrectionLevel: ecLevel,
          margin: 2,
          width: refSize,
          color: { dark: '#000000', light: '#FFFFFF' },
        });

        const img = document.createElement('img');
        img.src = dataUrl;
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load reference QR'));
        });

        const canvas = document.createElement('canvas');
        canvas.width = refSize;
        canvas.height = refSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) continue;
        ctx.drawImage(img, 0, 0, refSize, refSize);
        const refData = ctx.getImageData(0, 0, refSize, refSize).data;

        // Find the top-left finder pattern start in the reference
        const refInfo = findFinderPatternStart(refData, refSize, refSize);
        if (!refInfo) continue;

        // Count module size in reference (first dark run in finder pattern)
        let refModuleSize = 0;
        for (let x = refInfo.x; x < refSize; x++) {
          const idx = (refInfo.y * refSize + x) * 4;
          const lum = luminance(refData[idx], refData[idx + 1], refData[idx + 2]);
          if (lum < 128) refModuleSize++;
          else break;
        }
        if (refModuleSize < 2) continue;

        const moduleCount = Math.round(refSize / refModuleSize);

        // Extract binary module data from reference
        const modules = new Uint8Array(moduleCount * moduleCount);
        for (let my = 0; my < moduleCount; my++) {
          for (let mx = 0; mx < moduleCount; mx++) {
            // Sample center of each module
            const px = refInfo.x + mx * refModuleSize + Math.floor(refModuleSize / 2);
            const py = refInfo.y + my * refModuleSize + Math.floor(refModuleSize / 2);
            if (px >= 0 && px < refSize && py >= 0 && py < refSize) {
              const idx = (py * refSize + px) * 4;
              const lum = luminance(refData[idx], refData[idx + 1], refData[idx + 2]);
              modules[my * moduleCount + mx] = lum < 128 ? 1 : 0;
            }
          }
        }

        // Map grid onto ORIGINAL image
        const origInfo = findFinderPatternStart(origImageData, origWidth, origHeight);
        let origOffsetX: number, origOffsetY: number;

        if (origInfo) {
          origOffsetX = origInfo.x;
          origOffsetY = origInfo.y;
        } else {
          // Fallback: scan for first dark pixel
          let found = false;
          outer:
          for (let y = 0; y < origHeight; y++) {
            for (let x = 0; x < origWidth; x++) {
              const idx = (y * origWidth + x) * 4;
              const lum = luminance(origImageData[idx], origImageData[idx + 1], origImageData[idx + 2]);
              if (lum < 128) {
                origOffsetX = x;
                origOffsetY = y;
                found = true;
                break outer;
              }
            }
          }
          if (!found) {
            origOffsetX = Math.round(origWidth * 0.02);
            origOffsetY = Math.round(origHeight * 0.02);
          }
        }

        // Find module size in original
        let origModuleSize = 0;
        if (origInfo) {
          // Count dark run at finder pattern
          for (let x = origInfo.x; x < origWidth; x++) {
            const idx = (origInfo.y * origWidth + x) * 4;
            const lum = luminance(origImageData[idx], origImageData[idx + 1], origImageData[idx + 2]);
            if (lum < 128) origModuleSize++;
            else break;
          }
        }

        if (origModuleSize < 2) {
          // Fallback: calculate from dimensions and module count
          origModuleSize = Math.max(2, Math.round(Math.min(origWidth, origHeight) / moduleCount));
        }

        return {
          moduleCount,
          offsetX: origOffsetX,
          offsetY: origOffsetY,
          moduleSize: origModuleSize,
          modules,
        };
      } catch {
        continue;
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Find the start of the top-left finder pattern in an image.
 * Finder pattern = 7-module pattern: dark(1) light(1) dark(3) light(1) dark(1)
 * We look for the characteristic 1:1:3:1:1 ratio along a scan line.
 */
function findFinderPatternStart(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { x: number; y: number } | null {
  // Scan from top-left corner in a diagonal sweep
  const scanLimit = Math.min(w, h, 200); // Don't scan too far

  for (let y = 0; y < scanLimit; y++) {
    // Scan this row for the 1:1:3:1:1 pattern
    let x = 0;
    while (x < scanLimit) {
      const idx = (y * w + x) * 4;
      const lum = luminance(data[idx], data[idx + 1], data[idx + 2]);

      if (lum < 128) {
        // Found start of a dark region — measure runs
        let run1Dark = 0;
        let cx = x;
        while (cx < w && luminance(data[(y * w + cx) * 4], data[(y * w + cx) * 4 + 1], data[(y * w + cx) * 4 + 2]) < 128) {
          run1Dark++;
          cx++;
        }

        let run1Light = 0;
        while (cx < w && luminance(data[(y * w + cx) * 4], data[(y * w + cx) * 4 + 1], data[(y * w + cx) * 4 + 2]) >= 128) {
          run1Light++;
          cx++;
        }

        let run3Dark = 0;
        while (cx < w && luminance(data[(y * w + cx) * 4], data[(y * w + cx) * 4 + 1], data[(y * w + cx) * 4 + 2]) < 128) {
          run3Dark++;
          cx++;
        }

        let run2Light = 0;
        while (cx < w && luminance(data[(y * w + cx) * 4], data[(y * w + cx) * 4 + 1], data[(y * w + cx) * 4 + 2]) >= 128) {
          run2Light++;
          cx++;
        }

        let run2Dark = 0;
        while (cx < w && luminance(data[(y * w + cx) * 4], data[(y * w + cx) * 4 + 1], data[(y * w + cx) * 4 + 2]) < 128) {
          run2Dark++;
          cx++;
        }

        // Check if it matches 1:1:3:1:1 ratio (within tolerance)
        if (run1Dark > 0 && run1Light > 0 && run3Dark > 0 && run2Light > 0 && run2Dark > 0) {
          const unit = (run1Dark + run1Light + run3Dark + run2Light + run2Dark) / 7;
          const tol = unit * 0.5; // 50% tolerance

          if (
            Math.abs(run1Dark - unit) < tol &&
            Math.abs(run1Light - unit) < tol &&
            Math.abs(run3Dark - 3 * unit) < tol * 1.5 &&
            Math.abs(run2Light - unit) < tol &&
            Math.abs(run2Dark - unit) < tol
          ) {
            return { x, y };
          }
        }

        x = cx;
      } else {
        x++;
      }
    }
  }

  return null;
}

// ─── PHASE 2: Color & Style Sampling ─────────────────────────────────────────

/**
 * Sample the dominant foreground (dark) and background (light) colors
 * from the original QR code's finder patterns (corners).
 */
function sampleColors(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { fg: RGB; bg: RGB } {
  const darkSamples: RGB[] = [];
  const lightSamples: RGB[] = [];

  // Sample from 3 finder pattern corners
  const regions = [
    // Top-left
    { x0: 0, y0: 0, x1: Math.min(w * 0.15, 60), y1: Math.min(h * 0.15, 60) },
    // Top-right
    { x0: w - Math.min(w * 0.15, 60), y0: 0, x1: w, y1: Math.min(h * 0.15, 60) },
    // Bottom-left
    { x0: 0, y0: h - Math.min(h * 0.15, 60), x1: Math.min(w * 0.15, 60), y1: h },
  ];

  for (const region of regions) {
    for (let y = Math.floor(region.y0); y < Math.ceil(region.y1); y += 3) {
      for (let x = Math.floor(region.x0); x < Math.ceil(region.x1); x += 3) {
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const idx = (y * w + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lum = luminance(r, g, b);
        if (lum < 100) darkSamples.push({ r, g, b });
        else if (lum > 180) lightSamples.push({ r, g, b });
      }
    }
  }

  const medianRGB = (samples: RGB[]): RGB => {
    if (samples.length === 0) return { r: 0, g: 0, b: 0 };
    const rs = samples.map(s => s.r).sort((a, b) => a - b);
    const gs = samples.map(s => s.g).sort((a, b) => a - b);
    const bs = samples.map(s => s.b).sort((a, b) => a - b);
    const mid = Math.floor(samples.length / 2);
    return { r: rs[mid], g: gs[mid], b: bs[mid] };
  };

  return {
    fg: darkSamples.length > 0 ? medianRGB(darkSamples) : { r: 0, g: 0, b: 0 },
    bg: lightSamples.length > 0 ? medianRGB(lightSamples) : { r: 255, g: 255, b: 255 },
  };
}

/**
 * Detect the shape of QR modules from the original image.
 * Analyzes dark modules outside the logo area to determine shape.
 */
function detectModuleShape(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  logoBounds: { x: number; y: number; w: number; h: number } | null,
): ModuleShape {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const sampleModules: [number, number][] = [];

  // Collect dark modules away from logo and finder patterns
  for (let my = 0; my < moduleCount && sampleModules.length < 30; my++) {
    for (let mx = 0; mx < moduleCount && sampleModules.length < 30; mx++) {
      if (modules[my * moduleCount + mx] !== 1) continue;
      const cx = offsetX + mx * moduleSize + moduleSize / 2;
      const cy = offsetY + my * moduleSize + moduleSize / 2;
      // Skip logo area
      if (logoBounds && cx >= logoBounds.x && cx <= logoBounds.x + logoBounds.w &&
          cy >= logoBounds.y && cy <= logoBounds.y + logoBounds.h) continue;
      // Skip finder patterns
      const isFinder = (my < 9 && mx < 9) || (my < 9 && mx >= moduleCount - 9) || (my >= moduleCount - 9 && mx < 9);
      if (isFinder) continue;
      sampleModules.push([mx, my]);
    }
  }

  if (sampleModules.length < 3) return 'square';

  let circleScore = 0;
  let diamondScore = 0;
  let totalSamples = 0;

  for (const [mx, my] of sampleModules) {
    const startX = offsetX + mx * moduleSize;
    const startY = offsetY + my * moduleSize;
    const ms = moduleSize;
    const cornerOffset = ms * 0.2;

    // Check if corners of the module cell are light (not dark)
    // Circles have light corners, squares have dark corners
    const corners = [
      [startX + cornerOffset, startY + cornerOffset],
      [startX + ms - cornerOffset, startY + cornerOffset],
      [startX + cornerOffset, startY + ms - cornerOffset],
      [startX + ms - cornerOffset, startY + ms - cornerOffset],
    ];

    let lightCorners = 0;
    for (const [px, py] of corners) {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        const idx = (iy * w + ix) * 4;
        const lum = luminance(data[idx], data[idx + 1], data[idx + 2]);
        if (lum >= 128) lightCorners++;
      }
    }

    // Check center is dark
    const cix = Math.round(startX + ms / 2), ciy = Math.round(startY + ms / 2);
    let centerDark = false;
    if (cix >= 0 && cix < w && ciy >= 0 && ciy < h) {
      const idx = (ciy * w + cix) * 4;
      const lum = luminance(data[idx], data[idx + 1], data[idx + 2]);
      centerDark = lum < 128;
    }
    if (!centerDark) continue;

    // Light corners = circular/rounded shape
    if (lightCorners >= 3) circleScore += 2;
    else if (lightCorners >= 2) circleScore += 1;

    // Check if mid-edge points are light (diamond pattern)
    const edgeMid = Math.round(startX + ms / 2);
    const edgeTop = Math.round(startY);
    if (edgeMid >= 0 && edgeMid < w && edgeTop >= 0 && edgeTop < h) {
      const idx = (edgeTop * w + edgeMid) * 4;
      const lum = luminance(data[idx], data[idx + 1], data[idx + 2]);
      if (lum >= 128) diamondScore++;
    }

    totalSamples++;
  }

  if (totalSamples === 0) return 'square';
  const circleRatio = circleScore / (totalSamples * 2);
  const diamondRatio = diamondScore / totalSamples;

  if (diamondRatio > 0.6) return 'diamond';
  if (circleRatio > 0.6) return 'circle';
  if (circleRatio > 0.3) return 'rounded';
  return 'square';
}

// ─── PHASE 3: Logo Detection ─────────────────────────────────────────────────

// ─── Helper: Compute per-module average luminance grid ────────────────────────

function computeModuleLums(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  sampleStep?: number,
): Float64Array {
  const { moduleCount, offsetX, offsetY, moduleSize } = grid;
  const lums = new Float64Array(moduleCount * moduleCount);
  const step = sampleStep ?? Math.max(1, Math.floor(moduleSize / 3));

  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const startX = Math.round(offsetX + mx * moduleSize);
      const startY = Math.round(offsetY + my * moduleSize);
      let sum = 0;
      let count = 0;

      for (let py = startY; py < startY + moduleSize && py < h; py += step) {
        for (let px = startX; px < startX + moduleSize && px < w; px += step) {
          if (px >= 0 && px < w && py >= 0 && py < h) {
            const idx = (py * w + px) * 4;
            sum += luminance(originalData[idx], originalData[idx + 1], originalData[idx + 2]);
            count++;
          }
        }
      }
      lums[my * moduleCount + mx] = count > 0 ? sum / count : 128;
    }
  }
  return lums;
}

// ─── Strategy A: Center vs Edge Variance Comparison ───────────────────────────

/**
 * Compare the luminance variance of the CENTER region vs the EDGE region.
 *
 * In a QR WITHOUT a logo, center and edge have similar variance
 * (both are QR data modules alternating dark/light).
 *
 * In a QR WITH a logo, the center has DIFFERENT variance than the edge:
 *   - Uniform logo (solid white/color): center variance much LOWER than edge
 *   - Detailed logo (Apple logo with edges): center variance DIFFERENT PATTERN
 *     than edge — the dark/light module alternation is disrupted
 *
 * We detect this by computing the correlation between the actual module
 * luminances and the EXPECTED module pattern (from reference QR).
 * Edge region should have high correlation, center with logo should have low.
 */
function detectLogoByVariance(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const fgLum = luminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLum = luminance(bgColor.r, bgColor.g, bgColor.b);

  const moduleLums = computeModuleLums(originalData, w, h, grid);

  // Compute correlation between actual module lums and reference in the EDGE region
  // (edge = outside center 50%, where there's definitely no logo)
  const edgeStart = Math.floor(moduleCount * 0.05);
  const edgeEnd = Math.ceil(moduleCount * 0.95);
  const centerStart = Math.floor(moduleCount * 0.25);
  const centerEnd = Math.ceil(moduleCount * 0.75);

  // Function to compute correlation in a region
  function correlationInRegion(rStart: number, rEnd: number, cStart: number, cEnd: number): number {
    let sumActual = 0, sumRef = 0, sumActualRef = 0;
    let sumActual2 = 0, sumRef2 = 0;
    let n = 0;

    for (let my = rStart; my < rEnd; my++) {
      for (let mx = cStart; mx < cEnd; mx++) {
        const actual = moduleLums[my * moduleCount + mx];
        // Reference: dark module = fgLum, light module = bgLum
        const ref = modules[my * moduleCount + mx] === 1 ? fgLum : bgLum;
        sumActual += actual;
        sumRef += ref;
        sumActualRef += actual * ref;
        sumActual2 += actual * actual;
        sumRef2 += ref * ref;
        n++;
      }
    }
    if (n === 0) return 0;

    const meanA = sumActual / n;
    const meanR = sumRef / n;
    const cov = sumActualRef / n - meanA * meanR;
    const stdA = Math.sqrt(Math.max(0, sumActual2 / n - meanA * meanA));
    const stdR = Math.sqrt(Math.max(0, sumRef2 / n - meanR * meanR));

    if (stdA < 1 || stdR < 1) return 0;
    return cov / (stdA * stdR);
  }

  // Compute edge correlation (top strip + bottom strip as reference)
  const topCorr = correlationInRegion(edgeStart, centerStart, edgeStart, edgeEnd);
  const bottomCorr = correlationInRegion(centerEnd, edgeEnd, edgeStart, edgeEnd);
  const leftCorr = correlationInRegion(centerStart, centerEnd, edgeStart, centerStart);
  const rightCorr = correlationInRegion(centerStart, centerEnd, centerEnd, edgeEnd);

  // Edge correlation should be high (good match with reference)
  const edgeCorr = Math.max(topCorr, bottomCorr, leftCorr, rightCorr);

  if (edgeCorr < 0.3) {
    // Edge correlation is low — grid mapping is probably wrong
    // Can't trust variance-based detection
    return null;
  }

  // Compute center correlation
  const centerCorr = correlationInRegion(centerStart, centerEnd, centerStart, centerEnd);

  // If center correlation is significantly lower than edge, there's a logo
  const corrDrop = edgeCorr - centerCorr;

  if (corrDrop < 0.15) return null; // Not enough difference = no logo

  // Now find the logo extent by expanding from center until correlation matches edge
  const radii = [2, 3, 4, 5, 6, 7, 8, 10, 12, 15];
  let bestRadius = 2;
  const centerRow = Math.floor(moduleCount / 2);
  const centerCol = Math.floor(moduleCount / 2);

  for (const radius of radii) {
    const rStart = Math.max(0, centerRow - radius);
    const rEnd = Math.min(moduleCount, centerRow + radius);
    const cStart = Math.max(0, centerCol - radius);
    const cEnd = Math.min(moduleCount, centerCol + radius);
    const corr = correlationInRegion(rStart, rEnd, cStart, cEnd);

    // If correlation is still low, the logo extends at least this far
    if (corr < edgeCorr - 0.1) {
      bestRadius = radius;
    } else {
      break; // Correlation recovered = beyond the logo boundary
    }
  }

  // Convert best radius to pixel bounds
  const logoStartMX = Math.max(0, centerCol - bestRadius);
  const logoStartMY = Math.max(0, centerRow - bestRadius);
  const logoEndMX = Math.min(moduleCount - 1, centerCol + bestRadius);
  const logoEndMY = Math.min(moduleCount - 1, centerRow + bestRadius);

  const logoX = Math.round(offsetX + logoStartMX * moduleSize);
  const logoY = Math.round(offsetY + logoStartMY * moduleSize);
  const logoW = Math.round((logoEndMX - logoStartMX + 1) * moduleSize);
  const logoH = Math.round((logoEndMY - logoStartMY + 1) * moduleSize);

  if (logoW > w * 0.5 || logoH > h * 0.5) return null;

  return {
    bounds: { x: logoX, y: logoY, w: logoW, h: logoH },
    confidence: Math.min(1, corrDrop * 3),
  };
}

// ─── Strategy B: Calibrated Module Mismatch Detection ─────────────────────────

/**
 * Compare each module's actual dark/light state with the reference QR.
 * Before comparing, CALIBRATE the grid alignment by finding the offset
 * that minimizes mismatches in the EDGE region (where there's no logo).
 *
 * Then count mismatches in the CENTER — those are from the logo.
 */
function detectLogoByMismatch(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const fgLum = luminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLum = luminance(bgColor.r, bgColor.g, bgColor.b);
  const threshold = (fgLum + bgLum) / 2;

  // ─── Grid Calibration ──────────────────────────────────────────────────
  // Try small offsets (in pixels) to find the best alignment.
  // Best alignment = fewest mismatches in the EDGE region (no logo there).
  const offsets = [0, -1, 1, -2, 2];
  let bestOffsetX = 0;
  let bestOffsetY = 0;
  let bestEdgeMismatches = Infinity;

  // Edge region = outside center 50%
  const edgeInnerStart = Math.floor(moduleCount * 0.25);
  const edgeInnerEnd = Math.ceil(moduleCount * 0.75);

  for (const dy of offsets) {
    for (const dx of offsets) {
      let edgeMismatches = 0;

      // Sample a few rows/columns in the edge region
      for (let my = 0; my < moduleCount; my++) {
        for (let mx = 0; mx < moduleCount; mx++) {
          // Only check edge region (not center)
          if (mx >= edgeInnerStart && mx < edgeInnerEnd && my >= edgeInnerStart && my < edgeInnerEnd) continue;
          // Skip finder patterns
          if ((my < 9 && mx < 9) || (my < 9 && mx >= moduleCount - 9) || (my >= moduleCount - 9 && mx < 9)) continue;

          // Sample pixel at this offset
          const px = Math.round(offsetX + dx + mx * moduleSize + moduleSize / 2);
          const py = Math.round(offsetY + dy + my * moduleSize + moduleSize / 2);
          if (px < 0 || px >= w || py < 0 || py >= h) continue;

          const idx = (py * w + px) * 4;
          const lum = luminance(originalData[idx], originalData[idx + 1], originalData[idx + 2]);
          const origIsDark = lum < threshold ? 1 : 0;
          const refIsDark = modules[my * moduleCount + mx];

          if (origIsDark !== refIsDark) edgeMismatches++;
        }
      }

      if (edgeMismatches < bestEdgeMismatches) {
        bestEdgeMismatches = edgeMismatches;
        bestOffsetX = dx;
        bestOffsetY = dy;
      }
    }
  }

  // ─── Mismatch Detection with Calibrated Grid ──────────────────────────
  const calibOffsetX = offsetX + bestOffsetX;
  const calibOffsetY = offsetY + bestOffsetY;

  // Recompute module lums with calibrated offset
  const calibLums = new Float64Array(moduleCount * moduleCount);
  const step = Math.max(1, Math.floor(moduleSize / 3));
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const startX = Math.round(calibOffsetX + mx * moduleSize);
      const startY = Math.round(calibOffsetY + my * moduleSize);
      let sum = 0, count = 0;
      for (let py = startY; py < startY + moduleSize && py < h; py += step) {
        for (let px = startX; px < startX + moduleSize && px < w; px += step) {
          if (px >= 0 && px < w && py >= 0 && py < h) {
            const idx = (py * w + px) * 4;
            sum += luminance(originalData[idx], originalData[idx + 1], originalData[idx + 2]);
            count++;
          }
        }
      }
      calibLums[my * moduleCount + mx] = count > 0 ? sum / count : 128;
    }
  }

  // Check center 60% for mismatches
  const checkStart = Math.floor(moduleCount * 0.2);
  const checkEnd = Math.ceil(moduleCount * 0.8);

  const mismatchMap = new Uint8Array(moduleCount * moduleCount);
  let mismatchCount = 0;

  for (let my = checkStart; my < checkEnd; my++) {
    for (let mx = checkStart; mx < checkEnd; mx++) {
      const avgLum = calibLums[my * moduleCount + mx];
      const origIsDark = avgLum < threshold ? 1 : 0;
      const refIsDark = modules[my * moduleCount + mx];

      if (origIsDark !== refIsDark) {
        mismatchMap[my * moduleCount + mx] = 1;
        mismatchCount++;
      }
    }
  }

  // Also check edge mismatches with calibrated offset
  let edgeMismatchCount = 0;
  let edgeTotal = 0;
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      if (mx >= checkStart && mx < checkEnd && my >= checkStart && my < checkEnd) continue;
      const avgLum = calibLums[my * moduleCount + mx];
      const origIsDark = avgLum < threshold ? 1 : 0;
      const refIsDark = modules[my * moduleCount + mx];
      edgeTotal++;
      if (origIsDark !== refIsDark) edgeMismatchCount++;
    }
  }

  // If edge mismatch rate is high, the grid mapping is wrong — can't trust this
  const edgeMismatchRate = edgeTotal > 0 ? edgeMismatchCount / edgeTotal : 0;
  if (edgeMismatchRate > 0.3) return null;

  if (mismatchCount < 4) return null;

  // Find bounding box of mismatched modules
  let minMX = moduleCount, maxMX = 0, minMY = moduleCount, maxMY = 0;
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      if (mismatchMap[my * moduleCount + mx]) {
        if (mx < minMX) minMX = mx;
        if (mx > maxMX) maxMX = mx;
        if (my < minMY) minMY = my;
        if (my > maxMY) maxMY = my;
      }
    }
  }

  if (maxMX <= minMX || maxMY <= minMY) return null;

  // The mismatches should be concentrated in the center (logo area)
  // If they're scattered, it's likely noise, not a logo
  const centerMX = (minMX + maxMX) / 2;
  const centerMY = (minMY + maxMY) / 2;
  const qrCenter = moduleCount / 2;
  const distFromCenter = Math.sqrt((centerMX - qrCenter) ** 2 + (centerMY - qrCenter) ** 2);
  if (distFromCenter > moduleCount * 0.15) return null; // Logo should be near center

  // Add 1-module padding
  const padModules = 1;
  const logoStartMX = Math.max(0, minMX - padModules);
  const logoStartMY = Math.max(0, minMY - padModules);
  const logoEndMX = Math.min(moduleCount - 1, maxMX + padModules);
  const logoEndMY = Math.min(moduleCount - 1, maxMY + padModules);

  const logoX = Math.round(calibOffsetX + logoStartMX * moduleSize);
  const logoY = Math.round(calibOffsetY + logoStartMY * moduleSize);
  const logoW = Math.round((logoEndMX - logoStartMX + 1) * moduleSize);
  const logoH = Math.round((logoEndMY - logoStartMY + 1) * moduleSize);

  if (logoW > w * 0.5 || logoH > h * 0.5) return null;

  const totalModulesInBox = (maxMX - minMX + 1) * (maxMY - minMY + 1);
  const confidence = Math.min(1, mismatchCount / totalModulesInBox) * (1 - edgeMismatchRate);

  return { bounds: { x: logoX, y: logoY, w: logoW, h: logoH }, confidence };
}

// ─── Strategy C: Color Homogeneity Scan ───────────────────────────────────────

/**
 * Logo = large contiguous region where modules DON'T alternate between
 * dark and light as expected.
 *
 * Instead of looking for uniform color (fails for detailed logos),
 * look for regions where the dark/light pattern is disrupted —
 * i.e., where modules that should be dark appear light, or vice versa.
 *
 * Uses BFS from center, expanding into modules that have unexpected
 * luminance (significantly different from reference expectation).
 */
function detectLogoByHomogeneity(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const fgLum = luminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLum = luminance(bgColor.r, bgColor.g, bgColor.b);

  const moduleLums = computeModuleLums(originalData, w, h, grid);

  // Compute per-module "unexpectedness" — how different is it from reference?
  const unexpected = new Float64Array(moduleCount * moduleCount);
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const actualLum = moduleLums[my * moduleCount + mx];
      const expectedDark = modules[my * moduleCount + mx] === 1;
      const expectedLum = expectedDark ? fgLum : bgLum;
      unexpected[my * moduleCount + mx] = Math.abs(actualLum - expectedLum) / Math.max(1, bgLum - fgLum);
    }
  }

  // BFS from center, expanding into modules with high unexpectedness
  const centerMX = Math.floor(moduleCount / 2);
  const centerMY = Math.floor(moduleCount / 2);

  const visited = new Uint8Array(moduleCount * moduleCount);
  const queue: [number, number][] = [[centerMX, centerMY]];
  visited[centerMY * moduleCount + centerMX] = 1;

  let minMX = centerMX, maxMX = centerMX, minMY = centerMY, maxMY = centerMY;
  let regionSize = 0;
  let totalUnexpected = 0;

  while (queue.length > 0) {
    const [mx, my] = queue.shift()!;
    regionSize++;
    totalUnexpected += unexpected[my * moduleCount + mx];

    const neighbors: [number, number][] = [
      [mx - 1, my], [mx + 1, my], [mx, my - 1], [mx, my + 1],
    ];

    for (const [nx, ny] of neighbors) {
      if (nx < 3 || nx >= moduleCount - 3 || ny < 3 || ny >= moduleCount - 3) continue;
      if (visited[ny * moduleCount + nx]) continue;

      // Expand if this module is somewhat unexpected (> 20% deviation)
      if (unexpected[ny * moduleCount + nx] > 0.2) {
        visited[ny * moduleCount + nx] = 1;
        queue.push([nx, ny]);
        if (nx < minMX) minMX = nx;
        if (nx > maxMX) maxMX = nx;
        if (ny < minMY) minMY = ny;
        if (ny > maxMY) maxMY = ny;
      }
    }
  }

  const regionW = maxMX - minMX + 1;
  const regionH = maxMY - minMY + 1;
  if (regionW < 4 || regionH < 4) return null;

  // Should be in center area
  const centerMin = Math.floor(moduleCount * 0.15);
  const centerMax = Math.ceil(moduleCount * 0.85);
  if (minMX < centerMin || maxMX > centerMax || minMY < centerMin || maxMY > centerMax) return null;

  const pad = 1;
  const logoStartMX = Math.max(0, minMX - pad);
  const logoStartMY = Math.max(0, minMY - pad);
  const logoEndMX = Math.min(moduleCount - 1, maxMX + pad);
  const logoEndMY = Math.min(moduleCount - 1, maxMY + pad);

  const logoX = Math.round(offsetX + logoStartMX * moduleSize);
  const logoY = Math.round(offsetY + logoStartMY * moduleSize);
  const logoW = Math.round((logoEndMX - logoStartMX + 1) * moduleSize);
  const logoH = Math.round((logoEndMY - logoStartMY + 1) * moduleSize);

  if (logoW > w * 0.5 || logoH > h * 0.5) return null;

  const avgUnexpected = regionSize > 0 ? totalUnexpected / regionSize : 0;
  const confidence = Math.min(1, avgUnexpected * 2);

  return { bounds: { x: logoX, y: logoY, w: logoW, h: logoH }, confidence };
}

// ─── Strategy D: Forced Center Replacement ────────────────────────────────────

/**
 * Nuclear option: assume logo is in center 25% of the QR code.
 * This always "detects" a logo — use only as fallback.
 */
function detectLogoByForcedCenter(
  w: number,
  h: number,
  grid: ModuleGrid,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } {
  const { moduleCount, offsetX, offsetY, moduleSize } = grid;

  // Center 25% of modules
  const margin = Math.floor(moduleCount * 0.375);
  const startMX = margin;
  const endMX = moduleCount - margin;
  const startMY = margin;
  const endMY = moduleCount - margin;

  const logoX = Math.round(offsetX + startMX * moduleSize);
  const logoY = Math.round(offsetY + startMY * moduleSize);
  const logoW = Math.round((endMX - startMX) * moduleSize);
  const logoH = Math.round((endMY - startMY) * moduleSize);

  return {
    bounds: {
      x: Math.max(0, logoX),
      y: Math.max(0, logoY),
      w: Math.min(logoW, w - logoX),
      h: Math.min(logoH, h - logoY),
    },
    confidence: 0.3, // Low confidence
  };
}

// ─── Combined Logo Detection ──────────────────────────────────────────────────

/**
 * Run all detection strategies and pick the best result.
 *
 * Priority:
 *   1. Mismatch detection with calibration (most reliable)
 *   2. Variance/correlation analysis (works with detailed logos)
 *   3. Homogeneity/unexpectedness scan (finds disrupted patterns)
 *   4. Forced center (always works, low confidence)
 */
function detectLogo(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { bounds: { x: number; y: number; w: number; h: number }; strategy: string } {
  type Detection = { bounds: { x: number; y: number; w: number; h: number }; confidence: number; strategy: string };

  const results: Detection[] = [];

  // Strategy A: Variance/correlation analysis
  const varianceResult = detectLogoByVariance(originalData, w, h, grid, fgColor, bgColor);
  if (varianceResult) {
    results.push({ ...varianceResult, strategy: 'variance' });
  }

  // Strategy B: Module mismatch with calibration
  const mismatchResult = detectLogoByMismatch(originalData, w, h, grid, fgColor, bgColor);
  if (mismatchResult) {
    results.push({ ...mismatchResult, strategy: 'mismatch' });
  }

  // Strategy C: Unexpectedness scan
  const homogeneityResult = detectLogoByHomogeneity(originalData, w, h, grid, fgColor, bgColor);
  if (homogeneityResult) {
    results.push({ ...homogeneityResult, strategy: 'homogeneity' });
  }

  if (results.length === 0) {
    // Strategy D: Forced center
    const forced = detectLogoByForcedCenter(w, h, grid);
    return { bounds: forced.bounds, strategy: 'forced-center' };
  }

  // Sort by confidence (highest first)
  results.sort((a, b) => b.confidence - a.confidence);

  // Pick the highest-confidence result
  // But if mismatch has decent confidence (>=0.3), prefer it (most reliable)
  const mismatch = results.find(r => r.strategy === 'mismatch' && r.confidence >= 0.3);
  if (mismatch) return { bounds: mismatch.bounds, strategy: mismatch.strategy };

  // Otherwise pick highest confidence
  return { bounds: results[0].bounds, strategy: results[0].strategy };
}

// ─── PHASE 4: Module Painting ────────────────────────────────────────────────

/**
 * Paint a single QR module at position (x,y) with the given shape.
 * Only paints pixels within the module cell — does NOT touch neighbors.
 */
function paintModule(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  size: number,
  isDark: boolean,
  fgColor: RGB,
  bgColor: RGB,
  shape: ModuleShape,
  // Optional: original pixel data for blending at edges
  origData?: Uint8ClampedArray,
): void {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2 - 0.5;
  const innerR = r * 0.85;

  for (let py = Math.max(0, Math.floor(y)); py < Math.min(h, Math.ceil(y + size)); py++) {
    for (let px = Math.max(0, Math.floor(x)); px < Math.min(w, Math.ceil(x + size)); px++) {
      const dx = px - cx;
      const dy = py - cy;
      const idx = (py * w + px) * 4;

      let paintDark = false;
      let paintLight = true; // Default: paint background

      switch (shape) {
        case 'square':
          paintDark = isDark;
          paintLight = !isDark;
          break;
        case 'circle':
          if (isDark) {
            paintDark = (dx * dx + dy * dy) <= (innerR * innerR);
            paintLight = !paintDark;
          }
          break;
        case 'rounded': {
          const cornerR = size * 0.3;
          if (isDark) {
            const ax = Math.abs(dx), ay = Math.abs(dy);
            const halfSize = r - 0.5;
            if (ax <= halfSize - cornerR || ay <= halfSize - cornerR) {
              paintDark = true;
            } else {
              const cdx = ax - (halfSize - cornerR);
              const cdy = ay - (halfSize - cornerR);
              paintDark = (cdx * cdx + cdy * cdy) <= (cornerR * cornerR);
            }
            paintLight = !paintDark;
          }
          break;
        }
        case 'diamond':
          if (isDark) {
            paintDark = (Math.abs(dx) / r + Math.abs(dy) / r) <= 1;
            paintLight = !paintDark;
          }
          break;
      }

      if (paintDark) {
        data[idx] = fgColor.r;
        data[idx + 1] = fgColor.g;
        data[idx + 2] = fgColor.b;
        data[idx + 3] = 255;
      } else if (paintLight) {
        data[idx] = bgColor.r;
        data[idx + 1] = bgColor.g;
        data[idx + 2] = bgColor.b;
        data[idx + 3] = 255;
      }
      // If neither (edge of circle/rounded in light module), keep original
    }
  }
}

// ─── Main Inpaint Function ───────────────────────────────────────────────────

/**
 * Remove the logo from a QR code while preserving the original style.
 *
 * Multi-strategy logo detection:
 *   A. Center variance analysis (logo = low variance)
 *   B. Module mismatch (logo = modules that don't match reference)
 *   C. Color homogeneity (logo = uniform-color region)
 *   D. Forced center replacement (fallback)
 *
 * Then paint correct QR modules ONLY in the logo area,
 * preserving the original colors and module shape.
 */
export async function inpaintLogo(
  originalCanvas: HTMLCanvasElement,
  decodedData: string,
): Promise<InpaintResult> {
  const w = originalCanvas.width;
  const h = originalCanvas.height;

  const origCtx = originalCanvas.getContext('2d', { willReadFrequently: true });
  if (!origCtx) throw new Error('Canvas context not available');
  const origImageData = origCtx.getImageData(0, 0, w, h);
  const origData = origImageData.data;

  // ─── PHASE 1: Generate reference QR module grid ────────────────────────
  const grid = await generateReferenceGrid(decodedData, w, h, origData);

  // ─── PHASE 2: Sample colors and detect style ───────────────────────────
  const { fg, bg } = sampleColors(origData, w, h);

  if (!grid) {
    // Can't generate reference — can't detect or remove logo
    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = w;
    resultCanvas.height = h;
    const resultCtx = resultCanvas.getContext('2d');
    if (resultCtx) resultCtx.drawImage(originalCanvas, 0, 0);
    return {
      canvas: resultCanvas,
      width: w,
      height: h,
      logoBounds: null,
      logoDetected: false,
      detectionStrategy: 'no-reference',
    };
  }

  // ─── PHASE 3: Detect logo region ───────────────────────────────────────
  const { bounds: logoBounds, strategy: detectionStrategy } = detectLogo(
    origData, w, h, grid, fg, bg,
  );

  // ─── PHASE 2b: Detect module shape (needs logo bounds) ─────────────────
  const moduleShape = detectModuleShape(origData, w, h, grid, logoBounds);

  // ─── PHASE 4: Create output canvas (copy of original) ─────────────────
  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = w;
  resultCanvas.height = h;
  const resultCtx = resultCanvas.getContext('2d');
  if (!resultCtx) throw new Error('Canvas context not available');
  resultCtx.drawImage(originalCanvas, 0, 0);
  const resultImageData = resultCtx.getImageData(0, 0, w, h);
  const resultData = resultImageData.data;

  // ─── PHASE 4b: Paint correct modules ONLY in the logo area ────────────
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;

  // Calculate which modules overlap the logo bounds
  const startMX = Math.max(0, Math.floor((logoBounds.x - offsetX) / moduleSize) - 1);
  const endMX = Math.min(moduleCount, Math.ceil((logoBounds.x + logoBounds.w - offsetX) / moduleSize) + 1);
  const startMY = Math.max(0, Math.floor((logoBounds.y - offsetY) / moduleSize) - 1);
  const endMY = Math.min(moduleCount, Math.ceil((logoBounds.y + logoBounds.h - offsetY) / moduleSize) + 1);

  for (let my = startMY; my < endMY; my++) {
    for (let mx = startMX; mx < endMX; mx++) {
      const modX = offsetX + mx * moduleSize;
      const modY = offsetY + my * moduleSize;

      // Only paint modules that overlap the logo area
      const overlaps = modX < logoBounds.x + logoBounds.w &&
                      modX + moduleSize > logoBounds.x &&
                      modY < logoBounds.y + logoBounds.h &&
                      modY + moduleSize > logoBounds.y;
      if (!overlaps) continue;

      const isDark = modules[my * moduleCount + mx] === 1;
      paintModule(resultData, w, h, modX, modY, moduleSize, isDark, fg, bg, moduleShape, origData);
    }
  }

  resultCtx.putImageData(resultImageData, 0, 0);

  return {
    canvas: resultCanvas,
    width: w,
    height: h,
    logoBounds,
    logoDetected: true,
    detectionStrategy,
  };
}
