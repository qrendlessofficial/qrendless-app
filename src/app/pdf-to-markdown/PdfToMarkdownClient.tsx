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
  FileText,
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
  Code2,
  Copy,
  Check,
  Type as TypeIcon,
  CheckCircle2,
  ArrowLeft,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Clean Markdown", "100% Browser-Based", "No Sign-up Needed", "One .md File")
// were removed across Tasks 31 + 32. The STATS BAR section that rendered them
// was also removed below to avoid an empty stats bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Extraction', desc: 'pdf.js reads the text layer of every page in seconds. You get one .md file with all the words, ready to edit. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js does all the reading inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: TypeIcon, title: 'Markdown Output', desc: 'The output is plain Markdown. Headings become # ## ###, bullet points become - items, paragraphs stay as paragraphs. Open in any Markdown app.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to Markdown on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Blog Drafts', desc: 'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.' },
  { icon: Eye, name: 'Web Reading', desc: 'Some PDFs are hard to read on small screens. Convert to Markdown so the text reflows in any note app or web page.' },
  { icon: Smartphone, name: 'Note Apps', desc: 'Pull text out of a PDF and paste it into Notion, Obsidian, or any Markdown note. Headings and lists come through.' },
  { icon: Code2, name: 'GitHub README', desc: 'Skip the copy-paste step. Get the text out of a PDF as Markdown so you can drop it right into a README or a doc file.' },
  { icon: Boxes, name: 'Searchable Text', desc: 'PDF text extracted to Markdown becomes easy to search, copy, and index. Plain text is easier to search than PDFs.' },
  { icon: FileDown, name: 'Reuse Content', desc: 'Have a PDF brochure or flyer? Pull the text out as Markdown and reuse it on a landing page, in a doc, or in a slide deck.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Convert to Markdown', desc: 'Click "Convert to Markdown". pdf.js reads the text layer of every page and rebuilds each as clean Markdown with headings and lists.' },
  { icon: FileDown, title: '3. Preview and Download', desc: 'See the extracted Markdown on the page. Click "Download .md" to save the file, or "Copy" to send the Markdown to your clipboard.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to Markdown converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF to Markdown converter work?', a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text, its positions, and its font sizes. It groups items into lines, detects headings from larger fonts, detects bullet list items from bullet characters, and keeps paragraph breaks. All pages are joined into one Markdown file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Does the Markdown keep the original PDF layout?', a: 'Not pixel-perfect. This tool extracts text content into clean Markdown. It keeps paragraph and line breaks where the PDF has them, and it guesses headings from larger fonts, but it does not preserve multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.' },
  { q: 'How does the tool detect headings?', a: 'For each page, the tool finds the median (middle) font size of all lines on that page. Lines with a much larger font become H1 (#), H2 (##), or H3 (###) based on how big they are. This is a best-guess. It works well on clean PDFs but may miss headings on PDFs with mixed font sizes.' },
  { q: 'What about images and tables in the PDF?', a: 'Images are not extracted — only text. Table text is pulled out in reading order, but the table structure is not preserved. If the PDF is a scanned image with no real text, the Markdown will be empty because there is no text layer inside the PDF.' },
  { q: 'Can I edit the Markdown after download?', a: 'Yes. The output is plain Markdown text. Open it in any text editor, Notion, Obsidian, GitHub, or any Markdown app. Change the words, fix the heading levels, restyle with bold or links, and reuse the text in a blog, doc, or note.' },
  { q: 'Will the converter work on a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the Markdown will be empty. Run an OCR tool first to add a text layer, then use this converter.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
  fontName?: string;
}

const BULLET_RE = /^[•●▪‣■□○◦‣]\s*(.*)$/;
const MD_TRIM_RE = /^[\s#>*_`\-+]+|[\s]+$/g;

function escapeMdLeading(s: string): string {
  return s.replace(MD_TRIM_RE, (m) => m.replace(/[#>*_`\-+]/g, ''));
}

function buildPageMarkdown(items: TextItemLike[], pageIndex: number): string {
  const filtered: TextItemLike[] = items.filter((it) => it.str !== '' || it.hasEOL);
  if (filtered.length === 0) return '';

  const sorted = [...filtered].sort((x, y) => {
    const yx = x.transform[5];
    const yy = y.transform[5];
    if (Math.abs(yx - yy) > 2) return yy - yx;
    return x.transform[4] - y.transform[4];
  });

  type Line = { y: number; parts: TextItemLike[]; avgHeight: number; text: string };
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 2) {
      last.parts.push(it);
    } else {
      lines.push({ y, parts: [it], avgHeight: 0, text: '' });
    }
  }

  for (const line of lines) {
    const real = line.parts.filter((p) => p.str !== '');
    real.sort((a, b) => a.transform[4] - b.transform[4]);
    // Join items with a space ONLY when the horizontal gap between them is
    // word-sized. pdf.js splits mid-word into separate items (font/kerning
    // changes) — an unconditional join(' ') produced false spaces like
    // "hel lo". Items that touch (gap ≤ 0.25em) are one word.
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
    line.text = text;
    if (real.length > 0) {
      line.avgHeight = real.reduce((s, p) => s + Math.abs(p.height || p.transform[3] || 0), 0) / real.length;
    }
  }

  const realLines = lines.filter((l) => l.text.length > 0);
  if (realLines.length === 0) return '';

  const heights = realLines.map((l) => l.avgHeight).filter((h) => h > 0).sort((a, b) => a - b);
  const medianH = heights.length > 0 ? heights[Math.floor(heights.length / 2)] : 0;

  const out: string[] = [];
  out.push(`\n## Page ${pageIndex + 1}\n`);
  let prevY: number | null = null;
  for (const line of realLines) {
    if (prevY !== null && (prevY - line.y) > Math.max(8, medianH * 1.5)) {
      out.push('');
    }
    prevY = line.y;

    const bulletMatch = line.text.match(BULLET_RE);
    if (bulletMatch) {
      const rest = bulletMatch[1].trim();
      out.push(`- ${rest}`);
      continue;
    }

    if (medianH > 0) {
      const ratio = line.avgHeight / medianH;
      if (ratio >= 1.4) {
        out.push(`# ${escapeMdLeading(line.text)}`);
        continue;
      }
      if (ratio >= 1.2) {
        out.push(`## ${escapeMdLeading(line.text)}`);
        continue;
      }
      if (ratio >= 1.05) {
        out.push(`### ${escapeMdLeading(line.text)}`);
        continue;
      }
    }
    out.push(line.text);
  }

  return out.join('\n');
}

function buildFullMarkdown(title: string, pageSections: string[]): string {
  const safeTitle = title.replace(/[#]/g, '').trim() || 'PDF Document';
  const header = `# ${safeTitle}\n\n_Converted from PDF by [QREndless](https://qrendless.pro/pdf-to-markdown/)_\n`;
  return header + pageSections.join('\n\n') + '\n';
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


// ─── Markdown writers for the rich path ──────────────────────────────────────

function mdEscapeText(s: string): string {
  let o = '';
  for (const c of s.replace(XML_FORBIDDEN, '')) {
    if (c === '\n' || c === '\r' || c === '\t') {
      o += ' ';
      continue;
    }
    if ('\\`*_[]<>#|~!&'.includes(c)) {
      o += '\\' + c;
      continue;
    }
    o += c;
  }
  return o;
}

function mdBlockStart(line: string): string {
  let digits = 0;
  while (digits < line.length && line.charAt(digits) >= '0' && line.charAt(digits) <= '9') digits += 1;
  const c = line.charAt(digits);
  if ((c === '.' || c === ')') && digits > 0) return line.slice(0, digits) + '\\' + line.slice(digits);
  if ((c === '-' || c === '+') && digits === 0) return '\\' + line;
  return line;
}

function isAsciiPunct(c: string): boolean {
  return c.length === 1 && /[!-/:-@[-`{-~]/.test(c);
}

function mdMarks(edge: string | undefined, outside: string | undefined): boolean {
  if (outside === undefined) return true;
  if (/\s/u.test(outside)) return true;
  if (outside === '*') return false;
  if (edge === undefined) return false;
  return /\p{L}|\p{N}/u.test(edge) || isAsciiPunct(outside);
}

function mdEmphasis(text: string, bold: boolean, italic: boolean, open: boolean, close: boolean): string {
  const core = text.trim();
  if (core.length === 0 || !(bold || italic)) return text;
  const lead = text.slice(0, text.length - text.trimStart().length);
  const trail = text.slice(text.trimEnd().length);
  const markers = (open || lead.length > 0) && (close || trail.length > 0);
  let before = '';
  let after = '';
  if (markers && bold && italic) {
    before = '***';
    after = '***';
  } else if (markers && bold) {
    before = '**';
    after = '**';
  } else if (markers) {
    before = '*';
    after = '*';
  } else if (bold && italic) {
    before = '<strong><em>';
    after = '</em></strong>';
  } else if (bold) {
    before = '<strong>';
    after = '</strong>';
  } else {
    before = '<em>';
    after = '</em>';
  }
  return lead + before + core + after + trail;
}

function mdParagraph(runs: LayoutRun[], level: number, emphasis: boolean, escape: boolean): string {
  const merged: Array<{ text: string; bold: boolean; italic: boolean }> = [];
  for (const r of runs) {
    const text = escape ? mdEscapeText(r.text) : r.text.replace(XML_FORBIDDEN, '').replace(/\s+/g, ' ');
    if (text.length === 0) continue;
    const bold = emphasis && r.block.bold && level === 0;
    const italic = emphasis && r.block.italic;
    const last = merged[merged.length - 1];
    if (last && last.bold === bold && last.italic === italic) last.text += text;
    else merged.push({ text, bold, italic });
  }
  let out = '';
  for (let k = 0; k < merged.length; k += 1) {
    const m = merged[k];
    const core = m.text.trim();
    const next = merged[k + 1];
    const open = mdMarks(core.charAt(0) || undefined, out.length > 0 ? out.charAt(out.length - 1) : undefined);
    let close: boolean;
    if (next && (next.bold || next.italic) && !/^\s/.test(next.text)) close = false;
    else close = mdMarks(core.charAt(core.length - 1) || undefined, next ? next.text.charAt(0) : undefined);
    out += mdEmphasis(m.text, m.bold, m.italic, open, close);
  }
  return out;
}

function mdCellText(c: LayoutCell, emphasis: boolean, escape: boolean): string {
  const text = escape ? mdEscapeText(c.text) : c.text.replace(XML_FORBIDDEN, '');
  return emphasis ? mdEmphasis(text, c.bold, c.italic, true, true) : text;
}

/** GitHub pipe table: the first row is the header, a spanning cell is followed by empty ones. */
function writeMarkdownTable(t: LayoutTable, emphasis: boolean, escape: boolean): string {
  const span = (c: LayoutCell) => Math.max(1, Math.min(c.span, MAX_COLS));
  let width = 0;
  for (const row of t.rows) {
    let wsum = 0;
    for (const c of row) wsum += span(c);
    width = Math.max(width, wsum);
  }
  if (width === 0) return '';
  const lines: string[] = [];
  for (let i = 0; i < t.rows.length; i += 1) {
    const cells: string[] = [];
    for (const c of t.rows[i]) {
      cells.push(mdCellText(c, emphasis, escape));
      for (let s = 1; s < span(c); s += 1) cells.push('');
    }
    while (cells.length < width) cells.push('');
    lines.push(`| ${cells.join(' | ')} |`);
    if (i === 0) lines.push(`|${' --- |'.repeat(width)}`);
  }
  return lines.join('\n');
}

const MD_BULLET_RE = /^[\u2022\u25E6\u25AA\u2023\u2043\u25CF\u25CB\u25A0\u25A1\uF0B7\uF0A7]\s+(.*)$/;

function writeRichPageMarkdown(
  blocks: LayoutBlock[],
  rules: LayoutRect[],
  body: number,
  headings: boolean,
  emphasis: boolean,
  tables: boolean,
  escape: boolean
): string {
  const items = pageItems(blocks, tables ? rules : [], [], body, headings);
  const lines: string[] = [];
  for (const it of items) {
    if (it.kind === 'para') {
      const text = mdParagraph(it.runs, it.level, emphasis, escape).trim();
      if (text.length === 0) continue;
      const bullet = MD_BULLET_RE.exec(text);
      if (bullet && bullet[1]) {
        lines.push(`- ${bullet[1]}`);
        continue;
      }
      if (it.level >= 1) {
        lines.push(`${'#'.repeat(Math.min(it.level, 6))} ${text}`);
        continue;
      }
      lines.push(escape ? mdBlockStart(text) : text);
    } else if (it.kind === 'table') {
      const t = writeMarkdownTable(it.table, emphasis, escape);
      if (t.length > 0) lines.push(t);
    }
  }
  return lines.join('\n');
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToMarkdownClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [fullMarkdown, setFullMarkdown] = useState<string>('');
  const [mdBlobUrl, setMdBlobUrl] = useState<string | null>(null);
  const [mdSize, setMdSize] = useState<number>(0);
  const [totalChars, setTotalChars] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // PDFCraft parity options (create.export-markdown): headings, emphasis,
  // pipe tables, markup escaping and the page separator.
  const [headingsOn, setHeadingsOn] = useState<boolean>(true);
  const [emphasisOn, setEmphasisOn] = useState<boolean>(true);
  const [tablesOn, setTablesOn] = useState<boolean>(true);
  const [escapeOn, setEscapeOn] = useState<boolean>(true);
  const [pageSep, setPageSep] = useState<'heading' | 'rule'>('heading');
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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mdBlobUrlRef = useRef<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || hasResult) setSettingsOpen(false);
  }, [originalFile, hasResult]);

  useEffect(() => { mdBlobUrlRef.current = mdBlobUrl; }, [mdBlobUrl]);
  useEffect(() => {
    return () => {
      if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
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
    setCopied(false);
    setFullMarkdown('');
    setTotalChars(0);
    if (mdBlobUrlRef.current && mdBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(mdBlobUrlRef.current);
      mdBlobUrlRef.current = null;
    }
    setMdBlobUrl(null);
    setMdSize(0);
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

  // ─── Convert: read text from every page, build Markdown (single → .md, bulk → .zip) ───
  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
    setMdBlobUrl(null);
    setMdSize(0);
    setTotalChars(0);
    setFullMarkdown('');
    setCopied(false);
    setHasResult(false);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const results: { name: string; md: string }[] = [];
      let grandTotalChars = 0;
      const total = files.length;
      for (let fi = 0; fi < total; fi += 1) {
        const f = files[fi];
        const baseName = (f.name.replace(/\.[^.]+$/, '') || 'pdf').slice(0, 60).replace(/[^\w-]+/g, '_') || 'pdf';
        setProgressLabel(`Reading ${f.name}...`);
        const buf = await f.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;
        // PDFCraft parity: the title comes from the PDF itself (info.Title) when present.
        let docTitle = '';
        try {
          const meta = await pdf.getMetadata();
          const info = meta?.info as { Title?: unknown } | undefined;
          if (typeof info?.Title === 'string' && info.Title.trim().length > 0) docTitle = info.Title.trim();
        } catch { /* metadata unavailable */ }
        const enhanced = headingsOn || emphasisOn || tablesOn || escapeOn;
        const OPS = pdfjsLib.OPS as unknown as Record<string, number>;
        const sections: string[] = [];
        const richPages: Array<{ blocks: LayoutBlock[]; rules: LayoutRect[] }> = [];
        for (let i = 1; i <= numPages; i += 1) {
          setProgressLabel(`Reading page ${i} of ${numPages} in ${f.name}...`);
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];
          grandTotalChars += items.reduce((sum, it) => sum + (it.str ? it.str.length : 0), 0);
          if (enhanced) {
            let ops: OpListLike | null = null;
            try {
              ops = (await page.getOperatorList()) as unknown as OpListLike;
            } catch { /* page graphics unreadable */ }
            const fonts = readFontFlags(page, textContent);
            const rules = tablesOn && ops ? extractRules(ops, OPS) : [];
            richPages.push({ blocks: blocksFromItems(items, fonts), rules });
          } else {
            const sectionMd = buildPageMarkdown(items, i - 1); // buildPageMarkdown expects a 0-based index
            sections.push(sectionMd);
          }
          try { await page.cleanup(); } catch { /* ignore */ }
          setProgress(Math.round((((fi + i / numPages) / total) * 90)));
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
        const finalSections = enhanced
          ? (() => {
              const body = bodySize(richPages.map((p) => p.blocks));
              return richPages.map((p, idx) => {
                const content = writeRichPageMarkdown(p.blocks, p.rules, body, headingsOn, emphasisOn, tablesOn, escapeOn);
                if (pageSep === 'rule') return (idx > 0 ? '---\n\n' : '') + content;
                return content.length > 0 ? `## Page ${idx + 1}\n\n${content}` : '';
              });
            })()
          : sections;
        const fullMd = buildFullMarkdown(docTitle || baseName, finalSections);
        results.push({ name: `${baseName}.md`, md: fullMd });
      }
      setProgressLabel('Building output file...');
      let blob: Blob;
      if (results.length === 1) {
        blob = new Blob([results[0].md], { type: 'text/markdown;charset=utf-8' });
        setFullMarkdown(results[0].md);
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          zip.file(r.name, r.md);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
        setFullMarkdown(results.map((r) => r.md).join('\n\n---\n\n'));
      }
      const url = URL.createObjectURL(blob);
      mdBlobUrlRef.current = url;
      setMdBlobUrl(url);
      setMdSize(blob.size);
      setTotalChars(grandTotalChars);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting text. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [files, headingsOn, emphasisOn, tablesOn, escapeOn, pageSep]);

  // ─── Download the .md file (single) or .zip (bulk) ───
  const handleDownload = useCallback(() => {
    if (!mdBlobUrl || files.length === 0) return;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'pdf';
    const isBulk = files.length > 1;
    a.href = mdBlobUrl;
    a.download = isBulk ? `${baseName}-markdown-bulk.zip` : `${baseName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [mdBlobUrl, files]);

  // ─── Copy Markdown to clipboard ───
  const handleCopy = useCallback(async () => {
    if (!fullMarkdown) return;
    try {
      await navigator.clipboard.writeText(fullMarkdown);
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard. Your browser may have blocked it. You can still download the .md file.');
    }
  }, [fullMarkdown]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
    mdBlobUrlRef.current = null;
    setFiles([]);
    setMdBlobUrl(null);
    setMdSize(0);
    setTotalChars(0);
    setFullMarkdown('');
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    setCopied(false);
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
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to Markdown Converter"
            tagline="Extract text content from PDF pages into clean Markdown with headings, lists, and paragraphs. One file, all pages in order. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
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
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your Markdown is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {files.length > 1 ? `${files.length} PDFs → ZIP` : `${files.length} PDF → .md`} · {formatBytes(mdSize)} · {totalChars.toLocaleString()} chars
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button
                            onClick={handleCopy}
                            disabled={!fullMarkdown}
                            variant="outline"
                            className="rounded-full px-5 py-2.5 h-auto"
                            aria-label="Copy Markdown to clipboard"
                          >
                            {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                            {copied ? 'Copied!' : 'Copy'}
                          </Button>
                          <Button
                            onClick={handleDownload}
                            className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            <Download className="h-4 w-4" /> {files.length > 1 ? 'Download ZIP' : 'Download .md'}
                          </Button>
                        </div>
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
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(mdSize)}</div>
                        </div>
                      </div>
                      {/* Live preview: render the full Markdown in a code block */}
                      <pre className="max-h-[280px] overflow-auto rounded-lg border border-border/40 p-3 sm:p-4 bg-muted/20 text-[11px] sm:text-xs leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
                        {fullMarkdown}
                      </pre>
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
                  <PdfToolNavRail activeHref="/pdf-to-markdown/" />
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
                    /* ── Mobile-only settings drawer (PDF to Markdown tool — desktop lg+ completely untouched) ── */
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
                    title="PDF to Markdown"
                    icon={<FileText className="h-5 w-5" />}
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
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Markdown output</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">One .md file per PDF with all pages in order</p>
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
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Heading detection</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Larger fonts become # ## ###, bullets become - items</p>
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
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Images not extracted, paragraphs and line breaks kept</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Headings</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Lines set noticeably larger than the body text become # or ## headings (PDFCraft size thresholds).</p>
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
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Words set in a bold or italic font keep their style as ** or * markers.</p>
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
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Grids of aligned text that the page rules draw become GitHub pipe tables.</p>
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
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Escape markup</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Characters Markdown would read as markup (backticks, asterisks, brackets) are escaped.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setEscapeOn(true)}
                              aria-pressed={escapeOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                escapeOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setEscapeOn(false)}
                              aria-pressed={!escapeOn}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !escapeOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>
                        <div className="border-b border-border/70 py-4 px-3 -mx-1 bg-primary/5">
                          <p className="text-sm font-bold uppercase tracking-wide text-primary">Page separator</p>
                          <p className="mt-0.5 mb-2 text-xs text-muted-foreground leading-snug">Each page starts with a Page N heading, or with a --- rule between pages (PDFCraft style).</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPageSep('heading')}
                              aria-pressed={pageSep === 'heading'}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                pageSep === 'heading' ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Heading
                            </button>
                            <button
                              type="button"
                              onClick={() => setPageSep('rule')}
                              aria-pressed={pageSep === 'rule'}
                              className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                pageSep === 'rule' ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Rule
                            </button>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Convert ${files.length} PDFs to Markdown` : 'Convert to Markdown'}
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

              {/* ── Mobile-only settings drawer controls (PDF to Markdown tool — desktop lg+ uses inline sidebar, untouched) ──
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
          src="/images/pdf-tools/pdf-to-markdown.webp"
          alt="Free online PDF to Markdown converter illustration showing a document transforming into a text document"
          ariaLabel="pdf-to-markdown illustration"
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
                Why Pick Our PDF to Markdown Tool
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
                Extract PDF Text to Markdown in 3 Steps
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
                Turn PDFs into Markdown for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blog drafts to note apps to READMEs — get text out of any PDF.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to Markdown conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF to Markdown: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about turning a PDF into clean Markdown — heading detection, list parsing, and how to feed the text straight into Notion, Obsidian, or GitHub.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to Markdown Converter?</h3>
                <p>
                  A <strong>PDF to Markdown converter</strong> is a tool that reads the text
                  layer inside a PDF and rebuilds it as a clean Markdown file with headings,
                  lists, and paragraphs. Instead of just dumping the words out as plain text,
                  the tool inspects each line, looks at its font size to guess which lines are
                  headings, and wraps everything in the right Markdown tags.
                </p>
                <p>
                  Think of it as a translator that speaks both PDF and Markdown. You give the
                  tool a PDF and it hands you back a <code>.md</code> file with <code>#</code>
                  for H1, <code>##</code> for H2, <code>###</code> for H3, dashes for bullet
                  lists, and blank lines between paragraphs. Nothing is uploaded. Nothing is
                  sent to a server. All extraction happens inside your browser with the
                  open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to Markdown Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, structured Markdown output.</strong> The tool produces plain
                    Markdown with headings, bullet lists, and paragraphs. Open it in any Markdown
                    editor — Notion, Obsidian, GitHub, VS Code — and the structure stays
                    intact.
                  </li>
                  <li>
                    <strong>Smart heading detection.</strong> For each page, the tool finds the
                    median font size, then marks lines with a much larger font as H1, H2, or H3.
                    The result reads like a real document outline, not a wall of plain text.
                  </li>
                  <li>
                    <strong>Bullet list parsing.</strong> Lines that start with bullet characters
                    (•, -, *) are wrapped as Markdown bullet list items. Numbered list lines
                    keep their numbers. Lists read cleanly in any Markdown viewer.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and research papers.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to Markdown Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong>
                  library from Mozilla, the same engine that powers the Firefox PDF viewer. When
                  you click Convert, the tool does five things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF and loads one page into memory. Second, it calls
                  <code>getTextContent()</code> on that page, which returns every text run with
                  its position, font size, and style. Third, the tool groups these runs into
                  lines by matching their vertical position. Fourth, it computes the median
                  (middle) font size on the page and marks any line with a much larger font as
                  a heading — H1 for the largest, H2 for the next, H3 for slightly larger than
                  body text. Fifth, it detects bullet characters at the start of lines and
                  wraps them as Markdown list items. Every page is then joined into one
                  Markdown file with blank lines between paragraphs.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, lecture notes, research papers, or
                  sensitive business documents stay completely private — perfect for material
                  you do not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to Markdown Converter</h3>
                <p>Follow these four steps to pull structured Markdown out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to Markdown.</strong> Watch the progress bar move page
                    by page (Extracting text from page 5 of 30…). The tool pulls every text run,
                    groups them into lines, detects headings from font sizes, and wraps
                    everything in Markdown.
                  </li>
                  <li>
                    <strong>Preview the Markdown.</strong> See a preview of the extracted
                    Markdown below the drop zone. Scroll through to check that the heading
                    levels look right and the bullet lists read in the right order.
                  </li>
                  <li>
                    <strong>Click Download Markdown.</strong> Save the <code>.md</code> file to
                    your device. Open it in Notion, Obsidian, GitHub, VS Code, or any Markdown
                    editor. Tweak the heading levels, fix any odd line breaks, and reuse the
                    text in a blog, doc, or note.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to Markdown Conversion</h3>
                <p>Here are three real jobs where a PDF to Markdown converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 50-page research paper for an Obsidian vault.</strong> A PhD
                    student finds a 50-page PDF paper they want to add to their Obsidian notes.
                    They drop the PDF in, click Convert, and save the <code>.md</code> file
                    straight into their vault. The headings and bullet lists come through so
                    the note is structured, not just a wall of text.
                  </li>
                  <li>
                    <strong>A 20-page product spec for a GitHub README.</strong> A developer
                    has a 20-page product spec PDF that needs to live on GitHub as a README. They
                    drop the PDF in, click Convert, copy the Markdown into the README, fix a few
                    heading levels, and push. The README is structured and readable.
                  </li>
                  <li>
                    <strong>A 10-page meeting agenda for Notion.</strong> A project manager has
                    a 10-page meeting agenda PDF they want to drop into Notion. They drop the
                    PDF in, click Convert, copy the Markdown into a new Notion page, and the
                    headings and bullet lists render cleanly with no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to Markdown Converter? Industries and Roles</h3>
                <p>Lots of people need structured Markdown out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Developers &amp; engineering.</strong> Developers turn PDF specs,
                    API docs, and design briefs into Markdown they can drop into a GitHub README,
                    a docs site, or an internal wiki. The structured output keeps the
                    heading hierarchy intact.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull PDF papers,
                    textbook chapters, and lecture notes into Obsidian, Notion, or Logseq as
                    structured notes. The heading detection turns a wall of text into a
                    navigable outline.
                  </li>
                  <li>
                    <strong>Technical writers &amp; docs teams.</strong> Writers move product
                    manuals, user guides, and policy PDFs into Markdown-based docs sites (MkDocs,
                    Docusaurus, Hugo) so the headings, lists, and structure come through
                    cleanly.
                  </li>
                  <li>
                    <strong>Product &amp; project managers.</strong> PMs turn PDF briefs,
                    meeting agendas, and stakeholder notes into Markdown they can paste into
                    Notion, Linear, or GitHub Issues where the rest of the team works.
                  </li>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and outline structure out of PDF reports so they can drop them
                    into a Markdown-based blog (Hugo, Jekyll, Ghost) with no re-typing.
                  </li>
                </ul>

                <h3>PDF to Markdown Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to Markdown. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Markdown</strong></dt>
                    <dd>A lightweight markup language created by John Gruber in 2004. Markdown
                    uses plain text characters like # for headings, - for bullets, and * for
                    bold. It is the default format for GitHub READMEs, Notion, Obsidian, and
                    most docs sites.</dd>
                  </div>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>Heading</strong></dt>
                    <dd>A line that marks the start of a section, usually in a larger font. In
                    Markdown, headings start with one or more # characters — # for H1, ## for H2,
                    ### for H3, and so on. The tool guesses headings from font sizes.</dd>
                  </div>
                  <div>
                    <dt><strong>Median Font Size</strong></dt>
                    <dd>The middle font size on a page, when all text runs are sorted by size.
                    The tool uses the median as a baseline so it can mark any line with a much
                    larger font as a heading. Median is more robust than average against very
                    large headings skewing the result.</dd>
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
                    page, including font size and position data, without sending the file to a
                    server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted Markdown will be clean and structured:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is
                    no text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Check the heading levels after.</strong> The tool guesses headings
                    from font sizes, which works well on clean PDFs but can miss headings on
                    PDFs with mixed font sizes. Open the Markdown in your editor and fix any
                    wrong heading levels before you publish.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the heading detection and bullet list parsing
                    look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean structure, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order with heading and list detection, but it does
                    not preserve fonts, colors, columns, or images. If you need a faithful
                    picture of the page, use our PDF to JPG tool.
                  </li>
                  <li>
                    <strong>Clean the Markdown in your editor.</strong> The raw output may have
                    odd line breaks from the PDF layout or false-positive headings. Open the
                    file in Notion, Obsidian, or VS Code, fix the structure, and apply your own
                    styling.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to Markdown problems:</p>
                <ul>
                  <li>
                    <strong>Trusting the heading detection blindly.</strong> The tool guesses
                    headings from font sizes. On PDFs with mixed fonts or unusual styling, it
                    may mark a large body text line as a heading, or miss a real heading that
                    uses the same font size as body text. Always check the result.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no
                    text layer — it is just photos of pages. The Markdown will be empty. Run
                    an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Expecting tables to come through.</strong> The tool reads text in
                    reading order. Table text is pulled out row by row but the table structure
                    (cells, columns) is not preserved. You will need to rebuild the table by
                    hand in your Markdown editor.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text
                    only. Images inside the PDF are not pulled out. If you need the images too,
                    use PDF to JPG, then add the image links to your Markdown by hand.
                  </li>
                </ul>

                <h3>PDF to Markdown vs PDF to HTML</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the text layer out as clean
                  HTML with <code>&lt;p&gt;</code>, <code>&lt;br&gt;</code>, and similar tags.
                  The trade-off is that you get a web page file — fine for publishing on a
                  website, but heavy for note-taking or code-based workflows.
                </p>
                <p>
                  A <strong>PDF to Markdown</strong> converter pulls the same text out but wraps
                  it in lightweight Markdown syntax with heading and bullet list detection. The
                  result is plain text you can open in any Markdown editor — Notion, Obsidian,
                  GitHub, VS Code — without fighting HTML tags. Use PDF to Markdown when you
                  want structured text for notes, docs, or code; use PDF to HTML when you want a
                  ready-to-publish web page. Most writers and developers use both tools
                  together — Markdown for the working copy, HTML for the published version.
                </p>

                <h3>Ready to Convert Your PDF to Markdown?</h3>
                <p>
                  You now know what a PDF to Markdown converter is, how pdf.js pulls the text
                  layer out and detects headings inside your browser, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  drop your PDF onto the upload zone, click Convert to Markdown, and download
                  the result. In a few seconds you will have a single Markdown file with every
                  page of your PDF as clean, structured text. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to Markdown converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-to-markdown/" />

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
              Ready to Extract Markdown from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pull the text out of every page as clean Markdown with headings and lists. Download one file with all pages in order. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileText className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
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
