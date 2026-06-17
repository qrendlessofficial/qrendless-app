/**
 * QRForge PRO - Customize QR Store
 * World-Class QR code customization state management
 * Separate from qr-store — fully independent Customize mode
 *
 * Features:
 * - 42 Dot Styles, 40 Finder Styles, 25 Premium SVG Frame Styles
 * - 30+ Style Templates, Advanced Logo, Effects, Patterns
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
import { getTypeById } from '@/lib/qr-types';

export type AppStep = 'choose-type' | 'enter-data' | 'download';

// ─── Download Step View Toggle ───────────────────────────────────────────────
// On the `download` step, the right panel can show either the full customization
// panel (15 tabs) or a dedicated, bulk-style Download page.
export type DownloadView = 'customize' | 'download';

// ─── Premium Dot Styles (42 options) ─────────────────────────────────────────
export type DotStyle =
  | 'square' | 'rounded' | 'circle' | 'diamond' | 'dot'
  | 'star' | 'cross' | 'heart' | 'hexagon' | 'triangle'
  | 'leaf' | 'arrow' | 'drop' | 'clover' | 'kite'
  | 'octagon' | 'pentagon' | 'flower' | 'gear' | 'crystal'
  | 'wave' | 'pixel'
  // New dot styles (20 more)
  | 'rounded-extra' | 'square-outline' | 'circle-outline' | 'diamond-outline'
  | 'star-outline' | 'heart-outline' | 'hexagon-outline' | 'star-4'
  | 'star-6' | 'star-8' | 'asterisk' | 'spiral'
  | 'pin' | 'crescent' | 'capsule' | 'squircle'
  | 'teardrop' | 'parallelogram' | 'zigzag' | 'dots-grid';

// ─── Premium Finder/Eye Styles (40 options) ─────────────────────────────────
export type FinderStyle =
  | 'square' | 'rounded' | 'circle' | 'leaf' | 'dot'
  | 'diamond' | 'star' | 'cross' | 'heart' | 'hexagon'
  | 'frame-only' | 'bullseye' | 'eye' | 'shield'
  | 'corner-cut' | 'inverted' | 'dots-ring' | 'square-ring'
  | 'octagon' | 'pentagon'
  // New finder styles (20 more)
  | 'square-circle' | 'circle-square' | 'rounded-circle' | 'rounded-square'
  | 'star-star' | 'dots-square' | 'line-frame' | 'bold-frame'
  | 'double-ring' | 'crosshair' | 'target' | 'petal'
  | 'blob' | 'pixel-frame' | 'neon-frame' | 'dashed-frame'
  | 'arrow-finder' | 'minimal-dots' | 'diamond-ring' | 'hexagon-ring';

// ─── Finder Inner Eye Styles (20 options) ────────────────────────────────────
export type FinderInnerStyle =
  | 'square' | 'circle' | 'diamond' | 'rounded' | 'dot'
  | 'cross' | 'star' | 'heart' | 'hexagon' | 'triangle'
  | 'leaf'
  // New inner eye styles (9 more)
  | 'star-4' | 'star-6' | 'squircle' | 'capsule'
  | 'arrow' | 'shield' | 'octagon' | 'pentagon' | 'crescent';

// ─── Gradient Types (5 options) ───────────────────────────────────────────────
export type GradientType = 'linear' | 'radial' | 'conic' | 'diamond' | 'spiral';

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
  | 'wave-ocean-frame' | 'chevron-frame' | 'brutalist-frame';

// ─── Style Template Presets (30 options) ──────────────────────────────────────
export type StyleTemplate =
  | 'classic' | 'modern' | 'elegant' | 'playful' | 'corporate'
  | 'neon' | 'retro' | 'minimal' | 'luxury-gold' | 'dark-mode'
  | 'pastel-dream' | 'sunset' | 'ocean-deep' | 'forest' | 'candy'
  | 'cyberpunk' | 'art-deco' | 'vintage' | 'tech-blue' | 'rose-gold'
  | 'matte' | 'glassmorphism' | 'gradient-pop' | 'monochrome' | 'earth-tone'
  | 'rainbow' | 'galaxy' | 'marble' | 'wood' | 'watercolor';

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
export type EnvironmentMode = 'normal' | 'sunlight' | 'dark-room';

// ─── Color Profile Modes ──────────────────────────────────────────────────────
export type ColorProfile = 'rgb' | 'cmyk';

// ─── Customization Tabs (expanded to 15 tabs) ────────────────────────────────
export type CustomizeTab =
  | 'dots' | 'finder' | 'colors' | 'gradient'
  | 'logo' | 'frame' | 'shadow-fx' | 'glow-fx' | 'templates'
  | 'scan-assure' | 'animate' | 'print-pro' | 'export-pro' | 'shortcuts';

// ─── Color Palette Presets ────────────────────────────────────────────────────
export interface ColorPalette {
  id: string;
  name: string;
  fg: string;
  bg: string;
  accent: string;
}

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

  // Reset
  resetAll: () => void;
  goBack: () => void;
}

// ─── Fields to track for undo/redo (visual customization only) ────────────────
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
  downloadSize: 512,
  errorCorrectionLevel: 'H' as const,
  filename: 'qrforge-custom-qr',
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
  dotCornerRadius: 0.3,

  finderStyle: 'square' as FinderStyle,
  finderInnerStyle: 'square' as FinderInnerStyle,
  finderScale: 1.0,

  // Inner Eye separate color — disabled by default (uses finder/foreground color)
  innerEyeColorEnabled: false,
  innerEyeColor: '#4f46e5',
  // Dot separate color — disabled by default (uses foreground color)
  dotColorEnabled: false,
  dotColor: '#1f2937',
  // Finder (Eye) separate color — disabled by default (uses foreground color)
  finderColorEnabled: false,
  finderColor: '#1e293b',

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

  frameEnabled: false,
  frameStyle: 'rounded-pill-frame' as FrameStyle,
  frameColor: '#1f2937',
  frameTextColor: '#ffffff',
  frameText: 'SCAN ME',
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
};

export const useCustomizeStore = create<CustomizeState>((set, get) => ({
  ...initialCustomizeState,

  setStep: (step) => set({ step }),

  setSelectedCategory: (id) => set({
    selectedCategoryId: id,
    selectedTypeId: null,
  }),

  setSelectedType: (id) => {
    const typeData = id ? getTypeById(id) : null;
    set({
      selectedTypeId: id,
      selectedCategoryId: typeData ? typeData.categoryId : null,
      formData: {},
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
  setDownloadSize: (size) => set({ downloadSize: size }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),
  setIncludeDate: (include) => set({ includeDate: include }),
  setQrMargin: (margin) => set({ qrMargin: Math.max(0, Math.min(5, margin)) }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setEncodedContent: (content) => set({ encodedContent: content }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),

  // Premium setters
  setDotStyle: (dotStyle) => set({ dotStyle }),
  setDotSizeRatio: (dotSizeRatio) => set({ dotSizeRatio }),
  setDotGapSize: (dotGapSize) => set({ dotGapSize }),
  setDotCornerRadius: (dotCornerRadius) => set({ dotCornerRadius }),

  setFinderStyle: (finderStyle) => set({ finderStyle }),
  setFinderInnerStyle: (finderInnerStyle) => set({ finderInnerStyle }),
  setFinderScale: (finderScale) => set({ finderScale }),

  setFinderColorEnabled: (finderColorEnabled) => set({ finderColorEnabled }),
  setFinderColor: (finderColor) => set({ finderColor }),
  setInnerEyeColorEnabled: (innerEyeColorEnabled) => set({ innerEyeColorEnabled }),
  setInnerEyeColor: (innerEyeColor) => set({ innerEyeColor }),
  setDotColorEnabled: (dotColorEnabled) => set({ dotColorEnabled }),
  setDotColor: (dotColor) => set({ dotColor }),
  setFinderGradientEnabled: (finderGradientEnabled) => set({ finderGradientEnabled }),
  setFinderGradientType: (finderGradientType) => set({ finderGradientType }),
  setFinderGradientStartColor: (finderGradientStartColor) => set({ finderGradientStartColor }),
  setFinderGradientEndColor: (finderGradientEndColor) => set({ finderGradientEndColor }),
  setFinderGradientAngle: (finderGradientAngle) => set({ finderGradientAngle }),
  setFinderGradientMidColor: (finderGradientMidColor) => set({ finderGradientMidColor }),

  setFgGradientEnabled: (fgGradientEnabled) => set({ fgGradientEnabled }),
  setFgGradientType: (fgGradientType) => set({ fgGradientType }),
  setFgGradientStartColor: (fgGradientStartColor) => set({ fgGradientStartColor }),
  setFgGradientEndColor: (fgGradientEndColor) => set({ fgGradientEndColor }),
  setFgGradientAngle: (fgGradientAngle) => set({ fgGradientAngle }),
  setFgGradientMidColor: (fgGradientMidColor) => set({ fgGradientMidColor }),

  setBgGradientEnabled: (bgGradientEnabled) => set({ bgGradientEnabled }),
  setBgGradientType: (bgGradientType) => set({ bgGradientType }),
  setBgGradientStartColor: (bgGradientStartColor) => set({ bgGradientStartColor }),
  setBgGradientEndColor: (bgGradientEndColor) => set({ bgGradientEndColor }),

  setBgPattern: (bgPattern) => set({ bgPattern }),
  setBgPatternColor: (bgPatternColor) => set({ bgPatternColor }),
  setBgPatternOpacity: (bgPatternOpacity) => set({ bgPatternOpacity }),
  setBgPatternScale: (bgPatternScale) => set({ bgPatternScale }),

  setLogoEnabled: (logoEnabled) => set({ logoEnabled }),
  setLogoDataUrl: (logoDataUrl) => set({ logoDataUrl }),
  setLogoSize: (logoSize) => set({ logoSize }),
  setLogoPadding: (logoPadding) => set({ logoPadding }),
  setLogoBgColor: (logoBgColor) => set({ logoBgColor }),
  setLogoRounded: (logoRounded) => set({ logoRounded }),
  setLogoBgShape: (logoBgShape) => set({ logoBgShape }),
  setLogoBorderEnabled: (logoBorderEnabled) => set({ logoBorderEnabled }),
  setLogoBorderColor: (logoBorderColor) => set({ logoBorderColor }),
  setLogoBorderWidth: (logoBorderWidth) => set({ logoBorderWidth }),
  setLogoOpacity: (logoOpacity) => set({ logoOpacity }),
  setLogoShadowEnabled: (logoShadowEnabled) => set({ logoShadowEnabled }),

  setFrameEnabled: (frameEnabled) => set({ frameEnabled }),
  setFrameStyle: (frameStyle) => set({ frameStyle }),
  setFrameColor: (frameColor) => set({ frameColor }),
  setFrameTextColor: (frameTextColor) => set({ frameTextColor }),
  setFrameText: (frameText) => set({ frameText }),
  setFramePadding: (framePadding) => set({ framePadding }),
  setFrameBorderWidth: (frameBorderWidth) => set({ frameBorderWidth }),
  setFrameCornerRadius: (frameCornerRadius) => set({ frameCornerRadius }),
  setFrameTextFont: (frameTextFont) => set({ frameTextFont }),
  setFrameTextSize: (frameTextSize) => set({ frameTextSize: Math.max(0.3, Math.min(1.5, frameTextSize)) }),
  setFrameTextBold: (frameTextBold) => set({ frameTextBold }),
  setFrameTextItalic: (frameTextItalic) => set({ frameTextItalic }),
  setFrameTextUppercase: (frameTextUppercase) => set({ frameTextUppercase }),
  setFrameTextCurve: (frameTextCurve) => set({ frameTextCurve }),
  setFrameTextArc: (frameTextArc) => set({ frameTextArc: Math.max(80, Math.min(360, frameTextArc)) }),
  setFrameTextPosition: (frameTextPosition) => set({ frameTextPosition }),
  setFrameTextLetterSpacing: (frameTextLetterSpacing) => set({ frameTextLetterSpacing: Math.max(-2, Math.min(10, frameTextLetterSpacing)) }),

  setShadowEnabled: (shadowEnabled) => set({ shadowEnabled }),
  setShadowColor: (shadowColor) => set({ shadowColor }),
  setShadowBlur: (shadowBlur) => set({ shadowBlur }),
  setShadowOffsetX: (shadowOffsetX) => set({ shadowOffsetX }),
  setShadowOffsetY: (shadowOffsetY) => set({ shadowOffsetY }),

  setGlowEnabled: (glowEnabled) => set({ glowEnabled }),
  setGlowColor: (glowColor) => set({ glowColor }),
  setGlowIntensity: (glowIntensity) => set({ glowIntensity }),
  setGlowSpread: (glowSpread) => set({ glowSpread }),

  setEmbossEnabled: (embossEnabled) => set({ embossEnabled }),
  setEmbossDepth: (embossDepth) => set({ embossDepth }),

  setNoiseEnabled: (noiseEnabled) => set({ noiseEnabled }),
  setNoiseIntensity: (noiseIntensity) => set({ noiseIntensity }),

  setActiveTemplate: (activeTemplate) => set({ activeTemplate }),
  setShowSizeEditor: (showSizeEditor) => set({ showSizeEditor }),
  setCustomizeTab: (customizeTab) => set({ customizeTab }),

  // ─── World Class Setters ───

  setScannabilityScore: (scannabilityScore) => set({ scannabilityScore }),
  setScannabilityResult: (scannabilityResult) => set({ scannabilityResult }),
  setEnvironmentMode: (environmentMode) => set({ environmentMode }),

  setExportScale: (exportScale) => set({ exportScale }),
  setExportDPI: (exportDPI) => set({ exportDPI }),
  setExportTransparentBg: (exportTransparentBg) => set({ exportTransparentBg }),
  setExportAntiAlias: (exportAntiAlias) => set({ exportAntiAlias }),

  setPrintBleedEnabled: (printBleedEnabled) => set({ printBleedEnabled }),
  setPrintBleedSize: (printBleedSize) => set({ printBleedSize }),
  setPrintCropMarks: (printCropMarks) => set({ printCropMarks }),
  setPrintSafeZone: (printSafeZone) => set({ printSafeZone }),
  setPrintColorProfile: (printColorProfile) => set({ printColorProfile }),
  setPrintCmykWarning: (printCmykWarning) => set({ printCmykWarning }),
  setPrintWhiteInkOpacity: (printWhiteInkOpacity) => set({ printWhiteInkOpacity }),
  setPrintEmbossPreview: (printEmbossPreview) => set({ printEmbossPreview }),

  setAnimateEnabled: (animateEnabled) => set({ animateEnabled }),
  setAnimateGradientRotation: (animateGradientRotation) => set({ animateGradientRotation }),
  setAnimateGlowPulse: (animateGlowPulse) => set({ animateGlowPulse }),
  setAnimateLogoBounce: (animateLogoBounce) => set({ animateLogoBounce }),
  setAnimateSpeed: (animateSpeed) => set({ animateSpeed }),
  setAnimateFrames: (animateFrames) => set({ animateFrames }),
  setAnimateGenerating: (animateGenerating) => set({ animateGenerating }),

  setExtractedColors: (extractedColors) => set({ extractedColors }),

  setShortcutsEnabled: (shortcutsEnabled) => set({ shortcutsEnabled }),
  setPreviewZoom: (previewZoom) => set({ previewZoom }),

  // ─── Undo/Redo System ───

  pushUndo: () => {
    const state = get();
    const snapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      (snapshot as any)[key] = (state as any)[key];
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
      (currentSnapshot as any)[key] = (state as any)[key];
    }
    const redoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    // Pop from undo stack and apply
    const undoStack = [...state.undoStack];
    const entry = undoStack.pop()!;
    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if ((entry.snapshot as any)[key] !== undefined) {
        updates[key] = (entry.snapshot as any)[key];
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
      (currentSnapshot as any)[key] = (state as any)[key];
    }
    const undoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    // Pop from redo stack and apply
    const redoStack = [...state.redoStack];
    const entry = redoStack.pop()!;
    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if ((entry.snapshot as any)[key] !== undefined) {
        updates[key] = (entry.snapshot as any)[key];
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
      (style as any)[key] = (state as any)[key];
    }
    set({ copiedStyle: style });
  },

  pasteStyle: () => {
    const state = get();
    if (!state.copiedStyle) return;

    // Push current state to undo before pasting
    const currentSnapshot: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      (currentSnapshot as any)[key] = (state as any)[key];
    }
    const undoEntry: HistoryEntry = { timestamp: Date.now(), snapshot: currentSnapshot };

    const updates: Record<string, unknown> = {};
    for (const key of UNDO_TRACKED_KEYS) {
      if ((state.copiedStyle as any)[key] !== undefined) {
        updates[key] = (state.copiedStyle as any)[key];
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
    const { step, selectedTypeId, selectedCategoryId } = get();
    if (step === 'download') {
      set({ step: 'enter-data' });
    } else if (step === 'enter-data') {
      set({ step: 'choose-type', selectedTypeId: null, formData: {}, qrGenerated: false, qrDataUrl: null, qrSvgString: null, encodedContent: '', searchQuery: '' });
    } else if (step === 'choose-type' && selectedCategoryId) {
      set({ selectedCategoryId: null });
    }
  },
}));
