'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Layers, Download, Zap, Shield, Star, AlertTriangle,
  X, Plus,
} from '@/components/shared/sprite-icons';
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
 *    caught and surfaced inline so the page never crashes.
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

// The background hex comes from a free-text input (user can be mid-typing).
// An invalid CSS color is silently ignored by canvas fillStyle, which would
// leave the canvas BLACK on first render — so fall back to the documented
// default (#ffffff) whenever the string is not a valid hex color.
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
function safeBgColor(c: string): string {
  return HEX_COLOR_RE.test(c) ? c : '#ffffff';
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card/box is shown instead of silently doing nothing.
  const [loadFailed, setLoadFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Always-mounted input for "Add more" (post-upload the shell's dropzone
  // input is unmounted, so we keep our own).
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  // Cache of decoded HTMLImageElement per item id
  const imgCacheRef = useImageCache();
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
      imgCacheRef.current.set(id, img);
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
  }, [imgCacheRef]);
  // Dashboard carry-over: adopt an image the user brought from another image
  // tool (arrived via the sidebar rail — imgDash flag set) into the list.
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
    setErrorMsg(null);
    setLoadFailed(false);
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
        setErrorMsg(null);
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
        if (!ctx) {
          setErrorMsg('Could not render the combined image. Try fewer or smaller images.');
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Fill background (covers entire canvas — transparent PNGs get a solid bg,
        // and the gap between images is the chosen color).
        ctx.fillStyle = safeBgColor(bgColor);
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
        // Surface canvas failures (tainted canvas, OOM, etc.) as an inline error
        setErrorMsg('Could not combine these images. Try fewer or smaller images.');
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [images, layout, gap, bgColor, align, normalize, format, imgCacheRef]);

  // ─── Download ───────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (loadFailed) return;
    const baseName = `combined-${layout}-${images.length}images`;

    try {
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
    } catch {
      // jsPDF / encoding failures must not be silent
      setErrorMsg('Download failed. Please try again, or pick a different format.');
    }
  }, [resultUrl, resultDims, format, layout, images, loadFailed]);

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

  const hasImage = images.length > 0 || loadFailed;

  const normalizeLabel =
    layout === 'horizontal' ? 'Normalize heights' : 'Normalize widths';
  const alignLabels =
    layout === 'horizontal'
      ? { start: 'Top', center: 'Middle', end: 'Bottom' }
      : { start: 'Left', center: 'Center', end: 'Right' };

  return (
    <ImageToolShell
      icon={Layers}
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
        loadFailed && images.length === 0 && errorMsg ? (
          <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
            <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
          </div>
        ) : resultUrl ? (
          <img
            src={resultUrl}
            alt="Combined image preview"
            className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
          />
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
          </div>

          {/* Layout Mode */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
                  <span className="text-xs font-bold block leading-tight">{s.l}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Gap slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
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
          </div>

          {/* Background color */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
          </div>

          {/* Alignment */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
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
                  className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                    align === s.k
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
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
              </span>
            </label>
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
              disabled={!resultUrl}
              className="w-full h-11 font-semibold"
            >
              <Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground text-center">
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
          a: 'To keep the tool fast and crash-free on phones and tablets. If the combined output exceeds 4096px on its longest side, the entire composition is scaled down proportionally — the stitch result is fully preserved. Canvas processing is wrapped in try/catch so any error is surfaced to you inline.',
        },
      ]}
      guideContent={<>
        <h3>What Is an Image Combiner?</h3>
        <p>
          An <strong>image combiner</strong> is a tool that takes two or more images and stitches
          them into a single picture. You can lay them out side by side in a single horizontal
          row, or stack them vertically into one column. Instead of pasting each image into
          Photoshop by hand, you drop them all in here, pick the layout, drag a gap slider, and
          download one combined PNG, JPG, or WebP.
        </p>
        <p>
          Think of it as glue for images. You give the tool a pile of photos, choose how they
          should line up, and it builds one new image with a gap, background color, and
          alignment you control. Nothing is uploaded. Nothing is sent to a server. Every stitch
          is computed inside your browser using the HTML5 Canvas API.
        </p>

        <h3>Why Use Our Free Image Combiner?</h3>
        <p>Here are five reasons people pick our tool:</p>
        <ul>
          <li>
            <strong>Two clean layouts.</strong> Pick Horizontal to stitch images side by side in
            a single row, or Vertical to stack them into one column. The output width (horizontal)
            or height (vertical) is the sum of every image dimension plus the gaps between them.
          </li>
          <li>
            <strong>Gap, color, and alignment.</strong> Drag the gap slider from 0 to 50 px to
            add space between images. Pick a background color that fills the gap and sits behind
            transparent PNGs. Align images on the cross-axis (start / center / end) so they line
            up evenly even when sizes differ.
          </li>
          <li>
            <strong>Normalize heights or widths.</strong> Turn on Normalize to scale every image
            (preserving its aspect ratio) to match the height (horizontal) or width (vertical) of
            the first image. The result is a perfectly even row or column with no jagged edges.
          </li>
          <li>
            <strong>100% browser-based.</strong> No software to install. No sign-up. No image is
            ever uploaded to a server. Every stitch happens inside your browser using the HTML5
            Canvas API — perfect for sensitive or private photos.
          </li>
          <li>
            <strong>Free and unlimited.</strong> Combine as many images as you want. No watermarks.
            No daily limits. No hidden fees. The tool is free forever for everyone.
          </li>
        </ul>

        <h3>How Image Stitching Works: A Simple Explanation</h3>
        <p>
          Behind the screen, the tool uses one core browser feature — the <strong>HTML5 Canvas
          API</strong>. When you drop images in and pick a layout, the tool does four things:
        </p>
        <p>
          First, it loads every image into memory and reads each one&apos;s width and height.
          Second, it computes the output canvas dimensions: for horizontal layout, width = sum of
          image widths + gap·(n−1), height = max image height (or the height of the first image
          if Normalize is on, with every image scaled to that height preserving aspect ratio).
          For vertical layout it swaps width and height. Third, it creates the output canvas,
          fills it with your chosen background color, and draws each image at its computed
          position with the alignment offset on the cross-axis. Fourth, it caps the canvas to
          4096 px on its longest side for mobile safety — if the combined result is larger, the
          whole thing is scaled down proportionally.
        </p>
        <p>
          All of this happens inside your browser. The original images never leave your device.
          That means your family photos, client work, or anything sensitive stays completely
          private — perfect for before/after comparisons, contact sheets, and creative collages.
        </p>

        <h3>Step-by-Step: Using the Image Combiner</h3>
        <p>Follow these five steps to stitch multiple images into one:</p>
        <ol>
          <li>
            <strong>Add your images.</strong> Click the drop zone and pick many files, drag a
            folder of images onto the zone, or multi-select in the file picker. Thumbnails,
            filenames, and the image order appear in the thumbnail grid below.
          </li>
          <li>
            <strong>Reorder and prune.</strong> The order in the grid is the order in the stitch.
            Use the × button on any thumbnail to remove an image. Use the &quot;Add more&quot;
            button to append additional images after the initial selection.
          </li>
          <li>
            <strong>Pick a layout.</strong> Choose Horizontal (side by side) or Vertical
            (stacked). The output preview on the left updates with a 200 ms debounce so you can
            switch back and forth to compare.
          </li>
          <li>
            <strong>Set gap, color, alignment, normalize.</strong> Drag the gap slider from 0 to
            50 px. Pick a background color (defaults to white) that fills the gap and sits behind
            transparent PNGs. Pick Top / Middle / Bottom alignment for horizontal, or Left /
            Center / Right for vertical. Toggle Normalize on for an evenly matched row or column.
          </li>
          <li>
            <strong>Choose format and download.</strong> Pick PNG (lossless, transparency), JPG
            (smallest), or WebP (modern). Click Download and the combined image is saved with a
            filename like <code>combined.png</code>. No watermark, no signup, no fee.
          </li>
        </ol>

        <h3>Real-World Examples of Combining Images</h3>
        <p>Here are three real jobs where an image combiner saves hours:</p>
        <ul>
          <li>
            <strong>Before/after comparison for a contractor.</strong> A remodeler photographs a
            kitchen before and after the work. They drop both photos into the tool, pick
            Horizontal, set gap to 10 px with white background, and download as PNG. The result
            is one image showing both kitchens side by side — perfect for the project portfolio.
          </li>
          <li>
            <strong>Four-panel comic strip.</strong> A hobbyist illustrator has four PNG panels.
            They drop all four into the tool, pick Vertical with gap 4 px, turn on Normalize so
            every panel matches the first panel&apos;s width, and download as WebP. The result is
            a clean stacked comic ready to post on social media.
          </li>
          <li>
            <strong>Product photo grid for an e-commerce listing.</strong> A small seller has
            5 product photos at slightly different sizes. They drop all five in, pick Horizontal,
            turn on Normalize so every photo matches the first photo&apos;s height, set gap to
            20 px, and download as JPG. The result is a single banner image for the marketplace
            listing.
          </li>
        </ul>

        <h3>Who Uses an Image Combiner? Industries and Roles</h3>
        <p>Lots of people need to stitch images into one. Here are five common groups:</p>
        <ul>
          <li>
            <strong>Photographers &amp; retouchers.</strong> Photographers build before/after
            comparisons for client galleries, before-and-after sliders, and Instagram carousels.
            Side-by-side stitches are the standard format for portfolio pieces.
          </li>
          <li>
            <strong>E-commerce &amp; product photographers.</strong> Sellers stitch multiple
            product angles into a single banner image for marketplace listings where layout
            space is limited. Normalize heights keeps every shot even.
          </li>
          <li>
            <strong>Designers &amp; illustrators.</strong> Designers build mood boards, contact
            sheets, and storyboard panels. Vertical stacks of concept frames or color variations
            are easy to share with clients and pin to design walls.
          </li>
          <li>
            <strong>Marketers &amp; social media managers.</strong> Marketers build multi-image
            headers for blog posts, side-by-side competitor comparisons, and stacked product
            feature shots for Facebook link previews. One image is easier to share than many.
          </li>
          <li>
            <strong>Students &amp; teachers.</strong> Students stitch screenshots of a process
            into one image for assignments. Teachers combine diagrams side by side for handouts.
            One combined image beats attaching five separate files.
          </li>
        </ul>

        <h3>Image Combiner Glossary: Key Terms Explained</h3>
        <p>These six words show up a lot when people talk about stitching images. Here is what each one means:</p>
        <dl>
          <div>
            <dt><strong>Horizontal Layout</strong></dt>
            <dd>Stitching images side by side in a single row. Output width = sum of all image
            widths plus gaps. Output height = tallest image (or the first image&apos;s height if
            Normalize is on).</dd>
          </div>
          <div>
            <dt><strong>Vertical Layout</strong></dt>
            <dd>Stacking images into a single column. Output height = sum of all image heights
            plus gaps. Output width = widest image (or the first image&apos;s width if Normalize
            is on).</dd>
          </div>
          <div>
            <dt><strong>Gap</strong></dt>
            <dd>The space between images, measured in pixels (0–50). The gap is filled with the
            background color. Zero gap means images touch edge-to-edge with no separation.</dd>
          </div>
          <div>
            <dt><strong>Background Color</strong></dt>
            <dd>The color that fills the entire output canvas — it appears in the gap between
            images and behind transparent regions of PNGs. Default is white (#ffffff) so
            transparent PNGs render cleanly instead of as black.</dd>
          </div>
          <div>
            <dt><strong>Normalize</strong></dt>
            <dd>When on, every image is scaled (preserving its aspect ratio) to match the height
            (horizontal layout) or width (vertical layout) of the first image. Produces an evenly
            aligned row or column with no jagged edges.</dd>
          </div>
          <div>
            <dt><strong>Alignment</strong></dt>
            <dd>The cross-axis position of each image within the combined frame. For horizontal
            layout this is the vertical position (Top / Middle / Bottom). For vertical layout
            this is the horizontal position (Left / Center / Right).</dd>
          </div>
        </dl>

        <h3>Tips for Getting the Best Results</h3>
        <p>Follow these five tips and your combined images will look clean and load fast:</p>
        <ul>
          <li>
            <strong>Use Normalize when sizes differ.</strong> Different photo heights (or
            widths) make a row look ragged. Turning on Normalize scales every image to match the
            first one, producing an evenly aligned row or column with no jagged edges.
          </li>
          <li>
            <strong>Pick a background color that fits.</strong> White is the default and works
            for almost everything. For dark product shots or moody photography, try a black
            background to make the images pop. For social graphics, pick a brand color.
          </li>
          <li>
            <strong>Set the gap to match the format.</strong> 0 px gap looks like one continuous
            image (great for panoramas). 4–10 px is a clean separation for comic panels. 20–40 px
            looks like a magazine grid layout. Choose based on the look you want.
          </li>
          <li>
            <strong>Save as PNG for screenshots, JPG for photos.</strong> PNG preserves sharp
            edges in screenshots and UI mockups. JPG is much smaller for photos and is the
            safest choice when you do not need transparency. WebP is even smaller and works on
            all modern browsers.
          </li>
          <li>
            <strong>Keep total output under 4096 px.</strong> The output canvas is capped at 4096
            px on its longest side for mobile safety. If you stitch 10 wide images side by side,
            the result will be scaled down. Plan your stitch so the final image stays within
            that cap for the crispest result.
          </li>
        </ul>

        <h3>Common Mistakes to Avoid</h3>
        <p>These four mistakes cause most image-combining problems:</p>
        <ul>
          <li>
            <strong>Forgetting to normalize mismatched sizes.</strong> If your images are all
            different heights in a horizontal row, the result looks jagged and unprofessional.
            Always turn on Normalize when sizes vary — it produces an even row or column.
          </li>
          <li>
            <strong>Leaving transparent PNGs on default.</strong> Transparent regions of PNGs
            would render as black on a transparent canvas. Our tool fills the background with
            your chosen color first, but if you actually want a specific background, set it
            explicitly before downloading.
          </li>
          <li>
            <strong>Setting the gap too large.</strong> A 50 px gap on small thumbnails looks
            overwhelming and eats the output dimensions. Match the gap to the image size — small
            thumbnails want 2–8 px, large photos can take 20–40 px comfortably.
          </li>
          <li>
            <strong>Not checking the output dimensions.</strong> Side-by-side stitching grows
            the output width fast. Ten 1200 px images side by side = 12,000 px — which the tool
            will scale down to 4096 px. Plan your stitch so the final result fits the cap.
          </li>
        </ul>

        <h3>Image Combiner vs Other Stitching Tools</h3>
        <p>
          A <strong>desktop image editor</strong> like Photoshop or GIMP gives you full control
          over every layer, mask, and effect. The trade-off is a paid install, a learning curve,
          and tedious manual placement of each image. Our browser tool trades that control for
          speed and privacy — drop images, pick a layout, download the stitch in seconds with no
          install and no upload.
        </p>
        <p>
          A <strong>collage maker</strong> app like Canva or PicMonkey offers templates with
          decorative frames, stickers, and text. The trade-off is account signup, watermarks on
          the free tier, and limited free exports. Our tool runs the Canvas API locally in your
          browser — instant, private, and free with no daily limit. Use collage makers when you
          need decorated layouts with text and frames; use our tool when you want a clean,
          no-frills stitch of images with full control over gap, alignment, and background.
        </p>

        <h3>Ready to Combine Your Images?</h3>
        <p>
          You now know what an image combiner is, how the Canvas API stitches images inside your
          browser, who uses it, and what mistakes to avoid. The next step is to try it yourself.
          Open the tool above, drop your images onto the upload zone, pick horizontal or
          vertical layout, set the gap and background, and click Download. In a few seconds you
          will have a single combined PNG, JPG, or WebP that looks exactly the way you want.
          Free, private, and 100% inside your browser.
        </p>
        <p>
          <a href="#tool">Jump back to the image combiner above ↑</a>
        </p>
      </>}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-combiner.webp"
          alt="Free online image combiner illustration showing two photos joining side by side into one wide frame"
          ariaLabel="image-combiner illustration"
          eager={false}
        />
      }
    />
  );
}
