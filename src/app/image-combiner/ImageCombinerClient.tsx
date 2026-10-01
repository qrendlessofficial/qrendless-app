'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Layers, Download, Zap, Shield, Star, Globe,
  X, Plus,
} from 'lucide-react';
import { jsPDF } from 'jspdf';

/**
 * Image Combiner — stitch multiple images side-by-side (horizontal) or
 * stacked (vertical) into a single image, 100% browser-based.
 *
 * Drawing logic (in useEffect, debounced 200ms):
 *  - For horizontal layout: output width = sum of image widths + gap*(n-1);
 *    output height = max image height (or, if "normalize heights" is on,
 *    the height of the first image — and every image is scaled to that
 *    height, preserving aspect ratio, so the row aligns evenly).
 *  - For vertical layout: swap width/height above.
 *  - Fill the entire output with the chosen background color (so the gap
 *    between images is the chosen color, and transparent PNGs get a solid
 *    background instead of black).
 *  - Draw each image at its computed position with alignment offset on
 *    the cross-axis (start / center / end). For horizontal layout the
 *    cross axis is vertical, so "center" means each image is vertically
 *    centered within the output height.
 *  - Output canvas capped to 4096px max side for mobile safety; if the
 *    combined result exceeds that, the whole thing is scaled down
 *    proportionally.
 *  - Wrapped in try/catch — any canvas error (tainted, OOM, etc.) is
 *    silently ignored so the page never crashes.
 *
 * All processing is local Canvas API — no server upload, no signup.
 */

// ─── Types ──────────────────────────────────────────────────────────────────
interface ImageItem {
  id: string;
  file: File;
  url: string; // object URL
  dims: { width: number; height: number };
}

type LayoutMode = 'horizontal' | 'vertical';
type AlignMode = 'start' | 'center' | 'end';
type OutFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

const FORMAT_LABELS: Record<OutFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutFormat, string> = {
  png: 'Lossless + transparency',
  jpg: 'Best for photos · smallest size',
  webp: 'Modern · smallest file',
  pdf: 'Document',
  bmp: 'Uncompressed',
  original: 'Keep original format',
};

function mimeForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': return 'image/png'; // preview only
  }
}

function extForFormat(format: OutFormat): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': return 'original';
  }
}

// ─── Constants ───────────────────────────────────────────────────────────────
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB per image
const MAX_OUT = 4096; // cap combined output to 4096px max side
const DEBOUNCE_MS = 200;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Cached decoded HTMLImageElement per item id (so we don't re-decode
 * on every redraw). Cleared on remove / reset / unmount. */
function useImageCache() {
  const cacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  useEffect(() => {
    const map = cacheRef.current;
    return () => {
      map.clear();
    };
  }, []);
  return cacheRef;
}

export default function ImageCombinerClient() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [layout, setLayout] = useState<LayoutMode>('horizontal');
  const [gap, setGap] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [align, setAlign] = useState<AlignMode>('center');
  const [normalize, setNormalize] = useState(false);
  const [format, setFormat] = useState<OutFormat>('png');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input for "Add more" (post-upload the shell's dropzone
  // input is unmounted, so we keep our own).
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  // Cache of decoded HTMLImageElement per item id
  const imgCacheRef = useImageCache();

  // ─── Image loading ─────────────────────────────────────────────────────────
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > MAX_FILE_SIZE) return;
    const url = URL.createObjectURL(file);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const img = new Image();
    img.onload = () => {
      imgCacheRef.current.set(id, img);
      setImages((prev) => [
        ...prev,
        { id, file, url, dims: { width: img.naturalWidth, height: img.naturalHeight } },
      ]);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }, [imgCacheRef]);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      Array.from(files).forEach(loadFile);
      if (e.target) e.target.value = '';
    },
    [loadFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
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
      if (found) {
        URL.revokeObjectURL(found.url);
        imgCacheRef.current.delete(id);
      }
      return prev.filter((i) => i.id !== id);
    });
  }, [imgCacheRef]);

  const handleReset = useCallback(() => {
    setImages((prev) => {
      prev.forEach((i) => {
        URL.revokeObjectURL(i.url);
        imgCacheRef.current.delete(i.id);
      });
      return [];
    });
    setLayout('horizontal');
    setGap(0);
    setBgColor('#ffffff');
    setAlign('center');
    setNormalize(false);
    setFormat('png');
    setResultUrl(null);
    setResultDims(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (addMoreInputRef.current) addMoreInputRef.current.value = '';
  }, [imgCacheRef]);

  // ─── Canvas drawing (debounced) ─────────────────────────────────────────────
  useEffect(() => {
    if (images.length === 0) {
      setResultUrl(null);
      setResultDims(null);
      return;
    }
    const timer = setTimeout(() => {
      try {
        // Decode any images not yet cached (defensive — should already be cached
        // by loadFile, but this guards against stale cache after a hot reload).
        const items = images;
        const ready: { item: ImageItem; img: HTMLImageElement }[] = [];
        for (const it of items) {
          const cached = imgCacheRef.current.get(it.id);
          if (cached && cached.complete && cached.naturalWidth > 0) {
            ready.push({ item: it, img: cached });
          }
        }
        if (ready.length === 0) return;

        // Compute per-image target dims.
        // If "normalize" is on:
        //   - horizontal → all images scaled to the height of the first
        //   - vertical   → all images scaled to the width of the first
        // Each image keeps its aspect ratio.
        const first = ready[0].item.dims;
        const isFirstDimsValid = first.width > 0 && first.height > 0;
        const target: { w: number; h: number }[] = ready.map(({ item }) => {
          const { width: ow, height: oh } = item.dims;
          if (!ow || !oh) return { w: 0, h: 0 };
          if (normalize && isFirstDimsValid) {
            if (layout === 'horizontal') {
              // scale to first.height
              const h = first.height;
              const w = Math.round((ow / oh) * h);
              return { w, h };
            } else {
              // scale to first.width
              const w = first.width;
              const h = Math.round((oh / ow) * w);
              return { w, h };
            }
          }
          return { w: ow, h: oh };
        });

        // Compute combined output dims.
        let outW: number;
        let outH: number;
        if (layout === 'horizontal') {
          const totalW = target.reduce((s, d, i) => s + (i > 0 ? gap : 0) + d.w, 0);
          const maxH = target.reduce((m, d) => Math.max(m, d.h), 0);
          outW = totalW;
          outH = maxH;
        } else {
          const totalH = target.reduce((s, d, i) => s + (i > 0 ? gap : 0) + d.h, 0);
          const maxW = target.reduce((m, d) => Math.max(m, d.w), 0);
          outW = maxW;
          outH = totalH;
        }

        if (outW <= 0 || outH <= 0) return;

        // Cap to MAX_OUT max side (scale the whole composition down).
        const longest = Math.max(outW, outH);
        const scale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const cw = Math.max(1, Math.round(outW * scale));
        const ch = Math.max(1, Math.round(outH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Fill background (covers entire canvas — transparent PNGs get a solid bg,
        // and the gap between images is the chosen color).
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, cw, ch);

        // Draw each image at its position with alignment offset on the
        // cross-axis. All coordinates are in pre-scale output space, then
        // multiplied by `scale` when drawing.
        let cursor = 0; // along main axis (px, pre-scale)
        for (let i = 0; i < ready.length; i++) {
          const { img } = ready[i];
          const d = target[i];
          if (d.w <= 0 || d.h <= 0) continue;
          let mainPos: number;
          let crossPos: number;
          let drawW: number;
          let drawH: number;
          if (layout === 'horizontal') {
            // main axis = x; cross axis = y; max cross = outH
            mainPos = cursor;
            drawW = d.w;
            drawH = d.h;
            const crossSpace = outH - d.h;
            if (align === 'start') crossPos = 0;
            else if (align === 'end') crossPos = crossSpace;
            else crossPos = crossSpace / 2;
          } else {
            // main axis = y; cross axis = x; max cross = outW
            mainPos = cursor;
            drawW = d.w;
            drawH = d.h;
            const crossSpace = outW - d.w;
            if (align === 'start') crossPos = 0;
            else if (align === 'end') crossPos = crossSpace;
            else crossPos = crossSpace / 2;
          }
          ctx.drawImage(
            img,
            mainPos * scale,
            crossPos * scale,
            drawW * scale,
            drawH * scale,
          );
          // advance cursor along main axis
          cursor += (layout === 'horizontal' ? d.w : d.h) + (i < ready.length - 1 ? gap : 0);
        }

        const mime = mimeForFormat(format);
        const quality = (format === 'jpg' || format === 'webp') ? 0.92 : undefined;
        let dataUrl: string;
        try {
          dataUrl = canvas.toDataURL(mime, quality);
        } catch {
          if (mime === 'image/bmp') {
            dataUrl = canvas.toDataURL('image/png');
          } else {
            throw new Error('Conversion failed');
          }
        }
        setResultUrl(dataUrl);
        setResultDims({ w: cw, h: ch });
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [images, layout, gap, bgColor, align, normalize, format, imgCacheRef]);

  // ─── Download ───────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    const baseName = `combined-${layout}-${images.length}images`;

    // Original format — download the first source image's original file bytes.
    if (format === 'original' && images.length > 0 && images[0]?.file) {
      const file = images[0].file;
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (!resultUrl) return;

    // PDF — use jsPDF with the PNG data URL of the combined canvas.
    if (format === 'pdf') {
      const w = resultDims?.w ?? 1;
      const h = resultDims?.h ?? 1;
      const orientation = w >= h ? 'landscape' : 'portrait';
      const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
      pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
      pdf.save(`${baseName}.pdf`);
      return;
    }

    // PNG / JPG / WebP / BMP — download the data URL directly.
    const isBmpFallback = format === 'bmp' && resultUrl.startsWith('data:image/png');
    const ext = isBmpFallback ? 'png' : extForFormat(format);
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName}.${ext}`;
    a.click();
  }, [resultUrl, resultDims, format, layout, images.length]);

  // Revoke resultUrl data URLs on unmount to free memory
  useEffect(() => {
    return () => {
      if (resultUrl && resultUrl.startsWith('data:')) {
        // data: URLs don't need revocation; this is a no-op placeholder
        // for symmetry with object URLs (which ARE revoked elsewhere).
      }
    };
  }, [resultUrl]);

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

  const normalizeLabel =
    layout === 'horizontal' ? 'Normalize heights' : 'Normalize widths';
  const alignLabels =
    layout === 'horizontal'
      ? { start: 'Top', center: 'Middle', end: 'Bottom' }
      : { start: 'Left', center: 'Center', end: 'Right' };

  return (
    <ImageToolShell
      title="Image Combiner"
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
      seoTitle="Image Combiner"
      seoDescription="Combine multiple images into one. Horizontal (side by side) or vertical (stacked). Gap, alignment, normalize heights/widths. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={
        resultUrl ? (
          <img
            src={resultUrl}
            alt="Combined image preview"
            className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
          />
        ) : hasImage ? (
          <Zap className="h-8 w-8 animate-spin text-white/80" />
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

          {/* Image thumbnail list */}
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
                    alt={`Image ${i + 1}: ${img.file.name}`}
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
              Images are stitched in the order shown (left→right or top→bottom).
            </p>
          </div>

          {/* Layout Mode */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Layout
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { k: 'horizontal', l: 'Horizontal', hint: 'Side by side' },
                { k: 'vertical', l: 'Vertical', hint: 'Stacked' },
              ] as const).map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => setLayout(s.k)}
                  className={`px-2 py-2 rounded-md text-left transition-all border ${
                    layout === s.k
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'
                  }`}
                >
                  <span className="text-[11px] font-bold block leading-tight">{s.l}</span>
                  <span
                    className={`text-[9px] block leading-tight mt-0.5 ${
                      layout === s.k ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
                    }`}
                  >
                    {s.hint}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Gap slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Gap
              </label>
              <span className="text-xs font-bold tabular-nums text-foreground">{gap}px</span>
            </div>
            <Slider
              min={0}
              max={50}
              step={1}
              value={[gap]}
              onValueChange={(v) => setGap(v[0] ?? 0)}
              className="w-full"
              aria-label="Gap between images"
            />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>0px (touching)</span>
              <span>50px</span>
            </div>
          </div>

          {/* Background color */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Background
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label="Background color"
                className="h-9 w-12 rounded-md border border-border/60 bg-background cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label="Background hex color"
                className="flex-1 h-9 rounded-md border border-border/60 bg-background px-2 text-xs font-mono text-foreground uppercase"
                maxLength={7}
              />
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Fills the gap between images and behind transparent PNGs.
            </p>
          </div>

          {/* Alignment */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Alignment ({layout === 'horizontal' ? 'vertical' : 'horizontal'})
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { k: 'start', l: alignLabels.start },
                { k: 'center', l: alignLabels.center },
                { k: 'end', l: alignLabels.end },
              ] as const).map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => setAlign(s.k)}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${
                    align === s.k
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Cross-axis alignment of each image within the combined frame.
            </p>
          </div>

          {/* Normalize */}
          <div>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={normalize}
                onCheckedChange={(v) => setNormalize(v === true)}
                className="mt-0.5"
              />
              <span>
                <span className="text-xs font-bold text-foreground block leading-tight">
                  {normalizeLabel}
                </span>
                <span className="text-[10px] text-muted-foreground block leading-tight mt-0.5">
                  {layout === 'horizontal'
                    ? 'Scale every image to the height of the first image (preserving aspect ratio).'
                    : 'Scale every image to the width of the first image (preserving aspect ratio).'}
                </span>
              </span>
            </label>
          </div>

          {/* Output Format */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Output Format
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${
                    format === f
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {FORMAT_LABELS[f]}
                </button>
              ))}
            </div>
          </div>

          {/* Download */}
          <div className="border-t border-border/40 pt-4">
            <Button
              onClick={handleDownload}
              disabled={!resultUrl}
              className="w-full h-11 font-semibold"
            >
              <Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}
            </Button>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">
              {images.length} image{images.length !== 1 ? 's' : ''} · total {formatBytes(totalSize)}
            </p>
          </div>
        </>
      }
      features={[
        {
          icon: Layers,
          title: 'Stitch Multiple Images',
          desc: 'Drop or select two or more images and stitch them into one. Combine side by side (horizontal) or stacked (vertical). Remove (×) any thumbnail, or use "Add more" to append.',
        },
        {
          icon: Zap,
          title: 'Gap, Color, Align, Normalize',
          desc: 'Set the gap (0–50px) between images and pick a background color that fills the gap and sits behind transparent PNGs. Align images on the cross-axis (start / center / end). Normalize heights (horizontal) or widths (vertical) so every image matches the first.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Your images never leave your device. All combining happens in your browser using the Canvas API. No upload, no signup, no watermark.',
        },
        {
          icon: Star,
          title: '3 Output Formats',
          desc: 'Download the combined image as PNG (lossless, transparency), JPG (small), or WebP (modern). Output is capped to 4096px max side for mobile safety — the composition is scaled down proportionally if it exceeds that.',
        },
      ]}
      faqs={[
        {
          q: 'Is the Image Combiner free?',
          a: 'Yes. 100% free, no signup, no watermark, no daily limit. Combine as many images as you want.',
        },
        {
          q: 'What is the difference between horizontal and vertical layout?',
          a: 'Horizontal stitches images side by side in a single row — the output width is the sum of all image widths (plus gaps), and the output height is the tallest image. Vertical stacks images in a single column — the output height is the sum of all image heights (plus gaps), and the output width is the widest image.',
        },
        {
          q: 'What does "Normalize heights" / "Normalize widths" do?',
          a: 'When on, every image is scaled (preserving its aspect ratio) to match the height (horizontal layout) or width (vertical layout) of the first image. This produces an evenly aligned row or column. When off, each image keeps its original size and is positioned according to the alignment setting.',
        },
        {
          q: 'What does the alignment setting control?',
          a: 'The cross-axis alignment of each image within the combined frame. For horizontal layout, this is the vertical position: Top, Middle, or Bottom. For vertical layout, this is the horizontal position: Left, Center, or Right. Alignment only has an effect when images have different sizes on the cross-axis (e.g. different heights in a horizontal row).',
        },
        {
          q: 'What is the background color for?',
          a: 'It fills the entire output canvas, which means it appears in the gap between images (when gap > 0) and behind any transparent regions of PNGs. Default is white (#ffffff). Transparent PNGs are composited on top of this solid background — they will not render as black.',
        },
        {
          q: 'Does my image leave my device?',
          a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your images are never uploaded to any server.',
        },
        {
          q: 'Why is the output capped at 4096px?',
          a: 'To keep the tool fast and crash-free on phones and tablets. If the combined output exceeds 4096px on its longest side, the entire composition is scaled down proportionally — the stitch result is fully preserved. Canvas processing is wrapped in try/catch so any error is silently ignored.',
        },
      ]}
    />
  );
}
