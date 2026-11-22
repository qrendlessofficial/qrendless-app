'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo, Fragment, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Download,
  Zap,
  Shield,
  Sparkles,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Hash,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Smartphone,
  Briefcase,
  CheckCircle2,
  RotateCw,
  FileText,
  Bold,
  Italic,
  Underline,
  Square,
  Loader2,
} from '@/components/shared/sprite-icons';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import type { PDFDocumentProxy } from 'pdfjs-dist';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Numbering', desc: 'Click "Add Page Numbers" and the tool loops through every page in seconds. No waiting, no page reload, no queue. Numbers are saved inside the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: '9 Positions + Drag + Mosaic', desc: 'Tap a zone in the 3×3 grid, drag the number anywhere in the live preview, or turn on Mosaic to repeat it all over the page. A margin preset keeps it clear of the edge.', color: 'from-amber-600 to-amber-500' },
  { icon: Type, title: 'Full Style Control', desc: '17 fonts, size 8–144 pt, color, opacity, rotation, Bold, Italic, Underline, a background badge in 12 shapes (square, rounded, pill, circle, hexagon, diamond, star, flower and more), and a border. Nine formats: plain number, "Page 1", "1 of N", "1/N", "Page 1 of N", roman numerals, and letters. Number every page or only custom ranges.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Reports & Essays', desc: 'Add page numbers to a school essay or work report so a teacher or boss can cite page 3, page 7, page 12 with no guesswork.' },
  { icon: Briefcase, name: 'Contracts', desc: 'Number every page of a contract before you sign and send. Both sides can refer to the same page when something needs to be checked.' },
  { icon: Smartphone, name: 'Phone Scans', desc: 'Scans made on a phone often have no page numbers. Add them so a print-out is easy to follow and re-order if pages get mixed up.' },
  { icon: Layers, name: 'Long Books', desc: 'A 100-page book draft needs page numbers so beta readers can leave notes like "page 47, fix typo". Easy to add and re-add after edits.' },
  { icon: Globe, name: 'Web Print-outs', desc: 'A web page saved as a PDF has no page numbers. Add them before you print so the pages stay in order if dropped on the floor.' },
  { icon: Hash, name: 'Slide Decks', desc: 'A PDF slide deck for a class or talk needs page numbers so the audience can jump to a slide by number during the Q&A.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick Number, Font, Style, Position', desc: 'Numbers are pre-applied automatically — every page counts 1, 2, 3… Pick from 17 fonts, then style it: size, color, Bold, Italic, Underline, a shaped background badge (square, rounded, circle, star and more), border, opacity, rotation. Place it with the position grid, margin presets, Mosaic or drag. Choose All pages or add custom ranges like 1–3 and 7–9.' },
  { icon: FileDown, title: '3. Add Numbers and Download', desc: 'The preview grid shows every page — numbered pages light up with their real number drawn right on the page. Drag the number where you like, then click "Add Page Numbers". Download the numbered PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF page numberer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF page numberer work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through the pages and draws a small text string (the page number) at the position you pick. The font, size, style, and format are applied on every page. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All page numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What positions can I pick for page numbers?', a: 'Yes — nine zones: tap a cell in the 3×3 position grid (Top Left to Bottom Right) — the number starts at the top-right corner so it is instantly visible — or drag the number right in the live preview to place it anywhere, clicking the page to jump it there. Want all-over coverage? Turn on Mosaic and the page number repeats across the whole page in a grid. The margin setting keeps the number away from the page edge so it never gets cut off in print.' },
  { q: 'What number formats can I use?', a: 'Nine formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the number of numbered pages), "1/N", "Page 1 of N", lowercase roman numerals (i, ii, iii), uppercase roman numerals (I, II, III), lowercase letters (a, b, c), and uppercase letters (A, B, C). The format picker sits at the top of the settings panel so you choose it first — every button shows a live sample (like "Sample: Page 1 of 10"). All formats use the page number that matches the page position in the numbered run.' },
  { q: 'Can I number only specific pages?', a: 'Yes. In the "Apply to pages" section pick Custom range, set From and To (say 1 to 3), and tap Apply — add as many ranges as you need; each becomes a chip you can edit or remove with one tap. Only those pages get numbers, counted 1, 2, 3… (or i, ii, iii… for roman formats) in page order. All pages (the default) numbers every page 1, 2, 3… This is handy for numbering an appendix or a section that starts mid-document.' },
  { q: 'Can I style the numbers — bold, italic, background?', a: 'Yes. Every text style from the watermark tool is here: Bold, Italic, and Underline toggles; a background badge behind the number with its own color and padding in twelve shape presets — square, rounded, soft, pill, circle, hexagon, diamond, octagon, star, 6-point star, flower, and plus — every shape is sized so the number always fits neatly inside; a border with its own color and width; any text color; opacity from 10% to 100%; rotation from -180° to +180°; and letter spacing. The live preview shows the exact styled number before you apply.' },
  { q: 'Can I pick the font size?', a: 'Yes. The font size slider runs from 8 to 144 points. The default is 45 points — large enough to be clearly visible on any page, and the slider or a scroll/pinch on the number\'s frame in the preview lets you set exactly the size you need.' },
  { q: 'Which fonts can I use for the page numbers?', a: '17 fonts in five groups — Sans (Helvetica, Roboto, Inter, Poppins, Montserrat), Serif (Times, Playfair Display, Merriweather), Signature (Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy), Display (Lobster, Bebas Neue, Anton, Oswald) and Mono (Courier). Every button is drawn in its own typeface so you see exactly what you get. Premium fonts are embedded into the PDF right in your browser.' },
  { q: 'Can I skip the first page (cover or title)?', a: 'Yes. Switch "Apply to pages" to Custom range and add a range that starts at page 2 (say 2 to 10) — page 1 (the cover) stays clean while every numbered page counts 1, 2, 3… in order. Add as many ranges as you need.' },
  { q: 'Will the page numbers reduce PDF quality?', a: 'No. Adding page numbers is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. Only a few new text objects (the numbers) are added on top. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Position = 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
type NumFormat = 'plain' | 'page' | 'of-n' | 'slash-n' | 'page-of-n' | 'roman-lower' | 'roman-upper' | 'alpha-lower' | 'alpha-upper';
// Margin presets: distance from page edge to the page number text.
// None = flush to edge (2 pt), Small = 8 pt, Medium = 28 pt, Large = 56 pt.
type NumMargin = 'none' | 'small' | 'medium' | 'large';

const POSITION_META: Record<Position, { label: string; icon: typeof AlignLeft; align: 'left' | 'center' | 'right'; vertical: 'top' | 'middle' | 'bottom' }> = {
  'top-left': { label: 'Top Left', icon: AlignLeft, align: 'left', vertical: 'top' },
  'top-center': { label: 'Top Center', icon: AlignCenter, align: 'center', vertical: 'top' },
  'top-right': { label: 'Top Right', icon: AlignRight, align: 'right', vertical: 'top' },
  'middle-left': { label: 'Middle Left', icon: AlignLeft, align: 'left', vertical: 'middle' },
  'middle-center': { label: 'Middle Center', icon: AlignCenter, align: 'center', vertical: 'middle' },
  'middle-right': { label: 'Middle Right', icon: AlignRight, align: 'right', vertical: 'middle' },
  'bottom-left': { label: 'Bottom Left', icon: AlignLeft, align: 'left', vertical: 'bottom' },
  'bottom-center': { label: 'Bottom Center', icon: AlignCenter, align: 'center', vertical: 'bottom' },
  'bottom-right': { label: 'Bottom Right', icon: AlignRight, align: 'right', vertical: 'bottom' },
};

// 3×3 grid picker order (row-major, top → bottom) — same-to-same with the
// Add Watermark position grid.
const POSITION_OPTIONS: Position[] = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const FORMAT_META: Record<NumFormat, { label: string; sample: string }> = {
  plain: { label: '1, 2, 3...', sample: '1' },
  page: { label: 'Page 1', sample: 'Page 1' },
  'of-n': { label: '1 of N', sample: '1 of 10' },
  'slash-n': { label: '1/N', sample: '1/10' },
  'page-of-n': { label: 'Page 1 of N', sample: 'Page 1 of 10' },
  'roman-lower': { label: 'i, ii, iii... (roman)', sample: 'iii' },
  'roman-upper': { label: 'I, II, III... (ROMAN)', sample: 'III' },
  'alpha-lower': { label: 'a, b, c... (letters)', sample: 'c' },
  'alpha-upper': { label: 'A, B, C... (LETTERS)', sample: 'C' },
};

// ─── Label converters (PDFCraft "Number pages…" parity: roman + letter labels) ───
function toRomanLower(n: number): string {
  const table: Array<[number, string]> = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
  ];
  let out = '';
  let rem = Math.max(1, Math.floor(n));
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

// 1→a … 26→z, 27→aa … (spreadsheet-style letter labels)
function toAlphaLower(n: number): string {
  let out = '';
  let rem = Math.max(1, Math.floor(n));
  while (rem > 0) {
    const idx = (rem - 1) % 26;
    out = String.fromCharCode(97 + idx) + out;
    rem = Math.floor((rem - 1) / 26);
  }
  return out;
}

// Single source of truth for number label text — used by BOTH the live
// preview and the PDF engine so they always render the same string.
function formatLabel(display: number, fmt: NumFormat, total: number): string {
  switch (fmt) {
    case 'page': return `Page ${display}`;
    case 'of-n': return `${display} of ${total}`;
    case 'slash-n': return `${display}/${total}`;
    case 'page-of-n': return `Page ${display} of ${total}`;
    case 'roman-lower': return toRomanLower(display);
    case 'roman-upper': return toRomanLower(display).toUpperCase();
    case 'alpha-lower': return toAlphaLower(display);
    case 'alpha-upper': return toAlphaLower(display).toUpperCase();
    case 'plain':
    default:
      return String(display);
  }
}

// Page-edge margin (in points) for each NumMargin preset.
const MARGIN_PT: Record<NumMargin, number> = {
  none: 2,
  small: 8,
  medium: 28,
  large: 56,
};

const NUMBER_PADDING = 4; // points inside the position cell

// ─── Background-shape presets ────────────────────────────────────────────────
// Twelve presets — 6 Classic + 6 Premium, picked from a tidy 3-column grid
// (two full rows per group). Every shape goes through a PER-SHAPE
// fit rule in bgShapeBox() so the badge box is sized so the number always
// fits INSIDE the silhouette — deep silhouettes (diamond, hexagon, stars)
// expand their bounding box instead of letting the glyphs poke through the
// edges. Square-based presets keep a TRUE 1:1 square at every font size.
// The path builder below is the single source of truth: the SAME string
// feeds the PDF engine (page.drawSvgPath) and the live preview (inline SVG),
// so both render identical geometry. All shapes are symmetric about both
// axes, so the engine's y-flip inside drawSvgPath is geometry-neutral.
type BgShape = 'square' | 'rounded' | 'soft' | 'pill' | 'circle' | 'hexagon' | 'diamond' | 'octagon' | 'starburst' | 'star6' | 'flower' | 'plus';

interface BgShapeDef { id: BgShape; label: string; pw: number; ph: number }

const BG_SHAPE_GROUPS: Array<{ label: string; premium?: boolean; shapes: BgShapeDef[] }> = [
  {
    label: 'Classic',
    shapes: [
      { id: 'square', label: 'Square', pw: 18, ph: 18 },
      { id: 'rounded', label: 'Rounded', pw: 18, ph: 18 },
      { id: 'soft', label: 'Soft', pw: 18, ph: 18 },
      { id: 'pill', label: 'Pill', pw: 26, ph: 15 },
      { id: 'circle', label: 'Circle', pw: 18, ph: 18 },
      { id: 'hexagon', label: 'Hexagon', pw: 17, ph: 18 },
    ],
  },
  {
    label: 'Premium',
    premium: true,
    shapes: [
      { id: 'diamond', label: 'Diamond', pw: 20, ph: 20 },
      { id: 'octagon', label: 'Octagon', pw: 18, ph: 18 },
      { id: 'starburst', label: 'Star', pw: 21, ph: 21 },
      { id: 'star6', label: 'Star 6', pw: 17, ph: 19 },
      { id: 'flower', label: 'Flower', pw: 21, ph: 21 },
      { id: 'plus', label: 'Plus', pw: 18, ph: 18 },
    ],
  },
];

// Glyph-box ratios shared by the engine and the preview: the visual box of a
// line of text spans 0.85em above the baseline to 0.20em below it.
const ASC_RATIO = 0.85;
const DESC_RATIO = 0.20;
// Vertical center of that glyph box, as an offset ABOVE the baseline (em).
const SHAPE_LIFT_RATIO = (ASC_RATIO - DESC_RATIO) / 2;
// Silhouette depth ratios (must match the paths in shapeBoxPath).
const STAR_INNER_RATIO = 0.76;   // 12-spike Star: inner vertex radius
const STAR6_INNER_RATIO = 0.66;  // 6-point Star 6: inner vertex radius
const PLUS_ARM_RATIO = 0.33;     // Plus: arm half-width as a fraction of the half-size

// Bounding box of a background-shape preset around a text box (w×h) with
// `pad` clearance. Square-based presets force a TRUE SQUARE — side =
// max(text width, text height) + 2·pad — so the badge keeps its 1:1 shape
// at every font size. Every DEEP silhouette uses rigorous inscribed-rect
// math on the clearance box (text + pad on all sides), so the glyphs can
// never poke through an edge — including WIDE labels like "Page 1 of 20",
// which used to punch straight through the hexagon/star/octagon edges:
//   circle    — rect half-diagonal clears the radius
//   diamond   — largest axis-aligned rect in a rhombus is (w+h) diagonal based
//   hexagon   — orientation-aware: WIDE labels get a FLAT-TOP hexagon
//               (R ≥ wr/2 + 0.2887·hr), tall labels keep the classic
//               POINTY-TOP one (R = min(max(hr, wr/1.732), hr/2 + wr/3.464))
//   star      — safe circle = apothem of the inner 12-gon (0.734·R)
//   star 6    — rect must fit the flat-top hexagon through the inner
//               vertices (0.66·R)
//   octagon   — flats sit at 0.9239·(S/2) and chamfers cap x+y at 1.3066·(S/2)
//   flower    — petals sit OUTSIDE the base circle, so the circle fits text
//   plus      — narrow arms: the text must fit within one arm + cross span
function bgShapeBox(shape: BgShape, textW: number, textH: number, pad: number): { w: number; h: number } {
  const tw = Math.max(1, textW);
  const th = Math.max(1, textH);
  // Clearance box: the text box grown by `pad` on every side — the rect that
  // must fit entirely INSIDE the silhouette.
  const wr = tw + pad * 2;
  const hr = th + pad * 2;
  switch (shape) {
    case 'pill': {
      // Horizontal stadium (capsule): height hugs the text, width follows the
      // text but never drops below 1.35× the height so the pill ALWAYS reads
      // as a pill — and r = h/2 exactly, so the cap arcs are exact semicircles.
      const h = hr;
      const w = Math.max(wr, h * 1.35);
      return { w, h };
    }
    case 'circle': {
      // Rectangle-inside-circle: half-diagonal must clear the radius.
      const side = 2 * Math.hypot(wr / 2, hr / 2);
      return { w: side, h: side };
    }
    case 'diamond': {
      const side = wr + hr;
      return { w: side, h: side };
    }
    case 'hexagon': {
      if (wr >= hr) {
        // Flat-top hexagon for wide labels — the text sits across the wide
        // middle band instead of forcing a tower-tall pointy hexagon.
        const R = Math.max(wr / 2 + 0.2887 * hr, 0.5774 * hr);
        return { w: 2 * R, h: 1.732 * R };
      }
      // Pointy-top hexagon for tall labels — rect corners on the slanted
      // edges (valid only when the label is taller than wide, which the
      // branch above guarantees never reaches here with a wide label).
      const R = Math.min(Math.max(hr, wr / 1.732), hr / 2 + wr / 3.464);
      return { w: 1.732 * R, h: 2 * R };
    }
    case 'starburst': {
      // Safe circle = apothem of the inner 12-gon: inner vertices at
      // 0.76·R leave an inscribed circle of 0.76·cos(15°) = 0.734·R.
      const side = 2 * (Math.hypot(wr / 2, hr / 2) / 0.734);
      return { w: side, h: side };
    }
    case 'star6': {
      // The star's solid center is the FLAT-TOP hexagon through the inner
      // vertices (0.66·R) — the text rect must fit inside it:
      // 0.66·R ≥ wr/2 + 0.2887·hr (corner on the slant) and hr/2 ≤ 0.572·R.
      const R = Math.max((wr / 2 + 0.2887 * hr) / STAR6_INNER_RATIO, hr / (2 * 0.866 * STAR6_INNER_RATIO));
      return { w: 1.732 * R, h: 2 * R };
    }
    case 'flower': {
      // Petals bulge past the base circle (to ~1.17R), so the box covers them
      // while the BASE circle is what must contain the text.
      const R = Math.hypot(wr / 2, hr / 2);
      return { w: 2.34 * R, h: 2.34 * R };
    }
    case 'octagon': {
      // Regular octagon inscribed in the box: the flat sides sit at
      // cos(22.5°) = 0.9239·(S/2) and the chamfer edges cap x+y at
      // (cos22.5°+sin22.5°) = 1.3066·(S/2) — wide/square labels need all
      // three constraints, not just max(w, h).
      const side = Math.max(wr / 0.9239, hr / 0.9239, (wr + hr) / 1.3066);
      return { w: side, h: side };
    }
    case 'plus': {
      const armSpan = 2 * PLUS_ARM_RATIO; // usable strip width as a fraction of R
      const R = Math.min(
        Math.max(hr / armSpan, wr / 2),
        Math.max(wr / armSpan, hr / 2),
      );
      return { w: 2 * R, h: 2 * R };
    }
    default: {
      // square / rounded / soft: rect fits the axis-aligned box exactly.
      const side = Math.max(wr, hr);
      return { w: side, h: side };
    }
  }
}

// Shared sub-path: rounded rectangle (used by Rounded + Soft presets).
function roundedRectPath(hw: number, hh: number, rRatio: number): string {
  const r = Math.min(hw, hh) * rRatio;
  const f = (n: number) => (Math.round(n * 100) / 100).toString();
  return [
    `M ${f(-hw + r)} ${f(-hh)}`,
    `H ${f(hw - r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(hw)} ${f(-hh + r)}`,
    `V ${f(hh - r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(hw - r)} ${f(hh)}`,
    `H ${f(-hw + r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(-hw)} ${f(hh - r)}`,
    `V ${f(-hh + r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(-hw + r)} ${f(-hh)}`,
    'Z',
  ].join(' ');
}

// SVG path for a background-shape preset, centered at (0,0), y-down.
function shapeBoxPath(shape: BgShape, w: number, h: number): string {
  const hw = Math.max(0.5, w / 2);
  const hh = Math.max(0.5, h / 2);
  const f = (n: number) => (Math.round(n * 100) / 100).toString();
  switch (shape) {
    case 'rounded':
      return roundedRectPath(hw, hh, 0.28);
    case 'soft':
      return roundedRectPath(hw, hh, 0.45);
    case 'pill': {
      // Horizontal capsule — r = hh exactly (the box guarantees w ≥ 1.35h),
      // so each cap is an exact semicircle with no radius correction needed.
      return [
        `M ${f(-hw + hh)} ${f(-hh)}`,
        `H ${f(hw - hh)}`,
        `A ${f(hh)} ${f(hh)} 0 0 1 ${f(hw - hh)} ${f(hh)}`,
        `H ${f(-hw + hh)}`,
        `A ${f(hh)} ${f(hh)} 0 0 1 ${f(-hw + hh)} ${f(-hh)}`,
        'Z',
      ].join(' ');
    }
    case 'circle':
      return `M ${f(-hw)} 0 A ${f(hw)} ${f(hh)} 0 0 1 ${f(hw)} 0 A ${f(hw)} ${f(hh)} 0 0 1 ${f(-hw)} 0 Z`;
    case 'hexagon': {
      if (w > h) {
        // Flat-top hexagon (wide labels): vertices left/right on the x-axis,
        // flat top/bottom edges — the orientation bgShapeBox picked.
        const R = hw;
        const q = Math.min(hh, R * 0.866);
        return `M ${f(-R)} 0 L ${f(-R / 2)} ${f(-q)} L ${f(R / 2)} ${f(-q)} L ${f(R)} 0 L ${f(R / 2)} ${f(q)} L ${f(-R / 2)} ${f(q)} Z`;
      }
      const R = hh;
      const q = Math.min(hw, R * 0.866);
      return `M 0 ${f(-R)} L ${f(q)} ${f(-R / 2)} L ${f(q)} ${f(R / 2)} L 0 ${f(R)} L ${f(-q)} ${f(R / 2)} L ${f(-q)} ${f(-R / 2)} Z`;
    }
    case 'diamond':
      return `M 0 ${f(-hh)} L ${f(hw)} 0 L 0 ${f(hh)} L ${f(-hw)} 0 Z`;
    case 'octagon': {
      let d = '';
      for (let k = 0; k < 8; k += 1) {
        const ang = (Math.PI / 4) * k + Math.PI / 8; // 22.5° + k·45° — flat top/bottom/sides
        const x = Math.cos(ang) * hw;
        const y = Math.sin(ang) * hh;
        d += `${k === 0 ? 'M' : 'L'} ${f(x)} ${f(y)} `;
      }
      return `${d.trim()} Z`;
    }
    case 'starburst': {
      const spikes = 12;
      const R = Math.min(hw, hh);
      const inner = R * STAR_INNER_RATIO;
      let d = '';
      for (let k = 0; k < spikes * 2; k += 1) {
        const ang = (Math.PI * k) / spikes - Math.PI / 2;
        const rad = k % 2 === 0 ? R : inner;
        d += `${k === 0 ? 'M' : 'L'} ${f(Math.cos(ang) * rad)} ${f(Math.sin(ang) * rad)} `;
      }
      return `${d.trim()} Z`;
    }
    case 'star6': {
      const R = hh;
      const inner = R * STAR6_INNER_RATIO;
      let d = '';
      for (let k = 0; k < 12; k += 1) {
        const ang = (Math.PI / 6) * k - Math.PI / 2;
        const rad = k % 2 === 0 ? R : inner;
        d += `${k === 0 ? 'M' : 'L'} ${f(Math.cos(ang) * rad)} ${f(Math.sin(ang) * rad)} `;
      }
      return `${d.trim()} Z`;
    }
    case 'flower': {
      // 8-petal seal: base points on a circle of radius R = hh/1.17 (petals
      // bulge outward to ~1.17R), joined by outward-bulging arcs.
      const R = hh / 1.17;
      const rr = 0.42 * R;
      let d = '';
      for (let k = 0; k <= 8; k += 1) {
        const ang = (Math.PI / 4) * k - Math.PI / 2;
        const x = Math.cos(ang) * R;
        const y = Math.sin(ang) * R;
        d += k === 0 ? `M ${f(x)} ${f(y)} ` : `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x)} ${f(y)} `;
      }
      return `${d}Z`;
    }
    case 'plus': {
      const c = Math.min(hw, hh) * PLUS_ARM_RATIO; // arm half-width
      return [
        `M ${f(c)} ${f(-hh)}`,
        `L ${f(c)} ${f(-c)}`,
        `L ${f(hw)} ${f(-c)}`,
        `L ${f(hw)} ${f(c)}`,
        `L ${f(c)} ${f(c)}`,
        `L ${f(c)} ${f(hh)}`,
        `L ${f(-c)} ${f(hh)}`,
        `L ${f(-c)} ${f(c)}`,
        `L ${f(-hw)} ${f(c)}`,
        `L ${f(-hw)} ${f(-c)}`,
        `L ${f(-c)} ${f(-c)}`,
        `L ${f(-c)} ${f(-hh)}`,
        'Z',
      ].join(' ');
    }
    case 'square':
    default:
      return `M ${f(-hw)} ${f(-hh)} H ${f(hw)} V ${f(hh)} H ${f(-hw)} Z`;
  }
}

// ─── Apply-to-pages custom ranges (same-to-same with the Splitter) ──────────
// A range is a 1-based closed interval [from, to]. Ranges are clamped into
// [1, totalPages] and swapped when reversed, so a chip can never be invalid —
// the union of all chips is the set of pages that get numbered. Empty input is
// impossible; the only invalid state is "custom mode with zero chips", which
// keeps the action button disabled and shows a hint.
interface PnRange { from: number; to: number; }

function clampPnRange(from: number, to: number, total: number): PnRange {
  const totalSafe = Math.max(1, total || 1);
  let f = Math.max(1, Math.min(totalSafe, Math.round(from || 1)));
  let t = Math.max(1, Math.min(totalSafe, Math.round(to || 1)));
  if (f > t) { const tmp = f; f = t; t = tmp; }
  return { from: f, to: t };
}

function buildPnScope(ranges: PnRange[], total: number): Set<number> {
  const pages = new Set<number>();
  for (const r of ranges) {
    const { from, to } = clampPnRange(r.from, r.to, total);
    for (let p = from; p <= to; p++) pages.add(p);
  }
  return pages;
}

// ─── Stamp geometry helpers — single source of truth for the live preview
// AND the PDF engine, so the two can never drift and a badge that fits the
// page in one renderer always fits the page in the other.

// Per-side spill (VIEW points) of the rotated stamp past the text box.
interface StampInsets { left: number; right: number; top: number; bottom: number }

// Exact per-side inset of the rotated TEXT+BADGE union around the baseline-left
// anchor. The text box spans [0, textW] × [0, textH] from the anchor (baseline
// at y=0); the optional badge is centered at (textW/2, lift) — the text's
// visual-box center — and pivots on its own center, the SAME pivots the engine
// (drawSvgPath rotate) and the preview (CSS rotate) draw with. This is what
// fixes the "big text + hexagon breaks structure" bug: a long label ("Page 1
// of 10") in a deep shape used to anchor only the TEXT against the page edge,
// so the badge poked past the boundary and got chopped. With the exact union
// insets, zone anchoring, drag clamping and mosaic tiling keep the WHOLE
// badge on the page at any font size. For an unrotated badge-free stamp every
// inset is exactly 0 — the proven classic zone math is untouched there.
function stampInsets(textW: number, textH: number, badge: { w: number; h: number } | null, lift: number, rotationDeg: number): StampInsets {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const w = Math.max(0, textW);
  const h = Math.max(0, textH);
  const corners: Array<[number, number]> = [[0, 0], [w, 0], [0, h], [w, h]];
  if (badge) {
    const hw = Math.max(0, badge.w) / 2;
    const hh = Math.max(0, badge.h) / 2;
    const cx = w / 2;
    corners.push([cx - hw, lift - hh], [cx + hw, lift - hh], [cx - hw, lift + hh], [cx + hw, lift + hh]);
  }
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const [cx, cy] of corners) {
    const px = cx * cos - cy * sin;
    const py = cx * sin + cy * cos;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  return { left: -minX, right: maxX - w, top: maxY - h, bottom: -minY };
}

// Clamp a free-placed (drag/click) baseline anchor so the WHOLE stamp —
// glyphs + badge, insets included — stays inside the page. When the stamp is
// bigger than the page itself the bounds invert; collapsing to the midpoint
// centers it instead of producing an invalid range (no NaN, no half-off-page
// stamps on tiny pages).
function clampStampAnchor(ax: number, ay: number, textW: number, textH: number, ins: StampInsets, viewW: number, viewH: number): { x: number; y: number } {
  const pick = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));
  return {
    x: pick(ax, ins.left, viewW - textW - ins.right),
    y: pick(ay, ins.bottom, viewH - textH - ins.top),
  };
}

// ─── Shared zone anchor in VIEW space (x from left, baseline y up from bottom).
// Used by BOTH the live preview (anchorsForThumb) and the PDF engine. Rotation-
// and badge-aware: `ins` (stampInsets) carries the exact per-side spill of the
// rotated text+badge union, so every zone anchors the WHOLE stamp — glyphs +
// square/hexagon/star badge — against the page edge, and center/middle
// alignment centers the union EXACTLY on the page. For an unrotated badge-free
// stamp ins is all zeros and this reduces to the classic proven formulas
// (left: edge · center: (viewW−textW)/2 · right: viewW−edge−textW · etc).
function zoneAnchorV(pos: Position, textW: number, textH: number, viewW: number, viewH: number, edge: number, ins: StampInsets): { x: number; y: number } {
  const meta = POSITION_META[pos];
  let x: number;
  if (meta.align === 'left') x = edge + ins.left;
  else if (meta.align === 'center') x = (viewW - textW - ins.left - ins.right) / 2 + ins.left;
  else x = viewW - edge - textW - ins.right;
  let y: number;
  if (meta.vertical === 'top') y = viewH - edge - textH - ins.top;
  else if (meta.vertical === 'middle') y = (viewH - textH - ins.top - ins.bottom) / 2 + ins.bottom;
  else y = edge + ins.bottom;
  return { x, y };
}

// ─── Mosaic tile grid in VIEW space — same-to-same tile math as the Add
// Watermark engine: rotated bounding box as the cell footprint, centered,
// overlap-free grid with the 200-tile safety valve that stretches spacing on
// tiny stamps. Shared by the live preview and the PDF engine so both render
// the identical layout.
function mosaicTilesPt(textW: number, textH: number, rotW: number, rotH: number, viewW: number, viewH: number): Array<{ x: number; y: number }> {
  const gapX = Math.max(textH * 0.6, rotW * 0.55);
  const gapY = Math.max(textH * 0.8, rotH * 0.55);
  let stepX = Math.max(rotW + gapX, 12);
  let stepY = Math.max(rotH + gapY, 12);
  const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
  let nX = tileCount(viewW, stepX, rotW);
  let nY = tileCount(viewH, stepY, rotH);
  const MAX_TILES = 200;
  if (nX * nY > MAX_TILES) {
    const scale = Math.sqrt((nX * nY) / MAX_TILES);
    stepX *= scale;
    stepY *= scale;
    nX = tileCount(viewW, stepX, rotW);
    nY = tileCount(viewH, stepY, rotH);
  }
  const gridW = (nX - 1) * stepX + rotW;
  const gridH = (nY - 1) * stepY + rotH;
  const startX = (viewW - gridW) / 2;
  const startY = (viewH - gridH) / 2;
  const tiles: Array<{ x: number; y: number }> = [];
  for (let ix = 0; ix < nX; ix += 1) {
    for (let iy = 0; iy < nY; iy += 1) tiles.push({ x: startX + ix * stepX, y: startY + iy * stepY });
  }
  return tiles;
}

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Gray', hex: '#6B7280' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  // Hardened: a hand-typed hex ("zzz", "12", empty) can never reach pdf-lib as
  // NaN — NaN color components would silently corrupt the output PDF. Invalid
  // input falls back to black, exactly what the preview shows for bad CSS.
  const clean = (hex || '').replace('#', '').trim().toLowerCase();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/.test(full)) return { r: 0, g: 0, b: 0 };
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

// ─── Preview thumbnail grid (SAME-TO-SAME pipeline with the Splitter preview) ──
// Thumbnails render ONCE per upload with pdf.js (scale 0.4, JPEG blob URLs) and
// pages appear one-by-one as they render. Numbering state is pure UI on top, so
// taps and setting changes are instant and the preview can never drift away from
// what "Add Page Numbers" saves. Cap how many thumbnails render up front (more
// is slow on very big PDFs) — "Load more pages" renders the next batch on demand
// from the still-open pdf.js document (1000-page PDFs never render all at once).
// Each thumb also carries the page's VIEW dimensions in PDF points (pdf.js
// viewport at scale 1, /Rotate already applied) — the number stamp on the
// thumbnail is anchored with the EXACT same zone math the PDF engine draws with.
const MAX_THUMBS = 30;

interface PnThumb {
  url: string;
  pageNum: number;
  w: number; // view width in pt (scale 1)
  h: number; // view height in pt (scale 1)
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfPageNumbersClient() {
  // ─── File state (single PDF — numbering works on one document at a time) ──
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);

  // ─── Numbering settings ───
  // START AT THE UPPER CORNER: top-right, flush to the page edge (margin
  // 'none' below) and sized to be clearly visible (fontSize 45 below) — the
  // number lands where every user instantly sees and understands it, and the
  // user re-sets any of it with one tap on the grid, presets or slider.
  const [position, setPosition] = useState<Position>('top-right');
  // Numbering is PRE-APPLIED with fixed defaults: numbering starts on page 1
  // and the first numbered page shows 1. There are no start-page / first-
  // number steppers (removed as confusing UX) — custom range chips decide
  // WHICH pages get numbers, and every numbered run always counts 1, 2, 3…
  const [format, setFormat] = useState<NumFormat>('plain');
  // Page-edge margin preset — 'none' (2 pt) starts the number FLUSH at the
  // full page corner; Small / Medium / Large move it inward from there.
  const [margin, setMargin] = useState<NumMargin>('none');

  // ─── Style settings (same-to-same with the Add Watermark tool) ───
  // Font system — one shared PDF_FONTS list (standard pdf-lib fonts with real
  // Bold/Italic variants + premium TTFs embedded on apply).
  const [fontId, setFontId] = useState<string>('helvetica');
  // 45 pt default — big and clean in the preview on any page size; the slider
  // (8–144 pt) and the frame wheel/pinch zoom let the user set their own size.
  const [fontSize, setFontSize] = useState<number>(45);
  const [color, setColor] = useState<string>('#000000');
  const [opacity, setOpacity] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [bold, setBold] = useState<boolean>(false);
  const [italic, setItalic] = useState<boolean>(false);
  const [underline, setUnderline] = useState<boolean>(false);
  // Background box behind the number (drawn as a filled rectangle).
  const [bgEnabled, setBgEnabled] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [bgPadding, setBgPadding] = useState<number>(4);
  // Shape preset for the background badge (square by default — always a true
  // 1:1 square, never a stretched rectangle).
  const [bgShape, setBgShape] = useState<BgShape>('square');
  // Border around the number box (rectangle outline).
  const [borderEnabled, setBorderEnabled] = useState<boolean>(false);
  const [borderColor, setBorderColor] = useState<string>('#000000');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  // Letter spacing (tracking) — drawn per character (see pdf-text-tracking).
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  // Mosaic — repeat the page number across the whole page (position ignored).
  const [mosaic, setMosaic] = useState<boolean>(false);
  // Free placement anchor in VIEW-space points (drag/click in the preview).
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingStamp, setIsDraggingStamp] = useState<boolean>(false);

  // ─── Page targeting: number ALL pages (default) or only custom ranges ────
  // 'all' numbers every page 1, 2, 3… 'custom' numbers the union of the
  // added range chips (From–To + Add, Splitter pattern); chips are clamped
  // into the document and reversed ranges auto-swap, so a chip can never be
  // invalid. In custom mode the chips decide the pages, numbered 1, 2, 3…
  // in order.
  const [pageScope, setPageScope] = useState<'all' | 'custom'>('all');
  const [pnRanges, setPnRanges] = useState<PnRange[]>([]);
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(1);
  // Index of the range chip currently being edited (tap a chip → its numbers
  // load into the inputs → Apply turns into Update and rewrites THAT range in
  // place, same-to-same with the Splitter). Tap the chip again to cancel.
  const [editingPnIdx, setEditingPnIdx] = useState<number | null>(null);

  // ─── Splitter-style preview grid (same-to-same page boxes) ───
  const [thumbs, setThumbs] = useState<PnThumb[]>([]);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  // Bumped by the "Retry page previews" button — re-runs thumbnail generation
  // after a failure instead of leaving a dead empty grid (no silent dead-end).
  const [thumbRetryNonce, setThumbRetryNonce] = useState<number>(0);

  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)

  // Scope for the loaded document — null = all pages from page 1.
  // ─── Per-page numbering map (drives the WHOLE preview grid) ───
  // pageNum → the display number that page shows; a page missing from the map
  // stays clean (no number, not lit). The SAME computation the PDF
  // engine runs (all pages / custom chips), so the preview can never disagree
  // with the output. Rebuilt only when a numbering input actually changes.
  const displayMap = useMemo(() => {
    const m = new Map<number, number>();
    if (!numPages) return m;
    if (pageScope === 'custom') {
      const scope = buildPnScope(pnRanges, numPages);
      let count = 0;
      for (let p = 1; p <= numPages; p++) {
        if (scope.has(p)) {
          count++;
          m.set(p, count);
        }
      }
    } else {
      for (let p = 1; p <= numPages; p++) m.set(p, p);
    }
    return m;
  }, [numPages, pageScope, pnRanges]);
  const numberedCount = displayMap.size;
  const pageScopeInvalid = pageScope === 'custom' && numberedCount === 0;
  // The number text each END of the numbered run shows — the two hidden
  // measurer spans render exactly these so per-page stamp widths interpolate
  // between them ("1" vs "10" digit growth) without measuring every page.
  const firstDisplay = numberedCount > 0 ? 1 : null;
  const lastDisplay = numberedCount > 0 ? numberedCount : null;
  const firstText = firstDisplay !== null ? formatLabel(firstDisplay, format, numberedCount) : '';
  const lastText = lastDisplay !== null ? formatLabel(lastDisplay, format, numberedCount) : '';
  // Custom range LIVE typing preview (same-to-same with the Splitter): the
  // From/To numbers the user is typing right now light their pages in the grid
  // with a dashed border — every keystroke updates instantly, before Apply.
  const pendingRangePages = useMemo(() => {
    if (pageScope !== 'custom' || !numPages) return [] as number[];
    const { from, to } = clampPnRange(rangeFrom, rangeTo, numPages);
    const pages: number[] = [];
    for (let p = from; p <= to; p++) pages.push(p - 1);
    return pages;
  }, [pageScope, numPages, rangeFrom, rangeTo]);
  const pendingRangeSet = useMemo(() => new Set<number>(pendingRangePages), [pendingRangePages]);
  const pendingRangeLabel = pendingRangePages.length > 0
    ? (pendingRangePages.length === 1
        ? `page ${pendingRangePages[0] + 1}`
        : `pages ${pendingRangePages[0] + 1}–${pendingRangePages[pendingRangePages.length - 1] + 1}`)
    : 'no pages';

  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  // Session epoch — bumped on every new file / reset / unmount. In-flight async
  // work (thumbnail batches, the numbering engine) captures the epoch at start
  // and aborts instead of writing stale state when the session changed under
  // it: no ghost results after Back, no post-reset thumbnails, no leaked blobs.
  const sessionRef = useRef(0);
  // Detaches document-level drag listeners if the component unmounts mid-drag
  // (no leaked listeners, no stuck grab cursor).
  const dragCleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => () => {
    sessionRef.current += 1;
    dragCleanupRef.current?.();
    dragCleanupRef.current = null;
  }, []);
  const resultBlobUrlRef = useRef<string | null>(null);
  // ─── Splitter-style thumbnail pipeline (same-to-same) ───
  // Incremental thumbnails: one pdf.js document stays open so "Load more
  // pages" can render the next batch without re-parsing the file (500/1000
  // page PDFs).
  const thumbUrlsRef = useRef<string[]>([]);
  const thumbDocRef = useRef<PDFDocumentProxy | null>(null);
  const thumbNextRef = useRef<number>(1);

  const destroyThumbDoc = useCallback(() => {
    const doc = thumbDocRef.current;
    thumbDocRef.current = null;
    thumbNextRef.current = 1;
    if (doc) { try { doc.destroy(); } catch { /* ignore */ } }
  }, []);

  // Render one page of a pdf.js document to a JPEG blob URL (Splitter
  // pattern). Also captures the page's VIEW dimensions (scale-1 viewport,
  // /Rotate already applied) — the number stamp on the thumbnail anchors
  // with the EXACT same zone math the PDF engine draws with, per page.
  const renderThumbFromDoc = useCallback(async (doc: PDFDocumentProxy, pageNum: number): Promise<PnThumb | null> => {
    const page = await doc.getPage(pageNum);
    const viewportBase = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 0.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return { url: URL.createObjectURL(blob), pageNum, w: viewportBase.width, h: viewportBase.height };
  }, []);

  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);

  // ─── Grid cell measurement ───
  // One ResizeObserver on the FIRST thumbnail's square area measures the cell
  // inner size (every cell in the grid is identical) — the stamp overlay uses
  // it to place the number exactly over the displayed thumbnail image.
  const [cellInnerPx, setCellInnerPx] = useState<number>(0);
  const cellRoRef = useRef<ResizeObserver | null>(null);
  // The ref is passed as a fresh INLINE arrow on every render, so React
  // detaches + reattaches the observer each time the grid re-renders and the
  // measurement is ALWAYS taken from the live layout — a stale measurement
  // (e.g. taken mid-load at a different column count) used to leave every
  // stamp overlay scaled wrong against the page images.
  const attachCellMeasure = useCallback((el: HTMLDivElement | null) => {
    cellRoRef.current?.disconnect();
    cellRoRef.current = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        const h = entries[0]?.contentRect?.height ?? 0;
        const s = Math.min(w, h);
        setCellInnerPx((prev) => (Math.abs(prev - s) < 0.5 ? prev : s));
      });
      ro.observe(el);
      cellRoRef.current = ro;
    }
  }, []);

  // ─── Measured number-label width in PT ───
  // The two hidden measurer spans render at font-size = fontSize px, i.e.
  // 1px = 1pt, so their pixel width IS the PDF point width the engine will
  // draw. first/last = the narrowest and widest label in the numbered run;
  // per-page widths interpolate between them by label length ("1" vs "10"
  // digit growth) without measuring every page. Right/center/middle zone
  // anchoring and every Mosaic tile hug the REAL glyphs instead of a
  // char-count guess.
  const [textWptFirst, setTextWptFirst] = useState<number | null>(null);
  const [textWptLast, setTextWptLast] = useState<number | null>(null);
  const measFirstRef = useRef<HTMLSpanElement | null>(null);
  const measLastRef = useRef<HTMLSpanElement | null>(null);

  const stampDragMovedRef = useRef<boolean>(false);
  const stampPinchRef = useRef<{ d0: number; s0: number } | null>(null);
  // Live font-size mirror for gesture handlers (pinch zoom reads the current
  // value without re-binding listeners mid-gesture).
  const fontSizeRef = useRef<number>(fontSize);
  fontSizeRef.current = fontSize;
  // Callback ref: binds the non-passive wheel listener used for frame zoom
  // to the grid container (see stampWheelHandlerRef). The bound-ref guard
  // keeps exactly ONE listener even when React StrictMode mounts → unmounts
  // → remounts the same DOM node in dev (otherwise every wheel tick zoomed
  // twice).
  const stampWheelBoundRef = useRef<{ el: HTMLDivElement; fn: (e: WheelEvent) => void } | null>(null);
  const attachGridWheel = useCallback((el: HTMLDivElement | null) => {
    if (stampWheelBoundRef.current) {
      stampWheelBoundRef.current.el.removeEventListener('wheel', stampWheelBoundRef.current.fn);
      stampWheelBoundRef.current = null;
    }
    if (el) {
      const fn = (e: WheelEvent) => stampWheelHandlerRef.current(e);
      el.addEventListener('wheel', fn, { passive: false });
      stampWheelBoundRef.current = { el, fn };
    }
  }, []);
  // Cache for fetched custom-font TTF ArrayBuffers — keyed by font id. The
  // PDFFont objects themselves are tied to a specific PDFDocument and can't
  // be cached, but the raw bytes can be reused across operations.
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());

  const fontDef: FontDef = getFontById(fontId);

  // Auto-close the mobile settings drawer whenever the workspace leaves the file state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      destroyThumbDoc();
    };
  }, [destroyThumbDoc]);

  // ─── Generate page thumbnails for the preview grid (SAME-TO-SAME with the
  // Splitter preview): pdf.js renders each page to a canvas → JPEG blob URL.
  // Pages appear one-by-one as they render, so even big PDFs show progress.
  // The pdf.js document STAYS OPEN so "Load more pages" can render the next
  // batch on demand — a 1000-page PDF never renders all thumbnails up front.
  useEffect(() => {
    if (!pdfFile || !numPages || numPages <= 0) return;
    let cancelled = false;
    const ep = sessionRef.current;
    // Clean any previous thumbnails before regenerating
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(true);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await pdfFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        destroyThumbDoc();
        thumbDocRef.current = pdf;
        thumbNextRef.current = 1;
        const total = Math.min(pdf.numPages, MAX_THUMBS);
        const newThumbs: PnThumb[] = [];
        for (let i = 1; i <= total; i++) {
          if (cancelled) return;
          const thumb = await renderThumbFromDoc(pdf, i);
          if (thumb && !cancelled && sessionRef.current === ep) {
            newThumbs.push(thumb);
            setThumbs([...newThumbs]);
          }
        }
        thumbNextRef.current = total + 1;
      } catch {
        // Thumbnail generation is best-effort — the settings still work fully,
        // and the empty grid shows a one-tap "Retry page previews" button
        // (no silent dead-end).
        if (!cancelled && sessionRef.current === ep) setThumbs([]);
      } finally {
        if (!cancelled && sessionRef.current === ep) setIsGeneratingThumbs(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile, numPages, renderThumbFromDoc, destroyThumbDoc, thumbRetryNonce]);

  // ─── Load more thumbnails on demand (big PDFs: 500/1000 pages) ───
  // Renders the next MAX_THUMBS pages from the still-open pdf.js document.
  const loadMoreThumbs = useCallback(() => {
    const doc = thumbDocRef.current;
    if (!doc || isGeneratingThumbs) return;
    const from = thumbNextRef.current;
    const to = Math.min(from + MAX_THUMBS - 1, doc.numPages);
    if (from > doc.numPages || to < from) return;
    const ep = sessionRef.current;
    thumbNextRef.current = to + 1;
    void (async () => {
      setIsGeneratingThumbs(true);
      const batch: PnThumb[] = [];
      for (let i = from; i <= to; i += 1) {
        if (sessionRef.current !== ep) break;
        try {
          const thumb = await renderThumbFromDoc(doc, i);
          if (thumb) batch.push(thumb);
        } catch {
          break;
        }
      }
      if (sessionRef.current === ep) {
        if (batch.length > 0) setThumbs((prev) => [...prev, ...batch]);
        setIsGeneratingThumbs(false);
      } else {
        // Session changed mid-batch (reset/new file) — free the rendered
        // blobs immediately instead of leaking them.
        batch.forEach((t) => URL.revokeObjectURL(t.url));
      }
    })();
  }, [isGeneratingThumbs, renderThumbFromDoc]);

  // ─── Preview font CSS (shared by the measurer spans and every stamp) ───
  const previewCss = getPreviewFontCss(fontDef, bold, italic);
  // Premium fonts ship one weight — the browser synthesizes bold/italic the
  // same way the PDF engine simulates them (fill+stroke / slant), so what you
  // see matches the output. Standard fonts get their real CSS B/I.
  const effPreviewCss = fontDef.source === 'custom'
    ? { fontFamily: previewCss.fontFamily, fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }
    : previewCss;

  // Measure the REAL rendered text width (two spans, settled before paint).
  useLayoutEffect(() => {
    const a = measFirstRef.current;
    const b = measLastRef.current;
    if (!a || !b) return;
    const wa = a.getBoundingClientRect().width; // fractional — offsetWidth rounds
    const wb = b.getBoundingClientRect().width;
    setTextWptFirst((prev) => (prev !== null && Math.abs(prev - wa) < 0.5 ? prev : wa));
    setTextWptLast((prev) => (prev !== null && Math.abs(prev - wb) < 0.5 ? prev : wb));
  }, [firstText, lastText, fontId, bold, italic, letterSpacing, fontSize]);

  // Per-page label width in pt — linear interpolation between the measured
  // first/last widths by label length (digits grow near-uniformly; formats
  // with a fixed prefix keep the error sub-pixel).
  const textWidthPtFor = useCallback((text: string): number => {
    if (textWptFirst === null || textWptLast === null) return 0;
    const lenA = firstText.length;
    const lenB = lastText.length;
    if (lenB <= lenA) return textWptFirst;
    const t = Math.max(0, Math.min(1, (text.length - lenA) / (lenB - lenA)));
    return textWptFirst + (textWptLast - textWptFirst) * t;
  }, [textWptFirst, textWptLast, firstText, lastText]);

  // px-per-pt scale of the DISPLAYED thumbnail image inside its square cell:
  // the canvas is rendered at scale 0.4 and the browser fits it into the
  // square (object-contain behavior: capped by min(1, S/natW, S/natH)).
  const imgScaleFor = useCallback((t: PnThumb): number => {
    const natScale = 0.4;
    if (cellInnerPx <= 0) return natScale;
    const natW = Math.max(1, t.w * natScale);
    const natH = Math.max(1, t.h * natScale);
    return natScale * Math.min(1, cellInnerPx / natW, cellInnerPx / natH);
  }, [cellInnerPx]);

  // pt→px anchor computation for ONE thumbnail — EXACT same zone/tile math
  // as the drawing engine (handleAddNumbers), scaled into the thumb image's
  // pixel space (origin = the displayed image's top-left). In PDF space the
  // anchor (vx, vy) sits at the number's baseline-left; here it becomes a
  // top-left pixel position (the span lifts its baseline onto it). The page
  // margin preset feeds the same edge the engine uses, and customPos is
  // clamped to THIS page's view dims — pages of different sizes clamp like
  // the engine does, so the preview and the output agree on every page.
  const anchorsForThumb = useCallback((t: PnThumb, textWpt: number): Array<{ x: number; y: number }> => {
    const scale = imgScaleFor(t);
    if (scale <= 0 || t.w <= 0 || t.h <= 0) return [];
    const edge = MARGIN_PT[margin] + NUMBER_PADDING;
    // Badge-aware stamp geometry — EXACT same stampInsets / zone-anchor /
    // clamp / mosaic math as the PDF engine below, so a deep badge (hexagon,
    // star) around a long label ("Page 1 of 10") stays fully ON the page in
    // the preview exactly like the saved output — no chopping at the page
    // edge at any font size.
    const badge = bgEnabled || borderEnabled
      ? bgShapeBox(bgShape, textWpt, fontSize * (ASC_RATIO + DESC_RATIO), Math.max(0, bgPadding))
      : null;
    const ins = stampInsets(textWpt, fontSize, badge, SHAPE_LIFT_RATIO * fontSize, rotation);
    const unionW = textWpt + ins.left + ins.right;
    const unionH = fontSize + ins.top + ins.bottom;
    const toDisp = (vx: number, vy: number) => ({ x: vx * scale, y: t.h * scale - vy * scale });
    if (!mosaic && customPos) {
      // Free placement (drag/click in the preview) — clamped with the SAME
      // badge-aware clamp the engine applies, so preview and output agree.
      const clamped = clampStampAnchor(customPos.x, customPos.y, textWpt, fontSize, ins, t.w, t.h);
      return [toDisp(clamped.x, clamped.y)];
    }
    if (mosaic) {
      // Same centered, overlap-free TEXT+BADGE tile grid as the engine (incl.
      // the 200-tile safety valve), shifted so the whole badge stays inside
      // the page; the clamp centers a page-sized badge symmetrically when it
      // cannot fully fit.
      return mosaicTilesPt(unionW, unionH, unionW, unionH, t.w, t.h).map((tile) => {
        const safe = clampStampAnchor(tile.x + ins.left, tile.y + ins.bottom, textWpt, fontSize, ins, t.w, t.h);
        return toDisp(safe.x, safe.y);
      });
    }
    const anchor = zoneAnchorV(position, textWpt, fontSize, t.w, t.h, edge, ins);
    // Safety clamp: for a normal stamp the zone anchor already satisfies the
    // bounds (badge flush at the edge — clamp is a no-op), but when the badge
    // is larger than the page itself the raw zone math would push the anchor
    // NEGATIVE and chop the shape off one side. The clamp centers it
    // symmetrically instead — the shape stays whole and the spill is even.
    const safe = clampStampAnchor(anchor.x, anchor.y, textWpt, fontSize, ins, t.w, t.h);
    return [toDisp(safe.x, safe.y)];
  }, [imgScaleFor, margin, rotation, mosaic, customPos, position, fontSize, bgEnabled, borderEnabled, bgShape, bgPadding]);

  // Style for a thumbnail's number stamp — mirrors what the engine draws:
  // real font (CSS B/I for standard fonts, browser-synthesized for premium),
  // scaled underline/spacing, and rotation around the text's own baseline-left
  // point (the exact pivot pdf-lib uses). `top` is the BASELINE position;
  // translateY(-78%) lifts the line box so its baseline (~78% down, same
  // empirical ratio as the Add Text overlay) sits exactly on that point, then
  // rotate pivots around it — pdf-lib's drawText rotates around the pen anchor
  // too, so glyphs land where the PDF puts them. The background/border box is
  // NOT styled here anymore: when a background or border is on, the shape
  // preset renders as an inline SVG placed behind this span (exact same path
  // string the PDF engine draws), so preview and output stay pixel-identical.
  const stampStyleAt = (ax: number, ay: number, scale: number): React.CSSProperties => ({
    position: 'absolute',
    left: `${ax}px`,
    top: `${ay}px`,
    transformOrigin: '0 78%',
    transform: `translateY(-78%)${rotation !== 0 ? ` rotate(${-rotation}deg)` : ''}`,
    fontFamily: effPreviewCss.fontFamily,
    fontWeight: effPreviewCss.fontWeight,
    fontStyle: effPreviewCss.fontStyle,
    fontSize: `${fontSize * scale}px`,
    color,
    opacity: Math.max(0, Math.min(1, opacity / 100)),
    whiteSpace: 'pre',
    lineHeight: 1.2,
    letterSpacing: letterSpacing !== 0 ? `${letterSpacing * scale}px` : undefined,
    textDecorationLine: underline ? 'underline' : undefined,
    textDecorationThickness: `${Math.max(1, (fontSize * scale) / 18)}px`,
    textUnderlineOffset: `${fontSize * scale * 0.08}px`,
    pointerEvents: 'none',
  });

  // Straight selection frame around the ROTATED number on a thumbnail —
  // rotated-AABB math around the baseline-left anchor. (wPt, hPt) is the box
  // being framed (text box, or the shape badge when a background/border is
  // on) and liftPt is its center height above the baseline. Grown to a
  // minimum 24px touch target so even a tiny 12pt stamp stays grabbable.
  const frameForThumb = (a: { x: number; y: number }, wPt: number, hPt: number, liftPt: number, scale: number, padPx: number) => {
    const phi = (-rotation * Math.PI) / 180;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    const w = wPt * scale;
    const h = hPt * scale;
    const lift = liftPt * scale;
    const halfW = (w * Math.abs(cosP) + h * Math.abs(sinP)) / 2 + padPx;
    const halfH = (w * Math.abs(sinP) + h * Math.abs(cosP)) / 2 + padPx;
    const cx = a.x + (w / 2) * cosP + lift * sinP;
    const cy = a.y + (w / 2) * sinP - lift * cosP;
    return {
      left: cx - Math.max(halfW, 12),
      top: cy - Math.max(halfH, 12),
      width: Math.max(halfW * 2, 24),
      height: Math.max(halfH * 2, 24),
    };
  };

  // Find the thumbnail <img> for an event target — the drag/click mapping
  // uses the img's on-screen rect because it IS the displayed page (exact in
  // every case, no fit math needed).
  const thumbImgFromEvent = useCallback((target: EventTarget | null): { img: HTMLImageElement; thumb: PnThumb } | null => {
    if (!(target instanceof Element)) return null;
    const cell = target.closest('[data-pn-thumb]');
    if (!cell) return null;
    const img = cell.querySelector('img[data-pn-page-img]');
    if (!(img instanceof HTMLImageElement)) return null;
    const pageNum = Number(cell.getAttribute('data-pn-thumb'));
    const thumb = thumbs.find((t) => t.pageNum === pageNum) ?? null;
    return thumb ? { img, thumb } : null;
  }, [thumbs]);

  // client coordinate → view-space pt on a thumbnail (clamped to the page).
  const thumbClientToPt = useCallback((img: HTMLImageElement, thumb: PnThumb, clientX: number, clientY: number) => {
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(thumb.w, ((clientX - rect.left) / rect.width) * thumb.w)),
      y: Math.max(0, Math.min(thumb.h, thumb.h - ((clientY - rect.top) / rect.height) * thumb.h)),
    };
  }, []);

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    // New session — in-flight applies / thumbnail batches from the previous
    // file abort at their next checkpoint instead of writing stale state.
    sessionRef.current += 1;
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    // A new file invalidates the preview grid (thumbnails regenerate for the
    // new document — same-to-same with the Splitter's upload flow).
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(false);
    destroyThumbDoc();
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, [destroyThumbDoc]);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // When any option changes, clear previous result so the user re-runs
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setError(null);
  }, []);

  // ─── Custom-range chip actions (declared here because they clear the
  // stale result). Add the From–To inputs as a range chip (clamped +
  // swapped like the Splitter), then auto-advance the inputs to the next
  // page so adding "1–3" then "4–6" is two taps. Enter in either input
  // adds too. EDIT (same-to-same with the Splitter): tapping an applied chip
  // loads its numbers into the inputs — Apply becomes Update and changes
  // THAT range in place, so fixing a mistake never means remove-and-retype.
  const addPnRange = useCallback(() => {
    if (!numPages) return;
    const r = clampPnRange(rangeFrom, rangeTo, numPages);
    if (editingPnIdx !== null) {
      setPnRanges((prev) => prev.map((old, i) => (i === editingPnIdx ? r : old)));
      setEditingPnIdx(null);
    } else {
      setPnRanges((prev) => [...prev, r]);
    }
    const next = Math.min(numPages, r.to + 1);
    setRangeFrom(next);
    setRangeTo(next);
    clearResult();
  }, [numPages, rangeFrom, rangeTo, editingPnIdx, clearResult]);
  // Tap a chip to edit it; tap it again to cancel the edit.
  const startEditPnRange = useCallback((index: number) => {
    const r = pnRanges[index];
    if (!r) return;
    setRangeFrom(r.from);
    setRangeTo(r.to);
    setEditingPnIdx((cur) => (cur === index ? null : index));
    clearResult();
  }, [pnRanges, clearResult]);
  const removePnRange = useCallback((idx: number) => {
    setPnRanges((prev) => prev.filter((_, i) => i !== idx));
    // Keep the editing pointer consistent with the shifted list.
    setEditingPnIdx((cur) => (cur === null ? null : cur === idx ? null : cur > idx ? cur - 1 : cur));
    clearResult();
  }, [clearResult]);
  const clearPnRanges = useCallback(() => {
    setPnRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    setEditingPnIdx(null);
    clearResult();
  }, [clearResult]);

  // ─── Entering Custom range PRE-ADDS a full "1–N" chip ───
  // Page numbers must be pre-applied the moment the mode switches — zero
  // typing, zero dead-end. An empty custom scope used to disable the action
  // button and force manual range typing for every stretch of pages on big
  // PDFs; now the switch lands on a ready full-document chip the user can
  // tap to edit into any sub-range (Apply → Update flow) or Clear all to
  // deliberately start from an empty slate.
  const enterCustomScope = useCallback(() => {
    setPageScope('custom');
    setEditingPnIdx(null);
    setPnRanges((prev) => (prev.length > 0 || !numPages ? prev : [{ from: 1, to: numPages }]));
    clearResult();
  }, [numPages, clearResult]);

  const onFormatChange = useCallback((v: NumFormat) => { setFormat(v); clearResult(); }, [clearResult]);
  const onMarginChange = useCallback((v: NumMargin) => { setMargin(v); clearResult(); }, [clearResult]);
  // Font size — clamped to the slider range (8–144) and clears any stale
  // result, exactly like every other styling control (no silent stale
  // downloads after dragging the slider).
  const onFontSizeChange = useCallback((v: number) => {
    const n = Math.max(8, Math.min(144, Math.round(Number.isFinite(v) ? v : 45)));
    setFontSize(n);
    clearResult();
  }, [clearResult]);
  // Zoom the number straight from the preview frame (wheel / pinch) —
  // clamps match the slider (font 8–144 pt).
  const zoomStampSize = useCallback((steps: number) => {
    setFontSize((fs) => Math.max(8, Math.min(144, Math.round(fs + steps))));
    clearResult();
  }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onPositionChange = useCallback((v: Position) => { setPosition(v); setCustomPos(null); clearResult(); }, [clearResult]);
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onMosaicChange = useCallback((v: boolean) => { setMosaic(v); clearResult(); }, [clearResult]);
  const onFontChange = useCallback((v: string) => { setFontId(v); clearResult(); }, [clearResult]);
  const onBoldChange = useCallback((v: boolean) => { setBold(v); clearResult(); }, [clearResult]);
  const onItalicChange = useCallback((v: boolean) => { setItalic(v); clearResult(); }, [clearResult]);
  const onUnderlineChange = useCallback((v: boolean) => { setUnderline(v); clearResult(); }, [clearResult]);
  const onBgEnabledChange = useCallback((v: boolean) => { setBgEnabled(v); clearResult(); }, [clearResult]);
  const onBgColorChange = useCallback((v: string) => { setBgColor(v); clearResult(); }, [clearResult]);
  const onBgPaddingChange = useCallback((v: number) => { setBgPadding(v); clearResult(); }, [clearResult]);
  const onBgShapeChange = useCallback((v: BgShape) => { setBgShape(v); clearResult(); }, [clearResult]);
  const onBorderEnabledChange = useCallback((v: boolean) => { setBorderEnabled(v); clearResult(); }, [clearResult]);
  const onBorderColorChange = useCallback((v: string) => { setBorderColor(v); clearResult(); }, [clearResult]);
  const onBorderWidthChange = useCallback((v: number) => { setBorderWidth(v); clearResult(); }, [clearResult]);
  const onLetterSpacingChange = useCallback((v: number) => { setLetterSpacing(v); clearResult(); }, [clearResult]);

  // ─── Drag / click placement on the preview grid ───
  // Click any page box to JUMP the number there (fast placement); dragging a
  // stamp frame fine-tunes; two-finger pinch or wheel on a frame resizes.
  const handleThumbClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mosaic || isDraggingStamp || stampDragMovedRef.current) return;
    const hit = thumbImgFromEvent(e.target);
    if (!hit) return;
    const pt = thumbClientToPt(hit.img, hit.thumb, e.clientX, e.clientY);
    if (!pt) return;
    setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    clearResult();
  }, [mosaic, isDraggingStamp, thumbImgFromEvent, thumbClientToPt, clearResult]);

  // Drag / pinch a stamp frame: mousedown/touchstart on it → document-level
  // move updates the anchor in real time, release ends. The cursor becomes
  // the number's anchor point. Starting with TWO fingers is a pinch-zoom
  // instead of a drag — the finger distance scales the font size (8–144 pt
  // clamp).
  const handleStampDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic) return;
    e.preventDefault();
    e.stopPropagation();
    stampDragMovedRef.current = false;
    setIsDraggingStamp(true);
    const startTouches = 'touches' in e ? Array.from(e.touches) : null;
    if (startTouches && startTouches.length >= 2) {
      stampPinchRef.current = {
        d0: Math.max(1, Math.hypot(startTouches[0].clientX - startTouches[1].clientX, startTouches[0].clientY - startTouches[1].clientY)),
        s0: fontSizeRef.current,
      };
    }
    const twoFingerDist = (ev: MouseEvent | TouchEvent) => {
      if (!('touches' in ev) || ev.touches.length < 2) return 0;
      return Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY);
    };
    const onMove = (ev: MouseEvent | TouchEvent) => {
      stampDragMovedRef.current = true;
      if (stampPinchRef.current) {
        // Pinch-zoom in progress: finger distance scales the font size.
        const d = twoFingerDist(ev);
        if (d > 0) {
          const scaled = Math.round((stampPinchRef.current.s0 * d) / stampPinchRef.current.d0);
          setFontSize(Math.max(8, Math.min(144, scaled)));
          clearResult();
        }
        return;
      }
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : (ev as MouseEvent).clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : (ev as MouseEvent).clientY;
      const hit = thumbImgFromEvent(ev.target);
      if (!hit) return;
      const pt = thumbClientToPt(hit.img, hit.thumb, mx, my);
      if (!pt) return;
      setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    };
    const detach = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      stampPinchRef.current = null;
      dragCleanupRef.current = null;
      detach();
      if (stampDragMovedRef.current) clearResult();
      // Reset the moved-flag AFTER the click event that trails this mouseup
      // has been seen (the click handler uses it to ignore drag-ending
      // clicks) — otherwise every later click-to-jump stays blocked.
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
    };
    // Registered so an unmount mid-drag always detaches the document-level
    // listeners (no leaked listeners, no stuck drag state).
    dragCleanupRef.current = () => {
      setIsDraggingStamp(false);
      stampPinchRef.current = null;
      detach();
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [mosaic, thumbImgFromEvent, thumbClientToPt, clearResult]);

  // Wheel zoom on a stamp frame — zooms ONLY when the cursor hovers the
  // frame itself (checked via [data-stamp-frame]); elsewhere the grid
  // scrolls normally. Attached as a non-passive native listener on the grid
  // container (React's root wheel listener is passive, so preventDefault
  // inside onWheel would not stop the scroll). The handler reads fresh state
  // through a ref because the grid outlives re-renders.
  const stampWheelHandlerRef = useRef<(e: WheelEvent) => void>(() => {});
  stampWheelHandlerRef.current = (e: WheelEvent) => {
    if (mosaic) return;
    if (!(e.target instanceof Element) || !e.target.closest('[data-stamp-frame]')) return;
    e.preventDefault();
    zoomStampSize(e.deltaY < 0 ? 2 : -2);
  };

  // ─── Add page numbers (100% browser-based via pdf-lib) ───
  // Same drawing engine as the Add Watermark tool: standard fonts with real
  // Bold/Italic variants, premium TTF fonts embedded via @pdf-lib/fontkit,
  // optional background box, border, underline, letter spacing, and
  // page-rotation compensation (/Rotate 90/180/270) so the number lands in
  // the chosen zone and stays upright on rotated pages too. The number text
  // is computed PER PAGE from the numbering settings — the previewed page
  // always shows exactly what that page gets.
  const handleAddNumbers = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    const ep = sessionRef.current;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees, TextRenderingMode, pushGraphicsState, popGraphicsState, beginText, endText, setFillingColor, setStrokingColor, setTextRenderingMode, setLineWidth, setFontAndSize, rotateAndSkewTextRadiansAndTranslate, showText, setGraphicsState } = await import('pdf-lib');
      // @pdf-lib/fontkit is required to embed custom TTF fonts (Dancing Script,
      // Great Vibes, etc). Standard pdf-lib fonts don't need it, but registering
      // it eagerly is harmless and means premium fonts Just Work when picked.
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      pdfDoc.registerFontkit(fontkit);
      // Session changed while reading (Back / new file) — abort with no
      // output. No ghost result, no wasted CPU on a stale document.
      if (sessionRef.current !== ep) return;

      // ─── Embed the chosen font ───
      // Standard fonts (Helvetica/Times/Courier) use pdf-lib's built-in
      // StandardFonts enum, which also supports Bold/Italic variants at no
      // extra bytes cost. Premium fonts are fetched as TTF ArrayBuffers
      // (cached per font id from /fonts/ — same-origin, no external service)
      // and embedded with subsetting so the file stays small. A Helvetica
      // fallback keeps the action from hard-failing on a font problem.
      let fontObj;
      const standardEnum = getStandardFontEnum(fontDef, bold, italic);
      try {
        if (standardEnum) {
          fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
        } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
          setProgressLabel('Loading premium font...');
          setProgress(35);
          let ttfBytes = fontBytesCacheRef.current.get(fontDef.id);
          if (!ttfBytes) {
            const res = await fetch(`/fonts/${fontDef.ttfFile}`);
            if (!res.ok) throw new Error(`Could not load font "${fontDef.name}".`);
            ttfBytes = await res.arrayBuffer();
            fontBytesCacheRef.current.set(fontDef.id, ttfBytes);
          }
          fontObj = await pdfDoc.embedFont(ttfBytes, { subset: true });
        } else {
          fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
        }
      } catch {
        fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }
      if (sessionRef.current !== ep) return;

      setProgressLabel('Drawing numbers...');
      setProgress(50);
      // Convert opacity 0-100 to 0-1
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      const textColor = rgb(r, g, b);
      // ─── Synthetic Bold/Italic for premium single-weight fonts ───
      // The 3 standard fonts (Helvetica/Times/Courier) already got their REAL
      // Bold/Italic variants via getStandardFontEnum above. Premium TTFs ship
      // in a single weight, so B/I used to be dead buttons there — now:
      //   • Bold  → PDF fill+stroke text rendering mode (Tr 2), the same
      //     trick Word/browsers use for faux bold. Fill and stroke share one
      //     color and one ExtGState (ca+CA), so low-opacity numbers stay
      //     uniform instead of going darker the way a double-draw would.
      //   • Italic → xSkew slant around the baseline (12°), exactly how the
      //     text matrix shears a glyph. Standard fonts never hit this path.
      const usingTtfFont = !standardEnum && fontDef.source === 'custom' && !!fontDef.ttfFile;
      const synthBold = usingTtfFont && bold;
      const synthItalic = usingTtfFont && italic;
      const skewDeg = synthItalic ? 12 : 0;
      const boldStrokeW = Math.max(0.35, fontSize * 0.03);
      // Visual bbox extras: the stroke extends past the glyph outline by ~⅔
      // of its width; the 12° slant pushes the ~0.85em ascender sideways by
      // tan(12°). Both keep zone centering + bg/border boxes hugging the text.
      const boldExtraW = synthBold ? boldStrokeW * 0.66 : 0;
      const italicExtraW = synthItalic ? fontSize * 0.85 * Math.tan((12 * Math.PI) / 180) : 0;
      // Colors for the optional background box + border
      const bgRgb = hexToRgb(bgColor);
      const bgRgbColor = rgb(bgRgb.r, bgRgb.g, bgRgb.b);
      const borderRgb = hexToRgb(borderColor);
      const borderRgbColor = rgb(borderRgb.r, borderRgb.g, borderRgb.b);
      const edge = MARGIN_PT[margin] + NUMBER_PADDING;

      // ─── Page-rotation compensation (/Rotate 90/180/270) — same-to-same
      // with the Add Watermark engine. Scanned PDFs and rotated exports
      // commonly carry a /Rotate entry. pdf-lib draws in the page's UNROTATED
      // coordinate space, while the preview shows the ROTATED view the user
      // sees and picks zones on. We compute the stamp anchor in VIEW space
      // (x from left, y up from bottom of the DISPLAYED page), convert it to
      // unrotated PDF space, and add the page rotation to the text rotation
      // so glyphs render upright in the chosen zone on every page. For
      // unrotated pages this mapping is the identity — zero change from the
      // proven zone math.
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rt: number, W: number, H: number) => {
        switch (rt) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      const pages = pdfDoc.getPages();
      // Page targeting — null scope = number every page (numbers are pre-
      // applied from page 1); a Set scope numbers only the pages covered by
      // the custom range chips (re-clamped against the REAL loaded page
      // count — stale state can never mismatch). An empty scope can't
      // happen: the action button is disabled until at least one chip
      // exists, but we still guard.
      const scope = pageScope === 'custom' ? buildPnScope(pnRanges, pages.length) : null;
      if (pageScope === 'custom' && (!scope || scope.size === 0)) {
        setError('Add at least one page range first — set From and To, then tap Add.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      // Ordered list of 1-based page numbers that get a number, with the
      // display number each one shows. All-pages mode numbers every page
      // 1, 2, 3…; custom mode numbers the chips in ascending page order.
      const numberedPages: number[] = [];
      for (let i = 1; i <= pages.length; i++) {
        if (!scope || scope.has(i)) numberedPages.push(i);
      }
      if (numberedPages.length === 0) {
        setError('No pages to number — every page is excluded by the current settings.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      const totalDisplay = numberedPages.length;

      for (let idx = 0; idx < numberedPages.length; idx++) {
        const page = pages[numberedPages[idx] - 1];
        const sizeRaw = page.getSize();
        // Degenerate-size guard: a damaged page with 0/negative dimensions
        // must never produce NaN anchors (no crash, no corrupt output).
        const W = Math.max(1, sizeRaw.width || 0);
        const H = Math.max(1, sizeRaw.height || 0);
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — swapped for quarter-turned pages
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;
        const display = idx + 1;
        const text = formatLabel(display, format, totalDisplay);
        const textHeight = fontSize;
        let baseTextWidth = fontSize; // fallback if the embedded font cannot measure
        try {
          baseTextWidth = measureTextTracked(text, fontObj, fontSize, letterSpacing);
        } catch {
          // keep fallback
        }
        const textWidth = baseTextWidth + boldExtraW + italicExtraW;
        // ─── Badge-aware stamp geometry (shared with the preview) ───
        // When a background/border shape is on, the silhouette is centered on
        // the text's visual box, so a long label ("Page 1 of 10") in a deep
        // shape (hexagon, star, diamond) pushes the badge far past the page
        // edge when only the TEXT box is anchored — the badge poked past the
        // boundary and got chopped. stampInsets() returns the exact per-side
        // spill of the rotated text+badge union, so zone anchoring, drag
        // clamping and mosaic tiling keep the WHOLE badge on the page at any
        // font size, and the preview shows the exact same placement.
        const stampBadge = bgEnabled || borderEnabled
          ? bgShapeBox(bgShape, textWidth, textHeight * (ASC_RATIO + DESC_RATIO), Math.max(0, bgPadding))
          : null;
        const ins = stampInsets(textWidth, textHeight, stampBadge, SHAPE_LIFT_RATIO * fontSize, rotation);
        const unionW = textWidth + ins.left + ins.right;
        const unionH = textHeight + ins.top + ins.bottom;
        const ascH = textHeight * ASC_RATIO;
        const descH = textHeight * DESC_RATIO;

        // Draws this page's number (background box + text + underline) with
        // its rotated bounding box anchored at a VIEW-space (vx, vy). Shared
        // by the single-position mode and every Mosaic tile so both paths
        // always render identically (same-to-same with the Add Watermark
        // drawStampAt).
        const drawStampAt = (vx: number, vy: number) => {
          const anchorP = viewToPage(vx, vy, rot, W, H);

          // ─── 1. Background shape + Border (BEFORE text so text appears on top) ───
          // Drawn with drawSvgPath so every preset — square, rounded, pill,
          // circle, hexagon, diamond, starburst — renders in the PDF exactly
          // like the live preview. Square-based presets use side =
          // max(textW, textH) + 2·pad: the badge stays a TRUE square at every
          // font size instead of stretching into a long rectangle as the
          // number grows. The shape is centered on the text's visual box
          // (baseline-left anchor + ascender/descender extents) and inherits
          // the same draw rotation, pivoting around the shape center.
          if ((bgEnabled || borderEnabled) && stampBadge) {
            const box = stampBadge;
            const cp = viewToPage(vx + textWidth / 2, vy + ((ascH - descH) / 2), rot, W, H);
            const shapeOpts: Parameters<typeof page.drawSvgPath>[1] = {
              x: cp.x,
              y: cp.y,
              rotate: degrees(rotation + rot),
            };
            if (bgEnabled) {
              shapeOpts.color = bgRgbColor;
              shapeOpts.opacity = op;
            }
            if (borderEnabled) {
              shapeOpts.borderColor = borderRgbColor;
              shapeOpts.borderWidth = Math.max(0.5, borderWidth);
              shapeOpts.borderOpacity = op;
            }
            page.drawSvgPath(shapeBoxPath(bgShape, box.w, box.h), shapeOpts);
          }

          // ─── 2. The page number ───
          // Appended to the END of the page's content stream — the number
          // sits ON TOP of existing page content. Letter spacing is drawn
          // per character (pdf-lib has no Tc/charSpacing support).
          if (synthBold) {
            // Premium font + Bold → fill+stroke text (Tr 2) via raw operators.
            // One ExtGState carries both fill (ca) and stroke (CA) alpha so
            // the number stays one uniform color/opacity at any setting.
            const pageExt = page as unknown as {
              fontKey?: PDFName;
              maybeEmbedGraphicsState?: (o: { opacity?: number; borderOpacity?: number }) => PDFName | undefined;
            };
            page.setFont(fontObj);
            const fontKey = pageExt.fontKey;
            if (!fontKey) throw new Error('Could not register the embedded font for simulated bold.');
            const gsKey = pageExt.maybeEmbedGraphicsState?.({ opacity: op, borderOpacity: op });
            const rotRad = ((rotation + rot) * Math.PI) / 180;
            const skewRad = (skewDeg * Math.PI) / 180;
            const pushChunk = (chunk: string, cx: number, cy: number) => {
              page.pushOperators(
                pushGraphicsState(),
                ...(gsKey ? [setGraphicsState(gsKey)] : []),
                beginText(),
                setFillingColor(textColor),
                setStrokingColor(textColor),
                setLineWidth(boldStrokeW),
                setTextRenderingMode(TextRenderingMode.FillAndOutline),
                setFontAndSize(fontKey, fontSize),
                rotateAndSkewTextRadiansAndTranslate(rotRad, skewRad, 0, anchorP.x + cx, anchorP.y + cy),
                showText(fontObj.encodeText(chunk)),
                endText(),
                popGraphicsState(),
              );
            };
            if (letterSpacing === 0) {
              pushChunk(text, 0, 0);
            } else {
              // Tracked bold: step each glyph along the rotated baseline and
              // stroke+fill it individually (same math as drawTextTracked).
              const dx = Math.cos(rotRad);
              const dy = Math.sin(rotRad);
              let cursor = 0;
              for (const ch of Array.from(text)) {
                pushChunk(ch, dx * cursor, dy * cursor);
                let w = 0;
                try { w = fontObj.widthOfTextAtSize(ch, fontSize); } catch { w = ch.length * fontSize * 0.55; }
                cursor += w + letterSpacing;
              }
            }
          } else {
            // Standard font (real B/I variant) or premium font without bold.
            // Synthetic italic rides in via xSkew on every drawText call.
            drawTextTracked(
              (t, o) => page.drawText(t, {
                ...(o as unknown as Parameters<typeof page.drawText>[1]),
                ...(skewDeg ? { xSkew: degrees(skewDeg) } : {}),
              }),
              fontObj,
              text,
              {
                x: anchorP.x,
                y: anchorP.y,
                size: fontSize,
                rotateDeg: rotation + rot,
                degreesFn: degrees,
                color: textColor,
                opacity: op,
                spacing: letterSpacing,
              },
            );
          }

          // ─── 3. Underline (AFTER text so it appears on top of bg + below glyphs visually) ───
          // Drawn as a thin line below the baseline (baseline-advance length,
          // excluding slant/stroke bbox extras). Both endpoints are converted
          // through the same view→page mapping so rotated pages underline
          // correctly.
          if (underline) {
            const lineThickness = Math.max(0.5, fontSize / 18);
            const sp = viewToPage(vx, vy - fontSize * 0.18, rot, W, H);
            const ep = viewToPage(vx + baseTextWidth, vy - fontSize * 0.18, rot, W, H);
            page.drawLine({
              start: { x: sp.x, y: sp.y },
              end: { x: ep.x, y: ep.y },
              thickness: lineThickness,
              color: textColor,
              opacity: op,
            });
          }
        };

        if (mosaic) {
          // ─── Mosaic: repeat this page's number across the whole page ───
          // Tiles step along the PAGE axes with the rotated TEXT+BADGE union
          // box as the cell footprint, so rotated stamps and deep-shape
          // badges never overlap. Each tile is shifted by the union's
          // left/bottom inset so the badge — not just the glyphs — stays
          // inside the centered, fully-on-page grid.
          for (const tile of mosaicTilesPt(unionW, unionH, unionW, unionH, viewW, viewH)) {
            const safe = clampStampAnchor(tile.x + ins.left, tile.y + ins.bottom, textWidth, textHeight, ins, viewW, viewH);
            drawStampAt(safe.x, safe.y);
          }
        } else {
          let vx: number;
          let vy: number;
          if (customPos) {
            // Free placement from drag/click in the live preview — clamped
            // with the EXACT same badge-aware clamp the preview uses, so the
            // anchor (and the whole badge around it) stays on the page on
            // every page size.
            const clamped = clampStampAnchor(customPos.x, customPos.y, textWidth, textHeight, ins, viewW, viewH);
            vx = clamped.x;
            vy = clamped.y;
          } else {
            const anchor = zoneAnchorV(position, textWidth, textHeight, viewW, viewH, edge, ins);
            // Same safety clamp as the preview: no-op for a fitting stamp
            // (badge flush at the edge), symmetric centering when the badge
            // is larger than the page — never a one-side chop.
            const safe = clampStampAnchor(anchor.x, anchor.y, textWidth, textHeight, ins, viewW, viewH);
            vx = safe.x;
            vy = safe.y;
          }
          drawStampAt(vx, vy);
        }
        if (idx % 5 === 0) {
          // Real-time progress with a live page counter on huge documents
          // (1000+ pages), then a session guard + event-loop yield so the
          // progress bar keeps painting — no frozen tab, no crash on any
          // device, and Back/reset aborts cleanly within one batch.
          if (sessionRef.current !== ep) return;
          setProgress(50 + Math.round((idx / numberedPages.length) * 35));
          setProgressLabel(`Drawing numbers... page ${idx + 1} of ${numberedPages.length}`);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      if (sessionRef.current !== ep) return;
      setProgressLabel('Saving PDF...');
      setProgress(90);
      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      // `as unknown as BlobPart` — pdf-lib's Uint8Array view type vs the DOM
      // lib's BlobPart generic mismatch (same quirk as the watermark engine).
      const blob = new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      if (sessionRef.current !== ep) {
        // Session changed while saving — discard the blob (no leak, no ghost result).
        URL.revokeObjectURL(url);
        return;
      }
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add page numbers to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, position, fontSize, color, opacity, rotation, bold, italic, underline, bgEnabled, bgColor, bgPadding, bgShape, borderEnabled, borderColor, borderWidth, letterSpacing, mosaic, customPos, fontDef, margin, format, pageScope, pnRanges]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-numbered.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    sessionRef.current += 1;
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setCustomPos(null);
    setIsDraggingStamp(false);
    stampDragMovedRef.current = false;
    // Full clean slate: thumbnails cleared, page targeting back to "all
    // pages", range chips cleared, pdf.js worker document freed.
    setPageScope('all');
    setPnRanges([]);
    setRangeFrom(1);
    setRangeTo(1);
    setEditingPnIdx(null);
    setMosaic(false);
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
    setThumbs([]);
    setIsGeneratingThumbs(false);
    destroyThumbDoc();
  }, [destroyThumbDoc]);

  const formatList = Object.keys(FORMAT_META) as NumFormat[];
  const fontCount = getFontsByCategory().reduce((n, g) => n + g.fonts.length, 0);
  // The full-screen split-view workspace exists ONLY while a file is loaded
  // and no result is ready yet. In the RESULT state the page returns to the
  // normal document flow — marketing sections and footer come back below the
  // result card, so the page never looks cut off after applying (the old
  // h-full workspace wrapper used to leave a bare floating card on an empty
  // locked page — the "structure break" users saw right after applying).
  const showWorkspace = !!pdfFile && !resultBlobUrl;

  return (
    <ContentPageShell>
      <div className={showWorkspace ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<Hash className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Page Numbers"
            tagline="Add page numbers to any PDF in your browser. Numbers are pre-applied automatically — every page counts 1, 2, 3… Style the number (font, size, color, Bold, Italic, Underline, background), place it with the position grid, margin presets, Mosaic or drag, choose All pages or custom ranges, and watch every page light up in the live preview grid before you apply. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={showWorkspace ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing || isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    buttonLabel="Select PDF file"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your numbered PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {numberedCount} of {numPages} page{numPages === 1 ? '' : 's'} numbered · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-page-numbers/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* @font-face declarations for premium fonts (Dancing Script,
                      Great Vibes, Pacifico, etc) — loads TTFs from /fonts/
                      on demand for the live preview only. The same TTFs are
                      fetched + embedded by pdf-lib when the user clicks
                      "Add Page Numbers" to draw the numbers into the actual PDF. */}
                  <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside[class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (Add Page Numbers tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important;
                        top: 57px !important;
                        right: 0 !important;
                        left: auto !important;
                        bottom: auto !important;
                        width: min(85vw, 360px) !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important;
                        border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                        z-index: 190 !important;
                        transform: translateX(105%) !important;
                        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Persistent file input — always in DOM so post-upload re-pick works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Page Numbers"
                    icon={<Hash className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {/* Hidden measurer spans — measure the REAL rendered width
                            of the narrowest and widest number labels in the preview
                            font (font-size = fontSize px ⇒ 1px = 1pt, so the pixel
                            width IS the PDF point width the engine draws) so every
                            stamp's anchoring hugs the true glyphs. */}
                        <span
                          ref={measFirstRef}
                          aria-hidden="true"
                          style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: effPreviewCss.fontFamily, fontWeight: effPreviewCss.fontWeight, fontStyle: effPreviewCss.fontStyle, fontSize: `${fontSize}px`, letterSpacing: letterSpacing !== 0 ? `${letterSpacing}px` : undefined }}
                        >
                          {firstText}
                        </span>
                        <span
                          ref={measLastRef}
                          aria-hidden="true"
                          style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: effPreviewCss.fontFamily, fontWeight: effPreviewCss.fontWeight, fontStyle: effPreviewCss.fontStyle, fontSize: `${fontSize}px`, letterSpacing: letterSpacing !== 0 ? `${letterSpacing}px` : undefined }}
                        >
                          {lastText}
                        </span>
                        {/* ── SPLITTER-STYLE PREVIEW GRID — SAME-TO-SAME page boxes ──
                            Rotator/Splitter's exact page-box markup: the same small
                            clean flat boxes (square thumb area, hard offset shadow,
                            flat corners, caption below). Numbered pages light up
                            (primary border + tint) and their REAL number is drawn on
                            the page at the exact position and style the output will
                            have — the number appears exactly ONCE per page, never in
                            a second badge pill. Clean pages stay plain. */}
                        {numPages !== null && numPages > MAX_THUMBS && (
                          <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center shrink-0">
                            Showing first {thumbs.length} of {numPages} pages — tap "Load more pages" below for the next batch
                          </span>
                        )}
                        {thumbs.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-6 text-muted-foreground gap-2">
                            {isGeneratingThumbs ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                              </div>
                            ) : (
                              <>
                                <span className="text-xs">Page previews are not available.</span>
                                {numPages ? (
                                  <button
                                    type="button"
                                    onClick={() => setThumbRetryNonce((n) => n + 1)}
                                    className="inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-bold uppercase tracking-wide border border-border bg-card text-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-95 transition-colors"
                                  >
                                    <RotateCw className="h-3.5 w-3.5" /> Retry page previews
                                  </button>
                                ) : null}
                              </>
                            )}
                          </div>
                        ) : (
                          <div ref={attachGridWheel} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 flex-1 content-start">
                            {thumbs.map((t, tIdx) => {
                              const display = displayMap.get(t.pageNum);
                              const numbered = display !== undefined;
                              const text = numbered ? formatLabel(display, format, numberedCount) : '';
                              // Live typing preview: pages in the currently typed (not
                              // yet applied) From–To range light up with a dashed border.
                              const pendingLit = pageScope === 'custom' && pendingRangeSet.has(t.pageNum - 1) && !numbered;
                              const scale = imgScaleFor(t);
                              const textWpt = numbered ? textWidthPtFor(text) : 0;
                              const anchors = numbered ? anchorsForThumb(t, textWpt) : [];
                              // Shape badge (background/border) — the same path string the
                              // PDF engine draws, sized from the SQUARE badge rule so the
                              // preview box is a true 1:1 square at every font size.
                              const shapeOn = bgEnabled || borderEnabled;
                              const shapeBox = numbered && shapeOn
                                ? bgShapeBox(bgShape, textWpt, fontSize * (ASC_RATIO + DESC_RATIO), Math.max(0, bgPadding))
                                : null;
                              const shapePathD = shapeBox ? shapeBoxPath(bgShape, shapeBox.w, shapeBox.h) : '';
                              const frame = !mosaic && anchors[0]
                                ? (shapeOn && shapeBox
                                  // Grab target hugs the badge (invisible — the VISIBLE
                                  // selection ring is stroked along the badge path itself,
                                  // so badge and drag box can never drift apart).
                                  ? frameForThumb(anchors[0], shapeBox.w, shapeBox.h, SHAPE_LIFT_RATIO * fontSize, scale, 4)
                                  // No badge: the drag box is a SQUARE around the glyph box
                                  // (same 1:1 rule as the badges) — never a stretched rect.
                                  : (() => {
                                    const side = Math.max(textWpt, fontSize * (ASC_RATIO + DESC_RATIO)) + 6;
                                    return frameForThumb(anchors[0], side, side, SHAPE_LIFT_RATIO * fontSize, scale, 0);
                                  })())
                                : null;
                              return (
                                <div
                                  key={t.pageNum}
                                  data-pn-thumb={t.pageNum}
                                  role={numbered && !mosaic ? 'button' : undefined}
                                  tabIndex={numbered && !mosaic ? 0 : undefined}
                                  onClick={numbered && !mosaic ? handleThumbClick : undefined}
                                  onKeyDown={numbered && !mosaic ? (e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      setCustomPos({ x: Math.round(t.w / 2), y: Math.round(t.h / 2) });
                                      clearResult();
                                    }
                                  } : undefined}
                                  aria-label={numbered && !mosaic
                                    ? `Page ${t.pageNum} — will show number "${text}". Click to place the number here.`
                                    : pendingLit
                                      ? `Page ${t.pageNum} — in the range you are typing`
                                      : `Page ${t.pageNum} — no page number`}
                                  className={`rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-md overflow-hidden border flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors ${numbered ? (mosaic ? 'cursor-default' : 'cursor-crosshair') : 'cursor-default'} ${numbered ? 'border-primary bg-primary/5 dark:bg-primary/10' : 'border-border dark:border-slate-700'} ${numbered && !mosaic ? 'hover:border-primary/50' : ''} ${pendingLit ? 'border-dashed' : ''}`}
                                >
                                  <div ref={(el) => { if (tIdx === 0) attachCellMeasure(el); }} className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    {/* Thumbnail is a JPEG rendered once at upload
                                        (same as the Splitter): numbering state is pure
                                        CSS + state on top, so taps are instant. Explicit
                                        width/height (from the SAME fit scale the stamp
                                        overlay uses) make the element box EXACTLY the
                                        displayed page — no object-contain letterbox
                                        drift between the page image and the number
                                        overlay at any grid size. */}
                                    <img
                                      src={t.url}
                                      alt={`Page ${t.pageNum}`}
                                      data-pn-page-img=""
                                      className="max-w-full max-h-full object-contain pointer-events-none bg-white border border-slate-200 dark:border-slate-600 shadow-sm"
                                      style={scale > 0 ? { width: `${t.w * scale}px`, height: `${t.h * scale}px` } : undefined}
                                      draggable={false}
                                    />
                                    {/* Number stamp overlay — the browser lays out the
                                        REAL number scaled pt→px with the exact ratio the
                                        engine uses, anchored with the EXACT same zone/tile
                                        math the PDF engine draws with. The stamp gets a
                                        straight (axis-aligned) drag frame that NEVER
                                        rotates with the text — and it is ALWAYS drawn fully
                                        visible (solid red + glow ring, the same look the drag
                                        state used to reserve for itself) so it can be seen and
                                        grabbed on sight, with no click needed first. Mosaic tiles
                                        stay non-interactive. Pages outside the numbering scope
                                        show NO number — exactly what the output looks like. */}
                                    {numbered && cellInnerPx > 0 && (() => {
                                      const imgW = t.w * scale;
                                      const imgH = t.h * scale;
                                      return (
                                        <div className="absolute flex items-center justify-center pointer-events-none" style={{ inset: 4 }}>
                                          <div className="relative" style={{ width: `${imgW}px`, height: `${imgH}px` }}>
                                            {anchors.map((a, i) => (
                                              <Fragment key={i}>
                                                {/* Shape badge behind the number — exact same
                                                    SVG path string the PDF engine draws with
                                                    (drawSvgPath), centered on the text's visual
                                                    box and rotated around its center. viewBox
                                                    units are pt, so the stroke width matches
                                                    the output at 1:1. */}
                                                {shapeBox && (
                                                  <svg
                                                    width={shapeBox.w * scale}
                                                    height={shapeBox.h * scale}
                                                    viewBox={`${-shapeBox.w / 2} ${-shapeBox.h / 2} ${shapeBox.w} ${shapeBox.h}`}
                                                    style={{
                                                      position: 'absolute',
                                                      left: `${a.x + (textWpt * scale) / 2 - (shapeBox.w * scale) / 2}px`,
                                                      top: `${a.y - SHAPE_LIFT_RATIO * fontSize * scale - (shapeBox.h * scale) / 2}px`,
                                                      transform: rotation !== 0 ? `rotate(${-rotation}deg)` : undefined,
                                                      overflow: 'visible',
                                                      pointerEvents: 'none',
                                                    }}
                                                    aria-hidden="true"
                                                  >
                                                    <path
                                                      d={shapePathD}
                                                      fill={bgEnabled ? bgColor : 'none'}
                                                      fillOpacity={bgEnabled ? Math.max(0, Math.min(1, opacity / 100)) : undefined}
                                                      stroke={borderEnabled ? borderColor : 'none'}
                                                      strokeWidth={borderEnabled ? Math.max(0.5, borderWidth) : undefined}
                                                      strokeOpacity={borderEnabled ? Math.max(0, Math.min(1, opacity / 100)) : undefined}
                                                    />
                                                    {/* Selection ring — stroked along the badge's OWN
                                                        path, so the drag indicator hugs the shape
                                                        exactly (square ring on square badges, star
                                                        ring on stars) with zero gap at any size. */}
                                                    {!mosaic && (
                                                      <>
                                                        <path
                                                          d={shapePathD}
                                                          fill="none"
                                                          stroke={`rgba(220,38,38,${isDraggingStamp ? 0.4 : 0.18})`}
                                                          strokeWidth={5 / scale}
                                                          strokeLinejoin="round"
                                                        />
                                                        <path
                                                          d={shapePathD}
                                                          fill="none"
                                                          stroke="rgba(220,38,38,0.95)"
                                                          strokeWidth={1.5 / scale}
                                                          strokeLinejoin="round"
                                                        />
                                                      </>
                                                    )}
                                                  </svg>
                                                )}
                                                <span style={stampStyleAt(a.x, a.y, scale)}>{text}</span>
                                              </Fragment>
                                            ))}
                                            {frame && (
                                              <div
                                                data-stamp-frame
                                                onMouseDown={handleStampDragStart}
                                                onTouchStart={handleStampDragStart}
                                                onClick={(e) => e.stopPropagation()}
                                                role="slider"
                                                aria-label={`Drag to move the page number on page ${t.pageNum} — scroll or pinch to resize`}
                                                aria-valuemin={0}
                                                aria-valuemax={Math.round(t.w)}
                                                aria-valuenow={Math.round(customPos ? customPos.x : anchors[0].x / (scale || 1))}
                                                style={{
                                                  position: 'absolute',
                                                  left: `${frame.left}px`,
                                                  top: `${frame.top}px`,
                                                  width: `${frame.width}px`,
                                                  height: `${frame.height}px`,
                                                  // With a badge on, the visible ring is the SVG
                                                  // stroke around the badge path — this div is the
                                                  // invisible grab target. Without a badge it IS
                                                  // the square selection frame.
                                                  border: shapeOn ? 'none' : '1.5px solid rgba(220,38,38,0.9)',
                                                  boxShadow: shapeOn ? 'none' : (isDraggingStamp ? '0 0 0 5px rgba(220,38,38,0.28)' : '0 0 0 3px rgba(220,38,38,0.18)'),
                                                  borderRadius: '2px',
                                                  cursor: isDraggingStamp ? 'grabbing' : 'grab',
                                                  pointerEvents: 'auto',
                                                  userSelect: 'none',
                                                  touchAction: 'none',
                                                  zIndex: 6,
                                                }}
                                              />
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })()}
                                    {/* NO top-left badge — the number is already drawn
                                        ON the pdf page by the stamp overlay above, at the
                                        exact position and style the output will have. A
                                        second pill would show every number twice (badge +
                                        page), so it is removed completely: what you see on
                                        the page IS the only number that page gets. */}
                                  </div>
                                  <div className="px-2 pt-1 pb-1.5 text-center">
                                    <p className={`text-[11px] font-medium ${numbered ? 'text-primary font-bold' : 'text-slate-700 dark:text-slate-200'}`}>Page {t.pageNum}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {/* ── Load more pages on demand (huge PDFs render in batches of 30) ── */}
                        {thumbs.length > 0 && numPages !== null && thumbs.length < numPages && (
                          <div className="mt-3 flex justify-center shrink-0">
                            <button
                              type="button"
                              onClick={loadMoreThumbs}
                              disabled={isGeneratingThumbs}
                              className="inline-flex h-9 items-center gap-2 px-4 text-[11px] font-bold uppercase tracking-wide border border-border bg-card text-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] hover:border-primary/60 hover:bg-primary/10 hover:text-primary active:scale-95 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                            >
                              {isGeneratingThumbs ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering pages…
                                </>
                              ) : (
                                <>Load more pages ({thumbs.length} of {numPages} shown)</>
                              )}
                            </button>
                          </div>
                        )}
                        <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80 leading-snug shrink-0">
                          Drag the frame to move · tap a page to jump · scroll or pinch to resize.
                        </p>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── NO "Page numbers" section — the old Start page + First
                            number steppers were removed: confusing UX with negative
                            impact. Numbering is pre-applied automatically (every page
                            counts 1, 2, 3… from page 1) and custom range chips decide
                            WHICH pages get numbers. ─── */}

                        {/* ─── NUMBER FORMAT — FIRST section of the panel: the user
                            picks the format first, then applies the rest of the settings
                            below. All nine formats, each with a live sample, in a
                            compact 3-column grid (3×3 — every row properly filled,
                            nothing dangling on its own). ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Number format</span>
                          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Number format">
                            {formatList.map((f) => {
                              const meta = FORMAT_META[f];
                              const active = format === f;
                              return (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => onFormatChange(f)}
                                  className={`group relative flex flex-col items-start justify-center px-2 py-1.5 text-left border transition-all ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/40' : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                  aria-pressed={active}
                                  title={meta.label}
                                >
                                  <span className={`text-[11px] font-bold uppercase tracking-wide truncate w-full pr-3.5 ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label}</span>
                                  <span className="mt-0.5 text-[10px] text-muted-foreground leading-snug tabular-nums truncate w-full">Sample: {meta.sample}</span>
                                  {active && (
                                    <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* ─── APPLY TO PAGES: every page (default) or custom range chips ───
                            Same-to-same flow as the Splitter: pick All pages or Custom
                            range, set From and To, tap Apply. Switching to Custom range
                            PRE-ADDS a full 1–N chip so numbering stays applied with zero
                            typing — tap the chip to edit it (Apply becomes Update).
                            Chips are clamped into the document, reversed ranges
                            auto-swap, and the pages each chip grabs light up in the
                            preview with their real number drawn on the page — live as
                            the numbers change. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Apply to pages</span>
                          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Apply page numbers to pages">
                            <button
                              type="button"
                              onClick={() => setPageScope('all')}
                              aria-pressed={pageScope === 'all'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'all' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <Hash className="h-4 w-4" /> All pages
                            </button>
                            <button
                              type="button"
                              onClick={enterCustomScope}
                              aria-pressed={pageScope === 'custom'}
                              className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${pageScope === 'custom' ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                            >
                              <FileText className="h-4 w-4" /> Custom range
                            </button>
                          </div>
                          {pageScope === 'custom' && (
                            <div className="mt-2.5">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeFrom}
                                  onChange={(e) => setRangeFrom(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPnRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range from page"
                                />
                                <span className="text-[11px] text-muted-foreground shrink-0">–</span>
                                <Input
                                  type="number"
                                  min={1}
                                  max={numPages || 1}
                                  value={rangeTo}
                                  onChange={(e) => setRangeTo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPnRange(); } }}
                                  className="h-9 w-full text-center text-sm tabular-nums"
                                  aria-label="Range to page"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-9 flex-1 min-w-16 shrink-0 text-[11px] font-bold"
                                  onClick={addPnRange}
                                  disabled={!numPages}
                                >
                                  {editingPnIdx !== null ? 'Update' : 'Apply'}
                                </Button>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground leading-relaxed">
                                Only these pages get numbers.
                              </p>
                              <p className="mt-0.5 text-[10px] font-semibold text-primary tabular-nums" aria-live="polite">
                                {pendingRangeLabel} — tap {editingPnIdx !== null ? 'Update' : 'Apply'}.
                              </p>
                              {pnRanges.length === 0 ? (
                                <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                                  No ranges — numbering paused.
                                </p>
                              ) : (
                                <div className="mt-2">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-semibold text-muted-foreground tabular-nums" aria-live="polite">
                                      {editingPnIdx !== null
                                        ? `Editing range ${editingPnIdx + 1} — change the numbers, tap Update`
                                        : `Numbering ${numberedCount} of ${numPages ?? '?'} pages · tap a range to edit it`}
                                    </span>
                                    {editingPnIdx !== null ? (
                                      <button
                                        type="button"
                                        onClick={() => setEditingPnIdx(null)}
                                        className="text-[10px] font-semibold text-primary hover:underline underline-offset-2"
                                      >
                                        Cancel
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={clearPnRanges}
                                        className="text-[10px] font-semibold text-muted-foreground hover:text-red-600 transition-colors"
                                      >
                                        Clear all
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg border border-border/40 bg-muted/20">
                                    {pnRanges.map((r, i) => {
                                      const editing = i === editingPnIdx;
                                      return (
                                        <span
                                          key={`${r.from}-${r.to}-${i}`}
                                          className={`inline-flex items-center gap-0.5 h-7 pl-2 pr-0.5 border text-[11px] font-bold tabular-nums transition-colors ${editing ? 'bg-primary border-primary text-primary-foreground' : 'bg-primary/10 border-primary/40 text-primary'}`}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => startEditPnRange(i)}
                                            aria-label={`Edit range ${r.from} to ${r.to}`}
                                            title={editing ? 'Editing — change the numbers above, then tap Update' : 'Tap to edit this range'}
                                            className="inline-flex items-center h-5 px-0.5 hover:underline underline-offset-2"
                                          >
                                            {r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => removePnRange(i)}
                                            aria-label={`Remove range ${r.from} to ${r.to}`}
                                            className={`inline-flex items-center justify-center h-5 w-5 transition-colors ${editing ? 'hover:bg-primary-foreground/25' : 'hover:bg-primary/20'}`}
                                          >
                                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                          </button>
                                        </span>
                                      );
                                    })}
                                  </div>
                                  <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                                    Ranged pages light up in the preview with their real number drawn on the page.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* ─── PREMIUM FONT PICKER (same-to-same with Add Watermark) ───
                            Categorized grid: Sans / Serif / Signature / Display / Mono.
                            Each font button is rendered in its own typeface so users
                            see exactly what they're picking. Standard fonts
                            (Helvetica/Times/Courier) are pdf-lib built-ins; premium
                            fonts are TTFs bundled on this site and embedded into the
                            PDF on apply. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · {fontCount} choices</span>
                          </div>
                          <div className="max-h-64 overflow-y-auto -mr-1 pr-1 space-y-3">
                            {getFontsByCategory().map((group) => (
                              <div key={group.label}>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1.5 px-0.5">{group.label}</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {group.fonts.map((f) => {
                                    const active = fontId === f.id;
                                    return (
                                      <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => onFontChange(f.id)}
                                        className={`group relative flex flex-col items-start justify-center px-2.5 py-2 text-left border transition-all ${active
                                          ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                          : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                        aria-pressed={active}
                                        title={f.name}
                                      >
                                        <span
                                          className="block text-foreground truncate w-full"
                                          style={{ fontFamily: f.cssFamily, fontSize: '18px', lineHeight: 1.1, fontWeight: 400 }}
                                        >
                                          {f.preview}
                                        </span>
                                        <span className="block text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5 truncate w-full">{f.name}</span>
                                        {active && (
                                          <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ─── STYLE TOOLBAR: Bold / Italic / Underline ───
                            Standard fonts (Helvetica/Times/Courier) get REAL
                            Bold/Italic pdf-lib variants. Premium single-weight
                            fonts get SIMULATED styles: bold via PDF fill+stroke
                            rendering (Tr 2 — same trick Word uses, uniform color
                            at any opacity) and italic via a 12° baseline slant.
                            Underline is always available. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onBoldChange(!bold)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm font-bold border transition-all cursor-pointer ${bold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={bold}
                              aria-label="Bold"
                              title={fontDef.supportsBold ? 'Bold' : `Bold (simulated for ${fontDef.name})`}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onItalicChange(!italic)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all cursor-pointer ${italic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={italic}
                              aria-label="Italic"
                              title={fontDef.supportsItalic ? 'Italic' : `Italic (simulated for ${fontDef.name})`}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnderlineChange(!underline)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm underline border transition-all ${underline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={underline}
                              aria-label="Underline"
                              title="Underline"
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                          </div>
                          {fontDef.source === 'custom' && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-tight">
                              {fontDef.name} ships in a single weight — bold and italic are applied as a simulated style.
                            </p>
                          )}
                        </div>

                        {/* ─── BACKGROUND SECTION (box behind the page number) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Background
                            </span>
                            <button
                              type="button"
                              onClick={() => onBgEnabledChange(!bgEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={bgEnabled}
                              aria-label={bgEnabled ? 'Disable number background' : 'Enable number background'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${bgEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {/* Shape presets — 6 Classic + 6 Premium (12 total), a tidy
                              3-column grid with two full rows per group. Active chip
                              previews the shape in the CURRENT background color. Shown
                              whenever a badge is rendered (background on, or border-only
                              outline). */}
                          {(bgEnabled || borderEnabled) && (
                            <div className={bgEnabled ? 'mb-2.5' : ''}>
                              <span className="text-[10px] text-muted-foreground block mb-1.5">Shape</span>
                              {BG_SHAPE_GROUPS.map((group) => (
                                <div key={group.label} className="mb-2 last:mb-0">
                                  <div className="flex items-center gap-1 mb-1">
                                    {group.premium && <Sparkles className="h-2.5 w-2.5 text-primary" />}
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/80">{group.label}</span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`${group.label} background shapes`}>
                                    {group.shapes.map((s) => {
                                      const active = bgShape === s.id;
                                      return (
                                        <button
                                          key={s.id}
                                          type="button"
                                          onClick={() => onBgShapeChange(s.id)}
                                          aria-pressed={active}
                                          aria-label={`${s.label} shape`}
                                          title={s.label}
                                          className={`flex flex-col items-center gap-1 px-1 py-1.5 border transition-all ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/40' : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                        >
                                          <svg width="24" height="20" viewBox="-14 -11 28 22" aria-hidden="true">
                                            <path
                                              d={shapeBoxPath(s.id, s.pw, s.ph)}
                                              fill={active && bgEnabled ? bgColor : 'currentColor'}
                                              fillOpacity={active && bgEnabled ? 0.9 : 0.45}
                                              className={active && bgEnabled ? '' : 'text-slate-400 dark:text-slate-500'}
                                              stroke={active && borderEnabled ? borderColor : 'none'}
                                              strokeWidth={1.2}
                                            />
                                          </svg>
                                          <span className={`text-[9px] leading-none ${active ? 'text-primary font-bold' : 'text-muted-foreground'}`}>{s.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {bgEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick background color"
                                />
                                <input
                                  type="text"
                                  value={bgColor}
                                  onChange={(e) => onBgColorChange(e.target.value)}
                                  className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                  maxLength={7}
                                  spellCheck={false}
                                  aria-label="Type hex background color"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">Padding</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={40}
                                  value={bgPadding}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    if (!isNaN(n) && n >= 0 && n <= 40) onBgPaddingChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Background padding in points"
                                />
                              </div>
                              {/* Quick swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#FFFFFF', '#000000', '#FFD600', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#F44336'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBgColorChange(c)}
                                    className="keep-rounded h-6 w-6 border border-border/60 hover:scale-110 transition-transform"
                                    style={{ background: c }}
                                    aria-label={`Background color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── BORDER SECTION (outline around the page number box) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Border
                            </span>
                            <button
                              type="button"
                              onClick={() => onBorderEnabledChange(!borderEnabled)}
                              className="keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors bg-primary"
                              aria-pressed={borderEnabled}
                              aria-label={borderEnabled ? 'Disable number border' : 'Enable number border'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${borderEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {borderEnabled && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
                                  className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                                  aria-label="Pick border color"
                                />
                                <input
                                  type="text"
                                  value={borderColor}
                                  onChange={(e) => onBorderColorChange(e.target.value)}
                                  className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                                  maxLength={7}
                                  spellCheck={false}
                                  aria-label="Type hex border color"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">Width</span>
                                <Input
                                  type="number"
                                  min={0.5}
                                  max={10}
                                  step={0.5}
                                  value={borderWidth}
                                  onChange={(e) => {
                                    const n = parseFloat(e.target.value);
                                    if (!isNaN(n) && n >= 0.5 && n <= 10) onBorderWidthChange(n);
                                  }}
                                  className="w-20 text-sm h-8"
                                  aria-label="Border width in points"
                                />
                              </div>
                              {/* Quick border color swatches */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {['#000000', '#525252', '#DC2626', '#16A34A', '#2563EB', '#CA8A04', '#7C3AED', '#FFFFFF'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onBorderColorChange(c)}
                                    className={`keep-rounded h-6 w-6 border ${c === '#FFFFFF' ? 'border-border' : 'border-border/60'} hover:scale-110 transition-transform`}
                                    style={{ background: c }}
                                    aria-label={`Border color ${c}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* ─── LETTER SPACING (tracking) slider ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Letter spacing</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{letterSpacing > 0 ? '+' : ''}{letterSpacing} pt</span>
                          </div>
                          <input
                            type="range"
                            min={-3}
                            max={15}
                            step={0.5}
                            value={letterSpacing}
                            onChange={(e) => onLetterSpacingChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Letter spacing"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-3pt (tight)</span>
                            <span>15pt (loose)</span>
                          </div>
                        </div>

                        {/* Font size — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font size</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{fontSize} pt</span>
                          </div>
                          <input
                            id="pn-size"
                            type="range"
                            min={8}
                            max={144}
                            step={1}
                            value={fontSize}
                            onChange={(e) => onFontSizeChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Font size"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>8 pt</span>
                            <span>72 pt</span>
                            <span>144 pt</span>
                          </div>
                        </div>

                        {/* Color — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Color</span>
                          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                            {PRESET_COLORS.map((c) => {
                              const active = color.toUpperCase() === c.hex.toUpperCase();
                              return (
                                <button
                                  key={c.hex}
                                  type="button"
                                  onClick={() => onColorChange(c.hex)}
                                  aria-label={`${c.name} color`}
                                  aria-pressed={active}
                                  className={`flex flex-col items-center gap-1 p-1.5 border-2 transition-all ${active ? 'border-primary bg-primary/5' : 'border-transparent hover:border-border/60 hover:bg-muted/30'}`}
                                >
                                  <span className="inline-block h-6 w-6 border border-border/40" style={{ backgroundColor: c.hex }} />
                                  <span className="text-[9px] text-muted-foreground leading-tight">{c.name}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="pn-color"
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                              aria-label="Custom color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                              aria-label="Hex color"
                            />
                            <span className="text-[10px] text-muted-foreground">Custom hex</span>
                          </div>
                        </div>

                        {/* Opacity — raw slider bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{opacity}%</span>
                          </div>
                          <input
                            id="pn-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={opacity}
                            onChange={(e) => onOpacityChange(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                        </div>

                        {/* ─── Position — EVERYTHING about where the number sits in ONE
                            section: 3×3 grid picker + edge margin presets + Mosaic +
                            free drag placement. Users can understand and properly set
                            their number's placement without hunting through the list:
                            tap a zone, pick how far from the page edge, tile the whole
                            page, or drag the frame in the live preview. Mosaic ignores
                            the zone and margin (whole-page tiling), so both dim while
                            it's on. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">Position</span>
                          <div className="flex items-center gap-4 sm:gap-5">
                            <div
                              role="radiogroup"
                              aria-label="Page number position on the page"
                              className={`grid shrink-0 grid-cols-3 border border-border/70 transition-opacity ${mosaic ? 'pointer-events-none opacity-35' : ''}`}
                            >
                              {POSITION_OPTIONS.map((pos) => {
                                const active = !mosaic && !customPos && position === pos;
                                return (
                                  <button
                                    key={pos}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    aria-label={POSITION_META[pos].label}
                                    onClick={() => onPositionChange(pos)}
                                    className={`flex h-11 w-11 items-center justify-center border-[0.5px] border-border/40 transition-colors ${active ? 'bg-primary/10' : 'hover:bg-muted/60'}`}
                                  >
                                    {active && <span className="block h-4 w-4 rounded-full bg-primary" aria-hidden="true" />}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={mosaic}
                                  onClick={() => onMosaicChange(!mosaic)}
                                  className="keep-rounded relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors bg-primary"
                                  aria-label={mosaic ? 'Disable mosaic tiling' : 'Enable mosaic tiling'}
                                >
                                  <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${mosaic ? 'translate-x-5' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold text-foreground">Mosaic</span>
                              </div>
                              <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                                {mosaic
                                  ? 'Repeats the page number across the whole page — position is ignored.'
                                  : 'Repeat the page number all over the page.'}
                              </p>
                              <p className="mt-1 text-[10px] leading-snug" aria-live="polite">
                                {customPos && !mosaic ? (
                                  <span className="font-semibold text-primary">Custom — drag to fine-tune, tap a zone to snap back.</span>
                                ) : (
                                  <span className="text-muted-foreground">Or drag the frame in the preview to place it anywhere.</span>
                                )}
                              </p>
                            </div>
                          </div>
                          {/* Distance from page edge — margin presets now live INSIDE the
                              Position section (moved from the old full-width rows at the
                              bottom), so zone + edge distance are set side by side. */}
                          <div className={`mt-3 pt-3 border-t border-border/40 transition-opacity ${mosaic ? 'pointer-events-none opacity-35' : ''}`}>
                            <span className="text-[10px] font-bold text-foreground block mb-1.5">Distance from page edge</span>
                            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Distance from page edge">
                              {(Object.keys(MARGIN_PT) as NumMargin[]).map((m) => {
                                const active = margin === m;
                                return (
                                  <button
                                    key={m}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => onMarginChange(m)}
                                    className={`flex h-14 flex-col items-center justify-center gap-0.5 border text-center transition-all cursor-pointer ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/40' : 'border-border/60 hover:bg-muted/40'}`}
                                    aria-label={`${m} margin — ${MARGIN_PT[m]} points from page edge`}
                                  >
                                    <span className={`text-[11px] font-bold capitalize leading-none ${active ? 'text-primary' : 'text-foreground'}`}>{m}</span>
                                    <span className="text-[9px] text-muted-foreground tabular-nums leading-none">{MARGIN_PT[m]} pt</span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                              How far the number sits from the page edge — None keeps it flush at the full page corner; Small, Medium and Large move it inward so it never gets cut off in print.
                            </p>
                          </div>
                        </div>

                        {/* Rotation — slider + quick presets (fine −180°..+180° control in one
                            compact block; the classic diagonal 45° is still one tap away) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{rotation}°</span>
                          </div>
                          <input
                            id="pn-rotation"
                            type="range"
                            min={-180}
                            max={180}
                            step={5}
                            value={rotation}
                            onChange={(e) => onRotationChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Rotation angle"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-180°</span>
                            <span>0°</span>
                            <span>+180°</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[-90, -45, 0, 45, 90, 135, 180].map((r) => {
                              const active = rotation === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => onRotationChange(r)}
                                  aria-pressed={active}
                                  aria-label={`Set rotation to ${r} degrees`}
                                  className={`inline-flex h-8 items-center border px-3 text-[11px] font-bold tabular-nums transition-colors ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                >
                                  {r}°
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Number format rows moved to the TOP of the panel (first
                            section) — the user chooses the format first, then applies
                            the rest of the settings. */}

                        {/* Margin presets were moved INTO the Position section above —
                            placement controls (zone + edge distance) now live together. */}

                      </div>
                    }
                    actionLabel="Add Page Numbers"
                    onAction={handleAddNumbers}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || pageScopeInvalid || numberedCount === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Live preview — drag the number on any page to place it before you add numbers.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Add Page Numbers — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {pdfFile && !resultBlobUrl && (
                <>
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                    style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                    aria-label="Close settings panel"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={openSettingsNow}
                    aria-expanded={settingsOpen}
                    aria-label="Open settings panel"
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!showWorkspace && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-page-numbers.webp"
          alt="Free online PDF page number tool illustration showing stacked pages with numbered badges"
          ariaLabel="pdf-page-numbers illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Page Numberer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Nine positions, nine formats, full styling — Bold, Italic, Underline, background box, and any color. No signup, no watermark, no limits. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Add Page Numbers in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Number Pages for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From school essays to slide decks — number any PDF fast.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding page numbers to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Page Numbers: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding page numbers to a PDF — positions, formats, fonts, sizes, styles, and how to start numbering from any page.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Page Numbers Tool?</h3>
                <p>
                  A <strong>PDF Page Numbers tool</strong> stamps a small number on every page of
                  a PDF file. You pick the position (top or bottom, left, center, or right), the
                  format (plain number, Page 1, 1 of N, 1/N, or Page 1 of N), the font, and the
                  size. The tool loops through every page and draws the right number on
                  top.
                </p>
                <p>
                  Think of it as a printed book page number, but added to a PDF after the fact.
                  Once you click Add Page Numbers, every page shows its number in the position
                  you picked, with the format you picked. Anyone who opens the PDF can see the
                  numbers and use them to navigate or reference the file.
                </p>
                <p>
                  This is different from a digital bookmark or thumbnail — the numbers are drawn
                  directly on the page, just like text. They show up in print, in any PDF reader,
                  and stay in the file forever. Use Page Numbers for reports, contracts, essays,
                  scans, and any document people will reference by page.
                </p>

                <h3>Why Use Our Free PDF Page Numbers Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Nine positions.</strong> Pick any zone in the 3×3 grid — top-left to
                    bottom-right — or drag the number right in the live preview to place it
                    anywhere. Bottom-center is the most common choice and matches the look of
                    printed books.
                  </li>
                  <li>
                    <strong>Nine formats.</strong> Pick plain number (1, 2, 3), Page 1, 1 of N
                    (where N is the number of numbered pages), 1/N, Page 1 of N, roman numerals
                    (i, ii, iii or I, II, III), or letters (a, b, c or A, B, C). Choose the format
                    that matches the way your readers will cite the file.
                  </li>
                  <li>
                    <strong>Full styling.</strong> 17 fonts, sizes from 8 to 144 points, any
                    color, opacity, rotation, letter spacing, Bold, Italic, Underline, a
                    background box with its own color and padding, and a border. Match the look
                    of any document.
                  </li>
                  <li>
                    <strong>Custom ranges.</strong> Want to skip the cover or number only part of
                    the file? Switch Apply to pages to Custom range and add ranges like 2–20 or
                    1–3 and 7–9 — only the pages inside the ranges get numbers, still counting
                    1, 2, 3… in order.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library loops through every
                    page and draws the number on top. No upload, no signup, no server. Your file
                    stays on your device.
                  </li>
                </ul>

                <h3>How Adding Page Numbers Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw text on a page, and save the result. When
                  you click Add Page Numbers, the tool follows a simple loop.
                </p>
                <p>
                  For every numbered page in the document, the tool computes the page number
                  from the page's position in the numbered run — the first numbered page shows
                  1. It formats the string
                  (for example, "Page 3" or "3 of 10") using the format you chose. It then
                  computes the X and Y coordinates from the position you picked (top or bottom,
                  left, center, or right) and the page size. Finally, it calls
                  <code>page.drawText()</code> to drop the number on the page in the font and
                  size you picked.
                </p>
                <p>
                  After every page is processed, the tool saves the PDFDocument as a fresh file
                  and gives you a download link. The original text, images, and layout of your
                  PDF stay exactly as they were. Only a small text string is added to each page.
                </p>

                <h3>Step-by-Step: Using the PDF Page Numbers Tool</h3>
                <p>Follow these four steps to add page numbers to any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and shows
                    the page count. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Pick position, font, style and format.</strong> Tap a zone in the
                    3×3 position grid, or drag the number right in the live preview to place it
                    anywhere — or turn on Mosaic to repeat it all over the page. Pick one of
                    17 fonts and a size from 8 to 144 points, then style it: color, Bold,
                    Italic, Underline, background box, border, opacity, rotation. Pick a format
                    like plain number, Page 1, 1 of N, or 1/N.
                  </li>
                  <li>
                    <strong>Choose which pages get numbers.</strong> All pages (the default)
                    numbers everything 1, 2, 3… with nothing to type. To number only some pages
                    — like skipping the cover — switch Apply to pages to Custom range and add
                    ranges like 2–20, or 1–3 and 7–9.
                  </li>
                  <li>
                    <strong>Click Add Page Numbers.</strong> The tool loops through every page
                    and draws the right number. The result is built as a fresh PDF. Click
                    Download to save the numbered PDF to your device.
                  </li>
                </ol>

                <h3>Real-World Examples of Numbering a PDF</h3>
                <p>Here are three real jobs where a Page Numbers tool saves time:</p>
                <ul>
                  <li>
                    <strong>Number a school essay.</strong> A student writes a 12-page essay in
                    Google Docs, exports to PDF, and notices the page numbers are missing. They
                    upload the PDF, pick bottom-center, plain number, size 12, and click Add
                    Page Numbers. Every page is pre-numbered 1, 2, 3… for the teacher to
                    reference.
                  </li>
                  <li>
                    <strong>Number a contract with a cover.</strong> A lawyer has a 20-page
                    contract with a 1-page cover and wants the cover to stay clean. They upload
                    the PDF, pick bottom-right, "Page 1" format, size 10, switch Apply to pages
                    to Custom range and add the range 2–20. The cover stays blank and pages 2
                    through 20 show Page 1 through Page 19.
                  </li>
                  <li>
                    <strong>Number a slide deck for a Q&amp;A.</strong> A speaker exports 40
                    slides to PDF and wants the audience to be able to call out slide numbers
                    during the talk. They upload the deck, pick bottom-center, 1 of N format,
                    size 10. Every slide is pre-numbered and the audience can
                    say slide 27 when they have a question.
                  </li>
                </ul>

                <h3>Who Uses a PDF Page Numbers Tool? Industries and Roles</h3>
                <p>Lots of people need to add page numbers to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Students and teachers.</strong> Students number essays and reports
                    so teachers can cite page 3 or page 7. Teachers number worksheets and slide
                    decks so students can follow along and reference the right page.
                  </li>
                  <li>
                    <strong>Legal — contracts and briefs.</strong> Lawyers number contracts and
                    court filings so both sides can reference page 4 of 12 during negotiations
                    or arguments. Page numbers are required on most court filings.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants number every
                    page of a proposal so the client can reference specific sections. Page
                    numbers turn a long PDF into a navigable document.
                  </li>
                  <li>
                    <strong>Accounting — statements and invoices.</strong> Accountants number
                    multi-page financial statements so reviewers can cite page 7 of the
                    balance sheet. Numbers make audit and review easier.
                  </li>
                  <li>
                    <strong>Authors and self-publishers.</strong> Authors add page numbers to
                    manuscript drafts so beta readers can leave feedback like fix typo on page
                    47. Numbers make collaboration on long documents possible.
                  </li>
                </ul>

                <h3>PDF Page Numbers Glossary: Key Terms Explained</h3>
                <p>These five words show up a lot when people talk about page numbering a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the number lands. Nine options in a 3×3 grid: top-left,
                    top-center, top-right, middle-left, middle-center, middle-right, bottom-left,
                    bottom-center, and bottom-right. Bottom-center is
                    the most common choice for printed books.</dd>
                  </div>
                  <div>
                    <dt><strong>Format</strong></dt>
                    <dd>How the page number looks as a string. Plain number shows just "3". Page
                    shows "Page 3". Of-N shows "3 of 10". Slash-N shows "3/10". Pick the format
                    your readers expect.</dd>
                  </div>
                  <div>
                    <dt><strong>Custom Range</strong></dt>
                    <dd>A From–To pair that limits which pages get numbers. Add several ranges
                    (like 2–20 to skip a cover, or 1–3 and 7–9) as chips; only the pages inside
                    the chips get numbers, counted 1, 2, 3… in page order.</dd>
                  </div>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for text size. One point is 1/72 of an inch.
                    Page numbers are typically 10 to 12 points — small enough to be unobtrusive
                    but readable on print and screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Margin</strong></dt>
                    <dd>The distance from the page edge to the page number text. None keeps
                    the number flush at the full page corner; Small, Medium and Large add
                    a margin so the number does not get cut off in print. Default is
                    none; pick small, medium or large for more breathing room.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your page numbers will look clean and stay readable:</p>
                <ul>
                  <li>
                    <strong>Pick bottom-center for printed documents.</strong> That is where
                    readers expect page numbers. Top-center is fine for slide decks. Bottom-right
                    works for contracts where the page number should be easy to flip to.
                  </li>
                  <li>
                    <strong>Use 1 of N for reference documents.</strong> Contracts, briefs, and
                    reports benefit from the total page count next to each number. Readers can
                    see at a glance they are on page 4 of 20.
                  </li>
                  <li>
                    <strong>Match the font to the document.</strong> Helvetica for clean modern
                    look. Times for academic and legal. Courier for code listings or technical
                    documents. The number font should match the body font when possible.
                  </li>
                  <li>
                    <strong>Skip the cover with a custom range.</strong> Cover pages look cleaner
                    without a number. Switch Apply to pages to Custom range and add the range
                    2–20 (or whatever your last page is) so the cover stays
                    blank and page 2 shows "1" (or "Page 1", or "1 of N").
                  </li>
                  <li>
                    <strong>Test on a 3-page PDF first.</strong> Run the tool on a short PDF,
                    open the result, and confirm the position, format, and font look right. Then
                    run it on the full document. Faster than redoing a 200-page PDF.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most page-numbering problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to skip the cover.</strong> If you number every page,
                    your cover shows "1" or "Page 1" right on the artwork. Use a custom range
                    that starts at page 2 when you have a cover, title, or contents page.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point number is
                    hard to read on a print-out and invisible on a phone screen. The 45-point
                    default is easy to see; drop it down a little for dense documents and
                    nudge it up for posters.
                  </li>
                  <li>
                    <strong>Picking a position that overlaps content.</strong> If your PDF has
                    page footers already, the bottom-center position may overlap. Check the
                    preview or open the downloaded PDF and make sure the number does not cover
                    existing text.
                  </li>
                  <li>
                    <strong>Re-numbering an already-numbered PDF.</strong> If your PDF already
                    has page numbers, running this tool adds a second set on top. Strip the old
                    numbers first (or use a different position so they do not overlap).
                  </li>
                </ul>

                <h3>PDF Page Numbers vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> stamps one big centered piece of text on
                  every page. You could type "Page 1" as a watermark, but the size and position
                  are preset for a big centered look. Page Numbers gives you small numbers in
                  the corner — the standard look readers expect.
                </p>
                <p>
                  A <strong>PDF Add Text tool</strong> lets you place any text at any X and Y on
                  one page or every page. You could manually add a number to every page with
                  Add Text, but you would have to compute and type each number yourself. Page
                  Numbers automates the loop — you set the format once, the tool fills in the
                  right number on every page.
                </p>
                <p>
                  Use <strong>Page Numbers</strong> when you want small numbered labels in the
                  corner of every page. Use Watermark when you want a big stamp across every
                  page. Use Add Text when you want to place a specific string at a specific spot
                  on one page. Most users keep all three tools around and pick the right one for
                  the job.
                </p>

                <h3>Ready to Number Your PDF?</h3>
                <p>
                  You now know what a PDF Page Numbers tool is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, pick a position, format, font, and size, set the start
                  page if you need one, and click Add Page Numbers. In a few seconds you will
                  have a numbered PDF ready to share or print. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Page Numbers tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-page-numbers/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Add Page Numbers?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Nine positions, nine formats, full styling. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Hash className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
