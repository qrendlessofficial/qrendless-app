'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Crop,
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
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("4-Side Crop", "100% Browser-Based", "No Sign-up Needed",
// "Permanent Crop") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Cropping', desc: 'pdf-lib sets the crop box on every page in seconds. Pick margins, click crop, download. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the cropping inside your browser. No uploads, no tracking, no server copy.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Crop, title: 'Points or Percent', desc: 'Pick margins in points (precise) or percent (relative to page size). Set top, bottom, left, and right separately for total control.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Crop PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Trim White Space', desc: 'PDFs with extra margins around the text look messy. Crop the white space so the content fills the page.' },
  { icon: Eye, name: 'Hide Borders', desc: 'Remove page headers, footers, or watermarks by cropping the top or bottom of each page. The hidden area stays in the file but is not shown.' },
  { icon: Smartphone, name: 'Mobile Reading', desc: 'Crop wide PDFs to a narrower column so they fit a phone screen better. Get a cleaner reading experience on mobile.' },
  { icon: Boxes, name: 'Print Booklets', desc: 'Trim PDF pages to a target size before printing booklets or leaflets. Get the exact page size you need for your printer.' },
  { icon: FileDown, name: 'Slide Decks', desc: 'Crop PDF pages to fit slide dimensions. Drop the cropped PDF into a slide as a clean, full-bleed picture.' },
  { icon: Crop, name: 'Focus Content', desc: 'Crop to a specific zone of a large page to highlight a chart, table, or diagram. Get just the part you need.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Set Crop Margins', desc: 'Choose points or percent. Enter margins for top, bottom, left, and right. Pick "all pages" or "specific pages" with a list like "1, 3, 5-7".' },
  { icon: FileDown, title: '3. Crop and Download', desc: 'Click "Crop PDF". The new file is built on your device using pdf-lib. When done, click "Download PDF" to save it.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF crop tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Crop one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF crop tool work?', a: 'The tool loads your PDF inside your browser using pdf-lib. You set margins for top, bottom, left, and right (in points or percent). The tool then sets the crop box on each page you pick. The crop box tells the PDF viewer which part of the page to show. The crop is saved permanently inside the PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All cropping happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What is the difference between points and percent?', a: 'Points (pt) are absolute units — 1 point is about 1/72 of an inch. Use points when you want a precise cut (e.g. trim 50 points from each side). Percent (%) is relative to the page size — 10% off the top of an 800-point-tall page trims 80 points. Use percent when you want the same fraction on every page even if pages have different sizes.' },
  { q: 'Can I crop only some pages?', a: 'Yes. Pick "Specific pages" and type a list like "1, 3, 5-7". Page numbers start at 1. Commas list single pages and dashes give a range. Every page you list gets the crop applied. The rest keep their original size.' },
  { q: 'Is the crop permanent?', a: 'Yes. The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any PDF viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.' },
  { q: 'Does cropping delete the cropped-out content?', a: 'No. Cropping only changes the crop box — the visible area of each page. The original content is still inside the PDF, just hidden from view. To remove the hidden content fully (and reduce file size), use the PDF Compressor tool after cropping. Some advanced viewers may show the hidden area if the user disables the crop box.' },
  { q: 'What if I crop too much and cut off important content?', a: 'Just upload the original PDF again and use smaller margins. The tool always works on the original file you upload, so you can start over any time. It never modifies the file you pick — it builds a new cropped copy and lets you download that.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Unit = 'pt' | 'percent';
type ApplyMode = 'all' | 'specific';

interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface PageDims {
  pageNumber: number;
  width: number;
  height: number;
  willCrop: boolean;
  newWidth: number;
  newHeight: number;
}

// Parse a page range string like "1, 3, 5-7" into a Set of 1-based page numbers.
function parsePageRange(input: string, total: number): Set<number> {
  const result = new Set<number>();
  if (!input.trim()) return result;
  const parts = input.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const dash = trimmed.indexOf('-');
    if (dash >= 0) {
      const aStr = trimmed.slice(0, dash).trim();
      const bStr = trimmed.slice(dash + 1).trim();
      const a = parseInt(aStr, 10);
      const b = parseInt(bStr, 10);
      if (!isNaN(a) && !isNaN(b)) {
        const lo = Math.max(1, Math.min(a, b));
        const hi = Math.min(total, Math.max(a, b));
        for (let i = lo; i <= hi; i++) result.add(i);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= total) result.add(n);
    }
  }
  return result;
}

function clampNumber(v: number, min: number, max: number): number {
  if (isNaN(v) || v < min) return min;
  if (v > max) return max;
  return v;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfCropClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [unit, setUnit] = useState<Unit>('pt');
  const [margins, setMargins] = useState<Margins>({ top: 0, bottom: 0, left: 0, right: 0 });
  const [applyMode, setApplyMode] = useState<ApplyMode>('all');
  const [pageRange, setPageRange] = useState<string>('');
  const [pageDims, setPageDims] = useState<PageDims[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    };
  }, []);

  // ─── Add files (bulk support — append to array) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setProgress(0);
    setProgressLabel('');
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    setPageDims([]);
    setIsReading(false);
    if (pdfBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(pdfBlobUrlRef.current);
      pdfBlobUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Load the first PDF: read page count + dims (for crop preview) ───
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    setIsReading(true);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await originalFile.arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (cancelled) return;
        const total = doc.getPageCount();
        setPageCount(total);
        const dims: PageDims[] = [];
        const previewCount = Math.min(total, 30);
        for (let i = 0; i < previewCount; i++) {
          const page = doc.getPage(i);
          const mb = page.getMediaBox();
          dims.push({
            pageNumber: i + 1,
            width: mb.width,
            height: mb.height,
            willCrop: false,
            newWidth: mb.width,
            newHeight: mb.height,
          });
        }
        setPageDims(dims);
      } catch {
        if (!cancelled) {
          setError('Could not read that PDF. It may be damaged or password-protected.');
        }
      } finally {
        if (!cancelled) setIsReading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile]);

  // ─── Render first page of EACH uploaded PDF to its own canvas ───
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

  // ─── Compute new dimensions for preview ───
  const computeDims = useCallback(
    (dim: { width: number; height: number; pageNumber: number }): { newWidth: number; newHeight: number; willCrop: boolean } => {
      let mt = margins.top, mb = margins.bottom, ml = margins.left, mr = margins.right;
      if (unit === 'percent') {
        mt = (mt / 100) * dim.height;
        mb = (mb / 100) * dim.height;
        ml = (ml / 100) * dim.width;
        mr = (mr / 100) * dim.width;
      }
      mt = clampNumber(mt, 0, dim.height / 2);
      mb = clampNumber(mb, 0, dim.height / 2);
      ml = clampNumber(ml, 0, dim.width / 2);
      mr = clampNumber(mr, 0, dim.width / 2);
      const newWidth = dim.width - ml - mr;
      const newHeight = dim.height - mt - mb;
      const willCrop = newWidth < dim.width || newHeight < dim.height;
      return { newWidth, newHeight, willCrop };
    },
    [margins, unit]
  );

  // Update the willCrop / new dims preview whenever inputs change.
  useEffect(() => {
    if (!originalFile || !pageCount || pageDims.length === 0) return;
    const target = new Set<number>();
    if (applyMode === 'all') {
      for (let i = 1; i <= pageCount; i++) target.add(i);
    } else {
      const parsed = parsePageRange(pageRange, pageCount);
      parsed.forEach((p) => target.add(p));
    }
    setPageDims((prev) =>
      prev.map((d) => {
        const { newWidth, newHeight, willCrop } = computeDims({ width: d.width, height: d.height, pageNumber: d.pageNumber });
        const isTarget = target.has(d.pageNumber);
        return { ...d, willCrop: isTarget && willCrop, newWidth: isTarget ? newWidth : d.width, newHeight: isTarget ? newHeight : d.height };
      })
    );
  }, [margins, unit, applyMode, pageRange, originalFile, pageCount, pageDims.length, computeDims]);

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

  // ─── Crop handler ───
  const handleCrop = useCallback(async () => {
    if (!originalFile || !pageCount) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await originalFile.arrayBuffer();
      const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
      const total = doc.getPageCount();
      const target = applyMode === 'all'
        ? new Set(Array.from({ length: total }, (_, i) => i + 1))
        : parsePageRange(pageRange, total);
      if (target.size === 0) {
        setError('No pages match the range you typed. Try "1, 3, 5-7" (page numbers start at 1).');
        setIsProcessing(false);
        return;
      }
      setProgressLabel('Cropping pages...');
      let done = 0;
      for (let i = 0; i < total; i++) {
        const pageNum = i + 1;
        if (target.has(pageNum)) {
          const page = doc.getPage(i);
          const mb = page.getMediaBox();
          let mt = margins.top, mbb = margins.bottom, ml = margins.left, mr = margins.right;
          if (unit === 'percent') {
            mt = (mt / 100) * mb.height;
            mbb = (mbb / 100) * mb.height;
            ml = (ml / 100) * mb.width;
            mr = (mr / 100) * mb.width;
          }
          mt = clampNumber(mt, 0, mb.height / 2);
          mbb = clampNumber(mbb, 0, mb.height / 2);
          ml = clampNumber(ml, 0, mb.width / 2);
          mr = clampNumber(mr, 0, mb.width / 2);
          const newX = mb.x + ml;
          const newY = mb.y + mbb;
          const newW = mb.width - ml - mr;
          const newH = mb.height - mt - mbb;
          page.setCropBox(newX, newY, newW, newH);
        }
        done++;
        setProgress(Math.round((done / total) * 90));
      }
      setProgressLabel('Saving PDF...');
      const bytes = await doc.save({ useObjectStreams: true });
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      pdfBlobUrlRef.current = url;
      setPdfBlobUrl(url);
      setPdfSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while cropping. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, pageCount, applyMode, pageRange, margins, unit]);

  // ─── Download ───
  const handleDownload = useCallback(() => {
    if (!pdfBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-cropped.pdf`;
    link.href = pdfBlobUrl;
    link.click();
  }, [pdfBlobUrl, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    pdfBlobUrlRef.current = null;
    setFiles([]);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setMargins({ top: 0, bottom: 0, left: 0, right: 0 });
    setApplyMode('all');
    setPageRange('');
    setPageDims([]);
    setPageCount(null);
    setIsProcessing(false);
    setIsReading(false);
    setPreviewRotation(0);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const marginFields: { key: keyof Margins; label: string; placeholder: string }[] = [
    { key: 'top', label: 'Top', placeholder: '0' },
    { key: 'right', label: 'Right', placeholder: '0' },
    { key: 'bottom', label: 'Bottom', placeholder: '0' },
    { key: 'left', label: 'Left', placeholder: '0' },
  ];

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Crop className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Crop Tool"
            tagline="Trim margins from every page or specific pages. Crop in points or percent. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual PDF Crop UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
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
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : pdfBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your cropped PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {pageCount ? `${pageCount} page${pageCount === 1 ? '' : 's'}` : ''} · {formatBytes(pdfSize)}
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
                  <PdfToolNavRail activeHref="/pdf-crop/" />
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
                    title="Crop PDF"
                    icon={<Crop className="h-5 w-5" />}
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
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-indigo-100 dark:border-slate-700">
                              <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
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
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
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
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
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
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-red-500"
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
                        {/* Unit button rows — bordered section (compressor pattern) */}
                        {([
                          { value: 'pt' as const, title: 'Points (pt)', subtitle: '1 point = 1/72 inch. Use for precise cuts.' },
                          { value: 'percent' as const, title: 'Percent (%)', subtitle: 'Relative to each page size — same fraction on every page.' },
                        ]).map((opt) => {
                          const active = unit === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setUnit(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}

                        {/* 4 margin inputs in 2x2 grid (Top / Right / Bottom / Left) — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Margins</span>
                          <div className="grid grid-cols-2 gap-2.5">
                            {marginFields.map((f) => (
                              <div key={f.key}>
                                <span className="text-[10px] font-semibold text-muted-foreground block mb-1">{f.label}</span>
                                <div className="relative">
                                  <input
                                    type="number"
                                    min={0}
                                    max={unit === 'percent' ? 50 : 5000}
                                    step={unit === 'percent' ? 1 : 5}
                                    value={margins[f.key] || ''}
                                    onChange={(e) => {
                                      const v = e.target.value === '' ? 0 : parseFloat(e.target.value);
                                      setMargins((prev) => ({ ...prev, [f.key]: isNaN(v) ? 0 : v }));
                                    }}
                                    placeholder={f.placeholder}
                                    inputMode="decimal"
                                    className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 pr-8 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                                    aria-label={`${f.label} margin`}
                                  />
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/70">
                                    {unit === 'percent' ? '%' : 'pt'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Apply to button rows — bordered section */}
                        {([
                          { value: 'all' as const, title: `All ${pageCount ?? ''} pages`, subtitle: 'Apply the crop to every page in the PDF.' },
                          { value: 'specific' as const, title: 'Specific pages', subtitle: 'Type a list like "1, 3, 5-7". The rest keep their original size.' },
                        ]).map((opt) => {
                          const active = applyMode === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setApplyMode(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {applyMode === 'specific' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="crop-page-range" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Page range</label>
                            <input
                              id="crop-page-range"
                              type="text"
                              value={pageRange}
                              onChange={(e) => setPageRange(e.target.value)}
                              placeholder="e.g. 1, 3, 5-7"
                              spellCheck={false}
                              className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                              aria-label="Page range to crop"
                            />
                            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                              Page numbers start at 1. Commas list pages, dashes give a range.
                            </p>
                          </div>
                        )}

                        {/* Page dimensions preview — bordered section (preserved) */}
                        {pageDims.length > 0 && (
                          <div className="py-4 px-3 -mx-1">
                            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">
                                  Page Dimensions
                                </span>
                                <span className="text-[10px] sm:text-xs text-muted-foreground">
                                  {pageDims.length < (pageCount ?? 0)
                                    ? `Preview of first ${pageDims.length} page${pageDims.length === 1 ? '' : 's'} of ${pageCount}`
                                    : `${pageDims.length} page${pageDims.length === 1 ? '' : 's'}`}
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                              {pageDims.map((d) => {
                                const cropped = d.willCrop;
                                return (
                                  <div
                                    key={d.pageNumber}
                                    className={`rounded-lg border p-3 text-[11px] sm:text-xs transition-colors ${cropped ? 'border-primary/50 bg-primary/5' : 'border-border/40 bg-muted/20'}`}
                                  >
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="font-semibold text-foreground">Page {d.pageNumber}</span>
                                      {cropped ? (
                                        <span className="inline-flex items-center gap-1 text-[10px] text-primary font-semibold">
                                          <Crop className="h-3 w-3" /> Will crop
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/70 font-semibold">
                                          Unchanged
                                        </span>
                                      )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:text-[11px]">
                                      <div>
                                        <div className="text-muted-foreground/70">Before</div>
                                        <div className="tabular-nums text-foreground/80">{d.width.toFixed(0)} × {d.height.toFixed(0)} pt</div>
                                      </div>
                                      <div>
                                        <div className="text-muted-foreground/70">After</div>
                                        <div className={`tabular-nums ${cropped ? 'text-primary font-semibold' : 'text-foreground/80'}`}>
                                          {d.newWidth.toFixed(0)} × {d.newHeight.toFixed(0)} pt
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            {pageDims.length < (pageCount ?? 0) && (
                              <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground">
                                Showing the first {pageDims.length} page{pageDims.length === 1 ? '' : 's'}. The crop will be applied to all matching pages when you click "Crop PDF".
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    }
                    actionLabel="Crop PDF"
                    onAction={handleCrop}
                    isProcessing={isProcessing}
                    actionDisabled={!pageCount}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Margins trim from each side. Crop sets the PDF CropBox — some viewers may still show the original page area until the file is re-saved by another tool.'}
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Why Pick Our PDF Crop Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Four-side crop, real privacy, point or percent units, works anywhere. No signup, no watermark, no limits. 100% browser-based.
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
                Crop a PDF in 3 Steps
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
                Crop PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From trimming white space to printing booklets — crop any PDF fast.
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to cropping PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Cropper: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about cropping PDF pages — margins in points or percent, all-pages or specific-pages, and how to keep the result permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Cropper?</h3>
                <p>
                  A <strong>PDF cropper</strong> is a tool that trims the visible area of one or more pages in a PDF. Instead of opening the PDF in an editor, drawing a crop rectangle on each page, and re-exporting, you drop the file onto the tool, type margin values for top, bottom, left, and right, pick which pages to crop, click one button, and get back a new PDF with the chosen pages cropped to the new size.
                </p>
                <p>
                  Think of it as a paper trimmer for digital pages. You tell the tool how much to cut from each edge — 50 points off the top, 10 percent off the sides — and it sets a crop box on every page you choose. The change is saved permanently inside the PDF, so the cropped result opens the same way in any viewer. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Cropper?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Margins in points or percent.</strong> Type absolute margins in points (1 point is about 1/72 of an inch) for precise cuts, or use percent (10 percent off the top of any page size) for cuts that scale with page dimensions. Switch with one click.
                  </li>
                  <li>
                    <strong>Crop all pages or specific pages.</strong> Pick All Pages for a uniform trim across the whole document, or pick Specific Pages and type a list like 1, 3, 5-7 to crop only those. The rest of the pages keep their original size.
                  </li>
                  <li>
                    <strong>Permanent change.</strong> The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Crop as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Cropping Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Crop &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the page sizes. Second, it converts your margin values — points stay as points, percent becomes a fraction of the page width or height. Third, for every page you picked, it sets the crop box to (left, bottom, width minus left and right, height minus top and bottom). Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, financial statements, medical records, or client work stay completely private — perfect for sensitive documents you cannot send to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Cropper</h3>
                <p>Follow these five steps to crop a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and original sizes appear in the panel below.
                  </li>
                  <li>
                    <strong>Set the margins.</strong> Type values for Top, Bottom, Left, and Right. Use small numbers first (20 points or 5 percent) and check the result before going bigger. You can always re-crop with smaller margins if you cut too much.
                  </li>
                  <li>
                    <strong>Pick the unit.</strong> Switch between Points (absolute, precise) and Percent (relative, scales with page size). For pages of mixed sizes, Percent keeps the same fraction on every page.
                  </li>
                  <li>
                    <strong>Choose the page range.</strong> Pick All Pages for a uniform trim, or Specific Pages and type a list like 1, 3, 5-7. Every page in the list gets the crop applied. The rest keep their original size.
                  </li>
                  <li>
                    <strong>Click Crop &amp; Download.</strong> The tool sets the crop box on the chosen pages in your browser, saves the new PDF, and offers it for download. Open it in any PDF viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Cropping</h3>
                <p>Here are three real jobs where a PDF cropper saves the day:</p>
                <ul>
                  <li>
                    <strong>Trim unwanted margins from a scanned book.</strong> A student scanned a 300-page book and every page has a 1-inch black border from the scanner glass. Drop it in, switch to Percent, set 8 percent on every side, pick All Pages, click Crop &amp; Download. The black borders are gone.
                  </li>
                  <li>
                    <strong>Crop headers and footers from a report.</strong> A consultant has a 50-page report with the company logo and page number on every page, and the client wants a clean copy. Drop it in, switch to Points, set 60 points on Top and 50 points on Bottom, pick All Pages, click Crop &amp; Download. The headers and footers are gone.
                  </li>
                  <li>
                    <strong>Tighten a presentation handout.</strong> A speaker has a slide deck exported as PDF with huge white borders around every slide. Drop it in, switch to Percent, set 10 percent on every side, pick All Pages, click Crop &amp; Download. The slides fill the page edge to edge.
                  </li>
                </ul>

                <h3>Who Uses a PDF Cropper? Industries and Roles</h3>
                <p>Many people need to trim PDF pages. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Print and design — bleed and trim.</strong> Print shops and designers crop PDFs to the final trim size after bleed is added, removing the bleed area before proofing or printing.
                  </li>
                  <li>
                    <strong>Education — scanned books and notes.</strong> Students and teachers crop scanned textbooks, lecture notes, and handouts to remove black borders from the scanner glass or to focus on a single column.
                  </li>
                  <li>
                    <strong>Office workers — clean reports.</strong> Knowledge workers crop headers, footers, and watermarks from internal reports before sharing with clients or external partners.
                  </li>
                  <li>
                    <strong>Legal — exhibit cleanup.</strong> Paralegals crop scanned exhibits to remove borders, hole-punch marks, or stray marks before filing with the court.
                  </li>
                  <li>
                    <strong>Real estate — listing photos.</strong> Agents crop listing PDFs and floor plans to remove white space and margins, so the photo or plan fills the page when printed or emailed.
                  </li>
                </ul>

                <h3>PDF Cropper Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about cropping PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Crop Box</strong></dt>
                    <dd>The visible area of a PDF page. The crop box tells the viewer which part of the page to show. Setting a smaller crop box trims the visible content without changing the underlying data.</dd>
                  </div>
                  <div>
                    <dt><strong>Points (pt)</strong></dt>
                    <dd>An absolute unit equal to about 1/72 of an inch. Use points when you want a precise cut (e.g. trim 50 points from each side). A standard letter page is 612 by 792 points.</dd>
                  </div>
                  <div>
                    <dt><strong>Percent (%)</strong></dt>
                    <dd>A relative unit equal to a fraction of the page size. 10 percent off the top of an 800-point-tall page trims 80 points. Use percent when pages have different sizes but you want the same fraction trimmed.</dd>
                  </div>
                  <div>
                    <dt><strong>Margins</strong></dt>
                    <dd>The four values (Top, Bottom, Left, Right) that say how much to cut from each edge. The crop box shrinks inward by the margin amount on each side.</dd>
                  </div>
                  <div>
                    <dt><strong>Specific Pages</strong></dt>
                    <dd>A page list like 1, 3, 5-7. Pages in the list get the crop applied. Pages not in the list keep their original size. Useful when only some pages need trimming.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, set the crop box on chosen pages, and save the cropped copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your cropped PDFs will look clean and read well:</p>
                <ul>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, switch to Specific Pages, type the page number of one page only, set your margins, click Crop &amp; Download, and check the result. If the cut is right, run it again on All Pages with the same values.
                  </li>
                  <li>
                    <strong>Use percent for mixed page sizes.</strong> If your PDF mixes letter, legal, and tabloid pages, percent keeps the same fraction trimmed on every page. Points would cut a different amount from each size.
                  </li>
                  <li>
                    <strong>Use points for precise cuts.</strong> If every page is the same size and you need a precise trim (say, exactly 1/4 inch), points give you the exact control. One inch is 72 points.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new cropped copy — your source file stays untouched on your device. Keep both so you can fall back if the crop was too aggressive.
                  </li>
                  <li>
                    <strong>Crop then compress for maximum savings.</strong> Cropping alone does not shrink the file size much — the hidden content is still inside. Run the cropped PDF through our PDF Compressor to strip redundant objects and get a leaner file.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most cropping problems:</p>
                <ul>
                  <li>
                    <strong>Cropping too aggressively.</strong> Big margins (50 percent or more per side) cut off content you wanted to keep. Always start small (5 to 10 percent) and check the result before going bigger.
                  </li>
                  <li>
                    <strong>Forgetting to check the result.</strong> Open the cropped PDF in any viewer before you delete the original. If the crop is wrong, you still have the source file to try again with smaller margins.
                  </li>
                  <li>
                    <strong>Mixing points and percent without thinking.</strong> 20 points is a small cut on a letter page. 20 percent is a huge cut. Always confirm the unit before you click Crop &amp; Download.
                  </li>
                  <li>
                    <strong>Cropping all pages when you wanted specific.</strong> If only some pages need a trim, double-check the page selector is on Specific Pages and the list is right. All Pages applies the same margins to every page in the document.
                  </li>
                </ul>

                <h3>PDF Cropper vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF cropper</strong> is the right tool when the visible area of a page is wrong — too much white space, an unwanted border, or a stray header. It changes what readers see without changing the underlying content. The trade-off is that the hidden content is still inside the file, so the size barely changes.
                </p>
                <p>
                  A <strong>PDF rotator</strong> changes the orientation of pages — useful when a scanned page comes out sideways. A <strong>PDF compressor</strong> shrinks file size without changing what readers see. Most users keep several tools around: the cropper for trimming edges, the rotator for fixing orientation, and the compressor for shaving bytes. Together they cover almost every layout and size problem a PDF can have.
                </p>

                <h3>Ready to Crop Your PDF?</h3>
                <p>
                  You now know what a PDF cropper is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, set the margins for each side, pick a unit and a page range, and click Crop &amp; Download. In a few seconds you will have a new PDF with the chosen pages trimmed to the new size. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF cropper above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to cropping PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Cropper: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about cropping PDF pages — margins in points or percent, all-pages or specific-pages, and how to keep the result permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Cropper?</h3>
                <p>
                  A <strong>PDF cropper</strong> is a tool that trims the visible area of one or more pages in a PDF. Instead of opening the PDF in an editor, drawing a crop rectangle on each page, and re-exporting, you drop the file onto the tool, type margin values for top, bottom, left, and right, pick which pages to crop, click one button, and get back a new PDF with the chosen pages cropped to the new size.
                </p>
                <p>
                  Think of it as a paper trimmer for digital pages. You tell the tool how much to cut from each edge — 50 points off the top, 10 percent off the sides — and it sets a crop box on every page you choose. The change is saved permanently inside the PDF, so the cropped result opens the same way in any viewer. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Cropper?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Margins in points or percent.</strong> Type absolute margins in points (1 point is about 1/72 of an inch) for precise cuts, or use percent (10 percent off the top of any page size) for cuts that scale with page dimensions. Switch with one click.
                  </li>
                  <li>
                    <strong>Crop all pages or specific pages.</strong> Pick All Pages for a uniform trim across the whole document, or pick Specific Pages and type a list like 1, 3, 5-7 to crop only those. The rest of the pages keep their original size.
                  </li>
                  <li>
                    <strong>Permanent change.</strong> The crop is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any viewer, the pages will be cropped. The change is permanent — you do not need to re-crop every time you open the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Crop as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Cropping Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Crop &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the page sizes. Second, it converts your margin values — points stay as points, percent becomes a fraction of the page width or height. Third, for every page you picked, it sets the crop box to (left, bottom, width minus left and right, height minus top and bottom). Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, financial statements, medical records, or client work stay completely private — perfect for sensitive documents you cannot send to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Cropper</h3>
                <p>Follow these five steps to crop a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and original sizes appear in the panel below.
                  </li>
                  <li>
                    <strong>Set the margins.</strong> Type values for Top, Bottom, Left, and Right. Use small numbers first (20 points or 5 percent) and check the result before going bigger. You can always re-crop with smaller margins if you cut too much.
                  </li>
                  <li>
                    <strong>Pick the unit.</strong> Switch between Points (absolute, precise) and Percent (relative, scales with page size). For pages of mixed sizes, Percent keeps the same fraction on every page.
                  </li>
                  <li>
                    <strong>Choose the page range.</strong> Pick All Pages for a uniform trim, or Specific Pages and type a list like 1, 3, 5-7. Every page in the list gets the crop applied. The rest keep their original size.
                  </li>
                  <li>
                    <strong>Click Crop &amp; Download.</strong> The tool sets the crop box on the chosen pages in your browser, saves the new PDF, and offers it for download. Open it in any PDF viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Cropping</h3>
                <p>Here are three real jobs where a PDF cropper saves the day:</p>
                <ul>
                  <li>
                    <strong>Trim unwanted margins from a scanned book.</strong> A student scanned a 300-page book and every page has a 1-inch black border from the scanner glass. Drop it in, switch to Percent, set 8 percent on every side, pick All Pages, click Crop &amp; Download. The black borders are gone.
                  </li>
                  <li>
                    <strong>Crop headers and footers from a report.</strong> A consultant has a 50-page report with the company logo and page number on every page, and the client wants a clean copy. Drop it in, switch to Points, set 60 points on Top and 50 points on Bottom, pick All Pages, click Crop &amp; Download. The headers and footers are gone.
                  </li>
                  <li>
                    <strong>Tighten a presentation handout.</strong> A speaker has a slide deck exported as PDF with huge white borders around every slide. Drop it in, switch to Percent, set 10 percent on every side, pick All Pages, click Crop &amp; Download. The slides fill the page edge to edge.
                  </li>
                </ul>

                <h3>Who Uses a PDF Cropper? Industries and Roles</h3>
                <p>Many people need to trim PDF pages. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Print and design — bleed and trim.</strong> Print shops and designers crop PDFs to the final trim size after bleed is added, removing the bleed area before proofing or printing.
                  </li>
                  <li>
                    <strong>Education — scanned books and notes.</strong> Students and teachers crop scanned textbooks, lecture notes, and handouts to remove black borders from the scanner glass or to focus on a single column.
                  </li>
                  <li>
                    <strong>Office workers — clean reports.</strong> Knowledge workers crop headers, footers, and watermarks from internal reports before sharing with clients or external partners.
                  </li>
                  <li>
                    <strong>Legal — exhibit cleanup.</strong> Paralegals crop scanned exhibits to remove borders, hole-punch marks, or stray marks before filing with the court.
                  </li>
                  <li>
                    <strong>Real estate — listing photos.</strong> Agents crop listing PDFs and floor plans to remove white space and margins, so the photo or plan fills the page when printed or emailed.
                  </li>
                </ul>

                <h3>PDF Cropper Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about cropping PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Crop Box</strong></dt>
                    <dd>The visible area of a PDF page. The crop box tells the viewer which part of the page to show. Setting a smaller crop box trims the visible content without changing the underlying data.</dd>
                  </div>
                  <div>
                    <dt><strong>Points (pt)</strong></dt>
                    <dd>An absolute unit equal to about 1/72 of an inch. Use points when you want a precise cut (e.g. trim 50 points from each side). A standard letter page is 612 by 792 points.</dd>
                  </div>
                  <div>
                    <dt><strong>Percent (%)</strong></dt>
                    <dd>A relative unit equal to a fraction of the page size. 10 percent off the top of an 800-point-tall page trims 80 points. Use percent when pages have different sizes but you want the same fraction trimmed.</dd>
                  </div>
                  <div>
                    <dt><strong>Margins</strong></dt>
                    <dd>The four values (Top, Bottom, Left, Right) that say how much to cut from each edge. The crop box shrinks inward by the margin amount on each side.</dd>
                  </div>
                  <div>
                    <dt><strong>Specific Pages</strong></dt>
                    <dd>A page list like 1, 3, 5-7. Pages in the list get the crop applied. Pages not in the list keep their original size. Useful when only some pages need trimming.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, set the crop box on chosen pages, and save the cropped copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your cropped PDFs will look clean and read well:</p>
                <ul>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, switch to Specific Pages, type the page number of one page only, set your margins, click Crop &amp; Download, and check the result. If the cut is right, run it again on All Pages with the same values.
                  </li>
                  <li>
                    <strong>Use percent for mixed page sizes.</strong> If your PDF mixes letter, legal, and tabloid pages, percent keeps the same fraction trimmed on every page. Points would cut a different amount from each size.
                  </li>
                  <li>
                    <strong>Use points for precise cuts.</strong> If every page is the same size and you need a precise trim (say, exactly 1/4 inch), points give you the exact control. One inch is 72 points.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new cropped copy — your source file stays untouched on your device. Keep both so you can fall back if the crop was too aggressive.
                  </li>
                  <li>
                    <strong>Crop then compress for maximum savings.</strong> Cropping alone does not shrink the file size much — the hidden content is still inside. Run the cropped PDF through our PDF Compressor to strip redundant objects and get a leaner file.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most cropping problems:</p>
                <ul>
                  <li>
                    <strong>Cropping too aggressively.</strong> Big margins (50 percent or more per side) cut off content you wanted to keep. Always start small (5 to 10 percent) and check the result before going bigger.
                  </li>
                  <li>
                    <strong>Forgetting to check the result.</strong> Open the cropped PDF in any viewer before you delete the original. If the crop is wrong, you still have the source file to try again with smaller margins.
                  </li>
                  <li>
                    <strong>Mixing points and percent without thinking.</strong> 20 points is a small cut on a letter page. 20 percent is a huge cut. Always confirm the unit before you click Crop &amp; Download.
                  </li>
                  <li>
                    <strong>Cropping all pages when you wanted specific.</strong> If only some pages need a trim, double-check the page selector is on Specific Pages and the list is right. All Pages applies the same margins to every page in the document.
                  </li>
                </ul>

                <h3>PDF Cropper vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF cropper</strong> is the right tool when the visible area of a page is wrong — too much white space, an unwanted border, or a stray header. It changes what readers see without changing the underlying content. The trade-off is that the hidden content is still inside the file, so the size barely changes.
                </p>
                <p>
                  A <strong>PDF rotator</strong> changes the orientation of pages — useful when a scanned page comes out sideways. A <strong>PDF compressor</strong> shrinks file size without changing what readers see. Most users keep several tools around: the cropper for trimming edges, the rotator for fixing orientation, and the compressor for shaving bytes. Together they cover almost every layout and size problem a PDF can have.
                </p>

                <h3>Ready to Crop Your PDF?</h3>
                <p>
                  You now know what a PDF cropper is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, set the margins for each side, pick a unit and a page range, and click Crop &amp; Download. In a few seconds you will have a new PDF with the chosen pages trimmed to the new size. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF cropper above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-crop/" />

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
              Ready to Crop Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Trim margins from every page or specific pages in points or percent. 100% browser-based using pdf-lib.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Crop className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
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
