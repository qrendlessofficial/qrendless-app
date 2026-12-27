/**
 * REAL BROWSER-SIDE PDF ENGINE
 * ---------------------------------------------------------------------------
 * Uses pdf-lib, pdfjs-dist (bundled local worker), jsPDF (with native PDF
 * encryption), docx, marked, DOMPurify, and file-saver.
 * Zero uploads. Zero fake mocks. 100% client-side in browser RAM.
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, PDFName, PDFString, rgb } from 'pdf-lib';
import { saveAs } from 'file-saver';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export { pdfjsLib };

export const MAX_PDF_FILE_BYTES = 100 * 1024 * 1024;
export const MAX_MERGE_BATCH_BYTES = 300 * 1024 * 1024;
export const MAX_IMAGE_FILE_BYTES = 50 * 1024 * 1024;

export interface LoadedPdfInfo {
  file: File;
  bytes: Uint8Array;
  pageCount: number;
  title?: string;
}

export interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function safeBaseName(filename: string, fallback = 'document'): string {
  const stripped = filename.replace(/\.[^/.]+$/, '').trim();
  const cleaned = stripped.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  saveAs(blob, filename);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  saveAs(blob, filename);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  saveAs(dataUrl, filename);
}

export function hexToRgbNorm(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full || '000000', 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export function hexToPdfRgb(hex: string) {
  const { r, g, b } = hexToRgbNorm(hex);
  return rgb(r, g, b);
}

export function parsePageRange(input: string, maxPage: number): number[] {
  const trimmed = input.trim();
  if (!trimmed) return [];
  const result = new Set<number>();
  const parts = trimmed.split(/[,;\s]+/);
  for (const part of parts) {
    if (!part) continue;
    const rangeMatch = part.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, parseInt(rangeMatch[1], 10));
      const end = Math.min(maxPage, parseInt(rangeMatch[2], 10));
      if (start <= end) {
        for (let i = start; i <= end; i += 1) result.add(i);
      } else {
        for (let i = start; i >= end; i -= 1) result.add(i);
      }
      continue;
    }
    const single = parseInt(part, 10);
    if (!Number.isNaN(single) && single >= 1 && single <= maxPage) {
      result.add(single);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export async function readFileBytes(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

/** Always pass a fresh copy to pdf.js because workers may detach ArrayBuffers. */
export async function openPdfJsDocument(
  bytes: Uint8Array,
  password?: string
): Promise<pdfjsLib.PDFDocumentProxy> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const task = pdfjsLib.getDocument({
    data: copy,
    password: password || undefined,
    useSystemFonts: true,
  });
  return task.promise;
}

export async function inspectPdfFile(file: File): Promise<LoadedPdfInfo> {
  const bytes = await readFileBytes(file);
  const pdf = await openPdfJsDocument(bytes);
  let title: string | undefined;
  try {
    const meta = await pdf.getMetadata();
    const info = meta.info as Record<string, unknown> | undefined;
    if (info && typeof info.Title === 'string' && info.Title.trim()) {
      title = info.Title.trim();
    }
  } catch {
    title = undefined;
  }
  const pageCount = pdf.numPages;
  await pdf.destroy();
  return { file, bytes, pageCount, title };
}

export async function renderPdfPageToCanvas(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1,
  options?: { grayscale?: boolean; invert?: boolean; contrast?: number }
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas context.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;

  if (options?.grayscale || options?.invert || (options?.contrast && options.contrast !== 1)) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const contrast = options.contrast ?? 1;
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      if (options.grayscale) {
        const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        r = lum;
        g = lum;
        b = lum;
      }
      if (contrast !== 1) {
        r = Math.min(255, Math.max(0, (r - 128) * contrast + 128));
        g = Math.min(255, Math.max(0, (g - 128) * contrast + 128));
        b = Math.min(255, Math.max(0, (b - 128) * contrast + 128));
      }
      if (options.invert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
    ctx.putImageData(imageData, 0, 0);
  }
  page.cleanup();
  return canvas;
}

export async function renderThumbnails(
  bytes: Uint8Array,
  maxPages = 60,
  scale = 0.36
): Promise<RenderedPage[]> {
  const pdf = await openPdfJsDocument(bytes);
  const count = Math.min(pdf.numPages, maxPages);
  const pages: RenderedPage[] = [];
  for (let i = 1; i <= count; i += 1) {
    const canvas = await renderPdfPageToCanvas(pdf, i, scale);
    pages.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.8),
      width: canvas.width,
      height: canvas.height,
    });
  }
  await pdf.destroy();
  return pages;
}

export interface PageTextLine {
  text: string;
  height: number;
  cells?: string[];
}

export interface PageTextExtract {
  pageNumber: number;
  text: string;
  lines: string[];
  lineItems: PageTextLine[];
  words: number;
}

export async function extractTextByPage(
  bytes: Uint8Array,
  password?: string
): Promise<PageTextExtract[]> {
  const pdf = await openPdfJsDocument(bytes, password);
  const out: PageTextExtract[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const rawItems: Array<{ str: string; x: number; y: number; w: number; h: number }> = [];
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const x = Array.isArray(item.transform) ? Number(item.transform[4]) || 0 : 0;
      const y = Array.isArray(item.transform) ? Number(item.transform[5]) || 0 : 0;
      const h = Math.max(
        typeof item.height === 'number' ? Math.abs(item.height) : 0,
        Array.isArray(item.transform) ? Math.abs(item.transform[0] || item.transform[3] || 0) : 0
      );
      const w = typeof item.width === 'number' ? Math.max(0, item.width) : item.str.length * (h || 10) * 0.5;
      rawItems.push({ str: item.str, x, y, w, h: h || 10 });
    }

    // Group items into visual rows top-to-bottom (tolerance 4pt)
    const rowBuckets: Array<{ y: number; items: typeof rawItems }> = [];
    for (const it of rawItems) {
      let bucket = rowBuckets.find((b) => Math.abs(b.y - it.y) <= 4);
      if (!bucket) {
        bucket = { y: it.y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push(it);
    }
    rowBuckets.sort((a, b) => b.y - a.y);

    const lineItems: PageTextLine[] = [];
    for (const bucket of rowBuckets) {
      const sorted = bucket.items.sort((a, b) => a.x - b.x);
      let currentMaxH = 0;
      const cells: string[] = [];
      let cellBuf = '';
      let prevEndX: number | null = null;
      let fullText = '';
      for (const it of sorted) {
        if (it.h > currentMaxH) currentMaxH = it.h;
        const gap = prevEndX !== null ? it.x - prevEndX : 0;
        if (prevEndX !== null && gap >= 18) {
          if (cellBuf.trim()) cells.push(cellBuf.trim());
          cellBuf = it.str.trim();
          fullText += `  ${it.str.trim()}`;
        } else {
          const spacer = prevEndX !== null && gap > 2 && !cellBuf.endsWith(' ') && !it.str.startsWith(' ') ? ' ' : '';
          cellBuf += spacer + it.str;
          fullText += (fullText && spacer ? spacer : '') + it.str;
        }
        prevEndX = it.x + it.w;
      }
      if (cellBuf.trim()) cells.push(cellBuf.trim());
      const cleaned = fullText.replace(/\s{2,}/g, ' ').trim();
      if (cleaned) {
        lineItems.push({
          text: cleaned,
          height: currentMaxH || 10,
          cells: cells.length >= 2 ? cells : undefined,
        });
      }
    }

    const lines = lineItems.map((l) => l.text);
    const text = lines.join('\n');
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    out.push({ pageNumber: i, text, lines, lineItems, words });
    page.cleanup();
  }
  await pdf.destroy();
  return out;
}

/** Check whether a PDF page draws any raster image XObjects or inline images. */
export async function pageHasImages(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number
): Promise<boolean> {
  const page = await pdf.getPage(pageNumber);
  try {
    const ops = await page.getOperatorList();
    for (let j = 0; j < ops.fnArray.length; j += 1) {
      const fn = ops.fnArray[j];
      if (
        fn === pdfjsLib.OPS.paintImageXObject ||
        fn === pdfjsLib.OPS.paintInlineImageXObject ||
        fn === pdfjsLib.OPS.paintImageMaskXObject
      ) {
        return true;
      }
    }
    return false;
  } finally {
    page.cleanup();
  }
}

export interface SmartCompressResult {
  bytes: Uint8Array;
  originalBytes: number;
  imagePagesRebuilt: number;
  textPagesPreserved: number;
  keptOriginal: boolean;
  strippedMetadata: boolean;
}

/**
 * QREndless Smart PDF Compressor:
 * - Preserves text-only pages verbatim (vector text remains selectable & crisp).
 * - Rebuilds only image-containing pages at the chosen DPI scale & JPEG quality.
 * - Strips metadata when requested (Extreme preset).
 * - Enforces the Never-Grows Guarantee (returns plain re-save or original if larger).
 */
export async function compressPdfSmart(
  bytes: Uint8Array,
  options: {
    scale: number;
    quality: number;
    stripMetadata?: boolean;
    onProgress?: (page: number, total: number) => void;
  }
): Promise<SmartCompressResult> {
  const srcPdf = await openPdfJsDocument(bytes);
  const srcLib = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  let imagePagesRebuilt = 0;
  let textPagesPreserved = 0;

  for (let i = 1; i <= srcPdf.numPages; i += 1) {
    options.onProgress?.(i, srcPdf.numPages);
    const hasImg = await pageHasImages(srcPdf, i);
    if (!hasImg) {
      const [copied] = await out.copyPages(srcLib, [i - 1]);
      out.addPage(copied);
      textPagesPreserved += 1;
      continue;
    }

    const page = await srcPdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const canvas = await renderPdfPageToCanvas(srcPdf, i, options.scale);
    const jpgDataUrl = canvas.toDataURL('image/jpeg', options.quality);
    const jpgBytes = await dataUrlToBytes(jpgDataUrl);
    const embedded = await out.embedJpg(jpgBytes);
    const outPage = out.addPage([vp.width, vp.height]);
    outPage.drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
    page.cleanup();
    imagePagesRebuilt += 1;
  }

  await srcPdf.destroy();

  if (options.stripMetadata) {
    out.setTitle('');
    out.setAuthor('');
    out.setSubject('');
    out.setKeywords([]);
    out.setCreator('');
    out.setProducer('');
  } else {
    const t = srcLib.getTitle();
    const a = srcLib.getAuthor();
    const s = srcLib.getSubject();
    if (t) out.setTitle(t);
    if (a) out.setAuthor(a);
    if (s) out.setSubject(s);
  }

  const rebuilt = await out.save({ useObjectStreams: true });
  if (rebuilt.byteLength < bytes.byteLength) {
    return {
      bytes: rebuilt,
      originalBytes: bytes.byteLength,
      imagePagesRebuilt,
      textPagesPreserved,
      keptOriginal: false,
      strippedMetadata: Boolean(options.stripMetadata),
    };
  }

  // Never-Grows Guarantee: try a plain lossless re-save; if still not smaller, keep original bytes.
  const plainCopy = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (options.stripMetadata) {
    plainCopy.setTitle('');
    plainCopy.setAuthor('');
    plainCopy.setSubject('');
    plainCopy.setKeywords([]);
    plainCopy.setCreator('');
    plainCopy.setProducer('');
  }
  const plainBytes = await plainCopy.save({ useObjectStreams: true });
  if (plainBytes.byteLength < bytes.byteLength) {
    return {
      bytes: plainBytes,
      originalBytes: bytes.byteLength,
      imagePagesRebuilt: 0,
      textPagesPreserved: plainCopy.getPageCount(),
      keptOriginal: false,
      strippedMetadata: Boolean(options.stripMetadata),
    };
  }

  return {
    bytes: new Uint8Array(bytes),
    originalBytes: bytes.byteLength,
    imagePagesRebuilt: 0,
    textPagesPreserved: plainCopy.getPageCount(),
    keptOriginal: true,
    strippedMetadata: false,
  };
}

export interface ExtractedPdfImage {
  pageNumber: number;
  name: string;
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

/** Shared extractor pulling embedded raster image objects from PDF pages as PNGs. */
export async function extractEmbeddedImagesFromPdf(
  bytes: Uint8Array,
  baseName: string
): Promise<ExtractedPdfImage[]> {
  const pdf = await openPdfJsDocument(bytes);
  const found: ExtractedPdfImage[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const ops = await page.getOperatorList();
    const imgNames = new Set<string>();
    for (let j = 0; j < ops.fnArray.length; j += 1) {
      if (ops.fnArray[j] === pdfjsLib.OPS.paintImageXObject && ops.argsArray[j]?.[0]) {
        imgNames.add(String(ops.argsArray[j][0]));
      }
    }
    for (const imgName of imgNames) {
      try {
        const obj = page.objs.get(imgName) as {
          width?: number;
          height?: number;
          data?: Uint8ClampedArray;
          bitmap?: ImageBitmap;
        } | null;
        if (!obj || !obj.width || !obj.height) continue;
        const canvas = document.createElement('canvas');
        canvas.width = obj.width;
        canvas.height = obj.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        if (obj.bitmap) {
          ctx.drawImage(obj.bitmap, 0, 0);
        } else if (obj.data) {
          const pixels = obj.width * obj.height;
          const rgba = new Uint8ClampedArray(pixels * 4);
          if (obj.data.length === pixels * 4) {
            rgba.set(obj.data);
          } else if (obj.data.length === pixels * 3) {
            for (let k = 0, p = 0; k < pixels; k += 1, p += 3) {
              rgba[k * 4] = obj.data[p];
              rgba[k * 4 + 1] = obj.data[p + 1];
              rgba[k * 4 + 2] = obj.data[p + 2];
              rgba[k * 4 + 3] = 255;
            }
          } else {
            continue;
          }
          ctx.putImageData(new ImageData(rgba, obj.width, obj.height), 0, 0);
        } else {
          continue;
        }
        const dataUrl = canvas.toDataURL('image/png');
        const pngBytes = await dataUrlToBytes(dataUrl);
        found.push({
          pageNumber: i,
          name: `${baseName}-p${i}-img${found.length + 1}.png`,
          dataUrl,
          bytes: pngBytes,
          width: obj.width,
          height: obj.height,
        });
      } catch {
        // skip unreadable object
      }
    }
    page.cleanup();
  }
  await pdf.destroy();
  return found;
}

/** Rasterizes pages to an image-backed PDF (used for compress, grayscale, protect, unlock, redact flatten). */
export async function rebuildRasterPdf(
  bytes: Uint8Array,
  options: {
    scale?: number;
    quality?: number;
    grayscale?: boolean;
    contrast?: number;
    password?: string;
    encrypt?: {
      userPassword: string;
      ownerPassword?: string;
      allowPrint?: boolean;
      allowCopy?: boolean;
      allowModify?: boolean;
    };
  }
): Promise<Uint8Array> {
  const { jsPDF } = await import('jspdf');
  const srcPdf = await openPdfJsDocument(bytes, options.password);
  const scale = options.scale ?? 1.5;
  const quality = options.quality ?? 0.78;
  let doc: InstanceType<typeof jsPDF> | null = null;

  for (let i = 1; i <= srcPdf.numPages; i += 1) {
    const page = await srcPdf.getPage(i);
    const ptViewport = page.getViewport({ scale: 1 });
    const canvas = await renderPdfPageToCanvas(srcPdf, i, scale, {
      grayscale: options.grayscale,
      contrast: options.contrast,
    });
    const imgData = canvas.toDataURL('image/jpeg', quality);
    const orientation = ptViewport.width > ptViewport.height ? 'landscape' : 'portrait';

    if (!doc) {
      const permissions: ('print' | 'modify' | 'copy' | 'annot-forms')[] = [];
      if (options.encrypt) {
        if (options.encrypt.allowPrint !== false) permissions.push('print');
        if (options.encrypt.allowCopy) permissions.push('copy');
        if (options.encrypt.allowModify) permissions.push('modify', 'annot-forms');
      }
      doc = new jsPDF({
        orientation,
        unit: 'pt',
        format: [ptViewport.width, ptViewport.height],
        compress: true,
        ...(options.encrypt
          ? {
              encryption: {
                userPassword: options.encrypt.userPassword,
                ownerPassword: options.encrypt.ownerPassword || `${options.encrypt.userPassword}-owner`,
                userPermissions: permissions,
              },
            }
          : {}),
      });
    } else {
      doc.addPage([ptViewport.width, ptViewport.height], orientation);
    }

    doc.addImage(imgData, 'JPEG', 0, 0, ptViewport.width, ptViewport.height, undefined, 'FAST');
    page.cleanup();
  }

  await srcPdf.destroy();
  if (!doc) {
    const empty = await PDFDocument.create();
    return empty.save();
  }
  const ab = doc.output('arraybuffer');
  return new Uint8Array(ab);
}

/** Loads a raster image File (PNG/JPG/WebP/BMP) onto a canvas and exports JPEG/PNG bytes for pdf-lib. */
export async function imageFileToPngOrJpeg(
  file: File,
  enhance?: {
    grayscale?: boolean;
    contrast?: number;
    brightness?: number;
    maxLongSide?: number;
    jpegQuality?: number;
    forceJpeg?: boolean;
  }
): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg'; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to decode image: ${file.name}`));
      el.src = url;
    });
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const maxSide = enhance?.maxLongSide;
    const scale = maxSide && Math.max(natW, natH) > maxSide ? maxSide / Math.max(natW, natH) : 1;
    const outW = Math.max(1, Math.round(natW * scale));
    const outH = Math.max(1, Math.round(natH * scale));
    const hasFilter = Boolean(
      enhance?.grayscale ||
        (enhance?.contrast && enhance.contrast !== 1) ||
        (enhance?.brightness && enhance.brightness !== 1)
    );
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (hasFilter) {
      const filters: string[] = [];
      if (enhance?.grayscale) filters.push('grayscale(100%)');
      if (enhance?.contrast && enhance.contrast !== 1) {
        filters.push(`contrast(${Math.round(enhance.contrast * 100)}%)`);
      }
      if (enhance?.brightness && enhance.brightness !== 1) {
        filters.push(`brightness(${Math.round(enhance.brightness * 100)}%)`);
      }
      ctx.filter = filters.join(' ');
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const isPng = file.type === 'image/png' && !hasFilter && !enhance?.forceJpeg;
    const q = typeof enhance?.jpegQuality === 'number' ? enhance.jpegQuality : 0.9;
    const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : q);
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return { bytes: out, kind: isPng ? 'png' : 'jpg', width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function dataUrlToBytes(dataUrl: string): Promise<Uint8Array> {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Chunked Uint8Array -> base64 Data URL conversion (avoids call-stack overflow on large images). */
export function bytesToDataUrl(bytes: Uint8Array, mime = 'image/png'): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

/** Normalize text to characters safely encodable by pdf-lib StandardFonts (WinAnsi). */
export function toWinAnsi(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

export const PAGE_SIZES: Record<string, { label: string; width: number; height: number }> = {
  a4: { label: 'A4 (210 × 297 mm)', width: 595.28, height: 841.89 },
  letter: { label: 'US Letter (8.5 × 11 in)', width: 612, height: 792 },
  legal: { label: 'US Legal (8.5 × 14 in)', width: 612, height: 1008 },
  a5: { label: 'A5 (148 × 210 mm)', width: 419.53, height: 595.28 },
  a3: { label: 'A3 (297 × 420 mm)', width: 841.89, height: 1190.55 },
};

/** Build a clean outline (bookmarks) inside pdf-lib document using standard PDF Names/Dicts */
export function applyPdfBookmarks(
  pdfDoc: PDFDocument,
  items: Array<{ title: string; pageNumber: number }>
): void {
  if (!items.length) return;
  const pages = pdfDoc.getPages();
  const valid = items
    .filter((i) => i.title.trim() && i.pageNumber >= 1 && i.pageNumber <= pages.length)
    .map((i) => ({ title: i.title.trim(), pageIndex: i.pageNumber - 1 }));
  if (!valid.length) return;

  const ctx = pdfDoc.context;
  const outlineDictRef = ctx.nextRef();
  const itemRefs = valid.map(() => ctx.nextRef());

  valid.forEach((entry, idx) => {
    const pageRef = pages[entry.pageIndex].ref;
    const dict = ctx.obj({
      Title: PDFString.of(entry.title),
      Parent: outlineDictRef,
      Dest: [pageRef, PDFName.of('Fit')],
      ...(idx > 0 ? { Prev: itemRefs[idx - 1] } : {}),
      ...(idx < valid.length - 1 ? { Next: itemRefs[idx + 1] } : {}),
    });
    ctx.assign(itemRefs[idx], dict);
  });

  const outlineDict = ctx.obj({
    Type: PDFName.of('Outlines'),
    First: itemRefs[0],
    Last: itemRefs[itemRefs.length - 1],
    Count: valid.length,
  });
  ctx.assign(outlineDictRef, outlineDict);
  pdfDoc.catalog.set(PDFName.of('Outlines'), outlineDictRef);
}

/** Add clickable URI annotation to a pdf-lib page */
export function addLinkAnnotationToPage(
  pdfDoc: PDFDocument,
  pageIndex: number,
  url: string,
  rect: [number, number, number, number]
): void {
  const pages = pdfDoc.getPages();
  if (pageIndex < 0 || pageIndex >= pages.length) return;
  const page = pages[pageIndex];
  const ctx = pdfDoc.context;
  const normalizedUrl = /^https?:\/\//i.test(url.trim()) || /^mailto:/i.test(url.trim())
    ? url.trim()
    : `https://${url.trim()}`;

  const linkAnnot = ctx.obj({
    Type: PDFName.of('Annot'),
    Subtype: PDFName.of('Link'),
    Rect: rect,
    Border: [0, 0, 0],
    A: {
      Type: PDFName.of('Action'),
      S: PDFName.of('URI'),
      URI: PDFString.of(normalizedUrl),
    },
  });
  const annotRef = ctx.register(linkAnnot);
  const existing = page.node.Annots();
  if (existing) {
    existing.push(annotRef);
  } else {
    page.node.set(PDFName.of('Annots'), ctx.obj([annotRef]));
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
