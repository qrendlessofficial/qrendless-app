'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Trash2,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  FileType,
  Check,
  X,
  RotateCcw,
  RotateCw,
  CheckCircle2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Click to Remove", "100% Browser-Based", "No Sign-up Needed",
// "Page Thumbnails") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Removal', desc: 'Click the pages you want gone, hit Remove, download the trimmed PDF in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'See Thumbnails First', desc: 'Pages show up as small previews right after upload — tap "Load more pages" for the next batch on long PDFs. You know exactly which page is which before you delete anything.', color: 'from-amber-600 to-amber-500' },
  { icon: Trash2, title: 'Delete Any Page', desc: 'Remove the cover page, the last page, the blank pages, or a middle page. One click each. The tool keeps the rest in order.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileDown, name: 'Remove Blank Pages', desc: 'Some PDFs from scanners or printers have blank pages between sections. Delete the blanks so the file reads clean.' },
  { icon: Trash2, name: 'Drop the Cover Page', desc: 'A report has a heavy cover page you do not need. Remove just that page and keep the rest of the document.' },
  { icon: FileDown, name: 'Trim the Last Page', desc: 'The last page is a signature page or a thank-you note you do not need. Delete it in one click.' },
  { icon: Smartphone, name: 'Cut Mobile Uploads', desc: 'A PDF you got on your phone has extra pages of ads or notices. Remove those pages before you forward it.' },
  { icon: Boxes, name: 'Clean Up Slide Decks', desc: 'Exported slides often have a title slide and an end slide you do not want. Delete both with two clicks.' },
  { icon: FileType, name: 'Share a Subset', desc: 'A long PDF has the pages you want plus pages you do not. Remove the extras and share a clean, focused PDF.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Thumbnails render right away — tap "Load more pages" for the next batch on long PDFs. Your file stays on your device.' },
  { icon: Settings2, title: '2. Pick the Pages to Remove', desc: 'Tap thumbnails, or type a From–To range and tap "Mark pages" — marked pages light up red. Keep at least one page.' },
  { icon: FileDown, title: '3. Remove and Download', desc: 'Click "Remove Pages". The tool saves a new PDF without the pages you picked. Then click "Download" to save the trimmed PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page remover free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Delete pages from one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page remover work?', a: 'The tool loads your PDF in your browser using pdf-lib and pdf.js. You see page thumbnails — tap "Load more pages" for the next batch on long PDFs — and you can click pages or type a From–To range to mark them. When you click Remove Pages, the tool calls pdfDoc.removePage(index) for each page you picked, then saves the new PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page removal happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I delete more than one page at a time?', a: 'Yes. You can click as many pages as you want, or type a From–To range and tap "Mark pages" to mark many pages at once. The tool will remove every page you marked, all in one pass. The remaining pages keep their original order.' },
  { q: 'What happens if I mark every page for removal?', a: 'A PDF must have at least one page. If you mark every page, the tool will warn you and stop. Pick at least one page to keep, then click Remove Pages again.' },
  { q: 'Are the deleted pages really gone?', a: 'Yes. The new PDF you download is a fresh file that does not contain the pages you removed. Your original file is never changed — if you want a page back, just upload the original PDF again.' },
  { q: 'Will deleting pages reduce the file size?', a: 'Usually yes. Pages you remove also remove their text, images, and resources. A PDF with fewer pages is almost always smaller than the same PDF with more pages.' },
  { q: 'Can I delete pages from a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then delete pages from that copy here.' },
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

// Cap how many thumbnails we render per batch (more is slow on big PDFs).
// Long PDFs render the first batch on upload and "Load more pages" renders
// the next batch on demand — a 1000-page PDF never renders everything up front.
const MAX_THUMBS = 30;

// Manual range helper (Splitter Custom-range parity): the inclusive 1-based
// page list for a From–To pair. Clamps to [1, total] and accepts reversed
// input ("5 to 2" still works), so the live range preview can never point
// outside the document.
function rangePagesOf(from: number, to: number, total: number): number[] {
  if (total <= 0) return [];
  const a = Math.min(Math.max(1, Math.round(from)), total);
  const b = Math.min(Math.max(1, Math.round(to)), total);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const arr: number[] = [];
  for (let p = lo; p <= hi; p += 1) arr.push(p);
  return arr;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageRemoverClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [removeSet, setRemoveSet] = useState<Set<number>>(new Set());
  // Manual range (Splitter Custom-range parity): From/To number inputs whose
  // pages light up live (dashed) as the numbers change — the marked selection
  // grows or shrinks with them. "Mark pages" commits the range.
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  // Incremental thumbnails (Splitter parity): keep one pdf.js document alive so
  // "Load more pages" can render the next batch without re-parsing the file
  // (500/1000-page PDFs). Destroyed on reset / new upload / unmount.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const thumbDocRef = useRef<any>(null);
  const thumbNextRef = useRef<number>(1);

  const destroyThumbDoc = useCallback(() => {
    const doc = thumbDocRef.current;
    thumbDocRef.current = null;
    thumbNextRef.current = 1;
    if (doc) { try { doc.destroy(); } catch { /* ignore */ } }
  }, []);

  // Render one page of a pdf.js document to a JPEG blob URL (Splitter pattern).
  const renderThumbFromDoc = useCallback(async (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    doc: any,
    pageNum: number,
  ): Promise<Thumb | null> => {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return { url: URL.createObjectURL(blob), pageNum };
  }, []);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || resultBlobUrl) setSettingsOpen(false);
  }, [originalFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      destroyThumbDoc();
    };
  }, [destroyThumbDoc]);

  // ─── Add files (bulk support — accept multiple, tool processes first PDF) ───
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
      setError('Please pick PDF files (.pdf).');
      return;
    }
    const file = pdfs[0];
    setError(null);
    setIsReading(true);
    setIsProcessing(false);
    // clear previous (Splitter parity: revoke thumb URLs, close the old
    // pdf.js document — no leaked workers or blob URLs between uploads)
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    destroyThumbDoc();
    setThumbs([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setRemoveSet(new Set());
    setRangeFrom(1);
    setRangeTo(1);
    setFiles([file]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        // Page count via pdf-lib — the SAME library Remove uses, so a file that
        // fails here would fail removal too. Fail fast, no silent pass-through.
        const { PDFDocument } = await import('pdf-lib');
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
        setNumPages(doc.getPageCount());
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/encrypted|password/i.test(message)) {
          setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        } else {
          setError('Could not read that PDF. It may be damaged or password-protected.');
        }
        setFiles([]);
        setNumPages(null);
      } finally {
        setIsReading(false);
      }
    })();
  }, [destroyThumbDoc]);

  // ─── Generate page thumbnails for the visual picker (SAME-TO-SAME with PDF Splitter) ───
  // pdf.js renders each page to a canvas, canvas → JPEG blob → object URL.
  // Pages appear one-by-one as they render, so even big PDFs show progress.
  // The pdf.js document STAYS OPEN so "Load more pages" can render the next
  // batch on demand — a 1000-page PDF never renders all thumbnails up front.
  useEffect(() => {
    if (!originalFile || !numPages || numPages <= 0) return;
    let cancelled = false;
    // Clean any previous thumbnails before regenerating
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(true);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        thumbDocRef.current = pdf;
        thumbNextRef.current = 1;
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newThumbs: Thumb[] = [];
        for (let i = 1; i <= total; i++) {
          if (cancelled) return;
          const thumb = await renderThumbFromDoc(pdf, i);
          if (thumb && !cancelled) {
            newThumbs.push(thumb);
            setThumbs([...newThumbs]);
          }
        }
        thumbNextRef.current = total + 1;
      } catch {
        // Thumbnail generation is best-effort — the range inputs still mark any
        // page by number, and Remove still works fully without thumbnails.
        if (!cancelled) setThumbs([]);
      } finally {
        if (!cancelled) setIsGeneratingThumbs(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile, numPages, renderThumbFromDoc]);

  // ─── Load more thumbnails on demand (Splitter parity — big PDFs: 500/1000 pages) ───
  // Renders the next MAX_THUMBS pages from the still-open pdf.js document.
  const loadMoreThumbs = useCallback(() => {
    const doc = thumbDocRef.current;
    if (!doc || isGeneratingThumbs || !numPages) return;
    const from = thumbNextRef.current;
    const to = Math.min(from + MAX_THUMBS - 1, numPages);
    if (from > numPages || to < from) return;
    thumbNextRef.current = to + 1;
    void (async () => {
      setIsGeneratingThumbs(true);
      const batch: Thumb[] = [];
      for (let i = from; i <= to; i += 1) {
        try {
          const thumb = await renderThumbFromDoc(doc, i);
          if (thumb) batch.push(thumb);
        } catch {
          break;
        }
      }
      if (batch.length > 0) setThumbs((prev) => [...prev, ...batch]);
      setIsGeneratingThumbs(false);
    })();
  }, [isGeneratingThumbs, numPages, renderThumbFromDoc]);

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

  // ─── Toggle a page in the remove set ───
  const togglePage = useCallback((pageNum: number) => {
    setRemoveSet((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  const selectAllVisible = useCallback(() => {
    setRemoveSet((prev) => {
      const next = new Set(prev);
      thumbs.forEach((t) => next.add(t.pageNum));
      return next;
    });
  }, [thumbs]);

  const clearSelection = useCallback(() => {
    setRemoveSet(new Set());
    setRangeFrom(1);
    setRangeTo(1);
  }, []);

  // ─── Manual range (Splitter Custom-range parity) ───
  // The From/To numbers light their pages in the preview LIVE (dashed border)
  // on every keystroke / stepper click — the selection visually grows or
  // shrinks before anything is committed. "Mark pages" then adds exactly those
  // pages to the removal set. Pages past the thumbnail window work too.
  const pendingRangeIdx = numPages && numPages > 0
    ? rangePagesOf(rangeFrom, rangeTo, numPages)
    : [];
  const pendingRangeSet = new Set<number>(pendingRangeIdx);
  const pendingRangeLabel = pendingRangeIdx.length > 0
    ? (pendingRangeIdx.length === 1
        ? `page ${pendingRangeIdx[0]}`
        : `pages ${pendingRangeIdx[0]}–${pendingRangeIdx[pendingRangeIdx.length - 1]}`)
    : 'no pages';

  // ─── Add the typed range to the removal set (Splitter Apply parity) ───
  const applyRange = useCallback(() => {
    if (!numPages) return;
    const pages = rangePagesOf(rangeFrom, rangeTo, numPages);
    if (pages.length === 0) return;
    const merged = new Set(removeSet);
    pages.forEach((p) => merged.add(p));
    if (merged.size >= numPages) {
      setError('A PDF must keep at least one page. Shrink the range or unmark a page, then try again.');
      return;
    }
    setError(null);
    setRemoveSet(merged);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
  }, [numPages, rangeFrom, rangeTo, removeSet]);

  // ─── Remove pages: use pdf-lib to drop selected indices ───
  const handleRemove = useCallback(async () => {
    if (!originalFile || !numPages) return;
    if (removeSet.size === 0) {
      setError('Tap a page thumbnail, or type a From–To range and tap "Mark pages", to mark pages for removal first.');
      return;
    }
    if (removeSet.size >= numPages) {
      setError('A PDF must keep at least one page. Uncheck at least one page, then try again.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(20);
      const bytes = await originalFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      setProgress(50);
      const indices = Array.from(removeSet).map((p) => p - 1).sort((a, b) => b - a);
      for (const idx of indices) {
        if (idx >= 0 && idx < pdfDoc.getPageCount()) {
          pdfDoc.removePage(idx);
        }
      }
      setProgress(80);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while removing pages. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not remove pages from that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, numPages, removeSet]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-pages-removed.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    destroyThumbDoc();
    setFiles([]);
    setNumPages(null);
    setThumbs([]);
    setRemoveSet(new Set());
    setRangeFrom(1);
    setRangeTo(1);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setError(null);
    setIsProcessing(false);
    setIsReading(false);
  }, [destroyThumbDoc]);

  const remainingCount = (numPages ?? 0) - removeSet.size;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Trash2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Delete pages"
            tagline="Remove pages from a PDF in your browser. See every page as a thumbnail, click the ones you don't want, download the trimmed PDF. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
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
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (post-process — unchanged from prior audit) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your trimmed PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {removeSet.size} page{removeSet.size === 1 ? '' : 's'} removed · {remainingCount} page{remainingCount === 1 ? '' : 's'} left · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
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
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-page-remover/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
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
                    /* ── Mobile-only settings drawer (Delete Pages tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important;
                        top: 57px !important;
                        right: 0 !important;
                        left: auto !important;
                        bottom: auto !important;
                        width: min(85vw, 360px) !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important;
                        border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                        z-index: 190 !important;
                        transform: translateX(105%) !important;
                        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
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
                    title="Delete Pages"
                    icon={<Trash2 className="h-5 w-5" />}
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {/* Preview stays CLEAN — page boxes only, SAME-TO-SAME markup with the
                            PDF Splitter preview (flat boxes, hard offset shadow, square thumb
                            area, badge top-left, "Page N" label). Marked-for-removal pages
                            light up red; pages in the typed range light up dashed before Apply. */}
                        {numPages !== null && numPages > MAX_THUMBS && (
                          <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center shrink-0">
                            Showing first {MAX_THUMBS} of {numPages} pages — tap "Load more pages" below for the next batch, or use Mark all visible / Pages to remove in Settings to grab pages instantly
                          </span>
                        )}
                        {thumbs.length === 0 ? (
                          <div className="flex flex-1 items-center justify-center py-6 text-muted-foreground">
                            {isGeneratingThumbs ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                              </div>
                            ) : (
                              <span className="text-xs">No thumbnails.</span>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 flex-1 content-start">
                            {thumbs.map((t) => {
                              const marked = removeSet.has(t.pageNum);
                              // Live typing preview: pages in the currently typed (not yet
                              // applied) From–To range light up with a dashed border — the
                              // selection visibly grows/shrinks with every number change.
                              const pendingLit = pendingRangeSet.has(t.pageNum);
                              return (
                                <div
                                  key={t.pageNum}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => togglePage(t.pageNum)}
                                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePage(t.pageNum); } }}
                                  aria-pressed={marked}
                                  aria-label={`Page ${t.pageNum}${marked ? ' (marked for removal)' : ''}. Click to ${marked ? 'keep this page' : 'mark this page for removal'}.`}
                                  className={`rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-md overflow-hidden border flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer ${marked ? 'border-destructive bg-destructive/5 dark:bg-destructive/10' : pendingLit ? 'border-primary border-dashed bg-primary/5 dark:bg-primary/10' : 'border-border dark:border-slate-700 hover:border-destructive/50'}`}
                                >
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    {/* Thumbnail is a JPEG rendered once at upload (same as the
                                        Splitter): marking is pure CSS + state, so taps are instant. */}
                                    <img
                                      src={t.url}
                                      alt={`Page ${t.pageNum}`}
                                      className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                                      draggable={false}
                                    />
                                    {/* Top-right: mark / unmark button — same position, size and
                                        always-visible style as the Splitter's rotate button. */}
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); togglePage(t.pageNum); }}
                                      className={`absolute top-1 right-1 z-10 inline-flex items-center justify-center h-6 w-6 rounded-full shadow-sm border transition-colors active:scale-90 ${marked ? 'bg-destructive border-destructive text-white hover:bg-destructive/90' : 'bg-card/90 dark:bg-slate-800/90 text-foreground dark:text-slate-300 border-border dark:border-slate-700 hover:bg-white hover:text-destructive'}`}
                                      aria-label={marked ? `Keep page ${t.pageNum} (unmark)` : `Mark page ${t.pageNum} for removal`}
                                      title={marked ? 'Keep this page' : 'Mark for removal'}
                                    >
                                      {marked ? <RotateCcw className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                    </button>
                                    {/* Top-left badge — same badge style/position as the Splitter.
                                        Marked: an X on destructive. Clean otherwise. */}
                                    {marked ? (
                                      <span className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 w-5 rounded-full bg-destructive text-white shadow-sm">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="px-2 pt-1 pb-1.5 text-center">
                                    <p className={`text-[11px] font-medium ${marked ? 'text-destructive font-bold' : pendingLit ? 'text-primary font-bold' : 'text-slate-700 dark:text-slate-200'}`}>Page {t.pageNum}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {/* ── Load more pages on demand (huge PDFs render in batches of 30) ── */}
                        {thumbs.length > 0 && numPages !== null && thumbs.length < numPages && (
                          <div className="mt-3 flex justify-center shrink-0">
                            <button
                              type="button"
                              onClick={loadMoreThumbs}
                              disabled={isGeneratingThumbs}
                              className="inline-flex h-9 items-center gap-2 px-4 text-[11px] font-bold uppercase tracking-wide border border-border bg-card text-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-95 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                            >
                              {isGeneratingThumbs ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering pages…
                                </>
                              ) : (
                                <>Load more pages ({thumbs.length} of {numPages} shown)</>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Quick actions — outline buttons */}
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={selectAllVisible}
                              disabled={isProcessing || thumbs.length === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <Check className="h-3.5 w-3.5" /> Mark all visible
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={clearSelection}
                              disabled={isProcessing || removeSet.size === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <X className="h-3.5 w-3.5" /> Clear ({removeSet.size})
                            </Button>
                          </div>
                        </div>
                        {/* Pages to remove — Splitter Custom-range parity: From/To number inputs
                            (type or step up/down) whose pages light up LIVE in the preview
                            (dashed) as the numbers change; "Mark pages" commits the range. Pages
                            past the thumbnail window work too — any page number up to the count. */}
                        <div className="border-t border-border/70 py-4 px-3 -mx-1 space-y-2">
                          <Label htmlFor="remove-range-from" className="text-[10px] font-semibold">
                            Pages to remove
                          </Label>
                          <div className="flex items-center gap-1.5">
                            <Input
                              id="remove-range-from"
                              type="number"
                              min={1}
                              max={numPages || 1}
                              value={rangeFrom}
                              onChange={(e) => setRangeFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyRange(); } }}
                              className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                              aria-label="Remove range from page"
                            />
                            <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                            <Input
                              type="number"
                              min={1}
                              max={numPages || 1}
                              value={rangeTo}
                              onChange={(e) => setRangeTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyRange(); } }}
                              className="h-9 w-16 px-1 text-center text-xs tabular-nums"
                              aria-label="Remove range to page"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={applyRange}
                              disabled={isProcessing || !numPages}
                              className="h-9 flex-1 min-w-16 shrink-0 text-[11px] font-bold"
                            >
                              Mark pages
                            </Button>
                          </div>
                          <p className="text-[10px] font-semibold text-primary tabular-nums" aria-live="polite">
                            Live: {pendingRangeLabel} — tap "Mark pages" to add {pendingRangeIdx.length === 1 ? 'it' : 'them'} to the removal.
                          </p>
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            Marked pages grow or shrink as the numbers change — pages without a thumbnail work too, any page up to {numPages ?? '—'}.
                          </p>
                        </div>
                      </div>
                    }
                    actionLabel={removeSet.size > 0 ? `Delete ${removeSet.size} page${removeSet.size === 1 ? '' : 's'}` : 'Delete Pages'}
                    onAction={handleRemove}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionDisabled={!numPages || removeSet.size === 0 || removeSet.size >= (numPages ?? 1)}
                    actionHint={numPages ? `${originalFile.name} · ${numPages} page${numPages === 1 ? '' : 's'} in source · ${formatBytes(originalSize)} · Result keeps ${remainingCount} page${remainingCount === 1 ? '' : 's'}.` : 'Reading PDF…'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Delete Pages tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !resultBlobUrl && (
                <>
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-page-remover.webp"
          alt="Free online PDF page remover illustration showing a page being lifted out of a document"
          ariaLabel="pdf-page-remover illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Page Remover
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Live thumbnails, one-click remove, instant download. No signup, no watermark, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Remove Pages in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Trim PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blank pages to cover pages to mobile uploads — delete pages the easy way.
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
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to removing pages from a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Page Remover: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about removing pages from a PDF — picking pages by thumbnail, dropping blanks, trimming covers, and downloading a smaller file.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Page Remover?</h3>
                <p>
                  A <strong>PDF Page Remover</strong> is a tool that lets you pick the pages you
                  want gone from a PDF and download a fresh file with only the pages you kept.
                  You see every page as a thumbnail, click the ones you want to drop, click
                  Remove Pages, and the tool saves a new PDF without those pages. The order of
                  the remaining pages stays the same.
                </p>
                <p>
                  Think of it as a pair of scissors for PDF pages. You see every page as a small
                  preview, click the ones you do not need, and the tool snips them out. The new
                  PDF you download is shorter and cleaner, with only the pages you decided to
                  keep. The original file on your device is never modified.
                </p>
                <p>
                  This is different from a PDF Splitter (which breaks a PDF into many files) and
                  a PDF Extractor (which pulls only the pages you pick into a new file). The
                  Page Remover does the opposite — it takes one PDF and gives back one PDF with
                  the pages you marked removed. Use it for trimming blanks, dropping covers, and
                  cutting the dead weight from a file.
                </p>

                <h3>Why Use Our Free PDF Page Remover?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Visual thumbnails.</strong> Pages render as thumbnails so you can see
                    exactly what you are removing. Long PDFs load thumbnails in batches — tap
                    "Load more pages" whenever you need to see more. No more deleting page 7 by
                    accident because you confused the page number with the file size.
                  </li>
                  <li>
                    <strong>Click to mark.</strong> Tap each thumbnail you want to drop. A red
                    badge shows how many pages you marked. Mark one, two, or twenty — the tool
                    handles them all in one pass.
                  </li>
                  <li>
                    <strong>Keeps order intact.</strong> The pages you keep stay in their
                    original order. No reordering, no reshuffling — just a shorter PDF with the
                    same sequence as the source file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf.js library renders the
                    thumbnails and pdf-lib rebuilds the new PDF. No upload, no signup, no
                    server. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Remove pages from one PDF or a
                    hundred. No watermarks, no daily limits, no hidden fees. The tool is free
                    forever.
                  </li>
                </ul>

                <h3>How Removing Pages Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on two open-source JavaScript libraries.
                  The <strong>pdf.js</strong> library reads your PDF and draws every page onto a
                  small canvas, which becomes the thumbnail you see. The <strong>pdf-lib</strong>
                  library rebuilds the new PDF without the pages you marked.
                </p>
                <p>
                  When you click Remove Pages, pdf-lib loads your source PDF into memory. It
                  walks through the page list and skips any page index you marked. For each kept
                  page, it calls <code>copyPages()</code> to clone the page object into the new
                  PDF, preserving all text, fonts, images, and links. The result is saved as a
                  fresh file you can download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF on your device is
                  never touched. The new file you download is a separate copy that simply omits
                  the pages you marked. If you want a page back, re-upload the original and pick
                  a different set.
                </p>

                <h3>Step-by-Step: Using the PDF Page Remover</h3>
                <p>Follow these four steps to remove pages from any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the PDF with pdf.js and renders
                    thumbnails in batches — tap "Load more pages" to see more. You see the pages
                    as a grid.
                  </li>
                  <li>
                    <strong>Click pages to mark, or type a range.</strong> Tap each thumbnail
                    you want to remove, or type a From–To range and tap "Mark pages" to mark a
                    whole range at once. A red badge on a thumbnail shows it is marked. Mark as
                    many or as few as you need.
                  </li>
                  <li>
                    <strong>Keep at least one page.</strong> A PDF must have at least one page.
                    If you mark every page, the tool warns you and stops. Pick at least one
                    page to keep, then click Remove Pages.
                  </li>
                  <li>
                    <strong>Click Remove Pages and download.</strong> The tool calls pdf-lib to
                    build a new PDF without the pages you marked. Click Download to save the
                    trimmed PDF. The original on your device stays untouched.
                  </li>
                </ol>

                <h3>Real-World Examples of Removing PDF Pages</h3>
                <p>Here are three real jobs where a Page Remover saves the day:</p>
                <ul>
                  <li>
                    <strong>Drop blank pages from a scan.</strong> A 30-page scan has 12 blank
                    back-sides because the document was single-sided. The user uploads the PDF,
                    clicks each blank thumbnail, hits Remove Pages, and downloads an 18-page
                    clean PDF. Smaller file, no blanks to skip past.
                  </li>
                  <li>
                    <strong>Trim a cover and back page.</strong> A user has a 50-page report
                    with a heavy cover page and a back-page ad they do not need. They upload the
                    PDF, click the cover and the back page, hit Remove Pages, and download a
                    48-page focused PDF. Less to scroll through.
                  </li>
                  <li>
                    <strong>Clean a phone scan for email.</strong> A PDF from a phone has 5
                    pages of ads and disclaimers tacked on the end. The user uploads, clicks the
                    5 ad pages, hits Remove Pages, and downloads a smaller PDF that fits under
                    the email size limit. No software install needed.
                  </li>
                </ul>

                <h3>Who Uses a PDF Page Remover? Industries and Roles</h3>
                <p>Lots of people need to drop pages from a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — filings and briefs.</strong> Lawyers drop the cover page,
                    blank signature pages, and duplicate exhibits from a 100-page filing before
                    they send it to opposing counsel. The new PDF is shorter and focused.
                  </li>
                  <li>
                    <strong>Real estate — listing packets.</strong> Agents drop the cover, the
                    agent bio, and the back-page disclaimers from a listing packet before they
                    send it to a buyer. The buyer sees only the property photos and disclosures.
                  </li>
                  <li>
                    <strong>Education — worksheets and answer keys.</strong> Teachers drop the
                    answer key page from a worksheet before they hand the PDF to students. The
                    answer key stays on the original file for the teacher to reference.
                  </li>
                  <li>
                    <strong>Accounting — receipts and statements.</strong> Accountants drop
                    blank pages and ad pages from a multi-month statement PDF before they file
                    it. The new PDF is smaller, easier to search, and free of clutter.
                  </li>
                  <li>
                    <strong>Personal — phone scans.</strong> Anyone with a phone-scanned PDF
                    can drop blank back-sides and ad pages before they share the file. The Page
                    Remover runs in the browser — no app to install, no signup.
                  </li>
                </ul>

                <h3>PDF Page Remover Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about removing pages from a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Thumbnail</strong></dt>
                    <dd>A small preview image of a page. The Remover shows one thumbnail per
                    page so you can see exactly what each page looks like before you mark it
                    for removal.</dd>
                  </div>
                  <div>
                    <dt><strong>Mark</strong></dt>
                    <dd>Click a thumbnail to mark it for removal. A red badge shows the page is
                    marked. Click again to unmark. You can mark as many pages as you want.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>Remove</strong></dt>
                    <dd>Drop a marked page from the final PDF. The page is not deleted from the
                    original file — only the new PDF you download skips the pages you marked.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>Keep</strong></dt>
                    <dd>Any page you did not mark stays in the new PDF, in its original
                    position. The order of kept pages never changes. Only the marked pages
                    drop out.</dd>
                  </div>
                  <div>
                    <dt><strong>copyPages()</strong></dt>
                    <dd>A method in pdf-lib that clones a page object from the source PDF into
                    the new PDF, keeping all text, fonts, images, and links intact. The Remover
                    uses it to rebuild the file with only the kept pages.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>The Mozilla PDF.js library. It reads PDF files and draws pages onto a
                    canvas, which the Remover uses to render thumbnails for the visual grid.
                  </dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your trimmed PDF will be clean and small:</p>
                <ul>
                  <li>
                    <strong>Review every thumbnail before you start.</strong> Scroll through
                    the whole grid first. Note which pages are blank, ad pages, or extras. Then
                    start marking. Saves you from removing a page you wanted to keep.
                  </li>
                  <li>
                    <strong>Mark blanks in batches.</strong> If the scan has 10 blank
                    back-sides, mark all 10 before you click Remove Pages. One pass is faster
                    than 10 small runs.
                  </li>
                  <li>
                    <strong>Keep at least one page.</strong> A PDF must have at least one page.
                    If you mark every page, the tool warns you. Keep at least one page so the
                    file is valid.
                  </li>
                  <li>
                    <strong>Check the file size after.</strong> Open the downloaded PDF in your
                    reader. Confirm the marked pages are gone, the order of kept pages is right,
                    and the file size is smaller. If anything looks off, re-upload the original
                    and try again.
                  </li>
                  <li>
                    <strong>Use Remove before Reorder.</strong> If you need to remove pages and
                    reorder what stays, remove first. Fewer pages means less dragging in the
                    Reorder tool. Chain the two tools for a full cleanup pass.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most page-removal problems:</p>
                <ul>
                  <li>
                    <strong>Marking the wrong page.</strong> Thumbnail order matches the file
                    order, but page numbers may differ if the cover is unnumbered. Always look
                    at the thumbnail content, not the page number, before you mark.
                  </li>
                  <li>
                    <strong>Forgetting to keep at least one page.</strong> If you mark every
                    page, the tool stops and warns you. Pick at least one page to keep so the
                    new PDF is valid.
                  </li>
                  <li>
                    <strong>Confusing remove with extract.</strong> The Page Remover drops
                    pages from one PDF and gives back one PDF. The PDF Extractor pulls only the
                    pages you pick into one new PDF. Same effect, different starting point —
                    remove what you do not need vs. keep what you want.
                  </li>
                  <li>
                    <strong>Expecting Remove to reorder.</strong> The Remover only drops pages.
                    The order of kept pages stays exactly as in the source. To reorder, use the
                    PDF Page Reorder tool or the PDF Organizer after you remove.
                  </li>
                </ul>

                <h3>PDF Page Remover vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Page Extractor</strong> pulls only the pages you pick into one
                  new PDF. It is the inverse of the Remover — Extractor keeps what you list,
                  Remover drops what you mark. Both produce one PDF. Use Extractor when you know
                  exactly which pages you want, and Remover when you know which pages you do not
                  want.
                </p>
                <p>
                  A <strong>PDF Splitter</strong> breaks one PDF into many separate PDF files,
                  one per page or one per range. Use it when you want many small files, not one
                  shorter file. The Remover always returns one PDF.
                </p>
                <p>
                  The <strong>PDF Page Remover</strong> is the right tool when you have one PDF
                  with extra pages and want one shorter PDF. Most users keep Remove, Extract,
                  and Split bookmarked and pick the one that matches the job. For a combined
                  reorder and trim, use the PDF Organizer which does both.
                </p>

                <h3>Ready to Remove Pages From Your PDF?</h3>
                <p>
                  You now know what a PDF Page Remover is, how it works, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  upload your PDF, click each thumbnail you want to drop, and click Remove
                  Pages. In a few seconds you will have a smaller PDF with only the pages you
                  kept. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Page Remover above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-page-remover/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Delete Some Pages?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Click the pages you want gone. Download the trimmed PDF. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Trash2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
