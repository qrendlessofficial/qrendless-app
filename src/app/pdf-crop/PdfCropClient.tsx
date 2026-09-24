'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  Crop,
  UploadCloud,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  ArrowRight,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  FileImage,
  Scissors,
  Minimize2,
  Merge,
  Code2,
  X,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Crop, label: '4-Side Crop', detail: 'Top, bottom, left, right' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Permanent Crop', detail: 'Saved in the PDF' },
];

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
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);

  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    };
  }, []);

  // ─── Load PDF: validate and read page count + dims ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setPageDims([]);
    setNumPages(null);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
      const total = doc.getPageCount();
      setNumPages(total);
      // Read dims for up to 30 pages (enough to show the pattern).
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
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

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
      // Clamp each margin to half the corresponding dimension to avoid negative size.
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
    if (!pdfFile || !numPages || pageDims.length === 0) return;
    const target = new Set<number>();
    if (applyMode === 'all') {
      for (let i = 1; i <= numPages; i++) target.add(i);
    } else {
      const parsed = parsePageRange(pageRange, numPages);
      parsed.forEach((p) => target.add(p));
    }
    setPageDims((prev) =>
      prev.map((d) => {
        const { newWidth, newHeight, willCrop } = computeDims({ width: d.width, height: d.height, pageNumber: d.pageNumber });
        const isTarget = target.has(d.pageNumber);
        return { ...d, willCrop: isTarget && willCrop, newWidth: isTarget ? newWidth : d.width, newHeight: isTarget ? newHeight : d.height };
      })
    );
  }, [margins, unit, applyMode, pageRange, pdfFile, numPages, pageDims.length, computeDims]);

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
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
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

  // ─── Crop handler ───
  const handleCrop = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await pdfFile.arrayBuffer();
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
          // pdf-lib setCropBox(x, y, width, height) — origin bottom-left.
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
  }, [pdfFile, numPages, applyMode, pageRange, margins, unit]);

  // ─── Download ───
  const handleDownload = useCallback(() => {
    if (!pdfBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-cropped.pdf`;
    link.href = pdfBlobUrl;
    link.click();
  }, [pdfBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setPageDims([]);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setProgress(0);
    setProgressLabel('');
    setMargins({ top: 0, bottom: 0, left: 0, right: 0 });
    setApplyMode('all');
    setPageRange('');
    setError(null);
  }, []);

  const marginFields: { key: keyof Margins; label: string; placeholder: string }[] = [
    { key: 'top', label: 'Top', placeholder: '0' },
    { key: 'right', label: 'Right', placeholder: '0' },
    { key: 'bottom', label: 'Bottom', placeholder: '0' },
    { key: 'left', label: 'Left', placeholder: '0' },
  ];

  // Compute the visual crop overlay on the page preview (percent-based).
  // Uses the first page's dimensions if available; otherwise defaults to
  // US Letter portrait (612 x 792 pt).
  const firstPageDims = pageDims[0];
  const previewPageW = firstPageDims ? firstPageDims.width : 612;
  const previewPageH = firstPageDims ? firstPageDims.height : 792;
  const toPercent = (v: number, dim: number) => Math.max(0, Math.min(100, (v / dim) * 100));
  const mtPct = unit === 'percent' ? margins.top : toPercent(margins.top, previewPageH);
  const mbPct = unit === 'percent' ? margins.bottom : toPercent(margins.bottom, previewPageH);
  const mlPct = unit === 'percent' ? margins.left : toPercent(margins.left, previewPageW);
  const mrPct = unit === 'percent' ? margins.right : toPercent(margins.right, previewPageW);
  const cropOverlayStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${mtPct}%`,
    left: `${mlPct}%`,
    width: `${Math.max(0, 100 - mlPct - mrPct)}%`,
    height: `${Math.max(0, 100 - mtPct - mbPct)}%`,
  };

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 sm:mb-4">
                <Crop className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                PDF Crop Tool
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Trim margins from every page or specific pages. Crop in points or percent. 100% browser-based — your PDF never leaves your device.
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
            SECTION 3: TOOL (the actual PDF Crop UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4">
            <div className="max-w-5xl mx-auto">
              {!pdfFile ? (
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
                            {numPages ? `${numPages} page${numPages === 1 ? '' : 's'}` : ''} · {formatBytes(pdfSize)}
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
                    .compressor-workspace > div > div:first-child, .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    .compressor-workspace ::-webkit-scrollbar { display: none !important; }
                    .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                  `}</style>
                  <div className="max-w-5xl mx-auto space-y-4">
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
                      <div className="flex flex-col h-full">
                        {/* Small file header */}
                        <div className="flex items-center gap-3 mb-3 pb-3 border-b border-border/40">
                          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-foreground truncate">{pdfFile.name}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>{formatBytes(pdfFile.size)}</span>
                              <span className="text-border/60">·</span>
                              <span>{isReading ? 'Reading...' : (numPages ? `${numPages} page${numPages === 1 ? '' : 's'}` : '—')}</span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleReset}
                            aria-label="Remove file"
                            className="shrink-0 h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        {/* Visual page preview with crop-box overlay */}
                        <div className="flex flex-col items-center justify-center flex-1 py-4">
                          <div className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <Eye className="h-3.5 w-3.5" /> Crop Preview
                          </div>
                          <div
                            className="relative bg-white shadow-md border border-border/60 overflow-hidden mx-auto"
                            style={{
                              aspectRatio: `${previewPageW} / ${previewPageH}`,
                              width: 'min(100%, 220px)',
                              maxWidth: '220px',
                            }}
                            aria-label="Crop preview — the dashed box shows the area that will be kept"
                          >
                            {/* Faint content lines */}
                            <div className="absolute inset-0 p-3 space-y-1.5">
                              {Array.from({ length: 14 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-1.5 rounded-sm bg-slate-200 dark:bg-slate-700/60"
                                  style={{ width: `${70 - (idx % 3) * 8}%` }}
                                />
                              ))}
                            </div>
                            {/* Crop box overlay */}
                            <div
                              className="absolute border-2 border-dashed border-primary bg-primary/10 pointer-events-none"
                              style={cropOverlayStyle}
                            />
                            {/* Dimension badges */}
                            <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-background/80 backdrop-blur-sm text-[9px] text-muted-foreground tabular-nums">
                              {previewPageW.toFixed(0)} × {previewPageH.toFixed(0)} pt
                            </div>
                          </div>
                          <p className="mt-2 text-center text-[10px] text-muted-foreground/80 leading-snug">
                            Dashed box = area that will be kept. Outer box = full page.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="space-y-4">
                        {/* Unit toggle */}
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Unit</Label>
                          <div className="mt-1.5 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setUnit('pt')}
                              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${unit === 'pt' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                            >
                              Points (pt)
                            </button>
                            <button
                              type="button"
                              onClick={() => setUnit('percent')}
                              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${unit === 'percent' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                            >
                              Percent (%)
                            </button>
                          </div>
                          <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                            {unit === 'pt'
                              ? '1 point = 1/72 inch. Use for precise cuts.'
                              : 'Percent is relative to each page size.'}
                          </p>
                        </div>

                        {/* 4 margin inputs in 2x2 grid (Top / Right / Bottom / Left) */}
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Margins</Label>
                          <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                            {marginFields.map((f) => (
                              <div key={f.key}>
                                <Label className="text-[10px] sm:text-xs font-semibold text-muted-foreground">{f.label}</Label>
                                <div className="mt-1 relative">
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

                        {/* Page range */}
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Apply to</Label>
                          <div className="mt-1.5 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setApplyMode('all')}
                              className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${applyMode === 'all' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                            >
                              All {numPages ?? ''} pages
                            </button>
                            <button
                              type="button"
                              onClick={() => setApplyMode('specific')}
                              className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${applyMode === 'specific' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                            >
                              Specific pages
                            </button>
                          </div>
                          {applyMode === 'specific' && (
                            <div className="mt-2">
                              <input
                                type="text"
                                value={pageRange}
                                onChange={(e) => setPageRange(e.target.value)}
                                placeholder="e.g. 1, 3, 5-7"
                                spellCheck={false}
                                className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                                aria-label="Page range to crop"
                              />
                              <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                                Page numbers start at 1. Commas list pages, dashes give a range.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    }
                    actionLabel="Crop PDF"
                    onAction={handleCrop}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Margins trim from each side. The dashed box on the left shows the kept area. Crop sets the PDF CropBox — some viewers may still show the original page area until the file is re-saved by another tool.'}
                    onBack={handleReset}
                  />

                  {/* Page dimensions preview (preserved) */}
                  {pageDims.length > 0 && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">
                              Page Dimensions
                            </span>
                            <span className="text-[10px] sm:text-xs text-muted-foreground">
                              {pageDims.length < (numPages ?? 0)
                                ? `Preview of first ${pageDims.length} page${pageDims.length === 1 ? '' : 's'} of ${numPages}`
                                : `${pageDims.length} page${pageDims.length === 1 ? '' : 's'}`}
                            </span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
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
                        {pageDims.length < (numPages ?? 0) && (
                          <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground">
                            Showing the first {pageDims.length} page{pageDims.length === 1 ? '' : 's'}. The crop will be applied to all matching pages when you click "Crop PDF".
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {!pdfFile && (<>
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
              <a href="/pdf-to-html/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to HTML</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Extract text from PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/html-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">HTML to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Web page to PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Minimize2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Merge className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages as images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/jpg-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">JPG to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Images to one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/image-resizer/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Resizer</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Resize images fast</p>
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
