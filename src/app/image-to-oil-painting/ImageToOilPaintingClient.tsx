'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Globe, Brush, Droplets, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { type OutputFormat, FORMAT_LABELS, ALL_FORMATS, downloadCanvasAsFormat, formatNeedsBg } from '@/lib/image-formats';

type PaintingStyle = 'oil' | 'watercolor' | 'impasto';

type StyleOption = {
  value: PaintingStyle;
  label: string;
  icon: typeof Brush;
  blurb: string;
};

const STYLE_OPTIONS: StyleOption[] = [
  { value: 'oil', label: 'Oil', icon: Brush, blurb: 'Kuwahara — smooth color blocks with preserved edges.' },
  { value: 'watercolor', label: 'Watercolor', icon: Droplets, blurb: 'Soft box blur + reduced saturation for a washy look.' },
  { value: 'impasto', label: 'Impasto', icon: Layers, blurb: 'Heavier Kuwahara + canvas grain overlay.' },
];

/**
 * Oil / Kuwahara-style painterly effect.
 * For each pixel, scan the (2*radius+1)² neighborhood, bucket neighbors by
 * brightness into `levels` bins, and average the bucket closest to the center
 * pixel's luminance. Produces smooth color regions with preserved edges.
 */
function applyOilKuwahara(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  const levels = 8;
  const result = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const px = (i / 4) % width;
    const py = Math.floor(i / 4 / width);
    const centerLum = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255;
    const intensityBin = Math.floor(centerLum * levels) / levels;
    let bestR = 0, bestG = 0, bestB = 0, bestCount = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const y = py + dy;
      if (y < 0 || y >= height) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const x = px + dx;
        if (x < 0 || x >= width) continue;
        const idx = (y * width + x) * 4;
        const bin = Math.floor(
          ((pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114) / 255) * levels,
        ) / levels;
        if (Math.abs(bin - intensityBin) < 0.05) {
          bestR += pixels[idx];
          bestG += pixels[idx + 1];
          bestB += pixels[idx + 2];
          bestCount++;
        }
      }
    }
    if (bestCount > 0) {
      result[i] = bestR / bestCount;
      result[i + 1] = bestG / bestCount;
      result[i + 2] = bestB / bestCount;
      result[i + 3] = 255;
    } else {
      result[i] = pixels[i];
      result[i + 1] = pixels[i + 1];
      result[i + 2] = pixels[i + 2];
      result[i + 3] = 255;
    }
  }
  return result;
}

/**
 * Watercolor: separable box blur (horizontal then vertical) with the given
 * radius, then multiply each pixel's saturation by 0.7 using the fast
 * luminance-lerp approximation.
 */
function applyWatercolor(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  const window = 2 * radius + 1;
  const tmp = new Float32Array(src.length); // horizontal-blurred RGBA (floats for accuracy)
  const out = new Uint8ClampedArray(src.length);

  // Horizontal pass: average each row over a (2r+1) window, edges clamped.
  for (let y = 0; y < height; y++) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let dx = -radius; dx <= radius; dx++) {
        const sx = x + dx < 0 ? 0 : x + dx >= width ? width - 1 : x + dx;
        const idx = rowOff + sx * 4;
        r += src[idx];
        g += src[idx + 1];
        b += src[idx + 2];
      }
      const o = rowOff + x * 4;
      tmp[o] = r / window;
      tmp[o + 1] = g / window;
      tmp[o + 2] = b / window;
      tmp[o + 3] = 255;
    }
  }

  // Vertical pass over `tmp` + saturation reduction (×0.7 via luminance lerp).
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      let r = 0, g = 0, b = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const sy = y + dy < 0 ? 0 : y + dy >= height ? height - 1 : y + dy;
        const idx = (sy * width + x) * 4;
        r += tmp[idx];
        g += tmp[idx + 1];
        b += tmp[idx + 2];
      }
      let pr = r / window;
      let pg = g / window;
      let pb = b / window;
      // Reduce saturation to 70% using fast approximation:
      //   gray = luminance; channel = gray + (channel - gray) * 0.7
      const gray = pr * 0.299 + pg * 0.587 + pb * 0.114;
      pr = gray + (pr - gray) * 0.7;
      pg = gray + (pg - gray) * 0.7;
      pb = gray + (pb - gray) * 0.7;
      const o = (y * width + x) * 4;
      out[o] = pr;
      out[o + 1] = pg;
      out[o + 2] = pb;
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * Impasto: take the oil/Kuwahara result and add a subtle canvas grain overlay
 * by perturbing each channel with a small random noise (±15 per channel).
 */
function applyImpastoGrain(oilResult: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(oilResult.length);
  for (let i = 0; i < oilResult.length; i += 4) {
    const noise = (Math.random() - 0.5) * 30; // ±15
    out[i] = oilResult[i] + noise;
    out[i + 1] = oilResult[i + 1] + noise;
    out[i + 2] = oilResult[i + 2] + noise;
    out[i + 3] = 255;
  }
  return out;
}

export default function ImageToOilPaintingClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [style, setStyle] = useState<PaintingStyle>('oil');
  const [brushSize, setBrushSize] = useState(8);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<OutputFormat>('original');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return;
    const url = URL.createObjectURL(file);
    setOriginalUrl(url); setOriginalFile(file);
    const img = new Image();
    img.onload = () => { setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight }); imgRef.current = img; };
    img.src = url;
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null);
    setStyle('oil'); setBrushSize(8); setFormat('original');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        // Working-canvas cap: Oil/Impasto 800px (Kuwahara is O(w*h*r²)),
        // Watercolor 1200px (separable box blur is fast).
        const cap = style === 'watercolor' ? 1200 : 800;
        const w = Math.min(originalDims.width, cap);
        const h = Math.round((originalDims.height / originalDims.width) * w);
        if (w <= 0 || h <= 0) return;

        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(imgRef.current, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const pixels = data.data;
        const radius = Math.max(1, Math.round(brushSize));

        let result: Uint8ClampedArray;
        if (style === 'watercolor') {
          result = applyWatercolor(pixels, w, h, radius);
        } else if (style === 'impasto') {
          const oilResult = applyOilKuwahara(pixels, w, h, radius);
          result = applyImpastoGrain(oilResult);
        } else {
          result = applyOilKuwahara(pixels, w, h, radius);
        }

        // Cap output canvas to 4096px max side (preserving aspect ratio).
        let outW = originalDims.width;
        let outH = originalDims.height;
        const maxSide = 4096;
        if (Math.max(outW, outH) > maxSide) {
          const scale = maxSide / Math.max(outW, outH);
          outW = Math.max(1, Math.round(outW * scale));
          outH = Math.max(1, Math.round(outH * scale));
        }

        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW; outCanvas.height = outH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) return;
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = w; smallCanvas.height = h;
        const smallCtx = smallCanvas.getContext('2d');
        if (!smallCtx) return;
        smallCtx.putImageData(new ImageData(result, w, h), 0, 0);
        const needsBg = formatNeedsBg(format);
        if (needsBg) {
          outCtx.fillStyle = '#ffffff';
          outCtx.fillRect(0, 0, outW, outH);
        }
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = 'high';
        outCtx.drawImage(smallCanvas, 0, 0, outW, outH);
        const mime = format === 'png' ? 'image/png'
          : format === 'jpg' ? 'image/jpeg'
          : format === 'webp' ? 'image/webp'
          : format === 'bmp' ? 'image/bmp'
          : 'image/png'; // for original/pdf preview
        const quality = (format === 'png' || format === 'bmp') ? undefined : 0.92;
        setResultUrl(outCanvas.toDataURL(mime, quality));
      } catch (err) {
        // Never crash the page — just log and bail out.
        console.error('Image to painting processing failed:', err);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [originalDims, brushSize, format, style]);

  const handleDownload = useCallback(() => {
    if (!resultUrl || !imgRef.current) return;
    // For original: download the original file directly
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
    // For PDF/BMP: use shared download utility (renders to a fresh canvas first)
    if (format === 'pdf' || format === 'bmp') {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        if (formatNeedsBg(format)) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        downloadCanvasAsFormat(canvas, format, originalFile?.name?.replace(/\.[^.]+$/, '') || 'image', originalFile, originalFile?.type || null);
      };
      img.src = resultUrl;
      return;
    }
    // For PNG/JPG/WebP: direct data URL download
    const a = document.createElement('a');
    a.href = resultUrl;
    const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
    a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-${style}-painting.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resultUrl, originalFile, format, style]);

  const hasImage = !!originalUrl;
  const activeStyle = STYLE_OPTIONS.find((s) => s.value === style) ?? STYLE_OPTIONS[0];
  return (
    <ImageToolShell title="Image to Oil Painting" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Oil Painting"
      seoDescription="Convert any image to an oil painting. 3 painting styles: Oil (Kuwahara), Watercolor (soft + desaturated), Impasto (heavy texture + canvas grain). Adjustable brush size. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt={`${activeStyle.label} painting preview`} className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Painting Style</label>
          <div className="grid grid-cols-3 gap-2">
            {STYLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = style === opt.value;
              return (
                <button key={opt.value} type="button" onClick={() => setStyle(opt.value)}
                  className={`flex flex-col items-center justify-center gap-1 px-1 py-2 rounded-md text-xs font-bold transition-all ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Brush Size</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{brushSize}px</span></div>
          <Slider value={[brushSize]} min={2} max={20} step={1} onValueChange={(v) => setBrushSize(v[0] ?? 8)} />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
            {ALL_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  format === fmt ? 'bg-primary text-primary-foreground' : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                }`
              }
              >
                {FORMAT_LABELS[fmt]}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Brush, title: '3 Painting Styles', desc: 'Choose Oil (Kuwahara — smooth blocks, preserved edges), Watercolor (soft blur + desaturated washy look), or Impasto (heavy texture with canvas grain overlay).' },
        { icon: Star, title: 'Adjustable Brush Size', desc: 'Drag the brush size slider from 2 to 20 px. For Oil and Impasto it sets the Kuwahara neighborhood radius; for Watercolor the box-blur radius. Live preview with 300ms debounce.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All processing happens in your browser using the Canvas API — no upload, no signup.' },
        { icon: Globe, title: '3 Output Formats', desc: 'Download as PNG, JPG, or WebP. No watermark, no signup, free forever. Output capped at 4096px on the long side.' },
      ]}
      faqs={[
        { q: 'Is the painting converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'What is the difference between Oil, Watercolor, and Impasto?', a: 'Oil uses a simplified Kuwahara filter — it groups nearby pixels by brightness into 8 bins and averages the dominant bucket, creating smooth color blocks with preserved edges. Watercolor applies a separable box blur and reduces saturation to ~70% for a soft, washy look. Impasto runs the same Kuwahara as Oil and then adds a subtle canvas grain overlay (per-pixel random noise ±15) for a thick-paint texture.' },
        { q: 'How does the brush size slider work?', a: 'For Oil and Impasto it is the Kuwahara neighborhood radius — larger values produce more abstract, blockier strokes. For Watercolor it is the box-blur radius. Range is 2–20 px; default is 8.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to a server.' },
        { q: 'Why is the preview capped at 800–1200px?', a: 'The Kuwahara filter is O(width × height × radius²), so for Oil and Impasto the working canvas is capped at 800px on the long side. Watercolor uses a fast separable box blur, so it gets a larger 1200px cap. After processing, the small canvas is upscaled back to your original resolution (capped at 4096px) with high-quality smoothing.' },
      ]}
    />
  );
}
