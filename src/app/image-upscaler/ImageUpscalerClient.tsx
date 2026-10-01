'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Download, Zap, Shield, Star, Maximize, Sparkles, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { jsPDF } from 'jspdf';

type UpscaleMethod = 'smooth' | 'sharp' | 'lanczos';
type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';

const FORMAT_LABELS: Record<OutputFormat, string> = {
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WebP',
  pdf: 'PDF',
  bmp: 'BMP',
  original: 'Original',
};

const FORMAT_DESCRIPTIONS: Record<OutputFormat, string> = {
  png: 'Lossless + transparency',
  jpg: 'Best for photos · smallest size',
  webp: 'Modern · smallest file',
  pdf: 'Document',
  bmp: 'Uncompressed',
  original: 'Keep original format',
};

function mimeForFormat(format: OutputFormat): string {
  switch (format) {
    case 'png': return 'image/png';
    case 'jpg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'bmp': return 'image/bmp';
    case 'pdf': return 'image/png'; // preview only
    case 'original': return 'image/png'; // preview only
  }
}

function extForFormat(format: OutputFormat): string {
  switch (format) {
    case 'png': return 'png';
    case 'jpg': return 'jpg';
    case 'webp': return 'webp';
    case 'bmp': return 'bmp';
    case 'pdf': return 'pdf';
    case 'original': return 'original';
  }
}

const MAX_OUTPUT_DIM = 8192;

/**
 * Compute capped target dimensions so the browser never tries to allocate
 * an output buffer larger than 8192px on the longest side. Returns the
 * actual integer dimensions that will be produced for the given source +
 * requested scale.
 */
function computeCappedDims(origW: number, origH: number, scale: number) {
  let w = origW * scale;
  let h = origH * scale;
  const maxDim = Math.max(w, h);
  if (maxDim > MAX_OUTPUT_DIM) {
    const ratio = MAX_OUTPUT_DIM / maxDim;
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  return { width: w, height: h, capped: maxDim > MAX_OUTPUT_DIM };
}

/**
 * 3-lobe Lanczos kernel: L(x) = sinc(x) * sinc(x/3), support [-3, 3].
 */
function lanczosKernel(x: number): number {
  if (x === 0) return 1;
  if (x <= -3 || x >= 3) return 0;
  const px = Math.PI * x;
  const sinc1 = Math.sin(px) / px;
  const px3 = px / 3;
  const sinc2 = Math.sin(px3) / px3;
  return sinc1 * sinc2;
}

/**
 * Precompute the Lanczos tap indices + weights for resampling a 1D axis
 * of length srcLen into dstLen. Uses 6 taps (3 each side, a=3).
 */
function buildLanczosCoeffs(srcLen: number, dstLen: number) {
  const taps = 6;
  const indices = new Int32Array(dstLen * taps);
  const weights = new Float32Array(dstLen * taps);
  // For upscaling (dstLen >= srcLen) filterScale = 1; for safety we also
  // support the (rare here) downsample case by stretching the kernel.
  const scale = dstLen / srcLen;
  const filterScale = scale < 1 ? 1 / scale : 1;
  for (let i = 0; i < dstLen; i++) {
    // Center of output pixel i in source coordinates (center-of-pixel convention).
    const center = (i + 0.5) * (srcLen / dstLen) - 0.5;
    const left = Math.floor(center) - (taps / 2 - 1);
    let sum = 0;
    for (let j = 0; j < taps; j++) {
      const srcPos = left + j;
      const fx = (srcPos - center) / filterScale;
      const w = lanczosKernel(fx);
      let clamped = srcPos;
      if (clamped < 0) clamped = 0;
      else if (clamped >= srcLen) clamped = srcLen - 1;
      indices[i * taps + j] = clamped;
      weights[i * taps + j] = w;
      sum += w;
    }
    if (sum !== 0) {
      for (let j = 0; j < taps; j++) weights[i * taps + j] /= sum;
    }
  }
  return { indices, weights, taps };
}

/**
 * Separable 3-lobe Lanczos resample from srcData to (dstW x dstH).
 * Resamples horizontally (src -> temp of dstW x srcH) then vertically.
 */
function lanczosResample(srcData: ImageData, dstW: number, dstH: number): ImageData {
  const srcW = srcData.width;
  const srcH = srcData.height;
  const srcArr = srcData.data;

  // Horizontal pass: src (srcW x srcH) -> temp (dstW x srcH)
  const tempW = dstW;
  const tempH = srcH;
  const tempArr = new Uint8ClampedArray(tempW * tempH * 4);
  const hCoeffs = buildLanczosCoeffs(srcW, dstW);
  const hTaps = hCoeffs.taps;
  for (let y = 0; y < srcH; y++) {
    const srcRowOff = y * srcW * 4;
    const tempRowOff = y * tempW * 4;
    for (let x = 0; x < dstW; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      const cOff = x * hTaps;
      for (let t = 0; t < hTaps; t++) {
        const idx = hCoeffs.indices[cOff + t];
        const w = hCoeffs.weights[cOff + t];
        const off = srcRowOff + idx * 4;
        r += srcArr[off] * w;
        g += srcArr[off + 1] * w;
        b += srcArr[off + 2] * w;
        a += srcArr[off + 3] * w;
      }
      const off = tempRowOff + x * 4;
      tempArr[off] = r;
      tempArr[off + 1] = g;
      tempArr[off + 2] = b;
      tempArr[off + 3] = a;
    }
  }

  // Vertical pass: temp (dstW x srcH) -> dst (dstW x dstH)
  const dstArr = new Uint8ClampedArray(dstW * dstH * 4);
  const vCoeffs = buildLanczosCoeffs(srcH, dstH);
  const vTaps = vCoeffs.taps;
  for (let y = 0; y < dstH; y++) {
    const cOff = y * vTaps;
    for (let x = 0; x < dstW; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let t = 0; t < vTaps; t++) {
        const idx = vCoeffs.indices[cOff + t];
        const w = vCoeffs.weights[cOff + t];
        const off = (idx * tempW + x) * 4;
        r += tempArr[off] * w;
        g += tempArr[off + 1] * w;
        b += tempArr[off + 2] * w;
        a += tempArr[off + 3] * w;
      }
      const off = (y * dstW + x) * 4;
      dstArr[off] = r;
      dstArr[off + 1] = g;
      dstArr[off + 2] = b;
      dstArr[off + 3] = a;
    }
  }

  return new ImageData(dstArr, dstW, dstH);
}

/**
 * In-place unsharp mask: sharpened = original + amount*(original - blurred),
 * where blurred is a 3x3 box blur of `data`. Allocates one temp buffer for
 * the blurred image; writes the sharpened result back into `data` in place.
 */
function applyUnsharpMask(imageData: ImageData, amount = 0.6): void {
  const { data, width, height } = imageData;
  const len = data.length;
  const blurred = new Uint8ClampedArray(len);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const off = (ny * width + nx) * 4;
          r += data[off];
          g += data[off + 1];
          b += data[off + 2];
          a += data[off + 3];
          count++;
        }
      }
      const off = (y * width + x) * 4;
      blurred[off] = r / count;
      blurred[off + 1] = g / count;
      blurred[off + 2] = b / count;
      blurred[off + 3] = a / count;
    }
  }
  // Overwrite `data` in place; reads original data[i] before writing.
  for (let i = 0; i < len; i++) {
    const orig = data[i];
    data[i] = orig + amount * (orig - blurred[i]);
  }
}

const METHOD_DESCRIPTIONS: Record<UpscaleMethod, string> = {
  smooth: 'Bicubic smoothing — soft, natural results',
  sharp: 'Nearest-neighbor — blocky, keeps hard pixel edges',
  lanczos: '3-lobe Lanczos — sharp, detailed, slower',
};

export default function ImageUpscalerClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [scale, setScale] = useState(2);
  const [method, setMethod] = useState<UpscaleMethod>('smooth');
  const [edgeEnhance, setEdgeEnhance] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [format, setFormat] = useState<OutputFormat>('png');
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
  const handleReset = useCallback(() => { setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setResultDims(null); setScale(2); setMethod('smooth'); setEdgeEnhance(false); setProcessing(false); if (fileInputRef.current) fileInputRef.current.value = ''; }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const img = imgRef.current;
    setProcessing(true);
    const timer = setTimeout(() => {
      try {
        // Cap output to 8192px on the longest side to prevent OOM crashes.
        const target = computeCappedDims(originalDims.width, originalDims.height, scale);
        const canvas = document.createElement('canvas');
        canvas.width = target.width;
        canvas.height = target.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { setResultUrl(null); setProcessing(false); return; }

        // White background for JPG/BMP (no transparency support).
        const needsBg = format === 'jpg' || format === 'bmp';
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, target.width, target.height);
        }

        if (method === 'lanczos') {
          // Read source ImageData from a same-size scratch canvas.
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = originalDims.width;
          srcCanvas.height = originalDims.height;
          const srcCtx = srcCanvas.getContext('2d');
          if (!srcCtx) { setResultUrl(null); setProcessing(false); return; }
          srcCtx.drawImage(img, 0, 0);
          const srcData = srcCtx.getImageData(0, 0, originalDims.width, originalDims.height);
          const dstData = lanczosResample(srcData, target.width, target.height);
          if (edgeEnhance) applyUnsharpMask(dstData, 0.6);
          ctx.putImageData(dstData, 0, 0);
        } else {
          // 'smooth' = bicubic via high-quality smoothing;
          // 'sharp'  = nearest-neighbor via imageSmoothingEnabled=false.
          ctx.imageSmoothingEnabled = method === 'smooth';
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, target.width, target.height);
          if (edgeEnhance) {
            const outData = ctx.getImageData(0, 0, target.width, target.height);
            applyUnsharpMask(outData, 0.6);
            ctx.putImageData(outData, 0, 0);
          }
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
        setResultDims({ w: target.width, h: target.height });
      } catch (err) {
        // Never crash the page on huge images / OOM.
        console.error('ImageUpscaler: processing failed', err);
        setResultUrl(null);
        setResultDims(null);
      } finally {
        setProcessing(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [originalDims, scale, format, method, edgeEnhance]);

  const handleDownload = useCallback(() => {
    const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
    const suffix = `${scale}x-${method}`;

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
  }, [resultUrl, resultDims, originalFile, scale, method, format]);

  const hasImage = !!originalUrl;
  const actualDims = originalDims ? computeCappedDims(originalDims.width, originalDims.height, scale) : null;
  return (
    <ImageToolShell title="Image Upscaler" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Upscaler"
      seoDescription="Upscale any image 2x, 3x, or 4x. 3 methods: smooth (bicubic), sharp (nearest), Lanczos (3-lobe high quality). Edge-enhance toggle. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt="Upscaled preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className={`h-8 w-8 text-white/80 ${processing ? 'animate-spin' : ''}`} />}
      rightPane={<>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Upscale Method</label>
          <div className="grid grid-cols-3 gap-2">
            {(['smooth', 'sharp', 'lanczos'] as const).map(m => (
              <button key={m} type="button" onClick={() => setMethod(m)} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${method === m ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{m === 'smooth' ? 'Smooth' : m === 'sharp' ? 'Sharp' : 'Lanczos'}</button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">{METHOD_DESCRIPTIONS[method]}</p>
        </div>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Scale Factor</label>
          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map(s => (
              <button key={s} type="button" onClick={() => setScale(s)} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${scale === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s}x</button>
            ))}
          </div>
          {actualDims && originalDims && (
            <p className="mt-2 text-[10px] text-muted-foreground">
              {originalDims.width}×{originalDims.height} → <span className="font-bold text-foreground">{actualDims.width}×{actualDims.height}</span> px
              {actualDims.capped && <span className="ml-1 text-amber-500 font-semibold">(capped at {MAX_OUTPUT_DIM}px)</span>}
            </p>
          )}
        </div>
        <div><label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-[10px] font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Edge Enhance</label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <Checkbox checked={edgeEnhance} onCheckedChange={(v) => setEdgeEnhance(Boolean(v))} />
            <span className="text-xs font-medium text-foreground inline-flex items-center gap-1.5">
              <Wand2 className="h-3 w-3 text-muted-foreground" /> Apply unsharp mask
            </span>
          </label>
          <p className="mt-1.5 text-[10px] text-muted-foreground">Boosts edges & detail: <span className="font-mono">out = orig + 0.6×(orig − blur)</span>. Off by default.</p>
        </div>
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={(!resultUrl && format !== 'original') || processing} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {scale}x · {method === 'smooth' ? 'Smooth' : method === 'sharp' ? 'Sharp' : 'Lanczos'} · {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Maximize, title: '3 Upscale Methods', desc: 'Smooth (bicubic), Sharp (nearest-neighbor, keeps hard pixel edges), or Lanczos 3-lobe resampling for the sharpest, most detailed photo upscale.' },
        { icon: Sparkles, title: 'Edge Enhance', desc: 'Optional unsharp mask applied after upscaling — boosts edges and detail for crisper results. Toggle on or off; off by default.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All upscaling happens in your browser using the Canvas API — no upload, no signup.' },
        { icon: Star, title: '2x/3x/4x · PNG/JPG/WebP', desc: 'Scale 2x, 3x, or 4x and export as PNG (lossless), JPG (smallest), or WebP (modern). Output is capped at 8192px to avoid crashes. No watermark.' },
      ]}
      faqs={[
        { q: 'What is the difference between Smooth, Sharp, and Lanczos?', a: 'Smooth uses bicubic interpolation (imageSmoothingEnabled + high quality) — soft, natural results. Sharp uses nearest-neighbor (imageSmoothingEnabled=false) — blocky, pixelated, keeps hard edges, great for pixel art. Lanczos implements 3-lobe Lanczos resampling (sinc(x)·sinc(x/3)) manually on ImageData — the sharpest, most detailed upscale, ideal for photos but slower.' },
        { q: 'What does Edge Enhance do?', a: 'It runs an unsharp mask after upscaling: sharpened = original + 0.6 × (original − blurred), where the blurred image is a 3×3 box blur of the upscaled pixels. This boosts edges and fine detail. It is off by default — turn it on when an upscaled photo looks too soft.' },
        { q: 'Is the upscaler free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. All three methods (Smooth, Sharp, Lanczos) and Edge Enhance are available to everyone.' },
        { q: 'What is the max upscale factor and size?', a: '4x. To protect the browser from running out of memory, the output is capped at 8192px on the longest side — e.g. a 3000×3000 image at 4x (which would be 12000×12000 ≈ 576MB) is automatically scaled down to 8192×8192. The real output dimensions are always shown to you before you download.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to any server — not even for the Lanczos method, which runs entirely in JavaScript.' },
      ]}
    />
  );
}
