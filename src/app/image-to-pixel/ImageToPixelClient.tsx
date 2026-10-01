'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Grid3x3 } from 'lucide-react';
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
    };
    img.src = url;
  }, []);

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
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setResultUrl(null);
    setResultDims(null);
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
        if (!sCtx) return;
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
        if (!oCtx) return;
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
        // Guard: any canvas error → silently ignore (no crash)
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [originalDims, pixelSize, pixelType, threshold, colorCount, format]);

  const handleDownload = useCallback(() => {
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `pixel-${pixelType}-${pixelSize}px`;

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
  }, [resultUrl, resultDims, originalFile, pixelType, pixelSize, format]);

  const hasImage = !!originalUrl;
  const showThreshold = pixelType === 'threshold' || pixelType === 'floyd';
  const showColorCount = pixelType === 'palette';

  return (
    <ImageToolShell title="Image to Pixel Art" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Pixel Art" seoDescription="Convert any image to pixel art. 8 pixel styles: Classic, Game Boy DMG, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA 4-color, palette quantize. Live preview, download PNG/JPG/WebP. 100% browser-based, no signup."
      leftPane={resultUrl ? <img src={resultUrl} alt="Pixel art preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Pixel Style</label>
          <div className="grid grid-cols-2 gap-2">
            {PIXEL_TYPES.map(t => (
              <button key={t.key} type="button" onClick={() => setPixelType(t.key)} title={t.desc}
                className={`px-2 py-2 rounded-md text-left transition-all border ${pixelType === t.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}>
                <span className="text-[11px] font-bold block leading-tight">{t.label}</span>
                <span className={`text-[9px] block leading-tight mt-0.5 ${pixelType === t.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>{t.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Pixel Size</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{pixelSize}px blocks</span>
            <span className="text-[10px] text-muted-foreground">{originalDims ? `${Math.max(1, Math.floor(originalDims.width / pixelSize))}×${Math.max(1, Math.floor(originalDims.height / pixelSize))} blocks` : ''}</span>
          </div>
          <Slider value={[pixelSize]} min={2} max={32} step={1} onValueChange={(v) => setPixelSize(v[0] ?? 8)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>2px (fine)</span><span>32px (chunky)</span></div>
        </div>

        {showThreshold && (
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">B&W Threshold</label>
            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{threshold}</span><span className="text-[10px] text-muted-foreground">0 = all white · 255 = all black</span></div>
            <Slider value={[threshold]} min={0} max={255} step={1} onValueChange={(v) => setThreshold(v[0] ?? 128)} />
          </div>
        )}

        {showColorCount && (
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Color Count</label>
            <div className="grid grid-cols-4 gap-2">
              {[4, 8, 16, 32].map(n => (
                <button key={n} type="button" onClick={() => setColorCount(n)}
                  className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${colorCount === n ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{n}</button>
              ))}
            </div>
            <p className="mt-1 text-[9px] text-muted-foreground/70">Fewer colors = more retro posterized look</p>
          </div>
        )}

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
            ))}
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
    />
  );
}
