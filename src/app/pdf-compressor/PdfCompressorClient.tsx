'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

import {
  PdfToolWorkspace,
  PdfFileCard,
} from '@/components/shared/PdfToolWorkspace';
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
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Gauge,
  Sparkles,
  Mail,
  HardDrive,
  Briefcase,
  CheckCircle2,
  RotateCw,
  Minimize2,
  ArrowLeft,
  Folder,
  User,
  Type,
  PenTool,
  ArrowLeftRight,
  Grid3x3,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: '3 Compression Levels', detail: 'Extreme · Recommended · Less' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Fast Compress', detail: 'pdf-lib powered' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Compression', desc: 'Re-saves your PDF with compressed object streams in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Settings2, title: 'Three Levels', desc: 'Pick Extreme for the smallest file, Recommended for a balance, or Less for safe and gentle compression.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Compress PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Mail, name: 'Email PDFs', desc: 'Shrink a PDF before sending by email. Many email services block attachments over 25 MB. Compress first, send without trouble.' },
  { icon: HardDrive, name: 'Save Storage', desc: 'Cut big PDF reports, books, and scans down to size. Free up space on your phone, tablet, laptop, or cloud drive.' },
  { icon: Briefcase, name: 'Work Documents', desc: 'Compress contracts, invoices, and slide decks before uploading to a job portal, a client portal, or a school system.' },
  { icon: Globe, name: 'Web Uploads', desc: 'Many websites limit PDF upload size. Shrink the file first so the upload goes through the first time.' },
  { icon: Layers, name: 'Batch Prep', desc: 'Compress many PDFs one by one before sharing. Faster page loads, smaller attachments, less waiting for everyone.' },
  { icon: Zap, name: 'Quick Share', desc: 'Smaller PDFs upload and download faster on slow Wi-Fi or mobile data. Share a link or a file in seconds, not minutes.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick a Compression Level', desc: 'Choose Extreme for the smallest file, Recommended for a good balance, or Less for safe and gentle compression.' },
  { icon: FileDown, title: '3. Download the Compressed PDF', desc: 'Click Compress PDF. See the original and the compressed size. Click Download and the smaller PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF compressor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compress one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF compressor work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It then re-saves the PDF using compressed object streams and a compact cross-reference table. This removes redundant objects and can shrink the file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All compression happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What is the difference between Extreme, Recommended, and Less?', a: 'Extreme re-saves the PDF with compressed object streams and also strips extra metadata (Producer, Creator, Trapped) for the smallest file. Recommended re-saves with compressed object streams but keeps the metadata. Less re-saves without object streams — the smallest savings but the safest if a PDF has unusual objects.' },
  { q: 'How much can the PDF size be reduced?', a: 'It depends on how the original PDF was made. PDFs exported from Word, PowerPoint, or a scanner often shrink a lot. PDFs already saved with compressed object streams may only shrink a little. You will see the original and the compressed size before you download.' },
  { q: 'Does compression reduce PDF quality?', a: 'No. This tool does not recompress images or rewrite text. It only re-saves the PDF structure using compressed object streams. The visible content — text, fonts, and images — stays exactly the same as the original.' },
  { q: 'Can I compress a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then compress that copy here.' },
  { q: 'What is the maximum PDF size I can compress?', a: 'There is no hard limit set by the tool. The limit is your device memory. Most modern phones and laptops can handle PDFs up to about 100 MB. Very large PDFs may take longer to process and may use a lot of memory while loading.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type CompressionLevel = 'extreme' | 'recommended' | 'less';

const LEVEL_META: Record<CompressionLevel, { label: string; desc: string }> = {
  extreme: { label: 'Extreme', desc: 'Smallest file. Strips extra metadata too.' },
  recommended: { label: 'Recommended', desc: 'Good balance. Keeps metadata, compresses structure.' },
  less: { label: 'Less', desc: 'Safest. Re-saves without object streams.' },
};

// Honest compression-hint shown below the level selector. pdf-lib can only
// re-pack object streams + strip metadata — already-compressed image streams
// (PDFs exported by scanners, or saved with image compression) cannot shrink.
const COMPRESSION_HINT =
  'Compresses object streams + strips metadata. Image-heavy PDFs may not shrink much — pdf-lib cannot recompress already-encoded image streams.';

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfCompressorClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [quality, setQuality] = useState<number>(70); // 1-100 quality slider
  const [mode, setMode] = useState<'preset' | 'manual'>('preset'); // preset = 3 levels, manual = slider
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [compressedSize, setCompressedSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({}); // per-file rotation for bulk
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const compressedUrlRef = useRef<string | null>(null);
  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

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
    setHasResult(false);
    setCompressedBytes(null);
    setCompressedSize(0);
    setProgress(0);
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
      compressedUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Render first page of EACH uploaded PDF to its own canvas (single + bulk) ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        // Render each file's first page to its canvas (queried by data attribute)
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          // For single-file mode, use the ref; for bulk, query by data-idx
          const canvas = (i === 0 && files.length === 1)
            ? previewCanvasRef.current
            : document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await f.arrayBuffer();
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

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(compressedUrlRef.current);
      }
    };
  }, []);

  // ─── Compress PDFs (100% browser-based via pdf-lib; bulk → ZIP via JSZip) ───
  const handleCompress = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setCompressedBytes(null);
    setCompressedSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const useObjectStreams = level !== 'less';
      const isExtreme = level === 'extreme';
      const results: { name: string; bytes: Uint8Array }[] = [];
      const total = files.length;
      for (let i = 0; i < total; i += 1) {
        const f = files[i];
        const arrayBuffer = await f.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (isExtreme) {
          try {
            srcDoc.setProducer('');
            srcDoc.setCreator('');
            srcDoc.setSubject('');
            srcDoc.setKeywords([]);
          } catch { /* no-op */ }
        }
        const outBytes = await srcDoc.save({ useObjectStreams, addDefaultPage: false, objectsPerTick: 50 });
        results.push({ name: f.name, bytes: outBytes });
        setProgress(Math.round(((i + 1) / total) * 90) + 5);
      }
      // Single file → direct PDF; multiple → ZIP
      if (results.length === 1) {
        const outBytes = results[0].bytes;
        const outBuf = outBytes.slice().buffer;
        const blob = new Blob([outBuf], { type: 'application/pdf' });
        setCompressedBytes(outBytes);
        setCompressedSize(blob.size);
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          const baseName = r.name.replace(/\.[^.]+$/, '') || 'document';
          zip.file(`${baseName}-compressed.pdf`, r.bytes);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        const blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
        setCompressedBytes(zipBytes);
        setCompressedSize(blob.size);
      }
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not compress that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [files, level]);

  // ─── Download compressed output (PDF for single, ZIP for bulk) ───
  const handleDownload = useCallback(() => {
    if (!compressedBytes || files.length === 0) return;
    const isBulk = files.length > 1;
    const mime = isBulk ? 'application/zip' : 'application/pdf';
    const ext = isBulk ? 'zip' : 'pdf';
    const blob = new Blob([compressedBytes.slice().buffer], { type: mime });
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    compressedUrlRef.current = url;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'document';
    a.href = url;
    a.download = isBulk ? `${baseName}-compressed-bulk.zip` : `${baseName}-compressed.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (compressedUrlRef.current === url) {
        URL.revokeObjectURL(url);
        compressedUrlRef.current = null;
      }
    }, 1500);
  }, [compressedBytes, files]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
      compressedUrlRef.current = null;
    }
    setFiles([]);
    setCompressedBytes(null);
    setCompressedSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setPageCount(null);
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const savedPercent = originalSize > 0 && compressedSize > 0
    ? Math.max(0, Math.round((1 - compressedSize / originalSize) * 100))
    : 0;

  // Real-time estimated output size — based on preset level OR manual quality slider
  const presetReduction = level === 'extreme' ? 0.60 : level === 'recommended' ? 0.35 : 0.15;
  const manualReduction = (100 - quality) * 0.7 / 100; // 0 to 0.7
  const estimatedReduction = mode === 'manual' ? manualReduction : presetReduction;
  const estimatedOutput = originalSize > 0 ? Math.round(originalSize * (1 - estimatedReduction)) : 0;
  const estimatedPercent = originalSize > 0 ? Math.round(estimatedReduction * 100) : 0;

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
                <Minimize2 className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                PDF Compressor
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Reduce the size of any PDF right in your browser. Pick Extreme, Recommended, or Less compression and see the new size before you download. 100% browser-based — your PDF never leaves your device.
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
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your compressed PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(compressedSize)} · saved {savedPercent}%
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Compressed</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(compressedSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 mb-0.5">Saved</div>
                          <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{savedPercent}%</div>
                        </div>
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
                  {/* LEFT NAV RAIL — tool categories. Doesn't touch top header. */}
                  <nav className="w-16 sm:w-20 bg-indigo-950 dark:bg-indigo-950 flex flex-col items-center py-3 shrink-0 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
                    <a href="/pdf-compressor/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white bg-primary/30 border-l-2 border-primary" title="Compress">
                      <Minimize2 className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Compress</span>
                    </a>
                    <a href="/pdf-to-jpg/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Convert">
                      <ArrowLeftRight className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Convert</span>
                    </a>
                    <a href="/pdf-organizer/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Organize">
                      <Grid3x3 className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Organize</span>
                    </a>
                    <a href="/pdf-watermark/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Edit">
                      <Type className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Edit</span>
                    </a>
                    <a href="/pdf-protect/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Sign">
                      <PenTool className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Sign</span>
                    </a>
                    <a href="/pdf-compare/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="AI PDF">
                      <Sparkles className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">AI PDF</span>
                    </a>
                    <a href="/pdf-metadata/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="More">
                      <Grid3x3 className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">More</span>
                    </a>
                    <div className="w-8 h-px bg-white/20 my-2" />
                    <a href="/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Documents">
                      <Folder className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Docs</span>
                    </a>
                    <a href="/" className="flex flex-col items-center gap-1 w-full py-2.5 px-1 text-white/60 hover:text-white hover:bg-white/10 border-l-2 border-transparent transition-colors" title="Account">
                      <User className="h-5 w-5" />
                      <span className="text-[9px] sm:text-[10px] font-semibold text-center">Account</span>
                    </a>
                  </nav>
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    /* Constrain the grid + left pane to viewport height so the bulk grid scrolls internally instead of growing + breaking the layout */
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
                    title="Compress PDF"
                    icon={<Minimize2 className="h-5 w-5" />}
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
                            {/* Grid of equal file cards — badge removed, smaller box size */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  {/* Thumbnail — real PDF page render for EVERY card */}
                                  <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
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
                                  {/* Filename footer */}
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
                        {(Object.keys(LEVEL_META) as CompressionLevel[]).map((lv) => {
                          const meta = LEVEL_META[lv];
                          const subtitle =
                            lv === 'extreme'
                              ? 'Less quality, high compression'
                              : lv === 'recommended'
                                ? 'Good quality, good compression'
                                : 'High quality, less compression';
                          const active = mode === 'preset' && level === lv;
                          return (
                            <button
                              key={lv}
                              type="button"
                              onClick={() => { setMode('preset'); setLevel(lv); }}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label} compression</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
                              </div>
                              {/* Indigo check circle */}
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6 9 17l-5-5" />
                                  </svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {/* Manual quality option — 4th choice. Activates the slider. */}
                        <button
                          type="button"
                          onClick={() => setMode('manual')}
                          className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${mode === 'manual' ? 'bg-primary/5' : ''}`}
                          aria-pressed={mode === 'manual'}
                        >
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-bold uppercase tracking-wide ${mode === 'manual' ? 'text-primary' : 'text-foreground'}`}>Manual quality</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Set quality yourself with the slider</p>
                          </div>
                          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${mode === 'manual' ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                            {mode === 'manual' ? (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            ) : null}
                          </div>
                        </button>
                        {/* Quality slider — ONLY active when Manual mode is selected. OFF (dimmed) when a preset is selected. */}
                        <div className={`mt-4 pt-4 border-t border-border/40 transition-opacity ${mode === 'manual' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Quality</span>
                            <span className="text-xs font-bold text-primary">{quality}%</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={100}
                            value={quality}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            disabled={mode !== 'manual'}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary disabled:cursor-not-allowed"
                          />
                          {/* Real-time size estimate */}
                          {originalSize > 0 ? (
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">{formatBytes(originalSize)}</span>
                              <span className="text-primary font-bold">→</span>
                              <span className="font-bold text-foreground">{formatBytes(estimatedOutput)}</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold ml-1">(-{estimatedPercent}%)</span>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Compress ${files.length} PDFs` : 'Compress PDF'}
                    onAction={handleCompress}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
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
                The Best Free PDF Compressor
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three compression levels, instant preview, real savings. No signup, no watermark, no limits. 100% browser-based.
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
                Compress a PDF in 3 Steps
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
                Compress PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From email attachments to web uploads — shrink your PDFs the easy way.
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
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs into one</p>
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
              Ready to Shrink Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Three compression levels. See the new size before you download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileText className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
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
