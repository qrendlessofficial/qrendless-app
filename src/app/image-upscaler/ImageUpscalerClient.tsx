'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import type { RefObject } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Columns2, Cpu, Download, Eye, Gauge, GripVertical, Loader2, Maximize, Shield, Sparkles, Star, Wand2, Zap } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { jsPDF } from 'jspdf';
// AI engine (100% on-device): Real-ESRGAN model definitions via UpscalerJS (MIT).
// Neural-network weights are served as immutable static files from jsDelivr's
// npm CDN (byte-identical to the @upscalerjs/esrgan-* npm packages) — nothing
// is sent to any server, no API route is involved at any point, and user
// images NEVER leave the device. Inference runs through a custom tiled
// TensorFlow.js pipeline that yields to the browser between tiles, so the UI
// (progress bar, Stop button, scroll) stays live even on very large jobs.
// WHY CDN: self-hosting the ~58 MB of shards under public/models pushed the
// Cloudflare Pages deployment past the publish-assets failure threshold
// (INCIDENT 2026-12-07/09: 658 MB deployments died with "Failed to publish
// assets"). jsDelivr serves the same files with `access-control-allow-origin: *`
// and `immutable` caching, so browser behaviour is identical.
import { x2 as slimX2, x4 as slimX4 } from '@upscalerjs/esrgan-slim';
import { x4 as thickX4, x8 as thickX8 } from '@upscalerjs/esrgan-thick';
import type * as TfNs from '@tensorflow/tfjs';

type TfApi = typeof TfNs;
type TfLayersModel = TfNs.LayersModel;

type OutputFormat = 'png' | 'jpg' | 'webp' | 'pdf' | 'bmp' | 'original';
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
const CANCEL_ERR = 'cancelled';

// ---------------------------------------------------------------------------
// AI engine — Real-ESRGAN (Upscayl-style) fully on-device
// ---------------------------------------------------------------------------

interface AiDef {
  path: string;
  scale: number;
  inputRange?: number[];
  outputRange?: number[];
  setup?: (tf: unknown) => void | Promise<void>;
  [key: string]: unknown;
}

/**
 * Real-ESRGAN models (TF.js layers format, sharded bins).
 * Definitions come from the official UpscalerJS model packages (MIT) so the
 * custom rrdn layers (MultiplyBeta / PixelShuffle) are registered correctly;
 * the top-level `path` points at the byte-identical model files on the
 * jsDelivr npm CDN (relative shard paths inside model.json resolve against
 * that URL, so no other change is needed).
 */
const CDN_BASE = 'https://cdn.jsdelivr.net/npm';
const AI_MODELS: Record<AiModelKey, { def: AiDef; scale: number; weightsMB: number; autoPatch: number }> = {
  'slim-x2': { def: { ...(slimX2 as unknown as AiDef), path: `${CDN_BASE}/@upscalerjs/esrgan-slim@1.0.0/models/x2/model.json` }, scale: 2, weightsMB: 0.9, autoPatch: 128 },
  'slim-x4': { def: { ...(slimX4 as unknown as AiDef), path: `${CDN_BASE}/@upscalerjs/esrgan-slim@1.0.0/models/x4/model.json` }, scale: 4, weightsMB: 1.0, autoPatch: 128 },
  'thick-x4': { def: { ...(thickX4 as unknown as AiDef), path: `${CDN_BASE}/@upscalerjs/esrgan-thick@1.0.0/models/x4/model.json` }, scale: 4, weightsMB: 28.5, autoPatch: 96 },
  'thick-x8': { def: { ...(thickX8 as unknown as AiDef), path: `${CDN_BASE}/@upscalerjs/esrgan-thick@1.0.0/models/x8/model.json` }, scale: 8, weightsMB: 29.0, autoPatch: 96 },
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
 * Live-preview plan. The live crop preview always uses the light Slim family
 * (~1 MB weights) so it re-renders in real time on any device without
 * downloading the 29 MB Max Detail models. The full run applies the exact
 * selected quality — the preview card says so, so nothing is faked.
 */
function resolveLivePlan(scale: AiScale): { modelKey: AiModelKey; postTo: number | null } {
  if (scale === 2) return { modelKey: 'slim-x2', postTo: null };
  return { modelKey: 'slim-x4', postTo: scale === 4 ? null : scale };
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

const AI_MAX_OUTPUT_DIM = 8192;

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

/** Async encode a canvas to an object URL via toBlob (never blocks the UI). */
function canvasToBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(URL.createObjectURL(blob));
      else reject(new Error('Encoding failed'));
    }, 'image/png');
  });
}

/**
 * Re-encode the PNG master result into the requested output format at
 * download time, returning an object URL. JPG/BMP get a white background
 * (no alpha support). toBlob encodes off the main thread — no UI freeze.
 */
async function encodeMasterToBlobUrl(
  masterUrl: string,
  mime: string,
  quality?: number,
): Promise<{ url: string; ext: string }> {
  if (mime === 'image/png') return { url: masterUrl, ext: 'png' };
  const img = await loadImageFromSrc(masterUrl);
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
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  if (blob) return { url: URL.createObjectURL(blob), ext: extForMime(mime) };
  // BMP encoding is not supported by all browsers — fall back to PNG.
  const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!pngBlob) throw new Error('Encoding failed');
  return { url: URL.createObjectURL(pngBlob), ext: 'png' };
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
 * Async + yields to the UI every ~12 ms so large images never block. Returns
 * false if cancelled.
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
 * Internal Lanczos safety net (NOT a user-facing mode): if the neural engine
 * cannot run at all on a device, the full run still completes with 3-lobe
 * Lanczos resampling so the user always gets a result.
 */
async function processLanczosToCanvas(
  img: HTMLImageElement,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  sharpen: boolean,
  isCancelled: () => boolean,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Canvas unavailable');
  srcCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH);
  const dstData = await lanczosResample(srcData, outW, outH, isCancelled);
  if (!dstData) throw new Error(CANCEL_ERR);
  if (sharpen) {
    const ok = await applyUnsharpMask(dstData, 0.6, isCancelled);
    if (!ok) throw new Error(CANCEL_ERR);
  }
  ctx.putImageData(dstData, 0, 0);
  return canvas;
}

// ---------------------------------------------------------------------------
// Tiled TF.js inference — yields to the browser between tiles
// ---------------------------------------------------------------------------

const registeredDefs = new Set<object>();

/** Call the model definition's setup() once so custom layers get registered. */
function ensureDefSetup(def: AiDef, tf: TfApi): void {
  if (typeof def.setup !== 'function') return;
  if (registeredDefs.has(def)) return;
  def.setup(tf);
  registeredDefs.add(def);
}

interface TiledRunOptions {
  tf: TfApi;
  model: TfLayersModel;
  def: AiDef;
  src: HTMLCanvasElement;
  patchSize: number;
  padding: number;
  onProgress?: (fraction: number) => void;
  isCancelled?: () => boolean;
}

/**
 * Run Real-ESRGAN on `src` tile by tile and stitch the result into a new
 * canvas. Each tile: extract (with `padding` context), normalize per the
 * model's inputRange, predict, crop the padded margin, denormalize per the
 * outputRange, and draw into the destination. After every tile the loop
 * yields to the event loop (tf.nextFrame) — the browser gets paint frames
 * between tiles, so progress bars, the Stop button and page scroll all stay
 * fully responsive. This is what removes the whole-laptop freeze: nothing
 * here blocks the main thread for more than a single tile.
 */
async function runTiledEsrgan(opts: TiledRunOptions): Promise<HTMLCanvasElement> {
  const { tf, model, def, src, patchSize, padding, onProgress, isCancelled } = opts;
  const sw = src.width;
  const sh = src.height;
  const s = def.scale;
  const inMax = Array.isArray(def.inputRange) ? def.inputRange[1] : 255;
  const outMax = Array.isArray(def.outputRange) ? def.outputRange[1] : 255;
  const inMul = inMax === 1 ? 1 / 255 : 1;
  const outMul = outMax === 1 ? 255 : 1;

  const dst = document.createElement('canvas');
  dst.width = sw * s;
  dst.height = sh * s;
  const dctx = dst.getContext('2d');
  if (!dctx) throw new Error('Canvas unavailable');
  const sctx = src.getContext('2d');
  if (!sctx) throw new Error('Canvas unavailable');

  const cols = Math.ceil(sw / patchSize);
  const rows = Math.ceil(sh / patchSize);
  const total = cols * rows;
  let done = 0;

  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      if (isCancelled?.()) throw new Error(CANCEL_ERR);
      const px0 = tx * patchSize;
      const py0 = ty * patchSize;
      const tw = Math.min(patchSize, sw - px0);
      const th = Math.min(patchSize, sh - py0);
      const rx0 = Math.max(0, px0 - padding);
      const ry0 = Math.max(0, py0 - padding);
      const rx1 = Math.min(sw, px0 + tw + padding);
      const ry1 = Math.min(sh, py0 + th + padding);
      const rw = rx1 - rx0;
      const rh = ry1 - ry0;

      // Extract the padded tile region (small — never bigger than one patch).
      const region = sctx.getImageData(rx0, ry0, rw, rh);
      const px = region.data;
      const flat = new Float32Array(rw * rh * 3);
      for (let i = 0, j = 0; i < px.length; i += 4) {
        flat[j++] = px[i] * inMul;
        flat[j++] = px[i + 1] * inMul;
        flat[j++] = px[i + 2] * inMul;
      }

      // Predict + crop the padding margin, all inside tidy (auto-dispose).
      const out = tf.tidy(() => {
        const input = tf.tensor4d(flat, [1, rh, rw, 3]);
        const pred = model.predict(input) as TfNs.Tensor;
        const ox = (px0 - rx0) * s;
        const oy = (py0 - ry0) * s;
        const sliced = tf.slice(pred, [0, oy, ox, 0], [1, th * s, tw * s, 3]);
        return outMul === 1 ? sliced : tf.mul(tf.clipByValue(sliced, 0, outMax), outMul);
      });

      // Dispose the result tensor EVEN IF .data() rejects (WebGL context loss,
      // OOM) — a skipped dispose on this async boundary is a real GPU/heap
      // memory leak that accumulates tile after tile.
      let arr: Float32Array;
      try {
        arr = (await out.data()) as Float32Array;
      } finally {
        out.dispose();
      }
      if (isCancelled?.()) throw new Error(CANCEL_ERR);

      const out8 = new Uint8ClampedArray(tw * s * th * s * 4);
      for (let i = 0, k = 0; k < out8.length; k += 4, i += 3) {
        out8[k] = arr[i];
        out8[k + 1] = arr[i + 1];
        out8[k + 2] = arr[i + 2];
        out8[k + 3] = 255;
      }
      dctx.putImageData(new ImageData(out8, tw * s, th * s), px0 * s, py0 * s);

      done++;
      onProgress?.(done / total);
      // THE critical yield: hand control back to the browser so it can paint,
      // process clicks and keep scrolling between tiles.
      await tf.nextFrame();
    }
  }
  return dst;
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
  const [scale, setScale] = useState<AiScale>(2);
  const [aiQuality, setAiQuality] = useState<AiQuality>('fast');
  const [tile, setTile] = useState<TileChoice>('auto');
  const [edgeEnhance, setEdgeEnhance] = useState(false);
  const [resultUrl, setResultUrlState] = useState<string | null>(null);
  const [resultDims, setResultDims] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutputFormat>('png');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const originalDimsRef = useRef<{ width: number; height: number } | null>(null);

  // --- AI engine state ---
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStage, setAiStage] = useState('');
  const [viewMode, setViewMode] = useState<'result' | 'compare'>('result');
  const [lastAiSig, setLastAiSig] = useState<string | null>(null);

  // --- Live preview state (real-time center-crop AI preview) ---
  const [liveBeforeUrl, setLiveBeforeUrlState] = useState<string | null>(null);
  const [liveUrl, setLiveUrlState] = useState<string | null>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const tfRef = useRef<TfApi | null>(null);
  const backendRef = useRef<'webgl' | 'cpu' | null>(null);
  const modelCacheRef = useRef<Map<AiModelKey, Promise<TfLayersModel>>>(new Map());
  // Blob-URL registries so every URL we create gets revoked exactly once.
  const resultUrlRef = useRef<string | null>(null);
  const liveBeforeRef = useRef<string | null>(null);
  const liveUrlRef = useRef<string | null>(null);
  const liveTokenRef = useRef(0);
  const lastLiveDoneRef = useRef<string | null>(null);

  const aiSettingsSig = `${aiQuality}|${scale}|${tile}|${edgeEnhance}`;
  const aiStale = lastAiSig !== null && aiSettingsSig !== lastAiSig && !!resultUrl;
  // The live chip is the real-time face of the tool: visible whenever there is
  // no up-to-date full result yet (before the first run, or after settings
  // changed since the last run).
  const showLiveChip = !!originalUrl && !aiBusy && (!resultUrl || aiStale);
  const showResult = !aiBusy && !!resultUrl && !aiStale;

  const revoke = (ref: React.MutableRefObject<string | null>) => {
    if (ref.current && ref.current.startsWith('blob:')) URL.revokeObjectURL(ref.current);
    ref.current = null;
  };

  const applyResultUrl = useCallback((url: string | null) => {
    revoke(resultUrlRef);
    resultUrlRef.current = url;
    setResultUrlState(url);
  }, []);

  const applyLiveBefore = useCallback((url: string | null) => {
    revoke(liveBeforeRef);
    liveBeforeRef.current = url;
    setLiveBeforeUrlState(url);
  }, []);

  const applyLiveUrl = useCallback((url: string | null) => {
    revoke(liveUrlRef);
    liveUrlRef.current = url;
    setLiveUrlState(url);
  }, []);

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
    // Cancel any in-flight live preview / full run — the workspace is changing.
    liveTokenRef.current++;
    lastLiveDoneRef.current = null;
    if (liveBeforeRef.current) applyLiveBefore(null);
    if (liveUrlRef.current) applyLiveUrl(null);
    abortRef.current?.abort();
    setLiveBusy(false);
    setLiveError(null);
    const url = URL.createObjectURL(file);
    // Revoke the previous object URL (replace hygiene).
    const prev = originalUrlRef.current;
    originalUrlRef.current = url;
    if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
    setOriginalUrl(url); setOriginalFile(file);
    setImageHandoff(file);
    applyResultUrl(null); setResultDims(null);
    const img = new Image();
    img.onload = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      setOriginalDims(dims);
      originalDimsRef.current = dims;
      imgRef.current = img;
    };
    img.onerror = () => {
      if (originalUrlRef.current !== url) return; // a newer file replaced this one
      // Keep the workspace anchored so the error stays visible; just make
      // sure nothing ever processes the undecodable file.
      imgRef.current = null;
      originalDimsRef.current = null;
      setOriginalDims(null);
      applyResultUrl(null); setResultDims(null);
      setErrorMsg('This file could not be read as an image — it may be corrupted or in an unsupported format (e.g. HEIC). Try a JPG or PNG.');
    };
    img.src = url;
  }, [applyLiveBefore, applyLiveUrl, applyResultUrl]);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  // Revoke all object URLs on unmount, stop any in-flight run and free the
  // cached model weights (revoke + abort + dispose hygiene).
  useEffect(() => {
    const modelCache = modelCacheRef.current;
    const urls = [originalUrlRef, resultUrlRef, liveBeforeRef, liveUrlRef];
    return () => {
      liveTokenRef.current++;
      urls.forEach((ref) => {
        if (ref.current && ref.current.startsWith('blob:')) URL.revokeObjectURL(ref.current);
        ref.current = null;
      });
      abortRef.current?.abort();
      modelCache.forEach((p) => { p.then((m) => m.dispose()).catch(() => { /* noop */ }); });
      modelCache.clear();
    };
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  // Paste-from-clipboard handler (document-level) — the dropzone label and the
  // step-by-step guide promise Ctrl/Cmd + V, so wire it for real (same
  // pattern as the rotator/flipper/cropper clients).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);
  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    if (originalUrlRef.current && originalUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(originalUrlRef.current);
    originalUrlRef.current = null;
    liveTokenRef.current++;
    lastLiveDoneRef.current = null;
    applyLiveBefore(null);
    applyLiveUrl(null);
    applyResultUrl(null);
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null);
    originalDimsRef.current = null;
    setScale(2); setAiQuality('fast'); setEdgeEnhance(false); setErrorMsg(null);
    setNotice(null); setViewMode('result'); setLastAiSig(null);
    setAiBusy(false); setAiProgress(0); setAiStage('');
    setLiveBusy(false); setLiveError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [applyLiveBefore, applyLiveUrl, applyResultUrl]);

  /**
   * Lazily import TensorFlow.js and pick the fastest safe backend: WebGL when
   * available, CPU otherwise. Done once per session. NOTE: the minimal
   * sub-packages (core + layers + backends) are merged into one namespace —
   * the umbrella @tensorflow/tfjs pulls in converter/data/tools we never use,
   * which bloats the client bundle and the dev-server compile.
   */
  const getTf = useCallback(async (): Promise<TfApi> => {
    if (tfRef.current) return tfRef.current;
    const [core, layers, webglBackend, cpuBackend] = await Promise.all([
      import('@tensorflow/tfjs-core'),
      import('@tensorflow/tfjs-layers'),
      import('@tensorflow/tfjs-backend-webgl'),
      import('@tensorflow/tfjs-backend-cpu'),
    ]);
    void webglBackend; // registers the 'webgl' backend on import
    void cpuBackend;   // registers the 'cpu' backend on import
    const tf = { ...core, ...layers } as unknown as TfApi;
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
    tfRef.current = tf;
    return tf;
  }, []);

  /**
   * Lazily load (and cache) a Real-ESRGAN layers model from the jsDelivr CDN.
   * Weights are HTTP-cached (immutable, 1y) after the first download.
   * Memory-safety eviction: at most 2 models resident;
   * the least-recently-used instance is disposed.
   */
  const loadModel = useCallback(async (modelKey: AiModelKey, onProgress?: (p: number) => void): Promise<TfLayersModel> => {
    const cached = modelCacheRef.current.get(modelKey);
    if (cached) return cached;
    const promise = (async () => {
      const tf = await getTf();
      const spec = AI_MODELS[modelKey];
      ensureDefSetup(spec.def, tf);
      return tf.loadLayersModel(spec.def.path, { onProgress: (p) => onProgress?.(p) });
    })();
    promise.catch(() => modelCacheRef.current.delete(modelKey));
    modelCacheRef.current.set(modelKey, promise);
    const MAX_CACHED_MODELS = 2;
    while (modelCacheRef.current.size > MAX_CACHED_MODELS) {
      const oldestKey = modelCacheRef.current.keys().next().value;
      if (oldestKey === undefined || oldestKey === modelKey) break;
      const stale = modelCacheRef.current.get(oldestKey);
      modelCacheRef.current.delete(oldestKey);
      if (stale) {
        stale.then((m) => m.dispose()).catch(() => { /* already gone */ });
      }
    }
    return promise;
  }, [getTf]);

  // ---- Live preview: real-time AI render of a small center crop ----
  const runLivePreview = useCallback(async (token: number) => {
    const img = imgRef.current;
    const dims = originalDimsRef.current;
    const isCancelled = () => liveTokenRef.current !== token;
    if (!img || !dims || isCancelled()) return;
    setLiveBusy(true);
    setLiveError(null);
    try {
      const cropSide = backendRef.current === 'cpu' ? 96 : 160;
      const cropW = Math.min(cropSide, dims.width);
      const cropH = Math.min(cropSide, dims.height);
      const cx = Math.floor((dims.width - cropW) / 2);
      const cy = Math.floor((dims.height - cropH) / 2);

      // BEFORE half: the untouched center crop at 1x.
      const beforeCanvas = document.createElement('canvas');
      beforeCanvas.width = cropW;
      beforeCanvas.height = cropH;
      const bctx = beforeCanvas.getContext('2d');
      if (!bctx) throw new Error('Canvas unavailable');
      bctx.drawImage(img, cx, cy, cropW, cropH, 0, 0, cropW, cropH);
      const beforeUrl = await canvasToBlobUrl(beforeCanvas);
      if (isCancelled()) { URL.revokeObjectURL(beforeUrl); return; }
      applyLiveBefore(beforeUrl);

      // Source for the AI pass — RGB, alpha flattened onto white (same as the
      // full run, so the preview honestly represents the output).
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = cropW;
      srcCanvas.height = cropH;
      const sctx = srcCanvas.getContext('2d');
      if (!sctx) throw new Error('Canvas unavailable');
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, cropW, cropH);
      sctx.drawImage(img, cx, cy, cropW, cropH, 0, 0, cropW, cropH);

      const plan = resolveLivePlan(scale);
      const spec = AI_MODELS[plan.modelKey];
      const tf = await getTf();
      if (isCancelled()) return;
      const model = await loadModel(plan.modelKey);
      if (isCancelled()) return;

      let dst = await runTiledEsrgan({
        tf, model, def: spec.def, src: srcCanvas,
        patchSize: cropW, padding: 4,
        isCancelled,
      });

      // Exact-scale refinement for 3x/6x/8x (fast model + Lanczos refine).
      if (plan.postTo !== null) {
        const finalW = Math.max(1, Math.round(cropW * scale));
        const finalH = Math.max(1, Math.round(cropH * scale));
        const octx = dst.getContext('2d');
        if (!octx) throw new Error('Canvas unavailable');
        const srcData = octx.getImageData(0, 0, dst.width, dst.height);
        const refined = await lanczosResample(srcData, finalW, finalH, isCancelled);
        if (!refined) return;
        const next = document.createElement('canvas');
        next.width = finalW;
        next.height = finalH;
        const nctx = next.getContext('2d');
        if (!nctx) throw new Error('Canvas unavailable');
        nctx.putImageData(refined, 0, 0);
        dst = next;
      }

      if (edgeEnhance) {
        const ectx = dst.getContext('2d');
        if (!ectx) throw new Error('Canvas unavailable');
        const ed = ectx.getImageData(0, 0, dst.width, dst.height);
        const ok = await applyUnsharpMask(ed, 0.6, isCancelled);
        if (!ok) return;
        ectx.putImageData(ed, 0, 0);
      }

      const url = await canvasToBlobUrl(dst);
      if (isCancelled()) { URL.revokeObjectURL(url); return; }
      applyLiveUrl(url);
      lastLiveDoneRef.current = `${dims.width}x${dims.height}|${scale}|${edgeEnhance}`;
    } catch (err) {
      if (!isCancelled() && !(err instanceof Error && err.message === CANCEL_ERR)) {
        console.warn('Live preview failed', err);
        setLiveError('Live preview is unavailable on this device — the full run can still work.');
      }
    } finally {
      if (!isCancelled()) setLiveBusy(false);
    }
  }, [scale, edgeEnhance, getTf, loadModel, applyLiveBefore, applyLiveUrl]);

  // Debounced live-preview trigger: re-renders the crop preview shortly after
  // the image loads or any visual setting changes — real-time feedback with
  // zero lag (tiny crop, light model, fully cancellable).
  useEffect(() => {
    if (!originalDims || !imgRef.current) return;
    if (aiBusy) return;
    // After a fresh full result that matches the current settings, the chip is
    // hidden — no need to keep re-running the preview.
    if (resultUrl && lastAiSig !== null && lastAiSig === aiSettingsSig) return;
    // Same image + same visual settings already rendered? Skip the re-run.
    const liveKey = `${originalDims.width}x${originalDims.height}|${scale}|${edgeEnhance}`;
    if (liveKey === lastLiveDoneRef.current) return;
    const token = ++liveTokenRef.current;
    const timer = setTimeout(() => {
      void runLivePreview(token);
    }, 550);
    return () => clearTimeout(timer);
  }, [originalDims, scale, edgeEnhance, aiBusy, resultUrl, lastAiSig, aiSettingsSig, runLivePreview]);

  // ---- Full-image AI run (the Start button) ----
  const runAiUpscale = useCallback(async () => {
    const img = imgRef.current;
    const dims = originalDims;
    if (!img || !dims || aiBusy) return;
    // Cancel any live preview so the full run has the device to itself.
    liveTokenRef.current++;
    setLiveBusy(false);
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
          setNotice('Transparency is flattened to a white background (the AI models are RGB).');
        }
      } catch { /* alpha probe is best-effort */ }

      if (isCancelled()) return;
      setAiStage(`Loading AI model — Real-ESRGAN ${plan.modelKey.startsWith('thick') ? 'Thick' : 'Slim'} ${spec.scale}× (${spec.weightsMB} MB, cached after first use)…`);
      setAiProgress(4);
      const model = await loadModel(plan.modelKey, (p) => {
        setAiStage(`Loading AI model — Real-ESRGAN ${plan.modelKey.startsWith('thick') ? 'Thick' : 'Slim'} ${spec.scale}× · ${Math.min(99, Math.round(p * 100))}%`);
      });
      if (backendRef.current === 'cpu') {
        setNotice((n) => n ?? 'GPU (WebGL) unavailable on this device — running on the CPU backend, which is slower but still fully responsive.');
      }
      if (isCancelled()) return;

      const patchSize = tile === 'auto' ? spec.autoPatch : tile;
      const tfApi = tfRef.current;
      if (!tfApi) throw new Error('TensorFlow.js unavailable');
      setAiStage(`Upscaling ${preW}×${preH} → ${preW * spec.scale}×${preH * spec.scale} px · tile ${patchSize}px…`);
      setAiProgress(6);
      let dst: HTMLCanvasElement;
      try {
        dst = await runTiledEsrgan({
          tf: tfApi, model, def: spec.def, src: srcCanvas,
          patchSize, padding: 4,
          onProgress: (p) => {
            setAiProgress(Math.min(88, 6 + Math.round(p * 82)));
          },
          isCancelled,
        });
      } catch (err) {
        if (isCancelled() || (err instanceof Error && err.message === CANCEL_ERR)) throw err;
        // Zero-crash ladder step 2: retry with smaller tiles (lower memory).
        console.warn('AI upscale failed at default tile size — retrying with 64px tiles', err);
        setAiStage('Retrying with smaller tiles…');
        setAiProgress(6);
        dst = await runTiledEsrgan({
          tf: tfApi, model, def: spec.def, src: srcCanvas,
          patchSize: 64, padding: 4,
          onProgress: (p) => {
            setAiProgress(Math.min(88, 6 + Math.round(p * 82)));
          },
          isCancelled,
        });
      }
      if (isCancelled()) { setAiStage('Stopped'); return; }

      setAiProgress(90);
      setAiStage('Finalizing…');
      // Exact-scale refinement: run the nearest AI model, then Lanczos-resample
      // to the exact requested factor (3x, 6x, Max 2x).
      if (plan.postTo !== null) {
        const finalW = Math.max(1, Math.round(preW * scale));
        const finalH = Math.max(1, Math.round(preH * scale));
        if (finalW !== dst.width || finalH !== dst.height) {
          setAiStage(`Resampling to ${scale}× exact (${finalW}×${finalH} px)…`);
          setAiProgress(92);
          const octx = dst.getContext('2d');
          if (!octx) throw new Error('Canvas unavailable');
          const srcData = octx.getImageData(0, 0, dst.width, dst.height);
          const refined = await lanczosResample(srcData, finalW, finalH, isCancelled);
          if (!refined) { setAiStage('Stopped'); return; }
          const next = document.createElement('canvas');
          next.width = finalW;
          next.height = finalH;
          const nctx = next.getContext('2d');
          if (!nctx) throw new Error('Canvas unavailable');
          nctx.putImageData(refined, 0, 0);
          dst = next;
        }
      }
      if (edgeEnhance) {
        setAiStage('Enhancing edges…');
        setAiProgress(95);
        const ectx = dst.getContext('2d');
        if (!ectx) throw new Error('Canvas unavailable');
        const ed = ectx.getImageData(0, 0, dst.width, dst.height);
        const ok = await applyUnsharpMask(ed, 0.6, isCancelled);
        if (!ok) { setAiStage('Stopped'); return; }
        ectx.putImageData(ed, 0, 0);
      }
      setAiProgress(97);
      setAiStage('Encoding result…');
      // toBlob encodes off the main thread — a 40 MP result no longer freezes
      // the page during encoding.
      const pngUrl = await canvasToBlobUrl(dst);
      if (isCancelled()) { URL.revokeObjectURL(pngUrl); setAiStage('Stopped'); return; }
      if (fit.fitted) {
        setNotice((n) => n ?? `Source auto-adjusted to ${preW}×${preH} px so the ${spec.scale}× AI pass and ${scale}× output stay within this device's canvas limits.`);
      }
      applyResultUrl(pngUrl);
      setResultDims({ w: dst.width, h: dst.height });
      setViewMode('result');
      setAiProgress(100);
      setAiStage('Done');
    } catch (err) {
      if (isCancelled() || (err instanceof Error && err.message === CANCEL_ERR)) { setAiStage('Stopped'); setAiProgress(0); return; }
      console.error('AI upscale failed', err);
      // Zero-crash ladder final step: complete with the internal Lanczos net.
      const curImg = imgRef.current;
      const curDims = originalDims;
      if (curImg && curDims) {
        try {
          setNotice('AI engine could not run on this device (WebGL may be unavailable or out of memory). Completed with the internal Lanczos fallback instead.');
          setAiStage('Fallback: Lanczos engine…');
          const target = computeCappedDims(curDims.width, curDims.height, scale);
          const canvas = await processLanczosToCanvas(curImg, curDims.width, curDims.height, target.width, target.height, edgeEnhance, isCancelled);
          if (isCancelled()) return;
          const url = await canvasToBlobUrl(canvas);
          if (isCancelled()) { URL.revokeObjectURL(url); return; }
          applyResultUrl(url);
          setResultDims({ w: canvas.width, h: canvas.height });
          setViewMode('result');
          setAiProgress(100);
          setAiStage('Done (fallback)');
          return;
        } catch (err2) {
          if (err2 instanceof Error && err2.message === CANCEL_ERR) return;
          console.error('Fallback engine also failed', err2);
        }
      }
      setErrorMsg('Upscaling failed — the image may be too large for this device. Try a smaller image or a lower scale.');
    } finally {
      setAiBusy(false);
    }
  }, [aiBusy, aiQuality, scale, tile, edgeEnhance, originalDims, loadModel, applyResultUrl]);

  const stopAi = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleDownload = useCallback(() => {
    void (async () => {
      if (!resultUrl || !resultDims) return;
      const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
      const suffix = `${scale}x-ai`;
      try {
        // PDF — jsPDF with a canvas of the PNG master result.
        if (format === 'pdf') {
          const { w, h } = resultDims;
          const img = await loadImageFromSrc(resultUrl);
          const canvas = drawToCanvas(img, img.naturalWidth, img.naturalHeight);
          const orientation = w >= h ? 'landscape' : 'portrait';
          const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
          pdf.addImage(canvas, 'PNG', 0, 0, w, h, undefined, 'FAST');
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
        const { url, ext } = await encodeMasterToBlobUrl(resultUrl, mime, quality);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${baseName}-${suffix}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        // Give the browser a moment to start the download, then free the URL.
        setTimeout(() => { if (url !== resultUrl && url.startsWith('blob:')) URL.revokeObjectURL(url); }, 4000);
      } catch (err) {
        console.error('Download failed', err);
        setErrorMsg('Download failed — try a different output format.');
      }
    })();
  }, [resultUrl, resultDims, originalFile, scale, format]);

  const hasImage = !!originalUrl;
  const aiPlan = resolveAiPlan(aiQuality, scale);
  const aiPlanSpec = AI_MODELS[aiPlan.modelKey];
  const aiFitPreview = originalDims ? computeAiFit(originalDims.width, originalDims.height, aiPlanSpec.scale) : null;
  return (
    <ImageToolShell icon={Maximize} title="Image Upscaler" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef as RefObject<HTMLInputElement>}
      quickDownload={{ label: `Download ${scale}x · AI · ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl || aiBusy }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image Upscaler"
      seoDescription="Upscale any image 2x, 3x, or 4x. 3 methods: smooth (bicubic), sharp (nearest), Lanczos (3-lobe high quality). Edge-enhance toggle. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={(
        <div className="flex w-full flex-col items-center gap-3">
          {showResult && originalUrl && (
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
          ) : showResult && viewMode === 'compare' && resultUrl && originalUrl && originalDims ? (
            <CompareSlider beforeSrc={originalUrl} afterSrc={resultUrl} aspect={originalDims.width / originalDims.height} />
          ) : showResult && resultUrl ? (
            <img src={resultUrl} alt="Upscaled preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" />
          ) : showLiveChip ? (
            <>
              {/* FIX: the uploaded image is always visible immediately. */}
              <img src={originalUrl} alt="Uploaded original image" className="block max-w-full max-h-[38vh] md:max-h-[56vh] object-contain shadow-2xl ring-1 ring-black/10" />
              {/* LIVE PREVIEW — real-time AI render of a center crop. */}
              <div className="w-full max-w-md rounded-xl bg-white/10 ring-1 ring-white/20 p-3" aria-live="polite">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                    <Eye className="h-3 w-3" /> Live preview · {scale}x
                  </span>
                  {liveBusy ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/85">
                      <Loader2 className="h-3 w-3 animate-spin" /> Rendering AI crop…
                    </span>
                  ) : (
                    <span className="text-[10px] text-white/60">center crop · updates as you change settings</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <figure className="m-0">
                    <div className="flex h-28 items-center justify-center rounded-md bg-muted">
                      {liveBeforeUrl ? (
                        <img src={liveBeforeUrl} alt="Original center crop before AI" className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">original crop</span>
                      )}
                    </div>
                    <figcaption className="mt-1 text-center text-[10px] font-medium text-white/70">Before · original</figcaption>
                  </figure>
                  <figure className="m-0">
                    <div className="flex h-28 items-center justify-center rounded-md bg-muted">
                      {liveUrl ? (
                        <img src={liveUrl} alt={`AI upscaled center crop at ${scale}x`} className="h-full w-full object-contain" />
                      ) : liveBusy ? (
                        <Loader2 className="h-5 w-5 animate-spin text-white/70" />
                      ) : (
                        <span className="px-2 text-center text-[10px] text-muted-foreground">{liveError ?? 'AI result appears here'}</span>
                      )}
                    </div>
                    <figcaption className="mt-1 text-center text-[10px] font-medium text-white/70">After · AI {scale}x</figcaption>
                  </figure>
                </div>
                {aiQuality === 'max' && !liveError && (
                  <p className="mt-2 text-[10px] text-white/70">
                    Fast model is used for the live crop — press Start AI Upscale for full Max Detail quality.
                  </p>
                )}
              </div>
              {aiStale && (
                <p className="text-center text-[10px] font-semibold text-white/85">
                  Settings changed — the live preview shows the new {scale}x. Press Start AI Upscale to apply it to the full image.
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <Zap className="h-10 w-10 text-white/80" />
              <p className="text-xs font-semibold text-white/90">Drop an image to preview it here</p>
              <p className="text-[10px] text-white/70">100% on-device · nothing is ever uploaded</p>
            </div>
          )}
        </div>
      )}
      rightPane={<>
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
          {originalDims && aiFitPreview && (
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
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}
        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl || aiBusy} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {scale}x · AI · {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Sparkles, title: 'Real-ESRGAN AI Engine', desc: 'Upscayl-style AI super-resolution that runs 100% on your device via TensorFlow.js — tiled processing with real-time progress and a Stop button. Fast (Slim) and Max Detail (Thick) quality tiers, scales 2x to 8x.' },
        { icon: Eye, title: 'Live Preview, Zero Confusion', desc: 'Your image shows up the moment you drop it in. A live AI preview on a center crop re-renders in real time as you change scale or edge settings — see the effect before committing to the full run.' },
        { icon: Columns2, title: 'Before/After Compare', desc: 'Drag the Upscayl-style compare slider to check the original against the upscaled result pixel-for-pixel. Mouse, touch, and keyboard accessible.' },
        { icon: Shield, title: '100% Private & Unlimited', desc: 'No upload, no signup, no watermark, no usage limits. AI runs in your browser (weights load once from our static hosting); images never touch a server.' },
        { icon: Star, title: 'Up to 8x · 6 Formats', desc: 'Scale 2x–8x and export as PNG (lossless), JPG, WebP, PDF, BMP, or source-matched format. No watermark.' },
        { icon: Cpu, title: 'Never Freezes, Never Crashes', desc: 'The tiled engine yields to the browser between tiles so the page stays responsive on any device, with per-device canvas budgets, a tile-retry ladder, and an internal fallback — no lag, no lock-ups.' },
      ]}
      faqs={[
        { q: 'How does the live preview work?', a: 'As soon as you upload, your image appears in the preview area. The tool also renders a small center crop through the AI model and refreshes it automatically whenever you change the scale factor or edge-enhance toggle — so you see the real AI effect in real time before running the full image. The live crop uses the light Fast model to stay instant on any device; the Start button applies your exact quality choice to the full image.' },
        { q: 'How does the AI engine work?', a: 'The AI engine runs Real-ESRGAN — the same open super-resolution family used by Upscayl — entirely inside your browser with TensorFlow.js. The image is split into overlapping tiles, each tile is enhanced by the neural network on your GPU (WebGL) or CPU, and the tiles are stitched back together seamlessly. Model weights load once from our static hosting and are then cached by your browser. Your image itself never leaves your device.' },
        { q: 'Will my computer freeze while upscaling?', a: 'No. The engine is built to yield: after every tile it hands control back to the browser, so the progress bar, the Stop button, scrolling, and every other tab stay responsive — even on large images and even on the CPU backend. The final result is encoded with the async canvas encoder, which also avoids blocking the interface.' },
        { q: 'What is the difference between Fast and Max Detail?', a: 'Fast uses the Real-ESRGAN Slim family (~1 MB weights) — quick to load and fast to run, great for most photos. Max Detail uses the Real-ESRGAN Thick family (~29 MB weights) — a deeper network that recovers more fine detail, at the cost of a larger first-time download and slower processing. Both run on-device.' },
        { q: 'What does Edge Enhance do?', a: 'It runs an unsharp mask after upscaling: sharpened = original + 0.6 × (original − blurred), where the blurred image is a 3×3 box blur of the upscaled pixels. This boosts edges and fine detail. It is off by default — turn it on when an upscaled photo looks too soft. It also updates the live preview so you can judge it instantly.' },
        { q: 'Is the upscaler free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. The AI engine at every scale up to 8x is available to everyone, unlimited.' },
        { q: 'What is the max upscale factor and size?', a: 'The engine scales up to 8x (2x, 3x, 4x, 6x, 8x). To protect your browser from running out of memory, outputs are auto-fitted to a per-device canvas budget (~16 MP on iOS/Android, ~40 MP on desktop) — the tool transparently adjusts very large jobs and always shows the real output dimensions before you download. Instead of refusing work, it adapts, so effectively any image can be processed on any device.' },
        { q: 'Why is the first AI upscale slower?', a: 'On the first run the neural network weights (about 1 MB for Fast, 29 MB for Max Detail) are downloaded from our static hosting and your GPU compiles the model shaders. After that everything is cached and runs much faster. The progress bar and stage text show exactly what is happening, including the model download percentage.' },
        { q: 'Does the AI engine keep transparency?', a: 'The Real-ESRGAN models are 3-channel RGB networks, so transparent areas are flattened onto a white background before inference (you get a notice when this happens). If you need the transparent version too, keep your original PNG for layer work and use the upscaled result for display.' },
        { q: 'Can I stop a long AI upscale?', a: 'Yes — a Stop button appears next to the progress bar (and over the preview) while the engine is running. Because the engine checks the stop flag between tiles, it halts within a moment and frees memory safely; you can change settings and start again at any time.' },
        { q: 'Does my image leave my device?', a: 'No. All processing — AI tiles, Lanczos refinement, sharpening, encoding — happens in your browser. The only network request is the one-time download of the AI model weights from our static hosting; your image is never uploaded to any server.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image Upscaler?</h3>
          <p>
            An <strong>image upscaler</strong> is a tool that takes a small image and produces a larger version of it — 2×, 3×, or even 8× the original dimensions. Instead of settling for a tiny thumbnail or a pixelated stretch, you get a bigger image that holds up at full size on a website, a print layout, or a slide deck.
          </p>
          <p>
            This tool runs a <strong>Real-ESRGAN AI engine</strong> (the same open-source super-resolution family that powers the Upscayl desktop app) entirely on your device, plus an optional Edge Enhance unsharp mask — one clean engine, no mode maze to navigate.
          </p>

          <h3>AI Upscaling with Real-ESRGAN (Upscayl-Style, Fully On-Device)</h3>
          <p>
            The AI engine brings desktop-class super-resolution to the browser. Press <strong>Start AI Upscale</strong> and the selected Real-ESRGAN model enhances your image tile by tile on your own GPU (WebGL) or CPU — with a live progress bar, a stage readout, and a Stop button, just like Upscayl. Nothing is uploaded: the model weights load once from static hosting (about 1 MB for Fast, 29 MB for Max Detail) and are cached by your browser afterwards.
          </p>
          <p>
            Pick <strong>Fast</strong> (Real-ESRGAN Slim) for a light, quick model, or <strong>Max Detail</strong> (Real-ESRGAN Thick) for the deepest detail recovery. Scales 2×, 3×, 4×, 6×, and 8× are supported — non-native factors are refined to the exact size with Lanczos resampling after the AI pass. A tiled <strong>Tile Size</strong> control (Auto, 64, 128, 256 px) lets you trade memory for speed on very large images.
          </p>
          <p>
            Safety is built in: inference runs on overlapping tiles so memory stays bounded; the engine yields to the browser between tiles so the interface never freezes; very large outputs are transparently auto-fitted to a per-device canvas budget (~16 MP on iOS/Android, ~40 MP on desktop); if the GPU runs out of memory the engine retries with smaller tiles; and if AI is unavailable at all an internal Lanczos fallback completes the job with a notice — the page never crashes.
          </p>

          <h3>The Live Preview: See Changes in Real Time</h3>
          <p>
            The moment you drop an image in, it appears in the preview area — no hidden steps. Below it sits a <strong>live preview card</strong>: the tool takes a small center crop, runs it through the AI model, and shows the before/after pair side by side. Change the scale factor or toggle Edge Enhance and the crop re-renders automatically, so you can judge the actual AI effect before spending time on the full image.
          </p>
          <p>
            The live crop always uses the light Fast model so it stays instant on any device; when Max Detail is selected, a note in the card says so, and the Start button applies the full quality to your whole image. Nothing about the preview is simulated — it is the same tiled engine, running on a tiny region.
          </p>

          <h3>Why Use Our Free Image Upscaler?</h3>
          <p>Here are five reasons people pick this upscaler over a desktop editor:</p>
          <ul>
            <li>
              <strong>Real AI on-device, unlimited.</strong> The Real-ESRGAN engine recovers plausible detail (hair, texture, edges) the way Upscayl does — but with no install, no signup, no watermark, and no usage limits. Your image never leaves the device.
            </li>
            <li>
              <strong>Live preview with real-time feedback.</strong> The center-crop preview re-renders as you adjust settings, so you can compare 2× vs 4× vs 8× or test Edge Enhance in seconds — without waiting for a full run.
            </li>
            <li>
              <strong>2×–8× scale factors.</strong> Pick the multiplier that fits your target use. A 4× upscale on a 1024×1024 source gives you 4096×4096 — large enough for a 4K wallpaper or a print-ready poster.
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
            When you make an image bigger, every source pixel has to cover more destination pixels. The question is: what color does each new destination pixel get? Simple resizers interpolate — they average neighboring pixels, which makes big images look soft. The AI engine answers differently.
          </p>
          <p>
            <strong>The AI engine</strong> uses a convolutional neural network (Real-ESRGAN) trained on millions of image pairs to predict what plausible high-resolution detail should look like. Instead of averaging pixels, it synthesizes edges, textures, and fine structure — which is why AI upscales can look genuinely sharper rather than just smoother.
          </p>
          <p>
            Under the hood the image is split into small square tiles (with a few pixels of overlap padding so tiles blend seamlessly), each tile goes through the network, and the results are stitched back together. After every tile the engine deliberately yields control back to the browser — that is why the progress bar animates smoothly, the Stop button works instantly, and the rest of the page never locks up, even on very large images.
          </p>
          <p>
            The optional <strong>Edge Enhance</strong> step runs an unsharp mask after the upscale. It blurs the upscaled image with a 3×3 box blur, then adds 60% of the difference between the original and blurred versions back to the original. This boosts edges and fine detail — useful when an upscaled photo looks a touch too soft. All of this runs in plain JavaScript inside your browser.
          </p>

          <h3>Step-by-Step: Using the Image Upscaler</h3>
          <p>Follow these steps to upscale any image:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The image appears instantly in the preview area.
            </li>
            <li>
              <strong>Check the live preview.</strong> A center crop is rendered through the AI model automatically. Change the scale factor (2×–8×) or toggle Edge Enhance and watch the crop update in real time — this is the fastest way to pick the right settings.
            </li>
            <li>
              <strong>Run the full image.</strong> Choose Fast or Max Detail, then press <strong>Start AI Upscale</strong> and watch the progress bar (press Stop any time — it takes effect between tiles).
            </li>
            <li>
              <strong>Compare, pick a format, and download.</strong> Toggle <strong>Compare</strong> and drag the slider to check details. Choose PNG (lossless, best for sharp results), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or source-matched format, then click Download. The file saves with a name like <code>myphoto-4x-ai.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Image Upscaling</h3>
          <p>Here are three real jobs where an upscaler is the right pick:</p>
          <ul>
            <li>
              <strong>Small product photo to large hero banner.</strong> A seller has a 800×800 product shot but needs a 2400×2400 hero image for the storefront. They upload it, check the live preview at 3× with Max Detail, run the full image, and get a crisp 2400×2400 result that holds up at full-screen size.
            </li>
            <li>
              <strong>Old low-res photo to printable size.</strong> A family historian has a 600×400 scan of a 1980s photo. They upload it, run the AI engine at 4×, and get a 2400×1600 image — large enough for an 8×5-inch print at 300 DPI, with faces and text genuinely clearer than the original.
            </li>
            <li>
              <strong>UI screenshot to retina asset.</strong> A designer has a 512×256 interface screenshot that must ship at 2× for a retina display. A 2× AI upscale doubles it cleanly, and Edge Enhance keeps thin lines crisp without halos.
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
              <strong>Indie game developers.</strong> Scale 2D game assets and pixel art up to higher-resolution marketing material and poster sizes.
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
              <dt><strong>Yielding (Non-Blocking Engine)</strong></dt>
              <dd>After every tile, the engine hands control back to the browser so it can paint and process input. This is why the page stays responsive during long runs — the difference between a tool that feels frozen and one that feels alive.</dd>
            </div>
            <div>
              <dt><strong>Live Preview</strong></dt>
              <dd>A real-time AI render of a small center crop that refreshes automatically when settings change. It uses the light Fast model so it returns in seconds on any device, while the Start button applies your exact quality choice to the full image.</dd>
            </div>
            <div>
              <dt><strong>Lanczos Refinement</strong></dt>
              <dd>For non-native scale factors (3×, 6×, Max Detail at 2×), the nearest AI model runs first and a 3-lobe Lanczos resampler (<code>L(x) = sinc(x) · sinc(x/3)</code>) refines the output to the exact requested size — Upscayl-style output dimensions without doubling inference cost.</dd>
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
              <strong>Use the live preview to pick the scale.</strong> Check the crop at 2× and 4× before running the full image — you will often find 2× is plenty, and the full run finishes much faster.
            </li>
            <li>
              <strong>Start with Fast, upgrade to Max Detail for keepers.</strong> Fast (Slim) is quick and great for most photos. When you find the one image worth the extra quality — an old scan, a portrait, a texture — switch to Max Detail for the deepest detail recovery.
            </li>
            <li>
              <strong>Try Max Detail for scans and faces.</strong> The Thick model recovers more fine structure than Slim — worth the extra first-time download for old photos, textures, and text-heavy images. For screenshots of UI, Fast is often indistinguishable and much quicker.
            </li>
            <li>
              <strong>Pick the right format.</strong> PNG keeps the most detail (transparency is flattened to white by the RGB AI models) — best for graphics and anything you will edit further. JPG is smallest and best for photos. WebP is the modern middle ground.
            </li>
            <li>
              <strong>Be realistic about tiny sources.</strong> A 64×64 image upscaled 8× will not look like a real 512×512 photo — there is little detail to recover. AI upscaling works best when the source already has reasonable resolution (at least 200×200 or so).
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These mistakes cause most upscale problems:</p>
          <ul>
            <li>
              <strong>Cranking the scale on a huge source.</strong> An 8× run on a 3000×2000 photo produces a giant output that gets auto-fitted to your device budget anyway. Check the output dimensions line under the scale buttons and pick a scale that lands within it.
            </li>
            <li>
              <strong>Judging quality from a tiny source.</strong> If the live preview crop looks muddy, the source region itself may lack detail. Try a different image region or accept that AI cannot invent detail that was never captured.
            </li>
            <li>
              <strong>Over-using Edge Enhance.</strong> The unsharp mask boosts edges, but too much of it can produce harsh, over-sharpened halos around subjects. The live preview updates instantly with the toggle — turn it off if the result looks crunchy.
            </li>
            <li>
              <strong>Forgetting the AI engine flattens transparency.</strong> If a PNG logo has transparent regions, the AI result composites onto white. Keep your original PNG for layer work and use the upscaled result for display purposes.
            </li>
          </ul>

          <h3>Image Upscaler vs Other Image Size Tools</h3>
          <p>
            A <strong>bulk image resizer</strong> is for changing many images at once to a target size — usually smaller. It is fast and uniform, but it does not add detail. An <strong>image upscaler</strong> is the opposite: it takes one small image and produces a bigger version, keeping the result as sharp as possible. Pick a bulk resizer when you have a folder of photos that need to shrink to the same size; pick an upscaler when you have one small image that needs to get bigger.
          </p>
          <p>
            Many <strong>&quot;AI upscaler&quot; websites</strong> run the neural network on their servers: your image is uploaded, processed, and returned — often behind credits, watermarks, or fees, and your files leave your device. This tool is different: the Real-ESRGAN models run inside your own browser via TensorFlow.js, so you get the AI quality with zero uploads, zero signup, zero watermarks, and no usage limits. The trade-off of on-device AI is that the first run downloads the model weights (1–29 MB) and large jobs take longer than a data center would — a fair price for total privacy.
          </p>

          <h3>Ready to Upscale Your Images?</h3>
          <p>
            You now know what an image upscaler is, how the tiled AI engine works, who uses them, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, watch the live preview react to your settings, then press Start. In a few seconds you will have a larger, sharper image ready to use. It is free, private, and runs entirely inside your browser.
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
