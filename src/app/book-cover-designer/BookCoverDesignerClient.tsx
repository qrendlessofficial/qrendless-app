'use client';

/**
 * BookCoverDesignerClient — Book Cover & Label Designer with QR + Barcode.
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% browser-based design studio: upload any design export (Figma, Canva,
 * Photoshop, or any image), then add text (30+ fonts), shapes, image layers,
 * QR codes (reused engine: src/lib/qr-generator.ts — import only) and every
 * barcode type (reused engine: browser bwip-js — import only). Drag / resize /
 * rotate on canvas, reorder layers, then export hi-res PNG / JPEG / WebP / PDF.
 *
 * Nothing ever leaves the device: all rendering is HTML5 Canvas + local
 * libraries. This file does NOT modify any other tool or engine.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import UploadDropzone from '@/components/shared/UploadDropzone';
// QR engine: the `qrcode` package is the exact engine that powers
// src/lib/qr-generator.ts (QREndless's QR generator wraps it with the same
// options). Using it directly here keeps this page lightweight while
// producing identical QR output — and does not modify the QR tool engine.
import * as QRCodeMod from 'qrcode';
import { ensureFontsNow, FONTS, GOOGLE_FONTS_HREF } from './designer-fonts';
import {
  BARCODE_TYPE_OPTIONS,
  CANVAS_PRESETS,
  barcodeTypeHint,
  createAssets,
  defaultDoc,
  drawScene,
  effectiveHeight,
  hitTest,
  isMatrixBcid,
  layerCorners,
  makeBarcodeLayer,
  makeImageLayer,
  makeQrLayer,
  makeShapeLayer,
  makeTextLayer,
  measureTextLayout,
  uid,
  type BarcodeLayer,
  type DesignDoc,
  type ImageLayer,
  type Layer,
  type QrLayer,
  type ShapeLayer,
  type TextLayer,
} from './designer-engine';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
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
} from '@/components/shared/sprite-icons';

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

function collectFontSpecs(doc: DesignDoc): { font: string; weight: number }[] {
  const out = new Map<string, { font: string; weight: number }>();
  for (const l of doc.layers) {
    if (l.type === 'text') out.set(`${l.font}|${l.weight}`, { font: l.font, weight: l.weight });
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
};

type Gesture =
  | { mode: 'move'; id: string; start: Layer; startPtr: { x: number; y: number } }
  | { mode: 'resize'; id: string; start: Layer; corner: number; startPtr: { x: number; y: number } }
  | { mode: 'rotate'; id: string; start: Layer; startOffset: number };

// ─── Static marketing content ────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Palette,
    title: 'Design on top of any art',
    desc: 'Upload a Figma, Canva, or Photoshop export as the canvas background, then customize it further — reposition, restyle, redesign anything without leaving the browser.',
  },
  {
    icon: QrCode,
    title: 'Real QR engine built in',
    desc: 'QR codes are generated by the same battle-tested engine that powers the QREndless QR generator — ECC levels, colors, quiet zone. Scan-accurate, print-safe.',
  },
  {
    icon: BarcodeIcon,
    title: 'Every barcode type',
    desc: 'Code 128, Code 39/93, EAN-13/8, UPC-A/E, ISBN, ITF-14, ITF, Codabar, Pharmacode, GS1-128, QR, Data Matrix, PDF417 and Aztec — all rendered by the full bwip-js engine.',
  },
  {
    icon: Type,
    title: 'A-to-Z typography',
    desc: '30+ fonts across serif, sans, display, script and mono. Size, weight, color, alignment, letter spacing and line height — plus word-wrap that respects your text box.',
  },
  {
    icon: Download,
    title: 'Hi-res multi-format export',
    desc: 'Download PNG (transparent-ready), JPEG, WebP, or print-ready PDF at 1x–4x scale. A 6×9" cover exports at true 300 DPI.',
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
    desc: 'Drop in your book cover, label, or brand art as the background — PNG, JPEG, WebP, GIF, BMP. Or start from a blank preset: book covers, labels, business cards, posters.',
  },
  {
    icon: Settings2,
    title: '2. Add QR + barcode + text',
    desc: 'Insert QR codes, any barcode symbology, text layers, shapes and extra images. Drag to place, corners to resize, the top handle to rotate. Fine-tune everything in the Edit tab.',
  },
  {
    icon: Download,
    title: '3. Download hi-res',
    desc: 'Export as PNG, JPEG, WebP, or PDF at up to 4x scale. Save the project file too — reload it anytime to redesign or reuse for the next product run.',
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
    name: 'Posters & flyers',
    desc: 'Event posters, store flyers and table tents with scannable QR codes — export PNG for social and PDF for print.',
  },
];

const FAQS = [
  {
    q: 'Can I upload a design made in Figma or Canva?',
    a: 'Yes. Export your design from Figma or Canva as PNG, JPEG, or WebP and upload it here as the canvas background. It becomes the base layer — you can then add QR codes, barcodes, text, shapes and extra images on top, reposition anything, and download the finished artwork.',
  },
  {
    q: 'Are the QR codes and barcodes real and scannable?',
    a: 'Yes. QR codes come from the same engine that powers the QREndless QR generator, and barcodes are rendered by bwip-js — the industry-standard symbology library. Barcodes are drawn with their correct aspect ratio so they stay scannable, and exports at 2x–4x scale are print-safe.',
  },
  {
    q: 'Which barcode types are supported?',
    a: 'Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ISBN-13, ITF-14, Interleaved 2 of 5, Codabar, Pharmacode, GS1-128, QR Code, Data Matrix, PDF417 and Aztec — the full engine, not a subset.',
  },
  {
    q: 'Is my design uploaded to a server?',
    a: 'No. The tool is 100% browser-based. Your design, images and project files are processed locally with the HTML5 Canvas API and local JavaScript libraries. Nothing is transmitted, stored, or logged anywhere.',
  },
  {
    q: 'What formats can I download?',
    a: 'PNG (lossless, transparency-safe), JPEG (smallest for photos), WebP (modern compression), and print-ready PDF sized exactly to your canvas. Scale multipliers 1x–4x let a 6×9" book cover export at 1800×2700 px — true 300 DPI.',
  },
  {
    q: 'Can I save my work and redesign later?',
    a: 'Yes. Save the project as a .json file from the Export tab — it stores every layer, font choice, QR and barcode setting inside one portable file. Load it back anytime to tweak text, swap the barcode, or reuse the layout for your next product.',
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
  // Document model lives in a ref (fast per-frame updates during drags);
  // `tick` forces re-render/draw. History stores JSON snapshots.
  const docRef = useRef<DesignDoc>(defaultDoc());
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState('canvas');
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

  // Add-tab form state
  const [qrData, setQrData] = useState('https://qrendless.pro');
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrDark, setQrDark] = useState('#000000');
  const [qrLight, setQrLight] = useState('#ffffff');
  const [bcType, setBcType] = useState('code128');
  const [bcData, setBcData] = useState('QRENDESS-2026');
  const [bcShowText, setBcShowText] = useState(true);
  const [bcBarColor, setBcBarColor] = useState('#000000');
  const [bcTextColor, setBcTextColor] = useState('#000000');
  const [bcBarHeight, setBcBarHeight] = useState(60);

  // Export state
  const [fmt, setFmt] = useState<'png' | 'jpeg' | 'webp' | 'pdf'>('png');
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(92);

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const assetsRef = useRef(createAssets());
  const pendingRef = useRef({
    qr: new Map<string, Promise<void>>(),
    barcode: new Map<string, Promise<void>>(),
    img: new Map<string, Promise<void>>(),
  });
  const errRef = useRef(new Map<string, string>()); // layer id → last render error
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
    (layer: Layer, opts: { select?: boolean; switchTab?: boolean } = {}) => {
      docRef.current.layers.push(layer);
      commit();
      bump();
      if (opts.select !== false) setSelectedId(layer.id);
      if (opts.switchTab) setTab('edit');
      toast.success(`${layer.name} added`);
    },
    [bump, commit],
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
      canvas.setPointerCapture(e.pointerId);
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
          const meta = BARCODE_TYPE_OPTIONS.find((t) => t.bcid === b.bcid);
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
              barcolor: b.barColor,
              textcolor: b.textColor,
            };
            if (!isMatrixBcid(b.bcid)) opts.height = b.barHeight;
            bwipRef.current.toCanvas(c, opts);
            return c;
          })()
            .then((c) => {
              assetsRef.current.barcode.set(id, { key, canvas: c });
              errRef.current.delete(id);
            })
            .catch((err: unknown) => {
              const raw = err instanceof Error ? err.message : String(err ?? 'Render failed');
              errRef.current.set(
                id,
                `Invalid input for ${meta?.label ?? b.bcid}. ${meta?.hint ?? ''} ${raw}`.trim(),
              );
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

  // ── Display sizing (auto-fit) ─────────────────────────────────────────────

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const compute = () => {
      const d = docRef.current;
      const maxW = Math.max(140, el.clientWidth - 12);
      const maxH = window.innerWidth < 640 ? 330 : 520;
      const s = Math.min(maxW / d.width, maxH / d.height, 2);
      setDisp({ w: Math.round(d.width * s), h: Math.round(d.height * s), s });
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    window.addEventListener('resize', compute);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [tick]);

  // ── Selection overlay ─────────────────────────────────────────────────────

  const drawSelection = useCallback((ctx: CanvasRenderingContext2D, l: Layer, s: number) => {
    const corners = layerCorners(l).map((p) => ({ x: p.x * s, y: p.y * s }));
    ctx.save();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    for (const c of corners) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(c.x - 4.5, c.y - 4.5, 9, 9);
      ctx.strokeRect(c.x - 4.5, c.y - 4.5, 9, 9);
    }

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
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rh.x, rh.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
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
      const maxW0 = Math.max(140, wrap.clientWidth - 12);
      const maxH0 = window.innerWidth < 640 ? 330 : 520;
      const s0 = Math.min(maxW0 / d.width, maxH0 / d.height, 2);
      const w0 = Math.round(d.width * s0);
      const h0 = Math.round(d.height * s0);
      if (Math.abs(w0 - disp.w) > 1 || Math.abs(h0 - disp.h) > 1) {
        setDisp({ w: w0, h: h0, s: s0 });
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
  }, [tick, selectedId, disp, drawSelection]);

  // ── File handlers ─────────────────────────────────────────────────────────

  const onBackgroundFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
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
          setTab('edit');
        }
      } finally {
        setImagesBusy(false);
      }
    },
    [bump, commit],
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
      { switchTab: true },
    );
  };

  const addShape = (type: 'rect' | 'ellipse') => {
    const d = docRef.current;
    addLayer(
      makeShapeLayer(type, {
        x: Math.round(d.width / 2),
        y: Math.round(d.height / 2),
        w: Math.round(d.width * 0.35),
        h: Math.round(d.height * 0.2),
        fill: '#111111',
      }),
      { switchTab: true },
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
      { switchTab: true },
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
        data: bcData.trim() || 'QRENDESS-2026',
        showText: bcShowText,
        barColor: bcBarColor,
        textColor: bcTextColor,
        barHeight: bcBarHeight,
      }),
      { switchTab: true },
    );
  };

  // ── Export ────────────────────────────────────────────────────────────────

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
    c.width = Math.round(d.width * scale);
    c.height = Math.round(d.height * scale);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawScene(ctx, d, assetsRef.current, scale);
    return c;
  }, [flushForExport, scale]);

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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  }, [fmt, quality, renderExportCanvas]);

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

  const outW = Math.round(doc.width * scale);
  const outH = Math.round(doc.height * scale);
  const selectedError = selected ? errRef.current.get(selected.id) : undefined;
  const isTextSel = selected?.type === 'text';
  const isQrSel = selected?.type === 'qrcode';
  const isBarcodeSel = selected?.type === 'barcode';
  const isShapeSel = selected?.type === 'rect' || selected?.type === 'ellipse';
  const layersTopFirst = [...doc.layers].reverse();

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
    if (selected && (selected.type === 'rect' || selected.type === 'ellipse')) updateLayer(selected.id, patch);
  };
  const updateSelCommon = (patch: Partial<Layer>) => {
    if (selected) updateLayer(selected.id, patch);
  };

  const num = (v: string, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };

  // ── JSX ───────────────────────────────────────────────────────────────────

  return (
    <ContentPageShell>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />

      <div className="flex min-h-dvh flex-col">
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
                  Upload any design — Figma or Canva export, artwork, label art — then add QR codes,
                  barcodes, text and images. Customize everything and download hi-res in multiple
                  formats. 100% in your browser.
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

        {/* SECTION 2: STUDIO (equal-height two-column) */}
        <section className="qre-grid scroll-mt-14" id="studio">
          <div className="px-4 py-8 sm:px-6 sm:py-12 lg:px-8 xl:px-12 2xl:px-16">
            <div className="w-full">
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* ── LEFT: stage ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                      Stage
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={undo} disabled={!histInfo.canUndo} aria-label="Undo">
                        <Undo2 className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={redo} disabled={!histInfo.canRedo} aria-label="Redo">
                        <Redo2 className="h-4 w-4" />
                      </Button>
                      <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                        {doc.width}×{doc.height} px · fit {disp.s.toFixed(2)}×
                      </span>
                    </div>
                  </div>

                  <div
                    ref={stageWrapRef}
                    className="flex min-h-[320px] flex-1 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-2 sm:p-4"
                  >
                    <canvas
                      ref={canvasRef}
                      role="img"
                      aria-label="Design canvas — click to select layers, drag to move, corners resize, top handle rotates"
                      className="rounded-md shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/5"
                      style={{ touchAction: 'none' }}
                      onPointerDown={onPointerDown}
                      onPointerMove={onPointerMove}
                      onPointerUp={endGesture}
                      onPointerCancel={endGesture}
                    />
                  </div>
                  <div className="mt-2 text-center font-mono text-[10px] leading-relaxed text-muted-foreground">
                    click to select · drag to move · corners resize · top handle rotates · arrow keys nudge · Del removes
                  </div>
                </div>

                {/* ── RIGHT: controls ── */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <Tabs value={tab} onValueChange={(v) => setTab(v)} className="flex min-h-0 flex-1 flex-col gap-3">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="canvas" className="gap-1 text-[11px]"><Palette className="h-3.5 w-3.5" />Canvas</TabsTrigger>
                      <TabsTrigger value="add" className="gap-1 text-[11px]"><Plus className="h-3.5 w-3.5" />Add</TabsTrigger>
                      <TabsTrigger value="edit" className="gap-1 text-[11px]"><Settings2 className="h-3.5 w-3.5" />Edit</TabsTrigger>
                      <TabsTrigger value="export" className="gap-1 text-[11px]"><Download className="h-3.5 w-3.5" />Export</TabsTrigger>
                    </TabsList>

                    {/* ── CANVAS TAB ── */}
                    <TabsContent value="canvas" className="mt-0 max-h-[560px] space-y-5 overflow-y-auto pr-1">
                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          Canvas presets
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {CANVAS_PRESETS.map((p) => {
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
                            <Label htmlFor="bcw" className="text-[10px] font-semibold">Width px</Label>
                            <Input id="bcw" type="number" min={50} max={6000} value={customW} onChange={(e) => setCustomW(e.target.value)} />
                          </div>
                          <div className="flex-1">
                            <Label htmlFor="bch" className="text-[10px] font-semibold">Height px</Label>
                            <Input id="bch" type="number" min={50} max={6000} value={customH} onChange={(e) => setCustomH(e.target.value)} />
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => applyPreset(clamp(num(customW, 600), 50, 6000), clamp(num(customH, 900), 50, 6000))}
                          >
                            Apply
                          </Button>
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          Background
                        </div>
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
                          accept="image/*"
                          onFiles={onBackgroundFiles}
                          processing={bgBusy}
                          title="Upload your design as background"
                          badges={['PNG', 'JPEG', 'WEBP', 'GIF', 'BMP']}
                          ariaLabel="Upload background design"
                        />
                        <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                          Figma / Canva / Photoshop exports work — cover-fitted, processed locally, never uploaded
                        </p>
                      </div>

                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          Project file
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={saveProject}>
                            <Save className="mr-1.5 h-3.5 w-3.5" /> Save project
                          </Button>
                          <Button size="sm" variant="outline" onClick={resetDesign}>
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
                      </div>
                    </TabsContent>

                    {/* ── ADD TAB ── */}
                    <TabsContent value="add" className="mt-0 max-h-[560px] space-y-5 overflow-y-auto pr-1">
                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">Design images</div>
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
                      </div>

                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-foreground">Text &amp; shapes</div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={addText}><Type className="mr-1.5 h-3.5 w-3.5" /> Add text</Button>
                          <Button size="sm" variant="outline" onClick={() => addShape('rect')}><Square className="mr-1.5 h-3.5 w-3.5" /> Rectangle</Button>
                          <Button size="sm" variant="outline" onClick={() => addShape('ellipse')}><Circle className="mr-1.5 h-3.5 w-3.5" /> Ellipse</Button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border p-3">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          <QrCode className="h-3.5 w-3.5" /> Add QR code
                        </div>
                        <div className="space-y-2.5">
                          <div>
                            <Label htmlFor="qr-data" className="text-[10px] font-semibold">Data (URL, text, WiFi…)</Label>
                            <Input id="qr-data" value={qrData} onChange={(e) => setQrData(e.target.value)} placeholder="https://…" />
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
                          <Button size="sm" className="w-full" onClick={addQrFromForm}>
                            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add QR to design
                          </Button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border p-3">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          <BarcodeIcon className="h-3.5 w-3.5" /> Add barcode
                        </div>
                        <div className="space-y-2.5">
                          <div>
                            <Label className="text-[10px] font-semibold">Type</Label>
                            <Select value={bcType} onValueChange={(v) => setBcType(v)}>
                              <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                              <SelectContent className="max-h-72">
                                {BARCODE_TYPE_OPTIONS.map((t) => (
                                  <SelectItem key={t.bcid} value={t.bcid}>{t.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="mt-1 font-mono text-[10px] text-muted-foreground">{barcodeTypeHint(bcType)}</p>
                          </div>
                          <div>
                            <Label htmlFor="bc-data" className="text-[10px] font-semibold">Data to encode</Label>
                            <Input id="bc-data" value={bcData} onChange={(e) => setBcData(e.target.value)} />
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
                            <Label htmlFor="bc-showtext" className="text-[10px] font-semibold">Show text</Label>
                            <Switch id="bc-showtext" checked={bcShowText} onCheckedChange={setBcShowText} />
                          </div>
                          {!isMatrixBcid(bcType) && (
                            <div>
                              <Label htmlFor="bc-h" className="text-[10px] font-semibold">Bar height</Label>
                              <Input id="bc-h" type="number" min={20} max={200} value={bcBarHeight} onChange={(e) => setBcBarHeight(clamp(num(e.target.value, 60), 20, 200))} />
                            </div>
                          )}
                          <Button size="sm" className="w-full" onClick={addBarcodeFromForm} disabled={bwipFailed}>
                            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add barcode to design
                          </Button>
                          {bwipFailed && (
                            <p className="text-[11px] font-medium text-destructive">Barcode engine failed to load — check your connection and refresh.</p>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    {/* ── EDIT TAB ── */}
                    <TabsContent value="edit" className="mt-0 max-h-[560px] space-y-5 overflow-y-auto pr-1">
                      {!selected && (
                        <p className="rounded-lg border border-dashed border-border p-4 text-center text-[12px] text-muted-foreground">
                          Select a layer on the canvas (or below) to edit its properties.
                        </p>
                      )}

                      {selected && (
                        <div className="space-y-4">
                          <div className="rounded-lg border border-border p-3">
                            <div className="mb-2.5 flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">Transform</span>
                              <span className="font-mono text-[10px] text-muted-foreground">{TYPE_ICON[selected.type].name}</span>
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

                          {isTextSel && selected.type === 'text' && (
                            <div className="rounded-lg border border-border p-3">
                              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Text</div>
                              <div className="space-y-2.5">
                                <Textarea rows={2} value={selected.text} onChange={(e) => updateSelText({ text: e.target.value, name: e.target.value.slice(0, 24) || 'Text' })} />
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <Label className="text-[10px] font-semibold">Font</Label>
                                    <Select value={selected.font} onValueChange={(v) => updateSelText({ font: v })}>
                                      <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                                      <SelectContent className="max-h-72">
                                        {FONTS.map((f) => (
                                          <SelectItem key={f.name} value={f.name}>{f.category} · {f.name}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <Label className="text-[10px] font-semibold">Weight</Label>
                                    <Select value={String(selected.weight)} onValueChange={(v) => updateSelText({ weight: Number(v) })}>
                                      <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                                      <SelectContent>{[400, 500, 600, 700, 800, 900].map((w) => (
                                        <SelectItem key={w} value={String(w)}>{w}</SelectItem>
                                      ))}</SelectContent>
                                    </Select>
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
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex gap-1">
                                    {(['left', 'center', 'right'] as const).map((a) => {
                                      const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                                      return (
                                        <Button key={a} size="sm" variant={selected.align === a ? 'default' : 'outline'} onClick={() => updateSelText({ align: a })} aria-label={`Align ${a}`}>
                                          <Icon className="h-3.5 w-3.5" />
                                        </Button>
                                      );
                                    })}
                                  </div>
                                  <input type="color" aria-label="Text color" value={selected.color} onChange={(e) => updateSelText({ color: e.target.value })} className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-1" />
                                </div>
                              </div>
                            </div>
                          )}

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

                          {isBarcodeSel && selected.type === 'barcode' && (
                            <div className="rounded-lg border border-border p-3">
                              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Barcode</div>
                              <div className="space-y-2.5">
                                <div>
                                  <Label className="text-[10px] font-semibold">Type</Label>
                                  <Select value={selected.bcid} onValueChange={(v) => updateSelBarcode({ bcid: v })}>
                                    <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                                    <SelectContent className="max-h-72">
                                      {BARCODE_TYPE_OPTIONS.map((t) => (
                                        <SelectItem key={t.bcid} value={t.bcid}>{t.label}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">{barcodeTypeHint(selected.bcid)}</p>
                                </div>
                                <Input value={selected.data} onChange={(e) => updateSelBarcode({ data: e.target.value })} />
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
                                  <Label className="text-[10px] font-semibold">Show text</Label>
                                  <Switch checked={selected.showText} onCheckedChange={(v) => updateSelBarcode({ showText: v })} />
                                </div>
                                {!isMatrixBcid(selected.bcid) && (
                                  <div>
                                    <Label className="text-[10px] font-semibold">Bar height</Label>
                                    <Input type="number" min={20} max={200} value={selected.barHeight} onChange={(e) => updateSelBarcode({ barHeight: clamp(num(e.target.value, 60), 20, 200) })} />
                                  </div>
                                )}
                                {selectedError && <p className="text-[11px] font-medium text-destructive">{selectedError}</p>}
                              </div>
                            </div>
                          )}

                          {isShapeSel && (selected.type === 'rect' || selected.type === 'ellipse') && (
                            <div className="rounded-lg border border-border p-3">
                              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-foreground">Shape</div>
                              <div className="grid grid-cols-3 gap-2">
                                <div>
                                  <Label className="text-[10px] font-semibold">Fill</Label>
                                  <input type="color" aria-label="Shape fill" value={selected.fill === 'transparent' ? '#ffffff' : selected.fill} onChange={(e) => updateSelShape({ fill: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                                </div>
                                <div>
                                  <Label className="text-[10px] font-semibold">Stroke</Label>
                                  <input type="color" aria-label="Shape stroke" value={selected.stroke === 'transparent' ? '#111111' : selected.stroke} onChange={(e) => updateSelShape({ stroke: e.target.value })} className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent p-1" />
                                </div>
                                <div>
                                  <Label className="text-[10px] font-semibold">Width</Label>
                                  <Input type="number" min={0} max={40} value={selected.strokeWidth} onChange={(e) => updateSelShape({ strokeWidth: clamp(num(e.target.value, 0), 0, 40) })} />
                                </div>
                              </div>
                              {selected.type === 'rect' && (
                                <div className="mt-2.5">
                                  <Label className="text-[10px] font-semibold">Corner radius</Label>
                                  <Input type="number" min={0} max={200} value={selected.radius} onChange={(e) => updateSelShape({ radius: clamp(num(e.target.value, 0), 0, 200) })} />
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => duplicateLayer(selected.id)}><Copy className="mr-1.5 h-3.5 w-3.5" />Duplicate</Button>
                            <Button size="sm" variant="outline" onClick={() => updateSelCommon({ locked: !selected.locked })}>
                              <Lock className={`mr-1.5 h-3.5 w-3.5 ${selected.locked ? '' : 'opacity-40'}`} />{selected.locked ? 'Unlock' : 'Lock'}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => updateSelCommon({ visible: !selected.visible })}>
                              {selected.visible ? <Eye className="mr-1.5 h-3.5 w-3.5" /> : <EyeOff className="mr-1.5 h-3.5 w-3.5" />}{selected.visible ? 'Hide' : 'Show'}
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => deleteLayer(selected.id)}><Trash2 className="mr-1.5 h-3.5 w-3.5" />Delete</Button>
                          </div>
                        </div>
                      )}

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
                            <p className="py-3 text-center text-[12px] text-muted-foreground">No layers yet — add one from the Add tab.</p>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    {/* ── EXPORT TAB ── */}
                    <TabsContent value="export" className="mt-0 max-h-[560px] space-y-5 overflow-y-auto pr-1">
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px] font-semibold">Format</Label>
                            <Select value={fmt} onValueChange={(v) => setFmt(v as 'png' | 'jpeg' | 'webp' | 'pdf')}>
                              <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="png">PNG — lossless</SelectItem>
                                <SelectItem value="jpeg">JPEG — smallest</SelectItem>
                                <SelectItem value="webp">WebP — modern</SelectItem>
                                <SelectItem value="pdf">PDF — print-ready</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-[10px] font-semibold">Scale</Label>
                            <Select value={String(scale)} onValueChange={(v) => setScale(Number(v))}>
                              <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {[1, 2, 3, 4].map((s) => (
                                  <SelectItem key={s} value={String(s)}>{s}× — {Math.round(doc.width * s)}×{Math.round(doc.height * s)}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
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
                        </div>
                        <Button className="w-full" onClick={doExport} disabled={exporting}>
                          {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                          {exporting ? 'Rendering…' : `Download ${fmt.toUpperCase()}`}
                        </Button>
                        <Button variant="outline" className="w-full" onClick={doCopyPng} disabled={copying}>
                          {copying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Copy className="mr-2 h-4 w-4" />}
                          Copy PNG to clipboard
                        </Button>
                        <Button variant="outline" className="w-full" onClick={saveProject}>
                          <Save className="mr-2 h-4 w-4" /> Save project (.json)
                        </Button>
                      </div>
                      <p className="text-center font-mono text-[10px] text-muted-foreground">
                        4× on a 6×9&quot; cover = 2400×3600 px (300 DPI print class) · no watermark · no upload
                      </p>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: FEATURES */}
        <section className="qre-grid" id="features">
          <div className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Features</div>
            <h2 className="mb-6 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Everything you need to finish a design with QR + barcode
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-xl border border-border bg-card p-5">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60">
                    <f.icon className="h-4 w-4 text-foreground" />
                  </div>
                  <h3 className="mb-1 text-sm font-bold text-foreground">{f.title}</h3>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: HOW IT WORKS */}
        <section className="qre-grid" id="how-it-works">
          <div className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">How it works</div>
            <h2 className="mb-6 text-xl font-bold tracking-tight text-foreground sm:text-2xl">From upload to print-ready in three steps</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {HOW_IT_WORKS.map((s) => (
                <div key={s.title} className="rounded-xl border border-border bg-card p-5">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60">
                    <s.icon className="h-4 w-4 text-foreground" />
                  </div>
                  <h3 className="mb-1 text-sm font-bold text-foreground">{s.title}</h3>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: USE CASES */}
        <section className="qre-grid" id="use-cases">
          <div className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Use cases</div>
            <h2 className="mb-6 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Built for repeated, real-world use</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {USE_CASES.map((u) => (
                <div key={u.name} className="rounded-xl border border-border bg-card p-5">
                  <u.icon className="mb-3 h-5 w-5 text-foreground" />
                  <h3 className="mb-1 text-sm font-bold text-foreground">{u.name}</h3>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{u.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: FAQ */}
        <section className="qre-grid" id="faq">
          <div className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">FAQ</div>
            <h2 className="mb-6 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Frequently asked questions</h2>
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((f, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left text-sm font-semibold">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-[13px] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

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
      </div>
    </ContentPageShell>
  );
}
