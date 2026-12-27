/**
 * label-sheet-engine — purpose-built engine for the Label Sheet Studio.
 * ────────────────────────────────────────────────────────────────────────────
 * This is a SHEET/BATCH production engine, deliberately NOT a clone of the
 * book-cover layer-canvas engine:
 *
 *   • The user designs ONE label with a structured editor (brand, title,
 *     subtitle, price, logo, barcode, QR, colors) — no free-form layers.
 *   • Batch rows (typed or pasted CSV) drive the per-label text + barcode
 *     values, so one design prints a whole sheet of different products.
 *   • Real-world sheet presets (Avery 5160/5161/5163/5164 on US Letter,
 *     24/65/8-up A4 grids, thermal roll dies, round stickers) position the
 *     labels on the page; margins are derived from the grid so every preset
 *     is mathematically correct for its page size.
 *   • Export = print-perfect PDF at true page scale (jsPDF, mm-exact) or PNG
 *     per sheet. Barcodes render through bwip-js (industry symbology library,
 *     correct module aspect) and QRs through the same `qrcode` engine that
 *     powers the site-wide QR Generator.
 *
 * Everything is 100% client-side. Nothing uploads.
 */

import * as QRCodeMod from 'qrcode';
import { ensureFontsNow } from './designer-fonts';

// ─── Types ───────────────────────────────────────────────────────────────────

export type PaperKind = 'letter' | 'a4' | 'roll';
export type BarcodeKind = 'code128' | 'ean13' | 'upca' | 'code39' | 'itf14';
export type BorderStyle = 'none' | 'solid' | 'dashed' | 'thick';
export type FillMode = 'rows' | 'copies';

export interface SheetPreset {
  id: string;
  label: string;
  group: 'US Letter sheets' | 'A4 sheets' | 'Thermal rolls' | 'Round stickers';
  paper: PaperKind;
  /** Page size in mm (letter 215.9×279.4, a4 210×297, roll = label size). */
  pageW: number;
  pageH: number;
  cols: number;
  rows: number;
  /** Cell (label) size in mm. For circles: cell is the bounding square. */
  cellW: number;
  cellH: number;
  /** Optional explicit gaps in mm (default 0 — margins derive from grid). */
  gapX: number;
  gapY: number;
  /** Corner radius in mm for rectangular die-cut labels. */
  radius: number;
  /** Circle stickers. */
  circle?: boolean;
  /** Extra top margin in mm when the physical sheet has a header strip. */
  marginTop?: number;
  hint: string;
}

export interface LabelDesign {
  brand: string;
  brandSize: number; // pt
  title: string;
  titleSize: number; // pt
  subtitle: string;
  subtitleSize: number; // pt
  price: string;
  priceSize: number; // pt
  fontFamily: string;
  brandColor: string;
  titleColor: string;
  subColor: string;
  priceColor: string;
  bgColor: string;
  accentColor: string;
  align: 'left' | 'center' | 'right';
  borderStyle: BorderStyle;
  showDivider: boolean;
  uppercaseBrand: boolean;
  logo: string | null; // data URL
  barcode: {
    on: boolean;
    type: BarcodeKind;
    showText: boolean;
  };
  qr: {
    on: boolean;
    data: string;
    ecc: 'L' | 'M' | 'Q' | 'H';
  };
}

export interface LabelRow {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  barcode: string;
  qr: string; // per-row QR override (falls back to design.qr.data)
}

export interface LabelSheetDoc {
  sheetId: string;
  design: LabelDesign;
  rows: LabelRow[];
  fillMode: FillMode;
  /** Used in 'copies' mode: how many identical labels of rows[0]. */
  copies: number;
}

export type CodeAsset =
  | { kind: 'ok'; canvas: HTMLCanvasElement; w: number; h: number }
  | { kind: 'error'; message: string };

/** Asset cache passed into the renderer — codes are pre-rendered offscreen. */
export type CodeAssetCache = Map<string, CodeAsset>;

// ─── Sheet presets ───────────────────────────────────────────────────────────
// Sourced from the published die-cut layouts (Avery published template
// geometry; thermal = the roll's die size). Margins/gaps derive from the grid
// so every preset stays mathematically correct on its page.

export const SHEET_PRESETS: SheetPreset[] = [
  {
    id: 'avery-5160',
    label: 'Avery 5160 · 30 up',
    group: 'US Letter sheets',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 3, rows: 10,
    cellW: 66.68, cellH: 19.05,
    gapX: 3.18, gapY: 0,
    radius: 1.5,
    marginTop: 12.7,
    hint: 'Classic 30-per-sheet address / product labels (2⅝ × ¾")',
  },
  {
    id: 'avery-5161',
    label: 'Avery 5161 · 20 up',
    group: 'US Letter sheets',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 2, rows: 10,
    cellW: 101.6, cellH: 25.4,
    gapX: 4.76, gapY: 0,
    radius: 1.5,
    marginTop: 12.7,
    hint: 'Address labels 4 × 1" — 20 per sheet',
  },
  {
    id: 'avery-5163',
    label: 'Avery 5163 · 10 up',
    group: 'US Letter sheets',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 2, rows: 5,
    cellW: 101.6, cellH: 50.8,
    gapX: 4.76, gapY: 0,
    radius: 1.5,
    marginTop: 12.7,
    hint: 'Shipping labels 4 × 2" — 10 per sheet',
  },
  {
    id: 'avery-5164',
    label: 'Avery 5164 · 6 up',
    group: 'US Letter sheets',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 2, rows: 3,
    cellW: 101.6, cellH: 84.66,
    gapX: 4.76, gapY: 0,
    radius: 1.5,
    marginTop: 12.7,
    hint: 'Large shipping / package labels 4 × 3.33"',
  },
  {
    id: 'a4-24',
    label: 'A4 · 24 up',
    group: 'A4 sheets',
    paper: 'a4',
    pageW: 210, pageH: 297,
    cols: 3, rows: 8,
    cellW: 70, cellH: 36,
    gapX: 0, gapY: 0,
    radius: 1.5,
    marginTop: 4.5,
    hint: '70 × 36 mm address / product labels',
  },
  {
    id: 'a4-65',
    label: 'A4 · 65 up',
    group: 'A4 sheets',
    paper: 'a4',
    pageW: 210, pageH: 297,
    cols: 5, rows: 13,
    cellW: 38.1, cellH: 21.2,
    gapX: 0, gapY: 0,
    radius: 1.5,
    marginTop: 10.7,
    hint: '38.1 × 21.2 mm mini address labels',
  },
  {
    id: 'a4-8',
    label: 'A4 · 8 up',
    group: 'A4 sheets',
    paper: 'a4',
    pageW: 210, pageH: 297,
    cols: 2, rows: 4,
    cellW: 99, cellH: 67.5,
    gapX: 0, gapY: 0,
    radius: 1.5,
    marginTop: 13.75,
    hint: '99 × 67.5 mm parcel / shipping labels',
  },
  {
    id: 't-4x6',
    label: 'Thermal 4 × 6"',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 101.6, pageH: 152.4,
    cols: 1, rows: 1,
    cellW: 101.6, cellH: 152.4,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'Zebra / Rollo / Xprinter shipping rolls',
  },
  {
    id: 't-4x2',
    label: 'Thermal 4 × 2"',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 101.6, pageH: 50.8,
    cols: 1, rows: 1,
    cellW: 101.6, cellH: 50.8,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'Price / barcode rolls 4 × 2"',
  },
  {
    id: 't-3x2',
    label: 'Thermal 3 × 2"',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 76.2, pageH: 50.8,
    cols: 1, rows: 1,
    cellW: 76.2, cellH: 50.8,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'Compact product rolls 3 × 2"',
  },
  {
    id: 't-2x2',
    label: 'Thermal 2 × 2"',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 50.8, pageH: 50.8,
    cols: 1, rows: 1,
    cellW: 50.8, cellH: 50.8,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'Square QR / SKU rolls 2 × 2"',
  },
  {
    id: 't-58x40',
    label: 'Thermal 58 × 40 mm',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 58, pageH: 40,
    cols: 1, rows: 1,
    cellW: 58, cellH: 40,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'DYMO / Brother 58 × 40 mm rolls',
  },
  {
    id: 't-58x30',
    label: 'Thermal 58 × 30 mm',
    group: 'Thermal rolls',
    paper: 'roll',
    pageW: 58, pageH: 30,
    cols: 1, rows: 1,
    cellW: 58, cellH: 30,
    gapX: 0, gapY: 0,
    radius: 0,
    hint: 'DYMO / Brother 58 × 30 mm rolls',
  },
  {
    id: 'round-63',
    label: 'Round Ø 63.5 mm · 12 up',
    group: 'Round stickers',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 3, rows: 4,
    cellW: 63.5, cellH: 63.5,
    gapX: 6.35, gapY: 6.35,
    radius: 0,
    circle: true,
    hint: 'Jar / lid / candle stickers 2.5" round',
  },
  {
    id: 'round-38',
    label: 'Round Ø 38.1 mm · 24 up',
    group: 'Round stickers',
    paper: 'letter',
    pageW: 215.9, pageH: 279.4,
    cols: 3, rows: 8,
    cellW: 38.1, cellH: 38.1,
    gapX: 6.35, gapY: 6.35,
    radius: 0,
    circle: true,
    hint: 'Seal / thank-you stickers 1.5" round',
  },
];

export function getSheetPreset(id: string): SheetPreset {
  return SHEET_PRESETS.find((p) => p.id === id) ?? SHEET_PRESETS[0];
}

export interface CellPos { x: number; y: number; w: number; h: number }

/**
 * Grid positions for a preset, in mm. Margins derive from the grid so the
 * layout is always correct for the page size (clamped to a 5 mm minimum).
 */
export function sheetCells(p: SheetPreset): CellPos[] {
  const gridW = p.cols * p.cellW + (p.cols - 1) * p.gapX;
  const marginX = Math.max(5, (p.pageW - gridW) / 2);
  const marginTop = p.marginTop ?? Math.max(5, (p.pageH - (p.rows * p.cellH + (p.rows - 1) * p.gapY)) / 2);
  const cells: CellPos[] = [];
  for (let r = 0; r < p.rows; r++) {
    for (let c = 0; c < p.cols; c++) {
      cells.push({
        x: marginX + c * (p.cellW + p.gapX),
        y: marginTop + r * (p.cellH + p.gapY),
        w: p.cellW,
        h: p.cellH,
      });
    }
  }
  return cells;
}

export function cellsPerSheet(p: SheetPreset): number {
  return p.cols * p.rows;
}

/** Total labels that will print for the current doc + fill mode. */
export function labelsCount(doc: LabelSheetDoc): number {
  if (doc.rows.length === 0) return 0;
  return doc.fillMode === 'copies'
    ? Math.max(1, Math.min(500, doc.copies))
    : Math.min(500, doc.rows.length);
}

export function sheetsNeeded(doc: LabelSheetDoc, p: SheetPreset): number {
  const n = labelsCount(doc);
  if (n === 0) return 1;
  return Math.max(1, Math.ceil(n / cellsPerSheet(p)));
}

/** The label content a given global label index prints (row + mode aware). */
export function rowForLabel(doc: LabelSheetDoc, index: number): LabelRow {
  if (doc.fillMode === 'copies') return doc.rows[0];
  return doc.rows[Math.min(index, doc.rows.length - 1)];
}

// ─── Code rendering (barcodes via bwip-js, QR via the site QR engine) ────────

type BwipModule = { toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void };
let bwipPromise: Promise<BwipModule> | null = null;

function getBwip(): Promise<BwipModule> {
  if (!bwipPromise) {
    bwipPromise = import('bwip-js').then(
      (mod) => ((mod as { default?: unknown }).default ?? mod) as BwipModule,
    );
  }
  return bwipPromise;
}

const BWIP_TYPE: Record<BarcodeKind, string> = {
  code128: 'code128',
  ean13: 'ean13',
  upca: 'upca',
  code39: 'code39',
  itf14: 'itf14',
};

/** Rules shown next to the barcode picker so invalid values never surprise. */
export function barcodeHint(kind: BarcodeKind): string {
  switch (kind) {
    case 'ean13': return '12–13 digits (EAN-13)';
    case 'upca': return '11–12 digits (UPC-A)';
    case 'itf14': return '13–14 digits (ITF-14 cartons)';
    case 'code39': return 'A–Z, 0–9, dashes and spaces';
    default: return 'Any text, any length (Code 128)';
  }
}

function barcodeKey(row: LabelRow, d: LabelDesign): string | null {
  if (!d.barcode.on) return null;
  const value = row.barcode.trim();
  if (!value) return null;
  return `bc|${d.barcode.type}|${d.barcode.showText ? 1 : 0}|${value}`;
}

function qrKey(row: LabelRow, d: LabelDesign): string | null {
  if (!d.qr.on) return null;
  const data = (row.qr.trim() || d.qr.data.trim());
  if (!data) return null;
  return `qr|${d.qr.ecc}|${data}`;
}

/** All cache keys the current design needs (the client prefetches these). */
export function requiredCodeKeys(doc: LabelSheetDoc): { key: string; type: 'bc' | 'qr'; row: LabelRow }[] {
  const out: { key: string; type: 'bc' | 'qr'; row: LabelRow }[] = [];
  for (const row of doc.rows) {
    const bk = barcodeKey(row, doc.design);
    if (bk) out.push({ key: bk, type: 'bc', row });
    const qk = qrKey(row, doc.design);
    if (qk) out.push({ key: qk, type: 'qr', row });
  }
  return out;
}

/** Render one barcode into an offscreen canvas (bwip-js, correct aspect). */
async function renderBarcode(key: string, row: LabelRow, d: LabelDesign): Promise<CodeAsset> {
  try {
    const bwip = await getBwip();
    const canvas = document.createElement('canvas');
    bwip.toCanvas(canvas, {
      bcid: BWIP_TYPE[d.barcode.type],
      text: row.barcode.trim(),
      scale: 6,
      height: 12,
      includetext: d.barcode.showText,
      textxalign: 'center',
      textsize: 16,
      textyoffset: d.barcode.showText ? 4 : undefined,
    });
    return { kind: 'ok', canvas, w: canvas.width, h: canvas.height };
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Invalid barcode value' };
  }
}

/** Render one QR code into an offscreen canvas (site-wide QR engine). */
async function renderQr(key: string, row: LabelRow, d: LabelDesign): Promise<CodeAsset> {
  try {
    const data = row.qr.trim() || d.qr.data.trim();
    const canvas = document.createElement('canvas');
    await QRCodeMod.toCanvas(canvas, data, {
      errorCorrectionLevel: d.qr.ecc,
      width: 384,
      margin: 1,
    });
    return { kind: 'ok', canvas, w: canvas.width, h: canvas.height };
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Could not build QR code' };
  }
}

/** Prefetch every code asset the doc needs into the cache. Returns true when something new arrived. */
export async function ensureCodeAssets(doc: LabelSheetDoc, cache: CodeAssetCache): Promise<boolean> {
  const jobs = requiredCodeKeys(doc).filter((r) => !cache.has(r.key));
  if (jobs.length === 0) return false;
  await Promise.allSettled(
    jobs.map(async (j) => {
      cache.set(j.key, j.type === 'bc'
        ? await renderBarcode(j.key, j.row, doc.design)
        : await renderQr(j.key, j.row, doc.design));
    }),
  );
  return true;
}

// ─── Label renderer ──────────────────────────────────────────────────────────

const PT_TO_PX = 25.4 / 72; // typographic point → mm → px factor companion (pt × 0.3528 mm)

function fontSpec(sizePx: number, family: string, weight = 400): string {
  return `${weight} ${sizePx}px "${family}", sans-serif`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export interface LogoCache { src: string; img: HTMLImageElement | null }

/**
 * Draw one label into the mm-rect at (x,y). `s` = pixels per mm. Content is a
 * structured stack (logo → brand → title → divider → subtitle → codes →
 * price) with auto-fit shrink so long text never overflows the die-cut area.
 */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, wmm: number, hmm: number,
  design: LabelDesign,
  row: LabelRow,
  s: number,
  cache: CodeAssetCache,
  logo: LogoCache | null,
): void {
  const w = wmm * s;
  const h = hmm * s;
  const rr = ctx as CanvasRenderingContext2D & {
    roundRect?: (x: number, y: number, w: number, h: number, r: number | number[]) => void;
  };
  ctx.save();
  ctx.translate(x * s, y * s);

  // Background
  ctx.fillStyle = design.bgColor;
  ctx.beginPath();
  if (design.circle) {
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  } else if (typeof rr.roundRect === 'function') {
    rr.roundRect(0, 0, w, h, 1.6 * s);
  } else {
    ctx.rect(0, 0, w, h);
  }
  ctx.fill();

  // Border
  const bw = design.borderStyle === 'thick'
    ? 2.2 * s
    : design.borderStyle === 'solid' || design.borderStyle === 'dashed'
      ? 1 * s
      : 0;
  if (bw > 0) {
    ctx.strokeStyle = design.accentColor;
    ctx.lineWidth = bw;
    if (design.borderStyle === 'dashed') ctx.setLineDash([4 * s, 3 * s]);
    ctx.beginPath();
    if (design.circle) {
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - bw / 2, 0, Math.PI * 2);
    } else if (typeof rr.roundRect === 'function') {
      rr.roundRect(bw / 2, bw / 2, w - bw, h - bw, Math.max(1, 1.6 * s - bw / 2));
    } else {
      ctx.rect(bw / 2, bw / 2, w - bw, h - bw);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const pad = 2.4 * s;
  const innerX = pad;
  const innerY = pad;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  // Codes assets (bottom-pinned zone)
  const bk = barcodeKey(row, design);
  const qk = qrKey(row, design);
  const bcAsset = bk ? cache.get(bk) : undefined;
  const qrAsset = qk ? cache.get(qk) : undefined;
  const bcOk = bcAsset && bcAsset.kind === 'ok' ? bcAsset : null;
  const qrOk = qrAsset && qrAsset.kind === 'ok' ? qrAsset : null;
  const fit = autoFit(design, row, ctx, innerW, innerH, s, bcOk, qrOk, logo);
  const f = fit.factor;
  // pt → px at the current scale (1 pt = 0.3528 mm of print em height)
  const base = (pt: number): number => pt * PT_TO_PX * s;

  const codesZone = fit.codesH * f;
  const stackH = Math.max(0, fit.height * f - codesZone); // text/logo stack only
  let cy = innerY + Math.max(0, (innerH - codesZone - stackH) / 2);

  const textAlign: CanvasTextAlign = design.align;
  const contentW = innerW;

  /** Draw one text block starting at cy; returns its total height. */
  const textBlock = (text: string, sizePx: number, color: string, weight: number, spacing = 0, gapAfter = 0): number => {
    ctx.font = fontSpec(sizePx, design.fontFamily, weight);
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    const lines = wrapLines(ctx, text, contentW);
    const lh = sizePx * 1.18;
    let ly = cy;
    for (const line of lines) {
      drawSpaced(ctx, line, alignXFor(design.align, innerX, contentW), ly, spacing, textAlign);
      ly += lh;
    }
    cy = ly + gapAfter;
    return lines.length * lh + gapAfter;
  };

  const alignXFor = (a: LabelDesign['align'], innerX: number, contentW: number): number =>
    a === 'left' ? innerX : a === 'right' ? innerX + contentW : innerX + contentW / 2;

  // Logo (contain-fit, max 20% of inner height)
  if (logo && logo.img && logo.src === design.logo) {
    const img = logo.img;
    const scale = Math.min((contentW * 0.6) / img.width, (innerH * 0.2) / img.height);
    const lw = img.width * scale;
    const lh = img.height * scale;
    const lx = design.align === 'left' ? innerX : design.align === 'right' ? innerX + contentW - lw : innerX + (contentW - lw) / 2;
    ctx.drawImage(img, lx, cy, lw, lh);
    cy += lh + 1.2 * s * f;
  }

  // Brand line
  const brandText = design.uppercaseBrand ? design.brand.toUpperCase() : design.brand;
  if (brandText.trim()) {
    textBlock(brandText, Math.max(3.2 * s * 0.5, base(design.brandSize) * f), design.brandColor, 600, 0.6 * s, 0.6 * s * f);
  }

  // Title
  const titleText = (row.title || design.title).trim();
  if (titleText) {
    textBlock(titleText, Math.max(4 * s * 0.5, base(design.titleSize) * f * 1.15), design.titleColor, 700, 0, 0.8 * s * f);
  }

  // Divider
  if (design.showDivider && (titleText || brandText.trim())) {
    ctx.strokeStyle = design.accentColor;
    ctx.lineWidth = Math.max(1, 0.5 * s);
    const dw = contentW * 0.55;
    const dx = design.align === 'left' ? innerX : design.align === 'right' ? innerX + contentW - dw : innerX + (contentW - dw) / 2;
    ctx.beginPath();
    ctx.moveTo(dx, cy);
    ctx.lineTo(dx + dw, cy);
    ctx.stroke();
    cy += 1.8 * s * f;
  }

  // Subtitle
  const subText = (row.subtitle || design.subtitle).trim();
  if (subText) {
    textBlock(subText, Math.max(3 * s * 0.5, base(design.subtitleSize) * f), design.subColor, 400, 0, 1 * s * f);
  }

  // Price
  const priceText = (row.price || design.price).trim();
  if (priceText) {
    textBlock(priceText, Math.max(4 * s * 0.5, base(design.priceSize) * f * 1.05), design.priceColor, 700);
  }

  // Codes row — barcode + QR side by side, pinned to the bottom edge
  if (bcOk || qrOk) {
    const zoneY = innerY + innerH - codesZone;
    const both = Boolean(bcOk && qrOk);
    const bcSlotW = both ? contentW * 0.55 : contentW;
    const qrSlotW = contentW - bcSlotW;
    if (bcOk) {
      drawCodeFit(ctx, bcOk, innerX, zoneY, bcSlotW, codesZone);
      if (qrOk) drawCodeFit(ctx, qrOk, innerX + bcSlotW, zoneY, qrSlotW, codesZone);
    } else if (qrOk) {
      drawCodeFit(ctx, qrOk, innerX, zoneY, contentW, codesZone);
    }
  }

  ctx.restore();
}

function drawCodeFit(
  ctx: CanvasRenderingContext2D,
  asset: { canvas: HTMLCanvasElement; w: number; h: number },
  x: number, y: number, boxW: number, boxH: number,
): void {
  const scale = Math.min(boxW / asset.w, boxH / asset.h);
  const dw = asset.w * scale;
  const dh = asset.h * scale;
  ctx.drawImage(asset.canvas, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
}

function measureSpaced(ctx: CanvasRenderingContext2D, text: string, spacing: number): number {
  let total = 0;
  for (const ch of text) total += ctx.measureText(ch).width + spacing;
  return Math.max(0, total - spacing);
}

function drawSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number, y: number,
  spacing: number,
  align: CanvasTextAlign,
): void {
  if (spacing <= 0) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const total = measureSpaced(ctx, text, spacing);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

interface FitResult { factor: number; height: number; codesH: number }

/**
 * Measure the label stack at 1× and return a shrink factor so it fits inside
 * the die-cut area. Fonts are assumed loaded (ensureDesignFonts runs before
 * render in the client). bcOk/qrOk are the pre-resolved code assets.
 */
function autoFit(
  design: LabelDesign,
  row: LabelRow,
  ctx: CanvasRenderingContext2D,
  innerW: number, innerH: number,
  s: number,
  bcOk: { canvas: HTMLCanvasElement; w: number; h: number } | null,
  qrOk: { canvas: HTMLCanvasElement; w: number; h: number } | null,
  logo: LogoCache | null,
): FitResult {
  const base = (pt: number): number => pt * PT_TO_PX * s;
  const probe = (sizePx: number, text: string, weight: number): string[] => {
    ctx.font = fontSpec(sizePx, design.fontFamily, weight);
    return wrapLines(ctx, text, innerW);
  };

  const brandText = design.uppercaseBrand ? design.brand.toUpperCase() : design.brand;
  const titleText = (row.title || design.title).trim();
  const subText = (row.subtitle || design.subtitle).trim();
  const priceText = (row.price || design.price).trim();

  let height = 0;
  let logoH = 0;
  if (logo && logo.img && logo.src === design.logo) {
    logoH = Math.min(innerH * 0.2, (innerW * 0.6) * (logo.img.height / logo.img.width));
    height += logoH + 1.2 * s;
  }
  if (brandText.trim()) {
    const n = probe(base(design.brandSize), brandText, 600).length;
    height += n * base(design.brandSize) * 1.18 + 0.6 * s;
  }
  if (titleText) {
    const n = probe(base(design.titleSize) * 1.15, titleText, 700).length;
    height += n * base(design.titleSize) * 1.15 * 1.18 + 0.8 * s;
  }
  if (design.showDivider && (titleText || brandText.trim())) height += 1.8 * s;
  if (subText) {
    const n = probe(base(design.subtitleSize), subText, 400).length;
    height += n * base(design.subtitleSize) * 1.18 + 1 * s;
  }
  if (priceText) {
    const n = probe(base(design.priceSize) * 1.05, priceText, 700).length;
    height += n * base(design.priceSize) * 1.05 * 1.18;
  }

  // Codes zone height (max 34% of the inner height, never taller than the
  // barcode canvas aspect needs at its slot width)
  let codesH = 0;
  if (bcOk || qrOk) {
    const both = Boolean(bcOk && qrOk);
    const slotW = both ? innerW * 0.55 : innerW;
    const src = bcOk ?? qrOk;
    if (src) {
      const byWidth = src.h * (slotW / src.w);
      codesH = Math.min(innerH * 0.34, byWidth);
      codesH = Math.max(codesH, 5 * s);
    }
    height += codesH;
  }

  const factor = height > innerH ? Math.max(0.5, innerH / height) : 1;
  return { factor, height, codesH };
}

// ─── Sheet rendering ─────────────────────────────────────────────────────────

export interface RenderSheetOptions {
  doc: LabelSheetDoc;
  preset: SheetPreset;
  sheetIndex: number;
  /** Pixels per mm for the whole page. */
  s: number;
  cache: CodeAssetCache;
  logo: LogoCache | null;
  /** Show die-cut outlines + empty-cell dashes (screen preview only). */
  guides?: boolean;
}

/** Render a full sheet page into a canvas. Returns the canvas. */
export function renderSheetToCanvas(canvas: HTMLCanvasElement, opts: RenderSheetOptions): HTMLCanvasElement {
  const { doc, preset, sheetIndex, s, cache, logo, guides } = opts;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  canvas.width = Math.round(preset.pageW * s);
  canvas.height = Math.round(preset.pageH * s);

  ctx.fillStyle = preset.paper === 'roll' ? doc.design.bgColor : '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (guides && preset.paper !== 'roll') {
    // Page edge
    ctx.strokeStyle = 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, canvas.width - 1, canvas.height - 1);
  }

  const cells = sheetCells(preset);
  const per = cells.length;
  const total = labelsCount(doc);
  for (let i = 0; i < per; i++) {
    const globalIndex = sheetIndex * per + i;
    if (globalIndex >= total) {
      if (guides && preset.paper !== 'roll') {
        const c = cells[i];
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(15,23,42,0.18)';
        ctx.strokeRect(c.x * s, c.y * s, c.w * s, c.h * s);
        ctx.restore();
      }
      continue;
    }
    const row = rowForLabel(doc, globalIndex);
    drawLabel(ctx, cells[i].x, cells[i].y, cells[i].w, cells[i].h, doc.design, row, s, cache, logo);
  }
  return canvas;
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Export every sheet as PNG (one file per sheet). */
export async function exportPngSheets(doc: LabelSheetDoc, preset: SheetPreset, cache: CodeAssetCache, logo: LogoCache | null, s = 8): Promise<number> {
  const sheets = sheetsNeeded(doc, preset);
  let done = 0;
  for (let i = 0; i < sheets; i++) {
    const canvas = document.createElement('canvas');
    renderSheetToCanvas(canvas, { doc, preset, sheetIndex: i, s, cache, logo });
    const url = canvas.toDataURL('image/png');
    triggerDownload(url, `qrendless-label-sheet-${i + 1}.png`);
    done++;
    await new Promise((r) => setTimeout(r, 150)); // browser download pacing
  }
  return done;
}

/** Print-perfect PDF: one page per sheet at true page scale (mm-exact). */
export async function exportSheetPdf(
  doc: LabelSheetDoc,
  preset: SheetPreset,
  cache: CodeAssetCache,
  logo: LogoCache | null,
  quality: 'standard' | 'high' = 'standard',
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const s = quality === 'high' ? 12 : 8; // px per mm → ~305 / ~203 DPI
  const sheets = sheetsNeeded(doc, preset);
  const pdf = new jsPDF({
    unit: 'mm',
    format: [round2(preset.pageW), round2(preset.pageH)],
    orientation: preset.pageW > preset.pageH ? 'landscape' : 'portrait',
    compress: true,
  });
  for (let i = 0; i < sheets; i++) {
    if (i > 0) pdf.addPage([round2(preset.pageW), round2(preset.pageH)], preset.pageW > preset.pageH ? 'landscape' : 'portrait');
    // Rasterize each cell at export scale and place it at the exact mm rect.
    const cells = sheetCells(preset);
    const per = cells.length;
    const total = labelsCount(doc);
    if (preset.paper === 'roll') {
      // The page IS the label — draw it full-bleed.
      const canvas = document.createElement('canvas');
      renderSheetToCanvas(canvas, { doc, preset, sheetIndex: i, s, cache, logo });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, preset.pageW, preset.pageH, undefined, 'FAST');
      continue;
    }
    for (let c = 0; c < per; c++) {
      const globalIndex = i * per + c;
      if (globalIndex >= total) break;
      const cell = cells[c];
      const canvas = document.createElement('canvas');
      const cs = s; // cell-local scale == page scale
      canvas.width = Math.round(cell.w * cs);
      canvas.height = Math.round(cell.h * cs);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = doc.design.bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const row = rowForLabel(doc, globalIndex);
      drawLabel(ctx, 0, 0, cell.w, cell.h, doc.design, row, cs, cache, logo);
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', cell.x, cell.y, cell.w, cell.h, undefined, 'FAST');
    }
  }
  pdf.save('qrendless-label-sheets.pdf');
}

function round2(n: number): number { return Math.round(n * 100) / 100; }

// ─── CSV import ──────────────────────────────────────────────────────────────

/**
 * Parse pasted CSV into rows. Header optional — a line whose first cell is
 * "title" (case-insensitive) is treated as a header and skipped. Supported
 * columns: title, subtitle, price, barcode, qr. Delimiters: comma,
 * semicolon or tab. Max 500 rows.
 */
export function parseCsvRows(text: string, maxRows = 500): LabelRow[] {
  const out: LabelRow[] = [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  for (const line of lines) {
    if (out.length >= maxRows) break;
    const cells = splitCsvLine(line);
    if (cells.length === 0) continue;
    const first = cells[0].trim().toLowerCase();
    if (first === 'title' || first === 'name' || first === 'product') continue; // header
    const [title = '', subtitle = '', price = '', barcode = '', qr = ''] = cells;
    out.push({
      id: `r${out.length + 1}-${Date.now().toString(36)}`,
      title: title.trim(),
      subtitle: subtitle.trim(),
      price: price.trim(),
      barcode: barcode.trim(),
      qr: qr.trim(),
    });
  }
  return out;
}

function splitCsvLine(line: string): string[] {
  const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

// ─── Defaults ────────────────────────────────────────────────────────────────

let rowSeq = 0;
export function newRow(partial: Partial<LabelRow> = {}): LabelRow {
  rowSeq += 1;
  return {
    id: `row-${rowSeq}-${Math.random().toString(36).slice(2, 8)}`,
    title: '',
    subtitle: '',
    price: '',
    barcode: '',
    qr: '',
    ...partial,
  };
}

export function defaultDesign(): LabelDesign {
  return {
    brand: 'SUNRISE HONEY CO.',
    brandSize: 7,
    title: 'Wildflower Honey',
    titleSize: 13,
    subtitle: 'Raw · Unfiltered · 340 g',
    subtitleSize: 7.5,
    price: '$ 8.50',
    priceSize: 12,
    fontFamily: 'Inter',
    brandColor: '#7c2d12',
    titleColor: '#1c1917',
    subColor: '#57534e',
    priceColor: '#b45309',
    bgColor: '#fffbeb',
    accentColor: '#d97706',
    align: 'center',
    borderStyle: 'solid',
    showDivider: true,
    uppercaseBrand: true,
    logo: null,
    barcode: { on: true, type: 'code128', showText: true },
    qr: { on: true, data: 'https://qrendless.pro', ecc: 'M' },
  };
}

export function defaultDoc(): LabelSheetDoc {
  return {
    sheetId: 'avery-5160',
    design: defaultDesign(),
    rows: [
      newRow({ title: 'Wildflower Honey', subtitle: 'Raw · Unfiltered · 340 g', price: '$ 8.50', barcode: 'QRS-0001' }),
      newRow({ title: 'Clover Honey', subtitle: 'Raw · Unfiltered · 340 g', price: '$ 9.20', barcode: 'QRS-0002' }),
      newRow({ title: 'Orange Blossom', subtitle: 'Raw · Unfiltered · 340 g', price: '$ 10.40', barcode: 'QRS-0003' }),
    ],
    fillMode: 'rows',
    copies: 12,
  };
}

// ─── Persistence ─────────────────────────────────────────────────────────────

const STORE_KEY = 'labelSheetStudioDoc.v1';

export function saveDoc(doc: LabelSheetDoc): void {
  if (typeof window === 'undefined') return;
  try {
    // Strip the logo if it is huge (keep localStorage fast and safe).
    const clone: LabelSheetDoc = { ...doc, design: { ...doc.design } };
    if (clone.design.logo && clone.design.logo.length > 1_200_000) {
      clone.design.logo = null;
    }
    window.localStorage.setItem(STORE_KEY, JSON.stringify(clone));
  } catch { /* quota — skip persistence */ }
}

export function loadDoc(): LabelSheetDoc | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LabelSheetDoc;
    if (!parsed || !parsed.design || !Array.isArray(parsed.rows)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearStoredDoc(): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
}

/** Kick off web-font loading for the design's family (canvas + PDF fidelity). */
export function ensureDesignFonts(design: LabelDesign): Promise<boolean> {
  return ensureFontsNow([{ font: design.fontFamily, weight: 400 }, { font: design.fontFamily, weight: 700 }]);
}
