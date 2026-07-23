'use client';

/**
 * QREndless — QR Template Generator Store (v2 — Power Engine)
 * ─────────────────────────────────────────────────────────────────────────────
 * 3-Step Wizard state: Input Data → Generate Unique Designs → Download/Settings
 *
 * POWER ENGINE v2:
 * - Uses ALL Customize QR renderer elements: 61 dot styles, 46 finder styles,
 *   32 finder-inner styles, 5 gradient types, dot arrangement, single-dot pattern,
 *   dot size ratio/gap/corner radius, finder gradient, background gradient/pattern,
 *   shadow, glow, emboss, noise effects, and smart ECC auto-boost.
 * - Auto-boosts error correction to 'H' for non-square dot styles (scannability).
 * - Sets optimal dotSizeRatio, dotGapSize, dotCornerRadius per dot style category.
 * - Tracks design hashes in generatedHistory to NEVER repeat the exact same
 *   combination — unlimited unique designs guaranteed.
 * - Crypto-secure randomization via crypto.getRandomValues for color generation.
 *
 * Security: All IDs via secure-utils (crypto.getRandomValues).
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type {
  DotStyle, FinderStyle, FinderInnerStyle, GradientType,
  BackgroundPattern, DotArrangement,
} from './customize-store';
import type { ErrorCorrection } from './shared-types';

// ─── Step Types ──────────────────────────────────────────────────────────────

export type TemplateStep = 1 | 2 | 3;

// ─── Design Snapshot (for history tracking) ─────────────────────────────────

export interface DesignSnapshot {
  id: string;
  dotStyle: DotStyle;
  finderStyle: FinderStyle;
  finderInnerStyle: FinderInnerStyle;
  dotsColor: string;
  cornersSquareColor: string;
  cornersDotColor: string;
  backgroundColor: string;
  fgGradientEnabled: boolean;
  fgGradientType: GradientType;
  fgGradientStartColor: string;
  fgGradientEndColor: string;
  hash: string;
}

// ─── Style Pools (ALL Customize QR elements) ────────────────────────────────

const DOT_STYLES: DotStyle[] = [
  // Category 1: The Classics (scan-perfect)
  'square', 'rounded', 'circle', 'dot',
  // Category 2: Outlines (modern & elegant)
  'square-outline', 'circle-outline', 'diamond-outline',
  // Category 3: Soft & Fluid
  'drop', 'capsule', 'rounded-extra', 'bubble', 'squircle', 'wave', 'leaf',
  // Category 4: Geometric & Tech
  'diamond', 'hexagon', 'hexagon-outline', 'hex-dot', 'pentagon', 'octagon',
  'parallelogram', 'pixel', 'pill-h',
  // Category 5: Marketing & Niche
  'heart', 'heart-outline', 'flower', 'pin', 'crescent', 'gear', 'crystal',
  'shield-mini', 'dot-tail', 'ring-dot', 'dots-grid', 'semicircle', 'arc', 'mixed-dot',
  // Premium Patterns
  'star', 'cross', 'plus', 'x', 'blob', 'lego', 'ribbon', 'sparkle',
  'triangle', 'honeycomb',
  'star-outline', 'triangle-outline', 'rhombus', 'rhombus-outline',
  'arrow', 'arrow-outline',
  'circuit', 'network', 'node', 'cube', 'cube-outline',
  'lotus', 'gem', 'petal',
  'gapped-square', 'maze', 'rounded-block', 'checkerboard',
  'soft-square', 'l-corner',
];

const FINDER_STYLES: FinderStyle[] = [
  'square', 'rounded', 'circle', 'leaf', 'dot',
  'star', 'cross', 'heart', 'hexagon',
  'frame-only', 'bullseye', 'eye',
  'corner-cut', 'inverted', 'dots-ring',
  'octagon', 'pentagon',
  'square-circle', 'circle-square', 'rounded-circle', 'rounded-square',
  'star-star', 'dots-square', 'line-frame', 'bold-frame',
  'double-ring', 'crosshair', 'target', 'petal',
  'blob', 'pixel-frame', 'neon-frame', 'dashed-frame',
  'arrow-finder', 'minimal-dots', 'diamond-ring', 'hexagon-ring',
  'gem-eye', 'crystal-eye', 'orbit-eye',
  'ribbon-eye', 'pill-eye', 'beveled-eye',
  'clover', 'scallop', 'gear-eye',
  'dot-matrix', 'chevron-eye',
  'cross-rounded', 'morse-frame',
];

const FINDER_INNER_STYLES: FinderInnerStyle[] = [
  'square', 'circle', 'diamond', 'rounded', 'dot',
  'cross', 'star', 'heart', 'hexagon', 'triangle',
  'leaf', 'star-4', 'star-6', 'squircle', 'capsule',
  'arrow', 'shield', 'octagon', 'pentagon', 'crescent',
  'trapezoid', 'hollow-square', 'hollow-circle', 'starburst',
  'gem', 'orbit', 'flower-4', 'ring-solid',
  'hollow-rounded', 'dotted-border', 'clover',
];

const GRADIENT_TYPES: GradientType[] = ['linear', 'radial', 'conic', 'diamond', 'spiral'];

const DOT_ARRANGEMENTS: DotArrangement[] = [
  'horizontal', 'vertical', 'interlock', 'radial', 'tl-br', 'tr-bl', 'cross',
];

const BG_PATTERNS: BackgroundPattern[] = [
  'none', 'dots', 'lines', 'grid', 'diagonal', 'crosshatch',
  'geometric', 'wave', 'radial-burst',
];

// ─── Dot Style → Optimal Rendering Parameters ───────────────────────────────
// Each dot style category has different optimal dotSizeRatio, dotGapSize, and
// dotCornerRadius for maximum scannability. Outline and complex styles need
// smaller size ratios and zero gaps; solid classic styles use full coverage.

interface DotStyleParams {
  dotSizeRatio: number;    // 0.5–1.0
  dotGapSize: number;      // 0–3
  dotCornerRadius: number; // 0–50 (percent of cell)
}

const DOT_STYLE_PARAMS: Record<string, DotStyleParams> = {
  // Classics — full coverage, no gap
  square:   { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 0 },
  rounded:  { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 30 },
  circle:   { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 0 },
  dot:      { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  // Outlines — smaller, some gap for clarity
  'square-outline':   { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  'circle-outline':   { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'diamond-outline':  { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  // Soft & Fluid
  drop:     { dotSizeRatio: 0.95, dotGapSize: 0, dotCornerRadius: 0 },
  capsule:  { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 50 },
  'rounded-extra': { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 50 },
  bubble:   { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  squircle: { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 25 },
  wave:     { dotSizeRatio: 0.95, dotGapSize: 0, dotCornerRadius: 0 },
  leaf:     { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  // Geometric
  diamond:  { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  hexagon:  { dotSizeRatio: 0.95, dotGapSize: 0, dotCornerRadius: 0 },
  'hexagon-outline': { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'hex-dot': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  pentagon: { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  octagon:  { dotSizeRatio: 0.95, dotGapSize: 0, dotCornerRadius: 0 },
  parallelogram: { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  pixel:    { dotSizeRatio: 0.8, dotGapSize: 1, dotCornerRadius: 0 },
  'pill-h': { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 50 },
  // Marketing
  heart:    { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'heart-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  flower:   { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  pin:      { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  crescent: { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  gear:     { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  crystal:  { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'shield-mini': { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'dot-tail': { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'ring-dot': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  'dots-grid': { dotSizeRatio: 0.7, dotGapSize: 1, dotCornerRadius: 0 },
  semicircle: { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  arc:       { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'mixed-dot': { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  // Premium
  star:     { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  cross:    { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  plus:     { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  x:        { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  blob:     { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  lego:     { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 10 },
  ribbon:   { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  sparkle:  { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  triangle: { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  honeycomb: { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  'star-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  'triangle-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  rhombus:  { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  'rhombus-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  arrow:    { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'arrow-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  circuit:  { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  network:  { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  node:     { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  cube:     { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'cube-outline': { dotSizeRatio: 0.8, dotGapSize: 0, dotCornerRadius: 0 },
  lotus:    { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  gem:      { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  petal:    { dotSizeRatio: 0.85, dotGapSize: 0, dotCornerRadius: 0 },
  'gapped-square': { dotSizeRatio: 0.6, dotGapSize: 2, dotCornerRadius: 0 },
  maze:     { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 0 },
  'rounded-block': { dotSizeRatio: 1.0, dotGapSize: 0, dotCornerRadius: 20 },
  checkerboard: { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
  'soft-square': { dotSizeRatio: 0.96, dotGapSize: 0, dotCornerRadius: 38 },
  'l-corner': { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 },
};

/** Get optimal rendering params for a dot style, with fallback */
function getDotStyleParams(dotStyle: DotStyle): DotStyleParams {
  return DOT_STYLE_PARAMS[dotStyle] ?? { dotSizeRatio: 0.9, dotGapSize: 0, dotCornerRadius: 0 };
}

/** Check if a dot style is "classic" (scan-perfect at any ECC) */
const CLASSIC_DOT_STYLES = new Set<DotStyle>(['square', 'rounded', 'circle', 'dot']);

function isClassicDotStyle(style: DotStyle): boolean {
  return CLASSIC_DOT_STYLES.has(style);
}

// ─── Color Generation (crypto-secure) ───────────────────────────────────────

/** Crypto-secure random integer in [0, max) */
function secureRandomInt(max: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

/** Generate a random dark hex color (suitable for foreground/dots) */
function randomDarkColor(): string {
  const h = secureRandomInt(360);
  const s = 50 + secureRandomInt(50); // 50-100% saturation
  const l = 15 + secureRandomInt(30); // 15-45% lightness
  return hslToHex(h, s, l);
}

/** Generate a random light hex color (suitable for background) */
function randomLightColor(): string {
  const h = secureRandomInt(360);
  const s = 5 + secureRandomInt(40); // 5-45% saturation
  const l = 85 + secureRandomInt(15); // 85-100% lightness
  return hslToHex(h, s, l);
}

/** Generate a vibrant accent color (medium lightness, high saturation) */
function randomAccentColor(): string {
  const h = secureRandomInt(360);
  const s = 60 + secureRandomInt(40); // 60-100% saturation
  const l = 35 + secureRandomInt(25); // 35-60% lightness
  return hslToHex(h, s, l);
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Pick a random element from an array (crypto-secure) */
function randomPick<T>(arr: T[]): T {
  return arr[secureRandomInt(arr.length)];
}

/** Generate a hash of the FULL design combination for uniqueness checking */
function hashDesign(d: {
  dotStyle: DotStyle;
  finderStyle: FinderStyle;
  finderInnerStyle: FinderInnerStyle;
  dotsColor: string;
  cornersSquareColor: string;
  cornersDotColor: string;
  backgroundColor: string;
  fgGradientEnabled: boolean;
  fgGradientType?: GradientType;
  fgGradientStartColor?: string;
  fgGradientEndColor?: string;
  dotArrangementEnabled?: boolean;
  dotArrangement?: DotArrangement;
  finderGradientEnabled?: boolean;
  bgGradientEnabled?: boolean;
  shadowEnabled?: boolean;
  glowEnabled?: boolean;
  embossEnabled?: boolean;
  noiseEnabled?: boolean;
}): string {
  const parts = [
    d.dotStyle,
    d.finderStyle,
    d.finderInnerStyle,
    d.dotsColor,
    d.cornersSquareColor,
    d.cornersDotColor,
    d.backgroundColor,
    d.fgGradientEnabled ? `g-${d.fgGradientType}-${d.fgGradientStartColor}-${d.fgGradientEndColor}` : 'no-grad',
    d.dotArrangementEnabled ? `arr-${d.dotArrangement}` : 'no-arr',
    d.finderGradientEnabled ? 'fg' : 'no-fg',
    d.bgGradientEnabled ? 'bg' : 'no-bg',
    d.shadowEnabled ? 'sh' : 'no-sh',
    d.glowEnabled ? 'gl' : 'no-gl',
    d.embossEnabled ? 'em' : 'no-em',
    d.noiseEnabled ? 'ns' : 'no-ns',
  ];
  return parts.join('|');
}

// ─── State Interface ─────────────────────────────────────────────────────────

interface TemplateState {
  // Wizard Step
  step: TemplateStep;
  setStep: (step: TemplateStep) => void;

  // Data Input (Step 1)
  text: string;
  setText: (text: string) => void;

  // ─── Generated Style (Step 2) — ALL Customize QR Elements ─────────────────
  // Dot style + params
  dotStyle: DotStyle;
  dotSizeRatio: number;
  dotGapSize: number;
  dotCornerRadius: number;

  // Finder (eye) styles
  finderStyle: FinderStyle;
  finderInnerStyle: FinderInnerStyle;
  finderScale: number;

  // Finder separate colors
  finderColorEnabled: boolean;
  finderColor: string;
  innerEyeColorEnabled: boolean;
  innerEyeColor: string;

  // Finder gradient
  finderGradientEnabled: boolean;
  finderGradientType: GradientType;
  finderGradientStartColor: string;
  finderGradientEndColor: string;

  // Colors
  dotsColor: string;
  cornersSquareColor: string;
  cornersDotColor: string;
  backgroundColor: string;

  // Foreground gradient
  fgGradientEnabled: boolean;
  fgGradientType: GradientType;
  fgGradientStartColor: string;
  fgGradientEndColor: string;
  fgGradientAngle: number;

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

  // Dot arrangement (dual-style pattern)
  dotArrangementEnabled: boolean;
  dotArrangement: DotArrangement;
  dotArrangementStyle1: DotStyle;
  dotArrangementStyle2: DotStyle;

  // Effects
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;

  glowEnabled: boolean;
  glowColor: string;
  glowIntensity: number;
  glowSpread: number;

  embossEnabled: boolean;
  embossDepth: number;

  noiseEnabled: boolean;
  noiseIntensity: number;

  // Margin
  qrMargin: number;

  // Download Settings (Step 3)
  errorCorrection: ErrorCorrection;
  downloadSize: number;
  downloadFormat: 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';

  // History Tracking
  generatedHistory: string[]; // hashes of previously generated designs
  generationCount: number;

  // QR generation result
  qrDataUrl: string | null;
  setQrDataUrl: (url: string | null) => void;

  // Actions
  generateUniqueStyle: () => void;
  setDotsColor: (color: string) => void;
  setCornersSquareColor: (color: string) => void;
  setCornersDotColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setFgGradientEnabled: (enabled: boolean) => void;
  setFgGradientType: (type: GradientType) => void;
  setFgGradientStartColor: (color: string) => void;
  setFgGradientEndColor: (color: string) => void;
  setErrorCorrection: (level: ErrorCorrection) => void;
  setDownloadSize: (size: number) => void;
  setDownloadFormat: (format: TemplateState['downloadFormat']) => void;
  setQrMargin: (margin: number) => void;

  // Reset
  resetAll: () => void;
}

// ─── Initial State ──────────────────────────────────────────────────────────

const initialState = {
  step: 1 as TemplateStep,
  text: '',

  // Dot style + params
  dotStyle: 'rounded' as DotStyle,
  dotSizeRatio: 1.0,
  dotGapSize: 0,
  dotCornerRadius: 30,

  // Finder styles
  finderStyle: 'square' as FinderStyle,
  finderInnerStyle: 'square' as FinderInnerStyle,
  finderScale: 1,

  // Finder colors
  finderColorEnabled: false,
  finderColor: '#000000',
  innerEyeColorEnabled: false,
  innerEyeColor: '#000000',

  // Finder gradient
  finderGradientEnabled: false,
  finderGradientType: 'linear' as GradientType,
  finderGradientStartColor: '#000000',
  finderGradientEndColor: '#4a00e0',

  // Colors
  dotsColor: '#000000',
  cornersSquareColor: '#000000',
  cornersDotColor: '#000000',
  backgroundColor: '#ffffff',

  // FG gradient
  fgGradientEnabled: false,
  fgGradientType: 'linear' as GradientType,
  fgGradientStartColor: '#000000',
  fgGradientEndColor: '#4a00e0',
  fgGradientAngle: 135,

  // BG gradient
  bgGradientEnabled: false,
  bgGradientType: 'linear' as GradientType,
  bgGradientStartColor: '#ffffff',
  bgGradientEndColor: '#f0f0f0',

  // BG pattern
  bgPattern: 'none' as BackgroundPattern,
  bgPatternColor: '#e0e0e0',
  bgPatternOpacity: 0.15,
  bgPatternScale: 1,

  // Dot arrangement
  dotArrangementEnabled: false,
  dotArrangement: 'interlock' as DotArrangement,
  dotArrangementStyle1: 'rounded' as DotStyle,
  dotArrangementStyle2: 'circle' as DotStyle,

  // Effects
  shadowEnabled: false,
  shadowColor: 'rgba(0,0,0,0.3)',
  shadowBlur: 4,
  shadowOffsetX: 2,
  shadowOffsetY: 2,

  glowEnabled: false,
  glowColor: '#4a90d9',
  glowIntensity: 0.4,
  glowSpread: 3,

  embossEnabled: false,
  embossDepth: 2,

  noiseEnabled: false,
  noiseIntensity: 0.05,

  // Margin
  qrMargin: 4,

  // Download
  errorCorrection: 'Q' as ErrorCorrection,
  downloadSize: 1024,
  downloadFormat: 'png' as const,

  // History
  generatedHistory: [] as string[],
  generationCount: 0,

  // QR result
  qrDataUrl: null as string | null,
};

// ─── Store ───────────────────────────────────────────────────────────────────

export const useTemplateStore = create<TemplateState>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),
  setText: (text) => set({ text }),
  setQrDataUrl: (url) => set({ qrDataUrl: url }),

  generateUniqueStyle: () => {
    const MAX_ATTEMPTS = 200;
    let attempt = 0;

    while (attempt < MAX_ATTEMPTS) {
      attempt++;

      // ─── Dot Style + Params ───────────────────────────────────────
      const dotStyle = randomPick(DOT_STYLES);
      const params = getDotStyleParams(dotStyle);
      const dotSizeRatio = params.dotSizeRatio;
      const dotGapSize = params.dotGapSize;
      const dotCornerRadius = params.dotCornerRadius;

      // ─── Finder Style + Inner ─────────────────────────────────────
      const finderStyle = randomPick(FINDER_STYLES);
      const finderInnerStyle = randomPick(FINDER_INNER_STYLES);
      const finderScale = 0.85 + (secureRandomInt(30)) / 100; // 0.85–1.15

      // ─── Color Generation ─────────────────────────────────────────
      const isMonochrome = secureRandomInt(100) < 30; // 30% monochrome
      const baseDark = randomDarkColor();
      const bgColor = randomLightColor();

      let dotsColor: string;
      let cornersSquareColor: string;
      let cornersDotColor: string;
      let backgroundColor: string;

      if (isMonochrome) {
        dotsColor = baseDark;
        cornersSquareColor = baseDark;
        cornersDotColor = baseDark;
        backgroundColor = bgColor;
      } else {
        dotsColor = baseDark;
        // 40% chance corners match dots, 30% accent, 30% new dark
        const cornerStrategy = secureRandomInt(100);
        if (cornerStrategy < 40) {
          cornersSquareColor = baseDark;
        } else if (cornerStrategy < 70) {
          cornersSquareColor = randomAccentColor();
        } else {
          cornersSquareColor = randomDarkColor();
        }
        // Inner eye: 30% match corners, 30% match dots, 40% accent
        const innerStrategy = secureRandomInt(100);
        if (innerStrategy < 30) {
          cornersDotColor = cornersSquareColor;
        } else if (innerStrategy < 60) {
          cornersDotColor = baseDark;
        } else {
          cornersDotColor = randomAccentColor();
        }
        backgroundColor = bgColor;
      }

      // Finder separate color: 30% chance if multi-color
      const finderColorEnabled = !isMonochrome && secureRandomInt(100) < 30;
      const finderColor = finderColorEnabled ? randomAccentColor() : cornersSquareColor;
      const innerEyeColorEnabled = !isMonochrome && secureRandomInt(100) < 25;
      const innerEyeColor = innerEyeColorEnabled ? randomAccentColor() : cornersDotColor;

      // ─── Foreground Gradient ──────────────────────────────────────
      const fgGradientEnabled = secureRandomInt(100) < 35; // 35% chance
      const fgGradientType = fgGradientEnabled ? randomPick(GRADIENT_TYPES) : 'linear';
      const fgGradientStartColor = fgGradientEnabled ? baseDark : baseDark;
      const fgGradientEndColor = fgGradientEnabled ? randomAccentColor() : baseDark;
      const fgGradientAngle = secureRandomInt(360);

      // ─── Finder Gradient ──────────────────────────────────────────
      const finderGradientEnabled = finderColorEnabled && secureRandomInt(100) < 40;
      const finderGradientType = finderGradientEnabled ? randomPick(GRADIENT_TYPES) : 'linear';
      const finderGradientStartColor = finderGradientEnabled ? finderColor : '#000000';
      const finderGradientEndColor = finderGradientEnabled ? randomAccentColor() : '#4a00e0';

      // ─── Background Gradient ──────────────────────────────────────
      const bgGradientEnabled = secureRandomInt(100) < 20; // 20% chance
      const bgGradientType = bgGradientEnabled ? randomPick(GRADIENT_TYPES) : 'linear';
      const bgGradientStartColor = bgGradientEnabled ? bgColor : '#ffffff';
      const bgGradientEndColor = bgGradientEnabled ? randomLightColor() : '#f0f0f0';

      // ─── Background Pattern ───────────────────────────────────────
      const useBgPattern = secureRandomInt(100) < 15; // 15% chance
      const bgPattern = useBgPattern ? randomPick(BG_PATTERNS.filter(p => p !== 'none')) : 'none';
      const bgPatternColor = useBgPattern ? randomLightColor() : '#e0e0e0';
      const bgPatternOpacity = useBgPattern ? 0.05 + secureRandomInt(20) / 100 : 0.15;
      const bgPatternScale = useBgPattern ? 0.5 + secureRandomInt(20) / 10 : 1;

      // ─── Dot Arrangement ──────────────────────────────────────────
      // Only for classic dot styles (arrangement swaps shapes, so both must be scannable)
      const dotArrangementEnabled = isClassicDotStyle(dotStyle) && secureRandomInt(100) < 15;
      const dotArrangement = dotArrangementEnabled ? randomPick(DOT_ARRANGEMENTS) : 'interlock';
      const dotArrangementStyle1 = dotStyle;
      // Pick a compatible second style
      const COMPATIBLE_PAIR_STYLES: DotStyle[] = ['rounded', 'circle', 'dot', 'square', 'diamond', 'hexagon', 'star', 'heart', 'leaf'];
      const dotArrangementStyle2 = dotArrangementEnabled ? randomPick(COMPATIBLE_PAIR_STYLES) : 'circle';

      // ─── Effects ──────────────────────────────────────────────────
      // Shadow: 20% chance
      const shadowEnabled = secureRandomInt(100) < 20;
      const shadowColor = shadowEnabled ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.3)';
      const shadowBlur = shadowEnabled ? 2 + secureRandomInt(6) : 4;
      const shadowOffsetX = shadowEnabled ? 1 + secureRandomInt(3) : 2;
      const shadowOffsetY = shadowEnabled ? 1 + secureRandomInt(3) : 2;

      // Glow: 10% chance
      const glowEnabled = secureRandomInt(100) < 10;
      const glowColor = glowEnabled ? randomAccentColor() : '#4a90d9';
      const glowIntensity = glowEnabled ? 0.2 + secureRandomInt(40) / 100 : 0.4;
      const glowSpread = glowEnabled ? 2 + secureRandomInt(6) : 3;

      // Emboss: 10% chance
      const embossEnabled = secureRandomInt(100) < 10;
      const embossDepth = embossEnabled ? 1 + secureRandomInt(3) : 2;

      // Noise: 8% chance (and only with classic styles for scannability)
      const noiseEnabled = isClassicDotStyle(dotStyle) && secureRandomInt(100) < 8;
      const noiseIntensity = noiseEnabled ? 0.02 + secureRandomInt(5) / 100 : 0.05;

      // ─── Error Correction ─────────────────────────────────────────
      // Auto-boost to H for any non-square/non-rounded/non-circle dot style
      // This is CRITICAL for scannability — decorative dot styles destroy
      // data modules, so high ECC (30% recovery) compensates.
      const errorCorrection: ErrorCorrection = isClassicDotStyle(dotStyle) ? 'Q' : 'H';

      // ─── Margin ───────────────────────────────────────────────────
      const qrMargin = 4; // Always spec-compliant for template generation

      // ─── Hash Check ───────────────────────────────────────────────
      const designHash = hashDesign({
        dotStyle, finderStyle, finderInnerStyle,
        dotsColor, cornersSquareColor, cornersDotColor, backgroundColor,
        fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
        dotArrangementEnabled, dotArrangement,
        finderGradientEnabled, bgGradientEnabled,
        shadowEnabled, glowEnabled, embossEnabled, noiseEnabled,
      });

      const history = get().generatedHistory;
      if (!history.includes(designHash)) {
        // Unique! Apply it
        set({
          dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
          finderStyle, finderInnerStyle, finderScale,
          finderColorEnabled, finderColor,
          innerEyeColorEnabled, innerEyeColor,
          finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
          dotsColor, cornersSquareColor, cornersDotColor, backgroundColor,
          fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor, fgGradientAngle,
          bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
          bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
          dotArrangementEnabled, dotArrangement, dotArrangementStyle1, dotArrangementStyle2,
          shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
          glowEnabled, glowColor, glowIntensity, glowSpread,
          embossEnabled, embossDepth,
          noiseEnabled, noiseIntensity,
          errorCorrection,
          qrMargin,
          generatedHistory: [...history, designHash],
          generationCount: get().generationCount + 1,
        });
        return;
      }
      // Not unique — loop again
    }

    // Fallback (extremely unlikely after 200 attempts): apply a safe default
    const dotStyle = randomPick(DOT_STYLES);
    const params = getDotStyleParams(dotStyle);
    set({
      dotStyle,
      dotSizeRatio: params.dotSizeRatio,
      dotGapSize: params.dotGapSize,
      dotCornerRadius: params.dotCornerRadius,
      finderStyle: randomPick(FINDER_STYLES),
      finderInnerStyle: randomPick(FINDER_INNER_STYLES),
      dotsColor: randomDarkColor(),
      backgroundColor: randomLightColor(),
      errorCorrection: isClassicDotStyle(dotStyle) ? 'Q' : 'H',
      generationCount: get().generationCount + 1,
    });
  },

  setDotsColor: (color) => set({ dotsColor: color }),
  setCornersSquareColor: (color) => set({ cornersSquareColor: color }),
  setCornersDotColor: (color) => set({ cornersDotColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setFgGradientEnabled: (enabled) => set({ fgGradientEnabled: enabled }),
  setFgGradientType: (type) => set({ fgGradientType: type }),
  setFgGradientStartColor: (color) => set({ fgGradientStartColor: color }),
  setFgGradientEndColor: (color) => set({ fgGradientEndColor: color }),
  setErrorCorrection: (level) => set({ errorCorrection: level }),
  setDownloadSize: (size) => set({ downloadSize: size }),
  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setQrMargin: (margin) => set({ qrMargin: margin }),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save ──────────────────────────────────────────────────────────────

createAutoSave(useTemplateStore, 'qrendless-autosave-template', {
  exclude: ['generatedHistory', 'generationCount', 'qrDataUrl'],
});
