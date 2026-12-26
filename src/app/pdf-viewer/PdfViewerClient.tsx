'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { loadPdfjs } from '@/lib/pdfjs';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Input } from '@/components/ui/input';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import {
  BookOpen,
  Search,
  ZoomIn,
  ZoomOut,
  Loader2,
  Shield,
  Zap,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  RotateCw,
  RotateCcw,
  Contrast,
  FileText,
  ChevronUp,
  ChevronDown,
  List,
  Move,
  Maximize,
  Minimize2,
  Printer,
  Download,
  Info,
  Columns2,
  ListTree,
  X,
  ScrollText,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  { icon: Zap, title: 'Opens Instantly', desc: 'Drop any PDF and start reading right away. Pages render fast in your browser — no waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Search, title: 'Search As You Type', desc: 'Type a word and matches appear across every page, live. Click any match to jump straight to that page. Matches on the page you view are highlighted.', color: 'from-amber-600 to-amber-500' },
  { icon: BookOpen, title: 'Faithful Reading', desc: 'Every page renders exactly as the author made it — fonts, images, and layout stay pixel-faithful. Zoom in and out, flip page by page, or tap a thumbnail.', color: 'from-teal-600 to-teal-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. All rendering and text search happens inside your browser using pdf.js. No upload, no server, no tracking.', color: 'from-primary to-primary' },
];

const USE_CASES = [
  { icon: FileText, name: 'Check Before You Sign', desc: 'Open a contract, search for "termination" or "fees", and jump through every match before you sign anything.' },
  { icon: List, name: 'Study & Research', desc: 'Read lecture notes or papers and find any topic in seconds. Search "mitosis" and land on every page that mentions it.' },
  { icon: Settings2, name: 'Reference Manuals', desc: 'Keep big manuals handy. Zoom into wiring diagrams or tables and search the part number you need.' },
  { icon: BookOpen, name: 'Review & Proof', desc: 'Flip page by page to proof a document, zoom to check details, and use search to catch repeated words.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop it in, or paste from your clipboard. The first page appears instantly. Your file stays on your device.' },
  { icon: Search, title: '2. Read, Search, Zoom', desc: 'Flip pages with the arrows or thumbnails. Type in the search box to find words across every page — click a match to jump to it. Zoom in and out freely.' },
  { icon: BookOpen, title: '3. Keep Reading Anywhere', desc: 'The viewer remembers nothing — close the tab and it is gone. Save a copy of the original with the Download button any time. 100% browser-based.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF viewer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Read one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF viewer work?', a: 'The tool loads your PDF in your browser using the pdf.js engine — the same renderer Firefox uses. Each page is drawn onto a canvas at reading resolution. The search feature reads the text layer of every page and finds your word live as you type. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All rendering and text search happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How does search work?', a: 'Type a word in the search box and the tool scans every page of your PDF, live. You see the match count grow as pages are scanned, a list of matches with short snippets, and highlights drawn on the page you are viewing. Click any match in the list to jump to that page, or press Enter to step through matches.' },
  { q: 'Why does search find nothing in my scanned PDF?', a: 'Scanned PDFs are photos of pages, not text. There is no text layer to search, so no matches can be found. The viewer still shows the pages fine — you just cannot search them. Run an OCR tool first to add a text layer, then search will work.' },
  { q: 'Can I edit my PDF in the viewer?', a: 'No — the viewer is made for reading, searching, and zooming. To edit, use the other QREndless PDF tools: merge, split, rotate, delete pages, add text, watermark, and more. The Download button here saves an exact copy of the original file, unchanged.' },
  { q: 'What does the zoom do?', a: 'Zoom changes how large the page renders on screen, from 50% to 300%. At 100% the page fits the viewer width. Zooming re-renders the page sharper at the new size, so text stays crisp when you zoom in.' },
  { q: 'What page sizes can I open?', a: 'Any size and any page count — the viewer reads the page dimensions from the PDF itself. Very large PDFs may take a moment per page on older phones. Thumbnails render in small batches to keep big files fast.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
interface SearchMatch {
  page: number;   // 1-based
  snippet: string;
  /** Zero-based occurrence index of this match WITHIN its page — lets the
   *  page highlighter mark exactly this occurrence as the active one and
   *  center the viewport on it. */
  occ: number;
}

interface PageThumb {
  url: string;
  pageNum: number;
}

interface OutlineEntry {
  id: string;
  title: string;
  page: number | null;
  depth: number;
}

type ViewMode = 'single' | 'continuous' | 'spread';
type CursorMode = 'select' | 'hand';

// Cap how many thumbnails render per batch (same pattern as PDF Organizer).
const THUMB_BATCH = 20;
// Cap total stored matches so a huge document cannot fill memory.
const MAX_MATCHES = 500;
// Characters of context shown around a match in the results list.
const SNIPPET_PAD = 36;
// Hard cap on total canvas pixels (~16.7 MP — the iOS Safari canvas area
// limit). Prevents a tab crash when zooming deep into very large pages on
// memory-constrained devices: the render simply sharpens less instead of
// allocating a canvas the GPU cannot back.
const MAX_CANVAS_PIXELS = 16 * 1024 * 1024;

// PDFCraft "reading colours" (Acrobat's Replace Document Colors) modes: solid
// text and line art are remapped for readability while rendering. Display only.
type ReadingMode = 'off' | 'black-on-white' | 'white-on-black' | 'yellow-on-black' | 'green-on-black' | 'custom';

const READING_PRESETS: Record<Exclude<ReadingMode, 'off' | 'custom'>, { text: string; background: string; label: string }> = {
  'black-on-white': { text: '#000000', background: '#ffffff', label: 'Black on white' },
  'white-on-black': { text: '#ffffff', background: '#000000', label: 'White on black' },
  'yellow-on-black': { text: '#ffff00', background: '#000000', label: 'Yellow on black' },
  'green-on-black': { text: '#00ff00', background: '#000000', label: 'Green on black' },
};

// Find every occurrence of `query` in the flattened page text. Shared by the
// document scan and the page highlighter so occurrence indices line up
// EXACTLY on both sides (the active match marks the right rectangle).
function findOccurrences(flat: string, query: string, matchCase: boolean, wholeWord: boolean): number[] {
  if (!query) return [];
  const out: number[] = [];
  if (wholeWord) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])(${escaped})(?=$|[^\\p{L}\\p{N}_])`, matchCase ? 'gu' : 'giu');
    for (const m of flat.matchAll(re)) {
      if (m.index !== undefined && m[1]) out.push(m.index + m[0].indexOf(m[1]));
      if (out.length >= 2000) break;
    }
  } else {
    const hay = matchCase ? flat : flat.toLowerCase();
    const needle = matchCase ? query : query.toLowerCase();
    let idx = hay.indexOf(needle);
    while (idx !== -1 && out.length < 2000) {
      out.push(idx);
      idx = hay.indexOf(needle, idx + needle.length);
    }
  }
  return out;
}

// Flatten a page's text items EXACTLY like the document scan does, so the
// per-page highlighter can map a match index back to a visual rectangle.
function flattenPageText(items: Array<{ str?: string; hasEOL?: boolean }>): string {
  let flat = '';
  for (const item of items) {
    const it = item as { str?: string; hasEOL?: boolean };
    if (typeof it.str === 'string') {
      flat += it.str;
      if (it.hasEOL) flat += ' ';
    }
  }
  return flat;
}

// Recognize common paper sizes (orientation-insensitive) for the top-bar badge.
function paperSizeName(wIn: number, hIn: number): string | null {
  const dims = [Math.min(wIn, hIn), Math.max(wIn, hIn)];
  const known: Array<[string, number, number]> = [
    ['A3', 11.69, 16.54],
    ['A4', 8.27, 11.69],
    ['A5', 5.83, 8.27],
    ['A6', 4.13, 5.83],
    ['Letter', 8.5, 11],
    ['Legal', 8.5, 14],
    ['Tabloid', 11, 17],
  ];
  for (const [name, w, h] of known) {
    if (Math.abs(dims[0] - w) <= Math.max(0.06, w * 0.02) && Math.abs(dims[1] - h) <= Math.max(0.06, h * 0.02)) return name;
  }
  return null;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let v = bytes;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u += 1; }
  return `${v >= 10 || u === 0 ? Math.round(v) : v.toFixed(1)} ${units[u]}`;
}

// Remap the rendered page pixels toward the reading colours: dark paints move
// toward the text colour, light paints toward the background (PDFCraft's
// reading colours mapping, applied here as a canvas post-process).
function applyReadingColors(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  textHex: string,
  bgHex: string,
  onlyBlack: boolean,
): void {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  };
  const [tr, tg, tb] = parse(textHex);
  const [br, bg, bb] = parse(bgHex);
  let img: ImageData;
  try {
    img = ctx.getImageData(0, 0, width, height);
  } catch {
    return;
  }
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const lum = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
    if (onlyBlack && lum > 0.35) continue; // only near-black paints are mapped
    const k = 1 - lum;
    d[p] = Math.round(br + (tr - br) * k);
    d[p + 1] = Math.round(bg + (tg - bg) * k);
    d[p + 2] = Math.round(bb + (tb - bb) * k);
  }
  ctx.putImageData(img, 0, 0);
}

// ─── Virtualized page slot (continuous scroll / two-page spread) ────────────
// Only pages near the viewport mount a canvas (IntersectionObserver in the
// host). Leaving the buffer zone cancels the render task, zeroes the canvas
// (canvas.width = 0 frees the GPU backing store) and pdf.js page.cleanup()
// releases worker memory — RAM stays flat no matter the page count.
function PageSlot(props: {
  doc: PDFDocumentProxy;
  pageNum: number;
  dims: { w: number; h: number };
  slotWidth: number;
  viewRotation: number;
  readingMode: ReadingMode;
  readingOnlyBlack: boolean;
  customText: string;
  customBg: string;
  query: string;
  matchCase: boolean;
  wholeWord: boolean;
  activeOcc: number; // occurrence index active on THIS page, else -1
  cursorMode: CursorMode;
  visible: boolean;
  registerRef: (n: number, el: HTMLElement | null) => void;
}) {
  const {
    doc, pageNum, dims, slotWidth, viewRotation, readingMode, readingOnlyBlack,
    customText, customBg, query, matchCase, wholeWord, activeOcc, cursorMode, visible, registerRef,
  } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textHostRef = useRef<HTMLDivElement | null>(null);
  const taskRef = useRef<RenderTask | null>(null);
  const [highlights, setHighlights] = useState<Array<{ left: number; top: number; width: number; height: number; occ: number }>>([]);

  useEffect(() => {
    if (!visible) {
      // Offscreen: tear everything down (zeroed canvas frees real memory).
      const t = taskRef.current;
      taskRef.current = null;
      if (t) { try { t.cancel(); } catch { /* ignore */ } }
      const c = canvasRef.current;
      if (c) { c.width = 0; c.height = 0; }
      if (textHostRef.current) textHostRef.current.innerHTML = '';
      // eslint-disable-next-line react-hooks/set-state-in-effect -- pre-existing memory hygiene (clear stale rects when offscreen); unmasked by the pdf.js loader port (dynamic import no longer hides this effect from the rule)
      setHighlights([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const page = await doc.getPage(pageNum);
        if (cancelled) { try { await page.cleanup(); } catch { /* ignore */ } return; }
        const prev = taskRef.current;
        if (prev) {
          try { prev.cancel(); } catch { /* ignore */ }
          try { await prev.promise; } catch { /* expected when cancelled */ }
        }
        const base = page.getViewport({ scale: 1 });
        const rot = ((viewRotation % 360) + 360) % 360;
        const swap = rot === 90 || rot === 270;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let scale = (slotWidth / (swap ? base.height : base.width)) * dpr;
        let viewport = page.getViewport({ scale, rotation: rot });
        const area = viewport.width * viewport.height;
        if (area > MAX_CANVAS_PIXELS) {
          scale = scale * Math.sqrt(MAX_CANVAS_PIXELS / area);
          viewport = page.getViewport({ scale, rotation: rot });
        }
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${Math.round(slotWidth)}px`;
        canvas.style.height = `${Math.round(slotWidth * (swap ? dims.w / Math.max(1, dims.h) : dims.h / Math.max(1, dims.w)))}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport, canvas });
        taskRef.current = task;
        await task.promise;
        taskRef.current = null;
        if (cancelled) return;
        if (readingMode !== 'off') {
          const preset = readingMode !== 'custom' ? READING_PRESETS[readingMode] : null;
          applyReadingColors(ctx, canvas.width, canvas.height, preset ? preset.text : customText, preset ? preset.background : customBg, readingOnlyBlack);
          if (cancelled) return;
        }
        // Search highlights — occurrence-aligned with the document scan.
        const q = query.trim();
        const rects: Array<{ left: number; top: number; width: number; height: number; occ: number }> = [];
        if (q && rot === 0) {
          const tc = await page.getTextContent();
          const flat = flattenPageText(tc.items);
          const occIdxs = findOccurrences(flat, q, matchCase, wholeWord);
          const ranges: Array<{ start: number; end: number; str: string; transform: number[]; width: number; height: number }> = [];
          let cursor = 0;
          for (const item of tc.items) {
            const it = item as { str?: string; hasEOL?: boolean; transform?: number[]; width?: number; height?: number };
            if (typeof it.str !== 'string' || !it.transform || it.width == null || it.height == null) continue;
            const len = it.str.length + (it.hasEOL ? 1 : 0);
            ranges.push({ start: cursor, end: cursor + it.str.length, str: it.str, transform: it.transform, width: it.width, height: it.height });
            cursor += len;
          }
          let occCounter = 0;
          for (const idx of occIdxs) {
            const occNo = occCounter++;
            const end = idx + q.length;
            const host = ranges.find((r) => idx >= r.start && end <= r.end);
            if (!host) continue;
            const localIdx = idx - host.start;
            const fracStart = localIdx / host.str.length;
            const fracLen = Math.min(1 - fracStart, q.length / host.str.length);
            const x = host.transform[4] + fracStart * host.width;
            const w = Math.max(fracLen * host.width, 1);
            const h = Math.max(host.height * 1.15, 2);
            rects.push({
              left: (x / base.width) * 100,
              top: ((base.height - (host.transform[5] + h)) / base.height) * 100,
              width: (w / base.width) * 100,
              height: (h / base.height) * 100,
              occ: occNo,
            });
            if (rects.length > 400) break;
          }
        }
        if (!cancelled) setHighlights(rects);
        // Text layer for real text selection (Select mode, unrotated pages).
        const host = textHostRef.current;
        if (cursorMode === 'select' && rot === 0 && host && !cancelled) {
          try {
            const pdfjsLib = await loadPdfjs();
            host.innerHTML = '';
            const cssScale = canvas.width / dpr / base.width;
            host.style.setProperty('--total-scale-factor', String(cssScale));
            const tc = await page.getTextContent();
            if (!cancelled) {
              const tvp = page.getViewport({ scale: cssScale, rotation: 0 });
              const tl = new pdfjsLib.TextLayer({ textContentSource: tc, container: host, viewport: tvp });
              await tl.render();
              if (cancelled) host.innerHTML = '';
            }
          } catch { /* text layer is best-effort */ }
        } else if (host) {
          host.innerHTML = '';
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      } catch {
        // cancelled or failed — the slot simply stays blank
      }
    })();
    return () => {
      cancelled = true;
      const t = taskRef.current;
      taskRef.current = null;
      if (t) { try { t.cancel(); } catch { /* ignore */ } }
    };
  }, [visible, doc, pageNum, slotWidth, viewRotation, readingMode, readingOnlyBlack, customText, customBg, query, matchCase, wholeWord, cursorMode, dims.w, dims.h]);

  const rot = ((viewRotation % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const aspect = swap ? dims.w / Math.max(1, dims.h) : dims.h / Math.max(1, dims.w);
  const slotH = Math.max(24, Math.round(slotWidth * aspect));
  return (
    <div
      ref={(el) => registerRef(pageNum, el)}
      data-page={pageNum}
      className="relative shrink-0 bg-white shadow-[0_6px_28px_rgba(0,0,0,0.22)]"
      style={{ width: Math.round(slotWidth), height: slotH }}
    >
      <canvas
        ref={canvasRef}
        className="block bg-white"
        style={{ width: Math.round(slotWidth), height: slotH }}
        aria-label={`Page ${pageNum} of the PDF`}
      />
      <div ref={textHostRef} className={'viewer-text-layer' + (cursorMode === 'hand' ? ' viewer-text-layer-pan' : '')} aria-hidden="true" />
      {highlights.map((hl) => (
        <div
          key={hl.occ}
          className="absolute pointer-events-none"
          style={{
            left: `${hl.left}%`,
            top: `${hl.top}%`,
            width: `${hl.width}%`,
            height: `${hl.height}%`,
            background: hl.occ === activeOcc ? 'rgba(249, 115, 22, 0.55)' : 'rgba(250, 204, 21, 0.35)',
            outline: hl.occ === activeOcc ? '2px solid rgba(234, 88, 12, 0.95)' : 'none',
          }}
          aria-hidden="true"
        />
      ))}
      <span className="absolute top-1.5 left-1.5 rounded bg-black/55 px-1 py-px text-[9px] font-bold text-white tabular-nums leading-none" aria-hidden="true">
        {pageNum}
      </span>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfViewerClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNum, setPageNum] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1); // 1 = fit width
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);

  // Search state (PDFCraft "search as you type" parity)
  const [query, setQuery] = useState<string>('');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [matchPages, setMatchPages] = useState<number>(0);
  const [scanProgress, setScanProgress] = useState<{ scanned: number; total: number } | null>(null);
  const [activeMatch, setActiveMatch] = useState<number>(-1); // index into matches
  const [searchError, setSearchError] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  // PDFCraft viewer parity: view rotation, fit mode and reading colours.
  const [viewRotation, setViewRotation] = useState<number>(0); // 0 | 90 | 180 | 270 (clockwise)
  const [fitMode, setFitMode] = useState<'width' | 'page'>('width');
  const [readingMode, setReadingMode] = useState<ReadingMode>('off');
  const [readingOnlyBlack, setReadingOnlyBlack] = useState<boolean>(false);
  const [customText, setCustomText] = useState<string>('#000000');
  const [customBg, setCustomBg] = useState<string>('#ffffff');

  // ── Flagship viewer additions ──
  // Layout: single page (classic) / continuous vertical scroll / two-page spread.
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  // Pointer behavior: text selection (text layer active) vs hand/pan drag.
  const [cursorMode, setCursorMode] = useState<CursorMode>('select');
  // Search modifiers: match case (Aa) + whole word.
  const [matchCase, setMatchCase] = useState<boolean>(false);
  const [wholeWord, setWholeWord] = useState<boolean>(false);
  // Per-page dimensions in pt (drives placeholders, the size badge, spread layout).
  const [pageDims, setPageDims] = useState<Array<{ w: number; h: number }> | null>(null);
  // Document outline (table of contents) + left-rail tab.
  const [outline, setOutline] = useState<OutlineEntry[] | null>(null);
  const [outlineLoading, setOutlineLoading] = useState<boolean>(false);
  const [collapsedOutline, setCollapsedOutline] = useState<Set<string>>(new Set());
  const [leftTab, setLeftTab] = useState<'thumbs' | 'outline'>('thumbs');
  // Document properties (Info modal).
  const [docMeta, setDocMeta] = useState<{ version?: string; title?: string; author?: string; creator?: string; producer?: string } | null>(null);
  const [showInfo, setShowInfo] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  // CSS presentation fallback — when the Fullscreen API is refused (embedded
  // preview iframes without allowfullscreen), the button still enters a real,
  // working presentation state via fixed positioning.
  const [cssFullscreen, setCssFullscreen] = useState<boolean>(false);
  const isPresentation = isFullscreen || cssFullscreen;
  // Visible page slots in continuous/spread mode (IntersectionObserver virtualization).
  const [visiblePages, setVisiblePages] = useState<Set<number>>(new Set([1, 2]));

  // Thumbnails (right pane)
  const [thumbs, setThumbs] = useState<PageThumb[]>([]);
  // How many thumbnails have been rendered so far (lazy batches of THUMB_BATCH).
  const [thumbLimit, setThumbLimit] = useState<number>(0);
  const [isRenderingThumbs, setIsRenderingThumbs] = useState<boolean>(false);

  // Bumped every time a new document is parsed and cached — lets effects that
  // read docRef re-run even when the new file happens to have the same page
  // count as the old one.
  const [docVersion, setDocVersion] = useState<number>(0);
  // Bumped by the ResizeObserver when the page box changes width. A dedicated
  // counter (instead of re-setting the same page number) because React bails
  // out on identical state, which would silently skip the re-render.
  const [renderTick, setRenderTick] = useState<number>(0);
  // Live stage width — drives the virtualized slot sizing in continuous/spread.
  const [stageWidth, setStageWidth] = useState<number>(0);

  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const textLayerHostRef = useRef<HTMLDivElement | null>(null);
  const slotRefsRef = useRef<Map<number, HTMLElement>>(new Map());
  const continuousRafRef = useRef<number>(0);
  // The parsed PDF is cached once per file and reused for rendering, search
  // and thumbnails — a 1000-page document is parsed exactly once instead of
  // on every page flip / zoom change (this was the main lag + memory churn).
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const renderSeqRef = useRef<number>(0);
  // In-flight pdf.js render task — must be cancelled (and fully settled) before
  // a new render starts, otherwise two tasks write the same canvas and pdf.js
  // throws "Cannot use the same canvas during multiple render() operations".
  const renderTaskRef = useRef<RenderTask | null>(null);
  const scanSeqRef = useRef<number>(0);
  const thumbUrlsRef = useRef<string[]>([]);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Live per-page highlight overlay rects for the current page (`occ` ties
  // each rect to its scan occurrence so the active match can be marked).
  const [pageHighlights, setPageHighlights] = useState<Array<{ left: number; top: number; width: number; height: number; active: boolean; occ: number }>>([]);

  // Mobile settings drawer (same pattern as all other PDF tools)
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

  // ─── Destroy the cached document (frees pdf.js worker memory) ───
  const destroyDoc = useCallback(() => {
    const doc = docRef.current;
    docRef.current = null;
    if (doc) {
      try { void doc.destroy(); } catch { /* ignore */ }
    }
  }, []);

  const revokeThumbUrls = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    thumbUrlsRef.current = [];
  }, []);

  // ─── Load PDF: parse once, cache the document, reset state ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    // Tear down any previous document + thumbnails before starting.
    scanSeqRef.current += 1;
    renderSeqRef.current += 1;
    destroyDoc();
    revokeThumbUrls();
    setQuery('');
    setMatches([]);
    setMatchPages(0);
    setScanProgress(null);
    setActiveMatch(-1);
    setSearchError(null);
    setRenderError(null);
    setPageNum(1);
    setZoom(1);
    setViewRotation(0);
    setFitMode('width');
    setReadingMode('off');
    setThumbs([]);
    setThumbLimit(0);
    setPageHighlights([]);
    setViewMode('single');
    setCursorMode('select');
    setMatchCase(false);
    setWholeWord(false);
    setPageDims(null);
    setOutline(null);
    setOutlineLoading(false);
    setCollapsedOutline(new Set());
    setLeftTab('thumbs');
    setDocMeta(null);
    setShowInfo(false);
    setVisiblePages(new Set([1, 2]));
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await loadPdfjs();
      let buf: ArrayBuffer;
      try {
        buf = await file.arrayBuffer();
      } catch {
        setError('Not enough memory to open this PDF on this device. Try a smaller file.');
        setIsReading(false);
        return;
      }
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      docRef.current = pdf;
      setNumPages(pdf.numPages);
      setDocVersion((v) => v + 1);
      // Document properties for the Info modal (best-effort).
      try {
        const m = await pdf.getMetadata();
        const info = (m?.info ?? {}) as { PDFFormatVersion?: string; Title?: string; Author?: string; Creator?: string; Producer?: string };
        setDocMeta({
          version: info.PDFFormatVersion,
          title: info.Title || undefined,
          author: info.Author || undefined,
          creator: info.Creator || undefined,
          producer: info.Producer || undefined,
        });
      } catch { /* metadata is optional */ }
    } catch (err) {
      destroyDoc();
      const reason = err instanceof Error ? err.message : '';
      setError(reason
        ? `Could not read that PDF. (${reason})`
        : 'Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, [destroyDoc, revokeThumbUrls]);

  // ─── Render the current page (+ search highlight overlays) ───
  // Single-page mode only — continuous/spread use the virtualized PageSlot
  // renderer below. Keeping this pipeline untouched preserves the atomic
  // swap / cancel / canvas-cap behavior the viewer already ships with.
  useEffect(() => {
    if (!pdfFile || !numPages || viewMode !== 'single') return;
    const seq = ++renderSeqRef.current;
    let cancelled = false;
    (async () => {
      setIsRendering(true);
      try {
        const doc = docRef.current;
        const canvas = canvasRef.current;
        const box = pageBoxRef.current;
        if (!doc || !canvas || !box) return;
        // Settle any in-flight render before touching the canvas again.
        const prevTask = renderTaskRef.current;
        if (prevTask) {
          try { prevTask.cancel(); } catch { /* ignore */ }
          try { await prevTask.promise; } catch { /* expected when cancelled */ }
          if (cancelled || seq !== renderSeqRef.current) return;
        }
        renderTaskRef.current = null;
        const page = await doc.getPage(Math.min(Math.max(1, pageNum), doc.numPages));
        if (cancelled || seq !== renderSeqRef.current) return;

        const base = page.getViewport({ scale: 1 });
        const pageRot = ((page.rotate ?? 0) % 360 + 360) % 360;
        const totalRot = ((pageRot + viewRotation) % 360 + 360) % 360;

        // Fit the width (or the whole page) of the page box, times zoom, times devicePixelRatio for crispness.
        // Rotation swaps the page's on-screen width/height, so the fit math
        // uses the ROTATED dimensions — otherwise a 90°-rotated page in
        // fit-width mode overflows the viewer box.
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const boxW = Math.max(220, Math.min(box.clientWidth || 640, 900));
        const boxH = Math.max(220, box.clientHeight || 640);
        const rotW = totalRot === 90 || totalRot === 270 ? base.height : base.width;
        const rotH = totalRot === 90 || totalRot === 270 ? base.width : base.height;
        const fitScale = fitMode === 'page' ? Math.min(boxW / rotW, boxH / rotH) : boxW / rotW;
        const scale = fitScale * zoom * dpr;
        let viewport = page.getViewport({ scale, rotation: totalRot });
        // Crash-proofing: cap the total canvas area. Zooming to 300% with a
        // 2x screen must never allocate more pixels than a device GPU can
        // back (iOS Safari hard-caps canvas area at ~16.7 MP).
        const area = viewport.width * viewport.height;
        if (area > MAX_CANVAS_PIXELS) {
          viewport = page.getViewport({ scale: scale * Math.sqrt(MAX_CANVAS_PIXELS / area), rotation: totalRot });
        }
        // Render into an offscreen canvas first, then blit onto the visible
        // canvas in one atomic operation — the preview never flashes white or
        // shows a half-drawn page while a setting re-render is in flight.
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.floor(viewport.width));
        off.height = Math.max(1, Math.floor(viewport.height));
        const ctx = off.getContext('2d');
        if (!ctx || cancelled || seq !== renderSeqRef.current) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, off.width, off.height);
        const task = page.render({ canvasContext: ctx, viewport, canvas: off });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (cancelled || seq !== renderSeqRef.current) return;

        // Reading colours (PDFCraft reading.rs): remap solid text and line art
        // for readability. Display only — the file itself is never changed.
        if (readingMode !== 'off') {
          const preset = readingMode !== 'custom' ? READING_PRESETS[readingMode] : null;
          applyReadingColors(ctx, off.width, off.height, preset ? preset.text : customText, preset ? preset.background : customBg, readingOnlyBlack);
          if (cancelled || seq !== renderSeqRef.current) return;
        }

        // ── Atomic swap: show the finished page in one paint (no flash) ──
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.style.width = `${Math.round(off.width / dpr)}px`;
        canvas.style.height = `${Math.round(off.height / dpr)}px`;
        const vctx = canvas.getContext('2d');
        if (!vctx || cancelled || seq !== renderSeqRef.current) return;
        vctx.drawImage(off, 0, 0);

        // ── Text layer (Select Text cursor mode): real text selection over
        // the canvas. Built from pdf.js TextLayer — spans are positioned in
        // percentages, so they track the canvas exactly. Hand/pan mode skips
        // it entirely (pointer-events none) so drag-scroll owns the pointer.
        if (cursorMode === 'select' && totalRot === 0) {
          try {
            const pdfjsLib = await loadPdfjs();
            const host = textLayerHostRef.current;
            if (host && !cancelled && seq === renderSeqRef.current) {
              host.innerHTML = '';
              const cssScale = (off.width / dpr) / base.width;
              host.style.setProperty('--total-scale-factor', String(cssScale));
              const tc = await page.getTextContent();
              if (!cancelled && seq === renderSeqRef.current) {
                const textViewport = page.getViewport({ scale: cssScale, rotation: 0 });
                const tl = new pdfjsLib.TextLayer({ textContentSource: tc, container: host, viewport: textViewport });
                await tl.render();
                if (cancelled || seq !== renderSeqRef.current) host.innerHTML = '';
              }
            }
          } catch { /* text layer is best-effort — canvas rendering is unaffected */ }
        } else if (textLayerHostRef.current) {
          textLayerHostRef.current.innerHTML = '';
        }

        // ── Search highlight overlays for the current page (unrotated views;
        // rotated pages still search + jump — highlights are just not drawn).
        // Fix: occurrence-aligned with the document scan (same flatten + same
        // matcher), so the ACTIVE match marks exactly one rectangle and the
        // viewport can center on it. Active = bright orange, others soft yellow.
        const q = query.trim();
        const highlights: Array<{ left: number; top: number; width: number; height: number; active: boolean; occ: number }> = [];
        if (q && totalRot === 0) {
          const tc = await page.getTextContent();
          const flat = flattenPageText(tc.items);
          const occIdxs = findOccurrences(flat, q, matchCase, wholeWord);
          const ranges: Array<{ start: number; end: number; str: string; transform: number[]; width: number; height: number }> = [];
          let cursor = 0;
          for (const item of tc.items) {
            const it = item as { str?: string; hasEOL?: boolean; transform?: number[]; width?: number; height?: number };
            if (typeof it.str !== 'string' || !it.transform || it.width == null || it.height == null) continue;
            const len = it.str.length + (it.hasEOL ? 1 : 0);
            ranges.push({ start: cursor, end: cursor + it.str.length, str: it.str, transform: it.transform, width: it.width, height: it.height });
            cursor += len;
          }
          let occCounter = 0;
          for (const idx of occIdxs) {
            const occNo = occCounter++;
            const end = idx + q.length;
            const host = ranges.find((r) => idx >= r.start && end <= r.end);
            if (!host) continue; // match spans two items — counted, no rect
            const localIdx = idx - host.start;
            const fracStart = localIdx / host.str.length;
            const fracLen = Math.min(1 - fracStart, q.length / host.str.length);
            const x = host.transform[4] + fracStart * host.width;
            const w = Math.max(fracLen * host.width, 1);
            const h = Math.max(host.height * 1.15, 2);
            highlights.push({
              left: (x / base.width) * 100,
              top: ((base.height - (host.transform[5] + h)) / base.height) * 100,
              width: (w / base.width) * 100,
              height: (h / base.height) * 100,
              active: false,
              occ: occNo,
            });
            if (highlights.length > 400) break;
          }
        }
        if (!cancelled && seq === renderSeqRef.current) {
          setPageHighlights(highlights);
          setRenderError(null);
        }
        try { await doc.cleanup(); } catch { /* ignore */ }
      } catch (err) {
        // A cancelled render is expected on rapid page/zoom/rotate changes —
        // never surface it as a failure. Real failures get an explicit banner.
        const errName = (err as { name?: string })?.name ?? '';
        if (errName === 'RenderingCancelledException' || errName === 'AbortException') return;
        if (!cancelled && seq === renderSeqRef.current) {
          setRenderError('Page could not render — try another page.');
        }
      } finally {
        if (!cancelled && seq === renderSeqRef.current) setIsRendering(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile, numPages, docVersion, renderTick, pageNum, zoom, query, viewRotation, fitMode, readingMode, readingOnlyBlack, customText, customBg, cursorMode, matchCase, wholeWord, viewMode]);

  // Re-render on container resize (keeps fit-width correct + slot sizing fresh)
  useEffect(() => {
    if (!pdfFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    setStageWidth(box.clientWidth);
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setStageWidth(w);
        setRenderTick((t) => t + 1); // always changes — React cannot bail out
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [pdfFile]);

  // ─── Full-text search: scan every page live as the user types ───
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!pdfFile || !numPages) return;
    const q = query.trim();
    if (!q) {
      scanSeqRef.current += 1;
      setMatches([]);
      setMatchPages(0);
      setScanProgress(null);
      setActiveMatch(-1);
      setSearchError(null);
      return;
    }
    searchTimerRef.current = setTimeout(() => {
      const seq = ++scanSeqRef.current;
      const found: SearchMatch[] = [];
      const pagesHit = new Set<number>();
      const occCount = new Map<number, number>();
      setMatches([]);
      setMatchPages(0);
      setSearchError(null);
      setScanProgress({ scanned: 0, total: numPages });
      (async () => {
        try {
          const doc = docRef.current;
          if (!doc) return;
          for (let p = 1; p <= doc.numPages; p++) {
            if (seq !== scanSeqRef.current) return;
            const page = await doc.getPage(p);
            const tc = await page.getTextContent();
            const flat = flattenPageText(tc.items);
            const idxs = findOccurrences(flat, q, matchCase, wholeWord);
            for (const idx of idxs) {
              if (found.length >= MAX_MATCHES) break;
              const start = Math.max(0, idx - SNIPPET_PAD);
              const end = Math.min(flat.length, idx + q.length + SNIPPET_PAD);
              const snippet = `${start > 0 ? '…' : ''}${flat.slice(start, end).replace(/\s+/g, ' ').trim()}${end < flat.length ? '…' : ''}`;
              const occNo = occCount.get(p) ?? 0;
              occCount.set(p, occNo + 1);
              found.push({ page: p, snippet, occ: occNo });
              pagesHit.add(p);
            }
            try { await page.cleanup(); } catch { /* ignore */ }
            if (found.length >= MAX_MATCHES) break;
            if (p % 4 === 0 || p === doc.numPages) {
              if (seq === scanSeqRef.current) {
                setMatches([...found]);
                setMatchPages(pagesHit.size);
                setScanProgress({ scanned: p, total: doc.numPages });
              }
            }
          }
          try { await doc.cleanup(); } catch { /* ignore */ }
          if (seq === scanSeqRef.current) {
            setMatches(found);
            setMatchPages(pagesHit.size);
            setScanProgress({ scanned: doc.numPages, total: doc.numPages });
            if (found.length > 0) {
              setActiveMatch(0);
              setPageNum(found[0].page);
            }
          }
        } catch {
          // Surface real scan failures — never fail silently.
          if (seq === scanSeqRef.current) {
            setScanProgress(null);
            setSearchError('Search stopped early — PDF may be damaged.');
          }
        }
      })();
    }, 250);
  }, [query, pdfFile, numPages, docVersion, matchCase, wholeWord]);

  // ─── Thumbnails (lazy batches, same pattern as PDF Organizer) ───
  const renderMoreThumbs = useCallback(async () => {
    if (!pdfFile || isRenderingThumbs) return;
    const doc = docRef.current;
    if (!doc) return;
    const start = thumbLimit;
    const nextLimit = Math.min(start + THUMB_BATCH, numPages ?? 0);
    if (start >= nextLimit) return;
    setIsRenderingThumbs(true);
    try {
      const newThumbs: PageThumb[] = [];
      for (let i = start; i < nextLimit; i++) {
        try {
          const page = await doc.getPage(i + 1);
          const viewport = page.getViewport({ scale: 0.3 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
          if (blob) {
            const url = URL.createObjectURL(blob);
            thumbUrlsRef.current.push(url);
            newThumbs.push({ url, pageNum: i + 1 });
          }
          try { await page.cleanup(); } catch { /* ignore */ }
        } catch {
          // skip pages that fail to render
        }
      }
      try { await doc.cleanup(); } catch { /* ignore */ }
      setThumbs((prev) => [...prev, ...newThumbs]);
      setThumbLimit(nextLimit);
    } catch {
      // best-effort thumbnails
    } finally {
      setIsRenderingThumbs(false);
    }
  }, [pdfFile, numPages, thumbLimit, isRenderingThumbs]);

  // First thumbnail batch once a file is loaded (docVersion re-triggers when
  // a newly parsed document is cached, even if the page count is unchanged).
  useEffect(() => {
    if (docVersion === 0) return; // no document parsed yet
    if (pdfFile && numPages && thumbs.length === 0 && thumbLimit === 0) {
      void renderMoreThumbs();
    }
  }, [pdfFile, numPages, docVersion, thumbs.length, thumbLimit, renderMoreThumbs]);

  // ─── Navigation ───
  // Mode-aware: single mode flips the state (existing render pipeline);
  // continuous/spread scroll the virtualized slot into view and sync state.
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    const target = Math.min(Math.max(1, n), numPages);
    setPageNum(target);
    if (viewMode !== 'single') {
      const box = pageBoxRef.current;
      const slot = slotRefsRef.current.get(target);
      if (box && slot) {
        const top = slot.offsetTop - 8;
        box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }
  }, [numPages, viewMode]);

  const jumpToMatch = useCallback((idx: number) => {
    const m = matches[idx];
    if (!m) return;
    setActiveMatch(idx);
    goToPage(m.page);
  }, [matches, goToPage]);

  const stepMatch = useCallback((dir: 1 | -1) => {
    if (matches.length === 0) return;
    let next = activeMatch + dir;
    if (next < 0) next = matches.length - 1;
    if (next >= matches.length) next = 0;
    jumpToMatch(next);
  }, [matches, activeMatch, jumpToMatch]);

  // ─── Single mode: smoothly center the ACTIVE match in the stage ───
  const activeOcc = matches[activeMatch] && matches[activeMatch].page === pageNum ? matches[activeMatch].occ : -1;
  useEffect(() => {
    if (viewMode !== 'single') return;
    const m = matches[activeMatch];
    if (!m || m.page !== pageNum) return;
    const box = pageBoxRef.current;
    const canvas = canvasRef.current;
    const wrap = canvas?.parentElement;
    if (!box || !canvas || !wrap) return;
    const hl = pageHighlights.find((h) => h.occ === m.occ);
    const boxRect = box.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    const baseTop = wrapRect.top - boxRect.top + box.scrollTop;
    if (hl) {
      const rectTop = baseTop + (hl.top / 100) * canvas.offsetHeight;
      const rectMid = rectTop + (hl.height / 100) * canvas.offsetHeight / 2;
      box.scrollTo({ top: Math.max(0, rectMid - box.clientHeight / 2), behavior: 'smooth' });
    } else {
      // No rectangle for this occurrence (cross-item match) — center the page.
      const pageMid = baseTop + canvas.offsetHeight / 2;
      box.scrollTo({ top: Math.max(0, pageMid - box.clientHeight / 2), behavior: 'smooth' });
    }
  }, [activeMatch, pageNum, viewMode, pageHighlights, matches]);

  // ─── Page dimensions (badges + virtualized slot sizing) ───
  useEffect(() => {
    if (docVersion === 0 || !numPages) return;
    let cancelled = false;
    (async () => {
      const doc = docRef.current;
      if (!doc) return;
      const out: Array<{ w: number; h: number }> = [];
      for (let p = 1; p <= doc.numPages; p++) {
        try {
          const page = await doc.getPage(p);
          const vp = page.getViewport({ scale: 1 });
          out.push({ w: vp.width, h: vp.height });
          try { await page.cleanup(); } catch { /* ignore */ }
        } catch {
          out.push({ w: 612, h: 792 });
        }
        if (p % 25 === 0) await new Promise((r) => setTimeout(r, 0)); // yield between chunks
        if (cancelled) return;
      }
      if (!cancelled) setPageDims(out);
    })();
    return () => { cancelled = true; };
  }, [docVersion, numPages]);

  // ─── Document outline (Table of Contents) ───
  useEffect(() => {
    if (docVersion === 0) return;
    let cancelled = false;
    setOutlineLoading(true);
    setOutline(null);
    (async () => {
      const doc = docRef.current;
      if (!doc) return;
      try {
        const ol = await doc.getOutline();
        if (cancelled) return;
        if (!ol || ol.length === 0) { setOutline([]); return; }
        const flat: OutlineEntry[] = [];
        const resolvePage = async (dest: unknown): Promise<number | null> => {
          try {
            let d = dest;
            if (typeof d === 'string') d = await doc.getDestination(d);
            if (Array.isArray(d)) {
              const ref = d[0] as { num?: number } | number | null;
              if (ref && typeof ref === 'object' && typeof ref.num === 'number') return (await doc.getPageIndex(ref as unknown as { num: number })) + 1;
              if (typeof ref === 'number') return ref + 1;
            }
          } catch { /* unresolved destination → no jump target */ }
          return null;
        };
        const walk = async (items: Array<{ title?: string; dest?: unknown; items?: unknown[] }>, depth: number): Promise<void> => {
          for (const it of items) {
            if (cancelled || flat.length >= 600) return;
            const pageNo = await resolvePage(it.dest);
            if (cancelled) return;
            flat.push({ id: `o${flat.length}`, title: (it.title || 'Untitled').replace(/\s+/g, ' ').trim() || 'Untitled', page: pageNo, depth });
            if (it.items && it.items.length > 0 && depth < 5) await walk(it.items as Array<{ title?: string; dest?: unknown; items?: unknown[] }>, depth + 1);
          }
        };
        await walk(ol, 0);
        if (!cancelled) setOutline(flat);
      } catch {
        if (!cancelled) setOutline([]);
      } finally {
        if (!cancelled) setOutlineLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [docVersion]);

  // ─── Keyboard shortcuts ───
  // Ctrl/Cmd+F focus search · + / - zoom · ArrowLeft/Right page · R rotate ·
  // F11 fullscreen. Typing targets (inputs, contenteditable) are never stolen.
  const toggleFullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => { /* ignore */ });
      setCssFullscreen(false);
      return;
    }
    // Real Fullscreen API first; when the browser refuses (embedded iframes
    // without allowfullscreen), fall back to a CSS presentation overlay so
    // the button ALWAYS produces a working fullscreen state.
    if (el.requestFullscreen) {
      el.requestFullscreen().then(() => setCssFullscreen(false)).catch(() => setCssFullscreen(true));
    } else {
      setCssFullscreen(true);
    }
  }, []);
  useEffect(() => {
    if (!pdfFile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cssFullscreen) { setCssFullscreen(false); return; }
      if (e.key === 'Escape' && showInfo) { setShowInfo(false); return; }
      const t = e.target as HTMLElement | null;
      const typing = !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }
      if (typing) return;
      if (e.key === 'F11') { e.preventDefault(); toggleFullscreen(); return; }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100)); return; }
      if (e.key === '-') { e.preventDefault(); setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100)); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goToPage(pageNum - 1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); goToPage(pageNum + 1); return; }
      if (e.key.toLowerCase() === 'r') { setViewRotation((r) => (r + 90) % 360); return; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdfFile, goToPage, pageNum, toggleFullscreen, showInfo, cssFullscreen]);

  // Track native fullscreen state (Esc exits without our toggle running).
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // ─── Print (clean native print of the original file) ───
  const handlePrint = useCallback(() => {
    if (!pdfFile) return;
    const url = URL.createObjectURL(pdfFile);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.src = url;
    iframe.onload = () => {
      try { iframe.contentWindow?.focus(); iframe.contentWindow?.print(); } catch { /* ignore */ }
      setTimeout(() => { URL.revokeObjectURL(url); iframe.remove(); }, 60000);
    };
    document.body.appendChild(iframe);
  }, [pdfFile]);

  // ─── Continuous/spread: IntersectionObserver virtualization ───
  // Slots stay in the DOM (cheap placeholders sized from pageDims); only
  // slots within ±900px of the viewport mount a canvas. Leaving the buffer
  // tears the canvas down (canvas.width=0 + page.cleanup) — memory stays flat.
  useEffect(() => {
    if (viewMode === 'single' || !pdfFile || !numPages) return;
    const box = pageBoxRef.current;
    if (!box || typeof IntersectionObserver === 'undefined') {
      // Very old browsers: render a small window around the current page.
      const fallback = new Set<number>();
      for (let n = Math.max(1, pageNum - 1); n <= Math.min(numPages, pageNum + 1); n++) fallback.add(n);
      setVisiblePages(fallback);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setVisiblePages((prev) => {
          const next = new Set(prev);
          let changed = false;
          for (const e of entries) {
            const n = Number((e.target as HTMLElement).dataset.page);
            if (!n) continue;
            if (e.isIntersecting) { if (!next.has(n)) { next.add(n); changed = true; } }
            else if (next.has(n)) { next.delete(n); changed = true; }
          }
          return changed ? next : prev;
        });
      },
      { root: box, rootMargin: '900px 0px' },
    );
    for (const el of slotRefsRef.current.values()) io.observe(el);
    return () => io.disconnect();
  }, [viewMode, pdfFile, numPages, zoom, pageNum]);

  // ─── Continuous/spread: current-page tracking (numeric — zero layout reads) ──
  useEffect(() => {
    if (viewMode === 'single' || !pdfFile || !numPages || !pageDims) return;
    const box = pageBoxRef.current;
    if (!box) return;
    const firstSlot = slotRefsRef.current.get(1);
    const slotW = firstSlot?.getBoundingClientRect().width || 0;
    if (!slotW) return;
    const cols = viewMode === 'spread' ? 2 : 1;
    const GAP = 16;
    const PAD = 16; // matches the stage padding (p-4)
    const heights = pageDims.slice(0, numPages).map((d) => slotW * (d.h / Math.max(1, d.w)));
    const rowTops: number[] = [];
    const rowFirst: number[] = [];
    let acc = PAD;
    for (let i = 0; i < heights.length; i += cols) {
      rowTops.push(acc);
      rowFirst.push(i + 1);
      const rowH = Math.max(...heights.slice(i, i + cols));
      acc += rowH + GAP;
    }
    let lastPage = pageNum;
    const onScroll = () => {
      if (continuousRafRef.current) return;
      continuousRafRef.current = requestAnimationFrame(() => {
        continuousRafRef.current = 0;
        const mid = box.scrollTop + box.clientHeight / 2;
        let row = 0;
        for (let i = rowTops.length - 1; i >= 0; i--) {
          if (mid >= rowTops[i]) { row = i; break; }
        }
        const page = Math.min(numPages, rowFirst[row] ?? 1);
        if (page !== lastPage) { lastPage = page; setPageNum(page); }
      });
    };
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      box.removeEventListener('scroll', onScroll);
      if (continuousRafRef.current) cancelAnimationFrame(continuousRafRef.current);
    };
  }, [viewMode, pdfFile, numPages, pageDims, zoom, pageNum]);

  // Align the scroll position to the current page when entering a scrolled mode.
  // Deliberately NOT keyed on pageNum — user scrolling updates pageNum and must
  // never be fought back with a scroll jump.
  useEffect(() => {
    if (viewMode === 'single' || !pdfFile) return;
    const id = requestAnimationFrame(() => {
      const slot = slotRefsRef.current.get(pageNum);
      const box = pageBoxRef.current;
      if (slot && box) box.scrollTo({ top: Math.max(0, slot.offsetTop - 8) });
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- align only when the mode/document changes, never on scroll-driven page updates
  }, [viewMode, pdfFile, numPages]);

  // ─── Hand / pan tool: drag anywhere on the stage to scroll it ───
  const panStateRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const onStagePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (cursorMode !== 'hand' || e.button !== 0) return;
    const box = pageBoxRef.current;
    if (!box) return;
    panStateRef.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop };
    try { box.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  }, [cursorMode]);
  const onStagePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = panStateRef.current;
    const box = pageBoxRef.current;
    if (!st || !box) return;
    box.scrollLeft = st.left - (e.clientX - st.x);
    box.scrollTop = st.top - (e.clientY - st.y);
  }, []);
  const onStagePointerEnd = useCallback(() => {
    panStateRef.current = null;
  }, []);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    scanSeqRef.current += 1;
    renderSeqRef.current += 1;
    destroyDoc();
    revokeThumbUrls();
    setPdfFile(null);
    setNumPages(null);
    setPageNum(1);
    setZoom(1);
    setViewRotation(0);
    setFitMode('width');
    setReadingMode('off');
    setQuery('');
    setMatches([]);
    setMatchPages(0);
    setScanProgress(null);
    setActiveMatch(-1);
    setSearchError(null);
    setRenderError(null);
    setThumbs([]);
    setThumbLimit(0);
    setError(null);
    setIsRendering(false);
    setIsReading(false);
    setPageHighlights([]);
    setViewMode('single');
    setCursorMode('select');
    setMatchCase(false);
    setWholeWord(false);
    setPageDims(null);
    setOutline(null);
    setOutlineLoading(false);
    setCollapsedOutline(new Set());
    setLeftTab('thumbs');
    setDocMeta(null);
    setShowInfo(false);
    setVisiblePages(new Set([1, 2]));
    slotRefsRef.current.clear();
  }, [destroyDoc, revokeThumbUrls]);

  // ─── Download a copy of the original (viewer never modifies) ───
  const handleDownload = useCallback(() => {
    if (!pdfFile) return;
    const url = URL.createObjectURL(pdfFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = pdfFile.name || 'document.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, [pdfFile]);

  // ─── Desktop shortcut engine (opt-in handlers only) ───
  // Registered: Ctrl+S download · Ctrl+P print · PageUp/Down + Alt+Arrows page
  // turns · Home/End first/last page · Ctrl+= / Ctrl+- zoom · Ctrl+0 fit page
  // · Ctrl+1 fit width · Ctrl+Wheel stage zoom · Shift+Wheel horizontal pan ·
  // Space-hold hand pan · ? shortcuts modal. The viewer's own keydown block
  // below keeps its existing keys (F11, +, -, arrows, R, Ctrl+F, Esc) — the
  // engine skips any event that was already default-prevented, so nothing
  // double-fires.
  const prevCursorModeRef = useRef<CursorMode>('select');
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Viewer',
    handlers: {
      onSave: handleDownload,
      onPrint: handlePrint,
      onNextPage: () => goToPage(pageNum + 1),
      onPrevPage: () => goToPage(pageNum - 1),
      onFirstPage: () => goToPage(1),
      onLastPage: () => goToPage(numPages ?? 1),
      onZoomIn: () => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100)),
      onZoomOut: () => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100)),
      onZoomReset: () => { setZoom(1); setFitMode('width'); },
      onZoomFitWidth: () => { setFitMode('width'); setZoom(1); },
      onWheelZoom: (deltaY) => setZoom((z) => {
        const f = Math.exp(-deltaY * 0.0012);
        return Math.min(3, Math.max(0.5, Math.round(z * f * 100) / 100));
      }),
      onWheelHorizontalPan: (deltaY) => pageBoxRef.current?.scrollBy({ left: deltaY }),
      onSpaceHoldChange: (active) => {
        if (active) {
          prevCursorModeRef.current = cursorMode;
          setCursorMode('hand');
        } else {
          setCursorMode(prevCursorModeRef.current);
        }
      },
    },
    extraShortcuts: [
      { keys: 'F11', label: 'Presentation / fullscreen', group: 'View' },
      { keys: '+ / -', label: 'Zoom in / out', group: 'View' },
      { keys: '← / →', label: 'Previous / next page', group: 'Pages' },
      { keys: 'R', label: 'Rotate view 90° clockwise', group: 'Rotate' },
      { keys: 'Ctrl+F', label: 'Search in document', group: 'Edit' },
    ],
  });

  // File input + drag/drop + paste handlers
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void loadPdf(file);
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
            void loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      scanSeqRef.current += 1;
      renderSeqRef.current += 1;
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      const doc = docRef.current;
      docRef.current = null;
      if (doc) {
        try { void doc.destroy(); } catch { /* ignore */ }
      }
    };
  }, []);

  // Stable document proxy for the slot renderer (no non-null assertions).
  const stageDoc = docRef.current;

  // ─── Derived UI values (top bar, stage, slots, outline) ───
  const barBtn = (active: boolean) =>
    'inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ' +
    (active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground');

  const dimBadge = useMemo(() => {
    const d = pageDims?.[0];
    if (!d) return null;
    const wIn = d.w / 72;
    const hIn = d.h / 72;
    const name = paperSizeName(wIn, hIn);
    const size = `${wIn.toFixed(2)} × ${hIn.toFixed(2)} in`;
    return name ? `${name} / ${size}` : size;
  }, [pageDims]);

  // Adaptive stage backdrop: neutral gray normally, deep slate when a dark
  // reading preset (or a dark custom background) is active — kills the glare.
  const darkReading = readingMode === 'white-on-black'
    || readingMode === 'yellow-on-black'
    || readingMode === 'green-on-black'
    || (readingMode === 'custom' && (() => {
      const hex = customBg.replace('#', '');
      const num = parseInt(hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex, 16);
      if (Number.isNaN(num)) return false;
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.4;
    })());

  // Virtualized slot sizing: fit-width per column × zoom.
  const slotWidth = useMemo(() => {
    const base = Math.max(220, (stageWidth || 640) - 32); // stage padding p-4
    const cols = viewMode === 'spread' ? 2 : 1;
    const gap = 16;
    return Math.max(150, Math.min(1100, ((base - (cols - 1) * gap) / cols) * zoom));
  }, [stageWidth, viewMode, zoom]);

  const spreadRows = useMemo(() => {
    if (!numPages) return [] as number[][];
    const rows: number[][] = [];
    for (let n = 1; n <= numPages; n += 2) rows.push([n, n + 1 <= numPages ? n + 1 : 0]);
    return rows;
  }, [numPages]);

  const registerSlotRef = useCallback((n: number, el: HTMLElement | null) => {
    if (el) slotRefsRef.current.set(n, el);
    else slotRefsRef.current.delete(n);
  }, []);

  // Occurrence index of the ACTIVE match when it lives on page n.
  const slotActiveOcc = useCallback((n: number) => {
    const m = matches[activeMatch];
    return m && m.page === n ? m.occ : -1;
  }, [matches, activeMatch]);

  // Outline entries after collapse (hide deeper levels of collapsed nodes).
  const visibleOutline = useMemo(() => {
    if (!outline) return [];
    const out: OutlineEntry[] = [];
    let hideDepth: number | null = null;
    for (const e of outline) {
      if (hideDepth !== null) {
        if (e.depth > hideDepth) continue;
        hideDepth = null;
      }
      out.push(e);
      if (collapsedOutline.has(e.id)) hideDepth = e.depth;
    }
    return out;
  }, [outline, collapsedOutline]);

  const scanLabel = useMemo(() => {
    if (!scanProgress) return null;
    if (scanProgress.scanned >= scanProgress.total) {
      return `Searched all ${scanProgress.total} pages`;
    }
    return `Searching… ${scanProgress.scanned}/${scanProgress.total} pages`;
  }, [scanProgress]);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ── HERO (same pattern as all PDF tools) ── */}
        {!pdfFile && (
          <PdfToolHero
            icon={<BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Viewer"
            tagline="Read any PDF in your browser with search-as-you-type across every page. Zoom, flip page by page, jump through matches. 100% browser-based — your file never leaves your device."
          />
        )}

        {/* ── TOOL ── */}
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
                  ariaLabel="Upload a PDF to view: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  buttonLabel="Select a PDF to view"
                />
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-viewer/" />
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
                    /* ── pdf.js text layer (real text selection over the canvas) ── */
                    .viewer-text-layer { position: absolute; inset: 0; overflow: clip; line-height: 1; text-align: initial; letter-spacing: normal; word-spacing: normal; -webkit-text-size-adjust: none; text-size-adjust: none; forced-color-adjust: none; transform-origin: 0 0; caret-color: CanvasText; z-index: 2; color-scheme: only light; }
                    .viewer-text-layer :is(span, br) { color: transparent; position: absolute; white-space: pre; cursor: text; transform-origin: 0% 0%; -webkit-user-select: text; user-select: text; }
                    .viewer-text-layer .markedContent { display: contents; }
                    .viewer-text-layer span[role="img"] { -webkit-user-select: none; user-select: none; cursor: default; }
                    .viewer-text-layer ::selection { background: rgba(37, 99, 235, 0.28); color: transparent; }
                    .viewer-text-layer ::-moz-selection { background: rgba(37, 99, 235, 0.28); color: transparent; }
                    .viewer-text-layer-pan { pointer-events: none !important; }
                    .viewer-text-layer-pan :is(span, br) { cursor: inherit !important; }
                    /* ── Mobile-only settings drawer (PDF Viewer — desktop lg+ completely untouched) ── */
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
                  <PdfToolWorkspace
                    title="PDF Viewer"
                    icon={<BookOpen className="h-5 w-5" />}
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
                    leftPane={
                      <div
                        ref={stageRef}
                        className={'flex flex-col h-full w-full min-h-0' + (cssFullscreen ? ' fixed inset-0 z-[330] bg-background' : '')}
                      >
                        {/* ── Top action header bar (44px): identity + cursor mode +
                            view mode + quick actions ── */}
                        <div
                          role="toolbar"
                          aria-label="Document actions"
                          className="shrink-0 flex items-center gap-1 sm:gap-1.5 h-11 min-h-11 px-2 sm:px-3 border-b border-border/60 bg-background/95 dark:bg-card/95 backdrop-blur overflow-x-auto custom-scrollbar"
                        >
                          {/* Cursor mode: Select Text vs Hand / Pan */}
                          <div role="group" aria-label="Cursor mode" className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCursorMode('select')}
                              aria-pressed={cursorMode === 'select'}
                              title="Select Text — select and copy words on the page"
                              aria-label="Select text mode"
                              className={barBtn(cursorMode === 'select')}
                            >
                              <MousePointerClick className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCursorMode('hand')}
                              aria-pressed={cursorMode === 'hand'}
                              title="Hand / Pan Tool — drag anywhere to scroll the page"
                              aria-label="Hand pan mode"
                              className={barBtn(cursorMode === 'hand')}
                            >
                              <Move className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {/* View mode: Continuous / Single / Two-page spread */}
                          <div role="group" aria-label="View mode" className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setViewMode('continuous')}
                              aria-pressed={viewMode === 'continuous'}
                              title="Continuous Scroll — every page in one flowing column"
                              aria-label="Continuous scroll mode"
                              className={barBtn(viewMode === 'continuous')}
                            >
                              <ScrollText className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewMode('single')}
                              aria-pressed={viewMode === 'single'}
                              title="Single Page — one page at a time"
                              aria-label="Single page mode"
                              className={barBtn(viewMode === 'single')}
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewMode('spread')}
                              aria-pressed={viewMode === 'spread'}
                              title="Two-Page Spread (Book View)"
                              aria-label="Two-page spread mode"
                              className={barBtn(viewMode === 'spread')}
                            >
                              <Columns2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {/* Quick actions */}
                          <span className="ml-auto shrink-0" aria-hidden="true" />
                          {shortcuts.button}
                          <button
                            type="button"
                            onClick={toggleFullscreen}
                            title={isPresentation ? 'Exit presentation mode (Esc)' : 'Presentation / Fullscreen (F11)'}
                            aria-label={isPresentation ? 'Exit fullscreen' : 'Enter fullscreen'}
                            className={barBtn(false)}
                          >
                            {isPresentation ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={handlePrint}
                            title="Print PDF (Ctrl+P)"
                            aria-label="Print PDF"
                            className={barBtn(false)}
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleDownload}
                            title="Download original PDF (Ctrl+S)"
                            aria-label="Download original PDF"
                            className={barBtn(false)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowInfo(true)}
                            title="Document properties"
                            aria-label="Document properties"
                            className={barBtn(false)}
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {shortcuts.modal}

                        {/* ── Stage: single canvas OR virtualized page column ── */}
                        <div className="flex-1 min-h-0 overflow-hidden flex">
                          <div
                            ref={pageBoxRef}
                            className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center"
                            style={{
                              backgroundColor: darkReading ? '#0f172a' : '#e5e7eb',
                              cursor: cursorMode === 'hand' ? 'grab' : undefined,
                              touchAction: cursorMode === 'hand' ? 'none' : undefined,
                            }}
                            onPointerDown={onStagePointerDown}
                            onPointerMove={onStagePointerMove}
                            onPointerUp={onStagePointerEnd}
                            onPointerCancel={onStagePointerEnd}
                          >
                            {viewMode === 'single' ? (
                              <div className="relative shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                                <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                                {/* Real text selection layer (Select Text mode) */}
                                <div
                                  ref={textLayerHostRef}
                                  className={'viewer-text-layer' + (cursorMode === 'hand' ? ' viewer-text-layer-pan' : '')}
                                  aria-hidden="true"
                                />
                                {/* Search highlight overlays — active match orange,
                                    other matches soft yellow */}
                                {pageHighlights.map((hl) => (
                                  <div
                                    key={hl.occ}
                                    className="absolute pointer-events-none"
                                    style={{
                                      left: `${hl.left}%`,
                                      top: `${hl.top}%`,
                                      width: `${hl.width}%`,
                                      height: `${hl.height}%`,
                                      background: hl.occ === activeOcc ? 'rgba(249, 115, 22, 0.55)' : 'rgba(250, 204, 21, 0.35)',
                                      outline: hl.occ === activeOcc ? '2px solid rgba(234, 88, 12, 0.95)' : 'none',
                                    }}
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                            ) : pageDims && stageDoc ? (
                              <div className="w-full flex flex-col items-center" style={{ gap: 16 }}>
                                {viewMode === 'spread'
                                  ? spreadRows.map((row, ri) => (
                                      <div key={ri} className="flex items-start justify-center" style={{ gap: 16 }}>
                                        {row.map((n) => (n > 0 && n <= numPages ? (
                                          <PageSlot
                                            key={n}
                                            doc={stageDoc}
                                            pageNum={n}
                                            dims={pageDims[n - 1]}
                                            slotWidth={slotWidth}
                                            viewRotation={viewRotation}
                                            readingMode={readingMode}
                                            readingOnlyBlack={readingOnlyBlack}
                                            customText={customText}
                                            customBg={customBg}
                                            query={query}
                                            matchCase={matchCase}
                                            wholeWord={wholeWord}
                                            activeOcc={slotActiveOcc(n)}
                                            cursorMode={cursorMode}
                                            visible={visiblePages.has(n)}
                                            registerRef={registerSlotRef}
                                          />
                                        ) : null))}
                                      </div>
                                    ))
                                  : Array.from({ length: numPages }, (_, i) => i + 1).map((n) => (
                                      <PageSlot
                                        key={n}
                                        doc={stageDoc}
                                        pageNum={n}
                                        dims={pageDims[n - 1]}
                                        slotWidth={slotWidth}
                                        viewRotation={viewRotation}
                                        readingMode={readingMode}
                                        readingOnlyBlack={readingOnlyBlack}
                                        customText={customText}
                                        customBg={customBg}
                                        query={query}
                                        matchCase={matchCase}
                                        wholeWord={wholeWord}
                                        activeOcc={slotActiveOcc(n)}
                                        cursorMode={cursorMode}
                                        visible={visiblePages.has(n)}
                                        registerRef={registerSlotRef}
                                      />
                                    ))}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" /> Preparing pages…
                              </div>
                            )}
                          </div>
                          {/* ── Left/inner rail: Thumbnails | Outline tabs ── */}
                          {docRef.current && numPages != null && numPages > 1 ? (
                            <div className="hidden sm:flex shrink-0 flex-col w-[76px] lg:w-[84px] h-full max-h-[calc(100dvh-57px)] min-h-0 border-l border-border/60 bg-muted/30 dark:bg-slate-950/30">
                              <div className="flex shrink-0 border-b border-border/60" role="tablist" aria-label="Sidebar pages">
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={leftTab === 'thumbs'}
                                  onClick={() => setLeftTab('thumbs')}
                                  title="Page thumbnails"
                                  className={'flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold transition-colors ' + (leftTab === 'thumbs' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-muted/60')}
                                >
                                  <List className="h-3 w-3" /> Pages
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={leftTab === 'outline'}
                                  onClick={() => setLeftTab('outline')}
                                  title="Table of contents"
                                  className={'flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold transition-colors ' + (leftTab === 'outline' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-muted/60')}
                                >
                                  <ListTree className="h-3 w-3" /> Outline
                                </button>
                              </div>
                              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                                {leftTab === 'thumbs' ? (
                                  <PdfPageThumbRail
                                    pdfDoc={docRef.current}
                                    numPages={numPages}
                                    pageNum={pageNum}
                                    onSelect={goToPage}
                                    className="w-full border-l-0! bg-transparent! h-full! max-h-none!"
                                  />
                                ) : (
                                  <div role="tree" aria-label="Document outline" className="py-2">
                                    {outlineLoading ? (
                                      <div className="flex items-center justify-center gap-2 py-6 text-[11px] text-muted-foreground">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading outline…
                                      </div>
                                    ) : !outline || outline.length === 0 ? (
                                      <p className="px-2 py-6 text-[11px] text-muted-foreground leading-relaxed text-center">
                                        No outline available
                                      </p>
                                    ) : (
                                      visibleOutline.map((e) => {
                                        const hasKids = outline[outline.indexOf(e) + 1]?.depth === e.depth + 1;
                                        const collapsed = collapsedOutline.has(e.id);
                                        return (
                                          <div key={e.id} className="flex items-center" style={{ paddingLeft: 4 + e.depth * 8 }}>
                                            {hasKids ? (
                                              <button
                                                type="button"
                                                onClick={() => setCollapsedOutline((prev) => {
                                                  const next = new Set(prev);
                                                  if (next.has(e.id)) next.delete(e.id); else next.add(e.id);
                                                  return next;
                                                })}
                                                aria-label={collapsed ? `Expand ${e.title}` : `Collapse ${e.title}`}
                                                aria-expanded={!collapsed}
                                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted/60"
                                              >
                                                <ChevronDown className={'h-3 w-3 transition-transform ' + (collapsed ? '-rotate-90' : '')} />
                                              </button>
                                            ) : (
                                              <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => e.page != null && goToPage(e.page)}
                                              disabled={e.page == null}
                                              className={'flex-1 min-w-0 text-left py-1 pr-1.5 text-[10px] leading-snug truncate transition-colors ' + (e.page === pageNum ? 'font-bold text-primary' : 'text-foreground hover:text-primary disabled:opacity-50 disabled:pointer-events-none')}
                                              title={e.title}
                                            >
                                              {e.title}
                                              {e.page != null && <span className="ml-1 text-[9px] font-semibold text-muted-foreground tabular-nums">{e.page}</span>}
                                            </button>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ── 1 · SEARCH (first setting, unchanged position) ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pdf-viewer-search" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Search in document
                          </label>
                          <Input
                            id="pdf-viewer-search"
                            ref={searchInputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                stepMatch(e.shiftKey ? -1 : 1);
                              }
                            }}
                            placeholder="Type to search every page…"
                            className="text-sm h-10"
                            autoComplete="off"
                            spellCheck={false}
                          />
                          {query.trim() && (
                            <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                              {/* Live Match Navigator counter: active position of N */}
                              <span className="text-xs font-bold text-foreground tabular-nums" aria-live="polite">
                                {matches.length > 0
                                  ? `${Math.max(1, activeMatch + 1)} of ${matches.length}`
                                  : scanProgress && scanProgress.scanned < scanProgress.total
                                    ? 'Searching…'
                                    : 'No matches'}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setMatchCase((v) => !v)}
                                  aria-pressed={matchCase}
                                  title="Match case"
                                  aria-label="Match case"
                                  className={'inline-flex items-center justify-center h-7 w-7 rounded-md border text-[11px] font-bold transition-colors ' + (matchCase ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted')}
                                >
                                  Aa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setWholeWord((v) => !v)}
                                  aria-pressed={wholeWord}
                                  title="Whole word"
                                  aria-label="Whole word"
                                  className={'inline-flex items-center justify-center h-7 px-1.5 rounded-md border text-[10px] font-bold transition-colors ' + (wholeWord ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted')}
                                >
                                  ab|
                                </button>
                                <button
                                  type="button"
                                  onClick={() => stepMatch(-1)}
                                  disabled={matches.length === 0}
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                  aria-label="Previous match (Shift+Enter)"
                                  title="Previous match (Shift+Enter)"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => stepMatch(1)}
                                  disabled={matches.length === 0}
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                  aria-label="Next match (Enter)"
                                  title="Next match (Enter)"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" />
                                </button>
                              </span>
                            </div>
                          )}
                          {scanLabel && query.trim() && (
                            <p className="mt-1 text-[10px] text-muted-foreground tabular-nums">
                              {scanLabel}{matches.length > 0 && matchPages > 0 ? ` · ${matchPages} page${matchPages === 1 ? '' : 's'}` : ''}
                            </p>
                          )}
                          {searchError && (
                            <p className="mt-1 text-[10px] text-red-600 dark:text-red-400">{searchError}</p>
                          )}
                        </div>

                        {/* ── MATCH RESULTS LIST (tied to search) ── */}
                        {query.trim() && (
                          <div className="border-b border-border/70 py-3 px-3 -mx-1">
                            <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">
                              Matches ({matches.length}{matches.length >= MAX_MATCHES ? '+, capped' : ''})
                            </p>
                            {matches.length === 0 ? (
                              <p className="text-[11px] text-muted-foreground leading-snug">
                                {scanProgress && scanProgress.scanned < scanProgress.total
                                  ? 'Searching pages…'
                                  : searchError
                                    ? 'Search could not finish on this file.'
                                    : 'No matches — scanned PDFs cannot be searched.'}
                              </p>
                            ) : (
                              <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                                {matches.map((m, idx) => (
                                  <li key={`${m.page}-${idx}`}>
                                    <button
                                      type="button"
                                      onClick={() => jumpToMatch(idx)}
                                      className={`w-full text-left rounded-md border px-2 py-1.5 transition-colors ${idx === activeMatch ? 'border-primary bg-primary/10' : 'border-border/40 hover:bg-muted/40'}`}
                                      aria-label={`Jump to match ${idx + 1} on page ${m.page}`}
                                    >
                                      <span className="block text-[10px] font-bold text-primary tabular-nums mb-0.5">Page {m.page}</span>
                                      <span className="block text-[10px] text-muted-foreground leading-snug truncate">{m.snippet}</span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {/* ── 2 · PAGE (change page) ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                            Page
                          </p>
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => goToPage(pageNum - 1)}
                              disabled={pageNum <= 1}
                              className="inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Previous page"
                            >
                              ← Prev
                            </button>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
                              <input
                                type="number"
                                min={1}
                                max={numPages ?? 1}
                                value={pageNum}
                                onChange={(e) => goToPage(parseInt(e.target.value, 10) || 1)}
                                className="w-14 h-8 rounded-md border border-border bg-background px-1.5 text-center text-xs text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-primary"
                                aria-label="Go to page number"
                              />
                              of {numPages ?? '—'}
                            </span>
                            <button
                              type="button"
                              onClick={() => goToPage(pageNum + 1)}
                              disabled={numPages == null || pageNum >= numPages}
                              className="inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Next page"
                            >
                              Next →
                            </button>
                            <span
                              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
                              style={{ visibility: isRendering ? 'visible' : 'hidden' }}
                              aria-hidden={!isRendering}
                            >
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          </div>
                          {renderError && (
                            <p className="mt-1 text-[10px] text-red-600 dark:text-red-400">{renderError}</p>
                          )}
                        </div>

                        {/* ── 3 · ZOOM (page small / big) ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                            Zoom
                          </p>
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
                              disabled={zoom <= 0.5}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Zoom out"
                            >
                              <ZoomOut className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs font-semibold text-foreground tabular-nums min-w-10 text-center">{Math.round(zoom * 100)}%</span>
                            <button
                              type="button"
                              onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100))}
                              disabled={zoom >= 3}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              aria-label="Zoom in"
                            >
                              <ZoomIn className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { setZoom(1); setFitMode('width'); }}
                              className={`inline-flex items-center rounded-md border px-2 py-1.5 text-[10px] font-semibold transition-colors ${fitMode === 'width' ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground hover:bg-muted'}`}
                              aria-label="Fit page width"
                              aria-pressed={fitMode === 'width'}
                            >
                              Fit
                            </button>
                            <button
                              type="button"
                              onClick={() => { setZoom(1); setFitMode('page'); }}
                              className={`inline-flex items-center rounded-md border px-2 py-1.5 text-[10px] font-semibold transition-colors ${fitMode === 'page' ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground hover:bg-muted'}`}
                              aria-label="Fit whole page"
                              aria-pressed={fitMode === 'page'}
                            >
                              Page
                            </button>
                          </div>
                        </div>

                        {/* ── 4 · ROTATE (view only — the file is never changed) ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                            Rotate
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewRotation((r) => ((r + 270) % 360))}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted transition-colors"
                              aria-label="Rotate view counter-clockwise"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewRotation((r) => ((r + 90) % 360))}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted transition-colors"
                              aria-label="Rotate view clockwise"
                            >
                              <RotateCw className="h-3.5 w-3.5" />
                            </button>
                            <span
                              className="text-[10px] font-semibold text-muted-foreground tabular-nums"
                              style={{ visibility: viewRotation !== 0 ? 'visible' : 'hidden', minWidth: 28 }}
                              aria-label="Current view rotation"
                              aria-hidden={viewRotation === 0}
                            >
                              {viewRotation}°
                            </span>
                          </div>
                        </div>

                        {/* ── 5 · READING COLORS (PDFCraft "Replace Document Colors") ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pdf-viewer-reading" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                            <Contrast className="inline h-3 w-3 mr-1 -mt-0.5" aria-hidden="true" />
                            Reading colors
                          </label>
                          <select
                            id="pdf-viewer-reading"
                            value={readingMode}
                            onChange={(e) => setReadingMode(e.target.value as ReadingMode)}
                            className="w-full h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
                            aria-label="Reading colors mode"
                          >
                            <option value="off">Off (original colors)</option>
                            <option value="black-on-white">Black on white</option>
                            <option value="white-on-black">White on black</option>
                            <option value="yellow-on-black">Yellow on black</option>
                            <option value="green-on-black">Green on black</option>
                            <option value="custom">Custom colors</option>
                          </select>
                          {readingMode === 'custom' && (
                            <div className="mt-2 flex items-center gap-3 flex-wrap">
                              <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                Text
                                <input type="color" value={customText} onChange={(e) => setCustomText(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-border bg-background p-0.5" aria-label="Custom text color" />
                              </label>
                              <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                Background
                                <input type="color" value={customBg} onChange={(e) => setCustomBg(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-border bg-background p-0.5" aria-label="Custom background color" />
                              </label>
                              <button
                                type="button"
                                onClick={() => { setCustomText('#000000'); setCustomBg('#ffffff'); }}
                                className="text-[10px] font-bold text-primary underline underline-offset-2 hover:opacity-80"
                                aria-label="Reset custom colors to black on white"
                              >
                                Reset
                              </button>
                            </div>
                          )}
                          {readingMode !== 'off' && (
                            <label className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground cursor-pointer w-fit">
                              <input
                                type="checkbox"
                                checked={readingOnlyBlack}
                                onChange={(e) => setReadingOnlyBlack(e.target.checked)}
                                className="h-3 w-3"
                                aria-label="Only remap near-black text"
                              />
                              Only remap near-black text
                            </label>
                          )}
                          <p className="mt-1 text-[10px] text-muted-foreground leading-snug">Display only — your file is never modified.</p>
                        </div>

                        {/* ── 6 · PAGE THUMBNAILS (tap to jump) ── */}
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-[10px] font-bold text-foreground uppercase tracking-wider">
                              Pages ({thumbs.length}{numPages && numPages > thumbs.length ? ` of ${numPages}` : ''})
                            </p>
                            {numPages != null && numPages > thumbLimit && (
                              <button
                                type="button"
                                onClick={() => void renderMoreThumbs()}
                                disabled={isRenderingThumbs}
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:opacity-80 transition-opacity disabled:opacity-50"
                              >
                                {isRenderingThumbs ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />}
                                Render more
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
                            {thumbs.map((t) => (
                              <button
                                key={t.pageNum}
                                type="button"
                                onClick={() => goToPage(t.pageNum)}
                                aria-label={`Go to page ${t.pageNum}`}
                                aria-current={t.pageNum === pageNum}
                                className={`relative rounded-md overflow-hidden border-2 transition-all ${t.pageNum === pageNum ? 'border-primary ring-1 ring-primary/40' : 'border-border/40 hover:border-border'}`}
                              >
                                <img src={t.url} alt={`Page ${t.pageNum}`} className="w-full aspect-[3/4] object-cover bg-white" draggable={false} />
                                <span className={`absolute bottom-0.5 left-0.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded text-[9px] font-bold tabular-nums ${t.pageNum === pageNum ? 'bg-primary text-primary-foreground' : 'bg-black/60 text-white'}`}>
                                  {t.pageNum}
                                </span>
                              </button>
                            ))}
                            {thumbs.length === 0 && (
                              <div className="col-span-3 flex items-center justify-center py-6 text-muted-foreground">
                                <div className="flex items-center gap-2 text-xs">
                                  <Loader2 className="h-4 w-4 animate-spin" /> Rendering thumbnails…
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel="Download a copy"
                    onAction={handleDownload}
                    actionHint="Saves the original file, untouched."
                  />
                  {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
                  {pdfFile && (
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
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                        Settings
                      </button>
                    </>
                  )}
                  {/* ── Document Properties modal ── */}
                  {showInfo && (
                    <div
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Document properties"
                      onClick={(e) => { if (e.target === e.currentTarget) setShowInfo(false); }}
                    >
                      <div className="w-full max-w-sm rounded-xl border border-border bg-card shadow-xl">
                        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                          <p className="text-sm font-bold text-foreground">Document properties</p>
                          <button
                            type="button"
                            onClick={() => setShowInfo(false)}
                            aria-label="Close document properties"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <dl className="px-4 py-3 space-y-1.5 text-xs">
                          {[
                            ['File name', pdfFile?.name ?? '—'],
                            ['File size', pdfFile ? formatFileSize(pdfFile.size) : '—'],
                            ['Pages', numPages != null ? String(numPages) : '—'],
                            ['Page size', dimBadge ?? '—'],
                            ['PDF version', docMeta?.version ?? '—'],
                            ['Title', docMeta?.title ?? '—'],
                            ['Author', docMeta?.author ?? '—'],
                            ['Creator', docMeta?.creator ?? '—'],
                            ['Producer', docMeta?.producer ?? '—'],
                          ].map(([k, v]) => (
                            <div key={k} className="flex items-start justify-between gap-4">
                              <dt className="shrink-0 font-semibold text-muted-foreground">{k}</dt>
                              <dd className="min-w-0 break-words text-right text-foreground tabular-nums">{v}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            {error && !pdfFile && !isReading && (
              <div className="max-w-2xl mx-auto mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
          </div>
        </section>

        {/* ── Below-fold marketing sections (same pattern as all PDF tools) ── */}
        {!pdfFile && (
          <>
            {/* SECTION: FEATURES — unified ToolLanding kit */}
            <FeatureList title="Why use the QREndless PDF Viewer?" features={FEATURE_CARDS} band="light" />

            {/* SECTION: USE CASES — unified ToolLanding kit */}
            <UseCaseList title="Who uses an online PDF viewer?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

            {/* SECTION: HOW IT WORKS — unified ToolLanding kit */}
            <HowItWorksSteps title="How to view a PDF online" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            {/* SECTION: FAQ — unified ToolLanding kit */}
            {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
            <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-viewer/']} />

            <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

            <RelatedPdfTools currentHref="/pdf-viewer/" />
            <PremiumFooter />
          </>
        )}
      </div>
    </ContentPageShell>
  );
}
