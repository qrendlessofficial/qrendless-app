'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfPillSelect, PdfAddButton } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Link2,
  Eraser,
  Globe,
  FileText,
  Download,
  Shield,
  MousePointerClick,
  Layers,
  FileDown,
  Settings2,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Loader2,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  Search,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: MousePointerClick, title: 'Draw Links Anywhere', desc: 'Drag a rectangle right on the page preview and that box becomes a clickable link. No forms, no guesswork — you see exactly where the link lands.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the annotations inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Eraser, title: 'Strip Old Links Fast', desc: 'The scanner walks every page, counts the link annotations it finds, and lets you remove all of them at once — or only the ones on the pages you pick.', color: 'from-amber-600 to-amber-500' },
  { icon: Layers, title: 'Two Kinds of Links', desc: 'Link to a website so the reader opens your URL, or link to another page so the reader jumps inside the document. Both are standard annotations every reader understands.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Globe, name: 'Add a Source Link', desc: 'Drop a clickable citation or product page onto a report so readers can open the source without hunting for it.' },
  { icon: FileDown, name: 'Build a Simple Menu', desc: 'Turn a price list into a mini site map: each row links to the order form, the terms, or the contact page.' },
  { icon: MousePointerClick, name: 'Make a Cover Clickable', desc: 'Put a big link box over the cover artwork so the whole page works like a button in emailed PDFs.' },
  { icon: Eraser, name: 'Clean Up Exports', desc: 'Design tools often bake in dozens of dead or tracking links. Scan and strip them all in one pass before sharing.' },
  { icon: Search, name: 'Prepare Print Copies', desc: 'Links mean nothing on paper. Remove every link before sending a PDF to the print shop so nothing hints at the screen version.' },
  { icon: FileText, name: 'Jump Links for Manuals', desc: 'Add "See page 12" boxes that actually jump to page 12 — handy for manuals, specs, and board packs.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The first page appears in a live preview you can flip through.' },
  { icon: Link2, title: '2. Add or Remove Links', desc: 'Drag a box on the page to add a link (to a web address or a page), or switch to "Remove links" and pick which pages to clean.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF" — removals are applied first, then your new links are written in. Download the finished file. Nothing was ever uploaded.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF link editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit links in one PDF or a hundred — same free price forever.' },
  { q: 'How do I add a link to a PDF?', a: 'Upload your PDF, pick "Add a link", choose what the link does (open a web address or jump to a page), then drag a rectangle on the page preview where the link should sit. Click "Add link", add more if you like, then click "Save PDF" and download.' },
  { q: 'Can I remove all links from a PDF at once?', a: 'Yes. Switch to "Remove links" — the tool scans every page and counts the link annotations it finds. Click "Remove ALL links" to strip every one, or use the per-page buttons to remove links only on the pages you pick.' },
  { q: 'What are PDF points for the position fields?', a: 'PDF points are the units a PDF uses internally — 72 points equal one inch, and the origin is the bottom-left corner of the page. The drag box on the preview fills these fields for you, so you only need them when you want pixel-perfect placement.' },
  { q: 'Will the links work in every PDF reader?', a: 'Yes. The tool writes standard link annotations — the same kind Acrobat, Preview, browsers, and phone readers all understand. Web links open your browser; page links jump inside the document.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All scanning and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.' },
];

// ─── Helpers & types ─────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Rect in PDF points, y measured from the BOTTOM of the page (PDF convention). */
interface PdfRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface LinkEntry {
  id: number;
  page: number;
  kind: 'url' | 'page';
  url: string;
  targetPage: number;
  rect: PdfRect;
  // PDFCraft parity: how the target page is shown (LinkZoom) and the link's
  // appearance (LinkStyle), captured when the link is added.
  zoom?: string;
  style?: LinkStyleValue;
}

interface LinkStyleValue {
  visible: boolean;
  color: string;
  width: number;
  dashed: boolean;
  underline: boolean;
  highlight: 'none' | 'invert' | 'outline' | 'inset';
}

interface ScanLinkItem {
  page: number;
  index: number;
  url: string | null;
  toPage: number | null;
}

type PageSize = { w: number; h: number; scale: number };

const round1 = (n: number) => Math.round(n * 10) / 10;

// '#RRGGBB' → [r, g, b] in 0–1, as a link's /C colour array wants.
function hexToRgb01(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return [0, 0, 1];
  return [parseInt(m[0], 16) / 255, parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255];
}

// Simplified version of PDFCraft's find_urls (crates/annot/src/links.rs):
// http(s)://… and www.… addresses, plus bare e-mail addresses as mailto:.
// Brackets pair up inside an address; trailing punctuation stays with the sentence.
function findUrlRanges(text: string): Array<{ start: number; end: number; url: string }> {
  const out: Array<{ start: number; end: number; url: string }> = [];
  const urlChar = (c: string) => !/\s/.test(c) && !"<>\"'()[]{}".includes(c);
  let i = 0;
  while (i < text.length) {
    const boundary = i === 0 || !/[A-Za-z0-9]/.test(text[i - 1]);
    const head = text.slice(i, i + 8).toLowerCase();
    const www = boundary && head.startsWith('www.') && (i === 0 || !'/\\:@.-_~%+=&#'.includes(text[i - 1]));
    if (boundary && (head.startsWith('http://') || head.startsWith('https://') || www)) {
      let j = i;
      let depth = 0;
      let opened = i;
      while (j < text.length) {
        const c = text[j];
        if (c === '(') {
          if (depth === 0) opened = j;
          depth += 1;
          j += 1;
          continue;
        }
        if (c === ')' && depth > 0) {
          depth -= 1;
          j += 1;
          continue;
        }
        if (urlChar(c)) {
          j += 1;
          continue;
        }
        break;
      }
      if (depth > 0) j = opened;
      while (j > i && '.,;:!?'.includes(text[j - 1])) j -= 1;
      const s = text.slice(i, j);
      if (s.length > 6 && s.includes('.')) {
        const uri = /^www\./i.test(s) ? `http://${s}` : s;
        out.push({ start: i, end: j, url: uri });
        i = j;
        continue;
      }
    }
    if (boundary && (i === 0 || !'/\\'.includes(text[i - 1]))) {
      const m = /^[A-Za-z0-9._+%-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/.exec(text.slice(i, i + 320));
      if (m) {
        let addr = m[0];
        while (addr.endsWith('.')) addr = addr.slice(0, -1);
        const after = text[i + addr.length] ?? '';
        if (!/[A-Za-z0-9_@]/.test(after)) {
          out.push({ start: i, end: i + addr.length, url: `mailto:${addr}` });
          i += addr.length;
          continue;
        }
      }
    }
    i += 1;
  }
  return out;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfLinksClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Link settings
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [linkKind, setLinkKind] = useState<'url' | 'page'>('url');
  const [urlValue, setUrlValue] = useState('');
  const [targetPage, setTargetPage] = useState('1');
  const [links, setLinks] = useState<LinkEntry[]>([]);
  const [linkRect, setLinkRect] = useState<PdfRect | null>(null);
  const [dragRect, setDragRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Remove-mode state
  const [scanCounts, setScanCounts] = useState<number[] | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [removeAll, setRemoveAll] = useState(false);
  const [removePages, setRemovePages] = useState<number[]>([]);
  // PDFCraft parity: per-link deletion (link_delete), a link's zoom (LinkZoom)
  // and appearance (LinkStyle: visible, color, width, dashed, underline, highlight).
  const [scanItems, setScanItems] = useState<ScanLinkItem[] | null>(null);
  const [removeIndividual, setRemoveIndividual] = useState<Record<string, boolean>>({});
  const [linkZoom, setLinkZoom] = useState<'fit_page' | 'fit_width' | 'fit_height' | 'fit_visible' | 'inherit' | 'actual' | 'custom'>('fit_page');
  const [zoomPercent, setZoomPercent] = useState('100');
  const [linkVisible, setLinkVisible] = useState(false);
  const [linkColor, setLinkColor] = useState('#0000FF');
  const [linkWidth, setLinkWidth] = useState<'1' | '2' | '3'>('1');
  const [linkDashed, setLinkDashed] = useState(false);
  const [linkUnderline, setLinkUnderline] = useState(false);
  const [linkHighlight, setLinkHighlight] = useState<'none' | 'invert' | 'outline' | 'inset'>('invert');
  const [autoLinkBusy, setAutoLinkBusy] = useState(false);
  const [autoLinkFound, setAutoLinkFound] = useState<number | null>(null);

  // Page preview
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderTick, setRenderTick] = useState(0);

  // Summary of the last save
  const [saveSummary, setSaveSummary] = useState<{ removed: number; added: number } | null>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const idRef = useRef(1);
  const renderTokenRef = useRef(0);

  const originalFile = files[0] ?? null;

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setSaveSummary(null);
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
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setCurrentPage(1);
    setPageSize(null);
    setLinks([]);
    setLinkRect(null);
    setScanCounts(null);
    setRemoveAll(false);
    setRemovePages([]);
    setMode('add');
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;
        const doc = await PDFDocument.load(bytes.slice(), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
      } catch (err) {
        fileBytesRef.current = null;
        setPageCount(0);
        setError(err instanceof Error ? err.message : 'That PDF could not be opened. Try a different file.');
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

  // Re-render the preview when the window is resized (debounced)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => setRenderTick((v) => v + 1), 200);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (t) clearTimeout(t);
    };
  }, []);

  // ─── Page preview rendering (pdf.js) ───────────────────────────────────────
  useEffect(() => {
    if (!fileBytesRef.current || pageCount <= 0 || hasResult) return;
    let cancelled = false;
    const token = ++renderTokenRef.current;
    setRendering(true);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const task = pdfjsLib.getDocument({
          data: fileBytesRef.current!.slice(),
          disableRange: true,
          disableStream: true,
        });
        const doc = await task.promise;
        const page = await doc.getPage(Math.min(Math.max(1, currentPage), doc.numPages));
        const base = page.getViewport({ scale: 1 });
        const wrap = canvasWrapRef.current;
        const maxW = wrap ? Math.max(260, wrap.clientWidth - 4) : 620;
        const maxH = Math.max(320, Math.min(typeof window !== 'undefined' ? window.innerHeight * 0.58 : 560, 760));
        const scale = Math.max(0.2, Math.min(4, Math.min(maxW / base.width, maxH / base.height)));
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (cancelled || token !== renderTokenRef.current || !canvas) {
          page.cleanup();
          task.destroy();
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Your browser blocked canvas rendering — try Chrome, Edge, or Firefox.');
        await page.render({ canvasContext: ctx, viewport: vp, canvas } as never).promise;
        if (cancelled || token !== renderTokenRef.current) {
          page.cleanup();
          task.destroy();
          return;
        }
        setPageSize({ w: base.width, h: base.height, scale });
        page.cleanup();
        task.destroy();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'The page preview could not be rendered.');
        }
      } finally {
        if (!cancelled && token === renderTokenRef.current) setRendering(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentPage, pageCount, renderTick, hasResult]);

  // ─── Drag rectangle on the canvas ──────────────────────────────────────────
  const canvasPoint = useCallback((e: React.PointerEvent): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'add' || !pageSize) return;
    const p = canvasPoint(e);
    if (!p) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore — some browsers refuse capture on synthetic events
    }
    dragRef.current = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    setDragRect({ ...dragRef.current });
  }, [mode, pageSize, canvasPoint]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const p = canvasPoint(e);
    if (!p) return;
    dragRef.current = { ...dragRef.current, x1: p.x, y1: p.y };
    setDragRect({ ...dragRef.current });
  }, [canvasPoint]);

  const handlePointerUp = useCallback(() => {
    const d = dragRef.current;
    dragRef.current = null;
    setDragRect(null);
    if (!d || !pageSize || !canvasRef.current) return;
    if (Math.abs(d.x1 - d.x0) < 6 || Math.abs(d.y1 - d.y0) < 6) return;
    const cw = canvasRef.current.width;
    const ch = canvasRef.current.height;
    const cx0 = Math.max(0, Math.min(d.x0, d.x1, cw));
    const cx1 = Math.max(0, Math.min(Math.max(d.x0, d.x1), cw));
    const cy0 = Math.max(0, Math.min(d.y0, d.y1, ch));
    const cy1 = Math.max(0, Math.min(Math.max(d.y0, d.y1), ch));
    // Canvas y grows downward; PDF y grows upward from the bottom edge.
    const left = round1(Math.min(cx0, cx1) / pageSize.scale);
    const right = round1(Math.max(cx0, cx1) / pageSize.scale);
    const top = round1(pageSize.h - Math.min(cy0, cy1) / pageSize.scale);
    const bottom = round1(pageSize.h - Math.max(cy0, cy1) / pageSize.scale);
    setLinkRect({ left, top, right, bottom });
  }, [pageSize]);

  // ─── Rect <-> CSS overlay helpers ──────────────────────────────────────────
  const rectToCss = useCallback((r: PdfRect) => {
    if (!pageSize) return {};
    return {
      left: `${r.left * pageSize.scale}px`,
      top: `${Math.max(0, (pageSize.h - r.top) * pageSize.scale)}px`,
      width: `${Math.max(2, (r.right - r.left) * pageSize.scale)}px`,
      height: `${Math.max(2, (r.top - r.bottom) * pageSize.scale)}px`,
    };
  }, [pageSize]);

  const dragRectToCss = useCallback(() => {
    if (!dragRect) return {};
    return {
      left: `${Math.min(dragRect.x0, dragRect.x1)}px`,
      top: `${Math.min(dragRect.y0, dragRect.y1)}px`,
      width: `${Math.abs(dragRect.x1 - dragRect.x0)}px`,
      height: `${Math.abs(dragRect.y1 - dragRect.y0)}px`,
    };
  }, [dragRect]);

  const updateRectField = useCallback((field: keyof PdfRect, raw: string) => {
    const num = parseFloat(raw);
    if (Number.isNaN(num) || !pageSize) {
      setLinkRect(null);
      return;
    }
    setLinkRect((prev) => {
      const base: PdfRect = prev ?? { left: 0, top: pageSize.h, right: pageSize.w / 2, bottom: pageSize.h / 2 };
      const next: PdfRect = { ...base, [field]: round1(Math.max(0, Math.min(num, field === 'left' || field === 'right' ? pageSize.w : pageSize.h))) };
      if (next.left > next.right) {
        if (field === 'left') next.right = next.left;
        else next.left = next.right;
      }
      if (next.bottom > next.top) {
        if (field === 'top') next.bottom = next.top;
        else next.top = next.bottom;
      }
      return next;
    });
  }, [pageSize]);

  // ─── Link target validation ────────────────────────────────────────────────
  const urlValid = /^https?:\/\/.+/i.test(urlValue.trim());
  const targetPageNum = parseInt(targetPage, 10);
  const targetPageValid = Number.isFinite(targetPageNum) && targetPageNum >= 1 && targetPageNum <= pageCount;
  const targetValid = linkKind === 'url' ? urlValid : targetPageValid;
  const rectValid = !!linkRect && !!pageSize && linkRect.right - linkRect.left >= 2 && linkRect.top - linkRect.bottom >= 2;
  const canAddLink = rectValid && targetValid && currentPage >= 1 && currentPage <= pageCount;

  const handleAddLink = useCallback(() => {
    if (!canAddLink || !linkRect) return;
    const entry: LinkEntry = {
      id: idRef.current++,
      page: currentPage,
      kind: linkKind,
      url: urlValue.trim(),
      targetPage: Math.min(Math.max(1, targetPageNum || 1), pageCount),
      rect: { ...linkRect },
      // PDFCraft parity: LinkZoom and LinkStyle captured at add time.
      zoom: linkZoom === 'custom' ? `pct:${parseFloat(zoomPercent) || 100}` : linkZoom,
      style: {
        visible: linkVisible,
        color: linkColor,
        width: parseInt(linkWidth, 10) || 1,
        dashed: linkDashed,
        underline: linkUnderline,
        highlight: linkHighlight,
      },
    };
    setLinks((prev) => [...prev, entry]);
    setLinkRect(null);
  }, [canAddLink, linkRect, currentPage, linkKind, urlValue, targetPageNum, pageCount, linkZoom, zoomPercent, linkVisible, linkColor, linkWidth, linkDashed, linkUnderline, linkHighlight]);

  // ─── Remove-mode scan (pdf-lib low-level) ──────────────────────────────────
  const runScan = useCallback(async () => {
    if (!fileBytesRef.current || pageCount <= 0) return;
    setScanBusy(true);
    setError(null);
    try {
      const { PDFDocument, PDFName, PDFDict, PDFRef, PDFArray } = await import('pdf-lib');
      const src = await PDFDocument.load(fileBytesRef.current.slice(), { ignoreEncryption: true });
      const pages = src.getPages();
      const counts: number[] = [];
      const items: ScanLinkItem[] = [];
      // Page refs → page numbers, for resolving /Dest [pageRef /Fit] targets.
      const refPages = new Map<string, number>();
      pages.forEach((p, idx) => refPages.set(p.ref.toString(), idx + 1));
      const linkName = PDFName.of('Link');
      for (let i = 0; i < pages.length; i += 1) {
        let n = 0;
        try {
          const annots = pages[i].node.Annots();
          if (annots) {
            for (let j = 0; j < annots.size(); j += 1) {
              try {
                const dict = annots.lookup(j, PDFDict);
                if (dict && dict.get(PDFName.of('Subtype')) === linkName) {
                  n += 1;
                  // PDFCraft link_list parity: where each link goes.
                  let url: string | null = null;
                  let toPage: number | null = null;
                  try {
                    const action = dict.lookupMaybe(PDFName.of('A'), PDFDict);
                    const uri = action?.get(PDFName.of('URI'));
                    if (uri) url = uri.toString().replace(/^\(|\)$/g, '');
                  } catch {
                    url = null;
                  }
                  if (url === null) {
                    try {
                      const dest = dict.get(PDFName.of('Dest')) ?? dict.lookupMaybe(PDFName.of('A'), PDFDict)?.get(PDFName.of('D'));
                      const destArr = dest ? dict.context.lookupMaybe(dest, PDFArray) : undefined;
                      const first = destArr?.get(0);
                      if (first instanceof PDFRef) toPage = refPages.get(first.toString()) ?? null;
                    } catch {
                      toPage = null;
                    }
                  }
                  items.push({ page: i + 1, index: j, url, toPage });
                }
              } catch {
                // unreadable annotation — skip it
              }
            }
          }
        } catch {
          // page has no readable /Annots
        }
        counts.push(n);
      }
      setScanCounts(counts);
      setScanItems(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The scan failed — try a different PDF.');
    } finally {
      setScanBusy(false);
    }
  }, [pageCount]);

  useEffect(() => {
    if (mode === 'remove' && scanCounts === null && !scanBusy && pageCount > 0 && fileBytesRef.current) {
      runScan();
    }
  }, [mode, scanCounts, scanBusy, pageCount, runScan]);

  const totalLinks = scanCounts ? scanCounts.reduce((a, b) => a + b, 0) : 0;
  const pagesWithLinks = scanCounts ? scanCounts.filter((n) => n > 0).length : 0;

  const toggleRemovePage = useCallback((pageNo: number) => {
    setRemoveAll(false);
    setRemovePages((prev) => (prev.includes(pageNo) ? prev.filter((p) => p !== pageNo) : [...prev, pageNo].sort((a, b) => a - b)));
  }, []);

  const handleRemoveAll = useCallback(() => {
    setRemoveAll(true);
    setRemovePages([]);
  }, []);

  // ─── Save PDF: removals first, then adds ───────────────────────────────────
  const individualRemovals = scanItems ? scanItems.some((it) => removeIndividual[`${it.page}-${it.index}`]) : Object.values(removeIndividual).some(Boolean);
  const hasChanges = links.length > 0 || removeAll || removePages.length > 0 || individualRemovals;
  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || !hasChanges;

  const handleSave = useCallback(async () => {
    if (!originalFile || !fileBytesRef.current || pageCount <= 0) return;
    setError(null);
    setIsProcessing(true);
    setHasResult(false);
    try {
      const { PDFDocument, PDFName, PDFArray, PDFDict, PDFNumber, PDFString, PDFNull } = await import('pdf-lib');
      const src = await PDFDocument.load(fileBytesRef.current.slice(), { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const pages = src.getPages();
      const ctx = src.context;
      const linkName = PDFName.of('Link');

      // 1) Removals — filter /Annots arrays on the chosen pages, plus any
      // individually ticked links (PDFCraft link_delete parity).
      const indSet = new Set(Object.keys(removeIndividual).filter((k) => removeIndividual[k]));
      let removedCount = 0;
      const scopeAll = removeAll;
      for (let i = 0; i < pages.length; i += 1) {
        const pageNo = i + 1;
        const pageScoped = scopeAll || removePages.includes(pageNo);
        if (!pageScoped && !indSet.size) continue;
        let annots;
        try {
          annots = pages[i].node.Annots();
        } catch {
          annots = undefined;
        }
        if (!annots || annots.size() === 0) continue;
        const kept: unknown[] = [];
        for (let j = 0; j < annots.size(); j += 1) {
          let obj: unknown;
          try {
            obj = annots.get(j);
          } catch {
            continue;
          }
          let isLink = false;
          try {
            const dict = annots.lookup(j, PDFDict);
            isLink = !!dict && dict.get(PDFName.of('Subtype')) === linkName;
          } catch {
            isLink = false;
          }
          const drop = isLink && (pageScoped || indSet.has(`${pageNo}-${j}`));
          if (drop) removedCount += 1;
          else kept.push(obj);
        }
        if (kept.length === annots.size()) continue; // nothing removed on this page
        if (kept.length === 0) {
          try {
            pages[i].node.delete(PDFName.of('Annots'));
          } catch {
            // key already gone
          }
        } else {
          const arr = PDFArray.withContext(ctx);
          for (const obj of kept) arr.push(obj as never);
          pages[i].node.set(PDFName.of('Annots'), arr);
        }
      }

      // 2) Adds — standard /Link annotation dicts
      for (const l of links) {
        const page = pages[l.page - 1];
        if (!page) continue;
        const rect = PDFArray.withContext(ctx);
        rect.push(PDFNumber.of(l.rect.left));
        rect.push(PDFNumber.of(l.rect.bottom));
        rect.push(PDFNumber.of(l.rect.right));
        rect.push(PDFNumber.of(l.rect.top));
        const annot = PDFDict.withContext(ctx);
        annot.set(PDFName.of('Type'), PDFName.of('Annot'));
        annot.set(PDFName.of('Subtype'), PDFName.of('Link'));
        annot.set(PDFName.of('Rect'), rect);
        const border = PDFArray.withContext(ctx);
        border.push(PDFNumber.of(0));
        border.push(PDFNumber.of(0));
        border.push(PDFNumber.of(0));
        annot.set(PDFName.of('Border'), border);
        annot.set(PDFName.of('F'), PDFNumber.of(4));
        if (l.kind === 'url') {
          const action = PDFDict.withContext(ctx);
          action.set(PDFName.of('S'), PDFName.of('URI'));
          action.set(PDFName.of('URI'), PDFString.of(l.url));
          annot.set(PDFName.of('A'), action);
        } else {
          const dest = PDFArray.withContext(ctx);
          dest.push(page.ref);
          // PDFCraft LinkZoom parity: explicit destination kinds (ISO 32000-2
          // Table 149). Nulls keep the reader's position in that direction.
          const z = l.zoom ?? 'fit_page';
          if (z === 'fit_width') {
            dest.push(PDFName.of('FitH'));
            dest.push(PDFNull);
          } else if (z === 'fit_height') {
            dest.push(PDFName.of('FitV'));
            dest.push(PDFNull);
          } else if (z === 'fit_visible') {
            dest.push(PDFName.of('FitB'));
          } else if (z === 'inherit') {
            dest.push(PDFName.of('XYZ'));
            dest.push(PDFNull);
            dest.push(PDFNull);
            dest.push(PDFNull);
          } else if (z === 'actual') {
            dest.push(PDFName.of('XYZ'));
            dest.push(PDFNull);
            dest.push(PDFNull);
            dest.push(PDFNumber.of(1));
          } else if (z.startsWith('pct:')) {
            const pct = Math.min(6400, Math.max(1, parseFloat(z.slice(4)) || 100));
            dest.push(PDFName.of('XYZ'));
            dest.push(PDFNull);
            dest.push(PDFNull);
            dest.push(PDFNumber.of(pct / 100));
          } else {
            dest.push(PDFName.of('Fit'));
          }
          annot.set(PDFName.of('Dest'), dest);
        }
        // PDFCraft LinkStyle parity: border (/BS), colour (/C) and highlight (/H).
        const st = l.style;
        if (st) {
          const bs = PDFDict.withContext(ctx);
          bs.set(PDFName.of('W'), PDFNumber.of(st.visible ? Math.min(12, Math.max(0.5, st.width)) : 0));
          bs.set(PDFName.of('S'), PDFName.of(st.dashed ? 'D' : st.underline ? 'U' : 'S'));
          if (st.dashed) {
            const dashArr = PDFArray.withContext(ctx);
            dashArr.push(PDFNumber.of(3));
            bs.set(PDFName.of('D'), dashArr);
          }
          annot.set(PDFName.of('BS'), bs);
          const cArr = PDFArray.withContext(ctx);
          const cc = hexToRgb01(st.color);
          cArr.push(PDFNumber.of(cc[0]));
          cArr.push(PDFNumber.of(cc[1]));
          cArr.push(PDFNumber.of(cc[2]));
          annot.set(PDFName.of('C'), cArr);
          annot.set(PDFName.of('H'), PDFName.of(st.highlight === 'none' ? 'N' : st.highlight === 'outline' ? 'O' : st.highlight === 'inset' ? 'P' : 'I'));
        }
        const ref = ctx.register(annot);
        let annots;
        try {
          annots = page.node.Annots();
        } catch {
          annots = undefined;
        }
        if (!annots) {
          const arr = PDFArray.withContext(ctx);
          arr.push(ref);
          page.node.set(PDFName.of('Annots'), arr);
        } else {
          annots.push(ref);
        }
      }

      const outBytes = await src.save({ useObjectStreams: true });
      setSaveSummary({ removed: removedCount, added: links.length });
      setResultBytes(new Uint8Array(outBytes));
      setResultName(
        originalFile.name.replace(/\.pdf$/i, '') + (links.length > 0 ? '-linked.pdf' : '-links-removed.pdf')
      );
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      closeSettingsNow();
    }
  }, [originalFile, pageCount, removeAll, removePages, links, removeIndividual]);

  // ─── PDFCraft links_from_urls: make links for web addresses found in the text ───
  const runAutoLinks = useCallback(async () => {
    if (!fileBytesRef.current || pageCount <= 0) return;
    setAutoLinkBusy(true);
    setError(null);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const task = pdfjsLib.getDocument({ data: fileBytesRef.current.slice(), disableRange: true, disableStream: true });
      const doc = await task.promise;
      const newLinks: LinkEntry[] = [];
      const existing = new Set(links.map((l) => `${l.page}:${l.rect.left},${l.rect.bottom},${l.rect.right},${l.rect.top}:${l.url}`));
      for (let p = 1; p <= doc.numPages; p += 1) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const items = (textContent.items as unknown as Array<{ str?: string; width?: number; height?: number; transform?: number[] }>) || [];
        for (const it of items) {
          const s = it.str || '';
          if (s.length < 7) continue;
          for (const m of findUrlRanges(s)) {
            const len = Math.max(1, s.length);
            const tr = it.transform || [1, 0, 0, 1, 0, 0];
            const tx = tr[4] ?? 0;
            const ty = tr[5] ?? 0;
            const w = Math.max(it.width || 0, 4);
            const h = Math.max(Math.hypot(tr[2] ?? 0, tr[3] ?? 0) || it.height || 10, 6);
            const descent = Math.max(h * 0.25, 1.5);
            const x0 = tx + (m.start / len) * w - 1;
            const x1 = tx + (m.end / len) * w + 1;
            const rect: PdfRect = {
              left: Math.max(0, round1(x0)),
              right: Math.min(viewport.width, round1(x1)),
              bottom: Math.max(0, round1(ty - descent - 1)),
              top: Math.min(viewport.height, round1(ty + h * 0.85)),
            };
            const key = `${p}:${rect.left},${rect.bottom},${rect.right},${rect.top}:${m.url}`;
            if (existing.has(key)) continue;
            existing.add(key);
            newLinks.push({
              id: idRef.current++,
              page: p,
              kind: 'url',
              url: m.url,
              targetPage: 1,
              rect,
              zoom: 'fit_page',
              style: { visible: linkVisible, color: linkColor, width: parseInt(linkWidth, 10) || 1, dashed: linkDashed, underline: linkUnderline, highlight: linkHighlight },
            });
          }
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      await task.destroy();
      if (newLinks.length === 0) {
        setError('No web addresses were found in the text. Nothing was queued.');
      } else {
        setLinks((prev) => [...prev, ...newLinks]);
        setAutoLinkFound(newLinks.length);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The text scan failed — try a different PDF.');
    } finally {
      setAutoLinkBusy(false);
    }
  }, [fileBytesRef, pageCount, links, linkVisible, linkColor, linkWidth, linkDashed, linkUnderline, linkHighlight]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'links.pdf';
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
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setLinks([]);
    setLinkRect(null);
    setScanCounts(null);
    setRemoveAll(false);
    setRemovePages([]);
    setMode('add');
    setCurrentPage(1);
    setPageSize(null);
    setScanItems(null);
    setRemoveIndividual({});
    setAutoLinkFound(null);
  }, [resetResult]);

  const currentPageLinks = links.filter((l) => l.page === currentPage);
  const scopeHint = removeAll
    ? `All ${totalLinks} link${totalLinks === 1 ? '' : 's'} on every page will be removed.`
    : removePages.length > 0
      ? `Links on ${removePages.length} page${removePages.length === 1 ? '' : 's'} will be removed.`
      : mode === 'remove'
        ? 'Pick pages below, or remove everything at once.'
        : `${links.length} link${links.length === 1 ? '' : 's'} ready to add.`;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Link2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Link Editor"
            tagline="Drag a box on any page to add a clickable link — to a web address or to another page — or scan the whole file and strip every existing link out. Live preview, exact PDF-point control. 100% browser-based — your PDF never leaves your device."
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
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Saved</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Links</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">
                          {saveSummary ? `+${saveSummary.added} / -${saveSummary.removed}` : '—'}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-center text-muted-foreground">
                      {saveSummary && saveSummary.added > 0
                        ? `${saveSummary.added} link${saveSummary.added === 1 ? ' was' : 's were'} added.`
                        : null}
                      {saveSummary && saveSummary.added > 0 && saveSummary.removed > 0 ? ' ' : null}
                      {saveSummary && saveSummary.removed > 0
                        ? `${saveSummary.removed} link${saveSummary.removed === 1 ? ' was' : 's were'} removed.`
                        : null}
                      {saveSummary && saveSummary.added === 0 && saveSummary.removed === 0
                        ? 'No link changes were needed.'
                        : null}
                    </p>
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
                <PdfToolNavRail activeHref="/pdf-links/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 links-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .links-workspace button, .links-workspace div, .links-workspace canvas, .links-workspace aside { border-radius: 0 !important; }
                    .links-workspace { overflow: hidden !important; }
                    .links-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .links-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .links-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .links-workspace > div > div:first-child,
                    .links-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .links-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .links-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .links-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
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
                    title="PDF Link Editor"
                    icon={<Link2 className="h-5 w-5" />}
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
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={scopeHint}
                    leftPane={
                      <div ref={canvasWrapRef} className="flex flex-col h-full w-full min-h-0 items-center justify-center gap-3 overflow-y-auto p-3 sm:p-4">
                        <div className="w-full max-w-3xl">
                          {/* Page canvas + link overlays */}
                          <div className="relative mx-auto" style={{ width: 'fit-content', maxWidth: '100%' }}>
                            {rendering && !pageSize && (
                              <div className="flex items-center justify-center h-72 w-72 max-w-full rounded border border-border/60 bg-card">
                                <Loader2 className="h-7 w-7 animate-spin text-primary" />
                              </div>
                            )}
                            <canvas
                              ref={canvasRef}
                              className="block max-w-full h-auto border border-border/60 bg-white shadow-sm"
                              style={{ display: rendering && !pageSize ? 'none' : 'block' }}
                            />
                            {pageSize && (
                              <div
                                className={'absolute inset-0 touch-none select-none' + (mode === 'add' ? ' cursor-crosshair' : '')}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerUp}
                                aria-hidden="true"
                              >
                                {/* Committed links on this page */}
                                {currentPageLinks.map((l) => (
                                  <div
                                    key={l.id}
                                    className="absolute border-2 border-dashed border-emerald-600 bg-emerald-500/10 pointer-events-none"
                                    style={rectToCss(l.rect)}
                                  >
                                    <span className="absolute -top-[18px] left-0 whitespace-nowrap rounded-sm bg-emerald-600 px-1 py-px text-[9px] font-bold text-white">
                                      {l.kind === 'url' ? 'URL' : `Page ${l.targetPage}`}
                                    </span>
                                  </div>
                                ))}
                                {/* Draft rect from the coordinate inputs */}
                                {linkRect && !dragRect && (
                                  <div
                                    className="absolute border-2 border-dashed border-primary bg-primary/10 pointer-events-none"
                                    style={rectToCss(linkRect)}
                                  />
                                )}
                                {/* Live drag preview */}
                                {dragRect && (
                                  <div
                                    className="absolute border-2 border-dashed border-primary bg-primary/15 pointer-events-none"
                                    style={dragRectToCss()}
                                  />
                                )}
                              </div>
                            )}
                          </div>

                          {/* Page navigation */}
                          <div className="mt-3 flex items-center justify-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 min-w-9 px-2"
                              disabled={currentPage <= 1 || rendering}
                              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                              aria-label="Previous page"
                            >
                              <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <span className="sr-only">Page number</span>
                              Page
                              <Input
                                type="number"
                                min={1}
                                max={pageCount}
                                value={currentPage}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  if (Number.isFinite(n)) setCurrentPage(Math.min(Math.max(1, n), pageCount));
                                }}
                                className="h-9 w-16 text-center text-sm"
                                aria-label="Current page number"
                              />
                              of {pageCount}
                            </label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 min-w-9 px-2"
                              disabled={currentPage >= pageCount || rendering}
                              onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                              aria-label="Next page"
                            >
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                            {rendering && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                          </div>
                          {mode === 'add' && (
                            <p className="mt-2 text-center text-[11px] text-muted-foreground">
                              {pageSize
                                ? 'Drag a rectangle on the page to place the link box.'
                                : 'The page preview is loading.'}
                            </p>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* MODE */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground">Mode</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">Add new links, or remove the ones already in the file.</p>
                          <div className="flex flex-wrap">
                            <PdfPillSelect<'add' | 'remove'>
                              value={mode}
                              onChange={(v) => {
                                setMode(v);
                                if (v === 'add') setLinkRect(null);
                              }}
                              options={[
                                { value: 'add', label: 'Add a link', icon: <Link2 className="h-3.5 w-3.5" /> },
                                { value: 'remove', label: 'Remove links', icon: <Eraser className="h-3.5 w-3.5" /> },
                              ]}
                            />
                          </div>
                        </div>

                        {mode === 'add' ? (
                          <>
                            {/* LINK TYPE */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground">Link Type</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">What happens when someone clicks the link.</p>
                              <div className="flex flex-wrap">
                                <PdfPillSelect<'url' | 'page'>
                                  value={linkKind}
                                  onChange={(v) => setLinkKind(v)}
                                  options={[
                                    { value: 'url', label: 'Open a web address', icon: <Globe className="h-3.5 w-3.5" /> },
                                    { value: 'page', label: 'Go to a page', icon: <FileText className="h-3.5 w-3.5" /> },
                                  ]}
                                />
                              </div>
                            </div>

                            {/* TARGET */}
                            {linkKind === 'url' ? (
                              <div>
                                <label htmlFor="link-url" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Web Address</label>
                                <Input
                                  id="link-url"
                                  value={urlValue}
                                  onChange={(e) => setUrlValue(e.target.value)}
                                  placeholder="https://example.com"
                                  className="h-9 text-sm"
                                  inputMode="url"
                                  autoComplete="off"
                                />
                                {urlValue.trim().length > 0 && !urlValid && (
                                  <p className="text-[11px] mt-1 text-red-500">
                                    The address must start with http:// or https://.
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div>
                                <label htmlFor="link-page" className="block text-xs font-bold uppercase tracking-wide text-foreground mb-1">Target Page</label>
                                <Input
                                  id="link-page"
                                  type="number"
                                  min={1}
                                  max={pageCount}
                                  value={targetPage}
                                  onChange={(e) => setTargetPage(e.target.value)}
                                  placeholder={`1 to ${pageCount}`}
                                  className="h-9 text-sm"
                                />
                                {targetPage.trim().length > 0 && !targetPageValid && (
                                  <p className="text-[11px] mt-1 text-red-500">
                                    Enter a page number between 1 and {pageCount}.
                                  </p>
                                )}
                              </div>
                            )}

                            {/* ZOOM — PDFCraft LinkZoom parity: how the target page opens */}
                            {linkKind === 'page' && (
                              <div>
                                <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Where the page opens</div>
                                <PdfPillSelect<'fit_page' | 'fit_width' | 'fit_height' | 'fit_visible' | 'inherit' | 'actual' | 'custom'>
                                  value={linkZoom}
                                  onChange={(v) => setLinkZoom(v)}
                                  options={[
                                    { value: 'fit_page', label: 'Fit whole page' },
                                    { value: 'fit_width', label: 'Fit width' },
                                    { value: 'fit_height', label: 'Fit height' },
                                    { value: 'fit_visible', label: 'Fit visible content' },
                                    { value: 'inherit', label: 'Keep the reader zoom' },
                                    { value: 'actual', label: '100% actual size' },
                                    { value: 'custom', label: 'Custom zoom' },
                                  ]}
                                />
                                {linkZoom === 'custom' && (
                                  <div className="mt-2 flex items-center gap-2">
                                    <Input
                                      id="link-zoom-pct"
                                      type="number"
                                      min={1}
                                      max={6400}
                                      value={zoomPercent}
                                      onChange={(e) => setZoomPercent(e.target.value)}
                                      className="h-9 w-28 text-sm"
                                      aria-label="Custom zoom percentage"
                                    />
                                    <span className="text-[11px] text-muted-foreground">% zoom (1 to 6400)</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* APPEARANCE — PDFCraft LinkStyle parity */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground">Link Appearance</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">
                                Acrobat draws a thin line around the box when it is visible. Choose how it looks and what happens on a click.
                              </p>
                              <label className="flex items-center gap-2 mb-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={linkVisible}
                                  onChange={(e) => setLinkVisible(e.target.checked)}
                                  className="h-4 w-4 accent-[var(--primary)]"
                                  aria-label="Show a visible border around the link"
                                />
                                <span className="text-xs font-medium text-foreground">Visible border (off = invisible link)</span>
                              </label>
                              {linkVisible && (
                                <>
                                  <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <label className="text-[11px] font-bold text-muted-foreground" htmlFor="link-color">Border color</label>
                                    <input
                                      id="link-color"
                                      type="color"
                                      value={linkColor}
                                      onChange={(e) => setLinkColor(e.target.value)}
                                      className="h-9 w-14 rounded border border-border/60 bg-background p-1"
                                      aria-label="Link border color"
                                    />
                                    <label className="text-[11px] font-bold text-muted-foreground" htmlFor="link-width">Width</label>
                                    <PdfPillSelect<'1' | '2' | '3'>
                                      value={linkWidth}
                                      onChange={(v) => setLinkWidth(v)}
                                      options={[
                                        { value: '1', label: 'Thin' },
                                        { value: '2', label: 'Medium' },
                                        { value: '3', label: 'Thick' },
                                      ]}
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 mb-2">
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={linkDashed}
                                        onChange={(e) => setLinkDashed(e.target.checked)}
                                        className="h-4 w-4 accent-[var(--primary)]"
                                        aria-label="Dashed border"
                                      />
                                      <span className="text-xs font-medium text-foreground">Dashed</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={linkUnderline}
                                        onChange={(e) => setLinkUnderline(e.target.checked)}
                                        className="h-4 w-4 accent-[var(--primary)]"
                                        aria-label="Underline border style"
                                      />
                                      <span className="text-xs font-medium text-foreground">Underline</span>
                                    </label>
                                  </div>
                                </>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold text-muted-foreground">Click highlight</span>
                                <PdfPillSelect<'none' | 'invert' | 'outline' | 'inset'>
                                  value={linkHighlight}
                                  onChange={(v) => setLinkHighlight(v)}
                                  options={[
                                    { value: 'none', label: 'None' },
                                    { value: 'invert', label: 'Invert' },
                                    { value: 'outline', label: 'Outline' },
                                    { value: 'inset', label: 'Inset' },
                                  ]}
                                />
                              </div>
                            </div>

                            {/* AUTO-LINK — PDFCraft links_from_urls parity */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Auto-link web addresses</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">
                                Scans every page for http://, https://, www. and e-mail addresses written as text, and queues a clickable link over each one.
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={runAutoLinks}
                                  disabled={autoLinkBusy}
                                  className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-background px-3 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
                                >
                                  {autoLinkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
                                  {autoLinkBusy ? 'Scanning text…' : 'Find addresses in text'}
                                </button>
                                {autoLinkFound !== null && (
                                  <span className="text-[11px] font-semibold text-primary">{autoLinkFound} link{autoLinkFound === 1 ? '' : 's'} queued below</span>
                                )}
                              </div>
                            </div>

                            {/* POSITION */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground">Link Position</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">
                                Drag on the page preview, or type exact numbers. Units are PDF points (72 per inch), measured from the bottom-left corner.
                              </p>
                              {pageSize ? (
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label htmlFor="rect-left" className="block text-[10px] font-bold text-muted-foreground mb-0.5">LEFT</label>
                                    <Input
                                      id="rect-left"
                                      type="number"
                                      value={linkRect ? linkRect.left : ''}
                                      onChange={(e) => updateRectField('left', e.target.value)}
                                      className="h-9 text-sm"
                                      aria-label="Left edge in PDF points"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="rect-top" className="block text-[10px] font-bold text-muted-foreground mb-0.5">TOP</label>
                                    <Input
                                      id="rect-top"
                                      type="number"
                                      value={linkRect ? linkRect.top : ''}
                                      onChange={(e) => updateRectField('top', e.target.value)}
                                      className="h-9 text-sm"
                                      aria-label="Top edge in PDF points"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="rect-right" className="block text-[10px] font-bold text-muted-foreground mb-0.5">RIGHT</label>
                                    <Input
                                      id="rect-right"
                                      type="number"
                                      value={linkRect ? linkRect.right : ''}
                                      onChange={(e) => updateRectField('right', e.target.value)}
                                      className="h-9 text-sm"
                                      aria-label="Right edge in PDF points"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="rect-bottom" className="block text-[10px] font-bold text-muted-foreground mb-0.5">BOTTOM</label>
                                    <Input
                                      id="rect-bottom"
                                      type="number"
                                      value={linkRect ? linkRect.bottom : ''}
                                      onChange={(e) => updateRectField('bottom', e.target.value)}
                                      className="h-9 text-sm"
                                      aria-label="Bottom edge in PDF points"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-muted-foreground">Available once the page preview has loaded.</p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <PdfAddButton label="Add link" onClick={handleAddLink} disabled={!canAddLink} />
                              {linkRect && (
                                <button
                                  type="button"
                                  onClick={() => setLinkRect(null)}
                                  className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2"
                                >
                                  Clear box
                                </button>
                              )}
                            </div>

                            {/* QUEUED LINKS */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1.5">
                                Links to Add ({links.length})
                              </div>
                              {links.length === 0 ? (
                                <p className="text-[11px] text-muted-foreground">
                                  Nothing yet. Draw a box on the page, choose a target, then click &quot;Add link&quot;.
                                </p>
                              ) : (
                                <div className="max-h-48 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
                                  {links.map((l) => (
                                    <div key={l.id} className="flex items-center gap-2 px-2.5 py-2">
                                      <span className="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                                        p.{l.page}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[11px] font-semibold text-foreground truncate">
                                          {l.kind === 'url' ? l.url : `Jump to page ${l.targetPage}`}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                          {Math.round(l.rect.left)}, {Math.round(l.rect.bottom)} → {Math.round(l.rect.right)}, {Math.round(l.rect.top)} pt
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setLinks((prev) => prev.filter((x) => x.id !== l.id))}
                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                        aria-label={`Remove link to ${l.kind === 'url' ? l.url : `page ${l.targetPage}`}`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            {/* REMOVE MODE */}
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground">Found Links</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 mb-1.5">
                                Every page was scanned for link annotations.
                              </p>
                              {scanBusy ? (
                                <div className="flex items-center gap-2 py-2">
                                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                  <span className="text-xs text-muted-foreground">Scanning {pageCount} pages…</span>
                                </div>
                              ) : scanCounts ? (
                                <>
                                  <div className="rounded border border-border/60 bg-card px-3 py-2 mb-2">
                                    <div className="text-sm font-bold text-foreground">
                                      {totalLinks} link{totalLinks === 1 ? '' : 's'} on {pagesWithLinks} page{pagesWithLinks === 1 ? '' : 's'}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={runScan}
                                      className="text-[11px] text-muted-foreground hover:text-primary underline underline-offset-2"
                                    >
                                      Scan again
                                    </button>
                                  </div>
                                  {totalLinks === 0 ? (
                                    <div className="flex items-start gap-2 rounded border border-border/60 bg-muted/40 p-3">
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                                        Good news — this PDF has no links to remove. You can switch to &quot;Add a link&quot; to add new ones.
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="max-h-56 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
                                      {scanCounts.map((n, i) =>
                                        n > 0 ? (
                                          <div key={i} className="flex items-center gap-2 px-2.5 py-2">
                                            <span className="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                                              p.{i + 1}
                                            </span>
                                            <div className="min-w-0 flex-1 text-[11px] font-semibold text-foreground">
                                              {n} link{n === 1 ? '' : 's'}
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => toggleRemovePage(i + 1)}
                                              className={
                                                'inline-flex h-9 items-center gap-1 shrink-0 rounded px-2 text-[10px] font-bold border transition-colors ' +
                                                (removeAll || removePages.includes(i + 1)
                                                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600/90'
                                                  : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/60')
                                              }
                                              aria-pressed={removeAll || removePages.includes(i + 1)}
                                              aria-label={`Toggle remove links on page ${i + 1}`}
                                            >
                                              {removeAll || removePages.includes(i + 1) ? 'Will remove' : 'Remove on page ' + (i + 1)}
                                            </button>
                                          </div>
                                        ) : null
                                      )}
                                    </div>
                                  )}
                                  {/* PDFCraft link_delete parity: pick single links to remove */}
                                  {scanItems && scanItems.length > 0 && !removeAll && (
                                    <div className="mt-2">
                                      <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Single links</div>
                                      <div className="max-h-40 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
                                        {scanItems.map((it) => {
                                          const key = `${it.page}-${it.index}`;
                                          const on = !!removeIndividual[key];
                                          return (
                                            <label key={key} className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:bg-muted/40">
                                              <input
                                                type="checkbox"
                                                checked={on}
                                                onChange={(e) => setRemoveIndividual((prev) => ({ ...prev, [key]: e.target.checked }))}
                                                className="h-3.5 w-3.5 accent-[var(--primary)]"
                                                aria-label={`Remove link ${it.index + 1} on page ${it.page}`}
                                              />
                                              <span className="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">p.{it.page} #{it.index + 1}</span>
                                              <span className="min-w-0 flex-1 truncate text-[11px] text-foreground">
                                                {it.url ?? (it.toPage ? `Go to page ${it.toPage}` : 'In-document target')}
                                              </span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                  {totalLinks > 0 && (
                                    <button
                                      type="button"
                                      onClick={handleRemoveAll}
                                      className={
                                        'mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded border text-xs font-bold transition-colors ' +
                                        (removeAll
                                          ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600/90'
                                          : 'border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-500/10')
                                      }
                                      aria-pressed={removeAll}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                      {removeAll ? 'All links will be removed' : 'Remove ALL links'}
                                    </button>
                                  )}
                                </>
                              ) : (
                                <p className="text-[11px] text-muted-foreground">The scan is starting…</p>
                              )}
                            </div>
                            <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Only link annotations are removed. Other annotations — comments, highlights, form fields — are left untouched.
                              </p>
                            </div>
                          </>
                        )}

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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to Clickable Pages</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Edits Links in PDFs?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Edit Your PDF Links?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Add clickable boxes or strip old links. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Link2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-attachments/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Attachments</a>{' · '}
              <a href="/pdf-bookmarks/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Bookmarks</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-links/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
