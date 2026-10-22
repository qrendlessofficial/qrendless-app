'use client';

import { useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  Stamp,
  Download,
  Settings2,
  Zap,
  Shield,
  ArrowRight,
  MousePointerClick,
  FileDown,
  FileText,
  Smartphone,
  Boxes,
  FileType,
  RotateCw,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Bold,
  Italic,
  Underline,
  Square,
} from 'lucide-react';
import {
  getFontsByCategory,
  getFontById,
  getStandardFontEnum,
  getPreviewFontCss,
  FONT_FACE_CSS,
  type FontDef,
} from '@/lib/pdf-fonts';
import { measureTextTracked, drawTextTracked } from '@/lib/pdf-text-tracking';
import type { PDFName } from 'pdf-lib';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Text Watermark", "100% Browser-Based", "No Sign-up Needed",
// "Customize Everything") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Watermark', desc: 'Type your text, pick a position, click Add Watermark. The new PDF is ready in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Full Control', desc: '17 fonts with bold, italic, and underline, plus background box, border, letter spacing, size, color, opacity, a 3×3 position grid, Mosaic tiling, and rotation. Get exactly the watermark you want.', color: 'from-amber-600 to-amber-500' },
  { icon: Stamp, title: 'Stamp Every Page', desc: 'The watermark goes on every page of the PDF in one click. Perfect for DRAFT, CONFIDENTIAL, copyright, or brand labels.', color: 'from-teal-600 to-teal-500' },
];

// Full WinAnsi (CP1252) printable charset: ASCII + Latin-1 supplement +
// the typographic punctuation/symbol block. Standard PDF fonts cannot encode
// anything else (emoji, CJK, ★…), so those characters are stripped before
// drawing — otherwise pdf-lib throws a raw "WinAnsi cannot encode" error.
const WINANSI_SAFE_RE = /[\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/;
function sanitizeWinAnsi(input: string): string {
  return Array.from(input).filter((ch) => WINANSI_SAFE_RE.test(ch)).join('');
}

const USE_CASES = [
  { icon: FileText, name: 'Mark Drafts', desc: 'Add a big "DRAFT" watermark across the center of every page so readers know the file is not final. Set opacity low so text stays readable.' },
  { icon: Shield, name: 'Label Confidential', desc: 'Stamp "CONFIDENTIAL" diagonally on every page before you share a contract, a report, or an internal document.' },
  { icon: Stamp, name: 'Brand Your PDFs', desc: 'Add your company or website name to the corner of every page. Free branding for slide decks, white papers, and ebooks.' },
  { icon: Smartphone, name: 'Date and Time', desc: 'Add the date a document was approved or printed. The text watermark can include any text — dates, names, version numbers.' },
  { icon: Boxes, name: 'Version Stamps', desc: 'Mark slide decks with "v1.0", "v2.0", or "REVIEW COPY" so readers always know which version they are reading.' },
  { icon: FileType, name: 'Copyright Notice', desc: 'Add a small "© 2024 Your Name" to the bottom corner of every page so anyone who copies the PDF knows who owns it.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Type Text and Pick Options', desc: 'Type your watermark text. Pick a font (17 choices with bold, italic, underline, background, border, and letter spacing), then size, color, opacity, position (or Mosaic tiling), and rotation.' },
  { icon: FileDown, title: '3. Add Watermark and Download', desc: 'Click "Add Watermark". The tool stamps every page with your text. Then click "Download" to save the watermarked PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF watermark tool free?', a: 'Yes. 100% free. No signup, no account, no daily limit. We do not add our own watermark to your file. Watermark one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF watermark tool work?', a: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It loops through every page and calls page.drawText() with your text, font size, color, opacity, rotation, and position. The result is saved as a new PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All watermarking happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I pick the position of the watermark?', a: 'Yes. Tap a cell in the 3×3 position grid — nine zones from Top Left to Bottom Right — or drag the watermark right in the live preview to place it anywhere, clicking the page to jump it. Want all-over coverage? Turn on Mosaic and the watermark repeats across the whole page in a grid, with your rotation and opacity applied to every stamp.' },
  { q: 'Can I make the watermark transparent?', a: 'Yes. The opacity slider runs from 10% to 100%. Lower opacity makes a faint, see-through watermark over the text. Higher opacity makes a solid, bold watermark on top.' },
  { q: 'Can I rotate the watermark?', a: 'Yes. Drag the rotation slider anywhere from -180° to +180° in 5° steps, or tap a preset: 0° (straight), 45° and -45° (diagonals), 90° and -90° (sideways), 135°, and 180° (upside down). A diagonal watermark across the center is the classic draft stamp look.' },
  { q: 'What font does the watermark use?', a: 'You pick the font. There are 17 choices: three standard PDF fonts (Helvetica, Times, Courier — each with bold and italic variants, built into every PDF viewer so they add almost nothing to the file size) plus 14 premium fonts (sans, serif, signature scripts like Dancing Script and Great Vibes, and display faces like Bebas Neue and Anton). Premium fonts are embedded into the watermarked PDF, so they display correctly on any device even without the font installed.' },
  { q: 'Can I add an image watermark instead of text?', a: 'No. This tool adds text watermarks only. For an image watermark or logo stamp, use a dedicated PDF editor. This tool is the easy, free way to add a text watermark — DRAFT, CONFIDENTIAL, your name, a date, or a brand.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type WmPosition = 'center' | 'top-left' | 'top-center' | 'top-right' | 'right-center' | 'bottom-right' | 'bottom-center' | 'bottom-left' | 'left-center' | 'custom';

const POSITION_LABELS: Record<WmPosition, string> = {
  'center': 'Center',
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'right-center': 'Right Center',
  'bottom-right': 'Bottom Right',
  'bottom-center': 'Bottom Center',
  'bottom-left': 'Bottom Left',
  'left-center': 'Left Center',
  'custom': 'Custom',
};

const POSITION_OPTIONS: WmPosition[] = [
  'top-left', 'top-center', 'top-right',
  'left-center', 'center', 'right-center',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#FF8C00' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Purple', hex: '#7C3AED' },
  { name: 'Gray', hex: '#6B7280' },
];

// ─── Font system (same-to-same with the Add Text tool) ───
// The full font registry lives in @/lib/pdf-fonts: 3 standard PDF fonts
// (Helvetica / Times / Courier — pdf-lib built-ins, support Bold+Italic via
// StandardFonts variants) plus 14 premium TTFs bundled in /public/fonts/
// (fetched same-origin on demand and embedded into the PDF via pdf-lib's
// embedFont + @pdf-lib/fontkit — no third-party API, still 100% browser-based).
// The categorized font picker below renders every font in its own typeface.

// Full WinAnsi sanitize is shared with the Add Text tool (declared above).

// (the layer type was removed together with the no-op "Under content" option)

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfWatermarkClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [wmText, setWmText] = useState<string>('DRAFT');
  const [fontSize, setFontSize] = useState<number>(48);
  const [color, setColor] = useState<string>('#FF0000');
  const [opacity, setOpacity] = useState<number>(30);
  const [position, setPosition] = useState<WmPosition>('center');
  // Free placement — set by DRAGGING the watermark in the live preview (or
  // clicking anywhere on the page), same-to-same with the Add Text tool.
  // PDF view-space points (x from left, y up from bottom). While set, the
  // 3×3 grid shows no active cell and the engine uses this exact anchor
  // instead of a zone. Picking a grid zone (or Reset) clears it.
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingStamp, setIsDraggingStamp] = useState<boolean>(false);
  // True once a drag actually moved — lets the click-to-jump handler ignore
  // the click event that fires right after a drag ends.
  const stampDragMovedRef = useRef<boolean>(false);
  // Two-finger pinch state for frame zoom (start distance + start font size).
  const stampPinchRef = useRef<{ d0: number; fs0: number } | null>(null);
  const [rotation, setRotation] = useState<number>(45);
  // Mosaic — repeat the watermark across the whole page (position is ignored
  // while it's on; the 3×3 grid dims to show that).
  const [mosaic, setMosaic] = useState<boolean>(false);
  // ─── Font + style settings (same-to-same with the Add Text tool) ───
  // Default = Helvetica + Bold → identical look to the old 'HelveticaBold'
  // default, so nothing changes for users who never touch the font picker.
  const [fontId, setFontId] = useState<string>('helvetica');
  const [bold, setBold] = useState<boolean>(true);
  const [italic, setItalic] = useState<boolean>(false);
  const [underline, setUnderline] = useState<boolean>(false);
  // Background box behind the watermark text (drawn as a filled rectangle).
  const [bgEnabled, setBgEnabled] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [bgPadding, setBgPadding] = useState<number>(4);
  // Border around the watermark text box (rectangle outline).
  const [borderEnabled, setBorderEnabled] = useState<boolean>(false);
  const [borderColor, setBorderColor] = useState<string>('#000000');
  const [borderWidth, setBorderWidth] = useState<number>(1);
  // Letter spacing (tracking) — drawn per character (see pdf-text-tracking);
  // pdf-lib has no charSpacing option, so tracking is implemented glyph-by-glyph.
  const [letterSpacing, setLetterSpacing] = useState<number>(0);
  const [symbolsStripped, setSymbolsStripped] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // ─── Live preview geometry (same-to-same with the Add Text preview) ───
  // previewDims = page-1 VIEW dimensions in PDF points (the pdf.js viewport
  // already includes /Rotate) — drives the preview box's real page aspect.
  // previewBoxW = measured on-screen width of that box (ResizeObserver) so
  // the overlay can scale pt→px with the exact ratio the engine uses.
  // textWpx = measured pixel width of the typed text in the preview font, so
  // right/center/middle anchoring and every Mosaic tile hug the REAL glyphs
  // instead of the old char-count guess.
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);
  const [previewBoxW, setPreviewBoxW] = useState<number>(0);
  const [textWpx, setTextWpx] = useState<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const previewRoRef = useRef<ResizeObserver | null>(null);
  const measSpanRef = useRef<HTMLSpanElement | null>(null);
  // Callback ref: the preview box mounts only after a file is uploaded, so
  // the ResizeObserver must attach on mount (not in a mount-time effect).
  // The same mount point also binds the non-passive wheel listener used for
  // frame zoom (see stampWheelHandlerRef). The bound-ref guard keeps exactly
  // ONE listener even when React StrictMode mounts → unmounts → remounts
  // the same DOM node in dev (otherwise every wheel tick zoomed twice).
  const stampWheelBoundRef = useRef<{ el: HTMLDivElement; fn: (e: WheelEvent) => void } | null>(null);
  const attachPreviewBox = useCallback((el: HTMLDivElement | null) => {
    previewBoxRef.current = el;
    previewRoRef.current?.disconnect();
    previewRoRef.current = null;
    if (stampWheelBoundRef.current) {
      stampWheelBoundRef.current.el.removeEventListener('wheel', stampWheelBoundRef.current.fn);
      stampWheelBoundRef.current = null;
    }
    if (el) {
      const fn = (e: WheelEvent) => stampWheelHandlerRef.current(e);
      el.addEventListener('wheel', fn, { passive: false });
      stampWheelBoundRef.current = { el, fn };
    }
    if (el && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        setPreviewBoxW((prev) => (Math.abs(prev - w) < 0.5 ? prev : Math.round(w * 10) / 10));
      });
      ro.observe(el);
      previewRoRef.current = ro;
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
    };
  }, []);

  // ─── Render first page of uploaded PDF to canvas (real preview, under watermark overlay) ───
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!pdfFile) return;
      setPreviewDims(null);
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const buf = await pdfFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 520; // 2× render for crisp text on retina screens
        const viewportBase = page.getViewport({ scale: 1 });
        // Real page-1 VIEW dimensions in points (pdf.js viewport already
        // includes /Rotate) — the preview box takes the true page aspect and
        // the overlay scales pt→px with the same ratio the engine uses.
        setPreviewDims({ w: viewportBase.width, h: viewportBase.height });
        const scale = targetWidth / viewportBase.width;
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        // pdfjs failed to load or render — watermark overlay still shows on blank page
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [pdfFile]);

  // ─── Preview font + scale (computed once per render, shared by the
  // measurer span, the overlay stamps, and the anchor math below) ───
  const previewCss = getPreviewFontCss(fontDef, bold, italic);
  // Premium fonts ship one weight — the browser synthesizes bold/italic the
  // same way the PDF engine simulates them (fill+stroke / slant), so what you
  // see matches the output. Standard fonts get their real CSS B/I.
  const effPreviewCss = fontDef.source === 'custom'
    ? { fontFamily: previewCss.fontFamily, fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }
    : previewCss;
  const viewWpt = previewDims?.w ?? 595;
  const viewHpt = previewDims?.h ?? 842;
  const previewScale = previewBoxW > 0 && viewWpt > 0 ? previewBoxW / viewWpt : 0;
  const previewFontPx = previewScale > 0 ? fontSize * previewScale : 0;
  const previewLsPx = letterSpacing * previewScale;

  // Measure the REAL rendered text width in the preview font (two-pass,
  // settled before paint): the overlay anchors — right/center/middle zones
  // and every Mosaic tile — use this instead of a char-count estimate, so
  // typed text sits properly left/right and the size slider drives the
  // preview 1:1 with what the PDF engine will draw.
  useLayoutEffect(() => {
    const el = measSpanRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width; // fractional — offsetWidth rounds
    setTextWpx((prev) => (prev !== null && Math.abs(prev - w) < 0.5 ? prev : w));
  }, [wmText, fontId, bold, italic, letterSpacing, previewFontPx, previewDims]);

  // pt→display anchor computation — EXACT same zone/tile math as the drawing
  // engine (handleAddWatermark), mapped into preview space. In PDF space the
  // anchor (vx, vy) is the text's baseline-left point; here it becomes a
  // top-left pixel position with the baseline at ~78% of the line box.
  const computeStampAnchors = (): Array<{ x: number; y: number }> => {
    if (!previewDims || !textWpx || previewScale <= 0 || previewFontPx <= 0) return [];
    const dispH = viewHpt * previewScale;
    const marginPt = Math.max(8, fontSize * 0.3);
    const Wpt = textWpx / previewScale;
    const Hpt = fontSize;
    const rad = (rotation * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const rotW = Wpt * c + Hpt * s;
    const rotH = Wpt * s + Hpt * c;
    const toDisp = (vx: number, vy: number) => ({ x: vx * previewScale, y: dispH - vy * previewScale });
    if (!mosaic && customPos) {
      // Free placement (drag/click in the preview) — the stored view-space
      // anchor is used exactly as-is (clamped to the page), the same point
      // the PDF engine draws from.
      const vx = Math.max(0, Math.min(viewWpt, customPos.x));
      const vy = Math.max(0, Math.min(viewHpt, customPos.y));
      return [toDisp(vx, vy)];
    }
    if (mosaic) {
      // Same centered, overlap-free tile grid as the engine (incl. the
      // 200-tile safety valve that stretches spacing on tiny text).
      const gapX = Math.max(fontSize * 0.6, rotW * 0.55);
      const gapY = Math.max(fontSize * 0.8, rotH * 0.55);
      let stepX = Math.max(rotW + gapX, 12);
      let stepY = Math.max(rotH + gapY, 12);
      const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
      let nX = tileCount(viewWpt, stepX, rotW);
      let nY = tileCount(viewHpt, stepY, rotH);
      const MAX_TILES = 200;
      if (nX * nY > MAX_TILES) {
        const k = Math.sqrt((nX * nY) / MAX_TILES);
        stepX *= k;
        stepY *= k;
        nX = tileCount(viewWpt, stepX, rotW);
        nY = tileCount(viewHpt, stepY, rotH);
      }
      const gridW = (nX - 1) * stepX + rotW;
      const gridH = (nY - 1) * stepY + rotH;
      const startX = (viewWpt - gridW) / 2;
      const startY = (viewHpt - gridH) / 2;
      const out: Array<{ x: number; y: number }> = [];
      for (let ix = 0; ix < nX; ix++) {
        for (let iy = 0; iy < nY; iy++) {
          out.push(toDisp(startX + ix * stepX, startY + iy * stepY));
        }
      }
      return out;
    }
    let vx = 0;
    let vy = 0;
    switch (position) {
      case 'top-left': vx = marginPt; vy = viewHpt - marginPt - Hpt; break;
      case 'top-center': vx = (viewWpt - rotW) / 2; vy = viewHpt - marginPt - Hpt; break;
      case 'top-right': vx = viewWpt - marginPt - rotW; vy = viewHpt - marginPt - Hpt; break;
      case 'right-center': vx = viewWpt - marginPt - rotW; vy = (viewHpt - rotH) / 2; break;
      case 'bottom-right': vx = viewWpt - marginPt - rotW; vy = marginPt; break;
      case 'bottom-center': vx = (viewWpt - rotW) / 2; vy = marginPt; break;
      case 'bottom-left': vx = marginPt; vy = marginPt; break;
      case 'left-center': vx = marginPt; vy = (viewHpt - rotH) / 2; break;
      case 'center':
      default: vx = (viewWpt - rotW) / 2; vy = (viewHpt - rotH) / 2; break;
    }
    return [toDisp(vx, vy)];
  };

  // Style for one preview stamp — mirrors what the engine draws for that
  // stamp: real font (CSS B/I for standard fonts, browser-synthesized for
  // premium), scaled padding/border/underline/spacing, and rotation around
  // the text's own baseline-left point (the exact pivot pdf-lib uses).
  // `top` is the BASELINE position; translateY(-78%) lifts the line box so
  // its baseline (~78% down, same empirical ratio as the Add Text overlay)
  // sits exactly on that point, then rotate pivots around it — pdf-lib's
  // drawText rotates around the pen anchor too, so glyphs land where the
  // PDF puts them.
  const stampStyle = (ax: number, ay: number): React.CSSProperties => ({
    position: 'absolute',
    left: `${ax}px`,
    top: `${ay}px`,
    transformOrigin: '0 78%',
    transform: `translateY(-78%)${rotation !== 0 ? ` rotate(${-rotation}deg)` : ''}`,
    fontFamily: effPreviewCss.fontFamily,
    fontWeight: effPreviewCss.fontWeight,
    fontStyle: effPreviewCss.fontStyle,
    fontSize: `${previewFontPx}px`,
    color,
    opacity: Math.max(0, Math.min(1, opacity / 100)),
    whiteSpace: 'pre',
    lineHeight: 1.2,
    letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined,
    background: bgEnabled ? bgColor : undefined,
    padding: bgEnabled ? `${Math.max(0, bgPadding) * previewScale}px` : undefined,
    outline: borderEnabled ? `${Math.max(0.5, borderWidth) * previewScale}px solid ${borderColor}` : undefined,
    textDecoration: underline ? 'underline' : undefined,
    textDecorationThickness: `${Math.max(1, previewFontPx / 18)}px`,
    textUnderlineOffset: `${previewFontPx * 0.08}px`,
  });

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setNumPages(doc.getPageCount());
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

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

  const onTextChange = useCallback((v: string) => { setWmText(v); clearResult(); }, [clearResult]);
  const onFontSizeChange = useCallback((v: number) => { setFontSize(v); clearResult(); }, [clearResult]);
  // Live font-size mirror for gesture handlers (pinch zoom reads the current
  // value without re-binding listeners mid-gesture).
  const fontSizeRef = useRef<number>(fontSize);
  fontSizeRef.current = fontSize;
  // Zoom the watermark text straight from the preview frame (wheel / pinch) —
  // same clamp as the Font size slider (8–144 pt).
  const zoomStampFontSize = useCallback((steps: number) => {
    setFontSize((fs) => Math.max(8, Math.min(144, Math.round(fs + steps))));
    clearResult();
  }, [clearResult]);
  const onColorChange = useCallback((v: string) => { setColor(v); clearResult(); }, [clearResult]);
  const onOpacityChange = useCallback((v: number) => { setOpacity(v); clearResult(); }, [clearResult]);
  const onPositionChange = useCallback((v: WmPosition) => { setPosition(v); setCustomPos(null); clearResult(); }, [clearResult]);

  // ─── Drag / click placement in the live preview (same-to-same with Add Text) ───
  // Convert a mouse/touch client coordinate → PDF view-space points using the
  // preview box's on-screen rect (it carries the real page aspect).
  const previewBoxToView = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = previewBoxRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      x: Math.max(0, Math.min(viewWpt, (px / rect.width) * viewWpt)),
      y: Math.max(0, Math.min(viewHpt, viewHpt - (py / rect.height) * viewHpt)),
    };
  }, [viewWpt, viewHpt]);

  // Click anywhere on the page preview to JUMP the watermark there (fast
  // placement); dragging the stamp itself fine-tunes. Ignored while Mosaic
  // repeats the stamp (position is meaningless there) and for clicks that
  // end a drag.
  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (mosaic || isDraggingStamp || stampDragMovedRef.current) return;
    const pt = previewBoxToView(e.clientX, e.clientY);
    if (!pt) return;
    setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    clearResult();
  }, [mosaic, isDraggingStamp, previewBoxToView, clearResult]);

  // Drag / pinch the selection frame: mousedown/touchstart on it →
  // document-level move updates the anchor in real time, release ends. Same
  // gesture model as the Add Text overlay: the cursor becomes the stamp's
  // anchor point. Starting with TWO fingers is a pinch-zoom instead of a
  // drag — the finger distance scales the font size (8–144 pt clamp).
  const handleStampDragStart = useCallback((e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (mosaic || !wmText.trim()) return;
    e.preventDefault();
    e.stopPropagation();
    stampDragMovedRef.current = false;
    setIsDraggingStamp(true);
    const startTouches = 'touches' in e ? Array.from(e.touches) : null;
    if (startTouches && startTouches.length >= 2) {
      stampPinchRef.current = {
        d0: Math.max(1, Math.hypot(startTouches[0].clientX - startTouches[1].clientX, startTouches[0].clientY - startTouches[1].clientY)),
        fs0: fontSizeRef.current,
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
          setFontSize(Math.max(8, Math.min(144, Math.round((stampPinchRef.current.fs0 * d) / stampPinchRef.current.d0))));
          clearResult();
        }
        return;
      }
      const mx = 'touches' in ev ? ev.touches[0]?.clientX ?? 0 : (ev as MouseEvent).clientX;
      const my = 'touches' in ev ? ev.touches[0]?.clientY ?? 0 : (ev as MouseEvent).clientY;
      const pt = previewBoxToView(mx, my);
      if (!pt) return;
      setCustomPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
    };
    const onUp = () => {
      setIsDraggingStamp(false);
      stampPinchRef.current = null;
      if (stampDragMovedRef.current) clearResult();
      // Reset the moved-flag AFTER the click event that trails this mouseup
      // has been seen (the click handler uses it to ignore drag-ending
      // clicks) — otherwise every later click-to-jump stays blocked.
      setTimeout(() => { stampDragMovedRef.current = false; }, 0);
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
  }, [mosaic, wmText, previewBoxToView, clearResult]);

  // Wheel zoom on the selection frame — zooms ONLY when the cursor hovers
  // the frame itself (checked via [data-stamp-frame]); elsewhere the page
  // scrolls normally. Attached as a non-passive native listener on the
  // preview box (React's root wheel listener is passive, so preventDefault
  // inside onWheel would not stop the scroll). The handler reads fresh state
  // through a ref because the box outlives re-renders.
  const stampWheelHandlerRef = useRef<(e: WheelEvent) => void>(() => {});
  stampWheelHandlerRef.current = (e: WheelEvent) => {
    if (mosaic || !wmText.trim()) return;
    if (!(e.target instanceof Element) || !e.target.closest('[data-stamp-frame]')) return;
    e.preventDefault();
    zoomStampFontSize(e.deltaY < 0 ? 2 : -2);
  };
  const onRotationChange = useCallback((v: number) => { setRotation(v); clearResult(); }, [clearResult]);
  const onMosaicChange = useCallback((v: boolean) => { setMosaic(v); clearResult(); }, [clearResult]);
  // Font + style change handlers (clear the stale result, same as every other option)
  const onFontChange = useCallback((v: string) => { setFontId(v); clearResult(); }, [clearResult]);
  const onBoldChange = useCallback((v: boolean) => { setBold(v); clearResult(); }, [clearResult]);
  const onItalicChange = useCallback((v: boolean) => { setItalic(v); clearResult(); }, [clearResult]);
  const onUnderlineChange = useCallback((v: boolean) => { setUnderline(v); clearResult(); }, [clearResult]);
  const onBgEnabledChange = useCallback((v: boolean) => { setBgEnabled(v); clearResult(); }, [clearResult]);
  const onBgColorChange = useCallback((v: string) => { setBgColor(v); clearResult(); }, [clearResult]);
  const onBgPaddingChange = useCallback((v: number) => { setBgPadding(v); clearResult(); }, [clearResult]);
  const onBorderEnabledChange = useCallback((v: boolean) => { setBorderEnabled(v); clearResult(); }, [clearResult]);
  const onBorderColorChange = useCallback((v: string) => { setBorderColor(v); clearResult(); }, [clearResult]);
  const onBorderWidthChange = useCallback((v: number) => { setBorderWidth(v); clearResult(); }, [clearResult]);
  const onLetterSpacingChange = useCallback((v: number) => { setLetterSpacing(v); clearResult(); }, [clearResult]);

  // ─── Add watermark using pdf-lib drawText ───
  // Same drawing engine as the Add Text tool: standard fonts with Bold/Italic
  // variants, premium TTF fonts embedded via @pdf-lib/fontkit, optional
  // background box, border, underline, letter spacing, and page-rotation
  // compensation (/Rotate 90/180/270) so the stamp lands in the chosen zone
  // and stays upright on rotated pages too.
  const handleAddWatermark = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    if (!wmText.trim()) {
      setError('Type the watermark text first.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    setSymbolsStripped(false);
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
      pdfDoc.registerFontkit(fontkit);

      // ─── Embed the chosen font ───
      // Standard fonts (Helvetica/Times/Courier) use pdf-lib's built-in
      // StandardFonts enum, which also supports Bold/Italic variants at no
      // extra bytes cost. Premium fonts are fetched as TTF ArrayBuffers
      // (cached per font id from /fonts/ — same-origin, no external service)
      // and embedded with subsetting so the file stays small.
      let fontObj;
      const standardEnum = getStandardFontEnum(fontDef, bold, italic);
      if (standardEnum) {
        // Standard font with optional B/I variant
        fontObj = await pdfDoc.embedFont(StandardFonts[standardEnum]);
      } else if (fontDef.source === 'custom' && fontDef.ttfFile) {
        // Premium font — fetch TTF (cached) then embed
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

      setProgressLabel('Drawing watermark...');
      setProgress(50);
      const isStandardFont = !!standardEnum || !(fontDef.source === 'custom' && fontDef.ttfFile);
      // Standard fonts (Helvetica/Times/Courier) can only encode the WinAnsi
      // charset — any other character makes drawText throw. Strip unsafe
      // characters up front so the action never crashes, and tell the user
      // when something was removed. Premium TTF fonts accept the full Latin
      // set, so no stripping is needed there.
      const rawText = wmText.slice(0, 200); // hard cap to keep file small
      const text = isStandardFont ? sanitizeWinAnsi(rawText) : rawText;
      if (text.length === 0) {
        setError('The watermark text cannot be drawn with the selected standard PDF font after removing unsupported characters. Please use letters, numbers, or common punctuation.');
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }
      setSymbolsStripped(text !== rawText);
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
      //     color and one ExtGState (ca+CA), so low-opacity stamps stay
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
      // Measure text width for positioning (includes letter spacing when set)
      const baseTextWidth = measureTextTracked(text, fontObj, fontSize, letterSpacing);
      const textWidth = baseTextWidth + boldExtraW + italicExtraW;
      const textHeight = fontSize;
      const margin = Math.max(8, fontSize * 0.3); // breath around the text

      // Colors for the optional background box + border
      const bgRgb = hexToRgb(bgColor);
      const bgRgbColor = rgb(bgRgb.r, bgRgb.g, bgRgb.b);
      const borderRgb = hexToRgb(borderColor);
      const borderRgbColor = rgb(borderRgb.r, borderRgb.g, borderRgb.b);

      // The rotation in pdf-lib is applied around the (x, y) origin (bottom-left of text baseline).
      // For zone positioning with rotation, compute the offset so the rotated text stays in its zone.
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      const rotW = textWidth * cos + textHeight * sin;
      const rotH = textWidth * sin + textHeight * cos;

      // ─── Page-rotation compensation (/Rotate 90/180/270) — same-to-same
      // with the Add Text tool. Scanned PDFs and rotated exports commonly
      // carry a /Rotate entry. pdf-lib draws in the page's UNROTATED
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
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const { width: W, height: H } = page.getSize();
        const rot = norm360(page.getRotation()?.angle ?? 0);
        // Visible (view) page dimensions — swapped for quarter-turned pages
        const viewW = rot === 90 || rot === 270 ? H : W;
        const viewH = rot === 90 || rot === 270 ? W : H;

        // Draws one complete stamp (background box + text + underline) with
        // its rotated bounding box anchored at a VIEW-space (vx, vy). Shared
        // by the single-position mode and every Mosaic tile so both paths
        // always render identically.
        const drawStampAt = (vx: number, vy: number) => {
          const anchorP = viewToPage(vx, vy, rot, W, H);

          // ─── 1. Background rectangle + Border (BEFORE text so text appears on top) ───
          // The rect hugs the unrotated text box around the same anchor the
          // text is drawn from, and inherits the same draw rotation.
          if (bgEnabled || borderEnabled) {
            const pad = Math.max(0, bgPadding);
            const ascenderH = fontSize * 0.85;
            const descenderH = fontSize * 0.20;
            const rectVX = vx - pad;
            const rectVY = vy - descenderH - pad;
            const rectW = textWidth + pad * 2;
            const rectH = ascenderH + descenderH + pad * 2;
            const rc = viewToPage(rectVX, rectVY, rot, W, H);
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
              rotate: degrees(rotation + rot),
            });
          }

          // ─── 2. Watermark text ───
          // Appended to the END of the page's content stream — the stamp sits
          // ON TOP of existing page content. Letter spacing is drawn per
          // character (pdf-lib has no Tc/charSpacing support).
          if (synthBold) {
            // Premium font + Bold → fill+stroke text (Tr 2) via raw operators.
            // One ExtGState carries both fill (ca) and stroke (CA) alpha so
            // the stamp stays one uniform color/opacity at any setting.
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
          // ─── Mosaic: repeat the stamp across the whole page ───
          // Tiles step along the PAGE axes with the rotated stamp box
          // (rotW × rotH) as the cell footprint, so rotated stamps never
          // overlap. The grid is centered and kept fully inside the page.
          const gapX = Math.max(fontSize * 0.6, rotW * 0.55);
          const gapY = Math.max(fontSize * 0.8, rotH * 0.55);
          let stepX = Math.max(rotW + gapX, 12);
          let stepY = Math.max(rotH + gapY, 12);
          // Tiles that fully fit: floor((span - tile)/step) + 1
          const tileCount = (span: number, step: number, tile: number) => Math.max(1, Math.floor((span - tile) / step) + 1);
          let nX = tileCount(viewW, stepX, rotW);
          let nY = tileCount(viewH, stepY, rotH);
          // Safety valve: very small text could tile thousands of times.
          // Cap the per-page tile count by stretching the grid spacing.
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
          for (let ix = 0; ix < nX; ix++) {
            for (let iy = 0; iy < nY; iy++) {
              drawStampAt(startX + ix * stepX, startY + iy * stepY);
            }
          }
        } else {
          // Single stamp — rotated bounding box centered in the chosen zone (VIEW space).
          let vx: number;
          let vy: number;
          if (customPos) {
            // Free placement from drag/click in the live preview — the stored
            // view-space anchor is used exactly as-is (clamped to the page),
            // same-to-same with what the preview shows. Per-page clamping
            // keeps the anchor inside pages of a different size.
            vx = Math.max(0, Math.min(viewW, customPos.x));
            vy = Math.max(0, Math.min(viewH, customPos.y));
          } else {
            switch (position) {
            case 'top-left':
              vx = margin;
              vy = viewH - margin - textHeight;
              break;
            case 'top-center':
              vx = (viewW - rotW) / 2;
              vy = viewH - margin - textHeight;
              break;
            case 'top-right':
              vx = viewW - margin - rotW;
              vy = viewH - margin - textHeight;
              break;
            case 'right-center':
              vx = viewW - margin - rotW;
              vy = (viewH - rotH) / 2;
              break;
            case 'bottom-right':
              vx = viewW - margin - rotW;
              vy = margin;
              break;
            case 'bottom-center':
              vx = (viewW - rotW) / 2;
              vy = margin;
              break;
            case 'bottom-left':
              vx = margin;
              vy = margin;
              break;
            case 'left-center':
              vx = margin;
              vy = (viewH - rotH) / 2;
              break;
            case 'center':
            default:
              vx = (viewW - rotW) / 2;
              vy = (viewH - rotH) / 2;
              break;
            }
          }
          drawStampAt(vx, vy);
        }
        if (i % 5 === 0 && i > 0) {
          setProgress(50 + Math.round((i / pages.length) * 30));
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
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while adding the watermark. Please try again.';
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not add watermark to that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, wmText, fontSize, color, opacity, position, rotation, mosaic, customPos, fontDef, bold, italic, underline, bgEnabled, bgColor, bgPadding, borderEnabled, borderColor, borderWidth, letterSpacing]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-watermarked.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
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
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<Stamp className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Watermark"
            tagline="Add a text watermark to every page of a PDF. Pick from 17 fonts, set size, color, opacity, position (or drag it anywhere in the preview), Mosaic tiling, and rotation. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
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
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your watermarked PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {numPages} page{numPages === 1 ? '' : 's'} stamped · &quot;{wmText.slice(0, 30)}{wmText.length > 30 ? '…' : ''}&quot; · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      {symbolsStripped && (
                        <div className="rounded-md border border-amber-300/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                          Some characters in your watermark text (emoji, symbols like ★, or non-Latin letters) cannot be drawn with the selected standard PDF font and were removed. The watermark was applied with the supported characters — pick a premium font for wider character support.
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
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-watermark/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* @font-face declarations for premium fonts (Dancing Script,
                      Great Vibes, Pacifico, etc) — loads TTFs from /fonts/
                      on demand for the live preview only. The same TTFs are
                      fetched + embedded by pdf-lib when the user clicks
                      "Add Watermark" to draw the stamp into the actual PDF. */}
                  <style dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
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
                    /* ── Mobile-only settings drawer (Add Watermark tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so post-upload “Add more” works without a separate dropzone ref */}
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
                    title="Add Watermark"
                    icon={<Stamp className="h-5 w-5" />}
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
                        {/* Live watermark preview — real PDF first page + watermark overlay */}
                        <div className="flex flex-col items-center justify-center flex-1 py-4">
                          <div
                            ref={attachPreviewBox}
                            onClick={handlePreviewClick}
                            className="mx-auto rounded-md border border-border/60 bg-white shadow-sm overflow-hidden relative"
                            style={previewDims
                              ? { width: `${Math.min(260, Math.round(420 * (previewDims.w / previewDims.h)))}px`, aspectRatio: `${previewDims.w} / ${previewDims.h}` }
                              : { width: '260px', aspectRatio: '3 / 4' }}
                          >
                            {/* Real PDF first page rendered to canvas (background) */}
                            <canvas
                              ref={previewCanvasRef}
                              data-file-idx={0}
                              className="absolute inset-0 m-auto bg-white cursor-crosshair"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {/* Hidden measurer — measures the REAL rendered
                                width of the typed text in the preview font so
                                right/center anchoring and every Mosaic tile
                                hug the true glyphs instead of an estimate. */}
                            <span
                              ref={measSpanRef}
                              aria-hidden="true"
                              style={{ position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', left: -99999, top: 0, lineHeight: 1.2, padding: 0, margin: 0, fontFamily: effPreviewCss.fontFamily, fontWeight: effPreviewCss.fontWeight, fontStyle: effPreviewCss.fontStyle, fontSize: `${previewFontPx}px`, letterSpacing: previewLsPx ? `${previewLsPx}px` : undefined }}
                            >
                              {wmText || 'DRAFT'}
                            </span>
                            {/* Watermark overlay — HTML like the Add Text
                                preview: the browser lays out the REAL typed
                                text, size scales pt→px 1:1 with the page (the
                                size slider drives it directly), and each stamp
                                is anchored with the EXACT same zone/tile math
                                the PDF engine uses. The single stamp gets a
                                straight (axis-aligned) selection frame that
                                NEVER rotates with the text — only the text (and
                                its background/border) rotates inside it. The
                                frame is the drag handle: grab it to move,
                                scroll or pinch it to resize. Mosaic tiles stay
                                non-interactive. */}
                            {previewDims && previewScale > 0 && textWpx !== null && wmText.trim() && (() => {
                              const anchors = computeStampAnchors();
                              // Straight selection frame around the ROTATED text
                              // — rotated-AABB math around the baseline-left
                              // anchor: d = baseline direction, u = ascender
                              // direction, line box = 1.2em with the baseline
                              // at 78% (same ratios as the span transform).
                              const frameFor = (a: { x: number; y: number }) => {
                                const phi = (-rotation * Math.PI) / 180;
                                const cosP = Math.cos(phi);
                                const sinP = Math.sin(phi);
                                const w = textWpx;
                                const H = previewFontPx * 1.2;
                                const extra = (bgEnabled ? Math.max(0, bgPadding) * previewScale : 0) + (borderEnabled ? Math.max(0.5, borderWidth) * previewScale : 0);
                                const pad = 3 + extra;
                                const halfW = (w * Math.abs(cosP) + H * Math.abs(sinP)) / 2 + pad;
                                const halfH = (w * Math.abs(sinP) + H * Math.abs(cosP)) / 2 + pad;
                                const cx = a.x + (w / 2) * cosP + 0.28 * H * sinP;
                                const cy = a.y + (w / 2) * sinP - 0.28 * H * cosP;
                                return { left: cx - halfW, top: cy - halfH, width: halfW * 2, height: halfH * 2 };
                              };
                              return (
                                <div
                                  className={`absolute inset-0 ${mosaic ? 'pointer-events-none' : ''}`}
                                  {...(mosaic ? { role: 'img', 'aria-label': 'Watermark live preview' } : {})}
                                >
                                  {anchors.map((a, i) => (
                                    <span key={i} style={stampStyle(a.x, a.y)}>{wmText}</span>
                                  ))}
                                  {!mosaic && anchors[0] && (() => {
                                    const f = frameFor(anchors[0]);
                                    return (
                                      <div
                                        data-stamp-frame
                                        onMouseDown={handleStampDragStart}
                                        onTouchStart={handleStampDragStart}
                                        onClick={(e) => e.stopPropagation()}
                                        role="slider"
                                        aria-label="Drag to move the watermark on the page — scroll or pinch to resize"
                                        aria-valuemin={0}
                                        aria-valuemax={Math.round(viewWpt)}
                                        aria-valuenow={Math.round(customPos ? customPos.x : anchors[0].x / (previewScale || 1))}
                                        style={{
                                          position: 'absolute',
                                          left: `${f.left}px`,
                                          top: `${f.top}px`,
                                          width: `${f.width}px`,
                                          height: `${f.height}px`,
                                          border: isDraggingStamp ? '1.5px solid rgba(220,38,38,0.85)' : '1px dashed rgba(220,38,38,0.55)',
                                          boxShadow: isDraggingStamp ? '0 0 0 3px rgba(220,38,38,0.18)' : 'none',
                                          borderRadius: '2px',
                                          cursor: isDraggingStamp ? 'grabbing' : 'grab',
                                          pointerEvents: 'auto',
                                          userSelect: 'none',
                                          touchAction: 'none',
                                          zIndex: 6,
                                        }}
                                      />
                                    );
                                  })()}
                                </div>
                              );
                            })()}
                          </div>
                          <p className="mt-2 text-center text-[10px] text-muted-foreground/80 leading-snug">
                            Drag the watermark to move it, scroll or pinch its frame to resize, or click the page to jump it there. Shows the first page — final placement may differ slightly.
                          </p>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Text — bordered section */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="wm-text" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Watermark text</label>
                          <Input
                            id="wm-text"
                            type="text"
                            value={wmText}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="DRAFT, CONFIDENTIAL, your name, © 2024 ..."
                            maxLength={200}
                            autoComplete="off"
                            className="text-base h-12"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">Up to 200 characters. Common stamps: DRAFT, CONFIDENTIAL, SAMPLE, DO NOT COPY.</p>
                        </div>

                        {/* ─── PREMIUM FONT PICKER (same-to-same with Add Text) ───
                            Categorized grid: Sans / Serif / Signature / Display / Mono.
                            Each font button is rendered in its own typeface so users
                            see exactly what they're picking — like Canva / Word.
                            Standard fonts (Helvetica/Times/Courier) are pdf-lib
                            built-ins; premium fonts are TTFs bundled on this site
                            and embedded into the PDF on apply. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Font · 17 choices</span>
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
                              title={fontDef.supportsBold ? 'Bold' : `Bold (simulated for ${fontDef.name})`}
                            >
                              <Bold className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onItalicChange(!italic)}
                              className={`inline-flex items-center justify-center h-9 w-9 text-sm italic border transition-all cursor-pointer ${italic ? 'bg-primary border-primary text-primary-foreground' : 'border-border/60 text-foreground hover:bg-muted'}`}
                              aria-pressed={italic}
                              title={fontDef.supportsItalic ? 'Italic' : `Italic (simulated for ${fontDef.name})`}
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
                          </div>
                          {fontDef.source === 'custom' && (
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-tight">
                              {fontDef.name} ships in a single weight — bold and italic are applied as a simulated style.
                            </p>
                          )}
                        </div>

                        {/* ─── BACKGROUND SECTION (box behind the watermark text) ─── */}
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
                              aria-label={bgEnabled ? 'Disable watermark background' : 'Enable watermark background'}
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

                        {/* ─── BORDER SECTION (outline around the watermark text box) ─── */}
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
                              aria-label={borderEnabled ? 'Disable watermark border' : 'Enable watermark border'}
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
                            id="wm-size"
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
                              id="wm-color"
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
                            id="wm-opacity"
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

                        {/* Position — 3×3 grid picker + Mosaic + free drag placement.
                            Nine zones make picking instant; dragging the stamp
                            in the live preview places it anywhere (Custom).
                            Mosaic ignores the zone and repeats the stamp across
                            the whole page, so the grid dims while it's on. */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">Position</span>
                          <div className="flex items-center gap-4 sm:gap-5">
                            <div
                              role="radiogroup"
                              aria-label="Watermark position on the page"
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
                                    aria-label={POSITION_LABELS[pos]}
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
                                  ? 'Repeats the watermark across the whole page — position is ignored.'
                                  : 'Repeat the watermark all over the page.'}
                              </p>
                              <p className="mt-1 text-[10px] leading-snug" aria-live="polite">
                                {customPos && !mosaic ? (
                                  <span className="font-semibold text-primary">Custom — drag the watermark in the preview to fine-tune, or tap a zone to snap back.</span>
                                ) : (
                                  <span className="text-muted-foreground">Or drag the watermark in the preview to place it anywhere.</span>
                                )}
                              </p>
                            </div>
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
                            id="wm-rotation"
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

                        {/* Layer — informational row (the watermark always draws on top of page content) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Over content</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">The watermark is drawn on top of page text and images</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                      </div>
                    }
                    actionLabel="Add Watermark"
                    onAction={handleAddWatermark}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || !wmText.trim()}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'The live preview on the left reflects your text, font, style, background, border, spacing, color, opacity, position, and rotation — drag the watermark there to place it anywhere (or use Mosaic tiling). Opacity is approximate — most modern viewers honor it, but a few older viewers may render at full color.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Add Watermark — desktop lg+ uses inline sidebar, untouched) ──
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
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>

        {!pdfFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Watermark
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Text, fonts, color, opacity, position, rotation — full control. No signup, no watermark from us, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Watermark a PDF in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Stamp PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From draft stamps to brand labels to copyright notices — watermark PDFs the easy way.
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding text watermarks to PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Watermark: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding a text watermark to PDF pages — positions, opacity, rotation, font size, and how to make the mark permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Watermark?</h3>
                <p>
                  A <strong>PDF watermark</strong> is a tool that adds a text label across every page of a PDF. Instead of opening the PDF in an editor, drawing the text by hand on each page, and re-exporting, you drop the file onto the tool, type your text, pick a position, opacity, rotation, and font size, click one button, and get back a new PDF with the watermark stamped on every page.
                </p>
                <p>
                  Think of it as a rubber stamp for digital documents. You tell the tool what to print (DRAFT, CONFIDENTIAL, your name, a date, a brand) and how it should look (which of the 17 fonts, where on the page, how solid, what angle, how big). Standard PDF fonts (Helvetica, Times, Courier) are built into every viewer; premium fonts are embedded into the file, so the watermark opens the same way in any reader. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Watermark?</h3>
                <p>Here are six reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Nine positions + Mosaic tiling.</strong> Tap a cell in the 3×3 position grid — Center, the four corners, or the four edges — and the tool calculates the right x and y for each page. Want all-over coverage? Flip on Mosaic and the stamp repeats across the whole page.
                  </li>
                  <li>
                    <strong>17 fonts with full styling.</strong> Standard PDF fonts (Helvetica, Times, Courier) with bold and italic variants, plus 14 premium fonts — signature scripts for name stamps, display faces for big DRAFT marks. Bold, italic, underline, letter spacing, a background box, and a border box are all one click away.
                  </li>
                  <li>
                    <strong>Adjustable opacity.</strong> The opacity slider runs from 10 percent to 100 percent. Lower opacity makes a faint, see-through watermark over the text. Higher opacity makes a solid, bold watermark on top.
                  </li>
                  <li>
                    <strong>Adjustable rotation.</strong> Drag the rotation slider anywhere from -180 to +180 degrees in 5-degree steps, or tap a preset: 0 (straight), 45 and -45 (diagonals), 90 and -90 (sideways), 135, and 180 (upside down). A diagonal watermark across the center is the classic draft stamp look.
                  </li>
                  <li>
                    <strong>Adjustable font size.</strong> Drag the slider from 8 to 144 points. Bigger sizes are more visible but can crowd the page. Smaller sizes are subtle but may be missed. Standard fonts render identically on every device; premium fonts are embedded so they travel with the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                </ul>

                <h3>How PDF Watermarking Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Watermark &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the page count and size. Second, it reads your settings — the text, font, style, position, opacity, rotation, font size, and color. Third, it loops through every page and calls page.drawText() with your text and the calculated x and y coordinates (compensating for any page rotation so the stamp lands upright). Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, client work, or internal documents stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Watermark</h3>
                <p>Follow these five steps to watermark a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Type your watermark text.</strong> Type the words you want stamped on every page. Common choices are DRAFT, CONFIDENTIAL, INTERNAL ONLY, your name, a date, or a brand. Keep it short — long text can run past the page edges.
                  </li>
                  <li>
                    <strong>Pick a position.</strong> Tap a cell in the 3×3 grid, or simply drag the watermark in the live preview to place it anywhere on the page (clicking the page jumps it there). Turn on Mosaic to repeat the stamp across the whole page. Center is the classic draft stamp look. Top-right or Bottom-right are good for small brand marks. Top-center and Bottom-center work for headers and footers.
                  </li>
                  <li>
                    <strong>Set opacity, rotation, and font size.</strong> Drag the opacity slider (10 to 100 percent). Drag the rotation slider (0 straight, 45 diagonal). Drag the font size slider (8 is small, 144 is large) — or grab the watermark in the live preview: drag it to move, scroll or pinch its frame to zoom it bigger or smaller, and click the page to jump it anywhere. Adjust until the preview looks right.
                  </li>
                  <li>
                    <strong>Click Watermark &amp; Download.</strong> The tool writes the text onto every page in your browser, saves the new PDF, and offers it for download. Open it in any PDF viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Watermarking</h3>
                <p>Here are three real jobs where a PDF watermark is exactly the right tool:</p>
                <ul>
                  <li>
                    <strong>DRAFT stamp on contracts.</strong> A lawyer has a 30-page contract to send to opposing counsel for review. They drop it in, type DRAFT, pick Center, set opacity to 30 percent, pick rotation 45 degrees, set font size 72, click Watermark &amp; Download. Every page now reads DRAFT across the middle.
                  </li>
                  <li>
                    <strong>CONFIDENTIAL on internal docs.</strong> An HR coordinator has a 15-page policy document to send to managers. They drop it in, type CONFIDENTIAL, pick Top-center, set opacity to 80 percent, pick rotation 0, set font size 24, click Watermark &amp; Download. The word CONFIDENTIAL sits on top of every page.
                  </li>
                  <li>
                    <strong>Brand name on marketing PDFs.</strong> A marketing manager has a 40-page product catalog to email to dealers. They drop it in, type the brand name, pick Bottom-right, set opacity to 100 percent, pick rotation 0, set font size 18, click Watermark &amp; Download. The brand mark sits in the corner of every page.
                  </li>
                </ul>

                <h3>Who Uses a PDF Watermark? Industries and Roles</h3>
                <p>Many people need to stamp a label across every page. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — drafts and confidential.</strong> Lawyers stamp DRAFT on contracts in negotiation, CONFIDENTIAL on internal memoranda, and PRIVILEGED on attorney work product before sharing.
                  </li>
                  <li>
                    <strong>Designers and marketing — brand marks.</strong> Designers stamp their brand, client name, or project code on mockups, presentations, and proofs before sending for review so the source is clear.
                  </li>
                  <li>
                    <strong>Sales — proposals and quotes.</strong> Sales teams stamp PROPOSAL, VALID 30 DAYS, or the customer name on quotes and proposals so the document is clearly tied to a deal and a date.
                  </li>
                  <li>
                    <strong>Authors — manuscript drafts.</strong> Authors stamp DRAFT v1.2 or their name on manuscript PDFs sent to editors and beta readers so the version is clear and the source is credited.
                  </li>
                  <li>
                    <strong>HR — internal policies.</strong> HR coordinators stamp INTERNAL ONLY or CONFIDENTIAL on policy documents, salary guides, and org charts before distribution to managers and staff.
                  </li>
                </ul>

                <h3>PDF Watermark Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about watermarking PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Watermark</strong></dt>
                    <dd>A text label written on top of the content of every page. Watermarks identify a document as a draft, confidential, branded, or versioned without changing the underlying text.</dd>
                  </div>
                  <div>
                    <dt><strong>Opacity</strong></dt>
                    <dd>How solid the watermark looks. 100 percent means fully solid (the watermark sits on top of everything). 10 percent means almost see-through. Most draft stamps use 20 to 40 percent opacity.</dd>
                  </div>
                  <div>
                    <dt><strong>Position</strong></dt>
                    <dd>Where on the page the watermark sits. The 3×3 grid offers nine positions (Center, four corners, four edges); the tool calculates the right x and y for each page size. Mosaic tiling overrides the position and repeats the stamp everywhere.</dd>
                  </div>
                  <div>
                    <dt><strong>Rotation</strong></dt>
                    <dd>The angle of the watermark text. 0 degrees is straight, 45 degrees is diagonal (the classic draft stamp look), negative 45 degrees is the other diagonal. A slider plus one-tap presets cover the common looks.</dd>
                  </div>
                  <div>
                    <dt><strong>Standard vs embedded fonts</strong></dt>
                    <dd>Standard PDF fonts (Helvetica, Times, Courier) are built into every viewer and add almost nothing to the file size. Premium fonts (like Dancing Script or Bebas Neue) are embedded into the watermarked PDF — a slightly bigger file, but the exact typeface displays on every device.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, call page.drawText() on every page with your settings, and save the watermarked copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your watermarked PDFs will look clean and professional:</p>
                <ul>
                  <li>
                    <strong>Use a 45-degree diagonal for draft stamps.</strong> A diagonal DRAFT or CONFIDENTIAL across the center is the classic look readers expect. Set opacity to 25 to 35 percent so the text shows through clearly without hiding content.
                  </li>
                  <li>
                    <strong>Lower opacity for subtle branding.</strong> For brand marks and version labels, set opacity to 50 to 70 percent so the watermark is visible but does not fight with the page content. Place in a corner (Bottom-right is classic).
                  </li>
                  <li>
                    <strong>Higher opacity for clear notices.</strong> For INTERNAL ONLY or DO NOT DISTRIBUTE notices that readers must see, set opacity to 100 percent and place at Top-center. The watermark sits solid on top of the page.
                  </li>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, set everything, click Watermark &amp; Download, and check the result on page 1. If the size or opacity is wrong, tweak the settings and run again — the original is untouched.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new watermarked copy — your source file stays untouched on your device. Keep both so you can re-watermark with different text or settings if the first version was wrong.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most watermark problems:</p>
                <ul>
                  <li>
                    <strong>Too high opacity that hides text.</strong> A 100-percent watermark on top of body text can make the page unreadable. For draft and confidential stamps, stick to 20 to 40 percent opacity.
                  </li>
                  <li>
                    <strong>Wrong position for the content.</strong> A Bottom-center watermark may overlap page numbers or footers. A Center watermark may overlap charts. Check the result on a busy page and pick a position that fits.
                  </li>
                  <li>
                    <strong>Too small font size.</strong> A font size of 12 is hard to see. For draft stamps across the page, start at 48 to 72 points. For corner brand marks, 18 to 24 points is fine.
                  </li>
                  <li>
                    <strong>Forgetting to set rotation.</strong> A straight (0-degree) watermark is fine for headers and footers but looks odd as a draft stamp. For the classic draft look, pick 45 degrees diagonal across the center.
                  </li>
                </ul>

                <h3>PDF Watermark vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF watermark</strong> is the right tool when you need to stamp a label on every page — draft, confidential, brand, version, or owner. It only writes new text, so the underlying content stays identical. The trade-off is that the file size grows slightly because the watermark text is added to every page.
                </p>
                <p>
                  A <strong>PDF merger</strong> bundles many small PDFs into one — useful when the watermark is the last step before sharing. A <strong>PDF compressor</strong> shrinks file size without changing what readers see. Most users keep several tools around: the watermark for stamping, the merger for combining, and the compressor for slimming. A common workflow is merge, watermark, compress — in that order.
                </p>

                <h3>Ready to Watermark Your PDF?</h3>
                <p>
                  You now know what a PDF watermark is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type your watermark text, pick a position, opacity, rotation, and font size, and click Watermark &amp; Download. In a few seconds you will have a new PDF with your text stamped on every page. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF watermark above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-watermark/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Watermark Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark from us. Pick from 17 fonts, set color, opacity, position, rotation. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Stamp className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-page-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Remover</a>{' · '}
              <a href="/pdf-page-reorder/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Reorder</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
