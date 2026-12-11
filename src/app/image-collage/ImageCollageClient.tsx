'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  LayoutGrid, Download, Zap, Shield, Star, X, AlertTriangle,
} from '@/components/shared/sprite-icons';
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

// The background hex comes from a free-text input (user can be mid-typing).
// An invalid CSS color is silently ignored by canvas fillStyle, which would
// leave the canvas BLACK on first render — so fall back to the documented
// default (#ffffff) whenever the string is not a valid hex color.
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
function safeBgColor(c: string): string {
  return HEX_COLOR_RE.test(c) ? c : '#ffffff';
}

export default function ImageCollageClient() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [gridLayout, setGridLayout] = useState<GridLayout>('2x2');
  const [gap, setGap] = useState(4);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [canvasSize, setCanvasSize] = useState<CanvasSize>('square');
  const [format, setFormat] = useState<OutFormat>('png');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card is shown instead of silently doing nothing.
  const [loadFailed, setLoadFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input so "Add more" works post-upload (the shell's dropzone
  // input is unmounted once hasImage is true).
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  // Visible preview canvas in the left pane.
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
  const loadFile = useCallback((file: File) => {
    setErrorMsg(null);
    setLoadFailed(false);
    if (!file.type.startsWith('image/')) {
      setErrorMsg(`${file.name} was skipped — it is not an image file. Try JPG, PNG, or WebP.`);
      setLoadFailed(true);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg(`${file.name} was skipped — it is larger than 50 MB.`);
      setLoadFailed(true);
      return;
    }
    setImageHandoff(file);
    const url = URL.createObjectURL(file);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const img = new Image();
    img.onload = () => {
      setImages((prev) => [
        ...prev,
        { id, file, url, dims: { width: img.naturalWidth, height: img.naturalHeight } },
      ]);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErrorMsg(`${file.name} could not be read. It may be corrupt or in an unsupported format. Try JPG or PNG.`);
      setLoadFailed(true);
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt an image the user brought from another image
  // tool (arrived via the sidebar rail — imgDash flag set) into the collage.
  useAdoptImageHandoff(loadFile);

  // Paste-from-clipboard support (the shared dropzone copy advertises
  // "paste from your clipboard") — multi-image, mirrors sibling image tools.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      Array.from(e.clipboardData.items)
        .filter((it) => it.type.startsWith('image/'))
        .forEach((it) => {
          const f = it.getAsFile();
          if (f) loadFile(f);
        });
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);

  // Paste-from-clipboard support (the shared dropzone copy advertises
  // "paste from your clipboard") — multi-image, mirrors sibling image tools.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      Array.from(e.clipboardData.items)
        .filter((it) => it.type.startsWith('image/'))
        .forEach((it) => {
          const f = it.getAsFile();
          if (f) loadFile(f);
        });
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);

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
    setErrorMsg(null);
    setLoadFailed(false);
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
        setErrorMsg(null);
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
        if (!ctx) {
          setErrorMsg('Could not render the collage. Try a smaller canvas size.');
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Fill with background color (covers entire canvas — gaps + letterbox bars).
        ctx.fillStyle = safeBgColor(bgColor);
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
            ctx2.fillStyle = safeBgColor(bgColor);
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
                // Clip to the cell rectangle: in Cover mode the draw rect is
                // intentionally larger than the cell (centered overflow), and
                // without a clip it bleeds over the gap and into neighbouring
                // cells. Contain mode is unaffected (already inside the cell).
                ctx2.save();
                ctx2.beginPath();
                ctx2.rect(cellX, cellY, cellW, cellH);
                ctx2.clip();
                ctx2.drawImage(img, dx, dy, dw, dh);
                ctx2.restore();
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
            // Surface unexpected load failures as an inline error
            setErrorMsg('Could not build the collage. Try fewer or smaller images.');
          });
      } catch {
        // Surface canvas errors (tainted canvas, OOM, etc.) as an inline error
        setErrorMsg('Could not build the collage. Try fewer or smaller images.');
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [images, gridLayout, gap, bgColor, fitMode, canvasSize, format]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (loadFailed) return;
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
      // Tainted canvas or OOM — surface as an inline error, never silent.
      setErrorMsg('Could not export the collage. Please try again, or pick a different format.');
    }
  }, [images, format, gridLayout, canvasSize, loadFailed]);

  // ─── Shell info props ──────────────────────────────────────────────────────
  const hasImage = images.length > 0 || loadFailed;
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

  return (
    <ImageToolShell
      icon={LayoutGrid}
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
        loadFailed && images.length === 0 && errorMsg ? (
          <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
            <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
          </div>
        ) : hasImage ? (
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

          {/* Inline error message (load / process / download failures) */}
          {errorMsg && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
              <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* Image thumbnail list */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Images ({images.length})
              </label>
              <button
                type="button"
                onClick={() => addMoreInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:opacity-80 transition-opacity"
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
          </div>

          {/* Grid Layout */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Grid Layout
            </label>
            <div className="grid grid-cols-4 gap-2">
              {GRID_LAYOUTS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGridLayout(g.key)}
                  className={`px-1 py-2 rounded-md text-xs font-bold transition-all ${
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
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Gap
              </label>
              <span className="text-xs font-bold tabular-nums text-foreground">{gap}px</span>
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
          </div>

          {/* Background color */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
          </div>

          {/* Fit Mode */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
                  <span className="text-xs font-bold block leading-tight">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Size */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
                  <span className="text-xs font-bold block leading-tight">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Output Format */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Output Format
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  title={FORMAT_DESCRIPTIONS[f]}
                  className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${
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
            <p className="mt-2 text-xs text-muted-foreground text-center">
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
      guideContent={
        <>
          <h3>What Is an Image Collage Maker?</h3>
          <p>
            An <strong>image collage maker</strong> is a tool that takes several photos and arranges them
            into a single grid image. Instead of opening Photoshop, creating a canvas, placing each photo
            by hand, resizing, exporting, you drop a handful of photos into the tool, pick a grid layout
            (2×2, 3×3, 2×3, or 3×2), drag a few sliders for gap and background color, and click one
            button — out comes a single composite image with every photo placed neatly in its cell.
          </p>
          <p>
            Think of it as a digital photo frame with multiple windows. You give the tool a stack of
            photos and a frame design (the grid), and it gives you back one image with every photo
            slotted into the right window. Nothing is uploaded. Nothing is sent to a server. Every
            pixel of every photo stays inside your browser — perfect for personal photos, client work,
            or sensitive event images.
          </p>

          <h3>Why Use Our Free Image Collage Maker?</h3>
          <p>Here are five reasons people pick our collage tool:</p>
          <ul>
            <li>
              <strong>Four clean grid layouts.</strong> Pick 2×2 (4 cells), 3×3 (9 cells), 2×3 (2 cols
              × 3 rows = 6 cells), or 3×2 (3 cols × 2 rows = 6 cells). Drop as many images as you want —
              the first N fill the grid in order. Remove (×) any thumbnail to drop it, or use "Add more"
              to append new photos without resetting.
            </li>
            <li>
              <strong>Live preview, debounced.</strong> Drag the gap slider (0–20 px), pick a background
              color for gaps and letterbox bars, switch between Contain (letterbox, no crop) and Cover
              (fill cell, crop overflow). The collage redraws live, debounced 200 ms after every change
              — smooth and instant.
            </li>
            <li>
              <strong>Three canvas sizes for social.</strong> Square 1080×1080 (Instagram post),
              Portrait 1080×1350 (Instagram portrait), Landscape 1080×608 (Facebook link thumbnail and
              banner-style images). All three are capped to a 2048 px max side internally to prevent
              out-of-memory errors when compositing many large source images.
            </li>
            <li>
              <strong>100% browser-based and private.</strong> No software to install. No sign up. No
              image is ever uploaded to any server. Every compositing step uses the HTML5 Canvas API
              inside your browser. Object URLs are revoked the moment you remove a thumbnail or reset
              the tool, so memory stays clean.
            </li>
            <li>
              <strong>Free, unlimited, no watermark.</strong> Make as many collages as you want. No
              watermarks on output, no daily limits, no signup, no hidden fees. The tool is free
              forever — and you can download as PNG, JPG, WebP, PDF, or BMP.
            </li>
          </ul>

          <h3>How Image Collage Compositing Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses two built-in browser features: the <strong>HTML5 Canvas
            API</strong> for drawing and the <strong>File API</strong> for loading images. When you
            click Add or change any setting, the tool does four things:
          </p>
          <p>
            First, it computes the cell dimensions from the canvas size, grid layout, and gap. Each
            cell width is <code>(canvasWidth - gap × (cols - 1)) / cols</code>, and each cell height
            is <code>(canvasHeight - gap × (rows - 1)) / rows</code>. Second, it fills the whole
            canvas with the background color so the gaps and any letterbox bars are the right shade.
            Third, for each photo, it computes the draw rectangle inside the cell — Contain mode
            letterboxes the image inside the cell (whole image visible, centered, with bars),
            Cover mode scales the image to fill the cell and crops the overflow (centered).
          </p>
          <p>
            Fourth, the tool draws every image into its computed rectangle on the canvas using the
            canvas 2D drawing API. The whole pipeline is wrapped in try/catch, so a tainted canvas
            (cross-origin image), a decode error, or an out-of-memory condition is silently ignored —
            no crash, no broken page. The redraw is debounced 200 ms after every settings change so
            dragging a slider never spams dozens of redraws per second. All of this happens inside
            your browser; the original photos never leave your device.
          </p>

          <h3>Step-by-Step: Using the Image Collage Maker</h3>
          <p>Follow these five steps to build a clean grid collage:</p>
          <ol>
            <li>
              <strong>Add your images.</strong> Click the drop zone and pick many files, drag a folder
              of images onto the zone, or use the "Add more" button on the right to append more photos
              without resetting. Thumbnails, filenames, and the running total appear in the list. Each
              thumbnail has a numbered badge (1, 2, 3 …) so you can see the placement order at a
              glance.
            </li>
            <li>
              <strong>Pick your grid layout.</strong> Choose 2×2 (4 cells), 3×3 (9 cells), 2×3 (6
              cells), or 3×2 (6 cells). Only the first N photos (where N = cols × rows) are placed in
              the grid — extras stay in the list but are skipped. Click the (×) on any thumbnail to
              remove it from the collage; click and re-add if you want to reorder.
            </li>
            <li>
              <strong>Set gap and background.</strong> Drag the Gap slider from 0 px (touching) to 20
              px (clean white bars). Pick a Background Color with the color picker or type a hex code.
              The gap color is the background color, so a 0 px gap hides the background entirely and a
              10 px gap with white background looks like a polaroid strip.
            </li>
            <li>
              <strong>Choose Contain or Cover, and canvas size.</strong> Contain letterboxes each
              image inside its cell — whole photo visible, bars filling the empty space. Cover fills
              the entire cell with the image — overflow cropped (centered). Pick Square 1080×1080 for
              Instagram posts, Portrait 1080×1350 for Instagram portrait, or Landscape 1080×608 for
              Facebook link thumbnails and banners.
            </li>
            <li>
              <strong>Click Download.</strong> Pick PNG (lossless, transparency), JPG (smallest, best
              for photos), WebP (modern, even smaller), PDF (print), BMP (legacy), or Original
              (matches the first source). The output is one composite image, ready to post, print, or
              share. The footer shows the live output dimensions, grid, and total source size.
            </li>
          </ol>

          <h3>Real-World Examples of Image Collages</h3>
          <p>Here are three real jobs where a collage maker saves hours of work:</p>
          <ul>
            <li>
              <strong>Instagram "best of 9" post.</strong> A travel blogger picks their 9 best sunset
              photos, drops them into the tool, picks 3×3 grid, gap 4 px, background white, Contain
              mode, Square 1080×1080. They download as quality-90 JPG and post to Instagram — one
              image, 9 photos, looks like a curated gallery wall.
            </li>
            <li>
              <strong>Real estate "4 room" listing card.</strong> An agent has 4 listing photos
              (kitchen, bedroom, bathroom, exterior), drops them in, picks 2×2 grid, gap 8 px,
              background white, Cover mode, Landscape 1080×608. They download as PNG and use the
              composite as a Facebook link thumbnail — one image, 4 rooms, click bait that works.
            </li>
            <li>
              <strong>Wedding "6 moments" thank-you card.</strong> A couple picks 6 of their favorite
              wedding photos, drops them in, picks 2×3 grid, gap 6 px, background black, Contain mode,
              Portrait 1080×1350. They download as JPG and send it as a thank-you card to guests —
              elegant, free, and ready in under a minute.
            </li>
          </ul>

          <h3>Who Uses an Image Collage Maker? Industries and Roles</h3>
          <p>Lots of people need to combine many photos into one. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Social media &amp; influencers.</strong> Instagrammers, TikTokers, and
              Pinterest creators use collages for "before/after", "top 9", "outfit of the week", and
              "lookbook" posts. A 3×3 grid of products or moments makes one scroll-stopping image.
            </li>
            <li>
              <strong>E-commerce &amp; marketplaces.</strong> Sellers on Etsy, eBay, and Shopify use
              collages for product group shots — "buy the set", "color options", "what's in the box".
              A 2×2 grid of four angles sells better than four separate photos.
            </li>
            <li>
              <strong>Real estate &amp; rentals.</strong> Agents and Airbnb hosts use 2×2 collages
              for Facebook link thumbnails (Landscape 1080×608 is the perfect size) — one image shows
              kitchen, bedroom, bathroom, and exterior, which doubles click-through.
            </li>
            <li>
              <strong>Wedding &amp; event photographers.</strong> Pros use collages for thank-you
              cards, album cover pages, and "highlight reel" prints. A 2×3 or 3×2 grid of 6 moments
              is a classic layout that prints cleanly on 4×6 or 5×7 photo paper.
            </li>
            <li>
              <strong>Education &amp; design students.</strong> Teachers use collages for student
              work showcases; design students use them for mood boards and contact sheets. The
              Contain/Cover switch lets you keep every pixel of every photo, or crop for a uniform
              tile look — both have their place.
            </li>
          </ul>

          <h3>Image Collage Maker Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about photo collages. Here is what each means:</p>
          <dl>
            <div>
              <dt><strong>Collage</strong></dt>
              <dd>A single image composed of multiple source photos arranged in a grid. The classic
              form is a 2×2 or 3×3 grid, but collages can use any layout — fixed grids are easier to
              read and faster to build than free-form arrangements.</dd>
            </div>
            <div>
              <dt><strong>Grid layout</strong></dt>
              <dd>The number of columns × rows of cells. 2×2 = 4 cells, 3×3 = 9 cells, 2×3 = 6 cells
              (2 cols, 3 rows), 3×2 = 6 cells (3 cols, 2 rows). The tool places the first N source
              images into the grid in order, where N = cols × rows.</dd>
            </div>
            <div>
              <dt><strong>Gap</strong></dt>
              <dd>The empty space (in pixels) between adjacent cells. A 0 px gap means the cells touch
              and the background color is hidden. A 10 px gap with white background looks like a
              polaroid strip with clean white borders between photos.</dd>
            </div>
            <div>
              <dt><strong>Contain vs Cover</strong></dt>
              <dd>Two ways to fit an image into its cell. Contain letterboxes — the whole image is
              visible, centered, with background-colored bars filling any empty space. Cover fills
              the entire cell with the image, scaling until the shorter side matches the cell, then
              cropping the overflow (centered). Use Contain to never lose pixels; Cover for a uniform
              tile look.</dd>
            </div>
            <div>
              <dt><strong>Canvas size</strong></dt>
              <dd>The output dimensions of the final composite image. Square 1080×1080 is Instagram
              post format, Portrait 1080×1350 is Instagram portrait, Landscape 1080×608 is Facebook
              link thumbnail and banner format. All three are capped to 2048 px max side internally
              to prevent out-of-memory errors when compositing many large source images.</dd>
            </div>
            <div>
              <dt><strong>Letterbox</strong></dt>
              <dd>The colored bars that appear when an image is letterboxed inside a cell in Contain
              mode. The bars are the background color, so a 0 px gap with white background and Contain
              mode produces a polaroid-style white border around each photo. The bars fill the empty
              space so the cell stays rectangular.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your collage will look sharp and post-ready:</p>
          <ul>
            <li>
              <strong>Pick the right grid for the photo count.</strong> If you have 4 photos, use 2×2.
              If you have 9, use 3×3. If you have 6, pick 2×3 (portrait) or 3×2 (landscape) based on
              the canvas shape you want. A 2×2 with 3 photos leaves one empty cell — switch to a
              1×3 horizontal strip only if your tool supports it; here, use 2×2 and accept one empty
              cell or add a fourth photo.
            </li>
            <li>
              <strong>Use Cover mode for uniform tiles.</strong> Cover gives every cell the same shape
              and a fully-filled look — perfect for product catalogs, mood boards, and Instagram "best
              of" posts where every tile should look the same. Use Contain when every pixel of every
              photo must be visible (legal documents, screenshots, QR codes).
            </li>
            <li>
              <strong>Match the background color to the platform.</strong> White (or transparent
              PNG) for Instagram, black for wedding and event work, light gray for product shots.
              The gap and letterbox bars all use the background color, so pick once and every bar
              matches.
            </li>
            <li>
              <strong>Keep source photos under 2048 px each.</strong> The tool caps the canvas at 2048
              px max side to prevent out-of-memory errors. If you drop 9 photos each at 4000 px, the
              composite still works because each is scaled to fit its cell — but large sources slow
              down compositing. Pre-resize to ~1500 px per side for faster redraws.
            </li>
            <li>
              <strong>Use PNG for text-heavy collages, JPG for photos.</strong> If your collage has
              sharp text overlays (numbers, captions, logos), PNG preserves every edge cleanly. For
              pure photo collages, quality-85 JPG is 3×–5× smaller with no visible loss — perfect
              for posting to social media where file size matters.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most collage problems:</p>
          <ul>
            <li>
              <strong>Forgetting to reorder before exporting.</strong> The grid fills cells in the
              order shown in the thumbnail list (1, 2, 3 …). If you want a specific photo in the
              top-left cell, remove and re-add it first — or click × on the photos you do not want
              and use "Add more" to put the right photo in first.
            </li>
            <li>
              <strong>Using too many photos for the grid.</strong> A 3×3 grid holds 9 photos. If you
              drop 15, only the first 9 appear — the rest are silently skipped. Either switch to a
              larger mental layout (two 3×3 collages), or trim the list to 9 before exporting.
            </li>
            <li>
              <strong>Picking the wrong canvas size for the platform.</strong> A Square 1080×1080
              collage posted to Facebook link preview gets cropped to landscape. A Landscape
              1080×608 posted to Instagram gets cropped to square. Always pick the canvas size that
              matches the destination platform — Instagram = Square or Portrait, Facebook link =
              Landscape.
            </li>
            <li>
              <strong>Forgetting that Cover crops.</strong> Cover mode fills every cell — which means
              it crops the overflow. If your photo has important detail near an edge (a face, a
              price tag, a horizon), Cover will chop it. Use Contain for those photos, or pre-crop
              them in your camera roll before adding to the collage.
            </li>
          </ul>

          <h3>Image Collage Maker vs Other Layout Tools</h3>
          <p>
            A <strong>desktop photo editor</strong> (Photoshop, GIMP, Affinity Photo) can build any
            collage you can imagine — but you have to create the canvas, place each photo by hand,
            resize, add borders, and export. It is precise and flexible, but slow: 20 minutes for a
            3×3 grid that this tool finishes in 20 seconds.
          </p>
          <p>
            A <strong>browser-based collage maker like ours</strong> is the right choice when you want
            a clean grid fast and you do not need pixel-perfect manual placement. You drop the photos,
            pick a layout, drag a couple of sliders, and click Download — one composite image in
            seconds. The trade-off is that you are limited to the four built-in grid layouts (2×2,
            3×3, 2×3, 3×2) and you cannot move photos around freely inside a cell. Most people use
            this tool for everyday social media and listing collages, and reach for a desktop editor
            only for hero banners, magazine spreads, and client deliverables that need pixel-perfect
            placement.
          </p>

          <h3>Ready to Build Your Image Collage?</h3>
          <p>
            You now know what an image collage maker is, how it works, who uses it, and what mistakes
            to avoid. The next step is to try it yourself. Open the tool above, drop your photos onto
            the upload zone, pick a grid layout, set gap and background, choose Contain or Cover, and
            click Download. In a few seconds you will have a single composite image ready to post,
            print, or share. It is free, private, and runs fully inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the collage maker above ↑</a>
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-collage.webp"
          alt="Free online image collage maker illustration showing multiple photos arranged in a grid collage frame"
          ariaLabel="image-collage illustration"
          eager={false}
        />
      }
    />
  );
}
