'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Scissors,
  UploadCloud,
  Download,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  CheckCircle2,
  Loader2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Pick Pages", "100% Browser-Based", "No Sign-up Needed", "One New PDF")
// were removed across Tasks 31 + 32. The STATS BAR section that rendered them
// was also removed below to avoid an empty stats bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Extraction', desc: 'Type your page list, click Extract Pages, get a new PDF with only those pages in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Flexible Syntax', desc: 'Type "1, 3, 5-7" for pages 1, 3, 5, 6, 7. Commas for single pages, dashes for ranges. Whitespace is ignored.', color: 'from-amber-600 to-amber-500' },
  { icon: Scissors, title: 'One New PDF', desc: 'The output is one PDF with only the pages you picked, in document order. Different from a splitter that creates many PDFs.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Save Only What You Need', desc: 'Have a 50-page PDF but only need 3 pages? Pull those 3 pages out into a small, easy-to-share PDF.' },
  { icon: Eye, name: 'Share a Section', desc: 'Send just the relevant pages of a long report or contract. Skip the parts that do not matter to the reader.' },
  { icon: Smartphone, name: 'Mobile Friendly', desc: 'Small PDFs are easier to open on phones and tablets. Extract only the pages you want to read on the go.' },
  { icon: Boxes, name: 'Print Selection', desc: 'Pick the exact pages you want to print, save them as a new PDF, and print only those. Save paper, save ink.' },
  { icon: FileDown, name: 'Email a Page', desc: 'Most email services block big attachments. Pull out a few pages and send the small new PDF instead.' },
  { icon: Globe, name: 'Web Upload', desc: 'Many websites ask for a small PDF. Extract the right pages so the upload goes through the first time.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows page thumbnails so you can see every page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Click Pages or Type Them', desc: 'Click page thumbnails to pick pages visually, or type page numbers in the box. Example: "1, 3, 5-7" gives you pages 1, 3, 5, 6, and 7. Out-of-range pages are skipped.' },
  { icon: FileDown, title: '3. Download the New PDF', desc: 'Click "Extract Pages". The tool builds a new PDF with only the pages you picked. Click Download and the new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page extractor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page extractor work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. Click page thumbnails to pick pages visually, or type a page list (like "1, 3, 5-7"). It turns your selection into page indices, copies only those pages from the source PDF into a new PDF using copyPages(), and saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page extraction happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How is this different from the PDF splitter?', a: 'The splitter takes one PDF and breaks it into many separate PDF files. This extractor takes one PDF and pulls out only the pages you pick into ONE new PDF. Use the splitter to break a big PDF into smaller files. Use the extractor to keep only the pages you need in a single file.' },
  { q: 'What page range syntax can I type?', a: 'Use commas to separate single pages and dashes for ranges. Example: "1, 3, 5-7" means page 1, page 3, and pages 5, 6, 7. Page numbers start at 1. Whitespace is ignored. Out-of-range pages (like page 99 in a 10-page PDF) are skipped silently.' },
  { q: 'Do the extracted pages keep their original layout?', a: 'Yes. The tool uses pdf-lib copyPages() which copies page objects as-is. Text, fonts, images, links, and layout all carry over to the new PDF exactly as they were in the source. No re-rendering, no quality loss.' },
  { q: 'Can I extract pages in a different order?', a: 'Yes. The new PDF has the pages in the order you type them. For example, "3, 1, 5" produces a PDF with page 3 first, then page 1, then page 5. This is a fast way to reorder pages too. For full reordering with drag-and-drop, use our PDF Page Reorder tool.' },
  { q: 'Can I get each extracted page as a separate PDF file?', a: 'Yes. In the settings panel, switch Output to "Separate files". Each selected page becomes its own one-page PDF, and all files are zipped together for one easy download. Choose "One PDF" (default) to keep all selected pages combined in a single PDF instead.' },
  { q: 'Can I extract pages from a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then extract pages from that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Parse "1, 3, 5-7" → ordered array [1, 3, 5, 6, 7]. Pages outside [1, total] are skipped.
function parsePageRangeOrdered(input: string, total: number): number[] {
  const result: number[] = [];
  if (!input.trim()) return result;
  const seen = new Set<number>();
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
        for (let i = lo; i <= hi; i++) {
          if (!seen.has(i)) {
            seen.add(i);
            result.push(i);
          }
        }
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1 && n <= total && !seen.has(n)) {
        seen.add(n);
        result.push(n);
      }
    }
  }
  return result;
}

// ─── Visual page picker (same pattern as PDF Page Remover) ──────────────────
// Cap how many thumbnails we render (more is slow on big PDFs).
const MAX_THUMBS = 30;

interface PageThumb {
  url: string;
  pageNum: number;
}

// Join an ordered page list back into range text, preserving the user's order.
// Consecutive ascending runs are compressed (1,3,5,6,7 → "1, 3, 5-7"); custom
// orders are kept as typed ([3,1] → "3, 1").
function formatPageRangeLoose(pages: number[]): string {
  if (pages.length === 0) return '';
  const parts: string[] = [];
  let i = 0;
  while (i < pages.length) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j += 1;
    if (j - i >= 1) parts.push(`${pages[i]}-${pages[j]}`);
    else parts.push(`${pages[i]}`);
    i = j + 1;
  }
  return parts.join(', ');
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfExtractPagesClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageRange, setPageRange] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [resultPageCount, setResultPageCount] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Visual page picker state (same pattern as PDF Page Remover)
  const [thumbs, setThumbs] = useState<PageThumb[]>([]);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  // Output mode: one combined PDF (default) or one PDF per page zipped (PDFCraft parity)
  const [outputMode, setOutputMode] = useState<'single' | 'separate'>('single');
  // PDFCraft page_extract delete: true — also remove the extracted pages from the
  // source and offer the trimmed source as a second download.
  const [deleteAfter, setDeleteAfter] = useState<boolean>(false);
  const [trimmedUrl, setTrimmedUrl] = useState<string | null>(null);
  const [trimmedSize, setTrimmedSize] = useState<number>(0);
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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  const zipBlobUrlRef = useRef<string | null>(null);
  const trimmedUrlRef = useRef<string | null>(null);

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
      if (zipBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(zipBlobUrlRef.current);
      if (trimmedUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(trimmedUrlRef.current);
    };
  }, []);

  // ─── Add files (bulk support — append to array) ───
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
    setError(null);
    setIsProcessing(false);
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setProgress(0);
    setPageCount(null);
    setRotations({});
    setPageRange('');
    setIsReading(false);
    setOutputMode('single');
    setDeleteAfter(false);
    setTrimmedUrl(null);
    setTrimmedSize(0);
    if (trimmedUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(trimmedUrlRef.current);
      trimmedUrlRef.current = null;
    }
    if (zipBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(zipBlobUrlRef.current);
      zipBlobUrlRef.current = null;
    }
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(false);
    if (resultBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(resultBlobUrlRef.current);
      resultBlobUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Read page count of the first PDF ───
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    setIsReading(true);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await originalFile.arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        if (!cancelled) setPageCount(doc.getPageCount());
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

  // ─── Generate page thumbnails for the visual picker (first file only, capped) ───
  // Same pattern as PDF Page Remover: pdf.js renders each page to a canvas,
  // canvas → JPEG blob → object URL. Pages appear one-by-one as they render.
  useEffect(() => {
    if (!originalFile || !pageCount) return;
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
        if (cancelled) return;
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newThumbs: PageThumb[] = [];
        for (let i = 1; i <= total; i++) {
          if (cancelled) return;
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
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob);
            newThumbs.push({ url, pageNum: i });
            setThumbs([...newThumbs]);
          }
          try { await page.cleanup(); } catch { /* ignore */ }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      } catch {
        // Thumbnail generation is best-effort — text range input still works fully.
        if (!cancelled) setThumbs([]);
      } finally {
        if (!cancelled) setIsGeneratingThumbs(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile, pageCount]);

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

  // Clear previous result when an option changes.
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setError(null);
    if (trimmedUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(trimmedUrlRef.current);
      trimmedUrlRef.current = null;
    }
    setTrimmedUrl(null);
    setTrimmedSize(0);
  }, []);

  const onRangeChange = useCallback((v: string) => { setPageRange(v); clearResult(); }, [clearResult]);

  // How many pages will be in the output, parsed live from the input.
  const selectedCount = pageCount ? parsePageRangeOrdered(pageRange, pageCount).length : 0;

  // Ordered selected pages (single source of truth = the text input, so both
  // the visual picker and the text field always agree).
  const orderedSelected = useMemo(
    () => (pageCount ? parsePageRangeOrdered(pageRange, pageCount) : []),
    [pageRange, pageCount]
  );
  const selectedSet = useMemo(() => new Set(orderedSelected), [orderedSelected]);

  // ─── Toggle a page in the visual picker (syncs the text input both ways) ───
  const togglePage = useCallback((pageNum: number) => {
    const cur = pageCount ? parsePageRangeOrdered(pageRange, pageCount) : [];
    const next = cur.includes(pageNum) ? cur.filter((p) => p !== pageNum) : [...cur, pageNum];
    onRangeChange(formatPageRangeLoose(next));
  }, [pageCount, pageRange, onRangeChange]);

  const clearSelection = useCallback(() => { onRangeChange(''); }, [onRangeChange]);

  // ─── Extract pages using pdf-lib copyPages ───
  const handleExtract = useCallback(async () => {
    if (!originalFile || !pageCount) return;
    const ordered = parsePageRangeOrdered(pageRange, pageCount);
    if (ordered.length === 0) {
      setError('Click page thumbnails or type the page numbers you want. Example: 1, 3, 5-7');
      return;
    }
    // PDFCraft refuses a delete that would leave the source without pages.
    if (deleteAfter && ordered.length >= pageCount) {
      setError('Deleting these pages would leave the source PDF with no pages. Uncheck "Delete extracted pages from the source" or pick fewer pages.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    if (zipBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(zipBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    zipBlobUrlRef.current = null;
    if (trimmedUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(trimmedUrlRef.current);
    trimmedUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setTrimmedUrl(null);
    setTrimmedSize(0);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgress(20);
      const bytes = await originalFile.arrayBuffer();
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      // Card rotate buttons bake into the output — same-to-same with Merge PDF.
      // Single-file view keys rotations by page index; bulk view keys by file
      // index (only files[0] is extracted, so its card rotation covers all pages).
      const cardRotationFor = (zeroBasedPage: number): number => {
        if (files.length === 1) return ((rotations[zeroBasedPage] ?? 0) % 360 + 360) % 360;
        return ((rotations[0] ?? 0) % 360 + 360) % 360;
      };
      if (outputMode === 'separate') {
        // ── Separate files mode (PDFCraft parity): one PDF per selected page, zipped ──
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
        for (let i = 0; i < ordered.length; i++) {
          const one = await PDFDocument.create();
          const [copied] = await one.copyPages(src, [ordered[i] - 1]);
          const rot = cardRotationFor(ordered[i] - 1);
          if (rot !== 0) {
            copied.setRotation(degrees((copied.getRotation().angle + rot) % 360));
          }
          one.addPage(copied);
          const pageBytes = await one.save();
          // PDFCraft names each separate file <stem>-page<n>.pdf (n = the source page).
          zip.file(`${baseName}-page${ordered[i]}.pdf`, pageBytes);
          setProgress(20 + Math.round(((i + 1) / ordered.length) * 70));
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        zipBlobUrlRef.current = url;
        setResultBlobUrl(url); // result card reads this
        resultBlobUrlRef.current = url;
        setResultSize(zipBlob.size);
        setResultPageCount(ordered.length);
        setProgress(100);
      } else {
        // ── Single PDF mode (default): all selected pages in one new PDF ──
        setProgress(50);
        const newPdf = await PDFDocument.create();
        const zeroBased = ordered.map((p) => p - 1);
        const pages = await newPdf.copyPages(src, zeroBased);
        for (let j = 0; j < pages.length; j += 1) {
          const rot = cardRotationFor(zeroBased[j]);
          if (rot !== 0) {
            pages[j].setRotation(degrees((pages[j].getRotation().angle + rot) % 360));
          }
          newPdf.addPage(pages[j]);
        }
        setProgress(85);
        const outBytes = await newPdf.save();
        const blob = new Blob([outBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setResultBlobUrl(url);
        resultBlobUrlRef.current = url;
        setResultSize(blob.size);
        setResultPageCount(pages.length);
        setProgress(100);
      }
      // ── PDFCraft page_extract delete: true — a trimmed copy of the source ──
      if (deleteAfter) {
        setProgress(90);
        const trimmedDoc = await PDFDocument.load(new Uint8Array(bytes.slice(0)), { ignoreEncryption: true });
        // Remaining pages keep their card rotation too (same-to-same with the extracted output).
        const tPages = trimmedDoc.getPages();
        for (let pi = 0; pi < tPages.length; pi += 1) {
          const rot = cardRotationFor(pi);
          if (rot !== 0) {
            tPages[pi].setRotation(degrees((tPages[pi].getRotation().angle + rot) % 360));
          }
        }
        for (const pageNum of [...ordered].sort((a, b) => b - a)) {
          trimmedDoc.removePage(pageNum - 1);
        }
        const trimmedBytes = await trimmedDoc.save();
        const trimmedBlob = new Blob([trimmedBytes], { type: 'application/pdf' });
        const tUrl = URL.createObjectURL(trimmedBlob);
        trimmedUrlRef.current = tUrl;
        setTrimmedUrl(tUrl);
        setTrimmedSize(trimmedBlob.size);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while extracting pages. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not extract pages from that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, pageCount, pageRange, outputMode, deleteAfter, files.length, rotations]);

  // ─── Download the trimmed source (delete-after extraction) ───
  const handleDownloadTrimmed = useCallback(() => {
    if (!trimmedUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-pages-removed.pdf`;
    link.href = trimmedUrl;
    link.click();
  }, [trimmedUrl, originalFile]);

  // ─── Download the result (single PDF or ZIP of separate files) ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = outputMode === 'separate' ? `${baseName}-pages.zip` : `${baseName}-extracted.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile, outputMode]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    if (zipBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(zipBlobUrlRef.current);
    zipBlobUrlRef.current = null;
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setFiles([]);
    setPageRange('');
    setResultBlobUrl(null);
    setResultSize(0);
    setResultPageCount(0);
    setProgress(0);
    setError(null);
    setIsProcessing(false);
    setIsReading(false);
    setPageCount(null);
    setRotations({});
    setThumbs([]);
    setIsGeneratingThumbs(false);
    setOutputMode('single');
    setDeleteAfter(false);
    setTrimmedUrl(null);
    setTrimmedSize(0);
    if (trimmedUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(trimmedUrlRef.current);
      trimmedUrlRef.current = null;
    }
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      // Bulk → single-file view switches the rotation keys from file index back
      // to page index — clear the store so the two meanings never mix.
      if (next.length === 1) setRotations({});
      return next;
    });
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Scissors className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Extract pages"
            tagline="Pick the pages you want from any PDF and get a new PDF with just those pages, in your chosen order. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual PDF Extract Pages UI)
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
                /* ── RESULT CARD ── (post-process success per ilovepdf spec) */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your extracted {outputMode === 'separate' ? 'files are' : 'PDF is'} ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {outputMode === 'separate'
                              ? `${resultPageCount} PDF file${resultPageCount === 1 ? '' : 's'} zipped · ${formatBytes(resultSize)}`
                              : `${resultPageCount} page${resultPageCount === 1 ? '' : 's'} · ${formatBytes(resultSize)}`}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                        {trimmedUrl && (
                          <Button
                            onClick={handleDownloadTrimmed}
                            variant="outline"
                            className="rounded-full px-5 py-2.5 h-auto"
                          >
                            <Download className="h-3.5 w-3.5" /> Download trimmed source ({formatBytes(trimmedSize)})
                          </Button>
                        )}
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
                  <PdfToolNavRail activeHref="/pdf-extract-pages/" />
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
                    /* ── Mobile-only settings drawer (Extract Pages tool — desktop lg+ completely untouched) ── */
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
                    title="Extract Pages"
                    icon={<Scissors className="h-5 w-5" />}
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
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: visual page picker grid (same pattern as PDF Page Remover) ──
                             Click a page to toggle it for extraction. Selection syncs with the
                             "Pages to extract" text input in the settings panel. */
                          <div className="flex-1 flex flex-col min-h-0">
                            {thumbs.length === 0 ? (
                              <div className="flex-1 flex items-center justify-center py-12 text-muted-foreground">
                                {isGeneratingThumbs ? (
                                  <div className="flex items-center gap-2 text-xs">
                                    <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                                  </div>
                                ) : (
                                  <span className="text-xs">No thumbnails.</span>
                                )}
                              </div>
                            ) : (
                              <div className="flex-1 grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 content-start">
                                {thumbs.map((t) => {
                                  const selected = selectedSet.has(t.pageNum);
                                  const pageRotation = rotations[t.pageNum - 1] ?? 0;
                                  return (
                                    <div
                                      key={t.pageNum}
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => togglePage(t.pageNum)}
                                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePage(t.pageNum); } }}
                                      aria-pressed={selected}
                                      aria-label={`Page ${t.pageNum}${selected ? ' (selected for extraction)' : ''}`}
                                      className={`text-center group cursor-pointer rounded-lg p-1 transition-all border-2 outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? 'border-primary bg-primary/10' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                    >
                                      <div className="relative aspect-[3/4] bg-muted/30 rounded-md overflow-hidden border border-border/40 flex items-center justify-center p-1">
                                        <img src={t.url} alt={`Page ${t.pageNum}`} className="max-w-full max-h-full object-contain" style={{ transform: `rotate(${pageRotation}deg)`, transition: 'transform 0.3s ease' }} />
                                        {/* Page number badge (top-left) */}
                                        <span className={`absolute top-1 left-1 inline-flex h-5 min-w-5 px-1 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${selected ? 'bg-primary text-primary-foreground' : 'bg-black/60 text-white'}`}>
                                          {t.pageNum}
                                        </span>
                                        {/* Rotate button (bottom-right, hover) — same-to-same with Merge PDF cards:
                                            spins this page AND the rotation bakes into the extracted output. */}
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); setRotations((prev) => ({ ...prev, [t.pageNum - 1]: ((prev[t.pageNum - 1] ?? 0) + 90) % 360 })); }}
                                          className="absolute bottom-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-primary"
                                          aria-label={`Rotate page ${t.pageNum}`}
                                        >
                                          <RotateCw className="h-3 w-3" />
                                        </button>
                                        {/* Check / add button (top-right) */}
                                        <span className={`absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-white text-[10px] font-bold transition-all ${selected ? 'bg-primary' : 'bg-black/40 opacity-0 group-hover:opacity-100'}`}>
                                          {selected ? (
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                          ) : (
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5v14" /></svg>
                                          )}
                                        </span>
                                        {/* Extracted overlay (when selected) */}
                                        {selected && (
                                          <div className="absolute inset-0 bg-primary/15 flex items-center justify-center">
                                            <span className="text-[9px] font-bold text-primary bg-white/90 dark:bg-slate-900/90 px-1.5 py-0.5 rounded">EXTRACT</span>
                                          </div>
                                        )}
                                      </div>
                                      <div className={`text-[10px] mt-1 font-semibold ${selected ? 'text-primary' : 'text-foreground'}`}>
                                        Page {t.pageNum}
                                      </div>
                                    </div>
                                  );
                                })}
                                {/* Add more card — box type, SAME structure as page thumbnails */}
                                <button
                                  type="button"
                                  onClick={() => fileInputRef.current?.click()}
                                  className="text-center group rounded-lg p-1 transition-all border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 text-white/70 hover:text-white flex flex-col"
                                  aria-label="Add more PDFs"
                                >
                                  <div className="relative flex-1 aspect-[3/4] rounded-md overflow-hidden flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-1">
                                      <UploadCloud className="h-5 w-5" />
                                      <span className="text-[10px] font-semibold">Add more</span>
                                    </div>
                                  </div>
                                  <div className="text-[10px] mt-1 font-semibold text-transparent select-none">.</div>
                                </button>
                              </div>
                            )}
                            {pageCount != null && pageCount > MAX_THUMBS && (
                              <p className="mt-3 text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed text-center">
                                Showing first {MAX_THUMBS} of {pageCount} pages. To extract pages past page {MAX_THUMBS}, type the page numbers in the Pages to extract field.
                              </p>
                            )}
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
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
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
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
                        {/* Pages to extract input — bordered section (compressor pattern) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="page-range" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Pages to extract
                          </label>
                          <Input
                            id="page-range"
                            type="text"
                            value={pageRange}
                            onChange={(e) => onRangeChange(e.target.value)}
                            placeholder={pageCount ? `e.g. 1, 3, 5-${Math.min(7, pageCount)}` : 'e.g. 1, 3, 5-7'}
                            className="text-sm h-10 tabular-nums"
                            autoComplete="off"
                            spellCheck={false}
                          />
                          <p className="mt-2 text-[11px] text-muted-foreground leading-snug">
                            Click page thumbnails on the left to pick pages, or type them here. Use commas for single pages and hyphens for ranges. Page numbers start at 1. Whitespace is ignored. Out-of-range pages are skipped.
                          </p>
                          {pageRange.trim() && (
                            <div className="mt-3 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <FileDown className="h-3.5 w-3.5 text-primary" />
                                  <span className="text-xs font-semibold text-primary tabular-nums">
                                    {selectedCount} page{selectedCount === 1 ? '' : 's'} will be in the new PDF
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={clearSelection}
                                  className="text-[10px] font-bold text-muted-foreground hover:text-destructive transition-colors underline underline-offset-2"
                                  aria-label="Clear page selection"
                                >
                                  Clear
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                        {/* Output mode selector — One PDF (default) vs Separate files (PDFCraft parity) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                            Output
                          </label>
                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={() => { setOutputMode('single'); clearResult(); }}
                              aria-pressed={outputMode === 'single'}
                              className={`group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-all ${outputMode === 'single' ? 'border-primary/40 bg-primary/5' : 'border-border/40 hover:border-border/70 hover:bg-muted/30'}`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block text-xs font-bold text-foreground">One PDF</span>
                                <span className="mt-0.5 block text-[11px] text-muted-foreground leading-snug">All selected pages combined into one new PDF, in your chosen order</span>
                              </span>
                              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${outputMode === 'single' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60'}`}>
                                {outputMode === 'single' && (
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                )}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => { setOutputMode('separate'); clearResult(); }}
                              aria-pressed={outputMode === 'separate'}
                              className={`group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-all ${outputMode === 'separate' ? 'border-primary/40 bg-primary/5' : 'border-border/40 hover:border-border/70 hover:bg-muted/30'}`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block text-xs font-bold text-foreground">Separate files</span>
                                <span className="mt-0.5 block text-[11px] text-muted-foreground leading-snug">One PDF file per selected page, all zipped together for one download</span>
                              </span>
                              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${outputMode === 'separate' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60'}`}>
                                {outputMode === 'separate' && (
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                )}
                              </span>
                            </button>
                          </div>
                        </div>
                        {/* Delete after extract — PDFCraft page_extract delete: true */}
                        <div className="py-4 px-3 -mx-1 space-y-2">
                          <div className="flex items-start gap-2">
                            <input
                              id="extract-delete-after"
                              type="checkbox"
                              checked={deleteAfter}
                              onChange={(e) => { setDeleteAfter(e.target.checked); clearResult(); }}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                            />
                            <div className="min-w-0">
                              <label htmlFor="extract-delete-after" className="text-[11px] font-semibold text-foreground leading-snug block">
                                Delete extracted pages from the source
                              </label>
                              <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">
                                You get a second download: the source PDF with the extracted pages removed. The source file on your device is never changed.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel={selectedCount > 0 ? `Extract ${selectedCount} page${selectedCount === 1 ? '' : 's'}` : 'Extract Pages'}
                    onAction={handleExtract}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionDisabled={!pageCount || selectedCount === 0}
                    actionHint={pageCount ? `${pageCount} page${pageCount === 1 ? '' : 's'} in source · ${formatBytes(originalSize)} · ${outputMode === 'separate' ? 'Output is a ZIP with one PDF per selected page.' : 'Output is a single PDF with just the pages you pick.'}` : 'Reading PDF…'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Extract Pages tool — desktop lg+ uses inline sidebar, untouched) ──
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
          src="/images/pdf-tools/pdf-extract-pages.webp"
          alt="Free online PDF page extractor illustration showing selected pages sliding out of a document"
          ariaLabel="pdf-extract-pages illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Why Pick Our PDF Page Extractor
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Fast, private, flexible syntax. No signup, no watermark, no limits. 100% browser-based.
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
                Extract Pages from a PDF in 3 Steps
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
                Pull Just the Pages You Need
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From sharing a section to printing a single page — extract any page from any PDF.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to extracting pages from a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Extract Pages: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about extracting specific pages from a PDF — page range syntax, document order, small file sizes, and how to share only the pages you need.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Extract Pages Tool?</h3>
                <p>
                  A <strong>PDF Extract Pages tool</strong> lets you type a list of page numbers
                  and ranges, and the tool builds a new PDF that contains only those pages from
                  your source file. You type something like "1, 3, 5-7" and the output is a new
                  PDF with pages 1, 3, 5, 6, and 7 in that order. Pages you did not list are
                  dropped from the result.
                </p>
                <p>
                  Think of it as picking specific cards from a deck. You see the full deck, call
                  out the cards you want by number, and the tool hands you a smaller deck with
                  only those cards, in the order you called them. The original deck stays
                  untouched on the table.
                </p>
                <p>
                  This is different from a PDF Splitter (which breaks a PDF into many separate
                  files) and a PDF Page Remover (which drops pages from one PDF and gives back
                  one PDF). The Extractor takes one PDF, picks the pages you list, and gives
                  back one PDF with only those pages. Use it to share a section, email a single
                  page, or print only the pages you need.
                </p>

                <h3>Why Use Our Free PDF Extract Pages Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Flexible page syntax.</strong> Type "1, 3, 5-7" for pages 1, 3, 5,
                    6, and 7. Commas for single pages, dashes for ranges. Whitespace is
                    ignored. Out-of-range pages are skipped silently.
                  </li>
                  <li>
                    <strong>Custom output order.</strong> The new PDF has the pages in the order
                    you type them. For example, "3, 1, 5" produces a PDF with page 3 first,
                    then page 1, then page 5. A fast way to reorder pages too.
                  </li>
                  <li>
                    <strong>One new PDF.</strong> The output is one PDF with only the pages you
                    picked, in document order or your custom order. Different from a splitter
                    that creates many files.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library copies the page
                    objects into a new PDF inside your browser. No upload, no signup, no
                    server. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Extract pages from one PDF or a
                    hundred. No watermarks, no daily limits, no hidden fees. The tool is free
                    forever.
                  </li>
                </ul>

                <h3>How Page Extraction Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, copy page objects, and save a new file. When
                  you click Extract Pages, the tool follows a simple three-step process.
                </p>
                <p>
                  First, it parses your page list (like "1, 3, 5-7") and turns it into an
                  ordered array of page indices, expanding ranges and skipping out-of-range
                  pages. Second, it creates a new empty PDFDocument in memory. Third, for each
                  page index in your list, it calls <code>copyPages()</code> on the source PDF,
                  which clones the page object — preserving all text, fonts, images, and links —
                  and adds it to the new PDF in that position.
                </p>
                <p>
                  After every page is copied, the tool saves the new PDFDocument as a fresh
                  file you can download. The original PDF on your device is never modified.
                  The new file is a separate, smaller copy with only the pages you picked.
                </p>

                <h3>Step-by-Step: Using the PDF Extract Pages Tool</h3>
                <p>Follow these four steps to extract pages from any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and
                    shows the total page count. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Type the pages you want.</strong> Enter page numbers or ranges in
                    the box. For example, "1, 3, 5-7" gives you pages 1, 3, 5, 6, and 7. Use
                    commas to separate single pages and dashes for ranges. Whitespace is
                    ignored.
                  </li>
                  <li>
                    <strong>Review the page list.</strong> The tool shows you which pages will
                    be extracted, in the order they will appear in the new PDF. Make sure the
                    list is right before you click Extract Pages.
                  </li>
                  <li>
                    <strong>Click Extract Pages.</strong> The tool builds a new PDF with only
                    the pages you picked, in the order you typed. Click Download to save the new
                    PDF. The original on your device stays untouched.
                  </li>
                </ol>

                <h3>Real-World Examples of Extracting PDF Pages</h3>
                <p>Here are three real jobs where an Extractor saves the day:</p>
                <ul>
                  <li>
                    <strong>Share one page from a long report.</strong> A user has a 50-page
                    report but only needs to send page 12 to a colleague. They upload the PDF,
                    type "12" in the box, click Extract Pages, and download a 1-page PDF. They
                    attach the small file to an email and send it.
                  </li>
                  <li>
                    <strong>Pull a section out of a contract.</strong> A lawyer needs to share
                    pages 5 through 10 of a 30-page contract with opposing counsel. They upload
                    the PDF, type "5-10" in the box, click Extract Pages, and download a 6-page
                    PDF. The section travels as one focused file.
                  </li>
                  <li>
                    <strong>Print only specific pages.</strong> A user has a 20-page PDF but
                    only wants to print pages 1, 3, and 7 on paper. They upload the PDF, type
                    "1, 3, 7" in the box, click Extract Pages, and download a 3-page PDF. They
                    open the small file and print it — saving paper and ink.
                  </li>
                </ul>

                <h3>Who Uses a PDF Extract Pages Tool? Industries and Roles</h3>
                <p>Lots of people need to pull only specific pages from a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — exhibits and filings.</strong> Lawyers pull a specific
                    exhibit out of a long contract or court filing to share with opposing
                    counsel. The Extractor builds a focused PDF with only the right pages.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants pull the
                    executive summary or a specific section out of a 100-page proposal. The
                    client gets a focused PDF they can read in five minutes.
                  </li>
                  <li>
                    <strong>Accounting — invoices and statements.</strong> Accountants pull
                    one invoice out of a multi-invoice PDF statement. The single page goes to
                    the matching vendor or customer.
                  </li>
                  <li>
                    <strong>Education — worksheets and slides.</strong> Teachers pull one
                    worksheet or one slide out of a big packet to share with a student who
                    missed a class. One focused PDF instead of the whole deck.
                  </li>
                  <li>
                    <strong>Personal — email and print.</strong> Anyone with a big PDF who
                    needs to share or print only a few pages can pull those pages out. The
                    small file fits under email size limits and saves paper at the printer.
                  </li>
                </ul>

                <h3>PDF Extract Pages Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about extracting pages from a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Extract</strong></dt>
                    <dd>Pull specific pages out of a source PDF and combine them into a new
                    PDF. The source file is never modified — only the new PDF contains the
                    pages you picked.</dd>
                  </div>
                  <div>
                    <dt><strong>Page Range</strong></dt>
                    <dd>A span of pages written as start-end, like 5-10. The tool expands
                    ranges into individual page numbers (5, 6, 7, 8, 9, 10) before it copies
                    the pages.</dd>
                  </div>
                  <div>
                    <dt><strong>Comma Syntax</strong></dt>
                    <dd>Separating single pages or ranges with commas. For example, "1, 3,
                    5-7" means page 1, page 3, and pages 5 through 7. Whitespace is ignored.
                  </dd>
                  </div>
                  <div>
                    <dt><strong>Document Order</strong></dt>
                    <dd>The order in which pages appear in the new PDF. By default, the tool
                    uses the order you type. Type "3, 1, 5" and the new PDF starts with page
                    3, then page 1, then page 5.</dd>
                  </div>
                  <div>
                    <dt><strong>copyPages()</strong></dt>
                    <dd>A method in pdf-lib that clones a page object from the source PDF into
                    the new PDF, keeping all text, fonts, images, and links intact. The
                    Extractor uses it to copy each page you listed.</dd>
                  </div>
                  <div>
                    <dt><strong>Out-of-Range</strong></dt>
                    <dd>A page number that does not exist in the source PDF. For example, page
                    99 in a 10-page PDF. The tool skips out-of-range pages silently so your
                    extraction does not fail on a typo.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted PDF will be exactly what you want:</p>
                <ul>
                  <li>
                    <strong>Use ranges for consecutive pages.</strong> Instead of typing
                    "5, 6, 7, 8, 9, 10", type "5-10". Same result, less typing, less chance
                    of a typo skipping a page.
                  </li>
                  <li>
                    <strong>Check the page count first.</strong> Look at the total page count
                    the tool shows after upload. Make sure the page numbers you type fall inside
                    that count. Out-of-range pages are skipped silently.
                  </li>
                  <li>
                    <strong>Type pages in the order you want them.</strong> The new PDF has
                    the pages in the order you type. Type "3, 1, 5" for a 3-page PDF starting
                    with page 3, then page 1, then page 5. Useful for reordering too.
                  </li>
                  <li>
                    <strong>Test on a small range first.</strong> Run the tool on a 3-page
                    range, open the result, and confirm the right pages were extracted. Then
                    run it on the full list. Faster than redoing a 20-page extraction.
                  </li>
                  <li>
                    <strong>Use Extract before you send.</strong> If you only need a few pages
                    of a big PDF for an email, extract those pages first. The smaller file fits
                    under email size limits and the recipient sees only what you want to share.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most extraction problems:</p>
                <ul>
                  <li>
                    <strong>Using the wrong range syntax.</strong> Use a dash for ranges, not a
                    hyphen with spaces. "5-10" works, "5 - 10" works (whitespace is ignored),
                    but "5 to 10" does not. Stick to "5-10".
                  </li>
                  <li>
                    <strong>Confusing extract with split.</strong> The Extractor takes one PDF
                    and gives back one PDF with only the pages you list. The Splitter takes
                    one PDF and breaks it into many separate files. Pick the right tool.
                  </li>
                  <li>
                    <strong>Forgetting to download.</strong> The page list you see is a preview.
                    The new PDF is only created when you click Extract Pages. Always click the
                    button and download before you close the tab.
                  </li>
                  <li>
                    <strong>Typing page numbers out of order.</strong> If you type "5, 1, 3" the
                    new PDF will be in that order — page 5, then page 1, then page 3. If you
                    want document order, type "1, 3, 5" instead.
                  </li>
                </ul>

                <h3>PDF Extract Pages vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Page Remover</strong> takes one PDF and gives back one PDF with
                  the pages you marked dropped. It is the inverse of the Extractor — Remover
                  drops what you mark, Extractor keeps what you list. Use Extractor when you
                  know exactly which pages you want, Remover when you know which pages you do
                  not want.
                </p>
                <p>
                  A <strong>PDF Splitter</strong> breaks one PDF into many separate PDF files,
                  one per page or one per range. Use it when you want many small files, not one
                  focused PDF. The Extractor always returns one PDF.
                </p>
                <p>
                  The <strong>PDF Extract Pages</strong> tool is the right pick when you have
                  one PDF, you know which pages you want, and you want one new PDF with only
                  those pages. Most users keep Extract, Remove, and Split bookmarked and pick
                  the one that matches the job. For full drag-and-drop reordering, use the PDF
                  Page Reorder tool.
                </p>

                <h3>Ready to Extract Pages From Your PDF?</h3>
                <p>
                  You now know what a PDF Extract Pages tool is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, type the page numbers or ranges you want (like "1, 3,
                  5-7"), and click Extract Pages. In a few seconds you will have a new PDF with
                  only the pages you picked, in the order you typed. It is free, private, and
                  runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Extract Pages tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-extract-pages/" />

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
              Ready to Extract Pages from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pick the pages you want, get one new PDF with only those pages. 100% browser-based.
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
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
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
