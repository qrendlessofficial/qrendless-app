'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  PenTool,
  Calendar,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Trash2,
  Upload,
  Image,
  Type,

  Shield,
  MousePointerClick,
  Settings2,
  FileDown,
  FileText,
  Globe,
  CheckCircle2,
  Download,
  RotateCw,
  ArrowLeft,
  ArrowRight,
} from '@/components/shared/sprite-icons';
import type { LucideIcon } from '@/components/shared/sprite-icons';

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
  { value: 'signature', label: 'Signature', icon: PenTool, hint: 'Click the page to place your signature.' },
  { value: 'initials', label: 'Initials', icon: Type, hint: 'Click the page to place your initials.' },
  { value: 'date', label: 'Date', icon: Calendar, hint: 'Click the page to place the date stamp.' },
  { value: 'check', label: 'Check mark', icon: Check, hint: 'Click the page to stamp a check mark.' },
  { value: 'cross', label: 'Cross mark', icon: X, hint: 'Click the page to stamp a cross mark.' },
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

const INKS: { hex: string; label: string }[] = [
  { hex: '#111827', label: 'Black' },
  { hex: '#1D4ED8', label: 'Blue' },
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

// ─── Remembered signature / initials (localStorage, private-browsing safe) ────
const LS_SIG_KEY = 'qrendless-saved-signature';
const LS_INIT_KEY = 'qrendless-saved-initials';

type SavedSigPayload =
  | { mode: 'type'; text: string; size: number; color: string }
  | { mode: 'draw'; dataUrl: string; w: number; h: number }
  | { mode: 'upload'; dataUrl: string; w: number; h: number };

function readSavedPayload(key: string): SavedSigPayload | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSigPayload;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.mode === 'type' && typeof parsed.text === 'string' && parsed.text.length > 0) return parsed;
    if ((parsed.mode === 'draw' || parsed.mode === 'upload') && typeof parsed.dataUrl === 'string' && parsed.dataUrl.startsWith('data:image')) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeSavedPayload(key: string, payload: SavedSigPayload): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // private browsing or storage full — remembering is best-effort
  }
}

function clearSavedPayload(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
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

  // Remembered signature / initials (restored from localStorage on mount)
  const [savedSignature, setSavedSignature] = useState<SavedSigPayload | null>(null);
  const [savedInitials, setSavedInitials] = useState<SavedSigPayload | null>(null);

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

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) closeSettingsNow();
  }, [files.length, hasResult]);

  // ─── Remembered signature / initials: read localStorage on mount ───────────
  useEffect(() => {
    setSavedSignature(readSavedPayload(LS_SIG_KEY));
    setSavedInitials(readSavedPayload(LS_INIT_KEY));
  }, []);

  // ─── Save-on-create + restore + forget (localStorage, best-effort) ─────────
  const rememberSignature = useCallback((payload: SavedSigPayload) => {
    writeSavedPayload(LS_SIG_KEY, payload);
    setSavedSignature(payload);
  }, []);

  const rememberInitials = useCallback((payload: SavedSigPayload) => {
    writeSavedPayload(LS_INIT_KEY, payload);
    setSavedInitials(payload);
  }, []);

  const useSavedSignature = useCallback(() => {
    const s = savedSignature;
    if (!s) return;
    if (s.mode === 'type') {
      setSigMode('type');
      setTypedName(s.text);
      setSigTextSize(s.size);
      setInkHex(s.color);
    } else if (s.mode === 'draw') {
      setSigMode('draw');
      setDrawnSig({ dataUrl: s.dataUrl, w: s.w, h: s.h });
    } else {
      setSigMode('upload');
      setUploadedSig({ dataUrl: s.dataUrl, w: s.w, h: s.h });
    }
    setCanvasError(null);
  }, [savedSignature]);

  const useSavedInitials = useCallback(() => {
    const s = savedInitials;
    if (!s) return;
    if (s.mode === 'type') {
      setInitMode('type');
      setInitText(s.text);
      setInitTextSize(s.size);
      setInkHex(s.color);
    } else {
      setInitMode('draw');
      setInitDrawn({ dataUrl: s.dataUrl, w: s.w, h: s.h });
    }
    setCanvasError(null);
  }, [savedInitials]);

  const forgetSavedSignature = useCallback(() => {
    clearSavedPayload(LS_SIG_KEY);
    setSavedSignature(null);
  }, []);

  const forgetSavedInitials = useCallback(() => {
    clearSavedPayload(LS_INIT_KEY);
    setSavedInitials(null);
  }, []);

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
  }, [resetResult]);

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
      switch (item.kind) {
        case 'typed':
        case 'initials-typed':
        case 'date': {
          if (!item.text) break;
          ctx.save();
          ctx.font = `italic ${Math.max(6, item.size * S)}px "Times New Roman", Times, serif`;
          ctx.textBaseline = 'alphabetic';
          const textW = ctx.measureText(item.text).width / S;
          const g = typedGeom(item, pW, pH, textW);
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, g.x * S, (pH - g.baseline) * S);
          if (item.kind === 'typed') {
            // Signature appearance detail lines under the typed signature.
            const details = signatureDetailLines();
            let dy = g.baseline - item.size * 0.35 - 10;
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
          }
          ctx.restore();
          break;
        }
        case 'image':
        case 'initials-image': {
          const img = getImage(item.dataUrl);
          if (!img) break;
          const g = imageGeom(item, pW, pH);
          ctx.drawImage(img, g.x * S, (pH - g.y) * S, g.w * S, g.h * S);
          if (item.kind === 'image') {
            // Signature appearance detail lines under the signature image.
            const details = signatureDetailLines();
            let dy = g.y - g.h - 10;
            ctx.save();
            ctx.font = `${Math.max(4, 7 * S)}px Helvetica, Arial, sans-serif`;
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = item.color;
            for (const line of details) {
              const clean = sanitizeWinAnsi(line);
              if (clean) ctx.fillText(clean, g.x * S, (pH - Math.max(6, dy)) * S);
              dy -= 10;
            }
            ctx.restore();
          }
          break;
        }
        case 'check':
        case 'cross': {
          const g = boxGeom(item, pW, pH);
          const lines = item.kind === 'check' ? checkLines(g.x, g.y, item.s) : crossLines(g.x, g.y, item.s);
          ctx.save();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = Math.max(1.5, 3 * S);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const seg of lines) {
            ctx.beginPath();
            ctx.moveTo(seg.a.x * S, (pH - seg.a.y) * S);
            ctx.lineTo(seg.b.x * S, (pH - seg.b.y) * S);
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

  const handleOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isProcessing || isRendering) return;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    if (items.length >= MAX_ITEMS) {
      setCanvasError('Too many placed items. Remove some first.');
      return;
    }
    const id = ++idRef.current;
    let item: SignItem | null = null;
    if (placeKind === 'signature') {
      if (sigMode === 'type') {
        const name = typedName.trim();
        if (!name) {
          setCanvasError('Type your name first, then click on the page.');
          return;
        }
        item = { id, page: pageNum, kind: 'typed', x: pt.x, y: pt.y, text: name, size: sigTextSize, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0 };
        // Successful creation → remember the signature for next time.
        rememberSignature({ mode: 'type', text: name, size: sigTextSize, color: inkHex });
      } else {
        const sig = sigMode === 'draw' ? drawnSig : uploadedSig;
        if (!sig) {
          setCanvasError(sigMode === 'draw' ? 'Draw your signature on the pad first.' : 'Upload a signature image first.');
          return;
        }
        item = { id, page: pageNum, kind: 'image', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: sig.dataUrl, wPt: sigWidthPt, aspect: sig.h / Math.max(1, sig.w), s: 0 };
      }
    } else if (placeKind === 'initials') {
      if (initMode === 'type') {
        const text = initText.trim();
        if (!text) {
          setCanvasError('Type your initials first, then click on the page.');
          return;
        }
        item = { id, page: pageNum, kind: 'initials-typed', x: pt.x, y: pt.y, text, size: initTextSize, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0 };
        // Successful creation → remember the initials for next time.
        rememberInitials({ mode: 'type', text, size: initTextSize, color: inkHex });
      } else {
        const ini = initDrawn;
        if (!ini) {
          setCanvasError('Draw your initials on the pad first.');
          return;
        }
        item = { id, page: pageNum, kind: 'initials-image', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: ini.dataUrl, wPt: initWidthPt, aspect: ini.h / Math.max(1, ini.w), s: 0 };
      }
    } else if (placeKind === 'date') {
      item = { id, page: pageNum, kind: 'date', x: pt.x, y: pt.y, text: dateValue.trim() || todayIso(), size: DATE_SIZE, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: 0 };
    } else if (placeKind === 'check') {
      item = { id, page: pageNum, kind: 'check', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: CHECK_SIZE };
    } else {
      item = { id, page: pageNum, kind: 'cross', x: pt.x, y: pt.y, text: '', size: 0, color: inkHex, dataUrl: '', wPt: 0, aspect: 0, s: CHECK_SIZE };
    }
    setCanvasError(null);
    setItems((prev) => [...prev, item as SignItem]);
  }, [clientToPdf, dateValue, drawnSig, inkHex, initDrawn, initMode, initText, initTextSize, initWidthPt, isProcessing, isRendering, items.length, pageNum, placeKind, rememberInitials, rememberSignature, sigMode, sigTextSize, sigWidthPt, typedName, uploadedSig]);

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
    // Successful creation → remember the signature for next time.
    rememberSignature({ mode: 'draw', dataUrl: sigDataUrl, w: c.width, h: c.height });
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
    // Successful creation → remember the initials for next time.
    rememberInitials({ mode: 'draw', dataUrl: iniDataUrl, w: c.width, h: c.height });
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
    // Successful creation → remember the signature image for next time.
    rememberSignature({ mode: 'upload', dataUrl, w: dims.w, h: dims.h });
  }, [rememberSignature]);

  // ─── Item management ───────────────────────────────────────────────────────
  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setCanvasError(null);
  }, []);

  const undoLast = useCallback(() => {
    setItems((prev) => {
      for (let i = prev.length - 1; i >= 0; i -= 1) {
        if (prev[i].page === pageNum) {
          const copy = prev.slice();
          copy.splice(i, 1);
          return copy;
        }
      }
      return prev;
    });
    setCanvasError(null);
  }, [pageNum]);

  // ─── Apply: flatten everything into the PDF with pdf-lib ───────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || items.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, StandardFonts, rgb, LineCapStyle } = await import('pdf-lib');
      setProgress(12);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const scriptFont = await doc.embedFont(StandardFonts.TimesRomanItalic);
      const detailFont = await doc.embedFont(StandardFonts.Helvetica);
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
            const textW = scriptFont.widthOfTextAtSize(text, item.size);
            const g = typedGeom(item, W, H, textW);
            pg.drawText(text, { x: g.x, y: g.baseline, size: item.size, font: scriptFont, color: rgb(ink.r, ink.g, ink.b) });
            if (item.kind === 'typed') {
              // Signature appearance detail lines under the typed signature.
              let dy = g.baseline - item.size * 0.35 - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) pg.drawText(clean, { x: g.x, y: Math.max(6, dy), size: 7, font: detailFont, color: rgb(ink.r, ink.g, ink.b) });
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
            pg.drawImage(embedded, { x: g.x, y: g.y - g.h, width: g.w, height: g.h });
            if (item.kind === 'image') {
              // Signature appearance detail lines under the signature image.
              let dy = g.y - g.h - 10;
              for (const line of signatureDetailLines()) {
                const clean = sanitizeWinAnsi(line);
                if (clean) pg.drawText(clean, { x: g.x, y: Math.max(6, dy), size: 7, font: detailFont, color: rgb(ink.r, ink.g, ink.b) });
                dy -= 10;
              }
            }
            break;
          }
          case 'check':
          case 'cross': {
            const g = boxGeom(item, W, H);
            const lines = item.kind === 'check' ? checkLines(g.x, g.y, item.s) : crossLines(g.x, g.y, item.s);
            for (const seg of lines) {
              pg.drawLine({
                start: { x: seg.a.x, y: seg.a.y },
                end: { x: seg.b.x, y: seg.b.y },
                thickness: 3,
                color: rgb(ink.r, ink.g, ink.b),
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
    setSigReason('');
    setSigLocation('');
    setSigContact('');
    setShowSigLabels(true);
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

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
              <div className="max-w-3xl mx-auto">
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
                        {/* Page nav + per-page item actions */}
                        <div className="flex items-center justify-center gap-2 py-2 px-3 border-b border-white/15 bg-black/10 shrink-0 flex-wrap">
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
                            onClick={undoLast}
                            disabled={pageItems.length === 0}
                            className={navBtnCls}
                            aria-label="Remove the last item placed on this page"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Undo
                          </button>
                          {isRendering && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          )}
                        </div>
                        {/* Page canvas + placement overlay */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            <canvas
                              ref={overlayRef}
                              className="absolute inset-0 cursor-copy touch-none"
                              style={{ touchAction: 'none' }}
                              onPointerDown={handleOverlayPointerDown}
                              aria-label={`Signature placement layer for page ${pageNum}. Click to place the selected item.`}
                            />
                          </div>
                        </div>
                        {/* Placement hint / inline error */}
                        <div className="shrink-0 px-3 py-1.5 border-t border-white/10 bg-black/10 min-h-[30px] flex items-center justify-center">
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
                    }
                    rightPane={
                      <div className="w-full space-y-5">
                        {/* What to place */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">What to place</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Pick what to add, then click the page preview.</p>
                          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="What to place">
                            {PLACE_META.map((p) => (
                              <button
                                key={p.value}
                                type="button"
                                role="radio"
                                aria-checked={placeKind === p.value}
                                onClick={() => setPlaceKind(p.value)}
                                className={
                                  'inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ' +
                                  (placeKind === p.value
                                    ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                    : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                }
                              >
                                <p.icon className="h-4 w-4" /> {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Signature options */}
                        {placeKind === 'signature' && (
                          <div className="rounded-lg border border-border/60 bg-muted/30 dark:bg-muted/10 p-3 space-y-3">
                            {savedSignature && (
                              <div className="rounded-lg border border-primary/40 bg-primary/5 px-2.5 py-2 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={useSavedSignature}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary hover:underline"
                                    aria-label="Use saved signature"
                                  >
                                    <Check className="h-3.5 w-3.5" /> Use saved signature
                                  </button>
                                  <button
                                    type="button"
                                    onClick={forgetSavedSignature}
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-red-50 hover:text-red-500 transition-colors"
                                    aria-label="Forget saved signature"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <p className="text-[10px] text-muted-foreground leading-snug">Remembered on this device for next time.</p>
                              </div>
                            )}
                            <div>
                              <div className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-1.5">Signature style</div>
                              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Signature style">
                                {SIG_MODES.map((m) => (
                                  <button
                                    key={m.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={sigMode === m.value}
                                    onClick={() => setSigMode(m.value)}
                                    className={
                                      'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
                                      (sigMode === m.value
                                        ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                    }
                                  >
                                    {m.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {sigMode === 'type' && (
                              <div>
                                <label htmlFor="sign-name" className="block text-[11px] font-bold uppercase tracking-wider text-foreground mb-1">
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
                                <p className="text-[11px] text-muted-foreground mt-1">Drawn in italic script, like a handwritten signature.</p>
                              </div>
                            )}

                            {sigMode === 'draw' && (
                              <div className="space-y-2">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Signature pad</div>
                                <div className="rounded-xl border border-border bg-white p-2">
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
                                  <Button type="button" variant="outline" onClick={clearPad} className="h-10 rounded-full px-4 text-xs">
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
                              <div className="space-y-2">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Signature image</div>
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
                                <Button type="button" variant="outline" onClick={() => sigFileRef.current?.click()} className="h-10 rounded-full px-4 text-xs">
                                  <Upload className="h-3.5 w-3.5" /> Upload PNG or JPG
                                </Button>
                                {uploadedSig ? (
                                  <div className="flex items-center gap-2">
                                    <img src={uploadedSig.dataUrl} alt="Uploaded signature preview" className="h-12 rounded border border-border bg-white object-contain px-1" />
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                                      <Check className="h-3.5 w-3.5" /> Ready — click the page to place it
                                    </span>
                                  </div>
                                ) : (
                                  <p className="text-[11px] text-muted-foreground">A photo or scan of your signature on white paper works best.</p>
                                )}
                              </div>
                            )}

                            {(sigMode === 'draw' || sigMode === 'upload') && (
                              <div>
                                <div className="flex items-center justify-between">
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Signature width</div>
                                  <span className="text-[11px] font-bold text-primary tabular-nums">{sigWidthPt} pt</span>
                                </div>
                                <Slider
                                  value={[sigWidthPt]}
                                  min={80}
                                  max={240}
                                  step={5}
                                  onValueChange={(v) => setSigWidthPt(v[0] ?? 140)}
                                  className="mt-2.5"
                                  aria-label="Placed signature width in points"
                                />
                                <p className="text-[11px] text-muted-foreground mt-1">How wide the placed signature is. Height keeps the original shape.</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Initials options — separate maker next to the signature */}
                        {placeKind === 'initials' && (
                          <div className="rounded-lg border border-border/60 bg-muted/30 dark:bg-muted/10 p-3 space-y-3">
                            {savedInitials && (
                              <div className="rounded-lg border border-primary/40 bg-primary/5 px-2.5 py-2 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={useSavedInitials}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary hover:underline"
                                    aria-label="Use saved initials"
                                  >
                                    <Check className="h-3.5 w-3.5" /> Use saved initials
                                  </button>
                                  <button
                                    type="button"
                                    onClick={forgetSavedInitials}
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-red-50 hover:text-red-500 transition-colors"
                                    aria-label="Forget saved initials"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <p className="text-[10px] text-muted-foreground leading-snug">Remembered on this device for next time.</p>
                              </div>
                            )}
                            <div>
                              <div className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-1.5">Initials style</div>
                              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Initials style">
                                {INIT_MODES.map((m) => (
                                  <button
                                    key={m.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={initMode === m.value}
                                    onClick={() => setInitMode(m.value)}
                                    className={
                                      'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
                                      (initMode === m.value
                                        ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                    }
                                  >
                                    {m.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {initMode === 'type' && (
                              <div>
                                <label htmlFor="init-text" className="block text-[11px] font-bold uppercase tracking-wider text-foreground mb-1">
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
                                <p className="text-[11px] text-muted-foreground mt-1">Drawn in italic script, smaller than the signature.</p>
                              </div>
                            )}

                            {initMode === 'draw' && (
                              <div className="space-y-2">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Initials pad</div>
                                <div className="rounded-xl border border-border bg-white p-2">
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
                                  <Button type="button" variant="outline" onClick={clearInitPad} className="h-10 rounded-full px-4 text-xs">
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

                            <div>
                              <div className="flex items-center justify-between">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">{initMode === 'type' ? 'Initials size' : 'Initials width'}</div>
                                <span className="text-[11px] font-bold text-primary tabular-nums">{initMode === 'type' ? `${initTextSize} pt` : `${initWidthPt} pt`}</span>
                              </div>
                              <Slider
                                value={[initMode === 'type' ? initTextSize : initWidthPt]}
                                min={initMode === 'type' ? 8 : 40}
                                max={initMode === 'type' ? 24 : 140}
                                step={initMode === 'type' ? 1 : 5}
                                onValueChange={(v) => (initMode === 'type' ? setInitTextSize(v[0] ?? 12) : setInitWidthPt(v[0] ?? 70))}
                                className="mt-2.5"
                                aria-label="Placed initials size in points"
                              />
                              <p className="text-[11px] text-muted-foreground mt-1">Initials start smaller than the signature so they fit tight margins.</p>
                            </div>
                          </div>
                        )}

                        {/* Date options */}
                        {placeKind === 'date' && (
                          <div>
                            <label htmlFor="sign-date" className="block text-[11px] font-bold uppercase tracking-wider text-foreground mb-1">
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

                        {/* Check / Cross hint */}
                        {(placeKind === 'check' || placeKind === 'cross') && (
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            Click the page to stamp a {placeKind === 'check' ? 'check' : 'cross'} mark. The ink color below applies.
                          </p>
                        )}

                        {/* Ink color */}
                        {showInk && (
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Ink color</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Used for the typed signature, date stamp, and marks.</p>
                            <div className="flex items-center gap-2" role="radiogroup" aria-label="Ink color">
                              {INKS.map((i) => (
                                <button
                                  key={i.hex}
                                  type="button"
                                  role="radio"
                                  aria-checked={inkHex === i.hex}
                                  onClick={() => setInkHex(i.hex)}
                                  className={
                                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                    (inkHex === i.hex
                                      ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                      : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                  }
                                >
                                  <span className="h-3.5 w-3.5 rounded-full border border-border/40" style={{ backgroundColor: i.hex }} aria-hidden="true" />
                                  {i.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Typed signature size */}
                        {placeKind === 'signature' && sigMode === 'type' && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Signature size</div>
                              <span className="text-[11px] font-bold text-primary tabular-nums">{sigTextSize} pt</span>
                            </div>
                            <Slider
                              value={[sigTextSize]}
                              min={12}
                              max={36}
                              step={1}
                              onValueChange={(v) => setSigTextSize(v[0] ?? 20)}
                              className="mt-2.5"
                              aria-label="Typed signature size in points"
                            />
                            <p className="text-[11px] text-muted-foreground mt-1">Bigger looks like a confident signature; smaller fits tight lines.</p>
                          </div>
                        )}

                        {/* Signature appearance details (drawn under every signature) */}
                        {placeKind === 'signature' && (
                          <div className="rounded-lg border border-border/60 p-3 space-y-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Signature details</div>
                            <p className="text-[11px] text-muted-foreground leading-snug">Optional lines drawn under every signature you place, like Acrobat's signature appearance.</p>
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

                        {/* Placed items */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Placed items</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{items.length}</span>
                          </div>
                          {items.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground mt-1">Nothing placed yet. Click the page preview to place the selected item.</p>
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
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
                  {FEATURE_CARDS.map((f, i) => (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-muted/20">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a Signed PDF</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4 sm:p-5">
                        <s.icon className="h-6 w-6 text-primary mb-3" />
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Signs PDFs Here?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USE_CASES.map((u, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4">
                        <u.icon className="h-5 w-5 text-primary mb-2" />
                        <h3 className="text-sm font-bold text-foreground mb-1">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Common Questions</h2>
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

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Sign Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Type, draw, or upload — flattened so it works in every reader.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
