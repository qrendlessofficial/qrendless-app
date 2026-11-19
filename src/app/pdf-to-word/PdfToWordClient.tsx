'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF to Word — convert a PDF into an editable .docx file.
 * PDFCraft parity: create.export-docx (Word export).
 *
 * 100% browser-based: pdf.js extracts positioned text items per page, the
 * items are grouped into lines and paragraphs, and the `docx` library builds
 * a real Word file as a Blob download. The PDF is never uploaded anywhere.
 *
 * Honest limitation shown in the UI: the result is a text-faithful, editable
 * document (paragraph order, headings, page breaks) — complex multi-column
 * layouts are flattened to a single column, and images are not embedded.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  FileText,
  CheckCircle2,
  RotateCw,
  ScanLine,
  AlertCircle,
  Loader2,
  Type,
  Rows3,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type WordResult = {
  pages: number;
  paragraphs: number;
  headings: number;
  words: number;
  emptyPages: number;
  fileName: string;
  blobSize: number;
};

const FEATURE_CARDS = [
  { icon: FileText, title: 'Real .docx File', desc: 'The output is a genuine Word document you can open in Word, Google Docs, LibreOffice, or Pages — and edit right away.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Type, title: 'Smart Paragraphs', desc: 'Positioned text is grouped back into lines and paragraphs. Bigger lines become headings, so your document keeps a readable structure.', color: 'from-primary to-primary' },
  { icon: Rows3, title: 'Page Breaks Kept', desc: 'Each PDF page becomes a Word page, so short documents keep their shape and long ones stay easy to navigate.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Conversion runs inside your browser with pdf.js and docx. Your PDF is never uploaded, stored, or tracked. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Reuse Old Documents', desc: 'Someone sent a PDF but you need to edit it. Convert it back to Word and keep writing.' },
  { icon: Type, name: 'Fix Typos', desc: 'Retyping a ten-page PDF is painful. Convert, fix the mistakes, done.' },
  { icon: Type, name: 'Reports and Papers', desc: 'Turn published reports into editable Word files for your own summaries and citations.' },
  { icon: Rows3, name: 'Contracts and Forms', desc: 'Get agreement text into Word for redlines and tracked changes.' },
  { icon: AlertCircle, name: 'Scanned Files', desc: 'Image-only PDFs have no text layer — run the OCR tool first, then convert.' },
  { icon: Shield, name: 'Confidential Files', desc: 'Legal drafts and medical records never leave your device during conversion.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The page count appears right away.' },
  { icon: Settings2, title: '2. Pick Extras', desc: 'Choose whether headings are detected automatically. Defaults work for most files.' },
  { icon: FileDown, title: '3. Convert and Save', desc: 'Click "Convert to Word". The .docx downloads instantly, ready to open and edit.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to Word tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How close is the Word file to the original layout?', a: 'The text, paragraph structure, headings, and page breaks are preserved, and the file is fully editable. Complex multi-column layouts are flattened to one column, and images are not embedded. For pixel-perfect copies, keep the PDF; for editing, this is the fastest path.' },
  { q: 'Can I convert a scanned PDF?', a: 'Scanned pages are pictures of text, so there is nothing to convert. Run the PDF through the OCR tool first to add a text layer, then convert to Word.' },
  { q: 'Will the .docx open in Google Docs?', a: 'Yes. The file is a standard .docx that opens in Microsoft Word, Google Docs, LibreOffice, and Apple Pages.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Conversion runs in your browser. The PDF is never uploaded, stored, or tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

type TextItemLike = {
  str: string;
  transform: [number, number, number, number, number, number];
  width: number;
  height: number;
  hasEOL?: boolean;
  fontName?: string;
};

type Line = { y: number; size: number; items: TextItemLike[] };

/** Group positioned text items into visual lines by baseline y. */
function itemsToLines(items: TextItemLike[]): Line[] {
  const usable = items.filter((it) => typeof it.str === 'string' && it.str.trim().length > 0);
  if (usable.length === 0) return [];
  const sorted = [...usable].sort((a, b) => (b.transform[5] - a.transform[5]) || (a.transform[4] - b.transform[4]));
  const heights = sorted.map((it) => Math.abs(it.transform[3]) || it.height || 10).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 10;
  const tol = Math.max(2, medianH * 0.45);
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const size = Math.abs(it.transform[3]) || it.height || 10;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= tol) {
      last.items.push(it);
      last.size = Math.max(last.size, size);
    } else {
      lines.push({ y, size, items: [it] });
    }
  }
  for (const ln of lines) ln.items.sort((a, b) => a.transform[4] - b.transform[4]);
  return lines;
}

/** Turn lines into paragraph blocks; big-font short lines become headings. */
function linesToBlocks(lines: Line[], detectHeadings: boolean) {
  if (lines.length === 0) return [];
  const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
  const medianSize = sizes[Math.floor(sizes.length / 2)] || 10;
  const gaps: number[] = [];
  for (let i = 1; i < lines.length; i += 1) gaps.push(lines[i - 1].y - lines[i].y);
  const posGaps = gaps.filter((g) => g > 0).sort((a, b) => a - b);
  const medianGap = posGaps.length > 0 ? posGaps[Math.floor(posGaps.length / 2)] : 14;

  const blocks: { text: string; isHeading: boolean }[] = [];
  let current = '';
  for (let i = 0; i < lines.length; i += 1) {
    const ln = lines[i];
    const text = ln.items.map((it) => it.str).join('');
    const bigGap = i > 0 && (lines[i - 1].y - ln.y) > medianGap * 1.6 + 2;
    if (i > 0 && bigGap && current.trim().length > 0) {
      blocks.push({ text: current.trim(), isHeading: false });
      current = '';
    }
    if (current.length > 0 && !/\s$/.test(current) && !/^\s/.test(text)) current += ' ';
    current += text;
  }
  if (current.trim().length > 0) blocks.push({ text: current.trim(), isHeading: false });

  if (detectHeadings && blocks.length > 1) {
    for (const ln of lines) {
      if (ln.size >= medianSize * 1.3) {
        const lineText = ln.items.map((it) => it.str).join('').replace(/\s+/g, ' ').trim();
        if (lineText.length > 0 && lineText.length <= 120) {
          for (const b of blocks) {
            if (b.text === lineText) {
              b.isHeading = true;
              break;
            }
          }
        }
      }
    }
  }
  return blocks;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US');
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
  | { kind: 'img'; url: string; w: number; h: number };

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
  const edges = collectEdges(([] as number[]).concat(...run), cols, colOf);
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
    const re = collectEdges(([] as number[]).concat(...runRows), cols, colOf);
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
    parts.push({ rect: im.rect, h: Math.max(body, im.rect[3] - im.rect[1]), item: { kind: 'img', url: im.url, w: im.w, h: im.h } });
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


// ─── Word writers for the enhanced path ──────────────────────────────────────

type DocxModule = typeof import('docx');
type WordFlow = InstanceType<DocxModule['Paragraph']> | InstanceType<DocxModule['Table']>;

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

/** The w:lang attribute Word keeps for the tag's script (East Asian, RTL or other). */
function wordRunLanguage(tag: string): { value?: string; eastAsia?: string; bidirectional?: string } {
  const subtags = tag.split('-');
  const primary = (subtags[0] ?? '').toLowerCase();
  let script = '';
  for (let i = 1; i < subtags.length; i += 1) {
    const s = (subtags[i] ?? '').toLowerCase();
    if (s.length === 4 && /^[a-z]+$/.test(s)) {
      script = s;
      break;
    }
    if (s.length !== 3 || !/^[a-z]+$/.test(s)) break;
  }
  if (['arab', 'hebr', 'syrc', 'thaa'].includes(script)) return { bidirectional: tag };
  if (['hans', 'hant', 'hani', 'jpan', 'kore', 'hang', 'hira', 'kana'].includes(script)) return { eastAsia: tag };
  if (['latn', 'cyrl', 'grek'].includes(script)) return { value: tag };
  if (['zh', 'ja', 'ko'].includes(primary)) return { eastAsia: tag };
  if (['ar', 'he', 'fa', 'ur'].includes(primary)) return { bidirectional: tag };
  return { value: tag };
}

/** The page colour when a full-page opaque fill is painted first (a page background). */
function pageBackgroundColor(ops: OpListLike, OPS: Record<string, number>, pageW: number, pageH: number): string | null {
  let fillColor: [number, number, number] | null = null;
  const fns = ops.fnArray;
  const args = ops.argsArray;
  for (let i = 0; i < fns.length; i += 1) {
    const fn = fns[i];
    if (fn === OPS.setFillRGBColor || fn === OPS.setFillGray) {
      const a = args[i] as number[];
      if (!Array.isArray(a) || !a.every(finiteNum)) continue;
      if (fn === OPS.setFillGray) fillColor = [a[0] ?? 0, a[0] ?? 0, a[0] ?? 0];
      else fillColor = [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0];
    } else if (fn === OPS.setFillCMYKColor) {
      const a = args[i] as number[];
      if (!Array.isArray(a) || a.length < 4 || !a.every(finiteNum)) continue;
      const k = a[3] ?? 0;
      fillColor = [(1 - (a[0] ?? 0)) * (1 - k), (1 - (a[1] ?? 0)) * (1 - k), (1 - (a[2] ?? 0)) * (1 - k)];
    } else if (fn === OPS.constructPath) {
      const a = args[i] as [number, unknown, number[] | null];
      const paint = a[0];
      const isFill = paint === OPS.fill || paint === OPS.eoFill || paint === OPS.fillStroke || paint === OPS.eoFillStroke;
      if (!isFill || !fillColor) continue;
      const box = a[2];
      if (!Array.isArray(box) || box.length < 4 || !box.every(finiteNum)) continue;
      const w = box[2] - box[0];
      const h = box[3] - box[1];
      if (w >= pageW * 0.95 && h >= pageH * 0.95) {
        const to255 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
        const rgb = fillColor.map(to255);
        if ((rgb[0] | rgb[1] | rgb[2]) === 0) return null; // white is no background
        return rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      }
    }
  }
  return null;
}

function wordRun(D: DocxModule, r: LayoutRun, level: number, styling: boolean): InstanceType<DocxModule['TextRun']> {
  const text = r.text.replace(XML_FORBIDDEN, '');
  const bold = styling && r.block.bold && level === 0 ? true : undefined;
  const italics = styling && r.block.italic ? true : undefined;
  const size = styling && finiteNum(r.block.size) && r.block.size > 0 ? Math.max(2, Math.min(3276, Math.round(r.block.size * 2))) : undefined;
  return new D.TextRun({ text, bold, italics, size });
}

/** One Word paragraph: Heading 1/2 from the size-based level, styled runs inside. */
function writeWordParagraph(D: DocxModule, runs: LayoutRun[], level: number, styling: boolean): InstanceType<DocxModule['Paragraph']> {
  const children = runs.map((r) => wordRun(D, r, level, styling));
  if (level === 1) return new D.Paragraph({ children, heading: D.HeadingLevel.HEADING_1 });
  if (level === 2) return new D.Paragraph({ children, heading: D.HeadingLevel.HEADING_2 });
  return new D.Paragraph({ children, spacing: { after: 120 } });
}

/** One Word table: borders only along the grid lines the page draws (PDFCraft #5149). */
function writeWordTable(D: DocxModule, t: LayoutTable, styling: boolean): InstanceType<DocxModule['Table']> {
  const edges = t.cols.concat(t.rect[2]);
  const widths = edges.slice(1).map((e, i) => {
    const gapPt = Math.max(20.0, e - (edges[i] ?? 0));
    return Math.max(60, Math.min(31680, Math.round(gapPt * 20)));
  });
  const ruled = t.ruled;
  const inside = ruled !== null;
  const flags = ruled ?? [false, false, false, false];
  const border = (drawn: boolean) =>
    drawn ? { style: D.BorderStyle.SINGLE, size: 4, color: 'auto' } : { style: D.BorderStyle.NIL, size: 0, color: 'auto' };
  const rows = t.rows.map((row) => {
    let column = 0;
    const cells = row.map((c) => {
      const span = Math.max(1, c.span);
      let w = 0;
      for (let s = 0; s < span; s += 1) w += widths[column + s] ?? 0;
      column += span;
      return new D.TableCell({
        columnSpan: span > 1 ? span : undefined,
        width: { size: w, type: D.WidthType.DXA },
        children: [
          new D.Paragraph({
            children: [
              new D.TextRun({
                text: c.text.replace(XML_FORBIDDEN, ''),
                bold: styling && c.bold ? true : undefined,
                italics: styling && c.italic ? true : undefined,
                size: styling && finiteNum(c.size) && c.size > 0 ? Math.max(2, Math.min(3276, Math.round(c.size * 2))) : undefined,
              }),
            ],
          }),
        ],
      });
    });
    return new D.TableRow({ children: cells });
  });
  return new D.Table({
    rows,
    width: { size: 0, type: D.WidthType.AUTO },
    columnWidths: widths,
    borders: {
      top: border(flags[0] ?? false),
      left: border(flags[1] ?? false),
      bottom: border(flags[2] ?? false),
      right: border(flags[3] ?? false),
      insideHorizontal: border(inside),
      insideVertical: border(inside),
    },
  });
}

/** One inline picture, sized on the page and at most the text width (PDFCraft #773). */
function writeWordImage(D: DocxModule, url: string, wPt: number, hPt: number, textWidthPt: number): InstanceType<DocxModule['Paragraph']> | null {
  const m = /^data:image\/(jpeg|png);base64,(.*)$/.exec(url);
  if (!m || !m[1] || !m[2]) return null;
  try {
    const bin = atob(m[2]);
    if (bin.length > 32 * 1024 * 1024) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const w = Math.max(1, finiteNum(wPt) ? wPt : 1);
    const h = Math.max(1, finiteNum(hPt) ? hPt : 1);
    const k = Math.min(1, textWidthPt > 0 ? textWidthPt / w : 1);
    return new D.Paragraph({
      children: [
        new D.ImageRun({
          type: m[1] === 'png' ? 'png' : 'jpg',
          data: bytes,
          transformation: { width: (w * k * 4) / 3, height: (h * k * 4) / 3 },
        }),
      ],
    });
  } catch {
    return null;
  }
}

/** Word shows a document background only when settings.xml says displayBackgroundShape. */
async function addDisplayBackgroundShape(blob: Blob): Promise<Blob> {
  try {
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(blob);
    const settingsFile = zip.file('word/settings.xml');
    if (!settingsFile) return blob;
    const xml = await settingsFile.async('string');
    if (xml.includes('displayBackgroundShape')) return blob;
    const patched = xml.replace(/(<w:settings[^>]*>)/, '$1<w:displayBackgroundShape/>');
    zip.file('word/settings.xml', patched);
    const out = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    return new Blob([out.slice().buffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  } catch {
    return blob;
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfToWordClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [detectHeadings, setDetectHeadings] = useState(true);

  // PDFCraft parity options (create.export-docx): styled runs, detected tables,
  // inline images, per-page page sizes and the document language/background.
  const [stylingOn, setStylingOn] = useState(true);
  const [tablesOn, setTablesOn] = useState(true);
  const [imagesOn, setImagesOn] = useState(true);
  const [matchPageSize, setMatchPageSize] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<WordResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (result) setSettingsOpen(false);
  }, [result]);

  // ─── Upload handling ───────────────────────────────────────────────────────
  const loadFile = useCallback(async (f: File) => {
    if (isProcessing) return;
    setError(null);
    const sizeErr = pdfSizeRejection(f.size, f.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Choose a file that ends with .pdf.');
      return;
    }
    try {
      const buf = await f.arrayBuffer();
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
      setFile(f);
      setPageCount(doc.numPages);
      setResult(null);
    } catch {
      setError('This PDF could not be opened. It may be damaged or password-protected. Try a different copy.');
      setFile(null);
      setPageCount(0);
    }
  }, [isProcessing]);

  const [dragOver, setDragOver] = useState(false);
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void loadFile(f);
  }, [loadFile]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void loadFile(f);
    e.target.value = '';
  }, [loadFile]);

  // ─── Engine: convert to DOCX ───────────────────────────────────────────────
  const handleConvert = useCallback(async () => {
    if (isProcessing || !file) return;
    setError(null);
    setIsProcessing(true);
    setProgress(6);
    setResult(null);
    try {
      const buf = await file.arrayBuffer();
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true }).promise;
      const total = doc.numPages;

      const docx = await import('docx');
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak } = docx;

      // PDFCraft parity: title and language come from the PDF itself when present.
      let docTitle = '';
      let docLanguage: string | null = null;
      try {
        const meta = await doc.getMetadata();
        const info = meta?.info as { Title?: unknown; Language?: unknown } | undefined;
        if (typeof info?.Title === 'string' && info.Title.trim().length > 0) docTitle = info.Title.trim();
        if (typeof info?.Language === 'string') docLanguage = info.Language;
      } catch { /* metadata unavailable */ }

      const enhanced = stylingOn || tablesOn || imagesOn || matchPageSize;
      const OPS = pdfjsLib.OPS as unknown as Record<string, number>;
      const children: InstanceType<typeof Paragraph>[] = [];
      const flowChildren: WordFlow[] = [];
      const pageSections: Array<{
        properties: { page: { size: { width: number; height: number } } };
        children: WordFlow[];
      }> = [];
      const collected: Array<{
        blocks: LayoutBlock[];
        rules: LayoutRect[];
        images: PageImageOut[];
        widthPt: number;
        heightPt: number;
        background: string | null;
      }> = [];
      let paragraphs = 0;
      let headings = 0;
      let words = 0;
      let emptyPages = 0;

      // First pass (enhanced only): collect layout data per page, then compute
      // the body text size across the whole document, as PDFCraft does.
      if (enhanced) {
        for (let p = 1; p <= total; p += 1) {
          const page = await doc.getPage(p);
          const viewport = page.getViewport({ scale: 1 });
          const content = await page.getTextContent();
          const items = (content.items as unknown as TextItemLike[]) || [];
          let ops: OpListLike | null = null;
          try {
            ops = (await page.getOperatorList()) as unknown as OpListLike;
          } catch { /* page graphics unreadable */ }
          const fonts = readFontFlags(page, content);
          collected.push({
            blocks: blocksFromItems(items, fonts),
            rules: tablesOn && ops ? extractRules(ops, OPS) : [],
            images: imagesOn && ops ? collectPageImages(page, ops, OPS) : [],
            widthPt: viewport.width,
            heightPt: viewport.height,
            background: stylingOn && ops ? pageBackgroundColor(ops, OPS, viewport.width, viewport.height) : null,
          });
          try { await page.cleanup(); } catch { /* ignore */ }
          setProgress(6 + Math.round((p / total) * 55));
          if (p % 2 === 0) await new Promise((r) => setTimeout(r, 0));
        }
      }

      const body = bodySize(collected.map((c) => c.blocks));

      for (let p = 1; p <= total; p += 1) {
        if (enhanced) {
          const c = collected[p - 1];
          const pageFlow: WordFlow[] = [];
          if (!c || (c.blocks.length === 0 && c.images.length === 0)) {
            emptyPages += 1;
          } else {
            const textMarginTw = Math.min(1440, Math.round((c.widthPt * 20) / 8));
            const textW = (c.widthPt * 20 - 2 * textMarginTw) / 20;
            const flowItems = pageItems(c.blocks, tablesOn ? c.rules : [], imagesOn ? c.images : [], body, detectHeadings);
            for (const it of flowItems) {
              if (it.kind === 'para') {
                paragraphs += 1;
                const text = it.runs.map((r) => r.text.replace(XML_FORBIDDEN, '')).join(' ');
                words += text.split(' ').filter((w) => w.length > 0).length;
                const level = detectHeadings ? it.level : 0;
                if (level >= 1) headings += 1;
                pageFlow.push(writeWordParagraph(docx, it.runs, level, stylingOn));
              } else if (it.kind === 'table') {
                pageFlow.push(writeWordTable(docx, it.table, stylingOn));
              } else {
                const img = writeWordImage(docx, it.url, it.w, it.h, textW);
                if (img) pageFlow.push(img);
              }
            }
          }
          if (matchPageSize) {
            const size = {
              width: Math.max(144, Math.min(31680, Math.round((c?.widthPt ?? 612) * 20))),
              height: Math.max(144, Math.min(31680, Math.round((c?.heightPt ?? 792) * 20))),
            };
            pageSections.push({ properties: { page: { size } }, children: pageFlow });
          } else {
            flowChildren.push(...pageFlow);
            if (p < total) {
              flowChildren.push(new Paragraph({ children: [new PageBreak()] }));
            }
          }
        } else {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          const lines = itemsToLines(content.items as unknown as TextItemLike[]);
          if (lines.length === 0) {
            emptyPages += 1;
          } else {
            const blocks = linesToBlocks(lines, detectHeadings);
            for (const b of blocks) {
              const trimmed = b.text.replace(/\s+/g, ' ').trim();
              if (trimmed.length === 0) continue;
              paragraphs += 1;
              words += trimmed.split(' ').filter((w) => w.length > 0).length;
              if (b.isHeading) {
                headings += 1;
                children.push(new Paragraph({
                  text: trimmed,
                  heading: HeadingLevel.HEADING_2,
                }));
              } else {
                children.push(new Paragraph({
                  children: [new TextRun(trimmed)],
                  spacing: { after: 120 },
                }));
              }
            }
          }
          page.cleanup();
          if (p < total) {
            children.push(new Paragraph({ children: [new PageBreak()] }));
          }
        }
        setProgress(6 + Math.round((p / total) * 84));
        if (p % 2 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      if (paragraphs === 0) {
        setError('No text found. This looks like a scanned PDF — use the PDF OCR tool first to add a text layer, then convert again.');
        setIsProcessing(false);
        setProgress(0);
        return;
      }

      const langTag = validLanguageTag(docLanguage);
      const stylesDef = langTag
        ? { default: { document: { run: { language: wordRunLanguage(langTag) } } } }
        : undefined;
      const bgColors = collected.map((c) => c.background).filter((c): c is string => c !== null);
      const bgColor = bgColors.length === total && new Set(bgColors).size === 1 ? bgColors[0] : undefined;

      let blob: Blob;
      if (enhanced) {
        const enhancedDoc = new Document({
          creator: 'QREndless',
          title: docTitle || file.name.replace(/\.pdf$/i, ''),
          ...(stylesDef ? { styles: stylesDef } : {}),
          ...(bgColor ? { background: { color: bgColor } } : {}),
          sections: matchPageSize
            ? pageSections
            : [{ children: flowChildren }],
        });
        blob = await Packer.toBlob(enhancedDoc);
        if (bgColor) blob = await addDisplayBackgroundShape(blob);
      } else {
        const wordDoc = new Document({
          creator: 'QREndless',
          title: file.name.replace(/\.pdf$/i, ''),
          sections: [{ children }],
        });
        blob = await Packer.toBlob(wordDoc);
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.pdf$/i, '')}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setResult({
        pages: total,
        paragraphs,
        headings,
        words,
        emptyPages,
        fileName: file.name,
        blobSize: blob.size,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while converting. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [file, isProcessing, detectHeadings, closeSettingsNow, stylingOn, tablesOn, imagesOn, matchPageSize]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setFile(null);
    setPageCount(0);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to Word — Convert PDF to Editable DOCX"
            tagline="Turn any text PDF into a real Word document: paragraphs, headings, and page breaks, fully editable in Word, Google Docs, or LibreOffice. 100% browser-based — the PDF is never uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {result ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Word file downloaded</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName.replace(/\.pdf$/i, '')}.docx · {formatBytes(result.blobSize)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-sm sm:text-base font-bold text-primary tabular-nums">{formatNum(result.pages)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Paragraphs</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.paragraphs)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Headings</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.headings)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Words</div>
                        <div className="text-sm sm:text-base font-bold text-foreground tabular-nums">{formatNum(result.words)}</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        The Word file keeps your text, paragraphs, headings, and page breaks, and is fully editable. Complex multi-column layouts become one column, and images are not embedded. Check the result before you send it onward.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Convert another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-to-word/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfword-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfword-ws button, .pdfword-ws div, .pdfword-ws canvas, .pdfword-ws aside { border-radius: 0 !important; }
                    .pdfword-ws { overflow: hidden !important; }
                    .pdfword-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfword-ws aside { overflow-y: auto !important; }
                    .pdfword-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfword-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfword-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                    }
                  `}</style>
                  <PdfToolWorkspace
                    title="Convert PDF to Word"
                    icon={<FileText className="h-5 w-5" />}
                    infoText="Conversion runs in your browser with pdf.js and docx. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Convert to Word"
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !file}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : `Ready: ${pageCount} page${pageCount === 1 ? '' : 's'} · output is an editable .docx file`
                    }
                    leftPane={
                      file ? (
                        <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                          <div className="max-w-md mx-auto w-full space-y-3 py-4">
                            <div className="rounded border border-border/60 bg-card p-4">
                              <div className="flex items-center gap-3">
                                <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-primary/15 text-primary shrink-0">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-foreground truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[11px] text-muted-foreground">{formatBytes(file.size)}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Pages</div>
                                  <div className="text-sm font-bold text-foreground tabular-nums">{pageCount}</div>
                                </div>
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Output</div>
                                  <div className="text-sm font-bold text-foreground">.docx</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Conversion happens inside this browser tab.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full p-4">
                          <div className="w-full max-w-3xl">
                            <PdfUploadDropzone
                              fileInputRef={fileInputRef}
                              onDrop={onDrop}
                              onDragOver={onDragOver}
                              onDragLeave={onDragLeave}
                              onFileInput={onFileInput}
                              onPasteFile={(f) => void loadFile(f)}
                              dragOver={dragOver}
                              isProcessing={false}
                              error={error}
                              buttonLabel="Select PDF"
                              trustLineClassName="text-white/80"
                              subtitle="Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                            />
                          </div>
                        </div>
                      )
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* HEADINGS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Detect headings</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Bigger lines become Word headings you can restyle.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setDetectHeadings(true)}
                              aria-pressed={detectHeadings}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                detectHeadings
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetectHeadings(false)}
                              aria-pressed={!detectHeadings}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !detectHeadings
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Text styling</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Bold, italic and the font size of each run are carried into the Word file.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setStylingOn(true)}
                              aria-pressed={stylingOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                stylingOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setStylingOn(false)}
                              aria-pressed={!stylingOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !stylingOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Tables</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Grids of aligned text that the page rules draw become real Word tables.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setTablesOn(true)}
                              aria-pressed={tablesOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                tablesOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setTablesOn(false)}
                              aria-pressed={!tablesOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !tablesOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Images</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Pictures in the PDF are embedded in the Word file, sized to the text width.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setImagesOn(true)}
                              aria-pressed={imagesOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                imagesOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setImagesOn(false)}
                              aria-pressed={!imagesOn}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !imagesOn
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Match PDF page size</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Each Word page keeps the size of its PDF page. Off uses the default page size.</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setMatchPageSize(true)}
                              aria-pressed={matchPageSize}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                matchPageSize
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              On
                            </button>
                            <button
                              type="button"
                              onClick={() => setMatchPageSize(false)}
                              aria-pressed={!matchPageSize}
                              className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors border ${
                                !matchPageSize
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background text-foreground border-border hover:border-primary/50'
                              }`}
                            >
                              Off
                            </button>
                          </div>
                        </div>

                        <div className="rounded border border-border/60 bg-card p-3">
                          <div className="text-xs font-bold text-foreground mb-2">What you get</div>
                          <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                            <li className="flex items-start gap-1.5"><Type className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Real .docx — open in Word or Google Docs</li>
                            <li className="flex items-start gap-1.5"><Type className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Paragraphs and optional headings</li>
                            <li className="flex items-start gap-1.5"><Rows3 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> One Word page per PDF page</li>
                            <li className="flex items-start gap-1.5"><ScanLine className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Scanned PDFs detected with an OCR hint</li>
                          </ul>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Building your Word file…
                          </div>
                        )}
                      </div>
                    }
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Mobile-only settings drawer controls */}
        {!result && file && (
          <>
            <div
              className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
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
              <Settings2 className="h-4 w-4" />
              Settings
            </button>
          </>
        )}

        {!result && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF to Word Converter</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
                  {FEATURE_CARDS.map((f, i) => (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-muted/20">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Conversion in Three Steps</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4 sm:p-5">
                        <s.icon className="h-6 w-6 text-primary mb-3" />
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs PDF to Word?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USE_CASES.map((u, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4">
                        <u.icon className="h-5 w-5 text-primary mb-2" />
                        <h3 className="text-sm font-bold text-foreground mb-1">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Common Questions</h2>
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

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Get an Editable Word File?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Real .docx output with paragraphs and headings. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <FileText className="h-4 w-4" /> Convert to Word
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-text/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Text</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/pdf-ocr/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF OCR</a>{' · '}
              <a href="/text-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Text to PDF</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-to-word/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
