/**
 * QREndless - Customize QR Store
 * World-Class QR code customization state management
 * Separate from qr-store — fully independent Customize mode
 *
 * Features:
 * - 42 Dot Styles, 38 Finder Styles, 25 Premium SVG Frame Styles
 * - Brand-inspired Style Templates (Follow Grad, Linkus Blue), Advanced Logo, Effects, Patterns
 * - Undo/Redo History System
 * - Real-time Scannability Score
 * - Environment Simulator (Normal/Sunlight/Dark Room)
 * - Advanced Export (DPI, Scale 1x-10x, Transparent BG, Anti-alias)
 * - Print Specifications (Bleed/Trim, CMYK, Safe Zone)
 * - Animated GIF Export
 * - URL State Compression (LZ-String)
 * - Keyboard Shortcuts
 * - Smart Palette from Logo
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import { getTypeById } from '@/lib/qr-types';
import type { LogoTextFont, TextGradientType, TextGradientStop } from '@/lib/logo-presets';
import type { AppStep } from '@/lib/shared-types';
import { logger } from '@/lib/logger';

// ─── Numeric value clamping helper ───────────────────────────────────────────
// Every numeric store field is clamped to a sane range at the setter level.
// This prevents session restore bugs, direct store calls, or buggy UI sliders
// from feeding extreme/negative values to the renderer (which could allocate
// gigabytes of canvas memory or draw NaN-sized shapes).
//
// Why a helper? Before this, only 4 fields were clamped (qrMargin, frameTextSize,
// frameTextArc, frameTextLetterSpacing). Every other numeric field — logoSize,
// dotSizeRatio, finderScale, dotGapSize, dotCornerRadius, etc. — accepted any
// value, including NaN and negatives. Audit edge case 3.
function clamp(value: number, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

// ─── Download Step View Toggle ───────────────────────────────────────────────
// On the `download` step, the right panel can show either the full customization
// panel (15 tabs) or a dedicated, bulk-style Download page.
export type DownloadView = 'customize' | 'download';

// ─── Premium Dot Styles (61 curated options: 37 originals + 24 new) ───────────
// Curated for premium scannability. Sharp/angled shapes that break mobile
// scanning (zigzags, snowflakes, spirals, etc.) and cheap/childish shapes
// (clover, bean, orbit, checkerboard) have been removed.
// Selecting any non-square style auto-boosts error correction to H (30%).
export type DotStyle =
  // Category 1: The Classics (scan-perfect)
  | 'square' | 'rounded' | 'circle' | 'dot'
  // Category 2: Outlines (modern & elegant)
  | 'square-outline' | 'circle-outline' | 'diamond-outline'
  // Category 3: Soft & Fluid (high-end feel)
  | 'drop' | 'capsule' | 'rounded-extra' | 'bubble' | 'squircle' | 'wave' | 'leaf'
  // Category 4: Geometric & Tech
  | 'diamond' | 'hexagon' | 'hexagon-outline' | 'hex-dot' | 'pentagon' | 'octagon'
  | 'parallelogram' | 'pixel' | 'pill-h'
  // Category 5: Marketing & Niche
  | 'heart' | 'heart-outline' | 'flower' | 'pin' | 'crescent' | 'gear' | 'crystal'
  | 'shield-mini' | 'dot-tail' | 'ring-dot' | 'dots-grid' | 'semicircle' | 'arc' | 'mixed-dot'
  // ── NEW: 24 Premium Patterns (Priority 1-4) ──
  // Priority 1 — Must Have
  | 'star' | 'cross' | 'plus' | 'x' | 'blob' | 'lego' | 'ribbon' | 'sparkle'
  | 'triangle' | 'honeycomb'
  // Priority 2 — Premium Demand
  | 'star-outline' | 'triangle-outline' | 'rhombus' | 'rhombus-outline'
  | 'arrow' | 'arrow-outline'
  // Priority 3 — Modern SaaS / Tech
  | 'circuit' | 'network' | 'node' | 'cube' | 'cube-outline'
  // Priority 4 — Luxury / Premium Brand
  | 'lotus' | 'gem' | 'petal'
  // ── NEW: 3 Latest Pattern dot styles (from user SVG references) ──
  // gapped-square: small centered square (~60% cell) with visible gap (No1-5 SVGs)
  // maze: connected/merging squares — adjacent modules join into maze paths (No6a SVG)
  // rounded-block: rounded corner square block with ~20% radius (No6b SVG)
  | 'gapped-square' | 'maze' | 'rounded-block'
  // checkerboard: alternating big/small squares by (row+col) parity — checkerboard
  // texture from the user's "no2" SVG (full squares at alternating diagonal positions).
  // Big dots fill the cell (echoing the SVG's "on" cells); small dots (~50%) keep
  // all data modules visible so the QR stays scannable.
  | 'checkerboard'
  // soft-square: pillow-soft rounded square at ~96% cell with ~38% corner radius —
  // a premium soft rounded look (SVG Repo CC0 QR illustration). Softer than
  // rounded-block (20%) and 'rounded' (30% baseline), more squared than 'squircle'.
  | 'soft-square'
  // l-corner: L-shaped/corner-bracket module — each dot is an L (right-angle bracket)
  // rotated by (row+col) parity into 4 orientations, creating a connected mechanical
  // look. From the user's "no1" SVG (L-shaped polygons + bars + connected shapes).
  | 'l-corner'
  // ── Legacy / Deprecated: Still handled by the renderer for backward compatibility
  // with saved design files, but NOT offered in the UI picker. These were removed
  // from the curated set because they break mobile scanning or look cheap/childish.
  /** @deprecated — breaks mobile scanning or cheap/childish look */
  | 'clover' | 'kite' | 'star-4' | 'star-6' | 'star-8' | 'asterisk'
  /** @deprecated — breaks mobile scanning or cheap/childish look */
  | 'spiral' | 'teardrop' | 'zigzag' | 'starburst' | 'plus-rounded' | 'chevron'
  /** @deprecated — breaks mobile scanning or cheap/childish look */
  | 'bean' | 'orbit' | 'snowflake' | 'compass' | 'triple-dot';

// ─── Premium Finder/Eye Styles (46 options) ─────────────────────────────────
export type FinderStyle =
  | 'square' | 'rounded' | 'circle' | 'leaf' | 'dot'
  | 'star' | 'cross' | 'heart' | 'hexagon'
  | 'frame-only' | 'bullseye' | 'eye'
  | 'corner-cut' | 'inverted' | 'dots-ring'
  | 'octagon' | 'pentagon'
  // New finder styles (20 more)
  | 'square-circle' | 'circle-square' | 'rounded-circle' | 'rounded-square'
  | 'star-star' | 'dots-square' | 'line-frame' | 'bold-frame'
  | 'double-ring' | 'crosshair' | 'target' | 'petal'
  | 'blob' | 'pixel-frame' | 'neon-frame' | 'dashed-frame'
  | 'arrow-finder' | 'minimal-dots' | 'diamond-ring' | 'hexagon-ring'
  // ── NEW: 6 premium eye-frame styles (Task 4-5)
  | 'gem-eye' | 'crystal-eye' | 'orbit-eye'
  | 'ribbon-eye' | 'pill-eye' | 'beveled-eye'
  // ── NEW: 4 screenshot-derived finder styles (Task 6)
  | 'trapezoid-finder' | 'bars-vertical' | 'bars-horizontal' | 'dotted-square-finder'
  // ── NEW: clover finder style (Task 7)
  | 'clover'
  // ── NEW: 10 premium finder styles (Task 8)
  | 'scallop' | 'gear-eye'
  | 'starburst-ring' | 'dot-matrix'
  | 'chevron-eye'
  | 'cross-rounded' | 'morse-frame';

// ─── Finder Inner Eye Styles (24 options) ────────────────────────────────────
export type FinderInnerStyle =
  | 'square' | 'circle' | 'diamond' | 'rounded' | 'dot'
  | 'cross' | 'star' | 'heart' | 'hexagon' | 'triangle'
  | 'leaf'
  // New inner eye styles (9 more)
  | 'star-4' | 'star-6' | 'squircle' | 'capsule'
  | 'arrow' | 'shield' | 'octagon' | 'pentagon' | 'crescent'
  // ── NEW: screenshot-derived inner eye styles (4 more)
  | 'trapezoid' | 'hollow-square' | 'hollow-circle' | 'starburst'
  // ── NEW: 4 premium inner-eye styles (Task 4-5)
  | 'gem' | 'orbit' | 'flower-4' | 'ring-solid'
  // ── NEW: 2 screenshot-derived inner-eye styles (Task 6)
  | 'hollow-rounded' | 'dotted-border'
  // ── NEW: clover inner-eye style (Task 7)
  | 'clover';

// ─── Gradient Types (5 options) ───────────────────────────────────────────────
export type GradientType = 'linear' | 'radial' | 'conic' | 'diamond' | 'spiral';

// ─── Dot Pattern Arrangement (7 options) ───────────────────────────────────────
// Two-dot-style arrangement patterns mapped per-module across the QR data dots.
// Each data module is rendered with one of two user-selected dot STYLES based on
// its (row, col) position and the chosen pattern — this changes the dot SHAPE
// pattern, NOT the colour.
export type DotArrangement =
  | 'horizontal'   // left→right split
  | 'vertical'     // top→bottom split
  | 'interlock'    // checkerboard
  | 'radial'       // center→edge rings
  | 'tl-br'        // top-left → bottom-right diagonal
  | 'tr-bl'        // top-right → bottom-left diagonal
  | 'cross';       // center cross/plus

// ─── Frame Text Position ─────────────────────────────────────────────────────
export type FrameTextPosition = 'bottom' | 'top' | 'left' | 'right' | 'center';

// ─── Premium SVG Frame Styles (51 options: 21 original + 30 new) ──────────────
export type FrameStyle =
  // Modern Frames (7)
  | 'rounded-pill-frame' | 'top-banner-frame' | 'pointed-tooltip-frame'
  | 'badge-circle-frame' | 'neon-glow-frame' | 'smartphone-frame'
  | 'ticket-stub-frame'
  // Themed Frames (8)
  | 'gift-tag-frame' | 'price-tag-frame' | 'certificate-frame'
  | 'eco-leaf-frame' | 'medical-cross-frame' | 'shield-trust-frame'
  | 'wave-liquid-frame' | 'minimal-dashed-frame'
  // Professional Frames (6)
  | 'bottom-frame' | 'bubble-frame' | 'bottom-tooltip-frame'
  | 'video-frame' | 'letter-frame' | 'takeaway-frame'
  // ── NEW: 30 Premium Frames (different design styles) ──
  // Luxury & Ornate (6)
  | 'luxury-gold-frame' | 'art-deco-frame' | 'elegant-serif-frame'
  | 'crystal-faceted-frame' | 'floral-wreath-frame' | 'ribbon-banner-frame'
  // Modern & Minimal (6)
  | 'minimal-line-frame' | 'bold-block-frame' | 'gradient-mesh-frame'
  | 'glassmorphism-frame' | 'soft-bubble-frame' | 'geo-triangle-frame'
  // Tech & Industrial (6)
  | 'hex-tech-frame' | 'circuit-board-frame' | 'tech-corner-frame'
  | 'industrial-frame' | 'diamond-plate-frame' | 'dot-matrix-frame'
  // Creative & Artistic (6)
  | 'watercolor-frame' | 'brush-stroke-frame' | 'origami-frame'
  | 'retro-wave-frame' | 'cosmic-frame' | 'neon-sign-frame'
  // Themed & Specialty (6)
  | 'vintage-stamp-frame' | 'polaroid-frame' | 'stamp-circle-frame'
  | 'wave-ocean-frame' | 'chevron-frame' | 'brutalist-frame'
  // ── NEW: 12 "SCAN ME" Minimal Frames (clean modern designs) ──
  | 'scan-me-corners' | 'scan-me-top-pill' | 'scan-me-bottom-bar'
  | 'scan-me-dashed-pill' | 'scan-me-speech-bottom' | 'scan-me-black-tag'
  | 'scan-me-corner-dashed' | 'scan-me-scallop' | 'scan-me-double-line'
  | 'scan-me-black-circle' | 'scan-me-tab-dashed' | 'scan-me-label-brackets'
  // ── NEW: 16 Premium Script Frames (elegant calligraphy designs) ──
  | 'calligraphy-frame' | 'arrow-curve-frame' | 'postal-letter-frame'
  | 'scratch-doodle-frame' | 'shopping-bag-frame' | 'bold-scan-frame'
  | 'bottom-script-frame' | 'bubble-script-frame' | 'bottom-tooltip-script-frame'
  | 'video-script-frame' | 'gift-script-frame' | 'coffee-script-frame'
  | 'takeaway-delivery-frame' | 'chef-script-frame' | 'bottom-header-script-frame'
  | 'takeaway-cup-script-frame'
  // ── NEW: Simple canvas-drawn border shapes (8 more, screenshot-derived)
  // These are NOT SVG template frames — they render as a shaped border outline
  // drawn directly on the canvas around the QR area.
  | 'border-circle' | 'border-wavy'
  | 'border-flat-top' | 'border-flat-bottom'
  | 'border-flat-left' | 'border-flat-right'
  | 'border-flat-tb' | 'border-flat-lr'
  // ── NEW: 18 Showcase Frames (designer SVG frames with baked-in CTA text) ──
  | 'showcase-clipboard-frame' | 'showcase-phone-frame' | 'showcase-tablet-frame'
  | 'showcase-corner-brackets-frame' | 'showcase-bracket-pill-frame'
  | 'showcase-tech-badge-frame' | 'showcase-gradient-bubble-frame'
  | 'showcase-pay-here-frame' | 'showcase-dark-scan-frame'
  | 'showcase-ribbon-banner-frame' | 'showcase-nested-square-frame'
  | 'showcase-swallowtail-frame' | 'showcase-capsule-frame'
  | 'showcase-arrow-curve-frame' | 'showcase-deep-rounded-frame'
  | 'showcase-chevron-pocket-frame' | 'showcase-dark-plaque-frame'
  | 'showcase-hand-gesture-frame'
  // ── NEW: 21 Showcase V2 Frames (designer SVG frames with baked-in CTA text) ──
  | 'showcase2-chat-bubble-frame' | 'showcase2-phone-chassis-frame'
  | 'showcase2-stadium-split-frame' | 'showcase2-phone-fingers-frame'
  | 'showcase2-pointer-bracket-frame' | 'showcase2-shield-card-frame'
  | 'showcase2-smartphone-pro-frame' | 'showcase2-crosshair-card-frame'
  | 'showcase2-angled-plate-frame' | 'showcase2-hangtag-pull-frame'
  | 'showcase2-arch-boutique-frame' | 'showcase2-blue-wave-frame'
  | 'showcase2-neon-slate-frame' | 'showcase2-insta-gradient-frame'
  | 'showcase2-tap-scan-frame' | 'showcase2-organic-fluid-frame'
  | 'showcase2-cyber-hex-frame' | 'showcase2-verified-slate-frame'
  | 'showcase2-arch-ribbon-frame' | 'showcase2-ticket-play-frame'
  | 'showcase2-dashboard-online-frame'
  // Showcase V3 (4 frames)
  | 'showcase3-check-in-frame' | 'showcase3-qr-column-frame'
  | 'showcase3-scan-blue-frame' | 'showcase3-attention-frame'
  // WiFi Special (7 frames)
  | 'wifi-instant-frame' | 'wifi-guest-frame'
  | 'wifi-connect-frame' | 'wifi-key-frame'
  | 'wifi-login-frame' | 'wifi-access-frame'
  | 'wifi-house-frame'
  // Social Media (10 brand frames)
  | 'social-facebook-frame' | 'social-instagram-frame'
  | 'social-x-frame' | 'social-linkedin-frame'
  | 'social-tiktok-frame' | 'social-pinterest-frame'
  | 'social-spotify-frame' | 'social-medium-frame'
  | 'social-youtube-frame' | 'social-reddit-frame'
  // Payment (3 brand frames)
  | 'payment-paypal-frame' | 'payment-bank-transfer-frame'
  | 'payment-apple-frame'
  // ── Legacy / Deprecated: Still handled by the renderer for backward compatibility
  // with saved design files, but NOT offered in the UI picker. These were renamed
  // or replaced by newer frame designs with better styling.
  /** @deprecated — renamed or replaced by newer frame designs */
  | 'bottom-tooltip' | 'basic-frame' | 'script-frame' | 'arrow-frame'
  /** @deprecated — renamed or replaced by newer frame designs */
  | 'shopping-bag' | 'scratch-frame' | 'takeaway-01' | 'gift-frame'
  /** @deprecated — renamed or replaced by newer frame designs */
  | 'coffee-frame' | 'takeaway-02' | 'chef-frame' | 'bottom-header';

// ─── Style Template Presets (brand-inspired QR designs) ───────────────────────
// Each template captures the visual DNA of a reference design: dot shape,
// finder (eye) shape, finder-inner shape, colors, gradient, and logo.
// Old templates (pay-blue, vem-noir) removed and replaced with new designs.
export type StyleTemplate = 'follow-grad' | 'linkus-blue';

// ─── Logo Background Shapes ───────────────────────────────────────────────────
export type LogoBgShape = 'square' | 'circle' | 'rounded' | 'hexagon' | 'diamond' | 'shield';

// ─── Background Pattern Types ─────────────────────────────────────────────────
export type BackgroundPattern =
  | 'none' | 'dots' | 'lines' | 'grid' | 'diagonal'
  | 'crosshatch' | 'noise' | 'geometric' | 'wave' | 'radial-burst';

// ─── Effect Types ─────────────────────────────────────────────────────────────
export type EffectType =
  | 'shadow' | 'glow' | 'blur' | 'reflection' | 'emboss'
  | 'noise' | 'vintage' | 'pixelate' | 'wave-distort' | 'glitch';

// ─── Environment Simulation Modes ─────────────────────────────────────────────
type EnvironmentMode = 'normal' | 'sunlight' | 'dark-room';

// ─── Color Profile Modes ──────────────────────────────────────────────────────
export type ColorProfile = 'rgb' | 'cmyk';

// ─── Customization Tabs (9 tabs — Print & Export moved to Download page) ───
export type CustomizeTab =
  | 'dots' | 'finder' | 'colors'
  | 'logo' | 'frame' | 'shadow-fx' | 'glow-fx'
  | 'scan-assure' | 'shortcuts';

// ─── Color Palette Presets ────────────────────────────────────────────────────
// (ColorPalette type removed — was declared but never used)

// ─── History Entry for Undo/Redo ──────────────────────────────────────────────
export interface HistoryEntry {
  timestamp: number;
  snapshot: Record<string, unknown>;
}

// ─── Scannability Result ──────────────────────────────────────────────────────
export interface ScannabilityResult {
  score: number;        // 0-100
  scannable: boolean;   // Whether jsQR can decode it
  warnings: string[];   // Specific warning messages
  decodedContent: string | null;  // What jsQR decoded (null if failed)
}

interface CustomizeState {
  // Current step in the flow
  step: AppStep;
  setStep: (step: AppStep) => void;

  // Selected category
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;

  // Selected QR type
  selectedTypeId: number | null;
  setSelectedType: (id: number | null) => void;

  // Form data
  formData: Record<string, string>;
  setFormData: (data: Record<string, string>) => void;
  resetFormData: () => void;
  updateFormField: (name: string, value: string) => void;

  // QR generation result
  qrDataUrl: string | null;
  qrSvgString: string | null;
  qrGenerated: boolean;
  qrGenerating: boolean;
  qrGenerationTime: number | null;
  qrVersion: number | null;
  qrModuleCount: number | null;
  qrDataLength: number | null;
  setQRGenerating: (generating: boolean) => void;
  setQRResult: (result: {
    dataUrl: string;
    svgString: string;
    generated: boolean;
    generationTime: number;
    version: number;
    moduleCount: number;
    dataLength: number;
  }) => void;
  clearQRResult: () => void;

  // Download settings
  downloadFormat: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent';
  setDownloadFormat: (format: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent') => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  setErrorCorrectionLevel: (level: 'L' | 'M' | 'Q' | 'H') => void;
  filename: string;
  setFilename: (name: string) => void;
  includeDate: boolean;
  setIncludeDate: (include: boolean) => void;

  // QR Margin / Quiet Zone (print safety) — 0–5 modules. Default 4 (spec-compliant).
  qrMargin: number;
  setQrMargin: (margin: number) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Encoded QR content string
  encodedContent: string;
  setEncodedContent: (content: string) => void;

  // Basic Colors
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  // ─── Premium Customization Fields ───

  // Dot/Module Style (42 options)
  dotStyle: DotStyle;
  setDotStyle: (style: DotStyle) => void;

  // Dot Size Ratio (0.3 - 1.0)
  dotSizeRatio: number;
  setDotSizeRatio: (ratio: number) => void;

  // Dot Gap Size (0 - 0.3)
  dotGapSize: number;
  setDotGapSize: (gap: number) => void;

  // Dot Corner Radius (0 - 0.5, for rounded styles)
  dotCornerRadius: number;
  setDotCornerRadius: (radius: number) => void;

  // Finder/Eye Pattern Style (40 options)
  finderStyle: FinderStyle;
  setFinderStyle: (style: FinderStyle) => void;

  // Finder Inner Eye Style (20 options)
  finderInnerStyle: FinderInnerStyle;
  setFinderInnerStyle: (style: FinderInnerStyle) => void;

  // Finder Scale (0.8 - 1.3)
  finderScale: number;
  setFinderScale: (scale: number) => void;

  // Finder (Eye) Color — separate from foreground dots color (OUTER eye)
  finderColorEnabled: boolean;
  setFinderColorEnabled: (enabled: boolean) => void;
  finderColor: string;
  setFinderColor: (color: string) => void;

  // Finder Inner Color — the color of the inner finder module (INNER eye dot)
  // Matches the CustomizeDownloadPopup's `finderInnerColor` field.
  finderInnerColor: string;
  setFinderInnerColor: (color: string) => void;

  // Finder Corner Radius — rounded corners for the finder pattern
  finderCornerRadius: number;
  setFinderCornerRadius: (radius: number) => void;

  // Finder Offset — positional offset for the finder pattern
  finderOffset: number;
  setFinderOffset: (offset: number) => void;

  // Inner Eye Color — separate from outer eye color (INNER eye dot)
  innerEyeColorEnabled: boolean;
  setInnerEyeColorEnabled: (enabled: boolean) => void;
  innerEyeColor: string;
  setInnerEyeColor: (color: string) => void;

  // Dot Color — separate from foreground (data dots only)
  dotColorEnabled: boolean;
  setDotColorEnabled: (enabled: boolean) => void;
  dotColor: string;
  setDotColor: (color: string) => void;

  // Dot Pattern Arrangement — two-dot-style pattern mapped per-module across data dots
  dotArrangementEnabled: boolean;
  setDotArrangementEnabled: (enabled: boolean) => void;
  dotArrangement: DotArrangement;
  setDotArrangement: (arrangement: DotArrangement) => void;
  dotArrangementStyle1: DotStyle;
  setDotArrangementStyle1: (style: DotStyle) => void;
  dotArrangementStyle2: DotStyle;
  setDotArrangementStyle2: (style: DotStyle) => void;

  // Single Dot Pattern — SEPARATE feature. Uses the main selected dotStyle; the
  // 7 patterns modulate dot SIZE per position (full vs reduced) so ONE dot shape
  // creates a size pattern. Mutually exclusive with the 2-style arrangement.
  singleDotPatternEnabled: boolean;
  setSingleDotPatternEnabled: (enabled: boolean) => void;
  singleDotPattern: DotArrangement;
  setSingleDotPattern: (pattern: DotArrangement) => void;
  singleDotPatternRatio: number;
  setSingleDotPatternRatio: (ratio: number) => void;

  // Finder (Eye) Gradient — separate from foreground dots gradient
  finderGradientEnabled: boolean;
  setFinderGradientEnabled: (enabled: boolean) => void;
  finderGradientType: GradientType;
  setFinderGradientType: (type: GradientType) => void;
  finderGradientStartColor: string;
  setFinderGradientStartColor: (color: string) => void;
  finderGradientEndColor: string;
  setFinderGradientEndColor: (color: string) => void;
  finderGradientAngle: number;
  setFinderGradientAngle: (angle: number) => void;
  finderGradientMidColor: string | null;
  setFinderGradientMidColor: (color: string | null) => void;

  // Foreground Gradient
  fgGradientEnabled: boolean;
  setFgGradientEnabled: (enabled: boolean) => void;
  fgGradientType: GradientType;
  setFgGradientType: (type: GradientType) => void;
  fgGradientStartColor: string;
  setFgGradientStartColor: (color: string) => void;
  fgGradientEndColor: string;
  setFgGradientEndColor: (color: string) => void;
  fgGradientAngle: number;
  setFgGradientAngle: (angle: number) => void;
  fgGradientMidColor: string | null;
  setFgGradientMidColor: (color: string | null) => void;

  // Background Gradient
  bgGradientEnabled: boolean;
  setBgGradientEnabled: (enabled: boolean) => void;
  bgGradientType: GradientType;
  setBgGradientType: (type: GradientType) => void;
  bgGradientStartColor: string;
  setBgGradientStartColor: (color: string) => void;
  bgGradientEndColor: string;
  setBgGradientEndColor: (color: string) => void;

  // Background Pattern
  bgPattern: BackgroundPattern;
  setBgPattern: (pattern: BackgroundPattern) => void;
  bgPatternColor: string;
  setBgPatternColor: (color: string) => void;
  bgPatternOpacity: number;
  setBgPatternOpacity: (opacity: number) => void;
  bgPatternScale: number;
  setBgPatternScale: (scale: number) => void;

  // Logo Overlay (Enhanced)
  logoEnabled: boolean;
  setLogoEnabled: (enabled: boolean) => void;
  logoDataUrl: string | null;
  setLogoDataUrl: (url: string | null) => void;
  logoSize: number;
  setLogoSize: (size: number) => void;
  logoPadding: number;
  setLogoPadding: (padding: number) => void;
  logoBgColor: string;
  setLogoBgColor: (color: string) => void;
  logoRounded: boolean;
  setLogoRounded: (rounded: boolean) => void;
  logoBgShape: LogoBgShape;
  setLogoBgShape: (shape: LogoBgShape) => void;
  logoBorderEnabled: boolean;
  setLogoBorderEnabled: (enabled: boolean) => void;
  logoBorderColor: string;
  setLogoBorderColor: (color: string) => void;
  logoBorderWidth: number;
  setLogoBorderWidth: (width: number) => void;
  logoOpacity: number;
  setLogoOpacity: (opacity: number) => void;
  logoShadowEnabled: boolean;
  setLogoShadowEnabled: (enabled: boolean) => void;

  // Logo Shadow styling (when logoShadowEnabled)
  logoShadowColor: string;
  setLogoShadowColor: (color: string) => void;
  logoShadowBlur: number;
  setLogoShadowBlur: (blur: number) => void;
  logoShadowOffsetX: number;
  setLogoShadowOffsetX: (offset: number) => void;
  logoShadowOffsetY: number;
  setLogoShadowOffsetY: (offset: number) => void;

  // Logo Overlay — Text Logo mode
  // When logoMode === 'text', the panel regenerates logoDataUrl from the
  // text fields below (see buildTextLogoSvg in logo-presets.ts). When
  // 'image', logoDataUrl comes from an upload or a preset pick.
  logoMode: 'image' | 'text';
  setLogoMode: (mode: 'image' | 'text') => void;
  logoText: string;
  setLogoText: (text: string) => void;
  logoTextFont: LogoTextFont;
  setLogoTextFont: (font: LogoTextFont) => void;
  logoTextColor: string;
  setLogoTextColor: (color: string) => void;
  logoTextBold: boolean;
  setLogoTextBold: (bold: boolean) => void;
  logoTextItalic: boolean;
  setLogoTextItalic: (italic: boolean) => void;
  logoTextSize: number;
  setLogoTextSize: (size: number) => void;

  // ─── Premium Text Logo: Custom Font (paste/upload) ─────────────────────────
  // When set, the canvas renderer uses this font instead of the built-in catalog.
  // customFontSrc is a URL (https://…font.woff2) OR a data: URL (base64 from upload).
  // Both are persisted in session + design JSON + share link so the user only
  // pastes/uploads once.
  logoCustomFontFamily: string | null;
  setLogoCustomFontFamily: (family: string | null) => void;
  logoCustomFontSrc: string | null;
  setLogoCustomFontSrc: (src: string | null) => void;
  logoCustomFontLabel: string | null;
  setLogoCustomFontLabel: (label: string | null) => void;

  // ─── Premium Text Logo: Gradient Fill ──────────────────────────────────────
  logoTextGradientEnabled: boolean;
  setLogoTextGradientEnabled: (enabled: boolean) => void;
  logoTextGradientType: TextGradientType;
  setLogoTextGradientType: (type: TextGradientType) => void;
  logoTextGradientStops: TextGradientStop[];
  setLogoTextGradientStops: (stops: TextGradientStop[]) => void;
  logoTextGradientAngle: number;
  setLogoTextGradientAngle: (angle: number) => void;

  // ─── Premium Text Logo: Outline ────────────────────────────────────────────
  logoTextOutlineEnabled: boolean;
  setLogoTextOutlineEnabled: (enabled: boolean) => void;
  logoTextOutlineColor: string;
  setLogoTextOutlineColor: (color: string) => void;
  logoTextOutlineWidth: number;
  setLogoTextOutlineWidth: (width: number) => void;

  // ─── Premium Text Logo: Shadow ─────────────────────────────────────────────
  logoTextShadowEnabled: boolean;
  setLogoTextShadowEnabled: (enabled: boolean) => void;
  logoTextShadowColor: string;
  setLogoTextShadowColor: (color: string) => void;
  logoTextShadowBlur: number;
  setLogoTextShadowBlur: (blur: number) => void;
  logoTextShadowOffsetX: number;
  setLogoTextShadowOffsetX: (offset: number) => void;
  logoTextShadowOffsetY: number;
  setLogoTextShadowOffsetY: (offset: number) => void;

  // ─── Premium Text Logo: Glow (outer halo) ──────────────────────────────────
  logoTextGlowEnabled: boolean;
  setLogoTextGlowEnabled: (enabled: boolean) => void;
  logoTextGlowColor: string;
  setLogoTextGlowColor: (color: string) => void;
  logoTextGlowSize: number;
  setLogoTextGlowSize: (size: number) => void;

  // ─── Premium Text Logo: Letter Spacing ─────────────────────────────────────
  logoTextLetterSpacing: number;
  setLogoTextLetterSpacing: (spacing: number) => void;

  // Frame/Border (40 styles)
  frameEnabled: boolean;
  setFrameEnabled: (enabled: boolean) => void;
  frameStyle: FrameStyle;
  setFrameStyle: (style: FrameStyle) => void;
  frameColor: string;
  setFrameColor: (color: string) => void;
  frameTextColor: string;
  setFrameTextColor: (color: string) => void;
  frameText: string;
  setFrameText: (text: string) => void;
  framePadding: number;
  setFramePadding: (padding: number) => void;
  frameBorderWidth: number;
  setFrameBorderWidth: (width: number) => void;
  frameCornerRadius: number;
  setFrameCornerRadius: (radius: number) => void;

  // ── Frame Text Advanced Styling (fully editable) ──
  frameTextFont: string;           // font family key (from FRAME_FONTS list)
  setFrameTextFont: (font: string) => void;
  frameTextSize: number;           // 0.3 - 1.5 multiplier of base font size
  setFrameTextSize: (size: number) => void;
  frameTextBold: boolean;          // bold weight toggle
  setFrameTextBold: (bold: boolean) => void;
  frameTextItalic: boolean;        // italic style toggle
  setFrameTextItalic: (italic: boolean) => void;
  frameTextUppercase: boolean;     // transform to UPPERCASE
  setFrameTextUppercase: (upper: boolean) => void;
  frameTextCurve: boolean;         // curve text along an arc path
  setFrameTextCurve: (curve: boolean) => void;
  frameTextArc: number;            // 80 - 360 degrees of arc curvature
  setFrameTextArc: (arc: number) => void;
  frameTextPosition: FrameTextPosition;  // bottom/top/left/right/center
  setFrameTextPosition: (pos: FrameTextPosition) => void;
  frameTextLetterSpacing: number;  // -2 to 10 px
  setFrameTextLetterSpacing: (spacing: number) => void;

  // Effects
  shadowEnabled: boolean;
  setShadowEnabled: (enabled: boolean) => void;
  shadowColor: string;
  setShadowColor: (color: string) => void;
  shadowBlur: number;
  setShadowBlur: (blur: number) => void;
  shadowOffsetX: number;
  setShadowOffsetX: (offset: number) => void;
  shadowOffsetY: number;
  setShadowOffsetY: (offset: number) => void;

  // Glow Effect
  glowEnabled: boolean;
  setGlowEnabled: (enabled: boolean) => void;
  glowColor: string;
  setGlowColor: (color: string) => void;
  glowIntensity: number;
  setGlowIntensity: (intensity: number) => void;
  glowSpread: number;
  setGlowSpread: (spread: number) => void;

  // Emboss Effect
  embossEnabled: boolean;
  setEmbossEnabled: (enabled: boolean) => void;
  embossDepth: number;
  setEmbossDepth: (depth: number) => void;

  // Noise Effect
  noiseEnabled: boolean;
  setNoiseEnabled: (enabled: boolean) => void;
  noiseIntensity: number;
  setNoiseIntensity: (intensity: number) => void;

  // Style Template
  activeTemplate: StyleTemplate | null;
  setActiveTemplate: (template: StyleTemplate | null) => void;

  // Size editor mode
  showSizeEditor: boolean;
  setShowSizeEditor: (show: boolean) => void;

  // Active customization tab
  customizeTab: CustomizeTab;
  setCustomizeTab: (tab: CustomizeTab) => void;

  // Download step view toggle: 'customize' (15-tab panel) | 'download' (bulk-style page)
  downloadView: DownloadView;
  setDownloadView: (view: DownloadView) => void;

  // ─── WORLD CLASS FEATURES ───

  // Real-time Scannability
  scannabilityScore: number;
  setScannabilityScore: (score: number) => void;
  scannabilityResult: ScannabilityResult | null;
  setScannabilityResult: (result: ScannabilityResult | null) => void;

  // Environment Simulator
  environmentMode: EnvironmentMode;
  setEnvironmentMode: (mode: EnvironmentMode) => void;

  // Advanced Export Settings
  exportScale: number;  // 1x-10x
  setExportScale: (scale: number) => void;
  exportDPI: number;    // 72, 150, 300, 600
  setExportDPI: (dpi: number) => void;
  exportTransparentBg: boolean;
  setExportTransparentBg: (transparent: boolean) => void;
  exportAntiAlias: boolean;
  setExportAntiAlias: (antiAlias: boolean) => void;

  // Print Specifications
  printBleedEnabled: boolean;
  setPrintBleedEnabled: (enabled: boolean) => void;
  printBleedSize: number;  // mm, typically 3mm
  setPrintBleedSize: (size: number) => void;
  printCropMarks: boolean;
  setPrintCropMarks: (marks: boolean) => void;
  printSafeZone: boolean;
  setPrintSafeZone: (zone: boolean) => void;
  printColorProfile: ColorProfile;
  setPrintColorProfile: (profile: ColorProfile) => void;
  printCmykWarning: boolean;  // computed/displayed when neon colors selected
  setPrintCmykWarning: (warning: boolean) => void;
  printWhiteInkOpacity: number;  // 0-1, for transparent stickers
  setPrintWhiteInkOpacity: (opacity: number) => void;
  printEmbossPreview: boolean;
  setPrintEmbossPreview: (preview: boolean) => void;

  // Animated GIF Export
  animateEnabled: boolean;
  setAnimateEnabled: (enabled: boolean) => void;
  animateGradientRotation: boolean;
  setAnimateGradientRotation: (enabled: boolean) => void;
  animateGlowPulse: boolean;
  setAnimateGlowPulse: (enabled: boolean) => void;
  animateLogoBounce: boolean;
  setAnimateLogoBounce: (enabled: boolean) => void;
  animateSpeed: number;  // 1-5 (slow to fast)
  setAnimateSpeed: (speed: number) => void;
  animateFrames: number;  // 10-60
  setAnimateFrames: (frames: number) => void;
  animateGenerating: boolean;
  setAnimateGenerating: (generating: boolean) => void;

  // Undo/Redo System
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  pushUndo: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Smart Palette from Logo
  extractedColors: string[];
  setExtractedColors: (colors: string[]) => void;
  applySmartPalette: (colors: string[]) => void;

  // Copy/Paste Style
  copiedStyle: Record<string, unknown> | null;
  copyStyle: () => void;
  pasteStyle: () => void;

  // Keyboard shortcuts enabled
  shortcutsEnabled: boolean;
  setShortcutsEnabled: (enabled: boolean) => void;

  // Zoom level for preview
  previewZoom: number;
  setPreviewZoom: (zoom: number) => void;

  // ─── Preview Error State ────────────────────────────────────────────────────
  // When the live preview renderer fails (logo load error, canvas OOM, etc.),
  // we surface a user-visible error banner here. `null` = no error.
  // The preview hook sets this; CustomizeQRPreview displays it with a Retry
  // button. Prevents the "silent freeze" where the QR appears stuck on the
  // last successful render with no indication that something went wrong.
  previewError: string | null;
  setPreviewError: (err: string | null) => void;
  // Bumped each time the user clicks Retry — the preview hook subscribes to
  // this and re-runs regeneration when it changes.
  previewRetryNonce: number;
  retryPreview: () => void;

  // Reset
  resetAll: () => void;
  goBack: () => void;
}

// ─── Fields to track for undo/redo (visual customization only) ────────────────
// Excludes navigation, I/O, and heavy binary strings (logoDataUrl, qrDataUrl,
// qrSvgString) to prevent RAM bloat — 30 snapshots × 5MB base64 logo = 150MB.
const UNDO_TRACKED_KEYS = [
  'dotStyle', 'dotSizeRatio', 'dotGapSize', 'dotCornerRadius',
  'dotColorEnabled', 'dotColor',
  'finderStyle', 'finderInnerStyle', 'finderScale',
  'finderColorEnabled', 'finderColor',
  'innerEyeColorEnabled', 'innerEyeColor',
  'finderGradientEnabled', 'finderGradientType', 'finderGradientStartColor', 'finderGradientEndColor',
  'finderGradientAngle', 'finderGradientMidColor',
  'foregroundColor', 'backgroundColor',
  'fgGradientEnabled', 'fgGradientType', 'fgGradientStartColor', 'fgGradientEndColor',
  'fgGradientAngle', 'fgGradientMidColor',
  'bgGradientEnabled', 'bgGradientType', 'bgGradientStartColor', 'bgGradientEndColor',
  'bgPattern', 'bgPatternColor', 'bgPatternOpacity', 'bgPatternScale',
  'logoEnabled', 'logoSize', 'logoPadding', 'logoBgColor', 'logoRounded',
  'logoBgShape', 'logoBorderEnabled', 'logoBorderColor', 'logoBorderWidth',
  'logoOpacity', 'logoShadowEnabled',
  'logoMode', 'logoText', 'logoTextFont', 'logoTextColor',
  'logoTextBold', 'logoTextItalic', 'logoTextSize',
  'logoCustomFontFamily', 'logoCustomFontSrc', 'logoCustomFontLabel',
  'logoTextGradientEnabled', 'logoTextGradientType', 'logoTextGradientStops',
  'logoTextGradientAngle',
  'logoTextOutlineEnabled', 'logoTextOutlineColor', 'logoTextOutlineWidth',
  'logoTextShadowEnabled', 'logoTextShadowColor', 'logoTextShadowBlur',
  'logoTextShadowOffsetX', 'logoTextShadowOffsetY',
  'logoTextGlowEnabled', 'logoTextGlowColor', 'logoTextGlowSize',
  'logoTextLetterSpacing',
  'frameEnabled', 'frameStyle', 'frameColor', 'frameTextColor', 'frameText',
  'framePadding', 'frameBorderWidth', 'frameCornerRadius',
  'frameTextFont', 'frameTextSize', 'frameTextBold', 'frameTextItalic',
  'frameTextUppercase', 'frameTextCurve', 'frameTextArc',
  'frameTextPosition', 'frameTextLetterSpacing',
  'shadowEnabled', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY',
  'glowEnabled', 'glowColor', 'glowIntensity', 'glowSpread',
  'embossEnabled', 'embossDepth', 'noiseEnabled', 'noiseIntensity',
  'qrMargin',
] as const;

/**
 * Binary/large string fields that must NEVER be copied into undo snapshots.
 * Defense-in-depth: even if a future dev accidentally adds one of these to
 * UNDO_TRACKED_KEYS, the snapshot loop will still skip it.
 */
const BINARY_EXCLUSIONS = new Set<string>([
  'logoDataUrl',  // base64 image, up to ~5MB
  'qrDataUrl',    // base64 PNG, up to ~2MB
  'qrSvgString',  // SVG markup, up to ~1MB
  'copiedStyle',  // may transitively contain a snapshot including the above
]);

const MAX_UNDO_HISTORY = 30;

const initialCustomizeState = {
  step: 'choose-type' as AppStep,
  selectedCategoryId: null as number | null,
  selectedTypeId: null as number | null,
  formData: {} as Record<string, string>,
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  qrGenerated: false,
  qrGenerating: false,
  qrGenerationTime: null as number | null,
  qrVersion: null as number | null,
  qrModuleCount: null as number | null,
  qrDataLength: null as number | null,
  downloadFormat: 'png' as const,
  downloadSize: 1536, // Default XL (1536px) — same as QR Generator for better clarity
  errorCorrectionLevel: 'H' as const,
  filename: 'qrendlesspro-custom-qr',
  includeDate: false,
  qrMargin: 4, // Standard QR quiet zone (4 modules = spec-compliant)
  searchQuery: '',
  encodedContent: '',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',

  // Premium defaults
  dotStyle: 'square' as DotStyle,
  dotSizeRatio: 1.0,
  dotGapSize: 0.08,
  // Default 0 keeps the "square" dot style sharp by default. The "rounded"
  // style has its own baseline rounding (see drawModule/svgDot) so it stays
  // rounded even when this slider is 0. Moving the slider up rounds BOTH.
  dotCornerRadius: 0,

  finderStyle: 'square' as FinderStyle,
  finderInnerStyle: 'square' as FinderInnerStyle,
  finderScale: 1.0,

  // Inner Eye separate color — disabled by default (uses finder/foreground color)
  innerEyeColorEnabled: false,
  innerEyeColor: '#4f46e5',
  // Dot separate color — disabled by default (uses foreground color)
  dotColorEnabled: false,
  dotColor: '#1f2937',
  // Dot pattern arrangement — disabled by default (uses the single selected dot style)
  dotArrangementEnabled: false,
  dotArrangement: 'horizontal' as DotArrangement,
  dotArrangementStyle1: 'rounded' as DotStyle,
  dotArrangementStyle2: 'circle' as DotStyle,
  // Single dot pattern — SEPARATE feature, disabled by default. Modulates the
  // main dotStyle size per position using the 7 patterns.
  singleDotPatternEnabled: false,
  singleDotPattern: 'horizontal' as DotArrangement,
  singleDotPatternRatio: 0.55,
  // Finder (Eye) separate color — disabled by default (uses foreground color)
  finderColorEnabled: false,
  finderColor: '#1e293b',
  finderInnerColor: '#4f46e5',
  finderCornerRadius: 0,
  finderOffset: 0,

  // Finder (Eye) separate gradient — disabled by default
  finderGradientEnabled: false,
  finderGradientType: 'linear' as GradientType,
  finderGradientStartColor: '#4f46e5',
  finderGradientEndColor: '#7c3aed',
  finderGradientAngle: 135,
  finderGradientMidColor: null as string | null,

  fgGradientEnabled: false,
  fgGradientType: 'linear' as GradientType,
  fgGradientStartColor: '#4f46e5',
  fgGradientEndColor: '#7c3aed',
  fgGradientAngle: 135,
  fgGradientMidColor: null as string | null,

  bgGradientEnabled: false,
  bgGradientType: 'linear' as GradientType,
  bgGradientStartColor: '#fef3c7',
  bgGradientEndColor: '#ffffff',

  bgPattern: 'none' as BackgroundPattern,
  bgPatternColor: '#e5e7eb',
  bgPatternOpacity: 0.15,
  bgPatternScale: 1.0,

  logoEnabled: false,
  logoDataUrl: null as string | null,
  logoSize: 20,
  logoPadding: 6,
  logoBgColor: '#ffffff',
  logoRounded: true,
  logoBgShape: 'rounded' as LogoBgShape,
  logoBorderEnabled: false,
  logoBorderColor: '#e5e7eb',
  logoBorderWidth: 2,
  logoOpacity: 1.0,
  logoShadowEnabled: false,
  logoShadowColor: 'rgba(0,0,0,0.25)',
  logoShadowBlur: 10,
  logoShadowOffsetX: 4,
  logoShadowOffsetY: 4,
  logoMode: 'image' as 'image' | 'text',
  logoText: '',
  // Default to 'poppins' (first font in LOGO_TEXT_FONTS). Old sessions that
  // stored 'sans'/'serif'/'mono'/'rounded'/'condensed' from the legacy 5-font
  // catalog will fall back to Poppins via getLogoTextFont() — safe.
  logoTextFont: 'poppins' as LogoTextFont,
  logoTextColor: '#111827',
  logoTextBold: true,
  logoTextItalic: false,
  logoTextSize: 1.0,

  // Premium Text Logo: Custom Font (null = use built-in catalog font)
  logoCustomFontFamily: null,
  logoCustomFontSrc: null,
  logoCustomFontLabel: null,

  // Premium Text Logo: Gradient (disabled by default; solid color is the default)
  logoTextGradientEnabled: false,
  logoTextGradientType: 'linear' as TextGradientType,
  logoTextGradientStops: [
    { color: '#8E2DE2', offset: 0 },
    { color: '#4A00E0', offset: 1 },
  ] as TextGradientStop[],
  logoTextGradientAngle: 135,

  // Premium Text Logo: Outline
  logoTextOutlineEnabled: false,
  logoTextOutlineColor: '#ffffff',
  logoTextOutlineWidth: 2,

  // Premium Text Logo: Shadow
  logoTextShadowEnabled: false,
  logoTextShadowColor: '#000000',
  logoTextShadowBlur: 6,
  logoTextShadowOffsetX: 2,
  logoTextShadowOffsetY: 2,

  // Premium Text Logo: Glow
  logoTextGlowEnabled: false,
  logoTextGlowColor: '#a855f7',
  logoTextGlowSize: 12,

  // Premium Text Logo: Letter Spacing (0 = normal)
  logoTextLetterSpacing: 0,

  frameEnabled: false,
  // Default to a Premium Script frame (the only category exposed in the UI now).
  frameStyle: 'calligraphy-frame' as FrameStyle,
  frameColor: '#1f2937',
  frameTextColor: '#ffffff',
  frameText: '',
  framePadding: 16,
  frameBorderWidth: 3,
  frameCornerRadius: 12,
  // Frame text advanced styling defaults
  frameTextFont: 'Inter',
  frameTextSize: 1.0,
  frameTextBold: true,
  frameTextItalic: false,
  frameTextUppercase: false,
  frameTextCurve: false,
  frameTextArc: 180,
  frameTextPosition: 'bottom' as FrameTextPosition,
  frameTextLetterSpacing: 0.5,

  shadowEnabled: false,
  shadowColor: 'rgba(0,0,0,0.25)',
  shadowBlur: 10,
  shadowOffsetX: 4,
  shadowOffsetY: 4,

  glowEnabled: false,
  glowColor: '#10b981',
  glowIntensity: 15,
  glowSpread: 4,

  embossEnabled: false,
  embossDepth: 2,

  noiseEnabled: false,
  noiseIntensity: 0.05,

  activeTemplate: null as StyleTemplate | null,
  showSizeEditor: false,
  customizeTab: 'dots' as CustomizeTab,
  downloadView: 'customize' as DownloadView,

  // World Class defaults
  scannabilityScore: 100,
  scannabilityResult: null as ScannabilityResult | null,
  environmentMode: 'normal' as EnvironmentMode,

  exportScale: 4,
  exportDPI: 300,
  exportTransparentBg: false,
  exportAntiAlias: true,

  printBleedEnabled: false,
  printBleedSize: 3,
  printCropMarks: false,
  printSafeZone: false,
  printColorProfile: 'rgb' as ColorProfile,
  printCmykWarning: false,
  printWhiteInkOpacity: 0,
  printEmbossPreview: false,

  animateEnabled: false,
  animateGradientRotation: false,
  animateGlowPulse: false,
  animateLogoBounce: false,
  animateSpeed: 3,
  animateFrames: 30,
  animateGenerating: false,

  undoStack: [] as HistoryEntry[],
  redoStack: [] as HistoryEntry[],

  extractedColors: [] as string[],
  copiedStyle: null as Record<string, unknown> | null,
  shortcutsEnabled: true,
  previewZoom: 1.0,
  previewError: null as string | null,
  previewRetryNonce: 0,
};

export const useCustomizeStore = create<CustomizeState>((set, get) => ({
  ...initialCustomizeState,

  setStep: (step) => set({ step }),

  setSelectedCategory: (id) => set({
    selectedCategoryId: id,
    selectedTypeId: null,
  }),

  setSelectedType: (id) => {
    const state = get();
    const typeData = id ? getTypeById(id) : null;

    // ── Per-typeId formData persistence (audit edge case 9) ──────────────────
    // Before switching away from the current type, snapshot its formData to
    // sessionStorage so the user can switch back without losing their typed
    // input. Then load any previously-saved formData for the NEW type.
    const prevTypeId = state.selectedTypeId;
    if (prevTypeId !== null && prevTypeId !== id) {
      const prevFormData = state.formData;
      if (prevFormData && Object.keys(prevFormData).length > 0) {
        try {
          sessionStorage.setItem(
            `qrendless-customize-formdata-${prevTypeId}`,
            JSON.stringify(prevFormData)
          );
        } catch (err) {
          // sessionStorage may be full (large base64 logo, private mode, etc.)
          // — fail silently. The form just won't be restored.
          logger.warn('customize-store', 'Failed to save formData to sessionStorage', err);
        }
      }
    }

    let restoredFormData: Record<string, string> = {};
    if (id !== null) {
      try {
        const saved = sessionStorage.getItem(`qrendless-customize-formdata-${id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            restoredFormData = parsed as Record<string, string>;
          }
        }
      } catch (err) {
        // Corrupted JSON — purge and start fresh.
        logger.warn('customize-store', 'Corrupted formData in sessionStorage, purging', err);
        try { sessionStorage.removeItem(`qrendless-customize-formdata-${id}`); } catch (err) { logger.warn('customize', 'Failed to remove formdata from session storage', err); }
      }
    }

    set({
      selectedTypeId: id,
      selectedCategoryId: typeData ? typeData.categoryId : null,
      formData: restoredFormData,
      qrGenerated: false,
      qrDataUrl: null,
      qrSvgString: null,
      encodedContent: '',
    });
  },

  setFormData: (data) => set((state) => ({ formData: { ...state.formData, ...data } })),
  resetFormData: () => set({ formData: {} }),
  updateFormField: (name, value) => set((state) => ({
    formData: { ...state.formData, [name]: value },
  })),

  setQRGenerating: (generating) => set({ qrGenerating: generating }),

  setQRResult: (result) => set({
    qrDataUrl: result.dataUrl,
    qrSvgString: result.svgString,
    qrGenerated: result.generated,
    qrGenerating: false,
    qrGenerationTime: result.generationTime,
    qrVersion: result.version,
    qrModuleCount: result.moduleCount,
    qrDataLength: result.dataLength,
  }),

  clearQRResult: () => set({
    qrDataUrl: null,
    qrSvgString: null,
    qrGenerated: false,
    qrGenerating: false,
    qrGenerationTime: null,
    qrVersion: null,
    qrModuleCount: null,
    qrDataLength: null,
    encodedContent: '',
  }),

  setDownloadView: (view) => set({ downloadView: view }),

  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setDownloadSize: (size) => set({ downloadSize: Math.max(0, size) }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),
  setIncludeDate: (include) => set({ includeDate: include }),
  setQrMargin: (margin) => set({ qrMargin: clamp(margin, 0, 5) }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setEncodedContent: (content) => set({ encodedContent: content }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),

  // Premium setters
  setDotStyle: (dotStyle) => set({ dotStyle }),
  setDotSizeRatio: (dotSizeRatio) => set({ dotSizeRatio: clamp(dotSizeRatio, 0.3, 1.0) }),
  setDotGapSize: (dotGapSize) => set({ dotGapSize: clamp(dotGapSize, 0, 0.3) }),
  setDotCornerRadius: (dotCornerRadius) => set({ dotCornerRadius: clamp(dotCornerRadius, 0, 0.5) }),

  setFinderStyle: (finderStyle) => set({ finderStyle }),
  setFinderInnerStyle: (finderInnerStyle) => set({ finderInnerStyle }),
  setFinderScale: (finderScale) => set({ finderScale: clamp(finderScale, 0.8, 1.3) }),

  setFinderColorEnabled: (finderColorEnabled) => set({ finderColorEnabled }),
  setFinderColor: (finderColor) => set({ finderColor }),
  setFinderInnerColor: (finderInnerColor) => set({ finderInnerColor }),
  setFinderCornerRadius: (finderCornerRadius) => set({ finderCornerRadius: clamp(finderCornerRadius, 0, 1) }),
  setFinderOffset: (finderOffset) => set({ finderOffset: clamp(finderOffset, -2, 2) }),
  setInnerEyeColorEnabled: (innerEyeColorEnabled) => set({ innerEyeColorEnabled }),
  setInnerEyeColor: (innerEyeColor) => set({ innerEyeColor }),
  setDotColorEnabled: (dotColorEnabled) => set({ dotColorEnabled }),
  setDotColor: (dotColor) => set({ dotColor }),
  setDotArrangementEnabled: (dotArrangementEnabled) => set({ dotArrangementEnabled }),
  setDotArrangement: (dotArrangement) => set({ dotArrangement }),
  setDotArrangementStyle1: (dotArrangementStyle1) => set({ dotArrangementStyle1 }),
  setDotArrangementStyle2: (dotArrangementStyle2) => set({ dotArrangementStyle2 }),
  setSingleDotPatternEnabled: (singleDotPatternEnabled) => set({ singleDotPatternEnabled }),
  setSingleDotPattern: (singleDotPattern) => set({ singleDotPattern }),
  setSingleDotPatternRatio: (singleDotPatternRatio) => set({ singleDotPatternRatio: clamp(singleDotPatternRatio, 0, 1) }),
  setFinderGradientEnabled: (finderGradientEnabled) => set({ finderGradientEnabled }),
  setFinderGradientType: (finderGradientType) => set({ finderGradientType }),
  setFinderGradientStartColor: (finderGradientStartColor) => set({ finderGradientStartColor }),
  setFinderGradientEndColor: (finderGradientEndColor) => set({ finderGradientEndColor }),
  setFinderGradientAngle: (finderGradientAngle) => set({ finderGradientAngle: clamp(finderGradientAngle, 0, 360) }),
  setFinderGradientMidColor: (finderGradientMidColor) => set({ finderGradientMidColor }),

  setFgGradientEnabled: (fgGradientEnabled) => set({ fgGradientEnabled }),
  setFgGradientType: (fgGradientType) => set({ fgGradientType }),
  setFgGradientStartColor: (fgGradientStartColor) => set({ fgGradientStartColor }),
  setFgGradientEndColor: (fgGradientEndColor) => set({ fgGradientEndColor }),
  setFgGradientAngle: (fgGradientAngle) => set({ fgGradientAngle: clamp(fgGradientAngle, 0, 360) }),
  setFgGradientMidColor: (fgGradientMidColor) => set({ fgGradientMidColor }),

  setBgGradientEnabled: (bgGradientEnabled) => set({ bgGradientEnabled }),
  setBgGradientType: (bgGradientType) => set({ bgGradientType }),
  setBgGradientStartColor: (bgGradientStartColor) => set({ bgGradientStartColor }),
  setBgGradientEndColor: (bgGradientEndColor) => set({ bgGradientEndColor }),

  setBgPattern: (bgPattern) => set({ bgPattern }),
  setBgPatternColor: (bgPatternColor) => set({ bgPatternColor }),
  setBgPatternOpacity: (bgPatternOpacity) => set({ bgPatternOpacity: clamp(bgPatternOpacity, 0, 1) }),
  setBgPatternScale: (bgPatternScale) => set({ bgPatternScale: clamp(bgPatternScale, 0.1, 10) }),

  setLogoEnabled: (logoEnabled) => set({ logoEnabled }),
  setLogoDataUrl: (logoDataUrl) => set({ logoDataUrl }),
  setLogoSize: (logoSize) => set({ logoSize: clamp(logoSize, 5, 50) }),
  setLogoPadding: (logoPadding) => set({ logoPadding: clamp(logoPadding, 0, 50) }),
  setLogoBgColor: (logoBgColor) => set({ logoBgColor }),
  setLogoRounded: (logoRounded) => set({ logoRounded }),
  setLogoBgShape: (logoBgShape) => set({ logoBgShape }),
  setLogoBorderEnabled: (logoBorderEnabled) => set({ logoBorderEnabled }),
  setLogoBorderColor: (logoBorderColor) => set({ logoBorderColor }),
  setLogoBorderWidth: (logoBorderWidth) => set({ logoBorderWidth: clamp(logoBorderWidth, 0, 20) }),
  setLogoOpacity: (logoOpacity) => set({ logoOpacity: clamp(logoOpacity, 0, 1) }),
  setLogoShadowEnabled: (logoShadowEnabled) => set({ logoShadowEnabled }),
  setLogoShadowColor: (logoShadowColor) => set({ logoShadowColor }),
  setLogoShadowBlur: (logoShadowBlur) => set({ logoShadowBlur: clamp(logoShadowBlur, 0, 50) }),
  setLogoShadowOffsetX: (logoShadowOffsetX) => set({ logoShadowOffsetX: clamp(logoShadowOffsetX, -50, 50) }),
  setLogoShadowOffsetY: (logoShadowOffsetY) => set({ logoShadowOffsetY: clamp(logoShadowOffsetY, -50, 50) }),
  setLogoMode: (logoMode) => set({ logoMode }),
  setLogoText: (logoText) => set({ logoText }),
  setLogoTextFont: (logoTextFont) => set({ logoTextFont }),
  setLogoTextColor: (logoTextColor) => set({ logoTextColor }),
  setLogoTextBold: (logoTextBold) => set({ logoTextBold }),
  setLogoTextItalic: (logoTextItalic) => set({ logoTextItalic }),
  setLogoTextSize: (logoTextSize) => set({ logoTextSize: clamp(logoTextSize, 0.5, 1.5) }),

  // ─── Premium Text Logo setters ─────────────────────────────────────────────
  setLogoCustomFontFamily: (logoCustomFontFamily) => set({ logoCustomFontFamily }),
  setLogoCustomFontSrc: (logoCustomFontSrc) => set({ logoCustomFontSrc }),
  setLogoCustomFontLabel: (logoCustomFontLabel) => set({ logoCustomFontLabel }),

  setLogoTextGradientEnabled: (logoTextGradientEnabled) => set({ logoTextGradientEnabled }),
  setLogoTextGradientType: (logoTextGradientType) => set({ logoTextGradientType }),
  setLogoTextGradientStops: (logoTextGradientStops) => set({ logoTextGradientStops }),
  setLogoTextGradientAngle: (logoTextGradientAngle) => set({ logoTextGradientAngle: clamp(logoTextGradientAngle, 0, 360) }),

  setLogoTextOutlineEnabled: (logoTextOutlineEnabled) => set({ logoTextOutlineEnabled }),
  setLogoTextOutlineColor: (logoTextOutlineColor) => set({ logoTextOutlineColor }),
  setLogoTextOutlineWidth: (logoTextOutlineWidth) => set({ logoTextOutlineWidth: clamp(logoTextOutlineWidth, 0, 8) }),

  setLogoTextShadowEnabled: (logoTextShadowEnabled) => set({ logoTextShadowEnabled }),
  setLogoTextShadowColor: (logoTextShadowColor) => set({ logoTextShadowColor }),
  setLogoTextShadowBlur: (logoTextShadowBlur) => set({ logoTextShadowBlur: clamp(logoTextShadowBlur, 0, 20) }),
  setLogoTextShadowOffsetX: (logoTextShadowOffsetX) => set({ logoTextShadowOffsetX: clamp(logoTextShadowOffsetX, -10, 10) }),
  setLogoTextShadowOffsetY: (logoTextShadowOffsetY) => set({ logoTextShadowOffsetY: clamp(logoTextShadowOffsetY, -10, 10) }),

  setLogoTextGlowEnabled: (logoTextGlowEnabled) => set({ logoTextGlowEnabled }),
  setLogoTextGlowColor: (logoTextGlowColor) => set({ logoTextGlowColor }),
  setLogoTextGlowSize: (logoTextGlowSize) => set({ logoTextGlowSize: clamp(logoTextGlowSize, 0, 30) }),

  setLogoTextLetterSpacing: (logoTextLetterSpacing) => set({ logoTextLetterSpacing: clamp(logoTextLetterSpacing, -3, 12) }),

  setFrameEnabled: (frameEnabled) => set({ frameEnabled }),
  setFrameStyle: (frameStyle) => set({ frameStyle }),
  setFrameColor: (frameColor) => set({ frameColor }),
  setFrameTextColor: (frameTextColor) => set({ frameTextColor }),
  setFrameText: (frameText) => set({ frameText }),
  setFramePadding: (framePadding) => set({ framePadding: clamp(framePadding, 0, 100) }),
  setFrameBorderWidth: (frameBorderWidth) => set({ frameBorderWidth: clamp(frameBorderWidth, 0, 20) }),
  setFrameCornerRadius: (frameCornerRadius) => set({ frameCornerRadius: clamp(frameCornerRadius, 0, 100) }),
  setFrameTextFont: (frameTextFont) => set({ frameTextFont }),
  setFrameTextSize: (frameTextSize) => set({ frameTextSize: clamp(frameTextSize, 0.3, 1.5) }),
  setFrameTextBold: (frameTextBold) => set({ frameTextBold }),
  setFrameTextItalic: (frameTextItalic) => set({ frameTextItalic }),
  setFrameTextUppercase: (frameTextUppercase) => set({ frameTextUppercase }),
  setFrameTextCurve: (frameTextCurve) => set({ frameTextCurve }),
  setFrameTextArc: (frameTextArc) => set({ frameTextArc: clamp(frameTextArc, 80, 360) }),
  setFrameTextPosition: (frameTextPosition) => set({ frameTextPosition }),
  setFrameTextLetterSpacing: (frameTextLetterSpacing) => set({ frameTextLetterSpacing: clamp(frameTextLetterSpacing, -2, 10) }),

  setShadowEnabled: (shadowEnabled) => set({ shadowEnabled }),
  setShadowColor: (shadowColor) => set({ shadowColor }),
  setShadowBlur: (shadowBlur) => set({ shadowBlur: clamp(shadowBlur, 0, 100) }),
  setShadowOffsetX: (shadowOffsetX) => set({ shadowOffsetX: clamp(shadowOffsetX, -50, 50) }),
  setShadowOffsetY: (shadowOffsetY) => set({ shadowOffsetY: clamp(shadowOffsetY, -50, 50) }),

  setGlowEnabled: (glowEnabled) => set({ glowEnabled }),
  setGlowColor: (glowColor) => set({ glowColor }),
  setGlowIntensity: (glowIntensity) => set({ glowIntensity: clamp(glowIntensity, 0, 100) }),
  setGlowSpread: (glowSpread) => set({ glowSpread: clamp(glowSpread, 0, 50) }),

  setEmbossEnabled: (embossEnabled) => set({ embossEnabled }),
  setEmbossDepth: (embossDepth) => set({ embossDepth: clamp(embossDepth, 0, 10) }),

  setNoiseEnabled: (noiseEnabled) => set({ noiseEnabled }),
  setNoiseIntensity: (noiseIntensity) => set({ noiseIntensity: clamp(noiseIntensity, 0, 0.5) }),

  setActiveTemplate: (activeTemplate) => set({ activeTemplate }),
  setShowSizeEditor: (showSizeEditor) => set({ showSizeEditor }),
  setCustomizeTab: (customizeTab) => set({ customizeTab }),

  // ─── World Class Setters ───

  setScannabilityScore: (scannabilityScore) => set({ scannabilityScore }),
  setScannabilityResult: (scannabilityResult) => set({ scannabilityResult }),
  setEnvironmentMode: (environmentMode) => set({ environmentMode }),

  setExportScale: (exportScale) => set({ exportScale: clamp(exportScale, 1, 10) }),
  setExportDPI: (exportDPI) => set({ exportDPI: [72, 150, 300, 600].includes(exportDPI) ? exportDPI : 300 }),
  setExportTransparentBg: (exportTransparentBg) => set({ exportTransparentBg }),
  setExportAntiAlias: (exportAntiAlias) => set({ exportAntiAlias }),

  setPrintBleedEnabled: (printBleedEnabled) => set({ printBleedEnabled }),
  setPrintBleedSize: (printBleedSize) => set({ printBleedSize: clamp(printBleedSize, 0, 10) }),
  setPrintCropMarks: (printCropMarks) => set({ printCropMarks }),
  setPrintSafeZone: (printSafeZone) => set({ printSafeZone }),
  setPrintColorProfile: (printColorProfile) => set({ printColorProfile }),
  setPrintCmykWarning: (printCmykWarning) => set({ printCmykWarning }),
  setPrintWhiteInkOpacity: (printWhiteInkOpacity) => set({ printWhiteInkOpacity: clamp(printWhiteInkOpacity, 0, 1) }),
  setPrintEmbossPreview: (printEmbossPreview) => set({ printEmbossPreview }),

  setAnimateEnabled: (animateEnabled) => set({ animateEnabled }),
  setAnimateGradientRotation: (animateGradientRotation) => set({ animateGradientRotation }),
  setAnimateGlowPulse: (animateGlowPulse) => set({ animateGlowPulse }),
  setAnimateLogoBounce: (animateLogoBounce) => set({ animateLogoBounce }),
  setAnimateSpeed: (animateSpeed) => set({ animateSpeed: clamp(animateSpeed, 1, 5) }),
  setAnimateFrames: (animateFrames) => set({ animateFrames: clamp(animateFrames, 10, 60) }),
  setAnimateGenerating: (animateGenerating) => set({ animateGenerating }),

  setExtractedColors: (extractedColors) => set({ extractedColors }),

  setShortcutsEnabled: (shortcutsEnabled) => set({ shortcutsEnabled }),
  setPreviewZoom: (previewZoom) => set({ previewZoom: clamp(previewZoom, 0.5, 3) }),
  setPreviewError: (previewError) => set({ previewError }),
  retryPreview: () => set((state) => ({ previewRetryNonce: state.previewRetryNonce + 1, previewError: null })),

  // ─── Undo/Redo System ───

  pushUndo: () => {
    const state = get();
    const snapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;  // never snapshot heavy blobs
      (snapshot as Record<string, unknown>)[key] = (state as unknown as Record<string, unknown>)[key];
    }
    const entry: HistoryEntry = { timestamp: Date.now(), snapshot };
    const undoStack = [...state.undoStack, entry];
    if (undoStack.length > MAX_UNDO_HISTORY) undoStack.shift();
    set({ undoStack, redoStack: [] });
  },

  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;

    // Save current state to redo stack
    const currentSnapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      (currentSnapshot as Record<string, unknown>)[key] = (state as unknown as Record<string, unknown>)[key];
    }
    const redoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    // Pop from undo stack and apply
    const undoStack = [...state.undoStack];
    const entry = undoStack.pop()!;
    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      if ((entry.snapshot as Record<string, unknown>)[key] !== undefined) {
        updates[key] = (entry.snapshot as Record<string, unknown>)[key];
      }
    }

    set({ ...updates, undoStack, redoStack: [...state.redoStack, redoEntry] });
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;

    // Save current state to undo stack
    const currentSnapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      (currentSnapshot as Record<string, unknown>)[key] = (state as unknown as Record<string, unknown>)[key];
    }
    const undoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    // Pop from redo stack and apply
    const redoStack = [...state.redoStack];
    const entry = redoStack.pop()!;
    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      if ((entry.snapshot as Record<string, unknown>)[key] !== undefined) {
        updates[key] = (entry.snapshot as Record<string, unknown>)[key];
      }
    }

    set({ ...updates, undoStack: [...state.undoStack, undoEntry], redoStack });
  },

  canUndo: () => get().undoStack.length > 0,
  canRedo: () => get().redoStack.length > 0,

  // ─── Smart Palette ───

  applySmartPalette: (colors: string[]) => {
    if (colors.length >= 2) {
      set({
        foregroundColor: colors[0],
        backgroundColor: colors[1],
        fgGradientStartColor: colors[0],
        fgGradientEndColor: colors[colors.length > 2 ? 2 : 0],
        fgGradientEnabled: true,
        extractedColors: colors,
      });
    } else if (colors.length === 1) {
      set({
        foregroundColor: colors[0],
        extractedColors: colors,
      });
    }
  },

  // ─── Copy/Paste Style ───

  copyStyle: () => {
    const state = get();
    const style: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      (style as Record<string, unknown>)[key] = (state as unknown as Record<string, unknown>)[key];
    }
    set({ copiedStyle: style });
  },

  pasteStyle: () => {
    const state = get();
    if (!state.copiedStyle) return;

    // Push current state to undo before pasting
    const currentSnapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      (currentSnapshot as Record<string, unknown>)[key] = (state as unknown as Record<string, unknown>)[key];
    }
    const undoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if (BINARY_EXCLUSIONS.has(key)) continue;
      if ((state.copiedStyle as Record<string, unknown>)[key] !== undefined) {
        updates[key] = (state.copiedStyle as Record<string, unknown>)[key];
      }
    }

    set({
      ...updates,
      undoStack: [...state.undoStack, undoEntry].slice(-MAX_UNDO_HISTORY),
      redoStack: [],
    });
  },

  resetAll: () => set(initialCustomizeState),

  goBack: () => {
    const state = get();
    const { step, selectedTypeId, selectedCategoryId, formData } = state;
    if (step === 'download') {
      set({ step: 'enter-data' });
    } else if (step === 'enter-data') {
      // Before clearing, snapshot this type's formData so the user can come
      // back to it (audit edge case 9 — partial form recovery).
      if (selectedTypeId !== null && formData && Object.keys(formData).length > 0) {
        try {
          sessionStorage.setItem(
            `qrendless-customize-formdata-${selectedTypeId}`,
            JSON.stringify(formData)
          );
        } catch (err) {
          // sessionStorage full / private mode — fail silently.
          logger.warn('customize-store', 'Failed to save formData to sessionStorage on step back', err);
        }
      }
      set({ step: 'choose-type', selectedTypeId: null, formData: {}, qrGenerated: false, qrDataUrl: null, qrSvgString: null, encodedContent: '', searchQuery: '' });
    } else if (step === 'choose-type' && selectedCategoryId) {
      set({ selectedCategoryId: null });
    }
  },
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in CustomizeQRApp via
// restoreAutoSave(). Coexists with the per-typeId sessionStorage formData
// cache above — this saves the full design state (colors, logo, frame, etc.).
createAutoSave(useCustomizeStore, 'qrendless-autosave-customize', {
  exclude: ['qrGenerating', 'animateGenerating'],
});
