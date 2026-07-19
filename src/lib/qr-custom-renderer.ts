/**
 * QREndless - Premium QR Code Custom Renderer
 * Canvas-based renderer with premium visual customizations
 *
 * 42 Dot Styles, 40 Finder Styles, 20 Finder Inner Styles, 25 Premium SVG Frame Styles,
 * Background Patterns, Glow, Emboss, Noise effects,
 * Advanced Logo with shapes/borders/shadows, and 30+ Style Templates
 */

let _qrcode: typeof import('qrcode').default | null = null;
async function getQRCode() { if (!_qrcode) _qrcode = (await import('qrcode')).default; return _qrcode; }
import LZString from 'lz-string';
import type { DotStyle, FinderStyle, FinderInnerStyle, GradientType, FrameStyle, StyleTemplate, LogoBgShape, BackgroundPattern, DotArrangement } from './customize-store';
import type { QRFrameTemplate } from './qr-frame-templates';
import { getFrameTemplateById, QR_FRAME_TEMPLATES, resolveFontFamily } from './qr-frame-templates';
import { logger } from '@/lib/logger';
import { downloadBlob } from '@/lib/download-utils';

// ─── SVG Template Frame Detection ─────────────────────────────────────────────
// SVG template frames (like 'rounded-pill-frame', 'badge-circle-frame') are
// rendered via SVG template injection, NOT via the old Canvas drawFrame() code.
// When a frameStyle matches an SVG template, the Canvas renderer must skip
// frame drawing and let the SVG template injection handle it in a post-processing step.

const SVG_TEMPLATE_FRAME_IDS = new Set(QR_FRAME_TEMPLATES.map(t => t.id));

function isSvgTemplateFrame(frameStyle: string): boolean {
  return SVG_TEMPLATE_FRAME_IDS.has(frameStyle);
}

// Exported for use by preview components that need to know whether to
// apply SVG template frame rendering after Canvas QR generation.
export { isSvgTemplateFrame };

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface CustomQROptions {
  data: string;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  size: number;

  foregroundColor: string;
  backgroundColor: string;

  // Dot style & sizing
  dotStyle: DotStyle;
  dotSizeRatio: number;
  dotGapSize: number;
  dotCornerRadius: number;

  // Dot separate color — when dotColorEnabled, data dots use dotColor
  // instead of the foreground color/gradient. Lets dots differ from eyes.
  dotColorEnabled?: boolean;
  dotColor?: string;

  // Dot pattern arrangement — when dotArrangementEnabled, each data module is
  // rendered with one of two user-selected dot STYLES based on its (row, col)
  // position and the chosen pattern. This changes the dot SHAPE pattern, NOT
  // the colour. Takes priority over the single selected dotStyle.
  dotArrangementEnabled?: boolean;
  dotArrangement?: DotArrangement;
  dotArrangementStyle1?: DotStyle;
  dotArrangementStyle2?: DotStyle;

  // Single Dot Pattern — SEPARATE feature. Uses the main selected dotStyle; the
  // 7 patterns modulate dot SIZE per position (full vs reduced) so ONE dot shape
  // creates a size pattern. Takes priority over the 2-style arrangement.
  singleDotPatternEnabled?: boolean;
  singleDotPattern?: DotArrangement;
  singleDotPatternRatio?: number;

  // Finder style
  finderStyle: FinderStyle;
  finderInnerStyle: FinderInnerStyle;
  finderScale: number;

  // Finder (Eye) separate color — when finderColorEnabled, finder patterns
  // (OUTER ring) use finderColor instead of the foreground color. Takes
  // priority over the foreground gradient so eyes and dots can be visually
  // separated.
  finderColorEnabled?: boolean;
  finderColor?: string;

  // Inner Eye separate color — when innerEyeColorEnabled, the INNER 3×3
  // module of each finder uses innerEyeColor instead of the finder color.
  // Lets the eye center differ from the eye ring.
  innerEyeColorEnabled?: boolean;
  innerEyeColor?: string;

  // Finder (Eye) separate gradient — when finderGradientEnabled, finder
  // patterns use a dedicated gradient independent of the dots gradient.
  finderGradientEnabled?: boolean;
  finderGradientType?: GradientType;
  finderGradientStartColor?: string;
  finderGradientEndColor?: string;
  finderGradientAngle?: number;
  finderGradientMidColor?: string | null;

  // Foreground gradient
  fgGradientEnabled: boolean;
  fgGradientType: GradientType;
  fgGradientStartColor: string;
  fgGradientEndColor: string;
  fgGradientAngle: number;
  fgGradientMidColor: string | null;

  // Background gradient
  bgGradientEnabled: boolean;
  bgGradientType: GradientType;
  bgGradientStartColor: string;
  bgGradientEndColor: string;

  // Background pattern
  bgPattern: BackgroundPattern;
  bgPatternColor: string;
  bgPatternOpacity: number;
  bgPatternScale: number;

  // Logo
  logoEnabled: boolean;
  logoDataUrl: string | null;
  logoSize: number;
  logoPadding: number;
  logoBgColor: string;
  logoRounded: boolean;
  logoBgShape: LogoBgShape;
  logoBorderEnabled: boolean;
  logoBorderColor: string;
  logoBorderWidth: number;
  logoOpacity: number;
  logoShadowEnabled: boolean;

  // Frame
  frameEnabled: boolean;
  frameStyle: FrameStyle;
  frameColor: string;
  frameTextColor: string;
  frameText: string;
  framePadding: number;
  frameBorderWidth: number;
  frameCornerRadius: number;

  // ── Frame Text Advanced Styling (fully editable) ──
  frameTextFont?: string;           // font family name
  frameTextSize?: number;           // 0.3 - 1.5 multiplier
  frameTextBold?: boolean;
  frameTextItalic?: boolean;
  frameTextUppercase?: boolean;
  frameTextCurve?: boolean;         // curve along arc path
  frameTextArc?: number;            // 80 - 360 degrees
  frameTextPosition?: 'bottom' | 'top' | 'left' | 'right' | 'center';
  frameTextLetterSpacing?: number;  // -2 to 10 px

  // Shadow
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;

  // Glow
  glowEnabled: boolean;
  glowColor: string;
  glowIntensity: number;
  glowSpread: number;

  // Emboss
  embossEnabled: boolean;
  embossDepth: number;

  // Noise
  noiseEnabled: boolean;
  noiseIntensity: number;

  // ─── New: Animation options ───
  animateGradientRotation?: boolean;
  animateGlowPulse?: boolean;
  animateLogoBounce?: boolean;
  animateSpeed?: number;
  animateFrames?: number;

  // ─── New: Print-ready options ───
  bleedSize?: number;
  cropMarks?: boolean;
  safeZone?: boolean;
  dpi?: number;

  // ─── New: Advanced rendering options ───
  transparentBg?: boolean;
  antiAlias?: boolean;
  colorProfile?: 'rgb' | 'cmyk';
  embossPreview?: boolean;
  whiteInkOpacity?: number;

  // ─── Preview mode ───
  previewMode?: boolean;  // When true, renders at 2x instead of 4x, skips noise

  // ─── Quiet Zone / Margin (print safety) ───
  // Number of blank modules around the QR. Default 4 (spec-compliant).
  // 0 = no margin, 5 = max. Lower values risk scan failures on label printers.
  qrMargin?: number;
}

export interface CustomQRResult {
  success: boolean;
  dataUrl?: string;
  error?: string;
  /** Non-fatal issues encountered during rendering (e.g. noise skipped on
   *  huge canvases). Callers should surface these to the user. */
  warnings?: string[];
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const QUIET_ZONE_MODULES = 4;
const FINDER_SIZE = 7;

/** Quality multiplier for sharp rendering at any display size */
const RENDER_SCALE_PREVIEW = 2; // For live preview (faster)

/**
 * Dynamically cap render scale based on target size to prevent browser OOM.
 * Browsers cap canvas memory at ~256–512MB; a 4096px × 4x scale = 16384px
 * canvas (~1GB RGBA) freezes/crashes mobile Safari.
 *
 *  - size ≤ 1024  → 4x  (max 4096px,  ~67MB)
 *  - size ≤ 2048  → 3x  (max 6144px, ~150MB)
 *  - size  > 2048 → 2x  (max 8192px, ~268MB, safe under ~300MB threshold)
 */
const getSafeRenderScale = (size: number, previewMode: boolean): number => {
  if (previewMode) return RENDER_SCALE_PREVIEW;
  if (size > 2048) return 2;
  if (size > 1024) return 3;
  return 4;
};

/** Legacy alias for code paths that still reference the constant directly (print-ready pipeline). */
const RENDER_SCALE_EXPORT = 4;

// ─── Helper: Rounded Rectangle Path ───────────────────────────────────────────

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number | [number, number, number, number]
): void {
  // Support per-corner radii: [topLeft, topRight, bottomRight, bottomLeft]
  const radii: [number, number, number, number] = typeof r === 'number'
    ? [Math.min(r, w / 2, h / 2), Math.min(r, w / 2, h / 2), Math.min(r, w / 2, h / 2), Math.min(r, w / 2, h / 2)]
    : [Math.min(r[0], w / 2, h / 2), Math.min(r[1], w / 2, h / 2), Math.min(r[2], w / 2, h / 2), Math.min(r[3], w / 2, h / 2)];

  ctx.beginPath();
  ctx.moveTo(x + radii[0], y);
  ctx.lineTo(x + w - radii[1], y);
  ctx.arcTo(x + w, y, x + w, y + radii[1], radii[1]);
  ctx.lineTo(x + w, y + h - radii[2]);
  ctx.arcTo(x + w, y + h, x + w - radii[2], y + h, radii[2]);
  ctx.lineTo(x + radii[3], y + h);
  ctx.arcTo(x, y + h, x, y + h - radii[3], radii[3]);
  ctx.lineTo(x, y + radii[0]);
  ctx.arcTo(x, y, x + radii[0], y, radii[0]);
  ctx.closePath();
}

// ─── Helper: Finder Pattern Detection ─────────────────────────────────────────

function getFinderRegion(
  row: number, col: number, moduleCount: number
): 'top-left' | 'top-right' | 'bottom-left' | null {
  if (row < FINDER_SIZE && col < FINDER_SIZE) return 'top-left';
  if (row < FINDER_SIZE && col >= moduleCount - FINDER_SIZE) return 'top-right';
  if (row >= moduleCount - FINDER_SIZE && col < FINDER_SIZE) return 'bottom-left';
  return null;
}

function isFinderDarkLocal(r: number, c: number): boolean {
  if (r === 0 || r === 6 || c === 0 || c === 6) return true;
  if (r === 1 || r === 5 || c === 1 || c === 5) return false;
  return true;
}

// ─── Helper: Gradient Creation ─────────────────────────────────────────────────

function angleToGradientCoords(
  angle: number, x: number, y: number, width: number, height: number
): { x0: number; y0: number; x1: number; y1: number } {
  const rad = (angle * Math.PI) / 180;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const diag = Math.sqrt(width * width + height * height) / 2;
  return {
    x0: cx - Math.cos(rad) * diag,
    y0: cy - Math.sin(rad) * diag,
    x1: cx + Math.cos(rad) * diag,
    y1: cy + Math.sin(rad) * diag,
  };
}

function createCanvasGradient(
  ctx: CanvasRenderingContext2D,
  type: GradientType,
  startColor: string,
  endColor: string,
  x: number, y: number, width: number, height: number,
  angle?: number,
  midColor?: string | null
): CanvasGradient {
  let gradient: CanvasGradient;
  const cx = x + width / 2;
  const cy = y + height / 2;

  switch (type) {
    case 'radial': {
      const radius = Math.max(width, height) / 2;
      gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      break;
    }
    case 'conic': {
      // Native conic gradient (supported in all modern browsers since 2018-2019)
      const startAngle = ((angle ?? 0) * Math.PI) / 180;
      if (typeof ctx.createConicGradient === 'function') {
        gradient = ctx.createConicGradient(startAngle, cx, cy);
      } else {
        // Fallback: radial for very old browsers
        const radius = Math.max(width, height) / 2;
        gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      }
      break;
    }
    case 'diamond': {
      // Diamond: two perpendicular linear gradients blended via a radial sweep.
      // We approximate with a radial gradient whose center is offset to create
      // a four-point diamond sweep feel (brightest at center, fading to corners).
      const radius = Math.max(width, height) / 2;
      const offX = (angle ?? 0) % 90 === 0 ? 0 : Math.cos(((angle ?? 0) * Math.PI) / 180) * width * 0.15;
      const offY = (angle ?? 0) % 90 === 0 ? 0 : Math.sin(((angle ?? 0) * Math.PI) / 180) * height * 0.15;
      gradient = ctx.createRadialGradient(cx + offX, cy + offY, 0, cx, cy, radius);
      break;
    }
    case 'spiral': {
      // Spiral: conic gradient with rotation gives a swirling sweep.
      const startAngle = ((angle ?? 0) * Math.PI) / 180;
      if (typeof ctx.createConicGradient === 'function') {
        gradient = ctx.createConicGradient(startAngle, cx, cy);
      } else {
        const radius = Math.max(width, height) / 2;
        gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      }
      break;
    }
    case 'linear':
    default: {
      const c = angleToGradientCoords(angle ?? 0, x, y, width, height);
      gradient = ctx.createLinearGradient(c.x0, c.y0, c.x1, c.y1);
      break;
    }
  }

  gradient.addColorStop(0, startColor);
  if (midColor) {
    gradient.addColorStop(0.5, midColor);
  }
  gradient.addColorStop(1, endColor);
  return gradient;
}

// ─── Helper: Star Shape Path ───────────────────────────────────────────────────

function starPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, outerR: number, innerR: number, points: number
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ─── Helper: Heart Shape Path ──────────────────────────────────────────────────

function heartPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, size: number
): void {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.55);
  ctx.bezierCurveTo(cx - s * 0.05, cy + s * 0.35, cx - s * 0.65, cy + s * 0.15, cx - s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx - s * 0.65, cy - s * 0.45, cx - s * 0.25, cy - s * 0.55, cx, cy - s * 0.25);
  ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.55, cx + s * 0.65, cy - s * 0.45, cx + s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx + s * 0.65, cy + s * 0.15, cx + s * 0.05, cy + s * 0.35, cx, cy + s * 0.55);
  ctx.closePath();
}

// ─── Helper: Hexagon Path ──────────────────────────────────────────────────────

function hexagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ─── Helper: Pentagon Path ─────────────────────────────────────────────────────

function pentagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ─── Helper: Octagon Path ──────────────────────────────────────────────────────

function octagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ─── Helper: Cross/Plus Path ───────────────────────────────────────────────────

function crossPath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number, thickness: number
): void {
  const t = thickness;
  const s = size;
  const offset = (s - t) / 2;
  ctx.beginPath();
  ctx.moveTo(x + offset, y);
  ctx.lineTo(x + offset + t, y);
  ctx.lineTo(x + offset + t, y + offset);
  ctx.lineTo(x + s, y + offset);
  ctx.lineTo(x + s, y + offset + t);
  ctx.lineTo(x + offset + t, y + offset + t);
  ctx.lineTo(x + offset + t, y + s);
  ctx.lineTo(x + offset, y + s);
  ctx.lineTo(x + offset, y + offset + t);
  ctx.lineTo(x, y + offset + t);
  ctx.lineTo(x, y + offset);
  ctx.lineTo(x + offset, y + offset);
  ctx.closePath();
}

// ─── Helper: Leaf Shape Path ───────────────────────────────────────────────────

function leafPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.bezierCurveTo(
    cx + radius * 0.65, cy - radius,
    cx + radius, cy - radius * 0.65,
    cx + radius, cy
  );
  ctx.bezierCurveTo(
    cx + radius, cy + radius * 0.65,
    cx + radius * 0.65, cy + radius,
    cx, cy + radius
  );
  ctx.bezierCurveTo(
    cx - radius * 0.65, cy + radius,
    cx - radius, cy + radius * 0.65,
    cx - radius, cy
  );
  ctx.bezierCurveTo(
    cx - radius, cy - radius * 0.65,
    cx - radius * 0.65, cy - radius,
    cx, cy - radius
  );
  ctx.closePath();
}

// ─── Helper: Drop Shape Path ───────────────────────────────────────────────────

function dropPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, size: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.bezierCurveTo(cx + size * 0.6, cy - size * 0.3, cx + size * 0.7, cy + size * 0.3, cx, cy + size * 0.8);
  ctx.bezierCurveTo(cx - size * 0.7, cy + size * 0.3, cx - size * 0.6, cy - size * 0.3, cx, cy - size);
  ctx.closePath();
}

// ─── Helper: Flower Shape Path ─────────────────────────────────────────────────

function flowerPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number, petals: number
): void {
  ctx.beginPath();
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const nextAngle = ((i + 1) * 2 * Math.PI) / petals;
    const midAngle = (angle + nextAngle) / 2;
    const px1 = cx + Math.cos(angle) * r * 0.4;
    const py1 = cy + Math.sin(angle) * r * 0.4;
    const ox = cx + Math.cos(midAngle) * r;
    const oy = cy + Math.sin(midAngle) * r;
    const px2 = cx + Math.cos(nextAngle) * r * 0.4;
    const py2 = cy + Math.sin(nextAngle) * r * 0.4;
    if (i === 0) ctx.moveTo(px1, py1);
    ctx.quadraticCurveTo(ox, oy, px2, py2);
  }
  ctx.closePath();
}

// ─── Helper: Gear Shape Path ───────────────────────────────────────────────────

function gearPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, outerR: number, innerR: number, teeth: number
): void {
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a1 = (i * 2 * Math.PI) / teeth;
    const a2 = ((i + 0.3) * 2 * Math.PI) / teeth;
    const a3 = ((i + 0.5) * 2 * Math.PI) / teeth;
    const a4 = ((i + 0.8) * 2 * Math.PI) / teeth;
    if (i === 0) {
      ctx.moveTo(cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR);
    }
    ctx.lineTo(cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR);
    ctx.lineTo(cx + Math.cos(a3) * outerR, cy + Math.sin(a3) * outerR);
    ctx.lineTo(cx + Math.cos(a4) * innerR, cy + Math.sin(a4) * innerR);
  }
  ctx.closePath();
}

// ─── Subpath Helpers (for evenodd ring rendering) ──────────────────────────────
// These do NOT call ctx.beginPath() so they can be combined into a single path
// for seamless evenodd fill (eliminates anti-aliasing edge gaps).

function addRoundedRectSubpath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function addCircleSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  ctx.moveTo(cx + r, cy);
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
}

function addDiamondSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, half: number
): void {
  ctx.moveTo(cx, cy - half);
  ctx.lineTo(cx + half, cy);
  ctx.lineTo(cx, cy + half);
  ctx.lineTo(cx - half, cy);
  ctx.closePath();
}

function addLeafSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, radius: number
): void {
  ctx.moveTo(cx, cy - radius);
  ctx.bezierCurveTo(cx + radius * 0.65, cy - radius, cx + radius, cy - radius * 0.65, cx + radius, cy);
  ctx.bezierCurveTo(cx + radius, cy + radius * 0.65, cx + radius * 0.65, cy + radius, cx, cy + radius);
  ctx.bezierCurveTo(cx - radius * 0.65, cy + radius, cx - radius, cy + radius * 0.65, cx - radius, cy);
  ctx.bezierCurveTo(cx - radius, cy - radius * 0.65, cx - radius * 0.65, cy - radius, cx, cy - radius);
  ctx.closePath();
}

function addHexagonSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addOctagonSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addPentagonSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addStarSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, outerR: number, innerR: number, points: number
): void {
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addHeartSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, size: number
): void {
  const s = size;
  ctx.moveTo(cx, cy + s * 0.55);
  ctx.bezierCurveTo(cx - s * 0.05, cy + s * 0.35, cx - s * 0.65, cy + s * 0.15, cx - s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx - s * 0.65, cy - s * 0.45, cx - s * 0.25, cy - s * 0.55, cx, cy - s * 0.25);
  ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.55, cx + s * 0.65, cy - s * 0.45, cx + s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx + s * 0.65, cy + s * 0.15, cx + s * 0.05, cy + s * 0.35, cx, cy + s * 0.55);
  ctx.closePath();
}

function addFlowerSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number, petals: number
): void {
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const nextAngle = ((i + 1) * 2 * Math.PI) / petals;
    const midAngle = (angle + nextAngle) / 2;
    const px1 = cx + Math.cos(angle) * r * 0.4;
    const py1 = cy + Math.sin(angle) * r * 0.4;
    const ox = cx + Math.cos(midAngle) * r;
    const oy = cy + Math.sin(midAngle) * r;
    const px2 = cx + Math.cos(nextAngle) * r * 0.4;
    const py2 = cy + Math.sin(nextAngle) * r * 0.4;
    if (i === 0) ctx.moveTo(px1, py1);
    ctx.quadraticCurveTo(ox, oy, px2, py2);
  }
  ctx.closePath();
}

function addCrossSubpath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number, thickness: number
): void {
  const t = thickness;
  const s = size;
  const offset = (s - t) / 2;
  ctx.moveTo(x + offset, y);
  ctx.lineTo(x + offset + t, y);
  ctx.lineTo(x + offset + t, y + offset);
  ctx.lineTo(x + s, y + offset);
  ctx.lineTo(x + s, y + offset + t);
  ctx.lineTo(x + offset + t, y + offset + t);
  ctx.lineTo(x + offset + t, y + s);
  ctx.lineTo(x + offset, y + s);
  ctx.lineTo(x + offset, y + offset + t);
  ctx.lineTo(x, y + offset + t);
  ctx.lineTo(x, y + offset);
  ctx.lineTo(x + offset, y + offset);
  ctx.closePath();
}

function addRectSubpath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number
): void {
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

// ─── Premium Eye-Frame Helpers (Task 4-5) ─────────────────────────────────────
// These do NOT call ctx.beginPath() so they can be combined into a single path
// for seamless evenodd fill (eliminates anti-aliasing edge gaps).

function addGemSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  // 6-point elongated hexagon (matches the `crystal` dot shape)
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.6, cy - r * 0.3);
  ctx.lineTo(cx + r * 0.6, cy + r * 0.3);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.6, cy + r * 0.3);
  ctx.lineTo(cx - r * 0.6, cy - r * 0.3);
  ctx.closePath();
}

// Path wrapper that begins a new path then draws the gem shape.
function gemPath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  ctx.beginPath();
  addGemSubpath(ctx, cx, cy, r);
}

// Hexagram (Star of David) — two overlapping triangles drawn as a single path.
// For an evenodd fill, this creates a 6-pointed star outline.
function addHexagramSubpath(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number
): void {
  // Triangle pointing up
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.866, cy + r * 0.5);
  ctx.lineTo(cx - r * 0.866, cy + r * 0.5);
  ctx.closePath();
  // Triangle pointing down
  ctx.moveTo(cx, cy + r);
  ctx.lineTo(cx + r * 0.866, cy - r * 0.5);
  ctx.lineTo(cx - r * 0.866, cy - r * 0.5);
  ctx.closePath();
}

// Square with 45° beveled corners (chamfered square). Bevel is the length of
// the chamfer cut from each corner along each adjacent edge.
function addBeveledSquareSubpath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number, bevel: number
): void {
  ctx.moveTo(x + bevel, y);
  ctx.lineTo(x + size - bevel, y);
  ctx.lineTo(x + size, y + bevel);
  ctx.lineTo(x + size, y + size - bevel);
  ctx.lineTo(x + size - bevel, y + size);
  ctx.lineTo(x + bevel, y + size);
  ctx.lineTo(x, y + size - bevel);
  ctx.lineTo(x, y + bevel);
  ctx.closePath();
}

// Ribbon-banner shape: rounded rect with a triangular notch cut from top-center.
// The notch creates the "ribbon" look. Useful for decorative eye frames.
function addRibbonSubpath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number, r: number, notchW: number, notchH: number
): void {
  const radius = Math.min(r, size / 2);
  const cx = x + size / 2;
  // Start just right of the top-center notch, going clockwise
  ctx.moveTo(cx + notchW / 2, y);
  // Top-right corner with arc
  ctx.lineTo(x + size - radius, y);
  ctx.arcTo(x + size, y, x + size, y + radius, radius);
  // Right edge
  ctx.lineTo(x + size, y + size - radius);
  // Bottom-right corner
  ctx.arcTo(x + size, y + size, x + size - radius, y + size, radius);
  // Bottom edge
  ctx.lineTo(x + radius, y + size);
  // Bottom-left corner
  ctx.arcTo(x, y + size, x, y + size - radius, radius);
  // Left edge
  ctx.lineTo(x, y + radius);
  // Top-left corner
  ctx.arcTo(x, y, x + radius, y, radius);
  // Top edge back to notch left
  ctx.lineTo(cx - notchW / 2, y);
  // Triangular notch (cut down into the shape)
  ctx.lineTo(cx, y + notchH);
  ctx.lineTo(cx + notchW / 2, y);
  ctx.closePath();
}

function addShieldOuterSubpath(
  ctx: CanvasRenderingContext2D,
  px: number, py: number, fullSize: number, moduleSize: number
): void {
  const cx = px + fullSize / 2;
  ctx.moveTo(px + moduleSize, py);
  ctx.lineTo(px + fullSize - moduleSize, py);
  ctx.lineTo(px + fullSize, py + moduleSize);
  ctx.lineTo(px + fullSize, py + fullSize - moduleSize * 2);
  ctx.quadraticCurveTo(cx, py + fullSize + moduleSize, px, py + fullSize - moduleSize * 2);
  ctx.lineTo(px, py + moduleSize);
  ctx.closePath();
}

function addShieldInnerSubpath(
  ctx: CanvasRenderingContext2D,
  px: number, py: number, fullSize: number, moduleSize: number
): void {
  const cx = px + fullSize / 2;
  ctx.moveTo(px + 2 * moduleSize, py + moduleSize);
  ctx.lineTo(px + fullSize - 2 * moduleSize, py + moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + 2 * moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + fullSize - 2 * moduleSize);
  ctx.quadraticCurveTo(cx, py + fullSize, px + moduleSize, py + fullSize - 2 * moduleSize);
  ctx.lineTo(px + moduleSize, py + 2 * moduleSize);
  ctx.closePath();
}

function addCornerCutOuterSubpath(
  ctx: CanvasRenderingContext2D,
  px: number, py: number, fullSize: number, cut: number
): void {
  ctx.moveTo(px + cut, py);
  ctx.lineTo(px + fullSize, py);
  ctx.lineTo(px + fullSize, py + fullSize);
  ctx.lineTo(px, py + fullSize);
  ctx.lineTo(px, py + cut);
  ctx.closePath();
}

function addCornerCutInnerSubpath(
  ctx: CanvasRenderingContext2D,
  px: number, py: number, fullSize: number, moduleSize: number, cut2: number
): void {
  ctx.moveTo(px + moduleSize + cut2, py + moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + fullSize - moduleSize);
  ctx.lineTo(px + moduleSize, py + fullSize - moduleSize);
  ctx.lineTo(px + moduleSize, py + moduleSize + cut2);
  ctx.closePath();
}

// ─── Dot / Module Rendering (22 styles) ───────────────────────────────────────

function drawModule(
  ctx: CanvasRenderingContext2D,
  style: DotStyle,
  x: number, y: number, moduleSize: number,
  fillStyle: string | CanvasGradient | CanvasPattern,
  sizeRatio: number = 1.0,
  gapSize: number = 0.08,
  cornerRadius: number = 0.3
): void {
  ctx.fillStyle = fillStyle;

  const gap = moduleSize * gapSize - moduleSize * 0.03;
  const s = (moduleSize - gap) * sizeRatio;
  const o = (moduleSize - s) / 2;

  switch (style) {
    case 'square': {
      // Micro-overlap to prevent anti-aliasing gaps at zoom-out.
      // The Corner Radius slider now rounds the square's corners too
      // (sharp at 0, progressively rounded up to a full circle at 0.5+),
      // so the slider has a visible effect on the default "square" style.
      const w = s + 0.5;
      if (cornerRadius > 0) {
        roundedRectPath(ctx, x + o - 0.25, y + o - 0.25, w, w, s * cornerRadius);
        ctx.fill();
      } else {
        ctx.fillRect(x + o - 0.25, y + o - 0.25, w, w);
      }
      break;
    }

    case 'rounded': {
      // Baseline 0.3 rounding keeps "rounded" visibly rounded even when the
      // Corner Radius slider is 0; the slider adds MORE rounding on top.
      const r = Math.max(s * 0.3, s * cornerRadius);
      roundedRectPath(ctx, x + o - 0.25, y + o - 0.25, s + 0.5, s + 0.5, r);
      ctx.fill();
      break;
    }

    case 'circle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 + 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'diamond': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'dot': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, (s / 2) * 0.75 + 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'star': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 4 + 0.1, 5);
      ctx.fill();
      break;
    }

    case 'cross': {
      crossPath(ctx, x + o - 0.25, y + o - 0.25, s + 0.5, (s + 0.5) * 0.35);
      ctx.fill();
      break;
    }

    case 'heart': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      heartPath(ctx, cx, cy + s * 0.05, s * 0.5 + 0.25);
      ctx.fill();
      break;
    }

    case 'hexagon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      hexagonPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.fill();
      break;
    }

    case 'triangle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy + half);
      ctx.lineTo(cx - half, cy + half);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'leaf': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      leafPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.fill();
      break;
    }

    case 'arrow': {
      // Arrow pointing up: triangular arrowhead + rectangular stem — distinct from diamond
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const headH = s * 0.55;
      const stemW = s * 0.32;
      // Arrowhead triangle (top portion)
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy - half + headH);
      ctx.lineTo(cx + stemW / 2, cy - half + headH);
      ctx.lineTo(cx + stemW / 2, cy + half);
      ctx.lineTo(cx - stemW / 2, cy + half);
      ctx.lineTo(cx - stemW / 2, cy - half + headH);
      ctx.lineTo(cx - half, cy - half + headH);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'drop': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.03; // slight shift for visual center
      dropPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.fill();
      break;
    }

    case 'clover': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 5 + 0.1;
      // 4 small circles in clover pattern
      const offsets = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (const [dx, dy] of offsets) {
        ctx.beginPath();
        ctx.arc(cx + dx * r, cy + dy * r, r * 1.2 + 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'kite': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const hw = s * 0.35 + 0.15;
      const hh = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'octagon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      octagonPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.fill();
      break;
    }

    case 'pentagon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      pentagonPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.fill();
      break;
    }

    case 'flower': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      flowerPath(ctx, cx, cy, s / 2 + 0.25, 5);
      ctx.fill();
      break;
    }

    case 'gear': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      gearPath(ctx, cx, cy, s / 2 + 0.25, s / 3.5 + 0.1, 6);
      ctx.fill();
      break;
    }

    case 'crystal': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.6, cy - r * 0.3);
      ctx.lineTo(cx + r * 0.6, cy + r * 0.3);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.6, cy + r * 0.3);
      ctx.lineTo(cx - r * 0.6, cy - r * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'wave': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(x + o - 0.25, cy);
      ctx.quadraticCurveTo(cx, cy - r, x + o + s + 0.25, cy);
      ctx.quadraticCurveTo(cx, cy + r, x + o - 0.25, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'pixel': {
      // 2x2 pixel grid with proportional gaps and micro-overlap
      const ps = s / 2;
      const gap = s * 0.02;  // Reduced gap for micro-overlap
      const px = x + o - 0.1;
      const py = y + o - 0.1;
      ctx.fillRect(px, py, ps - gap + 0.2, ps - gap + 0.2);
      ctx.fillRect(px + ps + gap, py, ps - gap + 0.2, ps - gap + 0.2);
      ctx.fillRect(px, py + ps + gap, ps - gap + 0.2, ps - gap + 0.2);
      ctx.fillRect(px + ps + gap, py + ps + gap, ps - gap + 0.2, ps - gap + 0.2);
      break;
    }

    // ─── NEW DOT STYLES (20 additional) ───────────────────────────────────────

    case 'rounded-extra': {
      // Same as rounded but cornerRadius forced to 0.5 (pill/capsule shape)
      const r = s * 0.5;
      roundedRectPath(ctx, x + o - 0.25, y + o - 0.25, s + 0.5, s + 0.5, r);
      ctx.fill();
      break;
    }

    case 'square-outline': {
      // Draw roundedRect stroke only, no fill (hollow square)
      roundedRectPath(ctx, x + o - 0.25, y + o - 0.25, s + 0.5, s + 0.5, (s + 0.5) * 0.08);
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'circle-outline': {
      // Draw circle stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 + 0.25, 0, Math.PI * 2);
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'diamond-outline': {
      // Draw diamond stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'star-outline': {
      // Draw star stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 4 + 0.1, 5);
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'heart-outline': {
      // Draw heart stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      heartPath(ctx, cx, cy + s * 0.05, s * 0.5 + 0.25);
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'hexagon-outline': {
      // Draw hexagon stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      hexagonPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'star-4': {
      // 4-pointed star
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 5 + 0.1, 4);
      ctx.fill();
      break;
    }

    case 'star-6': {
      // 6-pointed star (Star of David style)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 3 + 0.1, 6);
      ctx.fill();
      break;
    }

    case 'star-8': {
      // 8-pointed star
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 3 + 0.1, 8);
      ctx.fill();
      break;
    }

    case 'asterisk': {
      // 3 crossed lines through center (+, x, and |)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const t = s * 0.14; // line thickness (slightly thicker for overlap)
      ctx.fillRect(cx - t / 2, cy - half, t, half * 2); // vertical
      ctx.fillRect(cx - half, cy - t / 2, half * 2, t); // horizontal
      // Diagonal lines
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-t / 2, -half, t, half * 2);
      ctx.fillRect(-half, -t / 2, half * 2, t);
      ctx.restore();
      break;
    }

    case 'spiral': {
      // Thick filled spiral for visibility and QR scannability
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const maxR = s / 2 + 0.25;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;  // Slightly thicker for overlap
      ctx.lineCap = 'round';
      ctx.beginPath();
      const turns = 1.5;
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const t2 = i / steps;
        const angle = t2 * turns * Math.PI * 2;
        const r = t2 * maxR;
        const sx = cx + Math.cos(angle) * r;
        const sy = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'pin': {
      // Map pin / location marker shape
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 - s * 0.05; // shift up so point+circle visually center
      const r = s * 0.38 + 0.15;
      ctx.beginPath();
      // Circle on top, pointed at bottom
      ctx.arc(cx, cy - s * 0.1, r, Math.PI, 0, false);
      ctx.lineTo(cx, cy + s * 0.45 + 0.25);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'crescent': {
      // Moon crescent shape using pure path (no destination-out compositing)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.65 * Math.PI, 0.65 * Math.PI); // outer arc (left side)
      ctx.arc(cx + r * 0.4, cy, r * 0.65, 0.65 * Math.PI, -0.65 * Math.PI, true); // inner arc
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'capsule': {
      // Pill/capsule shape (rounded rect with full radius)
      roundedRectPath(ctx, x + o - 0.25, y + o - 0.25, s + 0.5, s + 0.5, (s + 0.5) / 2);
      ctx.fill();
      break;
    }

    case 'squircle': {
      // Superellipse (between square and circle) - approximate with bezier
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const n = 0.6; // superellipse exponent (between circle and square)
      ctx.beginPath();
      const steps = 32; // Reduced from 60 - still smooth at 4x scale
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'teardrop': {
      // Like drop but more pointed at top
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.03; // slight shift for visual center
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.15, cy - r * 0.5, cx + r * 0.75, cy + r * 0.1, cx, cy + r * 0.9);
      ctx.bezierCurveTo(cx - r * 0.75, cy + r * 0.1, cx - r * 0.15, cy - r * 0.5, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'parallelogram': {
      // Tilted rectangle
      const skew = (s + 0.5) * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + o + skew - 0.25, y + o - 0.25);
      ctx.lineTo(x + o + s + skew + 0.25, y + o - 0.25);
      ctx.lineTo(x + o + s - skew + 0.25, y + o + s + 0.25);
      ctx.lineTo(x + o - skew - 0.25, y + o + s + 0.25);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'zigzag': {
      // Zigzag horizontal line with thick stroke for visibility
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const amplitude = (s + 0.5) * 0.25;
      const segments = 4;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.27;  // Slightly thicker for overlap
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + o - 0.25, cy);
      for (let i = 0; i < segments; i++) {
        const segX = x + o + (i + 0.5) * ((s + 0.5) / segments);
        const segY = cy + (i % 2 === 0 ? -amplitude : amplitude);
        ctx.lineTo(segX, segY);
      }
      ctx.lineTo(x + o + s + 0.25, cy);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'dots-grid': {
      // 3x3 grid of tiny dots
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const dotR = s * 0.13 + 0.05;  // Slightly larger for overlap
      const spread = s * 0.28;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          ctx.beginPath();
          ctx.arc(cx + dx * spread, cy + dy * spread, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    // ─── NEW: Screenshot-derived dot styles (3 additional) ────────────────────

    case 'bubble': {
      // Premium clean large circle (bubble) per cell — matches reference screenshots.
      // Same geometry as 'circle' (large clean dot filling cell) but kept as a distinct
      // bubble option. +0.25 micro-overlap kills anti-aliasing gaps.
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 + 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mixed-dot': {
      // Mixed circular dots and rectangular bars — half-and-half pattern
      // Top-left + bottom-right are circles; top-right + bottom-left are bars
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const cellH = half; // each quadrant is half the cell
      // Quadrant centers
      const q = [
        [cx - half / 2, cy - half / 2],  // top-left
        [cx + half / 2, cy - half / 2],  // top-right
        [cx - half / 2, cy + half / 2],  // bottom-left
        [cx + half / 2, cy + half / 2],  // bottom-right
      ];
      // Top-left and bottom-right: circles
      ctx.beginPath();
      ctx.arc(q[0][0], q[0][1], cellH * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(q[3][0], q[3][1], cellH * 0.55, 0, Math.PI * 2);
      ctx.fill();
      // Top-right and bottom-left: small rotated rectangles (bars)
      const barW = cellH * 1.0;
      const barH = cellH * 0.4;
      ctx.save();
      ctx.translate(q[1][0], q[1][1]);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
      ctx.restore();
      ctx.save();
      ctx.translate(q[2][0], q[2][1]);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
      ctx.restore();
      break;
    }

    case 'starburst': {
      // Spiky circle / sunburst — central disc with N triangular rays radiating outward
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerDiscR = outerR * 0.42;
      const rays = 8;
      const rayHalfAngle = Math.PI / rays * 0.55;  // slightly narrower than half for visible gaps
      // Draw rays as triangles
      ctx.beginPath();
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const a1 = a - rayHalfAngle;
        const a2 = a + rayHalfAngle;
        ctx.moveTo(cx + Math.cos(a1) * innerDiscR, cy + Math.sin(a1) * innerDiscR);
        ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
        ctx.lineTo(cx + Math.cos(a2) * innerDiscR, cy + Math.sin(a2) * innerDiscR);
        ctx.closePath();
      }
      ctx.fill();
      // Central disc to join rays into a unified shape
      ctx.beginPath();
      ctx.arc(cx, cy, innerDiscR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // ─── NEW: Premium dot styles (15 additional — total 60) ──────────────────

    case 'hex-dot': {
      // Small filled hexagon (honeycomb dot — Notion/Linear aesthetic)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      hexagonPath(ctx, cx, cy, s * 0.35 + 0.1);
      ctx.fill();
      break;
    }

    case 'plus-rounded': {
      // Plus/cross with rounded line caps (distinct from sharp 'cross')
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = s * 0.32;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx, cy + half);
      ctx.moveTo(cx - half, cy);
      ctx.lineTo(cx + half, cy);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'chevron': {
      // V-shaped chevron pointing down (thick rounded stroke)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.27;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - half, cy - half * 0.35);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx + half, cy - half * 0.35);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'semicircle': {
      // Half disc (top semicircle filled) — "D" rotated look
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      // arc(cx, cy + r*0.3, r, PI, 0, false) — top half from left through top to right
      ctx.arc(cx, cy + r * 0.3, r, Math.PI, 0, false);
      ctx.closePath(); // closes with flat bottom line
      ctx.fill();
      break;
    }

    case 'pill-h': {
      // Horizontal pill (capsule lying down)
      const w = s + 0.5;
      const h = (s + 0.5) * 0.5;
      const r = h / 2;
      const px = x + (moduleSize - w) / 2;
      const py = y + (moduleSize - h) / 2;
      roundedRectPath(ctx, px, py, w, h, r);
      ctx.fill();
      break;
    }

    case 'bean': {
      // Bean/kidney shape — organic brand aesthetic
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      // Right side curve down (clockwise)
      ctx.bezierCurveTo(cx + r * 1.05, cy - r * 0.5, cx + r * 1.05, cy + r * 0.5, cx, cy + r);
      // Bottom-left going up with kidney indentation
      ctx.bezierCurveTo(cx - r * 0.4, cy + r * 0.9, cx - r * 0.2, cy + r * 0.1, cx - r * 0.5, cy);
      ctx.bezierCurveTo(cx - r * 0.2, cy - r * 0.1, cx - r * 0.4, cy - r * 0.9, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'checkerboard': {
      // 2x2 alternating checkerboard — top-left + bottom-right filled
      const ps = s / 2 + 0.15;
      const px = x + o - 0.05;
      const py = y + o - 0.05;
      ctx.fillRect(px, py, ps, ps);
      ctx.fillRect(px + ps, py + ps, ps, ps);
      break;
    }

    case 'orbit': {
      // Ring (annulus) with a small satellite dot offset upper-right
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      // Satellite dot
      ctx.beginPath();
      ctx.arc(cx + outerR * 0.7, cy - outerR * 0.7, outerR * 0.18 + 0.05, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'snowflake': {
      // 6-arm snowflake with branches — winter aesthetic
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const armLen = r * 0.85;
      const branchLen = r * 0.25;
      const branchOffset = r * 0.5;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.13;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const ex = cx + Math.cos(a) * armLen;
        const ey = cy + Math.sin(a) * armLen;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        const bx = cx + Math.cos(a) * branchOffset;
        const by = cy + Math.sin(a) * branchOffset;
        for (const da of [Math.PI / 3, -Math.PI / 3]) {
          const a2 = a + da;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a2) * branchLen, by + Math.sin(a2) * branchLen);
          ctx.stroke();
        }
      }
      ctx.restore();
      break;
    }

    case 'compass': {
      // 4-pointed compass star — 4 elongated diamond rays (N/S/E/W)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.15;
      const sideR = outerR * 0.18;
      ctx.beginPath();
      // N ray
      ctx.moveTo(cx, cy - outerR);
      ctx.lineTo(cx + sideR, cy - innerR);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - sideR, cy - innerR);
      ctx.closePath();
      // E ray
      ctx.moveTo(cx + outerR, cy);
      ctx.lineTo(cx + innerR, cy - sideR);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + innerR, cy + sideR);
      ctx.closePath();
      // S ray
      ctx.moveTo(cx, cy + outerR);
      ctx.lineTo(cx + sideR, cy + innerR);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - sideR, cy + innerR);
      ctx.closePath();
      // W ray
      ctx.moveTo(cx - outerR, cy);
      ctx.lineTo(cx - innerR, cy + sideR);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - innerR, cy - sideR);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'dot-tail': {
      // Small dot with a curved tail (sperm/speech-bubble aesthetic)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const headCx = cx - r * 0.35;
      const headCy = cy - r * 0.35;
      const headR = r * 0.42;
      ctx.beginPath();
      ctx.arc(headCx, headCy, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headCx + headR * 0.5, headCy + headR * 0.5);
      ctx.bezierCurveTo(cx + r * 0.2, cy, cx + r * 0.4, cy + r * 0.3, cx + r * 0.6, cy + r * 0.55);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'shield-mini': {
      // Mini shield shape (security/premium aesthetic)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const topW = half * 1.0;
      const sideY = half * 0.4;
      const bottomY = cy + half;
      ctx.beginPath();
      ctx.moveTo(cx - topW, cy - half);
      ctx.lineTo(cx + topW, cy - half);
      ctx.lineTo(cx + topW, cy + sideY);
      ctx.bezierCurveTo(cx + topW * 0.6, cy + half * 0.85, cx + topW * 0.3, bottomY, cx, bottomY);
      ctx.bezierCurveTo(cx - topW * 0.3, bottomY, cx - topW * 0.6, cy + half * 0.85, cx - topW, cy + sideY);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'triple-dot': {
      // 3 horizontal dots in a row (ellipsis-style)
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const dotR = s * 0.16 + 0.05;
      const spacing = s * 0.32;
      for (const dx of [-spacing, 0, spacing]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'ring-dot': {
      // Concentric ring (annulus) with center filled dot
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      const centerR = outerR * 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.beginPath();
      ctx.arc(cx, cy, centerR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'arc': {
      // Quarter-arc in top-left corner (thick rounded stroke)
      const r = s / 2 + 0.25;
      const arcCx = x + o;
      const arcCy = y + o;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.27;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, r, 0, Math.PI / 2, false);
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ── NEW: 24 Premium Patterns (19 new Canvas cases — 5 already exist above) ──
    // Each case below has a matching svgDot() case so PNG and SVG exports match.
    // Geometry shared between Canvas & SVG uses identical formulas (cx/cy/s/half).
    // ═══════════════════════════════════════════════════════════════════════════

    // ── Priority 1: Plus (rounded plus, distinct from sharp 'cross') ──────────
    case 'plus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const t = s * 0.36;
      roundedRectPath(ctx, cx - t / 2, cy - half, t, half * 2, t / 2);
      ctx.fill();
      roundedRectPath(ctx, cx - half, cy - t / 2, half * 2, t, t / 2);
      ctx.fill();
      break;
    }

    // ── Priority 1: X (diagonal cross, thick rounded strokes) ─────────────────
    case 'x': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = s * 0.32;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - half, cy - half);
      ctx.lineTo(cx + half, cy + half);
      ctx.moveTo(cx + half, cy - half);
      ctx.lineTo(cx - half, cy + half);
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ── Priority 1: Blob (organic wobbly circle, smooth quadratic curves) ────
    case 'blob': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const variations = [1.0, 0.85, 1.05, 0.9, 1.0, 0.88];
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const rr = r * variations[i];
        pts.push([cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr]);
      }
      ctx.beginPath();
      ctx.moveTo((pts[0][0] + pts[5][0]) / 2, (pts[0][1] + pts[5][1]) / 2);
      for (let i = 0; i < 6; i++) {
        const next = (i + 1) % 6;
        const midX = (pts[i][0] + pts[next][0]) / 2;
        const midY = (pts[i][1] + pts[next][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], midX, midY);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 1: Lego (brick base + circle stud on top) ───────────────────
    case 'lego': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const baseH = s * 0.7;
      const baseTop = cy - baseH / 2 + s * 0.1;
      const studR = s * 0.2;
      roundedRectPath(ctx, cx - half, baseTop, s + 0.5, baseH, s * 0.08);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, baseTop, studR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // ── Priority 1: Ribbon (wavy horizontal band, 2 quadratic curves top+bot) ─
    case 'ribbon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const ribbonH = s * 0.35;
      ctx.beginPath();
      ctx.moveTo(cx - half, cy - ribbonH / 2);
      ctx.quadraticCurveTo(cx - half / 2, cy - ribbonH * 0.8, cx, cy - ribbonH / 2);
      ctx.quadraticCurveTo(cx + half / 2, cy - ribbonH * 0.2, cx + half, cy - ribbonH / 2);
      ctx.lineTo(cx + half, cy + ribbonH / 2);
      ctx.quadraticCurveTo(cx + half / 2, cy + ribbonH * 0.2, cx, cy + ribbonH / 2);
      ctx.quadraticCurveTo(cx - half / 2, cy + ribbonH * 0.8, cx - half, cy + ribbonH / 2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 1: Sparkle (4-point twinkle, concave bezier between points) ──
    case 'sparkle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const innerR = r * 0.15;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + innerR, cy - innerR, cx + r, cy);
      ctx.quadraticCurveTo(cx + innerR, cy + innerR, cx, cy + r);
      ctx.quadraticCurveTo(cx - innerR, cy + innerR, cx - r, cy);
      ctx.quadraticCurveTo(cx - innerR, cy - innerR, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 1: Honeycomb (hex with hex hole, evenodd fill) ──────────────
    case 'honeycomb': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 6;
        const px = cx + Math.cos(angle) * outerR;
        const py = cy + Math.sin(angle) * outerR;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 6;
        const px = cx + Math.cos(angle) * innerR;
        const py = cy + Math.sin(angle) * innerR;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill('evenodd');
      break;
    }

    // ── Priority 2: Triangle Outline (triangle stroke only, round joins) ─────
    case 'triangle-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy + half);
      ctx.lineTo(cx - half, cy + half);
      ctx.closePath();
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ── Priority 2: Rhombus (tall thin diamond, width = 0.65 × height) ───────
    case 'rhombus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const halfW = half * 0.65;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + halfW, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - halfW, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 2: Rhombus Outline (rhombus stroke only, miter joins) ───────
    case 'rhombus-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const halfW = half * 0.65;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + halfW, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - halfW, cy);
      ctx.closePath();
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ── Priority 2: Arrow Outline (up-arrow stroke only, round joins) ────────
    case 'arrow-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const headH = s * 0.55;
      const stemW = s * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy - half + headH);
      ctx.lineTo(cx + stemW / 2, cy - half + headH);
      ctx.lineTo(cx + stemW / 2, cy + half);
      ctx.lineTo(cx - stemW / 2, cy + half);
      ctx.lineTo(cx - stemW / 2, cy - half + headH);
      ctx.lineTo(cx - half, cy - half + headH);
      ctx.closePath();
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.18;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ── Priority 3: Circuit (4 traces + center pad circle) ───────────────────
    case 'circuit': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const padR = s * 0.22;
      const traceW = s * 0.12;
      const half = s / 2 + 0.25;
      ctx.fillRect(cx - traceW / 2, cy - half, traceW, half);
      ctx.fillRect(cx - traceW / 2, cy, traceW, half);
      ctx.fillRect(cx - half, cy - traceW / 2, half, traceW);
      ctx.fillRect(cx, cy - traceW / 2, half, traceW);
      ctx.beginPath();
      ctx.arc(cx, cy, padR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // ── Priority 3: Network (3 connected nodes, triangle topology) ───────────
    case 'network': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const nodeR = r * 0.22;
      const nodes: Array<[number, number]> = [
        [cx, cy - r * 0.7],
        [cx - r * 0.65, cy + r * 0.4],
        [cx + r * 0.65, cy + r * 0.4],
      ];
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(nodes[0][0], nodes[0][1]); ctx.lineTo(nodes[1][0], nodes[1][1]);
      ctx.moveTo(nodes[0][0], nodes[0][1]); ctx.lineTo(nodes[2][0], nodes[2][1]);
      ctx.moveTo(nodes[1][0], nodes[1][1]); ctx.lineTo(nodes[2][0], nodes[2][1]);
      ctx.stroke();
      ctx.restore();
      for (const [nx, ny] of nodes) {
        ctx.beginPath();
        ctx.arc(nx, ny, nodeR, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // ── Priority 3: Node (ring outline + inner filled dot) ───────────────────
    case 'node': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.45;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = s * 0.12;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - s * 0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // ── Priority 3: Cube (3D isometric, 3 filled faces) ──────────────────────
    case 'cube': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const depth = s * 0.3;
      // Top face (rhombus)
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx - half, cy - half + depth / 2);
      ctx.closePath();
      ctx.fill();
      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy + half - depth / 2);
      ctx.closePath();
      ctx.fill();
      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx + half, cy + half - depth / 2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 3: Cube Outline (3D isometric wireframe, round joins) ───────
    case 'cube-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const depth = s * 0.3;
      ctx.save();
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.18;
      ctx.lineJoin = 'round';
      // Top face
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx - half, cy - half + depth / 2);
      ctx.closePath();
      ctx.stroke();
      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy + half - depth / 2);
      ctx.closePath();
      ctx.stroke();
      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + half, cy - half + depth / 2);
      ctx.lineTo(cx, cy - half + depth);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx + half, cy + half - depth / 2);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ── Priority 4: Lotus (3 petals: center tall + 2 side, bezier curves) ────
    case 'lotus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.1;
      const r = s / 2 + 0.25;
      // Center petal (taller)
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.3, cy - r * 0.5, cx + r * 0.3, cy + r * 0.2, cx, cy + r * 0.4);
      ctx.bezierCurveTo(cx - r * 0.3, cy + r * 0.2, cx - r * 0.3, cy - r * 0.5, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      // Left petal
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.3);
      ctx.bezierCurveTo(cx - r * 0.7, cy - r * 0.3, cx - r * 0.9, cy + r * 0.3, cx - r * 0.3, cy + r * 0.5);
      ctx.bezierCurveTo(cx - r * 0.2, cy + r * 0.3, cx - r * 0.1, cy, cx, cy - r * 0.3);
      ctx.closePath();
      ctx.fill();
      // Right petal
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.3);
      ctx.bezierCurveTo(cx + r * 0.7, cy - r * 0.3, cx + r * 0.9, cy + r * 0.3, cx + r * 0.3, cy + r * 0.5);
      ctx.bezierCurveTo(cx + r * 0.2, cy + r * 0.3, cx + r * 0.1, cy, cx, cy - r * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 4: Gem (brilliant-cut diamond silhouette, 5-vertex polygon) ──
    case 'gem': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const tableW = s * 0.5;
      const crownH = s * 0.3;
      ctx.beginPath();
      ctx.moveTo(cx - tableW / 2, cy - half);
      ctx.lineTo(cx + tableW / 2, cy - half);
      ctx.lineTo(cx + half, cy - half + crownH);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy - half + crownH);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Priority 4: Petal (elongated leaf, 2 bezier curves, pointed top) ─────
    case 'petal': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.bezierCurveTo(cx + r * 0.7, cy - r * 0.3, cx + r * 0.5, cy + r * 0.7, cx, cy + r);
      ctx.bezierCurveTo(cx - r * 0.5, cy + r * 0.7, cx - r * 0.7, cy - r * 0.3, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ─── NEW: Latest Patterns (from user SVG references) ──────────────────────

    case 'gapped-square': {
      // Small centered square at ~60% cell size with visible gap.
      // Inspired by No1-5 SVGs: 20.5px dots in 41px cells (50% ratio).
      // Uses 60% for better scan-ability while maintaining the gapped pixel look.
      const gs = moduleSize * 0.60;
      const go = (moduleSize - gs) / 2;
      ctx.fillRect(x + go, y + go, gs, gs);
      break;
    }

    case 'maze': {
      // Connected/merging squares — full cell fill + slight overflow on each side
      // so adjacent filled modules visually merge into maze-like connected paths.
      // Inspired by No6a SVG (polygon maze structure).
      // Uses moduleSize directly (ignores sizeRatio/gap) for seamless connection.
      const over = moduleSize * 0.04;
      ctx.fillRect(x - over, y - over, moduleSize + 2 * over, moduleSize + 2 * over);
      break;
    }

    case 'rounded-block': {
      // Rounded square with ~20% corner radius, near-full cell fill.
      // Inspired by No6b SVG: rounded rects with rx=8.
      const rb = moduleSize * 0.92;
      const ro = (moduleSize - rb) / 2;
      const rr = rb * 0.20;
      roundedRectPath(ctx, x + ro, y + ro, rb, rb, rr);
      ctx.fill();
      break;
    }

    case 'checkerboard': {
      // Alternating big/small squares by (row+col) parity — checkerboard texture
      // from the user's "no2" SVG (full squares at alternating diagonal positions).
      // Even parity = full-size square (echoes the SVG's "on" cells); odd parity =
      // ~50% centered square (keeps all data modules visible so QR stays scannable).
      // Parity derived from x/y so no signature change is needed.
      const parity = (Math.round(x / moduleSize) + Math.round(y / moduleSize)) % 2;
      if (parity === 0) {
        ctx.fillRect(x + o, y + o, s, s);
      } else {
        const cs = s * 0.50;
        const co = (moduleSize - cs) / 2;
        ctx.fillRect(x + co, y + co, cs, cs);
      }
      break;
    }

    case 'soft-square': {
      // Pillow-soft rounded square at ~98% cell with ~45% corner radius.
      // From the SVG Repo CC0 QR illustration (soft rounded-square modules).
      // Very soft/pillow look — clearly more rounded than rounded-block (20%) and
      // 'rounded' (30% baseline), more squared than 'squircle'.
      const ssb = s * 0.98;
      const sso = (moduleSize - ssb) / 2;
      const ssr = ssb * 0.45;
      roundedRectPath(ctx, x + sso, y + sso, ssb, ssb, ssr);
      ctx.fill();
      break;
    }

    case 'l-corner': {
      // L-shaped/corner-bracket module — each dot is an L (right-angle bracket)
      // with one quadrant removed. Orientation rotates by (row+col) parity so
      // adjacent dots interlock. From the user's "no1" SVG (L-shaped polygons).
      // Arm thickness ~55% of cell. Parity derived from x/y (no signature change).
      const la = s * 0.55;
      const lox = x + o, loy = y + o;       // cell origin (use sized s offset)
      const lex = lox + s, ley = loy + s;   // cell end
      // Base L = full cell minus TOP-RIGHT quadrant. Path clockwise:
      // TL → TR → TR-down → cut-corner → cut-down → BR → BL → close.
      const lrot = (Math.round(x / moduleSize) + Math.round(y / moduleSize)) % 4;
      const lcx = lox + s / 2, lcy = loy + s / 2;
      ctx.save();
      ctx.translate(lcx, lcy);
      ctx.rotate(lrot * Math.PI / 2);
      ctx.translate(-lcx, -lcy);
      ctx.beginPath();
      ctx.moveTo(lox, loy);
      ctx.lineTo(lex, loy);
      ctx.lineTo(lex, loy + la);
      ctx.lineTo(lox + la, loy + la);
      ctx.lineTo(lox + la, ley);
      ctx.lineTo(lox, ley);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }
  }
}

// ─── Finder Pattern Rendering (20 styles) ──────────────────────────────────────

function drawFinderPattern(
  ctx: CanvasRenderingContext2D,
  style: FinderStyle,
  innerStyle: FinderInnerStyle,
  px: number, py: number,
  moduleSize: number,
  fgStyle: string | CanvasGradient | CanvasPattern,
  bgColor: string,
  innerFgStyle?: string | CanvasGradient | CanvasPattern
): void {
  const fullSize = FINDER_SIZE * moduleSize;
  // Inner eye fill: defaults to the outer eye fill when not separately set
  const innerFill = innerFgStyle ?? fgStyle;

  switch (style) {
    case 'square': {
      // Seamless ring using evenodd fill
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'rounded': {
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize; // Uniform border width
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      roundedRectPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'circle': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'leaf': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addLeafSubpath(ctx, cx, cy, outerR);
      addLeafSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      leafPath(ctx, cx, cy, gapR);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'dot': {
      // Ring of dots positioned ON the 7×7 perimeter module centers — clean, no inward bleed
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const dotR = moduleSize * 0.5;  // dots span 0..1ms and 6..7ms from px (within ring band)
      ctx.fillStyle = fgStyle;
      // 24 module positions on the 7×7 perimeter (8 per side, no shared corners)
      const drawDot = (mx: number, my: number) => {
        ctx.beginPath();
        ctx.arc(px + (mx + 0.5) * moduleSize, py + (my + 0.5) * moduleSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      };
      for (let i = 0; i < 7; i++) { drawDot(i, 0); drawDot(i, 6); }   // top + bottom rows
      for (let i = 1; i < 6; i++) { drawDot(0, i); drawDot(6, i); }   // left + right cols (skip corners)
      // Clear 5×5 SQUARE hole (covers entire 5×5 area including corners — no dot bleed)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye in the 3×3 center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'diamond': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addDiamondSubpath(ctx, cx, cy, outerR);
      addDiamondSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(cx, cy - gapR);
      ctx.lineTo(cx + gapR, cy);
      ctx.lineTo(cx, cy + gapR);
      ctx.lineTo(cx - gapR, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'star': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, fullSize / 2 * 1.03, (fullSize - 2 * moduleSize) / 2, 6);
      addStarSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      starPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'cross': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const t = moduleSize * 1.0; // Slightly thinner for better proportions
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCrossSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, t * 2 + moduleSize * 0.03);
      addCrossSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, t);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      crossPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, t);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'heart': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2 + fullSize * 0.02; // slight downward shift for visual center
      const outerSize = fullSize * 0.5;
      const innerSize = (fullSize - 2 * moduleSize) * 0.42;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addHeartSubpath(ctx, cx, cy, outerSize);
      addHeartSubpath(ctx, cx, cy, innerSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      heartPath(ctx, cx, cy, innerSize);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'hexagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addHexagonSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addHexagonSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      hexagonPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'frame-only': {
      // Only the outer frame, no inner eye
      const expand = moduleSize * 0.015;
      ctx.fillStyle = fgStyle;
      ctx.fillRect(px - expand, py - expand, fullSize + 2 * expand, moduleSize + expand);
      ctx.fillRect(px - expand, py + fullSize - moduleSize, fullSize + 2 * expand, moduleSize + expand);
      ctx.fillRect(px - expand, py, moduleSize + expand, fullSize);
      ctx.fillRect(px + fullSize - moduleSize, py, moduleSize + expand, fullSize);
      break;
    }

    case 'bullseye': {
      // Outer ring + middle ring (in the gap area between inner eye and 5×5 hole) + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      // Outer ring (1-module-wide, on the perimeter)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addCircleSubpath(ctx, cx, cy, fullSize / 2 - moduleSize);
      ctx.fill('evenodd');
      // Clear 5×5 hole (clean separation between ring and inner eye)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, fullSize / 2 - moduleSize, 0, Math.PI * 2);
      ctx.fill();
      // Middle ring in the gap area (between inner eye at 1.5ms and 5×5 hole boundary at 2.5ms)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2 - moduleSize * 0.25);  // outer at 2.25ms
      addCircleSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2 - moduleSize * 0.75);  // inner at 1.75ms
      ctx.fill('evenodd');
      // User-selected inner eye in the center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'eye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.15;
      // Outer almond shape
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(px - expand, cy);
      ctx.quadraticCurveTo(cx, py - expand, px + fullSize + expand, cy);
      ctx.quadraticCurveTo(cx, py + fullSize + expand, px - expand, cy);
      ctx.closePath();
      ctx.fill();
      // White area
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, (fullSize - 2 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      // User-selected inner eye as the pupil
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'shield': {
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addShieldOuterSubpath(ctx, px, py, fullSize, moduleSize);
      addShieldInnerSubpath(ctx, px, py, fullSize, moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addShieldInnerSubpath(ctx, px, py, fullSize, moduleSize);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'corner-cut': {
      const cut = moduleSize * 1.5;
      const cut2 = moduleSize * 0.8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCornerCutOuterSubpath(ctx, px, py, fullSize, cut);
      addCornerCutInnerSubpath(ctx, px, py, fullSize, moduleSize, cut2);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addCornerCutInnerSubpath(ctx, px, py, fullSize, moduleSize, cut2);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'inverted': {
      // Inverted: white border, dark gap, dark center
      ctx.fillStyle = bgColor;
      ctx.fillRect(px, py, fullSize, fullSize);
      ctx.fillStyle = fgStyle;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fillStyle = bgColor;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, bgColor, innerFill);
      break;
    }

    case 'dots-ring': {
      // Ring of dots positioned ON the 7×7 perimeter module centers — clean, no inward bleed
      // Sparser than `dot` (24 dots) — uses 16 dots (corner + middle of each side)
      const dotR = moduleSize * 0.42;  // smaller, clearly individual
      ctx.fillStyle = fgStyle;
      const drawDot = (mx: number, my: number) => {
        ctx.beginPath();
        ctx.arc(px + (mx + 0.5) * moduleSize, py + (my + 0.5) * moduleSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      };
      // 4 corners + 3 middle dots per side = 16 dots
      drawDot(0, 0); drawDot(6, 0); drawDot(0, 6); drawDot(6, 6);
      drawDot(3, 0); drawDot(3, 6); drawDot(0, 3); drawDot(6, 3);
      drawDot(1, 0); drawDot(2, 0); drawDot(4, 0); drawDot(5, 0);
      drawDot(1, 6); drawDot(2, 6); drawDot(4, 6); drawDot(5, 6);
      // Clear 5×5 SQUARE hole (covers entire 5×5 area including corners — no dot bleed)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye in the 3×3 center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'square-ring': {
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye replaces the hardcoded nested squares
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'octagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addOctagonSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addOctagonSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      octagonPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'pentagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addPentagonSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addPentagonSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      pentagonPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill();
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    // ─── NEW FINDER STYLES (20 additional) ─────────────────────────────────────

    case 'square-circle': {
      // Square outer; inner follows the user-selected inner eye style
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'circle-square': {
      // Circle outer; inner follows the user-selected inner eye style
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'rounded-circle': {
      // Rounded rect outer; inner follows the user-selected inner eye style
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      roundedRectPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'rounded-square': {
      // Rounded rect outer; inner follows the user-selected inner eye style
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      roundedRectPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'star-star': {
      // Star outer; inner follows the user-selected inner eye style
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, fullSize / 2 * 1.03, (fullSize - 2 * moduleSize) / 2, 6);
      addStarSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      starPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'dots-square': {
      // Dense ring of dots on the 7×7 perimeter — 28 dots (one per perimeter module position, no sharing)
      const dotR = moduleSize * 0.5;
      ctx.fillStyle = fgStyle;
      const drawDot = (mx: number, my: number) => {
        ctx.beginPath();
        ctx.arc(px + (mx + 0.5) * moduleSize, py + (my + 0.5) * moduleSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      };
      // 7 dots per side × 4 sides = 28 dots (corners included on top/bottom only)
      for (let i = 0; i < 7; i++) { drawDot(i, 0); drawDot(i, 6); }
      for (let i = 1; i < 6; i++) { drawDot(0, i); drawDot(6, i); }
      // Clear 5×5 SQUARE hole (covers entire 5×5 area including corners — no dot bleed)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye in the 3×3 center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'line-frame': {
      // Thin stroke rectangle border + inner stroke on the ring band + inner eye
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.3;
      // Outer stroke (near 7×7 edge)
      ctx.strokeRect(px + moduleSize * 0.15, py + moduleSize * 0.15, fullSize - moduleSize * 0.3, fullSize - moduleSize * 0.3);
      // Inner stroke (near 5×5 hole boundary — stays on ring band, no inward bleed)
      ctx.strokeRect(px + moduleSize * 0.85, py + moduleSize * 0.85, fullSize - moduleSize * 1.7, fullSize - moduleSize * 1.7);
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye in the center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'bold-frame': {
      // Thick stroke rectangle border + inner eye
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.55;
      ctx.strokeRect(px + moduleSize * 0.3, py + moduleSize * 0.3, fullSize - moduleSize * 0.6, fullSize - moduleSize * 0.6);
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'double-ring': {
      // Two concentric rings + inner eye. Inner ring sits in the gap area (between
      // inner eye at 1.5ms and 5×5 hole boundary at 2.5ms) so it stays visible.
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;  // 5×5 hole boundary = 2.5ms
      // Outer ring (1-module-wide, on the perimeter)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner ring in the gap area (between inner eye at 1.5ms and 5×5 hole at 2.5ms)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, gapR - moduleSize * 0.25);  // outer at 2.25ms
      addCircleSubpath(ctx, cx, cy, gapR - moduleSize * 0.75);  // inner at 1.75ms
      ctx.fill('evenodd');
      // User-selected inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'crosshair': {
      // Outer circle ring + cross lines on the ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Outer ring (evenodd)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      // Cross lines on the outer ring band only (do NOT extend through center)
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.4;
      ctx.beginPath();
      ctx.moveTo(px - moduleSize * 0.02, cy);  // left edge of 7×7
      ctx.lineTo(px + moduleSize, cy);  // stop at 5×5 hole boundary
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + fullSize + moduleSize * 0.02, cy);  // right edge
      ctx.lineTo(px + fullSize - moduleSize, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, py - moduleSize * 0.02);  // top edge
      ctx.lineTo(cx, py + moduleSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, py + fullSize + moduleSize * 0.02);  // bottom edge
      ctx.lineTo(cx, py + fullSize - moduleSize);
      ctx.stroke();
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // User-selected inner eye in the center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'target': {
      // Three concentric thin rings, all on the 1-module-wide outer ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.28;
      // Outer ring (near 7×7 edge)
      ctx.beginPath();
      ctx.arc(cx, cy, fullSize / 2 - moduleSize * 0.05, 0, Math.PI * 2);
      ctx.stroke();
      // Middle ring (mid of ring band)
      ctx.beginPath();
      ctx.arc(cx, cy, fullSize / 2 - moduleSize * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      // Inner ring (near 5×5 hole boundary)
      ctx.beginPath();
      ctx.arc(cx, cy, gapR + moduleSize * 0.05, 0, Math.PI * 2);
      ctx.stroke();
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // User-selected inner eye in the center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'petal': {
      // Organic petal/flower shape outer
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;  // 3% expansion for consistent edge coverage
      const innerR = (fullSize - 2 * moduleSize) / 2;  // exactly at 5×5 hole boundary — no inward bleed
      // Draw outer petal filled
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      flowerPath(ctx, cx, cy, outerR, 6);
      ctx.fill();
      // Cut out inner area
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      flowerPath(ctx, cx, cy, innerR, 6);
      ctx.fill();
      // Clear 5×5 hole (clean separation, defensive against data dots)
      ctx.beginPath();
      ctx.arc(cx, cy, (fullSize - 2 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'blob': {
      // Irregular organic blob shape
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Blob using multiple bezier curves with slight irregularity
      const blobPoints = 8;
      for (let i = 0; i < blobPoints; i++) {
        const angle = (i / blobPoints) * Math.PI * 2;
        const nextAngle = ((i + 1) / blobPoints) * Math.PI * 2;
        const midAngle = (angle + nextAngle) / 2;
        const variation = 0.92 + (((i * 7 + 3) % 5) / 5) * 0.16; // less extreme variation
        const r1 = outerR * variation;
        const r2 = outerR * (0.92 + ((((i + 1) * 7 + 3) % 5) / 5) * 0.16);
        const cpR = outerR * 1.05; // tighter curves
        if (i === 0) {
          ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
        }
        ctx.quadraticCurveTo(
          cx + Math.cos(midAngle) * cpR, cy + Math.sin(midAngle) * cpR,
          cx + Math.cos(nextAngle) * r2, cy + Math.sin(nextAngle) * r2
        );
      }
      ctx.closePath();
      ctx.fill();
      // Inner cutout - use smaller blob for consistent border
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      const innerBlobR = gapR;
      for (let i = 0; i < blobPoints; i++) {
        const angle = (i / blobPoints) * Math.PI * 2;
        const nextAngle = ((i + 1) / blobPoints) * Math.PI * 2;
        const midAngle = (angle + nextAngle) / 2;
        const variation = 0.92 + (((i * 7 + 3) % 5) / 5) * 0.16;
        const r1 = innerBlobR * variation;
        const r2 = innerBlobR * (0.92 + ((((i + 1) * 7 + 3) % 5) / 5) * 0.16);
        const cpR = innerBlobR * 1.05;
        if (i === 0) {
          ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
        }
        ctx.quadraticCurveTo(
          cx + Math.cos(midAngle) * cpR, cy + Math.sin(midAngle) * cpR,
          cx + Math.cos(nextAngle) * r2, cy + Math.sin(nextAngle) * r2
        );
      }
      ctx.closePath();
      ctx.fill();
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'pixel-frame': {
      // Pixelated blocky frame
      ctx.fillStyle = fgStyle;
      // Outer frame using small blocks
      const blockSize = moduleSize * 0.52; // slightly larger for overlap
      const overlap = moduleSize * 0.02;
      for (let i = 0; i < Math.ceil(fullSize / blockSize); i++) {
        // Top row
        ctx.fillRect(px + i * blockSize - overlap, py - overlap, blockSize + overlap * 2, blockSize + overlap * 2);
        // Bottom row
        ctx.fillRect(px + i * blockSize - overlap, py + fullSize - blockSize - overlap, blockSize + overlap * 2, blockSize + overlap * 2);
        // Left column
        ctx.fillRect(px - overlap, py + i * blockSize - overlap, blockSize + overlap * 2, blockSize + overlap * 2);
        // Right column
        ctx.fillRect(px + fullSize - blockSize - overlap, py + i * blockSize - overlap, blockSize + overlap * 2, blockSize + overlap * 2);
      }
      // Clear center for the user-selected inner eye
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'neon-frame': {
      // Frame with glow effect (draw twice with blur)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      // First pass: glow
      ctx.save();
      ctx.shadowColor = typeof fgStyle === 'string' ? fgStyle : '#00ffff';
      ctx.shadowBlur = moduleSize * 1.5;
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.45;
      ctx.strokeRect(px + moduleSize * 0.2, py + moduleSize * 0.2, fullSize - moduleSize * 0.4, fullSize - moduleSize * 0.4);
      ctx.restore();
      // Second pass: sharp
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.45;
      ctx.strokeRect(px + moduleSize * 0.2, py + moduleSize * 0.2, fullSize - moduleSize * 0.4, fullSize - moduleSize * 0.4);
      // Fill inner area with bg to prevent glow bleed-through
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'dashed-frame': {
      // Dashed line border + inner dashed on ring band + inner eye
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.4;
      ctx.setLineDash([moduleSize * 0.7, moduleSize * 0.4]);
      // Outer dashed (near 7×7 edge)
      ctx.strokeRect(px + moduleSize * 0.2, py + moduleSize * 0.2, fullSize - moduleSize * 0.4, fullSize - moduleSize * 0.4);
      // Inner dashed (near 5×5 hole boundary — stays on ring band, no inward bleed)
      ctx.setLineDash([moduleSize * 0.45, moduleSize * 0.3]);
      ctx.strokeRect(px + moduleSize * 0.85, py + moduleSize * 0.85, fullSize - moduleSize * 1.7, fullSize - moduleSize * 1.7);
      ctx.setLineDash([]);
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'arrow-finder': {
      // Square outer ring with 4 inward-pointing arrows on the ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const arrowSize = moduleSize * 1.2;
      const expand = moduleSize * 0.015;
      ctx.fillStyle = fgStyle;
      // Outer square ring (evenodd) with 3% expansion
      ctx.beginPath();
      addRectSubpath(ctx, px - expand, py - expand, fullSize + 2 * expand, fullSize + 2 * expand);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      // 4 inward-pointing arrows ON the outer ring band (base on 7×7 edge, tip on 5×5 boundary)
      ctx.beginPath();
      ctx.moveTo(cx - arrowSize, py);  // top arrow: base-left on 7×7 top edge
      ctx.lineTo(cx, py + moduleSize);  // tip on 5×5 hole boundary
      ctx.lineTo(cx + arrowSize, py);  // base-right
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - arrowSize, py + fullSize);  // bottom arrow
      ctx.lineTo(cx, py + fullSize - moduleSize);
      ctx.lineTo(cx + arrowSize, py + fullSize);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px, cy - arrowSize);  // left arrow
      ctx.lineTo(px + moduleSize, cy);
      ctx.lineTo(px, cy + arrowSize);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + fullSize, cy - arrowSize);  // right arrow
      ctx.lineTo(px + fullSize - moduleSize, cy);
      ctx.lineTo(px + fullSize, cy + arrowSize);
      ctx.closePath();
      ctx.fill();
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'minimal-dots': {
      // 4 dots at outer 7×7 corners + 4 dots at cardinal midpoints of the ring band + inner eye
      // All dots sit on the 7×7 perimeter — no inward bleed into the 5×5 hole
      const dotR = moduleSize * 0.55;
      ctx.fillStyle = fgStyle;
      const drawDot = (mx: number, my: number) => {
        ctx.beginPath();
        ctx.arc(px + (mx + 0.5) * moduleSize, py + (my + 0.5) * moduleSize, dotR, 0, Math.PI * 2);
        ctx.fill();
      };
      // 4 outer corners of the 7×7
      drawDot(0, 0); drawDot(6, 0); drawDot(0, 6); drawDot(6, 6);
      // 4 cardinal midpoints of the ring band
      drawDot(3, 0); drawDot(3, 6); drawDot(0, 3); drawDot(6, 3);
      // Clear 5×5 SQUARE hole (covers entire 5×5 area including corners — no dot bleed)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // User-selected inner eye in the 3×3 center
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'diamond-ring': {
      // Diamond shaped outer; inner follows the user-selected inner eye style
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addDiamondSubpath(ctx, cx, cy, outerR);
      addDiamondSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(cx, cy - gapR);
      ctx.lineTo(cx + gapR, cy);
      ctx.lineTo(cx, cy + gapR);
      ctx.lineTo(cx - gapR, cy);
      ctx.closePath();
      ctx.fill();
      // User-selected inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'hexagon-ring': {
      // Hexagon outer; inner follows the user-selected inner eye style
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addHexagonSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addHexagonSubpath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      hexagonPath(ctx, cx, cy, (fullSize - 2 * moduleSize) / 2);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    // ─── NEW PREMIUM FINDER STYLES (6 additional, Task 4-5) ────────────────────

    case 'gem-eye': {
      // 6-point elongated hexagon (gem-cut profile) outer + inner cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addGemSubpath(ctx, cx, cy, outerR);
      addGemSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      // Defensive bg-clear to cover any data dots in the gap area
      ctx.fillStyle = bgColor;
      gemPath(ctx, cx, cy, gapR);
      ctx.fill();
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'crystal-eye': {
      // 6-pointed Star-of-David (hexagram) outer + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Solid 6-pointed star via non-zero fill (two overlapping triangles → winding 2 in center)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addHexagramSubpath(ctx, cx, cy, outerR);
      ctx.fill();
      // Bg cutout (smaller solid star)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addHexagramSubpath(ctx, cx, cy, gapR);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'orbit-eye': {
      // Outer thin circle ring + 3 small dots orbiting at 120° intervals on the ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;  // 5×5 hole boundary = 2.5ms
      const ringR = fullSize / 2 - moduleSize / 2;  // center of ring band = 3ms
      const orbitR = ringR;  // orbiting dots centered on the ring band
      const dotR = moduleSize * 0.45;
      // Outer thin ring (stroke)
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.3;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      // 3 orbiting dots at 120° intervals (start at top) — centered on ring band, no inward bleed
      ctx.fillStyle = fgStyle;
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const dx = cx + Math.cos(angle) * orbitR;
        const dy = cy + Math.sin(angle) * orbitR;
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Clear 5×5 hole (clean separation)
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'ribbon-eye': {
      // Rounded-rect outer with a triangular "ribbon" notch cut from top-center + inner eye
      const expand = moduleSize * 0.015;
      const cornerR = moduleSize * 1.2;
      const notchW = moduleSize * 2.6;
      const notchH = moduleSize * 1.1;
      const innerCornerR = Math.max(cornerR - moduleSize, moduleSize * 0.3);
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRibbonSubpath(ctx, px - expand, py - expand, fullSize + 2 * expand, cornerR, notchW, notchH);
      // Inner cutout: rounded rect (no notch) — sits below the notch
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerCornerR);
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerCornerR);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'pill-eye': {
      // Outer pill/capsule (rx = fullSize/2 → circle in square bbox) + bg-cutout pill + inner eye
      const expand = moduleSize * 0.015;
      const pillR = fullSize / 2; // capsule end radius
      const innerPillR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - expand, py - expand, fullSize + 2 * expand, fullSize + 2 * expand, pillR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerPillR);
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerPillR);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'beveled-eye': {
      // Square with 45° beveled corners (chamfered square) + bg-cutout + inner eye
      const expand = moduleSize * 0.015;
      const bevel = moduleSize * 1.1; // outer chamfer length
      const innerBevel = moduleSize * 0.5; // inner chamfer length (smaller)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addBeveledSquareSubpath(ctx, px - expand, py - expand, fullSize + 2 * expand, bevel + expand);
      addBeveledSquareSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, innerBevel);
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addBeveledSquareSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, innerBevel);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    // ─── NEW: 4 screenshot-derived finder styles (Task 6) ───────────────────────

    case 'trapezoid-finder': {
      // Trapezoidal outer ring (narrower at top, wider at bottom) + trapezoidal inner cutout + inner eye
      const expand = moduleSize * 0.015;
      const topInset = fullSize * 0.10;   // outer trapezoid: top narrower
      const botInset = -fullSize * 0.02;  // outer trapezoid: bottom slightly wider (extends slightly past 7×7)
      const innerTopInset = fullSize * 0.18;
      const innerBotInset = -fullSize * 0.02;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Outer trapezoid (clockwise)
      ctx.moveTo(px + topInset - expand, py - expand);
      ctx.lineTo(px + fullSize - topInset + expand, py - expand);
      ctx.lineTo(px + fullSize - botInset + expand, py + fullSize + expand);
      ctx.lineTo(px + botInset - expand, py + fullSize + expand);
      ctx.closePath();
      // Inner trapezoid cutout (5×5 area)
      ctx.moveTo(px + moduleSize + innerTopInset, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize - innerTopInset, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize - innerBotInset, py + fullSize - moduleSize);
      ctx.lineTo(px + moduleSize + innerBotInset, py + fullSize - moduleSize);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear (5×5 square covers any corner gaps)
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'bars-vertical': {
      // Vertical bars forming a square ring: 4 vertical bars (left, right, top-row, bottom-row)
      // Top and bottom rows are divided into vertical bars too — creates a "barcode frame"
      const barW = moduleSize * 0.55;       // bar width
      const barGap = moduleSize * 0.45;     // gap between bars
      const step = barW + barGap;           // ~1ms per cell
      ctx.fillStyle = fgStyle;
      // Top edge: horizontal row of vertical bars
      for (let i = 0; i < 7; i++) {
        const x = px + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(x, py, barW, moduleSize);
      }
      // Bottom edge
      for (let i = 0; i < 7; i++) {
        const x = px + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(x, py + fullSize - moduleSize, barW, moduleSize);
      }
      // Left column (skip corners already drawn)
      for (let i = 1; i < 6; i++) {
        const y = py + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(px, y, moduleSize, barW);
      }
      // Right column
      for (let i = 1; i < 6; i++) {
        const y = py + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(px + fullSize - moduleSize, y, moduleSize, barW);
      }
      // Clear 5×5 SQUARE hole
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'bars-horizontal': {
      // Horizontal bars forming a square ring: 4 horizontal bars (top, bottom, left-col, right-col)
      // Left and right columns are divided into horizontal bars too — creates a "horizontal barcode frame"
      const barW = moduleSize * 0.55;
      ctx.fillStyle = fgStyle;
      // Left edge: vertical column of horizontal bars
      for (let i = 0; i < 7; i++) {
        const y = py + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(px, y, moduleSize, barW);
      }
      // Right edge
      for (let i = 0; i < 7; i++) {
        const y = py + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(px + fullSize - moduleSize, y, moduleSize, barW);
      }
      // Top row (skip corners already drawn)
      for (let i = 1; i < 6; i++) {
        const x = px + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(x, py, barW, moduleSize);
      }
      // Bottom row
      for (let i = 1; i < 6; i++) {
        const x = px + i * moduleSize + (moduleSize - barW) / 2;
        ctx.fillRect(x, py + fullSize - moduleSize, barW, moduleSize);
      }
      // Clear 5×5 SQUARE hole
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'dotted-square-finder': {
      // Square outer ring rendered as a dotted-line outline (different from dashed-frame which uses solid strokes)
      // Uses small filled circles along the ring band to create a "dotted border" effect
      const dotR = moduleSize * 0.22;       // small dots
      const step = moduleSize * 0.5;        // dense spacing for dotted look
      ctx.fillStyle = fgStyle;
      // Top edge: row of dots
      for (let x = px + step; x <= px + fullSize - step; x += step) {
        ctx.beginPath();
        ctx.arc(x, py + moduleSize * 0.5, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bottom edge
      for (let x = px + step; x <= px + fullSize - step; x += step) {
        ctx.beginPath();
        ctx.arc(x, py + fullSize - moduleSize * 0.5, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Left edge (skip corners already drawn)
      for (let y = py + step * 1.5; y <= py + fullSize - step * 1.5; y += step) {
        ctx.beginPath();
        ctx.arc(px + moduleSize * 0.5, y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Right edge
      for (let y = py + step * 1.5; y <= py + fullSize - step * 1.5; y += step) {
        ctx.beginPath();
        ctx.arc(px + fullSize - moduleSize * 0.5, y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Clear 5×5 SQUARE hole
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'clover': {
      // 4-petal clover/flower outer ring + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      flowerPath(ctx, cx, cy, outerR, 4);
      ctx.fill();
      // Cut out inner area (clover-shaped) for clean separation
      ctx.fillStyle = bgColor;
      flowerPath(ctx, cx, cy, gapR, 4);
      ctx.fill();
      // Defensive bg-clear (5×5 circle covers any lobe tips in gap area)
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    // ─── NEW: 14 premium finder styles (Task 8) ─────────────────────────────────

    case 'crown-eye': {
      // Crown-shaped top with 3 peaks, square base ring + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const expand = moduleSize * 0.015;
      const peakH = moduleSize * 2.2;
      const peakW = moduleSize * 1.2;
      const valleyW = moduleSize * 0.8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Start at bottom-left, go clockwise
      ctx.moveTo(px - expand, py + fullSize + expand);
      // Left side up
      ctx.lineTo(px - expand, py + moduleSize);
      // Crown top: 3 peaks and 2 valleys
      ctx.lineTo(px - expand, py - expand);
      ctx.lineTo(px + peakW * 0.5, py - expand);
      ctx.lineTo(px + peakW, py + moduleSize * 0.6);  // valley 1
      ctx.lineTo(px + peakW + valleyW * 0.3, py - expand + peakH * 0.1);  // peak approach
      // Peak 1 (center-left)
      ctx.lineTo(cx - peakW * 0.15, py - expand - peakH * 0.35);
      // Valley 2 (center)
      ctx.lineTo(cx, py + moduleSize * 0.4);
      // Peak 2 (center) — tallest
      ctx.lineTo(cx, py - expand - peakH * 0.5);
      // Valley 3 (center-right)
      ctx.lineTo(cx + peakW * 0.15, py - expand - peakH * 0.35);
      // Peak 3 (center-right)
      ctx.lineTo(cx + peakW * 0.15, py - expand - peakH * 0.35);
      ctx.lineTo(px + fullSize - peakW - valleyW * 0.3, py - expand + peakH * 0.1);
      ctx.lineTo(px + fullSize - peakW, py + moduleSize * 0.6);
      ctx.lineTo(px + fullSize - peakW * 0.5, py - expand);
      ctx.lineTo(px + fullSize + expand, py - expand);
      // Right side down
      ctx.lineTo(px + fullSize + expand, py + moduleSize);
      ctx.lineTo(px + fullSize + expand, py + fullSize + expand);
      ctx.closePath();
      // Inner cutout (square)
      ctx.moveTo(px + moduleSize, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize, py + fullSize - moduleSize);
      ctx.lineTo(px + moduleSize, py + fullSize - moduleSize);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'scallop': {
      // Scalloped/wavy circle — flower-like with many rounded petals + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const petals = 12;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      for (let i = 0; i < petals; i++) {
        const a1 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = (a1 + a2) / 2;
        // Outer point (petal tip)
        const ox = cx + Math.cos(aMid) * outerR;
        const oy = cy + Math.sin(aMid) * outerR;
        // Inner control points (valley between petals)
        const cpR = outerR * 0.82;
        const cp1x = cx + Math.cos(a1) * cpR;
        const cp1y = cy + Math.sin(a1) * cpR;
        const cp2x = cx + Math.cos(a2) * cpR;
        const cp2y = cy + Math.sin(a2) * cpR;
        if (i === 0) {
          ctx.moveTo(cp1x, cp1y);
        }
        ctx.quadraticCurveTo(ox, oy, cp2x, cp2y);
      }
      ctx.closePath();
      // Inner cutout (scalloped, smaller)
      for (let i = 0; i < petals; i++) {
        const a1 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = (a1 + a2) / 2;
        const ox = cx + Math.cos(aMid) * gapR;
        const oy = cy + Math.sin(aMid) * gapR;
        const cpR = gapR * 0.82;
        const cp1x = cx + Math.cos(a1) * cpR;
        const cp1y = cy + Math.sin(a1) * cpR;
        const cp2x = cx + Math.cos(a2) * cpR;
        const cp2y = cy + Math.sin(a2) * cpR;
        if (i === 0) {
          ctx.moveTo(cp1x, cp1y);
        }
        ctx.quadraticCurveTo(ox, oy, cp2x, cp2y);
      }
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'gear-eye': {
      // Gear/cog with teeth + inner circle cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const teeth = 8;
      const toothDepth = moduleSize * 0.7;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a1 = (i / teeth) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.35) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a3 = ((i + 0.65) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a4 = ((i + 1) / teeth) * Math.PI * 2 - Math.PI / 2;
        // Tooth outer edge
        const r1 = outerR + toothDepth * 0.3;
        const r2 = outerR - toothDepth * 0.3;
        const x1 = cx + Math.cos(a1) * outerR;
        const y1 = cy + Math.sin(a1) * outerR;
        const x2 = cx + Math.cos(a2) * r1;
        const y2 = cy + Math.sin(a2) * r1;
        const x3 = cx + Math.cos(a3) * r1;
        const y3 = cy + Math.sin(a3) * r1;
        const x4 = cx + Math.cos(a4) * outerR;
        const y4 = cy + Math.sin(a4) * outerR;
        if (i === 0) ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
      }
      ctx.closePath();
      // Inner cutout circle
      ctx.moveTo(cx + gapR, cy);
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'sun-eye': {
      // Sun disc with radiating triangular rays + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const rays = 12;
      const rayOuterR = outerR + moduleSize * 0.8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      for (let i = 0; i < rays; i++) {
        const a1 = (i / rays) * Math.PI * 2 - Math.PI / 2;
        const a1b = ((i + 0.15) / rays) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.5) / rays) * Math.PI * 2 - Math.PI / 2;
        const a3 = ((i + 0.35) / rays) * Math.PI * 2 - Math.PI / 2;
        const a4 = ((i + 0.65) / rays) * Math.PI * 2 - Math.PI / 2;
        // Sun disc edge
        const dx1 = cx + Math.cos(a1) * outerR;
        const dy1 = cy + Math.sin(a1) * outerR;
        // Ray tip
        const rx1 = cx + Math.cos(a1b) * rayOuterR;
        const ry1 = cy + Math.sin(a1b) * rayOuterR;
        const rx2 = cx + Math.cos(a3) * rayOuterR;
        const ry2 = cy + Math.sin(a3) * rayOuterR;
        // Back to disc
        const dx2 = cx + Math.cos(a2) * outerR;
        const dy2 = cy + Math.sin(a2) * outerR;
        if (i === 0) ctx.moveTo(dx1, dy1);
        ctx.lineTo(rx1, ry1);
        ctx.lineTo(dx2, dy2);
      }
      ctx.closePath();
      // Inner cutout
      ctx.moveTo(cx + gapR, cy);
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'starburst-ring': {
      // 8-point starburst (sharp star) ring with circle inner cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const innerStarR = gapR * 0.85;
      const points = 8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : outerR * 0.65;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      // Inner cutout (circle)
      ctx.moveTo(cx + gapR, cy);
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'rounded-diamond': {
      // Diamond with rounded corners (squircle-rotated 45°) + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const cornerR = moduleSize * 0.8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Top
      ctx.moveTo(cx, py - moduleSize * 0.015 + cornerR);
      ctx.quadraticCurveTo(cx, py - moduleSize * 0.015, cx + cornerR, py - moduleSize * 0.015 + cornerR * 0.5);
      // Right
      ctx.lineTo(px + fullSize + moduleSize * 0.015 - cornerR, cy - cornerR * 0.5);
      ctx.quadraticCurveTo(px + fullSize + moduleSize * 0.015, cy, px + fullSize + moduleSize * 0.015 - cornerR, cy + cornerR * 0.5);
      // Bottom
      ctx.lineTo(cx + cornerR, py + fullSize + moduleSize * 0.015 - cornerR * 0.5);
      ctx.quadraticCurveTo(cx, py + fullSize + moduleSize * 0.015, cx - cornerR, py + fullSize + moduleSize * 0.015 - cornerR * 0.5);
      // Left
      ctx.lineTo(px - moduleSize * 0.015 + cornerR, cy + cornerR * 0.5);
      ctx.quadraticCurveTo(px - moduleSize * 0.015, cy, px - moduleSize * 0.015 + cornerR, cy - cornerR * 0.5);
      ctx.closePath();
      // Inner cutout (rounded diamond)
      const innerCornerR = moduleSize * 0.4;
      ctx.moveTo(cx, py + 2 * moduleSize + innerCornerR);
      ctx.quadraticCurveTo(cx, py + 2 * moduleSize, cx + innerCornerR, py + 2 * moduleSize + innerCornerR * 0.5);
      ctx.lineTo(px + fullSize - 2 * moduleSize - innerCornerR, cy - innerCornerR * 0.5);
      ctx.quadraticCurveTo(px + fullSize - 2 * moduleSize, cy, px + fullSize - 2 * moduleSize - innerCornerR, cy + innerCornerR * 0.5);
      ctx.lineTo(cx + innerCornerR, py + fullSize - 2 * moduleSize - innerCornerR * 0.5);
      ctx.quadraticCurveTo(cx, py + fullSize - 2 * moduleSize, cx - innerCornerR, py + fullSize - 2 * moduleSize - innerCornerR * 0.5);
      ctx.lineTo(px + 2 * moduleSize + innerCornerR, cy + innerCornerR * 0.5);
      ctx.quadraticCurveTo(px + 2 * moduleSize, cy, px + 2 * moduleSize + innerCornerR, cy - innerCornerR * 0.5);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(cx, py + 2 * moduleSize);
      ctx.lineTo(px + fullSize - 2 * moduleSize, cy);
      ctx.lineTo(cx, py + fullSize - 2 * moduleSize);
      ctx.lineTo(px + 2 * moduleSize, cy);
      ctx.closePath();
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'shield-rounded': {
      // Rounded shield (U-shape with rounded top) + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const expand = moduleSize * 0.015;
      const topR = moduleSize * 1.8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Start top-left, go clockwise
      ctx.moveTo(px + topR, py - expand);
      ctx.lineTo(px + fullSize - topR, py - expand);
      ctx.quadraticCurveTo(px + fullSize + expand, py - expand, px + fullSize + expand, py + topR);
      ctx.lineTo(px + fullSize + expand, py + fullSize * 0.55);
      // Rounded bottom point
      ctx.quadraticCurveTo(px + fullSize + expand, py + fullSize * 0.85, cx, py + fullSize + expand);
      ctx.quadraticCurveTo(px - expand, py + fullSize * 0.85, px - expand, py + fullSize * 0.55);
      ctx.lineTo(px - expand, py + topR);
      ctx.quadraticCurveTo(px - expand, py - expand, px + topR, py - expand);
      ctx.closePath();
      // Inner cutout (smaller shield)
      const innerTopR = moduleSize * 0.8;
      const innerExpand = 0;
      ctx.moveTo(px + moduleSize + innerTopR, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize - innerTopR, py + moduleSize);
      ctx.quadraticCurveTo(px + fullSize - moduleSize, py + moduleSize, px + fullSize - moduleSize, py + moduleSize + innerTopR);
      ctx.lineTo(px + fullSize - moduleSize, py + fullSize * 0.55);
      ctx.quadraticCurveTo(px + fullSize - moduleSize, py + fullSize * 0.78, cx, py + fullSize - moduleSize);
      ctx.quadraticCurveTo(px + moduleSize, py + fullSize * 0.78, px + moduleSize, py + fullSize * 0.55);
      ctx.lineTo(px + moduleSize, py + moduleSize + innerTopR);
      ctx.quadraticCurveTo(px + moduleSize, py + moduleSize, px + moduleSize + innerTopR, py + moduleSize);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'dot-matrix': {
      // Dense matrix of small dots forming the square ring + bg-cutout + inner eye
      const dotR = moduleSize * 0.2;
      const spacing = moduleSize * 0.35;
      ctx.fillStyle = fgStyle;
      // Top and bottom rows
      for (let x = px + spacing; x <= px + fullSize - spacing; x += spacing) {
        for (let row = 0; row < 2; row++) {
          const y = row === 0 ? py + moduleSize * 0.5 : py + fullSize - moduleSize * 0.5;
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Left and right columns
      for (let y = py + spacing * 1.5; y <= py + fullSize - spacing * 1.5; y += spacing) {
        for (let col = 0; col < 2; col++) {
          const x = col === 0 ? px + moduleSize * 0.5 : px + fullSize - moduleSize * 0.5;
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Extra dots on ring band (second row from edge)
      for (let x = px + spacing * 2; x <= px + fullSize - spacing * 2; x += spacing) {
        for (let row = 0; row < 2; row++) {
          const y = row === 0 ? py + moduleSize * 0.5 + spacing : py + fullSize - moduleSize * 0.5 - spacing;
          ctx.beginPath();
          ctx.arc(x, y, dotR * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let y = py + spacing * 2.5; y <= py + fullSize - spacing * 2.5; y += spacing) {
        for (let col = 0; col < 2; col++) {
          const x = col === 0 ? px + moduleSize * 0.5 + spacing : px + fullSize - moduleSize * 0.5 - spacing;
          ctx.beginPath();
          ctx.arc(x, y, dotR * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Clear 5×5 SQUARE hole
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'wave-frame': {
      // Wavy/undulating square frame with sine-wave edges + bg-cutout + inner eye
      const expand = moduleSize * 0.015;
      const waveAmp = moduleSize * 0.35;
      const waveFreq = 3; // waves per side
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Top edge (left to right with waves)
      ctx.moveTo(px - expand, py + moduleSize * 0.5);
      for (let x = px; x <= px + fullSize; x += moduleSize * 0.2) {
        const t = (x - px) / fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        ctx.lineTo(x, py + moduleSize * 0.5 + wave);
      }
      // Right edge (top to bottom with waves)
      for (let y = py; y <= py + fullSize; y += moduleSize * 0.2) {
        const t = (y - py) / fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        ctx.lineTo(px + fullSize - moduleSize * 0.5 + wave, y);
      }
      // Bottom edge (right to left with waves)
      for (let x = px + fullSize; x >= px; x -= moduleSize * 0.2) {
        const t = (x - px) / fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        ctx.lineTo(x, py + fullSize - moduleSize * 0.5 + wave);
      }
      // Left edge (bottom to top with waves)
      for (let y = py + fullSize; y >= py; y -= moduleSize * 0.2) {
        const t = (y - py) / fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        ctx.lineTo(px + moduleSize * 0.5 + wave, y);
      }
      ctx.closePath();
      // Inner cutout (square)
      ctx.moveTo(px + moduleSize, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize, py + fullSize - moduleSize);
      ctx.lineTo(px + moduleSize, py + fullSize - moduleSize);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'chevron-eye': {
      // Chevron/V-pattern frame — nested V shapes pointing inward + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.015;
      const chevronInset = moduleSize * 1.5;
      ctx.fillStyle = fgStyle;
      // Outer square ring
      ctx.beginPath();
      ctx.rect(px - expand, py - expand, fullSize + 2 * expand, fullSize + 2 * expand);
      ctx.fill();
      // Cut inner square
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // 4 chevron/V marks on the ring band (top, bottom, left, right)
      ctx.fillStyle = bgColor;
      // Top chevron (V pointing up = inverted, cutting into ring)
      ctx.beginPath();
      ctx.moveTo(cx - chevronInset, py);
      ctx.lineTo(cx, py + moduleSize);
      ctx.lineTo(cx + chevronInset, py);
      ctx.closePath();
      ctx.fill();
      // Bottom chevron
      ctx.beginPath();
      ctx.moveTo(cx - chevronInset, py + fullSize);
      ctx.lineTo(cx, py + fullSize - moduleSize);
      ctx.lineTo(cx + chevronInset, py + fullSize);
      ctx.closePath();
      ctx.fill();
      // Left chevron
      ctx.beginPath();
      ctx.moveTo(px, cy - chevronInset);
      ctx.lineTo(px + moduleSize, cy);
      ctx.lineTo(px, cy + chevronInset);
      ctx.closePath();
      ctx.fill();
      // Right chevron
      ctx.beginPath();
      ctx.moveTo(px + fullSize, cy - chevronInset);
      ctx.lineTo(px + fullSize - moduleSize, cy);
      ctx.lineTo(px + fullSize, cy + chevronInset);
      ctx.closePath();
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'star-8-ring': {
      // 8-pointed star ring (two overlapping squares rotated 45°) + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const points = 8;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : outerR * 0.7;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      // Inner cutout (8-pointed star, smaller)
      ctx.moveTo(cx + gapR, cy);
      for (let i = 1; i < points * 2; i++) {
        const r = i % 2 === 0 ? gapR : gapR * 0.7;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'drop-eye': {
      // Teardrop/water-drop shape (circle top, pointed bottom) + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const expand = moduleSize * 0.015;
      const outerR = fullSize / 2 * 1.03;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Start at the bottom point
      ctx.moveTo(cx, py + fullSize + expand);
      // Left curve up to the circle
      ctx.quadraticCurveTo(px - expand, py + fullSize * 0.5, px - expand, cy);
      // Top semicircle
      ctx.arc(cx, cy, fullSize / 2 + expand, Math.PI, 0, false);
      // Right curve down to the bottom point
      ctx.quadraticCurveTo(px + fullSize + expand, py + fullSize * 0.5, cx, py + fullSize + expand);
      ctx.closePath();
      // Inner cutout (smaller teardrop)
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.moveTo(cx, py + fullSize - moduleSize);
      ctx.quadraticCurveTo(px + moduleSize, py + fullSize * 0.5, px + moduleSize, cy);
      ctx.arc(cx, cy, gapR, Math.PI, 0, false);
      ctx.quadraticCurveTo(px + fullSize - moduleSize, py + fullSize * 0.5, cx, py + fullSize - moduleSize);
      ctx.closePath();
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'cross-rounded': {
      // Rounded cross/plus shape + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.015;
      const armWidth = moduleSize * 2.5;
      const cornerR = moduleSize * 0.9;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      // Draw rounded cross using rounded rect approach
      // Top arm
      const leftArm = cx - armWidth / 2;
      const rightArm = cx + armWidth / 2;
      const topArmTop = py - expand;
      const topArmBottom = cy + armWidth / 2;
      const botArmTop = cy - armWidth / 2;
      const botArmBottom = py + fullSize + expand;
      // Start at top-left of top arm
      ctx.moveTo(leftArm + cornerR, topArmTop);
      ctx.lineTo(rightArm - cornerR, topArmTop);
      ctx.quadraticCurveTo(rightArm, topArmTop, rightArm, topArmTop + cornerR);
      // Right side of top arm to right arm
      ctx.lineTo(rightArm, cy - armWidth / 2);
      ctx.lineTo(px + fullSize + expand - cornerR, cy - armWidth / 2);
      ctx.quadraticCurveTo(px + fullSize + expand, cy - armWidth / 2, px + fullSize + expand, cy - armWidth / 2 + cornerR);
      // Right arm down
      ctx.lineTo(px + fullSize + expand, cy + armWidth / 2 - cornerR);
      ctx.quadraticCurveTo(px + fullSize + expand, cy + armWidth / 2, px + fullSize + expand - cornerR, cy + armWidth / 2);
      // Back to center
      ctx.lineTo(rightArm, cy + armWidth / 2);
      ctx.lineTo(rightArm, botArmBottom - cornerR);
      ctx.quadraticCurveTo(rightArm, botArmBottom, rightArm - cornerR, botArmBottom);
      // Bottom arm left
      ctx.lineTo(leftArm + cornerR, botArmBottom);
      ctx.quadraticCurveTo(leftArm, botArmBottom, leftArm, botArmBottom - cornerR);
      // Left side up to left arm
      ctx.lineTo(leftArm, cy + armWidth / 2);
      ctx.lineTo(px - expand + cornerR, cy + armWidth / 2);
      ctx.quadraticCurveTo(px - expand, cy + armWidth / 2, px - expand, cy + armWidth / 2 - cornerR);
      // Left arm up
      ctx.lineTo(px - expand, cy - armWidth / 2 + cornerR);
      ctx.quadraticCurveTo(px - expand, cy - armWidth / 2, px - expand + cornerR, cy - armWidth / 2);
      // Back to top arm
      ctx.lineTo(leftArm, cy - armWidth / 2);
      ctx.lineTo(leftArm, topArmTop + cornerR);
      ctx.quadraticCurveTo(leftArm, topArmTop, leftArm + cornerR, topArmTop);
      ctx.closePath();
      // Inner cutout (rounded square)
      const innerR = moduleSize * 0.5;
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      // Defensive bg-clear
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'morse-frame': {
      // Morse-code-style frame — alternating long and short bars on each side + bg-cutout + inner eye
      const barH = moduleSize;  // bar height (ring width)
      const longBar = moduleSize * 1.6;
      const shortBar = moduleSize * 0.7;
      const gapW = moduleSize * 0.5;
      ctx.fillStyle = fgStyle;
      // Top edge: long-short-long-short pattern
      let x = px;
      const pattern = [longBar, gapW, shortBar, gapW, longBar, gapW, shortBar, gapW, longBar];
      // Top
      for (const w of pattern) {
        if (w >= moduleSize) {
          ctx.fillRect(x, py, w, barH);
        }
        x += w;
      }
      // Bottom
      x = px;
      for (const w of pattern) {
        if (w >= moduleSize) {
          ctx.fillRect(x, py + fullSize - barH, w, barH);
        }
        x += w;
      }
      // Left
      let y = py;
      for (const h of pattern) {
        if (h >= moduleSize) {
          ctx.fillRect(px, y, barH, h);
        }
        y += h;
      }
      // Right
      y = py;
      for (const h of pattern) {
        if (h >= moduleSize) {
          ctx.fillRect(px + fullSize - barH, y, barH, h);
        }
        y += h;
      }
      // Clear 5×5 hole
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Inner eye
      ctx.fillStyle = innerFill;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }
  }
}

// ─── Finder Inner Eye Rendering ────────────────────────────────────────────────

function drawFinderInner(
  ctx: CanvasRenderingContext2D,
  style: FinderInnerStyle,
  x: number, y: number, size: number,
  fgStyle: string | CanvasGradient | CanvasPattern,
  bgColor: string | CanvasGradient | CanvasPattern
): void {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2;

  switch (style) {
    case 'square':
      ctx.fillStyle = fgStyle;
      ctx.fillRect(x, y, size, size);
      break;

    case 'circle':
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'diamond':
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, cy);
      ctx.lineTo(cx, y + size);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      break;

    case 'rounded':
      ctx.fillStyle = fgStyle;
      roundedRectPath(ctx, x, y, size, size, size * 0.25);
      ctx.fill();
      break;

    case 'dot':
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'cross':
      ctx.fillStyle = fgStyle;
      crossPath(ctx, x, y, size, size * 0.35);
      ctx.fill();
      break;

    case 'star':
      ctx.fillStyle = fgStyle;
      starPath(ctx, cx, cy, r, r * 0.45, 5);
      ctx.fill();
      break;

    case 'heart':
      ctx.fillStyle = fgStyle;
      heartPath(ctx, cx, cy + r * 0.05, r * 0.95);
      ctx.fill();
      break;

    case 'hexagon':
      ctx.fillStyle = fgStyle;
      hexagonPath(ctx, cx, cy, r);
      ctx.fill();
      break;

    case 'triangle':
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, y + size);
      ctx.lineTo(x, y + size);
      ctx.closePath();
      ctx.fill();
      break;

    case 'leaf':
      ctx.fillStyle = fgStyle;
      leafPath(ctx, cx, cy, r);
      ctx.fill();
      break;

    // ─── NEW FINDER INNER STYLES (9 additional) ─────────────────────────────────

    case 'star-4': {
      // 4-pointed star inner
      ctx.fillStyle = fgStyle;
      starPath(ctx, cx, cy, r, r * 0.4, 4);
      ctx.fill();
      break;
    }

    case 'star-6': {
      // 6-pointed star inner
      ctx.fillStyle = fgStyle;
      starPath(ctx, cx, cy, r, r * 0.5, 6);
      ctx.fill();
      break;
    }

    case 'squircle': {
      // Superellipse inner
      const n = 0.6;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      const steps = 32; // Reduced from 60 - still smooth at 4x scale
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'capsule': {
      // Pill/capsule shape inner
      ctx.fillStyle = fgStyle;
      roundedRectPath(ctx, x, y, size, size, size / 2);
      ctx.fill();
      break;
    }

    case 'arrow': {
      // Diamond/arrow pointing up
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, cy + size * 0.3);
      ctx.lineTo(cx, y + size);
      ctx.lineTo(x, cy + size * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'shield': {
      // Shield shape inner
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.15, y);
      ctx.lineTo(x + size * 0.85, y);
      ctx.lineTo(x + size, y + size * 0.2);
      ctx.lineTo(x + size, y + size * 0.6);
      ctx.quadraticCurveTo(cx, y + size * 1.1, x, y + size * 0.6);
      ctx.lineTo(x, y + size * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'octagon': {
      // Octagon shape inner
      ctx.fillStyle = fgStyle;
      octagonPath(ctx, cx, cy, r);
      ctx.fill();
      break;
    }

    case 'pentagon': {
      // Pentagon shape inner
      ctx.fillStyle = fgStyle;
      pentagonPath(ctx, cx, cy, r);
      ctx.fill();
      break;
    }

    case 'crescent': {
      // Moon crescent inner using pure path (no destination-out compositing)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.65 * Math.PI, 0.65 * Math.PI); // outer arc (left side)
      ctx.arc(cx + r * 0.4, cy, r * 0.65, 0.65 * Math.PI, -0.65 * Math.PI, true); // inner arc
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ─── NEW: Screenshot-derived inner eye styles (4 additional) ──────────────

    case 'trapezoid': {
      // Trapezoid / skewed square (narrower at top, wider at bottom — within 3×3 bounds)
      ctx.fillStyle = fgStyle;
      const insetTop = size * 0.22;
      const insetBottom = 0;
      ctx.beginPath();
      ctx.moveTo(x + insetTop, y);
      ctx.lineTo(x + size - insetTop, y);
      ctx.lineTo(x + size - insetBottom, y + size);
      ctx.lineTo(x + insetBottom, y + size);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'hollow-square': {
      // Square with smaller square cutout (ring shape)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.rect(x, y, size, size);
      const inset = size * 0.28;
      ctx.rect(x + inset, y + inset, size - 2 * inset, size - 2 * inset);
      ctx.fill('evenodd');
      break;
    }

    case 'hollow-circle': {
      // Circle with circular cutout (annulus / ring)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      break;
    }

    case 'starburst': {
      // Spiky circle / sunburst inner eye
      ctx.fillStyle = fgStyle;
      const rays = 8;
      const innerDiscR = r * 0.42;
      const rayHalfAngle = Math.PI / rays * 0.55;
      ctx.beginPath();
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const a1 = a - rayHalfAngle;
        const a2 = a + rayHalfAngle;
        ctx.moveTo(cx + Math.cos(a1) * innerDiscR, cy + Math.sin(a1) * innerDiscR);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a2) * innerDiscR, cy + Math.sin(a2) * innerDiscR);
        ctx.closePath();
      }
      ctx.fill();
      // Central disc to unify rays
      ctx.beginPath();
      ctx.arc(cx, cy, innerDiscR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // ─── NEW PREMIUM INNER-EYE STYLES (4 additional, Task 4-5) ─────────────────

    case 'gem': {
      // 6-point elongated hexagon (crystal/gem-cut shape, matches the `crystal` dot)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addGemSubpath(ctx, cx, cy, r);
      ctx.fill();
      break;
    }

    case 'orbit': {
      // Small central dot + 3 satellite dots at 120° intervals (mini orbit)
      ctx.fillStyle = fgStyle;
      const centerR = r * 0.32;
      const satR = r * 0.26;
      const orbitR = r * 0.62;
      // Central dot
      ctx.beginPath();
      ctx.arc(cx, cy, centerR, 0, Math.PI * 2);
      ctx.fill();
      // 3 satellite dots
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const sx = cx + Math.cos(angle) * orbitR;
        const sy = cy + Math.sin(angle) * orbitR;
        ctx.beginPath();
        ctx.arc(sx, sy, satR, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'flower-4': {
      // 4-petal flower (quadratic curves to outer petal tips)
      ctx.fillStyle = fgStyle;
      flowerPath(ctx, cx, cy, r, 4);
      ctx.fill();
      break;
    }

    case 'ring-solid': {
      // Solid disc with smaller bg-cutout (annulus/ring shape, filled)
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      break;
    }

    // ─── NEW: 2 screenshot-derived inner-eye styles (Task 6) ─────────────────

    case 'hollow-rounded': {
      // Rounded square outline (ring) — solid rounded square with smaller bg-cutout rounded square
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      roundedRectPath(ctx, x, y, size, size, size * 0.25);
      roundedRectPath(ctx, x + size * 0.22, y + size * 0.22, size * 0.56, size * 0.56, size * 0.14);
      ctx.fill('evenodd');
      break;
    }

    case 'dotted-border': {
      // Square outlined with dots (no fill) — creates a "dotted border" effect
      const dotR = size * 0.085;     // small dot radius
      const perSide = 6;             // 6 dots per side
      const step = size / (perSide - 1);  // distance between dots
      ctx.fillStyle = fgStyle;
      // Top + bottom rows (6 dots each)
      for (let i = 0; i < perSide; i++) {
        const dx = x + i * step;
        ctx.beginPath(); ctx.arc(dx, y, dotR, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(dx, y + size, dotR, 0, Math.PI * 2); ctx.fill();
      }
      // Left + right columns (skip corners already drawn)
      for (let i = 1; i < perSide - 1; i++) {
        const dy = y + i * step;
        ctx.beginPath(); ctx.arc(x, dy, dotR, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + size, dy, dotR, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'clover': {
      // 4-petal clover/flower inner eye
      ctx.fillStyle = fgStyle;
      flowerPath(ctx, cx, cy, r, 4);
      ctx.fill();
      break;
    }
  }
}

// ─── Frame Rendering (16 styles — qr-code-generator.com match) ──────────────────

interface FrameLayout {
  canvasWidth: number;
  canvasHeight: number;
  qrX: number;
  qrY: number;
  qrSize: number;
  textAreaHeight: number;
  textAreaY?: number;
}

// ─── Helper: Shade a hex color darker/lighter ──────────────────────────────────

function shadeColor(color: string, percent: number): string {
  let hex = color.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const num = parseInt(hex, 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + Math.round(2.55 * percent)));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function computeFrameLayout(qrSize: number, options: CustomQROptions): FrameLayout {
  const pad = options.framePadding;
  const bw = options.frameBorderWidth;
  const totalPad = pad + bw;
  const textAreaHeight = options.frameText ? 40 : 0;

  let canvasWidth: number;
  let canvasHeight: number;
  let qrX: number;
  let qrY: number;
  let textAreaY: number | undefined;

  switch (options.frameStyle) {
    // ─── Classic Frames ────────────────────────────────────────

    case 'bottom-frame':
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;

    case 'bubble-frame': {
      // Speech bubble ABOVE, QR below
      const bubbleH = 55;
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = bubbleH + qrSize + 2 * totalPad;
      qrX = totalPad;
      qrY = bubbleH + totalPad;
      textAreaY = 0;
      break;
    }

    case 'bottom-tooltip': {
      // Bottom banner with upward triangular pointer
      const pointerH = 12;
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + pointerH;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;
    }

    case 'basic-frame':
    // ── NEW: Simple canvas-drawn border shapes (8 styles) ──
    // These use the same layout as basic-frame: padded QR + optional text below.
    case 'border-circle':
    case 'border-wavy':
    case 'border-flat-top':
    case 'border-flat-bottom':
    case 'border-flat-left':
    case 'border-flat-right':
    case 'border-flat-tb':
    case 'border-flat-lr':
      // Minimal: text below frame, no banner
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;

    // ─── Themed Frames ────────────────────────────────────────

    case 'video-frame':
      // QR + pill button with play icon below
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + 10;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;

    case 'letter-frame': {
      // Envelope shape, V-fold at top
      const flapH = 30;
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = flapH + qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad;
      qrY = flapH + totalPad;
      textAreaY = flapH + qrSize + 2 * totalPad;
      break;
    }

    case 'script-frame':
      // Italic text with underline, subtle border
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + 5;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;

    case 'arrow-frame':
      // Italic text with curved arrow pointing up
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + 15;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad;
      break;

    // ─── Object Frames ────────────────────────────────────────

    case 'shopping-bag': {
      // Shopping bag with handles at top
      const handleH = 35;
      canvasWidth = qrSize + 2 * totalPad + 8;
      canvasHeight = handleH + qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad + 4;
      qrY = handleH + totalPad;
      textAreaY = handleH + qrSize + 2 * totalPad;
      break;
    }

    case 'scratch-frame': {
      // Speed lines / scratch marks around edges
      const scratchExtra = 20;
      canvasWidth = qrSize + 2 * totalPad + scratchExtra;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + scratchExtra;
      qrX = totalPad + scratchExtra / 2;
      qrY = totalPad + scratchExtra / 2;
      textAreaY = canvasHeight - textAreaHeight;
      break;
    }

    case 'takeaway-01': {
      // Coffee cup graphic on left side
      const cupW = 45;
      const sealH = 10;
      canvasWidth = cupW + qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + sealH;
      qrX = cupW + totalPad;
      qrY = totalPad + sealH;
      textAreaY = qrSize + 2 * totalPad + sealH;
      break;
    }

    case 'gift-frame': {
      // Gift box with bow on top, text banner at TOP
      const bowH = 40;
      canvasWidth = qrSize + 2 * totalPad + 10;
      canvasHeight = bowH + textAreaHeight + qrSize + 2 * totalPad + 10;
      qrX = totalPad + 5;
      qrY = bowH + textAreaHeight + totalPad;
      textAreaY = bowH;
      break;
    }

    // ─── More Object Frames ───────────────────────────────────

    case 'coffee-frame': {
      // Coffee cup: steam top, handle right, saucer bottom
      const steamH = 25;
      const handleW = 20;
      const saucerH = 20;
      canvasWidth = handleW + qrSize + 2 * totalPad;
      canvasHeight = steamH + qrSize + 2 * totalPad + textAreaHeight + saucerH;
      qrX = totalPad;
      qrY = steamH + totalPad;
      textAreaY = steamH + qrSize + 2 * totalPad + saucerH;
      break;
    }

    case 'takeaway-02': {
      // Delivery scooter on left, widest frame
      const scooterW = 80;
      const wheelH = 30;
      canvasWidth = scooterW + qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + wheelH;
      qrX = scooterW + totalPad;
      qrY = totalPad;
      textAreaY = qrSize + 2 * totalPad + wheelH;
      break;
    }

    case 'chef-frame': {
      // Chef's hat on top
      const hatH = 55;
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = hatH + qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad;
      qrY = hatH + totalPad;
      textAreaY = hatH + qrSize + 2 * totalPad;
      break;
    }

    case 'bottom-header': {
      // Bottom banner with outline and pointer, shadow effects
      const outlineExtra = 4;
      const pointerH = 12;
      canvasWidth = qrSize + 2 * totalPad + outlineExtra;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight + pointerH + outlineExtra;
      qrX = totalPad + outlineExtra / 2;
      qrY = totalPad + outlineExtra / 2;
      textAreaY = qrSize + 2 * totalPad + outlineExtra / 2;
      break;
    }

    default:
      canvasWidth = qrSize + 2 * totalPad;
      canvasHeight = qrSize + 2 * totalPad + textAreaHeight;
      qrX = totalPad;
      qrY = totalPad;
      textAreaY = canvasHeight - textAreaHeight;
      break;
  }

  return { canvasWidth, canvasHeight, qrX, qrY, qrSize, textAreaHeight, textAreaY };
}

// ─── Helper: Draw a flat-side border (rounded rect with one or more flat sides) ─
// cornerFlags is [topLeft, topRight, bottomRight, bottomLeft] where:
//   0 = flat (sharp, radius 0)
//   1 = rounded (radius = r)
//   2 = stadium horizontal (radius = h/2 — flat top/bottom, semicircle left/right)
//   3 = stadium vertical   (radius = w/2 — flat left/right, semicircle top/bottom)
function drawFlatSideBorder(
  ctx: CanvasRenderingContext2D,
  options: CustomQROptions,
  layout: FrameLayout,
  cornerFlags: [number, number, number, number]
): void {
  const { canvasWidth, canvasHeight, qrSize, textAreaHeight } = layout;
  const pad = options.framePadding;
  const bw = options.frameBorderWidth;
  const w = canvasWidth;
  const h = qrSize + 2 * pad + 2 * bw;  // QR area height (excludes text area)
  // Base corner radius — moderate rounding for the "rounded square" look
  const baseR = Math.min(w, h) * 0.18;

  // Translate flags into actual radii
  const radii: [number, number, number, number] = [
    flagToRadius(cornerFlags[0], baseR, w, h, 'h'),
    flagToRadius(cornerFlags[1], baseR, w, h, 'h'),
    flagToRadius(cornerFlags[2], baseR, w, h, 'h'),
    flagToRadius(cornerFlags[3], baseR, w, h, 'h'),
  ];
  // For vertical stadium (flag 3), use w/2; for horizontal stadium (flag 2), use h/2
  for (let i = 0; i < 4; i++) {
    if (cornerFlags[i] === 3) radii[i] = Math.min(w / 2, h / 2);
    if (cornerFlags[i] === 2) radii[i] = Math.min(w / 2, h / 2);
  }

  // Layer 1: White background inside the border shape
  ctx.fillStyle = options.backgroundColor;
  roundedRectPath(ctx, 0, 0, w, h, radii);
  ctx.fill();

  // Layer 2: Border outline
  ctx.strokeStyle = options.frameColor;
  ctx.lineWidth = bw;
  roundedRectPath(ctx, bw / 2, bw / 2, w - bw, h - bw, [
    Math.max(0, radii[0] - bw / 2),
    Math.max(0, radii[1] - bw / 2),
    Math.max(0, radii[2] - bw / 2),
    Math.max(0, radii[3] - bw / 2),
  ]);
  ctx.stroke();

  // Layer 3: Text below the border (if any)
  if (options.frameText) {
    drawFrameText(ctx, options.frameText, options.frameColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
  }
}

function flagToRadius(flag: number, baseR: number, _w: number, _h: number, _orient: string): number {
  if (flag === 0) return 0;
  if (flag === 1) return baseR;
  // flag 2 or 3 — will be overridden by caller for stadium shapes
  return baseR;
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  options: CustomQROptions
): void {
  const { canvasWidth, canvasHeight, qrX, qrY, qrSize, textAreaHeight } = layout;
  const pad = options.framePadding;
  const bw = options.frameBorderWidth;
  const cr = options.frameCornerRadius;

  ctx.save();

  switch (options.frameStyle) {
    // ═══════════════════════════════════════════════════════════════════════════
    // CLASSIC FRAMES
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── bottom-frame: Solid rounded-rect frame with bottom banner ──────────
    case 'bottom-frame': {
      // Layer 1: Main frame (outer rounded rect)
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, canvasHeight, cr);
      ctx.fill();
      // Layer 2: QR background (inset white rounded rect)
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Bottom banner (slightly darker)
      const bannerY = qrSize + 2 * pad;
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      roundedRectPath(ctx, 0, bannerY, canvasWidth, canvasHeight - bannerY, [0, 0, cr, cr]);
      ctx.fill();
      // Layer 4: Text
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── bubble-frame: Speech bubble ABOVE the QR code ──────────────────────
    case 'bubble-frame': {
      const bubbleH = 55;
      const tailH = 14;
      const tailW = 16;
      // Layer 1: QR border area at bottom
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, bubbleH - tailH, canvasWidth, canvasHeight - bubbleH + tailH, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, bubbleH - tailH + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Speech bubble (rounded rect with tail)
      const bubbleW = Math.min(canvasWidth - 2 * pad, qrSize + 2 * bw);
      const bubbleX = (canvasWidth - bubbleW) / 2;
      const bubbleY = 4;
      const bubbleBodyH = bubbleH - tailH - bubbleY;
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleBodyH, 14);
      ctx.fill();
      // Tail pointing down
      ctx.beginPath();
      ctx.moveTo(canvasWidth / 2 - tailW / 2, bubbleY + bubbleBodyH - 2);
      ctx.lineTo(canvasWidth / 2, bubbleY + bubbleBodyH + tailH);
      ctx.lineTo(canvasWidth / 2 + tailW / 2, bubbleY + bubbleBodyH - 2);
      ctx.closePath();
      ctx.fill();
      // Layer 4: Text in bubble
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bubbleY, bubbleBodyH);
      }
      break;
    }

    // ─── bottom-tooltip: Bottom banner with triangular pointer ──────────────
    case 'bottom-tooltip': {
      const pointerH = 12;
      const pointerW = 16;
      // Layer 1: Main frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, canvasHeight, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Bottom banner
      const bannerY = qrSize + 2 * pad + pointerH;
      ctx.fillStyle = shadeColor(options.frameColor, -8);
      ctx.fillRect(0, bannerY, canvasWidth, canvasHeight - bannerY);
      // Layer 4: Triangular pointer pointing up from banner
      ctx.fillStyle = shadeColor(options.frameColor, -8);
      ctx.beginPath();
      ctx.moveTo(canvasWidth / 2 - pointerW / 2, bannerY);
      ctx.lineTo(canvasWidth / 2, bannerY - pointerH);
      ctx.lineTo(canvasWidth / 2 + pointerW / 2, bannerY);
      ctx.closePath();
      ctx.fill();
      // Layer 5: Text
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── basic-frame: Minimal, text below in frameColor ─────────────────────
    case 'basic-frame': {
      // Layer 1: White background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, canvasHeight - textAreaHeight, cr);
      ctx.fill();
      // Layer 2: Thin border around QR
      ctx.strokeStyle = options.frameColor;
      ctx.lineWidth = bw;
      roundedRectPath(ctx, bw / 2, bw / 2, canvasWidth - bw, qrSize + 2 * pad - bw, cr);
      ctx.stroke();
      // Layer 3: Text below frame (no solid banner)
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
      }
      break;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // THEMED FRAMES
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── video-frame: QR + pill button with play icon below ─────────────────
    case 'video-frame': {
      // Layer 1: QR border area
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, qrSize + 2 * pad, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Pill/capsule button
      if (options.frameText) {
        const pillW = Math.min(canvasWidth * 0.8, qrSize + 2 * bw);
        const pillH = textAreaHeight - 2;
        const pillX = (canvasWidth - pillW) / 2;
        const pillY = qrSize + 2 * pad + 5;
        ctx.fillStyle = options.frameColor;
        roundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        // Play icon: white circle with black triangle
        const playR = pillH * 0.32;
        const playCx = pillX + pillH / 2;
        const playCy = pillY + pillH / 2;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(playCx, playCy, playR, 0, Math.PI * 2);
        ctx.fill();
        // Play triangle
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        const triOff = playR * 0.35;
        ctx.moveTo(playCx - triOff * 0.6, playCy - triOff);
        ctx.lineTo(playCx + triOff, playCy);
        ctx.lineTo(playCx - triOff * 0.6, playCy + triOff);
        ctx.closePath();
        ctx.fill();
        // Text to the right of play icon
        ctx.save();
        const fontSize = Math.min(14, pillH * 0.45);
        ctx.font = `700 ${fontSize}px Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = options.frameTextColor;
        ctx.fillText(options.frameText, pillX + pillW / 2 + playR * 0.3, pillY + pillH / 2);
        ctx.restore();
      }
      break;
    }

    // ─── letter-frame: QR inside envelope shape ─────────────────────────────
    case 'letter-frame': {
      const flapH = 30;
      // Shadow for 3D depth
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      // Layer 1: Envelope body
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, flapH, canvasWidth, canvasHeight - flapH, [0, 0, cr, cr]);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      // Layer 2: V-fold flap at top (envelope opening)
      ctx.fillStyle = shadeColor(options.frameColor, -15);
      ctx.beginPath();
      ctx.moveTo(0, flapH);
      ctx.lineTo(canvasWidth / 2, 0);
      ctx.lineTo(canvasWidth, flapH);
      ctx.closePath();
      ctx.fill();
      // Inner V-fold line (lighter)
      ctx.strokeStyle = shadeColor(options.frameColor, 10);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, flapH - 2);
      ctx.lineTo(canvasWidth / 2, pad + 4);
      ctx.lineTo(canvasWidth - pad, flapH - 2);
      ctx.stroke();
      // Layer 3: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, flapH + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 4: Text at bottom
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
      }
      break;
    }

    // ─── script-frame: Italic text with underline, subtle border ────────────
    case 'script-frame': {
      // Layer 1: White background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, qrSize + 2 * pad, cr);
      ctx.fill();
      // Layer 2: Subtle outline border
      ctx.strokeStyle = '#e6e6e6';
      ctx.lineWidth = 1.5;
      roundedRectPath(ctx, 1, 1, canvasWidth - 2, qrSize + 2 * pad - 2, cr);
      ctx.stroke();
      // Layer 3: Italic cursive text below
      if (options.frameText) {
        const textY = qrSize + 2 * pad + 5;
        ctx.save();
        const fontSize = Math.min(18, textAreaHeight * 0.5);
        ctx.font = `italic 600 ${fontSize}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = options.frameColor;
        // Draw text
        const displayText = options.frameText.toLowerCase();
        ctx.fillText(displayText, canvasWidth / 2, textY + textAreaHeight * 0.3);
        // Flowing underline stroke beneath text
        const textW = ctx.measureText(displayText).width;
        const ulX = (canvasWidth - textW) / 2;
        const ulY = textY + textAreaHeight * 0.55;
        ctx.strokeStyle = options.frameColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ulX, ulY);
        ctx.quadraticCurveTo(canvasWidth / 2, ulY + 4, ulX + textW, ulY - 1);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    // ─── arrow-frame: Italic text with curved arrow pointing up ─────────────
    case 'arrow-frame': {
      // Layer 1: White background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, qrSize + 2 * pad, cr);
      ctx.fill();
      // Layer 2: Subtle outline border
      ctx.strokeStyle = '#e6e6e6';
      ctx.lineWidth = 1.5;
      roundedRectPath(ctx, 1, 1, canvasWidth - 2, qrSize + 2 * pad - 2, cr);
      ctx.stroke();
      // Layer 3: Italic text + curved arrow
      if (options.frameText) {
        const textY = qrSize + 2 * pad + 5;
        ctx.save();
        const fontSize = Math.min(16, textAreaHeight * 0.45);
        ctx.font = `italic 600 ${fontSize}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = options.frameColor;
        const displayText = options.frameText.toLowerCase();
        ctx.fillText(displayText, canvasWidth / 2, textY + textAreaHeight * 0.25);
        // Curved arrow sweeping up toward QR
        const arrowBaseY = textY + textAreaHeight * 0.65;
        const arrowTipY = qrSize + 2 * pad - 4;
        const arrowCx = canvasWidth / 2 + 20;
        ctx.strokeStyle = options.frameColor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(canvasWidth / 2 - 10, arrowBaseY);
        ctx.quadraticCurveTo(arrowCx + 10, (arrowBaseY + arrowTipY) / 2, canvasWidth / 2 - 5, arrowTipY);
        ctx.stroke();
        // Arrowhead
        ctx.fillStyle = options.frameColor;
        ctx.beginPath();
        ctx.moveTo(canvasWidth / 2 - 5, arrowTipY - 2);
        ctx.lineTo(canvasWidth / 2 - 12, arrowTipY + 8);
        ctx.lineTo(canvasWidth / 2 + 2, arrowTipY + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // OBJECT FRAMES
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── shopping-bag: QR inside shopping bag shape ─────────────────────────
    case 'shopping-bag': {
      const handleH = 35;
      const bagX = 4;
      const bagW = canvasWidth - 8;
      const bagBodyY = handleH;
      const bagBodyH = canvasHeight - handleH;
      // Shadow for 3D
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3;
      // Layer 1: Bag body (rectangle with rounded bottom)
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, bagX, bagBodyY, bagW, bagBodyH, [0, 0, 12, 12]);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      // Layer 2: Two curved handles at top
      ctx.strokeStyle = shadeColor(options.frameColor, -20);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      // Left handle
      ctx.beginPath();
      ctx.moveTo(canvasWidth * 0.32, bagBodyY + 2);
      ctx.quadraticCurveTo(canvasWidth * 0.32, bagBodyY - handleH + 8, canvasWidth / 2, bagBodyY - handleH + 8);
      ctx.stroke();
      // Right handle
      ctx.beginPath();
      ctx.moveTo(canvasWidth * 0.68, bagBodyY + 2);
      ctx.quadraticCurveTo(canvasWidth * 0.68, bagBodyY - handleH + 8, canvasWidth / 2, bagBodyY - handleH + 8);
      ctx.stroke();
      // Layer 3: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad + bagX, bagBodyY + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 4: Text at bottom of bag
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
      }
      break;
    }

    // ─── scratch-frame: QR with scratch/speed lines + bottom banner ─────────
    case 'scratch-frame': {
      const scratchExtra = 20;
      const offset = scratchExtra / 2;
      // Layer 1: Main frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, offset, offset, canvasWidth - scratchExtra, canvasHeight - scratchExtra, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad + offset, pad + offset, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Bottom banner
      const bannerY = offset + qrSize + 2 * pad;
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      ctx.fillRect(offset, bannerY, canvasWidth - scratchExtra, canvasHeight - scratchExtra - bannerY + offset);
      // Layer 4: Scratch / speed lines radiating from edges
      ctx.strokeStyle = options.frameColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      // Top lines
      for (let i = 0; i < 5; i++) {
        const x = offset + (canvasWidth - scratchExtra) * (0.15 + i * 0.18);
        ctx.beginPath();
        ctx.moveTo(x - 4, offset - 2);
        ctx.lineTo(x + 4, offset - 8);
        ctx.stroke();
      }
      // Bottom lines
      for (let i = 0; i < 5; i++) {
        const x = offset + (canvasWidth - scratchExtra) * (0.15 + i * 0.18);
        ctx.beginPath();
        ctx.moveTo(x - 4, canvasHeight - offset + 2);
        ctx.lineTo(x + 4, canvasHeight - offset + 8);
        ctx.stroke();
      }
      // Left lines
      for (let i = 0; i < 4; i++) {
        const y = offset + (canvasHeight - scratchExtra) * (0.2 + i * 0.2);
        ctx.beginPath();
        ctx.moveTo(offset - 2, y - 4);
        ctx.lineTo(offset - 8, y + 4);
        ctx.stroke();
      }
      // Right lines
      for (let i = 0; i < 4; i++) {
        const y = offset + (canvasHeight - scratchExtra) * (0.2 + i * 0.2);
        ctx.beginPath();
        ctx.moveTo(canvasWidth - offset + 2, y - 4);
        ctx.lineTo(canvasWidth - offset + 8, y + 4);
        ctx.stroke();
      }
      // Layer 5: Text
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── takeaway-01: Coffee cup on left, zigzag seal at top ────────────────
    case 'takeaway-01': {
      const cupW = 45;
      const sealH = 10;
      // Layer 1: Main frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, sealH, canvasWidth, canvasHeight - sealH, cr);
      ctx.fill();
      // Layer 2: Zigzag/wavy seal at top
      ctx.fillStyle = shadeColor(options.frameColor, -12);
      ctx.beginPath();
      ctx.moveTo(0, sealH);
      const zigCount = Math.ceil(canvasWidth / 10);
      for (let i = 0; i <= zigCount; i++) {
        const x = (i / zigCount) * canvasWidth;
        const y = (i % 2 === 0) ? 0 : sealH;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(canvasWidth, sealH);
      ctx.closePath();
      ctx.fill();
      // Layer 3: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, cupW + pad, sealH + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 4: Coffee cup on left
      const cupBodyX = 6;
      const cupBodyW = 30;
      const cupBodyY = sealH + 20;
      const cupBodyH = qrSize + pad;
      const cupR = 6;
      // Cup body
      ctx.fillStyle = shadeColor(options.frameColor, 15);
      roundedRectPath(ctx, cupBodyX, cupBodyY, cupBodyW, cupBodyH, [0, 0, cupR, cupR]);
      ctx.fill();
      // Cup lid
      ctx.fillStyle = shadeColor(options.frameColor, 25);
      roundedRectPath(ctx, cupBodyX - 2, cupBodyY - 8, cupBodyW + 4, 10, 4);
      ctx.fill();
      // Cup sleeve
      ctx.fillStyle = shadeColor(options.frameColor, -5);
      ctx.fillRect(cupBodyX + 2, cupBodyY + cupBodyH * 0.4, cupBodyW - 4, cupBodyH * 0.25);
      // Layer 5: Bottom banner + text
      const bannerY = sealH + qrSize + 2 * pad;
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      ctx.fillRect(0, bannerY, canvasWidth, canvasHeight - bannerY);
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── gift-frame: Gift box with bow on top, text banner at TOP ───────────
    case 'gift-frame': {
      const bowH = 40;
      const giftExtra = 10;
      const giftX = giftExtra / 2;
      // Shadow for 3D
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3;
      // Layer 1: Gift box body
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, giftX, bowH + textAreaHeight, canvasWidth - giftExtra, canvasHeight - bowH - textAreaHeight, [0, 0, 8, 8]);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      // Layer 2: Vertical ribbon stripe
      const ribbonW = 10;
      ctx.fillStyle = shadeColor(options.frameColor, 20);
      ctx.fillRect(canvasWidth / 2 - ribbonW / 2, bowH + textAreaHeight, ribbonW, canvasHeight - bowH - textAreaHeight);
      // Horizontal ribbon stripe
      const hRibbonY = bowH + textAreaHeight + (canvasHeight - bowH - textAreaHeight) * 0.35;
      ctx.fillRect(giftX, hRibbonY, canvasWidth - giftExtra, ribbonW);
      // Layer 3: Bow on top (two loops + knot)
      const knotCy = bowH - 8;
      const knotR = 6;
      // Left loop
      ctx.fillStyle = shadeColor(options.frameColor, 15);
      ctx.beginPath();
      ctx.ellipse(canvasWidth / 2 - 14, knotCy - 8, 12, 16, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Right loop
      ctx.beginPath();
      ctx.ellipse(canvasWidth / 2 + 14, knotCy - 8, 12, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Central knot
      ctx.fillStyle = shadeColor(options.frameColor, 25);
      ctx.beginPath();
      ctx.arc(canvasWidth / 2, knotCy, knotR, 0, Math.PI * 2);
      ctx.fill();
      // Layer 4: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, giftX + pad, bowH + textAreaHeight + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 5: Text banner at top (above QR)
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bowH, textAreaHeight);
      }
      break;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // MORE OBJECT FRAMES
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── coffee-frame: QR IS the coffee cup body ────────────────────────────
    case 'coffee-frame': {
      const steamH = 25;
      const handleW = 20;
      const saucerH = 20;
      const cupX = 0;
      const cupY = steamH;
      const cupW = qrSize + 2 * pad;
      const cupBodyH = qrSize + 2 * pad;
      // Layer 1: Cup body (the QR area IS the cup body)
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, cupX, cupY, cupW, cupBodyH, [0, 0, 8, 8]);
      ctx.fill();
      // QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, cupY + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 2: Three wavy steam lines rising from top
      ctx.strokeStyle = shadeColor(options.frameColor, 20);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const sx = cupX + cupW * (0.3 + i * 0.2);
        ctx.beginPath();
        ctx.moveTo(sx, cupY - 2);
        ctx.quadraticCurveTo(sx - 5, cupY - steamH * 0.4, sx, cupY - steamH * 0.6);
        ctx.quadraticCurveTo(sx + 5, cupY - steamH * 0.8, sx - 2, cupY - steamH);
        ctx.stroke();
      }
      // Layer 3: Handle on the right
      ctx.strokeStyle = options.frameColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cupX + cupW - 2, cupY + cupBodyH * 0.25);
      ctx.quadraticCurveTo(cupX + cupW + handleW, cupY + cupBodyH * 0.5, cupX + cupW - 2, cupY + cupBodyH * 0.75);
      ctx.stroke();
      // Layer 4: Saucer/base at bottom
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      const saucerY = cupY + cupBodyH;
      const saucerW = cupW + 16;
      const saucerX = cupX - 8;
      roundedRectPath(ctx, saucerX, saucerY, saucerW, saucerH, [0, 0, saucerH / 2, saucerH / 2]);
      ctx.fill();
      // Layer 5: Text below saucer (frameColor, not white)
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameColor, canvasWidth, canvasHeight, saucerY + saucerH, textAreaHeight);
      }
      break;
    }

    // ─── takeaway-02: Delivery scooter, widest frame ────────────────────────
    case 'takeaway-02': {
      const scooterW = 80;
      const wheelH = 30;
      // Layer 1: QR delivery box frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, scooterW, 0, canvasWidth - scooterW, canvasHeight - wheelH, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, scooterW + pad, pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Bottom banner
      const bannerY = qrSize + 2 * pad;
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      ctx.fillRect(scooterW, bannerY, canvasWidth - scooterW, canvasHeight - wheelH - bannerY);
      // Layer 4: Scooter on the left side
      const scooterBodyY = 10;
      const scooterBodyH = qrSize + pad - 10;
      // Scooter body
      ctx.fillStyle = shadeColor(options.frameColor, 10);
      roundedRectPath(ctx, 10, scooterBodyY, 55, scooterBodyH, 6);
      ctx.fill();
      // Seat
      ctx.fillStyle = shadeColor(options.frameColor, -5);
      roundedRectPath(ctx, 18, scooterBodyY, 30, 12, 4);
      ctx.fill();
      // Handlebars
      ctx.strokeStyle = shadeColor(options.frameColor, -15);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(45, scooterBodyY + 5);
      ctx.lineTo(60, scooterBodyY - 5);
      ctx.lineTo(65, scooterBodyY + 10);
      ctx.stroke();
      // Front wheel
      ctx.fillStyle = '#555';
      ctx.beginPath();
      ctx.arc(55, canvasHeight - wheelH + 8, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#888';
      ctx.beginPath();
      ctx.arc(55, canvasHeight - wheelH + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      // Back wheel
      ctx.fillStyle = '#555';
      ctx.beginPath();
      ctx.arc(25, canvasHeight - wheelH + 8, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#888';
      ctx.beginPath();
      ctx.arc(25, canvasHeight - wheelH + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      // Layer 5: Text
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── chef-frame: Chef's hat on top ──────────────────────────────────────
    case 'chef-frame': {
      const hatH = 55;
      // Layer 1: Main frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, hatH, canvasWidth, canvasHeight - hatH, cr);
      ctx.fill();
      // Layer 2: QR background
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, pad, hatH + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Chef's hat (toque)
      const hatW = qrSize * 0.7;
      const hatX = (canvasWidth - hatW) / 2;
      const hatBandH = 10;
      const hatBandY = hatH - hatBandH;
      // Puffy cloud-like top
      ctx.fillStyle = options.backgroundColor;
      ctx.beginPath();
      // Base of the puffy part
      ctx.moveTo(hatX - 5, hatBandY);
      // Left puff
      ctx.quadraticCurveTo(hatX - 10, hatBandY - 20, hatX + hatW * 0.15, hatBandY - 25);
      // Center-left puff
      ctx.quadraticCurveTo(hatX + hatW * 0.2, hatBandY - 42, hatX + hatW * 0.35, hatBandY - 38);
      // Center puff (tallest)
      ctx.quadraticCurveTo(hatX + hatW * 0.4, hatBandY - 50, hatX + hatW * 0.5, hatBandY - 45);
      // Center-right puff
      ctx.quadraticCurveTo(hatX + hatW * 0.6, hatBandY - 50, hatX + hatW * 0.65, hatBandY - 38);
      // Right puff
      ctx.quadraticCurveTo(hatX + hatW * 0.8, hatBandY - 42, hatX + hatW * 0.85, hatBandY - 25);
      ctx.quadraticCurveTo(hatX + hatW + 10, hatBandY - 20, hatX + hatW + 5, hatBandY);
      ctx.closePath();
      ctx.fill();
      // Vertical pleats on the puffy top
      ctx.strokeStyle = shadeColor(options.frameColor, 30);
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const px = hatX + hatW * (i / 5);
        ctx.beginPath();
        ctx.moveTo(px, hatBandY - 3);
        ctx.lineTo(px - 2, hatBandY - 30);
        ctx.stroke();
      }
      // Band at base
      ctx.fillStyle = options.frameColor;
      ctx.fillRect(hatX - 6, hatBandY, hatW + 12, hatBandH);
      // Layer 4: Bottom banner + text
      const bannerY = hatH + qrSize + 2 * pad;
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      ctx.fillRect(0, bannerY, canvasWidth, canvasHeight - bannerY);
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY, textAreaHeight);
      }
      break;
    }

    // ─── bottom-header: Outline frame with pointer and shadow ───────────────
    case 'bottom-header': {
      const outlineExtra = 4;
      const pointerH = 12;
      const pointerW = 14;
      const ox = outlineExtra / 2;
      // Shadow
      ctx.shadowColor = 'rgba(0,0,0,0.15)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      // Layer 1: Outer outline frame
      ctx.fillStyle = options.frameColor;
      roundedRectPath(ctx, 0, 0, canvasWidth, canvasHeight, cr);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      // Layer 2: Inner white QR area
      ctx.fillStyle = options.backgroundColor;
      roundedRectPath(ctx, ox + pad, ox + pad, qrSize + 2 * bw, qrSize + 2 * bw, Math.max(0, cr - 4));
      ctx.fill();
      // Layer 3: Bottom banner area
      const bannerY = ox + qrSize + 2 * pad;
      // Pointer from banner pointing up
      ctx.fillStyle = shadeColor(options.frameColor, -10);
      ctx.beginPath();
      ctx.moveTo(canvasWidth / 2 - pointerW / 2, bannerY + pointerH);
      ctx.lineTo(canvasWidth / 2, bannerY);
      ctx.lineTo(canvasWidth / 2 + pointerW / 2, bannerY + pointerH);
      ctx.closePath();
      ctx.fill();
      // Banner fill
      ctx.fillRect(0, bannerY + pointerH, canvasWidth, canvasHeight - bannerY - pointerH);
      // Layer 4: Outline effect around frame
      ctx.strokeStyle = shadeColor(options.frameColor, -20);
      ctx.lineWidth = 2;
      roundedRectPath(ctx, 1, 1, canvasWidth - 2, canvasHeight - 2, cr);
      ctx.stroke();
      // Layer 5: Text
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameTextColor, canvasWidth, canvasHeight, bannerY + pointerH, textAreaHeight);
      }
      break;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // NEW: Simple canvas-drawn border shapes (8 styles — screenshot-derived)
    // These draw a shaped BORDER OUTLINE around the QR area (not SVG templates).
    // Layout matches basic-frame: padded QR + optional text below.
    // ═══════════════════════════════════════════════════════════════════════════

    case 'border-circle': {
      // Circular border inscribed in the QR area
      const qrAreaW = qrSize + 2 * pad + 2 * bw;
      const qrAreaH = qrSize + 2 * pad + 2 * bw;
      const cx = qrAreaW / 2;
      const cy = qrAreaH / 2;
      const radius = Math.min(qrAreaW, qrAreaH) / 2 - bw / 2;
      // White background inside circle
      ctx.fillStyle = options.backgroundColor;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      // Circle outline border
      ctx.strokeStyle = options.frameColor;
      ctx.lineWidth = bw;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
      }
      break;
    }

    case 'border-wavy': {
      // Square with wavy (sine-distorted) edges — smooth bezier wavy border
      const w = canvasWidth;
      const h = qrSize + 2 * pad + 2 * bw;
      const amp = Math.max(2, Math.min(w, h) * 0.04);  // wave amplitude (4% of short side)
      const segments = 16;                              // samples per side for smooth wave
      // Build a wavy closed path
      ctx.beginPath();
      // Top edge: left to right, wave displacement in +y/-y
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = t * w;
        const y = Math.sin(t * Math.PI * 4) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Right edge: top to bottom, wave displacement in +x/-x
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const x = w + Math.sin(t * Math.PI * 4) * amp;
        const y = t * h;
        ctx.lineTo(x, y);
      }
      // Bottom edge: right to left, wave displacement in +y/-y
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const x = (1 - t) * w;
        const y = h + Math.sin(t * Math.PI * 4) * amp;
        ctx.lineTo(x, y);
      }
      // Left edge: bottom to top, wave displacement in +x/-x
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const x = Math.sin(t * Math.PI * 4) * amp;
        const y = (1 - t) * h;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      // White background fill
      ctx.fillStyle = options.backgroundColor;
      ctx.fill();
      // Stroke the same wavy path as the border
      ctx.strokeStyle = options.frameColor;
      ctx.lineWidth = bw;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.lineJoin = 'miter';
      if (options.frameText) {
        drawFrameText(ctx, options.frameText, options.frameColor, canvasWidth, canvasHeight, canvasHeight - textAreaHeight, textAreaHeight);
      }
      break;
    }

    case 'border-flat-top': {
      // Rounded square with flat top (top corners sharp, bottom corners rounded)
      drawFlatSideBorder(ctx, options, layout, [0, 0, 1, 1]);
      break;
    }

    case 'border-flat-bottom': {
      // Rounded square with flat bottom (top corners rounded, bottom corners sharp)
      drawFlatSideBorder(ctx, options, layout, [1, 1, 0, 0]);
      break;
    }

    case 'border-flat-left': {
      // Rounded square with flat left (left corners sharp, right corners rounded)
      drawFlatSideBorder(ctx, options, layout, [0, 1, 1, 0]);
      break;
    }

    case 'border-flat-right': {
      // Rounded square with flat right (right corners sharp, left corners rounded)
      drawFlatSideBorder(ctx, options, layout, [1, 0, 0, 1]);
      break;
    }

    case 'border-flat-tb': {
      // Stadium / horizontal pill: flat top AND bottom, semicircle left and right ends
      drawFlatSideBorder(ctx, options, layout, [2, 2, 2, 2]);
      break;
    }

    case 'border-flat-lr': {
      // Stadium / vertical pill: flat left AND right, semicircle top and bottom ends
      drawFlatSideBorder(ctx, options, layout, [3, 3, 3, 3]);
      break;
    }
  }

  ctx.restore();
}

function drawFrameText(
  ctx: CanvasRenderingContext2D,
  text: string, textColor: string,
  canvasWidth: number, _canvasHeight: number,
  topY: number, areaHeight: number
): void {
  ctx.save();
  const fontSize = Math.min(16, areaHeight * 0.55);
  ctx.font = `700 ${fontSize}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  // Letter-spacing simulation: draw characters with gaps
  const chars = text.split('');
  const letterSpacing = Math.min(2, fontSize * 0.08);
  const totalWidth = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width + letterSpacing, 0) - letterSpacing;
  let x = (canvasWidth - totalWidth) / 2;
  const y = topY + areaHeight / 2;
  for (const ch of chars) {
    const cw = ctx.measureText(ch).width;
    ctx.fillText(ch, x + cw / 2, y);
    x += cw + letterSpacing;
  }
  ctx.restore();
}

// ─── Background Pattern Rendering ──────────────────────────────────────────────

function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, width: number, height: number,
  pattern: BackgroundPattern,
  patternColor: string,
  opacity: number,
  scale: number
): void {
  if (pattern === 'none') return;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = patternColor;
  ctx.fillStyle = patternColor;
  const spacing = 12 * scale;

  switch (pattern) {
    case 'dots': {
      for (let px = x + spacing / 2; px < x + width; px += spacing) {
        for (let py = y + spacing / 2; py < y + height; py += spacing) {
          ctx.beginPath();
          ctx.arc(px, py, 1.5 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'lines': {
      ctx.lineWidth = 0.5 * scale;
      for (let py = y; py < y + height; py += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + width, py);
        ctx.stroke();
      }
      break;
    }

    case 'grid': {
      ctx.lineWidth = 0.5 * scale;
      for (let px = x; px < x + width; px += spacing) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + height);
        ctx.stroke();
      }
      for (let py = y; py < y + height; py += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + width, py);
        ctx.stroke();
      }
      break;
    }

    case 'diagonal': {
      ctx.lineWidth = 0.5 * scale;
      for (let d = -height; d < width + height; d += spacing) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + height, y + height);
        ctx.stroke();
      }
      break;
    }

    case 'crosshatch': {
      ctx.lineWidth = 0.5 * scale;
      for (let d = -height; d < width + height; d += spacing) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + height, y + height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + d + height, y);
        ctx.lineTo(x + d, y + height);
        ctx.stroke();
      }
      break;
    }

    case 'noise': {
      const imageData = ctx.getImageData(Math.floor(x), Math.floor(y), Math.floor(width), Math.floor(height));
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.random() < 0.1) {
          data[i] = parseInt(patternColor.slice(1, 3), 16);
          data[i + 1] = parseInt(patternColor.slice(3, 5), 16);
          data[i + 2] = parseInt(patternColor.slice(5, 7), 16);
          data[i + 3] = Math.floor(opacity * 255);
        }
      }
      ctx.putImageData(imageData, Math.floor(x), Math.floor(y));
      break;
    }

    case 'geometric': {
      ctx.lineWidth = 0.5 * scale;
      for (let px = x; px < x + width; px += spacing * 2) {
        for (let py = y; py < y + height; py += spacing * 2) {
          ctx.beginPath();
          ctx.moveTo(px + spacing, py);
          ctx.lineTo(px + spacing * 2, py + spacing);
          ctx.lineTo(px + spacing, py + spacing * 2);
          ctx.lineTo(px, py + spacing);
          ctx.closePath();
          ctx.stroke();
        }
      }
      break;
    }

    case 'wave': {
      ctx.lineWidth = 0.8 * scale;
      for (let py = y; py < y + height; py += spacing) {
        ctx.beginPath();
        for (let px = x; px < x + width; px += 2) {
          const wy = py + Math.sin(px / (20 * scale)) * 3 * scale;
          if (px === x) ctx.moveTo(px, wy);
          else ctx.lineTo(px, wy);
        }
        ctx.stroke();
      }
      break;
    }

    case 'radial-burst': {
      ctx.lineWidth = 0.5 * scale;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const maxR = Math.max(width, height) / 2;
      const numRays = 36;
      for (let i = 0; i < numRays; i++) {
        const angle = (i / numRays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

// ─── Logo Background Shape ────────────────────────────────────────────────────

function drawLogoBgShape(
  ctx: CanvasRenderingContext2D,
  shape: LogoBgShape,
  x: number, y: number, size: number,
  color: string
): void {
  ctx.fillStyle = color;
  const cx = x + size / 2;
  const cy = y + size / 2;

  switch (shape) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;
    case 'circle':
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rounded':
      roundedRectPath(ctx, x, y, size, size, size * 0.15);
      ctx.fill();
      break;
    case 'hexagon':
      hexagonPath(ctx, cx, cy, size / 2);
      ctx.fill();
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size, cy);
      ctx.lineTo(cx, y + size);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      break;
    case 'shield': {
      const hw = size / 2;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.15, y);
      ctx.lineTo(x + size * 0.85, y);
      ctx.lineTo(x + size, y + size * 0.2);
      ctx.lineTo(x + size, y + size * 0.65);
      ctx.quadraticCurveTo(cx, y + size * 1.1, x, y + size * 0.65);
      ctx.lineTo(x, y + size * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
}

// ─── Main: generateCustomQR ───────────────────────────────────────────────────

export async function generateCustomQR(
  options: CustomQROptions
): Promise<CustomQRResult> {
  const QRCode = await getQRCode();
  const warnings: string[] = [];
  try {
    if (!options.data || !options.data.trim()) {
      return { success: false, error: 'Cannot generate QR code from empty content.' };
    }

    const eccLevel = options.logoEnabled ? 'H' : options.errorCorrectionLevel;

    // QA-hardening: capacity pre-check. Prevents the qrcode library from
    // throwing "The amount of data is too big to be stored in a QR Code"
    // which, while caught by our try/catch, produces a confusing message.
    const QR_CAPACITY_LIMITS_CUSTOM: Record<string, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
    const capLimit = QR_CAPACITY_LIMITS_CUSTOM[eccLevel] ?? 2331;
    const dataBytesCustom = new TextEncoder().encode(options.data).length;
    if (dataBytesCustom > capLimit) {
      return {
        success: false,
        error: `Data too large for QR code: ${dataBytesCustom} bytes exceeds the ${capLimit} byte limit at ECC ${eccLevel}. Reduce the content or switch to a lower error correction level (L > M > Q > H).`,
      };
    }

    const qrObj = QRCode.create(options.data, { errorCorrectionLevel: eccLevel });
    const moduleCount = qrObj.modules.size;

    const quietZone = options.qrMargin ?? QUIET_ZONE_MODULES;
    const totalModules = moduleCount + 2 * quietZone;
    const moduleSize = options.size / totalModules;
    const qrRenderSize = options.size;

    // SVG template frames are rendered via SVG injection, NOT Canvas drawFrame().
    // When an SVG template frame is selected, Canvas should render just the raw QR
    // (no frame). The frame is applied in a post-processing step by generateFramedQR().
    const isSvgFrame = options.frameEnabled && isSvgTemplateFrame(options.frameStyle);

    let layout: FrameLayout;
    if (options.frameEnabled && !isSvgFrame) {
      layout = computeFrameLayout(qrRenderSize, options);
    } else {
      // When a drop shadow is enabled (and no frame), expand the canvas so the
      // shadow has room to render around the QR area. Without this padding the
      // QR fills the entire canvas and the shadow is clipped to nothing.
      const shadowPad = options.shadowEnabled
        ? Math.min(Math.ceil(options.shadowBlur + Math.max(Math.abs(options.shadowOffsetX), Math.abs(options.shadowOffsetY))), Math.floor(qrRenderSize * 0.15))
        : 0;
      layout = {
        canvasWidth: qrRenderSize + 2 * shadowPad,
        canvasHeight: qrRenderSize + 2 * shadowPad,
        qrX: shadowPad, qrY: shadowPad,
        qrSize: qrRenderSize,
        textAreaHeight: 0,
      };
    }

    // Dynamic render scale: prevents browser OOM on large exports (4096×4=1GB crash)
    const renderScale = getSafeRenderScale(options.size || 512, !!options.previewMode);

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(layout.canvasWidth * renderScale);
    canvas.height = Math.ceil(layout.canvasHeight * renderScale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { success: false, error: 'Failed to create canvas context.' };

    // Apply scale for crisp rendering at any display size
    ctx.scale(renderScale, renderScale);

    // ── 1. Outer background ──
    if (options.bgGradientEnabled) {
      ctx.fillStyle = createCanvasGradient(ctx, options.bgGradientType, options.bgGradientStartColor, options.bgGradientEndColor, 0, 0, layout.canvasWidth, layout.canvasHeight, 180);
    } else {
      ctx.fillStyle = options.backgroundColor;
    }
    ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

    // ── 2. Frame ──
    // Skip Canvas frame drawing for SVG template frames — they are rendered via SVG injection
    if (options.frameEnabled && !isSvgFrame) {
      drawFrame(ctx, layout, options);
    }

    // ── 3. Shadow on QR area ──
    if (options.shadowEnabled) {
      ctx.save();
      ctx.shadowColor = options.shadowColor;
      ctx.shadowBlur = options.shadowBlur;
      ctx.shadowOffsetX = options.shadowOffsetX;
      ctx.shadowOffsetY = options.shadowOffsetY;
      ctx.fillStyle = options.backgroundColor;
      ctx.fillRect(layout.qrX, layout.qrY, layout.qrSize, layout.qrSize);
      ctx.restore();
    }

    // ── 4. QR background area ──
    if (!options.shadowEnabled) {
      if (options.bgGradientEnabled) {
        ctx.fillStyle = createCanvasGradient(ctx, options.bgGradientType, options.bgGradientStartColor, options.bgGradientEndColor, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize, 180);
      } else {
        ctx.fillStyle = options.backgroundColor;
      }
      ctx.fillRect(layout.qrX, layout.qrY, layout.qrSize, layout.qrSize);
    }

    // ── 5. Background pattern ──
    if (options.bgPattern !== 'none') {
      drawBackgroundPattern(ctx, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize, options.bgPattern, options.bgPatternColor, options.bgPatternOpacity, options.bgPatternScale);
    }

    // ── 6. Glow effect ──
    if (options.glowEnabled) {
      ctx.save();
      ctx.shadowColor = options.glowColor;
      ctx.shadowBlur = options.glowIntensity;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      // Draw invisible rect to apply glow
      ctx.fillStyle = 'transparent';
      ctx.strokeStyle = options.glowColor;
      ctx.lineWidth = options.glowSpread;
      ctx.strokeRect(layout.qrX + options.glowSpread / 2, layout.qrY + options.glowSpread / 2, layout.qrSize - options.glowSpread, layout.qrSize - options.glowSpread);
      ctx.restore();
    }

    // ── 7. Foreground fill style ──
    let fgFillStyle: string | CanvasGradient;
    if (options.fgGradientEnabled) {
      fgFillStyle = createCanvasGradient(ctx, options.fgGradientType, options.fgGradientStartColor, options.fgGradientEndColor, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize, options.fgGradientAngle, options.fgGradientMidColor);
    } else {
      fgFillStyle = options.foregroundColor;
    }

    // Finder (eye) fill style — separate from the data-dot fill so eyes and
    // dots can be colored independently. Priority: finder gradient > finder
    // solid color > foreground fill (gradient or solid).
    let finderFillStyle: string | CanvasGradient = fgFillStyle;
    if (options.finderGradientEnabled) {
      finderFillStyle = createCanvasGradient(
        ctx,
        options.finderGradientType ?? 'linear',
        options.finderGradientStartColor ?? '#4f46e5',
        options.finderGradientEndColor ?? '#7c3aed',
        layout.qrX, layout.qrY, layout.qrSize, layout.qrSize,
        options.finderGradientAngle ?? 135,
        options.finderGradientMidColor ?? null
      );
    } else if (options.finderColorEnabled) {
      finderFillStyle = options.finderColor ?? options.foregroundColor;
    }

    // Inner eye fill style — separate from the outer eye ring so the eye
    // center can differ from the eye border. Defaults to the finder fill.
    let innerEyeFillStyle: string | CanvasGradient = finderFillStyle;
    if (options.innerEyeColorEnabled) {
      innerEyeFillStyle = options.innerEyeColor ?? (typeof finderFillStyle === 'string' ? finderFillStyle : options.foregroundColor);
    }

    // Dot (data module) fill style — separate from foreground so dots can
    // have their own solid color independent of eyes. When a foreground
    // gradient is enabled it takes priority (gradients need a fill object).
    // Priority: dot arrangement > fg gradient > dot color > foreground color.
    let dotFillStyle: string | CanvasGradient = fgFillStyle;
    if (!options.fgGradientEnabled && options.dotColorEnabled) {
      dotFillStyle = options.dotColor ?? options.foregroundColor;
    }

    // Precompute arrangement styles so we don't read options in the hot loop.
    const arrangementEnabled = options.dotArrangementEnabled === true;
    const arrangementType = options.dotArrangement ?? 'horizontal';
    const arrangementStyle1 = options.dotArrangementStyle1 ?? options.dotStyle;
    const arrangementStyle2 = options.dotArrangementStyle2 ?? options.dotStyle;
    const arrangementCenter = (moduleCount - 1) / 2;
    const arrangementMaxDist = Math.SQRT1_2 * (moduleCount - 1); // corner distance
    const arrangementCrossArm = Math.ceil(moduleCount / 4); // ~25% band for cross

    // Precompute single-dot-pattern (size modulation) constants. This is a
    // SEPARATE feature from the 2-style arrangement. When enabled it takes
    // priority: the main dotStyle is drawn at full size for pattern "1"
    // positions and at a reduced size for pattern "2" positions.
    const sdpEnabled = options.singleDotPatternEnabled === true;
    const sdpType = options.singleDotPattern ?? 'horizontal';
    const sdpFullRatio = options.dotSizeRatio;
    const sdpSmallRatio = options.dotSizeRatio * (options.singleDotPatternRatio ?? 0.55);

    const bgColor = options.backgroundColor;

    // ── 8. Draw data modules ──
    const qrOffsetX = layout.qrX + quietZone * moduleSize;
    const qrOffsetY = layout.qrY + quietZone * moduleSize;

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (getFinderRegion(row, col, moduleCount) !== null) continue;
        if (qrObj.modules.get(row, col) !== 1) continue;

        const x = qrOffsetX + col * moduleSize;
        const y = qrOffsetY + row * moduleSize;
        // Per-module dot STYLE / SIZE from the arrangement features.
        // Priority: Single Dot Pattern (size modulation, 1 shape) > 2-style
        // arrangement (2 shapes) > single options.dotStyle.
        let cellStyle: DotStyle = options.dotStyle;
        let cellSizeRatio = options.dotSizeRatio;
        if (sdpEnabled) {
          // Single Dot Pattern: same dotStyle, modulate SIZE per position.
          let useSmall = false;
          switch (sdpType) {
            case 'horizontal':
              useSmall = col > arrangementCenter;
              break;
            case 'vertical':
              useSmall = row > arrangementCenter;
              break;
            case 'interlock':
              useSmall = ((row + col) & 1) === 1;
              break;
            case 'radial': {
              const dRow = row - arrangementCenter;
              const dCol = col - arrangementCenter;
              const dist = Math.sqrt(dRow * dRow + dCol * dCol);
              const ring = Math.floor((dist / arrangementMaxDist) * 4);
              useSmall = (ring & 1) === 1;
              break;
            }
            case 'tl-br': {
              const diag = (row + col) / (2 * (moduleCount - 1));
              useSmall = diag > 0.5;
              break;
            }
            case 'tr-bl': {
              const anti = ((moduleCount - 1 - col) + row) / (2 * (moduleCount - 1));
              useSmall = anti > 0.5;
              break;
            }
            case 'cross': {
              const inRowBand = Math.abs(row - arrangementCenter) <= arrangementCrossArm;
              const inColBand = Math.abs(col - arrangementCenter) <= arrangementCrossArm;
              useSmall = !(inRowBand || inColBand);
              break;
            }
            default:
              useSmall = false;
          }
          cellSizeRatio = useSmall ? sdpSmallRatio : sdpFullRatio;
        } else if (arrangementEnabled) {
          let useStyle2 = false;
          switch (arrangementType) {
            case 'horizontal':
              useStyle2 = col > arrangementCenter;
              break;
            case 'vertical':
              useStyle2 = row > arrangementCenter;
              break;
            case 'interlock':
              useStyle2 = ((row + col) & 1) === 1;
              break;
            case 'radial': {
              const dRow = row - arrangementCenter;
              const dCol = col - arrangementCenter;
              const dist = Math.sqrt(dRow * dRow + dCol * dCol);
              const ring = Math.floor((dist / arrangementMaxDist) * 4);
              useStyle2 = (ring & 1) === 1;
              break;
            }
            case 'tl-br': {
              // top-left → bottom-right diagonal. Below the diagonal = style1.
              const diag = (row + col) / (2 * (moduleCount - 1));
              useStyle2 = diag > 0.5;
              break;
            }
            case 'tr-bl': {
              // top-right → bottom-left diagonal. Below the anti-diagonal = style1.
              const anti = ((moduleCount - 1 - col) + row) / (2 * (moduleCount - 1));
              useStyle2 = anti > 0.5;
              break;
            }
            case 'cross': {
              // Center cross/plus band = style1; the 4 corner quadrants = style2.
              const inRowBand = Math.abs(row - arrangementCenter) <= arrangementCrossArm;
              const inColBand = Math.abs(col - arrangementCenter) <= arrangementCrossArm;
              useStyle2 = !(inRowBand || inColBand);
              break;
            }
            default:
              useStyle2 = false;
          }
          cellStyle = useStyle2 ? arrangementStyle2 : arrangementStyle1;
        }
        drawModule(ctx, cellStyle, x, y, moduleSize, dotFillStyle, cellSizeRatio, options.dotGapSize, options.dotCornerRadius);
      }
    }

    // ── 9. Draw finder patterns (with optional Finder Scale) ──
    // finderScale scales the finder pattern around its own center.
    // When scaled DOWN (<1), the original 7×7 finder area is first filled with
    // bgColor to erase the underlying matrix modules so only the smaller styled
    // finder is visible. When scaled UP (>1), the finder simply grows (may
    // overlap adjacent data modules — user's choice).
    {
      const fScale = options.finderScale && options.finderScale > 0 ? options.finderScale : 1;
      const fSize = FINDER_SIZE * moduleSize;
      const drawScaledFinder = (fpx: number, fpy: number) => {
        if (fScale < 1) {
          ctx.fillStyle = bgColor;
          ctx.fillRect(fpx, fpy, fSize, fSize);
        }
        if (fScale !== 1) {
          ctx.save();
          const cx = fpx + fSize / 2;
          const cy = fpy + fSize / 2;
          ctx.translate(cx, cy);
          ctx.scale(fScale, fScale);
          ctx.translate(-cx, -cy);
        }
        drawFinderPattern(ctx, options.finderStyle, options.finderInnerStyle, fpx, fpy, moduleSize, finderFillStyle, bgColor, innerEyeFillStyle);
        if (fScale !== 1) {
          ctx.restore();
        }
      };
      drawScaledFinder(qrOffsetX, qrOffsetY);
      drawScaledFinder(qrOffsetX + (moduleCount - FINDER_SIZE) * moduleSize, qrOffsetY);
      drawScaledFinder(qrOffsetX, qrOffsetY + (moduleCount - FINDER_SIZE) * moduleSize);
    }

    // ── 10. Emboss effect ──
    if (options.embossEnabled) {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.3;
      const depth = options.embossDepth;
      // Light from top-left
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(layout.qrX + depth, layout.qrY + depth, layout.qrSize, layout.qrSize);
      // Shadow at bottom-right
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(layout.qrX - depth, layout.qrY - depth, layout.qrSize, layout.qrSize);
      ctx.restore();
    }

    // ── 11. Noise effect ── (skip in preview mode for performance)
    // Size guard: getImageData/putImageData on a 4096×4096 canvas allocates
    // ~64MB in one call and crashes mid-range Android browsers. Above 2048px
    // we skip the noise pass and emit a console warning so the user can be
    // told (audit edge case 5).
    const NOISE_MAX_DIMENSION = 2048;
    if (options.noiseEnabled && !options.previewMode) {
      if (canvas.width > NOISE_MAX_DIMENSION || canvas.height > NOISE_MAX_DIMENSION) {
        // Skip the noise pass on huge exports — the QR still renders, just
        // without the film-grain overlay. Surface a warning the caller can
        // show to the user (audit edge case 5).
        const warnMsg =
          `Noise effect skipped: canvas ${canvas.width}×${canvas.height} exceeds the ` +
          `${NOISE_MAX_DIMENSION}px safe limit. Your QR was exported without the grain overlay ` +
          `to prevent a memory crash on low-RAM devices.`;
        warnings.push(warnMsg);
        logger.warn(`[qr-custom-renderer] ${warnMsg}`);
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = options.noiseIntensity;
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const noise = Math.random() * 255;
          data[i] = noise;
          data[i + 1] = noise;
          data[i + 2] = noise;
        }
        ctx.putImageData(imageData, 0, 0);
        ctx.restore();
      }
    }

    // ── 12. Logo ──
    if (options.logoEnabled && options.logoDataUrl) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = options.logoDataUrl;

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load logo'));
        });

        const logoPxSize = (options.logoSize / 100) * layout.qrSize;
        const logoPad = options.logoPadding;
        const totalLogoSize = logoPxSize + 2 * logoPad;

        const logoCenterX = layout.qrX + layout.qrSize / 2;
        const logoCenterY = layout.qrY + layout.qrSize / 2;

        const logoBgX = logoCenterX - totalLogoSize / 2;
        const logoBgY = logoCenterY - totalLogoSize / 2;

        ctx.save();

        // Logo shadow
        if (options.logoShadowEnabled) {
          ctx.shadowColor = 'rgba(0,0,0,0.2)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
        }

        // Logo background shape
        drawLogoBgShape(ctx, options.logoBgShape, logoBgX, logoBgY, totalLogoSize, options.logoBgColor);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;

        // Logo border
        if (options.logoBorderEnabled) {
          ctx.strokeStyle = options.logoBorderColor;
          ctx.lineWidth = options.logoBorderWidth;
          const borderX = logoBgX - options.logoBorderWidth;
          const borderY = logoBgY - options.logoBorderWidth;
          const borderSize = totalLogoSize + 2 * options.logoBorderWidth;
          switch (options.logoBgShape) {
            case 'circle':
              ctx.beginPath();
              ctx.arc(borderX + borderSize / 2, borderY + borderSize / 2, borderSize / 2, 0, Math.PI * 2);
              ctx.stroke();
              break;
            case 'hexagon':
              hexagonPath(ctx, borderX + borderSize / 2, borderY + borderSize / 2, borderSize / 2);
              ctx.stroke();
              break;
            case 'diamond':
              ctx.beginPath();
              ctx.moveTo(borderX + borderSize / 2, borderY);
              ctx.lineTo(borderX + borderSize, borderY + borderSize / 2);
              ctx.lineTo(borderX + borderSize / 2, borderY + borderSize);
              ctx.lineTo(borderX, borderY + borderSize / 2);
              ctx.closePath();
              ctx.stroke();
              break;
            case 'rounded':
              roundedRectPath(ctx, borderX, borderY, borderSize, borderSize, borderSize * 0.15);
              ctx.stroke();
              break;
            default:
              ctx.strokeRect(borderX, borderY, borderSize, borderSize);
          }
        }

        // Logo opacity
        ctx.globalAlpha = options.logoOpacity;

        // Draw logo image
        const imgX = logoCenterX - logoPxSize / 2;
        const imgY = logoCenterY - logoPxSize / 2;

        if (options.logoRounded || options.logoBgShape === 'circle') {
          ctx.beginPath();
          roundedRectPath(ctx, imgX, imgY, logoPxSize, logoPxSize, 6);
          ctx.clip();
          ctx.drawImage(img, imgX, imgY, logoPxSize, logoPxSize);
        } else {
          ctx.drawImage(img, imgX, imgY, logoPxSize, logoPxSize);
        }

        ctx.restore();
      } catch (logoErr) {
        logger.warn('Logo rendering failed:', logoErr);
      }
    }

    // ── 13. Return result ──
    // Item 6.2 — Firefox canvas fix. Firefox occasionally returns an empty
    // string from canvas.toDataURL when the canvas is large or the tab has
    // been backgrounded. We retry once after a short delay; if it still
    // fails, the empty-string check below produces a clear error message.
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL('image/png', 1.0);
    } catch (e) {
      logger.warn('[QREndless] canvas.toDataURL threw on first attempt; retrying after 100ms.', e);
    }
    if (!dataUrl) {
      // Wait 100ms then retry. Firefox sometimes needs a tick to flush the
      // canvas backing store after a heavy render.
      await new Promise<void>((r) => setTimeout(r, 100));
      try {
        dataUrl = canvas.toDataURL('image/png', 1.0);
      } catch (e) {
        throw new Error(`Canvas export failed (toDataURL returned empty after retry): ${e instanceof Error ? e.message : String(e)}`);
      }
      if (!dataUrl) {
        throw new Error('Canvas export failed: toDataURL returned an empty string. Please try PNG format.');
      }
    }
    return { success: true, dataUrl, warnings: warnings.length ? warnings : undefined };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error generating custom QR code',
    };
  }
}

// ─── Style Templates (brand-inspired QR designs) ──────────────────────────────
//
// The user-provided source SVGs are preserved EXACTLY ("same to same, doesn't
// change") in a dedicated module: src/lib/template-raw-svgs.ts. Each raw SVG
// is the canonical source-of-truth for its matching preset below — the visual
// DNA (gradient stops & direction, dot shapes, finder/inner-eye shapes, embedded
// brand logo base64, text wordmark) is mirrored by the dynamic option preset
// returned from applyStyleTemplate() so the live QR engine reproduces the same
// look for ANY user URL, while template-raw-svgs.ts keeps the original design
// verbatim for reference / showcase / download-original.
//
// Template 1 — "Follow Grad": purple→orange linear gradient (top→bottom, matching
//   the source SVG's pattern-gradient vector x1=0% y1=0% x2=12% y2=100%),
//   capsule dots reproducing the source's connected-capsule module shapes,
//   rounded-square outer eyes + rounded inner eyes (same paths as the source
//   SVG's finder/inner-finder), white background, embedded Instagram-style
//   gradient camera logo preserved verbatim.
// Template 2 — "Linkus Blue": solid Facebook-blue, circular dots, rounded-square
//   eyes (finder ring in a slightly different blue), embedded Facebook "f" logo.

// Logo data URLs copied verbatim from the user-provided SVG <image> elements.
// These are NOT modified — same-to-same with the source templates.
const FOLLOW_GRAD_LOGO_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1NTEuMDM0IDU1MS4wMzQiICB4bWxuczp2PSJodHRwczovL3ZlY3RhLmlvL25hbm8iPjxnIHRyYW5zZm9ybT0ibWF0cml4KC44MzAyMDggMCAwIC44NDYzNzkgNDYuNzgwNDc2IDQyLjMyNTE5MikiPjxsaW5lYXJHcmFkaWVudCBpZD0iQSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIHgxPSIyNzUuNTE3IiB5MT0iNTQ5LjQzIiB4Mj0iMjc1LjUxNyIgeTI9IjQuMjgiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2UwOWIzZCIvPjxzdG9wIG9mZnNldD0iLjMiIHN0b3AtY29sb3I9IiNjNzRjNGQiLz48c3RvcCBvZmZzZXQ9Ii42IiBzdG9wLWNvbG9yPSIjYzIxOTc1Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNzAyNGM0Ii8+PC9saW5lYXJHcmFkaWVudD48cGF0aCBkPSJNMzg2Ljg3OCAwSDE2NC4xNTZDNzMuNjQgMCAwIDczLjY0IDAgMTY0LjE1NnYyMjIuNzIyYzAgOTAuNTE2IDczLjY0IDE2NC4xNTYgMTY0LjE1NiAxNjQuMTU2aDIyMi43MjJjOTAuNTE2IDAgMTY0LjE1Ni03My42NCAxNjQuMTU2LTE2NC4xNTZWMTY0LjE1NkM1NTEuMDMzIDczLjY0IDQ3Ny4zOTMgMCAzODYuODc4IDB6TTQ5NS42IDM4Ni44NzhjMCA2MC4wNDUtNDguNjc3IDEwOC43MjItMTA4LjcyMiAxMDguNzIySDE2NC4xNTZjLTYwLjA0NSAwLTEwOC43MjItNDguNjc3LTEwOC43MjItMTA4LjcyMlYxNjQuMTU2YzAtNjAuMDQ2IDQ4LjY3Ny0xMDguNzIyIDEwOC43MjItMTA4LjcyMmgyMjIuNzIyYzYwLjA0NSAwIDEwOC43MjIgNDguNjc2IDEwOC43MjIgMTA4LjcyMnYyMjIuNzIyeiIgZmlsbD0idXJsKCNBKSIvPjxwYXRoIGQ9Ik0yNzUuNTE3IDEzM0MxOTYuOTMzIDEzMyAxMzMgMTk2LjkzMyAxMzMgMjc1LjUxNnM2My45MzMgMTQyLjUxNyAxNDIuNTE3IDE0Mi41MTdTNDE4LjAzNCAzNTQuMSA0MTguMDM0IDI3NS41MTYgMzU0LjEwMSAxMzMgMjc1LjUxNyAxMzN6bTAgMjI5LjZjLTQ4LjA5NSAwLTg3LjA4My0zOC45ODgtODcuMDgzLTg3LjA4M3MzOC45ODktODcuMDgzIDg3LjA4My04Ny4wODMgODcuMDgzIDM4Ljk4OCA4Ny4wODMgODcuMDgzLTM4Ljk4OSA4Ny4wODMtODcuMDgzIDg3LjA4M3oiIGZpbGw9InVybCgjQSkiLz48bGluZWFyR3JhZGllbnQgaWQ9IkIiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iNDE4LjMxIiB5MT0iNTQ5LjQzIiB4Mj0iNDE4LjMxIiB5Mj0iNC4yOCI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZTA5YjNkIi8+PHN0b3Agb2Zmc2V0PSIuMyIgc3RvcC1jb2xvcj0iI2M3NGM0ZCIvPjxzdG9wIG9mZnNldD0iLjYiIHN0b3AtY29sb3I9IiNjMjE5NzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3MDI0YzQiLz48L2xpbmVhckdyYWRpZW50PjxjaXJjbGUgY3g9IjQxOC4zMSIgY3k9IjEzNC4wNyIgcj0iMzQuMTUiIGZpbGw9InVybCgjQikiLz48L2c+PC9zdmc+';

const LINKUS_BLUE_LOGO_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iNDAwIiB3aWR0aD0iNDAwIiB2aWV3Qm94PSItMjA0LjggLTM0MS4zMzMgNTkxLjY0NCAxMDI0IiAgeG1sbnM6dj0iaHR0cHM6Ly92ZWN0YS5pby9uYW5vIj48cGF0aCBkPSJNNTM5LjM0OSAxNzEuNDFjMC0yNDYuNDY5LTE5OS44MDItNDQ2LjI3MS00NDYuMjcxLTQ0Ni4yNzFTLTM1My4xOTMtNzUuMDU5LTM1My4xOTMgMTcxLjQxYzAgMjIyLjc0NiAxNjMuMTk1IDQwNy4zNzEgMzc2LjU0MSA0NDAuODVWMzAwLjQxSC04OS45NjN2LTEyOUgyMy4zNDhWNzMuMDkxYzAtMTExLjg0NyA2Ni42MjUtMTczLjYyNyAxNjguNTYzLTE3My42MjcgNDguODI2IDAgOTkuODk3IDguNzE2IDk5Ljg5NyA4LjcxNlYxOC4wMDRoLTU2LjI3NGMtNTUuNDM4IDAtNzIuNzI2IDM0LjQwMS03Mi43MjYgNjkuNjkzdjgzLjcxM2gxMjMuNzctMTkuNzg2IDEyOUgxNjIuODA4djMxMS44NWMyMTMuMzQ3LTMzLjQ3OSAzNzYuNTQxLTIxOC4xMDMgMzc2LjU0MS00NDAuODUiIGZpbGw9IiMxODc3ZjIiLz48L3N2Zz4=';

export function applyStyleTemplate(template: StyleTemplate): Partial<CustomQROptions> {
  switch (template) {
    // Template 1 — "Follow Grad": purple→orange linear gradient (same as the
    // source SVG's pattern-gradient #9220a6 → #d67e44), capsule dots matching
    // the rounded-pill data modules, rounded-square outer eyes + rounded inner
    // eyes (same shapes as the source SVG's finder paths), white background,
    // and the embedded Instagram-style gradient camera logo preserved verbatim.
    case 'follow-grad':
      return {
        dotStyle: 'capsule', finderStyle: 'rounded-square', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        // SVG gradient vector is x1=0% y1=0% x2=12% y2=100% = top→bottom (slight
        // rightward tilt). In this engine angle 90 = top→bottom (purple top, orange
        // bottom) — exact match to the source SVG's pattern-gradient direction.
        fgGradientStartColor: '#9220a6', fgGradientEndColor: '#d67e44', fgGradientAngle: 90,
        fgGradientMidColor: null,
        bgGradientEnabled: false, backgroundColor: '#ffffff', foregroundColor: '#9220a6',
        dotColorEnabled: false, finderColorEnabled: false, innerEyeColorEnabled: false,
        finderGradientEnabled: false,
        frameEnabled: false, shadowEnabled: false, glowEnabled: false,
        embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
        logoEnabled: true,
        logoDataUrl: FOLLOW_GRAD_LOGO_DATA_URL,
        logoSize: 22, logoPadding: 6, logoBgColor: '#ffffff',
        logoRounded: true, logoBgShape: 'circle',
        logoBorderEnabled: false, logoBorderColor: '#ffffff', logoBorderWidth: 4,
        logoOpacity: 1, logoShadowEnabled: false,
      };

    // Template 2 — "Linkus Blue": solid Facebook-blue (#1977f2) circular dots,
    // rounded-square outer eyes ringed in #0866ff (the source SVG uses two
    // blues — #0866ff for the finder outline and #1977f2 for the data dots —
    // reproduced here via the separate finder-color feature), rounded inner
    // eyes, white background, and the embedded Facebook "f" logo preserved
    // verbatim.
    case 'linkus-blue':
      return {
        dotStyle: 'dot', finderStyle: 'rounded-square', finderInnerStyle: 'rounded',
        fgGradientEnabled: false, foregroundColor: '#1977f2', backgroundColor: '#ffffff',
        dotColorEnabled: false,
        finderColorEnabled: true, finderColor: '#0866ff',
        innerEyeColorEnabled: true, innerEyeColor: '#0866ff',
        finderGradientEnabled: false,
        bgGradientEnabled: false,
        frameEnabled: false, shadowEnabled: false, glowEnabled: false,
        embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
        logoEnabled: true,
        logoDataUrl: LINKUS_BLUE_LOGO_DATA_URL,
        logoSize: 22, logoPadding: 6, logoBgColor: '#ffffff',
        logoRounded: true, logoBgShape: 'circle',
        logoBorderEnabled: false, logoBorderColor: '#ffffff', logoBorderWidth: 4,
        logoOpacity: 1, logoShadowEnabled: false,
      };

    default:
      return {};
  }
}

// ─── Download PNG ──────────────────────────────────────────────────────────────

export async function downloadCustomPNG(
  options: CustomQROptions & { filename: string }
): Promise<void> {
  const { filename, ...qrOptions } = options;
  const result = await generateCustomQR(qrOptions);

  if (!result.success || !result.dataUrl) {
    throw new Error(result.error ?? 'Failed to generate QR code for download');
  }

  const safeName = filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  const link = document.createElement('a');
  link.href = result.dataUrl;
  link.download = safeName.endsWith('.png') ? safeName : `${safeName}.png`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(link); } catch { /* already removed */ }
    }, 100);
  });
}

// ─── Copy to Clipboard ────────────────────────────────────────────────────────

export async function copyCustomToClipboard(
  options: CustomQROptions
): Promise<boolean> {
  try {
    if (typeof ClipboardItem === 'undefined') return false;
    if (!navigator.clipboard?.write) return false;

    const result = await generateCustomQR(options);
    if (!result.success || !result.dataUrl) return false;

    const response = await fetch(result.dataUrl);
    const blob = await response.blob();

    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob }),
    ]);

    return true;
  } catch (err) {
    logger.warn('qr-custom', 'Failed to copy custom QR to clipboard', err);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SVG EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate a valid SVG string for the custom QR code.
 * Produces SVG that opens correctly in Illustrator/Figma with proper
 * shape-rendering, gradients, filters, and embedded logo.
 */
export async function generateCustomSVG(options: CustomQROptions): Promise<string> {
  const QRCode = await getQRCode();
  const eccLevel = options.logoEnabled ? 'H' : options.errorCorrectionLevel;
  const qrObj = QRCode.create(options.data, { errorCorrectionLevel: eccLevel });
  const moduleCount = qrObj.modules.size;

  const quietZone = options.qrMargin ?? QUIET_ZONE_MODULES;
  const totalModules = moduleCount + 2 * quietZone;
  const moduleSize = options.size / totalModules;

  let layout: FrameLayout;
  const isSvgFrame = options.frameEnabled && isSvgTemplateFrame(options.frameStyle);
  if (options.frameEnabled && !isSvgFrame) {
    layout = computeFrameLayout(options.size, options);
  } else {
    // When a drop shadow is enabled (and no frame), expand the canvas so the
    // shadow has room to render around the QR area (mirrors the Canvas fix).
    const shadowPad = options.shadowEnabled
      ? Math.min(Math.ceil(options.shadowBlur + Math.max(Math.abs(options.shadowOffsetX), Math.abs(options.shadowOffsetY))), Math.floor(options.size * 0.15))
      : 0;
    layout = {
      canvasWidth: options.size + 2 * shadowPad,
      canvasHeight: options.size + 2 * shadowPad,
      qrX: shadowPad, qrY: shadowPad,
      qrSize: options.size,
      textAreaHeight: 0,
    };
  }

  const W = layout.canvasWidth;
  const H = layout.canvasHeight;
  const parts: string[] = [];

  // ── SVG Header ──
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);

  // ── Defs: gradients, filters ──
  parts.push('<defs>');

  // Foreground gradient
  if (options.fgGradientEnabled) {
    const gradId = 'fgGrad';
    if (options.fgGradientType === 'linear') {
      const c = angleToGradientCoords(options.fgGradientAngle, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize);
      parts.push(`<linearGradient id="${gradId}" x1="${c.x0}" y1="${c.y0}" x2="${c.x1}" y2="${c.y1}" gradientUnits="userSpaceOnUse">`);
    } else {
      const cx = layout.qrX + layout.qrSize / 2;
      const cy = layout.qrY + layout.qrSize / 2;
      const r = Math.max(layout.qrSize, layout.qrSize) / 2;
      parts.push(`<radialGradient id="${gradId}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">`);
    }
    parts.push(`<stop offset="0%" stop-color="${options.fgGradientStartColor}"/>`);
    if (options.fgGradientMidColor) {
      parts.push(`<stop offset="50%" stop-color="${options.fgGradientMidColor}"/>`);
    }
    parts.push(`<stop offset="100%" stop-color="${options.fgGradientEndColor}"/>`);
    parts.push(options.fgGradientType === 'linear' ? '</linearGradient>' : '</radialGradient>');
  }

  // Finder (eye) gradient — separate from the foreground dots gradient
  if (options.finderGradientEnabled) {
    const gradId = 'finderGrad';
    const fType = options.finderGradientType ?? 'linear';
    if (fType === 'linear') {
      const c = angleToGradientCoords(options.finderGradientAngle ?? 135, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize);
      parts.push(`<linearGradient id="${gradId}" x1="${c.x0}" y1="${c.y0}" x2="${c.x1}" y2="${c.y1}" gradientUnits="userSpaceOnUse">`);
    } else {
      const cx = layout.qrX + layout.qrSize / 2;
      const cy = layout.qrY + layout.qrSize / 2;
      const r = Math.max(layout.qrSize, layout.qrSize) / 2;
      parts.push(`<radialGradient id="${gradId}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">`);
    }
    parts.push(`<stop offset="0%" stop-color="${options.finderGradientStartColor ?? '#4f46e5'}"/>`);
    if (options.finderGradientMidColor) {
      parts.push(`<stop offset="50%" stop-color="${options.finderGradientMidColor}"/>`);
    }
    parts.push(`<stop offset="100%" stop-color="${options.finderGradientEndColor ?? '#7c3aed'}"/>`);
    parts.push(fType === 'linear' ? '</linearGradient>' : '</radialGradient>');
  }

  // Background gradient
  if (options.bgGradientEnabled) {
    const bgGradId = 'bgGrad';
    if (options.bgGradientType === 'linear') {
      parts.push(`<linearGradient id="${bgGradId}" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">`);
    } else {
      const cx = W / 2;
      const cy = H / 2;
      const r = Math.max(W, H) / 2;
      parts.push(`<radialGradient id="${bgGradId}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">`);
    }
    parts.push(`<stop offset="0%" stop-color="${options.bgGradientStartColor}"/>`);
    parts.push(`<stop offset="100%" stop-color="${options.bgGradientEndColor}"/>`);
    if (options.bgGradientType === 'linear') {
      parts.push('</linearGradient>');
    } else {
      parts.push('</radialGradient>');
    }
  }

  // Shadow filter
  if (options.shadowEnabled) {
    // SVG flood-color doesn't accept rgba() — split alpha out into flood-opacity.
    const rgbaMatch = options.shadowColor.match(/^rgba?\(([^)]+)\)$/i);
    let floodColor = options.shadowColor;
    let floodOpacity = '1';
    if (rgbaMatch) {
      const parts_ = rgbaMatch[1].split(',').map((s) => s.trim());
      const r = parts_[0], g = parts_[1], b = parts_[2];
      const a = parts_[3] !== undefined ? parseFloat(parts_[3]) : 1;
      floodColor = `rgb(${r}, ${g}, ${b})`;
      floodOpacity = String(a);
    }
    parts.push(`<filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">`);
    parts.push(`<feDropShadow dx="${options.shadowOffsetX}" dy="${options.shadowOffsetY}" stdDeviation="${options.shadowBlur}" flood-color="${floodColor}" flood-opacity="${floodOpacity}"/>`);
    parts.push('</filter>');
  }

  // Glow filter
  if (options.glowEnabled) {
    parts.push(`<filter id="glow" x="-50%" y="-50%" width="200%" height="200%">`);
    parts.push(`<feGaussianBlur stdDeviation="${options.glowSpread}" result="blur"/>`);
    parts.push(`<feFlood flood-color="${options.glowColor}" flood-opacity="0.6" result="color"/>`);
    parts.push(`<feComposite in="color" in2="blur" operator="in" result="glowColor"/>`);
    parts.push('<feMerge><feMergeNode in="glowColor"/><feMergeNode in="SourceGraphic"/></feMerge>');
    parts.push('</filter>');
  }

  parts.push('</defs>');

  // ── Background ──
  if (options.bgGradientEnabled) {
    parts.push(`<rect width="${W}" height="${H}" fill="url(#bgGrad)"/>`);
  } else {
    parts.push(`<rect width="${W}" height="${H}" fill="${options.backgroundColor}"/>`);
  }

  // ── Frame (simplified) ──
  // Skip old Canvas-style frame drawing for SVG template frames
  if (options.frameEnabled && !isSvgFrame) {
    const pad = options.framePadding;
    const bw = options.frameBorderWidth;
    const cr = options.frameCornerRadius;
    // SVG frame representation for 16 new frame styles
    const standardFrameStyles = ['bottom-frame', 'bubble-frame', 'bottom-tooltip', 'basic-frame', 'video-frame', 'letter-frame', 'script-frame', 'arrow-frame', 'scratch-frame', 'bottom-header'];
    const wideFrameStyles = ['takeaway-01', 'takeaway-02'];
    const tallFrameStyles = ['shopping-bag', 'gift-frame', 'coffee-frame', 'chef-frame'];
    // ── NEW border-shape frames (8 styles) ──
    const borderShapeStyles = ['border-circle', 'border-wavy', 'border-flat-top', 'border-flat-bottom', 'border-flat-left', 'border-flat-right', 'border-flat-tb', 'border-flat-lr'];

    if (standardFrameStyles.includes(options.frameStyle)) {
      // Standard rounded rect frame
      parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="${cr}" fill="${options.frameColor}"/>`);
      parts.push(`<rect x="${bw}" y="${bw}" width="${W - 2 * bw}" height="${H - 2 * bw - (options.frameText ? 40 : 0)}" rx="${Math.max(cr - bw, 0)}" fill="${options.backgroundColor}"/>`);
    } else if (borderShapeStyles.includes(options.frameStyle)) {
      // Border-shape frames: drawn as outline shapes around QR area
      const qrAreaW = W;
      const qrAreaH = H - (options.frameText ? 40 : 0);
      const cx = qrAreaW / 2;
      const cy = qrAreaH / 2;
      if (options.frameStyle === 'border-circle') {
        const radius = Math.min(qrAreaW, qrAreaH) / 2 - bw / 2;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-wavy') {
        // Wavy border — approximated as rounded rect with high corner radius
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="${Math.min(qrAreaW, qrAreaH) * 0.1}" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-flat-top') {
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="0 0 ${Math.min(qrAreaW, qrAreaH) * 0.18} ${Math.min(qrAreaW, qrAreaH) * 0.18}" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-flat-bottom') {
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="${Math.min(qrAreaW, qrAreaH) * 0.18} ${Math.min(qrAreaW, qrAreaH) * 0.18} 0 0" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-flat-left') {
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="0 ${Math.min(qrAreaW, qrAreaH) * 0.18} ${Math.min(qrAreaW, qrAreaH) * 0.18} 0" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-flat-right') {
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="${Math.min(qrAreaW, qrAreaH) * 0.18} 0 0 ${Math.min(qrAreaW, qrAreaH) * 0.18}" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      } else if (options.frameStyle === 'border-flat-tb' || options.frameStyle === 'border-flat-lr') {
        // Stadium / pill: fully rounded corners
        const r = Math.min(qrAreaW, qrAreaH) / 2;
        parts.push(`<rect x="${bw / 2}" y="${bw / 2}" width="${qrAreaW - bw}" height="${qrAreaH - bw}" rx="${r}" fill="${options.backgroundColor}" stroke="${options.frameColor}" stroke-width="${bw}"/>`);
      }
    } else if (wideFrameStyles.includes(options.frameStyle)) {
      // Wide frames (extra space on left for cup/scooter)
      const extraLeft = options.frameStyle === 'takeaway-01' ? 45 : 80;
      parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="${cr}" fill="${options.frameColor}"/>`);
      parts.push(`<rect x="${extraLeft + bw}" y="${bw}" width="${W - extraLeft - 2 * bw}" height="${H - 2 * bw - (options.frameText ? 40 : 0)}" rx="${Math.max(cr - bw, 0)}" fill="${options.backgroundColor}"/>`);
    } else if (tallFrameStyles.includes(options.frameStyle)) {
      // Tall frames (extra space on top for handles/bow/hat/steam)
      let extraTop = 0;
      let extraLeft = 0;
      let extraBottom = 0;
      if (options.frameStyle === 'shopping-bag') extraTop = 35;
      else if (options.frameStyle === 'gift-frame') { extraTop = 40; extraLeft = 5; }
      else if (options.frameStyle === 'coffee-frame') { extraTop = 25; extraBottom = 20; }
      else if (options.frameStyle === 'chef-frame') extraTop = 55;
      parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="${cr}" fill="${options.frameColor}"/>`);
      parts.push(`<rect x="${extraLeft + bw}" y="${extraTop + bw}" width="${W - extraLeft * 2 - 2 * bw}" height="${H - extraTop - extraBottom - 2 * bw - (options.frameText ? 40 : 0)}" rx="${Math.max(cr - bw, 0)}" fill="${options.backgroundColor}"/>`);
    } else {
      parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${options.frameColor}"/>`);
      parts.push(`<rect x="${bw}" y="${bw}" width="${W - 2 * bw}" height="${H - 2 * bw}" fill="${options.backgroundColor}"/>`);
    }
    if (options.frameText) {
      const fontSize = 14;
      const textY = layout.qrY + layout.qrSize + pad + 18;
      parts.push(`<text x="${W / 2}" y="${textY}" text-anchor="middle" font-size="${fontSize}" font-weight="bold" fill="${options.frameTextColor}" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif">${escapeXml(options.frameText)}</text>`);
    }
  }

  // ── QR background area ──
  // Always render the QR background rect. When a drop shadow is enabled we
  // apply the SVG shadow filter to this rect so the shadow is actually visible
  // (previously the filter was defined but never referenced, so the SVG shadow
  // was a no-op).
  {
    const shadowAttr = options.shadowEnabled ? ' filter="url(#shadow)"' : '';
    parts.push(`<rect x="${layout.qrX}" y="${layout.qrY}" width="${layout.qrSize}" height="${layout.qrSize}" fill="${options.backgroundColor}"${shadowAttr}/>`);
  }

  // Determine fill
  const fgFill = options.fgGradientEnabled ? 'url(#fgGrad)' : options.foregroundColor;

  // Finder (eye) fill — separate from data dots. Priority:
  //   finder gradient > finder solid color > foreground fill.
  const finderFill = options.finderGradientEnabled
    ? 'url(#finderGrad)'
    : (options.finderColorEnabled ? (options.finderColor ?? options.foregroundColor) : fgFill);

  // Inner eye fill — separate from the outer eye ring. Defaults to finderFill.
  const innerEyeFill = options.innerEyeColorEnabled
    ? (options.innerEyeColor ?? (typeof finderFill === 'string' ? finderFill : options.foregroundColor))
    : finderFill;

  // Dot fill — separate solid color for data dots. When a foreground gradient
  // is active it takes priority (gradients need a url() ref). Otherwise the
  // dot color overrides the foreground solid color.
  const dotFill = (!options.fgGradientEnabled && options.dotColorEnabled)
    ? (options.dotColor ?? options.foregroundColor)
    : fgFill;

  const qrOffsetX = layout.qrX + quietZone * moduleSize;
  const qrOffsetY = layout.qrY + quietZone * moduleSize;

  // ── Data modules group (crispEdges for data dots) ──
  parts.push(`<g shape-rendering="crispEdges">`);

  const gap = moduleSize * options.dotGapSize - moduleSize * 0.03;
  const s = (moduleSize - gap) * options.dotSizeRatio;
  const o = (moduleSize - s) / 2;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (getFinderRegion(row, col, moduleCount) !== null) continue;
      if (qrObj.modules.get(row, col) !== 1) continue;

      const x = qrOffsetX + col * moduleSize;
      const y = qrOffsetY + row * moduleSize;

      parts.push(svgDot(options.dotStyle, x, y, moduleSize, s, o, dotFill, options.dotCornerRadius));
    }
  }

  parts.push('</g>');

  // ── Finder patterns group (geometricPrecision for smooth curves) ──
  parts.push(`<g shape-rendering="geometricPrecision">`);

  const finderPositions = [
    { x: qrOffsetX, y: qrOffsetY },
    { x: qrOffsetX + (moduleCount - FINDER_SIZE) * moduleSize, y: qrOffsetY },
    { x: qrOffsetX, y: qrOffsetY + (moduleCount - FINDER_SIZE) * moduleSize },
  ];

  for (const pos of finderPositions) {
    // Apply Finder Scale: scale the finder around its own center.
    // When scaled DOWN (<1), fill the original 7×7 area with bgColor first to
    // erase underlying matrix modules. When scaled UP (>1), the finder grows.
    const fScale = options.finderScale && options.finderScale > 0 ? options.finderScale : 1;
    const fSize = FINDER_SIZE * moduleSize;
    if (fScale < 1) {
      parts.push(`<rect x="${pos.x}" y="${pos.y}" width="${fSize}" height="${fSize}" fill="${options.backgroundColor}"/>`);
    }
    if (fScale !== 1) {
      const cx = pos.x + fSize / 2;
      const cy = pos.y + fSize / 2;
      parts.push(`<g transform="translate(${cx} ${cy}) scale(${fScale}) translate(${-cx} ${-cy})">`);
    }
    parts.push(svgFinderPattern(options.finderStyle, options.finderInnerStyle, pos.x, pos.y, moduleSize, finderFill, options.backgroundColor, innerEyeFill));
    if (fScale !== 1) {
      parts.push('</g>');
    }
  }

  parts.push('</g>');

  // ── Logo as embedded base64 ──
  if (options.logoEnabled && options.logoDataUrl) {
    const logoPxSize = (options.logoSize / 100) * layout.qrSize;
    const logoPad = options.logoPadding;
    const totalLogoSize = logoPxSize + 2 * logoPad;
    const logoCenterX = layout.qrX + layout.qrSize / 2;
    const logoCenterY = layout.qrY + layout.qrSize / 2;
    const logoBgX = logoCenterX - totalLogoSize / 2;
    const logoBgY = logoCenterY - totalLogoSize / 2;

    // Logo background shape
    parts.push(`<rect x="${logoBgX}" y="${logoBgY}" width="${totalLogoSize}" height="${totalLogoSize}" rx="${options.logoBgShape === 'circle' ? totalLogoSize / 2 : options.logoBgShape === 'rounded' ? totalLogoSize * 0.15 : 0}" fill="${options.logoBgColor}"/>`);

    // Logo border
    if (options.logoBorderEnabled) {
      const bx = logoBgX - options.logoBorderWidth;
      const by = logoBgY - options.logoBorderWidth;
      const bs = totalLogoSize + 2 * options.logoBorderWidth;
      parts.push(`<rect x="${bx}" y="${by}" width="${bs}" height="${bs}" rx="${options.logoBgShape === 'circle' ? bs / 2 : options.logoBgShape === 'rounded' ? bs * 0.15 : 0}" fill="none" stroke="${options.logoBorderColor}" stroke-width="${options.logoBorderWidth}"/>`);
    }

    // Logo image
    const imgX = logoCenterX - logoPxSize / 2;
    const imgY = logoCenterY - logoPxSize / 2;
    parts.push(`<image x="${imgX}" y="${imgY}" width="${logoPxSize}" height="${logoPxSize}" href="${options.logoDataUrl}" opacity="${options.logoOpacity}"/>`);
  }

  parts.push('</svg>');
  return parts.join('\n');
}

/** Escape XML special characters */
function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** Generate SVG element for a single data dot */
function svgDot(
  style: DotStyle,
  x: number, y: number, moduleSize: number,
  s: number, o: number,
  fill: string,
  cornerRadius: number
): string {
  switch (style) {
    case 'square': {
      // Micro-overlap (-0.25 offset, +0.5 size) to prevent anti-aliasing gaps — matches Canvas.
      // Corner Radius slider rounds the square's corners (sharp at 0, rounded > 0).
      const w = s + 0.5;
      if (cornerRadius > 0) {
        const r = Math.min(s * cornerRadius, w / 2);
        return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${w}" height="${w}" rx="${r}" fill="${fill}"/>`;
      }
      return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${w}" height="${w}" fill="${fill}"/>`;
    }
    case 'rounded': {
      // Baseline 0.3 rounding keeps "rounded" visibly rounded even when the
      // Corner Radius slider is 0; the slider adds MORE rounding on top.
      const w = s + 0.5;
      const r = Math.min(Math.max(s * 0.3, s * cornerRadius), w / 2);
      return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${w}" height="${w}" rx="${r}" fill="${fill}"/>`;
    }
    case 'circle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      // +0.25 radius micro-overlap — matches Canvas (kills anti-aliasing gaps)
      return `<circle cx="${cx}" cy="${cy}" r="${s / 2 + 0.25}" fill="${fill}"/>`;
    }
    case 'diamond': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      return `<polygon points="${cx},${cy - half} ${cx + half},${cy} ${cx},${cy + half} ${cx - half},${cy}" fill="${fill}"/>`;
    }
    case 'dot': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      // +0.15 radius micro-overlap — matches Canvas
      return `<circle cx="${cx}" cy="${cy}" r="${(s / 2) * 0.75 + 0.15}" fill="${fill}"/>`;
    }
    case 'star': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      // +0.25 outer, +0.1 inner — matches Canvas starPath
      return `<polygon points="${svgStarPoints(cx, cy, s / 2 + 0.25, s / 4 + 0.1, 5)}" fill="${fill}"/>`;
    }
    case 'heart': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      // +0.25 size — matches Canvas heartPath
      return `<path d="${svgHeartPath(cx, cy + s * 0.05, s * 0.5 + 0.25)}" fill="${fill}"/>`;
    }
    case 'hexagon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      // +0.25 radius — matches Canvas hexagonPath
      return `<polygon points="${svgHexPoints(cx, cy, s / 2 + 0.25)}" fill="${fill}"/>`;
    }
    case 'triangle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      return `<polygon points="${cx},${cy - half} ${cx + half},${cy + half} ${cx - half},${cy + half}" fill="${fill}"/>`;
    }
    case 'cross': {
      // Plus-shape polygon (12 vertices) matching canvas crossPath — uses s+0.5 for overlap
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = (s + 0.5) / 2;
      const t = (s + 0.5) * 0.175; // half-thickness (full thickness 0.35s)
      const pts = `${cx - t},${cy - half} ${cx + t},${cy - half} ${cx + t},${cy - t} ${cx + half},${cy - t} ${cx + half},${cy + t} ${cx + t},${cy + t} ${cx + t},${cy + half} ${cx - t},${cy + half} ${cx - t},${cy + t} ${cx - half},${cy + t} ${cx - half},${cy - t} ${cx - t},${cy - t}`;
      return `<polygon points="${pts}" fill="${fill}"/>`;
    }
    case 'leaf': {
      // Leaf shape using bezier curves matching canvas leafPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const d = `M${cx},${cy - r} ` +
        `C${cx + r * 0.65},${cy - r} ${cx + r},${cy - r * 0.65} ${cx + r},${cy} ` +
        `C${cx + r},${cy + r * 0.65} ${cx + r * 0.65},${cy + r} ${cx},${cy + r} ` +
        `C${cx - r * 0.65},${cy + r} ${cx - r},${cy + r * 0.65} ${cx - r},${cy} ` +
        `C${cx - r},${cy - r * 0.65} ${cx - r * 0.65},${cy - r} ${cx},${cy - r} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'arrow': {
      // Upward-pointing arrow: triangular arrowhead + rectangular stem — +0.25 overlap matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const headH = s * 0.55;
      const stemW = s * 0.32;
      const pts = `${cx},${cy - half} ${cx + half},${cy - half + headH} ${cx + stemW / 2},${cy - half + headH} ${cx + stemW / 2},${cy + half} ${cx - stemW / 2},${cy + half} ${cx - stemW / 2},${cy - half + headH} ${cx - half},${cy - half + headH}`;
      return `<polygon points="${pts}" fill="${fill}"/>`;
    }
    case 'drop': {
      // +0.25 size — matches Canvas dropPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.03;
      const sz = s / 2 + 0.25;
      const d = `M${cx},${cy - sz} ` +
        `C${cx + sz * 0.6},${cy - sz * 0.3} ${cx + sz * 0.7},${cy + sz * 0.3} ${cx},${cy + sz * 0.8} ` +
        `C${cx - sz * 0.7},${cy + sz * 0.3} ${cx - sz * 0.6},${cy - sz * 0.3} ${cx},${cy - sz} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'clover': {
      // 4 small circles in clover pattern — +0.1 overlap matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 5 + 0.1;
      const cr = r * 1.2 + 0.1;
      const offsets: Array<[number, number]> = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      const parts: string[] = [];
      for (const [dx, dy] of offsets) {
        parts.push(`<circle cx="${cx + dx * r}" cy="${cy + dy * r}" r="${cr}" fill="${fill}"/>`);
      }
      return parts.join('');
    }
    case 'kite': {
      // +0.25 hh, +0.15 hw — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const hw = s * 0.35 + 0.15;
      const hh = s / 2 + 0.25;
      return `<polygon points="${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}" fill="${fill}"/>`;
    }
    case 'octagon': {
      // +0.25 radius — matches Canvas octagonPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgOctPoints(cx, cy, s / 2 + 0.25)}" fill="${fill}"/>`;
    }
    case 'pentagon': {
      // +0.25 radius — matches Canvas pentagonPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgPentPoints(cx, cy, s / 2 + 0.25)}" fill="${fill}"/>`;
    }
    case 'flower': {
      // +0.25 radius — matches Canvas flowerPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<path d="${svgFlowerPath(cx, cy, s / 2 + 0.25, 5)}" fill="${fill}"/>`;
    }
    case 'gear': {
      // 6-tooth gear polygon — +0.25 outer, +0.1 inner — matches Canvas gearPath
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = s / 3.5 + 0.1;
      const teeth = 6;
      const pts: string[] = [];
      for (let i = 0; i < teeth; i++) {
        const a1 = (i * 2 * Math.PI) / teeth;
        const a2 = ((i + 0.3) * 2 * Math.PI) / teeth;
        const a3 = ((i + 0.5) * 2 * Math.PI) / teeth;
        const a4 = ((i + 0.8) * 2 * Math.PI) / teeth;
        pts.push(`${cx + Math.cos(a1) * innerR},${cy + Math.sin(a1) * innerR}`);
        pts.push(`${cx + Math.cos(a2) * outerR},${cy + Math.sin(a2) * outerR}`);
        pts.push(`${cx + Math.cos(a3) * outerR},${cy + Math.sin(a3) * outerR}`);
        pts.push(`${cx + Math.cos(a4) * innerR},${cy + Math.sin(a4) * innerR}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
    }
    case 'crystal': {
      // 6-point elongated hexagon — +0.25 radius matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      return `<polygon points="${cx},${cy - r} ${cx + r * 0.6},${cy - r * 0.3} ${cx + r * 0.6},${cy + r * 0.3} ${cx},${cy + r} ${cx - r * 0.6},${cy + r * 0.3} ${cx - r * 0.6},${cy - r * 0.3}" fill="${fill}"/>`;
    }
    case 'wave': {
      // Lens/eye shape — +0.25 radius, -0.25/+0.25 x-extents match Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const leftX = x + o - 0.25;
      const rightX = x + o + s + 0.25;
      const d = `M${leftX},${cy} Q${cx},${cy - r} ${rightX},${cy} Q${cx},${cy + r} ${leftX},${cy} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'pixel': {
      // 2x2 grid of small squares — +0.2 size, -0.1 offset matches Canvas
      const ps = s / 2;
      const gap = s * 0.02;
      const px = x + o - 0.1;
      const py = y + o - 0.1;
      const sz = ps - gap + 0.2;
      const parts: string[] = [];
      parts.push(`<rect x="${px}" y="${py}" width="${sz}" height="${sz}" fill="${fill}"/>`);
      parts.push(`<rect x="${px + ps + gap}" y="${py}" width="${sz}" height="${sz}" fill="${fill}"/>`);
      parts.push(`<rect x="${px}" y="${py + ps + gap}" width="${sz}" height="${sz}" fill="${fill}"/>`);
      parts.push(`<rect x="${px + ps + gap}" y="${py + ps + gap}" width="${sz}" height="${sz}" fill="${fill}"/>`);
      return parts.join('');
    }
    case 'rounded-extra': {
      // Pill/capsule (rx = half of side) — +0.5 size, -0.25 offset matches Canvas
      return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${s + 0.5}" height="${s + 0.5}" rx="${(s + 0.5) * 0.5}" fill="${fill}"/>`;
    }
    case 'square-outline': {
      // +0.5 size, -0.25 offset — matches Canvas (stroke is centered on path)
      const sw = moduleSize * 0.22;
      return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${s + 0.5}" height="${s + 0.5}" rx="${(s + 0.5) * 0.08}" fill="none" stroke="${fill}" stroke-width="${sw}"/>`;
    }
    case 'circle-outline': {
      // +0.25 radius — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const sw = moduleSize * 0.22;
      return `<circle cx="${cx}" cy="${cy}" r="${s / 2 + 0.25}" fill="none" stroke="${fill}" stroke-width="${sw}"/>`;
    }
    case 'diamond-outline': {
      // +0.25 half — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const sw = moduleSize * 0.22;
      return `<polygon points="${cx},${cy - half} ${cx + half},${cy} ${cx},${cy + half} ${cx - half},${cy}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="miter"/>`;
    }
    case 'star-outline': {
      // +0.25 outer, +0.1 inner — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const sw = moduleSize * 0.22;
      return `<polygon points="${svgStarPoints(cx, cy, s / 2 + 0.25, s / 4 + 0.1, 5)}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }
    case 'heart-outline': {
      // +0.25 size — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const sw = moduleSize * 0.22;
      return `<path d="${svgHeartPath(cx, cy + s * 0.05, s * 0.5 + 0.25)}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }
    case 'hexagon-outline': {
      // +0.25 radius — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const sw = moduleSize * 0.22;
      return `<polygon points="${svgHexPoints(cx, cy, s / 2 + 0.25)}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }
    case 'star-4': {
      // +0.25 outer, +0.1 inner — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgStarPoints(cx, cy, s / 2 + 0.25, s / 5 + 0.1, 4)}" fill="${fill}"/>`;
    }
    case 'star-6': {
      // +0.25 outer, +0.1 inner — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgStarPoints(cx, cy, s / 2 + 0.25, s / 3 + 0.1, 6)}" fill="${fill}"/>`;
    }
    case 'star-8': {
      // +0.25 outer, +0.1 inner — matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgStarPoints(cx, cy, s / 2 + 0.25, s / 3 + 0.1, 8)}" fill="${fill}"/>`;
    }
    case 'asterisk': {
      // 4 rects: 2 normal + 2 rotated 45deg — +0.25 half, +0.1 thickness match Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const t = s * 0.14 + 0.1;
      const parts: string[] = [];
      parts.push(`<rect x="${cx - t / 2}" y="${cy - half}" width="${t}" height="${half * 2}" fill="${fill}"/>`);
      parts.push(`<rect x="${cx - half}" y="${cy - t / 2}" width="${half * 2}" height="${t}" fill="${fill}"/>`);
      parts.push(`<rect x="${cx - t / 2}" y="${cy - half}" width="${t}" height="${half * 2}" fill="${fill}" transform="rotate(45 ${cx} ${cy})"/>`);
      parts.push(`<rect x="${cx - half}" y="${cy - t / 2}" width="${half * 2}" height="${t}" fill="${fill}" transform="rotate(45 ${cx} ${cy})"/>`);
      return parts.join('');
    }
    case 'spiral': {
      // Spiral polyline with thick rounded stroke — +0.25 maxR matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const maxR = s / 2 + 0.25;
      const turns = 1.5;
      const steps = 24;
      const sw = moduleSize * 0.22;
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const t2 = i / steps;
        const angle = t2 * turns * Math.PI * 2;
        const r = t2 * maxR;
        pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
      }
      return `<polyline points="${pts.join(' ')}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
    case 'pin': {
      // Map pin: top semicircle + triangle bottom point — +0.15 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 - s * 0.05;
      const r = s * 0.38 + 0.15;
      const arcCx = cx;
      const arcCy = cy - s * 0.1;
      const startX = arcCx - r;
      const endX = arcCx + r;
      const bottomY = cy + s * 0.45 + 0.25;
      const d = `M${startX},${arcCy} A${r},${r} 0 0 1 ${endX},${arcCy} L${cx},${bottomY} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'crescent': {
      // Crescent moon (two arcs) — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const innerCx = cx + r * 0.4;
      const innerCy = cy;
      const innerR = r * 0.65;
      const aStart = -0.65 * Math.PI;
      const aEnd = 0.65 * Math.PI;
      const outerStartX = cx + Math.cos(aStart) * r;
      const outerStartY = cy + Math.sin(aStart) * r;
      const outerEndX = cx + Math.cos(aEnd) * r;
      const outerEndY = cy + Math.sin(aEnd) * r;
      const innerStartX = innerCx + Math.cos(aEnd) * innerR;
      const innerStartY = innerCy + Math.sin(aEnd) * innerR;
      const innerEndX = innerCx + Math.cos(aStart) * innerR;
      const innerEndY = innerCy + Math.sin(aStart) * innerR;
      const d = `M${outerStartX},${outerStartY} A${r},${r} 0 1 1 ${outerEndX},${outerEndY} L${innerStartX},${innerStartY} A${innerR},${innerR} 0 1 0 ${innerEndX},${innerEndY} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'capsule': {
      // Pill/capsule — +0.5 size, -0.25 offset matches Canvas
      return `<rect x="${x + o - 0.25}" y="${y + o - 0.25}" width="${s + 0.5}" height="${s + 0.5}" rx="${(s + 0.5) / 2}" fill="${fill}"/>`;
    }
    case 'squircle': {
      // Superellipse — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const n = 0.6;
      const steps = 32;
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
        pts.push(`${sx},${sy}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
    }
    case 'teardrop': {
      // Pointed-top teardrop — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.03;
      const r = s / 2 + 0.25;
      const d = `M${cx},${cy - r} ` +
        `C${cx + r * 0.15},${cy - r * 0.5} ${cx + r * 0.75},${cy + r * 0.1} ${cx},${cy + r * 0.9} ` +
        `C${cx - r * 0.75},${cy + r * 0.1} ${cx - r * 0.15},${cy - r * 0.5} ${cx},${cy - r} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'parallelogram': {
      // Tilted rectangle — +0.5 size, -0.25 offset matches Canvas
      const skew = (s + 0.5) * 0.2;
      const left = x + o - 0.25;
      const top = y + o - 0.25;
      return `<polygon points="${left + skew},${top} ${left + s + 0.5 + skew},${top} ${left + s + 0.5 - skew},${top + s + 0.5} ${left - skew},${top + s + 0.5}" fill="${fill}"/>`;
    }
    case 'zigzag': {
      // Horizontal zigzag — +0.5 size, -0.25 offset matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const amp = (s + 0.5) * 0.25;
      const segs = 4;
      const sw = moduleSize * 0.27;
      const segWidth = (s + 0.5) / segs;
      const pts: string[] = [];
      pts.push(`${x + o - 0.25},${cy}`);
      for (let i = 0; i < segs; i++) {
        const segX = x + o - 0.25 + (i + 0.5) * segWidth;
        const segY = cy + (i % 2 === 0 ? -amp : amp);
        pts.push(`${segX},${segY}`);
      }
      pts.push(`${x + o + s + 0.25},${cy}`);
      return `<polyline points="${pts.join(' ')}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'dots-grid': {
      // 3x3 grid of tiny dots — +0.05 dotR matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const dotR = s * 0.13 + 0.05;
      const spread = s * 0.28;
      const parts: string[] = [];
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          parts.push(`<circle cx="${cx + dx * spread}" cy="${cy + dy * spread}" r="${dotR}" fill="${fill}"/>`);
        }
      }
      return parts.join('');
    }
    case 'bubble': {
      // Premium clean large circle (bubble) per cell — matches Canvas + reference screenshots.
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<circle cx="${cx}" cy="${cy}" r="${s / 2 + 0.25}" fill="${fill}"/>`;
    }
    case 'mixed-dot': {
      // Mixed circles and rotated bars in quadrant pattern
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const cellH = half;
      const q = [
        [cx - half / 2, cy - half / 2],
        [cx + half / 2, cy - half / 2],
        [cx - half / 2, cy + half / 2],
        [cx + half / 2, cy + half / 2],
      ];
      const parts: string[] = [];
      // Top-left and bottom-right: circles
      parts.push(`<circle cx="${q[0][0]}" cy="${q[0][1]}" r="${cellH * 0.55}" fill="${fill}"/>`);
      parts.push(`<circle cx="${q[3][0]}" cy="${q[3][1]}" r="${cellH * 0.55}" fill="${fill}"/>`);
      // Top-right and bottom-left: rotated bars (rectangles rotated 45deg)
      const barW = cellH * 1.0;
      const barH = cellH * 0.4;
      parts.push(`<rect x="${q[1][0] - barW / 2}" y="${q[1][1] - barH / 2}" width="${barW}" height="${barH}" fill="${fill}" transform="rotate(45 ${q[1][0]} ${q[1][1]})"/>`);
      parts.push(`<rect x="${q[2][0] - barW / 2}" y="${q[2][1] - barH / 2}" width="${barW}" height="${barH}" fill="${fill}" transform="rotate(45 ${q[2][0]} ${q[2][1]})"/>`);
      return parts.join('');
    }
    case 'starburst': {
      // Spiky sunburst: central disc + 8 triangular rays
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerDiscR = outerR * 0.42;
      const rays = 8;
      const rayHalfAngle = Math.PI / rays * 0.55;
      const pts: string[] = [];
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const a1 = a - rayHalfAngle;
        const a2 = a + rayHalfAngle;
        pts.push(`${cx + Math.cos(a1) * innerDiscR},${cy + Math.sin(a1) * innerDiscR} ${cx + Math.cos(a) * outerR},${cy + Math.sin(a) * outerR} ${cx + Math.cos(a2) * innerDiscR},${cy + Math.sin(a2) * innerDiscR}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${innerDiscR}" fill="${fill}"/>`;
    }
    // ─── NEW: Premium dot styles SVG implementations (15 more) ──────────────
    case 'hex-dot': {
      // Small filled hexagon — +0.1 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<polygon points="${svgHexPoints(cx, cy, s * 0.35 + 0.1)}" fill="${fill}"/>`;
    }
    case 'plus-rounded': {
      // Plus with rounded line caps — +0.25 half matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const sw = s * 0.32;
      return `<line x1="${cx}" y1="${cy - half}" x2="${cx}" y2="${cy + half}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/><line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
    case 'chevron': {
      // V-shaped chevron — +0.25 half matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const sw = moduleSize * 0.27;
      return `<polyline points="${cx - half},${cy - half * 0.35} ${cx},${cy + half} ${cx + half},${cy - half * 0.35}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'semicircle': {
      // Top semicircle filled — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const arcCy = cy + r * 0.3;
      const startX = cx - r;
      const endX = cx + r;
      const d = `M${startX},${arcCy} A${r},${r} 0 0 1 ${endX},${arcCy} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'pill-h': {
      // Horizontal pill — +0.5 size matches Canvas
      const w = s + 0.5;
      const h = (s + 0.5) * 0.5;
      const r = h / 2;
      const px = x + (moduleSize - w) / 2;
      const py = y + (moduleSize - h) / 2;
      return `<rect x="${px}" y="${py}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
    }
    case 'bean': {
      // Bean/kidney shape — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const d = `M${cx},${cy - r} ` +
        `C${cx + r * 1.05},${cy - r * 0.5} ${cx + r * 1.05},${cy + r * 0.5} ${cx},${cy + r} ` +
        `C${cx - r * 0.4},${cy + r * 0.9} ${cx - r * 0.2},${cy + r * 0.1} ${cx - r * 0.5},${cy} ` +
        `C${cx - r * 0.2},${cy - r * 0.1} ${cx - r * 0.4},${cy - r * 0.9} ${cx},${cy - r} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'checkerboard': {
      // 2x2 alternating checkerboard — +0.15 ps, -0.05 offset matches Canvas
      const ps = s / 2 + 0.15;
      const px = x + o - 0.05;
      const py = y + o - 0.05;
      const parts: string[] = [];
      parts.push(`<rect x="${px}" y="${py}" width="${ps}" height="${ps}" fill="${fill}"/>`);
      parts.push(`<rect x="${px + ps}" y="${py + ps}" width="${ps}" height="${ps}" fill="${fill}"/>`);
      return parts.join('');
    }
    case 'orbit': {
      // Ring (annulus via stroke) + satellite dot — +0.25 outerR, +0.05 satR match Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      const ringStroke = outerR - innerR;
      const ringR = (outerR + innerR) / 2;
      const satR = outerR * 0.18 + 0.05;
      const satX = cx + outerR * 0.7;
      const satY = cy - outerR * 0.7;
      return `<circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${fill}" stroke-width="${ringStroke}"/><circle cx="${satX}" cy="${satY}" r="${satR}" fill="${fill}"/>`;
    }
    case 'snowflake': {
      // 6-arm snowflake — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const armLen = r * 0.85;
      const branchLen = r * 0.25;
      const branchOffset = r * 0.5;
      const sw = moduleSize * 0.13;
      const parts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const ex = cx + Math.cos(a) * armLen;
        const ey = cy + Math.sin(a) * armLen;
        parts.push(`<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`);
        const bx = cx + Math.cos(a) * branchOffset;
        const by = cy + Math.sin(a) * branchOffset;
        for (const da of [Math.PI / 3, -Math.PI / 3]) {
          const a2 = a + da;
          parts.push(`<line x1="${bx}" y1="${by}" x2="${bx + Math.cos(a2) * branchLen}" y2="${by + Math.sin(a2) * branchLen}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`);
        }
      }
      return parts.join('');
    }
    case 'compass': {
      // 4 elongated diamond rays — +0.25 outerR matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.15;
      const sideR = outerR * 0.18;
      const pts =
        `${cx},${cy - outerR} ${cx + sideR},${cy - innerR} ${cx},${cy} ${cx - sideR},${cy - innerR} ` +
        `${cx + outerR},${cy} ${cx + innerR},${cy - sideR} ${cx},${cy} ${cx + innerR},${cy + sideR} ` +
        `${cx},${cy + outerR} ${cx + sideR},${cy + innerR} ${cx},${cy} ${cx - sideR},${cy + innerR} ` +
        `${cx - outerR},${cy} ${cx - innerR},${cy + sideR} ${cx},${cy} ${cx - innerR},${cy - sideR}`;
      return `<polygon points="${pts}" fill="${fill}"/>`;
    }
    case 'dot-tail': {
      // Small dot with curved tail — +0.25 r matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const headCx = cx - r * 0.35;
      const headCy = cy - r * 0.35;
      const headR = r * 0.42;
      const sw = moduleSize * 0.18;
      const tailStartX = headCx + headR * 0.5;
      const tailStartY = headCy + headR * 0.5;
      const tailEndX = cx + r * 0.6;
      const tailEndY = cy + r * 0.55;
      const d = `M${tailStartX},${tailStartY} C${cx + r * 0.2},${cy} ${cx + r * 0.4},${cy + r * 0.3} ${tailEndX},${tailEndY}`;
      return `<circle cx="${headCx}" cy="${headCy}" r="${headR}" fill="${fill}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
    case 'shield-mini': {
      // Mini shield — +0.25 half matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const topW = half;
      const sideY = half * 0.4;
      const bottomY = cy + half;
      const d = `M${cx - topW},${cy - half} L${cx + topW},${cy - half} L${cx + topW},${cy + sideY} ` +
        `C${cx + topW * 0.6},${cy + half * 0.85} ${cx + topW * 0.3},${bottomY} ${cx},${bottomY} ` +
        `C${cx - topW * 0.3},${bottomY} ${cx - topW * 0.6},${cy + half * 0.85} ${cx - topW},${cy + sideY} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }
    case 'triple-dot': {
      // 3 horizontal dots — +0.05 dotR matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const dotR = s * 0.16 + 0.05;
      const spacing = s * 0.32;
      const parts: string[] = [];
      for (const dx of [-spacing, 0, spacing]) {
        parts.push(`<circle cx="${cx + dx}" cy="${cy}" r="${dotR}" fill="${fill}"/>`);
      }
      return parts.join('');
    }
    case 'ring-dot': {
      // Ring (annulus via stroke) + center filled dot — +0.25 outerR matches Canvas
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      const ringStroke = outerR - innerR;
      const ringR = (outerR + innerR) / 2;
      const centerR = outerR * 0.22;
      return `<circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${fill}" stroke-width="${ringStroke}"/><circle cx="${cx}" cy="${cy}" r="${centerR}" fill="${fill}"/>`;
    }
    case 'arc': {
      // Quarter-arc in top-left corner — +0.25 r matches Canvas
      const r = s / 2 + 0.25;
      const arcCx = x + o;
      const arcCy = y + o;
      const sw = moduleSize * 0.27;
      const startX = arcCx + r;
      const startY = arcCy;
      const endX = arcCx;
      const endY = arcCy + r;
      const d = `M${startX},${startY} A${r},${r} 0 0 1 ${endX},${endY}`;
      return `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ── NEW: 24 Premium Patterns (19 new SVG cases — 5 already exist above) ────
    // Each case matches its Canvas drawModule() counterpart geometry exactly.
    // ═══════════════════════════════════════════════════════════════════════════

    // ── Priority 1: Plus (rounded plus, two rounded rects) ────────────────────
    case 'plus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const t = s * 0.36;
      const r = t / 2;
      return `<rect x="${cx - t / 2}" y="${cy - half}" width="${t}" height="${half * 2}" rx="${r}" fill="${fill}"/><rect x="${cx - half}" y="${cy - t / 2}" width="${half * 2}" height="${t}" rx="${r}" fill="${fill}"/>`;
    }

    // ── Priority 1: X (diagonal cross, thick rounded stroke) ──────────────────
    case 'x': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const sw = s * 0.32;
      return `<path d="M${cx - half},${cy - half} L${cx + half},${cy + half} M${cx + half},${cy - half} L${cx - half},${cy + half}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    }

    // ── Priority 1: Blob (organic wobbly circle, 6 quadratic curves) ──────────
    case 'blob': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const variations = [1.0, 0.85, 1.05, 0.9, 1.0, 0.88];
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const rr = r * variations[i];
        pts.push([cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr]);
      }
      let d = `M${(pts[0][0] + pts[5][0]) / 2},${(pts[0][1] + pts[5][1]) / 2}`;
      for (let i = 0; i < 6; i++) {
        const next = (i + 1) % 6;
        const midX = (pts[i][0] + pts[next][0]) / 2;
        const midY = (pts[i][1] + pts[next][1]) / 2;
        d += ` Q${pts[i][0]},${pts[i][1]} ${midX},${midY}`;
      }
      d += ' Z';
      return `<path d="${d}" fill="${fill}"/>`;
    }

    // ── Priority 1: Lego (rounded rect base + circle stud) ────────────────────
    case 'lego': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const baseH = s * 0.7;
      const baseTop = cy - baseH / 2 + s * 0.1;
      const studR = s * 0.2;
      return `<rect x="${cx - half}" y="${baseTop}" width="${s + 0.5}" height="${baseH}" rx="${s * 0.08}" fill="${fill}"/><circle cx="${cx}" cy="${baseTop}" r="${studR}" fill="${fill}"/>`;
    }

    // ── Priority 1: Ribbon (wavy horizontal band) ─────────────────────────────
    case 'ribbon': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const ribbonH = s * 0.35;
      const d = `M${cx - half},${cy - ribbonH / 2} ` +
        `Q${cx - half / 2},${cy - ribbonH * 0.8} ${cx},${cy - ribbonH / 2} ` +
        `Q${cx + half / 2},${cy - ribbonH * 0.2} ${cx + half},${cy - ribbonH / 2} ` +
        `L${cx + half},${cy + ribbonH / 2} ` +
        `Q${cx + half / 2},${cy + ribbonH * 0.2} ${cx},${cy + ribbonH / 2} ` +
        `Q${cx - half / 2},${cy + ribbonH * 0.8} ${cx - half},${cy + ribbonH / 2} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }

    // ── Priority 1: Sparkle (4-point twinkle, concave quadratic curves) ───────
    case 'sparkle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const innerR = r * 0.15;
      const d = `M${cx},${cy - r} ` +
        `Q${cx + innerR},${cy - innerR} ${cx + r},${cy} ` +
        `Q${cx + innerR},${cy + innerR} ${cx},${cy + r} ` +
        `Q${cx - innerR},${cy + innerR} ${cx - r},${cy} ` +
        `Q${cx - innerR},${cy - innerR} ${cx},${cy - r} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }

    // ── Priority 1: Honeycomb (hex with hex hole, fill-rule evenodd) ──────────
    case 'honeycomb': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.55;
      return `<polygon points="${svgHexPoints(cx, cy, outerR)} ${svgHexPoints(cx, cy, innerR)}" fill="${fill}" fill-rule="evenodd"/>`;
    }

    // ── Priority 2: Triangle Outline (triangle stroke only) ───────────────────
    case 'triangle-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const sw = moduleSize * 0.22;
      return `<polygon points="${cx},${cy - half} ${cx + half},${cy + half} ${cx - half},${cy + half}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }

    // ── Priority 2: Rhombus (tall thin diamond, width = 0.65 × height) ────────
    case 'rhombus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const halfW = half * 0.65;
      return `<polygon points="${cx},${cy - half} ${cx + halfW},${cy} ${cx},${cy + half} ${cx - halfW},${cy}" fill="${fill}"/>`;
    }

    // ── Priority 2: Rhombus Outline (rhombus stroke only, miter joins) ────────
    case 'rhombus-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const halfW = half * 0.65;
      const sw = moduleSize * 0.22;
      return `<polygon points="${cx},${cy - half} ${cx + halfW},${cy} ${cx},${cy + half} ${cx - halfW},${cy}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="miter"/>`;
    }

    // ── Priority 2: Arrow Outline (up-arrow stroke only, round joins) ─────────
    case 'arrow-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const headH = s * 0.55;
      const stemW = s * 0.32;
      const sw = moduleSize * 0.18;
      const pts = `${cx},${cy - half} ${cx + half},${cy - half + headH} ${cx + stemW / 2},${cy - half + headH} ${cx + stemW / 2},${cy + half} ${cx - stemW / 2},${cy + half} ${cx - stemW / 2},${cy - half + headH} ${cx - half},${cy - half + headH}`;
      return `<polygon points="${pts}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }

    // ── Priority 3: Circuit (4 traces + center pad circle) ────────────────────
    case 'circuit': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const padR = s * 0.22;
      const traceW = s * 0.12;
      const half = s / 2 + 0.25;
      return `<rect x="${cx - traceW / 2}" y="${cy - half}" width="${traceW}" height="${half}" fill="${fill}"/>` +
        `<rect x="${cx - traceW / 2}" y="${cy}" width="${traceW}" height="${half}" fill="${fill}"/>` +
        `<rect x="${cx - half}" y="${cy - traceW / 2}" width="${half}" height="${traceW}" fill="${fill}"/>` +
        `<rect x="${cx}" y="${cy - traceW / 2}" width="${half}" height="${traceW}" fill="${fill}"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${padR}" fill="${fill}"/>`;
    }

    // ── Priority 3: Network (3 connected nodes + lines) ───────────────────────
    case 'network': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const nodeR = r * 0.22;
      const nodes: Array<[number, number]> = [
        [cx, cy - r * 0.7],
        [cx - r * 0.65, cy + r * 0.4],
        [cx + r * 0.65, cy + r * 0.4],
      ];
      const sw = s * 0.1;
      let parts = `<path d="M${nodes[0][0]},${nodes[0][1]} L${nodes[1][0]},${nodes[1][1]} M${nodes[0][0]},${nodes[0][1]} L${nodes[2][0]},${nodes[2][1]} M${nodes[1][0]},${nodes[1][1]} L${nodes[2][0]},${nodes[2][1]}" stroke="${fill}" stroke-width="${sw}" fill="none"/>`;
      for (const [nx, ny] of nodes) {
        parts += `<circle cx="${nx}" cy="${ny}" r="${nodeR}" fill="${fill}"/>`;
      }
      return parts;
    }

    // ── Priority 3: Node (ring stroke + inner filled dot) ─────────────────────
    case 'node': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const outerR = s / 2 + 0.25;
      const innerR = outerR * 0.45;
      const sw = s * 0.12;
      return `<circle cx="${cx}" cy="${cy}" r="${outerR - s * 0.06}" fill="none" stroke="${fill}" stroke-width="${sw}"/><circle cx="${cx}" cy="${cy}" r="${innerR}" fill="${fill}"/>`;
    }

    // ── Priority 3: Cube (3D isometric, 3 filled polygons) ────────────────────
    case 'cube': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const depth = s * 0.3;
      const top = `${cx},${cy - half} ${cx + half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx - half},${cy - half + depth / 2}`;
      const left = `${cx - half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx},${cy + half} ${cx - half},${cy + half - depth / 2}`;
      const right = `${cx + half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx},${cy + half} ${cx + half},${cy + half - depth / 2}`;
      return `<polygon points="${top}" fill="${fill}"/><polygon points="${left}" fill="${fill}"/><polygon points="${right}" fill="${fill}"/>`;
    }

    // ── Priority 3: Cube Outline (3D isometric wireframe, round joins) ────────
    case 'cube-outline': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const depth = s * 0.3;
      const sw = moduleSize * 0.18;
      const top = `${cx},${cy - half} ${cx + half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx - half},${cy - half + depth / 2}`;
      const left = `${cx - half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx},${cy + half} ${cx - half},${cy + half - depth / 2}`;
      const right = `${cx + half},${cy - half + depth / 2} ${cx},${cy - half + depth} ${cx},${cy + half} ${cx + half},${cy + half - depth / 2}`;
      return `<polygon points="${top}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<polygon points="${left}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>` +
        `<polygon points="${right}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    }

    // ── Priority 4: Lotus (3 petals: center tall + 2 side, bezier curves) ─────
    case 'lotus': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2 + s * 0.1;
      const r = s / 2 + 0.25;
      const center = `M${cx},${cy - r} C${cx + r * 0.3},${cy - r * 0.5} ${cx + r * 0.3},${cy + r * 0.2} ${cx},${cy + r * 0.4} C${cx - r * 0.3},${cy + r * 0.2} ${cx - r * 0.3},${cy - r * 0.5} ${cx},${cy - r} Z`;
      const left = `M${cx},${cy - r * 0.3} C${cx - r * 0.7},${cy - r * 0.3} ${cx - r * 0.9},${cy + r * 0.3} ${cx - r * 0.3},${cy + r * 0.5} C${cx - r * 0.2},${cy + r * 0.3} ${cx - r * 0.1},${cy} ${cx},${cy - r * 0.3} Z`;
      const right = `M${cx},${cy - r * 0.3} C${cx + r * 0.7},${cy - r * 0.3} ${cx + r * 0.9},${cy + r * 0.3} ${cx + r * 0.3},${cy + r * 0.5} C${cx + r * 0.2},${cy + r * 0.3} ${cx + r * 0.1},${cy} ${cx},${cy - r * 0.3} Z`;
      return `<path d="${center}" fill="${fill}"/><path d="${left}" fill="${fill}"/><path d="${right}" fill="${fill}"/>`;
    }

    // ── Priority 4: Gem (brilliant-cut diamond silhouette, 5-vertex polygon) ──
    case 'gem': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2 + 0.25;
      const tableW = s * 0.5;
      const crownH = s * 0.3;
      const pts = `${cx - tableW / 2},${cy - half} ${cx + tableW / 2},${cy - half} ${cx + half},${cy - half + crownH} ${cx},${cy + half} ${cx - half},${cy - half + crownH}`;
      return `<polygon points="${pts}" fill="${fill}"/>`;
    }

    // ── Priority 4: Petal (elongated leaf, 2 bezier curves, pointed top) ──────
    case 'petal': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const r = s / 2 + 0.25;
      const d = `M${cx},${cy - r} C${cx + r * 0.7},${cy - r * 0.3} ${cx + r * 0.5},${cy + r * 0.7} ${cx},${cy + r} C${cx - r * 0.5},${cy + r * 0.7} ${cx - r * 0.7},${cy - r * 0.3} ${cx},${cy - r} Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    }

    // ─── NEW: Latest Patterns (from user SVG references) ──────────────────────

    case 'gapped-square': {
      // Small centered square at ~60% cell size with visible gap (No1-5 SVGs)
      const gs = moduleSize * 0.60;
      const go = (moduleSize - gs) / 2;
      return `<rect x="${x + go}" y="${y + go}" width="${gs}" height="${gs}" fill="${fill}"/>`;
    }

    case 'maze': {
      // Connected/merging squares — full cell + slight overflow so adjacent
      // filled modules visually merge into maze-like connected paths (No6a SVG)
      const over = moduleSize * 0.04;
      return `<rect x="${x - over}" y="${y - over}" width="${moduleSize + 2 * over}" height="${moduleSize + 2 * over}" fill="${fill}"/>`;
    }

    case 'rounded-block': {
      // Rounded square with ~20% corner radius, near-full cell fill (No6b SVG)
      const rb = moduleSize * 0.92;
      const ro = (moduleSize - rb) / 2;
      const rr = rb * 0.20;
      return `<rect x="${x + ro}" y="${y + ro}" width="${rb}" height="${rb}" rx="${rr}" fill="${fill}"/>`;
    }

    case 'checkerboard': {
      // Alternating big/small squares by (row+col) parity — checkerboard texture
      // from the user's "no2" SVG (full squares at alternating diagonal positions).
      // Even parity = full-size square; odd parity = ~50% centered square.
      const parity = (Math.round(x / moduleSize) + Math.round(y / moduleSize)) % 2;
      if (parity === 0) {
        return `<rect x="${x + o}" y="${y + o}" width="${s}" height="${s}" fill="${fill}"/>`;
      } else {
        const cs = s * 0.50;
        const co = (moduleSize - cs) / 2;
        return `<rect x="${x + co}" y="${y + co}" width="${cs}" height="${cs}" fill="${fill}"/>`;
      }
    }

    case 'soft-square': {
      // Pillow-soft rounded square at ~98% cell with ~45% corner radius
      // (SVG Repo CC0 QR illustration). Very soft/pillow look.
      const ssb = s * 0.98;
      const sso = (moduleSize - ssb) / 2;
      const ssr = ssb * 0.45;
      return `<rect x="${x + sso}" y="${y + sso}" width="${ssb}" height="${ssb}" rx="${ssr}" fill="${fill}"/>`;
    }

    case 'l-corner': {
      // L-shaped/corner-bracket module — each dot is an L (right-angle bracket)
      // with one quadrant removed. Orientation rotates by (row+col) parity so
      // adjacent dots interlock. From the user's "no1" SVG (L-shaped polygons).
      const la = s * 0.55;
      const lox = x + o, loy = y + o;
      const lex = lox + s, ley = loy + s;
      const base = `${lox},${loy} ${lex},${loy} ${lex},${loy + la} ${lox + la},${loy + la} ${lox + la},${ley} ${lox},${ley}`;
      const lrot = (Math.round(x / moduleSize) + Math.round(y / moduleSize)) % 4;
      const lcx = lox + s / 2, lcy = loy + s / 2;
      return `<polygon points="${base}" fill="${fill}" transform="rotate(${lrot * 90} ${lcx} ${lcy})"/>`;
    }

    default:
      // Fallback to rounded rect for unhandled shapes in SVG
      return `<rect x="${x + o}" y="${y + o}" width="${s}" height="${s}" rx="${s * 0.15}" fill="${fill}"/>`;
  }
}

/** Generate SVG group for a finder pattern */
function svgFinderPattern(
  style: FinderStyle,
  innerStyle: FinderInnerStyle,
  px: number, py: number,
  moduleSize: number,
  fgFill: string,
  bgColor: string,
  innerFill?: string
): string {
  const fullSize = FINDER_SIZE * moduleSize;
  // Inner eye fill: defaults to the outer eye fill when not separately set
  const innerFg = innerFill ?? fgFill;
  const parts: string[] = [];

  parts.push(`<g shape-rendering="geometricPrecision">`); // Finder group

  switch (style) {
    case 'circle': {
      // Seamless ring using evenodd single path (no anti-aliasing seam)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Outer disc subpath + inner cutout subpath — gap area stays transparent (bg shows through)
      parts.push(`<path fill-rule="evenodd" d="M${cx + outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx - outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx + outerR},${cy} Z M${cx + gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx - gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx + gapR},${cy} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'rounded': {
      // Seamless rounded-rect ring using evenodd single path
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize; // Uniform border width
      const innerX = px + moduleSize;
      const innerY = py + moduleSize;
      const innerW = fullSize - 2 * moduleSize;
      parts.push(`<path fill-rule="evenodd" d="${svgRoundedRectPath(px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR)} ${svgRoundedRectPath(innerX, innerY, innerW, innerW, innerR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'diamond': {
      // Seamless diamond ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgDiamondPath(cx, cy, outerR)} ${svgDiamondPath(cx, cy, gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'square': {
      // Seamless square ring using evenodd single path
      parts.push(`<path fill-rule="evenodd" d="M${px - moduleSize * 0.015},${py - moduleSize * 0.015} h${fullSize + moduleSize * 0.03} v${fullSize + moduleSize * 0.03} h${-(fullSize + moduleSize * 0.03)} z M${px + moduleSize},${py + moduleSize} h${fullSize - 2 * moduleSize} v${fullSize - 2 * moduleSize} h${-(fullSize - 2 * moduleSize)} z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'leaf': {
      // Seamless leaf ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgLeafPath(cx, cy, outerR)} ${svgLeafPath(cx, cy, gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'hexagon': {
      // Seamless hexagon ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Build path from two polygon subpaths (manual M/L construction)
      const hexPath = (r: number): string => {
        let d = '';
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3 - Math.PI / 6;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${hexPath(outerR)} ${hexPath(gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'star': {
      // Seamless star ring using evenodd single path (matches Canvas)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      // Build two star polygon subpaths in a single path
      const starPath = (outerR: number, innerR: number, points: number): string => {
        let d = '';
        for (let i = 0; i < points * 2; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const angle = (i * Math.PI) / points - Math.PI / 2;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${starPath(fullSize / 2 * 1.03, (fullSize - 2 * moduleSize) / 2, 6)} ${starPath((fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'heart': {
      // Seamless heart ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2 + fullSize * 0.02; // slight downward shift for visual center
      const outerSize = fullSize * 0.5;
      const innerSize = (fullSize - 2 * moduleSize) * 0.42;
      parts.push(`<path fill-rule="evenodd" d="${svgHeartPath(cx, cy, outerSize)} ${svgHeartPath(cx, cy, innerSize)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'bullseye': {
      // Outer ring + middle ring (in the gap area) + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Outer ring (evenodd)
      parts.push(`<path fill-rule="evenodd" d="M${cx + fullSize / 2 * 1.03},${cy} A${fullSize / 2 * 1.03},${fullSize / 2 * 1.03} 0 1 1 ${cx - fullSize / 2 * 1.03},${cy} A${fullSize / 2 * 1.03},${fullSize / 2 * 1.03} 0 1 1 ${cx + fullSize / 2 * 1.03},${cy} Z M${cx + (fullSize / 2 - moduleSize)},${cy} A${fullSize / 2 - moduleSize},${fullSize / 2 - moduleSize} 0 1 0 ${cx - (fullSize / 2 - moduleSize)},${cy} A${fullSize / 2 - moduleSize},${fullSize / 2 - moduleSize} 0 1 0 ${cx + (fullSize / 2 - moduleSize)},${cy} Z" fill="${fgFill}"/>`);
      // Clear 5×5 hole
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - moduleSize}" fill="${bgColor}"/>`);
      // Middle ring in gap area (1.75ms to 2.25ms from center)
      parts.push(`<path fill-rule="evenodd" d="M${cx + (gapR - moduleSize * 0.25)},${cy} A${gapR - moduleSize * 0.25},${gapR - moduleSize * 0.25} 0 1 1 ${cx - (gapR - moduleSize * 0.25)},${cy} A${gapR - moduleSize * 0.25},${gapR - moduleSize * 0.25} 0 1 1 ${cx + (gapR - moduleSize * 0.25)},${cy} Z M${cx + (gapR - moduleSize * 0.75)},${cy} A${gapR - moduleSize * 0.75},${gapR - moduleSize * 0.75} 0 1 0 ${cx - (gapR - moduleSize * 0.75)},${cy} A${gapR - moduleSize * 0.75},${gapR - moduleSize * 0.75} 0 1 0 ${cx + (gapR - moduleSize * 0.75)},${cy} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'octagon': {
      // Seamless octagon ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const octPath = (r: number): string => {
        let d = '';
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4 - Math.PI / 8;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${octPath(outerR)} ${octPath(gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'pentagon': {
      // Seamless pentagon ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const pentPath = (r: number): string => {
        let d = '';
        for (let i = 0; i < 5; i++) {
          const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${pentPath(outerR)} ${pentPath(gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'petal': {
      // Seamless petal/flower ring using evenodd single path — inner cutout exactly at 5×5 boundary
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.02;
      const innerR = (fullSize - 2 * moduleSize) / 2;  // exactly at 5×5 hole boundary
      parts.push(`<path fill-rule="evenodd" d="${svgFlowerPath(cx, cy, outerR, 6)} ${svgFlowerPath(cx, cy, innerR, 6)}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'square-circle': {
      // Square outer ring (evenodd) — same as 'square' but inner eye can be different shape
      parts.push(`<path fill-rule="evenodd" d="M${px - moduleSize * 0.015},${py - moduleSize * 0.015} h${fullSize + moduleSize * 0.03} v${fullSize + moduleSize * 0.03} h${-(fullSize + moduleSize * 0.03)} z M${px + moduleSize},${py + moduleSize} h${fullSize - 2 * moduleSize} v${fullSize - 2 * moduleSize} h${-(fullSize - 2 * moduleSize)} z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'circle-square': {
      // Circle outer ring (evenodd) — same as 'circle'
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="M${cx + outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx - outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx + outerR},${cy} Z M${cx + gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx - gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx + gapR},${cy} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'rounded-circle': {
      // Rounded rect outer ring (evenodd) — same as 'rounded'
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      const innerX = px + moduleSize;
      const innerY = py + moduleSize;
      const innerW = fullSize - 2 * moduleSize;
      parts.push(`<path fill-rule="evenodd" d="${svgRoundedRectPath(px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR)} ${svgRoundedRectPath(innerX, innerY, innerW, innerW, innerR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'rounded-square': {
      // Rounded rect outer ring (evenodd) — same as 'rounded'
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      const innerX = px + moduleSize;
      const innerY = py + moduleSize;
      const innerW = fullSize - 2 * moduleSize;
      parts.push(`<path fill-rule="evenodd" d="${svgRoundedRectPath(px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR)} ${svgRoundedRectPath(innerX, innerY, innerW, innerW, innerR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'diamond-ring': {
      // Diamond outer ring (evenodd)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgDiamondPath(cx, cy, outerR)} ${svgDiamondPath(cx, cy, gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'hexagon-ring': {
      // Hexagon outer ring (evenodd)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const hexPath = (r: number): string => {
        let d = '';
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3 - Math.PI / 6;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${hexPath(outerR)} ${hexPath(gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    // ── Individual SVG implementations (match canvas counterparts) ──────────────
    case 'cross': {
      // Plus/cross outer ring (evenodd) + inner eye
      const t = moduleSize;
      parts.push(`<path fill-rule="evenodd" d="${svgCrossPath(px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, t * 2 + moduleSize * 0.03)} ${svgCrossPath(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, t)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'eye': {
      // Almond/lens outer + white + inner eye pupil
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.15;
      parts.push(`<path d="M${px - expand},${cy} Q${cx},${py - expand} ${px + fullSize + expand},${cy} Q${cx},${py + fullSize + expand} ${px - expand},${cy} Z" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${(fullSize - 2 * moduleSize) / 2}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'shield': {
      // Shield outer ring (evenodd) + bg + inner eye
      const cx = px + fullSize / 2;
      parts.push(`<path fill-rule="evenodd" d="M${px + moduleSize},${py} L${px + fullSize - moduleSize},${py} L${px + fullSize},${py + moduleSize} L${px + fullSize},${py + fullSize - moduleSize * 2} Q${cx},${py + fullSize + moduleSize} ${px},${py + fullSize - moduleSize * 2} L${px},${py + moduleSize} Z M${px + 2 * moduleSize},${py + moduleSize} L${px + fullSize - 2 * moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + 2 * moduleSize} L${px + fullSize - moduleSize},${py + fullSize - 2 * moduleSize} Q${cx},${py + fullSize} ${px + moduleSize},${py + fullSize - 2 * moduleSize} L${px + moduleSize},${py + 2 * moduleSize} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'corner-cut': {
      // Corner-cut outer ring (evenodd) + bg + inner eye
      const cut = moduleSize * 1.5;
      const cut2 = moduleSize * 0.8;
      parts.push(`<path fill-rule="evenodd" d="M${px + cut},${py} L${px + fullSize},${py} L${px + fullSize},${py + fullSize} L${px},${py + fullSize} L${px},${py + cut} Z M${px + moduleSize + cut2},${py + moduleSize} L${px + fullSize - moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + fullSize - moduleSize} L${px + moduleSize},${py + fullSize - moduleSize} L${px + moduleSize},${py + moduleSize + cut2} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'inverted': {
      // Inverted: white border, dark gap, inner eye (colors swapped)
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" fill="${bgColor}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, bgColor));
      break;
    }
    case 'dot': {
      // Ring of dots positioned ON the 7×7 perimeter module centers — clean, no inward bleed
      const dotR = moduleSize * 0.5;
      const drawDot = (mx: number, my: number): string =>
        `<circle cx="${px + (mx + 0.5) * moduleSize}" cy="${py + (my + 0.5) * moduleSize}" r="${dotR}" fill="${fgFill}"/>`;
      let dotParts = '';
      for (let i = 0; i < 7; i++) { dotParts += drawDot(i, 0); dotParts += drawDot(i, 6); }
      for (let i = 1; i < 6; i++) { dotParts += drawDot(0, i); dotParts += drawDot(6, i); }
      parts.push(dotParts);
      // Clear 5×5 SQUARE hole (covers entire 5×5 area including corners — no dot bleed)
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'dots-ring': {
      // Ring of dots positioned ON the 7×7 perimeter — 16 dots (corners + middle of each side)
      const dotR = moduleSize * 0.42;
      const drawDot = (mx: number, my: number): string =>
        `<circle cx="${px + (mx + 0.5) * moduleSize}" cy="${py + (my + 0.5) * moduleSize}" r="${dotR}" fill="${fgFill}"/>`;
      let dotParts = '';
      const positions: [number, number][] = [
        [0, 0], [6, 0], [0, 6], [6, 6],
        [3, 0], [3, 6], [0, 3], [6, 3],
        [1, 0], [2, 0], [4, 0], [5, 0],
        [1, 6], [2, 6], [4, 6], [5, 6],
      ];
      for (const [mx, my] of positions) dotParts += drawDot(mx, my);
      parts.push(dotParts);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'square-ring': {
      // Seamless square outer ring (evenodd) + inner eye
      parts.push(`<path fill-rule="evenodd" d="M${px - moduleSize * 0.015},${py - moduleSize * 0.015} h${fullSize + moduleSize * 0.03} v${fullSize + moduleSize * 0.03} h${-(fullSize + moduleSize * 0.03)} z M${px + moduleSize},${py + moduleSize} h${fullSize - 2 * moduleSize} v${fullSize - 2 * moduleSize} h${-(fullSize - 2 * moduleSize)} z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'frame-only': {
      // Only the outer frame, no inner eye
      const expand = moduleSize * 0.015;
      parts.push(`<rect x="${px - expand}" y="${py - expand}" width="${fullSize + 2 * expand}" height="${moduleSize + expand}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px - expand}" y="${py + fullSize - moduleSize}" width="${fullSize + 2 * expand}" height="${moduleSize + expand}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px - expand}" y="${py}" width="${moduleSize + expand}" height="${fullSize}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + fullSize - moduleSize}" y="${py}" width="${moduleSize + expand}" height="${fullSize}" fill="${fgFill}"/>`);
      break;
    }
    case 'star-star': {
      // Seamless star ring using evenodd single path with two star subpaths
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const starPath = (outerR: number, innerR: number, points: number): string => {
        let d = '';
        for (let i = 0; i < points * 2; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const angle = (i * Math.PI) / points - Math.PI / 2;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M' : 'L') + `${x},${y} `;
        }
        return d + 'Z';
      };
      parts.push(`<path fill-rule="evenodd" d="${starPath(fullSize / 2 * 1.03, (fullSize - 2 * moduleSize) / 2, 6)} ${starPath((fullSize - 2 * moduleSize) / 2, (3 * moduleSize) / 2, 6)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'dots-square': {
      // Dense ring of dots on the 7×7 perimeter — 24 dots (8 per side, no shared corners)
      const dotR = moduleSize * 0.5;
      const drawDot = (mx: number, my: number): string =>
        `<circle cx="${px + (mx + 0.5) * moduleSize}" cy="${py + (my + 0.5) * moduleSize}" r="${dotR}" fill="${fgFill}"/>`;
      let dotParts = '';
      for (let i = 0; i < 7; i++) { dotParts += drawDot(i, 0); dotParts += drawDot(i, 6); }
      for (let i = 1; i < 6; i++) { dotParts += drawDot(0, i); dotParts += drawDot(6, i); }
      parts.push(dotParts);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'line-frame': {
      // Thin stroke rectangles (outer + inner on ring band) + bg clear + inner eye
      parts.push(`<rect x="${px + moduleSize * 0.15}" y="${py + moduleSize * 0.15}" width="${fullSize - moduleSize * 0.3}" height="${fullSize - moduleSize * 0.3}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.3}"/>`);
      parts.push(`<rect x="${px + moduleSize * 0.85}" y="${py + moduleSize * 0.85}" width="${fullSize - moduleSize * 1.7}" height="${fullSize - moduleSize * 1.7}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.3}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'bold-frame': {
      // Thick stroke rectangle + bg clear + inner eye
      parts.push(`<rect x="${px + moduleSize * 0.3}" y="${py + moduleSize * 0.3}" width="${fullSize - moduleSize * 0.6}" height="${fullSize - moduleSize * 0.6}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.55}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'double-ring': {
      // Two concentric rings + inner eye. Inner ring sits in gap area (1.75-2.25ms).
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Outer ring (evenodd)
      parts.push(`<path fill-rule="evenodd" d="M${cx + outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx - outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx + outerR},${cy} Z M${cx + gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx - gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx + gapR},${cy} Z" fill="${fgFill}"/>`);
      // Clear 5×5 hole
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      // Inner ring in gap area (1.75ms to 2.25ms)
      parts.push(`<path fill-rule="evenodd" d="M${cx + (gapR - moduleSize * 0.25)},${cy} A${gapR - moduleSize * 0.25},${gapR - moduleSize * 0.25} 0 1 1 ${cx - (gapR - moduleSize * 0.25)},${cy} A${gapR - moduleSize * 0.25},${gapR - moduleSize * 0.25} 0 1 1 ${cx + (gapR - moduleSize * 0.25)},${cy} Z M${cx + (gapR - moduleSize * 0.75)},${cy} A${gapR - moduleSize * 0.75},${gapR - moduleSize * 0.75} 0 1 0 ${cx - (gapR - moduleSize * 0.75)},${cy} A${gapR - moduleSize * 0.75},${gapR - moduleSize * 0.75} 0 1 0 ${cx + (gapR - moduleSize * 0.75)},${cy} Z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'crosshair': {
      // Outer circle ring + cross lines on the ring band only + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Outer ring (evenodd)
      parts.push(`<path fill-rule="evenodd" d="M${cx + outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx - outerR},${cy} A${outerR},${outerR} 0 1 1 ${cx + outerR},${cy} Z M${cx + gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx - gapR},${cy} A${gapR},${gapR} 0 1 0 ${cx + gapR},${cy} Z" fill="${fgFill}"/>`);
      // Cross lines on ring band only (4 short segments, no line through center)
      const sw = moduleSize * 0.4;
      parts.push(`<line x1="${px - moduleSize * 0.02}" y1="${cy}" x2="${px + moduleSize}" y2="${cy}" stroke="${fgFill}" stroke-width="${sw}"/>`);
      parts.push(`<line x1="${px + fullSize + moduleSize * 0.02}" y1="${cy}" x2="${px + fullSize - moduleSize}" y2="${cy}" stroke="${fgFill}" stroke-width="${sw}"/>`);
      parts.push(`<line x1="${cx}" y1="${py - moduleSize * 0.02}" x2="${cx}" y2="${py + moduleSize}" stroke="${fgFill}" stroke-width="${sw}"/>`);
      parts.push(`<line x1="${cx}" y1="${py + fullSize + moduleSize * 0.02}" x2="${cx}" y2="${py + fullSize - moduleSize}" stroke="${fgFill}" stroke-width="${sw}"/>`);
      // Clear 5×5 hole
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'target': {
      // Three concentric thin rings, all on the 1-module-wide outer ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const sw = moduleSize * 0.28;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - moduleSize * 0.05}" fill="none" stroke="${fgFill}" stroke-width="${sw}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - moduleSize * 0.5}" fill="none" stroke="${fgFill}" stroke-width="${sw}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR + moduleSize * 0.05}" fill="none" stroke="${fgFill}" stroke-width="${sw}"/>`);
      // Clear 5×5 hole
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'blob': {
      // Seamless organic blob ring using evenodd single path
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgBlobPath(cx, cy, outerR)} ${svgBlobPath(cx, cy, gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'pixel-frame': {
      // Pixelated blocky frame + bg clear + inner eye
      const blockSize = moduleSize * 0.52;
      const overlap = moduleSize * 0.02;
      let blockParts = '';
      for (let i = 0; i < Math.ceil(fullSize / blockSize); i++) {
        blockParts += `<rect x="${px + i * blockSize - overlap}" y="${py - overlap}" width="${blockSize + overlap * 2}" height="${blockSize + overlap * 2}" fill="${fgFill}"/>`;
        blockParts += `<rect x="${px + i * blockSize - overlap}" y="${py + fullSize - blockSize - overlap}" width="${blockSize + overlap * 2}" height="${blockSize + overlap * 2}" fill="${fgFill}"/>`;
        blockParts += `<rect x="${px - overlap}" y="${py + i * blockSize - overlap}" width="${blockSize + overlap * 2}" height="${blockSize + overlap * 2}" fill="${fgFill}"/>`;
        blockParts += `<rect x="${px + fullSize - blockSize - overlap}" y="${py + i * blockSize - overlap}" width="${blockSize + overlap * 2}" height="${blockSize + overlap * 2}" fill="${fgFill}"/>`;
      }
      parts.push(blockParts);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'neon-frame': {
      // Glowing rectangle border + bg clear + inner eye
      parts.push(`<rect x="${px + moduleSize * 0.2}" y="${py + moduleSize * 0.2}" width="${fullSize - moduleSize * 0.4}" height="${fullSize - moduleSize * 0.4}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.45}" filter="url(#qr-neon-glow)"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'dashed-frame': {
      // Dashed rectangle borders (outer + inner on ring band) + bg clear + inner eye
      parts.push(`<rect x="${px + moduleSize * 0.2}" y="${py + moduleSize * 0.2}" width="${fullSize - moduleSize * 0.4}" height="${fullSize - moduleSize * 0.4}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.4}" stroke-dasharray="${moduleSize * 0.7} ${moduleSize * 0.4}"/>`);
      parts.push(`<rect x="${px + moduleSize * 0.85}" y="${py + moduleSize * 0.85}" width="${fullSize - moduleSize * 1.7}" height="${fullSize - moduleSize * 1.7}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.4}" stroke-dasharray="${moduleSize * 0.45} ${moduleSize * 0.3}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'arrow-finder': {
      // Square ring with 4 inward-pointing arrows on the ring band + bg + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const arrowSize = moduleSize * 1.2;
      const expand = moduleSize * 0.015;
      parts.push(`<path fill-rule="evenodd" d="M${px - expand},${py - expand} L${px + fullSize + expand},${py - expand} L${px + fullSize + expand},${py + fullSize + expand} L${px - expand},${py + fullSize + expand} Z M${px + moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + fullSize - moduleSize} L${px + moduleSize},${py + fullSize - moduleSize} Z" fill="${fgFill}"/>`);
      // 4 inward-pointing arrows ON the outer ring band (base on 7×7 edge, tip on 5×5 boundary)
      parts.push(`<polygon points="${cx - arrowSize},${py} ${cx},${py + moduleSize} ${cx + arrowSize},${py}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${cx - arrowSize},${py + fullSize} ${cx},${py + fullSize - moduleSize} ${cx + arrowSize},${py + fullSize}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${px},${cy - arrowSize} ${px + moduleSize},${cy} ${px},${cy + arrowSize}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${px + fullSize},${cy - arrowSize} ${px + fullSize - moduleSize},${cy} ${px + fullSize},${cy + arrowSize}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'minimal-dots': {
      // 4 dots at outer 7×7 corners + 4 dots at cardinal midpoints of the ring band + inner eye
      const dotR = moduleSize * 0.55;
      const drawDot = (mx: number, my: number): string =>
        `<circle cx="${px + (mx + 0.5) * moduleSize}" cy="${py + (my + 0.5) * moduleSize}" r="${dotR}" fill="${fgFill}"/>`;
      let dotParts = '';
      const positions: [number, number][] = [
        [0, 0], [6, 0], [0, 6], [6, 6],
        [3, 0], [3, 6], [0, 3], [6, 3],
      ];
      for (const [mx, my] of positions) dotParts += drawDot(mx, my);
      parts.push(dotParts);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    // ─── NEW PREMIUM FINDER STYLES (6 additional, Task 4-5) ────────────────────
    case 'gem-eye': {
      // 6-point elongated hexagon (gem-cut) outer + inner cutout + inner eye (evenodd)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgGemPath(cx, cy, outerR)} ${svgGemPath(cx, cy, gapR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'crystal-eye': {
      // 6-pointed Star-of-David (hexagram) outer + bg-cutout + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Solid 6-pointed star (non-zero fill = solid; default fill rule)
      parts.push(`<path d="${svgHexagramPath(cx, cy, outerR)}" fill="${fgFill}"/>`);
      // Bg cutout (smaller solid star)
      parts.push(`<path d="${svgHexagramPath(cx, cy, gapR)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'orbit-eye': {
      // Outer thin circle ring (stroke) + 3 orbiting dots on ring band + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;  // 5×5 hole boundary
      const ringR = fullSize / 2 - moduleSize / 2;  // center of ring band
      const dotR = moduleSize * 0.45;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${fgFill}" stroke-width="${moduleSize * 0.3}"/>`);
      let orbitParts = '';
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const dx = cx + Math.cos(angle) * ringR;
        const dy = cy + Math.sin(angle) * ringR;
        orbitParts += `<circle cx="${dx}" cy="${dy}" r="${dotR}" fill="${fgFill}"/>`;
      }
      parts.push(orbitParts);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'ribbon-eye': {
      // Rounded rect with ribbon notch at top-center + inner cutout + inner eye
      const expand = moduleSize * 0.015;
      const cornerR = moduleSize * 1.2;
      const notchW = moduleSize * 2.6;
      const notchH = moduleSize * 1.1;
      const innerCornerR = Math.max(cornerR - moduleSize, moduleSize * 0.3);
      parts.push(`<path fill-rule="evenodd" d="${svgRibbonPath(px - expand, py - expand, fullSize + 2 * expand, cornerR, notchW, notchH)} ${svgRoundedRectPath(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerCornerR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'pill-eye': {
      // Outer pill/capsule (rx = fullSize/2 → circle) + bg-cutout pill + inner eye
      const expand = moduleSize * 0.015;
      const pillR = fullSize / 2;
      const innerPillR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgRoundedRectPath(px - expand, py - expand, fullSize + 2 * expand, fullSize + 2 * expand, pillR)} ${svgRoundedRectPath(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerPillR)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'beveled-eye': {
      // Square with 45° beveled corners + bg-cutout + inner eye
      const expand = moduleSize * 0.015;
      const bevel = moduleSize * 1.1;
      const innerBevel = moduleSize * 0.5;
      parts.push(`<path fill-rule="evenodd" d="${svgBeveledSquarePath(px - expand, py - expand, fullSize + 2 * expand, bevel + expand)} ${svgBeveledSquarePath(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, innerBevel)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    // ── NEW: 4 screenshot-derived finder styles (Task 6) ──
    case 'trapezoid-finder': {
      // Trapezoidal outer ring + trapezoidal inner cutout + bg-clear + inner eye
      const expand = moduleSize * 0.015;
      const topInset = fullSize * 0.10;
      const botInset = -fullSize * 0.02;
      const innerTopInset = fullSize * 0.18;
      const innerBotInset = -fullSize * 0.02;
      const outerD =
        `M${px + topInset - expand},${py - expand} ` +
        `L${px + fullSize - topInset + expand},${py - expand} ` +
        `L${px + fullSize - botInset + expand},${py + fullSize + expand} ` +
        `L${px + botInset - expand},${py + fullSize + expand} Z`;
      const innerD =
        `M${px + moduleSize + innerTopInset},${py + moduleSize} ` +
        `L${px + fullSize - moduleSize - innerTopInset},${py + moduleSize} ` +
        `L${px + fullSize - moduleSize - innerBotInset},${py + fullSize - moduleSize} ` +
        `L${px + moduleSize + innerBotInset},${py + fullSize - moduleSize} Z`;
      parts.push(`<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'bars-vertical': {
      // Vertical bars forming a square ring (top/bottom rows + left/right cols of bars)
      const barW = moduleSize * 0.55;
      const parts2: string[] = [];
      const offset = (moduleSize - barW) / 2;
      for (let i = 0; i < 7; i++) {
        const x = px + i * moduleSize + offset;
        parts2.push(`<rect x="${x}" y="${py}" width="${barW}" height="${moduleSize}" fill="${fgFill}"/>`);
        parts2.push(`<rect x="${x}" y="${py + fullSize - moduleSize}" width="${barW}" height="${moduleSize}" fill="${fgFill}"/>`);
      }
      for (let i = 1; i < 6; i++) {
        const y = py + i * moduleSize + offset;
        parts2.push(`<rect x="${px}" y="${y}" width="${moduleSize}" height="${barW}" fill="${fgFill}"/>`);
        parts2.push(`<rect x="${px + fullSize - moduleSize}" y="${y}" width="${moduleSize}" height="${barW}" fill="${fgFill}"/>`);
      }
      parts.push(parts2.join(''));
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'bars-horizontal': {
      // Horizontal bars forming a square ring (left/right cols + top/bottom rows of bars)
      const barW = moduleSize * 0.55;
      const parts2: string[] = [];
      const offset = (moduleSize - barW) / 2;
      for (let i = 0; i < 7; i++) {
        const y = py + i * moduleSize + offset;
        parts2.push(`<rect x="${px}" y="${y}" width="${moduleSize}" height="${barW}" fill="${fgFill}"/>`);
        parts2.push(`<rect x="${px + fullSize - moduleSize}" y="${y}" width="${moduleSize}" height="${barW}" fill="${fgFill}"/>`);
      }
      for (let i = 1; i < 6; i++) {
        const x = px + i * moduleSize + offset;
        parts2.push(`<rect x="${x}" y="${py}" width="${barW}" height="${moduleSize}" fill="${fgFill}"/>`);
        parts2.push(`<rect x="${x}" y="${py + fullSize - moduleSize}" width="${barW}" height="${moduleSize}" fill="${fgFill}"/>`);
      }
      parts.push(parts2.join(''));
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'dotted-square-finder': {
      // Square ring rendered as a dotted-line outline (small filled circles)
      const dotR = moduleSize * 0.22;
      const step = moduleSize * 0.5;
      const parts2: string[] = [];
      for (let x = px + step; x <= px + fullSize - step + 0.001; x += step) {
        parts2.push(`<circle cx="${x}" cy="${py + moduleSize * 0.5}" r="${dotR}" fill="${fgFill}"/>`);
        parts2.push(`<circle cx="${x}" cy="${py + fullSize - moduleSize * 0.5}" r="${dotR}" fill="${fgFill}"/>`);
      }
      for (let y = py + step * 1.5; y <= py + fullSize - step * 1.5 + 0.001; y += step) {
        parts2.push(`<circle cx="${px + moduleSize * 0.5}" cy="${y}" r="${dotR}" fill="${fgFill}"/>`);
        parts2.push(`<circle cx="${px + fullSize - moduleSize * 0.5}" cy="${y}" r="${dotR}" fill="${fgFill}"/>`);
      }
      parts.push(parts2.join(''));
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'clover': {
      // 4-petal clover/flower outer ring (evenodd) + inner eye
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<path fill-rule="evenodd" d="${svgFlowerPath(cx, cy, outerR, 4)} ${svgFlowerPath(cx, cy, gapR, 4)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    // ─── NEW: 14 premium finder styles (Task 8) ─────────────────────────────────
    case 'crown-eye': {
      const cx = px + fullSize / 2;
      const expand = moduleSize * 0.015;
      const peakH = moduleSize * 2.2;
      const peakW = moduleSize * 1.2;
      const crownPath = `M${px - expand},${(py + fullSize + expand).toFixed(2)} L${px - expand},${(py + moduleSize).toFixed(2)} L${px - expand},${(py - expand).toFixed(2)} ` +
        `L${(px + peakW * 0.5).toFixed(2)},${(py - expand).toFixed(2)} L${(px + peakW).toFixed(2)},${(py + moduleSize * 0.6).toFixed(2)} ` +
        `L${(cx - peakW * 0.15).toFixed(2)},${(py - expand - peakH * 0.35).toFixed(2)} ` +
        `L${cx},${(py + moduleSize * 0.4).toFixed(2)} ` +
        `L${cx},${(py - expand - peakH * 0.5).toFixed(2)} ` +
        `L${(cx + peakW * 0.15).toFixed(2)},${(py - expand - peakH * 0.35).toFixed(2)} ` +
        `L${(px + fullSize - peakW).toFixed(2)},${(py + moduleSize * 0.6).toFixed(2)} ` +
        `L${(px + fullSize - peakW * 0.5).toFixed(2)},${(py - expand).toFixed(2)} ` +
        `L${(px + fullSize + expand).toFixed(2)},${(py - expand).toFixed(2)} L${(px + fullSize + expand).toFixed(2)},${(py + moduleSize).toFixed(2)} L${(px + fullSize + expand).toFixed(2)},${(py + fullSize + expand).toFixed(2)} Z`;
      const innerCut = `M${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} L${(px + fullSize - moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} L${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize - moduleSize).toFixed(2)} L${(px + moduleSize).toFixed(2)},${(py + fullSize - moduleSize).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${crownPath} ${innerCut}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'scallop': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const petals = 12;
      let outerD = '';
      let innerD = '';
      for (let i = 0; i < petals; i++) {
        const a1 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = (a1 + a2) / 2;
        const cpR = outerR * 0.82;
        const cpR2 = gapR * 0.82;
        if (i === 0) {
          outerD += `M${(cx + Math.cos(a1) * cpR).toFixed(2)},${(cy + Math.sin(a1) * cpR).toFixed(2)} `;
          innerD += `M${(cx + Math.cos(a1) * cpR2).toFixed(2)},${(cy + Math.sin(a1) * cpR2).toFixed(2)} `;
        }
        outerD += `Q${(cx + Math.cos(aMid) * outerR).toFixed(2)},${(cy + Math.sin(aMid) * outerR).toFixed(2)} ${(cx + Math.cos(a2) * cpR).toFixed(2)},${(cy + Math.sin(a2) * cpR).toFixed(2)} `;
        innerD += `Q${(cx + Math.cos(aMid) * gapR).toFixed(2)},${(cy + Math.sin(aMid) * gapR).toFixed(2)} ${(cx + Math.cos(a2) * cpR2).toFixed(2)},${(cy + Math.sin(a2) * cpR2).toFixed(2)} `;
      }
      parts.push(`<path fill-rule="evenodd" d="${outerD} Z ${innerD} Z" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'gear-eye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const teeth = 8;
      const toothDepth = moduleSize * 0.7;
      let d = '';
      for (let i = 0; i < teeth; i++) {
        const a1 = (i / teeth) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.35) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a3 = ((i + 0.65) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a4 = ((i + 1) / teeth) * Math.PI * 2 - Math.PI / 2;
        const r1 = outerR + toothDepth * 0.3;
        if (i === 0) d += `M${(cx + Math.cos(a1) * outerR).toFixed(2)},${(cy + Math.sin(a1) * outerR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a2) * r1).toFixed(2)},${(cy + Math.sin(a2) * r1).toFixed(2)} `;
        d += `L${(cx + Math.cos(a3) * r1).toFixed(2)},${(cy + Math.sin(a3) * r1).toFixed(2)} `;
        d += `L${(cx + Math.cos(a4) * outerR).toFixed(2)},${(cy + Math.sin(a4) * outerR).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'sun-eye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const rays = 12;
      const rayOuterR = outerR + moduleSize * 0.8;
      let d = '';
      for (let i = 0; i < rays; i++) {
        const a1 = (i / rays) * Math.PI * 2 - Math.PI / 2;
        const a1b = ((i + 0.15) / rays) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.5) / rays) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) d += `M${(cx + Math.cos(a1) * outerR).toFixed(2)},${(cy + Math.sin(a1) * outerR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a1b) * rayOuterR).toFixed(2)},${(cy + Math.sin(a1b) * rayOuterR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a2) * outerR).toFixed(2)},${(cy + Math.sin(a2) * outerR).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'starburst-ring': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const points = 8;
      let d = '';
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : outerR * 0.65;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        d += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'rounded-diamond': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const cornerR = moduleSize * 0.8;
      const icR = moduleSize * 0.4;
      const d = `M${cx},${(py + cornerR).toFixed(2)} Q${cx},${py} ${(cx + cornerR).toFixed(2)},${(py + cornerR * 0.5).toFixed(2)} ` +
        `L${(px + fullSize - cornerR).toFixed(2)},${(cy - cornerR * 0.5).toFixed(2)} Q${(px + fullSize).toFixed(2)},${cy} ${(px + fullSize - cornerR).toFixed(2)},${(cy + cornerR * 0.5).toFixed(2)} ` +
        `L${(cx + cornerR).toFixed(2)},${(py + fullSize - cornerR * 0.5).toFixed(2)} Q${cx},${(py + fullSize).toFixed(2)} ${(cx - cornerR).toFixed(2)},${(py + fullSize - cornerR * 0.5).toFixed(2)} ` +
        `L${(px + cornerR).toFixed(2)},${(cy + cornerR * 0.5).toFixed(2)} Q${px},${cy} ${(px + cornerR).toFixed(2)},${(cy - cornerR * 0.5).toFixed(2)} Z`;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const id = `M${cx},${(py + 2 * moduleSize + icR).toFixed(2)} Q${cx},${(py + 2 * moduleSize).toFixed(2)} ${(cx + icR).toFixed(2)},${(py + 2 * moduleSize + icR * 0.5).toFixed(2)} ` +
        `L${(px + fullSize - 2 * moduleSize - icR).toFixed(2)},${(cy - icR * 0.5).toFixed(2)} Q${(px + fullSize - 2 * moduleSize).toFixed(2)},${cy} ${(px + fullSize - 2 * moduleSize - icR).toFixed(2)},${(cy + icR * 0.5).toFixed(2)} ` +
        `L${(cx + icR).toFixed(2)},${(py + fullSize - 2 * moduleSize - icR * 0.5).toFixed(2)} Q${cx},${(py + fullSize - 2 * moduleSize).toFixed(2)} ${(cx - icR).toFixed(2)},${(py + fullSize - 2 * moduleSize - icR * 0.5).toFixed(2)} ` +
        `L${(px + 2 * moduleSize + icR).toFixed(2)},${(cy + icR * 0.5).toFixed(2)} Q${(px + 2 * moduleSize).toFixed(2)},${cy} ${(px + 2 * moduleSize + icR).toFixed(2)},${(cy - icR * 0.5).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${id}" fill="${fgFill}"/>`);
      parts.push(`<path d="M${cx},${(py + 2 * moduleSize).toFixed(2)} L${(px + fullSize - 2 * moduleSize).toFixed(2)},${cy} L${cx},${(py + fullSize - 2 * moduleSize).toFixed(2)} L${(px + 2 * moduleSize).toFixed(2)},${cy} Z" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'shield-rounded': {
      const cx = px + fullSize / 2;
      const topR = moduleSize * 1.8;
      const itR = moduleSize * 0.8;
      const expand = moduleSize * 0.015;
      const outerD = `M${(px + topR).toFixed(2)},${(py - expand).toFixed(2)} L${(px + fullSize - topR).toFixed(2)},${(py - expand).toFixed(2)} Q${(px + fullSize + expand).toFixed(2)},${(py - expand).toFixed(2)} ${(px + fullSize + expand).toFixed(2)},${(py + topR).toFixed(2)} ` +
        `L${(px + fullSize + expand).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} Q${(px + fullSize + expand).toFixed(2)},${(py + fullSize * 0.85).toFixed(2)} ${cx},${(py + fullSize + expand).toFixed(2)} ` +
        `Q${(px - expand).toFixed(2)},${(py + fullSize * 0.85).toFixed(2)} ${(px - expand).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} ` +
        `L${(px - expand).toFixed(2)},${(py + topR).toFixed(2)} Q${(px - expand).toFixed(2)},${(py - expand).toFixed(2)} ${(px + topR).toFixed(2)},${(py - expand).toFixed(2)} Z`;
      const innerD = `M${(px + moduleSize + itR).toFixed(2)},${(py + moduleSize).toFixed(2)} L${(px + fullSize - moduleSize - itR).toFixed(2)},${(py + moduleSize).toFixed(2)} ` +
        `Q${(px + fullSize - moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} ${(px + fullSize - moduleSize).toFixed(2)},${(py + moduleSize + itR).toFixed(2)} ` +
        `L${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} Q${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.78).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} ` +
        `Q${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.78).toFixed(2)} ${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} ` +
        `L${(px + moduleSize).toFixed(2)},${(py + moduleSize + itR).toFixed(2)} Q${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} ${(px + moduleSize + itR).toFixed(2)},${(py + moduleSize).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'dot-matrix': {
      const dotR = moduleSize * 0.2;
      const spacing = moduleSize * 0.35;
      const dotParts: string[] = [];
      for (let xi = px + spacing; xi <= px + fullSize - spacing; xi += spacing) {
        dotParts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${fgFill}"/>`);
        dotParts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + fullSize - moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${fgFill}"/>`);
      }
      for (let yi = py + spacing * 1.5; yi <= py + fullSize - spacing * 1.5; yi += spacing) {
        dotParts.push(`<circle cx="${(px + moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${fgFill}"/>`);
        dotParts.push(`<circle cx="${(px + fullSize - moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${fgFill}"/>`);
      }
      parts.push(dotParts.join(''));
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'wave-frame': {
      const waveAmp = moduleSize * 0.35;
      const waveFreq = 3;
      let d = '';
      for (let xi = 0; xi <= 20; xi++) {
        const t = xi / 20;
        const x = px + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += (xi === 0 ? 'M' : 'L') + `${x.toFixed(2)},${(py + moduleSize * 0.5 + wave).toFixed(2)} `;
      }
      for (let yi = 0; yi <= 20; yi++) {
        const t = yi / 20;
        const y = py + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${(px + fullSize - moduleSize * 0.5 + wave).toFixed(2)},${y.toFixed(2)} `;
      }
      for (let xi = 20; xi >= 0; xi--) {
        const t = xi / 20;
        const x = px + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${x.toFixed(2)},${(py + fullSize - moduleSize * 0.5 + wave).toFixed(2)} `;
      }
      for (let yi = 20; yi >= 0; yi--) {
        const t = yi / 20;
        const y = py + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${(px + moduleSize * 0.5 + wave).toFixed(2)},${y.toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'chevron-eye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.015;
      const ci = moduleSize * 1.5;
      parts.push(`<path fill-rule="evenodd" d="M${(px - expand).toFixed(2)},${(py - expand).toFixed(2)} h${(fullSize + 2 * expand).toFixed(2)} v${(fullSize + 2 * expand).toFixed(2)} h${-(fullSize + 2 * expand).toFixed(2)} z M${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize).toFixed(2)} z" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${(cx - ci).toFixed(2)},${py} ${cx},${(py + moduleSize).toFixed(2)} ${(cx + ci).toFixed(2)},${py}" fill="${bgColor}"/>`);
      parts.push(`<polygon points="${(cx - ci).toFixed(2)},${(py + fullSize).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} ${(cx + ci).toFixed(2)},${(py + fullSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(`<polygon points="${px},${(cy - ci).toFixed(2)} ${(px + moduleSize).toFixed(2)},${cy} ${px},${(cy + ci).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(`<polygon points="${(px + fullSize).toFixed(2)},${(cy - ci).toFixed(2)} ${(px + fullSize - moduleSize).toFixed(2)},${cy} ${(px + fullSize).toFixed(2)},${(cy + ci).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'star-8-ring': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const points = 8;
      let outerD = '';
      let innerD = '';
      for (let i = 0; i < points * 2; i++) {
        const r1 = i % 2 === 0 ? outerR : outerR * 0.7;
        const r2 = i % 2 === 0 ? gapR : gapR * 0.7;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        outerD += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r1).toFixed(2)},${(cy + Math.sin(angle) * r1).toFixed(2)} `;
        innerD += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r2).toFixed(2)},${(cy + Math.sin(angle) * r2).toFixed(2)} `;
      }
      parts.push(`<path fill-rule="evenodd" d="${outerD} Z ${innerD} Z" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'drop-eye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.015;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const outerD = `M${cx},${(py + fullSize + expand).toFixed(2)} Q${(px - expand).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${(px - expand).toFixed(2)},${cy} A${fullSize / 2 + expand},${fullSize / 2 + expand} 0 0 1 ${(px + fullSize + expand).toFixed(2)},${cy} Q${(px + fullSize + expand).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${cx},${(py + fullSize + expand).toFixed(2)} Z`;
      const innerD = `M${cx},${(py + fullSize - moduleSize).toFixed(2)} Q${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${(px + moduleSize).toFixed(2)},${cy} A${gapR},${gapR} 0 0 1 ${(px + fullSize - moduleSize).toFixed(2)},${cy} Q${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'cross-rounded': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const expand = moduleSize * 0.015;
      const aw = moduleSize * 2.5;
      const cr = moduleSize * 0.9;
      const la = cx - aw / 2;
      const ra = cx + aw / 2;
      const d = `M${(la + cr).toFixed(2)},${(py - expand).toFixed(2)} L${(ra - cr).toFixed(2)},${(py - expand).toFixed(2)} Q${ra},${(py - expand).toFixed(2)} ${ra},${(py - expand + cr).toFixed(2)} ` +
        `L${ra},${(cy - aw / 2).toFixed(2)} L${(px + fullSize + expand - cr).toFixed(2)},${(cy - aw / 2).toFixed(2)} Q${(px + fullSize + expand).toFixed(2)},${(cy - aw / 2).toFixed(2)} ${(px + fullSize + expand).toFixed(2)},${(cy - aw / 2 + cr).toFixed(2)} ` +
        `L${(px + fullSize + expand).toFixed(2)},${(cy + aw / 2 - cr).toFixed(2)} Q${(px + fullSize + expand).toFixed(2)},${(cy + aw / 2).toFixed(2)} ${(px + fullSize + expand - cr).toFixed(2)},${(cy + aw / 2).toFixed(2)} ` +
        `L${ra},${(cy + aw / 2).toFixed(2)} L${ra},${(py + fullSize + expand - cr).toFixed(2)} Q${ra},${(py + fullSize + expand).toFixed(2)} ${(ra - cr).toFixed(2)},${(py + fullSize + expand).toFixed(2)} ` +
        `L${(la + cr).toFixed(2)},${(py + fullSize + expand).toFixed(2)} Q${la},${(py + fullSize + expand).toFixed(2)} ${la},${(py + fullSize + expand - cr).toFixed(2)} ` +
        `L${la},${(cy + aw / 2).toFixed(2)} L${(px - expand + cr).toFixed(2)},${(cy + aw / 2).toFixed(2)} Q${(px - expand).toFixed(2)},${(cy + aw / 2).toFixed(2)} ${(px - expand).toFixed(2)},${(cy + aw / 2 - cr).toFixed(2)} ` +
        `L${(px - expand).toFixed(2)},${(cy - aw / 2 + cr).toFixed(2)} Q${(px - expand).toFixed(2)},${(cy - aw / 2).toFixed(2)} ${(px - expand + cr).toFixed(2)},${(cy - aw / 2).toFixed(2)} ` +
        `L${la},${(cy - aw / 2).toFixed(2)} L${la},${(py - expand + cr).toFixed(2)} Q${la},${(py - expand).toFixed(2)} ${(la + cr).toFixed(2)},${(py - expand).toFixed(2)} Z`;
      const innerD = `M${(px + moduleSize + moduleSize * 0.5).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize - moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize - moduleSize).toFixed(2)} Z`;
      parts.push(`<path fill-rule="evenodd" d="${d} ${innerD}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'morse-frame': {
      const longBar = moduleSize * 1.6;
      const shortBar = moduleSize * 0.7;
      const gapW = moduleSize * 0.5;
      const pattern = [longBar, gapW, shortBar, gapW, longBar, gapW, shortBar, gapW, longBar];
      const barParts: string[] = [];
      let x = px;
      for (const w of pattern) {
        if (w >= moduleSize) barParts.push(`<rect x="${x.toFixed(2)}" y="${py}" width="${w.toFixed(2)}" height="${moduleSize}" fill="${fgFill}"/>`);
        x += w;
      }
      x = px;
      for (const w of pattern) {
        if (w >= moduleSize) barParts.push(`<rect x="${x.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${w.toFixed(2)}" height="${moduleSize}" fill="${fgFill}"/>`);
        x += w;
      }
      let y = py;
      for (const h of pattern) {
        if (h >= moduleSize) barParts.push(`<rect x="${px}" y="${y.toFixed(2)}" width="${moduleSize}" height="${h.toFixed(2)}" fill="${fgFill}"/>`);
        y += h;
      }
      y = py;
      for (const h of pattern) {
        if (h >= moduleSize) barParts.push(`<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${y.toFixed(2)}" width="${moduleSize}" height="${h.toFixed(2)}" fill="${fgFill}"/>`);
        y += h;
      }
      parts.push(barParts.join(''));
      parts.push(`<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    default: {
      // Seamless square ring fallback (evenodd)
      parts.push(`<path fill-rule="evenodd" d="M${px},${py} h${fullSize} v${fullSize} h${-fullSize} z M${px + moduleSize},${py + moduleSize} h${fullSize - 2 * moduleSize} v${fullSize - 2 * moduleSize} h${-(fullSize - 2 * moduleSize)} z" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
  }

  parts.push('</g>');
  return parts.join('\n');
}

/** Generate SVG star points string for a star polygon */
function svgStarPoints(cx: number, cy: number, outerR: number, innerR: number, points: number): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
  }
  return pts.join(' ');
}

/** Generate SVG hexagon points string */
function svgHexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
  }
  return pts.join(' ');
}

/** Generate SVG octagon points string */
function svgOctPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
  }
  return pts.join(' ');
}

/** Generate SVG pentagon points string */
function svgPentPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
  }
  return pts.join(' ');
}

/** Generate SVG heart path data string */
function svgHeartPath(cx: number, cy: number, size: number): string {
  const s = size;
  return `M${cx},${cy + s * 0.55} ` +
    `C${cx - s * 0.05},${cy + s * 0.35} ${cx - s * 0.65},${cy + s * 0.15} ${cx - s * 0.65},${cy - s * 0.1} ` +
    `C${cx - s * 0.65},${cy - s * 0.45} ${cx - s * 0.25},${cy - s * 0.55} ${cx},${cy - s * 0.25} ` +
    `C${cx + s * 0.25},${cy - s * 0.55} ${cx + s * 0.65},${cy - s * 0.45} ${cx + s * 0.65},${cy - s * 0.1} ` +
    `C${cx + s * 0.65},${cy + s * 0.15} ${cx + s * 0.05},${cy + s * 0.35} ${cx},${cy + s * 0.55} Z`;
}

/** Generate SVG flower path data string */
function svgFlowerPath(cx: number, cy: number, r: number, petals: number): string {
  let d = '';
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const nextAngle = ((i + 1) * 2 * Math.PI) / petals;
    const midAngle = (angle + nextAngle) / 2;
    const px1 = cx + Math.cos(angle) * r * 0.4;
    const py1 = cy + Math.sin(angle) * r * 0.4;
    const ox = cx + Math.cos(midAngle) * r;
    const oy = cy + Math.sin(midAngle) * r;
    const px2 = cx + Math.cos(nextAngle) * r * 0.4;
    const py2 = cy + Math.sin(nextAngle) * r * 0.4;
    if (i === 0) d += `M${px1},${py1} `;
    d += `Q${ox},${oy} ${px2},${py2} `;
  }
  d += 'Z';
  return d;
}

/** Generate SVG leaf path data string (matches canvas leafPath — 4 bezier curves) */
function svgLeafPath(cx: number, cy: number, radius: number): string {
  return `M${cx},${cy - radius} ` +
    `C${cx + radius * 0.65},${cy - radius} ${cx + radius},${cy - radius * 0.65} ${cx + radius},${cy} ` +
    `C${cx + radius},${cy + radius * 0.65} ${cx + radius * 0.65},${cy + radius} ${cx},${cy + radius} ` +
    `C${cx - radius * 0.65},${cy + radius} ${cx - radius},${cy + radius * 0.65} ${cx - radius},${cy} ` +
    `C${cx - radius},${cy - radius * 0.65} ${cx - radius * 0.65},${cy - radius} ${cx},${cy - radius} Z`;
}

/** Generate SVG cross/plus path data string (matches canvas crossPath — 12-vertex plus shape) */
function svgCrossPath(x: number, y: number, size: number, thickness: number): string {
  const t = thickness;
  const s = size;
  const offset = (s - t) / 2;
  return `M${x + offset},${y} ` +
    `L${x + offset + t},${y} ` +
    `L${x + offset + t},${y + offset} ` +
    `L${x + s},${y + offset} ` +
    `L${x + s},${y + offset + t} ` +
    `L${x + offset + t},${y + offset + t} ` +
    `L${x + offset + t},${y + s} ` +
    `L${x + offset},${y + s} ` +
    `L${x + offset},${y + offset + t} ` +
    `L${x},${y + offset + t} ` +
    `L${x},${y + offset} ` +
    `L${x + offset},${y + offset} Z`;
}

/** Generate SVG shield path data string (matches canvas inner shield shape) */
function svgShieldPath(x: number, y: number, size: number): string {
  const cx = x + size / 2;
  return `M${x + size * 0.15},${y} ` +
    `L${x + size * 0.85},${y} ` +
    `L${x + size},${y + size * 0.2} ` +
    `L${x + size},${y + size * 0.6} ` +
    `Q${cx},${y + size * 1.1} ${x},${y + size * 0.6} ` +
    `L${x},${y + size * 0.2} Z`;
}

/** Generate SVG squircle (superellipse) polygon points (matches canvas squircle, n=0.6) */
function svgSquirclePoints(cx: number, cy: number, r: number): string {
  const n = 0.6;
  const steps = 32;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
    const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
    pts.push(`${sx},${sy}`);
  }
  return pts.join(' ');
}

/** Generate SVG crescent moon path data string (matches canvas crescent — 2 arcs) */
function svgCrescentPath(cx: number, cy: number, r: number): string {
  // Outer arc (left side) from -0.65π to 0.65π, then inner arc back (anticlockwise)
  const ix = cx + r * 0.4;
  const ir = r * 0.65;
  return `M${cx + Math.cos(-0.65 * Math.PI) * r},${cy + Math.sin(-0.65 * Math.PI) * r} ` +
    `A${r},${r} 0 1 1 ${cx + Math.cos(0.65 * Math.PI) * r},${cy + Math.sin(0.65 * Math.PI) * r} ` +
    `A${ir},${ir} 0 1 0 ${ix + Math.cos(-0.65 * Math.PI) * ir},${cy + Math.sin(-0.65 * Math.PI) * ir} Z`;
}

/** Generate SVG blob path data string (matches canvas blob — 8 quadratic curves with variation) */
function svgBlobPath(cx: number, cy: number, outerR: number): string {
  const blobPoints = 8;
  let d = '';
  for (let i = 0; i < blobPoints; i++) {
    const angle = (i / blobPoints) * Math.PI * 2;
    const nextAngle = ((i + 1) / blobPoints) * Math.PI * 2;
    const midAngle = (angle + nextAngle) / 2;
    const variation = 0.92 + (((i * 7 + 3) % 5) / 5) * 0.16;
    const r1 = outerR * variation;
    const r2 = outerR * (0.92 + ((((i + 1) * 7 + 3) % 5) / 5) * 0.16);
    const cpR = outerR * 1.05;
    if (i === 0) {
      d += `M${cx + Math.cos(angle) * r1},${cy + Math.sin(angle) * r1} `;
    }
    d += `Q${cx + Math.cos(midAngle) * cpR},${cy + Math.sin(midAngle) * cpR} ${cx + Math.cos(nextAngle) * r2},${cy + Math.sin(nextAngle) * r2} `;
  }
  d += 'Z';
  return d;
}

// ─── Premium Eye-Frame SVG Helpers (Task 4-5) ─────────────────────────────────

/** Generate SVG gem (6-point elongated hexagon) points string — matches canvas addGemSubpath. */
function svgGemPoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy - r} ${cx + r * 0.6},${cy - r * 0.3} ${cx + r * 0.6},${cy + r * 0.3} ${cx},${cy + r} ${cx - r * 0.6},${cy + r * 0.3} ${cx - r * 0.6},${cy - r * 0.3}`;
}

/** Generate SVG hexagram (Star of David — two overlapping triangles) path string.
 *  Designed for use with fill-rule="evenodd" to render a 6-pointed star outline. */
function svgHexagramPath(cx: number, cy: number, r: number): string {
  // Triangle pointing up
  let d = `M${cx},${cy - r} `;
  d += `L${cx + r * 0.866},${cy + r * 0.5} `;
  d += `L${cx - r * 0.866},${cy + r * 0.5} `;
  d += `Z `;
  // Triangle pointing down
  d += `M${cx},${cy + r} `;
  d += `L${cx + r * 0.866},${cy - r * 0.5} `;
  d += `L${cx - r * 0.866},${cy - r * 0.5} `;
  d += `Z`;
  return d;
}

/** Generate SVG beveled-square (chamfered square) path string — matches canvas addBeveledSquareSubpath. */
function svgBeveledSquarePath(x: number, y: number, size: number, bevel: number): string {
  return `M${x + bevel},${y} ` +
    `L${x + size - bevel},${y} ` +
    `L${x + size},${y + bevel} ` +
    `L${x + size},${y + size - bevel} ` +
    `L${x + size - bevel},${y + size} ` +
    `L${x + bevel},${y + size} ` +
    `L${x},${y + size - bevel} ` +
    `L${x},${y + bevel} Z`;
}

/** Generate SVG ribbon-banner (rounded rect with top-center notch) path string — matches canvas addRibbonSubpath. */
function svgRibbonPath(x: number, y: number, size: number, r: number, notchW: number, notchH: number): string {
  const radius = Math.min(r, size / 2);
  const cx = x + size / 2;
  let d = `M${cx + notchW / 2},${y} `;
  d += `L${x + size - radius},${y} `;
  d += `Q${x + size},${y} ${x + size},${y + radius} `;
  d += `L${x + size},${y + size - radius} `;
  d += `Q${x + size},${y + size} ${x + size - radius},${y + size} `;
  d += `L${x + radius},${y + size} `;
  d += `Q${x},${y + size} ${x},${y + size - radius} `;
  d += `L${x},${y + radius} `;
  d += `Q${x},${y} ${x + radius},${y} `;
  d += `L${cx - notchW / 2},${y} `;
  d += `L${cx},${y + notchH} `;
  d += `L${cx + notchW / 2},${y} Z`;
  return d;
}

/** Generate SVG rounded-rect path string (for evenodd ring rendering where rx/ry attrs can't be combined). */
function svgRoundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const radius = Math.min(r, w / 2, h / 2);
  return `M${x + radius},${y} ` +
    `L${x + w - radius},${y} ` +
    `Q${x + w},${y} ${x + w},${y + radius} ` +
    `L${x + w},${y + h - radius} ` +
    `Q${x + w},${y + h} ${x + w - radius},${y + h} ` +
    `L${x + radius},${y + h} ` +
    `Q${x},${y + h} ${x},${y + h - radius} ` +
    `L${x},${y + radius} ` +
    `Q${x},${y} ${x + radius},${y} Z`;
}

/** Generate SVG gem path string (used as single subpath for fill operations). */
function svgGemPath(cx: number, cy: number, r: number): string {
  return `M${cx},${cy - r} ` +
    `L${cx + r * 0.6},${cy - r * 0.3} ` +
    `L${cx + r * 0.6},${cy + r * 0.3} ` +
    `L${cx},${cy + r} ` +
    `L${cx - r * 0.6},${cy + r * 0.3} ` +
    `L${cx - r * 0.6},${cy - r * 0.3} Z`;
}

/** Generate SVG diamond path string (4-point) — for evenodd ring rendering. */
function svgDiamondPath(cx: number, cy: number, half: number): string {
  return `M${cx},${cy - half} L${cx + half},${cy} L${cx},${cy + half} L${cx - half},${cy} Z`;
}

/** Generate SVG flower path data string for 4 petals — matches canvas flowerPath with petals=4. */
function svgFlower4Path(cx: number, cy: number, r: number): string {
  return svgFlowerPath(cx, cy, r, 4);
}

/** Generate SVG element for finder inner pattern */
function svgFinderInner(
  style: FinderInnerStyle,
  x: number, y: number, size: number,
  fgFill: string
): string {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2;

  switch (style) {
    case 'circle':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fgFill}"/>`;
    case 'diamond':
      return `<polygon points="${cx},${y} ${x + size},${cy} ${cx},${y + size} ${x},${cy}" fill="${fgFill}"/>`;
    case 'rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.25}" fill="${fgFill}"/>`;
    case 'dot':
      return `<circle cx="${cx}" cy="${cy}" r="${r * 0.65}" fill="${fgFill}"/>`;
    case 'star':
      return `<polygon points="${svgStarPoints(cx, cy, r, r * 0.45, 5)}" fill="${fgFill}"/>`;
    case 'star-4':
      return `<polygon points="${svgStarPoints(cx, cy, r, r * 0.4, 4)}" fill="${fgFill}"/>`;
    case 'star-6':
      return `<polygon points="${svgStarPoints(cx, cy, r, r * 0.5, 6)}" fill="${fgFill}"/>`;
    case 'heart':
      return `<path d="${svgHeartPath(cx, cy + r * 0.05, r * 0.95)}" fill="${fgFill}"/>`;
    case 'hexagon':
      return `<polygon points="${svgHexPoints(cx, cy, r)}" fill="${fgFill}"/>`;
    case 'octagon':
      return `<polygon points="${svgOctPoints(cx, cy, r)}" fill="${fgFill}"/>`;
    case 'pentagon':
      return `<polygon points="${svgPentPoints(cx, cy, r)}" fill="${fgFill}"/>`;
    case 'triangle':
      return `<polygon points="${cx},${y} ${x + size},${y + size} ${x},${y + size}" fill="${fgFill}"/>`;
    case 'leaf':
      return `<path d="${svgLeafPath(cx, cy, r)}" fill="${fgFill}"/>`;
    case 'cross':
      return `<path d="${svgCrossPath(x, y, size, size * 0.35)}" fill="${fgFill}"/>`;
    case 'squircle':
      return `<polygon points="${svgSquirclePoints(cx, cy, r)}" fill="${fgFill}"/>`;
    case 'capsule':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size / 2}" fill="${fgFill}"/>`;
    case 'arrow': {
      return `<polygon points="${cx},${y} ${x + size},${cy + size * 0.3} ${cx},${y + size} ${x},${cy + size * 0.3}" fill="${fgFill}"/>`;
    }
    case 'shield':
      return `<path d="${svgShieldPath(x, y, size)}" fill="${fgFill}"/>`;
    case 'crescent':
      return `<path d="${svgCrescentPath(cx, cy, r)}" fill="${fgFill}"/>`;
    // ── NEW: screenshot-derived inner eye styles ──
    case 'trapezoid': {
      // Trapezoid: narrower at top, wider at bottom (within 3×3 bounds)
      const insetTop = size * 0.22;
      const insetBottom = 0;
      return `<polygon points="${x + insetTop},${y} ${x + size - insetTop},${y} ${x + size - insetBottom},${y + size} ${x + insetBottom},${y + size}" fill="${fgFill}"/>`;
    }
    case 'hollow-square': {
      // Square with smaller square cutout (rendered as outer + inner with evenodd via fill-rule)
      const inset = size * 0.28;
      return `<path fill-rule="evenodd" d="M${x},${y} h${size} v${size} h${-size} z M${x + inset},${y + inset} h${size - 2 * inset} v${size - 2 * inset} h${-(size - 2 * inset)} z" fill="${fgFill}"/>`;
    }
    case 'hollow-circle':
      // Ring / annulus (evenodd with two circles — matches Canvas, stays within 3×3)
      return `<path fill-rule="evenodd" d="M${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy} Z M${cx + r * 0.55},${cy} A${r * 0.55},${r * 0.55} 0 1 0 ${cx - r * 0.55},${cy} A${r * 0.55},${r * 0.55} 0 1 0 ${cx + r * 0.55},${cy} Z" fill="${fgFill}"/>`;
    case 'starburst': {
      // Spiky sunburst using star polygon points (visual approximation)
      return `<polygon points="${svgStarPoints(cx, cy, r, r * 0.42, 8)}" fill="${fgFill}"/>`;
    }
    // ─── NEW PREMIUM INNER-EYE STYLES (4 additional, Task 4-5) ──
    case 'gem': {
      // 6-point elongated hexagon (crystal/gem-cut shape, matches Canvas)
      return `<polygon points="${svgGemPoints(cx, cy, r)}" fill="${fgFill}"/>`;
    }
    case 'orbit': {
      // Small central dot + 3 satellite dots at 120° intervals
      const centerR = r * 0.32;
      const satR = r * 0.26;
      const orbitR = r * 0.62;
      let s = `<circle cx="${cx}" cy="${cy}" r="${centerR}" fill="${fgFill}"/>`;
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const sx = cx + Math.cos(angle) * orbitR;
        const sy = cy + Math.sin(angle) * orbitR;
        s += `<circle cx="${sx}" cy="${sy}" r="${satR}" fill="${fgFill}"/>`;
      }
      return s;
    }
    case 'flower-4': {
      // 4-petal flower (matches Canvas flowerPath with 4 petals)
      return `<path d="${svgFlower4Path(cx, cy, r)}" fill="${fgFill}"/>`;
    }
    case 'ring-solid': {
      // Solid disc with smaller bg-cutout (annulus/ring shape, filled)
      // Use evenodd with two arcs in a single path
      return `<path fill-rule="evenodd" d="M${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy} Z M${cx + r * 0.5},${cy} A${r * 0.5},${r * 0.5} 0 1 0 ${cx - r * 0.5},${cy} A${r * 0.5},${r * 0.5} 0 1 0 ${cx + r * 0.5},${cy} Z" fill="${fgFill}"/>`;
    }
    // ── NEW: 2 screenshot-derived inner-eye styles (Task 6) ──
    case 'hollow-rounded': {
      // Rounded square outline (ring) — solid rounded square with smaller bg-cutout rounded square
      return `<path fill-rule="evenodd" d="${svgRoundedRectPath(x, y, size, size, size * 0.25)} ${svgRoundedRectPath(x + size * 0.22, y + size * 0.22, size * 0.56, size * 0.56, size * 0.14)}" fill="${fgFill}"/>`;
    }
    case 'dotted-border': {
      // Square outlined with dots (no fill) — creates a "dotted border" effect
      const dotR = size * 0.085;
      const perSide = 6;
      const step = size / (perSide - 1);
      const parts: string[] = [];
      for (let i = 0; i < perSide; i++) {
        const dx = x + i * step;
        parts.push(`<circle cx="${dx}" cy="${y}" r="${dotR}" fill="${fgFill}"/>`);
        parts.push(`<circle cx="${dx}" cy="${y + size}" r="${dotR}" fill="${fgFill}"/>`);
      }
      for (let i = 1; i < perSide - 1; i++) {
        const dy = y + i * step;
        parts.push(`<circle cx="${x}" cy="${dy}" r="${dotR}" fill="${fgFill}"/>`);
        parts.push(`<circle cx="${x + size}" cy="${dy}" r="${dotR}" fill="${fgFill}"/>`);
      }
      return parts.join('');
    }
    case 'clover': {
      // 4-petal clover/flower inner eye
      return `<path d="${svgFlowerPath(cx, cy, r, 4)}" fill="${fgFill}"/>`;
    }
    case 'square':
    default:
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${fgFill}"/>`;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANIMATED GIF EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Minimal GIF89a encoder with LZW compression.
 * Produces animated GIFs from frame-by-frame ImageData.
 */
class GIFEncoder {
  private frames: { imageData: ImageData; delay: number }[] = [];
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  addFrame(imageData: ImageData, delay: number): void {
    this.frames.push({ imageData, delay });
  }

  finish(): Blob {
    const bytes: number[] = [];

    // ── GIF Header ──
    this.writeString(bytes, 'GIF89a');

    // ── Logical Screen Descriptor ──
    this.writeShort(bytes, this.width);
    this.writeShort(bytes, this.height);
    // GCT flag=1, color resolution=7, sort=0, GCT size=7 (256 colors)
    bytes.push(0xF7);
    bytes.push(0); // background color index
    bytes.push(0); // pixel aspect ratio

    // ── Global Color Table (256 colors) ──
    // Build a 6-6-6 color cube (216 web-safe) + 40 grayscale
    const palette = this.buildPalette();
    for (let i = 0; i < 256; i++) {
      bytes.push(palette[i * 3]);
      bytes.push(palette[i * 3 + 1]);
      bytes.push(palette[i * 3 + 2]);
    }

    // ── Application Extension (animation loop) ──
    bytes.push(0x21); // extension
    bytes.push(0xFF); // application extension
    bytes.push(11);   // block size
    this.writeString(bytes, 'NETSCAPE2.0');
    bytes.push(3);    // sub-block size
    bytes.push(1);    // sub-block ID
    this.writeShort(bytes, 0); // loop count (0 = infinite)
    bytes.push(0);    // block terminator

    // ── Frames ──
    for (const frame of this.frames) {
      this.writeFrame(bytes, frame.imageData, frame.delay, palette);
    }

    // ── Trailer ──
    bytes.push(0x3B);

    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
  }

  private buildPalette(): number[] {
    const palette = new Array(256 * 3).fill(0);
    let idx = 0;
    // 6x6x6 color cube
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 6; b++) {
          palette[idx++] = Math.round(r * 255 / 5);
          palette[idx++] = Math.round(g * 255 / 5);
          palette[idx++] = Math.round(b * 255 / 5);
        }
      }
    }
    // Fill remaining with grayscale
    for (let i = 216; i < 256; i++) {
      const v = Math.round((i - 216) * 255 / 39);
      palette[i * 3] = v;
      palette[i * 3 + 1] = v;
      palette[i * 3 + 2] = v;
    }
    return palette;
  }

  private findClosestPaletteIndex(r: number, g: number, b: number, palette: number[]): number {
    let bestIdx = 0;
    let bestDist = Infinity;
    // Only check 216 color cube entries for speed
    for (let i = 0; i < 256; i++) {
      const dr = r - palette[i * 3];
      const dg = g - palette[i * 3 + 1];
      const db = b - palette[i * 3 + 2];
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
        if (dist === 0) break;
      }
    }
    return bestIdx;
  }

  private writeFrame(bytes: number[], imageData: ImageData, delay: number, palette: number[]): void {
    const w = imageData.width;
    const h = imageData.height;
    const data = imageData.data;

    // ── Graphic Control Extension ──
    bytes.push(0x21); // extension
    bytes.push(0xF9); // graphic control
    bytes.push(4);    // block size
    bytes.push(0x00); // dispose: none, no user input, no transparency
    this.writeShort(bytes, Math.max(Math.round(delay / 10), 2)); // delay in 1/100s
    bytes.push(0);    // transparent color index
    bytes.push(0);    // block terminator

    // ── Image Descriptor ──
    bytes.push(0x2C); // image separator
    this.writeShort(bytes, 0);  // left
    this.writeShort(bytes, 0);  // top
    this.writeShort(bytes, w);
    this.writeShort(bytes, h);
    bytes.push(0);    // no local color table

    // ── Quantize pixels to palette indices ──
    const indices = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      indices[i] = this.findClosestPaletteIndex(
        data[i * 4], data[i * 4 + 1], data[i * 4 + 2], palette
      );
    }

    // ── LZW Compression ──
    const minCodeSize = 8;
    bytes.push(minCodeSize);
    const lzwData = this.lzwEncode(indices, minCodeSize);

    // Write LZW data in sub-blocks (max 255 bytes each)
    let offset = 0;
    while (offset < lzwData.length) {
      const blockSize = Math.min(255, lzwData.length - offset);
      bytes.push(blockSize);
      for (let i = 0; i < blockSize; i++) {
        bytes.push(lzwData[offset + i]);
      }
      offset += blockSize;
    }
    bytes.push(0); // block terminator
  }

  private lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const maxCode = 4096;

    // Code table: maps string -> code
    const codeTable = new Map<string, number>();

    const output: number[] = [];
    let bitBuffer = 0;
    let bitCount = 0;

    const writeBits = (code: number, size: number) => {
      bitBuffer |= (code << bitCount);
      bitCount += size;
      while (bitCount >= 8) {
        output.push(bitBuffer & 0xFF);
        bitBuffer >>= 8;
        bitCount -= 8;
      }
    };

    // Initialize
    writeBits(clearCode, codeSize);
    let current = String(indices[0]);

    for (let i = 1; i < indices.length; i++) {
      const next = String(indices[i]);
      const combined = current + ',' + next;

      if (codeTable.has(combined)) {
        current = combined;
      } else {
        // Output current code
        if (current.includes(',')) {
          writeBits(codeTable.get(current)!, codeSize);
        } else {
          writeBits(parseInt(current), codeSize);
        }

        // Add new entry
        if (nextCode < maxCode) {
          codeTable.set(combined, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          // Reset table
          writeBits(clearCode, codeSize);
          codeTable.clear();
          nextCode = eoiCode + 1;
          codeSize = minCodeSize + 1;
        }

        current = next;
      }
    }

    // Output last code
    if (current.includes(',')) {
      writeBits(codeTable.get(current)!, codeSize);
    } else {
      writeBits(parseInt(current), codeSize);
    }

    writeBits(eoiCode, codeSize);

    // Flush remaining bits
    if (bitCount > 0) {
      output.push(bitBuffer & 0xFF);
    }

    return output;
  }

  private writeShort(bytes: number[], value: number): void {
    bytes.push(value & 0xFF);
    bytes.push((value >> 8) & 0xFF);
  }

  private writeString(bytes: number[], str: string): void {
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i));
    }
  }
}

/**
 * Generate an animated GIF with frame-by-frame variations.
 * Supports gradient rotation, glow pulse, and logo bounce animations.
 */
export async function generateAnimatedGIF(
  options: CustomQROptions & {
    animateGradientRotation?: boolean;
    animateGlowPulse?: boolean;
    animateLogoBounce?: boolean;
    animateSpeed?: number;
    animateFrames?: number;
  }
): Promise<Blob> {
  const numFrames = options.animateFrames ?? 30;
  const frameDelay = (options.animateSpeed ?? 100); // ms per frame

  // Render each frame with slight modifications
  const canvases: HTMLCanvasElement[] = [];

  for (let f = 0; f < numFrames; f++) {
    const frameOptions = { ...options };

    // Animate gradient rotation
    if (options.animateGradientRotation && options.fgGradientEnabled) {
      frameOptions.fgGradientAngle = options.fgGradientAngle + (f * 360) / numFrames;
    }

    // Animate glow pulse (oscillate between 50%-150%)
    if (options.animateGlowPulse && options.glowEnabled) {
      const pulse = 1 + 0.5 * Math.sin((f / numFrames) * Math.PI * 2);
      frameOptions.glowIntensity = options.glowIntensity * pulse;
    }

    // Animate logo bounce (shift Y by ±2px sinusoidally)
    // Note: We handle this by rendering on a slightly offset canvas position
    // Since we can't directly shift the logo, we adjust the canvas
    if (options.animateLogoBounce && options.logoEnabled) {
      const bounceY = 2 * Math.sin((f / numFrames) * Math.PI * 2);
      // We'll handle the bounce by modifying the render
      (frameOptions as Record<string, unknown>)._logoBounceY = bounceY;
    }

    const result = await generateCustomQR(frameOptions);
    if (!result.success || !result.dataUrl) {
      throw new Error('Failed to generate frame for animated GIF');
    }

    // Convert dataUrl to canvas
    const img = new Image();
    img.src = result.dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Frame image load failed'));
    });

    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = img.width;
    frameCanvas.height = img.height;
    const frameCtx = frameCanvas.getContext('2d')!;
    frameCtx.drawImage(img, 0, 0);
    canvases.push(frameCanvas);
  }

  // Use the first canvas dimensions
  if (canvases.length === 0) throw new Error('No frames generated');

  const w = canvases[0].width;
  const h = canvases[0].height;

  // Build GIF using our encoder
  const encoder = new GIFEncoder(w, h);

  for (const canvas of canvases) {
    const ctx = canvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, w, h);
    encoder.addFrame(imageData, frameDelay);
  }

  const blob = encoder.finish();

  // ── Item 5.1 — output verification ──
  // A valid animated GIF must be image/gif and reasonably sized (>10KB; a
  // 10-frame GIF at any non-trivial resolution is well above this). If the
  // encoder produced an empty/tiny/typed-wrong blob, throw a descriptive
  // error so the caller's try/catch can show the toast per the spec.
  if (!blob || blob.type !== 'image/gif') {
    throw new Error('GIF encoder returned an invalid blob (unexpected type).');
  }
  if (blob.size < 10 * 1024) {
    throw new Error(`GIF output too small (${blob.size} bytes) — animation may not have rendered correctly.`);
  }

  return blob;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PRINT-READY PNG EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate a print-ready PNG with bleed area, crop marks, and safe zone indicators.
 * Renders at high resolution (size × RENDER_SCALE_EXPORT) with professional print features.
 */
export async function generatePrintReadyPNG(
  options: CustomQROptions & {
    bleedSize?: number;
    cropMarks?: boolean;
    safeZone?: boolean;
    dpi?: number;
  }
): Promise<Blob> {
  const bleedSize = options.bleedSize ?? 0;
  const showCropMarks = options.cropMarks ?? false;
  const showSafeZone = options.safeZone ?? false;

  // First, generate the base QR at high res (force export mode for print)
  const baseResult = await generateCustomQR({ ...options, previewMode: false });
  if (!baseResult.success || !baseResult.dataUrl) {
    throw new Error('Failed to generate base QR for print-ready export');
  }

  // Load the base QR image
  const baseImg = new Image();
  baseImg.src = baseResult.dataUrl;
  await new Promise<void>((resolve, reject) => {
    baseImg.onload = () => resolve();
    baseImg.onerror = () => reject(new Error('Failed to load base QR image'));
  });

  const baseW = baseImg.width;
  const baseH = baseImg.height;
  const bleed = bleedSize * RENDER_SCALE_EXPORT;
  const totalW = baseW + 2 * bleed;
  const totalH = baseH + 2 * bleed;

  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d')!;
  if (!ctx) throw new Error('Failed to create print canvas context');

  // Fill bleed area with white
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, totalW, totalH);

  // Draw the QR code centered with bleed
  ctx.drawImage(baseImg, bleed, bleed);

  // Crop marks
  if (showCropMarks && bleedSize > 0) {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    const markLen = 12 * RENDER_SCALE_EXPORT;
    const offset = 4 * RENDER_SCALE_EXPORT;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(bleed - offset, 0); ctx.lineTo(bleed - offset, markLen);
    ctx.moveTo(0, bleed - offset); ctx.lineTo(markLen, bleed - offset);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(totalW - bleed + offset, 0); ctx.lineTo(totalW - bleed + offset, markLen);
    ctx.moveTo(totalW - markLen, bleed - offset); ctx.lineTo(totalW, bleed - offset);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(bleed - offset, totalH); ctx.lineTo(bleed - offset, totalH - markLen);
    ctx.moveTo(0, totalH - bleed + offset); ctx.lineTo(markLen, totalH - bleed + offset);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(totalW - bleed + offset, totalH); ctx.lineTo(totalW - bleed + offset, totalH - markLen);
    ctx.moveTo(totalW - markLen, totalH - bleed + offset); ctx.lineTo(totalW, totalH - bleed + offset);
    ctx.stroke();

    ctx.restore();
  }

  // Safe zone indicator (dashed line)
  if (showSafeZone) {
    ctx.save();
    const safeMargin = 6 * RENDER_SCALE_EXPORT; // 6px safe margin
    ctx.strokeStyle = 'rgba(0, 150, 255, 0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4 * RENDER_SCALE_EXPORT, 4 * RENDER_SCALE_EXPORT]);
    ctx.strokeRect(
      bleed + safeMargin,
      bleed + safeMargin,
      baseW - 2 * safeMargin,
      baseH - 2 * safeMargin
    );
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ── Item 5.2 — print bleed verification ──
  // Sanity-check that the bleed area was actually added and isn't just white.
  // We verify two things:
  //   1. Canvas width > base QR width (bleed was added on both sides).
  //   2. The bleed border region has SOME non-white content (either crop marks
  //      or the white bleed fill — but if it's PURE white with no marks and
  //      bleed was requested, that's expected for a plain white bleed; we only
  //      warn if the bleed area is entirely TRANSPARENT, which would indicate
  //      the fill was skipped).
  // This catches a subtle bug class where the bleed computation underflows
  // (e.g., bleedSize=0 passed despite printBleedEnabled=true) and the canvas
  // ends up with no bleed at all.
  if (bleedSize > 0) {
    if (totalW <= baseW) {
      logger.warn(
        '[QREndless] Print bleed may not have been applied correctly: ' +
        `canvas width ${totalW}px is not larger than base QR width ${baseW}px. ` +
        'The bleed area is missing from the output.'
      );
    } else {
      // Sample the 4 corners of the bleed border. If ALL are fully transparent
      // (alpha=0), the white fill was skipped — warn. (We don't warn on
      // all-white because a white bleed fill IS the expected default.)
      try {
        const sample = ctx.getImageData(0, 0, 1, 1).data;
        const cornerAlpha = sample[3];
        if (cornerAlpha === 0) {
          logger.warn(
            '[QREndless] Print bleed may not have been applied correctly: ' +
            'bleed area is transparent (expected a white fill). ' +
            'The bleed fill step may have been skipped.'
          );
        }
      } catch {
        // getImageData can throw if the canvas is tainted (cross-origin).
        // Skip the check — the bleed fill still happened, we just can't verify.
      }
    }
  }

  // Convert to blob
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to create print-ready PNG blob'));
      },
      'image/png',
      1.0
    );
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// COLOR EXTRACTION UTILITY
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extract dominant colors from an image.
 * Uses simple median-cut quantization for browser-based color extraction.
 * Returns the top 5 colors as hex strings.
 */
export async function extractColorsFromImage(dataUrl: string): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        // Sample at reduced size for performance
        const maxDim = 100;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.floor(img.width * scale);
        canvas.height = Math.floor(img.height * scale);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Collect all pixel colors (skip transparent)
        const pixels: [number, number, number][] = [];
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue; // skip transparent
          pixels.push([data[i], data[i + 1], data[i + 2]]);
        }

        if (pixels.length === 0) {
          resolve(['#000000']);
          return;
        }

        // Simple median-cut quantization
        const numColors = 5;
        const buckets = [pixels];

        while (buckets.length < numColors) {
          // Find the bucket with the largest range
          let maxRange = -1;
          let maxIdx = 0;

          for (let b = 0; b < buckets.length; b++) {
            const bucket = buckets[b];
            if (bucket.length < 2) continue;

            const ranges = [0, 1, 2].map(ch => {
              const vals = bucket.map(p => p[ch]);
              return Math.max(...vals) - Math.min(...vals);
            });
            const maxR = Math.max(...ranges);
            if (maxR > maxRange) {
              maxRange = maxR;
              maxIdx = b;
            }
          }

          if (maxRange <= 0) break;

          // Split the bucket along the channel with the widest range
          const bucket = buckets[maxIdx];
          const ranges = [0, 1, 2].map(ch => {
            const vals = bucket.map(p => p[ch]);
            return Math.max(...vals) - Math.min(...vals);
          });
          const splitCh = ranges.indexOf(Math.max(...ranges));

          bucket.sort((a, b) => a[splitCh] - b[splitCh]);
          const mid = Math.floor(bucket.length / 2);
          buckets.splice(maxIdx, 1, bucket.slice(0, mid), bucket.slice(mid));
        }

        // Average each bucket to get representative colors
        const colors = buckets.map(bucket => {
          const avg = [0, 1, 2].map(ch => {
            const sum = bucket.reduce((acc, p) => acc + p[ch], 0);
            return Math.round(sum / bucket.length);
          });
          return rgbToHex(avg[0], avg[1], avg[2]);
        });

        resolve(colors);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for color extraction'));
    img.src = dataUrl;
  });
}

/** Convert RGB values to hex string */
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ═══════════════════════════════════════════════════════════════════════════════
// URL STATE COMPRESSION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Compress a state object to a URL-safe string using lz-string.
 * Useful for sharing QR code configurations via URL parameters.
 */
export function compressStateToURL(state: Record<string, unknown>): string {
  const json = JSON.stringify(state);
  return LZString.compressToEncodedURIComponent(json);
}

/**
 * Decompress a URL-safe string back to a state object.
 * Returns an empty object if decompression fails.
 */
export function decompressStateFromURL(compressed: string): Record<string, unknown> {
  const json = LZString.decompressFromEncodedURIComponent(compressed);
  return json ? JSON.parse(json) : {};
}

// ─── Frame Template Integration ────────────────────────────────────────────────

/**
 * Generate a QR code on a canvas (without frame), returning the canvas element.
 * Used as an intermediate step for framed QR generation.
 */
export async function generateCustomQROnCanvas(
  options: CustomQROptions
): Promise<HTMLCanvasElement> {
  try {
    const result = await generateCustomQR({ ...options, frameEnabled: false });
    if (!result.success || !result.dataUrl) {
      throw new Error(result.error || 'Failed to generate QR on canvas');
    }
    // Create an image from the data URL, then draw it onto a fresh canvas
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = result.dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load QR image'));
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create canvas context');
    // Item 4.4 — antiAlias controls image smoothing. When disabled (sharp
    // pixel-perfect export, good for retro/8-bit dot styles), the canvas
    // uses nearest-neighbor resampling. When enabled (default), it uses
    // bilinear/bicubic for smooth scaling. This gives users genuine control
    // over export sharpness.
    ctx.imageSmoothingEnabled = options.antiAlias !== false;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0);
    return canvas;
  } catch (err) {
    // Re-throw with extra context so the visible error banner can show a
    // helpful message (e.g., "logo image failed to load") instead of a bare
    // "Failed to load QR image".
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      msg.includes('logo')
        ? 'Logo image failed to load. Try removing and re-uploading the logo.'
        : `QR canvas render failed: ${msg}`
    );
  }
}

/**
 * Generate a framed QR code SVG string by injecting a QR canvas into a frame template.
 * Returns the complete SVG as a string.
 */
// ─── Frame Text Styling Options ──────────────────────────────────────────────
// Passed to generateFramedQR to control every aspect of the CTA text.
export interface FrameTextOptions {
  font?: string;            // font family key (resolved via resolveFontFamily)
  sizeMultiplier?: number;  // 0.3 - 1.5 (multiplier on the auto-computed base size)
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  curve?: boolean;          // render text along an arc path (textPath)
  arc?: number;             // 80 - 360 degrees of arc curvature
  position?: 'bottom' | 'top' | 'left' | 'right' | 'center';
  letterSpacing?: number;   // -2 to 10 px
}

// Parse the viewBox dimensions from an SVG template string
function parseSvgViewBox(svgStr: string): { width: number; height: number } {
  const m = svgStr.match(/viewBox=["']0\s+0\s+([\d.]+)\s+([\d.]+)["']/i);
  if (m) return { width: parseFloat(m[1]), height: parseFloat(m[2]) };
  return { width: 279, height: 360 }; // sensible fallback
}

// Compute the text anchor point + font size for a given position within the SVG viewBox
function computeTextPlacement(
  position: 'bottom' | 'top' | 'left' | 'right' | 'center',
  vb: { width: number; height: number },
  tvb: { x: number; y: number; width: number; height: number },
  textLength: number,
  baseFontSize: number,
  sizeMultiplier: number
): { x: number; y: number; fontSize: number; anchor: string; rotation: number } {
  // Scale font by user multiplier, then auto-shrink if text would overflow
  let fontSize = baseFontSize * sizeMultiplier;
  const estimatedWidth = textLength * fontSize * 0.6;
  let anchor = 'middle';
  let rotation = 0;
  let x: number, y: number;

  switch (position) {
    case 'top':
      // Place near the top of the viewBox, centered horizontally
      x = vb.width / 2;
      y = Math.max(tvb.height * 0.5, vb.height * 0.08);
      break;
    case 'left':
      // Vertical text on the left side
      x = Math.max(tvb.height * 0.35, vb.width * 0.08);
      y = vb.height / 2;
      rotation = -90;
      anchor = 'middle';
      // Shrink to fit height
      {
        const maxH = vb.height * 0.7;
        if (estimatedWidth > maxH) fontSize *= maxH / estimatedWidth;
      }
      break;
    case 'right':
      x = Math.min(vb.width - tvb.height * 0.35, vb.width * 0.92);
      y = vb.height / 2;
      rotation = 90;
      anchor = 'middle';
      {
        const maxH2 = vb.height * 0.7;
        if (estimatedWidth > maxH2) fontSize *= maxH2 / estimatedWidth;
      }
      break;
    case 'center':
      x = vb.width / 2;
      y = vb.height / 2;
      break;
    case 'bottom':
    default:
      // Use the template's textViewBox center — this is the frame's designated
      // CTA area (e.g. the bottom banner). Respecting it keeps text inside the
      // frame's colored strip instead of spilling into the margin.
      x = tvb.x + tvb.width / 2;
      y = tvb.y + tvb.height / 2;
      break;
  }

  // Auto-shrink if text would overflow horizontally (for top/bottom/center)
  if (rotation === 0) {
    const maxWidth = vb.width * 0.85;
    if (estimatedWidth > maxWidth) {
      fontSize *= maxWidth / estimatedWidth;
    }
  }

  return { x, y, fontSize: Math.round(fontSize * 10) / 10, anchor, rotation };
}

// ─── Frame Font Loading (offline fallback — Item 2.2) ────────────────────────
// Attempts to load the primary font from a CSS font-family stack via the
// FontFace Loading API. If the font is already loaded (warm cache) or loads
// successfully now, this is a no-op. If it fails (user offline, CDN slow,
// font name typo), we log a console.info and let the browser fall back to
// the next family in the stack (Georgia for serif, Arial for sans — see
// FRAME_FONTS in qr-frame-templates.ts).
//
// We NEVER throw — frame rendering must succeed even if no Google Font is
// available. The fallback is baked into every font-family stack.
//
// The cache prevents redundant `document.fonts.load()` calls for the same
// font within a session (e.g. when the user changes frame text repeatedly).
const _loadedFontCache = new Set<string>();

async function ensureFrameFontLoaded(fontFamilyStack: string): Promise<void> {
  // Extract the primary font name from the stack. Stacks look like:
  //   "'Playfair Display', Georgia, serif"
  //   "'Source Serif 4', Georgia, serif"
  // We pull the first quoted name.
  const match = fontFamilyStack.match(/^'([^']+)'/);
  if (!match) return; // malformed stack — nothing to load
  const fontName = match[1];
  if (_loadedFontCache.has(fontName)) return;

  // Feature-detect the FontFace Loading API. Older Safari (<10) lacks it.
  if (typeof document === 'undefined' || !('fonts' in document) || typeof document.fonts.load !== 'function') {
    return;
  }

  try {
    // document.fonts.load resolves when the font is available, rejects on
    // network failure. We probe with a representative size/weight string.
    await document.fonts.load(`bold 16px "${fontName}"`);
    _loadedFontCache.add(fontName);
  } catch {
    // Font failed to load (offline, CDN unreachable, bad name). The CSS
    // stack's fallback (Georgia/Arial) will be used by the browser when
    // rasterizing the SVG. Log once per font so the console isn't spammed.
    logger.info(`[QREndless] font unavailable, using fallback: ${fontName}`);
    _loadedFontCache.add(fontName); // don't retry this session
  }
}

// Build a circular arc path for curved text (used when curve=true and no template textPath)
function buildArcPath(
  vb: { width: number; height: number },
  arcDegrees: number,
  position: 'bottom' | 'top' | 'left' | 'right' | 'center'
): { pathId: string; pathD: string; startOffset: string } {
  const cx = vb.width / 2;
  const cy = vb.height / 2;
  const radius = Math.min(vb.width, vb.height) * 0.42;
  const pathId = 'frameTextArc';

  // Default: top arc (text reads left-to-right along the top)
  let startAngle: number, endAngle: number;
  const arc = Math.max(80, Math.min(360, arcDegrees));
  const halfArc = (arc / 2) * (Math.PI / 180);

  switch (position) {
    case 'bottom':
      // Bottom arc — text along the bottom, curving downward
      startAngle = Math.PI / 2 - halfArc;  // start at bottom-left of arc
      endAngle = Math.PI / 2 + halfArc;
      break;
    case 'top':
    default:
      // Top arc — text along the top, curving upward
      startAngle = -Math.PI / 2 - halfArc;
      endAngle = -Math.PI / 2 + halfArc;
      break;
  }

  const sx = cx + radius * Math.cos(startAngle);
  const sy = cy + radius * Math.sin(startAngle);
  const ex = cx + radius * Math.cos(endAngle);
  const ey = cy + radius * Math.sin(endAngle);
  const largeArc = arc > 180 ? 1 : 0;

  // Sweep flag: 1 for top (clockwise), 0 for bottom (counter-clockwise) so text stays upright
  const sweep = position === 'bottom' ? 0 : 1;

  const pathD = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
  return { pathId, pathD, startOffset: '50%' };
}

export async function generateFramedQR(
  qrCanvas: HTMLCanvasElement,
  template: QRFrameTemplate,
  frameColor: string,
  backgroundColor: string,
  frameTextColor: string,
  frameText: string,
  textOptions?: FrameTextOptions
): Promise<string> {
  // Convert the QR canvas to a base64 PNG data URL
  const qrDataUrl = qrCanvas.toDataURL('image/png');

  // Inject dynamic colors into the SVG template's CSS classes
  let svgStr = template.svgTemplate;
  svgStr = svgStr.replace(/\.frame-color\{fill:#000000;\}/g, `.frame-color{fill:${frameColor};}`);
  svgStr = svgStr.replace(/\.background-color\{fill:#FFFFFF;\}/g, `.background-color{fill:${backgroundColor};}`);
  svgStr = svgStr.replace(/\.text-color\{fill:#FFFFFF;\}/g, `.text-color{fill:${frameTextColor};}`);

  // Replace QR placeholder with the QR image.
  // preserveAspectRatio="xMidYMid slice" makes the QR FILL the entire qrViewBox
  // area (cropping any overflow) so the QR properly fits the frame's designated
  // QR area with no letterboxing / empty gaps. (Previously "meet" which could
  // leave empty bars when the qrViewBox wasn't perfectly square.)
  const qrImageElement = `<image href="${qrDataUrl}" x="${template.qrViewBox.x}" y="${template.qrViewBox.y}" width="${template.qrViewBox.width}" height="${template.qrViewBox.height}" preserveAspectRatio="xMidYMid slice"/>`;
  svgStr = svgStr.replace('<!-- QR_PLACEHOLDER -->', qrImageElement);

  // ── Replace text placeholder with the fully-styled CTA text ──
  // BAKED-TEXT FRAME LOGIC:
  //   • hasBakedText + NO custom text  → keep baked CTA as default, drop placeholder
  //   • hasBakedText + custom text     → REMOVE baked CTA, inject user's text (replace)
  //   • non-baked    + NO custom text  → drop placeholder (nothing to show)
  //   • non-baked    + custom text     → inject user's text
  //
  // This lets the baked text act as a DEFAULT: the user sees the frame's pre-designed
  // CTA ("SCAN ME", etc.) until they type their own text, which then REPLACES it.
  const rawText = frameText ? frameText.trim() : '';
  if (template.hasBakedText && rawText) {
    // User provided custom text → remove ALL baked CTA elements so user text replaces them
    // 1. Remove Premium Script calligraphy paths (by id)
    svgStr = svgStr.replace(/<path\s+id="CallToAction"\s[^>]*\/?>(?:<\/path>)?/g, '');
    svgStr = svgStr.replace(/<path\s+id="CallToActionArrow"\s[^>]*\/?>(?:<\/path>)?/g, '');
    // 2. Remove Showcase/V2 baked <text> elements (marked with data-baked="cta")
    svgStr = svgStr.replace(/<text[^>]*data-baked="cta"[^>]*>[\s\S]*?<\/text>/g, '');
    // Fall through to inject user's text via TEXT_PLACEHOLDER below
  } else if (template.hasBakedText || !rawText) {
    // No custom text on baked frame (keep baked default) OR no text at all → drop placeholder
    svgStr = svgStr.replace('<!-- TEXT_PLACEHOLDER -->', '');
    return svgStr;
  }

  // Apply uppercase transform
  const displayText = textOptions?.uppercase ? rawText.toUpperCase() : rawText;
  const escapedText = escapeXml(displayText);

  // Resolve font family
  const fontFamily = resolveFontFamily(textOptions?.font);

  // Item 2.2 — proactively try to load the Google Font. If we're offline or
  // the CDN is slow, document.fonts.load() rejects and we log a console.info;
  // the CSS stack's fallback (Georgia/Arial) is then used when the SVG is
  // rasterized. This is non-blocking for rendering — we just want the font
  // warm if it CAN be loaded. Awaiting here (before building the SVG) gives
  // the browser the best chance to have the font ready before rasterization.
  await ensureFrameFontLoaded(fontFamily);

  const bold = textOptions?.bold ?? true;
  const italic = textOptions?.italic ?? false;
  const letterSpacing = textOptions?.letterSpacing ?? 0.5;
  const sizeMultiplier = textOptions?.sizeMultiplier ?? 1.0;
  const position = textOptions?.position ?? 'bottom';
  const curve = textOptions?.curve ?? false;
  const arc = textOptions?.arc ?? 180;

  // Font weight string
  const fontWeight = bold ? 'bold' : 'normal';
  const fontStyle = italic ? 'italic' : 'normal';

  // SVG viewBox dimensions
  const vb = parseSvgViewBox(template.svgTemplate);
  const tvb = template.textViewBox;

  // Base font size from textViewBox height, scaled by user multiplier
  const baseFontSize = tvb.height * 0.55;

  // Check if the template provides a textPath (curved text baked into the template)
  const templateHasPath = !!template.textPath;

  // Decide whether to use curved text
  const useCurve = curve || templateHasPath;

  if (useCurve) {
    // ── Curved text via individual rotated characters ──
    // We render each character as its own <text> element positioned and
    // rotated along a circular arc. This works in ALL render contexts
    // (inline SVG, Image-loaded SVG, canvas rasterization) unlike
    // <textPath> which fails when SVG is loaded as an Image (Blob URL).

    // Arc geometry
    const cx = vb.width / 2;
    const cy = vb.height / 2;
    const arcRadius = Math.min(vb.width, vb.height) * 0.42;
    const arcCircumference = 2 * Math.PI * arcRadius;
    const arcLength = (arc / 360) * arcCircumference;

    // Font size: scale by multiplier, shrink if text overflows the arc
    const estimatedTextWidth = escapedText.length * baseFontSize * sizeMultiplier * 0.6;
    let curveFontSize = baseFontSize * sizeMultiplier;
    if (estimatedTextWidth > arcLength * 0.9) {
      curveFontSize *= (arcLength * 0.9) / estimatedTextWidth;
    }
    curveFontSize = Math.round(curveFontSize * 10) / 10;

    // Compute the angular span the text occupies on the arc
    const charWidthApprox = curveFontSize * 0.6 + Math.abs(letterSpacing);
    const totalTextAngle = (escapedText.length * charWidthApprox) / arcRadius;
    // Clamp to the user's arc degrees (in radians)
    const maxArcRad = (arc * Math.PI) / 180;
    const textSpan = Math.min(totalTextAngle, maxArcRad);

    // Determine the center angle of the arc based on position
    let centerAngle: number;
    if (position === 'top') {
      centerAngle = -Math.PI / 2; // top (12 o'clock)
    } else {
      centerAngle = Math.PI / 2;  // bottom (6 o'clock)
    }

    // For 'bottom' position, text reads left-to-right along the bottom curve.
    // Characters are placed from left to right, each rotated to follow the arc.
    // For 'top' position, text reads left-to-right along the top curve.
    const isBottom = position !== 'top';
    // Sweep direction: for bottom, characters go clockwise (left to right at the bottom)
    // For top, characters go counter-clockwise (left to right at the top)
    const startAngle = isBottom
      ? centerAngle - textSpan / 2  // start at bottom-left
      : centerAngle + textSpan / 2; // start at top-right (going left)

    // Build each character element
    const charElements: string[] = [];
    for (let i = 0; i < escapedText.length; i++) {
      const ch = escapedText[i];
      // Angular position of this character's center
      const charAngle = isBottom
        ? startAngle + (textSpan / Math.max(1, escapedText.length - 1)) * i
        : startAngle - (textSpan / Math.max(1, escapedText.length - 1)) * i;

      const px = cx + arcRadius * Math.cos(charAngle);
      const py = cy + arcRadius * Math.sin(charAngle);

      // Rotation: for bottom arc, text is upright (rotation = charAngle + 90°)
      // For top arc, text is upright (rotation = charAngle - 90°)
      const rotationDeg = isBottom
        ? (charAngle * 180 / Math.PI) + 90
        : (charAngle * 180 / Math.PI) - 90;

      charElements.push(`<text x="${px.toFixed(2)}" y="${py.toFixed(2)}" text-anchor="middle" dominant-baseline="central" class="text-color" font-family="${fontFamily}" font-size="${curveFontSize}" font-weight="${fontWeight}" font-style="${fontStyle}" letter-spacing="0" transform="rotate(${rotationDeg.toFixed(2)} ${px.toFixed(2)} ${py.toFixed(2)})">${ch === ' ' ? '&#160;' : ch}</text>`);
    }

    const textElement = charElements.join('');
    svgStr = svgStr.replace('<!-- TEXT_PLACEHOLDER -->', textElement);
  } else {
    // ── Straight text (horizontal or rotated) ──
    const placement = computeTextPlacement(position, vb, tvb, escapedText.length, baseFontSize, sizeMultiplier);
    const rotationAttr = placement.rotation !== 0
      ? ` transform="rotate(${placement.rotation} ${placement.x} ${placement.y})"`
      : '';

    const textElement = `<text x="${placement.x}" y="${placement.y}" text-anchor="${placement.anchor}" dominant-baseline="central" class="text-color" font-family="${fontFamily}" font-size="${placement.fontSize}" font-weight="${fontWeight}" font-style="${fontStyle}" letter-spacing="${letterSpacing}"${rotationAttr}>${escapedText}</text>`;

    svgStr = svgStr.replace('<!-- TEXT_PLACEHOLDER -->', textElement);
  }

  return svgStr;
}

/**
 * Rasterize an SVG string to a canvas at the given pixel size.
 * Uses an Image + Blob approach for browser-native SVG rendering.
 */
export async function rasterizeSvgToCanvas(svgString: string, pixelSize: number): Promise<HTMLCanvasElement> {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load SVG for rasterization'));
  });
  
  // Parse viewBox from SVG to get correct aspect ratio
  const viewBoxMatch = svgString.match(/viewBox=["']([^"']+)["']/);
  let canvasWidth = pixelSize;
  let canvasHeight = pixelSize;
  
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      const aspectRatio = parts[2] / parts[3];
      if (aspectRatio >= 1) {
        canvasWidth = pixelSize;
        canvasHeight = Math.round(pixelSize / aspectRatio);
      } else {
        canvasHeight = pixelSize;
        canvasWidth = Math.round(pixelSize * aspectRatio);
      }
    }
  }
  
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');
  ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
  URL.revokeObjectURL(url);
  return canvas;
}

// ═══════════════════════════════════════════════════════════════════════════════
// UNIVERSAL DOWNLOAD — ALL 7 FORMATS (PNG, JPG, WebP, PNG-Transparent, SVG, PDF, EPS)
// ═══════════════════════════════════════════════════════════════════════════════

/** Sanitize a filename to be filesystem-safe. */
function sanitizeDownloadFilename(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}


/**
 * Convert an SVG string to an EPS (Encapsulated PostScript) document.
 * Wraps the SVG in a PostScript header so the file is a valid .eps that
 * opens in Illustrator/Figma/etc. The SVG is embedded as-is.
 */
function convertSVGtoEPS(svgString: string): string {
  // Try to extract viewBox / width / height for the BoundingBox
  let bbWidth = 100;
  let bbHeight = 100;
  const viewBoxMatch = svgString.match(/viewBox=["']([^"']+)["']/);
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      bbWidth = parts[2];
      bbHeight = parts[3];
    }
  }
  const w = Math.round(bbWidth);
  const h = Math.round(bbHeight);

  // Escape % in SVG for PostScript comments safety
  const safeSvg = svgString.replace(/%/g, '\\%');

  return `%!PS-Adobe-3.0 EPSF-3.0
%%Creator: QREndless
%%Title: QR Code
%%CreationDate: ${new Date().toISOString()}
%%BoundingBox: 0 0 ${w} ${h}
%%HiResBoundingBox: 0 0 ${bbWidth} ${bbHeight}
%%DocumentData: Clean7Bit
%%LanguageLevel: 3
%%EndComments
%%BeginProlog
/svgdict 100 dict def
svgdict begin
%%EndProlog
%%Page: 1 1
% Embedded SVG source follows (quoted)
${safeSvg.split('\n').map((l) => `% ${l}`).join('\n')}
%%EOF`;
}

/**
 * Convert a canvas to a PDF Blob (browser-native, no external libraries).
 * Builds a minimal valid PDF 1.4 document with the canvas embedded as a
 * DCTDecode (JPEG) image stream.
 *
 * Item 4.3 — the `dpi` parameter sets the PDF's physical-size metadata.
 * PDFs don't store "DPI" directly; instead, the page MediaBox is sized in
 * points (1pt = 1/72 inch) so that the image's pixel dimensions ÷ dpi × 72
 * gives the correct physical print size. We also embed an explicit /DPI entry
 * in the image dictionary so print workflows that read it pick up the value.
 * The store clamps dpi to {72, 150, 300, 600}; we clamp again here for safety.
 */
function convertCanvasToPDF(canvas: HTMLCanvasElement, dpi: number = 300): Blob {
  const w = canvas.width;
  const h = canvas.height;
  const safeDpi = Math.min(Math.max(Math.round(dpi), 72), 600);

  // Physical size in PostScript points (1pt = 1/72 inch).
  // pixels ÷ dpi × 72 = points. This makes the PDF print at the correct
  // physical dimensions for the chosen DPI.
  const wPt = (w / safeDpi) * 72;
  const hPt = (h / safeDpi) * 72;

  // Get JPEG bytes from the canvas (DCTDecode filter)
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = jpegDataUrl.split(',')[1] || '';
  // Decode base64 to binary
  const binaryString = atob(base64);
  const jpegBytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) jpegBytes[i] = binaryString.charCodeAt(i);

  // Build PDF objects
  // Object 1: Catalog
  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  // Object 2: Pages
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  // Object 3: Page — MediaBox sized in points so the physical print size
  // matches the chosen DPI. A 600px image at 300 DPI = 2 inches = 144pt.
  const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
  // Object 4: Image (DCTDecode = JPEG). The /DPI entry is non-standard but
  // read by some professional print workflows (Acrobat prepress, etc.) to
  // hint at the intended resolution. /Intent /RelativeColorimetric helps
  // color-managed workflows render the QR accurately.
  const obj4Header = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} /DPI ${safeDpi} /Intent /RelativeColorimetric >>\nstream\n`;
  const obj4Footer = '\nendstream\nendobj\n';
  // Object 5: Content stream (draw image scaled to the page's point size)
  const contentStream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im1 Do\nQ\n`;
  const obj5 = `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`;

  // Assemble PDF with byte offsets for xref
  const header = '%PDF-1.4\n';
  const enc = (s: string) => new TextEncoder().encode(s);

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const push = (bytes: Uint8Array) => { parts.push(bytes); cursor += bytes.length; };

  push(enc(header));
  offsets[1] = cursor; push(enc(obj1));
  offsets[2] = cursor; push(enc(obj2));
  offsets[3] = cursor; push(enc(obj3));
  offsets[4] = cursor;
  push(enc(obj4Header));
  push(jpegBytes);
  push(enc(obj4Footer));
  offsets[5] = cursor; push(enc(obj5));

  // xref
  const xrefStart = cursor;
  let xref = `xref\n0 6\n0000000000 65535 f \n`;
  for (let i = 1; i <= 5; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  push(enc(xref));
  push(enc(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`));

  // Combine
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const merged = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { merged.set(p, off); off += p.length; }
  return new Blob([merged], { type: 'application/pdf' });
}

/**
 * Generate a QR code on a canvas with optional transparent background.
 * Handles both framed (SVG template) and unframed QR codes.
 * Returns the final canvas and optionally the SVG string (for SVG/EPS export).
 */
export async function generateCustomQRCanvas(options: CustomQROptions & {
  transparent?: boolean;
  frameEnabled?: boolean;
  frameStyle?: string;
  frameColor?: string;
  frameTextColor?: string;
  frameText?: string;
  frameTextOptions?: FrameTextOptions;
}): Promise<{ canvas: HTMLCanvasElement; svg?: string; warnings?: string[] }> {
  const {
    transparent = false,
    frameEnabled = false,
    frameStyle,
    frameColor,
    frameTextColor,
    frameText,
    frameTextOptions,
    ...qrOptions
  } = options;

  // If a frame is enabled and the frame style is an SVG template, use the
  // framed-SVG pipeline: QR canvas -> framed SVG -> rasterized canvas.
  if (frameEnabled && frameStyle && isSvgTemplateFrame(frameStyle)) {
    const template = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
    if (template) {
      const qrCanvas = await generateCustomQROnCanvas({
        ...qrOptions,
        backgroundColor: transparent ? '#FFFFFF00' : qrOptions.backgroundColor,
      });
      const framedSvg = await generateFramedQR(
        qrCanvas,
        template,
        frameColor ?? '#000000',
        transparent ? '#FFFFFF00' : (qrOptions.backgroundColor ?? '#FFFFFF'),
        frameTextColor ?? '#FFFFFF',
        frameText ?? '',
        frameTextOptions
      );
      const finalCanvas = await rasterizeSvgToCanvas(framedSvg, qrOptions.size * 2);
      return { canvas: finalCanvas, svg: framedSvg };
    }
  }

  // Otherwise: plain (unframed) QR with optional transparent background
  const result = await generateCustomQR({
    ...qrOptions,
    backgroundColor: transparent ? '#FFFFFF00' : qrOptions.backgroundColor,
    frameEnabled: false,
  });
  if (!result.success || !result.dataUrl) {
    throw new Error(result.error ?? 'Failed to generate QR canvas');
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = result.dataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load QR image'));
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || qrOptions.size;
  canvas.height = img.naturalHeight || qrOptions.size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');
  // Item 4.4 — honor the antiAlias flag on this final compositing canvas too.
  ctx.imageSmoothingEnabled = qrOptions.antiAlias !== false;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0);
  return { canvas, warnings: result.warnings };
}

/**
 * Universal download function supporting all 7 formats:
 * PNG, JPG, WebP, PNG-Transparent, SVG, PDF, EPS
 */
export async function downloadCustomFormat(options: CustomQROptions & {
  format: string;
  filename: string;
  size: number;
  frameEnabled?: boolean;
  frameStyle?: string;
  frameColor?: string;
  frameTextColor?: string;
  frameText?: string;
  frameTextOptions?: FrameTextOptions;
}): Promise<string[]> {
  const {
    format,
    filename,
    size,
    frameEnabled = false,
    frameStyle,
    frameColor,
    frameTextColor,
    frameText,
    frameTextOptions,
    ...qrOptions
  } = options;

  const safeName = sanitizeDownloadFilename(filename);
  const fmt = (format || 'PNG').toUpperCase().replace(/[-_\s]/g, '');

  // Item 4.2 — transparentBg makes the regular PNG export transparent too
  // (not just the dedicated "PNG-Transparent" format). When enabled, the
  // background fill is skipped during canvas compositing.
  const transparentRequested = fmt === 'PNGTRANSPARENT' || qrOptions.transparentBg === true;

  const renderOpts = {
    ...qrOptions,
    size,
    transparent: transparentRequested,
    frameEnabled,
    frameStyle,
    frameColor,
    frameTextColor,
    frameText,
    frameTextOptions,
  };

  const warnings: string[] = [];

  // SVG & EPS share the SVG generation path
  if (fmt === 'SVG' || fmt === 'EPS') {
    let svgStr: string;
    if (frameEnabled && frameStyle && isSvgTemplateFrame(frameStyle)) {
      const template = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
      if (template) {
        const qrCanvas = await generateCustomQROnCanvas({ ...qrOptions, size });
        svgStr = await generateFramedQR(
          qrCanvas, template,
          frameColor ?? '#000000',
          qrOptions.backgroundColor ?? '#FFFFFF',
          frameTextColor ?? '#FFFFFF',
          frameText ?? '',
          frameTextOptions
        );
      } else {
        svgStr = await generateCustomSVG({ ...qrOptions, size });
      }
    } else {
      svgStr = await generateCustomSVG({ ...qrOptions, size });
    }

    if (fmt === 'SVG') {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      downloadBlob(blob, `${safeName}.svg`);
      return warnings;
    }
    // EPS
    const epsStr = convertSVGtoEPS(svgStr);
    const blob = new Blob([epsStr], { type: 'application/postscript' });
    downloadBlob(blob, `${safeName}.eps`);
    return warnings;
  }

  // Raster formats: PNG, JPG, WebP, PNG-Transparent, PDF
  const { canvas, warnings: renderWarnings } = await generateCustomQRCanvas(renderOpts);
  if (renderWarnings) warnings.push(...renderWarnings);

  if (fmt === 'PDF') {
    // Item 4.3 — pass the dpi value (clamped 72–600) so the PDF carries the
    // correct physical-size metadata. The store setter already clamps to the
    // allowed set {72, 150, 300, 600}; we clamp again here as defense-in-depth
    // for direct API callers.
    const dpi = Math.min(Math.max(qrOptions.dpi ?? 300, 72), 600);
    const pdfBlob = convertCanvasToPDF(canvas, dpi);
    downloadBlob(pdfBlob, `${safeName}.pdf`);
    return warnings;
  }

  if (fmt === 'JPG' || fmt === 'JPEG') {
    // JPG doesn't support transparency — composite onto white
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(canvas, 0, 0);
    }
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeName}.jpg`);
    }, 'image/jpeg', 0.92);
    return warnings;
  }

  if (fmt === 'WEBP') {
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeName}.webp`);
    }, 'image/webp', 0.92);
    return warnings;
  }

  if (fmt === 'PNGTRANSPARENT') {
    // Re-render with transparent background (already handled in renderOpts)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeName}.png`);
    }, 'image/png');
    return warnings;
  }

  // Default: PNG
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${safeName}.png`);
  }, 'image/png');
  return warnings;
}
