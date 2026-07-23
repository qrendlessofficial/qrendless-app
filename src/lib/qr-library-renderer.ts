/**
 * QREndless - QR Code Styling Library Renderer
 * Wraps the qr-code-styling library for premium QR code rendering
 * 
 * Provides:
 * - 6 neighbor-aware dot types (square, dots, rounded, extra-rounded, classy, classy-rounded)
 * - 20 premium corner square types (maps to library's 3 native types for rendering)
 * - 20 premium corner dot types (maps to library's 2 native types for rendering)
 * - Per-component colors and gradients
 * - Background round (circular background)
 * - Circle shape with extra dots
 * - Image/logo with hideBackgroundDots
 * - SVG and Canvas export
 */

import type { DotType as LibDotType, CornerSquareType as LibCornerSquareType, CornerDotType as LibCornerDotType, Options as LibOptions, Extension as LibExtension } from 'qr-code-styling';
import type { CornerSquareType, CornerDotType } from './customize-store';
import { logger } from '@/lib/logger';

// Re-export library dot type for use in components
export type { DotType as LibDotType } from 'qr-code-styling';
// Re-export our expanded corner types
export type { CornerSquareType, CornerDotType } from './customize-store';

export interface LibraryGradientOptions {
  enabled: boolean;
  type: 'linear' | 'radial';
  startColor: string;
  endColor: string;
  rotation: number;  // in radians
}

export interface LibraryQROptions {
  data: string;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  size: number;  // output size in px

  // Dot options
  dotType: LibDotType;
  dotsColor: string;
  dotsGradient: LibraryGradientOptions;

  // Corner square options (expanded 20 premium types)
  cornerSquareType: CornerSquareType;
  cornerSquareColor: string;
  cornerSquareGradient: LibraryGradientOptions;

  // Corner dot options (expanded 20 premium types)
  cornerDotType: CornerDotType;
  cornerDotColor: string;
  cornerDotGradient: LibraryGradientOptions;

  // Background options
  backgroundColor: string;
  backgroundRound: number;  // 0-1, 1 = circle
  backgroundGradient?: LibraryGradientOptions;

  // Shape
  shape: 'square' | 'circle';

  // Image/Logo
  imageDataUrl: string | null;
  hideBackgroundDots: boolean;
  imageSize: number;  // 0.1 - 0.5
  imageMargin: number;

  // Margin
  margin: number;

  // Preview mode (smaller size for faster rendering)
  previewMode?: boolean;
}

export interface LibraryQRResult {
  success: boolean;
  dataUrl?: string;
  svgString?: string;
  error?: string;
}

// Mapping from our DotStyle to library DotType
// Only these 6 types are natively supported by the library
const LIBRARY_DOT_TYPES: Record<string, LibDotType> = {
  'square': 'square',
  'dots': 'dots',
  'rounded': 'rounded',
  'extra-rounded': 'extra-rounded',
  'classy': 'classy',
  'classy-rounded': 'classy-rounded',
  // Map our custom types to closest library equivalent
  'circle': 'dots',        // circle maps to dots
  'dot': 'dots',           // dot maps to dots
  'rounded-extra': 'extra-rounded',  // closest
};

export function isLibraryDotType(style: string): boolean {
  return style in LIBRARY_DOT_TYPES;
}

export function mapToLibDotType(style: string): LibDotType {
  return LIBRARY_DOT_TYPES[style] || 'square';
}

// ─── Connected Dot Styles (rendered by qr-code-styling library with neighbor awareness) ───
const CONNECTED_DOT_STYLES = ['square', 'rounded', 'extra-rounded', 'classy', 'classy-rounded', 'dots'];

export function isConnectedDotStyle(style: string): boolean {
  return CONNECTED_DOT_STYLES.includes(style);
}

// Mapping from our expanded CornerSquareType → library's native CornerSquareType
// The library only supports 3 types: 'square', 'dot', 'extra-rounded'
// We map our 20 premium types to the closest library equivalent
export function mapCornerSquareToLib(type: CornerSquareType): LibCornerSquareType {
  switch (type) {
    case 'dot':
    case 'dashed-ring':
    case 'neon-ring':
    case 'blob':
    case 'target':
    case 'compass':
    case 'dot-frame':
    case 'rosette':
    case 'morph':
    case 'ribbon':
      return 'dot';
    case 'extra-rounded':
    case 'rounded-square':
    case 'leaf':
    case 'petal':
    case 'flower':
      return 'extra-rounded';
    case 'squircle':
    case 'chamfer':
    case 'spin':
    case 'bold-frame':
    case 'line-frame':
    case 'bracket':
    case 'double-diamond':
    case 'chevron':
    case 'star-8':
    case 'starburst':
    case 'crown':
    case 'pentagon':
    case 'cross-star':
    case 'arrow-head':
      return 'square';
    // All others map to 'square' as the closest base
    default:
      return 'square';
  }
}

// Mapping from our expanded CornerDotType → library's native CornerDotType
// The library only supports 2 types: 'dot', 'square'
export function mapCornerDotToLib(type: CornerDotType): LibCornerDotType {
  switch (type) {
    case 'dot':
    case 'rounded':
    case 'diamond':
    case 'hexagon':
    case 'star-4':
    case 'star-6':
    case 'heart':
    case 'triangle':
    case 'pentagon':
    case 'octagon':
    case 'leaf':
    case 'cross':
    case 'flower':
    case 'gear':
    case 'crystal':
    case 'shield':
    case 'arrow':
    case 'drop':
    case 'kite':
    case 'star-8':
    case 'starburst':
    case 'crescent':
    case 'pin':
    case 'asterisk':
    case 'teardrop':
    case 'lightning':
    case 'crown-dot':
    case 'compass-dot':
    case 'ring-dot':
    case 'chevron-dot':
    case 'arrow-up':
    case 'diamond-ring':
    case 'hex-dot':
    case 'cross-dot':
    case 'wave-dot':
    case 'rosette-dot':
      return 'dot';
    case 'squircle':
    case 'capsule':
    case 'spin-dot':
      return 'square';
    case 'square':
    default:
      return 'square';
  }
}

// ─── Premium Corner Type Detection ────────────────────────────────────────────
// Types that are natively supported by the qr-code-styling library
const NATIVE_CORNER_SQUARE_TYPES = new Set<string>(['square', 'dot', 'extra-rounded']);
const NATIVE_CORNER_DOT_TYPES = new Set<string>(['dot', 'square']);

function isPremiumCornerSquare(type: CornerSquareType): boolean {
  return !NATIVE_CORNER_SQUARE_TYPES.has(type);
}

function isPremiumCornerDot(type: CornerDotType): boolean {
  return !NATIVE_CORNER_DOT_TYPES.has(type);
}

// FINDER_SIZE = 7 modules for QR finder pattern
const FINDER_SIZE = 7;

// ─── Subpath Helpers (for evenodd ring rendering) ──────────────────────────────

function addRectSubpath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

function addCircleSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.moveTo(cx + r, cy);
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
}

function addRoundedRectSubpath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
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

function addDiamondSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, half: number): void {
  ctx.moveTo(cx, cy - half);
  ctx.lineTo(cx + half, cy);
  ctx.lineTo(cx, cy + half);
  ctx.lineTo(cx - half, cy);
  ctx.closePath();
}

function addHexagonSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addOctagonSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addPentagonSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function addStarSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points: number): void {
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

function addLeafSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
  ctx.moveTo(cx, cy - radius);
  ctx.bezierCurveTo(cx + radius * 0.65, cy - radius, cx + radius, cy - radius * 0.65, cx + radius, cy);
  ctx.bezierCurveTo(cx + radius, cy + radius * 0.65, cx + radius * 0.65, cy + radius, cx, cy + radius);
  ctx.bezierCurveTo(cx - radius * 0.65, cy + radius, cx - radius, cy + radius * 0.65, cx - radius, cy);
  ctx.bezierCurveTo(cx - radius, cy - radius * 0.65, cx - radius * 0.65, cy - radius, cx, cy - radius);
  ctx.closePath();
}

function addFlowerSubpath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, petals: number): void {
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

function addShieldOuterSubpath(ctx: CanvasRenderingContext2D, px: number, py: number, fullSize: number, moduleSize: number): void {
  const cx = px + fullSize / 2;
  ctx.moveTo(px + moduleSize, py);
  ctx.lineTo(px + fullSize - moduleSize, py);
  ctx.lineTo(px + fullSize, py + moduleSize);
  ctx.lineTo(px + fullSize, py + fullSize - moduleSize * 2);
  ctx.quadraticCurveTo(cx, py + fullSize + moduleSize, px, py + fullSize - moduleSize * 2);
  ctx.lineTo(px, py + moduleSize);
  ctx.closePath();
}

function addShieldInnerSubpath(ctx: CanvasRenderingContext2D, px: number, py: number, fullSize: number, moduleSize: number): void {
  const cx = px + fullSize / 2;
  ctx.moveTo(px + 2 * moduleSize, py + moduleSize);
  ctx.lineTo(px + fullSize - 2 * moduleSize, py + moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + 2 * moduleSize);
  ctx.lineTo(px + fullSize - moduleSize, py + fullSize - 2 * moduleSize);
  ctx.quadraticCurveTo(cx, py + fullSize, px + moduleSize, py + fullSize - 2 * moduleSize);
  ctx.lineTo(px + moduleSize, py + 2 * moduleSize);
  ctx.closePath();
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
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

function gearPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, teeth: number): void {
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

function heartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.55);
  ctx.bezierCurveTo(cx - s * 0.05, cy + s * 0.35, cx - s * 0.65, cy + s * 0.15, cx - s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx - s * 0.65, cy - s * 0.45, cx - s * 0.25, cy - s * 0.55, cx, cy - s * 0.25);
  ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.55, cx + s * 0.65, cy - s * 0.45, cx + s * 0.65, cy - s * 0.1);
  ctx.bezierCurveTo(cx + s * 0.65, cy + s * 0.15, cx + s * 0.05, cy + s * 0.35, cx, cy + s * 0.55);
  ctx.closePath();
}

function dropPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.bezierCurveTo(cx + size * 0.6, cy - size * 0.3, cx + size * 0.7, cy + size * 0.3, cx, cy + size * 0.8);
  ctx.bezierCurveTo(cx - size * 0.7, cy + size * 0.3, cx - size * 0.6, cy - size * 0.3, cx, cy - size);
  ctx.closePath();
}

function crossPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, thickness: number): void {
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

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points: number): void {
  ctx.beginPath();
  addStarSubpath(ctx, cx, cy, outerR, innerR, points);
}

/**
 * Draw a premium corner overlay on the canvas.
 * Called after the library renders the QR with mapped corner types.
 * Overlays the actual premium corner shapes.
 */
function drawPremiumCornerOverlay(
  ctx: CanvasRenderingContext2D,
  cornerSquareType: CornerSquareType,
  cornerDotType: CornerDotType,
  px: number, py: number,
  moduleSize: number,
  cornerSquareColor: string,
  cornerDotColor: string,
  bgColor: string
): void {
  const fullSize = FINDER_SIZE * moduleSize;
  const cx = px + fullSize / 2;
  const cy = py + fullSize / 2;

  // Clear the finder area (7×7 finder + 1 module border on each side)
  ctx.fillStyle = bgColor;
  ctx.fillRect(px - moduleSize, py - moduleSize, fullSize + 2 * moduleSize, fullSize + 2 * moduleSize);

  // Draw outer ring (corner square)
  const sqFill = cornerSquareColor;
  switch (cornerSquareType) {
    case 'square': {
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03);
      addRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'dot': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'extra-rounded': {
      const outerR = moduleSize * 2.5;
      const innerR = outerR - moduleSize;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      roundedRectPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill();
      break;
    }
    case 'rounded-square': {
      const outerR = moduleSize * 1.4;
      const innerR = outerR - moduleSize;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addRoundedRectSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, fullSize + moduleSize * 0.03, outerR);
      addRoundedRectSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      roundedRectPath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize, innerR);
      ctx.fill();
      break;
    }
    case 'diamond': {
      const outerHalf = fullSize / 2 * 1.03;
      const gapHalf = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addDiamondSubpath(ctx, cx, cy, outerHalf);
      addDiamondSubpath(ctx, cx, cy, gapHalf);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addDiamondSubpath(ctx, cx, cy, gapHalf);
      ctx.fill();
      break;
    }
    case 'hexagon': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addHexagonSubpath(ctx, cx, cy, outerR);
      addHexagonSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addHexagonSubpath(ctx, cx, cy, gapR);
      ctx.fill();
      break;
    }
    case 'octagon': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addOctagonSubpath(ctx, cx, cy, outerR);
      addOctagonSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addOctagonSubpath(ctx, cx, cy, gapR);
      ctx.fill();
      break;
    }
    case 'shield': {
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addShieldOuterSubpath(ctx, px - moduleSize * 0.015, py - moduleSize * 0.015, fullSize + moduleSize * 0.03, moduleSize);
      addShieldInnerSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, moduleSize);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addShieldInnerSubpath(ctx, px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, moduleSize);
      ctx.fill();
      break;
    }
    case 'leaf': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addLeafSubpath(ctx, cx, cy, outerR);
      addLeafSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addLeafSubpath(ctx, cx, cy, gapR);
      ctx.fill();
      break;
    }
    case 'star-4': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, outerR, outerR * 0.5, 4);
      addStarSubpath(ctx, cx, cy, gapR, gapR * 0.5, 4);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, gapR, gapR * 0.5, 4);
      ctx.fill();
      break;
    }
    case 'star-6': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, outerR, outerR * 0.55, 6);
      addStarSubpath(ctx, cx, cy, gapR, gapR * 0.55, 6);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addStarSubpath(ctx, cx, cy, gapR, gapR * 0.55, 6);
      ctx.fill();
      break;
    }
    case 'flower': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addFlowerSubpath(ctx, cx, cy, outerR, 6);
      addFlowerSubpath(ctx, cx, cy, gapR, 6);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addFlowerSubpath(ctx, cx, cy, gapR, 6);
      ctx.fill();
      break;
    }
    case 'gear': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      gearPath(ctx, cx, cy, outerR, outerR * 0.7, 8);
      gearPath(ctx, cx, cy, gapR, gapR * 0.7, 8);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      gearPath(ctx, cx, cy, gapR, gapR * 0.7, 8);
      ctx.fill();
      break;
    }
    case 'crosshair': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const lineW = moduleSize * 0.4;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillRect(cx - lineW / 2, py - moduleSize * 0.015, lineW, fullSize + moduleSize * 0.03);
      ctx.fillRect(px - moduleSize * 0.015, cy - lineW / 2, fullSize + moduleSize * 0.03, lineW);
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'heart': {
      const outerS = fullSize * 0.5 * 1.03;
      const gapS = (fullSize - 2 * moduleSize) * 0.5;
      ctx.fillStyle = sqFill;
      heartPath(ctx, cx, cy, outerS);
      ctx.fill();
      ctx.fillStyle = bgColor;
      heartPath(ctx, cx, cy, gapS);
      ctx.fill();
      break;
    }
    case 'petal': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addFlowerSubpath(ctx, cx, cy, outerR, 4);
      addFlowerSubpath(ctx, cx, cy, gapR, 4);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      addFlowerSubpath(ctx, cx, cy, gapR, 4);
      ctx.fill();
      break;
    }
    case 'crystal': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      ctx.lineTo(cx + outerR * 0.6, cy - outerR * 0.3);
      ctx.lineTo(cx + outerR * 0.6, cy + outerR * 0.3);
      ctx.lineTo(cx, cy + outerR);
      ctx.lineTo(cx - outerR * 0.6, cy + outerR * 0.3);
      ctx.lineTo(cx - outerR * 0.6, cy - outerR * 0.3);
      ctx.closePath();
      ctx.moveTo(cx, cy - gapR);
      ctx.lineTo(cx + gapR * 0.6, cy - gapR * 0.3);
      ctx.lineTo(cx + gapR * 0.6, cy + gapR * 0.3);
      ctx.lineTo(cx, cy + gapR);
      ctx.lineTo(cx - gapR * 0.6, cy + gapR * 0.3);
      ctx.lineTo(cx - gapR * 0.6, cy - gapR * 0.3);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(cx, cy - gapR);
      ctx.lineTo(cx + gapR * 0.6, cy - gapR * 0.3);
      ctx.lineTo(cx + gapR * 0.6, cy + gapR * 0.3);
      ctx.lineTo(cx, cy + gapR);
      ctx.lineTo(cx - gapR * 0.6, cy + gapR * 0.3);
      ctx.lineTo(cx - gapR * 0.6, cy - gapR * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'neon-ring': {
      const outerR = fullSize / 2 * 1.03;
      const midR = (outerR + (fullSize - 2 * moduleSize) / 2) / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, outerR);
      addCircleSubpath(ctx, cx, cy, midR + moduleSize * 0.15);
      ctx.fill('evenodd');
      ctx.beginPath();
      addCircleSubpath(ctx, cx, cy, midR - moduleSize * 0.15);
      addCircleSubpath(ctx, cx, cy, gapR);
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dashed-ring': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const midR = (outerR + gapR) / 2;
      const thickness = (outerR - gapR) / 2;
      const numDashes = 24;
      ctx.fillStyle = sqFill;
      for (let i = 0; i < numDashes; i++) {
        const angle = (i / numDashes) * Math.PI * 2;
        const dashX = cx + Math.cos(angle) * midR;
        const dashY = cy + Math.sin(angle) * midR;
        ctx.beginPath();
        ctx.arc(dashX, dashY, thickness * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'blob': {
      const outerR = fullSize / 2 * 1.03;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const points = 8;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const wobble = 1 + 0.08 * Math.sin(angle * 3 + 1.5) * Math.cos(angle * 2);
        const bx = cx + Math.cos(angle) * outerR * wobble;
        const by = cy + Math.sin(angle) * outerR * wobble;
        if (i === 0) ctx.moveTo(bx, by);
        else {
          const prevAngle = ((i - 0.5) / points) * Math.PI * 2;
          const cpWobble = 1 + 0.08 * Math.sin(prevAngle * 3 + 1.5) * Math.cos(prevAngle * 2);
          const cpx = cx + Math.cos(prevAngle) * outerR * 1.04 * cpWobble;
          const cpy = cy + Math.sin(prevAngle) * outerR * 1.04 * cpWobble;
          ctx.quadraticCurveTo(cpx, cpy, bx, by);
        }
      }
      ctx.closePath();
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const wobble = 1 + 0.08 * Math.sin(angle * 3 + 1.5) * Math.cos(angle * 2);
        const bx = cx + Math.cos(angle) * gapR * wobble;
        const by = cy + Math.sin(angle) * gapR * wobble;
        if (i === 0) ctx.moveTo(bx, by);
        else {
          const prevAngle = ((i - 0.5) / points) * Math.PI * 2;
          const cpWobble = 1 + 0.08 * Math.sin(prevAngle * 3 + 1.5) * Math.cos(prevAngle * 2);
          const cpx = cx + Math.cos(prevAngle) * gapR * 1.04 * cpWobble;
          const cpy = cy + Math.sin(prevAngle) * gapR * 1.04 * cpWobble;
          ctx.quadraticCurveTo(cpx, cpy, bx, by);
        }
      }
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, gapR * 1.05, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    // ─── 20 NEW PREMIUM CORNER SQUARE TYPES ──────────────────────────────
    case 'squircle': {
      const outerR = fullSize / 2;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const n = 0.45;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle); const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * outerR;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * outerR;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle); const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * gapR;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * gapR;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const cosA = Math.cos(angle); const sinA = Math.sin(angle);
        const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * gapR;
        const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * gapR;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'target': {
      const outerR = fullSize / 2 * 1.03;
      const midR1 = outerR - moduleSize * 0.35;
      const midR2 = (fullSize - 2 * moduleSize) / 2 + moduleSize * 0.35;
      const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addCircleSubpath(ctx, cx, cy, outerR); addCircleSubpath(ctx, cx, cy, midR1); ctx.fill('evenodd');
      ctx.beginPath(); addCircleSubpath(ctx, cx, cy, midR2); addCircleSubpath(ctx, cx, cy, gapR); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'double-diamond': {
      const outerHalf = fullSize / 2 * 1.03;
      const gapHalf = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addDiamondSubpath(ctx, cx, cy, outerHalf); addDiamondSubpath(ctx, cx, cy, gapHalf); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addDiamondSubpath(ctx, cx, cy, gapHalf); ctx.fill();
      break;
    }
    case 'chevron': {
      const inset = moduleSize * 0.8;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      ctx.moveTo(px + inset, py); ctx.lineTo(px + fullSize / 2, py + fullSize / 2 - inset);
      ctx.lineTo(px + fullSize - inset, py); ctx.lineTo(px + fullSize, py + inset);
      ctx.lineTo(px + fullSize / 2 + inset, py + fullSize / 2);
      ctx.lineTo(px + fullSize, py + fullSize - inset);
      ctx.lineTo(px + fullSize - inset, py + fullSize);
      ctx.lineTo(px + fullSize / 2, py + fullSize / 2 + inset);
      ctx.lineTo(px + inset, py + fullSize);
      ctx.lineTo(px, py + fullSize - inset);
      ctx.lineTo(px + fullSize / 2 - inset, py + fullSize / 2);
      ctx.lineTo(px, py + inset);
      ctx.closePath();
      const iInset = moduleSize * 1.8;
      ctx.moveTo(px + iInset, py + moduleSize); ctx.lineTo(px + fullSize / 2, py + fullSize / 2 - iInset + moduleSize);
      ctx.lineTo(px + fullSize - iInset, py + moduleSize); ctx.lineTo(px + fullSize - moduleSize, py + iInset);
      ctx.lineTo(px + fullSize / 2 + iInset - moduleSize, py + fullSize / 2);
      ctx.lineTo(px + fullSize - moduleSize, py + fullSize - iInset);
      ctx.lineTo(px + fullSize - iInset, py + fullSize - moduleSize);
      ctx.lineTo(px + fullSize / 2, py + fullSize / 2 + iInset - moduleSize);
      ctx.lineTo(px + iInset, py + fullSize - moduleSize);
      ctx.lineTo(px + moduleSize, py + fullSize - iInset);
      ctx.lineTo(px + fullSize / 2 - iInset + moduleSize, py + fullSize / 2);
      ctx.lineTo(px + moduleSize, py + iInset);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'star-8': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addStarSubpath(ctx, cx, cy, outerR, outerR * 0.55, 8); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.55, 8); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.55, 8); ctx.fill();
      break;
    }
    case 'starburst': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addStarSubpath(ctx, cx, cy, outerR, outerR * 0.7, 16); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.7, 16); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.7, 16); ctx.fill();
      break;
    }
    case 'crown': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      const crownPoints = 5;
      const crownBase = cy + outerR * 0.4;
      ctx.moveTo(cx - outerR, crownBase);
      for (let i = 0; i < crownPoints; i++) {
        const t = i / (crownPoints - 1);
        const px2 = cx - outerR + t * outerR * 2;
        ctx.lineTo(px2 + outerR / crownPoints * 0.3, cy - outerR * 0.9);
        ctx.lineTo(px2 + outerR / crownPoints * 0.7, crownBase);
      }
      ctx.lineTo(cx + outerR, crownBase); ctx.lineTo(cx + outerR, cy + outerR); ctx.lineTo(cx - outerR, cy + outerR);
      ctx.closePath();
      const iBase = cy + gapR * 0.4;
      ctx.moveTo(cx - gapR, iBase);
      for (let i = 0; i < crownPoints; i++) {
        const t = i / (crownPoints - 1);
        const px2 = cx - gapR + t * gapR * 2;
        ctx.lineTo(px2 + gapR / crownPoints * 0.3, cy - gapR * 0.9);
        ctx.lineTo(px2 + gapR / crownPoints * 0.7, iBase);
      }
      ctx.lineTo(cx + gapR, iBase); ctx.lineTo(cx + gapR, cy + gapR); ctx.lineTo(cx - gapR, cy + gapR);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR * 1.05, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'compass': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addCircleSubpath(ctx, cx, cy, outerR * 0.85); addCircleSubpath(ctx, cx, cy, gapR * 0.85); ctx.fill('evenodd');
      const pointW = moduleSize * 0.5;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        ctx.beginPath();
        ctx.moveTo(cx - pointW * (-dy), cy - pointW * dx);
        ctx.lineTo(cx + dx * outerR, cy + dy * outerR);
        ctx.lineTo(cx + pointW * (-dy), cy + pointW * dx);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'dot-frame': {
      const outerR = fullSize / 2; const gapR = (fullSize - 2 * moduleSize) / 2;
      const dotR = moduleSize * 0.38; const dotsPerSide = 7;
      ctx.fillStyle = sqFill;
      for (let side = 0; side < 4; side++) {
        for (let i = 0; i < dotsPerSide; i++) {
          const t = (i + 0.5) / dotsPerSide;
          let dx: number, dy: number;
          if (side === 0) { dx = -outerR + t * outerR * 2; dy = -outerR; }
          else if (side === 1) { dx = outerR; dy = -outerR + t * outerR * 2; }
          else if (side === 2) { dx = outerR - t * outerR * 2; dy = outerR; }
          else { dx = -outerR; dy = outerR - t * outerR * 2; }
          ctx.beginPath(); ctx.arc(cx + dx, cy + dy, dotR, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'line-frame': {
      const lineW = moduleSize * 0.35;
      ctx.fillStyle = sqFill;
      ctx.fillRect(px, py, fullSize, lineW); ctx.fillRect(px, py + fullSize - lineW, fullSize, lineW);
      ctx.fillRect(px, py, lineW, fullSize); ctx.fillRect(px + fullSize - lineW, py, lineW, fullSize);
      ctx.fillStyle = bgColor; ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'bold-frame': {
      const borderW = moduleSize * 1.3;
      ctx.fillStyle = sqFill;
      ctx.fillRect(px, py, fullSize, borderW); ctx.fillRect(px, py + fullSize - borderW, fullSize, borderW);
      ctx.fillRect(px, py, borderW, fullSize); ctx.fillRect(px + fullSize - borderW, py, borderW, fullSize);
      ctx.fillStyle = bgColor; ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'chamfer': {
      const cut = moduleSize * 1.8; const innerCut = moduleSize * 0.8;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      ctx.moveTo(px + cut, py); ctx.lineTo(px + fullSize - cut, py); ctx.lineTo(px + fullSize, py + cut);
      ctx.lineTo(px + fullSize, py + fullSize - cut); ctx.lineTo(px + fullSize - cut, py + fullSize);
      ctx.lineTo(px + cut, py + fullSize); ctx.lineTo(px, py + fullSize - cut); ctx.lineTo(px, py + cut);
      ctx.closePath();
      ctx.moveTo(px + moduleSize + innerCut, py + moduleSize); ctx.lineTo(px + fullSize - moduleSize - innerCut, py + moduleSize);
      ctx.lineTo(px + fullSize - moduleSize, py + moduleSize + innerCut); ctx.lineTo(px + fullSize - moduleSize, py + fullSize - moduleSize - innerCut);
      ctx.lineTo(px + fullSize - moduleSize - innerCut, py + fullSize - moduleSize); ctx.lineTo(px + moduleSize + innerCut, py + fullSize - moduleSize);
      ctx.lineTo(px + moduleSize, py + fullSize - moduleSize - innerCut); ctx.lineTo(px + moduleSize, py + moduleSize + innerCut);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'pentagon': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addPentagonSubpath(ctx, cx, cy, outerR); addPentagonSubpath(ctx, cx, cy, gapR); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addPentagonSubpath(ctx, cx, cy, gapR); ctx.fill();
      break;
    }
    case 'cross-star': {
      const gapR = (fullSize - 2 * moduleSize) / 2;
      const armW = moduleSize * 0.55;
      ctx.fillStyle = sqFill;
      ctx.fillRect(px, cy - armW, fullSize, armW * 2); ctx.fillRect(cx - armW, py, armW * 2, fullSize);
      for (const [cpx, cpy] of [[px, py], [px + fullSize, py], [px, py + fullSize], [px + fullSize, py + fullSize]]) {
        ctx.beginPath(); ctx.moveTo(cpx, cpy - moduleSize * 0.6); ctx.lineTo(cpx + moduleSize * 0.6, cpy);
        ctx.lineTo(cpx, cpy + moduleSize * 0.6); ctx.lineTo(cpx - moduleSize * 0.6, cpy); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'spin': {
      const outerHalf = fullSize / 2 * 0.75; const gapHalf = (fullSize - 2 * moduleSize) / 2 * 0.75;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addDiamondSubpath(ctx, cx, cy, outerHalf); addDiamondSubpath(ctx, cx, cy, gapHalf); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addDiamondSubpath(ctx, cx, cy, gapHalf); ctx.fill();
      break;
    }
    case 'bracket': {
      const armLen = moduleSize * 2.2; const armW = moduleSize * 0.9;
      ctx.fillStyle = sqFill;
      ctx.fillRect(px, py, armLen, armW); ctx.fillRect(px, py, armW, armLen);
      ctx.fillRect(px + fullSize - armLen, py, armLen, armW); ctx.fillRect(px + fullSize - armW, py, armW, armLen);
      ctx.fillRect(px, py + fullSize - armW, armLen, armW); ctx.fillRect(px, py + fullSize - armLen, armW, armLen);
      ctx.fillRect(px + fullSize - armLen, py + fullSize - armW, armLen, armW); ctx.fillRect(px + fullSize - armW, py + fullSize - armLen, armW, armLen);
      ctx.fillStyle = bgColor; ctx.fillRect(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, fullSize - 2 * moduleSize);
      break;
    }
    case 'rosette': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addStarSubpath(ctx, cx, cy, outerR, outerR * 0.72, 8); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.72, 8); ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); addStarSubpath(ctx, cx, cy, gapR, gapR * 0.72, 8); ctx.fill();
      break;
    }
    case 'morph': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      const morphPts = 12;
      for (let i = 0; i <= morphPts; i++) {
        const angle = (i / morphPts) * Math.PI * 2;
        const wobble = 1 + 0.04 * Math.sin(angle * 4 + 0.8);
        const bx = cx + Math.cos(angle) * outerR * wobble;
        const by = cy + Math.sin(angle) * outerR * wobble;
        if (i === 0) ctx.moveTo(bx, by); else {
          const prevAngle = ((i - 0.5) / morphPts) * Math.PI * 2;
          const cpW = 1 + 0.04 * Math.sin(prevAngle * 4 + 0.8);
          ctx.quadraticCurveTo(cx + Math.cos(prevAngle) * outerR * 1.02 * cpW, cy + Math.sin(prevAngle) * outerR * 1.02 * cpW, bx, by);
        }
      }
      ctx.closePath();
      for (let i = 0; i <= morphPts; i++) {
        const angle = (i / morphPts) * Math.PI * 2;
        const wobble = 1 + 0.04 * Math.sin(angle * 4 + 0.8);
        const bx = cx + Math.cos(angle) * gapR * wobble;
        const by = cy + Math.sin(angle) * gapR * wobble;
        if (i === 0) ctx.moveTo(bx, by); else {
          const prevAngle = ((i - 0.5) / morphPts) * Math.PI * 2;
          const cpW = 1 + 0.04 * Math.sin(prevAngle * 4 + 0.8);
          ctx.quadraticCurveTo(cx + Math.cos(prevAngle) * gapR * 1.02 * cpW, cy + Math.sin(prevAngle) * gapR * 1.02 * cpW, bx, by);
        }
      }
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR * 1.02, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'arrow-head': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR); ctx.lineTo(cx + outerR * 0.75, cy + outerR * 0.2);
      ctx.lineTo(cx + outerR * 0.3, cy + outerR * 0.2); ctx.lineTo(cx + outerR * 0.3, cy + outerR);
      ctx.lineTo(cx - outerR * 0.3, cy + outerR); ctx.lineTo(cx - outerR * 0.3, cy + outerR * 0.2);
      ctx.lineTo(cx - outerR * 0.75, cy + outerR * 0.2);
      ctx.closePath();
      ctx.moveTo(cx, cy - gapR); ctx.lineTo(cx + gapR * 0.75, cy + gapR * 0.2);
      ctx.lineTo(cx + gapR * 0.3, cy + gapR * 0.2); ctx.lineTo(cx + gapR * 0.3, cy + gapR);
      ctx.lineTo(cx - gapR * 0.3, cy + gapR); ctx.lineTo(cx - gapR * 0.3, cy + gapR * 0.2);
      ctx.lineTo(cx - gapR * 0.75, cy + gapR * 0.2);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR * 1.05, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'ribbon': {
      const outerR = fullSize / 2 * 1.03; const gapR = (fullSize - 2 * moduleSize) / 2;
      ctx.fillStyle = sqFill;
      ctx.beginPath(); addCircleSubpath(ctx, cx, cy, outerR * 0.7); addCircleSubpath(ctx, cx, cy, gapR * 0.7); ctx.fill('evenodd');
      const tailW = moduleSize * 0.55; const tailLen = outerR * 0.55;
      for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        ctx.fillRect(cx + dx * outerR * 0.35 - (dx > 0 ? 0 : tailW), cy + dy * outerR * 0.35 - (dy > 0 ? 0 : tailW), tailW, tailLen);
        ctx.fillRect(cx + dx * outerR * 0.35 - (dx > 0 ? 0 : tailW), cy + dy * outerR * 0.35 - (dy > 0 ? 0 : tailW), tailLen, tailW);
      }
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(cx, cy, gapR, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }

  // Draw inner dot (corner dot)
  const innerSize = 3 * moduleSize;
  const innerX = px + 2 * moduleSize;
  const innerY = py + 2 * moduleSize;
  const innerCx = innerX + innerSize / 2;
  const innerCy = innerY + innerSize / 2;
  const dotFill = cornerDotColor;

  ctx.fillStyle = dotFill;
  switch (cornerDotType) {
    case 'dot':
      ctx.beginPath();
      ctx.arc(innerCx, innerCy, innerSize / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'square':
      ctx.fillRect(innerX, innerY, innerSize, innerSize);
      break;
    case 'rounded':
      roundedRectPath(ctx, innerX, innerY, innerSize, innerSize, innerSize * 0.25);
      ctx.fill();
      break;
    case 'diamond': {
      const half = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half);
      ctx.lineTo(innerCx + half, innerCy);
      ctx.lineTo(innerCx, innerCy + half);
      ctx.lineTo(innerCx - half, innerCy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hexagon':
      ctx.beginPath();
      addHexagonSubpath(ctx, innerCx, innerCy, innerSize / 2);
      ctx.fill();
      break;
    case 'star-4':
      ctx.beginPath();
      addStarSubpath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 4, 4);
      ctx.fill();
      break;
    case 'star-6':
      ctx.beginPath();
      addStarSubpath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 3.5, 6);
      ctx.fill();
      break;
    case 'heart':
      heartPath(ctx, innerCx, innerCy + innerSize * 0.05, innerSize * 0.45);
      ctx.fill();
      break;
    case 'triangle': {
      const half = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half);
      ctx.lineTo(innerCx + half, innerCy + half * 0.7);
      ctx.lineTo(innerCx - half, innerCy + half * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'pentagon':
      ctx.beginPath();
      addPentagonSubpath(ctx, innerCx, innerCy, innerSize / 2);
      ctx.fill();
      break;
    case 'octagon':
      ctx.beginPath();
      addOctagonSubpath(ctx, innerCx, innerCy, innerSize / 2);
      ctx.fill();
      break;
    case 'leaf':
      ctx.beginPath();
      addLeafSubpath(ctx, innerCx, innerCy, innerSize / 2);
      ctx.fill();
      break;
    case 'cross':
      crossPath(ctx, innerX, innerY, innerSize, innerSize * 0.35);
      ctx.fill();
      break;
    case 'flower':
      ctx.beginPath();
      addFlowerSubpath(ctx, innerCx, innerCy, innerSize / 2, 5);
      ctx.fill();
      break;
    case 'gear':
      gearPath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 3.5, 6);
      ctx.fill();
      break;
    case 'crystal': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - r);
      ctx.lineTo(innerCx + r * 0.6, innerCy - r * 0.3);
      ctx.lineTo(innerCx + r * 0.6, innerCy + r * 0.3);
      ctx.lineTo(innerCx, innerCy + r);
      ctx.lineTo(innerCx - r * 0.6, innerCy + r * 0.3);
      ctx.lineTo(innerCx - r * 0.6, innerCy - r * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'shield':
      ctx.beginPath();
      addShieldInnerSubpath(ctx, innerX, innerY, innerSize, innerSize / 3);
      ctx.fill();
      break;
    case 'arrow': {
      const half = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half);
      ctx.lineTo(innerCx + half * 0.7, innerCy);
      ctx.lineTo(innerCx + half * 0.3, innerCy);
      ctx.lineTo(innerCx + half * 0.3, innerCy + half);
      ctx.lineTo(innerCx - half * 0.3, innerCy + half);
      ctx.lineTo(innerCx - half * 0.3, innerCy);
      ctx.lineTo(innerCx - half * 0.7, innerCy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'drop':
      dropPath(ctx, innerCx, innerCy, innerSize / 2);
      ctx.fill();
      break;
    case 'kite': {
      const hw = innerSize * 0.35;
      const hh = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - hh);
      ctx.lineTo(innerCx + hw, innerCy);
      ctx.lineTo(innerCx, innerCy + hh);
      ctx.lineTo(innerCx - hw, innerCy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    // ─── 20 NEW PREMIUM CORNER DOT TYPES ──────────────────────────────
    case 'squircle': {
      const r = innerSize / 2; const n = 0.45;
      ctx.beginPath();
      const dotSteps = 32;
      for (let i = 0; i <= dotSteps; i++) {
        const angle = (i / dotSteps) * Math.PI * 2;
        const cosA = Math.cos(angle); const sinA = Math.sin(angle);
        const sx = innerCx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
        const sy = innerCy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'star-8':
      ctx.beginPath(); addStarSubpath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 4, 8); ctx.fill();
      break;
    case 'starburst':
      ctx.beginPath(); addStarSubpath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 3, 16); ctx.fill();
      break;
    case 'crescent': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.arc(innerCx, innerCy, r, -0.65 * Math.PI, 0.65 * Math.PI);
      ctx.arc(innerCx + r * 0.4, innerCy, r * 0.65, 0.65 * Math.PI, -0.65 * Math.PI, true);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'pin': {
      const r = innerSize * 0.38;
      ctx.beginPath();
      ctx.arc(innerCx, innerCy - innerSize * 0.1, r, Math.PI, 0, false);
      ctx.lineTo(innerCx, innerCy + innerSize * 0.4);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'capsule':
      roundedRectPath(ctx, innerX, innerY, innerSize, innerSize, innerSize / 2); ctx.fill();
      break;
    case 'asterisk': {
      const half = innerSize / 2; const t = innerSize * 0.14;
      ctx.fillRect(innerCx - t / 2, innerCy - half, t, half * 2);
      ctx.fillRect(innerCx - half, innerCy - t / 2, half * 2, t);
      ctx.save(); ctx.translate(innerCx, innerCy); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-t / 2, -half, t, half * 2); ctx.fillRect(-half, -t / 2, half * 2, t);
      ctx.restore();
      break;
    }
    case 'teardrop': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - r);
      ctx.bezierCurveTo(innerCx + r * 0.15, innerCy - r * 0.5, innerCx + r * 0.75, innerCy + r * 0.1, innerCx, innerCy + r * 0.9);
      ctx.bezierCurveTo(innerCx - r * 0.75, innerCy + r * 0.1, innerCx - r * 0.15, innerCy - r * 0.5, innerCx, innerCy - r);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'lightning': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx - r * 0.15, innerCy - r); ctx.lineTo(innerCx + r * 0.5, innerCy - r);
      ctx.lineTo(innerCx + r * 0.05, innerCy - r * 0.1); ctx.lineTo(innerCx + r * 0.55, innerCy - r * 0.1);
      ctx.lineTo(innerCx - r * 0.2, innerCy + r); ctx.lineTo(innerCx + r * 0.05, innerCy + r * 0.1);
      ctx.lineTo(innerCx - r * 0.5, innerCy + r * 0.1);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'crown-dot': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx - r, innerCy + r * 0.3); ctx.lineTo(innerCx - r * 0.5, innerCy - r * 0.7);
      ctx.lineTo(innerCx, innerCy - r * 0.1); ctx.lineTo(innerCx + r * 0.5, innerCy - r * 0.7);
      ctx.lineTo(innerCx + r, innerCy + r * 0.3); ctx.lineTo(innerCx + r * 0.6, innerCy + r * 0.3);
      ctx.lineTo(innerCx + r * 0.35, innerCy + r * 0.8); ctx.lineTo(innerCx, innerCy + r * 0.5);
      ctx.lineTo(innerCx - r * 0.35, innerCy + r * 0.8); ctx.lineTo(innerCx - r * 0.6, innerCy + r * 0.3);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'compass-dot': {
      const r = innerSize / 2;
      ctx.beginPath(); ctx.arc(innerCx, innerCy, r * 0.45, 0, Math.PI * 2); ctx.fill();
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        ctx.beginPath();
        ctx.moveTo(innerCx + dx * r * 0.45 - dy * r * 0.25, innerCy + dy * r * 0.45 + dx * r * 0.25);
        ctx.lineTo(innerCx + dx * r, innerCy + dy * r);
        ctx.lineTo(innerCx + dx * r * 0.45 + dy * r * 0.25, innerCy + dy * r * 0.45 - dx * r * 0.25);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'ring-dot': {
      const r = innerSize / 2;
      ctx.beginPath(); ctx.arc(innerCx, innerCy, r, 0, Math.PI * 2); ctx.arc(innerCx, innerCy, r * 0.55, 0, Math.PI * 2, true); ctx.fill('evenodd');
      ctx.beginPath(); ctx.arc(innerCx, innerCy, r * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'chevron-dot': {
      const r = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx - r, innerCy - r * 0.3); ctx.lineTo(innerCx, innerCy + r * 0.7);
      ctx.lineTo(innerCx + r, innerCy - r * 0.3); ctx.lineTo(innerCx + r * 0.6, innerCy - r * 0.3);
      ctx.lineTo(innerCx, innerCy + r * 0.2); ctx.lineTo(innerCx - r * 0.6, innerCy - r * 0.3);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'spin-dot': {
      const half = innerSize * 0.38;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half); ctx.lineTo(innerCx + half, innerCy);
      ctx.lineTo(innerCx, innerCy + half); ctx.lineTo(innerCx - half, innerCy);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'arrow-up': {
      const half = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half); ctx.lineTo(innerCx + half * 0.7, innerCy);
      ctx.lineTo(innerCx + half * 0.3, innerCy); ctx.lineTo(innerCx + half * 0.3, innerCy + half);
      ctx.lineTo(innerCx - half * 0.3, innerCy + half); ctx.lineTo(innerCx - half * 0.3, innerCy);
      ctx.lineTo(innerCx - half * 0.7, innerCy);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'diamond-ring': {
      const half = innerSize / 2;
      ctx.beginPath();
      ctx.moveTo(innerCx, innerCy - half); ctx.lineTo(innerCx + half, innerCy);
      ctx.lineTo(innerCx, innerCy + half); ctx.lineTo(innerCx - half, innerCy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(innerCx, innerCy, half * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dotFill; ctx.beginPath(); ctx.arc(innerCx, innerCy, half * 0.25, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'hex-dot': {
      ctx.beginPath(); addHexagonSubpath(ctx, innerCx, innerCy, innerSize / 2); ctx.fill();
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(innerCx, innerCy, innerSize * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dotFill; ctx.beginPath(); ctx.arc(innerCx, innerCy, innerSize * 0.1, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cross-dot': {
      crossPath(ctx, innerX, innerY, innerSize, innerSize * 0.35); ctx.fill();
      ctx.fillStyle = bgColor; ctx.beginPath(); ctx.arc(innerCx, innerCy, innerSize * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'wave-dot': {
      const r = innerSize / 2; const waves = 8;
      ctx.beginPath();
      for (let i = 0; i <= waves * 4; i++) {
        const angle = (i / (waves * 4)) * Math.PI * 2;
        const waveR = r * (1 + 0.1 * Math.sin(angle * waves));
        const sx = innerCx + Math.cos(angle) * waveR;
        const sy = innerCy + Math.sin(angle) * waveR;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'rosette-dot': {
      starPath(ctx, innerCx, innerCy, innerSize / 2, innerSize / 2 * 0.55, 6); ctx.fill();
      break;
    }
  }
}

// Mapping from finderStyle → library cornerSquareType (legacy)
export function mapFinderToCornerSquare(finderStyle: string): CornerSquareType {
  const dotTypes = ['circle', 'dot', 'bullseye', 'eye', 'dots-ring', 'target', 'crosshair', 'minimal-dots'];
  const roundedTypes = ['rounded', 'extra-rounded', 'corner-cut', 'rounded-circle', 'rounded-square'];
  if (dotTypes.includes(finderStyle)) return 'dot';
  if (roundedTypes.includes(finderStyle)) return 'extra-rounded';
  return 'square';
}

// Mapping from finderInnerStyle → library cornerDotType (legacy)
export function mapFinderInnerToCornerDot(innerStyle: string): CornerDotType {
  const dotTypes = ['circle', 'dot', 'rounded'];
  if (dotTypes.includes(innerStyle)) return 'dot';
  return 'square';
}

// Auto-detect which render engine to use based on dotStyle
export function autoDetectRenderEngine(dotStyle: string): 'library' | 'custom' {
  return isConnectedDotStyle(dotStyle) ? 'library' : 'custom';
}

// Helper: Convert our gradient options to library gradient format
function buildLibGradient(gradient: LibraryGradientOptions) {
  if (!gradient.enabled) return undefined;
  return {
    type: gradient.type as 'linear' | 'radial',
    rotation: gradient.rotation,
    colorStops: [
      { offset: 0, color: gradient.startColor },
      { offset: 1, color: gradient.endColor }
    ]
  };
}

/**
 * Generate a QR code using the qr-code-styling library
 * Returns a data URL (PNG) for display and optional SVG string
 */
export async function generateLibraryQR(options: LibraryQROptions): Promise<LibraryQRResult> {
  try {
    // Dynamic import to avoid SSR issues
    const QRCodeStyling = (await import('qr-code-styling')).default;
    
    const renderSize = options.previewMode ? Math.min(options.size, 400) : options.size;
    
    const qrOptions: LibOptions = {
      type: 'canvas',
      shape: options.shape,
      width: renderSize,
      height: renderSize,
      data: options.data,
      margin: options.margin,
      qrOptions: {
        typeNumber: 0,
        errorCorrectionLevel: options.errorCorrectionLevel,
      },
      dotsOptions: {
        type: options.dotType,
        color: options.dotsColor,
        gradient: buildLibGradient(options.dotsGradient),
        roundSize: true,
      },
      cornersSquareOptions: {
        type: mapCornerSquareToLib(options.cornerSquareType),
        color: options.cornerSquareColor,
        gradient: buildLibGradient(options.cornerSquareGradient),
      },
      cornersDotOptions: {
        type: mapCornerDotToLib(options.cornerDotType),
        color: options.cornerDotColor,
        gradient: buildLibGradient(options.cornerDotGradient),
      },
      backgroundOptions: {
        round: options.backgroundRound,
        color: options.backgroundColor,
        gradient: options.backgroundGradient ? buildLibGradient(options.backgroundGradient) : undefined,
      },
      imageOptions: {
        hideBackgroundDots: options.hideBackgroundDots,
        imageSize: options.imageSize,
        margin: options.imageMargin,
        saveAsBlob: true,
      },
    };

    // Add image if provided
    if (options.imageDataUrl) {
      qrOptions.image = options.imageDataUrl;
    }

    const qrCode = new QRCodeStyling(qrOptions);

    // The library needs to render before getRawData works.
    // Append to a temporary off-screen container to trigger rendering.
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.width = `${renderSize}px`;
    container.style.height = `${renderSize}px`;
    document.body.appendChild(container);
    qrCode.append(container);

    // Wait for rendering to complete
    await new Promise(r => setTimeout(r, 50));

    // ── Premium Corner Overlay ──
    // If the user selected premium corner types (beyond the library's native 3+2),
    // overlay our custom corner shapes on the library's canvas.
    const needsPremiumOverlay = isPremiumCornerSquare(options.cornerSquareType) || isPremiumCornerDot(options.cornerDotType);

    if (needsPremiumOverlay) {
      const canvas = container.querySelector('canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Calculate module size and finder positions
          try {
            const QRCodeGen = (await import('qrcode')).default;
            const qrModules = QRCodeGen.create(options.data, { errorCorrectionLevel: options.errorCorrectionLevel });
            const moduleCount = qrModules.modules.size;
            const moduleSize = renderSize / moduleCount;

            const cornerSqColor = options.cornerSquareColor || options.dotsColor;
            const cornerDtColor = options.cornerDotColor || options.dotsColor;

            // Draw premium corners at all 3 finder positions
            // Top-left
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            // Top-right
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              (moduleCount - FINDER_SIZE) * moduleSize, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            // Bottom-left
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, (moduleCount - FINDER_SIZE) * moduleSize, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
          } catch (err) {
            // If module count calculation fails, skip premium overlay
            logger.warn('qr-library', 'Module count calculation failed, skipping premium overlay', err);
          }
        }
      }
    }

    // Get raw data as blob
    const blob = await qrCode.getRawData('png');

    // Clean up the temporary container
    try { document.body.removeChild(container); } catch (error) { console.warn('[LibraryRenderer] removeChild failed:', error); }
    if (!blob) {
      return { success: false, error: 'Failed to generate QR code' };
    }

    // Convert blob to data URL (blob may be Blob or Buffer from library)
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob as Blob);
    });

    // Also try to get SVG string for SVG export
    let svgString = '';
    try {
      const svgContainer = document.createElement('div');
      svgContainer.style.position = 'absolute';
      svgContainer.style.left = '-9999px';
      document.body.appendChild(svgContainer);
      const svgQrCode = new QRCodeStyling({ ...qrOptions, type: 'svg' });
      svgQrCode.append(svgContainer);
      await new Promise(r => setTimeout(r, 50));
      const svgEl = svgContainer.querySelector('svg');
      if (svgEl) {
        const serializer = new XMLSerializer();
        svgString = serializer.serializeToString(svgEl);
      }
      try { document.body.removeChild(svgContainer); } catch (error) { console.warn('[LibraryRenderer] removeChild failed:', error); }
    } catch (err) {
      // SVG export failed, that's ok
      logger.warn('qr-library', 'SVG export failed', err);
    }

    return {
      success: true,
      dataUrl,
      svgString,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error generating QR with library';
    logger.error('[LibraryRenderer] Error:', error);
    return {
      success: false,
      error: message,
    };
  }
}

/**
 * Generate a high-quality QR code using the library for download/export
 * Uses the full requested size for maximum quality
 */
export async function generateLibraryQRForExport(
  options: LibraryQROptions,
  format: 'png' | 'svg' | 'jpg' | 'webp' = 'png'
): Promise<LibraryQRResult> {
  try {
    const QRCodeStyling = (await import('qr-code-styling')).default;
    
    const qrOptions: LibOptions = {
      type: format === 'svg' ? 'svg' : 'canvas' as const,
      shape: options.shape,
      width: options.size,
      height: options.size,
      data: options.data,
      margin: options.margin,
      qrOptions: {
        typeNumber: 0,
        errorCorrectionLevel: options.errorCorrectionLevel,
      },
      dotsOptions: {
        type: options.dotType,
        color: options.dotsColor,
        gradient: buildLibGradient(options.dotsGradient),
        roundSize: true,
      },
      cornersSquareOptions: {
        type: mapCornerSquareToLib(options.cornerSquareType),
        color: options.cornerSquareColor,
        gradient: buildLibGradient(options.cornerSquareGradient),
      },
      cornersDotOptions: {
        type: mapCornerDotToLib(options.cornerDotType),
        color: options.cornerDotColor,
        gradient: buildLibGradient(options.cornerDotGradient),
      },
      backgroundOptions: {
        round: options.backgroundRound,
        color: options.backgroundColor,
        gradient: options.backgroundGradient ? buildLibGradient(options.backgroundGradient) : undefined,
      },
      imageOptions: {
        hideBackgroundDots: options.hideBackgroundDots,
        imageSize: options.imageSize,
        margin: options.imageMargin,
        saveAsBlob: true,
      },
    };

    if (options.imageDataUrl) {
      qrOptions.image = options.imageDataUrl;
    }

    const qrCode = new QRCodeStyling(qrOptions);

    // For SVG export, get the SVG element
    if (format === 'svg') {
      // Need to render first by appending to a temporary container
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      document.body.appendChild(container);
      qrCode.append(container);
      
      await new Promise(r => setTimeout(r, 100));
      
      const svgEl = container.querySelector('svg');
      let svgString = '';
      if (svgEl) {
        const serializer = new XMLSerializer();
        svgString = serializer.serializeToString(svgEl);
      }
      document.body.removeChild(container);
      
      return { success: true, svgString, dataUrl: '' };
    }

    // For raster formats, render to a container so we can apply premium overlay
    const rasterContainer = document.createElement('div');
    rasterContainer.style.position = 'absolute';
    rasterContainer.style.left = '-9999px';
    rasterContainer.style.top = '-9999px';
    rasterContainer.style.width = `${options.size}px`;
    rasterContainer.style.height = `${options.size}px`;
    document.body.appendChild(rasterContainer);
    qrCode.append(rasterContainer);

    await new Promise(r => setTimeout(r, 100));

    // ── Premium Corner Overlay for raster exports ──
    if (isPremiumCornerSquare(options.cornerSquareType) || isPremiumCornerDot(options.cornerDotType)) {
      const canvas = rasterContainer.querySelector('canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          try {
            const QRCodeGen = (await import('qrcode')).default;
            const qrModules = QRCodeGen.create(options.data, { errorCorrectionLevel: options.errorCorrectionLevel });
            const moduleCount = qrModules.modules.size;
            const moduleSize = options.size / moduleCount;
            const cornerSqColor = options.cornerSquareColor || options.dotsColor;
            const cornerDtColor = options.cornerDotColor || options.dotsColor;

            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              (moduleCount - FINDER_SIZE) * moduleSize, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, (moduleCount - FINDER_SIZE) * moduleSize, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
          } catch (err) {
            // If module count calculation fails, skip premium overlay
            logger.warn('qr-library', 'Module count calculation failed in export, skipping overlay', err);
          }
        }
      }
    }

    const extension: LibExtension = format === 'jpg' ? 'jpeg' : format;
    const blob = await qrCode.getRawData(extension);

    try { document.body.removeChild(rasterContainer); } catch (error) { console.warn('[LibraryRenderer] removeChild failed:', error); }

    if (!blob) {
      return { success: false, error: 'Failed to generate QR code for export' };
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob as Blob);
    });

    return { success: true, dataUrl, svgString: '' };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error exporting QR with library';
    logger.error('[LibraryRenderer] Export error:', error);
    return {
      success: false,
      error: message,
    };
  }
}

/**
 * Download QR code generated by the library
 */
export async function downloadLibraryQR(
  options: LibraryQROptions,
  format: 'png' | 'svg' | 'jpg' | 'webp' = 'png',
  filename: string = 'qrendless-qr'
): Promise<void> {
  try {
    const QRCodeStyling = (await import('qr-code-styling')).default;
    
    const qrOptions: LibOptions = {
      type: format === 'svg' ? 'svg' : 'canvas' as const,
      shape: options.shape,
      width: options.size,
      height: options.size,
      data: options.data,
      margin: options.margin,
      qrOptions: {
        typeNumber: 0,
        errorCorrectionLevel: options.errorCorrectionLevel,
      },
      dotsOptions: {
        type: options.dotType,
        color: options.dotsColor,
        gradient: buildLibGradient(options.dotsGradient),
        roundSize: true,
      },
      cornersSquareOptions: {
        type: mapCornerSquareToLib(options.cornerSquareType),
        color: options.cornerSquareColor,
        gradient: buildLibGradient(options.cornerSquareGradient),
      },
      cornersDotOptions: {
        type: mapCornerDotToLib(options.cornerDotType),
        color: options.cornerDotColor,
        gradient: buildLibGradient(options.cornerDotGradient),
      },
      backgroundOptions: {
        round: options.backgroundRound,
        color: options.backgroundColor,
        gradient: options.backgroundGradient ? buildLibGradient(options.backgroundGradient) : undefined,
      },
      imageOptions: {
        hideBackgroundDots: options.hideBackgroundDots,
        imageSize: options.imageSize,
        margin: options.imageMargin,
        saveAsBlob: true,
      },
    };

    if (options.imageDataUrl) {
      qrOptions.image = options.imageDataUrl;
    }

    const qrCode = new QRCodeStyling(qrOptions);
    
    // ── Premium Corner Overlay for download ──
    // For raster formats with premium corners, render to canvas, overlay, then download manually
    if (format !== 'svg' && (isPremiumCornerSquare(options.cornerSquareType) || isPremiumCornerDot(options.cornerDotType))) {
      const dlContainer = document.createElement('div');
      dlContainer.style.position = 'absolute';
      dlContainer.style.left = '-9999px';
      dlContainer.style.top = '-9999px';
      dlContainer.style.width = `${options.size}px`;
      dlContainer.style.height = `${options.size}px`;
      document.body.appendChild(dlContainer);
      qrCode.append(dlContainer);

      await new Promise(r => setTimeout(r, 100));

      const canvas = dlContainer.querySelector('canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          try {
            const QRCodeGen = (await import('qrcode')).default;
            const qrModules = QRCodeGen.create(options.data, { errorCorrectionLevel: options.errorCorrectionLevel });
            const moduleCount = qrModules.modules.size;
            const moduleSize = options.size / moduleCount;
            const cornerSqColor = options.cornerSquareColor || options.dotsColor;
            const cornerDtColor = options.cornerDotColor || options.dotsColor;

            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              (moduleCount - FINDER_SIZE) * moduleSize, 0, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
            drawPremiumCornerOverlay(ctx, options.cornerSquareType, options.cornerDotType,
              0, (moduleCount - FINDER_SIZE) * moduleSize, moduleSize, cornerSqColor, cornerDtColor, options.backgroundColor);
          } catch (err) {
            // If module count calculation fails, skip premium overlay
            logger.warn('qr-library', 'Module count calculation failed in download, skipping overlay', err);
          }
        }
      }

      // Download the modified canvas
      const mimeType = format === 'jpg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
      const ext = format === 'jpg' ? 'jpg' : format;
      if (canvas) {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }
          try { document.body.removeChild(dlContainer); } catch {}
        }, mimeType);
      }
      return;
    }
    try { document.body.removeChild(dlContainer); } catch {}

    const extension: LibExtension = format === 'jpg' ? 'jpeg' : format;
    await qrCode.download({
      name: filename,
      extension,
    });
  } catch (error: unknown) {
    logger.error('[LibraryRenderer] Download error:', error);
    throw error;
  }
}
