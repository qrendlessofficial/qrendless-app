/**
 * QREndless — Pixel-Level Logo Inpainting Engine (v2 — Module-Level Detection)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Removes ONLY the logo from a QR code while preserving the original style.
 *
 * v2 FIX: Logo detection now uses MODULE-LEVEL comparison instead of pixel-level.
 *   - Old: Compared every pixel of original vs reference → failed when module
 *     shapes differ (rounded dots vs squares) because the ENTIRE image differs.
 *   - New: Compares at the QR MODULE level — is each module dark or light?
 *     This ignores shape differences and only detects data mismatches (logo).
 *
 * Approach:
 *   1. Decode the QR data
 *   2. Generate a reference QR matrix (dark/light per module)
 *   3. Map the reference QR module grid onto the original image
 *   4. For each module in the center area, check if its dark/light value
 *      matches the reference. Mismatches = logo area.
 *   5. Find the bounding box of mismatched modules = logo region
 *   6. Sample fg/bg colors from original QR (outside logo)
 *   7. Detect module shape from original (square/circle/rounded/diamond)
 *   8. Paint correct modules ONLY in the logo area using original style
 *   9. Return modified image — original minus logo, style preserved
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InpaintResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  logoBounds: { x: number; y: number; w: number; h: number } | null;
  logoDetected: boolean;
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

// ─── Color Sampling ──────────────────────────────────────────────────────────

/**
 * Sample the dominant foreground (dark) and background (light) colors
 * from the original QR code, sampling from edges/corners (finder patterns).
 */
function sampleColors(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { fg: RGB; bg: RGB } {
  const darkSamples: RGB[] = [];
  const lightSamples: RGB[] = [];

  // Sample from corners (finder patterns always have dark/light modules)
  const samplePoints: [number, number][] = [];

  // Top-left finder pattern
  for (let y = 0; y < Math.min(h * 0.15, 50); y += 3) {
    for (let x = 0; x < Math.min(w * 0.15, 50); x += 3) {
      samplePoints.push([x, y]);
    }
  }
  // Top-right finder pattern
  for (let y = 0; y < Math.min(h * 0.15, 50); y += 3) {
    for (let x = w - Math.min(w * 0.15, 50); x < w; x += 3) {
      samplePoints.push([x, y]);
    }
  }
  // Bottom-left finder pattern
  for (let y = h - Math.min(h * 0.15, 50); y < h; y += 3) {
    for (let x = 0; x < Math.min(w * 0.15, 50); x += 3) {
      samplePoints.push([x, y]);
    }
  }

  for (const [sx, sy] of samplePoints) {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const idx = (sy * w + sx) * 4;
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 100) darkSamples.push({ r, g, b });
    else if (lum > 180) lightSamples.push({ r, g, b });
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

// ─── Reference QR + Module Grid ──────────────────────────────────────────────

/**
 * Generate a reference QR code and extract its module grid.
 * Also maps the grid onto the ORIGINAL image by finding the QR finder pattern.
 */
async function generateReferenceGrid(
  data: string,
  origWidth: number,
  origHeight: number,
  origImageData: Uint8ClampedArray,
): Promise<ModuleGrid | null> {
  try {
    const QRCode = await import('qrcode');

    // Generate reference QR at a good size for module extraction
    const refSize = 1024;
    const dataUrl: string = await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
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
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, refSize, refSize);
    const refData = ctx.getImageData(0, 0, refSize, refSize).data;

    // Find module count from reference QR
    // Scan from top-left to find first dark pixel (start of finder pattern)
    let refFirstDark = -1;
    for (let x = 0; x < refSize; x++) {
      const idx = x * 4;
      const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
      if (lum < 128) { refFirstDark = x; break; }
    }
    if (refFirstDark < 0) return null;

    // Count first dark run = module size in reference
    let refModuleSize = 0;
    for (let x = refFirstDark; x < refSize; x++) {
      const idx = x * 4;
      const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
      if (lum < 128) refModuleSize++;
      else break;
    }
    if (refModuleSize < 1) return null;

    const moduleCount = Math.round(refSize / refModuleSize);

    // Extract binary module data from reference
    const modules = new Uint8Array(moduleCount * moduleCount);
    for (let my = 0; my < moduleCount; my++) {
      for (let mx = 0; mx < moduleCount; mx++) {
        const px = refFirstDark + mx * refModuleSize + Math.floor(refModuleSize / 2);
        const py = refFirstDark + my * refModuleSize + Math.floor(refModuleSize / 2);
        if (px >= 0 && px < refSize && py >= 0 && py < refSize) {
          const idx = (py * refSize + px) * 4;
          const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
          modules[my * moduleCount + mx] = lum < 128 ? 1 : 0;
        }
      }
    }

    // ─── Map grid onto ORIGINAL image ──────────────────────────────────────
    // Find the QR position in the original image by scanning for finder pattern

    // Find first dark pixel in original (top-left finder pattern)
    let origFirstDarkX = -1;
    let origFirstDarkY = -1;

    // Scan from top-left corner
    outer:
    for (let y = 0; y < origHeight; y++) {
      for (let x = 0; x < origWidth; x++) {
        const idx = (y * origWidth + x) * 4;
        const lum = 0.299 * origImageData[idx] + 0.587 * origImageData[idx + 1] + 0.114 * origImageData[idx + 2];
        if (lum < 128) {
          origFirstDarkX = x;
          origFirstDarkY = y;
          break outer;
        }
      }
    }

    if (origFirstDarkX < 0 || origFirstDarkY < 0) {
      // Fallback: assume QR starts at 2% margin
      origFirstDarkX = Math.round(origWidth * 0.02);
      origFirstDarkY = Math.round(origHeight * 0.02);
    }

    // Find module size in original by counting the first dark run horizontally
    let origModuleSize = 0;
    for (let x = origFirstDarkX; x < origWidth; x++) {
      const idx = (origFirstDarkY * origWidth + x) * 4;
      const lum = 0.299 * origImageData[idx] + 0.587 * origImageData[idx + 1] + 0.114 * origImageData[idx + 2];
      if (lum < 128) origModuleSize++;
      else break;
    }

    if (origModuleSize < 1) {
      // Fallback: calculate from dimensions
      origModuleSize = Math.max(1, Math.round(Math.min(origWidth, origHeight) / moduleCount));
    }

    return {
      moduleCount,
      offsetX: origFirstDarkX,
      offsetY: origFirstDarkY,
      moduleSize: origModuleSize,
      modules,
    };
  } catch {
    return null;
  }
}

// ─── Module-Level Logo Detection ─────────────────────────────────────────────

/**
 * Detect the logo region using MODULE-LEVEL comparison.
 *
 * Instead of comparing pixels (which fails when module shapes differ),
 * we compare the dark/light VALUE of each module position.
 *
 * For each module in the center area of the original image:
 *   1. Sample the center pixel of that module
 *   2. Determine if it's dark or light
 *   3. Compare with the reference QR's expected value
 *   4. If it doesn't match, mark it as part of the logo
 *
 * Then find the bounding box of all mismatched modules = logo region.
 */
function detectLogoByModuleComparison(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { x: number; y: number; w: number; h: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;

  // Compute the threshold between fg and bg colors
  const fgLum = 0.299 * fgColor.r + 0.587 * fgColor.g + 0.114 * fgColor.b;
  const bgLum = 0.299 * bgColor.r + 0.587 * bgColor.g + 0.114 * bgColor.b;
  const threshold = (fgLum + bgLum) / 2;

  // Check modules in the center 50% area
  const centerStart = Math.floor(moduleCount * 0.25);
  const centerEnd = Math.ceil(moduleCount * 0.75);

  const mismatchMap = new Uint8Array(moduleCount * moduleCount);
  let mismatchCount = 0;

  for (let my = centerStart; my < centerEnd; my++) {
    for (let mx = centerStart; mx < centerEnd; mx++) {
      // Sample center pixel of this module in the original image
      const px = Math.round(offsetX + mx * moduleSize + moduleSize / 2);
      const py = Math.round(offsetY + my * moduleSize + moduleSize / 2);

      if (px < 0 || px >= w || py < 0 || py >= h) continue;

      const idx = (py * w + px) * 4;
      const origLum = 0.299 * originalData[idx] + 0.587 * originalData[idx + 1] + 0.114 * originalData[idx + 2];

      // Is the original pixel dark or light?
      const origIsDark = origLum < threshold ? 1 : 0;

      // What does the reference say it should be?
      const refIsDark = modules[my * moduleCount + mx];

      // If they don't match, this module is likely covered by the logo
      if (origIsDark !== refIsDark) {
        mismatchMap[my * moduleCount + mx] = 1;
        mismatchCount++;
      }
    }
  }

  if (mismatchCount === 0) {
    // No mismatches in center — try a wider search area (center 70%)
    const widerStart = Math.floor(moduleCount * 0.15);
    const widerEnd = Math.ceil(moduleCount * 0.85);

    for (let my = widerStart; my < widerEnd; my++) {
      for (let mx = widerStart; mx < widerEnd; mx++) {
        if (mx >= centerStart && mx < centerEnd && my >= centerStart && my < centerEnd) continue; // Already checked

        const px = Math.round(offsetX + mx * moduleSize + moduleSize / 2);
        const py = Math.round(offsetY + my * moduleSize + moduleSize / 2);
        if (px < 0 || px >= w || py < 0 || py >= h) continue;

        const idx = (py * w + px) * 4;
        const origLum = 0.299 * originalData[idx] + 0.587 * originalData[idx + 1] + 0.114 * originalData[idx + 2];
        const origIsDark = origLum < threshold ? 1 : 0;
        const refIsDark = modules[my * moduleCount + mx];

        if (origIsDark !== refIsDark) {
          mismatchMap[my * moduleCount + mx] = 1;
          mismatchCount++;
        }
      }
    }
  }

  if (mismatchCount === 0) {
    // Still no mismatches — maybe the QR has no logo, or the grid mapping is off.
    // Fall back to center probing: assume logo is in center 25%
    return detectLogoByCenterProbing(originalData, w, h, grid, fgColor, bgColor);
  }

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

  // Add 1-module padding around the detected region
  const padModules = 1;
  const logoStartMX = Math.max(0, minMX - padModules);
  const logoStartMY = Math.max(0, minMY - padModules);
  const logoEndMX = Math.min(moduleCount - 1, maxMX + padModules);
  const logoEndMY = Math.min(moduleCount - 1, maxMY + padModules);

  const logoX = Math.round(offsetX + logoStartMX * moduleSize);
  const logoY = Math.round(offsetY + logoStartMY * moduleSize);
  const logoW = Math.round((logoEndMX - logoStartMX + 1) * moduleSize);
  const logoH = Math.round((logoEndMY - logoStartMY + 1) * moduleSize);

  // Sanity check: logo shouldn't be more than 50% of the QR
  if (logoW > w * 0.5 || logoH > h * 0.5) return null;

  return { x: logoX, y: logoY, w: logoW, h: logoH };
}

/**
 * Fallback: Detect logo by analyzing the center of the image
 * for regions that don't follow the QR module pattern.
 *
 * This looks for a contiguous region in the center where pixels
 * don't alternate between dark and light at the expected module frequency.
 */
function detectLogoByCenterProbing(
  originalData: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  fgColor: RGB,
  bgColor: RGB,
): { x: number; y: number; w: number; h: number } | null {
  const { moduleCount, offsetX, offsetY, moduleSize, modules } = grid;
  const fgLum = 0.299 * fgColor.r + 0.587 * fgColor.g + 0.114 * fgColor.b;
  const bgLum = 0.299 * bgColor.r + 0.587 * bgColor.g + 0.114 * bgColor.b;
  const threshold = (fgLum + bgLum) / 2;

  // Try progressively larger center regions and check if the data matches
  // The logo region is where modules don't match the reference
  const ratios = [0.15, 0.20, 0.25, 0.30, 0.35, 0.40];

  for (const ratio of ratios) {
    const startMX = Math.floor(moduleCount * (0.5 - ratio / 2));
    const endMX = Math.ceil(moduleCount * (0.5 + ratio / 2));
    const startMY = startMX;
    const endMY = endMX;

    let mismatches = 0;
    let total = 0;

    for (let my = startMY; my < endMY; my++) {
      for (let mx = startMX; mx < endMX; mx++) {
        const px = Math.round(offsetX + mx * moduleSize + moduleSize / 2);
        const py = Math.round(offsetY + my * moduleSize + moduleSize / 2);
        if (px < 0 || px >= w || py < 0 || py >= h) continue;

        const idx = (py * w + px) * 4;
        const origLum = 0.299 * originalData[idx] + 0.587 * originalData[idx + 1] + 0.114 * originalData[idx + 2];
        const origIsDark = origLum < threshold ? 1 : 0;
        const refIsDark = modules[my * moduleCount + mx];

        total++;
        if (origIsDark !== refIsDark) mismatches++;
      }
    }

    // If more than 15% of modules in this region mismatch, the logo extends to at least this size
    if (total > 0 && mismatches / total > 0.15) {
      const logoX = Math.round(offsetX + startMX * moduleSize);
      const logoY = Math.round(offsetY + startMY * moduleSize);
      const logoW = Math.round((endMX - startMX) * moduleSize);
      const logoH = Math.round((endMY - startMY) * moduleSize);
      return { x: logoX, y: logoY, w: logoW, h: logoH };
    }
  }

  // Last resort: assume center 25% is logo
  const logoW = Math.round(w * 0.25);
  const logoH = Math.round(h * 0.25);
  return {
    x: Math.round((w - logoW) / 2),
    y: Math.round((h - logoH) / 2),
    w: logoW,
    h: logoH,
  };
}

// ─── Module Shape Detection ──────────────────────────────────────────────────

/**
 * Detect the shape of QR modules from the original image.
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

  for (let my = 0; my < moduleCount && sampleModules.length < 20; my++) {
    for (let mx = 0; mx < moduleCount && sampleModules.length < 20; mx++) {
      if (modules[my * moduleCount + mx] !== 1) continue;
      const cx = offsetX + mx * moduleSize + moduleSize / 2;
      const cy = offsetY + my * moduleSize + moduleSize / 2;
      if (logoBounds && cx >= logoBounds.x && cx <= logoBounds.x + logoBounds.w &&
          cy >= logoBounds.y && cy <= logoBounds.y + logoBounds.h) continue;
      const isFinder = (my < 7 && mx < 7) || (my < 7 && mx >= moduleCount - 7) || (my >= moduleCount - 7 && mx < 7);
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
    const cornerThreshold = ms * 0.2;

    const corners = [
      [startX + cornerThreshold, startY + cornerThreshold],
      [startX + ms - cornerThreshold, startY + cornerThreshold],
      [startX + cornerThreshold, startY + ms - cornerThreshold],
      [startX + ms - cornerThreshold, startY + ms - cornerThreshold],
    ];

    let darkCorners = 0;
    for (const [px, py] of corners) {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        const idx = (iy * w + ix) * 4;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum < 128) darkCorners++;
      }
    }

    const cix = Math.round(startX + ms / 2), ciy = Math.round(startY + ms / 2);
    let centerDark = false;
    if (cix >= 0 && cix < w && ciy >= 0 && ciy < h) {
      const idx = (ciy * w + cix) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      centerDark = lum < 128;
    }
    if (!centerDark) continue;

    if (darkCorners <= 1) circleScore += 2;
    else if (darkCorners <= 2) circleScore += 1;

    const edgeMidX = Math.round(startX + ms / 2);
    const edgeMidY = Math.round(startY);
    if (edgeMidX >= 0 && edgeMidX < w && edgeMidY >= 0 && edgeMidY < h) {
      const idx = (edgeMidY * w + edgeMidX) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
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

// ─── Module Painting ─────────────────────────────────────────────────────────

function paintModule(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  size: number,
  isDark: boolean,
  color: RGB,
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

      switch (shape) {
        case 'square':
          paintDark = isDark;
          break;
        case 'circle':
          if (isDark) paintDark = (dx * dx + dy * dy) <= (innerR * innerR);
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
          }
          break;
        }
        case 'diamond':
          if (isDark) paintDark = (Math.abs(dx) / r + Math.abs(dy) / r) <= 1;
          break;
      }

      if (paintDark) {
        data[idx] = color.r; data[idx + 1] = color.g; data[idx + 2] = color.b; data[idx + 3] = 255;
      } else {
        data[idx] = bgColor.r; data[idx + 1] = bgColor.g; data[idx + 2] = bgColor.b; data[idx + 3] = 255;
      }
    }
  }
}

// ─── Main Inpaint Function ───────────────────────────────────────────────────

/**
 * Remove the logo from a QR code while preserving the original style.
 *
 * Uses MODULE-LEVEL comparison for logo detection (not pixel-level),
 * so it works correctly even when the original QR has non-standard
 * module shapes (rounded dots, circles, diamonds, etc.).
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

  // 1. Generate reference QR module grid (mapped onto original image)
  const grid = await generateReferenceGrid(decodedData, w, h, origData);

  // 2. Sample colors from original
  const { fg, bg } = sampleColors(origData, w, h);

  // 3. Detect logo region (module-level comparison)
  let logoBounds: { x: number; y: number; w: number; h: number } | null = null;

  if (grid) {
    logoBounds = detectLogoByModuleComparison(origData, w, h, grid, fg, bg);
  }

  if (!logoBounds) {
    // No logo detected — return original as-is
    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = w;
    resultCanvas.height = h;
    const resultCtx = resultCanvas.getContext('2d');
    if (resultCtx) resultCtx.drawImage(originalCanvas, 0, 0);
    return { canvas: resultCanvas, width: w, height: h, logoBounds: null, logoDetected: false };
  }

  // 4. Detect module shape from original
  const moduleShape: ModuleShape = grid
    ? detectModuleShape(origData, w, h, grid, logoBounds)
    : 'square';

  // 5. Create output canvas (copy of original)
  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = w;
  resultCanvas.height = h;
  const resultCtx = resultCanvas.getContext('2d');
  if (!resultCtx) throw new Error('Canvas context not available');
  resultCtx.drawImage(originalCanvas, 0, 0);
  const resultImageData = resultCtx.getImageData(0, 0, w, h);
  const resultData = resultImageData.data;

  // 6. Paint correct modules ONLY in the logo area
  if (grid) {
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
        paintModule(resultData, w, h, modX, modY, moduleSize, isDark, fg, bg, moduleShape);
      }
    }
  }

  resultCtx.putImageData(resultImageData, 0, 0);

  return { canvas: resultCanvas, width: w, height: h, logoBounds, logoDetected: true };
}
