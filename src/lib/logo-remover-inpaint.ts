/**
 * QREndless — Pixel-Level Logo Inpainting Engine
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Instead of regenerating a completely new QR code (which changes the pattern,
 * colors, and style), this engine removes ONLY the logo from the original image
 * and fills the logo area with the correct QR module data.
 *
 * Approach:
 *   1. Decode the QR data from the original image
 *   2. Generate a "reference" QR matrix (binary 0/1 per module) with the same data
 *   3. Map the reference QR's module grid onto the original image
 *   4. Detect the logo region (center area where pixels differ from expected QR pattern)
 *   5. Sample foreground/background colors from the original QR (outside logo)
 *   6. For each QR module in the logo region, paint the correct module value
 *      using the sampled colors and the original module shape
 *   7. Return the modified image — original minus logo, with correct data filled in
 *
 * This preserves the original QR code's:
 *   - Module shape (rounded dots, circles, diamonds, squares, etc.)
 *   - Colors (foreground, background, gradients)
 *   - Pattern and layout
 *   - Overall visual style
 *
 * Only the logo area gets modified — everything else stays pixel-perfect.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface InpaintResult {
  /** Canvas with the logo-removed image */
  canvas: HTMLCanvasElement;
  /** Width of the output image */
  width: number;
  /** Height of the output image */
  height: number;
  /** Logo region bounds (for UI feedback) */
  logoBounds: { x: number; y: number; w: number; h: number } | null;
  /** Whether a logo was detected and removed */
  logoDetected: boolean;
}

// ─── Color Sampling ──────────────────────────────────────────────────────────

interface RGB { r: number; g: number; b: number; }

/**
 * Sample the dominant foreground (dark) and background (light) colors
 * from the original QR code image, avoiding the center logo area.
 *
 * Samples from the edges and corners where QR finder patterns are guaranteed
 * to exist — these always have pure dark/light modules.
 */
function sampleColors(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { fg: RGB; bg: RGB } {
  const darkSamples: RGB[] = [];
  const lightSamples: RGB[] = [];

  // Sample from edges and corners (finder patterns are always here)
  const samplePoints: [number, number][] = [];

  // Top-left corner (finder pattern)
  for (let y = 0; y < Math.min(h * 0.15, 50); y += 3) {
    for (let x = 0; x < Math.min(w * 0.15, 50); x += 3) {
      samplePoints.push([x, y]);
    }
  }

  // Top-right corner (finder pattern)
  for (let y = 0; y < Math.min(h * 0.15, 50); y += 3) {
    for (let x = w - Math.min(w * 0.15, 50); x < w; x += 3) {
      samplePoints.push([x, y]);
    }
  }

  // Bottom-left corner (finder pattern)
  for (let y = h - Math.min(h * 0.15, 50); y < h; y += 3) {
    for (let x = 0; x < Math.min(w * 0.15, 50); x += 3) {
      samplePoints.push([x, y]);
    }
  }

  // Edge strips (data area)
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 50))) {
    samplePoints.push([x, 0]);
    samplePoints.push([x, Math.min(5, h - 1)]);
    samplePoints.push([x, h - 1]);
    samplePoints.push([x, Math.max(0, h - 6)]);
  }
  for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 50))) {
    samplePoints.push([0, y]);
    samplePoints.push([Math.min(5, w - 1), y]);
    samplePoints.push([w - 1, y]);
    samplePoints.push([Math.max(0, w - 6), y]);
  }

  for (const [sx, sy] of samplePoints) {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const idx = (sy * w + sx) * 4;
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (lum < 100) {
      darkSamples.push({ r, g, b });
    } else if (lum > 180) {
      lightSamples.push({ r, g, b });
    }
  }

  // Compute median colors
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

// ─── Logo Detection ──────────────────────────────────────────────────────────

/**
 * Detect the logo region in the center of the QR code.
 *
 * Strategy: Compare the original image with a reference standard QR code.
 * The largest contiguous region of significant difference in the center
 * area is the logo.
 *
 * Falls back to center-region probing if comparison isn't possible.
 */
function detectLogoRegion(
  originalData: Uint8ClampedArray,
  refData: Uint8ClampedArray | null,
  w: number,
  h: number,
): { x: number; y: number; w: number; h: number } | null {
  // If we have a reference QR, use difference-based detection
  if (refData) {
    return detectLogoByDifference(originalData, refData, w, h);
  }

  // Fallback: assume logo is in center 30% area
  const logoW = Math.round(w * 0.30);
  const logoH = Math.round(h * 0.30);
  return {
    x: Math.round((w - logoW) / 2),
    y: Math.round((h - logoH) / 2),
    w: logoW,
    h: logoH,
  };
}

/**
 * Detect logo by comparing original image with reference QR code.
 * The logo region shows the largest difference from the expected QR pattern.
 */
function detectLogoByDifference(
  originalData: Uint8ClampedArray,
  refData: Uint8ClampedArray,
  w: number,
  h: number,
): { x: number; y: number; w: number; h: number } | null {
  // Create a difference map
  // Only look at center 60% of the image (logo is never at edges)
  const marginX = Math.round(w * 0.20);
  const marginY = Math.round(h * 0.20);
  const searchW = w - 2 * marginX;
  const searchH = h - 2 * marginY;

  // Compute difference per pixel
  const diffMap = new Uint8Array(searchW * searchH);
  let maxDiff = 0;

  for (let dy = 0; dy < searchH; dy++) {
    for (let dx = 0; dx < searchW; dx++) {
      const ox = marginX + dx;
      const oy = marginY + dy;
      const origIdx = (oy * w + ox) * 4;
      const refIdx = (oy * w + ox) * 4;

      const dr = Math.abs(originalData[origIdx] - refData[refIdx]);
      const dg = Math.abs(originalData[origIdx + 1] - refData[refIdx + 1]);
      const db = Math.abs(originalData[origIdx + 2] - refData[refIdx + 2]);
      const diff = (dr + dg + db) / 3;

      diffMap[dy * searchW + dx] = Math.min(255, Math.round(diff));
      if (diff > maxDiff) maxDiff = diff;
    }
  }

  if (maxDiff < 30) {
    // No significant difference — no logo detected
    return null;
  }

  // Find connected high-difference region in the center
  // Use a threshold of 40% of max difference
  const threshold = maxDiff * 0.4;

  // Binary mask: 1 = different, 0 = same
  const mask = new Uint8Array(searchW * searchH);
  for (let i = 0; i < diffMap.length; i++) {
    mask[i] = diffMap[i] > threshold ? 1 : 0;
  }

  // Morphological close to connect nearby regions
  // Dilate then erode with 3x3 kernel
  const dilated = new Uint8Array(mask.length);
  for (let y = 1; y < searchH - 1; y++) {
    for (let x = 1; x < searchW - 1; x++) {
      let anySet = false;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          if (mask[(y + ky) * searchW + (x + kx)]) anySet = true;
        }
      }
      dilated[y * searchW + x] = anySet ? 1 : 0;
    }
  }

  // Erode
  const closed = new Uint8Array(mask.length);
  for (let y = 1; y < searchH - 1; y++) {
    for (let x = 1; x < searchW - 1; x++) {
      let allSet = true;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          if (!dilated[(y + ky) * searchW + (x + kx)]) allSet = false;
        }
      }
      closed[y * searchW + x] = allSet ? 1 : 0;
    }
  }

  // Find the bounding box of the largest connected component near center
  // Use flood fill from center
  const centerX = Math.floor(searchW / 2);
  const centerY = Math.floor(searchH / 2);
  const visited = new Uint8Array(searchW * searchH);

  // Flood fill from center
  const queue: [number, number][] = [];
  if (closed[centerY * searchW + centerX]) {
    queue.push([centerX, centerY]);
  } else {
    // Find nearest high-diff pixel to center
    let bestDist = Infinity;
    let bestX = centerX, bestY = centerY;
    for (let y = Math.floor(searchH * 0.2); y < Math.floor(searchH * 0.8); y += 3) {
      for (let x = Math.floor(searchW * 0.2); x < Math.floor(searchW * 0.8); x += 3) {
        if (closed[y * searchW + x]) {
          const dist = (x - centerX) ** 2 + (y - centerY) ** 2;
          if (dist < bestDist) {
            bestDist = dist;
            bestX = x;
            bestY = y;
          }
        }
      }
    }
    if (bestDist < Infinity) {
      queue.push([bestX, bestY]);
    }
  }

  let minX = searchW, maxX = 0, minY = searchH, maxY = 0;
  let pixelCount = 0;

  while (queue.length > 0) {
    const [cx, cy] = queue.pop()!;
    if (cx < 0 || cx >= searchW || cy < 0 || cy >= searchH) continue;
    const idx = cy * searchW + cx;
    if (visited[idx] || !closed[idx]) continue;

    visited[idx] = 1;
    pixelCount++;

    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;

    // Expand to 4-connected neighbors
    queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }

  if (pixelCount < 100) {
    // Too small to be a logo — no logo detected
    return null;
  }

  // Add padding around the detected logo
  const pad = Math.round(Math.min(w, h) * 0.02);
  const logoX = Math.max(0, marginX + minX - pad);
  const logoY = Math.max(0, marginY + minY - pad);
  const logoW = Math.min(w - logoX, maxX - minX + 1 + 2 * pad);
  const logoH = Math.min(h - logoY, maxY - minY + 1 + 2 * pad);

  return { x: logoX, y: logoY, w: logoW, h: logoH };
}

// ─── Reference QR Generation ────────────────────────────────────────────────

/**
 * Generate a reference QR code as pixel data.
 * This is used to determine what each QR module should be (dark/light).
 */
async function generateReferenceQR(
  data: string,
  width: number,
  height: number,
): Promise<Uint8ClampedArray | null> {
  try {
    const QRCode = await import('qrcode');

    // Generate at the same dimensions as the original
    const size = Math.max(width, height);
    const dataUrl: string = await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: size,
      color: { dark: '#000000', light: '#FFFFFF' },
    });

    // Load onto canvas to get pixel data
    const img = document.createElement('img');
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load reference QR'));
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, size, size);

    // If original is not square, crop/resize
    if (width !== size || height !== size) {
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = width;
      cropCanvas.height = height;
      const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
      if (!cropCtx) return null;
      cropCtx.drawImage(canvas, 0, 0, width, height);
      return cropCtx.getImageData(0, 0, width, height).data;
    }

    return ctx.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }
}

// ─── QR Module Grid Mapping ──────────────────────────────────────────────────

interface ModuleGrid {
  /** Number of modules per row */
  moduleCount: number;
  /** Pixel position of the first module (top-left, after quiet zone) */
  offsetX: number;
  offsetY: number;
  /** Size of each module in pixels */
  moduleSize: number;
  /** Binary module data: 1 = dark, 0 = light */
  modules: Uint8Array;
}

/**
 * Map the reference QR's module grid onto the original image.
 * This tells us where each QR module is and whether it should be dark or light.
 */
function mapModuleGrid(
  refData: Uint8ClampedArray,
  w: number,
  h: number,
): ModuleGrid | null {
  // Find module size by scanning the top-left finder pattern
  // The finder pattern starts with a 1:1:3:1:1 ratio of dark/light modules

  // First, find where the first dark pixel is (start of quiet zone + finder)
  let firstDarkX = -1;
  const midY = Math.floor(h / 2);
  for (let x = 0; x < w; x++) {
    const idx = (midY * w + x) * 4;
    const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
    if (lum < 128) {
      firstDarkX = x;
      break;
    }
  }

  if (firstDarkX < 0) return null;

  // Count consecutive dark pixels (first module of finder pattern)
  let darkRun = 0;
  for (let x = firstDarkX; x < w; x++) {
    const idx = (midY * w + x) * 4;
    const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
    if (lum < 128) darkRun++;
    else break;
  }

  if (darkRun < 2) return null;

  // Module size ≈ darkRun / 7 (finder pattern outer border is 7 modules wide)
  // But we're looking at a horizontal scan line, so darkRun is the first dark module
  const moduleSize = darkRun;

  // Scan from edges to find the grid offset
  // Top-left corner: first dark pixel
  let offsetX = -1, offsetY = -1;
  for (let y = 0; y < h && offsetY < 0; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
      if (lum < 128) {
        offsetX = x;
        offsetY = y;
        break;
      }
    }
  }

  if (offsetX < 0 || offsetY < 0) return null;

  // Calculate module count
  const moduleCount = Math.round(Math.max(w, h) / moduleSize);

  // Extract binary module data from reference QR
  const modules = new Uint8Array(moduleCount * moduleCount);
  for (let my = 0; my < moduleCount; my++) {
    for (let mx = 0; mx < moduleCount; mx++) {
      // Sample center of module
      const px = offsetX + mx * moduleSize + Math.floor(moduleSize / 2);
      const py = offsetY + my * moduleSize + Math.floor(moduleSize / 2);

      if (px >= 0 && px < w && py >= 0 && py < h) {
        const idx = (py * w + px) * 4;
        const lum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];
        modules[my * moduleCount + mx] = lum < 128 ? 1 : 0;
      }
    }
  }

  return { moduleCount, offsetX, offsetY, moduleSize, modules };
}

// ─── Module Shape Detection ──────────────────────────────────────────────────

type ModuleShape = 'square' | 'circle' | 'rounded' | 'diamond';

/**
 * Detect the shape of QR modules from the original image.
 * Samples several dark modules and checks their shape.
 */
function detectModuleShape(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  grid: ModuleGrid,
  logoBounds: { x: number; y: number; w: number; h: number } | null,
): ModuleShape {
  // Sample a few dark modules outside the logo area
  const sampleModules: [number, number][] = [];

  for (let my = 0; my < grid.moduleCount && sampleModules.length < 20; my++) {
    for (let mx = 0; mx < grid.moduleCount && sampleModules.length < 20; mx++) {
      if (grid.modules[my * grid.moduleCount + mx] !== 1) continue; // Only dark modules

      // Check if this module is outside the logo area
      const cx = grid.offsetX + mx * grid.moduleSize + grid.moduleSize / 2;
      const cy = grid.offsetY + my * grid.moduleSize + grid.moduleSize / 2;

      if (logoBounds) {
        if (cx >= logoBounds.x && cx <= logoBounds.x + logoBounds.w &&
            cy >= logoBounds.y && cy <= logoBounds.y + logoBounds.h) {
          continue; // Skip modules in logo area
        }
      }

      // Skip finder pattern area (always squares)
      const isFinder = (my < 7 && mx < 7) ||
                        (my < 7 && mx >= grid.moduleCount - 7) ||
                        (my >= grid.moduleCount - 7 && mx < 7);
      if (isFinder) continue;

      sampleModules.push([mx, my]);
    }
  }

  if (sampleModules.length < 3) return 'square'; // Default

  // Analyze shape: check how "round" the module boundary is
  // For a square: corners are filled
  // For a circle: corners are empty
  // For a rounded: corners are slightly empty
  // For a diamond: only center is filled

  let circleScore = 0;
  let diamondScore = 0;
  let totalSamples = 0;

  for (const [mx, my] of sampleModules) {
    const startX = grid.offsetX + mx * grid.moduleSize;
    const startY = grid.offsetY + my * grid.moduleSize;
    const ms = grid.moduleSize;

    // Check corner pixels (should be empty for circles, filled for squares)
    const cornerThreshold = ms * 0.2;
    const corners = [
      [startX + cornerThreshold, startY + cornerThreshold], // Top-left
      [startX + ms - cornerThreshold, startY + cornerThreshold], // Top-right
      [startX + cornerThreshold, startY + ms - cornerThreshold], // Bottom-left
      [startX + ms - cornerThreshold, startY + ms - cornerThreshold], // Bottom-right
    ];

    // Check center
    const center = [startX + ms / 2, startY + ms / 2];

    let darkCorners = 0;
    for (const [px, py] of corners) {
      const ix = Math.round(px), iy = Math.round(py);
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        const idx = (iy * w + ix) * 4;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum < 128) darkCorners++;
      }
    }

    const cix = Math.round(center[0]), ciy = Math.round(center[1]);
    let centerDark = false;
    if (cix >= 0 && cix < w && ciy >= 0 && ciy < h) {
      const idx = (ciy * w + cix) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      centerDark = lum < 128;
    }

    if (!centerDark) continue; // Skip if center isn't dark (not a valid module)

    // Circle: 0-1 dark corners out of 4
    // Rounded: 1-2 dark corners
    // Square: 3-4 dark corners
    // Diamond: center is dark but edges are light

    if (darkCorners <= 1) circleScore += 2;
    else if (darkCorners <= 2) circleScore += 1;

    // Check edge midpoint (empty for diamond)
    const edgeMidX = Math.round(startX + ms / 2);
    const edgeMidY = Math.round(startY);
    if (edgeMidX >= 0 && edgeMidX < w && edgeMidY >= 0 && edgeMidY < h) {
      const idx = (edgeMidY * w + edgeMidX) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum >= 128) diamondScore++; // Edge is light = diamond-like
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

/**
 * Paint a single QR module at the given position with the detected shape.
 */
function paintModule(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number, // Top-left X of module
  y: number, // Top-left Y of module
  size: number, // Module size in pixels
  isDark: boolean,
  color: RGB,
  bgColor: RGB,
  shape: ModuleShape,
): void {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2 - 0.5; // Slight inset for anti-aliasing
  const innerR = r * 0.85; // For rounded/circle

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
          if (isDark) {
            paintDark = (dx * dx + dy * dy) <= (innerR * innerR);
          } else {
            paintDark = false;
          }
          break;

        case 'rounded': {
          const cornerR = size * 0.3;
          if (isDark) {
            // Check if inside rounded rectangle
            const ax = Math.abs(dx);
            const ay = Math.abs(dy);
            const halfSize = r - 0.5;
            if (ax <= halfSize - cornerR || ay <= halfSize - cornerR) {
              paintDark = true;
            } else {
              const cornerDx = ax - (halfSize - cornerR);
              const cornerDy = ay - (halfSize - cornerR);
              paintDark = (cornerDx * cornerDx + cornerDy * cornerDy) <= (cornerR * cornerR);
            }
          }
          break;
        }

        case 'diamond':
          if (isDark) {
            paintDark = (Math.abs(dx) / r + Math.abs(dy) / r) <= 1;
          }
          break;
      }

      if (paintDark) {
        data[idx] = color.r;
        data[idx + 1] = color.g;
        data[idx + 2] = color.b;
        data[idx + 3] = 255;
      } else {
        data[idx] = bgColor.r;
        data[idx + 1] = bgColor.g;
        data[idx + 2] = bgColor.b;
        data[idx + 3] = 255;
      }
    }
  }
}

// ─── Main Inpaint Function ───────────────────────────────────────────────────

/**
 * Remove the logo from a QR code image while preserving the original style.
 *
 * Instead of regenerating the entire QR code, this function:
 *   1. Decodes the QR data
 *   2. Generates a reference QR matrix
 *   3. Detects the logo region
 *   4. Paints correct modules only in the logo area
 *   5. Returns the modified image
 *
 * @param originalCanvas - Canvas with the original QR code image
 * @param decodedData - The decoded QR data string
 * @returns InpaintResult with the modified canvas
 */
export async function inpaintLogo(
  originalCanvas: HTMLCanvasElement,
  decodedData: string,
): Promise<InpaintResult> {
  const w = originalCanvas.width;
  const h = originalCanvas.height;

  // Get original pixel data
  const origCtx = originalCanvas.getContext('2d', { willReadFrequently: true });
  if (!origCtx) throw new Error('Canvas context not available');
  const origImageData = origCtx.getImageData(0, 0, w, h);
  const origData = origImageData.data;

  // 1. Generate reference QR code
  const refData = await generateReferenceQR(decodedData, w, h);

  // 2. Sample colors from original
  const { fg, bg } = sampleColors(origData, w, h);

  // 3. Detect logo region
  const logoBounds = detectLogoRegion(origData, refData, w, h);

  if (!logoBounds) {
    // No logo detected — return original image as-is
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
    };
  }

  // 4. Map QR module grid from reference
  const grid = refData ? mapModuleGrid(refData, w, h) : null;

  // 5. Detect module shape from original
  const moduleShape: ModuleShape = grid
    ? detectModuleShape(origData, w, h, grid, logoBounds)
    : 'square';

  // 6. Create output canvas (copy of original)
  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = w;
  resultCanvas.height = h;
  const resultCtx = resultCanvas.getContext('2d');
  if (!resultCtx) throw new Error('Canvas context not available');
  resultCtx.drawImage(originalCanvas, 0, 0);

  const resultImageData = resultCtx.getImageData(0, 0, w, h);
  const resultData = resultImageData.data;

  // 7. Paint correct modules in the logo area only
  if (grid) {
    // Calculate which modules are within the logo bounds
    const startMX = Math.max(0, Math.floor((logoBounds.x - grid.offsetX) / grid.moduleSize) - 1);
    const endMX = Math.min(grid.moduleCount, Math.ceil((logoBounds.x + logoBounds.w - grid.offsetX) / grid.moduleSize) + 1);
    const startMY = Math.max(0, Math.floor((logoBounds.y - grid.offsetY) / grid.moduleSize) - 1);
    const endMY = Math.min(grid.moduleCount, Math.ceil((logoBounds.y + logoBounds.h - grid.offsetY) / grid.moduleSize) + 1);

    for (let my = startMY; my < endMY; my++) {
      for (let mx = startMX; mx < endMX; mx++) {
        const modX = grid.offsetX + mx * grid.moduleSize;
        const modY = grid.offsetY + my * grid.moduleSize;

        // Check if this module overlaps with the logo area
        const overlaps = modX < logoBounds.x + logoBounds.w &&
                        modX + grid.moduleSize > logoBounds.x &&
                        modY < logoBounds.y + logoBounds.h &&
                        modY + grid.moduleSize > logoBounds.y;

        if (!overlaps) continue;

        // Paint this module with the correct value from reference
        const isDark = grid.modules[my * grid.moduleCount + mx] === 1;
        paintModule(
          resultData, w, h,
          modX, modY,
          grid.moduleSize,
          isDark,
          fg, bg,
          moduleShape,
        );
      }
    }
  } else {
    // No grid mapping — use reference QR pixels directly in logo area
    if (refData) {
      for (let ly = logoBounds.y; ly < logoBounds.y + logoBounds.h; ly++) {
        for (let lx = logoBounds.x; lx < logoBounds.x + logoBounds.w; lx++) {
          if (lx < 0 || lx >= w || ly < 0 || ly >= h) continue;
          const idx = (ly * w + lx) * 4;
          const refLum = 0.299 * refData[idx] + 0.587 * refData[idx + 1] + 0.114 * refData[idx + 2];

          if (refLum < 128) {
            // Dark module
            resultData[idx] = fg.r;
            resultData[idx + 1] = fg.g;
            resultData[idx + 2] = fg.b;
            resultData[idx + 3] = 255;
          } else {
            // Light module
            resultData[idx] = bg.r;
            resultData[idx + 1] = bg.g;
            resultData[idx + 2] = bg.b;
            resultData[idx + 3] = 255;
          }
        }
      }
    }
  }

  // Write modified data back to canvas
  resultCtx.putImageData(resultImageData, 0, 0);

  return {
    canvas: resultCanvas,
    width: w,
    height: h,
    logoBounds,
    logoDetected: true,
  };
}
