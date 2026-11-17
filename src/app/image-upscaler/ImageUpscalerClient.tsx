'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Maximize, Sparkles, Wand2 } from '@/components/shared/sprite-icons';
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
// Pixel-budget guard: outputs above ~40 MP can transiently allocate ~1 GB of
// buffers on the Lanczos path (src + temp + dst + sharpen) and crash mobile
// browsers. Refuse above this budget instead of risking an OOM.
const MAX_OUTPUT_PIXELS = 40_000_000;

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
 * PERF (audit H-4): async + yields to the UI every ~12 ms — a 40 MP upscale
 * used to freeze the main thread for 2-30 s. Returns null if cancelled.
 */
const RESAMPLE_YIELD_MS = 12;

/** Yield to the event loop so long pixel loops keep the UI responsive. */
function yieldToUI(): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

async function lanczosResample(
  srcData: ImageData,
  dstW: number,
  dstH: number,
  isCancelled?: () => boolean
): Promise<ImageData | null> {
  const srcW = srcData.width;
  const srcH = srcData.height;
  const srcArr = srcData.data;

  // Horizontal pass: src (srcW x srcH) -> temp (dstW x srcH)
  const tempW = dstW;
  const tempH = srcH;
  const tempArr = new Uint8ClampedArray(tempW * tempH * 4);
  const hCoeffs = buildLanczosCoeffs(srcW, dstW);
  const hTaps = hCoeffs.taps;
  let lastYield = performance.now();
  for (let y = 0; y < srcH; y++) {
    if (performance.now() - lastYield > RESAMPLE_YIELD_MS) {
      await yieldToUI();
      if (isCancelled?.()) return null;
      lastYield = performance.now();
    }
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
  lastYield = performance.now();
  for (let y = 0; y < dstH; y++) {
    if (performance.now() - lastYield > RESAMPLE_YIELD_MS) {
      await yieldToUI();
      if (isCancelled?.()) return null;
      lastYield = performance.now();
    }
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
 * PERF (audit H-4): async + yields to the UI every ~12 ms — a 40 MP sharpen
 * pass used to block the main thread for seconds. Returns false if cancelled.
 */
async function applyUnsharpMask(
  imageData: ImageData,
  amount = 0.6,
  isCancelled?: () => boolean
): Promise<boolean> {
  const { data, width, height } = imageData;
  const len = data.length;
  const blurred = new Uint8ClampedArray(len);
  let lastYield = performance.now();
  for (let y = 0; y < height; y++) {
    if (performance.now() - lastYield > RESAMPLE_YIELD_MS) {
      await yieldToUI();
      if (isCancelled?.()) return false;
      lastYield = performance.now();
    }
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
  return true;
}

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const originalUrlRef = useRef<string | null>(null);

  const loadFile = useCallback((file: File) => {
    const notImage = !file.type.startsWith('image/');
    if (notImage || file.size > 50 * 1024 * 1024) {
      setErrorMsg(notImage
        ? 'That file is not an image. Please choose a JPG, PNG, WebP, GIF, or BMP file.'
        : 'This file is larger than 50 MB. Please choose a smaller image.');
      // If no image is open yet, anchor the workspace so the message is visible.
      if (!originalUrlRef.current) {
        const url = URL.createObjectURL(file);
        originalUrlRef.current = url;
        setOriginalUrl(url); setOriginalFile(file);
      }
      return;
    }
    setErrorMsg(null);
    const url = URL.createObjectURL(file);
    // Revoke the previous object URL (replace hygiene).
    const prev = originalUrlRef.current;
    originalUrlRef.current = url;
    if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
    setOriginalUrl(url); setOriginalFile(file);
    setResultUrl(null); setResultDims(null);
    const img = new Image();
    img.onload = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      // Keep the workspace anchored so the error stays visible; just make
      // sure nothing ever processes the undecodable file.
      imgRef.current = null;
      setOriginalDims(null);
      setResultUrl(null); setResultDims(null);
      setErrorMsg('This file could not be read as an image — it may be corrupted or in an unsupported format (e.g. HEIC). Try a JPG or PNG.');
    };
    img.src = url;
  }, []);

  // Revoke the object URL on unmount (revoke hygiene).
  useEffect(() => {
    return () => {
      if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrlRef.current);
      }
    };
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(originalUrlRef.current);
    originalUrlRef.current = null;
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setResultDims(null); setScale(2); setMethod('smooth'); setEdgeEnhance(false); setProcessing(false); setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const img = imgRef.current;
    // Cancellation flag (audit H-4): processing now yields to the UI between
    // row chunks, so inputs can change mid-run. The cleanup marks the run as
    // cancelled and every await point checks it before touching state.
    let cancelled = false;
    setProcessing(true);
    setErrorMsg(null);
    const timer = setTimeout(() => {
      void (async () => {
      try {
        // Cap output to 8192px on the longest side to prevent OOM crashes.
        const target = computeCappedDims(originalDims.width, originalDims.height, scale);
        // Pixel-budget guard: refuse outputs above ~40 MP (the Lanczos path
        // transiently allocates several output-sized buffers — src, temp,
        // dst, sharpen — which can OOM-crash mobile browsers).
        const outPixels = target.width * target.height;
        if (!Number.isFinite(outPixels) || outPixels > MAX_OUTPUT_PIXELS) {
          if (cancelled) return;
          const mpLabel = Number.isFinite(outPixels) ? ` (${Math.round(outPixels / 1e6)} MP)` : '';
          setErrorMsg(`Upscaling to ${target.width}×${target.height}${mpLabel} needs more memory than the browser can safely allocate. Try a lower scale factor or a smaller source image.`);
          setResultUrl(null);
          setResultDims(null);
          setProcessing(false);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = target.width;
        canvas.height = target.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { if (!cancelled) { setErrorMsg('Could not start canvas processing on this device.'); setResultUrl(null); setProcessing(false); } return; }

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
          if (!srcCtx) { if (!cancelled) { setErrorMsg('Could not start canvas processing on this device.'); setResultUrl(null); setProcessing(false); } return; }
          srcCtx.drawImage(img, 0, 0);
          const srcData = srcCtx.getImageData(0, 0, originalDims.width, originalDims.height);
          const dstData = await lanczosResample(srcData, target.width, target.height, () => cancelled);
          if (cancelled || !dstData) return; // superseded by a newer run
          if (edgeEnhance) {
            const sharpened = await applyUnsharpMask(dstData, 0.6, () => cancelled);
            if (!sharpened) return; // cancelled
          }
          ctx.putImageData(dstData, 0, 0);
        } else {
          // 'smooth' = bicubic via high-quality smoothing;
          // 'sharp'  = nearest-neighbor via imageSmoothingEnabled=false.
          ctx.imageSmoothingEnabled = method === 'smooth';
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, target.width, target.height);
          if (edgeEnhance) {
            const outData = ctx.getImageData(0, 0, target.width, target.height);
            const sharpened = await applyUnsharpMask(outData, 0.6, () => cancelled);
            if (!sharpened) return; // cancelled
            ctx.putImageData(outData, 0, 0);
          }
        }
        if (cancelled) return;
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
        setErrorMsg(null);
      } catch (err) {
        // Never crash the page on huge images / OOM — surface it to the user.
        if (!cancelled) {
          console.error('ImageUpscaler: processing failed', err);
          setErrorMsg('Upscaling failed — the image may be too large for this device. Try a lower scale or a smaller image.');
          setResultUrl(null);
          setResultDims(null);
        }
      } finally {
        if (!cancelled) setProcessing(false);
      }
      })();
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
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
    <ImageToolShell icon={Maximize} title="Image Upscaler" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${scale}x · ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: (!resultUrl && format !== 'original') || processing }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Upscaler"
      seoDescription="Upscale any image 2x, 3x, or 4x. 3 methods: smooth (bicubic), sharp (nearest), Lanczos (3-lobe high quality). Edge-enhance toggle. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={resultUrl ? <img src={resultUrl} alt="Upscaled preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className={`h-8 w-8 text-white/80 ${processing ? 'animate-spin' : ''}`} />}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Upscale Method</label>
          <div className="grid grid-cols-3 gap-2">
            {(['smooth', 'sharp', 'lanczos'] as const).map(m => (
              <button key={m} type="button" onClick={() => setMethod(m)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${method === m ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{m === 'smooth' ? 'Smooth' : m === 'sharp' ? 'Sharp' : 'Lanczos'}</button>
            ))}
          </div>
        </div>
        <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Scale Factor</label>
          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map(s => (
              <button key={s} type="button" onClick={() => setScale(s)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${scale === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s}x</button>
            ))}
          </div>
          {actualDims && originalDims && (
            <p className="mt-2 text-[10px] text-muted-foreground">
              {originalDims.width}×{originalDims.height} → <span className="font-bold text-foreground">{actualDims.width}×{actualDims.height}</span> px
              {actualDims.capped && <span className="ml-1 text-amber-500 font-semibold">(capped at {MAX_OUTPUT_DIM}px)</span>}
              {actualDims.width * actualDims.height > MAX_OUTPUT_PIXELS && <span className="ml-1 text-destructive font-semibold">(too large — lower the scale)</span>}
            </p>
          )}
        </div>
        <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map(f => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Edge Enhance</label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <Checkbox checked={edgeEnhance} onCheckedChange={(v) => setEdgeEnhance(Boolean(v))} />
            <span className="text-xs font-medium text-foreground inline-flex items-center gap-1.5">
              <Wand2 className="h-3 w-3 text-muted-foreground" /> Apply unsharp mask
            </span>
          </label>
        </div>
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}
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
        { q: 'What is the max upscale factor and size?', a: '4x. To protect the browser from running out of memory, the output is capped at 8192px on the longest side and ~40 megapixels total. Larger requests (e.g. a 3000×3000 image at 4x, which would be 12000×12000) are automatically scaled down to fit — and if even the capped size exceeds the pixel budget, the tool shows a clear message instead of crashing. The real output dimensions are always shown to you before you download.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to any server — not even for the Lanczos method, which runs entirely in JavaScript.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Upscaler?</h3>
          <p>
            An <strong>image upscaler</strong> is a tool that takes a small image and produces a larger version of it — 2×, 3×, or 4× the original dimensions. Instead of settling for a tiny thumbnail or a pixelated stretch, you get a bigger image that holds up at full size on a website, a print layout, or a slide deck.
          </p>
          <p>
            Upscaling cannot add detail that was not in the original — but it can interpolate the existing detail smoothly, sharpen the edges, and avoid the blocky look of a raw pixel resize. With three upscale methods — Smooth (bicubic), Sharp (nearest-neighbor), and Lanczos (3-lobe high-quality resampling) — plus an optional Edge Enhance unsharp mask, this tool covers every common upscale need in one place.
          </p>

          <h3>Why Use Our Free Image Upscaler?</h3>
          <p>Here are five reasons people pick this upscaler over a desktop editor:</p>
          <ul>
            <li>
              <strong>Three upscale methods.</strong> Smooth uses bicubic interpolation for soft, natural results — great for photos. Sharp uses nearest-neighbor for blocky, pixel-perfect edges — great for pixel art. Lanczos implements 3-lobe Lanczos resampling (<code>sinc(x)·sinc(x/3)</code>) manually on ImageData for the sharpest, most detailed photo upscale available.
            </li>
            <li>
              <strong>2×, 3×, or 4× scale factors.</strong> Pick the multiplier that fits your target use. A 4× upscale on a 1024×1024 source gives you 4096×4096 — large enough for a 4K wallpaper or a print-ready poster.
            </li>
            <li>
              <strong>Edge Enhance unsharp mask.</strong> Toggle on an unsharp mask after upscaling — it boosts edges and fine detail for crisper results. The formula is <code>sharpened = original + 0.6 × (original − blurred)</code>, where the blurred image is a 3×3 box blur of the upscaled pixels. Off by default.
            </li>
            <li>
              <strong>100% browser-based and private.</strong> Your image never leaves your device. All upscaling happens in your browser through the Canvas API — including the Lanczos method, which runs entirely in JavaScript. No upload, no signup, no server-side processing.
            </li>
            <li>
              <strong>Six output formats.</strong> Save as PNG (lossless), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original (keep source). The output is capped at 8192px on the longest side to prevent browser crashes.
            </li>
          </ul>

          <h3>How Image Upscaling Works: A Simple Explanation</h3>
          <p>
            When you make an image bigger, every source pixel has to cover more destination pixels. The question is: what color does each new destination pixel get? The three methods answer that question differently — and the answer is what gives each method its character.
          </p>
          <p>
            <strong>Smooth (bicubic)</strong> uses the Canvas API built-in high-quality smoothing (<code>imageSmoothingEnabled = true, imageSmoothingQuality = "high"</code>). For each destination pixel, the browser looks at a 4×4 neighborhood of source pixels and weights them by a smooth cubic curve. The result is a soft, natural upscale that works well on photos. <strong>Sharp (nearest-neighbor)</strong> turns smoothing off (<code>imageSmoothingEnabled = false</code>) — each destination pixel just takes the color of the nearest source pixel. The result is blocky, pixel-perfect, and preserves hard edges. Use this for pixel art and retro graphics. <strong>Lanczos</strong> implements the 3-lobe Lanczos kernel (<code>L(x) = sinc(x) · sinc(x/3)</code>) on ImageData, with 6 taps per output pixel (3 each side). The kernel uses a sinc function, which preserves high-frequency detail better than bicubic — the result is the sharpest, most detailed upscale, ideal for photos where you want maximum detail.
          </p>
          <p>
            The optional <strong>Edge Enhance</strong> step runs an unsharp mask after the upscale. It blurs the upscaled image with a 3×3 box blur, then adds 60% of the difference between the original and blurred versions back to the original. This boosts edges and fine detail — useful when an upscaled photo looks a touch too soft. All of this runs in plain JavaScript inside your browser.
          </p>

          <h3>Step-by-Step: Using the Image Upscaler</h3>
          <p>Follow these four steps to upscale any image:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The original filename and dimensions appear in the info bar.
            </li>
            <li>
              <strong>Pick an upscale method.</strong> Tap Smooth for soft natural results on photos, Sharp for blocky pixel-perfect edges on pixel art, or Lanczos for the sharpest, most detailed photo upscale. The preview updates the moment you switch.
            </li>
            <li>
              <strong>Set the scale factor and edge enhance.</strong> Tap 2×, 3×, or 4×. The actual output dimensions appear below the buttons — including any capping at 8192px. Toggle Edge Enhance on if the upscaled image looks too soft.
            </li>
            <li>
              <strong>Pick a format and download.</strong> Choose PNG (lossless, best for sharp results), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original. Click Download and the upscaled image saves to your device with a name like <code>myphoto-2x-lanczos.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Image Upscaling</h3>
          <p>Here are three real jobs where an upscaler is the right pick:</p>
          <ul>
            <li>
              <strong>Small product photo to large hero banner.</strong> A seller has a 800×800 product shot but needs a 2400×2400 hero image for the storefront. They upload it, pick Lanczos, set 3× upscale, toggle Edge Enhance on, and get a 2400×2400 image that holds up at full-screen size.
            </li>
            <li>
              <strong>Old low-res photo to printable size.</strong> A family historian has a 600×400 scan of a 1980s photo. They upload it, pick Smooth, set 4× upscale, and get a 2400×1600 image — large enough for an 8×5-inch print at 300 DPI. The result is softer than a modern photo but far better than the original.
            </li>
            <li>
              <strong>Pixel art to large poster.</strong> An indie developer has a 256×256 pixel-art character and needs a 1024×1024 version for marketing. They upload it, pick Sharp (nearest-neighbor), set 4× upscale, and get a 1024×1024 image with perfectly crisp block edges — exactly what pixel art needs.
            </li>
          </ul>

          <h3>Who Uses an Image Upscaler? Industries and Roles</h3>
          <p>Lots of people need bigger versions of small images. Here are five common groups:</p>
          <ul>
            <li>
              <strong>E-commerce and product sellers.</strong> Take small supplier or stock photos up to the larger hero sizes required by Shopify, Etsy, Amazon, and other marketplaces — without re-shooting the product.
            </li>
            <li>
              <strong>Web and graphic designers.</strong> Upscale client-supplied images that came in too small for a hero banner, full-bleed background, or print layout.
            </li>
            <li>
              <strong>Indie game developers.</strong> Scale pixel art and 2D game assets up to higher-resolution marketing material and poster sizes — using Sharp mode to keep block edges crisp.
            </li>
            <li>
              <strong>Family historians and archivists.</strong> Restore and reprint old low-resolution family photos at sizes large enough for framing and sharing.
            </li>
            <li>
              <strong>Marketers and content creators.</strong> Turn small logos, icons, and product images into large versions for slide decks, social media headers, and printed collateral.
            </li>
          </ul>

          <h3>Image Upscaler Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about image upscaling. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Bicubic Interpolation</strong></dt>
              <dd>A smooth upscaling method that looks at a 4×4 neighborhood of source pixels and weights them by a cubic curve. The result is a soft, natural-looking upscale that works well on photos. The Smooth mode in this tool uses the browser built-in bicubic smoothing.</dd>
            </div>
            <div>
              <dt><strong>Nearest-Neighbor</strong></dt>
              <dd>The simplest upscaling method: each destination pixel takes the color of the nearest source pixel. No smoothing, no averaging. The result is blocky, pixel-perfect, and preserves hard edges — perfect for pixel art and retro graphics. The Sharp mode uses this.</dd>
            </div>
            <div>
              <dt><strong>Lanczos Resampling</strong></dt>
              <dd>A high-quality upscaling method based on the Lanczos kernel: <code>L(x) = sinc(x) · sinc(x/3)</code>. Uses 6 taps per output pixel (3 on each side). Preserves high-frequency detail better than bicubic, producing the sharpest, most detailed photo upscale.</dd>
            </div>
            <div>
              <dt><strong>Unsharp Mask</strong></dt>
              <dd>An image sharpening technique: <code>sharpened = original + amount × (original − blurred)</code>. The blurred image is typically a small box or Gaussian blur of the original. The Edge Enhance toggle applies an unsharp mask with amount = 0.6 and a 3×3 box blur.</dd>
            </div>
            <div>
              <dt><strong>Scale Factor</strong></dt>
              <dd>The multiplier applied to both width and height of the source. 2× doubles each dimension (and quadruples the pixel count); 4× quadruples each dimension (and multiplies the pixel count by 16). Pick the multiplier that fits your target use.</dd>
            </div>
            <div>
              <dt><strong>Output Cap (8192px)</strong></dt>
              <dd>A safety limit on the longest side of the output. Browsers cannot reliably allocate huge image buffers; the tool caps the longest side at 8192px and refuses outputs above ~40 megapixels (about 8192×4883) with a clear message instead of risking a crash. The actual output dimensions are always shown to you before you download.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your upscaled images will look as sharp and natural as possible:</p>
          <ul>
            <li>
              <strong>Match the method to the source.</strong> Smooth (bicubic) for natural photos. Sharp (nearest-neighbor) for pixel art, logos, and graphics with hard edges. Lanczos for photos where you want maximum sharpness and detail. Picking the right method beats cranking the scale on the wrong one.
            </li>
            <li>
              <strong>Start with 2× and grow it.</strong> 2× is usually plenty for most web uses. Jump to 3× or 4× only when you actually need the bigger dimensions — bigger output means bigger file size and slower processing.
            </li>
            <li>
              <strong>Use Edge Enhance when results look soft.</strong> Lanczos with Edge Enhance is the sharpest combo for photo upscaling. Toggle it on if the upscaled photo looks slightly fuzzy — the unsharp mask will bring back edge definition.
            </li>
            <li>
              <strong>Pick the right format.</strong> PNG keeps the most detail and supports transparency — best for logos and graphics. JPG is smallest and best for photos. WebP is even smaller and works in all modern browsers. For Sharp mode pixel art, always use PNG — JPG compression blurs block edges.
            </li>
            <li>
              <strong>Be realistic about upscaling small images.</strong> A 100×100 image upscaled 4× to 400×400 will not look like a real 400×400 photo — there is no detail to recover. Upscaling works best when the source already has reasonable resolution (at least 500×500 or so).
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most upscale problems:</p>
          <ul>
            <li>
              <strong>Using Smooth on pixel art.</strong> Bicubic smoothing blurs the hard block edges that make pixel art look right. Always use Sharp (nearest-neighbor) for pixel art, logos, and graphics with crisp lines.
            </li>
            <li>
              <strong>Using Sharp on photos.</strong> Nearest-neighbor on a photo produces a blocky, chunky result that looks low-quality. For photos, always use Smooth or Lanczos.
            </li>
            <li>
              <strong>Over-using Edge Enhance.</strong> The unsharp mask boosts edges, but too much of it (combined with Lanczos) can produce harsh, over-sharpened halos around subjects. Toggle it off if the result looks crunchy.
            </li>
            <li>
              <strong>Trying to upscale beyond the 8192px cap.</strong> The tool automatically caps the longest side at 8192px and refuses outputs above ~40 megapixels to prevent crashes. If your source is 4000×4000 and you ask for 4×, you will not get 16000×16000 — the tool caps it and, when even the capped size exceeds the pixel budget, shows a clear message asking you to lower the scale. Plan around this cap, or run multiple smaller upscales if you really need bigger.
            </li>
          </ul>

          <h3>Image Upscaler vs Other Image Size Tools</h3>
          <p>
            A <strong>bulk image resizer</strong> is for changing many images at once to a target size — usually smaller. It is fast and uniform, but it does not add detail. An <strong>image upscaler</strong> is the opposite: it takes one small image and produces a bigger version, with smart interpolation to keep the result sharp. Pick a bulk resizer when you have a folder of photos that need to shrink to the same size; pick an upscaler when you have one small image that needs to get bigger.
          </p>
          <p>
            An <strong>AI image upscaler</strong> uses machine learning to hallucinate new detail into the upscaled image — sometimes with stunning results, but always with a server upload (your image leaves your device) and often with usage limits or fees. A <strong>browser-based algorithmic upscaler</strong> like this one runs entirely on your device, has no upload, and has no usage limit. The trade-off is that it cannot invent detail that was not in the source — only interpolate, sharpen, and smooth. For 90% of upscale jobs (product photos, hero banners, reprints of old photos), the algorithmic methods here are more than enough.
          </p>

          <h3>Ready to Upscale Your Images?</h3>
          <p>
            You now know what an image upscaler is, how each of the three methods works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, pick a method, set the scale factor, and click Download. In a few seconds you will have a larger, sharper image ready to use. It is free, private, and runs entirely inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the upscaler above ↑</a>
          </p>
        </>
      )}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-upscaler.webp"
          alt="Free online image upscaler illustration showing a small pixelated photo magnified into a sharp larger version"
          ariaLabel="image-upscaler illustration"
          eager={false}
        />
      }
    />
  );
}
