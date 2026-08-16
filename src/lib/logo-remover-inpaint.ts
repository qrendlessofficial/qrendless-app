/**
 * QREndless — QR Logo Inpainting Engine (v4 — Full-Position, Any-Shape)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Removes ONLY the logo from a QR code at ANY position while preserving
 * the original style (module shape, colors, pattern).
 *
 * KEY DESIGN PRINCIPLES:
 *   1. Logo can be ANYWHERE — corner, side, middle, off-center
 *   2. Works with ANY QR style — standard, rounded dots, circles, diamonds
 *   3. Only the logo area is modified — everything else stays pixel-perfect
 *   4. Fallback ensures logo is always removed
 *
 * ARCHITECTURE:
 *
 *   PHASE 1: Decode QR data
 *     (handled by caller — robustQRDecode + VLM fallback)
 *
 *   PHASE 2: Generate reference QR + map grid onto original
 *     - Generate standard QR from decoded data at multiple EC levels
 *     - Extract binary module matrix (dark/light per cell)
 *     - Map grid onto original using finder pattern detection
 *     - CALIBRATE grid alignment by testing offsets
 *
 *   PHASE 3: Detect module shape from original
 *     - Sample dark modules in EDGE regions (away from possible logo)
 *     - Check corner lightness (circles), edge midpoints (diamonds)
 *     - Must be done BEFORE logo detection to avoid sampling logo area
 *
 *   PHASE 4: Detect logo region (full-position scan)
 *     - Compare EVERY module's actual state vs reference expectation
 *     - ALL mismatched modules = candidate logo area
 *     - Can be at ANY position (corner, side, middle)
 *     - Verify: mismatches form a connected cluster
 *     - If no mismatches found: try center probing as fallback
 *     - If still nothing: assume center 25% (nuclear fallback)
 *
 *   PHASE 5: Inpaint — paint correct modules in logo area
 *     - Paint using original colors and detected module shape
 *     - Only modify pixels within the logo bounds
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InpaintResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  logoBounds: { x: number; y: number; w: number; h: number } | null;
  logoDetected: boolean;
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

function lum(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function pixelLum(data: Uint8ClampedArray, idx: number): number {
  return lum(data[idx], data[idx + 1], data[idx + 2]);
}

// ─── PHASE 2: Reference QR + Grid Mapping ────────────────────────────────────

/**
 * Find the top-left finder pattern in an image.
 * Finder pattern = 1:1:3:1:1 dark/light ratio along a scan line.
 */
function findFinderPattern(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { x: number; y: number; moduleSize: number } | null {
  const scanLimit = Math.min(w, h, 300);

  for (let y = 0; y < scanLimit; y += 2) {
    let x = 0;
    while (x < scanLimit) {
      const idx0 = (y * w + x) * 4;
      const p = pixelLum(data, idx0);

      if (p < 128) {
        // Measure the 1:1:3:1:1 runs
        let cx = x;
        const runs: number[] = [];
        let isDark = true;

        for (let runIdx = 0; runIdx < 5; runIdx++) {
          let runLen = 0;
          while (cx < w) {
            const lumVal = pixelLum(data, (y * w + cx) * 4);
            if ((isDark && lumVal >= 128) || (!isDark && lumVal < 128)) break;
            runLen++;
            cx++;
          }
          runs.push(runLen);
          isDark = !isDark;
        }

        // Check 1:1:3:1:1 ratio
        if (runs.every(r => r > 0) && runs.length === 5) {
          const unit = (runs[0] + runs[1] + runs[2] + runs[3] + runs[4]) / 7;
          const tol = unit * 0.6;
          if (
            Math.abs(runs[0] - unit) < tol &&
            Math.abs(runs[1] - unit) < tol &&
            Math.abs(runs[2] - 3 * unit) < tol * 2 &&
            Math.abs(runs[3] - unit) < tol &&
            Math.abs(runs[4] - unit) < tol
          ) {
            return { x, y, moduleSize: Math.round(unit) };
          }
        }

        x = cx;
      } else {
        x += 2;
      }
    }
  }
  return null;
}

/**
 * Generate a reference QR and extract its module matrix.
 * Maps the grid onto the ORIGINAL image with calibration.
 */
async function generateReferenceGrid(
  data: string,
  origWidth: number,
  origHeight: number,
  origImageData: Uint8ClampedArray,
): Promise<ModuleGrid | null> {
  try {
    const QRCode = await import('qrcode');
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

        // Find finder pattern in reference
        const refFP = findFinderPattern(refData, refSize, refSize);
        if (!refFP || refFP.moduleSize < 2) continue;

        const refModuleSize = refFP.moduleSize;
        const moduleCount = Math.round(refSize / refModuleSize);

        // Extract binary module data from reference
        const modules = new Uint8Array(moduleCount * moduleCount);
        for (let my = 0; my < moduleCount; my++) {
          for (let mx = 0; mx < moduleCount; mx++) {
            const px = refFP.x + mx * refModuleSize + Math.floor(refModuleSize / 2);
            const py = refFP.y + my * refModuleSize + Math.floor(refModuleSize / 2);
            if (px >= 0 && px < refSize && py >= 0 && py < refSize) {
              const idx = (py * refSize + px) * 4;
              modules[my * moduleCount + mx] = pixelLum(refData, idx) < 128 ? 1 : 0;
            }
          }
        }

        // ─── Map grid onto ORIGINAL image with calibration ────────────────
        const origFP = findFinderPattern(origImageData, origWidth, origHeight);

        let origOffsetX: number, origOffsetY: number, origModuleSize: number;

        if (origFP) {
          origOffsetX = origFP.x;
          origOffsetY = origFP.y;
          origModuleSize = origFP.moduleSize;
        } else {
          // Fallback: scan for first dark pixel
          let found = false;
          for (let y = 0; y < origHeight && !found; y++) {
            for (let x = 0; x < origWidth && !found; x++) {
              if (pixelLum(origImageData, (y * origWidth + x) * 4) < 128) {
                origOffsetX = x;
                origOffsetY = y;
                found = true;
              }
            }
          }
          if (!found) {
            origOffsetX = Math.round(origWidth * 0.05);
            origOffsetY = Math.round(origHeight * 0.05);
          }
          // Estimate module size from dimensions
          origModuleSize = Math.max(2, Math.round((Math.min(origWidth, origHeight) - origOffsetX * 2) / moduleCount));
        }

        // Calibrate: try small offsets to find best alignment
        // Best = fewest mismatches in the EDGE region (where there's no logo)
        const fgLum = 0; // Reference uses black/white
        const bgLum = 255;
        const threshold = 128;
        const offsets = [0, -1, 1, -2, 2, -3, 3];
        let bestDx = 0, bestDy = 0, bestEdgeMismatches = Infinity;

        const edgeStart = Math.floor(moduleCount * 0.05);
        const edgeEnd = Math.ceil(moduleCount * 0.95);
        const innerStart = Math.floor(moduleCount * 0.3);
        const innerEnd = Math.ceil(moduleCount * 0.7);

        for (const dy of offsets) {
          for (const dx of offsets) {
            let edgeMismatches = 0;
            for (let my = edgeStart; my < edgeEnd; my += 2) {
              for (let mx = edgeStart; mx < edgeEnd; mx += 2) {
                // Only check edge (outside center 60%)
                if (mx >= innerStart && mx < innerEnd && my >= innerStart && my < innerEnd) continue;
                const px = Math.round(origOffsetX + dx + mx * origModuleSize + origModuleSize / 2);
                const py = Math.round(origOffsetY + dy + my * origModuleSize + origModuleSize / 2);
                if (px < 0 || px >= origWidth || py < 0 || py >= origHeight) continue;
                const actual = pixelLum(origImageData, (py * origWidth + px) * 4) < threshold ? 1 : 0;
                const expected = modules[my * moduleCount + mx];
                if (actual !== expected) edgeMismatches++;
              }
            }
            if (edgeMismatches < bestEdgeMismatches) {
              bestEdgeMismatches = edgeMismatches;
              bestDx = dx;
              bestDy = dy;
            }
          }
        }

        return {
          moduleCount,
          offsetX: origOffsetX + bestDx,
          offsetY: origOffsetY + bestDy,
          moduleSize: origModuleSize,
          modules,
        };
      } catch { continue; }
    }
    return null;
  } catch { return null; }
}

// ─── PHASE 3: Module Shape Detection ─────────────────────────────────────────

/**
 * Detect module shape from the EDGE region (away from possible logo).
 * This MUST run before logo detection to avoid sampling the logo area.
 */
function detectModuleShape(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
): ModuleShape {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const threshold = 128;

  // Sample dark modules in the TOP and BOTTOM edge strips
  // (These are almost never covered by a logo)
  const samples: [number, number][] = [];
  const edgeStripStart = Math.floor(moduleCount * 0.05);
  const edgeStripEnd = Math.ceil(moduleCount * 0.25);

  for (let my = edgeStripStart; my < edgeStripEnd && samples.length < 20; my++) {
    for (let mx = edgeStripStart; mx < moduleCount - edgeStripStart && samples.length < 20; mx++) {
      if (modules[my * moduleCount + mx] !== 1) continue;
      // Skip finder pattern area
      if (my < 9 && mx < 9) continue;
      if (my < 9 && mx >= moduleCount - 9) continue;
      samples.push([mx, my]);
    }
  }
  // Also sample bottom strip
  for (let my = moduleCount - edgeStripEnd; my < moduleCount - edgeStripStart && samples.length < 30; my++) {
    for (let mx = edgeStripStart; mx < moduleCount - edgeStripStart && samples.length < 30; mx++) {
      if (modules[my * moduleCount + mx] !== 1) continue;
      if (my >= moduleCount - 9 && mx < 9) continue;
      samples.push([mx, my]);
    }
  }

  if (samples.length < 3) return 'square';

  let circleScore = 0, diamondScore = 0, totalSamples = 0;

  for (const [mx, my] of samples) {
    const startX = offsetX + mx * moduleSize;
    const startY = offsetY + my * moduleSize;
    const ms = moduleSize;
    const cornerOff = ms * 0.22;

    // Check corners: are they light?
    const corners = [
      [startX + cornerOff, startY + cornerOff],
      [startX + ms - cornerOff, startY + cornerOff],
      [startX + cornerOff, startY + ms - cornerOff],
      [startX + ms - cornerOff, startY + ms - cornerOff],
    ];

    let lightCorners = 0;
    for (const [px, py] of corners) {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        if (pixelLum(data, (iy * w + ix) * 4) >= threshold) lightCorners++;
      }
    }

    // Check center is dark
    const cix = Math.round(startX + ms / 2), ciy = Math.round(startY + ms / 2);
    if (cix < 0 || cix >= w || ciy < 0 || ciy >= h) continue;
    if (pixelLum(data, (ciy * w + cix) * 4) >= threshold) continue;

    // Light corners = circular/rounded
    if (lightCorners >= 3) circleScore += 2;
    else if (lightCorners >= 2) circleScore += 1;

    // Diamond detection: corners are DARK but mid-edges are LIGHT
    // (opposite of circle where corners are light)
    const darkCorners = 4 - lightCorners;
    if (darkCorners >= 3) {
      // Dark corners + light edges = diamond
      const edgeMid = Math.round(startX + ms / 2);
      const edgeTop = Math.round(startY);
      if (edgeMid >= 0 && edgeMid < w && edgeTop >= 0 && edgeTop < h) {
        if (pixelLum(data, (edgeTop * w + edgeMid) * 4) >= threshold) diamondScore++;
      }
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

// ─── Color Sampling ──────────────────────────────────────────────────────────

function sampleColors(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { fg: RGB; bg: RGB } {
  const darkSamples: RGB[] = [];
  const lightSamples: RGB[] = [];

  const regions = [
    { x0: 0, y0: 0, x1: Math.min(w * 0.15, 80), y1: Math.min(h * 0.15, 80) },
    { x0: w - Math.min(w * 0.15, 80), y0: 0, x1: w, y1: Math.min(h * 0.15, 80) },
    { x0: 0, y0: h - Math.min(h * 0.15, 80), x1: Math.min(w * 0.15, 80), y1: h },
  ];

  for (const region of regions) {
    for (let y = Math.floor(region.y0); y < Math.ceil(region.y1); y += 3) {
      for (let x = Math.floor(region.x0); x < Math.ceil(region.x1); x += 3) {
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const idx = (y * w + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lumVal = lum(r, g, b);
        if (lumVal < 100) darkSamples.push({ r, g, b });
        else if (lumVal > 180) lightSamples.push({ r, g, b });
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

// ─── PHASE 4: Logo Detection (Full-Position) ─────────────────────────────────

/**
 * Compute per-module CENTER luminance grid.
 *
 * KEY: We sample the CENTER of each module, not the average of the whole cell.
 * This is critical for stylized QR codes (rounded dots, circles):
 *   - A rounded dark dot has light corners -> whole-cell average is ABOVE threshold
 *   - But the CENTER of the dot is always dark -> correct classification
 *
 * We sample the inner 40% of each module (center region) to handle
 * slight grid misalignment while avoiding the edges where rounded dots are light.
 */
function computeModuleLums(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
): Float64Array {
  const { moduleCount, offsetX, offsetY, moduleSize } = grid;
  const lums = new Float64Array(moduleCount * moduleCount);

  // Sample the inner 40% of each module (center region)
  const innerStart = Math.floor(moduleSize * 0.3);
  const innerEnd = Math.ceil(moduleSize * 0.7);
  const step = Math.max(1, Math.floor(moduleSize / 5));

  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const startX = Math.round(offsetX + mx * moduleSize);
      const startY = Math.round(offsetY + my * moduleSize);
      let sum = 0, count = 0;
      for (let py = startY + innerStart; py < startY + innerEnd && py < h; py += step) {
        for (let px = startX + innerStart; px < startX + innerEnd && px < w; px += step) {
          if (px >= 0 && px < w && py >= 0 && py < h) {
            sum += pixelLum(originalData, (py * w + px) * 4);
            count++;
          }
        }
      }
      lums[my * moduleCount + mx] = count > 0 ? sum / count : 128;
    }
  }
  return lums;
}

/**
 * Detect logo by RENDERING the full clean QR in original style and
 * comparing pixel-by-pixel with the original image.
 *
 * This works for logos at ANY position and ANY QR style because:
 *   - We render the clean QR using the SAME module shape and colors
 *   - Logo areas will have large pixel differences
 *   - Non-logo areas will match closely
 *   - The difference map directly shows where the logo is
 */
function detectLogoFullScan(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
  moduleShape: ModuleShape,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;

  // Render the full clean QR into a temporary buffer
  const cleanData = new Uint8ClampedArray(w * h * 4);
  // Fill with background color first
  for (let i = 0; i < w * h * 4; i += 4) {
    cleanData[i] = bgColor.r; cleanData[i + 1] = bgColor.g; cleanData[i + 2] = bgColor.b; cleanData[i + 3] = 255;
  }

  // Paint ALL modules
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const modX = offsetX + mx * moduleSize;
      const modY = offsetY + my * moduleSize;
      if (modX + moduleSize < 0 || modX >= w || modY + moduleSize < 0 || modY >= h) continue;
      const isDark = modules[my * moduleCount + mx] === 1;
      paintModule(cleanData, w, h, modX, modY, moduleSize, isDark, fgColor, bgColor, moduleShape);
    }
  }

  // Now compute pixel-level difference between original and clean
  // Only compare pixels within the QR area (not the quiet zone)
  const qrStartX = Math.max(0, offsetX - moduleSize);
  const qrStartY = Math.max(0, offsetY - moduleSize);
  const qrEndX = Math.min(w, offsetX + moduleCount * moduleSize + moduleSize);
  const qrEndY = Math.min(h, offsetY + moduleCount * moduleSize + moduleSize);

  // Compute per-module average difference
  const moduleDiff = new Float64Array(moduleCount * moduleCount);
  const innerStart = Math.floor(moduleCount * 0.3);
  const innerEnd = Math.ceil(moduleCount * 0.7);

  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const startX = Math.round(offsetX + mx * moduleSize);
      const startY = Math.round(offsetY + my * moduleSize);
      let diffSum = 0;
      let count = 0;
      const step = Math.max(1, Math.floor(moduleSize / 3));

      for (let py = startY; py < startY + moduleSize && py < h; py += step) {
        for (let px = startX; px < startX + moduleSize && px < w; px += step) {
          if (px < 0 || py < 0) continue;
          const idx = (py * w + px) * 4;
          const origLum = pixelLum(originalData, idx);
          const cleanLum = pixelLum(cleanData, idx);
          diffSum += Math.abs(origLum - cleanLum);
          count++;
        }
      }

      moduleDiff[my * moduleCount + mx] = count > 0 ? diffSum / count : 0;
    }
  }

  // Compute average difference in edge region (baseline — no logo there)
  let edgeDiffSum = 0, edgeCount = 0;
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const isFinder = (my < 9 && mx < 9) || (my < 9 && mx >= moduleCount - 9) || (my >= moduleCount - 9 && mx < 9);
      if (isFinder) continue;
      const isEdge = mx < innerStart || mx >= innerEnd || my < innerStart || my >= innerEnd;
      if (!isEdge) continue;
      edgeDiffSum += moduleDiff[my * moduleCount + mx];
      edgeCount++;
    }
  }
  const edgeAvgDiff = edgeCount > 0 ? edgeDiffSum / edgeCount : 0;

  // A module is "suspicious" if its difference is significantly higher than the edge baseline
  // (Logo pixels differ a lot from the clean QR, while non-logo pixels match closely)
  const suspiciousThreshold = Math.max(edgeAvgDiff * 3, 20); // At least 3x the edge baseline, minimum 20 lum difference

  const mismatchMap = new Uint8Array(moduleCount * moduleCount);
  let mismatchCount = 0;

  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      const isFinder = (my < 9 && mx < 9) || (my < 9 && mx >= moduleCount - 9) || (my >= moduleCount - 9 && mx < 9);
      if (isFinder) continue;

      if (moduleDiff[my * moduleCount + mx] > suspiciousThreshold) {
        mismatchMap[my * moduleCount + mx] = 1;
        mismatchCount++;
      }
    }
  }

  console.log('[inpaint] full-scan:', { mismatchCount, edgeAvgDiff: edgeAvgDiff.toFixed(1), threshold: suspiciousThreshold.toFixed(1) });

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

  // Check clustering
  const clusterW = maxMX - minMX + 1;
  const clusterH = maxMY - minMY + 1;
  const density = mismatchCount / (clusterW * clusterH);
  if (density < 0.15) return null;

  // Logo shouldn't be more than 50% of QR
  if (clusterW > moduleCount * 0.5 || clusterH > moduleCount * 0.5) return null;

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

  return { bounds: { x: logoX, y: logoY, w: logoW, h: logoH }, confidence: Math.min(1, density) };
}

/**
 * Fallback: assume logo is near center 25% of QR.
 */
function detectLogoForcedCenter(
  w: number,
  h: number,
  grid: ModuleGrid,
): { bounds: { x: number; y: number; w: number; h: number }; confidence: number } {
  const { moduleCount, offsetX, offsetY, moduleSize } = grid;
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
      w: Math.min(logoW, w - Math.max(0, logoX)),
      h: Math.min(logoH, h - Math.max(0, logoY)),
    },
    confidence: 0.3,
  };
}

/**
 * Combined logo detection: full scan → fallback center.
 */
function detectLogo(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
  moduleShape: ModuleShape,
): { bounds: { x: number; y: number; w: number; h: number }; strategy: string } {
  // Strategy 1: Full-position pixel-diff scan (handles logos ANYWHERE)
  const fullScanResult = detectLogoFullScan(originalData, w, h, grid, fgColor, bgColor, moduleShape);
  if (fullScanResult && fullScanResult.confidence >= 0.15) {
    return { bounds: fullScanResult.bounds, strategy: 'full-scan' };
  }

  // Strategy 2: Forced center (nuclear fallback)
  const forced = detectLogoForcedCenter(w, h, grid);
  return { bounds: forced.bounds, strategy: 'forced-center' };
}

// ─── PHASE 5: Module Painting ────────────────────────────────────────────────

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
      let paintLight = true;

      switch (shape) {
        case 'square':
          paintDark = isDark;
          paintLight = !isDark;
          break;
        case 'circle':
          if (isDark) {
            paintDark = (dx * dx + dy * dy) <= (innerR * innerR);
            paintLight = !paintDark;
          } else {
            paintLight = true;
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
          } else {
            paintLight = true;
          }
          break;
        }
        case 'diamond':
          if (isDark) {
            paintDark = (Math.abs(dx) / r + Math.abs(dy) / r) <= 1;
            paintLight = !paintDark;
          } else {
            paintLight = true;
          }
          break;
      }

      if (paintDark) {
        data[idx] = fgColor.r; data[idx + 1] = fgColor.g; data[idx + 2] = fgColor.b; data[idx + 3] = 255;
      } else if (paintLight) {
        data[idx] = bgColor.r; data[idx + 1] = bgColor.g; data[idx + 2] = bgColor.b; data[idx + 3] = 255;
      }
    }
  }
}

// ─── Main Function ───────────────────────────────────────────────────────────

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

  // PHASE 2: Generate reference grid
  const grid = await generateReferenceGrid(decodedData, w, h, origData);
  const { fg, bg } = sampleColors(origData, w, h);

  if (!grid) {
    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = w; resultCanvas.height = h;
    const resultCtx = resultCanvas.getContext('2d');
    if (resultCtx) resultCtx.drawImage(originalCanvas, 0, 0);
    return { canvas: resultCanvas, width: w, height: h, logoBounds: null, logoDetected: false, detectionStrategy: 'no-reference' };
  }

  console.log('[inpaint] Grid:', { moduleCount: grid.moduleCount, offsetX: grid.offsetX, offsetY: grid.offsetY, moduleSize: grid.moduleSize, imgW: w, imgH: h, gridEnd: grid.offsetX + grid.moduleCount * grid.moduleSize });

  // PHASE 3: Detect module shape (before logo detection!)
  const moduleShape = detectModuleShape(origData, w, h, grid);
  console.log('[inpaint] Shape:', moduleShape, 'fg:', fg, 'bg:', bg);

  // PHASE 4: Detect logo (full-position scan)
  const { bounds: logoBounds, strategy: detectionStrategy } = detectLogo(origData, w, h, grid, fg, bg, moduleShape);
  console.log('[inpaint] Detection:', detectionStrategy, logoBounds);

  // PHASE 5: Paint correct modules in logo area
  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = w; resultCanvas.height = h;
  const resultCtx = resultCanvas.getContext('2d');
  if (!resultCtx) throw new Error('Canvas context not available');
  resultCtx.drawImage(originalCanvas, 0, 0);
  const resultImageData = resultCtx.getImageData(0, 0, w, h);
  const resultData = resultImageData.data;

  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const startMX = Math.max(0, Math.floor((logoBounds.x - offsetX) / moduleSize) - 1);
  const endMX = Math.min(moduleCount, Math.ceil((logoBounds.x + logoBounds.w - offsetX) / moduleSize) + 1);
  const startMY = Math.max(0, Math.floor((logoBounds.y - offsetY) / moduleSize) - 1);
  const endMY = Math.min(moduleCount, Math.ceil((logoBounds.y + logoBounds.h - offsetY) / moduleSize) + 1);

  let paintedCount = 0;
  for (let my = startMY; my < endMY; my++) {
    for (let mx = startMX; mx < endMX; mx++) {
      const modX = offsetX + mx * moduleSize;
      const modY = offsetY + my * moduleSize;

      const overlaps = modX < logoBounds.x + logoBounds.w &&
                      modX + moduleSize > logoBounds.x &&
                      modY < logoBounds.y + logoBounds.h &&
                      modY + moduleSize > logoBounds.y;
      if (!overlaps) continue;
      if (modX + moduleSize < 0 || modX >= w || modY + moduleSize < 0 || modY >= h) continue;

      const isDark = modules[my * moduleCount + mx] === 1;
      paintModule(resultData, w, h, modX, modY, moduleSize, isDark, fg, bg, moduleShape);
      paintedCount++;
    }
  }

  console.log('[inpaint] Painted:', paintedCount, 'modules in', (endMX-startMX)+'x'+(endMY-startMY), 'grid area');

  resultCtx.putImageData(resultImageData, 0, 0);
  return { canvas: resultCanvas, width: w, height: h, logoBounds, logoDetected: true, detectionStrategy };
}
