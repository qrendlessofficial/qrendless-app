'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Download,
  Loader2,
  Shield,
  Globe,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Boxes,
  RotateCw,
  RotateCcw,
  Trash2,
  GripVertical,
  Eye,
  Wand2,
  CheckCircle2,
  Copy,
  Plus,
  LayoutGrid,
  ArrowLeftRight,
  FileInput,
  FileText,
  X,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Reorder + Rotate + Delete", "100% Browser-Based", "No Sign-up Needed",
// "Visual Thumbnails") were removed across Tasks 31 + 32. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Wand2, title: 'All-in-One Organizer', desc: 'Reorder pages, rotate individual pages 90°, and delete pages you do not need. One simple visual grid. One click to download the new PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdfjs-dist renders the thumbnails, pdf-lib rebuilds the new PDF. All inside your browser. No uploads.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'Visual Thumbnails', desc: 'See every page as a thumbnail before you decide. Drag to move, click to rotate, click X to delete. What you see is what you download.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Organize PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Layers, name: 'Fix Page Order', desc: 'Some pages landed in the wrong spot — a cover page came last, a summary is in the middle. Drag to reorder in seconds.' },
  { icon: RotateCw, name: 'Fix Sideways Pages', desc: 'A scanned page came out sideways. Click rotate on just that page. No need to rotate the whole document.' },
  { icon: Trash2, name: 'Remove Blank Pages', desc: 'Scanners often add blank back-sides. Click X on each blank page to drop it from the final PDF. Smaller, cleaner file.' },
  { icon: Boxes, name: 'Build a Chapter', desc: 'Pick the pages you want for a quick chapter PDF. Delete the rest. Reorder what stays. Save the result as one new PDF.' },
  { icon: FileDown, name: 'Drop Cover and Back', desc: 'Send only the content pages. Drop the cover, the table of contents, or the appendix. Keep the parts that matter to your reader.' },
  { icon: Globe, name: 'Mobile Cleanup', desc: 'Got a PDF on your phone with extra pages? Open this tool in the browser, trim the file, save the smaller PDF. No app install.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Page thumbnails appear in a grid. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Reorder, Rotate, Delete, Duplicate', desc: 'Drag any thumbnail to a new spot. Click rotate to turn a page 90°, X to delete, Copy to duplicate, or + to insert an A4 blank page. Page numbers update as you go.' },
  { icon: FileDown, title: '3. Organize and Download', desc: 'Click "Organize and Download". pdf-lib rebuilds the PDF in the new order with rotations and deletions applied. The new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF organizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Organize one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF organizer work?', a: 'The tool loads your PDF in your browser using pdfjs-dist to render page thumbnails. You drag thumbnails to reorder, click rotate to turn a page 90° clockwise, click X to delete a page, click Copy to duplicate a page, or click + to insert an A4 blank page. When you click Organize and Download, pdf-lib rebuilds the PDF in the new order with the rotations applied, duplicates copied, blanks inserted, and deleted pages removed. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All thumbnail rendering and PDF rebuilding happens inside your browser using pdfjs-dist and pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Can I reorder pages?', a: 'Yes. Each page thumbnail is a draggable card. Drag a thumbnail left or right to a new position. The page numbers update automatically. You can reorder a few pages or sort the whole document. The new order is saved in the downloaded PDF.' },
  { q: 'Can I duplicate a page or insert a blank page?', a: 'Yes. Hover a thumbnail and click the Copy button to duplicate that page — the copy appears right after the original and can be rotated, moved, or deleted like any other page. Click the + button to insert a fresh A4 blank page right after that card. Duplicates copy the real page content; blanks are new empty A4 pages, handy for adding notes or a separator.' },
  { q: 'Can I rotate only some pages?', a: 'Yes. Each thumbnail has a rotate button. Click it to turn that page 90° clockwise. Click again to turn 180°. Click three times to turn 270° (which is 90° counterclockwise). You can rotate one page or many — each page keeps its own rotation.' },
  { q: 'Can I delete pages I do not need?', a: 'Yes. Each thumbnail has an X button. Click it to remove that page from the new PDF. The original file on your device is not changed — you can re-upload the original any time. The download only contains the pages you kept.' },
  { q: 'What is the maximum number of pages?', a: 'There is no page cap — every page of your PDF is always included, in the editor and in the output. Thumbnails render lazily in batches of 50 to keep large PDFs fast; click the “Render next” button to load more previews. The practical limit is your device memory when building the final file.' },
  { q: 'Can I organize a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then organize that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface PageEntry {
  id: string;
  srcIndex: number; // 0-based page index in the source PDF; -1 for inserted blank pages
  addedRotation: 0 | 90 | 180 | 270;
  thumbUrl: string | null;
  deleted: boolean; // soft-delete: page is greyed out with an Undo button
  blank?: boolean;  // true = inserted blank page (PDFCraft parity, A4-sized)
  blankW?: number;  // blank page width in points
  blankH?: number;  // blank page height in points
  inserted?: boolean; // true = a whole PDF file inserted into the sequence (its pages are copied in at build time)
  fileName?: string;  // inserted file display name
  bytes?: Uint8Array; // inserted file bytes — the pdf-lib copyPages source at build time
  pageCount?: number; // number of pages the inserted file contributes to the output
}

// Thumbnails render lazily in batches — the page MODEL always includes every
// page of the PDF so nothing is ever truncated from the organized output.
const THUMB_BATCH = 50;

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfOrganizerClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState<number | null>(null); // eslint-disable-line @typescript-eslint/no-unused-vars -- kept for future diagnostics
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isRenderingThumbs, setIsRenderingThumbs] = useState<boolean>(false);
  const [thumbLimit, setThumbLimit] = useState<number>(THUMB_BATCH);
  const [isInsertingFile, setIsInsertingFile] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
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
  const insertInputRef = useRef<HTMLInputElement>(null);
  // Per-card "insert a PDF file here" (PDFCraft page_insert_file parity): the
  // anchor card is remembered while the hidden input is used.
  const insertAnchorIdRef = useRef<string | null>(null);
  const anchorInsertInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  const srcBytesRef = useRef<Uint8Array | null>(null);
  const dragIdRef = useRef<string | null>(null);
  // Cached pdf-lib load of the source file (used for blank-page neighbour sizes).
  const libDocPromiseRef = useRef<Promise<import('pdf-lib').PDFDocument> | null>(null);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);
  // PDFCraft insert_blank sizes a new blank page to the neighbouring page by
  // default; the toggle turns that off in favour of the A4 pages this tool made
  // before the behaviour existed.
  const [blankMatchNeighbour, setBlankMatchNeighbour] = useState<boolean>(true);

  // Output page count: source and blank pages count one each; an inserted
  // file card contributes every page of that file.
  const keptOutputPages = pages
    .filter((p) => !p.deleted)
    .reduce((s, p) => s + (p.inserted && p.pageCount ? p.pageCount : 1), 0);
  // Cards shown in the grid: the lazy thumbnail window, plus any inserted
  // file cards past it (they carry no thumbnails, so showing them is free).
  const tailInsertedCount = pages.slice(thumbLimit).filter((p) => p.inserted).length;
  const visibleEntries = pages
    .slice(0, thumbLimit)
    .concat(pages.slice(thumbLimit).filter((p) => p.inserted));

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || resultBlobUrl) setSettingsOpen(false);
  }, [originalFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = pages.map((p) => p.thumbUrl).filter((u): u is string => !!u && u.startsWith('blob:')); }, [pages]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Render one thumbnail at a given rotation ───
  const renderThumb = useCallback(async (
    pdfBytes: Uint8Array,
    srcIndex: number,
    addedRotation: 0 | 90 | 180 | 270,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjsLib: any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDoc: any,
  ): Promise<string | null> => {
    const pageNum = srcIndex + 1;
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4, rotation: addedRotation });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  // ─── Add files (bulk support — accept multiple, but tool processes first PDF) ───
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
      setError('Please pick PDF files (.pdf).');
      return;
    }
    const file = pdfs[0];
    setError(null);
    setIsReading(true);
    setIsRenderingThumbs(false);
    setIsProcessing(false);
    setProgress(0);
    setProgressLabel('');
    setPages([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    // clear previous
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([file]);
    libDocPromiseRef.current = null;
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await file.arrayBuffer();
        // pdf.js transfers/detaches the ArrayBuffer handed to getDocument() (v6, unconditional),
        // so the app keeps a private copy — preview re-renders (rotate/reset) must never rely
        // on the buffer pdf.js claimed.
        const bytes = new Uint8Array(buf.slice(0));
        srcBytesRef.current = bytes;
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        setNumPages(pdf.numPages);
        setIsReading(false);
        setIsRenderingThumbs(true);
        // Build the page model for EVERY page — thumbnails render lazily in
        // batches so large PDFs stay fast while nothing is ever truncated.
        const total = pdf.numPages;
        const newPages: PageEntry[] = [];
        for (let i = 0; i < total; i += 1) {
          newPages.push({ id: `p-${i}-${Date.now()}`, srcIndex: i, addedRotation: 0, thumbUrl: null, deleted: false });
        }
        setPages(newPages);
        const batch = Math.min(total, THUMB_BATCH);
        for (let i = 0; i < batch; i += 1) {
          try {
            const url = await renderThumb(bytes, i, 0, pdfjsLib, pdf);
            newPages[i] = { ...newPages[i], thumbUrl: url };
            setPages([...newPages]);
          } catch {
            // skip this thumbnail but keep the page entry
          }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      } catch {
        setError('Could not read that PDF. It may be damaged or password-protected.');
        setFiles([]);
        setNumPages(null);
        setPages([]);
        srcBytesRef.current = null;
      } finally {
        setIsReading(false);
        setIsRenderingThumbs(false);
      }
    })();
  }, [renderThumb]);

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

  // Paste from clipboard (window-level listener)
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

  // ─── Page-level drag and drop reorder ───
  const onCardDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    dragIdRef.current = id;
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', id); } catch { /* ignore */ }
  }, []);

  const onCardDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIdRef.current && dragIdRef.current !== id) setDragOverId(id);
  }, []);

  const onCardDrop = useCallback((e: React.DragEvent<HTMLDivElement>, id: string) => {
    e.preventDefault();
    setDragOverId(null);
    const srcId = dragIdRef.current;
    dragIdRef.current = null;
    if (!srcId || srcId === id) return;
    setPages((prev) => {
      const next = [...prev];
      const srcIdx = next.findIndex((p) => p.id === srcId);
      const dstIdx = next.findIndex((p) => p.id === id);
      if (srcIdx === -1 || dstIdx === -1) return prev;
      const [moved] = next.splice(srcIdx, 1);
      next.splice(dstIdx, 0, moved);
      return next;
    });
  }, []);

  const onCardDragEnd = useCallback(() => {
    dragIdRef.current = null;
    setDragOverId(null);
  }, []);

  // ─── Rotate one page (re-render thumbnail) ───
  const handleRotatePage = useCallback(async (id: string) => {
    if (!srcBytesRef.current) return;
    // Compute the new rotation inside the state updater so two rapid clicks on
    // the same button can't both read the same stale value and lose a step.
    let newRot: 0 | 90 | 180 | 270 = 0;
    let srcIndex = -1;
    let prevUrl: string | undefined;
    setPages((prev) => prev.map((p) => {
      if (p.id !== id) return p;
      newRot = ((p.addedRotation + 90) % 360) as 0 | 90 | 180 | 270;
      srcIndex = p.srcIndex;
      prevUrl = p.thumbUrl;
      return { ...p, addedRotation: newRot };
    }));
    if (srcIndex < 0) return;
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const newUrl = await renderThumb(buf, srcIndex, newRot, pdfjsLib, pdf);
      try { await pdf.cleanup(); } catch { /* ignore */ }
      setPages((prev) => prev.map((p) => (p.id === id ? { ...p, thumbUrl: newUrl ?? p.thumbUrl } : p)));
      if (prevUrl?.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
    } catch {
      // ignore render errors — rotation state already updated
    }
  }, [renderThumb]);

  // ─── Rotate one page the other way (PDFCraft parity: negative degrees, −90°) ───
  const handleRotatePageCounter = useCallback(async (id: string) => {
    if (!srcBytesRef.current) return;
    let newRot: 0 | 90 | 180 | 270 = 0;
    let srcIndex = -1;
    let prevUrl: string | null | undefined;
    setPages((prev) => prev.map((p) => {
      if (p.id !== id) return p;
      newRot = ((p.addedRotation + 270) % 360) as 0 | 90 | 180 | 270;
      srcIndex = p.srcIndex;
      prevUrl = p.thumbUrl;
      return { ...p, addedRotation: newRot };
    }));
    if (srcIndex < 0) return;
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const newUrl = await renderThumb(buf, srcIndex, newRot, pdfjsLib, pdf);
      try { await pdf.cleanup(); } catch { /* ignore */ }
      setPages((prev) => prev.map((p) => (p.id === id ? { ...p, thumbUrl: newUrl ?? p.thumbUrl } : p)));
      if (prevUrl?.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
    } catch {
      // ignore render errors — rotation state already updated
    }
  }, [renderThumb]);

  // ─── Soft-delete one page (greyed out + Undo) ───
  const handleDeletePage = useCallback((id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, deleted: true } : p)));
  }, []);

  // ─── Undo a soft-deleted page ───
  const handleUndoDelete = useCallback((id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, deleted: false } : p)));
  }, []);

  // ─── Duplicate a page (PDFCraft parity) — fresh thumb so the copy rotates ──
  // independently of the original without revoking the original's blob URL.
  const handleDuplicatePage = useCallback(async (id: string) => {
    if (!srcBytesRef.current) return;
    const entry = pages.find((p) => p.id === id);
    if (!entry || entry.blank || entry.inserted) return;
    let thumbUrl: string | null = null;
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      thumbUrl = await renderThumb(buf, entry.srcIndex, entry.addedRotation, pdfjsLib, pdf);
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      // thumb render is best-effort — the duplicate still works
    }
    const copy: PageEntry = {
      id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      srcIndex: entry.srcIndex,
      addedRotation: entry.addedRotation,
      thumbUrl,
      deleted: false,
    };
    if (thumbUrl) thumbUrlsRef.current.push(thumbUrl);
    setPages((prev) => {
      const at = prev.findIndex((p) => p.id === id);
      if (at === -1) return prev;
      const next = [...prev];
      next.splice(at + 1, 0, copy);
      return next;
    });
  }, [pages, renderThumb]);

  // ─── Insert an A4 blank page after a card (PDFCraft parity) ───
  const BLANK_W = 595; // A4 portrait width in points
  const BLANK_H = 842; // A4 portrait height in points
  const makeBlankThumbUrl = useCallback((): string | null => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(BLANK_W * 0.4);
      canvas.height = Math.round(BLANK_H * 0.4);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }, []);

  // Same placeholder art, at the neighbour page's aspect ratio.
  const makeBlankThumbUrlSized = useCallback((w: number, h: number): string | null => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * 0.4));
      canvas.height = Math.max(1, Math.round(h * 0.4));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }, []);

  // Cached pdf-lib document of the source file — page sizes for blank pages.
  const getSourceLibDoc = useCallback((): Promise<import('pdf-lib').PDFDocument> | null => {
    const bytes = srcBytesRef.current;
    if (!bytes) return null;
    if (!libDocPromiseRef.current) {
      libDocPromiseRef.current = import('pdf-lib').then(({ PDFDocument }) =>
        PDFDocument.load(new Uint8Array(bytes.slice()), { ignoreEncryption: true }),
      );
    }
    return libDocPromiseRef.current;
  }, []);

  const handleInsertBlankAfter = useCallback(async (id: string) => {
    if (!srcBytesRef.current) return;
    // PDFCraft insert_blank defaults the size to the neighbouring page (the one
    // before the insertion point, else the first page). When the toggle is off,
    // or the size cannot be read, the tool falls back to A4 as it always did.
    let w = BLANK_W;
    let h = BLANK_H;
    if (blankMatchNeighbour) {
      try {
        const libDoc = await getSourceLibDoc();
        if (libDoc) {
          const n = libDoc.getPageCount();
          const at = pages.findIndex((p) => p.id === id);
          let neighbour: PageEntry | undefined;
          for (let i = at; i >= 0 && !neighbour; i -= 1) {
            const p = pages[i];
            if (p.blank && p.blankW && p.blankH) neighbour = p;
            else if (p.srcIndex >= 0) neighbour = p;
          }
          if (!neighbour) {
            for (let i = at + 1; i < pages.length && !neighbour; i += 1) {
              const p = pages[i];
              if (p.blank && p.blankW && p.blankH) neighbour = p;
              else if (p.srcIndex >= 0) neighbour = p;
            }
          }
          if (neighbour) {
            if (neighbour.blank && neighbour.blankW && neighbour.blankH) {
              w = neighbour.blankW;
              h = neighbour.blankH;
            } else if (neighbour.srcIndex >= 0 && n > 0) {
              const size = libDoc.getPage(Math.min(neighbour.srcIndex, n - 1)).getSize();
              w = size.width;
              h = size.height;
            }
          }
        }
      } catch {
        // keep the A4 fallback
      }
    }
    const thumbUrl = w === BLANK_W && h === BLANK_H ? makeBlankThumbUrl() : makeBlankThumbUrlSized(w, h);
    const blank: PageEntry = {
      id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      srcIndex: -1,
      addedRotation: 0,
      thumbUrl,
      deleted: false,
      blank: true,
      blankW: w,
      blankH: h,
    };
    setPages((prev) => {
      const at = prev.findIndex((p) => p.id === id);
      const insertAt = at === -1 ? prev.length : at + 1;
      const next = [...prev];
      next.splice(insertAt, 0, blank);
      return next;
    });
  }, [pages, blankMatchNeighbour, getSourceLibDoc, makeBlankThumbUrl, makeBlankThumbUrlSized]);

  // ─── Reverse the current page order (cards simply re-render in new order) ──
  const handleReverseOrder = useCallback(() => {
    setPages((prev) => [...prev].reverse());
  }, []);

  // ─── Insert pages from another PDF file ───
  // The picked file becomes a draggable "inserted file" card in the sequence;
  // at build time its pages are copied in (pdf-lib copyPages) wherever the
  // card sits. No thumbnails are rendered for inserted pages — the card is a
  // clean summary instead.
  const handleInsertFileClick = useCallback(() => {
    insertInputRef.current?.click();
  }, []);

  const handleInsertFileInput = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsInsertingFile(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(new Uint8Array(bytes), { ignoreEncryption: true });
      const pageCount = doc.getPageCount();
      if (pageCount <= 0) throw new Error('That PDF has no pages.');
      const entry: PageEntry = {
        id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        srcIndex: -1,
        addedRotation: 0,
        thumbUrl: null,
        deleted: false,
        inserted: true,
        fileName: file.name,
        bytes,
        pageCount,
      };
      setPages((prev) => [...prev, entry]);
    } catch {
      setError('This PDF could not be read — it may be damaged or password-protected.');
      toast.error('This PDF could not be read — it may be damaged or password-protected.');
    } finally {
      setIsInsertingFile(false);
    }
  }, []);

  // ─── Remove an inserted file card from the sequence ───
  const handleRemoveInserted = useCallback((id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // ─── Insert a PDF file right after a chosen card (PDFCraft page_insert_file parity) ───
  // The toolbar button appends at the end; this one opens the same picker and
  // drops the picked file's pages after the card that was clicked.
  const handleInsertAtAnchorClick = useCallback((id: string) => {
    insertAnchorIdRef.current = id;
    anchorInsertInputRef.current?.click();
  }, []);

  const handleInsertAnchorFileInput = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsInsertingFile(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(new Uint8Array(bytes), { ignoreEncryption: true });
      const insertedPageCount = doc.getPageCount();
      if (insertedPageCount <= 0) throw new Error('That PDF has no pages.');
      const entry: PageEntry = {
        id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        srcIndex: -1,
        addedRotation: 0,
        thumbUrl: null,
        deleted: false,
        inserted: true,
        fileName: file.name,
        bytes,
        pageCount: insertedPageCount,
      };
      const anchorId = insertAnchorIdRef.current;
      insertAnchorIdRef.current = null;
      setPages((prev) => {
        const at = anchorId ? prev.findIndex((p) => p.id === anchorId) : -1;
        const insertAt = at === -1 ? prev.length : at + 1;
        const next = [...prev];
        next.splice(insertAt, 0, entry);
        return next;
      });
    } catch {
      insertAnchorIdRef.current = null;
      setError('This PDF could not be read — it may be damaged or password-protected.');
      toast.error('This PDF could not be read — it may be damaged or password-protected.');
    } finally {
      setIsInsertingFile(false);
    }
  }, []);

  // ─── Quick selection actions (PDFCraft organize select: odd/even pages) ───
  const handleMarkOddPages = useCallback(() => {
    setPages((prev) => prev.map((p, i) => (p.inserted ? p : { ...p, deleted: (i + 1) % 2 === 1 ? true : p.deleted })));
  }, []);
  const handleMarkEvenPages = useCallback(() => {
    setPages((prev) => prev.map((p, i) => (p.inserted ? p : { ...p, deleted: (i + 1) % 2 === 0 ? true : p.deleted })));
  }, []);
  const handleUnmarkAll = useCallback(() => {
    setPages((prev) => prev.map((p) => ({ ...p, deleted: false })));
  }, []);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([]);
    setNumPages(null);
    setPages([]);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setIsProcessing(false);
    setIsReading(false);
    srcBytesRef.current = null;
    libDocPromiseRef.current = null;
  }, []);

  // ─── Reset just the page-level changes (keep the file loaded) ───
  // Also removes inserted blank pages — they are changes, not source pages.
  const handleResetPages = useCallback(async () => {
    if (!srcBytesRef.current) return;
    setPages((prev) =>
      [...prev]
        .filter((p) => !p.blank && !p.inserted)
        .sort((a, b) => a.srcIndex - b.srcIndex)
        .map((p) => ({ ...p, deleted: false, addedRotation: 0 as 0 | 90 | 180 | 270 }))
    );
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const total = Math.min(pdf.numPages, thumbLimit);
      for (let i = 0; i < total; i += 1) {
        try {
          const url = await renderThumb(buf, i, 0, pdfjsLib, pdf);
          // Match by srcIndex (not list index) — duplicates share a srcIndex
          // and both must get the reset (un-rotated) thumbnail.
          setPages((prev) => prev.map((p) => (p.srcIndex === i && !p.blank ? { ...p, thumbUrl: url ?? p.thumbUrl } : p)));
        } catch {
          // ignore individual render errors
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      // ignore — state already reset
    }
  }, [renderThumb, thumbLimit]);

  // ─── Render the next batch of thumbnails (lazy — keeps big PDFs fast) ───
  const renderMoreThumbs = useCallback(async () => {
    const bytes = srcBytesRef.current;
    if (!bytes || isRenderingThumbs) return;
    const start = thumbLimit;
    const nextLimit = Math.min(start + THUMB_BATCH, pages.length);
    if (start >= nextLimit) return;
    setIsRenderingThumbs(true);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      for (let i = start; i < nextLimit; i += 1) {
        try {
          const entry = pages[i];
          // Skip entries whose list position no longer matches a source page
          // (duplicates/inserted blanks carry their own thumbnails already).
          if (!entry || entry.blank || entry.srcIndex !== i) continue;
          const url = await renderThumb(bytes, i, entry.addedRotation, pdfjsLib, pdf);
          setPages((prev) => prev.map((p, idx) => (idx === i ? { ...p, thumbUrl: url ?? p.thumbUrl } : p)));
        } catch {
          // ignore individual render errors
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
      setThumbLimit(nextLimit);
    } finally {
      setIsRenderingThumbs(false);
    }
  }, [pages, thumbLimit, isRenderingThumbs, renderThumb]);

  // ─── Organize and download (rebuild PDF with pdf-lib) ───
  const handleOrganize = useCallback(async () => {
    const keptPages = pages.filter((p) => !p.deleted);
    if (!originalFile || keptPages.length === 0) {
      setError('No pages to keep. Undo a delete or pick another PDF.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgressLabel('Reading source PDF...');
      setProgress(25);
      // Re-read the file fresh at action time (same pattern as page-remover) — do NOT
      // reuse preview bytes, which pdf.js may have transferred/detached to its worker.
      const srcDoc = await PDFDocument.load(await originalFile.arrayBuffer(), { ignoreEncryption: true });
      if (srcDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      setProgress(45);
      setProgressLabel('Building new PDF...');
      const newDoc = await PDFDocument.create();
      // Build page-by-page so inserted blank pages interleave correctly
      // (source pages copy by srcIndex; blanks add a fresh A4 page).
      for (const entry of keptPages) {
        if (entry.blank) {
          newDoc.addPage([entry.blankW ?? 595, entry.blankH ?? 842]);
        } else if (entry.inserted && entry.bytes) {
          // Inserted file card: copy every page of that PDF in, in file order.
          const insDoc = await PDFDocument.load(new Uint8Array(entry.bytes), { ignoreEncryption: true });
          const copiedIns = await newDoc.copyPages(insDoc, insDoc.getPageIndices());
          for (const pg of copiedIns) newDoc.addPage(pg);
        } else {
          const [copiedPage] = await newDoc.copyPages(srcDoc, [entry.srcIndex]);
          if (entry.addedRotation !== 0) {
            const srcRot = copiedPage.getRotation().angle;
            copiedPage.setRotation(degrees((srcRot + entry.addedRotation) % 360));
          }
          newDoc.addPage(copiedPage);
        }
      }
      setProgress(85);
      setProgressLabel('Saving PDF...');
      const outBytes = await newDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not organize that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pages, originalFile]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-organized.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<LayoutGrid className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Organizer"
            tagline="Reorder pages by drag and drop, rotate individual pages 90°, delete pages you don't need, duplicate pages, and insert A4 blank pages. Visual thumbnails. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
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
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your organized PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {keptOutputPages} page{keptOutputPages === 1 ? '' : 's'} · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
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
                  <PdfToolNavRail activeHref="/pdf-organizer/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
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
                    /* ── Mobile-only settings drawer (Organize PDF tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so "Add more PDFs" works post-upload */}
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
                  {/* Persistent input for "Insert from file" — picks a second PDF whose pages join the sequence */}
                  <input
                    ref={insertInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleInsertFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  {/* Persistent input for per-card "Insert a PDF file here" (PDFCraft page_insert_file parity) */}
                  <input
                    ref={anchorInsertInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleInsertAnchorFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Organize PDF"
                    icon={<LayoutGrid className="h-5 w-5" />}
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
                        {pages.length === 0 && isReading ? (
                          <div className="flex-1 flex items-center justify-center py-6 text-muted-foreground">
                            <div className="flex items-center gap-2 text-xs">
                              <Loader2 className="h-4 w-4 animate-spin" /> Reading PDF...
                            </div>
                          </div>
                        ) : pages.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center py-6 text-muted-foreground">
                            <span className="text-xs">No pages.</span>
                          </div>
                        ) : (
                          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 content-start">
                            {visibleEntries.map((entry, i) => {
                              const isDragOver = dragOverId === entry.id;
                              if (entry.inserted) {
                                return (
                                  <div
                                    key={entry.id}
                                    draggable={!entry.deleted}
                                    onDragStart={(e) => onCardDragStart(e, entry.id)}
                                    onDragOver={(e) => onCardDragOver(e, entry.id)}
                                    onDrop={(e) => onCardDrop(e, entry.id)}
                                    onDragEnd={onCardDragEnd}
                                    className={`group relative rounded-lg border-2 transition-all ${isDragOver ? 'border-primary bg-primary/5 ring-2 ring-primary/30 cursor-grab active:cursor-grabbing' : 'border-primary/50 bg-primary/5 dark:bg-primary/10 hover:border-primary cursor-grab active:cursor-grabbing'}`}
                                    aria-label={`Inserted file ${entry.fileName ?? 'PDF'} — ${entry.pageCount ?? 0} pages. Drag to choose where its pages are added in the sequence.`}
                                  >
                                    {/* Top-right: remove the inserted file card */}
                                    <div className="absolute top-1 right-1 z-10">
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleRemoveInserted(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Remove inserted file ${entry.fileName ?? 'PDF'}`}
                                        title="Remove inserted pages"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                    {/* Top-left: drag handle */}
                                    <div className="absolute top-1 left-1 z-10">
                                      <div className="inline-flex items-center justify-center h-6 min-w-6 px-1 rounded-md bg-background/80 backdrop-blur-sm border border-border/40 text-foreground/80 cursor-grab active:cursor-grabbing">
                                        <GripVertical className="h-3 w-3" />
                                      </div>
                                    </div>
                                    {/* Generic summary card — no thumbnails for inserted pages */}
                                    <div className="aspect-[3/4] flex flex-col items-center justify-center gap-2 p-2 text-center">
                                      <FileText className="h-7 w-7 text-primary shrink-0" />
                                      <div className="min-w-0">
                                        <div className="text-[11px] font-bold text-foreground break-all leading-tight">{entry.fileName}</div>
                                        <div className="text-[10px] text-muted-foreground mt-0.5">{entry.pageCount} page{(entry.pageCount ?? 0) === 1 ? '' : 's'}</div>
                                      </div>
                                    </div>
                                    <div className="px-1.5 py-1 border-t border-primary/20 text-center">
                                      <span className="text-[9px] sm:text-[10px] font-bold text-primary">Inserted</span>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={entry.id}
                                  draggable={!entry.deleted}
                                  onDragStart={(e) => onCardDragStart(e, entry.id)}
                                  onDragOver={(e) => onCardDragOver(e, entry.id)}
                                  onDrop={(e) => onCardDrop(e, entry.id)}
                                  onDragEnd={onCardDragEnd}
                                  className={`group relative rounded-lg border-2 transition-all ${entry.deleted ? 'border-border/40 bg-muted/20 opacity-60' : isDragOver ? 'border-primary bg-primary/5 ring-2 ring-primary/30 cursor-grab active:cursor-grabbing' : 'border-border/40 hover:border-border/80 bg-card cursor-grab active:cursor-grabbing'}`}
                                  aria-label={`Page ${i + 1} of ${pages.length}. Drag to reorder. Use the rotate and delete buttons on the card.`}
                                >
                                  {/* Top-right: Delete (X) — Undo when soft-deleted */}
                                  <div className="absolute top-1 right-1 z-10">
                                    {entry.deleted ? (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleUndoDelete(entry.id); }}
                                        className="inline-flex items-center gap-0.5 h-6 px-2 rounded-md bg-primary/90 hover:bg-primary/90 text-white text-[10px] font-semibold transition-colors active:scale-90 shadow-sm"
                                        aria-label={`Undo delete page ${i + 1}`}
                                        title="Undo delete"
                                      >
                                        <RotateCcw className="h-3 w-3" /> Undo
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleDeletePage(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-300 text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Delete page ${i + 1}`}
                                        title="Delete page"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  {/* Top-left: drag handle + page number badge */}
                                  {!entry.deleted && (
                                    <div className="absolute top-1 left-1 z-10 flex items-center gap-1">
                                      <div className="inline-flex items-center justify-center h-6 min-w-6 px-1 rounded-md bg-background/80 backdrop-blur-sm border border-border/40 text-foreground/80 cursor-grab active:cursor-grabbing">
                                        <GripVertical className="h-3 w-3" />
                                      </div>
                                      <span className="inline-flex items-center justify-center h-6 min-w-6 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                        {i + 1}
                                      </span>
                                    </div>
                                  )}
                                  {/* Thumbnail */}
                                  <div className="aspect-[3/4] bg-muted/30 overflow-hidden flex items-center justify-center p-1">
                                    {entry.thumbUrl ? (
                                      <img
                                        src={entry.thumbUrl}
                                        alt={`Page ${i + 1}`}
                                        className={`max-w-full max-h-full object-contain pointer-events-none ${entry.deleted ? 'grayscale' : ''}`}
                                        draggable={false}
                                      />
                                    ) : (
                                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                    )}
                                  </div>
                                  {/* Bottom-right: Rotate-90 (RotateCw) — hidden when soft-deleted; rotation is meaningless on blank pages */}
                                  {!entry.deleted && !entry.blank && (
                                    <div className="absolute bottom-1 right-1 z-10 flex gap-1">
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); void handleRotatePageCounter(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Rotate page ${i + 1} 90 degrees counter-clockwise`}
                                        title="Rotate 90° counter-clockwise"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleRotatePage(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Rotate page ${i + 1} 90 degrees clockwise`}
                                        title="Rotate 90° clockwise"
                                      >
                                        <RotateCw className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                  {/* Bottom-left: Duplicate + Insert blank (PDFCraft parity) */}
                                  {!entry.deleted && (
                                    <div className="absolute bottom-1 left-1 z-10 flex gap-1">
                                      {!entry.blank && (
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); void handleDuplicatePage(entry.id); }}
                                          className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                          aria-label={`Duplicate page ${i + 1}`}
                                          title="Duplicate this page"
                                        >
                                          <Copy className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleInsertBlankAfter(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Insert blank page after page ${i + 1}`}
                                        title="Insert A4 blank page after this one"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                      {/* Insert a whole PDF file after this card (PDFCraft page_insert_file at a gap) */}
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleInsertAtAnchorClick(entry.id); }}
                                        className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground text-[10px] font-semibold transition-colors active:scale-90 shadow-sm border border-border/40"
                                        aria-label={`Insert a PDF file after page ${i + 1}`}
                                        title="Insert a PDF file after this page"
                                      >
                                        <FileInput className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                  {/* Bottom-left: page number */}
                                  <div className="px-1.5 py-1 border-t border-border/30 text-center">
                                    <span className={`text-[9px] sm:text-[10px] font-bold tabular-nums ${entry.deleted ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                                      {i + 1}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {pages.length - tailInsertedCount > thumbLimit && (
                          <div className="mt-3 flex flex-col items-center gap-1.5">
                            <button
                              type="button"
                              onClick={renderMoreThumbs}
                              disabled={isRenderingThumbs}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors disabled:opacity-60"
                            >
                              {isRenderingThumbs ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                              Render next {Math.min(THUMB_BATCH, Math.max(0, pages.length - thumbLimit - tailInsertedCount))} thumbnails
                            </button>
                            <span className="text-[10px] sm:text-xs text-muted-foreground leading-snug text-center">
                              All {pages.length} pages are in the document — thumbnails render in batches to keep big PDFs fast. Nothing is cut from the output.
                            </span>
                          </div>
                        )}
                        {isRenderingThumbs && pages.length > 0 && (
                          <div className="mt-3 text-center text-[10px] sm:text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering thumbnails...
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Informational always-selected button rows: live summary stats (compressor visual pattern) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Total pages</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">All pages in the source PDF (drag to reorder)</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-bold text-foreground tabular-nums">{pages.filter((p) => !p.inserted).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Deleted</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages marked for removal (Undo available)</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-bold text-foreground tabular-nums">{pages.filter((p) => p.deleted).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Rotated</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages with a 90° / 180° / 270° turn applied</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-bold text-foreground tabular-nums">{pages.filter((p) => p.addedRotation !== 0).length}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Kept</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Pages that will appear in the downloaded PDF</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-base font-bold text-primary tabular-nums">{keptOutputPages}</span>
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            </div>
                          </div>
                        </button>
                        {/* Insert from file + Reverse order — additive sequence actions */}
                        <div className="py-4 px-3 -mx-1 space-y-2">
                          <Button
                            variant="outline"
                            onClick={handleReverseOrder}
                            disabled={isProcessing || pages.length < 2}
                            className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" /> Reverse order
                          </Button>
                          <Button
                            variant="outline"
                            onClick={handleInsertFileClick}
                            disabled={isInsertingFile || isProcessing}
                            className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                          >
                            {isInsertingFile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileInput className="h-3.5 w-3.5" />} Insert from file
                          </Button>
                          <p className="text-[10px] sm:text-xs text-muted-foreground leading-snug">
                            Pick a PDF — its pages are added where you drop the card in the sequence. Use the file button on any card to insert the new PDF right after that page.
                          </p>
                        </div>
                        {/* Blank page size — PDFCraft insert_blank defaults to the neighbouring page */}
                        <div className="border-t border-border/70 py-4 px-3 -mx-1 space-y-2">
                          <div className="flex items-start gap-2">
                            <Checkbox
                              id="organizer-blank-neighbour"
                              checked={blankMatchNeighbour}
                              onCheckedChange={(v) => setBlankMatchNeighbour(v === true)}
                              className="mt-0.5"
                            />
                            <Label htmlFor="organizer-blank-neighbour" className="text-[11px] font-normal leading-snug">
                              New blank pages match the size of the page before them
                            </Label>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            On (default): a new blank page uses the neighbouring page&apos;s size, like PDFCraft&apos;s Insert blank page. Off: blank pages are A4 portrait.
                          </p>
                        </div>
                        {/* Quick selection actions — PDFCraft organize select (odd/even) + delete */}
                        <div className="border-t border-border/70 py-4 px-3 -mx-1 space-y-2">
                          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Quick select</p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleMarkOddPages}
                              disabled={isProcessing || pages.length === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <Trash2 className="h-3 w-3" /> Mark odd pages
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleMarkEvenPages}
                              disabled={isProcessing || pages.length === 0}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <Trash2 className="h-3 w-3" /> Mark even pages
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleUnmarkAll}
                              disabled={isProcessing}
                              className="rounded-full h-8 text-[11px]"
                            >
                              <RotateCcw className="h-3 w-3" /> Undo all marks
                            </Button>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            Marks pages 1, 3, 5 … or 2, 4, 6 … for deletion by their current position. Undo any card one by one, or undo all marks here.
                          </p>
                        </div>
                        {/* Reset all changes — outline action */}
                        <div className="py-4 px-3 -mx-1">
                          <Button
                            variant="outline"
                            onClick={handleResetPages}
                            disabled={isProcessing || (pages.every((p) => !p.deleted && p.addedRotation === 0) && pages.every((p, i) => p.srcIndex === i))}
                            className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reset all changes
                          </Button>
                        </div>
                      </div>
                    }
                    actionLabel="Organize PDF"
                    onAction={handleOrganize}
                    isProcessing={isProcessing}
                    actionDisabled={pages.filter((p) => !p.deleted).length === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : `${originalFile.name} · ${formatBytes(originalSize)} · ${keptOutputPages} page${keptOutputPages === 1 ? '' : 's'} kept · Drag thumbnails to reorder. Click X to delete. Click rotate to turn a page 90°.`}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Organize PDF tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !resultBlobUrl && (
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-organizer.webp"
          alt="Free online PDF organizer illustration showing pages arranged in a tidy grid with sorting arrows"
          ariaLabel="pdf-organizer illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Organizer
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three actions in one tool. Visual thumbnails. No signup, no watermark. 100% browser-based.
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
                Organize a PDF in 3 Steps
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
                Organize PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From fixing page order to dropping blank pages — organize PDFs fast.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to organizing a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Organizer: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about organizing a PDF — reordering pages, rotating sideways sheets, deleting blanks, and rebuilding the file in your browser.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Organizer?</h3>
                <p>
                  A <strong>PDF Organizer</strong> is a tool that lets you restructure the pages
                  of a PDF without changing the text or images on each page. You can drag pages
                  into a new order, click to rotate a page 90 degrees, and click to delete a
                  page you do not need. When you click Organize and Download, the tool rebuilds
                  the PDF in the new order with your rotations applied and your deletions
                  honored.
                </p>
                <p>
                  Think of it as shuffling a deck of cards. You see every page as a thumbnail in
                  a grid. Drag any card left or right to move it. Click a rotate icon to turn a
                  sideways page right-side up. Click an X to drop a page from the final file.
                  What you see in the grid is exactly what you download.
                </p>
                <p>
                  An Organizer is the all-in-one cleanup tool. It does not split the PDF, it does
                  not extract pages to a new file, and it does not merge in other PDFs. It takes
                  one PDF and gives back one PDF with the same pages in a cleaner order. Use it
                  after a scan, after a Word export, or any time the page order needs work.
                </p>

                <h3>Why Use Our Free PDF Organizer?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Visual thumbnails.</strong> Every page renders as a thumbnail in a
                    grid. You see the cover, the back, the blank sheets, and any sideways pages
                    before you make a single change. No guesswork.
                  </li>
                  <li>
                    <strong>Three actions in one tool.</strong> Reorder, rotate, and delete in
                    the same view. Drag to move, click rotate to turn 90 degrees, click X to
                    drop a page. No need to swap tools for each action.
                  </li>
                  <li>
                    <strong>Live page numbers.</strong> The page number on each thumbnail
                    updates as you drag and delete. You always know which physical page ends up
                    where, before you download the final PDF.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdfjs-dist library renders the
                    thumbnails, and pdf-lib rebuilds the new PDF. No upload, no signup, no
                    server. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Organize one PDF or a hundred. No
                    watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Organizing Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on two open-source JavaScript libraries.
                  The <strong>pdfjs-dist</strong> library reads your PDF and draws every page
                  onto a small canvas, which becomes the thumbnail you see. The <strong>pdf-lib</strong>
                  library rebuilds the new PDF in the order you picked.
                </p>
                <p>
                  When you click Organize and Download, pdf-lib loads your source PDF, then walks
                  through your ordered list of pages. For each entry, it calls
                  <code>copyPages()</code> to clone the page object, applies the rotation you
                  picked, and adds the page to the new PDF. Pages you marked as deleted are
                  skipped. The result is saved as a fresh PDF file you can download.
                </p>
                <p>
                  All of this happens inside your browser. Your original PDF is never modified,
                  and nothing is uploaded. The new file you download is a separate copy with the
                  pages in the new order, the rotations applied, and the deleted pages gone.
                </p>

                <h3>Step-by-Step: Using the PDF Organizer</h3>
                <p>Follow these four steps to organize a messy PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the PDF with pdfjs-dist and
                    renders a thumbnail for every page. You see the whole document as a grid.
                  </li>
                  <li>
                    <strong>Reorder pages.</strong> Drag any thumbnail left or right to a new
                    spot. The page numbers update as you drag. Move the cover to the front, drop
                    the summary where you want it, or shuffle the whole document into a new
                    order.
                  </li>
                  <li>
                    <strong>Rotate and delete.</strong> Click the rotate button on a sideways
                    page to turn it 90 degrees clockwise. Click again to turn 180 or 270
                    degrees. Click the X on a blank page or a page you do not need to drop it
                    from the final PDF.
                  </li>
                  <li>
                    <strong>Click Organize and Download.</strong> The tool calls pdf-lib to
                    rebuild the PDF in the new order with rotations applied and deleted pages
                    skipped. Click Download to save the cleaned PDF. The original on your device
                    stays untouched.
                  </li>
                </ol>

                <h3>Real-World Examples of Organizing a PDF</h3>
                <p>Here are three real jobs where an Organizer saves the day:</p>
                <ul>
                  <li>
                    <strong>Fix a scanned contract.</strong> A 15-page contract comes back from
                    the scanner with the back-sides blank and page 8 sideways. The user uploads
                    the PDF, clicks X on every blank page, clicks rotate on page 8, drags the
                    signature page to the back, and clicks Organize and Download. One clean PDF,
                    ready to send.
                  </li>
                  <li>
                    <strong>Reorder a slide deck.</strong> A teacher exports 20 slides as a PDF
                    but the title slide ended up in the middle and the appendix is at the front.
                    They upload the deck, drag the title slide to position 1, drag the appendix
                    to the end, and download. The new PDF reads in the right order from start to
                    finish.
                  </li>
                  <li>
                    <strong>Clean a scanned photo album.</strong> A user scanned 30 family
                    photos into one PDF and three pages came out upside down. They upload the
                    PDF, click rotate twice on each upside-down page, delete two duplicate
                    scans, and download. The album reads cleanly in any PDF viewer.
                  </li>
                </ul>

                <h3>Who Uses a PDF Organizer? Industries and Roles</h3>
                <p>Lots of people need to clean up a PDF before they share it. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — contracts and exhibits.</strong> Lawyers reorder pages of a
                    contract so the signature page is last, drop blank back-sides from scans,
                    and rotate sideways exhibits before they file the PDF with the court.
                  </li>
                  <li>
                    <strong>Real estate — listing packets.</strong> Agents build a listing
                    packet from many sources and end up with the cover in the middle. They
                    organize the PDF so the cover leads and the photos follow in order.
                  </li>
                  <li>
                    <strong>Education — worksheets and slides.</strong> Teachers export slides
                    or worksheets to PDF and need to drop the title page, fix the order, or
                    remove the answer key before they hand the file to students.
                  </li>
                  <li>
                    <strong>Accounting — receipts and statements.</strong> Accountants scan
                    many receipts into one PDF, drop the blanks, rotate the sideways ones, and
                    file the clean PDF with the matching expense report.
                  </li>
                  <li>
                    <strong>Personal — scans and forms.</strong> Anyone who scans a document at
                    home ends up with blank back-sides and the occasional sideways page. The
                    Organizer cleans the file in under a minute, no software install needed.
                  </li>
                </ul>

                <h3>PDF Organizer Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about organizing a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Thumbnail</strong></dt>
                    <dd>A small preview image of a page. The Organizer shows one thumbnail per
                    page so you can see what each page looks like before you reorder, rotate, or
                    delete it.</dd>
                  </div>
                  <div>
                    <dt><strong>Reorder</strong></dt>
                    <dd>Moving a page to a new position in the document. You drag a thumbnail
                    left or right to move that page earlier or later in the final PDF.</dd>
                  </div>
                  <div>
                    <dt><strong>Rotate</strong></dt>
                    <dd>Turning a page in 90-degree steps. One click turns a page 90 degrees
                    clockwise. Two clicks turn it upside down. Three clicks turn it 90 degrees
                    counterclockwise.</dd>
                  </div>
                  <div>
                    <dt><strong>Delete (Soft)</strong></dt>
                    <dd>Marking a page to be dropped from the final PDF. The original file is
                    never changed — only the new PDF you download skips the pages you marked.
                    You can undo a delete before you click Organize and Download.</dd>
                  </div>
                  <div>
                    <dt><strong>copyPages()</strong></dt>
                    <dd>A method in the pdf-lib library that clones a page object from the
                    source PDF into the new PDF, keeping all text, images, and links intact.
                    The Organizer uses it to rebuild the file in your chosen order.</dd>
                  </div>
                  <div>
                    <dt><strong>pdfjs-dist</strong></dt>
                    <dd>The browser version of the Mozilla PDF.js library. It reads PDF files
                    and draws pages onto a canvas, which the Organizer uses to render
                    thumbnails for the visual grid.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your organized PDF will look clean and read in the right order:</p>
                <ul>
                  <li>
                    <strong>Review every thumbnail before you start.</strong> Scroll through
                    the whole grid first. Note which pages are blank, sideways, or in the wrong
                    spot. Then start fixing. Saves you from missing a page later.
                  </li>
                  <li>
                    <strong>Delete blanks before you reorder.</strong> Fewer pages means less
                    dragging. Drop the blanks first, then reorder what is left. The grid gets
                    tighter and the moves get easier.
                  </li>
                  <li>
                    <strong>Use rotate three times for counterclockwise.</strong> To turn a
                    page 90 degrees counterclockwise, click rotate three times. The tool always
                    rotates clockwise, so three clicks equals one counterclockwise turn.
                  </li>
                  <li>
                    <strong>Large PDFs render thumbnails in batches.</strong> Thumbnails load
                    50 at a time so even 200-page files stay fast — every page is always part
                    of the document and the output. Click “Render next thumbnails” to preview
                    more, or just organize without previewing every page.
                  </li>
                  <li>
                    <strong>Test the download before you close the tab.</strong> Open the new
                    PDF in your reader, check the order, rotations, and that the deleted pages
                    are really gone. If anything looks off, re-upload the original and try
                    again — the original file is never changed.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most organize problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to delete pages you do not need.</strong> A 15-page PDF
                    with 5 blank back-sides is 33 percent bigger than it needs to be. Always
                    delete blanks so the file you send is clean and small.
                  </li>
                  <li>
                    <strong>Rotating the whole document by mistake.</strong> The Organizer
                    rotates one page per click. If you wanted to rotate the whole document, use
                    the PDF Rotator tool instead — Organizer is for per-page rotations.
                  </li>
                  <li>
                    <strong>Marking every page for deletion.</strong> A PDF must have at least
                    one page. If you mark every page, the tool will warn you and stop. Keep at
                    least one page so the file is valid.
                  </li>
                  <li>
                    <strong>Expecting Organizer to merge or split.</strong> Organizer reorders
                    pages inside one PDF. To merge two PDFs into one, use the PDF Merger. To
                    split one PDF into many files, use the PDF Splitter. Pick the right tool.
                  </li>
                </ul>

                <h3>PDF Organizer vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Page Reorder tool</strong> only reorders pages. It does not
                  rotate or delete. Great if your only problem is page order — the interface is
                  simpler and the focus is tighter. Use it when you know you only need to move
                  pages around.
                </p>
                <p>
                  A <strong>PDF Page Remover tool</strong> only deletes pages. It does not
                  reorder or rotate. Use it when the page order is fine and your only issue is
                  extra pages that need to go. Faster than the Organizer for a pure trim job.
                </p>
                <p>
                  The <strong>PDF Organizer</strong> is the all-in-one cleanup tool. Reorder,
                  rotate, and delete in the same view. Use it when a PDF needs more than one
                  type of fix — most real-world scans and exports fall into this bucket. Most
                  users keep all three tools bookmarked and pick the one that matches the job.
                </p>

                <h3>Ready to Organize Your PDF?</h3>
                <p>
                  You now know what a PDF Organizer is, how it works, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  upload your PDF, drag the thumbnails into the right order, click rotate on
                  sideways pages, click X on the pages you do not need, and click Organize and
                  Download. In a few seconds you will have a clean new PDF. It is free, private,
                  and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Organizer above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-organizer/" />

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
              Ready to Organize Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Drag to reorder, rotate, and delete pages with visual thumbnails. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Wand2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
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
