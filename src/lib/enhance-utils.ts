/**
 * QREndless — Enhance Utils (Pure Functions) — v8 Pure Upscale
 *
 * Pure pixel-processing helpers for QR code enhancement.
 *
 * v8 UPDATE (v20 engine):
 *   Enhancement = PURE upscaling ONLY. No color changes.
 *   forceContrast is DISABLED by default in v20 (only used in repair mode).
 *   Original colors, logos, and gradients are PRESERVED exactly.
 *
 * v7 UPDATE (v17 engine) preserved:
 *   Main preview now ALWAYS shows original uploaded QR (originalDataUrl).
 *   Enhanced output (previewDataUrl) is only shown in compare mode + download.
 *
 * v4 CRITICAL FIX preserved:
 *   Upscaling uses NEAREST-NEIGHBOR interpolation (imageSmoothingEnabled=false).
 *   QR codes are pixel art — nearest-neighbor preserves the exact pixel grid.
 */

// ─── Contrast Forcing with Custom Colors (v16: Respect user fg/bg settings) ──────

/**
 * Parse a hex color string (#RRGGBB or #RGB) to [R, G, B].
 */
function parseHexColor(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  if (h.length === 3) {
    return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
  }
  return [parseInt(h.substring(0, 2), 16), parseInt(h.substring(2, 4), 16), parseInt(h.substring(4, 6), 16)];
}

/**
 * Force all pixels to either the foreground or background color.
 * Used in ALL enhancement modes (sharpen/upscale/all/repair) to clean
 * anti-aliased edges and JPEG artifacts, producing crisp QR modules.
 *
 * v16: Instead of always forcing to pure B&W, respects the user's chosen
 * foreground and background colors. Dark pixels → foreground, light pixels → background.
 *
 * @param imageData - The image data to modify in-place
 * @param foregroundHex - Foreground color as hex string (e.g. '#000000' or '#FF0000')
 * @param backgroundHex - Background color as hex string (e.g. '#FFFFFF' or '#FFFF00')
 */
export function forceContrast(imageData: ImageData, foregroundHex: string = '#000000', backgroundHex: string = '#FFFFFF'): ImageData {
  const [fgR, fgG, fgB] = parseHexColor(foregroundHex);
  const [bgR, bgG, bgB] = parseHexColor(backgroundHex);
  const data = imageData.data;

  // Pre-compute foreground and background luminance for threshold
  const fgLum = 0.299 * fgR + 0.587 * fgG + 0.114 * fgB;
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  // Threshold: midpoint between fg and bg luminance
  // If fg is darker than bg (normal), threshold is between them
  // If fg is lighter than bg (inverted), threshold still works
  const threshold = (fgLum + bgLum) / 2;

  // Fast path check: if colors are pure B&W, use simpler logic
  const isPureBW = fgR === 0 && fgG === 0 && fgB === 0 && bgR === 255 && bgG === 255 && bgB === 255;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];

    if (isPureBW) {
      // Fast path: pure B&W — skip already-correct pixels
      if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
        continue;
      }
    } else {
      // Skip pixels that already match fg or bg exactly
      if ((r === fgR && g === fgG && b === fgB) || (r === bgR && g === bgG && b === bgB)) {
        continue;
      }
    }

    // Determine if pixel should be foreground or background based on luminance
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // If fg is darker than bg (normal case): dark pixels → fg, light pixels → bg
    // If fg is lighter than bg (inverted): light pixels → fg, dark pixels → bg
    const isForeground = fgLum < bgLum ? lum < threshold : lum >= threshold;

    if (isForeground) {
      data[i] = fgR;
      data[i + 1] = fgG;
      data[i + 2] = fgB;
    } else {
      data[i] = bgR;
      data[i + 1] = bgG;
      data[i + 2] = bgB;
    }
    // alpha stays the same
  }
  return imageData;
}

/**
 * Force all pixels to pure black or white.
 * Legacy wrapper — equivalent to forceContrast('#000000', '#FFFFFF').
 * Kept for backward compatibility.
 */
export function forceBWContrast(imageData: ImageData): ImageData {
  return forceContrast(imageData, '#000000', '#FFFFFF');
}

// ─── Custom Styling Detection ─────────────────────────────────────────────────

/**
 * Detect if an image has significant custom styling (non-B&W pixels).
 * Returns true if >5% of non-white pixels are colored (saturated).
 */
export function hasCustomStyling(imageData: ImageData): boolean {
  const { data } = imageData;
  let totalNonWhite = 0;
  let coloredNonWhite = 0;

  // Sample every 4th pixel for speed
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // Skip white/near-white pixels (background)
    if (lum > 230) continue;

    totalNonWhite++;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : (max - min) / max;

    if (saturation > 0.10) {
      coloredNonWhite++;
    }
  }

  if (totalNonWhite === 0) return false;

  // If >5% of dark pixels are colored, consider it custom-styled
  return (coloredNonWhite / totalNonWhite) > 0.05;
}

// ─── Image Upscaling (Preserving Quality) ─────────────────────────────────────

/**
 * Upscale an image to a target size using NEAREST-NEIGHBOR interpolation.
 *
 * v4 CRITICAL: Uses imageSmoothingEnabled = false (nearest-neighbor).
 * QR codes are pixel art — each module should be a crisp, solid-color block.
 * Smooth interpolation (bilinear/bicubic) creates gray anti-aliased edges
 * that change the QR pattern and make it look different from the original.
 * Nearest-neighbor preserves the exact pixel grid.
 *
 * @param sourceCanvas - Source canvas or OffscreenCanvas
 * @param targetWidth - Target width in pixels
 * @param targetHeight - Target height in pixels
 * @returns New canvas at target size with the upscaled image
 */
export function upscaleImage(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas,
  targetWidth: number,
  targetHeight: number
): { canvas: HTMLCanvasElement | OffscreenCanvas; width: number; height: number } {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  // No upscaling needed if already at target size or larger
  if (srcW >= targetWidth && srcH >= targetHeight) {
    return { canvas: sourceCanvas, width: srcW, height: srcH };
  }

  let newCanvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== 'undefined' && sourceCanvas instanceof OffscreenCanvas) {
    newCanvas = new OffscreenCanvas(targetWidth, targetHeight);
  } else {
    newCanvas = document.createElement('canvas');
    newCanvas.width = targetWidth;
    newCanvas.height = targetHeight;
  }

  const ctx = newCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  if (!ctx) return { canvas: sourceCanvas, width: srcW, height: srcH };

  // v4: NEAREST-NEIGHBOR interpolation — preserves exact pixel grid
  // This is the correct upscaling method for pixel art / QR codes.
  // Each original pixel becomes a solid block of the same color.
  ctx.imageSmoothingEnabled = false;

  // Draw source scaled up to target size
  ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

  return { canvas: newCanvas, width: targetWidth, height: targetHeight };
}

// ─── Quiet Zone Detection & Injection ─────────────────────────────────────────

/**
 * Check whether the image border is mostly white (has a quiet zone).
 * Returns true if a quiet zone is detected.
 */
export function hasQuietZone(imageData: ImageData, threshold = 0.85): boolean {
  const { width, height, data } = imageData;
  const borderWidth = Math.max(1, Math.floor(width * 0.04));
  const borderHeight = Math.max(1, Math.floor(height * 0.04));

  let whiteCount = 0;
  let totalSampled = 0;

  // Sample borders efficiently (sample every other pixel for speed)
  const step = 2;

  // Top border
  for (let y = 0; y < borderHeight; y++) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Bottom border
  for (let y = height - borderHeight; y < height; y++) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Left border
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < borderWidth; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  // Right border
  for (let y = 0; y < height; y += step) {
    for (let x = width - borderWidth; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum > 200) whiteCount++;
      totalSampled++;
    }
  }

  if (totalSampled === 0) return true;
  return (whiteCount / totalSampled) >= threshold;
}

/**
 * Inject a white quiet zone around the image.
 * Creates a new canvas with padding, draws the original image centered,
 * filling the padding with the specified background color.
 *
 * @param sourceCanvas - Source canvas or OffscreenCanvas
 * @param paddingPx - Padding in pixels
 * @param bgColor - Background color for the quiet zone fill (hex string, default white)
 */
export function injectQuietZone(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas,
  paddingPx: number,
  bgColor: string = '#FFFFFF'
): { canvas: HTMLCanvasElement | OffscreenCanvas; width: number; height: number } {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const newW = srcW + paddingPx * 2;
  const newH = srcH + paddingPx * 2;

  let newCanvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== 'undefined' && sourceCanvas instanceof OffscreenCanvas) {
    newCanvas = new OffscreenCanvas(newW, newH);
  } else {
    newCanvas = document.createElement('canvas');
    newCanvas.width = newW;
    newCanvas.height = newH;
  }

  const ctx = newCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  if (!ctx) return { canvas: sourceCanvas, width: srcW, height: srcH };

  // Fill with background color
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, newW, newH);

  // Draw original centered
  ctx.drawImage(sourceCanvas, paddingPx, paddingPx, srcW, srcH);

  return { canvas: newCanvas, width: newW, height: newH };
}

// ─── Color-Preserving Unsharp Sharpen (Barcode Enhancer v22) ───────────────────

/**
 * Sharpen an image with a luminance-only unsharp mask.
 *
 * Color-preserving by design: a single sharpening delta is computed from the
 * luminance channel and then added EQUALLY to R, G and B. Hue and saturation
 * stay untouched — only edge contrast increases. Safe for barcodes that carry
 * logos, gradients, or brand colors.
 *
 * Pipeline: 3-tap separable box blur (horizontal + vertical) builds the
 * low-pass image; delta = original − blurred; out = original + amount × delta.
 *
 * Pure function — operates on the provided ImageData in place and returns it.
 *
 * @param imageData - The image data to sharpen (modified in place)
 * @param amount - Sharpening strength (0 = no-op; 0.6 = default; max 1.5 clamped)
 */
export function sharpenImage(imageData: ImageData, amount: number = 0.6): ImageData {
  const w = imageData.width;
  const h = imageData.height;
  const data = imageData.data;
  if (w < 3 || h < 3 || amount <= 0) return imageData;

  const k = Math.min(1.5, amount);

  // Luminance plane (0-255)
  const lum = new Float32Array(w * h);
  for (let i = 0, j = 0; j < w * h; i += 4, j++) {
    lum[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }

  // Separable 3-tap box blur → low-pass plane
  const tmp = new Float32Array(w * h);
  const blur = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const l = lum[row + Math.max(0, x - 1)];
      const c = lum[row + x];
      const r = lum[row + Math.min(w - 1, x + 1)];
      tmp[row + x] = (l + c + r) / 3;
    }
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const rowUp = Math.max(0, y - 1) * w;
    const rowDown = Math.min(h - 1, y + 1) * w;
    for (let x = 0; x < w; x++) {
      blur[row + x] = (tmp[rowUp + x] + tmp[row + x] + tmp[rowDown + x]) / 3;
    }
  }

  // Unsharp: add the luminance delta equally to R, G, B (chroma preserved)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const j = row + x;
      const delta = (lum[j] - blur[j]) * k;
      if (delta === 0) continue;
      const i = j * 4;
      data[i] = Math.max(0, Math.min(255, data[i] + delta));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + delta));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + delta));
    }
  }
  return imageData;
}
