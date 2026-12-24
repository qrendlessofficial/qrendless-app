'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  FlipHorizontal, FlipVertical, Download, Loader2, Zap, Shield,
  ArrowRight, MousePointerClick, FileDown, FileText, Eye, Smartphone,
  CheckCircle2, ArrowLeft, Eraser, Layers, BookOpen,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  { icon: FlipHorizontal, title: 'True Mirror Flip', desc: 'Horizontal flip mirrors the page like a reflection — left becomes right. Vertical flip turns top into bottom. Both flips can be combined on the same page.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Zap, title: 'Text Stays Sharp', desc: 'Pages are mirrored with a math transform, not a screenshot. Text and drawings stay sharp vector content, so zooming in keeps every letter clean.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'See Thumbnails First', desc: 'Page thumbnails show up after upload, live-previewing your flips. Flip pages one by one with H and V buttons, or all pages at once.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Iron-On Transfers', desc: 'Transfer paper must be printed mirrored, so the design reads correctly on the fabric. Flip your PDF horizontally, print, and press.' },
  { icon: FlipVertical, name: 'Vertical Mirror Art', desc: 'Crafters and designers use a vertical flip for symmetrical fold-out cards, stencils, and layout checks where top and bottom swap.' },
  { icon: FileText, name: 'Backside Printing', desc: 'Print a mirrored copy on the back of a sheet so both sides line up when held against light — handy for tracing and craft work.' },
  { icon: BookOpen, name: 'Bookbinding Checks', desc: 'Binders flip a page to check how it will look printed on the reverse side or mirrored in a saddle-stitch spread.' },
  { icon: Smartphone, name: 'Fix Mirror Scans', desc: 'Some phone scanner apps save a mirrored image by mistake. Flip the page back so the text reads the right way again.' },
  { icon: Eye, name: 'Design Balance Review', desc: 'Designers mirror a layout to judge balance with fresh eyes — flipped layouts make odd spacing jump out fast.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows a thumbnail of every page. Your file stays on your device.' },
  { icon: FlipHorizontal, title: '2. Flip Pages', desc: 'Click H or V on a thumbnail to flip one page, or use Flip All to mirror every page horizontally or vertically. Click again to undo a flip.' },
  { icon: FileDown, title: '3. Flip and Download', desc: 'Click "Flip PDF". The flipped pages are rebuilt with the mirror applied and the new file is ready. Then click "Download" to save it.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF flipper free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Flip one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF flipper work?', a: 'The tool loads your PDF inside your browser using pdf.js for the preview and pdf-lib for the save. Click H or V on a thumbnail to queue a flip for that page, or use the Flip All buttons for every page. The flipped pages are rebuilt with a mirror transform so text and drawings stay sharp vector content. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All flipping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What is the difference between flipping and rotating?', a: 'Rotating turns a page — the content stays the same, only the direction changes. Flipping mirrors a page — left becomes right (H) or top becomes bottom (V). Use the Rotator to fix a sideways scan. Use the Flipper to make a mirrored copy, for example for iron-on transfers.' },
  { q: 'Why would I mirror a PDF page?', a: 'Iron-on transfer paper must be printed mirrored so the design reads correctly on fabric. Craft projects, stencils, bookbinding checks, and layout reviews are other common reasons. A horizontal flip is the one used for iron-on transfers.' },
  { q: 'Does the flip change the text quality?', a: 'No. The tool mirrors the page content with a math transform instead of converting pages to images. Your text and drawings stay sharp vector content. One note: the mirrored page is rebuilt, so interactive parts like form fields and links on flipped pages may not carry over. Regular text, tables, and images are not affected.' },
  { q: 'Can I flip only some pages?', a: 'Yes. Click the H or V button on any thumbnail to queue a flip for just that page. Queued pages show a badge. Click "Flip PDF" and only the queued pages are mirrored — the rest stay exactly as they were.' },
  { q: 'What if I flip the wrong way?', a: 'Just upload the original PDF again and flip only the pages you need. The tool always works on the original file you upload, so you can start over any time. Your source file is never changed.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface Thumb {
  url: string;
  pageNum: number;
}

/** Per-page queued flips, keyed by 1-based page number. */
interface PageFlips {
  h: boolean;
  v: boolean;
}

const MAX_THUMBS = 16;

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfFlipperClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  // Per-page flip queues: { [pageNum]: { h, v } }
  const [pageFlips, setPageFlips] = useState<Record<number, PageFlips>>({});
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Rotate PDF)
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);

  // Auto-close the mobile settings drawer whenever the workspace leaves the file state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Render one thumbnail ───
  // Thumbnails are rendered ONCE per upload. Flips applied afterwards are pure
  // CSS transforms on the image (scaleX/scaleY), so every click is instant and
  // the preview can never drift out of sync with the saved file.
  const renderThumb = useCallback(async (
    pageNum: number,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjsLib: any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDoc: any,
  ): Promise<string | null> => {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  // ─── Load PDF + render thumbnails ───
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
    setIsGeneratingThumbs(false);
    // clear previous
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setThumbs([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setPageFlips({});
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await loadPdfjs();
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      // Hand pdf.js its OWN copy: it may detach the buffer it receives.
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPages(pdf.numPages);
      setIsReading(false);
      setIsGeneratingThumbs(true);
      // Render thumbnails for first N pages
      const total = Math.min(pdf.numPages, MAX_THUMBS);
      const newThumbs: Thumb[] = [];
      for (let i = 1; i <= total; i++) {
        const url = await renderThumb(i, pdfjsLib, pdf);
        if (url) {
          newThumbs.push({ url, pageNum: i });
          setThumbs([...newThumbs]);
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch (err) {
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real cause for unreadable files
      console.error('loadPdf failed:', err);
      setError(`Could not read that PDF. ${err instanceof Error ? err.message : ''}`);
      setPdfFile(null);
      setNumPages(null);
      setThumbs([]);
    } finally {
      setIsReading(false);
      setIsGeneratingThumbs(false);
    }
  }, [renderThumb]);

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

  // ─── Flip ONE page H or V (pure CSS transform preview — no PDF rebuild) ───
  const togglePageFlip = useCallback((pageNum: number, axis: 'h' | 'v') => {
    setPageFlips((prev) => {
      const cur = prev[pageNum] ?? { h: false, v: false };
      return { ...prev, [pageNum]: { ...cur, [axis]: !cur[axis] } };
    });
  }, []);

  // ─── Flip ALL pages along one axis ───
  // Toggle semantics: if every page already carries this flip, click removes it
  // from every page; otherwise it applies to every page. Predictable + reversible.
  const toggleAllFlip = useCallback((axis: 'h' | 'v') => {
    if (!numPages) return;
    setPageFlips((prev) => {
      const allSet = Array.from({ length: numPages }, (_, i) => prev[i + 1]?.[axis] ?? false).every(Boolean);
      const next: Record<number, PageFlips> = {};
      for (let i = 1; i <= numPages; i++) {
        const cur = prev[i] ?? { h: false, v: false };
        next[i] = { ...cur, [axis]: !allSet };
      }
      return next;
    });
  }, [numPages]);

  const clearAllFlips = useCallback(() => {
    setPageFlips({});
  }, []);

  const allH = numPages ? Array.from({ length: numPages }, (_, i) => pageFlips[i + 1]?.h ?? false).every(Boolean) : false;
  const allV = numPages ? Array.from({ length: numPages }, (_, i) => pageFlips[i + 1]?.v ?? false).every(Boolean) : false;

  // ─── Flip the PDF (rebuild flipped pages with a mirror transform) ───
  const handleFlip = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    // Only pages with at least one queued flip are rebuilt.
    const targetPages: number[] = [];
    for (let i = 1; i <= numPages; i++) {
      const f = pageFlips[i];
      if (f && (f.h || f.v)) targetPages.push(i);
    }
    if (targetPages.length === 0) {
      setError('No flip picked — use "Flip All" or H / V on a thumbnail.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(15);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');

      setProgressLabel('Mirroring pages...');
      setProgress(45);
      // Walk pages left to right. For every queued page: embed it, insert a new
      // page at the same position, draw the embedded page with a mirror matrix,
      // then remove the original. Order and untouched pages stay intact.
      for (let i = 0; i < pdfDoc.getPageCount(); i++) {
        const flips = pageFlips[i + 1];
        if (!flips || (!flips.h && !flips.v)) continue;
        const page = pdfDoc.getPage(i);
        const { width, height } = page.getSize();
        const embedded = await pdfDoc.embedPage(page);
        const newPage = pdfDoc.insertPage(i, [width, height]);
        newPage.drawPage(embedded, {
          xScale: flips.h ? -1 : 1,
          yScale: flips.v ? -1 : 1,
          x: flips.h ? width : 0,
          y: flips.v ? height : 0,
        });
        const rot = page.getRotation();
        if (((rot.angle % 360) + 360) % 360 !== 0) newPage.setRotation(rot);
        pdfDoc.removePage(i + 1); // the original page, pushed to i+1 by the insert
      }

      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while flipping. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, pageFlips]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-flipped.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setThumbs([]);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setPageFlips({});
  }, []);

  // Count of pages with a queued flip
  const flippedCount = Object.values(pageFlips).filter((f) => f.h || f.v).length;

  // Shared desktop shortcuts: Ctrl+S / Ctrl+Enter fires the Flip CTA.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Flip PDF',
    handlers: { onSave: handleFlip },
  });

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<FlipHorizontal className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Flipper"
            tagline="Mirror pages horizontally or vertically — one page or all pages. See thumbnails first, text stays sharp vector. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="w-full">
                  {/* ── UPLOAD DROPZONE ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your mirrored PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {flippedCount} page{flippedCount === 1 ? '' : 's'} flipped · {formatBytes(resultSize)}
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
                          <FlipHorizontal className="h-3.5 w-3.5" /> Start over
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
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-flipper/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (Flip PDF tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so post-upload flows keep working */}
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
                    title="Flip PDF"
                    icon={<FlipHorizontal className="h-5 w-5" />}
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    leftPaneExtras={shortcuts.button}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {numPages && numPages > MAX_THUMBS && (
                          <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center">
                            Showing first {MAX_THUMBS} of {numPages} pages
                          </span>
                        )}
                        {thumbs.length === 0 ? (
                          <div className="flex items-center justify-center py-6 text-muted-foreground">
                            {isGeneratingThumbs ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                              </div>
                            ) : (
                              <span className="text-xs">No thumbnails.</span>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 flex-1 content-start">
                            {thumbs.map((t) => {
                              const applied = pageFlips[t.pageNum] ?? { h: false, v: false };
                              const badges: string[] = [];
                              if (applied.h) badges.push('H');
                              if (applied.v) badges.push('V');
                              return (
                                <div key={t.pageNum} className="bg-card dark:bg-slate-900 shadow-sm dark:shadow-md overflow-hidden border border-border dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    {/* Flip preview is a pure CSS transform on the thumbnail —
                                        instant, and always in sync with what "Flip PDF" saves. */}
                                    <img
                                      src={t.url}
                                      alt={`Page ${t.pageNum}`}
                                      className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                                      draggable={false}
                                      style={{
                                        transform: `${applied.h ? 'scaleX(-1) ' : ''}${applied.v ? 'scaleY(-1)' : ''}`.trim() || 'none',
                                        transition: 'transform 0.3s ease',
                                      }}
                                    />
                                    {/* Top-right: per-page H flip button */}
                                    <button
                                      type="button"
                                      onClick={() => togglePageFlip(t.pageNum, 'h')}
                                      className={'absolute top-1 right-1 z-10 inline-flex items-center justify-center h-6 w-6 rounded-full shadow-sm border transition-colors active:scale-90 ' + (applied.h
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-card/90 dark:bg-slate-800/90 text-foreground dark:text-slate-300 border-border dark:border-slate-700 hover:bg-white hover:text-primary')}
                                      aria-label={`Flip page ${t.pageNum} horizontally (mirror left-right)${applied.h ? ' — currently on, click to undo' : ''}`}
                                      aria-pressed={applied.h}
                                      title="Flip horizontally (mirror left-right)"
                                    >
                                      <FlipHorizontal className="h-3 w-3" />
                                    </button>
                                    {/* Top-left: per-page V flip button */}
                                    <button
                                      type="button"
                                      onClick={() => togglePageFlip(t.pageNum, 'v')}
                                      className={'absolute top-1 left-1 z-10 inline-flex items-center justify-center h-6 w-6 rounded-full shadow-sm border transition-colors active:scale-90 ' + (applied.v
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-card/90 dark:bg-slate-800/90 text-foreground dark:text-slate-300 border-border dark:border-slate-700 hover:bg-white hover:text-primary')}
                                      aria-label={`Flip page ${t.pageNum} vertically (mirror top-bottom)${applied.v ? ' — currently on, click to undo' : ''}`}
                                      aria-pressed={applied.v}
                                      title="Flip vertically (mirror top-bottom)"
                                    >
                                      <FlipVertical className="h-3 w-3" />
                                    </button>
                                    {/* Bottom-left: queued-flip badge */}
                                    {badges.length > 0 && (
                                      <span className="absolute bottom-1 left-1 z-10 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shadow-sm">
                                        {badges.join('+')}
                                      </span>
                                    )}
                                  </div>
                                  <div className="px-2 pt-1 pb-1.5 text-center">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200">Page {t.pageNum}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Summary — informational always-selected button row */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 text-left transition-colors hover:bg-primary/5 -mx-1 bg-primary/5"
                          aria-pressed
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">{flippedCount > 0 ? `${flippedCount} page${flippedCount === 1 ? '' : 's'} queued` : 'No pages queued'}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">{numPages ?? '—'} page{(numPages ?? 0) === 1 ? '' : 's'} in this PDF</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>

                        {/* Flip all pages — two clean, balanced icon controls */}
                        <div className="border-b border-border/70 py-4">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold uppercase tracking-wide text-foreground">Flip all pages</p>
                              <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Mirrors every page</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleAllFlip('h')}
                                disabled={isProcessing || !numPages}
                                className="inline-flex h-11 w-11 items-center justify-center border bg-card shadow-sm transition-all active:scale-90 disabled:opacity-50 disabled:pointer-events-none"
                                style={{ borderColor: allH ? 'var(--color-primary, #7c3aed)' : 'var(--border, #e5e7eb)', color: allH ? 'var(--color-primary, #7c3aed)' : undefined, backgroundColor: allH ? 'color-mix(in srgb, var(--color-primary, #7c3aed) 10%, transparent)' : undefined }}
                                aria-label="Flip all pages horizontally (mirror left-right). Click again to undo."
                                aria-pressed={allH}
                                title="Flip all horizontally — click again to undo"
                              >
                                <FlipHorizontal className="h-5 w-5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAllFlip('v')}
                                disabled={isProcessing || !numPages}
                                className="inline-flex h-11 w-11 items-center justify-center border bg-card shadow-sm transition-all active:scale-90 disabled:opacity-50 disabled:pointer-events-none"
                                style={{ borderColor: allV ? 'var(--color-primary, #7c3aed)' : 'var(--border, #e5e7eb)', color: allV ? 'var(--color-primary, #7c3aed)' : undefined, backgroundColor: allV ? 'color-mix(in srgb, var(--color-primary, #7c3aed) 10%, transparent)' : undefined }}
                                aria-label="Flip all pages vertically (mirror top-bottom). Click again to undo."
                                aria-pressed={allV}
                                title="Flip all vertically — click again to undo"
                              >
                                <FlipVertical className="h-5 w-5" />
                              </button>
                            </div>
                          </div>
                          {/* Live status line */}
                          <p className="mt-2 text-xs tabular-nums" role="status" aria-live="polite">
                            {flippedCount === 0 ? (
                              <span className="text-muted-foreground">No flips yet</span>
                            ) : allH && !allV ? (
                              <span className="font-bold text-primary">Every page mirrored horizontally</span>
                            ) : allV && !allH ? (
                              <span className="font-bold text-primary">Every page mirrored vertically</span>
                            ) : allH && allV ? (
                              <span className="font-bold text-primary">Every page mirrored both ways</span>
                            ) : (
                              <span className="font-medium text-muted-foreground">{flippedCount} page{flippedCount === 1 ? '' : 's'} queued for mirroring</span>
                            )}
                          </p>
                        </div>

                        {/* Clear all */}
                        <div className="py-4">
                          <button
                            type="button"
                            onClick={clearAllFlips}
                            disabled={isProcessing || flippedCount === 0}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-50 disabled:pointer-events-none transition-colors"
                          >
                            <Eraser className="h-3.5 w-3.5" /> Clear all flips
                          </button>
                        </div>

                      </div>
                    }
                    actionLabel="Flip PDF"
                    onAction={handleFlip}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || flippedCount === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : `${flippedCount} of ${numPages ?? '—'} page${(numPages ?? 0) === 1 ? '' : 's'} flipped`}
                  />
                  {shortcuts.modal}
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Flip PDF — desktop lg+ uses inline sidebar) ── */}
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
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
          src="/images/pdf-tools/pdf-flipper.webp"
          alt="Free online PDF flipper illustration showing a document page mirrored horizontally with flip arrows"
          ariaLabel="pdf-flipper illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList title='The Best Free PDF Flipper' sub='Mirror pages H or V, per page or all at once. No signup, no watermark, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps title='Flip a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList title='Flip PDFs for Every Job' sub='Iron-on transfers, crafts, bookbinding, and design reviews — mirror pages in seconds.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 7.4: DEEP GUIDE — sits ABOVE the Complete Guide */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-flipper/']} />

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to mirroring PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Flipper: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about mirroring PDF pages — horizontal vs vertical flips, why iron-on transfers need a mirrored print, and how the flip keeps your text sharp.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Flipper?</h3>
                <p>
                  A <strong>PDF flipper</strong> is a tool that mirrors pages in a PDF. A horizontal flip works like a reflection in a mirror: everything on the left of the page moves to the right, and everything on the right moves to the left. A vertical flip swaps top and bottom. The result is a new PDF file with the mirrored pages saved inside it.
                </p>
                <p>
                  This is different from rotating. When you rotate a page, the content stays the same — only its direction changes. When you flip a page, the content itself is mirrored, like looking at it from the back of the paper. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Flipper?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Two flip directions.</strong> Flip horizontally (H) to mirror left-right — the flip used for iron-on transfer paper. Flip vertically (V) to mirror top-bottom. Combine both on the same page if you need a 180-degree-style mirror.
                  </li>
                  <li>
                    <strong>All pages or one at a time.</strong> Use the Flip All buttons for a uniform mirror across the whole document, or click the H and V buttons on individual thumbnails to flip only those pages. The rest of the pages keep their original look.
                  </li>
                  <li>
                    <strong>Text stays sharp.</strong> The tool mirrors the page content with a math transform instead of turning pages into photos. Your text and drawings stay sharp vector content — zoom in and the letters stay clean.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Flip as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Flipping Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Flip PDF, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF and finds the pages you queued with the H and V buttons. Second, for each queued page, it copies the page content into a new page and applies a mirror matrix — a math rule that multiplies one direction by minus one, which is exactly what a mirror does. Third, it places the mirrored page at the same position in the file, so the page order never changes. Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, designs, or client work stay completely private — perfect for material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Flipper</h3>
                <p>Follow these four steps to flip a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. Thumbnails appear for the pages.
                  </li>
                  <li>
                    <strong>Pick a flip.</strong> Click the H button on a thumbnail to mirror that page left-right, or the V button to mirror it top-bottom. Click the same button again to undo. The thumbnail previews the flip instantly.
                  </li>
                  <li>
                    <strong>Or flip everything.</strong> Use the Flip All H and Flip All V buttons in the panel to mirror every page at once. Click Clear all flips to reset every queued flip.
                  </li>
                  <li>
                    <strong>Click Flip PDF.</strong> The tool rebuilds the queued pages with the mirror applied and saves the new PDF. Click Download to save the mirrored file. Open it in any viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Flipping</h3>
                <p>Here are three real jobs where a PDF flipper saves the day:</p>
                <ul>
                  <li>
                    <strong>Iron-on t-shirt transfer.</strong> A parent wants to print a birthday design on transfer paper. Transfer paper must be printed mirrored, so the design reads correctly after pressing onto the shirt. Drop the design PDF in, tap Flip All H, print on the transfer paper, and press. The design on the shirt reads the right way.
                  </li>
                  <li>
                    <strong>Fix a mirrored scan.</strong> A student scanned a worksheet with a phone app that saved the pages mirrored, so every word read backwards. Drop the PDF in, tap Flip All H, click Flip PDF. Every page reads correctly again.
                  </li>
                  <li>
                    <strong>Symmetrical craft card.</strong> A crafter designs a fold-out card where the inside pattern must mirror the cover across the fold. They flip the inside page vertically, print both on one sheet, and fold. Both halves line up perfectly.
                  </li>
                </ul>

                <h3>Who Uses a PDF Flipper? Jobs and Hobbies</h3>
                <p>Many people need mirrored pages. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Crafters and hobby makers.</strong> Iron-on transfers, stencils, decals, and shrink-plastic projects all need mirrored prints so the final product reads correctly.
                  </li>
                  <li>
                    <strong>Small printing shops.</strong> Shops flip customer artwork for transfer media, backside alignment prints, and special binding jobs without asking a designer to redo the file.
                  </li>
                  <li>
                    <strong>Teachers.</strong> Flipping worksheets is a quick way to make mirrored practice sheets, symmetry exercises, and classroom games.
                  </li>
                  <li>
                    <strong>Designers.</strong> Designers mirror a layout to review it with fresh eyes — flipped spacing problems jump out immediately. They also prepare mirrored art for print vendors.
                  </li>
                  <li>
                    <strong>Bookbinders.</strong> Binders check how a page will look on the reverse side of a sheet or mirrored in a spread before committing to a full print run.
                  </li>
                </ul>

                <h3>PDF Flipping Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about flipping PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Horizontal flip (H)</strong></dt>
                    <dd>A mirror across the vertical center line. Left becomes right and right becomes left. This is the flip used for iron-on transfer paper.</dd>
                  </div>
                  <div>
                    <dt><strong>Vertical flip (V)</strong></dt>
                    <dd>A mirror across the horizontal center line. Top becomes bottom and bottom becomes top. Text on the page appears upside down but not backwards.</dd>
                  </div>
                  <div>
                    <dt><strong>Mirror image</strong></dt>
                    <dd>The reversed copy you see when you hold something up to a mirror. Flipping a page horizontally produces a mirror image of it.</dd>
                  </div>
                  <div>
                    <dt><strong>Queued flip</strong></dt>
                    <dd>A flip you applied to a page thumbnail before saving. Queued pages show an H or V badge. Only queued pages are mirrored when you click Flip PDF.</dd>
                  </div>
                  <div>
                    <dt><strong>Vector content</strong></dt>
                    <dd>Text and drawings stored as math shapes instead of dots. Vector content stays sharp at any zoom level. The flipper keeps your pages vector, so quality never drops.</dd>
                  </div>
                  <div>
                    <dt><strong>Transfer paper</strong></dt>
                    <dd>Special printer paper used to press a design onto fabric. It must be printed mirrored, because the design flips again when it is pressed onto the shirt.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your flipped PDFs will come out right the first time:</p>
                <ul>
                  <li>
                    <strong>Use H for iron-on transfers.</strong> If your goal is a t-shirt or tote print, you almost always want the horizontal flip. Test with one page first, print it on plain paper, and hold it up to a mirror to confirm the result.
                  </li>
                  <li>
                    <strong>Preview the thumbnail before saving.</strong> The thumbnail shows the flip instantly. If the preview looks wrong, click the button again to undo — the thumbnail returns to normal.
                  </li>
                  <li>
                    <strong>Flip mixed documents page by page.</strong> If only some pages need mirroring, click H or V on just those thumbnails. Leave the rest untouched.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new mirrored copy — your source file stays untouched on your device. Keep both so you can fall back if the flip went the wrong way.
                  </li>
                  <li>
                    <strong>Print settings still matter.</strong> Some printers have their own &quot;mirror&quot; option. If you flipped the PDF yourself, turn the printer&apos;s mirror option OFF, or the page will be flipped twice and read backwards again.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most flip problems:</p>
                <ul>
                  <li>
                    <strong>Flipping when you meant to rotate.</strong> If a scanned page is sideways, you need the Rotator, not the Flipper. A flip mirrors the content; a rotate turns it upright. If your sideways page looks mirrored and sideways after a flip, undo and use the rotator instead.
                  </li>
                  <li>
                    <strong>Double-flipping with printer settings.</strong> If the printer also applies its own mirror, the two flips cancel and your transfer comes out backwards. Flip in one place only — either the PDF or the printer, never both.
                  </li>
                  <li>
                    <strong>Forgetting that V flip turns text upside down.</strong> A vertical flip is rarely what people want for text pages. It is mostly used for art and symmetrical layouts. For text, use H (mirror) or the Rotator.
                  </li>
                  <li>
                    <strong>Not checking the result.</strong> Open the flipped PDF in any viewer before you print or share it. If something looks wrong, you still have the original file to try again.
                  </li>
                </ul>

                <h3>PDF Flipper vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF flipper</strong> is the right tool when content needs to be mirrored — transfer prints, mirrored scans, craft layouts, and design reviews. It rebuilds the flipped pages, so text stays sharp vector content, but interactive parts like form fields and links on the flipped pages may not carry over.
                </p>
                <p>
                  A <strong>PDF rotator</strong> changes only the direction of pages — the content is untouched, so links, form fields, and annotations all survive. A <strong>PDF cropper</strong> trims the visible area of pages. Most users keep several tools around: the rotator for fixing orientation, the flipper for mirrored copies, and the cropper for trimming edges.
                </p>

                <h3>Ready to Flip Your PDF?</h3>
                <p>
                  You now know what a PDF flipper is, how mirroring works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, flip all pages at once or just the ones you need, and click Flip PDF. In a few seconds you will have a new PDF with the chosen pages mirrored. It is free, private, and runs fully inside your browser.
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-flipper/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Flip Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Mirror all pages or only the ones you pick — H or V, text stays sharp. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FlipHorizontal className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
