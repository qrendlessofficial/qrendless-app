'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Aperture } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { jsPDF } from 'jspdf';

/**
 * Image to Blur Converter — 4 blur algorithms, 100% browser-based.
 *
 * Blur types:
 *  - Gaussian: uses the Canvas 2D `ctx.filter = 'blur(Npx)'` (native, fast,
 *    smooth).
 *  - Box: manual separable box-blur. Two passes (horizontal then vertical),
 *    each pass averages a 2*radius+1 neighborhood per pixel. O(w*h*radius)
 *    per pass.
 *  - Motion: single horizontal pass — averages 2*radius+1 horizontal
 *    neighbors per pixel. Produces a left-right streak.
 *  - Radial (zoom/explode): for each output pixel, samples `radius` points
 *    along the line from image center through the pixel, at zoom factors
 *    interpolated from 1.0 to (1.0 + radius/50). Averages them.
 *
 * All processing uses the HTML5 Canvas API — no server upload, no crash on
 * large images (working + output canvas capped to 4096px max side for safety
 * on mobile). Canvas processing is wrapped in try/catch so any failure
 * (tainted canvas, OOM, etc.) is silently ignored.
 */

type BlurType = 'gaussian' | 'box' | 'motion' | 'radial';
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

const BLUR_TYPES: { key: BlurType; label: string; desc: string }[] = [
  { key: 'gaussian', label: 'Gaussian', desc: 'Smooth, native Canvas blur' },
  { key: 'box', label: 'Box', desc: 'Separable N×N average' },
  { key: 'motion', label: 'Motion', desc: 'Horizontal streak blur' },
  { key: 'radial', label: 'Radial', desc: 'Zoom / explode from center' },
];

/** Separable box blur — horizontal pass then vertical pass. */
function boxBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  const d = radius * 2 + 1;
  // Horizontal pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const xi = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const idx = (y * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      tmp[oi] = r / d; tmp[oi + 1] = g / d; tmp[oi + 2] = b / d; tmp[oi + 3] = a / d;
    }
  }
  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const yi = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
        const idx = (yi * w + x) * 4;
        r += tmp[idx]; g += tmp[idx + 1]; b += tmp[idx + 2]; a += tmp[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / d; out[oi + 1] = g / d; out[oi + 2] = b / d; out[oi + 3] = a / d;
    }
  }
  return out;
}

/** Motion blur — single horizontal pass (left-right streak). */
function motionBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const d = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -radius; k <= radius; k++) {
        const xi = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const idx = (y * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / d; out[oi + 1] = g / d; out[oi + 2] = b / d; out[oi + 3] = a / d;
    }
  }
  return out;
}

/** Radial / zoom blur — sample along line from center through pixel. */
function radialBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const maxZoom = 1.0 + radius / 50;
  const steps = Math.max(2, radius); // sample `radius` points
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      let r = 0, g = 0, b = 0, a = 0;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1); // 0 → 1
        const zoom = 1.0 + (maxZoom - 1.0) * t;
        const sx = Math.floor(cx + dx * zoom);
        const sy = Math.floor(cy + dy * zoom);
        const xi = sx < 0 ? 0 : sx >= w ? w - 1 : sx;
        const yi = sy < 0 ? 0 : sy >= h ? h - 1 : sy;
        const idx = (yi * w + xi) * 4;
        r += src[idx]; g += src[idx + 1]; b += src[idx + 2]; a += src[idx + 3];
      }
      const oi = (y * w + x) * 4;
      out[oi] = r / steps; out[oi + 1] = g / steps; out[oi + 2] = b / steps; out[oi + 3] = a / steps;
    }
  }
  return out;
}

export default function ImageToBlurClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [blurRadius, setBlurRadius] = useState(5);
  const [blurType, setBlurType] = useState<BlurType>('gaussian');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutFormat>('png');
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
    setBlurRadius(5);
    setBlurType('gaussian');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const timer = setTimeout(() => {
      try {
        const ow = originalDims.width;
        const oh = originalDims.height;
        // Cap working/output canvas to 4096px max side (mobile safety)
        const MAX_OUT = 4096;
        const longest = Math.max(ow, oh);
        const outScale = longest > MAX_OUT ? MAX_OUT / longest : 1;
        const outW = Math.max(1, Math.floor(ow * outScale));
        const outH = Math.max(1, Math.floor(oh * outScale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // White background for JPG/BMP (no transparency support).
        const needsBg = format === 'jpg' || format === 'bmp';
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }

        const radius = Math.max(1, Math.min(50, Math.floor(blurRadius)));

        if (blurType === 'gaussian') {
          // Native Canvas filter — fast, smooth
          ctx.filter = `blur(${radius}px)`;
          ctx.drawImage(imgRef.current, 0, 0, outW, outH);
          ctx.filter = 'none';
        } else {
          // Manual pixel algorithms (box / motion / radial)
          ctx.drawImage(imgRef.current, 0, 0, outW, outH);
          const imageData = ctx.getImageData(0, 0, outW, outH);
          let out: Uint8ClampedArray;
          if (blurType === 'box') {
            out = boxBlur(imageData.data, outW, outH, radius);
          } else if (blurType === 'motion') {
            out = motionBlur(imageData.data, outW, outH, radius);
          } else {
            out = radialBlur(imageData.data, outW, outH, radius);
          }
          imageData.data.set(out);
          ctx.putImageData(imageData, 0, 0);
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
        setResultDims({ w: outW, h: outH });
      } catch {
        // Guard: any canvas error (tainted canvas, OOM, etc.) → silently ignore
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, blurRadius, blurType, format]);

  const handleDownload = useCallback(() => {
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `blur-${blurType}-${blurRadius}px`;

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
  }, [resultUrl, resultDims, originalFile, blurType, blurRadius, format]);

  const hasImage = !!originalUrl;
  const radiusLabel = blurType === 'radial'
    ? `${Math.round((blurRadius / 50) * 100)}% zoom`
    : `${blurRadius}px`;

  return (
    <ImageToolShell title="Image to Blur" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Blur"
      seoDescription="Blur any image with 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. Download PNG/JPG/WebP. 100% browser-based, free, no signup."
      leftPane={resultUrl ? <img src={resultUrl} alt="Blurred preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Blur Type</label>
          <div className="grid grid-cols-2 gap-2">
            {BLUR_TYPES.map(t => (
              <button key={t.key} type="button" onClick={() => setBlurType(t.key)} title={t.desc}
                className={`px-2 py-2 rounded-md text-left transition-all border ${blurType === t.key ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}>
                <span className="text-[11px] font-bold block leading-tight">{t.label}</span>
                <span className={`text-[9px] block leading-tight mt-0.5 ${blurType === t.key ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>{t.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Blur Radius</label>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-foreground">{radiusLabel}</span>
          </div>
          <Slider value={[blurRadius]} min={1} max={50} step={1} onValueChange={(v) => setBlurRadius(v[0] ?? 5)} />
          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>1px (subtle)</span><span>50px (heavy)</span></div>
        </div>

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
        { icon: Aperture, title: '4 Blur Types', desc: 'Gaussian (smooth native Canvas blur), Box (separable N×N average), Motion (horizontal streak), and Radial (zoom / explode from center). Pick a type and watch the preview update live.' },
        { icon: Zap, title: 'Instant Preview', desc: 'Drag the radius slider from 1px to 50px. For Motion it controls the horizontal trail length; for Radial it controls the zoom strength. Live preview updates as you drag.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All blur processing happens in your browser using the Canvas API. No upload, no signup.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (small), or WebP (modern). No watermark, free forever.' },
      ]}
      faqs={[
        { q: 'Is the blur tool free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Blur as many images as you want.' },
        { q: 'What blur types are available?', a: 'Four: Gaussian (the native Canvas filter — smooth, fast, the classic photo blur), Box (a manual separable box-blur that averages a 2*radius+1 neighborhood in two passes — a clean uniform blur), Motion (a horizontal-only blur that averages pixels along a left-right line, producing a speed streak), and Radial (a zoom/explode effect that samples along the line from image center through each pixel at increasing zoom factors).' },
        { q: 'How does the radial / zoom blur work?', a: 'For every output pixel, the tool samples `radius` points along the line from the image center through that pixel, at zoom factors interpolated from 1.0 (the pixel itself) up to 1.0 + radius/50. Averaging those samples produces the zoom/explode trail effect. Higher radius = stronger zoom.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the HTML5 Canvas API. Your image is never uploaded to any server.' },
        { q: 'Why is the output capped at 4096px?', a: 'To keep the tool fast and crash-free on phones and tablets. Images larger than 4096px on the longest side are scaled down proportionally before blur processing — the blur result is fully preserved. Canvas processing is wrapped in try/catch so any error is silently ignored.' },
      ]}
    />
  );
}
