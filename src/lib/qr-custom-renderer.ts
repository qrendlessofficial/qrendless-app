/**
 * QRForge PRO - Premium QR Code Custom Renderer
 * Canvas-based renderer with premium visual customizations
 *
 * 42 Dot Styles, 40 Finder Styles, 20 Finder Inner Styles, 25 Premium SVG Frame Styles,
 * Background Patterns, Glow, Emboss, Noise effects,
 * Advanced Logo with shapes/borders/shadows, and 30+ Style Templates
 */

import QRCode from 'qrcode';
import LZString from 'lz-string';
import type { DotStyle, FinderStyle, FinderInnerStyle, GradientType, FrameStyle, StyleTemplate, LogoBgShape, BackgroundPattern } from './customize-store';
import type { QRFrameTemplate } from './qr-frame-templates';
import { getFrameTemplateById, QR_FRAME_TEMPLATES, resolveFontFamily } from './qr-frame-templates';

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
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const QUIET_ZONE_MODULES = 4;
const FINDER_SIZE = 7;

/** Quality multiplier for sharp rendering at any display size */
const RENDER_SCALE_EXPORT = 4;  // For export/download
const RENDER_SCALE_PREVIEW = 2; // For live preview (faster)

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
    case 'square':
      // Micro-overlap to prevent anti-aliasing gaps at zoom-out
      ctx.fillRect(x + o - 0.25, y + o - 0.25, s + 0.5, s + 0.5);
      break;

    case 'rounded': {
      const r = s * cornerRadius;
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
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      break;
    }

    case 'circle-outline': {
      // Draw circle stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, s / 2 + 0.25, 0, Math.PI * 2);
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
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
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      break;
    }

    case 'star-outline': {
      // Draw star stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      starPath(ctx, cx, cy, s / 2 + 0.25, s / 4 + 0.1, 5);
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      break;
    }

    case 'heart-outline': {
      // Draw heart stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      heartPath(ctx, cx, cy + s * 0.05, s * 0.5 + 0.25);
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
      break;
    }

    case 'hexagon-outline': {
      // Draw hexagon stroke only, no fill
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      hexagonPath(ctx, cx, cy, s / 2 + 0.25);
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = moduleSize * 0.22;
      ctx.stroke();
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
      ctx.lineCap = 'butt';  // Reset to default to prevent state leakage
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
      ctx.lineCap = 'butt';    // Reset to default to prevent state leakage
      ctx.lineJoin = 'miter';   // Reset to default to prevent state leakage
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
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;  // 3% expansion to prevent edge gaps
      const dotR = moduleSize * 0.55;  // Increased for better overlap between dots
      ctx.fillStyle = fgStyle;
      const numDots = 24;
      for (let i = 0; i < numDots; i++) {
        const angle = (i / numDots) * Math.PI * 2;
        const dx = cx + Math.cos(angle) * (outerR - dotR * 0.5);
        const dy = cy + Math.sin(angle) * (outerR - dotR * 0.5);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, (3 * moduleSize) / 2 * 0.55, 0, Math.PI * 2);
      ctx.fill();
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
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      // Outer ring
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, fullSize / 2 * 1.03);
      addCircleSubpath(ctx, cx, cy, fullSize / 2 - moduleSize);
      ctx.fill('evenodd');
      // Middle ring
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, fullSize / 2 - 2 * moduleSize);
      addCircleSubpath(ctx, cx, cy, fullSize / 2 - 3 * moduleSize);
      ctx.fill('evenodd');
      // Center dot
      ctx.beginPath();
      ctx.arc(cx, cy, moduleSize, 0, Math.PI * 2);
      ctx.fill();
      // Fill gaps
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, fullSize / 2 - moduleSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, fullSize / 2 - 3 * moduleSize, 0, Math.PI * 2);
      ctx.fill();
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
      // Inner pupil
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, (3 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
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
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;  // 3% expansion for consistent edge coverage
      const dotR = moduleSize * 0.5;  // Increased for better overlap
      ctx.fillStyle = fgStyle;
      // Outer ring of dots
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 2;
        const dx = cx + Math.cos(angle) * (outerR - dotR * 0.5);
        const dy = cy + Math.sin(angle) * (outerR - dotR * 0.5);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Inner ring of dots
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const dx = cx + Math.cos(angle) * (outerR - moduleSize - dotR * 0.2);
        const dy = cy + Math.sin(angle) * (outerR - moduleSize - dotR * 0.2);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR * 0.8, 0, Math.PI * 2);  // Increased from 0.75
        ctx.fill();
      }
      // Center dot
      ctx.beginPath();
      ctx.arc(cx, cy, (3 * moduleSize) / 2 * 0.55, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.fillStyle = fgStyle;
      const innerSize = 3 * moduleSize;
      ctx.fillRect(px + 2 * moduleSize, py + 2 * moduleSize, innerSize, innerSize);
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + 2.5 * moduleSize, py + 2.5 * moduleSize, 2 * moduleSize, 2 * moduleSize);
      ctx.fillStyle = fgStyle;
      ctx.fillRect(px + 3 * moduleSize, py + 3 * moduleSize, moduleSize, moduleSize);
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
      // Square outer, circle inner pupil
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fillStyle = fgStyle;
      const icx = px + fullSize / 2;
      const icy = py + fullSize / 2;
      ctx.beginPath();
      ctx.arc(icx, icy, (3 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'circle-square': {
      // Circle outer, square inner pupil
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
      ctx.fillRect(px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, 3 * moduleSize);
      break;
    }

    case 'rounded-circle': {
      // Rounded rect outer, circle inner pupil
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
      ctx.fillStyle = fgStyle;
      const icx = px + fullSize / 2;
      const icy = py + fullSize / 2;
      ctx.beginPath();
      ctx.arc(icx, icy, (3 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'rounded-square': {
      // Rounded rect outer, square inner pupil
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
      ctx.fillStyle = fgStyle;
      ctx.fillRect(px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, 3 * moduleSize);
      break;
    }

    case 'star-star': {
      // Star outer, star inner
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
      starPath(ctx, cx, cy, (3 * moduleSize) / 2, (3 * moduleSize) / 2 * 0.45, 5);
      ctx.fill();
      break;
    }

    case 'dots-square': {
      // Dots forming outer ring, square center
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;  // 3% expansion for consistent edge coverage
      const dotR = moduleSize * 0.52;  // Increased for better overlap
      ctx.fillStyle = fgStyle;
      // Outer ring of dots
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const dx = cx + Math.cos(angle) * (outerR - dotR * 0.5);
        const dy = cy + Math.sin(angle) * (outerR - dotR * 0.5);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Inner ring of dots
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const dx = cx + Math.cos(angle) * (outerR - moduleSize - dotR * 0.15);
        const dy = cy + Math.sin(angle) * (outerR - moduleSize - dotR * 0.15);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR * 0.72, 0, Math.PI * 2);  // Increased from 0.65
        ctx.fill();
      }
      // Square center (centered in inner area with small margin)
      const centerMargin = moduleSize * 0.25;
      ctx.fillRect(px + 2 * moduleSize + centerMargin, py + 2 * moduleSize + centerMargin, 3 * moduleSize - 2 * centerMargin, 3 * moduleSize - 2 * centerMargin);
      break;
    }

    case 'line-frame': {
      // Thin stroke rectangle border only (1-2px line)
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.35;
      ctx.strokeRect(px + moduleSize * 0.15, py + moduleSize * 0.15, fullSize - moduleSize * 0.3, fullSize - moduleSize * 0.3);
      // Inner stroke
      ctx.strokeRect(px + moduleSize * 1.15, py + moduleSize * 1.15, fullSize - moduleSize * 2.3, fullSize - moduleSize * 2.3);
      // Center square
      ctx.fillStyle = fgStyle;
      ctx.fillRect(px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, 3 * moduleSize);
      break;
    }

    case 'bold-frame': {
      // Thick stroke rectangle border only (4-5px line)
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.6;
      ctx.strokeRect(px + moduleSize * 0.3, py + moduleSize * 0.3, fullSize - moduleSize * 0.6, fullSize - moduleSize * 0.6);
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'double-ring': {
      // Two concentric circles with gap
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      // Outer ring
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, outerR - moduleSize * 0.6);
      ctx.fill('evenodd');
      // Inner ring
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR - moduleSize * 1.8);
      addCircleSubpath(ctx, cx, cy, outerR - moduleSize * 2.4);
      ctx.fill('evenodd');
      // Fill gaps
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - moduleSize * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - moduleSize * 2.4, 0, Math.PI * 2);
      ctx.fill();
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'crosshair': {
      // Cross lines through center + circle
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      // Outer circle
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - moduleSize * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      // Cross lines
      ctx.beginPath();
      ctx.moveTo(px, cy);
      ctx.lineTo(px + fullSize, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, py);
      ctx.lineTo(cx, py + fullSize);
      ctx.stroke();
      // Center circle
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, (3 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'target': {
      // Concentric circles (3 rings, thin lines)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.35;
      // Outer ring
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();
      // Middle ring
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      // Inner ring
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      // Center dot
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'petal': {
      // Organic petal/flower shape outer
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;  // 3% expansion for consistent edge coverage
      const innerR = (fullSize - 2 * moduleSize) / 2 * 0.98;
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
      // Inner eye
      ctx.fillStyle = fgStyle;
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
      // Center block
      const centerSize = 3 * moduleSize;
      const centerOffset = 2 * moduleSize;
      ctx.fillRect(px + centerOffset, py + centerOffset, centerSize, centerSize);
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
      // Dashed line border
      ctx.strokeStyle = fgStyle;
      ctx.lineWidth = moduleSize * 0.45;
      ctx.setLineDash([moduleSize * 0.8, moduleSize * 0.4]);
      ctx.strokeRect(px + moduleSize * 0.2, py + moduleSize * 0.2, fullSize - moduleSize * 0.4, fullSize - moduleSize * 0.4);
      ctx.setLineDash([]);
      // Inner dashed
      ctx.setLineDash([moduleSize * 0.5, moduleSize * 0.3]);
      ctx.strokeRect(px + moduleSize * 1.2, py + moduleSize * 1.2, fullSize - moduleSize * 2.4, fullSize - moduleSize * 2.4);
      ctx.setLineDash([]);
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'arrow-finder': {
      // Arrow-shaped finder pointing inward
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
      // Arrows pointing inward from each side
      ctx.beginPath();
      ctx.moveTo(cx - arrowSize, py + moduleSize);
      ctx.lineTo(cx, py + moduleSize * 1.5);
      ctx.lineTo(cx + arrowSize, py + moduleSize);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - arrowSize, py + fullSize - moduleSize);
      ctx.lineTo(cx, py + fullSize - moduleSize * 1.5);
      ctx.lineTo(cx + arrowSize, py + fullSize - moduleSize);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + moduleSize, cy - arrowSize);
      ctx.lineTo(px + moduleSize * 1.5, cy);
      ctx.lineTo(px + moduleSize, cy + arrowSize);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + fullSize - moduleSize, cy - arrowSize);
      ctx.lineTo(px + fullSize - moduleSize * 1.5, cy);
      ctx.lineTo(px + fullSize - moduleSize, cy + arrowSize);
      ctx.closePath();
      ctx.fill();
      // Fill gap
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      // Center
      ctx.fillStyle = fgStyle;
      drawFinderInner(ctx, innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFill, bgColor);
      break;
    }

    case 'minimal-dots': {
      // Just 4 dots at corners (minimalist)
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const dotR = moduleSize * 0.55;
      const expand = moduleSize * 0.015;  // 3% expansion for consistent edge coverage
      const offset = moduleSize * 1.2 - expand;  // shift inward by expansion so dots reach edge
      ctx.fillStyle = fgStyle;
      // 4 corner dots
      ctx.beginPath(); ctx.arc(px + offset, py + offset, dotR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + fullSize - offset, py + offset, dotR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + offset, py + fullSize - offset, dotR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + fullSize - offset, py + fullSize - offset, dotR, 0, Math.PI * 2); ctx.fill();
      // Center dot
      ctx.beginPath();
      ctx.arc(cx, cy, (3 * moduleSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'diamond-ring': {
      // Diamond shaped outer with diamond center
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
      // Inner diamond
      const innerR = (3 * moduleSize) / 2;
      ctx.fillStyle = fgStyle;
      ctx.beginPath();
      ctx.moveTo(cx, cy - innerR);
      ctx.lineTo(cx + innerR, cy);
      ctx.lineTo(cx, cy + innerR);
      ctx.lineTo(cx - innerR, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'hexagon-ring': {
      // Hexagon outer with hexagon center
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
      hexagonPath(ctx, cx, cy, (3 * moduleSize) / 2);
      ctx.fill();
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
  try {
    if (!options.data || !options.data.trim()) {
      return { success: false, error: 'Cannot generate QR code from empty content.' };
    }

    const eccLevel = options.logoEnabled ? 'H' : options.errorCorrectionLevel;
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
      layout = {
        canvasWidth: qrRenderSize,
        canvasHeight: qrRenderSize,
        qrX: 0, qrY: 0,
        qrSize: qrRenderSize,
        textAreaHeight: 0,
      };
    }

    const renderScale = options.previewMode ? RENDER_SCALE_PREVIEW : RENDER_SCALE_EXPORT;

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
    // Priority: fg gradient > dot color (if enabled) > foreground color.
    let dotFillStyle: string | CanvasGradient = fgFillStyle;
    if (!options.fgGradientEnabled && options.dotColorEnabled) {
      dotFillStyle = options.dotColor ?? options.foregroundColor;
    }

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
        drawModule(ctx, options.dotStyle, x, y, moduleSize, dotFillStyle, options.dotSizeRatio, options.dotGapSize, options.dotCornerRadius);
      }
    }

    // ── 9. Draw finder patterns ──
    drawFinderPattern(ctx, options.finderStyle, options.finderInnerStyle, qrOffsetX, qrOffsetY, moduleSize, finderFillStyle, bgColor, innerEyeFillStyle);
    drawFinderPattern(ctx, options.finderStyle, options.finderInnerStyle, qrOffsetX + (moduleCount - FINDER_SIZE) * moduleSize, qrOffsetY, moduleSize, finderFillStyle, bgColor, innerEyeFillStyle);
    drawFinderPattern(ctx, options.finderStyle, options.finderInnerStyle, qrOffsetX, qrOffsetY + (moduleCount - FINDER_SIZE) * moduleSize, moduleSize, finderFillStyle, bgColor, innerEyeFillStyle);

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
    if (options.noiseEnabled && !options.previewMode) {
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
        console.warn('Logo rendering failed:', logoErr);
      }
    }

    // ── 13. Return result ──
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    return { success: true, dataUrl };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error generating custom QR code',
    };
  }
}

// ─── Style Templates (30 presets) ──────────────────────────────────────────────

export function applyStyleTemplate(template: StyleTemplate): Partial<CustomQROptions> {
  switch (template) {
    case 'classic':
      return {
        dotStyle: 'square', finderStyle: 'square', finderInnerStyle: 'square',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#000000', backgroundColor: '#ffffff',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'modern':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#4f46e5', fgGradientEndColor: '#7c3aed', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#ffffff', foregroundColor: '#4f46e5',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'elegant':
      return {
        dotStyle: 'circle', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#d97706', fgGradientEndColor: '#f59e0b', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#fefce8', foregroundColor: '#d97706',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'playful':
      return {
        dotStyle: 'dot', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#ec4899', fgGradientEndColor: '#f43f5e', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#fff1f2', foregroundColor: '#ec4899',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'corporate':
      return {
        dotStyle: 'square', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#1e3a5f', backgroundColor: '#ffffff',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#1e3a5f',
        frameTextColor: '#ffffff', frameText: 'SCAN ME', framePadding: 16, frameBorderWidth: 3,
        shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'neon':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#06b6d4', fgGradientEndColor: '#8b5cf6', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#0f172a', foregroundColor: '#06b6d4',
        frameEnabled: false, shadowEnabled: true,
        shadowColor: 'rgba(6,182,212,0.35)', shadowBlur: 15, shadowOffsetX: 0, shadowOffsetY: 0,
        logoEnabled: false, glowEnabled: true, glowColor: '#06b6d4', glowIntensity: 20, glowSpread: 5,
        embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'retro':
      return {
        dotStyle: 'diamond', finderStyle: 'square', finderInnerStyle: 'square',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#ea580c', backgroundColor: '#fef3c7',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.08, bgPattern: 'none',
      };

    case 'minimal':
      return {
        dotStyle: 'square', finderStyle: 'square', finderInnerStyle: 'square',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#374151', backgroundColor: '#ffffff',
        frameEnabled: true, frameStyle: 'basic-frame', frameColor: '#9ca3af',
        frameTextColor: '#6b7280', frameText: '', framePadding: 10, frameBorderWidth: 1,
        shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'luxury-gold':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'diamond',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#b8860b', fgGradientEndColor: '#ffd700', fgGradientAngle: 135,
        fgGradientMidColor: '#daa520',
        bgGradientEnabled: false, backgroundColor: '#1a1a2e', foregroundColor: '#ffd700',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#ffd700',
        frameTextColor: '#ffd700', frameText: 'PREMIUM', framePadding: 16, frameBorderWidth: 2,
        shadowEnabled: true, shadowColor: 'rgba(255,215,0,0.2)', shadowBlur: 10, shadowOffsetX: 0, shadowOffsetY: 0,
        logoEnabled: false, glowEnabled: true, glowColor: '#ffd700', glowIntensity: 12, glowSpread: 3,
        embossEnabled: true, embossDepth: 1, noiseEnabled: false, bgPattern: 'none',
      };

    case 'dark-mode':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#e5e7eb', backgroundColor: '#111827',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'pastel-dream':
      return {
        dotStyle: 'circle', finderStyle: 'leaf', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#a78bfa', fgGradientEndColor: '#f9a8d4', fgGradientAngle: 135,
        bgGradientEnabled: true, bgGradientType: 'linear',
        bgGradientStartColor: '#fdf4ff', bgGradientEndColor: '#fce7f3',
        foregroundColor: '#a78bfa', backgroundColor: '#fdf4ff',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'sunset':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#f97316', fgGradientEndColor: '#ef4444', fgGradientAngle: 180,
        fgGradientMidColor: '#eab308',
        bgGradientEnabled: true, bgGradientType: 'linear',
        bgGradientStartColor: '#fef3c7', bgGradientEndColor: '#fed7aa',
        foregroundColor: '#f97316', backgroundColor: '#fef3c7',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'ocean-deep':
      return {
        dotStyle: 'circle', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#0ea5e9', fgGradientEndColor: '#0369a1', fgGradientAngle: 180,
        bgGradientEnabled: true, bgGradientType: 'radial',
        bgGradientStartColor: '#e0f2fe', bgGradientEndColor: '#bae6fd',
        foregroundColor: '#0284c7', backgroundColor: '#e0f2fe',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'wave',
        bgPatternColor: '#bae6fd', bgPatternOpacity: 0.2, bgPatternScale: 1.0,
      };

    case 'forest':
      return {
        dotStyle: 'hexagon', finderStyle: 'hexagon', finderInnerStyle: 'hexagon',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#15803d', fgGradientEndColor: '#22c55e', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#f0fdf4', foregroundColor: '#15803d',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'geometric',
        bgPatternColor: '#bbf7d0', bgPatternOpacity: 0.15, bgPatternScale: 1.0,
      };

    case 'candy':
      return {
        dotStyle: 'star', finderStyle: 'circle', finderInnerStyle: 'heart',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#ec4899', fgGradientEndColor: '#8b5cf6', fgGradientAngle: 135,
        fgGradientMidColor: '#f472b6',
        bgGradientEnabled: false, backgroundColor: '#fdf2f8', foregroundColor: '#ec4899',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'dots',
        bgPatternColor: '#fce7f3', bgPatternOpacity: 0.2, bgPatternScale: 1.0,
      };

    case 'cyberpunk':
      return {
        dotStyle: 'square', finderStyle: 'diamond', finderInnerStyle: 'diamond',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#f0abfc', fgGradientEndColor: '#22d3ee', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#0c0a1d', foregroundColor: '#f0abfc',
        frameEnabled: false, shadowEnabled: true,
        shadowColor: 'rgba(240,171,252,0.4)', shadowBlur: 20, shadowOffsetX: 0, shadowOffsetY: 0,
        logoEnabled: false, glowEnabled: true, glowColor: '#f0abfc', glowIntensity: 18, glowSpread: 4,
        embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.06, bgPattern: 'grid',
        bgPatternColor: '#581c87', bgPatternOpacity: 0.1, bgPatternScale: 1.0,
      };

    case 'art-deco':
      return {
        dotStyle: 'diamond', finderStyle: 'octagon', finderInnerStyle: 'diamond',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#1c1917', fgGradientEndColor: '#78716c', fgGradientAngle: 135,
        bgGradientEnabled: false, backgroundColor: '#fafaf9', foregroundColor: '#1c1917',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#1c1917',
        frameTextColor: '#1c1917', frameText: '', framePadding: 14, frameBorderWidth: 2,
        shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: true, embossDepth: 1, noiseEnabled: false, bgPattern: 'geometric',
        bgPatternColor: '#d6d3d1', bgPatternOpacity: 0.12, bgPatternScale: 1.0,
      };

    case 'vintage':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#78350f', backgroundColor: '#fef3c7',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#78350f',
        frameTextColor: '#92400e', frameText: '', framePadding: 14, frameBorderWidth: 2,
        shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.12, bgPattern: 'none',
      };

    case 'tech-blue':
      return {
        dotStyle: 'square', finderStyle: 'square', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#1d4ed8', fgGradientEndColor: '#3b82f6', fgGradientAngle: 180,
        bgGradientEnabled: false, backgroundColor: '#eff6ff', foregroundColor: '#1d4ed8',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'grid',
        bgPatternColor: '#bfdbfe', bgPatternOpacity: 0.15, bgPatternScale: 1.0,
      };

    case 'rose-gold':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#be185d', fgGradientEndColor: '#f9a8d4', fgGradientAngle: 135,
        fgGradientMidColor: '#e11d48',
        bgGradientEnabled: false, backgroundColor: '#fff1f2', foregroundColor: '#be185d',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#be185d',
        frameTextColor: '#ffffff', frameText: '', framePadding: 12, frameBorderWidth: 2,
        shadowEnabled: true, shadowColor: 'rgba(190,24,93,0.15)', shadowBlur: 8, shadowOffsetX: 0, shadowOffsetY: 2,
        logoEnabled: false, glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'matte':
      return {
        dotStyle: 'square', finderStyle: 'square', finderInnerStyle: 'square',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#404040', backgroundColor: '#e5e5e5',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'glassmorphism':
      return {
        dotStyle: 'circle', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'radial',
        fgGradientStartColor: '#818cf8', fgGradientEndColor: '#6366f1', fgGradientAngle: 0,
        bgGradientEnabled: true, bgGradientType: 'linear',
        bgGradientStartColor: '#e0e7ff', bgGradientEndColor: '#c7d2fe',
        foregroundColor: '#6366f1', backgroundColor: '#e0e7ff',
        frameEnabled: true, frameStyle: 'bottom-header', frameColor: 'rgba(255,255,255,0.4)',
        frameTextColor: '#4f46e5', frameText: '', framePadding: 16, frameBorderWidth: 1,
        shadowEnabled: true, shadowColor: 'rgba(99,102,241,0.2)', shadowBlur: 20, shadowOffsetX: 0, shadowOffsetY: 4,
        logoEnabled: false, glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'gradient-pop':
      return {
        dotStyle: 'rounded', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#f43f5e', fgGradientEndColor: '#f97316', fgGradientAngle: 135,
        fgGradientMidColor: '#eab308',
        bgGradientEnabled: false, backgroundColor: '#ffffff', foregroundColor: '#f43f5e',
        frameEnabled: false, shadowEnabled: true,
        shadowColor: 'rgba(244,63,94,0.25)', shadowBlur: 12, shadowOffsetX: 0, shadowOffsetY: 4,
        logoEnabled: false, glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'monochrome':
      return {
        dotStyle: 'square', finderStyle: 'square', finderInnerStyle: 'square',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#000000', backgroundColor: '#ffffff',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
        dotSizeRatio: 0.85, dotGapSize: 0.15,
      };

    case 'earth-tone':
      return {
        dotStyle: 'hexagon', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: false, bgGradientEnabled: false,
        foregroundColor: '#92400e', backgroundColor: '#fef3c7',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.05, bgPattern: 'crosshatch',
        bgPatternColor: '#d97706', bgPatternOpacity: 0.08, bgPatternScale: 1.0,
      };

    case 'rainbow':
      return {
        dotStyle: 'circle', finderStyle: 'circle', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#ef4444', fgGradientEndColor: '#8b5cf6', fgGradientAngle: 135,
        fgGradientMidColor: '#eab308',
        bgGradientEnabled: false, backgroundColor: '#ffffff', foregroundColor: '#ef4444',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: false, bgPattern: 'none',
      };

    case 'galaxy':
      return {
        dotStyle: 'star', finderStyle: 'circle', finderInnerStyle: 'star',
        fgGradientEnabled: true, fgGradientType: 'radial',
        fgGradientStartColor: '#c084fc', fgGradientEndColor: '#1e1b4b', fgGradientAngle: 0,
        bgGradientEnabled: true, bgGradientType: 'radial',
        bgGradientStartColor: '#1e1b4b', bgGradientEndColor: '#0c0a1d',
        foregroundColor: '#c084fc', backgroundColor: '#0c0a1d',
        frameEnabled: false, shadowEnabled: true,
        shadowColor: 'rgba(192,132,252,0.3)', shadowBlur: 15, shadowOffsetX: 0, shadowOffsetY: 0,
        logoEnabled: false, glowEnabled: true, glowColor: '#c084fc', glowIntensity: 15, glowSpread: 3,
        embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.08, bgPattern: 'dots',
        bgPatternColor: '#a78bfa', bgPatternOpacity: 0.15, bgPatternScale: 1.5,
      };

    case 'marble':
      return {
        dotStyle: 'rounded', finderStyle: 'rounded', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#57534e', fgGradientEndColor: '#a8a29e', fgGradientAngle: 135,
        bgGradientEnabled: true, bgGradientType: 'radial',
        bgGradientStartColor: '#fafaf9', bgGradientEndColor: '#e7e5e4',
        foregroundColor: '#57534e', backgroundColor: '#fafaf9',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: true, embossDepth: 1, noiseEnabled: true, noiseIntensity: 0.04, bgPattern: 'noise',
        bgPatternColor: '#a8a29e', bgPatternOpacity: 0.06, bgPatternScale: 1.0,
      };

    case 'wood':
      return {
        dotStyle: 'rounded', finderStyle: 'square', finderInnerStyle: 'rounded',
        fgGradientEnabled: true, fgGradientType: 'linear',
        fgGradientStartColor: '#78350f', fgGradientEndColor: '#92400e', fgGradientAngle: 90,
        bgGradientEnabled: false, backgroundColor: '#fef3c7', foregroundColor: '#78350f',
        frameEnabled: true, frameStyle: 'bottom-frame', frameColor: '#92400e',
        frameTextColor: '#fef3c7', frameText: '', framePadding: 10, frameBorderWidth: 3,
        shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: true, embossDepth: 2, noiseEnabled: true, noiseIntensity: 0.1, bgPattern: 'lines',
        bgPatternColor: '#d97706', bgPatternOpacity: 0.1, bgPatternScale: 1.0,
      };

    case 'watercolor':
      return {
        dotStyle: 'circle', finderStyle: 'leaf', finderInnerStyle: 'circle',
        fgGradientEnabled: true, fgGradientType: 'radial',
        fgGradientStartColor: '#3b82f6', fgGradientEndColor: '#93c5fd', fgGradientAngle: 0,
        bgGradientEnabled: true, bgGradientType: 'radial',
        bgGradientStartColor: '#eff6ff', bgGradientEndColor: '#dbeafe',
        foregroundColor: '#3b82f6', backgroundColor: '#eff6ff',
        frameEnabled: false, shadowEnabled: false, logoEnabled: false,
        glowEnabled: false, embossEnabled: false, noiseEnabled: true, noiseIntensity: 0.06, bgPattern: 'wave',
        bgPatternColor: '#93c5fd', bgPatternOpacity: 0.12, bgPatternScale: 1.5,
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
  } catch {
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
export function generateCustomSVG(options: CustomQROptions): string {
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
    layout = {
      canvasWidth: options.size,
      canvasHeight: options.size,
      qrX: 0, qrY: 0,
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
    parts.push(`<filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">`);
    parts.push(`<feDropShadow dx="${options.shadowOffsetX}" dy="${options.shadowOffsetY}" stdDeviation="${options.shadowBlur}" flood-color="${options.shadowColor}"/>`);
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

    if (standardFrameStyles.includes(options.frameStyle)) {
      // Standard rounded rect frame
      parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="${cr}" fill="${options.frameColor}"/>`);
      parts.push(`<rect x="${bw}" y="${bw}" width="${W - 2 * bw}" height="${H - 2 * bw - (options.frameText ? 40 : 0)}" rx="${Math.max(cr - bw, 0)}" fill="${options.backgroundColor}"/>`);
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
  if (!options.frameEnabled || !options.shadowEnabled) {
    parts.push(`<rect x="${layout.qrX}" y="${layout.qrY}" width="${layout.qrSize}" height="${layout.qrSize}" fill="${options.backgroundColor}"/>`);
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
    parts.push(svgFinderPattern(options.finderStyle, options.finderInnerStyle, pos.x, pos.y, moduleSize, finderFill, options.backgroundColor, innerEyeFill));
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
    case 'square':
      return `<rect x="${x + o + 0.5}" y="${y + o + 0.5}" width="${s}" height="${s}" fill="${fill}"/>`;
    case 'rounded': {
      const r = s * cornerRadius;
      return `<rect x="${x + o}" y="${y + o}" width="${s}" height="${s}" rx="${r}" fill="${fill}"/>`;
    }
    case 'circle': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<circle cx="${cx}" cy="${cy}" r="${s / 2}" fill="${fill}"/>`;
    }
    case 'diamond': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const half = s / 2;
      return `<polygon points="${cx},${cy - half} ${cx + half},${cy} ${cx},${cy + half} ${cx - half},${cy}" fill="${fill}"/>`;
    }
    case 'dot': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      return `<circle cx="${cx}" cy="${cy}" r="${(s / 2) * 0.75}" fill="${fill}"/>`;
    }
    case 'star':
    case 'heart':
    case 'hexagon':
    case 'triangle':
    case 'cross':
    case 'leaf':
    case 'arrow':
    case 'drop':
    case 'clover':
    case 'kite':
    case 'octagon':
    case 'pentagon':
    case 'flower':
    case 'gear':
    case 'crystal':
    case 'wave':
    case 'pixel':
    case 'rounded-extra':
    case 'square-outline':
    case 'circle-outline':
    case 'diamond-outline':
    case 'star-outline':
    case 'heart-outline':
    case 'hexagon-outline':
    case 'star-4':
    case 'star-6':
    case 'star-8':
    case 'asterisk':
    case 'spiral':
    case 'pin':
    case 'crescent':
    case 'capsule':
    case 'squircle':
    case 'teardrop':
    case 'parallelogram':
    case 'zigzag':
    case 'dots-grid':
    default:
      // Fallback to rounded rect for complex shapes in SVG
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

  parts.push(`<g>`); // Finder group

  switch (style) {
    case 'circle': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'rounded': {
      const outerR = moduleSize * 1.4;
      const gapR = moduleSize * 0.8;
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" rx="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" rx="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'diamond': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<polygon points="${cx},${cy - outerR} ${cx + outerR},${cy} ${cx},${cy + outerR} ${cx - outerR},${cy}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${cx},${cy - gapR} ${cx + gapR},${cy} ${cx},${cy + gapR} ${cx - gapR},${cy}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'square': {
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'leaf': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      // Leaf shape approximation using ellipse
      parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${outerR}" ry="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${gapR}" ry="${gapR}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'hexagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<polygon points="${svgHexPoints(cx, cy, outerR)}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${svgHexPoints(cx, cy, gapR)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'star': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      parts.push(`<polygon points="${svgStarPoints(cx, cy, fullSize / 2 * 1.03, (fullSize - 2 * moduleSize) / 2, 6)}" fill="${fgFill}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'heart': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2 + fullSize * 0.02; // slight downward shift for visual center
      const outerSize = fullSize * 0.5;
      const innerSize = (fullSize - 2 * moduleSize) * 0.42;
      parts.push(`<path d="${svgHeartPath(cx, cy, outerSize)}" fill="${fgFill}"/>`);
      parts.push(`<path d="${svgHeartPath(cx, cy, innerSize)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'bullseye': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - moduleSize}" fill="${bgColor}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - 2 * moduleSize}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${fullSize / 2 - 3 * moduleSize}" fill="${bgColor}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${moduleSize}" fill="${fgFill}"/>`);
      break;
    }
    case 'octagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<polygon points="${svgOctPoints(cx, cy, outerR)}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${svgOctPoints(cx, cy, gapR)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'pentagon': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<polygon points="${svgPentPoints(cx, cy, outerR)}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${svgPentPoints(cx, cy, gapR)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'petal': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.02;
      const innerR = (fullSize - 2 * moduleSize) / 2 * 0.98;
      parts.push(`<path d="${svgFlowerPath(cx, cy, outerR, 6)}" fill="${fgFill}"/>`);
      parts.push(`<path d="${svgFlowerPath(cx, cy, innerR, 6)}" fill="${bgColor}"/>`);
      parts.push(svgFinderInner(innerStyle, px + 2 * moduleSize, py + 2 * moduleSize, 3 * moduleSize, innerFg));
      break;
    }
    case 'square-circle': {
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
      const icx = px + fullSize / 2;
      const icy = py + fullSize / 2;
      parts.push(`<circle cx="${icx}" cy="${icy}" r="${(3 * moduleSize) / 2}" fill="${fgFill}"/>`);
      break;
    }
    case 'circle-square': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${gapR}" fill="${bgColor}"/>`);
      parts.push(`<rect x="${px + 2 * moduleSize}" y="${py + 2 * moduleSize}" width="${3 * moduleSize}" height="${3 * moduleSize}" fill="${fgFill}"/>`);
      break;
    }
    case 'rounded-circle': {
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" rx="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" rx="${innerR}" fill="${bgColor}"/>`);
      const icx = px + fullSize / 2;
      const icy = py + fullSize / 2;
      parts.push(`<circle cx="${icx}" cy="${icy}" r="${(3 * moduleSize) / 2}" fill="${fgFill}"/>`);
      break;
    }
    case 'rounded-square': {
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" rx="${outerR}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" rx="${innerR}" fill="${bgColor}"/>`);
      parts.push(`<rect x="${px + 2 * moduleSize}" y="${py + 2 * moduleSize}" width="${3 * moduleSize}" height="${3 * moduleSize}" fill="${fgFill}"/>`);
      break;
    }
    case 'diamond-ring': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const innerR = (3 * moduleSize) / 2;
      parts.push(`<polygon points="${cx},${cy - outerR} ${cx + outerR},${cy} ${cx},${cy + outerR} ${cx - outerR},${cy}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${cx},${cy - gapR} ${cx + gapR},${cy} ${cx},${cy + gapR} ${cx - gapR},${cy}" fill="${bgColor}"/>`);
      parts.push(`<polygon points="${cx},${cy - innerR} ${cx + innerR},${cy} ${cx},${cy + innerR} ${cx - innerR},${cy}" fill="${fgFill}"/>`);
      break;
    }
    case 'hexagon-ring': {
      const cx = px + fullSize / 2;
      const cy = py + fullSize / 2;
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const innerR = (3 * moduleSize) / 2;
      parts.push(`<polygon points="${svgHexPoints(cx, cy, outerR)}" fill="${fgFill}"/>`);
      parts.push(`<polygon points="${svgHexPoints(cx, cy, gapR)}" fill="${bgColor}"/>`);
      parts.push(`<polygon points="${svgHexPoints(cx, cy, innerR)}" fill="${fgFill}"/>`);
      break;
    }
    // Complex patterns that fall through to simplified square rendering in SVG
    case 'cross':
    case 'eye':
    case 'shield':
    case 'corner-cut':
    case 'inverted':
    case 'dot':
    case 'dots-ring':
    case 'square-ring':
    case 'frame-only':
    case 'star-star':
    case 'dots-square':
    case 'line-frame':
    case 'bold-frame':
    case 'double-ring':
    case 'crosshair':
    case 'target':
    case 'blob':
    case 'pixel-frame':
    case 'neon-frame':
    case 'dashed-frame':
    case 'arrow-finder':
    case 'minimal-dots':
    default: {
      parts.push(`<rect x="${px}" y="${py}" width="${fullSize}" height="${fullSize}" fill="${fgFill}"/>`);
      parts.push(`<rect x="${px + moduleSize}" y="${py + moduleSize}" width="${fullSize - 2 * moduleSize}" height="${fullSize - 2 * moduleSize}" fill="${bgColor}"/>`);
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
      return `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r}" fill="${fgFill}"/>`;
    case 'cross':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.08}" fill="${fgFill}"/>`;
    case 'squircle':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.25}" fill="${fgFill}"/>`;
    case 'capsule':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size / 2}" fill="${fgFill}"/>`;
    case 'arrow': {
      return `<polygon points="${cx},${y} ${x + size},${cy + size * 0.3} ${cx},${y + size} ${x},${cy + size * 0.3}" fill="${fgFill}"/>`;
    }
    case 'shield':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.1}" fill="${fgFill}"/>`;
    case 'crescent':
      return `<circle cx="${cx}" cy="${cy}" r="${r * 0.85}" fill="${fgFill}"/>`;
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

  return encoder.finish();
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
  ctx.drawImage(img, 0, 0);
  return canvas;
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

  // Replace QR placeholder with the QR image
  const qrImageElement = `<image href="${qrDataUrl}" x="${template.qrViewBox.x}" y="${template.qrViewBox.y}" width="${template.qrViewBox.width}" height="${template.qrViewBox.height}" preserveAspectRatio="xMidYMid meet"/>`;
  svgStr = svgStr.replace('<!-- QR_PLACEHOLDER -->', qrImageElement);

  // ── Replace text placeholder with the fully-styled CTA text ──
  const rawText = frameText ? frameText.trim() : '';
  if (!rawText) {
    svgStr = svgStr.replace('<!-- TEXT_PLACEHOLDER -->', '');
    return svgStr;
  }

  // Apply uppercase transform
  const displayText = textOptions?.uppercase ? rawText.toUpperCase() : rawText;
  const escapedText = escapeXml(displayText);

  // Resolve font family
  const fontFamily = resolveFontFamily(textOptions?.font);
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

/** Trigger a browser download for a Blob. */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(a); } catch { /* removed */ }
      URL.revokeObjectURL(url);
    }, 100);
  });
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
%%Creator: QRForge PRO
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
 */
function convertCanvasToPDF(canvas: HTMLCanvasElement): Blob {
  const w = canvas.width;
  const h = canvas.height;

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
  // Object 3: Page
  const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
  // Object 4: Image (DCTDecode = JPEG)
  const obj4Header = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`;
  const obj4Footer = '\nendstream\nendobj\n';
  // Object 5: Content stream (draw image)
  const contentStream = `q\n${w} 0 0 ${h} 0 0 cm\n/Im1 Do\nQ\n`;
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
}): Promise<{ canvas: HTMLCanvasElement; svg?: string }> {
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
  ctx.drawImage(img, 0, 0);
  return { canvas };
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
}): Promise<void> {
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

  const renderOpts = {
    ...qrOptions,
    size,
    transparent: fmt === 'PNGTRANSPARENT',
    frameEnabled,
    frameStyle,
    frameColor,
    frameTextColor,
    frameText,
    frameTextOptions,
  };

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
        svgStr = generateCustomSVG({ ...qrOptions, size });
      }
    } else {
      svgStr = generateCustomSVG({ ...qrOptions, size });
    }

    if (fmt === 'SVG') {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      downloadBlob(blob, `${safeName}.svg`);
      return;
    }
    // EPS
    const epsStr = convertSVGtoEPS(svgStr);
    const blob = new Blob([epsStr], { type: 'application/postscript' });
    downloadBlob(blob, `${safeName}.eps`);
    return;
  }

  // Raster formats: PNG, JPG, WebP, PNG-Transparent, PDF
  const { canvas } = await generateCustomQRCanvas(renderOpts);

  if (fmt === 'PDF') {
    const pdfBlob = convertCanvasToPDF(canvas);
    downloadBlob(pdfBlob, `${safeName}.pdf`);
    return;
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
    return;
  }

  if (fmt === 'WEBP') {
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeName}.webp`);
    }, 'image/webp', 0.92);
    return;
  }

  if (fmt === 'PNGTRANSPARENT') {
    // Re-render with transparent background (already handled in renderOpts)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${safeName}.png`);
    }, 'image/png');
    return;
  }

  // Default: PNG
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${safeName}.png`);
  }, 'image/png');
}
