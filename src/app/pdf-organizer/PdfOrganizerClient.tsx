'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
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
  Boxes,
  FileType,
  FileImage,
  RotateCw,
  RotateCcw,
  Trash2,
  GripVertical,
  Eye,
  Wand2,
  ScrollText,
  CheckCircle2,
  LayoutGrid,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: 'Reorder + Rotate + Delete', detail: 'All in one tool' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Visual Thumbnails', detail: 'See every page' },
];

const FEATURE_CARDS = [
  { icon: Wand2, title: 'All-in-One Organizer', desc: 'Reorder pages, rotate individual pages 90°, and delete pages you do not need. One simple visual grid. One click to download the new PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdfjs-dist renders the thumbnails, pdf-lib rebuilds the new PDF. All inside your browser. No uploads.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Eye, title: 'Visual Thumbnails', desc: 'See every page as a thumbnail before you decide. Drag to move, click to rotate, click X to delete. What you see is what you download.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Organize PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Fix Page Order', desc: 'Some pages landed in the wrong spot — a cover page came last, a summary is in the middle. Drag to reorder in seconds.' },
  { icon: RotateCw, name: 'Fix Sideways Pages', desc: 'A scanned page came out sideways. Click rotate on just that page. No need to rotate the whole document.' },
  { icon: Trash2, name: 'Remove Blank Pages', desc: 'Scanners often add blank back-sides. Click X on each blank page to drop it from the final PDF. Smaller, cleaner file.' },
  { icon: Boxes, name: 'Build a Chapter', desc: 'Pick the pages you want for a quick chapter PDF. Delete the rest. Reorder what stays. Save the result as one new PDF.' },
  { icon: FileDown, name: 'Drop Cover and Back', desc: 'Send only the content pages. Drop the cover, the table of contents, or the appendix. Keep the parts that matter to your reader.' },
  { icon: Globe, name: 'Mobile Cleanup', desc: 'Got a PDF on your phone with extra pages? Open this tool in the browser, trim the file, save the smaller PDF. No app install.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Page thumbnails appear in a grid. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Reorder, Rotate, Delete', desc: 'Drag any thumbnail to a new spot. Click the rotate button to turn a page 90°. Click X to delete a page. Page numbers update as you go.' },
  { icon: FileDown, title: '3. Organize and Download', desc: 'Click "Organize and Download". pdf-lib rebuilds the PDF in the new order with rotations and deletions applied. The new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF organizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Organize one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF organizer work?', a: 'The tool loads your PDF in your browser using pdfjs-dist to render page thumbnails. You drag thumbnails to reorder, click rotate to turn a page 90° clockwise, and click X to delete a page. When you click Organize and Download, pdf-lib rebuilds the PDF in the new order with the rotations applied and the deleted pages removed. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All thumbnail rendering and PDF rebuilding happens inside your browser using pdfjs-dist and pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Can I reorder pages?', a: 'Yes. Each page thumbnail is a draggable card. Drag a thumbnail left or right to a new position. The page numbers update automatically. You can reorder a few pages or sort the whole document. The new order is saved in the downloaded PDF.' },
  { q: 'Can I rotate only some pages?', a: 'Yes. Each thumbnail has a rotate button. Click it to turn that page 90° clockwise. Click again to turn 180°. Click three times to turn 270° (which is 90° counterclockwise). You can rotate one page or many — each page keeps its own rotation.' },
  { q: 'Can I delete pages I do not need?', a: 'Yes. Each thumbnail has an X button. Click it to remove that page from the new PDF. The original file on your device is not changed — you can re-upload the original any time. The download only contains the pages you kept.' },
  { q: 'What is the maximum number of pages?', a: 'The tool can handle most PDFs. For very large PDFs (50+ pages), thumbnails may take a few seconds to render because each page is drawn on a canvas. The limit is your device memory. Most phones and laptops can organize PDFs up to about 50 pages without trouble.' },
  { q: 'Can I organize a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then organize that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface PageEntry {
  id: string;
  srcIndex: number; // 0-based page index in the source PDF
  addedRotation: 0 | 90 | 180 | 270;
  thumbUrl: string | null;
  deleted: boolean; // soft-delete: page is greyed out with an Undo button
}

// Cap how many thumbnails we render (more is slow on big PDFs).
const MAX_THUMBS = 50;

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfOrganizerClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isRenderingThumbs, setIsRenderingThumbs] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  const srcBytesRef = useRef<Uint8Array | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = pages.map((p) => p.thumbUrl).filter((u): u is string => !!u && u.startsWith('blob:')); }, [pages]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Render one thumbnail at a given rotation ───
  const renderThumb = useCallback(async (
    pdfBytes: Uint8Array,
    srcIndex: number,
    addedRotation: 0 | 90 | 180 | 270,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjsLib: any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDoc: any,
  ): Promise<string | null> => {
    const pageNum = srcIndex + 1;
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4, rotation: addedRotation });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  // ─── Add files (bulk support — accept multiple, but tool processes first PDF) ───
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
    setIsRenderingThumbs(false);
    setIsProcessing(false);
    setProgress(0);
    setProgressLabel('');
    setPages([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    // clear previous
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([file]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        srcBytesRef.current = bytes;
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        setNumPages(pdf.numPages);
        setIsReading(false);
        setIsRenderingThumbs(true);
        // Render thumbnails for first N pages
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newPages: PageEntry[] = [];
        for (let i = 0; i < total; i += 1) {
          const id = `p-${i}-${Date.now()}`;
          newPages.push({ id, srcIndex: i, addedRotation: 0, thumbUrl: null, deleted: false });
          setPages([...newPages]);
          try {
            const url = await renderThumb(bytes, i, 0, pdfjsLib, pdf);
            newPages[i] = { ...newPages[i], thumbUrl: url };
            setPages([...newPages]);
          } catch {
            // skip this thumbnail but keep the page entry
          }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      } catch {
        setError('Could not read that PDF. It may be damaged or password-protected.');
        setFiles([]);
        setNumPages(null);
        setPages([]);
        srcBytesRef.current = null;
      } finally {
        setIsReading(false);
        setIsRenderingThumbs(false);
      }
    })();
  }, [renderThumb]);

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

  // ─── Page-level drag and drop reorder ───
  const onCardDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    dragIdRef.current = id;
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', id); } catch { /* ignore */ }
  }, []);

  const onCardDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIdRef.current && dragIdRef.current !== id) setDragOverId(id);
  }, []);

  const onCardDrop = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    setDragOverId(null);
    const srcId = dragIdRef.current;
    dragIdRef.current = null;
    if (!srcId || srcId === id) return;
    setPages((prev) => {
      const next = [...prev];
      const srcIdx = next.findIndex((p) => p.id === srcId);
      const dstIdx = next.findIndex((p) => p.id === id);
      if (srcIdx === -1 || dstIdx === -1) return prev;
      const [moved] = next.splice(srcIdx, 1);
      next.splice(dstIdx, 0, moved);
      return next;
    });
  }, []);

  const onCardDragEnd = useCallback(() => {
    dragIdRef.current = null;
    setDragOverId(null);
  }, []);

  // ─── Rotate one page (re-render thumbnail) ───
  const handleRotatePage = useCallback(async (id: string) => {
    const target = pages.find((p) => p.id === id);
    if (!target || !srcBytesRef.current) return;
    const newRot = ((target.addedRotation + 90) % 360) as 0 | 90 | 180 | 270;
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, addedRotation: newRot } : p)));
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const newUrl = await renderThumb(buf, target.srcIndex, newRot, pdfjsLib, pdf);
      try { await pdf.cleanup(); } catch { /* ignore */ }
      setPages((prev) => prev.map((p) => (p.id === id ? { ...p, thumbUrl: newUrl ?? p.thumbUrl } : p)));
      if (target.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(target.thumbUrl);
    } catch {
      // ignore render errors — rotation state already updated
    }
  }, [pages, renderThumb]);

  // ─── Soft-delete one page (greyed out + Undo) ───
  const handleDeletePage = useCallback((id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, deleted: true } : p)));
  }, []);

  // ─── Undo a soft-deleted page ───
  const handleUndoDelete = useCallback((id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, deleted: false } : p)));
  }, []);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([]);
    setNumPages(null);
    setPages([]);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setIsProcessing(false);
    setIsReading(false);
    srcBytesRef.current = null;
  }, []);

  // ─── Reset just the page-level changes (keep the file loaded) ───
  const handleResetPages = useCallback(async () => {
    if (!srcBytesRef.current) return;
    setPages((prev) =>
      [...prev]
        .sort((a, b) => a.srcIndex - b.srcIndex)
        .map((p) => ({ ...p, deleted: false, addedRotation: 0 as 0 | 90 | 180 | 270 }))
    );
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const total = Math.min(pdf.numPages, MAX_THUMBS);
      setPages((prev) => {
        const sorted = [...prev].sort((a, b) => a.srcIndex - b.srcIndex);
        const next = sorted.map((p, i) => ({ ...p, deleted: false as const, addedRotation: 0 as 0 | 90 | 180 | 270, thumbUrl: i < total ? p.thumbUrl : p.thumbUrl }));
        return next;
      });
      for (let i = 0; i < total; i += 1) {
        try {
          const url = await renderThumb(buf, i, 0, pdfjsLib, pdf);
          setPages((prev) => prev.map((p, idx) => (idx === i ? { ...p, thumbUrl: url ?? p.thumbUrl } : p)));
        } catch {
          // ignore individual render errors
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      // ignore — state already reset
    }
  }, [renderThumb]);

  // ─── Organize and download (rebuild PDF with pdf-lib) ───
  const handleOrganize = useCallback(async () => {
    const keptPages = pages.filter((p) => !p.deleted);
    if (!srcBytesRef.current || keptPages.length === 0) {
      setError('No pages to keep. Undo a delete or pick another PDF.');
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
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgressLabel('Reading source PDF...');
      setProgress(25);
      const srcDoc = await PDFDocument.load(srcBytesRef.current, { ignoreEncryption: true });
      setProgress(45);
      setProgressLabel('Building new PDF...');
      const newDoc = await PDFDocument.create();
      const srcIndices = keptPages.map((p) => p.srcIndex);
      const copied = await newDoc.copyPages(srcDoc, srcIndices);
      setProgress(65);
      copied.forEach((page, i) => {
        const entry = keptPages[i];
        if (entry.addedRotation !== 0) {
          const srcRot = page.getRotation().angle;
          page.setRotation(degrees((srcRot + entry.addedRotation) % 360));
        }
        newDoc.addPage(page);
      });
      setProgress(85);
      setProgressLabel('Saving PDF...');
      const outBytes = await newDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not organize that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pages]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-organized.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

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
                <LayoutGrid className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                PDF Organizer
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Reorder pages by drag and drop, rotate individual pages 90°, and delete pages you don't need. Visual thumbnails. 100% browser-based — your PDF never leaves your device.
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
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your organized PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {pages.filter((p) => !p.deleted).length} page{pages.filter((p) => !p.deleted).length === 1 ? '' : 's'} · {formatBytes(resultSize)}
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
                  <PdfToolNavRail activeHref="/pdf-organizer/" />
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
                    title="Organize PDF"
                    icon={<LayoutGrid className="h-5 w-5" />}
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
                        {pages.length === 0 && isReading ? (
                          <div className="flex-1 flex items-center justify-center py-6 text-muted-foreground">
                            <div className="flex items-center gap-2 text-xs">
                              <Loader2 className="h-4 w-4 animate-spin" /> Reading PDF...
                            </div>
                          </div>
                        ) : pages.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center py-6 text-muted-foreground">
                            <span className="text-xs">No pages.</span>
                          </div>
                        ) : (
                          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 content-start">
                            {pages.map((entry, i) => {
                              const isDragOver = dragOverId === entry.id;
                              return (
                                <div
                                  key={entry.id}
                                  draggable={!entry.deleted}
                                  onDragStart={(e) => onCardDragStart(e, entry.id)}
                                  onDragOver={(e) => onCardDragOver(e, entry.id)}
                                  onDrop={(e) => onCardDrop(e, entry.id)}
                                  onDragEnd={onCardDragEnd}
                                  className={`group relative rounded-lg border-2 transition-all ${entry.deleted ? 'border-border/40 bg-muted/20 opacity-60' : isDragOver ? 'border-primary bg-primary/5 ring-2 ring-primary/30 cursor-grab active:cursor-grabbing' : 'border-border/40 hover:border-border/80 bg-card cursor-grab active:cursor-grabbing'}`}
                                  aria-label={`Page ${i + 1} of ${pages.length}. Drag to reorder. Use the rotate and delete buttons on the card.`}
                                >
                                  {/* Top-right: Delete (X) — Undo when soft-deleted */}
                                  <div className="absolute top-1 right-1 z-10">
                                    {entry.deleted ? (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleUndoDelete(entry.id); }}
                                        className="inline-flex items-center gap-0.5 h-6 px-2 rounded-md bg-emerald-600/90 hover:bg-emerald-700 text-white text-[10px] font-semibold transition-colors active:scale-90 shadow-sm"
                                        aria-label={`Undo delete page ${i + 1}`}
                                        title="Undo delete"
                                      >
                                        <RotateCcw className="h-3 w-3" /> Undo
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleDeletePage(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-300 text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Delete page ${i + 1}`}
                                        title="Delete page"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  {/* Top-left: drag handle + page number badge */}
                                  {!entry.deleted && (
                                    <div className="absolute top-1 left-1 z-10 flex items-center gap-1">
                                      <div className="inline-flex items-center justify-center h-6 min-w-6 px-1 rounded-md bg-background/80 backdrop-blur-sm border border-border/40 text-foreground/80 cursor-grab active:cursor-grabbing">
                                        <GripVertical className="h-3 w-3" />
                                      </div>
                                      <span className="inline-flex items-center justify-center h-6 min-w-6 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                        {i + 1}
                                      </span>
                                    </div>
                                  )}
                                  {/* Thumbnail */}
                                  <div className="aspect-[3/4] bg-muted/30 overflow-hidden flex items-center justify-center p-1">
                                    {entry.thumbUrl ? (
                                      <img
                                        src={entry.thumbUrl}
                                        alt={`Page ${i + 1}`}
                                        className={`max-w-full max-h-full object-contain pointer-events-none ${entry.deleted ? 'grayscale' : ''}`}
                                        draggable={false}
                                      />
                                    ) : (
                                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                    )}
                                  </div>
                                  {/* Bottom-right: Rotate-90 (RotateCw) — hidden when soft-deleted */}
                                  {!entry.deleted && (
                                    <div className="absolute bottom-1 right-1 z-10">
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleRotatePage(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Rotate page ${i + 1} 90 degrees clockwise`}
                                        title="Rotate 90° clockwise"
                                      >
                                        <RotateCw className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                  {/* Bottom-left: page number */}
                                  <div className="px-1.5 py-1 border-t border-border/30 text-center">
                                    <span className={`text-[9px] sm:text-[10px] font-bold tabular-nums ${entry.deleted ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                                      {i + 1}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {numPages && numPages > MAX_THUMBS && (
                          <div className="mt-3 text-center text-[10px] sm:text-xs text-muted-foreground leading-snug">
                            Showing the first {MAX_THUMBS} of {numPages} pages. For larger PDFs, split the file first with the PDF Splitter.
                          </div>
                        )}
                        {isRenderingThumbs && pages.length > 0 && (
                          <div className="mt-3 text-center text-[10px] sm:text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering thumbnails...
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Informational always-selected button rows: live summary stats (compressor visual pattern) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Total pages</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">All pages in the source PDF (drag to reorder)</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-foreground tabular-nums">{pages.length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Deleted</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages marked for removal (Undo available)</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-foreground tabular-nums">{pages.filter((p) => p.deleted).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Rotated</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages with a 90° / 180° / 270° turn applied</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-foreground tabular-nums">{pages.filter((p) => p.addedRotation !== 0).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Kept</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages that will appear in the downloaded PDF</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-primary tabular-nums">{pages.filter((p) => !p.deleted).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        {/* Reset all changes — outline action */}
                        <div className="py-4 px-3 -mx-1">
                          <Button
                            variant="outline"
                            onClick={handleResetPages}
                            disabled={isProcessing || (pages.every((p) => !p.deleted && p.addedRotation === 0) && pages.every((p, i) => p.srcIndex === i))}
                            className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reset all changes
                          </Button>
                        </div>
                      </div>
                    }
                    actionLabel="Organize PDF"
                    onAction={handleOrganize}
                    isProcessing={isProcessing}
                    actionDisabled={pages.filter((p) => !p.deleted).length === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : `${originalFile.name} · ${formatBytes(originalSize)} · ${pages.filter((p) => !p.deleted).length} page${pages.filter((p) => !p.deleted).length === 1 ? '' : 's'} kept · Drag thumbnails to reorder. Click X to delete. Click rotate to turn a page 90°.`}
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
                The Best Free PDF Organizer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three actions in one tool. Visual thumbnails. No signup, no watermark. 100% browser-based.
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
                Organize a PDF in 3 Steps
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
                Organize PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From fixing page order to dropping blank pages — organize PDFs fast.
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
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <ScrollText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate all pages</p>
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
              Ready to Organize Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Drag to reorder, rotate, and delete pages with visual thumbnails. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Wand2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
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
