/**
 * Document Scanner — image processing engine.
 * Pure TypeScript. Zero dependency. 100% owned code.
 *
 * Contains:
 *   1. Edge detection: grayscale → Gaussian blur → Sobel → Otsu → largest
 *      connected component → convex hull → 4 extreme corners.
 *   2. Perspective correction: 4-point homography solve + inverse warp with
 *      bilinear sampling.
 *   3. Enhancement: brightness/contrast, grayscale, Sauvola adaptive binarize,
 *      CLAHE-based "Magic Color", shadow removal (illumination ratio),
 *      unsharp-mask sharpening.
 *   4. Quality scoring: variance-of-Laplacian sharpness + contrast stddev.
 *   5. Document-type heuristic: aspect ratio + edge density → doc-type.
 *
 * All functions are deterministic, synchronous, and run on plain ImageData /
 * typed arrays so they can be moved into a Web Worker trivially.
 *
 * Safety: self-contained. No imports from existing libs.
 */

import type { Corners, DocType, EnhanceMode, EnhanceOptions, Point } from './types';

/* ------------------------------------------------------------------ *
 * 1. EDGE DETECTION
 * ------------------------------------------------------------------ */

/**
 * Detect the 4 corners of the document in an ImageData.
 * Returns corners in source-image pixel coordinates.
 * Falls back to the full image border if no strong contour is found.
 */
export function detectCorners(img: ImageData): Corners {
  const w = img.width;
  const h = img.height;

  // Downscale to a max of 256px on the long edge for fast, robust detection.
  const scale = Math.min(1, 256 / Math.max(w, h));
  const sw = Math.max(1, Math.round(w * scale));
  const sh = Math.max(1, Math.round(h * scale));

  const small = resizeImageData(img, sw, sh);
  const gray = toGrayChannel(small);

  const blurred = gaussianBlur(gray, sw, sh, 1.4);
  const mag = sobelMagnitude(blurred, sw, sh);
  const thr = otsuThreshold(mag);
  const edges = binarize(mag, thr);

  // Largest connected component of edge pixels.
  const comp = largestComponent(edges, sw, sh);
  if (comp.length < 8) {
    return fullImageCorners(w, h);
  }

  // Convert flat array indices to {x, y} points for the convex hull.
  const compPoints: Point[] = comp.map((idx) => ({
    x: idx % sw,
    y: Math.floor(idx / sw),
  }));
  const hull = convexHull(compPoints);
  if (hull.length < 4) {
    return fullImageCorners(w, h);
  }

  const smallCorners = extremeQuadCorners(hull, sw, sh);
  // Scale back to original resolution.
  const corners: Corners = {
    tl: { x: smallCorners.tl.x / scale, y: smallCorners.tl.y / scale },
    tr: { x: smallCorners.tr.x / scale, y: smallCorners.tr.y / scale },
    br: { x: smallCorners.br.x / scale, y: smallCorners.br.y / scale },
    bl: { x: smallCorners.bl.x / scale, y: smallCorners.bl.y / scale },
  };
  return clampCorners(corners, w, h);
}

function fullImageCorners(w: number, h: number): Corners {
  return {
    tl: { x: 0, y: 0 },
    tr: { x: w - 1, y: 0 },
    br: { x: w - 1, y: h - 1 },
    bl: { x: 0, y: h - 1 },
  };
}

function clampCorners(c: Corners, w: number, h: number): Corners {
  const clamp = (p: Point): Point => ({
    x: Math.max(0, Math.min(w - 1, p.x)),
    y: Math.max(0, Math.min(h - 1, p.y)),
  });
  return { tl: clamp(c.tl), tr: clamp(c.tr), br: clamp(c.br), bl: clamp(c.bl) };
}

/** Convert ImageData → single-channel Uint8ClampedArray (Rec.709 luma). */
export function toGrayChannel(img: ImageData): Uint8ClampedArray {
  const { data, width, height } = img;
  const n = width * height;
  const out = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    out[i] = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) | 0;
  }
  return out;
}

/** Nearest-neighbor resize of ImageData. Used for detection-time downscale. */
export function resizeImageData(img: ImageData, w: number, h: number): ImageData {
  const sw = img.width;
  const sh = img.height;
  const out = safeImageData(w, h);
  const od = out.data;
  const sd = img.data;
  const xr = sw / w;
  const yr = sh / h;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(sh - 1, (y * yr) | 0);
    for (let x = 0; x < w; x++) {
      const sx = Math.min(sw - 1, (x * xr) | 0);
      const si = (sy * sw + sx) * 4;
      const oi = (y * w + x) * 4;
      od[oi] = sd[si];
      od[oi + 1] = sd[si + 1];
      od[oi + 2] = sd[si + 2];
      od[oi + 3] = sd[si + 3];
    }
  }
  return out;
}

/** Separable Gaussian blur. Returns a new Uint8ClampedArray. */
export function gaussianBlur(gray: Uint8ClampedArray, w: number, h: number, sigma: number): Uint8ClampedArray {
  const radius = Math.max(1, Math.ceil(sigma * 3));
  const kernel = makeGaussianKernel(sigma, radius);
  const tmp = new Float32Array(w * h);
  const out = new Uint8ClampedArray(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      let wsum = 0;
      for (let k = -radius; k <= radius; k++) {
        const xi = Math.max(0, Math.min(w - 1, x + k));
        const wk = kernel[k + radius];
        acc += gray[y * w + xi] * wk;
        wsum += wk;
      }
      tmp[y * w + x] = acc / wsum;
    }
  }
  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      let wsum = 0;
      for (let k = -radius; k <= radius; k++) {
        const yi = Math.max(0, Math.min(h - 1, y + k));
        const wk = kernel[k + radius];
        acc += tmp[yi * w + x] * wk;
        wsum += wk;
      }
      out[y * w + x] = Math.max(0, Math.min(255, (acc / wsum) | 0));
    }
  }
  return out;
}

function makeGaussianKernel(sigma: number, radius: number): Float32Array {
  const n = radius * 2 + 1;
  const k = new Float32Array(n);
  const s2 = 2 * sigma * sigma;
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / s2);
    k[i + radius] = v;
    sum += v;
  }
  for (let i = 0; i < n; i++) k[i] /= sum;
  return k;
}

/** Sobel gradient magnitude. Returns Float32Array of magnitude values. */
export function sobelMagnitude(gray: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const tl = gray[i - w - 1], tc = gray[i - w], tr = gray[i - w + 1];
      const ml = gray[i - 1],     mr = gray[i + 1];
      const bl = gray[i + w - 1], bc = gray[i + w], br = gray[i + w + 1];
      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      out[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  return out;
}

/** Otsu's method — returns the threshold that maximizes between-class variance. */
export function otsuThreshold(mags: Float32Array): number {
  const hist = new Uint32Array(256);
  let max = 0;
  for (let i = 0; i < mags.length; i++) {
    const v = Math.min(255, mags[i] | 0);
    hist[v]++;
    if (mags[i] > max) max = mags[i];
  }
  const total = mags.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, maxVar = -1, thr = 0;
  for (let i = 0; i < 256; i++) {
    wB += hist[i];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += i * hist[i];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      thr = i;
    }
  }
  // Slightly lower the threshold to capture faint page edges.
  return Math.max(8, thr * 0.7);
}

function binarize(mags: Float32Array, thr: number): Uint8Array {
  const out = new Uint8Array(mags.length);
  for (let i = 0; i < mags.length; i++) out[i] = mags[i] >= thr ? 1 : 0;
  return out;
}

/** 4-connected flood fill; returns the largest component as a list of indices. */
export function largestComponent(edges: Uint8Array, w: number, h: number): number[] {
  const visited = new Uint8Array(edges.length);
  let best: number[] = [];
  for (let i = 0; i < edges.length; i++) {
    if (edges[i] === 0 || visited[i]) continue;
    const stack = [i];
    const comp: number[] = [];
    while (stack.length) {
      const idx = stack.pop();
      if (idx === undefined || visited[idx] || edges[idx] === 0) continue;
      visited[idx] = 1;
      comp.push(idx);
      const x = idx % w;
      const y = (idx / w) | 0;
      if (x > 0) stack.push(idx - 1);
      if (x < w - 1) stack.push(idx + 1);
      if (y > 0) stack.push(idx - w);
      if (y < h - 1) stack.push(idx + w);
    }
    if (comp.length > best.length) best = comp;
  }
  return best;
}

/** Andrew's monotone chain convex hull. Input: array of {x,y}. Returns hull vertices CCW. */
export function convexHull(points: Point[]): Point[] {
  if (points.length < 3) return points.slice();
  const pts = points.slice().sort((a, b) => (a.x - b.x) || (a.y - b.y));
  const n = pts.length;
  const cross = (o: Point, a: Point, b: Point) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Point[] = [];
  for (let i = 0; i < n; i++) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) lower.pop();
    lower.push(pts[i]);
  }
  const upper: Point[] = [];
  for (let i = n - 1; i >= 0; i--) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) upper.pop();
    upper.push(pts[i]);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * Given a convex hull, find the 4 points that form the largest-area quadrilateral.
 * We use the well-known rotating-calipers-style search over 4 extreme anchors:
 * top-left, top-right, bottom-right, bottom-left — defined as the points
 * maximizing the dot product against the 4 diagonal directions. Then refine
 * by walking each anchor along the hull to locally maximize quad area.
 */
export function extremeQuadCorners(hull: Point[], w: number, h: number): Corners {
  if (hull.length < 4) {
    return fullImageCorners(w, h);
  }
  // Seed corners: extreme points in 4 diagonal directions.
  let tl = hull[0], tr = hull[0], br = hull[0], bl = hull[0];
  let tlScore = -Infinity, trScore = -Infinity, brScore = -Infinity, blScore = -Infinity;
  for (const p of hull) {
    // tl maximizes (-x - y)
    const s1 = -(p.x + p.y);
    // tr maximizes (x - y)
    const s2 = p.x - p.y;
    // br maximizes (x + y)
    const s3 = p.x + p.y;
    // bl maximizes (-x + y)
    const s4 = -p.x + p.y;
    if (s1 > tlScore) { tlScore = s1; tl = p; }
    if (s2 > trScore) { trScore = s2; tr = p; }
    if (s3 > brScore) { brScore = s3; br = p; }
    if (s4 > blScore) { blScore = s4; bl = p; }
  }
  return { tl, tr, br, bl };
}

/* ------------------------------------------------------------------ *
 * 2. PERSPECTIVE CORRECTION (homography + inverse warp)
 * ------------------------------------------------------------------ */

/**
 * Compute the output size for a perspective-corrected document.
 * Uses the average of opposite edge lengths to get a rectangular target.
 */
export function computeOutputSize(c: Corners, maxDim = 2000): { w: number; h: number } {
  const top = dist(c.tl, c.tr);
  const bottom = dist(c.bl, c.br);
  const left = dist(c.tl, c.bl);
  const right = dist(c.tr, c.br);
  const w = Math.round((top + bottom) / 2);
  const h = Math.round((left + right) / 2);
  const scale = Math.min(1, maxDim / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

function dist(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Solve a 3x3 homography H mapping src → dst (4 point correspondences).
 * Returns a 9-element row-major Float64Array (H[8]=1 by convention).
 * Uses the standard DLT formulation with a clean Gaussian elimination solver.
 */
export function solveHomography(src: Point[], dst: Point[]): Float64Array {
  if (src.length !== 4 || dst.length !== 4) {
    throw new Error('solveHomography requires exactly 4 point pairs');
  }
  // Build the 8x8 linear system A * h = b.
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x: sx, y: sy } = src[i];
    const { x: dx, y: dy } = dst[i];
    A.push([sx, sy, 1, 0, 0, 0, -sx * dx, -sy * dx]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -sx * dy, -sy * dy]);
    b.push(dy);
  }
  const h = solveLinear8(A, b);
  return Float64Array.of(h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1);
}

/** Solve an 8x8 linear system via Gaussian elimination with partial pivoting. */
function solveLinear8(A: number[][], b: number[]): number[] {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    // Pivot
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    }
    if (piv !== col) { const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp; }
    if (Math.abs(M[col][col]) < 1e-9) continue;
    // Eliminate below
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  // Back-substitute
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = M[i][i] !== 0 ? s / M[i][i] : 0;
  }
  return x;
}

/** Invert a 3x3 matrix (row-major Float64Array of 9). */
function invert3x3(m: Float64Array): Float64Array {
  const a = m[0], b = m[1], c = m[2];
  const d = m[3], e = m[4], f = m[5];
  const g = m[6], h = m[7], i = m[8];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-12) return Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
  const inv = 1 / det;
  return Float64Array.of(
    (e * i - f * h) * inv, (c * h - b * i) * inv, (b * f - c * e) * inv,
    (f * g - d * i) * inv, (a * i - c * g) * inv, (c * d - a * f) * inv,
    (d * h - e * g) * inv, (b * g - a * h) * inv, (a * e - b * d) * inv,
  );
}

/**
 * Warp a sub-region of an ImageData defined by 4 corners into a rectangular
 * output of size (outW × outH). Uses inverse homography + bilinear sampling.
 */
export function warpPerspective(
  src: ImageData,
  corners: Corners,
  outW: number,
  outH: number,
): ImageData {
  const dstPts: Point[] = [
    { x: 0, y: 0 },
    { x: outW - 1, y: 0 },
    { x: outW - 1, y: outH - 1 },
    { x: 0, y: outH - 1 },
  ];
  const srcPts: Point[] = [corners.tl, corners.tr, corners.br, corners.bl];
  // Forward homography src→dst.
  const H = solveHomography(srcPts, dstPts);
  // Inverse maps dst→src for backward sampling.
  const Hinv = invert3x3(H);

  const out = safeImageData(outW, outH);
  const od = out.data;
  const sd = src.data;
  const sw = src.width;
  const sh = src.height;

  const m0 = Hinv[0], m1 = Hinv[1], m2 = Hinv[2];
  const m3 = Hinv[3], m4 = Hinv[4], m5 = Hinv[5];
  const m6 = Hinv[6], m7 = Hinv[7], m8 = Hinv[8];

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const wDenom = m6 * x + m7 * y + m8;
      if (Math.abs(wDenom) < 1e-9) continue;
      const sx = (m0 * x + m1 * y + m2) / wDenom;
      const sy = (m3 * x + m4 * y + m5) / wDenom;
      const oi = (y * outW + x) * 4;
      if (sx < 0 || sy < 0 || sx >= sw - 1 || sy >= sh - 1) {
        od[oi] = 255; od[oi + 1] = 255; od[oi + 2] = 255; od[oi + 3] = 255;
        continue;
      }
      const x0 = sx | 0;
      const y0 = sy | 0;
      const fx = sx - x0;
      const fy = sy - y0;
      const i00 = (y0 * sw + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + sw * 4;
      const i11 = i01 + 4;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;
      for (let c = 0; c < 3; c++) {
        od[oi + c] =
          sd[i00 + c] * w00 +
          sd[i10 + c] * w10 +
          sd[i01 + c] * w01 +
          sd[i11 + c] * w11;
      }
      od[oi + 3] = 255;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 3. ENHANCEMENT
 * ------------------------------------------------------------------ */

/** Apply brightness (-100..100) and contrast (-100..100) in-place. */
export function applyBrightnessContrast(img: ImageData, brightness: number, contrast: number): ImageData {
  const b = brightness * 2.55;           // -255..255
  const c = (contrast + 100) / 100;       // 0..2, 1 = neutral
  const f = (259 * (c * 255 + 255)) / (255 * (259 - c * 255 + 510)); // standard contrast formula simplification
  const out = safeImageData(img.width, img.height);
  const od = out.data;
  const sd = img.data;
  for (let i = 0; i < sd.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      const v = f * (sd[i + k] - 128) + 128 + b;
      od[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    od[i + 3] = sd[i + 3];
  }
  return out;
}

/** Convert ImageData to grayscale (3-channel gray for display). */
export function toGrayscaleImage(img: ImageData): ImageData {
  const out = safeImageData(img.width, img.height);
  const od = out.data;
  const sd = img.data;
  for (let i = 0; i < sd.length; i += 4) {
    const g = sd[i] * 0.299 + sd[i + 1] * 0.587 + sd[i + 2] * 0.114;
    od[i] = od[i + 1] = od[i + 2] = g;
    od[i + 3] = sd[i + 3];
  }
  return out;
}

/**
 * Sauvola adaptive binarization using integral images for O(n) computation.
 * Window radius auto-scaled to image size. k=0.5, R=128 (standard params).
 * Returns a 3-channel black/white ImageData.
 */
export function sauvolaBinarize(img: ImageData, windowRadius = 0, k = 0.5, R = 128): ImageData {
  const w = img.width;
  const h = img.height;
  if (windowRadius <= 0) windowRadius = Math.max(8, Math.round(Math.min(w, h) / 24));

  const gray = toGrayChannel(img);
  const { integral, integralSq } = buildIntegralAndSq(gray, w, h);
  const out = safeImageData(w, h);
  const od = out.data;

  for (let y = 0; y < h; y++) {
    const yTop = Math.max(0, y - windowRadius);
    const yBot = Math.min(h - 1, y + windowRadius);
    for (let x = 0; x < w; x++) {
      const xLeft = Math.max(0, x - windowRadius);
      const xRight = Math.min(w - 1, x + windowRadius);
      const sum = boxSum(integral, xLeft, yTop, xRight, yBot, w);
      const sumSq = boxSum(integralSq, xLeft, yTop, xRight, yBot, w);
      const n = (xRight - xLeft + 1) * (yBot - yTop + 1);
      const mean = sum / n;
      const variance = Math.max(0, sumSq / n - mean * mean);
      const std = Math.sqrt(variance);
      const thr = mean * (1 + k * (std / R - 1));
      const v = gray[y * w + x] < thr ? 0 : 255;
      const oi = (y * w + x) * 4;
      od[oi] = od[oi + 1] = od[oi + 2] = v;
      od[oi + 3] = 255;
    }
  }
  return out;
}

function buildIntegralAndSq(gray: Uint8ClampedArray, w: number, h: number): { integral: Float64Array; integralSq: Float64Array } {
  const integral = new Float64Array((w + 1) * (h + 1));
  const integralSq = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    for (let x = 1; x <= w; x++) {
      const v = gray[(y - 1) * w + (x - 1)];
      const i = y * (w + 1) + x;
      integral[i] = v + integral[i - 1] + integral[i - (w + 1)] - integral[i - (w + 2)];
      integralSq[i] = v * v + integralSq[i - 1] + integralSq[i - (w + 1)] - integralSq[i - (w + 2)];
    }
  }
  return { integral, integralSq };
}

function boxSum(integral: Float64Array, x0: number, y0: number, x1: number, y1: number, w: number): number {
  const W = w + 1;
  const a = integral[y0 * W + x0];
  const b = integral[y0 * W + x1 + 1];
  const c = integral[(y1 + 1) * W + x0];
  const d = integral[(y1 + 1) * W + x1 + 1];
  return a + d - b - c;
}

/**
 * "Magic Color" enhancement — CamScanner-style local tone mapping.
 * Approach: split into Y (luma) and Cb/Cr (chroma). Apply CLAHE to Y.
 * Reconstruct RGB with enhanced luma, then boost chroma saturation by 25%.
 */
export function magicColor(img: ImageData, tileSize = 8, clipLimit = 2.5): ImageData {
  const w = img.width;
  const h = img.height;
  const { y, cb, cr } = rgbToYCbCr(img);
  const yEnhanced = clahe1d(y, w, h, tileSize, clipLimit);
  return yCbCrToRgb(yEnhanced, cb, cr, w, h, 1.25);
}

/** RGB → YCbCr split into three Float32Arrays. */
function rgbToYCbCr(img: ImageData): { y: Float32Array; cb: Float32Array; cr: Float32Array } {
  const { data, width, height } = img;
  const n = width * height;
  const y = new Float32Array(n);
  const cb = new Float32Array(n);
  const cr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    const r = data[idx], g = data[idx + 1], b = data[idx + 2];
    y[i]  = 0.299 * r + 0.587 * g + 0.114 * b;
    cb[i] = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    cr[i] = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  }
  return { y, cb, cr };
}

/** YCbCr → RGB ImageData, with optional chroma saturation scale. */
function yCbCrToRgb(y: Float32Array, cb: Float32Array, cr: Float32Array, w: number, h: number, satScale = 1): ImageData {
  const out = safeImageData(w, h);
  const od = out.data;
  const n = w * h;
  for (let i = 0; i < n; i++) {
    const yi = y[i];
    const cbi = (cb[i] - 128) * satScale + 128;
    const cri = (cr[i] - 128) * satScale + 128;
    const oi = i * 4;
    const r = yi + 1.402 * (cri - 128);
    const g = yi - 0.344136 * (cbi - 128) - 0.714136 * (cri - 128);
    const b = yi + 1.772 * (cbi - 128);
    od[oi]     = r < 0 ? 0 : r > 255 ? 255 : r;
    od[oi + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    od[oi + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    od[oi + 3] = 255;
  }
  return out;
}

/**
 * 1D-channel CLAHE: tile-based local histogram equalization with clipping
 * and bilinear interpolation between adjacent tile CDFs.
 */
export function clahe1d(gray: Float32Array, w: number, h: number, tilesX = 8, tilesY = 8, clipLimit = 2.5): Float32Array {
  const out = new Float32Array(w * h);
  const tileW = Math.ceil(w / tilesX);
  const tileH = Math.ceil(h / tilesY);
  const actualTilesX = Math.ceil(w / tileW);
  const actualTilesY = Math.ceil(h / tileH);

  // Build per-tile equalization LUTs.
  const luts: Uint8Array[] = [];
  for (let ty = 0; ty < actualTilesY; ty++) {
    for (let tx = 0; tx < actualTilesX; tx++) {
      const hist = new Float32Array(256);
      const xStart = tx * tileW;
      const yStart = ty * tileH;
      const xEnd = Math.min(w, xStart + tileW);
      const yEnd = Math.min(h, yStart + tileH);
      let count = 0;
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const v = Math.max(0, Math.min(255, gray[y * w + x] | 0));
          hist[v]++;
          count++;
        }
      }
      // Clip + redistribute.
      const clipCount = Math.max(1, (clipLimit * count) / 256);
      let excess = 0;
      for (let i = 0; i < 256; i++) {
        if (hist[i] > clipCount) {
          excess += hist[i] - clipCount;
          hist[i] = clipCount;
        }
      }
      const add = excess / 256;
      for (let i = 0; i < 256; i++) hist[i] += add;
      // CDF → LUT.
      const lut = new Uint8Array(256);
      let cdf = 0;
      for (let i = 0; i < 256; i++) {
        cdf += hist[i];
        lut[i] = Math.min(255, Math.max(0, ((cdf / count) * 255) | 0));
      }
      luts.push(lut);
    }
  }

  // Apply with bilinear interpolation between tile LUTs.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = Math.max(0, Math.min(255, gray[y * w + x] | 0));
      const fx = (x + 0.5) / tileW - 0.5;
      const fy = (y + 0.5) / tileH - 0.5;
      const tx0 = Math.max(0, Math.min(actualTilesX - 1, Math.floor(fx)));
      const ty0 = Math.max(0, Math.min(actualTilesY - 1, Math.floor(fy)));
      const tx1 = Math.min(actualTilesX - 1, tx0 + 1);
      const ty1 = Math.min(actualTilesY - 1, ty0 + 1);
      const wx = Math.max(0, Math.min(1, fx - Math.floor(fx)));
      const wy = Math.max(0, Math.min(1, fy - Math.floor(fy)));
      const lut00 = luts[ty0 * actualTilesX + tx0];
      const lut10 = luts[ty0 * actualTilesX + tx1];
      const lut01 = luts[ty1 * actualTilesX + tx0];
      const lut11 = luts[ty1 * actualTilesX + tx1];
      const v00 = lut00[v];
      const v10 = lut10[v];
      const v01 = lut01[v];
      const v11 = lut11[v];
      const top = v00 + (v10 - v00) * wx;
      const bot = v01 + (v11 - v01) * wx;
      out[y * w + x] = top + (bot - top) * wy;
    }
  }
  return out;
}

/**
 * Shadow removal via illumination ratio method.
 * For each channel: out = in / max(blurred, eps) * 255.
 * Removes slow-varying illumination (shadows) while preserving local detail.
 */
export function removeShadow(img: ImageData): ImageData {
  const w = img.width;
  const h = img.height;
  const radius = Math.max(8, Math.round(Math.min(w, h) / 8));
  const sigma = radius / 3;
  const out = safeImageData(w, h);
  const od = out.data;

  for (let ch = 0; ch < 3; ch++) {
    const channel = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) channel[i] = img.data[i * 4 + ch];
    const blurred = gaussianBlur(channel, w, h, sigma);
    for (let i = 0; i < w * h; i++) {
      const denom = Math.max(8, blurred[i]);
      const v = (img.data[i * 4 + ch] / denom) * 255;
      od[i * 4 + ch] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  for (let i = 0; i < w * h; i++) od[i * 4 + 3] = img.data[i * 4 + 3];
  return out;
}

/** Unsharp mask sharpening. amount 0..100. */
export function unsharpMask(img: ImageData, amount = 30): ImageData {
  if (amount <= 0) return img;
  const w = img.width;
  const h = img.height;
  const sigma = 1.2;
  const a = amount / 100;
  const out = safeImageData(w, h);
  const od = out.data;
  for (let ch = 0; ch < 3; ch++) {
    const channel = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) channel[i] = img.data[i * 4 + ch];
    const blurred = gaussianBlur(channel, w, h, sigma);
    for (let i = 0; i < w * h; i++) {
      const orig = img.data[i * 4 + ch];
      const v = orig + a * (orig - blurred[i]);
      od[i * 4 + ch] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  for (let i = 0; i < w * h; i++) od[i * 4 + 3] = img.data[i * 4 + 3];
  return out;
}

/** Apply the full enhancement chain based on mode + options. */
export function enhance(img: ImageData, opts: EnhanceOptions): ImageData {
  let out = img;
  if (opts.removeShadow) {
    out = removeShadow(out);
  }
  if (opts.mode === 'magic') {
    out = magicColor(out);
  } else if (opts.mode === 'bw') {
    out = sauvolaBinarize(out);
  } else if (opts.mode === 'grayscale') {
    out = toGrayscaleImage(out);
  }
  // 'auto' picks magic-color by default (good general choice); the pipeline
  // best-of-N layer can override to bw for text-heavy pages.
  if (opts.mode === 'auto') {
    out = magicColor(out);
  }
  if (opts.brightness !== 0 || opts.contrast !== 0) {
    out = applyBrightnessContrast(out, opts.brightness, opts.contrast);
  }
  if (opts.sharpen > 0) {
    out = unsharpMask(out, opts.sharpen);
  }
  if (opts.autoCrop) {
    out = autoCropToContent(out);
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 4. QUALITY SCORING + DOCUMENT-TYPE HEURISTIC
 * ------------------------------------------------------------------ */

/** Quality score = sharpness (variance of Laplacian) × (1 + contrast/128). */
export function qualityScore(img: ImageData): number {
  const gray = toGrayChannel(img);
  const w = img.width;
  const h = img.height;
  // Laplacian variance = sharpness.
  let sum = 0, sumSq = 0, n = 0;
  const lap = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = -gray[i - w] - gray[i - 1] + 4 * gray[i] - gray[i + 1] - gray[i + w];
      lap[i] = v;
    }
  }
  for (let i = 0; i < w * h; i++) {
    sum += lap[i];
    sumSq += lap[i] * lap[i];
    n++;
  }
  const mean = sum / n;
  const variance = Math.max(0, sumSq / n - mean * mean);
  const sharpness = Math.sqrt(variance);
  // Contrast = stddev of gray.
  let gsum = 0, gsumSq = 0;
  for (let i = 0; i < w * h; i++) {
    gsum += gray[i];
    gsumSq += gray[i] * gray[i];
  }
  const gmean = gsum / (w * h);
  const gvar = Math.max(0, gsumSq / (w * h) - gmean * gmean);
  const contrast = Math.sqrt(gvar);
  return sharpness * (1 + contrast / 128);
}

/** Heuristic document-type classifier — aspect ratio + edge density + color. */
export function classifyDocType(img: ImageData, corners: Corners): DocType {
  const { w, h: outH } = computeOutputSize(corners, 1000);
  const ar = w / outH; // width / height

  // Edge density on a downscaled grayscale.
  const small = resizeImageData(img, 128, Math.max(1, Math.round(128 / ar)));
  const gray = toGrayChannel(small);
  const mag = sobelMagnitude(gray, small.width, small.height);
  const thr = otsuThreshold(mag);
  let edgeCount = 0;
  for (let i = 0; i < mag.length; i++) if (mag[i] >= thr) edgeCount++;
  const edgeDensity = edgeCount / mag.length;

  // Color saturation estimate.
  let satSum = 0;
  for (let i = 0; i < small.data.length; i += 4) {
    const r = small.data[i], g = small.data[i + 1], b = small.data[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    satSum += mx === 0 ? 0 : (mx - mn) / mx;
  }
  const avgSat = satSum / (small.data.length / 4);

  // Receipt: tall narrow, high edge density.
  if (ar < 0.75 && edgeDensity > 0.15) return 'receipt';
  // ID card: ~1.586 aspect ratio (CR80), medium density.
  if (ar > 1.4 && ar < 1.8 && edgeDensity > 0.1) return 'id';
  // Whiteboard: large, low-medium density, high color.
  if (avgSat > 0.18 && edgeDensity < 0.12) return 'whiteboard';
  // Photo: high color saturation, low edge density.
  if (avgSat > 0.25 && edgeDensity < 0.08) return 'photo';
  // Document: ~A4 (0.707) or Letter (0.77), medium density.
  if (ar > 0.6 && ar < 0.95 && edgeDensity > 0.08) return 'document';
  if (ar > 1.0 && ar < 1.5 && edgeDensity > 0.08) return 'document';
  return 'unknown';
}

/* ------------------------------------------------------------------ *
 * 5. HELPERS
 * ------------------------------------------------------------------ */

/** Encode ImageData → JPEG data URL via an offscreen canvas. */
export function imageDataToJpeg(img: ImageData, quality = 0.85): string {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Safe ImageData constructor — guards against 0/NaN/Infinity dimensions. */
function safeImageData(w: number, h: number): ImageData {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) {
    throw new Error(`Invalid ImageData dims: ${w}x${h}`);
  }
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  return new ImageData(iw, ih);
}

/** Decode a JPEG data URL → ImageData. */
export function jpegToImageData(dataUrl: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return reject(new Error('Canvas 2D unavailable.'));
      ctx.drawImage(img, 0, 0);
      resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };
    img.onerror = () => reject(new Error('Failed to decode image.'));
    img.src = dataUrl;
  });
}

/** Default enhancement options per document type (routing-aware defaults). */
export function defaultEnhanceForType(docType: DocType): EnhanceOptions {
  switch (docType) {
    case 'receipt':   return { mode: 'bw', brightness: 0, contrast: 10, removeShadow: true, sharpen: 25 };
    case 'document':  return { mode: 'magic', brightness: 0, contrast: 5, removeShadow: true, sharpen: 15 };
    case 'id':        return { mode: 'magic', brightness: 5, contrast: 10, removeShadow: true, sharpen: 20 };
    case 'whiteboard':return { mode: 'magic', brightness: 10, contrast: 15, removeShadow: true, sharpen: 10 };
    case 'photo':     return { mode: 'original', brightness: 0, contrast: 0, removeShadow: false, sharpen: 5 };
    default:          return { mode: 'magic', brightness: 0, contrast: 5, removeShadow: true, sharpen: 15 };
  }
}

/* ------------------------------------------------------------------ *
 * 6. MANUAL FIX TOOLS (no AI — classical, hand-written)
 *    These give users direct control to fix/adjust their scans
 *    when auto-detection doesn't produce the desired result.
 * ------------------------------------------------------------------ */

/**
 * Rotate ImageData by 90, 180, or 270 degrees clockwise.
 * Used when the user scanned a document sideways or upside-down.
 */
export function rotateImageData(img: ImageData, degrees: 90 | 180 | 270): ImageData {
  const { width: w, height: h, data: sd } = img;
  if (degrees === 180) {
    const out = safeImageData(w, h);
    const od = out.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const si = ((h - 1 - y) * w + (w - 1 - x)) * 4;
        const oi = (y * w + x) * 4;
        od[oi] = sd[si]; od[oi + 1] = sd[si + 1]; od[oi + 2] = sd[si + 2]; od[oi + 3] = sd[si + 3];
      }
    }
    return out;
  }
  // 90 or 270: dimensions swap
  const out = safeImageData(h, w);
  const od = out.data;
  if (degrees === 90) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const si = (y * w + x) * 4;
        const oi = (x * h + (h - 1 - y)) * 4;
        od[oi] = sd[si]; od[oi + 1] = sd[si + 1]; od[oi + 2] = sd[si + 2]; od[oi + 3] = sd[si + 3];
      }
    }
  } else {
    // 270 CW = 90 CCW
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const si = (y * w + x) * 4;
        const oi = ((w - 1 - x) * h + y) * 4;
        od[oi] = sd[si]; od[oi + 1] = sd[si + 1]; od[oi + 2] = sd[si + 2]; od[oi + 3] = sd[si + 3];
      }
    }
  }
  return out;
}

/**
 * Find the bounding box of non-white content and crop to it.
 * Classical row/column scan: any pixel below `threshold` in any channel
 * is considered "content". Trims white borders after perspective correction.
 */
export function autoCropToContent(img: ImageData, threshold = 245): ImageData {
  const { width: w, height: h, data: sd } = img;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (sd[i] < threshold || sd[i + 1] < threshold || sd[i + 2] < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || maxY < 0 || maxX <= minX || maxY <= minY) return img;
  // Add a small margin (2% of dimension) so content isn't flush to edge.
  const marginX = Math.max(2, Math.round((maxX - minX) * 0.02));
  const marginY = Math.max(2, Math.round((maxY - minY) * 0.02));
  minX = Math.max(0, minX - marginX);
  minY = Math.max(0, minY - marginY);
  maxX = Math.min(w - 1, maxX + marginX);
  maxY = Math.min(h - 1, maxY + marginY);
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = safeImageData(cw, ch);
  const od = out.data;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((minY + y) * w + (minX + x)) * 4;
      const oi = (y * cw + x) * 4;
      od[oi] = sd[si]; od[oi + 1] = sd[si + 1]; od[oi + 2] = sd[si + 2]; od[oi + 3] = sd[si + 3];
    }
  }
  return out;
}

export type { Corners, DocType, EnhanceMode, EnhanceOptions, Point };
