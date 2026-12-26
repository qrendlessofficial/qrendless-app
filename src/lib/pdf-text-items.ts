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
  /** pdf.js CSS font family of this run ("serif", "sans-serif",
   *  "monospace", or an embedded font name) — lets the editor pick a
   *  replacement font in the same class as the original so edited
   *  paragraphs keep their look instead of all snapping to Helvetica. */
  fontFamily?: string;
}

interface RawTextItem {
  str?: string;
  width?: number;
  height?: number;
  transform?: number[];
  fontName?: string;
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
    const styleMap = (tc?.styles ?? {}) as Record<string, { fontFamily?: string }>;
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
        fontFamily: it.fontName ? styleMap[it.fontName]?.fontFamily : undefined,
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

// ─── Line grouping (Word-style whole-line editing) ───────────────────────────

export interface PdfTextLine {
  /** Whole line text, joined with spaces where pdf.js split runs. */
  str: string;
  /** Member runs, sorted left → right. */
  items: PdfTextItem[];
  /** Union cover rect of the line (fraction space, top-left form). */
  leftF: number;
  topF: number;
  wF: number;
  hF: number;
}

/**
 * Merge positioned text runs into visual lines.
 *
 * pdf.js emits one run per style change, so a single rendered line often
 * arrives as several items. Grouping them lets a click edit the WHOLE line
 * with one cover — the Word/Sejda behavior — instead of scattering a
 * whiteout patch per word (which looked like broken, duplicated text).
 *
 * Runs join a line when their baselines are within 20% of the em height
 * (absolute floor 0.004 of the page — pdf.js baseline jitter on one visual
 * line is zero to sub-point, while a superscript sits ~0.33 em HIGHER, so
 * the tighter band keeps positioned superscripts in their own line and the
 * redrawn text keeps the raised glyph instead of flattening "100 m²" into
 * "100 m2"-style digit corruption) and their cover rects vertically overlap
 * by ≥40% of the smaller run. Separate table rows never share either test.
 */
export function groupItemsIntoLines(items: PdfTextItem[]): PdfTextLine[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => (a.baselineTopF - b.baselineTopF) || (a.leftF - b.leftF));
  const lines: PdfTextLine[] = [];
  for (const it of sorted) {
    let best: PdfTextLine | null = null;
    let bestOverlap = 0;
    for (const ln of lines) {
      const anchor = ln.items[0];
      const hAvg = (anchor.hF + it.hF) / 2;
      if (Math.abs(it.baselineTopF - anchor.baselineTopF) > Math.max(0.004, hAvg * 0.2)) continue;
      const ov = Math.min(anchor.topF + anchor.hF, it.topF + it.hF) - Math.max(anchor.topF, it.topF);
      if (ov <= 0) continue;
      const ratio = ov / Math.max(0.0001, Math.min(anchor.hF, it.hF));
      if (ratio > bestOverlap) { bestOverlap = ratio; best = ln; }
    }
    if (best && bestOverlap >= 0.4) {
      best.items.push(it);
      const r = best.leftF + best.wF;
      const nR = it.leftF + it.wF;
      best.leftF = Math.min(best.leftF, it.leftF);
      best.topF = Math.min(best.topF, it.topF);
      best.wF = Math.max(r, nR) - best.leftF;
      best.hF = Math.max(best.topF + best.hF, it.topF + it.hF) - best.topF;
    } else {
      lines.push({ str: '', items: [it], leftF: it.leftF, topF: it.topF, wF: it.wF, hF: it.hF });
    }
  }
  for (const ln of lines) {
    ln.items.sort((a, b) => a.leftF - b.leftF);
    let s = '';
    for (let i = 0; i < ln.items.length; i++) {
      const it = ln.items[i];
      if (i > 0) {
        const prev = ln.items[i - 1];
        const gap = it.leftF - (prev.leftF + prev.wF);
        if (gap > 0.15 * Math.max(prev.hF, it.hF)) s += ' ';
      }
      s += it.str;
    }
    ln.str = s;
  }
  return lines;
}

// ─── AUDIT FIX 1 — recursive XY-cut (column zones) ───────────────────────────

/**
 * One vertical pass: partition items by full-height vertical whitespace
 * gutters. Returns null when no trustworthy gutter exists (any item crossing
 * a candidate gutter kills it — e.g. a full-width heading over two columns).
 */
function tryVerticalColumnCut(items: PdfTextItem[], minGutter: number): PdfTextItem[][] | null {
  // Sweep over item x-intervals: a gap where NOTHING is open is a gutter.
  type Edge = { x: number; kind: 0 | 1 }; // 0 = close, 1 = open (closes first)
  const edges: Edge[] = [];
  for (const it of items) {
    const l = it.leftPt;
    const r = it.leftPt + it.widthPt;
    if (!(r > l)) continue;
    edges.push({ x: l, kind: 1 }, { x: r, kind: 0 });
  }
  edges.sort((a, b) => (a.x - b.x) || (a.kind - b.kind));
  const gutters: Array<{ lo: number; hi: number }> = [];
  let open = 0;
  let prevX = edges.length > 0 ? edges[0].x : 0;
  for (const e of edges) {
    if (open === 0 && e.x - prevX >= minGutter) {
      gutters.push({ lo: prevX, hi: e.x });
    }
    if (e.kind === 1) open += 1; else open = Math.max(0, open - 1);
    prevX = Math.max(prevX, e.x);
  }
  if (gutters.length === 0) return null;
  const bounds: Array<{ lo: number; hi: number }> = [];
  let lo = -Infinity;
  for (const g of gutters) {
    bounds.push({ lo, hi: g.lo });
    lo = g.hi;
  }
  bounds.push({ lo, hi: Infinity });
  const zones: PdfTextItem[][] = bounds.map(() => []);
  for (const it of items) {
    const cx = it.leftPt + it.widthPt / 2;
    let placed = false;
    for (let z = 0; z < bounds.length; z++) {
      if (cx >= bounds[z].lo && cx < bounds[z].hi) { zones[z].push(it); placed = true; break; }
    }
    if (!placed) zones[0].push(it); // never drop an item
  }
  const filled = zones.filter((z) => z.length > 0);
  return filled.length > 1 ? filled : null;
}

/**
 * One horizontal pass: full-width horizontal whitespace bands (row gutters).
 * Returns null when the page is one continuous band.
 */
function tryHorizontalRowBands(items: PdfTextItem[], minRowGap: number): PdfTextItem[][] | null {
  type Edge = { y: number; kind: 0 | 1 };
  const edges: Edge[] = [];
  for (const it of items) {
    // Cover box in pt space, bottom-origin (matches the extraction geometry).
    const top = it.baselinePt + it.heightPt * 0.85;
    const bottom = it.baselinePt - it.heightPt * 0.25;
    if (!(top > bottom)) continue;
    // An interval OPENS at its bottom and closes at its top (the sweep's
    // kind 1 = open, kind 0 = close — closes sort before opens at ties so
    // touching rows never produce a false gap).
    edges.push({ y: bottom, kind: 1 }, { y: top, kind: 0 });
  }
  edges.sort((a, b) => (a.y - b.y) || (a.kind - b.kind));
  const cuts: number[] = [];
  let open = 0;
  let prevY = edges.length > 0 ? edges[0].y : 0;
  for (const e of edges) {
    if (open === 0 && e.y - prevY >= minRowGap) {
      cuts.push((prevY + e.y) / 2);
    }
    if (e.kind === 1) open += 1; else open = Math.max(0, open - 1);
    prevY = Math.max(prevY, e.y);
  }
  if (cuts.length === 0) return null;
  const bands: PdfTextItem[][] = cuts.map(() => []).concat([[]]);
  for (const it of items) {
    const midY = it.baselinePt;
    let idx = 0;
    while (idx < cuts.length && midY > cuts[idx]) idx += 1;
    bands[idx].push(it);
  }
  // bottom-origin pt: band 0 is the LOWEST band — reverse so the bands come
  // top → bottom (reading order) for the per-band zone pass.
  return bands.reverse().filter((b) => b.length > 0);
}

/**
 * AUDIT FIX 1 — recursive XY-cut, the import structure pass. Split a page's
 * text items into COLUMN ZONES so line grouping and paragraph fusion run PER
 * ZONE. Why: `groupItemsIntoLines` groups by baseline, so on a 2-column page
 * (or a table) column 1's row and column 2's row sit on the SAME baseline
 * and used to merge into ONE broken line — "the contract's clause ran into
 * the next column's text".
 *
 * Pass 1 — strict vertical cut: a full-height gutter that NO item crosses.
 * A gutter must be ≥ 2.5 × space width (space ≈ 0.30 em of the median font
 * size) so intra-word kerning gaps never split a column.
 *
 * Pass 2 (fallback) — a centered heading spanning both columns kills every
 * full-height gutter, so the cut recurses: horizontal row bands first
 * (full-width whitespace ≥ 1.2 × median em), then a strict vertical cut
 * PER BAND. Heading zone → body left zone → body right zone; bands
 * concatenate top → bottom, zones left → right = reading order.
 *
 * @returns zones in reading order; a single zone when no trustworthy cut exists.
 */
export function splitItemsIntoColumnZones(items: PdfTextItem[]): PdfTextItem[][] {
  if (items.length < 4) return [items];
  // Median em height → robust space-width estimate (spaces ≈ 0.30 em).
  const sizes = items.map((it) => it.heightPt).sort((a, b) => a - b);
  const hMed = sizes[Math.floor(sizes.length / 2)] || 10;
  const minGutter = Math.max(8, 2.5 * 0.30 * hMed);
  const strict = tryVerticalColumnCut(items, minGutter);
  if (strict) return strict;
  const minRowGap = Math.max(6, 1.2 * hMed);
  const bands = tryHorizontalRowBands(items, minRowGap);
  if (bands && bands.length > 1) {
    const out: PdfTextItem[][] = [];
    for (const band of bands) {
      const zones = tryVerticalColumnCut(band, minGutter);
      if (zones) out.push(...zones);
      else out.push(band);
    }
    if (out.length > 1) return out;
  }
  return [items];
}

/** The line whose cover rect contains the point (fraction space). */
export function findLineAt(
  lines: PdfTextLine[] | null,
  xF: number,
  yF: number,
): PdfTextLine | null {
  if (!lines || lines.length === 0) return null;
  for (let i = lines.length - 1; i >= 0; i--) {
    const ln = lines[i];
    if (xF >= ln.leftF && xF <= ln.leftF + ln.wF && yF >= ln.topF && yF <= ln.topF + ln.hF) {
      return ln;
    }
  }
  return null;
}

/**
 * Forgiving line hit-test: exact hit first, then the NEAREST line within a
 * small vertical tolerance (and near the line's x-range).
 *
 * The exact cover band of a 12 pt line is only ~6 px on screen — a human
 * click (or a finger tap) 2 px off used to MISS the line entirely and drop
 * a brand-new empty text box on top of the original text, which looked like
 * "dual text" and "broken structure". Snapping to the nearest line in the
 * gap makes click-to-edit behave like Word/Sejda: a click ON or NEAR a line
 * always edits that line; only genuinely empty areas start a new box.
 */
export function findLineNear(
  lines: PdfTextLine[] | null,
  xF: number,
  yF: number,
  toleranceF = 0.008,
): PdfTextLine | null {
  const exact = findLineAt(lines, xF, yF);
  if (exact) return exact;
  if (!lines || lines.length === 0) return null;
  let best: PdfTextLine | null = null;
  let bestDist = Infinity;
  for (const ln of lines) {
    // x must sit near the line's span. The RIGHT side gets a generous slack
    // (0.10 ≈ 60 pt on letter): aiming at the end of a sentence or the empty
    // run-out after the last glyph is the most common human click on a line,
    // and missing it used to drop a stray new text box or clear the
    // selection instead of opening the line (Word selects the line there).
    if (xF < ln.leftF - 0.02 || xF > ln.leftF + ln.wF + 0.10) continue;
    const dTop = Math.max(0, ln.topF - yF);
    const dBot = Math.max(0, yF - (ln.topF + ln.hF));
    const d = Math.max(dTop, dBot);
    if (d > toleranceF) continue;
    if (d < bestDist) { bestDist = d; best = ln; }
  }
  return best;
}

/**
 * Caret character index for a click inside a line, so the inline editor
 * places the cursor exactly where the user pointed (Word behavior).
 *
 * Widths are approximated proportionally (font-agnostic), which lands the
 * caret within a character or two — plenty for typing/backspace flows.
 */
export function caretOffsetInLine(line: PdfTextLine, xF: number): number {
  let base = 0;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (const it of line.items) {
    const rightF = it.leftF + it.wF;
    if (xF >= it.leftF && xF <= rightF) {
      // Proportional walk inside this run.
      const rel = it.wF > 0 ? (xF - it.leftF) / it.wF : 0;
      const chars = [...it.str];
      let acc = 0; // cumulative width units
      const total = chars.reduce((m, c) => m + Math.max(0.6, c.charCodeAt(0) >= 0x100 ? 2 : 1), 0) || 1;
      let local = chars.length;
      for (let i = 0; i < chars.length; i++) {
        const w = Math.max(0.6, chars[i].charCodeAt(0) >= 0x100 ? 2 : 1);
        if ((acc + w / 2) / total >= rel) { local = i; break; }
        acc += w;
      }
      return base + local;
    }
    const d = xF < it.leftF ? it.leftF - xF : xF - rightF;
    if (d >= 0 && d < bestDist) {
      bestDist = d;
      bestIdx = base + (xF < it.leftF ? 0 : it.str.length);
    }
    base += it.str.length + 1; // the joiner space added by groupItemsIntoLines
  }
  return bestIdx;
}

export interface WordRange {
  /** The clicked word's text (single token, no surrounding whitespace). */
  str: string;
  /** Word left edge as a fraction of page width. */
  leftF: number;
  /** Word width as a fraction of page width. */
  wF: number;
}

/**
 * Word-level range inside a text run for a clicked x (fraction space).
 *
 * pdf.js often merges a whole line — sometimes a whole paragraph — into ONE
 * text run, so covering the full run on click whites out far more than the
 * user aimed at. Splitting the run into word tokens and mapping proportional
 * widths onto the run's cover rect gives Word/PowerPoint-style precision:
 * clicking ONE word affects only that word.
 *
 * `measure` (optional) is a 2D canvas context used for proportional glyph
 * widths; when omitted, character counts approximate the split. Proportions
 * are font-agnostic, so any measuring font works.
 */
export function findWordRangeAt(
  t: PdfTextItem,
  xF: number,
  measure?: CanvasRenderingContext2D | null,
): WordRange | null {
  const rel = xF - t.leftF;
  if (rel < -0.005 || rel > t.wF + 0.005) return null;
  const tokens = t.str.split(/(\s+)/).filter((s) => s.length > 0);
  const wordCount = tokens.reduce((m, s) => m + (s.trim() ? 1 : 0), 0);
  if (wordCount <= 1 || t.wF <= 0) {
    return { str: t.str, leftF: t.leftF, wF: t.wF };
  }
  // Deterministic char-count proportions — the baseline split. Char counts
  // are font-agnostic but approximate; canvas metrics refine them below.
  let widths: number[] = tokens.map((s) => Math.max(1, s.length));
  if (measure) {
    try {
      measure.save();
      // Set the font INSIDE this function: the shared measuring canvas may be
      // left in any state by other callers (unloaded fonts, scaled sizes),
      // which silently corrupts every proportion.
      measure.font = '10px sans-serif';
      const m = tokens.map((s) => measure.measureText(s).width);
      measure.restore();
      const charTotal = widths.reduce((a, b) => a + b, 0);
      const mTotal = m.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
      const allSane = m.every((w) => Number.isFinite(w) && w >= 0);
      // Guard against silently-broken metrics: the measured total must be a
      // plausible multiple of the char-count estimate (Latin text ≈ 2-8 px
      // per char at 10px). A broken context measures ≈1 px per char or 0.
      const ratio = charTotal > 0 ? mTotal / charTotal : 0;
      if (allSane && ratio > 1.5 && ratio < 12) {
        widths = m.map((w, i) => (Number.isFinite(w) && w > 0 ? w : widths[i]));
      }
    } catch {
      /* keep char-count widths */
    }
  }
  const total = widths.reduce((a, b) => a + b, 0) || 1;
  // Local helper: range for token i, validated so it always brackets the
  // click point (guarantees the cover lands under the cursor).
  const rangeFor = (i: number): WordRange => {
    let acc = 0;
    for (let k = 0; k < i; k++) acc += widths[k];
    const leftF = t.leftF + (acc / total) * t.wF;
    const wF = (widths[i] / total) * t.wF;
    return { str: tokens[i], leftF, wF };
  };
  const brackets = (r: WordRange) =>
    xF >= r.leftF - 0.01 && xF <= r.leftF + r.wF + 0.01;
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i].trim()) continue;
    const r = rangeFor(i);
    if (xF >= r.leftF && xF <= r.leftF + r.wF) return r;
  }
  // Click landed on whitespace between words → nearest word whose range is
  // closest to the click x (avoids the run-start bias a degraded measurement
  // could otherwise introduce).
  let best: WordRange | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i].trim()) continue;
    const r = rangeFor(i);
    const d = xF < r.leftF ? r.leftF - xF : xF - (r.leftF + r.wF);
    if (d >= 0 && d < bestDist) { bestDist = d; best = r; }
  }
  if (best) {
    // Trust the bracketing check over raw proportions: if the closest word
    // does not actually contain the click, the split itself is unreliable —
    // fall back to the whole run so the edit stays predictable.
    return brackets(best) ? best : { str: t.str, leftF: t.leftF, wF: t.wF };
  }
  return { str: t.str, leftF: t.leftF, wF: t.wF };
}
