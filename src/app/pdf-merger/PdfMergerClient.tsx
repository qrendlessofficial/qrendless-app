'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Reorder } from 'framer-motion';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PdfToolWorkspace,
  PdfFileCard,
  PdfOptionList,
  PdfOptionItem,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Download,
  Shield,
  Globe,
  Layers,
  Zap,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  X,
  Plus,
  Mail,
  Briefcase,
  BookOpen,
  ScrollText,
  FileStack,
  UploadCloud,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Unlimited Merge", "100% Browser-Based", "No Sign-up Needed", "Instant Merge")
// were removed across Tasks 31 + 32. The STATS BAR section that rendered them
// was also removed below to avoid an empty stats bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Merging', desc: 'Combine 2 or 20 PDFs in seconds. No waiting, no queue. The merged PDF is ready as soon as you click.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDFs never leave your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Reorder Files', desc: 'Drag the handle on each file to change the order. Remove any file with the X button. Add more files anytime.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Merge PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Mail, name: 'Email Attachments', desc: 'Send one merged PDF instead of many files. Easier for the reader and less likely to be blocked by email limits.' },
  { icon: Briefcase, name: 'Work Reports', desc: 'Combine a cover page, a summary, and supporting documents into one tidy report before you send it to a client or boss.' },
  { icon: BookOpen, name: 'School Notes', desc: 'Merge class slides, reading lists, and your own notes into one big study PDF. Easy to scroll, search, and print.' },
  { icon: ScrollText, name: 'Contracts & Forms', desc: 'Join a contract, terms, and signature pages into one file so nothing gets lost or read out of order.' },
  { icon: FileStack, name: 'Project Bundles', desc: 'Combine many small PDFs from a project into one master file. Easier to share, archive, and find later.' },
  { icon: Layers, name: 'Magazines & Books', desc: 'Assemble chapters or articles into a single book PDF. Add a cover, a table of contents, and the body in order.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDFs', desc: 'Click to pick files, drag and drop many at once, or paste from your clipboard. Add as many PDFs as you need.' },
  { icon: Settings2, title: '2. Reorder If Needed', desc: 'Drag the handle on each file to change the order. Remove any file with the X button. Add more files anytime.' },
  { icon: FileDown, title: '3. Download the Merged PDF', desc: 'Click Merge PDFs. The combined PDF is built in your browser. Click Download and the file saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF merger free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Merge two PDFs or twenty — same free price forever.' },
  { q: 'How does the PDF merger work?', a: 'The tool loads each PDF you add using the pdf-lib JavaScript library. It creates a new empty PDF, copies all pages from each file in the order you set, and saves the result as one combined PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDFs never leave your device. All merging happens inside your browser using pdf-lib. There is no upload, no server, no copy of your files saved anywhere. 100% private.' },
  { q: 'Can I reorder the PDFs before merging?', a: 'Yes. Drag the handle on the left of each file in the list to change the order. The merged PDF will combine the files in the order shown on screen, top to bottom.' },
  { q: 'How many PDFs can I merge at once?', a: 'There is no fixed limit. The limit is your device memory. Most phones and laptops can merge 20 to 50 PDFs at once. Very large or many large PDFs may take longer or use a lot of memory.' },
  { q: 'Does merging reduce PDF quality?', a: 'No. Merging copies the pages as-is. The text, fonts, and images in each PDF stay exactly the same in the merged file. There is no recompression or quality loss.' },
  { q: 'Can I merge password-protected PDFs?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then merge that copy here.' },
  { q: 'What is the maximum PDF size I can merge?', a: 'There is no hard limit set by the tool. The limit is your device memory. Most modern phones and laptops can handle PDFs up to about 100 MB each. Very large files may take longer to process.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface PdfQueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number | null;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfMergerClient() {
  const [items, setItems] = useState<PdfQueueItem[]>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({}); // per-card rotation
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [mergedBytes, setMergedBytes] = useState<Uint8Array | null>(null);
  const [mergedSize, setMergedSize] = useState<number>(0);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const idCounterRef = useRef<number>(0);
  const mergedUrlRef = useRef<string | null>(null);

  // ─── Render first page of EACH uploaded PDF to its canvas (real preview) ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (items.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < items.length; i += 1) {
          if (cancelled) return;
          const canvas = document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await items[i].file.arrayBuffer();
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
          } catch { /* skip files that fail */ }
        }
      } catch { /* pdfjs failed */ }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [items]);

  // ─── Load files (single or batch) ───
  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name),
    );
    if (arr.length === 0) {
      setError('Please pick one or more PDF files (.pdf).');
      return;
    }
    setError(null);
    setHasResult(false);
    setMergedBytes(null);
    setMergedSize(0);
    setProgress(0);

    // Lazy import pdf-lib here so we can fetch page counts upfront.
    // This also keeps pdf-lib out of the main bundle.
    const { PDFDocument } = await import('pdf-lib');
    const newItems: PdfQueueItem[] = [];
    for (const file of arr) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pageCount = doc.getPageCount();
        idCounterRef.current += 1;
        newItems.push({
          id: `pdf-${Date.now()}-${idCounterRef.current}`,
          file,
          name: file.name,
          size: file.size,
          pageCount,
        });
      } catch {
        // If we can't read page count, still add it (we'll try again at merge time).
        idCounterRef.current += 1;
        newItems.push({
          id: `pdf-${Date.now()}-${idCounterRef.current}`,
          file,
          name: file.name,
          size: file.size,
          pageCount: null,
        });
      }
    }
    setItems((prev) => [...prev, ...newItems]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void addFiles(e.target.files);
    }
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void addFiles(e.dataTransfer.files);
    }
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const itemsPasted = e.clipboardData?.items;
      if (!itemsPasted) return;
      const files: File[] = [];
      for (let i = 0; i < itemsPasted.length; i += 1) {
        const it = itemsPasted[i];
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) {
            files.push(f);
          }
        }
      }
      if (files.length > 0) {
        // Build a FileList-like array — addFiles accepts File[] too
        void addFiles(files);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mergedUrlRef.current && mergedUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(mergedUrlRef.current);
      }
    };
  }, []);

  // ─── Remove ───
  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  // ─── Sort files A-Z by filename ───
  const handleSortAZ = useCallback(() => {
    setItems((prev) => [...prev].sort((a, b) => a.name.localeCompare(b.name)));
  }, []);

  // ─── Merge PDFs ───
  const handleMerge = useCallback(async () => {
    if (items.length < 2) {
      setError('Add at least 2 PDFs to merge.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setMergedBytes(null);
    setMergedSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const merged = await PDFDocument.create();
      const total = items.length;
      for (let i = 0; i < total; i += 1) {
        const item = items[i];
        try {
          const arrayBuffer = await item.file.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const pages = await merged.copyPages(src, src.getPageIndices());
          for (const page of pages) {
            merged.addPage(page);
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          if (/encrypted|password/i.test(message)) {
            setError(`Could not read ${item.name} — it looks password-protected.`);
          } else {
            setError(`Could not read ${item.name}: ${message}`);
          }
          setIsProcessing(false);
          return;
        }
        setProgress(Math.round(((i + 1) / total) * 90) + 5);
        // Yield to the event loop so the progress bar animates
        if (i % 2 === 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }
      const outBytes = await merged.save({ useObjectStreams: true, addDefaultPage: false });
      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setMergedBytes(outBytes);
      setMergedSize(blob.size);
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(`Could not merge the PDFs: ${message}`);
    } finally {
      setIsProcessing(false);
    }
  }, [items]);

  // ─── Download merged PDF ───
  const handleDownload = useCallback(() => {
    if (!mergedBytes) return;
    const outBuf = mergedBytes.slice().buffer;
    const blob = new Blob([outBuf], { type: 'application/pdf' });
    if (mergedUrlRef.current && mergedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(mergedUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    mergedUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = `merged-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (mergedUrlRef.current === url) {
        URL.revokeObjectURL(url);
        mergedUrlRef.current = null;
      }
    }, 1500);
  }, [mergedBytes]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (mergedUrlRef.current && mergedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(mergedUrlRef.current);
      mergedUrlRef.current = null;
    }
    setItems([]);
    setMergedBytes(null);
    setMergedSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
  }, []);

  const totalSize = items.reduce((sum, it) => sum + it.size, 0);
  const totalPages = items.reduce((sum, it) => sum + (it.pageCount ?? 0), 0);

  return (
    <ContentPageShell>
      <div className={items.length > 0 && !hasResult ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {items.length === 0 && (
          <PdfToolHero
            icon={<Layers className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Merge PDF"
            tagline="Combine PDFs in the order you want with just a few clicks. 100% browser-based — your files never leave your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={items.length > 0 && !hasResult ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            <div className={items.length > 0 && !hasResult ? 'w-full' : 'max-w-2xl mx-auto'}>
              {/* Hidden file input — always mounted so the workspace's "+ add"
                  floating button can trigger it even when the dropzone isn't shown. */}
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handleFileInput}
                className="hidden"
              />

              {items.length === 0 && !hasResult && (
                /* ── UPLOAD AREA (pre-upload only — workspace handles "add more" post-upload) ── */
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  ariaLabel="Upload PDFs: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple
                  buttonLabel="Select PDF files"
                />
              )}

              {items.length > 0 && !hasResult && (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-merger/" />
                  <div className="flex-1 min-w-0 compressor-workspace">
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
                    `}</style>
                    <PdfToolWorkspace
                      title="Merge PDF"
                      icon={<Layers className="h-5 w-5" />}
                      className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                      infoText="Drag the file cards to reorder them. They'll merge in left-to-right order."
                      actionLabel={`Merge ${items.length} PDF${items.length === 1 ? '' : 's'}`}
                      onAction={handleMerge}
                      isProcessing={isProcessing}
                      progress={isProcessing ? progress : null}
                      actionDisabled={items.length < 2}
                      actionHint={items.length < 2 ? 'Add at least one more PDF to enable merging.' : undefined}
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
                  leftPane={
                    <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                      {items.length === 1 ? (
                        /* ── SINGLE FILE: centered card + rotate + add more (like compressor) ── */
                        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                          <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-indigo-100 dark:border-slate-700">
                            <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                              <canvas
                                data-file-idx={0}
                                className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${(rotations[0] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                              />
                              {items[0].pageCount ? (
                                <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                  {items[0].pageCount}
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => removeItem(items[0].id)}
                                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                aria-label={`Remove ${items[0].name}`}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                              </button>
                            </div>
                            <div className="px-4 py-2.5 text-center">
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={items[0].name}>{items[0].name}</p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {formatBytes(items[0].size)}{items[0].pageCount ? ` · ${items[0].pageCount} page${items[0].pageCount === 1 ? '' : 's'}` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setRotations((prev) => ({ ...prev, [0]: ((prev[0] ?? 0) + 90) % 360 }))}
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
                      <div className="flex flex-col min-h-0">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                          {items.map((item, idx) => (
                            <div key={item.id} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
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
                                    aria-label={`Rotate ${item.name}`}
                                  >
                                    <RotateCw className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(item.id)}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-red-500"
                                    aria-label={`Remove ${item.name}`}
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                  </button>
                                </div>
                              </div>
                              <div className="px-2 py-1">
                                <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={item.name}>{item.name}</p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(item.size)}{item.pageCount ? ` · ${item.pageCount}p` : ''}</p>
                              </div>
                            </div>
                          ))}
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
                    <PdfOptionList>
                      <PdfOptionItem
                        title="Merge all files in the order shown"
                        subtitle="Files combine left-to-right as displayed above."
                        selected
                        onClick={() => {
                          /* informational row — order is implicit, nothing to toggle */
                        }}
                      />
                    </PdfOptionList>
                  }
                    />
                  </div>
                </div>
              )}

              {/* Result card */}
              {hasResult && (
                <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-foreground">Your merged PDF is ready!</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Files Merged</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{items.length}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Merged Size</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(mergedSize)}</div>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                      <Button
                        type="button"
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                        className="rounded-full px-6 py-2.5 h-auto"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a
                        href="/"
                        className="text-[11px] sm:text-xs font-semibold text-muted-foreground hover:text-foreground ml-0 sm:ml-auto"
                      >
                        Back to home
                      </a>
                    </div>
                  </CardContent>
                </Card>
              )}

              {error && (
                <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
            </div>
          </div>
        </section>

        {items.length === 0 && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Merger
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Reorder files, see page counts, instant merge. No signup, no watermark, no limits. 100% browser-based.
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
                Merge PDFs in 3 Steps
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
                Merge PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From email attachments to contracts — combine PDFs the easy way.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to merging PDF files">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Merger: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about combining multiple PDFs into one — drag-to-reorder, no quality loss, and how to plan the merge order.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Merger?</h3>
                <p>
                  A <strong>PDF merger</strong> is a tool that takes many separate PDF files and produces one combined PDF. Instead of opening each file in a viewer, screenshotting pages, or attaching five PDFs to one email, you drop all of them onto the tool, drag them into the right order, click one button, and get back a single PDF that contains every page from every file in the order you set.
                </p>
                <p>
                  Think of it as a digital stapler. You give the tool a stack of contracts, a cover page, and an appendix, tell it which goes first, and it staples them into one tidy document. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Merger?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Drag-to-reorder.</strong> Each file in the list has a drag handle on the left. Grab it and pull the file up or down to change the order. The merged PDF will combine the files in the order shown on screen, top to bottom.
                  </li>
                  <li>
                    <strong>Many files at once.</strong> Drop 2, 10, or 50 PDFs in one go. The tool reads each one, copies every page into a fresh combined PDF, and saves the result as a single file you can download.
                  </li>
                  <li>
                    <strong>No quality loss.</strong> The tool copies pages as-is. The text, fonts, and images in each PDF stay exactly the same in the merged file. There is no recompression, no re-render, no quality drop.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Merge as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Merging Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Merge, the tool does four things:
                </p>
                <p>
                  First, it creates a brand new empty PDF document in memory. Second, it loops through every file in your list in the order you set on screen. Third, for each file, it loads the PDF, walks through every page, and copies that page into the new combined PDF. Fourth, it saves the combined PDF as a single file and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDFs never leave your device. That means your contracts, financial statements, medical records, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Merger</h3>
                <p>Follow these four steps to merge many PDFs into one:</p>
                <ol>
                  <li>
                    <strong>Add your PDFs.</strong> Click the drop zone and pick many files, drag a folder of PDFs onto the zone, or paste from clipboard with Ctrl/Cmd + V. Thumbnails, filenames, and page counts appear in the list below.
                  </li>
                  <li>
                    <strong>Drag to reorder.</strong> Grab the handle on the left of any file in the list and pull it up or down. The merged PDF will combine the files in the order shown on screen, top to bottom. Take ten seconds to verify the order before you click Merge.
                  </li>
                  <li>
                    <strong>Click Merge.</strong> The tool reads each file in your browser, copies every page into a fresh combined PDF, and saves the result. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> See the merged file size and page count on the result card. Click Download to save the new PDF to your device, or Start over to merge a different set of files.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Merging</h3>
                <p>Here are three real jobs where a PDF merger saves time:</p>
                <ul>
                  <li>
                    <strong>Quarterly business report.</strong> A manager has four PDFs — a summary, a finance section, a sales section, and an operations section. Drop all four in, drag the summary to the top, click Merge, get one 60-page PDF to send to the board.
                  </li>
                  <li>
                    <strong>Contract bundle for a client.</strong> A lawyer needs to send a cover letter, the main agreement, two exhibits, and a signature page as one tidy file. Drop all five in, drag the cover letter to the top and the signature page to the bottom, click Merge, send one PDF.
                  </li>
                  <li>
                    <strong>Onboarding packet for a new hire.</strong> An HR coordinator has six PDFs — offer letter, benefits summary, tax forms, policy handbook, direct deposit form, and an emergency contact sheet. Drop all six in, drag to match the welcome flow, click Merge, email one link.
                  </li>
                </ul>

                <h3>Who Uses a PDF Merger? Industries and Roles</h3>
                <p>Lots of people need to combine PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — case bundles.</strong> Law firms merge pleadings, exhibits, motions, and cover letters into one tidy case file before filing or sending to opposing counsel.
                  </li>
                  <li>
                    <strong>HR — onboarding packets.</strong> HR teams merge offer letters, policy acknowledgments, tax forms, and benefits summaries into one new-hire packet that ships in a single email.
                  </li>
                  <li>
                    <strong>Finance — quarterly reports.</strong> Accounting teams merge the executive summary, financial statements, and notes into one quarterly PDF for the board, auditors, or investors.
                  </li>
                  <li>
                    <strong>Real estate — closing packets.</strong> Agents and title companies merge the purchase agreement, disclosures, title report, and closing statement into one bundle for buyers and sellers.
                  </li>
                  <li>
                    <strong>Education — course materials.</strong> Teachers and professors merge syllabus, schedule, readings list, and rubric into one PDF students can download at the start of the term.
                  </li>
                </ul>

                <h3>PDF Merger Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about merging PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Merge</strong></dt>
                    <dd>Combining two or more PDFs into one. The merged file contains every page from every source file in the order you set on screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Drag Handle</strong></dt>
                    <dd>The grip icon on the left of each file in the list. Grab it to drag a file up or down and change its position in the merged output.</dd>
                  </div>
                  <div>
                    <dt><strong>Page Order</strong></dt>
                    <dd>The sequence of pages in the merged PDF. The tool follows the order of files in your list, top to bottom, copying every page of each file before moving to the next.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load each file, copy its pages into a new PDF, and save the combined result.</dd>
                  </div>
                  <div>
                    <dt><strong>Quality Loss</strong></dt>
                    <dd>A drop in visible quality (blurry text, fuzzy images) after a PDF is re-saved. Our merger has zero quality loss because it copies pages as-is — no re-render.</dd>
                  </div>
                  <div>
                    <dt><strong>Browser-Based</strong></dt>
                    <dd>The whole job runs inside your web browser using JavaScript. No file is uploaded to a server. No software is installed. Everything stays on your device.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your merged PDFs will look clean and load fast:</p>
                <ul>
                  <li>
                    <strong>Check the order twice before you click Merge.</strong> A 5-second review saves you from redoing a 50-page merge. Confirm the cover page is on top and the signature page is at the bottom.
                  </li>
                  <li>
                    <strong>Use clear filenames before you drop them in.</strong> Name files like 01-Cover.pdf, 02-Summary.pdf, 03-Body.pdf. The tool will list them in numeric order, and you can spot a missing number at a glance.
                  </li>
                  <li>
                    <strong>Test with three files first.</strong> Drop three small PDFs, run the merge, and check the result. Confirm the order is right and the page count matches before you merge a 50-file batch.
                  </li>
                  <li>
                    <strong>Keep the original files.</strong> The tool builds a new merged copy — your source files stay untouched on your device. Keep both so you can fall back or re-merge later if you spot a problem.
                  </li>
                  <li>
                    <strong>Combine merger with compressor for big bundles.</strong> If your merged file is too big to email, run it through our PDF Compressor after merging. You will often shave 30 to 60 percent off the size with no visible change.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most merge problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to reorder before merging.</strong> Files drop into the list in the order you add them, which is often not the order you want. Always drag to reorder and verify before you click Merge.
                  </li>
                  <li>
                    <strong>Mixing landscape and portrait pages.</strong> If one source PDF is landscape (a wide spreadsheet) and another is portrait (a letter), the merged file will switch orientation page by page. Some viewers handle this fine, others do not.
                  </li>
                  <li>
                    <strong>Merging already-merged files.</strong> If you re-merge a PDF that was the output of a previous merge, the file grows but the page order can get tangled. Always merge from the original source files.
                  </li>
                  <li>
                    <strong>Forgetting to remove cover pages from each file.</strong> If each source PDF has its own title page, the merged file will have five title pages in a row. Strip cover pages from each source before you merge.
                  </li>
                </ul>

                <h3>PDF Merger vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF merger</strong> is the right tool when you have many separate PDFs that belong together. It bundles them into one tidy file with no quality loss. The trade-off is that the merged file is the sum of its parts — bigger, not smaller.
                </p>
                <p>
                  A <strong>PDF splitter</strong> does the opposite — it takes one big PDF and breaks it into many smaller ones, useful when a 200-page contract needs to become 10 chapter PDFs. A <strong>PDF compressor</strong> is different again — it shrinks the file size of one PDF without changing the page count. Most users keep all three around: the merger to combine, the splitter to break apart, and the compressor to slim the result. Together they cover almost every size and shape problem a PDF can have.
                </p>

                <h3>Ready to Combine Your PDFs?</h3>
                <p>
                  You now know what a PDF merger is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDFs onto the upload zone, drag them into the right order, and click Merge. In a few seconds you will have a single combined PDF ready to send, share, or archive. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF merger above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to merging PDF files">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Merger: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about combining multiple PDFs into one — drag-to-reorder, no quality loss, and how to plan the merge order.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Merger?</h3>
                <p>
                  A <strong>PDF merger</strong> is a tool that takes many separate PDF files and produces one combined PDF. Instead of opening each file in a viewer, screenshotting pages, or attaching five PDFs to one email, you drop all of them onto the tool, drag them into the right order, click one button, and get back a single PDF that contains every page from every file in the order you set.
                </p>
                <p>
                  Think of it as a digital stapler. You give the tool a stack of contracts, a cover page, and an appendix, tell it which goes first, and it staples them into one tidy document. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Merger?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Drag-to-reorder.</strong> Each file in the list has a drag handle on the left. Grab it and pull the file up or down to change the order. The merged PDF will combine the files in the order shown on screen, top to bottom.
                  </li>
                  <li>
                    <strong>Many files at once.</strong> Drop 2, 10, or 50 PDFs in one go. The tool reads each one, copies every page into a fresh combined PDF, and saves the result as a single file you can download.
                  </li>
                  <li>
                    <strong>No quality loss.</strong> The tool copies pages as-is. The text, fonts, and images in each PDF stay exactly the same in the merged file. There is no recompression, no re-render, no quality drop.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Merge as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Merging Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Merge, the tool does four things:
                </p>
                <p>
                  First, it creates a brand new empty PDF document in memory. Second, it loops through every file in your list in the order you set on screen. Third, for each file, it loads the PDF, walks through every page, and copies that page into the new combined PDF. Fourth, it saves the combined PDF as a single file and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDFs never leave your device. That means your contracts, financial statements, medical records, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Merger</h3>
                <p>Follow these four steps to merge many PDFs into one:</p>
                <ol>
                  <li>
                    <strong>Add your PDFs.</strong> Click the drop zone and pick many files, drag a folder of PDFs onto the zone, or paste from clipboard with Ctrl/Cmd + V. Thumbnails, filenames, and page counts appear in the list below.
                  </li>
                  <li>
                    <strong>Drag to reorder.</strong> Grab the handle on the left of any file in the list and pull it up or down. The merged PDF will combine the files in the order shown on screen, top to bottom. Take ten seconds to verify the order before you click Merge.
                  </li>
                  <li>
                    <strong>Click Merge.</strong> The tool reads each file in your browser, copies every page into a fresh combined PDF, and saves the result. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> See the merged file size and page count on the result card. Click Download to save the new PDF to your device, or Start over to merge a different set of files.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Merging</h3>
                <p>Here are three real jobs where a PDF merger saves time:</p>
                <ul>
                  <li>
                    <strong>Quarterly business report.</strong> A manager has four PDFs — a summary, a finance section, a sales section, and an operations section. Drop all four in, drag the summary to the top, click Merge, get one 60-page PDF to send to the board.
                  </li>
                  <li>
                    <strong>Contract bundle for a client.</strong> A lawyer needs to send a cover letter, the main agreement, two exhibits, and a signature page as one tidy file. Drop all five in, drag the cover letter to the top and the signature page to the bottom, click Merge, send one PDF.
                  </li>
                  <li>
                    <strong>Onboarding packet for a new hire.</strong> An HR coordinator has six PDFs — offer letter, benefits summary, tax forms, policy handbook, direct deposit form, and an emergency contact sheet. Drop all six in, drag to match the welcome flow, click Merge, email one link.
                  </li>
                </ul>

                <h3>Who Uses a PDF Merger? Industries and Roles</h3>
                <p>Lots of people need to combine PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — case bundles.</strong> Law firms merge pleadings, exhibits, motions, and cover letters into one tidy case file before filing or sending to opposing counsel.
                  </li>
                  <li>
                    <strong>HR — onboarding packets.</strong> HR teams merge offer letters, policy acknowledgments, tax forms, and benefits summaries into one new-hire packet that ships in a single email.
                  </li>
                  <li>
                    <strong>Finance — quarterly reports.</strong> Accounting teams merge the executive summary, financial statements, and notes into one quarterly PDF for the board, auditors, or investors.
                  </li>
                  <li>
                    <strong>Real estate — closing packets.</strong> Agents and title companies merge the purchase agreement, disclosures, title report, and closing statement into one bundle for buyers and sellers.
                  </li>
                  <li>
                    <strong>Education — course materials.</strong> Teachers and professors merge syllabus, schedule, readings list, and rubric into one PDF students can download at the start of the term.
                  </li>
                </ul>

                <h3>PDF Merger Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about merging PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Merge</strong></dt>
                    <dd>Combining two or more PDFs into one. The merged file contains every page from every source file in the order you set on screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Drag Handle</strong></dt>
                    <dd>The grip icon on the left of each file in the list. Grab it to drag a file up or down and change its position in the merged output.</dd>
                  </div>
                  <div>
                    <dt><strong>Page Order</strong></dt>
                    <dd>The sequence of pages in the merged PDF. The tool follows the order of files in your list, top to bottom, copying every page of each file before moving to the next.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load each file, copy its pages into a new PDF, and save the combined result.</dd>
                  </div>
                  <div>
                    <dt><strong>Quality Loss</strong></dt>
                    <dd>A drop in visible quality (blurry text, fuzzy images) after a PDF is re-saved. Our merger has zero quality loss because it copies pages as-is — no re-render.</dd>
                  </div>
                  <div>
                    <dt><strong>Browser-Based</strong></dt>
                    <dd>The whole job runs inside your web browser using JavaScript. No file is uploaded to a server. No software is installed. Everything stays on your device.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your merged PDFs will look clean and load fast:</p>
                <ul>
                  <li>
                    <strong>Check the order twice before you click Merge.</strong> A 5-second review saves you from redoing a 50-page merge. Confirm the cover page is on top and the signature page is at the bottom.
                  </li>
                  <li>
                    <strong>Use clear filenames before you drop them in.</strong> Name files like 01-Cover.pdf, 02-Summary.pdf, 03-Body.pdf. The tool will list them in numeric order, and you can spot a missing number at a glance.
                  </li>
                  <li>
                    <strong>Test with three files first.</strong> Drop three small PDFs, run the merge, and check the result. Confirm the order is right and the page count matches before you merge a 50-file batch.
                  </li>
                  <li>
                    <strong>Keep the original files.</strong> The tool builds a new merged copy — your source files stay untouched on your device. Keep both so you can fall back or re-merge later if you spot a problem.
                  </li>
                  <li>
                    <strong>Combine merger with compressor for big bundles.</strong> If your merged file is too big to email, run it through our PDF Compressor after merging. You will often shave 30 to 60 percent off the size with no visible change.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most merge problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to reorder before merging.</strong> Files drop into the list in the order you add them, which is often not the order you want. Always drag to reorder and verify before you click Merge.
                  </li>
                  <li>
                    <strong>Mixing landscape and portrait pages.</strong> If one source PDF is landscape (a wide spreadsheet) and another is portrait (a letter), the merged file will switch orientation page by page. Some viewers handle this fine, others do not.
                  </li>
                  <li>
                    <strong>Merging already-merged files.</strong> If you re-merge a PDF that was the output of a previous merge, the file grows but the page order can get tangled. Always merge from the original source files.
                  </li>
                  <li>
                    <strong>Forgetting to remove cover pages from each file.</strong> If each source PDF has its own title page, the merged file will have five title pages in a row. Strip cover pages from each source before you merge.
                  </li>
                </ul>

                <h3>PDF Merger vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF merger</strong> is the right tool when you have many separate PDFs that belong together. It bundles them into one tidy file with no quality loss. The trade-off is that the merged file is the sum of its parts — bigger, not smaller.
                </p>
                <p>
                  A <strong>PDF splitter</strong> does the opposite — it takes one big PDF and breaks it into many smaller ones, useful when a 200-page contract needs to become 10 chapter PDFs. A <strong>PDF compressor</strong> is different again — it shrinks the file size of one PDF without changing the page count. Most users keep all three around: the merger to combine, the splitter to break apart, and the compressor to slim the result. Together they cover almost every size and shape problem a PDF can have.
                </p>

                <h3>Ready to Combine Your PDFs?</h3>
                <p>
                  You now know what a PDF merger is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDFs onto the upload zone, drag them into the right order, and click Merge. In a few seconds you will have a single combined PDF ready to send, share, or archive. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF merger above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Combine Your PDFs?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Reorder files, merge in seconds. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Plus className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-merger/" />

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

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
