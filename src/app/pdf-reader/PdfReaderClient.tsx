'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  BookOpen, Loader2, ArrowRight, MousePointerClick,
  FileText, Eye, Smartphone, ArrowLeft,
  ZoomIn, ZoomOut, Play, Pause, ListTree, Columns2, ScrollText, Sun,
  Maximize2, Minimize2, Download,
  Type as TypeIcon,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  { icon: BookOpen, title: 'Book-Style Spread', desc: 'Two-page view lays your PDF out like an open book — perfect for novels, magazines, and print layouts. Single page and continuous scroll are one tap away.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Sun, title: 'Easy-on-the-Eyes Themes', desc: 'Light, Sepia, Dark, and Night themes. Sepia adds a warm paper tone for long sessions; Night inverts white paper into a dark page for reading in bed.', color: 'from-amber-600 to-amber-500' },
  { icon: ListTree, title: 'Table of Contents', desc: 'Open the outline panel and jump straight to any chapter. The reader reads the bookmarks saved inside your PDF and builds a clickable tree.', color: 'from-teal-600 to-teal-500' },
  { icon: Play, title: 'Hands-Free Auto-Scroll', desc: 'Press play and the document scrolls itself at the speed you pick — no clicking, no wheel. Follow recipes and long reports with your hands free.', color: 'from-primary to-primary' },
];

const USE_CASES = [
  { icon: BookOpen, name: 'Read Books & eBooks', desc: 'Open novel-length PDFs in book spread with sepia tone. The reading feels like paper, not like staring at a screen.' },
  { icon: ScrollText, name: 'Long Reports', desc: 'Scroll a 100-page report continuously, watch the progress bar fill, and jump back to a chapter from the outline any time.' },
  { icon: FileText, name: 'Cookbooks & Recipes', desc: 'Turn on auto-scroll at slow speed and follow the recipe step by step without touching the screen with doughy hands.' },
  { icon: Smartphone, name: 'Read in Bed', desc: 'Switch to the Night theme at night — white paper turns dark so the screen stops blasting your eyes in a dark room.' },
  { icon: Eye, name: 'Proof Print Layouts', desc: 'Designers open print PDFs in book spread to check how facing pages look next to each other before sending to print.' },
  { icon: TypeIcon, name: 'Study Sessions', desc: 'Zoom into diagrams, keep your place with the progress bar, and move chapter to chapter with the outline tree.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Open Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The reader loads it instantly in your browser. Your file stays on your device.' },
  { icon: BookOpen, title: '2. Pick Your Reading Style', desc: 'Choose continuous scroll, single page, or book spread. Pick a theme, zoom to comfort, and open the outline to jump between chapters.' },
  { icon: Play, title: '3. Read Your Way', desc: 'Scroll by hand, or press play for auto-scroll and read hands-free. Watch the progress bar track how far you have read. Print any time.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF reader free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Read one PDF or a hundred — same free price forever.' },
  { q: 'How is the PDF Reader different from the PDF Viewer?', a: 'Both open PDFs in your browser, but they are built for different jobs. The Viewer is built for finding things: search as you type, match highlights, thumbnails. The Reader is built for long reading sessions: a book-style two-page spread, sepia and night themes that are easy on the eyes, a table of contents panel, hands-free auto-scroll, and a reading progress bar. Pick the Viewer to hunt for a clause, and the Reader to actually read a book or a long report.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All rendering happens inside your browser using pdf.js — the same engine Firefox uses. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What reading modes are there?', a: 'Three. Continuous scroll flows pages one after another like a website — best for reports and articles. Single page shows one page at a time with arrows — best for forms and slides. Book spread shows two pages side by side like an open book — best for books, magazines, and print layouts. All modes support zoom.' },
  { q: 'What do the reading themes do?', a: 'Themes tint the reading area so long sessions feel easier on the eyes. Light is the normal white page. Sepia adds a warm paper tone that many readers find relaxing. Dark uses a dark background around the pages. Night inverts the page colors so white paper becomes dark — handy for reading in bed without a bright screen.' },
  { q: 'How does auto-scroll work?', a: 'Click the play button and the reader scrolls your PDF smoothly at the speed you pick — no clicking, no scrolling wheel. Move the speed slider to go faster or slower, and click pause (or press the space bar) any time. It is made for hands-free reading of long documents and cookbooks you follow step by step.' },
  { q: 'Why is the table of contents empty for my PDF?', a: 'The outline panel reads the bookmarks the author saved inside the PDF. If the PDF was never given bookmarks — common with scans and quick exports — there is nothing to show, so the panel says no table of contents. You can still read everything and move page by page.' },
  { q: 'Can I print from the PDF reader?', a: 'Yes. Click the Print PDF button and the tool opens your browser print dialog with the original document loaded. Nothing is changed or re-rendered — your printer receives the exact PDF you opened.' },
];

// ─── Types & helpers ─────────────────────────────────────────────────────────
type ReadingMode = 'scroll' | 'single' | 'spread';
type ReadingTheme = 'light' | 'warm' | 'sepia' | 'mint' | 'dark' | 'night' | 'nord' | 'contrast';

interface OutlineEntry {
  title: string;
  page: number | null;
  depth: number;
}

const MAX_OUTLINE_ITEMS = 500;

const THEME_META: { id: ReadingTheme; label: string; swatch: string; desc: string }[] = [
  { id: 'light', label: 'Light', swatch: 'bg-white border-border', desc: 'Normal white paper' },
  { id: 'warm', label: 'Warm', swatch: 'bg-[#f7f0e1] border-[#e2d5b8]', desc: 'Soft cream, gentle on the eyes' },
  { id: 'sepia', label: 'Sepia', swatch: 'bg-[#f4ecd8] border-[#d9c9a3]', desc: 'Warm paper tone' },
  { id: 'mint', label: 'Mint', swatch: 'bg-[#eef4ea] border-[#c8d8bd]', desc: 'Calm green study tint' },
  { id: 'dark', label: 'Dark', swatch: 'bg-slate-800 border-slate-600', desc: 'Dimmed page for dark rooms' },
  { id: 'night', label: 'Night', swatch: 'bg-[#101418] border-slate-700', desc: 'Inverted dark page' },
  { id: 'nord', label: 'Nord', swatch: 'bg-[#2e3440] border-[#4c566a]', desc: 'Cool blue-dark page' },
  { id: 'contrast', label: 'Contrast+', swatch: 'bg-white border-black', desc: 'Maximum text contrast' },
];

// Adaptive outer backdrop — the surface AROUND the pages matches the active
// reading theme (transition: background-color 200ms ease) so dark and warm
// themes have zero eye strain and no harsh blue glare. Page tinting itself
// still comes from the canvas filter for warm/sepia/mint.
// Light = the SAME rendered colour the other PDF tools' preview stage uses
// (bg-muted/20 stage composited over the bg-muted/30 workspace ≈ 44% muted),
// expressed as a color-mix so it also adapts to dark site mode like they do.
const THEME_SURFACE: Record<ReadingTheme, string> = {
  light: 'color-mix(in oklab, var(--muted) 44%, transparent)',
  warm: '#ede6d6',
  sepia: '#e8dec8',
  mint: '#dcebe2',
  dark: '#111827',
  night: '#090d16',
  nord: '#242933',
  contrast: '#000000',
};

// ─── Per-document resume state (keyed by filename + size) ────────────────────
type SavedDocState = {
  page: number;
  scrollTop: number;
  mode: ReadingMode;
  theme: ReadingTheme;
  autoSpeed: number;
  zoom: number;
};
const docResumeKey = (f: File): string => `pdf-reader-doc-v1:${f.name}:${f.size}`;

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfReaderClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  // Reading surface state
  const [mode, setMode] = useState<ReadingMode>('scroll');
  const [theme, setTheme] = useState<ReadingTheme>('light');
  const [zoom, setZoom] = useState<number>(1); // multiplier over fit-width scale
  const [fitScale, setFitScale] = useState<number>(1); // px per pt for fit width
  const [progress, setProgress] = useState<number>(0);
  const [singlePage, setSinglePage] = useState<number>(1); // 1-based, single + spread modes
  const [outline, setOutline] = useState<OutlineEntry[] | null>(null);
  const [outlineOpen, setOutlineOpen] = useState<boolean>(true);
  const [autoPlaying, setAutoPlaying] = useState<boolean>(false);
  const [autoSpeed, setAutoSpeed] = useState<number>(4); // 0.1 (ultra slow) .. 20 (fast); px/sec = autoSpeed * 3
  const [renderTick, setRenderTick] = useState<number>(0); // forces re-render of visible pages
  const [curScrollPage, setCurScrollPage] = useState<number>(1);
  const [chipEditing, setChipEditing] = useState<boolean>(false);
  const [chipPage, setChipPage] = useState<string>('1');
  const [jumpInput, setJumpInput] = useState<string>('1');
  const jumpInputRef = useRef<HTMLInputElement | null>(null);
  // Keep the sidebar "Jump to page" input in sync while the reader scrolls —
  // unless the user is actively typing in it.
  useEffect(() => {
    if (document.activeElement !== jumpInputRef.current) setJumpInput(String(curScrollPage));
  }, [curScrollPage]);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTaskRef = useRef<any>(null);
  const baseWHRef = useRef<{ w: number; h: number }>({ w: 612, h: 792 });
  const pageSizesRef = useRef<Record<number, { w: number; h: number }>>({});
  const renderedRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const renderTaskRef = useRef<Map<number, { cancel: () => void }>>(new Map());
  const rafScrollRef = useRef<number | null>(null);
  const autoRafRef = useRef<number | null>(null);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);
  const fileBlobRef = useRef<Blob | null>(null);
  const slotWrapRef = useRef<HTMLDivElement | null>(null);
  const singleCanvasWrapRef = useRef<HTMLDivElement | null>(null);
  const spreadCanvasWrapRef = useRef<HTMLDivElement | null>(null);
  const settingsOpenRef = useRef<boolean>(false);
  const pendingRestoreRef = useRef<SavedDocState | null>(null);

  // Mobile settings drawer (same pattern as other PDF tools)
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { settingsOpenRef.current = settingsOpen; }, [settingsOpen]);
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

  // Auto-close the mobile settings drawer when leaving the file state
  useEffect(() => {
    if (!pdfFile) setSettingsOpen(false);
  }, [pdfFile]);

  // ─── Persisted reading preferences (theme / mode / zoom / auto-scroll speed) ───
  useEffect(() => {
    try {
      const raw = localStorage.getItem('pdf-reader-prefs-v1');
      if (!raw) return;
      const p = JSON.parse(raw) as { theme?: string; zoom?: number; autoSpeed?: number };
      if (p.theme && THEME_META.some((t) => t.id === p.theme)) setTheme(p.theme as ReadingTheme);
      if (typeof p.zoom === 'number' && p.zoom >= 0.5 && p.zoom <= 3) setZoom(p.zoom);
      if (typeof p.autoSpeed === 'number' && p.autoSpeed >= 0.1 && p.autoSpeed <= 20) setAutoSpeed(p.autoSpeed);
    } catch { /* corrupted prefs — start fresh */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem('pdf-reader-prefs-v1', JSON.stringify({ theme, zoom, autoSpeed })); } catch { /* ignore */ }
  }, [theme, zoom, autoSpeed]);

  // ─── Fullscreen (distraction-free) reading mode ───
  const readerPaneRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [cssFocus, setCssFocus] = useState<boolean>(false);
  const isFocusActive = isFullscreen || cssFocus;
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    const el = readerPaneRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => { /* ignore */ });
      setCssFocus(false);
      return;
    }
    // Real Fullscreen API first; if the browser refuses (embedded preview
    // iframes without allowfullscreen), fall back to a CSS focus overlay so
    // the Focus button ALWAYS produces a working distraction-free state.
    if (el.requestFullscreen) {
      el.requestFullscreen().then(() => setCssFocus(false)).catch(() => setCssFocus(true));
    } else {
      setCssFocus(true);
    }
  }, []);

  // ─── Global cleanup on unmount ───
  useEffect(() => {
    return () => {
      destroyAllPages();
      if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
      pdfDocRef.current = null;
      if (autoRafRef.current) cancelAnimationFrame(autoRafRef.current);
      if (printFrameRef.current) { try { printFrameRef.current.remove(); } catch { /* ignore */ } }
    };
  }, []);

  function destroyAllPages() {
    renderedRef.current.forEach((canvas) => { try { canvas.remove(); } catch { /* ignore */ } });
    renderedRef.current.clear();
    renderTaskRef.current.forEach((t) => { try { t.cancel(); } catch { /* ignore */ } });
    renderTaskRef.current.clear();
  }

  // ─── File load ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) { setError(sizeErr); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { setError('Please pick a PDF file (.pdf).'); return; }
    setError(null);
    setIsReading(true);
    // reset previous
    destroyAllPages();
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    setOutline(null);
    setProgress(0);
    setSinglePage(1);
    setAutoPlaying(false);
    setZoom(1);
    setMode('scroll');
    setJumpInput('1');
    setCurScrollPage(1);
    setChipEditing(false);
    pendingRestoreRef.current = null;
    setNumPages(null);
    setPdfFile(file);
    fileBlobRef.current = file;
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await loadPdfjs();
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), disableRange: true, disableStream: true });
      loadingTaskRef.current = loadingTask;
      const pdf = await loadingTask.promise;
      pdfDocRef.current = pdf;
      const p1 = await pdf.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      baseWHRef.current = { w: vp.width, h: vp.height };
      setNumPages(pdf.numPages);
      setFitScale(1); // fit computed after mount of the scroll container
      // Outline
      try {
        const raw = await pdf.getOutline();
        if (raw && raw.length > 0) {
          const flat: OutlineEntry[] = [];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const walk = async (items: any[], depth: number): Promise<void> => {
            for (const it of items) {
              if (flat.length >= MAX_OUTLINE_ITEMS) return;
              let pageNum: number | null = null;
              try {
                let dest = it.dest;
                if (typeof dest === 'string') dest = await pdf.getDestination(dest);
                if (Array.isArray(dest) && dest[0]) {
                  const index = await pdf.getPageIndex(dest[0]);
                  pageNum = index + 1;
                }
              } catch { /* keep null */ }
              flat.push({ title: (it.title || 'Untitled').trim(), page: pageNum, depth });
              if (it.items && it.items.length) await walk(it.items, depth + 1);
            }
          };
          await walk(raw, 0);
          setOutline(flat.length > 0 ? flat : null);
        } else {
          setOutline(null);
        }
      } catch { setOutline(null); }
      // Auto-resume: reopen the same PDF (same name + size) exactly where
      // the reader was last closed — position, theme, mode, speed, zoom.
      try {
        const raw = localStorage.getItem(docResumeKey(file));
        if (raw) {
          const s = JSON.parse(raw) as Partial<SavedDocState>;
          if (s.mode === 'scroll' || s.mode === 'single' || s.mode === 'spread') setMode(s.mode);
          if (s.theme && THEME_META.some((t) => t.id === s.theme)) setTheme(s.theme);
          if (typeof s.zoom === 'number' && s.zoom >= 0.5 && s.zoom <= 3) setZoom(s.zoom);
          if (typeof s.autoSpeed === 'number' && s.autoSpeed >= 0.1 && s.autoSpeed <= 20) setAutoSpeed(s.autoSpeed);
          if (typeof s.page === 'number' && s.page >= 1 && s.page <= pdf.numPages) {
            pendingRestoreRef.current = {
              page: s.page,
              scrollTop: typeof s.scrollTop === 'number' && s.scrollTop > 0 ? s.scrollTop : 0,
              mode: (s.mode === 'scroll' || s.mode === 'single' || s.mode === 'spread') ? s.mode : 'scroll',
              theme: s.theme && THEME_META.some((t) => t.id === s.theme) ? s.theme : 'light',
              autoSpeed: typeof s.autoSpeed === 'number' && s.autoSpeed >= 0.1 && s.autoSpeed <= 20 ? s.autoSpeed : 4,
              zoom: typeof s.zoom === 'number' && s.zoom >= 0.5 && s.zoom <= 3 ? s.zoom : 1,
            };
          }
        }
      } catch { /* corrupted resume data — start fresh */ }
      setIsReading(false);
      setRenderTick((t) => t + 1);
    } catch (err) {
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real cause for unreadable files
      console.error('loadPdf failed:', err);
      setError(`Could not read that PDF. ${err instanceof Error ? err.message : ''}`);
      setPdfFile(null);
      setNumPages(null);
      setIsReading(false);
    }
  }, []);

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

  // ─── Scale: current px-per-pt ───
  const scale = fitScale * zoom;

  // ─── Auto-save per-document reading state (name+size key, debounced) ───
  const saveDocState = useCallback((el?: HTMLDivElement | null) => {
    const f = pdfFile;
    const N = numPages;
    if (!f || !N) return;
    const slotH = baseWHRef.current.h * scale + 24;
    const page = mode === 'scroll'
      ? (el ? Math.max(1, Math.min(N, Math.floor(el.scrollTop / Math.max(1, slotH)) + 1)) : 1)
      : singlePage;
    const payload: SavedDocState = {
      page,
      scrollTop: mode === 'scroll' && el ? Math.max(0, Math.round(el.scrollTop)) : 0,
      mode,
      theme,
      autoSpeed,
      zoom,
    };
    try { localStorage.setItem(docResumeKey(f), JSON.stringify(payload)); } catch { /* ignore */ }
  }, [pdfFile, numPages, mode, theme, autoSpeed, zoom, scale, singlePage]);

  // Debounced save after any reading-state change settles (500ms idle).
  useEffect(() => {
    if (!pdfFile || !numPages) return;
    const t = window.setTimeout(() => saveDocState(scrollRef.current), 500);
    return () => window.clearTimeout(t);
  }, [pdfFile, numPages, progress, singlePage, theme, autoSpeed, zoom, mode, saveDocState]);

  // Hard save when the tab is hidden or closed.
  useEffect(() => {
    if (!pdfFile) return;
    const onHide = () => saveDocState(scrollRef.current);
    const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pdfFile, saveDocState]);

  // Apply the pending resume once pages are mounted (slots render
  // synchronously; a short delay lets fit-scale settle first).
  useEffect(() => {
    const saved = pendingRestoreRef.current;
    if (!saved || !pdfFile || !numPages) return;
    const t = window.setTimeout(() => {
      const still = pendingRestoreRef.current;
      if (!still) return;
      if (still.mode === 'scroll') {
        const el = scrollRef.current;
        if (el && still.scrollTop > 0) {
          el.scrollTop = Math.min(still.scrollTop, Math.max(0, el.scrollHeight - el.clientHeight));
          syncVisiblePages();
        } else {
          jumpToPage(still.page);
        }
      } else {
        const anchor = still.mode === 'spread' ? (still.page % 2 === 0 ? still.page - 1 : still.page) : still.page;
        setSinglePage(Math.max(1, Math.min(numPages, anchor)));
      }
      pendingRestoreRef.current = null;
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfFile, numPages]);

  // Compute fit width after the reading container mounts / resizes.
  // For single/spread modes, measure the fixed-width OUTER scroll container
  // (the wrap is content-sized and would create a circular fit calculation).
  useEffect(() => {
    if (!pdfFile) return;
    const el = mode === 'scroll'
      ? slotWrapRef.current
      : (mode === 'single' ? singleCanvasWrapRef.current?.parentElement : spreadCanvasWrapRef.current?.parentElement);
    if (!el) return;
    let rafId: number | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const compute = () => {
      const { w } = baseWHRef.current;
      if (w <= 0) return;
      // Book spread fits TWO pages + gutter into the container — fitting one
      // page to the full width made both pages overflow and get cropped on
      // the left and right.
      const target = mode === 'spread' ? (2 * w + 12) : w;
      const avail = el.clientWidth - 48; // padding + breathing room
      if (avail > 100) {
        const next = Math.min(2.2, Math.max(0.2, avail / target));
        // Ignore sub-0.5% changes — sidebar open/close transitions fire many
        // resize events; recomputing on each one strobed the whole preview.
        setFitScale((prev) => (Math.abs(next - prev) > 0.005 ? next : prev));
      }
    };
    // Debounced trailing recompute: container width animations (sidebar
    // toggle) settle first, then the fit is recomputed exactly once.
    const schedule = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (rafId != null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(compute);
      }, 140);
    };
    compute();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [pdfFile, mode, renderTick]);

  // ─── Render a single page into a container (imperative canvas) ───
  const renderPageInto = useCallback(async (pageNum: number, container: HTMLElement | null, pxPerPt: number) => {
    const pdf = pdfDocRef.current;
    if (!pdf || !container) return;
    if (renderedRef.current.has(pageNum)) return;
    // slot expects another scale — skip stale work (slots without a marker,
    // e.g. spread half-slots, are always accepted)
    if (container.dataset.scale != null && container.dataset.scale !== String(pxPerPt)) return;
    // cancel any in-flight render for this page
    const existingTask = renderTaskRef.current.get(pageNum);
    if (existingTask) { try { existingTask.cancel(); } catch { /* ignore */ } renderTaskRef.current.delete(pageNum); }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    try {
      const page = await pdf.getPage(pageNum);
      const vp1 = page.getViewport({ scale: 1 });
      pageSizesRef.current[pageNum] = { w: vp1.width, h: vp1.height };
      const vp = page.getViewport({ scale: pxPerPt * dpr });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      canvas.style.width = `${Math.floor(vp.width / dpr)}px`;
      canvas.style.height = `${Math.floor(vp.height / dpr)}px`;
      canvas.style.display = 'block';
      canvas.dataset.page = String(pageNum);
      canvas.dataset.scale = String(pxPerPt);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const task: any = page.render({ canvasContext: ctx, viewport: vp, canvas });
      renderTaskRef.current.set(pageNum, task);
      await task.promise;
      renderTaskRef.current.delete(pageNum);
      // Attach only if the container is still connected, still expects this
      // scale (when marked), and the page has not already been attached by
      // another render — attaching stale or duplicate canvases is what caused
      // preview glitches.
      const scaleOk = container.dataset.scale == null || container.dataset.scale === String(pxPerPt);
      if (container.isConnected && scaleOk && !renderedRef.current.has(pageNum)) {
        container.appendChild(canvas);
        renderedRef.current.set(pageNum, canvas);
      } else {
        try { canvas.remove(); } catch { /* ignore */ }
      }
      try { await page.cleanup(); } catch { /* ignore */ }
    } catch (err) {
      // RenderingCancelledException is expected when the user scrolls fast — ignore
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('cancel') && !msg.includes('Cancel')) {
        // eslint-disable-next-line no-console -- unexpected render failure surfaces in console for debugging
        console.error('renderPage failed:', err);
      }
    }
  }, []);

  // ─── Windowed render for scroll mode: render near pages, destroy far pages ───
  const syncVisiblePages = useCallback(() => {
    const el = scrollRef.current;
    const pdf = pdfDocRef.current;
    if (!el || !pdf) return;
    const N = pdf.numPages;
    const pxPerPt = scale;
    const slotH = baseWHRef.current.h * pxPerPt + 24; // + gap
    const firstVisible = Math.max(1, Math.floor(el.scrollTop / slotH) + 1);
    setCurScrollPage(firstVisible);
    const visibleCount = Math.ceil(el.clientHeight / slotH) + 1;
    const lo = Math.max(1, firstVisible - 2);
    const hi = Math.min(N, firstVisible + visibleCount + 2);
    const destroyLo = Math.max(1, firstVisible - 8);
    const destroyHi = Math.min(N, firstVisible + visibleCount + 8);
    // destroy far pages
    for (const [p, canvas] of Array.from(renderedRef.current.entries())) {
      if (p < destroyLo || p > destroyHi) {
        try { canvas.remove(); } catch { /* ignore */ }
        renderedRef.current.delete(p);
      }
    }
    // render near pages (only if their slot has the right scale marker)
    for (let p = lo; p <= hi; p++) {
      const slot = el.querySelector<HTMLElement>(`[data-slot="${p}"]`);
      if (!slot) continue;
      if (renderedRef.current.has(p)) continue;
      void renderPageInto(p, slot, pxPerPt);
    }
    // progress
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 100);
  }, [renderPageInto, scale]);

  // Throttled scroll handler
  const onScroll = useCallback(() => {
    if (rafScrollRef.current != null) return;
    rafScrollRef.current = requestAnimationFrame(() => {
      rafScrollRef.current = null;
      syncVisiblePages();
    });
  }, [syncVisiblePages]);

  // Re-sync when scale / mode / file changes.
  // Only canvases that no longer match (wrong scale or detached container)
  // are destroyed — correctly scaled pages stay visible, so opening/closing
  // the sidebar or zooming never blanks or strobes the whole preview.
  useEffect(() => {
    if (!pdfFile || mode !== 'scroll') return;
    const el = scrollRef.current;
    if (el) {
      renderedRef.current.forEach((canvas, p) => {
        if (!canvas.isConnected || canvas.dataset.scale !== String(scale)) {
          try { canvas.remove(); } catch { /* ignore */ }
          renderedRef.current.delete(p);
        }
      });
      // mark slots with the current scale so stale async renders do not attach
      el.querySelectorAll<HTMLElement>('[data-slot]').forEach((s) => { s.dataset.scale = String(scale); });
      const slotH = baseWHRef.current.h * scale + 24;
      // keep reading position roughly stable across zoom changes
      const ratio = el.scrollTop / Math.max(1, el.scrollHeight);
      requestAnimationFrame(() => {
        el.scrollTop = ratio * (numPages ? slotH * numPages + 64 : el.scrollHeight);
        syncVisiblePages();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfFile, mode, scale, numPages, renderTick]);

  // ─── Render current page(s) in single / spread modes ───
  useEffect(() => {
    if (!pdfFile || mode === 'scroll') return;
    const wrap = mode === 'single' ? singleCanvasWrapRef.current : spreadCanvasWrapRef.current;
    if (!wrap) return;
    // Drop only stale canvases (wrong scale, detached, or showing another
    // page) — the visible page never flashes blank during a re-render.
    const expected = mode === 'single'
      ? [String(singlePage)]
      : [String(singlePage), String(singlePage + 1)];
    renderedRef.current.forEach((canvas, p) => {
      if (!canvas.isConnected || canvas.dataset.scale !== String(scale) || !expected.includes(String(p))) {
        try { canvas.remove(); } catch { /* ignore */ }
        renderedRef.current.delete(p);
      }
    });
    const pxPerPt = scale;
    if (mode === 'single') {
      void renderPageInto(singlePage, wrap, pxPerPt);
    } else {
      const left = singlePage;
      const right = singlePage + 1;
      const leftWrap = wrap.querySelector<HTMLElement>('[data-spread="left"]');
      const rightWrap = wrap.querySelector<HTMLElement>('[data-spread="right"]');
      if (leftWrap) void renderPageInto(left, leftWrap, pxPerPt);
      if (rightWrap && right <= (numPages ?? 1)) void renderPageInto(right, rightWrap, pxPerPt);
    }
    setProgress(numPages ? Math.min(100, (singlePage / numPages) * 100) : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfFile, mode, singlePage, scale, numPages]);

  // ─── Auto-scroll loop ───
  useEffect(() => {
    if (!autoPlaying || mode !== 'scroll' || !pdfFile) {
      if (autoRafRef.current) { cancelAnimationFrame(autoRafRef.current); autoRafRef.current = null; }
      return;
    }
    let last = performance.now();
    let carry = 0; // accumulates sub-pixel motion so ultra-slow speeds still glide
    const step = (now: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const dt = Math.min(64, now - last);
      last = now;
      carry += (autoSpeed * 3) * (dt / 1000); // px/sec = autoSpeed * 3 — 0.1 = glacial, 20 = fast scan
      if (carry >= 1) {
        const whole = Math.floor(carry);
        carry -= whole;
        el.scrollTop += whole;
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setAutoPlaying(false);
        return;
      }
      autoRafRef.current = requestAnimationFrame(step);
    };
    autoRafRef.current = requestAnimationFrame(step);
    return () => {
      if (autoRafRef.current) { cancelAnimationFrame(autoRafRef.current); autoRafRef.current = null; }
    };
  }, [autoPlaying, mode, autoSpeed, pdfFile]);

  // ─── Keyboard navigation ───
  useEffect(() => {
    if (!pdfFile) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (e.key === 'Escape' && cssFocus) { setCssFocus(false); return; }
      if (mode !== 'scroll') {
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          setSinglePage((p) => Math.min(mode === 'spread' ? Math.max(1, (numPages ?? 1) - 1) : (numPages ?? 1), p + (mode === 'spread' ? 2 : 1)));
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          setSinglePage((p) => Math.max(1, p - (mode === 'spread' ? 2 : 1)));
        }
      }
      if (e.key === ' ' && mode === 'scroll') {
        e.preventDefault();
        setAutoPlaying((a) => !a);
      }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2))); }
      if (e.key === '-') { e.preventDefault(); setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2))); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pdfFile, mode, numPages, cssFocus, toggleFullscreen]);

  // ─── Navigation helpers ───
  const jumpToPage = useCallback((page: number) => {
    const N = numPages ?? 1;
    const target = Math.min(Math.max(1, page), N);
    if (mode === 'scroll') {
      const el = scrollRef.current;
      if (el) {
        const slot = el.querySelector<HTMLElement>(`[data-slot="${target}"]`);
        if (slot) slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else el.scrollTop = (target - 1) * (baseWHRef.current.h * scale + 24);
      }
    } else {
      // spread anchors on odd pages so pairs stay book-like
      const anchor = mode === 'spread' ? (target % 2 === 0 ? target - 1 : target) : target;
      setSinglePage(Math.max(1, anchor));
    }
    if (settingsOpenRef.current) closeSettingsNow();
  }, [mode, numPages, scale]);

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2))), []);
  const handleZoomOut = useCallback(() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2))), []);
  const handleFitWidth = useCallback(() => setZoom(1), []);

  // ─── Print via hidden iframe (original PDF, browser print dialog) ───
  const handlePrint = useCallback(() => {
    const file = pdfFile;
    if (!file) return;
    try {
      if (printFrameRef.current) { try { printFrameRef.current.remove(); } catch { /* ignore */ } }
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.opacity = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.title = 'Print frame';
      const url = URL.createObjectURL(file);
      iframe.src = url;
      iframe.onload = () => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const win = iframe.contentWindow as any;
          if (win) win.print();
        } catch { /* some browsers block cross-origin print on blob; dialog just does not open */ }
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* ignore */ } }, 60000);
      };
      document.body.appendChild(iframe);
      printFrameRef.current = iframe;
    } catch {
      setError('Print dialog blocked — download the PDF to print.');
    }
  }, [pdfFile]);

  // ─── Download the original PDF (viewer never modifies the file) ───
  const handleDownload = useCallback(() => {
    const f = pdfFile;
    if (!f) return;
    try {
      const url = URL.createObjectURL(f);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* ignore */ } }, 1500);
    } catch {
      setError('Download failed — try again or use a different browser.');
    }
  }, [pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    destroyAllPages();
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    setPdfFile(null);
    setNumPages(null);
    setOutline(null);
    setProgress(0);
    setError(null);
    setAutoPlaying(false);
    if (printFrameRef.current) { try { printFrameRef.current.remove(); } catch { /* ignore */ } printFrameRef.current = null; }
  }, []);

  // ─── Desktop shortcuts (additive, shared engine) ────────────────────────────
  // Registers ONLY what this reader genuinely supports. Keys the reader's own
  // keydown handler already owns (f fullscreen, Esc exit focus, arrows /
  // PgUp / PgDn page turns, Space auto-scroll, + / = / - zoom) are NOT
  // re-registered here — they are documented in extraShortcuts instead so the
  // ? modal shows the complete picture without double-firing any key.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Reader',
    disabled: !pdfFile,
    handlers: {
      onSave: handleDownload,
      onPrint: handlePrint,
      onZoomReset: handleFitWidth,
      onWheelZoom: (deltaY: number) => {
        // Smooth exponential zoom (deltaY > 0 = out), clamped to the reader's 0.5x–3x range.
        setZoom((z) => Math.min(3, Math.max(0.5, +(z * Math.exp(-deltaY * 0.0012)).toFixed(4))));
      },
      onFirstPage: () => jumpToPage(1),
      onLastPage: () => jumpToPage(numPages ?? 1),
    },
    extraShortcuts: [
      { keys: '+ / =', label: 'Zoom in', group: 'View' },
      { keys: '-', label: 'Zoom out', group: 'View' },
      { keys: 'f', label: 'Fullscreen reading', group: 'View' },
      { keys: 'Esc', label: 'Exit focus mode', group: 'View' },
      { keys: 'Space', label: 'Play / pause auto-scroll', group: 'View' },
      { keys: 'Arrows / PgUp / PgDn', label: 'Turn pages (single & book modes)', group: 'Pages' },
    ],
  });

  const pageLabel = mode === 'scroll'
    ? null
    : mode === 'single'
      ? singlePage
      : singlePage;

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Reader"
            tagline="A reader built for long sessions — book-style spread, sepia and night themes, table of contents, hands-free auto-scroll, and a progress bar. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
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
              ) : (
                /* ── SPLIT-VIEW READER with LEFT NAV RAIL ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-reader/" />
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
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* Reading themes — each theme tints the actual PDF page, not just the surroundings */
                    .reader-surface[data-theme="warm"] canvas { filter: sepia(0.16) saturate(0.95); }
                    .reader-surface[data-theme="sepia"] canvas { filter: sepia(0.32) saturate(0.92); }
                    .reader-surface[data-theme="mint"] canvas { filter: sepia(0.18) hue-rotate(18deg) saturate(0.72) brightness(1.01); }
                    .reader-surface[data-theme="dark"] canvas { filter: brightness(0.82) contrast(0.96); }
                    .reader-surface[data-theme="night"] canvas { filter: invert(0.92) hue-rotate(180deg); }
                    .reader-surface[data-theme="nord"] canvas { filter: invert(0.88) hue-rotate(175deg) saturate(0.6) brightness(0.92); }
                    .reader-surface[data-theme="contrast"] canvas { filter: contrast(1.22) brightness(1.02); }
                    /* ── Mobile-only settings drawer (desktop lg+ completely untouched) ── */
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
                    title="Read PDF"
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
                    leftPaneExtras={shortcuts.button}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    fullBleed
                    mobileFab={false}
                    leftPane={
                      <div
                        ref={readerPaneRef}
                        className={'reader-leftpane relative flex flex-col h-full w-full min-h-0' + (cssFocus ? ' fixed inset-0 z-[130] bg-background' : '')}
                        style={{ background: THEME_SURFACE[theme], transition: 'background-color 200ms ease' }}
                      >
                        {/* ── Reading surface — fills the ENTIRE left pane
                            edge-to-edge (fullBleed). Page position + Focus live
                            as small floating chips INSIDE the surface, so no
                            white chrome steals space from the preview. ── */}
                        <div
                          className={'reader-surface relative flex-1 min-h-0 ' + (mode === 'scroll' ? '' : 'flex items-start justify-center')}
                          data-theme={theme}
                        >
                          {/* Floating page-position chip (top-left) — click it
                              to type a page number and press Enter to jump */}
                          <div className="absolute top-3 left-3 z-20" aria-live="polite">
                            {chipEditing ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 text-white text-[11px] font-semibold px-2.5 py-1.5 backdrop-blur-sm shadow-sm">
                                <input
                                  autoFocus
                                  type="number"
                                  min={1}
                                  max={numPages ?? 1}
                                  value={chipPage}
                                  onChange={(e) => setChipPage(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      const n = parseInt(chipPage, 10);
                                      if (Number.isFinite(n)) jumpToPage(n);
                                      setChipEditing(false);
                                    } else if (e.key === 'Escape') {
                                      setChipEditing(false);
                                    }
                                  }}
                                  onBlur={() => setChipEditing(false)}
                                  className="w-12 bg-transparent text-white text-[11px] font-semibold text-center tabular-nums focus:outline-none"
                                  aria-label="Page number to jump to"
                                />
                                <span className="tabular-nums">of {numPages ?? '—'}</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setChipPage(String(mode === 'scroll' ? curScrollPage : (pageLabel ?? 1)));
                                  setChipEditing(true);
                                }}
                                className="inline-flex items-center rounded-full bg-black/45 text-white text-[11px] font-semibold tabular-nums px-3 py-1.5 backdrop-blur-sm shadow-sm hover:bg-black/60 transition-colors"
                                aria-label="Jump to page — click to type a page number"
                                title="Click, type a page number, press Enter"
                              >
                                {mode === 'scroll' ? (
                                  <>{numPages ?? '—'} page{(numPages ?? 0) === 1 ? '' : 's'} · {Math.round(progress)}% read</>
                                ) : (
                                  <>Page {pageLabel}{mode === 'spread' && singlePage + 1 <= (numPages ?? 1) ? `–${singlePage + 1}` : ''} of {numPages ?? '—'}</>
                                )}
                              </button>
                            )}
                          </div>
                          {/* Floating Focus (fullscreen) button (top-right) */}
                          <button
                            type="button"
                            onClick={toggleFullscreen}
                            className="absolute top-3 right-3 z-20 inline-flex h-8 items-center gap-1.5 px-3 rounded-full bg-black/45 text-white text-[11px] font-semibold backdrop-blur-sm shadow-sm hover:bg-black/60 transition-colors shrink-0"
                            aria-pressed={isFocusActive}
                            aria-label={isFocusActive ? 'Exit fullscreen reading' : 'Fullscreen reading'}
                            title={isFocusActive ? 'Exit fullscreen (Esc)' : 'Distraction-free fullscreen'}
                          >
                            {isFocusActive ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                            {isFocusActive ? 'Exit' : 'Focus'}
                          </button>

                          {mode === 'scroll' ? (
                            <div
                              ref={scrollRef}
                              onScroll={onScroll}
                              className="h-full w-full overflow-y-auto overscroll-contain"
                              style={{
                                background: THEME_SURFACE[theme],
                                transition: 'background-color 200ms ease',
                              }}
                            >
                              <div ref={slotWrapRef} className="flex flex-col items-center gap-6 px-2 sm:px-4 py-4 sm:py-5">
                                {Array.from({ length: numPages ?? 0 }).map((_, i) => {
                                  const p = i + 1;
                                  const known = pageSizesRef.current[p];
                                  const w = (known ? known.w : baseWHRef.current.w) * scale;
                                  const h = (known ? known.h : baseWHRef.current.h) * scale;
                                  return (
                                    <div
                                      key={p}
                                      data-slot={p}
                                      data-scale={String(scale)}
                                      className="relative bg-white shadow-[0_2px_14px_rgba(15,23,42,0.18)]"
                                      style={{ width: `${w}px`, height: `${h}px` }}
                                    >
                                      {/* Skeleton shows until the canvas is rendered */}
                                      <div
                                        aria-hidden="true"
                                        className="absolute inset-0 flex items-center justify-center text-[11px] text-slate-400 pointer-events-none"
                                      >
                                        <Loader2 className="h-4 w-4 animate-spin opacity-60" />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : mode === 'single' ? (
                            <div
                              className="h-full w-full overflow-auto flex items-start p-3 sm:p-5"
                              style={{
                                background: THEME_SURFACE[theme],
                                transition: 'background-color 200ms ease',
                              }}
                            >
                              <div
                                ref={singleCanvasWrapRef}
                                data-scale={String(scale)}
                                className="relative bg-white shadow-[0_2px_14px_rgba(15,23,42,0.18)] mx-auto"
                                style={{ minHeight: 80, minWidth: 80 }}
                              />
                            </div>
                          ) : (
                            <div
                              className="h-full w-full overflow-auto flex items-start p-3 sm:p-5"
                              style={{
                                background: THEME_SURFACE[theme],
                                transition: 'background-color 200ms ease',
                              }}
                            >
                              <div
                                ref={spreadCanvasWrapRef}
                                data-scale={String(scale)}
                                className="flex items-start gap-3 mx-auto"
                              >
                                <div data-spread="left" data-scale={String(scale)} className="relative bg-white shadow-[0_2px_14px_rgba(15,23,42,0.18)]" style={{ minHeight: 80, minWidth: 80 }} />
                                <div data-spread="right" data-scale={String(scale)} className="relative bg-white shadow-[0_2px_14px_rgba(15,23,42,0.18)]" style={{ minHeight: 80, minWidth: 80 }} />
                              </div>
                            </div>
                          )}

                          {/* Reading progress — slim bar ON the surface edge
                              (no white strip below the preview any more) */}
                          <div className="absolute bottom-0 left-0 right-0 h-[3px] z-20 bg-black/10">
                            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-1">
                        {/* Reading mode selector */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">Reading mode</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {([
                              { id: 'scroll', label: 'Scroll', icon: ScrollText },
                              { id: 'single', label: 'Single', icon: FileText },
                              { id: 'spread', label: 'Book', icon: Columns2 },
                            ] as const).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setMode(m.id)}
                                aria-pressed={mode === m.id}
                                className={'flex flex-col items-center gap-1 px-1 py-2 rounded-lg border text-[10px] font-semibold transition-colors ' + (mode === m.id ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted/50')}
                              >
                                <m.icon className="h-4 w-4" />
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Theme picker */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">Reading theme</p>
                          <div className="grid grid-cols-4 gap-1.5">
                            {THEME_META.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setTheme(t.id)}
                                aria-pressed={theme === t.id}
                                title={t.desc}
                                className={'flex flex-col items-center gap-1 px-1 py-2 rounded-lg border text-[10px] font-semibold transition-colors ' + (theme === t.id ? 'border-primary text-primary' : 'border-border text-muted-foreground hover:bg-muted/50')}
                              >
                                <span className={'h-5 w-5 rounded-full border-2 ' + t.swatch + (theme === t.id ? ' ring-2 ring-primary ring-offset-1' : '')} aria-hidden="true" />
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Quick page jump (scroll mode) */}
                        {mode === 'scroll' && (
                          <div className="border-b border-border/70 py-3 px-3 -mx-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">Jump to page</p>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground shrink-0">Page</span>
                              <input
                                ref={jumpInputRef}
                                type="number"
                                min={1}
                                max={numPages ?? 1}
                                value={jumpInput}
                                onChange={(e) => setJumpInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const n = parseInt(jumpInput, 10);
                                    if (Number.isFinite(n)) jumpToPage(n);
                                  }
                                }}
                                className="w-16 h-8 border border-border bg-card px-1.5 text-center text-xs text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-primary"
                                aria-label="Go to page number"
                              />
                              <span className="text-xs text-muted-foreground shrink-0">of {numPages ?? '—'}</span>
                            </div>
                          </div>
                        )}

                        {/* Auto-scroll (scroll mode) — ultra-slow speeds for easy reading along */}
                        {mode === 'scroll' ? (
                          <div className="border-b border-border/70 py-3 px-3 -mx-1">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <p className="text-sm font-bold uppercase tracking-wide text-foreground">Auto-scroll</p>
                              <span className="text-[10px] text-muted-foreground tabular-nums">
                                {(autoSpeed * 3).toFixed(1)} px/s · {autoSpeed <= 1 ? 'ultra slow' : autoSpeed <= 3 ? 'slow' : autoSpeed <= 8 ? 'comfort' : autoSpeed <= 14 ? 'fast' : 'very fast'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setAutoPlaying((a) => !a)}
                                className={'inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-bold border transition-colors shrink-0 ' + (autoPlaying ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted/60')}
                                aria-pressed={autoPlaying}
                                aria-label={autoPlaying ? 'Pause auto-scroll' : 'Start auto-scroll'}
                              >
                                {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                                {autoPlaying ? 'Pause' : 'Play'}
                              </button>
                              <input
                                type="range"
                                min={0.1}
                                max={20}
                                step={0.1}
                                value={autoSpeed}
                                onChange={(e) => setAutoSpeed(Number(e.target.value))}
                                className="flex-1 accent-[var(--color-primary, #7c3aed)]"
                                aria-label="Auto-scroll speed — ultra slow to fast"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="border-b border-border/70 py-3 px-3 -mx-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">Page navigation</p>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setSinglePage((p) => Math.max(1, p - (mode === 'spread' ? 2 : 1)))}
                                disabled={singlePage <= 1}
                                className="inline-flex h-8 items-center gap-1 px-2.5 text-[11px] font-semibold border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors"
                                aria-label="Previous page"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" /> Prev
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={numPages ?? 1}
                                value={singlePage}
                                onChange={(e) => jumpToPage(parseInt(e.target.value, 10) || 1)}
                                className="w-14 h-8 border border-border bg-card px-1.5 text-center text-xs text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-primary"
                                aria-label="Go to page number"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const max = mode === 'spread' ? Math.max(1, (numPages ?? 1) - 1) : (numPages ?? 1);
                                  setSinglePage((p) => Math.min(max, p + (mode === 'spread' ? 2 : 1)));
                                }}
                                disabled={mode === 'spread' ? singlePage + 1 > (numPages ?? 1) : singlePage >= (numPages ?? 1)}
                                className="inline-flex h-8 items-center gap-1 px-2.5 text-[11px] font-semibold border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors"
                                aria-label="Next page"
                              >
                                Next <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                              Type any page number to jump, or use the left and right arrow keys.
                            </p>
                          </div>
                        )}

                        {/* Zoom */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground">Zoom</p>
                            <button
                              type="button"
                              onClick={handleFitWidth}
                              className="text-[11px] font-semibold text-primary hover:underline"
                            >
                              Fit width
                            </button>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button type="button" onClick={handleZoomOut} disabled={zoom <= 0.5} className="inline-flex h-8 w-8 items-center justify-center border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors" aria-label="Zoom out">
                              <ZoomOut className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="range"
                              min={0.5}
                              max={3}
                              step={0.05}
                              value={zoom}
                              onChange={(e) => setZoom(Number(e.target.value))}
                              className="flex-1 accent-[var(--color-primary, #7c3aed)]"
                              aria-label="Zoom level"
                            />
                            <button type="button" onClick={handleZoomIn} disabled={zoom >= 3} className="inline-flex h-8 w-8 items-center justify-center border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors" aria-label="Zoom in">
                              <ZoomIn className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-12 text-right text-xs font-bold tabular-nums text-foreground">{Math.round(scale * 100)}%</span>
                          </div>
                        </div>

                        {/* Outline / Table of contents — rendered ONLY when the PDF
                            actually has bookmarks. No placeholder paragraph: a PDF
                            without an outline just shows nothing here (clean sidebar). */}
                        {outline ? (
                          <div className="border-b border-border/70 py-3 px-3 -mx-1">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <p className="text-sm font-bold uppercase tracking-wide text-foreground">Contents</p>
                              <button
                                type="button"
                                onClick={() => setOutlineOpen((o) => !o)}
                                className="text-[11px] font-semibold text-primary hover:underline"
                                aria-expanded={outlineOpen}
                              >
                                {outlineOpen ? 'Hide' : 'Show'}
                              </button>
                            </div>
                            {outlineOpen ? (
                              <nav aria-label="PDF table of contents" className="max-h-64 overflow-y-auto border border-border rounded-lg bg-background">
                                <ul className="py-1">
                                  {outline.map((item, i) => (
                                    <li key={i}>
                                      <button
                                        type="button"
                                        onClick={() => item.page && jumpToPage(item.page)}
                                        disabled={!item.page}
                                        className={'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] leading-snug hover:bg-primary/5 transition-colors disabled:cursor-default ' + (item.page ? 'text-foreground hover:text-primary' : 'text-muted-foreground')}
                                        style={{ paddingLeft: 12 + item.depth * 14 }}
                                        title={item.title}
                                      >
                                        <span className="truncate">{item.title}</span>
                                        {item.page ? <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">p.{item.page}</span> : null}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              </nav>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Progress */}
                        <div className="py-3 px-3 -mx-1">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                            <span>Reading progress</span>
                            <span className="font-bold text-foreground">{Math.round(progress)}%</span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel="Print PDF"
                    onAction={handlePrint}
                    isProcessing={false}
                    actionDisabled={!numPages}
                    actionHint="Opens the print dialog with the original PDF."
                    secondaryAction={{
                      label: 'Download PDF',
                      icon: <Download className="h-5 w-5" />,
                      onClick: handleDownload,
                      disabled: !numPages,
                      title: 'Download the original PDF (Ctrl+S)',
                    }}
                  />
                  {shortcuts.modal}
                  {error && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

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
          </div>
        </section>

        {!pdfFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-reader.webp"
          alt="Free online PDF reader illustration showing a book-style two page reading view with comfortable themes"
          ariaLabel="pdf-reader illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList title='The Best Free PDF Reader' sub='Book spread, themes, outline, auto-scroll, progress. Built for reading, not just opening. 100% browser-based.' features={FEATURE_CARDS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps title='Read a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList title='Read PDFs Your Way' sub='Books, reports, recipes, night reading, and print proofs — one reader covers them all.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 7.4: DEEP GUIDE — sits ABOVE the Complete Guide */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-reader/']} />

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to reading PDFs comfortably">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Reader: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about comfortable PDF reading — reading modes, themes, the table of contents, auto-scroll, and how this reader differs from a plain viewer.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Reader?</h3>
                <p>
                  A <strong>PDF reader</strong> is a tool for spending time inside a PDF — reading a book chapter by chapter, going through a long report, or following a recipe while you cook. It is different from a PDF viewer, which is mostly built for a quick look or a quick search. A reader cares about comfort: how the pages are laid out, how the colors feel after thirty minutes, how easily you can find your place again, and whether your hands are free.
                </p>
                <p>
                  This reader opens your PDF right in your browser. Every page renders exactly as the author made it — fonts, images, and layout stay pixel-faithful. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Reader?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Three reading modes.</strong> Continuous scroll flows pages one after another like a website. Single page shows one page at a time with Prev and Next buttons. Book spread shows two pages side by side like an open book — the way novels and magazines were designed to be read.
                  </li>
                  <li>
                    <strong>Four reading themes.</strong> Light is the normal white page. Sepia adds a warm paper tone that many readers find relaxing for long sessions. Dark dims the surroundings while pages stay white. Night inverts the page so white paper becomes dark — made for reading in bed.
                  </li>
                  <li>
                    <strong>Table of contents.</strong> If your PDF has saved bookmarks, the outline panel builds a clickable tree. One click jumps you to any chapter — no endless scrolling to find section twelve.
                  </li>
                  <li>
                    <strong>Hands-free auto-scroll.</strong> Press play and the document scrolls itself at the speed you choose. It is made for recipes, long manuals, and anything you read while your hands are busy.
                  </li>
                  <li>
                    <strong>Free and private.</strong> No signup, no watermark, no limits. Your PDF never leaves your device — pdf.js renders everything locally.
                  </li>
                </ul>

                <h3>How the Reader Works: A Simple Explanation</h3>
                <p>
                  The reader uses the <strong>pdf.js</strong> JavaScript library — the same PDF engine that Firefox uses. When you open a PDF, the tool draws each page onto a canvas at your chosen zoom level. The text, images, and layout you see are exactly what the author designed, because the renderer follows the PDF instructions directly.
                </p>
                <p>
                  In continuous scroll mode the reader is smart about memory: pages near your screen are rendered, and pages far away are cleaned up. That means a 500-page book loads and scrolls smoothly without eating all your device memory. The table of contents comes from the bookmarks stored inside the PDF file itself — the reader just turns them into clickable links.
                </p>

                <h3>Step-by-Step: Using the PDF Reader</h3>
                <p>Follow these four steps for a comfortable reading session:</p>
                <ol>
                  <li>
                    <strong>Open your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The reader opens in continuous scroll mode.
                  </li>
                  <li>
                    <strong>Pick a mode and theme.</strong> Use the top bar or the panel to switch between Scroll, Single, and Book modes. Pick Sepia for daytime reading or Night for reading in the dark.
                  </li>
                  <li>
                    <strong>Adjust the zoom.</strong> Use the − and + buttons or the slider until the text feels right. Click Fit width any time to snap back to the comfortable default.
                  </li>
                  <li>
                    <strong>Read.</strong> Scroll by hand, or press Auto-scroll and set the speed. Jump between chapters with the Contents panel. The progress bar shows how far you have read. Click Print PDF when you need the pages on paper.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Reading</h3>
                <p>Here are three real sessions where the reader shines:</p>
                <ul>
                  <li>
                    <strong>Reading a novel at night.</strong> A reader loads a 320-page novel PDF, switches to Book spread, picks the Night theme, and sets the zoom so one spread fits the screen. White paper becomes dark, and the pages turn like a real book.
                  </li>
                  <li>
                    <strong>Going through a 140-page report.</strong> An analyst opens the report in continuous scroll, opens the Contents panel, and jumps straight to &quot;Findings&quot; on page 41. The progress bar keeps track of how much is left before the meeting.
                  </li>
                  <li>
                    <strong>Cooking from a recipe PDF.</strong> A home cook opens a recipe collection, turns on auto-scroll at slow speed, and puts the tablet on the counter. The page scrolls itself between steps — no touching the screen with flour on your hands.
                  </li>
                </ul>

                <h3>Who Uses a PDF Reader? Readers and Roles</h3>
                <p>Many people read long PDFs every week. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Students.</strong> Textbook chapters, lecture notes, and papers — students read them in sepia with zoomed diagrams and jump around with the outline.
                  </li>
                  <li>
                    <strong>Book lovers.</strong> People with PDF novels and fan translations use book spread and night mode to turn any laptop or tablet into an e-reader.
                  </li>
                  <li>
                    <strong>Analysts and lawyers.</strong> Long reports and contracts get read end to end — the progress bar and outline keep long sessions organized.
                  </li>
                  <li>
                    <strong>Cooks and hobbyists.</strong> Recipe PDFs, craft patterns, and manuals get followed step by step with auto-scroll while hands stay free.
                  </li>
                  <li>
                    <strong>Designers and print shops.</strong> Facing-page layouts get checked in book spread before anything goes to print.
                  </li>
                </ul>

                <h3>PDF Reading Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about reading PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Continuous scroll</strong></dt>
                    <dd>A reading mode where pages flow one after another in one long column, like a web page. You never click — you just scroll.</dd>
                  </div>
                  <div>
                    <dt><strong>Two-page spread</strong></dt>
                    <dd>A book-style view that shows two pages side by side, like an open paperback. The way most books and magazines were designed to be read.</dd>
                  </div>
                  <div>
                    <dt><strong>Sepia</strong></dt>
                    <dd>A warm, yellowish paper tone named after old photographs. Many readers find it easier on the eyes than bright white for long sessions.</dd>
                  </div>
                  <div>
                    <dt><strong>Night mode</strong></dt>
                    <dd>A theme that inverts page colors — white becomes dark and black text becomes light. Made for reading in a dark room without a blinding screen.</dd>
                  </div>
                  <div>
                    <dt><strong>Outline (table of contents)</strong></dt>
                    <dd>The list of bookmarks the PDF author saved inside the file. The reader shows it as a clickable tree so you can jump straight to any chapter.</dd>
                  </div>
                  <div>
                    <dt><strong>Auto-scroll</strong></dt>
                    <dd>A hands-free reading feature where the document scrolls itself at a chosen speed. Press play to start, pause or the space bar to stop.</dd>
                  </div>
                </dl>

                <h3>Tips for Comfortable Reading</h3>
                <p>Follow these five tips and long sessions will feel easier:</p>
                <ul>
                  <li>
                    <strong>Match the mode to the document.</strong> Reports and articles read best in continuous scroll. Forms and slides work best in single page. Books and magazines shine in book spread.
                  </li>
                  <li>
                    <strong>Use sepia in daylight, night in the dark.</strong> Sepia softens the bright white of paper pages during the day. At night, the night theme keeps the screen from lighting up the whole room.
                  </li>
                  <li>
                    <strong>Zoom for diagrams, fit width for text.</strong> Zoom in when you need to inspect a chart, then hit Fit width to snap back to comfortable text reading.
                  </li>
                  <li>
                    <strong>Let auto-scroll carry the pace.</strong> Set the speed slightly slower than your reading speed — catching up is easy, and the rhythm stops you from skipping lines.
                  </li>
                  <li>
                    <strong>Use the outline first.</strong> Before you start scrolling, open the Contents panel. A two-second click to the right chapter beats two minutes of wheel spinning.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most reading annoyances:</p>
                <ul>
                  <li>
                    <strong>Reading a scanned book in scroll mode.</strong> Scanned pages are photos — they render slower and zoomed text stays blurry. That is a property of the file, not the reader. Run our PDF OCR tool first to make the text searchable and crisp.
                  </li>
                  <li>
                    <strong>Expecting a table of contents in every file.</strong> The outline only exists if the author saved bookmarks. Scans and quick exports usually have none. The reader tells you when there is nothing to show.
                  </li>
                  <li>
                    <strong>Zooming too far out.</strong> Below 80% most body text gets hard to read. If you want to see more of the page, book spread shows two pages without shrinking the text.
                  </li>
                  <li>
                    <strong>Searching with the reader.</strong> This reader is built for reading, not hunting. If you need to find every mention of a word, open the same PDF in our PDF Viewer — it searches as you type and highlights matches.
                  </li>
                </ul>

                <h3>PDF Reader vs PDF Viewer vs PDF Edit</h3>
                <p>
                  The <strong>PDF Reader</strong> is built for time inside the document — reading modes, themes, outline, auto-scroll, and progress. The <strong>PDF Viewer</strong> is built for finding things fast — search as you type, match highlights, and thumbnails. The <strong>PDF Edit</strong> tool is built for changing the document — adding text, images, shapes, and highlights, then saving a new PDF.
                </p>
                <p>
                  They work great together: read a chapter in the Reader, hunt for a clause in the Viewer, and fix a typo or add a note in the Editor. All three are free and run fully in your browser.
                </p>

                <h3>Ready to Read Your PDF?</h3>
                <p>
                  You now know what a PDF reader is, which mode and theme fit your document, and how the outline and auto-scroll work. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, pick a mode and theme, and start reading. It is free, private, and runs fully inside your browser.
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-reader/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Read Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Book spread, sepia and night themes, outline, auto-scroll, and a progress bar. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <BookOpen className="h-4 w-4" /> Start Reading
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>{' · '}
              <a href="/pdf-edit/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Edit</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
