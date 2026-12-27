// Notepad-grade PDF text editing — shared engine.
//
// The Edit PDF tool renders every paragraph of the original document as a
// transparent `contenteditable` block positioned exactly over the page
// canvas. The original glyphs are erased from the canvas (white-out with a
// sampled background color), so the blocks ARE the document — typing,
// backspace, Enter, selection and highlight behave exactly like Notepad or
// Word, and the same segment model drives the pdf-lib export, so what you
// see is exactly what gets saved.
//
// This module is pure (no React) and shared by the Edit PDF and Text to PDF
// tools.

import { groupItemsIntoLines, itemFontSize, splitItemsIntoColumnZones, type PdfTextItem, type PdfTextLine } from '@/lib/pdf-text-items';

// ─── Types ───────────────────────────────────────────────────────────────────

/** A rectangle (PDF-point space, top-left origin) that hides original glyphs. */
export interface NotepadCover {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Page background color sampled around the hidden text. */
  color: string;
}

export interface NotepadBlock {
  id: string;
  page: number;
  /** Left edge in PDF points (top-left origin space). */
  x: number;
  /** Top edge in PDF points (top-left origin space). */
  y: number;
  /** Wrapping width in PDF points (block spans to the page's text column). */
  width: number;
  fontSize: number;
  fontId: string;
  color: string;
  align: 'left' | 'center' | 'right' | 'justify';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  /** Paragraph indent in pt — shifts the left edge in, shrinking the wrap
   *  width by the same amount (Ctrl+] / Ctrl+[ via the Align menu). */
  indentPt?: number;
  /** Line height as a multiple of font size (matches the original leading). */
  lineFactor: number;
  /** Clickable link applied to the whole block (URI annotation on export). */
  link?: string;
  /** Serialized inline content (may contain <mark>, <b>, <i>, <u>, <div>, <br>). */
  html: string;
  /** Original-glyph covers this block is responsible for. */
  covers: NotepadCover[];
  /** 'original' = born from PDF text (keeps its covers when emptied). */
  origin: 'original' | 'new';
  /** Frozen baseline height (pt) captured once when the block was
   *  established — the derived layout solver's "original text extent".
   *  Imported paragraphs use their original line count × leading, so a
   *  substitute font wrapping onto extra lines pushes neighbours instead
   *  of overlapping them. Absent → the solver falls back to the measured
   *  height at first solve. */
  baselineHpt?: number;
  /** TRUE for invisible, non-clickable cover holders: boxes that own
   *  whiteout covers only (left behind when a block with covers moves to
   *  another page by a Page Break). Never rendered, never editable, never
   *  pushing anything in the layout solve. */
  coverHolder?: boolean;
  /** Cross-page flow identity (verified bug 7): blocks produced by the
   *  overflow auto-split share one storyId; storyOrder counts the
   *  continuation from 0. Future live cross-page editing keys off these. */
  storyId?: string;
  storyOrder?: number;
}

/** One styled run of a block's content (concatenation = the full text). */
export interface BlockSeg {
  text: string;
  /** Highlight color (#rrggbb) or null. */
  mark?: string | null;
  /** Inline text color (#rrggbb) from <span style="color">, or null to use
   *  the block's base color (Fix 5: Text Color on the exact selection). */
  color?: string | null;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** Inline <del> line-through (More Text menu). */
  strike?: boolean;
  /** Inline <sub> (More Text menu). */
  sub?: boolean;
  /** Inline <sup> (More Text menu). */
  sup?: boolean;
}

// ─── Character sanitizing ────────────────────────────────────────────────────

const WINANSI_SPECIAL = '\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178';

/**
 * Strip characters the standard PDF fonts cannot encode (WinAnsi charset).
 * Tabs collapse to a single space. Used both for drawing and as the test of
 * whether a run of original text can be represented at all: only items where
 * `sanitizeWinAnsi(str) === str` are converted into editable blocks —
 * anything else (CJK, emoji, exotic scripts) stays untouched in the PDF so
 * no content is ever lost.
 */
export function sanitizeWinAnsi(s: string): string {
  let out = '';
  for (const ch of s) {
    if (ch === '\t') { out += ' '; continue; }
    const code = ch.codePointAt(0) ?? 0;
    const ok = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WINANSI_SPECIAL.includes(ch);
    if (ok) out += ch;
  }
  return out;
}

/** Convert any CSS color string (hex / rgb / rgba) to a #rrggbb hex string. */
export function cssColorToHex(css: string | undefined | null, fallback: string): string {
  if (!css) return fallback;
  const s = css.trim().toLowerCase();
  if (s === 'transparent' || s === 'rgba(0, 0, 0, 0)') return fallback;
  const hexm = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hexm) {
    const m = hexm[1];
    if (m.length === 3) return '#' + m.split('').map((c) => c + c).join('');
    return '#' + m;
  }
  const rgbm = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
  if (rgbm) {
    const hex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return `#${hex(Number(rgbm[1]))}${hex(Number(rgbm[2]))}${hex(Number(rgbm[3]))}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = (hex || '#000000').replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Block DOM → segments ────────────────────────────────────────────────────

const INLINE_BLOCK_TAGS = new Set(['DIV', 'P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE']);

interface SegStyle {
  mark?: string | null;
  color?: string | null;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  sub?: boolean;
  sup?: boolean;
}

function segStyleEqual(a: SegStyle, b: SegStyle): boolean {
  return (a.mark ?? null) === (b.mark ?? null)
    && (a.color ?? null) === (b.color ?? null)
    && !!a.bold === !!b.bold
    && !!a.italic === !!b.italic
    && !!a.underline === !!b.underline
    && !!a.strike === !!b.strike
    && !!a.sub === !!b.sub
    && !!a.sup === !!b.sup;
}

function accumulateStyle(el: HTMLElement, st: SegStyle): SegStyle {
  const next: SegStyle = { ...st };
  const tag = el.tagName;
  if (tag === 'B' || tag === 'STRONG') next.bold = true;
  const fw = el.style?.fontWeight;
  if (fw && (fw === 'bold' || Number(fw) >= 600)) next.bold = true;
  if (tag === 'I' || tag === 'EM') next.italic = true;
  if (el.style?.fontStyle === 'italic') next.italic = true;
  if (tag === 'U') next.underline = true;
  const td = el.style?.textDecorationLine || el.style?.textDecoration;
  if (td && td.includes('underline')) next.underline = true;
  // More Text menu inline styles: <del> strikethrough, <sub>, <sup>.
  if (tag === 'DEL' || tag === 'S') next.strike = true;
  if (td && td.includes('line-through')) next.strike = true;
  if (tag === 'SUB') next.sub = true;
  if (el.style?.verticalAlign === 'sub') next.sub = true;
  if (tag === 'SUP') next.sup = true;
  if (el.style?.verticalAlign === 'super') next.sup = true;
  // Fix 5 — inline text color from <span style="color: ..."> (Text Color on
  // the exact selection): captured per-run so the export paints the same RGB.
  const inlineColor = el.style?.color;
  if (inlineColor && inlineColor !== 'inherit' && inlineColor !== 'currentcolor') {
    const hex = cssColorToHex(inlineColor, '');
    if (hex) next.color = hex;
  }
  if (tag === 'MARK') {
    const bg = cssColorToHex(el.style?.backgroundColor ?? el.getAttribute('bgcolor'), null as unknown as string);
    if (bg) next.mark = bg;
  } else {
    const bg = el.style?.backgroundColor;
    if (bg) {
      const hex = cssColorToHex(bg, '');
      if (hex) next.mark = hex;
    }
  }
  return next;
}

/**
 * Walk a block element's DOM into an ordered list of styled segments.
 * Block boundaries (<div>, <p>, <br>) become "\n", so the concatenation of
 * all segment texts is the exact visual text of the block.
 */
export function collectBlockSegments(root: Node): BlockSeg[] {
  const out: BlockSeg[] = [];
  const push = (text: string, st: SegStyle) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && segStyleEqual(last, st)) last.text += text;
    else out.push({ text, ...st });
  };
  const visit = (node: Node, st: SegStyle, depth: number) => {
    if (node.nodeType === Node.TEXT_NODE) {
      push(node.textContent ?? '', st);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === 'BR') { push('\n', st); return; }
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
    const next = accumulateStyle(el, st);
    if (depth > 0 && INLINE_BLOCK_TAGS.has(el.tagName)) push('\n', st);
    for (const c of Array.from(el.childNodes)) visit(c, next, depth + 1);
    // A block element that produced no line break (empty div) still ends a line.
    if (INLINE_BLOCK_TAGS.has(el.tagName) && el.childNodes.length === 0) push('\n', st);
  };
  for (const c of Array.from(root.childNodes)) visit(c, {}, 0);
  // FIX 5 — sibling line elements (<div>/<p> lines inside one block) whose
  // boundary reads as two WORD fragments carry the ONE inter-word space the
  // line boundary consumed: when the previous line does not end with
  // whitespace or '-' and the next line does not start with whitespace, a
  // single ' ' is emitted at the seam (before the '\n'). Every wrap-based
  // consumer (wrapSegmentsToVisualLines / export) trims the space at the
  // hard break, so rendering and measurements are unchanged — but re-joined
  // plain text (search, fontkit line counting, merged fragments) can never
  // fuse "the" + "cursor" into "thecursor". The scan crosses SEGMENT
  // boundaries (a bold run ending a line, then a "\n" run opening the next).
  const endsWithWordChar = (si: number, pos: number): boolean => {
    for (let s = si; s >= 0; s--) {
      const t = out[s].text;
      const from = s === si ? pos : t.length;
      for (let c = from - 1; c >= 0; c--) {
        const ch = t[c];
        if (ch === '\u200B') continue; // zero-width: invisible, never blocks
        return /[^\s-]/.test(ch);
      }
    }
    return false;
  };
  const startsWithNonWs = (si: number, pos: number): boolean => {
    for (let s = si; s < out.length; s++) {
      const t = out[s].text;
      const from = s === si ? pos : 0;
      for (let c = from; c < t.length; c++) {
        const ch = t[c];
        if (ch === '\u200B') continue;
        return ch !== '\n' && !/\s/.test(ch);
      }
    }
    return false;
  };
  for (let s = 0; s < out.length; s++) {
    const t = out[s].text;
    if (!t.includes('\n')) continue;
    let rebuilt = '';
    for (let c = 0; c < t.length; c++) {
      if (t[c] === '\n' && endsWithWordChar(s, c) && startsWithNonWs(s, c + 1)) rebuilt += ' ';
      rebuilt += t[c];
    }
    out[s].text = rebuilt;
  }
  // A trailing empty line is never meaningful.
  return out;
}

/** Concatenated plain text of a block's segments. */
export function segmentsToPlainText(segs: BlockSeg[]): string {
  return segs.map((s) => s.text).join('');
}

/** Plain text → block HTML (one <div> per line — matches browser Enter). */
export function plainTextToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => (line ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>'))
    .join('');
}

// ─── Segment wrapping (shared by preview measurements and PDF export) ───────

export interface SegStyleKey {
  mark?: string | null;
  color?: string | null;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  sub?: boolean;
  sup?: boolean;
}

export interface WrappedRun {
  text: string;
  width: number;
  style: SegStyleKey;
  underline: boolean;
}

export interface WrappedLine {
  runs: WrappedRun[];
  width: number;
}

export type MeasureFn = (text: string, style: SegStyleKey) => number;

function styleKeyOf(s: BlockSeg): SegStyleKey & { underline: boolean } {
  return { mark: s.mark ?? null, color: s.color ?? null, bold: !!s.bold, italic: !!s.italic, underline: !!s.underline, strike: !!s.strike, sub: !!s.sub, sup: !!s.sup };
}

/**
 * TEST_52/53 — iterate a string by USER-PERCEIVED characters, never raw code
 * points: emoji ZWJ sequences (👨‍👩‍👧‍👦), flags, and Indic/Arabic conjuncts
 * are single graphemes built from several code points. Splitting between
 * those code points corrupts the text visually (broken conjuncts, half an
 * emoji family). Intl.Segmenter provides the real boundaries; the fallback
 * (Array.from) is still surrogate-pair safe.
 */
function graphemesOf(s: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
      const out: string[] = [];
      for (const part of seg.segment(s)) out.push(part.segment);
      return out;
    } catch { /* fall through */ }
  }
  return Array.from(s);
}

/**
 * Greedy word-wrap of styled segments into visual lines no wider than
 * `maxWidth`. Explicit "\n" segments force hard breaks. Words wider than the
 * whole line are split character-by-character (long URLs never overflow).
 */
export function wrapSegmentsToVisualLines(segs: BlockSeg[], maxWidth: number, measure: MeasureFn): WrappedLine[] {
  const lines: WrappedLine[] = [];
  let cur: WrappedRun[] = [];
  let curW = 0;

  const flush = (keepBoundarySpace = false) => {
    // FIX 4.3 — at a SOFT line-wrap boundary (a word moved to the next line)
    // the inter-word space must survive: keep exactly ONE trailing space run
    // so re-joining the wrapped halves (pull-up, story merge) never fuses
    // "the" + "paragraph" into "theparagraph". Hard breaks and end-of-text
    // flushes still trim trailing whitespace so center/right alignment
    // stays honest.
    if (keepBoundarySpace) {
      while (cur.length > 1 && /^\s+$/.test(cur[cur.length - 1].text) && /^\s+$/.test(cur[cur.length - 2].text)) {
        curW -= cur[cur.length - 1].width;
        cur.pop();
      }
    } else {
      while (cur.length > 0 && /^\s+$/.test(cur[cur.length - 1].text)) {
        curW -= cur[cur.length - 1].width;
        cur.pop();
      }
    }
    if (cur.length > 0) lines.push({ runs: cur, width: curW });
    cur = [];
    curW = 0;
  };

  for (const seg of segs) {
    const style = styleKeyOf(seg);
    if (!seg.text) continue;
    // Split the segment into hard lines first.
    const parts = seg.text.split('\n');
    for (let pi = 0; pi < parts.length; pi++) {
      if (pi > 0) flush(); // hard break
      const chunk = parts[pi];
      if (!chunk) continue;
      const tokens = chunk.split(/(\s+)/).filter((t) => t.length > 0);
      for (const tok of tokens) {
        const isSpace = /^\s+$/.test(tok);
        const w = measure(tok, style);
        if (isSpace) {
          if (cur.length === 0) continue; // no leading space on a line
          cur.push({ text: tok, width: w, style, underline: style.underline });
          curW += w;
          continue;
        }
        if (curW > 0 && curW + w > maxWidth) flush(true);
        if (w > maxWidth && cur.length === 0) {
          // Hard-split an oversized word (URLs, long unbroken strings).
          // Grapheme-safe: a ZWJ emoji or an Indic conjunct inside the token
          // never loses part of itself to a line boundary (TEST_52/53).
          let buf = '';
          let bufW = 0;
          for (const ch of graphemesOf(tok)) {
            const cw = measure(ch, style);
            if (buf && bufW + cw > maxWidth) {
              cur.push({ text: buf, width: bufW, style, underline: style.underline });
              curW += bufW;
              flush();
              buf = ch;
              bufW = cw;
            } else {
              buf += ch;
              bufW += cw;
            }
          }
          if (buf) {
            cur.push({ text: buf, width: bufW, style, underline: style.underline });
            curW += bufW;
          }
          continue;
        }
        cur.push({ text: tok, width: w, style, underline: style.underline });
        curW += w;
      }
    }
  }
  flush();
  return lines;
}

// ─── Bullets / links / URLs ──────────────────────────────────────────────────

export const BULLET_PREFIX = '\u2022 ';

/** Every list marker the editor understands (Fix 7 bullet styles included). */
export const LIST_MARKER_RE = /^(\s*)(?:[\u2022\u2023\u25CF\u00B7\u2219\u25E6\u25AA\u25A0\u2713\u2714\u2794\u2192\-*\u2013\u2014]\s+|\d{1,3}[.)]\s+)/;

export function isBulletStart(s: string): boolean {
  return LIST_MARKER_RE.test(s.trimStart());
}

/** Supported bullet/list styles for the Bullets menu (Fix 7). */
export type BulletStyleId = 'disc' | 'circle' | 'square' | 'check' | 'arrow' | 'number';

export const BULLET_STYLES: Record<BulletStyleId, { glyph: string; label: string }> = {
  disc: { glyph: '\u2022', label: 'Solid Disc' },
  circle: { glyph: '\u25E6', label: 'Hollow Circle' },
  square: { glyph: '\u25AA', label: 'Square' },
  check: { glyph: '\u2713', label: 'Checkmark' },
  arrow: { glyph: '\u2794', label: 'Arrow' },
  number: { glyph: '1.', label: 'Numbered List' },
};

function bulletMarkerFor(styleId: BulletStyleId, lineIndex: number): string {
  if (styleId === 'number') return `${lineIndex + 1}. `;
  return `${BULLET_STYLES[styleId].glyph} `;
}

/**
 * Toggle a bullet/list style over the block's lines (Fix 7).
 *  - styleId === null    → strip every list marker (remove list).
 *  - every non-empty line already carries EXACTLY this style → toggle off.
 *  - otherwise → replace any existing markers and apply the new style
 *    (numbered lists get per-line 1. 2. 3. numbering).
 */
export function toggleBulletListLines(text: string, styleId: BulletStyleId | null): string {
  const lines = text.split('\n');
  if (styleId === null) {
    return lines.map((l) => l.replace(LIST_MARKER_RE, '$1')).join('\n');
  }
  const styleRe = styleId === 'number'
    ? /^\s*\d{1,3}[.)]\s+/
    : new RegExp(`^\\s*${BULLET_STYLES[styleId].glyph}\\s+`);
  const nonEmpty = lines.filter((l) => l.trim());
  const allStyled = nonEmpty.length > 0 && nonEmpty.every((l) => styleRe.test(l));
  if (allStyled) {
    // Toggle off: strip this style's markers.
    return lines.map((l) => l.replace(styleRe, '')).join('\n');
  }
  let n = 0;
  return lines
    .map((l) => {
      const stripped = l.replace(LIST_MARKER_RE, '$1');
      if (!stripped.trim()) return stripped;
      return bulletMarkerFor(styleId, n++) + stripped;
    })
    .join('\n');
}

/** Back-compat single-style toggle (plain \u2022 disc). */
export function toggleBulletLines(text: string): string {
  const lines = text.split('\n');
  const hasBullet = lines.some((l) => LIST_MARKER_RE.test(l));
  return lines
    .map((l) => (hasBullet ? l.replace(LIST_MARKER_RE, '$1') : l.trim() ? BULLET_PREFIX + l : l))
    .join('\n');
}

export function looksLikeUrl(s: string): boolean {
  return /^(https?:\/\/|www\.)[^\s]+$/i.test(s.trim());
}

export function normalizeUrl(s: string): string | null {
  const t = (s ?? '').trim();
  if (!t || /\s/.test(t)) return null;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

// ─── Original page text → paragraph blocks ───────────────────────────────────

export interface PageParagraph {
  /** Left edge in pt. */
  xPt: number;
  /** Top edge of the first line box in pt (top-left origin). */
  yPt: number;
  /** Dominant font size in pt. */
  fontSize: number;
  /** Wrapping width in pt (spans the page's text column). */
  widthPt: number;
  /** Full text of the paragraph (lines joined with spaces / de-hyphenated). */
  text: string;
  /** Line height factor derived from the original leading. */
  lineFactor: number;
  /** Member items — the exact original glyph boxes this paragraph replaces. */
  items: PdfTextItem[];
  /** Suggested css font id for the paragraph (same class as the original). */
  fontId: string;
  align: 'left' | 'center' | 'right';
  /** AUDIT FIX 5 — the whole paragraph rendered in a bold face (headings,
   *  emphasized body text). Detected geometrically (real width vs the
   *  predicted regular-face width of the same text); italic carries no
   *  reliable signal through getTextContent and stays flat. */
  bold: boolean;
}

/** Median of a numeric array (robust against outliers). */
function median(vals: number[]): number {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function lineFontLine(line: PdfTextLine): number {
  // Dominant size of the line = median of member item sizes.
  return median(line.items.map((it) => itemFontSize(it)));
}

/**
 * FIX 5 — rebuild ONE visual line's text from its member items, emitting the
 * single inter-word space whenever two adjacent same-line items sit apart by
 * MORE than 0.16 × spaceWidthPt (`item.leftPt − prevItemRightPt`). The
 * generic line builder only inserts a space on large gaps (0.15 × item
 * HEIGHT); tight inter-word kerning gaps (a fraction of the SPACE glyph's
 * width) used to vanish, fusing "the" + "cursor" into "thecursor" on
 * import. Zero-width joins (items overlapping or touching) stay fused —
 * real word gaps always measure positive. A boundary that already carries
 * whitespace never gains a second space.
 */
export function lineTextWithGapSpaces(line: PdfTextLine, pageWpt: number): string {
  const items = [...line.items].sort((a, b) => a.leftF - b.leftF);
  let s = '';
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (i > 0) {
      const prev = items[i - 1];
      const leftPt = it.leftF * pageWpt;
      const prevRightPt = (prev.leftF + prev.wF) * pageWpt;
      // The SPACE glyph is ≈ 0.25 em in every face the import maps to.
      const spaceWidthPt = Math.max(1, itemFontSize(it) * 0.25);
      const gap = leftPt - prevRightPt;
      const boundaryHasSpace = /\s$/.test(s) || /^\s/.test(it.str);
      if (!boundaryHasSpace && gap > 0.16 * spaceWidthPt) s += ' ';
    }
    s += it.str;
  }
  return s;
}

/** Map the pdf.js CSS font family of a run to our closest bundled font. */
export function fontFamilyToFontId(family?: string): string {
  const f = (family ?? '').toLowerCase();
  if (f.includes('mono') || f.includes('courier')) return 'courier';
  if (f.includes('serif') || f.includes('roman') || f.includes('times') || f.includes('georgia') || f.includes('garamond') || f.includes('book')) return 'times';
  return 'helvetica';
}

/**
 * Merge pdf.js visual lines into Notepad-style paragraph blocks.
 *
 * Rules (Fix 2 of the Notepad architecture):
 *  1. Lines are ordered top-to-bottom, left-to-right.
 *  2. A line joins an open paragraph when the baseline gap is < 1.3 × font
 *     size, the left edge is within 40 pt (bullet hanging indents included),
 *     the size matches, and the line does not start a new bullet/number.
 *  3. A line that starts with a bullet glyph or "1." numbering always opens
 *     its own block, and its following indented lines merge into it.
 */
export function mergeLinesIntoParagraphs(
  lines: PdfTextLine[],
  pageWpt: number,
  pageHpt: number,
  predictWidth?: (text: string, fontId: string, fontSize: number) => number,
): PageParagraph[] {
  if (lines.length === 0) return [];
  const sorted = [...lines].sort((a, b) => (a.topF - b.topF) || (a.leftF - b.leftF));

  // Page text column: the widest span the body text occupies. Used by the
  // full-width continuation test (a wrap line ends near this right edge).
  const colMaxRight = Math.max(...sorted.map((l) => (l.leftF + l.wF) * pageWpt));
  const colMinLeft = Math.min(...sorted.map((l) => l.leftF * pageWpt));
  const colW = Math.max(1, colMaxRight - colMinLeft);

  interface Group {
    lines: PdfTextLine[];
    lastBaseline: number; // pt from top
    minLeft: number; // pt
    fontSize: number;
    family?: string;
    /** Right edge (pt) of the group's most recently added line. */
    lastRight: number;
  }
  const groups: Group[] = [];

  for (const ln of sorted) {
    const fs = lineFontLine(ln);
    const leftPt = ln.leftF * pageWpt;
    const baselinePt = ln.items[0].baselineTopF * pageHpt;
    const rightPt = (ln.leftF + ln.wF) * pageWpt;
    const family = ln.items[0]?.fontFamily;
    // A bullet/number line always opens its own block (Neverepad rule).
    if (isBulletStart(ln.str)) {
      groups.push({ lines: [ln], lastBaseline: baselinePt, minLeft: leftPt, fontSize: fs, family, lastRight: rightPt });
      continue;
    }
    let target: Group | null = null;
    // Search the most recent groups for a paragraph this line continues.
    for (let g = groups.length - 1; g >= Math.max(0, groups.length - 14); g--) {
      const cand = groups[g];
      const sizeOk = Math.abs(fs - cand.fontSize) <= Math.max(1, cand.fontSize * 0.2);
      if (!sizeOk) continue;
      const gap = baselinePt - cand.lastBaseline;
      if (gap <= 0 || gap > 1.85 * Math.max(fs, cand.fontSize)) continue;
      const leftDelta = leftPt - cand.minLeft;
      if (leftDelta < -6 || leftDelta > 40) continue;
      // Continuation test: either a tight leading (≤ 1.3× — the historical
      // rule, safe for indented continuations) or the previous line wrapped
      // to (near) the column width. The 0.30 slack covers RAGGED-RIGHT text
      // — where wrap lines end well short of the widest line — which used to
      // split paragraphs into ONE BLOCK PER VISUAL LINE so multi-line
      // selection could never span them (bug no2). Paragraph breaks still
      // split: their gap exceeds 1.85× the font size.
      const tight = gap <= 1.3 * Math.max(fs, cand.fontSize);
      const prevLineFull = (colMaxRight - cand.lastRight) <= 0.30 * colW;
      if (!tight && !prevLineFull) continue;
      target = cand;
      break;
    }
    if (target) {
      target.lines.push(ln);
      target.lastBaseline = baselinePt;
      target.minLeft = Math.min(target.minLeft, leftPt);
      target.lastRight = rightPt;
    } else {
      groups.push({ lines: [ln], lastBaseline: baselinePt, minLeft: leftPt, fontSize: fs, family, lastRight: rightPt });
    }
  }

  // Column right edge across all lines → the text column the blocks span.
  const maxRight = colMaxRight;

  const paras: PageParagraph[] = [];
  for (const g of groups) {
    const fs = g.fontSize;
    // Join line strings: de-hyphenate line breaks, single-space otherwise.
    // Fix 2 — normalize accidental layout gaps: PDF kerning often emits runs
    // of two or more spaces inside a line (justified text, table columns,
    // font-substitution artifacts). Those giant gaps make Backspace feel
    // broken (each press eats one space of a 5-space run). Collapse them to
    // one normal space. Intentional indentation survives: leading whitespace
    // of the paragraph's FIRST line is kept as-is.
    let text = '';
    for (const ln of g.lines) {
      // FIX 5 — rebuild the line from its items with gap-aware inter-word
      // spaces (tight kerning gaps used to glue adjacent words), then keep
      // the historical normalization: collapse multi-space runs, trim the
      // tail. Intentional indentation of the FIRST line is preserved.
      const piece = lineTextWithGapSpaces(ln, pageWpt)
        .replace(/\s+$/, '')
        .replace(/\s{2,}/g, ' ');
      if (!piece) continue;
      if (!text) { text = piece; continue; }
      if (/[\u2010\u2011\u002D]$/.test(text) && /^[a-z]/.test(piece.trimStart())) {
        text = text.slice(0, -1) + piece.trimStart();
      } else {
        text += ' ' + piece.trimStart();
      }
    }
    if (!text.trim()) continue;
    // Line-height factor from the real leading of merged lines.
    const deltas: number[] = [];
    for (let i = 1; i < g.lines.length; i++) {
      const d = (g.lines[i].items[0].baselineTopF - g.lines[i - 1].items[0].baselineTopF) * pageHpt;
      if (d > 0) deltas.push(d);
    }
    const rawFactor = deltas.length > 0 ? median(deltas) / fs : 1.25;
    const lineFactor = Math.max(1.08, Math.min(1.9, rawFactor));
    // First line box: top = baseline - ascent offset used by the renderer.
    const baselineOffset = ((lineFactor - 1) / 2 + 0.8) * fs;
    const firstBaseline = g.lines[0].items[0].baselineTopF * pageHpt;
    const xPt = g.minLeft;
    const width = Math.max(60, Math.min(pageWpt - xPt - 12, maxRight + 6 - xPt));
    // Alignment: center if every line shares a common center near page center.
    let align: 'left' | 'center' | 'right' = 'left';
    if (g.lines.length === 1) {
      const c = (g.lines[0].leftF + g.lines[0].wF / 2) * pageWpt;
      const wpt = g.lines[0].wF * pageWpt;
      if (Math.abs(c - pageWpt / 2) <= 10 && wpt < pageWpt * 0.72) align = 'center';
    } else {
      const centers = g.lines.map((l) => (l.leftF + l.wF / 2) * pageWpt);
      const med = median(centers);
      if (centers.every((c) => Math.abs(c - med) <= 4) && Math.abs(med - pageWpt / 2) <= 10) align = 'center';
    }
    // AUDIT FIX 5 — geometric bold detection. pdf.js getTextContent exposes
    // only INTERNAL font ids ("g_d0_f2") and generic CSS families — the real
    // PostScript name is unreachable — so a bold face is detected by
    // comparing each line's REAL width against the width of the same text
    // predicted in the bundled REGULAR face (the same measure the export
    // draws with).
    // FIX 4 — a paragraph is bold ONLY with PROOF, never because the
    // fallback browser font happens to measure wide:
    //  · explicit bold font metadata in the pdf.js CSS family
    //    (/bold|black|heavy|demi|semi|700|800|900/i), OR
    //  · a verified ≥ 1.18× glyph-width ratio vs the regular face for a
    //    majority of its non-trivial lines (the old 1.12 ratio fired on
    //    normal body text under fallback-font width variance).
    const fontId = fontFamilyToFontId(g.family);
    const BOLD_FONTNAME_RE = /bold|black|heavy|demi|semi|700|800|900/i;
    let metaBoldVotes = 0;
    let metaChecked = 0;
    for (const ln of g.lines) {
      for (const it of ln.items) {
        const fam = it.fontFamily ?? '';
        if (!fam) continue;
        metaChecked += 1;
        if (BOLD_FONTNAME_RE.test(fam)) metaBoldVotes += 1;
      }
    }
    const metaBold = metaChecked > 0 && metaBoldVotes / metaChecked >= 0.6;
    let boldVotes = 0;
    let boldEligible = 0;
    if (predictWidth && fontId !== 'courier') {
      for (const ln of g.lines) {
        const sample = ln.str.replace(/\s+/g, ' ').trim();
        if (sample.replace(/\s/g, '').length < 4) continue;
        const predicted = predictWidth(sample, fontId, fs);
        const observed = ln.wF * pageWpt;
        if (!(predicted > 0) || !(observed > 0)) continue;
        boldEligible += 1;
        if (observed / predicted >= 1.18) boldVotes += 1;
      }
    }
    const geoBold = boldEligible > 0 && boldVotes / boldEligible >= 0.6;
    const bold = metaBold || geoBold;
    paras.push({
      xPt,
      yPt: Math.max(0, firstBaseline - baselineOffset),
      fontSize: fs,
      widthPt: width,
      text,
      lineFactor,
      items: g.lines.flatMap((l) => l.items),
      fontId,
      align,
      bold,
    });
  }
  return paras;
}

/**
 * AUDIT FIX 1 — the import entry the editor uses: split the page's items
 * into COLUMN ZONES first (vertical XY-cut), then group lines and fuse
 * paragraphs PER ZONE. Zone-scoped processing is what makes 2-column
 * documents and tables import correctly:
 *  - column 1's row and column 2's row never merge into one broken line;
 *  - table cells never fuse across rows/columns;
 *  - the paragraph fusion's column-width test (prevLineFull) measures the
 *    ZONE's width instead of the whole page's right edge.
 * Zones concatenate left → right (column-major reading order). Pages with
 * no trustworthy gutter fall back to the exact historical single-zone path.
 */
export function buildPageParagraphs(
  items: PdfTextItem[],
  pageWpt: number,
  pageHpt: number,
  predictWidth?: (text: string, fontId: string, fontSize: number) => number,
): PageParagraph[] {
  const zones = splitItemsIntoColumnZones(items);
  const out: PageParagraph[] = [];
  for (const zone of zones) {
    const lines = groupItemsIntoLines(zone);
    const paras = mergeLinesIntoParagraphs(lines, pageWpt, pageHpt, predictWidth);
    out.push(...paras);
  }
  return out;
}

/**
 * Cascade-settle blocks so none visually overlaps: after a paragraph wraps
 * taller than its original lines, everything below it moves down by the
 * growth. Operates on the array in place (y values mutate).
 */
export function settleBlocks(blocks: NotepadBlock[], heightOf: (b: NotepadBlock) => number): void {
  const sorted = [...blocks].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sorted.length; i++) {
    const b = sorted[i];
    const h = heightOf(b);
    if (!(h > 0)) continue;
    let bottom = b.y + h;
    for (let j = i + 1; j < sorted.length; j++) {
      const nb = sorted[j];
      if (nb.y >= bottom - 0.5) break;
      const shift = bottom + 2 - nb.y;
      nb.y += shift;
      const nh = heightOf(nb);
      // continue cascade with the pushed block's own bottom
      if (nh > 0) bottom = nb.y + nh;
    }
  }
}
