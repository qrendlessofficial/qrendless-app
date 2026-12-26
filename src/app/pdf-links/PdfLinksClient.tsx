'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfPillSelect } from '@/components/shared/PdfToolWorkspace';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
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
  Move,
  X,
  Undo2,
  Redo2,
} from '@/components/shared/sprite-icons';
import {
  PdfSettingsSection,
  PdfSettingsPageNav,
  PdfSettingsZoom,
} from '@/components/shared/pdf-settings-controls';
import {
  extractPdfTextItems, findTextItemAt, type PdfTextItem,
} from '@/lib/pdf-text-items';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: MousePointerClick, title: 'Click Text to Link It', desc: 'Click any word on the page and type the address — exactly like adding a link in Word. Drag across a phrase to link the whole line, or drag an empty box anywhere else.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the annotations inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Eraser, title: 'Strip Old Links Fast', desc: 'The scanner walks every page, counts the link annotations it finds, and lets you remove all of them at once — or only the ones on the pages you pick.', color: 'from-amber-600 to-amber-500' },
  { icon: Layers, title: 'Every Link Editable', desc: 'Click any link box to move it, resize it, change its target, restyle its border, or delete it. Two kinds of links: open a web address or jump to a page.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Globe, name: 'Add a Source Link', desc: 'Click a citation line, paste the source URL, done — readers open it with one click.' },
  { icon: FileDown, name: 'Build a Simple Menu', desc: 'Turn a price list into a mini site map: each row links to the order form, the terms, or the contact page.' },
  { icon: MousePointerClick, name: 'Make a Cover Clickable', desc: 'Put a big link box over the cover artwork so the whole page works like a button in emailed PDFs.' },
  { icon: Eraser, name: 'Clean Up Exports', desc: 'Design tools often bake in dozens of dead or tracking links. Scan and strip them all in one pass before sharing.' },
  { icon: Search, name: 'Prepare Print Copies', desc: 'Links mean nothing on paper. Remove every link before sending a PDF to the print shop.' },
  { icon: FileText, name: 'Jump Links for Manuals', desc: 'Add "See page 12" boxes that actually jump to page 12 — handy for manuals, specs, and board packs.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The page opens in a clean preview.' },
  { icon: Link2, title: '2. Add or Remove Links', desc: 'Click any text and type the link, drag a box over any area, or switch to "Remove links" and pick which pages to clean.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF" — removals are applied first, then your new links are written in. Download the finished file. Nothing was ever uploaded.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF link editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit links in one PDF or a hundred — same free price forever.' },
  { q: 'How do I add a link to a PDF?', a: 'Upload your PDF, choose what the link does (open a web address or jump to a page), then click any text on the page and type the link in the small popup — or drag a rectangle anywhere to link a whole area. Click "Add link", add more if you like, then click "Save PDF" and download.' },
  { q: 'Can I remove all links from a PDF at once?', a: 'Yes. Switch to "Remove links" — the tool scans every page and counts the link annotations it finds. Click "Remove ALL links" to strip every one, or use the per-page buttons to remove links only on the pages you pick.' },
  { q: 'Can I move or edit a link after placing it?', a: 'Yes. Click any link box on the page to select it: drag to move it, pull the corner handle to resize it, change the target address, restyle the border, or press Delete to remove it. Everything is editable until you save.' },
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
  zoom?: string;
  style?: LinkStyleValue;
  /**
   * For links IMPORTED from the file: `page-index` of the original /Link
   * annotation inside its page's /Annots array (from the pdf-lib
   * enumeration). Deleting or editing such a link marks that key in
   * removeIndividual so the export pipeline drops the ORIGINAL annotation.
   * Absent for links created by the tool.
   */
  annKey?: string;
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

/** One /Link annotation position from the pdf-lib /Annots enumeration. */
interface ExistingLinkAnnot {
  /** Index inside the page's raw /Annots array (export removal key). */
  index: number;
  /** Indirect object number, or null for direct (non-reference) dicts. */
  objNum: number | null;
  /** Normalized [minX, minY, maxX, maxY] in PDF points, or null if unreadable. */
  rect: [number, number, number, number] | null;
}

/* Duck-typed pdf.js proxies (same approach as PdfPageThumbRail — no pdfjs
   type import needed). One document is opened per file and shared by the
   page preview, the thumbnail rail and the existing-link import. */
interface LinksPdfJsPage {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: unknown) => { promise: Promise<unknown> };
  cleanup: () => Promise<void> | void;
  getAnnotations: (o: { intent: string }) => Promise<unknown[]>;
}

interface LinksPdfJsDoc {
  numPages: number;
  getPage: (n: number) => Promise<LinksPdfJsPage>;
  getDestination: (name: string) => Promise<unknown>;
  getPageIndex: (ref: { num: number; gen: number }) => Promise<number>;
}

interface LinksLinkAnnotData {
  subtype?: string;
  annotationType?: number;
  id?: string;
  rect?: unknown;
  url?: unknown;
  dest?: unknown;
  borderStyle?: { width?: number; style?: string } | null;
}

/** "123R" → 123 (pdf.js annotation id for indirect refs; null otherwise). */
function parseAnnotObjNum(id: string): number | null {
  const m = /^(\d+)R/.exec(id);
  return m ? parseInt(m[1], 10) : null;
}

/** pdf-lib PDFArray of 4 numbers → normalized [minX, minY, maxX, maxY]. */
function readRectArray(arr: { size: () => number; get: (i: number) => unknown }): [number, number, number, number] | null {
  try {
    if (!arr || arr.size() < 4) return null;
    const n: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const v = arr.get(i) as { asNumber?: () => number } | undefined;
      const num = v && typeof v.asNumber === 'function' ? v.asNumber() : NaN;
      if (!Number.isFinite(num)) return null;
      n.push(num);
    }
    return [Math.min(n[0], n[2]), Math.min(n[1], n[3]), Math.max(n[0], n[2]), Math.max(n[1], n[3])];
  } catch {
    return null;
  }
}

/** Rect equality with a small tolerance (both from the same PDF /Rect). */
function rectsClose(a: [number, number, number, number], b: [number, number, number, number]): boolean {
  const eps = 0.05;
  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(a[i] - b[i]) > eps) return false;
  }
  return true;
}

/** Resolve a pdf.js link dest (named string or explicit array) to a 1-based page. */
async function resolveDestPage(doc: LinksPdfJsDoc, dest: unknown): Promise<number | null> {
  let d = dest;
  if (typeof d === 'string') {
    try {
      d = await doc.getDestination(d);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(d) || d.length < 1) return null;
  const first = d[0] as { num?: unknown; gen?: unknown } | undefined;
  if (
    first && typeof first === 'object' &&
    Number.isInteger(first.num) && (first.num as number) >= 0 &&
    Number.isInteger(first.gen) && (first.gen as number) >= 0
  ) {
    try {
      return (await doc.getPageIndex({ num: first.num as number, gen: first.gen as number })) + 1;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Smart URL auto-fix: bare domains get https://, bare e-mails get mailto:.
 * Anything that already carries a scheme (or does not look like a domain /
 * e-mail at all) is returned untouched — internal page-link targets never
 * reach this function (they live in LinkEntry.targetPage, not .url).
 */
function autoFixUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return s;
  // Bare e-mail address → mailto:
  if (/^[A-Za-z0-9._+%-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(s)) return `mailto:${s}`;
  // www.… → https://
  if (/^www\./i.test(s)) return `https://${s}`;
  // Bare domain (optionally with port and/or path/query) → https://
  if (/^[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}(:\d+)?(?:[/?#].*)?$/.test(s)) return `https://${s}`;
  return s;
}

type PageSize = { w: number; h: number; scale: number };

/** Security allowlist — only these URI schemes may ever be written to /A /URI. */
const SAFE_LINK_SCHEME_RE = /^(https?:\/\/|mailto:|tel:)/i;

const round1 = (n: number) => Math.round(n * 10) / 10;

// '#RRGGBB' → [r, g, b] in 0–1, as a link's /C colour array wants.
function hexToRgb01(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return [0, 0, 1];
  return [parseInt(m[0], 16) / 255, parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255];
}

// http(s)://…, www.… and bare e-mail addresses, mirroring the proven
// find_urls scanner. Brackets pair up inside an address; trailing
// punctuation stays with the sentence.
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
  const [linkRect, setLinkRect] = useState<PdfRect | null>(null); // pending rect (PDF pts)
  const [dragRect, setDragRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<number | null>(null);
  // Word-style text selection: rect chosen by clicking / dragging over text
  const [selectionSource, setSelectionSource] = useState<'text' | 'area' | null>(null);
  const [selectionLabel, setSelectionLabel] = useState<string | null>(null);
  const [popover, setPopover] = useState<{ left: number; top: number } | null>(null);
  const [popoverValue, setPopoverValue] = useState('');
  const [hoverRect, setHoverRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const hoverKeyRef = useRef('');

  // Remove-mode state
  const [scanCounts, setScanCounts] = useState<number[] | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [removeAll, setRemoveAll] = useState(false);
  const [removePages, setRemovePages] = useState<number[]>([]);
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

  // Shared pdf.js document — opened ONCE per file and reused by the page
  // preview, the page-thumbnail rail and the existing-link import.
  const [pdfDoc, setPdfDoc] = useState<LinksPdfJsDoc | null>(null);
  // Bumped after each successful file validation so re-opening a file with
  // the same page count still re-opens the shared document (deps change).
  const [fileEpoch, setFileEpoch] = useState(0);

  // Page preview
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  // View zoom multiplier over the fit scale (1 = fit). VIEW-ONLY: it scales the
  // on-screen preview + overlay math only — export/link geometry is untouched.
  const [zoom, setZoom] = useState(1);

  // Summary of the last save
  const [saveSummary, setSaveSummary] = useState<{ removed: number; added: number } | null>(null);
  // FEATURE 1: undo/redo snapshots of { links, removeIndividual } (max 40).
  const undoStackRef = useRef<Array<{ links: LinkEntry[]; removeIndividual: Record<string, boolean> }>>([]);
  const redoStackRef = useRef<Array<{ links: LinkEntry[]; removeIndividual: Record<string, boolean> }>>([]);
  const [historyMeta, setHistoryMeta] = useState({ u: 0, r: 0 });

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<null | {
    kind: 'rect' | 'textsel' | 'move-link' | 'resize-link';
    x0: number; y0: number; x1: number; y1: number; // overlay px
    startClientX?: number; startClientY?: number;
    orig?: PdfRect;
    linkId?: number;
  }>(null);
  const idRef = useRef(1);
  // Mirror of the links list for callbacks that must not re-create on every edit.
  const linksRef = useRef<LinkEntry[]>([]);
  linksRef.current = links;
  // Mirror of removeIndividual for the undo/redo snapshots.
  const removeIndividualRef = useRef<Record<string, boolean>>({});
  removeIndividualRef.current = removeIndividual;
  // Per-page /Annots enumeration (pdf-lib) — maps imported links to their
  // ORIGINAL annotation positions so deletions can remove them on export.
  const existingAnnotsRef = useRef<ExistingLinkAnnot[][] | null>(null);
  const renderTokenRef = useRef(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const pageBaseRef = useRef<{ w: number; h: number }>({ w: 612, h: 792 });
  const textItemsRef = useRef<Map<number, PdfTextItem[] | null>>(new Map());
  const popoverInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;

  const originalFile = files[0] ?? null;
  const selectedLink = selectedLinkId != null ? links.find((l) => l.id === selectedLinkId) ?? null : null;
  // Links-per-page counts for the thumbnail rail badges — page N shows how
  // many link entries live on it (existing imported links + tool-created).
  const linkCountForPage = (n: number) => links.reduce((c, l) => c + (l.page === n ? 1 : 0), 0);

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

  // ─── FEATURE 1: undo / redo history for link edits ────────────────────────
  const MAX_HISTORY = 40;
  const pushLinkHistory = useCallback(() => {
    undoStackRef.current = [
      ...undoStackRef.current.slice(-(MAX_HISTORY - 1)),
      { links: linksRef.current.map((l) => ({ ...l, rect: { ...l.rect }, style: l.style ? { ...l.style } : undefined })), removeIndividual: { ...removeIndividualRef.current } },
    ];
    redoStackRef.current = [];
    setHistoryMeta({ u: undoStackRef.current.length, r: 0 });
  }, []);
  const resetLinkHistory = useCallback(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistoryMeta({ u: 0, r: 0 });
  }, []);
  const undoLinks = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [...redoStackRef.current, { links: linksRef.current.map((l) => ({ ...l, rect: { ...l.rect }, style: l.style ? { ...l.style } : undefined })), removeIndividual: { ...removeIndividualRef.current } }];
    setLinks(prev.links);
    setRemoveIndividual(prev.removeIndividual);
    setHistoryMeta({ u: undoStackRef.current.length, r: redoStackRef.current.length });
  }, []);
  const redoLinks = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [...undoStackRef.current, { links: linksRef.current.map((l) => ({ ...l, rect: { ...l.rect }, style: l.style ? { ...l.style } : undefined })), removeIndividual: { ...removeIndividualRef.current } }];
    setLinks(next.links);
    setRemoveIndividual(next.removeIndividual);
    setHistoryMeta({ u: undoStackRef.current.length, r: redoStackRef.current.length });
  }, []);
  const canUndoLinks = historyMeta.u > 0;
  const canRedoLinks = historyMeta.r > 0;

  // Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z / Ctrl/Cmd+Y — skipped while typing.
  useEffect(() => {
    if (!originalFile || hasResult) return;
    const handler = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      if (k === 'z' && !e.shiftKey) undoLinks();
      else redoLinks();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [originalFile, hasResult, undoLinks, redoLinks]);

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

  const clearSelection = useCallback(() => {
    setLinkRect(null);
    setSelectionSource(null);
    setSelectionLabel(null);
    setPopover(null);
    setPopoverValue('');
    setHoverRect(null);
    hoverKeyRef.current = '';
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
    setZoom(1);
    setPageSize(null);
    setLinks([]);
    clearSelection();
    setSelectedLinkId(null);
    setScanCounts(null);
    setRemoveAll(false);
    setRemovePages([]);
    setMode('add');
    setRemoveIndividual({});
    resetLinkHistory();
    textItemsRef.current = new Map();
    existingAnnotsRef.current = null;
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRef } = await import('pdf-lib');
        const buf = await pdfs[0].arrayBuffer();
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;
        const doc = await PDFDocument.load(bytes.slice(), { ignoreEncryption: true });
        if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        setPageCount(doc.getPageCount());
        setFileEpoch((v) => v + 1);
        // Enumerate every page's /Annots array once. The positions of the
        // existing /Link annotations let the imported links delete/replace
        // the ORIGINAL annotations through the export removal pipeline.
        try {
          const perPage: ExistingLinkAnnot[][] = [];
          const linkName = PDFName.of('Link');
          const docPages = doc.getPages();
          for (let i = 0; i < docPages.length; i += 1) {
            const list: ExistingLinkAnnot[] = [];
            let annots;
            try {
              annots = docPages[i].node.Annots();
            } catch {
              annots = undefined;
            }
            if (annots) {
              for (let j = 0; j < annots.size(); j += 1) {
                try {
                  const raw = annots.get(j);
                  const dict = annots.lookup(j, PDFDict);
                  if (!dict || dict.get(PDFName.of('Subtype')) !== linkName) continue;
                  const rectArr = dict.lookupMaybe(PDFName.of('Rect'), PDFArray);
                  list.push({
                    index: j,
                    objNum: raw instanceof PDFRef ? parseInt(raw.tag, 10) : null,
                    rect: rectArr ? readRectArray(rectArr) : null,
                  });
                } catch {
                  // unreadable annotation — skip it
                }
              }
            }
            perPage.push(list);
          }
          existingAnnotsRef.current = perPage;
        } catch {
          existingAnnotsRef.current = null;
        }
      } catch (err) {
        fileBytesRef.current = null;
        setPageCount(0);
        setError(err instanceof Error ? err.message : 'That PDF could not be opened. Try a different file.');
      }
    })();
  }, [resetResult, clearSelection, resetLinkHistory]);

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

  // Re-render the preview when the window is resized — now handled by the
  // ResizeObserver fit pipeline below (any container change, not just window
  // resize) — same-to-same with pdf-edit-engine.

  // ─── Shared pdf.js document: opened ONCE per file, reused by the page
  //     preview, the page-thumbnail rail and the existing-link import. ────────
  useEffect(() => {
    if (pageCount <= 0 || hasResult || !fileBytesRef.current) return;
    let cancelled = false;
    let task: { destroy: () => Promise<void> } | null = null;
    (async () => {
      try {
        const pdfjsLib = await loadPdfjs();
        const bytesNow = fileBytesRef.current;
        if (!bytesNow || cancelled) return;
        const t = pdfjsLib.getDocument({ data: bytesNow.slice(), disableRange: true, disableStream: true });
        task = t;
        const doc = (await t.promise) as unknown as LinksPdfJsDoc;
        if (cancelled || !fileBytesRef.current) {
          try { await t.destroy(); } catch { /* ignore */ }
          return;
        }
        setPdfDoc(doc);
        // ─── Auto-load the PDF's existing /Link annotations into the LINKS
        //     list and the page overlay so they can be inspected, edited,
        //     moved or deleted like tool-created links. ───
        try {
          const loaded: LinkEntry[] = [];
          for (let p = 1; p <= doc.numPages; p += 1) {
            if (cancelled) return;
            const page = await doc.getPage(p);
            const vp = page.getViewport({ scale: 1 });
            let annots: unknown[] = [];
            try {
              annots = await page.getAnnotations({ intent: 'display' });
            } catch {
              annots = [];
            }
            const idxList = existingAnnotsRef.current?.[p - 1];
            const used = new Set<number>();
            for (const raw of annots) {
              const a = raw as LinksLinkAnnotData;
              if (a.subtype !== 'Link' && a.annotationType !== 2) continue;
              const r = Array.isArray(a.rect) ? (a.rect as number[]) : null;
              if (!r || r.length < 4 || !r.every((n) => Number.isFinite(n))) continue;
              const url = typeof a.url === 'string' && a.url ? a.url : '';
              const toPage = url ? null : await resolveDestPage(doc, a.dest);
              if (!url && toPage == null) continue; // named actions / JS targets have no editable form
              const left = Math.max(0, Math.min(vp.width, r[0]));
              const right = Math.max(0, Math.min(vp.width, r[2]));
              const top = Math.max(0, Math.min(vp.height, Math.max(r[1], r[3])));
              const bottom = Math.max(0, Math.min(vp.height, Math.min(r[1], r[3])));
              if (right - left < 1 || top - bottom < 1) continue;
              // Match this annotation against the pdf-lib /Annots enumeration
              // (object number first, rect as fallback) so deleting or editing
              // it marks the ORIGINAL annotation for removal at export time.
              let annKey: string | undefined;
              if (idxList && idxList.length > 0) {
                const aNum = typeof a.id === 'string' ? parseAnnotObjNum(a.id) : null;
                const aRect: [number, number, number, number] = [r[0], r[1], r[2], r[3]];
                let hit = -1;
                if (aNum != null) {
                  for (let i = 0; i < idxList.length; i += 1) {
                    if (used.has(i)) continue;
                    if (idxList[i].objNum != null && idxList[i].objNum === aNum) { hit = i; break; }
                  }
                }
                if (hit < 0) {
                  for (let i = 0; i < idxList.length; i += 1) {
                    if (used.has(i)) continue;
                    const eRect = idxList[i].rect;
                    if (eRect && rectsClose(eRect, aRect)) { hit = i; break; }
                  }
                }
                if (hit >= 0) {
                  used.add(hit);
                  annKey = `${p}-${idxList[hit].index}`;
                }
              }
              loaded.push({
                id: idRef.current++,
                page: p,
                kind: url ? 'url' : 'page',
                url,
                targetPage: toPage ?? 1,
                rect: { left: round1(left), right: round1(right), top: round1(top), bottom: round1(bottom) },
                zoom: 'fit_page',
                style: {
                  visible: (a.borderStyle?.width ?? 0) > 0,
                  color: '#0000FF',
                  width: Math.min(3, Math.max(1, Math.round(a.borderStyle?.width ?? 1) || 1)),
                  dashed: a.borderStyle?.style === 'dashed',
                  underline: a.borderStyle?.style === 'underline',
                  highlight: 'none',
                },
                annKey,
              });
            }
            try { await page.cleanup(); } catch { /* ignore */ }
          }
          if (!cancelled && loaded.length > 0) setLinks((prev) => [...prev, ...loaded]);
        } catch {
          // annotation import is best-effort — never block the preview
        }
      } catch (err) {
        if (!cancelled) {
          setRendering(false);
          setError(err instanceof Error ? err.message : 'The page preview could not be rendered.');
        }
      }
    })();
    return () => {
      cancelled = true;
      setPdfDoc(null);
      if (task) { try { void task.destroy(); } catch { /* ignore */ } }
    };
  }, [pageCount, hasResult, fileEpoch]);

  // ─── Page preview rendering (pdf.js, reuses the shared document) ───────────
  // Same-to-same fit pipeline with pdf-edit-engine: measured fit scale from
  // the ACTUAL wrap box (via ResizeObserver), DPR-aware backing store, real
  // render-task cancellation, and an always-explicit CSS size so the link
  // overlay math (px per pt) is exact at any zoom.
  useEffect(() => {
    if (!pdfDoc || pageCount <= 0 || hasResult) {
      // Shared document not open yet — show the loading state while it parses.
      if (pageCount > 0 && !hasResult) setRendering(true);
      return;
    }
    let cancelled = false;
    const token = ++renderTokenRef.current;
    setRendering(true);
    // Cancel any in-flight render first — a stale slow page can never paint
    // over a fresh one (same guard as the editor).
    try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    (async () => {
      try {
        const doc = pdfDoc;
        const page = await doc.getPage(Math.min(Math.max(1, currentPage), doc.numPages));
        const base = page.getViewport({ scale: 1 });
        pageBaseRef.current = { w: base.width, h: base.height };
        const wrap = canvasWrapRef.current;
        const avail = wrap ? Math.max(200, wrap.clientWidth - 32) : 620;
        const availH = wrap && wrap.clientHeight > 120 ? Math.max(120, wrap.clientHeight - 32) : 560;
        const fit = Math.min(2.5, Math.max(0.3, Math.min(avail / base.width, availH / base.height)));
        // Effective display scale = fit × zoom (px per pt). Backing store is
        // DPR-aware and capped at a long edge of 5000px (same guards as the
        // editor) so extreme zoom can never blow past canvas limits.
        const scale = fit * zoom;
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
        const backingScale = Math.min(scale * dpr, 5000 / Math.max(base.width, base.height));
        const vp = page.getViewport({ scale: backingScale });
        const canvas = canvasRef.current;
        if (cancelled || token !== renderTokenRef.current || !canvas) {
          page.cleanup();
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        // CSS size is ALWAYS explicit — the overlay divides by this exact
        // scale, so what you see is what the link geometry maps to.
        canvas.style.width = `${Math.round(base.width * scale)}px`;
        canvas.style.height = `${Math.round(base.height * scale)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Your browser blocked canvas rendering — try Chrome, Edge, or Firefox.');
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas } as never);
        renderTaskRef.current = task as unknown as { cancel: () => void };
        await task.promise;
        if (cancelled || token !== renderTokenRef.current) {
          page.cleanup();
          return;
        }
        // Extract positioned text items for click-to-link (cached per page).
        if (!textItemsRef.current.has(currentPage)) {
          const items = await extractPdfTextItems(page, base.width, base.height);
          if (!cancelled && token === renderTokenRef.current) {
            textItemsRef.current.set(currentPage, items);
            setHoverRect(null);
            hoverKeyRef.current = '';
          }
        }
        setPageSize({ w: base.width, h: base.height, scale });
        page.cleanup();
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
  }, [currentPage, pageCount, renderTick, hasResult, zoom, pdfDoc]);

  // Fit pipeline (same-to-same with the editor): a ResizeObserver on the wrap
  // re-renders the preview on ANY container resize — sidebar open/close,
  // mobile drawer, window resize — so the page always fits its box.
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el || !originalFile) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(() => {
      if (t) clearTimeout(t);
      t = setTimeout(() => setRenderTick((v) => v + 1), 120);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (t) clearTimeout(t);
    };
  }, [originalFile]);

  // ─── Overlay geometry helpers ──────────────────────────────────────────────
  const overlayPoint = useCallback((e: { clientX: number; clientY: number }): { x: number; y: number } => {
    const ov = overlayRef.current;
    if (!ov) return { x: 0, y: 0 };
    const r = ov.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }, []);

  // PDF-pts rect (bottom origin) from overlay px rect (top origin)
  const pxRectToPdf = useCallback((x0: number, y0: number, x1: number, y1: number, ps: PageSize): PdfRect => {
    const lx = Math.min(x0, x1);
    const rx = Math.max(x0, x1);
    const ty = Math.min(y0, y1);
    const by = Math.max(y0, y1);
    return {
      left: round1(Math.max(0, lx / ps.scale)),
      right: round1(Math.min(ps.w, rx / ps.scale)),
      top: round1(Math.min(ps.h, ps.h - ty / ps.scale)),
      bottom: round1(Math.max(0, ps.h - by / ps.scale)),
    };
  }, []);

  // PDF-pts rect → overlay px rect (top origin)
  const pdfRectToPx = useCallback((r: PdfRect, ps: PageSize) => {
    return {
      left: r.left * ps.scale,
      top: (ps.h - r.top) * ps.scale,
      width: Math.max(2, (r.right - r.left) * ps.scale),
      height: Math.max(2, (r.top - r.bottom) * ps.scale),
    };
  }, []);

  // ─── Selection commit: show the popup near the rect ────────────────────────
  const commitSelection = useCallback((rect: PdfRect, source: 'text' | 'area', label: string | null) => {
    setLinkRect(rect);
    setSelectionSource(source);
    setSelectionLabel(label);
    setPopoverValue('');
    const ps = pageSize;
    const ov = overlayRef.current;
    if (!ps || !ov) { setPopover(null); return; }
    const ovW = ov.clientWidth;
    const px = pdfRectToPx(rect, ps);
    const POP_W = 296;
    const POP_H = 96;
    const left = Math.max(8, Math.min(px.left, ovW - POP_W - 8));
    let top = px.top - POP_H - 6;
    if (top < 8) top = px.top + px.height + 6;
    setPopover({ left, top });
    setTimeout(() => popoverInputRef.current?.focus(), 50);
  }, [pageSize, pdfRectToPx]);

  // ─── Overlay pointer interactions ──────────────────────────────────────────
  const handleOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'add' || !pageSize) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const p = overlayPoint(e);
    // Empty-area rectangle drag
    dragRef.current = { kind: 'rect', x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    setDragRect({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  }, [mode, pageSize, overlayPoint]);

  const handleOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    const p = overlayPoint(e);
    if (!st) {
      // Hover highlight over text (only for URL mode while nothing is pending)
      if (mode === 'add' && linkKind === 'url' && pageSize && !linkRect) {
        const ov = overlayRef.current;
        if (ov) {
          const r = ov.getBoundingClientRect();
          const fx = Math.min(1, Math.max(0, (p.x) / r.width));
          const fy = Math.min(1, Math.max(0, (p.y) / r.height));
          const item = findTextItemAt(textItemsRef.current.get(currentPage) ?? null, fx, fy);
          const key = item ? `${item.leftF},${item.topF},${item.str}` : '';
          if (key !== hoverKeyRef.current) {
            hoverKeyRef.current = key;
            setHoverRect(item ? { x: item.leftF, y: item.topF, w: item.wF, h: item.hF } : null);
          }
        }
      } else if (hoverKeyRef.current !== '') {
        hoverKeyRef.current = '';
        setHoverRect(null);
      }
      return;
    }
    if (st.kind === 'rect') {
      dragRef.current = { ...st, x1: p.x, y1: p.y };
      setDragRect({ x0: st.x0, y0: st.y0, x1: p.x, y1: p.y });
    }
  }, [mode, linkKind, pageSize, linkRect, currentPage, overlayPoint]);

  const handleOverlayPointerUp = useCallback(() => {
    const st = dragRef.current;
    dragRef.current = null;
    setDragRect(null);
    if (!st || !pageSize) return;
    if (st.kind !== 'rect') return;
    const dW = Math.abs(st.x1 - st.x0);
    const dH = Math.abs(st.y1 - st.y0);
    if (dW < 5 || dH < 4) {
      // Click (not a drag) — try to link the clicked text (Word-style)
      const ov = overlayRef.current;
      if (ov) {
        const r = ov.getBoundingClientRect();
        const fx = Math.min(1, Math.max(0, st.x0 / r.width));
        const fy = Math.min(1, Math.max(0, st.y0 / r.height));
        const item = findTextItemAt(textItemsRef.current.get(currentPage) ?? null, fx, fy);
        if (item) {
          const rect: PdfRect = {
            left: round1(Math.max(0, item.leftF * pageSize.w - 1)),
            right: round1(Math.min(pageSize.w, (item.leftF + item.wF) * pageSize.w + 1)),
            top: round1(Math.min(pageSize.h, (1 - item.topF) * pageSize.h + 1)),
            bottom: round1(Math.max(0, (1 - (item.topF + item.hF)) * pageSize.h - 1)),
          };
          commitSelection(rect, 'text', item.str.length > 40 ? item.str.slice(0, 40) + '…' : item.str);
        } else {
          clearSelection();
        }
      }
      return;
    }
    // Drag on empty space — area link
    const rect = pxRectToPdf(st.x0, st.y0, st.x1, st.y1, pageSize);
    if (rect.right - rect.left < 2 || rect.top - rect.bottom < 2) return;
    // FEATURE 2: multi-word phrase snapping. When the drag box crosses
    // several text items on the same horizontal band, snap the link rect to
    // the UNION of every intersected item box so one drag links the whole
    // sentence with clean per-word edges (no clipped glyphs, no dead zones).
    const items = textItemsRef.current.get(currentPage) ?? null;
    if (items && items.length > 0) {
      const pxRect = pdfRectToPx(rect, pageSize);
      const bandTop = pxRect.top;
      const bandBottom = pxRect.top + pxRect.height;
      const bandLeft = pxRect.left;
      const bandRight = pxRect.left + pxRect.width;
      const hits = items.filter((it) => {
        const itTop = it.topF * pageSize.h * pageSize.scale;
        const itBottom = itTop + it.hF * pageSize.h * pageSize.scale;
        const itLeft = it.leftF * pageSize.w * pageSize.scale;
        const itRight = itLeft + it.wF * pageSize.w * pageSize.scale;
        const vOverlap = Math.min(bandBottom, itBottom) - Math.max(bandTop, itTop);
        const hOverlap = Math.min(bandRight, itRight) - Math.max(bandLeft, itLeft);
        return vOverlap > Math.min(bandBottom - bandTop, itBottom - itTop) * 0.5 && hOverlap > 0;
      });
      if (hits.length >= 2) {
        const uL = Math.min(...hits.map((it) => it.leftF)) * pageSize.w;
        const uT = Math.min(...hits.map((it) => it.topF)) * pageSize.h;
        const uR = Math.max(...hits.map((it) => it.leftF + it.wF)) * pageSize.w;
        const uB = Math.max(...hits.map((it) => it.topF + it.hF)) * pageSize.h;
        const union: PdfRect = {
          left: round1(Math.max(0, uL - 1)),
          right: round1(Math.min(pageSize.w, uR + 1)),
          top: round1(Math.min(pageSize.h, pageSize.h - uT + 1)),
          bottom: round1(Math.max(0, pageSize.h - uB - 1)),
        };
        if (union.right - union.left >= 2 && union.top - union.bottom >= 2) {
          const label = hits.map((it) => it.str).join(' ');
          commitSelection(union, 'text', label.length > 40 ? label.slice(0, 40) + '…' : label);
          return;
        }
      }
    }
    commitSelection(rect, 'area', null);
  }, [pageSize, currentPage, commitSelection, clearSelection, pdfRectToPx, pxRectToPdf]);

  // ─── Existing link boxes: select / move / resize ───────────────────────────
  // Mark an IMPORTED link's original /Link annotation for removal. The
  // export pipeline already drops any /Link annotation whose `page-index`
  // key is ticked in removeIndividual — the same map the remove-mode
  // "Single links" checkboxes drive, so both paths stay in sync.
  const markExistingRemoved = useCallback((annKey: string) => {
    setRemoveIndividual((prev) => (prev[annKey] ? prev : { ...prev, [annKey]: true }));
  }, []);

  const updateLinkRect = useCallback((id: number, rect: PdfRect) => {
    setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, rect } : l)));
    // Moving/resizing an imported link replaces the original annotation
    // at export time (drop the old box, write the new geometry).
    const cur = linksRef.current.find((x) => x.id === id);
    if (cur?.annKey != null) markExistingRemoved(cur.annKey);
  }, [markExistingRemoved]);

  const handleBoxPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>, l: LinkEntry) => {
    if (mode !== 'add') return;
    e.stopPropagation();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    setSelectedLinkId(l.id);
    clearSelection();
    dragRef.current = {
      kind: 'move-link',
      x0: 0, y0: 0, x1: 0, y1: 0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: { ...l.rect },
      linkId: l.id,
    };
  }, [mode, clearSelection]);

  const handleBoxPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st || (st.kind !== 'move-link' && st.kind !== 'resize-link') || !pageSize || st.linkId == null || !st.orig) return;
    const dxPt = (e.clientX - (st.startClientX ?? 0)) / pageSize.scale;
    const dyPt = (e.clientY - (st.startClientY ?? 0)) / pageSize.scale;
    const o = st.orig;
    if (st.kind === 'move-link') {
      const w = o.right - o.left;
      const h = o.top - o.bottom;
      // Screen x-right = PDF x-right. Screen y-down = PDF y-down (top/bottom shrink).
      const left = Math.max(0, Math.min(pageSize.w - w, o.left + dxPt));
      const top = Math.max(h, Math.min(pageSize.h, o.top - dyPt));
      updateLinkRect(st.linkId, {
        left,
        right: Math.min(pageSize.w, left + w),
        top,
        bottom: Math.max(0, top - h),
      });
    } else {
      const right = Math.max(o.left + 2, Math.min(pageSize.w, o.right + dxPt));
      const bottom = Math.max(0, Math.min(o.top - 2, o.bottom - dyPt));
      updateLinkRect(st.linkId, { ...o, right, bottom });
    }
  }, [pageSize, updateLinkRect]);

  const handleBoxPointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleResizePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>, l: LinkEntry) => {
    if (mode !== 'add') return;
    e.stopPropagation();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    dragRef.current = {
      kind: 'resize-link',
      x0: 0, y0: 0, x1: 0, y1: 0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: { ...l.rect },
      linkId: l.id,
    };
  }, [mode]);

  // ─── Popover add ───────────────────────────────────────────────────────────
  const addFromState = useCallback(() => {
    if (!linkRect || !pageSize) return;
    if (linkKind === 'url') {
      const raw = urlValue.trim() || popoverValue.trim();
      if (!raw) return;
      // Smart URL auto-fix: bare domains get https://, bare e-mails mailto:.
      const finalUrl = autoFixUrl(raw);
      // SECURITY: scheme allowlist — javascript:, data:, vbscript: and every
      // other dangerous scheme is rejected with a user-facing message and
      // never written into the PDF.
      if (!SAFE_LINK_SCHEME_RE.test(finalUrl)) {
        setError('Only http://, https://, mailto:, and tel: links are supported.');
        return;
      }
      pushLinkHistory();
      const entry: LinkEntry = {
        id: idRef.current++,
        page: currentPage,
        kind: 'url',
        url: finalUrl,
        targetPage: 1,
        rect: { ...linkRect },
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
    } else {
      const n = parseInt(targetPage, 10);
      if (!Number.isFinite(n) || n < 1 || n > pageCount) return;
      pushLinkHistory();
      const entry: LinkEntry = {
        id: idRef.current++,
        page: currentPage,
        kind: 'page',
        url: '',
        targetPage: n,
        rect: { ...linkRect },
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
    }
    clearSelection();
  }, [linkRect, pageSize, linkKind, urlValue, popoverValue, currentPage, targetPage, linkZoom, zoomPercent, linkVisible, linkColor, linkWidth, linkDashed, linkUnderline, linkHighlight, pageCount, clearSelection, pushLinkHistory]);

  // Update an existing selected link live from the sidebar controls
  const patchSelected = useCallback((patch: Partial<LinkEntry>) => {
    if (selectedLinkId == null) return;
    // SECURITY: the allowlist also guards the inline URL editor.
    if (patch.url !== undefined && !SAFE_LINK_SCHEME_RE.test(patch.url.trim())) {
      setError('Only http://, https://, mailto:, and tel: links are supported.');
      return;
    }
    pushLinkHistory();
    setLinks((prev) => prev.map((l) => (l.id === selectedLinkId ? { ...l, ...patch } : l)));
    // Changing an imported link's target/URL/style replaces the original
    // annotation at export time.
    const cur = linksRef.current.find((x) => x.id === selectedLinkId);
    if (cur?.annKey != null) markExistingRemoved(cur.annKey);
  }, [selectedLinkId, markExistingRemoved, pushLinkHistory]);

  const deleteSelectedLink = useCallback(() => {
    if (selectedLinkId == null) return;
    pushLinkHistory();
    const cur = linksRef.current.find((x) => x.id === selectedLinkId);
    if (cur?.annKey != null) markExistingRemoved(cur.annKey);
    setLinks((prev) => prev.filter((l) => l.id !== selectedLinkId));
    setSelectedLinkId(null);
  }, [selectedLinkId, markExistingRemoved, pushLinkHistory]);

  // FEATURE 3: duplicate the selected link's exact rect / kind / target /
  // zoom / style onto every page that doesn't already carry an identical
  // link at those coordinates.
  const copyLinkToAllPages = useCallback(() => {
    if (selectedLinkId == null || pageCount <= 1) return;
    const src = linksRef.current.find((x) => x.id === selectedLinkId);
    if (!src) return;
    pushLinkHistory();
    setLinks((prev) => {
      const out = [...prev];
      for (let p = 1; p <= pageCount; p += 1) {
        if (p === src.page) continue;
        const dup = out.some((l) =>
          l.page === p && l.kind === src.kind && l.url === src.url && l.targetPage === src.targetPage &&
          Math.abs(l.rect.left - src.rect.left) < 0.5 &&
          Math.abs(l.rect.bottom - src.rect.bottom) < 0.5 &&
          Math.abs(l.rect.right - src.rect.right) < 0.5 &&
          Math.abs(l.rect.top - src.rect.top) < 0.5
        );
        if (dup) continue;
        out.push({
          id: idRef.current++,
          page: p,
          kind: src.kind,
          url: src.url,
          targetPage: src.targetPage,
          rect: { ...src.rect },
          zoom: src.zoom,
          style: src.style ? { ...src.style } : undefined,
        });
      }
      return out;
    });
  }, [selectedLinkId, pageCount, pushLinkHistory]);

  // Delete key removes the selected link; Escape deselects
  useEffect(() => {
    if (!originalFile || hasResult) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLinkId != null) {
        e.preventDefault();
        deleteSelectedLink();
      } else if (e.key === 'Escape') {
        setSelectedLinkId(null);
        clearSelection();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [originalFile, hasResult, selectedLinkId, deleteSelectedLink, clearSelection]);

  // ─── Link target validation (sidebar) ──────────────────────────────────────
  const urlValid = /^https?:\/\/.+/i.test(urlValue.trim());
  const targetPageNum = parseInt(targetPage, 10);
  const targetPageValid = Number.isFinite(targetPageNum) && targetPageNum >= 1 && targetPageNum <= pageCount;
  const targetValid = linkKind === 'url' ? urlValid : targetPageValid;
  const rectValid = !!linkRect && !!pageSize && linkRect.right - linkRect.left >= 2 && linkRect.top - linkRect.bottom >= 2;
  void targetValid;
  void rectValid;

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
      // individually ticked links.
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

      // 2) Adds — standard /Link annotation dicts. FIX 3: a link imported
      // from the file whose ORIGINAL annotation is still untouched (annKey
      // live and NOT ticked for removal) is never rewritten — writing it
      // again would duplicate the annotation. Modified imports (annKey ticked
      // by patchSelected / updateLinkRect / delete) and tool-created links
      // are written normally.
      let addedCount = 0;
      for (const l of links) {
        if (l.annKey && !indSet.has(l.annKey)) continue;
        const page = pages[l.page - 1];
        if (!page) continue;
        addedCount += 1;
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
          // SECURITY: final export gate — an unsafe scheme can never reach
          // the file, no matter which UI path produced it.
          if (!SAFE_LINK_SCHEME_RE.test(l.url.trim())) continue;
          const action = PDFDict.withContext(ctx);
          action.set(PDFName.of('S'), PDFName.of('URI'));
          action.set(PDFName.of('URI'), PDFString.of(l.url));
          annot.set(PDFName.of('A'), action);
        } else {
          // FIX 1: the /Dest array must point at the TARGET page's object —
          // not the page the link lives on. Clamp the index defensively.
          const destPageObj = pages[Math.min(pages.length - 1, Math.max(0, l.targetPage - 1))] ?? page;
          const dest = PDFArray.withContext(ctx);
          dest.push(destPageObj.ref);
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
      setSaveSummary({ removed: removedCount, added: addedCount });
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

  // ─── Auto-link: find web addresses written in the text ─────────────────────
  const runAutoLinks = useCallback(async () => {
    if (!fileBytesRef.current || pageCount <= 0) return;
    setAutoLinkBusy(true);
    setError(null);
    try {
      const pdfjsLib = await loadPdfjs();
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
        setError('No web addresses found in the text.');
      } else {
        pushLinkHistory();
        setLinks((prev) => [...prev, ...newLinks]);
        setAutoLinkFound(newLinks.length);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The text scan failed — try a different PDF.');
    } finally {
      setAutoLinkBusy(false);
    }
  }, [pageCount, links, linkVisible, linkColor, linkWidth, linkDashed, linkUnderline, linkHighlight, pushLinkHistory]);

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
    setSelectedLinkId(null);
    clearSelection();
    setScanCounts(null);
    setRemoveAll(false);
    setRemovePages([]);
    setMode('add');
    setCurrentPage(1);
    setZoom(1);
    setPageSize(null);
    setScanItems(null);
    setRemoveIndividual({});
    setAutoLinkFound(null);
    resetLinkHistory();
    textItemsRef.current = new Map();
  }, [resetResult, clearSelection, resetLinkHistory]);

  // ─── Desktop shortcuts (additive, shared engine) ────────────────────────────
  // Registers ONLY what this tool genuinely supports. Delete / Backspace
  // (delete the selected link) and Escape (deselect / cancel) are already
  // handled by the tool's own guarded keydown listener — documented in
  // extraShortcuts below, never re-registered here.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Link Editor',
    disabled: !originalFile,
    handlers: {
      onSave: handleSave,
      onZoomIn: () => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2))),
      onZoomOut: () => setZoom((z) => Math.max(0.4, +(z - 0.25).toFixed(2))),
      onZoomReset: () => setZoom(1),
    },
    extraShortcuts: [
      { keys: 'Del', label: 'Delete selected link', group: 'Edit' },
      { keys: 'Esc', label: 'Deselect / cancel link drawing', group: 'Edit' },
    ],
  });

  const currentPageLinks = links.filter((l) => l.page === currentPage);
  const linksOnPageCount = currentPageLinks.length;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Link2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Link Editor"
            tagline="Click any text on the page and type a link — just like Word. Or drag a box over any area. Move, resize, restyle, or delete every link, and strip old links out of the whole file. 100% browser-based — your PDF never leaves your device."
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
                    leftPaneExtras={shortcuts.button}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      mode === 'add'
                        ? selectedLink
                          ? 'Editing the selected link.'
                          : `${links.length} link${links.length === 1 ? '' : 's'} ready to add.`
                        : removeAll
                          ? `All ${totalLinks} links on every page will be removed.`
                          : removePages.length > 0
                            ? `Links on ${removePages.length} page${removePages.length === 1 ? '' : 's'} will be removed.`
                            : `${totalLinks} existing links found.`
                    }
                    /* ── LEFT: the clean page + (multi-page only) the shared
                        vertical page-thumbnail rail on the right edge — the
                        same rail the other PDF tools use, fully synced with
                        the PAGE stepper. ── */
                    leftPane={
                      <div className="flex h-full w-full min-h-0 items-stretch">
                        <div ref={canvasWrapRef} className="flex h-full w-full min-w-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-4">
                        {/* Same-to-same page chrome as PdfPagePreview (shadow card,
                            no border) — the interactive link overlay sits on top. */}
                        <div className="relative m-auto shrink-0 bg-white shadow-[0_10px_40px_rgba(0,0,0,0.25)]" style={zoom > 1 ? { width: 'fit-content' } : { width: 'fit-content', maxWidth: '100%' }}>
                          {rendering && !pageSize && (
                            <div className="flex items-center justify-center h-72 w-72 max-w-full rounded border border-border/60 bg-card">
                              <Loader2 className="h-7 w-7 animate-spin text-primary" />
                            </div>
                          )}
                          <canvas
                            ref={canvasRef}
                            className="block bg-white"
                            style={{ display: rendering && !pageSize ? 'none' : 'block' }}
                          />
                          {pageSize && (
                            <div
                              ref={overlayRef}
                              className={'absolute inset-0 touch-none select-none' + (mode === 'add' ? ' cursor-crosshair' : '')}
                              onPointerDown={handleOverlayPointerDown}
                              onPointerMove={handleOverlayPointerMove}
                              onPointerUp={handleOverlayPointerUp}
                              onPointerCancel={handleOverlayPointerUp}
                              aria-hidden="true"
                            >
                              {/* Hover highlight over linkable text */}
                              {hoverRect && !linkRect && !dragRect && mode === 'add' && (
                                <div
                                  className="absolute pointer-events-none border border-dashed border-sky-500/70 bg-sky-400/10"
                                  style={{
                                    left: `${hoverRect.x * 100}%`,
                                    top: `${hoverRect.y * 100}%`,
                                    width: `${hoverRect.w * 100}%`,
                                    height: `${hoverRect.h * 100}%`,
                                  }}
                                />
                              )}
                              {/* Committed links on this page */}
                              {currentPageLinks.map((l) => {
                                const isSel = selectedLinkId === l.id;
                                const st = l.style;
                                return (
                                  <div
                                    key={l.id}
                                    role="button"
                                    tabIndex={-1}
                                    aria-label={`Link: ${l.kind === 'url' ? l.url : `page ${l.targetPage}`}`}
                                    className={'absolute ' + (mode === 'add' ? 'cursor-move' : 'pointer-events-none')}
                                    style={{
                                      ...(pdfRectToPx(l.rect, pageSize)),
                                      pointerEvents: mode === 'add' ? 'auto' : 'none',
                                    }}
                                    onPointerDown={(e) => handleBoxPointerDown(e, l)}
                                    onPointerMove={handleBoxPointerMove}
                                    onPointerUp={handleBoxPointerUp}
                                    onPointerCancel={handleBoxPointerUp}
                                  >
                                    <div
                                      className={'absolute inset-0 ' + (isSel ? 'outline outline-2 outline-primary' : '')}
                                      style={{
                                        borderStyle: st?.dashed ? 'dashed' : st?.underline ? 'underline' : st?.visible ? 'solid' : 'dashed',
                                        borderWidth: st?.visible ? Math.max(1, st.width) : 1,
                                        borderColor: st?.visible ? st.color : 'rgba(59,130,246,0.45)',
                                        textDecoration: st?.underline ? 'underline' : undefined,
                                        backgroundColor: isSel ? 'rgba(124,58,237,0.12)' : st?.visible ? 'transparent' : 'rgba(59,130,246,0.06)',
                                      }}
                                    >
                                      <span
                                        className="absolute -top-[17px] left-0 whitespace-nowrap px-1 py-px text-[9px] font-bold leading-[15px]"
                                        style={{
                                          backgroundColor: isSel ? '#7c3aed' : st?.visible ? st.color : '#3b82f6',
                                          color: '#fff',
                                        }}
                                      >
                                        {l.kind === 'url' ? (l.url.length > 34 ? l.url.slice(0, 34) + '…' : l.url) : `Page ${l.targetPage}`}
                                      </span>
                                    </div>
                                    {isSel && (
                                      <div
                                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border-2 border-white bg-primary cursor-nwse-resize"
                                        onPointerDown={(e) => handleResizePointerDown(e, l)}
                                        onPointerMove={handleBoxPointerMove}
                                        onPointerUp={handleBoxPointerUp}
                                        onPointerCancel={handleBoxPointerUp}
                                        aria-hidden="true"
                                      />
                                    )}
                                  </div>
                                );
                              })}
                              {/* Live drag preview (empty-area rect) */}
                              {dragRect && (
                                <div
                                  className="absolute border-2 border-dashed border-primary bg-primary/15 pointer-events-none"
                                  style={{
                                    left: Math.min(dragRect.x0, dragRect.x1),
                                    top: Math.min(dragRect.y0, dragRect.y1),
                                    width: Math.abs(dragRect.x1 - dragRect.x0),
                                    height: Math.abs(dragRect.y1 - dragRect.y0),
                                  }}
                                />
                              )}
                              {/* Word-style popup: type the link right here */}
                              {popover && linkRect && mode === 'add' && !selectedLink && (
                                <div
                                  className="absolute z-30 w-[296px] rounded-lg border border-border bg-card p-2 shadow-xl"
                                  style={{ left: popover.left, top: popover.top }}
                                  onPointerDown={(e) => e.stopPropagation()}
                                >
                                  {selectionLabel && (
                                    <div className="mb-1.5 flex items-center gap-1.5">
                                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary truncate max-w-[220px]">
                                        {selectionLabel}
                                      </span>
                                    </div>
                                  )}
                                  {linkKind === 'url' ? (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        ref={popoverInputRef}
                                        value={popoverValue}
                                        onChange={(e) => setPopoverValue(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            if (popoverValue.trim()) addFromState();
                                          }
                                          if (e.key === 'Escape') {
                                            e.preventDefault();
                                            clearSelection();
                                          }
                                          e.stopPropagation();
                                        }}
                                        placeholder="Type or paste a link…"
                                        inputMode="url"
                                        autoComplete="off"
                                        className="h-8 min-w-0 flex-1 rounded border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                                        aria-label="Link address"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => { if (popoverValue.trim()) addFromState(); }}
                                        disabled={!popoverValue.trim()}
                                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded bg-primary px-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                                      >
                                        <Link2 className="h-3.5 w-3.5" /> Add
                                      </button>
                                      <button
                                        type="button"
                                        onClick={clearSelection}
                                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted/60"
                                        aria-label="Cancel link"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[11px] font-semibold text-muted-foreground shrink-0">Jump to page</span>
                                      <input
                                        ref={popoverInputRef}
                                        type="number"
                                        min={1}
                                        max={pageCount}
                                        defaultValue={targetPage}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            const n = parseInt((e.target as HTMLInputElement).value, 10);
                                            if (Number.isFinite(n) && n >= 1 && n <= pageCount) {
                                              setTargetPage(String(n));
                                              setTimeout(() => addFromState(), 0);
                                            }
                                          }
                                          if (e.key === 'Escape') {
                                            e.preventDefault();
                                            clearSelection();
                                          }
                                          e.stopPropagation();
                                        }}
                                        className="h-8 w-16 rounded border border-border bg-background px-2 text-xs font-bold tabular-nums text-foreground outline-none focus:border-primary"
                                        aria-label="Target page number"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const el = popoverInputRef.current as HTMLInputElement | null;
                                          const n = el ? parseInt(el.value, 10) : NaN;
                                          if (Number.isFinite(n) && n >= 1 && n <= pageCount) {
                                            setTargetPage(String(n));
                                            setTimeout(() => addFromState(), 0);
                                          }
                                        }}
                                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded bg-primary px-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                                      >
                                        <Link2 className="h-3.5 w-3.5" /> Add
                                      </button>
                                      <button
                                        type="button"
                                        onClick={clearSelection}
                                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted/60"
                                        aria-label="Cancel link"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                  )}
                                  <p className="mt-1 text-[9px] text-muted-foreground">
                                    {selectionSource === 'text' ? 'This text will become clickable' : 'This area will be clickable'}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        </div>
                        {pdfDoc && pageCount > 1 && (
                          <PdfPageThumbRail
                            pdfDoc={pdfDoc}
                            numPages={pageCount}
                            pageNum={currentPage}
                            onSelect={(n) => { setCurrentPage(n); clearSelection(); setSelectedLinkId(null); }}
                            badgeFor={linkCountForPage}
                            ariaLabel="Page thumbnails"
                          />
                        )}
                      </div>
                    }
                    /* ── RIGHT: clean settings. Page nav + zoom live here. ── */
                    rightPane={
                      <div className="w-full">
                        {/* DOCUMENT — compact info line (same-to-same with the
                            other PDF tools; moved off the preview stage) */}
                        <PdfSettingsSection>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground truncate" title={originalFile.name}>
                                {originalFile.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                                {formatBytes(originalFile.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                                {pageSize ? ` • ${Math.round(pageSize.w)} × ${Math.round(pageSize.h)} pt` : ''}
                              </div>
                            </div>
                          </div>
                        </PdfSettingsSection>

                        {/* MODE */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Mode</div>
                          <div className="flex flex-wrap">
                            <PdfPillSelect<'add' | 'remove'>
                              value={mode}
                              onChange={(v) => {
                                setMode(v);
                                if (v === 'add') clearSelection();
                                setSelectedLinkId(null);
                              }}
                              options={[
                                { value: 'add', label: 'Add a link', icon: <Link2 className="h-3.5 w-3.5" /> },
                                { value: 'remove', label: 'Remove links', icon: <Eraser className="h-3.5 w-3.5" /> },
                              ]}
                            />
                          </div>
                        </div>

                        {/* PAGE NAVIGATION — 100% synced with the thumbnail rail
                            on the stage (shared control, same in every tool) */}
                        <PdfSettingsSection label="Page Navigation">
                          <PdfSettingsPageNav
                            page={currentPage}
                            numPages={pageCount || null}
                            onPageChange={(n) => { setCurrentPage(n); clearSelection(); setSelectedLinkId(null); }}
                            disabled={rendering}
                          />
                          {rendering && (
                            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Rendering…
                            </div>
                          )}
                        </PdfSettingsSection>

                        {/* ZOOM — view-only preview magnification, shared control */}
                        <div className="py-4 border-b border-border/70">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Zoom</div>
                          <PdfSettingsZoom
                            zoom={zoom}
                            onZoomChange={setZoom}
                            min={0.4}
                            max={3}
                            onFit={() => setZoom(1)}
                            disabled={rendering}
                          />
                        </div>

                        {mode === 'add' ? (
                          <>
                            {/* SELECTED LINK EDITOR (fully customizable) */}
                            {selectedLink ? (
                              <div className="py-4 border-b border-border/70">
                                <div className="rounded-lg border border-primary/40 bg-primary/5 dark:bg-primary/10 p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="text-xs font-bold uppercase tracking-wide text-primary flex items-center gap-1.5">
                                    <Move className="h-3.5 w-3.5" /> Editing link
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedLinkId(null)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-muted/60"
                                    aria-label="Finish editing link"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                                {selectedLink.kind === 'url' ? (
                                  <Input
                                    value={selectedLink.url}
                                    onChange={(e) => patchSelected({ url: e.target.value })}
                                    placeholder="https://example.com"
                                    className="h-9 text-sm mb-2"
                                    inputMode="url"
                                    aria-label="Edit link address"
                                  />
                                ) : (
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="text-[11px] font-semibold text-muted-foreground">Go to page</span>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={pageCount}
                                      value={selectedLink.targetPage}
                                      onChange={(e) => {
                                        const n = parseInt(e.target.value, 10);
                                        if (Number.isFinite(n) && n >= 1 && n <= pageCount) patchSelected({ targetPage: n });
                                      }}
                                      className="h-9 w-20 text-sm"
                                      aria-label="Edit target page"
                                    />
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-3">
                                  {/* FEATURE 3: copy this link onto every page */}
                                  {pageCount > 1 && (
                                    <button
                                      type="button"
                                      onClick={copyLinkToAllPages}
                                      className="inline-flex h-8 items-center gap-1.5 rounded border border-border bg-background px-2.5 text-[11px] font-bold text-foreground hover:bg-muted transition-colors"
                                      aria-label="Copy this link to all pages"
                                      title="Duplicate this link at the same coordinates on every page"
                                    >
                                      <Layers className="h-3.5 w-3.5" /> Copy to all pages
                                    </button>
                                  )}
                                  <label className="flex items-center gap-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={selectedLink.style?.visible ?? false}
                                      onChange={(e) => patchSelected({ style: { ...(selectedLink.style ?? { visible: false, color: linkColor, width: 1, dashed: false, underline: false, highlight: linkHighlight }), visible: e.target.checked } })}
                                      className="h-4 w-4 accent-[var(--primary)]"
                                      aria-label="Visible border"
                                    />
                                    <span className="text-xs font-medium text-foreground">Border</span>
                                  </label>
                                  {(selectedLink.style?.visible ?? false) && (
                                    <input
                                      type="color"
                                      value={selectedLink.style?.color ?? '#0000FF'}
                                      onChange={(e) => patchSelected({ style: { ...(selectedLink.style ?? { visible: true, color: e.target.value, width: 1, dashed: false, underline: false, highlight: linkHighlight }), color: e.target.value } })}
                                      className="h-8 w-10 rounded border border-border/60 bg-background p-1"
                                      aria-label="Border color"
                                    />
                                  )}
                                  <button
                                    type="button"
                                    onClick={deleteSelectedLink}
                                    className="ml-auto inline-flex h-8 items-center gap-1.5 rounded border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-2.5 text-[11px] font-bold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                  </button>
                                </div>
                              </div>
                              </div>
                            ) : (
                              <>
                                {/* LINK TYPE + TARGET */}
                                <div className="py-4 border-b border-border/70">
                                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Link Type</div>
                                  <div className="flex flex-wrap mb-2">
                                    <PdfPillSelect<'url' | 'page'>
                                      value={linkKind}
                                      onChange={(v) => setLinkKind(v)}
                                      options={[
                                        { value: 'url', label: 'Web address', icon: <Globe className="h-3.5 w-3.5" /> },
                                        { value: 'page', label: 'Go to page', icon: <FileText className="h-3.5 w-3.5" /> },
                                      ]}
                                    />
                                  </div>
                                  {linkKind === 'url' ? (
                                    <Input
                                      value={urlValue}
                                      onChange={(e) => setUrlValue(e.target.value)}
                                      placeholder="https://example.com"
                                      className="h-9 text-sm"
                                      inputMode="url"
                                      autoComplete="off"
                                      aria-label="Link web address"
                                    />
                                  ) : (
                                    <Input
                                      type="number"
                                      min={1}
                                      max={pageCount}
                                      value={targetPage}
                                      onChange={(e) => setTargetPage(e.target.value)}
                                      placeholder={`1 to ${pageCount}`}
                                      className="h-9 text-sm"
                                      aria-label="Target page number"
                                    />
                                  )}
                                </div>

                                {/* WHERE TO CLICK */}
                                <div className="py-4 border-b border-border/70">
                                  <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
                                  <div className="flex items-center gap-2">
                                    <MousePointerClick className="h-4 w-4 text-primary shrink-0" />
                                    <p className="text-[11px] font-semibold text-foreground leading-snug">
                                      {pageSize
                                        ? linkRect
                                          ? selectionSource === 'text'
                                            ? 'Text selected — type the link in the popup on the page.'
                                            : 'Area selected — type the link in the popup on the page.'
                                          : 'Click any text on the page, or drag a box over any area.'
                                        : 'The page preview is loading…'}
                                    </p>
                                  </div>
                                  {linkRect && (
                                    <button
                                      type="button"
                                      onClick={clearSelection}
                                      className="mt-1.5 text-[10px] text-muted-foreground hover:text-foreground underline underline-offset-2"
                                    >
                                      Clear selection
                                    </button>
                                  )}
                                  </div>
                                </div>

                                {/* APPEARANCE */}
                                <div className="py-4 border-b border-border/70">
                                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Appearance</div>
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
                                    <div className="flex flex-wrap items-center gap-2 mb-2">
                                      <input
                                        type="color"
                                        value={linkColor}
                                        onChange={(e) => setLinkColor(e.target.value)}
                                        className="h-9 w-12 rounded border border-border/60 bg-background p-1"
                                        aria-label="Link border color"
                                      />
                                      <PdfPillSelect<'1' | '2' | '3'>
                                        value={linkWidth}
                                        onChange={(v) => setLinkWidth(v)}
                                        options={[
                                          { value: '1', label: 'Thin' },
                                          { value: '2', label: 'Medium' },
                                          { value: '3', label: 'Thick' },
                                        ]}
                                      />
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

                                {/* PAGE-LINK ZOOM */}
                                {linkKind === 'page' && (
                                  <div className="py-4 border-b border-border/70">
                                    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Where the page opens</div>
                                    <PdfPillSelect<'fit_page' | 'fit_width' | 'fit_height' | 'fit_visible' | 'inherit' | 'actual' | 'custom'>
                                      value={linkZoom}
                                      onChange={(v) => setLinkZoom(v)}
                                      options={[
                                        { value: 'fit_page', label: 'Fit page' },
                                        { value: 'fit_width', label: 'Fit width' },
                                        { value: 'fit_visible', label: 'Fit visible' },
                                        { value: 'inherit', label: 'Keep zoom' },
                                        { value: 'actual', label: '100%' },
                                        { value: 'custom', label: 'Custom' },
                                      ]}
                                    />
                                    {linkZoom === 'custom' && (
                                      <div className="mt-2 flex items-center gap-2">
                                        <Input
                                          type="number"
                                          min={1}
                                          max={6400}
                                          value={zoomPercent}
                                          onChange={(e) => setZoomPercent(e.target.value)}
                                          className="h-9 w-24 text-sm"
                                          aria-label="Custom zoom percentage"
                                        />
                                        <span className="text-[11px] text-muted-foreground">% zoom</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* AUTO-LINK */}
                                <div className="py-4 border-b border-border/70">
                                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Auto-link</div>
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
                                      <span className="text-[11px] font-semibold text-primary">{autoLinkFound} found</span>
                                    )}
                                  </div>
                                </div>
                              </>
                            )}

                            {/* LINKS LIST */}
                            <div className="py-4 border-b border-border/70">
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                                  Links ({links.length})
                                </div>
                                {/* FEATURE 1: undo / redo link edits */}
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={undoLinks}
                                    disabled={!canUndoLinks}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    aria-label="Undo last link change"
                                    title="Undo (Ctrl+Z)"
                                  >
                                    <Undo2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={redoLinks}
                                    disabled={!canRedoLinks}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    aria-label="Redo link change"
                                    title="Redo (Ctrl+Shift+Z)"
                                  >
                                    <Redo2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                              {links.length === 0 ? (
                                <p className="text-[11px] text-muted-foreground">
                                  Nothing yet.
                                </p>
                              ) : (
                                <div className="max-h-52 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
                                  {links.map((l) => (
                                    <button
                                      key={l.id}
                                      type="button"
                                      onClick={() => {
                                        setCurrentPage(l.page);
                                        setSelectedLinkId(l.id);
                                        clearSelection();
                                      }}
                                      className={'flex w-full items-center gap-2 px-2.5 py-2 text-left transition-colors hover:bg-muted/40 ' + (selectedLinkId === l.id ? 'bg-primary/5' : '')}
                                    >
                                      <span className="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                                        p.{l.page}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[11px] font-semibold text-foreground truncate">
                                          {l.kind === 'url' ? l.url : `Jump to page ${l.targetPage}`}
                                        </div>
                                      </div>
                                      <span
                                        role="button"
                                        tabIndex={-1}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          // FIX 4: deleting an IMPORTED link from the
                                          // sidebar also removes its ORIGINAL /Link
                                          // annotation at export time.
                                          if (l.annKey) markExistingRemoved(l.annKey);
                                          pushLinkHistory();
                                          setLinks((prev) => prev.filter((x) => x.id !== l.id));
                                          if (selectedLinkId === l.id) setSelectedLinkId(null);
                                        }}
                                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                        aria-label={`Remove link to ${l.kind === 'url' ? l.url : `page ${l.targetPage}`}`}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                              {linksOnPageCount > 0 && (
                                <p className="mt-1 text-[10px] text-muted-foreground">{linksOnPageCount} on this page.</p>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            {/* REMOVE MODE */}
                            <div className="py-4 border-b border-border/70">
                              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Found Links</div>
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
                                        No links found in this PDF.
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="max-h-52 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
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
                                                'inline-flex h-8 items-center gap-1 shrink-0 rounded px-2 text-[10px] font-bold border transition-colors ' +
                                                (removeAll || removePages.includes(i + 1)
                                                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600/90'
                                                  : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/60')
                                              }
                                              aria-pressed={removeAll || removePages.includes(i + 1)}
                                              aria-label={`Toggle remove links on page ${i + 1}`}
                                            >
                                              {removeAll || removePages.includes(i + 1) ? 'Will remove' : 'Remove'}
                                            </button>
                                          </div>
                                        ) : null
                                      )}
                                    </div>
                                  )}
                                  {scanItems && scanItems.length > 0 && !removeAll && (
                                    <div className="mt-2">
                                      <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Single links</div>
                                      <div className="max-h-36 overflow-y-auto rounded border border-border/60 bg-card divide-y divide-border/60">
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
                            <div className="py-4">
                              <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                  Only link annotations are removed.
                                </p>
                              </div>
                            </div>
                          </>
                        )}

                        {error && !isProcessing && (
                          <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                            {error}
                          </div>
                        )}
                      </div>
                    }
                  />
                  {shortcuts.modal}
                  {/* Mobile-only drawer controls — siblings of the workspace so the
                      fixed-position buttons are never caught by the drawer transform. */}
                  <div
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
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
                    Settings
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <FeatureList title="The Best Free PDF Link Editor" features={FEATURE_CARDS} band="light" />
            <HowItWorksSteps title="Three Steps to Clickable Pages" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
            <UseCaseList title="Who Edits Links in PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-links/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Edit Your PDF Links?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Click text to link it, or strip old links. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
