'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Grid3x3, AlertTriangle } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { jsPDF } from 'jspdf';

/**
 * Image to Pixel Art Converter — 8 pixel types, 100% browser-based.
 * Pixel types: Classic, Game Boy, NES, 1-bit threshold, Floyd-Steinberg dither,
 * Bayer ordered dither, CGA 4-color, and Palette quantize.
 * All processing uses the HTML5 Canvas API — no server upload, no crash on
 * large images (output capped to 4096px max side for safety on mobile).
 */

type PixelType = 'classic' | 'gameboy' | 'nes' | 'threshold' | 'floyd' | 'bayer' | 'cga' | 'palette';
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

// Short sub-labels for the Output Format boxes
const FORMAT_SHORT: Record<OutFormat, string> = {
  original: 'Keep source',
  png: 'Lossless',
  jpg: 'Smallest',
  webp: 'Modern',
  pdf: 'Document',
  bmp: 'Archive',
};

const FORMATS = ['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const;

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

const PIXEL_TYPES: { key: PixelType; label: string; desc: string }[] = [
  { key: 'classic', label: 'Classic', desc: 'Blocky retro pixels' },
  { key: 'gameboy', label: 'Game Boy', desc: '4-shade DMG green LCD' },
  { key: 'nes', label: 'NES', desc: '16-color Nintendo style' },
  { key: 'threshold', label: '1-bit', desc: 'Pure black & white' },
  { key: 'floyd', label: 'Floyd Dither', desc: 'Error-diffusion B&W' },
  { key: 'bayer', label: 'Bayer Dither', desc: 'Ordered 4×4 halftone' },
  { key: 'cga', label: 'CGA', desc: '4-color retro PC' },
  { key: 'palette', label: 'Palette', desc: 'Reduce to N colors' },
];

// Game Boy DMG palette (4 greens, darkest → lightest)
const GB_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [15, 56, 15],
  [48, 98, 48],
  [139, 172, 15],
  [155, 188, 15],
];

// CGA mode-0 palette: black, cyan, magenta, white
const CGA_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0],
  [85, 255, 255],
  [255, 85, 255],
  [255, 255, 255],
];

// NES-inspired 16-color palette
const NES_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0], [252, 252, 252], [188, 188, 188], [124, 124, 124],
  [228, 56, 56], [228, 92, 16], [228, 124, 24], [228, 200, 88],
  [136, 20, 176], [104, 68, 252], [0, 168, 0], [0, 120, 0],
  [68, 40, 188], [120, 120, 120], [252, 124, 124], [160, 124, 252],
];

// 4×4 Bayer ordered-dither matrix (values 0–15)
const BAYER_4X4: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function nearestPaletteColor(r: number, g: number, b: number, palette: ReadonlyArray<readonly [number, number, number]>): [number, number, number] {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const c = palette[i];
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return [best[0], best[1], best[2]];
}

function quantizeToN(r: number, g: number, b: number, levels: number): [number, number, number] {
  const step = 256 / levels;
  const half = step / 2;
  return [
    Math.min(255, Math.floor(r / step) * step + half),
    Math.min(255, Math.floor(g / step) * step + half),
    Math.min(255, Math.floor(b / step) * step + half),
  ];
}

export default function ImageToPixelClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [pixelSize, setPixelSize] = useState(8);
  const [pixelType, setPixelType] = useState<PixelType>('classic');
  const [threshold, setThreshold] = useState(128);
  const [colorCount, setColorCount] = useState(8);
  const [format, setFormat] = useState<OutFormat>('png');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card is shown instead of silently returning to the dropzone.
  const [loadFailed, setLoadFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // Track the current object URL so it can be revoked on replace / reset / unmount
  const objectUrlRef = useRef<string | null>(null);
  useEffect(() => { objectUrlRef.current = originalUrl; }, [originalUrl]);

  const loadFile = useCallback((file: File) => {
    setErrorMsg(null);
    setLoadFailed(false);
    if (!file.type.startsWith('image/')) {
      setErrorMsg(`${file.name} is not a supported image file. Try JPG, PNG, or WebP.`);
      setLoadFailed(true);
      return;
    }
    if (file.size > 50 * 1024 * 1024) { // 50 MB cap
      setErrorMsg(`${file.name} is larger than 50 MB. Please choose a smaller file.`);
      setLoadFailed(true);
      return;
    }
    // Revoke the previous image's object URL (replace flow)
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (objectUrlRef.current === url) objectUrlRef.current = null;
      imgRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      setResultUrl(null);
      setResultDims(null);
      setErrorMsg('Could not read this image file. It may be corrupt or in an unsupported format. Try JPG or PNG.');
      setLoadFailed(true);
    };
    img.src = url;
  }, []);

  // Revoke the object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    imgRef.current = null;
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
    setErrorMsg(null);
    setLoadFailed(false);
    setPixelSize(8);
    setPixelType('classic');
    setThreshold(128);
    setColorCount(8);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        setErrorMsg(null);
        const ow = originalDims.width;
        const oh = originalDims.height;
        // Cap output to 4096px max side to prevent mobile/tab crashes
        const MAX_OUT = 4096;
        const longest = Math.max(ow, oh);
        const outScale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const outW = Math.max(1, Math.floor(ow * outScale));
        const outH = Math.max(1, Math.floor(oh * outScale));

        const cols = Math.max(1, Math.floor(outW / pixelSize));
        const rows = Math.max(1, Math.floor(outH / pixelSize));

        // Small canvas: draw image averaged down to cols×rows
        const small = document.createElement('canvas');
        small.width = cols;
        small.height = rows;
        const sCtx = small.getContext('2d');
        if (!sCtx) {
          setErrorMsg('Could not process this image. Try a smaller image.');
          return;
        }
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.drawImage(imgRef.current, 0, 0, cols, rows);
        const data = sCtx.getImageData(0, 0, cols, rows);
        const px = data.data;

        // Floyd-Steinberg needs a separate Float32 luminance buffer (error diffusion)
        if (pixelType === 'floyd') {
          const gray = new Float32Array(cols * rows);
          for (let i = 0, j = 0; i < px.length; i += 4, j++) {
            gray[j] = luminance(px[i], px[i + 1], px[i + 2]);
          }
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const idx = y * cols + x;
              const old = gray[idx];
              const nw = old > threshold ? 255 : 0;
              gray[idx] = nw;
              const err = old - nw;
              if (x + 1 < cols) gray[idx + 1] += err * 7 / 16;
              if (y + 1 < rows) {
                if (x > 0) gray[idx + cols - 1] += err * 3 / 16;
                gray[idx + cols] += err * 5 / 16;
                if (x + 1 < cols) gray[idx + cols + 1] += err * 1 / 16;
              }
            }
          }
          for (let i = 0, j = 0; i < px.length; i += 4, j++) {
            const v = gray[j] > threshold ? 255 : 0;
            px[i] = v; px[i + 1] = v; px[i + 2] = v;
          }
        } else {
          // Per-block transformation
          for (let i = 0; i < px.length; i += 4) {
            let r = px[i];
            let g = px[i + 1];
            let b = px[i + 2];
            switch (pixelType) {
              case 'gameboy': {
                const lum = luminance(r, g, b);
                const idx = Math.min(3, Math.max(0, Math.floor((lum / 255) * 4)));
                [r, g, b] = GB_PALETTE[idx];
                break;
              }
              case 'nes': {
                [r, g, b] = nearestPaletteColor(r, g, b, NES_PALETTE);
                break;
              }
              case 'threshold': {
                const lum = luminance(r, g, b);
                const v = lum > threshold ? 255 : 0;
                r = g = b = v;
                break;
              }
              case 'bayer': {
                const cx = (i / 4) % cols;
                const cy = Math.floor((i / 4) / cols);
                const bayerThresh = (BAYER_4X4[cy % 4][cx % 4] / 16) * 255;
                const lum = luminance(r, g, b);
                const v = lum > bayerThresh ? 255 : 0;
                r = g = b = v;
                break;
              }
              case 'cga': {
                [r, g, b] = nearestPaletteColor(r, g, b, CGA_PALETTE);
                break;
              }
              case 'palette': {
                [r, g, b] = quantizeToN(r, g, b, colorCount);
                break;
              }
              case 'classic':
              default:
                // No color change — just blocky upscale
                break;
            }
            px[i] = r;
            px[i + 1] = g;
            px[i + 2] = b;
          }
        }

        sCtx.putImageData(data, 0, 0);

        // Upscale small canvas → output canvas (blocky nearest-neighbor)
        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const oCtx = out.getContext('2d');
        if (!oCtx) {
          setErrorMsg('Could not process this image. Try a smaller image.');
          return;
        }
        // White background for JPG/BMP (no transparency support).
        const needsBg = format === 'jpg' || format === 'bmp';
        if (needsBg) {
          oCtx.fillStyle = '#ffffff';
          oCtx.fillRect(0, 0, outW, outH);
        }
        oCtx.imageSmoothingEnabled = false;
        oCtx.drawImage(small, 0, 0, cols, rows, 0, 0, outW, outH);

        const mime = mimeForFormat(format);
        const quality = (format === 'jpg' || format === 'webp') ? 0.92 : undefined;
        let dataUrl: string;
        try {
          dataUrl = out.toDataURL(mime, quality);
        } catch {
          if (mime === 'image/bmp') {
            dataUrl = out.toDataURL('image/png');
          } else {
            throw new Error('Conversion failed');
          }
        }
        setResultUrl(dataUrl);
        setResultDims({ w: outW, h: outH });
      } catch {
        // Surface canvas failures (tainted canvas, OOM, etc.) as an inline error
        setErrorMsg('Could not pixelate this image. Try a smaller image or larger pixel size.');
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [originalDims, pixelSize, pixelType, threshold, colorCount, format]);

  const handleDownload = useCallback(() => {
    if (loadFailed) return;
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `pixel-${pixelType}-${pixelSize}px`;

    try {
      // Original format — download the actual original file bytes (no re-encoding).
      if (format === 'original' && originalFile) {
        const url = URL.createObjectURL(originalFile);
        const a = document.createElement('a');
        a.href = url;
        a.download = originalFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }

      if (!resultUrl || !resultDims) return;

      // PDF — use jsPDF with the PNG data URL of the processed canvas.
      if (format === 'pdf') {
        const { w, h } = resultDims;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        const filename = `${baseName}-${suffix}.pdf`;
        pdf.save(filename);
        return;
      }

      // PNG / JPG / WebP / BMP — download the data URL directly.
      const isBmpFallback = format === 'bmp' && resultUrl.startsWith('data:image/png');
      const ext = isBmpFallback ? 'png' : extForFormat(format);
      const a = document.createElement('a');
      a.href = resultUrl;
      a.download = `${baseName}-${suffix}.${ext}`;
      a.click();
    } catch {
      // jsPDF / encoding failures must not be silent
      setErrorMsg('Download failed. Please try again, or pick a different format.');
    }
  }, [resultUrl, resultDims, originalFile, pixelType, pixelSize, format, loadFailed]);

  const hasImage = !!originalUrl || loadFailed;
  const showThreshold = pixelType === 'threshold' || pixelType === 'floyd';
  const showColorCount = pixelType === 'palette';
  // Block-count label must mirror the processing math, which caps the output
  // canvas at 4096px on the longest side before computing cols/rows — using
  // raw originalDims showed wrong counts for images larger than 4096px.
  const blockLabel = (() => {
    if (!originalDims) return '';
    const longest = Math.max(originalDims.width, originalDims.height);
    const scale = longest > 4096 ? 4096 / longest : 1;
    const w = Math.max(1, Math.floor(originalDims.width * scale));
    const h = Math.max(1, Math.floor(originalDims.height * scale));
    return `${Math.max(1, Math.floor(w / pixelSize))}×${Math.max(1, Math.floor(h / pixelSize))} blocks`;
  })();

  return (
    <ImageToolShell icon={Grid3x3} title="Image to Pixel Art" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl && format !== 'original' }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Pixel Art" seoDescription="Convert any image to pixel art. 8 pixel styles: Classic, Game Boy DMG, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA 4-color, palette quantize. Live preview, download PNG/JPG/WebP. 100% browser-based, no signup."
      leftPane={loadFailed && !originalUrl && errorMsg ? (
        <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
          <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
          <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
        </div>
      ) : resultUrl ? <img src={resultUrl} alt="Pixel art preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Pixel Style</label>
          <div className="grid grid-cols-2 gap-2">
            {PIXEL_TYPES.map(t => {
              const isActive = pixelType === t.key;
              return (
                <button key={t.key} type="button" onClick={() => setPixelType(t.key)} title={t.desc} aria-pressed={isActive}
                  className={`px-2.5 py-2 rounded-lg text-center transition-all border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}>
                  <span className="text-xs font-bold block leading-tight">{t.label}</span>
                  <span className={`block text-[9px] leading-tight mt-0.5 truncate ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>{t.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Pixel Size</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{pixelSize}px blocks</span>
            <span className="text-[10px] text-muted-foreground">{blockLabel}</span>
          </div>
          <Slider value={[pixelSize]} min={2} max={32} step={1} onValueChange={(v) => setPixelSize(v[0] ?? 8)} />
        </div>

        {showThreshold && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">B&W Threshold</label>
            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{threshold}</span></div>
            <Slider value={[threshold]} min={0} max={255} step={1} onValueChange={(v) => setThreshold(v[0] ?? 128)} />
          </div>
        )}

        {showColorCount && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Color Count</label>
            <div className="grid grid-cols-4 gap-2">
              {[4, 8, 16, 32].map(n => (
                <button key={n} type="button" onClick={() => setColorCount(n)}
                  className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${colorCount === n ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{n}</button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div
            className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1.5 -mx-1 px-1 snap-x"
            style={{ scrollbarWidth: 'thin' }}
            role="listbox"
            aria-label="Output format"
          >
            {FORMATS.map((fmt) => {
              const isActive = format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => setFormat(fmt)}
                  title={FORMAT_DESCRIPTIONS[fmt]}
                  className={`shrink-0 snap-start min-w-[68px] px-3 py-2 rounded-lg text-center transition-all no-underline border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                >
                  <div className="text-xs font-bold leading-tight">{FORMAT_LABELS[fmt]}</div>
                  <div className={`text-[9px] leading-tight mt-0.5 truncate max-w-[92px] ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                    {FORMAT_SHORT[fmt]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl && format !== 'original'} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Grid3x3, title: '8 Pixel Styles', desc: 'Classic, Game Boy DMG, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA 4-color, and palette quantize. Pick a style and see it update live.' },
        { icon: Zap, title: 'Instant Preview', desc: 'Drag the pixel size slider from 2px to 32px. Adjust threshold or color count. The pixel art updates in real time.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All pixelation happens in your browser using the Canvas API. No upload, no signup.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless, best for pixel art), JPG (small), or WebP (modern). No watermark, free forever.' },
      ]}
      faqs={[
        { q: 'Is the pixel art converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Convert as many images as you want.' },
        { q: 'What pixel styles are available?', a: 'Eight styles: Classic blocky pixels, Game Boy 4-green LCD, NES 16-color, 1-bit threshold (pure B&W), Floyd-Steinberg error-diffusion dither, Bayer 4×4 ordered dither, CGA 4-color retro, and Palette quantize (4/8/16/32 colors).' },
        { q: 'What is Floyd-Steinberg dithering?', a: 'A classic error-diffusion algorithm that spreads the quantization error to neighboring pixels, producing a smooth grayscale illusion on a 1-bit black & white image. Used in early printers and displays.' },
        { q: 'Does the image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server.' },
        { q: 'What format can I download?', a: 'PNG (lossless, best for pixel art), JPG (smallest), or WebP (modern). The output keeps the original image dimensions (capped at 4096px on the longest side for very large images to prevent mobile crashes).' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images larger than 4096px on the longest side are scaled down proportionally — the pixel art look is fully preserved.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image to Pixel Art Converter?</h3>
          <p>
            An <strong>image to pixel art converter</strong> is a tool that takes any photo or graphic and rebuilds it from chunky, blocky pixels — the signature look of vintage video games. Instead of manually redrawing every pixel in a sprite editor, you drop your image in, pick an art style, drag a slider, and download a fully pixelated version.
          </p>
          <p>
            Pixel art carries decades of nostalgia. The 4-shade green LCD of the original Game Boy. The 16-color palette of the NES. The 4-color CGA graphics of early PCs. The 1-bit threshold and dithered halftones of early printers and screens. With eight different pixel styles — Classic, Game Boy, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA, and palette quantize — this tool covers every classic pixel art look in one place.
          </p>

          <h3>Why Use Our Free Image to Pixel Art Converter?</h3>
          <p>Here are five reasons people choose this pixel art tool:</p>
          <ul>
            <li>
              <strong>Eight authentic pixel styles.</strong> Classic blocky pixels, Game Boy 4-green DMG LCD, NES 16-color, 1-bit threshold (pure black and white), Floyd-Steinberg error-diffusion dither, Bayer 4×4 ordered dither, CGA 4-color retro, and palette quantize (4/8/16/32 colors). Tap a style and watch the preview update live.
            </li>
            <li>
              <strong>Adjustable block size from 2 to 32px.</strong> Drag the pixel size slider to set how big each pixel block is. A 2px block keeps lots of detail; a 32px block gives you the chunky retro look. The block count updates live so you know exactly how many pixels wide and tall your art will be.
            </li>
            <li>
              <strong>Tunable threshold and color count.</strong> For 1-bit threshold and Floyd-Steinberg styles, slide the B&W threshold from 0 to 255 to pick where dark meets light. For palette quantize, choose 4, 8, 16, or 32 colors to control how much detail survives.
            </li>
            <li>
              <strong>100% browser-based and private.</strong> Your image never leaves your device. All pixelation happens in your browser through the HTML5 Canvas API. No upload, no signup, no server-side processing — your photos stay private.
            </li>
            <li>
              <strong>Six output formats.</strong> Save as PNG (lossless — best for pixel art), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original (keep source format). Pixel art looks best as PNG because the lossless compression preserves sharp edges.
            </li>
          </ul>

          <h3>How Pixel Art Conversion Works: A Simple Explanation</h3>
          <p>
            The tool takes your source image and shrinks it down to a small block grid — typically tens or hundreds of pixels wide — then redraws that grid back up to full size with no smoothing. The shrinking step decides the color of each block; the redraw step makes each block a crisp square of one solid color.
          </p>
          <p>
            The shrinking step uses the Canvas API to average the source pixels into a small grid of <code>cols × rows</code> pixels (where <code>cols = imageWidth / pixelSize</code>). Then each style applies its own color transformation per block: <strong>Classic</strong> keeps the averaged color as-is. <strong>Game Boy</strong> maps the block brightness to one of four DMG-green LCD shades. <strong>NES</strong> finds the nearest of 16 NES palette colors. <strong>1-bit threshold</strong> forces each block to pure black or pure white based on a cutoff. <strong>Floyd-Steinberg</strong> does the same 1-bit conversion but spreads each pixel error to its neighbors, producing the classic dotted halftone look. <strong>Bayer</strong> applies a 4×4 ordered dither matrix. <strong>CGA</strong> maps to four iconic PC colors (black, cyan, magenta, white). <strong>Palette quantize</strong> reduces each RGB channel to N evenly spaced levels.
          </p>
          <p>
            The final step redraws the small block grid up to the original dimensions using nearest-neighbor interpolation (<code>imageSmoothingEnabled = false</code>) — that is what gives each block its sharp, blocky edge. The whole pipeline runs in plain JavaScript inside your browser.
          </p>

          <h3>Step-by-Step: Using the Image to Pixel Art Tool</h3>
          <p>Follow these four steps to pixelate any image:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The original filename and dimensions appear in the info bar.
            </li>
            <li>
              <strong>Pick a pixel style.</strong> Tap Classic for plain blocky pixels, Game Boy for the 4-green LCD look, NES for 16 retro colors, 1-bit for pure black and white, Floyd-Steinberg for dotted dithering, Bayer for ordered halftone, CGA for 4-color retro PC, or Palette for color quantization. The preview updates instantly.
            </li>
            <li>
              <strong>Set the block size and any extra controls.</strong> Drag the pixel size slider from 2 to 32px. For 1-bit and Floyd styles, drag the B&W threshold slider 0 to 255. For palette style, pick 4, 8, 16, or 32 colors. Watch the live preview until you like the look.
            </li>
            <li>
              <strong>Pick a format and download.</strong> Choose PNG (best for pixel art), JPG, WebP, PDF, BMP, or Original. Click Download and the pixel art saves to your device with a name like <code>myphoto-pixel-gameboy-8px.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Pixel Art Conversion</h3>
          <p>Here are three real jobs where a pixel art converter saves serious time:</p>
          <ul>
            <li>
              <strong>Profile picture for a retro gaming account.</strong> A streamer who plays classic games wants their face to match the vibe. They upload a headshot, pick Game Boy, set pixel size to 8px, and get a 4-green DMG-style portrait that looks like it came straight off a 1989 handheld.
            </li>
            <li>
              <strong>Game asset from a stock photo.</strong> An indie developer needs a pixel-art forest background. They upload a stock photo of a forest, pick NES, set pixel size to 12px, and the photo collapses into 16 NES colors at a chunky grid. With a bit of touch-up in a sprite editor, it becomes a usable game background.
            </li>
            <li>
              <strong>Print-ready black-and-white logo.</strong> A small business wants a halftoned version of their logo for one-color screen printing. They upload the logo, pick Bayer dither, set pixel size to 4px, and get a clean 1-bit halftone ready for the printer.
            </li>
          </ul>

          <h3>Who Uses an Image to Pixel Art Converter? Industries and Roles</h3>
          <p>Lots of people reach for a pixel art converter. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Indie game developers.</strong> Convert stock photos or concept art into usable pixel-art game assets — backgrounds, textures, and character placeholders in a retro style.
            </li>
            <li>
              <strong>Streamers and content creators.</strong> Retro-style avatars, profile pictures, and channel banners that match a classic-gaming aesthetic.
            </li>
            <li>
              <strong>Designers and illustrators.</strong> Concept exploration: see how a photo or graphic looks in a pixel-art style before redrawing it by hand. The pixelated version is often a strong starting point.
            </li>
            <li>
              <strong>Print and apparel makers.</strong> One-color screen prints, T-shirt graphics, and stickers that need a halftone or dithered look (Bayer and Floyd-Steinberg are perfect for this).
            </li>
            <li>
              <strong>Educators and hobbyists.</strong> Teach pixel art concepts, dithering algorithms, and color quantization with real examples on real images. The eight styles cover almost every classic technique.
            </li>
          </ul>

          <h3>Image to Pixel Art Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about pixel art. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Pixel Size (Block Size)</strong></dt>
              <dd>The width and height in pixels of each chunky block in the output. A pixel size of 8 means every block is an 8×8 square of the original image averaged down to one color. Smaller blocks keep more detail; bigger blocks look chunkier.</dd>
            </div>
            <div>
              <dt><strong>Dithering</strong></dt>
              <dd>A technique for simulating more colors or shades than the palette actually has by scattering pixels of different colors next to each other. Floyd-Steinberg and Bayer are two classic dithering algorithms; both turn grayscale photos into believable black-and-white halftones.</dd>
            </div>
            <div>
              <dt><strong>Floyd-Steinberg Dither</strong></dt>
              <dd>An error-diffusion dithering algorithm that pushes each pixel quantization error to its right, bottom-left, bottom, and bottom-right neighbors (in a 7/16, 3/16, 5/16, 1/16 split). Produces an organic, scattered dot pattern.</dd>
            </div>
            <div>
              <dt><strong>Bayer Ordered Dither</strong></dt>
              <dd>A dithering algorithm that uses a fixed 4×4 threshold matrix. Each pixel is forced black or white based on its brightness compared to the matrix value at its position. Produces a regular, crosshatch-style halftone pattern.</dd>
            </div>
            <div>
              <dt><strong>Palette</strong></dt>
              <dd>The fixed list of colors a pixel style can use. Game Boy has 4 greens, NES has 16, CGA has 4, and Palette mode lets you choose 4, 8, 16, or 32 evenly spaced colors.</dd>
            </div>
            <div>
              <dt><strong>Nearest-Neighbor Upscale</strong></dt>
              <dd>The final step where the small block grid is redrawn at full size with no smoothing. Each block becomes a crisp square of one solid color, giving pixel art its signature blocky look.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your pixel art will look authentic and intentional:</p>
          <ul>
            <li>
              <strong>Match the style to the era.</strong> Going for a 1989 Game Boy vibe? Use Game Boy. A 1985 NES look? Use NES. An early-80s PC feel? Use CGA. A print-ready halftone? Use Bayer. Picking the right style does 80% of the work.
            </li>
            <li>
              <strong>Pick the right block size.</strong> For portraits and detailed photos, 4 to 8px blocks preserve recognizable detail. For chunky retro game art, 12 to 16px feels right. For extreme minimalism, try 20 to 32px.
            </li>
            <li>
              <strong>Tune the threshold for 1-bit styles.</strong> With threshold and Floyd-Steinberg, the B&W cutoff slider decides what becomes black and what becomes white. Start at 128 (the midpoint) and nudge up if the image is too bright, down if too dark.
            </li>
            <li>
              <strong>Use PNG for pixel art.</strong> PNG is lossless and keeps the sharp block edges crisp. JPG compression adds artifacts around block boundaries that ruin the look. WebP works too, but PNG is the safe default.
            </li>
            <li>
              <strong>Start with high-contrast source images.</strong> Pixel art thrives on clear shapes and bold colors. If your source photo is muddy or busy, the pixelated result will be too. Pick images with strong subject separation for the cleanest pixel art.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most pixel art problems:</p>
          <ul>
            <li>
              <strong>Using too small a block size.</strong> A 2px block barely pixelates — the result looks like a slightly soft photo, not pixel art. If you want the chunky retro look, push the slider to at least 6 to 8px.
            </li>
            <li>
              <strong>Picking the wrong style for the source.</strong> CGA 4 harsh colors (black, cyan, magenta, white) look terrible on a soft portrait — use Game Boy or NES instead. Threshold and Floyd styles only make sense when you want pure black and white.
            </li>
            <li>
              <strong>Saving pixel art as JPG.</strong> JPG compression blurs the sharp edges between blocks, which destroys the pixel art look. Always save pixel art as PNG (or WebP at high quality).
            </li>
            <li>
              <strong>Forgetting that 1-bit threshold is harsh.</strong> Pure black and white with no dithering (the threshold style) is very high-contrast and loses most detail. If your photo looks too stark, switch to Floyd-Steinberg — the dithering brings back the illusion of grayscale.
            </li>
          </ul>

          <h3>Image to Pixel Art vs Other Retro Effects</h3>
          <p>
            A <strong>black and white converter</strong> turns images into grayscale or 1-bit threshold output — but it does not rebuild the image from chunky blocks. The result is a softened photo, not pixel art. Pixel art is a stronger, more stylized look that references the limited displays of vintage hardware.
          </p>
          <p>
            A <strong>manual sprite editor</strong> like Aseprite gives you total pixel-by-pixel control with layers, palettes, and animation tools. The trade-off is that you draw everything by hand — which is slow if you just want to see what a photo looks like as Game Boy pixel art. Use a sprite editor when you want to draw or refine pixel art from scratch; use this converter when you want to pixelate an existing image in seconds. Most pixel artists use both: the converter to generate a starting point, then the sprite editor to clean it up.
          </p>

          <h3>Ready to Pixelate Your Images?</h3>
          <p>
            You now know what an image to pixel art converter is, how each of the eight styles works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, pick a pixel style, drag the size slider, and click Download. In a few seconds you will have a fully pixelated image ready to use. It is free, private, and runs entirely inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the pixel art tool above ↑</a>
          </p>
        </>
      )}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-to-pixel.webp"
          alt="Free online pixel art converter illustration showing a photo transforming into large pixel blocks"
          ariaLabel="image-to-pixel illustration"
          eager={false}
        />
      }
    />
  );
}
