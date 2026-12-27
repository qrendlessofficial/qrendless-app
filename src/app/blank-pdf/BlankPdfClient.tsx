'use client';

import { useState, useCallback, useRef, useEffect, useMemo, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import type { PDFPage, RGB } from 'pdf-lib';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import {
  Download,
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  Layers,
  FileText,
  Hash,
  CheckCircle2,
  RotateCw,
  Printer,
  Stamp,
} from '@/components/shared/sprite-icons';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type PageSizeKey = 'a4' | 'letter' | 'legal' | 'a5' | 'a3' | 'custom';

const PAGE_SIZES: Record<PageSizeKey, { label: string; w: number; h: number; dims: string }> = {
  a4: { label: 'A4', w: 595.28, h: 841.89, dims: '210 × 297 mm' },
  letter: { label: 'Letter', w: 612, h: 792, dims: '8.5 × 11 in' },
  legal: { label: 'Legal', w: 612, h: 1008, dims: '8.5 × 14 in' },
  a5: { label: 'A5', w: 419.53, h: 595.28, dims: '148 × 210 mm' },
  a3: { label: 'A3', w: 841.89, h: 1190.55, dims: '297 × 420 mm' },
  // PDFCraft's blank() accepts any page size from 3 to 14400 points.
  custom: { label: 'Custom', w: 595.28, h: 841.89, dims: 'your own width and height' },
};

type PatternKey = 'blank' | 'ruled' | 'grid' | 'dotted';

type CustomUnitKey = 'pt' | 'mm' | 'in';

type RgbTuple = { r: number; g: number; b: number };

const PAPER_PATTERNS: { value: PatternKey; label: string }[] = [
  { value: 'blank', label: 'Blank' },
  { value: 'ruled', label: 'Ruled' },
  { value: 'grid', label: 'Grid' },
  { value: 'dotted', label: 'Dotted' },
];

const PAPER_COLORS: { name: string; hex: string }[] = [
  { name: 'White', hex: '#ffffff' },
  { name: 'Warm Cream', hex: '#fdf8ee' },
  { name: 'Soft Yellow', hex: '#fef9c3' },
  { name: 'Cool Gray', hex: '#f3f4f6' },
];

// mm→pt = ×72/25.4, in→pt = ×72.
const UNIT_TO_PT: Record<CustomUnitKey, number> = { pt: 1, mm: 72 / 25.4, in: 72 };

// Pattern geometry in PDF points — the live CSS preview uses the same
// spacing scaled into the preview box, so preview matches the output.
const PATTERN_SPACING = 24;
const PATTERN_MARGIN = 36;
const PATTERN_STROKE = 0.5;
const PATTERN_DOT_RADIUS = 0.75;
// High-contrast pattern strokes on any paper tint (fix 2): slate-400 lines
// stay visible on light/custom tints, slate-300 on dark paper.
const PATTERN_LINE_LIGHT = '#94a3b8'; // pattern lines on light paper
const PATTERN_LINE_DARK = '#cbd5e1';  // pattern lines on dark paper
const NUMBER_TEXT_DARK = '#cbd5e1';   // page numbers on dark paper
const NUMBER_TEXT_LIGHT = '#94a3b8';  // page numbers on light paper
// Clean relative-luminance split: below this the paper counts as dark.
const DARK_LUMINANCE_THRESHOLD = 0.45;
// Blank pages stay at PDFCraft's 10,000 ceiling; patterned paper draws many
// more vector ops per page, so it is capped lower to keep generation snappy.
const BLANK_MAX_PAGES = 10000;
const PATTERN_MAX_PAGES = 500;

const QUICK_COUNTS = [1, 5, 10, 25, 50];

function hexToRgb01(hex: string): RgbTuple | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

function relativeLuminance(hex: string): number {
  const c = hexToRgb01(hex);
  if (!c) return 1;
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

// Strip path separators and control characters; keep a readable name and
// guarantee the .pdf extension. Falls back to the default when empty.
function sanitizeFileName(raw: string, fallback: string): string {
  let name = raw.replace(/[\u0000-\u001F\u007F/\\]+/g, '').trim();
  // Leading dots survive the strip above ("../../evil" → "..evil") — drop
  // them so no path-traversal residue ever reaches the download name.
  name = name.replace(/^\.+/, '').trim();
  if (!name) name = fallback;
  if (name.length > 120) name = name.slice(0, 120).trim();
  if (!name) name = fallback;
  if (!/\.pdf$/i.test(name)) name = `${name}.pdf`;
  return name;
}

// Draw the selected paper pattern as crisp lightweight vector marks.
// Ruled = horizontal lines only; Grid = horizontal + vertical; Dotted =
// small circles at the same 24pt spacing. All inset 36pt from the edges.
function drawPaperPattern(
  page: PDFPage,
  pattern: 'ruled' | 'grid' | 'dotted',
  w: number,
  h: number,
  line: RgbTuple,
  rgb: (r: number, g: number, b: number) => RGB,
): void {
  const inset = Math.min(PATTERN_MARGIN, Math.floor(Math.min(w, h) / 6));
  const cols = Math.floor((w - inset * 2) / PATTERN_SPACING) + 1;
  const rows = Math.floor((h - inset * 2) / PATTERN_SPACING) + 1;
  if (cols < 1 || rows < 1) return;
  const stroke = rgb(line.r, line.g, line.b);
  if (pattern === 'ruled' || pattern === 'grid') {
    for (let k = 0; k < rows; k += 1) {
      const y = h - inset - k * PATTERN_SPACING;
      page.drawLine({ start: { x: inset, y }, end: { x: w - inset, y }, thickness: PATTERN_STROKE, color: stroke });
    }
  }
  if (pattern === 'grid') {
    for (let k = 0; k < cols; k += 1) {
      const x = inset + k * PATTERN_SPACING;
      page.drawLine({ start: { x, y: inset }, end: { x, y: h - inset }, thickness: PATTERN_STROKE, color: stroke });
    }
  }
  if (pattern === 'dotted') {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        page.drawCircle({ x: inset + c * PATTERN_SPACING, y: h - inset - r * PATTERN_SPACING, size: PATTERN_DOT_RADIUS, color: stroke });
      }
    }
  }
}

const FEATURE_CARDS = [
  { icon: Layers, title: '1 to 10,000 Pages', desc: 'Type any whole number from 1 to 10,000 and get exactly that many blank pages in one PDF. The live preview updates as you type.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: FileText, title: 'Exact Page Sizes', desc: 'A4, Letter, Legal, A5, A3, or your own custom size in points — 595.28 × 841.89 points for A4, and so on. What you pick is what you get.', color: 'from-primary to-primary' },
  { icon: Hash, title: 'Optional Page Numbers', desc: 'Tick one box to print a small gray page number at the bottom center of every page — 1, 2, 3, all the way up.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'The PDF is built inside your browser with pdf-lib. No upload, no signup, no watermark, no tracking. Free forever.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Printer, name: 'Printer Tests', desc: 'Check alignment, margins, and duplex printing with a quick blank run before wasting paper on a real job.' },
  { icon: FileText, name: 'Notebooks and Journals', desc: 'Start a printable notebook or journal with exactly the number of pages you want, at the size you want.' },
  { icon: Layers, name: 'Sketching Canvases', desc: 'Import blank pages into drawing or note-taking apps as ready-made canvases in A4, A5, A3, or Letter.' },
  { icon: Stamp, name: 'Signatures and Stamps', desc: 'Add spare pages at the end of a contract or booklet for signatures, initials, stamps, or seals.' },
  { icon: Hash, name: 'Fixed Page Counts', desc: 'Pad a booklet to the next multiple of 4 pages so it folds and binds correctly at the print shop.' },
  { icon: FileDown, name: 'Template Bases', desc: 'Build templates, forms, and workbooks on top of clean, exact-size empty pages.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Choose How Many Pages', desc: 'Type a number from 1 to 10,000. The live preview shows your blank pages as you type.' },
  { icon: Settings2, title: '2. Pick Size and Orientation', desc: 'Choose A4, Letter, Legal, A5, A3, or a custom size in points, then portrait or landscape. Add bottom-center page numbers if you want them.' },
  { icon: FileDown, title: '3. Create and Download', desc: 'Click "Create Blank PDF" and the file is built in your browser in seconds. Click Download to save it.' },
];

const FAQ_ITEMS = [
  { q: 'Is the blank PDF maker free?', a: 'Yes. 100% free. No signup, no account, no watermark, no limit on how many files you make.' },
  { q: 'What can I use blank PDF pages for?', a: 'Printer tests, notebooks and journals, sketching canvases you import into drawing apps, spare pages for signatures or stamps, or padding a document to a fixed page count.' },
  { q: 'How many pages can I create at once?', a: 'Up to 10,000 blank pages in a single PDF. The file is built in seconds because empty pages are tiny — 100 A4 pages are only a few kilobytes.' },
  { q: 'Is anything uploaded to a server?', a: 'No. The PDF is built inside your browser with pdf-lib. Nothing is uploaded, nothing is stored, nothing is tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function BlankPdfClient() {
  const [pagesInput, setPagesInput] = useState('1');
  const [size, setSize] = useState<PageSizeKey>('a4');
  // Custom page size in points (PDFCraft blank(): 3–14400 pt on each side).
  const [customW, setCustomW] = useState('595');
  const [customH, setCustomH] = useState('842');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [numberPages, setNumberPages] = useState(false);
  const [pattern, setPattern] = useState<PatternKey>('blank');
  const [paperHex, setPaperHex] = useState(PAPER_COLORS[0].hex);
  const [customUnit, setCustomUnit] = useState<CustomUnitKey>('pt');
  const [fileName, setFileName] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);

  const resultUrlRef = useRef<string | null>(null);

  const parsedCount = Number(pagesInput.trim());
  const count = Number.isInteger(parsedCount) ? parsedCount : 0;
  // PDFCraft creates up to 10,000 blank pages in one document. Patterned
  // paper (ruled / grid / dotted) is heavier, so it is capped at 500 pages.
  const maxCount = pattern === 'blank' ? BLANK_MAX_PAGES : PATTERN_MAX_PAGES;
  const countValid = count >= 1 && count <= maxCount;
  const countHint = maxCount >= BLANK_MAX_PAGES ? '10,000' : String(maxCount);
  const unitFactor = UNIT_TO_PT[customUnit];
  // FIX 3: keep 2-decimal precision so standard metric sizes survive —
  // 210 × 297 mm exports at exactly 595.28 × 841.89 pt, not 595 × 842.
  const customWNum = Math.round((parseFloat(customW) || 0) * unitFactor * 100) / 100;
  const customHNum = Math.round((parseFloat(customH) || 0) * unitFactor * 100) / 100;
  const customPtW = Math.round((parseFloat(customW) || 0) * unitFactor * 100) / 100;
  const customPtH = Math.round((parseFloat(customH) || 0) * unitFactor * 100) / 100;
  const sizeValid = size !== 'custom' || (customWNum >= 3 && customWNum <= 14400 && customHNum >= 3 && customHNum <= 14400);

  const paperRgb = useMemo(() => hexToRgb01(paperHex) ?? { r: 1, g: 1, b: 1 }, [paperHex]);
  const paperDark = relativeLuminance(paperHex) < DARK_LUMINANCE_THRESHOLD;
  const patternLineHex = paperDark ? PATTERN_LINE_DARK : PATTERN_LINE_LIGHT;
  const numberColorHex = paperDark ? NUMBER_TEXT_DARK : NUMBER_TEXT_LIGHT;
  const defaultFileName = `blank-${size === 'custom' ? 'custom' : size}-${count || 1}-${(count || 1) === 1 ? 'page' : 'pages'}.pdf`;

  const meta = PAGE_SIZES[size];
  const pw = size === 'custom'
    ? (orientation === 'landscape' ? customHNum : customWNum)
    : orientation === 'landscape' ? meta.h : meta.w;
  const ph = size === 'custom'
    ? (orientation === 'landscape' ? customWNum : customHNum)
    : orientation === 'landscape' ? meta.w : meta.h;

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Engine: create empty pages with pdf-lib ───────────────────────────────
  const handleCreate = useCallback(async () => {
    if (isProcessing || !countValid) return;
    const n = count;
    setError(null);
    setIsProcessing(true);
    setProgress(8);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      if (!sizeValid) {
        setError('Page size must be 3–14400 points.');
        setIsProcessing(false);
        setProgress(0);
        return;
      }
      const m = PAGE_SIZES[size];
      const w = size === 'custom'
        ? (orientation === 'landscape' ? customHNum : customWNum)
        : orientation === 'landscape' ? m.h : m.w;
      const h = size === 'custom'
        ? (orientation === 'landscape' ? customWNum : customHNum)
        : orientation === 'landscape' ? m.w : m.h;
      setProgress(16);
      const doc = await PDFDocument.create();
      const font = numberPages ? await doc.embedFont(StandardFonts.Helvetica) : null;
      const hasPattern = pattern !== 'blank';
      // The default white blank page is byte-identical to before — no fill.
      const wantsBackground = hasPattern || paperHex.toLowerCase() !== '#ffffff';
      // FIX 2: number colour derives from the paper's relative luminance
      // (0.45 threshold) so custom tints never wash the digits out.
      const numberColor = hexToRgb01(numberColorHex) ?? paperRgb;
      const lineRgb = hexToRgb01(patternLineHex) ?? paperRgb;
      // Patterned pages draw many more vector ops — yield to the UI thread
      // more often so the browser never freezes during generation.
      const yieldEvery = hasPattern ? 25 : 50;
      for (let i = 1; i <= n; i += 1) {
        const page = doc.addPage([w, h]);
        if (wantsBackground) {
          // Full-page paper color rectangle, always drawn first.
          page.drawRectangle({ x: 0, y: 0, width: w, height: h, color: rgb(paperRgb.r, paperRgb.g, paperRgb.b) });
        }
        if (hasPattern) {
          drawPaperPattern(page, pattern, w, h, lineRgb, rgb);
        }
        if (font) {
          const label = String(i);
          const tw = font.widthOfTextAtSize(label, 10);
          page.drawText(label, { x: (w - tw) / 2, y: 24, size: 10, font, color: rgb(numberColor.r, numberColor.g, numberColor.b) });
        }
        if (i % yieldEvery === 0) {
          setProgress(16 + Math.round((i / n) * 76));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(95);
      const bytes = await doc.save({ useObjectStreams: true });
      setResultBytes(new Uint8Array(bytes));
      setResultName(sanitizeFileName(fileName, defaultFileName));
      setResultSize(bytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while creating the PDF. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  }, [count, countValid, isProcessing, numberPages, orientation, size, sizeValid, customWNum, customHNum, pattern, paperHex, paperRgb, patternLineHex, numberColorHex, fileName, defaultFileName]);

  // Normalize the manual pages input on blur: strip non-integers and clamp
  // into 1–maxCount so a stray value can never freeze generation.
  const normalizePagesInput = useCallback(() => {
    const raw = pagesInput.trim();
    if (raw === '') {
      setPagesInput('1');
      return;
    }
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 1) {
      setPagesInput('1');
      return;
    }
    const clamped = Math.min(maxCount, n);
    if (String(clamped) !== raw) setPagesInput(String(clamped));
  }, [pagesInput, maxCount]);

  // Switching to patterned paper lowers the page cap — clamp an oversized
  // value immediately so the input never shows a disallowed number.
  useEffect(() => {
    setPagesInput((prev) => {
      const n = Math.floor(Number(prev.trim()));
      if (Number.isFinite(n) && n > maxCount) return String(maxCount);
      return prev;
    });
  }, [maxCount]);

  // Convert the custom width/height values when the unit changes so the
  // point-dimension hint stays consistent (pt ↔ mm ↔ in). FIX 3: keep 5
  // decimals through the conversion chain so mm → in → pt round-trips to
  // the exact 595.28 × 841.89 pt (210 × 297 mm) instead of drifting.
  const handleUnitChange = useCallback((u: CustomUnitKey) => {
    if (u === customUnit) return;
    const from = UNIT_TO_PT[customUnit];
    const to = UNIT_TO_PT[u];
    const convert = (raw: string) => {
      if (raw.trim() === '') return '';
      const pt = (parseFloat(raw) || 0) * from;
      if (!Number.isFinite(pt) || pt <= 0) return '0';
      const v = pt / to;
      return String(Math.round(v * 100000) / 100000);
    };
    setCustomW(convert(customW));
    setCustomH(convert(customH));
    setCustomUnit(u);
  }, [customUnit, customW, customH]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'blank-pages.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setError(null);
  }, []);

  // Shared desktop shortcuts: Ctrl+S / Ctrl+Enter fires the Create CTA.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Blank PDF Maker',
    handlers: { onSave: handleCreate },
  });

  // ─── Live preview values ───────────────────────────────────────────────────
  const previewShown = countValid ? Math.min(count, 8) : 0;
  const previewList: number[] = [];
  for (let i = 1; i <= previewShown; i += 1) previewList.push(i);
  // True-aspect page shapes: big first page + mini grid for the rest.
  const bigH = 230;
  const bigW = Math.min(300, Math.max(60, Math.round(bigH * (pw / ph))));
  const miniH = 56;
  const miniW = Math.min(80, Math.max(22, Math.round(miniH * (pw / ph))));

  // CSS mirror of the vector pattern — same 24pt spacing scaled into the
  // preview box so the user sees the exact paper style before creating.
  // FIX 1: backgroundOrigin/Clip = content-box + a matching padding puts the
  // pattern inside the same 36pt margin inset that drawPaperPattern writes
  // into the exported PDF, so preview and export are pixel-parity.
  const paperPatternStyle = (boxH: number, minGap: number): CSSProperties => {
    if (pattern === 'blank') return { backgroundColor: paperHex };
    const scale = boxH / ph; // preview px per PDF pt
    const gap = Math.max(minGap, PATTERN_SPACING * scale);
    const dotR = Math.max(1, PATTERN_DOT_RADIUS * scale);
    const insetPx = `${Math.max(4, Math.round(PATTERN_MARGIN * (boxH / ph)))}px`;
    const box: CSSProperties = {
      backgroundColor: paperHex,
      backgroundOrigin: 'content-box',
      backgroundClip: 'content-box',
      padding: insetPx,
    };
    if (pattern === 'dotted') {
      return {
        ...box,
        backgroundImage: `radial-gradient(circle, ${patternLineHex} ${dotR}px, transparent ${dotR + 0.4}px)`,
        backgroundSize: `${gap}px ${gap}px`,
      };
    }
    const rows = `repeating-linear-gradient(to bottom, ${patternLineHex} 0px, ${patternLineHex} 1px, transparent 1px, transparent ${gap}px)`;
    if (pattern === 'ruled') return { ...box, backgroundImage: rows };
    return {
      ...box,
      backgroundImage: `${rows}, repeating-linear-gradient(to right, ${patternLineHex} 0px, ${patternLineHex} 1px, transparent 1px, transparent ${gap}px)`,
    };
  };

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!hasResult && (
          <PdfToolHero
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Blank PDF Maker — Create Empty PDF Pages"
            tagline="Create a PDF with 1 to 10,000 empty pages. Choose A4, Letter, Legal, A5, A3, or a custom size in points, portrait or landscape, with optional bottom-center page numbers. 100% browser-based — no upload, no signup."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {hasResult ? (
              <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your blank PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {resultName} · {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{count}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Page size</div>
                        <div className="text-xs sm:text-sm font-bold text-primary">{meta.label}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Page numbers</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground">{numberPages ? 'On' : 'Off'}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Make another
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full">
                {/* Entry card — same-to-same flow with every other PDF tool:
                    a clean centered start box instead of a direct dashboard.
                    Desktop shortcuts toggle lives at the card's top-right
                    (pdf-viewer model) — never inside the settings form. */}
                <div className="relative rounded-xl border-2 border-dashed border-border bg-white dark:bg-card shadow-sm px-4 sm:px-8 py-6 sm:py-8">
                  <div className="absolute right-3 top-3 z-20 hidden md:flex items-center gap-2">{shortcuts.button}</div>
                  {/* Live preview — true-aspect page shapes */}
                  {countValid ? (
                    <div className="space-y-3">
                      <div className="flex justify-center pt-1">
                        <div
                          className="relative flex items-end justify-center border border-border/60 shadow-sm"
                          style={{ width: bigW, height: bigH, ...paperPatternStyle(bigH, 5) }}
                          aria-hidden="true"
                        >
                          {numberPages && (
                            <span
                              className="mb-2 text-[11px] leading-none text-muted-foreground tabular-nums"
                              style={paperDark ? { color: NUMBER_TEXT_DARK } : undefined}
                            >
                              1
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground text-center">
                        {count} {pattern === 'blank' ? 'blank ' : ''}page{count === 1 ? '' : 's'} · {meta.label} {orientation === 'landscape' ? 'Landscape' : 'Portrait'} · {Math.round(pw)} × {Math.round(ph)} pt
                      </p>
                      {count > 1 && (
                        <div className="flex flex-wrap items-end justify-center gap-1.5">
                          {previewList.slice(1).map((i) => (
                            <div
                              key={i}
                              className="relative flex items-end justify-center border border-border/50"
                              style={{ width: miniW, height: miniH, ...paperPatternStyle(miniH, 4) }}
                              aria-hidden="true"
                            >
                              {numberPages && (
                                <span
                                  className="mb-0.5 text-[8px] leading-none text-muted-foreground tabular-nums"
                                  style={paperDark ? { color: NUMBER_TEXT_DARK } : undefined}
                                >
                                  {i}
                                </span>
                              )}
                            </div>
                          ))}
                          {count > 8 && (
                            <div
                              className="flex items-center justify-center bg-muted/60 border border-dashed border-border text-[10px] font-semibold text-foreground"
                              style={{ width: miniW, height: miniH }}
                            >
                              +{count - 8}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground text-center py-6">Enter a number between 1 and {countHint} to see the live preview.</p>
                  )}

                  {/* Settings + create */}
                  <div className="mt-6 space-y-5 border-t border-border/60 pt-6">
                    {/* PAGES */}
                    <div>
                      <label htmlFor="bp-pages" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pages</label>
                      <div className="flex flex-wrap items-center gap-2">
                        <NumberInput
                          id="bp-pages"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={maxCount}
                          step={1}
                          value={pagesInput}
                          onChange={(e) => setPagesInput(e.target.value)}
                          onBlur={normalizePagesInput}
                          className="h-11 text-sm w-28 shrink-0"
                          aria-label="Number of blank pages"
                        />
                        <div className="flex items-center gap-1.5">
                          {QUICK_COUNTS.map((q) => {
                            const active = count === q;
                            return (
                              <button
                                key={q}
                                type="button"
                                onClick={() => setPagesInput(String(q))}
                                aria-pressed={active}
                                className={
                                  'rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ' +
                                  (active
                                    ? 'bg-background text-primary border-primary shadow-sm'
                                    : 'bg-muted/50 text-muted-foreground border-border hover:text-foreground')
                                }
                              >
                                {q}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {!countValid ? (
                        <p className="text-[11px] text-red-500 mt-1">Enter a number between 1 and {countHint}.</p>
                      ) : pattern !== 'blank' ? (
                        <p className="text-[11px] text-muted-foreground mt-1">Patterned paper is capped at {PATTERN_MAX_PAGES} pages per PDF.</p>
                      ) : null}
                    </div>

                    {/* PAGE SIZE */}
                    <div>
                      <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Page size</div>
                      <PdfPillSelect<PageSizeKey>
                        value={size}
                        onChange={(v) => setSize(v)}
                        options={(Object.keys(PAGE_SIZES) as PageSizeKey[]).map((k) => ({ value: k, label: PAGE_SIZES[k].label }))}
                      />
                      <p className="text-[11px] text-muted-foreground mt-1">{meta.label} pages measure {meta.dims}.</p>
                      {size === 'custom' && (
                        <div className="mt-2 space-y-2">
                          <div>
                            <div className="text-[11px] font-bold text-foreground mb-1">Units</div>
                            <PdfPillSelect<CustomUnitKey>
                              value={customUnit}
                              onChange={handleUnitChange}
                              options={[
                                { value: 'pt', label: 'pt' },
                                { value: 'mm', label: 'mm' },
                                { value: 'in', label: 'in' },
                              ]}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label htmlFor="bp-custom-w" className="block text-[11px] font-bold text-foreground mb-1">Width ({customUnit})</label>
                              <NumberInput
                                id="bp-custom-w"
                                type="number"
                                min={3}
                                max={14400}
                                step={customUnit === 'pt' ? 1 : 0.1}
                                value={customW}
                                onChange={(e) => setCustomW(e.target.value)}
                                className="h-10 text-sm"
                                aria-label={`Custom page width in ${customUnit}`}
                              />
                            </div>
                            <div>
                              <label htmlFor="bp-custom-h" className="block text-[11px] font-bold text-foreground mb-1">Height ({customUnit})</label>
                              <NumberInput
                                id="bp-custom-h"
                                type="number"
                                min={3}
                                max={14400}
                                step={customUnit === 'pt' ? 1 : 0.1}
                                value={customH}
                                onChange={(e) => setCustomH(e.target.value)}
                                className="h-10 text-sm"
                                aria-label={`Custom page height in ${customUnit}`}
                              />
                            </div>
                            {sizeValid ? (
                              <p className="col-span-2 text-[11px] text-muted-foreground">{customPtW} × {customPtH} pt — any size from 3 to 14400 points on each side.</p>
                            ) : (
                              <p className="col-span-2 text-[11px] text-red-500">Width and height must be between 3 and 14400 points.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ORIENTATION */}
                    <div>
                      <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Orientation</div>
                      <PdfPillSelect<'portrait' | 'landscape'>
                        value={orientation}
                        onChange={(v) => setOrientation(v)}
                        options={[
                          { value: 'portrait', label: 'Portrait' },
                          { value: 'landscape', label: 'Landscape' },
                        ]}
                      />
                    </div>

                    {/* PAPER STYLE + PAPER COLOR */}
                    <div>
                      <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Paper style</div>
                      <PdfPillSelect<PatternKey>
                        value={pattern}
                        onChange={(v) => setPattern(v)}
                        options={PAPER_PATTERNS}
                      />
                      <div className="mt-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Paper color</div>
                      <div className="flex items-center gap-2">
                        {PAPER_COLORS.map((c) => {
                          const active = paperHex === c.hex;
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setPaperHex(c.hex)}
                              title={c.name}
                              aria-label={`${c.name} paper`}
                              aria-pressed={active}
                              className={
                                'h-6 w-6 rounded-full border transition-shadow ' +
                                (active ? 'ring-2 ring-primary border-primary' : 'border-border')
                              }
                              style={{ backgroundColor: c.hex }}
                            />
                          );
                        })}
                        <input
                          type="color"
                          value={paperHex}
                          onChange={(e) => setPaperHex(e.target.value)}
                          aria-label="Custom paper color"
                          title="Custom color"
                          className="h-6 w-6 shrink-0 cursor-pointer rounded-full border border-border bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {pattern === 'blank'
                          ? 'Plain pages.'
                          : pattern === 'ruled'
                            ? 'Horizontal lines every 24 pt, inset 36 pt.'
                            : pattern === 'grid'
                              ? 'Squares every 24 pt, inset 36 pt.'
                              : 'Dots every 24 pt, inset 36 pt.'}
                      </p>
                    </div>

                    {/* PAGE NUMBERS */}
                    <div>
                      <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Page numbers</div>
                      <p className="text-[11px] text-muted-foreground mb-2">Optional small number at the bottom center of each page.</p>
                      <label htmlFor="bp-numbers" className="flex min-h-[44px] cursor-pointer select-none items-center gap-2.5">
                        <Checkbox
                          id="bp-numbers"
                          checked={numberPages}
                          onCheckedChange={(v) => setNumberPages(v === true)}
                          aria-label="Number the pages"
                        />
                        <span className="text-sm font-semibold text-foreground">Number the pages</span>
                      </label>
                      <p className="text-[11px] text-muted-foreground mt-1">Prints 1, 2, 3… in small gray text, centered near the bottom edge.</p>
                    </div>

                    {/* FILE NAME */}
                    <div>
                      <label htmlFor="bp-filename" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">File name</label>
                      <Input
                        id="bp-filename"
                        type="text"
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                        placeholder={defaultFileName}
                        autoComplete="off"
                        spellCheck={false}
                        className="h-10 text-sm"
                        aria-label="Output file name"
                      />
                      <p className="text-[11px] text-muted-foreground mt-1">Leave empty to use {defaultFileName}</p>
                    </div>

                    {error && !isProcessing && (
                      <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                        {error}
                      </div>
                    )}

                    {/* CREATE */}
                    <div className="pt-1">
                      <Button
                        onClick={handleCreate}
                        disabled={isProcessing || !countValid || !sizeValid}
                        className="w-full h-12 rounded-xl text-sm font-bold"
                        aria-label="Create blank PDF"
                      >
                        <FileText className="h-4 w-4" /> {isProcessing ? 'Creating…' : 'Create Blank PDF'}
                      </Button>
                      {isProcessing && (
                        <div
                          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                          role="progressbar"
                          aria-valuenow={progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                        </div>
                      )}
                      <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
                        Built in your browser with pdf-lib.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Shared desktop-shortcuts modal (fixed overlay; renders only when open) */}
        {shortcuts.modal}

        {!hasResult && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="Why Use This Blank PDF Maker" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Blank Pages in Three Steps" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Needs Blank PDF Pages?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/blank-pdf/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Make Blank Pages?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Up to 10,000 pages, exact sizes, optional page numbers. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <FileText className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>
            </div>
          </div>
        </section>

        {!hasResult && <RelatedPdfTools currentHref="/blank-pdf/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
