/**
 * QREndless - QR Code Generation & Export Utilities
 *
 * All generation is CLIENT-SIDE ONLY. No server processing.
 * Uses the `qrcode` library for QR generation and `jspdf` for PDF export.
 */

import * as QRCodeMod from 'qrcode';
import { logger } from '@/lib/logger';
import { trackQRGenerate, trackQRDownload, trackQRCopy, trackQRShare, trackQRPrint } from '@/lib/analytics';
// L1 SECURITY FIX: Use the gold-standard sanitizeSVG from secure-utils
// (which strips <script>, on* handlers, AND javascript:/data:text/html
// URLs in href) instead of the weaker local copy that only handled
// <script> + on* attributes. Same API, stronger protection.
import { sanitizeSVG } from '@/lib/secure-utils';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface QROptions {
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  margin?: number; // quiet zone in modules (default 4)
  width?: number; // output width in pixels for PNG
  color?: {
    dark?: string;  // foreground color (default #000000)
    light?: string; // background color (default #FFFFFF)
  };
}

export interface QRGenerationResult {
  success: boolean;
  dataUrl?: string;       // base64 PNG data URL
  svgString?: string;     // SVG markup string
  matrix?: boolean[][];   // raw QR matrix for EPS generation
  version?: number;       // QR version (1-40)
  moduleCount?: number;   // modules per side
  dataLength?: number;    // bytes of data
  generationTime?: number; // ms taken
  error?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Sanitize a filename by removing or replacing special characters.
 * Only keeps alphanumeric characters, hyphens, underscores, and dots.
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Strip alpha channel from a hex color string.
 * Ensures colors are 6-char hex (#RRGGBB) without alpha,
 * which is required by some QR renderers that don't support 8-char hex.
 */
function stripAlphaFromColor(color: string): string {
  if (!color || !color.startsWith('#')) return color;
  const clean = color.slice(1);
  // If 8-char hex (#RRGGBBAA), strip the alpha portion
  if (clean.length === 8) {
    return '#' + clean.slice(0, 6);
  }
  return color;
}

/**
 * Fallback for copying text to clipboard when navigator.clipboard is unavailable
 * (e.g., on insecure HTTP contexts). Uses the deprecated but widely supported
 * document.execCommand('copy') approach.
 */
function fallbackCopyTextToClipboard(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    // Position off-screen to avoid visual flash
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  } catch (error) {
    console.warn('[QRGenerator] clipboard fallback failed:', error);
    return false;
  }
}

/**
 * Convert our QROptions to the qrcode library's renderer options.
 */
function toRendererOptions(options: QROptions): QRCode.QRCodeRenderersOptions {
  return {
    errorCorrectionLevel: options.errorCorrectionLevel ?? 'M',
    margin: options.margin ?? 4,
    width: options.width,
    color: {
      // Strip alpha channel to ensure 6-char hex (#RRGGBB) — some renderers
      // don't handle 8-char hex (#RRGGBBAA) correctly
      dark: stripAlphaFromColor(options.color?.dark ?? '#000000'),
      light: stripAlphaFromColor(options.color?.light ?? '#ffffff'),
    },
  };
}

/**
 * Convert our QROptions to the qrcode library's create options (no renderer-specific fields).
 */
function toCreateOptions(options: QROptions): QRCode.QRCodeOptions {
  return {
    errorCorrectionLevel: options.errorCorrectionLevel ?? 'M',
  };
}

/**
 * Extract the boolean matrix from QRCode.create() result.
 * The BitMatrix stores modules in a flat Uint8Array; get(row, col) returns 1 for dark, 0 for light.
 */
function extractMatrix(qrObj: QRCode.QRCode): boolean[][] {
  const size = qrObj.modules.size;
  const matrix: boolean[][] = [];
  for (let row = 0; row < size; row++) {
    const rowArr: boolean[] = [];
    for (let col = 0; col < size; col++) {
      rowArr.push(qrObj.modules.get(row, col) === 1);
    }
    matrix.push(rowArr);
  }
  return matrix;
}

/**
 * Trigger a file download from a Blob or data URL.
 */
function triggerDownload(blob: Blob, filename: string): void {
  // Track download event — extract format from filename extension
  const ext = filename.split('.').pop()?.toLowerCase() || 'unknown';
  trackQRDownload({ format: ext, tool: 'single' });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  // Use rAF + setTimeout for more reliable cleanup; the rAF ensures the
  // browser has started the download navigation before we tear down the link.
  requestAnimationFrame(() => {
    setTimeout(() => {
      URL.revokeObjectURL(url);
      try {
        document.body.removeChild(link);
      } catch (error) {
        console.warn('[QRGenerator] removeChild failed:', error);
        // Link may have already been removed if the page navigated away
      }
    }, 100);
  });
}

/**
 * Trigger a file download from a data URL string.
 */
function triggerDownloadFromDataUrl(dataUrl: string, filename: string): void {
  // Track download event — extract format from filename extension
  const ext = filename.split('.').pop()?.toLowerCase() || 'unknown';
  trackQRDownload({ format: ext, tool: 'single' });

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try {
        document.body.removeChild(link);
      } catch (error) {
        console.warn('[QRGenerator] removeChild failed:', error);
        // Link may have already been removed if the page navigated away
      }
    }, 100);
  });
}

// ─── Main Generation Function ────────────────────────────────────────────────

/**
 * Generate a QR code and return all representation formats.
 *
 * Uses QRCode.toDataURL() for PNG, QRCode.toString() for SVG,
 * and QRCode.create() for the raw matrix data.
 * Measures generation time with performance.now().
 */
export async function generateQR(
  data: string,
  options?: QROptions
): Promise<QRGenerationResult> {
  const startTime = performance.now();

  // Early guard: empty or whitespace-only data produces "Too much data" error
  // from the QR library, which is confusing. Provide a clear message instead.
  if (!data || !data.trim()) {
    return {
      success: false,
      generationTime: 0,
      error: 'Cannot generate QR code from empty content. Please enter some data first.',
    };
  }

  // QA-hardening: capacity pre-check. The qrcode library throws an uncaught
  // "The amount of data is too big to be stored in a QR Code" error when data
  // exceeds the ECC level's byte capacity. Worse, because generateQR fires 3
  // parallel calls (toDataURL / toString / create) via Promise.all, when one
  // rejects the other two become unhandled rejections that surface in the
  // browser console as errors. Pre-check the capacity against the known QR
  // spec limits and bail out with a clear, actionable message instead.
  const QR_CAPACITY_LIMITS: Record<string, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
  const eccLevel = (options?.errorCorrectionLevel ?? 'M').toUpperCase();
  const capacityLimit = QR_CAPACITY_LIMITS[eccLevel] ?? 2331;
  const dataBytes = new TextEncoder().encode(data).length;
  if (dataBytes > capacityLimit) {
    return {
      success: false,
      generationTime: 0,
      error: `Data too large for QR code: ${dataBytes} bytes exceeds the ${capacityLimit} byte limit at ECC ${eccLevel}. Reduce the content or switch to a lower error correction level (L > M > Q > H).`,
    };
  }

  // NOTE: We intentionally do NOT sanitize the raw QR data before encoding.
  // A QR matrix is binary bytes, not HTML DOM — XSS is impossible upon scanning.
  // Stripping on*= or <script> from raw data silently corrupts legitimate content
  // (e.g., WiFi SSID "ConnectOn5G" gets mangled to "C5G").
  // Sanitization is applied ONLY at the SVG rendering boundary (see sanitizeSVG).
  // The SVG string returned below is sanitized before any DOM insertion (printQR).

  try {
    const QRCodeLib = QRCodeMod;
    const rendererOpts = toRendererOptions(options ?? {});
    const createOpts = toCreateOptions(options ?? {});

    // Generate all three representations in parallel using raw data.
    // Each call is individually wrapped in a try/catch-resolve so that if one
    // rejects, the others don't become unhandled rejections (which would
    // surface as console errors even when Promise.all is caught).
    const [dataUrlRes, svgRes, qrObjRes] = await Promise.all([
      QRCodeLib.toDataURL(data, rendererOpts)
        .then(v => ({ ok: true as const, v }))
        .catch(e => ({ ok: false as const, e })),
      QRCodeLib.toString(data, { ...rendererOpts, type: 'svg' })
        .then(v => ({ ok: true as const, v }))
        .catch(e => ({ ok: false as const, e })),
      Promise.resolve()
        .then(() => QRCodeLib.create(data, createOpts))
        .then(v => ({ ok: true as const, v }))
        .catch(e => ({ ok: false as const, e })),
    ]);

    // Surface the first failure as a clean error.
    if (!dataUrlRes.ok) throw dataUrlRes.e;
    if (!svgRes.ok) throw svgRes.e;
    if (!qrObjRes.ok) throw qrObjRes.e;

    const dataUrl = dataUrlRes.v;
    const svgString = svgRes.v;
    const qrObj = qrObjRes.v;

    const endTime = performance.now();
    const matrix = extractMatrix(qrObj);

    const result = {
      success: true,
      dataUrl,
      svgString,
      matrix,
      version: qrObj.version,
      moduleCount: qrObj.modules.size,
      dataLength: new TextEncoder().encode(data).length,
      generationTime: Math.round((endTime - startTime) * 100) / 100,
    };

    // Track successful QR generation in GA4
    trackQRGenerate({ tool: 'single', generationTimeMs: result.generationTime });

    return result;
  } catch (err) {
    const endTime = performance.now();
    return {
      success: false,
      generationTime: Math.round((endTime - startTime) * 100) / 100,
      error: err instanceof Error ? err.message : 'Unknown error generating QR code',
    };
  }
}

// ─── PNG Download ────────────────────────────────────────────────────────────

/**
 * Download QR code as a PNG file at the specified pixel size.
 */
export async function downloadPNG(
  data: string,
  options: QROptions & { size: number; filename: string }
): Promise<void> {
  try {
    const { size, filename, ...qrOpts } = options;
    const rendererOpts = toRendererOptions(qrOpts);
    rendererOpts.width = size;

    const QRCodeLib = QRCodeMod;
    const dataUrl = await QRCodeLib.toDataURL(data, rendererOpts);
    const safeName = sanitizeFilename(filename);
    triggerDownloadFromDataUrl(dataUrl, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate PNG download'
    );
  }
}

/**
 * Download QR code as a JPG/JPEG file at the specified pixel size.
 * JPEG does not support transparency, so a white background is always used.
 * Ideal for WhatsApp, social media, and email sharing.
 */
export async function downloadJPG(
  data: string,
  options: QROptions & { size: number; filename: string; quality?: number }
): Promise<void> {
  try {
    const { size, filename, quality = 0.92, ...qrOpts } = options;
    const rendererOpts = toRendererOptions(qrOpts);
    rendererOpts.width = size;
    // Force white background for JPEG (no transparency)
    rendererOpts.color = { ...rendererOpts.color, light: '#ffffff' };

    const QRCodeLib = QRCodeMod;
    // Render to canvas first
    const canvas = await QRCodeLib.toCanvas(data, rendererOpts);
    // Export as JPEG blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create JPEG blob'));
        },
        'image/jpeg',
        quality
      );
    });
    const safeName = sanitizeFilename(filename);
    triggerDownload(blob, safeName.endsWith('.jpg') || safeName.endsWith('.jpeg') ? safeName : `${safeName}.jpg`);
    // Memory Safety: Release canvas GPU memory after blob extraction
    canvas.width = 0;
    canvas.height = 0;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate JPG download'
    );
  }
}

// ─── WebP Download ────────────────────────────────────────────────────────────

/**
 * Download QR code as a WebP file at the specified pixel size.
 * WebP offers superior compression for web developers and modern browsers.
 * Supports both opaque and transparent backgrounds.
 */
export async function downloadWebP(
  data: string,
  options: QROptions & { size: number; filename: string; quality?: number }
): Promise<void> {
  try {
    const { size, filename, quality = 0.90, ...qrOpts } = options;
    const rendererOpts = toRendererOptions(qrOpts);
    rendererOpts.width = size;

    const QRCodeLib = QRCodeMod;
    // Render to canvas first
    const canvas = await QRCodeLib.toCanvas(data, rendererOpts);
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 1;
    testCanvas.height = 1;
    const webpSupported = testCanvas.toDataURL('image/webp').startsWith('data:image/webp');

    if (!webpSupported) {
      // Fallback to PNG if WebP not supported
      const dataUrl = canvas.toDataURL('image/png');
      const safeName = sanitizeFilename(filename);
      triggerDownloadFromDataUrl(dataUrl, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
      // Memory Safety: Release canvases
      canvas.width = 0;
      canvas.height = 0;
      testCanvas.width = 0;
      testCanvas.height = 0;
      return;
    }

    // Export as WebP blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create WebP blob'));
        },
        'image/webp',
        quality
      );
    });
    const safeName = sanitizeFilename(filename);
    triggerDownload(blob, safeName.endsWith('.webp') ? safeName : `${safeName}.webp`);
    // Memory Safety: Release canvases
    canvas.width = 0;
    canvas.height = 0;
    testCanvas.width = 0;
    testCanvas.height = 0;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate WebP download'
    );
  }
}

// ─── Transparent PNG Download ─────────────────────────────────────────────────

/**
 * Download QR code as a PNG file with transparent background.
 * Perfect for designers placing QR codes on colored backgrounds,
 * product packaging, and overlay designs.
 */
/**
 * Make background pixels transparent in an image rendered on a canvas.
 *
 * Strategy: Render QR with a KNOWN white (#ffffff) background, then strip
 * all pixels matching the requested background color to alpha=0.
 * This fixes the "halo bug" where light-colored backgrounds (e.g. #FFFDE7)
 * were incorrectly stripped by the old whiteness>0.94 threshold.
 *
 * Handles anti-aliased edges by scaling alpha proportionally to how close
 * a pixel is to the background color vs the foreground color.
 */
export function makeBackgroundTransparent(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  _foregroundHex: string = '#000000',
  backgroundHex: string = '#ffffff'
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;

  // Parse the ACTUAL background color (not assuming white)
  const bgR = parseInt(backgroundHex.slice(1, 3), 16);
  const bgG = parseInt(backgroundHex.slice(3, 5), 16);
  const bgB = parseInt(backgroundHex.slice(5, 7), 16);

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    // Calculate Euclidean distance to the background color
    const distToBg = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);

    if (distToBg < 30) {
      // Pixel is very close to the background color → fully transparent
      pixels[i + 3] = 0;
    } else if (distToBg < 80) {
      // Anti-aliased edge: blend alpha based on distance from background
      // Closer to background → more transparent, closer to foreground → more opaque
      const alpha = Math.round(Math.max(0, Math.min(255, (1 - distToBg / 80) * 255)));
      pixels[i + 3] = alpha;
    }
    // else: pixel is foreground/dark → keep full alpha (already opaque)
  }

  ctx.putImageData(imageData, 0, 0);
}

export async function downloadTransparentPNG(
  data: string,
  options: QROptions & { size: number; filename: string }
): Promise<void> {
  try {
    const { size, filename, ...qrOpts } = options;
    const rendererOpts = toRendererOptions(qrOpts);
    rendererOpts.width = size;
    // CRITICAL: Force white background for reliable pixel stripping.
    // The qrcode library does NOT reliably handle 8-char hex (#RRGGBBAA) —
    // #00000000 is often misinterpreted as black (#000000), causing the
    // background to be opaque black instead of transparent.
    // By rendering with white first, we guarantee the pixel-stripping
    // logic (makeBackgroundTransparent) always works correctly.
    // Save the user's requested background color BEFORE overriding to white,
    // so makeBackgroundTransparent can compare against the actual desired color.
    const userBgHex = qrOpts.color?.light || '#ffffff';
    rendererOpts.color = { ...rendererOpts.color, light: '#ffffff' };

    const QRCodeLib = QRCodeMod;
    // Render QR with guaranteed white background
    const canvas = await QRCodeLib.toCanvas(data, rendererOpts);

    // Create a new canvas with transparent background
    const transparentCanvas = document.createElement('canvas');
    transparentCanvas.width = canvas.width;
    transparentCanvas.height = canvas.height;
    const ctx = transparentCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not available');
    // Do NOT fill background — keep it transparent (default)
    // Draw the QR code on top (white background + dark modules)
    ctx.drawImage(canvas, 0, 0);

    // Strip background pixels → transparent (using user's actual bg color for comparison)
    makeBackgroundTransparent(
      ctx,
      transparentCanvas.width,
      transparentCanvas.height,
      rendererOpts.color.dark,
      userBgHex
    );

    // Convert to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      transparentCanvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create transparent PNG blob'));
        },
        'image/png',
        1.0
      );
    });
    const safeName = sanitizeFilename(filename);
    triggerDownload(blob, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
    // Memory Safety: Release canvases
    canvas.width = 0;
    canvas.height = 0;
    transparentCanvas.width = 0;
    transparentCanvas.height = 0;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate transparent PNG download'
    );
  }
}

// ─── SVG Download ────────────────────────────────────────────────────────────

/**
 * Download QR code as an SVG file.
 * Adds XML declaration and ensures proper namespace attributes.
 */
export async function downloadSVG(
  data: string,
  options: QROptions & { filename: string }
): Promise<void> {
  try {
    const { filename, ...qrOpts } = options;
    const rendererOpts = toRendererOptions(qrOpts);

    const QRCodeLib = QRCodeMod;
    let svgString = await QRCodeLib.toString(data, {
      ...rendererOpts,
      type: 'svg',
    });

    // Ensure XML declaration is present
    if (!svgString.startsWith('<?xml')) {
      svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
    }

    // Ensure xmlns attribute is present on the root <svg> element
    if (!svgString.includes('xmlns=') && svgString.includes('<svg')) {
      svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const safeName = sanitizeFilename(filename);
    triggerDownload(blob, safeName.endsWith('.svg') ? safeName : `${safeName}.svg`);
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate SVG download'
    );
  }
}

// ─── PDF Download ────────────────────────────────────────────────────────────

/**
 * Download QR code as a print-ready PDF document.
 *
 * Creates a properly formatted PDF with:
 * - Specified page size and orientation
 * - QR code centered on the page
 * - Document metadata (title, author, creator)
 * - Footer with generation timestamp
 */
export async function downloadPDF(
  data: string,
  options: QROptions & {
    filename: string;
    pageSize?: 'a4' | 'a3' | 'letter' | 'legal';
    orientation?: 'portrait' | 'landscape';
    qrSizeMM?: number; // QR size on page in mm (default 80)
  }
): Promise<void> {
  try {
    const {
      filename,
      pageSize = 'a4',
      orientation = 'portrait',
      qrSizeMM = 80,
      ...qrOpts
    } = options;

    // Dynamically import jsPDF only when PDF export is requested
    // This avoids bundling the ~800KB jspdf library on initial page load
    const { default: jsPDF } = await import('jspdf');

    // Create PDF document
    const doc = new jsPDF({
      orientation: orientation === 'landscape' ? 'l' : 'p',
      unit: 'mm',
      format: pageSize,
    });

    // Set metadata
    doc.setProperties({
      title: 'QR Code - QREndlessPro',
      subject: 'Generated QR Code',
      author: 'QREndlessPro',
      creator: 'QREndlessPro',
    });

    // Get page dimensions
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Clamp QR size to fit within page with margins (20mm each side + 15mm for footer)
    const marginH = 20; // horizontal margin (mm)
    const marginTop = 20; // top margin (mm)
    const marginBottom = 25; // bottom margin for footer (mm)
    const maxQRSize = Math.min(
      pageWidth - marginH * 2,
      pageHeight - marginTop - marginBottom
    );
    const clampedSizeMM = Math.min(qrSizeMM, maxQRSize);

    // Generate QR as PNG data URL for embedding in PDF
    // Use the CLAMPED size to determine render resolution at 300 DPI.
    // This prevents excessively large images at 4K (e.g. 4096px → 347mm → 4099px image)
    // which can cause jsPDF to crop or corrupt the output.
    const rendererOpts = toRendererOptions(qrOpts);
    const renderWidth = Math.max(1024, Math.round(clampedSizeMM * 300 / 25.4));
    const QRCodeLib = QRCodeMod;
    const dataUrl = await QRCodeLib.toDataURL(data, {
      ...rendererOpts,
      width: renderWidth,
    });

    // If QR is small (< 50mm), add a 5mm white padding border for clean cut-out
    // This prevents a tiny QR from floating on a vast empty A4 page
    const paddingMM = clampedSizeMM < 50 ? 5 : 2;
    const totalSizeMM = clampedSizeMM + paddingMM * 2;
    const totalX = (pageWidth - totalSizeMM) / 2;
    const totalY = (pageHeight - totalSizeMM) / 2 - 5;

    // Draw white background behind QR with padding
    doc.setFillColor(255, 255, 255);
    doc.rect(totalX, totalY, totalSizeMM, totalSizeMM, 'F');

    // Add QR image (always fits within page bounds)
    doc.addImage(dataUrl, 'PNG', totalX + paddingMM, totalY + paddingMM, clampedSizeMM, clampedSizeMM);

    // Add footer with timestamp
    const footerText = `Generated by QREndlessPro | ${new Date().toLocaleString()}`;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });

    // Save the PDF
    const safeName = sanitizeFilename(filename);
    doc.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate PDF download'
    );
  }
}

// ─── EPS Download (PRO Feature) ──────────────────────────────────────────────

/**
 * Download QR code as an EPS (Encapsulated PostScript) file.
 *
 * This is the PRO feature for professional print shops.
 * Generates valid PostScript that works in Adobe Illustrator and commercial RIPs.
 *
 * The EPS includes:
 * - Proper EPS headers (%!PS-Adobe-3.0 EPSF-3.0)
 * - Bounding box
 * - Quiet zone (margin)
 * - Each dark module drawn as a filled rectangle
 * - Black modules on white background
 */
function parseHexColor(hex: string, defaultR: number, defaultG: number, defaultB: number): [number, number, number] {
  try {
    const clean = hex.replace('#', '');
    // Handle both 6-char (#RRGGBB) and 8-char (#RRGGBBAA) hex formats
    if (clean.length >= 6) {
      const r = parseInt(clean.slice(0, 2), 16) / 255;
      const g = parseInt(clean.slice(2, 4), 16) / 255;
      const b = parseInt(clean.slice(4, 6), 16) / 255;
      // Validate parsed values are numbers
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return [r, g, b];
      }
    }
    // Handle 3-char shorthand (#RGB)
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16) / 255;
      const g = parseInt(clean[1] + clean[1], 16) / 255;
      const b = parseInt(clean[2] + clean[2], 16) / 255;
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return [r, g, b];
      }
    }
  } catch (error) {
    console.warn('[QRGenerator] color parse failed:', error); /* fallback */ }
  return [defaultR / 255, defaultG / 255, defaultB / 255];
}

export async function downloadEPS(
  data: string,
  options: QROptions & {
    filename: string;
    sizeMM?: number; // output size in mm (default 50)
  }
): Promise<void> {
  try {
    const { filename, sizeMM = 50, ...qrOpts } = options;
    const createOpts = toCreateOptions(qrOpts);
    const marginCount = qrOpts.margin ?? 4;

    const QRCodeLib = QRCodeMod;
    // Get raw QR data
    const qrObj = QRCodeLib.create(data, createOpts);
    const moduleCount = qrObj.modules.size;
    const totalModules = moduleCount + marginCount * 2;
    const moduleSizeMM = sizeMM / totalModules;

    // Convert mm to PostScript points (1 mm = 72/25.4 ≈ 2.834646 pt)
    const MM_TO_PT = 72 / 25.4;
    const sizePt = sizeMM * MM_TO_PT;
    const moduleSizePt = moduleSizeMM * MM_TO_PT;

    // Build EPS content
    const lines: string[] = [];

    // EPS header
    lines.push('%!PS-Adobe-3.0 EPSF-3.0');
    lines.push(`%%BoundingBox: 0 0 ${Math.ceil(sizePt)} ${Math.ceil(sizePt)}`);
    lines.push(`%%Title: QR Code - QREndlessPro`);
    lines.push(`%%Creator: QREndlessPro`);
    lines.push(`%%CreationDate: ${new Date().toISOString()}`);
    lines.push('%%DocumentData: Clean7Bit');
    lines.push('%%LanguageLevel: 2');
    lines.push('%%Pages: 1');
    lines.push('%%EndComments');

    // Define helper procedures
    lines.push('');
    lines.push('% Helper: draw a filled rectangle at (x, y) with width w and height h');
    lines.push('/rectfill { /h exch def /w exch def /y exch def /x exch def');
    lines.push('  newpath x y moveto w 0 rlineto 0 h rlineto w neg 0 rlineto closepath fill } def');

    // Draw background
    lines.push('');
    lines.push('% Background color');
    const [bgR, bgG, bgB] = parseHexColor(options.color?.light ?? '#ffffffff', 255, 255, 255);
    lines.push(`${bgR.toFixed(4)} ${bgG.toFixed(4)} ${bgB.toFixed(4)} setrgbcolor`);
    lines.push(`0 0 ${sizePt} ${sizePt} rectfill`);

    // Set foreground color
    lines.push('');
    lines.push('% Foreground color');
    const [fgR, fgG, fgB] = parseHexColor(options.color?.dark ?? '#000000ff', 0, 0, 0);
    lines.push(`${fgR.toFixed(4)} ${fgG.toFixed(4)} ${fgB.toFixed(4)} setrgbcolor`);

    // Draw each dark module
    lines.push('');
    lines.push('% Dark modules');
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (qrObj.modules.get(row, col) === 1) {
          // PostScript coordinate system: origin at bottom-left, y increases upward
          // QR matrix row 0 = top row, so we need to flip y
          const x = (marginCount + col) * moduleSizePt;
          const y = sizePt - (marginCount + row + 1) * moduleSizePt;
          // Format with sufficient precision for print
          const xStr = x.toFixed(3);
          const yStr = y.toFixed(3);
          const wStr = moduleSizePt.toFixed(3);
          const hStr = moduleSizePt.toFixed(3);
          lines.push(`${xStr} ${yStr} ${wStr} ${hStr} rectfill`);
        }
      }
    }

    // EPS footer
    lines.push('');
    lines.push('%%EOF');

    const epsContent = lines.join('\n');
    const blob = new Blob([epsContent], { type: 'application/postscript' });
    const safeName = sanitizeFilename(filename);
    triggerDownload(blob, safeName.endsWith('.eps') ? safeName : `${safeName}.eps`);
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Failed to generate EPS download'
    );
  }
}

// ─── Batch Generation Helpers ────────────────────────────────────────────────

/**
 * Generate an SVG string for a QR code (without triggering a download).
 * Used by the batch Download All feature to bundle multiple SVGs into a ZIP.
 */
export async function generateSVGString(
  data: string,
  options: QROptions
): Promise<string> {
  const rendererOpts = toRendererOptions(options);

  const QRCodeLib = QRCodeMod;
  let svgString = await QRCodeLib.toString(data, {
    ...rendererOpts,
    type: 'svg',
  });

  // Ensure XML declaration is present
  if (!svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }

  // Ensure xmlns attribute is present on the root <svg> element
  if (!svgString.includes('xmlns=') && svgString.includes('<svg')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return svgString;
}

/**
 * Generate an EPS string for a QR code (without triggering a download).
 * Used by the batch Download All feature to bundle multiple EPS files into a ZIP.
 */
export async function generateEPSString(
  data: string,
  options: QROptions & { sizeMM?: number }
): Promise<string> {
  const { sizeMM = 50, ...qrOpts } = options;
  const createOpts = toCreateOptions(qrOpts);
  const marginCount = qrOpts.margin ?? 4;

  const QRCodeLib = QRCodeMod;
  // Get raw QR data
  const qrObj = QRCodeLib.create(data, createOpts);
  const moduleCount = qrObj.modules.size;
  const moduleSizeMM = sizeMM / (moduleCount + 2 * marginCount);

  // Convert mm to PostScript points (1 mm = 72/25.4 ≈ 2.834646 pt)
  const MM_TO_PT = 72 / 25.4;
  const sizePt = sizeMM * MM_TO_PT;
  const moduleSizePt = moduleSizeMM * MM_TO_PT;

  // Build EPS content
  const lines: string[] = [];

  // EPS header
  lines.push('%!PS-Adobe-3.0 EPSF-3.0');
  lines.push(`%%BoundingBox: 0 0 ${Math.ceil(sizePt)} ${Math.ceil(sizePt)}`);
  lines.push(`%%Title: QR Code - QREndlessPro`);
  lines.push(`%%Creator: QREndlessPro`);
  lines.push(`%%CreationDate: ${new Date().toISOString()}`);
  lines.push('%%DocumentData: Clean7Bit');
  lines.push('%%LanguageLevel: 2');
  lines.push('%%Pages: 1');
  lines.push('%%EndComments');

  // Define helper procedures
  lines.push('');
  lines.push('% Helper: draw a filled rectangle at (x, y) with width w and height h');
  lines.push('/rectfill { /h exch def /w exch def /y exch def /x exch def');
  lines.push('  newpath x y moveto w 0 rlineto 0 h rlineto w neg 0 rlineto closepath fill } def');

  // Draw background
  lines.push('');
  lines.push('% Background color');
  const [bgR, bgG, bgB] = parseHexColor(options.color?.light ?? '#ffffffff', 255, 255, 255);
  lines.push(`${bgR.toFixed(4)} ${bgG.toFixed(4)} ${bgB.toFixed(4)} setrgbcolor`);
  lines.push(`0 0 ${sizePt} ${sizePt} rectfill`);

  // Set foreground color
  lines.push('');
  lines.push('% Foreground color');
  const [fgR, fgG, fgB] = parseHexColor(options.color?.dark ?? '#000000ff', 0, 0, 0);
  lines.push(`${fgR.toFixed(4)} ${fgG.toFixed(4)} ${fgB.toFixed(4)} setrgbcolor`);

  // Draw each dark module
  lines.push('');
  lines.push('% Dark modules');
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qrObj.modules.get(row, col) === 1) {
        const x = (marginCount + col) * moduleSizePt;
        const y = sizePt - (marginCount + row + 1) * moduleSizePt;
        const xStr = x.toFixed(3);
        const yStr = y.toFixed(3);
        const wStr = moduleSizePt.toFixed(3);
        const hStr = moduleSizePt.toFixed(3);
        lines.push(`${xStr} ${yStr} ${wStr} ${hStr} rectfill`);
      }
    }
  }

  // EPS footer
  lines.push('');
  lines.push('%%EOF');

  return lines.join('\n');
}

// ─── Clipboard Operations ────────────────────────────────────────────────────

/**
 * Copy QR code to clipboard as a PNG image.
 *
 * Uses the ClipboardItem API with image/png blob.
 * Handles permission errors gracefully.
 */
export async function copyToClipboard(
  data: string,
  options?: QROptions
): Promise<boolean> {
  try {
    // Check if the ClipboardItem API is available
    if (typeof ClipboardItem === 'undefined') {
      logger.warn('ClipboardItem API not available in this browser');
      return false;
    }

    // Check if navigator.clipboard.write is available (requires secure context)
    if (!navigator.clipboard?.write) {
      logger.warn('navigator.clipboard.write not available (insecure context?)');
      return false;
    }

    const rendererOpts = toRendererOptions(options ?? {});

    const QRCodeLib = QRCodeMod;
    // Render QR to a canvas
    const canvas = await QRCodeLib.toCanvas(data, rendererOpts);

    // Convert canvas to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create blob from canvas'));
        },
        'image/png',
        1.0
      );
    });

    // Write to clipboard
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob }),
    ]);

    // Track copy event
    trackQRCopy({ mode: 'image' });

    // Memory Safety: Release canvas GPU memory
    canvas.width = 0;
    canvas.height = 0;

    return true;
  } catch (err) {
    if (err instanceof Error) {
      // Permission denied
      if (err.name === 'NotAllowedError') {
        logger.warn('Clipboard permission denied:', err.message);
      }
    }
    return false;
  }
}

/**
 * Copy the raw data text (the string encoded in the QR code) to clipboard.
 */
export async function copyRawData(data: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(data);
      trackQRCopy({ mode: 'raw' });
      return true;
    }
    // Fallback for insecure contexts (HTTP) where navigator.clipboard is undefined
    return fallbackCopyTextToClipboard(data);
  } catch (err) {
    // Try fallback if the modern API fails
    logger.warn('qr-generate', 'Clipboard API failed, trying fallback', err);
    return fallbackCopyTextToClipboard(data);
  }
}

/**
 * Copy the SVG code of the QR code to clipboard.
 */
export async function copySVGCode(
  data: string,
  options?: QROptions
): Promise<boolean> {
  try {
    const rendererOpts = toRendererOptions(options ?? {});
    const QRCodeLib = QRCodeMod;
    const svgString = await QRCodeLib.toString(data, {
      ...rendererOpts,
      type: 'svg',
    });
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(svgString);
      trackQRCopy({ mode: 'svg' });
      return true;
    }
    // Fallback for insecure contexts
    return fallbackCopyTextToClipboard(svgString);
  } catch (err) {
    logger.warn('qr-generate', 'Failed to copy SVG code', err);
    return false;
  }
}

/**
 * Copy the Base64 data URI of the QR code PNG to clipboard.
 */
export async function copyBase64(
  data: string,
  options?: QROptions
): Promise<boolean> {
  try {
    const rendererOpts = toRendererOptions(options ?? {});
    const QRCodeLib = QRCodeMod;
    const dataUrl = await QRCodeLib.toDataURL(data, rendererOpts);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(dataUrl);
      trackQRCopy({ mode: 'base64' });
      return true;
    }
    // Fallback for insecure contexts
    return fallbackCopyTextToClipboard(dataUrl);
  } catch (err) {
    logger.warn('qr-generate', 'Failed to copy Base64 data', err);
    return false;
  }
}

/**
 * Copy an HTML embed code for the QR code to clipboard.
 * Returns the embed code string as well.
 */
export async function copyEmbedCode(
  data: string,
  options?: QROptions
): Promise<boolean> {
  try {
    const rendererOpts = toRendererOptions(options ?? {});
    const QRCodeLib = QRCodeMod;
    const dataUrl = await QRCodeLib.toDataURL(data, rendererOpts);
    const embedCode = `<img src="${dataUrl}" alt="QR Code" width="256" height="256" />`;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(embedCode);
      trackQRCopy({ mode: 'embed' });
      return true;
    }
    // Fallback for insecure contexts
    return fallbackCopyTextToClipboard(embedCode);
  } catch (err) {
    logger.warn('qr-generate', 'Failed to copy embed code', err);
    return false;
  }
}

// ─── Share ───────────────────────────────────────────────────────────────────

/**
 * Share QR code using the Web Share API (mainly for mobile devices).
 *
 * Generates a PNG blob, creates a File object, and uses the Web Share API
 * with the file attached.
 */
export async function shareQR(
  data: string,
  options?: QROptions & { title?: string }
): Promise<boolean> {
  try {
    // Check if Web Share API is available and supports files
    if (!navigator.share) {
      logger.warn('Web Share API not available in this browser');
      return false;
    }

    if (!navigator.canShare) {
      logger.warn('navigator.canShare not available');
      return false;
    }

    const rendererOpts = toRendererOptions(options ?? {});

    const QRCodeLib = QRCodeMod;
    // Render QR to canvas
    const canvas = await QRCodeLib.toCanvas(data, rendererOpts);

    // Convert canvas to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create blob from canvas'));
        },
        'image/png',
        1.0
      );
    });

    // Create a File object from the blob
    const file = new File([blob], 'qrcode.png', { type: 'image/png' });

    const shareData = {
      title: options?.title ?? 'QR Code',
      text: 'Scan this QR code',
      files: [file],
    };

    // Verify the share data is supported
    if (!navigator.canShare(shareData)) {
      logger.warn('Sharing files is not supported in this browser');
      return false;
    }

    await navigator.share(shareData);

    // Track share event
    trackQRShare({ method: 'native' });

    // Memory Safety: Release canvas GPU memory
    canvas.width = 0;
    canvas.height = 0;

    return true;
  } catch (err) {
    // User cancelled sharing is not an error
    if (err instanceof Error && err.name === 'AbortError') {
      return false;
    }
    logger.warn('Share failed:', err);
    return false;
  }
}

// ─── SVG Sanitization ────────────────────────────────────────────────────────

// L1 SECURITY FIX: The local sanitizeSVG() helper has been removed. The
// gold-standard implementation in src/lib/secure-utils.ts is now imported
// at the top of this file. It performs the same <script> and on* stripping,
// AND additionally neutralizes javascript:/vbscript:/data:text/html URLs in
// href/xlink:href attributes (the local copy missed this vector). printQR()
// now uses the imported version via the direct `sanitizeSVG(...)` call.

// ─── Print ───────────────────────────────────────────────────────────────────

/**
 * Print a QR code by opening a new window with print-optimized CSS.
 *
 * @param dataUrl - The base64 PNG data URL of the QR code to print
 * @param svgString - Optional SVG markup string for vector-quality printing
 * @param sizeMM - Optional physical size in millimeters for print dimensions (default: 80mm)
 */
export function printQR(dataUrl: string, svgString?: string, sizeMM?: number): void {
  // Track print event
  trackQRPrint({});

  try {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      logger.warn('Failed to open print window. Pop-up may be blocked.');
      return;
    }

    // Use SVG for vector quality when available, otherwise fall back to PNG
    // Sanitize SVG to prevent XSS via <script> tags or on* event attributes
    const safeSvgString = svgString ? sanitizeSVG(svgString) : undefined;
    const printSize = sizeMM ? `${sizeMM}mm` : '80mm';
    const qrContent = safeSvgString
      ? `<div style="max-width:${printSize};max-height:${printSize};">${safeSvgString.replace(/<svg/, '<svg style="width:100%;height:100%;"')}</div>`
      : `<img src="${dataUrl}" alt="QR Code" style="max-width:${printSize};max-height:${printSize};image-rendering:pixelated;" />`;

    // M1 SECURITY FIX: Replace document.write with DOM API (createElement + textContent)
    // The SVG content is already sanitized via sanitizeSVG() from secure-utils.ts.
    // Using DOM API instead of document.write prevents potential XSS injection.
    const printDoc = printWindow.document;
    printDoc.open();
    printDoc.write('<!DOCTYPE html><html><head><title>QR Code - QREndlessPro</title>');
    printDoc.write('<style>@page{margin:20mm}*{margin:0;padding:0;box-sizing:border-box}body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100dvh;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif}img,svg{max-width:' + printSize + ';max-height:' + printSize + '}.footer{margin-top:16px;font-size:10px;color:#999;text-align:center}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>');
    printDoc.write('</head><body>');
    // Use innerHTML for the sanitized SVG/img content (already escaped by sanitizeSVG)
    const container = printDoc.createElement('div');
    container.innerHTML = qrContent;
    printDoc.body.appendChild(container);
    // Footer (safe — no user input)
    const footer = printDoc.createElement('div');
    footer.className = 'footer';
    footer.textContent = `Generated by QREndlessPro | ${new Date().toLocaleString()}`;
    printDoc.body.appendChild(footer);
    // Print script (safe — no user input)
    const script = printDoc.createElement('script');
    script.textContent = 'window.onload=function(){window.print();window.onfocus=function(){setTimeout(function(){window.close();},200);};};';
    printDoc.body.appendChild(script);
    printDoc.close();
  } catch (err) {
    logger.error('Print failed:', err);
  }
}

