/**
 * Shared download utilities — eliminates 5 copy-pasted downloadBlob definitions.
 * Supports both Blob-based and string-based downloads.
 *
 * The Blob-based download includes Safari compatibility:
 * Safari (desktop + iOS) has inconsistent support for the `<a download>` + Blob URL
 * pattern. For raster images (PNG/JPG/WebP) on Safari, we convert the Blob to a
 * data URL and open it in a new window. For vector/document formats (SVG/PDF/EPS)
 * we keep the Blob URL + forced download attribute approach.
 */

import { logger } from '@/lib/logger';

// ─── Type Extension for File System Access API ──────────────────────────────────
declare global {
  interface Window {
    showSaveFilePicker?: (...args: unknown[]) => Promise<unknown>;
  }
}

// ─── Safari Detection ──────────────────────────────────────────────────────────

function isSafari(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  // showSaveFilePicker is absent in all Safari versions (as of 2024).
  // userAgent sniffing catches Safari specifically (Chrome on Mac also lacks
  // showSaveFilePicker in some configs, so we double-check with the Safari
  // vendor string and the absence of Chrome).
  const ua = navigator.userAgent || '';
  const isSafariUA = /^((?!chrome|android|crios|fxios).)*version\/[\d.]+.*safari/i.test(ua)
    || /iphone|ipad|ipod/i.test(ua);
  const hasFilePicker = typeof window.showSaveFilePicker === 'function';
  return isSafariUA || (!hasFilePicker && /applewebkit/i.test(ua) && !/chrome/i.test(ua));
}

/** Convert a Blob to a data URL via FileReader. Used for Safari's window.open
 * download path (Safari handles data: URLs more reliably than blob: URLs for
 * image downloads). */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to convert blob to data URL'));
    reader.readAsDataURL(blob);
  });
}

// ─── Download Functions ─────────────────────────────────────────────────────────

/**
 * Download a Blob as a file.
 *
 * Includes Safari compatibility: for raster images (PNG/JPG/WebP) on Safari,
 * converts the Blob to a data URL and opens it in a new window. For vector/
 * document formats, uses the standard Blob URL + anchor approach.
 */
export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  const ext = filename.toLowerCase().split('.').pop() || '';
  const isRaster = ['png', 'jpg', 'jpeg', 'webp'].includes(ext);

  if (isSafari() && isRaster) {
    // Safari raster path: data URL via window.open. This avoids the Blob URL
    // download bug where Safari sometimes opens the image in-tab instead of
    // downloading it.
    try {
      const dataUrl = await blobToDataUrl(blob);
      const win = window.open(dataUrl, '_blank');
      // If popup was blocked, fall back to the anchor approach.
      if (!win) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        requestAnimationFrame(() => {
          setTimeout(() => { try { document.body.removeChild(a); } catch { /* removed */ } }, 100);
        });
      }
      return;
    } catch (err) {
      // Data URL conversion failed — fall through to the Blob URL path below.
      logger.warn('download', 'Safari data URL conversion failed, falling back to Blob URL', err);
    }
  }

  // Standard path (Chrome/Firefox/Edge + Safari vector formats): Blob URL
  // with forced download attribute.
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  // Cleanup with a small delay to ensure the download initiates
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(link); } catch { /* already removed */ }
      URL.revokeObjectURL(url);
    }, 100);
  });
}

/**
 * Download a string as a file with a specific MIME type.
 */
export function downloadString(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  // Intentionally not awaited — string-based downloads are always small
  // (CSV/JSON), so Safari raster compat is irrelevant. Fire-and-forget
  // keeps the existing sync call-site behavior.
  downloadBlob(blob, filename);
}
