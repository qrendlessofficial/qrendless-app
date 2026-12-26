// doc-stage-export — PDF drawing helpers for the Document Studio page stage.
//
// Extracted from the Edit PDF tool's save path so the Text to PDF tool
// (task 3-b) can reuse the EXACT same drawing code: fonts, link annotations,
// paragraph text (with inline marks, per-run colors, underline, links) and
// stage images (rotation, opacity, Y-flip).
//
// All geometry passed in here is PDF-point space with a top-left origin;
// every function flips Y once at draw time.

import {
  rgb, StandardFonts, PDFName, PDFArray, PDFString,
  type PDFDocument, type PDFPage, type PDFFont, type PDFImage,
} from 'pdf-lib';
import {
  type NotepadBlock, type BlockSeg, type SegStyleKey,
  collectBlockSegments, wrapSegmentsToVisualLines,
  sanitizeWinAnsi, hexToRgb,
} from '@/lib/notepad-blocks';
import { getFontById, getStandardFontEnum } from '@/lib/pdf-fonts';

export type EmbeddedFont = PDFFont;
export type EmbeddedImage = PDFImage;

export interface EmbedCacheEntry { png?: PDFImage; jpg?: PDFImage }

// ─── Fonts ───────────────────────────────────────────────────────────────────

/**
 * Resolve (and embed, once per save) the PDFFont for a fontId/bold/italic
 * triple. Standard fonts embed instantly; custom TTFs are fetched from
 * /fonts and subset-embedded (fontkit must be registered on the doc by the
 * caller). Results are cached in `fontCache` keyed "fontId|bold|italic".
 * Throws when a font cannot be loaded — callers decide how to degrade.
 */
export async function getFontFor(
  doc: PDFDocument,
  fontId: string,
  bold: boolean,
  italic: boolean,
  fontBytesCache: Map<string, ArrayBuffer>,
  warnings: string[],
  fontCache: Map<string, EmbeddedFont>,
): Promise<EmbeddedFont> {
  const fd = getFontById(fontId);
  const b = !!(fd.supportsBold && bold);
  const i = !!(fd.supportsItalic && italic);
  const key = `${fd.id}|${b ? 1 : 0}|${i ? 1 : 0}`;
  const cached = fontCache.get(key);
  if (cached) return cached;
  const stdEnum = getStandardFontEnum(fd, b, i);
  let f: EmbeddedFont;
  if (stdEnum) {
    f = await doc.embedFont(StandardFonts[stdEnum]);
  } else if (fd.source === 'custom' && fd.ttfFile) {
    let ttfBytes = fontBytesCache.get(fd.id);
    if (!ttfBytes) {
      const res = await fetch(`/fonts/${fd.ttfFile}`);
      if (!res.ok) throw new Error(`Could not load font "${fd.name}".`);
      ttfBytes = await res.arrayBuffer();
      fontBytesCache.set(fd.id, ttfBytes);
    }
    f = await doc.embedFont(ttfBytes, { subset: true });
  } else {
    f = await doc.embedFont(StandardFonts.Helvetica);
  }
  fontCache.set(key, f);
  return f;
}

// ─── Link annotations ────────────────────────────────────────────────────────

/**
 * Clickable URI annotation over a drawn line of text. `rect` is in pt space
 * with a top-left origin (y grows down); the Y-flip happens here using
 * pageHpt. A failing link must never break the save, so everything guarded.
 */
export function addLinkAnnot(
  doc: PDFDocument,
  page: PDFPage,
  rect: { x: number; y: number; w: number; h: number },
  uri: string,
  pageHpt: number,
): void {
  try {
    // AUDIT A5.1 — scheme allow-list at the SINK. The engine's own export
    // validates before calling, but any future caller passing an unchecked
    // string could otherwise emit a javascript:/data: URI annotation into
    // the saved PDF. Only http(s)/mailto/tel links are written.
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(uri)) return;
    const x1 = rect.x;
    const x2 = rect.x + rect.w;
    const yPdfBottom = pageHpt - rect.y - rect.h;
    const yPdfTop = pageHpt - rect.y;
    const annot = doc.context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [Math.min(x1, x2), Math.min(yPdfBottom, yPdfTop), Math.max(x1, x2), Math.max(yPdfBottom, yPdfTop)],
      Border: [0, 0, 0],
      A: { S: 'URI', URI: PDFString.of(uri) },
    });
    const ref = doc.context.register(annot);
    let annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) {
      annots = doc.context.obj([]);
      page.node.set(PDFName.of('Annots'), annots);
    }
    annots.push(ref);
  } catch { /* ignore annotation failures */ }
}

// ─── Block text ──────────────────────────────────────────────────────────────

export interface DrawBlockTextOpts {
  doc: PDFDocument;
  page: PDFPage;
  block: NotepadBlock;
  /** Effective left edge in pt (block.x + smart-reflow dx). */
  effX: number;
  /** Effective top edge in pt (block.y + smart-reflow dy). */
  effY: number;
  /** Effective wrapping width in pt (block.width + smart-reflow dw). */
  effWidth: number;
  pageWpt: number;
  pageHpt: number;
  fontCache: Map<string, EmbeddedFont>;
  fontBytesCache: Map<string, ArrayBuffer>;
  /** fontkit module namespace (registered on the doc by the caller). Reserved for the Text to PDF tool. */
  fontkit?: unknown;
  warnings: string[];
  /** Live DOM html for the block — preferred over block.html when the block is mounted. */
  liveHtml?: string;
  /** Continuation pages: skip the first N wrapped visual lines. Default 0. */
  startLine?: number;
  /** Stop emitting lines whose baseline (PDF space, bottom-up) would fall below
   *  this pt — the caller then opens a continuation page and calls again with
   *  startLine advanced by the returned linesDrawn. Default: no limit. */
  stopAtBottomPt?: number;
}

export interface DrawBlockTextResult {
  /** Total wrapped visual lines of the block. */
  linesTotal: number;
  /** Lines actually drawn by THIS call (never more than linesTotal - startLine). */
  linesDrawn: number;
}

/**
 * Draw one notepad block's text onto a PDF page: word-wrapped visual lines,
 * inline highlight marks, per-run text color (seg.color ?? block.color),
 * underline rectangles, whole-block link annotations, Helvetica fallback per
 * run and the WinAnsi warning. Never throws for unreadable runs — font
 * resolution failures propagate to the caller's per-block try/catch.
 *
 * Continuation support (Text to PDF tool): pass `startLine` to skip the first
 * N wrapped lines and `stopAtBottomPt` to stop before a line's baseline would
 * sink below that limit (PDF space, measured from the page bottom). The
 * return value reports how many lines were drawn so the caller can loop onto
 * continuation pages. The Edit PDF tool calls this WITHOUT those options and
 * ignores the return — fully backward compatible.
 */
export async function drawBlockText(opts: DrawBlockTextOpts): Promise<DrawBlockTextResult> {
  const { doc, page, block: b, effX, effY, effWidth, pageHpt, fontCache, fontBytesCache, warnings } = opts;
  const html = opts.liveHtml ?? b.html;
  const root = document.createElement('div');
  root.innerHTML = html;
  const segs: BlockSeg[] = collectBlockSegments(root);
  // Drop trailing blank lines — they are never meaningful content.
  while (segs.length > 0) {
    const last = segs[segs.length - 1];
    const trimmed = last.text.replace(/\n+$/, '');
    if (trimmed === '') segs.pop();
    else { last.text = trimmed; break; }
  }
  if (!segs.some((s) => s.text.trim())) return { linesTotal: 0, linesDrawn: 0 };
  const startLine = Math.max(0, Math.floor(opts.startLine ?? 0));
  const stopAt = typeof opts.stopAtBottomPt === 'number' ? opts.stopAtBottomPt : null;
  const fd = getFontById(b.fontId);
  const size = b.fontSize;
  // Pre-embed every font variant this block needs so measuring is sync.
  const fontMap = new Map<string, EmbeddedFont>();
  const fontKey = (bold: boolean, italic: boolean) => `${bold ? 1 : 0}|${italic ? 1 : 0}`;
  const needed = new Set<string>();
  for (const s of segs) needed.add(fontKey(!!s.bold, !!s.italic));
  for (const k of needed) {
    const [bv, iv] = k.split('|').map((x) => x === '1');
    fontMap.set(k, await getFontFor(doc, b.fontId, bv, iv, fontBytesCache, warnings, fontCache));
  }
  // Pre-embed the Helvetica fallback so per-run failures never need an
  // await inside the (synchronous) line loop.
  let helvFallback: EmbeddedFont | null = null;
  try { helvFallback = await getFontFor(doc, 'helvetica', false, false, fontBytesCache, warnings, fontCache); } catch { /* ignore */ }
  const measure = (text: string, st: { bold?: boolean; italic?: boolean }): number => {
    const f = fontMap.get(fontKey(!!st.bold, !!st.italic));
    const t = fd.source === 'standard' ? sanitizeWinAnsi(text) : text;
    if (!f) return t.length * size * 0.5;
    try { return f.widthOfTextAtSize(t, size); } catch { return t.length * size * 0.5; }
  };
  const linesW = wrapSegmentsToVisualLines(segs, effWidth, measure);
  const lh = size * b.lineFactor;
  const baselineOffset = ((b.lineFactor - 1) / 2 + 0.8) * size;
  let linesDrawn = 0;
  let hitFloor = false;
  linesW.forEach((line, li) => {
    if (hitFloor) return;
    if (li < startLine) return;
    const baselineY = pageHpt - (effY + li * lh + baselineOffset);
    if (stopAt != null && baselineY < stopAt) { hitFloor = true; return; }
    let x = b.align === 'left' ? effX : b.align === 'center' ? effX + (effWidth - line.width) / 2 : effX + effWidth - line.width;
    const lineX0 = x;
    for (const run of line.runs) {
      // Per-run color falls back to the block color.
      const runColor = (run.style as SegStyleKey).color ?? b.color;
      const rc = hexToRgb(runColor);
      const textCol = rgb(rc.r / 255, rc.g / 255, rc.b / 255);
      if (run.style.mark) {
        const mc = hexToRgb(run.style.mark);
        page.drawRectangle({
          x,
          y: baselineY - size * 0.22,
          width: Math.max(0.5, run.width),
          height: size * 1.06,
          color: rgb(mc.r / 255, mc.g / 255, mc.b / 255),
          opacity: 1,
        });
      }
      const f = fontMap.get(fontKey(!!run.style.bold, !!run.style.italic));
      const text = fd.source === 'standard' ? sanitizeWinAnsi(run.text) : run.text;
      if (text) {
        try {
          page.drawText(text, { x, y: baselineY, size, font: f, color: textCol });
        } catch {
          // Custom font failed on these characters — fall back silently.
          if (helvFallback) {
            try {
              page.drawText(sanitizeWinAnsi(text), { x, y: baselineY, size, font: helvFallback, color: textCol });
              if (!warnings.length) warnings.push('Some characters were saved with Helvetica because the chosen font could not render them.');
            } catch { /* give up on this run */ }
          }
        }
      }
      if (run.underline) {
        page.drawRectangle({
          x,
          y: baselineY - size * 0.18,
          width: Math.max(0.5, run.width),
          height: Math.max(0.5, size * 0.055),
          color: textCol,
          opacity: 1,
        });
      }
      x += run.width;
    }
    if (b.link && line.width > 0) {
      addLinkAnnot(
        doc,
        page,
        { x: lineX0, y: effY + li * lh + baselineOffset - size * 0.85, w: line.width, h: size * 1.1 },
        b.link,
        pageHpt,
      );
    }
    linesDrawn += 1;
  });
  if (fd.source === 'standard') {
    const all = segs.map((s) => s.text).join('');
    if (sanitizeWinAnsi(all) !== all && !warnings.some((w) => w.startsWith('Some characters'))) {
      warnings.push('Some characters were saved with Helvetica because the chosen font could not render them.');
    }
  }
  return { linesTotal: linesW.length, linesDrawn };
}

// ─── Stage images ────────────────────────────────────────────────────────────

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
  /** PNG or JPEG data URL. */
  imageSrc?: string;
}

/**
 * Draw one stage image onto a PDF page: Y-flip, embed-once-per-data-URL
 * caching, and — when the image is rotated or semi-transparent — a
 * pushGraphicsState/translate/rotateDegrees/translate/popGraphicsState
 * wrapper so the rotation happens about the box center exactly like the
 * on-screen CSS transform.
 */
export async function drawStageImageOnPage(
  page: PDFPage,
  o: StageImageDrawSpec,
  Wpt: number,
  Hpt: number,
  cache: Map<string, EmbedCacheEntry>,
): Promise<'ok' | 'skip'> {
  if (!o.imageSrc) return 'skip';
  const w = (o.w ?? 0) * Wpt;
  const hgt = (o.h ?? 0) * Hpt;
  if (w <= 0 || hgt <= 0) return 'skip';
  const x = o.x * Wpt;
  const yTop = o.y * Hpt;
  const y = Hpt - yTop - hgt;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf-lib page.doc is public but loosely typed across versions
  const doc: PDFDocument = (page as any).doc;
  let embedded = cache.get(o.imageSrc);
  if (!embedded) {
    embedded = {};
    const isPng = o.imageSrc.startsWith('data:image/png');
    try {
      embedded[isPng ? 'png' : 'jpg'] = isPng ? await doc.embedPng(o.imageSrc) : await doc.embedJpg(o.imageSrc);
    } catch {
      try {
        embedded.png = await doc.embedPng(o.imageSrc);
      } catch { return 'skip'; }
    }
    cache.set(o.imageSrc, embedded);
  }
  const img = embedded.png ?? embedded.jpg;
  if (!img) return 'skip';
  const rotation = o.rotation ?? 0;
  const opacity = o.opacity ?? 1;
  if (rotation === 0 && opacity >= 1) {
    page.drawImage(img, { x, y, width: w, height: hgt });
    return 'ok';
  }
  // Rotation about the box center (CSS convention, clockwise positive) via
  // PDF operators; opacity rides on drawImage.
  const { translate, rotateDegrees, pushGraphicsState, popGraphicsState } = await import('pdf-lib');
  const cx = x + w / 2;
  const cy = y + hgt / 2;
  page.pushOperators(pushGraphicsState(), translate(cx, cy), rotateDegrees(-rotation), translate(-cx, -cy));
  try {
    page.drawImage(img, { x, y, width: w, height: hgt, opacity });
  } finally {
    page.pushOperators(popGraphicsState());
  }
  return 'ok';
}
