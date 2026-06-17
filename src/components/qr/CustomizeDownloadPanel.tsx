'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCustomizeStore } from '@/lib/customize-store';
import type { CustomizeTab, DotStyle, FinderStyle, FinderInnerStyle, FrameStyle, StyleTemplate, LogoBgShape } from '@/lib/customize-store';
import { getTypeById } from '@/lib/qr-types';
import {
  generateCustomQR,
  applyStyleTemplate,
} from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Copy, Printer, QrCode, FileCode2,
  Palette, Loader2, ArrowLeft, Trash2, Droplets,
  ImagePlus, Square, Circle, Diamond, Hexagon, Frame, Sparkles, Sun,
  Layers, Upload, RotateCcw, Type, MoveHorizontal, MoveVertical, Zap,
  ScanLine, Eye, Grid3X3, Star, Crown, Triangle, Heart, Cross,
  Leaf, ArrowUpRight, Droplet, Clover, Octagon, Pentagon,
  Flower2, Settings, Flame, Waves, Gamepad2, Shield, Bug,
  SquareDot, CircleDot, Aperture, Atom, Snowflake, PaletteIcon,
  Monitor, Moon, CloudRain, TreePine, Candy, Cpu, Building2,
  Gem, Palette as Palette2, Mountain, WavesIcon, Coffee, Brush,
  Boxes, LayoutGrid, Scan, ScanLineIcon, CircleIcon, Target,
  HexagonIcon, DiamondIcon, StarIcon, PentagonIcon, ArrowRight,
  Minus, Plus, ToggleLeft, ToggleRight, Check, X,
  Undo2, Redo2, Clipboard, FileOutput, AlertTriangle,
  Spline,
} from 'lucide-react';
import { calculateScanDistance } from '@/lib/qr-visual-utils';
import { QR_FRAME_TEMPLATES, FRAME_FONTS, resolveFontFamily } from '@/lib/qr-frame-templates';
import { toast } from 'sonner';

// ─── 42 Dot Styles ─────────────────────────────────────────────────────────────

const DOT_STYLES: { key: DotStyle; label: string; icon: string }[] = [
  // Existing 22
  { key: 'square', label: 'Square', icon: '⬛' },
  { key: 'rounded', label: 'Rounded', icon: '🔲' },
  { key: 'circle', label: 'Circle', icon: '⚫' },
  { key: 'diamond', label: 'Diamond', icon: '🔷' },
  { key: 'dot', label: 'Dot', icon: '•' },
  { key: 'star', label: 'Star', icon: '⭐' },
  { key: 'cross', label: 'Cross', icon: '✚' },
  { key: 'heart', label: 'Heart', icon: '❤' },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡' },
  { key: 'triangle', label: 'Triangle', icon: '🔺' },
  { key: 'leaf', label: 'Leaf', icon: '🍃' },
  { key: 'arrow', label: 'Arrow', icon: '◈' },
  { key: 'drop', label: 'Drop', icon: '💧' },
  { key: 'clover', label: 'Clover', icon: '🍀' },
  { key: 'kite', label: 'Kite', icon: '🪁' },
  { key: 'octagon', label: 'Octagon', icon: '🛑' },
  { key: 'pentagon', label: 'Pentagon', icon: '⬠' },
  { key: 'flower', label: 'Flower', icon: '🌸' },
  { key: 'gear', label: 'Gear', icon: '⚙' },
  { key: 'crystal', label: 'Crystal', icon: '💎' },
  { key: 'wave', label: 'Wave', icon: '🌊' },
  { key: 'pixel', label: 'Pixel', icon: '⊞' },
  // NEW 20
  { key: 'rounded-extra', label: 'Extra Rnd', icon: '💊' },
  { key: 'square-outline', label: 'Sq Outline', icon: '◻' },
  { key: 'circle-outline', label: 'Cir Outline', icon: '○' },
  { key: 'diamond-outline', label: 'Dia Outline', icon: '◇' },
  { key: 'star-outline', label: 'Star Out', icon: '☆' },
  { key: 'heart-outline', label: 'Heart Out', icon: '♡' },
  { key: 'hexagon-outline', label: 'Hex Out', icon: '⬡' },
  { key: 'star-4', label: 'Star 4', icon: '✦' },
  { key: 'star-6', label: 'Star 6', icon: '✶' },
  { key: 'star-8', label: 'Star 8', icon: '✴' },
  { key: 'asterisk', label: 'Asterisk', icon: '✳' },
  { key: 'spiral', label: 'Spiral', icon: '🌀' },
  { key: 'pin', label: 'Pin', icon: '📍' },
  { key: 'crescent', label: 'Crescent', icon: '🌙' },
  { key: 'capsule', label: 'Capsule', icon: '💊' },
  { key: 'squircle', label: 'Squircle', icon: '⬜' },
  { key: 'teardrop', label: 'Teardrop', icon: '💧' },
  { key: 'parallelogram', label: 'Parallel', icon: '▱' },
  { key: 'zigzag', label: 'Zigzag', icon: '⚡' },
  { key: 'dots-grid', label: 'Dots Grid', icon: '⋯' },
];

// ─── 40 Finder Styles ──────────────────────────────────────────────────────────

const FINDER_STYLES: { key: FinderStyle; label: string; icon: string }[] = [
  // Existing 20
  { key: 'square', label: 'Square', icon: '⬛' },
  { key: 'rounded', label: 'Rounded', icon: '🔲' },
  { key: 'circle', label: 'Circle', icon: '⚫' },
  { key: 'leaf', label: 'Leaf', icon: '🍃' },
  { key: 'dot', label: 'Dot', icon: '•' },
  { key: 'diamond', label: 'Diamond', icon: '🔷' },
  { key: 'star', label: 'Star', icon: '⭐' },
  { key: 'cross', label: 'Cross', icon: '✚' },
  { key: 'heart', label: 'Heart', icon: '❤' },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡' },
  { key: 'frame-only', label: 'Frame', icon: '⊞' },
  { key: 'bullseye', label: 'Bullseye', icon: '🎯' },
  { key: 'eye', label: 'Eye', icon: '👁' },
  { key: 'shield', label: 'Shield', icon: '🛡' },
  { key: 'corner-cut', label: 'Cut', icon: '⬔' },
  { key: 'inverted', label: 'Inverted', icon: '⬜' },
  { key: 'dots-ring', label: 'Dots Ring', icon: '◎' },
  { key: 'square-ring', label: 'Sq Ring', icon: '▣' },
  { key: 'octagon', label: 'Octagon', icon: '🛑' },
  { key: 'pentagon', label: 'Pentagon', icon: '⬠' },
  // NEW 20
  { key: 'square-circle', label: 'Sq→Cir', icon: '⬛○' },
  { key: 'circle-square', label: 'Cir→Sq', icon: '○⬛' },
  { key: 'rounded-circle', label: 'Rnd→Cir', icon: '🔲○' },
  { key: 'rounded-square', label: 'Rnd→Sq', icon: '🔲⬛' },
  { key: 'star-star', label: 'Star→Star', icon: '⭐⭐' },
  { key: 'dots-square', label: 'Dots→Sq', icon: '◎⬛' },
  { key: 'line-frame', label: 'Thin Line', icon: '─' },
  { key: 'bold-frame', label: 'Bold Line', icon: '━' },
  { key: 'double-ring', label: 'Dbl Ring', icon: '◎◎' },
  { key: 'crosshair', label: 'Crosshair', icon: '⊕' },
  { key: 'target', label: 'Target', icon: '⊚' },
  { key: 'petal', label: 'Petal', icon: '❀' },
  { key: 'blob', label: 'Blob', icon: '🟢' },
  { key: 'pixel-frame', label: 'Pixel', icon: '▦' },
  { key: 'neon-frame', label: 'Neon', icon: '✨' },
  { key: 'dashed-frame', label: 'Dashed', icon: '┄' },
  { key: 'arrow-finder', label: 'Arrow', icon: '➤' },
  { key: 'minimal-dots', label: 'Min Dots', icon: '···' },
  { key: 'diamond-ring', label: 'Dia Ring', icon: '◈◈' },
  { key: 'hexagon-ring', label: 'Hex Ring', icon: '⬡⬡' },
];

// ─── 20 Finder Inner Styles ────────────────────────────────────────────────────

const FINDER_INNER_STYLES: { key: FinderInnerStyle; label: string; icon: string }[] = [
  // Existing 11
  { key: 'square', label: 'Square', icon: '⬛' },
  { key: 'circle', label: 'Circle', icon: '⚫' },
  { key: 'diamond', label: 'Diamond', icon: '🔷' },
  { key: 'rounded', label: 'Rounded', icon: '🔲' },
  { key: 'dot', label: 'Dot', icon: '•' },
  { key: 'cross', label: 'Cross', icon: '✚' },
  { key: 'star', label: 'Star', icon: '⭐' },
  { key: 'heart', label: 'Heart', icon: '❤' },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡' },
  { key: 'triangle', label: 'Triangle', icon: '🔺' },
  { key: 'leaf', label: 'Leaf', icon: '🍃' },
  // NEW 9
  { key: 'star-4', label: 'Star 4', icon: '✦' },
  { key: 'star-6', label: 'Star 6', icon: '✶' },
  { key: 'squircle', label: 'Squircle', icon: '⬜' },
  { key: 'capsule', label: 'Capsule', icon: '💊' },
  { key: 'arrow', label: 'Arrow', icon: '▲' },
  { key: 'shield', label: 'Shield', icon: '🛡' },
  { key: 'octagon', label: 'Octagon', icon: '🛑' },
  { key: 'pentagon', label: 'Pentagon', icon: '⬠' },
  { key: 'crescent', label: 'Crescent', icon: '🌙' },
];

// ─── 22 Frame Styles (matching qr-code-generator.com) ──────────────────────────

const FRAME_CATEGORIES: { label: string; templateIds: string[] }[] = [
  { label: 'Modern', templateIds: ['rounded-pill-frame', 'top-banner-frame', 'pointed-tooltip-frame', 'badge-circle-frame', 'neon-glow-frame', 'smartphone-frame', 'ticket-stub-frame'] },
  { label: 'Themed', templateIds: ['gift-tag-frame', 'price-tag-frame', 'certificate-frame', 'eco-leaf-frame', 'medical-cross-frame', 'shield-trust-frame', 'wave-liquid-frame', 'minimal-dashed-frame'] },
  { label: 'Professional', templateIds: ['bottom-frame', 'bubble-frame', 'bottom-tooltip-frame', 'video-frame', 'letter-frame', 'takeaway-frame'] },
  // ── NEW: 30 Premium Frames ──
  { label: 'Luxury & Ornate', templateIds: ['luxury-gold-frame', 'art-deco-frame', 'elegant-serif-frame', 'crystal-faceted-frame', 'floral-wreath-frame', 'ribbon-banner-frame'] },
  { label: 'Modern & Minimal', templateIds: ['minimal-line-frame', 'bold-block-frame', 'gradient-mesh-frame', 'glassmorphism-frame', 'soft-bubble-frame', 'geo-triangle-frame'] },
  { label: 'Tech & Industrial', templateIds: ['hex-tech-frame', 'circuit-board-frame', 'tech-corner-frame', 'industrial-frame', 'diamond-plate-frame', 'dot-matrix-frame'] },
  { label: 'Creative & Artistic', templateIds: ['watercolor-frame', 'brush-stroke-frame', 'origami-frame', 'retro-wave-frame', 'cosmic-frame', 'neon-sign-frame'] },
  { label: 'Themed & Specialty', templateIds: ['vintage-stamp-frame', 'polaroid-frame', 'stamp-circle-frame', 'wave-ocean-frame', 'chevron-frame', 'brutalist-frame'] },
];

const FRAME_STYLES = FRAME_CATEGORIES.flatMap(cat => 
  cat.templateIds.map(id => {
    const tpl = QR_FRAME_TEMPLATES.find(t => t.id === id);
    return { key: id as FrameStyle, label: tpl?.name || id, icon: '🖼' };
  })
);

// ─── 30 Style Templates ────────────────────────────────────────────────────────

const STYLE_TEMPLATES: { key: StyleTemplate; label: string; emoji: string; desc: string }[] = [
  { key: 'classic', label: 'Classic', emoji: '⬛', desc: 'Traditional' },
  { key: 'modern', label: 'Modern', emoji: '🔮', desc: 'Gradient' },
  { key: 'elegant', label: 'Elegant', emoji: '✨', desc: 'Gold' },
  { key: 'playful', label: 'Playful', emoji: '🎀', desc: 'Pink dots' },
  { key: 'corporate', label: 'Corporate', emoji: '🏢', desc: 'Framed' },
  { key: 'neon', label: 'Neon', emoji: '💚', desc: 'Glow' },
  { key: 'retro', label: 'Retro', emoji: '🟠', desc: 'Vintage' },
  { key: 'minimal', label: 'Minimal', emoji: '◻️', desc: 'Clean' },
  { key: 'luxury-gold', label: 'Luxury', emoji: '👑', desc: 'Gold' },
  { key: 'dark-mode', label: 'Dark', emoji: '🌙', desc: 'Night' },
  { key: 'pastel-dream', label: 'Pastel', emoji: '🦄', desc: 'Soft' },
  { key: 'sunset', label: 'Sunset', emoji: '🌅', desc: 'Warm' },
  { key: 'ocean-deep', label: 'Ocean', emoji: '🌊', desc: 'Deep blue' },
  { key: 'forest', label: 'Forest', emoji: '🌲', desc: 'Green' },
  { key: 'candy', label: 'Candy', emoji: '🍬', desc: 'Sweet' },
  { key: 'cyberpunk', label: 'Cyber', emoji: '🤖', desc: 'Neon dark' },
  { key: 'art-deco', label: 'Art Deco', emoji: '🏛', desc: 'Gatsby' },
  { key: 'vintage', label: 'Vintage', emoji: '📷', desc: 'Sepia' },
  { key: 'tech-blue', label: 'Tech', emoji: '💻', desc: 'Digital' },
  { key: 'rose-gold', label: 'Rose', emoji: '🌹', desc: 'Pink' },
  { key: 'matte', label: 'Matte', emoji: '⬜', desc: 'Flat' },
  { key: 'glassmorphism', label: 'Glass', emoji: '🪟', desc: 'Frosted' },
  { key: 'gradient-pop', label: 'Pop', emoji: '💥', desc: 'Vivid' },
  { key: 'monochrome', label: 'Mono', emoji: '◻️', desc: 'B&W' },
  { key: 'earth-tone', label: 'Earth', emoji: '🌍', desc: 'Natural' },
  { key: 'rainbow', label: 'Rainbow', emoji: '🌈', desc: 'Multi' },
  { key: 'galaxy', label: 'Galaxy', emoji: '🌌', desc: 'Cosmic' },
  { key: 'marble', label: 'Marble', emoji: '🪨', desc: 'Stone' },
  { key: 'wood', label: 'Wood', emoji: '🪵', desc: 'Timber' },
  { key: 'watercolor', label: 'Water', emoji: '🎨', desc: 'Art' },
];

// ─── Logo Background Shapes ────────────────────────────────────────────────────

const LOGO_BG_SHAPES: { key: LogoBgShape; label: string; icon: string }[] = [
  { key: 'rounded', label: 'Rounded', icon: '🔲' },
  { key: 'circle', label: 'Circle', icon: '⚫' },
  { key: 'square', label: 'Square', icon: '⬛' },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡' },
  { key: 'diamond', label: 'Diamond', icon: '🔷' },
  { key: 'shield', label: 'Shield', icon: '🛡' },
];

// ─── Color Palettes ────────────────────────────────────────────────────────────

const COLOR_PALETTES = [
  { fg: '#000000', bg: '#ffffff', name: 'Classic' },
  { fg: '#1e3a5f', bg: '#ffffff', name: 'Navy' },
  { fg: '#15803d', bg: '#f0fdf4', name: 'Forest' },
  { fg: '#b91c1c', bg: '#fef2f2', name: 'Ruby' },
  { fg: '#7c3aed', bg: '#faf5ff', name: 'Violet' },
  { fg: '#ea580c', bg: '#fff7ed', name: 'Tangerine' },
  { fg: '#0284c7', bg: '#f0f9ff', name: 'Sky' },
  { fg: '#be185d', bg: '#fdf2f8', name: 'Rose' },
  { fg: '#a16207', bg: '#fefce8', name: 'Amber' },
  { fg: '#374151', bg: '#f9fafb', name: 'Slate' },
  { fg: '#e5e7eb', bg: '#111827', name: 'Dark' },
  { fg: '#fbbf24', bg: '#1e1b4b', name: 'Galaxy' },
  { fg: '#10b981', bg: '#0f172a', name: 'Matrix' },
  { fg: '#f43f5e', bg: '#0c0a1d', name: 'Cyber' },
  { fg: '#c084fc', bg: '#faf5ff', name: 'Lavender' },
  { fg: '#059669', bg: '#ecfdf5', name: 'Emerald' },
];

// ─── Finder (Eye) Color Presets — curated high-contrast eye colors ─────────────

const FINDER_EYE_PRESETS = [
  '#1e293b', '#4f46e5', '#7c3aed', '#be123c',
  '#059669', '#b45309', '#0369a1', '#be185d',
];

// ─── Tab Configuration (15 tabs) ───────────────────────────────────────────────

const TAB_KEYS = ['dots', 'finder', 'colors', 'gradient', 'logo', 'frame', 'shadow-fx', 'glow-fx', 'templates', 'scan-assure', 'animate', 'print-pro', 'export-pro', 'shortcuts'] as const;
type TabKey = (typeof TAB_KEYS)[number];

const TAB_CONFIG: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'dots', label: 'Dots', icon: <Grid3X3 className="h-3.5 w-3.5" /> },
  { key: 'finder', label: 'Eyes', icon: <Eye className="h-3.5 w-3.5" /> },
  { key: 'colors', label: 'Colors', icon: <Droplets className="h-3.5 w-3.5" /> },
  { key: 'gradient', label: 'Gradient', icon: <Layers className="h-3.5 w-3.5" /> },
  { key: 'logo', label: 'Logo', icon: <ImagePlus className="h-3.5 w-3.5" /> },
  { key: 'frame', label: 'Frame', icon: <Frame className="h-3.5 w-3.5" /> },
  { key: 'shadow-fx', label: 'Shadow', icon: <Sun className="h-3.5 w-3.5" /> },
  { key: 'glow-fx', label: 'Glow', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { key: 'templates', label: 'Templates', icon: <Crown className="h-3.5 w-3.5" /> },
  { key: 'scan-assure', label: 'Scan', icon: <ScanLine className="h-3.5 w-3.5" /> },
  { key: 'animate', label: 'Animate', icon: <Zap className="h-3.5 w-3.5" /> },
  { key: 'print-pro', label: 'Print', icon: <Printer className="h-3.5 w-3.5" /> },
  { key: 'export-pro', label: 'Export', icon: <FileOutput className="h-3.5 w-3.5" /> },
  { key: 'shortcuts', label: 'Keys', icon: <Monitor className="h-3.5 w-3.5" /> },
];

// ─── Accent color class helper ──────────────────────────────────────────────────

const AC = {
  border: 'border-indigo-500',
  bg: 'bg-indigo-50 dark:bg-indigo-950/30',
  text: 'text-indigo-700 dark:text-indigo-300',
  textSub: 'text-indigo-600 dark:text-indigo-400',
  hover: 'hover:border-indigo-300',
  active: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
};

// ─── Section Label ──────────────────────────────────────────────────────────────

function SectionLabel({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Label className="text-[11px] font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider flex items-center gap-1.5">
      {icon}
      {children}
    </Label>
  );
}

// ─── Style Button Grid ─────────────────────────────────────────────────────────

function StyleButtonGrid<T extends string>({
  items,
  selected,
  onSelect,
  columns = 5,
}: {
  items: { key: T; label: string; icon: string }[];
  selected: T;
  onSelect: (key: T) => void;
  columns?: number;
}) {
  return (
    <div className={`grid gap-1.5`} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {items.map((item) => {
        const isActive = selected === item.key;
        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(item.key)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-lg border-2 transition-all duration-100 min-h-[48px] ${
              isActive ? `${AC.border} ${AC.bg} shadow-sm` : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
            }`}
          >
            <span className="text-[14px] leading-none">{item.icon}</span>
            <span className={`text-[8px] font-semibold leading-tight ${isActive ? AC.text : 'text-muted-foreground'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function CustomizeDownloadPanel() {
  const store = useCustomizeStore();
  const {
    qrDataUrl, qrGenerated, encodedContent, formData,
    downloadFormat, downloadSize,
    errorCorrectionLevel, setErrorCorrectionLevel, filename,
    includeDate, qrMargin, goBack, selectedTypeId,
    qrModuleCount, qrDataLength, qrVersion, qrGenerationTime,
    foregroundColor, setForegroundColor, backgroundColor, setBackgroundColor,
    resetAll,
    dotStyle, setDotStyle, dotSizeRatio, setDotSizeRatio,
    dotGapSize, setDotGapSize, dotCornerRadius, setDotCornerRadius,
    finderStyle, setFinderStyle, finderInnerStyle, setFinderInnerStyle,
    finderScale, setFinderScale,
    finderColorEnabled, setFinderColorEnabled, finderColor, setFinderColor,
    innerEyeColorEnabled, setInnerEyeColorEnabled, innerEyeColor, setInnerEyeColor,
    dotColorEnabled, setDotColorEnabled, dotColor, setDotColor,
    finderGradientEnabled, setFinderGradientEnabled, finderGradientType, setFinderGradientType,
    finderGradientStartColor, setFinderGradientStartColor, finderGradientEndColor, setFinderGradientEndColor,
    finderGradientAngle, setFinderGradientAngle, finderGradientMidColor, setFinderGradientMidColor,
    activeTemplate, setActiveTemplate, customizeTab, setCustomizeTab,
    fgGradientEnabled, setFgGradientEnabled, fgGradientType, setFgGradientType,
    fgGradientStartColor, setFgGradientStartColor, fgGradientEndColor, setFgGradientEndColor,
    fgGradientAngle, setFgGradientAngle, fgGradientMidColor, setFgGradientMidColor,
    bgGradientEnabled, setBgGradientEnabled, bgGradientType, setBgGradientType,
    bgGradientStartColor, setBgGradientStartColor, bgGradientEndColor, setBgGradientEndColor,
    bgPattern, setBgPattern, bgPatternColor, setBgPatternColor,
    bgPatternOpacity, setBgPatternOpacity, bgPatternScale, setBgPatternScale,
    logoEnabled, setLogoEnabled, logoDataUrl, setLogoDataUrl,
    logoSize, setLogoSize, logoPadding, setLogoPadding,
    logoBgColor, setLogoBgColor, logoRounded, setLogoRounded,
    logoBgShape, setLogoBgShape, logoBorderEnabled, setLogoBorderEnabled,
    logoBorderColor, setLogoBorderColor, logoBorderWidth, setLogoBorderWidth,
    logoOpacity, setLogoOpacity, logoShadowEnabled, setLogoShadowEnabled,
    frameEnabled, setFrameEnabled, frameStyle, setFrameStyle,
    frameColor, setFrameColor, frameTextColor, setFrameTextColor,
    frameText, setFrameText, framePadding, setFramePadding,
    frameBorderWidth, setFrameBorderWidth, frameCornerRadius, setFrameCornerRadius,
    frameTextFont, setFrameTextFont, frameTextSize, setFrameTextSize,
    frameTextBold, setFrameTextBold, frameTextItalic, setFrameTextItalic,
    frameTextUppercase, setFrameTextUppercase, frameTextCurve, setFrameTextCurve,
    frameTextArc, setFrameTextArc, frameTextPosition, setFrameTextPosition,
    frameTextLetterSpacing, setFrameTextLetterSpacing,
    shadowEnabled, setShadowEnabled, shadowColor, setShadowColor,
    shadowBlur, setShadowBlur, shadowOffsetX, setShadowOffsetX,
    shadowOffsetY, setShadowOffsetY,
    glowEnabled, setGlowEnabled, glowColor, setGlowColor,
    glowIntensity, setGlowIntensity, glowSpread, setGlowSpread,
    embossEnabled, setEmbossEnabled, embossDepth, setEmbossDepth,
    noiseEnabled, setNoiseEnabled, noiseIntensity, setNoiseIntensity,
    scannabilityScore, scannabilityResult,
    exportScale, setExportScale, exportDPI, setExportDPI,
    exportTransparentBg, setExportTransparentBg, exportAntiAlias, setExportAntiAlias,
    printBleedEnabled, setPrintBleedEnabled, printBleedSize, setPrintBleedSize,
    printCropMarks, setPrintCropMarks, printSafeZone, setPrintSafeZone,
    printColorProfile, setPrintColorProfile, printCmykWarning, setPrintCmykWarning,
    printWhiteInkOpacity, setPrintWhiteInkOpacity, printEmbossPreview, setPrintEmbossPreview,
    animateGradientRotation, setAnimateGradientRotation,
    animateGlowPulse, setAnimateGlowPulse,
    animateLogoBounce, setAnimateLogoBounce,
    animateSpeed, setAnimateSpeed, animateFrames, setAnimateFrames,
    animateGenerating, setAnimateGenerating,
    undo, redo, canUndo, canRedo, pushUndo, copyStyle, pasteStyle, copiedStyle,
    shortcutsEnabled, setShortcutsEnabled,
    previewZoom, setPreviewZoom,
    applySmartPalette, extractedColors, setExtractedColors,
  } = store;

  const [shareLink, setShareLink] = useState('');
  const [downloading, setDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  // ─── Build CustomQROptions ──────────────────────────────────────────────────

  const buildCustomOptions = useCallback((): CustomQROptions => ({
    data: encodedContent,
    errorCorrectionLevel,
    size: downloadSize,
    foregroundColor, backgroundColor,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth,
    noiseEnabled, noiseIntensity,
    qrMargin,
  }), [
    encodedContent, errorCorrectionLevel, downloadSize,
    foregroundColor, backgroundColor, dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
    qrMargin,
  ]);

  // ─── Filename ───────────────────────────────────────────────────────────────

  const getFilename = useCallback(() => {
    let name = filename || 'qrforge-custom-qr';
    if (includeDate) name += `_${new Date().toISOString().split('T')[0]}`;
    return name;
  }, [filename, includeDate]);

  // ─── Download ───────────────────────────────────────────────────────────────

  const handleDownload = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    try {
      const { downloadCustomFormat } = await import('@/lib/qr-custom-renderer');
      await downloadCustomFormat({
        ...buildCustomOptions(),
        size: downloadSize,
        format: downloadFormat,
        filename: getFilename(),
        frameEnabled,
        frameStyle,
        frameColor,
        frameTextColor,
        frameText,
        frameTextOptions: {
          font: frameTextFont,
          sizeMultiplier: frameTextSize,
          bold: frameTextBold,
          italic: frameTextItalic,
          uppercase: frameTextUppercase,
          curve: frameTextCurve,
          arc: frameTextArc,
          position: frameTextPosition,
          letterSpacing: frameTextLetterSpacing,
        },
      });
      const ext = (downloadFormat || 'PNG').toLowerCase().replace('png-transparent', 'png');
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`, { description: `${getFilename()}.${ext}` });
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Please try again' });
    }
  }, [encodedContent, qrGenerated, getFilename, buildCustomOptions, downloadSize, downloadFormat, frameEnabled, frameStyle, frameColor, frameTextColor, frameText, frameTextFont, frameTextSize, frameTextBold, frameTextItalic, frameTextUppercase, frameTextCurve, frameTextArc, frameTextPosition, frameTextLetterSpacing]);

  // ─── Save to History ────────────────────────────────────────────────────────

  const createThumbnail = useCallback((dataUrl: string, maxSize = 128): Promise<string> => {
    return new Promise((resolve) => {
      try {
        const img = document.createElement('img');
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = maxSize; canvas.height = maxSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(dataUrl); return; }
          ctx.drawImage(img, 0, 0, maxSize, maxSize);
          resolve(canvas.toDataURL('image/png', 0.7));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      } catch { resolve(dataUrl); }
    });
  }, []);

  const handleSaveToHistory = useCallback(async () => {
    if (!encodedContent || !selectedType) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) { toast.error('Save failed'); return; }
      const thumbnail = await createThumbnail(result.dataUrl, 128);
      const historyItem = {
        id: Date.now().toString(), typeId: selectedType.id, typeName: selectedType.name,
        typeIcon: selectedType.icon, encodedContent, dataUrl: thumbnail,
        createdAt: new Date().toISOString(), formData,
        selectedTypeId: selectedType.id, downloadSize, foregroundColor, backgroundColor,
        errorCorrectionLevel, downloadFormat, isCustomized: true, dotStyle, finderStyle,
      };
      const existing = JSON.parse(localStorage.getItem('qrforge-history') || '[]');
      existing.unshift(historyItem);
      if (existing.length > 50) existing.splice(50);
      localStorage.setItem('qrforge-history', JSON.stringify(existing));
      toast.success('Saved to history!');
    } catch {
      toast.error('Save failed');
    }
  }, [encodedContent, selectedType, buildCustomOptions, createThumbnail, formData, downloadSize, foregroundColor, backgroundColor, errorCorrectionLevel, downloadFormat, dotStyle, finderStyle]);

  // ─── Logo Upload ────────────────────────────────────────────────────────────

  const handleLogoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Invalid file', { description: 'Please upload an image' }); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('File too large', { description: 'Logo must be under 5MB' }); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { setLogoDataUrl(ev.target?.result as string); toast.success('Logo uploaded'); };
    reader.readAsDataURL(file);
  }, [setLogoDataUrl]);

  // ─── Template Apply ─────────────────────────────────────────────────────────

  const handleApplyTemplate = useCallback((template: StyleTemplate) => {
    const partial = applyStyleTemplate(template);
    setActiveTemplate(template);

    // Apply all returned partial values
    const setterMap: Record<string, (val: any) => void> = {
      dotStyle: setDotStyle, finderStyle: setFinderStyle, finderInnerStyle: setFinderInnerStyle,
      fgGradientEnabled: setFgGradientEnabled, fgGradientType: setFgGradientType,
      fgGradientStartColor: setFgGradientStartColor, fgGradientEndColor: setFgGradientEndColor,
      fgGradientAngle: setFgGradientAngle, fgGradientMidColor: setFgGradientMidColor,
      bgGradientEnabled: setBgGradientEnabled, bgGradientType: setBgGradientType,
      bgGradientStartColor: setBgGradientStartColor, bgGradientEndColor: setBgGradientEndColor,
      foregroundColor: setForegroundColor, backgroundColor: setBackgroundColor,
      frameEnabled: setFrameEnabled, frameStyle: setFrameStyle, frameColor: setFrameColor,
      frameTextColor: setFrameTextColor, frameText: setFrameText,
      framePadding: setFramePadding, frameBorderWidth: setFrameBorderWidth,
      shadowEnabled: setShadowEnabled, shadowColor: setShadowColor,
      shadowBlur: setShadowBlur, shadowOffsetX: setShadowOffsetX, shadowOffsetY: setShadowOffsetY,
      logoEnabled: setLogoEnabled, glowEnabled: setGlowEnabled, glowColor: setGlowColor,
      glowIntensity: setGlowIntensity, glowSpread: setGlowSpread,
      embossEnabled: setEmbossEnabled, embossDepth: setEmbossDepth,
      noiseEnabled: setNoiseEnabled, noiseIntensity: setNoiseIntensity,
      bgPattern: setBgPattern, bgPatternColor: setBgPatternColor,
      bgPatternOpacity: setBgPatternOpacity, bgPatternScale: setBgPatternScale,
      dotSizeRatio: setDotSizeRatio, dotGapSize: setDotGapSize,
    };

    for (const [key, setter] of Object.entries(setterMap)) {
      if ((partial as any)[key] !== undefined) setter((partial as any)[key]);
    }

    toast.success(`Applied "${template}" template`, { duration: 1500 });
  }, [setActiveTemplate, setDotStyle, setFinderStyle, setFinderInnerStyle,
    setFgGradientEnabled, setFgGradientType, setFgGradientStartColor, setFgGradientEndColor,
    setFgGradientAngle, setFgGradientMidColor, setBgGradientEnabled, setBgGradientType,
    setBgGradientStartColor, setBgGradientEndColor, setForegroundColor, setBackgroundColor,
    setFrameEnabled, setFrameStyle, setFrameColor, setFrameTextColor, setFrameText,
    setFramePadding, setFrameBorderWidth, setShadowEnabled, setShadowColor,
    setShadowBlur, setShadowOffsetX, setShadowOffsetY, setLogoEnabled,
    setGlowEnabled, setGlowColor, setGlowIntensity, setGlowSpread,
    setEmbossEnabled, setEmbossDepth, setNoiseEnabled, setNoiseIntensity,
    setBgPattern, setBgPatternColor, setBgPatternOpacity, setBgPatternScale,
    setDotSizeRatio, setDotGapSize,
  ]);

  // ─── Logo Toggle ────────────────────────────────────────────────────────────

  const handleLogoToggle = useCallback((enabled: boolean) => {
    setLogoEnabled(enabled);
    if (enabled && errorCorrectionLevel !== 'H') {
      toast.info('ECC set to H', { description: 'Recommended with logo overlay', duration: 2500 });
      setErrorCorrectionLevel('H');
    }
  }, [setLogoEnabled, errorCorrectionLevel, setErrorCorrectionLevel]);

  // ─── Generate GIF ───────────────────────────────────────────────────────────

  const handleGenerateGIF = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setAnimateGenerating(true);
    try {
      const { generateAnimatedGIF } = await import('@/lib/qr-custom-renderer');
      const blob = await generateAnimatedGIF({
        ...buildCustomOptions(),
        animateGradientRotation,
        animateGlowPulse,
        animateLogoBounce,
        animateSpeed,
        animateFrames,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}.gif`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Animated GIF downloaded!');
    } catch (err) {
      toast.error('GIF generation failed', { description: err instanceof Error ? err.message : 'Please try again' });
    } finally {
      setAnimateGenerating(false);
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, animateGradientRotation, animateGlowPulse, animateLogoBounce, animateSpeed, animateFrames]);

  // ─── Download SVG ───────────────────────────────────────────────────────────

  const handleDownloadSVG = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    try {
      const { generateCustomSVG } = await import('@/lib/qr-custom-renderer');
      let svgString = generateCustomSVG(buildCustomOptions());
      
      // If frame enabled, wrap QR in the frame template
      if (frameEnabled && frameStyle) {
        const { generateFramedQR } = await import('@/lib/qr-custom-renderer');
        const template = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
        if (template) {
          // Generate QR on a canvas first
          const { generateCustomQROnCanvas } = await import('@/lib/qr-custom-renderer');
          const qrCanvas = await generateCustomQROnCanvas(buildCustomOptions());
          svgString = await generateFramedQR(
            qrCanvas, template, frameColor, backgroundColor, frameTextColor, frameText
          );
        }
      }
      
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('SVG downloaded!', { description: 'Opens in Illustrator/Figma at any size' });
    } catch (err) {
      toast.error('SVG export failed');
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, frameEnabled, frameStyle, frameColor, backgroundColor, frameTextColor, frameText]);

  // ─── Download Print-Ready ───────────────────────────────────────────────────

  const handleDownloadPrintReady = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setDownloading(true);
    try {
      const { generatePrintReadyPNG } = await import('@/lib/qr-custom-renderer');
      const blob = await generatePrintReadyPNG({
        ...buildCustomOptions(),
        bleedSize: printBleedEnabled ? printBleedSize : 0,
        cropMarks: printCropMarks,
        safeZone: printSafeZone,
        dpi: exportDPI,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}-print.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Print-ready PNG downloaded!');
    } catch (err) {
      toast.error('Print export failed');
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, printBleedEnabled, printBleedSize, printCropMarks, printSafeZone, exportDPI]);

  // ─── Copy Share Link ────────────────────────────────────────────────────────

  const handleCopyShareLink = useCallback(() => {
    navigator.clipboard.writeText(shareLink).then(() => toast.success('Share link copied!')).catch(() => toast.error('Failed to copy'));
  }, [shareLink]);

  // ─── Extract Colors from Logo ───────────────────────────────────────────────

  const handleExtractColors = useCallback(async () => {
    if (!logoDataUrl) { toast.error('Upload a logo first'); return; }
    try {
      const { extractColorsFromImage } = await import('@/lib/qr-custom-renderer');
      const colors = await extractColorsFromImage(logoDataUrl);
      applySmartPalette(colors);
      toast.success(`Applied ${colors.length} brand colors from logo`);
    } catch { toast.error('Color extraction failed'); }
  }, [logoDataUrl, applySmartPalette]);

  // ─── Share Link Computation ─────────────────────────────────────────────────

  useEffect(() => {
    if (!qrGenerated) return;
    let cancelled = false;
    (async () => {
      try {
        const { compressStateToURL } = await import('@/lib/qr-custom-renderer');
        if (cancelled) return;
        const state: Record<string, unknown> = {};
        const keys = [
          'dotStyle', 'dotSizeRatio', 'dotGapSize', 'dotCornerRadius',
          'dotColorEnabled', 'dotColor',
          'finderStyle', 'finderInnerStyle', 'finderScale',
          'finderColorEnabled', 'finderColor',
          'innerEyeColorEnabled', 'innerEyeColor',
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
        ];
        for (const key of keys) { (state as any)[key] = (store as any)[key]; }
        const compressed = compressStateToURL(state);
        setShareLink(`${window.location.origin}${window.location.pathname}#design=${compressed}`);
      } catch {
        setShareLink('');
      }
    })();
    return () => { cancelled = true; };
  }, [qrGenerated, foregroundColor, backgroundColor, dotStyle, finderStyle, frameEnabled, shadowEnabled, glowEnabled]);

  // ─── CMYK Warning ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (printColorProfile !== 'cmyk') { setPrintCmykWarning(false); return; }
    const isNeon = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const saturation = max === 0 ? 0 : (max - min) / max;
      return saturation > 0.85 && max > 200;
    };
    setPrintCmykWarning(isNeon(foregroundColor) || isNeon(fgGradientStartColor) || isNeon(fgGradientEndColor));
  }, [printColorProfile, foregroundColor, fgGradientStartColor, fgGradientEndColor, setPrintCmykWarning]);

  // ─── Keyboard Shortcuts ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!shortcutsEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const tabMap: Record<string, CustomizeTab> = {
        '1': 'dots', '2': 'finder', '3': 'colors', '4': 'gradient',
        '5': 'logo', '6': 'frame', '7': 'shadow-fx',
        '8': 'glow-fx', '9': 'templates',
      };

      if (!e.ctrlKey && !e.metaKey) {
        if (tabMap[e.key]) { e.preventDefault(); setCustomizeTab(tabMap[e.key]); return; }
        if (e.key === 'e' || e.key === 'E') { e.preventDefault(); handleDownload(); return; }
        if (e.key === 's' || e.key === 'S') { e.preventDefault(); handleSaveToHistory(); return; }
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'c' && !window.getSelection()?.toString()) { e.preventDefault(); copyStyle(); return; }
        if (e.key === 'v') { e.preventDefault(); pasteStyle(); return; }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutsEnabled, setCustomizeTab, handleDownload, handleSaveToHistory, copyStyle, pasteStyle]);

  // ─── Empty State ────────────────────────────────────────────────────────────

  if (!qrGenerated || !qrDataUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <QrCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No QR Code Generated</h2>
        <p className="text-sm text-muted-foreground mb-6">Go back and fill in the form to generate your QR code</p>
        <Button onClick={goBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Go Back
        </Button>
      </div>
    );
  }

  // ─── Tab Content ────────────────────────────────────────────────────────────

  const renderDotsTab = () => (
    <motion.div key="dots" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <SectionLabel icon={<Grid3X3 className="h-3 w-3 text-indigo-500" />}>Dot Style (42 options)</SectionLabel>
        <StyleButtonGrid items={DOT_STYLES} selected={dotStyle} onSelect={setDotStyle} columns={8} />
      </div>
      {/* Dot Color — separate from foreground/eyes */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<Palette className="h-3 w-3 text-indigo-500" />}>Dot Color (data modules)</SectionLabel>
          <Switch checked={dotColorEnabled} onCheckedChange={setDotColorEnabled} />
        </div>
        <p className="text-[9px] text-muted-foreground mb-2 leading-relaxed">
          {dotColorEnabled
            ? 'Dots use a separate solid color. Disable to match the FG color / gradient.'
            : 'Dots currently match the FG color. Enable for a separate dot color (eyes stay separate too).'}
        </p>
        {dotColorEnabled && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 min-h-[44px]">
              <input type="color" value={dotColor} onChange={(e) => setDotColor(e.target.value)}
                className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="Dot color" />
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">DOT</span>
                <input
                  type="text"
                  value={dotColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setDotColor(v); }}
                  className="text-[10px] font-mono text-foreground bg-transparent border-b border-border/60 focus:border-indigo-400 outline-none w-20"
                  aria-label="Dot hex"
                />
              </div>
              <button type="button" onClick={() => setDotColor(foregroundColor)}
                className="ml-auto text-[9px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline min-h-[32px]">
                Match FG
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = dotColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setDotColor(c)}
                    className={`h-6 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                    title={c}
                    aria-label={`Dot color ${c}`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div>
        <SectionLabel>Dot Size Ratio</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotSizeRatio]} min={0.3} max={1.0} step={0.05} onValueChange={([v]) => setDotSizeRatio(v)} className="flex-1" />
          <span className="text-[10px] font-mono text-foreground w-8 text-right">{dotSizeRatio.toFixed(2)}</span>
        </div>
      </div>
      <div>
        <SectionLabel>Gap Size</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotGapSize]} min={0} max={0.3} step={0.01} onValueChange={([v]) => setDotGapSize(v)} className="flex-1" />
          <span className="text-[10px] font-mono text-foreground w-8 text-right">{dotGapSize.toFixed(2)}</span>
        </div>
      </div>
      <div>
        <SectionLabel>Corner Radius</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotCornerRadius]} min={0} max={0.5} step={0.05} onValueChange={([v]) => setDotCornerRadius(v)} className="flex-1" />
          <span className="text-[10px] font-mono text-foreground w-8 text-right">{dotCornerRadius.toFixed(2)}</span>
        </div>
      </div>
    </motion.div>
  );

  const renderFinderTab = () => (
    <motion.div key="finder" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <SectionLabel icon={<Eye className="h-3 w-3 text-indigo-500" />}>Finder Pattern (40 options)</SectionLabel>
        <StyleButtonGrid items={FINDER_STYLES} selected={finderStyle} onSelect={setFinderStyle} columns={8} />
      </div>
      <div>
        <SectionLabel icon={<Eye className="h-3 w-3 text-indigo-500" />}>Inner Eye Style (20 options)</SectionLabel>
        <StyleButtonGrid items={FINDER_INNER_STYLES} selected={finderInnerStyle} onSelect={setFinderInnerStyle} columns={6} />
      </div>
      <div>
        <SectionLabel>Finder Scale</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[finderScale]} min={0.8} max={1.3} step={0.05} onValueChange={([v]) => setFinderScale(v)} className="flex-1" />
          <span className="text-[10px] font-mono text-foreground w-8 text-right">{finderScale.toFixed(2)}</span>
        </div>
      </div>
      {/* Inner Eye Color — separate from outer eye ring */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<ScanLine className="h-3 w-3 text-indigo-500" />}>Inner Eye Color (center dot)</SectionLabel>
          <Switch checked={innerEyeColorEnabled} onCheckedChange={setInnerEyeColorEnabled} />
        </div>
        <p className="text-[9px] text-muted-foreground mb-2 leading-relaxed">
          {innerEyeColorEnabled
            ? 'Inner eye uses a separate color from the outer ring. Great for highlighting the eye center.'
            : 'Inner eye matches the outer eye color. Enable to set a separate inner-eye color.'}
        </p>
        {innerEyeColorEnabled && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 min-h-[44px]">
              <input type="color" value={innerEyeColor} onChange={(e) => setInnerEyeColor(e.target.value)}
                className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="Inner eye color" />
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">INNER</span>
                <input
                  type="text"
                  value={innerEyeColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setInnerEyeColor(v); }}
                  className="text-[10px] font-mono text-foreground bg-transparent border-b border-border/60 focus:border-indigo-400 outline-none w-20"
                  aria-label="Inner eye hex"
                />
              </div>
              <button type="button" onClick={() => setInnerEyeColor(finderColorEnabled ? finderColor : foregroundColor)}
                className="ml-auto text-[9px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline min-h-[32px]">
                Match Eye
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = innerEyeColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setInnerEyeColor(c)}
                    className={`h-6 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                    title={c}
                    aria-label={`Inner eye color ${c}`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );

  const renderColorsTab = () => (
    <motion.div key="colors" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <SectionLabel icon={<Droplets className="h-3 w-3 text-indigo-500" />}>Basic Colors</SectionLabel>
          {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
            <button type="button" onClick={() => { setForegroundColor('#000000'); setBackgroundColor('#ffffff'); }}
              className="flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline min-h-[36px]">
              <RotateCcw className="h-2.5 w-2.5" /> Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={foregroundColor} onChange={(e) => setForegroundColor(e.target.value)}
              className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="FG color" />
            <div className="flex flex-col">
              <span className="text-[10px] text-muted-foreground">FG</span>
              <span className="text-[10px] font-mono text-foreground">{foregroundColor}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)}
              className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="BG color" />
            <div className="flex flex-col">
              <span className="text-[10px] text-muted-foreground">BG</span>
              <span className="text-[10px] font-mono text-foreground">{backgroundColor}</span>
            </div>
          </div>
        </div>
      </div>
      {/* Finder (Eye) Color — separate from dots color */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<ScanLine className="h-3 w-3 text-indigo-500" />}>Eye (Finder) Color</SectionLabel>
          <Switch checked={finderColorEnabled} onCheckedChange={setFinderColorEnabled} />
        </div>
        <p className="text-[9px] text-muted-foreground mb-2 leading-relaxed">
          {finderColorEnabled
            ? 'Eyes use a separate solid color. Disable to match the dots color.'
            : 'Eyes currently match the dots (FG) color. Enable to set a separate eye color.'}
        </p>
        {finderColorEnabled && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 min-h-[44px]">
              <input type="color" value={finderColor} onChange={(e) => setFinderColor(e.target.value)}
                className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="Eye color" />
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">EYE</span>
                <input
                  type="text"
                  value={finderColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setFinderColor(v); }}
                  className="text-[10px] font-mono text-foreground bg-transparent border-b border-border/60 focus:border-indigo-400 outline-none w-20"
                  aria-label="Eye hex"
                />
              </div>
              {/* Quick match-to-FG shortcut */}
              <button type="button" onClick={() => setFinderColor(foregroundColor)}
                className="ml-auto text-[9px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline min-h-[32px]">
                Match FG
              </button>
            </div>
            {/* Quick eye-color presets */}
            <div className="grid grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = finderColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setFinderColor(c)}
                    className={`h-6 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                    title={c}
                    aria-label={`Eye color ${c}`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div>
        <SectionLabel>Color Palettes</SectionLabel>
        <div className="grid grid-cols-4 gap-1.5">
          {COLOR_PALETTES.map((palette) => {
            const isActive = foregroundColor === palette.fg && backgroundColor === palette.bg;
            return (
              <button key={palette.name} type="button" onClick={() => { setForegroundColor(palette.fg); setBackgroundColor(palette.bg); }}
                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg border-2 transition-all min-h-[52px] ${
                  isActive ? `${AC.border} ${AC.bg} shadow-sm` : 'border-border hover:bg-muted/50 active:scale-95'
                }`}>
                <div className="flex gap-0.5">
                  <div className="h-5 w-5 rounded border border-border/50" style={{ backgroundColor: palette.fg }} />
                  <div className="h-5 w-5 rounded border border-border/50" style={{ backgroundColor: palette.bg }} />
                </div>
                <span className={`text-[8px] font-semibold ${isActive ? AC.text : 'text-muted-foreground'}`}>{palette.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Smart Palette from Logo */}
      {logoDataUrl && (
        <div>
          <SectionLabel icon={<Palette className="h-3 w-3 text-indigo-500" />}>Brand Colors from Logo</SectionLabel>
          <Button onClick={handleExtractColors} variant="outline" size="sm" className="w-full gap-2">
            <Palette className="h-3.5 w-3.5" /> Extract Brand Colors from Logo
          </Button>
          {extractedColors.length > 0 && (
            <div className="flex gap-1.5 mt-2">
              {extractedColors.map((color, i) => (
                <div key={i} className="h-6 w-6 rounded border border-border/50" style={{ backgroundColor: color }} title={color} />
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );

  const renderGradientTab = () => (
    <motion.div key="gradient" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      {/* FG Gradient */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <Label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
            <Layers className="h-3 w-3 text-indigo-500" /> Foreground Gradient
          </Label>
          <Switch checked={fgGradientEnabled} onCheckedChange={setFgGradientEnabled} />
        </div>
        <AnimatePresence>
          {fgGradientEnabled && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-10">Type</span>
                <div className="flex gap-1">
                  {(['linear', 'radial', 'conic', 'diamond', 'spiral'] as const).map((type) => (
                    <button key={type} type="button" onClick={() => setFgGradientType(type)}
                      className={`px-2 py-1 rounded-md text-[9px] font-medium transition-all ${
                        fgGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                      }`}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input type="color" value={fgGradientStartColor} onChange={(e) => setFgGradientStartColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Start color" />
                  <span className="text-[9px] text-muted-foreground">Start</span>
                </div>
                <div className="flex-1 h-3 rounded-full" style={{
                  background: `linear-gradient(${fgGradientAngle}deg, ${fgGradientStartColor}, ${fgGradientMidColor || fgGradientEndColor}, ${fgGradientEndColor})`,
                }} />
                <div className="flex items-center gap-1.5">
                  <input type="color" value={fgGradientEndColor} onChange={(e) => setFgGradientEndColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="End color" />
                  <span className="text-[9px] text-muted-foreground">End</span>
                </div>
              </div>
              {/* Mid color */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-10">Mid</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setFgGradientMidColor(null)}
                    className={`px-2 py-1 rounded-md text-[9px] font-medium ${fgGradientMidColor === null ? AC.active : 'bg-muted/50 text-muted-foreground'}`}>
                    None
                  </button>
                  {fgGradientMidColor !== null && (
                    <input type="color" value={fgGradientMidColor} onChange={(e) => setFgGradientMidColor(e.target.value)}
                      className="h-6 w-6 rounded border border-border cursor-pointer" />
                  )}
                  {fgGradientMidColor === null && (
                    <button type="button" onClick={() => setFgGradientMidColor('#8b5cf6')}
                      className="px-2 py-1 rounded-md text-[9px] font-medium bg-muted/50 text-muted-foreground hover:bg-muted">
                      + Add
                    </button>
                  )}
                </div>
              </div>
              {fgGradientType === 'linear' && (
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-muted-foreground w-10 shrink-0">Angle</span>
                  <Slider value={[fgGradientAngle]} min={0} max={360} step={1} onValueChange={([v]) => setFgGradientAngle(v)} className="flex-1" />
                  <span className="text-[10px] font-mono text-foreground w-8 text-right">{fgGradientAngle}°</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Eye (Finder) Gradient — separate from dots gradient */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <Label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
            <ScanLine className="h-3 w-3 text-indigo-500" /> Eye (Finder) Gradient
          </Label>
          <Switch checked={finderGradientEnabled} onCheckedChange={setFinderGradientEnabled} />
        </div>
        <p className="text-[9px] text-muted-foreground mb-2 leading-relaxed">
          {finderGradientEnabled
            ? 'Eyes use a separate gradient. Takes priority over the eye solid color.'
            : 'Eyes currently use the dots color/gradient. Enable for a dedicated eye gradient.'}
        </p>
        <AnimatePresence>
          {finderGradientEnabled && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-10">Type</span>
                <div className="flex gap-1">
                  {(['linear', 'radial', 'conic', 'diamond', 'spiral'] as const).map((type) => (
                    <button key={type} type="button" onClick={() => setFinderGradientType(type)}
                      className={`px-2 py-1 rounded-md text-[9px] font-medium transition-all ${
                        finderGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                      }`}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input type="color" value={finderGradientStartColor} onChange={(e) => setFinderGradientStartColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Eye gradient start" />
                  <span className="text-[9px] text-muted-foreground">Start</span>
                </div>
                <div className="flex-1 h-3 rounded-full" style={{
                  background: `linear-gradient(${finderGradientAngle}deg, ${finderGradientStartColor}, ${finderGradientMidColor || finderGradientEndColor}, ${finderGradientEndColor})`,
                }} />
                <div className="flex items-center gap-1.5">
                  <input type="color" value={finderGradientEndColor} onChange={(e) => setFinderGradientEndColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Eye gradient end" />
                  <span className="text-[9px] text-muted-foreground">End</span>
                </div>
              </div>
              {/* Mid color */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-10">Mid</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setFinderGradientMidColor(null)}
                    className={`px-2 py-1 rounded-md text-[9px] font-medium ${finderGradientMidColor === null ? AC.active : 'bg-muted/50 text-muted-foreground'}`}>
                    None
                  </button>
                  {finderGradientMidColor !== null && (
                    <input type="color" value={finderGradientMidColor} onChange={(e) => setFinderGradientMidColor(e.target.value)}
                      className="h-6 w-6 rounded border border-border cursor-pointer" />
                  )}
                  {finderGradientMidColor === null && (
                    <button type="button" onClick={() => setFinderGradientMidColor('#8b5cf6')}
                      className="px-2 py-1 rounded-md text-[9px] font-medium bg-muted/50 text-muted-foreground hover:bg-muted">
                      + Add
                    </button>
                  )}
                </div>
              </div>
              {finderGradientType === 'linear' && (
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-muted-foreground w-10 shrink-0">Angle</span>
                  <Slider value={[finderGradientAngle]} min={0} max={360} step={1} onValueChange={([v]) => setFinderGradientAngle(v)} className="flex-1" />
                  <span className="text-[10px] font-mono text-foreground w-8 text-right">{finderGradientAngle}°</span>
                </div>
              )}
              {/* Copy-from-FG shortcut */}
              <button type="button"
                onClick={() => {
                  setFinderGradientType(fgGradientType);
                  setFinderGradientStartColor(fgGradientStartColor);
                  setFinderGradientEndColor(fgGradientEndColor);
                  setFinderGradientAngle(fgGradientAngle);
                  setFinderGradientMidColor(fgGradientMidColor);
                }}
                className="text-[9px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline self-start min-h-[32px]">
                Copy from Dots Gradient
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* BG Gradient */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <Label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
            <Layers className="h-3 w-3 text-indigo-500" /> Background Gradient
          </Label>
          <Switch checked={bgGradientEnabled} onCheckedChange={setBgGradientEnabled} />
        </div>
        <AnimatePresence>
          {bgGradientEnabled && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground w-10">Type</span>
                <div className="flex gap-1">
                  {(['linear', 'radial'] as const).map((type) => (
                    <button key={type} type="button" onClick={() => setBgGradientType(type)}
                      className={`px-3 py-1 rounded-md text-[10px] font-medium transition-all ${
                        bgGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                      }`}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input type="color" value={bgGradientStartColor} onChange={(e) => setBgGradientStartColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" />
                  <span className="text-[9px] text-muted-foreground">Start</span>
                </div>
                <div className="flex-1 h-3 rounded-full" style={{
                  background: bgGradientType === 'linear'
                    ? `linear-gradient(180deg, ${bgGradientStartColor}, ${bgGradientEndColor})`
                    : `radial-gradient(circle, ${bgGradientStartColor}, ${bgGradientEndColor})`,
                }} />
                <div className="flex items-center gap-1.5">
                  <input type="color" value={bgGradientEndColor} onChange={(e) => setBgGradientEndColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" />
                  <span className="text-[9px] text-muted-foreground">End</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );

  const renderLogoTab = () => (
    <motion.div key="logo" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={<ImagePlus className="h-3 w-3 text-indigo-500" />}>Logo Overlay</SectionLabel>
        <Switch checked={logoEnabled} onCheckedChange={handleLogoToggle} />
      </div>
      {logoEnabled && (
        <>
          <div>
            <SectionLabel>Upload Logo</SectionLabel>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
                <Upload className="h-3.5 w-3.5" /> Upload
              </Button>
              {logoDataUrl && (
                <div className="flex items-center gap-2">
                  <img src={logoDataUrl} alt="Logo" className="h-8 w-8 rounded border border-border object-contain" />
                  <button type="button" onClick={() => setLogoDataUrl(null)} className="text-muted-foreground hover:text-foreground">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div>
            <SectionLabel>Logo Size ({logoSize}%)</SectionLabel>
            <Slider value={[logoSize]} min={5} max={35} step={1} onValueChange={([v]) => setLogoSize(v)} />
          </div>
          <div>
            <SectionLabel>Padding ({logoPadding}px)</SectionLabel>
            <Slider value={[logoPadding]} min={0} max={20} step={1} onValueChange={([v]) => setLogoPadding(v)} />
          </div>
          <div>
            <SectionLabel>Background Shape</SectionLabel>
            <StyleButtonGrid items={LOGO_BG_SHAPES} selected={logoBgShape} onSelect={setLogoBgShape} columns={6} />
          </div>
          <div>
            <SectionLabel>Background Color</SectionLabel>
            <div className="flex items-center gap-2">
              <input type="color" value={logoBgColor} onChange={(e) => setLogoBgColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
              <span className="text-[10px] font-mono text-foreground">{logoBgColor}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <SectionLabel>Border</SectionLabel>
            <Switch checked={logoBorderEnabled} onCheckedChange={setLogoBorderEnabled} />
          </div>
          {logoBorderEnabled && (
            <div className="flex items-center gap-4">
              <input type="color" value={logoBorderColor} onChange={(e) => setLogoBorderColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
              <div className="flex-1">
                <Slider value={[logoBorderWidth]} min={1} max={6} step={1} onValueChange={([v]) => setLogoBorderWidth(v)} />
              </div>
              <span className="text-[10px] font-mono">{logoBorderWidth}px</span>
            </div>
          )}
          <div>
            <SectionLabel>Opacity ({Math.round(logoOpacity * 100)}%)</SectionLabel>
            <Slider value={[logoOpacity]} min={0.1} max={1.0} step={0.05} onValueChange={([v]) => setLogoOpacity(v)} />
          </div>
          <div className="flex items-center justify-between">
            <SectionLabel>Logo Shadow</SectionLabel>
            <Switch checked={logoShadowEnabled} onCheckedChange={setLogoShadowEnabled} />
          </div>
        </>
      )}
    </motion.div>
  );

  const renderFrameTab = () => (
    <motion.div key="frame" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={<Frame className="h-3 w-3 text-indigo-500" />}>Frame (51 SVG styles)</SectionLabel>
        <Switch checked={frameEnabled} onCheckedChange={setFrameEnabled} />
      </div>
      {frameEnabled && (
        <>
          {/* Frame selector with SVG previews */}
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1 custom-scroll">
            {FRAME_CATEGORIES.map((cat) => (
              <div key={cat.label}>
                <SectionLabel icon={<Frame className="h-3 w-3" />}>{cat.label}</SectionLabel>
                <div className="grid grid-cols-3 gap-2">
                  {cat.templateIds.map((id) => {
                    const tpl = QR_FRAME_TEMPLATES.find(t => t.id === id);
                    if (!tpl) return null;
                    const isActive = frameStyle === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          pushUndo();
                          setFrameStyle(id as FrameStyle);
                          setFrameEnabled(true);
                        }}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border-2 transition-all duration-100 min-h-[72px] ${
                          isActive ? `${AC.border} ${AC.bg} shadow-sm` : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                        }`}
                      >
                        <div 
                          className="w-full h-12 bg-muted/30 rounded overflow-hidden flex items-center justify-center"
                          dangerouslySetInnerHTML={{ 
                            __html: tpl.svgTemplate
                              .replace('<!-- QR_PLACEHOLDER -->', '')
                              .replace('<!-- TEXT_PLACEHOLDER -->', '') 
                          }} 
                        />
                        <span className={`text-[8px] font-semibold leading-tight ${isActive ? AC.text : 'text-muted-foreground'}`}>
                          {tpl.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <SectionLabel>Frame Color</SectionLabel>
              <input type="color" value={frameColor} onChange={(e) => setFrameColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
            </div>
            <div>
              <SectionLabel>Text Color</SectionLabel>
              <input type="color" value={frameTextColor} onChange={(e) => setFrameTextColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
            </div>
            <div>
              <SectionLabel>QR BG</SectionLabel>
              <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
            </div>
          </div>
          <div>
            <SectionLabel>Frame Text</SectionLabel>
            <Input value={frameText} onChange={(e) => setFrameText(e.target.value)}
              placeholder="SCAN ME" className="h-9 text-sm" maxLength={30} />
          </div>

          {/* ── Advanced Text Styling ── */}
          <div className="rounded-lg border border-indigo-200 dark:border-indigo-900/50 p-3 space-y-3 bg-indigo-50/30 dark:bg-indigo-950/10">
            <SectionLabel icon={<Type className="h-3 w-3 text-indigo-500" />}>Text Typography (advanced)</SectionLabel>

            {/* Font selector */}
            <div>
              <SectionLabel>Font Family (26 fonts)</SectionLabel>
              <select
                value={frameTextFont}
                onChange={(e) => setFrameTextFont(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-background px-2 text-xs"
                style={{ fontFamily: resolveFontFamily(frameTextFont) }}
              >
                {FRAME_FONTS.map((f) => (
                  <option key={f.key} value={f.key} style={{ fontFamily: f.family }}>
                    {f.key}{f.category === 'signature' ? ' ✦' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Style toggles: Bold / Italic / Uppercase */}
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setFrameTextBold(!frameTextBold)}
                className={`h-9 rounded-lg border-2 text-xs font-bold transition-all ${frameTextBold ? AC.border + ' ' + AC.bg : 'border-border hover:bg-muted/50'}`}>
                B
              </button>
              <button type="button" onClick={() => setFrameTextItalic(!frameTextItalic)}
                className={`h-9 rounded-lg border-2 text-xs italic transition-all ${frameTextItalic ? AC.border + ' ' + AC.bg : 'border-border hover:bg-muted/50'}`}
                style={{ fontStyle: 'italic' }}>
                I
              </button>
              <button type="button" onClick={() => setFrameTextUppercase(!frameTextUppercase)}
                className={`h-9 rounded-lg border-2 text-xs transition-all ${frameTextUppercase ? AC.border + ' ' + AC.bg : 'border-border hover:bg-muted/50'}`}>
                AB
              </button>
            </div>

            {/* Size multiplier */}
            <div>
              <SectionLabel>Text Size ({frameTextSize.toFixed(2)}×)</SectionLabel>
              <Slider value={[frameTextSize]} min={0.3} max={1.5} step={0.05} onValueChange={([v]) => setFrameTextSize(v)} />
            </div>

            {/* Letter spacing */}
            <div>
              <SectionLabel>Letter Spacing ({frameTextLetterSpacing.toFixed(1)}px)</SectionLabel>
              <Slider value={[frameTextLetterSpacing]} min={-2} max={10} step={0.5} onValueChange={([v]) => setFrameTextLetterSpacing(v)} />
            </div>

            {/* Position selector */}
            <div>
              <SectionLabel>Text Position</SectionLabel>
              <div className="grid grid-cols-5 gap-1">
                {(['top', 'bottom', 'left', 'right', 'center'] as const).map((pos) => (
                  <button key={pos} type="button" onClick={() => setFrameTextPosition(pos)}
                    className={`h-8 rounded-md border-2 text-[9px] font-medium capitalize transition-all ${frameTextPosition === pos ? AC.border + ' ' + AC.bg : 'border-border hover:bg-muted/50'}`}>
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            {/* Curve toggle + arc */}
            <div className="rounded-md border border-border/60 p-2 space-y-2">
              <div className="flex items-center justify-between">
                <SectionLabel icon={<Spline className="h-3 w-3 text-indigo-500" />}>Curved Text (arc)</SectionLabel>
                <Switch checked={frameTextCurve} onCheckedChange={setFrameTextCurve} />
              </div>
              <p className="text-[9px] text-muted-foreground leading-relaxed">
                {frameTextCurve
                  ? 'Text follows a circular arc. Adjust the arc degrees below.'
                  : 'Text is straight. Enable to curve along an arc (great for circular/badge frames).'}
              </p>
              {frameTextCurve && (
                <div>
                  <SectionLabel>Arc Degrees ({frameTextArc}°)</SectionLabel>
                  <Slider value={[frameTextArc]} min={80} max={360} step={10} onValueChange={([v]) => setFrameTextArc(v)} />
                </div>
              )}
            </div>
          </div>

          <div>
            <SectionLabel>Padding ({framePadding}px)</SectionLabel>
            <Slider value={[framePadding]} min={4} max={32} step={2} onValueChange={([v]) => setFramePadding(v)} />
          </div>
          <div>
            <SectionLabel>Border Width ({frameBorderWidth}px)</SectionLabel>
            <Slider value={[frameBorderWidth]} min={1} max={8} step={1} onValueChange={([v]) => setFrameBorderWidth(v)} />
          </div>
          <div>
            <SectionLabel>Corner Radius ({frameCornerRadius}px)</SectionLabel>
            <Slider value={[frameCornerRadius]} min={0} max={30} step={2} onValueChange={([v]) => setFrameCornerRadius(v)} />
          </div>
        </>
      )}
    </motion.div>
  );

  const renderShadowTab = () => (
    <motion.div key="shadow-fx" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={<Sun className="h-3 w-3 text-indigo-500" />}>Drop Shadow</SectionLabel>
        <Switch checked={shadowEnabled} onCheckedChange={setShadowEnabled} />
      </div>
      {shadowEnabled && (
        <>
          <div>
            <SectionLabel>Shadow Color</SectionLabel>
            <input type="color" value={shadowColor.startsWith('rgba') ? '#000000' : shadowColor}
              onChange={(e) => setShadowColor(e.target.value)}
              className="h-8 w-10 rounded border border-border cursor-pointer" />
          </div>
          <div>
            <SectionLabel>Blur ({shadowBlur}px)</SectionLabel>
            <Slider value={[shadowBlur]} min={0} max={40} step={1} onValueChange={([v]) => setShadowBlur(v)} />
          </div>
          <div>
            <SectionLabel>Offset X ({shadowOffsetX}px)</SectionLabel>
            <Slider value={[shadowOffsetX]} min={-20} max={20} step={1} onValueChange={([v]) => setShadowOffsetX(v)} />
          </div>
          <div>
            <SectionLabel>Offset Y ({shadowOffsetY}px)</SectionLabel>
            <Slider value={[shadowOffsetY]} min={-20} max={20} step={1} onValueChange={([v]) => setShadowOffsetY(v)} />
          </div>
        </>
      )}
      <div className="border-t border-border/50 pt-4">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel>Emboss Effect</SectionLabel>
          <Switch checked={embossEnabled} onCheckedChange={setEmbossEnabled} />
        </div>
        {embossEnabled && (
          <div>
            <SectionLabel>Depth ({embossDepth})</SectionLabel>
            <Slider value={[embossDepth]} min={1} max={5} step={1} onValueChange={([v]) => setEmbossDepth(v)} />
          </div>
        )}
      </div>
      <div className="border-t border-border/50 pt-4">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel>Noise/Grain Effect</SectionLabel>
          <Switch checked={noiseEnabled} onCheckedChange={setNoiseEnabled} />
        </div>
        {noiseEnabled && (
          <div>
            <SectionLabel>Intensity ({noiseIntensity.toFixed(2)})</SectionLabel>
            <Slider value={[noiseIntensity]} min={0.01} max={0.2} step={0.01} onValueChange={([v]) => setNoiseIntensity(v)} />
          </div>
        )}
      </div>
    </motion.div>
  );

  const renderGlowTab = () => (
    <motion.div key="glow-fx" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={<Sparkles className="h-3 w-3 text-indigo-500" />}>Glow Effect</SectionLabel>
        <Switch checked={glowEnabled} onCheckedChange={setGlowEnabled} />
      </div>
      {glowEnabled && (
        <>
          <div>
            <SectionLabel>Glow Color</SectionLabel>
            <input type="color" value={glowColor} onChange={(e) => setGlowColor(e.target.value)}
              className="h-8 w-10 rounded border border-border cursor-pointer" />
          </div>
          <div>
            <SectionLabel>Intensity ({glowIntensity}px)</SectionLabel>
            <Slider value={[glowIntensity]} min={2} max={40} step={1} onValueChange={([v]) => setGlowIntensity(v)} />
          </div>
          <div>
            <SectionLabel>Spread ({glowSpread}px)</SectionLabel>
            <Slider value={[glowSpread]} min={1} max={15} step={1} onValueChange={([v]) => setGlowSpread(v)} />
          </div>
        </>
      )}
    </motion.div>
  );

  const renderTemplatesTab = () => (
    <motion.div key="templates" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <SectionLabel icon={<Crown className="h-3 w-3 text-indigo-500" />}>Style Templates (30 presets)</SectionLabel>
        <div className="grid grid-cols-5 gap-1.5">
          {STYLE_TEMPLATES.map((tmpl) => {
            const isActive = activeTemplate === tmpl.key;
            return (
              <button key={tmpl.key} type="button" aria-pressed={isActive}
                onClick={() => handleApplyTemplate(tmpl.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-lg border-2 transition-all duration-150 min-h-[52px] ${
                  isActive ? `${AC.border} ${AC.bg} shadow-sm` : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}>
                <span className="text-[13px] leading-none">{tmpl.emoji}</span>
                <span className={`text-[8px] font-semibold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>
                  {tmpl.label}
                </span>
                <span className={`text-[7px] leading-tight ${isActive ? AC.textSub : 'text-muted-foreground'}`}>
                  {tmpl.desc}
                </span>
              </button>
            );
          })}
        </div>
        {activeTemplate && (
          <div className="mt-2 flex items-center gap-2">
            <Badge variant="secondary" className="text-[10px] gap-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 border-0">
              <Sparkles className="h-2.5 w-2.5" />
              {activeTemplate.charAt(0).toUpperCase() + activeTemplate.slice(1)}
            </Badge>
            <button type="button" onClick={() => setActiveTemplate(null)}
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
              Clear
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );

  // ─── Scan Assurance Tab ─────────────────────────────────────────────────────

  const renderScanAssureTab = () => (
    <motion.div key="scan-assure" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      {/* Scannability Score Display */}
      <div className="rounded-lg border border-border p-4 text-center">
        <div className="text-4xl font-bold" style={{ color: scannabilityScore >= 90 ? '#10b981' : scannabilityScore >= 70 ? '#f59e0b' : '#ef4444' }}>
          {scannabilityScore}%
        </div>
        <div className="text-sm text-muted-foreground">Scannability Score</div>
        <div className="text-xs mt-1">
          {scannabilityScore >= 90 ? '✓ Your QR scans reliably' :
           scannabilityScore >= 70 ? '⚠ May not scan in all conditions' :
           '✗ High risk of scan failure'}
        </div>
      </div>

      {/* Warnings */}
      {scannabilityResult?.warnings && scannabilityResult.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-3">
          <SectionLabel>Warnings</SectionLabel>
          {scannabilityResult.warnings.map((w, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-3 w-3 shrink-0" /> {w}
            </div>
          ))}
        </div>
      )}

      {/* Tips for better scannability */}
      <div className="rounded-lg border border-border p-3">
        <SectionLabel>Tips</SectionLabel>
        <ul className="space-y-1 text-[10px] text-muted-foreground">
          <li>• Use ECC Level H with logos and custom styles</li>
          <li>• Keep logo under 20% of QR area</li>
          <li>• Ensure high contrast between dots and background</li>
          <li>• Avoid overly complex dot patterns for small prints</li>
          <li>• Test on multiple devices before bulk printing</li>
        </ul>
      </div>
    </motion.div>
  );

  // ─── Animate Tab ────────────────────────────────────────────────────────────

  const renderAnimateTab = () => (
    <motion.div key="animate" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950/20 p-3 mb-2">
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          <Zap className="h-3.5 w-3.5" /> Animated QR Export
        </div>
        <p className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-1">
          Create animated GIFs with gradient rotation, glow pulse, or logo bounce
        </p>
      </div>

      {/* Animation Toggles */}
      <div>
        <SectionLabel>Animation Effects</SectionLabel>
        <div className="space-y-2">
          {[
            { key: 'animateGradientRotation', label: 'Gradient Rotation', desc: 'Rotates gradient angle 360°', enabled: animateGradientRotation, setter: setAnimateGradientRotation },
            { key: 'animateGlowPulse', label: 'Glow Pulse', desc: 'Oscillates glow intensity', enabled: animateGlowPulse, setter: setAnimateGlowPulse },
            { key: 'animateLogoBounce', label: 'Logo Bounce', desc: 'Logo floats up/down', enabled: animateLogoBounce, setter: setAnimateLogoBounce },
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between rounded-lg border border-border p-2">
              <div>
                <div className="text-xs font-medium">{item.label}</div>
                <div className="text-[9px] text-muted-foreground">{item.desc}</div>
              </div>
              <Switch checked={item.enabled} onCheckedChange={item.setter} />
            </div>
          ))}
        </div>
      </div>

      {/* Speed & Frames */}
      <div>
        <SectionLabel>Speed</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[animateSpeed]} min={1} max={5} step={1} onValueChange={([v]) => setAnimateSpeed(v)} className="flex-1" />
          <span className="text-[10px] font-mono">{animateSpeed === 1 ? 'Slow' : animateSpeed === 3 ? 'Med' : 'Fast'}</span>
        </div>
      </div>
      <div>
        <SectionLabel>Frames</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[animateFrames]} min={10} max={60} step={5} onValueChange={([v]) => setAnimateFrames(v)} className="flex-1" />
          <span className="text-[10px] font-mono">{animateFrames} frames</span>
        </div>
      </div>

      {/* Generate GIF Button */}
      <Button
        onClick={handleGenerateGIF}
        disabled={animateGenerating || !qrGenerated || (!animateGradientRotation && !animateGlowPulse && !animateLogoBounce)}
        className="w-full gap-2"
      >
        {animateGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
        {animateGenerating ? 'Generating GIF...' : 'Generate Animated GIF'}
      </Button>
    </motion.div>
  );

  // ─── Print Pro Tab ──────────────────────────────────────────────────────────

  const renderPrintProTab = () => (
    <motion.div key="print-pro" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="rounded-lg border border-border p-3 mb-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Printer className="h-3.5 w-3.5" /> Professional Print Settings
        </div>
        <p className="text-[10px] text-muted-foreground mt-1">
          For billboards, packaging, glass etching, and professional printing
        </p>
      </div>

      {/* Bleed & Crop Marks */}
      <div>
        <SectionLabel>Bleed & Trim</SectionLabel>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div><span className="text-xs font-medium">3mm Bleed</span><span className="text-[9px] text-muted-foreground ml-1">(for print houses)</span></div>
            <Switch checked={printBleedEnabled} onCheckedChange={setPrintBleedEnabled} />
          </div>
          {printBleedEnabled && (
            <div className="flex items-center gap-3">
              <Slider value={[printBleedSize]} min={1} max={10} step={1} onValueChange={([v]) => setPrintBleedSize(v)} className="flex-1" />
              <span className="text-[10px] font-mono">{printBleedSize}mm</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Crop Marks</span>
            <Switch checked={printCropMarks} onCheckedChange={setPrintCropMarks} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Safe Zone Overlay</span>
            <Switch checked={printSafeZone} onCheckedChange={setPrintSafeZone} />
          </div>
        </div>
      </div>

      {/* Color Profile */}
      <div>
        <SectionLabel>Color Profile</SectionLabel>
        <div className="flex gap-2">
          {(['rgb', 'cmyk'] as const).map(profile => (
            <button key={profile} onClick={() => setPrintColorProfile(profile)}
              className={`flex-1 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                printColorProfile === profile ? AC.active : 'border-border hover:bg-muted/50'
              }`}>
              {profile === 'rgb' ? '🖥 RGB (Screen)' : '🖨 CMYK (Print)'}
            </button>
          ))}
        </div>
        {printCmykWarning && (
          <div className="flex items-center gap-2 mt-2 text-[10px] text-amber-600">
            <AlertTriangle className="h-3 w-3" /> Neon colors won&apos;t print accurately in CMYK
          </div>
        )}
      </div>

      {/* White Ink Control */}
      <div>
        <SectionLabel>White Ink Underlay</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[printWhiteInkOpacity]} min={0} max={1} step={0.05} onValueChange={([v]) => setPrintWhiteInkOpacity(v)} className="flex-1" />
          <span className="text-[10px] font-mono">{Math.round(printWhiteInkOpacity * 100)}%</span>
        </div>
        <p className="text-[9px] text-muted-foreground mt-1">For transparent stickers on glass/windows</p>
      </div>

      {/* Emboss Preview */}
      <div>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-medium">Emboss/Deboss Preview</span>
            <p className="text-[9px] text-muted-foreground">Simulates engraving on wood/metal</p>
          </div>
          <Switch checked={printEmbossPreview} onCheckedChange={setPrintEmbossPreview} />
        </div>
      </div>

      {/* Print-Ready Download */}
      <Button onClick={handleDownloadPrintReady} disabled={!qrGenerated} className="w-full gap-2">
        <Printer className="h-4 w-4" /> Download Print-Ready PNG
      </Button>
    </motion.div>
  );

  // ─── Export Pro Tab ─────────────────────────────────────────────────────────

  const renderExportProTab = () => (
    <motion.div key="export-pro" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="rounded-lg border border-border p-3 mb-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <FileOutput className="h-3.5 w-3.5" /> Advanced Export Settings
        </div>
      </div>

      {/* Scale */}
      <div>
        <SectionLabel>Resolution Scale</SectionLabel>
        <div className="grid grid-cols-5 gap-1">
          {[1, 2, 4, 6, 8, 10].map(s => (
            <button key={s} onClick={() => setExportScale(s)}
              className={`py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                exportScale === s ? AC.active : 'border-border hover:bg-muted/50'
              }`}>
              {s}x
            </button>
          ))}
        </div>
        <p className="text-[9px] text-muted-foreground mt-1">
          Output: {(downloadSize * exportScale).toLocaleString()}×{(downloadSize * exportScale).toLocaleString()}px
        </p>
      </div>

      {/* DPI Presets */}
      <div>
        <SectionLabel>DPI (Print Density)</SectionLabel>
        <div className="flex gap-2">
          {[
            { value: 72, label: '72', desc: 'Web' },
            { value: 150, label: '150', desc: 'Draft' },
            { value: 300, label: '300', desc: 'Print ★' },
            { value: 600, label: '600', desc: 'Pro' },
          ].map(preset => (
            <button key={preset.value} onClick={() => setExportDPI(preset.value)}
              className={`flex-1 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                exportDPI === preset.value ? AC.active : 'border-border hover:bg-muted/50'
              }`}>
              <div>{preset.label}</div>
              <div className="text-[8px] text-muted-foreground">{preset.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Transparent BG */}
      <div className="flex items-center justify-between">
        <div><span className="text-xs font-medium">Transparent Background</span><p className="text-[9px] text-muted-foreground">For stickers/overlays</p></div>
        <Switch checked={exportTransparentBg} onCheckedChange={setExportTransparentBg} />
      </div>

      {/* Anti-aliasing */}
      <div className="flex items-center justify-between">
        <div><span className="text-xs font-medium">Anti-Aliasing</span><p className="text-[9px] text-muted-foreground">Smooth (on) vs Crisp pixels (off)</p></div>
        <Switch checked={exportAntiAlias} onCheckedChange={setExportAntiAlias} />
      </div>

      {/* SVG Export */}
      <div>
        <SectionLabel>Vector Export (SVG)</SectionLabel>
        <Button onClick={handleDownloadSVG} variant="outline" className="w-full gap-2" disabled={!qrGenerated}>
          <FileCode2 className="h-4 w-4" /> Download SVG (Infinite Quality)
        </Button>
        <p className="text-[9px] text-muted-foreground mt-1">
          Opens in Illustrator/Figma at any size with zero quality loss
        </p>
      </div>

      {/* Share Link */}
      <div>
        <SectionLabel>Share Design Link</SectionLabel>
        <div className="flex gap-2">
          <Input value={shareLink} readOnly className="text-[10px] font-mono flex-1" />
          <Button onClick={handleCopyShareLink} size="sm" variant="outline"><Copy className="h-3 w-3" /></Button>
        </div>
        <p className="text-[9px] text-muted-foreground mt-1">
          Compressed URL that restores your exact design
        </p>
      </div>
    </motion.div>
  );

  // ─── Shortcuts Tab ──────────────────────────────────────────────────────────

  const renderShortcutsTab = () => (
    <motion.div key="shortcuts" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="rounded-lg border border-border p-3 mb-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Monitor className="h-3.5 w-3.5" /> Keyboard Shortcuts
        </div>
      </div>

      {/* Enable/Disable */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium">Enable Shortcuts</span>
        <Switch checked={shortcutsEnabled} onCheckedChange={setShortcutsEnabled} />
      </div>

      {/* Shortcuts List */}
      <div className="space-y-2">
        {[
          { keys: 'Ctrl+Z', action: 'Undo' },
          { keys: 'Ctrl+Y', action: 'Redo' },
          { keys: '1', action: 'Dots tab' },
          { keys: '2', action: 'Eyes tab' },
          { keys: '3', action: 'Colors tab' },
          { keys: '4', action: 'Gradient tab' },
          { keys: '5', action: 'Logo tab' },
          { keys: '6', action: 'Frame tab' },
          { keys: '7', action: 'Shadow tab' },
          { keys: '8', action: 'Glow tab' },
          { keys: '9', action: 'Templates tab' },
          { keys: 'E', action: 'Download/Export' },
          { keys: 'S', action: 'Save to History' },
          { keys: 'Ctrl+C', action: 'Copy Style' },
          { keys: 'Ctrl+V', action: 'Paste Style' },
        ].map(shortcut => (
          <div key={shortcut.keys} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{shortcut.action}</span>
            <kbd className="px-2 py-0.5 rounded bg-muted text-[10px] font-mono border border-border">{shortcut.keys}</kbd>
          </div>
        ))}
      </div>

      {/* Copy/Paste Style */}
      <div className="mt-4 flex gap-2">
        <Button onClick={copyStyle} variant="outline" size="sm" className="flex-1 gap-1.5" disabled={!canUndo()}>
          <Copy className="h-3 w-3" /> Copy Style
        </Button>
        <Button onClick={pasteStyle} variant="outline" size="sm" className="flex-1 gap-1.5" disabled={!copiedStyle}>
          <Clipboard className="h-3 w-3" /> Paste Style
        </Button>
      </div>

      {/* Undo/Redo buttons */}
      <div className="mt-2 flex gap-2">
        <Button onClick={() => { pushUndo(); undo(); }} variant="outline" size="sm" className="flex-1 gap-1.5" disabled={!canUndo()}>
          <Undo2 className="h-3 w-3" /> Undo
        </Button>
        <Button onClick={() => redo()} variant="outline" size="sm" className="flex-1 gap-1.5" disabled={!canRedo()}>
          <Redo2 className="h-3 w-3" /> Redo
        </Button>
      </div>
    </motion.div>
  );

  const tabRenderers: Record<TabKey, () => React.ReactNode> = {
    'dots': renderDotsTab,
    'finder': renderFinderTab,
    'colors': renderColorsTab,
    'gradient': renderGradientTab,
    'logo': renderLogoTab,
    'frame': renderFrameTab,
    'shadow-fx': renderShadowTab,
    'glow-fx': renderGlowTab,
    'templates': renderTemplatesTab,
    'scan-assure': renderScanAssureTab,
    'animate': renderAnimateTab,
    'print-pro': renderPrintProTab,
    'export-pro': renderExportProTab,
    'shortcuts': renderShortcutsTab,
  };

  // ─── Main Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={goBack} className="gap-1.5 text-muted-foreground hover:text-foreground h-8 px-2">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Button>
          <div className="h-4 w-px bg-border" />
          <h2 className="text-sm font-semibold text-foreground">Customize & Download</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={resetAll} className="gap-1.5 text-muted-foreground hover:text-red-500 h-8 px-2">
          <RotateCcw className="h-3 w-3" /> Reset All
        </Button>
      </div>

      {/* 15-Tab Customization Panel */}
      <div className="rounded-xl border border-border bg-card">
        {/* Tab bar */}
        <div className="flex overflow-x-auto border-b border-border px-1 pt-1 gap-0 scrollbar-none flex-nowrap">
          {TAB_CONFIG.map((tab) => {
            const isActive = customizeTab === tab.key;
            return (
              <button key={tab.key} type="button"
                onClick={() => setCustomizeTab(tab.key)}
                className={`flex items-center gap-1 px-2.5 py-2 text-[10px] font-medium rounded-t-lg transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-b-2 border-indigo-500'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}>
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="p-4 min-h-[300px] max-h-[500px] overflow-y-auto scroll-smooth">
          <AnimatePresence mode="wait">
            {tabRenderers[customizeTab]?.()}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
