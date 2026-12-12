/**
 * designer-engine — self-contained canvas design engine for the
 * Label & Cover Designer tool (/label-cover-designer/).
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure types + pure drawing / hit-testing / layout functions. No React, no
 * server, no network. Everything renders through the HTML5 Canvas API in the
 * browser — the same 100%-on-device contract as the rest of QREndless.
 *
 * This module does NOT modify any other tool engine. It only defines the
 * design document model used by BookCoverDesignerClient, which feeds QR
 * output from src/lib/qr-generator.ts (import-only) and barcode output from
 * the browser bwip-js library (import-only) into cached bitmaps.
 *
 * Barcode symbology catalog: imported read-only from src/lib/barcode-catalog.ts
 * — the exact 100+ type catalog that powers /barcode-generator (TEC-IT class,
 * every entry render-verified). This file adds only designer-specific metadata
 * (matrix-type set + friendly errors) around that catalog.
 */

import { BARCODE_CATEGORIES } from '@/lib/barcode-catalog';

// ─── Layer model ─────────────────────────────────────────────────────────────

export type LayerType =
  | 'text'
  | 'image'
  | 'qrcode'
  | 'barcode'
  | 'rect'
  | 'ellipse'
  | 'shape'
  | 'icon';

export interface BaseLayer {
  id: string;
  type: LayerType;
  name: string;
  /** Center X in document px. */
  x: number;
  /** Center Y in document px. */
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise. */
  rotation: number;
  /** 0..1 */
  opacity: number;
  visible: boolean;
  locked: boolean;
  /** Soft drop shadow behind the element (null/undefined = off). */
  shadow?: { color: string; blur: number; x: number; y: number } | null;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  font: string;
  size: number;
  weight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
  /** Italic (real italic face when the family has one, faux-italic otherwise). */
  italic?: boolean;
  /** Underline every rendered line. */
  underline?: boolean;
  /** Strikethrough every rendered line. */
  strike?: boolean;
  /**
   * Arc the whole text around a circle. Positive degrees bend the text
   * upward like a rainbow (∩); negative bend it downward like a smile (∪).
   * 0 (or undefined) renders straight multi-line text. Curved text always
   * renders as a single line (newlines become spaces).
   */
  curve?: number;
  /** Outline (stroke) painted around the glyphs — width 0 renders none. */
  strokeColor?: string;
  strokeWidth?: number;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  /** dataURL — never uploaded anywhere. */
  src: string;
  imgW: number;
  imgH: number;
}

export interface QrLayer extends BaseLayer {
  type: 'qrcode';
  data: string;
  ecc: 'L' | 'M' | 'Q' | 'H';
  dark: string;
  light: string;
  /** quiet zone in modules */
  margin: number;
}

export interface BarcodeLayer extends BaseLayer {
  type: 'barcode';
  /** bwip-js bcid, e.g. 'code128', 'ean13', 'datamatrix'. */
  bcid: string;
  data: string;
  barColor: string;
  textColor: string;
  showText: boolean;
  /** 1D bar height in MILLIMETERS (bwip-js `height` unit) — 10mm is the
   *  industry default. Do NOT treat as pixels: mm values ×6 bigger were the
   *  cause of the "sliver barcode" bug (60mm → 6× taller-than-wide canvas). */
  barHeight: number;
}

// ─── Shapes (22 kinds; 'rect'/'ellipse' remain valid legacy types) ────────────

export type ShapeKind =
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'rtTriangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star5'
  | 'star6'
  | 'heart'
  | 'cross'
  | 'chevron'
  | 'parallelogram'
  | 'trapezoid'
  | 'arrowRight'
  | 'arrowLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'line'
  | 'ring'
  | 'semi'
  | 'burst'
  | 'shield'
  | 'crescent'
  | 'flower'
  | 'blob'
  | 'quarter'
  | 'speech'
  | 'wave'
  | 'corner'
  | 'ribbon';

export interface ShapeLayer extends BaseLayer {
  /** 'shape' is the current type; 'rect'/'ellipse' are legacy values kept so
   *  old saved project files keep rendering unchanged. */
  type: 'shape' | 'rect' | 'ellipse';
  shape?: ShapeKind;
  fill: string;
  /** Optional second color — when set, fill renders as a vertical gradient. */
  fill2?: string | null;
  stroke: string;
  strokeWidth: number;
  /** rect corner radius, doc px. */
  radius: number;
  /** Dash length for strokes (0 = solid). */
  dash?: number;
}

export interface IconLayer extends BaseLayer {
  type: 'icon';
  /** Icon id from ICON_LIBRARY (24×24 stroke grid). */
  icon: string;
  stroke: string;
  /** 'none' (outline) or a color (filled silhouette). */
  fill: string;
  /** Stroke width in 24-grid units (2 ≈ lucide look). */
  strokeWidth: number;
}

export type Layer = TextLayer | ImageLayer | QrLayer | BarcodeLayer | ShapeLayer | IconLayer;

export type BgPattern = 'none' | 'dots' | 'grid' | 'lines' | 'checker' | 'plus';

export interface DesignDoc {
  width: number;
  height: number;
  bgColor: string;
  /** Optional two-stop linear background gradient (CSS-style angle). */
  bgGradient?: { from: string; to: string; angle: number } | null;
  /** Subtle decorative texture drawn over the background color. */
  bgPattern?: BgPattern;
  /** Full-wrap spine width in doc px (0 = front-only canvas). The wrap
   *  layout is BACK | SPINE | FRONT with equal side panels. */
  spineW?: number;
  /** dataURL or null — cover-fits the canvas. */
  bgImageSrc: string | null;
  bgImageW: number;
  bgImageH: number;
  /** bottom → top draw order. */
  layers: Layer[];
}

// ─── Asset caches (filled by the client; engine only reads) ─────────────────

export interface EngineAssets {
  /** dataURL → decoded image (layer images + background image). */
  images: Map<string, HTMLImageElement>;
  /** QR layer id → { key, bitmap } rendered via generateQR(). */
  qr: Map<string, { key: string; bitmap: CanvasImageSource; w: number; h: number }>;
  /** Barcode layer id → { key, canvas } rendered via bwip-js. */
  barcode: Map<string, { key: string; canvas: HTMLCanvasElement }>;
}

export function createAssets(): EngineAssets {
  return { images: new Map(), qr: new Map(), barcode: new Map() };
}

// ─── Text layout (wrapping + measured height) ───────────────────────────────

let measureCtx: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D {
  if (!measureCtx) {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    measureCtx = c.getContext('2d') as CanvasRenderingContext2D;
  }
  return measureCtx;
}

type CtxWithSpacing = CanvasRenderingContext2D & { letterSpacing?: string };

export function fontString(l: TextLayer): string {
  return `${l.italic ? 'italic ' : ''}${l.weight} ${l.size}px "${l.font}", sans-serif`;
}

function wrapParagraph(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

/** Arc sagitta for a curved text layer: how far the ends sit from the mid. */
function curveSagitta(l: TextLayer, textWidth: number): number {
  const deg = Math.min(Math.abs(l.curve ?? 0), 359);
  const theta = (Math.max(deg, 1) * Math.PI) / 180;
  const radius = textWidth / theta;
  return radius * (1 - Math.cos(theta / 2));
}

/** Word-wrap a text layer's content and return lines + rendered height. */
export function measureTextLayout(l: TextLayer): { lines: string[]; height: number } {
  const ctx = getMeasureCtx();
  ctx.font = fontString(l);
  if ('letterSpacing' in ctx) (ctx as CtxWithSpacing).letterSpacing = `${l.letterSpacing}px`;
  const curved = (l.curve ?? 0) !== 0;
  if (curved) {
    // Curved text renders as one continuous arc — newlines become spaces.
    const text = l.text.replace(/[\r\n]+/g, ' ');
    const width = Math.max(1, ctx.measureText(text || ' ').width);
    const sag = curveSagitta(l, width);
    return { lines: [text], height: Math.max(l.size * 1.4, sag + l.size * 1.3) };
  }
  const maxWidth = Math.max(16, l.w);
  const paragraphs = l.text.split('\n');
  const lines: string[] = [];
  for (const p of paragraphs) {
    const wrapped = wrapParagraph(ctx, p, maxWidth);
    lines.push(...wrapped);
  }
  if (lines.length === 0) lines.push('');
  const lh = l.size * l.lineHeight;
  return { lines, height: Math.max(lh, lines.length * lh) };
}

/** Effective bounding height of a layer (text height is content-derived). */
export function effectiveHeight(l: Layer): number {
  if (l.type === 'text') return measureTextLayout(l).height;
  return l.h;
}

// ─── Shape path tracing (shared by scene draw + panel previews) ─────────────

function regularPolygonPath(ctx: CanvasRenderingContext2D, n: number, rx: number, ry: number) {
  for (let k = 0; k < n; k++) {
    const a = (-90 + (k * 360) / n) * (Math.PI / 180);
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function starPath(ctx: CanvasRenderingContext2D, n: number, rx: number, ry: number, inner: number) {
  for (let k = 0; k < n * 2; k++) {
    const a = (-90 + (k * 180) / n) * (Math.PI / 180);
    const r = k % 2 === 0 ? 1 : inner;
    const px = Math.cos(a) * rx * r;
    const py = Math.sin(a) * ry * r;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Classic heart in the 24×24 grid (same geometry as the heart icon). */
const HEART_D =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

const path2dCache = new Map<string, Path2D>();
function cachedPath2D(d: string): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  let p = path2dCache.get(d);
  if (!p) {
    p = new Path2D(d);
    path2dCache.set(d, p);
  }
  return p;
}

/**
 * Trace a shape's outline in LOCAL coordinates centered on (0,0).
 * Callers do translate/rotate. Does NOT begin its own path for 'heart' —
 * beginPath is called internally at the top so every kind starts clean.
 */
function traceShapePath(ctx: CanvasRenderingContext2D, kind: ShapeKind, w: number, h: number, radius: number) {
  const hw = w / 2;
  const hh = h / 2;
  const t = Math.min(w, h) * 0.34;

  if (kind === 'heart') {
    ctx.beginPath();
    ctx.save();
    ctx.translate(-hw, -hh);
    ctx.scale(w / 24, h / 24);
    const p = cachedPath2D(HEART_D);
    if (p) {
      // trace into the current path via a temporary offscreen trick: Path2D
      // can't be "traced" into ctx's live path, so draw it directly instead.
      ctx.restore();
      return p; // caller receives a Path2D to fill/stroke directly
    }
    ctx.restore();
    ctx.beginPath();
    return null;
  }

  ctx.beginPath();
  switch (kind) {
    case 'rect': {
      const rad = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
      ctx.moveTo(-hw + rad, -hh);
      ctx.lineTo(hw - rad, -hh);
      ctx.arcTo(hw, -hh, hw, -hh + rad, rad);
      ctx.lineTo(hw, hh - rad);
      ctx.arcTo(hw, hh, hw - rad, hh, rad);
      ctx.lineTo(-hw + rad, hh);
      ctx.arcTo(-hw, hh, -hw, hh - rad, rad);
      ctx.lineTo(-hw, -hh + rad);
      ctx.arcTo(-hw, -hh, -hw + rad, -hh, rad);
      ctx.closePath();
      return null;
    }
    case 'ellipse':
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      return null;
    case 'triangle':
      ctx.moveTo(-hw, hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(0, -hh);
      ctx.closePath();
      return null;
    case 'rtTriangle':
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(-hw, hh);
      ctx.lineTo(hw, hh);
      ctx.closePath();
      return null;
    case 'diamond':
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(0, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      return null;
    case 'pentagon':
      regularPolygonPath(ctx, 5, hw, hh);
      return null;
    case 'hexagon':
      regularPolygonPath(ctx, 6, hw, hh);
      return null;
    case 'octagon':
      regularPolygonPath(ctx, 8, hw, hh);
      return null;
    case 'star5':
      starPath(ctx, 5, hw, hh, 0.42);
      return null;
    case 'star6':
      starPath(ctx, 6, hw, hh, 0.55);
      return null;
    case 'cross': {
      const tx = t / 2;
      const ty = t / 2;
      ctx.moveTo(-tx, -hh);
      ctx.lineTo(tx, -hh);
      ctx.lineTo(tx, -ty);
      ctx.lineTo(hw, -ty);
      ctx.lineTo(hw, ty);
      ctx.lineTo(tx, ty);
      ctx.lineTo(tx, hh);
      ctx.lineTo(-tx, hh);
      ctx.lineTo(-tx, ty);
      ctx.lineTo(-hw, ty);
      ctx.lineTo(-hw, -ty);
      ctx.lineTo(-tx, -ty);
      ctx.closePath();
      return null;
    }
    case 'chevron': {
      const c = w * 0.42;
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(-hw, hh);
      ctx.lineTo(-hw + c, hh);
      ctx.lineTo(-hw + c, 0);
      ctx.closePath();
      return null;
    }
    case 'parallelogram': {
      const skew = w * 0.22;
      ctx.moveTo(-hw + skew, -hh);
      ctx.lineTo(hw, -hh);
      ctx.lineTo(hw - skew, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      return null;
    }
    case 'trapezoid':
      ctx.moveTo(-hw * 0.55, -hh);
      ctx.lineTo(hw * 0.55, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      return null;
    case 'arrowRight':
    case 'arrowLeft':
    case 'arrowUp':
    case 'arrowDown': {
      // Build in normalized right-arrow coords, then remap per direction.
      const s = 0.36; // shaft half-height
      const head = 0.42; // head width (normalized)
      const right: [number, number][] = [
        [-1, -s],
        [1 - head, -s],
        [1 - head, -1],
        [1, 0],
        [1 - head, 1],
        [1 - head, s],
        [-1, s],
      ];
      const pts: [number, number][] =
        kind === 'arrowRight'
          ? right
          : kind === 'arrowLeft'
            ? right.map(([x, y]) => [-x, y] as [number, number])
            : kind === 'arrowUp'
              ? right.map(([x, y]) => [y, -x] as [number, number])
              : right.map(([x, y]) => [-y, x] as [number, number]);
      pts.forEach(([nx, ny], i) => {
        const px = nx * hw;
        const py = ny * hh;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      return null;
    }
    case 'line':
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
      return null;
    case 'ring': {
      const sw = Math.min(Math.max(2, 6), Math.min(w, h) * 0.9);
      ctx.ellipse(0, 0, Math.max(1, hw - sw / 2), Math.max(1, hh - sw / 2), 0, 0, Math.PI * 2);
      return null;
    }
    case 'semi':
      ctx.moveTo(-hw, 0);
      ctx.ellipse(0, 0, hw, hh, 0, Math.PI, 0, true);
      ctx.closePath();
      return null;
    case 'burst': {
      // 12-point starburst (soft, even spikes)
      const n = 12;
      for (let k = 0; k < n * 2; k++) {
        const a = (-90 + (k * 180) / n) * (Math.PI / 180);
        const r = k % 2 === 0 ? 1 : 0.72;
        const px = Math.cos(a) * hw * r;
        const py = Math.sin(a) * hh * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      return null;
    }
    case 'shield':
      ctx.moveTo(0, -hh);
      ctx.bezierCurveTo(hw * 0.55, -hh * 0.82, hw, -hh * 0.6, hw, -hh * 0.18);
      ctx.lineTo(hw, hh * 0.28);
      ctx.bezierCurveTo(hw, hh * 0.78, hw * 0.4, hh, 0, hh);
      ctx.bezierCurveTo(-hw * 0.4, hh, -hw, hh * 0.78, -hw, hh * 0.28);
      ctx.lineTo(-hw, -hh * 0.18);
      ctx.bezierCurveTo(-hw, -hh * 0.6, -hw * 0.55, -hh * 0.82, 0, -hh);
      ctx.closePath();
      return null;
    case 'crescent':
      ctx.arc(0, 0, hw, -Math.PI / 2, Math.PI / 2, false);
      ctx.bezierCurveTo(hw * 0.45, hh * 0.55, hw * 0.45, -hh * 0.55, 0, -hh);
      ctx.closePath();
      return null;
    case 'flower': {
      // four-petal clover (overlapping lobes, nonzero fill unions them)
      const r = Math.min(hw, hh);
      ctx.arc(0, -r * 0.55, r * 0.62, 0, Math.PI * 2);
      ctx.arc(r * 0.55, 0, r * 0.62, 0, Math.PI * 2);
      ctx.arc(0, r * 0.55, r * 0.62, 0, Math.PI * 2);
      ctx.arc(-r * 0.55, 0, r * 0.62, 0, Math.PI * 2);
      ctx.closePath();
      return null;
    }
    case 'blob':
      ctx.moveTo(0, -hh);
      ctx.bezierCurveTo(hw * 0.62, -hh * 0.98, hw * 1.02, -hh * 0.36, hw * 0.88, hh * 0.12);
      ctx.bezierCurveTo(hw * 0.76, hh * 0.66, hw * 0.34, hh * 1.02, -hw * 0.1, hh * 0.94);
      ctx.bezierCurveTo(-hw * 0.62, hh * 0.86, -hw * 1.04, hh * 0.4, -hw * 0.9, -hh * 0.14);
      ctx.bezierCurveTo(-hw * 0.78, -hh * 0.62, -hw * 0.4, -hh * 1.04, 0, -hh);
      ctx.closePath();
      return null;
    case 'quarter':
      ctx.moveTo(0, 0);
      ctx.ellipse(0, 0, hw, hh, 0, Math.PI, Math.PI * 1.5);
      ctx.closePath();
      return null;
    case 'speech': {
      const rad = Math.max(0, Math.min(radius, Math.min(w, h) / 3));
      ctx.moveTo(-hw + rad, -hh);
      ctx.lineTo(hw - rad, -hh);
      ctx.arcTo(hw, -hh, hw, -hh + rad, rad);
      ctx.lineTo(hw, hh - rad * 1.4);
      ctx.arcTo(hw, hh, hw - rad, hh, rad);
      ctx.lineTo(-hw * 0.12, hh);
      ctx.lineTo(-hw * 0.3, hh + hh * 0.36);
      ctx.lineTo(-hw * 0.42, hh);
      ctx.lineTo(-hw + rad, hh);
      ctx.arcTo(-hw, hh, -hw, hh - rad, rad);
      ctx.lineTo(-hw, -hh + rad);
      ctx.arcTo(-hw, -hh, -hw + rad, -hh, rad);
      ctx.closePath();
      return null;
    }
    case 'wave':
      ctx.moveTo(-hw, -hh * 0.4);
      ctx.bezierCurveTo(-hw * 0.5, -hh * 1.05, 0, hh * 0.25, hw, -hh * 0.4);
      ctx.lineTo(hw, hh * 0.4);
      ctx.bezierCurveTo(hw * 0.5, hh * 1.05, 0, -hh * 0.25, -hw, hh * 0.4);
      ctx.closePath();
      return null;
    case 'corner':
      // open L bracket — stroke only
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, -hh);
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(-hw, hh);
      return null;
    case 'ribbon':
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, -hh);
      ctx.lineTo(hw, hh * 0.35);
      ctx.lineTo(-hw, hh * 0.35);
      ctx.closePath();
      ctx.moveTo(-hw, hh * 0.35);
      ctx.lineTo(-hw * 0.78, hh * 0.35);
      ctx.lineTo(-hw * 0.78, hh);
      ctx.lineTo(-hw, hh * 0.7);
      ctx.closePath();
      ctx.moveTo(hw, hh * 0.35);
      ctx.lineTo(hw * 0.78, hh * 0.35);
      ctx.lineTo(hw * 0.78, hh);
      ctx.lineTo(hw, hh * 0.7);
      ctx.closePath();
      return null;
    default:
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      return null;
  }
}

/** Resolve the shape kind of a (possibly legacy) shape layer. */
export function shapeKindOf(l: ShapeLayer): ShapeKind {
  if (l.type === 'shape') return l.shape ?? 'rect';
  return l.type; // legacy 'rect' | 'ellipse'
}

/** Draw one shape layer in its local frame (translate/rotate already done). */
function drawShapeLayer(ctx: CanvasRenderingContext2D, l: ShapeLayer) {
  const kind = shapeKindOf(l);
  const heartPath = kind === 'heart' ? cachedPath2D(HEART_D) : null;
  if (kind === 'heart' && heartPath) {
    ctx.save();
    ctx.translate(-l.w / 2, -l.h / 2);
    ctx.scale(l.w / 24, l.h / 24);
    if (l.fill && l.fill !== 'transparent' && l.fill !== 'none') {
      ctx.fillStyle = l.fill;
      ctx.fill(heartPath);
    }
    if (l.strokeWidth > 0 && l.stroke && l.stroke !== 'transparent' && l.stroke !== 'none') {
      ctx.lineWidth = (l.strokeWidth * 24) / Math.max(1, Math.min(l.w, l.h));
      ctx.strokeStyle = l.stroke;
      ctx.stroke(heartPath);
    }
    ctx.restore();
    return;
  }

  traceShapePath(ctx, kind, l.w, l.h, l.radius); // traces into the live path
  const stroked = kind === 'line' || kind === 'ring' || kind === 'corner';
  if (!stroked && l.fill && l.fill !== 'transparent' && l.fill !== 'none') {
    if (l.fill2 && l.fill2 !== 'none' && l.fill2 !== 'transparent') {
      const grad = ctx.createLinearGradient(0, -l.h / 2, 0, l.h / 2);
      grad.addColorStop(0, l.fill);
      grad.addColorStop(1, l.fill2);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = l.fill;
    }
    ctx.fill();
  }
  if (l.strokeWidth > 0 || stroked) {
    const lw = stroked
      ? Math.max(1.5, l.strokeWidth)
      : Math.max(0.5, l.strokeWidth);
    ctx.lineWidth = lw;
    ctx.strokeStyle = l.stroke === 'transparent' || l.stroke === 'none' ? '#111111' : l.stroke;
    if ((l.dash ?? 0) > 0) ctx.setLineDash([l.dash as number, (l.dash as number) * 0.85]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ─── Icon library (24×24 stroke grid — premium outline icons) ────────────────

export interface IconDef {
  id: string;
  label: string;
  cat: string;
  d: string;
}

export const ICON_LIBRARY: IconDef[] = [
  // Commerce
  { id: 'cart', label: 'Shopping cart', cat: 'Commerce', d: 'M3 5h2l2.4 11.2a1.4 1.4 0 0 0 1.4 1.1h8.4a1.4 1.4 0 0 0 1.4-1.1L20 9H6.6M8.2 20.2m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M16.7 20.2m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0' },
  { id: 'bag', label: 'Shopping bag', cat: 'Commerce', d: 'M6 8h12l-1 12a2 2 0 0 1-2 1.8H9A2 2 0 0 1 7 20L6 8zM8.6 8a3.4 3.4 0 0 1 6.8 0' },
  { id: 'tag', label: 'Price tag', cat: 'Commerce', d: 'M3 12l9-9h6.5a2.5 2.5 0 0 1 2.5 2.5V12l-9 9-9-9zM16.2 8.2m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0' },
  { id: 'gift', label: 'Gift box', cat: 'Commerce', d: 'M4 11h16v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5V11zM3 7.5h18V11H3zM12 7.5V21M12 7.5C9 7.5 7 6.3 7 4.8 7 3.7 7.8 3 8.9 3c1.5 0 2.4 1.2 3.1 4.5M12 7.5c3 0 5-1.2 5-2.7 0-1.1-.8-1.8-1.9-1.8-1.5 0-2.4 1.2-3.1 4.5' },
  { id: 'box', label: 'Package box', cat: 'Commerce', d: 'M3.5 8.5L12 4l8.5 4.5L12 13l-8.5-4.5zM3.5 8.5v7L12 20l8.5-4.5v-7M12 13v7' },
  { id: 'truck', label: 'Delivery truck', cat: 'Commerce', d: 'M2 6h11v9H2zM13 9h4.5l3.5 3.5V15H13M6 18.5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M17 18.5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0' },
  { id: 'receipt', label: 'Receipt', cat: 'Commerce', d: 'M5 3h14v18l-2.3-1.8-2.3 1.8-2.3-1.8-2.4 1.8-2.3-1.8L5 21V3zM8.5 8h7M8.5 12h7' },
  { id: 'creditcard', label: 'Credit card', cat: 'Commerce', d: 'M2.5 6h19a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 1 16.5v-9A1.5 1.5 0 0 1 2.5 6zM1 10.5h22M4.5 14.5h4' },
  { id: 'percent', label: 'Percent', cat: 'Commerce', d: 'M6 6.5m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0M18 17.5m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0M19 5L5 19' },
  // Tech
  { id: 'qr', label: 'QR code', cat: 'Tech', d: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2M14 19h2M18 18h3v3h-3z' },
  { id: 'barcode', label: 'Barcode', cat: 'Tech', d: 'M3 5v14M6.5 5v14M9.5 5v9M12.5 5v14M15.5 5v9M18.5 5v14M21.5 5v14' },
  { id: 'phone', label: 'Smartphone', cat: 'Tech', d: 'M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3zM10.5 18h3' },
  { id: 'laptop', label: 'Laptop', cat: 'Tech', d: 'M5 5h14a1 1 0 0 1 1 1v8H4V6a1 1 0 0 1 1-1zM2 18.5h20' },
  { id: 'monitor', label: 'Monitor', cat: 'Tech', d: 'M3 4h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 20h6M12 16v4' },
  { id: 'camera', label: 'Camera', cat: 'Tech', d: 'M4 8h3l1.5-2h7L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8zM12 16m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0' },
  { id: 'wifi', label: 'Wi-Fi', cat: 'Tech', d: 'M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9 9 0 0 1 12.4 0M9 16.2a4.6 4.6 0 0 1 6 0M12 19.5h0.01' },
  { id: 'battery', label: 'Battery', cat: 'Tech', d: 'M2.5 8h16a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-16A1.5 1.5 0 0 1 1 14.5v-5A1.5 1.5 0 0 1 2.5 8zM21 10.5v3M4.5 10.5v3' },
  // Nature
  { id: 'sun', label: 'Sun', cat: 'Nature', d: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8' },
  { id: 'moon', label: 'Moon', cat: 'Nature', d: 'M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z' },
  { id: 'cloud', label: 'Cloud', cat: 'Nature', d: 'M6.5 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 17.8 8.2 4.4 4.4 0 0 1 17.5 17.9l-11 .1z' },
  { id: 'droplet', label: 'Droplet', cat: 'Nature', d: 'M12 3s6 6.4 6 10.5a6 6 0 0 1-12 0C6 9.4 12 3 12 3z' },
  { id: 'leaf', label: 'Leaf', cat: 'Nature', d: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19c2-5 6-9 11-11' },
  { id: 'zap', label: 'Lightning', cat: 'Nature', d: 'M13 2L4.5 13.5H11L9.5 22 18.5 10.5H13L13 2z' },
  { id: 'sparkle', label: 'Sparkle', cat: 'Nature', d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' },
  // Media
  { id: 'music', label: 'Music note', cat: 'Media', d: 'M8.5 18m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M11 18V5.5L19 4.5M16.5 16m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M19 16V4.5' },
  { id: 'play', label: 'Play', cat: 'Media', d: 'M7 4.5l12 7.5-12 7.5v-15z' },
  { id: 'pause', label: 'Pause', cat: 'Media', d: 'M7 4.5v15M17 4.5v15' },
  { id: 'heart', label: 'Heart', cat: 'Media', d: HEART_D },
  { id: 'star', label: 'Star', cat: 'Media', d: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z' },
  { id: 'bookmark', label: 'Bookmark', cat: 'Media', d: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z' },
  // People
  { id: 'user', label: 'User', cat: 'People', d: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M4.5 20a7.5 7.5 0 0 1 15 0' },
  { id: 'users', label: 'Users', cat: 'People', d: 'M9 11m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0M2.5 19.5a6.5 6.5 0 0 1 13 0M15.5 4.6a3.2 3.2 0 0 1 0 6M17.5 8v3.5M21.5 19.5a6.5 6.5 0 0 0-4-6' },
  { id: 'mail', label: 'Mail', cat: 'People', d: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6' },
  { id: 'chat', label: 'Chat', cat: 'People', d: 'M4 4h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 16H9l-4 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4zM7.5 8.5h9M7.5 12h5' },
  // Time
  { id: 'clock', label: 'Clock', cat: 'Time', d: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 7v5l3.5 2' },
  { id: 'calendar', label: 'Calendar', cat: 'Time', d: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 10h18M8 3v4M16 3v4' },
  { id: 'bell', label: 'Bell', cat: 'Time', d: 'M12 3a6 6 0 0 0-6 6v3.5l-1.6 2.4a1 1 0 0 0 .8 1.6h13.6a1 1 0 0 0 .8-1.6L18 12.5V9a6 6 0 0 0-6-6zM9.5 19a2.5 2.5 0 0 0 5 0' },
  { id: 'award', label: 'Award', cat: 'Time', d: 'M12 9m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5' },
  // UI
  { id: 'check', label: 'Check', cat: 'UI', d: 'M4.5 12.5l5 5L19.5 7' },
  { id: 'close', label: 'Close', cat: 'UI', d: 'M5 5l14 14M19 5L5 19' },
  { id: 'plus', label: 'Plus', cat: 'UI', d: 'M12 4.5v15M4.5 12h15' },
  { id: 'minus', label: 'Minus', cat: 'UI', d: 'M4.5 12h15' },
  { id: 'arrowRight', label: 'Arrow right', cat: 'UI', d: 'M4 12h16M13 5l7 7-7 7' },
  { id: 'arrowLeft', label: 'Arrow left', cat: 'UI', d: 'M20 12H4M11 5l-7 7 7 7' },
  { id: 'arrowUp', label: 'Arrow up', cat: 'UI', d: 'M12 20V4M5 11l7-7 7 7' },
  { id: 'arrowDown', label: 'Arrow down', cat: 'UI', d: 'M12 4v16M5 13l7 7 7-7' },
  { id: 'chevronDown', label: 'Chevron', cat: 'UI', d: 'M5 9l7 7 7-7' },
  { id: 'search', label: 'Search', cat: 'UI', d: 'M10.5 11m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0M20.5 20.5L15 15' },
  { id: 'lock', label: 'Lock', cat: 'UI', d: 'M6 10h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14.5v2' },
  { id: 'shield', label: 'Shield', cat: 'UI', d: 'M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6l8-3z' },
  { id: 'info', label: 'Info', cat: 'UI', d: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 11v5M12 8v.01' },
  { id: 'warning', label: 'Warning', cat: 'UI', d: 'M12 3.5L22 20H2L12 3.5zM12 9.5v5M12 17.5v.01' },
  { id: 'download', label: 'Download', cat: 'UI', d: 'M12 3.5V15M7 10.5L12 15.5l5-5M4 19.5h16' },
  { id: 'upload', label: 'Upload', cat: 'UI', d: 'M12 15.5V4M7 9L12 4l5 5M4 19.5h16' },
  // World
  { id: 'globe', label: 'Globe', cat: 'World', d: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18' },
  { id: 'pin', label: 'Map pin', cat: 'World', d: 'M12 21.5s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 9.5m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0' },
  // Commerce (extended)
  { id: 'store', label: 'Storefront', cat: 'Commerce', d: 'M4.5 9L6 4h12l1.5 5M4.5 9c0 1.5 1.3 2.6 2.9 2.6S10.2 10.5 10.2 9c0 1.5 1.3 2.6 2.9 2.6s2.9-1.1 2.9-2.6c0 1.5 1.3 2.6 2.9 2.6S20.5 10.5 20.5 9M5 11.5V20h14v-8.5M9.5 20v-5h5v5' },
  { id: 'wallet', label: 'Wallet', cat: 'Commerce', d: 'M4 7h16a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 7zM18.5 11.5h-3.5a2 2 0 0 0 0 4h3.5M3 9.5h18' },
  { id: 'basket', label: 'Basket', cat: 'Commerce', d: 'M4 10h16l-1.6 9.5H5.6L4 10zM8.5 10L11 4.5M15.5 10L13 4.5M9.7 13.5v3M14.3 13.5v3' },
  { id: 'dollar', label: 'Dollar', cat: 'Commerce', d: 'M12 3v18M15.8 6.6c-.9-1.1-2.2-1.6-3.8-1.6-2.2 0-3.9 1.1-3.9 2.9 0 3.8 7.8 2.2 7.8 6 0 1.8-1.7 2.9-3.9 2.9-1.6 0-2.9-.5-3.8-1.6' },
  { id: 'coins', label: 'Coins', cat: 'Commerce', d: 'M8 16m-4.2 0a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0M16 8m-4.2 0a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0M12.6 5.2a4.2 4.2 0 0 1 0 5.6M3.7 13.2a4.2 4.2 0 0 0 0 5.6' },
  { id: 'voucher', label: 'Voucher', cat: 'Commerce', d: 'M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5v2a1.8 1.8 0 0 0 0 3.5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16v-2a1.8 1.8 0 0 0 0-3.5v-2zM12 7.5v9' },
  { id: 'invoice', label: 'Invoice', cat: 'Commerce', d: 'M6 3h12v18l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6-2 1.6V3zM9.5 8h5M9.5 12h5' },
  // Tech (extended)
  { id: 'cpu', label: 'CPU chip', cat: 'Tech', d: 'M6 6h12v12H6zM9 9h6v6H9zM9.5 2.5v3M14.5 2.5v3M9.5 18.5v3M14.5 18.5v3M2.5 9.5h3M2.5 14.5h3M18.5 9.5h3M18.5 14.5h3' },
  { id: 'database', label: 'Database', cat: 'Tech', d: 'M12 7.5c4.4 0 8-1 8-2.25S16.4 3 12 3 4 4 4 5.25 7.6 7.5 12 7.5zM4 5.25v13.5C4 20 7.6 21 12 21s8-1 8-2.25V5.25M4 12c0 1.25 3.6 2.25 8 2.25s8-1 8-2.25' },
  { id: 'code', label: 'Code brackets', cat: 'Tech', d: 'M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.4 5l-2.8 14' },
  { id: 'terminal', label: 'Terminal', cat: 'Tech', d: 'M3 4.5h18v15H3zM6.5 9l2.8 2.8-2.8 2.8M12 15h5.5' },
  { id: 'server', label: 'Server', cat: 'Tech', d: 'M3.5 4h17v6h-17zM3.5 14h17v6h-17zM7 7h.01M7 17h.01M13 7h3M13 17h3' },
  { id: 'gamepad', label: 'Gamepad', cat: 'Tech', d: 'M7 8.5h10a4.75 4.75 0 0 1 0 9.5H7a4.75 4.75 0 0 1 0-9.5zM8.7 11.5v3M7.2 13h3M16.5 12.8h.01M18 12.8h.01M17.25 11.9h.01M17.25 13.7h.01' },
  { id: 'headphones', label: 'Headphones', cat: 'Tech', d: 'M4 14a8 8 0 0 1 16 0M4 13.5v4A1.5 1.5 0 0 0 5.5 19H7v-5.5H4zM20 13.5v4a1.5 1.5 0 0 1-1.5 1.5H17v-5.5h3' },
  { id: 'mouse', label: 'Mouse', cat: 'Tech', d: 'M12 3a6 6 0 0 1 6 6v6a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6zM12 7.5v3' },
  { id: 'plug', label: 'Power plug', cat: 'Tech', d: 'M9 3v4.5M15 3v4.5M6.5 7.5h11v3.2a5.5 5.5 0 0 1-11 0V7.5zM12 16.2V21' },
  // Nature (extended)
  { id: 'tree', label: 'Pine tree', cat: 'Nature', d: 'M12 3.5l4 5.5h-2.2l3.4 4.8h-2.6l3 4.2H6.4l3-4.2H6.8l3.4-4.8H8L12 3.5zM12 18V21' },
  { id: 'mountain', label: 'Mountains', cat: 'Nature', d: 'M2.5 19h19L14.8 6.2l-3.4 6-2.3-3.4L2.5 19z' },
  { id: 'bloom', label: 'Bloom', cat: 'Nature', d: 'M12 10.8m-2.3 0a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0M12 8.5V4M14.1 12.1l3.9 2.2M9.9 12.1L6 14.3M12 13.1V18M12 18c-1.8 1.5-3.8 1.8-5.5 1M12 18c1.8 1.5 3.8 1.8 5.5 1' },
  { id: 'fire', label: 'Flame', cat: 'Nature', d: 'M12 3c.6 3-1.1 4.6-2.6 6.3C7.9 11 7 12.8 7 14.8a5 5 0 0 0 10 0c0-2.3-1.1-3.9-2.3-5.5-.4 1.1-1.2 1.8-2.2 2.1.8-2.3.6-5.2-.5-8.4z' },
  { id: 'snowflake', label: 'Snowflake', cat: 'Nature', d: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.3 4.7L12 7.3l2.7-2.6M9.3 19.3l2.7-2.6 2.7 2.6' },
  { id: 'umbrella', label: 'Umbrella', cat: 'Nature', d: 'M12 3a9 9 0 0 1 9 9.5H3A9 9 0 0 1 12 3zM12 12.5v6a2.25 2.25 0 0 0 4.5 0' },
  { id: 'wind', label: 'Wind', cat: 'Nature', d: 'M3 8.5h9.7a2.4 2.4 0 1 0-2.2-3.3M3 12.5h13.4a2.4 2.4 0 1 1-2.2 3.3M3 16.5h6.8a2 2 0 1 1-1.8 2.7' },
  { id: 'rainbow', label: 'Rainbow', cat: 'Nature', d: 'M3.5 17a8.5 8.5 0 0 1 17 0M6.8 17a5.2 5.2 0 0 1 10.4 0M10 17a2 2 0 0 1 4 0' },
  { id: 'seedling', label: 'Seedling', cat: 'Nature', d: 'M12 21v-7.5M12 13.5C12 9.5 9 7.5 5 7.5c0 4 3 6 7 6zM12 11.5c0-3.5 2.5-5.5 6.5-5.5 0 3.5-2.5 5.5-6.5 5.5' },
  // Media (extended)
  { id: 'image', label: 'Picture', cat: 'Media', d: 'M4 5h16v14H4zM4 15.5l4.5-4.5 3.5 3.5 4-4 4 4M9.3 9.2m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0' },
  { id: 'video', label: 'Video', cat: 'Media', d: 'M3.5 7A1.5 1.5 0 0 1 5 5.5h8.5A1.5 1.5 0 0 1 15 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7zM15 10.5l5.5-3.2v9.4L15 13.5' },
  { id: 'mic', label: 'Microphone', cat: 'Media', d: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V21M9 21h6' },
  { id: 'volume', label: 'Volume', cat: 'Media', d: 'M4 9.5h3.4L12 5.5v13l-4.6-4H4v-5zM15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.5 7.5 0 0 1 0 10.4' },
  { id: 'palette', label: 'Palette', cat: 'Media', d: 'M12 3a9 9 0 1 0 .5 18c1.4 0 1.9-1 1.4-2s0-2 1.6-2h1.8A3.7 3.7 0 0 0 21 13.3C20.6 7.6 16.7 3 12 3zM7.6 10.4h.01M11.4 7.4h.01M15.6 9.2h.01M16.8 13.4h.01' },
  { id: 'brush', label: 'Brush', cat: 'Media', d: 'M18.5 3l2.5 2.5-9 9-2.5-2.5 9-9zM9 12.5c-2.3 0-4 1.7-4 3.8 0 1.6-1 2.6-2.5 3.2 1.3.9 2.7 1.2 4 1.2 2.5 0 4.5-2 4.5-4.4L9 12.5z' },
  { id: 'pen', label: 'Pen', cat: 'Media', d: 'M4 20l1.1-4.1L16.4 4.6a2.1 2.1 0 0 1 3 3L8.1 18.9 4 20zM14.5 6.5l3 3' },
  // People (extended)
  { id: 'crown', label: 'Crown', cat: 'People', d: 'M3.5 17h17l1-9-5.3 3.7L12 5.5 7.8 11.7 2.5 8l1 9zM5 20.5h14' },
  { id: 'handshake', label: 'Handshake', cat: 'People', d: 'M3 11l5-4 4 3.5L16 7l5 4-3.5 5.5-2.5-2-2.5 2.5-2.5-2.5-2.5 2L3 11z' },
  { id: 'bike', label: 'Bicycle', cat: 'People', d: 'M6.5 16m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0M17.5 16m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0M6.5 16L10 8.5h4.2M10 8.5l3.2 7.5M14.2 8.5l3.3 7.5M13 6h2.6' },
  // Travel
  { id: 'plane', label: 'Paper plane', cat: 'Travel', d: 'M21 3.5l-7 17-3-7.5-7.5-3L21 3.5zM10.8 13.2L21 3.5' },
  { id: 'car', label: 'Car', cat: 'Travel', d: 'M4.5 16.5v-3.4L6.6 7.6A2 2 0 0 1 8.5 6.2h7a2 2 0 0 1 1.9 1.4l2.1 5.5v3.4h-2.3M4.5 16.5H2.6v-3.4M4.5 16.5h15M8 18.2m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0M16 18.2m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0' },
  { id: 'train', label: 'Train', cat: 'Travel', d: 'M5.5 3.5h13a1 1 0 0 1 1 1V15a3.5 3.5 0 0 1-3.5 3.5H8A3.5 3.5 0 0 1 4.5 15V4.5a1 1 0 0 1 1-1zM4.5 10.5h15M8.3 14.8h.01M15.7 14.8h.01M7.5 18.5L5.5 21M16.5 18.5l2 2.5' },
  { id: 'bus', label: 'Bus', cat: 'Travel', d: 'M4.5 4.5h15v11.5h-15zM4.5 10.5h15M8 19.5m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0M16 19.5m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0M4.5 16l-1.5 3.5M19.5 16l1.5 3.5M8 16v1.8M16 16v1.8M7.5 7h9' },
  { id: 'ship', label: 'Ship', cat: 'Travel', d: 'M4 13l1.8-4.5h12.4L20 13M4 13h16l-2 5.5H6l-2-5.5zM12 8.5V4.5M8.8 4.5h6.4' },
  { id: 'compass', label: 'Compass', cat: 'Travel', d: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M15.3 8.7l-1.6 4.8-4.8 1.6 1.6-4.8 4.8-1.6z' },
  { id: 'map', label: 'Map', cat: 'Travel', d: 'M9 4.5L3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2-6-2zM9 4.5v13M15 6.5v13' },
  { id: 'tent', label: 'Tent', cat: 'Travel', d: 'M12 4.5L2.5 20h19L12 4.5zM12 11.5l-4.7 8.5M12 11.5l4.7 8.5' },
  { id: 'rocket', label: 'Rocket', cat: 'Travel', d: 'M12 3c3.3 2.4 4.8 5.8 4.8 9.2L14.3 15H9.7L7.2 12.2C7.2 8.8 8.7 5.4 12 3zM12 15v3.5M9.6 19l-1.4 2.3M14.4 19l1.4 2.3M12 9h.01' },
  { id: 'luggage', label: 'Luggage', cat: 'Travel', d: 'M7.5 6.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2zM9.5 6.5V4.2A1.2 1.2 0 0 1 10.7 3h2.6a1.2 1.2 0 0 1 1.2 1.2v2.3M10 10.5v6M14 10.5v6' },
  // Food
  { id: 'coffee', label: 'Coffee cup', cat: 'Food', d: 'M4.5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5V9zM15.5 10h1.8a2.6 2.6 0 0 1 0 5.2h-1.8M7.5 3.5c0 1-.9 1.4-.9 2.4M11 3.5c0 1-.9 1.4-.9 2.4' },
  { id: 'cup', label: 'Cold cup', cat: 'Food', d: 'M5.5 4.5h13L17 20H7L5.5 4.5zM8.2 8.5h7.6' },
  { id: 'wine', label: 'Wine glass', cat: 'Food', d: 'M8 3.5h8l-.7 5.2A4.1 4.1 0 0 1 12 12a4.1 4.1 0 0 1-3.3-3.3L8 3.5zM12 12v7.5M8.5 21h7M8.3 6.5h7.4' },
  { id: 'cake', label: 'Cake', cat: 'Food', d: 'M4 20h16M5 20v-4.8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V20M12 10.8V8.4M12 8.2m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M8 13.2h.01M12 13.2h.01M16 13.2h.01' },
  { id: 'pizza', label: 'Pizza slice', cat: 'Food', d: 'M12 20.5L4.2 7A15 15 0 0 1 19.8 7L12 20.5zM8.7 10.5h.01M13.4 12.5h.01M10.6 15.5h.01' },
  { id: 'burger', label: 'Burger', cat: 'Food', d: 'M4.5 11a7.5 4.5 0 0 1 15 0h-15zM4.5 14h15M4.5 17.5h15v.8a2.7 2.7 0 0 1-2.7 2.7H7.2a2.7 2.7 0 0 1-2.7-2.7v-.8zM7.5 8h.01' },
  { id: 'utensils', label: 'Utensils', cat: 'Food', d: 'M6.5 3v6.2M4.3 3v3.4a2.2 2.2 0 0 0 4.4 0V3M6.5 9.2V21M16.8 3c-1.9 1.6-2.8 4-2.8 6.3 0 2 .9 3.2 2.8 3.2V21M16.8 3v9.5' },
  // Health
  { id: 'heartPulse', label: 'Heart pulse', cat: 'Health', d: 'M12 20.3C8.2 18.9 3.8 15.9 3.8 11.6A4.9 4.9 0 0 1 12 8.4a4.9 4.9 0 0 1 8.2 3.2c0 4.3-4.4 7.3-8.2 8.7zM5.5 12h3l1.6-2.6 2.6 5 2-2.4h3.8' },
  { id: 'pill', label: 'Pill', cat: 'Health', d: 'M10.4 4.8a4.7 4.7 0 0 1 6.6 6.6l-5.6 5.6a4.7 4.7 0 0 1-6.6-6.6l5.6-5.6zM7.2 8l6.6 6.6' },
  { id: 'firstAid', label: 'First aid', cat: 'Health', d: 'M9.2 4h5.6v3H9.2zM5 7h14v13H5zM12 10.5v6M9 13.5h6' },
  { id: 'activity', label: 'Activity', cat: 'Health', d: 'M3 12.5h3.6L9 6l5.4 12.5L17 12.5h4' },
  { id: 'apple', label: 'Apple', cat: 'Health', d: 'M12 7.2c-1.2-1-2.8-1.3-4.3-.6-2.4 1.1-3.6 3.6-3.1 6.5.5 3.3 2.9 6.6 4.9 6.6 1 0 1.6-.6 2.5-.6s1.5.6 2.5.6c2 0 4.4-3.3 4.9-6.6.5-2.9-.7-5.4-3.1-6.5-1.5-.7-3.1-.4-4.3.6zM12 7.2c0-1.9 1-3.3 2.8-3.9' },
  // Sports
  { id: 'trophy', label: 'Trophy', cat: 'Sports', d: 'M8 4h8v5.2a4 4 0 0 1-8 0V4zM8 5.2H4.8c0 3 1.4 4.9 3.2 4.9M16 5.2h3.2c0 3-1.4 4.9-3.2 4.9M12 13.2v3.6M8.5 21h7M10 16.8h4l.6 4.2h-5.2l.6-4.2z' },
  { id: 'medal', label: 'Medal', cat: 'Sports', d: 'M12 14.5m-4.4 0a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0M8.2 3l2.3 6.8M15.8 3l-2.3 6.8M12 12.6l1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6 2.2-.3 1-2z' },
  { id: 'target', label: 'Target', cat: 'Sports', d: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M12 12m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0' },
  { id: 'flag', label: 'Flag', cat: 'Sports', d: 'M5.5 21V3.8M5.5 4c4.4-2.1 7.4 2.1 11.8 0v8.6c-4.4 2.1-7.4-2.1-11.8 0' },
  { id: 'football', label: 'Football', cat: 'Sports', d: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M12 8.7l3 2.2-1.1 3.5h-3.8L9.1 10.9l2.9-2.2zM12 3.5V8.7M4 9.7l5.1 1.2M20 9.7l-5.1 1.2M7.2 19.7l2.9-3.5M16.8 19.7l-2.9-3.5' },
  // Time (extended)
  { id: 'hourglass', label: 'Hourglass', cat: 'Time', d: 'M6.5 3h11M6.5 21h11M7.5 3v2.8c0 3 4.5 3.7 4.5 6.2s-4.5 3.2-4.5 6.2V21M16.5 3v2.8c0 3-4.5 3.7-4.5 6.2s4.5 3.2 4.5 6.2V21' },
  { id: 'stopwatch', label: 'Stopwatch', cat: 'Time', d: 'M12 12.5m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M12 8.8v3.7l2.4 1.5M9.3 2.5h5.4M12 2.5V5.5M18.4 7.1l1.7-1.7' },
  { id: 'alarm', label: 'Alarm', cat: 'Time', d: 'M12 13.5m-6.8 0a6.8 6.8 0 1 0 13.6 0a6.8 6.8 0 1 0 -13.6 0M12 10v3.5l2.3 1.4M4.2 4.6L6.6 3M19.8 4.6L17.4 3M5.6 20.7L4.2 22M18.4 20.7l1.4 1.3' },
  { id: 'moonStars', label: 'Moon & stars', cat: 'Time', d: 'M16.8 13.8A7.6 7.6 0 1 1 9.4 4.4a6.2 6.2 0 0 0 7.4 9.4zM18.8 3.2l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5z' },
  // UI (extended)
  { id: 'home', label: 'Home', cat: 'UI', d: 'M4 11l8-7.3 8 7.3M6 9.5V20h4.6v-4.8h2.8V20H18V9.5' },
  { id: 'gear', label: 'Settings gear', cat: 'UI', d: 'M12 12m-2.9 0a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0M12 4.6V2.6M12 21.4v-2M4.6 12H2.6M21.4 12h-2M6.9 6.9L5.5 5.5M18.5 18.5l-1.4-1.4M6.9 17.1l-1.4 1.4M18.5 5.5l-1.4 1.4' },
  { id: 'filter', label: 'Filter', cat: 'UI', d: 'M3.5 5h17l-6.5 7.6v5.9l-4-2v-3.9L3.5 5z' },
  { id: 'grid', label: 'Grid', cat: 'UI', d: 'M4 4h6.2v6.2H4zM13.8 4H20v6.2h-6.2zM4 13.8h6.2V20H4zM13.8 13.8H20V20h-6.2z' },
  { id: 'list', label: 'List', cat: 'UI', d: 'M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.01M4 12h.01M4 18h.01' },
  { id: 'share', label: 'Share', cat: 'UI', d: 'M6 12m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M18 6m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M18 18m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M8.2 10.9l7.6-3.7M8.2 13.1l7.6 3.7' },
  { id: 'link', label: 'Link', cat: 'UI', d: 'M10 13.2a4.6 4.6 0 0 0 7 .5l2.2-2.2a4.6 4.6 0 0 0-6.5-6.5L11.5 6.2M14 10.8a4.6 4.6 0 0 0-7-.5l-2.2 2.2a4.6 4.6 0 0 0 6.5 6.5l1.2-1.2' },
  { id: 'thumbsUp', label: 'Thumbs up', cat: 'UI', d: 'M7 11.5v8.5M7 11.5l3.6-6.7c.8-1.4 2.9-.6 2.6 1L12.4 9.5h5.4a1.8 1.8 0 0 1 1.7 2.3l-1.7 6A2 2 0 0 1 15.9 20H4.5v-8.5H7z' },
  { id: 'eye', label: 'Eye', cat: 'UI', d: 'M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 14.6m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0' },
  { id: 'menu', label: 'Menu', cat: 'UI', d: 'M4 7h16M4 12h16M4 17h16' },
  { id: 'moreH', label: 'More', cat: 'UI', d: 'M6 12h.01M12 12h.01M18 12h.01' },
  { id: 'refresh', label: 'Refresh', cat: 'UI', d: 'M20 12a8 8 0 1 1-2.3-5.6M20.4 3.6v4.2h-4.2' },
  { id: 'shuffle', label: 'Shuffle', cat: 'UI', d: 'M3 7h4.2L17 17h4M3 17h4.2l2.6-2.6M14.2 9.6L17 7h4M18.4 4.6L21 7l-2.6 2.6M18.4 14.6L21 17l-2.6 2.6' },
  { id: 'expand', label: 'Expand', cat: 'UI', d: 'M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5' },
  { id: 'externalLink', label: 'External link', cat: 'UI', d: 'M13.5 4.5H20v6.5M20 4.5l-8.5 8.5M11 5.5H4.5v14h14V13' },
  { id: 'clipboard', label: 'Clipboard', cat: 'UI', d: 'M9 3.5h6V6H9zM7.5 4.5H5.8A1.3 1.3 0 0 0 4.5 5.8v14.4A1.3 1.3 0 0 0 5.8 21.5h12.4a1.3 1.3 0 0 0 1.3-1.3V5.8a1.3 1.3 0 0 0-1.3-1.3H16.5M8.5 11h7M8.5 15h7' },
  // Weather
  { id: 'cloudRain', label: 'Rain', cat: 'Weather', d: 'M7 17.5h10a3.8 3.8 0 0 0 .5-7.6A6 6 0 0 0 5.9 10.4 3.6 3.6 0 0 0 7 17.5zM8.6 19.5l-1 2.6M12.5 19.5l-1 2.6M16.4 19.5l-1 2.6' },
  { id: 'cloudSnow', label: 'Snow', cat: 'Weather', d: 'M7 16.5h10a3.8 3.8 0 0 0 .5-7.6A6 6 0 0 0 5.9 9.4 3.6 3.6 0 0 0 7 16.5zM8 19.5h.01M12 20.5h.01M16 19.5h.01M10 21.8h.01M14 21.8h.01' },
  { id: 'sunrise', label: 'Sunrise', cat: 'Weather', d: 'M4 18h16M7.6 15a4.4 4.4 0 0 1 8.8 0M12 4.2v3.6M9.6 6.4L12 4l2.4 2.4M3 13.5h2.3M18.7 13.5H21' },
  { id: 'sunset', label: 'Sunset', cat: 'Weather', d: 'M4 18h16M7.6 15a4.4 4.4 0 0 1 8.8 0M12 4.2v5M9.6 7L12 9.4 14.4 7M3 13.5h2.3M18.7 13.5H21' },
  { id: 'tornado', label: 'Wind storm', cat: 'Weather', d: 'M3.5 5h17M5.5 8h13M7.5 11h9M9.5 14h5M11 17h2.5' },
  { id: 'thermometer', label: 'Thermometer', cat: 'Weather', d: 'M10.4 4.6a1.6 1.6 0 0 1 3.2 0v8.2a4 4 0 1 1-3.2 0V4.6zM12 13.5v3.6M10.6 16a1.4 1.4 0 1 0 2.8 0' },
  // Education
  { id: 'book', label: 'Book', cat: 'Education', d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z' },
  { id: 'bookOpen', label: 'Open book', cat: 'Education', d: 'M2.5 5.5A11 11 0 0 1 12 8a11 11 0 0 1 9.5-2.5V19A11 11 0 0 0 12 21.5 11 11 0 0 0 2.5 19V5.5zM12 8v13.5' },
  { id: 'graduation', label: 'Graduation cap', cat: 'Education', d: 'M12 4L1.5 9 12 14l10.5-5L12 4zM5.5 11.5v4.7c0 1.8 3 3.2 6.5 3.2s6.5-1.4 6.5-3.2v-4.7M21.5 9.5v5.5' },
  { id: 'pencilIcon', label: 'Pencil', cat: 'Education', d: 'M4 20l1.1-4.1L16.4 4.6a2.1 2.1 0 0 1 3 3L8.1 18.9 4 20zM14.5 6.5l3 3' },
  { id: 'bulb', label: 'Idea bulb', cat: 'Education', d: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2h-4.6c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3z' },
  { id: 'flask', label: 'Flask', cat: 'Education', d: 'M10 3h4M11 3v6l-5.3 9A2 2 0 0 0 7.4 21h9.2a2 2 0 0 0 1.7-3L13 9V3M8.3 15h7.4' },
  { id: 'ruler', label: 'Ruler', cat: 'Education', d: 'M3 16.5L16.5 3 21 7.5 7.5 21 3 16.5zM8.2 11.8l2 2M11.2 8.8l2 2M14.2 5.8l2 2' },
];

export const ICON_CATEGORIES: string[] = Array.from(new Set(ICON_LIBRARY.map((i) => i.cat)));

const ICON_BY_ID = new Map<string, IconDef>(ICON_LIBRARY.map((i) => [i.id, i]));
export const ICON_COUNT = ICON_LIBRARY.length;

export function iconLabel(id: string): string {
  return ICON_BY_ID.get(id)?.label ?? 'Icon';
}

// ─── Scene drawing ───────────────────────────────────────────────────────────

/** Decorative background texture — thin, neutral, seamless-looking. */
function drawBgPattern(ctx: CanvasRenderingContext2D, doc: DesignDoc, pat: BgPattern) {
  ctx.save();
  ctx.strokeStyle = 'rgba(128, 128, 128, 0.30)';
  ctx.fillStyle = 'rgba(128, 128, 128, 0.30)';
  ctx.lineWidth = 1;
  const step = 26;
  switch (pat) {
    case 'dots':
      for (let y = step / 2; y < doc.height; y += step) {
        for (let x = step / 2; x < doc.width; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'grid':
      ctx.beginPath();
      for (let x = step; x < doc.width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, doc.height);
      }
      for (let y = step; y < doc.height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(doc.width, y);
      }
      ctx.stroke();
      break;
    case 'lines':
      ctx.beginPath();
      for (let d = -doc.height; d < doc.width; d += step) {
        ctx.moveTo(d, 0);
        ctx.lineTo(d + doc.height, doc.height);
      }
      ctx.stroke();
      break;
    case 'checker': {
      ctx.fillStyle = 'rgba(128, 128, 128, 0.12)';
      let row = 0;
      for (let y = 0; y < doc.height; y += step, row++) {
        let col = 0;
        for (let x = 0; x < doc.width; x += step, col++) {
          if ((row + col) % 2 === 0) ctx.fillRect(x, y, step, step);
        }
      }
      break;
    }
    case 'plus':
      ctx.beginPath();
      for (let y = step; y < doc.height; y += step) {
        for (let x = step; x < doc.width; x += step) {
          ctx.moveTo(x - 3.5, y);
          ctx.lineTo(x + 3.5, y);
          ctx.moveTo(x, y - 3.5);
          ctx.lineTo(x, y + 3.5);
        }
      }
      ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, doc: DesignDoc, assets: EngineAssets, s: number) {
  ctx.save();
  ctx.scale(s, s);
  const g = doc.bgGradient;
  if (g && g.from && g.to) {
    // CSS-style angle: 0deg = to top, 90deg = to right, 180deg = to bottom.
    const rad = (g.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const cx = doc.width / 2;
    const cy = doc.height / 2;
    const hw = doc.width / 2;
    const hh = doc.height / 2;
    const proj = [dx * -hw + dy * -hh, dx * hw + dy * -hh, dx * hw + dy * hh, dx * -hw + dy * hh];
    const min = Math.min(...proj);
    const max = Math.max(...proj);
    const grad = ctx.createLinearGradient(cx + dx * min, cy + dy * min, cx + dx * max, cy + dy * max);
    grad.addColorStop(0, g.from);
    grad.addColorStop(1, g.to);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = doc.bgColor || '#ffffff';
  }
  ctx.fillRect(0, 0, doc.width, doc.height);
  if ((doc.bgPattern ?? 'none') !== 'none') drawBgPattern(ctx, doc, doc.bgPattern as BgPattern);
  ctx.restore();

  if (doc.bgImageSrc) {
    const img = assets.images.get(doc.bgImageSrc);
    if (img && img.complete && img.naturalWidth > 0) {
      const W = doc.width * s;
      const H = doc.height * s;
      // cover-fit: scale to fill, center-crop overflow
      const ar = img.naturalWidth / img.naturalHeight;
      let dw = W;
      let dh = W / ar;
      if (dh < H) {
        dh = H;
        dw = H * ar;
      }
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
  }
}

/**
 * Curved text: arc the (single-line) text around a circle whose radius comes
 * from the text width and the curve degrees. Positive = rainbow (∩), letters
 * upright on the outside of the arc; negative = smile (∪).
 */
function drawCurvedText(ctx: CanvasRenderingContext2D, l: TextLayer) {
  const text = l.text.replace(/[\r\n]+/g, ' ');
  if (!text.trim()) return;
  ctx.font = fontString(l);
  const cctx = ctx as CtxWithSpacing;
  if ('letterSpacing' in ctx) cctx.letterSpacing = `${l.letterSpacing}px`;
  ctx.fillStyle = l.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const outlineW = l.strokeWidth ?? 0;
  const outlineOn = outlineW > 0 && !!l.strokeColor && l.strokeColor !== 'transparent' && l.strokeColor !== 'none';
  if (outlineOn) {
    ctx.lineWidth = outlineW;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = l.strokeColor as string;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + l.letterSpacing);
  const total = widths.reduce((a, b) => a + b, 0);
  if (total <= 0) return;

  const deg = Math.min(Math.abs(l.curve ?? 0), 359);
  const theta = (Math.max(deg, 1) * Math.PI) / 180;
  const R = total / theta;
  const rainbow = (l.curve ?? 0) > 0;

  let cum = 0;
  for (let i = 0; i < chars.length; i++) {
    const a = -theta / 2 + ((cum + widths[i] / 2) / total) * theta;
    cum += widths[i];
    const px = R * Math.sin(a);
    const py = rainbow ? R - R * Math.cos(a) : -R + R * Math.cos(a);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rainbow ? a : -a);
    if (outlineOn) ctx.strokeText(chars[i], 0, 0);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
}

function drawOneLayer(
  ctx: CanvasRenderingContext2D,
  l: Layer,
  assets: EngineAssets,
  layoutCache: Map<string, { lines: string[]; height: number }> | null,
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, l.opacity));
  ctx.translate(l.x, l.y);
  ctx.rotate((l.rotation * Math.PI) / 180);
  if (l.shadow && l.shadow.blur > 0) {
    ctx.shadowColor = l.shadow.color || 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = l.shadow.blur;
    ctx.shadowOffsetX = l.shadow.x;
    ctx.shadowOffsetY = l.shadow.y;
  }

  if (l.type === 'text') {
    const curved = (l.curve ?? 0) !== 0;
    if (curved) {
      drawCurvedText(ctx, l);
      ctx.restore();
      return;
    }
    const layout = layoutCache?.get(l.id) ?? measureTextLayout(l);
    const cctx = ctx as CtxWithSpacing;
    ctx.font = fontString(l);
    if ('letterSpacing' in ctx) cctx.letterSpacing = `${l.letterSpacing}px`;
    ctx.fillStyle = l.color;
    ctx.textBaseline = 'alphabetic';
    const lh = l.size * l.lineHeight;
    const startY = -(layout.height / 2) + lh * 0.82;
    const outlineW = l.strokeWidth ?? 0;
    const outlineOn = outlineW > 0 && !!l.strokeColor && l.strokeColor !== 'transparent' && l.strokeColor !== 'none';
    for (let i = 0; i < layout.lines.length; i++) {
      let x = -l.w / 2;
      if (l.align === 'center') x = 0;
      else if (l.align === 'right') x = l.w / 2;
      ctx.textAlign = l.align;
      if (outlineOn) {
        ctx.lineWidth = outlineW;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = l.strokeColor as string;
        ctx.strokeText(layout.lines[i], x, startY + i * lh);
      }
      ctx.fillText(layout.lines[i], x, startY + i * lh);

      // underline / strikethrough (straight text only)
      if (l.underline || l.strike) {
        const lineW = ctx.measureText(layout.lines[i]).width;
        let lx = -lineW / 2;
        if (l.align === 'left') lx = -l.w / 2;
        else if (l.align === 'right') lx = l.w / 2 - lineW;
        const base = startY + i * lh;
        const th = Math.max(1, l.size * 0.07);
        ctx.fillStyle = l.color;
        if (l.underline) ctx.fillRect(lx, base + l.size * 0.1, lineW, th);
        if (l.strike) ctx.fillRect(lx, base - l.size * 0.28, lineW, th);
      }
    }
    ctx.restore();
    return;
  }

  if (l.type === 'image') {
    const img = assets.images.get(l.src);
    if (img && img.complete && img.naturalWidth > 0) {
      const ar = img.naturalWidth / img.naturalHeight;
      let dw = l.w;
      let dh = l.h;
      if (l.w / l.h > ar) dw = l.h * ar;
      else dh = l.w / ar;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      // loading placeholder
      ctx.strokeStyle = 'rgba(120,120,120,0.6)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h);
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  if (l.type === 'qrcode') {
    const cached = assets.qr.get(l.id);
    if (cached) {
      const ar = cached.w / cached.h;
      let dw = l.w;
      let dh = l.h;
      if (l.w / l.h > ar) dw = l.h * ar;
      else dh = l.w / ar;
      ctx.drawImage(cached.bitmap, -dw / 2, -dh / 2, dw, dh);
    } else {
      // render pending placeholder
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-l.w / 2, -l.h / 2, l.w, l.h);
      ctx.strokeStyle = 'rgba(120,120,120,0.6)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h);
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  if (l.type === 'barcode') {
    const cached = assets.barcode.get(l.id);
    if (cached && cached.canvas.width > 0) {
      // contain-fit keeps 1D bars scannable (no distortion)
      const ar = cached.canvas.width / cached.canvas.height;
      let dw = l.w;
      let dh = l.h;
      if (l.w / l.h > ar) dw = l.h * ar;
      else dh = l.w / ar;
      ctx.drawImage(cached.canvas, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.strokeStyle = 'rgba(120,120,120,0.6)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h);
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  if (l.type === 'icon') {
    const def = ICON_BY_ID.get(l.icon);
    const p = def ? cachedPath2D(def.d) : null;
    if (p) {
      ctx.save();
      ctx.translate(-l.w / 2, -l.h / 2);
      ctx.scale(l.w / 24, l.h / 24);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (l.fill && l.fill !== 'none' && l.fill !== 'transparent') {
        ctx.fillStyle = l.fill;
        ctx.fill(p);
      }
      if (l.strokeWidth > 0) {
        ctx.lineWidth = Math.max(0.5, l.strokeWidth);
        ctx.strokeStyle = l.stroke;
        ctx.stroke(p);
      }
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(120,120,120,0.6)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h);
      ctx.setLineDash([]);
    }
    ctx.restore();
    return;
  }

  // shapes (current 'shape' + legacy 'rect' / 'ellipse')
  if (l.type === 'shape' || l.type === 'rect' || l.type === 'ellipse') {
    drawShapeLayer(ctx, l as ShapeLayer);
    ctx.restore();
    return;
  }

  ctx.restore();
}

/**
 * Draw the whole design into ctx at the given scale (1 = doc px).
 * The ctx transform should be identity; the caller sets canvas size.
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  doc: DesignDoc,
  assets: EngineAssets,
  scale: number,
  layoutCache?: Map<string, { lines: string[]; height: number }>,
) {
  ctx.clearRect(0, 0, doc.width * scale, doc.height * scale);
  drawBackground(ctx, doc, assets, scale);
  // All layers draw in DOC units — apply the doc→output scale once here.
  // (drawOneLayer internally saves/restores per layer; the outer scale
  // must wrap the whole loop or layers render at 1:1 css px regardless
  // of fit scale.)
  ctx.save();
  ctx.scale(scale, scale);
  for (const l of doc.layers) {
    if (!l.visible) continue;
    drawOneLayer(ctx, l, assets, layoutCache ?? null);
  }
  ctx.restore();
}

// ─── Hit testing ─────────────────────────────────────────────────────────────

function rotatePoint(dx: number, dy: number, theta: number): { x: number; y: number } {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

/**
 * Topmost visible+unlocked layer under (px, py) in doc coords, or null.
 * Locked layers are skipped so the canvas click falls through to layers below.
 */
export function hitTest(doc: DesignDoc, px: number, py: number, padding = 2): Layer | null {
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const l = doc.layers[i];
    if (!l.visible || l.locked) continue;
    const h = effectiveHeight(l);
    const dx = px - l.x;
    const dy = py - l.y;
    const local = rotatePoint(dx, dy, (-l.rotation * Math.PI) / 180);
    if (Math.abs(local.x) <= l.w / 2 + padding && Math.abs(local.y) <= h / 2 + padding) {
      return l;
    }
  }
  return null;
}

/**
 * Selection frame corners in doc coords (unrotated bounding corners rotated
 * around the layer center) — order: TL, TR, BR, BL.
 */
export function layerCorners(l: Layer): { x: number; y: number }[] {
  const h = effectiveHeight(l);
  const hw = l.w / 2;
  const hh = h / 2;
  const local = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
  const theta = (l.rotation * Math.PI) / 180;
  return local.map((p) => {
    const r = rotatePoint(p.x, p.y, theta);
    return { x: l.x + r.x, y: l.y + r.y };
  });
}

// ─── Layer factories ─────────────────────────────────────────────────────────

let uidCounter = 0;
export function uid(): string {
  uidCounter += 1;
  return `l${Date.now().toString(36)}${uidCounter.toString(36)}`;
}

export function makeTextLayer(p: Partial<TextLayer> = {}): TextLayer {
  return {
    id: uid(), type: 'text', name: p.name ?? (p.text?.slice(0, 24) || 'Text'),
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 380, h: p.h ?? 60,
    rotation: 0, opacity: 1, visible: true, locked: false,
    text: p.text ?? 'Your text here', font: p.font ?? 'Inter',
    size: p.size ?? 32, weight: p.weight ?? 700, color: p.color ?? '#111111',
    align: p.align ?? 'center', letterSpacing: p.letterSpacing ?? 0,
    lineHeight: p.lineHeight ?? 1.25,
    italic: p.italic ?? false, underline: p.underline ?? false,
    strike: p.strike ?? false, curve: p.curve ?? 0,
  };
}

export function makeImageLayer(p: Partial<ImageLayer> = {}): ImageLayer {
  return {
    id: uid(), type: 'image', name: p.name ?? 'Image',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 300, h: p.h ?? 300,
    rotation: 0, opacity: 1, visible: true, locked: false,
    src: p.src ?? '', imgW: p.imgW ?? 0, imgH: p.imgH ?? 0,
  };
}

export function makeQrLayer(p: Partial<QrLayer> = {}): QrLayer {
  return {
    id: uid(), type: 'qrcode', name: 'QR Code',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 170, h: p.h ?? 170,
    rotation: 0, opacity: 1, visible: true, locked: false,
    data: p.data ?? 'https://qrendless.pro', ecc: p.ecc ?? 'M',
    dark: p.dark ?? '#000000', light: p.light ?? '#ffffff', margin: p.margin ?? 2,
  };
}

export function makeBarcodeLayer(p: Partial<BarcodeLayer> = {}): BarcodeLayer {
  return {
    id: uid(), type: 'barcode', name: 'Barcode',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 260, h: p.h ?? 100,
    rotation: 0, opacity: 1, visible: true, locked: false,
    bcid: p.bcid ?? 'code128', data: p.data ?? 'ABC-1234',
    barColor: p.barColor ?? '#000000', textColor: p.textColor ?? '#000000',
    showText: p.showText ?? true, barHeight: p.barHeight ?? 12,
  };
}

const SHAPE_LABELS: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  rtTriangle: 'Right triangle',
  diamond: 'Diamond',
  pentagon: 'Pentagon',
  hexagon: 'Hexagon',
  octagon: 'Octagon',
  star5: 'Star',
  star6: 'Star 6',
  heart: 'Heart',
  cross: 'Cross',
  chevron: 'Chevron',
  parallelogram: 'Parallelogram',
  trapezoid: 'Trapezoid',
  arrowRight: 'Arrow',
  arrowLeft: 'Arrow left',
  arrowUp: 'Arrow up',
  arrowDown: 'Arrow down',
  line: 'Line',
  ring: 'Ring',
  semi: 'Dome',
  burst: 'Burst',
  shield: 'Shield',
  crescent: 'Crescent',
  flower: 'Clover',
  blob: 'Blob',
  quarter: 'Quarter',
  speech: 'Speech bubble',
  wave: 'Wave banner',
  corner: 'Corner bracket',
  ribbon: 'Ribbon',
};

export const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = (
  Object.keys(SHAPE_LABELS) as ShapeKind[]
).map((kind) => ({ kind, label: SHAPE_LABELS[kind] }));

export function makeShapeLayer(kind: ShapeKind, p: Partial<ShapeLayer> = {}): ShapeLayer {
  return {
    id: uid(), type: 'shape', shape: kind, name: p.name ?? SHAPE_LABELS[kind] ?? 'Shape',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 220, h: p.h ?? 160,
    rotation: 0, opacity: 1, visible: true, locked: false,
    fill: p.fill ?? '#111111', fill2: p.fill2 ?? null, stroke: p.stroke ?? 'transparent',
    strokeWidth: p.strokeWidth ?? 0, radius: p.radius ?? (kind === 'rect' ? 0 : 0),
    dash: p.dash ?? 0,
  };
}

export function makeIconLayer(p: Partial<IconLayer> = {}): IconLayer {
  return {
    id: uid(), type: 'icon', name: p.name ?? (iconLabel(p.icon ?? 'star') + ' icon'),
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 96, h: p.h ?? 96,
    rotation: 0, opacity: 1, visible: true, locked: false,
    icon: p.icon ?? 'star', stroke: p.stroke ?? '#111111',
    fill: p.fill ?? 'none', strokeWidth: p.strokeWidth ?? 2,
  };
}

/**
 * Stroke a centered preview of a shape into a tiny canvas (panel palette).
 * The color must be explicit — canvas does not resolve CSS currentColor.
 */
export function drawShapePreview(ctx: CanvasRenderingContext2D, kind: ShapeKind, size: number, color: string) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  const dim = size - 6;
  const p = traceShapePath(ctx, kind, dim, dim, dim * 0.18);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (p) {
    // heart returns a Path2D in the 24×24 grid — rescale + center it
    ctx.save();
    ctx.scale(dim / 24, dim / 24);
    ctx.translate(-12, -12);
    ctx.stroke(p);
    ctx.restore();
  } else {
    ctx.stroke();
  }
  ctx.restore();
}

// ─── Starter document ────────────────────────────────────────────────────────

export function defaultDoc(): DesignDoc {
  // Starter design — a fully-graphic, ready-to-edit PRODUCT LABEL (same
  // visual class as the premium templates), so the very first screen already
  // looks like a finished label ready for print or thermal roll output.
  return {
    width: 400,
    height: 200,
    bgColor: '#ffffff',
    bgGradient: null,
    bgPattern: 'none',
    spineW: 0,
    bgImageSrc: null,
    bgImageW: 0,
    bgImageH: 0,
    layers: [
      makeShapeLayer('rect', { x: 70, y: 100, w: 130, h: 200, fill: '#0f766e', name: 'Brand block' }),
      makeTextLayer({
        text: 'BRAND', font: 'Anton', size: 30, weight: 400,
        color: '#ffffff', x: 70, y: 84, w: 120, name: 'Brand',
      }),
      makeTextLayer({
        text: 'PRODUCT NAME', font: 'Inter', size: 13, weight: 600,
        color: '#1c1917', letterSpacing: 1, x: 240, y: 58, w: 200, name: 'Product',
      }),
      makeTextLayer({
        text: 'Net 250 ml · Made locally', font: 'Inter', size: 10, weight: 400,
        color: '#6b7280', x: 240, y: 82, w: 200, name: 'Notes',
      }),
      makeShapeLayer('line', { x: 240, y: 102, w: 200, h: 1, fill: 'transparent', stroke: '#d6d3d1', strokeWidth: 1, name: 'Divider' }),
      makeBarcodeLayer({ x: 240, y: 142, w: 170, h: 66, data: 'ABC-1234', bcid: 'code128', barHeight: 8 }),
      makeQrLayer({ x: 372, y: 46, w: 44, h: 44, dark: '#1c1917', light: '#ffffff' }),
    ],
  };
}

// ─── Canvas presets — label-first print + roll sizes ────────────────────

export interface CanvasPreset {
  id: string;
  label: string;
  w: number;
  h: number;
  group: 'Shipping' | 'Product labels' | 'Roll & thermal' | 'Tags & discs' | 'Print' | 'Digital & Social';
  /** Full-wrap spine width (doc px) — unused in this label-first catalog. */
  spineW?: number;
}

/**
 * Real-world label sizes at the studio’s 100 px-per-inch doc scale
 * (metric thermal roll sizes converted at 3.94 px/mm).
 */
export const CANVAS_PRESETS: CanvasPreset[] = [
  // Shipping & full-sheet labels
  { id: 'ship-4x6', label: 'Shipping 4×6"', w: 400, h: 600, group: 'Shipping' },
  { id: 'ship-4x4', label: 'Shipping 4×4"', w: 400, h: 400, group: 'Shipping' },
  { id: 'ship-4x3', label: 'Shipping 4×3"', w: 400, h: 300, group: 'Shipping' },
  { id: 'ship-letter', label: 'Letter Sheet 8.5×11"', w: 850, h: 1100, group: 'Shipping' },
  { id: 'ship-a5', label: 'A5 Sheet', w: 560, h: 794, group: 'Shipping' },
  // Product & bottle labels
  { id: 'prod-4x2', label: 'Product 4×2"', w: 400, h: 200, group: 'Product labels' },
  { id: 'prod-3x2', label: 'Product 3×2"', w: 300, h: 200, group: 'Product labels' },
  { id: 'prod-3x1', label: 'Product 3×1.5"', w: 300, h: 150, group: 'Product labels' },
  { id: 'prod-2x2', label: 'Square 2×2"', w: 200, h: 200, group: 'Product labels' },
  { id: 'prod-bottle', label: 'Bottle 4×5"', w: 400, h: 500, group: 'Product labels' },
  { id: 'prod-wine', label: 'Wine 3.5×4.6"', w: 350, h: 460, group: 'Product labels' },
  // Roll & thermal printers (Zebra, DYMO, Brother, Xprinter…) — metric sizes
  { id: 'roll-100x150', label: 'Thermal 100×150mm', w: 394, h: 591, group: 'Roll & thermal' },
  { id: 'roll-100x100', label: 'Thermal 100×100mm', w: 394, h: 394, group: 'Roll & thermal' },
  { id: 'roll-80x80', label: 'Thermal 80×80mm', w: 315, h: 315, group: 'Roll & thermal' },
  { id: 'roll-58x40', label: 'Thermal 58×40mm', w: 229, h: 158, group: 'Roll & thermal' },
  { id: 'roll-58x30', label: 'Thermal 58×30mm', w: 229, h: 118, group: 'Roll & thermal' },
  // Tags, discs & stickers
  { id: 'tag-price', label: 'Price Tag 2×1.25"', w: 200, h: 125, group: 'Tags & discs' },
  { id: 'tag-hang', label: 'Hang Tag 2×3.5"', w: 200, h: 350, group: 'Tags & discs' },
  { id: 'tag-round3', label: 'Round Sticker 3"', w: 300, h: 300, group: 'Tags & discs' },
  { id: 'tag-jar', label: 'Jar Lid Round', w: 420, h: 420, group: 'Tags & discs' },
  { id: 'tag-cd', label: 'CD/DVD 120mm', w: 468, h: 468, group: 'Tags & discs' },
  // Print sheets & cards
  { id: 'a4', label: 'A4 Sheet', w: 794, h: 1123, group: 'Print' },
  { id: 'a3', label: 'A3 Sheet', w: 842, h: 1191, group: 'Print' },
  { id: 'card', label: 'Business Card', w: 350, h: 200, group: 'Print' },
  { id: 'postcard', label: 'Postcard 6×4"', w: 600, h: 400, group: 'Print' },
  // Digital & social
  { id: 'square-1080', label: 'Square 1:1', w: 1080, h: 1080, group: 'Digital & Social' },
  { id: 'portrait-4x5', label: 'Portrait 4:5', w: 1080, h: 1350, group: 'Digital & Social' },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920, group: 'Digital & Social' },
  { id: 'hd-16x9', label: 'HD 16:9', w: 1920, h: 1080, group: 'Digital & Social' },
];

// ─── Barcode type catalog — the FULL QREndless catalog (100+ types) ──────────
// Imported read-only from src/lib/barcode-catalog.ts (same catalog that powers
// /barcode-generator). The dedicated QR layer type uses the QREndless QR
// engine, so bwip's plain 'qrcode' entry is filtered out of this list to avoid
// two confusing "QR" paths.

export interface BarcodeTypeOption {
  bcid: string;
  label: string;
  hint: string;
  /** Ready-to-encode sample from the verified catalog — used to auto-fill
   *  the data field when the user switches type (prevents invalid input). */
  sample: string;
}

export interface BarcodeTypeGroup {
  label: string;
  types: BarcodeTypeOption[];
}

export const BARCODE_GROUPS: BarcodeTypeGroup[] = BARCODE_CATEGORIES.map((cat) => ({
  label: cat.label,
  types: cat.types
    .filter((t) => t.id !== 'qrcode')
    .map((t) => ({ bcid: t.id, label: t.name, hint: t.hint, sample: t.sample })),
})).filter((g) => g.types.length > 0);

export const BARCODE_TYPE_OPTIONS: BarcodeTypeOption[] = BARCODE_GROUPS.flatMap((g) => g.types);

export const BARCODE_TYPE_COUNT = BARCODE_TYPE_OPTIONS.length;

const BC_META = new Map<string, BarcodeTypeOption>(BARCODE_TYPE_OPTIONS.map((t) => [t.bcid, t]));

export function barcodeTypeHint(bcid: string): string {
  return BC_META.get(bcid)?.hint ?? '';
}

export function barcodeTypeLabel(bcid: string): string {
  return BC_META.get(bcid)?.label ?? bcid;
}

export function barcodeSample(bcid: string): string {
  return BC_META.get(bcid)?.sample ?? '';
}

// ─── REG-1 (copied from the empirically verified Barcode Generator) ──────────
// Matrix symbologies take geometry from the DATA — passing bwip's `height`
// option (millimeters) distorts or squashes them. STACKED symbologies (pdf417
// family, code49, code16k, codablockf, databar-stacked family) deliberately
// NOT listed — for those `height` legitimately controls row height.
const MATRIX_TYPES = new Set([
  'qrcode', 'microqrcode', 'datamatrix', 'datamatrixrectangular',
  'datamatrixrectangularextension', 'azteccode', 'azteccodecompact', 'aztecrune',
  'maxicode', 'hanxin', 'dotcode', 'ultracode', 'swissqrcode', 'codeone',
  'gs1datamatrix', 'gs1datamatrixrectangular', 'gs1qrcode', 'gs1dotcode',
  'gs1dldatamatrix', 'gs1dlqrcode', 'hibcdatamatrix', 'hibcdatamatrixrectangular',
  'hibcqrcode', 'hibcazteccode',
]);

export function isMatrixBcid(bcid: string): boolean {
  return MATRIX_TYPES.has(bcid);
}

// ─── Friendly validation errors (same plain-English mapping as the Barcode
// ─── Generator tool; copied, not modified there) ─────────────────────────────

export function friendlyBarcodeError(bcid: string, e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e ?? 'Render failed');
  if (bcid === 'ean13' && /ean13/i.test(raw)) return 'EAN-13 needs 12 or 13 digits (numbers only)';
  if (bcid === 'upca' && /upca/i.test(raw)) return 'UPC-A needs 11 or 12 digits (numbers only)';
  if (bcid === 'code39' && /code39/i.test(raw)) return 'Code 39 supports A-Z, 0-9 and the symbols - . $ / + % (and space)';
  if (bcid === 'itf14' && /itf14/i.test(raw)) return 'ITF-14 needs 13 or 14 digits (numbers only)';
  if (bcid === 'ean8' && /ean8/i.test(raw)) return 'EAN-8 needs 7 or 8 digits (numbers only)';
  if (bcid === 'upce' && /upce/i.test(raw)) return 'UPC-E needs 6, 7 or 8 digits (numbers only)';
  if (bcid === 'interleaved2of5' && /interleaved2of5/i.test(raw)) return 'Interleaved 2 of 5 needs an even number of digits (numbers only)';
  if (bcid === 'pharmacode' && /pharmacode/i.test(raw)) return 'Pharmacode needs a number between 3 and 131070';
  if (bcid === 'aztecrune' && /aztecrune/i.test(raw)) return 'Aztec Rune needs a number between 0 and 255';
  return raw.replace(/^bwipp\.[a-z0-9]+#\d+:\s*/i, '') || 'Failed to render. Check your data format.';
}

// ─── Full-wrap geometry (BACK | SPINE | FRONT) ───────────────────────────────

/** Zone boundaries for full-wrap canvases (doc px), or null on front-only docs. */
export function wrapZones(doc: DesignDoc): { backW: number; spineX: number; frontX: number } | null {
  const sp = doc.spineW ?? 0;
  if (sp <= 0 || doc.width <= sp) return null;
  const backW = (doc.width - sp) / 2;
  return { backW, spineX: backW, frontX: backW + sp };
}

// ─── Starter templates — scratch-build any cover / label in one click ────────

export interface TemplateDef {
  id: string;
  label: string;
  blurb: string;
  /** Category chip shown in the Templates panel. */
  cat:
    | 'Shipping labels'
    | 'Product labels'
    | 'Roll & thermal'
    | 'Tags & discs'
    | 'Labels & tags'
    | 'Book covers'
    | 'Full wrap covers'
    | 'Business'
    | 'Posters & social';
  make: () => DesignDoc;
}

function tplText(p: Partial<TextLayer> & { y: number; text: string; size: number; w: number; name: string }): TextLayer {
  return makeTextLayer(p);
}

function tplShape(shape: ShapeKind, p: Partial<ShapeLayer> & { x: number; y: number }): ShapeLayer {
  return makeShapeLayer(shape, p);
}

function tplIcon(icon: string, p: Partial<IconLayer> & { x: number; y: number; w: number; h: number }): IconLayer {
  return makeIconLayer({ icon, ...p });
}

function tplDoc(
  bgColor: string,
  width: number,
  height: number,
  layers: Layer[],
  opts: { spineW?: number; bgGradient?: DesignDoc['bgGradient']; bgPattern?: DesignDoc['bgPattern'] } = {},
): DesignDoc {
  return {
    width,
    height,
    bgColor,
    bgGradient: opts.bgGradient ?? null,
    bgPattern: opts.bgPattern ?? 'none',
    spineW: opts.spineW ?? 0,
    bgImageSrc: null,
    bgImageW: 0,
    bgImageH: 0,
    layers,
  };
}

/** Return a copy of the layers shifted by (dx, dy) — reuses front art inside wrap covers. */
function shiftLayers(layers: Layer[], dx: number, dy = 0): Layer[] {
  return layers.map((l) => ({ ...l, x: l.x + dx, y: l.y + dy }) as Layer);
}

/**
 * Front-cover builders — the single art for each book design. Front-only
 * templates use them directly; full-wrap templates reuse the SAME art shifted
 * onto the front panel, so the wrap cover is always identical to the front
 * cover it was made from.
 */

function noirFront(): Layer[] {
  return [
    tplShape('rect', { x: 300, y: 450, w: 524, h: 824, fill: 'transparent', stroke: '#c9a227', strokeWidth: 1.5, name: 'Frame' }),
    tplShape('rect', { x: 300, y: 450, w: 506, h: 806, fill: 'transparent', stroke: '#c9a227', strokeWidth: 0.75, name: 'Frame hairline' }),
    tplShape('diamond', { x: 300, y: 96, w: 14, h: 14, fill: '#c9a227', name: 'Ornament' }),
    tplShape('line', { x: 258, y: 96, w: 64, h: 2, fill: 'transparent', stroke: '#c9a227', strokeWidth: 1, name: 'Ornament line' }),
    tplShape('line', { x: 342, y: 96, w: 64, h: 2, fill: 'transparent', stroke: '#c9a227', strokeWidth: 1, name: 'Ornament line' }),
    tplText({ text: 'A NOVEL', font: 'Marcellus', size: 15, weight: 400, color: '#8a8577', letterSpacing: 9, x: 300, y: 134, w: 440, name: 'Series' }),
    tplText({ text: 'THE SILENT DEEP', font: 'Cinzel', size: 44, weight: 700, color: '#e0b64f', letterSpacing: 4, x: 300, y: 210, w: 490, name: 'Title' }),
    tplShape('line', { x: 300, y: 260, w: 150, h: 1.5, fill: 'transparent', stroke: '#8a8577', strokeWidth: 1, name: 'Rule' }),
    tplText({ text: 'Beneath the waves, a light no map can name', font: 'Cormorant Garamond', size: 21, weight: 400, italic: true, color: '#b9b3a4', x: 300, y: 300, w: 430, name: 'Tagline' }),
    tplShape('ring', { x: 300, y: 440, w: 132, h: 132, fill: 'transparent', stroke: '#c9a227', strokeWidth: 1.5, name: 'Emblem ring' }),
    tplIcon('sparkle', { x: 300, y: 440, w: 54, h: 54, stroke: '#c9a227', strokeWidth: 1.5, name: 'Emblem' }),
    tplText({ text: 'A. M. BLACKWOOD', font: 'Montserrat', size: 19, weight: 600, color: '#efe9d8', letterSpacing: 6, x: 300, y: 744, w: 480, name: 'Author' }),
    tplText({ text: 'INTERNATIONAL BESTSELLING AUTHOR', font: 'Inter', size: 10, weight: 400, color: '#8a8577', letterSpacing: 3, x: 300, y: 782, w: 480, name: 'Author note' }),
  ];
}

function popFront(): Layer[] {
  return [
    tplShape('ellipse', { x: 300, y: 40, w: 780, h: 540, fill: '#0f766e', name: 'Dome' }),
    tplText({ text: 'WILD COAST', font: 'Bebas Neue', size: 92, weight: 400, color: '#f8f5ec', x: 300, y: 205, w: 540, name: 'Title' }),
    tplText({ text: 'A TRAVEL MEMOIR', font: 'Inter', size: 15, weight: 600, color: '#a7e8df', letterSpacing: 7, x: 300, y: 264, w: 420, name: 'Series' }),
    tplShape('ellipse', { x: 300, y: 342, w: 76, h: 76, fill: '#f5b942', name: 'Sun' }),
    tplText({ text: 'Three hundred miles of shoreline, one small boat, and every kind of weather.', font: 'Lora', size: 21, weight: 400, color: '#37342c', x: 300, y: 484, w: 430, name: 'Blurb' }),
    tplShape('line', { x: 300, y: 568, w: 96, h: 2, fill: 'transparent', stroke: '#0f766e', strokeWidth: 2, name: 'Rule' }),
    tplText({ text: 'MARINA VOSS', font: 'Anton', size: 34, weight: 400, color: '#1c1917', x: 300, y: 638, w: 460, name: 'Author' }),
    tplShape('rect', { x: 300, y: 872, w: 600, h: 56, fill: '#0f766e', name: 'Footer band' }),
    makeQrLayer({ x: 536, y: 872, w: 44, h: 44, dark: '#f4efe4', light: '#0f766e' }),
  ];
}

function sunriseFront(): Layer[] {
  return [
    tplText({ text: 'A NOVEL OF THE HIGH DESERT', font: 'Inter', size: 12, weight: 600, color: '#a16207', letterSpacing: 5, x: 300, y: 122, w: 480, name: 'Series' }),
    tplText({ text: 'GOLDEN HOUR', font: 'Fraunces', size: 58, weight: 600, color: '#3d2314', x: 300, y: 198, w: 520, name: 'Title' }),
    tplShape('line', { x: 300, y: 254, w: 130, h: 2, fill: 'transparent', stroke: '#c2502e', strokeWidth: 2, name: 'Rule' }),
    tplText({ text: 'Where the rain forgot to fall and the light remembered everything', font: 'Cormorant Garamond', size: 22, weight: 400, italic: true, color: '#7c5a3a', x: 300, y: 316, w: 440, name: 'Tagline' }),
    tplShape('ellipse', { x: 300, y: 640, w: 210, h: 210, fill: '#e9a13b', name: 'Sun' }),
    // Canvas 'semi' traces a lower bowl (arc direction) — a bottom-anchored
    // ellipse gives the rising-dune look instead (lower half clips off-canvas).
    tplShape('ellipse', { x: 300, y: 900, w: 560, h: 290, fill: '#c2502e', name: 'Dune' }),
    tplText({ text: 'ROSANNA VEGA', font: 'Oswald', size: 24, weight: 500, color: '#fdf6ea', letterSpacing: 8, x: 300, y: 782, w: 480, name: 'Author' }),
    makeQrLayer({ x: 300, y: 852, w: 62, h: 62, dark: '#fdf6ea', light: '#c2502e' }),
  ];
}

function minimalFront(): Layer[] {
  return [
    tplShape('rect', { x: 300, y: 450, w: 536, h: 836, fill: 'transparent', stroke: '#1c1917', strokeWidth: 1, name: 'Frame' }),
    tplShape('rect', { x: 300, y: 450, w: 516, h: 816, fill: 'transparent', stroke: '#1c1917', strokeWidth: 0.5, name: 'Frame hairline' }),
    tplText({ text: 'POEMS', font: 'Inter', size: 12, weight: 500, color: '#78716c', letterSpacing: 10, x: 300, y: 202, w: 400, name: 'Series' }),
    tplText({ text: 'Neruda\u2019s Garden', font: 'Prata', size: 46, weight: 400, color: '#1c1917', x: 300, y: 284, w: 460, name: 'Title' }),
    tplShape('diamond', { x: 300, y: 344, w: 9, h: 9, fill: '#1c1917', name: 'Ornament' }),
    tplText({ text: '1994 \u2014 2004', font: 'Cormorant Garamond', size: 20, weight: 400, italic: true, color: '#57534e', x: 300, y: 386, w: 400, name: 'Years' }),
    tplText({ text: 'PABLO MIRANDA', font: 'Montserrat', size: 14, weight: 600, color: '#1c1917', letterSpacing: 7, x: 300, y: 762, w: 420, name: 'Author' }),
  ];
}

function kidsFront(): Layer[] {
  return [
    tplShape('ellipse', { x: 470, y: 150, w: 160, h: 160, fill: '#fbbf24', name: 'Sun' }),
    tplShape('ellipse', { x: 120, y: 148, w: 180, h: 92, fill: '#ffffff', name: 'Cloud' }),
    tplShape('ellipse', { x: 196, y: 158, w: 140, h: 76, fill: '#ffffff', name: 'Cloud puff' }),
    tplShape('ellipse', { x: 150, y: 1010, w: 720, h: 420, fill: '#8fce6e', name: 'Hill far' }),
    tplShape('ellipse', { x: 480, y: 1040, w: 640, h: 380, fill: '#63b253', name: 'Hill near' }),
    tplShape('star5', { x: 96, y: 300, w: 30, h: 30, fill: '#f59e0b', name: 'Star' }),
    tplShape('star5', { x: 520, y: 430, w: 22, h: 22, fill: '#f59e0b', name: 'Star small' }),
    tplText({ text: 'PIPPA THE BRAVE', font: 'Titan One', size: 56, weight: 400, color: '#0f766e', x: 300, y: 462, w: 540, name: 'Title' }),
    tplText({ text: 'a tiny knight with a very big heart', font: 'Quicksand', size: 22, weight: 500, color: '#44403c', x: 300, y: 532, w: 460, name: 'Tagline' }),
    tplIcon('shield', { x: 300, y: 648, w: 110, h: 110, stroke: '#0f766e', strokeWidth: 1.6, name: 'Shield' }),
    tplText({ text: 'by L. Holloway', font: 'Caveat', size: 34, weight: 600, color: '#b45309', x: 300, y: 796, w: 400, name: 'Author' }),
  ];
}

function midnightFront(): Layer[] {
  return [
    tplShape('star5', { x: 88, y: 110, w: 10, h: 10, fill: '#e7e5e4', name: 'Star 1' }),
    tplShape('star5', { x: 150, y: 180, w: 7, h: 7, fill: '#e7e5e4', name: 'Star 2' }),
    tplShape('star5', { x: 520, y: 140, w: 9, h: 9, fill: '#e7e5e4', name: 'Star 3' }),
    tplShape('star5', { x: 470, y: 330, w: 6, h: 6, fill: '#e7e5e4', name: 'Star 4' }),
    tplShape('star5', { x: 120, y: 420, w: 8, h: 8, fill: '#e7e5e4', name: 'Star 5' }),
    tplShape('star5', { x: 540, y: 470, w: 7, h: 7, fill: '#e7e5e4', name: 'Star 6' }),
    tplShape('ring', { x: 300, y: 250, w: 230, h: 230, fill: 'transparent', stroke: '#3f3f46', strokeWidth: 1, name: 'Moon halo' }),
    tplShape('crescent', { x: 352, y: 214, w: 120, h: 120, fill: '#f5f0e6', name: 'Moon' }),
    tplText({ text: 'THE LAST', font: 'Bebas Neue', size: 64, weight: 400, color: '#f5f0e6', letterSpacing: 6, x: 300, y: 430, w: 520, name: 'Title 1' }),
    tplText({ text: 'COLD LIGHT', font: 'Bebas Neue', size: 64, weight: 400, color: '#c8b26a', letterSpacing: 6, x: 300, y: 498, w: 520, name: 'Title 2' }),
    tplShape('line', { x: 300, y: 548, w: 150, h: 1.5, fill: 'transparent', stroke: '#3f3f46', strokeWidth: 1, name: 'Rule' }),
    tplText({ text: 'a detective novel', font: 'Cormorant Garamond', size: 20, weight: 400, italic: true, color: '#a1a1aa', x: 300, y: 586, w: 420, name: 'Tagline' }),
    tplText({ text: 'R. NIGHT', font: 'Space Grotesk', size: 18, weight: 600, color: '#e7e5e4', letterSpacing: 8, x: 300, y: 780, w: 420, name: 'Author' }),
    makeBarcodeLayer({ x: 300, y: 846, w: 210, h: 66, bcid: 'ean13', data: '9783161484100', barHeight: 10, barColor: '#e7e5e4', textColor: '#e7e5e4' }),
  ];
}

function vogueFront(): Layer[] {
  return [
    tplText({ text: 'Issue No. 24', font: 'Cormorant Garamond', size: 16, weight: 400, italic: true, color: '#fcd9b8', x: 300, y: 96, w: 400, name: 'Issue' }),
    tplText({ text: 'THE ART', font: 'Fraunces', size: 58, weight: 600, color: '#fff7ed', x: 300, y: 168, w: 520, name: 'Title 1' }),
    tplText({ text: 'OF SLOW', font: 'Fraunces', size: 58, weight: 600, color: '#fbbf24', x: 300, y: 234, w: 520, name: 'Title 2' }),
    tplShape('ellipse', { x: 300, y: 462, w: 240, h: 240, fill: '#c2502e', stroke: '#fcd9b8', strokeWidth: 1.5, name: 'Disc' }),
    tplIcon('sun', { x: 300, y: 462, w: 100, h: 100, stroke: '#fff7ed', strokeWidth: 1.5, name: 'Sun icon' }),
    tplShape('line', { x: 300, y: 624, w: 120, h: 1.5, fill: 'transparent', stroke: '#fcd9b8', strokeWidth: 1, name: 'Rule' }),
    tplText({ text: 'essays on craft, colour and quiet work', font: 'Lora', size: 18, weight: 400, italic: true, color: '#fcd9b8', x: 300, y: 660, w: 440, name: 'Tagline' }),
    tplText({ text: 'EDITED BY J. CALDER', font: 'Inter', size: 12, weight: 600, color: '#fff7ed', letterSpacing: 5, x: 300, y: 806, w: 420, name: 'Editor' }),
  ];
}

function botanicalFront(): Layer[] {
  return [
    tplShape('rect', { x: 300, y: 450, w: 536, h: 836, fill: 'transparent', stroke: '#1c1917', strokeWidth: 1, name: 'Frame' }),
    { ...tplIcon('leaf', { x: 96, y: 96, w: 40, h: 40, stroke: '#3f6212', strokeWidth: 1.4, name: 'Leaf TL' }), rotation: -90 } as Layer,
    { ...tplIcon('leaf', { x: 504, y: 96, w: 40, h: 40, stroke: '#3f6212', strokeWidth: 1.4, name: 'Leaf TR' }), rotation: 90 } as Layer,
    { ...tplIcon('leaf', { x: 504, y: 804, w: 40, h: 40, stroke: '#3f6212', strokeWidth: 1.4, name: 'Leaf BR' }), rotation: 180 } as Layer,
    { ...tplIcon('leaf', { x: 96, y: 804, w: 40, h: 40, stroke: '#3f6212', strokeWidth: 1.4, name: 'Leaf BL' }), rotation: 270 } as Layer,
    tplText({ text: 'FIELD NOTES', font: 'Inter', size: 12, weight: 600, color: '#3f6212', letterSpacing: 8, x: 300, y: 158, w: 400, name: 'Series' }),
    tplText({ text: 'The Quiet Greenhouse', font: 'Prata', size: 44, weight: 400, color: '#1c1917', x: 300, y: 240, w: 480, name: 'Title' }),
    tplShape('diamond', { x: 300, y: 302, w: 10, h: 10, fill: '#3f6212', name: 'Ornament' }),
    tplIcon('bloom', { x: 300, y: 452, w: 120, h: 120, stroke: '#3f6212', strokeWidth: 1.3, name: 'Botanical' }),
    tplText({ text: 'seasonal essays from a small garden', font: 'Cormorant Garamond', size: 20, weight: 400, italic: true, color: '#57534e', x: 300, y: 546, w: 440, name: 'Tagline' }),
    tplText({ text: 'E. MARSH', font: 'Montserrat', size: 14, weight: 600, color: '#1c1917', letterSpacing: 6, x: 300, y: 788, w: 400, name: 'Author' }),
  ];
}

function neonFront(): Layer[] {
  return [
    tplShape('ring', { x: 300, y: 320, w: 440, h: 440, fill: 'transparent', stroke: '#166534', strokeWidth: 1, name: 'Orbit 2' }),
    tplShape('ring', { x: 300, y: 320, w: 300, h: 300, fill: 'transparent', stroke: '#22c55e', strokeWidth: 1.2, name: 'Orbit 1' }),
    tplShape('ellipse', { x: 300, y: 320, w: 100, h: 100, fill: '#22c55e', name: 'Core' }),
    tplShape('ellipse', { x: 452, y: 224, w: 14, h: 14, fill: '#a7f3d0', name: 'Moon dot' }),
    tplText({ text: 'ORBITAL', font: 'Space Grotesk', size: 52, weight: 700, color: '#fafafa', letterSpacing: 10, x: 300, y: 596, w: 520, name: 'Title' }),
    tplText({ text: 'a science fiction odyssey', font: 'Space Mono', size: 16, weight: 400, color: '#22c55e', x: 300, y: 648, w: 440, name: 'Tagline' }),
    tplShape('line', { x: 300, y: 700, w: 90, h: 1, fill: 'transparent', stroke: '#166534', strokeWidth: 1, name: 'Rule' }),
    tplText({ text: 'NOVA ARLINGTON', font: 'Space Grotesk', size: 16, weight: 600, color: '#e7e5e4', letterSpacing: 6, x: 300, y: 802, w: 440, name: 'Author' }),
  ];
}

function retroFront(): Layer[] {
  return [
    tplText({ text: 'SUNSET VALLEY', font: 'Anton', size: 60, weight: 400, color: '#431407', x: 300, y: 112, w: 540, name: 'Title' }),
    tplText({ text: 'A NOVEL', font: 'Oswald', size: 15, weight: 500, color: '#9a3412', letterSpacing: 8, x: 300, y: 164, w: 400, name: 'Series' }),
    tplShape('ellipse', { x: 300, y: 300, w: 260, h: 260, fill: '#ea580c', name: 'Sun' }),
    tplShape('rect', { x: 300, y: 320, w: 266, h: 12, fill: '#fdefd8', name: 'Stripe 1' }),
    tplShape('rect', { x: 300, y: 348, w: 266, h: 12, fill: '#fdefd8', name: 'Stripe 2' }),
    tplShape('rect', { x: 300, y: 376, w: 266, h: 12, fill: '#fdefd8', name: 'Stripe 3' }),
    tplShape('rect', { x: 300, y: 404, w: 266, h: 12, fill: '#fdefd8', name: 'Stripe 4' }),
    tplShape('triangle', { x: 170, y: 600, w: 380, h: 300, fill: '#9a3412', name: 'Peak L' }),
    tplShape('triangle', { x: 430, y: 600, w: 380, h: 300, fill: '#7c2d12', name: 'Peak R' }),
    tplText({ text: 'M. RIVERA', font: 'Oswald', size: 22, weight: 500, color: '#7c2d12', letterSpacing: 6, x: 300, y: 836, w: 440, name: 'Author' }),
  ];
}

function playtimeFront(): Layer[] {
  return [
    tplShape('blob', { x: 150, y: 140, w: 220, h: 190, fill: '#fb7185', name: 'Blob 1' }),
    tplShape('blob', { x: 470, y: 200, w: 190, h: 170, fill: '#fbbf24', name: 'Blob 2' }),
    tplShape('star5', { x: 520, y: 110, w: 44, h: 44, fill: '#f97316', name: 'Star big' }),
    tplShape('star5', { x: 86, y: 320, w: 26, h: 26, fill: '#f97316', name: 'Star small' }),
    tplText({ text: 'Milo\u2019s Big Day', font: 'Titan One', size: 52, weight: 400, color: '#c2410c', x: 300, y: 372, w: 540, name: 'Title' }),
    tplShape('ellipse', { x: 300, y: 540, w: 200, h: 200, fill: '#ffffff', stroke: '#f97316', strokeWidth: 3, name: 'Face' }),
    tplIcon('heart', { x: 300, y: 540, w: 90, h: 90, stroke: '#f97316', strokeWidth: 2, name: 'Heart' }),
    tplText({ text: 'a story about trying new things', font: 'Quicksand', size: 22, weight: 500, color: '#7c2d12', x: 300, y: 690, w: 460, name: 'Tagline' }),
    tplText({ text: 'by A. Podell', font: 'Caveat', size: 32, weight: 600, color: '#c2410c', x: 300, y: 806, w: 400, name: 'Author' }),
  ];
}

function nonficFront(): Layer[] {
  return [
    tplShape('rect', { x: 300, y: 90, w: 520, h: 8, fill: '#111111', name: 'Top rule' }),
    tplText({ text: 'THE FOCUS', font: 'Archivo Black', size: 54, weight: 400, color: '#111111', x: 300, y: 152, w: 520, name: 'Title 1' }),
    tplText({ text: 'ADVANTAGE', font: 'Archivo Black', size: 54, weight: 400, color: '#ea580c', x: 300, y: 216, w: 520, name: 'Title 2' }),
    tplShape('rect', { x: 300, y: 270, w: 120, h: 6, fill: '#ea580c', name: 'Accent rule' }),
    tplText({ text: 'How deep work beats busy work — lessons from one hundred makers, founders and artists.', font: 'Inter', size: 17, weight: 400, color: '#44403c', align: 'left', x: 300, y: 336, w: 500, lineHeight: 1.5, name: 'Subtitle' }),
    tplShape('rect', { x: 300, y: 540, w: 424, h: 240, fill: '#f5f5f4', radius: 16, name: 'Panel' }),
    tplIcon('bulb', { x: 300, y: 520, w: 96, h: 96, stroke: '#ea580c', strokeWidth: 1.6, name: 'Bulb icon' }),
    tplText({ text: 'WITH A FULL WORKBOOK INSIDE', font: 'Inter', size: 11, weight: 600, color: '#a8a29e', letterSpacing: 4, x: 300, y: 610, w: 420, name: 'Panel note' }),
    tplText({ text: 'DANIEL KROE', font: 'Inter', size: 16, weight: 700, color: '#111111', letterSpacing: 4, x: 300, y: 836, w: 400, name: 'Author' }),
  ];
}

function fantasyFront(): Layer[] {
  return [
    tplShape('diamond', { x: 300, y: 330, w: 300, h: 300, fill: 'transparent', stroke: '#c9a227', strokeWidth: 1.5, name: 'Diamond frame' }),
    tplShape('diamond', { x: 300, y: 330, w: 264, h: 264, fill: '#14301c', name: 'Diamond fill' }),
    tplIcon('shield', { x: 300, y: 330, w: 118, h: 118, stroke: '#c9a227', strokeWidth: 1.5, name: 'Crest' }),
    tplShape('star5', { x: 300, y: 160, w: 16, h: 16, fill: '#c9a227', name: 'Star' }),
    tplText({ text: 'THE THORN', font: 'Cinzel', size: 46, weight: 700, color: '#e7ddb5', letterSpacing: 4, x: 300, y: 556, w: 500, name: 'Title 1' }),
    tplText({ text: 'CROWN', font: 'Cinzel', size: 46, weight: 700, color: '#c9a227', letterSpacing: 4, x: 300, y: 618, w: 500, name: 'Title 2' }),
    tplText({ text: 'BOOK ONE OF THE EMBERWOOD CHRONICLES', font: 'Inter', size: 11, weight: 500, color: '#8fa88f', letterSpacing: 3, x: 300, y: 672, w: 520, name: 'Series' }),
    tplText({ text: 'E. THORNWOOD', font: 'Marcellus', size: 20, weight: 400, color: '#e7ddb5', letterSpacing: 5, x: 300, y: 818, w: 460, name: 'Author' }),
  ];
}

function recipeFront(): Layer[] {
  return [
    tplText({ text: 'THE SUNDAY', font: 'Fraunces', size: 50, weight: 600, color: '#3b2314', x: 300, y: 120, w: 520, name: 'Title 1' }),
    tplText({ text: 'TABLE', font: 'Fraunces', size: 50, weight: 600, color: '#b45309', x: 300, y: 184, w: 520, name: 'Title 2' }),
    tplText({ text: '120 family recipes from three generations', font: 'Lora', size: 18, weight: 400, italic: true, color: '#7c5a3a', x: 300, y: 238, w: 460, name: 'Tagline' }),
    tplText({ text: 'COOK · SHARE · GATHER', font: 'Bebas Neue', size: 20, weight: 400, color: '#b45309', letterSpacing: 4, curve: 100, x: 300, y: 330, w: 320, name: 'Arc text' }),
    tplShape('ring', { x: 300, y: 540, w: 360, h: 360, fill: 'transparent', stroke: '#b45309', strokeWidth: 2, name: 'Plate ring' }),
    tplShape('ring', { x: 300, y: 540, w: 300, h: 300, fill: 'transparent', stroke: '#e2d3b3', strokeWidth: 1, name: 'Plate inner' }),
    tplIcon('utensils', { x: 300, y: 540, w: 90, h: 90, stroke: '#b45309', strokeWidth: 1.5, name: 'Utensils' }),
    tplText({ text: 'MARGOT LEE', font: 'Oswald', size: 20, weight: 500, color: '#3b2314', letterSpacing: 6, x: 300, y: 836, w: 440, name: 'Author' }),
  ];
}

/**
 * Full-wrap cover builder — one canvas = BACK | SPINE | FRONT.
 * The back panel ships with blurb + author bio + real ISBN barcode + publisher
 * line; the spine carries a top-to-bottom rotated title and author; the front
 * panel is the exact same art as the matching front-only template.
 */
function wrapCover(cfg: {
  bg: string; accent: string; ink: string; sub: string;
  title: string; author: string; blurb: string; authorNote: string;
  front: Layer[]; width?: number; height?: number; spineW?: number; isbn?: string;
}): DesignDoc {
  const W = cfg.width ?? 1275;
  const H = cfg.height ?? 900;
  const SP = cfg.spineW ?? 75;
  const backW = (W - SP) / 2;
  const frontX = backW + SP;
  const backCx = backW / 2;
  const spineCx = backW + SP / 2;
  const textW = backW - 96;
  const layers: Layer[] = [
    // ── BACK panel ──
    tplText({ text: cfg.blurb, font: 'Lora', size: 15, weight: 400, color: cfg.sub, align: 'left', x: backCx, y: 140, w: textW, lineHeight: 1.55, name: 'Back blurb' }),
    tplShape('line', { x: backCx - textW / 2, y: 268, w: 56, h: 2, fill: 'transparent', stroke: cfg.accent, strokeWidth: 2, name: 'Back rule' }),
    tplText({ text: 'ABOUT THE AUTHOR', font: 'Inter', size: 10, weight: 700, color: cfg.accent, letterSpacing: 3, align: 'left', x: backCx, y: 298, w: textW, name: 'Back heading' }),
    tplText({ text: cfg.authorNote, font: 'Lora', size: 13, weight: 400, color: cfg.sub, align: 'left', x: backCx, y: 328, w: textW, lineHeight: 1.55, name: 'Author bio' }),
    makeBarcodeLayer({ x: backCx - 70, y: H - 118, w: 196, h: 72, bcid: 'ean13', data: cfg.isbn ?? '9783161484100', barHeight: 11, barColor: cfg.ink, textColor: cfg.ink, name: 'ISBN barcode' }),
    tplText({ text: 'QRENDLESS PRESS', font: 'Inter', size: 9, weight: 600, color: cfg.sub, letterSpacing: 2, x: backCx + 150, y: H - 104, w: 160, name: 'Publisher' }),
    // ── SPINE (title reads top → bottom, US trade convention) ──
    makeTextLayer({ text: cfg.title, font: 'Bebas Neue', size: 26, weight: 400, color: cfg.ink, letterSpacing: 3, x: spineCx, y: H / 2 - 110, w: Math.round(H * 0.62), name: 'Spine title', rotation: 90 }),
    makeTextLayer({ text: cfg.author, font: 'Inter', size: 11, weight: 700, color: cfg.sub, letterSpacing: 3, x: spineCx, y: H / 2 + 230, w: 220, name: 'Spine author', rotation: 90 }),
    // ── FRONT panel — same art as the front-only template ──
    ...shiftLayers(cfg.front, frontX),
  ];
  return tplDoc(cfg.bg, W, H, layers, { spineW: SP });
}

/**
 * Premium, fully-graphic starter designs in 8 categories — label-first:
 * shipping labels, thermal rolls, product & bottle labels, tags & stickers,
 * plus front covers, full-wrap covers, business prints and posters/social.
 * Every card in the Templates panel is a live mini render of the real design.
 */
export const TEMPLATES: TemplateDef[] = [
  // ── Book covers (front) ──────────────────────────────────────────────────
  {
    id: 'noir-book',
    label: 'Noir Classic',
    blurb: 'Ink & gold novel cover',
    cat: 'Book covers',
    make: () => tplDoc('#15141a', 600, 900, noirFront()),
  },
  {
    id: 'pop-book',
    label: 'Pop Modern',
    blurb: 'Bold dome travel memoir',
    cat: 'Book covers',
    make: () => tplDoc('#f4efe4', 600, 900, popFront()),
  },
  {
    id: 'sunrise-book',
    label: 'Sunrise Arc',
    blurb: 'Desert sunrise literary cover',
    cat: 'Book covers',
    make: () => tplDoc('#fdf6ea', 600, 900, sunriseFront()),
  },
  {
    id: 'minimal-book',
    label: 'Minimal Serif',
    blurb: 'Quiet ivory poetry cover',
    cat: 'Book covers',
    make: () => tplDoc('#faf8f3', 600, 900, minimalFront()),
  },
  {
    id: 'kids-book',
    label: 'Kids Adventure',
    blurb: 'Playful illustrated cover',
    cat: 'Book covers',
    make: () => tplDoc('#e7f6f2', 600, 900, kidsFront()),
  },
  {
    id: 'midnight-book',
    label: 'Midnight Thriller',
    blurb: 'Moonlit crime novel cover',
    cat: 'Book covers',
    make: () => tplDoc('#101014', 600, 900, midnightFront()),
  },
  {
    id: 'vogue-book',
    label: 'Ember Editorial',
    blurb: 'Gradient art-essay cover',
    cat: 'Book covers',
    make: () => tplDoc('#7c2d12', 600, 900, vogueFront(), { bgGradient: { from: '#c2502e', to: '#431407', angle: 160 } }),
  },
  {
    id: 'botanical-book',
    label: 'Botanical Frame',
    blurb: 'Leaf-corner garden book',
    cat: 'Book covers',
    make: () => tplDoc('#f7f4ec', 600, 900, botanicalFront()),
  },
  {
    id: 'neon-orbit-book',
    label: 'Neon Orbit',
    blurb: 'Sci-fi rings on deep space',
    cat: 'Book covers',
    make: () => tplDoc('#0a0a0b', 600, 900, neonFront()),
  },
  {
    id: 'retro-wave-book',
    label: 'Retro Sunset',
    blurb: 'Striped sun valley novel',
    cat: 'Book covers',
    make: () => tplDoc('#fdefd8', 600, 900, retroFront()),
  },
  {
    id: 'playtime-book',
    label: 'Playtime Bright',
    blurb: 'Bubbly kids picture book',
    cat: 'Book covers',
    make: () => tplDoc('#fef3c7', 600, 900, playtimeFront()),
  },
  {
    id: 'nonfiction-book',
    label: 'Modern Nonfiction',
    blurb: 'Bold business cover',
    cat: 'Book covers',
    make: () => tplDoc('#ffffff', 600, 900, nonficFront()),
  },
  {
    id: 'fantasy-book',
    label: 'Fantasy Crest',
    blurb: 'Emberwood epic cover',
    cat: 'Book covers',
    make: () => tplDoc('#1a2e1a', 600, 900, fantasyFront()),
  },
  {
    id: 'recipe-book',
    label: 'Kitchen Classic',
    blurb: 'Warm cookbook cover',
    cat: 'Book covers',
    make: () => tplDoc('#fff8ec', 600, 900, recipeFront()),
  },

  // ── FULL WRAP covers — back + spine + front on one canvas ────────────────
  {
    id: 'wrap-noir',
    label: 'Noir Classic — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#15141a', accent: '#c9a227', ink: '#e0b64f', sub: '#b9b3a4',
        title: 'THE SILENT DEEP', author: 'A. M. BLACKWOOD',
        blurb: 'A cartographer vanishes beneath the ice, leaving a map that should not exist. Inspector Hale follows it down — past drowned villages, sunken churches and a light that moves against the tide.',
        authorNote: 'A. M. Blackwood writes cold, careful mysteries from a harbour town in the north. The Silent Deep is the first Inspector Hale novel.',
        front: noirFront(),
      }),
  },
  {
    id: 'wrap-pop',
    label: 'Wild Coast — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#f4efe4', accent: '#0f766e', ink: '#1c1917', sub: '#37342c',
        title: 'WILD COAST', author: 'MARINA VOSS',
        blurb: 'Three hundred miles of shoreline, one small boat, and every kind of weather. Marina Voss rows the wild coast alone — and writes it all down as it happens.',
        authorNote: 'Marina Voss has rowed, sailed and walked the coast for twenty years. Wild Coast is her first book.',
        front: popFront(),
      }),
  },
  {
    id: 'wrap-sunrise',
    label: 'Golden Hour — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#fdf6ea', accent: '#c2502e', ink: '#3d2314', sub: '#7c5a3a',
        title: 'GOLDEN HOUR', author: 'ROSANNA VEGA',
        blurb: 'In the high desert the rain forgot, a young surveyor maps a town that keeps moving. Golden Hour is a novel of heat, dust and the families who hold a place together.',
        authorNote: 'Rosanna Vega grew up between two deserts and writes about the people who stay.',
        front: sunriseFront(),
      }),
  },
  {
    id: 'wrap-minimal',
    label: 'Minimal Serif — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#faf8f3', accent: '#1c1917', ink: '#1c1917', sub: '#57534e',
        title: 'NERUDA\u2019S GARDEN', author: 'PABLO MIRANDA',
        blurb: 'Ten years of poems, gathered at last: the garden years. Neruda\u2019s Garden collects the quiet, exact work Pablo Miranda published between 1994 and 2004.',
        authorNote: 'Pablo Miranda taught letterpress for thirty years. He still sets every title by hand.',
        front: minimalFront(),
      }),
  },
  {
    id: 'wrap-kids',
    label: 'Kids Adventure — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#e7f6f2', accent: '#0f766e', ink: '#1c1917', sub: '#44403c',
        title: 'PIPPA THE BRAVE', author: 'L. HOLLOWAY',
        blurb: 'Pippa is small, the night is big, and the dragon under the stairs is NOT scary. (Probably.) A read-aloud adventure about being brave first and frightened later.',
        authorNote: 'L. Holloway writes bedtime stories that parents secretly enjoy too. Illustrations throughout.',
        front: kidsFront(),
      }),
  },
  {
    id: 'wrap-midnight',
    label: 'Midnight Thriller — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#101014', accent: '#c8b26a', ink: '#f5f0e6', sub: '#a1a1aa',
        title: 'THE LAST COLD LIGHT', author: 'R. NIGHT',
        blurb: 'A body on the frozen lake, a town that remembers nothing, and one detective who cannot stop looking. The Last Cold Light begins the Marrow Bay series.',
        authorNote: 'R. Night writes slow-burn northern crime. Marrow Bay is entirely fictional — the cold is not.',
        front: midnightFront(),
      }),
  },
  {
    id: 'wrap-botanical',
    label: 'Botanical — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#f7f4ec', accent: '#3f6212', ink: '#1c1917', sub: '#57534e',
        title: 'THE QUIET GREENHOUSE', author: 'E. MARSH',
        blurb: 'One glass house, four seasons, and everything E. Marsh learned growing things that refuse to hurry. Field notes, planting lists and small catastrophes included.',
        authorNote: 'E. Marsh keeps a greenhouse, a notebook and a firm belief that seeds know best.',
        front: botanicalFront(),
      }),
  },
  {
    id: 'wrap-neon',
    label: 'Neon Orbit — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#0a0a0b', accent: '#22c55e', ink: '#fafafa', sub: '#52525b',
        title: 'ORBITAL', author: 'NOVA ARLINGTON',
        blurb: 'The station wakes with no crew and one new passenger. Orbital is a locked-room mystery the size of a planet — and the door is open.',
        authorNote: 'Nova Arlington writes science fiction with airlocks, questions and very few answers.',
        front: neonFront(),
      }),
  },
  {
    id: 'wrap-retro',
    label: 'Retro Sunset — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#fdefd8', accent: '#ea580c', ink: '#431407', sub: '#7c2d12',
        title: 'SUNSET VALLEY', author: 'M. RIVERA',
        blurb: 'Summer, 1977. One valley, two drive-ins and a boy with a stolen camera. Sunset Valley is a coming-of-age story shot entirely in golden light.',
        authorNote: 'M. Rivera collects 8mm film and small-town stories. This one is for the valley.',
        front: retroFront(),
      }),
  },
  {
    id: 'wrap-nonfic',
    label: 'Modern Nonfiction — Wrap',
    blurb: 'Full wrap: front + spine + back',
    cat: 'Full wrap covers',
    make: () =>
      wrapCover({
        bg: '#ffffff', accent: '#ea580c', ink: '#111111', sub: '#44403c',
        title: 'THE FOCUS ADVANTAGE', author: 'DANIEL KROE',
        blurb: 'Deep work beats busy work. After interviewing one hundred makers, founders and artists, Daniel Kroe maps the small daily systems that make attention possible.',
        authorNote: 'Daniel Kroe writes about work that lasts. The workbook edition includes thirty focused-week plans.',
        front: nonficFront(),
      }),
  },

  // ── Labels & tags ────────────────────────────────────────────────────────
  {
    id: 'coffee-label',
    label: 'Coffee Round Label',
    blurb: 'Dark roast craft roastery',
    cat: 'Labels & tags',
    make: () => tplDoc('#f6f1e7', 420, 420, [
      tplShape('ellipse', { x: 210, y: 210, w: 402, h: 402, fill: '#3f2a1d', name: 'Disc' }),
      tplShape('ring', { x: 210, y: 210, w: 352, h: 352, fill: 'transparent', stroke: '#d4a24e', strokeWidth: 1.5, name: 'Ring' }),
      tplText({ text: 'SMALL BATCH ROASTERY', font: 'Bebas Neue', size: 22, weight: 400, color: '#f2e5cf', curve: 100, x: 210, y: 96, w: 330, name: 'Arc top' }),
      tplText({ text: 'MIDNIGHT OIL', font: 'Playfair Display', size: 32, weight: 700, color: '#f2e5cf', x: 210, y: 200, w: 300, name: 'Brand' }),
      tplShape('line', { x: 210, y: 236, w: 90, h: 1.5, fill: 'transparent', stroke: '#d4a24e', strokeWidth: 1, name: 'Rule' }),
      tplText({ text: 'DARK ROAST \u00b7 250 g', font: 'Inter', size: 12, weight: 500, color: '#d4a24e', letterSpacing: 3, x: 210, y: 258, w: 260, name: 'Detail' }),
      tplText({ text: 'FRESHLY ROASTED EVERY WEEK', font: 'Bebas Neue', size: 17, weight: 400, color: '#f2e5cf', curve: -100, x: 210, y: 330, w: 330, name: 'Arc bottom' }),
    ]),
  },
  {
    id: 'oil-label',
    label: 'Product Label 4\u00d72"',
    blurb: 'Bottle label + Code 128',
    cat: 'Labels & tags',
    make: () => tplDoc('#ffffff', 400, 200, [
      tplShape('rect', { x: 70, y: 100, w: 140, h: 200, fill: '#0f766e', name: 'Brand block' }),
      tplText({ text: 'VERDE', font: 'Anton', size: 30, weight: 400, color: '#ffffff', x: 70, y: 72, w: 130, name: 'Brand' }),
      tplText({ text: 'OLIVE OIL', font: 'Josefin Sans', size: 15, weight: 600, color: '#a7e8df', letterSpacing: 4, x: 70, y: 106, w: 130, name: 'Product' }),
      tplText({ text: 'EXTRA VIRGIN', font: 'Inter', size: 10, weight: 500, color: '#cfe9e4', letterSpacing: 3, x: 70, y: 132, w: 130, name: 'Grade' }),
      tplText({ text: 'Cold pressed \u00b7 first harvest\nNet 250 ml', font: 'Inter', size: 11, weight: 400, color: '#374151', align: 'left', x: 270, y: 52, w: 230, name: 'Notes' }),
      tplShape('line', { x: 270, y: 88, w: 230, h: 1, fill: 'transparent', stroke: '#d6d3d1', strokeWidth: 1, name: 'Divider' }),
      makeBarcodeLayer({ x: 262, y: 142, w: 170, h: 66, bcid: 'code128', data: 'ABC-1234', barHeight: 8 }),
      makeQrLayer({ x: 352, y: 46, w: 44, h: 44 }),
    ]),
  },
  {
    id: 'shipping-label',
    label: 'Shipping Label 4\u00d76"',
    blurb: 'Priority ship-to + Code 128',
    cat: 'Labels & tags',
    make: () => tplDoc('#ffffff', 400, 600, [
      tplShape('rect', { x: 200, y: 44, w: 400, h: 76, fill: '#111827', name: 'Header band' }),
      tplText({ text: 'PRIORITY SHIPPING', font: 'Oswald', size: 22, weight: 500, color: '#ffffff', letterSpacing: 5, x: 200, y: 44, w: 380, name: 'Header' }),
      tplText({ text: 'SHIP TO', font: 'Oswald', size: 15, weight: 600, color: '#111827', letterSpacing: 3, align: 'left', x: 200, y: 152, w: 340, name: 'Ship to' }),
      tplText({ text: 'John Doe\n123 Market Street\nSpringfield, IL 62704\nUnited States', font: 'Lora', size: 17, weight: 400, color: '#1f2937', align: 'left', x: 200, y: 226, w: 340, lineHeight: 1.5, name: 'Address' }),
      tplShape('line', { x: 200, y: 320, w: 340, h: 1, fill: 'transparent', stroke: '#9ca3af', strokeWidth: 1, name: 'Divider' }),
      makeBarcodeLayer({ x: 200, y: 404, w: 330, h: 92, bcid: 'code128', data: 'SHIP-2024-00187', barHeight: 12 }),
      makeQrLayer({ x: 200, y: 514, w: 106, h: 106 }),
      tplText({ text: 'FRAGILE \u2014 HANDLE WITH CARE', font: 'Inter', size: 11, weight: 700, color: '#dc2626', letterSpacing: 2, x: 200, y: 586, w: 340, name: 'Notice' }),
    ]),
  },
  {
    id: 'candle-label',
    label: 'Botanical Round',
    blurb: 'Sage soy candle label',
    cat: 'Labels & tags',
    make: () => tplDoc('#f4f2ec', 420, 420, [
      tplShape('ellipse', { x: 210, y: 210, w: 396, h: 396, fill: '#8a9b7c', name: 'Disc' }),
      tplShape('ring', { x: 210, y: 210, w: 344, h: 344, fill: 'transparent', stroke: '#f4f2ec', strokeWidth: 1, name: 'Ring' }),
      tplText({ text: 'BOTANICALS & WAX', font: 'Josefin Sans', size: 18, weight: 600, color: '#f4f2ec', letterSpacing: 2, curve: 100, x: 210, y: 98, w: 300, name: 'Arc top' }),
      tplIcon('leaf', { x: 210, y: 188, w: 40, h: 40, stroke: '#f4f2ec', strokeWidth: 1.5, name: 'Leaf' }),
      tplText({ text: 'FERN & FIG', font: 'Marcellus', size: 30, weight: 400, color: '#f4f2ec', letterSpacing: 3, x: 210, y: 248, w: 280, name: 'Brand' }),
      tplText({ text: 'SOY CANDLE \u00b7 180 g', font: 'Josefin Sans', size: 12, weight: 500, color: '#e3e7db', letterSpacing: 3, x: 210, y: 280, w: 260, name: 'Detail' }),
      tplText({ text: 'HAND POURED IN KENT', font: 'Josefin Sans', size: 13, weight: 500, color: '#f4f2ec', curve: -100, x: 210, y: 344, w: 300, name: 'Arc bottom' }),
    ]),
  },
  {
    id: 'price-tag',
    label: 'Price Tag 2\u00d71.25"',
    blurb: 'Red retail tag + EAN-13',
    cat: 'Labels & tags',
    make: () => tplDoc('#b91c1c', 200, 125, [
      tplShape('ring', { x: 16, y: 18, w: 16, h: 16, fill: 'transparent', stroke: '#fecaca', strokeWidth: 3, name: 'Hole' }),
      tplText({ text: 'HANDMADE SOAP', font: 'Inter', size: 11, weight: 600, color: '#fecaca', letterSpacing: 2, x: 110, y: 26, w: 160, name: 'Item' }),
      tplText({ text: '$4.99', font: 'Archivo Black', size: 30, weight: 400, color: '#ffffff', x: 110, y: 62, w: 160, name: 'Price' }),
      tplShape('rect', { x: 110, y: 97, w: 160, h: 44, fill: '#ffffff', radius: 6, name: 'Barcode patch' }),
      makeBarcodeLayer({ x: 110, y: 97, w: 140, h: 38, bcid: 'ean13', data: '123456789012', barHeight: 5, showText: false }),
    ]),
  },
  {
    id: 'thermal-4x6',
    label: 'Thermal Shipping 4\u00d76"',
    blurb: 'Roll label + Code 128',
    cat: 'Roll & thermal',
    make: () => tplDoc('#ffffff', 394, 591, [
      tplShape('rect', { x: 197, y: 56, w: 394, h: 68, fill: '#111827', name: 'Header band' }),
      tplText({ text: 'THERMAL SHIPPING', font: 'Oswald', size: 20, weight: 500, color: '#ffffff', letterSpacing: 4, x: 197, y: 56, w: 380, name: 'Header' }),
      tplText({ text: 'SHIP TO', font: 'Oswald', size: 13, weight: 600, color: '#111827', letterSpacing: 3, align: 'left', x: 197, y: 148, w: 340, name: 'Ship to' }),
      tplText({ text: 'John Doe\n123 Market Street\nSpringfield, IL 62704\nUnited States', font: 'Lora', size: 16, weight: 400, color: '#1f2937', align: 'left', x: 197, y: 214, w: 340, lineHeight: 1.5, name: 'Address' }),
      tplShape('line', { x: 197, y: 318, w: 340, h: 1, fill: 'transparent', stroke: '#9ca3af', strokeWidth: 1, name: 'Divider' }),
      makeBarcodeLayer({ x: 197, y: 386, w: 330, h: 92, bcid: 'code128', data: 'SHIP-2026-00219', barHeight: 12 }),
      makeQrLayer({ x: 197, y: 496, w: 88, h: 88 }),
      tplText({ text: 'FRAGILE \u2014 HANDLE WITH CARE', font: 'Inter', size: 11, weight: 700, color: '#dc2626', letterSpacing: 2, x: 197, y: 576, w: 340, name: 'Notice' }),
    ]),
  },
  {
    id: 'thermal-58x40',
    label: 'Thermal 58\u00d740mm',
    blurb: 'Mini roll + EAN-13',
    cat: 'Roll & thermal',
    make: () => tplDoc('#ffffff', 229, 158, [
      tplText({ text: 'GENERAL MART', font: 'Oswald', size: 14, weight: 500, color: '#111827', letterSpacing: 1, x: 114, y: 22, w: 190, name: 'Store' }),
      tplText({ text: 'TEA BAGS 25 PK', font: 'Inter', size: 9, weight: 500, color: '#374151', x: 114, y: 44, w: 190, name: 'Item' }),
      tplText({ text: '$3.49', font: 'Archivo Black', size: 16, weight: 400, color: '#b91c1c', x: 114, y: 64, w: 190, name: 'Price' }),
      makeBarcodeLayer({ x: 114, y: 108, w: 180, h: 44, bcid: 'ean13', data: '5901234123457', barHeight: 6 }),
    ]),
  },
  {
    id: 'address-4x2',
    label: 'Address 4\u00d72"',
    blurb: 'From / To + tracking QR',
    cat: 'Shipping labels',
    make: () => tplDoc('#ffffff', 400, 200, [
      tplText({ text: 'FROM', font: 'Inter', size: 9, weight: 700, color: '#6b7280', letterSpacing: 2, align: 'left', x: 130, y: 40, w: 220, name: 'From label' }),
      tplText({ text: 'Studio QRE \u00b7 12 Elm Street \u00b7 Springfield, IL 62704', font: 'Inter', size: 10, weight: 400, color: '#6b7280', align: 'left', x: 130, y: 58, w: 220, name: 'From' }),
      tplShape('line', { x: 130, y: 78, w: 220, h: 1, fill: 'transparent', stroke: '#d6d3d1', strokeWidth: 1, name: 'Rule' }),
      tplText({ text: 'TO', font: 'Inter', size: 9, weight: 700, color: '#111827', letterSpacing: 2, align: 'left', x: 130, y: 92, w: 220, name: 'To label' }),
      tplText({ text: 'Jane Doe\n456 Maple Avenue\nPortland, OR 97201', font: 'Inter', size: 13, weight: 500, color: '#111827', align: 'left', x: 130, y: 116, w: 220, lineHeight: 1.4, name: 'To' }),
      makeQrLayer({ x: 368, y: 24, w: 48, h: 48, dark: '#111827', light: '#ffffff', name: 'Tracking QR' }),
    ]),
  },
  {
    id: 'fragile-4x3',
    label: 'Fragile 4\u00d73"',
    blurb: 'Handle-with-care + box code',
    cat: 'Shipping labels',
    make: () => tplDoc('#fef2f2', 400, 300, [
      tplShape('rect', { x: 200, y: 76, w: 400, h: 60, fill: '#dc2626', name: 'Band' }),
      tplText({ text: 'FRAGILE', font: 'Anton', size: 34, weight: 400, color: '#ffffff', letterSpacing: 6, x: 200, y: 76, w: 380, name: 'Title' }),
      tplText({ text: 'HANDLE WITH CARE \u00b7 THIS SIDE UP', font: 'Inter', size: 12, weight: 600, color: '#7f1d1d', letterSpacing: 2, x: 200, y: 132, w: 380, name: 'Notice' }),
      makeBarcodeLayer({ x: 200, y: 196, w: 220, h: 70, bcid: 'code128', data: 'BOX-0417', barHeight: 9, name: 'Box barcode' }),
      makeQrLayer({ x: 352, y: 198, w: 76, h: 76, dark: '#7f1d1d', light: '#fef2f2', name: 'Contents QR' }),
    ]),
  },
  {
    id: 'upc-4x2',
    label: 'UPC Product 4\u00d72"',
    blurb: 'White retail + UPC-A',
    cat: 'Product labels',
    make: () => tplDoc('#ffffff', 400, 200, [
      tplText({ text: 'ACME GOODS', font: 'Oswald', size: 16, weight: 500, color: '#111827', letterSpacing: 2, x: 130, y: 40, w: 220, name: 'Brand' }),
      tplText({ text: 'CERAMIC MUG \u00b7 350 ML', font: 'Inter', size: 10, weight: 500, color: '#6b7280', x: 130, y: 62, w: 220, name: 'Item' }),
      makeBarcodeLayer({ x: 130, y: 116, w: 240, h: 90, bcid: 'upca', data: '012345678905', barHeight: 11, name: 'UPC-A' }),
    ]),
  },
  {
    id: 'honey-jar',
    label: 'Honey Jar Round',
    blurb: 'Golden apiary lid label',
    cat: 'Product labels',
    make: () => tplDoc('#fffbeb', 420, 420, [
      tplShape('ellipse', { x: 210, y: 210, w: 400, h: 400, fill: '#b45309', name: 'Disc' }),
      tplShape('ring', { x: 210, y: 210, w: 348, h: 348, fill: 'transparent', stroke: '#fef3c7', strokeWidth: 1.5, name: 'Ring' }),
      tplText({ text: 'GOLDEN HIVE APIARY', font: 'Josefin Sans', size: 16, weight: 600, color: '#fef3c7', letterSpacing: 2, curve: 100, x: 210, y: 98, w: 300, name: 'Arc top' }),
      tplIcon('leaf', { x: 210, y: 178, w: 34, h: 34, stroke: '#fef3c7', strokeWidth: 1.5, name: 'Leaf' }),
      tplText({ text: 'RAW HONEY', font: 'Playfair Display', size: 30, weight: 700, color: '#fef3c7', x: 210, y: 224, w: 280, name: 'Brand' }),
      tplText({ text: 'WILDFLOWER \u00b7 350 g', font: 'Inter', size: 12, weight: 500, color: '#fde68a', letterSpacing: 3, x: 210, y: 258, w: 260, name: 'Detail' }),
      makeQrLayer({ x: 210, y: 306, w: 50, h: 50, dark: '#78350f', light: '#fef3c7', name: 'Hive QR' }),
      tplText({ text: 'SCAN FOR THE HIVE STORY', font: 'Josefin Sans', size: 11, weight: 500, color: '#fef3c7', curve: -100, x: 210, y: 362, w: 300, name: 'Arc bottom' }),
    ]),
  },
  {
    id: 'wine-bottle',
    label: 'Wine Bottle Label',
    blurb: 'Estate vintage + QR',
    cat: 'Product labels',
    make: () => tplDoc('#f8f5f0', 350, 460, [
      tplShape('ring', { x: 175, y: 230, w: 318, h: 428, fill: 'transparent', stroke: '#7c2d12', strokeWidth: 2, name: 'Border' }),
      tplText({ text: 'ESTATE BOTTLED', font: 'Josefin Sans', size: 12, weight: 600, color: '#9a3412', letterSpacing: 4, x: 175, y: 74, w: 240, name: 'Eyebrow' }),
      tplText({ text: 'VESPER', font: 'Playfair Display', size: 44, weight: 700, color: '#3b2314', x: 175, y: 130, w: 260, name: 'Brand' }),
      tplShape('line', { x: 175, y: 168, w: 80, h: 1.5, fill: 'transparent', stroke: '#b45309', strokeWidth: 1.5, name: 'Rule' }),
      tplText({ text: 'SANGIOVESE \u00b7 2021', font: 'Inter', size: 12, weight: 500, color: '#7c2d12', letterSpacing: 2, x: 175, y: 190, w: 240, name: 'Varietal' }),
      makeQrLayer({ x: 175, y: 260, w: 84, h: 84, dark: '#3b2314', light: '#f8f5f0', name: 'Vineyard QR' }),
      tplText({ text: 'SCAN FOR TASTING NOTES', font: 'Josefin Sans', size: 10, weight: 500, color: '#9a3412', letterSpacing: 2, x: 175, y: 318, w: 240, name: 'Scan hint' }),
      makeBarcodeLayer({ x: 175, y: 388, w: 180, h: 56, bcid: 'ean13', data: '801234567890', barHeight: 7, name: 'EAN-13' }),
    ]),
  },
  {
    id: 'wifi-qr',
    label: 'Wi-Fi QR Sticker',
    blurb: 'Guest network access',
    cat: 'Tags & discs',
    make: () => tplDoc('#1c1917', 300, 300, [
      tplText({ text: 'SCAN TO JOIN', font: 'Bebas Neue', size: 34, weight: 400, color: '#f5f5f4', letterSpacing: 4, x: 150, y: 52, w: 260, name: 'Title' }),
      tplShape('rect', { x: 150, y: 158, w: 180, h: 180, fill: '#f5f5f4', radius: 12, name: 'QR patch' }),
      makeQrLayer({ x: 150, y: 158, w: 156, h: 156, dark: '#1c1917', light: '#f5f5f4', name: 'Wi-Fi QR' }),
      tplText({ text: 'NETWORK: STUDIO-GUEST', font: 'Inter', size: 11, weight: 600, color: '#d6d3d1', x: 150, y: 258, w: 240, name: 'Network' }),
      tplText({ text: 'PASSWORD: brew2026', font: 'Inter', size: 11, weight: 400, color: '#a8a29e', x: 150, y: 276, w: 240, name: 'Password' }),
    ]),
  },
  {
    id: 'hang-tag',
    label: 'Hang Tag 2\u00d73.5"',
    blurb: 'Boutique tag + price',
    cat: 'Tags & discs',
    make: () => tplDoc('#f5f0e6', 200, 350, [
      tplShape('ring', { x: 100, y: 26, w: 14, h: 14, fill: 'transparent', stroke: '#92400e', strokeWidth: 3, name: 'Hole' }),
      tplShape('line', { x: 100, y: 44, w: 120, h: 1, fill: 'transparent', stroke: '#d6c9a8', strokeWidth: 1, name: 'Rule top' }),
      tplText({ text: 'ATELIER', font: 'Playfair Display', size: 24, weight: 700, color: '#432818', x: 100, y: 78, w: 160, name: 'Brand' }),
      tplText({ text: 'HAND FINISHED LINEN', font: 'Josefin Sans', size: 10, weight: 600, color: '#92400e', letterSpacing: 2, x: 100, y: 106, w: 160, name: 'Item' }),
      tplText({ text: '$24', font: 'Archivo Black', size: 30, weight: 400, color: '#432818', x: 100, y: 146, w: 160, name: 'Price' }),
      makeQrLayer({ x: 100, y: 220, w: 96, h: 96, dark: '#432818', light: '#f5f0e6', name: 'Care QR' }),
      tplText({ text: 'SCAN FOR CARE GUIDE', font: 'Josefin Sans', size: 9, weight: 500, color: '#92400e', letterSpacing: 1, x: 100, y: 292, w: 160, name: 'Scan hint' }),
      makeBarcodeLayer({ x: 100, y: 322, w: 130, h: 34, bcid: 'ean13', data: '123456789012', barHeight: 4, showText: false, name: 'EAN-13' }),
    ]),
  },
  {
    id: 'asset-tag',
    label: 'Asset / Inventory Tag',
    blurb: 'Code 39 asset ID + QR',
    cat: 'Tags & discs',
    make: () => tplDoc('#ffffff', 400, 200, [
      tplShape('rect', { x: 200, y: 20, w: 400, h: 40, fill: '#064e3b', name: 'Header' }),
      tplText({ text: 'ASSET TAG', font: 'Oswald', size: 15, weight: 500, color: '#ffffff', letterSpacing: 4, x: 200, y: 20, w: 380, name: 'Header text' }),
      tplText({ text: 'PROPERTY OF NORTHWIND LTD', font: 'Inter', size: 9, weight: 600, color: '#374151', letterSpacing: 1, x: 130, y: 62, w: 220, name: 'Owner' }),
      tplText({ text: 'ASSET ID', font: 'Inter', size: 8, weight: 700, color: '#9ca3af', letterSpacing: 2, align: 'left', x: 130, y: 84, w: 200, name: 'Id label' }),
      tplText({ text: 'NW-2026-00841', font: 'Oswald', size: 16, weight: 500, color: '#111827', align: 'left', x: 130, y: 100, w: 200, name: 'Asset ID' }),
      makeBarcodeLayer({ x: 130, y: 150, w: 210, h: 64, bcid: 'code39', data: 'NW202600841', barHeight: 8, name: 'Code 39' }),
      makeQrLayer({ x: 354, y: 100, w: 64, h: 64, dark: '#064e3b', light: '#ffffff', name: 'Lookup QR' }),
    ]),
  },

  // ── Business ─────────────────────────────────────────────────────────────
  {
    id: 'biz-card',
    label: 'Business Card',
    blurb: 'Charcoal + gold accent',
    cat: 'Business',
    make: () => tplDoc('#1c2025', 350, 200, [
      tplShape('rect', { x: 26, y: 100, w: 7, h: 200, fill: '#c9a227', name: 'Accent' }),
      tplText({ text: 'JANE DOE', font: 'Playfair Display', size: 26, weight: 600, color: '#f5f2ea', align: 'left', x: 156, y: 58, w: 220, name: 'Name' }),
      tplText({ text: 'FOUNDER & CREATIVE DIRECTOR', font: 'Inter', size: 9, weight: 600, color: '#c9a227', letterSpacing: 2, align: 'left', x: 156, y: 96, w: 220, name: 'Title' }),
      tplText({ text: 'jane@studio.co\n+1 555 010 2030 \u00b7 studio.co', font: 'Inter', size: 11, weight: 400, color: '#b7c0c9', align: 'left', x: 156, y: 142, w: 220, lineHeight: 1.5, name: 'Contact' }),
      tplShape('rect', { x: 298, y: 64, w: 66, h: 66, fill: '#f5f2ea', radius: 8, name: 'QR patch' }),
      makeQrLayer({ x: 298, y: 64, w: 54, h: 54, dark: '#1c2025', light: '#f5f2ea' }),
    ]),
  },
  {
    id: 'bookmark',
    label: 'Bookmark 2\u00d77"',
    blurb: 'Forest green reader marker',
    cat: 'Business',
    make: () => tplDoc('#14532d', 200, 700, [
      tplShape('ring', { x: 100, y: 104, w: 120, h: 120, fill: 'transparent', stroke: '#fef3c7', strokeWidth: 1.5, name: 'Emblem ring' }),
      tplIcon('leaf', { x: 100, y: 104, w: 58, h: 58, stroke: '#fef3c7', strokeWidth: 1.5, name: 'Leaf' }),
      tplText({ text: 'READ MORE', font: 'Bebas Neue', size: 38, weight: 400, color: '#fef3c7', x: 100, y: 264, w: 170, name: 'Title' }),
      tplText({ text: 'One chapter\na day keeps\nthe mind wild.', font: 'Caveat', size: 27, weight: 500, color: '#d9f99d', x: 100, y: 376, w: 160, lineHeight: 1.3, name: 'Quote' }),
      tplShape('line', { x: 100, y: 470, w: 64, h: 1.5, fill: 'transparent', stroke: '#fef3c7', strokeWidth: 1.5, name: 'Rule' }),
      tplShape('rect', { x: 100, y: 548, w: 132, h: 132, fill: '#fef3c7', radius: 10, name: 'QR patch' }),
      makeQrLayer({ x: 100, y: 548, w: 108, h: 108, dark: '#14532d', light: '#fef3c7' }),
      tplText({ text: 'qrendless.pro', font: 'Inter', size: 11, weight: 500, color: '#a7f3d0', letterSpacing: 2, x: 100, y: 666, w: 170, name: 'Site' }),
    ]),
  },

  // ── Posters & social ─────────────────────────────────────────────────────
  {
    id: 'sale-poster',
    label: 'Sale Poster A4',
    blurb: 'Mega sale with QR',
    cat: 'Posters & social',
    make: () => tplDoc('#111111', 794, 1123, [
      tplShape('rect', { x: 397, y: 150, w: 794, h: 96, fill: '#facc15', name: 'Top band' }),
      tplText({ text: 'MEGA SALE', font: 'Anton', size: 72, weight: 400, color: '#111111', x: 397, y: 150, w: 740, name: 'Title' }),
      tplText({ text: 'EVERYTHING MUST GO', font: 'Oswald', size: 26, weight: 500, color: '#ffffff', letterSpacing: 6, x: 397, y: 292, w: 700, name: 'Sub' }),
      tplText({ text: 'UP TO 70% OFF', font: 'Anton', size: 104, weight: 400, color: '#facc15', x: 397, y: 424, w: 740, name: 'Offer' }),
      tplShape('star5', { x: 96, y: 252, w: 110, h: 110, fill: '#facc15', name: 'Star left' }),
      tplShape('star5', { x: 700, y: 252, w: 110, h: 110, fill: '#facc15', name: 'Star right' }),
      tplShape('rect', { x: 397, y: 642, w: 290, h: 290, fill: '#ffffff', radius: 16, name: 'QR patch' }),
      makeQrLayer({ x: 397, y: 642, w: 230, h: 230, dark: '#111111', light: '#ffffff' }),
      tplText({ text: 'SCAN FOR TODAY\u2019S DEALS', font: 'Space Grotesk', size: 22, weight: 600, color: '#facc15', letterSpacing: 4, x: 397, y: 794, w: 620, name: 'Scan hint' }),
      tplText({ text: 'JUNE 1 \u2014 JUNE 30 \u00b7 STOREWIDE', font: 'DM Sans', size: 22, weight: 500, color: '#e5e5e5', letterSpacing: 2, x: 397, y: 922, w: 700, name: 'Dates' }),
      tplShape('rect', { x: 397, y: 1088, w: 794, h: 70, fill: '#facc15', name: 'Bottom band' }),
      tplText({ text: '123 MARKET STREET \u00b7 OPEN 7 DAYS', font: 'Inter', size: 15, weight: 600, color: '#111111', letterSpacing: 2, x: 397, y: 1088, w: 740, name: 'Address' }),
    ]),
  },
  {
    id: 'launch-story',
    label: 'Launch Story 9:16',
    blurb: 'Tech product drop story',
    cat: 'Posters & social',
    make: () => tplDoc('#0b0a09', 1080, 1920, [
      tplShape('ring', { x: 540, y: 640, w: 700, h: 700, fill: 'transparent', stroke: '#173f38', strokeWidth: 1.5, name: 'Halo outer' }),
      tplShape('ring', { x: 540, y: 640, w: 540, h: 540, fill: 'transparent', stroke: '#10b981', strokeWidth: 1, name: 'Halo' }),
      tplShape('rect', { x: 540, y: 520, w: 300, h: 64, fill: '#10b981', radius: 32, name: 'Chip' }),
      tplText({ text: 'INTRODUCING', font: 'Space Grotesk', size: 24, weight: 700, color: '#052e26', letterSpacing: 6, x: 540, y: 520, w: 280, name: 'Chip label' }),
      tplText({ text: 'AURA ONE', font: 'Bebas Neue', size: 180, weight: 400, color: '#fafaf9', x: 540, y: 742, w: 920, name: 'Title' }),
      tplText({ text: 'Silence, engineered. 40-hour battery, adaptive ANC, USB-C.', font: 'Space Grotesk', size: 38, weight: 400, color: '#a8a29e', x: 540, y: 954, w: 840, name: 'Blurb' }),
      tplText({ text: '40h BATTERY \u00b7 ADAPTIVE ANC \u00b7 USB-C', font: 'Space Grotesk', size: 24, weight: 500, color: '#10b981', letterSpacing: 2, x: 540, y: 1082, w: 880, name: 'Specs' }),
      tplShape('rect', { x: 540, y: 1330, w: 300, h: 300, fill: '#ffffff', radius: 28, name: 'QR patch' }),
      makeQrLayer({ x: 540, y: 1330, w: 236, h: 236, dark: '#0b0a09', light: '#ffffff' }),
      tplText({ text: 'SCAN TO PRE-ORDER', font: 'Space Grotesk', size: 26, weight: 600, color: '#fafaf9', letterSpacing: 6, x: 540, y: 1564, w: 700, name: 'Scan hint' }),
      tplText({ text: '$129 \u2014 SHIPS OCTOBER', font: 'Anton', size: 54, weight: 400, color: '#10b981', x: 540, y: 1742, w: 800, name: 'Price' }),
    ]),
  },
  {
    id: 'cafe-post',
    label: 'Caf\u00e9 Promo 1:1',
    blurb: 'Grand opening circular promo',
    cat: 'Posters & social',
    make: () => tplDoc('#201a16', 1080, 1080, [
      tplText({ text: 'GRAND OPENING', font: 'Oswald', size: 30, weight: 500, color: '#e9dcc3', letterSpacing: 9, x: 540, y: 76, w: 760, name: 'Eyebrow' }),
      tplShape('ellipse', { x: 540, y: 520, w: 790, h: 790, fill: '#f2e7d5', name: 'Disc' }),
      tplShape('ring', { x: 540, y: 520, w: 860, h: 860, fill: 'transparent', stroke: '#b45309', strokeWidth: 3, name: 'Ring' }),
      tplText({ text: 'BREW & BITE', font: 'Playfair Display', size: 76, weight: 700, color: '#3b2314', x: 540, y: 400, w: 720, name: 'Title' }),
      tplShape('line', { x: 540, y: 472, w: 140, h: 2.5, fill: 'transparent', stroke: '#b45309', strokeWidth: 2.5, name: 'Rule' }),
      tplText({ text: 'coffee \u00b7 pastry \u00b7 brunch', font: 'Lora', size: 31, weight: 400, italic: true, color: '#6b4a2e', x: 540, y: 540, w: 660, name: 'Menu' }),
      makeQrLayer({ x: 540, y: 700, w: 190, h: 190, dark: '#3b2314', light: '#f2e7d5' }),
      tplText({ text: 'SCAN FOR THE MENU', font: 'Space Grotesk', size: 20, weight: 600, color: '#6b4a2e', letterSpacing: 4, x: 540, y: 842, w: 600, name: 'Scan hint' }),
      tplText({ text: 'SAT 8 AM \u2014 6 PM \u00b7 12 ELM STREET', font: 'Inter', size: 24, weight: 600, color: '#e9dcc3', letterSpacing: 2, x: 540, y: 1012, w: 860, name: 'Details' }),
    ]),
  },
];

export function makeTemplateDoc(id: string): DesignDoc | null {
  const t = TEMPLATES.find((x) => x.id === id);
  return t ? t.make() : null;
}
