'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  RotateCw,
  RotateCcw,
  Upload,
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
  FileText,
  Eye,
  Smartphone,
  Boxes,
  FileType,
  FileImage,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: RotateCw, label: '90° · 180° · 270°', detail: 'Three rotation angles' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Pick Pages', detail: 'All or specific pages' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Rotation', desc: 'Pick an angle and click Rotate. The change is saved inside the PDF in seconds. No waiting, no page reload. Permanent fix.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: RotateCw, title: 'Three Angles', desc: 'Rotate 90° clockwise, 90° counterclockwise, or 180°. The tool adds the rotation to any existing rotation, so 90° + 90° = 180°.', color: 'from-amber-600 to-amber-500' },
  { icon: Eye, title: 'See Thumbnails First', desc: 'Page thumbnails show up after upload so you know exactly which page is upside down. Then pick the pages to fix.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: RotateCw, name: 'Fix Scanned Pages', desc: 'Some pages from a scanner come out sideways or upside down. Rotate just those pages and keep the rest untouched.' },
  { icon: FileText, name: 'Phone Photos', desc: 'Photos of documents taken in portrait often land sideways in a PDF. Rotate them so the text reads the right way.' },
  { icon: Smartphone, name: 'Fix Email Attachments', desc: 'A PDF you got by email has a page turned the wrong way. Rotate that one page and re-send it. Easy fix.' },
  { icon: Eye, name: 'Landscape Pages', desc: 'A report has a wide table on a landscape page that displays sideways in your viewer. Rotate it so it reads top to bottom.' },
  { icon: FileDown, name: 'Slide Decks', desc: 'Exported slides sometimes come out rotated wrong. Fix the orientation on every slide in one click with "All pages".' },
  { icon: Boxes, name: 'Form Pages', desc: 'A multi-page form was scanned with one page flipped. Rotate only that page. Keep every other page in place.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails of every page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Pick Angle and Pages', desc: 'Choose 90° clockwise, 90° counterclockwise, or 180°. Pick "All pages" or "Specific pages" and type a list like 1, 3, 5-7.' },
  { icon: FileDown, title: '3. Rotate and Download', desc: 'Click "Rotate PDF". The rotation is saved permanently in the file. Then click "Download" to save the fixed PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF rotator free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Rotate one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF rotator work?', a: 'The tool loads your PDF inside your browser using pdf-lib. You pick a rotation (90°, 180°, or 270°) and choose to apply it to all pages or only specific pages. The tool adds your rotation to the current page rotation and saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All rotation happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What rotations can I apply?', a: 'You can rotate by 90° clockwise (right), 90° counterclockwise (left), or 180° (upside down then back, which is the same as flipping). The tool adds your rotation to any existing rotation, so applying 90° twice gives you 180°.' },
  { q: 'Can I rotate only some pages?', a: 'Yes. Pick "Specific pages" and type a list like "1, 3, 5-7". Page numbers start at 1. You can use commas to list single pages and dashes for ranges. Every page you list will be rotated. The rest stay as they were.' },
  { q: 'Is the rotation permanent?', a: 'Yes. The rotation is saved inside the PDF file itself. When you download the new PDF and open it in any PDF viewer, the pages will be rotated. The change is permanent — you do not need to re-rotate every time you open the file.' },
  { q: 'What if I rotate a page the wrong way?', a: 'Just upload the original PDF again and pick the correct rotation. You can also apply the opposite rotation (e.g. apply 270° to undo a 90° rotation) to fix a mistake. The tool always works on the original file you upload, so you can start over any time.' },
  { q: 'Will the rotation reduce the PDF quality?', a: 'No. Rotation in a PDF is a metadata change, not a re-render. The tool simply tells the PDF viewer which way to display each page. The text and images inside the PDF stay exactly as they were, with no quality loss.' },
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
  rotation: number; // current rotation of this page in the source PDF
}

// Cap how many thumbnails we render (more is slow on big PDFs).
const MAX_THUMBS = 16;

// Parse a page-range string like "1, 3, 5-7" into a Set of page numbers.
function parsePageRange(input: string, max: number): Set<number> {
  const pages = new Set<number>();
  for (const part of input.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const rangeMatch = trimmed.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const a = parseInt(rangeMatch[1], 10);
      const b = parseInt(rangeMatch[2], 10);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let i = lo; i <= hi; i++) {
        if (i >= 1 && i <= max) pages.add(i);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= max) pages.add(n);
    }
  }
  return pages;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfRotatorClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [rotation, setRotation] = useState<90 | 180 | 270>(90);
  const [applyMode, setApplyMode] = useState<'all' | 'specific'>('all');
  const [pageRange, setPageRange] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Load PDF + render thumbnails ───
  const loadPdf = useCallback(async (file: File) => {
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
    setPdfFile(file);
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
      // Render thumbnails for first N pages
      const total = Math.min(pdf.numPages, MAX_THUMBS);
      const newThumbs: Thumb[] = [];
      for (let i = 1; i <= total; i++) {
        const page = await pdf.getPage(i);
        // Get current rotation from the source PDF so we can render correctly.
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
          newThumbs.push({ url, pageNum: i, rotation: 0 });
        }
        try { await page.cleanup(); } catch { /* ignore */ }
        setThumbs([...newThumbs]);
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
      setThumbs([]);
    } finally {
      setIsReading(false);
      setIsGeneratingThumbs(false);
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

  // ─── Rotate the PDF ───
  const handleRotate = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    let targetPages: Set<number>;
    if (applyMode === 'all') {
      targetPages = new Set(Array.from({ length: numPages }, (_, i) => i + 1));
    } else {
      targetPages = parsePageRange(pageRange, numPages);
      if (targetPages.size === 0) {
        setError('No valid pages in that list. Use a format like "1, 3, 5-7".');
        return;
      }
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();
      setProgressLabel('Rotating pages...');
      setProgress(50);
      for (let i = 0; i < pages.length; i++) {
        const pageNum = i + 1;
        if (targetPages.has(pageNum)) {
          const page = pages[i];
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + rotation) % 360));
        }
      }
      setProgressLabel('Saving PDF...');
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while rotating. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, applyMode, pageRange, rotation]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-rotated.pdf`;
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
    setPageRange('');
  }, []);

  const selectedCount = applyMode === 'all'
    ? (numPages ?? 0)
    : parsePageRange(pageRange, numPages ?? 1).size;

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> 90° · 180° · 270°
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free PDF Rotator
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Rotate all pages or only the ones you pick by 90°, 180°, or 270°. See thumbnails first. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <RotateCw className="h-4 w-4" /> Rotate Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Rotation Angles</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">All/Some</span>
                  <span className="text-[10px] text-white/60">Page Selection</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Rotator Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Rotate Your PDF Pages
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Upload, see thumbnails, pick an angle and pages, download. 100% in your browser.
              </p>
            </div>

            <div className="max-w-5xl mx-auto">
              {!pdfFile ? (
                /* ── UPLOAD AREA ── */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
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
                  <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                    {isReading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                    {dragOver ? 'Drop your PDF here' : 'Click, drop, or paste a PDF'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                    Supports any PDF file. You can also paste a copied PDF with Ctrl+V (Cmd+V on Mac). Your file never leaves your device.
                  </p>
                  {error && (
                    <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                      {error}
                    </div>
                  )}
                </div>
              ) : (
                /* ── FULL TOOL UI ── */
                <div className="space-y-4 sm:space-y-6">
                  {/* 1. PDF info card */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 shrink-0">
                          <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground truncate">{pdfFile.name}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>{formatBytes(pdfFile.size)}</span>
                            <span className="text-border/60">·</span>
                            <span>{isReading ? 'Reading...' : (numPages ? `${numPages} page${numPages === 1 ? '' : 's'}` : '—')}</span>
                          </div>
                        </div>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 shrink-0"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Pick Another</span>
                        </button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2. Thumbnails */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <Eye className="h-3.5 w-3.5" /> Page Thumbnails
                        </span>
                        {numPages && numPages > MAX_THUMBS && (
                          <span className="text-[10px] sm:text-xs text-muted-foreground">
                            Showing first {MAX_THUMBS} of {numPages} pages
                          </span>
                        )}
                      </div>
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
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
                          {thumbs.map((t) => (
                            <div key={t.pageNum} className="text-center">
                              <div className="aspect-[3/4] bg-muted/30 rounded-md overflow-hidden border border-border/40 flex items-center justify-center p-1">
                                <img src={t.url} alt={`Page ${t.pageNum}`} className="max-w-full max-h-full object-contain" />
                              </div>
                              <div className="text-[10px] mt-1 font-semibold text-foreground">Page {t.pageNum}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 3. Rotation settings */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <Label className="text-[10px] sm:text-xs font-semibold">Rotation angle</Label>
                      <div className="mt-1 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setRotation(90)}
                          className={`flex flex-col items-center gap-1 px-2 py-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline ${rotation === 90 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          <RotateCw className="h-5 w-5" /> 90° Right
                        </button>
                        <button
                          type="button"
                          onClick={() => setRotation(270)}
                          className={`flex flex-col items-center gap-1 px-2 py-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline ${rotation === 270 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          <RotateCcw className="h-5 w-5" /> 90° Left
                        </button>
                        <button
                          type="button"
                          onClick={() => setRotation(180)}
                          className={`flex flex-col items-center gap-1 px-2 py-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline ${rotation === 180 ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          <RotateCw className="h-5 w-5 opacity-50" /> 180°
                        </button>
                      </div>

                      <Label className="text-[10px] sm:text-xs font-semibold mt-4 block">Apply to</Label>
                      <div className="mt-1 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setApplyMode('all')}
                          className={`flex-1 px-3 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline ${applyMode === 'all' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          All Pages
                        </button>
                        <button
                          type="button"
                          onClick={() => setApplyMode('specific')}
                          className={`flex-1 px-3 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline ${applyMode === 'specific' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          Specific Pages
                        </button>
                      </div>

                      {applyMode === 'specific' && (
                        <div className="mt-3">
                          <Label htmlFor="pr-range" className="text-[10px] sm:text-xs font-semibold">Page numbers (e.g. 1, 3, 5-7)</Label>
                          <Input
                            id="pr-range"
                            type="text"
                            value={pageRange}
                            onChange={(e) => setPageRange(e.target.value)}
                            placeholder={numPages ? `e.g. 1, 3, 5-${Math.min(7, numPages)}` : 'e.g. 1, 3, 5-7'}
                            className="mt-1 text-sm h-10"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Use commas for single pages and dashes for ranges. Page numbers start at 1.
                            {pageRange.trim() && (
                              <span className="ml-1 text-foreground font-semibold">
                                ({selectedCount} page{selectedCount === 1 ? '' : 's'} selected)
                              </span>
                            )}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                        <button
                          onClick={handleRotate}
                          disabled={isProcessing || !numPages || (applyMode === 'specific' && selectedCount === 0)}
                          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                        >
                          {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
                          {isProcessing ? 'Rotating...' : `Rotate ${selectedCount} Page${selectedCount === 1 ? '' : 's'} ${rotation}°`}
                        </button>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Pick Another PDF
                        </button>
                      </div>

                      {isProcessing && (
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                            <span>{progressLabel}</span>
                            <span className="tabular-nums font-semibold text-foreground">{progress}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      )}
                      {error && (
                        <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 4. Result */}
                  {resultBlobUrl && (
                    <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                          <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-foreground">Your rotated PDF is ready</div>
                            <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                              {selectedCount} page{selectedCount === 1 ? '' : 's'} rotated {rotation}° · {formatBytes(resultSize)}
                            </div>
                          </div>
                          <button
                            onClick={handleDownload}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                          >
                            <Download className="h-4 w-4" /> Download PDF
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Rotator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three angles, page selection, live thumbnails. No signup, no watermark, no limits. 100% browser-based.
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
                Rotate a PDF in 3 Steps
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
                Rotate PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From scanned pages to phone photos to slide decks — fix wrong rotations fast.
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
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages to images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/jpg-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileType className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">JPG to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Images to one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/image-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate image files</p>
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
              Ready to Rotate Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Rotate all pages or only the ones you pick by 90°, 180°, or 270°. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <RotateCw className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
