'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  LayoutGrid, Download, Zap, Shield, Star, X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';

/**
 * Image Collage Maker — combine multiple photos into a grid collage.
 *
 * 100% browser-based. All compositing uses the HTML5 Canvas API:
 *   - One output canvas sized by the chosen CanvasSize (Square 1080×1080,
 *     Portrait 1080×1350, Landscape 1080×608), capped to 2048px max side
 *     to prevent OOM when compositing many large images.
 *   - Each cell = (totalSize - gap*(cols-1)) / cols (and / rows).
 *   - Contain = letterbox each image into its cell (scale to fit + center);
 *     Cover = scale to fill the cell + crop overflow (center).
 *   - Drawing is debounced 200ms after every settings change. Wrapped in
 *     try/catch so any failure (tainted canvas, OOM, decode error) is silently
 *     ignored — no crash.
 *
 * No server calls. No 'use server'. No API routes. No AI SDK.
 */

interface ImageItem {
  id: string;
  file: File;
  url: string; // object URL for thumbnail + canvas draw
  dims: { width: number; height: number };
}

type GridLayout = '2x2' | '3x3' | '2x3' | '3x2';
type FitMode = 'contain' | 'cover';
type CanvasSize = 'square' | 'portrait' | 'landscape';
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

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB per image
const MAX_SIDE = 2048; // cap output canvas to prevent OOM with many images

const GRID_LAYOUTS: { key: GridLayout; label: string; cols: number; rows: number }[] = [
  { key: '2x2', label: '2×2', cols: 2, rows: 2 },
  { key: '3x3', label: '3×3', cols: 3, rows: 3 },
  { key: '2x3', label: '2×3', cols: 2, rows: 3 },
  { key: '3x2', label: '3×2', cols: 3, rows: 2 },
];

const CANVAS_SIZES: { key: CanvasSize; label: string; w: number; h: number; desc: string }[] = [
  { key: 'square', label: 'Square', w: 1080, h: 1080, desc: '1080×1080 · Instagram post' },
  { key: 'portrait', label: 'Portrait', w: 1080, h: 1350, desc: '1080×1350 · Instagram portrait' },
  { key: 'landscape', label: 'Landscape', w: 1080, h: 608, desc: '1080×608 · Facebook / banner' },
];

const FIT_MODES: { key: FitMode; label: string; desc: string }[] = [
  { key: 'contain', label: 'Contain', desc: 'Letterbox, no crop' },
  { key: 'cover', label: 'Cover', desc: 'Fill cell, crop overflow' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageCollageClient() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [gridLayout, setGridLayout] = useState<GridLayout>('2x2');
  const [gap, setGap] = useState(4);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [canvasSize, setCanvasSize] = useState<CanvasSize>('square');
  const [format, setFormat] = useState<OutFormat>('png');

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input so "Add more" works post-upload (the shell's dropzone
  // input is unmounted once hasImage is true).
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  // Visible preview canvas in the left pane.
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    setGridLayout('2x2');
    setGap(4);
    setBgColor('#ffffff');
    setFitMode('contain');
    setCanvasSize('square');
    setFormat('png');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (addMoreInputRef.current) addMoreInputRef.current.value = '';
  }, []);

  // ─── Canvas drawing (debounced 200ms) ──────────────────────────────────────
  useEffect(() => {
    if (images.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      try {
        if (cancelled) return;
        const sizeCfg = CANVAS_SIZES.find((s) => s.key === canvasSize)!;
        const gridCfg = GRID_LAYOUTS.find((g) => g.key === gridLayout)!;
        const cols = gridCfg.cols;
        const rows = gridCfg.rows;
        const cellCount = cols * rows;

        // Cap output to MAX_SIDE to prevent OOM with many images.
        let outW = sizeCfg.w;
        let outH = sizeCfg.h;
        const longest = Math.max(outW, outH);
        if (longest > MAX_SIDE) {
          const scale = MAX_SIDE / longest;
          outW = Math.max(1, Math.floor(outW * scale));
          outH = Math.max(1, Math.floor(outH * scale));
        }

        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Fill with background color (covers entire canvas — gaps + letterbox bars).
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, outW, outH);

        const gapPx = Math.max(0, Math.floor(gap));
        const cellW = (outW - gapPx * (cols - 1)) / cols;
        const cellH = (outH - gapPx * (rows - 1)) / rows;
        if (cellW <= 0 || cellH <= 0) return;

        // Only the first `cellCount` images are placed; extras are skipped.
        const itemsToDraw = images.slice(0, cellCount);
        if (itemsToDraw.length === 0) return;

        // Load every image fresh, then draw all in order (avoids incremental flicker).
        Promise.all(
          itemsToDraw.map(
            (item) =>
              new Promise<HTMLImageElement | null>((resolve) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = item.url;
              }),
          ),
        )
          .then((loaded) => {
            if (cancelled || !canvas) return;
            const ctx2 = canvas.getContext('2d');
            if (!ctx2) return;
            ctx2.imageSmoothingEnabled = true;
            ctx2.imageSmoothingQuality = 'high';
            // Re-fill in case the canvas was resized since.
            ctx2.fillStyle = bgColor;
            ctx2.fillRect(0, 0, outW, outH);
            loaded.forEach((img, idx) => {
              if (!img) return;
              const col = idx % cols;
              const row = Math.floor(idx / cols);
              const cellX = col * (cellW + gapPx);
              const cellY = row * (cellH + gapPx);
              const iw = img.naturalWidth;
              const ih = img.naturalHeight;
              if (iw <= 0 || ih <= 0) return;

              const cellAspect = cellW / cellH;
              const imgAspect = iw / ih;
              let dx: number;
              let dy: number;
              let dw: number;
              let dh: number;

              if (fitMode === 'contain') {
                // Letterbox: scale image to FIT inside the cell, center.
                if (imgAspect > cellAspect) {
                  // Image wider than cell → fit to cell width.
                  dw = cellW;
                  dh = dw / imgAspect;
                } else {
                  dh = cellH;
                  dw = dh * imgAspect;
                }
                dx = cellX + (cellW - dw) / 2;
                dy = cellY + (cellH - dh) / 2;
              } else {
                // Cover: scale image to FILL the cell, crop overflow, center.
                if (imgAspect > cellAspect) {
                  // Image wider than cell → fit to cell height, crop width.
                  dh = cellH;
                  dw = dh * imgAspect;
                } else {
                  dw = cellW;
                  dh = dw / imgAspect;
                }
                dx = cellX + (cellW - dw) / 2;
                dy = cellY + (cellH - dh) / 2;
              }

              try {
                ctx2.drawImage(img, dx, dy, dw, dh);
              } catch {
                // Single-image draw failure (tainted / decode) → skip silently.
              }
            });

            // Stash the rendered output dims so the download handler can size
            // the PDF page correctly. The download handler re-encodes the
            // canvas on demand in the selected format (PNG / JPG / WebP / BMP /
            // PDF) or downloads the first source image's bytes for 'original'.
          })
          .catch(() => {
            // Any rejection → silently ignore. No crash.
          });
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore.
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [images, gridLayout, gap, bgColor, fitMode, canvasSize, format]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    const gridCfg = GRID_LAYOUTS.find((g) => g.key === gridLayout)!;
    const sizeCfg = CANVAS_SIZES.find((s) => s.key === canvasSize)!;
    const placedCount = Math.min(images.length, gridCfg.cols * gridCfg.rows);
    const baseName = `collage-${gridCfg.label}-${sizeCfg.label.toLowerCase()}-${placedCount}img`;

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

    const canvas = canvasRef.current;
    if (!canvas || images.length === 0) return;

    try {
      // PDF — use jsPDF with a PNG snapshot of the canvas.
      if (format === 'pdf') {
        const w = canvas.width;
        const h = canvas.height;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        const dataUrl = canvas.toDataURL('image/png');
        pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}.pdf`;
        pdf.save(filename);
        return;
      }

      // PNG / JPG / WebP / BMP — re-encode the canvas now (matches preview).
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
      const isBmpFallback = format === 'bmp' && dataUrl.startsWith('data:image/png');
      const ext = isBmpFallback ? 'png' : extForFormat(format);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${baseName}.${ext}`;
      a.click();
    } catch {
      // tainted canvas or OOM — silently ignore.
    }
  }, [images, format, gridLayout, canvasSize]);

  // ─── Shell info props ──────────────────────────────────────────────────────
  const hasImage = images.length > 0;
  const totalSize = images.reduce((sum, i) => sum + i.file.size, 0);
  const firstDims = images.length === 1 ? images[0].dims : null;
  const fileName =
    images.length === 0
      ? undefined
      : images.length > 1
        ? `${images.length} images`
        : images[0].file.name;

  const gridCfg = GRID_LAYOUTS.find((g) => g.key === gridLayout)!;
  const sizeCfg = CANVAS_SIZES.find((s) => s.key === canvasSize)!;
  const slots = gridCfg.cols * gridCfg.rows;

  return (
    <ImageToolShell
      title="Image Collage"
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
      seoTitle="Image Collage"
      seoDescription="Combine multiple photos into a grid collage. 2×2, 3×3, 2×3, 3×2 layouts. Instagram Square/Portrait/Landscape sizes. Contain or cover fit. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={
        hasImage ? (
          <canvas
            ref={canvasRef}
            width={sizeCfg.w}
            height={sizeCfg.h}
            className="block max-w-full max-h-[45vh] md:max-h-[72vh] shadow-2xl ring-1 ring-black/10 bg-white"
            style={{ width: 'auto', height: 'auto' }}
            aria-label="Live collage preview"
          />
        ) : (
          <LayoutGrid className="h-12 w-12 text-white/60" />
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
                Add more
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
                    alt={`Photo ${i + 1}: ${img.file.name}`}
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
              First {slots} image{slots === 1 ? '' : 's'} fill the grid, in order. Extra images are kept but skipped.
            </p>
          </div>

          {/* Grid Layout */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Grid Layout
            </label>
            <div className="grid grid-cols-4 gap-2">
              {GRID_LAYOUTS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGridLayout(g.key)}
                  className={`px-1 py-2 rounded-md text-[11px] font-bold transition-all ${
                    gridLayout === g.key
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gap */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Gap
              </label>
              <span className="text-[10px] font-bold tabular-nums text-foreground">{gap}px</span>
            </div>
            <Slider
              min={0}
              max={20}
              step={1}
              value={[gap]}
              onValueChange={(v) => setGap(v[0] ?? 4)}
              className="w-full"
              aria-label="Gap between images"
            />
            <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
              <span>0 (none)</span>
              <span>20 (large)</span>
            </div>
          </div>

          {/* Background color */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Background Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-9 w-12 rounded-md border border-border/40 cursor-pointer bg-background p-0.5"
                aria-label="Background color picker"
              />
              <input
                type="text"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-9 flex-1 px-2 rounded-md border border-border/40 bg-background text-xs font-mono text-foreground"
                aria-label="Background color hex"
                spellCheck={false}
              />
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Fills the canvas behind the images — visible in gaps and Contain letterbox bars.
            </p>
          </div>

          {/* Fit Mode */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Fit Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FIT_MODES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setFitMode(s.key)}
                  title={s.desc}
                  className={`px-2 py-2 rounded-md text-left transition-all border ${
                    fitMode === s.key
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'
                  }`}
                >
                  <span className="text-[11px] font-bold block leading-tight">{s.label}</span>
                  <span
                    className={`text-[9px] block leading-tight mt-0.5 ${
                      fitMode === s.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
                    }`}
                  >
                    {s.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Size */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Canvas Size
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CANVAS_SIZES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setCanvasSize(s.key)}
                  title={s.desc}
                  className={`px-1 py-2 rounded-md transition-all ${
                    canvasSize === s.key
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  <span className="text-[11px] font-bold block leading-tight">{s.label}</span>
                  <span
                    className={`text-[9px] block leading-tight mt-0.5 ${
                      canvasSize === s.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
                    }`}
                  >
                    {s.w}×{s.h}
                  </span>
                </button>
              ))}
            </div>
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
              disabled={!hasImage}
              className="w-full h-11 font-semibold"
            >
              <Download className="h-4 w-4 mr-2" /> Download Collage ({FORMAT_LABELS[format]})
            </Button>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">
              Output: {sizeCfg.w}×{sizeCfg.h} · {gridCfg.label} grid · Total size:{' '}
              {formatBytes(totalSize)}
            </p>
          </div>
        </>
      }
      features={[
        {
          icon: LayoutGrid,
          title: '4 Grid Layouts',
          desc: 'Pick 2×2 (4 cells), 3×3 (9 cells), 2×3 (6 cells), or 3×2 (6 cells). Drop as many images as you want — the first N fill the grid in order. Remove (×) any thumbnail to drop it, or use "Add more" to append.',
        },
        {
          icon: Zap,
          title: 'Live Preview',
          desc: 'Drag the gap slider (0–20px), pick a background color for gaps and letterbox bars, and switch between Contain (letterbox, no crop) and Cover (fill cell, crop overflow). The collage redraws live, debounced 200ms.',
        },
        {
          icon: Shield,
          title: '100% Private',
          desc: 'Your images never leave your device. All collage compositing happens in your browser using the HTML5 Canvas API. No upload, no signup, no watermark.',
        },
        {
          icon: Star,
          title: '3 Canvas Sizes + 3 Formats',
          desc: 'Square 1080×1080 (Instagram post), Portrait 1080×1350, Landscape 1080×608 (Facebook / banner). Download as PNG (lossless), JPG (small), or WebP (modern). Output capped to 2048px to prevent OOM.',
        },
      ]}
      faqs={[
        {
          q: 'Is the Image Collage maker free?',
          a: 'Yes. 100% free, no signup, no watermark, no daily limit. Make as many collages as you want.',
        },
        {
          q: 'What grid layouts can I choose?',
          a: 'Four presets: 2×2 (4 cells), 3×3 (9 cells), 2×3 (2 columns × 3 rows = 6 cells), and 3×2 (3 columns × 2 rows = 6 cells). Drop as many images as you want — only the first N (where N = cols × rows) are placed in the grid, in the order shown in the thumbnail list. Extra images are kept in the list but skipped in the collage.',
        },
        {
          q: "What's the difference between Contain and Cover?",
          a: 'Contain (default) letterboxes each image inside its cell — the entire image is visible and centered, with background-colored bars filling any empty space. Cover fills the entire cell with the image — the image is scaled to cover the cell and any overflow is cropped (centered). Use Cover for a tile-like uniform look, Contain when every pixel of every photo must be visible.',
        },
        {
          q: 'What canvas sizes are supported?',
          a: 'Three: Square 1080×1080 (perfect for Instagram posts), Portrait 1080×1350 (Instagram portrait), and Landscape 1080×608 (Facebook link thumbnails and banner-style images). All three are capped at 2048px max side internally to prevent OOM when compositing many large images.',
        },
        {
          q: 'Does my image leave my device?',
          a: 'No. All compositing happens in your browser using the HTML5 Canvas API. Your images are never uploaded to any server. Object URLs are revoked when you remove a thumbnail or reset the tool.',
        },
      ]}
    />
  );
}
