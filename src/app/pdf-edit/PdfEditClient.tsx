'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import { flushSync } from 'react-dom';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import {
  Download, Loader2, Settings2, Shield, MousePointerClick,
  FileDown, Eye, CheckCircle2, ArrowLeft, Eraser, PenTool,
  Type as TypeIcon, Image as ImageIcon, Pencil, Square, Circle,
  Slash, Undo2, Redo2, Trash2, Minus, Plus, Copy,
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Combine, Layers, Link as LinkIcon, List as ListIcon,
} from '@/components/shared/sprite-icons';
import {
  PdfSettingsPageNav,
  PdfSettingsZoom,
  PdfSettingsUndoRedo,
} from '@/components/shared/pdf-settings-controls';
import {
  PDF_FONTS, getFontById, getStandardFontEnum, getPreviewFontCss, FONT_FACE_CSS,
} from '@/lib/pdf-fonts';
import {
  extractPdfTextItems, findTextItemAt, findWordRangeAt, itemFontSize,
  groupItemsIntoLines, findLineNear, caretOffsetInLine,
  type PdfTextItem, type PdfTextLine,
} from '@/lib/pdf-text-items';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  { icon: TypeIcon, title: 'Edit Like Microsoft Word', desc: 'Click any text on the page and edit it in place, or click an empty spot and type. One-tap Title/Heading styles, bullet lists, clickable links, sixteen fonts, bold, italic, underline, alignment, size, and color — a real Word-style formatting bar.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Undo2, title: 'Undo Everything', desc: 'Every add, move, resize, restyle, and delete is recorded. Step back with Undo, forward with Redo, or use Ctrl+Z like in any desktop app.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'Fast on Huge Files', desc: 'Pages render on demand, one at a time, with cancelled stale renders — so even a 1000-page document stays smooth, with no lag and no memory build-up.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: TypeIcon, name: 'Fix a Wrong Word', desc: 'Click the old text, type the correction in the same spot, and save. The editor covers the original and places your new text at the same size and position.' },
  { icon: PenTool, name: 'Highlight Key Clauses', desc: 'Drag highlight boxes over the fees, dates, and obligations you want the other side to notice — or click a line of text to highlight it instantly.' },
  { icon: ImageIcon, name: 'Stamp a Logo', desc: 'Drop your company logo anywhere on the page, resize it, and save — an instant branded document without design software.' },
  { icon: Square, name: 'Remove Text or Images', desc: 'Click any text to remove it, or drag a whiteout box over content you want gone — old prices, images, signatures, anything.' },
  { icon: Pencil, name: 'Sketch a Correction', desc: 'Circle a typo with the ellipse tool, draw with the pen, and add a note. Reviewers see exactly what changed and where.' },
  { icon: Copy, name: 'Annotate Homework', desc: 'Teachers mark up essays: highlight the thesis, box the paragraph to restructure, and type comments in the margin.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from clipboard. The page opens in a clean preview — nothing else on screen.' },
  { icon: Pencil, title: '2. Edit Like Word', desc: 'Click text to edit or remove it, type new text with any font, drop in images, highlight, draw. Everything is movable, resizable, and undoable.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF". Your edits are drawn onto the original document and the finished file is ready to download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.' },
  { q: 'What can I do with the PDF editor?', a: 'Click existing text to edit it in place or remove it, add new text with 16 fonts and full Word-style formatting (bold, italic, underline, size, alignment, color), apply one-tap Title / Heading / Body styles, build bullet lists with Enter-to-continue, paste clickable links into text, insert images and logos, draw rectangles, ellipses, lines, and freehand pen strokes, drag semi-transparent highlight boxes, cover content with whiteout boxes, and move, resize, or delete anything you placed.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All editing and saving happens inside your browser using pdf-lib and pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How does editing existing text work?', a: 'Click any line of text: the whole line becomes one editable text box right where you clicked, with the cursor exactly under your pointer. Type, press Backspace, press Enter — just like Notepad or Word. The editor covers the original glyphs with a patch that matches the page background and grows as you type, so nothing looks duplicated. Backspacing everything removes the line completely; Ctrl+Z brings it back.' },
  { q: 'Can I undo a mistake?', a: 'Yes. Every change you commit — added, moved, resized, restyled, or deleted — is recorded. Click Undo to step back and Redo to step forward, or use Ctrl+Z and Ctrl+Shift+Z on your keyboard. The history remembers dozens of steps.' },
  { q: 'Can I edit different pages?', a: 'Yes. Use the page controls in the settings panel to jump to any page — page 1 or page 1000. Your objects stay on the page you drew them on. When you save, every page keeps its own edits.' },
  { q: 'Will the edited PDF keep its quality?', a: 'Yes. The editor draws your additions onto the original PDF with pdf-lib — the original pages are not re-rendered or recompressed. Your original text and images stay exactly as they were, and your additions are saved as clean vector shapes and text.' },
  { q: 'Which fonts can I use for added text?', a: 'Sixteen fonts: Helvetica, Times, and Courier with true bold and italic variants, plus premium Google fonts — Roboto, Inter, Poppins, Montserrat, Playfair Display, Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy, Lobster, Bebas Neue, Anton, and Oswald. Premium fonts are embedded into the saved file so the text looks right on every device.' },
];

// ─── Editor types ────────────────────────────────────────────────────────────
type EditTool = 'select' | 'text' | 'image' | 'rect' | 'ellipse' | 'line' | 'ink' | 'highlight' | 'whiteout';

interface EditObj {
  id: string;
  type: Exclude<EditTool, 'select'>;
  page: number;
  // all geometry stored as fractions of page width/height (top-left origin)
  x: number;
  y: number;
  w?: number;
  h?: number;
  x2?: number;
  y2?: number;
  points?: { x: number; y: number }[];
  color: string;
  strokeW?: number; // PDF points
  size?: number;    // font size in PDF points
  text?: string;
  opacity?: number; // highlight 0..1
  imageSrc?: string; // data URL (png or jpeg only)
  // Whiteout sampled from the page pixels behind the covered line, so an
  // edit on a colored page never shows a bright white patch ("background
  // added" bug). Defaults to white.
  coverColor?: string;
  // Word-style text properties
  fontId?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  // Clickable hyperlink (URI annotation on save) carried by this text object
  link?: string;
  // When this object is a whiteout paired with a replacement text object
  pairId?: string;
  // PowerPoint-style group: objects sharing a groupId select/move/delete together
  groupId?: string;
}

interface TextStyleState {
  fontId: string;
  size: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
}

const TOOL_META: { id: EditTool; label: string; icon: React.ComponentType<{ className?: string }>; hint: string }[] = [
  { id: 'select', label: 'Select', icon: MousePointerClick, hint: 'Click text to edit it · click an object to move it · drag empty space to multi-select' },
  { id: 'text', label: 'Text', icon: TypeIcon, hint: 'Click the page to type new text' },
  { id: 'image', label: 'Image', icon: ImageIcon, hint: 'Click the page to place an image' },
  { id: 'highlight', label: 'Highlight', icon: PenTool, hint: 'Click a line of text or drag a box to highlight' },
  { id: 'whiteout', label: 'Remove', icon: Eraser, hint: 'Click text to remove it, or drag a box to cover anything' },
  { id: 'ink', label: 'Pen', icon: Pencil, hint: 'Draw freehand with the mouse or finger' },
  { id: 'rect', label: 'Rect', icon: Square, hint: 'Drag to draw a rectangle' },
  { id: 'ellipse', label: 'Ellipse', icon: Circle, hint: 'Drag to draw an ellipse' },
  { id: 'line', label: 'Line', icon: Slash, hint: 'Drag to draw a straight line' },
];

const HIGHLIGHT_PRESETS = ['#fde047', '#facc15', '#86efac', '#7dd3fc', '#fda4af', '#d8b4fe', '#fdba74', '#e9d5ff'];

// ─── Google-Docs-style paragraph presets — one tap sets size + weight ──────
const TEXT_STYLE_PRESETS = [
  { id: 'title', label: 'Title', size: 28, bold: true },
  { id: 'subtitle', label: 'Subtitle', size: 20, bold: false },
  { id: 'heading', label: 'Heading', size: 18, bold: true },
  { id: 'subheading', label: 'Subheading', size: 15, bold: true },
  { id: 'body', label: 'Body', size: 14, bold: false },
  { id: 'small', label: 'Small', size: 11, bold: false },
] as const;

function matchStylePreset(size?: number, bold?: boolean): string {
  const s = Math.round(size ?? 14);
  const hit = TEXT_STYLE_PRESETS.find((p) => p.size === s && p.bold === !!bold);
  return hit ? hit.id : 'custom';
}

// ─── Notepad-style bullet lists — real "• " characters, WYSIWYG everywhere ─
const BULLET_PREFIX = '• ';
const BULLET_RE = /^•\s?/;

function toggleBulletLines(text: string): string {
  const lines = text.split('\n');
  const hasBullet = lines.some((l) => BULLET_RE.test(l));
  return lines
    .map((l) => (hasBullet ? l.replace(BULLET_RE, '') : l.trim() ? BULLET_PREFIX + l : l))
    .join('\n');
}

function looksLikeUrl(s: string): boolean {
  return /^(https?:\/\/|www\.)[^\s]+$/i.test(s.trim());
}

function normalizeUrl(s: string): string | null {
  const t = s.trim();
  if (!t || /\s/.test(t)) return null;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Cover rect that never lets the original line peek out: union of the stored
// cover with the paired replacement text's CURRENT box. While the replacement
// grows (typing, Enter), the cover grows with it — kills the "dual text" and
// "extra background" glitches at the root. Skipped when the pair moved away
// from its birth spot (the cover must keep covering the ORIGINAL location).
function whiteoutEffectiveRectPt(
  o: EditObj,
  pair: EditObj | undefined,
  pageW: number,
  pageH: number,
  measureLine: (line: string, obj: EditObj) => number,
  liveText?: string,
): { x: number; y: number; w: number; h: number } {
  const base = { x: o.x * pageW, y: o.y * pageH, w: (o.w ?? 0) * pageW, h: (o.h ?? 0) * pageH };
  if (!pair || pair.type !== 'text') return base;
  if (Math.abs(pair.x - o.x) > 0.05 || Math.abs(pair.y - o.y) > 0.06) return base;
  const text = liveText ?? pair.text ?? '';
  const lines = text.split('\n');
  const size = pair.size ?? 14;
  let maxW = 0;
  for (const l of lines) maxW = Math.max(maxW, measureLine(l, pair));
  const estW = Math.max(maxW, size) + size * 0.6;
  const estH = lines.length * size * 1.25 + size * 0.25;
  const x = Math.min(base.x, pair.x * pageW);
  const y = Math.min(base.y, pair.y * pageH);
  return {
    x,
    y,
    w: Math.max(base.w, pair.x * pageW + estW - x),
    h: Math.max(base.h, pair.y * pageH + estH - y),
  };
}

// Standard fonts (Helvetica/Times/Courier) can only encode the WinAnsi charset.
// Strip anything else so saving never crashes on emoji or exotic symbols.
function sanitizeWinAnsi(s: string): string {
  let out = '';
  for (const ch of s) {
    if (ch === '\t') { out += ' '; continue; }
    const code = ch.codePointAt(0) ?? 0;
    const ok = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)
      || '\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178'.includes(ch);
    if (ok) out += ch;
  }
  return out;
}

let objSeq = 0;
function makeObjId(): string {
  objSeq += 1;
  return `o${Date.now().toString(36)}${objSeq}`;
}

// Read an image file into a png/jpeg data URL, downscaling huge images so a
// 20 MP photo never balloons memory or the saved file size.
async function normalizeImageFile(file: File): Promise<{ dataUrl: string; w: number; h: number } | null> {
  if (!file.type.startsWith('image/')) return null;
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = rawUrl;
    });
    if (!img) return null;
    const MAX_EDGE = 1600;
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const keepOriginal = scale === 1 && (file.type === 'image/png' || file.type === 'image/jpeg');
    if (keepOriginal) {
      const dataUrl = await new Promise<string>((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result ?? ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(file);
      });
      return dataUrl ? { dataUrl, w, h } : null;
    }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const dataUrl = c.toDataURL(mime, 0.9);
    return dataUrl ? { dataUrl, w, h } : null;
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfEditClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [saveWarnings, setSaveWarnings] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [imageDragOver, setImageDragOver] = useState<boolean>(false);

  // Editor state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1); // multiplier over fit scale
  const [fitScale, setFitScale] = useState<number>(1); // px per pt
  // Bumped once the pdf.js document is parsed and attached. The canvas render
  // effect depends on it — setPdfFile alone fires the effect BEFORE pdfDocRef
  // is populated (async import), which would otherwise never re-trigger.
  const [pdfReadyTick, setPdfReadyTick] = useState<number>(0);
  const [objectsByPage, setObjectsByPage] = useState<Record<number, EditObj[]>>({});
  // PowerPoint-style multi-selection: last id = primary (style panel target).
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<EditTool>('select');
  const [textStyle, setTextStyle] = useState<TextStyleState>({ fontId: 'helvetica', size: 14, bold: false, italic: false, underline: false, color: '#111111', align: 'left' });
  const [style, setStyle] = useState<{ color: string; strokeW: number; opacity: number }>({ color: '#dc2626', strokeW: 2, opacity: 0.35 });
  // draft object while dragging (preview only, not committed)
  const [draft, setDraft] = useState<EditObj | null>(null);
  const draftRef = useRef<EditObj | null>(null);
  const setDraftSynced = useCallback((d: EditObj | null) => {
    draftRef.current = d;
    setDraft(d);
  }, []);
  // marquee selection rect (pt space) while dragging on empty canvas
  const [marquee, setMarquee] = useState<null | { x: number; y: number; w: number; h: number }>(null);
  const marqueeRef = useRef<null | { x: number; y: number; w: number; h: number }>(null);
  const setMarqueeSynced = useCallback((m: null | { x: number; y: number; w: number; h: number }) => {
    marqueeRef.current = m;
    setMarquee(m);
  }, []);
  // text being edited inline
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState<string>('');
  // hovered original-text item (fraction rect) while a text-aware tool is active
  const [hoverItem, setHoverItem] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const hoverItemKeyRef = useRef<string>('');
  // Word lines per page (runs merged into visual lines for click-to-edit)
  const textLinesCacheRef = useRef<Map<number, PdfTextLine[] | null>>(new Map());
  // last textarea selection (id + range) so ribbon Highlight acts on the
  // selected substring even after the click that opened the menu
  const lastSelRef = useRef<{ id: string; start: number; end: number } | null>(null);

  // History
  const historyRef = useRef<{ stack: string[]; index: number }>({ stack: [], index: -1 });
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({ canUndo: false, canRedo: false });

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pendingImageClickRef = useRef<{ x: number; y: number } | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTaskRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);
  const baseWHRef = useRef<{ w: number; h: number }>({ w: 612, h: 792 });
  const pageWHCacheRef = useRef<Map<number, { w: number; h: number }>>(new Map());
  const textItemsCacheRef = useRef<Map<number, PdfTextItem[] | null>>(new Map());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const dragStateRef = useRef<null | {
    kind: 'create' | 'move' | 'resize' | 'ink' | 'marquee';
    startX: number; startY: number; // pt space
    obj?: EditObj;
    orig?: EditObj;
    origAll?: EditObj[];
    pendingLine?: PdfTextLine | null;
    pendingClickFx?: number;
    moved?: boolean;
  }>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const measureCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  // double-click / double-tap detection (works for mouse + touch)
  const lastClickRef = useRef<{ t: number; x: number; y: number } | null>(null);

  // Mobile settings drawer
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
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

  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } }
    };
  }, []);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);

  // ─── History helpers ───
  const pushHistory = useCallback((objs: Record<number, EditObj[]>) => {
    const h = historyRef.current;
    const snap = JSON.stringify(objs);
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(snap);
    if (h.stack.length > 50) h.stack.shift();
    h.index = h.stack.length - 1;
    setHistoryMeta({ canUndo: h.index > 0, canRedo: false });
  }, []);

  const applySnapshot = useCallback((snap: string) => {
    const parsed = JSON.parse(snap) as Record<number, EditObj[]>;
    objectsRef.current = parsed;
    setObjectsByPage(parsed);
    setSelectedIds([]);
    setEditingTextId(null);
  }, []);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.index <= 0) return;
    h.index -= 1;
    applySnapshot(h.stack[h.index]);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, [applySnapshot]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (h.index >= h.stack.length - 1) return;
    h.index += 1;
    applySnapshot(h.stack[h.index]);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, [applySnapshot]);

  // ─── Load PDF ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) { setError(sizeErr); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { setError('Please pick a PDF file (.pdf).'); return; }
    setError(null);
    setSaveWarnings(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setObjectsByPage({});
    objectsRef.current = {};
    setSelectedIds([]);
    setCurrentPage(1);
    setZoom(1);
    setActiveTool('select');
    setDraftSynced(null);
    setEditingTextId(null);
    setHoverItem(null);
    pageWHCacheRef.current = new Map();
    textItemsCacheRef.current = new Map();
    textLinesCacheRef.current = new Map();
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), disableRange: true, disableStream: true });
      loadingTaskRef.current = loadingTask;
      const pdf = await loadingTask.promise;
      pdfDocRef.current = pdf;
      const p1 = await pdf.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      baseWHRef.current = { w: vp.width, h: vp.height };
      pageWHCacheRef.current.set(1, { w: vp.width, h: vp.height });
      setNumPages(pdf.numPages);
      setPdfReadyTick((t) => t + 1);
      setIsReading(false);
      pushHistory({});
    } catch (err) {
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real cause for unreadable files
      console.error('loadPdf failed:', err);
      setError(`Could not read that PDF. ${err instanceof Error ? err.message : ''}`);
      setPdfFile(null);
      setNumPages(null);
      setIsReading(false);
    }
  }, [pushHistory, setDraftSynced]);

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
          if (file) { loadPdf(file); e.preventDefault(); break; }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // ─── Page dimensions (handles mixed page sizes) ───
  const ensurePageDims = useCallback(async (pageNo: number): Promise<{ w: number; h: number }> => {
    const cached = pageWHCacheRef.current.get(pageNo);
    if (cached) return cached;
    const pdf = pdfDocRef.current;
    if (!pdf) return baseWHRef.current;
    const page = await pdf.getPage(Math.min(Math.max(1, pageNo), pdf.numPages));
    const vp = page.getViewport({ scale: 1 });
    const dims = { w: vp.width, h: vp.height };
    pageWHCacheRef.current.set(pageNo, dims);
    try { await page.cleanup(); } catch { /* ignore */ }
    return dims;
  }, []);

  // When the page changes, adopt its size before the render effect runs.
  useEffect(() => {
    if (!pdfFile) return;
    let cancelled = false;
    void (async () => {
      const dims = await ensurePageDims(currentPage);
      if (cancelled) return;
      baseWHRef.current = dims;
      setPdfReadyTick((t) => t + 1); // retrigger render for the new dims
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pdfFile gate only
  }, [currentPage]);

  // ─── Fit-scale computation ───
  useEffect(() => {
    if (!pdfFile) return;
    const el = canvasWrapRef.current;
    if (!el) return;
    const compute = () => {
      const { w, h } = baseWHRef.current;
      const avail = el.clientWidth - 32;
      const availH = el.clientHeight - 32;
      if (w > 0 && avail > 100) {
        const byW = avail / w;
        const byH = availH > 120 ? availH / h : Infinity;
        setFitScale(Math.min(2.5, Math.max(0.3, Math.min(byW, byH))));
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfFile, pdfReadyTick]);

  const pxPerPt = fitScale * zoom;

  // ─── Render current page into canvas (+ extract text items) ───
  useEffect(() => {
    if (!pdfFile || !pdfDocRef.current) return;
    let cancelled = false;
    let debounceT: ReturnType<typeof setTimeout> | null = null;

    const renderNow = async () => {
      const pdf = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!pdf || !canvas) return;
      // cancel any in-flight render first — never stack renders (no lag, no leak)
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      try {
        const page = await pdf.getPage(currentPage);
        if (cancelled) return;
        const { w: Wpt, h: Hpt } = baseWHRef.current;
        // Backing-store clamp: never exceed ~5000px on the long edge.
        const maxBacking = 5000;
        const renderScale = Math.min(pxPerPt * dpr, maxBacking / Math.max(Wpt, Hpt));
        const backingW = Math.max(1, Math.floor(Wpt * renderScale));
        const backingH = Math.max(1, Math.floor(Hpt * renderScale));
        const vp = page.getViewport({ scale: renderScale });
        canvas.width = backingW;
        canvas.height = backingH;
        canvas.style.width = `${Math.round(Wpt * pxPerPt)}px`;
        canvas.style.height = `${Math.round(Hpt * pxPerPt)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, backingW, backingH);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (cancelled) return;
        // Extract positioned text items for click-to-edit (cached per page).
        // Runs BEFORE page.cleanup so text geometry is always available.
        if (!textItemsCacheRef.current.has(currentPage)) {
          const items = await extractPdfTextItems(page, Wpt, Hpt);
          if (!cancelled) {
            textItemsCacheRef.current.set(currentPage, items);
            textLinesCacheRef.current.set(currentPage, items ? groupItemsIntoLines(items) : null);
            setHoverItem(null);
          }
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      } catch (err) {
        renderTaskRef.current = null;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.toLowerCase().includes('cancel')) {
          // eslint-disable-next-line no-console -- unexpected render failure surfaces for debugging
          console.error('renderPage failed:', err);
        }
      }
    };

    const schedule = (delay: number) => {
      if (debounceT) clearTimeout(debounceT);
      debounceT = setTimeout(() => { if (!cancelled) void renderNow(); }, delay);
    };
    // Immediate for page changes / new file; tiny debounce for zoom drags.
    schedule(0);

    return () => {
      cancelled = true;
      if (debounceT) clearTimeout(debounceT);
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
    };
  }, [pdfFile, currentPage, pxPerPt, pdfReadyTick]);

  // ─── Coordinate helpers ───
  const clientToPt = useCallback((clientX: number, clientY: number) => {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0, fx: 0, fy: 0 };
    const rect = overlay.getBoundingClientRect();
    const { w, h } = baseWHRef.current;
    const fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const fy = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    return { x: fx * w, y: fy * h, fx, fy };
  }, []);

  // ─── Object mutation helpers ───
  // objectsRef mirrors objectsByPage so updaters read current state directly —
  // no side effects inside setState updaters (StrictMode-safe).
  const objectsRef = useRef<Record<number, EditObj[]>>({});

  const updateObjects = useCallback((updater: (prev: Record<number, EditObj[]>) => Record<number, EditObj[]>, record = true) => {
    const next = updater(objectsRef.current);
    objectsRef.current = next;
    setObjectsByPage(next);
    if (record) pushHistory(next);
  }, [pushHistory]);

  // ─── Selection helpers (group- and pair-aware, PowerPoint-style) ───
  // Expands a raw id list: group members move together, and a replace-edit
  // whiteout+text pair always travels as one unit (fixes "text and its
  // cover drifting apart").
  const expandSelection = useCallback((ids: string[]): string[] => {
    const objs = objectsRef.current[currentPage] ?? [];
    const want = new Set(ids);
    const out = new Set<string>();
    for (const o of objs) {
      if (want.has(o.id)) {
        out.add(o.id);
        if (o.pairId) out.add(o.pairId);
        if (o.groupId) for (const q of objs) if (q.groupId === o.groupId) out.add(q.id);
      }
      if (o.pairId && want.has(o.pairId)) out.add(o.id);
    }
    // second pass: pairs of group-added members
    for (const o of objs) { if (out.has(o.id) && o.pairId) out.add(o.pairId); }
    return [...out];
  }, [currentPage]);

  const setSelection = useCallback((ids: string[]) => {
    setSelectedIds(expandSelection(ids));
  }, [expandSelection]);

  // ─── Text width measuring (preview + inline editor) ───
  // Returns the width in PDF POINTS. The measuring canvas uses a 1px = 1pt
  // nominal mapping (font set to `${size}px`), so measureText already speaks
  // points — dividing by pxPerPt here used to INFLATE every width by
  // 1/pxPerPt (≈2.1x at typical fit scales), which made the whiteout cover
  // and highlight rects smear across neighbouring content.
  const measureLinePt = useCallback((line: string, o: Pick<EditObj, 'fontId' | 'bold' | 'italic' | 'size'>): number => {
    if (!measureCtxRef.current) {
      measureCtxRef.current = document.createElement('canvas').getContext('2d');
    }
    const ctx = measureCtxRef.current;
    const size = o.size ?? 14;
    if (!ctx) return (line || ' ').length * size * 0.5;
    const fd = getFontById(o.fontId ?? 'helvetica');
    const weight = fd.supportsBold && o.bold ? '700' : '400';
    const ital = fd.supportsItalic && o.italic ? 'italic ' : '';
    ctx.font = `${ital}${weight} ${size}px ${fd.cssFamily}`;
    return ctx.measureText(line || ' ').width;
  }, []);

  const textObjBox = useCallback((o: EditObj): { w: number; h: number } => {
    const lines = (o.text ?? '').split('\n');
    const size = o.size ?? 14;
    const lh = size * 1.25;
    let maxW = 8;
    for (const l of lines) maxW = Math.max(maxW, measureLinePt(l, o));
    return { w: maxW, h: Math.max(size * 1.1, lines.length * lh) };
  }, [measureLinePt]);

  // Bounding box of an object in pt space (for marquee select + floating toolbar)
  const objBBoxPt = useCallback((o: EditObj): { x: number; y: number; w: number; h: number } => {
    const { w: W, h: H } = baseWHRef.current;
    if (o.type === 'line' && o.x2 != null && o.y2 != null) {
      return { x: Math.min(o.x, o.x2) * W, y: Math.min(o.y, o.y2) * H, w: Math.abs(o.x2 - o.x) * W, h: Math.abs(o.y2 - o.y) * H };
    }
    if (o.type === 'ink' && o.points && o.points.length) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of o.points) {
        minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
      }
      return { x: minX * W, y: minY * H, w: (maxX - minX) * W, h: (maxY - minY) * H };
    }
    if (o.type === 'text') {
      const b = textObjBox(o);
      return { x: o.x * W, y: o.y * H, w: Math.max((o.w ?? 0) * W, b.w), h: Math.max((o.h ?? 0) * H, b.h) };
    }
    if (o.type === 'whiteout' && o.pairId) {
      // The cover's bounding box includes the paired replacement's growth so
      // marquee select and the floating toolbar track the visible cover.
      const pair = (objectsRef.current[o.page] ?? []).find((p) => p.id === o.pairId && p.type === 'text');
      const r = whiteoutEffectiveRectPt(o, pair, W, H, (l, po) => measureLinePt(l, po));
      return { x: r.x, y: r.y, w: r.w, h: r.h };
    }
    return { x: o.x * W, y: o.y * H, w: (o.w ?? 0) * W, h: (o.h ?? 0) * H };
  }, [textObjBox, measureLinePt]);

  // ─── Hit testing (pt space, topmost last-drawn first) ───
  const hitTest = useCallback((px: number, py: number): EditObj | null => {
    const objs = objectsByPage[currentPage] ?? [];
    const { w, h } = baseWHRef.current;
    const tol = 6 / pxPerPt; // 6px tolerance in pt
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      if (o.type === 'line' && o.x2 != null && o.y2 != null) {
        const x1 = o.x * w, y1 = o.y * h, x2 = o.x2 * w, y2 = o.y2 * h;
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
        const cx = x1 + t * dx, cy = y1 + t * dy;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
      } else if (o.type === 'ink' && o.points && o.points.length > 1) {
        for (let s = 1; s < o.points.length; s++) {
          const x1 = o.points[s - 1].x * w, y1 = o.points[s - 1].y * h;
          const x2 = o.points[s].x * w, y2 = o.points[s].y * h;
          const dx = x2 - x1, dy = y2 - y1;
          const len2 = dx * dx + dy * dy;
          const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
          const cx = x1 + t * dx, cy = y1 + t * dy;
          if (Math.hypot(px - cx, py - cy) <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
        }
      } else {
        let ow = (o.w ?? 0) * w;
        const oh = (o.h ?? 0) * h;
        const ox = o.x * w, oy = o.y * h;
        if (o.type === 'text') {
          const box = textObjBox(o);
          ow = Math.max(ow, box.w);
          const eh = Math.max(oh, box.h);
          if (px >= ox - tol && px <= ox + ow + tol && py >= oy - tol && py <= oy + eh + tol) return o;
        } else if (o.type === 'ellipse') {
          const cx = ox + ow / 2, cy = oy + oh / 2;
          const rx = ow / 2 + tol, ry = oh / 2 + tol;
          if (rx > 0 && ry > 0 && ((px - cx) ** 2) / (rx * rx) + ((py - cy) ** 2) / (ry * ry) <= 1) return o;
        } else {
          if (px >= ox - tol && px <= ox + ow + tol && py >= oy - tol && py <= oy + oh + tol) return o;
        }
      }
    }
    return null;
  }, [objectsByPage, currentPage, pxPerPt, textObjBox]);

  // ─── Inline text editing entry ──
  // Focus SYNCHRONOUSLY: flushSync renders the textarea inside the pointer
  // event, so mobile keyboards open on the first tap (no second tap needed)
  // and the caret lands where the user pointed, Word-style.
  const focusTextareaNow = useCallback((caret?: number) => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (caret != null) {
      const max = el.value.length;
      const pos = Math.max(0, Math.min(max, caret));
      try { el.setSelectionRange(pos, pos); } catch { /* ignore */ }
    }
  }, []);

  const startEditObj = useCallback((obj: EditObj, caret?: number) => {
    dragStateRef.current = null;
    setSelection([obj.id]);
    flushSync(() => {
      setEditingTextId(obj.id);
      setEditingTextValue(obj.text ?? '');
    });
    focusTextareaNow(caret);
    setTimeout(() => focusTextareaNow(caret), 60);
  }, [focusTextareaNow, setSelection]);



  // ─── Cover color: sample the page pixels around a text line so the cover
  // matches the actual page background (white, cream, a table cell...) —
  // editing text on colored pages shows no bright patch anymore.
  const sampleCoverColor = useCallback((rx: number, ry: number, rw: number, rh: number): string => {
    const canvas = canvasRef.current;
    if (!canvas) return '#ffffff';
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#ffffff';
    try {
      const cw = canvas.width, chh = canvas.height;
      const px = (f: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(f * max)));
      const band = Math.max(2, Math.round(chh * 0.004));
      const rx0 = px(rx, cw), ry0 = px(ry, chh);
      const rx1 = px(rx + rw, cw), ry1 = px(ry + rh, chh);
      const samples: { r: number; g: number; b: number }[] = [];
      const grab = (x0: number, y0: number, x1: number, y1: number) => {
        const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
        if (x0 < 0 || y0 < 0 || x1 > cw || y1 > chh) return;
        const data = ctx.getImageData(x0, y0, w, h).data;
        const step = Math.max(4, Math.floor((w * h * 4) / 160 / 4) * 4);
        for (let i = 0; i < data.length; i += step) {
          samples.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
        }
      };
      grab(rx0, Math.max(0, ry0 - band), rx1, ry0);              // above
      grab(rx0, ry1, rx1, Math.min(chh, ry1 + band));            // below
      grab(Math.max(0, rx0 - band), ry0, rx0, ry1);              // left
      grab(rx1, ry0, Math.min(cw, rx1 + band), ry1);             // right
      if (samples.length === 0) return '#ffffff';
      const chan = (k: 'r' | 'g' | 'b') => {
        const arr = samples.map((s) => s[k]).sort((a, b) => a - b);
        return arr[Math.floor(arr.length / 2)];
      };
      const r = chan('r'), g = chan('g'), b = chan('b');
      const hex = (v: number) => v.toString(16).padStart(2, '0');
      return `#${hex(r)}${hex(g)}${hex(b)}`;
    } catch {
      return '#ffffff';
    }
  }, []);

  // ─── Replace-edit: cover the original LINE + editable replacement ───
  // ONE cover per visual line (runs merged by groupItemsIntoLines). The old
  // word-level flow stacked a patch per clicked word — seams, ghost glyphs
  // and "dual text" everywhere. Now: click text → whole line becomes one
  // editable box, caret exactly at the click, cover color sampled from the
  // page. The cover auto-grows while the replacement grows (Enter, longer
  // text) — see whiteoutEffectiveRect.
  const createLineReplaceEdit = useCallback((line: PdfTextLine, clickFx: number) => {
    const { w: W, h: H } = baseWHRef.current;
    // Anchor item = the run under the click (size + baseline follow it).
    let anchor = line.items[0];
    for (const it of line.items) {
      if (clickFx >= it.leftF && clickFx <= it.leftF + it.wF) { anchor = it; break; }
    }
    const size = itemFontSize(anchor);
    // Match the ORIGINAL font's class (serif/mono/sans) so the replacement
    // keeps the paragraph's look — Times body text used to snap to Helvetica,
    // which read as "the layout broke".
    const fam = (anchor.fontFamily ?? '').toLowerCase();
    const replFontId = fam.includes('mono')
      ? 'courier'
      : fam.includes('sans')
        ? 'helvetica'
        : (fam.includes('serif') || fam.includes('roman') || fam.includes('times') || fam.includes('georgia') || fam.includes('garamond'))
          ? 'times'
          : 'helvetica';
    const padX = 2 / W;
    const padY = Math.max(0.5 / H, line.hF * 0.22);
    const cover = sampleCoverColor(line.leftF - padX, line.topF - padY, line.wF + padX * 2, line.hF + padY * 2);
    const textId = makeObjId();
    const whiteout: EditObj = {
      id: makeObjId(), type: 'whiteout', page: currentPage,
      x: Math.max(0, line.leftF - padX),
      y: Math.max(0, line.topF - padY),
      w: Math.min(1, line.wF + padX * 2),
      h: line.hF + padY * 2,
      color: '#ffffff',
      coverColor: cover,
      pairId: textId,
    };
    // First textarea baseline ≈ 0.925 em below its top (lineHeight 1.25).
    const replacement: EditObj = {
      id: textId, type: 'text', page: currentPage,
      x: Math.max(0, line.leftF),
      y: Math.max(0, anchor.baselineTopF - (size * 0.925) / H),
      size,
      text: line.str,
      color: '#111111',
      fontId: replFontId,
      align: 'left',
    };
    const caret = caretOffsetInLine(line, clickFx);
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: [...(prev[currentPage] ?? []), whiteout, replacement],
    }));
    setActiveTool('select');
    flushSync(() => {
      setSelection([textId]);
      setEditingTextId(textId);
      setEditingTextValue(line.str);
    });
    focusTextareaNow(caret);
    setTimeout(() => focusTextareaNow(caret), 60);
  }, [currentPage, updateObjects, setSelection, sampleCoverColor, focusTextareaNow]);

  // ─── New text box at a point (Notepad-style: click anywhere, type) ───
  const addTextAt = useCallback((fx: number, fy: number) => {
    const id = makeObjId();
    const obj: EditObj = {
      id, type: 'text', page: currentPage,
      x: fx, y: fy,
      color: textStyle.color, size: textStyle.size,
      fontId: textStyle.fontId, bold: textStyle.bold, italic: textStyle.italic,
      underline: textStyle.underline, align: textStyle.align,
      text: '',
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
    setActiveTool('select');
    flushSync(() => {
      setSelection([id]);
      setEditingTextId(id);
      setEditingTextValue('');
    });
    focusTextareaNow(0);
    setTimeout(() => focusTextareaNow(0), 60);
  }, [currentPage, textStyle, updateObjects, setSelection, focusTextareaNow]);

  // ─── Pointer interactions on the overlay ───
  const onOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pdfFile) return;
    // Word behavior: clicking ANYWHERE while typing commits the current edit
    // first, then this click acts normally (edit another line, move an object,
    // start a new box). Pointer-downs inside the open editor itself are left
    // alone so the native caret, selection and IME keep working.
    const tEl = e.target as HTMLElement | null;
    const insideEditor = !!editingTextId &&
      (tEl === textareaRef.current || !!textareaRef.current?.contains(tEl) || tEl?.tagName === 'TEXTAREA');
    if (insideEditor) return;
    if (editingTextId) commitTextEditRef.current();
    // Capture must never abort the tool action: on some browsers/edge cases
    // (pointer already released, Safari touch quirks, synthetic events)
    // setPointerCapture throws NotFoundError.
    try { (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    const pt = clientToPt(e.clientX, e.clientY);
    const { w, h } = baseWHRef.current;
    const now = performance.now();
    lastClickRef.current = { t: now, x: pt.x, y: pt.y };

    if (activeTool === 'select') {
      const hit = hitTest(pt.x, pt.y);
      if (hit) {
        if (e.shiftKey) {
          // Shift+click toggles membership (group/pair expanded)
          const expanded = expandSelection([hit.id]);
          const cur = new Set(selectedIds);
          const removing = expanded.every((id) => cur.has(id));
          const next = removing ? [...cur].filter((id) => !expanded.includes(id)) : [...new Set([...cur, ...expanded])];
          setSelectedIds(next);
          return;
        }
        // Click (or drag) on an object: select it — plus everything it is
        // grouped/paired with — and start moving the WHOLE selection together.
        // A tap that never moves enters inline text editing on pointerup
        // (tap text = edit immediately, drag text = move — Word behavior).
        const alreadyIn = selectedIds.includes(hit.id);
        const target = alreadyIn ? selectedIds : expandSelection([hit.id]);
        if (!alreadyIn) setSelectedIds(target);
        const origAll = (objectsRef.current[currentPage] ?? []).filter((o) => target.includes(o.id));
        dragStateRef.current = { kind: 'move', startX: pt.x, startY: pt.y, origAll, moved: false };
        setMarqueeSynced(null);
        return;
      }
      // No object under the cursor.
      // Press on empty space: wait to see if it is a click (→ edit original
      // text or start a new text box) or a drag (→ marquee multi-select).
      // findLineNear snaps to the nearest line within a small tolerance so
      // a click 1-2 px off a thin line never drops a stray new text box on
      // top of the original glyphs (the old "dual text" bug).
      const lines = textLinesCacheRef.current.get(currentPage) ?? null;
      const line = findLineNear(lines, pt.fx, pt.fy);
      dragStateRef.current = { kind: 'marquee', startX: pt.x, startY: pt.y, pendingLine: line ?? null, pendingClickFx: pt.fx, moved: false };
      setMarqueeSynced(null);
      return;
    }

    if (activeTool === 'text') {
      const lines = textLinesCacheRef.current.get(currentPage) ?? null;
      const line = findLineNear(lines, pt.fx, pt.fy);
      if (line) { createLineReplaceEdit(line, pt.fx); return; }
      addTextAt(pt.fx, pt.fy);
      return;
    }

    if (activeTool === 'whiteout' || activeTool === 'highlight') {
      const item = findTextItemAt(textItemsCacheRef.current.get(currentPage) ?? null, pt.fx, pt.fy);
      if (item) {
        // Instant action on the clicked WORD only (Word-style precision —
        // pdf.js may merge a whole line into one run; never cover the rest).
        const range = findWordRangeAt(item, pt.fx, measureCtxRef.current) ?? { leftF: item.leftF, wF: item.wF, str: item.str };
        const padX = 1 / w, padY = 0.5 / h;
        const bx0 = Math.max(item.leftF, range.leftF - padX);
        const bx1 = Math.min(item.leftF + item.wF, range.leftF + range.wF + padX);
        const obj: EditObj = {
          id: makeObjId(),
          type: activeTool === 'whiteout' ? 'whiteout' : 'highlight',
          page: currentPage,
          x: Math.max(0, bx0),
          y: Math.max(0, item.topF - padY),
          w: Math.max(0.002, bx1 - bx0),
          h: item.hF + padY * 2,
          color: activeTool === 'whiteout' ? '#ffffff' : style.color,
          opacity: activeTool === 'highlight' ? style.opacity : undefined,
        };
        updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
        return;
      }
      // fall through to drag-create below
    }

    if (activeTool === 'image') {
      pendingImageClickRef.current = { x: pt.fx, y: pt.fy };
      imageInputRef.current?.click();
      return;
    }

    if (activeTool === 'ink') {
      dragStateRef.current = { kind: 'ink', startX: pt.x, startY: pt.y };
      setDraftSynced({
        id: 'draft', type: 'ink', page: currentPage,
        x: pt.fx, y: pt.fy,
        points: [{ x: pt.fx, y: pt.fy }],
        color: style.color, strokeW: style.strokeW,
      });
      return;
    }

    // drag-creation tools (rect / ellipse / line / whiteout / highlight on empty space)
    dragStateRef.current = { kind: 'create', startX: pt.x, startY: pt.y };
    setDraftSynced({
      id: 'draft',
      type: activeTool,
      page: currentPage,
      x: pt.fx, y: pt.fy,
      w: 0, h: 0,
      x2: pt.fx, y2: pt.fy,
      color: activeTool === 'highlight' ? style.color : activeTool === 'whiteout' ? '#ffffff' : style.color,
      strokeW: style.strokeW,
      opacity: activeTool === 'highlight' ? style.opacity : undefined,
    });
  }, [pdfFile, editingTextId, activeTool, clientToPt, hitTest, currentPage, style, updateObjects, setDraftSynced, createLineReplaceEdit, addTextAt, expandSelection, selectedIds, setMarqueeSynced]);

  const onOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const pt = clientToPt(e.clientX, e.clientY);
    const { w, h } = baseWHRef.current;
    const st = dragStateRef.current;
    if (!st) {
      // Hover highlight over original text for the text-aware tools
      if (activeTool === 'select' || activeTool === 'text' || activeTool === 'whiteout' || activeTool === 'highlight') {
        const item = findTextItemAt(textItemsCacheRef.current.get(currentPage) ?? null, pt.fx, pt.fy);
        const key = item ? `${item.leftF},${item.topF},${item.str}` : '';
        if (key !== hoverItemKeyRef.current) {
          hoverItemKeyRef.current = key;
          setHoverItem(item ? { x: item.leftF, y: item.topF, w: item.wF, h: item.hF } : null);
        }
      } else if (hoverItemKeyRef.current !== '') {
        hoverItemKeyRef.current = '';
        setHoverItem(null);
      }
      return;
    }
    setHoverItem(null);
    if (st.kind !== 'marquee' && st.kind !== 'resize') {
      // Track whether a press on an object ever became a real drag — a tap
      // (no move) turns into inline text editing on pointerup.
      if (Math.hypot(pt.x - st.startX, pt.y - st.startY) > 3 / pxPerPt) st.moved = true;
    }
    if (st.kind === 'marquee') {
      // Tiny movement = still a click (→ edit original text / deselect on up).
      const moved = Math.hypot(pt.x - st.startX, pt.y - st.startY) > 5 / pxPerPt;
      if (moved) { st.pendingLine = null; st.moved = true; }
      setMarqueeSynced(moved
        ? {
            x: Math.min(st.startX, pt.x),
            y: Math.min(st.startY, pt.y),
            w: Math.abs(pt.x - st.startX),
            h: Math.abs(pt.y - st.startY),
          }
        : null);
      return;
    }
    if (st.kind === 'create' || st.kind === 'ink') {
      const d = draftRef.current;
      if (!d) return;
      let next: EditObj;
      if (d.type === 'ink') {
        next = { ...d, points: [...(d.points ?? []), { x: pt.fx, y: pt.fy }] };
      } else if (d.type === 'line') {
        next = { ...d, x: st.startX / w, y: st.startY / h, x2: pt.fx, y2: pt.fy };
      } else {
        next = {
          ...d,
          x: Math.min(st.startX / w, pt.fx),
          y: Math.min(st.startY / h, pt.fy),
          w: Math.abs(pt.fx - st.startX / w),
          h: Math.abs(pt.fy - st.startY / h),
        };
      }
      draftRef.current = next;
      setDraft(next);
    } else if (st.kind === 'move' && st.origAll && st.origAll.length) {
      // Move EVERY selected object together (group/multi-select integration)
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      const byId = new Map<string, EditObj>();
      for (const o of st.origAll) {
        byId.set(o.id, o.points
          ? { ...o, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })), x: o.x + dx, y: o.y + dy }
          : { ...o, x: o.x + dx, y: o.y + dy, x2: o.x2 != null ? o.x2 + dx : undefined, y2: o.y2 != null ? o.y2 + dy : undefined });
      }
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => byId.get(q.id) ?? q),
      }), false);
    } else if (st.kind === 'resize' && st.orig) {
      const o = st.orig;
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      let resized: EditObj;
      if (o.type === 'text') {
        resized = { ...o, size: Math.max(6, Math.min(96, (o.size ?? 14) * (1 + dy))) };
      } else {
        resized = {
          ...o,
          w: Math.max(0.01, (o.w ?? 0) + dx),
          h: Math.max(0.01, (o.h ?? 0) + dy),
        };
      }
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => (q.id === o.id ? resized : q)),
      }), false);
    }
  }, [clientToPt, currentPage, updateObjects, activeTool, setMarqueeSynced, pxPerPt]);

  const commitDrag = useCallback(() => {
    const st = dragStateRef.current;
    dragStateRef.current = null;
    const d = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (!st) return;
    const { w, h } = baseWHRef.current;
    if (st.kind === 'marquee') {
      const m = marqueeRef.current;
      setMarqueeSynced(null);
      if (m && m.w * pxPerPt > 8 && m.h * pxPerPt > 8) {
        // Select every object intersecting the marquee rect
        const objs = objectsRef.current[currentPage] ?? [];
        const ids: string[] = [];
        for (const o of objs) {
          const b = objBBoxPt(o);
          if (b.x < m.x + m.w && b.x + b.w > m.x && b.y < m.y + m.h && b.y + b.h > m.y) ids.push(o.id);
        }
        setSelection(ids);
      } else if (st.pendingLine) {
        // It was a plain click on original text → the WHOLE line becomes one
        // editable box (Word-style), caret exactly where the user pointed.
        createLineReplaceEdit(st.pendingLine, st.pendingClickFx ?? st.startX / w);
      } else if (selectedIds.length > 0) {
        setSelection([]);
      } else {
        // Notepad-style: click any empty spot and just start typing.
        addTextAt(st.startX / w, st.startY / h);
      }
      return;
    }
    if (st.kind === 'create' || st.kind === 'ink') {
      if (!d) return;
      if (d.type === 'ink') {
        const pts = d.points ?? [];
        if (pts.length < 2) return;
        const committed: EditObj = { ...d, id: makeObjId(), points: pts };
        updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
        // Auto-select the fresh stroke (PowerPoint behavior) so Backspace/
        // Delete and the floating toolbar act on it immediately.
        setSelection([committed.id]);
        return;
      }
      const minPx = 6 / pxPerPt;
      if (d.type === 'line') {
        // Lines carry their extent in x2/y2 (w/h stay undefined), so the
        // rect min-size guard below would reject EVERY drawn line. Guard by
        // endpoint distance instead.
        const dx = ((d.x2 ?? d.x) - d.x) * w;
        const dy = ((d.y2 ?? d.y) - d.y) * h;
        if (Math.hypot(dx, dy) < minPx) return;
      } else if ((d.w ?? 0) * w < minPx && (d.h ?? 0) * h < minPx) {
        return;
      }
      const committed: EditObj = { ...d, id: makeObjId() };
      updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
      // Auto-select the fresh shape (PowerPoint behavior) so Backspace/
      // Delete and the floating toolbar act on it immediately.
      setSelection([committed.id]);
    } else if (st.kind === 'move' || st.kind === 'resize') {
      if (st.kind === 'move' && !st.moved && st.origAll && st.origAll.length && (() => {
        // Tap (no drag) on a text box → enter inline editing right there,
        // with the caret under the pointer. No history entry: nothing moved.
        // Works for a lone text object AND for its cover/highlight pair:
        // tapping the already-selected line again MUST edit it (Word/PowerPoint
        // behavior) — the old single-object-only check silently swallowed taps
        // whenever the pair was still selected, making clicks feel dead.
        const textObj = st.origAll.find((o) => o.type === 'text');
        const pairOnly = st.origAll.every((o) => o.type === 'text' || o.type === 'whiteout' || o.type === 'highlight');
        if (!textObj || !pairOnly) return false;
        const o = textObj;
        const { w: W, h: H } = baseWHRef.current;
        const size = o.size ?? 14;
        const lh = size * 1.25;
        const lines = (o.text ?? '').split('\n');
        const px = Math.max(0, st.startX - o.x * W);
        const row = Math.max(0, Math.min(lines.length - 1, Math.floor(px > -1 && st.startY >= o.y * H ? (st.startY - o.y * H) / lh : 0)));
        let caret = 0;
        for (let i = 0; i < row; i++) caret += lines[i].length + 1;
        const rowStr = lines[row] ?? '';
        let acc = 0;
        let local = rowStr.length;
        for (let ci = 0; ci < rowStr.length; ci++) {
          const cw = measureLinePt(rowStr.slice(0, ci + 1), o) - measureLinePt(rowStr.slice(0, ci), o);
          const accNext = acc + cw;
          if (accNext >= px) { local = ci + (accNext - px < cw / 2 ? 0 : 1); break; }
          acc = accNext;
        }
        startEditObj(o, caret + local);
        return true;
      })()) {
        return;
      }
      // Record history for the completed move/resize (state already updated without record)
      if (st.moved !== false) pushHistory(objectsRef.current);
    }
  }, [currentPage, updateObjects, pxPerPt, pushHistory, objBBoxPt, setSelection, createLineReplaceEdit, setMarqueeSynced, selectedIds, addTextAt, startEditObj, measureLinePt]);

  const onOverlayPointerUp = useCallback(() => {
    commitDrag();
  }, [commitDrag]);

  // ─── Image placement (file picker + drop onto page) ───
  const placeImage = useCallback((dataUrl: string, w: number, h: number, atFrac: { x: number; y: number }) => {
    const { w: W, h: H } = baseWHRef.current;
    // Fit within 40% of the page width, keep aspect
    const maxW = 0.4 * W;
    const scale = Math.min(1, maxW / w);
    const drawWpt = w * scale;
    const drawHpt = h * scale;
    const obj: EditObj = {
      id: makeObjId(), type: 'image', page: currentPage,
      x: Math.max(0, atFrac.x - drawWpt / W / 2),
      y: Math.max(0, atFrac.y - drawHpt / H / 2),
      w: drawWpt / W, h: drawHpt / H,
      color: '#111111', imageSrc: dataUrl,
    };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
    setSelection([obj.id]);
    setActiveTool('select');
    setError(null);
  }, [currentPage, updateObjects, setSelection]);

  const handleImageChosen = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (PNG, JPG, WebP, GIF).');
      return;
    }
    void (async () => {
      const norm = await normalizeImageFile(file);
      if (!norm) { setError('Could not read that image file.'); return; }
      const at = pendingImageClickRef.current ?? { x: 0.5, y: 0.5 };
      pendingImageClickRef.current = null;
      placeImage(norm.dataUrl, norm.w, norm.h, at);
    })();
  }, [placeImage]);

  const handleCanvasFileDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setImageDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) { loadPdf(file); return; }
      setError('Drop an image file (PNG, JPG, WebP, GIF) to place it on the page.');
      return;
    }
    const wrap = overlayRef.current;
    void (async () => {
      const norm = await normalizeImageFile(file);
      if (!norm) { setError('Could not read that image file.'); return; }
      let at = { x: 0.5, y: 0.5 };
      if (wrap) {
        const rect = wrap.getBoundingClientRect();
        at = {
          x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
          y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
        };
      }
      placeImage(norm.dataUrl, norm.w, norm.h, at);
    })();
  }, [placeImage, loadPdf]);

  // ─── Inline text commit ───
  // Backspace-to-empty = REMOVE (Notepad/Word semantics):
  //  · a replacement edit keeps its cover → the original line stays deleted;
  //  · a brand-new empty box simply disappears. Undo restores either.
  const commitTextEdit = useCallback(() => {
    const id = editingTextId;
    if (!id) return;
    // Trailing whitespace/newlines are never meaningful once the user leaves
    // the editor — trimming keeps phantom blank lines out of the saved PDF.
    const value = editingTextValue.replace(/[\s\u00A0]+$/, '');
    setEditingTextId(null);
    lastSelRef.current = null;
    if (!value.trim()) {
      // Empty replacement text → drop the text object; KEEP the cover so the
      // original line stays removed (this is how "delete a line" works).
      // A standalone empty box just disappears.
      const all = objectsRef.current[currentPage] ?? [];
      const obj = all.find((o) => o.id === id);
      // A replacement text object has NO pairId of its own — the cover (whiteout)
      // points AT the text via pairId. So "does this edit have a cover" must look
      // for the twin, not read obj.pairId (that check was inverted, which made
      // backspace-to-empty restore the original glyphs instead of deleting them).
      const hadCover = all.some((o) => o.pairId === id) || !!(obj && obj.pairId);
      const doomed = new Set<string>([id]);
      if (!hadCover) {
        for (const arr of Object.values(objectsRef.current)) {
          for (const o of arr) if (o.pairId === id) doomed.add(o.id);
        }
      }
      updateObjects((prev) => {
        const next: Record<number, EditObj[]> = {};
        for (const [k, arr] of Object.entries(prev)) next[Number(k)] = arr.filter((o) => !doomed.has(o.id));
        return next;
      });
      setSelectedIds([]);
      return;
    }
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.id === id ? { ...o, text: value } : o)),
    }));
  }, [editingTextId, editingTextValue, currentPage, updateObjects]);

  // Refs so earlier-defined handlers (overlay pointer-down) and the JSX can
  // call these latest callbacks without dependency-ordering problems.
  const commitTextEditRef = useRef<() => void>(() => {});
  const syncEditingValueRef = useRef<() => void>(() => {});
  const syncEditingValue = useCallback(() => {
    // Focus moved into the formatting ribbon while typing: sync the draft
    // into the object WITHOUT closing the editor, so font/size/color/bullet/
    // link taps apply to the text being typed (Word behavior).
    const id = editingTextId;
    if (!id) return;
    const value = editingTextValue;
    if (!value.trim()) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.id === id ? { ...o, text: value } : o)),
    }));
  }, [editingTextId, editingTextValue, currentPage, updateObjects]);
  syncEditingValueRef.current = syncEditingValue;
  commitTextEditRef.current = commitTextEdit;

  // ─── Word-style highlight of the SELECTED substring inside the inline
  // editor (select text → pick a color). Computes exact per-line rects so
  // the highlight lands precisely under the selection and saves correctly.
  const addHighlightFromSelection = useCallback((color: string) => {
    const id = editingTextId;
    const sel = lastSelRef.current;
    if (!id || !sel || sel.end <= sel.start) return;
    const te = (objectsRef.current[currentPage] ?? []).find((o) => o.id === id);
    if (!te) return;
    const value = editingTextValue;
    const { w: W, h: H } = baseWHRef.current;
    const size = te.size ?? 14;
    const lh = size * 1.25;
    const lines = value.split('\n');
    const widths = lines.map((l) => measureLinePt(l, te));
    const maxW = Math.max(...widths, 1);
    const align = te.align ?? 'left';
    let off = 0;
    const created: EditObj[] = [];
    for (let i = 0; i < lines.length; i++) {
      const ls = off;
      const le = off + lines[i].length;
      off = le + 1;
      const s = Math.max(sel.start, ls) - ls;
      const e = Math.min(sel.end, le) - ls;
      if (e <= s) continue;
      const preW = measureLinePt(lines[i].slice(0, s), te);
      const midW = measureLinePt(lines[i].slice(s, e), te);
      const rowLeft = align === 'left' ? te.x * W : align === 'center' ? te.x * W + (maxW - widths[i]) / 2 : te.x * W + (maxW - widths[i]);
      const x0 = rowLeft + preW;
      const rowTop = te.y * H + i * lh + size * 0.15;
      created.push({
        id: makeObjId(), type: 'highlight', page: currentPage,
        x: x0 / W, y: rowTop / H,
        w: Math.max(0.002, midW) / W, h: (size * 1.1) / H,
        color, opacity: style.opacity,
      });
    }
    if (created.length === 0) return;
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), ...created] }));
  }, [editingTextId, editingTextValue, currentPage, style.opacity, updateObjects, measureLinePt]);

  // ─── Notepad-style bullet lists (real "• " characters — WYSIWYG) ──────────
  const toggleBullets = useCallback(() => {
    if (editingTextId) {
      setEditingTextValue((v) => toggleBulletLines(v));
      return;
    }
    const hasTarget = (objectsRef.current[currentPage] ?? []).some((o) => o.type === 'text' && selectedIds.includes(o.id));
    if (!hasTarget) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.type === 'text' && selectedIds.includes(o.id) ? { ...o, text: toggleBulletLines(o.text ?? '') } : o)),
    }));
  }, [editingTextId, currentPage, selectedIds, updateObjects]);

  // ─── Clickable links (Word-style): selection → clipboard → prompt ────────
  const setLinkOnTargets = useCallback((url: string | undefined) => {
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.type === 'text' && (editingTextId ? o.id === editingTextId : selectedIds.includes(o.id))
        ? { ...o, link: url, underline: url ? true : o.underline }
        : o)),
    }));
  }, [editingTextId, currentPage, selectedIds, updateObjects]);

  const applyLinkToSelection = useCallback(async () => {
    const targets = (objectsRef.current[currentPage] ?? []).filter((o) => o.type === 'text' && (editingTextId ? o.id === editingTextId : selectedIds.includes(o.id)));
    if (targets.length === 0) return;
    // Toggle: clicking Link on already-linked text removes the link.
    if (targets.every((o) => !!o.link)) { setLinkOnTargets(undefined); return; }
    let url: string | null = null;
    const sel = lastSelRef.current;
    if (sel && sel.end > sel.start) {
      const picked = editingTextValue.slice(sel.start, sel.end).trim();
      if (looksLikeUrl(picked)) url = normalizeUrl(picked);
    }
    if (!url) {
      try {
        const clip = await navigator.clipboard?.readText?.();
        if (clip && looksLikeUrl(clip)) url = normalizeUrl(clip);
      } catch { /* clipboard blocked → fall through to the prompt */ }
    }
    if (!url) {
      const answer = window.prompt('Paste the link for this text (e.g. https://example.com):', 'https://');
      if (answer === null) return; // cancelled
      url = normalizeUrl(answer);
    }
    if (!url) return;
    setLinkOnTargets(url);
  }, [editingTextId, editingTextValue, currentPage, selectedIds, setLinkOnTargets]);

  // ─── Restyle helpers ───
  const restyleSelected = useCallback((patch: Partial<EditObj>) => {
    // Mirror the change into the matching defaults for the next object
    const { color, strokeW, opacity, fontId, size, bold, italic, underline, align } = patch;
    if (color != null) setStyle((s) => ({ ...s, color }));
    if (strokeW != null) setStyle((s) => ({ ...s, strokeW }));
    if (opacity != null) setStyle((s) => ({ ...s, opacity }));
    if (fontId != null || size != null || bold != null || italic != null || underline != null || align != null) {
      setTextStyle((s) => ({
        ...s,
        ...(fontId != null ? { fontId } : {}),
        ...(size != null ? { size } : {}),
        ...(bold != null ? { bold } : {}),
        ...(italic != null ? { italic } : {}),
        ...(underline != null ? { underline } : {}),
        ...(align != null ? { align } : {}),
      }));
    }
    if (selectedIds.length === 0) return;
    // Apply the patch to EVERY selected object so a multi-selected set of
    // text boxes or shapes can be restyled in one click — instantly.
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, ...patch } : o)),
    }), false);
    pushHistory(objectsRef.current);
  }, [selectedIds, currentPage, updateObjects, pushHistory]);

  const duplicateSelection = useCallback(() => {
    const objs = objectsRef.current[currentPage] ?? [];
    const sel = objs.filter((o) => selectedIds.includes(o.id));
    if (sel.length === 0) return;
    // A duplicated replace-pair keeps its whiteout↔text pairing; every
    // duplicated group stays grouped under its own new id.
    const idMap = new Map<string, string>();
    for (const o of sel) idMap.set(o.id, makeObjId());
    const gidMap = new Map<string, string>();
    for (const o of sel) if (o.groupId && !gidMap.has(o.groupId)) gidMap.set(o.groupId, makeObjId());
    const copies: EditObj[] = sel.map((o) => ({
      ...o,
      id: idMap.get(o.id) ?? makeObjId(),
      pairId: o.pairId && idMap.has(o.pairId) ? (idMap.get(o.pairId) as string) : undefined,
      groupId: o.groupId ? gidMap.get(o.groupId) : undefined,
      x: o.x + 0.02, y: o.y + 0.02,
      x2: o.x2 != null ? o.x2 + 0.02 : undefined,
      y2: o.y2 != null ? o.y2 + 0.02 : undefined,
      points: o.points?.map((p) => ({ x: p.x + 0.02, y: p.y + 0.02 })),
    }));
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), ...copies] }));
    setSelectedIds(copies.map((c) => c.id));
  }, [selectedIds, currentPage, updateObjects]);

  const groupSelection = useCallback(() => {
    if (selectedIds.length < 2) return;
    const gid = makeObjId();
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, groupId: gid } : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  const ungroupSelection = useCallback(() => {
    const objs = objectsRef.current[currentPage] ?? [];
    const hasGroup = objs.some((o) => selectedIds.includes(o.id) && o.groupId);
    if (!hasGroup) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (selectedIds.includes(o.id) ? { ...o, groupId: undefined } : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  const deleteSelection = useCallback(() => {
    if (selectedIds.length === 0) return;
    // If deleting one half of a replace-edit pair, remove both halves.
    const doomed = new Set<string>(selectedIds);
    for (const arr of Object.values(objectsRef.current)) {
      for (const o of arr) {
        if (doomed.has(o.id) && o.pairId) doomed.add(o.pairId);
      }
    }
    updateObjects((prev) => {
      const next: Record<number, EditObj[]> = {};
      for (const [k, arr] of Object.entries(prev)) {
        next[Number(k)] = arr.filter((o) => !doomed.has(o.id));
      }
      return next;
    });
    setSelectedIds([]);
  }, [selectedIds, updateObjects]);

  // ─── Keyboard: undo/redo/delete/nudge ───
  const nudgeSelection = useCallback((dxPt: number, dyPt: number) => {
    if (selectedIds.length === 0) return;
    const { w, h } = baseWHRef.current;
    const byId = new Set(selectedIds);
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (byId.has(o.id)
        ? { ...o, x: o.x + dxPt / w, y: o.y + dyPt / h, x2: o.x2 != null ? o.x2 + dxPt / w : undefined, y2: o.y2 != null ? o.y2 + dyPt / h : undefined, points: o.points?.map((p) => ({ x: p.x + dxPt / w, y: p.y + dyPt / h })) }
        : o)),
    }));
  }, [selectedIds, currentPage, updateObjects]);

  useEffect(() => {
    if (!pdfFile) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (((e.ctrlKey || e.metaKey) && (e.shiftKey && e.key.toLowerCase() === 'z')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length) {
        e.preventDefault();
        deleteSelection();
      } else if (e.key === 'ArrowLeft' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(-1, 0);
      } else if (e.key === 'ArrowRight' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(1, 0);
      } else if (e.key === 'ArrowUp' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, -1);
      } else if (e.key === 'ArrowDown' && selectedIds.length) {
        e.preventDefault(); nudgeSelection(0, 1);
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
        setEditingTextId(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pdfFile, undo, redo, selectedIds, deleteSelection, nudgeSelection]);

  // ─── Save via pdf-lib ───
  const handleSave = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    const totalObjects = Object.values(objectsRef.current).reduce((m, arr) => m + arr.length, 0);
    if (totalObjects === 0) {
      setError('Add something first: pick a tool and click or drag on the page.');
      return;
    }
    setError(null);
    setSaveWarnings(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFString } = await import('pdf-lib');
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(15);
      const bytes = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      doc.registerFontkit(fontkit);
      const pages = doc.getPages();
      setProgressLabel('Drawing edits...');
      setProgress(45);

      // Font cache for this save: key = fontId|bold|italic
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fontCache = new Map<string, any>();
      const warnings: string[] = [];
      const getFont = async (o: EditObj) => {
        const fd = getFontById(o.fontId ?? 'helvetica');
        const bold = !!(fd.supportsBold && o.bold);
        const italic = !!(fd.supportsItalic && o.italic);
        const key = `${fd.id}|${bold ? 1 : 0}|${italic ? 1 : 0}`;
        let f = fontCache.get(key);
        if (f) return f;
        const stdEnum = getStandardFontEnum(fd, bold, italic);
        if (stdEnum) {
          f = await doc.embedFont(StandardFonts[stdEnum]);
        } else if (fd.source === 'custom' && fd.ttfFile) {
          let ttfBytes = fontBytesCacheRef.current.get(fd.id);
          if (!ttfBytes) {
            const res = await fetch(`/fonts/${fd.ttfFile}`);
            if (!res.ok) throw new Error(`Could not load font "${fd.name}".`);
            ttfBytes = await res.arrayBuffer();
            fontBytesCacheRef.current.set(fd.id, ttfBytes);
          }
          f = await doc.embedFont(ttfBytes, { subset: true });
        } else {
          f = await doc.embedFont(StandardFonts.Helvetica);
        }
        fontCache.set(key, f);
        return f;
      };

      // Clickable link annotation over a drawn line of text. A failing link
      // must never break the save, so everything is guarded.
      const addLinkAnnot = (
        page: (typeof pages)[number],
        rect: [number, number, number, number],
        url: string,
      ) => {
        try {
          const [x1, y1, x2, y2] = rect;
          const annot = doc.context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
            Border: [0, 0, 0],
            A: { S: 'URI', URI: PDFString.of(url) },
          });
          const ref = doc.context.register(annot);
          let annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
          if (!annots) {
            annots = doc.context.obj([]);
            page.node.set(PDFName.of('Annots'), annots);
          }
          annots.push(ref);
        } catch { /* ignore annotation failures */ }
      };

      for (let p = 1; p <= pages.length; p++) {
        const objs = objectsRef.current[p];
        if (!objs || objs.length === 0) continue;
        const page = pages[p - 1];
        const { width, height } = page.getSize();
        for (const o of objs) {
          const x = o.x * width;
          const yTop = o.y * height;
          const w = (o.w ?? 0) * width;
          const hgt = (o.h ?? 0) * height;
          const c = hexToRgb(o.color);
          const col = rgb(c.r / 255, c.g / 255, c.b / 255);
          switch (o.type) {
            case 'text': {
              const raw = (o.text ?? '');
              if (!raw.trim()) break;
              try {
                const font = await getFont(o);
                const fd = getFontById(o.fontId ?? 'helvetica');
                const isStandard = fd.source === 'standard';
                const size = o.size ?? 14;
                const lh = size * 1.25;
                const rawLines = raw.split('\n');
                const lines = isStandard ? rawLines.map((l) => sanitizeWinAnsi(l)) : rawLines;
                const widths = lines.map((l) => {
                  try { return font.widthOfTextAtSize(l, size); } catch { return l.length * size * 0.5; }
                });
                const maxW = Math.max(...widths, 1);
                const align = o.align ?? 'left';
                lines.forEach((line, i) => {
                  let lx = x;
                  if (align === 'center') lx = x + (maxW - widths[i]) / 2;
                  else if (align === 'right') lx = x + maxW - widths[i];
                  const baselineY = height - yTop - size * 0.925 - i * lh;
                  page.drawText(line, { x: lx, y: baselineY, size, font, color: col });
                  if ((o.underline || o.link) && line.trim()) {
                    const th = Math.max(0.5, size * 0.055);
                    page.drawRectangle({
                      x: lx,
                      y: baselineY - size * 0.18,
                      width: widths[i],
                      height: th,
                      color: col,
                      opacity: 1,
                    });
                  }
                  if (o.link && line.trim()) {
                    addLinkAnnot(page, [lx, baselineY - size * 0.25, lx + widths[i], baselineY + size * 0.85], o.link);
                  }
                });
              } catch {
                // Custom font failed to encode this text — retry with Helvetica.
                try {
                  const font = await doc.embedFont(StandardFonts.Helvetica);
                  const size = o.size ?? 14;
                  const lh = size * 1.25;
                  const lines = raw.split('\n').map((l) => sanitizeWinAnsi(l));
                  lines.forEach((line, i) => {
                    page.drawText(line, { x, y: height - yTop - size * 0.925 - i * lh, size, font, color: col });
                  });
                  warnings.push('Some text was saved with Helvetica because the chosen font could not render those characters.');
                } catch { /* give up on this object silently */ }
              }
              break;
            }
            case 'image': {
              if (!o.imageSrc) break;
              try {
                const isPng = o.imageSrc.startsWith('data:image/png');
                const img = isPng ? await doc.embedPng(o.imageSrc) : await doc.embedJpg(o.imageSrc);
                page.drawImage(img, { x, y: height - yTop - hgt, width: w, height: hgt });
              } catch {
                try {
                  const img = await doc.embedPng(o.imageSrc);
                  page.drawImage(img, { x, y: height - yTop - hgt, width: w, height: hgt });
                } catch { /* skip unreadable image */ }
              }
              break;
            }
            case 'rect':
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, borderColor: col, borderWidth: o.strokeW ?? 2, borderOpacity: 1 });
              break;
            case 'ellipse':
              page.drawEllipse({ x: x + w / 2, y: height - yTop - hgt / 2, xScale: Math.max(1, w / 2), yScale: Math.max(1, hgt / 2), borderColor: col, borderWidth: o.strokeW ?? 2 });
              break;
            case 'line':
              if (o.x2 != null && o.y2 != null) {
                page.drawLine({ start: { x, y: height - yTop }, end: { x: o.x2 * width, y: height - o.y2 * height }, color: col, thickness: o.strokeW ?? 2 });
              }
              break;
            case 'ink': {
              const pts = o.points ?? [];
              for (let s = 1; s < pts.length; s++) {
                page.drawLine({
                  start: { x: pts[s - 1].x * width, y: height - pts[s - 1].y * height },
                  end: { x: pts[s].x * width, y: height - pts[s].y * height },
                  color: col,
                  thickness: o.strokeW ?? 2,
                  lineCap: 1,
                });
              }
              break;
            }
            case 'highlight': {
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, color: col, opacity: o.opacity ?? 0.35 });
              break;
            }
            case 'whiteout': {
              // Expand the cover to fully hide the original line even after
              // the replacement grew, and paint it with the SAMPLED page
              // background color (no bright patch on colored pages).
              let wx = x, wy = yTop, ww = w, wh = hgt;
              if (o.pairId) {
                const pair = objs.find((p) => p.id === o.pairId && p.type === 'text');
                if (pair) {
                  try {
                    const font = await getFont(pair);
                    const r = whiteoutEffectiveRectPt(o, pair, width, height, (line, po) => {
                      try { return font.widthOfTextAtSize(line, po.size ?? 14); } catch { return line.length * (po.size ?? 14) * 0.55; }
                    });
                    wx = r.x; wy = r.y; ww = r.w; wh = r.h;
                  } catch { /* keep the stored cover rect */ }
                }
              }
              const cc = hexToRgb(o.coverColor ?? '#ffffff');
              page.drawRectangle({
                x: wx,
                y: height - wy - wh,
                width: Math.max(0.5, ww),
                height: Math.max(0.5, wh),
                color: rgb(cc.r / 255, cc.g / 255, cc.b / 255),
                opacity: 1,
              });
              break;
            }
          }
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setSaveWarnings(warnings.length ? `${warnings[0]} (${new Set(warnings).size} item${new Set(warnings).size === 1 ? '' : 's'} affected.)` : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages]);

  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-edited.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    renderTaskRef.current = null;
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setSaveWarnings(null);
    setObjectsByPage({});
    objectsRef.current = {};
    setSelectedIds([]);
    setActiveTool('select');
    setDraftSynced(null);
    setMarqueeSynced(null);
    setEditingTextId(null);
    setHoverItem(null);
    pageWHCacheRef.current = new Map();
    textItemsCacheRef.current = new Map();
    textLinesCacheRef.current = new Map();
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
  }, [setDraftSynced, setMarqueeSynced]);

  const selected = selectedIds.length
    ? (objectsByPage[currentPage] ?? []).find((o) => o.id === selectedIds[selectedIds.length - 1]) ?? null
    : null;
  const pageObjs = objectsByPage[currentPage] ?? [];
  const selectedObjs = selectedIds.length ? pageObjs.filter((o) => selectedIds.includes(o.id)) : [];
  const totalObjects = Object.values(objectsByPage).reduce((m, arr) => m + arr.length, 0);
  const { w: BASE_W, h: BASE_H } = baseWHRef.current;

  // ─── SVG preview rendering for one object ───
  const renderObjSvg = useCallback((o: EditObj, isDraft: boolean) => {
    const common = { stroke: o.color, strokeWidth: o.strokeW ?? 2, fill: 'none' as const };
    switch (o.type) {
      case 'text': {
        const lines = (o.text ?? '').split('\n');
        const size = o.size ?? 14;
        const lh = size * 1.25;
        const fd = getFontById(o.fontId ?? 'helvetica');
        const weight = fd.supportsBold && o.bold ? 700 : 400;
        const ital = fd.supportsItalic && o.italic ? 'italic' : 'normal';
        const widths = lines.map((l) => measureLinePt(l, o));
        const maxW = Math.max(...widths, 4);
        const anchorX = o.x * BASE_W;
        const align = o.align ?? 'left';
        const tx = align === 'center' ? anchorX + maxW / 2 : align === 'right' ? anchorX + maxW : anchorX;
        const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
        const baseY0 = o.y * BASE_H + size * 0.925;
        return (
          <g key={o.id} opacity={isDraft ? 0.8 : 1}>
            {o.underline && lines.map((l, i) => {
              if (!l.trim()) return null; // no underline on blank lines
              const wl = widths[i];
              const lx0 = align === 'center' ? tx - wl / 2 : align === 'right' ? tx - wl : tx;
              const uy = baseY0 + i * lh + size * 0.18;
              return <line key={`u${i}`} x1={lx0} y1={uy} x2={lx0 + wl} y2={uy} stroke={o.color} strokeWidth={Math.max(0.6, size * 0.055)} />;
            })}
            <text
              x={tx}
              y={baseY0}
              textAnchor={anchor}
              fontSize={size}
              fill={o.color}
              fontFamily={fd.cssFamily}
              fontWeight={weight}
              fontStyle={ital}
            >
              {lines.map((line, i) => (
                <tspan key={i} x={tx} y={baseY0 + i * lh}>{line || ' '}</tspan>
              ))}
            </text>
          </g>
        );
      }
      case 'image':
        return null; // images render as absolutely-positioned <img> below
      case 'rect':
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} {...common} />;
      case 'ellipse':
        return <ellipse key={o.id} cx={(o.x + (o.w ?? 0) / 2) * BASE_W} cy={(o.y + (o.h ?? 0) / 2) * BASE_H} rx={Math.max(0.5, (o.w ?? 0) / 2 * BASE_W)} ry={Math.max(0.5, (o.h ?? 0) / 2 * BASE_H)} {...common} />;
      case 'line':
        return <line key={o.id} x1={o.x * BASE_W} y1={o.y * BASE_H} x2={(o.x2 ?? o.x) * BASE_W} y2={(o.y2 ?? o.y) * BASE_H} {...common} strokeLinecap="round" />;
      case 'ink': {
        const pts = (o.points ?? []).map((p) => `${p.x * BASE_W},${p.y * BASE_H}`).join(' ');
        return <polyline key={o.id} points={pts} {...common} strokeLinecap="round" strokeLinejoin="round" />;
      }
      case 'highlight':
        return <rect key={o.id} x={o.x * BASE_W} y={o.y * BASE_H} width={Math.max(0.5, (o.w ?? 0) * BASE_W)} height={Math.max(0.5, (o.h ?? 0) * BASE_H)} fill={o.color} fillOpacity={o.opacity ?? 0.35} stroke="none" />;
      case 'whiteout': {
        const pair = o.pairId
          ? (objectsRef.current[o.page] ?? []).find((p) => p.id === o.pairId && p.type === 'text')
          : undefined;
        const live = pair && pair.id === editingTextId ? editingTextValue : undefined;
        const r = whiteoutEffectiveRectPt(o, pair, BASE_W, BASE_H, (l, po) => measureLinePt(l, po), live);
        return (
          <rect
            key={o.id}
            x={r.x}
            y={r.y}
            width={Math.max(0.5, r.w)}
            height={Math.max(0.5, r.h)}
            fill={o.coverColor ?? '#ffffff'}
            stroke="none"
          />
        );
      }
      default:
        return null;
    }
  }, [BASE_W, BASE_H, measureLinePt, editingTextId, editingTextValue]);

  const selectedBox = selected ? (selected.type === 'text' ? textObjBox(selected) : { w: (selected.w ?? 0) * BASE_W, h: (selected.h ?? 0) * BASE_H }) : null;

  // Union bounding box of everything selected (pt space) — floating toolbar anchor.
  const selUnion = (() => {
    if (selectedObjs.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const o of selectedObjs) {
      const b = objBBoxPt(o);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    }
    if (!Number.isFinite(minX)) return null;
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  })();

  // ─── Context flags ───
  const shapeContext = (['rect', 'ellipse', 'line', 'ink'].includes(activeTool)) || (selected ? ['rect', 'ellipse', 'line', 'ink'].includes(selected.type) : false);
  const highlightContext = activeTool === 'highlight' || selected?.type === 'highlight';
  const activeFontDef = getFontById(selected?.type === 'text' ? (selected.fontId ?? 'helvetica') : textStyle.fontId);
  const allGrouped = selectedObjs.length > 0 && selectedObjs.every((o) => o.groupId) && new Set(selectedObjs.map((o) => o.groupId)).size === 1;

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{children}</p>
  );

  // Ribbon (Word/PowerPoint-style toolbar) button style — 44px touch targets
  // on phones, compact on desktop
  const ribbonBtn = (activeState: boolean) =>
    'inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-colors ' +
    (activeState
      ? 'bg-primary text-primary-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground');
  const ribbonFmt = (activeState: boolean) =>
    'inline-flex h-10 w-10 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ' +
    (activeState
      ? 'bg-primary/15 text-primary'
      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground');

  // Values shown in the formatting ribbon: selected text object wins, else defaults
  const fmtFontId = selected?.type === 'text' ? (selected.fontId ?? 'helvetica') : textStyle.fontId;
  const fmtSize = selected?.type === 'text' ? Math.round(selected.size ?? 14) : textStyle.size;
  const fmtBold = selected?.type === 'text' ? !!selected.bold : textStyle.bold;
  const fmtItalic = selected?.type === 'text' ? !!selected.italic : textStyle.italic;
  const fmtUnderline = selected?.type === 'text' ? !!selected.underline : textStyle.underline;
  const fmtAlign = selected?.type === 'text' ? (selected.align ?? 'left') : textStyle.align;
  const fmtColor = selected?.type === 'text' ? selected.color : textStyle.color;
  const stylePresetId = matchStylePreset(fmtSize, fmtBold);
  const bulletsActive = editingTextId
    ? editingTextValue.split('\n').some((l) => BULLET_RE.test(l))
    : selectedObjs.some((o) => o.type === 'text' && (o.text ?? '').split('\n').some((l) => BULLET_RE.test(l)));
  const linkActive = editingTextId
    ? !!(objectsByPage[currentPage] ?? []).find((o) => o.id === editingTextId)?.link
    : selectedObjs.some((o) => o.type === 'text' && !!o.link);
  const hasTextTarget = !!editingTextId || selectedObjs.some((o) => o.type === 'text');

  return (
    <ContentPageShell>
      <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!pdfFile && (
          <PdfToolHero
            icon={<Pencil className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Edit"
            tagline="A Word-style PDF editor in your browser — click any text to edit or remove it, type new text with 16 fonts, bold, italic, underline and alignment, drop in images, highlight, draw, and whiteout anything. Move, resize, undo, redo, and save. 100% browser-based — your PDF never leaves your device."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="w-full">
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your edited PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {totalObjects} edit{totalObjects === 1 ? '' : 's'} applied · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      {saveWarnings && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">{saveWarnings}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={() => { if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current); setResultBlobUrl(null); setResultSize(0); }}
                          variant="outline"
                          className="rounded-full"
                        >
                          <Pencil className="h-4 w-4" /> Keep editing
                        </Button>
                        <Button onClick={handleReset} variant="outline" className="rounded-full">
                          <ArrowLeft className="h-4 w-4" /> Edit another PDF
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ═══ EDITOR WORKSPACE — nav rail + Word-style ribbon ═══ */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-edit/" />
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 editor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .editor-workspace { overflow: hidden !important; }
                    .editor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .editor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .editor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .editor-workspace > div > div:first-child,
                    .editor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .editor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .editor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .editor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageChosen}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Edit PDF"
                    icon={<Pencil className="h-5 w-5" />}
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    /* ── LEFT: Word/PowerPoint-style ribbon toolbar on top,
                       the page canvas below it, and the scrollable page
                       thumbnail rail on the right (multi-page PDFs only).
                       Click text = edit · click object = move · drag empty =
                       marquee multi-select · double-click empty = new text. ── */
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* ── RIBBON: tools + live formatting (Word Home-tab style) ── */}
                        <div
                          role="toolbar"
                          aria-label="Editor tools and formatting"
                          data-ribbon="1"
                          className="shrink-0 flex items-center gap-1.5 border-b border-border/60 bg-background/95 dark:bg-card/95 backdrop-blur px-2 py-1.5 overflow-x-auto custom-scrollbar"
                          onMouseDown={(ev) => {
                            // Word behavior: tapping a formatting control while the
                            // inline editor is open must NOT steal focus — otherwise
                            // the blur commits the edit and the editor closes after
                            // every Bold/Italic/Highlight tap. Tool buttons are
                            // excluded: they legitimately close the editor. Native
                            // form controls (select/input/label) must still receive
                            // the event so dropdowns open — the editor survives via
                            // the relatedTarget-aware blur handler instead.
                            const t = ev.target as HTMLElement;
                            const native = t.tagName === 'SELECT' || t.tagName === 'INPUT' || t.tagName === 'LABEL';
                            if (editingTextId && !native && !t.closest('button[aria-label*=" tool —"]')) ev.preventDefault();
                          }}
                        >
                          {/* Tool cluster */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {TOOL_META.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => { setActiveTool(t.id); if (t.id !== 'select') { setSelectedIds([]); setEditingTextId(null); } }}
                                aria-pressed={activeTool === t.id}
                                title={t.hint}
                                aria-label={`${t.label} tool — ${t.hint}`}
                                className={ribbonBtn(activeTool === t.id)}
                              >
                                <t.icon className="h-4 w-4" />
                              </button>
                            ))}
                          </div>
                          <span className="mx-1 h-6 w-px bg-border shrink-0" aria-hidden="true" />
                          {/* Text formatting cluster (always visible — applies to the
                              selected text box instantly, or sets defaults for new text) */}
                          <div className="flex items-center gap-1 shrink-0">
                            <select
                              value={fmtFontId}
                              onChange={(e) => restyleSelected({ fontId: e.target.value })}
                              className="h-8 w-32 lg:w-40 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
                              aria-label="Font family"
                              title="Font family"
                            >
                              {PDF_FONTS.map((f) => (
                                <option key={f.id} value={f.id}>{f.name}</option>
                              ))}
                            </select>
                            <select
                              value={stylePresetId}
                              onChange={(e) => {
                                const p = TEXT_STYLE_PRESETS.find((x) => x.id === e.target.value);
                                if (p) restyleSelected({ size: p.size, bold: p.bold });
                              }}
                              className="h-8 w-24 lg:w-28 rounded-md border border-border bg-card px-1.5 text-xs font-semibold text-foreground shrink-0"
                              aria-label="Text style preset"
                              title="Text style: Title, Subtitle, Heading, Body…"
                            >
                              <option value="custom" disabled>Custom</option>
                              {TEXT_STYLE_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>{p.label}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => restyleSelected({ size: Math.max(6, fmtSize - 1) })}
                              className={ribbonFmt(false)}
                              aria-label="Smaller text"
                              title="Smaller text"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={6}
                              max={96}
                              value={fmtSize}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (Number.isFinite(n)) restyleSelected({ size: Math.min(96, Math.max(6, n)) });
                              }}
                              className="h-8 w-11 rounded-md border border-border bg-card text-center text-xs font-bold tabular-nums text-foreground shrink-0"
                              aria-label="Font size in points"
                              title="Font size (pt)"
                            />
                            <button
                              type="button"
                              onClick={() => restyleSelected({ size: Math.min(96, fmtSize + 1) })}
                              className={ribbonFmt(false)}
                              aria-label="Bigger text"
                              title="Bigger text"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-1" />
                            <button
                              type="button"
                              onClick={() => restyleSelected({ bold: !fmtBold })}
                              disabled={!activeFontDef.supportsBold}
                              title={activeFontDef.supportsBold ? 'Bold' : `${activeFontDef.name} has no bold variant`}
                              aria-pressed={fmtBold}
                              className={ribbonFmt(fmtBold) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => restyleSelected({ italic: !fmtItalic })}
                              disabled={!activeFontDef.supportsItalic}
                              title={activeFontDef.supportsItalic ? 'Italic' : `${activeFontDef.name} has no italic variant`}
                              aria-pressed={fmtItalic}
                              className={ribbonFmt(fmtItalic) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => restyleSelected({ underline: !fmtUnderline })}
                              title="Underline"
                              aria-pressed={fmtUnderline}
                              className={ribbonFmt(fmtUnderline)}
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                            <span className="w-1" />
                            {(['left', 'center', 'right'] as const).map((a) => {
                              const IconCmp = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                              return (
                                <button
                                  key={a}
                                  type="button"
                                  onClick={() => restyleSelected({ align: a })}
                                  title={`Align ${a}`}
                                  aria-pressed={fmtAlign === a}
                                  aria-label={`Align ${a}`}
                                  className={ribbonFmt(fmtAlign === a)}
                                >
                                  <IconCmp className="h-4 w-4" />
                                </button>
                              );
                            })}
                            <label
                              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border cursor-pointer"
                              title="Text color"
                              aria-label="Text color"
                            >
                              <span className="h-4 w-4 rounded-sm border border-border" style={{ backgroundColor: fmtColor }} />
                              <input
                                type="color"
                                value={fmtColor}
                                onChange={(e) => restyleSelected({ color: e.target.value })}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                aria-label="Pick text color"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={toggleBullets}
                              disabled={!hasTextTarget}
                              aria-pressed={bulletsActive}
                              title={bulletsActive ? 'Remove bullet list' : 'Bullet list — Enter keeps adding bullets'}
                              aria-label="Toggle bullet list"
                              className={ribbonFmt(bulletsActive) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <ListIcon className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { void applyLinkToSelection(); }}
                              disabled={!hasTextTarget}
                              aria-pressed={linkActive}
                              title={linkActive ? 'Remove link' : 'Make this text a clickable link (paste the URL)'}
                              aria-label="Toggle hyperlink"
                              className={ribbonFmt(linkActive) + ' disabled:opacity-40 disabled:pointer-events-none'}
                            >
                              <LinkIcon className="h-4 w-4" />
                            </button>
                          </div>
                          {/* Shape / highlight context cluster — also shown while a
                              text box is being edited so a SELECTED substring can be
                              highlighted Word-style (select → tap a color) */}
                          {(shapeContext || highlightContext || !!editingTextId) && (
                            <>
                              <span className="mx-1 h-6 w-px bg-border shrink-0" aria-hidden="true" />
                              <div className="flex items-center gap-1.5 shrink-0">
                                {shapeContext && !(selected?.type === 'whiteout') && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-semibold text-muted-foreground shrink-0">Stroke</span>
                                    <input
                                      type="range"
                                      min={1}
                                      max={16}
                                      step={1}
                                      value={selected?.strokeW ?? style.strokeW}
                                      onChange={(e) => restyleSelected({ strokeW: Number(e.target.value) })}
                                      className="w-16 lg:w-24 accent-[var(--color-primary, #7c3aed)]"
                                      aria-label="Stroke width in points"
                                    />
                                    <span className="text-[10px] font-bold tabular-nums w-6 text-right text-muted-foreground">{selected?.strokeW ?? style.strokeW}</span>
                                  </div>
                                )}
                                {highlightContext || !!editingTextId ? (
                                  <div className="flex items-center gap-1">
                                    {HIGHLIGHT_PRESETS.slice(0, 6).map((c) => (
                                      <button
                                        key={c}
                                        type="button"
                                        onClick={() => {
                                          if (editingTextId && lastSelRef.current && lastSelRef.current.end > lastSelRef.current.start) {
                                            addHighlightFromSelection(c);
                                          } else {
                                            restyleSelected({ color: c });
                                          }
                                        }}
                                        className={'h-6 w-6 sm:h-5 sm:w-5 rounded-full border-2 transition-transform hover:scale-110 shrink-0 ' + ((selected?.color ?? style.color) === c ? 'border-primary ring-2 ring-primary/30' : 'border-border')}
                                        style={{ backgroundColor: c }}
                                        aria-label={`Highlight color ${c}`}
                                        title="Highlight selected text"
                                      />
                                    ))}
                                    {!editingTextId && (
                                      <input
                                        type="range"
                                        min={10}
                                        max={90}
                                        step={5}
                                        value={Math.round((selected?.opacity ?? style.opacity) * 100)}
                                        onChange={(e) => restyleSelected({ opacity: Number(e.target.value) / 100 })}
                                        className="w-14 lg:w-20 accent-[var(--color-primary, #7c3aed)]"
                                        aria-label="Highlight opacity"
                                      />
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            </>
                          )}
                          {/* Right cluster: undo / redo */}
                          <div className="ml-auto flex items-center gap-0.5 pl-2 shrink-0">
                            <button
                              type="button"
                              onClick={undo}
                              disabled={!historyMeta.canUndo || isProcessing}
                              className={ribbonBtn(false) + ' disabled:opacity-30 disabled:pointer-events-none'}
                              aria-label="Undo"
                              title="Undo (Ctrl+Z)"
                            >
                              <Undo2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={redo}
                              disabled={!historyMeta.canRedo || isProcessing}
                              className={ribbonBtn(false) + ' disabled:opacity-30 disabled:pointer-events-none'}
                              aria-label="Redo"
                              title="Redo (Ctrl+Shift+Z)"
                            >
                              <Redo2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* ── CANVAS + THUMB RAIL ── */}
                        <div className="flex-1 min-h-0 flex">
                          <div
                            ref={canvasWrapRef}
                            className={'flex-1 min-w-0 flex h-full w-full min-h-0 items-center justify-center overflow-auto p-4 transition-shadow ' + (imageDragOver ? 'ring-2 ring-inset ring-primary' : '')}
                            onDragOver={(e) => {
                              const hasFile = Array.from(e.dataTransfer.types).includes('Files');
                              if (hasFile) { e.preventDefault(); setImageDragOver(true); }
                            }}
                            onDragLeave={(e) => { e.preventDefault(); setImageDragOver(false); }}
                            onDrop={handleCanvasFileDrop}
                          >
                            <div className="relative m-auto shadow-[0_4px_24px_rgba(0,0,0,0.35)]" style={{ lineHeight: 0, flex: '0 0 auto' }}>
                              {isReading && (
                                <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80">
                                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                                </div>
                              )}
                              <canvas ref={canvasRef} className="block bg-white" aria-label={`PDF page ${currentPage} preview`} />
                              {/* Overlay: SVG in pt space + interaction layer */}
                              <div
                                ref={overlayRef}
                                className="absolute inset-0"
                                style={{
                                  cursor: editingTextId ? 'text' : activeTool === 'select' ? (hoverItem ? 'text' : 'default') : activeTool === 'image' ? 'copy' : 'crosshair',
                                  touchAction: activeTool === 'ink' || activeTool === 'select' ? 'none' : 'auto',
                                }}
                                onPointerDown={onOverlayPointerDown}
                                onPointerMove={onOverlayPointerMove}
                                onPointerUp={onOverlayPointerUp}
                                onPointerCancel={onOverlayPointerUp}
                              >
                                <svg
                                  className="absolute inset-0 w-full h-full"
                                  viewBox={`0 0 ${BASE_W} ${BASE_H}`}
                                  preserveAspectRatio="none"
                                  aria-hidden="true"
                                >
                                  {pageObjs.filter((o) => o.type !== 'image' && o.id !== editingTextId).map((o) => renderObjSvg(o, false))}
                                  {draft ? renderObjSvg(draft, true) : null}
                                  {/* marquee multi-select rect */}
                                  {marquee && (
                                    <rect
                                      x={marquee.x}
                                      y={marquee.y}
                                      width={marquee.w}
                                      height={marquee.h}
                                      fill="#7c3aed"
                                      fillOpacity={0.08}
                                      stroke="#7c3aed"
                                      strokeOpacity={0.8}
                                      strokeWidth={1}
                                      strokeDasharray="4 3"
                                    />
                                  )}
                                  {/* hover highlight over original text */}
                                  {hoverItem && !draft && !marquee && !editingTextId && (
                                    <rect
                                      x={hoverItem.x * BASE_W}
                                      y={hoverItem.y * BASE_H}
                                      width={hoverItem.w * BASE_W}
                                      height={hoverItem.h * BASE_H}
                                      fill={activeTool === 'highlight' ? style.color : activeTool === 'whiteout' ? '#f43f5e' : '#7c3aed'}
                                      fillOpacity={0.18}
                                      stroke={activeTool === 'highlight' ? style.color : activeTool === 'whiteout' ? '#f43f5e' : '#7c3aed'}
                                      strokeOpacity={0.7}
                                      strokeWidth={1}
                                      strokeDasharray="3 2"
                                    />
                                  )}
                                  {/* selection outlines (every selected object) */}
                                  {selectedObjs.filter((o) => o.type !== 'image' && o.id !== editingTextId).map((o) => {
                                    const b = o.type === 'text' ? textObjBox(o) : { w: (o.w ?? 0) * BASE_W, h: (o.h ?? 0) * BASE_H };
                                    return (
                                      <rect
                                        key={`sel-${o.id}`}
                                        x={o.x * BASE_W - 3}
                                        y={o.y * BASE_H - 3}
                                        width={Math.max(8, b.w) + 6}
                                        height={Math.max(8, b.h) + 6}
                                        fill="none"
                                        stroke="#7c3aed"
                                        strokeWidth={1.5}
                                        strokeDasharray="4 3"
                                      />
                                    );
                                  })}
                                  {/* resize handle — single selection only (shapes + images;
                                      text resizes via the font-size controls, like Word) */}
                                  {selectedObjs.length === 1 && selected && selected.type !== 'line' && selected.type !== 'ink' && selected.type !== 'text' && selectedBox && (
                                    <rect
                                      x={selected.x * BASE_W + Math.max(8, selectedBox.w) - 1}
                                      y={selected.y * BASE_H + Math.max(8, selectedBox.h) - 1}
                                      width={12}
                                      height={12}
                                      fill="#7c3aed"
                                      stroke="#ffffff"
                                      strokeWidth={1.5}
                                      style={{ cursor: 'nwse-resize' }}
                                      onPointerDown={(ev) => {
                                        ev.stopPropagation();
                                        try { (overlayRef.current as HTMLDivElement)?.setPointerCapture?.(ev.pointerId); } catch { /* ignore */ }
                                        dragStateRef.current = {
                                          kind: 'resize',
                                          startX: selected.x * BASE_W + Math.max(8, selectedBox.w),
                                          startY: selected.y * BASE_H + Math.max(8, selectedBox.h),
                                          orig: selected,
                                        };
                                      }}
                                    />
                                  )}
                                </svg>
                                {/* Images render as DOM elements so dataURLs display natively */}
                                {pageObjs.filter((o) => o.type === 'image').map((o) => (
                                  <img
                                    key={o.id}
                                    src={o.imageSrc}
                                    alt="Placed image"
                                    draggable={false}
                                    className={'absolute pointer-events-none ' + (selectedIds.includes(o.id) ? 'outline outline-2 outline-dashed outline-[#7c3aed]' : '')}
                                    style={{
                                      left: `${o.x * 100}%`,
                                      top: `${o.y * 100}%`,
                                      width: `${(o.w ?? 0) * 100}%`,
                                      height: `${(o.h ?? 0) * 100}%`,
                                    }}
                                  />
                                ))}
                                {/* PowerPoint-style floating toolbar above the selection */}
                                {selUnion && !editingTextId && (() => {
                                  const cx = Math.min(0.9, Math.max(0.1, ((selUnion.x + selUnion.w / 2) / BASE_W) * 100));
                                  const above = selUnion.y / BASE_H > 0.12;
                                  const topPct = above
                                    ? Math.max(2, (selUnion.y / BASE_H) * 100)
                                    : Math.min(97, ((selUnion.y + selUnion.h) / BASE_H) * 100);
                                  return (
                                    <div
                                      role="toolbar"
                                      aria-label="Selected object actions"
                                      className="absolute z-20 flex items-center gap-0.5 rounded-xl border border-border bg-card/95 dark:bg-slate-900/95 shadow-lg backdrop-blur px-1 py-1"
                                      style={{
                                        left: `${cx}%`,
                                        top: `${topPct}%`,
                                        transform: above ? 'translate(-50%, calc(-100% - 6px))' : 'translate(-50%, 6px)',
                                      }}
                                      onPointerDown={(e) => e.stopPropagation()}
                                    >
                                      {selected?.type === 'text' && (
                                        <button
                                          type="button"
                                          onClick={() => startEditObj(selected)}
                                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-primary hover:bg-primary/10 transition-colors"
                                          title="Edit this text"
                                        >
                                          <TypeIcon className="h-3.5 w-3.5" /> Edit
                                        </button>
                                      )}
                                      {selectedObjs.length >= 2 && !allGrouped && (
                                        <button
                                          type="button"
                                          onClick={groupSelection}
                                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                          title="Group — move and delete these together"
                                        >
                                          <Combine className="h-3.5 w-3.5" /> Group
                                        </button>
                                      )}
                                      {allGrouped && (
                                        <button
                                          type="button"
                                          onClick={ungroupSelection}
                                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold text-foreground hover:bg-muted/60 transition-colors"
                                          title="Ungroup"
                                        >
                                          <Layers className="h-3.5 w-3.5" /> Ungroup
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={duplicateSelection}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                        title="Duplicate"
                                        aria-label="Duplicate selection"
                                      >
                                        <Copy className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={deleteSelection}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                                        title="Delete"
                                        aria-label="Delete selection"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  );
                                })()}
                                {/* Inline text editor — transparent, exactly sized.
                                    Type/backspace/Enter work like Notepad; the box
                                    auto-sizes to the content and the paired cover
                                    grows with it (no background, no dual text). */}
                                {editingTextId && (() => {
                                  const te = (objectsByPage[currentPage] ?? []).find((o) => o.id === editingTextId);
                                  if (!te) return null;
                                  const fd = getFontById(te.fontId ?? 'helvetica');
                                  const previewCss = getPreviewFontCss(fd, !!te.bold, !!te.italic);
                                  const lines = editingTextValue.split('\n');
                                  let maxWpx = 60;
                                  for (const l of lines) maxWpx = Math.max(maxWpx, measureLinePt(l, te) * pxPerPt);
                                  const size = te.size ?? 14;
                                  const lh = size * 1.25;
                                  const align = te.align ?? 'left';
                                  const trackSel = (el: HTMLTextAreaElement) => {
                                    if (!editingTextId) return;
                                    lastSelRef.current = { id: editingTextId, start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 };
                                  };
                                  return (
                                    <textarea
                                      ref={textareaRef}
                                      value={editingTextValue}
                                      onChange={(ev) => setEditingTextValue(ev.target.value)}
                                      onBlur={(ev) => {
                                        const to = ev.relatedTarget as HTMLElement | null;
                                        if (to && to.closest('[data-ribbon]')) {
                                          // Focus moved into the formatting ribbon —
                                          // keep the editor open and just sync the
                                          // text so ribbon taps apply to it.
                                          syncEditingValueRef.current();
                                          return;
                                        }
                                        commitTextEdit();
                                      }}
                                      onSelect={(ev) => trackSel(ev.currentTarget)}
                                      onKeyUp={(ev) => trackSel(ev.currentTarget)}
                                      onMouseUp={(ev) => trackSel(ev.currentTarget)}
                                      onKeyDown={(ev) => {
                                        if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) {
                                          // Word/Notepad bullet lists: Enter continues
                                          // the list; Enter on an empty bullet ends it.
                                          const el = ev.currentTarget;
                                          const pos = el.selectionStart ?? 0;
                                          const end = el.selectionEnd ?? pos;
                                          const lineStart = el.value.lastIndexOf('\n', Math.max(0, pos - 1)) + 1;
                                          const line = el.value.slice(lineStart, Math.max(lineStart, pos));
                                          const m = /^(\s*)•\s?(.*)$/.exec(line);
                                          if (m) {
                                            ev.preventDefault();
                                            if (!m[2].trim()) {
                                              const next = el.value.slice(0, lineStart) + m[1] + el.value.slice(end);
                                              flushSync(() => setEditingTextValue(next));
                                              focusTextareaNow(lineStart + m[1].length);
                                              return;
                                            }
                                            const ins = `\n${m[1]}• `;
                                            const next = el.value.slice(0, pos) + ins + el.value.slice(end);
                                            flushSync(() => setEditingTextValue(next));
                                            focusTextareaNow(pos + ins.length);
                                            return;
                                          }
                                        }
                                        if (ev.key === 'Escape') {
                                          ev.preventDefault();
                                          commitTextEdit();
                                        }
                                        ev.stopPropagation();
                                      }}
                                      className="absolute z-10 bg-transparent border-0 caret-current resize-none overflow-hidden outline-none focus:outline-none"
                                      style={{
                                        left: `${te.x * 100}%`,
                                        top: `${te.y * 100}%`,
                                        fontSize: `${size * pxPerPt}px`,
                                        lineHeight: 1.25,
                                        fontFamily: previewCss.fontFamily,
                                        fontWeight: previewCss.fontWeight,
                                        fontStyle: previewCss.fontStyle,
                                        textDecoration: te.underline ? 'underline' : 'none',
                                        textAlign: align,
                                        color: te.color,
                                        minWidth: '24px',
                                        width: `${Math.ceil(maxWpx + 8)}px`,
                                        height: `${Math.ceil(lines.length * lh * pxPerPt + 4)}px`,
                                        padding: 0,
                                        touchAction: 'auto',
                                      }}
                                      aria-label="Edit text content"
                                      spellCheck={false}
                                      autoCapitalize="off"
                                      autoCorrect="off"
                                    />
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                          {/* Scrollable page-thumbnail rail — every page of a
                              multi-page PDF shows as a small, clickable thumbnail
                              beside the canvas. Lazy-rendered through a sequential
                              queue with a capped cache, so even 1000-page files
                              scroll smoothly (single-page docs: hidden). */}
                          <PdfPageThumbRail
                            pdfDoc={pdfDocRef.current}
                            numPages={numPages ?? 0}
                            pageNum={currentPage}
                            onSelect={(n) => { setCurrentPage(n); setSelectedIds([]); setEditingTextId(null); }}
                            ariaLabel="PDF pages"
                          />
                        </div>
                      </div>
                    }
                    /* ── RIGHT: lean settings — zoom, page, undo/redo.
                       All tools + formatting live in the ribbon above the
                       page, and a floating toolbar sits on the selection. ── */
                    rightPane={
                      <div className="w-full">
                        {/* View: zoom — shared control, same in every tool */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Zoom</SectionLabel>
                          <PdfSettingsZoom
                            zoom={zoom}
                            onZoomChange={(z) => setZoom(z)}
                            min={0.4}
                            max={3}
                            onFit={() => setZoom(1)}
                          />
                        </div>

                        {/* Page navigation — shared control, same in every tool */}
                        <div className="py-4 border-b border-border/70">
                          <SectionLabel>Page</SectionLabel>
                          <PdfSettingsPageNav
                            page={currentPage}
                            numPages={numPages}
                            onPageChange={(n) => { setCurrentPage(n); setSelectedIds([]); setEditingTextId(null); }}
                          />
                        </div>

                        {/* Undo / Redo — shared control, same in every tool */}
                        <div className="py-4 border-b border-border/70">
                          <PdfSettingsUndoRedo
                            canUndo={historyMeta.canUndo}
                            canRedo={historyMeta.canRedo}
                            onUndo={undo}
                            onRedo={redo}
                            disabled={isProcessing}
                          />
                          <p className="mt-1.5 text-[10px] text-muted-foreground">
                            {totalObjects} edit{totalObjects === 1 ? '' : 's'} · page {currentPage} has {pageObjs.length}
                          </p>
                        </div>

                        {/* Quick legend: what the mouse does right now */}
                        <div className="py-4">
                          <SectionLabel>Mouse</SectionLabel>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {editingTextId
                              ? 'Type directly · Backspace deletes · Enter makes a new line (bullets keep going) · use the bar above for font, color, bullets and links · click outside to finish.'
                              : activeTool === 'select'
                                ? 'Click text to edit it · click an empty spot and start typing · click an object to move it · drag empty space to multi-select.'
                                : activeTool === 'text'
                                  ? 'Click the page to type.'
                                  : activeTool === 'image'
                                    ? 'Click the page to place an image.'
                                    : activeTool === 'ink'
                                      ? 'Drag to draw.'
                                      : 'Drag on the page.'}
                          </p>
                        </div>

                        {error && !isProcessing && (
                          <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                      </div>
                    }
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || totalObjects === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : `${totalObjects} edit${totalObjects === 1 ? '' : 's'} on ${numPages ?? '?'} page${numPages === 1 ? '' : 's'}`}
                  />
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                  >
                    <Settings2 className="h-4 w-4" />
                    Tools
                  </button>
                </>
              )}
          </div>
        </section>

        {!pdfFile && (<>
          <ToolDemoImage
          src="/images/pdf-tools/pdf-edit.webp"
          alt="Free online PDF editor illustration showing Word-style text editing, highlight, and shape tools working on a document page"
          ariaLabel="pdf-edit illustration"
          eager={false}
          />
        <FeatureList title='The Best Free PDF Editor' sub='Word-style text editing, 16 fonts, images, shapes, highlight, whiteout, full undo. No signup, no watermark, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />
        <HowItWorksSteps title='Edit a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
        <UseCaseList title='Edit PDFs for Every Job' sub='Forms, contracts, brands, homework, and corrections — one editor covers them all.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to editing PDFs online">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Edit: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about editing PDFs in your browser — Word-style text editing, how whiteout works, what undo remembers, and why the saved file stays clean.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is an Online PDF Editor?</h3>
                <p>
                  An <strong>online PDF editor</strong> is a tool that lets you change a PDF — fix text, remove content, add new text and images, highlight, and draw — without installing software. You upload nothing: the file opens in your browser, you edit right on the page, and the tool saves a new PDF with your changes drawn on top of the original pages.
                </p>
                <p>
                  This editor works like a word processor: click any text on the page to edit it in place, or click an empty spot to type something new. A Word-style formatting bar gives you 16 fonts, size, bold, italic, underline, alignment, and color. Images, shapes, highlights, whiteout boxes, and a freehand pen cover everything else. Every change is undoable, every page is editable, and the saved file stays clean — no watermarks, no recompression of your original pages.
                </p>

                <h3>Why Use Our Free PDF Editor?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Click-to-edit text.</strong> Select the Text tool and click a word: the editor covers the original glyphs and opens an editable box at the same position and size, pre-filled with the original content. Type your correction and save.
                  </li>
                  <li>
                    <strong>Word-style formatting.</strong> Sixteen fonts with true bold and italic for the standard families, font size, underline, alignment, and color — the text controls you already know.
                  </li>
                  <li>
                    <strong>Full undo and redo.</strong> Every add, move, resize, restyle, and delete is recorded. Ctrl+Z steps back, Ctrl+Shift+Z steps forward — dozens of steps deep.
                  </li>
                  <li>
                    <strong>Fast on big documents.</strong> Pages render one at a time on demand with stale renders cancelled, so a 1000-page file stays smooth — no lag, no crash, no memory build-up.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install, no account, no upload. pdf-lib and pdf.js do all the work inside your browser.
                  </li>
                </ul>

                <h3>How the Editor Works: A Simple Explanation</h3>
                <p>
                  The editor uses two libraries together. <strong>pdf.js</strong> draws the current page onto the screen so you can see exactly where everything sits, and also maps every run of text so the editor knows what you clicked. <strong>pdf-lib</strong> does the saving: it takes the original PDF and, for every object you placed, draws it onto the real page with real PDF drawing commands — text with embedded fonts, images at their placed size, shapes as vector outlines, highlights as translucent rectangles, whiteout as solid white.
                </p>
                <p>
                  Because the objects you create are stored separately until you save, nothing is permanent while you work. Move a box ten times, undo six steps, delete the rest — the original PDF is untouched the whole time. Only when you click Save PDF does the tool write your final objects into a new file.
                </p>

                <h3>Step-by-Step: Editing a PDF</h3>
                <p>Follow these four steps for a typical edit:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone, drag a file in, or paste from clipboard. The first page opens in a clean preview.
                  </li>
                  <li>
                    <strong>Edit text.</strong> Pick the Text tool and click a word to change it, or click empty space to add new text. Use the formatting panel for font, size, bold, italic, underline, alignment, and color. Pick Remove and click a word to delete it.
                  </li>
                  <li>
                    <strong>Adjust and fix.</strong> Use the Select tool to click anything you placed — drag to move, pull the corner handle to resize, restyle in the panel, press Delete to remove. Zoom and page controls live in the settings panel.
                  </li>
                  <li>
                    <strong>Save and download.</strong> Click Save PDF. The tool draws every object onto the real pages and offers the finished file. Download it and open it in any viewer to confirm.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Editing</h3>
                <p>Here are three real jobs the editor handles:</p>
                <ul>
                  <li>
                    <strong>Fixing a wrong date on a form.</strong> A renter clicks the old date, types the correct one in the same spot, and saves. Thirty seconds, no design software.
                  </li>
                  <li>
                    <strong>Reviewing a contract.</strong> A consultant highlights the payment clause, boxes the deadline with an ellipse, and types &quot;please confirm before signing&quot; next to it. The marked-up file goes back to the client the same hour.
                  </li>
                  <li>
                    <strong>Branding a handout.</strong> A tutor drops the academy logo on the cover page of a worksheet, resizes it to fit the top corner, and saves. Every future handout starts from the branded copy.
                  </li>
                </ul>

                <h3>Who Uses a PDF Editor? Roles and Jobs</h3>
                <p>Many people need to mark or fix a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers.</strong> Filling missing fields, correcting dates, and stamping approval notes on invoices and forms.
                  </li>
                  <li>
                    <strong>Teachers and students.</strong> Marking up essays, highlighting key passages, and adding comments in the margin.
                  </li>
                  <li>
                    <strong>Freelancers and consultants.</strong> Updating contract numbers and marking changes before sending drafts back to clients.
                  </li>
                  <li>
                    <strong>Small businesses.</strong> Adding a logo to quotes and delivery notes, and whiteing out last month&apos;s prices.
                  </li>
                  <li>
                    <strong>Anyone with a form.</strong> Typing into PDFs that were never designed to be filled in, then printing or sharing the result.
                  </li>
                </ul>

                <h3>Tips for Clean, Reliable Edits</h3>
                <ul>
                  <li>
                    <strong>Match the original look.</strong> After clicking existing text, set the color to match the document before you retype — the editor cannot read the original color, so it starts with your chosen color.
                  </li>
                  <li>
                    <strong>Zoom in for fine placement.</strong> Drag the zoom slider in the settings panel to 150–200% when placing small text or aligning a highlight with a line.
                  </li>
                  <li>
                    <strong>Use whiteout for permanent removal.</strong> A whiteout box covers content with solid white, which is exactly what most &quot;text removal&quot; in free editors does. For legally safe redaction, pair it with the PDF Redact tool.
                  </li>
                  <li>
                    <strong>Undo is your safety net.</strong> Every step is recorded, so experiment freely — the original file is never modified until you save.
                  </li>
                </ul>

                <h3>Frequently Asked Questions About Editing PDFs</h3>
                <p>
                  People usually ask whether the tool can change text that is already in the file. Yes — click it with the Text tool and type over it; the editor covers the original glyphs and places your new text at the same position and size. They also ask about privacy: the PDF is processed entirely in your browser with pdf.js and pdf-lib, so it is never uploaded anywhere. And about quality: your original pages are never re-compressed, so the saved file looks exactly like the original plus your edits.
                </p>
              </article>
            </div>
          </div>
        </section>

        <ToolFaq title='PDF Edit FAQ' faqs={FAQ_ITEMS} />

        <RelatedPdfTools currentHref="/pdf-edit/" />
        </>)}

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
