'use client';

/**
 * BookCoverDesignerClient — Book Cover & Label Designer with QR + Barcode.
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% browser-based design studio in a FULL-SCREEN app-frame layout: one
 * premium CENTER preview stage (dot-grid backdrop, floating status chips,
 * floating undo/redo + back buttons, layered canvas card, clean empty-state)
 * over ONE unified bottom bar. The bar holds every section as an icon+label
 * button — Templates · Canvas · Background · QR code · Barcode · Text · Icons
 * · Images · Project, plus Layer · Layers · Export. Tapping a button opens
 * that section's settings in a single bottom drawer (scrollable); tapping the
 * same button again closes it. Same behaviour on every breakpoint.
 *
 * Everything runs on-device: HTML5 Canvas + local libraries only. Fonts load
 * from Google Fonts in the browser (75+ premium families with bold / italic /
 * underline / strikethrough / curve support). QR output reuses the exact
 * `qrcode` engine that powers src/lib/qr-generator.ts (import-only) and every
 * barcode type renders through bwip-js (import-only) — neither engine is
 * modified by this file.
 */

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import ContentPageShell from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList, RelatedToolGrid } from '@/components/shared/ToolLanding';
import { DEFAULT_RELATED_TOOLS } from '@/components/shared/ImageToolShell';
import UploadDropzone from '@/components/shared/UploadDropzone';
// QR engine: the `qrcode` package is the exact engine that powers
// src/lib/qr-generator.ts (QREndless's QR generator wraps it with the same
// options). Using it directly here keeps this page lightweight while
// producing identical QR output — and does not modify the QR tool engine.
import * as QRCodeMod from 'qrcode';
import { ensureFontsNow, FONTS, GOOGLE_FONTS_HREF } from './designer-fonts';
import {
  BARCODE_GROUPS,
  BARCODE_TYPE_COUNT,
  CANVAS_PRESETS,
  ICON_CATEGORIES,
  ICON_COUNT,
  ICON_LIBRARY,
  SHAPE_OPTIONS,
  TEMPLATES,
  type BgPattern,
  barcodeSample,
  barcodeTypeHint,
  barcodeTypeLabel,
  createAssets,
  defaultDoc,
  drawScene,
  type EngineAssets,
  drawShapePreview,
  effectiveHeight,
  friendlyBarcodeError,
  hitTest,
  isMatrixBcid,
  layerCorners,
  makeBarcodeLayer,
  makeIconLayer,
  makeImageLayer,
  makeQrLayer,
  makeShapeLayer,
  makeTemplateDoc,
  makeTextLayer,
  measureTextLayout,
  shapeKindOf,
  uid,
  type BarcodeLayer,
  type DesignDoc,
  type IconLayer,
  type ImageLayer,
  type Layer,
  type QrLayer,
  type ShapeKind,
  type ShapeLayer,
  type TextLayer,
} from './designer-engine';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Barcode as BarcodeIcon,
  BookOpen,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  Palette,
  Plus,
  QrCode,
  Redo2,
  RotateCw,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
} from '@/components/shared/sprite-icons';

// Designer landing: SiteHeader comes from ContentPageShell; the standard
// site-wide PremiumFooter renders below the marketing sections so the page
// reads like every other QREndless tool page.

// ─── Small helpers ───────────────────────────────────────────────────────────

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read file'));
    r.readAsDataURL(file);
  });
}

const dist2 = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function collectFontSpecs(doc: DesignDoc): { font: string; weight: number; italic?: boolean }[] {
  const out = new Map<string, { font: string; weight: number; italic?: boolean }>();
  for (const l of doc.layers) {
    if (l.type === 'text') {
      out.set(`${l.font}|${l.weight}|${l.italic ? 1 : 0}`, { font: l.font, weight: l.weight, italic: l.italic });
    }
  }
  return Array.from(out.values());
}

// ─── Template thumbnails — true mini renders so every template design is
//     understood at a glance (box-type preview cards in the Templates panel) ──

/** Shared lazy bwip-js loader for thumbnails (module-cached — loads once). */
let bwipSharedPromise: Promise<{
  toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
}> | null = null;
function getBwipShared() {
  if (!bwipSharedPromise) {
    bwipSharedPromise = import('bwip-js').then(
      (mod) =>
        ((mod as { default?: unknown }).default ?? mod) as {
          toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
        },
    );
  }
  return bwipSharedPromise;
}

const THUMB_W = 132;
const THUMB_H = 96;

/**
 * Draws a true-to-scale mini render of a template into a small canvas using
 * the SAME drawScene engine as the stage — identical output, just scaled.
 * QR/barcode layers render into a thumb-local asset map; fonts are awaited
 * first. Never throws: a failed asset simply skips that layer's bitmap.
 */
function TemplateThumb({ tid }: { tid: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    const c = ref.current;
    const doc = makeTemplateDoc(tid);
    if (!c || !doc) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fit = Math.min(THUMB_W / doc.width, THUMB_H / doc.height);
    const scale = fit * dpr;
    c.width = Math.max(1, Math.round(doc.width * scale));
    c.height = Math.max(1, Math.round(doc.height * scale));
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const assets: EngineAssets = createAssets();
    const layout = new Map<string, { lines: string[]; height: number }>();
    const jobs: Promise<void>[] = [];

    for (const l of doc.layers) {
      if (l.type === 'qrcode') {
        const q = l as QrLayer;
        const id = l.id;
        jobs.push(
          QRCodeMod.toDataURL(q.data, {
            errorCorrectionLevel: q.ecc,
            margin: q.margin,
            width: 240,
            color: { dark: q.dark, light: q.light },
          })
            .then((dataUrl) => loadImage(dataUrl))
            .then((img) => {
              assets.qr.set(id, { key: `thumb-${id}`, bitmap: img, w: img.naturalWidth, h: img.naturalHeight });
            })
            .catch(() => undefined),
        );
      } else if (l.type === 'barcode') {
        const b = l as BarcodeLayer;
        const id = l.id;
        jobs.push(
          getBwipShared()
            .then((bwip) => {
              const cc = document.createElement('canvas');
              const opts: Record<string, unknown> = {
                bcid: b.bcid,
                text: b.data,
                scale: 4,
                includetext: b.showText,
                textxalign: 'center',
                paddingwidth: 4,
                paddingheight: 4,
              };
              const okHex = (v: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : undefined);
              const bar = okHex(b.barColor);
              if (bar) opts.barcolor = bar;
              const tc = okHex(b.textColor);
              if (tc) opts.textcolor = tc;
              if (!isMatrixBcid(b.bcid)) opts.height = clamp(b.barHeight, 4, 30);
              bwip.toCanvas(cc, opts);
              assets.barcode.set(id, { key: `thumb-${id}`, canvas: cc });
            })
            .catch(() => undefined),
        );
      }
    }

    const paint = () => {
      if (dead) return;
      try {
        drawScene(ctx, doc, assets, scale, layout);
        setReady(true);
      } catch {
        // thumbnail rendering must never break the panel
      }
    };

    Promise.all([...jobs, ensureFontsNow(collectFontSpecs(doc)).catch(() => false)]).then(paint);
    return () => {
      dead = true;
    };
  }, [tid]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: THUMB_W, height: THUMB_H }}
      className={`rounded-md ring-1 ring-black/10 transition-opacity duration-300 dark:ring-white/15 ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

const TYPE_ICON: Record<Layer['type'], typeof Type> = {
  text: Type,
  image: ImagePlus,
  qrcode: QrCode,
  barcode: BarcodeIcon,
  rect: Square,
  ellipse: Circle,
  shape: Sparkles,
  icon: Layers,
};

/** Insert-panel section ids — the bottom bar shows ONE section at a time. */
type InsertTabId =
  | 'templates'
  | 'size'
  | 'background'
  | 'resources'
  | 'qr'
  | 'barcode'
  | 'text-shapes'
  | 'images'
  | 'project';

/** Edit & export panel section ids. */
type EditTabId = 'layer' | 'layers' | 'export';

/** Every panel id the unified bottom bar can open. */
type PanelId = InsertTabId | EditTabId;

/**
 * Compact icon+label buttons that live in the ONE unified bottom bar.
 * Labels are short forms; the full section title renders as the drawer header
 * and as every button's title tooltip, so no wording is lost.
 */
const INSERT_TABS: { id: InsertTabId; label: string; title: string; icon: typeof Type }[] = [
  { id: 'templates', label: 'Templates', title: `Start — ${TEMPLATES.length} premium templates incl. full wrap covers`, icon: Sparkles },
  { id: 'size', label: 'Canvas', title: 'Canvas size & presets', icon: Square },
  { id: 'background', label: 'Background', title: 'Background — colors, gradients, textures & upload', icon: ImagePlus },
  { id: 'resources', label: 'Resources', title: 'Resources — components, icons & shapes', icon: Palette },
  { id: 'qr', label: 'QR code', title: 'Add QR code', icon: QrCode },
  { id: 'barcode', label: 'Barcode', title: 'Add barcode', icon: BarcodeIcon },
  { id: 'text-shapes', label: 'Text', title: 'Text styles & quick presets', icon: Type },
  { id: 'images', label: 'Images', title: 'Add images & designs (Figma / Canva / PSD exports)', icon: ImagePlus },
  { id: 'project', label: 'Project', title: 'Project file', icon: Save },
];

/** Edit & export buttons in the unified bottom bar. */
const EDIT_TABS: { id: EditTabId; label: string; title: string; icon: typeof Type }[] = [
  { id: 'layer', label: 'Layer', title: 'Selected layer', icon: Settings2 },
  { id: 'layers', label: 'Layers', title: 'Layers', icon: Layers },
  { id: 'export', label: 'Export', title: 'Export', icon: Download },
];

/** One bottom-bar button — every panel shares this shape. */
interface PanelDef {
  id: PanelId;
  label: string;
  title: string;
  icon: typeof Type;
  group: 'insert' | 'edit';
}

/** All bar buttons in order — insert sections, then the edit & export group. */
const ALL_PANELS: PanelDef[] = [
  ...INSERT_TABS.map((t) => ({ ...t, group: 'insert' as const })),
  ...EDIT_TABS.map((t) => ({ ...t, group: 'edit' as const })),
];

/** Category chips for the Templates gallery (derived from the catalog). */
const TEMPLATE_CATS = ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.cat)))];

/** Quick background colors (WYSIWYG swatches). */
const BG_COLORS = ['#ffffff', '#f5f5f4', '#f4efe4', '#fdefd8', '#fde68a', '#e7f6f2', '#d9f99d', '#fecaca', '#fbcfe8', '#1c1917', '#14532d', '#111111'];

/** One-tap background gradients (CSS direction, rendered by the engine). */
const GRADIENT_PRESETS = [
  { id: 'sunset', label: 'Sunset', from: '#f97316', to: '#7c2d12', angle: 160 },
  { id: 'ember', label: 'Ember', from: '#ef4444', to: '#450a0a', angle: 180 },
  { id: 'gold', label: 'Gold', from: '#fde68a', to: '#b45309', angle: 160 },
  { id: 'forest', label: 'Forest', from: '#22c55e', to: '#14532d', angle: 160 },
  { id: 'sage', label: 'Sage', from: '#d9f99d', to: '#3f6212', angle: 160 },
  { id: 'rose', label: 'Rose', from: '#fda4af', to: '#881337', angle: 160 },
  { id: 'candy', label: 'Candy', from: '#fbcfe8', to: '#f97316', angle: 135 },
  { id: 'sand', label: 'Sand', from: '#fef3c7', to: '#d97706', angle: 135 },
  { id: 'ink', label: 'Ink', from: '#3f3f46', to: '#09090b', angle: 160 },
  { id: 'paper', label: 'Paper', from: '#ffffff', to: '#e7e5e4', angle: 160 },
  { id: 'mint', label: 'Mint', from: '#ccfbf1', to: '#0f766e', angle: 160 },
  { id: 'wine', label: 'Wine', from: '#fb7185', to: '#4c0519', angle: 160 },
];

/** Background textures drawn by the engine (neutral, low-contrast). */
const BG_PATTERNS: { id: BgPattern; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'lines', label: 'Lines' },
  { id: 'checker', label: 'Checker' },
  { id: 'plus', label: 'Plus' },
];

/** Text quick-styles — tap to insert a fully-styled text layer. */
const TEXT_PRESETS: { id: string; label: string; hint: string; layer: Partial<TextLayer> }[] = [
  { id: 'title-serif', label: 'The Silent Deep', hint: 'Serif title', layer: { text: 'YOUR TITLE HERE', font: 'Prata', size: 44, weight: 400, color: '#1c1917' } },
  { id: 'title-display', label: 'BOLD TITLE', hint: 'Display title', layer: { text: 'BOLD TITLE', font: 'Anton', size: 52, weight: 400, color: '#111111' } },
  { id: 'title-caps', label: 'SPACED CAPS', hint: 'Classic caps', layer: { text: 'SPACED CAPS', font: 'Cinzel', size: 34, weight: 700, letterSpacing: 4, color: '#1c1917' } },
  { id: 'subtitle', label: 'A novel of the deep', hint: 'Serif subtitle', layer: { text: 'A novel of the deep', font: 'Cormorant Garamond', size: 21, weight: 400, italic: true, color: '#57534e' } },
  { id: 'eyebrow', label: 'BESTSELLING AUTHOR', hint: 'Letter-spaced eyebrow', layer: { text: 'EYEBROW TEXT', font: 'Inter', size: 12, weight: 600, letterSpacing: 5, color: '#78716c' } },
  { id: 'body', label: 'Body paragraph…', hint: 'Reading body', layer: { text: 'Body text — double-click it on the canvas to edit in place.', font: 'Lora', size: 15, weight: 400, color: '#374151', align: 'left', lineHeight: 1.55 } },
  { id: 'quote', label: '“A quote to remember”', hint: 'Pull quote', layer: { text: '“A quote to remember”', font: 'Playfair Display', size: 24, weight: 600, italic: true, color: '#1c1917' } },
  { id: 'script', label: 'with love,', hint: 'Script accent', layer: { text: 'with love,', font: 'Great Vibes', size: 30, weight: 400, color: '#b45309' } },
  { id: 'spine', label: 'SPINE TEXT Ↄ', hint: 'Rotated spine title', layer: { text: 'SPINE TITLE', font: 'Bebas Neue', size: 28, weight: 400, letterSpacing: 3, color: '#111111', rotation: 90 } },
  { id: 'curved', label: 'CURVED BADGE', hint: 'Arc text', layer: { text: 'CURVED TEXT', font: 'Bebas Neue', size: 24, weight: 400, letterSpacing: 3, color: '#111111', curve: 110 } },
];

/** Pre-built multi-layer components — one tap inserts every part, all editable. */
interface ComponentDef {
  id: string;
  label: string;
  hint: string;
  icon: typeof Type;
  make: (W: number, H: number) => Layer[];
}

const COMPONENTS: ComponentDef[] = [
  {
    id: 'award-seal',
    label: 'Award seal',
    hint: 'Rings + medal + curved text',
    icon: ShieldCheck,
    make: (W, H) => {
      const s = Math.round(Math.min(W, H) * 0.36);
      const cx = Math.round(W / 2);
      const cy = Math.round(H / 2);
      return [
        makeShapeLayer('ring', { x: cx, y: cy, w: s, h: s, fill: 'transparent', stroke: '#b45309', strokeWidth: 2.5, name: 'Seal ring' }),
        makeShapeLayer('ring', { x: cx, y: cy, w: Math.round(s * 0.8), h: Math.round(s * 0.8), fill: 'transparent', stroke: '#b45309', strokeWidth: 1, name: 'Seal inner ring' }),
        makeIconLayer({ icon: 'award', x: cx, y: cy, w: Math.round(s * 0.36), h: Math.round(s * 0.36), stroke: '#b45309', strokeWidth: 1.8, name: 'Award icon' }),
        makeTextLayer({ text: 'AWARD WINNING', font: 'Bebas Neue', size: Math.max(14, Math.round(s * 0.1)), weight: 400, color: '#b45309', letterSpacing: 3, curve: 110, x: cx, y: cy - Math.round(s * 0.18), w: Math.round(s * 1.05), name: 'Seal arc top' }),
        makeTextLayer({ text: 'EST. 2024', font: 'Bebas Neue', size: Math.max(12, Math.round(s * 0.085)), weight: 400, color: '#b45309', letterSpacing: 3, curve: -110, x: cx, y: cy + Math.round(s * 0.2), w: Math.round(s * 0.9), name: 'Seal arc bottom' }),
      ];
    },
  },
  {
    id: 'quote-card',
    label: 'Quote card',
    hint: 'Panel + quote + attribution',
    icon: Type,
    make: (W) => {
      const w = Math.round(W * 0.72);
      const cx = Math.round(W / 2);
      const cy = Math.round(W / 2);
      return [
        makeShapeLayer('rect', { x: cx, y: cy, w, h: Math.round(w * 0.62), fill: '#faf8f3', stroke: '#1c1917', strokeWidth: 1, radius: 14, name: 'Quote panel' }),
        makeTextLayer({ text: '“A book is a dream you hold in your hands.”', font: 'Playfair Display', size: Math.max(16, Math.round(W * 0.045)), weight: 600, italic: true, color: '#1c1917', x: cx, y: cy - 18, w: w - 64, name: 'Quote text' }),
        makeShapeLayer('line', { x: cx - 60, y: cy + Math.round(w * 0.14), w: 56, h: 1.5, fill: 'transparent', stroke: '#b45309', strokeWidth: 1.5, name: 'Quote rule' }),
        makeTextLayer({ text: '— NEIL GAIMAN', font: 'Inter', size: Math.max(10, Math.round(W * 0.022)), weight: 600, color: '#78716c', letterSpacing: 3, x: cx, y: cy + Math.round(w * 0.2), w: w - 64, name: 'Quote source' }),
      ];
    },
  },
  {
    id: 'author-block',
    label: 'Author block',
    hint: 'Heading + bio + rule',
    icon: Type,
    make: (W, H) => {
      const cx = Math.round(W / 2);
      const cy = Math.round(H * 0.32);
      const w = Math.round(W * 0.7);
      return [
        makeShapeLayer('line', { x: cx, y: cy - Math.round(W * 0.09), w: 64, h: 2, fill: 'transparent', stroke: '#b45309', strokeWidth: 2, name: 'Author rule' }),
        makeTextLayer({ text: 'ABOUT THE AUTHOR', font: 'Inter', size: Math.max(10, Math.round(W * 0.02)), weight: 700, color: '#b45309', letterSpacing: 3, align: 'left', x: cx, y: cy - Math.round(W * 0.055), w, name: 'Author heading' }),
        makeTextLayer({ text: 'Write a short author bio here — where you live, what you write, and one thing readers would never guess.', font: 'Lora', size: Math.max(12, Math.round(W * 0.028)), weight: 400, color: '#44403c', align: 'left', x: cx, y: cy + Math.round(W * 0.01), w, lineHeight: 1.55, name: 'Author bio' }),
      ];
    },
  },
  {
    id: 'divider-ornament',
    label: 'Divider ornament',
    hint: 'Line · diamond · line',
    icon: Sparkles,
    make: (W, H) => {
      const cx = Math.round(W / 2);
      const cy = Math.round(H / 2);
      const arm = Math.round(W * 0.14);
      return [
        makeShapeLayer('line', { x: cx - arm - 16, y: cy, w: arm, h: 1.5, fill: 'transparent', stroke: '#1c1917', strokeWidth: 1.2, name: 'Divider left' }),
        makeShapeLayer('diamond', { x: cx, y: cy, w: 10, h: 10, fill: '#1c1917', name: 'Divider diamond' }),
        makeShapeLayer('line', { x: cx + arm + 16, y: cy, w: arm, h: 1.5, fill: 'transparent', stroke: '#1c1917', strokeWidth: 1.2, name: 'Divider right' }),
      ];
    },
  },
  {
    id: 'corner-frame',
    label: 'Corner brackets',
    hint: '4 L-corners frame',
    icon: Square,
    make: (W, H) => {
      const inset = Math.round(Math.min(W, H) * 0.06);
      const arm = Math.round(Math.min(W, H) * 0.14);
      const lw = Math.max(2, Math.round(Math.min(W, H) * 0.008));
      return [
        makeShapeLayer('corner', { x: inset, y: inset, w: arm, h: arm, fill: 'transparent', stroke: '#1c1917', strokeWidth: lw, name: 'Corner TL' }),
        makeShapeLayer('corner', { x: W - inset, y: inset, w: arm, h: arm, fill: 'transparent', stroke: '#1c1917', strokeWidth: lw, name: 'Corner TR', rotation: 90 }),
        makeShapeLayer('corner', { x: W - inset, y: H - inset, w: arm, h: arm, fill: 'transparent', stroke: '#1c1917', strokeWidth: lw, name: 'Corner BR', rotation: 180 }),
        makeShapeLayer('corner', { x: inset, y: H - inset, w: arm, h: arm, fill: 'transparent', stroke: '#1c1917', strokeWidth: lw, name: 'Corner BL', rotation: 270 }),
      ];
    },
  },
  {
    id: 'title-stack',
    label: 'Title stack',
    hint: 'Eyebrow + title + rule + sub',
    icon: Type,
    make: (W, H) => {
      const cx = Math.round(W / 2);
      const cy = Math.round(H * 0.24);
      return [
        makeTextLayer({ text: 'CHAPTER ONE', font: 'Inter', size: Math.max(10, Math.round(W * 0.02)), weight: 600, color: '#78716c', letterSpacing: 6, x: cx, y: cy - Math.round(W * 0.07), w: W * 0.8, name: 'Eyebrow' }),
        makeTextLayer({ text: 'YOUR TITLE', font: 'Anton', size: Math.max(22, Math.round(W * 0.075)), weight: 400, color: '#111111', x: cx, y: cy, w: W * 0.85, name: 'Title' }),
        makeShapeLayer('line', { x: cx, y: cy + Math.round(W * 0.055), w: 110, h: 3, fill: 'transparent', stroke: '#ea580c', strokeWidth: 3, name: 'Accent rule' }),
        makeTextLayer({ text: 'A one-line subtitle goes here', font: 'Cormorant Garamond', size: Math.max(13, Math.round(W * 0.03)), weight: 400, italic: true, color: '#57534e', x: cx, y: cy + Math.round(W * 0.09), w: W * 0.8, name: 'Subtitle' }),
      ];
    },
  },
  {
    id: 'star-rating',
    label: 'Star rating row',
    hint: 'Five gold stars',
    icon: Sparkles,
    make: (W, H) => {
      const cy = Math.round(H / 2);
      const s = Math.max(18, Math.round(Math.min(W, H) * 0.09));
      const gap = Math.round(s * 1.3);
      const xs = [-2, -1, 0, 1, 2].map((k) => Math.round(W / 2 + k * gap));
      return xs.map((x, i) => makeShapeLayer('star5', { x, y: cy, w: s, h: s, fill: i < 4 ? '#f59e0b' : '#e7e5e4', name: `Star ${i + 1}` }));
    },
  },
  {
    id: 'ribbon-banner',
    label: 'Ribbon banner',
    hint: 'Ribbon + centered text',
    icon: Palette,
    make: (W) => {
      const cx = Math.round(W / 2);
      const cy = Math.round(W * 0.28);
      const w = Math.round(W * 0.62);
      return [
        makeShapeLayer('ribbon', { x: cx, y: cy, w, h: Math.round(w * 0.4), fill: '#b91c1c', name: 'Ribbon' }),
        makeTextLayer({ text: 'NEW RELEASE', font: 'Bebas Neue', size: Math.max(14, Math.round(W * 0.038)), weight: 400, color: '#ffffff', letterSpacing: 4, x: cx, y: cy - Math.round(w * 0.045), w: w * 0.7, name: 'Ribbon text' }),
      ];
    },
  },
  {
    id: 'bestseller-badge',
    label: 'Bestseller badge',
    hint: 'Rotated corner badge',
    icon: Sparkles,
    make: (W, H) => {
      const s = Math.round(Math.min(W, H) * 0.3);
      const x = Math.round(W * 0.18);
      const y = Math.round(H * 0.18);
      return [
        makeShapeLayer('rect', { x, y, w: s, h: Math.round(s * 0.34), fill: '#b91c1c', rotation: -12, name: 'Badge band' }),
        makeTextLayer({ text: 'BESTSELLER', font: 'Bebas Neue', size: Math.max(13, Math.round(s * 0.14)), weight: 400, color: '#ffffff', letterSpacing: 3, rotation: -12, x, y: y - Math.round(s * 0.012), w: s * 0.9, name: 'Badge text' }),
      ];
    },
  },
  {
    id: 'barcode-block',
    label: 'ISBN barcode block',
    hint: 'White patch + EAN-13',
    icon: BarcodeIcon,
    make: (W, H) => {
      const w = Math.round(Math.min(W * 0.4, 320));
      const cx = Math.round(W / 2);
      const cy = Math.round(H * 0.8);
      return [
        makeShapeLayer('rect', { x: cx, y: cy, w: w + 40, h: Math.round(w * 0.42) + 28, fill: '#ffffff', radius: 6, name: 'Barcode patch' }),
        makeBarcodeLayer({ x: cx, y: cy, w, h: Math.round(w * 0.42), bcid: 'ean13', data: '9783161484100', barHeight: 12, name: 'ISBN barcode' }),
      ];
    },
  },
  {
    id: 'qr-patch',
    label: 'QR patch',
    hint: 'White rounded patch + QR',
    icon: QrCode,
    make: (W, H) => {
      const s = Math.round(Math.min(W, H) * 0.28);
      const cx = Math.round(W / 2);
      const cy = Math.round(H / 2);
      return [
        makeShapeLayer('rect', { x: cx, y: cy, w: s + 32, h: s + 32, fill: '#ffffff', radius: 12, name: 'QR patch' }),
        makeQrLayer({ x: cx, y: cy, w: s, h: s, dark: '#111111', light: '#ffffff' }),
      ];
    },
  },
  {
    id: 'publisher-strip',
    label: 'Publisher strip',
    hint: 'Bottom band + imprint',
    icon: Layers,
    make: (W, H) => {
      const h = Math.max(28, Math.round(H * 0.06));
      return [
        makeShapeLayer('rect', { x: Math.round(W / 2), y: H - h / 2, w: W, h, fill: '#1c1917', name: 'Publisher band' }),
        makeTextLayer({ text: 'QRENDLESS PRESS', font: 'Inter', size: Math.max(10, Math.round(W * 0.02)), weight: 600, color: '#f5f5f4', letterSpacing: 4, x: Math.round(W / 2), y: H - h / 2, w: W * 0.9, name: 'Publisher text' }),
      ];
    },
  },
  {
    id: 'blurb-block',
    label: 'Praise quote block',
    hint: 'Heading + quote + source',
    icon: Copy,
    make: (W, H) => {
      const cx = Math.round(W / 2);
      const cy = Math.round(H * 0.55);
      const w = Math.round(W * 0.72);
      return [
        makeTextLayer({ text: 'PRAISE FOR THE AUTHOR', font: 'Inter', size: Math.max(10, Math.round(W * 0.02)), weight: 700, color: '#78716c', letterSpacing: 4, x: cx, y: cy - Math.round(W * 0.08), w, name: 'Praise heading' }),
        makeTextLayer({ text: '“Impossible to put down — the best book I have read all year.”', font: 'Cormorant Garamond', size: Math.max(14, Math.round(W * 0.032)), weight: 400, italic: true, color: '#1c1917', x: cx, y: cy, w, lineHeight: 1.4, name: 'Praise quote' }),
        makeTextLayer({ text: '— THE DAILY POST', font: 'Inter', size: Math.max(9, Math.round(W * 0.018)), weight: 600, color: '#b45309', letterSpacing: 2, x: cx, y: cy + Math.round(W * 0.075), w, name: 'Praise source' }),
      ];
    },
  },
];

const FONT_CATEGORIES = ['Serif', 'Sans', 'Display', 'Script', 'Mono'] as const;

/** Browser canvas safety cap — exports beyond this are downscaled with a note. */
const MAX_EXPORT_PX = 85_000_000;
/** PDF page-picker thumbnail cap — keeps memory flat on huge books. */
const MAX_PDF_THUMBS = 48;

type Gesture =
  | { mode: 'move'; id: string; start: Layer; startPtr: { x: number; y: number } }
  | { mode: 'resize'; id: string; start: Layer; corner: number; startPtr: { x: number; y: number } }
  | { mode: 'rotate'; id: string; start: Layer; startOffset: number };

// ─── Palette swatches (canvas / svg previews — WYSIWYG with the engine) ─────

function ShapeSwatch({ kind }: { kind: ShapeKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const size = 28;
    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawShapePreview(ctx, kind, size, '#8b8f94');
  }, [kind]);
  return <canvas ref={ref} aria-hidden="true" className="block" />;
}

function IconSwatch({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className ?? 'h-5 w-5'} aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Canva-style B / I / U / S typography toggle button. */
function StyleToggle({
  active,
  glyph,
  css,
  label,
  onClick,
}: {
  active: boolean;
  glyph: string;
  css: React.CSSProperties;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      size="sm"
      variant={active ? 'default' : 'outline'}
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className="h-9 w-9 p-0"
    >
      <span className={`text-[13px] leading-none ${active ? 'text-primary-foreground' : 'text-foreground'}`} style={css}>
        {glyph}
      </span>
    </Button>
  );
}

// ─── Static marketing content ────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Palette,
    title: 'Design on top of any art',
    desc: 'Upload a Figma, Canva, or Photoshop export as the canvas background — or drop in a full book PDF and pick any page. Then reposition, restyle and redesign anything without leaving the browser.',
  },
  {
    icon: QrCode,
    title: 'Real QR engine built in',
    desc: 'QR codes are generated by the same battle-tested engine that powers the QREndless QR generator — ECC levels, colors, quiet zone. Scan-accurate, print-safe.',
  },
  {
    icon: BarcodeIcon,
    title: 'Every barcode type — 100+',
    desc: 'The complete QREndless catalog, identical to the Barcode Generator: Code 128/39/93/11/49/16K, EAN-13/8, UPC-A/E, ISBN, ITF-14, MSI, GS1-128, GS1 DataBar, HIBC, postal codes, Data Matrix, PDF417, Aztec and more — all rendered by the full bwip-js engine.',
  },
  {
    icon: Type,
    title: 'A-to-Z typography',
    desc: `${FONTS.length} premium fonts across serif, sans, display, script and mono. Bold, italic, underline, strikethrough, letter spacing, line height and word-wrap — plus a curve slider that arcs text around circles for badges, jars and stickers.`,
  },
  {
    icon: Sparkles,
    title: 'Templates, resources & full wrap covers',
    desc: `${TEMPLATES.length} premium templates including TRUE FULL-WRAP covers (back + spine + front with fold guides), ${COMPONENTS.length} one-tap components (award seals, quote cards, ribbon banners, barcode & QR patches…), ${SHAPE_OPTIONS.length} shape styles, a ${ICON_COUNT}-icon outline library, background gradients & textures, element drop shadows and text outlines.`,
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    desc: 'Everything runs locally in your browser with Canvas + local libraries. Your design files are never uploaded to any server. No signup, no watermark.',
  },
];

const HOW_IT_WORKS = [
  {
    icon: ImagePlus,
    title: '1. Upload your design',
    desc: 'Drop in your book cover, label, or brand art — PNG, JPEG, WebP or a full PDF (pick any page as the background). Or start from a blank preset or a ready-made template: book covers, product labels, price tags, social posts, stickers.',
  },
  {
    icon: Settings2,
    title: '2. Add QR + barcode + text',
    desc: `Insert QR codes, any barcode symbology, text layers (${FONTS.length} fonts with bold / italic / underline / curve / outline), ${SHAPE_OPTIONS.length} shape styles, ${ICON_COUNT} outline icons and ${COMPONENTS.length} ready-made components. Drag to place, corners to resize, the top handle to rotate, add drop shadows — fine-tune in the settings panel.`,
  },
  {
    icon: Download,
    title: '3. Download hi-res',
    desc: 'Export as PNG, JPEG, WebP, or print-ready PDF at up to 4x scale (auto-capped to your browser\u2019s canvas limit, so it never crashes). Save the project file too — reload it anytime to redesign or reuse for the next product run.',
  },
];

const USE_CASES = [
  {
    icon: BookOpen,
    name: 'Book covers',
    desc: 'Place your ISBN barcode and author website QR straight onto the cover art, export print-ready PDF at 300 DPI.',
  },
  {
    icon: BarcodeIcon,
    name: 'Product & brand labels',
    desc: 'UPC-A, EAN-13, GS1-128 or Code 128 on any label design. Perfect for packaging, jars, bottles and retail stickers.',
  },
  {
    icon: QrCode,
    name: 'Packaging with QR',
    desc: 'Link packaging to menus, manuals, or promotions with a QR code placed exactly where your design needs it.',
  },
  {
    icon: Layers,
    name: 'Posters & social',
    desc: 'Event posters, store flyers, square posts and 9:16 stories with scannable QR codes — export PNG for social and PDF for print.',
  },
];

const FAQS = [
  {
    q: 'Can I upload a design made in Figma or Canva?',
    a: 'Yes. Export your design from Figma or Canva as PNG, JPEG, or WebP and upload it here as the canvas background. Full PDFs work too — upload a complete book PDF and pick any page as your background (or drop pages in as separate layers). You can then add QR codes, barcodes, text, shapes, icons and extra images on top, reposition anything, and download the finished artwork.',
  },
  {
    q: 'Are the QR codes and barcodes real and scannable?',
    a: 'Yes. QR codes come from the same engine that powers the QREndless QR generator, and barcodes are rendered by bwip-js — the industry-standard symbology library. Barcodes are drawn with their correct aspect ratio so they stay scannable, and exports at 2x–4x scale are print-safe.',
  },
  {
    q: 'Which barcode types are supported?',
    a: 'The complete QREndless catalog — 100+ symbologies, the same one that powers the Barcode Generator: linear codes (Code 128/39/93/11/49/16K, MSI, Telepen, Codabar…), the Code 2 of 5 family, EAN/UPC (incl. ISBN, ISSN, SSCC-18, EAN add-ons), GS1-128 and GS1 DataBar, GS1 composites, HIBC healthcare codes, postal codes (USPS, Royal Mail, AusPost, Japan Post…), pharmacode, plus 2D codes (Data Matrix, PDF417, Aztec, Micro QR, MaxiCode, DotCode, Han Xin…). Every type ships with a ready sample value so a valid barcode renders on the first click.',
  },
  {
    q: 'Can I curve text, add shapes or icons?',
    a: `Yes. Every text layer supports bold, italic, underline, strikethrough, letter spacing, an outline/stroke and a full curve slider that arcs the whole line around a circle — perfect for round labels, seals and stickers. On top of rectangles and ellipses you get ${SHAPE_OPTIONS.length} shape styles (stars, hearts, arrows, polygons, blobs, ribbons, speech bubbles, corner brackets…), a built-in library of ${ICON_COUNT} outline icons, and ${COMPONENTS.length} pre-built components you can insert in one tap and edit part by part.`,
  },
  {
    q: 'Can I design a FULL wrap cover with front cover, spine and back cover?',
    a: 'Yes. Pick a “Full Wrap” canvas preset in the Canvas section, or open any template in the “Full wrap covers” category. The canvas becomes BACK | SPINE | FRONT with amber fold guides and zone labels on screen (guides never appear in your export). Spine titles come pre-rotated to read top-to-bottom, and the back cover ships with a blurb, author bio and a real ISBN/EAN-13 barcode you can re-encode to your own ISBN.',
  },
  {
    q: 'Is my design uploaded to a server?',
    a: 'No. The tool is 100% browser-based. Your design, images and project files are processed locally with the HTML5 Canvas API and local JavaScript libraries. Nothing is transmitted, stored, or logged anywhere.',
  },
  {
    q: 'What formats can I download?',
    a: 'PNG (lossless, transparency-safe), JPEG (smallest for photos), WebP (modern compression), and print-ready PDF sized exactly to your canvas. Scale multipliers 1x–4x let a 6×9" book cover export at 2400×3600 px — true 300 DPI. Huge canvases (4K) are auto-capped to the browser\u2019s safe canvas limit so exports never crash.',
  },
  {
    q: 'Can I save my work and redesign later?',
    a: 'Yes. Save the project as a .json file from the Export panel — it stores every layer, font choice, QR and barcode setting inside one portable file. Load it back anytime to tweak text, swap the barcode, or reuse the layout for your next product.',
  },
];

const RELATED = [
  { icon: QrCode, name: 'QR Generator', desc: 'All QR types + logo', href: '/qr-generator/' },
  { icon: BarcodeIcon, name: 'Barcode Generator', desc: '100+ symbologies', href: '/barcode-generator/' },
  { icon: Layers, name: 'Bulk QR', desc: 'Many codes at once', href: '/bulk-qr/' },
  { icon: BarcodeIcon, name: 'Barcode Labels', desc: 'Print label sheets', href: '/barcode-labels/' },
  { icon: ImagePlus, name: 'Image Watermark', desc: 'Text watermarks', href: '/image-watermark/' },
  { icon: Square, name: 'Image Border', desc: 'Framed exports', href: '/image-border/' },
  { icon: Download, name: 'Image to PDF', desc: 'Combine into PDF', href: '/image-to-pdf/' },
  { icon: Layers, name: 'Image Collage', desc: 'Grid layout maker', href: '/image-collage/' },
];

// ─── Component ───────────────────────────────────────────────────────────────

export default function BookCoverDesignerClient() {
  const pathname = usePathname();
  // Document model lives in a ref (fast per-frame updates during drags);
  // `tick` forces re-render/draw. History stores JSON snapshots.
  const docRef = useRef<DesignDoc>(defaultDoc());
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [disp, setDisp] = useState({ w: 400, h: 600, s: 400 / 600 });
  const [exporting, setExporting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [bgBusy, setBgBusy] = useState(false);
  const [imagesBusy, setImagesBusy] = useState(false);
  const [projectBusy, setProjectBusy] = useState(false);
  const [histInfo, setHistInfo] = useState({ canUndo: false, canRedo: false });
  const [bwipFailed, setBwipFailed] = useState(false);
  const [customW, setCustomW] = useState('600');
  const [customH, setCustomH] = useState('900');

  // PDF page-picker state (fully client-side via pdfjs-dist)
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfName, setPdfName] = useState('');
  const [pdfTotal, setPdfTotal] = useState(0);
  const [pdfPages, setPdfPages] = useState<{ src: string; w: number; h: number }[]>([]);
  const [pdfStart, setPdfStart] = useState(0);
  const PDF_WINDOW = 6;

  // Insert-form state
  const [qrData, setQrData] = useState('https://qrendless.pro');
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrDark, setQrDark] = useState('#000000');
  const [qrLight, setQrLight] = useState('#ffffff');
  const [bcType, setBcType] = useState('code128');
  const [bcData, setBcData] = useState('ABC-1234');
  const [bcShowText, setBcShowText] = useState(true);
  const [bcBarColor, setBcBarColor] = useState('#000000');
  const [bcTextColor, setBcTextColor] = useState('#000000');
  const [bcBarHeight, setBcBarHeight] = useState(12);

  // Export state
  const [fmt, setFmt] = useState<'png' | 'jpeg' | 'webp' | 'pdf'>('png');
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(92);

  // Refs
  // view state: marketing landing <-> full-screen tool view (barcode-generator pattern).
  const [view, setView] = useState<'marketing' | 'tool'>('marketing');

  // Panel system — ONE unified bottom bar + ONE bottom drawer on EVERY
  // breakpoint. Exactly ONE panel is open at a time: tapping a bar button
  // opens its section, tapping the active button again / the X / Escape
  // closes it. The drawer overlays the stage, so the canvas fit never jumps.
  const [activePanel, setActivePanel] = useState<PanelId | null>(null);
  // Template gallery category filter + direct on-canvas text editing.
  const [tplCat, setTplCat] = useState<string>('All');
  const [tplQuery, setTplQuery] = useState('');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  // Resources panel sub-tab (components / icons / shapes) + icon search.
  const [resTab, setResTab] = useState<'components' | 'icons' | 'shapes'>('components');
  const [iconQuery, setIconQuery] = useState('');

  /** Bar behavior: open the tapped panel, or close it if it is already open. */
  const togglePanel = useCallback((which: PanelId) => {
    setActivePanel((cur) => (cur === which ? null : which));
  }, []);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const assetsRef = useRef(createAssets());
  const pendingRef = useRef({
    qr: new Map<string, Promise<void>>(),
    barcode: new Map<string, Promise<void>>(),
    img: new Map<string, Promise<void>>(),
  });
  // Failure memory — last failed render key per layer/src. A failed render
  // must never be retried in a tight loop (that caused a Maximum-update-depth
  // crash); it retries only when its key changes (new data / new colors).
  const qrFailRef = useRef(new Map<string, string>());
  const barcodeFailRef = useRef(new Map<string, string>());
  const imgFailRef = useRef(new Map<string, string>());
  const errRef = useRef(new Map<string, string>()); // layer id → last render error
  const pdfBufRef = useRef<ArrayBuffer | null>(null); // last uploaded PDF (client-only)
  const bwipRef = useRef<{ toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void } | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const histRef = useRef<{ stack: string[]; idx: number }>({ stack: [], idx: -1 });

  const doc = docRef.current;
  const selected = selectedId
    ? doc.layers.find((l) => l.id === selectedId) ?? null
    : null;

  // Layer being edited inline on the canvas (text only — the overlay textarea
  // mirrors the live text styles; curved text falls back to the Layer panel).
  const editingLayer = editingTextId
    ? doc.layers.find((l) => l.id === editingTextId && l.type === 'text') as TextLayer | undefined
    : undefined;

  // ── History ────────────────────────────────────────────────────────────────

  const commit = useCallback(() => {
    const json = JSON.stringify(docRef.current);
    const h = histRef.current;
    if (h.stack[h.idx] === json) return;
    h.stack = h.stack.slice(0, h.idx + 1);
    h.stack.push(json);
    if (h.stack.length > 60) h.stack.shift();
    h.idx = h.stack.length - 1;
    setHistInfo({ canUndo: h.idx > 0, canRedo: false });
  }, []);

  const restore = useCallback(
    (idx: number) => {
      const h = histRef.current;
      if (idx < 0 || idx >= h.stack.length) return;
      h.idx = idx;
      docRef.current = JSON.parse(h.stack[idx]) as DesignDoc;
      setHistInfo({ canUndo: h.idx > 0, canRedo: h.idx < h.stack.length - 1 });
      bump();
    },
    [bump],
  );

  const undo = useCallback(() => restore(histRef.current.idx - 1), [restore]);
  const redo = useCallback(() => restore(histRef.current.idx + 1), [restore]);

  useEffect(() => {
    // seed history with the starter document
    commit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── bwip-js load (same lazy pattern as Barcode Generator) ─────────────────

  useEffect(() => {
    let alive = true;
    import('bwip-js')
      .then((mod) => {
        if (!alive) return;
        bwipRef.current = ((mod as { default?: unknown }).default ?? mod) as {
          toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
        };
        // Engine ready — earlier "still loading" failures may retry now.
        barcodeFailRef.current.clear();
        bump();
      })
      .catch(() => {
        if (alive) setBwipFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [bump]);

  // ── Layer operations ──────────────────────────────────────────────────────

  /** Open the Layer panel after inserting a layer so its settings are
   *  immediately visible (works identically on every breakpoint). */
  const focusEditPanel = useCallback(() => {
    setActivePanel('layer');
  }, []);

  const updateLayer = useCallback(
    (id: string, patch: Partial<Layer>, withCommit = true) => {
      const d = docRef.current;
      const idx = d.layers.findIndex((l) => l.id === id);
      if (idx < 0) return;
      d.layers[idx] = { ...d.layers[idx], ...patch } as Layer;
      if (withCommit) commit();
      bump();
    },
    [bump, commit],
  );

  const addLayer = useCallback(
    (layer: Layer, opts: { select?: boolean; focus?: boolean } = {}) => {
      docRef.current.layers.push(layer);
      commit();
      bump();
      if (opts.select !== false) setSelectedId(layer.id);
      if (opts.focus !== false) focusEditPanel();
      toast.success(`${layer.name} added`);
    },
    [bump, commit, focusEditPanel],
  );

  const deleteLayer = useCallback(
    (id: string) => {
      const d = docRef.current;
      d.layers = d.layers.filter((l) => l.id !== id);
      assetsRef.current.qr.delete(id);
      assetsRef.current.barcode.delete(id);
      errRef.current.delete(id);
      setSelectedId((cur) => (cur === id ? null : cur));
      commit();
      bump();
    },
    [bump, commit],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const d = docRef.current;
      const src = d.layers.find((l) => l.id === id);
      if (!src) return;
      const copy = JSON.parse(JSON.stringify(src)) as Layer;
      copy.id = uid();
      copy.name = `${src.name} copy`;
      copy.x += 14;
      copy.y += 14;
      d.layers.push(copy);
      if (copy.type === 'qrcode') assetsRef.current.qr.delete(copy.id);
      if (copy.type === 'barcode') assetsRef.current.barcode.delete(copy.id);
      setSelectedId(copy.id);
      commit();
      bump();
    },
    [bump, commit],
  );

  const reorderLayer = useCallback(
    (id: string, dir: 1 | -1) => {
      const d = docRef.current;
      const idx = d.layers.findIndex((l) => l.id === id);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= d.layers.length) return;
      const [l] = d.layers.splice(idx, 1);
      d.layers.splice(next, 0, l);
      commit();
      bump();
    },
    [bump, commit],
  );

  const nudge = useCallback(
    (dx: number, dy: number) => {
      const d = docRef.current;
      const l = d.layers.find((x) => x.id === selectedId);
      if (!l) return;
      updateLayer(l.id, { x: l.x + dx, y: l.y + dy });
    },
    [selectedId, updateLayer],
  );

  // ── Pointer interactions ──────────────────────────────────────────────────

  const getDocPoint = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      return { x: (e.clientX - rect.left) / disp.s, y: (e.clientY - rect.top) / disp.s };
    },
    [disp.s],
  );

  const getCssPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const rotateHandleCss = useCallback(
    (l: Layer, s: number) => {
      const h = effectiveHeight(l);
      const theta = (l.rotation * Math.PI) / 180;
      // top-center in doc coords, pushed outward along the layer's local up
      const ux = Math.sin(theta);
      const uy = -Math.cos(theta);
      const off = 22 / s;
      return {
        x: (l.x + ux * (h / 2 + off)) * s,
        y: (l.y + uy * (h / 2 + off)) * s,
      };
    },
    [],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Some pointer sources (test harnesses, rare touch+pen handoffs) have
        // no active pointer id — gestures still work without capture.
      }
      const css = getCssPoint(e);
      const docP = getDocPoint(e);
      const d = docRef.current;

      const sel = selectedId ? d.layers.find((l) => l.id === selectedId) : undefined;
      if (sel && sel.visible && !sel.locked) {
        const rh = rotateHandleCss(sel, disp.s);
        if (dist2(css.x, css.y, rh.x, rh.y) <= 12) {
          const center = { x: sel.x * disp.s, y: sel.y * disp.s };
          const ptrAngle = Math.atan2(css.y - center.y, css.x - center.x);
          gestureRef.current = {
            mode: 'rotate',
            id: sel.id,
            start: JSON.parse(JSON.stringify(sel)) as Layer,
            startOffset: ptrAngle - (sel.rotation * Math.PI) / 180,
          };
          return;
        }
        const corners = layerCorners(sel);
        for (let i = 0; i < 4; i++) {
          if (dist2(css.x, css.y, corners[i].x * disp.s, corners[i].y * disp.s) <= 11) {
            gestureRef.current = {
              mode: 'resize',
              id: sel.id,
              corner: i,
              start: JSON.parse(JSON.stringify(sel)) as Layer,
              startPtr: docP,
            };
            return;
          }
        }
      }

      const hit = hitTest(d, docP.x, docP.y);
      if (hit) {
        if (hit.id !== selectedId) setSelectedId(hit.id);
        gestureRef.current = {
          mode: 'move',
          id: hit.id,
          start: JSON.parse(JSON.stringify(hit)) as Layer,
          startPtr: docP,
        };
      } else {
        setSelectedId(null);
        gestureRef.current = null;
      }
    },
    [selectedId, disp.s, getCssPoint, getDocPoint, rotateHandleCss],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const g = gestureRef.current;
      const docP = getDocPoint(e);

      if (!g) {
        // hover cursor feedback
        const css = getCssPoint(e);
        const d = docRef.current;
        const sel = selectedId ? d.layers.find((l) => l.id === selectedId) : undefined;
        let cursor = 'default';
        if (sel && sel.visible && !sel.locked) {
          const rh = rotateHandleCss(sel, disp.s);
          if (dist2(css.x, css.y, rh.x, rh.y) <= 12) cursor = 'grab';
          else {
            const corners = layerCorners(sel);
            for (let i = 0; i < 4; i++) {
              if (dist2(css.x, css.y, corners[i].x * disp.s, corners[i].y * disp.s) <= 11) {
                cursor = i === 0 || i === 2 ? 'nwse-resize' : 'nesw-resize';
                break;
              }
            }
            if (cursor === 'default' && sel) cursor = 'move';
          }
        } else if (hitTest(d, docP.x, docP.y)) {
          cursor = 'move';
        }
        canvas.style.cursor = cursor;
        return;
      }

      const d = docRef.current;
      const idx = d.layers.findIndex((l) => l.id === g.id);
      if (idx < 0) return;
      const start = g.start;

      if (g.mode === 'move') {
        const dx = docP.x - g.startPtr.x;
        const dy = docP.y - g.startPtr.y;
        d.layers[idx] = { ...d.layers[idx], x: start.x + dx, y: start.y + dy };
      } else if (g.mode === 'rotate') {
        const css = getCssPoint(e);
        const center = { x: start.x * disp.s, y: start.y * disp.s };
        let deg =
          ((Math.atan2(css.y - center.y, css.x - center.x) - g.startOffset) * 180) / Math.PI;
        // snap near 45° multiples
        const snap = Math.round(deg / 45) * 45;
        if (Math.abs(deg - snap) <= 4) deg = snap;
        deg = ((deg % 360) + 360) % 360;
        d.layers[idx] = { ...d.layers[idx], rotation: Math.round(deg * 10) / 10 };
      } else {
        // resize from corner
        const theta = (start.rotation * Math.PI) / 180;
        const h0 = start.type === 'text' ? measureTextLayout(start as TextLayer).height : start.h;
        const cornersLocal = [
          { x: -start.w / 2, y: -h0 / 2 },
          { x: start.w / 2, y: -h0 / 2 },
          { x: start.w / 2, y: h0 / 2 },
          { x: -start.w / 2, y: h0 / 2 },
        ];
        const anchorLocal = cornersLocal[(g.corner + 2) % 4];
        const pdx = docP.x - start.x;
        const pdy = docP.y - start.y;
        const cosI = Math.cos(-theta);
        const sinI = Math.sin(-theta);
        const pl = { x: pdx * cosI - pdy * sinI, y: pdx * sinI + pdy * cosI };
        const newW = Math.max(16, Math.abs(pl.x - anchorLocal.x));
        const newH = Math.max(16, Math.abs(pl.y - anchorLocal.y));
        const nlc = { x: (pl.x + anchorLocal.x) / 2, y: (pl.y + anchorLocal.y) / 2 };
        const cosF = Math.cos(theta);
        const sinF = Math.sin(theta);
        const nc = {
          x: start.x + nlc.x * cosF - nlc.y * sinF,
          y: start.y + nlc.x * sinF + nlc.y * cosF,
        };

        let patch: Partial<Layer>;
        if (start.type === 'text') {
          const factor = newW / Math.max(1, start.w);
          patch = {
            x: nc.x,
            y: nc.y,
            w: newW,
            size: clamp(Math.round(start.size * factor), 6, 400),
          } as Partial<TextLayer>;
        } else if (start.type === 'qrcode') {
          const side = Math.max(newW, newH);
          patch = { x: nc.x, y: nc.y, w: side, h: side };
        } else if (start.type === 'image') {
          const im = start as ImageLayer;
          const ar = im.imgW > 0 && im.imgH > 0 ? im.imgW / im.imgH : start.w / start.h;
          patch = { x: nc.x, y: nc.y, w: newW, h: newW / ar };
        } else if (start.type === 'barcode') {
          const cached = assetsRef.current.barcode.get(start.id);
          const ar =
            cached && cached.canvas.height > 0
              ? cached.canvas.width / cached.canvas.height
              : start.w / start.h;
          patch = { x: nc.x, y: nc.y, w: newW, h: newW / ar };
        } else if (start.type === 'icon') {
          const side = Math.max(newW, newH);
          patch = { x: nc.x, y: nc.y, w: side, h: side };
        } else {
          patch = { x: nc.x, y: nc.y, w: newW, h: newH };
        }
        d.layers[idx] = { ...d.layers[idx], ...patch } as Layer;
      }
      bump();
    },
    [bump, disp.s, getCssPoint, getDocPoint, rotateHandleCss, selectedId],
  );

  const endGesture = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (gestureRef.current) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // pointer capture already released
        }
        gestureRef.current = null;
        commit();
        bump();
      }
    },
    [bump, commit],
  );

  /** Double-click behavior: text layers open the WYSIWYG on-canvas editor;
   *  every other layer type opens its Layer settings panel. */
  const onCanvasDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const docP = { x: (e.clientX - rect.left) / disp.s, y: (e.clientY - rect.top) / disp.s };
      const hit = hitTest(docRef.current, docP.x, docP.y);
      if (!hit) return;
      setSelectedId(hit.id);
      if (hit.type === 'text' && !(hit as TextLayer).curve) {
        setEditingTextId(hit.id);
      } else {
        setActivePanel('layer');
      }
    },
    [disp.s],
  );

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteLayer(selectedId);
        return;
      }
      if (e.key.startsWith('Arrow') && selectedId) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        nudge(dx, dy);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteLayer, nudge, redo, selectedId, undo]);

  // Escape closes the bottom drawer — also while focus sits inside a drawer
  // input (kept separate from the canvas shortcut handler above, which skips
  // form fields).
  useEffect(() => {
    if (!activePanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePanel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel]);

  // ── Dashboard viewport height (zero page scroll) ──────────────────────────
  // Measured from the real header box on every resize: exactly
  // innerHeight − headerHeight. The old hard-coded calc(100dvh − 57px) plus
  // the min-h-dvh page wrapper left ~57px of dead scroll under the shell.

  const [toolH, setToolH] = useState<number | null>(null);

  useEffect(() => {
    if (view !== 'tool') {
      setToolH(null);
      return;
    }
    const measure = () => {
      const hdr = document.querySelector('header');
      const chrome = hdr?.offsetHeight || 57;
      setToolH(Math.max(360, window.innerHeight - chrome));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [view]);

  // ── Asset generation (QR / barcode / images) ──────────────────────────────

  const ensureAssets = useCallback(() => {
    const d = docRef.current;
    const usedIds = new Set<string>();
    const usedSrcs = new Set<string>();

    for (const l of d.layers) {
      usedIds.add(l.id);
      if (l.type === 'qrcode') {
        const q = l as QrLayer;
        const key = `${q.data}|${q.ecc}|${q.dark}|${q.light}|${q.margin}`;
        const cur = assetsRef.current.qr.get(l.id);
        if ((!cur || cur.key !== key) && qrFailRef.current.get(l.id) !== key && !pendingRef.current.qr.has(l.id)) {
          const id = l.id;
          const p = QRCodeMod.toDataURL(q.data, {
            errorCorrectionLevel: q.ecc,
            margin: q.margin,
            width: 480,
            color: { dark: q.dark, light: q.light },
          })
            .then((dataUrl) => loadImage(dataUrl))
            .then((img) => {
              assetsRef.current.qr.set(id, {
                key,
                bitmap: img,
                w: img.naturalWidth,
                h: img.naturalHeight,
              });
              errRef.current.delete(id);
            })
            .catch((err: unknown) => {
              qrFailRef.current.set(id, key);
              errRef.current.set(id, err instanceof Error ? err.message : 'QR render failed');
            })
            .finally(() => {
              pendingRef.current.qr.delete(id);
              bump();
            });
          pendingRef.current.qr.set(l.id, p);
        }
      } else if (l.type === 'barcode') {
        const b = l as BarcodeLayer;
        usedIds.add(l.id);
        const key = `${b.bcid}|${b.data}|${b.barColor}|${b.textColor}|${b.showText}|${b.barHeight}`;
        const cur = assetsRef.current.barcode.get(l.id);
        if ((!cur || cur.key !== key) && barcodeFailRef.current.get(l.id) !== key && !pendingRef.current.barcode.has(l.id)) {
          const id = l.id;
          const label = barcodeTypeLabel(b.bcid);
          // bwip-js rejects malformed hex with a cryptic throw — fall back to
          // the library default (black) instead of killing the render.
          const okHex = (v: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : undefined);
          const p = (async () => {
            if (!bwipRef.current) throw new Error('Barcode engine is still loading — one moment');
            const c = document.createElement('canvas');
            const opts: Record<string, unknown> = {
              bcid: b.bcid,
              text: b.data,
              scale: 4,
              includetext: b.showText,
              textxalign: 'center',
              paddingwidth: 4,
              paddingheight: 4,
            };
            const bar = okHex(b.barColor);
            if (bar) opts.barcolor = bar;
            const tc = okHex(b.textColor);
            if (tc) opts.textcolor = tc;
            // bwip's `height` is in MILLIMETERS and only applies to symbologies
            // with physical bar/row geometry. Matrix codes take geometry from
            // the data and must never receive it (previously caused squashed
            // renders), and oversized mm values produce tall slivers.
            if (!isMatrixBcid(b.bcid)) opts.height = clamp(b.barHeight, 4, 30);
            bwipRef.current.toCanvas(c, opts);
            return c;
          })()
            .then((c) => {
              assetsRef.current.barcode.set(id, { key, canvas: c });
              errRef.current.delete(id);
              // Auto-fit the layer box to the rendered barcode aspect so the
              // bars always fill the frame (no sliver / dead space). Runs once
              // per render-key change; user can still resize freely after.
              const d = docRef.current;
              const lay = d.layers.find((x) => x.id === id);
              if (lay && lay.type === 'barcode' && c.width > 0 && c.height > 0) {
                const ar = c.width / c.height;
                const nh = clamp(Math.round(lay.w / ar), 16, 480);
                if (Math.abs(nh - lay.h) > 2) {
                  lay.h = nh;
                  bump();
                }
              }
            })
            .catch((err: unknown) => {
              barcodeFailRef.current.set(id, key);
              errRef.current.set(id, `Invalid data for ${label} — ${friendlyBarcodeError(b.bcid, err)}`);
            })
            .finally(() => {
              pendingRef.current.barcode.delete(id);
              bump();
            });
          pendingRef.current.barcode.set(l.id, p);
        }
      } else if (l.type === 'image') {
        const im = l as ImageLayer;
        if (im.src) {
          usedSrcs.add(im.src);
          if (!assetsRef.current.images.has(im.src) && imgFailRef.current.get(im.src) !== im.src && !pendingRef.current.img.has(im.src)) {
            const p = loadImage(im.src)
              .then((img) => {
                assetsRef.current.images.set(im.src, img);
                imgFailRef.current.delete(im.src);
              })
              .catch(() => {
                imgFailRef.current.set(im.src, im.src);
              })
              .finally(() => {
                pendingRef.current.img.delete(im.src);
                bump();
              });
            pendingRef.current.img.set(im.src, p);
          }
        }
      }
    }

    if (d.bgImageSrc) {
      usedSrcs.add(d.bgImageSrc);
      if (!assetsRef.current.images.has(d.bgImageSrc) && imgFailRef.current.get(d.bgImageSrc) !== d.bgImageSrc && !pendingRef.current.img.has(d.bgImageSrc)) {
        const src = d.bgImageSrc;
        const p = loadImage(src)
          .then((img) => {
            assetsRef.current.images.set(src, img);
            imgFailRef.current.delete(src);
          })
          .catch(() => {
            imgFailRef.current.set(src, src);
          })
          .finally(() => {
            pendingRef.current.img.delete(src);
            bump();
          });
        pendingRef.current.img.set(src, p);
      }
    }

    // prune caches for deleted layers / removed images
    for (const id of Array.from(assetsRef.current.qr.keys())) {
      if (!usedIds.has(id)) assetsRef.current.qr.delete(id);
    }
    for (const id of Array.from(assetsRef.current.barcode.keys())) {
      if (!usedIds.has(id)) assetsRef.current.barcode.delete(id);
    }
    for (const src of Array.from(assetsRef.current.images.keys())) {
      if (!usedSrcs.has(src)) assetsRef.current.images.delete(src);
    }
    for (const id of Array.from(qrFailRef.current.keys())) {
      if (!usedIds.has(id)) qrFailRef.current.delete(id);
    }
    for (const id of Array.from(barcodeFailRef.current.keys())) {
      if (!usedIds.has(id)) barcodeFailRef.current.delete(id);
    }
    for (const src of Array.from(imgFailRef.current.keys())) {
      if (!usedSrcs.has(src)) imgFailRef.current.delete(src);
    }
  }, [bump]);

  useEffect(() => {
    ensureAssets();
  }, [ensureAssets, tick]);

  // ── Fonts ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    const specs = collectFontSpecs(docRef.current);
    if (specs.length === 0) return;
    let alive = true;
    ensureFontsNow(specs).then((loadedAny) => {
      if (alive && loadedAny) bump();
    });
    return () => {
      alive = false;
    };
  }, [tick, bump]);

  // ── Display sizing (auto-fit) ─────────────────────────────────────────

  // Fit helper shared by the ResizeObserver and the draw pass: the preview
  // derives its height from the real stage box instead of hard-coded caps, so
  // long / tall designs always scale to fill the available space and never
  // break the dashboard structure (nothing overflows, nothing gets cut off).
  const computeFit = useCallback((el: HTMLElement, d: DesignDoc) => {
    const maxW = Math.max(140, el.clientWidth - 16);
    // Bottom drawers overlay instead of pushing layout, so the stage box is
    // the full preview area on every breakpoint — fill it (mobile included).
    const maxH = Math.max(280, el.clientHeight - 10);
    const s = Math.min(maxW / d.width, maxH / d.height, 2);
    return { w: Math.round(d.width * s), h: Math.round(d.height * s), s };
  }, []);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const compute = () => {
      setDisp(computeFit(el, docRef.current));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    window.addEventListener('resize', compute);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [tick, view, computeFit]);

  // ── Selection overlay ─────────────────────────────────────────────────────

  const drawSelection = useCallback((ctx: CanvasRenderingContext2D, l: Layer, s: number) => {
    const corners = layerCorners(l).map((p) => ({ x: p.x * s, y: p.y * s }));
    ctx.save();

    // Modern selection outline: a soft emerald halo under a crisp solid line
    // (previously a bare dashed stroke), with rounded white handles on the
    // corners and the rotate stem — quiet, but legible on any background.
    const traceHull = () => {
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
    };
    ctx.lineJoin = 'round';
    traceHull();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.lineWidth = 4;
    ctx.stroke();
    traceHull();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const knob = (x: number, y: number, r: number) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.45);
      else ctx.rect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 2;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    for (const c of corners) knob(c.x, c.y, 5);

    const rh = rotateHandleCss(l, s);
    const topCenter = (() => {
      const h = effectiveHeight(l);
      const theta = (l.rotation * Math.PI) / 180;
      const lx = 0;
      const ly = -h / 2;
      const cx = l.x + lx * Math.cos(theta) - ly * Math.sin(theta);
      const cy = l.y + lx * Math.sin(theta) + ly * Math.cos(theta);
      return { x: cx * s, y: cy * s };
    })();
    ctx.beginPath();
    ctx.moveTo(topCenter.x, topCenter.y);
    ctx.lineTo(rh.x, rh.y);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rh.x, rh.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 2;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }, [rotateHandleCss]);

  // ── Draw ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const d = docRef.current;
    // Self-correcting fit: recompute the display scale from the actual stage
    // width on every draw. Guarantees the canvas can never be wider than its
    // card (e.g. after a viewport change the ResizeObserver missed), so no
    // horizontal overflow is possible on mobile.
    const wrap = stageWrapRef.current;
    if (wrap) {
      const fit0 = computeFit(wrap, d);
      if (Math.abs(fit0.w - disp.w) > 1 || Math.abs(fit0.h - disp.h) > 1) {
        setDisp(fit0);
        return;
      }
    }
    const dpr = window.devicePixelRatio || 1;
    const bw = Math.round(disp.w * dpr);
    const bh = Math.round(disp.h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = `${disp.w}px`;
    canvas.style.height = `${disp.h}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawScene(ctx, d, assetsRef.current, disp.s);

    const sel = selectedId ? d.layers.find((l) => l.id === selectedId) : undefined;
    if (sel && sel.visible && !gestureRef.current) {
      drawSelection(ctx, sel, disp.s);
    }
  }, [tick, selectedId, disp, drawSelection, view, computeFit]);

  // ── File handlers ─────────────────────────────────────────────────────────

  const isPdfFile = (file: File) =>
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

  /** Render a window of PDF pages to JPEG dataURLs — 100% client-side via
   *  pdfjs-dist (same worker asset as the PDF tools, import-only). Broken
   *  pages are skipped instead of aborting the whole window. */
  const renderPdfWindow = useCallback(
    async (buf: ArrayBuffer, from: number, count: number): Promise<{ pages: { src: string; w: number; h: number }[]; numPages: number }> => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const pdf = await pdfjs.getDocument({ data: buf.slice(0) }).promise;
      const out: { src: string; w: number; h: number }[] = [];
      const to = Math.min(from + count, pdf.numPages);
      for (let i = from + 1; i <= to; i += 1) {
        try {
          const page = await pdf.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const s = Math.min(1100 / base.width, 2.5);
          const viewport = page.getViewport({ scale: s });
          const c = document.createElement('canvas');
          c.width = Math.round(viewport.width);
          c.height = Math.round(viewport.height);
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvas: c, canvasContext: ctx, viewport }).promise;
          out.push({ src: c.toDataURL('image/jpeg', 0.92), w: c.width, h: c.height });
        } catch {
          // A single unreadable page must not abort the picker — skip it.
        }
      }
      return { pages: out, numPages: pdf.numPages };
    },
    [],
  );

  const onPdfFile = useCallback(
    async (file: File) => {
      setPdfBusy(true);
      try {
        if (!pdfBufRef.current) pdfBufRef.current = await file.arrayBuffer();
        const { pages, numPages } = await renderPdfWindow(pdfBufRef.current, 0, PDF_WINDOW);
        setPdfName(file.name.slice(0, 40));
        setPdfTotal(numPages);
        setPdfPages(pages);
        setPdfStart(0);
        toast.success(`PDF loaded — ${numPages} page${numPages > 1 ? 's' : ''} found. Pick a page below.`);
      } catch {
        toast.error('Could not read that PDF — try a different file');
      } finally {
        setPdfBusy(false);
      }
    },
    [PDF_WINDOW, renderPdfWindow],
  );

  const loadMorePdfPages = useCallback(
    async (from: number) => {
      if (!pdfBufRef.current) return;
      if (pdfPages.length >= MAX_PDF_THUMBS) {
        toast.error(`Page picker shows at most ${MAX_PDF_THUMBS} thumbnails — press clear to load more.`);
        return;
      }
      setPdfBusy(true);
      try {
        const { pages } = await renderPdfWindow(pdfBufRef.current, from, PDF_WINDOW);
        setPdfPages((cur) => {
          const seen = new Set(cur.map((p) => p.src));
          return [...cur, ...pages.filter((p) => !seen.has(p.src))].slice(0, MAX_PDF_THUMBS);
        });
        setPdfStart(from);
      } catch {
        toast.error('Could not load those pages');
      } finally {
        setPdfBusy(false);
      }
    },
    [PDF_WINDOW, pdfPages.length, renderPdfWindow],
  );

  const onBackgroundFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      if (isPdfFile(file)) {
        try {
          pdfBufRef.current = await file.arrayBuffer();
        } catch {
          pdfBufRef.current = null;
        }
        await onPdfFile(file);
        return;
      }
      setBgBusy(true);
      try {
        const src = await fileToDataUrl(file);
        const img = await loadImage(src);
        docRef.current.bgImageSrc = src;
        docRef.current.bgImageW = img.naturalWidth;
        docRef.current.bgImageH = img.naturalHeight;
        commit();
        bump();
        toast.success(`Background set — ${img.naturalWidth}×${img.naturalHeight}`);
      } catch {
        toast.error('Could not read that image file');
      } finally {
        setBgBusy(false);
      }
    },
    [bump, commit, onPdfFile],
  );

  const applyPdfPageAsBackground = useCallback(
    async (p: { src: string; w: number; h: number }) => {
      try {
        const img = await loadImage(p.src);
        docRef.current.bgImageSrc = p.src;
        docRef.current.bgImageW = img.naturalWidth;
        docRef.current.bgImageH = img.naturalHeight;
        commit();
        bump();
        toast.success('Page set as background — now add QR or barcode');
      } catch {
        toast.error('Could not use that page');
      }
    },
    [bump, commit],
  );

  const addPdfPageLayer = useCallback(
    (p: { src: string; w: number; h: number }) => {
      const d = docRef.current;
      const maxDim = Math.min(d.width, d.height) * 0.6;
      const ar = p.w / p.h;
      let w = maxDim;
      let h = maxDim / ar;
      if (h > maxDim) {
        h = maxDim;
        w = maxDim * ar;
      }
      const layer = makeImageLayer({
        src: p.src,
        imgW: p.w,
        imgH: p.h,
        w: Math.round(w),
        h: Math.round(h),
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        name: 'PDF page',
      });
      d.layers.push(layer);
      setSelectedId(layer.id);
      commit();
      bump();
      toast.success('Page added as a separate layer');
    },
    [bump, commit],
  );

  const onLayerImageFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setImagesBusy(true);
      try {
        const d = docRef.current;
        let added = 0;
        for (const file of files) {
          try {
            const src = await fileToDataUrl(file);
            const img = await loadImage(src);
            const maxDim = Math.min(d.width, d.height) * 0.5;
            const ar = img.naturalWidth / img.naturalHeight;
            let w = maxDim;
            let h = maxDim / ar;
            if (h > maxDim) {
              h = maxDim;
              w = maxDim * ar;
            }
            const layer = makeImageLayer({
              src,
              imgW: img.naturalWidth,
              imgH: img.naturalHeight,
              w: Math.round(w),
              h: Math.round(h),
              x: Math.round(d.width / 2),
              y: Math.round(d.height / 2),
              name: file.name.slice(0, 28) || 'Image',
            });
            d.layers.push(layer);
            setSelectedId(layer.id);
            added += 1;
          } catch {
            toast.error(`${file.name}: could not read`);
          }
        }
        if (added > 0) {
          commit();
          bump();
          toast.success(`${added} image layer${added > 1 ? 's' : ''} added`);
          focusEditPanel();
        }
      } finally {
        setImagesBusy(false);
      }
    },
    [bump, commit, focusEditPanel],
  );

  const saveProject = useCallback(() => {
    try {
      const payload = { app: 'qrendless-design-studio', version: 1, savedAt: new Date().toISOString(), doc: docRef.current };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
      triggerDownload(url, 'book-cover-project.json');
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success('Project file saved');
    } catch {
      toast.error('Could not save project');
    }
  }, []);

  const onProjectFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setProjectBusy(true);
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as { doc?: DesignDoc };
        const d = parsed.doc;
        if (!d || typeof d.width !== 'number' || typeof d.height !== 'number' || !Array.isArray(d.layers)) {
          throw new Error('bad file');
        }
        docRef.current = {
          width: clamp(Math.round(d.width), 50, 6000),
          height: clamp(Math.round(d.height), 50, 6000),
          bgColor: typeof d.bgColor === 'string' ? d.bgColor : '#ffffff',
          bgGradient: d.bgGradient ?? null,
          bgPattern: d.bgPattern ?? 'none',
          spineW: Number(d.spineW) || 0,
          bgImageSrc: typeof d.bgImageSrc === 'string' ? d.bgImageSrc : null,
          bgImageW: Number(d.bgImageW) || 0,
          bgImageH: Number(d.bgImageH) || 0,
          layers: d.layers,
        };
        setSelectedId(null);
        commit();
        bump();
        toast.success('Project loaded');
      } catch {
        toast.error('Not a valid project file');
      } finally {
        setProjectBusy(false);
      }
    },
    [bump, commit],
  );

  const resetDesign = useCallback(() => {
    if (!window.confirm('Reset the canvas to the starter design? This clears all layers.')) return;
    docRef.current = defaultDoc();
    setSelectedId(null);
    commit();
    bump();
    toast.success('Design reset');
  }, [bump, commit]);

  const applyPreset = useCallback(
    (w: number, h: number, spineW = 0) => {
      docRef.current.width = w;
      docRef.current.height = h;
      docRef.current.spineW = spineW;
      commit();
      bump();
    },
    [bump, commit],
  );

  const applyTemplate = useCallback(
    (id: string) => {
      const nd = makeTemplateDoc(id);
      if (!nd) return;
      docRef.current = nd;
      setSelectedId(null);
      commit();
      bump();
      const t = TEMPLATES.find((x) => x.id === id);
      toast.success(`${t?.label ?? 'Template'} loaded — edit any text, QR or barcode`);
    },
    [bump, commit],
  );

  // ── Add actions ───────────────────────────────────────────────────────────

  const addText = () => {
    const d = docRef.current;
    addLayer(
      makeTextLayer({
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: Math.round(d.width * 0.7),
        size: Math.max(18, Math.round(d.width / 18)),
        text: 'New text',
      }),
    );
  };

  const addShape = (kind: ShapeKind) => {
    const d = docRef.current;
    const outlined = kind === 'line' || kind === 'ring';
    const w = Math.round(d.width * 0.35);
    const h = kind === 'line' ? 10 : kind === 'ring' || kind === 'star5' || kind === 'star6' || kind === 'heart' ? Math.round(d.width * 0.3) : Math.round(d.height * 0.2);
    addLayer(
      makeShapeLayer(kind, {
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w,
        h,
        fill: outlined ? 'transparent' : '#111111',
        stroke: outlined ? '#111111' : 'transparent',
        strokeWidth: outlined ? 4 : 0,
      }),
    );
  };

  const addIcon = (iconId: string) => {
    const d = docRef.current;
    const side = clamp(Math.round(Math.min(d.width, d.height) * 0.24), 24, 480);
    addLayer(
      makeIconLayer({
        icon: iconId,
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: side,
        h: side,
      }),
    );
  };

  const addQrFromForm = () => {
    const d = docRef.current;
    const side = clamp(Math.round(Math.min(d.width, d.height) * 0.3), 80, 400);
    addLayer(
      makeQrLayer({
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: side,
        h: side,
        data: qrData.trim() || 'https://qrendless.pro',
        ecc: qrEcc,
        dark: qrDark,
        light: qrLight,
      }),
    );
  };

  const addBarcodeFromForm = () => {
    const d = docRef.current;
    addLayer(
      makeBarcodeLayer({
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: Math.round(d.width * 0.45),
        h: Math.round(d.width * 0.16),
        bcid: bcType,
        data: bcData.trim() || barcodeSample(bcType) || 'ABC-1234',
        showText: bcShowText,
        barColor: bcBarColor,
        textColor: bcTextColor,
        barHeight: clamp(bcBarHeight, 4, 30),
      }),
    );
  };

  /** Insert every layer of a pre-built component in one tap. */
  const addComponent = (c: ComponentDef) => {
    const d = docRef.current;
    const parts = c.make(d.width, d.height);
    for (const l of parts) d.layers.push(l);
    commit();
    bump();
    toast.success(`${c.label} added — every part is editable`);
  };

  /** Insert a styled text quick-preset at the canvas center. */
  const addTextPreset = (p: { layer: Partial<TextLayer> }) => {
    const d = docRef.current;
    addLayer(
      makeTextLayer({
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: Math.round(d.width * 0.72),
        size: Math.max(16, Math.round(d.width / 16)),
        ...p.layer,
      }),
    );
  };

  // ── Export ────────────────────────────────────────────────────────────────

  /** Largest usable scale that keeps the export under the browser canvas cap. */
  const safeExportScale = (() => {
    let s = scale;
    while (s > 1 && doc.width * doc.height * s * s > MAX_EXPORT_PX) s -= 1;
    return s;
  })();

  const flushForExport = useCallback(async () => {
    await ensureFontsNow(collectFontSpecs(docRef.current));
    for (let i = 0; i < 6; i++) {
      const pend = [
        ...pendingRef.current.qr.values(),
        ...pendingRef.current.barcode.values(),
        ...pendingRef.current.img.values(),
      ];
      if (pend.length === 0) break;
      await Promise.allSettled(pend);
    }
  }, []);

  const renderExportCanvas = useCallback(async (): Promise<HTMLCanvasElement> => {
    await flushForExport();
    const d = docRef.current;
    const c = document.createElement('canvas');
    c.width = Math.round(d.width * safeExportScale);
    c.height = Math.round(d.height * safeExportScale);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawScene(ctx, d, assetsRef.current, safeExportScale);
    return c;
  }, [flushForExport, safeExportScale]);

  const doExport = useCallback(async () => {
    setExporting(true);
    try {
      const c = await renderExportCanvas();
      const name = `qrendless-design-${Date.now()}`;
      if (fmt === 'pdf') {
        const { default: jsPDF } = await import('jspdf');
        const pdf = new jsPDF({
          orientation: c.width > c.height ? 'l' : 'p',
          unit: 'px',
          format: [c.width, c.height],
          compress: true,
        });
        pdf.setProperties({ title: 'QREndless Design', creator: 'QREndless', author: 'QREndless' });
        pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, c.width, c.height);
        pdf.save(`${name}.pdf`);
      } else {
        const mime = fmt === 'jpeg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
        triggerDownload(c.toDataURL(mime, quality / 100), `${name}.${fmt === 'jpeg' ? 'jpg' : fmt}`);
      }
      toast.success(`Exported ${fmt.toUpperCase()} at ${c.width}×${c.height}`);
      if (safeExportScale < scale) {
        toast.info(`Scale capped at ${safeExportScale}× — that canvas is beyond the browser's safe export size.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  }, [fmt, quality, renderExportCanvas, safeExportScale, scale]);

  const doCopyPng = useCallback(async () => {
    setCopying(true);
    try {
      const c = await renderExportCanvas();
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
      if (!blob) throw new Error('Could not render PNG');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast.success('PNG copied to clipboard');
    } catch {
      toast.error('Clipboard copy is not available in this browser');
    } finally {
      setCopying(false);
    }
  }, [renderExportCanvas]);

  // ── Derived UI values ─────────────────────────────────────────────────────

  const outW = Math.round(doc.width * safeExportScale);
  const outH = Math.round(doc.height * safeExportScale);
  const selectedError = selected ? errRef.current.get(selected.id) : undefined;
  const isTextSel = selected?.type === 'text';
  const isQrSel = selected?.type === 'qrcode';
  const isBarcodeSel = selected?.type === 'barcode';
  const isIconSel = selected?.type === 'icon';
  const isShapeSel = selected?.type === 'rect' || selected?.type === 'ellipse' || selected?.type === 'shape';
  const layersTopFirst = [...doc.layers].reverse();
  const printPresets = CANVAS_PRESETS.filter((p) => p.group === 'Print');
  const wrapPresets = CANVAS_PRESETS.filter((p) => p.group === 'Wrap');
  const digitalPresets = CANVAS_PRESETS.filter((p) => p.group === 'Digital & Social');
  // Current canvas preset label for the floating status chip on the stage.
  const currentPreset = CANVAS_PRESETS.find((p) => p.w === doc.width && p.h === doc.height) ?? null;
  // The panel definition matching the open drawer (null when closed) — used
  // for the drawer header icon + title.
  const activePanelDef = ALL_PANELS.find((t) => t.id === activePanel) ?? null;

  // ── Panel section bodies (shared by the desktop sidebars AND the mobile
  //    bottom drawers) ──
  // Each sidebar / drawer mounts its own instance across breakpoints, so
  // form-control ids carry a scope suffix ('d' = desktop, 'm' = mobile) to
  // stay unique in the document. The JSX inside is unchanged from the former
  // accordion sections — only the always-stacked headers are gone on desktop.

  const insertSectionBody = (id: InsertTabId, scope: 'd' | 'm') => {
    /** Box-type canvas preset cards — the mini shape shows the true size. */
    const presetGrid = (list: typeof CANVAS_PRESETS) => (
      <div className="grid grid-cols-2 gap-2">
        {list.map((p) => {
          const active = doc.width === p.w && doc.height === p.h;
          const spineW = p.spineW ?? 0;
          const BOX = spineW > 0 ? 54 : 38;
          const ar = p.w / p.h;
          const pw = ar >= 1 ? BOX : Math.max(10, Math.round(BOX * ar));
          const ph = ar >= 1 ? Math.max(10, Math.round(BOX / ar)) : BOX;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.w, p.h, spineW)}
              aria-pressed={active}
              title={`${p.label} — ${p.w}×${p.h} px`}
              className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all active:scale-[0.98] ${
                active
                  ? 'border-primary bg-primary/10 shadow-sm'
                  : 'border-border bg-card hover:border-primary/50 hover:bg-primary/5'
              }`}
            >
              <span className="flex h-[44px] w-full items-center justify-center">
                {spineW > 0 ? (
                  <span
                    aria-hidden="true"
                    style={{ width: pw, height: ph }}
                    className={`relative overflow-hidden rounded-[3px] border-2 ${active ? 'border-primary bg-primary/20' : 'border-muted-foreground/40 bg-muted/60'}`}
                  >
                    <span className="absolute inset-y-0 left-[42%] w-px bg-muted-foreground/60" />
                    <span className="absolute inset-y-0 right-[42%] w-px bg-muted-foreground/60" />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    style={{ width: pw, height: ph }}
                    className={`rounded-[3px] border-2 ${active ? 'border-primary bg-primary/20' : 'border-muted-foreground/40 bg-muted/60'}`}
                  />
                )}
              </span>
              <span className={`w-full truncate text-[10.5px] font-bold leading-tight ${active ? 'text-primary' : 'text-foreground'}`}>
                {p.label}
              </span>
              <span className={`block font-mono text-[9px] leading-none ${active ? 'text-primary/80' : 'text-muted-foreground'}`}>
                {p.w}×{p.h}
              </span>
            </button>
          );
        })}
      </div>
    );

    switch (id) {
      case 'templates':
        return (
          <div>
            <p className="mb-2.5 text-[11px] leading-snug text-muted-foreground">
              {TEMPLATES.length}{' '}premium designs — front covers, TRUE FULL WRAP (front + spine + back), labels, business &amp; social. Tap a card to open it, then edit anything.
            </p>
            <Input
              value={tplQuery}
              onChange={(e) => setTplQuery(e.target.value)}
              placeholder="Search templates…"
              aria-label="Search templates"
              className="mb-2 h-9"
            />
            <div className="mb-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Template categories">
              {TEMPLATE_CATS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTplCat(c)}
                  aria-pressed={tplCat === c}
                  className={`h-7 rounded-full border px-3 text-[10.5px] font-bold transition-colors active:scale-[0.97] ${
                    tplCat === c
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.filter((t) => (tplCat === 'All' || t.cat === tplCat) && (tplQuery.trim() === '' || `${t.label} ${t.blurb} ${t.cat}`.toLowerCase().includes(tplQuery.trim().toLowerCase()))).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  title={`${t.label} — ${t.blurb}`}
                  className="group flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-2 text-center transition-all hover:border-primary/60 hover:bg-primary/5 hover:shadow-sm active:scale-[0.98]"
                >
                  <span className="flex h-[104px] w-full items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-1.5">
                    <TemplateThumb tid={t.id} />
                  </span>
                  <span className="line-clamp-2 w-full text-[10.5px] font-bold leading-tight text-foreground group-hover:text-primary">
                    {t.label}
                  </span>
                  <span className="w-full truncate font-mono text-[8.5px] uppercase tracking-wide text-muted-foreground">
                    {t.cat}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      case 'size':
        return (
          <>
            <p className="mb-2.5 text-[11px] leading-snug text-muted-foreground">
              Tap a box — the mini shape shows the real size.
            </p>
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">Front covers &amp; print</div>
            {presetGrid(printPresets)}
            <div className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-wider text-foreground">Full wrap — front + spine + back</div>
            {presetGrid(wrapPresets)}
            <div className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-wider text-foreground">Digital &amp; social</div>
            {presetGrid(digitalPresets)}
            <div className="mt-3 flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor={`bcw-${scope}`} className="text-[10px] font-semibold">Width px</Label>
                <Input id={`bcw-${scope}`} type="number" min={50} max={6000} value={customW} onChange={(e) => setCustomW(e.target.value)} />
              </div>
              <div className="flex-1">
                <Label htmlFor={`bch-${scope}`} className="text-[10px] font-semibold">Height px</Label>
                <Input id={`bch-${scope}`} type="number" min={50} max={6000} value={customH} onChange={(e) => setCustomH(e.target.value)} />
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-11 sm:h-9"
                onClick={() => applyPreset(clamp(num(customW, 600), 50, 6000), clamp(num(customH, 900), 50, 6000))}
              >
                Apply
              </Button>
            </div>
          </>
        );
      case 'background':
        return (
          <>
            <div className="mb-3 flex items-center gap-3">
              <input
                type="color"
                aria-label="Background color"
                value={doc.bgColor}
                onChange={(e) => {
                  docRef.current.bgColor = e.target.value;
                  docRef.current.bgGradient = null;
                  bump();
                }}
                onBlur={commit}
                className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-1"
              />
              <span className="font-mono text-[11px] text-muted-foreground">{doc.bgGradient ? `gradient ${doc.bgGradient.from} → ${doc.bgGradient.to}` : doc.bgColor}</span>
              {doc.bgImageSrc && (
                <Button size="sm" variant="outline" onClick={() => { docRef.current.bgImageSrc = null; commit(); bump(); }}>
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove image
                </Button>
              )}
            </div>
            <div className="mb-2.5">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Quick colors</div>
              <div className="flex flex-wrap gap-1.5">
                {BG_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Background color ${c}`}
                    title={c}
                    onClick={() => { docRef.current.bgColor = c; docRef.current.bgGradient = null; commit(); bump(); }}
                    className={`h-8 w-8 rounded-md border transition-transform active:scale-95 ${
                      doc.bgColor === c && !doc.bgGradient ? 'border-primary ring-2 ring-primary/40' : 'border-border'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="mb-2.5">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Gradients</div>
              <div className="grid grid-cols-4 gap-1.5">
                {GRADIENT_PRESETS.map((g) => {
                  const activeG = doc.bgGradient?.from === g.from && doc.bgGradient?.to === g.to && doc.bgGradient?.angle === g.angle;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-label={`Gradient background ${g.label}`}
                      aria-pressed={activeG}
                      title={g.label}
                      onClick={() => { docRef.current.bgGradient = { from: g.from, to: g.to, angle: g.angle }; commit(); bump(); }}
                      className={`h-9 rounded-md border transition-transform active:scale-95 ${activeG ? 'border-primary ring-2 ring-primary/40' : 'border-border'}`}
                      style={{ background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="mb-3">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Texture</div>
              <div className="flex flex-wrap gap-1.5">
                {BG_PATTERNS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={(doc.bgPattern ?? 'none') === p.id}
                    onClick={() => { docRef.current.bgPattern = p.id; commit(); bump(); }}
                    className={`h-7 rounded-full border px-3 text-[10.5px] font-bold transition-colors active:scale-[0.97] ${
                      (doc.bgPattern ?? 'none') === p.id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <UploadDropzone
              accept="image/*,.pdf,application/pdf"
              onFiles={onBackgroundFiles}
              processing={bgBusy || pdfBusy}
              title="Upload your design as background"
              badges={['PNG', 'JPEG', 'WEBP', 'GIF', 'BMP', 'PDF']}
              ariaLabel="Upload background design or PDF"
            />

            {pdfPages.length > 0 && (
              <div className="mt-3 rounded-lg border border-border p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
                    PDF pages — {pdfName} ({pdfTotal})
                  </span>
                  <button
                    type="button"
                    className="font-mono text-[10px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                    onClick={() => { setPdfPages([]); setPdfTotal(0); setPdfName(''); pdfBufRef.current = null; }}
                  >
                    clear
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {pdfPages.map((p, i) => (
                    <div key={`${p.src.slice(-24)}-${i}`} className="w-20 shrink-0">
                      <button
                        type="button"
                        onClick={() => applyPdfPageAsBackground(p)}
                        title="Set as canvas background"
                        className="block w-full overflow-hidden rounded-md border border-border transition-colors hover:border-primary"
                      >
                        <img src={p.src} alt={`PDF page ${i + 1} thumbnail`} className="block h-auto w-full bg-white" />
                      </button>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="font-mono text-[9px] text-muted-foreground">{pdfStart + i + 1}</span>
                        <button
                          type="button"
                          onClick={() => addPdfPageLayer(p)}
                          aria-label={`Add PDF page ${pdfStart + i + 1} as layer`}
                          className="rounded px-1 font-mono text-[9px] text-muted-foreground hover:text-primary"
                        >
                          + layer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    showing {pdfStart + 1}–{Math.min(pdfStart + pdfPages.length, pdfTotal)} of {pdfTotal}
                  </span>
                  {pdfStart + PDF_WINDOW < pdfTotal && pdfPages.length < MAX_PDF_THUMBS && (
                    <Button size="sm" variant="outline" onClick={() => loadMorePdfPages(pdfStart + PDF_WINDOW)} disabled={pdfBusy}>
                      {pdfBusy ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
                      Next pages
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        );
      case 'qr':
        return (
          <div className="space-y-2.5">
            <div>
              <Label htmlFor={`qr-data-${scope}`} className="text-[10px] font-semibold">Data (URL, text, WiFi…)</Label>
              <Input id={`qr-data-${scope}`} value={qrData} onChange={(e) => setQrData(e.target.value)} placeholder="https://…" />
            </div>
            <div className="grid grid-cols-3 items-end gap-2">
              <div>
                <Label className="text-[10px] font-semibold">ECC</Label>
                <Select value={qrEcc} onValueChange={(v) => setQrEcc(v as 'L' | 'M' | 'Q' | 'H')}>
                  <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{(['L', 'M', 'Q', 'H'] as const).map((e) => (
                    <SelectItem key={e} value={e}>{e}</SelectItem>
                  ))}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[10px] font-semibold">Dark</Label>
                <input type="color" aria-label="QR dark color" value={qrDark} onChange={(e) => setQrDark(e.target.value)} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
              </div>
              <div>
                <Label className="text-[10px] font-semibold">Light</Label>
                <input type="color" aria-label="QR light color" value={qrLight} onChange={(e) => setQrLight(e.target.value)} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
              </div>
            </div>
            <Button size="sm" className="h-11 w-full sm:h-9" onClick={addQrFromForm}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add QR to design
            </Button>
          </div>
        );
      case 'barcode':
        return (
          <div className="space-y-2.5">
            <div>
              <Label className="text-[10px] font-semibold">Type</Label>
              <Select
                value={bcType}
                onValueChange={(v) => {
                  setBcType(v);
                  // Auto-fill the catalog sample so a valid barcode
                  // renders on the first click — no cryptic errors.
                  setBcData(barcodeSample(v) || bcData);
                }}
              >
                <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {BARCODE_GROUPS.map((g) => (
                    <SelectGroup key={g.label}>
                      <SelectLabel className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{g.label}</SelectLabel>
                      {g.types.map((t) => (
                        <SelectItem key={t.bcid} value={t.bcid}>{t.label}</SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">{barcodeTypeHint(bcType) || 'Any text'}</p>
            </div>
            <div>
              <Label htmlFor={`bc-data-${scope}`} className="text-[10px] font-semibold">Data to encode</Label>
              <Input id={`bc-data-${scope}`} value={bcData} onChange={(e) => setBcData(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 items-end gap-2">
              <div>
                <Label className="text-[10px] font-semibold">Bar color</Label>
                <input type="color" aria-label="Barcode bar color" value={bcBarColor} onChange={(e) => setBcBarColor(e.target.value)} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
              </div>
              <div>
                <Label className="text-[10px] font-semibold">Text color</Label>
                <input type="color" aria-label="Barcode text color" value={bcTextColor} onChange={(e) => setBcTextColor(e.target.value)} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor={`bc-showtext-${scope}`} className="text-[10px] font-semibold">Show text under bars</Label>
              <Switch id={`bc-showtext-${scope}`} checked={bcShowText} onCheckedChange={setBcShowText} />
            </div>
            {!isMatrixBcid(bcType) && (
              <div>
                <div className="mb-1 flex justify-between">
                  <Label htmlFor={`bc-h-${scope}`} className="text-[10px] font-semibold">Bar height (mm)</Label>
                  <span className="font-mono text-[10px] text-muted-foreground">{bcBarHeight} mm</span>
                </div>
                <Slider value={[bcBarHeight]} min={4} max={30} step={1} onValueChange={(v) => setBcBarHeight(v[0] ?? 12)} />
              </div>
            )}
            <Button size="sm" className="h-11 w-full sm:h-9" onClick={addBarcodeFromForm} disabled={bwipFailed}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add barcode to design
            </Button>
            {bwipFailed && (
              <p className="text-[11px] font-medium text-destructive">Barcode engine failed to load — check your connection and refresh.</p>
            )}
          </div>
        );
      case 'text-shapes':
        return (
          <>
            <Button size="sm" className="mb-3 h-11 w-full sm:h-9" onClick={addText}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add text
            </Button>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
              Quick styles — tap to insert
            </div>
            <div className="grid grid-cols-2 gap-2">
              {TEXT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addTextPreset(p)}
                  title={p.hint}
                  aria-label={`Insert ${p.hint}`}
                  className="flex flex-col items-start gap-0.5 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:border-primary/60 hover:bg-primary/5 active:scale-[0.98]"
                >
                  <span
                    className="w-full truncate text-[13px] leading-tight text-foreground"
                    style={{
                      fontFamily: `"${p.layer.font ?? 'Inter'}", sans-serif`,
                      fontWeight: p.layer.weight ?? 700,
                      fontStyle: p.layer.italic ? 'italic' : 'normal',
                      letterSpacing: (p.layer.letterSpacing ?? 0) * 0.4,
                    }}
                  >
                    {p.label}
                  </span>
                  <span className="w-full truncate text-[9px] font-medium uppercase tracking-wide text-muted-foreground">{p.hint}</span>
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[11px] leading-snug text-muted-foreground">
              Double-click any text on the canvas to edit it in place. Shapes, icons &amp; ready-made components live in <span className="font-bold">Resources</span>.
            </p>
          </>
        );
      case 'resources':
        return (
          <>
            <div className="mb-3 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Resource libraries">
              {([
                ['components', 'Components'],
                ['icons', `Icons ${ICON_COUNT}`],
                ['shapes', `Shapes ${SHAPE_OPTIONS.length}`],
              ] as const).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  role="tab"
                  aria-selected={resTab === tid}
                  onClick={() => setResTab(tid)}
                  className={`h-9 rounded-lg border text-[11px] font-bold transition-colors active:scale-[0.97] ${
                    resTab === tid
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {resTab === 'components' && (
              <div className="grid grid-cols-2 gap-2">
                {COMPONENTS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => addComponent(c)}
                    title={`${c.label} — ${c.hint}`}
                    aria-label={`Insert ${c.label}`}
                    className="flex items-center gap-2 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:border-primary/60 hover:bg-primary/5 active:scale-[0.98]"
                  >
                    <c.icon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block truncate text-[11.5px] font-bold text-foreground">{c.label}</span>
                      <span className="block truncate text-[9px] text-muted-foreground">{c.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {resTab === 'icons' && (
              <>
                <Input
                  value={iconQuery}
                  onChange={(e) => setIconQuery(e.target.value)}
                  placeholder={`Search ${ICON_COUNT} icons…`}
                  aria-label="Search icons"
                  className="mb-2.5 h-9"
                />
                {ICON_CATEGORIES.map((cat) => {
                  const list = ICON_LIBRARY.filter((i) => i.cat === cat && (iconQuery.trim() === '' || `${i.label} ${cat}`.toLowerCase().includes(iconQuery.trim().toLowerCase())));
                  if (list.length === 0) return null;
                  return (
                    <div key={cat} className="mb-2">
                      <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{cat}</div>
                      <div className="grid grid-cols-6 gap-1">
                        {list.map((ic) => (
                          <button
                            key={ic.id}
                            type="button"
                            title={`Add ${ic.label}`}
                            aria-label={`Add ${ic.label}`}
                            onClick={() => addIcon(ic.id)}
                            className="flex h-9 items-center justify-center rounded-md border border-border bg-muted/30 text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                          >
                            <IconSwatch d={ic.d} className="h-5 w-5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {ICON_LIBRARY.every((i) => iconQuery.trim() !== '' && !`${i.label} ${i.cat}`.toLowerCase().includes(iconQuery.trim().toLowerCase())) && (
                  <p className="py-3 text-center text-[12px] text-muted-foreground">No icons match “{iconQuery}”.</p>
                )}
              </>
            )}
            {resTab === 'shapes' && (
              <div className="grid grid-cols-4 gap-1.5">
                {SHAPE_OPTIONS.map((s) => (
                  <button
                    key={s.kind}
                    type="button"
                    title={`Add ${s.label.toLowerCase()}`}
                    aria-label={`Add ${s.label.toLowerCase()}`}
                    onClick={() => addShape(s.kind)}
                    className="flex flex-col items-center gap-1 rounded-md border border-border bg-muted/30 px-1 py-1.5 transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    <ShapeSwatch kind={s.kind} />
                    <span className="w-full truncate text-center font-mono text-[8px] leading-tight text-muted-foreground">{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        );
      case 'images':
        return (
          <>
            <UploadDropzone
              accept="image/*"
              multiple
              onFiles={onLayerImageFiles}
              processing={imagesBusy}
              title="Add images as separate layers"
              badges={['PNG', 'JPEG', 'WEBP', 'GIF', 'BMP']}
              ariaLabel="Add image layers"
            />
            <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
              Any design works: export from Figma, Canva, Illustrator or Photoshop as PNG / JPEG / WebP and drop it here — it becomes a normal layer you can move, scale, restyle and export. For a full-page base, use <span className="font-bold">Background → Upload</span> instead.
            </p>
          </>
        );
      case 'project':
        return (
          <>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="h-11 sm:h-9" onClick={saveProject}>
                <Save className="mr-1.5 h-3.5 w-3.5" /> Save project
              </Button>
              <Button size="sm" variant="outline" className="h-11 sm:h-9" onClick={resetDesign}>
                <RotateCw className="mr-1.5 h-3.5 w-3.5" /> Reset design
              </Button>
            </div>
            <div className="mt-3">
              <UploadDropzone
                accept=".json,application/json"
                onFiles={onProjectFiles}
                processing={projectBusy}
                title="Load a saved project file"
                badges={['JSON']}
                ariaLabel="Load project file"
              />
            </div>
          </>
        );
      default:
        return null;
    }
  };

  const updateSelText = (patch: Partial<TextLayer>) => {
    if (selected?.type === 'text') updateLayer(selected.id, patch);
  };
  const updateSelQr = (patch: Partial<QrLayer>) => {
    if (selected?.type === 'qrcode') updateLayer(selected.id, patch);
  };
  const updateSelBarcode = (patch: Partial<BarcodeLayer>) => {
    if (selected?.type === 'barcode') updateLayer(selected.id, patch);
  };
  const updateSelShape = (patch: Partial<ShapeLayer>) => {
    if (selected && (selected.type === 'rect' || selected.type === 'ellipse' || selected.type === 'shape')) updateLayer(selected.id, patch);
  };
  const updateSelIcon = (patch: Partial<IconLayer>) => {
    if (selected?.type === 'icon') updateLayer(selected.id, patch);
  };
  const updateSelCommon = (patch: Partial<Layer>) => {
    if (selected) updateLayer(selected.id, patch);
  };

  /** Live (non-committing) update for the inline editors — history commits
   *  once on blur, so one typing session is one undo step. */
  const updateSelLive = (patch: Partial<Layer>) => {
    if (selected) updateLayer(selected.id, patch, false);
  };

  const num = (v: string, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };

  // ── Edit & export section bodies (shared desktop sidebar + mobile drawer) ──

  const layerPanelBody = (scope: 'd' | 'm') => (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">Selected layer</span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {selected ? `${TYPE_ICON[selected.type].name}` : '—'}
        </span>
      </div>

      {!selected && (
        <p className="text-center text-[12px] text-muted-foreground">
          Select a layer on the canvas (or below) to edit its properties.
        </p>
      )}

      {selected && (
        <div className="space-y-4">
          {/* Transform */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Transform</span>
              <span className="max-w-[120px] truncate font-mono text-[10px] text-muted-foreground">{selected.name}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <Label className="text-[10px] font-semibold">X</Label>
                <Input type="number" value={Math.round(selected.x)} onChange={(e) => updateSelCommon({ x: num(e.target.value, selected.x) })} />
              </div>
              <div>
                <Label className="text-[10px] font-semibold">Y</Label>
                <Input type="number" value={Math.round(selected.y)} onChange={(e) => updateSelCommon({ y: num(e.target.value, selected.y) })} />
              </div>
              <div>
                <Label className="text-[10px] font-semibold">W</Label>
                <Input type="number" min={8} value={Math.round(selected.w)} onChange={(e) => updateSelCommon({ w: Math.max(8, num(e.target.value, selected.w)) })} />
              </div>
              <div>
                <Label className="text-[10px] font-semibold">H</Label>
                <Input
                  type="number"
                  min={8}
                  value={Math.round(selected.type === 'text' ? measureTextLayout(selected as TextLayer).height : selected.h)}
                  disabled={selected.type === 'text'}
                  onChange={(e) => updateSelCommon({ h: Math.max(8, num(e.target.value, selected.h)) })}
                />
              </div>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between">
                <Label className="text-[10px] font-semibold">Rotation</Label>
                <span className="font-mono text-[10px] text-muted-foreground">{Math.round(selected.rotation)}°</span>
              </div>
              <Slider value={[selected.rotation]} min={0} max={359} step={1} onValueChange={(v) => updateSelCommon({ rotation: v[0] ?? 0 })} />
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between">
                <Label className="text-[10px] font-semibold">Opacity</Label>
                <span className="font-mono text-[10px] text-muted-foreground">{Math.round(selected.opacity * 100)}%</span>
              </div>
              <Slider value={[Math.round(selected.opacity * 100)]} min={0} max={100} step={1} onValueChange={(v) => updateSelCommon({ opacity: (v[0] ?? 100) / 100 })} />
            </div>

            {/* Drop shadow — every layer type */}
            <div className="mt-3 rounded-lg border border-border p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">Drop shadow</span>
                <Switch
                  checked={Boolean(selected.shadow)}
                  onCheckedChange={(v) => updateSelCommon({ shadow: v ? { color: '#000000', blur: 18, x: 0, y: 6 } : null } as Partial<Layer>)}
                  aria-label="Toggle drop shadow"
                />
              </div>
              {selected.shadow && (
                <>
                  <div className="mb-2 flex items-center gap-2">
                    <Label className="text-[10px] font-semibold">Color</Label>
                    <input
                      type="color"
                      aria-label="Shadow color"
                      value={selected.shadow.color.startsWith('#') ? selected.shadow.color : '#000000'}
                      onChange={(e) => updateSelCommon({ shadow: { color: e.target.value, blur: selected.shadow?.blur ?? 18, x: selected.shadow?.x ?? 0, y: selected.shadow?.y ?? 6 } } as Partial<Layer>)}
                      className="h-8 w-11 cursor-pointer rounded-md border border-border bg-transparent p-1"
                    />
                    <button
                      type="button"
                      className="font-mono text-[10px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                      onClick={() => updateSelCommon({ shadow: null } as Partial<Layer>)}
                    >
                      remove
                    </button>
                  </div>
                  <div className="mb-1 flex justify-between">
                    <Label className="text-[10px] font-semibold">Blur</Label>
                    <span className="font-mono text-[10px] text-muted-foreground">{selected.shadow.blur}</span>
                  </div>
                  <Slider value={[selected.shadow.blur]} min={0} max={60} step={1} onValueChange={(v) => updateSelCommon({ shadow: { color: selected.shadow.color, blur: v[0] ?? 18, x: selected.shadow.x, y: selected.shadow.y } } as Partial<Layer>)} />
                  <div className="mb-1 mt-2 flex justify-between">
                    <Label className="text-[10px] font-semibold">Offset X</Label>
                    <span className="font-mono text-[10px] text-muted-foreground">{selected.shadow.x}</span>
                  </div>
                  <Slider value={[selected.shadow.x]} min={-40} max={40} step={1} onValueChange={(v) => updateSelCommon({ shadow: { color: selected.shadow.color, blur: selected.shadow.blur, x: v[0] ?? 0, y: selected.shadow.y } } as Partial<Layer>)} />
                  <div className="mb-1 mt-2 flex justify-between">
                    <Label className="text-[10px] font-semibold">Offset Y</Label>
                    <span className="font-mono text-[10px] text-muted-foreground">{selected.shadow.y}</span>
                  </div>
                  <Slider value={[selected.shadow.y]} min={-40} max={40} step={1} onValueChange={(v) => updateSelCommon({ shadow: { color: selected.shadow.color, blur: selected.shadow.blur, x: selected.shadow.x, y: v[0] ?? 0 } } as Partial<Layer>)} />
                </>
              )}
            </div>
          </div>

          {/* TEXT */}
          {isTextSel && selected.type === 'text' && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Text</div>
              <div className="space-y-2.5">
                <Textarea rows={2} value={selected.text} onChange={(e) => updateSelText({ text: e.target.value, name: e.target.value.slice(0, 24) || 'Text' })} />
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <Label className="text-[10px] font-semibold">Font ({FONTS.length})</Label>
                    <Select value={selected.font} onValueChange={(v) => updateSelText({ font: v })}>
                      <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {FONT_CATEGORIES.map((cat) => (
                          <SelectGroup key={cat}>
                            <SelectLabel className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{cat}</SelectLabel>
                            {FONTS.filter((f) => f.category === cat).map((f) => (
                              <SelectItem key={f.name} value={f.name}>{f.name}</SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0">
                    <Label className="text-[10px] font-semibold">Weight</Label>
                    <Select value={String(selected.weight)} onValueChange={(v) => updateSelText({ weight: Number(v) })}>
                      <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{[300, 400, 500, 600, 700, 800, 900].map((w) => (
                        <SelectItem key={w} value={String(w)}>{w}</SelectItem>
                      ))}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StyleToggle
                    active={selected.weight >= 600}
                    glyph="B"
                    label="Bold"
                    css={{ fontWeight: 800 }}
                    onClick={() => updateSelText({ weight: selected.weight >= 600 ? 400 : 700 })}
                  />
                  <StyleToggle
                    active={Boolean(selected.italic)}
                    glyph="I"
                    label="Italic"
                    css={{ fontStyle: 'italic' }}
                    onClick={() => updateSelText({ italic: !selected.italic })}
                  />
                  <StyleToggle
                    active={Boolean(selected.underline)}
                    glyph="U"
                    label="Underline"
                    css={{ textDecoration: 'underline' }}
                    onClick={() => updateSelText({ underline: !selected.underline })}
                  />
                  <StyleToggle
                    active={Boolean(selected.strike)}
                    glyph="S"
                    label="Strikethrough"
                    css={{ textDecoration: 'line-through' }}
                    onClick={() => updateSelText({ strike: !selected.strike })}
                  />
                  <input type="color" aria-label="Text color" value={selected.color} onChange={(e) => updateSelText({ color: e.target.value })} className="ml-auto h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-1" />
                </div>
                <div className="flex items-center gap-1.5">
                  {(['left', 'center', 'right'] as const).map((a) => {
                    const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                    return (
                      <Button key={a} size="sm" variant={selected.align === a ? 'default' : 'outline'} onClick={() => updateSelText({ align: a })} aria-label={`Align ${a}`} title={`Align ${a}`} className="h-9 w-9 p-0">
                        <Icon className="h-3.5 w-3.5" />
                      </Button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-[10px] font-semibold">Size</Label>
                    <Input type="number" min={6} max={400} value={Math.round(selected.size)} onChange={(e) => updateSelText({ size: clamp(num(e.target.value, selected.size), 6, 400) })} />
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold">Spacing</Label>
                    <Input type="number" value={selected.letterSpacing} onChange={(e) => updateSelText({ letterSpacing: num(e.target.value, 0) })} />
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold">Line H</Label>
                    <Input type="number" step="0.05" min={0.8} max={3} value={selected.lineHeight} onChange={(e) => updateSelText({ lineHeight: clamp(num(e.target.value, 1.25), 0.8, 3) })} />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <Label className="text-[10px] font-semibold">Curve text</Label>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {(selected.curve ?? 0) === 0 ? 'off' : `${selected.curve ?? 0}°`}
                    </span>
                  </div>
                  <Slider
                    value={[selected.curve ?? 0]}
                    min={-180}
                    max={180}
                    step={5}
                    onValueChange={(v) => updateSelText({ curve: v[0] ?? 0 })}
                  />
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-mono text-[9px] text-muted-foreground">-180 smile ∪ · 0 straight · +180 rainbow ∩</span>
                    <button
                      type="button"
                      className="font-mono text-[10px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                      onClick={() => updateSelText({ curve: 0 })}
                    >
                      reset
                    </button>
                  </div>
                </div>
                {/* Text outline (stroke behind the glyphs) */}
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-border p-2.5">
                  <div>
                    <Label className="text-[10px] font-semibold">Outline color</Label>
                    <input
                      type="color"
                      aria-label="Text outline color"
                      value={selected.strokeColor ?? '#000000'}
                      onChange={(e) => updateSelText({ strokeColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between">
                      <Label className="text-[10px] font-semibold">Outline width</Label>
                      <span className="font-mono text-[10px] text-muted-foreground">{selected.strokeWidth ?? 0}</span>
                    </div>
                    <Slider value={[selected.strokeWidth ?? 0]} min={0} max={10} step={0.5} onValueChange={(v) => updateSelText({ strokeWidth: v[0] ?? 0 })} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* QR */}
          {isQrSel && selected.type === 'qrcode' && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">QR code</div>
              <div className="space-y-2.5">
                <Textarea rows={2} value={selected.data} onChange={(e) => updateSelQr({ data: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-[10px] font-semibold">ECC</Label>
                    <Select value={selected.ecc} onValueChange={(v) => updateSelQr({ ecc: v as 'L' | 'M' | 'Q' | 'H' })}>
                      <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                      <SelectContent>{(['L', 'M', 'Q', 'H'] as const).map((e) => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold">Dark</Label>
                    <input type="color" aria-label="QR dark color" value={selected.dark} onChange={(e) => updateSelQr({ dark: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold">Light</Label>
                    <input type="color" aria-label="QR light color" value={selected.light} onChange={(e) => updateSelQr({ light: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                  </div>
                </div>
                {selectedError && <p className="text-[11px] font-medium text-destructive">{selectedError}</p>}
              </div>
            </div>
          )}

          {/* BARCODE */}
          {isBarcodeSel && selected.type === 'barcode' && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Barcode</div>
              <div className="space-y-2.5">
                <div>
                  <Label className="text-[10px] font-semibold">Type ({BARCODE_TYPE_COUNT} available)</Label>
                  <Select
                    value={selected.bcid}
                    onValueChange={(v) => {
                      // Swapping type invalidates the old payload —
                      // fill the verified sample so it keeps rendering.
                      updateSelBarcode({ bcid: v, data: barcodeSample(v) || selected.data });
                    }}
                  >
                    <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {BARCODE_GROUPS.map((g) => (
                        <SelectGroup key={g.label}>
                          <SelectLabel className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{g.label}</SelectLabel>
                          {g.types.map((t) => (
                            <SelectItem key={t.bcid} value={t.bcid}>{t.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">{barcodeTypeHint(selected.bcid) || 'Any text'}</p>
                </div>
                <Input value={selected.data} onChange={(e) => updateSelBarcode({ data: e.target.value })} aria-label="Barcode data" />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[10px] font-semibold">Bar color</Label>
                    <input type="color" aria-label="Barcode bar color" value={selected.barColor} onChange={(e) => updateSelBarcode({ barColor: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold">Text color</Label>
                    <input type="color" aria-label="Barcode text color" value={selected.textColor} onChange={(e) => updateSelBarcode({ textColor: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-semibold">Show text under bars</Label>
                  <Switch checked={selected.showText} onCheckedChange={(v) => updateSelBarcode({ showText: v })} />
                </div>
                {!isMatrixBcid(selected.bcid) && (
                  <div>
                    <div className="mb-1 flex justify-between">
                      <Label className="text-[10px] font-semibold">Bar height (mm)</Label>
                      <span className="font-mono text-[10px] text-muted-foreground">{selected.barHeight} mm</span>
                    </div>
                    <Slider value={[selected.barHeight]} min={4} max={30} step={1} onValueChange={(v) => updateSelBarcode({ barHeight: v[0] ?? 12 })} />
                  </div>
                )}
                {selectedError && <p className="text-[11px] font-medium text-destructive">{selectedError}</p>}
              </div>
            </div>
          )}

          {/* SHAPE */}
          {isShapeSel && (selected.type === 'rect' || selected.type === 'ellipse' || selected.type === 'shape') && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">Shape</span>
                <span className="font-mono text-[10px] text-muted-foreground">{shapeKindOf(selected as ShapeLayer)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-[10px] font-semibold">Fill</Label>
                  <input type="color" aria-label="Shape fill" value={selected.fill === 'transparent' || selected.fill === 'none' ? '#ffffff' : selected.fill} onChange={(e) => updateSelShape({ fill: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                </div>
                <div>
                  <Label className="text-[10px] font-semibold">Stroke</Label>
                  <input type="color" aria-label="Shape stroke" value={selected.stroke === 'transparent' || selected.stroke === 'none' ? '#111111' : selected.stroke} onChange={(e) => updateSelShape({ stroke: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                </div>
                <div>
                  <Label className="text-[10px] font-semibold">Width</Label>
                  <Input type="number" min={0} max={40} value={selected.strokeWidth} onChange={(e) => updateSelShape({ strokeWidth: clamp(num(e.target.value, 0), 0, 40) })} />
                </div>
              </div>
              {shapeKindOf(selected as ShapeLayer) === 'rect' && (
                <div className="mt-2.5">
                  <Label className="text-[10px] font-semibold">Corner radius</Label>
                  <Input type="number" min={0} max={200} value={selected.radius} onChange={(e) => updateSelShape({ radius: clamp(num(e.target.value, 0), 0, 200) })} />
                </div>
              )}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[10px] font-semibold">Fill 2 (gradient)</Label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Shape gradient second color"
                      value={selected.fill2 && selected.fill2 !== 'none' ? selected.fill2 : (selected.fill === 'transparent' ? '#ffffff' : selected.fill)}
                      onChange={(e) => updateSelShape({ fill2: e.target.value })}
                      className="h-9 w-10 cursor-pointer rounded-md border border-border bg-transparent p-1"
                    />
                    <Button size="sm" variant="outline" className="h-9 px-2" onClick={() => updateSelShape({ fill2: null })}>Off</Button>
                  </div>
                </div>
                <div>
                  <Label className="text-[10px] font-semibold">Dashed stroke</Label>
                  <div className="flex h-9 items-center">
                    <Switch checked={(selected.dash ?? 0) > 0} onCheckedChange={(v) => updateSelShape({ dash: v ? 10 : 0 })} aria-label="Toggle dashed stroke" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ICON */}
          {isIconSel && selected.type === 'icon' && (
            <div className="rounded-lg border border-border p-3">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Icon</div>
              <div className="mb-2 text-[10px] font-semibold text-foreground">Swap icon</div>
              <div className="max-h-36 overflow-y-auto rounded-md border border-border p-1">
                <div className="grid grid-cols-8 gap-1">
                  {ICON_LIBRARY.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      title={ic.label}
                      aria-label={`Swap to ${ic.label}`}
                      onClick={() => updateSelIcon({ icon: ic.id, name: `${ic.label} icon` })}
                      className={`flex h-8 items-center justify-center rounded-md border transition-colors ${
                        selected.icon === ic.id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-muted/30 text-foreground hover:bg-primary/10 hover:text-primary'
                      }`}
                    >
                      <IconSwatch d={ic.d} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-[10px] font-semibold">Stroke</Label>
                  <input type="color" aria-label="Icon stroke color" value={selected.stroke} onChange={(e) => updateSelIcon({ stroke: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                </div>
                <div>
                  <Label className="text-[10px] font-semibold">Fill</Label>
                  <input type="color" aria-label="Icon fill color" value={selected.fill === 'none' ? '#111111' : selected.fill} onChange={(e) => updateSelIcon({ fill: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                </div>
                <div className="flex flex-col justify-between">
                  <Label htmlFor={`icon-none-${scope}`} className="text-[10px] font-semibold">Outline</Label>
                  <div className="flex h-9 items-center">
                    <Switch id={`icon-none-${scope}`} checked={selected.fill === 'none'} onCheckedChange={(v) => updateSelIcon({ fill: v ? 'none' : selected.stroke })} />
                  </div>
                </div>
              </div>
              <div className="mt-2.5">
                <div className="mb-1 flex justify-between">
                  <Label className="text-[10px] font-semibold">Stroke width</Label>
                  <span className="font-mono text-[10px] text-muted-foreground">{selected.strokeWidth}</span>
                </div>
                <Slider value={[selected.strokeWidth]} min={0.5} max={6} step={0.25} onValueChange={(v) => updateSelIcon({ strokeWidth: v[0] ?? 2 })} />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="h-11 sm:h-9" onClick={() => duplicateLayer(selected.id)}><Copy className="mr-1.5 h-3.5 w-3.5" />Duplicate</Button>
            <Button size="sm" variant="outline" className="h-11 sm:h-9" onClick={() => updateSelCommon({ locked: !selected.locked })}>
              <Lock className={`mr-1.5 h-3.5 w-3.5 ${selected.locked ? '' : 'opacity-40'}`} />{selected.locked ? 'Unlock' : 'Lock'}
            </Button>
            <Button size="sm" variant="outline" className="h-11 sm:h-9" onClick={() => updateSelCommon({ visible: !selected.visible })}>
              {selected.visible ? <Eye className="mr-1.5 h-3.5 w-3.5" /> : <EyeOff className="mr-1.5 h-3.5 w-3.5" />}{selected.visible ? 'Hide' : 'Show'}
            </Button>
            <Button size="sm" variant="destructive" className="h-11 sm:h-9" onClick={() => deleteLayer(selected.id)}><Trash2 className="mr-1.5 h-3.5 w-3.5" />Delete</Button>
          </div>
        </div>
      )}
    </div>
  );

  const layersPanelBody = () => (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
        <Layers className="h-3.5 w-3.5" /> Layers ({doc.layers.length}) — top first
      </div>
      <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
        {layersTopFirst.map((l) => {
          const Icon = TYPE_ICON[l.type];
          const active = l.id === selectedId;
          return (
            <div
              key={l.id}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 transition-colors ${
                active ? 'border-primary bg-primary/5' : 'border-border bg-muted/20 hover:bg-muted/50'
              }`}
            >
              <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setSelectedId(l.id)}>
                <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className={`truncate text-[12px] ${l.visible ? 'text-foreground' : 'text-muted-foreground line-through'}`}>{l.name}</span>
                {errRef.current.has(l.id) && (
                  <span aria-label="Render error" title={errRef.current.get(l.id)} className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
                )}
              </button>
              <button type="button" aria-label={l.visible ? 'Hide layer' : 'Show layer'} className="p-1 text-muted-foreground hover:text-foreground" onClick={() => updateLayer(l.id, { visible: !l.visible })}>
                {l.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
              <button type="button" aria-label={l.locked ? 'Unlock layer' : 'Lock layer'} className="p-1 text-muted-foreground hover:text-foreground" onClick={() => updateLayer(l.id, { locked: !l.locked })}>
                <Lock className={`h-3.5 w-3.5 ${l.locked ? 'text-foreground' : 'opacity-40'}`} />
              </button>
              <button type="button" aria-label="Move up" className="p-1 text-muted-foreground hover:text-foreground" onClick={() => reorderLayer(l.id, 1)}>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Move down" className="p-1 text-muted-foreground hover:text-foreground" onClick={() => reorderLayer(l.id, -1)}>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Duplicate layer" className="p-1 text-muted-foreground hover:text-foreground" onClick={() => duplicateLayer(l.id)}>
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Delete layer" className="p-1 text-muted-foreground hover:text-destructive" onClick={() => deleteLayer(l.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
        {doc.layers.length === 0 && (
          <p className="py-3 text-center text-[12px] text-muted-foreground">No layers yet — add one from the left panel.</p>
        )}
      </div>
    </div>
  );

  const exportPanelBody = () => (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Export</div>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <Label className="text-[10px] font-semibold">Format</Label>
            <Select value={fmt} onValueChange={(v) => setFmt(v as 'png' | 'jpeg' | 'webp' | 'pdf')}>
              <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="png">PNG</SelectItem>
                <SelectItem value="jpeg">JPEG</SelectItem>
                <SelectItem value="webp">WebP</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0">
            <Label className="text-[10px] font-semibold">Scale</Label>
            <Select value={String(scale)} onValueChange={(v) => setScale(Number(v))}>
              <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((s) => (
                  <SelectItem key={s} value={String(s)}>{s}×</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="font-mono text-[10px] leading-tight text-muted-foreground">
          scale = export size multiplier · exact output shown below
        </p>
        {(fmt === 'jpeg' || fmt === 'webp') && (
          <div>
            <div className="mb-1 flex justify-between">
              <Label className="text-[10px] font-semibold">Quality</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{quality}%</span>
            </div>
            <Slider value={[quality]} min={40} max={100} step={1} onValueChange={(v) => setQuality(v[0] ?? 92)} />
          </div>
        )}
        <div className="rounded-lg border border-border bg-muted/20 p-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
          output: {outW} × {outH} px{fmt === 'pdf' ? ' · PDF page = exact canvas size' : ''} · rendered on-device
          {safeExportScale < scale ? ` · capped at ${safeExportScale}× (browser canvas limit)` : ''}
        </div>
        <Button className="h-11 w-full sm:h-10" onClick={doExport} disabled={exporting}>
          {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          {exporting ? 'Rendering…' : `Download ${fmt.toUpperCase()}`}
        </Button>
        <Button variant="outline" className="h-11 w-full sm:h-10" onClick={doCopyPng} disabled={copying}>
          {copying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Copy className="mr-2 h-4 w-4" />}
          Copy PNG to clipboard
        </Button>
        <Button variant="outline" className="h-11 w-full sm:h-10" onClick={saveProject}>
          <Save className="mr-2 h-4 w-4" /> Save project (.json)
        </Button>
        <p className="text-center font-mono text-[10px] text-muted-foreground">
          4× on a 6×9&quot; cover = 2400×3600 px (300 DPI print class) · no watermark · no upload
        </p>
      </div>
    </div>
  );

  // Scroll the inner scroll container (ContentPageShell uses overflow-y-auto) to top
  const scrollContainerToTop = useCallback(() => {
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  // Enter the full-screen studio dashboard (state-only — no URL manipulation)
  const enterTool = useCallback(() => {
    setView('tool');
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // Back to marketing overview (state-only — no URL manipulation)
  const exitTool = useCallback(() => {
    setView('marketing');
    scrollContainerToTop();
  }, [scrollContainerToTop]);

  // ── JSX ───────────────────────────────────────────────────────────────────

  return (
    <ContentPageShell>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />

      <div
        className="flex flex-col"
        style={
          view === 'tool' && toolH
            ? { height: toolH }
            : { minHeight: '100dvh' }
        }
      >
        {view === 'marketing' && (
        <>
        {/* SECTION 1.5: HEADER (Blueprint Bench) */}
        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h1 className="text-2xl font-bold leading-[1.15] tracking-tight text-foreground sm:text-3xl sm:mb-1.5">
                    Book Cover &amp; Label Designer — QR + Barcode Studio
                  </h1>
                </div>
                <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                  Upload any design — Figma or Canva export, artwork, even a full book PDF (pick any
                  page) — then add QR codes, 100+ barcode types, {FONTS.length} premium fonts,
                  {` ${SHAPE_OPTIONS.length}`} shapes, {ICON_COUNT} icons, one-tap components and
                  TRUE full-wrap cover templates (front + spine + back). Start from a template or
                  blank canvas, download hi-res. 100% in your browser.
                </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span>
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  </span>
                  100% on-device
                </span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        {/* Open Studio CTA — enters the full-screen dashboard (state-only, clean URLs) */}
        <section className="qre-grid">
          <div className="px-4 pb-5 pt-1 sm:px-6 sm:pb-6 lg:px-8 xl:px-12 2xl:px-16">
            <button
              onClick={enterTool}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" /> Open Studio — start designing
            </button>
          </div>
        </section>
        </>
        )}

        {/* TOOL VIEW — 3-split studio app-frame (fits the viewport, zero page
            scroll on desktop and mobile): LEFT vertical rail with every
            section button stacked top-to-bottom (never horizontal), a settings
            panel that opens right BESIDE the rail when a button is tapped, and
            the CENTER premium stage with floating back / undo / redo controls
            and status chips. The sr-only H1 keeps the document outline
            identical for crawlers. */}
        {view === 'tool' && (
        <section id="tool" className="relative flex h-full min-h-0 flex-row overflow-hidden bg-background">
          <h1 className="sr-only">Book Cover &amp; Label Designer — QR + Barcode Studio</h1>

          {/* ── LEFT RAIL — every section button stacked vertically, one
              column: Templates · Canvas · Background · QR code · Barcode ·
              Text · Icons · Images · Project | Layer · Layers · Export.
              Tapping a button opens its settings beside the rail; tapping it
              again closes it. Rail scrolls vertically on short screens. ── */}
          <nav className="custom-scrollbar relative z-40 flex w-[72px] shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-border bg-background py-1.5 sm:w-[84px]" aria-label="Studio sections">
            <div role="tablist" aria-label="Studio sections" className="flex min-h-0 flex-col items-stretch gap-0.5 px-1 sm:px-1.5">
              {ALL_PANELS.map((t, i) => (
                <Fragment key={t.id}>
                  {t.group === 'edit' && i === INSERT_TABS.length && (
                    <div aria-hidden="true" className="mx-auto my-1.5 h-px w-7 shrink-0 bg-border sm:w-8" />
                  )}
                  <button
                    type="button"
                    role="tab"
                    id={`bar-${t.id}`}
                    aria-selected={activePanel === t.id}
                    aria-controls={`panel-${t.id}`}
                    onClick={() => togglePanel(t.id)}
                    title={t.title}
                    className={`inline-flex h-[52px] w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 transition-colors active:scale-[0.97] ${
                      activePanel === t.id
                        ? t.id === 'export'
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-primary/10 text-primary'
                        : t.id === 'export'
                          ? 'text-primary hover:bg-primary/10'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <t.icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="w-full truncate text-center text-[8px] font-semibold leading-none tracking-tight sm:text-[8.5px]">{t.label}</span>
                  </button>
                </Fragment>
              ))}
            </div>
          </nav>


          {/* ── STAGE — premium preview workspace (full-bleed, no top toolbar).
              Soft neutral gradient backdrop, faint dot-grid texture, ambient
              accent glow and a subtle vignette; the artboard floats as a
              rounded card with a layered soft shadow, floating back/undo/redo
              buttons + status chips, and a clean empty-state. The drawer
              overlays this area (never resizes it), so the canvas fit never
              jumps when a panel opens. ── */}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-gradient-to-b from-muted/50 via-background to-muted/40">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(circle at 1px 1px, var(--border) 1px, transparent 0)',
                backgroundSize: '22px 22px',
                opacity: 0.55,
                maskImage: 'radial-gradient(90% 80% at 50% 45%, black 35%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(90% 80% at 50% 45%, black 35%, transparent 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: 'radial-gradient(closest-side, color-mix(in oklab, var(--primary) 9%, transparent), transparent)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'radial-gradient(120% 110% at 50% 50%, transparent 62%, color-mix(in oklab, black 6%, transparent) 100%)' }}
            />

            {/* floating controls — back button + status chips (top-left),
                undo / redo (top-right). Icon-only, clean, always reachable. */}
            <div className="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[calc(100%-5.5rem)] flex-wrap items-center gap-1.5 sm:left-4 sm:top-4">
              <button
                type="button"
                onClick={exitTool}
                aria-label="Back"
                title="Back"
                className="pointer-events-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 py-1 font-mono text-[10px] leading-none text-muted-foreground shadow-sm backdrop-blur">
                <Square className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">
                  {doc.width}×{doc.height} px{(doc.spineW ?? 0) > 0 ? ' · full wrap' : ''}{currentPreset ? ` · ${currentPreset.label}` : ''}
                </span>
              </span>
              <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 py-1 font-mono text-[10px] leading-none text-muted-foreground shadow-sm backdrop-blur">
                <Layers className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">{doc.layers.length} {doc.layers.length === 1 ? 'layer' : 'layers'}</span>
              </span>
            </div>
            <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-1.5 sm:right-4 sm:top-4">
              <button
                type="button"
                onClick={undo}
                disabled={!histInfo.canUndo}
                aria-label="Undo last change"
                title="Undo (Ctrl+Z)"
                className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={!histInfo.canRedo}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
                className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-3 pt-12 sm:p-5 sm:pt-12">
              <div
                ref={stageWrapRef}
                className="relative flex min-h-[220px] w-full flex-1 items-center justify-center"
              >
                {/* canvas box — exact display size, so every overlay anchors to the art */}
                <div className="relative" style={{ width: disp.w, height: disp.h }}>
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label="Design canvas — click to select, drag to move, corners resize, top handle rotates, double-click text to edit it in place"
                    className="rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.08),0_24px_56px_-16px_rgba(0,0,0,0.30)] ring-1 ring-black/10 dark:ring-white/10"
                    style={{ touchAction: 'none' }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endGesture}
                    onPointerCancel={endGesture}
                    onDoubleClick={onCanvasDoubleClick}
                  />
                  {/* full-wrap guides — BACK | SPINE | FRONT fold lines + zone
                      chips. Screen-only: never rendered in exports. */}
                  {(doc.spineW ?? 0) > 0 && (() => {
                    const s = disp.s;
                    const sp = doc.spineW ?? 0;
                    const backW = (doc.width - sp) / 2;
                    return (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
                        <div className="absolute inset-y-0 bg-amber-400/10" style={{ left: backW * s, width: sp * s }} />
                        <div className="absolute inset-y-0 border-l-2 border-dashed border-amber-500/80" style={{ left: backW * s }} />
                        <div className="absolute inset-y-0 border-l-2 border-dashed border-amber-500/80" style={{ left: (backW + sp) * s }} />
                        <div className="absolute top-1.5 flex w-full justify-between px-2 font-mono text-[9px] font-bold tracking-widest text-amber-600 dark:text-amber-400">
                          <span>BACK</span>
                          <span>SPINE</span>
                          <span>FRONT</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* clean empty-state — only on a blank canvas */}
                  {doc.layers.length === 0 && !doc.bgImageSrc && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
                      <div className="max-w-[240px] rounded-xl border border-border/70 bg-background/80 px-5 py-4 text-center shadow-sm backdrop-blur-sm">
                        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-muted-foreground">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <p className="text-[12px] font-bold text-foreground">Empty canvas</p>
                        <p className="mt-1 font-mono text-[10px] leading-relaxed text-muted-foreground">
                          tap Templates, Canvas, Background or Resources in the side rail
                        </p>
                      </div>
                    </div>
                  )}

                  {/* direct text editor — double-click a text layer and type
                      right on the design; the box mirrors the live font, size,
                      color and rotation, and commits as ONE undo step on blur */}
                  {editingLayer && (() => {
                    const s = disp.s;
                    const hDoc = measureTextLayout(editingLayer).height;
                    return (
                      <textarea
                        key={editingLayer.id}
                        autoFocus
                        value={editingLayer.text}
                        onChange={(e) => updateLayer(editingLayer.id, { text: e.target.value, name: e.target.value.slice(0, 24) || 'Text' }, false)}
                        onBlur={() => { commit(); setEditingTextId(null); }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            commit();
                            setEditingTextId(null);
                          }
                          e.stopPropagation();
                        }}
                        aria-label="Edit text directly on the design"
                        className="absolute z-20 resize-none overflow-hidden rounded-md border-2 border-dashed border-emerald-500 bg-white/10 p-0 shadow-lg outline-none"
                        style={{
                          left: (editingLayer.x - editingLayer.w / 2) * s,
                          top: (editingLayer.y - hDoc / 2) * s,
                          width: editingLayer.w * s,
                          height: hDoc * s,
                          transform: `rotate(${editingLayer.rotation}deg)`,
                          transformOrigin: 'center center',
                          font: `${editingLayer.italic ? 'italic ' : ''}${editingLayer.weight} ${Math.max(8, editingLayer.size * s)}px "${editingLayer.font}", sans-serif`,
                          letterSpacing: `${editingLayer.letterSpacing * s}px`,
                          lineHeight: `${editingLayer.size * editingLayer.lineHeight * s}px`,
                          color: editingLayer.color,
                          textAlign: editingLayer.align,
                          caretColor: '#10b981',
                        }}
                      />
                    );
                  })()}

                </div>
              </div>
                  {/* quick-edit bar — sits UNDER the preview (never covers
                      the art): edit the text / QR / barcode data inline, then
                      duplicate, stack, lock or delete without leaving the
                      canvas. Wraps on small screens. */}
                  {selected && !editingLayer && (() => {
                    const sel = selected;
                    const iconBtn =
                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95';
                    return (
                      <div className="relative z-20 -mt-1 flex w-full justify-center pb-1.5">
                        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-border/70 bg-background/95 px-2 py-1.5 shadow-lg backdrop-blur">
                          {sel.type === 'text' && (
                            <Input
                              value={sel.text}
                              onChange={(e) => updateSelLive({ text: e.target.value, name: e.target.value.slice(0, 24) || 'Text' })}
                              onBlur={commit}
                              onKeyDown={(e) => e.stopPropagation()}
                              aria-label="Selected text — edit inline"
                              placeholder="Text"
                              className="h-8 w-36 shrink rounded-full border-none bg-muted/40 text-[12px] shadow-none focus-visible:ring-1 sm:w-44"
                            />
                          )}
                          {(sel.type === 'qrcode' || sel.type === 'barcode') && (
                            <Input
                              value={sel.data}
                              onChange={(e) => updateSelLive({ data: e.target.value })}
                              onBlur={commit}
                              onKeyDown={(e) => e.stopPropagation()}
                              aria-label="Selected code data — edit inline"
                              placeholder="Data"
                              className="h-8 w-32 shrink rounded-full border-none bg-muted/40 font-mono text-[12px] shadow-none focus-visible:ring-1 sm:w-40"
                            />
                          )}
                          <button type="button" onClick={() => setActivePanel('layer')} aria-label="Layer settings" title="Layer settings" className={iconBtn}>
                            <Settings2 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => duplicateLayer(sel.id)} aria-label="Duplicate layer" title="Duplicate" className={iconBtn}>
                            <Copy className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => reorderLayer(sel.id, 1)} aria-label="Bring forward" title="Bring forward" className={iconBtn}>
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => reorderLayer(sel.id, -1)} aria-label="Send backward" title="Send back" className={iconBtn}>
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSelCommon({ locked: !sel.locked })}
                            aria-label={sel.locked ? 'Unlock layer' : 'Lock layer'}
                            title={sel.locked ? 'Unlock' : 'Lock'}
                            className={iconBtn}
                          >
                            <Lock className={`h-4 w-4 ${sel.locked ? 'text-primary' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLayer(sel.id)}
                            aria-label="Delete layer"
                            title="Delete"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 active:scale-95"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}

            </div>
          </div>

          {/* ── SETTINGS PANEL — opens on the OPPOSITE side (right of the
              stage, rail stays left: rail | stage | settings). ONE panel at a
              time; the active body alone is mounted, and form state lives in
              React state, so switching panels never loses input values. On
              small screens the panel slides over the stage from the right; on
              desktop it is a real column so the stage re-fits around it. ── */}
          <aside
            inert={!activePanel || undefined}
            aria-hidden={!activePanel || undefined}
            className={`absolute inset-y-0 left-[64px] right-0 z-30 flex flex-col overflow-hidden border-l border-border bg-card shadow-[-8px_0_32px_-16px_rgba(0,0,0,0.25)] transition-[transform,opacity] duration-300 ease-out sm:left-[84px] md:static md:z-auto md:w-[340px] md:shrink-0 md:shadow-none ${
              activePanel ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0 md:hidden'
            }`}
          >
            {/* panel header — section icon + title + close (clean, no meta) */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-3 pb-2 pt-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                {activePanelDef && <activePanelDef.icon className="h-4 w-4 shrink-0 text-primary" />}
                <span className="min-w-0 truncate text-[11px] font-bold uppercase tracking-wider text-foreground">
                  {activePanelDef?.title ?? ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Close panel"
                title="Close panel (Esc)"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 sm:h-8 sm:w-8"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* scrollable panel body — thin custom scrollbar, contained */}
            <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {ALL_PANELS.map((t) => activePanel === t.id ? (
                <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`bar-${t.id}`} tabIndex={-1} className="min-w-0 p-3 sm:p-4">
                  {t.group === 'insert' ? (
                    insertSectionBody(t.id as InsertTabId, 'd')
                  ) : (
                    <>
                      {t.id === 'layer' && layerPanelBody('d')}
                      {t.id === 'layers' && layersPanelBody()}
                      {t.id === 'export' && exportPanelBody()}
                    </>
                  )}
                </div>
              ) : null)}
            </div>
          </aside>

        </section>
        )}
        {/* MARKETING SECTIONS — landing view only, followed by the site footer */}
        {view === 'marketing' && (
        <>
        {/* SECTION 3: FEATURES — unified "Why Choose Us" rows (ToolLanding kit) */}
        <FeatureList
          title="Everything you need to finish a design with QR + barcode"
          features={FEATURES.map((f) => ({ icon: f.icon, title: f.title, desc: f.desc }))}
          band="light"
        />

        {/* SECTION 4: HOW IT WORKS — unified numbered user-guide steps (ToolLanding kit) */}
        <HowItWorksSteps
          title="From upload to print-ready in three steps"
          steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
          band="muted"
        />

        {/* SECTION 5: USE CASES — unified rows (ToolLanding kit) */}
        <UseCaseList
          title="Built for repeated, real-world use"
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />

        {/* MORE TOOLS — unified family grid (ToolLanding kit) */}
        <RelatedToolGrid
          title="More Free Image Tools"
          tools={DEFAULT_RELATED_TOOLS.map((t) => ({ href: t.href, label: t.name, icon: t.icon, subtitle: t.desc }))}
          currentHref={pathname}
          family="Image Tools"
        />

        {/* SECTION 6: FAQ — unified "Frequently Asked Questions" (ToolLanding kit) */}
        <ToolFaq
          title="Frequently Asked Questions"
          faqs={FAQS}
          band="light"
        />

        {/* SECTION 7: RELATED TOOLS */}
        <section className="qre-grid" id="more-tools">
          <div className="px-4 pb-14 pt-2 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              <Sparkles className="h-3 w-3" /> More free tools
            </div>
            <h2 className="mb-6 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Pairs well with the rest of QREndless</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {RELATED.map((r) => (
                <a
                  key={r.href}
                  href={r.href}
                  className="group rounded-xl border border-border bg-card p-5 transition-colors hover:bg-muted/40"
                >
                  <r.icon className="mb-3 h-5 w-5 text-foreground" />
                  <div className="mb-0.5 text-sm font-bold text-foreground group-hover:text-primary">{r.name}</div>
                  <div className="text-[12px] text-muted-foreground">{r.desc}</div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* SITE FOOTER — standard site-wide footer (same as every other tool) */}
        <PremiumFooter />
        </>
        )}
      </div>
    </ContentPageShell>
  );
}
