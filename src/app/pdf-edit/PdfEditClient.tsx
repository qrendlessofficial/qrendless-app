'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  Download, Loader2, Settings2, Shield, ArrowRight, MousePointerClick,
  FileDown, Eye, CheckCircle2, ArrowLeft, Eraser, PenTool,
  Type as TypeIcon, Image as ImageIcon, Pencil, Square, Circle,
  Slash, Undo2, Redo2, Trash2, Minus, Plus, Copy,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  { icon: TypeIcon, title: 'Nine Editing Tools', desc: 'Text boxes, images, rectangles, ellipses, lines, a freehand pen, highlight boxes, whiteout boxes, and a select tool — every everyday edit in one place.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Undo2, title: 'Undo Everything', desc: 'Every add, move, resize, restyle, and delete is recorded. Step back with Undo, forward with Redo, or use Ctrl+Z like in any desktop app.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'See Every Page', desc: 'The filmstrip above the canvas shows every page with a badge for the number of edits. Click a page to switch — your edits stay exactly where you drew them.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: TypeIcon, name: 'Fill In Missing Text', desc: 'A form has a blank field. Whiteout the label that changed, add a text box, and type the new value. Save and send.' },
  { icon: PenTool, name: 'Highlight Key Clauses', desc: 'Read a contract and drag highlight boxes over the fees, dates, and obligations you want the other side to notice.' },
  { icon: ImageIcon, name: 'Stamp a Logo', desc: 'Drop your company logo on the cover page, resize it, and save — an instant branded document without design software.' },
  { icon: Square, name: 'Redact by Whiteout', desc: 'Cover account numbers or names with solid white boxes before sharing a document. For permanent redaction, pair it with the PDF Redact tool.' },
  { icon: Pencil, name: 'Sketch a Correction', desc: 'Circle a typo with the ellipse tool and draw an arrow to the fix. Reviewers see exactly what changed and where.' },
  { icon: Copy, name: 'Annotate Homework', desc: 'Teachers mark up essays: highlight the thesis, box the paragraph to restructure, and type comments in the margin.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from clipboard. Every page shows in the filmstrip. Your file stays on your device.' },
  { icon: Pencil, title: '2. Edit the Pages', desc: 'Pick a tool, click on the page, and create. Move, resize, restyle, or delete anything. Undo and redo keep every step safe.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF". Your edits are drawn onto the original document and the finished file is ready to download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.' },
  { q: 'What can I add with the PDF editor?', a: 'Nine tools cover the everyday jobs: text boxes with your chosen font size and color, images and logos from your device, rectangles, ellipses, straight lines, a freehand pen, semi-transparent highlight boxes, whiteout boxes that cover content with solid white, and a select tool to move, resize, restyle, or delete anything you placed.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All editing and saving happens inside your browser using pdf-lib and pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Can I edit the text that is already inside my PDF?', a: 'Not directly. Existing PDF text is stored in complex page streams, so most free editors — including this one — do not rewrite it. The standard workflow is to cover the old text with a whiteout box and type the replacement next to it with the text tool. Everything you add is fully editable: move it, restyle it, or delete it at any time before you save.' },
  { q: 'Can I undo a mistake?', a: 'Yes. Every change you commit — added, moved, resized, restyled, or deleted — is recorded. Click Undo to step back and Redo to step forward, or use Ctrl+Z and Ctrl+Shift+Z on your keyboard. The history remembers dozens of steps.' },
  { q: 'Can I edit different pages?', a: 'Yes. Click a page in the filmstrip above the canvas to switch pages. Your objects stay on the page you drew them on. When you save, every page keeps its own edits.' },
  { q: 'Will the edited PDF keep its quality?', a: 'Yes. The editor draws your additions onto the original PDF with pdf-lib — the original pages are not re-rendered or recompressed. Your original text and images stay exactly as they were, and your additions are saved as clean vector shapes and text.' },
  { q: 'Which fonts can I use for added text?', a: 'The text tool uses the Helvetica font family built into every PDF viewer, in regular and bold. This keeps the saved file small and the text readable on every device — no font downloads, no missing-font surprises.' },
];

// ─── Editor types ────────────────────────────────────────────────────────────
type EditTool = 'select' | 'text' | 'image' | 'rect' | 'ellipse' | 'line' | 'ink' | 'highlight' | 'whiteout';

interface EditObj {
  id: string;
  type: Exclude<EditTool, 'select'>;
  page: number;
  // all geometry stored as fractions of page width/height (top-left origin)
  x: number;
  y: number;
  w?: number;
  h?: number;
  x2?: number;
  y2?: number;
  points?: { x: number; y: number }[];
  color: string;
  strokeW?: number; // PDF points
  size?: number;    // font size in PDF points
  text?: string;
  opacity?: number; // highlight 0..1
  imageSrc?: string; // data URL
}

const TOOL_META: { id: EditTool; label: string; icon: React.ComponentType<{ className?: string }>; hint: string }[] = [
  { id: 'select', label: 'Select', icon: MousePointerClick, hint: 'Click an object to select, drag to move, corner to resize' },
  { id: 'text', label: 'Text', icon: TypeIcon, hint: 'Click on the page and type' },
  { id: 'image', label: 'Image', icon: ImageIcon, hint: 'Click on the page to place an image from your device' },
  { id: 'rect', label: 'Rect', icon: Square, hint: 'Drag to draw a rectangle' },
  { id: 'ellipse', label: 'Ellipse', icon: Circle, hint: 'Drag to draw an ellipse' },
  { id: 'line', label: 'Line', icon: Slash, hint: 'Drag to draw a straight line' },
  { id: 'ink', label: 'Pen', icon: Pencil, hint: 'Draw freehand with the mouse or finger' },
  { id: 'highlight', label: 'Highlight', icon: PenTool, hint: 'Drag over text to add a highlight box' },
  { id: 'whiteout', label: 'Whiteout', icon: Eraser, hint: 'Drag a box to cover content with solid white' },
];

const COLOR_PRESETS = ['#111111', '#ffffff', '#dc2626', '#ea580c', '#d97706', '#16a34a', '#0d9488', '#7c3aed', '#db2777', '#2563eb'];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const MAX_FILMSTRIP = 60;
let objSeq = 0;
function makeObjId(): string {
  objSeq += 1;
  return `o${Date.now().toString(36)}${objSeq}`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfEditClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isGeneratingFilm, setIsGeneratingFilm] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  // Editor state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1); // multiplier over fit scale
  const [fitScale, setFitScale] = useState<number>(1); // px per pt
  // Bumped once the pdf.js document is parsed and attached. The canvas render
  // effect depends on it — setPdfFile alone fires the effect BEFORE pdfDocRef
  // is populated (async import), which would otherwise never re-trigger.
  const [pdfReadyTick, setPdfReadyTick] = useState<number>(0);
  const [objectsByPage, setObjectsByPage] = useState<Record<number, EditObj[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<EditTool>('select');
  const [style, setStyle] = useState<{ color: string; strokeW: number; size: number; opacity: number }>({ color: '#dc2626', strokeW: 2, size: 14, opacity: 0.35 });
  // draft object while dragging (preview only, not committed)
  const [draft, setDraft] = useState<EditObj | null>(null);
  // Mirror of draft in a ref so commitDrag never needs side effects inside a
  // state updater (React StrictMode double-invokes updaters in development).
  const draftRef = useRef<EditObj | null>(null);
  const setDraftSynced = useCallback((d: EditObj | null) => {
    draftRef.current = d;
    setDraft(d);
  }, []);
  // text being edited inline
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState<string>('');

  // History
  const historyRef = useRef<{ stack: string[]; index: number }>({ stack: [], index: -1 });
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({ canUndo: false, canRedo: false });

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pendingImageClickRef = useRef<{ x: number; y: number } | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTaskRef = useRef<any>(null);
  const baseWHRef = useRef<{ w: number; h: number }>({ w: 612, h: 792 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const filmUrlsRef = useRef<string[]>([]);
  const resultBlobUrlRef = useRef<string | null>(null);
  const dragStateRef = useRef<null | {
    kind: 'create' | 'move' | 'resize' | 'ink';
    startX: number; startY: number; // pt space
    obj?: EditObj;
    orig?: EditObj;
  }>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Mobile settings drawer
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

  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => {
    return () => {
      filmUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } }
    };
  }, []);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);

  // ─── History helpers ───
  const pushHistory = useCallback((objs: Record<number, EditObj[]>) => {
    const h = historyRef.current;
    const snap = JSON.stringify(objs);
    // drop redo tail
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(snap);
    if (h.stack.length > 60) h.stack.shift();
    h.index = h.stack.length - 1;
    setHistoryMeta({ canUndo: h.index > 0, canRedo: false });
  }, []);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.index <= 0) return;
    h.index -= 1;
    const snap = JSON.parse(h.stack[h.index]) as Record<number, EditObj[]>;
    objectsRef.current = snap;
    setObjectsByPage(snap);
    setSelectedId(null);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, []);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (h.index >= h.stack.length - 1) return;
    h.index += 1;
    const snap = JSON.parse(h.stack[h.index]) as Record<number, EditObj[]>;
    objectsRef.current = snap;
    setObjectsByPage(snap);
    setSelectedId(null);
    setHistoryMeta({ canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1 });
  }, []);

  // ─── Load PDF + filmstrip ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) { setError(sizeErr); return; }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) { setError('Please pick a PDF file (.pdf).'); return; }
    setError(null);
    setIsReading(true);
    setIsGeneratingFilm(false);
    filmUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    filmUrlsRef.current = [];
    setResultBlobUrl(null);
    setResultSize(0);
    setObjectsByPage({});
    objectsRef.current = {};
    setSelectedId(null);
    setCurrentPage(1);
    setZoom(1);
    setActiveTool('select');
    setDraft(null);
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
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
      setPdfReadyTick((t) => t + 1);
      setIsReading(false);
      setIsGeneratingFilm(true);
      // Render filmstrip thumbnails for first N pages
      const total = Math.min(pdf.numPages, MAX_FILMSTRIP);
      const urls: string[] = [];
      for (let i = 1; i <= total; i++) {
        const page = await pdf.getPage(i);
        const v = page.getViewport({ scale: 0.18 });
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.floor(v.width));
        c.height = Math.max(1, Math.floor(v.height));
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: v, canvas: c }).promise;
        const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7));
        try { await page.cleanup(); } catch { /* ignore */ }
        if (blob) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          filmUrlsRef.current = urls.slice();
          setFilmCount(i);
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
      setIsGeneratingFilm(false);
      // Seed history with the empty state
      pushHistory({});
    } catch (err) {
      // eslint-disable-next-line no-console -- intentional developer log: surfaces the real cause for unreadable files
      console.error('loadPdf failed:', err);
      setError(`Could not read that PDF. ${err instanceof Error ? err.message : ''}`);
      setPdfFile(null);
      setNumPages(null);
      setIsReading(false);
      setIsGeneratingFilm(false);
    }
  }, [pushHistory]);

  // filmstrip count state (progress indicator)
  const [filmCount, setFilmCount] = useState<number>(0);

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

  // ─── Fit-scale computation ───
  useEffect(() => {
    if (!pdfFile) return;
    const el = canvasWrapRef.current;
    if (!el) return;
    const compute = () => {
      const { w } = baseWHRef.current;
      const avail = el.clientWidth - 48;
      if (avail > 100 && w > 0) setFitScale(Math.min(2.5, Math.max(0.3, avail / w)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfFile]);

  const pxPerPt = fitScale * zoom;

  // ─── Render current page into canvas ───
  useEffect(() => {
    let cancelled = false;
    const renderNow = async () => {
      const pdf = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!pdf || !canvas || !pdfFile) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      try {
        const page = await pdf.getPage(currentPage);
        if (cancelled) return;
        const vp = page.getViewport({ scale: pxPerPt * dpr });
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        canvas.style.width = `${Math.floor(vp.width / dpr)}px`;
        canvas.style.height = `${Math.floor(vp.height / dpr)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        try { await page.cleanup(); } catch { /* ignore */ }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.toLowerCase().includes('cancel')) {
          // eslint-disable-next-line no-console -- unexpected render failure surfaces for debugging
          console.error('renderPage failed:', err);
        }
      }
    };
    void renderNow();
    return () => { cancelled = true; };
  }, [pdfFile, currentPage, pxPerPt, pdfReadyTick]);

  // ─── Coordinate helpers ───
  const clientToPt = useCallback((clientX: number, clientY: number) => {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0 };
    const rect = overlay.getBoundingClientRect();
    const { w, h } = baseWHRef.current;
    const fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const fy = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    return { x: fx * w, y: fy * h };
  }, []);

  // ─── Keyboard: undo/redo/delete ───
  useEffect(() => {
    if (!pdfFile) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (((e.ctrlKey || e.metaKey) && (e.shiftKey && e.key.toLowerCase() === 'z')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingTextId(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfFile, undo, redo, selectedId]);

  // ─── Object mutation helpers ───
  // objectsRef mirrors objectsByPage so updaters read current state directly —
  // no side effects inside setState updaters (StrictMode-safe).
  const objectsRef = useRef<Record<number, EditObj[]>>({});

  const updateObjects = useCallback((updater: (prev: Record<number, EditObj[]>) => Record<number, EditObj[]>, record = true) => {
    const next = updater(objectsRef.current);
    objectsRef.current = next;
    setObjectsByPage(next);
    if (record) pushHistory(next);
  }, [pushHistory]);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    updateObjects((prev) => {
      const next: Record<number, EditObj[]> = {};
      for (const [k, arr] of Object.entries(prev)) {
        next[Number(k)] = arr.filter((o) => o.id !== selectedId);
      }
      return next;
    });
    setSelectedId(null);
  }, [selectedId, updateObjects]);

  // ─── Hit testing (pt space, topmost last-drawn first) ───
  const hitTest = useCallback((px: number, py: number): EditObj | null => {
    const objs = objectsByPage[currentPage] ?? [];
    const { w, h } = baseWHRef.current;
    const tol = 6 / pxPerPt; // 6px tolerance in pt
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      if (o.type === 'line' && o.x2 != null && o.y2 != null) {
        // distance from point to segment
        const x1 = o.x * w, y1 = o.y * h, x2 = o.x2 * w, y2 = o.y2 * h;
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
        const cx = x1 + t * dx, cy = y1 + t * dy;
        const dist = Math.hypot(px - cx, py - cy);
        if (dist <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
      } else if (o.type === 'ink' && o.points && o.points.length > 1) {
        for (let s = 1; s < o.points.length; s++) {
          const x1 = o.points[s - 1].x * w, y1 = o.points[s - 1].y * h;
          const x2 = o.points[s].x * w, y2 = o.points[s].y * h;
          const dx = x2 - x1, dy = y2 - y1;
          const len2 = dx * dx + dy * dy;
          const t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
          const cx = x1 + t * dx, cy = y1 + t * dy;
          if (Math.hypot(px - cx, py - cy) <= Math.max(tol, (o.strokeW ?? 2) + tol)) return o;
        }
      } else {
        const ow = (o.w ?? 0) * w, oh = (o.h ?? 0) * h;
        const ox = o.x * w, oy = o.y * h;
        if (o.type === 'text') {
          const estW = Math.max(ow, (o.text ?? '').split('\n').reduce((m, l) => Math.max(m, l.length), 0) * (o.size ?? 14) * 0.55);
          const estH = Math.max(oh, (o.text ?? '').split('\n').length * (o.size ?? 14) * 1.3);
          if (px >= ox - tol && px <= ox + estW + tol && py >= oy - tol && py <= oy + estH + tol) return o;
        } else if (o.type === 'ellipse') {
          // point inside ellipse test
          const cx = ox + ow / 2, cy = oy + oh / 2;
          const rx = ow / 2 + tol, ry = oh / 2 + tol;
          if (rx > 0 && ry > 0 && ((px - cx) ** 2) / (rx * rx) + ((py - cy) ** 2) / (ry * ry) <= 1) return o;
        } else {
          if (px >= ox - tol && px <= ox + ow + tol && py >= oy - tol && py <= oy + oh + tol) return o;
        }
      }
    }
    return null;
  }, [objectsByPage, currentPage, pxPerPt]);

  // ─── Pointer interactions on the overlay ───
  const onOverlayPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pdfFile) return;
    if (editingTextId) return; // let the textarea handle its own events
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    const pt = clientToPt(e.clientX, e.clientY);
    const { w, h } = baseWHRef.current;

    if (activeTool === 'select') {
      const hit = hitTest(pt.x, pt.y);
      setSelectedId(hit ? hit.id : null);
      if (hit) {
        dragStateRef.current = { kind: 'move', startX: pt.x, startY: pt.y, orig: hit, obj: hit };
      }
      return;
    }

    if (activeTool === 'text') {
      const id = makeObjId();
      const obj: EditObj = {
        id, type: 'text', page: currentPage,
        x: pt.x / w, y: pt.y / h,
        color: style.color, size: style.size, text: '',
      };
      updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
      setSelectedId(id);
      setEditingTextId(id);
      setEditingTextValue('');
      setActiveTool('select');
      setTimeout(() => textareaRef.current?.focus(), 60);
      return;
    }

    if (activeTool === 'image') {
      pendingImageClickRef.current = { x: pt.x / w, y: pt.y / h };
      imageInputRef.current?.click();
      return;
    }

    if (activeTool === 'ink') {
      dragStateRef.current = { kind: 'ink', startX: pt.x, startY: pt.y };
      setDraftSynced({
        id: 'draft', type: 'ink', page: currentPage,
        x: pt.x / w, y: pt.y / h,
        points: [{ x: pt.x / w, y: pt.y / h }],
        color: style.color, strokeW: style.strokeW,
      });
      return;
    }

    // drag-creation tools
    dragStateRef.current = { kind: 'create', startX: pt.x, startY: pt.y };
    setDraftSynced({
      id: 'draft',
      type: activeTool,
      page: currentPage,
      x: pt.x / w, y: pt.y / h,
      w: 0, h: 0,
      x2: pt.x / w, y2: pt.y / h,
      color: activeTool === 'highlight' ? style.color : activeTool === 'whiteout' ? '#ffffff' : style.color,
      strokeW: style.strokeW,
      opacity: activeTool === 'highlight' ? style.opacity : undefined,
    });
  }, [pdfFile, editingTextId, activeTool, clientToPt, hitTest, currentPage, style, updateObjects, setDraftSynced]);

  const onOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st) return;
    const pt = clientToPt(e.clientX, e.clientY);
    const { w, h } = baseWHRef.current;
    if (st.kind === 'create' || st.kind === 'ink') {
      const d = draftRef.current;
      if (!d) return;
      let next: EditObj;
      if (d.type === 'ink') {
        next = { ...d, points: [...(d.points ?? []), { x: pt.x / w, y: pt.y / h }] };
      } else if (d.type === 'line') {
        next = { ...d, x: st.startX / w, y: st.startY / h, x2: pt.x / w, y2: pt.y / h };
      } else {
        next = {
          ...d,
          x: Math.min(st.startX / w, pt.x / w),
          y: Math.min(st.startY / h, pt.y / h),
          w: Math.abs(pt.x / w - st.startX / w),
          h: Math.abs(pt.y / h - st.startY / h),
        };
      }
      draftRef.current = next;
      setDraft(next);
    } else if (st.kind === 'move' && st.orig) {
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      const o = st.orig;
      const moved: EditObj = o.points
        ? { ...o, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })), x: o.x + dx, y: o.y + dy }
        : { ...o, x: o.x + dx, y: o.y + dy, x2: o.x2 != null ? o.x2 + dx : undefined, y2: o.y2 != null ? o.y2 + dy : undefined };
      // live preview via objectsByPage update without history
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => (q.id === o.id ? moved : q)),
      }), false);
    } else if (st.kind === 'resize' && st.orig) {
      const o = st.orig;
      const dx = (pt.x - st.startX) / w;
      const dy = (pt.y - st.startY) / h;
      let resized: EditObj;
      if (o.type === 'text') {
        resized = { ...o, size: Math.max(6, Math.min(96, (o.size ?? 14) * (1 + dy))) };
      } else {
        resized = {
          ...o,
          w: Math.max(0.01, (o.w ?? 0) + dx),
          h: Math.max(0.01, (o.h ?? 0) + dy),
        };
      }
      updateObjects((prev) => ({
        ...prev,
        [currentPage]: (prev[currentPage] ?? []).map((q) => (q.id === o.id ? resized : q)),
      }), false);
    }
  }, [clientToPt, currentPage, updateObjects]);

  const commitDrag = useCallback(() => {
    const st = dragStateRef.current;
    dragStateRef.current = null;
    const d = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (!st) return;
    const { w, h } = baseWHRef.current;
    if (st.kind === 'create' || st.kind === 'ink') {
      if (!d) return;
      if (d.type === 'ink') {
        const pts = d.points ?? [];
        if (pts.length < 2) return;
        const committed: EditObj = { ...d, id: makeObjId(), points: pts };
        updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
        return;
      }
      const minPx = 6 / pxPerPt;
      if ((d.w ?? 0) * w < minPx && (d.h ?? 0) * h < minPx) return;
      const committed: EditObj = { ...d, id: makeObjId() };
      updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), committed] }));
    } else if (st.kind === 'move' || st.kind === 'resize') {
      // Record history for the completed move/resize (state already updated without record)
      pushHistory(objectsByPage);
    }
  }, [currentPage, updateObjects, pxPerPt, pushHistory, objectsByPage]);

  const onOverlayPointerUp = useCallback(() => {
    commitDrag();
  }, [commitDrag]);

  // ─── Image placement ───
  const handleImageChosen = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick an image file (PNG, JPG, WebP, GIF).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const img = new window.Image();
      img.onload = () => {
        const clickPos = pendingImageClickRef.current ?? { x: 0.5, y: 0.5 };
        const { w, h } = baseWHRef.current;
        // Fit within 40% of the page width, keep aspect
        const maxW = 0.4 * w;
        const scale = Math.min(1, maxW / img.width);
        const drawWpt = img.width * scale;
        const drawHpt = img.height * scale;
        const obj: EditObj = {
          id: makeObjId(), type: 'image', page: currentPage,
          x: Math.max(0, clickPos.x - drawWpt / w / 2),
          y: Math.max(0, clickPos.y - drawHpt / h / 2),
          w: drawWpt / w, h: drawHpt / h,
          color: '#111111', imageSrc: dataUrl,
        };
        updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), obj] }));
        setSelectedId(obj.id);
        setActiveTool('select');
        setError(null);
      };
      img.onerror = () => setError('Could not read that image file.');
      img.src = dataUrl;
    };
    reader.onerror = () => setError('Could not read that image file.');
    reader.readAsDataURL(file);
  }, [currentPage, updateObjects]);

  // ─── Inline text commit ───
  const commitTextEdit = useCallback(() => {
    const id = editingTextId;
    if (!id) return;
    const value = editingTextValue;
    setEditingTextId(null);
    if (!value.trim()) {
      // remove empty text objects
      updateObjects((prev) => {
        const next: Record<number, EditObj[]> = {};
        for (const [k, arr] of Object.entries(prev)) next[Number(k)] = arr.filter((o) => o.id !== id);
        return next;
      });
      setSelectedId(null);
      return;
    }
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.id === id ? { ...o, text: value } : o)),
    }));
  }, [editingTextId, editingTextValue, currentPage, updateObjects]);

  const startTextEdit = useCallback((obj: EditObj) => {
    setEditingTextId(obj.id);
    setEditingTextValue(obj.text ?? '');
    setTimeout(() => textareaRef.current?.focus(), 60);
  }, []);

  // ─── Restyle helpers ───
  const restyleSelected = useCallback((patch: Partial<Pick<EditObj, 'color' | 'strokeW' | 'size' | 'opacity'>>) => {
    setStyle((s) => ({ ...s, ...(patch.color != null ? { color: patch.color } : {}), ...(patch.strokeW != null ? { strokeW: patch.strokeW } : {}), ...(patch.size != null ? { size: patch.size } : {}), ...(patch.opacity != null ? { opacity: patch.opacity } : {}) }));
    if (!selectedId) return;
    updateObjects((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] ?? []).map((o) => (o.id === selectedId ? { ...o, ...patch } : o)),
    }));
  }, [selectedId, currentPage, updateObjects]);

  const duplicateSelected = useCallback(() => {
    const objs = objectsByPage[currentPage] ?? [];
    const sel = objs.find((o) => o.id === selectedId);
    if (!sel) return;
    const copy: EditObj = { ...sel, id: makeObjId(), x: sel.x + 0.02, y: sel.y + 0.02, x2: sel.x2 != null ? sel.x2 + 0.02 : undefined, y2: sel.y2 != null ? sel.y2 + 0.02 : undefined, points: sel.points?.map((p) => ({ x: p.x + 0.02, y: p.y + 0.02 })) };
    updateObjects((prev) => ({ ...prev, [currentPage]: [...(prev[currentPage] ?? []), copy] }));
    setSelectedId(copy.id);
  }, [objectsByPage, currentPage, selectedId, updateObjects]);

  // ─── Save via pdf-lib ───
  const handleSave = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    const totalObjects = Object.values(objectsByPage).reduce((m, arr) => m + arr.length, 0);
    if (totalObjects === 0) {
      setError('Add something first: pick a tool and click or drag on the page.');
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
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(15);
      const bytes = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const helv = await doc.embedFont(StandardFonts.Helvetica);
      const helvBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      setProgressLabel('Drawing edits...');
      setProgress(45);
      for (let p = 1; p <= pages.length; p++) {
        const objs = objectsByPage[p];
        if (!objs || objs.length === 0) continue;
        const page = pages[p - 1];
        const { width, height } = page.getSize();
        for (const o of objs) {
          const x = o.x * width;
          const yTop = o.y * height;
          const w = (o.w ?? 0) * width;
          const hgt = (o.h ?? 0) * height;
          const c = hexToRgb(o.color);
          const col = rgb(c.r / 255, c.g / 255, c.b / 255);
          switch (o.type) {
            case 'text': {
              const font = o.strokeW === 999 ? helvBold : helv;
              const lines = (o.text ?? '').split('\n');
              const size = o.size ?? 14;
              const lh = size * 1.25;
              lines.forEach((line, i) => {
                page.drawText(line, {
                  x,
                  y: height - yTop - size - i * lh,
                  size,
                  font,
                  color: col,
                });
              });
              break;
            }
            case 'image': {
              if (!o.imageSrc) break;
              const isPng = o.imageSrc.startsWith('data:image/png');
              const img = isPng ? await doc.embedPng(o.imageSrc) : await doc.embedJpg(o.imageSrc);
              page.drawImage(img, { x, y: height - yTop - hgt, width: w, height: hgt });
              break;
            }
            case 'rect':
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, borderColor: col, borderWidth: o.strokeW ?? 2, borderOpacity: 1 });
              break;
            case 'ellipse':
              page.drawEllipse({ x: x + w / 2, y: height - yTop - hgt / 2, xScale: Math.max(1, w / 2), yScale: Math.max(1, hgt / 2), borderColor: col, borderWidth: o.strokeW ?? 2 });
              break;
            case 'line':
              if (o.x2 != null && o.y2 != null) {
                page.drawLine({ start: { x, y: height - yTop }, end: { x: o.x2 * width, y: height - o.y2 * height }, color: col, thickness: o.strokeW ?? 2 });
              }
              break;
            case 'ink': {
              const pts = o.points ?? [];
              for (let s = 1; s < pts.length; s++) {
                page.drawLine({
                  start: { x: pts[s - 1].x * width, y: height - pts[s - 1].y * height },
                  end: { x: pts[s].x * width, y: height - pts[s].y * height },
                  color: col,
                  thickness: o.strokeW ?? 2,
                  lineCap: 1,
                });
              }
              break;
            }
            case 'highlight': {
              const hc = hexToRgb(o.color);
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, color: rgb(hc.r / 255, hc.g / 255, hc.b / 255), opacity: o.opacity ?? 0.35 });
              break;
            }
            case 'whiteout':
              page.drawRectangle({ x, y: height - yTop - hgt, width: w, height: hgt, color: rgb(1, 1, 1), opacity: 1 });
              break;
          }
        }
      }
      setProgressLabel('Saving PDF...');
      setProgress(85);
      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, objectsByPage]);

  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-edited.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  const handleReset = useCallback(() => {
    filmUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    if (loadingTaskRef.current) { try { loadingTaskRef.current.destroy(); } catch { /* ignore */ } loadingTaskRef.current = null; }
    pdfDocRef.current = null;
    setPdfFile(null);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setObjectsByPage({});
    objectsRef.current = {};
    setSelectedId(null);
    setActiveTool('select');
    setDraft(null);
    setEditingTextId(null);
    setFilmCount(0);
    historyRef.current = { stack: [], index: -1 };
    setHistoryMeta({ canUndo: false, canRedo: false });
  }, []);

  const selected = selectedId ? (objectsByPage[currentPage] ?? []).find((o) => o.id === selectedId) ?? null : null;
  const pageObjs = objectsByPage[currentPage] ?? [];
  const totalObjects = Object.values(objectsByPage).reduce((m, arr) => m + arr.length, 0);

  // ─── SVG preview rendering for one object ───
  const renderObjSvg = useCallback((o: EditObj, isDraft: boolean) => {
    const common = { stroke: o.color, strokeWidth: o.strokeW ?? 2, fill: 'none' as const };
    switch (o.type) {
      case 'text':
        return (
          <text
            key={o.id}
            x={o.x * baseWHRef.current.w}
            y={o.y * baseWHRef.current.h + (o.size ?? 14)}
            fontSize={o.size ?? 14}
            fill={o.color}
            fontFamily="Helvetica, Arial, sans-serif"
            fontWeight={o.strokeW === 999 ? 700 : 400}
            opacity={isDraft ? 0.8 : 1}
          >
            {(o.text ?? '').split('\n').map((line, i) => (
              <tspan key={i} x={o.x * baseWHRef.current.w} dy={i === 0 ? 0 : (o.size ?? 14) * 1.25}>{line || ' '}</tspan>
            ))}
          </text>
        );
      case 'image':
        return null; // images render as absolutely-positioned <img> below
      case 'rect':
        return <rect key={o.id} x={o.x * baseWHRef.current.w} y={o.y * baseWHRef.current.h} width={Math.max(0.5, (o.w ?? 0) * baseWHRef.current.w)} height={Math.max(0.5, (o.h ?? 0) * baseWHRef.current.h)} {...common} />;
      case 'ellipse':
        return <ellipse key={o.id} cx={(o.x + (o.w ?? 0) / 2) * baseWHRef.current.w} cy={(o.y + (o.h ?? 0) / 2) * baseWHRef.current.h} rx={Math.max(0.5, (o.w ?? 0) / 2 * baseWHRef.current.w)} ry={Math.max(0.5, (o.h ?? 0) / 2 * baseWHRef.current.h)} {...common} />;
      case 'line':
        return <line key={o.id} x1={o.x * baseWHRef.current.w} y1={o.y * baseWHRef.current.h} x2={(o.x2 ?? o.x) * baseWHRef.current.w} y2={(o.y2 ?? o.y) * baseWHRef.current.h} {...common} strokeLinecap="round" />;
      case 'ink': {
        const pts = (o.points ?? []).map((p) => `${p.x * baseWHRef.current.w},${p.y * baseWHRef.current.h}`).join(' ');
        return <polyline key={o.id} points={pts} {...common} strokeLinecap="round" strokeLinejoin="round" />;
      }
      case 'highlight':
        return <rect key={o.id} x={o.x * baseWHRef.current.w} y={o.y * baseWHRef.current.h} width={Math.max(0.5, (o.w ?? 0) * baseWHRef.current.w)} height={Math.max(0.5, (o.h ?? 0) * baseWHRef.current.h)} fill={o.color} fillOpacity={o.opacity ?? 0.35} stroke="none" />;
      case 'whiteout':
        return <rect key={o.id} x={o.x * baseWHRef.current.w} y={o.y * baseWHRef.current.h} width={Math.max(0.5, (o.w ?? 0) * baseWHRef.current.w)} height={Math.max(0.5, (o.h ?? 0) * baseWHRef.current.h)} fill="#ffffff" stroke="none" />;
      default:
        return null;
    }
  }, []);

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!pdfFile && (
          <PdfToolHero
            icon={<Pencil className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Edit"
            tagline="A real editor for everyday PDF jobs — add text, images, shapes, highlights, whiteout boxes, and freehand drawings on any page. Move, resize, undo, redo, and save. 100% browser-based — your PDF never leaves your device."
          />
        )}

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
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your edited PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {totalObjects} edit{totalObjects === 1 ? '' : 's'} applied · {formatBytes(resultSize)}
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
                          <Pencil className="h-3.5 w-3.5" /> Start over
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
                /* ── SPLIT-VIEW EDITOR with LEFT NAV RAIL ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  <PdfToolNavRail activeHref="/pdf-edit/" />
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
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageChosen}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Edit PDF"
                    icon={<Pencil className="h-5 w-5" />}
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
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* ── Filmstrip: page navigation ── */}
                        <div className="shrink-0 border-b border-border/50 bg-background/85 backdrop-blur px-3 py-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                              disabled={currentPage <= 1}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors"
                              aria-label="Previous page"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <div className="flex-1 min-w-0 overflow-x-auto flex gap-1.5 items-stretch py-0.5">
                              {Array.from({ length: Math.min(numPages ?? 0, MAX_FILMSTRIP) }).map((_, i) => {
                                const p = i + 1;
                                const url = filmUrlsRef.current[i];
                                const count = (objectsByPage[p] ?? []).length;
                                return (
                                  <button
                                    key={p}
                                    type="button"
                                    onClick={() => { setCurrentPage(p); setSelectedId(null); setEditingTextId(null); }}
                                    className={'relative shrink-0 border bg-card transition-colors ' + (p === currentPage ? 'border-primary shadow-sm' : 'border-border hover:border-primary/50')}
                                    aria-label={`Edit page ${p}${count > 0 ? ` — ${count} edit${count === 1 ? '' : 's'}` : ''}`}
                                    aria-current={p === currentPage}
                                    style={{ width: 42, minHeight: 56 }}
                                  >
                                    {url ? (
                                      <img src={url} alt="" className="w-full h-[42px] object-cover object-top pointer-events-none" draggable={false} />
                                    ) : (
                                      <span className="flex h-[42px] items-center justify-center text-slate-300"><Loader2 className="h-3 w-3 animate-spin" /></span>
                                    )}
                                    <span className={'block text-center text-[9px] font-bold leading-3 py-0.5 ' + (p === currentPage ? 'text-primary' : 'text-muted-foreground')}>{p}</span>
                                    {count > 0 && (
                                      <span className="absolute top-0.5 right-0.5 inline-flex h-4 min-w-4 px-0.5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[8px] font-bold">{count}</span>
                                    )}
                                  </button>
                                );
                              })}
                              {numPages && numPages > MAX_FILMSTRIP && (
                                <span className="shrink-0 self-center text-[9px] text-muted-foreground">+{numPages - MAX_FILMSTRIP} more</span>
                              )}
                              {isGeneratingFilm && filmCount < (numPages ?? 0) && (
                                <span className="shrink-0 self-center text-[9px] text-muted-foreground inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> loading…</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setCurrentPage((p) => Math.min(numPages ?? 1, p + 1))}
                              disabled={currentPage >= (numPages ?? 1)}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-border bg-card hover:bg-muted/60 disabled:opacity-40 transition-colors"
                              aria-label="Next page"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">Page {currentPage}/{numPages}</span>
                          </div>
                        </div>

                        {/* ── Canvas area ── */}
                        <div ref={canvasWrapRef} className="flex-1 min-h-0 overflow-auto bg-slate-700 dark:bg-slate-900 flex items-center justify-center p-6">
                          <div className="relative shadow-[0_4px_24px_rgba(0,0,0,0.35)]" style={{ lineHeight: 0 }}>
                            <canvas ref={canvasRef} className="block bg-white" aria-label={`PDF page ${currentPage} preview`} />
                            {/* Overlay: SVG in pt space + interaction layer */}
                            <div
                              ref={overlayRef}
                              className="absolute inset-0"
                              style={{ cursor: activeTool === 'select' ? 'default' : 'crosshair', touchAction: activeTool === 'ink' || activeTool === 'select' ? 'none' : 'auto' }}
                              onPointerDown={onOverlayPointerDown}
                              onPointerMove={onOverlayPointerMove}
                              onPointerUp={onOverlayPointerUp}
                              onPointerCancel={onOverlayPointerUp}
                            >
                              <svg
                                className="absolute inset-0 w-full h-full"
                                viewBox={`0 0 ${baseWHRef.current.w} ${baseWHRef.current.h}`}
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                {pageObjs.filter((o) => o.type !== 'image').map((o) => renderObjSvg(o, false))}
                                {draft ? renderObjSvg(draft, true) : null}
                                {/* selection outline */}
                                {selected && selected.type !== 'image' && (
                                  selected.type === 'line' || selected.type === 'ink' ? (
                                    <rect
                                      x={(selected.type === 'line' ? Math.min(selected.x, selected.x2 ?? selected.x) : Math.min(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.x))) * baseWHRef.current.w - 3}
                                      y={(selected.type === 'line' ? Math.min(selected.y, selected.y2 ?? selected.y) : Math.min(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.y))) * baseWHRef.current.h - 3}
                                      width={Math.max(6, (selected.type === 'line' ? Math.abs((selected.x2 ?? selected.x) - selected.x) : Math.max(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.x)) - Math.min(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.x)))) * baseWHRef.current.w + 6}
                                      height={Math.max(6, (selected.type === 'line' ? Math.abs((selected.y2 ?? selected.y) - selected.y) : Math.max(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.y)) - Math.min(...(selected.points ?? [{ x: selected.x, y: selected.y }]).map((p) => p.y)))) * baseWHRef.current.h + 6}
                                      fill="none"
                                      stroke="#7c3aed"
                                      strokeWidth={1.5}
                                      strokeDasharray="4 3"
                                    />
                                  ) : (
                                    <rect
                                      x={selected.x * baseWHRef.current.w - 3}
                                      y={selected.y * baseWHRef.current.h - 3}
                                      width={Math.max(8, (selected.w ?? (selected.type === 'text' ? (selected.text ?? '').split('\n').reduce((m, l) => Math.max(m, l.length), 0) * (selected.size ?? 14) * 0.55 : 0)) * baseWHRef.current.w) + 6}
                                      height={Math.max(8, (selected.h ?? (selected.type === 'text' ? (selected.text ?? '').split('\n').length * (selected.size ?? 14) * 1.3 : 0)) * baseWHRef.current.h) + 6}
                                      fill="none"
                                      stroke="#7c3aed"
                                      strokeWidth={1.5}
                                      strokeDasharray="4 3"
                                    />
                                  )
                                )}
                                {/* resize handle */}
                                {selected && selected.type !== 'image' && selected.type !== 'line' && selected.type !== 'ink' && (
                                  <rect
                                    x={selected.x * baseWHRef.current.w + Math.max(8, (selected.w ?? (selected.type === 'text' ? (selected.text ?? '').split('\n').reduce((m, l) => Math.max(m, l.length), 0) * (selected.size ?? 14) * 0.55 : 0)) * baseWHRef.current.w) - 1}
                                    y={selected.y * baseWHRef.current.h + Math.max(8, (selected.h ?? (selected.type === 'text' ? (selected.text ?? '').split('\n').length * (selected.size ?? 14) * 1.3 : 0)) * baseWHRef.current.h) - 1}
                                    width={12}
                                    height={12}
                                    fill="#7c3aed"
                                    stroke="#ffffff"
                                    strokeWidth={1.5}
                                    style={{ cursor: 'nwse-resize' }}
                                    onPointerDown={(ev) => {
                                      ev.stopPropagation();
                                      (overlayRef.current as HTMLDivElement)?.setPointerCapture?.(ev.pointerId);
                                      dragStateRef.current = { kind: 'resize', startX: selected.x * baseWHRef.current.w + Math.max(8, (selected.w ?? 0) * baseWHRef.current.w), startY: selected.y * baseWHRef.current.h + Math.max(8, (selected.h ?? 0) * baseWHRef.current.h), orig: selected };
                                    }}
                                  />
                                )}
                              </svg>
                              {/* Images render as DOM elements so dataURLs display natively */}
                              {pageObjs.filter((o) => o.type === 'image').map((o) => (
                                <img
                                  key={o.id}
                                  src={o.imageSrc}
                                  alt="Placed image"
                                  draggable={false}
                                  className={'absolute pointer-events-none ' + (selectedId === o.id ? 'outline outline-2 outline-dashed outline-[#7c3aed]' : '')}
                                  style={{
                                    left: `${o.x * 100}%`,
                                    top: `${o.y * 100}%`,
                                    width: `${(o.w ?? 0) * 100}%`,
                                    height: `${(o.h ?? 0) * 100}%`,
                                  }}
                                />
                              ))}
                              {/* Inline text editor */}
                              {editingTextId && (() => {
                                const te = (objectsByPage[currentPage] ?? []).find((o) => o.id === editingTextId);
                                if (!te) return null;
                                return (
                                  <textarea
                                    ref={textareaRef}
                                    value={editingTextValue}
                                    onChange={(ev) => setEditingTextValue(ev.target.value)}
                                    onBlur={commitTextEdit}
                                    onKeyDown={(ev) => {
                                      if (ev.key === 'Enter' && !ev.shiftKey) {
                                        ev.preventDefault();
                                        commitTextEdit();
                                      }
                                      if (ev.key === 'Escape') {
                                        ev.preventDefault();
                                        setEditingTextId(null);
                                      }
                                    }}
                                    className="absolute z-10 bg-white border-2 border-[#7c3aed] text-slate-900 resize-none overflow-hidden outline-none"
                                    style={{
                                      left: `${te.x * 100}%`,
                                      top: `${te.y * 100}%`,
                                      fontSize: `${(te.size ?? 14) * pxPerPt}px`,
                                      lineHeight: 1.25,
                                      fontFamily: 'Helvetica, Arial, sans-serif',
                                      fontWeight: te.strokeW === 999 ? 700 : 400,
                                      minWidth: '120px',
                                      width: `${Math.max(120, (te.text?.length ?? editingTextValue.length) * (te.size ?? 14) * 0.58 * pxPerPt)}px`,
                                      height: `${Math.max((te.size ?? 14) * 1.5 * pxPerPt, (editingTextValue.split('\n').length + 1) * (te.size ?? 14) * 1.25 * pxPerPt)}px`,
                                      padding: 0,
                                    }}
                                    aria-label="Edit text content"
                                  />
                                );
                              })()}
                            </div>
                            {/* active tool hint chip */}
                            {activeTool !== 'select' && (
                              <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1.5 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-1 shadow">
                                {(() => {
                                  const meta = TOOL_META.find((t) => t.id === activeTool);
                                  return meta ? `${meta.label}: ${meta.hint}` : '';
                                })()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ── Tools grid ── */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">Tools</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {TOOL_META.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => { setActiveTool(t.id); if (t.id !== 'select') setSelectedId(null); }}
                                aria-pressed={activeTool === t.id}
                                title={t.hint}
                                className={'flex flex-col items-center gap-1 px-1 py-2 rounded-lg border text-[10px] font-semibold transition-colors ' + (activeTool === t.id ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted/50')}
                              >
                                <t.icon className="h-4 w-4" />
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* ── Style / properties ── */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-2">
                            {selected ? 'Selected object' : 'Style for new objects'}
                          </p>
                          {/* Color swatches */}
                          <div className="flex flex-wrap gap-1.5 mb-2.5">
                            {COLOR_PRESETS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => restyleSelected({ color: c })}
                                className={'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ' + (style.color === c ? 'border-primary ring-2 ring-primary/30' : 'border-border')}
                                style={{ backgroundColor: c }}
                                aria-label={`Color ${c}`}
                                title={c}
                              />
                            ))}
                            <label className="h-7 w-7 rounded-full border-2 border-border overflow-hidden relative cursor-pointer" title="Custom color">
                              <input
                                type="color"
                                value={style.color}
                                onChange={(e) => restyleSelected({ color: e.target.value })}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                aria-label="Custom color"
                              />
                              <span className="absolute inset-0 bg-gradient-to-br from-rose-400 via-amber-300 to-teal-400 pointer-events-none" />
                            </label>
                          </div>
                          {/* Stroke width (shapes + pen) */}
                          {(activeTool === 'rect' || activeTool === 'ellipse' || activeTool === 'line' || activeTool === 'ink' || selected?.type === 'rect' || selected?.type === 'ellipse' || selected?.type === 'line' || selected?.type === 'ink') && (
                            <div className="flex items-center gap-2 mb-2.5">
                              <span className="text-[11px] font-semibold text-muted-foreground shrink-0 w-16">Stroke</span>
                              <input
                                type="range"
                                min={1}
                                max={16}
                                step={1}
                                value={selected?.strokeW ?? style.strokeW}
                                onChange={(e) => restyleSelected({ strokeW: Number(e.target.value) })}
                                className="flex-1 accent-[var(--color-primary, #7c3aed)]"
                                aria-label="Stroke width in points"
                              />
                              <span className="text-xs font-bold tabular-nums w-8 text-right">{selected?.strokeW ?? style.strokeW}pt</span>
                            </div>
                          )}
                          {/* Font size (text) */}
                          {(activeTool === 'text' || selected?.type === 'text') && (
                            <div className="flex items-center gap-2 mb-2.5">
                              <span className="text-[11px] font-semibold text-muted-foreground shrink-0 w-16">Font size</span>
                              <input
                                type="range"
                                min={6}
                                max={72}
                                step={1}
                                value={selected?.size ?? style.size}
                                onChange={(e) => restyleSelected({ size: Number(e.target.value) })}
                                className="flex-1 accent-[var(--color-primary, #7c3aed)]"
                                aria-label="Font size in points"
                              />
                              <span className="text-xs font-bold tabular-nums w-8 text-right">{selected?.size ?? style.size}pt</span>
                            </div>
                          )}
                          {/* Highlight opacity */}
                          {(activeTool === 'highlight' || selected?.type === 'highlight') && (
                            <div className="flex items-center gap-2 mb-2.5">
                              <span className="text-[11px] font-semibold text-muted-foreground shrink-0 w-16">Opacity</span>
                              <input
                                type="range"
                                min={10}
                                max={90}
                                step={5}
                                value={Math.round((selected?.opacity ?? style.opacity) * 100)}
                                onChange={(e) => restyleSelected({ opacity: Number(e.target.value) / 100 })}
                                className="flex-1 accent-[var(--color-primary, #7c3aed)]"
                                aria-label="Highlight opacity"
                              />
                              <span className="text-xs font-bold tabular-nums w-8 text-right">{Math.round((selected?.opacity ?? style.opacity) * 100)}%</span>
                            </div>
                          )}
                          {/* Selected-object actions */}
                          {selected && (
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {selected.type === 'text' && (
                                <button
                                  type="button"
                                  onClick={() => startTextEdit(selected)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary/5 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors"
                                >
                                  <TypeIcon className="h-3.5 w-3.5" /> Edit text
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={duplicateSelected}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted/50 transition-colors"
                              >
                                <Copy className="h-3.5 w-3.5" /> Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={deleteSelected}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </div>
                          )}
                        </div>

                        {/* ── Undo / Redo ── */}
                        <div className="border-b border-border/70 py-3 px-3 -mx-1">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={undo}
                              disabled={!historyMeta.canUndo}
                              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors text-xs font-semibold"
                              aria-label="Undo last change"
                              title="Undo (Ctrl+Z)"
                            >
                              <Undo2 className="h-4 w-4" /> Undo
                            </button>
                            <button
                              type="button"
                              onClick={redo}
                              disabled={!historyMeta.canRedo}
                              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors text-xs font-semibold"
                              aria-label="Redo last change"
                              title="Redo (Ctrl+Shift+Z)"
                            >
                              <Redo2 className="h-4 w-4" /> Redo
                            </button>
                          </div>
                          <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                            {totalObjects} edit{totalObjects === 1 ? '' : 's'} on this document · every step is undoable
                          </p>
                        </div>

                        {/* ── Quick tips ── */}
                        <div className="py-3 px-3 -mx-1">
                          <ul className="text-[11px] text-muted-foreground leading-relaxed space-y-1">
                            <li><strong className="text-foreground">Double-click</strong> text to edit it again</li>
                            <li><strong className="text-foreground">Delete key</strong> removes the selected object</li>
                            <li><strong className="text-foreground">Zoom</strong> with the buttons below for fine placement</li>
                          </ul>
                        </div>
                      </div>
                    }
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || totalObjects === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Your edits are drawn onto the original PDF. Nothing is re-compressed.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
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
                    Tools
                  </button>
                </>
              )}
          </div>
        </section>

        {!pdfFile && (<>
          <ToolDemoImage
          src="/images/pdf-tools/pdf-edit.webp"
          alt="Free online PDF editor illustration showing text, highlight, and shape tools working on a document page"
          ariaLabel="pdf-edit illustration"
          eager={false}
          />
        <FeatureList title='The Best Free PDF Editor' sub='Nine tools, full undo and redo, page-by-page control. No signup, no watermark, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />
        <HowItWorksSteps title='Edit a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
        <UseCaseList title='Edit PDFs for Every Job' sub='Forms, contracts, brands, homework, and corrections — one editor covers them all.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />

        {/* ═══════════════════════════════════════════════════════════════════
            COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to editing PDFs online">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Edit: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about editing PDFs in your browser — the nine tools, how whiteout works, what undo remembers, and why the saved file stays clean.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is an Online PDF Editor?</h3>
                <p>
                  An <strong>online PDF editor</strong> is a tool that lets you put new content onto a PDF — text, images, shapes, highlights, and corrections — without installing software. You upload nothing: the file opens in your browser, you draw and type on the pages, and the tool saves a new PDF with your changes drawn on top of the original pages.
                </p>
                <p>
                  This editor gives you nine tools in one workspace: a select tool for moving and resizing, a text tool, an image tool, rectangles, ellipses, lines, a freehand pen, highlight boxes, and whiteout boxes. Every change is undoable, every page is editable, and the saved file stays clean — no watermarks, no recompression of your original pages.
                </p>

                <h3>Why Use Our Free PDF Editor?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Nine tools, one screen.</strong> Text, images, rectangles, ellipses, lines, pen, highlight, whiteout, and select — the jobs people actually do, without hunting through menus.
                  </li>
                  <li>
                    <strong>Full undo and redo.</strong> Every add, move, resize, restyle, and delete is recorded. Ctrl+Z steps back, Ctrl+Shift+Z steps forward — dozens of steps deep.
                  </li>
                  <li>
                    <strong>Page-by-page control.</strong> The filmstrip shows every page with a badge counting the edits on it. Switch pages freely; your objects stay exactly where you drew them.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install, no account, no upload. pdf-lib and pdf.js do all the work inside your browser.
                  </li>
                  <li>
                    <strong>Clean output.</strong> Your original pages are never re-rendered or recompressed. The additions are drawn on top as crisp vector shapes and text, and the file has no watermark.
                  </li>
                </ul>

                <h3>How the Editor Works: A Simple Explanation</h3>
                <p>
                  The editor uses two libraries together. <strong>pdf.js</strong> draws the current page onto the screen so you can see exactly where everything sits. <strong>pdf-lib</strong> does the saving: it takes the original PDF and, for every object you placed, draws it onto the real page with real PDF drawing commands — text with the Helvetica font, images embedded at their placed size, shapes as vector outlines, highlights as translucent rectangles.
                </p>
                <p>
                  Because the objects you draw are stored separately until you save, nothing is permanent while you work. Move a box ten times, undo six steps, delete the rest — the original PDF is untouched the whole time. Only when you click Save PDF does the tool write your final objects into a new file.
                </p>

                <h3>Step-by-Step: Editing a PDF</h3>
                <p>Follow these four steps for a typical edit:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone, drag a file in, or paste from clipboard. The first page appears with the filmstrip above it.
                  </li>
                  <li>
                    <strong>Pick a tool and place an object.</strong> For example, click Text, then click on the page where the text should go, and type. Click Rect, then drag a box. Every tool shows a hint chip on the page so you always know what a click will do.
                  </li>
                  <li>
                    <strong>Adjust and fix.</strong> Use the Select tool to click any object — drag to move, pull the corner handle to resize, change the color, stroke width, or font size in the panel. Double-click text to retype it. Made a mistake? Undo, or press Delete on the selected object.
                  </li>
                  <li>
                    <strong>Save and download.</strong> Click Save PDF. The tool draws every object onto the real pages and offers the finished file. Download it and open it in any viewer to confirm.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Editing</h3>
                <p>Here are three real jobs the editor handles:</p>
                <ul>
                  <li>
                    <strong>Fixing a wrong date on a form.</strong> A renter spots last month&apos;s date on a rental form. They whiteout the old date, click the text tool, type the correct one in the same spot, and save. Thirty seconds, no design software.
                  </li>
                  <li>
                    <strong>Reviewing a contract.</strong> A consultant highlights the payment clause, boxes the deadline with an ellipse, and types &quot;please confirm before signing&quot; next to it. The marked-up file goes back to the client the same hour.
                  </li>
                  <li>
                    <strong>Branding a handout.</strong> A tutor places the academy logo on the cover page of a worksheet, resizes it to fit the top corner, and saves. Every future handout starts from the branded copy.
                  </li>
                </ul>

                <h3>Who Uses a PDF Editor? Roles and Jobs</h3>
                <p>Many people need to mark or fix a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers.</strong> Filling missing fields, correcting dates, and stamping approval notes on invoices and forms.
                  </li>
                  <li>
                    <strong>Teachers and students.</strong> Marking up essays, highlighting key passages, and adding comments in the margin.
                  </li>
                  <li>
                    <strong>Lawyers and paralegals.</strong> Marking up contracts, redlining clauses with shapes, and flagging dates before signing.
                  </li>
                  <li>
                    <strong>Small businesses.</strong> Adding logos, stamps, and corrections to quotes, delivery notes, and certificates.
                  </li>
                  <li>
                    <strong>Freelancers.</strong> Annotating design proofs and briefs for clients without needing a desktop suite.
                  </li>
                </ul>

                <h3>PDF Editing Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about editing PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Object</strong></dt>
                    <dd>Anything you place on a page with a tool — a text box, an image, a shape, a pen stroke, a highlight, or a whiteout. Objects stay editable until you save.</dd>
                  </div>
                  <div>
                    <dt><strong>Whiteout</strong></dt>
                    <dd>A solid white box that covers whatever is under it. The standard trick for hiding a wrong label or number before typing the correction next to it.</dd>
                  </div>
                  <div>
                    <dt><strong>Highlight</strong></dt>
                    <dd>A translucent colored rectangle laid over text so it stands out — the digital version of a marker pen.</dd>
                  </div>
                  <div>
                    <dt><strong>Undo / Redo</strong></dt>
                    <dd>Stepping backwards and forwards through your changes. Undo takes back the last committed step; Redo brings it back.</dd>
                  </div>
                  <div>
                    <dt><strong>Filmstrip</strong></dt>
                    <dd>The row of small page previews above the canvas. Click a page to edit it; the badge shows how many objects sit on that page.</dd>
                  </div>
                  <div>
                    <dt><strong>Vector drawing</strong></dt>
                    <dd>Shapes stored as math instead of dots. Your rectangles, ellipses, and text are saved as vectors, so they print sharp at any size.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your edits will look professional:</p>
                <ul>
                  <li>
                    <strong>Zoom in before fine placement.</strong> Use the zoom buttons to work at 150–200% when placing small text or tight boxes, then zoom back out to check the whole page.
                  </li>
                  <li>
                    <strong>Match the font size to the document.</strong> Body text in most PDFs is 10–12 pt. Start at 12 pt when typing over forms so the replacement blends in, and use the slider to fine-tune.
                  </li>
                  <li>
                    <strong>Use whiteout before replacing text.</strong> Type the correction, then slide a whiteout box under the old text — order matters, so whiteout first and place text after for a clean look.
                  </li>
                  <li>
                    <strong>Duplicate instead of redrawing.</strong> Placing the same logo or checkbox on many pages? Duplicate the object and switch pages, or place it once per page — the filmstrip keeps count for you.
                  </li>
                  <li>
                    <strong>Check the saved file in another viewer.</strong> Open the download in a different PDF app before you send it. What you see in the editor is a faithful preview, but a final look catches any last placement tweak.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most edit frustrations:</p>
                <ul>
                  <li>
                    <strong>Expecting to retype original text.</strong> Text that is already inside the PDF cannot be retyped by free editors. Cover it with whiteout and add a fresh text box — the result looks the same and stays editable until you save.
                  </li>
                  <li>
                    <strong>Placing objects on the wrong page.</strong> Check the page number next to the filmstrip before you click. Objects always land on the page you are viewing; the badge on each thumbnail shows where your edits live.
                  </li>
                  <li>
                    <strong>Using whiteout for secret content.</strong> A white box hides content visually. For information that must be truly removed from the file — contracts, IDs, medical data — use the PDF Redact tool, which deletes the content underneath.
                  </li>
                  <li>
                    <strong>Forgetting to save.</strong> Edits live in the browser only. If you close the tab before clicking Save PDF, your changes are gone. Save first, then keep the downloaded file.
                  </li>
                </ul>

                <h3>PDF Edit vs the Other Editing Tools</h3>
                <p>
                  The <strong>PDF Edit</strong> tool is the all-in-one workbench — text, images, shapes, highlights, whiteout, and pen in a single screen with undo and redo. Use it when a job needs more than one kind of mark.
                </p>
                <p>
                  Single-purpose tools go deeper on one job: <strong>Add Text</strong> and <strong>Add Image</strong> place one object type with extra placement controls, <strong>PDF Annotate</strong> focuses on review marks, and <strong>PDF Redact</strong> permanently removes hidden content. And when you only need to read, the <strong>PDF Reader</strong> gives you a comfortable book-style reading experience. All of them are free and run fully in your browser.
                </p>

                <h3>Ready to Edit Your PDF?</h3>
                <p>
                  You now know what the editor does, how the nine tools work, and how undo keeps every step safe. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, pick a tool, and make your first edit. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF editor above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        <RelatedPdfTools currentHref="/pdf-edit/" />
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Edit Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Nine tools, full undo and redo, clean output. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Pencil className="h-4 w-4" /> Start Editing
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text</a>{' · '}
              <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
              <a href="/pdf-reader/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Reader</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
