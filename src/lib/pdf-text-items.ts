// Shared PDF text-geometry helpers for the PDF Edit and PDF Link Editor tools.
//
// Extracts positioned text items from a pdf.js page and converts them into
// rectangles that both tools can use for "click on text" interactions:
//
//   - PDF-space points (bottom-left origin) — for drawing whiteout boxes and
//     link annotations with pdf-lib at save time.
//   - Top-left fraction space (0..1 of the rendered page) — for overlay
//     hit-testing and CSS positioning, matching the editor's object model.

export interface PdfTextItem {
  /** The visible text of this run (never empty). */
  str: string;
  /** Left edge in PDF points (unrotated user space). */
  leftPt: number;
  /** Baseline y in PDF points measured from the BOTTOM of the page. */
  baselinePt: number;
  /** Run width in PDF points. */
  widthPt: number;
  /** Estimated em height (font size) in PDF points. */
  heightPt: number;
  // ── Top-left origin, fractions of page width/height ──
  /** Cover-box left as a fraction of page width. */
  leftF: number;
  /** Cover-box top as a fraction of page height (0 = top of page). */
  topF: number;
  /** Cover-box width as a fraction of page width. */
  wF: number;
  /** Cover-box height as a fraction of page height. */
  hF: number;
  /** Baseline distance from the TOP of the page, as a fraction. */
  baselineTopF: number;
}

interface RawTextItem {
  str?: string;
  width?: number;
  height?: number;
  transform?: number[];
}

/**
 * Extract positioned text items for one page.
 *
 * @param page      A pdf.js PDFPageProxy.
 * @param pageWpt   Page width in points  (viewport scale 1 — rotation-aware).
 * @param pageHpt   Page height in points (viewport scale 1 — rotation-aware).
 * @param maxItems  Safety cap — returns null above this so huge/scanned pages
 *                  never stall the UI (drag tools keep working; click-on-text
 *                  is simply disabled for that page).
 */
export async function extractPdfTextItems(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pdf.js page proxy, kept loose to avoid importing pdfjs types into every client
  page: any,
  pageWpt: number,
  pageHpt: number,
  maxItems = 1500,
): Promise<PdfTextItem[] | null> {
  try {
    const tc = await page.getTextContent();
    const items = (tc?.items ?? []) as RawTextItem[];
    const out: PdfTextItem[] = [];
    for (const it of items) {
      const str = it.str ?? '';
      if (!str || !str.trim()) continue;
      const tr = it.transform;
      if (!tr || tr.length < 6) continue;
      const leftPt = tr[4];
      const baselinePt = tr[5];
      const heightPt = Math.hypot(tr[2] ?? 0, tr[3] ?? 0) || it.height || 10;
      const widthPt = it.width && it.width > 0 ? it.width : str.length * heightPt * 0.5;
      if (heightPt <= 0 || widthPt <= 0) continue;
      // Cover box: from 0.25em below the baseline (descenders) to 0.85em above
      // (cap height + ascenders). Stays inside the 1.2em line gap so the box
      // never bleeds into the neighbouring line.
      const coverBottomPt = baselinePt - heightPt * 0.25;
      const coverTopPt = baselinePt + heightPt * 0.85;
      out.push({
        str,
        leftPt,
        baselinePt,
        widthPt,
        heightPt,
        leftF: leftPt / pageWpt,
        topF: 1 - coverTopPt / pageHpt,
        wF: widthPt / pageWpt,
        hF: (coverTopPt - coverBottomPt) / pageHpt,
        baselineTopF: 1 - baselinePt / pageHpt,
      });
      if (out.length >= maxItems) return null;
    }
    return out;
  } catch {
    return null;
  }
}

/** Hit-test: the item whose cover rect contains the point (fraction space). */
export function findTextItemAt(
  items: PdfTextItem[] | null,
  xF: number,
  yF: number,
): PdfTextItem | null {
  if (!items || items.length === 0) return null;
  // Topmost/last drawn first — pdf.js emits runs in draw order.
  for (let i = items.length - 1; i >= 0; i--) {
    const t = items[i];
    if (xF >= t.leftF && xF <= t.leftF + t.wF && yF >= t.topF && yF <= t.topF + t.hF) {
      return t;
    }
  }
  return null;
}

/** All items intersecting a fraction-space rect (for drag "select text"). */
export function findTextItemsInRect(
  items: PdfTextItem[] | null,
  x0F: number,
  y0F: number,
  x1F: number,
  y1F: number,
): PdfTextItem[] {
  if (!items || items.length === 0) return [];
  const lx = Math.min(x0F, x1F);
  const rx = Math.max(x0F, x1F);
  const ty = Math.min(y0F, y1F);
  const by = Math.max(y0F, y1F);
  const out: PdfTextItem[] = [];
  for (const t of items) {
    if (t.leftF < rx && t.leftF + t.wF > lx && t.topF < by && t.topF + t.hF > ty) {
      out.push(t);
    }
  }
  return out;
}

/** Union cover rect (fraction space) of a set of items, in top-left form. */
export function unionTextItemRect(
  items: PdfTextItem[],
): { x: number; y: number; w: number; h: number } | null {
  if (items.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const t of items) {
    left = Math.min(left, t.leftF);
    top = Math.min(top, t.topF);
    right = Math.max(right, t.leftF + t.wF);
    bottom = Math.max(bottom, t.topF + t.hF);
  }
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/**
 * Approximate the font size (pt) of an item — used when the PDF Edit tool
 * creates a replacement text object so the new text starts at the old size.
 */
export function itemFontSize(t: PdfTextItem): number {
  return Math.max(6, Math.min(96, Math.round(t.heightPt)));
}
