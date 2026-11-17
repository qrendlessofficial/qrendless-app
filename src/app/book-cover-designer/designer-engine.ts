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
 */

// ─── Layer model ─────────────────────────────────────────────────────────────

export type LayerType = 'text' | 'image' | 'qrcode' | 'barcode' | 'rect' | 'ellipse';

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
  /** bwip-js bcid, e.g. 'code128', 'ean13', 'qrcode'. */
  bcid: string;
  data: string;
  barColor: string;
  textColor: string;
  showText: boolean;
  /** 1D bar height in bwip scale units (drives source render density). */
  barHeight: number;
}

export interface ShapeLayer extends BaseLayer {
  type: 'rect' | 'ellipse';
  fill: string;
  stroke: string;
  strokeWidth: number;
  /** rect corner radius, doc px. */
  radius: number;
}

export type Layer = TextLayer | ImageLayer | QrLayer | BarcodeLayer | ShapeLayer;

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
  return `${l.weight} ${l.size}px "${l.font}", sans-serif`;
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

/** Word-wrap a text layer's content and return lines + rendered height. */
export function measureTextLayout(l: TextLayer): { lines: string[]; height: number } {
  const ctx = getMeasureCtx();
  ctx.font = fontString(l);
  if ('letterSpacing' in ctx) (ctx as CtxWithSpacing).letterSpacing = `${l.letterSpacing}px`;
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

// ─── Scene drawing ───────────────────────────────────────────────────────────

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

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

  // shapes
  if (l.type === 'rect') {
    roundRectPath(ctx, -l.w / 2, -l.h / 2, l.w, l.h, l.radius);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, l.w / 2, l.h / 2, 0, 0, Math.PI * 2);
  }
  if (l.fill && l.fill !== 'transparent') {
    ctx.fillStyle = l.fill;
    ctx.fill();
  }
  if (l.strokeWidth > 0 && l.stroke && l.stroke !== 'transparent') {
    ctx.lineWidth = l.strokeWidth;
    ctx.strokeStyle = l.stroke;
    ctx.stroke();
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
    bcid: p.bcid ?? 'code128', data: p.data ?? 'QRENDESS-2026',
    barColor: p.barColor ?? '#000000', textColor: p.textColor ?? '#000000',
    showText: p.showText ?? true, barHeight: p.barHeight ?? 60,
  };
}

export function makeShapeLayer(type: 'rect' | 'ellipse', p: Partial<ShapeLayer> = {}): ShapeLayer {
  return {
    id: uid(), type, name: type === 'rect' ? 'Rectangle' : 'Ellipse',
    x: p.x ?? 300, y: p.y ?? 450, w: p.w ?? 220, h: p.h ?? 160,
    rotation: 0, opacity: 1, visible: true, locked: false,
    fill: p.fill ?? '#111111', stroke: p.stroke ?? 'transparent',
    strokeWidth: p.strokeWidth ?? 0, radius: p.radius ?? 0,
  };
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
      makeBarcodeLayer({ x: 300, y: 680, w: 280, h: 100, data: '9783161484100', bcid: 'ean13' }),
      makeTextLayer({
        text: 'Author Name', font: 'Montserrat', size: 28, weight: 700,
        color: '#111111', x: 300, y: 810, w: 420, name: 'Author',
      }),
    ],
  };
}

// ─── Canvas presets ──────────────────────────────────────────────────────────

export interface CanvasPreset {
  id: string;
  label: string;
  w: number;
  h: number;
}

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: 'cover-6x9', label: 'Book Cover 6×9"', w: 600, h: 900 },
  { id: 'cover-5x8', label: 'Book Cover 5.5×8.5"', w: 550, h: 850 },
  { id: 'cover-a5', label: 'Book Cover A5', w: 560, h: 794 },
  { id: 'label-4x2', label: 'Label 4×2"', w: 400, h: 200 },
  { id: 'label-3x1', label: 'Label 3×1.5"', w: 300, h: 150 },
  { id: 'card', label: 'Business Card', w: 350, h: 200 },
  { id: 'square', label: 'Square Post', w: 600, h: 600 },
  { id: 'story', label: 'Story 9:16', w: 450, h: 800 },
  { id: 'a4', label: 'A4 Poster', w: 794, h: 1123 },
];

// ─── Barcode type catalog (bwip-js browser bcids) ────────────────────────────

export interface BarcodeTypeOption {
  bcid: string;
  label: string;
  hint: string;
  /** 2D matrix codes: bwip height option must NOT be passed. */
  matrix: boolean;
}

export const BARCODE_TYPE_OPTIONS: BarcodeTypeOption[] = [
  { bcid: 'code128', label: 'Code 128', hint: 'Any text or digits', matrix: false },
  { bcid: 'code39', label: 'Code 39', hint: 'A-Z, 0-9, - . $ / + % space', matrix: false },
  { bcid: 'code93', label: 'Code 93', hint: 'A-Z, 0-9, - . $ / + % space', matrix: false },
  { bcid: 'ean13', label: 'EAN-13', hint: '12 or 13 digits', matrix: false },
  { bcid: 'ean8', label: 'EAN-8', hint: '7 or 8 digits', matrix: false },
  { bcid: 'upca', label: 'UPC-A', hint: '11 or 12 digits', matrix: false },
  { bcid: 'upce', label: 'UPC-E', hint: '6 to 8 digits', matrix: false },
  { bcid: 'isbn', label: 'ISBN-13', hint: '978/979 + 9-10 digits', matrix: false },
  { bcid: 'itf14', label: 'ITF-14', hint: '13 or 14 digits', matrix: false },
  { bcid: 'interleaved2of5', label: 'ITF (2 of 5)', hint: 'Even number of digits', matrix: false },
  { bcid: 'codabar', label: 'Codabar', hint: 'Digits with A-D start/stop', matrix: false },
  { bcid: 'pharmacode', label: 'Pharmacode', hint: 'Number 3-131070', matrix: false },
  { bcid: 'gs1-128', label: 'GS1-128', hint: 'AI format, e.g. (01)0950…', matrix: false },
  { bcid: 'qrcode', label: 'QR Code', hint: 'Any text or URL', matrix: true },
  { bcid: 'datamatrix', label: 'Data Matrix', hint: 'Any text', matrix: true },
  { bcid: 'pdf417', label: 'PDF417', hint: 'Any text', matrix: true },
  { bcid: 'aztec', label: 'Aztec', hint: 'Any text', matrix: true },
];

export function isMatrixBcid(bcid: string): boolean {
  return BARCODE_TYPE_OPTIONS.find((t) => t.bcid === bcid)?.matrix ?? false;
}

export function barcodeTypeHint(bcid: string): string {
  return BARCODE_TYPE_OPTIONS.find((t) => t.bcid === bcid)?.hint ?? '';
}
