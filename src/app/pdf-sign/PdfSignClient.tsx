'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { PenTool, Calendar, Check, X, ChevronLeft, ChevronRight, Loader2, Trash2, Upload, Image, Type, Shield, MousePointerClick, Settings2, FileDown, FileText, Globe, CheckCircle2, Download, RotateCw, ArrowLeft, ArrowRight, LucideIcon } from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: PenTool, title: 'Three Ways to Sign', desc: 'Type your name in italic script, draw it with a finger or mouse, or upload a photo of your signature. Place it anywhere on any page.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Calendar, title: 'Dates and Marks', desc: 'Stamp the date, drop check marks next to the right lines, and cross out what does not apply. Everything is flattened into the file on save.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your signature never leave your device. pdf-lib draws them into the file inside your browser. No uploads, no server, no copies.', color: 'from-primary to-primary' },
  { icon: MousePointerClick, title: 'Click to Place', desc: 'See a live page preview, click where the signature goes, and switch pages to sign more than one place. Remove any item before you apply.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.' },
  { icon: PenTool, title: '2. Make Your Signature', desc: 'Type your name, draw on the pad, or upload an image. Pick the ink color, then click the page preview to place it. Add a date, checks, or crosses the same way.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Apply Signature & Download". The signature, date, and marks are drawn into the pages. Download the signed PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Contracts & Agreements', desc: 'Sign contracts, NDAs, and offer letters without printing. Place your signature on the signature line and stamp the date next to it.' },
  { icon: FileDown, name: 'Forms & Permissions', desc: 'Fill the signature box on school forms, waivers, and permission slips, then email the signed copy back the same minute.' },
  { icon: Check, name: 'Approvals & Checklists', desc: 'Check the approved items, cross out the rest, and stamp the date so the record stays clear for everyone.' },
  { icon: Globe, name: 'Remote Signing', desc: 'Sign from a phone or laptop anywhere. The signed PDF opens the same in every reader your counterparty uses.' },
  { icon: Image, name: 'Reuse Your Signature', desc: 'Upload a photo of your handwritten signature once, then place it as many times as you need while the tab is open.' },
  { icon: Shield, name: 'Private Documents', desc: 'Sensitive papers never touch a server. Everything happens in your browser, so medical or legal files stay yours.' },
];

const FAQ_ITEMS = [
  { q: 'Is a typed or drawn signature legally binding?', a: 'This tool creates a visible signature — text, an image, or marks — drawn into the PDF. Whether that counts as a legal signature depends on your country and the agreement. For digital certificates and audit trails, use specialised e-signature software.' },
  { q: 'Is my document private?', a: 'Yes. Your PDF and your signature never leave your device. All signing happens inside your browser with pdf-lib. No upload, no server, no copies.' },
  { q: 'Can I sign several pages?', a: 'Yes. Flip pages with the arrows and click to place your signature, date, or marks anywhere. The list shows every placed item with its page, and you can remove any of them before applying.' },
  { q: 'Does it work on scanned documents?', a: 'Yes. Scanned pages render on the preview like any other page, and your signature is drawn on top. Sign in the blank areas of the scan.' },
  { q: 'Does it work on phones and tablets?', a: 'Yes. The draw pad accepts finger and stylus input, and everything else works by tapping. Open the Settings pill on small screens to pick your signature options.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

interface Pt {
  x: number;
  y: number;
}

type PlaceKind = 'signature' | 'initials' | 'date' | 'check' | 'cross';
type SigMode = 'type' | 'draw' | 'upload';
type InitMode = 'type' | 'draw';

interface SignItem {
  id: number;
  page: number;
  kind: 'typed' | 'initials-typed' | 'image' | 'initials-image' | 'date' | 'check' | 'cross';
  x: number; // top-left anchor in PDF points
  y: number; // top edge in PDF points
  text: string;
  size: number;
  color: string;
  dataUrl: string;
  wPt: number;
  aspect: number; // natural height / width
  s: number; // check/cross box size
  // Same-to-same with the watermark stamp: opacity + rotation on every kind,
  // font family/bold/italic/underline for the typed kinds. Snapshot at place
  // time so already-placed items keep their look when settings change.
  opacity: number; // 0.05..1
  rotation: number; // degrees, CCW in PDF space
  family: SigFamily;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

interface SigImage {
  dataUrl: string;
  w: number;
  h: number;
}

const MAX_ITEMS = 200;
const CHECK_SIZE = 26;
const DATE_SIZE = 12;

const PLACE_META: { value: PlaceKind; label: string; icon: LucideIcon; hint: string }[] = [
  { value: 'signature', label: 'Signature', icon: PenTool, hint: 'Click the page to place, then drag to fine-tune.' },
  { value: 'initials', label: 'Initials', icon: Type, hint: 'Click the page to place, then drag to fine-tune.' },
  { value: 'date', label: 'Date', icon: Calendar, hint: 'Click the page to place the date, then drag to fine-tune.' },
  { value: 'check', label: 'Check mark', icon: Check, hint: 'Click the page to stamp a check mark, then drag to fine-tune.' },
  { value: 'cross', label: 'Cross mark', icon: X, hint: 'Click the page to stamp a cross mark, then drag to fine-tune.' },
];

const SIG_MODES: { value: SigMode; label: string }[] = [
  { value: 'type', label: 'Type' },
  { value: 'draw', label: 'Draw' },
  { value: 'upload', label: 'Upload' },
];

const INIT_MODES: { value: InitMode; label: string }[] = [
  { value: 'type', label: 'Type' },
  { value: 'draw', label: 'Draw' },
];

const ITEM_ICON: Record<SignItem['kind'], LucideIcon> = {
  typed: PenTool,
  'initials-typed': Type,
  image: Image,
  'initials-image': Image,
  date: Calendar,
  check: Check,
  cross: X,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

function clampv(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// Full WinAnsi (CP1252) printable charset. Standard PDF fonts cannot encode
// anything outside it — strip the rest before drawText.
const WINANSI_SAFE_RE = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;
function sanitizeWinAnsi(input: string): string {
  return Array.from(input).filter((ch) => WINANSI_SAFE_RE.test(ch)).join('');
}

function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// ─── Signature text style system (same-to-same with the watermark stamp) ─────
type SigFamily = 'times' | 'helvetica' | 'courier';

// family × bold × italic → pdf-lib StandardFonts key. Same trick the watermark
// tool uses: real Bold/Italic font variants instead of simulated styles.
const FONT_MATRIX: Record<SigFamily, { regular: string; bold: string; italic: string; boldItalic: string }> = {
  times: { regular: 'TimesRoman', bold: 'TimesRomanBold', italic: 'TimesRomanItalic', boldItalic: 'TimesRomanBoldItalic' },
  helvetica: { regular: 'Helvetica', bold: 'HelveticaBold', italic: 'HelveticaOblique', boldItalic: 'HelveticaBoldOblique' },
  courier: { regular: 'Courier', bold: 'CourierBold', italic: 'CourierOblique', boldItalic: 'CourierBoldOblique' },
};

// Browser CSS font stacks for the live preview — mirror the embedded variants.
const FONT_FAMILY_CSS: Record<SigFamily, string> = {
  times: '"Times New Roman", Times, serif',
  helvetica: 'Helvetica, Arial, sans-serif',
  courier: '"Courier New", Courier, monospace',
};

const SIG_FAMILIES: { value: SigFamily; name: string; preview: string }[] = [
  { value: 'times', name: 'Times script', preview: 'Alex Morgan' },
  { value: 'helvetica', name: 'Helvetica clean', preview: 'Alex Morgan' },
  { value: 'courier', name: 'Courier typed', preview: 'Alex Morgan' },
];

// Ink palette — watermark-style color grid. Black/Blue stay first so the
// default look never changes for existing users.
const INK_COLORS: { hex: string; name: string }[] = [
  { hex: '#111827', name: 'Black' },
  { hex: '#1D4ED8', name: 'Blue' },
  { hex: '#B91C1C', name: 'Red' },
  { hex: '#047857', name: 'Green' },
  { hex: '#475569', name: 'Slate' },
];

// ─── Signature style presets: one-tap curated looks (same pattern as the ─────
// watermark's style presets). Each preset sets the full typed-signature recipe
// — font family, bold/italic, size, ink color, opacity, rotation — using only
// the controls below, so everything stays editable afterwards.
type SigPresetConfig = {
  family: SigFamily;
  bold: boolean;
  italic: boolean;
  size: number;
  color: string;
  opacity: number; // 10..100
  rotation: number; // -180..180
};

const SIG_PRESETS: { id: string; name: string; blurb: string; config: SigPresetConfig }[] = [
  { id: 'classic-ink', name: 'Classic Ink', blurb: 'Times italic script, solid black', config: { family: 'times', bold: false, italic: true, size: 20, color: '#111827', opacity: 100, rotation: 0 } },
  { id: 'pen-blue', name: 'Pen Blue', blurb: 'Blue pen, slightly larger', config: { family: 'times', bold: false, italic: true, size: 22, color: '#1D4ED8', opacity: 100, rotation: 0 } },
  { id: 'formal-slate', name: 'Formal Slate', blurb: 'Bold italic serif in slate', config: { family: 'times', bold: true, italic: true, size: 24, color: '#334155', opacity: 90, rotation: 0 } },
  { id: 'bold-marker', name: 'Bold Marker', blurb: 'Clean bold Helvetica', config: { family: 'helvetica', bold: true, italic: false, size: 20, color: '#111827', opacity: 100, rotation: 0 } },
  { id: 'angled-stamp', name: 'Angled Stamp', blurb: 'Courier stamp, tilted red', config: { family: 'courier', bold: true, italic: false, size: 18, color: '#B91C1C', opacity: 85, rotation: -12 } },
  { id: 'ghost-sign', name: 'Ghost Sign', blurb: 'Faint large signature', config: { family: 'times', bold: false, italic: true, size: 26, color: '#475569', opacity: 45, rotation: -4 } },
];

// Rotate a PDF-space point around a center (CCW positive — same convention as
// pdf-lib's degrees(), so preview and engine always agree).
function rotAround(px: number, py: number, cx: number, cy: number, rad: number): Pt {
  const dx = px - cx;
  const dy = py - cy;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
}

// The pad shows a white background; the exported PNG keeps the ink and drops
// the near-white pixels so the placed signature does not cover the page.
function whiteToTransparent(src: HTMLCanvasElement): string {
  const off = document.createElement('canvas');
  off.width = src.width;
  off.height = src.height;
  const ctx = off.getContext('2d');
  if (!ctx) return src.toDataURL('image/png');
  ctx.drawImage(src, 0, 0);
  try {
    const img = ctx.getImageData(0, 0, off.width, off.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 242 && d[i + 1] > 242 && d[i + 2] > 242) d[i + 3] = 0;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // keep the opaque version if the browser blocks pixel access
  }
  return off.toDataURL('image/png');
}

// Shared geometry so the canvas preview and the pdf-lib output match.
function typedGeom(item: SignItem, W: number, H: number, textW: number): { x: number; baseline: number } {
  return {
    x: clampv(item.x, 2, Math.max(2, W - textW - 2)),
    baseline: clampv(item.y - item.size * 0.85, item.size * 0.6, H - 2),
  };
}

function imageGeom(item: SignItem, W: number, H: number): { x: number; y: number; w: number; h: number } {
  const w = Math.min(item.wPt, W);
  const h = w * item.aspect;
  return {
    x: clampv(item.x, 0, Math.max(0, W - w)),
    y: clampv(item.y, Math.min(h, H), H),
    w,
    h,
  };
}

function boxGeom(item: SignItem, W: number, H: number): { x: number; y: number } {
  return {
    x: clampv(item.x, 0, Math.max(0, W - item.s)),
    y: clampv(item.y, item.s, H),
  };
}

function checkLines(x: number, yTop: number, s: number): Array<{ a: Pt; b: Pt }> {
  return [
    { a: { x: x + 0.18 * s, y: yTop - 0.48 * s }, b: { x: x + 0.42 * s, y: yTop - 0.82 * s } },
    { a: { x: x + 0.42 * s, y: yTop - 0.82 * s }, b: { x: x + 0.88 * s, y: yTop - 0.16 * s } },
  ];
}

function crossLines(x: number, yTop: number, s: number): Array<{ a: Pt; b: Pt }> {
  return [
    { a: { x: x + 0.15 * s, y: yTop - 0.15 * s }, b: { x: x + 0.85 * s, y: yTop - 0.85 * s } },
    { a: { x: x + 0.85 * s, y: yTop - 0.15 * s }, b: { x: x + 0.15 * s, y: yTop - 0.85 * s } },
  ];
}

function itemLabel(it: SignItem): string {
  if (it.kind === 'typed') return `Signature — ${it.text}`;
  if (it.kind === 'initials-typed') return `Initials — ${it.text}`;
  if (it.kind === 'image') return 'Signature image';
  if (it.kind === 'initials-image') return 'Initials image';
  if (it.kind === 'date') return `Date — ${it.text}`;
  if (it.kind === 'check') return 'Check mark';
  return 'Cross mark';
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfSignClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [isRendering, setIsRendering] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [fitTick, setFitTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // What to place + options
  const [placeKind, setPlaceKind] = useState<PlaceKind>('signature');
  const [sigMode, setSigMode] = useState<SigMode>('type');
  const [typedName, setTypedName] = useState('');
  const [inkHex, setInkHex] = useState<string>('#111827');
  const [sigTextSize, setSigTextSize] = useState<number>(20);
  const [sigWidthPt, setSigWidthPt] = useState<number>(140);
  const [dateValue, setDateValue] = useState<string>(() => todayIso());
  // Signature appearance details (Acrobat-style lines drawn under the signature):
  // reason, location, contact, plus a toggle for the "Reason: " style labels.
  const [sigReason, setSigReason] = useState('');
  const [sigLocation, setSigLocation] = useState('');
  const [sigContact, setSigContact] = useState('');
  const [showSigLabels, setShowSigLabels] = useState(true);
  const [drawnSig, setDrawnSig] = useState<SigImage | null>(null);
  const [uploadedSig, setUploadedSig] = useState<SigImage | null>(null);
  const [items, setItems] = useState<SignItem[]>([]);

  // Initials maker (separate from the signature — Type or Draw, smaller defaults)
  const [initMode, setInitMode] = useState<InitMode>('type');
  const [initText, setInitText] = useState('');
  const [initTextSize, setInitTextSize] = useState<number>(12);
  const [initWidthPt, setInitWidthPt] = useState<number>(70);
  const [initDrawn, setInitDrawn] = useState<SigImage | null>(null);

  // Style settings applied to NEWLY placed items (each item snapshots them,
  // same-to-same with the watermark stamp's look controls).
  const [inkOpacity, setInkOpacity] = useState<number>(100); // 10..100
  const [inkRotation, setInkRotation] = useState<number>(0); // -180..180
  const [sigFamily, setSigFamily] = useState<SigFamily>('times');
  const [sigBold, setSigBold] = useState<boolean>(false);
  const [sigItalic, setSigItalic] = useState<boolean>(true);
  const [sigUnderline, setSigUnderline] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Undo / redo history: every mutation (place, remove, drag, resize) is
  // undoable, with a redo stack. Bottom-bar buttons read histLen.
  const pastRef = useRef<SignItem[][]>([]);
  const futureRef = useRef<SignItem[][]>([]);
  const [histLen, setHistLen] = useState<{ past: number; future: number }>({ past: 0, future: 0 });

  // Drag / pinch session for placed items — same-to-same with the watermark's
  // drag model: grab the stamp to move it, pinch or scroll on it to resize.
  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const dragIdRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);
  const dragPinchRef = useRef<{ d0: number; s0: number } | null>(null);
  const activePointersRef = useRef<Map<number, Pt>>(new Map());
  const sessionItemsRef = useRef<SignItem[] | null>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigFileRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const idRef = useRef(0);
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const padActiveRef = useRef(false);
  const padLastRef = useRef<Pt | null>(null);
  const padStrokesRef = useRef(0);
  const initPadRef = useRef<HTMLCanvasElement | null>(null);
  const initPadActiveRef = useRef(false);
  const initPadLastRef = useRef<Pt | null>(null);
  const initPadStrokesRef = useRef(0);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const originalFile = files[0] ?? null;
  const pageItems = useMemo(() => items.filter((it) => it.page === pageNum), [items, pageNum]);
  const pagesWithItems = useMemo(() => new Set(items.map((it) => it.page)).size, [items]);
  const activePlace = PLACE_META.find((p) => p.value === placeKind) ?? PLACE_META[0];
  // Ink applies to the typed signature, typed initials, date stamp, and marks —
  // not to the fixed-ink draw pads.
  const showInk =
    placeKind === 'signature' ? sigMode === 'type'
    : placeKind === 'initials' ? initMode === 'type'
    : true;
  // Font + style sections apply to every kind of typed text (signature,
  // initials, and the date stamp) — same-to-same with the watermark's global
  // text style controls.
  const textStyleRelevant =
    (placeKind === 'signature' && sigMode === 'type') ||
    (placeKind === 'initials' && initMode === 'type') ||
    placeKind === 'date';

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  // ─── Undo / redo history ───────────────────────────────────────────────────
  const syncHist = useCallback(() => {
    setHistLen({ past: pastRef.current.length, future: futureRef.current.length });
  }, []);

  // Snapshot BEFORE a mutation; every mutation (place, remove, drag, resize)
  // goes through this so undo/redo always sees a consistent state.
  const pushHistory = useCallback((snapshot: SignItem[]) => {
    pastRef.current.push(snapshot);
    if (pastRef.current.length > 100) pastRef.current.shift();
    futureRef.current = [];
    syncHist();
  }, [syncHist]);

  const commitItems = useCallback((updater: (prev: SignItem[]) => SignItem[]) => {
    pushHistory(items);
    setItems(updater(items));
  }, [items, pushHistory]);

  const undoHistory = useCallback(() => {
    if (pastRef.current.length === 0) return;
    const prev = pastRef.current.pop() as SignItem[];
    futureRef.current.push(items);
    setItems(prev);
    syncHist();
    setCanvasError(null);
  }, [items, syncHist]);

  const redoHistory = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const next = futureRef.current.pop() as SignItem[];
    pastRef.current.push(items);
    setItems(next);
    syncHist();
    setCanvasError(null);
  }, [items, syncHist]);

  const clearHistory = useCallback(() => {
    pastRef.current = [];
    futureRef.current = [];
    syncHist();
  }, [syncHist]);

  // ─── Style presets (truthful highlight, same-to-same with the watermark) ───
  const applyPreset = useCallback((preset: (typeof SIG_PRESETS)[number]) => {
    const c = preset.config;
    setSigFamily(c.family);
    setSigBold(c.bold);
    setSigItalic(c.italic);
    setSigTextSize(c.size);
    setInkHex(c.color);
    setInkOpacity(c.opacity);
    setInkRotation(c.rotation);
    setActivePresetId(preset.id);
    setCanvasError(null);
  }, []);

  // The active preset chip stays lit only while every preset-controlled
  // setting still matches exactly; any manual tweak drops the highlight.
  useEffect(() => {
    if (!activePresetId) return;
    const preset = SIG_PRESETS.find((p) => p.id === activePresetId);
    if (!preset) {
      setActivePresetId(null);
      return;
    }
    const c = preset.config;
    const match = sigFamily === c.family && sigBold === c.bold && sigItalic === c.italic && sigTextSize === c.size && inkHex === c.color && inkOpacity === c.opacity && inkRotation === c.rotation;
    if (!match) setActivePresetId(null);
  }, [activePresetId, sigFamily, sigBold, sigItalic, sigTextSize, inkHex, inkOpacity, inkRotation]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setCanvasError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setItems([]);
    setPageNum(1);
    clearHistory();
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setNumPages(doc.getPageCount());
      } catch {
        setNumPages(0);
      }
    })();
  }, [resetResult, clearHistory]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Page navigation ───────────────────────────────────────────────────────
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

  // ─── Render the current page with pdfjs ────────────────────────────────────
  useEffect(() => {
    if (!originalFile || numPages <= 0) return;
    let cancelled = false;
    (async () => {
      setIsRendering(true);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        const pageToRender = Math.max(1, Math.min(pageNum, pdf.numPages));
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const scale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const overlay = overlayRef.current;
        if (!canvas || !overlay || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        overlay.width = canvas.width;
        overlay.height = canvas.height;
        canvas.style.width = `${Math.round(vp.width / dpr)}px`;
        canvas.style.height = `${Math.round(vp.height / dpr)}px`;
        overlay.style.width = canvas.style.width;
        overlay.style.height = canvas.style.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        try { await page.cleanup(); await pdf.cleanup(); await loadingTask.destroy(); } catch { /* ignore */ }
        if (!cancelled) setRenderTick((t) => t + 1);
      } catch {
        // Preview errors are non-fatal — the user can still navigate pages.
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [originalFile, numPages, pageNum, fitTick]);

  // Re-render on container resize (keeps fit-width correct)
  useEffect(() => {
    if (!originalFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setFitTick((t) => t + 1);
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [originalFile]);

  // ─── Image cache for overlay previews ──────────────────────────────────────
  const getImage = useCallback((dataUrl: string): HTMLImageElement | null => {
    const cached = imageCacheRef.current.get(dataUrl);
    if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
    const img = new Image();
    img.onload = () => setRenderTick((t) => t + 1);
    img.src = dataUrl;
    imageCacheRef.current.set(dataUrl, img);
    return null;
  }, []);

  // ─── Signature appearance detail lines (drawn under signature placements) ───
  const signatureDetailLines = useCallback((): string[] => {
    const lines: string[] = [];
    const r = sigReason.trim();
    const l = sigLocation.trim();
    const c = sigContact.trim();
    if (showSigLabels) {
      if (r) lines.push(`Reason: ${r}`);
      if (l) lines.push(`Location: ${l}`);
      if (c) lines.push(`Contact: ${c}`);
    } else {
      if (r) lines.push(r);
      if (l) lines.push(l);
      if (c) lines.push(c);
    }
    return lines;
  }, [sigReason, sigLocation, sigContact, showSigLabels]);

  // ─── Overlay: draw the placed items for the current page ───────────────────
  const redrawOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    const S = renderScaleRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const pH = vp.height;
    const pW = vp.width;
    for (const item of items) {
      if (item.page !== pageNum) continue;
      const alpha = clampv(item.opacity, 0.05, 1);
      const rot = (item.rotation ?? 0) * Math.PI / 180;
      switch (item.kind) {
        case 'typed':
        case 'initials-typed':
        case 'date': {
          if (!item.text) break;
          ctx.save();
          ctx.font = `${item.bold ? 'bold ' : ''}${item.italic ? 'italic ' : ''}${Math.max(6, item.size * S)}px ${FONT_FAMILY_CSS[item.family ?? 'times']}`;
          ctx.textBaseline = 'alphabetic';
          const textW = ctx.measureText(item.text).width / S;
          const g = typedGeom(item, pW, pH, textW);
          // Rotated text: pivot = the baseline-left anchor, same as the engine.
          ctx.translate(g.x * S, (pH - g.baseline) * S);
          ctx.rotate(-rot);
          ctx.fillStyle = item.color;
          ctx.globalAlpha = alpha;
          ctx.fillText(item.text, 0, 0);
          if (item.underline) {
            ctx.strokeStyle = item.color;
            ctx.lineWidth = Math.max(1, S);
            ctx.beginPath();
            ctx.moveTo(0, 2.5 * S);
            ctx.lineTo(textW * S, 2.5 * S);
            ctx.stroke();
          }
          ctx.restore();
          if (item.kind === 'typed') {
            // Signature appearance detail lines stay horizontal (Acrobat-style).
            const details = signatureDetailLines();
            ctx.globalAlpha = alpha;
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = item.color;
            let dy = g.baseline - item.size * 0.35 - 10;
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'image':
        case 'initials-image': {
          const img = getImage(item.dataUrl);
          if (!img) break;
          const g = imageGeom(item, pW, pH);
          // Rotation pivot = the PDF anchor (bottom-left of the image rect),
          // the same convention the engine's drawImage rotate uses.
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(g.x * S, (pH - (g.y - g.h)) * S);
          ctx.rotate(-rot);
          ctx.drawImage(img, 0, -g.h * S, g.w * S, g.h * S);
          ctx.restore();
          if (item.kind === 'image') {
            // Signature appearance detail lines under the signature image.
            const details = signatureDetailLines();
            ctx.globalAlpha = alpha;
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = item.color;
            let dy = g.y - g.h - 10;
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'check':
        case 'cross': {
          const g = boxGeom(item, pW, pH);
          const lines = item.kind === 'check' ? checkLines(g.x, g.y, item.s) : crossLines(g.x, g.y, item.s);
          // Rotate around the mark's center — same math as the PDF engine.
          const cx = g.x + item.s / 2;
          const cy = g.y - item.s / 2;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = item.color;
          ctx.lineWidth = Math.max(1.5, 3 * S);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const seg of lines) {
            const a = rotAround(seg.a.x, seg.a.y, cx, cy, rot);
            const b = rotAround(seg.b.x, seg.b.y, cx, cy, rot);
            ctx.beginPath();
            ctx.moveTo(a.x * S, (pH - a.y) * S);
            ctx.lineTo(b.x * S, (pH - b.y) * S);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
      }
    }
  }, [items, pageNum, getImage, signatureDetailLines]);

  useEffect(() => {
    redrawOverlay();
  }, [redrawOverlay, renderTick]);

  // ─── Click the page to place the selected item ─────────────────────────────
  const clientToPdf = useCallback((clientX: number, clientY: number): Pt | null => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0) return null;
    const rect = overlay.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = clampv((clientX - rect.left) / rect.width, 0, 1);
    const py = clampv((clientY - rect.top) / rect.height, 0, 1);
    return { x: px * vp.width, y: vp.height - py * vp.height };
  }, []);

  // ─── Hit-testing placed items (drag / pinch / wheel resize) ────────────
  const itemHitBox = useCallback((item: SignItem, S: number): { x0: number; y0: number; x1: number; y1: number } | null => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return null;
    const ctx = overlay.getContext('2d');
    if (!ctx) return null;
    const pH = vp.height;
    const pW = vp.width;
    if (item.kind === 'typed' || item.kind === 'initials-typed' || item.kind === 'date') {
      if (!item.text) return null;
      ctx.save();
      ctx.font = `${item.bold ? 'bold ' : ''}${item.italic ? 'italic ' : ''}${Math.max(6, item.size * S)}px ${FONT_FAMILY_CSS[item.family ?? 'times']}`;
      const textW = ctx.measureText(item.text).width / S;
      ctx.restore();
      const g = typedGeom(item, pW, pH, textW);
      // Include the appearance detail lines in the grab area for signatures.
      const bottom = item.kind === 'typed'
        ? Math.max(6, g.baseline - item.size * 0.35 - 10 - 7 * signatureDetailLines().length)
        : Math.max(6, g.baseline - item.size * 0.35 - 10);
      return { x0: g.x, y0: bottom - item.size * 0.2, x1: g.x + textW, y1: g.baseline + item.size * 0.35 };
    }
    if (item.kind === 'image' || item.kind === 'initials-image') {
      const g = imageGeom(item, pW, pH);
      return { x0: g.x, y0: g.y - g.h, x1: g.x + g.w, y1: g.y };
    }
    const g = boxGeom(item, pW, pH);
    return { x0: g.x, y0: g.y - item.s, x1: g.x + item.s, y1: g.y };
  }, [signatureDetailLines]);

  // Topmost item under a PDF-space point (reverse order = last drawn wins).
  const findItemAt = useCallback((x: number, y: number): SignItem | null => {
    const S = renderScaleRef.current;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i];
      if (item.page !== pageNum) continue;
      const box = itemHitBox(item, S);
      if (!box) continue;
      if (x >= box.x0 - 3 && x <= box.x1 + 3 && y >= box.y0 - 3 && y <= box.y1 + 3) return item;
    }
    return null;
  }, [items, pageNum, itemHitBox]);

  // Resize an item to an absolute value with per-kind clamps (wheel / pinch).
  const resizeItemTo = useCallback((id: number, value: number) => {
    setItems((prev) => prev.map((it) => {
      if (it.id !== id) return it;
      if (it.kind === 'typed' || it.kind === 'initials-typed') return { ...it, size: clampv(Math.round(value), 8, 72) };
      if (it.kind === 'date') return { ...it, size: clampv(Math.round(value), 6, 36) };
      if (it.kind === 'image' || it.kind === 'initials-image') return { ...it, wPt: clampv(Math.round(value), 30, 400) };
      return { ...it, s: clampv(Math.round(value), 12, 96) };
    }));
  }, []);

  // ─── Pointer on the page: place, drag, or pinch-resize ─────────────────
  // Same-to-same with the watermark stamp model:
  //   · click / tap an empty spot → place the selected item there
  //   · pointer down on a placed item → drag it anywhere in real time
  //   · second finger on a grabbed item → pinch scales its size
  //   · wheel over a placed item → fine resize (own listener below)
  const handleOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isProcessing || isRendering || isDraggingItem) return;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Second finger while an item is already grabbed → convert to a pinch.
    if (dragIdRef.current !== null && activePointersRef.current.size >= 2) {
      const grabbed = items.find((it) => it.id === dragIdRef.current);
      if (grabbed) {
        const pts = Array.from(activePointersRef.current.values());
        const d0 = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        const s0 = (grabbed.kind === 'image' || grabbed.kind === 'initials-image') ? grabbed.wPt : (grabbed.kind === 'check' || grabbed.kind === 'cross') ? grabbed.s : grabbed.size;
        dragPinchRef.current = { d0, s0 };
        dragMovedRef.current = false;
        sessionItemsRef.current = items;
        return;
      }
    }
    if (activePointersRef.current.size >= 2) return;

    const hit = findItemAt(pt.x, pt.y);
    if (hit) {
      // DRAG session: document-level pointermove updates the item in real time.
      e.preventDefault();
      dragIdRef.current = hit.id;
      dragMovedRef.current = false;
      dragPinchRef.current = null;
      sessionItemsRef.current = items;
      setIsDraggingItem(true);
    } else if (e.isPrimary || e.pointerType === 'mouse') {
      // PLACE the selected item at the click point.
      if (items.length >= MAX_ITEMS) {
        setCanvasError('Too many placed items. Remove some first.');
        return;
      }
      const id = ++idRef.current;
      const style = { opacity: clampv(inkOpacity, 10, 100) / 100, rotation: inkRotation, family: sigFamily, bold: sigBold, italic: sigItalic, underline: sigUnderline };
      let item: SignItem | null = null;
      if (placeKind === 'signature') {
        if (sigMode === 'type') {
          const name = typedName.trim();
          if (!name) {
            setCanvasError('Type your name first, then click on the page.');
            return;
          }
          item = { id, page: pageNum, kind: 'typed', x: pt.x, y: pt.y, text: name, size: sigTextSize, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ...style };
        } else {
          const sig = sigMode === 'draw' ? drawnSig : uploadedSig;
          if (!sig) {
            setCanvasError(sigMode === 'draw' ? 'Draw your signature on the pad first.' : 'Upload a signature image first.');
            return;
          }
          item = { id, page: pageNum, kind: 'image', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: sig.dataUrl, wPt: sigWidthPt, aspect: sig.h / Math.max(1, sig.w), s: 0, ...style };
        }
      } else if (placeKind === 'initials') {
        if (initMode === 'type') {
          const text = initText.trim();
          if (!text) {
            setCanvasError('Type your initials first, then click on the page.');
            return;
          }
          item = { id, page: pageNum, kind: 'initials-typed', x: pt.x, y: pt.y, text, size: initTextSize, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ...style };
        } else {
          const ini = initDrawn;
          if (!ini) {
            setCanvasError('Draw your initials on the pad first.');
            return;
          }
          item = { id, page: pageNum, kind: 'initials-image', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: ini.dataUrl, wPt: initWidthPt, aspect: ini.h / Math.max(1, ini.w), s: 0, ...style };
        }
      } else if (placeKind === 'date') {
        item = { id, page: pageNum, kind: 'date', x: pt.x, y: pt.y, text: dateValue.trim() || todayIso(), size: DATE_SIZE, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0, ...style };
      } else if (placeKind === 'check') {
        item = { id, page: pageNum, kind: 'check', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: CHECK_SIZE, ...style };
      } else {
        item = { id, page: pageNum, kind: 'cross', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: CHECK_SIZE, ...style };
      }
      setCanvasError(null);
      commitItems((prev) => [...prev, item as SignItem]);
    }

    const onMove = (ev: PointerEvent) => {
      if (!activePointersRef.current.has(ev.pointerId)) return;
      activePointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const target = dragIdRef.current;
      if (target === null) return;
      // History snapshot on the FIRST real change of the session (lazy, so a
      // plain tap without movement never pollutes the undo stack).
      if (!dragMovedRef.current && sessionItemsRef.current) {
        pushHistory(sessionItemsRef.current);
      }
      if (dragPinchRef.current && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        const d = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        dragMovedRef.current = true;
        resizeItemTo(target, dragPinchRef.current.s0 * (d / dragPinchRef.current.d0));
        return;
      }
      const p2 = clientToPdf(ev.clientX, ev.clientY);
      if (!p2) return;
      dragMovedRef.current = true;
      const vp = pageVpRef.current;
      setItems((prev) => prev.map((it) => (it.id === target
        ? { ...it, x: clampv(Math.round(p2.x), 2, Math.max(2, Math.round(vp.width - 2))), y: clampv(Math.round(p2.y), 2, Math.max(2, Math.round(vp.height - 2))) }
        : it)));
    };
    const onUp = (ev: PointerEvent) => {
      activePointersRef.current.delete(ev.pointerId);
      if (activePointersRef.current.size === 0) {
        dragIdRef.current = null;
        dragPinchRef.current = null;
        sessionItemsRef.current = null;
        setIsDraggingItem(false);
        if (dragMovedRef.current) setRenderTick((t) => t + 1);
        dragMovedRef.current = false;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      }
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }, [clientToPdf, commitItems, dateValue, drawnSig, findItemAt, inkHex, inkOpacity, inkRotation, initDrawn, initMode, initText, initTextSize, initWidthPt, isDraggingItem, isProcessing, isRendering, items, pageNum, placeKind, pushHistory, resizeItemTo, sigBold, sigFamily, sigItalic, sigMode, sigTextSize, sigUnderline, sigWidthPt, typedName, uploadedSig]);

  // ─── Wheel resize on placed items (non-passive, watermark same-to-same) ─
  // Over an item → preventDefault + resize; elsewhere the page scrolls on.
  const findItemAtRef = useRef(findItemAt);
  findItemAtRef.current = findItemAt;
  const isBusyRef = useRef(false);
  isBusyRef.current = isProcessing || isRendering;
  useEffect(() => {
    const el = overlayRef.current;
    if (!el || !originalFile) return;
    const onWheel = (e: WheelEvent) => {
      if (isBusyRef.current) return;
      const vp = pageVpRef.current;
      if (vp.width <= 0) return;
      const pt = clientToPdf(e.clientX, e.clientY);
      if (!pt) return;
      const hit = findItemAtRef.current(pt.x, pt.y);
      if (!hit) return;
      e.preventDefault();
      const cur = (hit.kind === 'image' || hit.kind === 'initials-image') ? hit.wPt : (hit.kind === 'check' || hit.kind === 'cross') ? hit.s : hit.size;
      const step = (hit.kind === 'image' || hit.kind === 'initials-image') ? 5 : (hit.kind === 'check' || hit.kind === 'cross') ? 2 : 1;
      resizeItemTo(hit.id, cur + (e.deltaY < 0 ? step : -step));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [originalFile, clientToPdf, resizeItemTo]);

  // ─── Signature pad (Draw tab) ──────────────────────────────────────────────
  const initPad = useCallback(() => {
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }, []);

  useEffect(() => {
    if (sigMode === 'draw') initPad();
  }, [sigMode, initPad]);

  const padPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt | null => {
    const c = padRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clampv(((e.clientX - rect.left) / rect.width) * c.width, 0, c.width),
      y: clampv(((e.clientY - rect.top) / rect.height) * c.height, 0, c.height),
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current;
    const p = padPos(e);
    if (!c || !p) return;
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    padActiveRef.current = true;
    padLastRef.current = p;
    padStrokesRef.current += 1;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
  };

  const handlePadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!padActiveRef.current) return;
    const c = padRef.current;
    const p = padPos(e);
    const last = padLastRef.current;
    if (!c || !p || !last) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    padLastRef.current = p;
  };

  const handlePadUp = () => {
    if (!padActiveRef.current) return;
    padActiveRef.current = false;
    padLastRef.current = null;
    const c = padRef.current;
    if (!c) return;
    if (padStrokesRef.current === 0) {
      setDrawnSig(null);
      return;
    }
    const sigDataUrl = whiteToTransparent(c);
    setDrawnSig({ dataUrl: sigDataUrl, w: c.width, h: c.height });
  };

  const clearPad = useCallback(() => {
    padStrokesRef.current = 0;
    initPad();
    setDrawnSig(null);
  }, [initPad]);

  // ─── Initials pad (Draw mode of the Initials maker) ────────────────────────
  const initInitPad = useCallback(() => {
    const c = initPadRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }, []);

  useEffect(() => {
    if (placeKind === 'initials' && initMode === 'draw') initInitPad();
  }, [placeKind, initMode, initInitPad]);

  const initPadPos = (e: React.PointerEvent<HTMLCanvasElement>): Pt | null => {
    const c = initPadRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clampv(((e.clientX - rect.left) / rect.width) * c.width, 0, c.width),
      y: clampv(((e.clientY - rect.top) / rect.height) * c.height, 0, c.height),
    };
  };

  const handleInitPadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = initPadRef.current;
    const p = initPadPos(e);
    if (!c || !p) return;
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    initPadActiveRef.current = true;
    initPadLastRef.current = p;
    initPadStrokesRef.current += 1;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
  };

  const handleInitPadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!initPadActiveRef.current) return;
    const c = initPadRef.current;
    const p = initPadPos(e);
    const last = initPadLastRef.current;
    if (!c || !p || !last) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    initPadLastRef.current = p;
  };

  const handleInitPadUp = () => {
    if (!initPadActiveRef.current) return;
    initPadActiveRef.current = false;
    initPadLastRef.current = null;
    const c = initPadRef.current;
    if (!c) return;
    if (initPadStrokesRef.current === 0) {
      setInitDrawn(null);
      return;
    }
    const iniDataUrl = whiteToTransparent(c);
    setInitDrawn({ dataUrl: iniDataUrl, w: c.width, h: c.height });
  };

  const clearInitPad = useCallback(() => {
    initPadStrokesRef.current = 0;
    initInitPad();
    setInitDrawn(null);
  }, [initInitPad]);

  // ─── Uploaded signature (Upload tab) ───────────────────────────────────────
  const handleSigFile = useCallback(async (file: File) => {
    const ok = /image\/(png|jpe?g)/.test(file.type) || /\.(png|jpe?g)$/i.test(file.name);
    if (!ok) {
      setCanvasError('Please pick a PNG or JPG image for the signature.');
      return;
    }
    setCanvasError(null);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('read failed'));
      r.readAsDataURL(file);
    }).catch(() => '');
    if (!dataUrl) {
      setCanvasError('Could not read that image. Try another PNG or JPG.');
      return;
    }
    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
      img.onerror = () => resolve({ w: 1, h: 1 });
      img.src = dataUrl;
    });
    setUploadedSig({ dataUrl, w: dims.w, h: dims.h });
  }, []);

  // ─── Item management ───────────────────────────────────────────────────────
  const removeItem = useCallback((id: number) => {
    commitItems((prev) => prev.filter((it) => it.id !== id));
    setCanvasError(null);
  }, [commitItems]);

  // ─── Apply: flatten everything into the PDF with pdf-lib ───────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || items.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, StandardFonts, rgb, LineCapStyle, degrees } = await import('pdf-lib');
      setProgress(12);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const detailFont = await doc.embedFont(StandardFonts.Helvetica);
      // Typed text: family × bold × italic → real pdf-lib font variants
      // (same trick the watermark tool uses), embedded once per variant.
      const fontCache = new Map<string, Awaited<ReturnType<typeof doc.embedFont>>>();
      const getVariantFont = async (item: SignItem) => {
        const key = FONT_MATRIX[item.family ?? 'times'][item.bold && item.italic ? 'boldItalic' : item.bold ? 'bold' : item.italic ? 'italic' : 'regular'];
        let f = fontCache.get(key);
        if (!f) {
          f = await doc.embedFont((StandardFonts as unknown as Record<string, StandardFonts>)[key]);
          fontCache.set(key, f);
        }
        return f;
      };
      const pages = doc.getPages();
      const embeddedCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
      let done = 0;
      for (const item of items) {
        const pg = pages[item.page - 1];
        if (!pg) {
          done += 1;
          continue;
        }
        const { width: W, height: H } = pg.getSize();
        const ink = hexToRgb(item.color);
        switch (item.kind) {
          case 'typed':
          case 'initials-typed':
          case 'date': {
            const text = sanitizeWinAnsi(item.text).trim();
            if (!text) break;
            const f = await getVariantFont(item);
            const textW = f.widthOfTextAtSize(text, item.size);
            const g = typedGeom(item, W, H, textW);
            const alpha = clampv(item.opacity, 0.05, 1);
            const rad = (item.rotation ?? 0) * Math.PI / 180;
            pg.drawText(text, { x: g.x, y: g.baseline, size: item.size, font: f, color: rgb(ink.r, ink.g, ink.b), opacity: alpha, rotate: degrees(item.rotation ?? 0) });
            if (item.underline) {
              // Underline rotates with the text around the baseline anchor.
              pg.drawLine({
                start: rotAround(g.x, g.baseline - 2, g.x, g.baseline, rad),
                end: rotAround(g.x + textW, g.baseline - 2, g.x, g.baseline, rad),
                thickness: 1,
                color: rgb(ink.r, ink.g, ink.b),
                opacity: alpha,
                lineCap: LineCapStyle.Round,
              });
            }
            if (item.kind === 'typed') {
              // Signature appearance detail lines under the typed signature.
              let dy = g.baseline - item.size * 0.35 - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) pg.drawText(clean, { x: g.x, y: Math.max(6, dy), size: 7, font: detailFont, color: rgb(ink.r, ink.g, ink.b), opacity: alpha });
                dy -= 10;
              }
            }
            break;
          }
          case 'image':
          case 'initials-image': {
            let embedded = embeddedCache.get(item.dataUrl);
            if (!embedded) {
              const bytes = dataUrlToBytes(item.dataUrl);
              embedded = item.dataUrl.startsWith('data:image/png')
                ? await doc.embedPng(bytes)
                : await doc.embedJpg(bytes);
              embeddedCache.set(item.dataUrl, embedded);
            }
            const g = imageGeom(item, W, H);
            pg.drawImage(embedded, { x: g.x, y: g.y - g.h, width: g.w, height: g.h, opacity: clampv(item.opacity, 0.05, 1), rotate: degrees(item.rotation ?? 0) });
            if (item.kind === 'image') {
              // Signature appearance detail lines under the signature image.
              let dy = g.y - g.h - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) pg.drawText(clean, { x: g.x, y: Math.max(6, dy), size: 7, font: detailFont, color: rgb(ink.r, ink.g, ink.b), opacity: clampv(item.opacity, 0.05, 1) });
                dy -= 10;
              }
            }
            break;
          }
          case 'check':
          case 'cross': {
            const g = boxGeom(item, W, H);
            const lines = item.kind === 'check' ? checkLines(g.x, g.y, item.s) : crossLines(g.x, g.y, item.s);
            // Rotate the mark around its box center — same math as the preview.
            const cx = g.x + item.s / 2;
            const cy = g.y - item.s / 2;
            const rad = (item.rotation ?? 0) * Math.PI / 180;
            for (const seg of lines) {
              pg.drawLine({
                start: rotAround(seg.a.x, seg.a.y, cx, cy, rad),
                end: rotAround(seg.b.x, seg.b.y, cx, cy, rad),
                thickness: 3,
                color: rgb(ink.r, ink.g, ink.b),
                opacity: clampv(item.opacity, 0.05, 1),
                lineCap: LineCapStyle.Round,
              });
            }
            break;
          }
        }
        done += 1;
        setProgress(12 + Math.round((done / items.length) * 83));
      }
      const outBytes = await doc.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-signed.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while signing. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [items, numPages, originalFile, signatureDetailLines]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'signed.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setNumPages(0);
    setPageNum(1);
    setItems([]);
    clearHistory();
    setSigReason('');
    setSigLocation('');
    setSigContact('');
    setShowSigLabels(true);
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult, clearHistory]);

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || items.length === 0;

  // ─── Toolbar button classes (match the site workspace style) ───────────────
  const navBtnCls =
    'inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<PenTool className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Sign"
            tagline="Type, draw, or upload a signature and place it on any page, with a date stamp and check or cross marks. Flattened into the PDF so it works in every reader. Nothing leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF to sign: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Your signature is added in your browser."
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your signed PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {items.length} item{items.length === 1 ? '' : 's'} flattened · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Signed</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-sign/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Sign PDF"
                    icon={<PenTool className="h-5 w-5" />}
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
                    progress={isProcessing ? progress : null}
                    actionLabel="Apply Signature & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      items.length > 0
                        ? `${items.length} item${items.length === 1 ? '' : 's'} on ${pagesWithItems} page${pagesWithItems === 1 ? '' : 's'} will be flattened into the PDF.`
                        : 'Place at least one signature, date, or mark on the page.'
                    }
                    infoText="Your signature is drawn into the PDF. The signed file works in every PDF reader. Nothing leaves your device."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Page canvas + placement overlay — the old upper bar is
                            gone; placement surface stays completely clean. */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            <canvas
                              ref={overlayRef}
                              className="absolute inset-0 touch-none"
                              style={{ touchAction: 'none', cursor: isDraggingItem ? 'grabbing' : 'copy' }}
                              onPointerDown={handleOverlayPointerDown}
                              aria-label={`Signature placement layer for page ${pageNum}. Click to place the selected item, drag a placed item to fine-tune, pinch or scroll on it to resize.`}
                            />
                          </div>
                        </div>
                        {/* Page changer + undo/redo + hint — the bar under the preview.
                            Same-to-same placement workflow with the watermark tool:
                            flip pages, undo/redo any change, live hint feedback.
                            Mobile-only bottom margin clears the workspace's floating
                            Apply pill (fixed bottom-10) so nothing overlaps. */}
                        <div className="shrink-0 border-t border-white/15 bg-black/10 px-3 py-2 space-y-1.5 mb-[92px] lg:mb-0">
                          <div className="flex items-center justify-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => goToPage(pageNum - 1)}
                              disabled={pageNum <= 1}
                              className={navBtnCls}
                              aria-label="Previous page"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" /> Prev
                            </button>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                              Page
                              <input
                                type="number"
                                min={1}
                                max={numPages || 1}
                                value={pageNum}
                                onChange={(e) => goToPage(parseInt(e.target.value, 10) || 1)}
                                className="w-14 h-7 rounded-md border border-white/30 bg-white/10 px-1.5 text-center text-xs text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-white/50"
                                aria-label="Go to page number"
                              />
                              of {numPages || '—'}
                            </span>
                            <button
                              type="button"
                              onClick={() => goToPage(pageNum + 1)}
                              disabled={numPages <= 0 || pageNum >= numPages}
                              className={navBtnCls}
                              aria-label="Next page"
                            >
                              Next <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-px h-5 bg-white/25 mx-1" aria-hidden="true" />
                            <button
                              type="button"
                              onClick={undoHistory}
                              disabled={histLen.past === 0 || isProcessing}
                              className={navBtnCls}
                              aria-label="Undo the last change"
                            >
                              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></svg>
                              Undo
                            </button>
                            <button
                              type="button"
                              onClick={redoHistory}
                              disabled={histLen.future === 0 || isProcessing}
                              className={navBtnCls}
                              aria-label="Redo the last undone change"
                            >
                              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" /></svg>
                              Redo
                            </button>
                            {isRendering && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                                <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-center min-h-[18px]">
                            {canvasError ? (
                              <span className="inline-flex items-center gap-1 rounded bg-red-500/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                                {canvasError}
                              </span>
                            ) : (
                              <span className="text-[11px] text-white/80 text-center">
                                {activePlace.hint} · {pageItems.length} item{pageItems.length === 1 ? '' : 's'} on this page
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ─── WHAT TO PLACE — same-to-same section style with the
                            watermark panel (h-11 toggle buttons) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">What to place</span>
                          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="What to place">
                            {PLACE_META.map((p) => (
                              <button
                                key={p.value}
                                type="button"
                                role="radio"
                                aria-checked={placeKind === p.value}
                                onClick={() => setPlaceKind(p.value)}
                                className={`inline-flex h-11 items-center justify-center gap-2 border text-sm font-bold transition-all cursor-pointer ${placeKind === p.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'} ${p.value === 'cross' ? 'col-span-2' : ''}`}
                              >
                                <p.icon className="h-4 w-4" /> {p.label}
                              </button>
                            ))}
                          </div>
                          <p className="mt-2 text-[10px] text-muted-foreground leading-snug">Pick what to add, then click the page preview. Drag any placed item to fine-tune it.</p>
                        </div>

                        {/* ─── SIGNATURE MAKER (Type / Draw / Upload) ─── */}
                        {placeKind === 'signature' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Signature maker</span>
                            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Signature style">
                              {SIG_MODES.map((m) => (
                                <button
                                  key={m.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={sigMode === m.value}
                                  onClick={() => setSigMode(m.value)}
                                  className={`inline-flex h-11 items-center justify-center border text-sm font-bold transition-all cursor-pointer ${sigMode === m.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {sigMode === 'type' && (
                              <div className="mt-3">
                                <label htmlFor="sign-name" className="block text-[11px] font-bold text-foreground mb-1">
                                  Your name
                                </label>
                                <Input
                                  id="sign-name"
                                  value={typedName}
                                  onChange={(e) => setTypedName(e.target.value)}
                                  placeholder="e.g. Alex Morgan"
                                  className="h-10 text-sm"
                                  autoComplete="name"
                                />
                                <p className="text-[11px] text-muted-foreground mt-1">Styled below — font, size, color, opacity, rotation.</p>
                              </div>
                            )}

                            {sigMode === 'draw' && (
                              <div className="mt-3 space-y-2">
                                <div className="rounded-lg border border-border bg-white p-2">
                                  <canvas
                                    ref={padRef}
                                    width={640}
                                    height={280}
                                    className="block w-full max-w-[340px] mx-auto h-[140px] rounded-lg bg-white cursor-crosshair border border-border/60 touch-none"
                                    style={{ touchAction: 'none' }}
                                    onPointerDown={handlePadDown}
                                    onPointerMove={handlePadMove}
                                    onPointerUp={handlePadUp}
                                    onPointerCancel={handlePadUp}
                                    aria-label="Signature drawing pad. Draw your signature with the mouse, a finger, or a stylus."
                                  />
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Button type="button" variant="outline" onClick={clearPad} className="h-9 rounded-full px-4 text-xs">
                                    <Trash2 className="h-3.5 w-3.5" /> Clear pad
                                  </Button>
                                  {drawnSig ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5" /> Signature ready — click the page to place it
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground">Draw above, then click the page.</span>
                                  )}
                                </div>
                              </div>
                            )}

                            {sigMode === 'upload' && (
                              <div className="mt-3 space-y-2">
                                <input
                                  ref={sigFileRef}
                                  type="file"
                                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleSigFile(f);
                                    e.target.value = '';
                                  }}
                                  aria-hidden="true"
                                  tabIndex={-1}
                                />
                                {!uploadedSig ? (
                                  <button
                                    type="button"
                                    onClick={() => sigFileRef.current?.click()}
                                    className="flex w-full flex-col items-center justify-center gap-1 border border-dashed border-border/70 px-3 py-6 text-center transition-colors hover:border-primary/40 hover:bg-muted/40"
                                    aria-label="Upload a signature image: click and pick a PNG or JPG"
                                  >
                                    <Upload className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-xs font-bold text-foreground">Upload signature</span>
                                    <span className="text-[10px] text-muted-foreground">PNG or JPG — a photo of your signature on white paper works best</span>
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-3 border border-border/60 p-2">
                                    <img src={uploadedSig.dataUrl} alt="Uploaded signature preview" className="h-12 rounded border border-border bg-white object-contain px-1" />
                                    <span className="min-w-0 flex-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5 shrink-0" /> Ready — click the page to place it
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setUploadedSig(null)}
                                      aria-label="Remove signature image"
                                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {(sigMode === 'draw' || sigMode === 'upload') && (
                              <div className="mt-3">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Signature width</span>
                                  <span className="text-xs font-bold text-primary tabular-nums">{sigWidthPt} pt</span>
                                </div>
                                <input
                                  id="sign-width"
                                  type="range"
                                  min={80}
                                  max={240}
                                  step={5}
                                  value={sigWidthPt}
                                  onChange={(e) => setSigWidthPt(parseInt(e.target.value, 10))}
                                  className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                                  aria-label="Placed signature width in points"
                                />
                                <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                                  <span>80 pt</span>
                                  <span>160 pt</span>
                                  <span>240 pt</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-1">How wide the placed signature is. Height keeps the original shape.</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── INITIALS MAKER (Type / Draw) ─── */}
                        {placeKind === 'initials' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Initials maker</span>
                            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Initials style">
                              {INIT_MODES.map((m) => (
                                <button
                                  key={m.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={initMode === m.value}
                                  onClick={() => setInitMode(m.value)}
                                  className={`inline-flex h-11 items-center justify-center border text-sm font-bold transition-all cursor-pointer ${initMode === m.value ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {initMode === 'type' && (
                              <div className="mt-3">
                                <label htmlFor="init-text" className="block text-[11px] font-bold text-foreground mb-1">
                                  Your initials
                                </label>
                                <Input
                                  id="init-text"
                                  value={initText}
                                  onChange={(e) => setInitText(e.target.value)}
                                  placeholder="e.g. A.M."
                                  className="h-10 text-sm"
                                  autoComplete="off"
                                />
                              </div>
                            )}

                            {initMode === 'draw' && (
                              <div className="mt-3 space-y-2">
                                <div className="rounded-lg border border-border bg-white p-2">
                                  <canvas
                                    ref={initPadRef}
                                    width={480}
                                    height={200}
                                    className="block w-full max-w-[260px] mx-auto h-[100px] rounded-lg bg-white cursor-crosshair border border-border/60 touch-none"
                                    style={{ touchAction: 'none' }}
                                    onPointerDown={handleInitPadDown}
                                    onPointerMove={handleInitPadMove}
                                    onPointerUp={handleInitPadUp}
                                    onPointerCancel={handleInitPadUp}
                                    aria-label="Initials drawing pad. Draw your initials with the mouse, a finger, or a stylus."
                                  />
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Button type="button" variant="outline" onClick={clearInitPad} className="h-9 rounded-full px-4 text-xs">
                                    <Trash2 className="h-3.5 w-3.5" /> Clear pad
                                  </Button>
                                  {initDrawn ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5" /> Initials ready — click the page to place them
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground">Draw above, then click the page.</span>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="mt-3">
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{initMode === 'type' ? 'Initials size' : 'Initials width'}</span>
                                <span className="text-xs font-bold text-primary tabular-nums">{initMode === 'type' ? `${initTextSize} pt` : `${initWidthPt} pt`}</span>
                              </div>
                              <input
                                id="init-size"
                                type="range"
                                min={initMode === 'type' ? 8 : 40}
                                max={initMode === 'type' ? 24 : 140}
                                step={initMode === 'type' ? 1 : 5}
                                value={initMode === 'type' ? initTextSize : initWidthPt}
                                onChange={(e) => (initMode === 'type' ? setInitTextSize(parseInt(e.target.value, 10)) : setInitWidthPt(parseInt(e.target.value, 10)))}
                                className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                                aria-label="Placed initials size in points"
                              />
                              <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                                {initMode === 'type' ? (
                                  <>
                                    <span>8 pt</span>
                                    <span>16 pt</span>
                                    <span>24 pt</span>
                                  </>
                                ) : (
                                  <>
                                    <span>40 pt</span>
                                    <span>90 pt</span>
                                    <span>140 pt</span>
                                  </>
                                )}
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-1">Initials start smaller than the signature so they fit tight margins.</p>
                            </div>
                          </div>
                        )}

                        {/* ─── DATE ─── */}
                        {placeKind === 'date' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="sign-date" className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                              Date stamp
                            </label>
                            <Input
                              id="sign-date"
                              type="date"
                              value={dateValue}
                              onChange={(e) => setDateValue(e.target.value)}
                              className="h-10 text-sm"
                              aria-label="Date to place on the PDF"
                            />
                            <p className="text-[11px] text-muted-foreground mt-1">Today is pre-filled. Shown as YYYY-MM-DD on the page.</p>
                          </div>
                        )}

                        {/* ─── CHECK / CROSS hint ─── */}
                        {(placeKind === 'check' || placeKind === 'cross') && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <p className="text-[11px] text-muted-foreground leading-snug">
                              Click the page to stamp a {placeKind === 'check' ? 'check' : 'cross'} mark, then drag it to fine-tune. The ink color below applies.
                            </p>
                          </div>
                        )}

                        {/* ─── STYLE PRESETS · 6 curated looks (typed text) — same-to-same
                            chip pattern with the watermark's style presets ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <div className="flex items-center gap-1.5 mb-2">
                              <svg className="h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Style presets · 6 looks</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {SIG_PRESETS.map((p) => {
                                const active = activePresetId === p.id;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => applyPreset(p)}
                                    aria-pressed={active}
                                    title={p.blurb}
                                    className={`group relative flex items-center gap-2 px-2 py-2 text-left border transition-all ${active
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                      : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden border border-border/40 bg-muted/40"
                                    >
                                      <span
                                        className="block leading-none"
                                        style={{
                                          fontFamily: FONT_FAMILY_CSS[p.config.family],
                                          fontWeight: p.config.bold ? 700 : 400,
                                          fontStyle: p.config.italic ? 'italic' : 'normal',
                                          color: p.config.color,
                                          opacity: Math.max(0.3, p.config.opacity / 100),
                                          fontSize: '15px',
                                          transform: `rotate(${-p.config.rotation}deg)`,
                                        }}
                                      >
                                        Aa
                                      </span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-xs font-bold text-foreground truncate">{p.name}</span>
                                      <span className="block text-[9px] text-muted-foreground truncate tabular-nums">
                                        {p.config.size} pt · {p.config.opacity}% · {p.config.rotation}°
                                      </span>
                                    </span>
                                    {active && (
                                      <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-2 text-[10px] text-muted-foreground leading-snug">One tap sets the full look — tweak anything afterwards; the highlight clears once you customize.</p>
                          </div>
                        )}

                        {/* ─── FONT · 3 choices (typed text) — same-to-same picker
                            pattern with the watermark font grid ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <div className="flex items-center gap-1.5 mb-2">
                              <Type className="h-3 w-3 text-primary" />
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · 3 choices</span>
                            </div>
                            <div className="grid grid-cols-1 gap-1.5">
                              {SIG_FAMILIES.map((f) => {
                                const active = sigFamily === f.value;
                                return (
                                  <button
                                    key={f.value}
                                    type="button"
                                    onClick={() => setSigFamily(f.value)}
                                    aria-pressed={active}
                                    title={f.name}
                                    className={`relative flex items-center justify-between gap-2 px-2.5 py-2 text-left border transition-all ${active
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                                      : 'border-border/60 hover:border-primary/40 hover:bg-muted/40'}`}
                                  >
                                    <span
                                      className="block text-foreground truncate"
                                      style={{ fontFamily: FONT_FAMILY_CSS[f.value], fontStyle: 'italic', fontSize: '18px', lineHeight: 1.1 }}
                                    >
                                      {f.preview}
                                    </span>
                                    <span className="block text-[9px] text-muted-foreground uppercase tracking-wider shrink-0">{f.name}</span>
                                    {active && (
                                      <svg className="absolute top-1 right-1 h-3 w-3 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-1.5 text-[10px] text-muted-foreground">Applies to typed signatures, typed initials, and the date stamp. Real PDF font variants — no simulation.</p>
                          </div>
                        )}

                        {/* ─── STYLE: Bold / Italic / Underline (typed text) ─── */}
                        {textStyleRelevant && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSigBold(!sigBold)}
                                className={`inline-flex items-center justify-center h-9 w-9 text-sm font-bold border transition-all cursor-pointer ${sigBold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigBold}
                                title="Bold"
                              >
                                B
                              </button>
                              <button
                                type="button"
                                onClick={() => setSigItalic(!sigItalic)}
                                className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all cursor-pointer ${sigItalic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigItalic}
                                title="Italic"
                              >
                                I
                              </button>
                              <button
                                type="button"
                                onClick={() => setSigUnderline(!sigUnderline)}
                                className={`inline-flex items-center justify-center h-9 w-9 text-sm underline border transition-all cursor-pointer ${sigUnderline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                                aria-pressed={sigUnderline}
                                title="Underline"
                              >
                                U
                              </button>
                            </div>
                            <p className="mt-1.5 text-[10px] text-muted-foreground">Bold and italic switch to real PDF font variants; underline draws a line under the text.</p>
                          </div>
                        )}

                        {/* ─── TYPED SIGNATURE SIZE ─── */}
                        {placeKind === 'signature' && sigMode === 'type' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Signature size</span>
                              <span className="text-xs font-bold text-primary tabular-nums">{sigTextSize} pt</span>
                            </div>
                            <input
                              id="sign-size"
                              type="range"
                              min={12}
                              max={36}
                              step={1}
                              value={sigTextSize}
                              onChange={(e) => setSigTextSize(parseInt(e.target.value, 10))}
                              className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                              aria-label="Typed signature size in points"
                            />
                            <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                              <span>12 pt</span>
                              <span>24 pt</span>
                              <span>36 pt</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">Bigger looks like a confident signature; smaller fits tight lines.</p>
                          </div>
                        )}

                        {/* ─── INK COLOR — same-to-same color grid with the watermark ─── */}
                        {showInk && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Ink color</span>
                            <p className="text-[10px] text-muted-foreground mb-2">Used for the typed signature, initials, date stamp, and marks.</p>
                            <div className="grid grid-cols-5 gap-1.5">
                              {INK_COLORS.map((c) => {
                                const active = inkHex.toUpperCase() === c.hex.toUpperCase();
                                return (
                                  <button
                                    key={c.hex}
                                    type="button"
                                    onClick={() => setInkHex(c.hex)}
                                    aria-label={`${c.name} ink`}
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
                                type="color"
                                value={inkHex}
                                onChange={(e) => setInkHex(e.target.value)}
                                className="h-8 w-12 border border-border/40 cursor-pointer p-0 bg-transparent"
                                aria-label="Custom ink color"
                              />
                              <input
                                type="text"
                                value={inkHex}
                                onChange={(e) => setInkHex(e.target.value)}
                                className="text-[11px] font-mono h-8 w-24 px-2 border border-border/40 bg-background text-foreground"
                                aria-label="Hex ink color"
                                maxLength={7}
                                spellCheck={false}
                              />
                              <span className="text-[10px] text-muted-foreground">Custom hex</span>
                            </div>
                          </div>
                        )}

                        {/* ─── OPACITY — same-to-same slider with the watermark ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Opacity</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{inkOpacity}%</span>
                          </div>
                          <input
                            id="sign-opacity"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={inkOpacity}
                            onChange={(e) => setInkOpacity(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Ink opacity"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>10% (faint)</span>
                            <span>55%</span>
                            <span>100% (solid)</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1">Applies to every newly placed item.</p>
                        </div>

                        {/* ─── ROTATION — same-to-same slider + degree chips ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Rotation</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{inkRotation}°</span>
                          </div>
                          <input
                            id="sign-rotation"
                            type="range"
                            min={-180}
                            max={180}
                            step={5}
                            value={inkRotation}
                            onChange={(e) => setInkRotation(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                            aria-label="Rotation angle"
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-1 tabular-nums">
                            <span>-180°</span>
                            <span>0°</span>
                            <span>+180°</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {[-45, -12, 0, 12, 45].map((r) => {
                              const active = inkRotation === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setInkRotation(r)}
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

                        {/* ─── SIGNATURE DETAILS (appearance lines) ─── */}
                        {placeKind === 'signature' && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Signature details</span>
                            <p className="text-[11px] text-muted-foreground leading-snug mb-2">Optional lines drawn under every signature you place, like Acrobat's signature appearance.</p>
                            <div>
                              <label htmlFor="sig-reason" className="block text-[10px] text-muted-foreground mb-0.5">Reason</label>
                              <Input
                                id="sig-reason"
                                type="text"
                                value={sigReason}
                                onChange={(e) => setSigReason(e.target.value)}
                                placeholder="e.g. I approve this contract"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <div>
                              <label htmlFor="sig-location" className="block text-[10px] text-muted-foreground mb-0.5">Location</label>
                              <Input
                                id="sig-location"
                                type="text"
                                value={sigLocation}
                                onChange={(e) => setSigLocation(e.target.value)}
                                placeholder="e.g. New York, NY"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <div>
                              <label htmlFor="sig-contact" className="block text-[10px] text-muted-foreground mb-0.5">Contact</label>
                              <Input
                                id="sig-contact"
                                type="text"
                                value={sigContact}
                                onChange={(e) => setSigContact(e.target.value)}
                                placeholder="e.g. name@example.com"
                                className="h-9 text-sm"
                                autoComplete="off"
                              />
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <Checkbox checked={showSigLabels} onCheckedChange={(v) => setShowSigLabels(v === true)} aria-label="Show labels before the reason, location, and contact lines" />
                              <span className="text-xs font-medium text-foreground">Show labels (Reason:, Location:, Contact:)</span>
                            </label>
                          </div>
                        )}

                        {/* ─── PLACED ITEMS ─── */}
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Placed items</span>
                            <span className="text-xs font-bold text-primary tabular-nums">{items.length}</span>
                          </div>
                          {items.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground mt-1">Nothing placed yet. Click the page preview to place the selected item — drag any placed item to fine-tune it.</p>
                          ) : (
                            <ul className="mt-2 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              {items.map((it) => {
                                const Icon = ITEM_ICON[it.kind];
                                return (
                                  <li key={it.id} className="flex items-center gap-2 rounded-md border border-border/60 bg-background px-2.5 py-2">
                                    <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                                    <span className="flex-1 min-w-0 text-xs font-semibold text-foreground truncate">{itemLabel(it)}</span>
                                    <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">Page {it.page}</span>
                                    <button
                                      type="button"
                                      onClick={() => removeItem(it.id)}
                                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-red-50 hover:text-red-500 transition-colors"
                                      aria-label={`Remove ${itemLabel(it)} on page ${it.page}`}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>

                        {/* Mobile settings pill */}
                        <button
                          type="button"
                          onClick={openSettingsNow}
                          className="lg:hidden fixed bottom-20 right-4 z-[180] inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold shadow-lg"
                        >
                          <Settings2 className="h-4 w-4" /> Settings
                        </button>
                      </div>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="The Best Free PDF Sign Tool" features={FEATURE_CARDS} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="Three Steps to a Signed PDF" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who Signs PDFs Here?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: FAQ — unified ToolLanding kit */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Sign Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Type, draw, or upload — flattened so it works in every reader.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <PenTool className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-sign/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
