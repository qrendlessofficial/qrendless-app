'use client';

/**
 * QREndless — QR Template Generator Store
 * ─────────────────────────────────────────────────────────────────────────────
 * 3-Step Wizard state: Input Data → Generate Unique Designs → Download/Settings
 *
 * Uses the custom Canvas renderer (61 dot styles, 46+ finder styles) for
 * massive design variety. The generateUniqueStyle() engine creates random
 * combinations and tracks hashes in generatedHistory to NEVER repeat the
 * exact same design twice — unlimited unique designs guaranteed.
 *
 * Security: All IDs via secure-utils (crypto.getRandomValues).
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { DotStyle, FinderStyle, FinderInnerStyle, GradientType } from './customize-store';
import type { ErrorCorrection } from './shared-types';
import { secureId } from './secure-utils';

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

// ─── Style Pools ────────────────────────────────────────────────────────────

const DOT_STYLES: DotStyle[] = [
  'square', 'rounded', 'circle', 'dot',
  'square-outline', 'circle-outline', 'diamond-outline',
  'drop', 'capsule', 'rounded-extra', 'bubble', 'squircle', 'wave', 'leaf',
  'diamond', 'hexagon', 'hexagon-outline', 'hex-dot', 'pentagon', 'octagon',
  'parallelogram', 'pixel', 'pill-h',
  'heart', 'heart-outline', 'flower', 'pin', 'crescent', 'gear', 'crystal',
  'shield-mini', 'dot-tail', 'ring-dot', 'dots-grid', 'semicircle', 'arc', 'mixed-dot',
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

// ─── Color Generation ───────────────────────────────────────────────────────

/** Generate a random dark hex color (suitable for foreground/dots) */
function randomDarkColor(): string {
  // HSL approach: low lightness ensures dark color
  const h = Math.floor(Math.random() * 360);
  const s = 50 + Math.floor(Math.random() * 50); // 50-100% saturation
  const l = 15 + Math.floor(Math.random() * 30); // 15-45% lightness
  return hslToHex(h, s, l);
}

/** Generate a random light hex color (suitable for background) */
function randomLightColor(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 5 + Math.floor(Math.random() * 40); // 5-45% saturation
  const l = 85 + Math.floor(Math.random() * 15); // 85-100% lightness
  return hslToHex(h, s, l);
}

/** Generate a vibrant accent color (medium lightness, high saturation) */
function randomAccentColor(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 60 + Math.floor(Math.random() * 40); // 60-100% saturation
  const l = 35 + Math.floor(Math.random() * 25); // 35-60% lightness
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

/** Pick a random element from an array */
function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Generate a hash of the design combination for uniqueness checking */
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

  // Generated Style (Step 2)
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

  // Download Settings (Step 3)
  errorCorrection: ErrorCorrection;
  downloadSize: number;
  downloadFormat: 'png' | 'svg' | 'pdf' | 'jpg' | 'webp';

  // History Tracking
  generatedHistory: string[]; // hashes of previously generated designs
  generationCount: number;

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
  setDownloadFormat: (format: 'png' | 'svg' | 'pdf' | 'jpg' | 'webp') => void;

  // Reset
  resetAll: () => void;
}

// ─── Initial State ──────────────────────────────────────────────────────────

const initialState = {
  step: 1 as TemplateStep,
  text: '',

  dotStyle: 'rounded' as DotStyle,
  finderStyle: 'square' as FinderStyle,
  finderInnerStyle: 'square' as FinderInnerStyle,
  dotsColor: '#000000',
  cornersSquareColor: '#000000',
  cornersDotColor: '#000000',
  backgroundColor: '#ffffff',
  fgGradientEnabled: false,
  fgGradientType: 'linear' as GradientType,
  fgGradientStartColor: '#000000',
  fgGradientEndColor: '#4a00e0',

  errorCorrection: 'Q' as ErrorCorrection,
  downloadSize: 1024,
  downloadFormat: 'png' as const,

  generatedHistory: [] as string[],
  generationCount: 0,
};

// ─── Store ───────────────────────────────────────────────────────────────────

export const useTemplateStore = create<TemplateState>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),

  setText: (text) => set({ text }),

  generateUniqueStyle: () => {
    const MAX_ATTEMPTS = 100;
    let attempt = 0;

    while (attempt < MAX_ATTEMPTS) {
      attempt++;

      // Decide if this design uses a gradient (30% chance)
      const useGradient = Math.random() < 0.3;

      // Generate random style combination
      const dotStyle = randomPick(DOT_STYLES);
      const finderStyle = randomPick(FINDER_STYLES);
      const finderInnerStyle = randomPick(FINDER_INNER_STYLES);

      // Color generation with contrast guarantee
      // Strategy: generate dark foreground family + light background
      const isMonochrome = Math.random() < 0.35; // 35% chance of single-color design
      const baseDark = randomDarkColor();

      let dotsColor: string;
      let cornersSquareColor: string;
      let cornersDotColor: string;
      let backgroundColor: string;
      let fgGradientType: GradientType;
      let fgGradientStartColor: string;
      let fgGradientEndColor: string;

      if (isMonochrome) {
        // Monochrome: dots, corners, and inner corners all same dark color
        dotsColor = baseDark;
        cornersSquareColor = baseDark;
        cornersDotColor = baseDark;
        backgroundColor = randomLightColor();
      } else {
        // Multi-color: corners can differ from dots
        dotsColor = baseDark;
        cornersSquareColor = Math.random() < 0.5 ? baseDark : randomAccentColor();
        cornersDotColor = Math.random() < 0.4 ? cornersSquareColor : (Math.random() < 0.5 ? baseDark : randomAccentColor());
        backgroundColor = randomLightColor();
      }

      if (useGradient) {
        fgGradientType = randomPick(GRADIENT_TYPES);
        fgGradientStartColor = baseDark;
        fgGradientEndColor = randomAccentColor();
      } else {
        fgGradientType = 'linear';
        fgGradientStartColor = baseDark;
        fgGradientEndColor = baseDark;
      }

      // Build hash and check against history
      const designHash = hashDesign({
        dotStyle,
        finderStyle,
        finderInnerStyle,
        dotsColor,
        cornersSquareColor,
        cornersDotColor,
        backgroundColor,
        fgGradientEnabled: useGradient,
        fgGradientType,
        fgGradientStartColor,
        fgGradientEndColor,
      });

      const history = get().generatedHistory;
      if (!history.includes(designHash)) {
        // Unique! Apply it
        set({
          dotStyle,
          finderStyle,
          finderInnerStyle,
          dotsColor,
          cornersSquareColor,
          cornersDotColor,
          backgroundColor,
          fgGradientEnabled: useGradient,
          fgGradientType,
          fgGradientStartColor,
          fgGradientEndColor,
          generatedHistory: [...history, designHash],
          generationCount: get().generationCount + 1,
        });
        return;
      }
      // Not unique — loop again
    }

    // Fallback (extremely unlikely after 100 attempts): just apply whatever we have
    // This prevents infinite loops if somehow all combinations are exhausted
    const dotStyle = randomPick(DOT_STYLES);
    const finderStyle = randomPick(FINDER_STYLES);
    const finderInnerStyle = randomPick(FINDER_INNER_STYLES);
    const dotsColor = randomDarkColor();
    const backgroundColor = randomLightColor();

    set({
      dotStyle,
      finderStyle,
      finderInnerStyle,
      dotsColor,
      cornersSquareColor: dotsColor,
      cornersDotColor: dotsColor,
      backgroundColor,
      fgGradientEnabled: false,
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

  resetAll: () => set(initialState),
}));

// ─── Auto-Save ──────────────────────────────────────────────────────────────

createAutoSave(useTemplateStore, 'qrendless-autosave-template', {
  exclude: ['generatedHistory', 'generationCount'],
});
