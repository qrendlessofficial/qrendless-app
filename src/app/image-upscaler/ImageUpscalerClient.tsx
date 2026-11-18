'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Columns2, Cpu, Download, Gauge, GripVertical, Layers, Maximize, Shield, Sparkles, Star, Wand2, Zap } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { jsPDF } from 'jspdf';
// AI engine (100% on-device): Real-ESRGAN model definitions via UpscalerJS (MIT).
// The neural network weights are self-hosted under /public/models — nothing is
// sent to any server, and no API route is involved at any point.
import { x2 as slimX2, x4 as slimX4 } from '@upscalerjs/esrgan-slim';
import { x4 as thickX4, x8 as thickX8 } from '@upscalerjs/esrgan-thick';

type UpscaleMethod = 'smooth' | 'sharp' | 'lanczos';
type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';
type EngineId = 'ai' | 'classic';
type AiQuality = 'fast' | 'max';
type AiScale = 2 | 3 | 4 | 6 | 8;
type TileChoice = 'auto' | 64 | 128 | 256;
type AiModelKey = 'slim-x2' | 'slim-x4' | 'thick-x4' | 'thick-x8';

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
  original: 'Match source format',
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

function extForMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg': return 'jpg';
    case 'image/webp': return 'webp';
    case 'image/bmp': return 'bmp';
    default: return 'png';
  }
}

const MAX_OUTPUT_DIM = 8192;
// Pixel-budget guard (classic engine): outputs above ~40 MP can transiently
// allocate ~1 GB of buffers on the Lanczos path (src + temp + dst + sharpen)
// and crash mobile browsers. Requests beyond the budget are auto-fitted.
const MAX_OUTPUT_PIXELS = 40_000_000;

// ---------------------------------------------------------------------------
// AI engine — Real-ESRGAN (Upscayl-style) fully on-device
// ---------------------------------------------------------------------------

interface AiDef {
  path: string;
  scale: number;
  [key: string]: unknown;
}

interface MinimalUpscaler {
  upscale(
    image: HTMLCanvasElement | HTMLImageElement,
    options?: {
      patchSize?: number;
      padding?: number;
      progress?: (percent: number) => void;
      output?: string;
    },
  ): Promise<string>;
  abort(): void;
  dispose(): Promise<void>;
}

/**
 * Real-ESRGAN models, self-hosted weights (TF.js layers format, sharded bins).
 * Definitions come from the official UpscalerJS model packages (MIT) so the
 * custom rrdn layers (MultiplyBeta / PixelShuffle) are registered correctly;
 * the top-level `path` makes the loader fetch weights from our own static
 * hosting instead of a CDN.
 */
const AI_MODELS: Record<AiModelKey, { def: AiDef; scale: number; weightsMB: number; autoPatch: number }> = {
  'slim-x2': { def: { ...(slimX2 as unknown as AiDef), path: '/models/esrgan-slim-x2/model.json' }, scale: 2, weightsMB: 0.9, autoPatch: 128 },
  'slim-x4': { def: { ...(slimX4 as unknown as AiDef), path: '/models/esrgan-slim-x4/model.json' }, scale: 4, weightsMB: 1.0, autoPatch: 128 },
  'thick-x4': { def: { ...(thickX4 as unknown as AiDef), path: '/models/esrgan-thick-x4/model.json' }, scale: 4, weightsMB: 28.5, autoPatch: 96 },
  'thick-x8': { def: { ...(thickX8 as unknown as AiDef), path: '/models/esrgan-thick-x8/model.json' }, scale: 8, weightsMB: 29.0, autoPatch: 96 },
};

/**
 * Map (quality tier, requested scale) to an AI pass + optional post-resample.
 * Non-native scales (3x, 6x, Max 2x) run the nearest AI model and refine to
 * the exact requested factor with Lanczos resampling — Upscayl-style output
 * sizes without doubling inference cost.
 */
function resolveAiPlan(quality: AiQuality, scale: AiScale): { modelKey: AiModelKey; postTo: number | null } {
  if (scale === 2) return quality === 'max' ? { modelKey: 'thick-x4', postTo: 2 } : { modelKey: 'slim-x2', postTo: null };
  if (scale === 3) return { modelKey: quality === 'max' ? 'thick-x4' : 'slim-x4', postTo: 3 };
  if (scale === 4) return { modelKey: quality === 'max' ? 'thick-x4' : 'slim-x4', postTo: null };
  return { modelKey: 'thick-x8', postTo: scale === 6 ? 6 : null };
}

/**
 * Per-device canvas budget. iOS/iPadOS/Android Safari cap canvases around
 * ~16.7 MP; desktop browsers handle far more. The AI engine tiles inference,
 * but the final canvas still has to fit, so every request is auto-fitted to
 * this budget instead of risking a crash — that is what makes the tool
 * effectively unlimited on any device.
 */
function detectSafeMaxMP(): number {
  if (typeof navigator === 'undefined') return 40;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
  const isAndroid = /Android/.test(ua);
  return isIOS || isAndroid ? 16 : 40;
}

/**
 * Pre-scale factor applied to the source BEFORE the AI pass so that both the
 * (larger) intermediate AI output and the final output stay within the
 * device canvas budget. modelScale >= requested scale in every plan, so
 * constraining by modelScale bounds the final output too.
 */
function computeAiFit(srcW: number, srcH: number, modelScale: number) {
  const safeMP = detectSafeMaxMP();
  const srcMP = (srcW * srcH) / 1e6;
  const preScale = Math.min(
    1,
    AI_MAX_OUTPUT_DIM / (modelScale * Math.max(srcW, srcH)),
    Math.sqrt(safeMP / (modelScale * modelScale * srcMP)),
  );
  return { preScale, safeMP, fitted: preScale < 0.999 };
}

const AI_MAX_OUTPUT_DIM = 8192;

function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image data'));
    img.src = src;
  });
}

function drawToCanvas(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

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

/**
 * Classic engine core, shared by the live-preview effect and the AI engine's
 * zero-crash fallback ladder. Produces the result canvas for a given method.
 */
async function processClassicToCanvas(
  img: HTMLImageElement,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  method: UpscaleMethod,
  sharpen: boolean,
  isCancelled: () => boolean,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  if (method === 'lanczos') {
    // Read source ImageData from a same-size scratch canvas.
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = srcW;
    srcCanvas.height = srcH;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) throw new Error('Canvas unavailable');
    srcCtx.drawImage(img, 0, 0, srcW, srcH);
    const srcData = srcCtx.getImageData(0, 0, srcW, srcH);
    const dstData = await lanczosResample(srcData, outW, outH, isCancelled);
    if (!dstData) throw new Error('cancelled');
    if (sharpen) {
      const ok = await applyUnsharpMask(dstData, 0.6, isCancelled);
      if (!ok) throw new Error('cancelled');
    }
    ctx.putImageData(dstData, 0, 0);
  } else {
    // 'smooth' = bicubic via high-quality smoothing;
    // 'sharp'  = nearest-neighbor via imageSmoothingEnabled=false.
    ctx.imageSmoothingEnabled = method === 'smooth';
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, outW, outH);
    if (sharpen) {
      const outData = ctx.getImageData(0, 0, outW, outH);
      const ok = await applyUnsharpMask(outData, 0.6, isCancelled);
      if (!ok) throw new Error('cancelled');
      ctx.putImageData(outData, 0, 0);
    }
  }
  return canvas;
}

/**
 * Re-encode the PNG master result into the requested output format at
 * download time. JPG/BMP get a white background (no alpha support).
 */
async function encodeFromMaster(
  masterPng: string,
  mime: string,
  quality?: number,
): Promise<{ dataUrl: string; ext: string }> {
  if (mime === 'image/png') return { dataUrl: masterPng, ext: 'png' };
  const img = await loadImageFromSrc(masterPng);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  if (mime === 'image/jpeg' || mime === 'image/bmp') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  try {
    return { dataUrl: canvas.toDataURL(mime, quality), ext: extForMime(mime) };
  } catch {
    // BMP encoding is not supported by all browsers — fall back to PNG.
    return { dataUrl: canvas.toDataURL('image/png'), ext: 'png' };
  }
}

/**
 * Upscayl-style before/after comparison slider. Draggable via pointer
 * (mouse + touch), keyboard accessible (arrow keys), clips the BEFORE image
 * over the AFTER image.
 */
function CompareSlider({ beforeSrc, afterSrc, aspect }: { beforeSrc: string; afterSrc: string; aspect: number }) {
  const [pos, setPos] = useState(50);
  const [boxW, setBoxW] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBoxW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, next)));
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
    updateFromClientX(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) updateFromClientX(e.clientX);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setPos((p) => Math.max(0, p - 3)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setPos((p) => Math.min(100, p + 3)); }
  };

  return (
    <div
      ref={boxRef}
      role="slider"
      aria-label="Before and after comparison"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      tabIndex={0}
      className="relative w-full max-h-[45vh] cursor-ew-resize select-none overflow-hidden rounded-lg ring-1 ring-black/10 touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ring md:max-h-[72vh]"
      style={{ aspectRatio: `${aspect}` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <img src={afterSrc} alt="After — upscaled result" draggable={false} className="absolute inset-0 h-full w-full bg-muted object-contain" />
      <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pos}%` }}>
        <div className="relative h-full bg-muted" style={{ width: boxW > 0 ? `${boxW}px` : '100%' }}>
          <img src={beforeSrc} alt="Before — original" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.6)]" style={{ left: `calc(${pos}% - 1px)` }}>
        <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-lg">
          <GripVertical className="h-4 w-4" />
        </div>
      </div>
      <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Before</span>
      <span className="pointer-events-none absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">After</span>
    </div>
  );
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
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const originalUrlRef = useRef<string | null>(null);

  // --- AI engine state ---
  const [engine, setEngine] = useState<EngineId>('ai');
  const [aiQuality, setAiQuality] = useState<AiQuality>('fast');
  const [tile, setTile] = useState<TileChoice>('auto');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStage, setAiStage] = useState('');
  const [viewMode, setViewMode] = useState<'result' | 'compare'>('result');
  const [lastAiSig, setLastAiSig] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const abortRef = useRef<AbortController | null>(null);
  const upscalerCacheRef = useRef<Map<AiModelKey, Promise<MinimalUpscaler>>>(new Map());
  const activeUpscalerRef = useRef<MinimalUpscaler | null>(null);
  const backendRef = useRef<'webgl' | 'cpu' | null>(null);

  const aiSettingsSig = `${aiQuality}|${scale}|${tile}|${edgeEnhance}`;
  const aiStale = engine === 'ai' && lastAiSig !== null && aiSettingsSig !== lastAiSig && !!resultUrl;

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
    setNotice(null);
    setViewMode('result');
    setLastAiSig(null);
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

  // Revoke the object URL on unmount, stop any in-flight AI run and free the
  // cached model weights (revoke + abort + dispose hygiene).
  useEffect(() => {
    const upscalerCache = upscalerCacheRef.current;
    return () => {
      if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrlRef.current);
      }
      abortRef.current?.abort();
      activeUpscalerRef.current?.abort();
      upscalerCache.forEach((p) => { p.then((u) => u.dispose()).catch(() => { /* noop */ }); });
      upscalerCache.clear();
    };
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(originalUrlRef.current);
    originalUrlRef.current = null;
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null); setResultDims(null); setScale(2); setMethod('smooth'); setEdgeEnhance(false); setProcessing(false); setErrorMsg(null);
    setNotice(null); setViewMode('result'); setLastAiSig(null);
    setAiBusy(false); setAiProgress(0); setAiStage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleEngineChange = useCallback((next: EngineId) => {
    setEngine(next);
    setErrorMsg(null);
    if (next === 'classic' && scale > 4) setScale(4);
  }, [scale]);

  /**
   * Lazily instantiate (and cache) an on-device Upscaler for a model key.
   * Selects the WebGL backend when available with a CPU fallback, so the AI
   * engine can never hard-fail on device capability.
   */
  const getUpscaler = useCallback(async (modelKey: AiModelKey): Promise<MinimalUpscaler> => {
    const cached = upscalerCacheRef.current.get(modelKey);
    if (cached) return cached;
    const promise = (async () => {
      const [mod, tf] = await Promise.all([import('upscaler'), import('@tensorflow/tfjs')]);
      if (!backendRef.current) {
        try {
          const ok = await tf.setBackend('webgl');
          backendRef.current = ok ? 'webgl' : 'cpu';
        } catch {
          backendRef.current = 'cpu';
        }
        if (backendRef.current === 'cpu') {
          try { await tf.setBackend('cpu'); } catch { /* noop */ }
        }
        await tf.ready();
      }
      const spec = AI_MODELS[modelKey];
      const UpscalerCtor = mod.default as unknown as new (opts: { model: unknown }) => MinimalUpscaler;
      return new UpscalerCtor({ model: spec.def });
    })();
    promise.catch(() => upscalerCacheRef.current.delete(modelKey));
    upscalerCacheRef.current.set(modelKey, promise);
    // Memory-safety eviction: keep at most 2 models resident. Each Thick model
    // holds ~30 MB of weights as GPU/CPU tensors — on low-memory devices an
    // unbounded cache could accumulate 60+ MB and trigger an OOM kill. Evict
    // the least-recently-used instance (never the one being requested).
    const MAX_CACHED_MODELS = 2;
    while (upscalerCacheRef.current.size > MAX_CACHED_MODELS) {
      const oldestKey = upscalerCacheRef.current.keys().next().value;
      if (oldestKey === undefined || oldestKey === modelKey) break;
      const stale = upscalerCacheRef.current.get(oldestKey);
      upscalerCacheRef.current.delete(oldestKey);
      if (stale) {
        stale.then((u) => u.dispose()).catch(() => { /* already gone */ });
      }
    }
    return promise;
  }, []);

  // ---- Classic engine: live auto-preview (unchanged behavior) ----
  useEffect(() => {
    if (engine !== 'classic') return;
    if (!imgRef.current || !originalDims) return;
    const img = imgRef.current;
    // Cancellation flag (audit H-4): processing now yields to the UI between
    // row chunks, so inputs can change mid-run. The cleanup marks the run as
    // cancelled and every await point checks it before touching state.
    let cancelled = false;
    setProcessing(true);
    setErrorMsg(null);
    setNotice(null);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          // Auto-fit instead of refusing: shrink the effective scale so the
          // output stays inside the 8192px / 40 MP safety budget.
          const srcMP = (originalDims.width * originalDims.height) / 1e6;
          const maxSide = Math.max(originalDims.width, originalDims.height);
          const fitted = Math.min(scale, MAX_OUTPUT_DIM / maxSide, Math.sqrt(MAX_OUTPUT_PIXELS / (scale * scale * srcMP)));
          if (fitted < 1) {
            if (cancelled) return;
            setErrorMsg('This source image is too large for the browser to process safely. Try a smaller image.');
            setResultUrl(null);
            setResultDims(null);
            setProcessing(false);
            return;
          }
          const effScale = Math.floor(fitted * 1000) / 1000;
          const target = {
            width: Math.max(1, Math.round(originalDims.width * effScale)),
            height: Math.max(1, Math.round(originalDims.height * effScale)),
          };
          if (effScale < scale - 0.001) {
            setNotice(`Output auto-fitted to ${target.width}×${target.height} px to stay within this device's safe processing budget (requested ${scale}×).`);
          }
          const canvas = await processClassicToCanvas(img, originalDims.width, originalDims.height, target.width, target.height, method, edgeEnhance, () => cancelled);
          if (cancelled) return; // superseded by a newer run
          const dataUrl = canvas.toDataURL('image/png');
          setResultUrl(dataUrl);
          setResultDims({ w: target.width, h: target.height });
        } catch (err) {
          // Never crash the page on huge images / OOM — surface it to the user.
          if (!cancelled) {
            if (err instanceof Error && err.message === 'cancelled') return;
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
  }, [engine, originalDims, scale, method, edgeEnhance]);

  // ---- AI engine: Upscayl-style on-device run ----
  const runAiUpscale = useCallback(async () => {
    const img = imgRef.current;
    const dims = originalDims;
    if (!img || !dims || aiBusy) return;
    const controller = new AbortController();
    abortRef.current = controller;
    const isCancelled = () => controller.signal.aborted;
    setAiBusy(true);
    setAiProgress(0);
    setAiStage('Preparing engine…');
    setErrorMsg(null);
    setNotice(null);
    setViewMode('result');
    setLastAiSig(`${aiQuality}|${scale}|${tile}|${edgeEnhance}`);
    try {
      const plan = resolveAiPlan(aiQuality, scale);
      const spec = AI_MODELS[plan.modelKey];
      const fit = computeAiFit(dims.width, dims.height, spec.scale);
      const preW = Math.max(1, Math.round(dims.width * fit.preScale));
      const preH = Math.max(1, Math.round(dims.height * fit.preScale));

      // Source canvas — RGB (AI models are 3-channel); transparency is
      // flattened onto white so logos/overlays still upscale predictably.
      setAiStage('Preparing source…');
      setAiProgress(2);
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = preW;
      srcCanvas.height = preH;
      const srcCtx = srcCanvas.getContext('2d');
      if (!srcCtx) throw new Error('Canvas unavailable');
      srcCtx.imageSmoothingEnabled = true;
      srcCtx.imageSmoothingQuality = 'high';
      srcCtx.fillStyle = '#ffffff';
      srcCtx.fillRect(0, 0, preW, preH);
      srcCtx.drawImage(img, 0, 0, preW, preH);
      try {
        const d = srcCtx.getImageData(0, 0, preW, preH).data;
        let hasAlpha = false;
        for (let i = 3; i < d.length; i += 4) { if (d[i] < 250) { hasAlpha = true; break; } }
        if (hasAlpha) {
          setNotice('Transparency is flattened to a white background for the AI engine (RGB models). Switch to the Classic engine to keep transparency.');
        }
      } catch { /* alpha probe is best-effort */ }

      if (isCancelled()) return;
      setAiStage(`Loading AI model — Real-ESRGAN ${plan.modelKey.startsWith('thick') ? 'Thick' : 'Slim'} ${spec.scale}× (${spec.weightsMB} MB, cached after first use)…`);
      setAiProgress(4);
      const upscaler = await getUpscaler(plan.modelKey);
      activeUpscalerRef.current = upscaler;
      if (backendRef.current === 'cpu') {
        setNotice((n) => n ?? 'GPU (WebGL) unavailable on this device — running on the CPU backend, which is slower.');
      }
      if (isCancelled()) return;

      const patchSize = tile === 'auto' ? spec.autoPatch : tile;
      setAiStage(`Upscaling ${preW}×${preH} → ${preW * spec.scale}×${preH * spec.scale} px · tile ${patchSize}px…`);
      setAiProgress(6);
      let outDataUrl: string;
      try {
        outDataUrl = await upscaler.upscale(srcCanvas, {
          patchSize,
          padding: 4,
          output: 'base64',
          progress: (p) => {
            if (isCancelled()) upscaler.abort();
            setAiProgress(Math.min(88, 6 + Math.round(p * 82)));
          },
        });
      } catch (err) {
        if (isCancelled()) throw err;
        // Zero-crash ladder step 2: retry with smaller tiles (lower memory).
        console.warn('AI upscale failed at default tile size — retrying with 64px tiles', err);
        setAiStage('Retrying with smaller tiles…');
        setAiProgress(6);
        outDataUrl = await upscaler.upscale(srcCanvas, {
          patchSize: 64,
          padding: 4,
          output: 'base64',
          progress: (p) => {
            if (isCancelled()) upscaler.abort();
            setAiProgress(Math.min(88, 6 + Math.round(p * 82)));
          },
        });
      }
      if (isCancelled()) { setAiStage('Stopped'); return; }

      setAiProgress(90);
      setAiStage('Finalizing…');
      const aiImg = await loadImageFromSrc(outDataUrl);
      let outCanvas = drawToCanvas(aiImg, aiImg.naturalWidth, aiImg.naturalHeight);
      // Exact-scale refinement: run the nearest AI model, then Lanczos-resample
      // to the exact requested factor (3x, 6x, Max 2x).
      if (plan.postTo !== null) {
        const finalW = Math.max(1, Math.round(preW * scale));
        const finalH = Math.max(1, Math.round(preH * scale));
        if (finalW !== outCanvas.width || finalH !== outCanvas.height) {
          setAiStage(`Resampling to ${scale}× exact (${finalW}×${finalH} px)…`);
          setAiProgress(92);
          const octx = outCanvas.getContext('2d');
          if (!octx) throw new Error('Canvas unavailable');
          const srcData = octx.getImageData(0, 0, outCanvas.width, outCanvas.height);
          const dst = await lanczosResample(srcData, finalW, finalH, isCancelled);
          if (!dst) { setAiStage('Stopped'); return; }
          const next = document.createElement('canvas');
          next.width = finalW;
          next.height = finalH;
          const nctx = next.getContext('2d');
          if (!nctx) throw new Error('Canvas unavailable');
          nctx.putImageData(dst, 0, 0);
          outCanvas = next;
        }
      }
      if (edgeEnhance) {
        setAiStage('Enhancing edges…');
        setAiProgress(95);
        const ectx = outCanvas.getContext('2d');
        if (!ectx) throw new Error('Canvas unavailable');
        const ed = ectx.getImageData(0, 0, outCanvas.width, outCanvas.height);
        const ok = await applyUnsharpMask(ed, 0.6, isCancelled);
        if (!ok) { setAiStage('Stopped'); return; }
        ectx.putImageData(ed, 0, 0);
      }
      setAiProgress(97);
      setAiStage('Encoding result…');
      const pngUrl = outCanvas.toDataURL('image/png');
      if (fit.fitted) {
        setNotice((n) => n ?? `Source auto-adjusted to ${preW}×${preH} px so the ${spec.scale}× AI pass and ${scale}× output stay within this device's canvas limits.`);
      }
      setResultUrl(pngUrl);
      setResultDims({ w: outCanvas.width, h: outCanvas.height });
      setViewMode('result');
      setAiProgress(100);
      setAiStage('Done');
    } catch (err) {
      if (isCancelled()) { setAiStage('Stopped'); setAiProgress(0); return; }
      console.error('AI upscale failed', err);
      // Zero-crash ladder final step: complete with the classic Lanczos engine.
      const curImg = imgRef.current;
      const curDims = originalDims;
      if (curImg && curDims) {
        try {
          setNotice('AI engine could not run on this device (WebGL may be unavailable or out of memory). Completed with the Lanczos engine instead.');
          setAiStage('Fallback: Lanczos engine…');
          const target = computeCappedDims(curDims.width, curDims.height, scale);
          const canvas = await processClassicToCanvas(curImg, curDims.width, curDims.height, target.width, target.height, 'lanczos', edgeEnhance, isCancelled);
          if (isCancelled()) return;
          setResultUrl(canvas.toDataURL('image/png'));
          setResultDims({ w: canvas.width, h: canvas.height });
          setViewMode('result');
          setAiProgress(100);
          setAiStage('Done (fallback)');
          return;
        } catch (err2) {
          if (err2 instanceof Error && err2.message === 'cancelled') return;
          console.error('Fallback engine also failed', err2);
        }
      }
      setErrorMsg('Upscaling failed — the image may be too large for this device. Try a smaller image or a lower scale.');
    } finally {
      setAiBusy(false);
      activeUpscalerRef.current = null;
    }
  }, [aiBusy, aiQuality, scale, tile, edgeEnhance, originalDims, getUpscaler]);

  const stopAi = useCallback(() => {
    abortRef.current?.abort();
    activeUpscalerRef.current?.abort();
  }, []);

  const handleDownload = useCallback(() => {
    void (async () => {
      const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
      const suffix = engine === 'ai' ? `${scale}x-ai` : `${scale}x-${method}`;
      if (!resultUrl || !resultDims) return;

      // PDF — jsPDF with the PNG master of the processed canvas.
      if (format === 'pdf') {
        const { w, h } = resultDims;
        const orientation = w >= h ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
        pdf.addImage(resultUrl, 'PNG', 0, 0, w, h, undefined, 'FAST');
        pdf.save(`${baseName}-${suffix}.pdf`);
        return;
      }

      // PNG / JPG / WebP / BMP / Original-format — encode from the PNG master.
      let mime = mimeForFormat(format);
      if (format === 'original') {
        const t = originalFile?.type || '';
        mime = (t === 'image/jpeg' || t === 'image/webp') ? t : 'image/png';
      }
      const quality = (mime === 'image/jpeg' || mime === 'image/webp') ? 0.92 : undefined;
      const { dataUrl, ext } = await encodeFromMaster(resultUrl, mime, quality);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${baseName}-${suffix}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    })();
  }, [resultUrl, resultDims, originalFile, scale, method, format, engine]);

  const hasImage = !!originalUrl;
  const aiPlan = resolveAiPlan(aiQuality, scale);
  const aiPlanSpec = AI_MODELS[aiPlan.modelKey];
  const aiFitPreview = originalDims ? computeAiFit(originalDims.width, originalDims.height, aiPlanSpec.scale) : null;
  const classicDims = originalDims ? computeCappedDims(originalDims.width, originalDims.height, scale) : null;
  const engineSuffix = engine === 'ai' ? 'AI' : method === 'smooth' ? 'Smooth' : method === 'sharp' ? 'Sharp' : 'Lanczos';
  return (
    <ImageToolShell icon={Maximize} title="Image Upscaler" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${scale}x · ${engineSuffix} · ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl || processing || aiBusy }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Upscaler"
      seoDescription="Upscale any image 2x, 3x, or 4x. 3 methods: smooth (bicubic), sharp (nearest), Lanczos (3-lobe high quality). Edge-enhance toggle. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={(
        <div className="flex w-full flex-col items-center gap-3">
          {resultUrl && originalUrl && !aiBusy && (
            <div className="flex rounded-lg border border-border/60 bg-muted/60 p-1">
              <button type="button" onClick={() => setViewMode('result')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all ${viewMode === 'result' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted'}`}>
                <Maximize className="h-3 w-3" /> Result
              </button>
              <button type="button" onClick={() => setViewMode('compare')} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all ${viewMode === 'compare' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted'}`}>
                <Columns2 className="h-3 w-3" /> Compare
              </button>
            </div>
          )}
          {aiBusy && originalUrl ? (
            <div className="relative w-full">
              <img src={originalUrl} alt="Original being upscaled" className="block max-h-[45vh] w-full object-contain opacity-50 md:max-h-[72vh]" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 p-6">
                <p className="max-w-sm text-center text-xs font-semibold text-foreground">{aiStage}</p>
                <Progress value={aiProgress} className="max-w-sm" />
                <p className="font-mono text-[10px] text-muted-foreground">{aiProgress}% · running on-device</p>
                <Button variant="outline" size="sm" onClick={stopAi}>Stop</Button>
              </div>
            </div>
          ) : viewMode === 'compare' && resultUrl && originalUrl && originalDims ? (
            <CompareSlider beforeSrc={originalUrl} afterSrc={resultUrl} aspect={originalDims.width / originalDims.height} />
          ) : resultUrl ? (
            <img src={resultUrl} alt="Upscaled preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" />
          ) : (
            <Zap className={`h-8 w-8 text-white/80 ${processing || aiBusy ? 'animate-spin' : ''}`} />
          )}
        </div>
      )}
      rightPane={<>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Engine</label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => handleEngineChange('ai')} className={`flex flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-all ${engine === 'ai' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
              <span className="text-xs font-bold inline-flex items-center gap-1.5"><Sparkles className="h-3 w-3" /> AI Engine</span>
              <span className={`text-[10px] font-medium ${engine === 'ai' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>Real-ESRGAN on-device</span>
            </button>
            <button type="button" onClick={() => handleEngineChange('classic')} className={`flex flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-all ${engine === 'classic' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
              <span className="text-xs font-bold inline-flex items-center gap-1.5"><Layers className="h-3 w-3" /> Classic Engine</span>
              <span className={`text-[10px] font-medium ${engine === 'classic' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>Bicubic · Nearest · Lanczos</span>
            </button>
          </div>
        </div>
        {engine === 'ai' ? (
          <>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">AI Model</label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setAiQuality('fast')} className={`flex flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-all ${aiQuality === 'fast' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
                  <span className="text-xs font-bold inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> Fast</span>
                  <span className={`text-[10px] font-medium ${aiQuality === 'fast' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>Real-ESRGAN Slim · light &amp; quick</span>
                </button>
                <button type="button" onClick={() => setAiQuality('max')} className={`flex flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-all ${aiQuality === 'max' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>
                  <span className="text-xs font-bold inline-flex items-center gap-1.5"><Gauge className="h-3 w-3" /> Max Detail</span>
                  <span className={`text-[10px] font-medium ${aiQuality === 'max' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>Real-ESRGAN Thick · best detail</span>
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Scale Factor</label>
              <div className="grid grid-cols-5 gap-2">
                {([2, 3, 4, 6, 8] as AiScale[]).map((s) => (
                  <button key={s} type="button" onClick={() => setScale(s)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${scale === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s}x</button>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Model: Real-ESRGAN {aiPlan.modelKey.startsWith('thick') ? 'Thick' : 'Slim'} {aiPlanSpec.scale}×{aiPlan.postTo ? ` → ${scale}× Lanczos refine` : ''} · ~{aiPlanSpec.weightsMB} MB weights
              </p>
              {mounted && originalDims && aiFitPreview && (
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {originalDims.width}×{originalDims.height} → <span className="font-bold text-foreground">{Math.max(1, Math.round(originalDims.width * aiFitPreview.preScale * scale))}×{Math.max(1, Math.round(originalDims.height * aiFitPreview.preScale * scale))}</span> px
                  {aiFitPreview.fitted && <span className="ml-1 font-semibold text-amber-500">(auto-fitted to device limits)</span>}
                </p>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Tile Size · Advanced</label>
              <div className="grid grid-cols-4 gap-2">
                {(['auto', 64, 128, 256] as TileChoice[]).map((t) => (
                  <button key={String(t)} type="button" onClick={() => setTile(t)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${tile === t ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{t === 'auto' ? 'Auto' : `${t}px`}</button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Upscale Method</label>
              <div className="grid grid-cols-3 gap-2">
                {(['smooth', 'sharp', 'lanczos'] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMethod(m)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${method === m ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{m === 'smooth' ? 'Smooth' : m === 'sharp' ? 'Sharp' : 'Lanczos'}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Scale Factor</label>
              <div className="grid grid-cols-3 gap-2">
                {[2, 3, 4].map((s) => (
                  <button key={s} type="button" onClick={() => setScale(s)} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all ${scale === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{s}x</button>
                ))}
              </div>
              {classicDims && originalDims && (
                <p className="mt-2 text-[10px] text-muted-foreground">
                  {originalDims.width}×{originalDims.height} → <span className="font-bold text-foreground">{classicDims.width}×{classicDims.height}</span> px
                  {classicDims.capped && <span className="ml-1 font-semibold text-amber-500">(auto-fitted)</span>}
                </p>
              )}
            </div>
          </>
        )}
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Edge Enhance</label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <Checkbox checked={edgeEnhance} onCheckedChange={(v) => setEdgeEnhance(Boolean(v))} />
            <span className="text-xs font-medium text-foreground inline-flex items-center gap-1.5">
              <Wand2 className="h-3 w-3 text-muted-foreground" /> Apply unsharp mask
            </span>
          </label>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(['original', 'png', 'jpg', 'webp', 'pdf', 'bmp'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFormat(f)} title={FORMAT_DESCRIPTIONS[f]} className={`px-1 py-1.5 rounded-md text-xs font-bold transition-all no-underline text-center ${format === f ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}>{FORMAT_LABELS[f]}</button>
            ))}
          </div>
        </div>
        {engine === 'ai' && (
          <>
            {notice && (
              <div className="rounded-lg border border-border/60 bg-muted/50 p-3">
                <p className="text-[11px] leading-relaxed text-muted-foreground">{notice}</p>
              </div>
            )}
            {aiStale && !aiBusy && (
              <div className="rounded-lg border border-border/60 bg-muted/40 p-3">
                <p className="text-[11px] leading-relaxed text-foreground">Settings changed since the last run — press <span className="font-bold">Start AI Upscale</span> to apply them.</p>
              </div>
            )}
            {aiBusy ? (
              <div className="rounded-lg border border-border/60 bg-muted/40 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-foreground">{aiStage || 'Working…'}</p>
                  <span className="font-mono text-[10px] text-muted-foreground">{aiProgress}%</span>
                </div>
                <Progress value={aiProgress} />
                <Button variant="outline" size="sm" onClick={stopAi} className="mt-3 w-full">Stop</Button>
              </div>
            ) : (
              <div className="border-t border-border/40 pt-4">
                <Button onClick={runAiUpscale} disabled={!originalDims} className="w-full h-11 font-semibold">
                  <Sparkles className="h-4 w-4 mr-2" /> Start AI Upscale · {scale}x
                </Button>
                <p className="mt-2 text-center text-[10px] text-muted-foreground inline-flex w-full items-center justify-center gap-1"><Shield className="h-3 w-3" /> Runs 100% on this device — your image is never uploaded.</p>
              </div>
            )}
          </>
        )}
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl || processing || aiBusy} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {scale}x · {engineSuffix} · {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Sparkles, title: 'Real-ESRGAN AI Engine', desc: 'Upscayl-style AI super-resolution that runs 100% on your device via TensorFlow.js — tiled processing, live progress, Stop button. Fast (Slim) and Max Detail (Thick) quality tiers, scales 2x to 8x.' },
        { icon: Maximize, title: '3 Classic Methods', desc: 'Smooth (bicubic), Sharp (nearest-neighbor, keeps hard pixel edges), or Lanczos 3-lobe resampling — instant live preview for pixel art and quick jobs.' },
        { icon: Columns2, title: 'Before/After Compare', desc: 'Drag the Upscayl-style compare slider to check the original against the upscaled result pixel-for-pixel. Mouse, touch, and keyboard accessible.' },
        { icon: Shield, title: '100% Private & Unlimited', desc: 'No upload, no signup, no watermark, no usage limits. AI runs in your browser (weights load once from our static hosting); images never touch a server.' },
        { icon: Star, title: 'Up to 8x · 6 Formats', desc: 'Scale 2x–8x (AI) or 2x–4x (classic) and export as PNG (lossless), JPG, WebP, PDF, BMP, or source-matched format. No watermark.' },
        { icon: Cpu, title: 'Zero-Crash Safeguards', desc: 'Tiled AI inference, per-device canvas budgets with transparent auto-fit, tile-retry ladder, and a Lanczos fallback engine — heavy images never crash the page.' },
      ]}
      faqs={[
        { q: 'What is the difference between Smooth, Sharp, and Lanczos?', a: 'Smooth uses bicubic interpolation (imageSmoothingEnabled + high quality) — soft, natural results. Sharp uses nearest-neighbor (imageSmoothingEnabled=false) — blocky, pixelated, keeps hard edges, great for pixel art. Lanczos implements 3-lobe Lanczos resampling (sinc(x)·sinc(x/3)) manually on ImageData — the sharpest classic method, ideal for photos but slower.' },
        { q: 'How does the AI engine work?', a: 'The AI engine runs Real-ESRGAN — the same open super-resolution family used by Upscayl — entirely inside your browser with TensorFlow.js. The image is split into overlapping tiles, each tile is enhanced by the neural network on your GPU (WebGL) or CPU, and the tiles are stitched back together seamlessly. Model weights load once from our static hosting and are then cached by your browser. Your image itself never leaves your device.' },
        { q: 'What is the difference between Fast and Max Detail?', a: 'Fast uses the Real-ESRGAN Slim family (~1 MB weights) — quick to load and fast to run, great for most photos. Max Detail uses the Real-ESRGAN Thick family (~29 MB weights) — a deeper network that recovers more fine detail, at the cost of a larger first-time download and slower processing. Both run on-device.' },
        { q: 'What does Edge Enhance do?', a: 'It runs an unsharp mask after upscaling: sharpened = original + 0.6 × (original − blurred), where the blurred image is a 3×3 box blur of the upscaled pixels. This boosts edges and fine detail. It is off by default — turn it on when an upscaled photo looks too soft. It works with both the AI and classic engines.' },
        { q: 'Is the upscaler free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. The AI engine (all scales up to 8x) and all three classic methods are available to everyone, unlimited.' },
        { q: 'What is the max upscale factor and size?', a: 'The AI engine scales up to 8x (2x, 3x, 4x, 6x, 8x); the classic engine covers 2x–4x. To protect your browser from running out of memory, outputs are auto-fitted to a per-device canvas budget (~16 MP on iOS/Android, ~40 MP on desktop) — the tool transparently adjusts very large jobs and always shows the real output dimensions before you download. Instead of refusing work, it adapts, so effectively any image can be processed on any device.' },
        { q: 'Why is the first AI upscale slower?', a: 'On the first run the neural network weights (about 1 MB for Fast, 29 MB for Max Detail) are downloaded from our static hosting and your GPU compiles the model shaders. After that everything is cached and runs much faster. The progress bar and stage text show exactly what is happening.' },
        { q: 'Does the AI engine keep transparency?', a: 'The Real-ESRGAN models are 3-channel RGB networks, so the AI engine flattens transparent areas onto a white background (you get a notice when this happens). If you need to preserve transparency, use the Classic engine — Smooth, Sharp, and Lanczos all keep the alpha channel.' },
        { q: 'Can I stop a long AI upscale?', a: 'Yes — a Stop button appears next to the progress bar (and over the preview) while the AI engine is running. It aborts the tiled inference immediately and safely; you can change settings and start again at any time.' },
        { q: 'Does my image leave my device?', a: 'No. All processing — AI tiles, Lanczos resampling, sharpening, encoding — happens in your browser. The only network request is the one-time download of the AI model weights from our static hosting; your image is never uploaded to any server.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Upscaler?</h3>
          <p>
            An <strong>image upscaler</strong> is a tool that takes a small image and produces a larger version of it — 2×, 3×, or even 8× the original dimensions. Instead of settling for a tiny thumbnail or a pixelated stretch, you get a bigger image that holds up at full size on a website, a print layout, or a slide deck.
          </p>
          <p>
            This tool gives you two engines in one place: a <strong>Real-ESRGAN AI engine</strong> (the same open-source super-resolution family that powers the Upscayl desktop app) that runs entirely on your device, and three <strong>classic resampling methods</strong> — Smooth (bicubic), Sharp (nearest-neighbor), and Lanczos (3-lobe high-quality resampling) — plus an optional Edge Enhance unsharp mask.
          </p>

          <h3>New: AI Upscaling with Real-ESRGAN (Upscayl-Style, Fully On-Device)</h3>
          <p>
            The AI engine brings desktop-class super-resolution to the browser. Press <strong>Start AI Upscale</strong> and the selected Real-ESRGAN model enhances your image tile by tile on your own GPU (WebGL) or CPU — with a live progress bar, a stage readout, and a Stop button, just like Upscayl. Nothing is uploaded: the model weights load once from static hosting (about 1 MB for Fast, 29 MB for Max Detail) and are cached by your browser afterwards.
          </p>
          <p>
            Pick <strong>Fast</strong> (Real-ESRGAN Slim) for a light, quick model, or <strong>Max Detail</strong> (Real-ESRGAN Thick) for the deepest detail recovery. Scales 2×, 3×, 4×, 6×, and 8× are supported — non-native factors are refined to the exact size with Lanczos resampling after the AI pass. A tiled <strong>Tile Size</strong> control (Auto, 64, 128, 256 px) lets you trade memory for speed on very large images.
          </p>
          <p>
            Safety is built in: inference runs on overlapping tiles so memory stays bounded; very large outputs are transparently auto-fitted to a per-device canvas budget (~16 MP on iOS/Android, ~40 MP on desktop); if the GPU runs out of memory the engine retries with smaller tiles; and if AI is unavailable at all it falls back to the Lanczos engine with a notice — the page never crashes.
          </p>

          <h3>Why Use Our Free Image Upscaler?</h3>
          <p>Here are five reasons people pick this upscaler over a desktop editor:</p>
          <ul>
            <li>
              <strong>Real AI on-device, unlimited.</strong> The Real-ESRGAN engine recovers plausible detail (hair, texture, edges) the way Upscayl does — but with no install, no signup, no watermark, and no usage limits. Your image never leaves the device.
            </li>
            <li>
              <strong>Three classic methods for instant results.</strong> Smooth uses bicubic interpolation for soft, natural results — great for photos. Sharp uses nearest-neighbor for blocky, pixel-perfect edges — great for pixel art. Lanczos implements 3-lobe Lanczos resampling (<code>sinc(x)·sinc(x/3)</code>) manually on ImageData for the sharpest classic upscale available.
            </li>
            <li>
              <strong>2×–8× scale factors.</strong> Pick the multiplier that fits your target use. A 4× upscale on a 1024×1024 source gives you 4096×4096 — large enough for a 4K wallpaper or a print-ready poster; the AI engine goes up to 8×.
            </li>
            <li>
              <strong>Upscayl-style Before/After compare.</strong> Drag the compare slider to inspect the result against the original at the same scale — mouse, touch, and keyboard all work.
            </li>
            <li>
              <strong>Six output formats.</strong> Save as PNG (lossless), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or source-matched format. Outputs are auto-fitted to device-safe budgets to prevent crashes.
            </li>
          </ul>

          <h3>How Image Upscaling Works: A Simple Explanation</h3>
          <p>
            When you make an image bigger, every source pixel has to cover more destination pixels. The question is: what color does each new destination pixel get? The engines answer that question differently — and the answer is what gives each engine its character.
          </p>
          <p>
            <strong>Smooth (bicubic)</strong> uses the Canvas API built-in high-quality smoothing (<code>imageSmoothingEnabled = true, imageSmoothingQuality = &quot;high&quot;</code>). For each destination pixel, the browser looks at a 4×4 neighborhood of source pixels and weights them by a smooth cubic curve. The result is a soft, natural upscale that works well on photos. <strong>Sharp (nearest-neighbor)</strong> turns smoothing off (<code>imageSmoothingEnabled = false</code>) — each destination pixel just takes the color of the nearest source pixel. The result is blocky, pixel-perfect, and preserves hard edges. Use this for pixel art and retro graphics. <strong>Lanczos</strong> implements the 3-lobe Lanczos kernel (<code>L(x) = sinc(x) · sinc(x/3)</code>) on ImageData, with 6 taps per output pixel (3 each side). The kernel uses a sinc function, which preserves high-frequency detail better than bicubic — the result is the sharpest classic upscale, ideal for photos where you want maximum detail.
          </p>
          <p>
            <strong>The AI engine</strong> works differently: a convolutional neural network (Real-ESRGAN) has been trained on millions of image pairs to predict what plausible high-resolution detail should look like. Instead of averaging neighboring pixels, it synthesizes edges, textures, and fine structure — which is why AI upscales can look genuinely sharper rather than just smoother. The model runs on overlapping tiles (with padding to avoid seams), which also keeps memory usage bounded on any device.
          </p>
          <p>
            The optional <strong>Edge Enhance</strong> step runs an unsharp mask after the upscale (in both engines). It blurs the upscaled image with a 3×3 box blur, then adds 60% of the difference between the original and blurred versions back to the original. This boosts edges and fine detail — useful when an upscaled photo looks a touch too soft. All of this runs in plain JavaScript inside your browser.
          </p>

          <h3>Step-by-Step: Using the Image Upscaler</h3>
          <p>Follow these steps to upscale any image:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The original filename and dimensions appear in the info bar.
            </li>
            <li>
              <strong>Pick an engine.</strong> The AI Engine (default) gives Upscayl-style neural super-resolution with scales up to 8×. The Classic Engine gives instant live-preview resampling with Smooth, Sharp, and Lanczos methods at 2×–4×.
            </li>
            <li>
              <strong>Configure and run.</strong> AI: choose Fast or Max Detail, a scale (2×–8×), optionally a tile size and Edge Enhance, then press <strong>Start AI Upscale</strong> and watch the progress bar (press Stop any time). Classic: pick a method and scale — the preview updates instantly.
            </li>
            <li>
              <strong>Compare, pick a format, and download.</strong> Toggle <strong>Compare</strong> and drag the slider to check details. Choose PNG (lossless, best for sharp results), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or source-matched format, then click Download. The file saves with a name like <code>myphoto-4x-ai.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Image Upscaling</h3>
          <p>Here are three real jobs where an upscaler is the right pick:</p>
          <ul>
            <li>
              <strong>Small product photo to large hero banner.</strong> A seller has a 800×800 product shot but needs a 2400×2400 hero image for the storefront. They upload it, pick the AI engine at 3× with Max Detail, and get a crisp 2400×2400 image that holds up at full-screen size.
            </li>
            <li>
              <strong>Old low-res photo to printable size.</strong> A family historian has a 600×400 scan of a 1980s photo. They upload it, pick the AI engine at 4×, and get a 2400×1600 image — large enough for an 8×5-inch print at 300 DPI, with faces and text genuinely clearer than the original.
            </li>
            <li>
              <strong>Pixel art to large poster.</strong> An indie developer has a 256×256 pixel-art character and needs a 1024×1024 version for marketing. They switch to the Classic engine, pick Sharp (nearest-neighbor), set 4× upscale, and get a 1024×1024 image with perfectly crisp block edges — exactly what pixel art needs.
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
          <p>These terms show up a lot when people talk about image upscaling. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Real-ESRGAN</strong></dt>
              <dd>An open-source neural network for image super-resolution (the family used by the Upscayl desktop app). It was trained to restore realistic detail from low-resolution inputs. This tool runs Real-ESRGAN models in your browser via TensorFlow.js — no server involved.</dd>
            </div>
            <div>
              <dt><strong>Tile Size / Patching</strong></dt>
              <dd>AI inference runs on small square patches of the image (e.g. 128×128 px) with overlapping padding so tiles blend seamlessly. Smaller tiles use less memory; larger tiles are faster. The Tile Size control maps to this, and Auto picks a sensible default per model.</dd>
            </div>
            <div>
              <dt><strong>Bicubic Interpolation</strong></dt>
              <dd>A smooth classic upscaling method that looks at a 4×4 neighborhood of source pixels and weights them by a cubic curve. The result is a soft, natural-looking upscale that works well on photos. The Smooth mode uses the browser built-in bicubic smoothing.</dd>
            </div>
            <div>
              <dt><strong>Nearest-Neighbor</strong></dt>
              <dd>The simplest classic method: each destination pixel takes the color of the nearest source pixel. No smoothing, no averaging. The result is blocky, pixel-perfect, and preserves hard edges — perfect for pixel art and retro graphics. The Sharp mode uses this.</dd>
            </div>
            <div>
              <dt><strong>Lanczos Resampling</strong></dt>
              <dd>A high-quality classic method based on the Lanczos kernel: <code>L(x) = sinc(x) · sinc(x/3)</code>. Uses 6 taps per output pixel (3 on each side). Preserves high-frequency detail better than bicubic, producing the sharpest classic photo upscale.</dd>
            </div>
            <div>
              <dt><strong>Unsharp Mask</strong></dt>
              <dd>An image sharpening technique: <code>sharpened = original + amount × (original − blurred)</code>. The blurred image is typically a small box or Gaussian blur of the original. The Edge Enhance toggle applies an unsharp mask with amount = 0.6 and a 3×3 box blur.</dd>
            </div>
            <div>
              <dt><strong>Scale Factor</strong></dt>
              <dd>The multiplier applied to both width and height of the source. 2× doubles each dimension (and quadruples the pixel count); 4× quadruples each dimension (and multiplies the pixel count by 16); 8× multiplies the pixel count by 64.</dd>
            </div>
            <div>
              <dt><strong>Auto-Fit (Device-Safe Budget)</strong></dt>
              <dd>A safety system that adapts very large jobs instead of crashing: outputs are transparently scaled to a per-device canvas budget (~16 MP on iOS/Android, ~40 MP on desktop, 8192px max side). The actual output dimensions are always shown before you download.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your upscaled images will look as sharp and natural as possible:</p>
          <ul>
            <li>
              <strong>Match the engine to the source.</strong> Use the AI engine for photos, scans, and artwork where you want recovered detail. Use the Classic engine for pixel art and hard-edged graphics (Sharp), or when you need an instant preview. Picking the right engine beats cranking the scale on the wrong one.
            </li>
            <li>
              <strong>Start with 2× and grow it.</strong> 2× is usually plenty for most web uses. Jump to 4× or 8× only when you actually need the bigger dimensions — bigger output means bigger file size and slower processing.
            </li>
            <li>
              <strong>Try Max Detail for scans and faces.</strong> The Thick model recovers more fine structure than Slim — worth the extra first-time download for old photos, textures, and text-heavy images. For screenshots of UI, Fast is often indistinguishable and much quicker.
            </li>
            <li>
              <strong>Pick the right format.</strong> PNG keeps the most detail and supports transparency — best for logos and graphics (note: the AI engine flattens transparency to white; use Classic to keep alpha). JPG is smallest and best for photos. For Sharp-mode pixel art, always use PNG — JPG compression blurs block edges.
            </li>
            <li>
              <strong>Be realistic about tiny sources.</strong> A 64×64 image upscaled 8× will not look like a real 512×512 photo — there is little detail to recover. AI upscaling works best when the source already has reasonable resolution (at least 200×200 or so).
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These mistakes cause most upscale problems:</p>
          <ul>
            <li>
              <strong>Using Smooth on pixel art.</strong> Bicubic smoothing blurs the hard block edges that make pixel art look right. Always use Sharp (nearest-neighbor) for pixel art, logos, and graphics with crisp lines.
            </li>
            <li>
              <strong>Using Sharp on photos.</strong> Nearest-neighbor on a photo produces a blocky, chunky result that looks low-quality. For photos, use the AI engine or Smooth/Lanczos.
            </li>
            <li>
              <strong>Over-using Edge Enhance.</strong> The unsharp mask boosts edges, but too much of it (combined with Lanczos) can produce harsh, over-sharpened halos around subjects. Toggle it off if the result looks crunchy.
            </li>
            <li>
              <strong>Forgetting the AI engine flattens transparency.</strong> If a PNG logo has transparent regions and you want them kept, use the Classic engine — the RGB AI models composite onto white.
            </li>
          </ul>

          <h3>Image Upscaler vs Other Image Size Tools</h3>
          <p>
            A <strong>bulk image resizer</strong> is for changing many images at once to a target size — usually smaller. It is fast and uniform, but it does not add detail. An <strong>image upscaler</strong> is the opposite: it takes one small image and produces a bigger version, keeping the result as sharp as possible. Pick a bulk resizer when you have a folder of photos that need to shrink to the same size; pick an upscaler when you have one small image that needs to get bigger.
          </p>
          <p>
            Many <strong>&quot;AI upscaler&quot; websites</strong> run the neural network on their servers: your image is uploaded, processed, and returned — often behind credits, watermarks, or fees, and your files leave your device. This tool is different: the Real-ESRGAN models run inside your own browser via TensorFlow.js, so you get the AI quality with zero uploads, zero signup, zero watermarks, and no usage limits — the same privacy model as the classic engines. The trade-off of on-device AI is that the first run downloads the model weights (1–29 MB) and large jobs take longer than a data center would — a fair price for total privacy.
          </p>

          <h3>Ready to Upscale Your Images?</h3>
          <p>
            You now know what an image upscaler is, how each engine works, who uses them, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, pick the AI engine (or a classic method), set the scale factor, and press Start. In a few seconds you will have a larger, sharper image ready to use. It is free, private, and runs entirely inside your browser.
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
