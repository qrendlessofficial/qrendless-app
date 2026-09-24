'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  PdfToolWorkspace,
  PdfFileCard,
  PdfModeTab,
  PdfPillSelect,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  FileText,
  UploadCloud,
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
  Scissors,
  Archive,
  Mail,
  Briefcase,
  BookOpen,
  FileStack,
  SplitSquareHorizontal,
  HardDrive,
  GitBranch,
  Columns2,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Scissors, label: '4 Split Modes', detail: 'Ranges · Pages · Size · Every N' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Archive, label: 'ZIP Download', detail: 'All splits in one file' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Splitting', desc: 'Break a PDF into many smaller PDFs in seconds. No waiting, no queue. The splits are ready as soon as you click.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and JSZip do all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Four Split Modes', desc: 'Pick page ranges like 1-3, 5-7. Split into one PDF per page. Or split every N pages into chunks. Or split by target size in KB. Whatever you need.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Split PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Mail, name: 'Send One Page', desc: 'Need to send only page 3 of a 50-page PDF? Split it out and email just that one page. Faster for you and the reader.' },
  { icon: BookOpen, name: 'Split a Book', desc: 'Break a long PDF book into chapters. Each chapter becomes its own PDF you can read or share separately.' },
  { icon: Briefcase, name: 'Work Documents', desc: 'Pull out the signature page, the cover page, or the appendix from a contract. Share the right pages only.' },
  { icon: FileStack, name: 'Form Pages', desc: 'Split a 10-page form into 10 one-page files. Each form is filled out and saved on its own.' },
  { icon: SplitSquareHorizontal, name: 'Magazine Articles', desc: 'An article in a magazine PDF starts on page 5 and ends on page 8. Use 5-8 to pull the whole article.' },
  { icon: Archive, name: 'Batch Archive', desc: 'Split a big report into smaller chunks so each one opens fast and is easy to store and search.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick a Split Mode', desc: 'Choose page ranges (like 1-3, 5-7, 10), one PDF per page, or split every N pages. Type your numbers in the box.' },
  { icon: FileDown, title: '3. Download the ZIP', desc: 'Click Split PDF. The splits are built in your browser, zipped with JSZip, and offered as one download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF splitter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Split one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF splitter work?', a: 'The tool loads your PDF using the pdf-lib JavaScript library. It reads the page count, then splits the PDF into smaller PDFs based on your settings — page ranges, one page per file, or chunks of N pages. Each split is zipped with JSZip so you download one ZIP archive.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All splitting happens inside your browser using pdf-lib and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What are page ranges?', a: 'A page range tells the tool which pages to put in each split. For example, 1-3 means pages 1 through 3. 5-7 means pages 5 through 7. A single number like 10 means just page 10. You can mix them: 1-3, 5-7, 10 creates three splits.' },
  { q: 'Can I split every page into its own PDF?', a: 'Yes. Pick the "Split into individual pages" option. The tool will create one small PDF for each page of your PDF. For a 10-page PDF you get 10 small PDFs, all in one ZIP.' },
  { q: 'Can I split every N pages?', a: 'Yes. Pick the "Split every N pages" option and type a number N. The tool will create a new split every N pages. For a 10-page PDF with N=3 you get 4 splits: pages 1-3, 4-6, 7-9, and 10.' },
  { q: 'Does splitting reduce PDF quality?', a: 'No. Splitting copies pages as-is into new PDFs. The text, fonts, and images stay exactly the same as the original. There is no recompression or quality loss.' },
  { q: 'Can I split a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then split that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type SplitMode = 'ranges' | 'individual' | 'every' | 'size';

interface SplitResult {
  name: string;
  size: number;
  pageCount: number;
}

/**
 * Parse a ranges string like "1-3, 5-7, 10" into an array of page-index arrays
 * (0-based). Invalid tokens are skipped. Pages outside the PDF are clamped.
 * Example: "1-3, 5-7, 10" with totalPages=10 → [[0,1,2],[4,5,6],[9]]
 */
function parseRanges(input: string, totalPages: number): number[][] {
  const out: number[][] = [];
  const tokens = input.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
  for (const tok of tokens) {
    const dash = tok.indexOf('-');
    if (dash >= 0) {
      const left = tok.slice(0, dash).trim();
      const right = tok.slice(dash + 1).trim();
      const start = parseInt(left, 10);
      const end = parseInt(right, 10);
      if (Number.isNaN(start) || Number.isNaN(end) || start < 1 || end < 1) continue;
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      const arr: number[] = [];
      for (let p = lo; p <= hi; p += 1) {
        if (p >= 1 && p <= totalPages) {
          arr.push(p - 1);
        }
      }
      if (arr.length > 0) out.push(arr);
    } else {
      const single = parseInt(tok, 10);
      if (!Number.isNaN(single) && single >= 1 && single <= totalPages) {
        out.push([single - 1]);
      }
    }
  }
  return out;
}

function chunkPages(totalPages: number, n: number): number[][] {
  const out: number[][] = [];
  if (n < 1) return out;
  for (let i = 0; i < totalPages; i += n) {
    const chunk: number[] = [];
    for (let j = i; j < Math.min(i + n, totalPages); j += 1) {
      chunk.push(j);
    }
    out.push(chunk);
  }
  return out;
}

/**
 * Greedily group pages into chunks where each chunk's total page-byte-size
 * is approximately <= sizeLimitBytes. Pages that on their own exceed the
 * limit become singletons. pageSizes must be a 0-based array of single-page
 * PDF byte sizes (in the same order as the source PDF).
 */
function chunkBySize(pageSizes: number[], sizeLimitBytes: number): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  let curBytes = 0;
  for (let i = 0; i < pageSizes.length; i += 1) {
    const sz = pageSizes[i];
    if (sz > sizeLimitBytes) {
      // Page alone exceeds limit — give it its own chunk
      if (cur.length > 0) { out.push(cur); cur = []; curBytes = 0; }
      out.push([i]);
      continue;
    }
    if (curBytes + sz > sizeLimitBytes) {
      if (cur.length > 0) out.push(cur);
      cur = [i];
      curBytes = sz;
    } else {
      cur.push(i);
      curBytes += sz;
    }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

function buildPreviewLabel(arr: number[][]): string {
  return arr
    .map((group) => {
      if (group.length === 0) return '';
      if (group.length === 1) return `${group[0] + 1}`;
      const first = group[0] + 1;
      const last = group[group.length - 1] + 1;
      const isConsecutive = group.every((v, i) => i === 0 || v === group[i - 1] + 1);
      return isConsecutive ? `${first}-${last}` : group.map((v) => v + 1).join(',');
    })
    .filter(Boolean)
    .join(', ');
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfSplitterClient() {
  const [files, setFiles] = useState<File[]>([]);
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangesInput, setRangesInput] = useState<string>('1-3, 5-7, 10');
  const [everyN, setEveryN] = useState<number>(5);
  const [sizeKB, setSizeKB] = useState<number>(500);
  const [splitResults, setSplitResults] = useState<SplitResult[]>([]);
  const [zipBytes, setZipBytes] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipUrlRef = useRef<string | null>(null);

  // ─── Add files (bulk) ───
  const addFiles = useCallback(async (newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setSplitResults([]);
    setZipBytes(null);
    setProgress(0);
    setRotations({});
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setFiles(prev => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Read page count from the first file
    try {
      const { PDFDocument } = await import('pdf-lib');
      const arrayBuffer = await pdfs[0].arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setPageCount(doc.getPageCount());
      if (doc.getPageCount() >= 10) {
        setRangesInput('1-3, 5-7, 10');
      } else if (doc.getPageCount() >= 3) {
        setRangesInput(`1-${doc.getPageCount()}`);
      } else {
        setRangesInput('1');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not read that PDF: ${message}`);
      }
      setPageCount(0);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) void addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) void addFiles(e.dataTransfer.files);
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
        void addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(zipUrlRef.current);
      }
    };
  }, []);

  // ─── Render first page of EACH uploaded PDF to canvas ───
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
          const canvas = document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await files[i].arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            if (i === 0) setPageCount(doc.numPages);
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
          } catch { /* skip */ }
        }
      } catch { /* pdfjs failed */ }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── Computed splits preview (depends on mode, ranges, everyN, pageCount) ───
  // For 'size' mode we don't compute the actual splits here (expensive — we
  // would need to render each single-page PDF). Instead we show a rough
  // estimate based on the source file's average page byte size.
  const previewSplits: number[][] = pageCount > 0
    ? mode === 'ranges'
      ? parseRanges(rangesInput, pageCount)
      : mode === 'individual'
        ? Array.from({ length: pageCount }, (_, i) => [i])
        : mode === 'every'
          ? chunkPages(pageCount, everyN)
          : [] // 'size' — no free preview
    : [];

  // Rough chunk count for 'size' mode (estimate only).
  const sizeChunksEstimate = (pageCount > 0 && originalSize > 0 && sizeKB > 0)
    ? Math.max(1, Math.ceil(originalSize / (sizeKB * 1024)))
    : 0;

  // ─── Split PDF ───
  const handleSplit = useCallback(async () => {
    if (!originalFile || pageCount === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setSplitResults([]);
    setZipBytes(null);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(15);

      let groups: number[][] = [];
      if (mode === 'ranges') {
        groups = parseRanges(rangesInput, pageCount);
        if (groups.length === 0) {
          setError('No valid page ranges. Use the format 1-3, 5-7, 10 with pages that exist in your PDF.');
          setIsProcessing(false);
          return;
        }
      } else if (mode === 'individual') {
        groups = Array.from({ length: pageCount }, (_, i) => [i]);
      } else if (mode === 'every') {
        groups = chunkPages(pageCount, everyN);
        if (groups.length === 0) {
          setError('Please type a number N of 1 or more for "Split every N pages".');
          setIsProcessing(false);
          return;
        }
      } else {
        // mode === 'size' — pre-compute each single-page PDF's byte size,
        // then greedily chunk by accumulated size.
        const limitBytes = Math.max(1, sizeKB) * 1024;
        const pageSizes: number[] = [];
        for (let i = 0; i < pageCount; i += 1) {
          const tmp = await PDFDocument.create();
          const [p] = await tmp.copyPages(srcDoc, [i]);
          tmp.addPage(p);
          const tmpBytes = await tmp.save({ useObjectStreams: true, addDefaultPage: false });
          pageSizes.push(tmpBytes.length);
          setProgress(15 + Math.round(((i + 1) / pageCount) * 35));
          if (i % 4 === 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
        }
        groups = chunkBySize(pageSizes, limitBytes);
        if (groups.length === 0) {
          setError('Could not split by size — please try a larger size limit.');
          setIsProcessing(false);
          return;
        }
      }

      const zip = new JSZip();
      const outResults: SplitResult[] = [];
      const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'document';
      const total = groups.length;
      const usedNames = new Set<string>();

      for (let g = 0; g < total; g += 1) {
        const group = groups[g];
        if (group.length === 0) continue;
        const out = await PDFDocument.create();
        const copied = await out.copyPages(srcDoc, group);
        for (const page of copied) {
          out.addPage(page);
        }
        const outBytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
        const outBuf = outBytes.slice().buffer;
        const blob = new Blob([outBuf], { type: 'application/pdf' });

        // Build a clean file name based on the actual page numbers (1-based)
        const humanPages = group.map((p) => p + 1);
        let nameSuffix: string;
        if (group.length === 1) {
          nameSuffix = `page-${humanPages[0]}`;
        } else {
          const first = humanPages[0];
          const last = humanPages[humanPages.length - 1];
          const isConsecutive = humanPages.every((v, i) => i === 0 || v === humanPages[i - 1] + 1);
          nameSuffix = isConsecutive ? `pages-${first}-${last}` : `pages-${humanPages.join('-')}`;
        }
        let name = `${baseName}-${nameSuffix}.pdf`;
        let counter = 1;
        while (usedNames.has(name)) {
          counter += 1;
          name = `${baseName}-${nameSuffix}-${counter}.pdf`;
        }
        usedNames.add(name);
        zip.file(name, blob);
        outResults.push({ name, size: blob.size, pageCount: group.length });

        setProgress(Math.round(((g + 1) / total) * 75) + 15);
        if (g % 3 === 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }

      setSplitResults(outResults);
      setProgress(95);

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/zip',
      });
      if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(zipUrlRef.current);
      }
      setZipBytes(zipBlob);
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not split that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, pageCount, mode, rangesInput, everyN, sizeKB]);

  // ─── Download ZIP ───
  const handleDownload = useCallback(() => {
    if (!zipBytes) return;
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
    }
    const url = URL.createObjectURL(zipBytes);
    zipUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'document';
    a.download = `${baseName}-split.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (zipUrlRef.current === url) {
        URL.revokeObjectURL(url);
        zipUrlRef.current = null;
      }
    }, 1500);
  }, [zipBytes, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (zipUrlRef.current && zipUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setFiles([]);
    setPageCount(0);
    setSplitResults([]);
    setZipBytes(null);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setRotations({});
    setIsProcessing(false);
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (clean white, ilovepdf-style)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 lg:pt-16 pb-2 sm:pb-3">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-3 sm:mb-4">
                <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
                  <Scissors className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Split PDF
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Split a PDF by page ranges, by size, or extract every page into separate files. Download all as a ZIP. 100% browser-based.
              </p>
              <div className="mt-3 sm:mt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Shield className="h-3 w-3 text-primary" /> 100% Browser-Based
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Star className="h-3 w-3 text-amber-500" /> No Signup
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 border border-border/60 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-foreground/80">
                  <Archive className="h-3 w-3 text-primary" /> ZIP Download
                </span>
              </div>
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
          <div className={originalFile && !hasResult ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            <div className={originalFile && !hasResult ? 'w-full' : 'max-w-2xl mx-auto'}>
              {!originalFile ? (
                /* ── UPLOAD AREA ── */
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
                  aria-label="Upload PDF: click, drag and drop, or paste from clipboard"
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
                    {isProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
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
              ) : hasResult ? (
                /* ── RESULT CARD (post-process — unchanged from prior audit) ── */
                <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        Your splits are ready! {splitResults.length} file{splitResults.length === 1 ? '' : 's'} created.
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Files in ZIP</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{splitResults.length}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">ZIP Size</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{zipBytes ? formatBytes(zipBytes.size) : '—'}</div>
                      </div>
                    </div>
                    {/* File list preview */}
                    <div className="mb-4 max-h-40 overflow-y-auto rounded-lg border border-border/40 bg-background/40">
                      <table className="w-full text-[10px] sm:text-[11px]">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="text-left px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">File</th>
                            <th className="text-right px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">Pages</th>
                            <th className="text-right px-2 sm:px-3 py-1.5 font-semibold text-muted-foreground">Size</th>
                          </tr>
                        </thead>
                        <tbody>
                          {splitResults.map((r) => (
                            <tr key={r.name} className="border-t border-border/30">
                              <td className="px-2 sm:px-3 py-1.5 text-foreground truncate max-w-[60%]" title={r.name}>{r.name}</td>
                              <td className="px-2 sm:px-3 py-1.5 text-right tabular-nums text-muted-foreground">{r.pageCount}</td>
                              <td className="px-2 sm:px-3 py-1.5 text-right tabular-nums text-muted-foreground">{formatBytes(r.size)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                      <Button
                        type="button"
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Download className="h-4 w-4" /> Download ZIP ({splitResults.length} file{splitResults.length === 1 ? '' : 's'})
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
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-splitter/" />
                  <div className="flex-1 min-w-0 compressor-workspace">
                    {/* Persistent file input — always in DOM so "Add more" works post-upload */}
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
                    <PdfToolWorkspace
                      title="Split PDF"
                      icon={<Scissors className="h-5 w-5" />}
                      className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                      actionLabel="Split PDF"
                      onAction={handleSplit}
                      isProcessing={isProcessing}
                      progress={isProcessing ? progress : null}
                      actionDisabled={pageCount === 0}
                      actionHint={pageCount > 0 ? `${pageCount} page${pageCount === 1 ? '' : 's'} · ${formatBytes(originalSize)} · Split outputs a ZIP of multiple PDFs.` : 'Reading PDF…'}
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
                      {files.length === 1 ? (
                        /* ── SINGLE FILE: centered card + rotate + add more (like compressor) ── */
                        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                          <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-indigo-100 dark:border-slate-700">
                            <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                              <canvas
                                data-file-idx={0}
                                className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${(rotations[0] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                              />
                              {pageCount > 0 ? (
                                <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                  {pageCount}
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => setFiles(prev => prev.filter((_, i) => i !== 0))}
                                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                aria-label={`Remove ${files[0].name}`}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                              </button>
                            </div>
                            <div className="px-4 py-2.5 text-center">
                              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={files[0].name}>{files[0].name}</p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {formatBytes(files[0].size)}{pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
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
                                    onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))}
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
                    <div className="space-y-4">
                      {/* Mode tabs (3 — Range / Pages / Size) */}
                      <div className="grid grid-cols-3 gap-2">
                        <PdfModeTab
                          active={mode === 'ranges'}
                          onClick={() => setMode('ranges')}
                          icon={<Columns2 className="h-full w-full" />}
                          label="Range"
                        />
                        <PdfModeTab
                          active={mode === 'individual' || mode === 'every'}
                          onClick={() => setMode(mode === 'every' ? 'every' : 'individual')}
                          icon={<GitBranch className="h-full w-full" />}
                          label="Pages"
                        />
                        <PdfModeTab
                          active={mode === 'size'}
                          onClick={() => setMode('size')}
                          icon={<HardDrive className="h-full w-full" />}
                          label="Size"
                        />
                      </div>

                      {/* Range mode — text input for ranges like "1-3, 5-7, 10" */}
                      {mode === 'ranges' && (
                        <div>
                          <Label htmlFor="split-ranges" className="text-[10px] font-semibold">Page ranges</Label>
                          <Input
                            id="split-ranges"
                            type="text"
                            value={rangesInput}
                            onChange={(e) => setRangesInput(e.target.value)}
                            placeholder="1-3, 5-7, 10"
                            className="mt-1 text-sm h-10 tabular-nums"
                          />
                          <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                            Use commas to separate. 1-3 means pages 1, 2, and 3. A single number means just that page.
                          </p>
                        </div>
                      )}

                      {/* Pages mode — pill select: Extract Every Page | Every N Pages */}
                      {(mode === 'individual' || mode === 'every') && (
                        <div className="space-y-3">
                          <PdfPillSelect<'individual' | 'every'>
                            value={mode === 'every' ? 'every' : 'individual'}
                            onChange={(v) => setMode(v)}
                            options={[
                              { value: 'individual', label: 'Every Page', icon: <FileText className="h-3 w-3" /> },
                              { value: 'every', label: 'Every N Pages', icon: <Layers className="h-3 w-3" /> },
                            ]}
                          />
                          {mode === 'individual' && (
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Each page becomes its own small PDF. For a {pageCount}-page PDF you get {pageCount} files in the ZIP.
                            </p>
                          )}
                          {mode === 'every' && (
                            <div>
                              <Label htmlFor="split-every-n" className="text-[10px] font-semibold">Pages per split (N)</Label>
                              <Input
                                id="split-every-n"
                                type="number"
                                min={1}
                                max={pageCount > 0 ? pageCount : 1000}
                                value={everyN}
                                onChange={(e) => setEveryN(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                className="mt-1 text-sm h-10 tabular-nums w-32"
                              />
                              <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                                A new split starts every N pages. For a {pageCount}-page PDF with N={everyN} you get {Math.max(1, Math.ceil(pageCount / everyN))} splits.
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Size mode — KB target input */}
                      {mode === 'size' && (
                        <div>
                          <Label htmlFor="split-size-kb" className="text-[10px] font-semibold">Target size per split (KB)</Label>
                          <Input
                            id="split-size-kb"
                            type="number"
                            min={1}
                            value={sizeKB}
                            onChange={(e) => setSizeKB(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                            className="mt-1 text-sm h-10 tabular-nums w-32"
                          />
                          <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                            Pages are packed greedily into each split until the next page would exceed {sizeKB} KB. Single pages larger than the limit become their own split. Estimated output: ~{sizeChunksEstimate} split{sizeChunksEstimate === 1 ? '' : 's'}.
                          </p>
                        </div>
                      )}

                      {/* Live preview (ranges mode only — non-ranges are in leftPane) */}
                      {mode === 'ranges' && previewSplits.length > 0 && (
                        <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                          <div className="text-[10px] font-semibold text-muted-foreground mb-1">
                            Preview — {previewSplits.length} split{previewSplits.length === 1 ? '' : 's'} will be created:
                          </div>
                          <p className="text-[11px] text-foreground font-mono break-words tabular-nums leading-snug">
                            {buildPreviewLabel(previewSplits)}
                          </p>
                        </div>
                      )}
                    </div>
                  }
                />
                  </div>
                </div>
              )}

              {error && !hasResult && (
                <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
            </div>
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
                The Best Free PDF Splitter
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Four split modes, live preview, ZIP download. No signup, no watermark, no limits. 100% browser-based.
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
                Split a PDF in 3 Steps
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
                Split PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From email attachments to form pages — split PDFs the easy way.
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
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs into one</p>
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
              Ready to Split Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Four split modes. ZIP download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Scissors className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
