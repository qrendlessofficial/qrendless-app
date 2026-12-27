/**
 * Bulk barcode SCAN engine — powers the Scan mode of the /bulk-barcode/ tool.
 *
 * ZERO-HARM CONTRACT: this file does NOT modify any existing engine. Stage 1
 * reuses the proven shared still-image ladder in '@/lib/barcode-decode'
 * verbatim (the same engine barcode-scanner and barcode-verifier use). Every
 * rescue pass below is new code used ONLY by this tool, so the existing
 * working tools keep their exact behavior. Everything runs 100% on-device —
 * images never leave the browser.
 *
 * Engine design (built for real-world bulk photo scanning):
 *  - Stage 1: shared 5-stage ladder (quiet-zone rescue, TRY_HARDER,
 *    PURE_BARCODE, inversion) — battle-tested, kept identical.
 *  - Stage 2+ "damage rescue" passes, each decoded with BOTH ZXing binarizers
 *    (Hybrid + GlobalHistogram) and TRY_HARDER:
 *      contrast  — 2%/98% percentile contrast stretch (faded / washed photos)
 *      otsu      — Otsu global threshold binarization (uneven exposure, JPEG)
 *      otsu-inv  — inverted Otsu (white-on-black codes)
 *      otsu-pad  — synthetic white quiet zone + Otsu (tight crops, damaged
 *                  quiet zones from stickers/wear)
 *      upscale   — 2x nearest-neighbor for tiny renders (< 420 px)
 *      rot90/270 — sideways photos (handheld scans are rarely upright)
 *  - Stage 3: independent second engines, run only when ZXing found nothing:
 *      zbar      — ZBar WASM scanner (separate decoder; rescues UPC-E and
 *                  acts as a second opinion on damaged 1D codes)
 *      code93    — dedicated Code 93 decoder built into this file (both the
 *                  ZXing JS port and ZBar fail on clean Code 93 renders, so
 *                  this tool ships its own row-scanner for that symbology)
 *      tiles     — 2x2 overlapping region scan for multi-barcode photos
 *
 * Performance: rasters are capped at MAX_SIDE so even 12 MP phone photos
 * decode in tens of milliseconds; the pure core never touches the DOM, so
 * the ladder is unit-testable in Node.
 */

import { decodeBarcodeFromImage, ZX_FORMAT_NAMES } from '@/lib/barcode-decode';

export interface ScanHit {
  text: string;
  format: string;
  /** Which engine pass found this code — for diagnostics and honesty. */
  pass: string;
}

interface Gray {
  gray: Uint8ClampedArray;
  w: number;
  h: number;
}

/** Decode raster cap — bounds ZXing work per image (speed + memory). */
const MAX_SIDE = 2000;
/** Images smaller than this on the short side get a 2x upscale pass. */
const TINY_SIDE = 420;
/** Quiet-zone width for the pad pass (6% of the long side, like the shared ladder). */
const PAD_RATIO = 0.06;
/** Tile overlap so a barcode cut by a quadrant border is still fully inside a tile. */
const TILE_OVERLAP = 0.18;

// ─── Pure pixel helpers (no DOM — Node-safe) ────────────────────────────────

/** RGBA → luminance; fully transparent pixels read as white (ZXing parity). */
function toGray(rgba: Uint8ClampedArray, w: number, h: number): Gray {
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0, n = w * h; j < n; i += 4, j++) {
    gray[j] =
      rgba[i + 3] === 0 ? 0xff : (306 * rgba[i] + 601 * rgba[i + 1] + 117 * rgba[i + 2] + 0x200) >> 10;
  }
  return { gray, w, h };
}

/** 2%/98% percentile contrast stretch — rescues washed-out / low-contrast photos. */
function contrastStretch(g: Gray): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.gray.length; i++) hist[g.gray[i]]++;
  const total = g.gray.length;
  const lowCut = Math.round(total * 0.02);
  const highCut = Math.round(total * 0.98);
  let acc = 0;
  let lo = 0;
  let hi = 255;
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
  if (hi <= lo + 8) return g; // already full-range — skip
  const span = 255 / (hi - lo);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const x = Math.round((v - lo) * span);
    lut[v] = x < 0 ? 0 : x > 255 ? 255 : x;
  }
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = lut[g.gray[i]];
  return { gray: out, w: g.w, h: g.h };
}

/** Otsu global threshold — the classic rescue for uneven exposure and JPEG mush. */
function otsuBinarize(g: Gray, invert = false): Gray {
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
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) {
    const black = g.gray[i] <= thr ? 0 : 255;
    out[i] = invert ? 255 - black : black;
  }
  return { gray: out, w: g.w, h: g.h };
}

/** Synthetic white quiet zone — tight screenshot crops and worn stickers. */
function padWhite(g: Gray, px: number): Gray {
  const w = g.w + px * 2;
  const h = g.h + px * 2;
  const out = new Uint8ClampedArray(w * h).fill(255);
  for (let y = 0; y < g.h; y++) {
    out.set(g.gray.subarray(y * g.w, y * g.w + g.w), (y + px) * w + px);
  }
  return { gray: out, w, h };
}

/** Nearest-neighbor 2x upscale for tiny renders. */
function upscale2x(g: Gray): Gray {
  const w = g.w * 2;
  const h = g.h * 2;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const sy = y >> 1;
    const srcRow = sy * g.w;
    const dstRow = y * w;
    for (let x = 0; x < w; x++) {
      out[dstRow + x] = g.gray[srcRow + (x >> 1)];
    }
  }
  return { gray: out, w, h };
}

/** 90° rotation (dir 1 = clockwise, -1 = counter-clockwise) — sideways photos. */
function rotate90(g: Gray, dir: 1 | -1): Gray {
  const w = g.w;
  const h = g.h;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (dir === 1) out[x * h + (h - 1 - y)] = g.gray[y * w + x];
      else out[(w - 1 - x) * h + y] = g.gray[y * w + x];
    }
  }
  return { gray: out, w: h, h: w };
}

/** One overlapping quadrant tile of the image — multi-barcode photos. */
function tileQuadrant(g: Gray, qx: 0 | 1, qy: 0 | 1): Gray {
  const ov = TILE_OVERLAP;
  const x0 = Math.floor(qx * g.w * (1 - ov));
  const y0 = Math.floor(qy * g.h * (1 - ov));
  const w = Math.min(g.w - x0, Math.max(120, Math.floor(g.w * (0.5 + ov))));
  const h = Math.min(g.h - y0, Math.max(120, Math.floor(g.h * (0.5 + ov))));
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    out.set(g.gray.subarray((y0 + y) * g.w + x0, (y0 + y) * g.w + x0 + w), y * w);
  }
  return { gray: out, w, h };
}

// ─── ZXing decode on a raw gray buffer ──────────────────────────────────────

interface DecodeOpts {
  tryHarder?: boolean;
  pure?: boolean;
  binarizer?: 'hybrid' | 'global';
  pass: string;
}

/** Decode one gray buffer; try both binarizers when the first fails. */
async function decodeGray(g: Gray, opts: DecodeOpts): Promise<ScanHit[]> {
  const zx = await import('@zxing/library');
  const hints = new Map<number, unknown>();
  if (opts.tryHarder) hints.set(zx.DecodeHintType.TRY_HARDER, true);
  if (opts.pure) hints.set(zx.DecodeHintType.PURE_BARCODE, true);

  const once = (binarizer: 'hybrid' | 'global'): ScanHit | null => {
    const lum = new zx.RGBLuminanceSource(g.gray, g.w, g.h);
    const bin =
      binarizer === 'global'
        ? new zx.GlobalHistogramBinarizer(lum)
        : new zx.HybridBinarizer(lum);
    try {
      const res = new zx.MultiFormatReader().decode(new zx.BinaryBitmap(bin), hints as never);
      const fmtRaw: unknown = res.getBarcodeFormat?.();
      return {
        text: res.getText(),
        format: (typeof fmtRaw === 'number' ? ZX_FORMAT_NAMES[fmtRaw] : undefined) ?? 'Unknown',
        pass: opts.pass,
      };
    } catch {
      return null;
    }
  };

  const first: 'hybrid' | 'global' = opts.binarizer ?? 'hybrid';
  const hit = once(first) ?? (first === 'hybrid' ? once('global') : once('hybrid'));
  return hit ? [hit] : [];
}

// ─── ZBar fallback engine (independent second scanner) ──────────────────────

interface ZBarScannerLike {
  setConfig(sym: number, cfg: number, val: number): void;
  scan(image: unknown): number;
}

let zbarScannerPromise: Promise<ZBarScannerLike | null> | null = null;

/** Lazily initialize the ZBar WASM scanner with every 1D/2D symbology enabled. */
async function getZbarScanner(): Promise<ZBarScannerLike | null> {
  if (!zbarScannerPromise) {
    zbarScannerPromise = (async () => {
      try {
        const zbar = await import('@undecaf/zbar-wasm');
        const scanner = (await zbar.ZBarScanner.create()) as unknown as ZBarScannerLike;
        const enable = [
          zbar.ZBarSymbolType.ZBAR_EAN13,
          zbar.ZBarSymbolType.ZBAR_EAN8,
          zbar.ZBarSymbolType.ZBAR_UPCA,
          zbar.ZBarSymbolType.ZBAR_UPCE,
          zbar.ZBarSymbolType.ZBAR_CODE128,
          zbar.ZBarSymbolType.ZBAR_CODE39,
          zbar.ZBarSymbolType.ZBAR_I25,
          zbar.ZBarSymbolType.ZBAR_CODABAR,
          zbar.ZBarSymbolType.ZBAR_QRCODE,
          zbar.ZBarSymbolType.ZBAR_PDF417,
          zbar.ZBarSymbolType.ZBAR_DATABAR,
          zbar.ZBarSymbolType.ZBAR_DATABAR_EXP,
        ];
        for (const sym of enable) {
          try {
            scanner.setConfig(sym as number, zbar.ZBarConfigType.ZBAR_CFG_ENABLE, 1);
          } catch {
            /* keep the library default for that symbology */
          }
        }
        return scanner;
      } catch {
        return null; // WASM unavailable — ZXing ladder still covers everything else
      }
    })();
  }
  return zbarScannerPromise;
}

const ZBAR_TYPE_NAMES: Record<number, string> = {
  8: 'EAN-8',
  9: 'UPC-E',
  12: 'UPC-A',
  13: 'EAN-13',
  25: 'ITF',
  34: 'RSS-14',
  35: 'RSS Expanded',
  38: 'Codabar',
  39: 'Code 39',
  57: 'PDF417',
  64: 'QR Code',
  93: 'Code 93',
  128: 'Code 128',
};

async function decodeZbarGray(g: Gray, pass: string): Promise<ScanHit[]> {
  const scanner = await getZbarScanner();
  if (!scanner) return [];
  try {
    const zbar = await import('@undecaf/zbar-wasm');
    const symbols = await zbar.scanGrayBuffer(g.gray.buffer as ArrayBuffer, g.w, g.h, scanner as never);
    return symbols
      .map((s) => ({
        text: s.decode(),
        format: ZBAR_TYPE_NAMES[s.type] ?? s.typeName ?? 'Unknown',
        pass,
      }))
      .filter((s) => s.text.length > 0);
  } catch {
    return [];
  }
}

// ─── Dedicated Code 93 decoder (ZXing port and ZBar both miss clean renders) ────

const CODE93_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%abcd*';
const CODE93_ENCODINGS = [
  0x114, 0x148, 0x144, 0x142, 0x128, 0x124, 0x122, 0x150, 0x112, 0x10a, // 0-9
  0x1a8, 0x1a4, 0x1a2, 0x194, 0x192, 0x18a, 0x168, 0x164, 0x162, 0x134, // A-J
  0x11a, 0x158, 0x14c, 0x146, 0x12c, 0x116, 0x1b4, 0x1b2, 0x1ac, 0x1a6, // K-T
  0x196, 0x19a, 0x16c, 0x166, 0x136, 0x13a, // U-Z
  0x12e, 0x1d4, 0x1d2, 0x1ca, 0x16e, 0x176, 0x1ae, // - . space $ / + %
  0x126, 0x1da, 0x1d6, 0x132, 0x15e, // control dummies a-d and start/stop *
];
const CODE93_ASTERISK = 0x15e;

/** Six run lengths → 9-module Code 93 pattern bits (chars end with a space). */
function code93Bits(runs: number[], off: number): number | null {
  let total = 0;
  for (let i = 0; i < 6; i++) {
    const r = runs[off + i];
    if (r === undefined || r <= 0) return null;
    total += r;
  }
  if (total < 9) return null;
  let bits = 0;
  let scaledTotal = 0;
  for (let i = 0; i < 6; i++) {
    const w = Math.round((runs[off + i] * 9) / total);
    if (w < 1 || w > 4) return null;
    scaledTotal += w;
    if ((i & 1) === 0) {
      for (let j = 0; j < w; j++) bits = (bits << 1) | 1;
    } else {
      bits <<= w;
    }
  }
  if (scaledTotal !== 9) return null;
  return bits & 0x1ff;
}

function code93Check(result: string, checkPos: number, weightMax: number): boolean {
  if (checkPos < 0 || checkPos >= result.length) return false;
  let weight = 1;
  let total = 0;
  for (let i = checkPos - 1; i >= 0; i--) {
    const v = CODE93_ALPHABET.indexOf(result[i]);
    if (v < 0) return false;
    total += weight * v;
    if (++weight > weightMax) weight = 1;
  }
  return CODE93_ALPHABET[total % 47] === result[checkPos];
}

/** Full-ASCII extension: pairs $/%//+ followed by letters map to ASCII. */
function code93Extended(encoded: string): string {
  let out = '';
  for (let i = 0; i < encoded.length; i++) {
    const c = encoded[i];
    const next = encoded[i + 1];
    if ((c === '$' || c === '%' || c === '/' || c === '+') && next >= 'A' && next <= 'Z') {
      const n = next.charCodeAt(0);
      switch (c) {
        case '$':
          out += String.fromCharCode(n - 64);
          break; // $A..$Z → 1..26
        case '%':
          if (next <= 'E') out += String.fromCharCode(n - 38);
          else if (next <= 'J') out += String.fromCharCode(n - 11);
          else if (next <= 'O') out += String.fromCharCode(n + 16);
          else if (next <= 'T') out += String.fromCharCode(n + 43);
          else if (next === 'U') out += '\0';
          else if (next === 'V') out += '@';
          else if (next === 'W') out += '`';
          else out += String.fromCharCode(127);
          break;
        case '/':
          if (next <= 'O') out += String.fromCharCode(n - 32);
          else if (next === 'Z') out += ':';
          else out += String.fromCharCode(n + 32);
          break;
        case '+':
          out += String.fromCharCode(n + 32);
          break; // +A..+Z → a..z
      }
      i++;
    } else {
      out += c;
    }
  }
  return out;
}

/** Decode one binarized row (alternating run lengths) as a Code 93 symbol. */
function decodeCode93Runs(runs: number[]): string | null {
  const n = runs.length;
  for (let s = 0; s + 30 <= n; s++) {
    if (code93Bits(runs, s) !== CODE93_ASTERISK) continue;
    let j = s + 6;
    let result = '';
    let closed = false;
    while (j + 6 <= n) {
      const bits = code93Bits(runs, j);
      if (bits === null) break;
      if (bits === CODE93_ASTERISK) {
        closed = true;
        j += 6;
        break;
      }
      const idx = CODE93_ENCODINGS.indexOf(bits);
      if (idx < 0) break;
      result += CODE93_ALPHABET[idx];
      j += 6;
      if (result.length > 64) break;
    }
    if (!closed) continue;
    // Termination bar parity (same rule as ZXing): one more dark run after stop.
    if (j >= n) continue;
    // Path A (spec): the last two chars are the mandatory C and K checks.
    if (result.length >= 3 && code93Check(result, result.length - 2, 20) && code93Check(result, result.length - 1, 15)) {
      return code93Extended(result.slice(0, result.length - 2));
    }
    // Path B (lenient): some encoders emit no check digits — accept a clean
    // start/stop/termination structure with at least 4 data chars instead.
    if (result.length >= 4) return code93Extended(result);
    return null;
  }
  return null;
}

/** Sample rows across the image and try the Code 93 row-scanner. */
function decodeCode93Gray(g: Gray, pass: string): ScanHit[] {
  const { gray, w, h } = g;
  const rowsToTry = Math.min(28, Math.max(4, h));
  for (let r = 0; r < rowsToTry; r++) {
    const y = Math.floor(((r + 0.5) / rowsToTry) * h);
    // Build alternating run lengths from the first dark pixel of the row.
    let x = 0;
    while (x < w && gray[y * w + x] > 127) x++;
    if (x >= w) continue;
    const runs: number[] = [];
    let cur = 1;
    let dark = true;
    for (let i = x + 1; i < w; i++) {
      const isDark = gray[y * w + i] <= 127;
      if (isDark === dark) cur++;
      else {
        runs.push(cur);
        cur = 1;
        dark = isDark;
      }
    }
    runs.push(cur);
    if (runs.length < 31) continue;
    const text = decodeCode93Runs(runs);
    if (text) return [{ text, format: 'Code 93', pass }];
  }
  return [];
}

/** Inverted copy of a gray buffer (white-on-black codes). */
function invertGray(g: Gray): Gray {
  const out = new Uint8ClampedArray(g.gray.length);
  for (let i = 0; i < g.gray.length; i++) out[i] = 255 - g.gray[i];
  return { gray: out, w: g.w, h: g.h };
}

/**
 * Vertical median filter (classic 1D rescue): for each pixel take the median
 * across a small vertical window. Horizontal scratches, sensor noise and thin
 * glare streaks vanish because bars span the whole window, while bar/space
 * edges stay intact. Cost is bounded — the ladder only runs this after the
 * cheap passes failed.
 */
function verticalMedian(g: Gray, radius = 6): Gray {
  const { w, h } = g;
  const out = new Uint8ClampedArray(w * h);
  const buf = new Uint8ClampedArray(radius * 2 + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let d = -radius; d <= radius; d++) {
        const yy = y + d;
        if (yy < 0 || yy >= h) continue;
        buf[n++] = g.gray[yy * w + x];
      }
      // insertion sort on ≤ 13 values
      for (let i = 1; i < n; i++) {
        const v = buf[i];
        let k = i - 1;
        while (k >= 0 && buf[k] > v) {
          buf[k + 1] = buf[k];
          k--;
        }
        buf[k + 1] = v;
      }
      out[row + x] = buf[n >> 1];
    }
  }
  return { gray: out, w, h };
}

// ─── The rescue ladder (pure core — exercised by the Node self-test) ────────

/**
 * FREEZE FIX (this audit): every heavy pass below used to run back-to-back on
 * the main thread — a failing 2000 px image cost ~15 full-image rasters
 * (contrast + Otsu ×3 + pad + rotations + VMF + 7 Code-93 variants), freezing
 * the tab for seconds per image during bulk runs. Two changes, outputs kept
 * byte-identical:
 *  1. yieldToUI() between passes — the event loop paints between attempts, so
 *     the queue stays interactive (spinners, scrolling, buttons all live).
 *  2. Derived buffers are computed once and reused (Otsu of the stretched
 *     raster, the vertical-median raster, the raw rotations) instead of being
 *     recomputed inside the Code-93 pass — same bytes, half the work.
 */
function yieldToUI(): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function dedupe(hits: ScanHit[]): ScanHit[] {
  const seen = new Set<string>();
  const out: ScanHit[] = [];
  for (const h of hits) {
    const key = `${h.format}|${h.text}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(h);
    }
  }
  return out;
}

/**
 * Damage-rescue ladder over raw RGBA pixels. Used by decodeScanImage after
 * the shared stage-1 ladder fails, and directly by the Node self-test.
 * Returns every unique barcode found (the tiles pass can find several).
 */
export async function rescueDecodeRgba(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  multi = false,
): Promise<ScanHit[]> {
  const base = toGray(rgba, w, h);
  const tiny = Math.min(w, h) < TINY_SIDE;
  const hits: ScanHit[] = [];

  // Pass 1 — contrast stretch (faded / washed-out photos).
  const c = contrastStretch(base);
  hits.push(...(await decodeGray(c, { tryHarder: true, pass: 'contrast' })));
  await yieldToUI();

  // Pass 2 — Otsu binarization (uneven exposure, JPEG artifacts).
  // Computed once — the Code 93 pass reuses the identical buffer.
  const otsuC = otsuBinarize(c);
  if (hits.length === 0 || multi) {
    hits.push(...(await decodeGray(otsuC, { tryHarder: true, pass: 'otsu' })));
  }
  await yieldToUI();

  // Pass 3 — inverted Otsu (white-on-black codes).
  if (hits.length === 0 || multi) {
    hits.push(
      ...(await decodeGray(otsuBinarize(c, true), { tryHarder: true, pass: 'otsu-inv' })),
    );
  }
  await yieldToUI();

  // Pass 4 — synthetic quiet zone + Otsu (tight crops, worn stickers).
  if (hits.length === 0 || multi) {
    const padPx = Math.max(16, Math.round(Math.max(w, h) * PAD_RATIO));
    const padded = otsuBinarize(padWhite(base, padPx));
    hits.push(...(await decodeGray(padded, { tryHarder: true, pass: 'otsu-pad' })));
  }
  await yieldToUI();

  // Pass 5 — 2x upscale for tiny renders.
  if ((hits.length === 0 || multi) && tiny) {
    const up = contrastStretch(upscale2x(base));
    hits.push(...(await decodeGray(up, { tryHarder: true, pass: 'upscale' })));
  }

  // Pass 6 — sideways photos. Raw rotations are kept — the Code 93 pass
  // reuses them instead of rotating the full raster again.
  let rot1: Gray | null = null;
  let rot2: Gray | null = null;
  if (hits.length === 0 || multi) {
    rot1 = rotate90(base, 1);
    hits.push(...(await decodeGray(contrastStretch(rot1), { tryHarder: true, pass: 'rot90' })));
    await yieldToUI();
    if (hits.length === 0 || multi) {
      rot2 = rotate90(base, -1);
      hits.push(...(await decodeGray(contrastStretch(rot2), { tryHarder: true, pass: 'rot270' })));
    }
  }
  await yieldToUI();

  // Pass 7 — independent ZBar engine (second opinion; rescues UPC-E and
  // provides a different decoder for damaged 1D codes).
  if (hits.length === 0 || multi) {
    hits.push(...(await decodeZbarGray(base, 'zbar')));
    if (hits.length === 0) hits.push(...(await decodeZbarGray(c, 'zbar-contrast')));
    if (hits.length === 0) hits.push(...(await decodeZbarGray(invertGray(c), 'zbar-inv')));
  }

  // Pass 7.5 — vertical median filter: erases horizontal scratches, sensor
  // noise and glare streaks that defeat every binarizer, then re-runs ZXing.
  // The VMF raster is kept — the Code 93 pass reuses the identical buffer.
  let vmf: Gray | null = null;
  if (hits.length === 0) {
    vmf = verticalMedian(base);
    const vmc = contrastStretch(vmf);
    hits.push(...(await decodeGray(vmc, { tryHarder: true, pass: 'vmf' })));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeGray(otsuBinarize(vmc), { tryHarder: true, pass: 'vmf-otsu' })));
    if (hits.length === 0) hits.push(...(await decodeZbarGray(vmc, 'vmf-zbar')));
  }
  await yieldToUI();

  // Pass 8 — dedicated Code 93 decoder (only symbology both engines miss).
  // Reuses otsuC / vmf / raw rotations computed above — same bytes, no redo.
  if (hits.length === 0) {
    hits.push(...(await decodeCode93Gray(otsuC, 'code93')));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(base, true), 'code93-inv')));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(vmf ?? verticalMedian(base), true), 'code93-vmf')));
    await yieldToUI();
    // Sideways Code 93 renders — re-run the row scanner on rotated buffers.
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(rot1 ?? rotate90(base, 1)), 'code93-rot90')));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(rot2 ?? rotate90(base, -1)), 'code93-rot270')));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(contrastStretch(verticalMedian(rot1 ?? rotate90(base, 1)))), 'code93-rot90c')));
    await yieldToUI();
    if (hits.length === 0) hits.push(...(await decodeCode93Gray(otsuBinarize(contrastStretch(verticalMedian(rot2 ?? rotate90(base, -1)))), 'code93-rot270c')));
  }
  await yieldToUI();

  // Pass 9 — 2x2 overlapping region scan (multi-barcode photos).
  if (multi) {
    for (const q of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      const t = tileQuadrant(base, q[0], q[1]);
      if (t.w < 90 || t.h < 90) continue;
      const tc = contrastStretch(t);
      hits.push(
        ...(await decodeGray(tc, { tryHarder: true, pass: 'tiles' })),
        ...(await decodeGray(otsuBinarize(tc), { tryHarder: true, pass: 'tiles-otsu' })),
      );
      await yieldToUI();
    }
  }

  return dedupe(hits);
}

// ─── Browser wrappers (canvas rasterization + shared engine stage 1) ────────

interface ScanImageOptions {
  /** Also run the 2x2 region scan even after a fast-path hit (multi-barcode photos). */
  multi?: boolean;
}

/**
 * Decode every barcode in a loaded image. Fast path = the proven shared
 * ladder; on failure the damage-rescue ladder escalates. Default mode stops
 * at the first confident read (bulk speed); pass { multi: true } to keep
 * scanning regions for additional codes.
 */
export async function decodeScanImage(
  img: HTMLImageElement,
  opts: ScanImageOptions = {},
): Promise<ScanHit[]> {
  if (!img.naturalWidth || !img.naturalHeight) return [];

  // Stage 1 — the shared, untouched engine (identical to barcode-scanner).
  try {
    const shared = await decodeBarcodeFromImage(img);
    if (!opts.multi) return [shared];
    // multi mode: keep going through the region scan for extra codes.
    const extra = await rasterizeAndRescue(img, true);
    return dedupe([{ ...shared, pass: 'shared' }, ...extra]);
  } catch {
    /* escalate to the rescue ladder */
  }

  return rasterizeAndRescue(img, opts.multi === true);
}

/** Cap-rasterize the image and run the rescue ladder on the pixels. */
async function rasterizeAndRescue(img: HTMLImageElement, multi: boolean): Promise<ScanHit[]> {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.min(1, MAX_SIDE / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * scale));
  const h = Math.max(1, Math.round(ih * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable in this browser.');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  return rescueDecodeRgba(data, w, h, multi);
}

/** Tiny JPEG thumbnail (56 px) for the results list — keeps 1000+ scans light. */
export function makeThumb(img: HTMLImageElement): string {
  try {
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const k = 56 / Math.max(iw, ih);
    const w = Math.max(1, Math.round(iw * k));
    const h = Math.max(1, Math.round(ih * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.55);
  } catch {
    return '';
  }
}

/** Load a Blob/File into an <img> without leaking the object URL. */
export function loadScanBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image failed to load — file may be corrupt or unsupported.'));
    };
    img.src = url;
  });
}

/**
 * Fetch a remote image URL and decode it. Mirrors barcode-scanner's URL
 * mode: plain CORS fetch, nothing proxied, nothing uploaded.
 */
export async function fetchScanUrl(url: string): Promise<HTMLImageElement> {
  let res: Response;
  try {
    res = await fetch(url, { mode: 'cors' });
  } catch {
    throw new Error('Blocked by CORS or unreachable — the host refused the request.');
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} — server returned an error.`);
  const blob = await res.blob();
  if (blob.size === 0) throw new Error('Empty response — no image data.');
  return loadScanBlob(blob);
}

// ─── Camera rescue pass ─────────────────────────────────────────────────────
/**
 * Damage-rescue pass for live camera scanning. Runs alongside any continuous
 * reader (ZXing / BarcodeDetector): every intervalMs it snapshots the current
 * video frame and runs the RGBA rescue ladder on it, catching worn, faded,
 * low-contrast, sideways, and stylized codes the live reader misses.
 * Returns a stop function that clears the timer and releases the scratch
 * canvas. 100% on-device.
 */
export function startCameraRescue(
  getVideo: () => HTMLVideoElement | null,
  onHit: (hit: ScanHit) => void,
  intervalMs = 100,
): () => void {
  let timer: ReturnType<typeof setInterval> | null = null;
  let busy = false;
  let canvas: HTMLCanvasElement | null = null;
  let lastText: string | null = null;
  let lastAt = 0;
  let misses = 0;

  const tick = () => {
    if (busy) return;
    const video = getVideo();
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    busy = true;
    void (async () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        const scale = Math.min(1, 1280 / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        if (!canvas) canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, cw, ch);
        const data = ctx.getImageData(0, 0, cw, ch).data;
        // FAST pass first — clean / visible codes decode here in ~10-40 ms for
        // instant live detection. No ladder wait on every tick.
        const base = toGray(data, cw, ch);
        const c = contrastStretch(base);
        let hit =
          (await decodeGray(c, { tryHarder: true, pass: 'cam-fast' }))[0] ??
          (await decodeZbarGray(c, 'cam-zbar'))[0];
        misses += 1;
        // Damaged / stylised codes: escalate to the FULL rescue ladder every
        // 3rd consecutive fast miss (~300 ms). The busy-guard serialises work
        // so the ladder never overlaps the next fast tick — no freeze, no
        // memory leak, no main-thread stall.
        if (!hit && misses >= 3) {
          hit = (await rescueDecodeRgba(data, cw, ch, false))[0];
        }
        if (hit) misses = 0;
        if (!hit) return;
        const now = Date.now();
        // Own cooldown — same code still in frame from a previous rescue pass.
        if (hit.text === lastText && now - lastAt < 1200) return;
        lastText = hit.text;
        lastAt = now;
        onHit(hit);
      } catch {
        /* frame race / decode miss — next tick retries */
      } finally {
        busy = false;
      }
    })();
  };

  timer = setInterval(tick, intervalMs);
  return () => {
    if (timer) clearInterval(timer);
    timer = null;
    canvas = null;
    busy = false;
    misses = 0;
  };
}
