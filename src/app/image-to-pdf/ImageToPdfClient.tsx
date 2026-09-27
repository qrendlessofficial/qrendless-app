'use client';
import { useState, useCallback, useRef } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Download, Zap, Shield, Star, Globe, FileImage,
  X, Images, Plus, Loader2,
} from 'lucide-react';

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

const MARGIN_PX: Record<Margin, number> = {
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

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input for "Add more" button (post-upload, the shell's
  // dropzone input is unmounted so we keep our own).
  const addMoreInputRef = useRef<HTMLInputElement>(null);

  // ─── Image loading ─────────────────────────────────────────────────────────
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > MAX_FILE_SIZE) return;
    const url = URL.createObjectURL(file);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const img = new Image();
    img.onload = () => {
      setImages((prev) => [
        ...prev,
        { id, file, url, dims: { width: img.naturalWidth, height: img.naturalHeight } },
      ]);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const files = e.target.files;
      if (!files) return;
      Array.from(files).forEach(loadFile);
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
      Array.from(files).forEach(loadFile);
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

  // ─── PDF generation ─────────────────────────────────────────────────────────
  const handleDownload = useCallback(async () => {
    if (images.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setError(null);
    try {
      const { jsPDF } = await import('jspdf');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let pdf: any = null;
      const m = MARGIN_PX[margin];

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        const { dataUrl, w: imgW, h: imgH } = await processDataUrl(item);

        // Determine page dimensions for this image
        let pageW: number;
        let pageH: number;
        if (pageSize === 'fit') {
          pageW = imgW;
          pageH = imgH;
        } else if (pageSize === 'a4') {
          if (orientation === 'landscape') { pageW = A4_PORTRAIT.h; pageH = A4_PORTRAIT.w; }
          else { pageW = A4_PORTRAIT.w; pageH = A4_PORTRAIT.h; }
        } else {
          // letter
          if (orientation === 'landscape') { pageW = LETTER_PORTRAIT.h; pageH = LETTER_PORTRAIT.w; }
          else { pageW = LETTER_PORTRAIT.w; pageH = LETTER_PORTRAIT.h; }
        }

        const orient: Orientation = pageW >= pageH ? 'landscape' : 'portrait';

        if (i === 0) {
          pdf = new jsPDF({
            orientation: orient,
            unit: pageSize === 'fit' ? 'px' : 'pt',
            format: [pageW, pageH],
          });
        } else {
          pdf.addPage([pageW, pageH], orient);
        }

        // White background (covers full page; transparency safe)
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, pageW, pageH, 'F');

        // Compute letterbox/contain placement
        let x: number; let y: number; let w: number; let h: number;
        if (pageSize === 'fit') {
          x = 0; y = 0; w = imgW; h = imgH;
        } else {
          const availW = Math.max(0, pageW - 2 * m);
          const availH = Math.max(0, pageH - 2 * m);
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

        pdf.addImage(dataUrl, 'JPEG', x, y, w, h, undefined, 'FAST');
      }

      const filename =
        images.length > 1
          ? 'images.pdf'
          : `${images[0].file.name.replace(/\.[^.]+$/, '') || 'image'}.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setError('Failed to generate PDF. Try fewer or smaller images, or a higher quality setting.');
    } finally {
      setIsProcessing(false);
    }
  }, [images, pageSize, orientation, margin, quality, isProcessing]);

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
      seoTitle="Image to PDF"
      seoDescription="Free online Image to PDF converter. Create a multi-image PDF with one page per image. Choose page size (Fit / A4 / Letter), orientation, margins, and JPEG quality. 100% browser-based — no upload."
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
            <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
              {images.map((img, i) => (
                <div
                  key={img.id}
                  className="relative group aspect-square rounded-md overflow-hidden border border-border/60 bg-muted/30"
                >
                  <img
                    src={img.url}
                    alt={`Page ${i + 1}: ${img.file.name}`}
                    className="w-full h-full object-cover"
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
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] text-muted-foreground">
              Each image becomes one page, in the order shown.
            </p>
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
                Orientation is auto-detected from each image for Fit.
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
                None 0pt · Small 10pt · Medium 24pt · Large 48pt. Image is centered, aspect preserved.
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
              Lower = smaller PDF, higher = sharper image. Images are capped to 2048px max side.
            </p>
          </div>

          {/* Download */}
          <div className="border-t border-border/40 pt-4">
            <Button
              onClick={handleDownload}
              disabled={!hasImage || isProcessing}
              className="w-full h-11 font-semibold"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              {isProcessing
                ? 'Generating PDF…'
                : `Download PDF${images.length > 1 ? ` (${images.length} pages)` : ''}`}
            </Button>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">
              Total size: {formatBytes(totalSize)}
            </p>
          </div>
        </>
      }
      features={[
        {
          icon: FileImage,
          title: 'Multi-Image to PDF',
          desc: 'Drop one or many images — each becomes its own page in the PDF, in the order shown. Remove (×) any thumbnail to drop it, or use "Add more" to append.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Your images never leave your device. All PDF generation runs in your browser using jsPDF — no upload, no signup, no watermark.',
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
          a: 'Yes. 100% free, no signup, no watermark, no daily limit. Convert as many images as you want.',
        },
        {
          q: 'Can I convert multiple images into one PDF?',
          a: 'Yes. Drop or select multiple images and each one becomes a page in the output PDF, in the order shown. Use the × button on any thumbnail to remove an image, and "Add more" to append additional images after the initial selection.',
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
          q: 'What does JPEG quality control?',
          a: 'The slider (30–100%) controls the quality of the JPEG image embedded into the PDF. Lower quality = smaller PDF file size, higher = sharper image. Default 85% is a good balance. Each image is also capped to 2048px on its longest side to keep PDFs small and prevent crashes on mobile devices.',
        },
      ]}
    />
  );
}
