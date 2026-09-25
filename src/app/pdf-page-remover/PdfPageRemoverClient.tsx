'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  Trash2,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  FileType,
  FileImage,
  Check,
  X,
  RotateCcw,
  RotateCw,
  CheckCircle2,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Trash2, label: 'Click to Remove', detail: 'Tap pages to delete' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Page Thumbnails', detail: 'See every page first' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Removal', desc: 'Click the pages you want gone, hit Remove, download the trimmed PDF in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Eye, title: 'See Thumbnails First', desc: 'Every page shows up as a small preview after upload. You know exactly which page is which before you delete anything.', color: 'from-amber-600 to-amber-500' },
  { icon: Trash2, title: 'Delete Any Page', desc: 'Remove the cover page, the last page, the blank pages, or a middle page. One click each. The tool keeps the rest in order.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileDown, name: 'Remove Blank Pages', desc: 'Some PDFs from scanners or printers have blank pages between sections. Delete the blanks so the file reads clean.' },
  { icon: Trash2, name: 'Drop the Cover Page', desc: 'A report has a heavy cover page you do not need. Remove just that page and keep the rest of the document.' },
  { icon: FileDown, name: 'Trim the Last Page', desc: 'The last page is a signature page or a thank-you note you do not need. Delete it in one click.' },
  { icon: Smartphone, name: 'Cut Mobile Uploads', desc: 'A PDF you got on your phone has extra pages of ads or notices. Remove those pages before you forward it.' },
  { icon: Boxes, name: 'Clean Up Slide Decks', desc: 'Exported slides often have a title slide and an end slide you do not want. Delete both with two clicks.' },
  { icon: FileType, name: 'Share a Subset', desc: 'A long PDF has the pages you want plus pages you do not. Remove the extras and share a clean, focused PDF.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails of every page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Click Pages to Remove', desc: 'Tap each thumbnail you want to delete. A red badge shows how many pages you marked. Keep at least one page.' },
  { icon: FileDown, title: '3. Remove and Download', desc: 'Click "Remove Pages". The tool saves a new PDF without the pages you picked. Then click "Download" to save the trimmed PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page remover free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Delete pages from one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page remover work?', a: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. You see thumbnails of every page. You click the pages you want to delete. When you click Remove Pages, the tool calls pdfDoc.removePage(index) for each page you picked, then saves the new PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page removal happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I delete more than one page at a time?', a: 'Yes. You can click as many pages as you want. The tool will remove every page you marked, all in one pass. The remaining pages keep their original order.' },
  { q: 'What happens if I mark every page for removal?', a: 'A PDF must have at least one page. If you mark every page, the tool will warn you and stop. Pick at least one page to keep, then click Remove Pages again.' },
  { q: 'Are the deleted pages really gone?', a: 'Yes. The new PDF you download is a fresh file that does not contain the pages you removed. Your original file is never changed — if you want a page back, just upload the original PDF again.' },
  { q: 'Will deleting pages reduce the file size?', a: 'Usually yes. Pages you remove also remove their text, images, and resources. A PDF with fewer pages is almost always smaller than the same PDF with more pages.' },
  { q: 'Can I delete pages from a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then delete pages from that copy here.' },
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
  pageNum: number; // 1-based page number in the source PDF
}

// Cap how many thumbnails we render (more is slow on big PDFs).
const MAX_THUMBS = 30;

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageRemoverClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [removeSet, setRemoveSet] = useState<Set<number>>(new Set());
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Add files (bulk support — accept multiple, tool processes first PDF) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    const file = pdfs[0];
    setError(null);
    setIsReading(true);
    setIsGeneratingThumbs(false);
    setIsProcessing(false);
    // clear previous
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setThumbs([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setRemoveSet(new Set());
    setFiles([file]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        setNumPages(pdf.numPages);
        setIsReading(false);
        setIsGeneratingThumbs(true);
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newThumbs: Thumb[] = [];
        for (let i = 1; i <= total; i++) {
          const page = await pdf.getPage(i);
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
          if (blob) {
            const url = URL.createObjectURL(blob);
            newThumbs.push({ url, pageNum: i });
          }
          try { await page.cleanup(); } catch { /* ignore */ }
          setThumbs([...newThumbs]);
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      } catch {
        setError('Could not read that PDF. It may be damaged or password-protected.');
        setFiles([]);
        setNumPages(null);
        setThumbs([]);
      } finally {
        setIsReading(false);
        setIsGeneratingThumbs(false);
      }
    })();
  }, []);

  // ─── File input + drag/drop + paste handlers ───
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

  // ─── Toggle a page in the remove set ───
  const togglePage = useCallback((pageNum: number) => {
    setRemoveSet((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  const selectAllVisible = useCallback(() => {
    setRemoveSet((prev) => {
      const next = new Set(prev);
      thumbs.forEach((t) => next.add(t.pageNum));
      return next;
    });
  }, [thumbs]);

  const clearSelection = useCallback(() => {
    setRemoveSet(new Set());
  }, []);

  // ─── Remove pages: use pdf-lib to drop selected indices ───
  const handleRemove = useCallback(async () => {
    if (!originalFile || !numPages) return;
    if (removeSet.size === 0) {
      setError('Click at least one page thumbnail to mark it for removal.');
      return;
    }
    if (removeSet.size >= numPages) {
      setError('A PDF must keep at least one page. Uncheck at least one page, then try again.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(20);
      const bytes = await originalFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(50);
      const indices = Array.from(removeSet).map((p) => p - 1).sort((a, b) => b - a);
      for (const idx of indices) {
        if (idx >= 0 && idx < pdfDoc.getPageCount()) {
          pdfDoc.removePage(idx);
        }
      }
      setProgress(80);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while removing pages. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not remove pages from that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, numPages, removeSet]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-pages-removed.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([]);
    setNumPages(null);
    setThumbs([]);
    setRemoveSet(new Set());
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setError(null);
    setIsProcessing(false);
    setIsReading(false);
  }, []);

  const remainingCount = (numPages ?? 0) - removeSet.size;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 sm:mb-4">
                <Trash2 className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Delete pages
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Remove pages from a PDF in your browser. See every page as a thumbnail, click the ones you don't want, download the trimmed PDF. 100% browser-based.
              </p>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/60 bg-card'}`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    aria-label="Upload a PDF: click, drag and drop, or paste from clipboard"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      multiple
                      onChange={handleFileInput}
                      className="hidden"
                    />
                    <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                      {isReading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">
                      {dragOver ? 'Drop your PDF here' : 'Drop PDF files here'}
                    </h3>
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="rounded-full px-6 py-2.5 h-auto"
                    >
                      <UploadCloud className="h-4 w-4" /> Select PDF files
                    </Button>
                    <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
                      100% browser-based · No upload to server
                    </p>
                    {error && (
                      <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (post-process — unchanged from prior audit) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your trimmed PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {removeSet.size} page{removeSet.size === 1 ? '' : 's'} removed · {remainingCount} page{remainingCount === 1 ? '' : 's'} left · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-emerald-500/20">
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
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-page-remover/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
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
                    title="Delete Pages"
                    icon={<Trash2 className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {thumbs.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center py-12 text-muted-foreground">
                            {isGeneratingThumbs ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                              </div>
                            ) : (
                              <span className="text-xs">No thumbnails.</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex-1 grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 content-start">
                            {thumbs.map((t) => {
                              const selected = removeSet.has(t.pageNum);
                              return (
                                <button
                                  key={t.pageNum}
                                  type="button"
                                  onClick={() => togglePage(t.pageNum)}
                                  aria-pressed={selected}
                                  aria-label={`Page ${t.pageNum}${selected ? ' (marked for removal)' : ''}`}
                                  className={`text-center group rounded-lg p-1 transition-all border-2 ${selected ? 'border-destructive bg-destructive/10' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                >
                                  <div className="relative aspect-[3/4] bg-muted/30 rounded-md overflow-hidden border border-border/40 flex items-center justify-center p-1">
                                    <img src={t.url} alt={`Page ${t.pageNum}`} className="max-w-full max-h-full object-contain" />
                                    {/* Page number badge (top-left) */}
                                    <span className={`absolute top-1 left-1 inline-flex h-5 min-w-5 px-1 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${selected ? 'bg-destructive text-white' : 'bg-black/60 text-white'}`}>
                                      {t.pageNum}
                                    </span>
                                    {/* X / Undo button (top-right) */}
                                    <span className={`absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-white text-[10px] font-bold transition-all ${selected ? 'bg-destructive' : 'bg-black/40 opacity-0 group-hover:opacity-100'}`}>
                                      {selected ? <RotateCcw className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                    </span>
                                    {/* Destructive overlay (when marked) */}
                                    {selected && (
                                      <div className="absolute inset-0 bg-destructive/20 flex items-center justify-center">
                                        <span className="text-[9px] font-bold text-destructive bg-white/90 dark:bg-slate-900/90 px-1.5 py-0.5 rounded">REMOVED</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className={`text-[10px] mt-1 font-semibold ${selected ? 'text-destructive line-through' : 'text-foreground'}`}>
                                    Page {t.pageNum}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {numPages && numPages > MAX_THUMBS && (
                          <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed text-center">
                            Showing first {MAX_THUMBS} of {numPages} pages. To remove pages past page {MAX_THUMBS}, split the PDF first or use the PDF Splitter to pick the exact range.
                          </p>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Informational always-selected button row: live summary (compressor visual pattern) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Marked for removal</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">
                              <span className="tabular-nums font-bold text-foreground">{removeSet.size}</span>
                              <span className="text-muted-foreground"> of </span>
                              <span className="tabular-nums font-bold text-foreground">{numPages ?? '—'}</span>
                              <span className="text-muted-foreground"> page{(numPages ?? 0) === 1 ? '' : 's'} marked</span>
                            </p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        {/* Informational always-selected button row: how to use */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Click to mark</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Tap a thumbnail to mark it for removal. Tap again to undo. The result keeps the unmarked pages in order.</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        {/* Quick actions — outline buttons */}
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={selectAllVisible}
                              disabled={isProcessing || thumbs.length === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <Check className="h-3.5 w-3.5" /> Mark all visible
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={clearSelection}
                              disabled={isProcessing || removeSet.size === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <X className="h-3.5 w-3.5" /> Clear ({removeSet.size})
                            </Button>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel={removeSet.size > 0 ? `Delete ${removeSet.size} page${removeSet.size === 1 ? '' : 's'}` : 'Delete Pages'}
                    onAction={handleRemove}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionDisabled={!numPages || removeSet.size === 0 || removeSet.size >= (numPages ?? 1)}
                    actionHint={numPages ? `${originalFile.name} · ${numPages} page${numPages === 1 ? '' : 's'} in source · ${formatBytes(originalSize)} · Result keeps ${remainingCount} page${remainingCount === 1 ? '' : 's'}.` : 'Reading PDF…'}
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

        {!originalFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Page Remover
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Live thumbnails, one-click remove, instant download. No signup, no watermark, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Remove Pages in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Trim PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blank pages to cover pages to mobile uploads — delete pages the easy way.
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
            SECTION 6.5: RELATED PDF TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related PDF Tools</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                More Free PDF Tools
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                All free, all browser-based. Pick the right tool for the job.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <a href="/pdf-page-reorder/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Reorder</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Drag to rearrange</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split a PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages to images</p>
                  </CardContent>
                </Card>
              </a>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Delete Some Pages?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Click the pages you want gone. Download the trimmed PDF. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Trash2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
