'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  MoveVertical,
  ArrowUp,
  ArrowDown,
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
  FlipHorizontal,
  GripVertical,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: MoveVertical, label: 'Drag to Reorder', detail: 'Move pages any way' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Up / Down Buttons', detail: 'Precise on mobile' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Reorder', desc: 'Drag a page to a new spot, hit Reorder, download the new PDF in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: MoveVertical, title: 'Drag or Tap', desc: 'On a desktop, drag thumbnails with your mouse. On a phone, use the up and down arrows on each page for precise moves.', color: 'from-amber-600 to-amber-500' },
  { icon: FlipHorizontal, title: 'One-Click Reverse', desc: 'Want the pages in reverse order? Click Reverse and the list flips end-to-end. Great for slideshows or comic-style reads.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Fix Report Order', desc: 'You got a report with the summary page at the back. Move the summary to the front so readers see it first.' },
  { icon: FlipHorizontal, name: 'Reverse Slides', desc: 'A slide deck was exported in reverse. Use the Reverse button to flip the order and read the slides top to bottom.' },
  { icon: Smartphone, name: 'Phone Scans', desc: 'Pages from a phone scan landed in a messy order. Drag them into the right sequence before you share the PDF.' },
  { icon: Eye, name: 'Move the Cover', desc: 'The cover page ended up in the middle of the PDF. Drag it back to position one with one mouse move.' },
  { icon: Boxes, name: 'Fix Form Pages', desc: 'A multi-page form has the signature page in the wrong spot. Move it to the end where it belongs.' },
  { icon: FileType, name: 'Reorder Worksheets', desc: 'A workbook has the answer key on page one. Move the answer key to the last page so users can read questions first.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails of every page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Drag Pages to a New Order', desc: 'Drag a thumbnail up or down to move it. Or tap the up/down arrows on each page for precise control. Click Reverse to flip the whole list.' },
  { icon: FileDown, title: '3. Reorder and Download', desc: 'Click "Reorder Pages". The tool creates a new PDF with the pages in your chosen order. Then click "Download" to save the new PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page reorder tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Reorder one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page reorder tool work?', a: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. It shows a thumbnail for every page. You drag the thumbnails into a new order. When you click Reorder Pages, the tool creates a new PDF with pdf-lib, then calls newPdf.copyPages(src, [idx]) for each page in your chosen order and adds them one by one. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All reordering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I drag and drop the pages on mobile?', a: 'Yes, but small screens can make drag-and-drop awkward. For precise control on any device, every page also has up and down arrows. Tap the up arrow to move a page earlier, tap the down arrow to move a page later.' },
  { q: 'Can I move the same page more than once?', a: 'You can rearrange pages freely, but each page from the source PDF can only appear once in the new order. The new PDF has the same number of pages as the original. To duplicate a page, you would need a different tool.' },
  { q: 'Is the new page order permanent?', a: 'Yes. The new page order is saved inside the new PDF file. When you download and open the new PDF in any viewer, the pages appear in the order you chose. Your original PDF is never changed — only the new one you download.' },
  { q: 'What happens if I leave the order as-is and click Reorder?', a: 'The tool still creates a new PDF with the same page order as the original. This is useful as a clean re-save. If you want a reversed order, click the Reverse button first, then click Reorder Pages.' },
  { q: 'Can I reorder pages from a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then reorder pages from that copy here.' },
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
export default function PdfPageReorderClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  // order[] holds source page numbers in the user's chosen order (1-based).
  const [order, setOrder] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  // HTML5 drag state: index of the item being dragged
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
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
    setOrder([]);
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
      const newOrder: number[] = [];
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
          newOrder.push(i);
        }
        try { await page.cleanup(); } catch { /* ignore */ }
        setThumbs([...newThumbs]);
        setOrder([...newOrder]);
      }
      // If PDF has more pages than we rendered, still include them in the order list
      // (page numbers only — they'll be moved but won't show a thumbnail).
      if (pdf.numPages > MAX_THUMBS) {
        for (let i = MAX_THUMBS + 1; i <= pdf.numPages; i++) {
          newOrder.push(i);
        }
        setOrder([...newOrder]);
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
      setThumbs([]);
      setOrder([]);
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

  // ─── Move a page up or down in the order ───
  const moveBy = useCallback((index: number, delta: -1 | 1) => {
    setOrder((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
    // Reset result if user changes the order
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  // ─── HTML5 drag-and-drop reorder ───
  const handleItemDragStart = useCallback((index: number) => {
    setDragIndex(index);
    setDropIndex(null);
  }, []);
  const handleItemDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    setDropIndex(index);
  }, [dragIndex]);
  const handleItemDrop = useCallback((index: number) => {
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null);
      setDropIndex(null);
      return;
    }
    setOrder((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(dragIndex, 1);
      next.splice(index, 0, moved);
      return next;
    });
    setDragIndex(null);
    setDropIndex(null);
    // Reset result
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, [dragIndex]);

  const handleReverse = useCallback(() => {
    setOrder((prev) => prev.slice().reverse());
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  const handleResetOrder = useCallback(() => {
    if (!numPages) return;
    setOrder(Array.from({ length: numPages }, (_, i) => i + 1));
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, [numPages]);

  // ─── Reorder: create new PDF with pdf-lib copyPages in user's order ───
  const handleReorder = useCallback(async () => {
    if (!pdfFile || !numPages || order.length === 0) return;
    if (order.length !== numPages) {
      setError('Page order is incomplete. Reload the PDF and try again.');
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
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgressLabel('Creating new PDF...');
      setProgress(50);
      const newPdf = await PDFDocument.create();
      // copy each source page (0-based idx) into the new PDF in user's chosen order
      for (const pageNum of order) {
        const idx = pageNum - 1;
        if (idx >= 0 && idx < src.getPageCount()) {
          const [copied] = await newPdf.copyPages(src, [idx]);
          newPdf.addPage(copied);
        }
      }
      setProgressLabel('Saving new PDF...');
      setProgress(80);
      const outBytes = await newPdf.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while reordering pages. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not reorder pages in that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, order]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-pages-reordered.pdf`;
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
    setOrder([]);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setDragIndex(null);
    setDropIndex(null);
  }, []);

  // Build a lookup of thumb by page number
  const thumbByPage = new Map<number, Thumb>();
  thumbs.forEach((t) => thumbByPage.set(t.pageNum, t));

  // Detect if order matches the original (1..N)
  const isOriginalOrder = numPages !== null && order.length === numPages && order.every((p, i) => p === i + 1);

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
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> Drag to Reorder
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
                Free PDF Page Reorder
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Rearrange PDF pages in your browser. Drag thumbnails into a new order, or use the up and down arrows on each page. Download a new PDF with the new order. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <MoveVertical className="h-4 w-4" /> Start Reordering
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
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">0</span>
                  <span className="text-[10px] text-white/60">Uploads</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Pages per Day</span>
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Page Reorder Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Rearrange Pages in Your PDF
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDF, drag thumbnails into a new order, click Reorder. 100% in your browser.
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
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
                  aria-label="Upload PDF: click, drag and drop, or paste from clipboard"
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
                    Supports any .pdf file. You can also paste with Ctrl+V (Cmd+V on Mac). Your PDF never leaves your device.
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
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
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

                  {/* 2. Reorderable page list */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <MoveVertical className="h-3.5 w-3.5" /> Drag or Use Arrows
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleReverse}
                            disabled={isProcessing || order.length === 0}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[10px] sm:text-[11px] font-semibold transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Reverse the page order"
                          >
                            <FlipHorizontal className="h-3.5 w-3.5" /> Reverse
                          </button>
                          <button
                            type="button"
                            onClick={handleResetOrder}
                            disabled={isProcessing || isOriginalOrder}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[10px] sm:text-[11px] font-semibold transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Reset to original page order"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" /> Reset Order
                          </button>
                        </div>
                      </div>

                      {order.length === 0 ? (
                        <div className="flex items-center justify-center py-6 text-muted-foreground">
                          {isGeneratingThumbs ? (
                            <div className="flex items-center gap-2 text-xs">
                              <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                            </div>
                          ) : (
                            <span className="text-xs">No pages.</span>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                            {order.map((pageNum, index) => {
                              const thumb = thumbByPage.get(pageNum);
                              const isDragging = dragIndex === index;
                              const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;
                              return (
                                <div
                                  key={`slot-${index}`}
                                  draggable={!isProcessing}
                                  onDragStart={() => handleItemDragStart(index)}
                                  onDragOver={(e) => handleItemDragOver(e, index)}
                                  onDrop={() => handleItemDrop(index)}
                                  onDragEnd={() => { setDragIndex(null); setDropIndex(null); }}
                                  className={`flex items-center gap-2 sm:gap-3 p-2 rounded-lg border-2 transition-all bg-card ${isDragging ? 'border-primary opacity-50' : isDropTarget ? 'border-primary bg-primary/5' : 'border-border/40 hover:border-border/80'}`}
                                >
                                  <div className="inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-muted/60 text-muted-foreground text-[10px] font-bold shrink-0 tabular-nums">
                                    {index + 1}
                                  </div>
                                  <GripVertical className="h-4 w-4 text-muted-foreground/60 shrink-0 cursor-grab hidden sm:block" aria-hidden="true" />
                                  <div className="h-14 sm:h-16 w-12 sm:w-14 bg-muted/30 rounded-md overflow-hidden border border-border/40 flex items-center justify-center p-1 shrink-0">
                                    {thumb ? (
                                      <img src={thumb.url} alt={`Source page ${pageNum}`} className="max-w-full max-h-full object-contain" />
                                    ) : (
                                      <FileText className="h-5 w-5 text-muted-foreground/60" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0 text-xs sm:text-sm">
                                    <div className="font-semibold text-foreground">Page {pageNum}</div>
                                    <div className="text-[10px] text-muted-foreground">Source page {pageNum}</div>
                                  </div>
                                  <div className="flex flex-col gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => moveBy(index, -1)}
                                      disabled={isProcessing || index === 0}
                                      aria-label={`Move source page ${pageNum} earlier`}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-muted/60 hover:bg-muted border border-border text-foreground transition-colors active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveBy(index, 1)}
                                      disabled={isProcessing || index === order.length - 1}
                                      aria-label={`Move source page ${pageNum} later`}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-muted/60 hover:bg-muted border border-border text-foreground transition-colors active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Hint */}
                          {numPages && numPages > MAX_THUMBS && (
                            <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-3 leading-relaxed">
                              Showing thumbnails for the first {MAX_THUMBS} pages. Pages {MAX_THUMBS + 1} to {numPages} appear in the list without a thumbnail — drag or arrow them the same way. Page numbers shown are source page numbers.
                            </p>
                          )}
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* 3. Action bar */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                        <button
                          onClick={handleReorder}
                          disabled={isProcessing || !numPages || order.length === 0}
                          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                        >
                          {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoveVertical className="h-4 w-4" />}
                          {isProcessing ? 'Reordering...' : 'Reorder Pages'}
                        </button>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95 sm:ml-auto"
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
                            <div className="text-xs sm:text-sm font-bold text-foreground">Your reordered PDF is ready</div>
                            <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                              {order.length} page{order.length === 1 ? '' : 's'} in new order · {formatBytes(resultSize)}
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
                The Best Free PDF Page Reorder
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drag and drop, up/down buttons, one-click reverse. No signup, no watermark, no limits. 100% browser-based.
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
                Reorder Pages in 3 Steps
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
                Reorder PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From reports to slide decks to phone scans — fix the page order fast.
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
              <a href="/pdf-page-remover/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Remover</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Delete pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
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
                    <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileType className="h-6 w-6 mx-auto text-primary mb-2" />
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
              Ready to Rearrange Your Pages?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Drag thumbnails into a new order, then download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <MoveVertical className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Remover</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
