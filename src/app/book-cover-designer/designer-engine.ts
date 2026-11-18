/**
 * designer-engine — self-contained canvas design engine for the
 * Book Cover & Label Designer tool (/book-cover-designer/).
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
  | 'semi';

export interface ShapeLayer extends BaseLayer {
  /** 'shape' is the current type; 'rect'/'ellipse' are legacy values kept so
   *  old saved project files keep rendering unchanged. */
  type: 'shape' | 'rect' | 'ellipse';
  shape?: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  /** rect corner radius, doc px. */
  radius: number;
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

export interface DesignDoc {
  width: number;
  height: number;
  bgColor: string;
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
  const stroked = kind === 'line' || kind === 'ring';
  if (!stroked && l.fill && l.fill !== 'transparent' && l.fill !== 'none') {
    ctx.fillStyle = l.fill;
    ctx.fill();
  }
  if (l.strokeWidth > 0 || stroked) {
    const lw = stroked
      ? Math.max(1.5, l.strokeWidth)
      : Math.max(0.5, l.strokeWidth);
    ctx.lineWidth = lw;
    ctx.strokeStyle = l.stroke === 'transparent' || l.stroke === 'none' ? '#111111' : l.stroke;
    ctx.stroke();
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
];

export const ICON_CATEGORIES: string[] = Array.from(new Set(ICON_LIBRARY.map((i) => i.cat)));

const ICON_BY_ID = new Map<string, IconDef>(ICON_LIBRARY.map((i) => [i.id, i]));
export const ICON_COUNT = ICON_LIBRARY.length;

export function iconLabel(id: string): string {
  return ICON_BY_ID.get(id)?.label ?? 'Icon';
}

// ─── Scene drawing ───────────────────────────────────────────────────────────

function drawBackground(ctx: CanvasRenderingContext2D, doc: DesignDoc, assets: EngineAssets, s: number) {
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = doc.bgColor || '#ffffff';
  ctx.fillRect(0, 0, doc.width, doc.height);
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
    for (let i = 0; i < layout.lines.length; i++) {
      let x = -l.w / 2;
      if (l.align === 'center') x = 0;
      else if (l.align === 'right') x = l.w / 2;
      ctx.textAlign = l.align;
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
};

export const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = (
  Object.keys(SHAPE_LABELS) as ShapeKind[]
).map((kind) => ({ kind, label: SHAPE_LABELS[kind] }));

export function makeShapeLayer(kind: ShapeKind, p: Partial<ShapeLayer> = {}): ShapeLayer {
  return {
    id: uid(), type: 'shape', shape: kind, name: p.name ?? SHAPE_LABELS[kind] ?? 'Shape',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 220, h: p.h ?? 160,
    rotation: 0, opacity: 1, visible: true, locked: false,
    fill: p.fill ?? '#111111', stroke: p.stroke ?? 'transparent',
    strokeWidth: p.strokeWidth ?? 0, radius: p.radius ?? (kind === 'rect' ? 0 : 0),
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
  return {
    width: 600,
    height: 900,
    bgColor: '#ffffff',
    bgImageSrc: null,
    bgImageW: 0,
    bgImageH: 0,
    layers: [
      makeTextLayer({
        text: 'YOUR BOOK TITLE', font: 'Playfair Display', size: 46, weight: 700,
        color: '#111111', x: 300, y: 240, w: 480, lineHeight: 1.15, name: 'Title',
      }),
      makeTextLayer({
        text: 'A subtitle line for your book', font: 'Lora', size: 22, weight: 400,
        color: '#444444', x: 300, y: 320, w: 440, name: 'Subtitle',
      }),
      makeQrLayer({ x: 300, y: 500, w: 180, h: 180 }),
      makeBarcodeLayer({ x: 300, y: 680, w: 280, h: 100, data: '9783161484100', bcid: 'ean13', barHeight: 12 }),
      makeTextLayer({
        text: 'Author Name', font: 'Montserrat', size: 28, weight: 700,
        color: '#111111', x: 300, y: 810, w: 420, name: 'Author',
      }),
    ],
  };
}

// ─── Canvas presets (print + digital/social sizes) ──────────────────────────

export interface CanvasPreset {
  id: string;
  label: string;
  w: number;
  h: number;
  group: 'Print' | 'Digital & Social';
}

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: 'cover-6x9', label: 'Book 6×9"', w: 600, h: 900, group: 'Print' },
  { id: 'cover-5x8', label: 'Book 5.5×8.5"', w: 550, h: 850, group: 'Print' },
  { id: 'cover-a5', label: 'Book A5', w: 560, h: 794, group: 'Print' },
  { id: 'a4', label: 'A4 Poster', w: 794, h: 1123, group: 'Print' },
  { id: 'a3', label: 'A3 Poster', w: 842, h: 1191, group: 'Print' },
  { id: 'label-4x2', label: 'Label 4×2"', w: 400, h: 200, group: 'Print' },
  { id: 'label-3x1', label: 'Label 3×1.5"', w: 300, h: 150, group: 'Print' },
  { id: 'card', label: 'Business Card', w: 350, h: 200, group: 'Print' },
  { id: 'postcard', label: 'Postcard 6×4"', w: 600, h: 400, group: 'Print' },
  { id: 'bookmark', label: 'Bookmark 2×7"', w: 200, h: 700, group: 'Print' },
  { id: 'square-1080', label: 'Square 1:1', w: 1080, h: 1080, group: 'Digital & Social' },
  { id: 'square-4k', label: 'Square 4K', w: 2160, h: 2160, group: 'Digital & Social' },
  { id: 'portrait-4x5', label: 'Portrait 4:5', w: 1080, h: 1350, group: 'Digital & Social' },
  { id: 'portrait-2x3', label: 'Portrait 2:3', w: 1000, h: 1500, group: 'Digital & Social' },
  { id: 'portrait-4k', label: 'Portrait 4K 2:3', w: 2160, h: 3240, group: 'Digital & Social' },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920, group: 'Digital & Social' },
  { id: 'story-4k', label: 'Story 4K 9:16', w: 2160, h: 3840, group: 'Digital & Social' },
  { id: 'hd-16x9', label: 'HD 16:9', w: 1920, h: 1080, group: 'Digital & Social' },
  { id: 'uhd-16x9', label: '4K 16:9', w: 3840, h: 2160, group: 'Digital & Social' },
  { id: 'yt-thumb', label: 'Thumbnail 16:9', w: 1280, h: 720, group: 'Digital & Social' },
  { id: 'banner-3x1', label: 'Banner 3:1', w: 1500, h: 500, group: 'Digital & Social' },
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

// ─── Starter templates — scratch-build any cover / label in one click ────────

export interface TemplateDef {
  id: string;
  label: string;
  blurb: string;
  make: () => DesignDoc;
}

function tplText(p: Partial<TextLayer> & { y: number; text: string; size: number; w: number; name: string }): TextLayer {
  return makeTextLayer(p);
}

function tplDoc(width: number, height: number, layers: Layer[]): DesignDoc {
  return { width, height, bgColor: '#ffffff', bgImageSrc: null, bgImageW: 0, bgImageH: 0, layers };
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'book-cover',
    label: 'Book Cover 6\u00d79"',
    blurb: 'Title \u00b7 subtitle \u00b7 author \u00b7 ISBN \u00b7 QR',
    make: () => tplDoc(600, 900, [
      tplText({ text: 'YOUR BOOK TITLE', font: 'Playfair Display', size: 46, weight: 700, x: 300, y: 230, w: 480, name: 'Title' }),
      tplText({ text: 'A subtitle line for your book', font: 'Lora', size: 22, weight: 400, color: '#444444', x: 300, y: 310, w: 440, name: 'Subtitle' }),
      makeQrLayer({ x: 300, y: 480, w: 170, h: 170 }),
      makeBarcodeLayer({ x: 300, y: 670, w: 280, h: 100, bcid: 'isbn', data: '978-1-23456-789-7', barHeight: 12 }),
      tplText({ text: 'Author Name', font: 'Montserrat', size: 28, weight: 700, x: 300, y: 810, w: 420, name: 'Author' }),
    ]),
  },
  {
    id: 'product-label',
    label: 'Product Label 4\u00d72"',
    blurb: 'Brand \u00b7 product \u00b7 Code 128 \u00b7 QR',
    make: () => tplDoc(400, 200, [
      tplText({ text: 'BRAND NAME', font: 'Anton', size: 30, weight: 700, x: 200, y: 42, w: 340, name: 'Brand' }),
      tplText({ text: 'Product name \u00b7 250 ml', font: 'Inter', size: 14, weight: 400, color: '#444444', x: 200, y: 76, w: 340, name: 'Product' }),
      makeBarcodeLayer({ x: 120, y: 138, w: 180, h: 62, bcid: 'code128', data: 'ABC-1234', barHeight: 8 }),
      makeQrLayer({ x: 300, y: 138, w: 54, h: 54 }),
    ]),
  },
  {
    id: 'jar-label',
    label: 'Jar / Bottle Label',
    blurb: 'Round label \u00b7 brand \u00b7 EAN-13 \u00b7 QR',
    make: () => tplDoc(400, 400, [
      tplText({ text: 'BRAND', font: 'Cinzel', size: 34, weight: 700, x: 200, y: 110, w: 320, name: 'Brand' }),
      tplText({ text: 'Artisan Honey \u00b7 Net 500 g', font: 'Lora', size: 16, weight: 400, color: '#444444', x: 200, y: 150, w: 320, name: 'Product' }),
      makeBarcodeLayer({ x: 200, y: 262, w: 200, h: 76, bcid: 'ean13', data: '123456789012', barHeight: 10 }),
      makeQrLayer({ x: 200, y: 340, w: 44, h: 44 }),
    ]),
  },
  {
    id: 'shipping-label',
    label: 'Shipping Label 4\u00d76"',
    blurb: 'Address block \u00b7 Code 128 \u00b7 QR',
    make: () => tplDoc(400, 600, [
      tplText({ text: 'SHIP TO', font: 'Oswald', size: 18, weight: 700, x: 200, y: 60, w: 320, name: 'Heading' }),
      tplText({ text: 'John Doe\n123 Market Street\nSpringfield, IL 62704\nUnited States', font: 'Inter', size: 16, weight: 400, x: 200, y: 160, w: 320, align: 'left', name: 'Address' }),
      makeBarcodeLayer({ x: 200, y: 330, w: 300, h: 90, bcid: 'code128', data: 'ABC-1234', barHeight: 12 }),
      makeQrLayer({ x: 200, y: 470, w: 120, h: 120 }),
      tplText({ text: 'HANDLE WITH CARE', font: 'Oswald', size: 14, weight: 700, x: 200, y: 560, w: 320, name: 'Notice' }),
    ]),
  },
  {
    id: 'business-card',
    label: 'Business Card',
    blurb: 'Name \u00b7 title \u00b7 contact \u00b7 QR',
    make: () => tplDoc(350, 200, [
      tplText({ text: 'Jane Doe', font: 'Playfair Display', size: 24, weight: 700, x: 105, y: 62, w: 180, align: 'left', name: 'Name' }),
      tplText({ text: 'Founder \u00b7 jane@example.com\n+1 555 010 2030', font: 'Inter', size: 11, weight: 400, color: '#444444', x: 105, y: 120, w: 180, align: 'left', name: 'Contact' }),
      makeQrLayer({ x: 272, y: 100, w: 96, h: 96 }),
    ]),
  },
  {
    id: 'price-tag',
    label: 'Price Tag 2\u00d71.25"',
    blurb: 'Item \u00b7 price \u00b7 EAN-13',
    make: () => tplDoc(200, 125, [
      tplText({ text: 'Item name', font: 'Inter', size: 12, weight: 600, x: 100, y: 26, w: 170, name: 'Item' }),
      tplText({ text: '$ 9.99', font: 'Archivo Black', size: 26, weight: 700, x: 100, y: 62, w: 170, name: 'Price' }),
      makeBarcodeLayer({ x: 100, y: 100, w: 150, h: 40, bcid: 'ean13', data: '123456789012', barHeight: 6, showText: false }),
    ]),
  },
  {
    id: 'event-flyer',
    label: 'Event Flyer A4',
    blurb: 'Title \u00b7 date \u00b7 venue \u00b7 QR',
    make: () => tplDoc(794, 1123, [
      tplText({ text: 'LIVE EVENT', font: 'Anton', size: 84, weight: 700, x: 397, y: 260, w: 640, name: 'Title' }),
      tplText({ text: 'Friday 8 PM \u00b7 City Hall', font: 'Montserrat', size: 28, weight: 400, color: '#444444', x: 397, y: 360, w: 560, name: 'Details' }),
      makeQrLayer({ x: 397, y: 560, w: 200, h: 200 }),
      tplText({ text: 'Scan for tickets', font: 'Inter', size: 16, weight: 400, color: '#666666', x: 397, y: 690, w: 400, name: 'Hint' }),
    ]),
  },
  {
    id: 'cosmetic-label',
    label: 'Cosmetic Label 3\u00d72"',
    blurb: 'Brand \u00b7 Data Matrix \u00b7 QR',
    make: () => tplDoc(300, 200, [
      tplText({ text: 'GLOW', font: 'Josefin Sans', size: 30, weight: 700, x: 150, y: 48, w: 260, name: 'Brand' }),
      tplText({ text: 'Vitamin C Serum \u00b7 30 ml', font: 'Quicksand', size: 12, weight: 400, color: '#444444', x: 150, y: 82, w: 260, name: 'Product' }),
      makeBarcodeLayer({ x: 105, y: 148, w: 110, h: 66, bcid: 'datamatrix', data: 'ABC-1234' }),
      makeQrLayer({ x: 230, y: 148, w: 62, h: 62 }),
    ]),
  },
  {
    id: 'social-post',
    label: 'Social Post 1:1',
    blurb: 'Square promo \u00b7 QR \u00b7 sparkle',
    make: () => tplDoc(1080, 1080, [
      makeIconLayer({ icon: 'sparkle', x: 540, y: 150, w: 120, h: 120, stroke: '#111111', strokeWidth: 1.6 }),
      tplText({ text: 'NEW DROP', font: 'Anton', size: 120, weight: 700, x: 540, y: 360, w: 920, name: 'Title' }),
      tplText({ text: 'Premium quality \u00b7 free shipping', font: 'Inter', size: 34, weight: 400, color: '#444444', x: 540, y: 470, w: 760, name: 'Subtitle' }),
      makeQrLayer({ x: 540, y: 720, w: 300, h: 300 }),
      tplText({ text: 'Scan to shop', font: 'DM Sans', size: 30, weight: 400, color: '#666666', x: 540, y: 930, w: 500, name: 'Hint' }),
    ]),
  },
  {
    id: 'story-promo',
    label: 'Story Promo 9:16',
    blurb: 'Full-height promo \u00b7 QR',
    make: () => tplDoc(1080, 1920, [
      tplText({ text: 'GRAND\nOPENING', font: 'Bebas Neue', size: 150, weight: 700, x: 540, y: 450, w: 880, name: 'Title' }),
      tplText({ text: 'This weekend only \u00b7 downtown', font: 'Montserrat', size: 44, weight: 400, color: '#444444', x: 540, y: 720, w: 860, name: 'Details' }),
      makeShapeLayer('rect', { x: 540, y: 1000, w: 360, h: 8, fill: '#111111', name: 'Divider' }),
      makeQrLayer({ x: 540, y: 1300, w: 380, h: 380 }),
      tplText({ text: '@yourbrand', font: 'Inter', size: 40, weight: 700, x: 540, y: 1650, w: 600, name: 'Handle' }),
    ]),
  },
  {
    id: 'sticker',
    label: 'Die-Cut Sticker',
    blurb: 'Circle \u00b7 curved text \u00b7 star',
    make: () => tplDoc(420, 420, [
      makeShapeLayer('ellipse', { x: 210, y: 210, w: 400, h: 400, fill: 'transparent', stroke: '#111111', strokeWidth: 3, name: 'Outline' }),
      makeShapeLayer('star5', { x: 210, y: 160, w: 90, h: 90, fill: '#111111', name: 'Star' }),
      tplText({ text: 'PREMIUM QUALITY', font: 'Bebas Neue', size: 30, weight: 700, x: 210, y: 300, w: 340, curve: 60, name: 'Curved text' }),
      tplText({ text: 'handmade', font: 'Caveat', size: 26, weight: 400, color: '#444444', x: 210, y: 330, w: 260, name: 'Tagline' }),
    ]),
  },
  {
    id: 'box-front',
    label: 'Product Box Front',
    blurb: 'Brand \u00b7 truck icon \u00b7 Code 128',
    make: () => tplDoc(600, 600, [
      tplText({ text: 'BRAND', font: 'Archivo Black', size: 52, weight: 700, x: 300, y: 110, w: 520, name: 'Brand' }),
      makeIconLayer({ icon: 'box', x: 300, y: 210, w: 110, h: 110, stroke: '#111111', strokeWidth: 1.6 }),
      tplText({ text: 'Product name \u00b7 1 kg', font: 'Inter', size: 20, weight: 400, color: '#444444', x: 300, y: 290, w: 420, name: 'Product' }),
      makeBarcodeLayer({ x: 300, y: 400, w: 300, h: 90, bcid: 'code128', data: 'BOX-2024-001', barHeight: 10 }),
      makeQrLayer({ x: 300, y: 510, w: 120, h: 120 }),
    ]),
  },
];

export function makeTemplateDoc(id: string): DesignDoc | null {
  const t = TEMPLATES.find((x) => x.id === id);
  return t ? t.make() : null;
}
