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
  // Starter design — a fully-graphic, ready-to-edit cover (same visual class
  // as the premium templates), so the very first screen already looks designed.
  return {
    width: 600,
    height: 900,
    bgColor: '#f4efe4',
    bgImageSrc: null,
    bgImageW: 0,
    bgImageH: 0,
    layers: [
      makeShapeLayer('ellipse', { x: 300, y: 40, w: 780, h: 540, fill: '#0f766e', name: 'Dome' }),
      makeTextLayer({
        text: 'YOUR BOOK TITLE', font: 'Bebas Neue', size: 72, weight: 400,
        color: '#f8f5ec', x: 300, y: 196, w: 540, name: 'Title',
      }),
      makeTextLayer({
        text: 'REPLACE WITH YOUR SUBTITLE', font: 'Inter', size: 14, weight: 600,
        color: '#a7e8df', letterSpacing: 6, x: 300, y: 256, w: 440, name: 'Subtitle',
      }),
      makeShapeLayer('ellipse', { x: 300, y: 328, w: 70, h: 70, fill: '#f5b942', name: 'Sun' }),
      makeQrLayer({ x: 300, y: 470, w: 150, h: 150, dark: '#1c1917', light: '#f4efe4' }),
      makeTextLayer({
        text: 'AUTHOR NAME', font: 'Anton', size: 32, weight: 400,
        color: '#1c1917', x: 300, y: 630, w: 440, name: 'Author',
      }),
      makeShapeLayer('line', { x: 300, y: 684, w: 90, h: 2, fill: 'transparent', stroke: '#0f766e', strokeWidth: 2, name: 'Rule' }),
      makeBarcodeLayer({ x: 300, y: 780, w: 270, h: 90, data: '9783161484100', bcid: 'ean13', barHeight: 12 }),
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
  /** Category chip shown in the Templates panel. */
  cat: 'Book covers' | 'Labels & tags' | 'Business' | 'Posters & social';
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

function tplDoc(bgColor: string, width: number, height: number, layers: Layer[]): DesignDoc {
  return { width, height, bgColor, bgImageSrc: null, bgImageW: 0, bgImageH: 0, layers };
}

/**
 * 15 premium, fully-graphic starter designs — every one composes real
 * graphic elements (color fields, frames, rings, domes, ornaments, curved
 * type, icons) on top of a designed background color, not a bare white
 * sheet. QR/barcode layers ride the same engines as the dedicated tools.
 */
export const TEMPLATES: TemplateDef[] = [
  // ── Book covers ──────────────────────────────────────────────────────────
  {
    id: 'noir-book',
    label: 'Noir Classic',
    blurb: 'Ink & gold novel cover',
    cat: 'Book covers',
    make: () => tplDoc('#15141a', 600, 900, [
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
    ]),
  },
  {
    id: 'pop-book',
    label: 'Pop Modern',
    blurb: 'Bold dome travel memoir',
    cat: 'Book covers',
    make: () => tplDoc('#f4efe4', 600, 900, [
      tplShape('ellipse', { x: 300, y: 40, w: 780, h: 540, fill: '#0f766e', name: 'Dome' }),
      tplText({ text: 'WILD COAST', font: 'Bebas Neue', size: 92, weight: 400, color: '#f8f5ec', x: 300, y: 205, w: 540, name: 'Title' }),
      tplText({ text: 'A TRAVEL MEMOIR', font: 'Inter', size: 15, weight: 600, color: '#a7e8df', letterSpacing: 7, x: 300, y: 264, w: 420, name: 'Series' }),
      tplShape('ellipse', { x: 300, y: 342, w: 76, h: 76, fill: '#f5b942', name: 'Sun' }),
      tplText({ text: 'Three hundred miles of shoreline, one small boat, and every kind of weather.', font: 'Lora', size: 21, weight: 400, color: '#37342c', x: 300, y: 484, w: 430, name: 'Blurb' }),
      tplShape('line', { x: 300, y: 568, w: 96, h: 2, fill: 'transparent', stroke: '#0f766e', strokeWidth: 2, name: 'Rule' }),
      tplText({ text: 'MARINA VOSS', font: 'Anton', size: 34, weight: 400, color: '#1c1917', x: 300, y: 638, w: 460, name: 'Author' }),
      tplShape('rect', { x: 300, y: 872, w: 600, h: 56, fill: '#0f766e', name: 'Footer band' }),
      makeQrLayer({ x: 536, y: 872, w: 44, h: 44, dark: '#f4efe4', light: '#0f766e' }),
    ]),
  },
  {
    id: 'sunrise-book',
    label: 'Sunrise Arc',
    blurb: 'Desert sunrise literary cover',
    cat: 'Book covers',
    make: () => tplDoc('#fdf6ea', 600, 900, [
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
    ]),
  },
  {
    id: 'minimal-book',
    label: 'Minimal Serif',
    blurb: 'Quiet ivory poetry cover',
    cat: 'Book covers',
    make: () => tplDoc('#faf8f3', 600, 900, [
      tplShape('rect', { x: 300, y: 450, w: 536, h: 836, fill: 'transparent', stroke: '#1c1917', strokeWidth: 1, name: 'Frame' }),
      tplShape('rect', { x: 300, y: 450, w: 516, h: 816, fill: 'transparent', stroke: '#1c1917', strokeWidth: 0.5, name: 'Frame hairline' }),
      tplText({ text: 'POEMS', font: 'Inter', size: 12, weight: 500, color: '#78716c', letterSpacing: 10, x: 300, y: 202, w: 400, name: 'Series' }),
      tplText({ text: 'Neruda\u2019s Garden', font: 'Prata', size: 46, weight: 400, color: '#1c1917', x: 300, y: 284, w: 460, name: 'Title' }),
      tplShape('diamond', { x: 300, y: 344, w: 9, h: 9, fill: '#1c1917', name: 'Ornament' }),
      tplText({ text: '1994 \u2014 2004', font: 'Cormorant Garamond', size: 20, weight: 400, italic: true, color: '#57534e', x: 300, y: 386, w: 400, name: 'Years' }),
      tplText({ text: 'PABLO MIRANDA', font: 'Montserrat', size: 14, weight: 600, color: '#1c1917', letterSpacing: 7, x: 300, y: 762, w: 420, name: 'Author' }),
    ]),
  },
  {
    id: 'kids-book',
    label: 'Kids Adventure',
    blurb: 'Playful illustrated cover',
    cat: 'Book covers',
    make: () => tplDoc('#e7f6f2', 600, 900, [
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
    ]),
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
