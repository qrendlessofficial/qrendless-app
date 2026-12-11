/**
 * QREndless — QR Decode Rescue Ladder (v1)
 *
 * Deep decode reliability for the /qr-scanner/ tool. Owner report: QR codes
 * that scan instantly on other sites failed here with "No barcode or QR code
 * found in this image", especially broken / low-quality / heavily-customized
 * QRs (center logo, custom colors, styled dots).
 *
 * This module is the fix: a staged, budgeted decode ladder that runs
 * IN-PROCESS (main thread, never via worker-pool) and only after every fast
 * engine has failed. Each stage returns early on a confident hit — QR decoders
 * only emit text after Reed–Solomon error correction passes, so any decode is
 * trusted. A global time budget keeps the worst case bounded (~2s on the
 * upload path; less on camera stills).
 *
 * PURE CORE (bun-importable, unit-testable): every core function operates on
 * { data: Uint8ClampedArray | Uint8Array, width, height } RGBA buffers or the
 * internal Gray { gray, w, h } buffer. No DOM types, no canvas, no window.
 * DOM/canvas plumbing stays in ScannerApp.tsx.
 *
 * Stage list (see qrRescueDecode below for exact order and stage names):
 *   1. jsQR baseline (inversionAttempts 'attemptBoth')
 *   2. ZXing QRCodeReader union (TRY_HARDER, both binarizers)
 *   3. Scale ladder — bilinear upscale for tiny images, resample/downscale
 *      for huge or noisy ones
 *   4. Synthetic white quiet-zone pad (tight crops, destroyed padding)
 *   5. Percentile contrast stretch (washed-out / low-contrast photos)
 *   6. Binarization battery — global Otsu (normal/inverted/±bias) + adaptive
 *      integral-image thresholds at 3 window sizes
 *   7. Channel isolation — R/G/B planes + max/min channel merge (colored QR
 *      on colored background where luma collapses)
 *   8. Repair passes — 3×3 median denoise, median-after-downscale (module
 *      dropout), unsharp mask, binary morphological close/open (scratches,
 *      broken modules)
 *   9. Gamma / histogram-equalization normalization (over/under-exposed)
 *  10. Region split — 2×2 + 3×3 overlapping tiles + center patch, each with
 *      its own threshold pass (heavy center logos that break whole-frame
 *      binarization). Tile hit ⇒ full-frame confirm attempt, then return.
 *  11. Optional 90°/270° fast retry (jsQR + ZXing are rotation-invariant in
 *      practice; enabled via opts when tests demand it)
 *
 * Every stage is guarded by the deadline: an exhausted ladder silently
 * bails out with null and the caller shows its normal "no code" error.
 */

import jsQR from 'jsqr';
import type { DecodeHintType } from '@zxing/library';

// ─── Public types ────────────────────────────────────────────────────────────

/** RGBA raster the ladder operates on. Compatible with ImageData.data. */
export interface QrScanBuffer {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

/** One confident decode produced by the ladder. */
export interface QrLadderHit {
  text: string;
  format: 'QR_CODE';
  decoder: 'jsqr' | 'zxing';
  /** Stage name that produced the hit — for diagnostics and tests. */
  stage: string;
  /** Corner points when the decoder reports them; empty array when unknown. */
  bounds: Array<{ x: number; y: number }>;
}

export interface QrLadderOptions {
  /** Global wall-clock budget in ms. Default 1900 (image path). */
  budgetMs?: number;
  /** Allow the region-split (tile) stage. Default true. */
  enableTiles?: boolean;
  /** Allow the 90°/270° rotation retry stage. Default false. */
  enableRotations?: boolean;
  /** When provided, filled with one {stage, ms} entry per decode attempt —
   *  used by the self-test and diagnostics to see where budget is spent. */
  trace?: Array<{ stage: string; ms: number }>;
}

// ─── Internal buffer representation ──────────────────────────────────────────

interface Gray {
  gray: Uint8ClampedArray;
  w: number;
  h: number;
}

interface RawHit {
  text: string;
  bounds: Array<{ x: number; y: number }>;
}

type NowFn = () => number;
const now: NowFn = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

// ─── jsQR decoding ───────────────────────────────────────────────────────────

function jsqrOnRgba(data: Uint8ClampedArray, w: number, h: number): RawHit | null {
  try {
    const code = jsQR(data, w, h, { inversionAttempts: 'attemptBoth' });
    if (code && code.data) {
      const loc = code.location;
      return {
        text: code.data,
        bounds: [
          { x: loc.topLeftCorner.x, y: loc.topLeftCorner.y },
          { x: loc.topRightCorner.x, y: loc.topRightCorner.y },
          { x: loc.bottomRightCorner.x, y: loc.bottomRightCorner.y },
          { x: loc.bottomLeftCorner.x, y: loc.bottomLeftCorner.y },
        ],
      };
    }
  } catch {
    // jsQR throws on malformed input — treat as a miss
  }
  return null;
}

function grayToRgba(g: Gray): Uint8ClampedArray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    const v = gray[j];
    out[i] = v;
    out[i + 1] = v;
    out[i + 2] = v;
    out[i + 3] = 255;
  }
  return out;
}

function jsqrOnGray(g: Gray): RawHit | null {
  return jsqrOnRgba(grayToRgba(g), g.w, g.h);
}

// ─── ZXing QRCodeReader union (in-process, NOT via worker-pool) ─────────────

let _zxing: typeof import('@zxing/library') | null = null;
let _zxingPromise: Promise<typeof import('@zxing/library')> | null = null;

async function getZxing(): Promise<typeof import('@zxing/library')> {
  if (_zxing) return _zxing;
  if (!_zxingPromise) {
    _zxingPromise = import('@zxing/library').then((m) => {
      _zxing = m;
      return m;
    });
  }
  return _zxingPromise;
}

async function zxingOnGray(
  g: Gray,
  opts?: { tryHarder?: boolean; pure?: boolean; binarizer?: 'hybrid' | 'global' }
): Promise<RawHit | null> {
  let zx: typeof import('@zxing/library');
  try {
    zx = await getZxing();
  } catch {
    return null; // library unavailable — jsQR still covers the ladder
  }

  const hints = new Map<DecodeHintType, unknown>();
  if (opts?.tryHarder !== false) hints.set(zx.DecodeHintType.TRY_HARDER, true);
  if (opts?.pure) hints.set(zx.DecodeHintType.PURE_BARCODE, true);
  hints.set(zx.DecodeHintType.POSSIBLE_FORMATS, [zx.BarcodeFormat.QR_CODE]);

  const once = (binarizer: 'hybrid' | 'global'): RawHit | null => {
    try {
      const lum = new zx.RGBLuminanceSource(g.gray, g.w, g.h);
      const bin =
        binarizer === 'global'
          ? new zx.GlobalHistogramBinarizer(lum)
          : new zx.HybridBinarizer(lum);
      const reader = new zx.QRCodeReader();
      const res = reader.decode(new zx.BinaryBitmap(bin), hints);
      const pts = res.getResultPoints();
      const bounds: Array<{ x: number; y: number }> = [];
      if (pts) {
        for (const p of pts) {
          if (p) bounds.push({ x: Math.round(p.getX() * 100) / 100, y: Math.round(p.getY() * 100) / 100 });
        }
      }
      return { text: res.getText(), bounds };
    } catch {
      return null;
    }
  };

  const first = opts?.binarizer ?? 'hybrid';
  const hit = once(first) ?? (first === 'hybrid' ? once('global') : once('hybrid'));
  return hit;
}

// ─── Pure pixel ops (no DOM) ─────────────────────────────────────────────────

/** RGBA → luminance (BT.601, fixed point). Transparent pixels read as white.
 *  When any pixel has partial alpha, also returns a white-composited RGBA copy
 *  for jsQR (which ignores alpha and would otherwise see black holes). */
function rgbaToGray(
  data: Uint8ClampedArray | Uint8Array,
  w: number,
  h: number
): { g: Gray; composited: Uint8ClampedArray | null } {
  const n = w * h;
  const gray = new Uint8ClampedArray(n);
  let alphaSeen = false;
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const a = data[i + 3];
    if (a < 255) alphaSeen = true;
    if (a === 0) {
      gray[j] = 255;
    } else {
      // 306/1024 R + 601/1024 G + 117/1024 B, rounded
      gray[j] = (306 * data[i] + 601 * data[i + 1] + 117 * data[i + 2] + 512) >> 10;
    }
  }
  let composited: Uint8ClampedArray | null = null;
  if (alphaSeen) {
    composited = new Uint8ClampedArray(n * 4);
    for (let i = 0, j = 0; j < n; i += 4, j++) {
      const v = gray[j];
      composited[i] = v;
      composited[i + 1] = v;
      composited[i + 2] = v;
      composited[i + 3] = 255;
    }
  }
  return { g: { gray, w, h }, composited };
}

/** Bilinear resample (grayscale). Quality upscales for tiny renders. */
function resizeBilinear(g: Gray, nw: number, nh: number): Gray {
  nw = Math.max(8, Math.min(4096, nw | 0));
  nh = Math.max(8, Math.min(4096, nh | 0));
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(nw * nh);
  const xr = w / nw;
  const yr = h / nh;
  for (let y = 0; y < nh; y++) {
    const sy = (y + 0.5) * yr - 0.5;
    const y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
    const y1 = Math.min(h - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));
    const row0 = y0 * w;
    const row1 = y1 * w;
    const drow = y * nw;
    for (let x = 0; x < nw; x++) {
      const sx = (x + 0.5) * xr - 0.5;
      const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx)));
      const x1 = Math.min(w - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      const p00 = gray[row0 + x0];
      const p10 = gray[row0 + x1];
      const p01 = gray[row1 + x0];
      const p11 = gray[row1 + x1];
      out[drow + x] =
        p00 * (1 - fx) * (1 - fy) + p10 * fx * (1 - fy) + p01 * (1 - fx) * fy + p11 * fx * fy;
    }
  }
  return { gray: out, w: nw, h: nh };
}

/** Synthetic white quiet zone — tight screenshot crops, worn stickers. */
function padWhite(g: Gray, px: number): Gray {
  px = Math.max(4, Math.min(200, Math.round(px)));
  const w = g.w + px * 2;
  const h = g.h + px * 2;
  const out = new Uint8ClampedArray(w * h).fill(255);
  for (let y = 0; y < g.h; y++) {
    out.set(g.gray.subarray(y * g.w, y * g.w + g.w), (y + px) * w + px);
  }
  return { gray: out, w, h };
}

/** 90° rotation. dir 1 = clockwise, -1 = counter-clockwise. */
function rotate90(g: Gray, dir: 1 | -1): Gray {
  const w = g.w;
  const h = g.h;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = g.gray[y * w + x];
      if (dir === 1) out[x * h + (h - 1 - y)] = v;
      else out[(w - 1 - x) * h + y] = v;
    }
  }
  return { gray: out, w: h, h: w };
}

/** Integral image for O(1) window sums (exact — float64 holds integers < 2^53). */
function integral(g: Gray): Float64Array {
  const { gray, w, h } = g;
  const iw = w + 1;
  const out = new Float64Array(iw * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const o = (y + 1) * iw;
    const p = y * iw;
    for (let x = 0; x < w; x++) {
      rowSum += gray[y * w + x];
      out[o + x + 1] = out[p + x + 1] + rowSum;
    }
  }
  return out;
}

/** 2%/98% percentile contrast stretch — washed-out / faded photos. */
function contrastStretch(g: Gray, loPct = 0.02, hiPct = 0.98): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  let acc = 0;
  let lo = 0;
  let hi = 255;
  const lowCut = Math.round(total * loPct);
  const highCut = Math.round(total * hiPct);
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowCut) {
      lo = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= highCut) {
      hi = v;
      break;
    }
  }
  if (hi <= lo + 8) return g; // already full range
  const span = 255 / (hi - lo);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    lut[v] = Math.round((v - lo) * span);
  }
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = lut[g.gray[i]];
  return { gray: out, w: g.w, h: g.h };
}

/** Otsu global threshold. */
function otsuThreshold(g: Gray): number {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let thr = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += v * hist[v];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      thr = v;
    }
  }
  return thr;
}

/** Global binarization at an explicit threshold (values 0 | 255). */
function binarizeAt(g: Gray, thr: number, invert = false): Gray {
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) {
    const black = g.gray[i] <= thr ? 0 : 255;
    out[i] = invert ? 255 - black : black;
  }
  return { gray: out, w: g.w, h: g.h };
}

/** Bradley adaptive threshold via integral image — local, robust to uneven
 *  exposure, gradients and glow. win = window side in px, bias ∈ (0,1). */
function adaptiveThreshold(g: Gray, win: number, bias = 0.15): Gray {
  const { gray, w, h } = g;
  const side = Math.max(9, Math.min(201, Math.round(win) | 1)); // odd
  const ii = integral(g);
  const half = side >> 1;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(h - 1, y + half);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(w - 1, x + half);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        ii[(y1 + 1) * (w + 1) + x1 + 1] - ii[y0 * (w + 1) + x1 + 1] -
        ii[(y1 + 1) * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
      out[y * w + x] = gray[y * w + x] < sum * (1 - bias) / area ? 0 : 255;
    }
  }
  return { gray: out, w, h };
}

/** Per-channel planes + max/min merge from RGBA — colored QR on colored bg. */
function channelPlanes(data: Uint8ClampedArray | Uint8Array, w: number, h: number): Gray[] {
  const n = w * h;
  const planes = [new Uint8ClampedArray(n), new Uint8ClampedArray(n), new Uint8ClampedArray(n), new Uint8ClampedArray(n), new Uint8ClampedArray(n)];
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    planes[0][j] = r;
    planes[1][j] = g;
    planes[2][j] = b;
    planes[3][j] = Math.max(r, g, b); // max merge — dark ink on colored bg
    planes[4][j] = Math.min(r, g, b); // min merge — light ink on colored bg
  }
  return planes.map((gray) => ({ gray, w, h }));
}

/** Separable box blur (running sum) — basis for unsharp. */
function boxBlur3(g: Gray): Gray {
  const { gray, w, h } = g;
  const tmp = new Float32Array(w * h);
  const out = new Uint8ClampedArray(w * h);
  // horizontal
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let s = gray[row] * 2 + gray[row + 1];
    tmp[row] = s / 3;
    for (let x = 1; x < w; x++) {
      const R = x + 1 < w ? gray[row + x + 1] : gray[row + x];
      s += R - (x >= 2 ? gray[row + x - 2] : gray[row]);
      tmp[row + x] = s / 3;
    }
  }
  // vertical
  for (let x = 0; x < w; x++) {
    let s = tmp[x] * 2 + tmp[w + x];
    out[x] = s / 3;
    for (let y = 1; y < h; y++) {
      const D = y + 1 < h ? tmp[(y + 1) * w + x] : tmp[y * w + x];
      s += D - (y >= 2 ? tmp[(y - 2) * w + x] : tmp[y * w + x]);
      out[y * w + x] = s / 3;
    }
  }
  return { gray: out, w, h };
}

/** Unsharp mask — rescues soft-focus / interpolated upscales. */
function unsharp(g: Gray, amount = 0.9): Gray {
  const blur = boxBlur3(g);
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = g.gray[i] + Math.round((g.gray[i] - blur.gray[i]) * amount);
  }
  return { gray: out, w: g.w, h: g.h };
}

/** Median filter (3×3 or 5×5) — salt/pepper noise, thin scratches, speckle. */
function medianFilter(g: Gray, k: 3 | 5): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  const half = k >> 1;
  const win = new Uint8Array(k * k);
  for (let y = 0; y < h; y++) {
    const yLo = Math.max(0, y - half);
    const yHi = Math.min(h - 1, y + half);
    for (let x = 0; x < w; x++) {
      const xLo = Math.max(0, x - half);
      const xHi = Math.min(w - 1, x + half);
      let c = 0;
      for (let yy = yLo; yy <= yHi; yy++) {
        const row = yy * w;
        for (let xx = xLo; xx <= xHi; xx++) {
          win[c++] = gray[row + xx];
        }
      }
      // native numeric sort on the filled window (fast path for 9/25 elems)
      const view = win.subarray(0, c);
      view.sort();
      out[y * w + x] = view[c >> 1];
    }
  }
  return { gray: out, w, h };
}

/** Binary morphology (close/open) via integral image — O(n), kernel up to 21.
 *  close = dilate→erode (fills white gaps/scratches inside dark modules);
 *  open  = erode→dilate (removes white specks / dropout holes). */
function binaryMorph(g: Gray, k: number, kind: 'close' | 'open'): Gray {
  const side = Math.max(3, Math.min(21, (k | 1)));
  const half = side >> 1;
  const dilate = (src: Gray, max: boolean): Gray => {
    const ii = integral(src);
    const { w, h } = src;
    const out = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - half);
      const y1 = Math.min(h - 1, y + half);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - half);
        const x1 = Math.min(w - 1, x + half);
        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum =
          ii[(y1 + 1) * (w + 1) + x1 + 1] - ii[y0 * (w + 1) + x1 + 1] -
          ii[(y1 + 1) * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
        if (max) {
          out[y * w + x] = sum > 0 ? 255 : 0; // dilate
        } else {
          out[y * w + x] = sum >= area * 255 ? 255 : 0; // erode
        }
      }
    }
    return { gray: out, w, h };
  };
  // close: dilate then erode; open: erode then dilate
  return kind === 'close' ? dilate(dilate(g, true), false) : dilate(dilate(g, false), true);
}

/** Gamma normalization — over/under-exposed shots. gamma<1 brightens. */
function gammaAdjust(g: Gray, gamma: number): Gray {
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    lut[v] = Math.round(255 * Math.pow(v / 255, gamma));
  }
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = lut[g.gray[i]];
  return { gray: out, w: g.w, h: g.h };
}

/** Full histogram equalization — extreme exposure problems. */
function histEqualize(g: Gray): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  const cdf = new Uint32Array(256);
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    cdf[v] = acc;
  }
  const cdfMin = cdf.find((c) => c > 0) ?? 0;
  const denom = Math.max(1, total - cdfMin);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    lut[v] = Math.round(((cdf[v] - cdfMin) / denom) * 255);
  }
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = lut[g.gray[i]];
  return { gray: out, w: g.w, h: g.h };
}

/** Nearest-neighbor RGBA resample — bounds color-op memory for huge rasters. */
function resampleRgbaNearest(
  data: Uint8ClampedArray | Uint8Array,
  w: number,
  h: number,
  nw: number,
  nh: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(h - 1, Math.floor((y * h) / nh)) * w;
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(w - 1, Math.floor((x * w) / nw));
      const s = (sy + sx) * 4;
      const d = (y * nw + x) * 4;
      out[d] = data[s];
      out[d + 1] = data[s + 1];
      out[d + 2] = data[s + 2];
      out[d + 3] = data[s + 3];
    }
  }
  return out;
}

/** Extract a tile (region copy). Coordinates clamped. */
function tileOf(g: Gray, x0: number, y0: number, tw: number, th: number): Gray {
  const cx0 = Math.max(0, Math.min(g.w - 1, Math.round(x0)));
  const cy0 = Math.max(0, Math.min(g.h - 1, Math.round(y0)));
  const cw = Math.max(1, Math.min(g.w - cx0, Math.round(tw)));
  const ch = Math.max(1, Math.min(g.h - cy0, Math.round(th)));
  const out = new Uint8ClampedArray(cw * ch);
  for (let y = 0; y < ch; y++) {
    out.set(g.gray.subarray((cy0 + y) * g.w + cx0, (cy0 + y) * g.w + cx0 + cw), y * cw);
  }
  return { gray: out, w: cw, h: ch };
}

// ─── Orchestrator ────────────────────────────────────────────────────────────

/**
 * Run the full rescue ladder over one RGBA raster.
 *
 * @returns a confident QR decode, or null when every stage failed.
 */
export async function qrRescueDecode(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  opts: QrLadderOptions = {}
): Promise<QrLadderHit | null> {
  const w = width | 0;
  const h = height | 0;
  if (w < 21 || h < 21 || !rgba || rgba.length < w * h * 4) return null;

  const budgetMs = Math.max(200, opts.budgetMs ?? 1900);
  const enableTiles = opts.enableTiles ?? true;
  const enableRotations = opts.enableRotations ?? false;
  const t0 = now();
  const deadline = t0 + budgetMs;
  // Reserve room for the tile stage so heavy-logo images still get it even
  // when earlier stages ate most of the budget.
  const mainDeadline = enableTiles ? Math.min(deadline, t0 + budgetMs * 0.75) : deadline;

  const jsqrHit = (r: RawHit | null, stage: string, decoder: 'jsqr' | 'zxing'): QrLadderHit | null =>
    r ? { text: r.text, format: 'QR_CODE', decoder, stage, bounds: r.bounds } : null;

  const outOfTime = (dl: number) => now() >= dl;
  const trace = opts.trace;
  const mark = (stage: string, t: number) => {
    if (trace) trace.push({ stage, ms: Math.round((now() - t) * 10) / 10 });
  };

  const tryJsqr = async (g: Gray, stage: string, dl: number): Promise<QrLadderHit | null> => {
    if (outOfTime(dl)) return null;
    const t = now();
    const r = jsqrOnGray(g);
    mark(stage, t);
    return jsqrHit(r, stage, 'jsqr');
  };

  const tryZxing = async (g: Gray, stage: string, dl: number): Promise<QrLadderHit | null> => {
    if (outOfTime(dl)) return null;
    const t = now();
    const r = await zxingOnGray(g);
    mark(stage, t);
    return jsqrHit(r, stage, 'zxing');
  };

  /** jsQR + ZXing on the same buffer — the standard "union" probe. */
  const tryBoth = async (g: Gray, stage: string, dl: number): Promise<QrLadderHit | null> => {
    const j = await tryJsqr(g, stage, dl);
    if (j) return j;
    return tryZxing(g, stage, dl);
  };

  const prep = rgbaToGray(rgba, w, h);
  const g0: Gray = prep.g;
  const maxDim = Math.max(w, h);

  // ── Stage 1: jsQR baseline (attemptBoth) on the composited raster ──
  if (!outOfTime(mainDeadline)) {
    const baseRgba: Uint8ClampedArray =
      prep.composited ??
      (rgba instanceof Uint8ClampedArray ? rgba : grayToRgba(g0));
    const r = jsqrOnRgba(baseRgba, w, h);
    const hit = jsqrHit(r, 'jsqr-baseline', 'jsqr');
    if (hit) return hit;
  }

  // Working copy: every rescue stage after the baselines runs at ≤1200px.
  // Huge images gain nothing from full-res rescue passes (V10 = 57 modules ⇒
  // 21 px/module at 1200) but pay 3–5× the CPU for every op and decode.
  const WORK_MAX = 1200;
  const gw: Gray =
    maxDim > WORK_MAX
      ? resizeBilinear(g0, Math.round((w * WORK_MAX) / maxDim), Math.round((h * WORK_MAX) / maxDim))
      : g0;
  const wMax = Math.max(gw.w, gw.h);

  // ── Stage 2: ZXing union at baseline (TRY_HARDER, hybrid→global) ──
  {
    const gBase = maxDim > 1400
      ? resizeBilinear(g0, Math.round((w * 1400) / maxDim), Math.round((h * 1400) / maxDim))
      : g0;
    const hit = await tryZxing(gBase, 'zxing-baseline', mainDeadline);
    if (hit) return hit;
    if (gw !== gBase) {
      const hit2 = await tryBoth(gw, maxDim > 1600 ? 'scale-down-1200' : 'scale-mid-resample', mainDeadline);
      if (hit2) return hit2;
    }
  }

  // ── Stage 3: scale ladder (from the working copy) ──
  //  - tiny (≤400px): 2× and 3× bilinear upscale
  //  - small (≤800px): 2× upscale
  //  - mid/large: 0.55× resample — re-binarizing smaller often rescues noise,
  //    blur and dense-QR mush
  {
    const scales: Array<{ f: number; stage: string }> = [];
    if (wMax <= 400) {
      scales.push({ f: 2, stage: 'scale-up-2x' }, { f: 3, stage: 'scale-up-3x' });
    } else if (wMax <= 800) {
      scales.push({ f: 2, stage: 'scale-up-2x' });
    } else {
      scales.push({ f: 0.55, stage: 'scale-mid-resample' });
    }
    for (const s of scales) {
      const nw = Math.round(gw.w * s.f);
      const nh = Math.round(gw.h * s.f);
      if (nw < 24 || nh < 24 || nw * nh > 2200 * 2200) continue;
      const g = resizeBilinear(gw, nw, nh);
      const hit = await tryBoth(g, s.stage, mainDeadline);
      if (hit) return hit;
    }
  }

  // ── Stage 4: synthetic white quiet zone (tight crops) ──
  {
    const pad = Math.round(wMax * 0.08);
    const gp = padWhite(gw, pad);
    const hit = await tryBoth(gp, 'pad-white', mainDeadline);
    if (hit) return hit;
    const hit2 = await tryZxing(padWhite(contrastStretch(gw), pad), 'pad-white-contrast', mainDeadline);
    if (hit2) return hit2;
  }

  // ── Stage 5: percentile contrast stretch ──
  const gC = contrastStretch(gw);
  {
    const hit = await tryBoth(gC, 'contrast-stretch', mainDeadline);
    if (hit) return hit;
  }

  // ── Stage 6: binarization battery ──
  {
    const thr = otsuThreshold(gw);
    const variants: Array<{ g: Gray; stage: string; zxing: boolean }> = [
      { g: binarizeAt(gw, thr), stage: 'otsu', zxing: true },
      { g: binarizeAt(gw, thr, true), stage: 'otsu-inv', zxing: false },
      { g: binarizeAt(gw, Math.max(0, thr - 30)), stage: 'otsu-lo', zxing: false },
      { g: binarizeAt(gw, Math.min(255, thr + 30)), stage: 'otsu-hi', zxing: false },
      // Deep-bias thresholds: a mid-luminance center LOGO (custom QRs) forms a
      // third histogram peak. Otsu maps it onto the ink side, blanking a huge
      // blob of modules. A threshold BELOW the logo's luma erases the logo to
      // white instead — the EC layer then repairs the (half-size) damage.
      { g: binarizeAt(gw, Math.max(0, thr - 60)), stage: 'otsu-lo2', zxing: false },
      { g: binarizeAt(gw, Math.min(255, thr + 60)), stage: 'otsu-hi2', zxing: false },
    ];
    const thrC = otsuThreshold(gC);
    variants.push({ g: binarizeAt(gC, thrC), stage: 'otsu-contrast', zxing: true });
    for (const v of variants) {
      const hit = await tryJsqr(v.g, v.stage, mainDeadline);
      if (hit) return hit;
      if (v.zxing) {
        const zhit = await tryZxing(v.g, `${v.stage}-zxing`, mainDeadline);
        if (zhit) return zhit;
      }
    }

    // Adaptive (integral-image) thresholds — 3 window sizes.
    const windows = [
      Math.max(15, Math.round(wMax / 8)),
      Math.max(13, Math.round(wMax / 16)),
      Math.max(9, Math.round(wMax / 32)),
    ];
    for (let i = 0; i < windows.length; i++) {
      const g = adaptiveThreshold(gw, windows[i]);
      const hit = await tryJsqr(g, `adaptive-w${[8, 16, 32][i]}`, mainDeadline);
      if (hit) return hit;
      if (i === 1) {
        const zhit = await tryZxing(g, 'adaptive-w16-zxing', mainDeadline);
        if (zhit) return zhit;
      }
    }

    // PURE_BARCODE probe on the padded Otsu image — tight clean crops.
    const gPure = padWhite(binarizeAt(gw, thr), Math.round(wMax * 0.06));
    const pureHit = await tryZxing(gPure, 'otsu-pure', mainDeadline);
    if (pureHit) return pureHit;
  }

  // ── Stage 7: channel isolation (colored QR on colored background) ──
  {
    // Color source at working resolution — full-res planes waste CPU on huge
    // images and jsQR never benefits from >1200px color data.
    const colorData =
      maxDim > WORK_MAX
        ? resampleRgbaNearest(rgba, w, h, gw.w, gw.h)
        : (prep.composited ?? rgba);
    const planes = channelPlanes(colorData, gw.w, gw.h);
    const names = ['channel-r', 'channel-g', 'channel-b', 'channel-max', 'channel-min'];
    for (let i = 0; i < planes.length; i++) {
      const hit = await tryJsqr(planes[i], names[i], mainDeadline);
      if (hit) return hit;
    }
    // Otsu of the two most useful merges (max = dark ink, min = light ink).
    for (const idx of [3, 4]) {
      const g = binarizeAt(planes[idx], otsuThreshold(planes[idx]));
      const hit = await tryJsqr(g, `${names[idx]}-otsu`, mainDeadline);
      if (hit) return hit;
    }
  }

  // ── Stage 8: repair passes ──
  {
    // Median 3×3 — sensor noise, thin scratches.
    const gMed = medianFilter(gw, 3);
    const hitMed = await tryBoth(gMed, 'median3', mainDeadline);
    if (hitMed) return hitMed;

    // Median + Otsu — speckle noise that survives grayscale decoding but
    // vanishes under a denoised global threshold.
    {
      const g = binarizeAt(gMed, otsuThreshold(gMed));
      const hit = await tryJsqr(g, 'median3-otsu', mainDeadline);
      if (hit) return hit;
    }

    // Median-after-downscale — module dropout / styled dots: downscaling
    // shrinks dropout specks below the median window and cleans them.
    if (wMax > 300) {
      const ds = resizeBilinear(gw, Math.round(gw.w * 0.5), Math.round(gw.h * 0.5));
      const gMedDs = medianFilter(ds, 3);
      const hit = await tryBoth(gMedDs, 'median3-downscale', mainDeadline);
      if (hit) return hit;
      // Deep-bias threshold on the denoised buffer — logo + dropout combo.
      const thrDs = otsuThreshold(gMedDs);
      const hit2 = await tryJsqr(binarizeAt(gMedDs, Math.max(0, thrDs - 60)), 'median3-downscale-otsu-lo', mainDeadline);
      if (hit2) return hit2;
    }

    // Strong denoise battery — heavy sensor noise on dense QRs (small
    // modules, σ≥60). Blur averages gaussian noise before re-binarizing;
    // adaptive threshold on the blurred buffer handles uneven noise floors.
    {
      const b1 = boxBlur3(boxBlur3(gw));
      const hitB = await tryJsqr(b1, 'blur2', mainDeadline);
      if (hitB) return hitB;
      const thrB = otsuThreshold(b1);
      const hitB2 = await tryJsqr(binarizeAt(b1, thrB), 'blur2-otsu', mainDeadline);
      if (hitB2) return hitB2;
      const hitB3 = await tryJsqr(adaptiveThreshold(b1, Math.max(15, Math.round(wMax / 8))), 'blur2-adaptive', mainDeadline);
      if (hitB3) return hitB3;
    }

    // Unsharp mask — soft focus, interpolated upscale mush.
    const gSharp = unsharp(gw, 1.0);
    const hitSharp = await tryBoth(gSharp, 'sharpen', mainDeadline);
    if (hitSharp) return hitSharp;

    // Binary morphology on the Otsu image — broken modules, scratches.
    const thr = otsuThreshold(gw);
    const bin = binarizeAt(gw, thr);
    for (const kind of ['close', 'open'] as const) {
      for (const k of [3, 7]) {
        const g = binaryMorph(bin, k, kind);
        const hit = await tryJsqr(g, `morph-${kind}-${k}`, mainDeadline);
        if (hit) return hit;
        if (kind === 'close' && k === 3) {
          const zhit = await tryZxing(g, 'morph-close-3-zxing', mainDeadline);
          if (zhit) return zhit;
        }
      }
    }

    // Logo-erase cluster — colored mid-luma LOGOS on QRs. Deep thresholds
    // erase the logo to white while true ink (much darker) stays black; a
    // black-closing then refills small white dropout holes inside modules.
    // Per-channel deep biases separate logo from ink when gray luma
    // collapses them (amber logo R=190 vs brown ink R=134 vs cream bg R=245).
    {
      for (const bias of [90, 120] as const) {
        const hit = await tryJsqr(
          binarizeAt(gw, Math.max(0, thr - bias)),
          `otsu-lo${bias === 90 ? 3 : 4}`,
          mainDeadline
        );
        if (hit) return hit;
      }

      const binDeep = binarizeAt(gw, Math.max(0, thr - 90));
      const g = binaryMorph(binDeep, 7, 'open');
      const hit = await tryJsqr(g, 'logo-erase-open7', mainDeadline);
      if (hit) return hit;

      const colorData =
        maxDim > WORK_MAX
          ? resampleRgbaNearest(rgba, w, h, gw.w, gw.h)
          : (prep.composited ?? rgba);
      const planes2 = channelPlanes(colorData, gw.w, gw.h);
      for (let i = 0; i < 2; i++) {
        const thrP = otsuThreshold(planes2[i]);
        for (const bias of [30, 60] as const) {
          const hit = await tryJsqr(
            binarizeAt(planes2[i], Math.max(0, thrP - bias)),
            `channel-${['r', 'g'][i]}-lo${bias}`,
            mainDeadline
          );
          if (hit) return hit;
        }
      }
    }
  }

  // ── Stage 9: gamma / exposure normalization ──
  {
    const gBright = gammaAdjust(gw, 0.5); // lift underexposed shadows
    const hitBright = await tryBoth(gBright, 'gamma-bright', mainDeadline);
    if (hitBright) return hitBright;

    const gDark = gammaAdjust(gw, 1.9); // pull overexposed highlights
    const hitDark = await tryBoth(gDark, 'gamma-dark', mainDeadline);
    if (hitDark) return hitDark;

    const gEq = histEqualize(gw);
    const hitEq = await tryBoth(gEq, 'histeq', mainDeadline);
    if (hitEq) return hitEq;
  }

  // ── Stage 10: region split for heavy-logo QRs ──
  // Overlapping tiles + center patch. A tile that contains the QR's finder
  // cluster (2+ position patterns) decodes cleanly with its OWN threshold,
  // sidestepping whole-frame binarization poisoned by a big center logo.
  if (enableTiles && !outOfTime(deadline)) {
    const decodeTile = async (g: Gray, stage: string): Promise<QrLadderHit | null> => {
      // Work at a sane size: upscale micro tiles, downscale monster tiles.
      let t = g;
      const tMax = Math.max(t.w, t.h);
      if (tMax < 140) {
        t = resizeBilinear(t, Math.round(t.w * 3), Math.round(t.h * 3));
      } else if (tMax > 900) {
        const f = 900 / tMax;
        t = resizeBilinear(t, Math.round(t.w * f), Math.round(t.h * f));
      }
      const bin = binarizeAt(t, otsuThreshold(t));
      const hit = await tryJsqr(bin, stage, deadline);
      if (hit) return hit;
      const adj = adaptiveThreshold(t, Math.max(11, Math.round(Math.min(t.w, t.h) / 6)));
      return tryJsqr(adj, `${stage}-adaptive`, deadline);
    };

    const grids: Array<{ n: number; ov: number; stage: string }> = [
      { n: 2, ov: 0.35, stage: 'tiles-2x2' },
      { n: 3, ov: 0.25, stage: 'tiles-3x3' },
    ];
    for (const grid of grids) {
      const stepW = gw.w / grid.n;
      const stepH = gw.h / grid.n;
      const tw = Math.min(gw.w, stepW * (1 + grid.ov * 2));
      const th = Math.min(gw.h, stepH * (1 + grid.ov * 2));
      for (let iy = 0; iy < grid.n; iy++) {
        for (let ix = 0; ix < grid.n; ix++) {
          if (outOfTime(deadline)) break;
          const x0 = Math.max(0, ix * stepW - stepW * grid.ov);
          const y0 = Math.max(0, iy * stepH - stepH * grid.ov);
          const hit = await decodeTile(tileOf(gw, x0, y0, tw, th), grid.stage);
          if (hit) return hit;
        }
      }
    }

    // Center patch — the logo neighborhood at its own threshold.
    if (!outOfTime(deadline)) {
      const cw = gw.w * 0.55;
      const chh = gw.h * 0.55;
      const hit = await decodeTile(tileOf(gw, (gw.w - cw) / 2, (gw.h - chh) / 2, cw, chh), 'tiles-center');
      if (hit) return hit;
    }
  }

  // ── Stage 11: fast 90°/270° retry (opt-in; jsQR+ZXing handle rotation
  //    internally, so this only runs when tests prove it necessary) ──
  if (enableRotations && !outOfTime(deadline)) {
    for (const dir of [1, -1] as const) {
      const g = rotate90(gw, dir);
      const hit = await tryBoth(g, dir === 1 ? 'rot90' : 'rot270', deadline);
      if (hit) return hit;
    }
  }

  return null;
}
