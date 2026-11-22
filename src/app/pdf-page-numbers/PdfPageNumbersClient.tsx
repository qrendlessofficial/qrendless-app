'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useLayoutEffect, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Download,
  Zap,
  Shield,
  Sparkles,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Hash,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Smartphone,
  Briefcase,
  CheckCircle2,
  RotateCw,
  FileText,
  Bold,
  Italic,
  Underline,
  Square,
  ChevronLeft,
  ChevronRight,
} from '@/components/shared/sprite-icons';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Numbering', desc: 'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: '9 Positions + Drag + Mosaic', desc: 'Tap a zone in the 3×3 grid, drag the number anywhere in the live preview, or turn on Mosaic to repeat it all over the page. A margin preset keeps it clear of the edge.', color: 'from-amber-600 to-amber-500' },
  { icon: Type, title: 'Full Style Control', desc: '17 fonts, size 8–144 pt, color, opacity, rotation, Bold, Italic, Underline, a background box, and a border. Eight formats: plain number, "Page 1", "1 of N", "1/N", roman numerals, and letters. Number every page or only custom ranges.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Reports & Essays', desc: 'Add page numbers to a school essay or work report so a teacher or boss can cite page 3, page 7, page 12 with no guesswork.' },
  { icon: Briefcase, name: 'Contracts', desc: 'Number every page of a contract before you sign and send. Both sides can refer to the same page when something needs to be checked.' },
  { icon: Smartphone, name: 'Phone Scans', desc: 'Scans made on a phone often have no page numbers. Add them so a print-out is easy to follow and re-order if pages get mixed up.' },
  { icon: Layers, name: 'Long Books', desc: 'A 100-page book draft needs page numbers so beta readers can leave notes like "page 47, fix typo". Easy to add and re-add after edits.' },
  { icon: Globe, name: 'Web Print-outs', desc: 'A web page saved as a PDF has no page numbers. Add them before you print so the pages stay in order if dropped on the floor.' },
  { icon: Hash, name: 'Slide Decks', desc: 'A PDF slide deck for a class or talk needs page numbers so the audience can jump to a slide by number during the Q&A.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Number, Font, Style, Position', desc: 'Set the start page and the first number, pick from 17 fonts, then style it: size, color, Bold, Italic, Underline, background box, border, opacity, rotation. Choose All pages or add custom ranges like 1–3 and 7–9.' },
  { icon: FileDown, title: '3. Add Numbers and Download', desc: 'Flip through the live preview to check any page, drag the number where you like, then click "Add Page Numbers". Download the numbered PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page numberer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page numberer work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through the pages and draws a small text string (the page number) at the position you pick. The font, size, style, and format are applied on every page. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What positions can I pick for page numbers?', a: 'Yes — nine zones: tap a cell in the 3×3 position grid (Top Left to Bottom Right), or drag the number right in the live preview to place it anywhere, clicking the page to jump it there. Want all-over coverage? Turn on Mosaic and the page number repeats across the whole page in a grid. Bottom-center is the most common choice; the margin setting keeps the number away from the page edge so it never gets cut off in print.' },
  { q: 'What number formats can I use?', a: 'Eight formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the number of numbered pages), "1/N", lowercase roman numerals (i, ii, iii), uppercase roman numerals (I, II, III), lowercase letters (a, b, c), and uppercase letters (A, B, C). All formats use the page number that matches the page position in the numbered run.' },
  { q: 'Can I number only specific pages?', a: 'Yes. In the "Apply to pages" section pick Custom range, set From and To (say 1 to 3), and tap Add — add as many ranges as you need; each becomes a chip you can remove with one tap. Only those pages get numbers, counted 1, 2, 3… (or i, ii, iii… for roman formats) in page order. All pages (the default) numbers every page from the start page. This is handy for numbering an appendix or a section that starts mid-document.' },
  { q: 'Can I style the numbers — bold, italic, background?', a: 'Yes. Every text style from the watermark tool is here: Bold, Italic, and Underline toggles; a background box behind the number with its own color and padding; a border with its own color and width; any text color; opacity from 10% to 100%; rotation from -180° to +180°; and letter spacing. The live preview shows the exact styled number before you apply.' },
  { q: 'Can I pick the font size?', a: 'Yes. The font size slider runs from 8 to 144 points. The default is 12 points. A bigger size is good for big pages or posters. A smaller size is good for dense documents with little white space at the edges. You can also scroll or pinch the number\'s frame in the preview to zoom it.' },
  { q: 'Which fonts can I use for the page numbers?', a: '17 fonts in five groups — Sans (Helvetica, Roboto, Inter, Poppins, Montserrat), Serif (Times, Playfair Display, Merriweather), Signature (Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy), Display (Lobster, Bebas Neue, Anton, Oswald) and Mono (Courier). Every button is drawn in its own typeface so you see exactly what you get. Premium fonts are embedded into the PDF right in your browser.' },
  { q: 'Can I skip the first page (cover or title)?', a: 'Yes. Set the start page to 2 (or any number) to begin numbering from that page. Page 1 (the cover) stays clean with no number. Numbering always starts from 1, so the second physical page shows "1". The "First number" setting can also change what the first numbered page shows (start at 5 and it reads 5, 6, 7…).' },
  { q: 'Will the page numbers reduce PDF quality?', a: 'No. Adding page numbers is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. Only a few new text objects (the numbers) are added on top. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Position = 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
type NumFormat = 'plain' | 'page' | 'of-n' | 'slash-n' | 'page-of-n' | 'roman-lower' | 'roman-upper' | 'alpha-lower' | 'alpha-upper';
// Margin presets: distance from page edge to the page number text.
// None = flush to edge (2 pt), Small = 8 pt, Medium = 28 pt, Large = 56 pt.
type NumMargin = 'none' | 'small' | 'medium' | 'large';

const POSITION_META: Record<Position, { label: string; icon: typeof AlignLeft; align: 'left' | 'center' | 'right'; vertical: 'top' | 'middle' | 'bottom' }> = {
  'top-left': { label: 'Top Left', icon: AlignLeft, align: 'left', vertical: 'top' },
  'top-center': { label: 'Top Center', icon: AlignCenter, align: 'center', vertical: 'top' },
  'top-right': { label: 'Top Right', icon: AlignRight, align: 'right', vertical: 'top' },
  'middle-left': { label: 'Middle Left', icon: AlignLeft, align: 'left', vertical: 'middle' },
  'middle-center': { label: 'Middle Center', icon: AlignCenter, align: 'center', vertical: 'middle' },
  'middle-right': { label: 'Middle Right', icon: AlignRight, align: 'right', vertical: 'middle' },
  'bottom-left': { label: 'Bottom Left', icon: AlignLeft, align: 'left', vertical: 'bottom' },
  'bottom-center': { label: 'Bottom Center', icon: AlignCenter, align: 'center', vertical: 'bottom' },
  'bottom-right': { label: 'Bottom Right', icon: AlignRight, align: 'right', vertical: 'bottom' },
};

// 3×3 grid picker order (row-major, top → bottom) — same-to-same with the
// Add Watermark position grid.
const POSITION_OPTIONS: Position[] = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const FORMAT_META: Record<NumFormat, { label: string; sample: string }> = {
  plain: { label: '1, 2, 3...', sample: '1' },
  page: { label: 'Page 1', sample: 'Page 1' },
  'of-n': { label: '1 of N', sample: '1 of 10' },
  'slash-n': { label: '1/N', sample: '1/10' },
  'page-of-n': { label: 'Page 1 of N', sample: 'Page 1 of 10' },
  'roman-lower': { label: 'i, ii, iii... (roman)', sample: 'iii' },
  'roman-upper': { label: 'I, II, III... (ROMAN)', sample: 'III' },
  'alpha-lower': { label: 'a, b, c... (letters)', sample: 'c' },
  'alpha-upper': { label: 'A, B, C... (LETTERS)', sample: 'C' },
};

// ─── Label converters (PDFCraft "Number pages…" parity: roman + letter labels) ───
function toRomanLower(n: number): string {
  const table: Array<[number, string]> = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
  ];
  let out = '';
  let rem = Math.max(1, Math.floor(n));
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

// 1→a … 26→z, 27→aa … (spreadsheet-style letter labels)
function toAlphaLower(n: number): string {
  let out = '';
  let rem = Math.max(1, Math.floor(n));
  while (rem > 0) {
    const idx = (rem - 1) % 26;
    out = String.fromCharCode(97 + idx) + out;
    rem = Math.floor((rem - 1) / 26);
  }
  return out;
}

// Single source of truth for number label text — used by BOTH the live
// preview and the PDF engine so they always render the same string.
function formatLabel(display: number, fmt: NumFormat, total: number): string {
  switch (fmt) {
    case 'page': return `Page ${display}`;
    case 'of-n': return `${display} of ${total}`;
    case 'slash-n': return `${display}/${total}`;
    case 'page-of-n': return `Page ${display} of ${total}`;
    case 'roman-lower': return toRomanLower(display);
    case 'roman-upper': return toRomanLower(display).toUpperCase();
    case 'alpha-lower': return toAlphaLower(display);
    case 'alpha-upper': return toAlphaLower(display).toUpperCase();
    case 'plain':
    default:
      return String(display);
  }
}

// Page-edge margin (in points) for each NumMargin preset.
const MARGIN_PT: Record<NumMargin, number> = {
  none: 2,
  small: 8,
  medium: 28,
  large: 56,
};

const NUMBER_PADDING = 4; // points inside the position cell

// ─── Apply-to-pages custom ranges (same-to-same with the Splitter) ──────────
// A range is a 1-based closed interval [from, to]. Ranges are clamped into
// [1, totalPages] and swapped when reversed, so a chip can never be invalid —
// the union of all chips is the set of pages that get numbered. Empty input is
// impossible; the only invalid state is "custom mode with zero chips", which
// keeps the action button disabled and shows a hint.
interface PnRange { from: number; to: number; }

function clampPnRange(from: number, to: number, total: number): PnRange {
  const totalSafe = Math.max(1, total || 1);
  let f = Math.max(1, Math.min(totalSafe, Math.round(from || 1)));
  let t = Math.max(1, Math.min(totalSafe, Math.round(to || 1)));
  if (f > t) { const tmp = f; f = t; t = tmp; }
  return { from: f, to: t };
}

function buildPnScope(ranges: PnRange[], total: number): Set<number> {
  const pages = new Set<number>();
  for (const r of ranges) {
    const { from, to } = clampPnRange(r.from, r.to, total);
    for (let p = from; p <= to; p++) pages.add(p);
  }
  return pages;
}

// ─── Shared zone anchor in VIEW space (x from left, baseline y up from bottom).
// Used by BOTH the live preview (computeAnchorsFor) and the PDF engine so the
// two can never drift. Rotation-aware: right/center alignment uses the rotated
// bounding width (rotW), middle vertical uses the rotated height (rotH), and
// top/bottom sit the UNROTATED text height against the edge — the exact zone
// math the proven Add Watermark engine draws with.
function zoneAnchorV(pos: Position, rotW: number, rotH: number, textH: number, viewW: number, viewH: number, edge: number): { x: number; y: number } {
  const meta = POSITION_META[pos];
  let x: number;
  if (meta.align === 'left') x = edge;
  else if (meta.align === 'center') x = (viewW - rotW) / 2;
  else x = viewW - edge - rotW;
  let y: number;
  if (meta.vertical === 'top') y = viewH - edge - textH;
  else if (meta.vertical === 'middle') y = (viewH - rotH) / 2;
  else y = edge;
  return { x, y };
}

// ─── Mosaic tile grid in VIEW space — same-to-same tile math as the Add
// Watermark engine: rotated bounding box as the cell footprint, centered,
// overlap-free grid with the 200-tile safety valve that stretches spacing on
// tiny stamps. Shared by the live preview and the PDF engine so both render
// the identical layout.
function mosaicTilesPt(textW: number, textH: number, rotW: number, rotH: number, viewW: number, viewH: number): Array<{ x: number; y: number }> {
  const gapX = Math.max(textH * 0.6, rotW * 0.55);
  const gapY = Math.max(textH * 0.8, rotH * 0.55);
  let stepX = Math.max(rotW + gapX, 12);
  let stepY = Math.max(rotH + gapY, 12);
  const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
  let nX = tileCount(viewW, stepX, rotW);
  let nY = tileCount(viewH, stepY, rotH);
  const MAX_TILES = 200;
  if (nX * nY > MAX_TILES) {
    const scale = Math.sqrt((nX * nY) / MAX_TILES);
    stepX *= scale;
    stepY *= scale;
    nX = tileCount(viewW, stepX, rotW);
    nY = tileCount(viewH, stepY, rotH);
  }
  const gridW = (nX - 1) * stepX + rotW;
  const gridH = (nY - 1) * stepY + rotH;
  const startX = (viewW - gridW) / 2;
  const startY = (viewH - gridH) / 2;
  const tiles: Array<{ x: number; y: number }> = [];
  for (let ix = 0; ix < nX; ix += 1) {
    for (let iy = 0; iy < nY; iy += 1) tiles.push({ x: startX + ix * stepX, y: startY + iy * stepY });
  }
  return tiles;
}

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Gray', hex: '#6B7280' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

// ─── Easy number stepper — big − / value / + buttons so changing the start
// page or first number is three obvious taps (no typing confusion).
function NumberStepper({ id, value, min, max, onChange, ariaLabel }: {
  id?: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  ariaLabel: string;
}) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div className="flex items-stretch gap-1.5">
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        className="inline-flex h-12 w-11 shrink-0 items-center justify-center border border-border/60 text-lg font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        aria-label={`Decrease ${ariaLabel}`}
      >
        −
      </button>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          if (!isNaN(n)) onChange(clamp(n));
        }}
        onBlur={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(clamp(isNaN(n) ? value : n));
        }}
        placeholder={String(min)}
        autoComplete="off"
        className="h-12 flex-1 text-center text-base font-bold tabular-nums"
        aria-label={ariaLabel}
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        className="inline-flex h-12 w-11 shrink-0 items-center justify-center border border-border/60 text-lg font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        aria-label={`Increase ${ariaLabel}`}
      >
        +
      </button>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageNumbersClient() {
  // ─── File state (single PDF — numbering works on one document at a time) ──
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);

  // ─── Numbering settings ───
  const [position, setPosition] = useState<Position>('bottom-center');
  // Numbering starts on this page; pages before it stay clean. Ignored in
  // custom-range mode (the chips decide the pages there).
  const [startPage, setStartPage] = useState<number>(1);
  // First number shown on the first numbered page (PDFCraft start_number):
  // 1 counts from 1; 5 makes the first numbered page read "5".
  const [numberStart, setNumberStart] = useState<number>(1);
  const [format, setFormat] = useState<NumFormat>('plain');
  // Page-edge margin preset.
  const [margin, setMargin] = useState<NumMargin>('medium');

  // ─── Style settings (same-to-same with the Add Watermark tool) ───
  // Font system — one shared PDF_FONTS list (standard pdf-lib fonts with real
  // Bold/Italic variants + premium TTFs embedded on apply).
  const [fontId, setFontId] = useState<string>('helvetica');
  const [fontSize, setFontSize] = useState<number>(12);
  const [color, setColor] = useState<string>('#000000');
  const [opacity, setOpacity] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [bold, setBold] = useState<boolean>(false);
  const [italic, setItalic] = useState<boolean>(false);
  const [underline, setUnderline] = useState<boolean>(false);
  // Background box behind the number (drawn as a filled rectangle).
  const [bgEnabled, setBgEnabled] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [bgPadding, setBgPadding] = useState<number>(4);
  // Border around the number box (rectangle outline).
  const [borderEnabled, setBorderEnabled] = useState<boolean>(false);
  const [borderColor, setBorderColor] = useState<string>('#000000');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  // Letter spacing (tracking) — drawn per character (see pdf-text-tracking).
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  // Mosaic — repeat the page number across the whole page (position ignored).
  const [mosaic, setMosaic] = useState<boolean>(false);
  // Free placement anchor in VIEW-space points (drag/click in the preview).
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingStamp, setIsDraggingStamp] = useState<boolean>(false);

  // ─── Page targeting: number ALL pages (default) or only custom ranges ────
  // 'all' numbers every page from the start page. 'custom' numbers the union
  // of the added range chips (From–To + Add, Splitter pattern); chips are
  // clamped into the document and reversed ranges auto-swap, so a chip can
  // never be invalid. In custom mode the start page is ignored — the chips
  // decide the pages, numbered 1, 2, 3… in order.
  const [pageScope, setPageScope] = useState<'all' | 'custom'>('all');
  const [pnRanges, setPnRanges] = useState<PnRange[]>([]);
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(1);

  // ─── Preview page navigation (user request: preview ANY page, not just 1) ──
  const [previewPage, setPreviewPage] = useState<number>(1);

  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)

  // Scope for the loaded document — null = all pages from start page.
  const pnScopePages = pageScope === 'custom' && numPages ? buildPnScope(pnRanges, numPages) : null;
  const pageScopeInvalid = pageScope === 'custom' && (!pnScopePages || pnScopePages.size === 0);
  const startPos = Math.max(1, Math.min(startPage, numPages ?? 1));
  const numberedCount = numPages
    ? (pnScopePages ? pnScopePages.size : Math.max(0, numPages - startPos + 1))
    : 0;
  const previewPageStamped = numPages
    ? (pnScopePages ? pnScopePages.has(previewPage) : previewPage >= startPos)
    : false;
  // The number THIS previewed page will show (null = page stays clean).
  const previewDisplay = (() => {
    if (!numPages || numberedCount === 0) return null;
    if (pnScopePages) {
      if (!pnScopePages.has(previewPage)) return null;
      let count = 0;
      for (let i = 1; i <= previewPage; i++) if (pnScopePages.has(i)) count++;
      return count + numberStart - 1;
    }
    if (previewPage < startPos) return null;
    return previewPage - startPos + numberStart;
  })();
  const previewText = previewDisplay !== null ? formatLabel(previewDisplay, format, numberedCount) : '';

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
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // ─── Live preview geometry (same-to-same with the Add Watermark preview) ───
  // previewDims = the SELECTED page's VIEW dimensions in PDF points (the
  // pdf.js viewport already includes /Rotate) — drives the preview box's real
  // page aspect. previewBoxW = measured on-screen width of that box
  // (ResizeObserver) so the overlay can scale pt→px with the exact ratio the
  // engine uses. textWpx = measured pixel width of the number text in the
  // preview font, so right/center/middle anchoring and every Mosaic tile hug
  // the REAL glyphs instead of a char-count guess.
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);
  const [previewBoxW, setPreviewBoxW] = useState<number>(0);
  const [textWpx, setTextWpx] = useState<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const previewRoRef = useRef<ResizeObserver | null>(null);
  const measSpanRef = useRef<HTMLSpanElement | null>(null);
  const stampDragMovedRef = useRef<boolean>(false);
  const stampPinchRef = useRef<{ d0: number; s0: number } | null>(null);
  // Live font-size mirror for gesture handlers (pinch zoom reads the current
  // value without re-binding listeners mid-gesture).
  const fontSizeRef = useRef<number>(fontSize);
  fontSizeRef.current = fontSize;
  // Callback ref: the preview box mounts only after a file is uploaded, so
  // the ResizeObserver must attach on mount (not in a mount-time effect).
  // The same mount point also binds the non-passive wheel listener used for
  // frame zoom (see stampWheelHandlerRef). The bound-ref guard keeps exactly
  // ONE listener even when React StrictMode mounts → unmounts → remounts
  // the same DOM node in dev (otherwise every wheel tick zoomed twice).
  const stampWheelBoundRef = useRef<{ el: HTMLDivElement; fn: (e: WheelEvent) => void } | null>(null);
  const attachPreviewBox = useCallback((el: HTMLDivElement | null) => {
    previewBoxRef.current = el;
    previewRoRef.current?.disconnect();
    previewRoRef.current = null;
    if (stampWheelBoundRef.current) {
      stampWheelBoundRef.current.el.removeEventListener('wheel', stampWheelBoundRef.current.fn);
      stampWheelBoundRef.current = null;
    }
    if (el) {
      const fn = (e: WheelEvent) => stampWheelHandlerRef.current(e);
      el.addEventListener('wheel', fn, { passive: false });
      stampWheelBoundRef.current = { el, fn };
    }
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        setPreviewBoxW((prev) => (Math.abs(prev - w) < 0.5 ? prev : Math.round(w * 10) / 10));
      });
      ro.observe(el);
      previewRoRef.current = ro;
    }
  }, []);
  // Cache for fetched custom-font TTF ArrayBuffers — keyed by font id. The
  // PDFFont objects themselves are tied to a specific PDFDocument and can't
  // be cached, but the raw bytes can be reused across operations.
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());

  const fontDef: FontDef = getFontById(fontId);

  // Auto-close the mobile settings drawer whenever the workspace leaves the file state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Render the SELECTED preview page to canvas (real preview, under the
  // number overlay). The parsed pdf.js document is cached per File so
  // flipping preview pages never re-parses the file (critical on 1000-page
  // PDFs). Every render cancels the previous task before touching the canvas
  // (pdf.js forbids two concurrent renders on one canvas), and switching
  // files / leaving the workspace destroys the document to free the worker's
  // memory — no leaks even after many page flips.
  // pdf.js v6 destroys the document through its LOADING TASK (the proxy has
  // no public destroy), so the cache keeps the task alongside its promise.
  const pdfjsDocEntryRef = useRef<{ key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } | null>(null);
  const getPdfjsDoc = useCallback((file: File): Promise<PDFDocumentProxy> => {
    const cached = pdfjsDocEntryRef.current;
    if (cached && cached.key === file) return cached.docPromise;
    const pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const buf = await file.arrayBuffer();
      return pdfjs.getDocument({ data: buf });
    })();
    const entry: { key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } = { key: file, task: null, docPromise: null as unknown as Promise<PDFDocumentProxy> };
    entry.docPromise = pdfjsPromise.then((t) => {
      entry.task = t;
      pdfjsDocEntryRef.current = entry;
      return t.promise;
    });
    pdfjsDocEntryRef.current = entry;
    // A failed load clears its own cache entry (the next call retries).
    entry.docPromise.catch(() => {
      if (pdfjsDocEntryRef.current === entry) pdfjsDocEntryRef.current = null;
    });
    // Destroy the previous file's document (frees the pdf.js worker memory).
    if (cached && cached.key !== file && cached.task) {
      cached.task.destroy().catch(() => {});
    }
    return entry.docPromise;
  }, []);
  const destroyPdfjsDoc = useCallback(() => {
    const cached = pdfjsDocEntryRef.current;
    pdfjsDocEntryRef.current = null;
    if (cached?.task) cached.task.destroy().catch(() => {});
  }, []);
  // Free the pdf.js worker document when the component unmounts (memory).
  useEffect(() => () => destroyPdfjsDoc(), [destroyPdfjsDoc]);

  useEffect(() => {
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    async function renderPreview() {
      if (!pdfFile) {
        setPreviewDims(null);
        return;
      }
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      try {
        const doc = await getPdfjsDoc(pdfFile);
        if (cancelled) return;
        const pageNo = Math.max(1, Math.min(previewPage, doc.numPages));
        const page = await doc.getPage(pageNo);
        if (cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        // Crop-PDF-grade render (longest side ≤1600, scale ≤2.5) so the page
        // stays crisp at the full-size preview box (same-to-same sizing).
        const viewportBase = page.getViewport({ scale: 1 });
        // Real VIEW dimensions in points for THIS page (pdf.js viewport
        // already includes /Rotate) — the preview box takes the true page
        // aspect and the overlay scales pt→px with the same ratio the
        // engine uses.
        setPreviewDims({ w: viewportBase.width, h: viewportBase.height });
        const scale = Math.min(2.5, 1600 / Math.max(viewportBase.width, viewportBase.height));
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const renderTask = page.render({ canvas, canvasContext: ctx, viewport });
        task = renderTask;
        await renderTask.promise;
      } catch {
        // Render cancelled (page flip) or pdfjs failed — the number
        // overlay still shows on the last painted page
      }
    }
    void renderPreview();
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* already done */ }
    };
  }, [pdfFile, previewPage, getPdfjsDoc]);

  // ─── Preview font + scale (computed once per render, shared by the
  // measurer span, the overlay number, and the anchor math below) ───
  const previewCss = getPreviewFontCss(fontDef, bold, italic);
  // Premium fonts ship one weight — the browser synthesizes bold/italic the
  // same way the PDF engine simulates them (fill+stroke / slant), so what you
  // see matches the output. Standard fonts get their real CSS B/I.
  const effPreviewCss = fontDef.source === 'custom'
    ? { fontFamily: previewCss.fontFamily, fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }
    : previewCss;
  const viewWpt = previewDims?.w ?? 595;
  const viewHpt = previewDims?.h ?? 842;
  const previewScale = previewBoxW > 0 && viewWpt > 0 ? previewBoxW / viewWpt : 0;
  const previewFontPx = previewScale > 0 ? fontSize * previewScale : 0;
  const previewLsPx = letterSpacing * previewScale;

  // Measure the REAL rendered text width in the preview font (two-pass,
  // settled before paint): the overlay anchors — right/center/middle zones
  // and every Mosaic tile — use this instead of a char-count estimate, so
  // the number sits properly left/right and the size slider drives the
  // preview 1:1 with what the PDF engine will draw.
  useLayoutEffect(() => {
    const el = measSpanRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width; // fractional — offsetWidth rounds
    setTextWpx((prev) => (prev !== null && Math.abs(prev - w) < 0.5 ? prev : w));
  }, [previewText, fontId, bold, italic, letterSpacing, previewFontPx, previewDims]);

  // pt→display anchor computation — EXACT same zone/tile math as the drawing
  // engine (handleAddNumbers), mapped into preview space. In PDF space the
  // anchor (vx, vy) sits at the number's baseline-left; here it becomes a
  // top-left pixel position (the span lifts its baseline onto it). The page
  // margin preset feeds the same edge the engine uses, so the preview and
  // the output agree at every margin.
  const computeAnchorsFor = useCallback((Wpt: number, Hpt: number): Array<{ x: number; y: number }> => {
    if (!previewDims || previewScale <= 0 || Wpt <= 0 || Hpt <= 0) return [];
    const dispH = viewHpt * previewScale;
    const edge = MARGIN_PT[margin] + NUMBER_PADDING;
    const rad = (rotation * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const rotW = Wpt * c + Hpt * s;
    const rotH = Wpt * s + Hpt * c;
    const toDisp = (vx: number, vy: number) => ({ x: vx * previewScale, y: dispH - vy * previewScale });
    if (!mosaic && customPos) {
      // Free placement (drag/click in the preview) — the stored view-space
      // anchor is used exactly as-is (clamped to the page), the same point
      // the PDF engine draws from.
      const vx = Math.max(0, Math.min(viewWpt, customPos.x));
      const vy = Math.max(0, Math.min(viewHpt, customPos.y));
      return [toDisp(vx, vy)];
    }
    if (mosaic) {
      // Same centered, overlap-free tile grid as the engine (incl. the
      // 200-tile safety valve that stretches spacing on tiny stamps).
      return mosaicTilesPt(Wpt, Hpt, rotW, rotH, viewWpt, viewHpt).map((t) => toDisp(t.x, t.y));
    }
    const anchor = zoneAnchorV(position, rotW, rotH, Hpt, viewWpt, viewHpt, edge);
    return [toDisp(anchor.x, anchor.y)];
  }, [previewDims, previewScale, viewWpt, viewHpt, rotation, mosaic, customPos, position, margin]);

  // The previewed page's number anchors at baseline-left with the measured
  // pixel width. Empty when the page stays clean (custom range / start page).
  const computeStampAnchors = (): Array<{ x: number; y: number }> => {
    if (!previewDims || !textWpx || previewScale <= 0 || previewFontPx <= 0 || !previewText) return [];
    return computeAnchorsFor(textWpx / previewScale, fontSize);
  };

  // Style for the preview number — mirrors what the engine draws: real font
  // (CSS B/I for standard fonts, browser-synthesized for premium), scaled
  // padding/border/underline/spacing, and rotation around the text's own
  // baseline-left point (the exact pivot pdf-lib uses). `top` is the BASELINE
  // position; translateY(-78%) lifts the line box so its baseline (~78% down,
  // same empirical ratio as the Add Text overlay) sits exactly on that point,
  // then rotate pivots around it — pdf-lib's drawText rotates around the pen
  // anchor too, so glyphs land where the PDF puts them.
  const stampStyle = (ax: number, ay: number): React.CSSProperties => ({
    position: 'absolute',
    left: `${ax}px`,
    top: `${ay}px`,
    transformOrigin: '0 78%',
    transform: `translateY(-78%)${rotation !== 0 ? ` rotate(${-rotation}deg)` : ''}`,
    fontFamily: effPreviewCss.fontFamily,
    fontWeight: effPreviewCss.fontWeight,
    fontStyle: effPreviewCss.fontStyle,
    fontSize: `${previewFontPx}px`,
    color,
    opacity: Math.max(0, Math.min(1, opacity / 100)),
    whiteSpace: 'pre',
    lineHeight: 1.2,
    letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined,
    background: bgEnabled ? bgColor : undefined,
    padding: bgEnabled ? `${Math.max(0, bgPadding) * previewScale}px` : undefined,
    outline: borderEnabled ? `${Math.max(0.5, borderWidth) * previewScale}px solid ${borderColor}` : undefined,
    textDecorationLine: underline ? 'underline' : undefined,
    textDecorationThickness: `${Math.max(1, previewFontPx / 18)}px`,
    textUnderlineOffset: `${previewFontPx * 0.08}px`,
  });

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setPreviewPage(1);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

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
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // When any option changes, clear previous result so the user re-runs
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  // ─── Custom-range chip actions (declared here because they clear the
  // stale result). Add the From–To inputs as a range chip (clamped +
  // swapped like the Splitter), then auto-advance the inputs to the next
  // page so adding "1–3" then "4–6" is two taps. Enter in either input
  // adds too.
  const addPnRange = useCallback(() => {
    if (!numPages) return;
    const r = clampPnRange(rangeFrom, rangeTo, numPages);
    setPnRanges((prev) => [...prev, r]);
    const next = Math.min(numPages, r.to + 1);
    setRangeFrom(next);
    setRangeTo(next);
    clearResult();
  }, [numPages, rangeFrom, rangeTo, clearResult]);
  const removePnRange = useCallback((idx: number) => {
    setPnRanges((prev) => prev.filter((_, i) => i !== idx));
    clearResult();
  }, [clearResult]);
  const clearPnRanges = useCallback(() => {
    setPnRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    clearResult();
  }, [clearResult]);

  const onFormatChange = useCallback((v: NumFormat) => { setFormat(v); clearResult(); }, [clearResult]);
  const onMarginChange = useCallback((v: NumMargin) => { setMargin(v); clearResult(); }, [clearResult]);
  const onStartPageChange = useCallback((v: number) => { setStartPage(Math.max(1, v)); clearResult(); }, [clearResult]);
  const onNumberStartChange = useCallback((v: number) => { setNumberStart(Math.max(1, v)); clearResult(); }, [clearResult]);
  // Zoom the number straight from the preview frame (wheel / pinch) —
  // clamps match the slider (font 8–144 pt).
  const zoomStampSize = useCallback((steps: number) => {
    setFontSize((fs) => Math.max(8, Math.min(144, Math.round(fs + steps))));
    clearResult();
  }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onPositionChange = useCallback((v: Position) => { setPosition(v); setCustomPos(null); clearResult(); }, [clearResult]);
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onMosaicChange = useCallback((v: boolean) => { setMosaic(v); clearResult(); }, [clearResult]);
  const onFontChange = useCallback((v: string) => { setFontId(v); clearResult(); }, [clearResult]);
  const onBoldChange = useCallback((v: boolean) => { setBold(v); clearResult(); }, [clearResult]);
  const onItalicChange = useCallback((v: boolean) => { setItalic(v); clearResult(); }, [clearResult]);
  const onUnderlineChange = useCallback((v: boolean) => { setUnderline(v); clearResult(); }, [clearResult]);
  const onBgEnabledChange = useCallback((v: boolean) => { setBgEnabled(v); clearResult(); }, [clearResult]);
  const onBgColorChange = useCallback((v: string) => { setBgColor(v); clearResult(); }, [clearResult]);
  const onBgPaddingChange = useCallback((v: number) => { setBgPadding(v); clearResult(); }, [clearResult]);
  const onBorderEnabledChange = useCallback((v: boolean) => { setBorderEnabled(v); clearResult(); }, [clearResult]);
  const onBorderColorChange = useCallback((v: string) => { setBorderColor(v); clearResult(); }, [clearResult]);
  const onBorderWidthChange = useCallback((v: number) => { setBorderWidth(v); clearResult(); }, [clearResult]);
  const onLetterSpacingChange = useCallback((v: number) => { setLetterSpacing(v); clearResult(); }, [clearResult]);

  // ─── Drag / click placement in the live preview (same-to-same with Add Watermark) ───
  // Convert a mouse/touch client coordinate → PDF view-space points using the
  // preview box's on-screen rect (it carries the real page aspect).
  const previewBoxToView = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = previewBoxRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: Math.max(0, Math.min(viewWpt, (px / rect.width) * viewWpt)),
      y: Math.max(0, Math.min(viewHpt, viewHpt - (py / rect.height) * viewHpt)),
    };
  }, [viewWpt, viewHpt]);

  // Click anywhere on the page preview to JUMP the number there (fast
  // placement); dragging the number itself fine-tunes. Ignored while Mosaic
  // repeats the number (position is meaningless there) and for clicks that
  // end a drag.
  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mosaic || isDraggingStamp || stampDragMovedRef.current || !previewText) return;
    const pt = previewBoxToView(e.clientX, e.clientY);
    if (!pt) return;
    setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    clearResult();
  }, [mosaic, isDraggingStamp, previewText, previewBoxToView, clearResult]);

  // Drag / pinch the selection frame: mousedown/touchstart on it →
  // document-level move updates the anchor in real time, release ends. Same
  // gesture model as the Add Watermark overlay: the cursor becomes the
  // number's anchor point. Starting with TWO fingers is a pinch-zoom instead
  // of a drag — the finger distance scales the font size (8–144 pt clamp).
  const handleStampDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic || !previewText) return;
    e.preventDefault();
    e.stopPropagation();
    stampDragMovedRef.current = false;
    setIsDraggingStamp(true);
    const startTouches = 'touches' in e ? Array.from(e.touches) : null;
    if (startTouches && startTouches.length >= 2) {
      stampPinchRef.current = {
        d0: Math.max(1, Math.hypot(startTouches[0].clientX - startTouches[1].clientX, startTouches[0].clientY - startTouches[1].clientY)),
        s0: fontSizeRef.current,
      };
    }
    const twoFingerDist = (ev: MouseEvent | TouchEvent) => {
      if (!('touches' in ev) || ev.touches.length < 2) return 0;
      return Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY);
    };
    const onMove = (ev: MouseEvent | TouchEvent) => {
      stampDragMovedRef.current = true;
      if (stampPinchRef.current) {
        // Pinch-zoom in progress: finger distance scales the font size.
        const d = twoFingerDist(ev);
        if (d > 0) {
          const scaled = Math.round((stampPinchRef.current.s0 * d) / stampPinchRef.current.d0);
          setFontSize(Math.max(8, Math.min(144, scaled)));
          clearResult();
        }
        return;
      }
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : (ev as MouseEvent).clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : (ev as MouseEvent).clientY;
      const pt = previewBoxToView(mx, my);
      if (!pt) return;
      setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      stampPinchRef.current = null;
      if (stampDragMovedRef.current) clearResult();
      // Reset the moved-flag AFTER the click event that trails this mouseup
      // has been seen (the click handler uses it to ignore drag-ending
      // clicks) — otherwise every later click-to-jump stays blocked.
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [mosaic, previewText, previewBoxToView, clearResult]);

  // Wheel zoom on the selection frame — zooms ONLY when the cursor hovers
  // the frame itself (checked via [data-stamp-frame]); elsewhere the page
  // scrolls normally. Attached as a non-passive native listener on the
  // preview box (React's root wheel listener is passive, so preventDefault
  // inside onWheel would not stop the scroll). The handler reads fresh state
  // through a ref because the box outlives re-renders.
  const stampWheelHandlerRef = useRef<(e: WheelEvent) => void>(() => {});
  stampWheelHandlerRef.current = (e: WheelEvent) => {
    if (mosaic || !previewText) return;
    if (!(e.target instanceof Element) || !e.target.closest('[data-stamp-frame]')) return;
    e.preventDefault();
    zoomStampSize(e.deltaY < 0 ? 2 : -2);
  };

  // ─── Add page numbers (100% browser-based via pdf-lib) ───
  // Same drawing engine as the Add Watermark tool: standard fonts with real
  // Bold/Italic variants, premium TTF fonts embedded via @pdf-lib/fontkit,
  // optional background box, border, underline, letter spacing, and
  // page-rotation compensation (/Rotate 90/180/270) so the number lands in
  // the chosen zone and stays upright on rotated pages too. The number text
  // is computed PER PAGE from the numbering settings — the previewed page
  // always shows exactly what that page gets.
  const handleAddNumbers = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees, TextRenderingMode, pushGraphicsState, popGraphicsState, beginText, endText, setFillingColor, setStrokingColor, setTextRenderingMode, setLineWidth, setFontAndSize, rotateAndSkewTextRadiansAndTranslate, showText, setGraphicsState } = await import('pdf-lib');
      // @pdf-lib/fontkit is required to embed custom TTF fonts (Dancing Script,
      // Great Vibes, etc). Standard pdf-lib fonts don't need it, but registering
      // it eagerly is harmless and means premium fonts Just Work when picked.
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      pdfDoc.registerFontkit(fontkit);

      // ─── Embed the chosen font ───
      // Standard fonts (Helvetica/Times/Courier) use pdf-lib's built-in
      // StandardFonts enum, which also supports Bold/Italic variants at no
      // extra bytes cost. Premium fonts are fetched as TTF ArrayBuffers
      // (cached per font id from /fonts/ — same-origin, no external service)
      // and embedded with subsetting so the file stays small. A Helvetica
      // fallback keeps the action from hard-failing on a font problem.
      let fontObj;
      const standardEnum = getStandardFontEnum(fontDef, bold, italic);
      try {
        if (standardEnum) {
          fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
        } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
          setProgressLabel('Loading premium font...');
          setProgress(35);
          let ttfBytes = fontBytesCacheRef.current.get(fontDef.id);
          if (!ttfBytes) {
            const res = await fetch(`/fonts/${fontDef.ttfFile}`);
            if (!res.ok) throw new Error(`Could not load font "${fontDef.name}".`);
            ttfBytes = await res.arrayBuffer();
            fontBytesCacheRef.current.set(fontDef.id, ttfBytes);
          }
          fontObj = await pdfDoc.embedFont(ttfBytes, { subset: true });
        } else {
          fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
        }
      } catch {
        fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }

      setProgressLabel('Drawing numbers...');
      setProgress(50);
      // Convert opacity 0-100 to 0-1
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      const textColor = rgb(r, g, b);
      // ─── Synthetic Bold/Italic for premium single-weight fonts ───
      // The 3 standard fonts (Helvetica/Times/Courier) already got their REAL
      // Bold/Italic variants via getStandardFontEnum above. Premium TTFs ship
      // in a single weight, so B/I used to be dead buttons there — now:
      //   • Bold  → PDF fill+stroke text rendering mode (Tr 2), the same
      //     trick Word/browsers use for faux bold. Fill and stroke share one
      //     color and one ExtGState (ca+CA), so low-opacity numbers stay
      //     uniform instead of going darker the way a double-draw would.
      //   • Italic → xSkew slant around the baseline (12°), exactly how the
      //     text matrix shears a glyph. Standard fonts never hit this path.
      const usingTtfFont = !standardEnum && fontDef.source === 'custom' && !!fontDef.ttfFile;
      const synthBold = usingTtfFont && bold;
      const synthItalic = usingTtfFont && italic;
      const skewDeg = synthItalic ? 12 : 0;
      const boldStrokeW = Math.max(0.35, fontSize * 0.03);
      // Visual bbox extras: the stroke extends past the glyph outline by ~⅔
      // of its width; the 12° slant pushes the ~0.85em ascender sideways by
      // tan(12°). Both keep zone centering + bg/border boxes hugging the text.
      const boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
      const italicExtraW = synthItalic ? fontSize * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
      // Colors for the optional background box + border
      const bgRgb = hexToRgb(bgColor);
      const bgRgbColor = rgb(bgRgb.r, bgRgb.g, bgRgb.b);
      const borderRgb = hexToRgb(borderColor);
      const borderRgbColor = rgb(borderRgb.r, borderRgb.g, borderRgb.b);
      const edge = MARGIN_PT[margin] + NUMBER_PADDING;

      // ─── Page-rotation compensation (/Rotate 90/180/270) — same-to-same
      // with the Add Watermark engine. Scanned PDFs and rotated exports
      // commonly carry a /Rotate entry. pdf-lib draws in the page's UNROTATED
      // coordinate space, while the preview shows the ROTATED view the user
      // sees and picks zones on. We compute the stamp anchor in VIEW space
      // (x from left, y up from bottom of the DISPLAYED page), convert it to
      // unrotated PDF space, and add the page rotation to the text rotation
      // so glyphs render upright in the chosen zone on every page. For
      // unrotated pages this mapping is the identity — zero change from the
      // proven zone math.
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      const pages = pdfDoc.getPages();
      // Page targeting — null scope = number every page from the start page
      // (previous behavior); a Set scope numbers only the pages covered by
      // the custom range chips (re-clamped against the REAL loaded page
      // count — stale state can never mismatch). An empty scope can't
      // happen: the action button is disabled until at least one chip
      // exists, but we still guard.
      const scope = pageScope === 'custom' ? buildPnScope(pnRanges, pages.length) : null;
      if (pageScope === 'custom' && (!scope || scope.size === 0)) {
        setError('Add at least one page range first — set From and To, then tap Add.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      // Ordered list of 1-based page numbers that get a number, with the
      // display number each one shows. All-pages mode numbers from the start
      // page; custom mode numbers the chips in ascending page order.
      const numberedPages: number[] = [];
      const startClamped = Math.max(1, Math.min(startPage, pages.length));
      for (let i = 1; i <= pages.length; i++) {
        if (scope ? scope.has(i) : i >= startClamped) numberedPages.push(i);
      }
      if (numberedPages.length === 0) {
        setError('No pages to number — every page is excluded by the current settings.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      const totalDisplay = numberedPages.length;
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));

      for (let idx = 0; idx < numberedPages.length; idx++) {
        const page = pages[numberedPages[idx] - 1];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — swapped for quarter-turned pages
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;
        const display = numberStart + idx;
        const text = formatLabel(display, format, totalDisplay);
        const textHeight = fontSize;
        let baseTextWidth = fontSize; // fallback if the embedded font cannot measure
        try {
          baseTextWidth = measureTextTracked(text, fontObj, fontSize, letterSpacing);
        } catch {
          // keep fallback
        }
        const textWidth = baseTextWidth + boldExtraW + italicExtraW;
        const rotW = textWidth * cos + textHeight * sin;
        const rotH = textWidth * sin + textHeight * cos;

        // Draws this page's number (background box + text + underline) with
        // its rotated bounding box anchored at a VIEW-space (vx, vy). Shared
        // by the single-position mode and every Mosaic tile so both paths
        // always render identically (same-to-same with the Add Watermark
        // drawStampAt).
        const drawStampAt = (vx: number, vy: number) => {
          const anchorP = viewToPage(vx, vy, rot, W, H);

          // ─── 1. Background rectangle + Border (BEFORE text so text appears on top) ───
          // The rect hugs the unrotated text box around the same anchor the
          // text is drawn from, and inherits the same draw rotation.
          if (bgEnabled || borderEnabled) {
            const pad = Math.max(0, bgPadding);
            const ascenderH = fontSize * 0.85;
            const descenderH = fontSize * 0.20;
            const rectVX = vx - pad;
            const rectVY = vy - descenderH - pad;
            const rectW = textWidth + pad * 2;
            const rectH = ascenderH + descenderH + pad * 2;
            const rc = viewToPage(rectVX, rectVY, rot, W, H);
            page.drawRectangle({
              x: rc.x,
              y: rc.y,
              width: rectW,
              height: rectH,
              color: bgEnabled ? bgRgbColor : undefined,
              opacity: bgEnabled ? op : 0,
              borderColor: borderEnabled ? borderRgbColor : undefined,
              borderWidth: borderEnabled ? Math.max(0.5, borderWidth) : 0,
              borderOpacity: borderEnabled ? op : 0,
              rotate: degrees(rotation + rot),
            });
          }

          // ─── 2. The page number ───
          // Appended to the END of the page's content stream — the number
          // sits ON TOP of existing page content. Letter spacing is drawn
          // per character (pdf-lib has no Tc/charSpacing support).
          if (synthBold) {
            // Premium font + Bold → fill+stroke text (Tr 2) via raw operators.
            // One ExtGState carries both fill (ca) and stroke (CA) alpha so
            // the number stays one uniform color/opacity at any setting.
            const pageExt = page as unknown as {
              fontKey?: PDFName;
              maybeEmbedGraphicsState?: (o: { opacity?: number; borderOpacity?: number }) => PDFName | undefined;
            };
            page.setFont(fontObj);
            const fontKey = pageExt.fontKey;
            if (!fontKey) throw new Error('Could not register the embedded font for simulated bold.');
            const gsKey = pageExt.maybeEmbedGraphicsState?.({ opacity: op, borderOpacity: op });
            const rotRad = ((rotation + rot) * Math.PI) / 180;
            const skewRad = (skewDeg * Math.PI) / 180;
            const pushChunk = (chunk: string, cx: number, cy: number) => {
              page.pushOperators(
                pushGraphicsState(),
                ...(gsKey ? [setGraphicsState(gsKey)] : []),
                beginText(),
                setFillingColor(textColor),
                setStrokingColor(textColor),
                setLineWidth(boldStrokeW),
                setTextRenderingMode(TextRenderingMode.FillAndOutline),
                setFontAndSize(fontKey, fontSize),
                rotateAndSkewTextRadiansAndTranslate(rotRad, skewRad, 0, anchorP.x + cx, anchorP.y + cy),
                showText(fontObj.encodeText(chunk)),
                endText(),
                popGraphicsState(),
              );
            };
            if (letterSpacing === 0) {
              pushChunk(text, 0, 0);
            } else {
              // Tracked bold: step each glyph along the rotated baseline and
              // stroke+fill it individually (same math as drawTextTracked).
              const dx = Math.cos(rotRad);
              const dy = Math.sin(rotRad);
              let cursor = 0;
              for (const ch of Array.from(text)) {
                pushChunk(ch, dx * cursor, dy * cursor);
                let w = 0;
                try { w = fontObj.widthOfTextAtSize(ch, fontSize); } catch { w = ch.length * fontSize * 0.55; }
                cursor += w + letterSpacing;
              }
            }
          } else {
            // Standard font (real B/I variant) or premium font without bold.
            // Synthetic italic rides in via xSkew on every drawText call.
            drawTextTracked(
              (t, o) => page.drawText(t, {
                ...(o as unknown as Parameters<typeof page.drawText>[1]),
                ...(skewDeg ? { xSkew: degrees(skewDeg) } : {}),
              }),
              fontObj,
              text,
              {
                x: anchorP.x,
                y: anchorP.y,
                size: fontSize,
                rotateDeg: rotation + rot,
                degreesFn: degrees,
                color: textColor,
                opacity: op,
                spacing: letterSpacing,
              },
            );
          }

          // ─── 3. Underline (AFTER text so it appears on top of bg + below glyphs visually) ───
          // Drawn as a thin line below the baseline (baseline-advance length,
          // excluding slant/stroke bbox extras). Both endpoints are converted
          // through the same view→page mapping so rotated pages underline
          // correctly.
          if (underline) {
            const lineThickness = Math.max(0.5, fontSize / 18);
            const sp = viewToPage(vx, vy - fontSize * 0.18, rot, W, H);
            const ep = viewToPage(vx + baseTextWidth, vy - fontSize * 0.18, rot, W, H);
            page.drawLine({
              start: { x: sp.x, y: sp.y },
              end: { x: ep.x, y: ep.y },
              thickness: lineThickness,
              color: textColor,
              opacity: op,
            });
          }
        };

        if (mosaic) {
          // ─── Mosaic: repeat this page's number across the whole page ───
          // Tiles step along the PAGE axes with the rotated stamp box
          // (rotW × rotH) as the cell footprint, so rotated stamps never
          // overlap. The grid is centered and kept fully inside the page.
          for (const tile of mosaicTilesPt(textWidth, textHeight, rotW, rotH, viewW, viewH)) {
            drawStampAt(tile.x, tile.y);
          }
        } else {
          let vx: number;
          let vy: number;
          if (customPos) {
            // Free placement from drag/click in the live preview — the stored
            // view-space anchor is used exactly as-is (clamped to the page),
            // same-to-same with what the preview shows. Per-page clamping
            // keeps the anchor inside pages of a different size.
            vx = Math.max(0, Math.min(viewW, customPos.x));
            vy = Math.max(0, Math.min(viewH, customPos.y));
          } else {
            const anchor = zoneAnchorV(position, rotW, rotH, textHeight, viewW, viewH, edge);
            vx = anchor.x;
            vy = anchor.y;
          }
          drawStampAt(vx, vy);
        }
        if (idx % 5 === 0 && idx > 0) {
          setProgress(50 + Math.round((idx / numberedPages.length) * 35));
          // Yield to the event loop so the progress bar keeps painting on
          // huge documents (1000+ pages) — no frozen-tab feel.
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(90);
      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      // `as unknown as BlobPart` — pdf-lib's Uint8Array view type vs the DOM
      // lib's BlobPart generic mismatch (same quirk as the watermark engine).
      const blob = new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add page numbers to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, position, fontSize, color, opacity, rotation, bold, italic, underline, bgEnabled, bgColor, bgPadding, borderEnabled, borderColor, borderWidth, letterSpacing, mosaic, customPos, fontDef, margin, format, startPage, numberStart, pageScope, pnRanges]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-numbered.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setCustomPos(null);
    setIsDraggingStamp(false);
    stampDragMovedRef.current = false;
    // Full clean slate: preview back to page 1, page targeting back to "all
    // pages", range chips cleared, pdf.js worker document freed.
    setPreviewPage(1);
    setPageScope('all');
    setPnRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    setMosaic(false);
    destroyPdfjsDoc();
  }, [destroyPdfjsDoc]);

  const formatList = Object.keys(FORMAT_META) as NumFormat[];
  const fontCount = getFontsByCategory().reduce((n, g) => n + g.fonts.length, 0);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Page Numbers"
            tagline="Add page numbers to any PDF in your browser. Pick the start page and first number, style the number (font, size, color, Bold, Italic, Underline, background), choose All pages or custom ranges, and flip through the live preview before you apply. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing || isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    buttonLabel="Select PDF file"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your numbered PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {numberedCount} of {numPages} page{numPages === 1 ? '' : 's'} numbered · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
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
                  <PdfToolNavRail activeHref="/pdf-page-numbers/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* @font-face declarations for premium fonts (Dancing Script,
                      Great Vibes, Pacifico, etc) — loads TTFs from /fonts/
                      on demand for the live preview only. The same TTFs are
                      fetched + embedded by pdf-lib when the user clicks
                      "Add Page Numbers" to draw the numbers into the actual PDF. */}
                  <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside[class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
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
                    /* ── Mobile-only settings drawer (Add Page Numbers tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so post-upload re-pick works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Page Numbers"
                    icon={<Hash className="h-5 w-5" />}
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
                        {/* Live page-number preview — real PDF page + number overlay */}
                        <div className="flex flex-col items-center justify-center flex-1 py-4">
                          <div
                            ref={attachPreviewBox}
                            onClick={handlePreviewClick}
                            className="mx-auto rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative w-[min(100%,calc(58vh_*_var(--pn-ar,0.75)))] lg:w-[min(100%,calc((100dvh_-_57px_-_6rem)_*_var(--pn-ar,0.75)))]"
                            style={
                              {
                                aspectRatio: previewDims ? `${previewDims.w} / ${previewDims.h}` : '3 / 4',
                                '--pn-ar': previewDims ? (previewDims.w / previewDims.h).toFixed(6) : '0.75',
                              } as React.CSSProperties
                            }
                          >
                            {/* Real PDF page rendered to canvas (background) */}
                            <canvas
                              ref={previewCanvasRef}
                              className="absolute inset-0 m-auto bg-white cursor-crosshair"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {/* Hidden measurer — measures the REAL rendered
                                width of this page's number in the preview font
                                so right/center anchoring and every Mosaic tile
                                hug the true glyphs instead of an estimate. */}
                            <span
                              ref={measSpanRef}
                              aria-hidden="true"
                              style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: effPreviewCss.fontFamily, fontWeight: effPreviewCss.fontWeight, fontStyle: effPreviewCss.fontStyle, fontSize: `${previewFontPx}px`, letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined }}
                            >
                              {previewText}
                            </span>
                            {/* Number overlay — HTML like the Add Watermark
                                preview: the browser lays out the REAL number,
                                size scales pt→px 1:1 with the page (the size
                                slider drives it directly), and each stamp is
                                anchored with the EXACT same zone/tile math the
                                PDF engine uses. The single stamp gets a
                                straight (axis-aligned) selection frame that
                                NEVER rotates with the text — only the number
                                (and its background/border) rotates inside it.
                                The frame is the drag handle: grab it to move,
                                scroll or pinch it to resize. Mosaic tiles stay
                                non-interactive. Pages outside the numbering
                                scope show NO number — exactly what the output
                                will look like. */}
                            {previewDims && previewScale > 0 && textWpx !== null && previewText && (() => {
                              const anchors = computeStampAnchors();
                              // Straight selection frame around the ROTATED
                              // number — rotated-AABB math around the
                              // baseline-left anchor: d = baseline direction,
                              // u = ascender direction, line box = 1.2em with
                              // the baseline at 78% (same ratios as the span
                              // transform).
                              const frameFor = (a: { x: number; y: number }) => {
                                const phi = (-rotation * Math.PI) / 180;
                                const cosP = Math.cos(phi);
                                const sinP = Math.sin(phi);
                                const w = textWpx;
                                const H = previewFontPx * 1.2;
                                const extra = (bgEnabled ? Math.max(0, bgPadding) * previewScale : 0) + (borderEnabled ? Math.max(0.5, borderWidth) * previewScale : 0);
                                const pad = 3 + extra;
                                const halfW = (w * Math.abs(cosP) + H * Math.abs(sinP)) / 2 + pad;
                                const halfH = (w * Math.abs(sinP) + H * Math.abs(cosP)) / 2 + pad;
                                const cx = a.x + (w / 2) * cosP + 0.28 * H * sinP;
                                const cy = a.y + (w / 2) * sinP - 0.28 * H * cosP;
                                return { left: cx - halfW, top: cy - halfH, width: halfW * 2, height: halfH * 2 };
                              };
                              return (
                                <div
                                  className={`absolute inset-0 ${mosaic ? 'pointer-events-none' : ''}`}
                                  {...(mosaic ? { role: 'img', 'aria-label': 'Page numbers live preview' } : {})}
                                >
                                  {anchors.map((a, i) => (
                                    <span key={i} style={stampStyle(a.x, a.y)}>{previewText}</span>
                                  ))}
                                  {!mosaic && anchors[0] && (() => {
                                    const f = frameFor(anchors[0]);
                                    return (
                                      <div
                                        data-stamp-frame
                                        onMouseDown={handleStampDragStart}
                                        onTouchStart={handleStampDragStart}
                                        onClick={(e) => e.stopPropagation()}
                                        role="slider"
                                        aria-label="Drag to move the page number on the page — scroll or pinch to resize"
                                        aria-valuemin={0}
                                        aria-valuemax={Math.round(viewWpt)}
                                        aria-valuenow={Math.round(customPos ? customPos.x : anchors[0].x / (previewScale || 1))}
                                        style={{
                                          position: 'absolute',
                                          left: `${f.left}px`,
                                          top: `${f.top}px`,
                                          width: `${f.width}px`,
                                          height: `${f.height}px`,
                                          border: isDraggingStamp ? '1.5px solid rgba(220,38,38,0.85)' : '1px dashed rgba(220,38,38,0.55)',
                                          boxShadow: isDraggingStamp ? '0 0 0 3px rgba(220,38,38,0.18)' : 'none',
                                          borderRadius: '2px',
                                          cursor: isDraggingStamp ? 'grabbing' : 'grab',
                                          pointerEvents: 'auto',
                                          userSelect: 'none',
                                          touchAction: 'none',
                                          zIndex: 6,
                                        }}
                                      />
                                    );
                                  })()}
                                </div>
                              );
                            })()}
                          </div>
                          {/* Preview page navigation — flip through ANY page of the
                              uploaded PDF (1000-page files included); the number
                              overlay re-anchors to each page instantly. In custom
                              range mode the badge says whether THIS page gets a
                              number. */}
                          <div className="mt-2.5 flex items-center justify-center gap-1.5" role="group" aria-label="Preview page navigation">
                            <button
                              type="button"
                              onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                              disabled={previewPage <= 1}
                              aria-label="Previous page"
                              className="inline-flex h-8 w-8 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <span className="inline-flex h-8 items-center gap-1 border border-border/60 bg-background pl-2 pr-2.5 text-xs font-bold text-foreground tabular-nums">
                              <input
                                id="pn-preview-page"
                                type="number"
                                min={1}
                                max={numPages || 1}
                                value={previewPage}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (!isNaN(n)) setPreviewPage(Math.max(1, Math.min(numPages || 1, n)));
                                }}
                                onBlur={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  setPreviewPage(Math.max(1, Math.min(numPages || 1, isNaN(n) ? previewPage : n)));
                                }}
                                className="h-6 w-12 bg-transparent text-center text-xs font-bold text-foreground outline-none"
                                aria-label="Preview page number"
                              />
                              <span className="text-muted-foreground font-semibold">of {numPages ?? '…'}</span>
                              {pageScope === 'custom' && pnRanges.length > 0 && (
                                <span className={previewPageStamped ? 'text-primary' : 'text-muted-foreground font-medium'}>
                                  · {previewPageStamped ? 'numbered' : 'clean'}
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPreviewPage((p) => Math.min(numPages || 1, p + 1))}
                              disabled={!numPages || previewPage >= numPages}
                              aria-label="Next page"
                              className="inline-flex h-8 w-8 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80 leading-snug">
                            Drag the number to move it · scroll or pinch its frame to resize · click the page to jump it there. Use the arrows to preview any page.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── PAGE NUMBER START + FIRST NUMBER — big steppers, zero
                            confusion: − / value / + around each input. Numbering
                            begins on the start page (pages before stay clean) and
                            the first numbered page shows the first number. ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Page numbers</span>
                          <label htmlFor="pn-start" className="text-[10px] font-bold text-foreground block mb-1">Start page</label>
                          <NumberStepper
                            id="pn-start"
                            value={startPage}
                            min={1}
                            max={Math.max(1, numPages || 1)}
                            onChange={onStartPageChange}
                            ariaLabel="Start at page number"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                            Numbering starts on this page — pages before it stay clean (skip a cover or title page).
                          </p>
                          <label htmlFor="pn-first-number" className="text-[10px] font-bold text-foreground block mb-1 mt-3">First number</label>
                          <NumberStepper
                            id="pn-first-number"
                            value={numberStart}
                            min={1}
                            max={999999}
                            onChange={onNumberStartChange}
                            ariaLabel="Number the first numbered page shows"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                            The first numbered page shows this number and the rest count up from it.
                          </p>
                        </div>

                        {/* ─── APPLY TO PAGES: every page (default) or custom range chips ───
                            Same-to-same flow as the Splitter: pick All pages or Custom
                            range, set From and To, tap Add. Chips are clamped into the
                            document, reversed ranges auto-swap, and the badge under the
                            preview says whether the shown page gets a number. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Apply to pages</span>
                          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Apply page numbers to pages">
                            <button
                              type="button"
                              onClick={() => setPageScope('all')}
                              aria-pressed={pageScope === 'all'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'all' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <Hash className="h-4 w-4" /> All pages
                            </button>
                            <button
                              type="button"
                              onClick={() => setPageScope('custom')}
                              aria-pressed={pageScope === 'custom'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'custom' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <FileText className="h-4 w-4" /> Custom range
                            </button>
                          </div>
                          {pageScope === 'custom' && (
                            <div className="mt-2.5">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeFrom}
                                  onChange={(e) => setRangeFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPnRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range from page"
                                />
                                <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeTo}
                                  onChange={(e) => setRangeTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPnRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range to page"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-9 px-4 shrink-0 text-xs font-bold"
                                  onClick={addPnRange}
                                  disabled={!numPages}
                                >
                                  Add
                                </Button>
                              </div>
                              {pnRanges.length === 0 ? (
                                <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                                  Add a page range — e.g. 1 to 3. Only those pages get numbers.
                                </p>
                              ) : (
                                <div className="mt-2">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-semibold text-muted-foreground tabular-nums" aria-live="polite">
                                      Numbering <strong className="text-foreground">{numberedCount}</strong> of {numPages ?? '?'} pages
                                    </span>
                                    <button
                                      type="button"
                                      onClick={clearPnRanges}
                                      className="text-[10px] font-semibold text-muted-foreground hover:text-red-600 transition-colors"
                                    >
                                      Clear all
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg border border-border/40 bg-muted/20">
                                    {pnRanges.map((r, i) => (
                                      <span
                                        key={`${r.from}-${r.to}-${i}`}
                                        className="inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 border bg-primary/10 border-primary/40 text-primary text-[11px] font-bold tabular-nums"
                                      >
                                        {r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`}
                                        <button
                                          type="button"
                                          onClick={() => removePnRange(i)}
                                          aria-label={`Remove range ${r.from} to ${r.to}`}
                                          className="inline-flex items-center justify-center h-5 w-5 hover:bg-primary/20 transition-colors"
                                        >
                                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                  <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                                    The badge under the preview shows whether the page gets a number.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* ─── PREMIUM FONT PICKER (same-to-same with Add Watermark) ───
                            Categorized grid: Sans / Serif / Signature / Display / Mono.
                            Each font button is rendered in its own typeface so users
                            see exactly what they're picking. Standard fonts
                            (Helvetica/Times/Courier) are pdf-lib built-ins; premium
                            fonts are TTFs bundled on this site and embedded into the
                            PDF on apply. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · {fontCount} choices</span>
                          </div>
                          <div className="max-h-64 overflow-y-auto -mr-1 pr-1 space-y-3">
                            {getFontsByCategory().map((group) => (
                              <div key={group.label}>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1.5 px-0.5">{group.label}</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {group.fonts.map((f) => {
                                    const active = fontId === f.id;
                                    return (
                                      <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => onFontChange(f.id)}
                                        className={`group relative flex flex-col items-start justify-center px-2.5 py-2 text-left border transition-all ${active
                                          ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                          : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                        aria-pressed={active}
                                        title={f.name}
                                      >
                                        <span
                                          className="block text-foreground truncate w-full"
                                          style={{ fontFamily: f.cssFamily, fontSize: '18px', lineHeight: 1.1, fontWeight: 400 }}
                                        >
                                          {f.preview}
                                        </span>
                                        <span className="block text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5 truncate w-full">{f.name}</span>
                                        {active && (
                                          <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ─── STYLE TOOLBAR: Bold / Italic / Underline ───
                            Standard fonts (Helvetica/Times/Courier) get REAL
                            Bold/Italic pdf-lib variants. Premium single-weight
                            fonts get SIMULATED styles: bold via PDF fill+stroke
                            rendering (Tr 2 — same trick Word uses, uniform color
                            at any opacity) and italic via a 12° baseline slant.
                            Underline is always available. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onBoldChange(!bold)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm font-bold border transition-all cursor-pointer ${bold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={bold}
                              aria-label="Bold"
                              title={fontDef.supportsBold ? 'Bold' : `Bold (simulated for ${fontDef.name})`}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onItalicChange(!italic)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all cursor-pointer ${italic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={italic}
                              aria-label="Italic"
                              title={fontDef.supportsItalic ? 'Italic' : `Italic (simulated for ${fontDef.name})`}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnderlineChange(!underline)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm underline border transition-all ${underline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={underline}
                              aria-label="Underline"
                              title="Underline"
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                          </div>
                          {fontDef.source === 'custom' && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-tight">
                              {fontDef.name} ships in a single weight — bold and italic are applied as a simulated style.
                            </p>
                          )}
                        </div>

                        {/* ─── BACKGROUND SECTION (box behind the page number) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Background
                            </span>
                            <button
                              type="button"
                              onClick={() => onBgEnabledChange(!bgEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={bgEnabled}
                              aria-label={bgEnabled ? 'Disable number background' : 'Enable number background'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${bgEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {bgEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick background color"
                                />
                                <input
                                  type="text"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
                                  className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                  maxLength={7}
                                  spellCheck={false}
                                  aria-label="Type hex background color"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">Padding</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={40}
                                  value={bgPadding}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n) && n >= 0 && n <= 40) onBgPaddingChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Background padding in points"
                                />
                              </div>
                              {/* Quick swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#FFFFFF', '#000000', '#FFD600', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#F44336'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBgColorChange(c)}
                                    className="keep-rounded h-6 w-6 border border-border/60 hover:scale-110 transition-transform"
                                    style={{ background: c }}
                                    aria-label={`Background color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── BORDER SECTION (outline around the page number box) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Border
                            </span>
                            <button
                              type="button"
                              onClick={() => onBorderEnabledChange(!borderEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={borderEnabled}
                              aria-label={borderEnabled ? 'Disable number border' : 'Enable number border'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${borderEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {borderEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick border color"
                                />
                                <input
                                  type="text"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
                                  className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                  maxLength={7}
                                  spellCheck={false}
                                  aria-label="Type hex border color"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">Width</span>
                                <Input
                                  type="number"
                                  min={0.5}
                                  max={10}
                                  step={0.5}
                                  value={borderWidth}
                                  onChange={(e) => {
                                    const n = parseFloat(e.target.value);
                                    if (!isNaN(n) && n >= 0.5 && n <= 10) onBorderWidthChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Border width in points"
                                />
                              </div>
                              {/* Quick border color swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#000000', '#525252', '#DC2626', '#16A34A', '#2563EB', '#CA8A04', '#7C3AED', '#FFFFFF'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBorderColorChange(c)}
                                    className={`keep-rounded h-6 w-6 border ${c === '#FFFFFF' ? 'border-border' : 'border-border/60'} hover:scale-110 transition-transform`}
                                    style={{ background: c }}
                                    aria-label={`Border color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── LETTER SPACING (tracking) slider ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Letter spacing</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{letterSpacing > 0 ? '+' : ''}{letterSpacing} pt</span>
                          </div>
                          <input
                            type="range"
                            min={-3}
                            max={15}
                            step={0.5}
                            value={letterSpacing}
                            onChange={(e) => onLetterSpacingChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Letter spacing"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-3pt (tight)</span>
                            <span>15pt (loose)</span>
                          </div>
                        </div>

                        {/* Font size — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            id="pn-size"
                            type="range"
                            min={8}
                            max={144}
                            step={1}
                            value={fontSize}
                            onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Font size"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>8 pt</span>
                            <span>72 pt</span>
                            <span>144 pt</span>
                          </div>
                        </div>

                        {/* Color — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Color</span>
                          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                            {PRESET_COLORS.map((c) => {
                              const active = color.toUpperCase() === c.hex.toUpperCase();
                              return (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => onColorChange(c.hex)}
                                  aria-label={`${c.name} color`}
                                  aria-pressed={active}
                                  className={`flex flex-col items-center gap-1 p-1.5 border-2 transition-all ${active ? 'border-primary bg-primary/5' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                >
                                  <span className="inline-block h-6 w-6 border border-border/40" style={{ backgroundColor: c.hex }} />
                                  <span className="text-[9px] text-muted-foreground leading-tight">{c.name}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="pn-color"
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                              aria-label="Custom color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                              aria-label="Hex color"
                            />
                            <span className="text-[10px] text-muted-foreground">Custom hex</span>
                          </div>
                        </div>

                        {/* Opacity — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{opacity}%</span>
                          </div>
                          <input
                            id="pn-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={opacity}
                            onChange={(e) => onOpacityChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                        </div>

                        {/* ─── Position — 3×3 grid picker + Mosaic + free drag placement.
                            Nine zones make picking instant; dragging the number in the
                            live preview places it anywhere (Custom). Mosaic ignores the
                            zone and repeats the number across the whole page, so the
                            grid dims while it's on. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">Position</span>
                          <div className="flex items-center gap-4 sm:gap-5">
                            <div
                              role="radiogroup"
                              aria-label="Page number position on the page"
                              className={`grid shrink-0 grid-cols-3 border border-border/70 transition-opacity ${mosaic ? 'pointer-events-none opacity-35' : ''}`}
                            >
                              {POSITION_OPTIONS.map((pos) => {
                                const active = !mosaic && !customPos && position === pos;
                                return (
                                  <button
                                    key={pos}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    aria-label={POSITION_META[pos].label}
                                    onClick={() => onPositionChange(pos)}
                                    className={`flex h-11 w-11 items-center justify-center border-[0.5px] border-border/40 transition-colors ${active ? 'bg-primary/10' : 'hover:bg-muted/60'}`}
                                  >
                                    {active && <span className="block h-4 w-4 rounded-full bg-primary" aria-hidden="true" />}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={mosaic}
                                  onClick={() => onMosaicChange(!mosaic)}
                                  className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                                  aria-label={mosaic ? 'Disable mosaic tiling' : 'Enable mosaic tiling'}
                                >
                                  <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${mosaic ? 'translate-x-5' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold text-foreground">Mosaic</span>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                                {mosaic
                                  ? 'Repeats the page number across the whole page — position is ignored.'
                                  : 'Repeat the page number all over the page.'}
                              </p>
                              <p className="mt-1 text-[10px] leading-snug" aria-live="polite">
                                {customPos && !mosaic ? (
                                  <span className="font-semibold text-primary">Custom — drag the number in the preview to fine-tune, or tap a zone to snap back.</span>
                                ) : (
                                  <span className="text-muted-foreground">Or drag the number in the preview to place it anywhere.</span>
                                )}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Rotation — slider + quick presets (fine −180°..+180° control in one
                            compact block; the classic diagonal 45° is still one tap away) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{rotation}°</span>
                          </div>
                          <input
                            id="pn-rotation"
                            type="range"
                            min={-180}
                            max={180}
                            step={5}
                            value={rotation}
                            onChange={(e) => onRotationChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Rotation angle"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-180°</span>
                            <span>0°</span>
                            <span>+180°</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[-90, -45, 0, 45, 90, 135, 180].map((r) => {
                              const active = rotation === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => onRotationChange(r)}
                                  aria-pressed={active}
                                  aria-label={`Set rotation to ${r} degrees`}
                                  className={`inline-flex h-8 items-center border px-3 text-[11px] font-bold tabular-nums transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                >
                                  {r}°
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Number format button rows — bordered section */}
                        {formatList.map((f) => {
                          const meta = FORMAT_META[f];
                          const active = format === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => onFormatChange(f)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">Sample: {meta.sample}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* Margin preset button rows — bordered section */}
                        {(Object.keys(MARGIN_PT) as NumMargin[]).map((m) => {
                          const active = margin === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onMarginChange(m)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide capitalize ${active ? 'text-primary' : 'text-foreground'}`}>{m}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">Distance from page edge: {MARGIN_PT[m]} pt</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                      </div>
                    }
                    actionLabel="Add Page Numbers"
                    onAction={handleAddNumbers}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || pageScopeInvalid || numberedCount === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'The live preview reflects every setting in real time — drag the number to place it, and flip pages under the preview to check each page before you add numbers.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Add Page Numbers — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {pdfFile && !resultBlobUrl && (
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


        {!pdfFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-page-numbers.webp"
          alt="Free online PDF page number tool illustration showing stacked pages with numbered badges"
          ariaLabel="pdf-page-numbers illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Page Numberer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Nine positions, eight formats, full styling — Bold, Italic, Underline, background box, and any color. No signup, no watermark, no limits. 100% browser-based.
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
                Add Page Numbers in 3 Steps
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
                Number Pages for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From school essays to slide decks — number any PDF fast.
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
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding page numbers to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Page Numbers: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding page numbers to a PDF — positions, formats, fonts, sizes, styles, and how to start numbering from any page.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Page Numbers Tool?</h3>
                <p>
                  A <strong>PDF Page Numbers tool</strong> stamps a small number on every page of
                  a PDF file. You pick the position (top or bottom, left, center, or right), the
                  format (plain number, Page 1, 1 of N, or 1/N), the font, the size, and the
                  starting page. The tool loops through every page and draws the right number on
                  top.
                </p>
                <p>
                  Think of it as a printed book page number, but added to a PDF after the fact.
                  Once you click Add Page Numbers, every page shows its number in the position
                  you picked, with the format you picked. Anyone who opens the PDF can see the
                  numbers and use them to navigate or reference the file.
                </p>
                <p>
                  This is different from a digital bookmark or thumbnail — the numbers are drawn
                  directly on the page, just like text. They show up in print, in any PDF reader,
                  and stay in the file forever. Use Page Numbers for reports, contracts, essays,
                  scans, and any document people will reference by page.
                </p>

                <h3>Why Use Our Free PDF Page Numbers Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Nine positions.</strong> Pick any zone in the 3×3 grid — top-left to
                    bottom-right — or drag the number right in the live preview to place it
                    anywhere. Bottom-center is the most common choice and matches the look of
                    printed books.
                  </li>
                  <li>
                    <strong>Eight formats.</strong> Pick plain number (1, 2, 3), Page 1, 1 of N
                    (where N is the number of numbered pages), 1/N, roman numerals
                    (i, ii, iii or I, II, III), or letters (a, b, c or A, B, C). Choose the format
                    that matches the way your readers will cite the file.
                  </li>
                  <li>
                    <strong>Full styling.</strong> 17 fonts, sizes from 8 to 144 points, any
                    color, opacity, rotation, letter spacing, Bold, Italic, Underline, a
                    background box with its own color and padding, and a border. Match the look
                    of any document.
                  </li>
                  <li>
                    <strong>Start from any page.</strong> Skip the cover by starting on page 2 —
                    the first numbered page shows 1. Set the start page to any page and
                    numbering begins there with 1. Custom ranges can number only chosen pages,
                    like 1–3 and 7–9.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library loops through every
                    page and draws the number on top. No upload, no signup, no server. Your file
                    stays on your device.
                  </li>
                </ul>

                <h3>How Adding Page Numbers Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw text on a page, and save the result. When
                  you click Add Page Numbers, the tool follows a simple loop.
                </p>
                <p>
                  For every numbered page in the document, the tool computes the page number
                  from the start page you picked and the current page index — the first numbered
                  page shows 1. It formats the string
                  (for example, "Page 3" or "3 of 10") using the format you chose. It then
                  computes the X and Y coordinates from the position you picked (top or bottom,
                  left, center, or right) and the page size. Finally, it calls
                  <code>page.drawText()</code> to drop the number on the page in the font and
                  size you picked.
                </p>
                <p>
                  After every page is processed, the tool saves the PDFDocument as a fresh file
                  and gives you a download link. The original text, images, and layout of your
                  PDF stay exactly as they were. Only a small text string is added to each page.
                </p>

                <h3>Step-by-Step: Using the PDF Page Numbers Tool</h3>
                <p>Follow these four steps to add page numbers to any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and shows
                    the page count. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Pick position, font, style and format.</strong> Tap a zone in the
                    3×3 position grid, or drag the number right in the live preview to place it
                    anywhere — or turn on Mosaic to repeat it all over the page. Pick one of
                    17 fonts and a size from 8 to 144 points, then style it: color, Bold,
                    Italic, Underline, background box, border, opacity, rotation. Pick a format
                    like plain number, Page 1, 1 of N, or 1/N.
                  </li>
                  <li>
                    <strong>Set start options.</strong> Pick which physical page should start
                    showing a number (use 2 to skip a cover), and what the first number should
                    read. To number only some pages, switch Apply to pages to Custom range and
                    add ranges like 1–3 and 7–9.
                  </li>
                  <li>
                    <strong>Click Add Page Numbers.</strong> The tool loops through every page
                    and draws the right number. The result is built as a fresh PDF. Click
                    Download to save the numbered PDF to your device.
                  </li>
                </ol>

                <h3>Real-World Examples of Numbering a PDF</h3>
                <p>Here are three real jobs where a Page Numbers tool saves time:</p>
                <ul>
                  <li>
                    <strong>Number a school essay.</strong> A student writes a 12-page essay in
                    Google Docs, exports to PDF, and notices the page numbers are missing. They
                    upload the PDF, pick bottom-center, plain number, size 12, start from page 1,
                    and click Add Page Numbers. Every page is now numbered for the teacher to
                    reference.
                  </li>
                  <li>
                    <strong>Number a contract with a cover.</strong> A lawyer has a 20-page
                    contract with a 1-page cover and wants the cover to stay clean. They upload
                    the PDF, pick bottom-right, "Page 1" format, size 10, start on physical page
                    2. The cover stays blank and pages 2 through 20 show
                    Page 1 through Page 19.
                  </li>
                  <li>
                    <strong>Number a slide deck for a Q&amp;A.</strong> A speaker exports 40
                    slides to PDF and wants the audience to be able to call out slide numbers
                    during the talk. They upload the deck, pick bottom-center, 1 of N format,
                    size 10, start from page 1. Every slide is numbered and the audience can
                    say slide 27 when they have a question.
                  </li>
                </ul>

                <h3>Who Uses a PDF Page Numbers Tool? Industries and Roles</h3>
                <p>Lots of people need to add page numbers to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Students and teachers.</strong> Students number essays and reports
                    so teachers can cite page 3 or page 7. Teachers number worksheets and slide
                    decks so students can follow along and reference the right page.
                  </li>
                  <li>
                    <strong>Legal — contracts and briefs.</strong> Lawyers number contracts and
                    court filings so both sides can reference page 4 of 12 during negotiations
                    or arguments. Page numbers are required on most court filings.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants number every
                    page of a proposal so the client can reference specific sections. Page
                    numbers turn a long PDF into a navigable document.
                  </li>
                  <li>
                    <strong>Accounting — statements and invoices.</strong> Accountants number
                    multi-page financial statements so reviewers can cite page 7 of the
                    balance sheet. Numbers make audit and review easier.
                  </li>
                  <li>
                    <strong>Authors and self-publishers.</strong> Authors add page numbers to
                    manuscript drafts so beta readers can leave feedback like fix typo on page
                    47. Numbers make collaboration on long documents possible.
                  </li>
                </ul>

                <h3>PDF Page Numbers Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about page numbering a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the number lands. Nine options in a 3×3 grid: top-left,
                    top-center, top-right, middle-left, middle-center, middle-right, bottom-left,
                    bottom-center, and bottom-right. Bottom-center is
                    the most common choice for printed books.</dd>
                  </div>
                  <div>
                    <dt><strong>Format</strong></dt>
                    <dd>How the page number looks as a string. Plain number shows just "3". Page
                    shows "Page 3". Of-N shows "3 of 10". Slash-N shows "3/10". Pick the format
                    your readers expect.</dd>
                  </div>
                  <div>
                    <dt><strong>Start Page</strong></dt>
                    <dd>The first physical page that should show a number. Set to 2 to skip a
                    cover page. Pages before the start page stay clean with no number on them.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>First Number</strong></dt>
                    <dd>The number shown on the first numbered page. Default 1 keeps normal
                    counting; set it to 5 and the first numbered page reads 5, the next 6, and
                    so on.</dd>
                  </div>
                  <div>
                    <dt><strong>Custom Range</strong></dt>
                    <dd>A From–To pair that limits which pages get numbers. Add several ranges
                    (like 1–3 and 7–9) as chips; only the pages inside the chips get numbers,
                    counted 1, 2, 3… in page order.</dd>
                  </div>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for text size. One point is 1/72 of an inch.
                    Page numbers are typically 10 to 12 points — small enough to be unobtrusive
                    but readable on print and screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Margin</strong></dt>
                    <dd>The distance from the page edge to the page number text. The tool adds
                    a small margin so the number does not get cut off in print. Default is
                    medium; pick small or large for less or more breathing room.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your page numbers will look clean and stay readable:</p>
                <ul>
                  <li>
                    <strong>Pick bottom-center for printed documents.</strong> That is where
                    readers expect page numbers. Top-center is fine for slide decks. Bottom-right
                    works for contracts where the page number should be easy to flip to.
                  </li>
                  <li>
                    <strong>Use 1 of N for reference documents.</strong> Contracts, briefs, and
                    reports benefit from the total page count next to each number. Readers can
                    see at a glance they are on page 4 of 20.
                  </li>
                  <li>
                    <strong>Match the font to the document.</strong> Helvetica for clean modern
                    look. Times for academic and legal. Courier for code listings or technical
                    documents. The number font should match the body font when possible.
                  </li>
                  <li>
                    <strong>Skip the cover with start page 2.</strong> Cover pages look cleaner
                    without a number. Set start page to 2 so the cover is
                    blank and page 2 shows "1" (or "Page 1", or "1 of N").
                  </li>
                  <li>
                    <strong>Test on a 3-page PDF first.</strong> Run the tool on a short PDF,
                    open the result, and confirm the position, format, and font look right. Then
                    run it on the full document. Faster than redoing a 200-page PDF.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most page-numbering problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to skip the cover.</strong> If you leave start page at 1,
                    your cover shows "1" or "Page 1" right on the artwork. Always set start page
                    to 2 (or higher) when you have a cover, title, or contents page.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point number is
                    hard to read on a print-out and invisible on a phone screen. Stick to 10 or
                    12 points for most documents.
                  </li>
                  <li>
                    <strong>Picking a position that overlaps content.</strong> If your PDF has
                    page footers already, the bottom-center position may overlap. Check the
                    preview or open the downloaded PDF and make sure the number does not cover
                    existing text.
                  </li>
                  <li>
                    <strong>Re-numbering an already-numbered PDF.</strong> If your PDF already
                    has page numbers, running this tool adds a second set on top. Strip the old
                    numbers first (or use a different position so they do not overlap).
                  </li>
                </ul>

                <h3>PDF Page Numbers vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> stamps one big centered piece of text on
                  every page. You could type "Page 1" as a watermark, but the size and position
                  are preset for a big centered look. Page Numbers gives you small numbers in
                  the corner — the standard look readers expect.
                </p>
                <p>
                  A <strong>PDF Add Text tool</strong> lets you place any text at any X and Y on
                  one page or every page. You could manually add a number to every page with
                  Add Text, but you would have to compute and type each number yourself. Page
                  Numbers automates the loop — you set the format once, the tool fills in the
                  right number on every page.
                </p>
                <p>
                  Use <strong>Page Numbers</strong> when you want small numbered labels in the
                  corner of every page. Use Watermark when you want a big stamp across every
                  page. Use Add Text when you want to place a specific string at a specific spot
                  on one page. Most users keep all three tools around and pick the right one for
                  the job.
                </p>

                <h3>Ready to Number Your PDF?</h3>
                <p>
                  You now know what a PDF Page Numbers tool is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, pick a position, format, font, and size, set the start
                  page if you need one, and click Add Page Numbers. In a few seconds you will
                  have a numbered PDF ready to share or print. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Page Numbers tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-page-numbers/" />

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
              Ready to Add Page Numbers?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Nine positions, eight formats, full styling. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Hash className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
