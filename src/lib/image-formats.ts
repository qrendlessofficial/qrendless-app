/**
 * Shared image format utilities — used by all image tools.
 * Provides 6 output formats: Original, PNG, JPG, WebP, PDF, BMP.
 * Matches the image-resizer's format implementation.
 */

import { jsPDF } from 'jspdf';
// L5 SECURITY FIX: sanitizeFilename is the same path-safety filter used
// across the QR pipeline — strips path separators / drive letters / NUL
// chars / leading dots, prevents traversal attacks like
// `../../etc/passwd.png` from writing outside the download directory.
import { sanitizeFilename } from '@/lib/qr-generator';

export type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

export const FORMAT_LABELS: Record<OutputFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

export const ALL_FORMATS: OutputFormat[] = ['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'];

/** MIME type for a given format (uses originalMime for 'original'). */
export function mimeForFormat(format: OutputFormat, originalMime: string | null): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'application/pdf';
    case 'original': {
      if (originalMime === 'image/jpeg') return 'image/jpeg';
      if (originalMime === 'image/webp') return 'image/webp';
      if (originalMime === 'image/bmp') return 'image/bmp';
      return 'image/png'; // fallback
    }
  }
}

/** File extension for a given format. */
export function extForFormat(format: OutputFormat, originalMime: string | null): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': {
      if (originalMime === 'image/jpeg') return 'jpg';
      if (originalMime === 'image/webp') return 'webp';
      if (originalMime === 'image/bmp') return 'bmp';
      return 'png';
    }
  }
}

/** Whether this format needs a white background (JPG/BMP don't support transparency). */
export function formatNeedsBg(format: OutputFormat): boolean {
  return format === 'jpg' || format === 'bmp';
}

/**
 * Download a canvas as the specified format.
 * Handles PNG, JPG, WebP (via canvas.toDataURL), PDF (via jsPDF),
 * BMP (via canvas.toDataURL with fallback), and Original (via original File).
 */
export function downloadCanvasAsFormat(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  fileName: string,
  originalFile: File | null,
  originalMime: string | null,
): void {
  // L5 SECURITY FIX: fileName is user-supplied input that may contain path
  // separators (`../`), drive letters (`C:\\`), NUL bytes, or other unsafe
  // characters. sanitize() strips them and returns a path-safe basename,
  // with `image` as the fallback when the result would otherwise be empty.
  const baseName = sanitizeFilename(fileName.replace(/\.[^.]+$/, '')) || 'image';

  if (format === 'original' && originalFile) {
    // Download the original file directly.
    const url = URL.createObjectURL(originalFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = originalFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
    return;
  }

  if (format === 'pdf') {
    // Create a single-page PDF with the image centered.
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: canvas.width >= canvas.height ? 'landscape' : 'portrait',
      unit: 'px',
      format: [canvas.width, canvas.height],
    });
    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save(`${baseName}.pdf`);
    return;
  }

  // PNG, JPG, WebP, BMP — use canvas.toDataURL
  const mime = mimeForFormat(format, originalMime);
  const quality = format === 'png' || format === 'bmp' ? undefined : 0.92;

  // For JPG/BMP, composite white UNDER the content (no transparency support).
  // FIX: the old code "saved" pixels and putImageData'd them back — but
  // putImageData REPLACES pixels (it does not composite), so it immediately
  // undid the white fill and any transparent source silently exported a
  // black background. destination-over paints white beneath the existing
  // pixels: transparent areas become white, opaque pixels are untouched.
  if (formatNeedsBg(format)) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  const dataUrl = canvas.toDataURL(mime, quality);
  const ext = extForFormat(format, originalMime);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${baseName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
