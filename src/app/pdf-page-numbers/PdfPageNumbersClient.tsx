'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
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
} from '@/components/shared/sprite-icons';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("6 Positions", "100% Browser-Based", "No Sign-up Needed",
// "4 Formats") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Numbering', desc: 'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: '9 Positions + Drag + Mosaic', desc: 'Tap a zone in the 3×3 grid, drag the number anywhere in the live preview, or turn on Mosaic to repeat it all over the page. A margin preset keeps it clear of the edge.', color: 'from-amber-600 to-amber-500' },
  { icon: Type, title: 'Pick Font, Size & Format', desc: '17 fonts with size 8–144 pt. Eight formats: plain number, "Page 1", "1 of N", "1/N", roman numerals (i, ii, iii), and letters (a, b, c). Number every page, skip the cover, or number only chosen pages.', color: 'from-teal-600 to-teal-500' },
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
  { icon: Settings2, title: '2. Pick Number, Font, Size, Position', desc: 'Type the page to start numbering from, pick from 17 fonts, set the size 8–144 pt, then choose a position from the 3×3 grid, drag the number anywhere in the preview, or turn on Mosaic to repeat it all over the page.' },
  { icon: FileDown, title: '3. Add Numbers and Download', desc: 'Click "Add Page Numbers". The tool draws the number on every page in seconds. Then click Download to save the numbered PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page numberer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page numberer work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and draws a small text string (the page number) at the position you pick. The font, size, and format are applied on every page. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What positions can I pick for page numbers?', a: 'Yes — nine zones: tap a cell in the 3×3 position grid (Top Left to Bottom Right), or drag the number right in the live preview to place it anywhere, clicking the page to jump it there. Want all-over coverage? Turn on Mosaic and the page number repeats across the whole page in a grid. Bottom-center is the most common choice; the margin setting keeps the number away from the page edge so it never gets cut off in print.' },
  { q: 'What number formats can I use?', a: 'Eight formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the number of numbered pages), "1/N", lowercase roman numerals (i, ii, iii), uppercase roman numerals (I, II, III), lowercase letters (a, b, c), and uppercase letters (A, B, C). All formats use the page number that matches the page position in the numbered run.' },
  { q: 'Can I number only some pages?', a: 'Yes. Type the pages to number in the "Pages to number" field, like "3-8, 10". Only those pages get numbers, counted 1, 2, 3… (or i, ii, iii… for roman formats) in page order. Leave the field empty to number every page from the start page. This is handy for numbering an appendix or a section that starts mid-document.' },
  { q: 'Can I pick the font size?', a: 'Yes. The font size slider runs from 8 to 144 points. The default is 12 points. A bigger size is good for big pages or posters. A smaller size is good for dense documents with little white space at the edges.' },
  { q: 'Which fonts can I use for the page numbers?', a: '17 fonts in five groups — Sans (Helvetica, Roboto, Inter, Poppins, Montserrat), Serif (Times, Playfair Display, Merriweather), Signature (Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy), Display (Lobster, Bebas Neue, Anton, Oswald) and Mono (Courier). Every button is drawn in its own typeface so you see exactly what you get. Premium fonts are embedded into the PDF right in your browser.' },
  { q: 'Can I skip the first page (cover or title)?', a: 'Yes. Set the start page to 2 (or any number) to begin numbering from that page. Page 1 (the cover) stays clean with no number. Numbering always starts from 1, so the second physical page shows "1".' },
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

// Parse "1, 3, 5-7" → sorted ascending unique 1-based page list. Pages outside
// [1, total] are skipped. Empty/garbage input → empty array.
function parsePageListAsc(input: string, total: number): number[] {
  const seen = new Set<number>();
  if (!input.trim()) return [];
  const parts = input.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const dash = trimmed.indexOf('-');
    if (dash >= 0) {
      const a = parseInt(trimmed.slice(0, dash).trim(), 10);
      const b = parseInt(trimmed.slice(dash + 1).trim(), 10);
      if (!isNaN(a) && !isNaN(b)) {
        const lo = Math.max(1, Math.min(a, b));
        const hi = Math.min(total, Math.max(a, b));
        for (let i = lo; i <= hi; i++) seen.add(i);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= total) seen.add(n);
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

// Page-edge margin (in points) for each NumMargin preset.
const MARGIN_PT: Record<NumMargin, number> = {
  none: 2,
  small: 8,
  medium: 28,
  large: 56,
};

const NUMBER_PADDING = 4; // points inside the position cell

// ─── Nine-zone anchor in VIEW space (x from left, baseline y up from bottom).
// Same zone math as the Add Watermark engine, driven by this tool's margin
// presets (edge = margin preset + inner padding). rotation-free here.
function zoneAnchor(pos: Position, textW: number, textH: number, viewW: number, viewH: number, edge: number): { x: number; y: number } {
  const meta = POSITION_META[pos];
  let x: number;
  if (meta.align === 'left') x = edge;
  else if (meta.align === 'center') x = (viewW - textW) / 2;
  else x = viewW - edge - textW;
  let y: number;
  if (meta.vertical === 'top') y = viewH - edge - textH;
  else if (meta.vertical === 'middle') y = (viewH - textH) / 2;
  else y = edge;
  return { x, y };
}

// ─── Mosaic tile grid in VIEW space — same-to-same tile math as the Add
// Watermark engine: centered, overlap-free grid with the 200-tile safety
// valve that stretches spacing on tiny stamps. Shared by the live preview
// and the PDF engine so both render the identical layout.
function mosaicTilesPt(textW: number, textH: number, viewW: number, viewH: number): Array<{ x: number; y: number }> {
  const gapX = Math.max(textH * 0.6, textW * 0.55);
  const gapY = Math.max(textH * 0.8, textH * 0.55);
  let stepX = Math.max(textW + gapX, 12);
  let stepY = Math.max(textH + gapY, 12);
  const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
  let nX = tileCount(viewW, stepX, textW);
  let nY = tileCount(viewH, stepY, textH);
  const MAX_TILES = 200;
  if (nX * nY > MAX_TILES) {
    const scale = Math.sqrt((nX * nY) / MAX_TILES);
    stepX *= scale;
    stepY *= scale;
    nX = tileCount(viewW, stepX, textW);
    nY = tileCount(viewH, stepY, textH);
  }
  const gridW = (nX - 1) * stepX + textW;
  const gridH = (nY - 1) * stepY + textH;
  const startX = (viewW - gridW) / 2;
  const startY = (viewH - gridH) / 2;
  const tiles: Array<{ x: number; y: number }> = [];
  for (let ix = 0; ix < nX; ix += 1) {
    for (let iy = 0; iy < nY; iy += 1) tiles.push({ x: startX + ix * stepX, y: startY + iy * stepY });
  }
  return tiles;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageNumbersClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number>(0);
  const [position, setPosition] = useState<Position>('bottom-center');
  const [fontSize, setFontSize] = useState<number>(12);
  // Font system — same-to-same with the Add Watermark tool: one shared PDF_FONTS
  // list (standard pdf-lib fonts + premium TTFs embedded on apply).
  const [fontId, setFontId] = useState<string>('helvetica');
  // Mosaic — repeat the page number across the whole page (position ignored)
  const [mosaic, setMosaic] = useState<boolean>(false);
  // Free placement anchor in VIEW-space points (drag/click in the preview)
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null);
  const [margin, setMargin] = useState<NumMargin>('medium');
  const [format, setFormat] = useState<NumFormat>('plain');
  const [startPage, setStartPage] = useState<number>(1);
  // First number shown on the first numbered page (PDFCraft start_number):
  // 1 counts from 1; 5 makes the first numbered page read "5". Default 1
  // keeps the existing behavior.
  const [numberStart, setNumberStart] = useState<number>(1);
  // Optional: number ONLY these pages ("3-8, 10"). Empty = every page from
  // the start page above. Selected pages are numbered 1, 2, 3… in order.
  const [numberPages, setNumberPages] = useState<string>('');
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  // Card rotate buttons — bake into the output (same-to-same with Merge PDF).
  // Real page-1 VIEW dimensions in points (pdf.js viewport already includes
  // /Rotate) — drives the preview box aspect ratio for the watermark-grade
  // sizing (same-to-same display size as the Add Watermark preview box).
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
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
  const resultUrlRef = useRef<string | null>(null);
  const [previewBoxW, setPreviewBoxW] = useState<number>(0);
  const [textWpx, setTextWpx] = useState<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const previewRoRef = useRef<ResizeObserver | null>(null);
  const measSpanRef = useRef<HTMLSpanElement | null>(null);
  const stampDragMovedRef = useRef<boolean>(false);
  // Cache for fetched custom-font TTF ArrayBuffers — keyed by font id (same
  // pattern as Add Watermark: PDFFont objects are per-document, bytes reuse).
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  // Callback ref: the preview box mounts only after a file is uploaded, so
  // the ResizeObserver must attach on mount (same pattern as Add Watermark).
  const attachPreviewBox = useCallback((el: HTMLDivElement | null) => {
    previewBoxRef.current = el;
    previewRoRef.current?.disconnect();
    previewRoRef.current = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        setPreviewBoxW((prev) => (Math.abs(prev - w) < 0.5 ? prev : Math.round(w * 10) / 10));
      });
      ro.observe(el);
      previewRoRef.current = ro;
    }
  }, []);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
  const fontDef: FontDef = getFontById(fontId);

  // ─── Preview font + scale (shared by the measurer span, the number overlay,
  // and the anchor math) — same-to-same with Add Watermark ───
  const viewWpt = previewDims?.w ?? 595;
  const viewHpt = previewDims?.h ?? 842;
  const previewScale = previewBoxW > 0 && viewWpt > 0 ? previewBoxW / viewWpt : 0;
  const previewFontPx = previewScale > 0 ? fontSize * previewScale : 0;
  const previewCss = getPreviewFontCss(fontDef, false, false);
  // Page-1 number text shown in the live preview (mirrors the engine format)
  const startPosForPreview = Math.max(1, Math.min(startPage, Math.max(1, pageCount)));
  const customPreviewList = numberPages.trim() ? parsePageListAsc(numberPages, Math.max(1, pageCount)) : null;
  const totalDisplayPreview = pageCount > 0
    ? (customPreviewList ? customPreviewList.length : pageCount - (startPosForPreview - 1))
    : 10;
  const previewText = formatLabel(numberStart, format, totalDisplayPreview);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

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
    // Numbering works on ONE PDF at a time: adding a second file would make the
    // page-count badge read the new file while files[0] is the one numbered,
    // and extra files would silently never be numbered. Guard it honestly.
    if (files.length > 0) {
      setError('Page numbering works on one PDF at a time. Click “Start over” to load a different file.');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setPageCount(0);
    setProgress(0);
    setRotations({});
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Read page count of the first file async (best-effort)
    const first = pdfs[0];
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await first.arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, [files.length]);

  // ─── Render first page of EACH uploaded PDF to its own canvas ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      setPreviewDims(null);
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
          // The single-file preview renders at Crop-PDF grade (longest side
          // ≤1600, scale ≤2.5) for the full-size preview box; bulk thumbnails
          // stay light (360px) so large lists don't balloon memory.
          const isBigPreview = i === 0 && files.length === 1;
          try {
            const buf = await f.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const viewportBase = page.getViewport({ scale: 1 });
            // Big single preview: publish the real page dims so the preview
            // box can take the true page aspect (watermark-grade sizing).
            if (isBigPreview) setPreviewDims({ w: viewportBase.width, h: viewportBase.height });
            const long = Math.max(viewportBase.width, viewportBase.height);
            const scale = Math.min(2.5, (isBigPreview ? 1600 : 360) / long);
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            // Big single preview: display size is governed by the aspect-ratio
            // preview box (watermark-grade width formula); the canvas centers
            // inside it. Bulk thumbs keep the inline maxHeight cap for their
            // square containers.
            if (!isBigPreview) canvas.style.maxHeight = '100%';
            if (isBigPreview) {
              // Fit factor for the 90°/270° CSS preview rotation: scaling the
              // rotated drawing by min(w/h, h/w) keeps it inside the layout
              // box at any page aspect (the unrotated view stays full size).
              canvas.style.setProperty('--pn-fit', Math.min(viewport.width / viewport.height, viewport.height / viewport.width).toFixed(6));
            }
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

  // Measure the REAL rendered width of the preview number in the preview font
  // (two-pass, settled before paint) — same-to-same with Add Watermark: zone
  // anchoring and every Mosaic tile hug the true glyphs instead of an estimate.
  useLayoutEffect(() => {
    const el = measSpanRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width; // fractional — offsetWidth rounds
    setTextWpx((prev) => (prev !== null && Math.abs(prev - w) < 0.5 ? prev : w));
  }, [previewText, fontId, previewFontPx, previewDims]);

  // ─── Drag / click placement in the live preview (same-to-same with Add Watermark):
  // convert a mouse/touch client coordinate → PDF view-space points using the
  // preview box's on-screen rect (it carries the real page aspect). ───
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
  // placement); dragging the number chip fine-tunes. Ignored while Mosaic
  // repeats the number (position is meaningless there) and for clicks that
  // end a drag.
  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mosaic || stampDragMovedRef.current) return;
    const pt = previewBoxToView(e.clientX, e.clientY);
    if (!pt) return;
    setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
  }, [mosaic, previewBoxToView]);

  // Drag the number chip: pointer/touch down on it → document-level move
  // updates the anchor in real time, release ends (same gesture model as the
  // Add Watermark stamp frame).
  const handleStampDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic) return;
    e.preventDefault();
    e.stopPropagation();
    stampDragMovedRef.current = false;
    const onMove = (ev: MouseEvent | TouchEvent) => {
      stampDragMovedRef.current = true;
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : ev.clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : ev.clientY;
      const pt = previewBoxToView(mx, my);
      if (!pt) return;
      setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      // Reset the moved-flag AFTER the click event that trails this mouseup
      // has been seen (the click handler uses it to ignore drag-ending clicks).
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
  }, [mosaic, previewBoxToView]);

  // ─── File input + drag/drop + paste handlers (bulk — accept multiple) ───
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

  // Paste from clipboard (window-level listener)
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

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Add page numbers (100% browser-based via pdf-lib) ───
  const handleAddNumbers = useCallback(async () => {
    if (!originalFile) return;
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
      // @pdf-lib/fontkit is required to embed the premium TTF fonts (same-to-same
      // with the Add Watermark engine — still 100% browser-based).
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      // Card rotate buttons bake into the output — same-to-same with Merge PDF.
      // Applied BEFORE the numbering loop so the rotation-aware placement
      // compensation below reads the new rotation and keeps numbers upright.
      const cardRotation = ((rotations[0] ?? 0) % 360 + 360) % 360;
      if (cardRotation !== 0) {
        for (const pg of pdfDoc.getPages()) {
          pg.setRotation(degrees((pg.getRotation().angle + cardRotation) % 360));
        }
      }
      pdfDoc.registerFontkit(fontkit);
      const total = pdfDoc.getPageCount();
      setProgress(55);

      // Font embed — standard fonts via pdf-lib built-ins, premium TTFs embedded
      // from the bundled /fonts files (bytes cached across applies), with a
      // Helvetica fallback so the action can never hard-fail on a font problem.
      const standardEnum = getStandardFontEnum(fontDef, false, false);
      let fontObj;
      try {
        if (standardEnum) {
          fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
        } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
          let ttfBytes = fontBytesCacheRef.current.get(fontDef.id);
          if (!ttfBytes) {
            const resp = await fetch(`/fonts/${fontDef.ttfFile}`);
            if (!resp.ok) throw new Error(`Font file ${fontDef.ttfFile} not available`);
            ttfBytes = await resp.arrayBuffer();
            fontBytesCacheRef.current.set(fontDef.id, ttfBytes);
          }
          fontObj = await pdfDoc.embedFont(ttfBytes, { subset: true });
        } else {
          fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
        }
      } catch {
        fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }
      const textColor = rgb(0.1, 0.1, 0.1);
      setProgress(65);

      const startPos = Math.max(1, Math.min(startPage, total));
      const numberForDisplay = (pageIdx0: number) => pageIdx0 - (startPos - 1) + 1;
      // Optional page scope: number ONLY the pages listed (1, 2, 3… in order).
      const customList = numberPages.trim() ? parsePageListAsc(numberPages, total) : null;
      const totalDisplay = customList ? customList.length : total - (startPos - 1);
      const edgeMargin = MARGIN_PT[margin];

      // ─── Page-rotation compensation (/Rotate 90/180/270) — same-to-same with
      // the Add Watermark engine: anchors are computed in VIEW space (the
      // orientation the preview shows and the grid targets) and mapped into
      // the page's unrotated PDF space; the page rotation is added to the text
      // rotation so glyphs render upright. Identity for unrotated pages.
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
      for (let i = 0; i < pages.length; i += 1) {
        const customIdx = customList ? customList.indexOf(i + 1) : -1;
        if (customList ? customIdx === -1 : i < startPos - 1) continue;
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — swapped for quarter-turned pages
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;
        const display = (customList ? customIdx + 1 : numberForDisplay(i)) + numberStart - 1;
        const text = formatLabel(display, format, totalDisplay);
        let textWidth = fontSize; // fallback if the embedded font cannot measure
        try {
          textWidth = fontObj.widthOfTextAtSize(text, fontSize);
        } catch {
          // keep fallback
        }
        // Draws this page's number with its baseline-left anchor at a VIEW-space
        // (vx, vy) — shared by the zone, custom, and Mosaic paths so all three
        // render identically (same-to-same with the Add Watermark drawStampAt).
        const drawNumberAt = (vx: number, vy: number) => {
          const anchorP = viewToPage(vx, vy, rot, W, H);
          try {
            page.drawText(text, {
              x: anchorP.x,
              y: anchorP.y,
              size: fontSize,
              font: fontObj,
              color: textColor,
              ...(rot ? { rotate: degrees(rot) } : {}),
            });
          } catch {
            // Skip this tile if drawText fails (rare; broken/empty pages)
          }
        };
        if (mosaic) {
          // Mosaic: repeat this page's number across the whole page — the same
          // tile grid the preview shows (mosaicTilesPt) and the Add Watermark
          // engine uses.
          for (const tile of mosaicTilesPt(textWidth, fontSize, viewW, viewH)) {
            drawNumberAt(tile.x, tile.y);
          }
        } else {
          let vx: number;
          let vy: number;
          if (customPos) {
            // Free placement from drag/click in the preview — the stored
            // view-space anchor used as-is, clamped per page (pages of a
            // different size stay covered too).
            vx = Math.max(0, Math.min(viewW, customPos.x));
            vy = Math.max(0, Math.min(viewH, customPos.y));
          } else {
            const anchor = zoneAnchor(position, textWidth, fontSize, viewW, viewH, edgeMargin + NUMBER_PADDING);
            vx = anchor.x;
            vy = anchor.y;
          }
          drawNumberAt(vx, vy);
        }
        if (i % 5 === 0) {
          setProgress(65 + Math.round(((i + 1) / pages.length) * 25));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(92);

      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      setProgress(98);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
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
  }, [originalFile, position, fontSize, fontDef, margin, format, startPage, numberPages, numberStart, mosaic, customPos, rotations]);

  // ─── Download numbered PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBytes || !originalFile) return;
    const outBuf = resultBytes.slice().buffer;
    const blob = new Blob([outBuf], { type: 'application/pdf' });
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'document';
    a.href = url;
    a.download = `${baseName}-numbered.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setFiles([]);
    setPageCount(0);
    setResultBytes(null);
    setResultSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
    setRotations({});
    setCustomPos(null);
    setMosaic(false);
    setFontId('helvetica');
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const formatList = Object.keys(FORMAT_META) as NumFormat[];
  const fontCount = getFontsByCategory().reduce((n, g) => n + g.fonts.length, 0);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Page Numbers"
            tagline="Add page numbers to any PDF in your browser. Pick where the number goes, the font size, and the format (1, Page 1, 1 of N, 1/N). 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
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
                            {formatBytes(originalSize)} → {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">With Numbers</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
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
                  <PdfToolNavRail activeHref="/pdf-page-numbers/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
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
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex flex-col items-center justify-center flex-1 py-4">
                            {/* Preview box — SAME-TO-SAME sizing as Add Watermark:
                                width = min(pane, height-budget × real page aspect)
                                so the page shows at the identical display size for
                                equal viewports; the rendered canvas centers inside
                                via absolute inset-0. */}
                            <div
                              ref={attachPreviewBox}
                              onClick={handlePreviewClick}
                              className="group/card relative mx-auto rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-[min(100%,calc(58vh_*_var(--pn-ar,0.75)))] lg:w-[min(100%,calc((100dvh_-_57px_-_6rem)_*_var(--pn-ar,0.75)))] border border-indigo-100 dark:border-slate-700"
                              style={{
                                aspectRatio: previewDims ? `${previewDims.w} / ${previewDims.h}` : '3 / 4',
                                '--pn-ar': previewDims ? (previewDims.w / previewDims.h).toFixed(6) : '0.75',
                              } as React.CSSProperties}
                            >
                              <canvas
                                ref={previewCanvasRef}
                                data-file-idx={0}
                                className="absolute inset-0 m-auto bg-white"
                                style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[0] ?? 0)}deg)${((rotations[0] ?? 0) % 180) !== 0 ? ' scale(var(--pn-fit, 0.75))' : ''}`, transition: 'transform 0.3s ease' }}
                              />
                              {/* Hidden measurer — measures the REAL rendered width
                                  of the page-1 number in the preview font so zone
                                  anchoring and every Mosaic tile hug the true glyphs
                                  (same-to-same with Add Watermark). */}
                              <span
                                ref={measSpanRef}
                                aria-hidden="true"
                                style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: previewCss.fontFamily, fontWeight: previewCss.fontWeight, fontStyle: previewCss.fontStyle, fontSize: `${previewFontPx}px` }}
                              >
                                {previewText}
                              </span>
                              {/* Number overlay — HTML chips like the Add Watermark
                                  preview: the browser lays out the REAL text, size
                                  scales pt→px 1:1 with the page, and every anchor
                                  uses the EXACT same zone/tile math the PDF engine
                                  uses. Drag the single chip (or click the page) to
                                  place the number anywhere; Mosaic tiles stay
                                  non-interactive. The overlay carries the same CSS
                                  rotation as the canvas so it stays aligned while
                                  the preview is rotated. */}
                              {previewDims && previewScale > 0 && textWpx !== null && previewFontPx > 0 && (() => {
                                const dispH = viewHpt * previewScale;
                                const textWpt = previewScale > 0 ? textWpx / previewScale : 0;
                                const anchors = mosaic
                                  ? mosaicTilesPt(textWpt, fontSize, viewWpt, viewHpt)
                                  : [customPos ?? zoneAnchor(position, textWpt, fontSize, viewWpt, viewHpt, MARGIN_PT[margin] + NUMBER_PADDING)];
                                const overlayRot = ((rotations[0] ?? 0) % 360) !== 0
                                  ? { transform: `rotate(${(rotations[0] ?? 0)}deg)${((rotations[0] ?? 0) % 180) !== 0 ? ' scale(var(--pn-fit, 0.75))' : ''}`, transition: 'transform 0.3s ease' }
                                  : undefined;
                                return (
                                  <div
                                    className={mosaic ? 'absolute inset-0 pointer-events-none' : 'absolute inset-0'}
                                    style={overlayRot}
                                    {...(mosaic ? { role: 'img', 'aria-label': 'Page numbers live preview' } : {})}
                                  >
                                    {anchors.map((a, i) => (
                                      <span
                                        key={i}
                                        {...(mosaic ? {} : { onMouseDown: handleStampDragStart, onTouchStart: handleStampDragStart })}
                                        style={{
                                          position: 'absolute',
                                          left: `${a.x * previewScale}px`,
                                          top: `${dispH - a.y * previewScale}px`,
                                          transform: 'translateY(-100%)',
                                          fontFamily: previewCss.fontFamily,
                                          fontWeight: previewCss.fontWeight,
                                          fontStyle: previewCss.fontStyle,
                                          fontSize: `${previewFontPx}px`,
                                          lineHeight: 1.2,
                                          color: 'rgba(23,23,23,0.92)',
                                          whiteSpace: 'pre',
                                          textShadow: '0 0 3px rgba(255,255,255,0.9)',
                                          ...(mosaic ? {} : { cursor: 'move' }),
                                        }}
                                      >
                                        {previewText}
                                      </span>
                                    ))}
                                  </div>
                                );
                              })()}
                              {pageCount > 0 ? (
                                <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                  {pageCount}
                                </span>
                              ) : null}
                              {/* File info chip — top-center overlay keeps the
                                  page edges (where numbers render) untouched. */}
                              <span className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 inline-flex items-center max-w-[45%] h-6 px-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-sm">
                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                                  {originalFile.name} · {formatBytes(originalSize)}{pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </span>
                              </span>
                              {/* Top-right control cluster: Rotate (always
                                  visible) + Remove (hover) — overlays only, so
                                  the preview box stays the sole flex content
                                  and keeps the full watermark-grade size. */}
                              <div className="absolute top-2 right-2 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setRotations((prev) => ({ ...prev, [0]: ((prev[0] ?? 0) + 90) % 360 }))}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary transition-colors"
                                  aria-label="Rotate preview"
                                  title="Rotate preview"
                                >
                                  <RotateCw className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-none bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${originalFile.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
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
                        <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />

                        {/* ─── PAGE NUMBER START — input number first (watermark-style
                            input section): numbering begins on this page, pages
                            before it stay clean. ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pn-start" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Page number</label>
                          <Input
                            id="pn-start"
                            type="number"
                            min={1}
                            max={Math.max(1, pageCount)}
                            value={startPage}
                            onChange={(e) => setStartPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            placeholder="1"
                            autoComplete="off"
                            className="text-base h-12"
                            aria-label="Start at page number"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                            Numbering starts on this page — pages before it stay clean (skip a cover or title page). Ignored when "Pages to number" below is set.
                          </p>
                          {/* First number (PDFCraft start_number): the number the
                              first numbered page shows. Default 1 = unchanged. */}
                          <div className="mt-3">
                            <label htmlFor="pn-first-number" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">First number</label>
                            <Input
                              id="pn-first-number"
                              type="number"
                              min={1}
                              max={999999}
                              value={numberStart}
                              onChange={(e) => setNumberStart(Math.max(1, parseInt(e.target.value, 10) || 1))}
                              placeholder="1"
                              autoComplete="off"
                              className="text-sm h-10 tabular-nums"
                              aria-label="Number the first numbered page shows"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                              The first numbered page shows this number and the rest count up from it (PDFCraft-style start number).
                            </p>
                          </div>
                        </div>

                        {/* ─── PAGES TO NUMBER (optional) — number only chosen pages ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pn-pages" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Pages to number (optional)</label>
                          <Input
                            id="pn-pages"
                            type="text"
                            value={numberPages}
                            onChange={(e) => setNumberPages(e.target.value)}
                            placeholder={pageCount > 0 ? `e.g. 1-3, 5-${Math.min(8, Math.max(5, pageCount))} — empty = all pages` : 'e.g. 3-8, 10 — empty = all pages'}
                            autoComplete="off"
                            spellCheck={false}
                            className="text-sm h-10 tabular-nums"
                            aria-label="Pages to number"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                            Type pages like 3-8, 10 to number only those pages — they are counted 1, 2, 3… (or i, ii, iii… for roman formats) in page order. Leave empty to number every page from the start page above.
                          </p>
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
                                        onClick={() => setFontId(f.id)}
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

                        {/* Font size — raw slider bordered section (same-to-same with Add Watermark) */}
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

                        {/* ─── Position — 3×3 grid picker + Mosaic + free drag placement
                            (same-to-same with Add Watermark). Nine zones make picking
                            instant; dragging the number in the live preview places it
                            anywhere (Custom). Mosaic ignores the zone and repeats the
                            number across the whole page, so the grid dims while it's on. */}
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
                                    onClick={() => { setPosition(pos); setCustomPos(null); }}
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
                                  onClick={() => setMosaic(!mosaic)}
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

                        {/* Number format button rows — bordered section */}
                        {formatList.map((f) => {
                          const meta = FORMAT_META[f];
                          const active = format === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setFormat(f)}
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
                              onClick={() => setMargin(m)}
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
                    progress={isProcessing ? progress : null}
                    actionHint="The live preview on the left reflects your number, font, size, position, and margin — drag the number there to place it anywhere (or use Mosaic tiling). Numbers are drawn on every page right in your browser — nothing is uploaded."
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
                Six positions, four formats, any font size. No signup, no watermark, no limits. 100% browser-based.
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
                  Everything you need to know about adding page numbers to a PDF — positions, formats, fonts, sizes, and how to start numbering from any page.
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
                    <strong>Six positions.</strong> Pick top-left, top-center, top-right,
                    bottom-left, bottom-center, or bottom-right. Bottom-center is the most common
                    choice and matches the look of printed books.
                  </li>
                  <li>
                    <strong>Eight formats.</strong> Pick plain number (1, 2, 3), Page 1, 1 of N
                    (where N is the number of numbered pages), 1/N, roman numerals
                    (i, ii, iii or I, II, III), or letters (a, b, c or A, B, C). Choose the format
                    that matches the way your readers will cite the file.
                  </li>
                  <li>
                    <strong>Three fonts, six sizes.</strong> Pick Helvetica for clean sans-serif,
                    Times for classic serif, or Courier for typewriter look. Pick a size from 8
                    to 24 points. Match the look of any document.
                  </li>
                  <li>
                    <strong>Start from any page.</strong> Skip the cover by starting on page 2 —
                    the first numbered page shows 1. Set the start page to any page and
                    numbering begins there with 1.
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
                  For every page in the document, the tool computes the page number from the
                  start page you picked and the current page index — the first numbered page
                  shows 1. It formats the string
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
                    <strong>Pick position, font and format.</strong> Tap a zone in the 3×3
                    position grid, or drag the number right in the live preview to place it
                    anywhere — or turn on Mosaic to repeat it all over the page. Pick one of
                    17 fonts and a size from 8 to 144 points. Pick a format like plain number,
                    Page 1, 1 of N, or 1/N.
                  </li>
                  <li>
                    <strong>Set start options.</strong> Pick which physical page should start
                    showing a number (use 2 to skip a cover). Numbering always starts from 1 on
                    the first numbered page.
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
                    <dd>Where on the page the number lands. Six options: top-left, top-center,
                    top-right, bottom-left, bottom-center, and bottom-right. Bottom-center is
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
                    <dd>The number shown on the first numbered page. The tool always numbers from
                    1 — set the Start Page to choose where numbering begins.</dd>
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
                    small; pick medium or large for more breathing room.</dd>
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
              Free, no signup, no watermark. Six positions, four formats, any font size. 100% browser-based.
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
