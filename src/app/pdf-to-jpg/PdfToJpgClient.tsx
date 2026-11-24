'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  FileImage,
  UploadCloud,
  Download,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  MousePointerClick,
  FileDown,
  Images,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("JPG + PNG", "100% Browser-Based", "No Sign-up Needed",
// "ZIP Download") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Conversion', desc: 'Each page is rendered to an image in seconds. Get all pages bundled into one neat ZIP file. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js and the Canvas API do all the work inside your browser. No uploads, no tracking.', color: 'from-primary to-primary' },
  { icon: FileImage, title: 'JPG or PNG', desc: 'Pick JPG for small photo files or PNG for sharp text and lines. Choose your quality level. Get exactly the images you need.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Images, name: 'Web Use', desc: 'Turn PDF pages into images you can put on a website or blog. Images load in any browser, no PDF viewer needed.' },
  { icon: Smartphone, name: 'Social Media', desc: 'Share a PDF page on Instagram, Facebook, or Twitter. Convert it to an image first since social sites prefer images.' },
  { icon: FileImage, name: 'Image Editing', desc: 'Pull a page out of a PDF so you can edit it in Photoshop, GIMP, or any image editor. Get a clean starting point.' },
  { icon: Eye, name: 'Quick Preview', desc: 'Make thumbnails of every page so you can see the whole PDF at a glance. Faster than opening each page in a viewer.' },
  { icon: FileDown, name: 'Email Attachments', desc: 'Some email apps block PDFs but accept images. Convert your PDF to images so it always goes through.' },
  { icon: Boxes, name: 'Slide Decks', desc: 'Drop each PDF page into a slide as a picture. Build a quick presentation from an existing PDF report.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Pick Format and Quality', desc: 'Choose JPG or PNG. Drag the quality slider from 50% to 100%. Pick a render scale from 1x to 3x for sharper images.' },
  { icon: FileDown, title: '3. Download the ZIP', desc: 'Click "Convert to Images". See thumbnails of every page. Then click "Download ZIP" to save all images at once.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to JPG converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF to JPG converter work?', a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it draws the page onto an HTML5 canvas, then saves the canvas as a JPG or PNG file. All images are zipped together so you get one neat download. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All rendering happens inside your browser using pdf.js and the Canvas API. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What image formats can I get?', a: 'You can pick JPG (smaller, best for photos) or PNG (lossless, best for text and sharp lines). For JPG you can also pick a quality level from 50% to 100%.' },
  { q: 'Can I choose the image quality?', a: 'Yes. For JPG, drag the quality slider from 50% to 100%. Lower quality means smaller files. Higher quality means sharper images. PNG is always lossless so the slider is not used for PNG.' },
  { q: 'How do I download all the images?', a: 'Click "Convert to Images". When done, all images are bundled into one ZIP file. Click "Download ZIP" to save it. Unzip the file to get every page as a separate image.' },
  { q: 'What is the render scale?', a: 'PDFs are vector files, so you can render them at any size. Scale 1x is the default page size. Scale 2x gives double the resolution (sharper, larger files). Scale 3x gives triple resolution (sharpest, biggest files).' },
  { q: 'Will the converter work on my phone?', a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface ResultImage {
  url: string;
  name: string;
  size: number;
  blob: Blob;
}

// ─── Visual page picker (same pattern as PDF Splitter) ──────────────────────
// Thumbnails render ONCE per upload with pdf.js (scale 0.4, JPEG blob URLs).
// Selection is pure UI state afterwards — instant taps, and the export can
// never drift out of sync with the glowing cards.
// Cap how many thumbnails we render (more is slow on very big PDFs).
const MAX_THUMBS = 30;

interface Thumb {
  url: string;
  pageNum: number;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToJpgClient() {
  // ─── Bulk file state (mirrors PdfCompressorClient exactly) ───
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({}); // card rotate buttons — bake into the output (same-to-same with Merge PDF)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── PDF-to-JPG-specific state ───
  const [format, setFormat] = useState<'jpg' | 'png'>('jpg');
  const [quality, setQuality] = useState<number>(90); // 50-100
  const [scale, setScale] = useState<number>(2); // 1, 2, or 3
  // Added for PDFCraft parity (doc_export_images): a DPI override (0 = follow
  // the render scale slider). Page selection is done visually on the
  // splitter-grade page picker in the preview pane.
  const [dpiOverride, setDpiOverride] = useState<number>(0); // 0 = match render scale
  // Visual page picker (splitter pattern) — selected 0-based page indices.
  // Empty selection = export every page.
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [resultImages, setResultImages] = useState<ResultImage[]>([]);
  const [zipBlobUrl, setZipBlobUrl] = useState<string | null>(null);
  const [zipSize, setZipSize] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const zipBlobUrlRef = useRef<string | null>(null);
  const resultUrlsRef = useRef<string[]>([]);

  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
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

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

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
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setPageCount(null);
    setRotations({});
    // clear previous results / blob URLs
    resultUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    resultUrlsRef.current = [];
    if (zipBlobUrlRef.current && zipBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipBlobUrlRef.current);
      zipBlobUrlRef.current = null;
    }
    setZipBlobUrl(null);
    setZipSize(0);
    setResultImages([]);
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
            try {
              if (cancelled) return;
              if (i === 0) setPageCount(doc.numPages);
              const page = await doc.getPage(1);
              const ctx = canvas.getContext('2d');
              if (!ctx || cancelled) continue;
              const targetWidth = 120;
              const viewportBase = page.getViewport({ scale: 1 });
              const renderScale = targetWidth / viewportBase.width;
              const viewport = page.getViewport({ scale: renderScale });
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              canvas.style.maxWidth = '100%';
              canvas.style.maxHeight = '100%';
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: ctx, viewport }).promise;
            } finally {
              // Free the pdf.js document right after its card preview is painted
              // (bulk lists hold one doc per file — never leak the worker memory).
              try { doc.destroy(); } catch { /* ignore */ }
            }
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

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      resultUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      if (zipBlobUrlRef.current && zipBlobUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(zipBlobUrlRef.current);
      }
    };
  }, []);

  // ─── Splitter-grade thumbnail pipeline (same pattern as PDF Splitter) ────
  // Incremental thumbnails: keep one pdf.js document alive so "Load more" can
  // render the next batch without re-parsing the file (500/1000-page PDFs).
  const thumbUrlsRef = useRef<string[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const thumbDocRef = useRef<any>(null);
  const thumbNextRef = useRef<number>(1);

  const destroyThumbDoc = useCallback(() => {
    const doc = thumbDocRef.current;
    thumbDocRef.current = null;
    thumbNextRef.current = 1;
    if (doc) { try { doc.destroy(); } catch { /* ignore */ } }
  }, []);

  // Revoke every thumbnail blob URL (memory) — used on file change, reset, unmount.
  const revokeThumbs = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
  }, []);
  useEffect(() => () => { destroyThumbDoc(); revokeThumbs(); }, [destroyThumbDoc, revokeThumbs]);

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

  // ─── Generate page thumbnails for the visual picker (splitter pattern) ──
  // pdf.js renders each page to a canvas, canvas → JPEG blob → object URL.
  // Pages appear one-by-one as they render, so even big PDFs show progress.
  // The pdf.js document STAYS OPEN so "Load more pages" can render the next
  // batch on demand — a 1000-page PDF never renders all thumbnails up front.
  useEffect(() => {
    if (!originalFile) {
      destroyThumbDoc();
      revokeThumbs();
      setThumbs([]);
      setSelectedPages(new Set());
      return;
    }
    let cancelled = false;
    // Clean any previous thumbnails before regenerating
    revokeThumbs();
    setThumbs([]);
    setSelectedPages(new Set());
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
        setPageCount(pdf.numPages);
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
        // Thumbnail generation is best-effort — conversion still works without it.
        if (!cancelled) setThumbs([]);
      } finally {
        if (!cancelled) setIsGeneratingThumbs(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile, renderThumbFromDoc, revokeThumbs, destroyThumbDoc]);

  // ─── Load more thumbnails on demand (big PDFs: 500/1000 pages) ───
  // Renders the next MAX_THUMBS pages from the still-open pdf.js document.
  const loadMoreThumbs = useCallback(() => {
    const doc = thumbDocRef.current;
    if (!doc || isGeneratingThumbs || pageCount == null) return;
    const from = thumbNextRef.current;
    const to = Math.min(from + MAX_THUMBS - 1, pageCount);
    if (from > pageCount || to < from) return;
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
      if (batch.length > 0) {
        thumbUrlsRef.current = [...thumbUrlsRef.current, ...batch.map((t) => t.url)];
        setThumbs((prev) => [...prev, ...batch]);
      }
      setIsGeneratingThumbs(false);
    })();
  }, [isGeneratingThumbs, pageCount, renderThumbFromDoc]);

  // ─── Toggle one page for export (click a thumbnail card) ───
  // selectedPages stores 0-based page indices; empty set = all pages export.
  const togglePage = useCallback((pageNum: number) => {
    const idx = pageNum - 1;
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  }, []);

  const selectAllPages = useCallback(() => {
    if (pageCount == null) return;
    setSelectedPages(new Set(Array.from({ length: pageCount }, (_, i) => i)));
  }, [pageCount]);

  const clearSelection = useCallback(() => setSelectedPages(new Set()), []);

  // ─── Convert: render every page of every PDF to an image, then zip ───
  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    // clear previous results
    resultUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (zipBlobUrlRef.current && zipBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipBlobUrlRef.current);
      zipBlobUrlRef.current = null;
    }
    setResultImages([]);
    setZipBlobUrl(null);
    setZipSize(0);
    setHasResult(false);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const ext = format === 'jpg' ? 'jpg' : 'png';
      const q = format === 'jpg' ? quality / 100 : undefined;

      // Visual page picker selection (splitter pattern): 0-based indices glow on
      // the cards, converted to 1-based page numbers here. Empty selection =
      // export every page. The selection applies to every PDF in the bulk list
      // (same semantics as the old text range input, minus the typo risk).
      let allowedPages: Set<number> | null = null;
      if (selectedPages.size > 0) {
        allowedPages = new Set(Array.from(selectedPages, (idx) => idx + 1));
      }
      // DPI override (PDFCraft doc_export_images dpi option): 150 DPI is the
      // PDFCraft default; 0 keeps the render scale slider in charge.
      const effectiveScale = dpiOverride > 0 ? dpiOverride / 72 : scale;

      const newImages: ResultImage[] = [];
      let globalIdx = 0;
      // Approximate total = sum of per-file page counts (lazily discovered per file)
      // Each file shows its own "Rendering page X of Y" label.
      for (let fi = 0; fi < files.length; fi += 1) {
        const f = files[fi];
        // Card rotate buttons bake into the output — same-to-same with Merge PDF:
        // each rendered image comes out rotated exactly like its card preview.
        const cardRotation = ((rotations[fi] ?? 0) % 360 + 360) % 360;
        const baseName = (f.name.replace(/\.[^.]+$/, '') || 'pdf').slice(0, 60).replace(/[^\w-]+/g, '_') || 'pdf';
        const buf = await f.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const total = pdf.numPages;
        if (allowedPages) {
          for (const p of allowedPages) {
            if (p > total) throw new Error(`Page ${p} does not exist in "${f.name}" — it has ${total} pages.`);
          }
        }
        for (let i = 1; i <= total; i += 1) {
          if (allowedPages && !allowedPages.has(i)) continue;
          setProgressLabel(`Rendering page ${i} of ${total}...`);
          const page = await pdf.getPage(i);
          // getViewport's rotation REPLACES the page's built-in rotation, so the
          // card rotation is ADDED on top (cumulative, wrapped to 0/90/180/270).
          const viewport = cardRotation !== 0
            ? page.getViewport({ scale: effectiveScale, rotation: ((((page.rotate ?? 0) + cardRotation) % 360) + 360) % 360 })
            : page.getViewport({ scale: effectiveScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Could not get canvas context.');
          // For JPG, fill white background first (no transparency)
          if (format === 'jpg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, mime, q));
          if (!blob) throw new Error(`Could not export page ${i} as image.`);
          const url = URL.createObjectURL(blob);
          const name = `${baseName}-page-${String(globalIdx + 1).padStart(3, '0')}.${ext}`;
          zip.file(name, blob);
          newImages.push({ url, name, size: blob.size, blob });
          globalIdx += 1;
          // `total` is the current file's page count — with mixed page counts the
          // raw ratio can exceed 1, so clamp to keep the bar within 0–90%.
          setProgress(Math.min(90, Math.round((globalIdx / (total * files.length)) * 90)));
          try { await page.cleanup(); } catch { /* ignore */ }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      }

      setProgressLabel('Zipping images...');
      const zipBlob = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        (meta) => { setProgress(90 + Math.round(meta.percent * 0.1)); }
      );
      const zipUrl = URL.createObjectURL(zipBlob);
      setResultImages(newImages);
      resultUrlsRef.current = newImages.map((r) => r.url);
      setZipBlobUrl(zipUrl);
      zipBlobUrlRef.current = zipUrl;
      setZipSize(zipBlob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while converting. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [files, format, quality, scale, dpiOverride, selectedPages, rotations]);

  // ─── Download the ZIP ───
  const handleDownloadZip = useCallback(() => {
    if (!zipBlobUrl || files.length === 0) return;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'pdf';
    a.href = zipBlobUrl;
    a.download = files.length > 1 ? `${baseName}-images-bulk.zip` : `${baseName}-images.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [zipBlobUrl, files]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    resultUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    resultUrlsRef.current = [];
    if (zipBlobUrlRef.current && zipBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(zipBlobUrlRef.current);
      zipBlobUrlRef.current = null;
    }
    setFiles([]);
    setResultImages([]);
    setZipBlobUrl(null);
    setZipSize(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setHasResult(false);
    setIsProcessing(false);
    setPageCount(null);
    setRotations({});
    setThumbs([]);
    setSelectedPages(new Set());
    destroyThumbDoc();
    revokeThumbs();
  }, [destroyThumbDoc, revokeThumbs]);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  // ─── Splitter-grade visual page picker (same pattern as PDF Splitter) ───
  // Rendered once per upload as JPEG thumbnails; selection is pure UI state so
  // taps are instant. Shared by the single-file and bulk views.
  const fileRot = ((rotations[0] ?? 0) % 360 + 360) % 360;
  const pagePicker = pageCount == null ? null : (
    <>
      {pageCount > MAX_THUMBS && (
        <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center shrink-0">
          Showing first {MAX_THUMBS} of {pageCount} pages — tap "Load more pages" below for the next batch
        </span>
      )}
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 content-start">
          {thumbs.map((t) => {
            const selected = selectedPages.has(t.pageNum - 1);
            return (
              <div
                key={t.pageNum}
                role="button"
                tabIndex={0}
                onClick={() => togglePage(t.pageNum)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePage(t.pageNum); } }}
                aria-pressed={selected}
                aria-label={`Page ${t.pageNum}${selected ? ' (selected for export)' : ''}. Click to ${selected ? 'remove this page from' : 'add this page to'} the export selection.`}
                className={`rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-md overflow-hidden border flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer ${selected ? 'border-primary bg-primary/5 dark:bg-primary/10' : 'border-border dark:border-slate-700 hover:border-primary/50'}`}
              >
                <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                  {/* Thumbnail is a JPEG rendered once at upload (splitter pattern):
                      selection is pure CSS + state, so taps are instant. */}
                  <img
                    src={t.url}
                    alt={`Page ${t.pageNum}`}
                    className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                    draggable={false}
                    style={{ transform: `rotate(${fileRot}deg)`, transition: 'transform 0.3s ease' }}
                  />
                  {selected ? (
                    <span className="absolute top-1 left-1 z-10 inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-primary-foreground shadow-sm">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    </span>
                  ) : null}
                </div>
                <div className="px-2 pt-1 pb-1.5 text-center">
                  <p className={`text-[11px] font-medium ${selected ? 'text-primary font-bold' : 'text-slate-700 dark:text-slate-200'}`}>Page {t.pageNum}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {thumbs.length > 0 && pageCount != null && thumbs.length < pageCount && (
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
              <>Load more pages ({thumbs.length} of {pageCount} shown)</>
            )}
          </button>
        </div>
      )}
    </>
  );

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<FileImage className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to JPG Converter"
            tagline="Convert each PDF page into a JPG or PNG image and download all pages as one ZIP file. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (mirrors compressor's green success card + thumbnail grid below) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your images are ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {resultImages.length} image{resultImages.length === 1 ? '' : 's'} · ZIP: {formatBytes(zipSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownloadZip}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download ZIP
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Images</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{resultImages.length}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">ZIP size</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(zipSize)}</div>
                        </div>
                      </div>
                      {/* Thumbnail grid of all rendered page images */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
                        {resultImages.map((img, i) => (
                          <a key={i} href={img.url} download={img.name} className="group no-underline">
                            <div className="aspect-[3/4] bg-muted/30 rounded-lg overflow-hidden border border-border/40 group-hover:border-primary/60 transition-colors flex items-center justify-center p-1">
                              <img src={img.url} alt={`Page ${i + 1}`} className="max-w-full max-h-full object-contain" />
                            </div>
                            <div className="mt-1.5 text-[10px] sm:text-[11px] text-center">
                              <div className="font-semibold text-foreground truncate">Page {i + 1}</div>
                              <div className="text-muted-foreground">{formatBytes(img.size)}</div>
                            </div>
                          </a>
                        ))}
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
                  <PdfToolNavRail activeHref="/pdf-to-jpg/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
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
                    /* ── Mobile-only settings drawer (PDF to JPG tool — desktop lg+ completely untouched) ── */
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
                    title="PDF to JPG"
                    icon={<FileImage className="h-5 w-5" />}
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
                          /* ── SINGLE FILE: splitter-grade page picker (same-to-same with PDF Splitter) ── */
                          <div className="flex-1 flex flex-col items-center justify-start gap-2 py-1 min-h-0">
                            <div className="flex items-center justify-center gap-2 flex-wrap shrink-0">
                              <div className="rounded-md border border-border/40 bg-background/60 px-3 py-2 text-center max-w-full">
                                <p className="text-sm font-medium text-foreground truncate max-w-[260px]" title={originalFile.name}>{originalFile.name}</p>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  {formatBytes(originalSize)}
                                  {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setRotations((prev) => ({ ...prev, [0]: ((prev[0] ?? 0) + 90) % 360 }))}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate all pages of this PDF"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFile(0)}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label={`Remove ${originalFile.name}`}
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg> Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more PDFs
                              </button>
                            </div>
                            <div className="w-full flex flex-col min-h-0">
                              {pagePicker}
                            </div>
                            <p className="text-center text-[10px] text-muted-foreground/80 shrink-0">
                              Tap page cards to pick which pages export — selected pages glow. Empty selection exports every page.
                            </p>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            {/* Grid of equal file cards — with number badge (matches splitter) */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  {/* Thumbnail — real PDF page render for EVERY card */}
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    {/* Number badge (top-left) — same as splitter */}
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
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
                            {/* ── Pages to export: visual picker below the bulk cards ── */}
                            <div className="mt-3 shrink-0">
                              <p className="text-xs font-bold uppercase tracking-wide text-foreground mb-1.5">Pages to export — tap cards below</p>
                              {pagePicker}
                            </div>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Format option buttons — same button-row pattern as compressor's level selector */}
                        {([
                          { value: 'jpg', title: 'JPG', subtitle: 'Smaller file size, best for photos' },
                          { value: 'png', title: 'PNG', subtitle: 'Lossless, sharp text and lines' },
                        ] as const).map((opt) => {
                          const active = format === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setFormat(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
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
                        {/* Quality slider — raw <input type="range">, disabled (dim + pointer-events-none) when format === 'png' */}
                        <div className={`mt-4 pt-4 border-t border-border/40 transition-opacity ${format === 'jpg' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Quality</span>
                            <span className="text-xs font-bold text-primary">{quality}%</span>
                          </div>
                          <input
                            type="range"
                            min={50}
                            max={100}
                            step={5}
                            value={quality}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            disabled={format !== 'jpg'}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary disabled:cursor-not-allowed"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">50%</span>
                            <span className="text-muted-foreground">100%</span>
                          </div>
                        </div>
                        {/* Render scale slider — SAME structure as the quality slider block */}
                        <div className="mt-4 pt-4 border-t border-border/40">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Render scale</span>
                            <span className="text-xs font-bold text-primary">{scale}x</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={3}
                            step={1}
                            value={scale}
                            onChange={(e) => setScale(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">1x</span>
                            <span className="text-muted-foreground">2x</span>
                            <span className="text-muted-foreground">3x</span>
                          </div>
                        </div>
                        {/* Resolution DPI (PDFCraft parity — doc_export_images default 150 DPI) */}
                        <div className="mt-4 pt-4 border-t border-border/40">
                          <label htmlFor="pdf-to-jpg-dpi" className="text-xs font-bold uppercase tracking-wide text-foreground block mb-2">Resolution</label>
                          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Resolution in DPI">
                            {([
                              { value: 0, label: 'Scale' },
                              { value: 72, label: '72' },
                              { value: 150, label: '150' },
                              { value: 300, label: '300' },
                            ] as const).map((opt) => {
                              const active = dpiOverride === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setDpiOverride(opt.value)}
                                  aria-pressed={active}
                                  className={`h-8 text-xs font-semibold border transition-colors ${active ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted/60'}`}
                                >
                                  {opt.value === 0 ? opt.label : `${opt.label} DPI`}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">{dpiOverride > 0 ? `Fixed ${dpiOverride} DPI (150 DPI is the desktop default)` : 'Follows the render scale slider'}</p>
                        </div>
                        {/* Pages to export — the visual picker lives in the preview pane; this block summarizes + quick-actions */}
                        <div className="mt-4 pt-4 border-t border-border/40">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Pages to export</span>
                            <span className="text-xs font-bold text-primary">{selectedPages.size === 0 ? 'All pages' : `${selectedPages.size} selected`}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Page selection actions">
                            <button
                              type="button"
                              onClick={selectAllPages}
                              className="h-8 text-xs font-semibold border border-border text-muted-foreground hover:bg-muted/60 transition-colors"
                            >
                              Select all
                            </button>
                            <button
                              type="button"
                              onClick={clearSelection}
                              disabled={selectedPages.size === 0}
                              className="h-8 text-xs font-semibold border border-border text-muted-foreground hover:bg-muted/60 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                            >
                              Clear selection
                            </button>
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">Click page cards in the preview to pick pages — applies to every PDF in the list.</p>
                        </div>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Convert ${files.length} PDFs` : `Convert to ${format.toUpperCase()}`}
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionDisabled={!pageCount}
                    actionHint={isProcessing && progressLabel ? progressLabel : '100% browser-based · No upload to server'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (PDF to JPG tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !hasResult && (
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
          src="/images/pdf-tools/pdf-to-jpg.webp"
          alt="Free online PDF to JPG converter illustration showing a document transforming into photo images"
          ariaLabel="pdf-to-jpg illustration"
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
                The Best Free PDF to JPG Converter
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Two image formats, three render scales, one neat ZIP. No signup, no watermark, no limits. 100% browser-based.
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
                Convert a PDF to Images in 3 Steps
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
                Convert PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From web pages to social media to email — get images from any PDF.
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to JPG conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF to JPG: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about turning PDF pages into JPG images — quality vs. file size, render scale, and how to bundle every page into one ZIP.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to JPG Converter?</h3>
                <p>
                  A <strong>PDF to JPG converter</strong> is a tool that takes a PDF file and turns
                  every page into a separate JPG image. Instead of opening a PDF in a viewer and
                  taking screenshots one page at a time, you drop the file onto the tool, click
                  once, and get back a ZIP archive containing one JPG per page — numbered in the
                  same order as the source PDF.
                </p>
                <p>
                  Think of it as a camera for PDF pages. You give the tool a multi-page document,
                  pick a quality and render scale, and it photographs each page and hands you a
                  stack of image files. Nothing is uploaded. Nothing is sent to a server. Every
                  page is drawn onto an HTML5 canvas inside your browser using pdf.js and saved as
                  a JPG you can use anywhere.
                </p>

                <h3>Why Use Our Free PDF to JPG Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Every page becomes an image.</strong> Drop a 1-page or a 200-page PDF
                    and the tool renders each page as its own JPG. The pages stay in the same
                    order, numbered 1, 2, 3, and so on, and bundled into a single ZIP file.
                  </li>
                  <li>
                    <strong>JPG or PNG output.</strong> Pick JPG for the smallest photo-style
                    files, or PNG for sharp text, line art, and screenshots with no compression
                    artifacts. Tune JPG quality from 50% to 100% to balance size against
                    sharpness.
                  </li>
                  <li>
                    <strong>Three render scales.</strong> Pick 1x for default page size, 2x for
                    double resolution (sharper, larger files), or 3x for triple resolution
                    (sharpest, biggest files). Great for zooming in on detail or printing.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. Every page is rendered inside your browser
                    using pdf.js and the Canvas API, and JSZip builds the final ZIP on your
                    device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to JPG Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses three built-in browser features: the
                  open-source <strong>pdf.js</strong> library, the <strong>HTML5 Canvas API</strong>,
                  and the <strong>JSZip</strong> JavaScript library. When you click Convert to
                  Images, the tool does four things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF and loads one page into memory. Second, the tool
                  computes the render dimensions — the default page size, multiplied by your
                  chosen render scale (1x, 2x, or 3x). Third, it draws the page onto an HTML5
                  canvas at those dimensions using the pdf.js render function. Fourth, it
                  converts the canvas into a JPG (or PNG) file at the quality you picked. After
                  every page is rendered, JSZip bundles them all into a single ZIP archive so you
                  only need to download one file.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, bank statements, tax forms, or client
                  documents stay completely private — perfect for sensitive material you do not
                  want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to JPG Converter</h3>
                <p>Follow these four steps to convert a PDF into a folder of JPG images:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Pick format and quality.</strong> Choose JPG for photos and small
                    files, or PNG for sharp text and lines. For JPG, drag the quality slider from
                    50% to 100%. For PNG, the slider is hidden because PNG is always lossless.
                  </li>
                  <li>
                    <strong>Set the render scale.</strong> Pick 1x for default page size, 2x for
                    double resolution (sharper text and bigger files), or 3x for triple
                    resolution. Use 2x or 3x if you plan to zoom, print, or crop.
                  </li>
                  <li>
                    <strong>Click Convert to Images.</strong> Watch the progress bar move page by
                    page (Rendering page 5 of 30…). See thumbnails of every page appear in the
                    results list. Click Download ZIP to save all images at once.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to JPG Conversion</h3>
                <p>Here are three real jobs where a PDF to JPG converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 20-page contract for a client.</strong> A lawyer needs to send a
                    signed contract to a client as images, not a PDF, because the client email
                    blocks PDF attachments. They drop the 20-page PDF in, pick JPG at 85% quality,
                    render scale 2x for sharp text, and click Convert. They get back a ZIP with 20
                    numbered JPGs — easy to attach to any email.
                  </li>
                  <li>
                    <strong>A 50-slide training deck for a website.</strong> A trainer has a
                    50-slide PDF that needs to live on the company wiki as images so anyone can
                    view them without a PDF plugin. They drop the PDF in, pick PNG for sharp
                    text, render scale 1x for fast loading, and click Convert. One ZIP, 50 PNG
                    files, ready to upload to the wiki.
                  </li>
                  <li>
                    <strong>A 5-page report for social media.</strong> A marketer wants to share
                    key pages of a research report on LinkedIn and Twitter, which prefer images
                    over PDFs. They drop the 5-page report in, pick JPG at 90% quality, render
                    scale 2x, and click Convert. They pick the best two pages from the ZIP and
                    post them.
                  </li>
                </ul>

                <h3>Who Uses a PDF to JPG Converter? Industries and Roles</h3>
                <p>Lots of people need to turn PDF pages into images. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal &amp; contracts.</strong> Lawyers convert signed contracts,
                    court filings, and affidavits to images so they can be filed in image-only
                    systems, emailed to clients who block PDFs, or pasted into case management
                    software.
                  </li>
                  <li>
                    <strong>Marketing &amp; social media.</strong> Marketers pull key pages out
                    of PDF reports, white papers, and pitch decks so they can post them on
                    LinkedIn, Twitter, Instagram, or Facebook where images perform better than
                    PDFs.
                  </li>
                  <li>
                    <strong>Education &amp; training.</strong> Teachers convert lesson slides,
                    worksheets, and answer keys into images that drop straight into a learning
                    management system, a blog, or a slide deck.
                  </li>
                  <li>
                    <strong>Web &amp; publishing.</strong> Web editors embed PDF pages as images
                    in articles and blog posts so readers do not need a PDF plugin. Authors turn
                    book interior pages into preview images for their website.
                  </li>
                  <li>
                    <strong>Design &amp; print.</strong> Designers pull reference pages out of
                    brand books, packaging dielines, or magazine layouts to drop into Photoshop
                    or Figma. Print shops convert customer PDFs to images for proofing.
                  </li>
                </ul>

                <h3>PDF to JPG Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to JPG. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs are vector files, which means each
                    page can be drawn at any size without going blurry.</dd>
                  </div>
                  <div>
                    <dt><strong>JPG</strong></dt>
                    <dd>A compressed image format best for photos. JPG throws away some color and
                    detail data to make file sizes small. Quality 50%–100% controls how much is
                    thrown away. Great for photographs, less great for sharp text.</dd>
                  </div>
                  <div>
                    <dt><strong>PNG</strong></dt>
                    <dd>A lossless image format best for text, line art, and screenshots. PNG keeps
                    every pixel exactly and supports transparency. Files are larger than JPG but
                    text stays sharp with no blocky artifacts.</dd>
                  </div>
                  <div>
                    <dt><strong>Quality</strong></dt>
                    <dd>How much compression is applied to JPG files. Lower quality means a
                    smaller file but visible blocky artifacts. 80%–90% is a great range for
                    readable text in JPG form.</dd>
                  </div>
                  <div>
                    <dt><strong>Render Scale</strong></dt>
                    <dd>A multiplier on the default page size. 1x is the natural PDF size. 2x
                    doubles the resolution so text stays sharp when you zoom in. 3x triples it
                    for the sharpest detail, at the cost of larger files.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and renders
                    PDF files inside a browser. We use it to read each PDF page and draw it onto
                    the HTML5 canvas without sending the file to a server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your converted images will look sharp and load fast:</p>
                <ul>
                  <li>
                    <strong>Match the format to the content.</strong> Use JPG for photos of
                    people and places where small file size matters. Use PNG for pages with sharp
                    text, line art, tables, or screenshots where readability is critical.
                  </li>
                  <li>
                    <strong>Pick the right render scale.</strong> Use 1x for quick previews and
                    web display, 2x for printed or zoomed-in viewing, and 3x only when you need
                    to crop a small area out of a page. Higher scale means bigger files.
                  </li>
                  <li>
                    <strong>Quality 80%–90% is the sweet spot for JPG.</strong> Below 70% text
                    becomes blocky and hard to read; above 95% the file size grows with no
                    visible improvement. Start at 85% and adjust from there.
                  </li>
                  <li>
                    <strong>Check the page count first.</strong> A 200-page PDF will produce 200
                    images, which can take a few minutes and produce a large ZIP. If you only
                    need a few pages, split the PDF first with our PDF Splitter, then convert the
                    pages you need.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the format, quality, and scale look right
                    before you run a 100-page document through.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to JPG problems:</p>
                <ul>
                  <li>
                    <strong>Picking JPG for sharp text.</strong> JPG compression makes sharp text
                    look blocky around the edges. If your pages are mostly text or line art,
                    switch to PNG for crisp results. JPG is best for photo-heavy pages.
                  </li>
                  <li>
                    <strong>Setting quality too low.</strong> A 50% JPG is much smaller but the
                    text becomes hard to read. For anything people will look at closely, stay
                    above 80%.
                  </li>
                  <li>
                    <strong>Forgetting to pick a render scale.</strong> The default 1x is fine for
                    screens, but if you plan to print or zoom, switch to 2x or 3x. Re-rendering
                    later is wasted effort.
                  </li>
                  <li>
                    <strong>Converting a scanned PDF.</strong> A scanned PDF is already an image
                    inside a PDF wrapper. Converting it to JPG works but does not make the text
                    any sharper. If you need searchable text, run an OCR tool first to add a text
                    layer.
                  </li>
                </ul>

                <h3>PDF to JPG vs Other PDF Conversion Tools</h3>
                <p>
                  A <strong>PDF to HTML</strong> or <strong>PDF to Markdown</strong> converter
                  pulls the actual text layer out of the PDF so you can edit the words. The
                  trade-off is that layout, fonts, and images are not preserved — you get clean
                  text but not a faithful picture of the page. These tools are best when you need
                  to reuse the words in a blog post, email, or doc.
                </p>
                <p>
                  A <strong>PDF to JPG</strong> converter keeps the visual look of every page
                  intact, including fonts, images, and layout. The trade-off is that the text
                  inside the JPG is locked — you cannot edit it or search it. Use PDF to JPG when
                  you need a faithful picture of the page for sharing, embedding, or printing;
                  use PDF to HTML or Markdown when you need the words themselves.
                </p>

                <h3>Ready to Convert Your PDF to JPG?</h3>
                <p>
                  You now know what a PDF to JPG converter is, how pdf.js and the Canvas API work
                  together inside your browser, who uses it, and what mistakes to avoid. The next
                  step is to try it yourself. Open the tool above, drop your PDF onto the upload
                  zone, pick a format, quality, and render scale, and click Convert to Images.
                  In a few seconds you will have a single ZIP file with every page as a separate
                  image. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to JPG converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-to-jpg/" />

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
              Ready to Convert Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Turn each PDF page into a JPG or PNG image. Download all as one ZIP. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileImage className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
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
