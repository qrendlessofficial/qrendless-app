'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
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

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const resultUrlRef = useRef<string | null>(null);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  const parsedCount = Number(pagesInput.trim());
  const count = Number.isInteger(parsedCount) ? parsedCount : 0;
  // PDFCraft creates up to 10,000 blank pages in one document.
  const countValid = count >= 1 && count <= 10000;
  const customWNum = Math.round(parseFloat(customW) || 0);
  const customHNum = Math.round(parseFloat(customH) || 0);
  const sizeValid = size !== 'custom' || (customWNum >= 3 && customWNum <= 14400 && customHNum >= 3 && customHNum <= 14400);

  const meta = PAGE_SIZES[size];
  const pw = size === 'custom'
    ? (orientation === 'landscape' ? customHNum : customWNum)
    : orientation === 'landscape' ? meta.h : meta.w;
  const ph = size === 'custom'
    ? (orientation === 'landscape' ? customWNum : customHNum)
    : orientation === 'landscape' ? meta.w : meta.h;

  useEffect(() => {
    if (hasResult) setSettingsOpen(false);
  }, [hasResult]);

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
        setError('Custom page size must be between 3 and 14400 points on each side.');
        setIsProcessing(false);
        setProgress(0);
        closeSettingsNow();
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
      for (let i = 1; i <= n; i += 1) {
        const page = doc.addPage([w, h]);
        if (font) {
          const label = String(i);
          const tw = font.widthOfTextAtSize(label, 10);
          page.drawText(label, { x: (w - tw) / 2, y: 24, size: 10, font, color: rgb(0.45, 0.45, 0.45) });
        }
        if (i % 50 === 0) {
          setProgress(16 + Math.round((i / n) * 76));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      setProgress(95);
      const bytes = await doc.save({ useObjectStreams: true });
      setResultBytes(new Uint8Array(bytes));
      setResultName(`blank-${n}-pages.pdf`);
      setResultSize(bytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while creating the PDF. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [count, countValid, isProcessing, numberPages, orientation, size, sizeValid, customWNum, customHNum, closeSettingsNow]);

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

  // ─── Live preview values ───────────────────────────────────────────────────
  const previewShown = countValid ? Math.min(count, 8) : 0;
  const previewList: number[] = [];
  for (let i = 1; i <= previewShown; i += 1) previewList.push(i);
  const rectH = 64;
  const rectW = Math.min(92, Math.max(30, Math.round(rectH * (pw / ph))));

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
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/blank-pdf/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 blankpdf-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + hidden scrollbars inside the workspace.
                      NOTE: no page scroll lock here — this tool has no upload step, so the
                      page must stay scrollable to reach the how-to and FAQ below. */}
                  <style>{`
                    .blankpdf-ws button, .blankpdf-ws div, .blankpdf-ws canvas, .blankpdf-ws aside { border-radius: 0 !important; }
                    .blankpdf-ws { overflow: hidden !important; }
                    .blankpdf-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .blankpdf-ws aside { overflow-y: auto !important; }
                    .blankpdf-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .blankpdf-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .blankpdf-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: blankPdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes blankPdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <PdfToolWorkspace
                    title="Create Blank PDF"
                    icon={<FileText className="h-5 w-5" />}
                    infoText="Built with pdf-lib inside your browser — nothing is uploaded, no signup, no watermark."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Create Blank PDF"
                    onAction={handleCreate}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !countValid || !sizeValid}
                    actionHint={countValid
                      ? `${count} blank ${meta.label} page${count === 1 ? '' : 's'} · ${orientation === 'landscape' ? 'Landscape' : 'Portrait'} · page numbers ${numberPages ? 'on' : 'off'}.`
                      : 'Enter a number between 1 and 10,000 to start.'}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="max-w-md mx-auto w-full space-y-3 py-4">
                          {/* Live preview strip */}
                          <div className="rounded border border-border/60 bg-card p-4">
                            <div className="text-xs font-bold text-foreground mb-3">Live preview</div>
                            {countValid ? (
                              <>
                                <div className="flex flex-wrap items-end justify-center gap-2">
                                  {previewList.map((i) => (
                                    <div
                                      key={i}
                                      className="relative flex items-end justify-center bg-muted/70 border border-border/60"
                                      style={{ width: rectW, height: rectH }}
                                      aria-hidden="true"
                                    >
                                      {numberPages && (
                                        <span className="mb-1 text-[8px] leading-none text-muted-foreground tabular-nums">{i}</span>
                                      )}
                                    </div>
                                  ))}
                                  {count > 8 && (
                                    <div
                                      className="flex items-center justify-center bg-muted/40 border border-dashed border-border/60 text-[10px] font-semibold text-muted-foreground"
                                      style={{ width: rectW, height: rectH }}
                                    >
                                      +{count - 8}
                                    </div>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground text-center mt-3">
                                  {count} blank page{count === 1 ? '' : 's'} · {meta.label} {orientation === 'landscape' ? 'Landscape' : 'Portrait'} · {Math.round(pw)} × {Math.round(ph)} pt
                                </p>
                                <p className="text-[10px] text-muted-foreground text-center mt-0.5">Updates as you change the settings.</p>
                              </>
                            ) : (
                              <p className="text-[11px] text-muted-foreground text-center py-6">Enter a number between 1 and 10,000 to see the live preview.</p>
                            )}
                          </div>
                          {/* Privacy note */}
                          <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                            <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Built with pdf-lib inside your browser. Nothing is uploaded, nothing is stored, nothing is tracked.
                            </p>
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* PAGES */}
                        <div>
                          <label htmlFor="bp-pages" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Pages</label>
                          <p className="text-[11px] text-muted-foreground mb-2">How many blank pages to create.</p>
                          <NumberInput
                            id="bp-pages"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={10000}
                            step={1}
                            value={pagesInput}
                            onChange={(e) => setPagesInput(e.target.value)}
                            className="h-10 text-sm"
                            aria-label="Number of blank pages"
                          />
                          {countValid ? (
                            <p className="text-[11px] text-muted-foreground mt-1">Any whole number from 1 to 10,000. The preview updates as you type.</p>
                          ) : (
                            <p className="text-[11px] text-red-500 mt-1">Enter a number between 1 and 10,000.</p>
                          )}
                        </div>

                        {/* PAGE SIZE */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page size</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Standard paper sizes at exact dimensions.</p>
                          <PdfPillSelect<PageSizeKey>
                            value={size}
                            onChange={(v) => setSize(v)}
                            options={(Object.keys(PAGE_SIZES) as PageSizeKey[]).map((k) => ({ value: k, label: PAGE_SIZES[k].label }))}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">{meta.label} pages measure {meta.dims}.</p>
                          {size === 'custom' && (
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              <div>
                                <label htmlFor="bp-custom-w" className="block text-[11px] font-bold text-foreground mb-1">Width (pt)</label>
                                <NumberInput
                                  id="bp-custom-w"
                                  type="number"
                                  min={3}
                                  max={14400}
                                  step={1}
                                  value={customW}
                                  onChange={(e) => setCustomW(e.target.value)}
                                  className="h-10 text-sm"
                                  aria-label="Custom page width in points"
                                />
                              </div>
                              <div>
                                <label htmlFor="bp-custom-h" className="block text-[11px] font-bold text-foreground mb-1">Height (pt)</label>
                                <NumberInput
                                  id="bp-custom-h"
                                  type="number"
                                  min={3}
                                  max={14400}
                                  step={1}
                                  value={customH}
                                  onChange={(e) => setCustomH(e.target.value)}
                                  className="h-10 text-sm"
                                  aria-label="Custom page height in points"
                                />
                              </div>
                              {sizeValid ? (
                                <p className="col-span-2 text-[11px] text-muted-foreground">Any size from 3 to 14400 points on each side.</p>
                              ) : (
                                <p className="col-span-2 text-[11px] text-red-500">Width and height must be between 3 and 14400 points.</p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* ORIENTATION */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Orientation</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Which way the pages face.</p>
                          <PdfPillSelect<'portrait' | 'landscape'>
                            value={orientation}
                            onChange={(v) => setOrientation(v)}
                            options={[
                              { value: 'portrait', label: 'Portrait' },
                              { value: 'landscape', label: 'Landscape' },
                            ]}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Portrait is taller than wide. Landscape is wider than tall.</p>
                        </div>

                        {/* PAGE NUMBERS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Page numbers</div>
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

        {/* Mobile-only settings drawer controls (no upload step — gated on !hasResult) */}
        {!hasResult && (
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

        {!hasResult && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This Blank PDF Maker</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Blank Pages in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs Blank PDF Pages?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Make Blank Pages?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Up to 10,000 pages, exact sizes, optional page numbers. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
