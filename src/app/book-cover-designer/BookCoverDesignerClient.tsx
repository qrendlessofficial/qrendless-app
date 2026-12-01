'use client';

/**
 * BookCoverDesignerClient — Book Cover & Label Designer with QR + Barcode.
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% browser-based design studio in an app-frame layout: a premium CENTER
 * preview stage (dot-grid backdrop, floating status chips, layered canvas
 * card, clean empty-state) flanked on desktop by two sidebars — Insert &
 * setup on the left, Edit & export on the right. Each sidebar shows ONE
 * section at a time, switched by a compact icon+label tab bar pinned to the
 * BOTTOM edge of the sidebar, and collapses to a slim rail. On mobile (< lg)
 * the same panels become bottom drawers opened from a bottom tab bar.
 *
 * Everything runs on-device: HTML5 Canvas + local libraries only. Fonts load
 * from Google Fonts in the browser (75+ premium families with bold / italic /
 * underline / strikethrough / curve support). QR output reuses the exact
 * `qrcode` engine that powers src/lib/qr-generator.ts (import-only) and every
 * barcode type renders through bwip-js (import-only) — neither engine is
 * modified by this file.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import ContentPageShell from '@/components/shared/ContentPageShell';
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
  barcodeSample,
  barcodeTypeHint,
  barcodeTypeLabel,
  createAssets,
  defaultDoc,
  drawScene,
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
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  Redo2,
  RotateCw,
  Save,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
} from '@/components/shared/sprite-icons';

// Footer loads with the marketing view only (dynamic — keeps the tool bundle lean)
const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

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

/** Insert-panel section ids — the sidebar shows ONE section at a time. */
type InsertTabId =
  | 'templates'
  | 'size'
  | 'background'
  | 'qr'
  | 'barcode'
  | 'text-shapes'
  | 'icons'
  | 'images'
  | 'project';

/** Edit & export panel section ids. */
type EditTabId = 'layer' | 'layers' | 'export';

/**
 * Compact icon+label tabs pinned to the BOTTOM edge of each desktop sidebar.
 * Labels are short forms; the full section title renders as the body header
 * and as every tab's title tooltip, so no wording is lost.
 */
const INSERT_TABS: { id: InsertTabId; label: string; title: string; icon: typeof Type }[] = [
  { id: 'templates', label: 'Templates', title: 'Start — templates', icon: Sparkles },
  { id: 'size', label: 'Canvas', title: 'Canvas size & presets', icon: Square },
  { id: 'background', label: 'Background', title: 'Background & PDF', icon: ImagePlus },
  { id: 'qr', label: 'QR code', title: 'Add QR code', icon: QrCode },
  { id: 'barcode', label: 'Barcode', title: 'Add barcode', icon: BarcodeIcon },
  { id: 'text-shapes', label: 'Text', title: 'Add text & shapes', icon: Type },
  { id: 'icons', label: 'Icons', title: `Add icons — ${ICON_COUNT}`, icon: Sparkles },
  { id: 'images', label: 'Images', title: 'Add images', icon: ImagePlus },
  { id: 'project', label: 'Project', title: 'Project file', icon: Save },
];

/** Compact bottom tab bar sections for the Edit & export sidebar. */
const EDIT_TABS: { id: EditTabId; label: string; title: string; icon: typeof Type }[] = [
  { id: 'layer', label: 'Layer', title: 'Selected layer', icon: Settings2 },
  { id: 'layers', label: 'Layers', title: 'Layers', icon: Layers },
  { id: 'export', label: 'Export', title: 'Export', icon: Download },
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
    title: 'Shapes, icons & presets',
    desc: `22 shape styles (stars, hearts, arrows, polygons, rings, lines…), a built-in ${ICON_COUNT}-icon outline library with recolorable strokes, and 21 canvas presets — 1:1, 4:5, 2:3, 9:16, HD, 4K landscape and 4K portrait included.`,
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
    desc: `Insert QR codes, any barcode symbology, text layers (${FONTS.length} fonts with bold / italic / underline / curve), 22 shape styles and ${ICON_COUNT} outline icons. Drag to place, corners to resize, the top handle to rotate — fine-tune in the right panel.`,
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
    a: `Yes. Every text layer supports bold, italic, underline, strikethrough, letter spacing and a full curve slider that arcs the whole line around a circle — perfect for round labels and stickers. On top of rectangles and ellipses you get 22 shape styles (stars, hearts, arrows, polygons, lines, rings…) and a built-in library of ${ICON_COUNT} outline icons you can recolor and resize like any other layer.`,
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

  // Panel system.
  // • Mobile (< lg): the two panels are bottom drawers overlaying the stage;
  //   exactly ONE drawer is open at a time — tapping a tab opens it, tapping
  //   the active tab again / the X / Escape closes it.
  // • Desktop (lg+): the same two panels are real sidebars beside the stage,
  //   each showing ONE section at a time via a compact icon+label tab bar
  //   pinned to the BOTTOM edge of the sidebar; either sidebar can collapse
  //   to a slim rail for a full-bleed preview.
  const [activeDrawer, setActiveDrawer] = useState<'insert' | 'edit' | null>(null);
  const [insertTab, setInsertTab] = useState<InsertTabId>('templates');
  const [editTab, setEditTab] = useState<EditTabId>('layer');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  /** Tab behavior: open the tapped drawer, or close it if it is already open. */
  const toggleDrawer = useCallback((which: 'insert' | 'edit') => {
    setActiveDrawer((cur) => (cur === which ? null : which));
  }, []);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const assetsRef = useRef(createAssets());
  const pendingRef = useRef({
    qr: new Map<string, Promise<void>>(),
    barcode: new Map<string, Promise<void>>(),
    img: new Map<string, Promise<void>>(),
  });
  const errRef = useRef(new Map<string, string>()); // layer id → last render error
  const pdfBufRef = useRef<ArrayBuffer | null>(null); // last uploaded PDF (client-only)
  const bwipRef = useRef<{ toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void } | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const histRef = useRef<{ stack: string[]; idx: number }>({ stack: [], idx: -1 });

  const doc = docRef.current;
  const selected = selectedId
    ? doc.layers.find((l) => l.id === selectedId) ?? null
    : null;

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

  /** Reveal the edit drawer after inserting a layer (mobile thumb flow —
   *  replaces the old "scroll the edit panel into view" behavior). */
  const focusEditPanel = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setActiveDrawer('edit');
    }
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
    if (!activeDrawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDrawer]);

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
        if ((!cur || cur.key !== key) && !pendingRef.current.qr.has(l.id)) {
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
        if ((!cur || cur.key !== key) && !pendingRef.current.barcode.has(l.id)) {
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
          if (!assetsRef.current.images.has(im.src) && !pendingRef.current.img.has(im.src)) {
            const p = loadImage(im.src)
              .then((img) => {
                assetsRef.current.images.set(im.src, img);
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
      if (!assetsRef.current.images.has(d.bgImageSrc) && !pendingRef.current.img.has(d.bgImageSrc)) {
        const src = d.bgImageSrc;
        const p = loadImage(src)
          .then((img) => {
            assetsRef.current.images.set(src, img);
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
    (w: number, h: number) => {
      docRef.current.width = w;
      docRef.current.height = h;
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
  const digitalPresets = CANVAS_PRESETS.filter((p) => p.group === 'Digital & Social');
  // Current canvas preset label for the floating status chip on the stage.
  const currentPreset = CANVAS_PRESETS.find((p) => p.w === doc.width && p.h === doc.height) ?? null;

  // ── Panel section bodies (shared by the desktop sidebars AND the mobile
  //    bottom drawers) ──
  // Each sidebar / drawer mounts its own instance across breakpoints, so
  // form-control ids carry a scope suffix ('d' = desktop, 'm' = mobile) to
  // stay unique in the document. The JSX inside is unchanged from the former
  // accordion sections — only the always-stacked headers are gone on desktop.

  const insertSectionBody = (id: InsertTabId, scope: 'd' | 'm') => {
    switch (id) {
      case 'templates':
        return (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  title={t.blurb}
                  className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-left transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <span className="block text-[11px] font-semibold leading-tight">{t.label}</span>
                  <span className="block truncate font-mono text-[9px] text-muted-foreground">{t.blurb}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
              one click loads canvas + editable text, QR and barcode — undo anytime
            </p>
          </>
        );
      case 'size':
        return (
          <>
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">Print</div>
            <div className="flex flex-wrap gap-1.5">
              {printPresets.map((p) => {
                const active = doc.width === p.w && doc.height === p.h;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.w, p.h)}
                    className={`rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/40 text-foreground hover:bg-primary/10 hover:text-primary'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-wider text-foreground">
              Digital &amp; social — 1:1 · 4:5 · 2:3 · 9:16 · HD · 4K
            </div>
            <div className="flex flex-wrap gap-1.5">
              {digitalPresets.map((p) => {
                const active = doc.width === p.w && doc.height === p.h;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.w, p.h)}
                    className={`rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/40 text-foreground hover:bg-primary/10 hover:text-primary'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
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
                  bump();
                }}
                onBlur={commit}
                className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-1"
              />
              <span className="font-mono text-[11px] text-muted-foreground">{doc.bgColor}</span>
              {doc.bgImageSrc && (
                <Button size="sm" variant="outline" onClick={() => { docRef.current.bgImageSrc = null; commit(); bump(); }}>
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove image
                </Button>
              )}
            </div>
            <UploadDropzone
              accept="image/*,.pdf,application/pdf"
              onFiles={onBackgroundFiles}
              processing={bgBusy || pdfBusy}
              title="Upload your design as background"
              badges={['PNG', 'JPEG', 'WEBP', 'GIF', 'BMP', 'PDF']}
              ariaLabel="Upload background design or PDF"
            />
            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
              Figma / Canva / Photoshop exports and full PDF books — cover-fitted, processed locally, never uploaded
            </p>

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
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  click a page → background · “+ layer” → separate movable layer
                </p>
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
            <p className="font-mono text-[10px] leading-relaxed text-muted-foreground">
              {BARCODE_TYPE_COUNT} types · sample data auto-fills per type · invalid data shows a clear message
            </p>
          </div>
        );
      case 'text-shapes':
        return (
          <>
            <Button size="sm" className="mb-3 h-11 w-full sm:h-9" onClick={addText}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add text
            </Button>
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-foreground">
              {SHAPE_OPTIONS.length} shape styles
            </div>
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
            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
              text supports bold / italic / underline / strike / curve in the right panel
            </p>
          </>
        );
      case 'icons':
        return (
          <>
            {ICON_CATEGORIES.map((cat) => (
              <div key={cat} className="mb-2">
                <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  {cat}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {ICON_LIBRARY.filter((i) => i.cat === cat).map((ic) => (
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
            ))}
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              outline icons — recolor stroke or fill, resize like any layer
            </p>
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
            <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
              separated uploads — each file becomes its own movable layer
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
                  <div className="ml-auto flex gap-1">
                    {(['left', 'center', 'right'] as const).map((a) => {
                      const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                      return (
                        <Button key={a} size="sm" variant={selected.align === a ? 'default' : 'outline'} onClick={() => updateSelText({ align: a })} aria-label={`Align ${a}`} className="h-9 w-9 p-0">
                          <Icon className="h-3.5 w-3.5" />
                        </Button>
                      );
                    })}
                    <input type="color" aria-label="Text color" value={selected.color} onChange={(e) => updateSelText({ color: e.target.value })} className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-1" />
                  </div>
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
                  page) — then add QR codes, 100+ barcode types, {FONTS.length} premium fonts with
                  bold / italic / underline / curve, 22 shapes, {ICON_COUNT} icons and images.
                  Start from a template or blank canvas, download hi-res. 100% in your browser.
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

        {/* TOOL VIEW — full-bleed studio app-frame (fits the viewport, zero
            page scroll on desktop and mobile): TOP toolbar (Overview exit +
            size readout), CENTER premium preview stage, BOTTOM tab bar that
            opens the two former side columns as overlaying drawers (Insert &
            setup / Edit & export). The sr-only H1 keeps the document outline
            identical for crawlers; drawers overlay the stage and never push
            the layout. */}
        {view === 'tool' && (
        <section id="tool" className="relative flex h-full min-h-0 flex-col overflow-hidden bg-background">
          <h1 className="sr-only">Book Cover &amp; Label Designer — QR + Barcode Studio</h1>

          {/* ── TOP TOOLBAR — Overview exit + size readout; the far-right
              button hides/shows the bottom panel bar (full-bleed preview). ── */}
          <div className="relative z-40 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background px-2 sm:px-3">
            <div className="flex min-w-0 items-center gap-1">
              <button
                onClick={exitTool}
                title="Back to the tool overview"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2.5 text-[11px] font-bold text-foreground transition-colors hover:bg-muted sm:min-h-[34px] active:scale-95"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Overview</span>
              </button>
              <span className="hidden font-mono text-[10px] text-muted-foreground md:inline">
                {doc.width}×{doc.height} px · fit {disp.s.toFixed(2)}×
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {/* desktop: collapse either sidebar for a full-bleed preview */}
              <button
                type="button"
                onClick={() => setLeftOpen((v) => !v)}
                aria-pressed={leftOpen}
                aria-label={leftOpen ? 'Close insert panel' : 'Open insert panel'}
                title={leftOpen ? 'Close insert panel' : 'Open insert panel'}
                className="hidden min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 lg:inline-flex"
              >
                {leftOpen ? <PanelLeftClose className="h-4.5 w-4.5" /> : <PanelLeftOpen className="h-4.5 w-4.5" />}
              </button>
              <button
                type="button"
                onClick={() => setRightOpen((v) => !v)}
                aria-pressed={rightOpen}
                aria-label={rightOpen ? 'Close edit panel' : 'Open edit panel'}
                title={rightOpen ? 'Close edit panel' : 'Open edit panel'}
                className="hidden min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 lg:inline-flex"
              >
                {rightOpen ? <PanelLeftClose className="h-4.5 w-4.5 scale-x-[-1]" /> : <PanelLeftOpen className="h-4.5 w-4.5 scale-x-[-1]" />}
              </button>
            </div>
          </div>

          {/* ── MAIN ROW — desktop: [Insert sidebar | stage | Edit sidebar].
              Each sidebar shows ONE section at a time with a compact icon+label
              tab bar pinned to its bottom edge, and collapses to a slim rail.
              Mobile (< lg) keeps the bottom drawer + tab bar pattern below. ── */}
          <div className="flex min-h-0 min-w-0 flex-1">

          {/* ── LEFT SIDEBAR — Insert & setup (desktop): ONE section at a time,
              compact icon+label tab bar pinned at the sidebar's bottom edge. ── */}
          {leftOpen ? (
            <aside className="hidden w-[280px] shrink-0 flex-col overflow-hidden border-r border-border/60 bg-card/40 lg:flex" aria-label="Insert & setup">
              {/* sidebar header — panel title + live meta + collapse */}
              <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background/60 px-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Insert &amp; setup</span>
                  <span className="hidden truncate font-mono text-[9px] text-muted-foreground 2xl:inline">
                    {TEMPLATES.length} templates · {CANVAS_PRESETS.length} presets
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  aria-label="Close insert panel"
                  title="Close insert panel"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>
              {/* active section body — one section at a time */}
              <div className="custom-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-3">
                {INSERT_TABS.map((t) => insertTab === t.id ? (
                  <div key={t.id} role="tabpanel" id={`insert-panel-${t.id}`} aria-labelledby={`insert-tab-${t.id}`} tabIndex={-1}>
                    <div className="mb-3 flex items-center gap-1.5 border-b border-border/60 pb-2 text-[11px] font-bold uppercase tracking-wider text-foreground">
                      <t.icon className="h-3.5 w-3.5 shrink-0 text-primary" /> <span className="min-w-0 truncate">{t.title}</span>
                    </div>
                    <div className="space-y-1">
                      {insertSectionBody(t.id, 'd')}
                    </div>
                  </div>
                ) : null)}
              </div>
              {/* compact tab bar — pinned to the BOTTOM edge of the sidebar */}
              <nav className="shrink-0 border-t border-border/60 bg-background/80 p-1.5 backdrop-blur">
                <div role="tablist" aria-label="Insert sections" className="grid grid-cols-5 gap-1">
                  {INSERT_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      id={`insert-tab-${t.id}`}
                      aria-selected={insertTab === t.id}
                      aria-controls={`insert-panel-${t.id}`}
                      onClick={() => setInsertTab(t.id)}
                      title={t.title}
                      className={`flex h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-0.5 transition-colors active:scale-[0.97] ${
                        insertTab === t.id
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <t.icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="w-full truncate text-center text-[8.5px] font-semibold leading-none">{t.label}</span>
                    </button>
                  ))}
                </div>
              </nav>
            </aside>
          ) : (
            <aside className="hidden w-10 shrink-0 flex-col items-center overflow-hidden border-r border-border/60 bg-card/40 py-2 lg:flex" aria-label="Insert & setup (collapsed)">
              <button
                type="button"
                onClick={() => setLeftOpen(true)}
                aria-label="Open insert panel"
                title="Open insert panel"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
              <span className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground [writing-mode:vertical-rl]">Insert &amp; setup</span>
            </aside>
          )}

          {/* ── STAGE — premium preview workspace. Soft neutral gradient
              backdrop, faint dot-grid texture, ambient accent glow and a
              subtle vignette; the artboard floats as a rounded card with a
              layered soft shadow, floating status chips (size / layers) and a
              clean empty-state. Mobile drawers overlay this area (never resize
              it), so the canvas fit never jumps when panels open. ── */}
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

            {/* floating status chips — canvas size / type + layer count */}
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 sm:left-4 sm:top-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 py-1 font-mono text-[10px] leading-none text-muted-foreground shadow-sm backdrop-blur">
                <Square className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">{doc.width}×{doc.height} px{currentPreset ? ` · ${currentPreset.label}` : ' · custom'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 py-1 font-mono text-[10px] leading-none text-muted-foreground shadow-sm backdrop-blur">
                <Layers className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">{doc.layers.length} {doc.layers.length === 1 ? 'layer' : 'layers'}</span>
              </span>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-3 pt-12 sm:p-5 sm:pt-12">
              <div
                ref={stageWrapRef}
                className="relative flex min-h-[220px] w-full flex-1 items-center justify-center"
              >
                <canvas
                  ref={canvasRef}
                  role="img"
                  aria-label="Design canvas — click to select layers, drag to move, corners resize, top handle rotates"
                  className="rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.08),0_24px_56px_-16px_rgba(0,0,0,0.30)] ring-1 ring-black/10 dark:ring-white/10"
                  style={{ touchAction: 'none' }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={endGesture}
                  onPointerCancel={endGesture}
                />
                {/* clean empty-state — only on a blank canvas */}
                {doc.layers.length === 0 && !doc.bgImageSrc && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
                    <div className="max-w-[260px] rounded-xl border border-border/70 bg-background/80 px-5 py-4 text-center shadow-sm backdrop-blur-sm">
                      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-muted-foreground">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <p className="text-[12px] font-bold text-foreground">Empty canvas</p>
                      <p className="mt-1 font-mono text-[10px] leading-relaxed text-muted-foreground">
                        pick a template or add QR, barcode, text &amp; images from the left panel
                      </p>
                    </div>
                  </div>
                )}
              </div>
              {/* hint — floating muted pill under the artboard */}
              <div className="relative shrink-0">
                <span className="inline-flex max-w-full items-center justify-center rounded-full border border-border/70 bg-background/80 px-3.5 py-1.5 text-center font-mono text-[10px] leading-relaxed text-muted-foreground shadow-sm backdrop-blur">
                  click to select · drag to move · corners resize · top handle rotates · arrow keys nudge · Del removes
                </span>
              </div>
            </div>
          </div>

          {/* ── RIGHT SIDEBAR — Edit & export (desktop): undo/redo pinned in the
              header, ONE section (layer / layers / export) at a time with a
              compact icon+label tab bar pinned at the sidebar's bottom edge. ── */}
          {rightOpen ? (
            <aside className="hidden w-[304px] shrink-0 flex-col overflow-hidden border-l border-border/60 bg-card/40 lg:flex" aria-label="Edit & export">
              {/* sidebar header — panel title + live meta + collapse, with the
                  undo / redo pair pinned underneath (never scrolls away) */}
              <div className="shrink-0 border-b border-border/60 bg-background/60 px-3 pb-2 pt-2">
                <div className="flex h-7 items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Edit &amp; export</span>
                    <span className="hidden truncate font-mono text-[9px] text-muted-foreground xl:inline">
                      {selected ? `selected: ${selected.type}` : `${doc.layers.length} layers`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRightOpen(false)}
                    aria-label="Close edit panel"
                    title="Close edit panel"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                  >
                    <PanelLeftClose className="h-4 w-4 scale-x-[-1]" />
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <Button variant="outline" size="sm" className="h-9 flex-1" onClick={undo} disabled={!histInfo.canUndo} aria-label="Undo last change" title="Undo (Ctrl+Z)">
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </Button>
                  <Button variant="outline" size="sm" className="h-9 flex-1" onClick={redo} disabled={!histInfo.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                    <Redo2 className="h-3.5 w-3.5" /> Redo
                  </Button>
                </div>
              </div>
              {/* active section body — one section at a time */}
              <div className="custom-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-3">
                {EDIT_TABS.map((t) => editTab === t.id ? (
                  <div key={t.id} role="tabpanel" id={`edit-panel-${t.id}`} aria-labelledby={`edit-tab-${t.id}`} tabIndex={-1}>
                    <div className="mb-3 flex items-center gap-1.5 border-b border-border/60 pb-2 text-[11px] font-bold uppercase tracking-wider text-foreground">
                      <t.icon className="h-3.5 w-3.5 shrink-0 text-primary" /> <span className="min-w-0 truncate">{t.title}</span>
                    </div>
                    {t.id === 'layer' && layerPanelBody('d')}
                    {t.id === 'layers' && layersPanelBody()}
                    {t.id === 'export' && exportPanelBody()}
                  </div>
                ) : null)}
              </div>
              {/* compact tab bar — pinned to the BOTTOM edge of the sidebar */}
              <nav className="shrink-0 border-t border-border/60 bg-background/80 p-1.5 backdrop-blur">
                <div role="tablist" aria-label="Edit sections" className="grid grid-cols-3 gap-1">
                  {EDIT_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      id={`edit-tab-${t.id}`}
                      aria-selected={editTab === t.id}
                      aria-controls={`edit-panel-${t.id}`}
                      onClick={() => setEditTab(t.id)}
                      title={t.title}
                      className={`flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-md px-1 transition-colors active:scale-[0.97] ${
                        editTab === t.id
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <t.icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate text-[11px] font-semibold">{t.label}</span>
                    </button>
                  ))}
                </div>
              </nav>
            </aside>
          ) : (
            <aside className="hidden w-10 shrink-0 flex-col items-center overflow-hidden border-l border-border/60 bg-card/40 py-2 lg:flex" aria-label="Edit & export (collapsed)">
              <button
                type="button"
                onClick={() => setRightOpen(true)}
                aria-label="Open edit panel"
                title="Open edit panel"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              >
                <PanelLeftOpen className="h-4 w-4 scale-x-[-1]" />
              </button>
              <span className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground [writing-mode:vertical-rl]">Edit &amp; export</span>
            </aside>
          )}
          </div>

          {/* ── BOTTOM DRAWER (mobile < lg) — slides up over the stage; one
              panel at a time, opened from the bottom tab bar. Both panel bodies
              stay mounted (accordion / PDF / selection state survives
              open-close cycles); the inactive body is hidden + inert and the
              whole drawer is inert while closed. ── */}
          <motion.div
            initial={false}
            animate={{ y: activeDrawer ? '0%' : '110%', opacity: activeDrawer ? 1 : 0 }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            inert={!activeDrawer || undefined}
            aria-hidden={!activeDrawer || undefined}
            className={`absolute inset-x-0 bottom-14 z-30 flex max-h-[86%] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-card/95 shadow-[0_-16px_48px_-12px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden ${activeDrawer ? '' : 'pointer-events-none'}`}
          >
            {/* drag-handle visual */}
            <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />

            {/* drawer header — title + live meta + close */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-3 pb-2 pt-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {activeDrawer === 'edit' ? 'Edit & export' : 'Insert & setup'}
                </span>
                <span className="min-w-0 truncate font-mono text-[9px] text-muted-foreground">
                  {activeDrawer === 'edit'
                    ? selected
                      ? `selected: ${selected.type}`
                      : 'nothing selected'
                    : `${TEMPLATES.length} templates · ${CANVAS_PRESETS.length} presets`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Close panel"
                title="Close panel (Esc)"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 sm:h-8 sm:w-8"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* undo / redo — pinned at the top of Edit & export so it never
                scrolls away (kept from the old right column header). */}
            {activeDrawer === 'edit' && (
              <div className="flex shrink-0 items-center gap-2 border-b border-border/60 px-3 py-2 sm:px-4">
                <Button variant="outline" size="sm" className="h-11 flex-1 sm:h-9" onClick={undo} disabled={!histInfo.canUndo} aria-label="Undo last change" title="Undo (Ctrl+Z)">
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </Button>
                <Button variant="outline" size="sm" className="h-11 flex-1 sm:h-9" onClick={redo} disabled={!histInfo.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                  <Redo2 className="h-3.5 w-3.5" /> Redo
                </Button>
              </div>
            )}

            {/* scrollable drawer body — thin custom scrollbar, contained */}
            <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">

              {/* ── INSERT & SETUP body (former left column, content unchanged) ── */}
              <div className={`min-w-0 p-3 sm:p-4 ${activeDrawer === 'insert' ? '' : 'hidden'}`} inert={activeDrawer === 'insert' ? undefined : true}>
                <div className="space-y-3">
                    {/* Mobile keeps the familiar collapsible accordion; desktop
                        sidebars render the same bodies without the stack. */}
                    <Accordion type="multiple" defaultValue={['templates']} className="w-full">
                      {/* TEMPLATES */}
                      <AccordionItem value="templates" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Start — templates</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('templates', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* CANVAS SIZE */}
                      <AccordionItem value="size" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><Square className="h-3.5 w-3.5" /> Canvas size &amp; presets</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('size', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* BACKGROUND */}
                      <AccordionItem value="background" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><ImagePlus className="h-3.5 w-3.5" /> Background &amp; PDF</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('background', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* ADD QR */}
                      <AccordionItem value="qr" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><QrCode className="h-3.5 w-3.5" /> Add QR code</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('qr', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* ADD BARCODE */}
                      <AccordionItem value="barcode" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><BarcodeIcon className="h-3.5 w-3.5" /> Add barcode</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('barcode', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* ADD TEXT & SHAPES */}
                      <AccordionItem value="text-shapes" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><Type className="h-3.5 w-3.5" /> Add text &amp; shapes</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('text-shapes', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* ADD ICONS */}
                      <AccordionItem value="icons" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Add icons — {ICON_COUNT}</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('icons', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* ADD IMAGES */}
                      <AccordionItem value="images" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><ImagePlus className="h-3.5 w-3.5" /> Add images</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('images', 'm')}
                        </AccordionContent>
                      </AccordionItem>

                      {/* PROJECT */}
                      <AccordionItem value="project" className="border-b-0">
                        <AccordionTrigger className="py-2 text-[11px] font-bold uppercase tracking-wider text-foreground hover:no-underline">
                          <span className="flex items-center gap-1.5"><Save className="h-3.5 w-3.5" /> Project file</span>
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          {insertSectionBody('project', 'm')}
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                </div>
              </div>

              {/* ── EDIT & EXPORT body (former right column, content unchanged;
                  undo/redo lives pinned in the drawer chrome above this body) ── */}
              <div className={`min-w-0 p-3 sm:p-4 ${activeDrawer === 'edit' ? '' : 'hidden'}`} inert={activeDrawer === 'edit' ? undefined : true}>
                <div className="space-y-3">
                    {/* Shared bodies — identical content, one source of truth. */}
                    {layerPanelBody('m')}

                    {layersPanelBody()}

                    {exportPanelBody()}
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── BOTTOM TAB BAR (mobile < lg) — docked panel switcher (thumb-
              friendly, 44px+ touch targets). Tapping the active tab closes its
              drawer; only one drawer can be open at a time. Desktop uses the
              sidebars above instead. ── */}
          <div className="relative z-40 flex h-14 shrink-0 items-stretch gap-1.5 border-t border-border bg-background px-2 sm:gap-2 sm:px-4 lg:hidden" role="group" aria-label="Studio panels">
            <button
              type="button"
              onClick={() => toggleDrawer('insert')}
              aria-pressed={activeDrawer === 'insert'}
              aria-label={activeDrawer === 'insert' ? 'Close insert panel' : 'Open insert panel'}
              title={activeDrawer === 'insert' ? 'Close insert panel' : 'Open insert panel'}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-[12px] font-bold transition-colors active:scale-[0.98] sm:text-[13px] ${
                activeDrawer === 'insert' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Insert &amp; setup</span>
            </button>
            <button
              type="button"
              onClick={() => toggleDrawer('edit')}
              aria-pressed={activeDrawer === 'edit'}
              aria-label={activeDrawer === 'edit' ? 'Close edit panel' : 'Open edit panel'}
              title={activeDrawer === 'edit' ? 'Close edit panel' : 'Open edit panel'}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-[12px] font-bold transition-colors active:scale-[0.98] sm:text-[13px] ${
                activeDrawer === 'edit' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Edit &amp; export</span>
            </button>
          </div>
        </section>
        )}

        {/* MARKETING SECTIONS — landing view only (footer restored on this page) */}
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

        <PremiumFooter />
        </>
        )}
      </div>
    </ContentPageShell>
  );
}
