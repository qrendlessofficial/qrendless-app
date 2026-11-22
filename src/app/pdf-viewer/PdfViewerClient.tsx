'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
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
}

interface PageThumb {
  url: string;
  pageNum: number;
}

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

// Find every index of `needle` in `hay`. Callers pass both sides already
// lowercased, so matching is consistently case-insensitive.
function findNeedleIndices(hay: string, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  let idx = hay.indexOf(needle);
  while (idx !== -1 && out.length < 2000) {
    out.push(idx);
    idx = hay.indexOf(needle, idx + needle.length);
  }
  return out;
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

  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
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
  // Live per-page highlight overlay rects for the current page
  const [pageHighlights, setPageHighlights] = useState<Array<{ left: number; top: number; width: number; height: number; active: boolean }>>([]);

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
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      docRef.current = pdf;
      setNumPages(pdf.numPages);
      setDocVersion((v) => v + 1);
    } catch {
      destroyDoc();
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, [destroyDoc, revokeThumbUrls]);

  // ─── Render the current page (+ search highlight overlays) ───
  useEffect(() => {
    if (!pdfFile || !numPages) return;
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
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled || seq !== renderSeqRef.current) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (cancelled || seq !== renderSeqRef.current) return;

        // Reading colours (PDFCraft reading.rs): remap solid text and line art
        // for readability. Display only — the file itself is never changed.
        if (readingMode !== 'off') {
          const preset = readingMode !== 'custom' ? READING_PRESETS[readingMode] : null;
          applyReadingColors(ctx, canvas.width, canvas.height, preset ? preset.text : customText, preset ? preset.background : customBg, readingOnlyBlack);
          if (cancelled || seq !== renderSeqRef.current) return;
        }

        // ── Search highlight overlays for the current page (unrotated views;
        // rotated pages still search + jump — highlights are just not drawn).
        const q = query.trim();
        const highlights: Array<{ left: number; top: number; width: number; height: number; active: boolean }> = [];
        if (q && totalRot === 0) {
          const needle = q.toLowerCase();
          const tc = await page.getTextContent();
          for (const item of tc.items) {
            const it = item as { str?: string; transform?: number[]; width?: number; height?: number };
            const str = it.str ?? '';
            if (!str || !it.transform || it.width == null || it.height == null) continue;
            const hay = str.toLowerCase();
            const idxs = findNeedleIndices(hay, needle);
            for (const idx of idxs) {
              const fracStart = idx / str.length;
              const fracLen = needle.length / str.length;
              const x = it.transform[4] + fracStart * it.width;
              const w = Math.max(fracLen * it.width, 1);
              const h = Math.max(it.height * 1.15, 2);
              highlights.push({
                left: (x / base.width) * 100,
                top: ((base.height - (it.transform[5] + h)) / base.height) * 100,
                width: (w / base.width) * 100,
                height: (h / base.height) * 100,
                active: false,
              });
              if (highlights.length > 400) break;
            }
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
          setRenderError('This page could not be rendered. The PDF may be damaged or use unsupported features — try another page.');
        }
      } finally {
        if (!cancelled && seq === renderSeqRef.current) setIsRendering(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfFile, numPages, docVersion, renderTick, pageNum, zoom, query, viewRotation, fitMode, readingMode, readingOnlyBlack, customText, customBg]);

  // Re-render on container resize (keeps fit-width correct)
  useEffect(() => {
    if (!pdfFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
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
      const needle = q.toLowerCase();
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
            let flat = '';
            for (const item of tc.items) {
              const it = item as { str?: string; hasEOL?: boolean };
              if (typeof it.str === 'string') {
                flat += it.str;
                if (it.hasEOL) flat += ' ';
              }
            }
            const hay = flat.toLowerCase();
            for (const idx of findNeedleIndices(hay, needle)) {
              if (found.length >= MAX_MATCHES) break;
              const start = Math.max(0, idx - SNIPPET_PAD);
              const end = Math.min(flat.length, idx + needle.length + SNIPPET_PAD);
              const snippet = `${start > 0 ? '…' : ''}${flat.slice(start, end).replace(/\s+/g, ' ').trim()}${end < flat.length ? '…' : ''}`;
              found.push({ page: p, snippet });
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
            setSearchError('Search stopped early — this PDF may be damaged or contain unreadable text.');
          }
        }
      })();
    }, 250);
  }, [query, pdfFile, numPages, docVersion]);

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
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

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
              <div className="max-w-3xl mx-auto">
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
                <div className="flex-1 min-w-0 compressor-workspace">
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
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Page canvas — all controls live in the sidebar settings */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                            {/* Search highlight overlays (rotation-0 pages) */}
                            {pageHighlights.map((hl, i) => (
                              <div
                                key={i}
                                className="absolute pointer-events-none"
                                style={{
                                  left: `${hl.left}%`,
                                  top: `${hl.top}%`,
                                  width: `${hl.width}%`,
                                  height: `${hl.height}%`,
                                  background: hl.active ? 'rgba(250, 204, 21, 0.55)' : 'rgba(250, 204, 21, 0.35)',
                                  outline: hl.active ? '2px solid rgba(202, 138, 4, 0.9)' : 'none',
                                }}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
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
                              <span className="text-xs font-semibold text-foreground tabular-nums">
                                {matches.length} match{matches.length === 1 ? '' : 'es'} on {matchPages} page{matchPages === 1 ? '' : 's'}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => stepMatch(-1)}
                                  disabled={matches.length === 0}
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                  aria-label="Previous match"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => stepMatch(1)}
                                  disabled={matches.length === 0}
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
                                  aria-label="Next match"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" />
                                </button>
                              </span>
                            </div>
                          )}
                          {scanLabel && query.trim() && (
                            <p className="mt-1 text-[10px] text-muted-foreground tabular-nums">{scanLabel}</p>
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
                                    : 'No matches found. Scanned PDFs without a text layer cannot be searched.'}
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
                            {isRendering && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                                <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                              </span>
                            )}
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
                            {viewRotation !== 0 && (
                              <span className="text-[10px] font-semibold text-muted-foreground tabular-nums" aria-label="Current view rotation">{viewRotation}°</span>
                            )}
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
                          <p className="mt-1 text-[10px] text-muted-foreground leading-snug">Changes how the page is displayed for easier reading. Your file is never modified.</p>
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
                    actionHint="The viewer never changes your PDF — this saves the original file, untouched."
                  />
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
            <section className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 bg-muted/30">
              <div className="max-w-6xl mx-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 text-center">Why use the QREndless PDF Viewer?</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {FEATURE_CARDS.map((f) => (
                    <Card key={f.title} className="border-border/60">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-6xl mx-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 text-center">Who uses an online PDF viewer?</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {USE_CASES.map((u) => (
                    <Card key={u.name} className="border-border/60">
                      <CardContent className="p-4 sm:p-5">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                          <u.icon className="h-4 w-4" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 bg-muted/30">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 text-center">How to view a PDF online</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {HOW_IT_WORKS.map((s, i) => (
                    <Card key={s.title} className="border-border/60">
                      <CardContent className="p-4 sm:p-5">
                        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold mb-3 tabular-nums">
                          {i + 1}
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 text-center">PDF Viewer — Frequently Asked Questions</h2>
                <div className="space-y-3">
                  {FAQ_ITEMS.map((f) => (
                    <Card key={f.q} className="border-border/60">
                      <CardContent className="p-4 sm:p-5">
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{f.q}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.a}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <RelatedPdfTools currentHref="/pdf-viewer/" />
            <PremiumFooter />
          </>
        )}
      </div>
    </ContentPageShell>
  );
}
