// stage-image-export — image drawing helpers for the Edit PDF save path.
//
// This module is 100% image-scoped: it draws stage images (rotation about the
// box center, opacity, Y-flip) and guarantees embeddable bytes via an
// offscreen-canvas re-encode fallback. It never touches text drawing.
//
// All geometry passed in here is fractions of the page size with a top-left
// origin; the Y-flip happens once at draw time.

import {
  type PDFDocument, type PDFPage, type PDFImage,
  translate, rotateDegrees, pushGraphicsState, popGraphicsState, scale,
} from 'pdf-lib';

export interface EmbedCacheEntry { png?: PDFImage; jpg?: PDFImage }

export interface StageImageDrawSpec {
  /** Fractions of the page size, top-left origin. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees clockwise about the box CENTER (matches the on-screen CSS). */
  rotation?: number;
  /** 0..1 */
  opacity?: number;
  /** PNG or JPEG data URL (normalized on insert). */
  imageSrc?: string;
  /** Horizontal mirror — mirrored about the box center like the CSS preview. */
  flipH?: boolean;
  /** Vertical mirror — mirrored about the box center like the CSS preview. */
  flipV?: boolean;
}

// Last-resort export helper: decode any browser-readable image data URL and
// re-encode it through an offscreen canvas as a canonical PNG. pdf-lib can
// reject some images the browser happily renders (exotic chunk layouts,
// mislabeled bytes) — without this the image would silently vanish from the
// saved PDF. WebP/SVG sources never reach here (they are converted on
// insert), but any fallback path is covered too.
export async function reencodeDataUrlToPng(dataUrl: string): Promise<string | null> {
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = dataUrl;
    });
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const out = c.toDataURL('image/png');
    return out.startsWith('data:image/png') ? out : null;
  } catch {
    return null;
  }
}

async function embedImage(
  doc: PDFDocument,
  imageSrc: string,
  cache: Map<string, EmbedCacheEntry>,
): Promise<PDFImage | null> {
  let entry = cache.get(imageSrc);
  if (entry) return entry.png ?? entry.jpg ?? null;
  entry = {};
  const isPng = imageSrc.startsWith('data:image/png');
  try {
    entry[isPng ? 'png' : 'jpg'] = isPng ? await doc.embedPng(imageSrc) : await doc.embedJpg(imageSrc);
  } catch {
    // The browser rendered this image but pdf-lib refused its bytes —
    // re-encode through canvas (always yields an embeddable PNG).
    try {
      const fixed = await reencodeDataUrlToPng(imageSrc);
      if (fixed) entry.png = await doc.embedPng(fixed);
    } catch { /* skip unreadable image */ }
  }
  cache.set(imageSrc, entry);
  return entry.png ?? entry.jpg ?? null;
}

/**
 * Draw one stage image onto a PDF page: Y-flip, embed-once-per-data-URL
 * caching, canvas re-encode fallback, and — when the image is rotated or
 * semi-transparent — a pushGraphicsState/translate/rotateDegrees/translate/
 * popGraphicsState wrapper so the rotation happens about the box center
 * exactly like the on-screen CSS transform.
 */
export async function drawStageImageOnPage(
  page: PDFPage,
  o: StageImageDrawSpec,
  Wpt: number,
  Hpt: number,
  cache: Map<string, EmbedCacheEntry>,
): Promise<'ok' | 'skip'> {
  if (!o.imageSrc) return 'skip';
  const w = o.w * Wpt;
  const hgt = o.h * Hpt;
  if (w <= 0 || hgt <= 0) return 'skip';
  const x = o.x * Wpt;
  const y = Hpt - o.y * Hpt - hgt;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib page.doc is public but loosely typed across versions
  const doc: PDFDocument = (page as any).doc;
  const img = await embedImage(doc, o.imageSrc, cache);
  if (!img) return 'skip';
  const rotation = o.rotation ?? 0;
  const opacity = o.opacity ?? 1;
  const flipH = o.flipH ?? false;
  const flipV = o.flipV ?? false;
  if (rotation === 0 && opacity >= 1 && !flipH && !flipV) {
    page.drawImage(img, { x, y, width: w, height: hgt });
    return 'ok';
  }
  // Rotation about the box center (CSS convention, clockwise positive) via
  // PDF operators; opacity rides on drawImage. Flip mirrors about the box
  // center with a scale(±1, ±1) — the exact transform CSS `scaleX/scaleY(-1)`
  // produces, so the saved PDF matches the preview 1:1.
  const cx = x + w / 2;
  const cy = y + hgt / 2;
  const sx = flipH ? -1 : 1;
  const sy = flipV ? -1 : 1;
  page.pushOperators(
    pushGraphicsState(),
    translate(cx, cy),
    ...(flipH || flipV ? [scale(sx, sy)] : []),
    rotateDegrees(-rotation),
    translate(-cx, -cy),
  );
  try {
    page.drawImage(img, { x, y, width: w, height: hgt, opacity });
  } finally {
    page.pushOperators(popGraphicsState());
  }
  return 'ok';
}
