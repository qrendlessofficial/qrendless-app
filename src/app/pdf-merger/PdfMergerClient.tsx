'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  FileText,
  Upload,
  Download,
  Loader2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  ChevronUp,
  ChevronDown,
  X,
  Plus,
  Files,
  Mail,
  Briefcase,
  BookOpen,
  ScrollText,
  FileStack,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: 'Unlimited Merge', detail: 'As many PDFs as you want' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Instant Merge', detail: 'pdf-lib powered' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Merging', desc: 'Combine 2 or 20 PDFs in seconds. No waiting, no queue. The merged PDF is ready as soon as you click.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDFs never leave your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Reorder Files', desc: 'Use the up and down arrows to change the order of files. The merged PDF follows the order shown on your screen.', color: 'from-amber-600 to-amber-500' },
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
  { icon: Settings2, title: '2. Reorder If Needed', desc: 'Use the up and down arrows to change the order. Remove any file with the X button. Add more files anytime.' },
  { icon: FileDown, title: '3. Download the Merged PDF', desc: 'Click Merge PDFs. The combined PDF is built in your browser. Click Download and the file saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF merger free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Merge two PDFs or twenty — same free price forever.' },
  { q: 'How does the PDF merger work?', a: 'The tool loads each PDF you add using the pdf-lib JavaScript library. It creates a new empty PDF, copies all pages from each file in the order you set, and saves the result as one combined PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDFs never leave your device. All merging happens inside your browser using pdf-lib. There is no upload, no server, no copy of your files saved anywhere. 100% private.' },
  { q: 'Can I reorder the PDFs before merging?', a: 'Yes. Use the up and down arrows next to each file in the list to change the order. The merged PDF will combine the files in the order shown on screen, top to bottom.' },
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

  // ─── Reorder + remove ───
  const moveUp = useCallback((id: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.id === id);
      if (idx <= 0) return prev;
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  }, []);

  const moveDown = useCallback((id: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.id === id);
      if (idx < 0 || idx >= prev.length - 1) return prev;
      const next = [...prev];
      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
      return next;
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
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
                    <Files className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Combine 2 or 20 PDFs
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
                Free PDF Merger
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Combine many PDFs into one file. Drag, drop, reorder, and merge. See the page count for each file. 100% browser-based — your PDFs never leave your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <FileText className="h-4 w-4" /> Start Merging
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
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Files</span>
                </div>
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Merger Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Merge Your PDFs Now
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDFs, reorder, click Merge. 100% in your browser.
              </p>
            </div>

            <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
              {/* Upload area (always visible at top, so users can add more) */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-6 sm:p-8 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Upload PDFs: click, drag and drop, or paste from clipboard"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={handleFileInput}
                  className="hidden"
                />
                <div className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2">
                  {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                  {dragOver ? 'Drop your PDFs here' : 'Click, drop, or paste PDFs'}
                </h3>
                <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                  Pick one or many .pdf files. Reorder them in the list below. You can also paste with Ctrl+V (Cmd+V on Mac).
                </p>
              </div>

              {error && (
                <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              {/* File list (reorderable) */}
              {items.length > 0 && (
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        {items.length} file{items.length === 1 ? '' : 's'} · {totalPages} page{totalPages === 1 ? '' : 's'} · {formatBytes(totalSize)}
                      </span>
                      <button
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95"
                        aria-label="Clear all files"
                      >
                        <X className="h-3.5 w-3.5" /> Clear All
                      </button>
                    </div>
                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/40"
                        >
                          <span className="text-[10px] sm:text-xs font-bold text-muted-foreground tabular-nums w-5 sm:w-6 text-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                            <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{item.name}</p>
                            <p className="text-[10px] sm:text-[11px] text-muted-foreground tabular-nums">
                              {item.pageCount !== null ? `${item.pageCount} page${item.pageCount === 1 ? '' : 's'}` : 'pages unread'} · {formatBytes(item.size)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => moveUp(item.id)}
                              disabled={idx === 0}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-background border border-border text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors active:scale-95"
                              aria-label={`Move ${item.name} up`}
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => moveDown(item.id)}
                              disabled={idx === items.length - 1}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-background border border-border text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors active:scale-95"
                              aria-label={`Move ${item.name} down`}
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => removeItem(item.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-background border border-border text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors active:scale-95"
                              aria-label={`Remove ${item.name}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Progress bar (while processing) */}
              {isProcessing && (
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-xs sm:text-sm font-semibold text-foreground">Merging your PDFs…</span>
                      <span className="ml-auto text-xs font-bold text-primary tabular-nums">{progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Merge button */}
              {!hasResult && !isProcessing && items.length >= 1 && (
                <button
                  onClick={handleMerge}
                  disabled={items.length < 2}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm w-full sm:w-auto disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Layers className="h-4 w-4" /> Merge {items.length} PDF{items.length === 1 ? '' : 's'}
                </button>
              )}

              {/* Result card */}
              {hasResult && (
                <Card className="border-primary/40 bg-primary/5">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-foreground">Done! Your PDFs are merged.</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Files Merged</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{items.length}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Merged Size</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(mergedSize)}</div>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                      >
                        <Download className="h-4 w-4" /> Download Merged PDF
                      </button>
                      <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Start Over
                      </button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {items.length === 1 && !hasResult && !isProcessing && (
                <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                  Add at least one more PDF to enable merging.{' '}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-primary font-semibold hover:underline"
                  >
                    Add more files
                  </button>
                </p>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto">
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Zap className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Extract pages from a PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Convert PDF pages to images</p>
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

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
