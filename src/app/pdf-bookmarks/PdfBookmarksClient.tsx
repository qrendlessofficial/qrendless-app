'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Bookmark,
  ListTree,
  Download,
  Shield,
  Settings2,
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
} from '@/components/shared/sprite-icons';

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

type PdfjsDoc = import('pdfjs-dist').PDFDocumentProxy;

/** Outline item dest array → 1-based page number; named/string dests have no page → null. */
async function resolveDestPage(doc: PdfjsDoc, item: { dest: unknown }): Promise<number | null> {
  try {
    const dest = item.dest;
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

  // Inline rename
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  // PDFCraft parity: how a bookmark's page opens (its destination view) and the
  // JSON import file input (bookmark_export / bookmark_import).
  const [destView, setDestView] = useState<'fit' | 'fit_width' | 'fit_height' | 'fit_visible' | 'inherit' | 'actual'>('fit');
  const [busyOutline, setBusyOutline] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const idRef = useRef(1);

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

  useEffect(() => {
    if (editingId !== null) renameInputRef.current?.focus();
  }, [editingId]);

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
    setLoadingOutline(true);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const buf = await pdfs[0].arrayBuffer();
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;

        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const task = pdfjsLib.getDocument({
          data: bytes.slice(),
          disableRange: true,
          disableStream: true,
        });
        const doc = await task.promise;
        setPageCount(doc.numPages);

        const built: BookmarkRow[] = [];
        let truncated = false;
        let found = false;
        try {
          const outline = await doc.getOutline();
          if (outline && outline.length > 0) {
            found = true;
            for (const item of outline) {
              if (built.length >= MAX_ROWS) { truncated = true; break; }
              built.push({
                id: idRef.current++,
                title: (item.title || 'Untitled').trim(),
                page: await resolveDestPage(doc, item),
                level: 0,
              });
              const kids = Array.isArray(item.items) ? item.items : [];
              for (const kid of kids) {
                if (built.length >= MAX_ROWS) { truncated = true; break; }
                built.push({
                  id: idRef.current++,
                  title: ((kid as { title?: string }).title || 'Untitled').trim(),
                  page: await resolveDestPage(doc, kid as { dest: unknown }),
                  level: 1,
                });
              }
              if (truncated) break;
            }
          }
        } catch {
          // unreadable outline — treat as "no bookmarks"
          found = false;
        }
        task.destroy();
        setRows(built);
        setOutlineFound(found);
        setOutlineTruncated(truncated);
      } catch (err) {
        fileBytesRef.current = null;
        setPageCount(0);
        setError(err instanceof Error ? err.message : 'That PDF could not be opened. Try a different file.');
      } finally {
        setLoadingOutline(false);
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

  // ─── Row mutations ─────────────────────────────────────────────────────────
  const markDirty = useCallback(() => setDirty(true), []);

  const startRename = useCallback((row: BookmarkRow) => {
    setEditingId(row.id);
    setEditingValue(row.title);
  }, []);

  const commitRename = useCallback(() => {
    if (editingId === null) return;
    const title = editingValue.trim() || 'Untitled';
    setRows((prev) => prev.map((r) => (r.id === editingId ? { ...r, title } : r)));
    setEditingId(null);
    setEditingValue('');
    markDirty();
  }, [editingId, editingValue, markDirty]);

  const cancelRename = useCallback(() => {
    setEditingId(null);
    setEditingValue('');
  }, []);

  const setPage = useCallback((id: number, raw: string) => {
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
  }, [pageCount, markDirty]);

  const setLevel = useCallback((id: number, level: 0 | 1) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, level } : r)));
    markDirty();
  }, [markDirty]);

  const moveRow = useCallback((index: number, dir: -1 | 1) => {
    setRows((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
    markDirty();
  }, [markDirty]);

  const deleteRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    if (editingId === id) cancelRename();
    markDirty();
  }, [editingId, cancelRename, markDirty]);

  const addBookmark = useCallback(() => {
    setRows((prev) => [
      ...prev,
      { id: idRef.current++, title: 'New bookmark', page: 1, level: 0 },
    ]);
    markDirty();
  }, [markDirty]);

  // ─── PDFCraft bookmark_set_style / expand-collapse parity ──────────────────
  const updateRow = useCallback((id: number, patch: Partial<Pick<BookmarkRow, 'color' | 'bold' | 'italic' | 'open'>>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    markDirty();
  }, [markDirty]);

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
      const walk = (items: unknown[], level: 0 | 1) => {
        for (const item of items) {
          if (out.length >= MAX_ROWS) return;
          if (!item || typeof item !== 'object') continue;
          const o = item as Record<string, unknown>;
          const title = typeof o.title === 'string' && o.title.trim() ? o.title : 'Untitled';
          const pageRaw = typeof o.page === 'number' ? o.page : null;
          const page = pageRaw !== null && pageRaw >= 1 ? Math.floor(pageRaw) : null;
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
      setRows(out);
      markDirty();
    } catch {
      setError('That file is not a bookmark JSON file. Export one first to see the shape.');
    }
  }, [markDirty]);

  // ─── PDFCraft bookmark_from_text_styles: propose bookmarks from headings ───
  const findHeadingBookmarks = useCallback(async () => {
    if (!originalFile || pageCount <= 0) return;
    setBusyOutline(true);
    setError(null);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const buf = new Uint8Array(await originalFile.arrayBuffer());
      const task = pdfjsLib.getDocument({ data: buf, disableRange: true, disableStream: true });
      const doc = await task.promise;
      // Body size = the most common font size across sampled pages.
      const sizes = new Map<number, number>();
      const samplePages = Math.min(doc.numPages, 40);
      const perPageHeadings: Array<{ page: number; title: string; size: number }> = [];
      for (let p = 1; p <= samplePages; p += 1) {
        const page = await doc.getPage(p);
        const tc = await page.getTextContent();
        const items = (tc.items as unknown as Array<{ str?: string; transform?: number[] }>) || [];
        for (const it of items) {
          const s = (it.str || '').trim();
          if (!s) continue;
          const tr = it.transform || [1, 0, 0, 1, 0, 0];
          const size = Math.round(Math.hypot(tr[2] ?? 0, tr[3] ?? 0));
          if (size <= 0 || size > 400) continue;
          sizes.set(size, (sizes.get(size) ?? 0) + s.length);
          if (s.length >= 3 && s.length <= 120) perPageHeadings.push({ page: p, title: s.slice(0, 90), size });
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      await task.destroy();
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
        setError('No larger heading text was found. This PDF may use images or uniform text.');
        return;
      }
      setRows((prev) => {
        const room = Math.max(0, MAX_ROWS - prev.length);
        const additions = picked.slice(0, room).map((h) => ({
          id: idRef.current++,
          title: h.title,
          page: h.page,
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
  }, [originalFile, pageCount, markDirty]);

  // ─── Save PDF: write a fresh /Outlines tree (pdf-lib low-level) ────────────
  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || (!dirty && rows.length === 0);

  const handleSave = useCallback(async () => {
    if (!originalFile || !fileBytesRef.current || pageCount <= 0) return;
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
          d.set(PDFName.of('Title'), PDFHexString.fromText(n.title));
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
        // as PDFCraft's OutlineNode `open` flag writes it.
        tops.forEach((t) => {
          const kidsCount = parentIdx.filter((p) => p === t).length;
          if (kidsCount > 0) {
            const open = normalized[t].open !== false;
            made[t].dict.set(PDFName.of('Count'), PDFNumber.of(open ? kidsCount : -kidsCount));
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
  }, [originalFile, pageCount, rows, destView]);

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
  }, [resetResult]);

  const topLevelCount = rows.filter((r) => r.level === 0).length;
  const indentedCount = rows.length - topLevelCount;
  const unknownCount = rows.filter((r) => r.page === null).length;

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
                        <div className="text-[10px] text-muted-foreground mb-0.5">Bookmarks</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{rows.length}</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-center text-muted-foreground">
                      {rows.length === 0
                        ? 'The outline was removed — this PDF now has no bookmarks.'
                        : `${rows.length} bookmark${rows.length === 1 ? '' : 's'} written (${topLevelCount} top level${indentedCount > 0 ? `, ${indentedCount} indented` : ''}). Open the reader sidebar to see them.`}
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
                    infoText="Bookmarks are the clickable table of contents in the reader sidebar. Edits here are written into the saved file."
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
                    actionHint={
                      rows.length === 0 && outlineFound
                        ? 'Saving will remove every bookmark from this PDF.'
                        : rows.length === 0
                          ? 'Add your first bookmark to get started.'
                          : `${rows.length} bookmark${rows.length === 1 ? '' : 's'} will be written, ${topLevelCount} top level${indentedCount > 0 ? `, ${indentedCount} indented` : ''}.`
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="max-w-xl mx-auto w-full space-y-3 py-2">
                          {/* File card */}
                          <div className="rounded border border-border/60 bg-card p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <FileText className="h-5 w-5 text-primary shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">
                                  {formatBytes(originalFile.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Editor list */}
                          <div className="rounded border border-border/60 bg-card p-4">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground">
                                Bookmarks ({rows.length})
                              </div>
                              {loadingOutline && (
                                <div className="flex items-center gap-1.5">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                  <span className="text-[11px] text-muted-foreground">Reading outline…</span>
                                </div>
                              )}
                            </div>

                            {!loadingOutline && rows.length === 0 ? (
                              <div className="py-4 text-center">
                                <Bookmark className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                                <p className="text-xs font-semibold text-foreground mb-1">
                                  {outlineFound ? 'All bookmarks were deleted.' : 'This PDF has no bookmarks yet.'}
                                </p>
                                <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                  {outlineFound
                                    ? 'Save now to keep it that way, or add new ones below.'
                                    : 'Add one entry per section — readers will show them as a clickable table of contents.'}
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
                                {rows.map((row, index) => {
                                  const editing = editingId === row.id;
                                  return (
                                    <div
                                      key={row.id}
                                      className={
                                        'rounded border p-2.5 flex flex-col gap-2 ' +
                                        (row.level === 1
                                          ? 'border-border/50 bg-muted/20 ml-4 sm:ml-6'
                                          : 'border-border/70 bg-background')
                                      }
                                    >
                                      {/* Title + actions */}
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {row.level === 0 ? (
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
                                            onDoubleClick={() => startRename(row)}
                                            className="min-w-0 flex-1 text-left text-xs sm:text-sm font-semibold text-foreground truncate hover:text-primary transition-colors"
                                            title={row.title}
                                            aria-label={`Bookmark: ${row.title}. Double-click to rename.`}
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
                                            onChange={(e) => setPage(row.id, e.target.value)}
                                            className="h-9 w-16 text-center text-xs"
                                            aria-label={`Page for ${row.title}`}
                                          />
                                        </label>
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
                                              <SelectItem value="indent">Indented</SelectItem>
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
                              </div>
                            )}

                            {outlineTruncated && (
                              <div className="flex items-start gap-2 mt-2 rounded border border-amber-500/40 bg-amber-500/5 p-2.5">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-[10px] text-muted-foreground leading-relaxed">
                                  This PDF had more than {MAX_ROWS} bookmarks — only the first {MAX_ROWS} were loaded. Saving keeps the ones listed here.
                                </p>
                              </div>
                            )}
                          </div>

                          {unknownCount > 0 && (
                            <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                {unknownCount} bookmark{unknownCount === 1 ? '' : 's'} point to a named target or a web link, so no page number could be read. Type a page for each — left empty, they jump to page 1.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* ADD */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground">Add Bookmark</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">
                            A new entry lands at the end of the list — then rename it, set its page and move it into place.
                          </p>
                          <Button
                            type="button"
                            onClick={addBookmark}
                            className="w-full h-11 rounded-xl gap-2"
                            aria-label="Add bookmark"
                          >
                            <Plus className="h-4 w-4" /> Add bookmark
                          </Button>
                        </div>

                        {/* PDFCraft parity: destination view, JSON import/export, headings */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Destination when clicked</div>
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
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Import / Export</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">
                            Save the list as a JSON file or load one back — the same file shape PDFCraft writes.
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
                        </div>

                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Auto-bookmarks</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">
                            Reads the text styles and adds a bookmark for every heading larger than the body text — a starting point you can trim.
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
                        </div>

                        {/* STATS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-2">Summary</div>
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
                        </div>

                        {/* HOW NESTING WORKS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">How Nesting Works</div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            An &quot;Indented&quot; entry nests under the nearest &quot;Top level&quot; entry above it in the list. Use the up and down arrows to place it right after its parent.
                          </p>
                        </div>

                        <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/5 p-3">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Saving replaces the whole outline with the list shown here. The pages themselves are never changed.
                          </p>
                        </div>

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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a Better Outline</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Edits PDF Bookmarks?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Fix Your PDF Outline?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Rename, reorder, nest or rebuild the bookmark tree. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
