'use client';
/**
 * Image to PDF — client page.
 * ─────────────────────────────────────────────────────────────────────────────
 * Landing: pick images, reorder pages, pick page size / orientation / margin /
 * quality. Primary action builds the pages with pdf-lib and hands the document
 * to the SHARED PdfEditEngine (same to same with Edit PDF): every image opens
 * as a REAL PowerPoint-style editor object — click to select, drag to move,
 * corner-drag to resize big/small, rotate handle to tilt — plus the full
 * ribbon (text, highlight, pen, whiteout, undo…). Save PDF writes the images
 * into the pages with the engine's pdf-lib pipeline and offers the download.
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import { Reorder } from 'framer-motion';
import { toast } from 'sonner';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import PdfEditEngine, {
  type PdfEditEngineBranding,
  type PdfEditSeedImage,
} from '@/components/shared/pdf-edit-engine';
import {
  Download, Zap, Shield, Star, Globe, FileImage,
  X, Images, Plus, Loader2, MousePointerClick,
} from '@/components/shared/sprite-icons';

// ─── Types ──────────────────────────────────────────────────────────────────
interface ImageItem {
  id: string;
  file: File;
  url: string; // object URL for thumbnail + preview
  dims: { width: number; height: number };
}

type PageSize = 'fit' | 'a4' | 'letter';
type Orientation = 'portrait' | 'landscape';
type Margin = 'none' | 'small' | 'medium' | 'large';

// ─── Constants ───────────────────────────────────────────────────────────────
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB per image
const MAX_SIDE = 2048; // cap embedded image resolution

// Margin presets in POINTS (applied on A4/Letter pages, which use pt units).
// Fit pages ignore margins entirely (page == image).
const MARGIN_PT: Record<Margin, number> = {
  none: 0,
  small: 10,
  medium: 24,
  large: 48,
};

// Standard page sizes in points (1pt = 1/72 inch)
const A4_PORTRAIT = { w: 595, h: 842 };
const LETTER_PORTRAIT = { w: 612, h: 792 };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageToPdfClient() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>('fit');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [margin, setMargin] = useState<Margin>('small');
  const [quality, setQuality] = useState<number>(85);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Same-to-same editor hand-off: when set, the built document opens in the
  // shared PdfEditEngine (identical experience to /pdf-edit) with each image
  // seeded as a PowerPoint-style editable object on its page.
  const [engineFile, setEngineFile] = useState<File | null>(null);
  const [seedImages, setSeedImages] = useState<PdfEditSeedImage[] | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input for "Add more" button (post-upload, the shell's
  // dropzone input is unmounted so we keep our own).
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  // Ref mirror of the image list so unmount cleanup can revoke every object
  // URL (they are normally revoked in removeImage / handleReset).
  const imagesRef = useRef<ImageItem[]>([]);
  useEffect(() => { imagesRef.current = images; }, [images]);
  // Revoke all image object URLs on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((i) => URL.revokeObjectURL(i.url));
    };
  }, []);

  // ─── Image loading ─────────────────────────────────────────────────────────
  // Resolves when the image is appended — callers await it SEQUENTIALLY so the
  // page order always matches the picker/drop order (parallel img.onload races
  // previously appended thumbnails in completion order, which shuffled pages).
  const loadFile = useCallback((file: File): Promise<void> => {
    if (!file.type.startsWith('image/')) {
      const msg = `${file.name} was skipped — it is not an image file.`;
      setError(msg);
      // Toast so the message is visible even when NO image loaded yet (the
      // inline error box only renders inside the workspace view).
      toast.error(msg);
      return Promise.resolve();
    }
    if (file.size > MAX_FILE_SIZE) {
      const msg = `${file.name} was skipped — it is larger than 50 MB.`;
      setError(msg);
      toast.error(msg);
      return Promise.resolve();
    }
    setImageHandoff(file);
    const url = URL.createObjectURL(file);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        setImages((prev) => [
          ...prev,
          { id, file, url, dims: { width: img.naturalWidth, height: img.naturalHeight } },
        ]);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        const msg = `${file.name} could not be read — corrupt or unsupported file.`;
        setError(msg);
        toast.error(msg);
        resolve();
      };
      img.src = url;
    });
  }, []);
  // Dashboard carry-over: adopt an image the user brought from another image
  // tool (arrived via the sidebar rail — imgDash flag set) into the PDF list.
  useAdoptImageHandoff(loadFile);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const files = e.target.files;
      if (!files) return;
      // Sequential await — the thumbnail/page order follows the picker order.
      void (async () => {
        for (const f of Array.from(files)) await loadFile(f);
      })();
      // Reset value so picking the same file again still fires onChange.
      if (e.target) e.target.value = '';
    },
    [loadFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setError(null);
      const files = e.dataTransfer?.files;
      if (!files) return;
      void (async () => {
        for (const f of Array.from(files)) await loadFile(f);
      })();
    },
    [loadFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);

  const removeImage = useCallback((id: string) => {
    setImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.url);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const handleReset = useCallback(() => {
    setImages((prev) => {
      prev.forEach((i) => URL.revokeObjectURL(i.url));
      return [];
    });
    setPageSize('fit');
    setOrientation('portrait');
    setMargin('small');
    setQuality(85);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (addMoreInputRef.current) addMoreInputRef.current.value = '';
  }, []);

  // ─── Image processing (cap to 2048px, white-bg, JPEG at chosen quality) ─────
  const processDataUrl = (item: ImageItem): Promise<{ dataUrl: string; w: number; h: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        const maxSide = Math.max(w, h);
        if (maxSide > MAX_SIDE) {
          const scale = MAX_SIDE / maxSide;
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas 2D context unavailable')); return; }
        // White background so transparent PNGs don't render as black in the PDF.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', quality / 100);
          resolve({ dataUrl, w, h });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = item.url;
    });
  };

  // ─── PDF build + editor hand-off ──────────────────────────────────────────
  // Builds white pages with pdf-lib (Fit = image-sized page, A4/Letter =
  // fixed page with margins) and seeds every image as a PowerPoint-style
  // EDITABLE object on its page — the exact same object system Edit PDF
  // uses, so the full editor opens with the images already placed and the
  // user can drag / resize / rotate them before saving.
  const handleCreate = useCallback(async () => {
    if (images.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setError(null);
    try {
      const { PDFDocument, rgb } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const seeds: PdfEditSeedImage[] = [];
      const m = MARGIN_PT[margin];

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        const { dataUrl, w: imgW, h: imgH } = await processDataUrl(item);

        // Determine page dimensions for this image (PDF points)
        let pageW: number;
        let pageH: number;
        if (pageSize === 'fit') {
          // px → pt at 96 dpi — the same physical page the old jsPDF 'px'
          // unit produced (1 px = 0.75 pt), so Fit pages keep their size.
          pageW = Math.max(1, imgW * 0.75);
          pageH = Math.max(1, imgH * 0.75);
        } else if (pageSize === 'a4') {
          pageW = orientation === 'landscape' ? A4_PORTRAIT.h : A4_PORTRAIT.w;
          pageH = orientation === 'landscape' ? A4_PORTRAIT.w : A4_PORTRAIT.h;
        } else {
          // letter
          pageW = orientation === 'landscape' ? LETTER_PORTRAIT.h : LETTER_PORTRAIT.w;
          pageH = orientation === 'landscape' ? LETTER_PORTRAIT.w : LETTER_PORTRAIT.h;
        }

        const page = doc.addPage([pageW, pageH]);
        // White background (covers full page; transparency safe)
        page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: rgb(1, 1, 1) });

        // Compute letterbox/contain placement
        let x: number; let y: number; let w: number; let h: number;
        if (pageSize === 'fit') {
          x = 0; y = 0; w = pageW; h = pageH;
        } else {
          const availW = Math.max(1, pageW - 2 * m);
          const availH = Math.max(1, pageH - 2 * m);
          const imgAspect = imgW / imgH;
          const availAspect = availW / availH;
          if (imgAspect > availAspect) {
            // Image is wider than available area → fit to width
            w = availW;
            h = w / imgAspect;
          } else {
            h = availH;
            w = h * imgAspect;
          }
          x = m + (availW - w) / 2;
          y = m + (availH - h) / 2;
        }

        // Seed geometry as page fractions — the editor's own unit.
        seeds.push({
          page: i + 1,
          src: dataUrl,
          x: x / pageW,
          y: y / pageH,
          w: w / pageW,
          h: h / pageH,
        });
      }

      const pdfBytes = await doc.save();
      const baseName =
        images.length > 1
          ? 'images'
          : images[0].file.name.replace(/\.[^.]+$/, '') || 'image';
      const f = new File([pdfBytes as unknown as BlobPart], `${baseName}.pdf`, { type: 'application/pdf' });
      setSeedImages(seeds);
      setEngineFile(f);
    } catch (err) {
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real build failure cause
      console.error('PDF build failed:', err);
      setError('Failed to build the PDF. Try fewer or smaller images.');
    } finally {
      setIsProcessing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- processDataUrl reads the quality state captured below
  }, [images, pageSize, orientation, margin, quality, isProcessing]);

  // Same-to-same editor branding (Image to PDF) — the built document opens
  // in the exact same editing experience as Edit PDF, with every image
  // already placed on its page as a movable / resizable / rotatable object.
  const engineBranding: PdfEditEngineBranding = {
    toolTitle: 'Image to PDF',
    heroIcon: <FileImage className="h-5 w-5 sm:h-6 sm:w-6" />,
    heroTagline: 'Your images are now PDF pages — drag, resize, and rotate them like in PowerPoint, add text, highlights, or more images, then save. 100% browser-based.',
    dropzoneAriaLabel: 'Upload a PDF: click, drag and drop, or paste from clipboard',
    dropzoneButtonLabel: 'Select PDF files',
    actionLabel: 'Save PDF',
    navRailHref: '/image-to-pdf/',
    resultFileSuffix: 'converted',
    resultReadyTitle: 'Your PDF is ready!',
    resetLabel: 'Convert more images',
    imageAccept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg',
  };

  if (engineFile) {
    return (
      <PdfEditEngine
        branding={engineBranding}
        initialFile={engineFile}
        initialImages={seedImages}
        onExited={() => { setEngineFile(null); setSeedImages(null); }}
      />
    );
  }

  // ─── Shell info props ──────────────────────────────────────────────────────
  const totalSize = images.reduce((sum, i) => sum + i.file.size, 0);
  const firstDims = images.length === 1 ? images[0].dims : null;
  const fileName =
    images.length === 0
      ? undefined
      : images.length > 1
        ? `${images.length} images`
        : images[0].file.name;

  const hasImage = images.length > 0;

  return (
    <ImageToolShell
      icon={FileImage}
      title="Image to PDF"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      multiple={true}
      dropzoneLabel="Click or drop images (multi-select supported)"
      originalDims={firstDims}
      originalSize={images.length === 0 ? undefined : totalSize}
      fileName={fileName}
      quickDownload={{
        label: isProcessing
          ? 'Building PDF…'
          : `Create PDF${images.length > 1 ? ` (${images.length} pages)` : ''}`,
        onDownload: handleCreate,
        disabled: !hasImage || isProcessing,
      }}
      seoTitle="Image to PDF"
      seoDescription="Convert any image to PDF. Multi-image (each image = one page), A4/Letter/Fit page size, margins, JPEG quality, plus the same PowerPoint-style image editor as Edit PDF — drag, resize, rotate before saving. 100% browser-based, free, no signup."
      leftPane={
        hasImage ? (
          <div className="relative">
            <img
              src={images[0].url}
              alt={images.length > 1 ? `Preview of first of ${images.length} images` : 'PDF preview'}
              className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
            />
            {images.length > 1 && (
              <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-1 text-xs font-bold text-white border border-white/20 shadow-lg">
                <Images className="h-3 w-3" /> {images.length} images
              </span>
            )}
          </div>
        ) : (
          <Zap className="h-8 w-8 animate-spin text-white/80" />
        )
      }
      rightPane={
        <>
          {/* Hidden input so "Add more" works post-upload */}
          <input
            ref={addMoreInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileInput}
            className="hidden"
            aria-hidden="true"
          />

          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/30 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Image thumbnail grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Images ({images.length})
              </label>
              <button
                type="button"
                onClick={() => addMoreInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:opacity-80 transition-opacity"
              >
                <Plus className="h-3 w-3" /> Add more
              </button>
            </div>
            <Reorder.Group
              axis="y"
              values={images}
              onReorder={setImages}
              as="div"
              className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1"
            >
              {images.map((img, i) => (
                <Reorder.Item
                  key={img.id}
                  value={img}
                  as="div"
                  className="relative group aspect-square rounded-md overflow-hidden border border-border/60 bg-muted/30 cursor-grab active:cursor-grabbing"
                >
                  <img
                    src={img.url}
                    alt={`Page ${i + 1}: ${img.file.name}`}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                  />
                  <span className="absolute top-0.5 left-0.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded bg-black/70 text-[9px] font-bold text-white">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    aria-label={`Remove image ${i + 1}`}
                    className="absolute top-0.5 right-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-black/70 hover:bg-destructive text-white transition-colors"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </div>

          {/* Page Size */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Page Size
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { k: 'fit', l: 'Fit' },
                { k: 'a4', l: 'A4' },
                { k: 'letter', l: 'Letter' },
              ] as const).map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => setPageSize(s.k)}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${
                    pageSize === s.k
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
          </div>

          {/* Orientation */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Orientation
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { k: 'portrait', l: 'Portrait' },
                { k: 'landscape', l: 'Landscape' },
              ] as const).map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => setOrientation(s.k)}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${
                    orientation === s.k
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
            {pageSize === 'fit' && (
              <p className="mt-1 text-[10px] text-muted-foreground">
                Auto-detected from each image.
              </p>
            )}
          </div>

          {/* Margin */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Margin{pageSize === 'fit' ? ' (ignored for Fit)' : ''}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {([
                { k: 'none', l: 'None' },
                { k: 'small', l: 'Small' },
                { k: 'medium', l: 'Medium' },
                { k: 'large', l: 'Large' },
              ] as const).map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => setMargin(s.k)}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${
                    margin === s.k
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
            {pageSize !== 'fit' && (
              <p className="mt-1 text-[10px] text-muted-foreground">
                None 0pt · Small 10pt · Medium 24pt · Large 48pt.
              </p>
            )}
          </div>

          {/* JPEG Quality */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                JPEG Quality
              </label>
              <span className="text-[10px] font-bold tabular-nums text-foreground">{quality}%</span>
            </div>
            <Slider
              min={30}
              max={100}
              step={1}
              value={[quality]}
              onValueChange={(v) => setQuality(v[0])}
              className="w-full"
              aria-label="JPEG quality"
            />
            <p className="mt-1 text-[10px] text-muted-foreground">
              Lower = smaller PDF, higher = sharper image.
            </p>
          </div>

          {/* Download */}
          <div className="border-t border-border/40 pt-4">
            <Button
              onClick={handleCreate}
              disabled={!hasImage || isProcessing}
              className="w-full h-11 font-semibold"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              {isProcessing
                ? 'Building PDF…'
                : `Create PDF${images.length > 1 ? ` (${images.length} pages)` : ''}`}
            </Button>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">
              Opens the same editor as Edit PDF — drag, resize, and rotate images like in PowerPoint, then Save PDF.
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground text-center">
              Total size: {formatBytes(totalSize)}
            </p>
          </div>
        </>
      }
      features={[
        {
          icon: FileImage,
          title: 'Multi-Image to PDF',
          desc: 'Drop one or many images — each becomes its own page in the PDF, in the order shown. Drag thumbnails to reorder, remove (×) any you do not want, or use "Add more" to append.'
        },
        {
          icon: MousePointerClick,
          title: 'Edit Like PowerPoint',
          desc: 'Create PDF opens the same editor as Edit PDF: click an image to select it, drag to move it, corner-drag to make it bigger or smaller, and rotate it — the exact same PowerPoint-style image controls.'
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Your images never leave your device. All PDF generation runs in your browser with pdf-lib and pdf.js — no upload, no signup, no watermark.',
        },
        {
          icon: Star,
          title: 'Page Size, Margin, Quality',
          desc: 'Pick Fit (image-sized page), A4, or Letter. Choose portrait or landscape. Add margins (None / Small / Medium / Large). Tune JPEG quality (30–100%) for file size vs. sharpness.',
        },
        {
          icon: Globe,
          title: 'Works Anywhere',
          desc: 'Any device, any browser. Desktop, tablet, mobile. No install needed. Each image is auto-capped to 2048px max side to keep PDFs small and prevent mobile crashes.',
        },
      ]}
      faqs={[
        {
          q: 'Is the Image to PDF converter free?',
          a: 'Yes. 100% free, no signup, no watermark, no daily limit. Convert as many images as you want — including the built-in PowerPoint-style editor, free too.',
        },
        {
          q: 'Can I convert multiple images into one PDF?',
          a: 'Yes. Drop or select multiple images and each one becomes a page in the output PDF, in the order shown. Drag any thumbnail up or down the grid to reorder pages, use the × button to remove an image, and "Add more" to append additional images after the initial selection. Then click Create PDF and the full editor opens with every image already placed on its page.'
        },
        {
          q: 'What do the page size options mean?',
          a: 'Fit creates a PDF page that exactly matches each image dimensions (one page size per image). A4 (210×297mm) and Letter (8.5×11in) create standard document sizes — pick portrait or landscape. For Fit, orientation is auto-detected from each image.',
        },
        {
          q: 'What does the margin setting do?',
          a: 'For A4 and Letter, the margin insets the image from each edge of the page. None = 0pt, Small = 10pt, Medium = 24pt, Large = 48pt. The image is centered on the page and its aspect ratio is preserved (letterboxed, never stretched). Margins are ignored for Fit, since the page equals the image.',
        },
        {
          q: 'Can I adjust the images after converting?',
          a: 'Yes. Create PDF opens the exact same editor as the Edit PDF tool: every image is a real object you can click to select, drag to move, resize from its corners (bigger or smaller), and rotate. You can also add text, highlights, drawings, or extra images on any page, with full undo — then click Save PDF to write everything into the final file.',
        },
        {
          q: 'What does JPEG quality control?',
          a: 'The slider (30–100%) controls the quality of the JPEG image embedded into the PDF. Lower quality = smaller PDF file size, higher = sharper image. Default 85% is a good balance. Each image is also capped to 2048px on its longest side to keep PDFs small and prevent crashes on mobile devices.',
        },
      ]}
      guideContent={<>
        <h3>What Is an Image to PDF Converter?</h3>
        <p>
          An <strong>image to PDF converter</strong> is a tool that takes one or many image files
          and bundles them into a single PDF document. Each image becomes its own page. Instead of
          attaching 20 separate JPGs to an email — which is awkward for the recipient and can hit
          attachment limits — you hand the tool the images, click one button, and get back one PDF
          file that opens cleanly on any phone, tablet, or computer.
        </p>
        <p>
          Think of it as a stapler for images. You give it a pile of photos, scans, or screenshots,
          tell it the page size and orientation, and it staples them together in the order you
          picked. Nothing is uploaded. Nothing is sent to a server. Every page is generated inside
          your browser with the open-source pdf-lib and pdf.js libraries.
        </p>

        <h3>Why Use Our Free Image to PDF Converter?</h3>
        <p>Here are five reasons people pick our tool:</p>
        <ul>
          <li>
            <strong>Multi-image into one PDF.</strong> Drop 1, 5, or 50 images in one go. Each
            image becomes one page, in the order shown. Remove (×) any thumbnail to drop it, or
            use the &quot;Add more&quot; button to append images after the initial selection.
          </li>
          <li>
            <strong>Three page sizes.</strong> Pick Fit (each page is exactly the image size),
            A4 (210×297 mm, standard outside the US), or Letter (8.5×11 in, standard in the US).
            Choose portrait or landscape for A4 and Letter.
          </li>
          <li>
            <strong>Margin and quality control.</strong> Add margins (None, Small, Medium, or
            Large) so images are not flush to the page edge. Tune JPEG quality from 30% to 100%
            to balance PDF file size against image sharpness.
          </li>
          <li>
            <strong>100% browser-based.</strong> No software to install. No sign-up. No image is
            ever uploaded to a server. Every page is generated inside your browser with pdf-lib —
            perfect for contracts, IDs, and other sensitive documents.
          </li>
          <li>
            <strong>Free and unlimited.</strong> Convert as many images as you want. No watermarks.
            No daily limits. No hidden fees. The tool is free forever for everyone.
          </li>
        </ul>

        <h3>How Image to PDF Conversion Works: A Simple Explanation</h3>
        <p>
          Behind the screen, the tool uses three built-in browser features: the <strong>HTML5
          Canvas API</strong> and the open-source <strong>pdf-lib</strong> and <strong>pdf.js</strong>
          JavaScript libraries. When you click Create PDF, the tool does four things for every image:
        </p>
        <p>
          First, it loads the image into memory and reads its dimensions. Second, it scales the
          image down to 2048 px on its longest side (capped) to keep the PDF small and prevent
          mobile crashes. Third, it draws the image onto a canvas with a white background — so
          transparent PNGs render on white instead of going black inside the PDF — and exports
          the canvas as a JPEG at your chosen quality. Fourth, pdf-lib creates a page of the
          selected size (Fit, A4, or Letter), letterboxes the image inside the margin area while
          preserving its aspect ratio, and opens the document in the same editor as Edit PDF with
          every image placed on its page as a movable, resizable, rotatable object.
        </p>
        <p>
          All of this happens inside your browser. The original images never leave your device.
          That means your scanned IDs, signed contracts, or family photos stay completely
          private — perfect for sensitive paperwork you do not want to send through a cloud
          converter.
        </p>

        <h3>Step-by-Step: Using the Image to PDF Converter</h3>
        <p>Follow these five steps to bundle your images into a single PDF:</p>
        <ol>
          <li>
            <strong>Add your images.</strong> Click the drop zone and pick many files, drag a
            folder of images onto the zone, or multi-select in the file picker. Thumbnails,
            filenames, and the page order appear in the thumbnail grid below.
          </li>
          <li>
            <strong>Reorder and prune.</strong> The order in the grid is the page order in the
            PDF. Use the × button on any thumbnail to drop an image. Use the &quot;Add more&quot;
            button to append more images after the initial selection.
          </li>
          <li>
            <strong>Pick a page size.</strong> Choose Fit (each page is exactly the image size —
            best for screenshots and scanned documents), A4 (210×297 mm), or Letter (8.5×11 in).
            For A4 and Letter, also pick portrait or landscape.
          </li>
          <li>
            <strong>Set margin and quality.</strong> Pick None, Small, Medium, or Large margins
            so images are not flush to the edge. Drag the JPEG quality slider — 85% is a great
            default; lower it to 70% for smaller files or raise it to 100% for archival scans.
          </li>
          <li>
            <strong>Click Create PDF.</strong> Watch the spinner (Building PDF…) — the full
            editor then opens with every image already placed on its page, exactly like Edit PDF:
            drag an image to move it, corner-drag to resize it bigger or smaller, use the rotate
            handle to tilt it, and add text, highlights, drawings, or extra images anywhere. Click
            Save PDF when everything looks right and download the finished file. The filename is
            <code>images.pdf</code> for multi-image, or the original filename with a
            <code>.pdf</code> extension for a single image.
          </li>
        </ol>

        <h3>Real-World Examples of Image to PDF</h3>
        <p>Here are three real jobs where an image-to-PDF converter saves hours:</p>
        <ul>
          <li>
            <strong>Scanned receipts for an expense claim.</strong> An employee photographs 12
            receipts with their phone. They drop all 12 JPGs into the tool, pick Letter portrait
            with small margins, and click Create PDF. The result is one 12-page PDF that attaches
            cleanly to the expense claim.
          </li>
          <li>
            <strong>Contract package for a client.</strong> A freelancer needs to send a signed
            contract, an ID scan, and a W-9 form. Each is a separate photo. They drop all three
            into the tool, choose A4 portrait with medium margins, and click Create PDF — one
            3-page PDF instead of three separate image files.
          </li>
          <li>
            <strong>Storybook pages for a self-published author.</strong> A children&apos;s book
            illustrator has 24 full-page illustrations as PNGs. They drop all 24 in, pick Fit
            page size so each page matches its image, set quality to 95%, and click Create PDF.
            The result is a 24-page PDF ready to upload to KDP or send to a printer.
          </li>
        </ul>

        <h3>Who Uses an Image to PDF Converter? Industries and Roles</h3>
        <p>Lots of people need to bundle images into a single document. Here are five common groups:</p>
        <ul>
          <li>
            <strong>Office workers &amp; HR.</strong> Employees scan receipts, signed forms, or ID
            documents with their phone and combine them into one PDF for expense claims, new-hire
            paperwork, or compliance audits. One file is easier to file and forward than many.
          </li>
          <li>
            <strong>Freelancers &amp; consultants.</strong> Independent contractors send signed
            contracts, ID scans, and tax forms as a single PDF package to clients. The client
            gets a clean, professional document instead of a pile of attachments.
          </li>
          <li>
            <strong>Students &amp; teachers.</strong> Students photograph homework pages, combine
            them into a single PDF, and upload to a learning management system. Teachers do the
            same with printed handouts or worksheet scans for distribution.
          </li>
          <li>
            <strong>Real estate &amp; legal.</strong> Agents bundle listing photos, inspection
            reports, and disclosures into one PDF for a buyer. Lawyers combine evidence photos,
            exhibits, and signed affidavits into a single case file.
          </li>
          <li>
            <strong>Self-published authors &amp; designers.</strong> Authors assemble illustration
            pages into a book PDF for KDP or IngramSpark. Designers combine mood-board images into
            a single client-ready PDF brief.
          </li>
        </ul>

        <h3>Image to PDF Glossary: Key Terms Explained</h3>
        <p>These six words show up a lot when people talk about converting images to PDF. Here is what each one means:</p>
        <dl>
          <div>
            <dt><strong>PDF</strong></dt>
            <dd>Portable Document Format. A file format from Adobe that preserves layout, fonts,
            and images across any device. PDF is the standard for shared documents because it
            looks the same on every phone, tablet, and computer.</dd>
          </div>
          <div>
            <dt><strong>A4</strong></dt>
            <dd>The standard paper size outside the US — 210×297 mm or 595×842 pt. Used in
            Europe, Asia, Africa, and most of the world. Our tool computes A4 pages in points
            (1 pt = 1/72 inch) for accurate pdf-lib output.</dd>
          </div>
          <div>
            <dt><strong>Letter</strong></dt>
            <dd>The standard paper size in the US and Canada — 8.5×11 in or 612×792 pt. Our tool
            computes Letter pages in points so the output prints perfectly on a US Letter sheet.</dd>
          </div>
          <div>
            <dt><strong>Fit Page Size</strong></dt>
            <dd>A page size that matches each image exactly — one page size per image. Best for
            screenshots, scans, or full-bleed art where you do not want any white border. For Fit,
            orientation is auto-detected from each image&apos;s aspect ratio.</dd>
          </div>
          <div>
            <dt><strong>Margin</strong></dt>
            <dd>The white space between the image and the page edge. None = 0 pt, Small = 10 pt,
            Medium = 24 pt, Large = 48 pt. The image is centered on the page and its aspect
            ratio is preserved (letterboxed, never stretched). Margins are ignored for Fit.</dd>
          </div>
          <div>
            <dt><strong>pdf-lib</strong></dt>
            <dd>An open-source JavaScript library that writes PDF files in the browser. We use it
            to create each page and, together with pdf.js, to power the built-in editor where
            every image can be moved, resized, and rotated like in PowerPoint — all without
            sending your images to any server.</dd>
          </div>
        </dl>

        <h3>Tips for Getting the Best Results</h3>
        <p>Follow these five tips and your PDFs will look clean and load fast:</p>
        <ul>
          <li>
            <strong>Match page size to your region.</strong> Use A4 if the recipient is outside
            the US, Letter if they are in the US or Canada. If you do not know, Fit is the safest
            choice — it produces a page that matches each image exactly with no borders.
          </li>
          <li>
            <strong>Use small or medium margins for documents.</strong> A 10–24 pt margin looks
            professional on A4 and Letter pages, gives the image breathing room, and avoids
            printing edge-clipping issues. None is best for full-bleed art or screenshots.
          </li>
          <li>
            <strong>Quality 80–90% is the sweet spot.</strong> Below 70% scans look blocky and
            text becomes hard to read. Above 95% the file size grows with no visible improvement.
            85% is the default and works for almost every document.
          </li>
          <li>
            <strong>Clean your images first.</strong> Crop, rotate, and brighten phone scans in
            your phone&apos;s photo app before converting. The PDF embeds what you give it —
            fixing each image first means a much cleaner final document.
          </li>
          <li>
            <strong>Keep batches under 50 images.</strong> Each image is capped to 2048 px on its
            longest side anyway, but very large batches still take time and memory to process.
            Run multiple PDFs of 20–40 pages each instead of one giant 200-page document.
          </li>
        </ul>

        <h3>Common Mistakes to Avoid</h3>
        <p>These four mistakes cause most image-to-PDF problems:</p>
        <ul>
          <li>
            <strong>Picking the wrong page size.</strong> If your recipient is in the US and
            you send A4, the PDF will print on Letter paper with awkward scaling. The reverse is
            also true. When in doubt, use Fit so each page matches its image with no border
            issues.
          </li>
          <li>
            <strong>Setting JPEG quality too low.</strong> A 50% quality setting produces a
            smaller PDF but text in scans becomes blocky and unreadable. For anything with
            words, stay at 80% or higher.
          </li>
          <li>
            <strong>Forgetting to reorder.</strong> The thumbnail grid order is the page order
            in the PDF. If you drop images in the wrong sequence, the resulting PDF reads out of
            order. Always check the thumbnails before clicking Create PDF.
          </li>
          <li>
            <strong>Leaving transparent PNGs on default.</strong> Transparent regions of PNGs
            would render as black inside a PDF. Our tool automatically fills the page with white
            first, but if you actually want a colored background, set the image background before
            uploading.
          </li>
        </ul>

        <h3>Image to PDF vs Other Conversion Tools</h3>
        <p>
          A <strong>desktop PDF editor</strong> like Adobe Acrobat Pro gives you full control over
          pages, bookmarks, forms, and metadata. The trade-off is a paid subscription, a heavy
          install, and uploaded documents. Our browser tool trades that power for speed and
          privacy — combine images into a PDF in seconds with no install and no upload.
        </p>
        <p>
          A <strong>cloud converter</strong> like Smallpdf or iLovePDF offers image-to-PDF as one
          feature, but every image is uploaded to a third-party server, free tiers are limited,
          and queues are common during peak hours. Our tool runs pdf-lib locally in your browser —
          instant, private, and free with no daily limit, and it even includes the same
          PowerPoint-style image editor as Edit PDF. Use cloud converters when you need
          advanced features like OCR or form filling; use our tool when you want
          a fast, private way to staple images into one PDF.
        </p>

        <h3>Ready to Convert Your Images to PDF?</h3>
        <p>
          You now know what an image to PDF converter is, how pdf-lib works inside your browser,
          who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the
          tool above, drop your images onto the upload zone, pick a page size, set the margin
          and quality, and click Create PDF. The full editor opens with every image already
          placed on its page — drag, resize, and rotate them like in PowerPoint, then Save PDF.
          It is free, private, and runs fully inside your browser.
        </p>
      </>}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-to-pdf.webp"
          alt="Free online image to PDF converter illustration showing photos stacking into a single PDF document"
          ariaLabel="image-to-pdf illustration"
          eager={false}
        />
      }
    />
  );
}
