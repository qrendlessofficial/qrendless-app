'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo, type ElementType } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import {
  Type,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  Move,
  Palette,
  CheckCircle2,
  Bold,
  Italic,
  Underline,
  Square,
  Sparkles,
  AlignLeft,
  AlignJustify,
  CircleDot,
  Hash,
  FileUp,
  TriangleAlert,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Add Any Text", "100% Browser-Based", "No Sign-up Needed",
// "Click to Place") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Add', desc: 'Type your text, pick size and color, click on the preview where you want the text. Get the new PDF in seconds. No waiting, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Full Control', desc: 'Set the text, font size (8-72pt), color, opacity, rotation, and exact X and Y position. Place text precisely on any page.', color: 'from-amber-600 to-amber-500' },
  { icon: MousePointerClick, title: 'Click to Place', desc: 'See a live preview of the page. Click anywhere on it to place the text right there. Or type exact X and Y coordinates in points.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Add Notes', desc: 'Add a small note to a PDF page — a comment, a reminder, or a quick fix — without changing the original text.' },
  { icon: Eye, name: 'Label Pages', desc: 'Add a "Page 1 of 10" label, a "DRAFT" stamp, or a section name on any page. Place it in any corner or center.' },
  { icon: Smartphone, name: 'Add a Date', desc: 'Stamp the date a document was signed or approved. The text stays on the page forever, in any color and size.' },
  { icon: Boxes, name: 'Add a Signature', desc: 'Type your name in a script-like color and size to fake a signature. Or add a tagline like "Approved by Jane Doe".' },
  { icon: Move, name: 'Position Precisely', desc: 'Need the text at exactly X=72, Y=36? Type those numbers in. Perfect for forms, watermarks, or precise placement.' },
  { icon: Globe, name: 'Add a Brand', desc: 'Add your website name or company name to the bottom corner of every page. Free branding for slide decks and ebooks.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows a live preview of the first page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Type Text and Pick Options', desc: 'Type your text, pick a font size (8-72pt), color, opacity, and rotation, and the page to add it on. Type X and Y or click on the preview to place it.' },
  { icon: FileDown, title: '3. Add Text and Download', desc: 'Click "Add Text". pdf-lib draws your text on the page with your exact settings. Click Download and the new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the add text to PDF tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add text to one PDF or a hundred — same free price forever.' },
  { q: 'How does the add text to PDF tool work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You type your text, pick a font size, color, opacity, and rotation, then choose a page. The tool calls page.drawText() with your settings on the page you pick, then saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text drawing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How do I position the text on the page?', a: 'Two ways. Type X and Y in the inputs (in points from the bottom-left corner — 1 point is 1/72 inch), or click on the live preview image to place the text exactly where you want it. The X and Y inputs update when you click.' },
  { q: 'How is this different from the watermark tool?', a: 'The watermark tool stamps one piece of text on every page in a preset position with a big centered look. This tool lets you place text precisely on one page (or every page) at exact X and Y coordinates, with full control over font size, color, opacity, and rotation. Use the watermark tool for "DRAFT" or "CONFIDENTIAL" stamps. Use this tool for notes, labels, dates, signatures, or precise text placement.' },
  { q: 'What font does the tool use?', a: 'You can pick from a set of built-in fonts (clean sans-serif and classic serif options) plus premium display fonts that ship with the site. Characters that a standard PDF font cannot draw are removed automatically before the text is written, and the tool tells you when that happened.' },
  { q: 'Can I add text on more than one page?', a: 'Yes. Pick "All Pages" to add the same text on every page at the same X and Y position, or "Specific Page" to add it on only one page. You can run the tool multiple times on the result if you want different text on different pages.' },
  { q: 'Can I add text to a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add text to that copy here.' },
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

type ApplyMode = 'specific' | 'all';
type TextAlignment = 'left' | 'center' | 'right' | 'justify';

// PDFCraft parity helpers ───

// PDFCraft page_add_text wraps the text into a box of `width` points (default
// 200). Greedy word wrap per paragraph; a word wider than the box gets its own
// row. Each row carries a flag marking the LAST row of its paragraph — justify
// spreads only the rows before it.
function wrapTextToWidth(paragraphs: string[], width: number, measure: (s: string) => number): Array<{ text: string; isLast: boolean }> {
  const out: Array<{ text: string; isLast: boolean }> = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    const rows: string[] = [];
    let row = '';
    for (const word of words) {
      const candidate = row.length === 0 ? word : `${row} ${word}`;
      if (row.length > 0 && measure(candidate) > width) {
        rows.push(row);
        row = word;
      } else {
        row = candidate;
      }
    }
    rows.push(row);
    rows.forEach((t, i) => out.push({ text: t, isLast: i === rows.length - 1 }));
  }
  return out;
}

// Naive CMYK → RGB for the live preview only — the PDF itself paints with the
// real DeviceCMYK ink.
function cmykPreviewCss(v: { c: number; m: number; y: number; k: number }): string {
  const c01 = Math.max(0, Math.min(1, v.c));
  const m01 = Math.max(0, Math.min(1, v.m));
  const y01 = Math.max(0, Math.min(1, v.y));
  const k01 = Math.max(0, Math.min(1, v.k));
  const r = Math.round(255 * (1 - c01) * (1 - k01));
  const g = Math.round(255 * (1 - m01) * (1 - k01));
  const b = Math.round(255 * (1 - y01) * (1 - k01));
  return `rgb(${r}, ${g}, ${b})`;
}

// ─── Quick presets (one-click text + style combos for the most common use cases) ───
interface Preset {
  id: string;
  label: string;
  apply: () => Partial<{
    text: string; fontId: string; bold: boolean; italic: boolean; underline: boolean;
    fontSize: number; color: string; opacity: number; rotation: number;
    bgEnabled: boolean; bgColor: string;
  }>;
}
function buildPresets(): Preset[] {
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return [
    {
      id: 'draft',
      label: 'DRAFT',
      apply: () => ({ text: 'DRAFT', fontId: 'helvetica', bold: true, italic: false, underline: false, fontSize: 48, color: '#DC2626', opacity: 30, rotation: 30, bgEnabled: false }),
    },
    {
      id: 'confidential',
      label: 'CONFIDENTIAL',
      apply: () => ({ text: 'CONFIDENTIAL', fontId: 'helvetica', bold: true, italic: false, underline: false, fontSize: 36, color: '#DC2626', opacity: 30, rotation: 30, bgEnabled: false }),
    },
    {
      id: 'approved',
      label: 'APPROVED',
      apply: () => ({ text: 'APPROVED', fontId: 'helvetica', bold: true, italic: false, underline: false, fontSize: 36, color: '#16A34A', opacity: 100, rotation: 0, bgEnabled: true, bgColor: '#DCFCE7' }),
    },
    {
      id: 'paid',
      label: 'PAID',
      apply: () => ({ text: 'PAID', fontId: 'helvetica', bold: true, italic: false, underline: false, fontSize: 48, color: '#16A34A', opacity: 100, rotation: -15, bgEnabled: true, bgColor: '#DCFCE7' }),
    },
    {
      id: 'date',
      label: 'Date',
      apply: () => ({ text: today, fontId: 'helvetica', bold: false, italic: false, underline: false, fontSize: 14, color: '#000000', opacity: 100, rotation: 0, bgEnabled: false }),
    },
    {
      id: 'signature',
      label: 'Signature',
      apply: () => ({ text: 'John Doe', fontId: 'satisfy', bold: false, italic: false, underline: true, fontSize: 32, color: '#1E3A8A', opacity: 100, rotation: -5, bgEnabled: false }),
    },
    {
      id: 'pageof',
      label: 'Page X of Y',
      apply: () => ({ text: 'Page 1 of 1', fontId: 'helvetica', bold: false, italic: false, underline: false, fontSize: 12, color: '#525252', opacity: 100, rotation: 0, bgEnabled: false }),
    },
  ];
}

// ─── Quick symbol picker (WinAnsi-safe characters only) ───
// pdf-lib's standard fonts (Helvetica/Times/Courier) can only encode the
// WinAnsi (CP1252) charset — characters outside it (★ ✓ ✗ → ← ₹) make
// drawText throw "WinAnsi cannot encode". Every picker entry below is
// WinAnsi-safe; sanitizeWinAnsi() guards characters the user types.
const QUICK_SYMBOLS: { label: string; char: string }[] = [
  { label: 'Copyright', char: '©' },
  { label: 'Registered', char: '®' },
  { label: 'Trademark', char: '™' },
  { label: 'Degree', char: '°' },
  { label: 'Plus/minus', char: '±' },
  { label: 'Multiply', char: '×' },
  { label: 'Divide', char: '÷' },
  { label: 'Bullet', char: '•' },
  { label: 'Ellipsis', char: '…' },
  { label: 'En-dash', char: '–' },
  { label: 'Em-dash', char: '—' },
  { label: 'Single L quote', char: '‹' },
  { label: 'Single R quote', char: '›' },
  { label: 'Double L quote', char: '«' },
  { label: 'Double R quote', char: '»' },
  { label: 'Quote L', char: '“' },
  { label: 'Quote R', char: '”' },
  { label: 'Apostrophe', char: '’' },
  { label: 'Euro', char: '€' },
  { label: 'Per mille', char: '‰' },
  { label: 'Superscript 1', char: '¹' },
  { label: 'Superscript 2', char: '²' },
  { label: 'Superscript 3', char: '³' },
  { label: 'One quarter', char: '¼' },
  { label: 'One half', char: '½' },
  { label: 'Three quarters', char: '¾' },
];

// Full WinAnsi (CP1252) printable charset: ASCII + Latin-1 supplement +
// the typographic punctuation/symbol block. Anything else gets stripped
// before drawing with a standard font.
const WINANSI_SAFE_RE = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;
function sanitizeWinAnsi(input: string): string {
  return Array.from(input).filter((ch) => WINANSI_SAFE_RE.test(ch)).join('');
}

// ─── Mobile (<lg) settings tabs (editing-app style horizontal tab bar) ───
// Each entry maps to ONE setting section in the rightPane. Each section has a
// `data-mobile-tab="<id>"` attr; the rightPane root has `data-active-tab`.
// The CSS (inside @media max-width:1023px) shows ONLY the active section.
// Desktop (lg+) hides the tab bar (.lg:hidden) and shows ALL sections.
const MOBILE_TABS: { id: string; label: string; icon: ElementType }[] = [
  { id: 'text', label: 'Text', icon: Type },
  // Symbols placed right after Text so switching Text↔Symbols is one tap
  // (users type text then insert a symbol frequently — keep them adjacent).
  { id: 'symbols', label: 'Symbols', icon: Hash },
  { id: 'presets', label: 'Presets', icon: Zap },
  { id: 'font', label: 'Font', icon: Sparkles },
  { id: 'style', label: 'Style', icon: Bold },
  { id: 'background', label: 'Bg', icon: Square },
  { id: 'border', label: 'Border', icon: Square },
  { id: 'page', label: 'Page', icon: FileText },
  { id: 'position', label: 'Position', icon: Move },
  { id: 'color', label: 'Color', icon: Palette },
  { id: 'size', label: 'Size', icon: Type },
  { id: 'spacing', label: 'Spacing', icon: AlignLeft },
  { id: 'opacity', label: 'Opacity', icon: CircleDot },
  { id: 'rotation', label: 'Rotate', icon: RotateCw },
  // Last tab = the apply action (not a setting section). Tapping it runs
  // handleAddText (the same handler the desktop action button uses). This
  // replaces the separate sticky "Add Text to PDF" bar on mobile so the
  // horizontal tab bar is the SOLE bottom element.
  { id: 'apply', label: 'Add', icon: FileDown },
];

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfAddTextClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [applyMode, setApplyMode] = useState<ApplyMode>('specific');
  const [text, setText] = useState<string>('Hello PDF');
  const [fontId, setFontId] = useState<string>('helvetica');
  const [bold, setBold] = useState<boolean>(false);
  const [italic, setItalic] = useState<boolean>(false);
  const [underline, setUnderline] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(24);
  const [color, setColor] = useState<string>('#FF0000');
  const [opacity, setOpacity] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [posX, setPosX] = useState<number>(72);
  const [posY, setPosY] = useState<number>(72);
  // Text background state — when bgEnabled is true, a colored rectangle is
  // drawn behind the text in the PDF and the live preview overlay.
  const [bgEnabled, setBgEnabled] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [bgPadding, setBgPadding] = useState<number>(4);
  // Text border state — outline around the text box, drawn using
  // page.drawRectangle with borderColor + borderWidth.
  const [borderEnabled, setBorderEnabled] = useState<boolean>(false);
  const [borderColor, setBorderColor] = useState<string>('#000000');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  // Text alignment (left / center / right) — affects multi-line text and
  // how posX is interpreted (left edge / center / right edge of text).
  const [alignment, setAlignment] = useState<TextAlignment>('left');
  // Letter spacing (tracking) — drawn per character (see pdf-text-tracking);
  // pdf-lib has no charSpacing option, so tracking is implemented glyph-by-glyph.
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  // ─── PDFCraft parity additions ───
  // Wrap the text to a box width (PDFCraft page_add_text `width`, default 200
  // pt): rows break between words so nothing runs past the box.
  const [wrapEnabled, setWrapEnabled] = useState<boolean>(false);
  const [wrapWidth, setWrapWidth] = useState<number>(200);
  // Print ink (PDFCraft gray / cmyk): paint the text DeviceGray or DeviceCMYK
  // instead of RGB. Default 'rgb' keeps the existing color picker behavior.
  const [inkMode, setInkMode] = useState<'rgb' | 'gray' | 'cmyk'>('rgb');
  const [grayInk, setGrayInk] = useState<number>(0); // 0 = black, 1 = white
  const [cmykInk, setCmykInk] = useState<{ c: number; m: number; y: number; k: number }>({ c: 0, m: 0, y: 0, k: 1 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isRenderingPreview, setIsRenderingPreview] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [symbolsStripped, setSymbolsStripped] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [isDraggingText, setIsDraggingText] = useState<boolean>(false);
  // Mobile-only (<lg): active settings tab. On mobile the rightPane shows
  // ONE setting section at a time via a horizontal tab bar at the bottom
  // (editing-app style). Desktop (lg+) shows all sections vertically.
  const [activeMobileTab, setActiveMobileTab] = useState<string>('text');
  // Measured size of the preview AREA (the box the canvas must fit inside).
  // The canvas display size is then COMPUTED from this + the page aspect
  // ratio, so any page size/orientation fits exactly and the page navigator
  // below the canvas is always visible (never pushed below the fold).
  const [fitSize, setFitSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const fitBoxRef = useRef<HTMLDivElement>(null);
  // In-flight pdf.js render task — cancelled when the user flips pages fast
  // so overlapping renders can never tear or stale the canvas.
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const textOverlayRef = useRef<HTMLDivElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const renderScaleRef = useRef<number>(1);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 595, height: 842 });
  const dragStateRef = useRef<{ startX: number; startY: number; startPdfX: number; startPdfY: number } | null>(null);
  // Cache for fetched custom-font TTF ArrayBuffers — keyed by font id.
  // The actual PDFFont objects can't be cached (they're tied to a specific
  // PDFDocument), but the raw bytes can be reused across operations.
  const fontBytesCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());

  const fontDef: FontDef = getFontById(fontId);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // ─── Canvas display size — SAME-TO-SAME with the Add Watermark preview ───
  // The Add Watermark preview box takes the page's REAL aspect ratio and a
  // FIXED on-screen width: Math.min(260, Math.round(420 * (w/h))) px
  // (fallback 260px @ 3:4 before the page renders). The Add Text preview now
  // uses the EXACT same formula, so both tools show the PDF page at the same
  // on-screen size for any page dimensions — A4, Letter, Legal, landscape,
  // scanned images, mixed sizes. The measured preview area (fitSize) is only
  // used as a graceful clamp — on very narrow/short viewports the box shrinks
  // instead of overflowing (it never grows beyond the watermark size).
  const vpDims = pageVpRef.current;
  const pageAspect = vpDims.height > 0 ? vpDims.width / vpDims.height : 595 / 842;
  const wmBoxW = Math.min(260, Math.round(420 * pageAspect));
  const dispW = fitSize.width > 0 && fitSize.height > 0
    ? Math.max(0, Math.min(wmBoxW, fitSize.width, fitSize.height * pageAspect))
    : 0;
  const dispH = dispW > 0 ? dispW / pageAspect : 0;
  // Quantized preview-area width bucket — drives render resolution without
  // re-rendering the PDF on every single pixel of a window resize.
  const renderBucket = Math.round(fitSize.width / 140);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Add files (single-PDF tool — take only the first file) ───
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
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setSelectedPage(1);
    setFiles([pdfs[0]]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Read page count + first page dimensions
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('PDF is encrypted — password required');
        const count = doc.getPageCount();
        setNumPages(count);
        const firstPage = doc.getPage(0);
        const { width, height } = firstPage.getSize();
        pageVpRef.current = { width, height };
        setPosX(Math.max(36, Math.round(width * 0.05)));
        setPosY(Math.max(36, Math.round(height * 0.9)));
      } catch {
        setError('Could not read that PDF. It may be damaged or password-protected.');
        setFiles([]);
        setNumPages(null);
      } finally {
        setIsReading(false);
      }
    })();
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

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
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // Clear previous result when any option changes.
  const clearResult = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setHasResult(false);
    setError(null);
  }, []);

  const onTextChange = useCallback((v: string) => { setText(v); clearResult(); }, [clearResult]);
  const onFontChange = useCallback((v: string) => { setFontId(v); clearResult(); }, [clearResult]);
  const onBoldChange = useCallback((v: boolean) => { setBold(v); clearResult(); }, [clearResult]);
  const onItalicChange = useCallback((v: boolean) => { setItalic(v); clearResult(); }, [clearResult]);
  const onUnderlineChange = useCallback((v: boolean) => { setUnderline(v); clearResult(); }, [clearResult]);
  const onFontSizeChange = useCallback((v: number) => { setFontSize(v); clearResult(); }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onPosXChange = useCallback((v: number) => { setPosX(v); clearResult(); }, [clearResult]);
  const onPosYChange = useCallback((v: number) => { setPosY(v); clearResult(); }, [clearResult]);
  const onApplyModeChange = useCallback((v: ApplyMode) => { setApplyMode(v); clearResult(); }, [clearResult]);
  const onPageChange = useCallback((v: number) => { setSelectedPage(v); clearResult(); }, [clearResult]);
  const onBgEnabledChange = useCallback((v: boolean) => { setBgEnabled(v); clearResult(); }, [clearResult]);
  const onBgColorChange = useCallback((v: string) => { setBgColor(v); clearResult(); }, [clearResult]);
  const onBgPaddingChange = useCallback((v: number) => { setBgPadding(v); clearResult(); }, [clearResult]);
  const onBorderEnabledChange = useCallback((v: boolean) => { setBorderEnabled(v); clearResult(); }, [clearResult]);
  const onBorderColorChange = useCallback((v: string) => { setBorderColor(v); clearResult(); }, [clearResult]);
  const onBorderWidthChange = useCallback((v: number) => { setBorderWidth(v); clearResult(); }, [clearResult]);
  const onAlignmentChange = useCallback((v: TextAlignment) => { setAlignment(v); clearResult(); }, [clearResult]);
  const onLetterSpacingChange = useCallback((v: number) => { setLetterSpacing(v); clearResult(); }, [clearResult]);
  // ─── PDFCraft parity change handlers ───
  const onWrapEnabledChange = useCallback((v: boolean) => { setWrapEnabled(v); clearResult(); }, [clearResult]);
  const onWrapWidthChange = useCallback((v: number) => { setWrapWidth(v); clearResult(); }, [clearResult]);
  const onInkModeChange = useCallback((v: 'rgb' | 'gray' | 'cmyk') => { setInkMode(v); clearResult(); }, [clearResult]);
  const onGrayInkChange = useCallback((v: number) => { setGrayInk(v); clearResult(); }, [clearResult]);
  const onCmykInkChange = useCallback((v: { c: number; m: number; y: number; k: number }) => { setCmykInk(v); clearResult(); }, [clearResult]);

  // ─── Apply a preset (DRAFT, CONFIDENTIAL, PAID, etc.) ───
  const applyPreset = useCallback((preset: Preset) => {
    const changes = preset.apply();
    if (changes.text !== undefined) setText(changes.text);
    if (changes.fontId !== undefined) setFontId(changes.fontId);
    if (changes.bold !== undefined) setBold(changes.bold);
    if (changes.italic !== undefined) setItalic(changes.italic);
    if (changes.underline !== undefined) setUnderline(changes.underline);
    if (changes.fontSize !== undefined) setFontSize(changes.fontSize);
    if (changes.color !== undefined) setColor(changes.color);
    if (changes.opacity !== undefined) setOpacity(changes.opacity);
    if (changes.rotation !== undefined) setRotation(changes.rotation);
    if (changes.bgEnabled !== undefined) setBgEnabled(changes.bgEnabled);
    if (changes.bgColor !== undefined) setBgColor(changes.bgColor);
    clearResult();
  }, [clearResult]);

  // ─── Insert a symbol at the end of the text ───
  const insertSymbol = useCallback((char: string) => {
    setText((prev) => (prev + char).slice(0, 200));
    clearResult();
  }, [clearResult]);

  const PRESETS = useMemo(() => buildPresets(), []);

  const onPrevPage = useCallback(() => {
    setSelectedPage((p) => {
      if (p > 1) { clearResult(); return p - 1; }
      return p;
    });
  }, [clearResult]);
  const onNextPage = useCallback(() => {
    setSelectedPage((p) => {
      if (numPages && p < numPages) { clearResult(); return p + 1; }
      return p;
    });
  }, [clearResult, numPages]);

  // ─── Render page preview using pdfjs-dist (always preview selectedPage) ───
  // · DPR-aware resolution derived from the measured preview area → crisp
  //   previews for both text PDFs and scanned/image PDFs on any screen.
  // · In-flight render tasks are cancelled when the user flips pages fast,
  //   so rapid Prev/Next clicks can never leave a torn or stale canvas.
  // · Re-renders on quantized size buckets (not every resize pixel).
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    (async () => {
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
      setIsRenderingPreview(true);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) { try { await loadingTask.destroy(); } catch { /* ignore */ } return; }
        const pageToRender = Math.max(1, Math.min(selectedPage, pdf.numPages));
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2.5, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
        const targetW = Math.max(640, Math.min(1600, renderBucket * 140 * dpr));
        const scale = Math.min(3, Math.max(0.5, targetW / Math.max(1, vp1.width)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) { try { await loadingTask.destroy(); } catch { /* ignore */ } return; }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) { try { await loadingTask.destroy(); } catch { /* ignore */ } return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        // Note: we no longer save page ImageData — the live text overlay is
        // now an HTML element positioned on top of the canvas, not drawn into
        // it. This avoids the canvas being wiped/reset during re-renders.
        try { await page.cleanup(); await pdf.cleanup(); await loadingTask.destroy(); } catch { /* ignore */ }
      } catch {
        // Preview errors (including intentional render cancellation) are
        // non-fatal — the user can still type X/Y manually.
      } finally {
        if (!cancelled) setIsRenderingPreview(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [originalFile, selectedPage, renderBucket]);

  // ─── Track the preview AREA size so the canvas display size can be
  // computed to fit it exactly (width AND height, aspect preserved) for any
  // page dimensions. This guarantees the page navigator below the canvas is
  // always visible without scrolling, on every viewport.
  useEffect(() => {
    const box = fitBoxRef.current;
    if (!box || !originalFile) return;
    const measure = () => {
      const rect = box.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        setFitSize((prev) =>
          Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
            ? prev
            : { width: rect.width, height: rect.height }
        );
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(box);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [originalFile]);

  // ─── Convert a mouse/touch client coordinate → PDF (X,Y in points) ───
  const clientToPdf = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const { width: vpW, height: vpH } = pageVpRef.current;
    if (rect.width <= 0 || rect.height <= 0 || vpW <= 0 || vpH <= 0) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const pdfX = Math.max(0, Math.min(vpW, (px / rect.width) * vpW));
    const pdfY = Math.max(0, Math.min(vpH, vpH - (py / rect.height) * vpH));
    return { x: pdfX, y: pdfY };
  }, []);

  // ─── Click on preview to JUMP the text to that spot (fast placement) ───
  // Dragging the text overlay itself is the primary way to fine-tune the
  // position; click-to-jump is a shortcut for big moves.
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDraggingText) return; // ignore clicks that end a drag
    const pt = clientToPdf(e.clientX, e.clientY);
    if (!pt) return;
    setPosX(Math.round(pt.x));
    setPosY(Math.round(pt.y));
    clearResult();
  }, [clearResult, clientToPdf, isDraggingText]);

  // ─── Drag the text overlay: mousedown/touchstart starts a drag ───
  const handleTextDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!text.trim()) return;
    e.preventDefault();
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
    dragStateRef.current = { startX: clientX, startY: clientY, startPdfX: posX, startPdfY: posY };
    setIsDraggingText(true);

    const onMove = (ev: MouseEvent | TouchEvent) => {
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : (ev as MouseEvent).clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : (ev as MouseEvent).clientY;
      const pt = clientToPdf(mx, my);
      if (!pt) return;
      setPosX(Math.round(pt.x));
      setPosY(Math.round(pt.y));
    };
    const onUp = () => {
      setIsDraggingText(false);
      dragStateRef.current = null;
      clearResult();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('touchcancel', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    document.addEventListener('touchcancel', onUp);
  }, [text, posX, posY, clientToPdf, clearResult]);

  // ─── Add text using pdf-lib drawText ───
  const handleAddText = useCallback(async () => {
    if (!originalFile || !numPages) return;
    if (!text.trim()) {
      setError('Type the text you want to add first.');
      return;
    }
    setError(null);
    setSymbolsStripped(false);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setHasResult(false);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees, grayscale, cmyk } = await import('pdf-lib');
      // @pdf-lib/fontkit is required to embed custom TTF fonts (Dancing Script,
      // Great Vibes, etc). Standard pdf-lib fonts (Helvetica/Times/Courier)
      // don't need it, but registering it eagerly is harmless and means custom
      // fonts Just Work when picked.
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await originalFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      pdfDoc.registerFontkit(fontkit);

      // ─── Embed the chosen font ───
      // Standard fonts (Helvetica/Times/Courier) use pdf-lib's built-in
      // StandardFonts enum, which also supports Bold/Italic variants at no
      // extra bytes cost. Custom premium fonts are fetched as TTF ArrayBuffers
      // (cached per font id) and embedded via embedFont(bytes).
      let fontObj;
      const standardEnum = getStandardFontEnum(fontDef, bold, italic);
      if (standardEnum) {
        // Standard font with optional B/I variant
        fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
      } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
        // Custom premium font — fetch TTF (cached) then embed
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
        // Fallback to Helvetica
        fontObj = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }

      setProgressLabel('Drawing text...');
      setProgress(50);
      const pages = pdfDoc.getPages();
      const op = Math.max(0, Math.min(1, opacity / 100));
      const { r, g, b } = hexToRgb(color);
      // Print ink (PDFCraft gray / cmyk): paint the text DeviceGray or
      // DeviceCMYK instead of RGB. 'rgb' (the default) keeps the picker color.
      const textColor = inkMode === 'gray'
        ? grayscale(Math.max(0, Math.min(1, grayInk)))
        : inkMode === 'cmyk'
          ? cmyk(
              Math.max(0, Math.min(1, cmykInk.c)),
              Math.max(0, Math.min(1, cmykInk.m)),
              Math.max(0, Math.min(1, cmykInk.y)),
              Math.max(0, Math.min(1, cmykInk.k)),
            )
          : rgb(r, g, b);
      const isStandardFont = !!standardEnum || !(fontDef.source === 'custom' && fontDef.ttfFile);
      // Standard fonts (Helvetica/Times/Courier) can only encode the WinAnsi
      // charset — any other character makes drawText throw. Strip unsafe
      // characters up front so the action never crashes, and tell the user
      // when something was removed.
      const rawText = text.slice(0, 200);
      const safeText = isStandardFont ? sanitizeWinAnsi(rawText) : rawText;
      if (safeText !== rawText) setSymbolsStripped(true);
      if (!safeText.trim()) {
        setError('None of those characters can be used with the selected standard PDF font. Try different characters or a custom font.');
        return;
      }
      // Split into lines for multi-line support (each line gets its own
      // alignment offset and the background box covers all lines).
      const rawLines = safeText.split('\n');
      // PDFCraft parity: wrap the text to a box width (page_add_text's
      // `width`, default 200 pt) when enabled. Each row knows whether it is
      // the LAST row of its paragraph (justify spreads only the rows before
      // it, like PDFCraft's TextAlign::Justify).
      const measureRow = (s: string) => measureTextTracked(s, fontObj, fontSize, letterSpacing);
      const wrapped = wrapEnabled
        ? wrapTextToWidth(rawLines, Math.max(24, wrapWidth), measureRow)
        : rawLines.map((t) => ({ text: t, isLast: true }));
      const lines = wrapped.map((row) => row.text);
      const lineIsLast = wrapped.map((row) => row.isLast);
      const lineHeight = fontSize * 1.2;
      // Measure each line and find the max width (used for background,
      // border, and underline math). Includes letter spacing when set.
      const lineWidths = lines.map(measureRow);
      const textWidth = lineWidths.reduce((m, w) => Math.max(m, w), 0);

      // Colors for bg + border
      const bgRgb = hexToRgb(bgColor);
      const bgRgbColor = rgb(bgRgb.r, bgRgb.g, bgRgb.b);
      const borderRgb = hexToRgb(borderColor);
      const borderRgbColor = rgb(borderRgb.r, borderRgb.g, borderRgb.b);

      // Alignment offset helper: returns the x for a line of given width
      // such that posX is the left edge (left), center (center), or right
      // edge (right) of the text box.
      const alignOffset = (lineWidth: number): number => {
        if (alignment === 'center') return -lineWidth / 2;
        if (alignment === 'right') return -lineWidth;
        return 0;
      };

      let targetPages: typeof pages;
      if (applyMode === 'all') {
        targetPages = pages;
      } else {
        const idx = Math.max(0, Math.min(pages.length - 1, selectedPage - 1));
        targetPages = [pages[idx]];
      }

      // ─── Page-rotation compensation (/Rotate 90/180/270) ───
      // Scanned PDFs and rotated exports commonly carry a /Rotate entry.
      // pdf-lib draws in the page's UNROTATED coordinate space, while the
      // live preview (pdf.js) shows the ROTATED view the user sees and drags
      // on. Without compensation, text lands in the wrong spot and appears
      // sideways on rotated pages. We convert every anchor from VIEW space
      // (x from left edge, y up from bottom edge of the DISPLAYED page —
      // exactly what posX/posY mean in the preview) to unrotated PDF space,
      // and add the page rotation to the text rotation so glyphs render
      // upright, exactly where the user placed them.
      const norm360 = (a: number) => ((Math.round(a || 0) % 360) + 360) % 360;
      const viewToPage = (vx: number, vy: number, rot: number, W: number, H: number) => {
        switch (rot) {
          case 90: return { x: W - vy, y: vx };
          case 180: return { x: W - vx, y: H - vy };
          case 270: return { x: vy, y: H - vx };
          default: return { x: vx, y: vy };
        }
      };

      for (let i = 0; i < targetPages.length; i++) {
        const page = targetPages[i];
        const { width: pgW, height: pgH } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Text rotation in unrotated space = user rotation + page rotation
        // (pdf-lib rotates CCW; the viewer applies /Rotate on top of that).
        const drawRot = rotation + rot;

        // ─── 1. Background rectangle + Border (BEFORE text so text appears on top) ───
        // posY is the baseline of the FIRST line. Subsequent lines go DOWN
        // (lower Y) by lineHeight each. The rect covers the full text box.
        if (bgEnabled || borderEnabled) {
          const pad = Math.max(0, bgPadding);
          const ascenderH = fontSize * 0.85;
          const descenderH = fontSize * 0.20;
          // Top of first line's ascender ≈ posY + ascenderH
          // Bottom of last line's descender ≈ posY - (lines.length-1)*lineHeight - descenderH
          const lastLineBottomOffset = (lines.length - 1) * lineHeight;
          const rectVX = posX + alignOffset(textWidth) - pad;
          const rectVY = posY - lastLineBottomOffset - descenderH - pad;
          const rectW = textWidth + pad * 2;
          const rectH = lastLineBottomOffset + ascenderH + descenderH + pad * 2;
          const rc = viewToPage(rectVX, rectVY, rot, pgW, pgH);
          page.drawRectangle({
            x: rc.x,
            y: rc.y,
            width: rectW,
            height: rectH,
            color: bgEnabled ? bgRgbColor : undefined,
            opacity: bgEnabled ? op : 0,
            borderColor: borderEnabled ? borderRgbColor : undefined,
            borderWidth: borderEnabled ? Math.max(0.5, borderWidth) : 0,
            borderOpacity: borderEnabled ? op : 0,
            rotate: degrees(drawRot),
          });
        }

        // ─── 2. Text (drawn line-by-line for alignment support; letter
        // spacing is drawn per character — pdf-lib has no Tc/charSpacing) ───
        lines.forEach((line, lineIdx) => {
          const lw = lineWidths[lineIdx];
          const lineVX = posX + alignOffset(lw);
          const lineVY = posY - lineIdx * lineHeight;
          const lp = viewToPage(lineVX, lineVY, rot, pgW, pgH);
          if (alignment === 'justify' && wrapEnabled && !lineIsLast[lineIdx] && line.trim().length > 0) {
            // Justify: spread the extra space between words so the row fills
            // the wrap width; the last row of each paragraph stays left.
            const words = line.split(' ').filter((w) => w.length > 0);
            const extra = Math.max(0, Math.max(24, wrapWidth) - lw);
            const gaps = Math.max(1, words.length - 1);
            const per = words.length > 1 ? extra / gaps : 0;
            const spaceW = measureRow(' ');
            let cursor = 0;
            words.forEach((word) => {
              const wp = viewToPage(lineVX + cursor, lineVY, rot, pgW, pgH);
              drawTextTracked(
                (t, o) => page.drawText(t, o as unknown as Parameters<typeof page.drawText>[1]),
                fontObj,
                word,
                {
                  x: wp.x,
                  y: wp.y,
                  size: fontSize,
                  rotateDeg: drawRot,
                  degreesFn: degrees,
                  color: textColor,
                  opacity: op,
                  spacing: letterSpacing,
                },
              );
              cursor += measureRow(word) + spaceW + per;
            });
          } else {
            drawTextTracked(
              (t, o) => page.drawText(t, o as unknown as Parameters<typeof page.drawText>[1]),
              fontObj,
              line,
              {
                x: lp.x,
                y: lp.y,
                size: fontSize,
                rotateDeg: drawRot,
                degreesFn: degrees,
                color: textColor,
                opacity: op,
                spacing: letterSpacing,
              },
            );
          }
        });

        // ─── 3. Underline (AFTER text so it appears on top of bg + below glyphs visually) ───
        // Drawn as a thin line below the baseline of EACH line. Length matches
        // each line's actual width (so right-aligned lines get a shorter
        // underline that ends at posX). Both endpoints are converted through
        // the same view→page mapping so rotated pages underline correctly.
        if (underline) {
          const lineThickness = Math.max(0.5, fontSize / 18);
          lines.forEach((_line, lineIdx) => {
            const lw = lineWidths[lineIdx];
            const lineVX = posX + alignOffset(lw);
            const lineVY = posY - lineIdx * lineHeight - fontSize * 0.18;
            const sp = viewToPage(lineVX, lineVY, rot, pgW, pgH);
            const ep = viewToPage(lineVX + lw, lineVY, rot, pgW, pgH);
            page.drawLine({
              start: { x: sp.x, y: sp.y },
              end: { x: ep.x, y: ep.y },
              thickness: lineThickness,
              color: textColor,
              opacity: op,
            });
          });
        }

        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / targetPages.length) * 30));
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while adding text. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add text to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, numPages, text, fontDef, bold, italic, underline, fontSize, color, opacity, rotation, posX, posY, applyMode, selectedPage, bgEnabled, bgColor, bgPadding, borderEnabled, borderColor, borderWidth, alignment, letterSpacing, wrapEnabled, wrapWidth, inkMode, grayInk, cmykInk]);

  // ─── Download the new PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-with-text.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([]);
    setNumPages(null);
    setSelectedPage(1);
    setApplyMode('specific');
    setText('Hello PDF');
    setFontId('helvetica');
    setBold(false);
    setItalic(false);
    setUnderline(false);
    setFontSize(24);
    setColor('#FF0000');
    setOpacity(100);
    setRotation(0);
    setPosX(72);
    setPosY(72);
    setBgEnabled(false);
    setBgColor('#FFFFFF');
    setBgPadding(4);
    setBorderEnabled(false);
    setBorderColor('#000000');
    setBorderWidth(1);
    setAlignment('left');
    setLetterSpacing(0);
    setWrapEnabled(false);
    setWrapWidth(200);
    setInkMode('rgb');
    setGrayInk(0);
    setCmykInk({ c: 0, m: 0, y: 0, k: 1 });
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setHasResult(false);
    setSymbolsStripped(false);
    setIsProcessing(false);
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Type className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Add Text to PDF"
            tagline="Add text on any page at any position. Pick font size, color, opacity, and rotation. Click on the preview to place it, or type exact X and Y. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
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
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (success card) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF with the added text is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {applyMode === 'all' ? `All ${numPages} page${numPages === 1 ? '' : 's'}` : `Page ${selectedPage}`} · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download PDF
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{applyMode === 'all' ? numPages ?? '—' : 1}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">Output</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      {symbolsStripped && (
                        <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 px-3 py-2">
                          <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-snug">
                            Some symbols can&apos;t be used with standard PDF fonts and were removed from the text.
                          </p>
                        </div>
                      )}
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
                  <PdfToolNavRail activeHref="/pdf-add-text/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* @font-face declarations for premium fonts (Dancing Script,
                      Great Vibes, Pacifico, Sacramento, Bebas Neue, Anton,
                      Montserrat, Playfair Display) — loads TTFs from /fonts/
                      on demand for the live preview only. The same TTFs are
                      fetched + embedded by pdf-lib when the user clicks
                      "Add Text" to draw text into the actual PDF. */}
                  <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    /* Keep the background toggle switch + color swatches rounded — they look wrong when flat */
                    .compressor-workspace .keep-rounded, .compressor-workspace .keep-rounded * { border-radius: 9999px !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    /* Constrain the grid + left pane to viewport height so the bulk grid scrolls internally instead of growing + breaking the layout */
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
                    /* MOBILE (<lg): vertical SPLIT — preview PINNED on top
                       (always visible, updates live as you edit), settings in
                       a scrollable panel below (vertical scroll → every
                       setting reachable 1-by-1, sticky action button at the
                       bottom of the panel). No page scroll; the aside scrolls
                       internally so the preview never scrolls away while
                       editing. Desktop (lg+) UNTOUCHED — the lg 2-col split-
                       view grid prevails there (these rules are scoped to
                       max-width:1023px only). */
                    @media (max-width: 1023px) {
                      /* The workspace grid → flex column filling the viewport
                         below the top nav (~57px). */
                      .pdf-add-text-mobile-options-first {
                        display: flex !important;
                        flex-direction: column !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        min-height: 0 !important;
                        overflow: hidden !important;
                      }
                      /* Preview (div) — pinned top, fixed ~half-viewport. The
                         canvas fits this area via the existing ResizeObserver
                         sizing (dispW/dispH), so it stays visible + correctly
                         sized while you edit settings below. */
                      /* 56dvh (not 50dvh): the preview box is SAME-TO-SAME
                         with the Add Watermark preview (260x367.9 for A4
                         portrait) and needs the full height to render at
                         exactly the watermark size on mobile — no clamping,
                         no clipping on standard phones. */
                      .pdf-add-text-mobile-options-first > div {
                        flex: 0 0 56dvh !important;
                        height: 56dvh !important;
                        max-height: 56dvh !important;
                        min-height: 0 !important;
                        overflow: hidden !important;
                      }
                      /* Settings (aside) — bottom, takes the remaining space,
                         scrolls vertically so all settings are reachable 1-by-1
                         and the sticky action button stays pinned at the bottom. */
                      .pdf-add-text-mobile-options-first > aside {
                        flex: 1 1 0 !important;
                        min-height: 0 !important;
                        height: auto !important;
                        max-height: none !important;
                        overflow-y: auto !important;
                        overflow-x: hidden !important;
                        position: relative !important;
                        transform: none !important;
                        width: auto !important;
                        max-width: none !important;
                        border-left: 0 !important;
                        border-top: 1px solid rgba(0,0,0,0.1) !important;
                        box-shadow: none !important;
                      }
                      .pdf-add-text-mobile-options-first > aside > div:first-child {
                        overflow-y: auto !important;
                        overflow-x: hidden !important;
                      }
                      /* Sticky action button pinned to bottom of settings panel. */
                      .pdf-add-text-mobile-options-first > aside > [class*="sticky"] {
                        position: sticky !important;
                        bottom: 0 !important;
                      }
                      /* Workspace is a fixed split — no page scroll. */
                      .compressor-workspace { overflow: hidden !important; }
                      /* MOBILE: show only the active setting tab (editing-app
                         style). The rightPane root has data-active-tab; each
                         section has data-mobile-tab. CSS attribute selector
                         shows only the matching section. Desktop (lg+) shows
                         all sections (these rules are mobile-only). */
                      .pdf-add-text-mobile-options-first [data-mobile-tab] { display: none !important; }
                      .pdf-add-text-mobile-options-first [data-active-tab="text"] [data-mobile-tab="text"],
                      .pdf-add-text-mobile-options-first [data-active-tab="presets"] [data-mobile-tab="presets"],
                      .pdf-add-text-mobile-options-first [data-active-tab="font"] [data-mobile-tab="font"],
                      .pdf-add-text-mobile-options-first [data-active-tab="style"] [data-mobile-tab="style"],
                      .pdf-add-text-mobile-options-first [data-active-tab="background"] [data-mobile-tab="background"],
                      .pdf-add-text-mobile-options-first [data-active-tab="border"] [data-mobile-tab="border"],
                      .pdf-add-text-mobile-options-first [data-active-tab="page"] [data-mobile-tab="page"],
                      .pdf-add-text-mobile-options-first [data-active-tab="position"] [data-mobile-tab="position"],
                      .pdf-add-text-mobile-options-first [data-active-tab="color"] [data-mobile-tab="color"],
                      .pdf-add-text-mobile-options-first [data-active-tab="size"] [data-mobile-tab="size"],
                      .pdf-add-text-mobile-options-first [data-active-tab="spacing"] [data-mobile-tab="spacing"],
                      .pdf-add-text-mobile-options-first [data-active-tab="opacity"] [data-mobile-tab="opacity"],
                      .pdf-add-text-mobile-options-first [data-active-tab="rotation"] [data-mobile-tab="rotation"],
                      .pdf-add-text-mobile-options-first [data-active-tab="symbols"] [data-mobile-tab="symbols"] { display: block !important; }
                      /* Tab bar is position:fixed at the viewport bottom —
                         reserve space below the settings content so the
                         last setting is not hidden behind the fixed bar. */
                      .pdf-add-text-mobile-options-first [data-active-tab] { padding-bottom: 88px !important; }
                      /* Hide the separate sticky "Add Text to PDF" action bar
                         on mobile — the apply action lives in the last tab
                         (id="apply") of the horizontal tab bar instead, so
                         the tab bar is the SOLE bottom element. Desktop (lg+)
                         keeps the action bar (this rule is mobile-only). */
                      .pdf-add-text-mobile-options-first > aside > div:last-child { display: none !important; }
                      /* Hide the "Add Text to PDF" + "Back" header on mobile
                         too (it's redundant — the page H1 + preview show the
                         context) — gives the active setting maximum vertical
                         space for easy editing/applying. */
                      .pdf-add-text-mobile-options-first aside > div:first-child > div:first-child { display: none !important; }
                    }
                    /* DESKTOP (lg+, "big screen"): the options sidebar content
                       (all sections) overflows → vertical scrollbar. Hide the
                       "Add Text to PDF" + "Back" header (the first div child of
                       the inner scroll area) to give the options maximum
                       vertical space. Mobile keeps the header. */
                    @media (min-width: 1024px) {
                      .pdf-add-text-mobile-options-first aside > div:first-child > div:first-child { display: none !important; }
                    }
                  `}</style>
                  {/* Persistent file input — always in DOM so "Replace PDF" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Add Text to PDF"
                    mobileFab={false}
                    icon={<Type className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0 pdf-add-text-mobile-options-first"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        {/* Canvas + draggable text overlay.
                            The canvas display size is COMPUTED to fit the
                            available area (width AND height, aspect preserved)
                            for any page size/orientation — so the page
                            navigator below is ALWAYS visible, never pushed
                            below the fold or clipped. */}
                        <div className="relative flex justify-center bg-muted/20 p-3 items-stretch min-h-0 h-[52vh] lg:h-auto lg:flex-1 w-full">
                          {/* Replace PDF — desktop-only floating button top-left
                              of the preview. Mobile gets Replace in the bottom
                              bar below. Triggers the hidden file input →
                              handleFileInput → addFiles replaces. */}
                          <button type="button" onClick={() => fileInputRef.current?.click()}
                            className="absolute top-2 left-2 z-20 hidden lg:flex items-center gap-1 bg-background/95 backdrop-blur border border-border/60 shadow-md rounded-full px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors"
                            aria-label="Replace PDF (upload a different file)"
                          >
                            <FileUp className="h-3.5 w-3.5" /> Replace
                          </button>
                          {isRenderingPreview && (
                            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                          )}
                          {/* Fit box — measured via ResizeObserver; the wrapper
                              inside is sized to fit it exactly. */}
                          <div ref={fitBoxRef} className="relative flex-1 min-w-0 flex items-center justify-center">
                            {/* Inline wrapper around the canvas so the text
                                overlay can be absolutely positioned relative to
                                the canvas itself (not the wider centered
                                container). */}
                            {/* Box classes are the SAME-TO-SAME copy of the Add
                                Watermark preview box (mx-auto rounded border
                                bg-white shadow overflow-hidden) so both tools
                                look + size identically. */}
                            <div
                              ref={canvasWrapperRef}
                              className="mx-auto rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative"
                              style={dispW > 0 ? { width: `${dispW}px`, height: `${dispH}px` } : { maxWidth: '100%', maxHeight: '100%' }}
                            >
                              <canvas
                                ref={canvasRef}
                                onClick={handleCanvasClick}
                                className="bg-white block cursor-crosshair"
                                style={dispW > 0 ? { width: '100%', height: '100%' } : { maxWidth: '100%', maxHeight: '100%' }}
                                aria-label="PDF page preview — click to jump the text there, or drag the text overlay"
                              />
                            {/* Draggable live text overlay (HTML element so it
                                can be grabbed with mouse/touch and moved
                                freely around the page) */}
                            {(() => {
                              if (!text.trim() || isRenderingPreview) return null;
                              const vp = pageVpRef.current;
                              const disp = { width: dispW, height: dispH };
                              if (vp.width <= 0 || vp.height <= 0 || disp.width <= 0 || disp.height <= 0) return null;
                              // Display pixel position (top-left origin)
                              const dispX = (posX / vp.width) * disp.width;
                              const dispY = disp.height - (posY / vp.height) * disp.height;
                              // Scale font size: PDF points → display pixels.
                              // fontSize (pt) * (displayHeight / pageHeightInPoints) = px
                              const fontPx = fontSize * (disp.height / vp.height);
                              // Premium font + B/I (built-in fonts only) via registry
                              const previewCss = getPreviewFontCss(fontDef, bold, italic);
                              // Background padding in display px (matches PDF padding ratio)
                              const padDispPx = bgPadding * (disp.height / vp.height);
                              // Border width in display px
                              const borderDispPx = borderWidth * (disp.height / vp.height);
                              // Letter spacing in display px (PDF points × scale)
                              const lsDispPx = letterSpacing * (disp.height / vp.height);
                              // Alignment: HTML overlay's left edge maps to posX.
                              // - left: overlay starts at posX (no transform)
                              // - center: overlay centered at posX (translateX(-50%))
                              // - right: overlay ends at posX (translateX(-100%))
                              // These transforms apply on top of the baseline
                              // vertical alignment.
                              const alignXform =
                                alignment === 'center' ? 'translateX(-50%)' :
                                alignment === 'right' ? 'translateX(-100%)' : 'translateX(0)';
                              // Vertical alignment: the PDF draws text with the
                              // baseline at posY. The HTML overlay's baseline is
                              // at ~80% from the top of the line box, so we shift
                              // the overlay up by ~80% of its height to align the
                              // baseline to dispY (matching what the PDF renders).
                              const baselineYform = 'translateY(-78%)';
                              return (
                                <div
                                  ref={textOverlayRef}
                                  onMouseDown={handleTextDragStart}
                                  onTouchStart={handleTextDragStart}
                                  role="slider"
                                  aria-label="Drag to move the text on the page"
                                  aria-valuemin={0}
                                  aria-valuemax={Math.round(vp.width)}
                                  aria-valuenow={posX}
                                  style={{
                                    position: 'absolute',
                                    left: `${dispX}px`,
                                    top: `${dispY}px`,
                                    transform: `${alignXform} ${baselineYform} rotate(${-rotation}deg)`,
                                    transformOrigin: alignment === 'left' ? 'left center' : 'center center',
                                    fontFamily: previewCss.fontFamily,
                                    fontWeight: previewCss.fontWeight,
                                    fontStyle: previewCss.fontStyle,
                                    fontSize: `${fontPx}px`,
                                    color: inkMode === 'gray' ? `rgb(${Math.round(255 * (1 - Math.max(0, Math.min(1, grayInk))))}, ${Math.round(255 * (1 - Math.max(0, Math.min(1, grayInk))))}, ${Math.round(255 * (1 - Math.max(0, Math.min(1, grayInk))))})` : inkMode === 'cmyk' ? cmykPreviewCss(cmykInk) : color,
                                    opacity: Math.max(0, Math.min(1, opacity / 100)),
                                    cursor: isDraggingText ? 'grabbing' : 'grab',
                                    userSelect: 'none',
                                    whiteSpace: 'pre',
                                    lineHeight: 1.2,
                                    letterSpacing: `${lsDispPx}px`,
                                    // Background color + padding when enabled; otherwise
                                    // a faint semi-transparent box so the overlay is
                                    // still visible during drag.
                                    background: bgEnabled ? bgColor : 'rgba(255,255,255,0.35)',
                                    padding: `${padDispPx}px ${bgEnabled ? padDispPx : 6}px`,
                                    textDecoration: underline ? 'underline' : 'none',
                                    textDecorationThickness: `${Math.max(1, fontPx / 18)}px`,
                                    textUnderlineOffset: `${fontPx * 0.08}px`,
                                    // Border around text box (only when explicitly enabled)
                                    outline: borderEnabled ? `${borderDispPx}px solid ${borderColor}` : undefined,
                                    outlineOffset: 0,
                                    // Drag selection ring on top
                                    border: isDraggingText
                                      ? '1.5px solid rgba(220,38,38,0.85)'
                                      : '1px dashed rgba(220,38,38,0.55)',
                                    boxShadow: isDraggingText
                                      ? '0 0 0 3px rgba(220,38,38,0.18)'
                                      : 'none',
                                    zIndex: 6,
                                    touchAction: 'none',
                                    maxWidth: `${disp.width - dispX > 0 ? disp.width - dispX : disp.width}px`,
                                    // Wrap-to-width preview (PDFCraft page_add_text
                                    // `width`): the overlay box gets the wrap width
                                    // and rows break between words, like the PDF.
                                    ...(wrapEnabled ? { width: `${Math.max(24, wrapWidth) * (disp.height / vp.height)}px`, whiteSpace: 'pre-wrap' as const, textAlign: alignment === 'justify' ? ('justify' as const) : alignment === 'center' ? ('center' as const) : alignment === 'right' ? ('right' as const) : ('left' as const) } : {}),
                                  }}
                                >
                                  {text}
                                </div>
                              );
                            })()}
                            </div>
                          </div>
                        </div>
                        {/* Page navigator + hint — hidden on mobile (<lg) to
                            give the preview maximum space; Prev/Next moved into
                            the bottom tab bar instead. Desktop (lg+) keeps them. */}
                        <div className="hidden lg:block">
                        <div className="flex flex-wrap items-center justify-center gap-2 px-2 py-1.5">
                          <div className="inline-flex items-center gap-0.5 sm:gap-1 bg-background/95 dark:bg-card/95 border border-border/60 shadow-md px-1.5 py-1">
                            <button
                              type="button"
                              onClick={onPrevPage}
                              disabled={!numPages || selectedPage <= 1}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Previous page"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" /> Prev
                            </button>
                            <span className="text-[11px] text-muted-foreground tabular-nums px-1.5 whitespace-nowrap">
                              Page {selectedPage} of {numPages ?? '?'} · {Math.round(pageVpRef.current.width)}×{Math.round(pageVpRef.current.height)} pt
                            </span>
                            <button
                              type="button"
                              onClick={onNextPage}
                              disabled={!numPages || selectedPage >= (numPages ?? 1)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Next page"
                            >
                              Next <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {/* All-pages indicator — always shows what the text
                              will be applied to while flipping through pages,
                              so "All Pages" mode is never confusing. */}
                          {applyMode === 'all' && numPages ? (
                            <span className="inline-flex items-center gap-1.5 bg-background text-primary border border-primary/50 shadow-md px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                              <Boxes className="h-3 w-3" />
                              Applied to all {numPages} page{numPages === 1 ? '' : 's'}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-primary-foreground/90 text-center leading-snug px-2 [text-shadow:0_1px_3px_rgba(0,0,0,0.45)]">
                          Drag the text to any spot, or click anywhere on the page to jump it there. 1 point = 1/72 inch.
                        </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full" data-active-tab={activeMobileTab}>
                        {/* Text content input */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="text">
                          <label htmlFor="text-input" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Text content</label>
                          <Input
                            id="text-input"
                            type="text"
                            value={text}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="Type the text to add..."
                            className="text-base h-12"
                            maxLength={200}
                            autoComplete="off"
                          />
                        </div>
                        {/* ─── SYMBOLS (own tab — moved out of the text section
                            so the text input is clean and the symbol picker has
                            room for bigger, easier-to-tap buttons). Tapping a
                            symbol appends it to the text at the cursor end. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="symbols">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Hash className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Insert symbol</span>
                          </div>
                          <div className="grid grid-cols-6 gap-1.5">
                            {QUICK_SYMBOLS.map((sym) => (
                              <button
                                key={sym.label}
                                type="button"
                                onClick={() => insertSymbol(sym.char)}
                                className="h-10 flex items-center justify-center text-base leading-none border border-border/60 hover:bg-primary/10 hover:border-primary/60 transition-colors"
                                title={sym.label}
                                aria-label={`Insert ${sym.label} symbol`}
                              >
                                {sym.char}
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* ─── QUICK PRESETS ───
                            One-click text+style combos for the most common
                            use cases: DRAFT, CONFIDENTIAL, PAID, APPROVED,
                            Date, Signature, Page X of Y. Lets users skip the
                            manual styling for the most popular cases. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="presets">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Zap className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Quick presets</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESETS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => applyPreset(p)}
                                className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider border border-border/60 hover:bg-primary/10 hover:border-primary/60 transition-colors"
                                title={`Apply ${p.label} preset`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* ─── PREMIUM FONT PICKER ───
                            Categorized grid: Sans / Serif / Signature / Display / Mono.
                            Each font button is rendered in its own typeface so users
                            see exactly what they're picking — like Canva / Word. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="font">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · 17 premium choices</span>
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
                        {/* ─── STYLE TOOLBAR: Bold / Italic / Underline + Alignment ───
                            B/I only work for built-in fonts (Helvetica/Times/Courier)
                            since they have multiple weights in pdf-lib's StandardFonts.
                            Custom premium fonts only have one weight bundled, so B/I
                            are disabled but U (underline) is always available.
                            Alignment (left/center/right) affects how posX is
                            interpreted (left edge / center / right edge of text). */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="style">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Style</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onBoldChange(!bold)}
                              disabled={!fontDef.supportsBold}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm font-bold border transition-all ${bold && fontDef.supportsBold ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} ${!fontDef.supportsBold ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                              aria-pressed={bold}
                              title={fontDef.supportsBold ? 'Bold' : `Bold not available for ${fontDef.name}`}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onItalicChange(!italic)}
                              disabled={!fontDef.supportsItalic}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all ${italic && fontDef.supportsItalic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} ${!fontDef.supportsItalic ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                              aria-pressed={italic}
                              title={fontDef.supportsItalic ? 'Italic' : `Italic not available for ${fontDef.name}`}
                            >
                              <Italic className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnderlineChange(!underline)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm underline border transition-all ${underline ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={underline}
                              title="Underline"
                            >
                              <Underline className="h-4 w-4" />
                            </button>
                            {/* Vertical divider between B/I/U and alignment */}
                            <span className="inline-block w-px h-7 bg-border/60 mx-0.5" aria-hidden />
                            <button
                              type="button"
                              onClick={() => onAlignmentChange('left')}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm border transition-all ${alignment === 'left' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={alignment === 'left'}
                              title="Align left"
                              aria-label="Align text left"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAlignmentChange('center')}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm border transition-all ${alignment === 'center' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={alignment === 'center'}
                              title="Align center"
                              aria-label="Align text center"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="5" y1="18" x2="19" y2="18"/></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAlignmentChange('right')}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm border transition-all ${alignment === 'right' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={alignment === 'right'}
                              title="Align right"
                              aria-label="Align text right"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>
                            </button>
                            {/* Justify (PDFCraft TextAlign::Justify): spreads the
                                words of every wrapped row except the last row of
                                each paragraph so they fill the wrap width. */}
                            <button
                              type="button"
                              onClick={() => onAlignmentChange('justify')}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm border transition-all ${alignment === 'justify' ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'} cursor-pointer`}
                              aria-pressed={alignment === 'justify'}
                              title="Justify (with wrap width on)"
                              aria-label="Justify text"
                            >
                              <AlignJustify className="h-4 w-4" />
                            </button>
                          </div>
                          {(!fontDef.supportsBold || !fontDef.supportsItalic) && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-tight">
                              B/I not supported for {fontDef.name} (single weight bundled).
                            </p>
                          )}
                        </div>
                        {/* ─── BACKGROUND SECTION (text background color + padding) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="background">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Background
                            </span>
                            <button
                              type="button"
                              onClick={() => onBgEnabledChange(!bgEnabled)}
                              className={`keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${bgEnabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                              aria-pressed={bgEnabled}
                              aria-label={bgEnabled ? 'Disable text background' : 'Enable text background'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${bgEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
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
                        {/* ─── BORDER SECTION (outline around the text box) ─── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="border">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Square className="h-3 w-3" /> Border
                            </span>
                            <button
                              type="button"
                              onClick={() => onBorderEnabledChange(!borderEnabled)}
                              className={`keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${borderEnabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                              aria-pressed={borderEnabled}
                              aria-label={borderEnabled ? 'Disable text border' : 'Enable text border'}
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
                        {/* Apply mode button rows — Page tab on mobile
                            (data-mobile-tab="page" so the All-Pages/Specific
                            toggle only shows on the Page tab, not on every
                            tab — fixes the orphaned empty space above each
                            setting's content). */}
                        <div data-mobile-tab="page">
                          <div className="pt-2" />
                          {([
                            { value: 'specific' as const, title: 'Specific page', subtitle: `Add text only on page ${selectedPage}` },
                            { value: 'all' as const, title: 'All pages', subtitle: `Add text on every page (${numPages ?? '?'})` },
                          ]).map((opt) => {
                            const active = applyMode === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => onApplyModeChange(opt.value)}
                                className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                                aria-pressed={active}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                                </div>
                                <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                  {active ? (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  ) : null}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {/* Page number input (only when applyMode === 'specific') */}
                        {applyMode === 'specific' && numPages && (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="page">
                            <label htmlFor="page-input" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Page number (1-{numPages})</label>
                            <Input
                              id="page-input"
                              type="number"
                              min={1}
                              max={numPages}
                              value={selectedPage}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (!isNaN(n) && n >= 1 && n <= numPages) onPageChange(n);
                              }}
                              className="text-sm h-9 w-28"
                            />
                          </div>
                        )}
                        {/* Position X/Y inputs */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="position">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Position (X, Y in points)</span>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-muted-foreground">X</span>
                              <Input
                                type="number"
                                min={0}
                                max={Math.max(1, Math.round(pageVpRef.current.width))}
                                value={posX}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (!isNaN(n) && n >= 0) onPosXChange(n);
                                }}
                                className="w-20 text-sm h-9"
                                aria-label="X position in points"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-muted-foreground">Y</span>
                              <Input
                                type="number"
                                min={0}
                                max={Math.max(1, Math.round(pageVpRef.current.height))}
                                value={posY}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (!isNaN(n) && n >= 0) onPosYChange(n);
                                }}
                                className="w-20 text-sm h-9"
                                aria-label="Y position in points"
                              />
                            </div>
                          </div>
                        </div>
                        {/* Color input */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="color">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-1.5">
                            <Palette className="h-3 w-3" /> Color <span className="text-muted-foreground font-mono">{color.toUpperCase()}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-9 w-12 cursor-pointer bg-background p-0.5 border border-border/60"
                              aria-label="Pick text color"
                            />
                            <input
                              type="text"
                              value={color}
                              onChange={(e) => onColorChange(e.target.value)}
                              className="h-9 flex-1 px-2 bg-background text-xs font-mono text-foreground border border-border/60"
                              maxLength={7}
                              spellCheck={false}
                              aria-label="Type hex color"
                            />
                          </div>
                          {/* Print ink (PDFCraft gray / cmyk): paint the text
                              DeviceGray or DeviceCMYK instead of RGB. Default
                              RGB keeps the picker color exactly as before. */}
                          <div className="mt-3">
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wide block mb-1.5">Print ink</span>
                            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Print ink">
                              {([
                                { id: 'rgb' as const, label: 'RGB' },
                                { id: 'gray' as const, label: 'Gray' },
                                { id: 'cmyk' as const, label: 'CMYK' },
                              ]).map((opt) => {
                                const active = inkMode === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => onInkModeChange(opt.id)}
                                    aria-pressed={active}
                                    className={`inline-flex h-9 items-center justify-center border text-xs font-bold transition-all ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/40 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                            {inkMode === 'gray' && (
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-[10px] text-muted-foreground">Gray (0 black – 1 white)</span>
                                <Input
                                  type="number"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={grayInk}
                                  onChange={(e) => {
                                    const n = parseFloat(e.target.value);
                                    if (!isNaN(n) && n >= 0 && n <= 1) onGrayInkChange(n);
                                  }}
                                  className="w-24 text-sm h-8"
                                  aria-label="Gray ink value"
                                />
                              </div>
                            )}
                            {inkMode === 'cmyk' && (
                              <div className="mt-2 grid grid-cols-4 gap-1.5">
                                {([
                                  { key: 'c' as const, label: 'C' },
                                  { key: 'm' as const, label: 'M' },
                                  { key: 'y' as const, label: 'Y' },
                                  { key: 'k' as const, label: 'K' },
                                ]).map((ch) => (
                                  <div key={ch.key}>
                                    <span className="text-[9px] text-muted-foreground block mb-0.5 text-center">{ch.label}</span>
                                    <Input
                                      type="number"
                                      min={0}
                                      max={1}
                                      step={0.05}
                                      value={cmykInk[ch.key]}
                                      onChange={(e) => {
                                        const n = parseFloat(e.target.value);
                                        if (!isNaN(n) && n >= 0 && n <= 1) onCmykInkChange({ ...cmykInk, [ch.key]: n });
                                      }}
                                      className="w-full text-sm h-8"
                                      aria-label={`CMYK ${ch.label} value`}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                            {inkMode !== 'rgb' && (
                              <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">The ink replaces the RGB color above in the PDF — used by print files so black can be 100 K.</p>
                            )}
                          </div>
                        </div>
                        {/* Font size slider (raw input range) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="size">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Font size</span>
                            <span className="text-xs font-bold text-primary">{fontSize}pt</span>
                          </div>
                          <input
                            type="range"
                            min={8}
                            max={72}
                            step={1}
                            value={fontSize}
                            onChange={(e) => onFontSizeChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">8pt</span>
                            <span className="text-muted-foreground">72pt</span>
                          </div>
                        </div>
                        {/* Letter spacing slider (tracking) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="spacing">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Letter spacing</span>
                            <span className="text-xs font-bold text-primary">{letterSpacing > 0 ? '+' : ''}{letterSpacing}pt</span>
                          </div>
                          <input
                            type="range"
                            min={-3}
                            max={15}
                            step={0.5}
                            value={letterSpacing}
                            onChange={(e) => onLetterSpacingChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">-3pt (tight)</span>
                            <span className="text-muted-foreground">15pt (loose)</span>
                          </div>
                          {/* Wrap to width (PDFCraft page_add_text `width`):
                              rows break between words at the box width so
                              nothing runs past it. */}
                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Wrap to width</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={wrapEnabled}
                              onClick={() => onWrapEnabledChange(!wrapEnabled)}
                              className={`keep-rounded relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${wrapEnabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                              aria-label={wrapEnabled ? 'Disable wrap to width' : 'Enable wrap to width'}
                            >
                              <span className={`keep-rounded inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${wrapEnabled ? 'translate-x-5' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          {wrapEnabled && (
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-muted-foreground">Box width</span>
                              <Input
                                type="number"
                                min={24}
                                max={2000}
                                value={wrapWidth}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (!isNaN(n) && n >= 24 && n <= 2000) onWrapWidthChange(n);
                                }}
                                className="w-24 text-sm h-8"
                                aria-label="Wrap box width in points"
                              />
                            </div>
                          )}
                          {wrapEnabled && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">Rows break between words at this width — Justify spreads them to fill it.</p>
                          )}
                        </div>
                        {/* Opacity slider (raw input range) */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1" data-mobile-tab="opacity">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Opacity</span>
                            <span className="text-xs font-bold text-primary">{opacity}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={opacity}
                            onChange={(e) => onOpacityChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">0%</span>
                            <span className="text-muted-foreground">100%</span>
                          </div>
                        </div>
                        {/* Rotation slider (raw input range) */}
                        <div className="py-4 px-3 -mx-1" data-mobile-tab="rotation">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Rotation</span>
                            <span className="text-xs font-bold text-primary">{rotation}°</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            step={15}
                            value={rotation}
                            onChange={(e) => onRotationChange(Number(e.target.value))}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary"
                          />
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">0°</span>
                            <span className="text-muted-foreground">360°</span>
                          </div>
                        </div>
                        {/* MOBILE (<lg): horizontal tab bar at the bottom of
                            the settings panel — each tab = one setting. Tap to
                            show only that setting (editing-app style). Desktop
                            (lg+) hides this via lg:hidden — all sections show. */}
                        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex gap-0 overflow-x-auto bg-background/95 backdrop-blur border-t border-border"
                          style={{ WebkitOverflowScrolling: 'touch', paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))', paddingTop: '0.375rem' }}
                        >
                          {MOBILE_TABS.map((t) => {
                            const Icon = t.icon;
                            const active = activeMobileTab === t.id;
                            const isApply = t.id === 'apply';
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={isApply ? handleAddText : () => setActiveMobileTab(t.id)}
                                disabled={isApply && (isProcessing || !numPages || !text.trim())}
                                className={`shrink-0 flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-2 px-2 text-[10px] font-semibold transition-colors ${isApply ? 'bg-primary text-primary-foreground' : active ? 'text-primary' : 'text-muted-foreground'} ${isApply && (isProcessing || !numPages || !text.trim()) ? 'opacity-60 pointer-events-none' : ''}`}
                                aria-pressed={isApply ? undefined : active}
                                aria-label={isApply ? 'Add Text to PDF' : t.label}
                              >
                                {isApply && isProcessing ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Icon className="h-4 w-4" />
                                )}
                                {isApply && isProcessing ? 'Adding…' : t.label}
                              </button>
                            );
                          })}
                          {/* Sticky Replace + page Prev/Next — pinned at the
                              right end of the tab bar (always visible, not
                              scrolled away with the setting tabs). Moved here
                              from the preview bottom bar. */}
                          <div className="shrink-0 sticky right-0 z-10 ml-auto flex items-center gap-0 bg-background/95 backdrop-blur border-l border-border/60 pl-1 pr-0.5 py-0.5">
                            <button type="button" onClick={() => fileInputRef.current?.click()}
                              className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-2 px-2 text-[10px] font-semibold text-foreground transition-colors"
                              aria-label="Replace PDF (upload a different file)"
                            >
                              <FileUp className="h-4 w-4" />
                              Replace
                            </button>
                            <div className="flex items-center gap-0.5 px-1 py-0.5">
                              <button type="button" onClick={onPrevPage} disabled={!numPages || selectedPage <= 1}
                                className="inline-flex items-center justify-center h-7 w-7 rounded-full text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                aria-label="Previous page">
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </button>
                              <span className="text-[10px] font-bold tabular-nums text-muted-foreground px-0.5">
                                {numPages ? selectedPage + '/' + numPages : '—'}
                              </span>
                              <button type="button" onClick={onNextPage} disabled={!numPages || selectedPage >= (numPages ?? 1)}
                                className="inline-flex items-center justify-center h-7 w-7 rounded-full text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                aria-label="Next page">
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel="Add Text to PDF"
                    onAction={handleAddText}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionDisabled={!numPages || !text.trim()}
                    actionHint={isProcessing && progressLabel ? progressLabel : undefined}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-add-text.webp"
          alt="Free online PDF text editor illustration showing a document with a text cursor adding new lines"
          ariaLabel="pdf-add-text illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Why Pick Our Add Text to PDF Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Full control, real privacy, click-to-place preview. No signup, no watermark, no limits. 100% browser-based.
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
                Add Text to a PDF in 3 Steps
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
                Add Text to Any PDF Page
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From small notes to brand labels — place text precisely on any page.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding text to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Add Text: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding text to a PDF — fonts, sizes, positions, colors, and how to place a label, note, or stamp on any page without uploading your file.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Add Text Tool?</h3>
                <p>
                  A <strong>PDF Add Text tool</strong> is a feature that lets you type a string of
                  text and stamp it onto any page of a PDF file. You control the font size, the
                  color, the opacity, the rotation, and the exact X and Y position where the text
                  lands. The tool then redraws the page with your text on top and saves a fresh
                  copy of the PDF for you to download.
                </p>
                <p>
                  Think of it as a sticky note that becomes part of the page. Once you click Add
                  Text, the text stays put every time anyone opens the file. Use it to label a
                  page, drop a date on a signed contract, write DRAFT across a working copy, or
                  type a short note next to a paragraph. The text becomes part of the PDF, not a
                  floating comment.
                </p>
                <p>
                  This is different from a typical PDF annotation, which most readers let you hide
                  or delete. Add Text burns the text into the page so it cannot be removed without
                  re-editing the file. That is exactly what you want for labels, stamps, dates, and
                  simple signatures that need to travel with the document.
                </p>

                <h3>Why Use Our Free PDF Add Text Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Click to place.</strong> See a live preview of the page. Click any
                    spot, and the text drops right there. You can also type exact X and Y
                    coordinates in points if you need pixel-precision placement on a form or
                    template.
                  </li>
                  <li>
                    <strong>Full style control.</strong> Pick a font size from 8 to 72 points.
                    Pick any color with a color wheel or hex code. Set opacity from 0 to 100
                    percent. Rotate the text in 90-degree steps. Match the look of any label,
                    stamp, or signature.
                  </li>
                  <li>
                    <strong>One page or every page.</strong> Add the text to a single page, or
                    stamp the same text on every page at the same X and Y position. Great for
                    page footer labels, document IDs, or watermarks that need to appear on every
                    sheet.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No signup. No
                    upload. The pdf-lib library does all the text drawing inside your browser, and
                    the new PDF is built on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Add text to one PDF or a hundred. No
                    watermarks added by us, no daily limits, no hidden fees. The tool is free
                    forever.
                  </li>
                </ul>

                <h3>How Adding Text to a PDF Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw new text on a page, and save the result.
                  When you click Add Text, the tool follows a four-step process for the page or
                  pages you picked.
                </p>
                <p>
                  First, it loads your PDF into memory as a PDFDocument object. Second, it reads
                  your text string and the font size, color, opacity, rotation, and X and Y
                  position you typed. Third, it calls the <code>page.drawText()</code> method on
                  the target page, passing all your settings. Fourth, it saves the PDFDocument
                  back to a new file and gives you a download link.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF on your device is
                  never touched, and nothing is uploaded to a server. That means contracts,
                  medical forms, and any other sensitive PDF stay completely private on your
                  machine.
                </p>

                <h3>Step-by-Step: Using the PDF Add Text Tool</h3>
                <p>Follow these four steps to add text to any PDF page:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a file, drag a
                    PDF onto the zone, or paste a file from your clipboard. The tool shows a live
                    preview of the first page. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Type your text and pick options.</strong> Type the text you want to
                    add. Pick a font size from 8 to 72 points. Pick a color with the color wheel
                    or type a hex code. Set opacity and rotation if you need them. Choose the page
                    to add the text on (or pick All Pages).
                  </li>
                  <li>
                    <strong>Position the text.</strong> Click anywhere on the live preview image
                    to drop the text exactly where you clicked. The X and Y coordinate inputs
                    update with the click position. You can also type exact X and Y numbers in
                    points if you want a precise placement.
                  </li>
                  <li>
                    <strong>Click Add Text and download.</strong> The tool draws your text on the
                    page using pdf-lib. The preview updates so you can see the result. Click
                    Download to save the new PDF with the text burned in. Re-run the tool if you
                    want to add more text on other pages.
                  </li>
                </ol>

                <h3>Real-World Examples of Adding Text to a PDF</h3>
                <p>Here are three real jobs where a PDF Add Text tool saves time:</p>
                <ul>
                  <li>
                    <strong>Stamp a contract as DRAFT.</strong> A lawyer edits a 10-page contract
                    and needs to mark every page DRAFT so nobody signs it by mistake. They upload
                    the PDF, type DRAFT in big gray letters, pick All Pages, set opacity to 30
                    percent, and click Add Text. Every page now has a soft DRAFT watermark.
                  </li>
                  <li>
                    <strong>Add a date to a signed form.</strong> A manager signs a release form
                    on paper, scans it back to PDF, and needs to add the date next to the
                    signature. They upload the scanned PDF, type the date in 12-point black text,
                    click on the preview right next to the signature line, and click Add Text.
                    One download and the form is complete.
                  </li>
                  <li>
                    <strong>Label a slide deck.</strong> A teacher exports 30 slides as a single
                    PDF and wants every page to say Class 7B in the bottom corner. They upload
                    the deck, type Class 7B in 10-point text, pick All Pages, click the bottom
                    corner of the preview, and click Add Text. Every slide is labeled in one
                    pass.
                  </li>
                </ul>

                <h3>Who Uses a PDF Add Text Tool? Industries and Roles</h3>
                <p>Lots of people need to add a short string to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — contracts and drafts.</strong> Lawyers stamp DRAFT,
                    CONFIDENTIAL, or RECEIVED on every page of a working document so the file
                    status is obvious to anyone who opens it.
                  </li>
                  <li>
                    <strong>Accounting — invoices and receipts.</strong> Accountants add a PAID
                    stamp, a date, or a transaction ID to an invoice PDF before archiving it.
                    One small text overlay marks the file as settled.
                  </li>
                  <li>
                    <strong>Education — worksheets and slides.</strong> Teachers label every
                    page of a worksheet with a class name, a date, or a lesson number. Students
                    can sort and reference the right page fast.
                  </li>
                  <li>
                    <strong>Real estate — forms and disclosures.</strong> Agents add a property
                    address, a client name, or a date to standard disclosure forms so each copy
                    is clearly tied to a specific transaction.
                  </li>
                  <li>
                    <strong>Small business — branding.</strong> Owners add a company name, a
                    website, or a phone number to the bottom of every page of a brochure, ebook,
                    or quote PDF. Free branding on every sheet they share.
                  </li>
                </ul>

                <h3>PDF Add Text Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about adding text to a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for size and position. One point is 1/72 of an
                    inch. A standard page is 612 by 792 points (8.5 by 11 inches). Font sizes and
                    X and Y coordinates are all measured in points.</dd>
                  </div>
                  <div>
                    <dt><strong>X and Y Coordinates</strong></dt>
                    <dd>The position of the text on the page. X is the distance from the left edge.
                    Y is the distance from the bottom edge. Both are in points. Type exact numbers
                    for precise placement, or click the preview to set them automatically.</dd>
                  </div>
                  <div>
                    <dt><strong>Opacity</strong></dt>
                    <dd>How solid or transparent the text is. 100 percent is fully solid. 30
                    percent is a soft watermark look. Lower opacity is good for DRAFT stamps that
                    you want to see but not block the page content.</dd>
                  </div>
                  <div>
                    <dt><strong>Helvetica</strong></dt>
                    <dd>The standard sans-serif font that pdf-lib embeds by default. It is clean,
                    readable, and works for almost any text overlay. Custom fonts would need to
                    be uploaded to your browser first.</dd>
                  </div>
                  <div>
                    <dt><strong>Drawn Text</strong></dt>
                    <dd>Text that has been painted onto the page by the PDF library. It is part of
                    the page content, not a removable comment or annotation. Anyone opening the
                    PDF sees the text as part of the page.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>An open-source JavaScript library that can read, edit, and write PDF
                    files inside a browser. It does all the text drawing in this tool. No server
                    is involved.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your text will look sharp and land in the right spot:</p>
                <ul>
                  <li>
                    <strong>Click to place, then fine-tune.</strong> Click the preview where you
                    want the text, then nudge the X and Y inputs by a few points to perfect the
                    spot. Faster than typing coordinates from scratch.
                  </li>
                  <li>
                    <strong>Match size to the page.</strong> A 12-point text looks small on a
                    poster and big on a business card. For an 8.5 by 11 page, 12 to 24 points is
                    the sweet spot for labels and 60 to 72 points for big stamps.
                  </li>
                  <li>
                    <strong>Use opacity for watermarks.</strong> If you want a DRAFT or
                    CONFIDENTIAL stamp that does not hide the page, set opacity to 20 or 30
                    percent. The text is visible but does not block what is underneath.
                  </li>
                  <li>
                    <strong>Test on the first page first.</strong> Add text to page 1 only, click
                    Add Text, and check the result in the preview. Confirm the size, color, and
                    position look right before you stamp every page.
                  </li>
                  <li>
                    <strong>Keep text short.</strong> Add Text is best for labels, dates, names,
                    and short stamps. For paragraphs of body text, edit the source document and
                    re-export the PDF instead.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most add-text problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to switch pages.</strong> If you add text on page 1 but
                    meant to add it on page 5, the text lands on the wrong sheet. Pick the right
                    page number before you click Add Text, or pick All Pages if you want it on
                    every sheet.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point text is hard
                    to read on a print-out and invisible on a phone. For labels, start at 12
                    points. For stamps, start at 48 points.
                  </li>
                  <li>
                    <strong>Picking a color that blends in.</strong> Light gray text on a white
                    page disappears. Dark text on a dark photo vanishes. Pick a color that
                    contrasts with the background where the text lands.
                  </li>
                  <li>
                    <strong>Confusing add text with a watermark.</strong> The watermark tool
                    stamps one big centered piece of text on every page. The Add Text tool lets
                    you place text precisely on one page (or every page) at exact coordinates.
                    Pick the right tool for the job.
                  </li>
                </ul>

                <h3>PDF Add Text vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> is great when you want one big stamp
                  across every page in a preset position. You pick the text, the size, and the
                  opacity, and the tool drops a centered watermark on every sheet. Fast and
  visual, but you cannot place the text at a specific X and Y on a specific page.
                </p>
                <p>
                  The <strong>PDF Add Text tool</strong> is the better choice when you need
                  precise placement. You can drop a label in the bottom corner, a date next to a
                  signature, or a note above a paragraph. You control the exact X and Y on a
                  single page, or you can stamp the same text on every page at the same position.
                  Most users keep both tools around — the watermark tool for big stamps, and Add
                  Text for labels, dates, and precise text placement.
                </p>

                <h3>Ready to Add Text to Your PDF?</h3>
                <p>
                  You now know what a PDF Add Text tool is, how it works, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  upload your PDF, type your text, pick a size and color, click on the preview to
                  place it, and click Add Text. In a few seconds you will have a new PDF with
                  your text burned in. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Add Text tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-add-text/" />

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
              Ready to Add Text to Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Type your text, set size and color, click on the preview to place it, and download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Type className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
              <a href="/pdf-extract-pages/" className="text-white/80 underline underline-offset-2 hover:text-white">Extract Pages</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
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
