'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Brush,
  PenTool,
  StickyNote,
  Square,
  Circle,
  Minus,
  ArrowRight,
  Undo2,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,

  Shield,
  Layers,
  MousePointerClick,
  Settings2,
  FileDown,
  FileText,
  Globe,
  Move,
  CheckCircle2,
  RotateCw,
  ArrowLeft,
  Check,
  X,
  Spline,
  Type,
} from '@/components/shared/sprite-icons';
import type { LucideIcon } from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Brush, title: 'Nine Markup Tools', desc: 'Highlight areas, draw rectangles and ellipses, add lines and arrows, sketch freehand ink, strike through text or squiggle-under it, and drop sticky notes — all on one page preview.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Layers, title: 'Flattened Marks', desc: 'Marks are drawn into the page content, not added as removable comments. Every PDF reader shows them exactly as you drew them — on screen and on paper.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the marks, all inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: MousePointerClick, title: 'Undo Until It Is Right', desc: 'Nothing changes until you click Apply. Remove the last mark or clear the whole page, redraw as often as you like, then download one clean file.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears instantly. Your file stays on your device.' },
  { icon: Brush, title: '2. Mark Up the Pages', desc: 'Pick a tool and a color, then drag on the page to highlight, draw, or sketch. Click to drop a sticky note. Flip pages to keep going.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Apply Marks & Download". pdf-lib draws every mark into the pages as real vector content. Then download the finished PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Review & Feedback', desc: 'Mark up drafts and contracts: highlight the clauses that matter, arrow the fixes, and note your questions for the author.' },
  { icon: StickyNote, name: 'Study Notes', desc: 'Highlight key passages and add short notes while you study. The marks print with the page, so paper copies keep your notes too.' },
  { icon: PenTool, name: 'Design Sign-Offs', desc: 'Circle the approved option, sketch corrections over mockups, and send one annotated file instead of ten screenshots.' },
  { icon: Move, name: 'Team Handoffs', desc: 'Point at the exact spot with an arrow and a note so teammates know what to change without a meeting.' },
  { icon: Globe, name: 'Client Approvals', desc: 'Send clients a marked-up PDF they can open anywhere. Flattened marks cannot be accidentally deleted from the file.' },
  { icon: CheckCircle2, name: 'Checklist Printing', desc: 'Highlight the items that still need work and note deadlines before you print — the marks come out of the printer with the page.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF annotate tool free and private?', a: 'Yes, it is 100% free with no signup and no watermark. Your PDF never leaves your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.' },
  { q: 'Are the marks flattened into the PDF?', a: 'Yes. Marks are drawn straight into the page content as vector graphics and text, so they show in every PDF reader and print exactly as you drew them. They are not movable comment annotations.' },
  { q: 'Can I undo marks before download?', a: 'Yes. Nothing is written into the file until you click "Apply Marks & Download". "Undo" removes the last mark on the current page and "Clear page" removes all of them, so you can redraw as often as you like.' },
  { q: 'Does it work on scanned PDFs?', a: 'Yes. Scanned pages render as images and your marks are drawn on top of them. Highlights sit over the scan, so they work the same way as on text pages.' },
  { q: 'Does it work on mobile?', a: 'Yes. Draw with your finger or a stylus — the canvas ignores accidental scroll while you draw. Open the Settings pill to pick tools and colors, then apply and download as usual.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

interface Pt {
  x: number;
  y: number;
}

type MarkType = 'highlight' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'pen' | 'note' | 'strike' | 'squiggly';

interface AnnotMark {
  id: number;
  page: number;
  type: MarkType;
  color: string;
  width: number;
  opacity: number;
  fontSize: number;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  points: Pt[];
}

interface DraftShape {
  type: Exclude<MarkType, 'note'>;
  start: Pt;
  current: Pt;
  points: Pt[];
}

interface NoteDraft {
  x: number;
  y: number;
  text: string;
}

const MAX_MARKS = 500;

const TOOL_META: { value: MarkType; label: string; icon: LucideIcon; hint: string }[] = [
  { value: 'highlight', label: 'Highlight', icon: Brush, hint: 'Drag on the page to highlight an area.' },
  { value: 'rect', label: 'Rectangle', icon: Square, hint: 'Drag to draw a rectangle outline.' },
  { value: 'ellipse', label: 'Ellipse', icon: Circle, hint: 'Drag to draw an ellipse outline.' },
  { value: 'line', label: 'Line', icon: Minus, hint: 'Drag to draw a straight line.' },
  { value: 'strike', label: 'Strikethrough', icon: Type, hint: 'Drag over text to strike a line through the middle.' },
  { value: 'squiggly', label: 'Squiggly underline', icon: Spline, hint: 'Drag along the text to draw a small wavy underline at the bottom of the mark.' },
  { value: 'arrow', label: 'Arrow', icon: ArrowRight, hint: 'Drag to draw a line with an arrowhead at the end.' },
  { value: 'pen', label: 'Pen', icon: PenTool, hint: 'Press and drag to sketch freehand ink.' },
  { value: 'note', label: 'Note', icon: StickyNote, hint: 'Click where the note goes, then type the text.' },
];

const COLORS: { hex: string; name: string; check: string }[] = [
  { hex: '#FDE047', name: 'Yellow', check: '#111827' },
  { hex: '#EF4444', name: 'Red', check: '#FFFFFF' },
  { hex: '#22C55E', name: 'Green', check: '#FFFFFF' },
  { hex: '#3B82F6', name: 'Blue', check: '#FFFFFF' },
  { hex: '#111827', name: 'Black', check: '#FFFFFF' },
];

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

function wrapPdfText(text: string, measure: (s: string) => number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const test = `${line} ${words[i]}`;
      if (measure(test) <= maxW) {
        line = test;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

function draftToMark(d: DraftShape, page: number, color: string, width: number, opacity: number, fontSize: number, id: number): AnnotMark {
  const base: AnnotMark = {
    id,
    page,
    type: d.type,
    color,
    width,
    opacity,
    fontSize,
    text: '',
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    points: [],
  };
  if (d.type === 'highlight' || d.type === 'rect' || d.type === 'ellipse' || d.type === 'strike' || d.type === 'squiggly') {
    base.x = Math.min(d.start.x, d.current.x);
    base.y = Math.min(d.start.y, d.current.y);
    base.w = Math.abs(d.current.x - d.start.x);
    base.h = Math.abs(d.current.y - d.start.y);
  } else if (d.type === 'line' || d.type === 'arrow') {
    base.x1 = d.start.x;
    base.y1 = d.start.y;
    base.x2 = d.current.x;
    base.y2 = d.current.y;
  } else if (d.type === 'pen') {
    base.points = d.points.length > 0 ? d.points : [d.start];
  }
  return base;
}

function arrowHeadLines(x1: number, y1: number, x2: number, y2: number, width: number): Array<{ a: Pt; b: Pt }> {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const headLen = Math.max(8, width * 3.5);
  const out: Array<{ a: Pt; b: Pt }> = [];
  for (const off of [Math.PI - 0.44, Math.PI + 0.44]) {
    out.push({
      a: { x: x2, y: y2 },
      b: { x: x2 + headLen * Math.cos(ang + off), y: y2 + headLen * Math.sin(ang + off) },
    });
  }
  return out;
}

function penSegments(pts: Pt[]): Array<{ a: Pt; b: Pt }> {
  const out: Array<{ a: Pt; b: Pt }> = [];
  for (let i = 1; i < pts.length; i += 1) out.push({ a: pts[i - 1], b: pts[i] });
  return out;
}

// Squiggly underline: small zigzag wave along the bottom edge of the marked
// rect (~3 pt amplitude, ~8 pt half-waves). Shared by the canvas preview and
// the pdf-lib output so both render the same wave.
function squiggleSegments(x: number, y: number, w: number): Array<{ a: Pt; b: Pt }> {
  const out: Array<{ a: Pt; b: Pt }> = [];
  const width = Math.max(1, w);
  const amp = 3;
  const step = 8;
  let cx = x;
  let cy = y;
  let up = true;
  while (cx < x + width) {
    const nx = Math.min(x + width, cx + step);
    const ny = up ? y + amp : y;
    out.push({ a: { x: cx, y: cy }, b: { x: nx, y: ny } });
    cx = nx;
    cy = ny;
    up = !up;
  }
  return out;
}

// Shared sticky-note layout (chip position + wrapped text lines) so the
// canvas preview and the pdf-lib output match.
function noteLayout(
  x: number,
  y: number,
  fontSize: number,
  text: string,
  measure: (s: string) => number,
  W: number,
  H: number
): { chip: number; nx: number; ny: number; tx: number; lines: string[] } {
  const chip = Math.max(10, fontSize);
  const nx = clampv(x, 0, Math.max(0, W - chip));
  const ny = clampv(y, chip, H);
  const tx = clampv(nx + chip + 4, 0, Math.max(0, W - 12));
  const wrapW = Math.max(40, Math.min(220, W - tx - 12));
  const lines = wrapPdfText(text, measure, wrapW).slice(0, 12);
  return { chip, nx, ny, tx, lines };
}

// ─── Canvas preview drawing ──────────────────────────────────────────────────

function drawMarkPreview(ctx: CanvasRenderingContext2D, m: AnnotMark, S: number, pH: number, pW: number) {
  const X = (v: number) => v * S;
  const Y = (v: number) => (pH - v) * S;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (m.type) {
    case 'highlight': {
      ctx.globalAlpha = m.opacity;
      ctx.fillStyle = m.color;
      ctx.fillRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
      break;
    }
    case 'rect': {
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.strokeRect(X(m.x), Y(m.y + m.h), Math.max(1, m.w * S), Math.max(1, m.h * S));
      break;
    }
    case 'ellipse': {
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.ellipse(X(m.x + m.w / 2), Y(m.y + m.h / 2), Math.max(1, (m.w / 2) * S), Math.max(1, (m.h / 2) * S), 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'line': {
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x1), Y(m.y1));
      ctx.lineTo(X(m.x2), Y(m.y2));
      ctx.stroke();
      break;
    }
    case 'strike': {
      // Straight line through the vertical middle of the marked rect.
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x), Y(m.y + m.h / 2));
      ctx.lineTo(X(m.x + m.w), Y(m.y + m.h / 2));
      ctx.stroke();
      break;
    }
    case 'squiggly': {
      // Small zigzag wave along the bottom edge of the marked rect.
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      for (const seg of squiggleSegments(m.x, m.y, m.w)) {
        ctx.beginPath();
        ctx.moveTo(X(seg.a.x), Y(seg.a.y));
        ctx.lineTo(X(seg.b.x), Y(seg.b.y));
        ctx.stroke();
      }
      break;
    }
    case 'arrow': {
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      ctx.beginPath();
      ctx.moveTo(X(m.x1), Y(m.y1));
      ctx.lineTo(X(m.x2), Y(m.y2));
      ctx.stroke();
      for (const seg of arrowHeadLines(m.x1, m.y1, m.x2, m.y2, m.width)) {
        ctx.beginPath();
        ctx.moveTo(X(seg.a.x), Y(seg.a.y));
        ctx.lineTo(X(seg.b.x), Y(seg.b.y));
        ctx.stroke();
      }
      break;
    }
    case 'pen': {
      ctx.strokeStyle = m.color;
      ctx.fillStyle = m.color;
      ctx.lineWidth = Math.max(1, m.width * S);
      if (m.points.length === 1) {
        ctx.beginPath();
        ctx.arc(X(m.points[0].x), Y(m.points[0].y), Math.max(1.5, (m.width / 2) * S), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(X(m.points[0].x), Y(m.points[0].y));
        for (let i = 1; i < m.points.length; i += 1) ctx.lineTo(X(m.points[i].x), Y(m.points[i].y));
        ctx.stroke();
      }
      break;
    }
    case 'note': {
      const lay = noteLayout(m.x, m.y, m.fontSize, sanitizeWinAnsi(m.text), (t) => {
        ctx.font = `${Math.max(6, m.fontSize * S)}px Helvetica, Arial, sans-serif`;
        return ctx.measureText(t).width / S;
      }, pW, pH);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = m.color;
      ctx.fillRect(X(lay.nx), Y(lay.ny), lay.chip * S, lay.chip * S);
      ctx.globalAlpha = 1;
      ctx.font = `${Math.max(6, m.fontSize * S)}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = '#111827';
      ctx.textBaseline = 'alphabetic';
      lay.lines.forEach((line, i) => {
        const baseline = clampv(lay.ny - m.fontSize * 0.85 - i * m.fontSize * 1.3, m.fontSize * 0.6, pH - 2);
        ctx.fillText(line, X(lay.tx), Y(baseline));
      });
      break;
    }
  }
  ctx.restore();
}

function drawPendingNote(ctx: CanvasRenderingContext2D, nd: NoteDraft, color: string, fontSize: number, S: number, pH: number, pW: number) {
  ctx.save();
  const chip = Math.max(10, fontSize);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = color;
  ctx.fillRect(nd.x * S, (pH - nd.y) * S, chip * S, chip * S);
  ctx.globalAlpha = 1;
  const clean = sanitizeWinAnsi(nd.text).trim();
  if (!clean) {
    ctx.restore();
    return;
  }
  ctx.font = `${Math.max(6, fontSize * S)}px Helvetica, Arial, sans-serif`;
  ctx.fillStyle = '#111827';
  ctx.textBaseline = 'alphabetic';
  const lay = noteLayout(nd.x, nd.y, fontSize, clean, (t) => ctx.measureText(t).width / S, pW, pH);
  lay.lines.forEach((line, i) => {
    const baseline = clampv(lay.ny - fontSize * 0.85 - i * fontSize * 1.3, fontSize * 0.6, pH - 2);
    ctx.fillText(line, lay.tx * S, (pH - baseline) * S);
  });
  ctx.restore();
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfAnnotateClient() {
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

  // Marks + settings
  const [marks, setMarks] = useState<AnnotMark[]>([]);
  const [tool, setTool] = useState<MarkType>('highlight');
  const [color, setColor] = useState<string>('#FDE047');
  const [strokeW, setStrokeW] = useState<number>(2);
  const [highlightOpacity, setHighlightOpacity] = useState<number>(35);
  const [noteFontSize, setNoteFontSize] = useState<number>(12);
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const draftRef = useRef<DraftShape | null>(null);
  const idRef = useRef(0);

  const originalFile = files[0] ?? null;
  const pageMarks = useMemo(() => marks.filter((m) => m.page === pageNum), [marks, pageNum]);
  const pagesWithMarks = useMemo(() => new Set(marks.map((m) => m.page)).size, [marks]);
  const activeToolMeta = TOOL_META.find((t) => t.value === tool) ?? TOOL_META[0];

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

  const nextMarkId = () => {
    idRef.current += 1;
    return idRef.current;
  };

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
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setCanvasError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setMarks([]);
    setNoteDraft(null);
    draftRef.current = null;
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
    setNoteDraft(null);
    draftRef.current = null;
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

  // ─── Overlay: draw the marks for the current page + live draft ─────────────
  const redrawOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    const vp = pageVpRef.current;
    const S = renderScaleRef.current;
    if (!overlay || vp.width <= 0 || vp.height <= 0 || S <= 0) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    for (const m of marks) {
      if (m.page === pageNum) drawMarkPreview(ctx, m, S, vp.height, vp.width);
    }
    const d = draftRef.current;
    if (d) {
      const temp = draftToMark(d, pageNum, color, strokeW, highlightOpacity / 100, noteFontSize, 0);
      drawMarkPreview(ctx, temp, S, vp.height, vp.width);
    }
    if (noteDraft) {
      drawPendingNote(ctx, noteDraft, color, noteFontSize, S, vp.height, vp.width);
    }
  }, [marks, pageNum, color, strokeW, highlightOpacity, noteFontSize, noteDraft]);

  useEffect(() => {
    redrawOverlay();
  }, [redrawOverlay, renderTick]);

  // ─── Pointer drawing on the overlay canvas ─────────────────────────────────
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
    const overlay = overlayRef.current;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!overlay || !pt) return;
    if (tool === 'note') {
      setNoteDraft({ x: pt.x, y: pt.y, text: '' });
      return;
    }
    try { overlay.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    draftRef.current = { type: tool, start: pt, current: pt, points: tool === 'pen' ? [pt] : [] };
    redrawOverlay();
  }, [clientToPdf, isProcessing, isRendering, noteFontSize, redrawOverlay, strokeW, tool]);

  const handleOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = draftRef.current;
    if (!d) return;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    d.current = pt;
    if (d.type === 'pen') {
      const last = d.points[d.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.8) d.points.push(pt);
    }
    redrawOverlay();
  }, [clientToPdf, redrawOverlay]);

  const handleOverlayPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = draftRef.current;
    if (!d) return;
    draftRef.current = null;
    const pt = clientToPdf(e.clientX, e.clientY);
    if (pt) d.current = pt;
    if (marks.length >= MAX_MARKS) {
      setCanvasError('Too many marks on this PDF. Apply or remove some first.');
      redrawOverlay();
      return;
    }
    const mark = draftToMark(d, pageNum, color, strokeW, highlightOpacity / 100, noteFontSize, nextMarkId());
    if ((mark.type === 'line' || mark.type === 'arrow') && Math.hypot(mark.x2 - mark.x1, mark.y2 - mark.y1) < 2) {
      redrawOverlay();
      return;
    }
    if ((mark.type === 'highlight' || mark.type === 'rect' || mark.type === 'ellipse' || mark.type === 'strike' || mark.type === 'squiggly') && mark.w < 1 && mark.h < 1) {
      redrawOverlay();
      return;
    }
    setCanvasError(null);
    setMarks((prev) => [...prev, mark]);
  }, [clientToPdf, color, highlightOpacity, marks.length, noteFontSize, pageNum, redrawOverlay, strokeW]);

  // ─── Sticky note inline input ──────────────────────────────────────────────
  const commitNote = useCallback(() => {
    if (!noteDraft) return;
    const text = noteDraft.text.trim();
    setNoteDraft(null);
    if (!text) return;
    if (marks.length >= MAX_MARKS) {
      setCanvasError('Too many marks on this PDF. Apply or remove some first.');
      return;
    }
    setCanvasError(null);
    setMarks((prev) => [
      ...prev,
      {
        id: nextMarkId(),
        page: pageNum,
        type: 'note',
        color,
        width: strokeW,
        opacity: 1,
        fontSize: noteFontSize,
        text,
        x: noteDraft.x,
        y: noteDraft.y,
        w: 0,
        h: 0,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        points: [],
      },
    ]);
  }, [color, marks.length, noteDraft, noteFontSize, pageNum, strokeW]);

  // ─── Undo / clear (per page) ───────────────────────────────────────────────
  const undoLast = useCallback(() => {
    setMarks((prev) => {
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

  const clearPage = useCallback(() => {
    setMarks((prev) => prev.filter((m) => m.page !== pageNum));
    setNoteDraft(null);
    setCanvasError(null);
  }, [pageNum]);

  // ─── Apply: flatten marks into the PDF with pdf-lib ────────────────────────
  const handleApply = useCallback(async () => {
    if (!originalFile || marks.length === 0 || numPages <= 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, StandardFonts, rgb, LineCapStyle } = await import('pdf-lib');
      setProgress(10);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();

      const byPage = new Map<number, AnnotMark[]>();
      for (const m of marks) {
        const list = byPage.get(m.page);
        if (list) list.push(m);
        else byPage.set(m.page, [m]);
      }
      const pageNos = Array.from(byPage.keys()).sort((a, b) => a - b).filter((n) => n >= 1 && n <= pages.length);

      for (let idx = 0; idx < pageNos.length; idx += 1) {
        const pageNo = pageNos[idx];
        const pg = pages[pageNo - 1];
        const { width: W, height: H } = pg.getSize();
        for (const m of byPage.get(pageNo) ?? []) {
          const col = hexToRgb(m.color);
          switch (m.type) {
            case 'highlight': {
              pg.drawRectangle({
                x: clampv(m.x, 0, W),
                y: clampv(m.y, 0, H),
                width: Math.max(1, m.w),
                height: Math.max(1, m.h),
                color: rgb(col.r, col.g, col.b),
                opacity: m.opacity,
              });
              break;
            }
            case 'rect': {
              pg.drawRectangle({
                x: clampv(m.x, 0, W),
                y: clampv(m.y, 0, H),
                width: Math.max(1, m.w),
                height: Math.max(1, m.h),
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: Math.max(0.5, m.width),
                borderOpacity: 1,
              });
              break;
            }
            case 'ellipse': {
              pg.drawEllipse({
                x: clampv(m.x + m.w / 2, 0, W),
                y: clampv(m.y + m.h / 2, 0, H),
                xScale: Math.max(1, m.w / 2),
                yScale: Math.max(1, m.h / 2),
                borderColor: rgb(col.r, col.g, col.b),
                borderWidth: Math.max(0.5, m.width),
                borderOpacity: 1,
              });
              break;
            }
            case 'line': {
              pg.drawLine({
                start: { x: m.x1, y: m.y1 },
                end: { x: m.x2, y: m.y2 },
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                lineCap: LineCapStyle.Round,
              });
              break;
            }
            case 'strike': {
              // Single line at mid-height of the marked rect.
              pg.drawLine({
                start: { x: clampv(m.x, 0, W), y: clampv(m.y + m.h / 2, 0, H) },
                end: { x: clampv(m.x + Math.max(1, m.w), 0, W), y: clampv(m.y + m.h / 2, 0, H) },
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                lineCap: LineCapStyle.Round,
              });
              break;
            }
            case 'squiggly': {
              // 4-6+ small line segments forming a wave (~3 pt amplitude) along
              // the bottom edge of the marked rect.
              for (const seg of squiggleSegments(clampv(m.x, 0, Math.max(0, W - 1)), clampv(m.y, 0, H), Math.max(1, m.w))) {
                pg.drawLine({
                  start: { x: seg.a.x, y: seg.a.y },
                  end: { x: seg.b.x, y: seg.b.y },
                  thickness: Math.max(0.5, m.width),
                  color: rgb(col.r, col.g, col.b),
                  lineCap: LineCapStyle.Round,
                });
              }
              break;
            }
            case 'arrow': {
              pg.drawLine({
                start: { x: m.x1, y: m.y1 },
                end: { x: m.x2, y: m.y2 },
                thickness: Math.max(0.5, m.width),
                color: rgb(col.r, col.g, col.b),
                lineCap: LineCapStyle.Round,
              });
              for (const seg of arrowHeadLines(m.x1, m.y1, m.x2, m.y2, m.width)) {
                pg.drawLine({
                  start: { x: seg.a.x, y: seg.a.y },
                  end: { x: seg.b.x, y: seg.b.y },
                  thickness: Math.max(0.5, m.width),
                  color: rgb(col.r, col.g, col.b),
                  lineCap: LineCapStyle.Round,
                });
              }
              break;
            }
            case 'pen': {
              if (m.points.length === 1) {
                pg.drawCircle(m.points[0].x, m.points[0].y, Math.max(1, m.width / 2), { color: rgb(col.r, col.g, col.b) });
              } else {
                for (const seg of penSegments(m.points)) {
                  pg.drawLine({
                    start: { x: seg.a.x, y: seg.a.y },
                    end: { x: seg.b.x, y: seg.b.y },
                    thickness: Math.max(0.5, m.width),
                    color: rgb(col.r, col.g, col.b),
                    lineCap: LineCapStyle.Round,
                  });
                }
              }
              break;
            }
            case 'note': {
              const clean = sanitizeWinAnsi(m.text).trim();
              const chipColor = hexToRgb(m.color);
              if (clean) {
                const lay = noteLayout(m.x, m.y, m.fontSize, clean, (t) => font.widthOfTextAtSize(t, m.fontSize), W, H);
                pg.drawRectangle({
                  x: lay.nx,
                  y: lay.ny - lay.chip,
                  width: lay.chip,
                  height: lay.chip,
                  color: rgb(chipColor.r, chipColor.g, chipColor.b),
                  opacity: 0.95,
                });
                lay.lines.forEach((line, i) => {
                  if (!line) return;
                  const baseline = clampv(lay.ny - m.fontSize * 0.85 - i * m.fontSize * 1.3, m.fontSize * 0.6, H - 2);
                  pg.drawText(line, { x: lay.tx, y: baseline, size: m.fontSize, font, color: rgb(0.07, 0.09, 0.15) });
                });
              } else {
                pg.drawRectangle({
                  x: clampv(m.x, 0, Math.max(0, W - 10)),
                  y: clampv(m.y - 10, 0, H),
                  width: 10,
                  height: 10,
                  color: rgb(chipColor.r, chipColor.g, chipColor.b),
                  opacity: 0.95,
                });
              }
              break;
            }
          }
        }
        setProgress(10 + Math.round(((idx + 1) / Math.max(1, pageNos.length)) * 85));
      }

      const outBytes = await doc.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-annotated.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while applying your marks. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [marks, numPages, originalFile]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'annotated.pdf';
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
    setMarks([]);
    setNoteDraft(null);
    draftRef.current = null;
    setCanvasError(null);
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || marks.length === 0;
  const noteDialogPos = useMemo(() => {
    const vp = pageVpRef.current;
    if (!noteDraft || vp.width <= 0 || vp.height <= 0) return { left: '10%', top: '10%' };
    const left = clampv((noteDraft.x / vp.width) * 100, 0, 58);
    const top = clampv(((vp.height - noteDraft.y) / vp.height) * 100, 0, 62);
    return { left: `${left}%`, top: `${top}%` };
  }, [noteDraft]);

  // ─── Toolbar button classes (match the site workspace style) ───────────────
  const navBtnCls =
    'inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<PenTool className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Annotate"
            tagline="Highlight areas, draw shapes and ink, and drop sticky notes on any PDF — flattened into the pages so every reader shows your marks. 100% browser-based; nothing is uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="max-w-2xl mx-auto">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF to annotate: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Highlights, drawings, and notes are added in your browser."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your annotated PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {marks.length} mark{marks.length === 1 ? '' : 's'} flattened · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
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
                        <div className="text-[10px] text-muted-foreground mb-0.5">Annotated</div>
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
                <PdfToolNavRail activeHref="/pdf-annotate/" />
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
                    title="Annotate PDF"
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
                    actionLabel="Apply Marks & Download"
                    onAction={handleApply}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      marks.length > 0
                        ? `${marks.length} mark${marks.length === 1 ? '' : 's'} on ${pagesWithMarks} page${pagesWithMarks === 1 ? '' : 's'} will be flattened into the PDF.`
                        : 'Drag on the page to add your first mark.'
                    }
                    infoText="Marks are drawn into the pages, so they show in every PDF reader. Nothing is uploaded."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Page nav + per-page mark actions */}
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
                            disabled={pageMarks.length === 0}
                            className={navBtnCls}
                            aria-label="Undo the last mark on this page"
                          >
                            <Undo2 className="h-3.5 w-3.5" /> Undo
                          </button>
                          <button
                            type="button"
                            onClick={clearPage}
                            disabled={pageMarks.length === 0}
                            className={navBtnCls}
                            aria-label="Clear all marks on this page"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Clear
                          </button>
                          {isRendering && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          )}
                        </div>
                        {/* Page canvas + markup overlay */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            <canvas
                              ref={overlayRef}
                              className="absolute inset-0 cursor-crosshair touch-none"
                              style={{ touchAction: 'none' }}
                              onPointerDown={handleOverlayPointerDown}
                              onPointerMove={handleOverlayPointerMove}
                              onPointerUp={handleOverlayPointerUp}
                              onPointerCancel={handleOverlayPointerUp}
                              aria-label={`Markup layer for page ${pageNum}. Drag to draw the selected shape on the page.`}
                            />
                            {noteDraft && (
                              <div
                                className="absolute z-30 w-52 sm:w-60 rounded-lg border border-border bg-background shadow-xl p-2.5 space-y-2"
                                style={{ left: noteDialogPos.left, top: noteDialogPos.top }}
                                role="dialog"
                                aria-label="New sticky note"
                              >
                                <Textarea
                                  autoFocus
                                  value={noteDraft.text}
                                  onChange={(e) => setNoteDraft({ ...noteDraft, text: e.target.value })}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') setNoteDraft(null);
                                  }}
                                  rows={2}
                                  placeholder="Type the note text…"
                                  className="min-h-[56px] text-xs"
                                  aria-label="Sticky note text"
                                />
                                <div className="flex gap-2">
                                  <Button type="button" onClick={commitNote} className="h-10 flex-1 rounded-md text-xs font-bold">
                                    <Check className="h-3.5 w-3.5" /> Add note
                                  </Button>
                                  <Button type="button" variant="outline" onClick={() => setNoteDraft(null)} className="h-10 rounded-md text-xs">
                                    <X className="h-3.5 w-3.5" /> Cancel
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Tool hint / inline error */}
                        <div className="shrink-0 px-3 py-1.5 border-t border-white/10 bg-black/10 min-h-[30px] flex items-center justify-center">
                          {canvasError ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-500/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                              {canvasError}
                            </span>
                          ) : (
                            <span className="text-[11px] text-white/80 text-center">
                              {activeToolMeta.hint} · {pageMarks.length} mark{pageMarks.length === 1 ? '' : 's'} on this page
                            </span>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-5">
                        {/* Markup tool */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Markup tool</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Pick a tool, then drag on the page. Note places text where you click.</p>
                          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Markup tool">
                            {TOOL_META.map((t) => (
                              <button
                                key={t.value}
                                type="button"
                                role="radio"
                                aria-checked={tool === t.value}
                                onClick={() => {
                                  setTool(t.value);
                                  setNoteDraft(null);
                                }}
                                className={
                                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ' +
                                  (tool === t.value
                                    ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                    : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                }
                              >
                                <t.icon className="h-3.5 w-3.5" /> {t.label}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1.5">{activeToolMeta.hint}</p>
                        </div>

                        {/* Color */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Color</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Shapes, lines, ink, and the note chip use this color.</p>
                          <div className="flex items-center gap-2" role="radiogroup" aria-label="Mark color">
                            {COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                role="radio"
                                aria-checked={color === c.hex}
                                aria-label={`${c.name} color`}
                                onClick={() => setColor(c.hex)}
                                className={
                                  'inline-flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform ' +
                                  (color === c.hex ? 'border-primary scale-110 shadow-sm' : 'border-border/60 hover:scale-105')
                                }
                                style={{ backgroundColor: c.hex }}
                              >
                                {color === c.hex && <Check className="h-4 w-4" style={{ color: c.check }} />}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Stroke width */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Stroke width</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{strokeW} pt</span>
                          </div>
                          <Slider
                            value={[strokeW]}
                            min={1}
                            max={8}
                            step={1}
                            onValueChange={(v) => setStrokeW(v[0] ?? 2)}
                            className="mt-2.5"
                            aria-label="Stroke width in points"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Outlines, lines, arrows, and pen ink use this width.</p>
                        </div>

                        {/* Highlight opacity */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Highlight opacity</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{highlightOpacity}%</span>
                          </div>
                          <Slider
                            value={[highlightOpacity]}
                            min={10}
                            max={60}
                            step={1}
                            onValueChange={(v) => setHighlightOpacity(v[0] ?? 35)}
                            className="mt-2.5"
                            aria-label="Highlight opacity in percent"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">How see-through the highlight fill is. Around 35% keeps text readable.</p>
                        </div>

                        {/* Note font size */}
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Note font size</div>
                            <span className="text-[11px] font-bold text-primary tabular-nums">{noteFontSize} pt</span>
                          </div>
                          <Slider
                            value={[noteFontSize]}
                            min={8}
                            max={24}
                            step={1}
                            onValueChange={(v) => setNoteFontSize(v[0] ?? 12)}
                            className="mt-2.5"
                            aria-label="Sticky note font size in points"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">Text size drawn beside the note chip.</p>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a Marked-Up PDF</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Marks Up PDFs?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Mark Up Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Highlights, shapes, ink, and notes — flattened so they show everywhere.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <PenTool className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Sign</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-annotate/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
