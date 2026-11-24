'use client';

import { IMAGE_MAX_FILE_BYTES } from '@/lib/image-size-guard';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Reorder } from 'framer-motion';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  FileType,
  Images,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  CheckCircle2,
  ArrowLeft,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("JPG + PNG + WebP", "100% Browser-Based", "No Sign-up Needed",
// "Reorder Pages") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Combine Many Images', desc: 'Add as many images as you want. Each image becomes one page in your PDF. Reorder them, remove some, then build the file. One PDF with all your pictures.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your images never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies saved anywhere.', color: 'from-primary to-primary' },
  { icon: FileImage, title: 'Three Image Types', desc: 'JPG, PNG, and WebP all work. Mix them in the same PDF. WebP is auto-converted so every page stays sharp and clear.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Full Page Control', desc: 'Pick A4, Letter, or fit-to-image page size. Choose auto, portrait, or landscape. Set margins to none, small, or big. Total control.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Images, name: 'Photo Albums', desc: 'Turn a folder of vacation photos into one PDF you can share or print. Keep your pictures in order on each page.' },
  { icon: FileText, name: 'Document Scans', desc: 'Take photos of paper documents with your phone, then combine them into one clean PDF. Easier than emailing many files.' },
  { icon: Smartphone, name: 'Phone to PDF', desc: 'Make a PDF from screenshots saved on your phone. Pick the order, choose page size, and download a single file.' },
  { icon: FileDown, name: 'Receipt Batches', desc: 'Group many receipts or invoices into one PDF for accounting. Each receipt becomes its own page, easy to flip through.' },
  { icon: Eye, name: 'Presentations', desc: 'Turn a set of charts or slides saved as images into a single PDF. Share one file instead of many attachments.' },
  { icon: Boxes, name: 'Art Portfolios', desc: 'Bundle drawings, paintings, or design drafts into one portfolio PDF. Reorder pages so the story flows the right way.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your Images', desc: 'Click to pick JPG, PNG, or WebP files. Drag and drop many at once. Or paste from your clipboard. Your files stay on your device.' },
  { icon: Settings2, title: '2. Reorder and Set Options', desc: 'Drag image cards to reorder. Remove any you do not want. Pick page size (A4, Letter, or fit), orientation, and margins.' },
  { icon: FileDown, title: '3. Create and Download PDF', desc: 'Click "Create PDF". The file is built in your browser. Then click "Download" to save it. No watermark, no waiting.' },
];

const FAQ_ITEMS = [
  { q: 'Is the JPG to PDF converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one image or a hundred — same free price forever.' },
  { q: 'How does the JPG to PDF converter work?', a: 'The tool loads your images inside your browser. It uses pdf-lib to embed each image as a page in a new PDF. You can pick page size, orientation, and margins. When you click "Create PDF", the file is built on your device. Nothing is sent to a server.' },
  { q: 'Is my image uploaded to a server?', a: 'No. Your images never leave your device. All work happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What image formats can I convert to PDF?', a: 'You can upload JPG, PNG, and WebP files. You can mix all three in the same PDF. JPG and PNG are embedded directly. WebP is converted to PNG inside your browser first, then embedded.' },
  { q: 'Can I reorder the images before making the PDF?', a: 'Yes. Drag any image card up or down the list to reorder. The order of the list is the order of the pages in the PDF.' },
  { q: 'What page sizes can I pick?', a: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or "Fit to image" where each page is exactly the size of its image. You can also pick orientation (auto, portrait, or landscape) and margins (none, small, or big).' },
  { q: 'Will the PDF be a big file?', a: 'The PDF size is close to the sum of your image sizes. If your images are large (say 5 MB each), the PDF will be large too. To make smaller PDFs, resize or compress your images first using our Image Resizer tool.' },
  { q: 'Can I combine many images into one PDF?', a: 'Yes. You can add as many images as you want. Each image becomes one page in the PDF. Reorder them, remove the ones you do not want, then click "Create PDF". One file with all your images.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface ImageItem {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
}

// Page sizes in PDF points (1 pt = 1/72 inch)
const PAGE_SIZES: Record<'a4' | 'letter', { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

const MARGIN_PTS: Record<'none' | 'small' | 'big', number> = {
  none: 0,
  small: 18, // ~0.25 inch
  big: 36,   // ~0.5 inch
};

// Mirror of the Create-PDF page math (handleCreatePdf below) — used by the live
// output preview so what you see is EXACTLY the page pdf-lib will build.
function computePageLayout(
  imgW: number,
  imgH: number,
  pageSize: 'a4' | 'letter' | 'fit',
  orientation: 'auto' | 'portrait' | 'landscape',
  margin: 'none' | 'small' | 'big',
  fitDpi: number,
): { pageW: number; pageH: number; x: number; y: number; drawW: number; drawH: number } {
  const marginPt = MARGIN_PTS[margin];
  let pageW: number;
  let pageH: number;
  if (pageSize === 'fit') {
    // Same DPI override as the engine: 72 DPI draws one point per pixel.
    const pxToPt = 72 / Math.min(1200, Math.max(36, fitDpi || 72));
    pageW = imgW * pxToPt + marginPt * 2;
    pageH = imgH * pxToPt + marginPt * 2;
  } else {
    const base = PAGE_SIZES[pageSize];
    let usePortrait: boolean;
    if (orientation === 'portrait') {
      usePortrait = true;
    } else if (orientation === 'landscape') {
      usePortrait = false;
    } else {
      usePortrait = imgW <= imgH;
    }
    pageW = usePortrait ? base.w : base.h;
    pageH = usePortrait ? base.h : base.w;
  }
  const availW = Math.max(1, pageW - marginPt * 2);
  const availH = Math.max(1, pageH - marginPt * 2);
  const scale = Math.min(availW / imgW, availH / imgH, 1);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const x = (pageW - drawW) / 2;
  const y = (pageH - drawH) / 2;
  return { pageW, pageH, x, y, drawW, drawH };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function JpgToPdfClient() {
  const [imageItems, setImageItems] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  // Added for PDFCraft parity (doc_create from images dpi override): when the
  // page size is "fit", the page is sized from the image's pixel size at this
  // resolution. 72 DPI = one point per pixel = the previous behavior.
  const [fitDpi, setFitDpi] = useState<number>(72);
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [margin, setMargin] = useState<'none' | 'small' | 'big'>('none');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [rotations, setRotations] = useState<Record<string, number>>({}); // card rotate buttons — bake into the output PDF (same-to-same with Merge PDF)
  // Live output preview: which image's page layout is shown (defaults to the
  // first image; ‹ › flips through the rest). Every setting change re-renders
  // it instantly because the preview is pure derived state.
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const itemUrlsRef = useRef<string[]>([]);

  // Derived: the primary file for preview (first in the array)
  const originalFile = imageItems[0]?.file ?? null;
  const originalSize = imageItems.reduce((s, it) => s + it.file.size, 0);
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
    if (imageItems.length === 0 || hasResult) setSettingsOpen(false);
  }, [imageItems.length, hasResult]);

  // track URLs for cleanup
  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => { itemUrlsRef.current = imageItems.map((it) => it.url); }, [imageItems]);
  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
      itemUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Add files: validate, decode dims, append to list (bulk support) ───
  const addFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setRotations({});
    if (pdfBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(pdfBlobUrlRef.current);
      pdfBlobUrlRef.current = null;
    }
    setPdfBlobUrl(null);
    setPdfSize(0);
    const accepted: ImageItem[] = [];
    let sizeSkipped = 0;
    for (const file of list) {
      const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!isImage) continue;
      if (file.size > IMAGE_MAX_FILE_BYTES) {
        sizeSkipped++;
        continue;
      }
      const url = URL.createObjectURL(file);
      try {
        const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
          img.onerror = () => reject(new Error(`Could not read ${file.name}`));
          img.src = url;
        });
        accepted.push({
          id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          url,
          width: dims.w,
          height: dims.h,
        });
      } catch {
        URL.revokeObjectURL(url);
        // skip bad files silently
      }
    }
    if (sizeSkipped > 0) {
      setError(`${sizeSkipped} image${sizeSkipped === 1 ? ' was' : 's were'} skipped — over the 50 MB per-image limit. This keeps the browser tab safe from memory crashes.`);
    }
    if (accepted.length === 0) {
      setError(sizeSkipped > 0
        ? 'All selected images were over the 50 MB per-image limit.'
        : 'Please pick image files (JPG, PNG, or WebP).');
      return;
    }
    setImageItems((prev) => [...prev, ...accepted]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files);
    }
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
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

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        addFiles(files);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // ─── Remove one image ───
  const removeItem = useCallback((id: string) => {
    setImageItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((it) => it.id !== id);
    });
    setRotations((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  // ─── Create the PDF ───
  const handleCreatePdf = useCallback(async () => {
    if (imageItems.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading pdf-lib...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setHasResult(false);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const total = imageItems.length;
      const marginPt = MARGIN_PTS[margin];
      for (let i = 0; i < total; i++) {
        const item = imageItems[i];
        // Card rotate buttons bake into the output — same-to-same with Merge PDF:
        // the created page keeps the rotation shown on its card preview.
        const cardRotation = ((rotations[item.id] ?? 0) % 360 + 360) % 360;
        setProgressLabel(`Embedding image ${i + 1} of ${total}...`);
        const bytes = await item.file.arrayBuffer();
        let img: { width: number; height: number };
        const isJpg = item.file.type === 'image/jpeg' || /\.jpe?g$/i.test(item.file.name);
        const isPngFile = item.file.type === 'image/png' || /\.png$/i.test(item.file.name);
        if (isJpg) {
          img = await pdfDoc.embedJpg(bytes);
        } else if (isPngFile) {
          img = await pdfDoc.embedPng(bytes);
        } else {
          // WebP or other — convert via canvas to PNG
          const imgEl = new Image();
          imgEl.src = item.url;
          await new Promise<void>((res, rej) => {
            imgEl.onload = () => res();
            imgEl.onerror = () => rej(new Error('Could not load image'));
          });
          const canvas = document.createElement('canvas');
          canvas.width = imgEl.naturalWidth;
          canvas.height = imgEl.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Could not get canvas context');
          ctx.drawImage(imgEl, 0, 0);
          const pngBlob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/png'));
          if (!pngBlob) throw new Error('Could not convert image to PNG');
          const pngBytes = await pngBlob.arrayBuffer();
          img = await pdfDoc.embedPng(pngBytes);
        }
        // Decide page size
        let pageW: number;
        let pageH: number;
        if (pageSize === 'fit') {
          // PDFCraft doc_create dpi override: 72 DPI draws one point per pixel;
          // higher DPI values make a smaller, denser page without resampling.
          const pxToPt = 72 / Math.min(1200, Math.max(36, fitDpi || 72));
          pageW = img.width * pxToPt + marginPt * 2;
          pageH = img.height * pxToPt + marginPt * 2;
        } else {
          const base = PAGE_SIZES[pageSize];
          let usePortrait: boolean;
          if (orientation === 'portrait') {
            usePortrait = true;
          } else if (orientation === 'landscape') {
            usePortrait = false;
          } else {
            usePortrait = img.width <= img.height;
          }
          pageW = usePortrait ? base.w : base.h;
          pageH = usePortrait ? base.h : base.w;
        }
        const availW = Math.max(1, pageW - marginPt * 2);
        const availH = Math.max(1, pageH - marginPt * 2);
        const scale = Math.min(availW / img.width, availH / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;
        const page = pdfDoc.addPage([pageW, pageH]);
        page.drawImage(img as unknown as Parameters<typeof page.drawImage>[0], {
          x,
          y,
          width: drawW,
          height: drawH,
        });
        if (cardRotation !== 0) {
          page.setRotation(degrees(cardRotation));
        }
        setProgress(Math.round(((i + 1) / total) * 90));
      }
      setProgressLabel('Saving PDF...');
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPdfBlobUrl(url);
      pdfBlobUrlRef.current = url;
      setPdfSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while creating the PDF. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [imageItems, pageSize, orientation, margin, fitDpi, rotations]);

  // ─── Download the PDF ───
  const handleDownload = useCallback(() => {
    if (!pdfBlobUrl) return;
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.download = `images-${stamp}.pdf`;
    link.href = pdfBlobUrl;
    link.click();
  }, [pdfBlobUrl]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    itemUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setImageItems([]);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setHasResult(false);
    setIsProcessing(false);
    setRotations({});
    setPreviewIdx(0);
  }, []);

  // ─── Live output preview derived state (updates on EVERY setting change) ──
  const pvIdx = imageItems.length > 0 ? Math.min(previewIdx, imageItems.length - 1) : 0;
  const pvItem = imageItems[pvIdx] ?? null;
  const pvRot = pvItem ? ((rotations[pvItem.id] ?? 0) % 360 + 360) % 360 : 0;
  const pvLayout = pvItem ? computePageLayout(pvItem.width, pvItem.height, pageSize, orientation, margin, fitDpi) : null;
  // A rotated page (90°/270°) is shown with the swapped visible aspect — the
  // same way PDF viewers render a page with a /Rotate flag.
  const pvSwap = pvRot === 90 || pvRot === 270;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="JPG to PDF Converter"
            tagline="Combine JPG, PNG, and WebP images into one PDF. Reorder pages, pick page size, set margins. 100% browser-based — your photos never leave your device."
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
                  {/* ── UPLOAD DROPZONE (standardized — matches all other PDF tools) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing}
                    error={error}
                    ariaLabel="Upload images: click, drag and drop, or paste from clipboard"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    multiple
                    buttonLabel="Select images"
                    subtitle="Your images never leave your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                    formatBadges={["JPG", "PNG", "WebP"]}
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (success card) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {imageItems.length} page{imageItems.length === 1 ? '' : 's'} · {formatBytes(pdfSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download PDF
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Images</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{imageItems.length}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Input size</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">PDF size</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(pdfSize)}</div>
                        </div>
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
                  <PdfToolNavRail activeHref="/jpg-to-pdf/" />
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
                    /* ── Mobile-only settings drawer (JPG to PDF tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so "Add more" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="JPG to PDF"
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
                        {imageItems.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-border dark:border-slate-700 transition-shadow hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]">
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <img
                                  src={imageItems[0].url}
                                  alt={imageItems[0].file.name}
                                  className="bg-white shadow-sm border border-slate-200 dark:border-slate-600 object-contain"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${(rotations[imageItems[0].id] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                  draggable={false}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeItem(imageItems[0].id)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${imageItems[0].file.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={imageItems[0].file.name}>{imageItems[0].file.name}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatBytes(imageItems[0].file.size)} · {imageItems[0].width} × {imageItems[0].height}px
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setRotations((prev) => ({ ...prev, [imageItems[0].id]: ((prev[imageItems[0].id] ?? 0) + 90) % 360 }))}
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
                                <UploadCloud className="h-3.5 w-3.5" /> Add more images
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN image + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            {/* Grid of equal image cards — with number badge (matches compressor) */}
                            <Reorder.Group
                              axis="y"
                              values={imageItems}
                              onReorder={setImageItems}
                              as="div"
                              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2"
                            >
                              {imageItems.map((item, idx) => (
                                <Reorder.Item
                                  key={item.id}
                                  value={item}
                                  as="div"
                                  className="group/card relative rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-md overflow-hidden border border-border dark:border-slate-700 flex flex-col cursor-grab active:cursor-grabbing transition-shadow hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]"
                                >
                                  {/* Thumbnail — real image render for EVERY card */}
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <img
                                      src={item.url}
                                      alt={item.file.name}
                                      className="bg-white shadow-sm border border-slate-200 dark:border-slate-600 object-contain"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[item.id] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                      draggable={false}
                                    />
                                    {/* Number badge (top-left) — same as compressor */}
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setRotations((prev) => ({ ...prev, [item.id]: ((prev[item.id] ?? 0) + 90) % 360 })); }}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${item.file.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); removeItem(item.id); }}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove ${item.file.name}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  {/* Filename footer */}
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={item.file.name}>{item.file.name}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(item.file.size)}</p>
                                  </div>
                                </Reorder.Item>
                              ))}
                              {/* Add more card — box type, SAME SIZE/structure as image cards (thumbnail area + footer) */}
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
                            </Reorder.Group>
                          </div>
                        )}
                        {/* ── Live output preview — mirrors the page pdf-lib will build, updates instantly with every setting ── */}
                        {pvItem && pvLayout && (
                          <div className="mt-3 shrink-0 rounded-md border border-border/40 bg-background/60 p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Output preview — page {pvIdx + 1}</span>
                              {imageItems.length > 1 && (
                                <span className="inline-flex items-center gap-1" role="group" aria-label="Preview another image">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                                    disabled={pvIdx <= 0}
                                    aria-label="Previous image"
                                    className="inline-flex h-7 w-7 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                                  </button>
                                  <span className="text-[11px] font-bold tabular-nums">{pvIdx + 1} / {imageItems.length}</span>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewIdx((i) => Math.min(imageItems.length - 1, i + 1))}
                                    disabled={pvIdx >= imageItems.length - 1}
                                    aria-label="Next image"
                                    className="inline-flex h-7 w-7 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                                  </button>
                                </span>
                              )}
                            </div>
                            <div className="flex justify-center py-2">
                              <div
                                className="relative rounded-sm border border-slate-300 dark:border-slate-600 bg-white shadow-sm overflow-hidden"
                                style={{
                                  width: 'min(100%, 320px)',
                                  aspectRatio: pvSwap ? `${pvLayout.pageH} / ${pvLayout.pageW}` : `${pvLayout.pageW} / ${pvLayout.pageH}`,
                                }}
                              >
                                {/* Content box — carries the page rotation exactly like a
                                    viewer applies /Rotate; the image inside is placed with
                                    the SAME centered-fit math the PDF engine uses. */}
                                <div
                                  className="absolute"
                                  style={{
                                    left: '50%',
                                    top: '50%',
                                    width: pvSwap ? `${(pvLayout.pageW / pvLayout.pageH) * 100}%` : '100%',
                                    height: pvSwap ? `${(pvLayout.pageH / pvLayout.pageW) * 100}%` : '100%',
                                    transform: `translate(-50%, -50%)${pvRot !== 0 ? ` rotate(${pvRot}deg)` : ''}`,
                                  }}
                                >
                                  <img
                                    src={pvItem.url}
                                    alt={`Output preview of ${pvItem.file.name}`}
                                    draggable={false}
                                    className="absolute bg-white"
                                    style={{
                                      left: `${(pvLayout.x / pvLayout.pageW) * 100}%`,
                                      top: `${(pvLayout.y / pvLayout.pageH) * 100}%`,
                                      width: `${(pvLayout.drawW / pvLayout.pageW) * 100}%`,
                                      height: `${(pvLayout.drawH / pvLayout.pageH) * 100}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                            <p className="mt-2 text-center text-[10px] text-muted-foreground leading-snug">
                              {pageSize === 'fit'
                                ? `Fit to image · ${Math.round(pvLayout.pageW)} × ${Math.round(pvLayout.pageH)} pt`
                                : `${pageSize === 'a4' ? 'A4' : 'Letter'} · ${orientation === 'auto' ? 'Auto orientation' : orientation === 'portrait' ? 'Portrait' : 'Landscape'}`}
                              {' · '}{margin === 'none' ? 'No margin' : margin === 'small' ? 'Small margin' : 'Big margin'}{pvRot !== 0 ? ` · rotated ${pvRot}°` : ''}
                            </p>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Page size — compact segmented control */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Page size</span>
                          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Page size">
                            {([
                              { value: 'a4' as const, label: 'A4' },
                              { value: 'letter' as const, label: 'Letter' },
                              { value: 'fit' as const, label: 'Fit' },
                            ]).map((opt) => {
                              const active = pageSize === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setPageSize(opt.value)}
                                  aria-pressed={active}
                                  className={`h-9 text-xs font-bold border transition-colors ${active ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted/60'}`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            {pageSize === 'a4'
                              ? 'A4 · 210 × 297 mm · standard worldwide'
                              : pageSize === 'letter'
                                ? 'Letter · 8.5 × 11 in · standard in US/Canada'
                                : 'Each page = image size + margin'}
                          </p>
                        </div>
                        {/* Fit-mode resolution (only shown when "Fit" is selected) */}
                        {pageSize === 'fit' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="jpg-to-pdf-fit-dpi" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Image resolution</label>
                            <input
                              id="jpg-to-pdf-fit-dpi"
                              type="number"
                              min={36}
                              max={1200}
                              value={fitDpi}
                              onChange={(e) => setFitDpi(Number(e.target.value))}
                              className="w-full h-9 text-sm border border-border bg-background px-3 focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <p className="mt-1.5 text-[10px] text-muted-foreground">72 DPI = one point per pixel. Higher DPI makes a smaller page (36-1200).</p>
                          </div>
                        )}
                        {/* Orientation — compact segmented control (page size "Fit" decides its own shape) */}
                        {pageSize !== 'fit' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Orientation</span>
                            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Orientation">
                              {([
                                { value: 'auto' as const, label: 'Auto' },
                                { value: 'portrait' as const, label: 'Portrait' },
                                { value: 'landscape' as const, label: 'Landscape' },
                              ]).map((opt) => {
                                const active = orientation === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setOrientation(opt.value)}
                                    aria-pressed={active}
                                    className={`h-9 text-xs font-bold border transition-colors ${active ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted/60'}`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-1.5 text-[10px] text-muted-foreground">
                              {orientation === 'auto'
                                ? 'Match the image aspect ratio'
                                : orientation === 'portrait'
                                  ? 'Tall page · width < height'
                                  : 'Wide page · width > height'}
                            </p>
                          </div>
                        )}
                        {/* Margin — compact segmented control */}
                        <div className="py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Margin</span>
                          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Margin">
                            {([
                              { value: 'none' as const, label: 'None' },
                              { value: 'small' as const, label: 'Small' },
                              { value: 'big' as const, label: 'Big' },
                            ]).map((opt) => {
                              const active = margin === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setMargin(opt.value)}
                                  aria-pressed={active}
                                  className={`h-9 text-xs font-bold border transition-colors ${active ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted/60'}`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            {margin === 'none'
                              ? 'Image fills the whole page'
                              : margin === 'small'
                                ? '0.25 inch (18 pt) border'
                                : '0.5 inch (36 pt) border'}
                          </p>
                        </div>
                        {/* Error display (when not processing) */}
                        {error && !isProcessing && (
                          <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                      </div>
                    }
                    actionLabel={`Create PDF${imageItems.length > 0 ? ` (${imageItems.length} page${imageItems.length === 1 ? '' : 's'})` : ''}`}
                    onAction={handleCreatePdf}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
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

              {/* ── Mobile-only settings drawer controls (JPG to PDF tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (images added, no result yet). */}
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
          src="/images/pdf-tools/jpg-to-pdf.webp"
          alt="Free online JPG to PDF converter illustration showing photos stacking into a single PDF document"
          ariaLabel="jpg-to-pdf illustration"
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
                The Best Free JPG to PDF Converter
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three image types, drag-to-reorder, full page control. No signup, no watermark, no limits. 100% browser-based.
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
                Make a PDF From Images in 3 Steps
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
                Make PDFs From Images for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From photo albums to document scans to phone screenshots — build a clean PDF.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to JPG to PDF conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  JPG to PDF: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about turning JPG, PNG, and WebP images into a clean PDF — drag-reorder, page sizes, margins, and file size control.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a JPG to PDF Converter?</h3>
                <p>
                  A <strong>JPG to PDF converter</strong> is a tool that takes one or many image
                  files (JPG, PNG, or WebP) and bundles them into a single PDF document. Each
                  image becomes its own page. Instead of attaching 20 separate JPGs to an email
                  — which is awkward for the recipient and can hit attachment limits — you hand
                  the tool the images, click one button, and get back one PDF file that opens
                  cleanly on any phone, tablet, or computer.
                </p>
                <p>
                  Think of it as a stapler for images. You give it a pile of photos, scans, or
                  screenshots, tell it the page size and orientation, and it staples them
                  together in the order you picked. Nothing is uploaded. Nothing is sent to a
                  server. Every page is generated inside your browser with the open-source
                  pdf-lib library.
                </p>

                <h3>Why Use Our Free JPG to PDF Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Multi-image into one PDF.</strong> Drop 1, 5, or 50 images in one
                    go. Each image becomes one page, in the order shown. Drag any image card up
                    or down the list to reorder.
                  </li>
                  <li>
                    <strong>Three image formats.</strong> Upload JPG, PNG, and WebP files — and
                    mix all three in the same PDF. JPG and PNG are embedded directly. WebP is
                    converted to PNG inside your browser first, then embedded.
                  </li>
                  <li>
                    <strong>Three page sizes.</strong> Pick A4 (the standard in most countries),
                    Letter (the standard in the US and Canada), or Fit to image where each page
                    is exactly the size of its image. Pick orientation (auto, portrait, or
                    landscape) and margins (none, small, or big).
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    image is ever uploaded to a server. Every page is generated inside your
                    browser with pdf-lib — perfect for contracts, IDs, and other sensitive
                    documents.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many images as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How JPG to PDF Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf-lib</strong>
                  JavaScript library to write the PDF on your device. When you click Create PDF,
                  the tool does four things for every image:
                </p>
                <p>
                  First, it loads the image into memory and reads its dimensions. Second, it
                  embeds the image bytes into the PDF — for JPG and PNG this is direct, for
                  WebP the tool first converts to PNG inside the browser. Third, pdf-lib creates
                  a page of the selected size (A4, Letter, or Fit) and orientation (auto,
                  portrait, or landscape). Fourth, it letterboxes the image inside the margin
                  area while preserving its aspect ratio — so the image is centered, never
                  stretched. After every image is embedded, pdf-lib writes the final PDF file
                  to your device.
                </p>
                <p>
                  All of this happens inside your browser. The original images never leave your
                  device. That means your scanned IDs, signed contracts, or family photos stay
                  completely private — perfect for sensitive paperwork you do not want to send
                  through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the JPG to PDF Converter</h3>
                <p>Follow these four steps to bundle your images into a single PDF:</p>
                <ol>
                  <li>
                    <strong>Add your images.</strong> Click the drop zone and pick many files,
                    drag a folder of images onto the zone, or multi-select in the file picker.
                    Thumbnails, filenames, and the page order appear in the image list below.
                  </li>
                  <li>
                    <strong>Reorder and prune.</strong> The order in the list is the page order
                    in the PDF. Drag any image card up or down to reorder. Use the × button on any card to drop an image.
                  </li>
                  <li>
                    <strong>Pick a page size, orientation, and margins.</strong> Choose A4,
                    Letter, or Fit to image. Pick auto, portrait, or landscape orientation.
                    Pick none, small, or big margins so images are not flush to the page edge.
                  </li>
                  <li>
                    <strong>Click Create PDF.</strong> Watch the spinner (Generating PDF…) and
                    the download starts as soon as the file is ready. The filename is
                    <code>images.pdf</code> for multi-image, or the original filename with a
                    <code>.pdf</code> extension for a single image.
                  </li>
                </ol>

                <h3>Real-World Examples of JPG to PDF Conversion</h3>
                <p>Here are three real jobs where a JPG to PDF converter saves hours:</p>
                <ul>
                  <li>
                    <strong>Scanned receipts for an expense claim.</strong> An employee
                    photographs 12 receipts with their phone. They drop all 12 JPGs into the
                    tool, drag them into date order, pick Letter portrait with small margins,
                    and click Create PDF. The result is one 12-page PDF that attaches cleanly
                    to the expense claim.
                  </li>
                  <li>
                    <strong>Contract package for a client.</strong> A freelancer needs to send a
                    signed contract, an ID scan, and a W-9 form. Each is a separate photo. They
                    drop all three into the tool, choose A4 portrait with small margins, and
                    click Create PDF — one 3-page PDF instead of three separate image files.
                  </li>
                  <li>
                    <strong>Storybook pages for a self-published author.</strong> A children
                    book illustrator has 24 full-page illustrations as PNGs. They drop all 24 in,
                    pick Fit to image so each page matches its image, and click Create PDF. The
                    result is a 24-page PDF ready to upload to KDP or send to a printer.
                  </li>
                </ul>

                <h3>Who Uses a JPG to PDF Converter? Industries and Roles</h3>
                <p>Lots of people need to bundle images into a single document. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers &amp; HR.</strong> Employees scan receipts, signed
                    forms, or ID documents with their phone and combine them into one PDF for
                    expense claims, new-hire paperwork, or compliance audits. One file is easier
                    to file and forward than many.
                  </li>
                  <li>
                    <strong>Freelancers &amp; consultants.</strong> Independent contractors
                    send signed contracts, ID scans, and tax forms as a single PDF package to
                    clients. The client gets a clean, professional document instead of a pile of
                    attachments.
                  </li>
                  <li>
                    <strong>Students &amp; teachers.</strong> Students photograph homework
                    pages, combine them into a single PDF, and upload to a learning management
                    system. Teachers do the same with printed handouts or worksheet scans for
                    distribution.
                  </li>
                  <li>
                    <strong>Real estate &amp; legal.</strong> Agents bundle listing photos,
                    inspection reports, and disclosures into one PDF for a buyer. Lawyers
                    combine evidence photos, exhibits, and signed affidavits into a single case
                    file.
                  </li>
                  <li>
                    <strong>Self-published authors &amp; designers.</strong> Authors assemble
                    illustration pages into a book PDF for KDP or IngramSpark. Designers combine
                    mood-board images into a single client-ready PDF brief.
                  </li>
                </ul>

                <h3>JPG to PDF Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting images to PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDF is the standard for shared
                    documents because it looks the same on every phone, tablet, and computer.</dd>
                  </div>
                  <div>
                    <dt><strong>JPG</strong></dt>
                    <dd>A compressed image format best for photos. JPG throws away some color
                    and detail data to make file sizes small. JPG is the most common image
                    format from phones and cameras and embeds cleanly into a PDF.</dd>
                  </div>
                  <div>
                    <dt><strong>PNG</strong></dt>
                    <dd>A lossless image format best for text, line art, and screenshots. PNG
                    keeps every pixel exactly and supports transparency. PNG embeds cleanly
                    into a PDF and is best for scanned documents with sharp text.</dd>
                  </div>
                  <div>
                    <dt><strong>WebP</strong></dt>
                    <dd>A modern image format from Google that produces smaller files than JPG
                    at the same quality. Our tool converts WebP to PNG inside your browser
                    first, then embeds it into the PDF so it works with pdf-lib.</dd>
                  </div>
                  <div>
                    <dt><strong>Page Size</strong></dt>
                    <dd>The physical dimensions of the PDF page. A4 is 210×297 mm (used in most
                    countries), Letter is 8.5×11 in (used in the US and Canada), and Fit to
                    image means each page is exactly the size of its image — best for
                    full-bleed art and screenshots.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>An open-source JavaScript library that writes PDF files in the browser.
                    We use it to create each page, embed the image bytes, and trigger the
                    download — all without sending your images to any server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your PDFs will look clean and load fast:</p>
                <ul>
                  <li>
                    <strong>Match page size to your region.</strong> Use A4 if the recipient is
                    outside the US, Letter if they are in the US or Canada. If you do not know,
                    Fit to image is the safest choice — it produces a page that matches each
                    image exactly with no borders.
                  </li>
                  <li>
                    <strong>Use small margins for documents.</strong> Small margins look
                    professional on A4 and Letter pages, give the image breathing room, and
                    avoid printing edge-clipping issues. None is best for full-bleed art or
                    screenshots.
                  </li>
                  <li>
                    <strong>Reorder before you create.</strong> The list order is the page
                    order in the PDF. Drag any image card up or down
                    to get the pages in the right order before you click Create PDF.
                  </li>
                  <li>
                    <strong>Resize big images first.</strong> The PDF size is close to the sum
                    of your image sizes. If your images are large (5 MB each), the PDF will be
                    large too. Resize or compress your images first with our Image Resizer tool
                    if you need a smaller PDF.
                  </li>
                  <li>
                    <strong>Keep batches under 50 images.</strong> Very large batches take time
                    and memory to process. Run multiple PDFs of 20–40 pages each instead of one
                    giant 200-page document — easier to email and to open.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most JPG to PDF problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to reorder.</strong> The list order is the page order
                    in the PDF. If you drop images in the wrong sequence, the resulting PDF
                    reads out of order. Always check the thumbnails before clicking Create PDF.
                  </li>
                  <li>
                    <strong>Picking the wrong page size.</strong> If your recipient is in the US
                    and you send A4, the PDF will print on Letter paper with awkward scaling.
                    When in doubt, use Fit to image so each page matches its image with no
                    border issues.
                  </li>
                  <li>
                    <strong>Leaving huge images in the batch.</strong> A 5 MB JPG becomes a 5 MB
                    page in the PDF. Drop 20 of those and the PDF is 100 MB — too big to email.
                    Resize images first with our Image Resizer to keep the PDF small.
                  </li>
                  <li>
                    <strong>Mixing landscape and portrait photos in one PDF.</strong> If you
                    have a mix of portrait and landscape photos, pick auto orientation so each
                    page matches its image. Picking forced portrait or landscape will rotate or
                    letterbox some photos awkwardly.
                  </li>
                </ul>

                <h3>JPG to PDF vs Image to PDF</h3>
                <p>
                  A <strong>JPG to PDF</strong> converter and an <strong>Image to PDF</strong>
                  converter do almost the same job — both bundle images into a single PDF. The
                  difference is in the focus and the engine. JPG to PDF is tuned for JPG, PNG,
                  and WebP photos with drag-reorder and Fit, A4, or Letter pages, using the
                  pdf-lib engine for direct embedding.
                </p>
                <p>
                  An <strong>Image to PDF</strong> converter like our sister tool supports the
                  same three formats plus quality control on JPEG embedding, page-margin
                  presets, and a 2048 px cap to keep PDFs small on mobile. Both tools are
                  browser-based and free. Use JPG to PDF when you want simple drag-reorder of
                  mixed image formats; use Image to PDF when you want finer quality control
                  and a hard size cap for mobile-friendly PDFs.
                </p>

                <h3>Ready to Convert Your JPGs to PDF?</h3>
                <p>
                  You now know what a JPG to PDF converter is, how pdf-lib embeds images
                  inside your browser, who uses it, and what mistakes to avoid. The next step is
                  to try it yourself. Open the tool above, drop your images onto the upload
                  zone, reorder them in the list, pick a page size, orientation, and margins,
                  and click Create PDF. In a few seconds you will have a single PDF file with
                  every image as its own page. It is free, private, and runs fully inside
                  your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the JPG to PDF converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/jpg-to-pdf/" />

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
              Ready to Make Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Combine JPG, PNG, and WebP images into one PDF. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileType className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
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
