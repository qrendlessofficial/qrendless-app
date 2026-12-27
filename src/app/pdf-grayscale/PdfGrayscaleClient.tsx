'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import {
  Download,
  Zap,
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  Contrast,
  CheckCircle2,
  RotateCw,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'One Click to Gray', desc: 'Click "Convert to Grayscale" and every page is re-rendered in true gray — no colored headers, no tinted scans, no half-gray photos.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf.js and pdf-lib libraries do all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Contrast, title: 'Smaller Files', desc: 'Grayscale JPEGs are far smaller than color ones — a 20 MB color scan often shrinks to a few MB. Pick Standard, High, or Max quality to balance size and sharpness.', color: 'from-amber-600 to-amber-500' },
  { icon: Layers, title: 'Convert Only Some Pages', desc: 'Type pages like "1-5, 8" to gray out just part of the document. Pages you skip keep their original vector content — untouched, text still selectable.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileDown, name: 'Cheaper Printing', desc: 'Most print shops charge less for grayscale. Convert a color PDF before sending it so the bill stays small.' },
  { icon: Layers, name: 'Clean Scans', desc: 'Phone-scanned pages often have a gray or yellow tint. Convert to true gray so every page looks evenly scanned.' },
  { icon: Globe, name: 'E-Reader Reading', desc: 'E-ink devices show gray anyway. Convert first so photos and backgrounds stay readable on a Kindle or Kobo.' },
  { icon: Shield, name: 'Archival Copies', desc: 'Gray versions of color documents age well in archives — smaller files, no color drift, easy to batch.' },
  { icon: Contrast, name: 'B&W Forms', desc: 'Forms meant for black-and-white printers look better after a gray pass — no muddy color fills or faint color text.' },
  { icon: MousePointerClick, name: 'Newspaper-Style Docs', desc: 'Give reports or posters a classic monochrome look for print or a vintage-style release.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Quality & Pages', desc: 'Standard, High, or Max quality — and optionally limit conversion to specific pages like "1-5, 8". Skipped pages stay exactly as they were.' },
  { icon: FileDown, title: '3. Convert and Download', desc: 'Click "Convert to Grayscale". Each converted page is re-rendered in true gray at your chosen quality. Then click Download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF grayscale converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the grayscale converter work?', a: 'The tool loads your PDF in your browser with pdf.js, renders each chosen page at your chosen resolution, turns every pixel gray using standard luminance weights, and rebuilds the page with pdf-lib. Nothing is sent to a server.' },
  { q: 'Will my text still be selectable after converting?', a: 'Pages you convert become high-quality images, so their text is not selectable any more — the same trade-off professional desktop converters make. Pages you skip (leave out of the "Pages" field) keep their original text and vector content untouched.' },
  { q: 'Which quality should I pick?', a: 'Standard (about 120 DPI) is fine for text documents and gives the smallest files. High (about 150 DPI) suits scans with photos. Max (about 200 DPI) is for print — bigger file, sharpest result.' },
  { q: 'Why is the file smaller?', a: 'Grayscale images carry one channel instead of three, and JPEG compresses gray smoothly. Color scans typically shrink by 50-80% after conversion.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All conversion happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I convert only some pages?', a: 'Yes. Type the pages in the "Pages" field, like "1-5, 8". Converted pages become gray images; every other page is copied over unchanged with full quality.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parsePageList(input: string, max: number): number[] | null {
  const s = input.trim();
  if (!s) return null;
  const out = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    for (let n = lo; n <= hi; n += 1) {
      if (n >= 1 && n <= max) out.add(n);
    }
  }
  return out.size > 0 ? Array.from(out).sort((x, y) => x - y) : null;
}

type Quality = 'standard' | 'high' | 'max';
const QUALITY_META: Record<Quality, { dpi: number; jpeg: number; label: string }> = {
  standard: { dpi: 120, jpeg: 0.75, label: 'Standard (120 DPI, smallest)' },
  high: { dpi: 150, jpeg: 0.85, label: 'High (150 DPI, balanced)' },
  max: { dpi: 200, jpeg: 0.92, label: 'Max (200 DPI, print)' },
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfGrayscaleClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [grayPreview, setGrayPreview] = useState<'gray' | 'color'>('gray');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [pagesConverted, setPagesConverted] = useState(0);
  const [pagesAlreadyGray, setPagesAlreadyGray] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings
  const [quality, setQuality] = useState<Quality>('standard');
  const [format, setFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [pages, setPages] = useState('');

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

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

  const originalFile = files[0] ?? null;
  const q = QUALITY_META[quality];
  const scope = pages.trim() && pageCount > 0 ? parsePageList(pages, pageCount) : null;
  const convertCount = scope ? scope.length : pageCount;

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
    setPagesConverted(0);
    setPagesAlreadyGray(0);
  }, []);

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
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
      } catch {
        setPageCount(0);
      }
    })();
  }, [resetResult]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Engine: render → gray → rebuild ───────────────────────────────────────
  const handleConvert = useCallback(async () => {
    if (!originalFile || pageCount <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    setPagesConverted(0);
    setPagesAlreadyGray(0);
    try {
      const pdfjs = await loadPdfjs();
      const { PDFDocument } = await import('pdf-lib');
      setProgress(10);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const src = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const doc = await pdfjs.getDocument({ data: srcBytes.slice() }).promise;
      const total = doc.numPages;
      const scopeList = parsePageList(pages, total);
      const scopeSet = scopeList ? new Set(scopeList) : null;

      const out = await PDFDocument.create();
      const srcPages = src.getPages();
      const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';

      for (let i = 0; i < total; i += 1) {
        const pageNo = i + 1;
        if (scopeSet && !scopeSet.has(pageNo)) {
          // Keep original vector page untouched
          const [copied] = await out.copyPages(src, [i]);
          out.addPage(copied);
        } else {
          const page = await doc.getPage(pageNo);
          const base = page.getViewport({ scale: 1 });
          const scale = Math.max(0.5, Math.min(4, q.dpi / 72));
          const vp = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(vp.width));
          canvas.height = Math.max(1, Math.floor(vp.height));
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) throw new Error('Canvas blocked — try Chrome, Edge, or Firefox.');
          await page.render({ canvasContext: ctx, viewport: vp, canvas } as never).promise;
          // Manual luminance grayscale with PDFCraft's Rec. 601 luma weights
          // (the same standard device formula its Convert Colors and grayscale
          // printing use). Pages that hold no colour at all are kept untouched,
          // like PDFCraft's "nothing on those pages needed converting".
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          let hasColor = false;
          for (let p = 0; p < d.length; p += 4) {
            if (Math.abs(d[p] - d[p + 1]) > 2 || Math.abs(d[p + 1] - d[p + 2]) > 2 || Math.abs(d[p] - d[p + 2]) > 2) {
              hasColor = true;
              break;
            }
          }
          if (!hasColor) {
            // Already gray — copy the original vector page through unchanged.
            const [kept] = await out.copyPages(src, [i]);
            out.addPage(kept);
            setPagesAlreadyGray((v) => v + 1);
            page.cleanup();
            canvas.width = 0;
            canvas.height = 0;
            setProgress(10 + Math.round(((i + 1) / total) * 85));
            continue;
          }
          for (let p = 0; p < d.length; p += 4) {
            const g = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
            d[p] = g; d[p + 1] = g; d[p + 2] = g;
          }
          setPagesConverted((v) => v + 1);
          ctx.putImageData(imgData, 0, 0);
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, format === 'jpeg' ? q.jpeg : undefined));
          if (!blob) throw new Error('Could not encode page ' + pageNo + ' — try the PNG format.');
          const imgBytes = new Uint8Array(await blob.arrayBuffer());
          const embedded = format === 'jpeg'
            ? await out.embedJpg(imgBytes)
            : await out.embedPng(imgBytes);
          const newPage = out.addPage([base.width, base.height]);
          newPage.drawImage(embedded, { x: 0, y: 0, width: base.width, height: base.height });
          page.cleanup();
        }
        setProgress(10 + Math.round(((i + 1) / total) * 85));
      }

      const outBytes = await out.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-grayscale.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while converting to grayscale. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, pageCount, quality, format, pages, q]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'grayscale.pdf';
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
    resetResult();
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setPages('');
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || pageCount <= 0;
  const pagesValid = !pages.trim() || (scope !== null);

  // Shared desktop shortcuts: Ctrl+S / Ctrl+Enter fires the Convert CTA.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Grayscale PDF',
    handlers: { onSave: handleConvert },
  });

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Contrast className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Grayscale Converter"
            tagline="Turn any PDF black-and-white — every page re-rendered in true gray at print-ready quality. Convert all pages or just some, and shrink big color scans. 100% browser-based — your PDF never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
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
                  multiple={false}
                  buttonLabel="Select PDF"
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your grayscale PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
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
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Grayscale</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                    </div>
                    {(pagesConverted > 0 || pagesAlreadyGray > 0) && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground text-center">
                        {pagesConverted} page{pagesConverted === 1 ? '' : 's'} converted to gray
                        {pagesAlreadyGray > 0 ? ` · ${pagesAlreadyGray} page${pagesAlreadyGray === 1 ? '' : 's'} were already gray and stayed untouched` : ''}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-grayscale/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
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
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Convert to Grayscale"
                    icon={<Contrast className="h-5 w-5" />}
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
                    progress={isProcessing ? progress : null}
                    actionLabel="Convert to Grayscale"
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={pageCount > 0 ? `${convertCount} of ${pageCount} pages will be converted.` : undefined}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto">
                        {/* Live page preview — toggle Color vs grayscale result (same-to-same chrome) */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            grayFilter={grayPreview === 'gray'}
                            captionText={grayPreview === 'gray' ? 'Preview — grayscale result' : 'Preview — original color'}
                            hint="Converted pages become images."
                            ariaLabel="Page preview of the PDF"
                          />
                        </div>
                        {/* Color / Gray toggle + compact file card */}
                        <div className="shrink-0 max-w-md mx-auto w-full px-1 pb-1 space-y-2">
                          <div className="flex items-center justify-center">
                            <PdfPillSelect<'color' | 'gray'>
                              value={grayPreview}
                              onChange={(v) => setGrayPreview(v)}
                              options={[
                                { value: 'color', label: 'Original color' },
                                { value: 'gray', label: 'Grayscale result' },
                              ]}
                            />
                          </div>
                          <div className="rounded border border-border/60 bg-card p-3">
                            <div className="flex items-center gap-2">
                              <Contrast className="h-5 w-5 text-primary shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">{formatBytes(originalFile.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        <div>
                          <div className="text-xs font-bold text-foreground mb-1">Quality</div>
                          <PdfPillSelect<Quality>
                            value={quality}
                            onChange={(v) => setQuality(v)}
                            options={Object.entries(QUALITY_META).map(([k, v]) => ({ value: k as Quality, label: v.label }))}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Higher quality = sharper text, bigger file.</p>
                        </div>

                        <div>
                          <div className="text-xs font-bold text-foreground mb-1">Image format</div>
                          <PdfPillSelect<'jpeg' | 'png'>
                            value={format}
                            onChange={(v) => setFormat(v)}
                            options={[
                              { value: 'jpeg', label: 'JPEG (much smaller)' },
                              { value: 'png', label: 'PNG (lossless)' },
                            ]}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1" htmlFor="gs-pages">Pages (optional)</label>
                          <Input
                            id="gs-pages"
                            value={pages}
                            onChange={(e) => setPages(e.target.value)}
                            placeholder={pageCount > 0 ? `All ${pageCount} pages — or type like 1-5, 8` : 'All pages — or type like 1-5, 8'}
                            className="h-9 text-sm"
                          />
                          {pages.trim() && pageCount > 0 && (
                            <p className={'text-[11px] mt-1 ' + (pagesValid ? 'text-muted-foreground' : 'text-red-500')}>
                              {pagesValid
                                ? `${convertCount} page${convertCount === 1 ? '' : 's'} will be converted; ${pageCount - convertCount} stay untouched.`
                                : `Invalid page range — this PDF has ${pageCount} pages.`}
                            </p>
                          )}
                        </div>

                      </div>
                    }
                  />
                  {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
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
                  {shortcuts.modal}
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="The Best Free PDF Grayscale Converter" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps to Black & White" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Converts PDFs to Grayscale?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-grayscale/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Go Black & White?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. True gray, per-page scope, smaller files. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Contrast className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-print/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Print Prep</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-grayscale/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
