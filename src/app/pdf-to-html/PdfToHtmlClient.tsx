'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Code2,
  UploadCloud,
  Download,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  CheckCircle2,
  ArrowLeft,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Clean HTML", "100% Browser-Based", "No Sign-up Needed",
// "One-Click Download") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Extraction', desc: 'pdf.js reads the text layer of every page in seconds. You get one HTML file with all the words, ready to edit. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js does all the reading inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: FileText, title: 'Clean HTML', desc: 'The output is plain HTML with paragraph and line breaks kept where the PDF has them. Open it in any editor and change the words.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to HTML on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Blog Posts', desc: 'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.' },
  { icon: Eye, name: 'Web Reading', desc: 'Some PDFs are hard to read on small screens. Convert to HTML so the text reflows to fit any phone or tablet.' },
  { icon: Smartphone, name: 'Email Content', desc: 'Pull text out of a PDF so you can paste it into an email. HTML works in most email apps and keeps the line breaks.' },
  { icon: Code2, name: 'Web Scraping', desc: 'Skip the copy-paste step. Get the text out of a PDF as structured HTML so your script or editor can read it fast.' },
  { icon: Boxes, name: 'Searchable Text', desc: 'PDF text extracted to HTML becomes easy to search, copy, and index. Web pages are easier to search than PDFs.' },
  { icon: FileDown, name: 'Reuse Content', desc: 'Have a PDF brochure or flyer? Pull the text out as HTML and reuse it on a landing page, in a doc, or in a slide deck.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Extract Text to HTML', desc: 'Click "Convert to HTML". pdf.js reads the text layer of every page and rebuilds each as a clean HTML section.' },
  { icon: FileDown, title: '3. Preview and Download', desc: 'See the extracted text on the page. Click "Download HTML" to save one HTML file with all pages in order.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to HTML converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF to HTML converter work?', a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text and its positions, then rebuilds each page as a clean HTML section. All pages are joined into one HTML file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Does the HTML keep the original PDF layout?', a: 'Not pixel-perfect. This tool extracts text content into clean HTML. It keeps paragraph and line breaks where the PDF has them, but it does not preserve complex multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.' },
  { q: 'What about images and tables in the PDF?', a: 'Images are not extracted — only text. Table text is pulled out in reading order. If the PDF is a scanned image with no real text, the HTML will be empty because there is no text layer inside the PDF.' },
  { q: 'Can I edit the HTML after download?', a: 'Yes. The output is plain HTML with standard tags. Open it in any text editor or HTML editor, change the words, restyle with CSS, and reuse the text in a blog post, email, or web page.' },
  { q: 'Will the tool work on a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the HTML will be empty. Run an OCR tool first to add a text layer, then use this converter.' },
  { q: 'Will the converter work on my phone?', a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Minimal HTML escaper to keep the output file safe and valid.
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Group text items on the same horizontal line, then join lines into paragraphs.
interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
  fontName?: string;
}

function buildPageHtml(items: TextItemLike[], _pageIndex: number, _pageHeight: number): string {
  const filtered: TextItemLike[] = items.filter((it) => it.str !== '' || it.hasEOL);
  if (filtered.length === 0) return '';

  const sorted = [...filtered].sort((x, y) => {
    const yx = x.transform[5];
    const yy = y.transform[5];
    if (Math.abs(yx - yy) > 2) return yy - yx;
    return x.transform[4] - y.transform[4];
  });

  type Line = { y: number; parts: TextItemLike[] };
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 2) {
      last.parts.push(it);
    } else {
      lines.push({ y, parts: [it] });
    }
  }

  const paragraphs: string[] = [];
  for (const line of lines) {
    const real = line.parts.filter((p) => p.str !== '');
    if (real.length === 0) continue;
    real.sort((a, b) => a.transform[4] - b.transform[4]);
    // Same width-aware join as the markdown tool: pdf.js splits mid-word into
    // separate items, so an unconditional join(' ') produced "hel lo" splits.
    let out = '';
    for (let i = 0; i < real.length; i++) {
      const part = real[i];
      if (i === 0) { out = part.str; continue; }
      const prev = real[i - 1];
      const prevEnd = prev.transform[4] + (prev.width || 0);
      const gap = part.transform[4] - prevEnd;
      const fontSize = Math.abs(prev.height || prev.transform[3] || 0) || 10;
      if (gap > fontSize * 0.25 && !/\s$/.test(out) && !/^\s/.test(part.str)) out += ' ';
      out += part.str;
    }
    const text = out.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    paragraphs.push(`    <p>${escapeHtml(text)}</p>`);
  }

  if (paragraphs.length === 0) return '';
  return paragraphs.join('\n');
}

function buildFullHtml(title: string, pageSections: string[], opts?: { simple?: boolean; lang?: string | null }): string {
  const safeTitle = escapeHtml(title);
  const body = pageSections
    .map((sec, i) => {
      if (!sec) return '';
      return `  <section>\n    <h2>Page ${i + 1}</h2>\n${sec}\n  </section>`;
    })
    .filter(Boolean)
    .join('\n\n');
  // PDFCraft parity: <html lang> names the PDF's /Lang when it is a well formed
  // BCP 47 tag; simple mode omits the CSS (crates/export/src/as_html.rs).
  const lang = validLanguageTag(opts?.lang) ?? 'en';
  const styleBlock = opts?.simple
    ? ''
    : `
  <style>
    body { font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1a1a1a; max-width: 760px; margin: 0 auto; padding: 24px 16px 80px; }
    h1 { font-size: 24px; margin: 0 0 8px; }
    .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
    section { margin: 0 0 32px; padding: 0 0 16px; border-bottom: 1px solid #e5e5e5; }
    h2 { font-size: 18px; margin: 0 0 12px; color: #4f46e5; }
    p { margin: 0 0 10px; }
    table { border-collapse: collapse; margin: 1em 0; }
    td, th { border: 1px solid #999; padding: 2px 6px; vertical-align: top; }
    img { max-width: 100%; }
  </style>`;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>${styleBlock}
</head>
<body>
  <h1>${safeTitle}</h1>
  <p class="meta">Extracted from PDF by QREndless — 100% browser-based PDF to HTML converter. <a href="https://qrendless.pro/pdf-to-html/">Open tool</a>.</p>
${body}
</body>
</html>
`;
}

// ─── PDFCraft-parity layout engine ───────────────────────────────────────────
// Port of the PDFCraft export domain (crates/export/src/layout.rs + flow.rs):
// reading blocks, same-line continuation runs, wrapped-line joining, size-based
// heading levels, table detection from text columns plus the page's ruled
// lines, and inline images with PDFCraft's export limits.

type LayoutRect = [number, number, number, number]; // [x0, y0, x1, y1] in points, y up

interface LayoutBlock {
  text: string;
  rect: LayoutRect;
  size: number;
  bold: boolean;
  italic: boolean;
  rotation: number;
}

interface LayoutRun {
  block: LayoutBlock;
  text: string;
}

interface LayoutCell {
  text: string;
  size: number;
  bold: boolean;
  italic: boolean;
  span: number;
}

interface LayoutTable {
  rect: LayoutRect;
  cols: number[];
  rows: LayoutCell[][];
  ruled: [boolean, boolean, boolean, boolean] | null;
}

type LayoutItem =
  | { kind: 'para'; runs: LayoutRun[]; level: number }
  | { kind: 'table'; table: LayoutTable }
  | { kind: 'img'; url: string };

interface PageImageOut {
  rect: LayoutRect;
  url: string;
  w: number;
  h: number;
}

interface FontFlags {
  bold: boolean;
  italic: boolean;
}

interface OpListLike {
  fnArray: number[];
  argsArray: unknown[][];
}

type PdfObjs = { has(id: string): boolean; get(id: string): unknown; delete(id: string): boolean };

const INLINE_GAP = 0.5;
const WORD_GAP = 0.12;
const COL_TOL = 4.0;
const MAX_COLS = 63;
const RULE_THICK = 3.0;
const CONTINUATION_PROBE = 64;
const OVERHANG_FACTOR = 0.3;
const ONE_LINE_FACTOR = 1.6;
const LINE_GAP = 0.5;
const BULLET_CHARS = new Set(['\u2022', '\u25E6', '\u25AA', '\u2023', '\u2043', '\u25CF', '\u25CB', '\u25A0', '\u25A1', '\uF0B7', '\uF0A7']);
const DASH_CHARS = new Set(['-', '\u2013', '\u2014', '\u00B7']);
// XML 1.0 forbids the C0 controls other than tab, LF and CR, plus U+FFFE/U+FFFF.
const XML_FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
// PDFCraft export limits: at most 1000 pictures and 512 MiB of them.
const MAX_EXPORT_IMAGES = 1000;
const MAX_EXPORT_IMAGE_BYTES = 512 * 1024 * 1024;

function finiteNum(n: unknown): boolean {
  return typeof n === 'number' && Number.isFinite(n);
}

function overhang(size: number): number {
  return finiteNum(size) ? Math.min(6, Math.max(1, OVERHANG_FACTOR * size)) : 1;
}

function onOneLine(a: LayoutRect, b: LayoutRect): boolean {
  return Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5 * Math.min(a[3] - a[1], b[3] - b[1]);
}

function isBulletBlock(b: LayoutBlock): boolean {
  const t = b.text.trim();
  return t.length === 1 && (BULLET_CHARS.has(t) || DASH_CHARS.has(t)) && b.rect[2] - b.rect[0] <= 1.5 * b.size;
}

function opensLine(i: number, blocks: LayoutBlock[]): boolean {
  const a = blocks[i];
  if (!a) return false;
  for (let j = 0; j < blocks.length; j += 1) {
    if (j !== i && blocks[j].rect[0] < a.rect[0] && onOneLine(a.rect, blocks[j].rect)) return false;
  }
  return true;
}

function bulletItems(blocks: LayoutBlock[]): Array<[number, number]> {
  const byStart = blocks.map((b, i) => ({ x: b.rect[0], i })).sort((a, b) => a.x - b.x);
  const out: Array<[number, number]> = [];
  for (let ai = 0; ai < blocks.length; ai += 1) {
    const a = blocks[ai];
    if (!isBulletBlock(a)) continue;
    let k = 0;
    while (k < byStart.length && byStart[k].x < a.rect[2] - 1.0) k += 1;
    let text: number | null = null;
    for (; k < byStart.length && byStart[k].x <= a.rect[2] + 3.0 * a.size; k += 1) {
      const bi = byStart[k].i;
      if (bi === ai) continue;
      const b = blocks[bi];
      if (onOneLine(a.rect, b.rect) && Math.abs(a.rotation - b.rotation) <= 0.1 && !isBulletBlock(b)) {
        text = bi;
        break;
      }
    }
    if (text === null) continue;
    const dash = DASH_CHARS.has(a.text.trim().charAt(0));
    if (!dash || opensLine(ai, blocks)) out.push([ai, text]);
  }
  return out;
}

function continuedFrom(blocks: LayoutBlock[]): Array<number | null> {
  const from: Array<number | null> = new Array(blocks.length).fill(null);
  const byEnd = blocks.map((b, i) => ({ end: b.rect[2], i })).sort((a, b) => a.end - b.end);
  for (let bi = 0; bi < blocks.length; bi += 1) {
    const b = blocks[bi];
    if (Math.abs(b.rotation) > 0.1) continue;
    const lo = b.rect[0] - INLINE_GAP * b.size;
    const hi = b.rect[0] + overhang(b.size);
    let k = 0;
    while (k < byEnd.length && byEnd[k].end < lo) k += 1;
    let best: number | null = null;
    let bestDist = Infinity;
    let probed = 0;
    for (; k < byEnd.length && byEnd[k].end <= hi && probed < CONTINUATION_PROBE; k += 1) {
      probed += 1;
      const ai = byEnd[k].i;
      if (ai === bi) continue;
      const a = blocks[ai];
      if (Math.abs(a.rotation) > 0.1) continue;
      if (!onOneLine(a.rect, b.rect)) continue;
      const dist = Math.abs(a.rect[2] - b.rect[0]);
      if (dist < bestDist) {
        bestDist = dist;
        best = ai;
      }
    }
    from[bi] = best;
  }
  for (const [bullet, text] of bulletItems(blocks)) {
    if (from[text] === null) from[text] = bullet;
  }
  return from;
}

/** The body text size: the size most of the document's characters are set in. */
function bodySize(pagesBlocks: LayoutBlock[][]): number {
  const counts = new Map<number, number>();
  for (const blocks of pagesBlocks) {
    for (const b of blocks) {
      const k = Math.round(b.size * 2);
      counts.set(k, (counts.get(k) ?? 0) + b.text.length);
    }
  }
  let bestK = -1;
  let bestLen = -1;
  for (const [k, len] of counts) {
    if (len > bestLen) {
      bestLen = len;
      bestK = k;
    }
  }
  return bestK < 0 ? 11.0 : bestK / 2;
}

/** Heading level: 1 for >= 1.6x the body size, 2 for >= 1.25x (or bold and short), 0 for body. */
function headingLevel(b: LayoutBlock, body: number): number {
  const short = b.text.length < 200;
  if (short && b.size >= body * 1.6) return 1;
  if (short && (b.size >= body * 1.25 || (b.bold && b.size >= body && b.text.length < 80 && !b.text.endsWith('.')))) return 2;
  return 0;
}

function paragraphsOf(blocks: LayoutBlock[], skip: boolean[]): LayoutRun[][] {
  const skipped = (i: number) => skip[i] ?? false;
  const from = continuedFrom(blocks);
  const order: Array<{ x: number; i: number }> = [];
  blocks.forEach((b, i) => {
    if (!skipped(i)) order.push({ x: b.rect[0], i });
  });
  order.sort((a, b) => a.x - b.x || a.i - b.i);
  const head: number[] = blocks.map((_, i) => i);
  const members: number[][] = blocks.map(() => []);
  for (const { x, i: bi } of order) {
    const b = blocks[bi];
    let h = bi;
    const f = from[bi];
    if (f !== null && !skipped(f)) {
      const a = blocks[f];
      if (a.rect[0] < x && Math.abs(a.rotation - b.rotation) <= 0.1) h = head[f];
    }
    head[bi] = h;
    members[h].push(bi);
  }
  const out: LayoutRun[][] = [];
  for (const m of members) {
    if (m.length === 0) continue;
    const runs: LayoutRun[] = [];
    for (const bi of m) {
      const b = blocks[bi];
      const prev = runs[runs.length - 1];
      if (prev && !/\s$/.test(prev.text) && !/^\s/.test(b.text) && b.rect[0] - prev.block.rect[2] > b.size * WORD_GAP) {
        prev.text += ' ';
      }
      runs.push({ block: b, text: b.text });
    }
    out.push(runs);
  }
  return out;
}

const SENTENCE_CLOSERS = /["'\u201D\u2019\u201C\u00BB)\]\u300D\u300F]+$/;

function endsSentence(text: string): boolean {
  const trimmed = text.trimEnd().replace(SENTENCE_CLOSERS, '');
  return /[.!?:;\u2026\u3002\uFF01\uFF1F]$/.test(trimmed);
}

function unspaced(c: string): boolean {
  const cp = c.codePointAt(0) ?? 0;
  return (
    (cp >= 0x3000 && cp <= 0x30ff) ||
    (cp >= 0x31f0 && cp <= 0x31ff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xff01 && cp <= 0xff9f) ||
    (cp >= 0x20000 && cp <= 0x3ffff)
  );
}

function isListItem(text: string): boolean {
  const t = text.trimStart();
  if (t.length === 0) return false;
  const first = t.charAt(0);
  if (BULLET_CHARS.has(first) || DASH_CHARS.has(first) || first === '*') return true;
  let digits = 0;
  while (digits < t.length && t.charAt(digits) >= '0' && t.charAt(digits) <= '9') digits += 1;
  let rest: string;
  if (digits >= 1 && digits <= 3) {
    rest = t.slice(digits);
  } else if (digits === 0 && /\p{L}/u.test(first)) {
    rest = t.slice(first.length);
  } else {
    return false;
  }
  const c0 = rest.charAt(0);
  const c1 = rest.charAt(1);
  return (c0 === '.' || c0 === ')') && (rest.length === 1 || /\s/.test(c1));
}

function wrapsInto(prev: LayoutRun[], next: LayoutRun[], left: number, right: number): boolean {
  const last = prev[prev.length - 1];
  const first = next[0];
  if (!last || !first) return false;
  const a = last.block;
  const b = first.block;
  const size = a.size;
  const alike =
    finiteNum(size) && size > 0 && Math.abs(a.size - b.size) <= 0.5 && Math.abs(a.rotation) <= 0.1 && Math.abs(b.rotation) <= 0.1;
  if (!alike) return false;
  if (a.rect[3] - a.rect[1] > ONE_LINE_FACTOR * size) return false;
  if (isListItem(first.text)) return false;
  if (endsSentence(last.text)) return false;
  let lineLeft = Infinity;
  let lineRight = -Infinity;
  for (let i = prev.length - 1; i >= 0; i -= 1) {
    const r = prev[i];
    if (!onOneLine(r.block.rect, a.rect)) break;
    lineLeft = Math.min(lineLeft, r.block.rect[0]);
    lineRight = Math.max(lineRight, r.block.rect[2]);
  }
  const full = lineRight >= right - Math.max(3.0 * size, 0.12 * (right - left));
  const sameLeft = Math.abs(b.rect[0] - lineLeft) <= 2.0;
  const gap = a.rect[1] - b.rect[3];
  return full && sameLeft && gap >= -LINE_GAP * size && gap <= LINE_GAP * size;
}

function paraLevelOf(runs: LayoutRun[], body: number): number {
  const first = runs[0];
  if (!first) return 0;
  const isMarker = (r: LayoutRun) => r.block.size < first.block.size * 0.9 && Array.from(r.text.trim()).length <= 3;
  let min = 3;
  for (const r of runs) {
    if (!isMarker(r)) min = Math.min(min, headingLevel(r.block, body));
  }
  return min === 3 ? 0 : min;
}

/** Join a paragraph that wraps onto the next line (same left edge, full line above). */
function joinWrapped(paras: LayoutRun[][], body: number): LayoutRun[][] {
  let left = Infinity;
  let right = -Infinity;
  for (const p of paras) {
    for (const r of p) {
      if (finiteNum(r.block.rect[0]) && finiteNum(r.block.rect[2])) {
        left = Math.min(left, r.block.rect[0]);
        right = Math.max(right, r.block.rect[2]);
      }
    }
  }
  if (!(right > left)) return paras;
  const sorted = [...paras].sort((a, b) => {
    const ta = a[0] ? [a[0].block.rect[3], a[0].block.rect[0]] : [0, 0];
    const tb = b[0] ? [b[0].block.rect[3], b[0].block.rect[0]] : [0, 0];
    return tb[0] - ta[0] || ta[1] - tb[1];
  });
  const out: LayoutRun[][] = [];
  for (const para of sorted) {
    const lvl = paraLevelOf(para, body);
    const prev = out[out.length - 1];
    if (prev && paraLevelOf(prev, body) === 0 && lvl === 0 && wrapsInto(prev, para, left, right)) {
      const end = prev[prev.length - 1];
      const lastChar = end.text.slice(-1);
      const firstChar = para[0] ? para[0].text.charAt(0) : '';
      const unspacedBreak = unspaced(lastChar) && unspaced(firstChar);
      if (!/\s$/.test(end.text) && !end.text.endsWith('-') && !unspacedBreak) end.text += ' ';
      prev.push(...para);
    } else {
      out.push(para);
    }
  }
  return out;
}

// ─── Table detection ─────────────────────────────────────────────────────────

function isCellLike(b: LayoutBlock): boolean {
  return b.rect[3] - b.rect[1] <= b.size * 5.0 && b.text.trim().length > 0;
}

/** Whether the page's ruled lines separate every pair of neighbouring cells. */
function ruledCheck(
  blocks: LayoutBlock[],
  rules: LayoutRect[],
  rowBlocks: number[][],
  edges: number[],
  right: number
): [boolean, boolean, boolean, boolean] | null {
  const vertical = rules.filter((r) => r[2] - r[0] <= RULE_THICK && r[3] - r[1] > RULE_THICK);
  const horizontal = rules.filter((r) => r[3] - r[1] <= RULE_THICK && r[2] - r[0] > RULE_THICK);
  const spans: Array<[number, number]> = rowBlocks.map((row) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const i of row) {
      const b = blocks[i];
      if (b) {
        lo = Math.min(lo, b.rect[1]);
        hi = Math.max(hi, b.rect[3]);
      }
    }
    return [lo, hi];
  });
  for (let ri = 0; ri < rowBlocks.length; ri += 1) {
    const span = spans[ri];
    if (!span) continue;
    const mid = (span[0] + span[1]) / 2;
    const row = rowBlocks[ri];
    for (let e = 0; e + 1 < edges.length; e += 1) {
      const lo = edges[e];
      const hi = edges[e + 1];
      const cells = row.map((i) => blocks[i]).filter((b) => !!b);
      if (cells.some((b) => b.rect[0] < hi - COL_TOL && b.rect[2] > hi + COL_TOL)) continue;
      const clear = (x: number) => !cells.some((b) => b.rect[0] + COL_TOL < x && x < b.rect[2] - COL_TOL);
      const found = vertical.some((r) => {
        const x = (r[0] + r[2]) / 2;
        return lo + COL_TOL < x && x <= hi + COL_TOL && r[1] <= mid && mid <= r[3] && clear(x);
      });
      if (!found) return null;
    }
  }
  const mids: number[] = [];
  const nexts = edges.slice(1).concat(right);
  for (let i = 0; i < nexts.length; i += 1) mids.push((edges[i] + nexts[i]) / 2);
  for (let s = 0; s + 1 < spans.length; s += 1) {
    const belowTop = spans[s + 1][0];
    const aboveBottom = spans[s][0];
    for (const x of mids) {
      const found = horizontal.some((r) => {
        const y = (r[1] + r[3]) / 2;
        return belowTop - COL_TOL <= y && y <= aboveBottom + COL_TOL && r[0] <= x && x <= r[2];
      });
      if (!found) return null;
    }
  }
  const first = spans[0];
  const last = spans[spans.length - 1];
  if (!first || !last || edges.length === 0) return [false, false, false, false];
  const left = edges[0];
  const lastCol = edges[edges.length - 1];
  const rowGap = (a: [number, number] | undefined, b: [number, number] | undefined, side: number) =>
    a && b ? Math.abs(a[side] - b[side]) : 0.0;
  const topGap = rowGap(first, spans[1], 1);
  const bottomGap = rowGap(spans.length >= 2 ? spans[spans.length - 2] : undefined, last, 0);
  const leftGap = edges.length > 1 ? edges[1] - left : 0.0;
  const rightGap = edges.length >= 2 ? lastCol - edges[edges.length - 2] : 0.0;
  const overColumns = (lo: number, hi: number) =>
    mids.every((x) =>
      horizontal.some((r) => {
        const y = (r[1] + r[3]) / 2;
        return lo <= y && y <= hi && r[0] <= x && x <= r[2];
      })
    );
  const top = overColumns(first[1] - COL_TOL, first[1] + topGap + COL_TOL);
  const bottom = overColumns(last[0] - bottomGap - COL_TOL, last[0] + COL_TOL);
  const besideRows = (lo: number, hi: number) =>
    spans.every((span) => {
      const mid = (span[0] + span[1]) / 2;
      return vertical.some((r) => {
        const x = (r[0] + r[2]) / 2;
        return lo <= x && x <= hi && r[1] <= mid && mid <= r[3];
      });
    });
  const leftRuled = besideRows(left - leftGap - COL_TOL, left + COL_TOL);
  const rightRuled = besideRows(right - COL_TOL, Math.max(right, lastCol + rightGap) + COL_TOL);
  return [top, leftRuled, bottom, rightRuled];
}

function collectEdges(run: number[], cols: Array<{ e: number }>, colOf: Array<number | null>): number[] {
  const used: number[] = [];
  for (const i of run) if (!used.includes(i)) used.push(i);
  used.sort((a, b) => a - b);
  const edges: number[] = [];
  for (const i of used) {
    const ci = colOf[i];
    if (ci === null) continue;
    const e = cols[ci]?.e;
    if (typeof e === 'number' && !edges.some((x) => Math.abs(x - e) <= COL_TOL)) edges.push(e);
  }
  edges.sort((a, b) => a - b);
  return edges;
}

function flushRun(
  blocks: LayoutBlock[],
  rules: LayoutRect[],
  run: number[][],
  cols: Array<{ e: number }>,
  colOf: Array<number | null>,
  consumed: boolean[]
): LayoutTable | null {
  const edges = collectEdges(run.flat(), cols, colOf);
  const ncols = edges.length;
  let right = -Infinity;
  for (const row of run) {
    for (const i of row) right = Math.max(right, blocks[i]?.rect[2] ?? -Infinity);
  }
  right += COL_TOL;
  const frame = ncols >= 2 && ncols <= MAX_COLS && rules.length > 0 ? ruledCheck(blocks, rules, run, edges, right) : null;
  const ok = ncols <= MAX_COLS && (ncols >= 3 || (ncols === 2 && (run.length >= 3 || frame !== null)));
  if (!ok) return null;
  const rowsOut: LayoutCell[][] = [];
  for (const row of run) {
    const slots: Array<{ cell: LayoutCell; sources: number[] } | null> = new Array(ncols).fill(null);
    for (const bi of row) {
      const b = blocks[bi];
      if (!b) continue;
      let slot = -1;
      for (let e = 0; e < edges.length; e += 1) {
        if (Math.abs(edges[e] - b.rect[0]) <= COL_TOL) {
          slot = e;
          break;
        }
      }
      if (slot < 0) continue;
      let span = 1;
      for (let e = slot + 1; e < edges.length; e += 1) {
        if (edges[e] > b.rect[0] + COL_TOL && edges[e] < b.rect[2] - COL_TOL) span += 1;
      }
      const cell: LayoutCell = { text: b.text.trim(), size: b.size, bold: b.bold, italic: b.italic, span };
      const cur = slots[slot];
      if (cur) {
        cur.cell.text += ' ' + cell.text;
        cur.sources.push(bi);
      } else {
        slots[slot] = { cell, sources: [bi] };
      }
    }
    const materialized: LayoutCell[] = [];
    let column = 0;
    while (column < ncols) {
      const s = slots[column];
      if (s) {
        slots[column] = null;
        for (const bi of s.sources) consumed[bi] = true;
        s.cell.span = Math.max(1, Math.min(s.cell.span, ncols - column));
        column += s.cell.span;
        materialized.push(s.cell);
      } else {
        column += 1;
        materialized.push({ text: '', size: 11.0, bold: false, italic: false, span: 1 });
      }
    }
    for (;;) {
      const lastCell = materialized[materialized.length - 1];
      if (lastCell && lastCell.text === '' && materialized.some((c) => c.span > 1)) materialized.pop();
      else break;
    }
    rowsOut.push(materialized);
  }
  let minY = Infinity;
  let maxY = -Infinity;
  for (const row of run) {
    for (const i of row) {
      const b = blocks[i];
      if (b) {
        minY = Math.min(minY, b.rect[1]);
        maxY = Math.max(maxY, b.rect[3]);
      }
    }
  }
  return { rect: [edges[0] ?? 0, minY, right, maxY], cols: edges, rows: rowsOut, ruled: frame };
}

/** Detect tables from the text layout; confirmed only where the page's rules draw the grid. */
function detectTables(blocks: LayoutBlock[], rules: LayoutRect[]): { tables: LayoutTable[]; consumed: boolean[] } {
  const consumed = new Array<boolean>(blocks.length).fill(false);
  const bullet = new Array<boolean>(blocks.length).fill(false);
  for (const [i] of bulletItems(blocks)) bullet[i] = true;
  const cellLike = (i: number, b: LayoutBlock) => isCellLike(b) && !bullet[i];
  const xs: Array<{ x: number; i: number }> = [];
  blocks.forEach((b, i) => {
    if (cellLike(i, b)) xs.push({ x: b.rect[0], i });
  });
  xs.sort((a, b) => a.x - b.x);
  const colsRaw: Array<{ e: number; members: number[] }> = [];
  for (const { x, i } of xs) {
    const last = colsRaw[colsRaw.length - 1];
    if (last && Math.abs(x - last.e) <= COL_TOL) {
      last.e = (last.e * last.members.length + x) / (last.members.length + 1);
      last.members.push(i);
    } else {
      colsRaw.push({ e: x, members: [i] });
    }
  }
  const cols = colsRaw.filter((c) => c.members.length >= 2);
  if (cols.length < 2) return { tables: [], consumed };
  const colOf: Array<number | null> = new Array(blocks.length).fill(null);
  cols.forEach((c, ci) => c.members.forEach((i) => (colOf[i] = ci)));
  const columnAt = (x: number): number | null => {
    let k = 0;
    while (k < cols.length && cols[k].e < x - COL_TOL) k += 1;
    if (k < cols.length && Math.abs(cols[k].e - x) <= COL_TOL) return k;
    return null;
  };
  const rows: Array<Array<[number, number]>> = [];
  const order: number[] = blocks.map((_, i) => i).sort((a, b) => blocks[b].rect[3] - blocks[a].rect[3] || blocks[a].rect[0] - blocks[b].rect[0]);
  for (const bi of order) {
    const b = blocks[bi];
    if (!cellLike(bi, b)) continue;
    const ci = columnAt(b.rect[0]);
    if (ci === null) continue;
    const firstOfLast = rows.length > 0 ? rows[rows.length - 1][0] : undefined;
    let joins = false;
    if (firstOfLast) {
      const rb = blocks[firstOfLast[1]];
      if (rb) {
        const overlap = Math.min(rb.rect[3], b.rect[3]) - Math.max(rb.rect[1], b.rect[1]);
        joins = overlap > 0.5 * Math.min(rb.rect[3] - rb.rect[1], b.rect[3] - b.rect[1]);
      }
    }
    if (joins && rows.length > 0) rows[rows.length - 1].push([ci, bi]);
    else rows.push([[ci, bi]]);
  }
  const cont = continuedFrom(blocks).map((f) => f !== null);
  const qual = rows.map((row) => {
    const cells = row.filter(([, bi]) => !cont[bi]).map(([, bi]) => bi);
    const spans = cells.map((bi) => [blocks[bi].rect[0], blocks[bi].rect[2]] as [number, number]);
    spans.sort((a, b) => a[0] - b[0]);
    const apart = spans.every((s, idx) => idx === 0 || s[0] >= spans[idx - 1][1] - COL_TOL);
    const distinct = new Set(row.filter(([, bi]) => !cont[bi]).map(([c]) => c)).size;
    return apart && distinct >= 2;
  });
  const spansRun = (edges: number[], bi: number): boolean => {
    const b = blocks[bi];
    if (!b) return false;
    return (
      edges.some((e) => Math.abs(e - b.rect[0]) <= COL_TOL) &&
      edges.some((e) => e > b.rect[0] + COL_TOL && e < b.rect[2] - COL_TOL)
    );
  };
  const tables: LayoutTable[] = [];
  let i = 0;
  while (i < rows.length) {
    if (!qual[i]) {
      i += 1;
      continue;
    }
    const start = i;
    while (i < rows.length && qual[i]) i += 1;
    const end = i;
    const runRows = rows.slice(start, end).map((row) => row.map(([, bi]) => bi));
    const re = collectEdges(runRows.flat(), cols, colOf);
    const pieces: number[][] = [];
    if (start > 0 && rows[start - 1].length === 1 && spansRun(re, rows[start - 1][0][1])) {
      pieces.push(rows[start - 1].map(([, bi]) => bi));
    }
    for (const r of runRows) pieces.push(r);
    if (end < rows.length && rows[end].length === 1 && spansRun(re, rows[end][0][1])) {
      pieces.push(rows[end].map(([, bi]) => bi));
    }
    const t = flushRun(blocks, rules, pieces, cols, colOf, consumed);
    if (t) tables.push(t);
  }
  return { tables, consumed };
}

// ─── Reading order ───────────────────────────────────────────────────────────

function pageRotation(blocks: LayoutBlock[]): number {
  const by = new Map<number, { rot: number; len: number }>();
  for (const b of blocks) {
    if (!finiteNum(b.rotation)) continue;
    const k = Math.round(b.rotation);
    const e = by.get(k);
    if (e) e.len += b.text.length;
    else by.set(k, { rot: b.rotation, len: b.text.length });
  }
  let best: { rot: number; len: number } | null = null;
  for (const e of by.values()) {
    if (!best || e.len > best.len) best = e;
  }
  return best && Math.abs(best.rot) > 0.1 ? best.rot : 0.0;
}

function inReadingFrame(rect: LayoutRect, rotation: number): LayoutRect {
  if (Math.abs(rotation) <= 0.1 || !finiteNum(rotation)) return rect;
  const rad = (rotation * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const corners: Array<[number, number]> = [
    [rect[0], rect[1]],
    [rect[2], rect[1]],
    [rect[0], rect[3]],
    [rect[2], rect[3]],
  ];
  let out: LayoutRect = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of corners) {
    const along = x * cos + y * sin;
    const across = y * cos - x * sin;
    out = [Math.min(out[0], along), Math.min(out[1], across), Math.max(out[0], along), Math.max(out[1], across)];
  }
  return out;
}

function readingOrder<T>(partsIn: Array<{ rect: LayoutRect; h: number; item: T }>, blocks: LayoutBlock[]): T[] {
  const rot = pageRotation(blocks);
  const parts = partsIn.map((p) => ({
    rect: inReadingFrame(p.rect, rot),
    h: Math.min(200, Math.max(1, p.h)),
    item: p.item,
  }));
  if (parts.length <= 1) return parts.map((p) => p.item);
  const MAX_COLUMN_ORDER = 2000;
  if (parts.length > MAX_COLUMN_ORDER) {
    return [...parts].sort((a, b) => b.rect[3] - a.rect[3] || a.rect[0] - b.rect[0]).map((p) => p.item);
  }
  const besideLeft = (cb: LayoutRect, lb: LayoutRect): boolean => {
    const v = Math.min(lb[3], cb[3]) - Math.max(lb[1], cb[1]);
    return lb[2] <= cb[0] + COL_TOL && v > 0.5 * Math.min(lb[3] - lb[1], cb[3] - cb[1]);
  };
  const inlineAfter = (pb: LayoutRect, ph: number, rb: LayoutRect): boolean => {
    const v = Math.min(rb[3], pb[3]) - Math.max(rb[1], pb[1]);
    return rb[0] >= pb[2] - 1.0 && rb[0] <= pb[2] + INLINE_GAP * ph && v > 0.5 * Math.min(rb[3] - rb[1], pb[3] - pb[1]);
  };
  const remaining = new Set<number>(parts.map((_, i) => i));
  const pickTop = (): number => {
    let top = -1;
    remaining.forEach((i) => {
      if (top < 0) {
        top = i;
        return;
      }
      const a = parts[i].rect;
      const b = parts[top].rect;
      if (a[3] > b[3] || (a[3] === b[3] && a[0] < b[0])) top = i;
    });
    return top;
  };
  const nextInColumnFor = (prev: number): number => {
    const pb = parts[prev].rect;
    const ph = parts[prev].h;
    let inline = false;
    remaining.forEach((r) => {
      if (inlineAfter(pb, ph, parts[r].rect)) inline = true;
    });
    if (inline) return -1;
    const tol = ph * 0.5;
    let c = -1;
    remaining.forEach((r) => {
      const cb = parts[r].rect;
      const overlap = Math.min(cb[2], pb[2]) - Math.max(cb[0], pb[0]);
      const minw = Math.max(1.0, Math.min(cb[2] - cb[0], pb[2] - pb[0]));
      if (cb[3] <= pb[1] + tol && pb[1] - cb[3] <= ph * 3.5 && overlap > minw * 0.3) {
        if (c < 0) {
          c = r;
          return;
        }
        const cc = parts[c].rect;
        if (cb[3] > cc[3] || (cb[3] === cc[3] && cb[0] < cc[0])) c = r;
      }
    });
    if (c < 0) return -1;
    const cb = parts[c].rect;
    let blocked = false;
    remaining.forEach((r) => {
      if (r === c || blocked) return;
      const rb = parts[r].rect;
      if ((rb[3] > cb[3] + tol && Math.min(rb[2], cb[2]) > Math.max(rb[0], cb[0])) || besideLeft(cb, rb)) blocked = true;
    });
    return blocked ? -1 : c;
  };
  const order: number[] = [];
  while (remaining.size > 0) {
    const top = pickTop();
    const prev = order.length > 0 ? order[order.length - 1] : -1;
    let pick = prev >= 0 ? nextInColumnFor(prev) : -1;
    if (pick < 0) {
      const tb = parts[top].rect;
      let best = -1;
      remaining.forEach((c) => {
        if (!besideLeft(tb, parts[c].rect)) return;
        if (best < 0) {
          best = c;
          return;
        }
        const bc = parts[best].rect;
        const cc = parts[c].rect;
        if (cc[0] < bc[0] || (cc[0] === bc[0] && cc[3] > bc[3])) best = c;
      });
      pick = best >= 0 ? best : top;
    }
    remaining.delete(pick);
    order.push(pick);
  }
  return order.map((i) => parts[i].item);
}

function pageItems(blocks: LayoutBlock[], rules: LayoutRect[], images: PageImageOut[], body: number, headings: boolean): LayoutItem[] {
  const { tables, consumed } = detectTables(blocks, rules);
  const paras = joinWrapped(paragraphsOf(blocks, consumed), body);
  const parts: Array<{ rect: LayoutRect; h: number; item: LayoutItem }> = [];
  for (const runs of paras) {
    if (runs.length === 0) continue;
    const first = runs[0].block;
    let x1 = first.rect[2];
    for (const r of runs) x1 = Math.max(x1, r.block.rect[2]);
    parts.push({
      rect: [first.rect[0], first.rect[1], x1, first.rect[3]],
      h: first.size,
      item: { kind: 'para', runs, level: headings ? paraLevelOf(runs, body) : 0 },
    });
  }
  for (const t of tables) parts.push({ rect: t.rect, h: body, item: { kind: 'table', table: t } });
  for (const im of images) {
    parts.push({ rect: im.rect, h: Math.max(body, im.rect[3] - im.rect[1]), item: { kind: 'img', url: im.url } });
  }
  return readingOrder(parts, blocks);
}

// ─── Operator-list readers: rules, fonts, images ─────────────────────────────

function mulMatrix(m: number[], t: number[]): number[] {
  return [
    m[0] * t[0] + m[1] * t[2],
    m[0] * t[1] + m[1] * t[3],
    m[2] * t[0] + m[3] * t[2],
    m[2] * t[1] + m[3] * t[3],
    m[4] * t[0] + m[5] * t[2] + t[4],
    m[4] * t[1] + m[5] * t[3] + t[5],
  ];
}

/** The page's ruled lines: thin filled bars, plus strokes no thicker than 3 pt. */
function extractRules(ops: OpListLike, OPS: Record<string, number>): LayoutRect[] {
  const rules: LayoutRect[] = [];
  let lineWidth = 1.0;
  const fns = ops.fnArray;
  const args = ops.argsArray;
  for (let i = 0; i < fns.length; i += 1) {
    const fn = fns[i];
    if (fn === OPS.setLineWidth) {
      const w = (args[i] as unknown[])[0];
      if (finiteNum(w)) lineWidth = w as number;
      continue;
    }
    if (fn !== OPS.constructPath) continue;
    const a = args[i] as [number, Float32Array | number[] | null, number[] | null];
    const paint = a[0];
    const isStroke = paint === OPS.stroke || paint === OPS.closeStroke;
    const isFill = paint === OPS.fill || paint === OPS.eoFill || paint === OPS.fillStroke || paint === OPS.eoFillStroke;
    if (!isStroke && !isFill) continue;
    const minMax = a[2];
    if (!Array.isArray(minMax) || minMax.length < 4) continue;
    const box = minMax as unknown as LayoutRect;
    if (!box.every(finiteNum)) continue;
    const w = box[2] - box[0];
    const h = box[3] - box[1];
    if (!(w > 0) || !(h > 0)) continue;
    if (isStroke) {
      const thick = Math.min(w, h);
      if (thick > RULE_THICK + lineWidth) continue;
      if (w >= h) {
        const midY = (box[1] + box[3]) / 2;
        rules.push([box[0], midY - lineWidth / 2, box[2], midY + lineWidth / 2]);
      } else {
        const midX = (box[0] + box[2]) / 2;
        rules.push([midX - lineWidth / 2, box[1], midX + lineWidth / 2, box[3]]);
      }
    } else if (h <= RULE_THICK && w > RULE_THICK) {
      rules.push(box);
    } else if (w <= RULE_THICK && h > RULE_THICK) {
      rules.push(box);
    }
  }
  return rules;
}

function imageRectFromCtm(ctm: number[], w: number, h: number): LayoutRect {
  let rect: LayoutRect = [Infinity, Infinity, -Infinity, -Infinity];
  const pts: Array<[number, number]> = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  for (const [x, y] of pts) {
    const px = ctm[0] * x + ctm[2] * y + ctm[4];
    const py = ctm[1] * x + ctm[3] * y + ctm[5];
    if (!finiteNum(px) || !finiteNum(py)) return [0, 0, 0, 0];
    rect = [Math.min(rect[0], px), Math.min(rect[1], py), Math.max(rect[0], px), Math.max(rect[1], py)];
  }
  return rect;
}

function imageToDataUrl(img: unknown): { url: string; w: number; h: number } | null {
  const im = img as {
    bitmap?: ImageBitmap;
    width?: number;
    height?: number;
    data?: Uint8ClampedArray | Uint8Array;
    kind?: number;
  } | null;
  if (!im) return null;
  const w = im.width ?? 0;
  const h = im.height ?? 0;
  if (!(w > 0) || !(h > 0) || w * h > 4096 * 4096) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (im.bitmap) {
    try {
      ctx.drawImage(im.bitmap, 0, 0);
    } catch {
      return null;
    }
  } else if (im.data) {
    const kind = im.kind;
    if (kind === 3) {
      ctx.putImageData(new ImageData(new Uint8ClampedArray(im.data), w, h), 0, 0);
    } else if (kind === 2) {
      const rgba = new Uint8ClampedArray(w * h * 4);
      const src = im.data;
      for (let p = 0, q = 0; p + 2 < src.length && q + 3 < rgba.length; p += 3, q += 4) {
        rgba[q] = src[p];
        rgba[q + 1] = src[p + 1];
        rgba[q + 2] = src[p + 2];
        rgba[q + 3] = 255;
      }
      ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
    } else {
      return null;
    }
  } else {
    return null;
  }
  try {
    return { url: canvas.toDataURL('image/jpeg', 0.85), w, h };
  } catch {
    return null;
  }
}

function resolveObj(objs: PdfObjs | undefined, objId: string): unknown {
  if (!objs || !objs.has(objId)) return null;
  try {
    return objs.get(objId);
  } catch {
    return null;
  }
}

function releaseObj(objs: PdfObjs | undefined, objId: string): void {
  try {
    objs?.delete(objId);
  } catch {
    /* ignore */
  }
}

/** Embedded images of one page, in paint order, with their page rectangles. */
function collectPageImages(page: unknown, ops: OpListLike, OPS: Record<string, number>): PageImageOut[] {
  const out: PageImageOut[] = [];
  let totalBytes = 0;
  const seen = new Set<string>();
  const holder = page as { objs?: PdfObjs; commonObjs?: PdfObjs };
  let ctm: number[] = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  const fns = ops.fnArray;
  const args = ops.argsArray;
  for (let i = 0; i < fns.length; i += 1) {
    const fn = fns[i];
    if (fn === OPS.save) {
      stack.push(ctm.slice());
    } else if (fn === OPS.restore) {
      const prev = stack.pop();
      if (prev) ctm = prev;
    } else if (fn === OPS.transform) {
      const t = args[i] as number[];
      if (Array.isArray(t) && t.length >= 6 && t.every(finiteNum)) ctm = mulMatrix(ctm, t);
    } else if (fn === OPS.paintImageXObject) {
      const a = args[i] as [string, number, number];
      const objId = a[0];
      if (typeof objId !== 'string' || seen.has(objId)) continue;
      seen.add(objId);
      if (out.length >= MAX_EXPORT_IMAGES) continue;
      const data = resolveObj(holder.objs, objId) ?? resolveObj(holder.commonObjs, objId);
      const conv = imageToDataUrl(data);
      releaseObj(holder.objs, objId);
      if (!conv) continue;
      totalBytes += conv.w * conv.h * 3;
      if (totalBytes > MAX_EXPORT_IMAGE_BYTES) break;
      out.push({ rect: imageRectFromCtm(ctm, conv.w, conv.h), url: conv.url, w: conv.w, h: conv.h });
    } else if (fn === OPS.paintInlineImageXObject) {
      if (out.length >= MAX_EXPORT_IMAGES) continue;
      const conv = imageToDataUrl(args[i]);
      if (!conv) continue;
      totalBytes += conv.w * conv.h * 3;
      if (totalBytes > MAX_EXPORT_IMAGE_BYTES) break;
      out.push({ rect: imageRectFromCtm(ctm, conv.w, conv.h), url: conv.url, w: conv.w, h: conv.h });
    }
  }
  return out;
}

function readFontFlags(page: unknown, textContent: unknown): Map<string, FontFlags> {
  const fonts = new Map<string, FontFlags>();
  const styles = (textContent as { styles?: Record<string, unknown> }).styles;
  if (!styles) return fonts;
  const commonObjs = (page as { commonObjs?: PdfObjs }).commonObjs;
  if (!commonObjs) return fonts;
  for (const fontName of Object.keys(styles)) {
    if (!commonObjs.has(fontName)) continue;
    try {
      const fo = commonObjs.get(fontName) as { bold?: boolean; italic?: boolean } | null;
      if (fo) fonts.set(fontName, { bold: fo.bold === true, italic: fo.italic === true });
    } catch {
      /* font data unavailable */
    }
  }
  return fonts;
}

/** pdf.js text items as layout blocks (one block per style run). */
function blocksFromItems(items: TextItemLike[], fonts: Map<string, FontFlags>): LayoutBlock[] {
  const blocks: LayoutBlock[] = [];
  for (const it of items) {
    const str = typeof it.str === 'string' ? it.str : '';
    if (str.length === 0) continue;
    const tr = Array.isArray(it.transform) && it.transform.length >= 6 ? it.transform : [1, 0, 0, 1, 0, 0];
    const size = Math.abs(it.height ?? 0) || Math.hypot(tr[2] ?? 0, tr[3] ?? 0) || 10;
    const rotation = (Math.atan2(tr[1] ?? 0, tr[0] ?? 1) * 180) / Math.PI;
    const x = tr[4] ?? 0;
    const y = tr[5] ?? 0;
    const w = (it.width ?? 0) > 0 ? (it.width as number) : size * 0.5 * str.length;
    const flags = (it.fontName ? fonts.get(it.fontName) : undefined) ?? { bold: false, italic: false };
    blocks.push({ text: str, rect: [x, y, x + w, y + size * 1.15], size, bold: flags.bold, italic: flags.italic, rotation });
  }
  return blocks;
}

// ─── HTML writers for the rich path ──────────────────────────────────────────

interface StyledSeg {
  text: string;
  bold: boolean;
  italic: boolean;
  blockSize: number;
  blockEnd: number;
}

function wrapInlineHtml(text: string, bold: boolean, italic: boolean, level: number): string {
  if (text.trim().length === 0) return text;
  let t = text;
  if (italic) t = `<em>${t}</em>`;
  if (bold && level === 0) t = `<strong>${t}</strong>`;
  return t;
}

function writeHtmlPara(runs: LayoutRun[], level: number, emphasis: boolean): string | null {
  const segs: StyledSeg[] = [];
  for (const r of runs) {
    const text = escapeHtml(r.text.replace(XML_FORBIDDEN, ''));
    if (text.length === 0) continue;
    const prev = segs[segs.length - 1];
    if (
      prev &&
      prev.bold === r.block.bold &&
      prev.italic === r.block.italic &&
      Math.abs(prev.blockSize - r.block.size) <= 0.5 &&
      r.block.rect[0] - prev.blockEnd <= r.block.size * WORD_GAP &&
      !/\s$/.test(prev.text) &&
      !/^\s/.test(text)
    ) {
      prev.text += text;
      prev.blockEnd = r.block.rect[2];
      continue;
    }
    segs.push({ text, bold: r.block.bold, italic: r.block.italic, blockSize: r.block.size, blockEnd: r.block.rect[2] });
  }
  const firstVisible = segs.find((s) => s.text.trim().length > 0);
  if (!firstVisible) return null;
  let t = '';
  for (const s of segs) t += wrapInlineHtml(s.text, emphasis && s.bold, emphasis && s.italic, level);
  const tag = level >= 1 ? `h${Math.min(level, 6)}` : 'p';
  return `    <${tag}>${t}</${tag}>`;
}

function writeHtmlTable(t: LayoutTable, emphasis: boolean): string {
  const lines: string[] = ['    <table>', '      <tbody>'];
  for (const row of t.rows) {
    const cells = row.map((c) => {
      const span = c.span > 1 ? ` colspan="${c.span}"` : '';
      const body = wrapInlineHtml(escapeHtml(c.text.replace(XML_FORBIDDEN, '')), emphasis && c.bold, emphasis && c.italic, 0);
      return `<td${span}>${body}</td>`;
    });
    lines.push(`        <tr>${cells.join('')}</tr>`);
  }
  lines.push('      </tbody>', '    </table>');
  return lines.join('\n');
}

function writeRichPageHtml(
  blocks: LayoutBlock[],
  rules: LayoutRect[],
  images: PageImageOut[],
  body: number,
  headings: boolean,
  emphasis: boolean
): string {
  const items = pageItems(blocks, rules, images, body, headings);
  const lines: string[] = [];
  for (const it of items) {
    if (it.kind === 'para') {
      const p = writeHtmlPara(it.runs, it.level, emphasis);
      if (p) lines.push(p);
    } else if (it.kind === 'table') {
      lines.push(writeHtmlTable(it.table, emphasis));
    } else {
      lines.push(`    <p><img alt="" src="${it.url}"></p>`);
    }
  }
  return lines.join('\n');
}

/** A well formed BCP 47 tag (as a PDF's /Lang holds one), or null. */
function validLanguageTag(lang: unknown): string | null {
  if (typeof lang !== 'string') return null;
  const tag = lang.trim();
  if (tag.length === 0 || tag.length > 255) return null;
  const subtags = tag.split('-');
  const primary = subtags[0] ?? '';
  if (primary.length < 2 || primary.length > 3 || !/^[a-zA-Z]+$/.test(primary)) return null;
  let priv = false;
  let singleton = false;
  for (let i = 1; i < subtags.length; i += 1) {
    const s = subtags[i] ?? '';
    if (s.length < 1 || s.length > 8 || !/^[a-zA-Z0-9]+$/.test(s)) return null;
    if (s.length === 1 && !priv) {
      if (singleton) return null;
      priv = s.toLowerCase() === 'x';
      singleton = true;
    } else {
      singleton = false;
    }
  }
  return singleton ? null : tag;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToHtmlClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [htmlBlobUrl, setHtmlBlobUrl] = useState<string | null>(null);
  const [htmlSize, setHtmlSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const htmlBlobUrlRef = useRef<string | null>(null);

  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // PDFCraft parity options (create.export-html): rich/simple styling, headings,
  // bold/italic runs, detected tables, inline images.
  const [headingsOn, setHeadingsOn] = useState<boolean>(true);
  const [emphasisOn, setEmphasisOn] = useState<boolean>(true);
  const [tablesOn, setTablesOn] = useState<boolean>(true);
  const [imagesOn, setImagesOn] = useState<boolean>(true);
  const [simpleMode, setSimpleMode] = useState<boolean>(false);
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  useEffect(() => { htmlBlobUrlRef.current = htmlBlobUrl; }, [htmlBlobUrl]);
  useEffect(() => {
    return () => {
      if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    };
  }, []);

  // ─── Add files (bulk support — append to array) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    if (htmlBlobUrlRef.current && htmlBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(htmlBlobUrlRef.current);
      htmlBlobUrlRef.current = null;
    }
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Render first page of EACH uploaded PDF to its own canvas (single + bulk) ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          const canvas = (i === 0 && files.length === 1)
            ? previewCanvasRef.current
            : document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await f.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            if (i === 0) setPageCount(doc.numPages);
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const targetWidth = 120;
            const viewportBase = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewportBase.width;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
          } catch {
            // skip files that fail to render
          }
        }
      } catch {
        // pdfjs failed to load
      }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── File input + drag/drop + paste handlers (bulk) ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // ─── Convert: read text from every page, build HTML (single → .html, bulk → .zip) ───
  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setHasResult(false);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const results: { name: string; html: string }[] = [];
      const total = files.length;
      for (let fi = 0; fi < total; fi += 1) {
        const f = files[fi];
        const baseName = (f.name.replace(/\.[^.]+$/, '') || 'pdf').slice(0, 60).replace(/[^\w-]+/g, '_') || 'pdf';
        setProgressLabel(`Reading ${f.name}...`);
        const buf = await f.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;
        // PDFCraft parity: the document title and language come from the PDF
        // itself (info.Title, catalog /Lang) when present.
        let docTitle = '';
        let docLanguage: string | null = null;
        try {
          const meta = await pdf.getMetadata();
          const info = meta?.info as { Title?: unknown; Language?: unknown } | undefined;
          if (typeof info?.Title === 'string' && info.Title.trim().length > 0) docTitle = info.Title.trim();
          if (typeof info?.Language === 'string') docLanguage = info.Language;
        } catch { /* metadata unavailable */ }
        const enhanced = headingsOn || emphasisOn || tablesOn || imagesOn;
        const OPS = pdfjsLib.OPS as unknown as Record<string, number>;
        const sections: string[] = [];
        const richPages: Array<{ blocks: LayoutBlock[]; rules: LayoutRect[]; images: PageImageOut[] }> = [];
        for (let i = 1; i <= numPages; i += 1) {
          setProgressLabel(`Reading page ${i} of ${numPages} in ${f.name}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1 });
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];
          if (enhanced) {
            let ops: OpListLike | null = null;
            try {
              ops = (await page.getOperatorList()) as unknown as OpListLike;
            } catch { /* page graphics unreadable */ }
            const fonts = readFontFlags(page, textContent);
            const rules = tablesOn && ops ? extractRules(ops, OPS) : [];
            const images = imagesOn && ops ? collectPageImages(page, ops, OPS) : [];
            richPages.push({ blocks: blocksFromItems(items, fonts), rules, images });
          } else {
            const sectionHtml = buildPageHtml(items, i, viewport.height);
            sections.push(sectionHtml);
          }
          try { await page.cleanup(); } catch { /* ignore */ }
          setProgress(Math.round((((fi + i / numPages) / total) * 90)));
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
        const finalSections = enhanced
          ? (() => {
              const body = bodySize(richPages.map((p) => p.blocks));
              return richPages.map((p) =>
                writeRichPageHtml(
                  p.blocks,
                  tablesOn ? p.rules : [],
                  imagesOn ? p.images : [],
                  body,
                  headingsOn,
                  emphasisOn
                )
              );
            })()
          : sections;
        const fullHtml = buildFullHtml(docTitle || baseName, finalSections, { simple: simpleMode, lang: docLanguage });
        results.push({ name: `${baseName}.html`, html: fullHtml });
      }
      setProgressLabel('Building output file...');
      let blob: Blob;
      if (results.length === 1) {
        blob = new Blob([results[0].html], { type: 'text/html;charset=utf-8' });
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          zip.file(r.name, r.html);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
      }
      const url = URL.createObjectURL(blob);
      htmlBlobUrlRef.current = url;
      setHtmlBlobUrl(url);
      setHtmlSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting text. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [files, headingsOn, emphasisOn, tablesOn, imagesOn, simpleMode]);

  // ─── Download the HTML (single) or ZIP (bulk) ───
  const handleDownload = useCallback(() => {
    if (!htmlBlobUrl || files.length === 0) return;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'pdf';
    const isBulk = files.length > 1;
    a.href = htmlBlobUrl;
    a.download = isBulk ? `${baseName}-html-bulk.zip` : `${baseName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [htmlBlobUrl, files]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    htmlBlobUrlRef.current = null;
    setFiles([]);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Code2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to HTML Converter"
            tagline="Extract text content from PDF pages into clean HTML. One file, all pages in order. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (success card) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your HTML is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {files.length > 1 ? `${files.length} PDFs → ZIP` : `${files.length} PDF → HTML`} · {formatBytes(htmlSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> {files.length > 1 ? 'Download ZIP' : 'Download HTML'}
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">PDFs</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{files.length}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Input size</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">Output</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(htmlSize)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-to-html/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    /* Constrain the grid + left pane to viewport height so the bulk grid scrolls internally instead of growing + breaking the layout */
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (PDF to HTML tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important;
                        top: 57px !important;
                        right: 0 !important;
                        left: auto !important;
                        bottom: auto !important;
                        width: min(85vw, 360px) !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important;
                        border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                        z-index: 190 !important;
                        transform: translateX(105%) !important;
                        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Persistent file input — always in DOM so "Add more PDFs" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="PDF to HTML"
                    icon={<Code2 className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-border dark:border-slate-700 transition-shadow hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]">
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <canvas
                                  ref={previewCanvasRef}
                                  data-file-idx={0}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${previewRotation}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                {pageCount != null && pageCount > 0 ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                    {pageCount}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${originalFile.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={originalFile.name}>{originalFile.name}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatBytes(originalSize)}
                                  {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewRotation((r) => (r + 90) % 360)}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate preview"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more PDFs
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            {/* Grid of equal file cards — with number badge (matches compressor) */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  {/* Thumbnail — real PDF page render for EVERY card */}
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    {/* Number badge (top-left) — same as compressor */}
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove ${f.name}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  {/* Filename footer */}
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={f.name}>{f.name}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(f.size)}</p>
                                  </div>
                                </div>
                              ))}
                              {/* Add more card — box type, SAME SIZE/structure as PDF cards (thumbnail area + footer) */}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="group/card relative rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col"
                              >
                                <div className="relative flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                  <div className="flex flex-col items-center gap-1">
                                    <UploadCloud className="h-5 w-5" />
                                    <span className="text-[10px] font-semibold">Add more</span>
                                  </div>
                                </div>
                                <div className="px-2 py-1">
                                  <p className="text-[11px] font-medium text-transparent select-none">.</p>
                                  <p className="text-[10px] text-transparent select-none">.</p>
                                </div>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Informational always-selected button rows (mirrors compressor pattern visually) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">HTML output</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">One HTML file per PDF with all pages in order</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Text layer only</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Line breaks kept, images not extracted</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Per-page sections</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Each page becomes a section with a Page N heading</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        {/* PDFCraft parity options (create.export-html) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Styling</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Rich keeps the stylesheet; simple writes headings, paragraphs and tables with no CSS.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setSimpleMode(false)}
                              aria-pressed={!simpleMode}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !simpleMode ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Rich
                            </button>
                            <button
                              type="button"
                              onClick={() => setSimpleMode(true)}
                              aria-pressed={simpleMode}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                simpleMode ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Simple
                            </button>
                          </div>
                        </div>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Headings</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Lines set noticeably larger than the body text become h1 or h2 headings.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setHeadingsOn(true)}
                              aria-pressed={headingsOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                headingsOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setHeadingsOn(false)}
                              aria-pressed={!headingsOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !headingsOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Bold and italic</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Words set in a bold or italic font keep their style as strong or em.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setEmphasisOn(true)}
                              aria-pressed={emphasisOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                emphasisOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setEmphasisOn(false)}
                              aria-pressed={!emphasisOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !emphasisOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Tables</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Grids of aligned text that the page rules draw become real table elements.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setTablesOn(true)}
                              aria-pressed={tablesOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                tablesOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setTablesOn(false)}
                              aria-pressed={!tablesOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !tablesOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Images</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Pictures in the PDF are embedded inline as data URIs (up to 1000 per file).</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setImagesOn(true)}
                              aria-pressed={imagesOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                imagesOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setImagesOn(false)}
                              aria-pressed={!imagesOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !imagesOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Convert ${files.length} PDFs to HTML` : 'Convert to HTML'}
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : '100% browser-based · No upload to server'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (PDF to HTML tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !hasResult && (
                <>
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                    style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                    aria-label="Close settings panel"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={openSettingsNow}
                    aria-expanded={settingsOpen}
                    aria-label="Open settings panel"
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-to-html.webp"
          alt="Free online PDF to HTML converter illustration showing a document transforming into a browser window with code brackets"
          ariaLabel="pdf-to-html illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Why Pick Our PDF to HTML Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Clean output, real privacy, fast extraction, all in one place. No signup, no watermark, no limits. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Extract PDF Text to HTML in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Turn PDFs into HTML for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blog drafts to email content to web pages — get text out of any PDF.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to HTML conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF to HTML: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about pulling text out of a PDF as clean HTML — how text extraction works, when it shines, and when it does not.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to HTML Converter?</h3>
                <p>
                  A <strong>PDF to HTML converter</strong> is a tool that reads the text layer
                  inside a PDF file and rebuilds it as a clean HTML page you can open in any
                  browser, edit in any text editor, or paste into a CMS. Instead of taking a
                  screenshot of each page, the tool reaches into the PDF and pulls out the actual
                  words along with their layout positions.
                </p>
                <p>
                  Think of it as a translator. You give the tool a PDF and it hands you back an
                  HTML file with the same paragraphs, line breaks, and reading order — wrapped in
                  standard tags like <code>&lt;p&gt;</code> and <code>&lt;br&gt;</code>. Nothing is
                  uploaded. Nothing is sent to a server. The text is extracted inside your
                  browser with the open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to HTML Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, editable HTML output.</strong> The tool produces plain HTML
                    with standard tags. Open it in any browser to read, or in any editor (VS Code,
                    Sublime, Notion) to change words, restyle with CSS, and reuse the text in a
                    blog post, email, or web page.
                  </li>
                  <li>
                    <strong>Reading order preserved.</strong> The tool uses pdf.js to read every
                    text run along with its position, then groups them into lines and paragraphs
                    in the order they appear on the page. The result reads like the original.
                  </li>
                  <li>
                    <strong>Every page in one file.</strong> Drop a 1-page or a 200-page PDF and
                    the tool joins every page into a single HTML file. Page breaks are marked with
                    a comment so you can split them later if you need to.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and bank statements.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to HTML Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong> library
                  from Mozilla, the same engine that powers the Firefox PDF viewer. When you click
                  Convert, the tool does four things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF structure and loads one page into memory. Second,
                  it calls <code>getTextContent()</code> on that page, which returns a list of
                  every text run with its position, font size, and style. Third, the tool groups
                  these runs into lines by matching their vertical position, then sorts the lines
                  top-to-bottom and left-to-right to get reading order. Fourth, it wraps each
                  line in <code>&lt;p&gt;</code> tags and writes the result into one HTML file.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, financial statements, medical records, or
                  legal documents stay completely private — perfect for sensitive material you do
                  not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to HTML Converter</h3>
                <p>Follow these four steps to pull the text out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to HTML.</strong> Watch the progress bar move page by
                    page (Extracting text from page 5 of 30…). The tool pulls every text run out
                    of every page, sorts them into reading order, and wraps them in clean HTML.
                  </li>
                  <li>
                    <strong>Preview the HTML.</strong> See a preview of the extracted text below
                    the drop zone. Scroll through to confirm the paragraphs read in the right
                    order and the line breaks look right.
                  </li>
                  <li>
                    <strong>Click Download HTML.</strong> Save the file to your device. Open it
                    in any browser to read, or in any text editor to change the words, restyle
                    with CSS, or paste the content into your blog or CMS.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to HTML Conversion</h3>
                <p>Here are three real jobs where a PDF to HTML converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 30-page research report for a blog post.</strong> A blogger finds a
                    30-page industry PDF report and wants to quote key paragraphs in a blog post.
                    Instead of re-typing each quote by hand, they drop the PDF in, click Convert,
                    and copy the relevant paragraphs straight out of the HTML. They credit the
                    source and publish in minutes.
                  </li>
                  <li>
                    <strong>A 10-page contract for a client email.</strong> A freelancer needs to
                    pull the key terms out of a 10-page contract and email them to a client in
                    plain text. They drop the PDF in, click Convert, and copy the relevant
                    paragraphs into the email body so the client can read on any device.
                  </li>
                  <li>
                    <strong>A 50-page product manual for a help center.</strong> A support lead
                    wants to move a 50-page product manual into the company help center as
                    searchable HTML. They drop the PDF in, click Convert, copy the HTML into the
                    CMS, fix the heading levels, and publish — no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to HTML Converter? Industries and Roles</h3>
                <p>Lots of people need to pull text out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and key paragraphs out of PDF reports, white papers, and research
                    papers so they can drop them into blog posts, newsletters, and social copy.
                  </li>
                  <li>
                    <strong>Legal &amp; compliance.</strong> Lawyers and paralegals pull
                    paragraphs out of contracts, court filings, and regulations so they can quote
                    them in briefs, redline them in edits, or paste them into case management
                    systems.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull quotes and
                    citations out of PDF textbooks, journal articles, and lecture notes so they
                    can drop them into essays, slide decks, and research notes.
                  </li>
                  <li>
                    <strong>Help center &amp; docs teams.</strong> Technical writers move product
                    manuals, user guides, and policy documents out of PDF form into a CMS as
                    searchable, editable HTML.
                  </li>
                  <li>
                    <strong>Web &amp; email marketers.</strong> Marketers turn PDF press
                    releases, case studies, and one-pagers into HTML they can paste into email
                    campaigns and landing pages where PDFs do not display natively.
                  </li>
                </ul>

                <h3>PDF to HTML Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to HTML. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>HTML</strong></dt>
                    <dd>HyperText Markup Language. The standard markup language for web pages.
                    HTML wraps content in tags like &lt;p&gt; for paragraphs and &lt;br&gt; for
                    line breaks. Browsers read HTML and render it as a styled web page.</dd>
                  </div>
                  <div>
                    <dt><strong>Text Layer</strong></dt>
                    <dd>The actual words stored inside a PDF, separate from how they are drawn on
                    the page. Real PDFs have a text layer you can search and copy. Scanned PDFs
                    are just photos of pages and have no text layer.</dd>
                  </div>
                  <div>
                    <dt><strong>Reading Order</strong></dt>
                    <dd>The order in which text is read on a page, usually top-to-bottom and
                    left-to-right (in English). The tool rebuilds reading order by sorting text
                    runs by their vertical and horizontal positions on the page.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and renders
                    PDF files inside a browser. We use it to read the text layer out of each PDF
                    page without sending the file to a server.</dd>
                  </div>
                  <div>
                    <dt><strong>Scanned PDF</strong></dt>
                    <dd>A PDF made by scanning physical pages into images. The result is a PDF
                    full of photos of pages, with no real text layer inside. Our tool cannot
                    extract text from a scanned PDF because there is no text to extract.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted HTML will read clean and look right:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is no
                    text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the paragraphs read in the right order and the
                    line breaks look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean text, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order, but it does not preserve fonts, colors,
                    columns, or images. If you need a faithful picture of the page, use our PDF
                    to JPG tool instead.
                  </li>
                  <li>
                    <strong>Clean the HTML in your editor.</strong> The output is plain HTML
                    with standard tags. Open it in VS Code or another editor, fix any heading
                    levels, join broken paragraphs, and apply your own CSS to match your site.
                  </li>
                  <li>
                    <strong>Watch for column layouts.</strong> Multi-column PDFs (like magazines
                    and newsletters) may extract in the wrong reading order because pdf.js reads
                    position-by-position, not column-by-column. Re-order the paragraphs in your
                    editor if needed.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to HTML problems:</p>
                <ul>
                  <li>
                    <strong>Expecting pixel-perfect output.</strong> The tool pulls out the text
                    layer, not the visual layout. Fonts, colors, images, columns, and page
                    breaks are not preserved. If you need a faithful picture, use PDF to JPG.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no text
                    layer — it is just photos of pages. The HTML will be empty. Run an OCR tool
                    first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Forgetting to clean the HTML.</strong> The raw output may have odd
                    line breaks from the PDF layout. Open the file in an editor and fix the
                    paragraphs before you publish.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text only.
                    Images inside the PDF are not pulled out. If you need the images too, take
                    screenshots or use PDF to JPG, then add the images to your HTML by hand.
                  </li>
                </ul>

                <h3>PDF to HTML vs PDF to JPG</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the actual text layer out of
                  the PDF so you can edit the words, search them, and reuse them in a blog,
                  email, or doc. The trade-off is that layout, fonts, colors, and images are
                  not preserved — you get clean text but not a faithful picture of the page.
                  This tool is best when you need the words themselves.
                </p>
                <p>
                  A <strong>PDF to JPG</strong> converter keeps the visual look of every page
                  intact, including fonts, images, and layout. The trade-off is that the text
                  inside the JPG is locked — you cannot edit it, search it, or copy it. Use PDF
                  to HTML when you need the words; use PDF to JPG when you need a faithful
                  picture of the page. Most writers and marketers use both tools together —
                  HTML for the words, JPG for the visual reference.
                </p>

                <h3>Ready to Convert Your PDF to HTML?</h3>
                <p>
                  You now know what a PDF to HTML converter is, how pdf.js pulls the text layer
                  out inside your browser, who uses it, and what mistakes to avoid. The next step
                  is to try it yourself. Open the tool above, drop your PDF onto the upload zone,
                  click Convert to HTML, and download the result. In a few seconds you will have
                  a single HTML file with every page of your PDF as clean, editable text. It is
                  free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to HTML converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-to-html/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Extract Text from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pull the text out of every page as clean HTML. Download one file with all pages in order. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Code2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
