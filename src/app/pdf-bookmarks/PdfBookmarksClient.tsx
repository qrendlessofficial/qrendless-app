'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import { PdfSettingsPageNav, PdfSettingsSection } from '@/components/shared/pdf-settings-controls';
import {
  Bookmark,
  ListTree,
  Download,
  Shield,
  FileDown,
  ArrowRight,
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Trash2,
  Loader2,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  Plus,
  Pencil,
  FileText,
  Layers,
  FolderOpen,
  Search,
  Undo2,
  Redo2,
  X,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';
import type { PDFDocumentProxy } from 'pdfjs-dist';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: ListTree, title: 'See the Real Outline', desc: 'The editor reads the bookmark tree stored inside your PDF and shows every entry with the page it jumps to — up to two levels, exactly like the reader sidebar.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js reads the outline and pdf-lib writes the new one, all inside your browser. No uploads. No tracking. No copies.', color: 'from-primary to-primary' },
  { icon: Pencil, title: 'Fix Titles and Pages', desc: 'Rename entries inline, correct a wrong page number, drag entries up and down, or nest sections under a chapter. Every change lands in the saved file.', color: 'from-amber-600 to-amber-500' },
  { icon: FileDown, title: 'Build One From Scratch', desc: 'PDF has no bookmarks? Add one entry per section, set page numbers, and save — your document gets a proper clickable table of contents.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: ListTree, name: 'Fix Scanned Chapters', desc: 'Scanners and converters often name bookmarks "Page 1, Page 2". Rename them to real chapter titles in minutes.' },
  { icon: FileText, name: 'Add a Missing TOC', desc: 'Turn a flat report into a navigable document: add one bookmark per section so readers can jump instead of scrolling.' },
  { icon: Pencil, name: 'Correct Page Targets', desc: 'Rebuilt a document and every bookmark now points two pages off? Fix each target by hand and save once.' },
  { icon: Layers, name: 'Nest Sections', desc: 'Indent subsections under their chapter so the sidebar shows a clean Chapters → Sections tree instead of a flat list.' },
  { icon: Trash2, name: 'Clean Up Junk Entries', desc: 'Exports sometimes carry dozens of empty or duplicated bookmarks. Delete them and keep only the useful ones.' },
  { icon: Shield, name: 'Board and Legal Packs', desc: 'A tidy outline makes long packs usable — directors and counsel jump straight to the clause they need.' },
];

const HOW_IT_WORKS = [
  { icon: ListTree, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Existing bookmarks appear in an editable list with their target pages.' },
  { icon: Pencil, title: '2. Edit the List', desc: 'Rename with the pencil, fix page numbers, reorder, indent under a parent, add new bookmarks or delete entries.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF" — a fresh standard outline is written into the file. Every reader shows it in the sidebar. Nothing was ever uploaded.' },
];

const FAQ_ITEMS = [
  { q: 'What are bookmarks in a PDF?', a: 'Bookmarks (also called the outline) are the clickable table of contents that PDF readers show in a sidebar. Each entry jumps straight to a page. They are stored inside the PDF file itself, so they travel with the document.' },
  { q: 'My PDF has no bookmarks — can I add them?', a: 'Yes. The editor starts with an empty list and an "Add bookmark" button. Add one entry per section, set its title and page number, and save — your PDF gets a proper clickable table of contents.' },
  { q: 'Can I nest bookmarks under other bookmarks?', a: 'Yes, one level deep. Switch an entry from "Top level" to "Indented" and it nests under the bookmark above it — the classic Chapters and Sections structure readers show as a tree.' },
  { q: 'A bookmark shows "?" as its page — what does that mean?', a: 'That bookmark pointed to a named destination or an external web link, which has no simple page number. Type the right page number yourself, or delete the entry. Entries left without a page jump to page 1 when saved.' },
  { q: 'Will the bookmarks show up in every PDF reader?', a: 'Yes. The tool writes a standard outline tree — the same structure Acrobat, Preview, Chrome, Firefox and phone readers all read. Some viewers hide the sidebar until you open it, but the bookmarks are there.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All reading and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.' },
];

// ─── Helpers & types ─────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface BookmarkRow {
  id: number;
  title: string;
  page: number | null;
  level: 0 | 1;
  // PDFCraft bookmark_set_style / OutlineNode parity: colour, bold, italic and
  // whether a parent row shows its children open in the reader.
  color?: string | null;
  bold?: boolean;
  italic?: boolean;
  open?: boolean;
}

// PDFCraft bookmark colour swatches (plus "none" = the reader's default black).
const ROW_COLORS: Array<{ hex: string | null; name: string }> = [
  { hex: null, name: 'Default' },
  { hex: '#E32222', name: 'Red' },
  { hex: '#FF8A00', name: 'Orange' },
  { hex: '#2E9E5C', name: 'Green' },
  { hex: '#0078D6', name: 'Blue' },
  { hex: '#8A3FD1', name: 'Purple' },
];

const MAX_ROWS = 200;

// '#RRGGBB' ↔ [r, g, b] in 0–1 (PDFCraft bookmark colours are stored 0–1).
function hexToRgbArr(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return [0, 0, 0];
  return [parseInt(m[0], 16) / 255, parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255];
}
function rgbArrToHex(c: number[]): string {
  const b = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `#${[b(c[0]), b(c[1]), b(c[2])].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

type PdfjsDoc = PDFDocumentProxy;

interface OutlineItemLike {
  title?: string;
  dest?: unknown;
  items?: OutlineItemLike[];
  // pdf.js getOutline() style entries: colour is a 0..255 RGB array
  // (Uint8ClampedArray or number[]), bold/italic are booleans.
  color?: unknown;
  bold?: unknown;
  italic?: unknown;
  open?: unknown;
}

/** pdf.js outline colour (0..255 RGB array) → '#rrggbb', null for default black. */
function rgb255ToHex(c: unknown): string | null {
  try {
    if (!c || typeof c !== 'object') return null;
    const arr = Array.from(c as ArrayLike<unknown>).map((v) => Number(v));
    if (arr.length < 3 || arr.slice(0, 3).some((n) => !Number.isFinite(n))) return null;
    const b = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
    const r = b(arr[0]);
    const g = b(arr[1]);
    const bl = b(arr[2]);
    // Pure black is the reader's default colour — store null so the row
    // shows "Default" and the export does not force an explicit /C entry.
    if (r === 0 && g === 0 && bl === 0) return null;
    // Uppercase so converted values compare equal to the ROW_COLORS constants.
    return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  } catch {
    return null;
  }
}

/**
 * Outline item dest → 1-based page number; null when it cannot be resolved.
 * Handles both explicit destination arrays and named string destinations
 * (resolved through the PDF name tree via getDestination + getPageIndex).
 * Every step is try/catch-guarded so a broken outline can never fail the
 * load — unresolvable entries simply show "?" and jump to page 1 on save.
 */
async function resolveDestPage(doc: PdfjsDoc, item: { dest?: unknown }): Promise<number | null> {
  try {
    let dest = item.dest;
    if (typeof dest === 'string') {
      // Named destination ("chapter-1") → explicit array via the name tree.
      const named = await doc.getDestination(dest);
      if (!Array.isArray(named) || named.length === 0) return null;
      dest = named;
    }
    if (Array.isArray(dest) && dest.length > 0) {
      const first = dest[0] as { num?: unknown } | null | undefined;
      if (first && typeof first.num === 'number') {
        const idx = await doc.getPageIndex(first as never);
        return idx + 1;
      }
    }
  } catch {
    // broken destination — treat as unknown
  }
  return null;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfBookmarksClient() {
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

  // Outline state
  const [rows, setRows] = useState<BookmarkRow[]>([]);
  const [outlineFound, setOutlineFound] = useState(false);
  const [outlineTruncated, setOutlineTruncated] = useState(false);
  const [loadingOutline, setLoadingOutline] = useState(false);
  const [dirty, setDirty] = useState(false);

  // FEATURE 2: real-time search filter + collapsed parent subtrees (UI-only —
  // distinct from the reader's `open` flag which is saved into the PDF).
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
  // FEATURE 3: bulk page offset shifter.
  const [shiftAmount, setShiftAmount] = useState('');

  // Live page preview (right column of the stage) + the bookmark row it
  // currently follows (two-way page sync target).
  const [previewPage, setPreviewPage] = useState(1);
  const [activeRowId, setActiveRowId] = useState<number | null>(null);
  // Page geometry in PDF points for the compact document info line in the
  // settings sidebar (same-to-same with the other PDF tools).
  const [pageSizePt, setPageSizePt] = useState<{ w: number; h: number } | null>(null);

  // Inline rename
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  // PDFCraft parity: how a bookmark's page opens (its destination view) and the
  // JSON import file input (bookmark_export / bookmark_import).
  const [destView, setDestView] = useState<'fit' | 'fit_width' | 'fit_height' | 'fit_visible' | 'inherit' | 'actual'>('fit');
  const [busyOutline, setBusyOutline] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null) as RefObject<HTMLInputElement>;
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const idRef = useRef(1);
  // BUG 4: upload race guard — each addFiles call bumps the generation; a
  // stale async parse that finishes after a newer upload discards itself.
  const loadSeqRef = useRef(0);
  // FEATURE 1: undo/redo history (max 40 snapshots of the full row list).
  const undoStackRef = useRef<BookmarkRow[][]>([]);
  const redoStackRef = useRef<BookmarkRow[][]>([]);
  const [historyMeta, setHistoryMeta] = useState({ u: 0, r: 0 });
  // Mirror of rows for history snapshots taken outside setState updaters.
  const rowsRef = useRef<BookmarkRow[]>([]);
  rowsRef.current = rows;

  const originalFile = files[0] ?? null;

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
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  useEffect(() => {
    if (editingId !== null) renameInputRef.current?.focus();
  }, [editingId]);

  // ─── FEATURE 1: undo / redo history ───────────────────────────────────────
  const MAX_HISTORY = 40;
  const pushHistory = useCallback(() => {
    undoStackRef.current = [...undoStackRef.current.slice(-(MAX_HISTORY - 1)), rowsRef.current.map((r) => ({ ...r }))];
    if (undoStackRef.current.length > MAX_HISTORY) undoStackRef.current = undoStackRef.current.slice(-MAX_HISTORY);
    redoStackRef.current = [];
    setHistoryMeta({ u: undoStackRef.current.length, r: 0 });
  }, []);
  const resetHistory = useCallback(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistoryMeta({ u: 0, r: 0 });
  }, []);
  const undo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [...redoStackRef.current, rowsRef.current.map((r) => ({ ...r }))];
    setRows(prev);
    setEditingId(null);
    setEditingValue('');
    setHistoryMeta({ u: undoStackRef.current.length, r: redoStackRef.current.length });
    setDirty(true);
  }, []);
  const redo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [...undoStackRef.current, rowsRef.current.map((r) => ({ ...r }))];
    setRows(next);
    setEditingId(null);
    setEditingValue('');
    setHistoryMeta({ u: undoStackRef.current.length, r: redoStackRef.current.length });
    setDirty(true);
  }, []);
  const canUndo = historyMeta.u > 0;
  const canRedo = historyMeta.r > 0;

  // Ctrl/Cmd+Z (undo), Ctrl/Cmd+Shift+Z / Ctrl/Cmd+Y (redo) — ignored while
  // typing inside an input, textarea, select or contenteditable element.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      if (k === 'z' && !e.shiftKey) undo();
      else redo();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  // ─── Upload + outline reading ──────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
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
    setRows([]);
    setOutlineFound(false);
    setOutlineTruncated(false);
    setDirty(false);
    setEditingId(null);
    setPreviewPage(1);
    setActiveRowId(null);
    setPageSizePt(null);
    setSearchQuery('');
    setCollapsedIds(new Set());
    resetHistory();
    setLoadingOutline(true);
    const seq = ++loadSeqRef.current; // BUG 4: invalidate any in-flight parse
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const buf = await pdfs[0].arrayBuffer();
        if (seq !== loadSeqRef.current) return;
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;

        const pdfjsLib = await loadPdfjs();
        const task = pdfjsLib.getDocument({
          data: bytes.slice(),
          disableRange: true,
          disableStream: true,
        });
        const doc = await task.promise;
        if (seq !== loadSeqRef.current) {
          try { void task.destroy(); } catch { /* ignore */ }
          return;
        }
        setPageCount(doc.numPages);

        const built: BookmarkRow[] = [];
        let truncated = false;
        let found = false;
        try {
          const outline = (await doc.getOutline()) as OutlineItemLike[] | null;
          if (outline && outline.length > 0) {
            found = true;
            // Recursive walk over the whole outline tree. The editor displays
            // a two-level tree (existing model, kept as the sensible nesting
            // cap), so outline levels deeper than one nesting level clamp
            // into the indented tier instead of being dropped. Recursion is
            // depth-capped to guard against pathological files.
            // BUG 1: colour (0..255 RGB), bold, italic and the open/closed
            // flag are read straight off the outline item so a styled PDF
            // round-trips its /C and /F entries through an untouched save.
            const walk = async (items: OutlineItemLike[], depth: number): Promise<void> => {
              for (const item of items) {
                if (built.length >= MAX_ROWS) { truncated = true; return; }
                built.push({
                  id: idRef.current++,
                  title: (item.title || 'Untitled').trim(),
                  page: await resolveDestPage(doc, item),
                  level: depth >= 1 ? 1 : 0,
                  color: rgb255ToHex(item.color),
                  bold: item.bold === true,
                  italic: item.italic === true,
                  open: item.open === false ? false : true,
                });
                const kids = Array.isArray(item.items) ? item.items : [];
                if (kids.length > 0 && depth < 8) await walk(kids, depth + 1);
                if (truncated) return;
              }
            };
            await walk(outline, 0);
          }
        } catch {
          // unreadable outline — treat as "no bookmarks"
          found = false;
        }
        try { void task.destroy(); } catch { /* ignore */ }
        if (seq !== loadSeqRef.current) return;
        setRows(built);
        setOutlineFound(found);
        setOutlineTruncated(truncated);
      } catch (err) {
        if (seq !== loadSeqRef.current) return;
        fileBytesRef.current = null;
        setPageCount(0);
        setError(err instanceof Error ? err.message : 'That PDF could not be opened. Try a different file.');
      } finally {
        if (seq === loadSeqRef.current) setLoadingOutline(false);
      }
    })();
  }, [resetResult, resetHistory]);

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

  // ─── Row mutations ─────────────────────────────────────────────────────────
  const markDirty = useCallback(() => setDirty(true), []);

  const startRename = useCallback((row: BookmarkRow) => {
    setEditingId(row.id);
    setEditingValue(row.title);
  }, []);

  const commitRename = useCallback(() => {
    if (editingId === null) return;
    const title = editingValue.trim() || 'Untitled';
    pushHistory();
    setRows((prev) => prev.map((r) => (r.id === editingId ? { ...r, title } : r)));
    setEditingId(null);
    setEditingValue('');
    markDirty();
  }, [editingId, editingValue, markDirty, pushHistory]);

  const cancelRename = useCallback(() => {
    setEditingId(null);
    setEditingValue('');
  }, []);

  const setPage = useCallback((id: number, raw: string) => {
    pushHistory();
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (raw.trim() === '') return { ...r, page: null };
        const n = parseInt(raw, 10);
        if (!Number.isFinite(n) || n < 1) return { ...r, page: null };
        return { ...r, page: Math.min(n, Math.max(1, pageCount)) };
      })
    );
    markDirty();
  }, [pageCount, markDirty, pushHistory]);

  // BUG 3: level validation lives in state too — row 0 (or a row with no
  // preceding top-level entry) can never become indented, no matter how the
  // Select is driven.
  const setLevel = useCallback((id: number, rawLevel: 0 | 1) => {
    pushHistory();
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx < 0) return prev;
      let level: 0 | 1 = rawLevel;
      if (level === 1) {
        const hasParent = idx > 0 && prev.slice(0, idx).some((r) => r.level === 0);
        if (idx === 0 || !hasParent) level = 0;
      }
      if (prev[idx].level === level) return prev;
      return prev.map((r) => (r.id === id ? { ...r, level } : r));
    });
    markDirty();
  }, [markDirty, pushHistory]);

  // ─── Live preview ↔ bookmark row sync ────────────────────────────────────
  // Clicking a bookmark row (or its title) makes it the active row and jumps
  // the live preview to its target page.
  const jumpToRow = useCallback((row: BookmarkRow) => {
    setActiveRowId(row.id);
    if (row.page !== null && row.page >= 1) {
      setPreviewPage(Math.min(row.page, Math.max(1, pageCount)));
    }
  }, [pageCount]);

  // Stepper / preview navigation. BUG 2: browsing the preview NEVER touches
  // rows or the active row — page targets only change through explicit row
  // edits or the per-row "Set p.N" button below.
  const goPreviewPage = useCallback((n: number) => {
    const target = Math.min(Math.max(1, Math.round(n)), Math.max(1, pageCount));
    setPreviewPage(target);
  }, [pageCount]);

  // BUG 2: explicit per-row action — assign the page currently shown in the
  // preview to this bookmark. Always an intentional user click.
  const assignPreviewPageToRow = useCallback((row: BookmarkRow) => {
    pushHistory();
    const target = Math.min(Math.max(1, previewPage), Math.max(1, pageCount));
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, page: target } : r)));
    markDirty();
  }, [previewPage, pageCount, markDirty, pushHistory]);

  // Page-number input on a row: clamps 1..numPages + marks dirty (setPage)
  // and keeps the preview in step with the typed page.
  const handleRowPageInput = useCallback((row: BookmarkRow, raw: string) => {
    setPage(row.id, raw);
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 1) {
      setActiveRowId(row.id);
      setPreviewPage(Math.min(n, Math.max(1, pageCount)));
    }
  }, [setPage, pageCount]);

  // BUG 3: subtree-safe reorder. A level-0 row moves together with its whole
  // contiguous subtree (past the neighbouring chapter block INCLUDING that
  // neighbour's children) so nested sections never detach into the wrong
  // chapter. A level-1 child can only swap within its parent chapter's child
  // range — crossing chapters requires an explicit outdent first.
  const moveRow = useCallback((index: number, dir: -1 | 1) => {
    pushHistory();
    setRows((prev) => {
      const next = [...prev];
      if (index < 0 || index >= next.length) return prev;
      const row = next[index];
      const blockEnd = (start: number): number => {
        let e = start;
        while (e + 1 < next.length && next[e + 1].level === 1) e += 1;
        return e;
      };
      if (row.level === 0) {
        const end = blockEnd(index); // last row of this subtree
        const block = next.slice(index, end + 1);
        if (dir === 1) {
          const nStart = end + 1;
          if (nStart >= next.length || next[nStart].level !== 0) return prev;
          const nEnd = blockEnd(nStart);
          const nb = next.slice(nStart, nEnd + 1);
          next.splice(index, block.length + nb.length, ...nb, ...block);
        } else {
          let pTop = index - 1;
          if (pTop < 0) return prev;
          if (next[pTop].level === 1) {
            while (pTop - 1 >= 0 && next[pTop - 1].level === 1) pTop -= 1;
            pTop -= 1; // the level-0 owner of those children
          }
          if (pTop < 0 || next[pTop].level !== 0) return prev;
          const pb = next.slice(pTop, index); // previous chapter block incl. children
          next.splice(pTop, index - pTop + block.length, ...block, ...pb);
        }
        return next;
      }
      // level 1: clamp swaps inside the parent chapter's child range
      let parentIdx = index - 1;
      while (parentIdx >= 0 && next[parentIdx].level === 1) parentIdx -= 1;
      const childEnd = blockEnd(index);
      if (dir === -1) {
        if (index - 1 <= parentIdx || index - 1 < 0) return prev; // parent / boundary
        const tmp = next[index];
        next[index] = next[index - 1];
        next[index - 1] = tmp;
      } else {
        if (index + 1 > childEnd || index + 1 >= next.length) return prev; // next chapter
        const tmp = next[index];
        next[index] = next[index + 1];
        next[index + 1] = tmp;
      }
      return next;
    });
    markDirty();
  }, [markDirty, pushHistory]);

  // BUG 3: orphan-safe delete — removing a level-0 parent promotes its
  // immediate contiguous level-1 children to level 0 so they are never
  // silently adopted by an unrelated chapter above.
  const deleteRow = useCallback((id: number) => {
    pushHistory();
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx < 0) return prev;
      const out = prev.filter((r) => r.id !== id);
      if (prev[idx].level === 0) {
        let j = idx;
        while (j < out.length && out[j].level === 1) {
          out[j] = { ...out[j], level: 0 };
          j += 1;
        }
      }
      return out;
    });
    if (editingId === id) cancelRename();
    setActiveRowId((cur) => (cur === id ? null : cur));
    markDirty();
  }, [editingId, cancelRename, markDirty, pushHistory]);

  const addBookmark = useCallback(() => {
    pushHistory();
    const newId = idRef.current++;
    setRows((prev) => [
      ...prev,
      { id: newId, title: 'New bookmark', page: 1, level: 0 },
    ]);
    // Focus the newest row immediately: its title opens in edit mode (the
    // existing effect also focuses the input when editingId changes).
    setEditingId(newId);
    setEditingValue('New bookmark');
    setTimeout(() => {
      if (renameInputRef.current) {
        renameInputRef.current.focus();
        renameInputRef.current.select();
      }
      listEndRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 60);
    markDirty();
  }, [markDirty, pushHistory]);

  // One-click bookmark from the live preview header: lands at the end of the
  // list carrying the page currently shown in the preview.
  const addBookmarkFromPreview = useCallback(() => {
    pushHistory();
    const target = Math.min(Math.max(1, previewPage), Math.max(1, pageCount));
    const newId = idRef.current++;
    setRows((prev) => [
      ...prev,
      { id: newId, title: `Page ${target}`, page: target, level: 0 },
    ]);
    setActiveRowId(newId);
    setTimeout(() => listEndRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    markDirty();
  }, [previewPage, pageCount, markDirty, pushHistory]);

  // Clear All — wipes the list; saving afterwards strips the outline.
  const clearAllBookmarks = useCallback(() => {
    if (rows.length === 0) return;
    if (!window.confirm('Remove every bookmark from the list? Saving afterwards will strip the outline from this PDF.')) return;
    pushHistory();
    setRows([]);
    setSearchQuery('');
    setCollapsedIds(new Set());
    if (editingId !== null) cancelRename();
    setActiveRowId(null);
    markDirty();
  }, [rows.length, editingId, cancelRename, markDirty, pushHistory]);

  // ─── PDFCraft bookmark_set_style / expand-collapse parity ──────────────────
  const updateRow = useCallback((id: number, patch: Partial<Pick<BookmarkRow, 'color' | 'bold' | 'italic' | 'open'>>) => {
    pushHistory();
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    markDirty();
  }, [markDirty, pushHistory]);

  // ─── PDFCraft bookmark_export / bookmark_import (JSON) ─────────────────────
  const exportBookmarksJson = useCallback(() => {
    // Nested nodes, matching PDFCraft's portable bookmark file shape.
    const nodes: Array<Record<string, unknown>> = [];
    let cur: Record<string, unknown> | null = null;
    for (const r of rows) {
      const node: Record<string, unknown> = { title: r.title, page: r.page ?? null, open: r.open !== false };
      if (r.color) node.color = hexToRgbArr(r.color);
      if (r.bold) node.bold = true;
      if (r.italic) node.italic = true;
      if (r.level === 0) {
        nodes.push(node);
        cur = node;
      } else if (cur) {
        const kids = (cur.children as Array<Record<string, unknown>>) ?? [];
        kids.push(node);
        cur.children = kids;
      } else {
        nodes.push(node);
      }
    }
    const payload = JSON.stringify({ bookmarks: nodes }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(originalFile?.name ?? 'bookmarks').replace(/\.pdf$/i, '')}-bookmarks.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, [rows, originalFile]);

  const importBookmarksJson = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { bookmarks?: unknown };
      const list = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : Array.isArray(parsed) ? parsed : null;
      if (!list) throw new Error('no bookmarks list');
      const out: BookmarkRow[] = [];
      // BUG 4: imported page targets are clamped into [1, pageCount] (or kept
      // raw when no document is loaded yet) so a corrupt JSON file can never
      // inject out-of-bounds or NaN page targets.
      const pageMax = pageCount > 0 ? Math.max(1, pageCount) : null;
      const walk = (items: unknown[], level: 0 | 1) => {
        for (const item of items) {
          if (out.length >= MAX_ROWS) return;
          if (!item || typeof item !== 'object') continue;
          const o = item as Record<string, unknown>;
          const title = typeof o.title === 'string' && o.title.trim() ? o.title : 'Untitled';
          const pageRaw = typeof o.page === 'number' && Number.isFinite(o.page) ? o.page : null;
          const page = pageRaw !== null && pageRaw >= 1
            ? pageMax !== null ? Math.min(Math.floor(pageRaw), pageMax) : Math.floor(pageRaw)
            : null;
          const color = Array.isArray(o.color) && o.color.length === 3 ? rgbArrToHex(o.color as number[]) : null;
          out.push({
            id: idRef.current++,
            title,
            page,
            level,
            color,
            bold: o.bold === true,
            italic: o.italic === true,
            open: o.open !== false,
          });
          if (level === 0 && Array.isArray(o.children)) walk(o.children, 1);
        }
      };
      walk(list, 0);
      if (out.length === 0) throw new Error('empty bookmark file');
      pushHistory();
      setRows(out);
      setSearchQuery('');
      setCollapsedIds(new Set());
      markDirty();
    } catch {
      setError('Not a bookmark JSON file.');
    }
  }, [markDirty, pushHistory, pageCount]);

  // ─── PDFCraft bookmark_from_text_styles: propose bookmarks from headings ───
  const findHeadingBookmarks = useCallback(async () => {
    if (!originalFile || pageCount <= 0) return;
    setBusyOutline(true);
    setError(null);
    // BUG 4: a second upload while this scan runs invalidates its result; a
    // corrupt or empty text layer is skipped instead of throwing.
    const seq = loadSeqRef.current;
    try {
      const pdfjsLib = await loadPdfjs();
      const buf = new Uint8Array(await originalFile.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: buf, disableRange: true, disableStream: true });
      const doc = await task.promise;
      if (seq !== loadSeqRef.current || !(doc.numPages > 0)) {
        try { void task.destroy(); } catch { /* ignore */ }
        return;
      }
      // Body size = the most common font size across sampled pages.
      const sizes = new Map<number, number>();
      const samplePages = Math.min(doc.numPages, 40);
      const perPageHeadings: Array<{ page: number; title: string; size: number }> = [];
      for (let p = 1; p <= samplePages; p += 1) {
        const page = await doc.getPage(p);
        let tc: { items?: unknown } | null = null;
        try {
          tc = (await page.getTextContent()) as { items?: unknown } | null;
        } catch {
          tc = null; // unreadable text layer — skip the page
        }
        const items = tc && Array.isArray(tc.items) ? (tc.items as Array<{ str?: string; transform?: number[] }>) : [];
        for (const it of items) {
          const s = (it.str || '').trim();
          if (!s) continue;
          const tr = Array.isArray(it.transform) && it.transform.length >= 6 ? it.transform : [1, 0, 0, 1, 0, 0];
          const size = Math.round(Math.hypot(tr[2] ?? 0, tr[3] ?? 0));
          if (size <= 0 || size > 400) continue;
          sizes.set(size, (sizes.get(size) ?? 0) + s.length);
          if (s.length >= 3 && s.length <= 120) perPageHeadings.push({ page: p, title: s.slice(0, 90), size });
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      try { void task.destroy(); } catch { /* ignore */ }
      if (seq !== loadSeqRef.current) return;
      let bodySize = 0;
      let best = -1;
      for (const [size, weight] of sizes) {
        if (weight > best) {
          best = weight;
          bodySize = size;
        }
      }
      const threshold = bodySize > 0 ? bodySize * 1.35 : 0;
      const picked = threshold > 0 ? perPageHeadings.filter((h) => h.size >= threshold) : [];
      if (picked.length === 0) {
        setError('No larger heading text found.');
        return;
      }
      pushHistory();
      setRows((prev) => {
        const room = Math.max(0, MAX_ROWS - prev.length);
        const additions = picked.slice(0, room).map((h) => ({
          id: idRef.current++,
          title: h.title,
          page: Math.min(h.page, Math.max(1, pageCount)),
          level: 0 as const,
          open: true,
        }));
        return [...prev, ...additions];
      });
      markDirty();
    } catch {
      setError('Could not read the text styles. Try a different PDF.');
    } finally {
      setBusyOutline(false);
    }
  }, [originalFile, pageCount, markDirty, pushHistory]);

  // ─── Save PDF: write a fresh /Outlines tree (pdf-lib low-level) ────────────
  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || (!dirty && rows.length === 0);

  const handleSave = useCallback(async () => {
    if (!originalFile || !fileBytesRef.current || pageCount <= 0) return;
    // Existing empty-outline flow (saving strips the bookmarks) now asks for
    // confirmation before it runs.
    if (rows.length === 0 && outlineFound) {
      if (!window.confirm('Save with an empty bookmark list? This removes every bookmark from the PDF.')) return;
    }
    setError(null);
    setIsProcessing(true);
    setHasResult(false);
    try {
      const { PDFDocument, PDFName, PDFArray, PDFDict, PDFNumber, PDFHexString, PDFNull } = await import('pdf-lib');
      const src = await PDFDocument.load(fileBytesRef.current.slice(), { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const ctx = src.context;
      const pageRefs = src.getPages().map((p) => p.ref);

      if (rows.length === 0) {
        // Empty list over an outline that existed → strip the bookmarks.
        try {
          src.catalog.delete(PDFName.of('Outlines'));
        } catch {
          // no outline key — fine
        }
      } else {
        const normalized = rows.map((r) => ({
          title: r.title.trim() || 'Untitled',
          page: r.page && r.page >= 1 && r.page <= pageRefs.length ? Math.floor(r.page) : 1,
          level: (r.level === 1 ? 1 : 0) as 0 | 1,
          // PDFCraft parity: carried through to /C, /F and the open/closed /Count.
          color: r.color ?? null,
          bold: r.bold === true,
          italic: r.italic === true,
          open: r.open !== false,
        }));
        // The first entry must be a top-level item for a valid tree.
        if (normalized[0].level === 1) normalized[0].level = 0;

        const outlinesDict = PDFDict.withContext(ctx);
        outlinesDict.set(PDFName.of('Type'), PDFName.of('Outlines'));
        const outlinesRef = ctx.register(outlinesDict);

        // Where a bookmark's page opens (PDFCraft LinkZoom/destination parity).
        const pushDest = (d: (typeof PDFArray.prototype), targetPage: number) => {
          const ref = pageRefs[targetPage - 1];
          d.push(ref);
          if (destView === 'fit_width') {
            d.push(PDFName.of('FitH'));
            d.push(PDFNull);
          } else if (destView === 'fit_height') {
            d.push(PDFName.of('FitV'));
            d.push(PDFNull);
          } else if (destView === 'fit_visible') {
            d.push(PDFName.of('FitB'));
          } else if (destView === 'inherit') {
            d.push(PDFName.of('XYZ'));
            d.push(PDFNull);
            d.push(PDFNull);
            d.push(PDFNull);
          } else if (destView === 'actual') {
            d.push(PDFName.of('XYZ'));
            d.push(PDFNull);
            d.push(PDFNull);
            d.push(PDFNumber.of(1));
          } else {
            d.push(PDFName.of('Fit'));
          }
        };

        const made = normalized.map((n) => {
          const d = PDFDict.withContext(ctx);
          // Outline titles are text strings — PDFHexString.fromText encodes
          // UTF-16BE, so any Unicode title (Hindi, regional scripts, quotes,
          // symbols) exports cleanly without a WinAnsi font. The catch is
          // belt and braces: one stray title can never crash the export.
          try {
            d.set(PDFName.of('Title'), PDFHexString.fromText(n.title));
          } catch {
            d.set(PDFName.of('Title'), PDFHexString.fromText(n.title.replace(/[^\x20-\x7E]/g, '?')));
          }
          const dest = PDFArray.withContext(ctx);
          pushDest(dest, n.page);
          d.set(PDFName.of('Dest'), dest);
          // PDFCraft bookmark_set_style parity: colour (/C) and bold/italic (/F flags:
          // 1 = italic, 2 = bold).
          if (n.color) {
            const [r, g, b] = hexToRgbArr(n.color);
            const cArr = PDFArray.withContext(ctx);
            cArr.push(PDFNumber.of(r));
            cArr.push(PDFNumber.of(g));
            cArr.push(PDFNumber.of(b));
            d.set(PDFName.of('C'), cArr);
          }
          const fFlags = (n.italic ? 1 : 0) + (n.bold ? 2 : 0);
          if (fFlags !== 0) d.set(PDFName.of('F'), PDFNumber.of(fFlags));
          return { dict: d, ref: ctx.register(d) };
        });

        // Parent pointers: level-0 → root, level-1 → nearest preceding level-0.
        const parentIdx: number[] = [];
        let curTop = -1;
        normalized.forEach((n) => {
          if (n.level === 0) {
            curTop = parentIdx.length;
            parentIdx.push(-1);
          } else {
            parentIdx.push(curTop);
          }
        });

        // Sibling-aware Prev/Next chain.
        made.forEach((m, i) => {
          m.dict.set(PDFName.of('Parent'), parentIdx[i] === -1 ? outlinesRef : made[parentIdx[i]].ref);
          let prev = -1;
          for (let j = i - 1; j >= 0; j -= 1) {
            if (parentIdx[j] === parentIdx[i]) { prev = j; break; }
          }
          if (prev >= 0) m.dict.set(PDFName.of('Prev'), made[prev].ref);
          let next = -1;
          for (let j = i + 1; j < made.length; j += 1) {
            if (parentIdx[j] === parentIdx[i]) { next = j; break; }
          }
          if (next >= 0) m.dict.set(PDFName.of('Next'), made[next].ref);
        });

        // Root First / Last / Count (top-level entries only).
        const tops = normalized.map((n, i) => (n.level === 0 ? i : -1)).filter((i) => i >= 0);
        outlinesDict.set(PDFName.of('First'), made[tops[0]].ref);
        outlinesDict.set(PDFName.of('Last'), made[tops[tops.length - 1]].ref);
        outlinesDict.set(PDFName.of('Count'), PDFNumber.of(tops.length));

        // Parents with children get an open (positive) or closed (negative) /Count,
        // as PDFCraft's OutlineNode `open` flag writes it — plus the mandatory
        // /First and /Last pointers to their first and last child. Without
        // /First//Last the nested subtree is unreachable in every reader.
        tops.forEach((t) => {
          const kids = normalized.map((_, i) => i).filter((i) => parentIdx[i] === t);
          if (kids.length > 0) {
            const open = normalized[t].open !== false;
            made[t].dict.set(PDFName.of('Count'), PDFNumber.of(open ? kids.length : -kids.length));
            made[t].dict.set(PDFName.of('First'), made[kids[0]].ref);
            made[t].dict.set(PDFName.of('Last'), made[kids[kids.length - 1]].ref);
          }
        });

        // Replaces any existing outline key.
        src.catalog.set(PDFName.of('Outlines'), outlinesRef);
      }

      const outBytes = await src.save({ useObjectStreams: true });
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-bookmarks.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      closeSettingsNow();
    }
  }, [originalFile, pageCount, rows, destView, outlineFound]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'bookmarks.pdf';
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
    setRows([]);
    setOutlineFound(false);
    setOutlineTruncated(false);
    setDirty(false);
    setEditingId(null);
    setPreviewPage(1);
    setActiveRowId(null);
    setPageSizePt(null);
  }, [resetResult]);

  const topLevelCount = rows.filter((r) => r.level === 0).length;
  const indentedCount = rows.length - topLevelCount;
  const unknownCount = rows.filter((r) => r.page === null).length;

  // ─── FEATURE 2: search filter + collapse, computed over the flat row list ─
  const q = searchQuery.trim().toLowerCase();
  const searching = q.length > 0;
  const visibleEntries = useMemo(() => {
    const match = (r: BookmarkRow) =>
      !searching || r.title.toLowerCase().includes(q) || (r.page !== null && String(r.page).includes(q));
    const out: Array<{ row: BookmarkRow; index: number }> = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      if (r.level === 1 && !searching) {
        // Hide children of a collapsed parent chapter.
        let p = i - 1;
        while (p >= 0 && rows[p].level === 1) p -= 1;
        if (p >= 0 && collapsedIds.has(rows[p].id)) continue;
      }
      if (!match(r)) continue;
      out.push({ row: r, index: i });
    }
    return out;
  }, [rows, collapsedIds, searching, q]);
  const hasChildren = useCallback((index: number) => index + 1 < rows.length && rows[index + 1].level === 1, [rows]);
  const toggleCollapse = useCallback((id: number) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // ─── FEATURE 3: bulk page offset shifter ──────────────────────────────
  const applyBulkShift = useCallback(() => {
    const delta = parseInt(shiftAmount.trim(), 10);
    if (!Number.isFinite(delta) || delta === 0 || rows.length === 0) return;
    const max = Math.max(1, pageCount);
    pushHistory();
    setRows((prev) => prev.map((r) => (r.page === null ? r : { ...r, page: Math.min(max, Math.max(1, r.page + delta)) })));
    setShiftAmount('');
    markDirty();
  }, [shiftAmount, pageCount, rows.length, pushHistory, markDirty]);

  // ─── Desktop keyboard shortcuts (additive shared engine) ───
  // Ctrl/Cmd+S + Ctrl/Cmd+Enter run the Save CTA. Delete is deliberately NOT
  // wired: deleteRow is row-scoped (per-row X button) and a global Delete key
  // with no selection concept would be a guess. No other handlers apply.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Bookmarks',
    handlers: {
      onSave: () => { void handleSave(); },
    },
  });

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<Bookmark className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Bookmarks Editor"
            tagline="Read the bookmarks (outline) stored inside any PDF, then rename entries, fix page targets, reorder, nest sections or delete junk — and save a fresh table of contents that every reader shows in its sidebar. 100% browser-based — your PDF never leaves your device."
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
                        <div className="text-[10px] text-muted-foreground mb-0.5">Bookmarks</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{rows.length}</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-center text-muted-foreground">
                      {rows.length === 0
                        ? 'The outline was removed — this PDF now has no bookmarks.'
                        : `${rows.length} bookmark${rows.length === 1 ? '' : 's'} written (${topLevelCount} top level${indentedCount > 0 ? `, ${indentedCount} indented` : ''}).`}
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
                <PdfToolNavRail activeHref="/pdf-bookmarks/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 bookmark-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .bookmark-workspace button, .bookmark-workspace div, .bookmark-workspace canvas, .bookmark-workspace aside { border-radius: 0 !important; }
                    .bookmark-workspace { overflow: hidden !important; }
                    .bookmark-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .bookmark-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .bookmark-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .bookmark-workspace > div > div:first-child,
                    .bookmark-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .bookmark-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .bookmark-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .bookmark-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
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
                    title="PDF Bookmarks"
                    icon={<Bookmark className="h-5 w-5" />}
                    leftPaneExtras={shortcuts.button}
                    infoText="Edits are written into the saved file."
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
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      rows.length === 0 && outlineFound
                        ? 'Saving will remove every bookmark from this PDF.'
                        : rows.length === 0
                          ? 'No bookmarks yet.'
                          : `${rows.length} bookmark${rows.length === 1 ? '' : 's'} will be written, ${topLevelCount} top level${indentedCount > 0 ? `, ${indentedCount} indented` : ''}.`
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Live page preview (same-to-same chrome across PDF tools) —
                            clean stage: only the page canvas and the vertical
                            thumbnail rail. Page navigation, document info and the
                            bookmark editor list moved into the settings sidebar. */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            ariaLabel="Page preview of the PDF"
                            nav={false}
                            caption={false}
                            pageNum={previewPage}
                            onPageChange={goPreviewPage}
                            onRendered={(info) => setPageSizePt({ w: info.widthPt, h: info.heightPt })}
                          />
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* DOCUMENT — compact info line (moved off the preview stage) */}
                        <PdfSettingsSection>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground truncate" title={originalFile.name}>
                                {originalFile.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                                {formatBytes(originalFile.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                                {pageSizePt ? ` • ${Math.round(pageSizePt.w)} × ${Math.round(pageSizePt.h)} pt` : ''}
                              </div>
                            </div>
                          </div>
                        </PdfSettingsSection>

                        {/* PAGE NAVIGATION — 100% synced with the thumbnail rail on
                            the stage; drives the exact same previewPage state. */}
                        <PdfSettingsSection label="Page Navigation">
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={pageCount > 0 ? pageCount : null}
                            onPageChange={goPreviewPage}
                            disabled={pageCount <= 0}
                          />
                        </PdfSettingsSection>

                        {/* BOOKMARKS — editor list (moved off the preview stage into
                            the settings sidebar). Row click jumps the stage preview. */}
                        <PdfSettingsSection>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                              Bookmarks ({rows.length})
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={undo}
                                disabled={!canUndo}
                                className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                aria-label="Undo last change"
                                title="Undo (Ctrl+Z)"
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={redo}
                                disabled={!canRedo}
                                className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                aria-label="Redo change"
                                title="Redo (Ctrl+Shift+Z)"
                              >
                                <Redo2 className="h-3.5 w-3.5" />
                              </button>
                              {rows.length > 0 && (
                                <button
                                  type="button"
                                  onClick={clearAllBookmarks}
                                  className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground hover:text-red-500 transition-colors"
                                  aria-label="Clear all bookmarks"
                                >
                                  Clear All
                                </button>
                              )}
                              {loadingOutline && (
                                <div className="flex items-center gap-1.5">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                  <span className="text-[11px] text-muted-foreground">Reading outline…</span>
                                </div>
                              )}
                            </div>
                          </div>

                            {!loadingOutline && rows.length === 0 ? (
                              <div className="py-4 text-center">
                                <Bookmark className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                                <p className="text-xs font-semibold text-foreground mb-1">
                                  {outlineFound ? 'All bookmarks were deleted.' : 'This PDF has no bookmarks yet.'}
                                </p>
                                <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                  {outlineFound
                                    ? 'Save now to keep it that way.'
                                    : 'One entry per section.'}
                                </p>
                                <Button
                                  type="button"
                                  onClick={addBookmark}
                                  variant="outline"
                                  className="h-11 rounded-xl gap-1.5"
                                  aria-label="Add bookmark"
                                >
                                  <Plus className="h-4 w-4" /> Add bookmark
                                </Button>
                              </div>
                            ) : (
                              <div className="max-h-[420px] overflow-y-auto space-y-2 pr-0.5">
                                {/* FEATURE 2: real-time search filter */}
                                {rows.length > 5 && (
                                  <div className="relative">
                                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                                    <Input
                                      type="text"
                                      value={searchQuery}
                                      onChange={(e) => setSearchQuery(e.target.value)}
                                      placeholder="Filter by title or page…"
                                      className="h-9 pl-8 pr-8 text-xs"
                                      aria-label="Search bookmarks"
                                    />
                                    {searchQuery && (
                                      <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                        aria-label="Clear search"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                )}
                                {visibleEntries.length === 0 && searching && (
                                  <p className="py-3 text-center text-[11px] text-muted-foreground">No bookmarks match “{searchQuery}”.</p>
                                )}
                                {visibleEntries.map(({ row, index }) => {
                                  const editing = editingId === row.id;
                                  // Indent is only possible when a preceding top-level
                                  // entry exists to nest under.
                                  const canIndent = index > 0 && rows.slice(0, index).some((r) => r.level === 0);
                                  const kidsHere = row.level === 0 && hasChildren(index);
                                  const collapsed = collapsedIds.has(row.id);
                                  return (
                                    <div
                                      key={row.id}
                                      onClick={(e) => {
                                        // Row click → jump the live preview to this
                                        // bookmark's target page. Interactive controls
                                        // inside the row keep their own behaviour.
                                        const t = e.target as HTMLElement;
                                        if (t.closest('button, input, select, a, label')) return;
                                        jumpToRow(row);
                                      }}
                                      className={
                                        'rounded border p-2.5 flex flex-col gap-2 cursor-pointer transition-colors ' +
                                        (row.level === 1
                                          ? (activeRowId === row.id
                                            ? 'border-primary/60 bg-muted/20 ml-4 sm:ml-6 border-l-2 border-l-primary'
                                            : 'border-border/50 bg-muted/20 ml-4 sm:ml-6 border-l-2 border-l-primary/40')
                                          : (activeRowId === row.id
                                            ? 'border-primary/60 bg-background'
                                            : 'border-border/70 bg-background')) +
                                        (activeRowId === row.id ? ' ring-1 ring-primary/30' : '')
                                      }
                                    >
                                      {/* Title + actions */}
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {row.level === 0 && kidsHere ? (
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); toggleCollapse(row.id); }}
                                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                                            aria-expanded={!collapsed}
                                            aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${row.title}`}
                                            title={collapsed ? 'Expand chapter' : 'Collapse chapter'}
                                          >
                                            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                          </button>
                                        ) : row.level === 0 ? (
                                          <Bookmark className="h-4 w-4 text-primary shrink-0" />
                                        ) : (
                                          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                        )}
                                        {editing ? (
                                          <Input
                                            ref={renameInputRef}
                                            value={editingValue}
                                            onChange={(e) => setEditingValue(e.target.value)}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') commitRename();
                                              if (e.key === 'Escape') cancelRename();
                                            }}
                                            className="h-9 text-sm flex-1"
                                            aria-label="Bookmark title"
                                          />
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => { startRename(row); jumpToRow(row); }}
                                            className="min-w-0 flex-1 text-left text-xs sm:text-sm font-semibold text-foreground truncate hover:text-primary transition-colors"
                                            title={row.title + ' — click to rename'}
                                            aria-label={`Bookmark: ${row.title}. Click to rename.`}
                                          >
                                            {row.title}
                                          </button>
                                        )}
                                        {editing ? (
                                          <>
                                            <button
                                              type="button"
                                              onClick={commitRename}
                                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-primary hover:bg-primary/10 transition-colors"
                                              aria-label="Save title"
                                            >
                                              <CheckCircle2 className="h-4 w-4" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={cancelRename}
                                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted/60 transition-colors"
                                              aria-label="Cancel rename"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </button>
                                          </>
                                        ) : (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => startRename(row)}
                                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                                              aria-label={`Rename ${row.title}`}
                                            >
                                              <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => deleteRow(row.id)}
                                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                              aria-label={`Delete ${row.title}`}
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </button>
                                          </>
                                        )}
                                      </div>

                                      {/* Page + level + reorder */}
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <label className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground shrink-0">
                                          PAGE
                                          <Input
                                            type="number"
                                            min={1}
                                            max={pageCount}
                                            value={row.page ?? ''}
                                            placeholder="?"
                                            onChange={(e) => handleRowPageInput(row, e.target.value)}
                                            className="h-9 w-16 text-center text-xs"
                                            aria-label={`Page for ${row.title}`}
                                          />
                                        </label>
                                        {/* BUG 2: explicit per-row action — make the
                                            bookmark target the page shown in the preview. */}
                                        <button
                                          type="button"
                                          onClick={() => assignPreviewPageToRow(row)}
                                          className="h-9 shrink-0 rounded border border-border bg-background px-2 text-[10px] font-bold text-muted-foreground hover:border-primary/60 hover:text-primary transition-colors"
                                          aria-label={`Set page ${previewPage} for ${row.title}`}
                                          title={`Assign the previewed page (${previewPage}) to this bookmark`}
                                        >
                                          Set p.{previewPage}
                                        </button>
                                        <div className="min-w-[110px] flex-1 max-w-[160px]">
                                          <Select
                                            value={row.level === 0 ? 'top' : 'indent'}
                                            onValueChange={(v) => setLevel(row.id, v === 'top' ? 0 : 1)}
                                          >
                                            <SelectTrigger className="h-9 text-xs" aria-label={`Level for ${row.title}`}>
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="top">Top level</SelectItem>
                                              <SelectItem value="indent" disabled={!canIndent || index === 0}>Indented</SelectItem>
                                            </SelectContent>
                                          </Select>
                                        </div>
                                        {/* PDFCraft bookmark_set_style parity: colour, bold, italic, open */}
                                        <div className="flex items-center gap-1 flex-wrap">
                                          {ROW_COLORS.map((c) => (
                                            <button
                                              key={c.name}
                                              type="button"
                                              onClick={() => updateRow(row.id, { color: c.hex })}
                                              className={
                                                'inline-flex h-6 w-6 items-center justify-center rounded-full border transition-transform ' +
                                                ((row.color ?? null) === c.hex ? 'border-primary scale-110' : 'border-border/60 hover:scale-105')
                                              }
                                              style={{ backgroundColor: c.hex ?? '#111827', opacity: c.hex ? 1 : 0.55 }}
                                              aria-label={`${c.name} colour for ${row.title}`}
                                              aria-pressed={(row.color ?? null) === c.hex}
                                            >
                                              {!c.hex && <span className="text-[8px] font-bold text-white">A</span>}
                                            </button>
                                          ))}
                                          <button
                                            type="button"
                                            onClick={() => updateRow(row.id, { bold: !row.bold })}
                                            className={
                                              'inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] font-black transition-colors ' +
                                              (row.bold ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground')
                                            }
                                            aria-pressed={!!row.bold}
                                            aria-label={`Bold ${row.title}`}
                                          >
                                            B
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateRow(row.id, { italic: !row.italic })}
                                            className={
                                              'inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] italic font-serif transition-colors ' +
                                              (row.italic ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground')
                                            }
                                            aria-pressed={!!row.italic}
                                            aria-label={`Italic ${row.title}`}
                                          >
                                            I
                                          </button>
                                          {row.level === 0 && (
                                            <button
                                              type="button"
                                              onClick={() => updateRow(row.id, { open: row.open === false })}
                                              className={
                                                'inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[9px] font-bold transition-colors ' +
                                                (row.open === false ? 'border-border text-muted-foreground hover:text-foreground' : 'border-primary/60 bg-primary/5 text-primary')
                                              }
                                              aria-pressed={row.open !== false}
                                              aria-label={`Children of ${row.title} open in the reader`}
                                            >
                                              {row.open === false ? 'closed' : 'open'}
                                            </button>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1 ml-auto">
                                          <button
                                            type="button"
                                            onClick={() => setLevel(row.id, 0)}
                                            disabled={row.level !== 1}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                            aria-label={`Outdent ${row.title} to top level`}
                                            title="Outdent — promote to top level"
                                          >
                                            <ArrowLeft className="h-4 w-4" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setLevel(row.id, 1)}
                                            disabled={row.level === 1 || !canIndent}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                            aria-label={`Indent ${row.title} under the bookmark above`}
                                            title="Indent — nest under the nearest top-level entry"
                                          >
                                            <ArrowRight className="h-4 w-4" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => moveRow(index, -1)}
                                            disabled={index === 0}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                            aria-label={`Move ${row.title} up`}
                                          >
                                            <ChevronUp className="h-4 w-4" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => moveRow(index, 1)}
                                            disabled={index === rows.length - 1}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                            aria-label={`Move ${row.title} down`}
                                          >
                                            <ChevronDown className="h-4 w-4" />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                                {rows.length > 0 && (
                                  <Button
                                    type="button"
                                    onClick={addBookmark}
                                    variant="outline"
                                    className="w-full h-11 rounded-xl gap-1.5"
                                    aria-label="Add bookmark"
                                  >
                                    <Plus className="h-4 w-4" /> Add bookmark
                                  </Button>
                                )}
                                <div ref={listEndRef} aria-hidden="true" />
                              </div>
                            )}

                            {outlineTruncated && (
                              <div className="flex items-start gap-2 mt-2 rounded border border-amber-500/40 bg-amber-500/5 p-2.5">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-[10px] text-muted-foreground leading-relaxed">
                                  Only the first {MAX_ROWS} bookmarks were loaded.
                                </p>
                              </div>
                            )}
                          {unknownCount > 0 && (
                            <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                {unknownCount} bookmark{unknownCount === 1 ? '' : 's'} without a page number — set one each.
                              </p>
                            </div>
                          )}

                          {/* FEATURE 3: bulk page offset shifter — the fix for
                              "pages were inserted/deleted, every target is off". */}
                          {rows.length > 0 && (
                            <div className="mt-2 rounded border border-border/60 bg-card p-2.5 space-y-1.5">
                              <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                                Shift pages (±N)
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  value={shiftAmount}
                                  onChange={(e) => setShiftAmount(e.target.value)}
                                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyBulkShift(); } }}
                                  placeholder="+2 or -1"
                                  className="h-8 w-24 text-xs"
                                  aria-label="Shift pages by"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={applyBulkShift}
                                  className="h-8 flex-1 rounded-lg text-xs"
                                  aria-label="Apply page shift"
                                >
                                  Apply
                                </Button>
                              </div>
                              <p className="text-[10px] text-muted-foreground">
                                Moves every page target by N (clamped to 1–{Math.max(1, pageCount)}). Use undo to revert.
                              </p>
                            </div>
                          )}

                          <p className="text-[11px] text-muted-foreground leading-snug">
                            Click a bookmark row to preview its target page.
                          </p>
                        </PdfSettingsSection>

                        {/* ADD — quick add + one-click bookmark for the page on the stage */}
                        <PdfSettingsSection label="Add Bookmark">
                          <p className="text-[11px] text-muted-foreground mb-2">
                            New entries land at the end of the list.
                          </p>
                          <Button
                            type="button"
                            onClick={addBookmark}
                            className="w-full h-11 rounded-xl gap-2"
                            aria-label="Add bookmark"
                          >
                            <Plus className="h-4 w-4" /> Add bookmark
                          </Button>
                          <Button
                            type="button"
                            onClick={addBookmarkFromPreview}
                            variant="outline"
                            className="mt-2 w-full h-10 rounded-xl gap-2"
                            aria-label={`Bookmark page ${previewPage}`}
                          >
                            <Plus className="h-4 w-4" /> Bookmark Page {previewPage}
                          </Button>
                        </PdfSettingsSection>

                        {/* PDFCraft parity: destination view */}
                        <PdfSettingsSection label="Destination when clicked">
                          <Select value={destView} onValueChange={(v) => setDestView(v as typeof destView)}>
                            <SelectTrigger className="h-9 text-xs" aria-label="Where a bookmark's page opens">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="fit">Fit whole page</SelectItem>
                              <SelectItem value="fit_width">Fit width</SelectItem>
                              <SelectItem value="fit_height">Fit height</SelectItem>
                              <SelectItem value="fit_visible">Fit visible content</SelectItem>
                              <SelectItem value="inherit">Keep the reader zoom</SelectItem>
                              <SelectItem value="actual">100% actual size</SelectItem>
                            </SelectContent>
                          </Select>
                        </PdfSettingsSection>

                        {/* PDFCraft bookmark_export / bookmark_import (JSON) */}
                        <PdfSettingsSection label="Import / Export">
                          <p className="text-[11px] text-muted-foreground mb-2">
                            Save or load the list as JSON.
                          </p>
                          <input
                            ref={importInputRef}
                            type="file"
                            accept="application/json,.json"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) importBookmarksJson(f);
                              e.target.value = '';
                            }}
                            className="hidden"
                            aria-hidden="true"
                            tabIndex={-1}
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Button type="button" variant="outline" className="h-10 rounded-xl gap-1.5" onClick={exportBookmarksJson} aria-label="Export bookmarks to a JSON file">
                              <FileDown className="h-4 w-4" /> Export JSON
                            </Button>
                            <Button type="button" variant="outline" className="h-10 rounded-xl gap-1.5" onClick={() => importInputRef.current?.click()} aria-label="Import bookmarks from a JSON file">
                              <FolderOpen className="h-4 w-4" /> Import JSON
                            </Button>
                          </div>
                        </PdfSettingsSection>

                        {/* PDFCraft bookmark_from_text_styles parity: propose bookmarks from headings */}
                        <PdfSettingsSection label="Auto-bookmarks">
                          <p className="text-[11px] text-muted-foreground mb-2">
                            Adds a bookmark for every heading larger than body text.
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full h-10 rounded-xl gap-1.5"
                            onClick={findHeadingBookmarks}
                            disabled={busyOutline}
                            aria-label="Add bookmarks from heading text styles"
                          >
                            {busyOutline ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                            {busyOutline ? 'Reading text styles…' : 'Find headings'}
                          </Button>
                        </PdfSettingsSection>

                        {/* STATS */}
                        <PdfSettingsSection label="Summary">
                          <div className="grid grid-cols-3 gap-2">
                            <div className="text-center p-2 rounded border border-border/50 bg-card">
                              <div className="text-base font-bold text-foreground tabular-nums">{rows.length}</div>
                              <div className="text-[10px] text-muted-foreground">total</div>
                            </div>
                            <div className="text-center p-2 rounded border border-border/50 bg-card">
                              <div className="text-base font-bold text-foreground tabular-nums">{topLevelCount}</div>
                              <div className="text-[10px] text-muted-foreground">top level</div>
                            </div>
                            <div className="text-center p-2 rounded border border-border/50 bg-card">
                              <div className="text-base font-bold text-foreground tabular-nums">{indentedCount}</div>
                              <div className="text-[10px] text-muted-foreground">indented</div>
                            </div>
                          </div>
                        </PdfSettingsSection>

                        {/* HOW NESTING WORKS + save note */}
                        <PdfSettingsSection last>
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                            How Nesting Works
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Indented entries nest under the nearest Top level entry above.
                          </p>
                          <div className="mt-3 flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Saving replaces the whole outline — pages never change.
                            </p>
                          </div>
                        </PdfSettingsSection>

                      </div>
                    }
                  />
                  {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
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
                  {shortcuts.modal}
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <FeatureList title="The Best Free PDF Bookmark Editor" features={FEATURE_CARDS} band="light" />

            <HowItWorksSteps title="Three Steps to a Better Outline" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            <UseCaseList title="Who Edits PDF Bookmarks?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-bookmarks/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Fix Your PDF Outline?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Rename, reorder, nest or rebuild the bookmark tree. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <Bookmark className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-links/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Link Editor</a>{' · '}
              <a href="/pdf-attachments/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Attachments</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-bookmarks/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
