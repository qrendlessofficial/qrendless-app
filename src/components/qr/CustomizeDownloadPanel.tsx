'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCustomizeStore } from '@/lib/customize-store';
import { useShallow } from 'zustand/react/shallow';
import type { CustomizeTab, DotStyle, DotArrangement, FinderStyle, FinderInnerStyle, FrameStyle, LogoBgShape } from '@/lib/customize-store';
import { useCustomOptions } from '@/lib/use-custom-options';
import { getTypeById } from '@/lib/qr-types';
import {
  generateCustomQR,
} from '@/lib/qr-custom-renderer';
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
  Copy, Printer, QrCode,
  Palette, Loader2, ArrowLeft, Trash2, Droplets,
  ImagePlus, Square, Circle, Diamond, Hexagon, Frame, Sparkles, Sun,
  Layers, Upload, RotateCcw, Type, MoveHorizontal, MoveVertical,
  ScanLine, Eye, Grid3X3, Star, Triangle, Heart, Cross,
  Leaf, ArrowUpRight, Droplet, Clover, Octagon, Pentagon,
  Flower2, Settings, Flame, Waves, Gamepad2, Shield, Bug,
  SquareDot, CircleDot, Aperture, Atom, Snowflake, PaletteIcon,
  Monitor, Moon, CloudRain, TreePine, Candy, Cpu, Building2,
  Gem, Palette as Palette2, Mountain, WavesIcon, Coffee, Brush,
  Boxes, LayoutGrid, Scan, ScanLineIcon, CircleIcon, Target,
  HexagonIcon, DiamondIcon, StarIcon, PentagonIcon, ArrowRight,
  Minus, Plus, ToggleLeft, ToggleRight, Check, X,
  Undo2, Redo2, Clipboard, FileOutput, AlertTriangle,
  Spline, Download,
} from 'lucide-react';
import { calculateScanDistance } from '@/lib/qr-visual-utils';
import { QR_FRAME_TEMPLATES, FRAME_FONTS, resolveFontFamily, framePreviewHtml } from '@/lib/qr-frame-templates';
import { LOGO_PRESETS, LOGO_PRESET_CATEGORIES, svgToDataUrl, textToLogoDataUrl, LOGO_TEXT_FONTS, LOGO_TEXT_FONT_CATEGORIES, getLogoTextFont, preloadLogoFont, GRADIENT_PRESETS, loadCustomFont, parseCustomFontInput, sanitizeFontFamilyName, validateCssColor, isValidCssColor, colorToHex } from '@/lib/logo-presets';
import type { LogoPresetCategory, LogoTextFontCategory, TextGradientType, TextGradientStop } from '@/lib/logo-presets';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { dotPreviewSvg, finderPreviewSvg, finderInnerPreviewSvg } from '@/lib/qr-preview-svg';

// ─── 67 Premium Dot Styles (8 curated categories: 37 originals + 24 new + 6 latest) ──
// Every style below is verified to scan on phones. Selecting any non-classic
// style auto-boosts EC to 30% (H).

type DotStyleItem = { key: DotStyle; label: string; icon: string; previewSvg: string };

const DOT_STYLE_CATEGORIES: { title: string; hint: string; styles: DotStyleItem[] }[] = [
  {
    title: 'Latest Patterns',
    hint: 'New from SVG references',
    styles: [
      { key: 'l-corner', label: 'L Corner', icon: 'L', previewSvg: dotPreviewSvg('l-corner') },
      { key: 'gapped-square', label: 'Gapped Sq', icon: '▣', previewSvg: dotPreviewSvg('gapped-square') },
      { key: 'maze', label: 'Maze', icon: '🔀', previewSvg: dotPreviewSvg('maze') },
      { key: 'rounded-block', label: 'Rnd Block', icon: '⬓', previewSvg: dotPreviewSvg('rounded-block') },
      { key: 'checkerboard', label: 'Checker', icon: '▦', previewSvg: dotPreviewSvg('checkerboard') },
      { key: 'soft-square', label: 'Soft Sq', icon: '⬜', previewSvg: dotPreviewSvg('soft-square') },
    ],
  },
  {
    title: 'The Classics',
    hint: 'Scan-perfect essentials',
    styles: [
      { key: 'square', label: 'Square', icon: '⬛', previewSvg: dotPreviewSvg('square') },
      { key: 'rounded', label: 'Rounded', icon: '🔲', previewSvg: dotPreviewSvg('rounded') },
      { key: 'circle', label: 'Circle', icon: '⚫', previewSvg: dotPreviewSvg('circle') },
      { key: 'dot', label: 'Dot', icon: '•', previewSvg: dotPreviewSvg('dot') },
    ],
  },
  {
    title: 'Outlines',
    hint: 'Modern & elegant',
    styles: [
      { key: 'square-outline', label: 'Sq Outline', icon: '◻', previewSvg: dotPreviewSvg('square-outline') },
      { key: 'circle-outline', label: 'Cir Outline', icon: '○', previewSvg: dotPreviewSvg('circle-outline') },
      { key: 'diamond-outline', label: 'Dia Outline', icon: '◇', previewSvg: dotPreviewSvg('diamond-outline') },
      { key: 'star-outline', label: 'Star Out', icon: '☆', previewSvg: dotPreviewSvg('star-outline') },
      { key: 'triangle-outline', label: 'Tri Out', icon: '△', previewSvg: dotPreviewSvg('triangle-outline') },
      { key: 'rhombus-outline', label: 'Rho Out', icon: '◇', previewSvg: dotPreviewSvg('rhombus-outline') },
      { key: 'arrow-outline', label: 'Arrow Out', icon: '⇧', previewSvg: dotPreviewSvg('arrow-outline') },
      { key: 'cube-outline', label: 'Cube Out', icon: '⬓', previewSvg: dotPreviewSvg('cube-outline') },
    ],
  },
  {
    title: 'Soft & Fluid',
    hint: 'High-end feel',
    styles: [
      { key: 'drop', label: 'Drop', icon: '💧', previewSvg: dotPreviewSvg('drop') },
      { key: 'capsule', label: 'Capsule', icon: '💊', previewSvg: dotPreviewSvg('capsule') },
      { key: 'rounded-extra', label: 'Extra Rnd', icon: '💊', previewSvg: dotPreviewSvg('rounded-extra') },
      { key: 'bubble', label: 'Bubble', icon: '🫧', previewSvg: dotPreviewSvg('bubble') },
      { key: 'squircle', label: 'Squircle', icon: '⬜', previewSvg: dotPreviewSvg('squircle') },
      { key: 'wave', label: 'Wave', icon: '🌊', previewSvg: dotPreviewSvg('wave') },
      { key: 'leaf', label: 'Leaf', icon: '🍃', previewSvg: dotPreviewSvg('leaf') },
      { key: 'blob', label: 'Blob', icon: '🫧', previewSvg: dotPreviewSvg('blob') },
      { key: 'ribbon', label: 'Ribbon', icon: '🎀', previewSvg: dotPreviewSvg('ribbon') },
      { key: 'sparkle', label: 'Sparkle', icon: '✦', previewSvg: dotPreviewSvg('sparkle') },
      { key: 'petal', label: 'Petal', icon: '🌸', previewSvg: dotPreviewSvg('petal') },
      { key: 'lotus', label: 'Lotus', icon: '🪷', previewSvg: dotPreviewSvg('lotus') },
    ],
  },
  {
    title: 'Geometric & Tech',
    hint: 'Great for tech brands',
    styles: [
      { key: 'diamond', label: 'Diamond', icon: '🔷', previewSvg: dotPreviewSvg('diamond') },
      { key: 'hexagon', label: 'Hexagon', icon: '⬡', previewSvg: dotPreviewSvg('hexagon') },
      { key: 'hexagon-outline', label: 'Hex Out', icon: '⬡', previewSvg: dotPreviewSvg('hexagon-outline') },
      { key: 'hex-dot', label: 'Hex Dot', icon: '⬢', previewSvg: dotPreviewSvg('hex-dot') },
      { key: 'honeycomb', label: 'Honeycomb', icon: '🍯', previewSvg: dotPreviewSvg('honeycomb') },
      { key: 'pentagon', label: 'Pentagon', icon: '⬠', previewSvg: dotPreviewSvg('pentagon') },
      { key: 'octagon', label: 'Octagon', icon: '🛑', previewSvg: dotPreviewSvg('octagon') },
      { key: 'parallelogram', label: 'Parallel', icon: '▱', previewSvg: dotPreviewSvg('parallelogram') },
      { key: 'pixel', label: 'Pixel', icon: '⊞', previewSvg: dotPreviewSvg('pixel') },
      { key: 'pill-h', label: 'Pill H', icon: '━', previewSvg: dotPreviewSvg('pill-h') },
      { key: 'rhombus', label: 'Rhombus', icon: '◈', previewSvg: dotPreviewSvg('rhombus') },
      { key: 'triangle', label: 'Triangle', icon: '▲', previewSvg: dotPreviewSvg('triangle') },
      { key: 'cube', label: 'Cube', icon: '⬒', previewSvg: dotPreviewSvg('cube') },
      { key: 'circuit', label: 'Circuit', icon: '🔌', previewSvg: dotPreviewSvg('circuit') },
      { key: 'network', label: 'Network', icon: '🕸', previewSvg: dotPreviewSvg('network') },
      { key: 'node', label: 'Node', icon: '⬤', previewSvg: dotPreviewSvg('node') },
    ],
  },
  {
    title: 'Stars, Crosses & Symbols',
    hint: 'Bold iconic shapes',
    styles: [
      { key: 'star', label: 'Star', icon: '★', previewSvg: dotPreviewSvg('star') },
      { key: 'cross', label: 'Cross', icon: '✚', previewSvg: dotPreviewSvg('cross') },
      { key: 'plus', label: 'Plus', icon: '➕', previewSvg: dotPreviewSvg('plus') },
      { key: 'x', label: 'X', icon: '✕', previewSvg: dotPreviewSvg('x') },
      { key: 'arrow', label: 'Arrow', icon: '⬆', previewSvg: dotPreviewSvg('arrow') },
      { key: 'gem', label: 'Gem', icon: '💎', previewSvg: dotPreviewSvg('gem') },
    ],
  },
  {
    title: 'Marketing & Niche',
    hint: 'Perfect for specific brands',
    styles: [
      { key: 'heart', label: 'Heart', icon: '❤', previewSvg: dotPreviewSvg('heart') },
      { key: 'heart-outline', label: 'Heart Out', icon: '♡', previewSvg: dotPreviewSvg('heart-outline') },
      { key: 'flower', label: 'Flower', icon: '🌸', previewSvg: dotPreviewSvg('flower') },
      { key: 'pin', label: 'Pin', icon: '📍', previewSvg: dotPreviewSvg('pin') },
      { key: 'crescent', label: 'Crescent', icon: '🌙', previewSvg: dotPreviewSvg('crescent') },
      { key: 'gear', label: 'Gear', icon: '⚙', previewSvg: dotPreviewSvg('gear') },
      { key: 'crystal', label: 'Crystal', icon: '💎', previewSvg: dotPreviewSvg('crystal') },
      { key: 'shield-mini', label: 'Shield', icon: '🛡', previewSvg: dotPreviewSvg('shield-mini') },
      { key: 'dot-tail', label: 'Dot Tail', icon: '◉', previewSvg: dotPreviewSvg('dot-tail') },
      { key: 'ring-dot', label: 'Ring Dot', icon: '⊙', previewSvg: dotPreviewSvg('ring-dot') },
      { key: 'dots-grid', label: 'Dots Grid', icon: '⋯', previewSvg: dotPreviewSvg('dots-grid') },
      { key: 'semicircle', label: 'Semi', icon: '◐', previewSvg: dotPreviewSvg('semicircle') },
      { key: 'arc', label: 'Arc', icon: '╮', previewSvg: dotPreviewSvg('arc') },
      { key: 'mixed-dot', label: 'Mixed', icon: '⏺▬', previewSvg: dotPreviewSvg('mixed-dot') },
      { key: 'lego', label: 'Lego', icon: '🧱', previewSvg: dotPreviewSvg('lego') },
    ],
  },
];

// ─── 40 Premium Outer-Eye Ring Styles ───────────────────────────────────
// Curated: ONLY true outer-eye RING shapes. No inner-eye-style shapes mixed in.
// (Decorative/inner-looking styles — dot, star→star, dots→square, arrow, mini-dots,
//  gem/crystal/orbit/ribbon/pill/beveled, trapezoid, bars-v/h, dotted-square — removed.)

const FINDER_STYLES: { key: FinderStyle; label: string; icon: string; previewSvg: string }[] = [
  // ── Classic rings (clean, scan-safe) ──
  { key: 'square', label: 'Square', icon: '⬛', previewSvg: finderPreviewSvg('square') },
  { key: 'rounded', label: 'Rounded', icon: '🔲', previewSvg: finderPreviewSvg('rounded') },
  { key: 'circle', label: 'Circle', icon: '⚫', previewSvg: finderPreviewSvg('circle') },
  { key: 'leaf', label: 'Leaf', icon: '🍃', previewSvg: finderPreviewSvg('leaf') },
  { key: 'diamond', label: 'Diamond', icon: '🔷', previewSvg: finderPreviewSvg('diamond') },
  { key: 'star', label: 'Star', icon: '⭐', previewSvg: finderPreviewSvg('star') },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡', previewSvg: finderPreviewSvg('hexagon') },
  { key: 'octagon', label: 'Octagon', icon: '⬠', previewSvg: finderPreviewSvg('octagon') },
  { key: 'pentagon', label: 'Pentagon', icon: '⬠', previewSvg: finderPreviewSvg('pentagon') },
  { key: 'corner-cut', label: 'Corner Cut', icon: '⬔', previewSvg: finderPreviewSvg('corner-cut') },
  // ── Hybrid outer→inner ring combos ──
  { key: 'square-circle', label: 'Square→Circle', icon: '⬛○', previewSvg: finderPreviewSvg('square-circle') },
  { key: 'circle-square', label: 'Circle→Square', icon: '○⬛', previewSvg: finderPreviewSvg('circle-square') },
  { key: 'rounded-circle', label: 'Rounded→Circle', icon: '🔲○', previewSvg: finderPreviewSvg('rounded-circle') },
  { key: 'rounded-square', label: 'Rounded→Square', icon: '🔲⬛', previewSvg: finderPreviewSvg('rounded-square') },
  // ── Frame styles (outer ring drawn as a frame) ──
  { key: 'frame-only', label: 'Frame', icon: '⊞', previewSvg: finderPreviewSvg('frame-only') },
  { key: 'line-frame', label: 'Thin Frame', icon: '─', previewSvg: finderPreviewSvg('line-frame') },
  { key: 'bold-frame', label: 'Bold Frame', icon: '━', previewSvg: finderPreviewSvg('bold-frame') },
  { key: 'pixel-frame', label: 'Pixel Frame', icon: '▦', previewSvg: finderPreviewSvg('pixel-frame') },
  { key: 'neon-frame', label: 'Neon Frame', icon: '✨', previewSvg: finderPreviewSvg('neon-frame') },
  { key: 'dashed-frame', label: 'Dashed Frame', icon: '┄', previewSvg: finderPreviewSvg('dashed-frame') },
  // ── Ring & target styles ──
  { key: 'target', label: 'Target', icon: '⊚', previewSvg: finderPreviewSvg('target') },
  { key: 'bullseye', label: 'Bullseye', icon: '🎯', previewSvg: finderPreviewSvg('bullseye') },
  { key: 'dots-ring', label: 'Dots Ring', icon: '◎', previewSvg: finderPreviewSvg('dots-ring') },
  { key: 'square-ring', label: 'Square Ring', icon: '▣', previewSvg: finderPreviewSvg('square-ring') },
  { key: 'diamond-ring', label: 'Diamond Ring', icon: '◈◈', previewSvg: finderPreviewSvg('diamond-ring') },
  { key: 'hexagon-ring', label: 'Hexagon Ring', icon: '⬡⬡', previewSvg: finderPreviewSvg('hexagon-ring') },
  // ── NEW: 14 premium outer-eye styles ──
  { key: 'crown-eye', label: 'Crown', icon: '👑', previewSvg: finderPreviewSvg('crown-eye') },
  { key: 'scallop', label: 'Scallop', icon: '🐚', previewSvg: finderPreviewSvg('scallop') },
  { key: 'gear-eye', label: 'Gear', icon: '⚙', previewSvg: finderPreviewSvg('gear-eye') },
  { key: 'sun-eye', label: 'Sun', icon: '☀', previewSvg: finderPreviewSvg('sun-eye') },
  { key: 'starburst-ring', label: 'Starburst', icon: '✴', previewSvg: finderPreviewSvg('starburst-ring') },
  { key: 'rounded-diamond', label: 'R. Diamond', icon: '◈', previewSvg: finderPreviewSvg('rounded-diamond') },
  { key: 'shield-rounded', label: 'R. Shield', icon: '🛡', previewSvg: finderPreviewSvg('shield-rounded') },
  { key: 'dot-matrix', label: 'Dot Matrix', icon: '⋰', previewSvg: finderPreviewSvg('dot-matrix') },
  { key: 'wave-frame', label: 'Wave', icon: '〰', previewSvg: finderPreviewSvg('wave-frame') },
  { key: 'chevron-eye', label: 'Chevron', icon: '⌃', previewSvg: finderPreviewSvg('chevron-eye') },
  { key: 'star-8-ring', label: 'Star 8', icon: '✳', previewSvg: finderPreviewSvg('star-8-ring') },
  { key: 'drop-eye', label: 'Drop', icon: '💧', previewSvg: finderPreviewSvg('drop-eye') },
  { key: 'cross-rounded', label: 'R. Cross', icon: '✚', previewSvg: finderPreviewSvg('cross-rounded') },
  { key: 'morse-frame', label: 'Morse', icon: '···', previewSvg: finderPreviewSvg('morse-frame') },
];

// ─── 27 Finder Inner Styles ────────────────────────────────────────────────────

const FINDER_INNER_STYLES: { key: FinderInnerStyle; label: string; icon: string; previewSvg: string }[] = [
  // ── Classic inner-eye shapes ──
  { key: 'square', label: 'Square', icon: '⬛', previewSvg: finderInnerPreviewSvg('square') },
  { key: 'circle', label: 'Circle', icon: '⚫', previewSvg: finderInnerPreviewSvg('circle') },
  { key: 'diamond', label: 'Diamond', icon: '🔷', previewSvg: finderInnerPreviewSvg('diamond') },
  { key: 'rounded', label: 'Rounded', icon: '🔲', previewSvg: finderInnerPreviewSvg('rounded') },
  { key: 'dot', label: 'Dot', icon: '•', previewSvg: finderInnerPreviewSvg('dot') },
  { key: 'cross', label: 'Cross', icon: '✚', previewSvg: finderInnerPreviewSvg('cross') },
  { key: 'star', label: 'Star', icon: '⭐', previewSvg: finderInnerPreviewSvg('star') },
  { key: 'heart', label: 'Heart', icon: '❤', previewSvg: finderInnerPreviewSvg('heart') },
  { key: 'hexagon', label: 'Hexagon', icon: '⬡', previewSvg: finderInnerPreviewSvg('hexagon') },
  { key: 'triangle', label: 'Triangle', icon: '🔺', previewSvg: finderInnerPreviewSvg('triangle') },
  { key: 'leaf', label: 'Leaf', icon: '🍃', previewSvg: finderInnerPreviewSvg('leaf') },
  // ── Star variants & geometric ──
  { key: 'star-4', label: 'Star 4', icon: '✦', previewSvg: finderInnerPreviewSvg('star-4') },
  { key: 'star-6', label: 'Star 6', icon: '✶', previewSvg: finderInnerPreviewSvg('star-6') },
  { key: 'squircle', label: 'Squircle', icon: '⬜', previewSvg: finderInnerPreviewSvg('squircle') },
  { key: 'capsule', label: 'Capsule', icon: '💊', previewSvg: finderInnerPreviewSvg('capsule') },
  { key: 'arrow', label: 'Arrow', icon: '▲', previewSvg: finderInnerPreviewSvg('arrow') },
  { key: 'octagon', label: 'Octagon', icon: '🛑', previewSvg: finderInnerPreviewSvg('octagon') },
  { key: 'pentagon', label: 'Pentagon', icon: '⬠', previewSvg: finderInnerPreviewSvg('pentagon') },
  { key: 'trapezoid', label: 'Trapezoid', icon: '⏢', previewSvg: finderInnerPreviewSvg('trapezoid') },
  // ── Hollow / outline shapes ──
  { key: 'hollow-square', label: 'Hollow Square', icon: '⬚', previewSvg: finderInnerPreviewSvg('hollow-square') },
  { key: 'hollow-circle', label: 'Hollow Circle', icon: '◯', previewSvg: finderInnerPreviewSvg('hollow-circle') },
  { key: 'hollow-rounded', label: 'Hollow Rounded', icon: '▢', previewSvg: finderInnerPreviewSvg('hollow-rounded') },
  { key: 'dotted-border', label: 'Dotted Border', icon: '⠁', previewSvg: finderInnerPreviewSvg('dotted-border') },
  // ── Premium inner-eye styles ──
  { key: 'starburst', label: 'Starburst', icon: '☀', previewSvg: finderInnerPreviewSvg('starburst') },
  { key: 'gem', label: 'Gem', icon: '💎', previewSvg: finderInnerPreviewSvg('gem') },
  { key: 'orbit', label: 'Orbit', icon: '🪐', previewSvg: finderInnerPreviewSvg('orbit') },
  { key: 'ring-solid', label: 'Ring', icon: '⭕', previewSvg: finderInnerPreviewSvg('ring-solid') },
];

// ─── Frame Styles (16 Premium Script + 18 Showcase = 34) ──────────────────────
// Two frame categories are exposed in the UI: Premium Script (calligraphy designs)
// and Showcase (designer SVG frames with baked-in CTA text). All other frame
// categories (Modern, Themed, Professional, Luxury, Minimal, Tech, Creative,
// Specialty, Scan Me) and the canvas-drawn Border Shapes have been removed.

const FRAME_CATEGORIES: { label: string; templateIds: string[] }[] = [
  { label: 'Premium Script', templateIds: ['calligraphy-frame', 'arrow-curve-frame', 'postal-letter-frame', 'scratch-doodle-frame', 'shopping-bag-frame', 'bold-scan-frame', 'bottom-script-frame', 'bubble-script-frame', 'bottom-tooltip-script-frame', 'video-script-frame', 'gift-script-frame', 'coffee-script-frame', 'takeaway-delivery-frame', 'chef-script-frame', 'bottom-header-script-frame', 'takeaway-cup-script-frame'] },
  { label: 'Showcase', templateIds: ['showcase-clipboard-frame', 'showcase-phone-frame', 'showcase-tablet-frame', 'showcase-corner-brackets-frame', 'showcase-bracket-pill-frame', 'showcase-tech-badge-frame', 'showcase-gradient-bubble-frame', 'showcase-pay-here-frame', 'showcase-dark-scan-frame', 'showcase-ribbon-banner-frame', 'showcase-nested-square-frame', 'showcase-swallowtail-frame', 'showcase-capsule-frame', 'showcase-arrow-curve-frame', 'showcase-deep-rounded-frame', 'showcase-chevron-pocket-frame', 'showcase-dark-plaque-frame', 'showcase-hand-gesture-frame'] },
  { label: 'Showcase V2', templateIds: ['showcase2-chat-bubble-frame', 'showcase2-phone-chassis-frame', 'showcase2-stadium-split-frame', 'showcase2-phone-fingers-frame', 'showcase2-pointer-bracket-frame', 'showcase2-shield-card-frame', 'showcase2-smartphone-pro-frame', 'showcase2-crosshair-card-frame', 'showcase2-angled-plate-frame', 'showcase2-hangtag-pull-frame', 'showcase2-arch-boutique-frame', 'showcase2-blue-wave-frame', 'showcase2-neon-slate-frame', 'showcase2-insta-gradient-frame', 'showcase2-tap-scan-frame', 'showcase2-organic-fluid-frame', 'showcase2-cyber-hex-frame', 'showcase2-verified-slate-frame', 'showcase2-arch-ribbon-frame', 'showcase2-ticket-play-frame', 'showcase2-dashboard-online-frame'] },
  { label: 'Showcase V3', templateIds: ['showcase3-check-in-frame', 'showcase3-qr-column-frame', 'showcase3-scan-blue-frame', 'showcase3-attention-frame'] },
  { label: 'WiFi Special', templateIds: ['wifi-instant-frame', 'wifi-guest-frame', 'wifi-connect-frame', 'wifi-key-frame', 'wifi-login-frame', 'wifi-access-frame', 'wifi-house-frame'] },
  { label: 'Social Media', templateIds: ['social-facebook-frame', 'social-instagram-frame', 'social-x-frame', 'social-linkedin-frame', 'social-tiktok-frame', 'social-pinterest-frame', 'social-spotify-frame', 'social-medium-frame', 'social-youtube-frame', 'social-reddit-frame'] },
  { label: 'Payment', templateIds: ['payment-paypal-frame', 'payment-bank-transfer-frame', 'payment-apple-frame'] },
];

const FRAME_STYLES = FRAME_CATEGORIES.flatMap(cat => 
  cat.templateIds.map(id => {
    const tpl = QR_FRAME_TEMPLATES.find(t => t.id === id);
    return { key: id as FrameStyle, label: tpl?.name || id, icon: '🖼' };
  })
);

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

// ─── Tab Configuration (9 tabs — Print & Export moved to Download page) ───

const TAB_KEYS = ['dots', 'finder', 'colors', 'logo', 'frame', 'shadow-fx', 'glow-fx', 'scan-assure', 'shortcuts'] as const;
type TabKey = (typeof TAB_KEYS)[number];

const TAB_CONFIG: { key: TabKey; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { key: 'dots', label: 'Dots', shortLabel: 'Dot', icon: <Grid3X3 className="h-3.5 w-3.5" /> },
  { key: 'finder', label: 'Eyes', shortLabel: 'Eye', icon: <Eye className="h-3.5 w-3.5" /> },
  { key: 'colors', label: 'Colors', shortLabel: 'Clr', icon: <Droplets className="h-3.5 w-3.5" /> },
  { key: 'logo', label: 'Logo', shortLabel: 'Logo', icon: <ImagePlus className="h-3.5 w-3.5" /> },
  { key: 'frame', label: 'Frame', shortLabel: 'Frm', icon: <Frame className="h-3.5 w-3.5" /> },
  { key: 'shadow-fx', label: 'Shadow', shortLabel: 'Shd', icon: <Sun className="h-3.5 w-3.5" /> },
  { key: 'glow-fx', label: 'Glow', shortLabel: 'Glow', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { key: 'scan-assure', label: 'Scan', shortLabel: 'Scan', icon: <ScanLine className="h-3.5 w-3.5" /> },
  { key: 'shortcuts', label: 'Keys', shortLabel: 'Key', icon: <Monitor className="h-3.5 w-3.5" /> },
];

// ─── Accent color class helper ──────────────────────────────────────────────────

const AC = {
  border: 'border-primary',
  bg: 'bg-primary/5 dark:bg-primary/10',
  text: 'text-primary dark:text-foreground',
  textSub: 'text-primary dark:text-foreground',
  hover: 'hover:border-primary/30',
  active: 'bg-primary/10 text-primary dark:bg-primary/10 dark:text-foreground',
};

// ─── Dot Color Arrangement options (7 patterns) ────────────────────────────────
// Each grid is a 6×6 matrix of 1|2 values; 1 = color1, 2 = color2.
const DOT_ARRANGEMENT_OPTIONS: { key: DotArrangement; label: string; grid: number[][] }[] = [
  {
    key: 'horizontal', label: 'Horizontal',
    grid: [
      [1,1,1,2,2,2],[1,1,1,2,2,2],[1,1,1,2,2,2],
      [1,1,1,2,2,2],[1,1,1,2,2,2],[1,1,1,2,2,2],
    ],
  },
  {
    key: 'vertical', label: 'Vertical',
    grid: [
      [1,1,1,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1],
      [2,2,2,2,2,2],[2,2,2,2,2,2],[2,2,2,2,2,2],
    ],
  },
  {
    key: 'interlock', label: 'Interlock',
    grid: [
      [1,2,1,2,1,2],[2,1,2,1,2,1],[1,2,1,2,1,2],
      [2,1,2,1,2,1],[1,2,1,2,1,2],[2,1,2,1,2,1],
    ],
  },
  {
    key: 'radial', label: 'Radial',
    grid: [
      [1,2,1,1,2,1],[2,1,2,2,1,2],[1,2,1,1,2,1],
      [1,2,1,1,2,1],[2,1,2,2,1,2],[1,2,1,1,2,1],
    ],
  },
  {
    key: 'tl-br', label: 'TL-BR',
    grid: [
      [1,1,1,1,1,1],[1,1,1,1,1,2],[1,1,1,1,2,2],
      [1,1,1,2,2,2],[1,1,2,2,2,2],[1,2,2,2,2,2],
    ],
  },
  {
    key: 'tr-bl', label: 'TR-BL',
    grid: [
      [1,1,1,1,1,1],[2,1,1,1,1,1],[2,2,1,1,1,1],
      [2,2,2,1,1,1],[2,2,2,2,1,1],[2,2,2,2,2,1],
    ],
  },
  {
    key: 'cross', label: 'Cross',
    grid: [
      [2,1,1,1,1,2],[1,1,1,1,1,1],[1,1,1,1,1,1],
      [1,1,1,1,1,1],[1,1,1,1,1,1],[2,1,1,1,1,2],
    ],
  },
];

// Curated set of 12 scan-safe dot styles offered for the two-style arrangement.
// Each data module is rendered with one of the two picked styles based on its
// position + the chosen pattern — this changes the dot SHAPE pattern, NOT colour.
const ARRANGEMENT_STYLE_OPTIONS: { key: DotStyle; label: string }[] = [
  { key: 'square', label: 'Square' },
  { key: 'rounded', label: 'Rounded' },
  { key: 'circle', label: 'Circle' },
  { key: 'dot', label: 'Dot' },
  { key: 'diamond', label: 'Diamond' },
  { key: 'hexagon', label: 'Hexagon' },
  { key: 'heart', label: 'Heart' },
  { key: 'star', label: 'Star' },
  { key: 'cross', label: 'Cross' },
  { key: 'triangle', label: 'Triangle' },
  { key: 'leaf', label: 'Leaf' },
  { key: 'plus', label: 'Plus' },
];

// Pattern preview: a 6×6 grid where Style-1 positions render as a rounded
// square marker and Style-2 positions render as a circle marker — both in the
// SAME colour. This communicates the arrangement STRUCTURE (which positions get
// which style) without using colour, since the feature is about dot SHAPES.
function arrangementPreviewSvg(grid: number[][]): string {
  const n = grid.length;
  const cell = 24 / n;
  let cells = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const isStyle2 = grid[r][c] === 2;
      const cx = c * cell + cell / 2;
      const cy = r * cell + cell / 2;
      const rad = cell * 0.34;
      if (isStyle2) {
        cells += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${rad.toFixed(2)}" fill="#0f172a"/>`;
      } else {
        const x = cx - rad, y = cy - rad, s = rad * 2, rr = rad * 0.3;
        cells += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${rr.toFixed(2)}" fill="#0f172a"/>`;
      }
    }
  }
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${cells}</svg>`;
}

// Single-shape preview for the Style A / Style B pickers — renders ONE clean
// shape (not a 3×3 dot grid) so the selector stays compact and uncluttered.
function singleShapePreviewSvg(style: DotStyle): string {
  const cx = 12, cy = 12, r = 8;
  const fill = '#0f172a';
  let shape = '';
  switch (style) {
    case 'square':
      shape = `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="${fill}"/>`;
      break;
    case 'rounded':
      shape = `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="${r * 0.35}" fill="${fill}"/>`;
      break;
    case 'circle':
      shape = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
      break;
    case 'dot':
      shape = `<circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="${fill}"/>`;
      break;
    case 'diamond':
      shape = `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${fill}"/>`;
      break;
    case 'hexagon': {
      let pts = '';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        pts += `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)} `;
      }
      shape = `<polygon points="${pts.trim()}" fill="${fill}"/>`;
      break;
    }
    case 'triangle':
      shape = `<polygon points="${cx},${cy - r} ${cx + r * 0.92},${cy + r * 0.8} ${cx - r * 0.92},${cy + r * 0.8}" fill="${fill}"/>`;
      break;
    case 'star': {
      let pts = '';
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts += `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)} `;
      }
      shape = `<polygon points="${pts.trim()}" fill="${fill}"/>`;
      break;
    }
    case 'cross': {
      const a = r * 0.38;
      shape = `<path d="M${cx - a},${cy - r} h${a * 2} v${r - a} h${r - a} v${a * 2} h${-(r - a)} v${r - a} h${-(a * 2)} v${-(r - a)} h${-(r - a)} v${-(a * 2)} h${r - a} z" fill="${fill}"/>`;
      break;
    }
    case 'plus': {
      const a = r * 0.42;
      shape = `<rect x="${cx - a}" y="${cy - r}" width="${a * 2}" height="${r * 2}" fill="${fill}"/><rect x="${cx - r}" y="${cy - a}" width="${r * 2}" height="${a * 2}" fill="${fill}"/>`;
      break;
    }
    case 'heart':
      shape = `<path d="M${cx},${cy + r * 0.85} C${cx - r * 1.3},${cy + r * 0.1} ${cx - r * 0.9},${cy - r * 0.9} ${cx},${cy - r * 0.2} C${cx + r * 0.9},${cy - r * 0.9} ${cx + r * 1.3},${cy + r * 0.1} ${cx},${cy + r * 0.85} Z" fill="${fill}"/>`;
      break;
    case 'leaf':
      shape = `<path d="M${cx},${cy - r} C${cx + r},${cy - r * 0.5} ${cx + r},${cy + r * 0.5} ${cx},${cy + r} C${cx - r},${cy + r * 0.5} ${cx - r},${cy - r * 0.5} ${cx},${cy - r} Z" fill="${fill}"/>`;
      break;
    default:
      shape = `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="${r * 0.3}" fill="${fill}"/>`;
  }
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${shape}</svg>`;
}

// ─── Section Label ──────────────────────────────────────────────────────────────

function SectionLabel({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Label className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider flex items-center gap-1 sm:gap-1.5 min-w-0">
      {icon}
      <span className="truncate sm:whitespace-normal">{children}</span>
    </Label>
  );
}

// ─── Style Button Grid ─────────────────────────────────────────────────────────
// Renders real SVG previews when `previewSvg` is provided (clean, crisp shapes
// matching the actual QR dot/eye/inner-eye rendering). Falls back to emoji icon
// for items without a preview (e.g., frames, logo shapes).

function StyleButtonGrid<T extends string>({
  items,
  selected,
  onSelect,
  columns = 5,
  mobileColumns,
}: {
  items: { key: T; label: string; icon: string; previewSvg?: string }[];
  selected: T;
  onSelect: (key: T) => void;
  columns?: number;
  mobileColumns?: number;
}) {
  // Memoize the grid items to prevent unnecessary re-renders
  const gridContent = useMemo(() => 
    items.map((item) => {
      const isActive = selected === item.key;
      const svgContent = item.previewSvg ? (
        <span
          className='block w-8 h-8 sm:w-10 sm:h-10 leading-none rounded-md overflow-hidden ring-1 ring-border/60 bg-white dark:bg-white shadow-sm'
          dangerouslySetInnerHTML={{ __html: item.previewSvg }}
        />
      ) : (
        <span className='text-[13px] leading-none'>{item.icon}</span>
      );
      return { key: item.key, label: item.label, isActive, svgContent };
    }), [items, selected]);

  return (
    <div
      className='grid gap-1'
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {gridContent.map(({ key, label, isActive, svgContent }) => (
        <button
          key={key}
          type='button'
          aria-pressed={isActive}
          title={label}
          onClick={() => onSelect(key)}
          className={`group flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-lg border-2 transition-all duration-75 min-h-[52px] sm:min-h-[68px] active:scale-95 ${
            isActive ? `${AC.border} ${AC.bg} shadow-sm` : `border-border ${AC.hover} hover:bg-muted/50`
          }`}
          style={{ touchAction: 'manipulation' }}
        >
          {svgContent}
          <span className={`text-[9px] sm:text-[10px] font-semibold leading-tight text-center break-words w-full ${isActive ? AC.text : 'text-muted-foreground'}`}>
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function CustomizeDownloadPanel() {
  const store = useCustomizeStore(useShallow((s) => s));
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
    dotArrangementEnabled, setDotArrangementEnabled, dotArrangement, setDotArrangement,
    dotArrangementStyle1, setDotArrangementStyle1, dotArrangementStyle2, setDotArrangementStyle2,
    singleDotPatternEnabled, setSingleDotPatternEnabled, singleDotPattern, setSingleDotPattern,
    singleDotPatternRatio, setSingleDotPatternRatio,
    finderGradientEnabled, setFinderGradientEnabled, finderGradientType, setFinderGradientType,
    finderGradientStartColor, setFinderGradientStartColor, finderGradientEndColor, setFinderGradientEndColor,
    finderGradientAngle, setFinderGradientAngle, finderGradientMidColor, setFinderGradientMidColor,
    customizeTab, setCustomizeTab,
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
    logoMode, setLogoMode, logoText, setLogoText, logoTextFont, setLogoTextFont,
    logoTextColor, setLogoTextColor, logoTextBold, setLogoTextBold,
    logoTextItalic, setLogoTextItalic, logoTextSize, setLogoTextSize,
    // Premium text-logo: custom font + gradient + effects
    logoCustomFontFamily, setLogoCustomFontFamily, logoCustomFontSrc, setLogoCustomFontSrc,
    logoCustomFontLabel, setLogoCustomFontLabel,
    logoTextGradientEnabled, setLogoTextGradientEnabled,
    logoTextGradientType, setLogoTextGradientType,
    logoTextGradientStops, setLogoTextGradientStops,
    logoTextGradientAngle, setLogoTextGradientAngle,
    logoTextOutlineEnabled, setLogoTextOutlineEnabled,
    logoTextOutlineColor, setLogoTextOutlineColor,
    logoTextOutlineWidth, setLogoTextOutlineWidth,
    logoTextShadowEnabled, setLogoTextShadowEnabled,
    logoTextShadowColor, setLogoTextShadowColor,
    logoTextShadowBlur, setLogoTextShadowBlur,
    logoTextShadowOffsetX, setLogoTextShadowOffsetX,
    logoTextShadowOffsetY, setLogoTextShadowOffsetY,
    logoTextGlowEnabled, setLogoTextGlowEnabled,
    logoTextGlowColor, setLogoTextGlowColor,
    logoTextGlowSize, setLogoTextGlowSize,
    logoTextLetterSpacing, setLogoTextLetterSpacing,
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
    undo, redo, canUndo, canRedo, pushUndo, copyStyle, pasteStyle, copiedStyle,
    shortcutsEnabled, setShortcutsEnabled,
    previewZoom, setPreviewZoom,
    applySmartPalette, extractedColors, setExtractedColors,
  } = store;

  // Preset logo selector state (local — not persisted, matches logoDataUrl behavior)
  const [logoPresetKey, setLogoPresetKey] = useState<string | null>(null);
  const [logoPresetCategory, setLogoPresetCategory] = useState<LogoPresetCategory | 'all'>('all');
  // Text-logo font picker state (local UI — the selected font key itself is
  // persisted in the store as logoTextFont; this filter only affects the grid).
  const [textFontCategory, setTextFontCategory] = useState<LogoTextFontCategory | 'all'>('all');
  const [textFontSearch, setTextFontSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  // ─── Build CustomQROptions (single source of truth) ────────────────────────
  // Lives in src/lib/use-custom-options.ts so preview, download, copy, share,
  // and print all use IDENTICAL options. Drift here = silent preview/export
  // mismatch (audit edge case).
  const buildCustomOptions = useCustomOptions();

  // ─── Filename ───────────────────────────────────────────────────────────────

  const getFilename = useCallback(() => {
    let name = filename || 'qrendless-custom-qr';
    if (includeDate) name += `_${new Date().toISOString().split('T')[0]}`;
    return name;
  }, [filename, includeDate]);

  // ─── Download ───────────────────────────────────────────────────────────────

  const handleDownload = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    let downloadCustomFormat;
    try {
      ({ downloadCustomFormat } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load qr-custom-renderer module:', e);
      toast.error('Download failed', { description: 'Could not load export module. Check your connection, ad-blocker, or browser extensions.' });
      return;
    }
    try {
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

  // ─── Logo Upload ────────────────────────────────────────────────────────────

  const handleLogoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Invalid file', { description: 'Please upload an image (PNG, JPG, WebP, or SVG)' }); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('File too large', { description: 'Logo must be under 5MB' }); return; }

    // Client-side compression gate: large images (e.g., 5MB photos) become
    // ~6.6MB base64 strings that exceed mobile Safari's 5MB sessionStorage
    // limit and break session persistence. Downscale anything > 800KB to a
    // max 500×500px canvas, JPEG-encoded at 0.85 quality. SVGs and small
    // PNGs pass through untouched to preserve transparency / vector quality.
    const MAX_LOGO_BYTES = 800 * 1024;       // 800KB threshold
    const MAX_LOGO_DIM = 500;                // 500×500px cap
    const isVectorOrSmall = file.type === 'image/svg+xml' || file.size <= MAX_LOGO_BYTES;

    const finalize = (dataUrl: string) => {
      // QA-hardening: verify the data URL is actually a loadable image before
      // accepting it. A corrupt file (e.g. .txt renamed to .png) produces a
      // syntactically valid base64 data URL that FileReader happily emits, but
      // the browser's image decoder will reject it. We must catch that here so
      // the user gets visible feedback instead of a silent render-skip later.
      const probe = new Image();
      probe.onload = () => {
        setLogoDataUrl(dataUrl);
        setLogoPresetKey(null);
        setLogoMode('image');
        toast.success('Logo uploaded');
      };
      probe.onerror = () => {
        toast.error('Corrupt or unsupported image', {
          description: 'The file could not be decoded as an image. Please try a different file.',
        });
      };
      probe.src = dataUrl;
    };

    if (isVectorOrSmall) {
      const reader = new FileReader();
      reader.onload = (ev) => finalize(ev.target?.result as string);
      reader.onerror = () => toast.error('Upload failed', { description: 'Could not read file' });
      reader.readAsDataURL(file);
      return;
    }

    // Raster image > 800KB — downscale on a canvas before storing.
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, MAX_LOGO_DIM / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { finalize(ev.target?.result as string); return; }
          ctx.drawImage(img, 0, 0, w, h);
          // PNG preserves transparency for logos with transparent backgrounds;
          // fall back to JPEG 0.85 only if the source had no alpha.
          const hasAlpha = file.type === 'image/png';
          const compressed = hasAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.85);
          finalize(compressed);
        } catch (err) {
          // Canvas tainted / OOM — fall back to original (which will itself be
          // validated by the probe in finalize()).
          logger.warn('customize-download', 'Canvas resize failed, falling back to original', err);
          finalize(ev.target?.result as string);
        }
      };
      img.onerror = () => {
        // Original image bytes failed to decode — corrupt file.
        toast.error('Corrupt or unsupported image', {
          description: 'The file could not be decoded as an image. Please try a different file.',
        });
      };
      img.src = ev.target?.result as string;
    };
    reader.onerror = () => toast.error('Upload failed', { description: 'Could not read file' });
    reader.readAsDataURL(file);
    // Reset input so the same file can be re-selected after an error
    e.target.value = '';
  }, [setLogoDataUrl]);

  // ─── Preset Logo Selection ──────────────────────────────────────────────────

  const handleSelectPresetLogo = useCallback((preset: { key: string; label: string; svg: string }) => {
    const dataUrl = svgToDataUrl(preset.svg);
    setLogoDataUrl(dataUrl);
    setLogoPresetKey(preset.key);
    setLogoEnabled(true);
    setLogoMode('image');
    if (errorCorrectionLevel !== 'H') {
      toast.info('ECC set to H', { description: 'Recommended with logo overlay', duration: 2500 });
      setErrorCorrectionLevel('H');
    }
    toast.success(`Applied "${preset.label}" logo`);
  }, [setLogoDataUrl, setLogoEnabled, setLogoMode, errorCorrectionLevel, setErrorCorrectionLevel]);

  // ─── Custom Font: paste CSS / URL, or upload a font file ──────────────────
  // Lets the user bring their own brand font. We parse the pasted input (URL,
  // @font-face block, or Google Fonts link), register via FontFace API, and
  // store family+src+label in the store so it persists across reloads.
  const customFontInputRef = useRef<HTMLTextAreaElement | null>(null);
  const customFontFileRef = useRef<HTMLInputElement | null>(null);

  const handleApplyCustomFont = useCallback(async () => {
    const raw = customFontInputRef.current?.value ?? '';
    const parsed = parseCustomFontInput(raw);
    if (!parsed) {
      toast.error('Could not parse font', {
        description: 'Paste a Google Fonts link, a direct .woff2/.ttf URL, an @font-face {…} block, or upload a file.',
      });
      return;
    }
    try {
      await loadCustomFont(parsed.family, parsed.src);
      pushUndo();
      setLogoCustomFontFamily(parsed.family);
      setLogoCustomFontSrc(parsed.src);
      setLogoCustomFontLabel(parsed.family.replace(/['"]/g, ''));
      toast.success('Custom font loaded', { description: parsed.family });
    } catch (err) {
      toast.error('Font failed to load', {
        description: 'The URL may be invalid, cross-origin blocked, or the file is corrupted. For uploaded files, try a different format (.woff2 recommended).',
      });
      logger.warn('customize-download', 'Custom font URL load failed', err);
    }
  }, [pushUndo, setLogoCustomFontFamily, setLogoCustomFontSrc, setLogoCustomFontLabel]);

  const handleCustomFontFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Read the file as a data URL and register via FontFace API.
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      if (!dataUrl) {
        toast.error('Could not read font file');
        return;
      }
      // Derive a family name from the filename (without extension).
      const baseName = file.name.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'UploadedFont';
      try {
        await loadCustomFont(baseName, dataUrl);
        pushUndo();
        setLogoCustomFontFamily(baseName);
        setLogoCustomFontSrc(dataUrl);
        setLogoCustomFontLabel(baseName);
        toast.success('Font uploaded', { description: baseName });
      } catch (err) {
        toast.error('Font upload failed', { description: 'Try a .woff2, .woff, .ttf, or .otf file.' });
        logger.warn('customize-download', 'Custom font file upload failed', err);
      }
    };
    reader.onerror = () => toast.error('Could not read font file');
    reader.readAsDataURL(file);
    // Reset so the same file can be re-selected.
    e.target.value = '';
  }, [pushUndo, setLogoCustomFontFamily, setLogoCustomFontSrc, setLogoCustomFontLabel]);

  const handleRemoveCustomFont = useCallback(() => {
    pushUndo();
    setLogoCustomFontFamily(null);
    setLogoCustomFontSrc(null);
    setLogoCustomFontLabel(null);
    toast.success('Custom font removed — using built-in font');
  }, [pushUndo, setLogoCustomFontFamily, setLogoCustomFontSrc, setLogoCustomFontLabel]);

  // ─── Color Paste: validate any CSS color string and apply ─────────────────
  // Accepts hex (#RGB, #RRGGBB, #RRGGBBAA), rgb(), hsl(), named colors.
  const handleColorPaste = useCallback((raw: string, setter: (v: string) => void, fieldName: string) => {
    const validated = validateCssColor(raw);
    if (validated) {
      pushUndo();
      setter(validated);
    } else if (raw.trim()) {
      toast.error(`Invalid ${fieldName} color`, {
        description: 'Use hex (#FF5733), rgb(255,87,51), hsl(11,100%,60%), or a named color.',
      });
    }
  }, [pushUndo]);

  // ─── Gradient: apply a preset ─────────────────────────────────────────────
  const handleApplyGradientPreset = useCallback((presetKey: string) => {
    const preset = GRADIENT_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    pushUndo();
    setLogoTextGradientType(preset.type);
    setLogoTextGradientAngle(preset.angle);
    setLogoTextGradientStops(preset.stops.map((s) => ({ ...s })));
    setLogoTextGradientEnabled(true);
    toast.success(`Gradient: ${preset.label}`);
  }, [pushUndo, setLogoTextGradientType, setLogoTextGradientAngle, setLogoTextGradientStops, setLogoTextGradientEnabled]);

  // ─── Gradient: update a single stop's color ───────────────────────────────
  const handleGradientStopColor = useCallback((index: number, color: string) => {
    const validated = validateCssColor(color);
    if (!validated) return;
    const next = logoTextGradientStops.map((s, i) => i === index ? { ...s, color: validated } : s);
    pushUndo();
    setLogoTextGradientStops(next);
  }, [logoTextGradientStops, pushUndo, setLogoTextGradientStops]);

  // ─── Gradient: add/remove stops (2–4 stops allowed) ───────────────────────
  const handleAddGradientStop = useCallback(() => {
    if (logoTextGradientStops.length >= 4) return;
    const lastOffset = logoTextGradientStops[logoTextGradientStops.length - 1]?.offset ?? 1;
    const newOffset = Math.min(1, lastOffset + 0.25);
    pushUndo();
    setLogoTextGradientStops([...logoTextGradientStops, { color: '#ffffff', offset: newOffset }]);
  }, [logoTextGradientStops, pushUndo, setLogoTextGradientStops]);

  const handleRemoveGradientStop = useCallback((index: number) => {
    if (logoTextGradientStops.length <= 2) return; // min 2 stops
    pushUndo();
    setLogoTextGradientStops(logoTextGradientStops.filter((_, i) => i !== index));
  }, [logoTextGradientStops, pushUndo, setLogoTextGradientStops]);


  // ─── Logo Toggle ────────────────────────────────────────────────────────────

  const handleLogoToggle = useCallback((enabled: boolean) => {
    setLogoEnabled(enabled);
    if (enabled && errorCorrectionLevel !== 'H') {
      toast.info('ECC set to H', { description: 'Recommended with logo overlay', duration: 2500 });
      setErrorCorrectionLevel('H');
    }
  }, [setLogoEnabled, errorCorrectionLevel, setErrorCorrectionLevel]);


  // ─── Text Logo: regenerate data URL when text-mode fields change ──────────
  // In text mode the logo is derived from logoText + font/color/style/size +
  // all premium fields (custom font, gradient, outline, shadow, glow, spacing).
  // We rebuild the PNG data URL (canvas renderer with web fonts, SVG fallback)
  // and enable the logo overlay + ECC H whenever any of those fields change, so
  // the live preview stays in sync. In image mode this effect is a no-op and
  // the upload/preset pipeline owns logoDataUrl.
  //
  // DEBOUNCED: 80ms delay so rapid typing / slider dragging doesn't queue up
  // expensive canvas renders. The cancel guard also prevents stale renders from
  // earlier keystrokes winning the race.
  useEffect(() => {
    if (logoMode !== 'text') return;
    // Preload the selected built-in font so the first render after a font
    // switch is instant (no-op on 2nd switch thanks to the per-font cache).
    if (!logoCustomFontFamily) {
      preloadLogoFont(logoTextFont, logoTextBold, logoTextItalic);
    }
    const trimmed = logoText.trim();
    if (!trimmed) {
      // No text yet — clear any previously generated text logo so the preview
      // doesn't show a stale one while the user is typing.
      setLogoDataUrl(null);
      setLogoPresetKey(null);
      return;
    }
    let cancelled = false;
    // Debounce: wait 80ms before rendering to avoid thrashing on fast typing
    const timer = setTimeout(() => {
      if (cancelled) return;
      textToLogoDataUrl(trimmed, {
        font: logoTextFont,
        color: logoTextColor,
        bold: logoTextBold,
        italic: logoTextItalic,
        size: logoTextSize,
        customFontFamily: logoCustomFontFamily,
        gradientEnabled: logoTextGradientEnabled,
        gradientType: logoTextGradientType,
        gradientStops: logoTextGradientStops,
        gradientAngle: logoTextGradientAngle,
        outlineEnabled: logoTextOutlineEnabled,
        outlineColor: logoTextOutlineColor,
        outlineWidth: logoTextOutlineWidth,
        shadowEnabled: logoTextShadowEnabled,
        shadowColor: logoTextShadowColor,
        shadowBlur: logoTextShadowBlur,
        shadowOffsetX: logoTextShadowOffsetX,
        shadowOffsetY: logoTextShadowOffsetY,
        glowEnabled: logoTextGlowEnabled,
        glowColor: logoTextGlowColor,
        glowSize: logoTextGlowSize,
        letterSpacing: logoTextLetterSpacing,
      }).then((url) => {
        if (cancelled || !url) return;
        setLogoDataUrl(url);
        setLogoPresetKey(null);
        setLogoEnabled(true);
        if (errorCorrectionLevel !== 'H') {
          setErrorCorrectionLevel('H');
        }
      }).catch((err) => {
        logger.error('[TextLogo] regeneration failed:', err);
      });
    }, 80);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [
    logoMode, logoText, logoTextFont, logoTextColor, logoTextBold, logoTextItalic, logoTextSize,
    logoCustomFontFamily, logoCustomFontSrc,
    logoTextGradientEnabled, logoTextGradientType, logoTextGradientStops, logoTextGradientAngle,
    logoTextOutlineEnabled, logoTextOutlineColor, logoTextOutlineWidth,
    logoTextShadowEnabled, logoTextShadowColor, logoTextShadowBlur, logoTextShadowOffsetX, logoTextShadowOffsetY,
    logoTextGlowEnabled, logoTextGlowColor, logoTextGlowSize,
    logoTextLetterSpacing,
    setLogoDataUrl, setLogoEnabled, errorCorrectionLevel, setErrorCorrectionLevel,
  ]);


// ─── Extract Colors from Logo ───────────────────────────────────────────────

  const handleExtractColors = useCallback(async () => {
    if (!logoDataUrl) { toast.error('Upload a logo first'); return; }
    let extractColorsFromImage;
    try {
      ({ extractColorsFromImage } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load color-extraction module:', e);
      toast.error('Color extraction failed', { description: 'Could not load module.' });
      return;
    }
    try {
      const colors = await extractColorsFromImage(logoDataUrl);
      applySmartPalette(colors);
      toast.success(`Applied ${colors.length} brand colors from logo`);
    } catch (err) {
      logger.error('[CustomizeQR] Color extraction failed:', err);
      toast.error('Color extraction failed');
    }
  }, [logoDataUrl, applySmartPalette]);

  // Auto-boost error correction to H (30%) when a non-square dot style is
  // selected — stylized shapes scan best with maximum error correction.
  const handleSelectDotStyle = useCallback((style: DotStyle) => {
    setDotStyle(style);
    if (style !== 'square' && errorCorrectionLevel !== 'H') {
      setErrorCorrectionLevel('H');
      toast.success('Error correction boosted to 30% (High)', {
        description: 'Stylized shapes scan best with max error correction.',
      });
    }
  }, [setDotStyle, errorCorrectionLevel, setErrorCorrectionLevel]);

  // ─── Keyboard Shortcuts ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!shortcutsEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const tabMap: Record<string, CustomizeTab> = {
        '1': 'dots', '2': 'finder', '3': 'colors',
        '4': 'logo', '5': 'frame', '6': 'shadow-fx',
        '7': 'glow-fx', '8': 'scan-assure', '9': 'shortcuts',
      };

      if (!e.ctrlKey && !e.metaKey) {
        if (tabMap[e.key]) { e.preventDefault(); setCustomizeTab(tabMap[e.key]); return; }
        if (e.key === 'e' || e.key === 'E') { e.preventDefault(); handleDownload(); return; }
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'c' && !window.getSelection()?.toString()) { e.preventDefault(); copyStyle(); return; }
        if (e.key === 'v') { e.preventDefault(); pasteStyle(); return; }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcutsEnabled, setCustomizeTab, handleDownload, copyStyle, pasteStyle]);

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
        <div className="flex items-center justify-between mb-2 gap-2">
          <SectionLabel icon={<Grid3X3 className="h-3 w-3 text-primary" />}>Dot Style <span className="hidden sm:inline">(67 premium options)</span></SectionLabel>
          <span className="text-[10px] sm:text-xs font-medium text-primary dark:text-foreground whitespace-nowrap">EC auto-boosted to 30%</span>
        </div>
        {DOT_STYLE_CATEGORIES.map((cat) => (
          <div key={cat.title} className="mb-3 last:mb-0">
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-xs font-bold text-foreground">{cat.title}</span>
              <span className="text-xs text-muted-foreground">· {cat.hint}</span>
            </div>
            <StyleButtonGrid items={cat.styles} selected={dotStyle} onSelect={handleSelectDotStyle} columns={8} />
          </div>
        ))}
      </div>
      {/* Single Dot Pattern — SEPARATE feature. Uses the main dotStyle; 7 patterns
          modulate dot SIZE per position (full vs reduced) so ONE dot shape creates
          a size pattern. Mutually exclusive with the 2-style arrangement below. */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<LayoutGrid className="h-3 w-3 text-primary" />}>Single Dot Pattern (7 patterns)</SectionLabel>
          <Switch checked={singleDotPatternEnabled} onCheckedChange={(v) => { setSingleDotPatternEnabled(v); if (v) setDotArrangementEnabled(false); }} />
        </div>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
          {singleDotPatternEnabled
            ? `Uses your selected Dot Style (“${dotStyle}”). Pattern positions = full size; other dots = smaller. One dot shape, size-based pattern.`
            : 'Enable to arrange ONE dot shape (your selected Dot Style) across 7 size-modulation patterns.'}
        </p>
        {singleDotPatternEnabled && (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              {DOT_ARRANGEMENT_OPTIONS.map((opt) => {
                const isActive = singleDotPattern === opt.key;
                return (
                  <button key={opt.key} type="button" onClick={() => setSingleDotPattern(opt.key)}
                    className={`flex flex-col items-center gap-1 rounded-lg border-2 p-1.5 transition-all min-h-[56px] ${isActive ? AC.border : 'border-border hover:border-primary/30'}`}
                    aria-label={opt.label}>
                    <div className="w-7 h-7" dangerouslySetInnerHTML={{ __html: arrangementPreviewSvg(opt.grid) }} />
                    <span className="text-xs font-medium text-foreground leading-none">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-foreground">Size Contrast</span>
                <span className="text-xs font-mono text-muted-foreground">{Math.round(singleDotPatternRatio * 100)}%</span>
              </div>
              <div className="flex items-center gap-3">
                <Slider value={[singleDotPatternRatio]} min={0.3} max={0.9} step={0.05} onValueChange={([v]) => setSingleDotPatternRatio(v)} className="flex-1" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Smaller % = stronger size contrast between pattern positions and other dots.
              </p>
            </div>
          </div>
        )}
      </div>
      {/* Dot Pattern Arrangement — 2 dot-STYLE pattern mapped per-module across data dots.
          Mutually exclusive with the Single Dot Pattern above. */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<LayoutGrid className="h-3 w-3 text-primary" />}>Dot Pattern Arrangement (7 patterns)</SectionLabel>
          <Switch checked={dotArrangementEnabled} onCheckedChange={(v) => { setDotArrangementEnabled(v); if (v) setSingleDotPatternEnabled(false); }} />
        </div>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
          {dotArrangementEnabled
            ? 'Two dot SHAPES arranged per-module by position. Changes the dot pattern — not colour. Takes priority over the single dot style.'
            : 'Enable to arrange TWO dot shapes across the data dots using 7 positional patterns.'}
        </p>
        {dotArrangementEnabled && (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              {DOT_ARRANGEMENT_OPTIONS.map((opt) => {
                const isActive = dotArrangement === opt.key;
                return (
                  <button key={opt.key} type="button" onClick={() => setDotArrangement(opt.key)}
                    className={`flex flex-col items-center gap-1 rounded-lg border-2 p-1.5 transition-all min-h-[56px] ${isActive ? AC.border : 'border-border hover:border-primary/30'}`}
                    aria-label={opt.label}>
                    <div className="w-7 h-7" dangerouslySetInnerHTML={{ __html: arrangementPreviewSvg(opt.grid) }} />
                    <span className="text-xs font-medium text-foreground leading-none">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {([
              { label: 'Style A', style: dotArrangementStyle1, setStyle: setDotArrangementStyle1 },
              { label: 'Style B', style: dotArrangementStyle2, setStyle: setDotArrangementStyle2 },
            ] as const).map((s) => (
              <div key={s.label} className="rounded-lg border border-border/70 p-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-foreground">{s.label}</span>
                  <span className="text-xs text-muted-foreground">{ARRANGEMENT_STYLE_OPTIONS.find((o) => o.key === s.style)?.label ?? s.style}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                  {ARRANGEMENT_STYLE_OPTIONS.map((o) => {
                    const isActive = s.style === o.key;
                    return (
                      <button key={o.key} type="button" onClick={() => s.setStyle(o.key)}
                        className={`flex items-center justify-center rounded-md border-2 p-0.5 transition-all aspect-square ${isActive ? AC.border : 'border-border hover:border-primary/30'}`}
                        aria-label={`${s.label} ${o.label}`} title={o.label}>
                        <div className="w-5 h-5" dangerouslySetInnerHTML={{ __html: singleShapePreviewSvg(o.key) }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        <SectionLabel>Dot Size Ratio</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotSizeRatio]} min={0.3} max={1.0} step={0.05} onValueChange={([v]) => setDotSizeRatio(v)} className="flex-1" />
          <span className="text-xs font-mono text-foreground w-8 text-right">{dotSizeRatio.toFixed(2)}</span>
        </div>
      </div>
      <div>
        <SectionLabel>Gap Size</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotGapSize]} min={0} max={0.3} step={0.01} onValueChange={([v]) => setDotGapSize(v)} className="flex-1" />
          <span className="text-xs font-mono text-foreground w-8 text-right">{dotGapSize.toFixed(2)}</span>
        </div>
      </div>
      <div>
        <SectionLabel>Corner Radius</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[dotCornerRadius]} min={0} max={0.5} step={0.05} onValueChange={([v]) => setDotCornerRadius(v)} className="flex-1" />
          <span className="text-xs font-mono text-foreground w-8 text-right">{dotCornerRadius.toFixed(2)}</span>
        </div>
      </div>
    </motion.div>
  );

  const renderFinderTab = () => (
    <motion.div key="finder" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <SectionLabel icon={<Eye className="h-3 w-3 text-primary" />}>Outer Eye Ring — 40 styles</SectionLabel>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
          The <strong>outer ring</strong> frames each corner finder pattern. Clean, scan-safe ring shapes only.
        </p>
        <StyleButtonGrid items={FINDER_STYLES} selected={finderStyle} onSelect={setFinderStyle} columns={6} />
      </div>
      <div>
        <SectionLabel icon={<Eye className="h-3 w-3 text-primary" />}>Inner Eye (Center Dot) — 27 styles</SectionLabel>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
          The <strong>center dot</strong> sits inside each finder ring. Choose a shape that complements your outer ring.
        </p>
        <StyleButtonGrid items={FINDER_INNER_STYLES} selected={finderInnerStyle} onSelect={setFinderInnerStyle} columns={6} />
      </div>
      <div>
        <SectionLabel>Finder Scale</SectionLabel>
        <div className="flex items-center gap-3">
          <Slider value={[finderScale]} min={0.8} max={1.3} step={0.05} onValueChange={([v]) => setFinderScale(v)} className="flex-1" />
          <span className="text-xs font-mono text-foreground w-8 text-right">{finderScale.toFixed(2)}</span>
        </div>
      </div>
    </motion.div>
  );

  const renderColorsTab = () => (
    <motion.div key="colors" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <SectionLabel icon={<Droplets className="h-3 w-3 text-primary" />}>Basic Colors</SectionLabel>
          {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
            <button type="button" onClick={() => { setForegroundColor('#000000'); setBackgroundColor('#ffffff'); }}
              className="flex items-center gap-1 text-xs font-medium text-primary dark:text-foreground hover:underline min-h-[44px]">
              <RotateCcw className="h-2.5 w-2.5" /> Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={foregroundColor} onChange={(e) => setForegroundColor(e.target.value)}
              className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="FG color" />
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">FG</span>
              <span className="text-xs font-mono text-foreground">{foregroundColor}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)}
              className="h-10 w-12 rounded-lg border-2 border-border cursor-pointer" aria-label="BG color" />
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">BG</span>
              <span className="text-xs font-mono text-foreground">{backgroundColor}</span>
            </div>
          </div>
        </div>
      </div>
      {/* Background Gradient — at the bottom of the Basic Colors section */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<Layers className="h-3 w-3 text-primary" />}>Background Gradient</SectionLabel>
          <Switch checked={bgGradientEnabled} onCheckedChange={setBgGradientEnabled} />
        </div>
        <AnimatePresence>
          {bgGradientEnabled && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-10">Type</span>
                <div className="flex gap-1">
                  {(['linear', 'radial'] as const).map((type) => (
                    <button key={type} type="button" onClick={() => setBgGradientType(type)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${bgGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input type="color" value={bgGradientStartColor} onChange={(e) => setBgGradientStartColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="BG gradient start" />
                  <span className="text-xs text-muted-foreground">Start</span>
                </div>
                <div className="flex-1 h-3 rounded-full" style={{
                  background: bgGradientType === 'linear'
                    ? `linear-gradient(180deg, ${bgGradientStartColor}, ${bgGradientEndColor})`
                    : `radial-gradient(circle, ${bgGradientStartColor}, ${bgGradientEndColor})`,
                }} />
                <div className="flex items-center gap-1.5">
                  <input type="color" value={bgGradientEndColor} onChange={(e) => setBgGradientEndColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="BG gradient end" />
                  <span className="text-xs text-muted-foreground">End</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Dot Color — separated from the Dots tab; lives with all other colors here */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<Palette className="h-3 w-3 text-primary" />}>Dot Color (data modules)</SectionLabel>
          <Switch checked={dotColorEnabled} onCheckedChange={setDotColorEnabled} />
        </div>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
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
                <span className="text-xs text-muted-foreground">DOT</span>
                <input
                  type="text"
                  value={dotColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setDotColor(v); }}
                  className="text-sm font-mono text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none w-24 h-10"
                  aria-label="Dot hex"
                />
              </div>
              <button type="button" onClick={() => setDotColor(foregroundColor)}
                className="ml-auto text-xs font-medium text-primary dark:text-foreground hover:underline min-h-[44px]">
                Match FG
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = dotColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setDotColor(c)}
                    className={`h-9 sm:h-10 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                    title={c}
                    aria-label={`Dot color ${c}`}
                  />
                );
              })}
            </div>
          </div>
        )}
        {/* Dot (FG) Gradient — at the bottom of the Dot Color section */}
        <div className="border-t border-border/50 pt-3 mt-3">
          <div className="flex items-center justify-between mb-2">
            <SectionLabel icon={<Layers className="h-3 w-3 text-primary" />}>Dot Gradient</SectionLabel>
            <Switch checked={fgGradientEnabled} onCheckedChange={setFgGradientEnabled} />
          </div>
          <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
            {fgGradientEnabled
              ? 'Dots use a multi-stop gradient. Takes priority over the solid dot/FG color.'
              : 'Enable to apply a gradient across the data dots (eyes stay separate).'}
          </p>
          <AnimatePresence>
            {fgGradientEnabled && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-10">Type</span>
                  <div className="flex gap-1 flex-wrap">
                    {(['linear', 'radial', 'conic', 'diamond', 'spiral'] as const).map((type) => (
                      <button key={type} type="button" onClick={() => setFgGradientType(type)}
                        className={`px-2 py-1 rounded-md text-xs font-medium transition-all ${fgGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={fgGradientStartColor} onChange={(e) => setFgGradientStartColor(e.target.value)}
                      className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Dot gradient start" />
                    <span className="text-xs text-muted-foreground">Start</span>
                  </div>
                  <div className="flex-1 h-3 rounded-full" style={{
                    background: `linear-gradient(${fgGradientAngle}deg, ${fgGradientStartColor}, ${fgGradientMidColor || fgGradientEndColor}, ${fgGradientEndColor})`,
                  }} />
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={fgGradientEndColor} onChange={(e) => setFgGradientEndColor(e.target.value)}
                      className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Dot gradient end" />
                    <span className="text-xs text-muted-foreground">End</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-10">Mid</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setFgGradientMidColor(null)}
                      className={`px-2 py-1 rounded-md text-xs font-medium ${fgGradientMidColor === null ? AC.active : 'bg-muted/50 text-muted-foreground'}`}>
                      None
                    </button>
                    {fgGradientMidColor !== null && (
                      <input type="color" value={fgGradientMidColor} onChange={(e) => setFgGradientMidColor(e.target.value)}
                        className="h-9 w-9 rounded border border-border cursor-pointer" />
                    )}
                    {fgGradientMidColor === null && (
                      <button type="button" onClick={() => setFgGradientMidColor('#8b5cf6')}
                        className="px-2 py-1 rounded-md text-xs font-medium bg-muted/50 text-muted-foreground hover:bg-muted">
                        + Add
                      </button>
                    )}
                  </div>
                </div>
                {fgGradientType === 'linear' && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-10 shrink-0">Angle</span>
                    <Slider value={[fgGradientAngle]} min={0} max={360} step={1} onValueChange={([v]) => setFgGradientAngle(v)} className="flex-1" />
                    <span className="text-xs font-mono text-foreground w-8 text-right">{fgGradientAngle}°</span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {/* Finder (Eye) Color — separate from dots color */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<ScanLine className="h-3 w-3 text-primary" />}>Eye (Finder) Color</SectionLabel>
          <Switch checked={finderColorEnabled} onCheckedChange={setFinderColorEnabled} />
        </div>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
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
                <span className="text-xs text-muted-foreground">EYE</span>
                <input
                  type="text"
                  value={finderColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setFinderColor(v); }}
                  className="text-sm font-mono text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none w-24 h-10"
                  aria-label="Eye hex"
                />
              </div>
              {/* Quick match-to-FG shortcut */}
              <button type="button" onClick={() => setFinderColor(foregroundColor)}
                className="ml-auto text-xs font-medium text-primary dark:text-foreground hover:underline min-h-[44px]">
                Match FG
              </button>
            </div>
            {/* Quick eye-color presets */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = finderColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setFinderColor(c)}
                    className={`h-9 sm:h-10 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
                    style={{ backgroundColor: c }}
                    title={c}
                    aria-label={`Eye color ${c}`}
                  />
                );
              })}
            </div>
          </div>
        )}
        {/* Eye (Finder) Gradient — at the bottom of the Eye Color section */}
        <div className="border-t border-border/50 pt-3 mt-3">
          <div className="flex items-center justify-between mb-2">
            <SectionLabel icon={<Layers className="h-3 w-3 text-primary" />}>Eye Gradient</SectionLabel>
            <Switch checked={finderGradientEnabled} onCheckedChange={setFinderGradientEnabled} />
          </div>
          <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
            {finderGradientEnabled
              ? 'Eyes use a separate gradient. Takes priority over the eye solid color.'
              : 'Enable for a dedicated eye gradient (overrides the eye solid color).'}
          </p>
          <AnimatePresence>
            {finderGradientEnabled && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3 overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-10">Type</span>
                  <div className="flex gap-1 flex-wrap">
                    {(['linear', 'radial', 'conic', 'diamond', 'spiral'] as const).map((type) => (
                      <button key={type} type="button" onClick={() => setFinderGradientType(type)}
                        className={`px-2 py-1 rounded-md text-xs font-medium transition-all ${finderGradientType === type ? AC.active : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={finderGradientStartColor} onChange={(e) => setFinderGradientStartColor(e.target.value)}
                      className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Eye gradient start" />
                    <span className="text-xs text-muted-foreground">Start</span>
                  </div>
                  <div className="flex-1 h-3 rounded-full" style={{
                    background: `linear-gradient(${finderGradientAngle}deg, ${finderGradientStartColor}, ${finderGradientMidColor || finderGradientEndColor}, ${finderGradientEndColor})`,
                  }} />
                  <div className="flex items-center gap-1.5">
                    <input type="color" value={finderGradientEndColor} onChange={(e) => setFinderGradientEndColor(e.target.value)}
                      className="h-8 w-8 rounded border border-border cursor-pointer" aria-label="Eye gradient end" />
                    <span className="text-xs text-muted-foreground">End</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-10">Mid</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setFinderGradientMidColor(null)}
                      className={`px-2 py-1 rounded-md text-xs font-medium ${finderGradientMidColor === null ? AC.active : 'bg-muted/50 text-muted-foreground'}`}>
                      None
                    </button>
                    {finderGradientMidColor !== null && (
                      <input type="color" value={finderGradientMidColor} onChange={(e) => setFinderGradientMidColor(e.target.value)}
                        className="h-9 w-9 rounded border border-border cursor-pointer" />
                    )}
                    {finderGradientMidColor === null && (
                      <button type="button" onClick={() => setFinderGradientMidColor('#8b5cf6')}
                        className="px-2 py-1 rounded-md text-xs font-medium bg-muted/50 text-muted-foreground hover:bg-muted">
                        + Add
                      </button>
                    )}
                  </div>
                </div>
                {finderGradientType === 'linear' && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-10 shrink-0">Angle</span>
                    <Slider value={[finderGradientAngle]} min={0} max={360} step={1} onValueChange={([v]) => setFinderGradientAngle(v)} className="flex-1" />
                    <span className="text-xs font-mono text-foreground w-8 text-right">{finderGradientAngle}°</span>
                  </div>
                )}
                <button type="button"
                  onClick={() => {
                    setFinderGradientType(fgGradientType);
                    setFinderGradientStartColor(fgGradientStartColor);
                    setFinderGradientEndColor(fgGradientEndColor);
                    setFinderGradientAngle(fgGradientAngle);
                    setFinderGradientMidColor(fgGradientMidColor);
                  }}
                  className="text-xs font-medium text-primary dark:text-foreground hover:underline self-start min-h-[44px]">
                  Copy from Dot Gradient
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {/* Inner Eye Color — moved from the Eyes tab so all colors live here */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between mb-2">
          <SectionLabel icon={<ScanLine className="h-3 w-3 text-primary" />}>Inner Eye Color (center dot)</SectionLabel>
          <Switch checked={innerEyeColorEnabled} onCheckedChange={setInnerEyeColorEnabled} />
        </div>
        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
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
                <span className="text-xs text-muted-foreground">INNER</span>
                <input
                  type="text"
                  value={innerEyeColor}
                  onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setInnerEyeColor(v); }}
                  className="text-sm font-mono text-foreground bg-transparent border-b border-border/60 focus:border-primary outline-none w-24 h-10"
                  aria-label="Inner eye hex"
                />
              </div>
              <button type="button" onClick={() => setInnerEyeColor(finderColorEnabled ? finderColor : foregroundColor)}
                className="ml-auto text-xs font-medium text-primary dark:text-foreground hover:underline min-h-[44px]">
                Match Eye
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
              {FINDER_EYE_PRESETS.map((c) => {
                const isActive = innerEyeColor.toLowerCase() === c.toLowerCase();
                return (
                  <button key={c} type="button" onClick={() => setInnerEyeColor(c)}
                    className={`h-9 sm:h-10 rounded-md border-2 transition-all ${isActive ? AC.border : 'border-border hover:scale-110'}`}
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
                <span className={`text-xs font-semibold ${isActive ? AC.text : 'text-muted-foreground'}`}>{palette.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Smart Palette from Logo */}
      {logoDataUrl && (
        <div>
          <SectionLabel icon={<Palette className="h-3 w-3 text-primary" />}>Brand Colors from Logo</SectionLabel>
          <Button onClick={handleExtractColors} variant="outline" size="sm" className="w-full gap-2">
            <Palette className="h-3.5 w-3.5" /> Extract Brand Colors from Logo
          </Button>
          {extractedColors.length > 0 && (
            <div className="flex gap-1.5 mt-2">
              {extractedColors.map((color, i) => (
                <div key={i} className="h-8 w-8 rounded border border-border/50" style={{ backgroundColor: color }} title={color} />
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );

  const renderLogoTab = () => (
    <motion.div key="logo" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={<ImagePlus className="h-3 w-3 text-primary" />}>Logo Overlay</SectionLabel>
        <Switch checked={logoEnabled} onCheckedChange={handleLogoToggle} />
      </div>
      {logoEnabled && (
        <>
          {/* Mode switch: Image Logo vs Text Logo */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border p-1 bg-muted/30">
            <button type="button" onClick={() => setLogoMode('image')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${logoMode === 'image' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <ImagePlus className="h-3 w-3" /> Image Logo
            </button>
            <button type="button" onClick={() => setLogoMode('text')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${logoMode === 'text' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <Type className="h-3 w-3" /> Text Logo
            </button>
          </div>
          {logoMode === 'image' && (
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
                  <img src={logoDataUrl} alt="Logo" width={32} height={32} className="h-8 w-8 rounded border border-border object-contain" />
                  <button type="button" aria-label="Remove logo" onClick={() => { pushUndo(); setLogoDataUrl(null); setLogoPresetKey(null); toast.success('Logo removed'); }} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          {/* ─── Preset Logo Library ──────────────────────────────────────────── */}
          <div>
            <SectionLabel icon={<LayoutGrid className="h-3 w-3 text-primary" />}>
              Preset Logos <span className="text-xs font-normal text-muted-foreground">— quick pick</span>
            </SectionLabel>
            {/* Category filter chips */}
            <div className="mb-2 flex flex-wrap gap-1">
              {LOGO_PRESET_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setLogoPresetCategory(cat.key)}
                  className={`rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                    logoPresetCategory === cat.key
                      ? `${AC.border} ${AC.bg} ${AC.text}`
                      : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  <span className="mr-0.5">{cat.emoji}</span>{cat.label}
                </button>
              ))}
            </div>
            {/* Thumbnail grid */}
            <div className="max-h-56 overflow-y-auto rounded-md border border-border bg-background/50 p-2">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {LOGO_PRESETS
                  .filter((p) => logoPresetCategory === 'all' || p.category === logoPresetCategory)
                  .map((preset) => {
                    const isSelected = logoPresetKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectPresetLogo(preset)}
                        title={preset.label}
                        className={`group flex flex-col items-center gap-1 rounded-md border p-1.5 transition-all ${
                          isSelected
                            ? `${AC.border} ${AC.bg} ring-1 ring-primary`
                            : 'border-border hover:border-primary/30 hover:bg-accent'
                        }`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded bg-white">
                          <img
                            src={svgToDataUrl(preset.svg)}
                            alt={preset.label}
                            width={32}
                            height={32}
                            className="h-full w-full object-contain"
                            draggable={false}
                          />
                        </div>
                        <span className={`w-full truncate text-center text-xs leading-tight ${isSelected ? AC.text : 'text-muted-foreground'}`}>
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
          </>
          )}
          {logoMode === 'text' && (
          <>
            {/* ─── Text Content ─── */}
            <div>
              <SectionLabel icon={<Type className="h-3 w-3 text-primary" />}>Logo Text</SectionLabel>
              <textarea
                value={logoText}
                onChange={(e) => setLogoText(e.target.value)}
                placeholder="e.g. BRAND, Café, www.mysite.com"
                rows={2}
                className="w-full resize-none rounded-md border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <p className="mt-1 text-xs text-muted-foreground">Multi-line: press Enter. Text auto-fits the logo box.</p>
            </div>

            {/* ─── Custom Brand Font (paste URL/CSS or upload file) ─── */}
            <div className="rounded-md border border-dashed border-primary/30 dark:border-primary p-2">
              <SectionLabel icon={<Upload className="h-3 w-3 text-primary" />}>Custom Brand Font</SectionLabel>
              {logoCustomFontFamily ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate" style={{ fontFamily: sanitizeFontFamilyName(logoCustomFontFamily) }}>
                      {logoCustomFontLabel || logoCustomFontFamily}
                    </p>
                    <p className="text-xs text-muted-foreground">Active — overrides built-in font</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCustomFont}
                    className="shrink-0 rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:text-destructive hover:border-destructive transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <textarea
                    ref={customFontInputRef}
                    rows={2}
                    placeholder="Paste a Google Fonts link, a .woff2/.ttf URL, or an @font-face {…} block"
                    className="w-full resize-none rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="mt-1 flex gap-1">
                    <Button variant="outline" size="sm" onClick={handleApplyCustomFont} className="flex-1 h-9 text-xs gap-1">
                      <Check className="h-3 w-3" /> Apply Font
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => customFontFileRef.current?.click()} className="flex-1 h-9 text-xs gap-1">
                      <Upload className="h-3 w-3" /> Upload File
                    </Button>
                    <input ref={customFontFileRef} type="file" accept=".woff,.woff2,.ttf,.otf" onChange={handleCustomFontFile} className="hidden" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Google Fonts links, .woff2/.ttf/.otf URLs, @font-face CSS, or upload a file. Stays in your browser.</p>
                </>
              )}
            </div>

            {/* ─── Font Picker (35 built-in premium fonts) ─── */}
            <div>
              <SectionLabel>Font ({LOGO_TEXT_FONTS.length} premium{logoCustomFontFamily ? ' · custom active' : ''})</SectionLabel>
              {/* Live preview of the typed text in the selected font */}
              {logoText.trim() && (() => {
                const fd = getLogoTextFont(logoTextFont);
                const firstLine = logoText.split('\n').map((l) => l.trim()).filter(Boolean)[0] ?? 'Aa';
                const famStr = logoCustomFontFamily ? sanitizeFontFamilyName(logoCustomFontFamily) : `"${fd.googleName}", ${fd.stack}`;
                return (
                  <div className="mb-1.5 rounded-md border border-border bg-muted/40 dark:bg-muted/20 px-2 py-2 text-center overflow-hidden">
                    <span
                      style={{
                        fontFamily: famStr,
                        fontWeight: logoTextBold ? 700 : 400,
                        fontStyle: logoTextItalic ? 'italic' : 'normal',
                        color: logoTextColor,
                        letterSpacing: `${logoTextLetterSpacing}px`,
                      }}
                      className="block text-lg leading-tight truncate"
                    >
                      {firstLine}
                    </span>
                  </div>
                );
              })()}
              {/* Category filter chips */}
              <div className="flex flex-wrap gap-1 mb-1.5">
                {LOGO_TEXT_FONT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setTextFontCategory(cat.key)}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${
                      textFontCategory === cat.key
                        ? `${AC.bg} ${AC.text}`
                        : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              {/* Search input */}
              <input
                type="text"
                value={textFontSearch}
                onChange={(e) => setTextFontSearch(e.target.value)}
                placeholder="Search fonts…"
                className="w-full mb-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {/* Scrollable font grid — each button rendered in its own font */}
              <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto pr-1 qrendless-scroll">
                {LOGO_TEXT_FONTS
                  .filter((f) => textFontCategory === 'all' || f.category === textFontCategory)
                  .filter((f) => !textFontSearch.trim() || f.label.toLowerCase().includes(textFontSearch.trim().toLowerCase()) || f.googleName.toLowerCase().includes(textFontSearch.trim().toLowerCase()))
                  .map((f) => {
                    const isSel = logoTextFont === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => {
                          setLogoTextFont(f.key);
                          // Kick off a background load so the next render is instant.
                          preloadLogoFont(f.key, logoTextBold, logoTextItalic);
                        }}
                        title={`${f.label} — ${f.googleName}`}
                        style={{ fontFamily: `"${f.googleName}", ${f.stack}` }}
                        className={`rounded-md border px-2 py-2 text-sm font-semibold transition-all truncate ${
                          isSel
                            ? `${AC.border} ${AC.bg} ${AC.text}`
                            : 'border-border text-muted-foreground hover:border-primary/30 hover:text-foreground'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                {LOGO_TEXT_FONTS
                  .filter((f) => textFontCategory === 'all' || f.category === textFontCategory)
                  .filter((f) => !textFontSearch.trim() || f.label.toLowerCase().includes(textFontSearch.trim().toLowerCase()) || f.googleName.toLowerCase().includes(textFontSearch.trim().toLowerCase()))
                  .length === 0 && (
                  <p className="col-span-2 text-center text-xs text-muted-foreground py-3">No fonts match your search.</p>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Premium Google Fonts · loaded on demand · works offline with fallback</p>
            </div>

            {/* ─── Color (solid + paste + gradient toggle) ─── */}
            <div>
              <div className="flex items-center justify-between">
                <SectionLabel>Text Color</SectionLabel>
                <button
                  type="button"
                  onClick={() => setLogoTextGradientEnabled(!logoTextGradientEnabled)}
                  className={`rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${
                    logoTextGradientEnabled ? `${AC.bg} ${AC.text}` : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {logoTextGradientEnabled ? 'Gradient ON' : 'Gradient OFF'}
                </button>
              </div>
              {!logoTextGradientEnabled ? (
                <div className="flex items-center gap-2">
                  <input type="color" value={colorToHex(logoTextColor) || '#111827'} onChange={(e) => setLogoTextColor(e.target.value)}
                    className="h-8 w-10 rounded border border-border cursor-pointer" />
                  <input
                    type="text"
                    value={logoTextColor}
                    onChange={(e) => setLogoTextColor(e.target.value)}
                    onBlur={(e) => handleColorPaste(e.target.value, setLogoTextColor, 'text')}
                    placeholder="#FF5733 or rgb(…)"
                    className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  {/* Gradient preset swatches */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                    {GRADIENT_PRESETS.map((gp) => (
                      <button
                        key={gp.key}
                        type="button"
                        onClick={() => handleApplyGradientPreset(gp.key)}
                        title={gp.label}
                        className="h-9 rounded border border-border transition-transform hover:scale-105"
                        style={{ background: gp.previewCss }}
                      />
                    ))}
                  </div>
                  {/* Gradient type */}
                  <div className="flex gap-1">
                    {(['linear', 'radial', 'conic'] as TextGradientType[]).map((gt) => (
                      <button
                        key={gt}
                        type="button"
                        onClick={() => setLogoTextGradientType(gt)}
                        className={`flex-1 rounded-md border px-1 py-1 text-xs font-medium capitalize transition-colors ${
                          logoTextGradientType === gt ? `${AC.border} ${AC.bg} ${AC.text}` : 'border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {gt}
                      </button>
                    ))}
                  </div>
                  {/* Angle (for linear/conic) */}
                  {logoTextGradientType !== 'radial' && (
                    <div>
                      <SectionLabel>Angle ({logoTextGradientAngle}°)</SectionLabel>
                      <Slider value={[logoTextGradientAngle]} min={0} max={360} step={15} onValueChange={([v]) => setLogoTextGradientAngle(v)} />
                    </div>
                  )}
                  {/* Color stops */}
                  <div className="space-y-1">
                    {logoTextGradientStops.map((stop, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <input type="color" value={colorToHex(stop.color) || '#8E2DE2'} onChange={(e) => handleGradientStopColor(i, e.target.value)}
                          className="h-9 w-10 rounded border border-border cursor-pointer shrink-0" />
                        <input
                          type="text"
                          value={stop.color}
                          onChange={(e) => {
                            const v = e.target.value;
                            setLogoTextGradientStops(logoTextGradientStops.map((s, idx) => idx === i ? { ...s, color: v } : s));
                          }}
                          onBlur={(e) => handleGradientStopColor(i, e.target.value)}
                          className="flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <input
                          type="number"
                          min={0}
                          max={1}
                          step={0.1}
                          value={stop.offset}
                          onChange={(e) => {
                            const v = Math.min(1, Math.max(0, parseFloat(e.target.value) || 0));
                            const next = logoTextGradientStops.map((s, idx) => idx === i ? { ...s, offset: v } : s);
                            setLogoTextGradientStops(next);
                          }}
                          className="w-12 rounded border border-border bg-background px-1 py-0.5 text-xs font-mono text-foreground"
                          title="Stop position (0–1)"
                        />
                        {logoTextGradientStops.length > 2 && (
                          <button type="button" onClick={() => handleRemoveGradientStop(i)} className="shrink-0 text-muted-foreground hover:text-destructive" title="Remove stop">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    {logoTextGradientStops.length < 4 && (
                      <button type="button" onClick={handleAddGradientStop} className="text-xs text-primary dark:text-foreground hover:underline">
                        + Add color stop
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ─── Style (Bold/Italic + Letter Spacing + Size) ─── */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLogoTextBold(!logoTextBold)}
                aria-pressed={logoTextBold}
                className={`flex h-8 w-9 items-center justify-center rounded-md border text-sm font-bold transition-colors ${
                  logoTextBold ? `${AC.border} ${AC.bg} ${AC.text}` : 'border-border text-muted-foreground hover:text-foreground'
                }`}
                title="Bold"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => setLogoTextItalic(!logoTextItalic)}
                aria-pressed={logoTextItalic}
                className={`flex h-8 w-9 items-center justify-center rounded-md border text-sm italic transition-colors ${
                  logoTextItalic ? `${AC.border} ${AC.bg} ${AC.text}` : 'border-border text-muted-foreground hover:text-foreground'
                }`}
                title="Italic"
              >
                I
              </button>
              <span className="ml-1 text-xs text-muted-foreground">Style</span>
            </div>
            <div>
              <SectionLabel>Text Size ({Math.round(logoTextSize * 100)}%)</SectionLabel>
              <Slider value={[logoTextSize]} min={0.5} max={1.5} step={0.05} onValueChange={([v]) => setLogoTextSize(v)} />
            </div>
            <div>
              <SectionLabel>Letter Spacing ({logoTextLetterSpacing}px)</SectionLabel>
              <Slider value={[logoTextLetterSpacing]} min={-3} max={12} step={0.5} onValueChange={([v]) => setLogoTextLetterSpacing(v)} />
            </div>

            {/* ─── Premium Effects (Outline / Shadow / Glow) ─── */}
            <div className="rounded-md border border-border p-2 space-y-2">
              <SectionLabel icon={<Sparkles className="h-3 w-3 text-primary" />}>Premium Effects</SectionLabel>

              {/* Outline */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">Outline</span>
                  <button type="button" onClick={() => setLogoTextOutlineEnabled(!logoTextOutlineEnabled)}
                    className={`rounded-full px-2 py-0.5 text-xs ${logoTextOutlineEnabled ? `${AC.bg} ${AC.text}` : 'bg-muted text-muted-foreground'}`}>
                    {logoTextOutlineEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                {logoTextOutlineEnabled && (
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={colorToHex(logoTextOutlineColor) || '#FFFFFF'} onChange={(e) => setLogoTextOutlineColor(e.target.value)}
                      className="h-9 w-11 rounded border border-border cursor-pointer" />
                    <input
                      type="text"
                      value={logoTextOutlineColor}
                      onChange={(e) => setLogoTextOutlineColor(e.target.value)}
                      onBlur={(e) => handleColorPaste(e.target.value, setLogoTextOutlineColor, 'outline')}
                      placeholder="#FFF"
                      className="flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-xs font-mono text-foreground"
                    />
                    <span className="text-xs text-muted-foreground">W:{logoTextOutlineWidth}</span>
                    <input type="range" min={0} max={8} step={0.5} value={logoTextOutlineWidth} onChange={(e) => setLogoTextOutlineWidth(parseFloat(e.target.value))} className="w-12" />
                  </div>
                )}
              </div>

              {/* Shadow */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">Shadow</span>
                  <button type="button" onClick={() => setLogoTextShadowEnabled(!logoTextShadowEnabled)}
                    className={`rounded-full px-2 py-0.5 text-xs ${logoTextShadowEnabled ? `${AC.bg} ${AC.text}` : 'bg-muted text-muted-foreground'}`}>
                    {logoTextShadowEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                {logoTextShadowEnabled && (
                  <div className="mt-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <input type="color" value={colorToHex(logoTextShadowColor) || '#000000'} onChange={(e) => setLogoTextShadowColor(e.target.value)}
                        className="h-9 w-11 rounded border border-border cursor-pointer" />
                      <input
                        type="text"
                        value={logoTextShadowColor}
                        onChange={(e) => setLogoTextShadowColor(e.target.value)}
                        onBlur={(e) => handleColorPaste(e.target.value, setLogoTextShadowColor, 'shadow')}
                        placeholder="#000"
                        className="flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-xs font-mono text-foreground"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-xs text-muted-foreground">
                      <label className="flex flex-col gap-0.5">Blur:{logoTextShadowBlur}
                        <input type="range" min={0} max={20} step={1} value={logoTextShadowBlur} onChange={(e) => setLogoTextShadowBlur(parseFloat(e.target.value))} />
                      </label>
                      <label className="flex flex-col gap-0.5">X:{logoTextShadowOffsetX}
                        <input type="range" min={-10} max={10} step={1} value={logoTextShadowOffsetX} onChange={(e) => setLogoTextShadowOffsetX(parseFloat(e.target.value))} />
                      </label>
                      <label className="flex flex-col gap-0.5">Y:{logoTextShadowOffsetY}
                        <input type="range" min={-10} max={10} step={1} value={logoTextShadowOffsetY} onChange={(e) => setLogoTextShadowOffsetY(parseFloat(e.target.value))} />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Glow */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">Glow (Halo)</span>
                  <button type="button" onClick={() => setLogoTextGlowEnabled(!logoTextGlowEnabled)}
                    className={`rounded-full px-2 py-0.5 text-xs ${logoTextGlowEnabled ? `${AC.bg} ${AC.text}` : 'bg-muted text-muted-foreground'}`}>
                    {logoTextGlowEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                {logoTextGlowEnabled && (
                  <div className="mt-1 flex items-center gap-2">
                    <input type="color" value={colorToHex(logoTextGlowColor) || '#a855f7'} onChange={(e) => setLogoTextGlowColor(e.target.value)}
                      className="h-9 w-11 rounded border border-border cursor-pointer" />
                    <input
                      type="text"
                      value={logoTextGlowColor}
                      onChange={(e) => setLogoTextGlowColor(e.target.value)}
                      onBlur={(e) => handleColorPaste(e.target.value, setLogoTextGlowColor, 'glow')}
                      placeholder="#a855f7"
                      className="flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-xs font-mono text-foreground"
                    />
                    <span className="text-xs text-muted-foreground">Size:{logoTextGlowSize}</span>
                    <input type="range" min={0} max={30} step={1} value={logoTextGlowSize} onChange={(e) => setLogoTextGlowSize(parseFloat(e.target.value))} className="w-12" />
                  </div>
                )}
              </div>
            </div>
          </>
          )}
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
              <input type="color" value={colorToHex(logoBgColor) || '#FFFFFF'} onChange={(e) => setLogoBgColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
              <span className="text-xs font-mono text-foreground">{logoBgColor}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <SectionLabel>Border</SectionLabel>
            <Switch checked={logoBorderEnabled} onCheckedChange={setLogoBorderEnabled} />
          </div>
          {logoBorderEnabled && (
            <div className="flex items-center gap-4">
              <input type="color" value={colorToHex(logoBorderColor) || '#FFFFFF'} onChange={(e) => setLogoBorderColor(e.target.value)}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
              <div className="flex-1">
                <Slider value={[logoBorderWidth]} min={1} max={6} step={1} onValueChange={([v]) => setLogoBorderWidth(v)} />
              </div>
              <span className="text-xs font-mono">{logoBorderWidth}px</span>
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
        <SectionLabel icon={<Frame className="h-3 w-3 text-primary" />}>Frames — 79 styles (7 categories)</SectionLabel>
        <Switch checked={frameEnabled} onCheckedChange={setFrameEnabled} />
      </div>
      {frameEnabled && (
        <>
          {/* Frame selector with SVG previews */}
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1 custom-scroll">
            {FRAME_CATEGORIES.map((cat) => (
              <div key={cat.label}>
                <SectionLabel icon={<Frame className="h-3 w-3" />}>{cat.label}</SectionLabel>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                        className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg border-2 transition-all duration-75 min-h-[72px] sm:min-h-[80px] active:scale-95 ${
                          isActive ? `${AC.border} ${AC.bg} shadow-sm` : `border-border ${AC.hover} hover:bg-muted/50`
                        }`}
                        style={{ touchAction: 'manipulation' }}
                      >
                        <div 
                          className="w-full h-12 sm:h-14 bg-white rounded ring-1 ring-border/60 overflow-hidden flex items-center justify-center"
                          dangerouslySetInnerHTML={{ __html: framePreviewHtml(tpl) }} 
                        />
                        <span className={`text-xs font-semibold leading-tight ${isActive ? AC.text : 'text-muted-foreground'}`}>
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
            {(() => {
              const selTpl = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
              if (selTpl?.hasBakedText) {
                return (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 leading-relaxed">
                    ✦ This frame has pre-designed (baked) text as default. Type your own text above to <strong>replace</strong> it. Leave empty to keep the baked text.
                  </p>
                );
              }
              return null;
            })()}
          </div>

          {/* ── Advanced Text Styling ── */}
          <div className="rounded-lg border border-primary/20 dark:border-primary/30 p-3 space-y-3 bg-primary/10 dark:bg-primary/15">
            <SectionLabel icon={<Type className="h-3 w-3 text-primary" />}>Text Typography (advanced)</SectionLabel>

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
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                {(['top', 'bottom', 'left', 'right', 'center'] as const).map((pos) => (
                  <button key={pos} type="button" onClick={() => setFrameTextPosition(pos)}
                    className={`h-8 sm:h-9 rounded-md border-2 text-xs font-medium capitalize transition-all ${frameTextPosition === pos ? AC.border + ' ' + AC.bg : 'border-border hover:bg-muted/50'}`}>
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            {/* Curve toggle + arc */}
            <div className="rounded-md border border-border/60 p-2 space-y-2">
              <div className="flex items-center justify-between">
                <SectionLabel icon={<Spline className="h-3 w-3 text-primary" />}>Curved Text (arc)</SectionLabel>
                <Switch checked={frameTextCurve} onCheckedChange={setFrameTextCurve} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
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
        <SectionLabel icon={<Sun className="h-3 w-3 text-primary" />}>Drop Shadow</SectionLabel>
        <Switch checked={shadowEnabled} onCheckedChange={setShadowEnabled} />
      </div>
      {shadowEnabled && (
        <>
          <div>
            <SectionLabel>Shadow Color</SectionLabel>
            <div className="flex items-center gap-2">
              <input type="color"
                value={(() => {
                  // <input type="color"> only supports hex. If the stored color
                  // is rgba(), extract the RGB channels and convert to hex for
                  // display. Picking a new color re-encodes as rgba with the
                  // current opacity so the alpha is preserved.
                  const m = shadowColor.match(/^rgba?\(([^)]+)\)$/i);
                  if (m) {
                    const [r, g, b] = m[1].split(',').map((s) => parseInt(s.trim(), 10));
                    return '#' + [r, g, b].map((n) => Math.max(0, Math.min(255, n || 0)).toString(16).padStart(2, '0')).join('');
                  }
                  return shadowColor.startsWith('#') ? shadowColor : '#000000';
                })()}
                onChange={(e) => {
                  const hex = e.target.value;
                  const m = shadowColor.match(/^rgba?\(([^)]+)\)$/i);
                  const a = m && m[1].split(',')[3] !== undefined ? parseFloat(m[1].split(',')[3]) : 1;
                  const r = parseInt(hex.slice(1, 3), 16);
                  const g = parseInt(hex.slice(3, 5), 16);
                  const b = parseInt(hex.slice(5, 7), 16);
                  setShadowColor(`rgba(${r}, ${g}, ${b}, ${a})`);
                }}
                className="h-8 w-10 rounded border border-border cursor-pointer" />
              <span className="text-xs font-mono text-muted-foreground">{shadowColor}</span>
            </div>
          </div>
          <div>
            <SectionLabel>Opacity ({Math.round((() => {
              const m = shadowColor.match(/^rgba?\(([^)]+)\)$/i);
              return m && m[1].split(',')[3] !== undefined ? parseFloat(m[1].split(',')[3]) : 1;
            })() * 100)}%)</SectionLabel>
            <Slider value={[(() => {
              const m = shadowColor.match(/^rgba?\(([^)]+)\)$/i);
              return m && m[1].split(',')[3] !== undefined ? parseFloat(m[1].split(',')[3]) : 1;
            })()]} min={0} max={1} step={0.05} onValueChange={([v]) => {
              const m = shadowColor.match(/^rgba?\(([^)]+)\)$/i);
              let r = 0, g = 0, b = 0;
              if (m) {
                [r, g, b] = m[1].split(',').map((s) => parseInt(s.trim(), 10));
              } else if (shadowColor.startsWith('#')) {
                r = parseInt(shadowColor.slice(1, 3), 16);
                g = parseInt(shadowColor.slice(3, 5), 16);
                b = parseInt(shadowColor.slice(5, 7), 16);
              }
              setShadowColor(`rgba(${r}, ${g}, ${b}, ${v})`);
            }} />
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
        <SectionLabel icon={<Sparkles className="h-3 w-3 text-primary" />}>Glow Effect</SectionLabel>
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
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li>• Use ECC Level H with logos and custom styles</li>
          <li>• Keep logo under 20% of QR area</li>
          <li>• Ensure high contrast between dots and background</li>
          <li>• Avoid overly complex dot patterns for small prints</li>
          <li>• Test on multiple devices before bulk printing</li>
        </ul>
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
          { keys: '4', action: 'Logo tab' },
          { keys: '5', action: 'Frame tab' },
          { keys: '6', action: 'Shadow tab' },
          { keys: '7', action: 'Glow tab' },
          { keys: '8', action: 'Scan tab' },
          { keys: '9', action: 'Keys tab' },
          { keys: 'E', action: 'Download/Export' },
          { keys: 'Ctrl+C', action: 'Copy Style' },
          { keys: 'Ctrl+V', action: 'Paste Style' },
        ].map(shortcut => (
          <div key={shortcut.keys} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{shortcut.action}</span>
            <kbd className="px-2 py-0.5 rounded bg-muted text-xs font-mono border border-border">{shortcut.keys}</kbd>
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
    'logo': renderLogoTab,
    'frame': renderFrameTab,
    'shadow-fx': renderShadowTab,
    'glow-fx': renderGlowTab,
    'scan-assure': renderScanAssureTab,
    'shortcuts': renderShortcutsTab,
  };

  // ─── Main Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4">
      {/* 9-Tab Customization Panel */}
      <div className="rounded-xl border border-border bg-card">
        {/* Tab bar — short labels on mobile, full labels on sm+ */}
        <div className="relative">
          <div className="flex overflow-x-auto border-b border-border px-0.5 sm:px-1 pt-1 gap-0 scrollbar-none flex-nowrap">
            {TAB_CONFIG.map((tab) => {
              const isActive = customizeTab === tab.key;
              return (
                <button key={tab.key} type="button"
                  onClick={() => setCustomizeTab(tab.key)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 py-1.5 sm:py-2 text-[10px] sm:text-xs font-medium rounded-t-lg transition-all whitespace-nowrap shrink-0 min-h-[40px] min-w-[36px] sm:min-w-0 ${
                    isActive
                      ? 'bg-primary/5 dark:bg-primary/10 text-primary dark:text-foreground border-b-2 border-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                  style={{ touchAction: 'manipulation' }}
                  title={tab.label}
                >
                  {tab.icon}
                  <span className='sm:hidden'>{tab.shortLabel}</span>
                  <span className='hidden sm:inline'>{tab.label}</span>
                </button>
              );
            })}
          </div>
          {/* Scroll fade indicator — hints that more tabs exist */}
          <div className="pointer-events-none absolute right-0 top-1 bottom-0 w-6 bg-gradient-to-l from-card to-transparent sm:hidden" />
        </div>

        {/* Tab content */}
        <div className="p-2 sm:p-3 h-[55vh] sm:h-[450px] overflow-y-auto scroll-smooth overscroll-contain qrendless-scroll"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          <AnimatePresence mode="wait">
            {tabRenderers[customizeTab]?.()}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
