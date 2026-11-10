/**
 * Document Scanner — pure TypeScript PDF-1.4 writer.
 * Zero dependency. 100% owned code. Produces a valid multi-page image PDF.
 *
 * Each page is a single JPEG image placed at native pixel dimensions (1px = 1pt).
 * The PDF is constructed as a Uint8Array → Blob, ready for download or preview.
 *
 * PDF structure (PDF 1.4 spec, ISO 32000-1):
 *   %PDF-1.4
 *   1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
 *   2 0 obj << /Type /Pages /Kids [3 0 R 6 0 R ...] /Count N >> endobj
 *   per page:
 *     N 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 W H]
 *               /Resources << /XObject << /Im0 M 0 R >> >>
 *               /Contents K 0 R >> endobj
 *     K 0 obj << /Length L >> stream
 *       q W 0 0 H 0 0 cm /Im0 Do Q
 *     endstream endobj
 *     M 0 obj << /Type /XObject /Subtype /Image /Width W /Height H
 *               /ColorSpace /DeviceRGB /BitsPerComponent 8
 *               /Filter /DCTDecode /Length L >> stream
 *       <JPEG BYTES>
 *     endstream endobj
 *   xref
 *   trailer << /Size N /Root 1 0 R >>
 *   startxref
 *   OFFSET
 *   %%EOF
 *
 * Safety: self-contained. No imports from existing libs.
 */

export interface PdfPageInput {
  /** Raw JPEG bytes for the page image. */
  jpegBytes: Uint8Array;
  /** Image width in pixels (becomes page width in points). */
  width: number;
  /** Image height in pixels (becomes page height in points). */
  height: number;
}

/** PDF page size options. 'fit' = image-native (1px=1pt). */
export type PdfPageSize = 'fit' | 'a4' | 'letter';

/** Page dimensions in points (1pt = 1/72 inch). */
const PAGE_DIMS: Record<Exclude<PdfPageSize, 'fit'>, { w: number; h: number }> = {
  a4:      { w: 595, h: 842 },
  letter:  { w: 612, h: 792 },
};

/** Compute the page MediaBox + image placement for a given page size. */
function computePageLayout(
  imgW: number,
  imgH: number,
  pageSize: PdfPageSize,
): { pageW: number; pageH: number; drawW: number; drawH: number; offsetX: number; offsetY: number } {
  if (pageSize === 'fit') {
    return { pageW: imgW, pageH: imgH, drawW: imgW, drawH: imgH, offsetX: 0, offsetY: 0 };
  }
  const dims = PAGE_DIMS[pageSize];
  // Match page orientation to image orientation.
  const portrait = imgH >= imgW;
  const pageW = portrait ? dims.w : dims.h;
  const pageH = portrait ? dims.h : dims.w;
  // Scale image to fit within page (maintain aspect ratio, leave small margin).
  const margin = 18; // ~0.25 inch margin
  const availW = pageW - 2 * margin;
  const availH = pageH - 2 * margin;
  const scale = Math.min(availW / imgW, availH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;
  return { pageW, pageH, drawW, drawH, offsetX, offsetY };
}

/**
 * Build a multi-page PDF from JPEG page inputs.
 * @param pages    Array of page inputs (JPEG bytes + dimensions).
 * @param pageSize Page size: 'fit' (image-native), 'a4', or 'letter'.
 * Returns a Blob ready for download.
 */
export function buildMultiPagePdf(pages: PdfPageInput[], pageSize: PdfPageSize = 'fit'): Blob {
  if (pages.length === 0) throw new Error('Cannot build PDF with zero pages.');

  const encoder = new TextEncoder();
  const chunks: { data: Uint8Array; isString: boolean }[] = [];
  const offsets: number[] = []; // byte offset of each object (index = object number - 1... but object 0 is the free object)
  let totalLen = 0;

  const pushStr = (s: string) => {
    const data = encoder.encode(s);
    chunks.push({ data, isString: true });
    totalLen += data.length;
  };
  const pushBin = (data: Uint8Array) => {
    chunks.push({ data, isString: false });
    totalLen += data.length;
  };

  // Header
  pushStr('%PDF-1.4\n');
  // Binary comment to mark the file as binary (per PDF spec recommendation).
  pushStr('%\xE2\xE3\xCF\xD3\n');

  // Object numbering plan:
  //   1 = Catalog
  //   2 = Pages
  //   For each page i (0-based):
  //     pageObjNum = 3 + i*3
  //     contentObjNum = 3 + i*3 + 1
  //     imageObjNum = 3 + i*3 + 2
  //   Total objects = 2 + pages.length * 3

  const catalogObj = 1;
  const pagesObj = 2;

  // Object 1: Catalog
  offsets[1] = totalLen;
  pushStr(`${catalogObj} 0 obj\n<< /Type /Catalog /Pages ${pagesObj} 0 R >>\nendobj\n`);

  // Object 2: Pages (we fill Kids after we know the page object numbers)
  const kidsList = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  offsets[2] = totalLen;
  pushStr(`${pagesObj} 0 obj\n<< /Type /Pages /Kids [${kidsList}] /Count ${pages.length} >>\nendobj\n`);

  // Per-page objects.
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const pageObjNum = 3 + i * 3;
    const contentObjNum = 3 + i * 3 + 1;
    const imageObjNum = 3 + i * 3 + 2;
    const { width: w, height: h, jpegBytes } = page;
    const layout = computePageLayout(w, h, pageSize);

    // Page object — MediaBox uses the page dimensions (not image dimensions for A4/Letter)
    offsets[pageObjNum] = totalLen;
    pushStr(
      `${pageObjNum} 0 obj\n` +
      `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${layout.pageW} ${layout.pageH}] ` +
      `/Resources << /XObject << /Im0 ${imageObjNum} 0 R >> >> ` +
      `/Contents ${contentObjNum} 0 R >>\n` +
      `endobj\n`,
    );

    // Content stream: q drawW 0 0 drawH offsetX offsetY cm /Im0 Do Q
    // (scales image to fit page + centers it)
    const contentStr = `q ${layout.drawW.toFixed(2)} 0 0 ${layout.drawH.toFixed(2)} ${layout.offsetX.toFixed(2)} ${layout.offsetY.toFixed(2)} cm /Im0 Do Q\n`;
    const contentBytes = encoder.encode(contentStr);
    offsets[contentObjNum] = totalLen;
    pushStr(
      `${contentObjNum} 0 obj\n` +
      `<< /Length ${contentBytes.length} >>\n` +
      `stream\n`,
    );
    pushBin(contentBytes);
    pushStr(`\nendstream\nendobj\n`);

    // Image XObject (JPEG / DCTDecode)
    offsets[imageObjNum] = totalLen;
    pushStr(
      `${imageObjNum} 0 obj\n` +
      `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 ` +
      `/Filter /DCTDecode /Length ${jpegBytes.length} >>\n` +
      `stream\n`,
    );
    pushBin(jpegBytes);
    pushStr(`\nendstream\nendobj\n`);
  }

  // Cross-reference table.
  const totalObjects = 2 + pages.length * 3; // objects 1..totalObjects
  const xrefObjCount = totalObjects + 1; // include free object 0
  const xrefOffset = totalLen;
  offsets[0] = 0; // free object (unused)

  let xref = `xref\n0 ${xrefObjCount}\n`;
  // Free object (object 0): always "0000000000 65535 f \n"
  xref += `0000000000 65535 f \n`;
  for (let i = 1; i <= totalObjects; i++) {
    const off = offsets[i] || 0;
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pushStr(xref);

  // Trailer
  pushStr(
    `trailer\n` +
    `<< /Size ${xrefObjCount} /Root ${catalogObj} 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`,
  );

  // Assemble all chunks into one Uint8Array.
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk.data, pos);
    pos += chunk.data.length;
  }

  return new Blob([out], { type: 'application/pdf' });
}

/**
 * Convert an ImageData to JPEG bytes via an offscreen canvas.
 * Returns the raw JPEG bytes (no data URL prefix).
 */
export function imageDataToJpegBytes(img: ImageData, quality = 0.85): Uint8Array {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  ctx.putImageData(img, 0, 0);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) throw new Error('Failed to encode JPEG.');
  const b64 = dataUrl.slice(commaIdx + 1);
  return base64ToBytes(b64);
}

/** Decode a base64 string to a Uint8Array (binary). */
function base64ToBytes(b64: string): Uint8Array {
  const lookup = makeBase64Lookup();
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  // Pad
  const padded = clean + '='.repeat((4 - (len % 4)) % 4);
  const outLen = (padded.length / 4) * 3;
  const out = new Uint8Array(outLen);
  let pos = 0;
  for (let i = 0; i < padded.length; i += 4) {
    const a = lookup[padded.charCodeAt(i)];
    const b = lookup[padded.charCodeAt(i + 1)];
    const c = lookup[padded.charCodeAt(i + 2)];
    const d = lookup[padded.charCodeAt(i + 3)];
    const n = (a << 18) | (b << 12) | (c << 6) | d;
    out[pos++] = (n >> 16) & 0xff;
    if (padded[i + 2] !== '=') out[pos++] = (n >> 8) & 0xff;
    if (padded[i + 3] !== '=') out[pos++] = n & 0xff;
  }
  return out.slice(0, pos);
}

let _b64Lookup: Uint8Array | null = null;
function makeBase64Lookup(): Uint8Array {
  if (_b64Lookup) return _b64Lookup;
  const tbl = new Uint8Array(128);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (let i = 0; i < chars.length; i++) tbl[chars.charCodeAt(i)] = i;
  _b64Lookup = tbl;
  return tbl;
}

/** Build a PDF Blob from an array of ImageData pages (convenience wrapper). */
export function buildPdfFromImageData(
  pages: Array<{ imageData: ImageData; quality?: number }>,
  pageSize: PdfPageSize = 'fit',
): Blob {
  const inputs: PdfPageInput[] = pages.map((p) => ({
    jpegBytes: imageDataToJpegBytes(p.imageData, p.quality ?? 0.85),
    width: p.imageData.width,
    height: p.imageData.height,
  }));
  return buildMultiPagePdf(inputs, pageSize);
}
