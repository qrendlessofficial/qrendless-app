'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  FileImage,
  Upload,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileType,
  Images,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  X,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Plus,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Layers, label: 'JPG + PNG + WebP', detail: 'Three input formats' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Reorder Pages', detail: 'Drag to rearrange' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Combine Many Images', desc: 'Add as many images as you want. Each image becomes one page in your PDF. Reorder them, remove some, then build the file. One PDF with all your pictures.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your images never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies saved anywhere.', color: 'from-emerald-600 to-emerald-500' },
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
  { q: 'Can I reorder the images before making the PDF?', a: 'Yes. Drag any image card up or down the list to reorder. You can also click the up or down arrow buttons. The order of the list is the order of the pages in the PDF.' },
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

// ─── Component ───────────────────────────────────────────────────────────────
export default function JpgToPdfClient() {
  const [imageItems, setImageItems] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [margin, setMargin] = useState<'none' | 'small' | 'big'>('none');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [dragItemIndex, setDragItemIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const itemUrlsRef = useRef<string[]>([]);

  // track URLs for cleanup
  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => { itemUrlsRef.current = imageItems.map((it) => it.url); }, [imageItems]);
  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
      itemUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Add files: validate, decode dims, append to list ───
  const addFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    const accepted: ImageItem[] = [];
    for (const file of list) {
      const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!isImage) continue;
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
    if (accepted.length === 0) {
      setError('Please pick image files (JPG, PNG, or WebP).');
      return;
    }
    setImageItems((prev) => [...prev, ...accepted]);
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
  const handleRemove = useCallback((id: string) => {
    setImageItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((it) => it.id !== id);
    });
  }, []);

  // ─── Move image up/down (for mobile / accessibility) ───
  const moveItem = useCallback((index: number, dir: -1 | 1) => {
    setImageItems((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  // ─── Drag-drop reorder on the list itself ───
  const handleItemDragStart = useCallback((index: number) => setDragItemIndex(index), []);
  const handleItemDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (dragItemIndex === null || dragItemIndex === index) return;
    setDragOverIndex(index);
  }, [dragItemIndex]);
  const handleItemDrop = useCallback((index: number) => {
    if (dragItemIndex === null || dragItemIndex === index) {
      setDragItemIndex(null);
      setDragOverIndex(null);
      return;
    }
    setImageItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragItemIndex, 1);
      next.splice(index, 0, moved);
      return next;
    });
    setDragItemIndex(null);
    setDragOverIndex(null);
  }, [dragItemIndex]);
  const handleItemDragEnd = useCallback(() => {
    setDragItemIndex(null);
    setDragOverIndex(null);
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
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const total = imageItems.length;
      const marginPt = MARGIN_PTS[margin];
      for (let i = 0; i < total; i++) {
        const item = imageItems[i];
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
          pageW = img.width + marginPt * 2;
          pageH = img.height + marginPt * 2;
        } else {
          const base = PAGE_SIZES[pageSize];
          // orientation logic
          let usePortrait: boolean;
          if (orientation === 'portrait') {
            usePortrait = true;
          } else if (orientation === 'landscape') {
            usePortrait = false;
          } else {
            // auto: match the image aspect (wider image → landscape page)
            usePortrait = img.width <= img.height;
          }
          pageW = usePortrait ? base.w : base.h;
          pageH = usePortrait ? base.h : base.w;
        }
        // scale image to fit within (pageW - margin*2, pageH - margin*2) keeping aspect
        const availW = Math.max(1, pageW - marginPt * 2);
        const availH = Math.max(1, pageH - marginPt * 2);
        const scale = Math.min(availW / img.width, availH / img.height, 1); // never upscale past native
        // For fit mode we DO want to use native size; cap at 1 anyway (no upscale).
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;
        const page = pdfDoc.addPage([pageW, pageH]);
        // pdf-lib y origin is bottom-left; drawImage uses bottom-left by default
        page.drawImage(img as unknown as Parameters<typeof page.drawImage>[0], {
          x,
          y,
          width: drawW,
          height: drawH,
        });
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while creating the PDF. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [imageItems, pageSize, orientation, margin]);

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
  }, []);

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
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> JPG · PNG · WebP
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
                Free JPG to PDF Converter
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Combine JPG, PNG, and WebP images into one PDF. Reorder pages, pick page size, set margins. 100% browser-based — your photos never leave your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <FileType className="h-4 w-4" /> Create PDF Now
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
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Image Types</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">A4·L·Fit</span>
                  <span className="text-[10px] text-white/60">Page Sizes</span>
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">JPG to PDF Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Combine Your Images Into a PDF
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your images, reorder them, pick options, download the PDF. 100% in your browser.
              </p>
            </div>

            <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
              {/* ── UPLOAD AREA (always visible — you can add more after) ── */}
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
                aria-label="Upload images: click, drag and drop, or paste from clipboard"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  multiple
                  onChange={handleFileInput}
                  className="hidden"
                />
                <div className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2">
                  <Upload className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                  {dragOver ? 'Drop your images here' : 'Click, drop, or paste images'}
                </h3>
                <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                  Supports JPG, PNG, and WebP. Add many at once. You can also paste with Ctrl+V (Cmd+V on Mac). Your files never leave your device.
                </p>
              </div>

              {error && (
                <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              {/* ── IMAGE LIST (with reorder + remove) ── */}
              {imageItems.length > 0 && (
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                      <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">
                        {imageItems.length} Image{imageItems.length === 1 ? '' : 's'} · Drag to Reorder
                      </span>
                      <span className="text-[10px] sm:text-xs text-muted-foreground">
                        Total: {formatBytes(imageItems.reduce((s, it) => s + it.file.size, 0))}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {imageItems.map((item, i) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => handleItemDragStart(i)}
                          onDragOver={(e) => handleItemDragOver(e, i)}
                          onDrop={() => handleItemDrop(i)}
                          onDragEnd={handleItemDragEnd}
                          className={`flex items-center gap-2 sm:gap-3 p-2 rounded-lg border bg-card transition-colors ${dragItemIndex === i ? 'opacity-50 border-primary' : 'border-border/40'} ${dragOverIndex === i && dragItemIndex !== null && dragItemIndex !== i ? 'border-primary bg-primary/5' : ''}`}
                        >
                          <div className="inline-flex flex-col items-center gap-0.5 text-muted-foreground">
                            <GripVertical className="h-4 w-4 cursor-grab" />
                            <span className="text-[10px] font-bold text-foreground tabular-nums">{i + 1}</span>
                          </div>
                          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-md overflow-hidden bg-muted/40 border border-border/40 shrink-0 flex items-center justify-center">
                            <img src={item.url} alt={item.file.name} className="max-w-full max-h-full object-contain" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-foreground truncate">{item.file.name}</div>
                            <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5">
                              {formatBytes(item.file.size)} · {item.width} × {item.height}px
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveItem(i, -1)}
                              disabled={i === 0}
                              aria-label="Move up"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveItem(i, 1)}
                              disabled={i === imageItems.length - 1}
                              aria-label="Move down"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronDown className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemove(item.id)}
                              aria-label="Remove"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add More Images
                      </button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* ── OPTIONS: page size, orientation, margin ── */}
              <Card className="border-border/40">
                <CardContent className="p-3 sm:p-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                      <Label className="text-[10px] sm:text-xs font-semibold">Page size</Label>
                      <div className="mt-1 flex gap-1.5">
                        {(['a4', 'letter', 'fit'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setPageSize(opt)}
                            className={`flex-1 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline capitalize ${pageSize === opt ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            {opt === 'fit' ? 'Fit' : opt === 'a4' ? 'A4' : 'Letter'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-[10px] sm:text-xs font-semibold">Orientation</Label>
                      <div className="mt-1 flex gap-1.5">
                        {(['auto', 'portrait', 'landscape'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setOrientation(opt)}
                            disabled={pageSize === 'fit'}
                            className={`flex-1 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline capitalize disabled:opacity-40 disabled:cursor-not-allowed ${orientation === opt ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-[10px] sm:text-xs font-semibold">Margin</Label>
                      <div className="mt-1 flex gap-1.5">
                        {(['none', 'small', 'big'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setMargin(opt)}
                            className={`flex-1 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all no-underline capitalize ${margin === opt ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                    <button
                      onClick={handleCreatePdf}
                      disabled={isProcessing || imageItems.length === 0}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                    >
                      {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                      {isProcessing ? 'Creating...' : `Create PDF${imageItems.length > 0 ? ` (${imageItems.length} Page${imageItems.length === 1 ? '' : 's'})` : ''}`}
                    </button>
                    {imageItems.length > 0 && (
                      <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Clear All
                      </button>
                    )}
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
                </CardContent>
              </Card>

              {/* ── RESULT: download ── */}
              {pdfBlobUrl && (
                <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {imageItems.length} page{imageItems.length === 1 ? '' : 's'} · {formatBytes(pdfSize)}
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages to images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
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
              <a href="/image-resizer/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Resizer</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Resize before combining</p>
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
      </div>
    </ContentPageShell>
  );
}
