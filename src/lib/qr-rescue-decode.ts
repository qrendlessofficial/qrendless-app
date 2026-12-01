/**
 * QR RESCUE ENGINE — deep-scan ladder for the QR Scanner tool.
 * ─────────────────────────────────────────────────────────────────────────────
 * ZERO-HARM CONTRACT: this is an ADD-ONLY new file. It does not modify any
 * existing engine (lib/barcode-decode, bulk-barcode/scan-engine, ScannerApp
 * internals). The scanner calls it ONLY after its existing fast engines
 * (BarcodeDetector + multi-resolution jsQR + worker pool) have failed, so
 * easy scans keep their exact current instant behavior.
 *
 * Built for real-world damaged / stylized QR codes that plain jsQR misses:
 *   - heavy logo overlay (relies on QR error correction + rescues)
 *   - dot-style / rounded / custom-shaped modules
 *   - gradient & colored QR codes (low luminance contrast)
 *   - inverted / dark-background QR codes
 *   - low quality, JPEG artifacts, noise, blur, overexposure
 *   - tiny renders, tight crops, eaten quiet zones, rotated photos
 *
 * Engines (all 100% on-device, images never leave the browser):
 *   zxw    — zxing-wasm (zxing-cpp C++ port): strongest detector, built-in
 *            tryDownscale/tryInvert/tryRotate, reads QRCode/MicroQRCode/
 *            RMQRCode/DataMatrix/Aztec/PDF417
 *   jsQR   — independent JS decoder, good on partial damage (attemptBoth)
 *   zxlib  — @zxing/library MultiFormatReader on raw gray (hybrid+global)
 *   zbar   — @undecaf/zbar-wasm QR second opinion
 *
 * The pure core never touches the DOM — unit-testable in Node
 * (see scripts/qr-scan-selftest.mjs).
 */

import jsQR from 'jsqr';

export interface QrHit {
  text: string;
  format: string;
  /** Which rescue pass found this code — for diagnostics and honesty. */
  pass: string;
}

interface Gray {
  gray: Uint8ClampedArray;
  w: number;
  h: number;
}

interface RGBA {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

/** Raster cap — bounds per-pass work (speed + memory) on huge photos. */
const MAX_SIDE = 1600;
/** Images smaller than this on the short side get an upscale rescue. */
const TINY_SIDE = 480;
/** Quiet-zone width for the pad rescue (6% of the long side). */
const PAD_RATIO = 0.06;
/** Tile overlap so a small QR cut by a quadrant border stays inside a tile. */
const TILE_OVERLAP = 0.18;

// ─── Pure pixel helpers (no DOM — Node-safe) ────────────────────────────────

function toRGBAView(rgba: Uint8ClampedArray, w: number, h: number): RGBA {
  return { data: rgba, w, h };
}

/** RGBA → luminance; fully transparent pixels read as white. */
function toGray(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    gray[j] =
      data[i + 3] === 0 ? 0xff : (306 * data[i] + 601 * data[i + 1] + 117 * data[i + 2] + 0x200) >> 10;
  }
  return { gray, w, h };
}

/** Gray → opaque RGBA (for jsQR which needs RGBA input). */
function grayToRgba(g: Gray): RGBA {
  const { gray, w, h } = g;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    data[i] = data[i + 1] = data[i + 2] = gray[j];
    data[i + 3] = 0xff;
  }
  return { data, w, h };
}

function invertGray(g: Gray): Gray {
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = 0xff - g.gray[i];
  return { gray: out, w: g.w, h: g.h };
}

/** 2%/98% percentile contrast stretch — rescues washed-out / low-contrast QRs. */
function contrastStretch(g: Gray): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  const lowCut = Math.round(total * 0.02);
  const highCut = Math.round(total * 0.98);
  let acc = 0;
  let lo = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowCut) {
      lo = v;
      break;
    }
  }
  acc = 0;
  let hi = 255;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= total - highCut) {
      hi = v;
      break;
    }
  }
  const out = new Uint8ClampedArray(g.gray.length);
  const span = Math.max(hi - lo, 1);
  for (let i = 0; i < g.gray.length; i++) {
    out[i] = Math.min(255, Math.max(0, Math.round(((g.gray[i] - lo) / span) * 255)));
  }
  return { gray: out, w: g.w, h: g.h };
}

/** Otsu global threshold binarization (optionally inverted). */
function otsuBinarize(g: Gray, invert = false): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let threshold = 127;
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
      threshold = v;
    }
  }
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) {
    const dark = g.gray[i] <= threshold;
    out[i] = (dark !== invert ? 0x00 : 0xff);
  }
  return { gray: out, w: g.w, h: g.h };
}

/**
 * Adaptive mean threshold via integral image — local window threshold.
 * Rescues gradient-colored QRs and uneven lighting that global Otsu misses.
 */
function adaptiveMean(g: Gray, window: number, bias = 8): Gray {
  const { gray, w, h } = g;
  const win = Math.max(3, window | 1);
  const half = win >> 1;
  // Integral image (row-major, 64-bit via two 32-bit halves is overkill —
  // use Float64; gray sums fit well within double precision here).
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    for (let x = 0; x < w; x++) {
      rowSum += gray[y * w + x];
      integral[(y + 1) * (w + 1) + (x + 1)] = integral[y * (w + 1) + (x + 1)] + rowSum;
    }
  }
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(h - 1, y + half);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(w - 1, x + half);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * (w + 1) + (x1 + 1)] -
        integral[y0 * (w + 1) + (x1 + 1)] -
        integral[(y1 + 1) * (w + 1) + x0] +
        integral[y0 * (w + 1) + x0];
      const mean = sum / area;
      out[y * w + x] = gray[y * w + x] < mean - bias ? 0x00 : 0xff;
    }
  }
  return { gray: out, w, h };
}

/** 3x3 max filter (dilate dark modules — closes gaps in dot-style QRs). */
function dilate3(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      let m = 255;
      for (let yy = y0; yy <= y1; yy++) {
        const row = yy * w;
        if (gray[row + x0] < m) m = gray[row + x0];
        if (gray[row + x] < m) m = gray[row + x];
        if (gray[row + x1] < m) m = gray[row + x1];
      }
      out[y * w + x] = m;
    }
  }
  return { gray: out, w, h };
}

/** 3x3 min filter (erode dark modules — thins fat/bleeding modules). */
function erode3(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      let m = 0;
      for (let yy = y0; yy <= y1; yy++) {
        const row = yy * w;
        if (gray[row + x0] > m) m = gray[row + x0];
        if (gray[row + x] > m) m = gray[row + x];
        if (gray[row + x1] > m) m = gray[row + x1];
      }
      out[y * w + x] = m;
    }
  }
  return { gray: out, w, h };
}

/** 5x5 max filter (strong dilation — bridges wide gaps in dot-style QRs). */
function dilate5(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 2);
    const y1 = Math.min(h - 1, y + 2);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 2);
      const x1 = Math.min(w - 1, x + 2);
      let m = 255;
      for (let yy = y0; yy <= y1; yy++) {
        const row = yy * w;
        for (let xx = x0; xx <= x1; xx++) {
          if (gray[row + xx] < m) m = gray[row + xx];
        }
      }
      out[y * w + x] = m;
    }
  }
  return { gray: out, w, h };
}

/** Mask a centered circular region to flat white — rescues stylized QRs
 * that stamp a logo over the middle: the decoder then sees a clean hole and
 * the error-correction level rebuilds the missing modules. */
function maskCenterWhite(g: Gray, radiusFrac: number): Gray {
  const out = new Uint8ClampedArray(g.gray);
  const cx = g.w / 2;
  const cy = g.h / 2;
  const r = Math.min(g.w, g.h) * radiusFrac;
  const r2 = r * r;
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(g.h - 1, Math.ceil(cy + r));
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(g.w - 1, Math.ceil(cx + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) out[y * g.w + x] = 0xff;
    }
  }
  return { gray: out, w: g.w, h: g.h };
}

/** Light 3x3 box blur — tames JPEG noise before local thresholding. */
function blur3(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      const s =
        gray[y0 * w + x0] + gray[y0 * w + x] + gray[y0 * w + x1] +
        gray[y * w + x0] + gray[y * w + x] + gray[y * w + x1] +
        gray[y1 * w + x0] + gray[y1 * w + x] + gray[y1 * w + x1];
      out[y * w + x] = Math.round(s / 9);
    }
  }
  return { gray: out, w, h };
}

/** Nearest-neighbor upscale — rescues tiny renders. */
function upscale(g: Gray, factor: number): Gray {
  const w = Math.min(MAX_SIDE, g.w * factor);
  const h = Math.min(MAX_SIDE, g.h * factor);
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(g.h - 1, (y / factor) | 0);
    const srcRow = sy * g.w;
    const dstRow = y * w;
    for (let x = 0; x < w; x++) {
      out[dstRow + x] = g.gray[srcRow + Math.min(g.w - 1, (x / factor) | 0)];
    }
  }
  return { gray: out, w, h };
}

/** Crop to a centered fraction (removes busy background around a small QR). */
function centerCrop(g: Gray, frac: number): Gray {
  const w0 = Math.max(16, Math.round(g.w * frac));
  const h0 = Math.max(16, Math.round(g.h * frac));
  const x0 = (g.w - w0) >> 1;
  const y0 = (g.h - h0) >> 1;
  return crop(g, x0, y0, w0, h0);
}

function crop(g: Gray, x0: number, y0: number, w: number, h: number): Gray {
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    out.set(g.gray.subarray((y0 + y) * g.w + x0, (y0 + y) * g.w + x0 + w), y * w);
  }
  return { gray: out, w, h };
}

/** Synthetic white quiet zone — rescues eaten/tight-cropped borders. */
function padQuietZone(g: Gray, ratio = PAD_RATIO): Gray {
  const px = Math.max(4, Math.round(Math.max(g.w, g.h) * ratio));
  const w = g.w + px * 2;
  const h = g.h + px * 2;
  const out = new Uint8ClampedArray(w * h).fill(0xff);
  for (let y = 0; y < g.h; y++) {
    out.set(g.gray.subarray(y * g.w, (y + 1) * g.w), (y + px) * w + px);
  }
  return { gray: out, w, h };
}

function rot90(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[x * h + (h - 1 - y)] = gray[y * w + x];
    }
  }
  return { gray: out, w: h, h: w };
}

function rot270(g: Gray): Gray {
  const { gray, w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[(w - 1 - x) * h + y] = gray[y * w + x];
    }
  }
  return { gray: out, w: h, h: w };
}

// ─── Color-channel isolations (stylized / gradient / colored QRs) ───────────

/** min(R,G,B) — dark modules stay dark in ANY hue; kills hue dependence. */
function minChannel(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    gray[j] = Math.min(data[i], data[i + 1], data[i + 2]);
  }
  return { gray, w, h };
}

/** Saturation channel — colored modules pop even on a white background. */
function saturationChannel(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
    const mn = Math.min(data[i], data[i + 1], data[i + 2]);
    gray[j] = mx === 0 ? 0 : 0xff - Math.round(((mx - mn) / mx) * 0xff);
  }
  return { gray, w, h };
}

function redChannel(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) gray[j] = data[i];
  return { gray, w, h };
}

function greenChannel(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) gray[j] = data[i + 1];
  return { gray, w, h };
}

function blueChannel(r: RGBA): Gray {
  const { data, w, h } = r;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) gray[j] = data[i + 2];
  return { gray, w, h };
}

// ─── Engine adapters ────────────────────────────────────────────────────────

const ZXW_2D_FORMATS = ['QRCode', 'MicroQRCode', 'RMQRCode', 'DataMatrix', 'Aztec', 'PDF417'];

interface ZxwResultLike {
  getText(): string;
  getBarcodeFormat?: () => unknown;
}

/** zxing-wasm (zxing-cpp) — strongest detector, reads on ImageData-like input. */
async function decodeZxw(r: RGBA, pass: string): Promise<QrHit[]> {
  try {
    const { readBarcodes } = await import('zxing-wasm');
    const like = {
      data: r.data instanceof Uint8ClampedArray ? r.data : new Uint8ClampedArray(r.data),
      width: r.w,
      height: r.h,
      colorSpace: 'srgb',
    } as never;
    const results = (await readBarcodes(like, {
      tryDownscale: true,
      tryInvert: true,
      tryRotate: true,
      tryHarder: true,
      formats: ZXW_2D_FORMATS,
      // deno-lint-ignore no-explicit-any
    })) as Array<{ text: string; format: string }>;
    return results.map((res) => ({ text: res.text, format: res.format || 'QRCode', pass }));
  } catch {
    return [];
  }
}

/** jsQR — independent JS decoder; attemptBoth covers inverted codes. */
async function decodeJsQr(r: RGBA, pass: string): Promise<QrHit[]> {
  try {
    const res = jsQR(r.data, r.w, r.h, { inversionAttempts: 'attemptBoth' });
    return res ? [{ text: res.data, format: 'QRCode', pass }] : [];
  } catch {
    return [];
  }
}

/** @zxing/library QRCodeReader on a raw gray buffer (both binarizers).
 * Uses the dedicated QR reader (not MultiFormatReader) — dedicated readers
 * fail silently with exceptions instead of logging console noise on every
 * non-match, which keeps the browser console clean during rescues. */
async function decodeZxlibGray(g: Gray, pass: string): Promise<QrHit[]> {
  try {
    const zx = await import('@zxing/library');
    const hints = new Map<number, unknown>();
    hints.set(zx.DecodeHintType.TRY_HARDER, true);
    const once = (hybrid: boolean): QrHit | null => {
      const lum = new zx.RGBLuminanceSource(g.gray, g.w, g.h);
      const bin = hybrid ? new zx.HybridBinarizer(lum) : new zx.GlobalHistogramBinarizer(lum);
      try {
        const res = new zx.QRCodeReader().decode(new zx.BinaryBitmap(bin), hints as never) as unknown as ZxwResultLike;
        return { text: res.getText(), format: 'QRCode', pass };
      } catch {
        return null;
      }
    };
    const hit = once(true) ?? once(false);
    return hit ? [hit] : [];
  } catch {
    return [];
  }
}

interface ZBarScannerLike {
  setConfig(sym: number, cfg: number, val: number): void;
  scan(image: unknown): number;
}

let zbarScannerPromise: Promise<ZBarScannerLike | null> | null = null;

/** Lazily initialize ZBar WASM with QR enabled (QR second opinion). */
async function getZbarScanner(): Promise<ZBarScannerLike | null> {
  if (!zbarScannerPromise) {
    zbarScannerPromise = (async () => {
      try {
        const zbar = await import('@undecaf/zbar-wasm');
        const scanner = (await zbar.ZBarScanner.create()) as unknown as ZBarScannerLike;
        try {
          scanner.setConfig(
            zbar.ZBarSymbolType.ZBAR_QRCODE as number,
            zbar.ZBarConfigType.ZBAR_CFG_ENABLE,
            1,
          );
        } catch {
          /* keep library defaults */
        }
        return scanner;
      } catch {
        return null;
      }
    })();
  }
  return zbarScannerPromise;
}

async function decodeZbarGray(g: Gray, pass: string): Promise<QrHit[]> {
  const scanner = await getZbarScanner();
  if (!scanner) return [];
  try {
    const zbar = await import('@undecaf/zbar-wasm');
    const symbols = await zbar.scanGrayBuffer(g.gray.buffer as ArrayBuffer, g.w, g.h, scanner as never);
    const qrType = zbar.ZBarSymbolType.ZBAR_QRCODE as number;
    return symbols
      .filter((s) => s.type === qrType)
      .map((s) => ({ text: s.decode(), format: 'QRCode', pass }))
      .filter((s) => s.text.length > 0);
  } catch {
    return [];
  }
}

// ─── The rescue ladder ──────────────────────────────────────────────────────

/** Downscale huge photos once; keep aspect. */
function fitMaxSide(r: RGBA): RGBA {
  const long = Math.max(r.w, r.h);
  if (long <= MAX_SIDE) return r;
  const scale = MAX_SIDE / long;
  const w = Math.max(1, Math.round(r.w * scale));
  const h = Math.max(1, Math.round(r.h * scale));
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(r.h - 1, (y / scale) | 0);
    for (let x = 0; x < w; x++) {
      const sx = Math.min(r.w - 1, (x / scale) | 0);
      const di = (y * w + x) * 4;
      const si = (sy * r.w + sx) * 4;
      out[di] = r.data[si];
      out[di + 1] = r.data[si + 1];
      out[di + 2] = r.data[si + 2];
      out[di + 3] = r.data[si + 3];
    }
  }
  return { data: out, w, h };
}

function tiles(g: Gray): Gray[] {
  const out: Gray[] = [];
  const ov = Math.round(Math.min(g.w, g.h) * TILE_OVERLAP);
  const tw = Math.ceil(g.w / 2) + ov;
  const th = Math.ceil(g.h / 2) + ov;
  const spots: Array<[number, number]> = [
    [0, 0],
    [g.w - tw, 0],
    [0, g.h - th],
    [g.w - tw, g.h - th],
  ];
  for (const [x0, y0] of spots) {
    const cx = Math.max(0, Math.min(x0, g.w - tw));
    const cy = Math.max(0, Math.min(y0, g.h - th));
    out.push(crop(g, cx, cy, tw, th));
  }
  return out;
}

/**
 * Decode a stubborn QR from raw RGBA pixels.
 * Runs the full rescue ladder until a hit is found (or all passes fail).
 * `multi` keeps scanning for additional codes (bulk-style usage).
 */
export async function rescueQrDecodeRgba(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts?: { multi?: boolean },
): Promise<QrHit[]> {
  const multi = opts?.multi === true;
  const base = fitMaxSide(toRGBAView(rgba, w, h));
  const g0 = toGray(base);
  const hits: QrHit[] = [];
  const push = (found: QrHit[]): boolean => {
    for (const f of found) {
      if (!hits.some((x) => x.text === f.text && x.format === f.format)) hits.push(f);
    }
    return hits.length > 0;
  };
  const g = g0;
  const tiny = Math.min(g.w, g.h) < TINY_SIDE;

  // Stage 1 — strongest engine straight on the original pixels.
  if (push(await decodeZxw(base, 'zxw-base'))) if (!multi) return hits;

  // Stage 2 — independent JS engine (partial damage / perspective).
  if (push(await decodeJsQr(base, 'jsqr-base'))) if (!multi) return hits;

  // Stage 3 — ZXing JS on raw gray (both binarizers, TRY_HARDER).
  if (push(await decodeZxlibGray(g, 'zxlib-base'))) if (!multi) return hits;

  // Stage 4 — global Otsu binarization (+ inverse).
  const otsu = otsuBinarize(g);
  if (push(await decodeZxw(grayToRgba(otsu), 'otsu'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(otsu), 'otsu-jsqr'))) if (!multi) return hits;
  const otsuInv = otsuBinarize(g, true);
  if (push(await decodeJsQr(grayToRgba(otsuInv), 'otsu-inv'))) if (!multi) return hits;

  // Stage 5 — adaptive local threshold (gradient QRs, uneven lighting).
  const ad16 = adaptiveMean(g, 16, 8);
  if (push(await decodeZxw(grayToRgba(ad16), 'adaptive16'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(ad16), 'adaptive16-jsqr'))) if (!multi) return hits;
  const ad48 = adaptiveMean(g, 48, 10);
  if (push(await decodeZxw(grayToRgba(ad48), 'adaptive48'))) if (!multi) return hits;

  // Stage 6 — contrast stretch (washed / low-contrast prints).
  const cs = contrastStretch(g);
  if (push(await decodeJsQr(grayToRgba(cs), 'contrast-jsqr'))) if (!multi) return hits;
  if (push(await decodeZxw(grayToRgba(cs), 'contrast'))) if (!multi) return hits;

  // Stage 7 — color-channel isolations (colored / gradient / hue-stylized QRs).
  const minC = minChannel(base);
  if (push(await decodeZxw(grayToRgba(otsuBinarize(minC)), 'min-channel-otsu'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(adaptiveMean(minC, 16, 8)), 'min-channel-adaptive'))) if (!multi) return hits;
  const satC = saturationChannel(base);
  if (push(await decodeZxw(grayToRgba(otsuBinarize(satC)), 'saturation-otsu'))) if (!multi) return hits;
  const rC = redChannel(base);
  if (push(await decodeZxw(grayToRgba(otsuBinarize(rC)), 'red-channel'))) if (!multi) return hits;
  const gC = greenChannel(base);
  if (push(await decodeZxw(grayToRgba(otsuBinarize(gC)), 'green-channel'))) if (!multi) return hits;
  const bC = blueChannel(base);
  if (push(await decodeZxw(grayToRgba(otsuBinarize(bC)), 'blue-channel'))) if (!multi) return hits;

  // Stage 8 — morphology (dot-style gaps / fat bleeding modules).
  if (push(await decodeJsQr(grayToRgba(dilate3(otsu)), 'dilate-jsqr'))) if (!multi) return hits;
  if (push(await decodeZxw(grayToRgba(dilate3(otsu)), 'dilate'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(erode3(otsu)), 'erode-jsqr'))) if (!multi) return hits;
  if (push(await decodeZxw(grayToRgba(dilate3(erode3(otsu))), 'close'))) if (!multi) return hits;
  const d5 = dilate5(otsu);
  if (push(await decodeZxw(grayToRgba(d5), 'dilate5'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(d5), 'dilate5-jsqr'))) if (!multi) return hits;
  const ad12 = adaptiveMean(g, 12, 8);
  if (push(await decodeZxw(grayToRgba(dilate5(ad12)), 'adaptive12-dilate5'))) if (!multi) return hits;

  // Stage 8.5 — white-hole rescue: stylized QRs stamp a logo over the center;
  // masking the stamped region to flat white lets error correction rebuild it.
  for (const rf of [0.18, 0.26, 0.34, 0.42]) {
    if (push(await decodeZxw(grayToRgba(maskCenterWhite(otsu, rf)), `hole-${rf}-otsu`))) if (!multi) return hits;
    if (push(await decodeJsQr(grayToRgba(maskCenterWhite(otsu, rf)), `hole-${rf}-jsqr`))) if (!multi) return hits;
  }
  if (push(await decodeZxw(grayToRgba(maskCenterWhite(ad16, 0.3)), 'hole-adaptive'))) if (!multi) return hits;

  // Stage 9 — blur-then-local-threshold (JPEG noise / artifacts).
  const bl = adaptiveMean(blur3(g), 16, 8);
  if (push(await decodeZxw(grayToRgba(bl), 'blur-adaptive'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(bl), 'blur-adaptive-jsqr'))) if (!multi) return hits;

  // Stage 10 — upscale tiny renders.
  if (tiny) {
    const up = upscale(otsu, 2);
    if (push(await decodeZxw(grayToRgba(up), 'upscale-otsu'))) if (!multi) return hits;
    if (push(await decodeJsQr(grayToRgba(up), 'upscale-otsu-jsqr'))) if (!multi) return hits;
    const upRaw = upscale(g, 2);
    if (push(await decodeZxw(grayToRgba(upRaw), 'upscale-raw'))) if (!multi) return hits;
    const upAd = adaptiveMean(upRaw, 16, 8);
    if (push(await decodeZxw(grayToRgba(upAd), 'upscale-adaptive'))) if (!multi) return hits;
    if (push(await decodeJsQr(grayToRgba(upAd), 'upscale-adaptive-jsqr'))) if (!multi) return hits;
  }

  // Stage 11 — quiet-zone rescue (tight crops / stickers over the border).
  const padded = padQuietZone(otsu);
  if (push(await decodeZxw(grayToRgba(padded), 'otsu-pad'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(padded), 'otsu-pad-jsqr'))) if (!multi) return hits;
  const paddedRaw = padQuietZone(g);
  if (push(await decodeZxw(grayToRgba(paddedRaw), 'pad-raw'))) if (!multi) return hits;

  // Stage 12 — rotation rescues (sideways photos).
  if (push(await decodeZxw(grayToRgba(rot90(otsu)), 'rot90-otsu'))) if (!multi) return hits;
  if (push(await decodeZxw(grayToRgba(rot270(otsu)), 'rot270-otsu'))) if (!multi) return hits;

  // Stage 13 — center crop (small QR inside a busy photo).
  const cc = centerCrop(g, 0.7);
  if (push(await decodeZxw(grayToRgba(cc), 'center-crop'))) if (!multi) return hits;
  if (push(await decodeJsQr(grayToRgba(cc), 'center-crop-jsqr'))) if (!multi) return hits;
  const ccOtsu = otsuBinarize(cc);
  if (push(await decodeZxw(grayToRgba(ccOtsu), 'center-crop-otsu'))) if (!multi) return hits;

  // Stage 14 — 2x2 overlapping tiles (QR occupies one quadrant).
  for (const t of tiles(g)) {
    if (push(await decodeZxw(grayToRgba(otsuBinarize(t)), 'tile-otsu'))) if (!multi) return hits;
  }

  // Stage 15 — ZBar QR second opinion (raw + otsu + inverted).
  if (push(await decodeZbarGray(g, 'zbar'))) if (!multi) return hits;
  if (push(await decodeZbarGray(otsu, 'zbar-otsu'))) if (!multi) return hits;
  if (push(await decodeZbarGray(invertGray(g), 'zbar-inv'))) if (!multi) return hits;

  return hits;
}

/**
 * DOM convenience wrapper for the scanner tool: takes a canvas-drawn
 * ImageData directly. Runs the identical ladder.
 */
export async function rescueQrFromImageData(
  imageData: { data: Uint8ClampedArray; width: number; height: number },
  opts?: { multi?: boolean },
): Promise<QrHit[]> {
  return rescueQrDecodeRgba(imageData.data, imageData.width, imageData.height, opts);
}
