'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import { toast } from 'sonner';
import {
  ClipboardList,
  Type,
  CheckSquare,
  ChevronDown,
  CircleDot,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Undo2,
  Trash2,
  X,
  Download,
  CheckCircle2,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Settings2,
  Shield,
  MousePointerClick,
  FileDown,
  FileText,
  Layers,
  Globe,
  Briefcase,
  ListOrdered,
} from '@/components/shared/sprite-icons';
import type { LucideIcon } from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: MousePointerClick, title: 'Draw Fields Anywhere', desc: 'Pick a field type, then drag on the page preview to draw the box exactly where the field belongs. Works page by page, just like Acrobat\'s form builder.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: CheckSquare, title: 'Real Fillable Fields', desc: 'Text boxes, checkboxes, dropdowns, and radio groups are saved as real AcroForm fields — not flat drawings — so any PDF reader can fill them and save the answers.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Name and Tune Each Field', desc: 'Every field gets a unique auto name you can rename. Text fields can be multiline, dropdowns get one choice per line, and radio boxes join a shared group.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js renders the preview and pdf-lib writes the fields — all inside your browser. No uploads, no tracking, no copies.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Job Application Templates', desc: 'Turn a plain application PDF into a form candidates can type into — name, address, work history, and signature date fields.' },
  { icon: FileText, name: 'Intake & Consent Forms', desc: 'Add text boxes and tick boxes to intake sheets, consent slips, and waiver PDFs so clients can fill them on any device.' },
  { icon: ClipboardList, name: 'Checklists & Surveys', desc: 'Draw checkboxes for task lists and radio groups for multiple-choice survey questions, then share the fillable file.' },
  { icon: Layers, name: 'Contract Templates', desc: 'Prepare contracts with party name fields, date fields, and dropdowns for payment terms — reusable for every new client.' },
  { icon: Globe, name: 'Team Templates', desc: 'Build one master form, save it, and let teammates fill their own copies in Adobe Reader without printing or scanning.' },
  { icon: CheckSquare, name: 'School & Admin Paperwork', desc: 'Convert permission slips, request forms, and administrative PDFs into fillable documents parents and staff can complete online.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF works — even one with no form at all. Your file never leaves your device.' },
  { icon: Type, title: '2. Draw Your Fields', desc: 'Pick text field, checkbox, dropdown, or radio group. Drag on the page preview to place each field, rename it, and set its options in the fields list.' },
  { icon: FileDown, title: '3. Create Form & Download', desc: 'Click "Create Form & Save". The fields are written into the PDF as real fillable form fields. Download and share the form — anyone can now fill it.' },
];

const FAQ_ITEMS = [
  { q: 'What is a fillable PDF form?', a: 'A fillable PDF form has real form fields inside it — text boxes you can type in, checkboxes you can tick, dropdowns you can pick from, and radio buttons. The fields live inside the file itself, so anyone can open the PDF in a reader, click a field, and fill it in.' },
  { q: 'Will the form work in Adobe Reader and other PDF apps?', a: 'Yes. The tool creates standard AcroForm fields — the same kind Adobe Acrobat creates. They work in Adobe Acrobat Reader, Preview on Mac, Chrome and Edge viewers, Foxit, and mobile PDF apps. Anyone can fill the form and save a filled copy.' },
  { q: 'Is my file uploaded to a server?', a: 'No. Your PDF never leaves your device. All rendering and form creation happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How do I place a field on the page?', a: 'Pick a field type in the right panel, then press and drag on the page preview to draw the box where the field should go. The field appears as a dashed overlay with its name. Rename it, tune it, or delete it in the fields list below.' },
  { q: 'How is this different from the Form Filler tool?', a: 'The Form Filler fills fields that already exist in a PDF. The Form Maker (this tool) creates new fields on a PDF that has none — it prepares a form. A common workflow: build the form here first, then use the Form Filler later to fill it with real answers.' },
  { q: 'Can I add dropdowns and radio buttons?', a: 'Yes. For a dropdown, draw the box and then type one choice per line in the fields list — the lines become the dropdown options. For a radio group, draw one small box per choice; boxes with the same group name work together, so picking one choice clears the others.' },
  { q: 'How do radio groups work?', a: 'A radio group is one question with several boxes. Give the group a name, then draw one box per choice on the page. Every box drawn while that group name is selected joins the group and gets a value like Choice 1, Choice 2, and so on. In the filled PDF, only one box in the group can be selected at a time.' },
  { q: 'Can I edit or remove a field after placing it?', a: 'Yes. Every placed field is listed in the right panel with its name, type, and page number. Click a row to highlight it on the preview, type a new name to rename it, set options for dropdowns, or press the X to delete it. "Clear page" removes every field on the page you are viewing; "Clear all" removes everything.' },
];

// ─── Types & constants ───────────────────────────────────────────────────────

type FieldType = 'text' | 'checkbox' | 'dropdown' | 'radio' | 'listbox' | 'button';

type FieldBox = {
  id: number;
  page: number; // 1-based
  type: FieldType;
  /** PDF points, origin bottom-left (Y already flipped from screen space). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Field name. For radio boxes this is the shared GROUP name. */
  name: string;
  /** Radio button option value inside its group ("Choice 1", ...). */
  value: string;
  /** Text fields only. */
  multiline: boolean;
  /** Dropdown and list box options, one per line. */
  options: string[];
  // PDFCraft parity extras (form_add_field / form_set_props):
  /** Tooltip (/TU) shown by PDF readers on hover. */
  tooltip?: string;
  /** Required flag (must have a value when the form is submitted). */
  required?: boolean;
  /** Read-only flag (readers will not let users change the value). */
  readOnly?: boolean;
  /** Text fields: maximum number of characters (0/empty = no limit). */
  maxLength?: number;
  /** Text fields: text written into the field up front. */
  defaultValue?: string;
  /** Text fields: fixed font size in points (empty = auto). */
  fontSize?: number;
  /** Text fields: text alignment inside the box. */
  align?: 'left' | 'center' | 'right';
  /** Dropdowns: users may type their own value (combo with /Edit). */
  editable?: boolean;
  /** List boxes: users may pick several options. */
  multiSelect?: boolean;
  /** Checkboxes: ticked when the form is created. */
  defaultChecked?: boolean;
  /** Push buttons: label drawn on the button. */
  caption?: string;
};

type PdfRect = { x: number; y: number; width: number; height: number };

/** Rects smaller than 8x8 points are treated as accidental clicks. */
const MIN_FIELD_PTS = 8;

const FIELD_TYPES: FieldType[] = ['text', 'checkbox', 'dropdown', 'radio', 'listbox', 'button'];

const FIELD_META: Record<FieldType, { label: string; prefix: string; icon: LucideIcon; hint: string; borderCls: string; chipCls: string; dragCls: string }> = {
  text: { label: 'Text field', prefix: 'TextField', icon: Type, hint: 'Drag on the page to draw a text box people can type in. Font size adjusts automatically.', borderCls: 'border-sky-500', chipCls: 'bg-sky-600', dragCls: 'bg-sky-400/20' },
  checkbox: { label: 'Checkbox', prefix: 'Checkbox', icon: CheckSquare, hint: 'Drag to draw a tick box. People click it later in their PDF reader to check or uncheck it.', borderCls: 'border-emerald-500', chipCls: 'bg-emerald-600', dragCls: 'bg-emerald-400/20' },
  dropdown: { label: 'Dropdown', prefix: 'Dropdown', icon: ChevronDown, hint: 'Drag to draw the dropdown box, then type its choices one per line in the Fields list.', borderCls: 'border-amber-500', chipCls: 'bg-amber-600', dragCls: 'bg-amber-400/20' },
  radio: { label: 'Radio group', prefix: 'RadioGroup', icon: CircleDot, hint: 'Draw one box per choice. Boxes with the same group name work together — pick one.', borderCls: 'border-violet-500', chipCls: 'bg-violet-600', dragCls: 'bg-violet-400/20' },
  listbox: { label: 'List box', prefix: 'ListBox', icon: ListOrdered, hint: 'Drag to draw the list box, then type its choices one per line in the Fields list. Users can pick one or several.', borderCls: 'border-teal-500', chipCls: 'bg-teal-600', dragCls: 'bg-teal-400/20' },
  button: { label: 'Push button', prefix: 'Button', icon: MousePointerClick, hint: 'Drag to draw a push button, then type its label in the Fields list.', borderCls: 'border-rose-500', chipCls: 'bg-rose-600', dragCls: 'bg-rose-400/20' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clampv(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(m[0], 16) / 255,
    g: parseInt(m[1], 16) / 255,
    b: parseInt(m[2], 16) / 255,
  };
}

/** Next free auto name for a field type, e.g. "TextField3". */
function suggestName(type: FieldType, all: FieldBox[]): string {
  const prefix = FIELD_META[type].prefix;
  let max = 0;
  for (const f of all) {
    if (f.type !== type) continue;
    const m = f.name.match(new RegExp('^' + prefix + '(\\d+)$'));
    if (m) max = Math.max(max, parseInt(m[1], 10) || 0);
  }
  return `${prefix}${max + 1}`;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfFormMakerClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [isRendering, setIsRendering] = useState(false);
  const [fitTick, setFitTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Fields + editor state
  const [fields, setFields] = useState<FieldBox[]>([]);
  const [fieldType, setFieldType] = useState<FieldType>('text');
  const [radioGroupName, setRadioGroupName] = useState('RadioGroup1');
  const [borderColor, setBorderColor] = useState('#111827');
  const [fillColor, setFillColor] = useState('#F3F4F6');
  // Text field table (PDFCraft form_add_field_table): a grid of text fields.
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(2);
  const [tableRowGap, setTableRowGap] = useState(6);
  const [tableColGap, setTableColGap] = useState(6);
  const [tablePrefix, setTablePrefix] = useState('Field');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dragRect, setDragRect] = useState<PdfRect | null>(null);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageVpRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const renderScaleRef = useRef<number>(0);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const draftStartRef = useRef<{ x: number; y: number } | null>(null);
  const idRef = useRef(0);

  const originalFile = files[0] ?? null;
  const activeMeta = FIELD_META[fieldType];
  const pageFields = useMemo(() => fields.filter((f) => f.page === pageNum), [fields, pageNum]);
  const pagesWithFields = useMemo(() => new Set(fields.map((f) => f.page)).size, [fields]);
  const sortedFields = useMemo(() => [...fields].sort((a, b) => a.page - b.page || a.id - b.id), [fields]);
  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of fields) {
      const n = f.name.trim();
      if (!n) continue;
      counts.set(n, (counts.get(n) ?? 0) + 1);
    }
    return Array.from(counts.entries()).filter(([, c]) => c > 1).map(([n]) => n);
  }, [fields]);
  const hasUnnamed = useMemo(() => fields.some((f) => !f.name.trim()), [fields]);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (files.length === 0 || hasResult) closeSettingsNow();
  }, [files.length, hasResult, closeSettingsNow]);

  // ─── Upload ────────────────────────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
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
    setFields([]);
    setSelectedId(null);
    setRadioGroupName('RadioGroup1');
    setDragRect(null);
    draftStartRef.current = null;
    setPageNum(1);
    setNumPages(0);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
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

  // ─── Page navigation ───────────────────────────────────────────────────────
  const goToPage = useCallback((n: number) => {
    if (!numPages) return;
    setDragRect(null);
    draftStartRef.current = null;
    setPageNum(Math.min(Math.max(1, n), numPages));
  }, [numPages]);

  // ─── Render the current page with pdfjs ────────────────────────────────────
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    (async () => {
      setIsRendering(true);
      try {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const buf = await originalFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        setNumPages(pdf.numPages);
        const pageToRender = Math.max(1, Math.min(pageNum, pdf.numPages));
        const page = await pdf.getPage(pageToRender);
        const vp1 = page.getViewport({ scale: 1 });
        pageVpRef.current = { width: vp1.width, height: vp1.height };
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const scale = Math.min(3, Math.max(0.5, (cssW * dpr) / Math.max(1, vp1.width)));
        renderScaleRef.current = scale;
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        canvas.style.width = `${Math.round(vp.width / dpr)}px`;
        canvas.style.height = `${Math.round(vp.height / dpr)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) {
          try { await loadingTask.destroy(); } catch { /* ignore */ }
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        try { await page.cleanup(); await pdf.cleanup(); await loadingTask.destroy(); } catch { /* ignore */ }
      } catch {
        // Preview errors are non-fatal — the user can still navigate pages.
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
    };
  }, [originalFile, pageNum, fitTick]);

  // Re-render on container resize (keeps fit-width correct)
  useEffect(() => {
    if (!originalFile) return;
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setFitTick((t) => t + 1);
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [originalFile]);

  // ─── Drag-to-draw on the page preview ──────────────────────────────────────
  const canvasPointFromEvent = useCallback((e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = renderScaleRef.current || 1;
    const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
    // Canvas pixels → PDF points, Y flipped (PDF origin is bottom-left).
    return { x: cx / scale, y: (canvas.height - cy) / scale };
  }, []);

  const handleDrawStart = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (isProcessing || isRendering || !originalFile) return;
    const p = canvasPointFromEvent(e);
    if (!p) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    draftStartRef.current = p;
    setDragRect({ x: p.x, y: p.y, width: 0, height: 0 });
  }, [canvasPointFromEvent, isProcessing, isRendering, originalFile]);

  const handleDrawMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftStartRef.current) return;
    const p = canvasPointFromEvent(e);
    if (!p) return;
    const s = draftStartRef.current;
    setDragRect({
      x: Math.min(s.x, p.x),
      y: Math.min(s.y, p.y),
      width: Math.abs(p.x - s.x),
      height: Math.abs(p.y - s.y),
    });
  }, [canvasPointFromEvent]);

  const handleDrawEnd = useCallback(() => {
    if (!draftStartRef.current) return;
    draftStartRef.current = null;
    const r = dragRect;
    setDragRect(null);
    if (!r || r.width < MIN_FIELD_PTS || r.height < MIN_FIELD_PTS) {
      toast.error('Drag a bigger box to place a field.');
      return;
    }
    const vp = pageVpRef.current;
    if (vp.width <= 0 || vp.height <= 0) return;
    const x = clampv(r.x, 0, vp.width);
    const y = clampv(r.y, 0, vp.height);
    const w = Math.min(r.width, vp.width - x);
    const h = Math.min(r.height, vp.height - y);
    const type = fieldType;

    let name: string;
    let value = '';
    if (type === 'radio') {
      name = radioGroupName.trim() || suggestName('radio', fields);
      value = `Choice ${fields.filter((f) => f.type === 'radio' && f.name === name).length + 1}`;
      if (!radioGroupName.trim()) setRadioGroupName(name);
    } else {
      name = suggestName(type, fields);
    }

    idRef.current += 1; // ids live in a ref — safe to mutate inside this handler
    const box: FieldBox = {
      id: idRef.current,
      page: pageNum,
      type,
      x,
      y,
      w,
      h,
      name,
      value,
      multiline: false,
      options: type === 'dropdown' ? ['Option 1', 'Option 2'] : [],
    };
    // PDFCraft parity (form_add_field): list boxes start with two sample choices,
    // push buttons get an empty label to type in the Fields list.
    if (type === 'listbox') box.options = ['Option 1', 'Option 2'];
    if (type === 'button') box.caption = '';
    setFields((prev) => [...prev, box]);
    setSelectedId(box.id);
    toast.success(type === 'dropdown' ? `${name} added — type its choices in the Fields list.` : `${name} added on page ${pageNum}.`);
  }, [dragRect, fieldType, fields, pageNum, radioGroupName]);

  // ─── Field list operations ─────────────────────────────────────────────────
  const updateField = useCallback((id: number, patch: Partial<FieldBox>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const renameField = useCallback((id: number, name: string) => {
    const target = fields.find((f) => f.id === id);
    if (!target) return;
    if (target.type === 'radio') {
      const old = target.name;
      setFields((prev) => prev.map((f) => (f.type === 'radio' && f.name === old ? { ...f, name } : f)));
      setRadioGroupName((cur) => (cur === old ? name : cur));
    } else {
      setFields((prev) => prev.map((f) => (f.id === id ? { ...f, name } : f)));
    }
  }, [fields]);

  const deleteField = useCallback((id: number) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  }, []);

  const undoLastField = useCallback(() => {
    let removedId: number | null = null;
    const next = [...fields];
    for (let i = next.length - 1; i >= 0; i -= 1) {
      if (next[i].page === pageNum) {
        removedId = next[i].id;
        next.splice(i, 1);
        break;
      }
    }
    if (removedId === null) return;
    setFields(next);
    setSelectedId((cur) => (cur === removedId ? null : cur));
  }, [fields, pageNum]);

  const clearPageFields = useCallback(() => {
    setFields((prev) => prev.filter((f) => f.page !== pageNum));
    setSelectedId(null);
  }, [pageNum]);

  const clearAllFields = useCallback(() => {
    setFields([]);
    setSelectedId(null);
  }, []);

  // ─── Text field table (PDFCraft form_add_field_table parity) ───────────────
  const addFieldTable = useCallback(() => {
    if (isRendering || numPages <= 0) {
      toast.error('Wait for the page preview, then add the table.');
      return;
    }
    const rows = Math.min(20, Math.max(1, Math.floor(tableRows) || 1));
    const cols = Math.min(10, Math.max(1, Math.floor(tableCols) || 1));
    const vp = pageVpRef.current;
    if (vp.width <= 0 || vp.height <= 0) {
      toast.error('The page preview is not ready yet.');
      return;
    }
    const rg = Math.max(0, Math.floor(tableRowGap) || 0);
    const cg = Math.max(0, Math.floor(tableColGap) || 0);
    const margin = 40;
    const cellW = Math.max(MIN_FIELD_PTS, (vp.width - 2 * margin - (cols - 1) * cg) / cols);
    const cellH = Math.max(MIN_FIELD_PTS, Math.min(24, (vp.height - 2 * margin - (rows - 1) * rg) / rows));
    // Field names are fully qualified — dots would create parent fields.
    let prefix = tablePrefix.trim().replace(/\./g, '') || 'Field';
    const taken = new Set(fields.map((f) => f.name.trim()));
    const baseName = prefix;
    let bump = 0;
    while (taken.has(`${prefix}_1_1`)) {
      bump += 1;
      prefix = `${baseName}${bump}`;
    }
    const boxes: FieldBox[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        idRef.current += 1;
        boxes.push({
          id: idRef.current,
          page: pageNum,
          type: 'text',
          x: margin + c * (cellW + cg),
          y: Math.max(0, vp.height - margin - cellH - r * (cellH + rg)),
          w: cellW,
          h: cellH,
          name: `${prefix}_${r + 1}_${c + 1}`,
          value: '',
          multiline: false,
          options: [],
        });
      }
    }
    setFields((prev) => [...prev, ...boxes]);
    setSelectedId(boxes[boxes.length - 1]?.id ?? null);
    toast.success(`${rows * cols} text fields added on page ${pageNum}. Rename them in the Fields list.`);
  }, [isRendering, numPages, tableRows, tableCols, tableRowGap, tableColGap, tablePrefix, fields, pageNum]);

  // ─── Build: write real form fields into the PDF with pdf-lib ───────────────
  const handleBuild = useCallback(async () => {
    if (!originalFile) return;
    if (fields.length === 0) {
      toast.error('Draw at least one field on the page first.');
      return;
    }
    if (hasUnnamed) {
      toast.error('Every field needs a name — type one in the Fields list.');
      return;
    }
    if (duplicateNames.length > 0) {
      toast.error(`Field names must be unique — "${duplicateNames[0]}" is already used.`);
      return;
    }
    const badDropdown = fields.find(
      (f) => f.type === 'dropdown' && f.options.map((o) => o.trim()).filter(Boolean).length === 0
    );
    if (badDropdown) {
      toast.error('Type one choice per line — these become the dropdown options.');
      return;
    }
    const badListbox = fields.find(
      (f) => f.type === 'listbox' && f.options.map((o) => o.trim()).filter(Boolean).length === 0
    );
    if (badListbox) {
      toast.error('Type one choice per line — these become the list box options.');
      return;
    }
    const seenValues = new Map<string, Set<string>>();
    for (const f of fields) {
      if (f.type !== 'radio') continue;
      let set = seenValues.get(f.name);
      if (!set) {
        set = new Set<string>();
        seenValues.set(f.name, set);
      }
      if (set.has(f.value)) {
        toast.error(`Radio group "${f.name}" has two buttons with the same value — delete one and draw it again.`);
        return;
      }
      set.add(f.value);
    }

    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, rgb, TextAlignment, PDFTextField, PDFCheckBox, PDFDropdown, PDFName, PDFString } = await import('pdf-lib');
      setProgress(15);
      const srcBytes = new Uint8Array(await originalFile.arrayBuffer());
      const doc = await PDFDocument.load(srcBytes.slice(), { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const form = doc.getForm();

      // If the PDF already has form fields, none of our names may collide.
      const loadExistingNames = (): Set<string> | null => {
        try {
          const set = new Set<string>();
          for (const pf of form.getFields()) {
            try { set.add(pf.getName()); } catch { /* ignore */ }
          }
          return set;
        } catch {
          return null;
        }
      };
      const existingNames = loadExistingNames();
      if (existingNames) {
        const clash = fields.find((f) => existingNames.has(f.name.trim()));
        if (clash) throw new Error(`This PDF already has a field named "${clash.name.trim()}". Rename your field and try again.`);
      }

      const pages = doc.getPages();
      const bCol = hexToRgb(borderColor);
      const fCol = hexToRgb(fillColor);
      const fieldRect = (f: FieldBox, pgW: number, pgH: number) => ({
        x: clampv(f.x, 0, Math.max(0, pgW - Math.max(1, f.w))),
        y: clampv(f.y, 0, Math.max(0, pgH - Math.max(1, f.h))),
        width: Math.max(1, f.w),
        height: Math.max(1, f.h),
        borderWidth: 1,
        borderColor: rgb(bCol.r, bCol.g, bCol.b),
        backgroundColor: rgb(fCol.r, fCol.g, fCol.b),
      });

      const radioGroups = new Map<string, import('pdf-lib').PDFRadioGroup>();
      const ordered = [...fields].sort((a, b) => a.page - b.page || a.id - b.id);
      for (let i = 0; i < ordered.length; i += 1) {
        const f = ordered[i];
        const pg = pages[clampv(f.page, 1, pages.length) - 1];
        const pgSize = pg.getSize();
        const rect = fieldRect(f, pgSize.width, pgSize.height);
        if (f.type === 'text') {
          const tf = form.createTextField(f.name.trim());
          if (f.multiline) tf.enableMultiline();
          tf.addToPage(pg, rect);
        } else if (f.type === 'checkbox') {
          form.createCheckBox(f.name.trim()).addToPage(pg, rect);
        } else if (f.type === 'dropdown') {
          const opts = Array.from(new Set(f.options.map((o) => o.trim()).filter(Boolean)));
          const dd = form.createDropdown(f.name.trim());
          dd.addOptions(opts);
          dd.addToPage(pg, rect);
          try { dd.select(opts[0]); } catch { /* leave unselected */ }
        } else if (f.type === 'listbox') {
          // PDFCraft parity (form_add_field type list): a list box with its choices.
          const opts = Array.from(new Set(f.options.map((o) => o.trim()).filter(Boolean)));
          const ol = form.createOptionList(f.name.trim());
          if (opts.length > 0) ol.addOptions(opts);
          ol.addToPage(pg, rect);
          if (f.multiSelect) ol.enableMultiselect();
        } else if (f.type === 'button') {
          // PDFCraft parity (form_add_field type button): a push button with a caption.
          const btn = form.createButton(f.name.trim());
          btn.addToPage(f.caption?.trim() ?? '', pg, rect);
        } else {
          let rg = radioGroups.get(f.name);
          if (!rg) {
            rg = form.createRadioGroup(f.name.trim());
            radioGroups.set(f.name, rg);
          }
          try {
            rg.addOptionToPage(f.value || 'Choice 1', pg, rect);
          } catch {
            // Duplicate option value or reader quirk — skip this button honestly.
          }
        }
        setProgress(15 + Math.round(((i + 1) / ordered.length) * 70));
      }

      // PDFCraft parity (form_set_props): tooltip (/TU), required and read-only on
      // every field, plus per-type options (default text, max length, font size,
      // alignment, default checked, editable combo).
      const findField = (name: string): import('pdf-lib').PDFField | undefined => {
        try {
          return form.getFields().find((pf) => {
            try { return pf.getName() === name; } catch { return false; }
          });
        } catch {
          return undefined;
        }
      };
      const propDone = new Set<string>();
      for (const fb of ordered) {
        const key = fb.name.trim();
        if (!key || propDone.has(key)) continue;
        propDone.add(key);
        const pf = findField(key);
        if (!pf) continue;
        try { if (fb.required) pf.enableRequired(); } catch { /* flag not written */ }
        try { if (fb.readOnly) pf.enableReadOnly(); } catch { /* flag not written */ }
        try {
          if (fb.tooltip && fb.tooltip.trim()) pf.acroField.dict.set(PDFName.of('TU'), PDFString.of(fb.tooltip.trim()));
        } catch { /* tooltip not written */ }
        if (pf instanceof PDFTextField) {
          try { if (fb.maxLength && fb.maxLength > 0) pf.setMaxLength(Math.floor(fb.maxLength)); } catch { /* no limit written */ }
          try { if (fb.defaultValue) pf.setText(fb.defaultValue); } catch { /* default text not written */ }
          try { if (fb.fontSize && fb.fontSize > 0) pf.setFontSize(fb.fontSize); } catch { /* auto size kept */ }
          try {
            if (fb.align === 'center') pf.setAlignment(TextAlignment.Center);
            else if (fb.align === 'right') pf.setAlignment(TextAlignment.Right);
            else if (fb.align === 'left') pf.setAlignment(TextAlignment.Left);
          } catch { /* default alignment kept */ }
        }
        if (pf instanceof PDFCheckBox) {
          try { if (fb.defaultChecked) pf.check(); } catch { /* left unticked */ }
        }
        if (pf instanceof PDFDropdown) {
          try { if (fb.editable) pf.enableEditing(); } catch { /* stays a closed list */ }
        }
      }

      setProgress(90);
      const out = await doc.save({ useObjectStreams: true });
      setProgress(98);
      setResultBytes(new Uint8Array(out));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-form.pdf');
      setResultSize(out.length);
      setHasResult(true);
      toast.success('Form created — your download is ready.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong while creating the form. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, fields, hasUnnamed, duplicateNames, borderColor, fillColor, closeSettingsNow]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'form.pdf';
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
    setNumPages(0);
    setPageNum(1);
    setFields([]);
    setSelectedId(null);
    setRadioGroupName('RadioGroup1');
    setDragRect(null);
    draftStartRef.current = null;
    setError(null);
    setIsProcessing(false);
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || numPages <= 0 || fields.length === 0;

  // Per-field property rows shared by every field type (PDFCraft form_set_props):
  // required, read-only and tooltip (/TU).
  const flagControls = (fb: FieldBox): React.ReactNode => (
    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-3 flex-wrap text-[11px] text-muted-foreground">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={!!fb.required}
            onChange={(e) => updateField(fb.id, { required: e.target.checked })}
            className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
          />
          Required
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={!!fb.readOnly}
            onChange={(e) => updateField(fb.id, { readOnly: e.target.checked })}
            className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
          />
          Read-only
        </label>
      </div>
      <Input
        value={fb.tooltip ?? ''}
        onChange={(e) => updateField(fb.id, { tooltip: e.target.value })}
        placeholder="Tooltip (hover text in PDF readers)"
        aria-label={`Tooltip for ${fb.name || 'unnamed field'}`}
        className="h-7 text-xs"
      />
    </div>
  );

  // A collapsible "More options" block with per-type controls plus the shared flags.
  const moreOptions = (fb: FieldBox, inner: React.ReactNode): React.ReactNode => (
    <details className="rounded border border-border/40 bg-muted/20 px-2 py-1" onClick={(e) => e.stopPropagation()}>
      <summary className="cursor-pointer select-none text-[10px] font-semibold text-muted-foreground">More options</summary>
      <div className="mt-1.5 space-y-1.5">{inner}{flagControls(fb)}</div>
    </details>
  );

  // PDF-point rect → % overlay position on the preview (page-fit basis).
  const rectOverlayStyle = (r: PdfRect): React.CSSProperties => {
    const bw = pageVpRef.current.width || 1;
    const bh = pageVpRef.current.height || 1;
    return {
      left: `${(r.x / bw) * 100}%`,
      top: `${((bh - r.y - r.height) / bh) * 100}%`,
      width: `${(r.width / bw) * 100}%`,
      height: `${(r.height / bh) * 100}%`,
    };
  };

  // ─── Toolbar button classes (match the site workspace style) ───────────────
  const navBtnCls =
    'inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<ClipboardList className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Form Maker"
            tagline="Prepare a form: draw text fields, checkboxes, dropdowns, and radio groups right on the page preview. Fields are saved as real fillable form fields that work in Adobe Reader. 100% browser-based — your PDF never leaves your device."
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
                  ariaLabel="Upload a PDF to prepare a form: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                  subtitle="Your PDF never leaves your device. Fields are added in your browser — nothing is uploaded."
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your fillable PDF form is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {fields.length} field{fields.length === 1 ? '' : 's'} on {pagesWithFields} page{pagesWithFields === 1 ? '' : 's'} · {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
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
                <PdfToolNavRail activeHref="/pdf-form-maker/" />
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
                    title="Prepare a Form"
                    icon={<ClipboardList className="h-5 w-5" />}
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
                    progress={isProcessing ? progress : null}
                    actionLabel="Create Form & Save"
                    onAction={handleBuild}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      fields.length > 0
                        ? `${fields.length} field${fields.length === 1 ? '' : 's'} on ${pagesWithFields} page${pagesWithFields === 1 ? '' : 's'} will become fillable.`
                        : 'Pick a field type, then drag on the page to add your first field.'
                    }
                    infoText="Pick a field type, then drag on the page preview. Every field becomes a real fillable box in any PDF reader — nothing is uploaded."
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Page nav + per-page field actions */}
                        <div className="flex items-center justify-center gap-2 py-2 px-3 border-b border-white/15 bg-black/10 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => goToPage(pageNum - 1)}
                            disabled={pageNum <= 1}
                            className={navBtnCls}
                            aria-label="Previous page"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" /> Prev
                          </button>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                            Page
                            <input
                              type="number"
                              min={1}
                              max={numPages || 1}
                              value={pageNum}
                              onChange={(e) => goToPage(parseInt(e.target.value, 10) || 1)}
                              className="w-14 h-7 rounded-md border border-white/30 bg-white/10 px-1.5 text-center text-xs text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-white/50"
                              aria-label="Go to page number"
                            />
                            of {numPages || '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() => goToPage(pageNum + 1)}
                            disabled={numPages <= 0 || pageNum >= numPages}
                            className={navBtnCls}
                            aria-label="Next page"
                          >
                            Next <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-px h-5 bg-white/25 mx-1" aria-hidden="true" />
                          <button
                            type="button"
                            onClick={undoLastField}
                            disabled={pageFields.length === 0}
                            className={navBtnCls}
                            aria-label="Undo the last field on this page"
                          >
                            <Undo2 className="h-3.5 w-3.5" /> Undo
                          </button>
                          <button
                            type="button"
                            onClick={clearPageFields}
                            disabled={pageFields.length === 0}
                            className={navBtnCls}
                            aria-label="Clear all fields on this page"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Clear
                          </button>
                          {isRendering && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
                              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
                            </span>
                          )}
                        </div>
                        {/* Page canvas + field overlays */}
                        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
                          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
                            <div
                              className="relative select-none"
                              style={{ touchAction: 'none', cursor: 'crosshair' }}
                              onPointerDown={handleDrawStart}
                              onPointerMove={handleDrawMove}
                              onPointerUp={handleDrawEnd}
                              onPointerCancel={handleDrawEnd}
                              role="img"
                              aria-label={`Page ${pageNum} preview — drag to draw a ${activeMeta.label.toLowerCase()}`}
                            >
                              <canvas ref={canvasRef} className="block bg-white" aria-label={`Page ${pageNum} of the PDF`} />
                              {/* Placed fields on the page being viewed */}
                              {pageFields.map((f) => {
                                const meta = FIELD_META[f.type];
                                const sel = selectedId === f.id;
                                return (
                                  <div
                                    key={f.id}
                                    className={'absolute pointer-events-none border-2 border-dashed ' + meta.borderCls + (sel ? ' ring-2 ring-primary ring-offset-1 ring-offset-white' : '')}
                                    style={rectOverlayStyle(f)}
                                    aria-hidden="true"
                                  >
                                    <span className={'absolute left-0 top-0 whitespace-nowrap rounded-br px-1 py-0.5 text-[9px] font-bold leading-none text-white ' + meta.chipCls}>
                                      {f.name}
                                    </span>
                                  </div>
                                );
                              })}
                              {/* Live drag box */}
                              {dragRect && dragRect.width > 0 && dragRect.height > 0 ? (
                                <div
                                  className={'absolute pointer-events-none border-2 border-dashed ' + activeMeta.borderCls + ' ' + activeMeta.dragCls}
                                  style={rectOverlayStyle(dragRect)}
                                  aria-hidden="true"
                                />
                              ) : null}
                            </div>
                          </div>
                        </div>
                        {/* Tool hint */}
                        <div className="shrink-0 px-3 py-1.5 border-t border-white/10 bg-black/10 min-h-[30px] flex items-center justify-center">
                          <span className="text-[11px] text-white/80 text-center">
                            {activeMeta.hint} · {pageFields.length} field{pageFields.length === 1 ? '' : 's'} on this page
                          </span>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full space-y-5">
                        {/* Field type */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Field type</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Pick a type, then drag on the page to place it.</p>
                          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Field type">
                            {FIELD_TYPES.map((t) => {
                              const meta = FIELD_META[t];
                              const active = fieldType === t;
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setFieldType(t)}
                                  className={
                                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ' +
                                    (active
                                      ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                      : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                                  }
                                >
                                  <meta.icon className="h-3.5 w-3.5 shrink-0" /> {meta.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1.5">{activeMeta.hint}</p>
                          {fieldType === 'radio' && (
                            <div className="mt-3">
                              <label htmlFor="radio-group-name" className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                                Radio group name
                              </label>
                              <Input
                                id="radio-group-name"
                                value={radioGroupName}
                                onChange={(e) => setRadioGroupName(e.target.value)}
                                placeholder="RadioGroup1"
                                className="mt-1.5 h-9 text-sm"
                              />
                              <p className="text-[11px] text-muted-foreground mt-1">
                                Draw one box per choice. Boxes with the same group name work together — pick one. Each box gets a value like Choice 1, Choice 2.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Appearance */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Field appearance</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Border and fill colors for every field you create.</p>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Border color</span>
                              <input
                                type="color"
                                value={borderColor}
                                onChange={(e) => setBorderColor(e.target.value)}
                                className="mt-1 h-9 w-full cursor-pointer rounded-md border border-input bg-background p-1"
                                aria-label="Field border color"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Fill color</span>
                              <input
                                type="color"
                                value={fillColor}
                                onChange={(e) => setFillColor(e.target.value)}
                                className="mt-1 h-9 w-full cursor-pointer rounded-md border border-input bg-background p-1"
                                aria-label="Field fill color"
                              />
                            </label>
                          </div>
                        </div>

                        {/* Text field table (PDFCraft form_add_field_table) */}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Text field table</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">Adds a grid of text fields on the page you are viewing.</p>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Rows</span>
                              <Input
                                type="number"
                                min={1}
                                max={20}
                                value={tableRows}
                                onChange={(e) => setTableRows(Math.max(1, Math.min(20, Math.floor(Number(e.target.value)) || 1)))}
                                className="mt-1 h-9 text-sm"
                                aria-label="Table rows"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Columns</span>
                              <Input
                                type="number"
                                min={1}
                                max={10}
                                value={tableCols}
                                onChange={(e) => setTableCols(Math.max(1, Math.min(10, Math.floor(Number(e.target.value)) || 1)))}
                                className="mt-1 h-9 text-sm"
                                aria-label="Table columns"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Row gap (pt)</span>
                              <Input
                                type="number"
                                min={0}
                                value={tableRowGap}
                                onChange={(e) => setTableRowGap(Math.max(0, Math.floor(Number(e.target.value)) || 0))}
                                className="mt-1 h-9 text-sm"
                                aria-label="Table row gap in points"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] font-semibold text-muted-foreground">Column gap (pt)</span>
                              <Input
                                type="number"
                                min={0}
                                value={tableColGap}
                                onChange={(e) => setTableColGap(Math.max(0, Math.floor(Number(e.target.value)) || 0))}
                                className="mt-1 h-9 text-sm"
                                aria-label="Table column gap in points"
                              />
                            </label>
                          </div>
                          <label className="block mt-2">
                            <span className="text-[11px] font-semibold text-muted-foreground">Name prefix</span>
                            <Input
                              value={tablePrefix}
                              onChange={(e) => setTablePrefix(e.target.value)}
                              placeholder="Field"
                              className="mt-1 h-9 text-sm"
                              aria-label="Table name prefix"
                            />
                          </label>
                          <p className="text-[10px] text-muted-foreground mt-1">Names become Prefix_row_column, like Field_1_1.</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-2 w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                            onClick={addFieldTable}
                            disabled={isProcessing || isRendering || numPages <= 0}
                          >
                            <ClipboardList className="h-3.5 w-3.5" /> Add table to page {pageNum}
                          </Button>
                        </div>

                        {/* Fields list */}
                        <div>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-foreground">Fields ({fields.length})</div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={clearPageFields}
                                disabled={pageFields.length === 0}
                                className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 disabled:opacity-40 disabled:no-underline"
                              >
                                Clear page {pageNum}
                              </button>
                              <button
                                type="button"
                                onClick={clearAllFields}
                                disabled={fields.length === 0}
                                className="text-[11px] text-red-600 dark:text-red-400 hover:opacity-80 underline underline-offset-2 disabled:opacity-40 disabled:no-underline"
                              >
                                Clear all
                              </button>
                            </div>
                          </div>

                          {duplicateNames.length > 0 && (
                            <p className="mt-2 text-[11px] text-red-600 dark:text-red-400">
                              Field names must be unique — &quot;{duplicateNames[0]}&quot; is already used.
                            </p>
                          )}
                          {hasUnnamed && (
                            <p className="mt-2 text-[11px] text-red-600 dark:text-red-400">
                              Every field needs a name — type one in the list.
                            </p>
                          )}

                          {fields.length === 0 ? (
                            <div className="mt-2 rounded border border-dashed border-border/60 p-4 text-center">
                              <ClipboardList className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                              <p className="text-xs text-muted-foreground">No fields yet — pick a field type and drag on the page.</p>
                            </div>
                          ) : (
                            <div className="mt-2 space-y-2">
                              {sortedFields.map((f) => {
                                const meta = FIELD_META[f.type];
                                return (
                                  <div
                                    key={f.id}
                                    className={
                                      'rounded border p-2 space-y-1.5 cursor-pointer transition-colors ' +
                                      (selectedId === f.id ? 'border-primary bg-primary/5' : 'border-border/50 bg-card hover:border-border')
                                    }
                                    onClick={() => setSelectedId(f.id)}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className={'inline-flex items-center gap-1 h-4 px-1.5 rounded text-[9px] font-bold uppercase tracking-wide text-white shrink-0 ' + meta.chipCls}>
                                        <meta.icon className="h-2.5 w-2.5" />
                                        {meta.label}
                                      </span>
                                      <Input
                                        value={f.name}
                                        onChange={(e) => renameField(f.id, e.target.value)}
                                        className="h-7 flex-1 text-xs"
                                        aria-label={`Field name (${meta.label.toLowerCase()}, page ${f.page})`}
                                      />
                                      <span className="text-[9px] font-semibold text-muted-foreground shrink-0">P{f.page}</span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteField(f.id);
                                        }}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 shrink-0 transition-colors"
                                        aria-label={`Delete field ${f.name || 'unnamed'}`}
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                    {f.type === 'text' && (
                                      <label
                                        className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={f.multiline}
                                          onChange={(e) => updateField(f.id, { multiline: e.target.checked })}
                                          className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                                        />
                                        Multiline (font size adjusts automatically)
                                      </label>
                                    )}
                                    {f.type === 'text' && moreOptions(f, (
                                      <>
                                        <Input
                                          value={f.defaultValue ?? ''}
                                          onChange={(e) => updateField(f.id, { defaultValue: e.target.value })}
                                          placeholder="Default text (written into the field)"
                                          aria-label={`Default text for ${f.name || 'unnamed field'}`}
                                          className="h-7 text-xs"
                                        />
                                        <div className="grid grid-cols-2 gap-1.5">
                                          <Input
                                            type="number"
                                            min={0}
                                            value={f.maxLength ?? ''}
                                            onChange={(e) => updateField(f.id, { maxLength: e.target.value === '' ? undefined : Math.max(0, Math.floor(Number(e.target.value)) || 0) })}
                                            placeholder="Max length"
                                            aria-label={`Maximum characters for ${f.name || 'unnamed field'}`}
                                            className="h-7 text-xs"
                                          />
                                          <Input
                                            type="number"
                                            min={0}
                                            step="any"
                                            value={f.fontSize ?? ''}
                                            onChange={(e) => updateField(f.id, { fontSize: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })}
                                            placeholder="Font size (auto)"
                                            aria-label={`Font size for ${f.name || 'unnamed field'}`}
                                            className="h-7 text-xs"
                                          />
                                        </div>
                                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                          <span className="shrink-0">Align</span>
                                          <select
                                            value={f.align ?? 'left'}
                                            onChange={(e) => updateField(f.id, { align: e.target.value as 'left' | 'center' | 'right' })}
                                            className="h-7 flex-1 rounded-md border border-input bg-background px-1.5 text-xs"
                                            aria-label={`Text alignment for ${f.name || 'unnamed field'}`}
                                          >
                                            <option value="left">Left</option>
                                            <option value="center">Center</option>
                                            <option value="right">Right</option>
                                          </select>
                                        </div>
                                      </>
                                    ))}
                                    {f.type === 'checkbox' && moreOptions(f, (
                                      <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={!!f.defaultChecked}
                                          onChange={(e) => updateField(f.id, { defaultChecked: e.target.checked })}
                                          className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                                        />
                                        Ticked by default
                                      </label>
                                    ))}
                                    {f.type === 'dropdown' && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <Textarea
                                          value={f.options.join('\n')}
                                          onChange={(e) => updateField(f.id, { options: e.target.value.split('\n') })}
                                          rows={2}
                                          className="min-h-[48px] text-xs"
                                          aria-label={`Dropdown options for ${f.name || 'unnamed field'}`}
                                        />
                                        <p className="text-[10px] text-muted-foreground mt-1">Type one choice per line — these become the dropdown options.</p>
                                      </div>
                                    )}
                                    {f.type === 'dropdown' && moreOptions(f, (
                                      <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={!!f.editable}
                                          onChange={(e) => updateField(f.id, { editable: e.target.checked })}
                                          className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                                        />
                                        Editable — users can type their own value
                                      </label>
                                    ))}
                                    {f.type === 'listbox' && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <Textarea
                                          value={f.options.join('\n')}
                                          onChange={(e) => updateField(f.id, { options: e.target.value.split('\n') })}
                                          rows={2}
                                          className="min-h-[48px] text-xs"
                                          aria-label={`List box options for ${f.name || 'unnamed field'}`}
                                        />
                                        <p className="text-[10px] text-muted-foreground mt-1">Type one choice per line — these become the list box options.</p>
                                      </div>
                                    )}
                                    {f.type === 'listbox' && moreOptions(f, (
                                      <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={!!f.multiSelect}
                                          onChange={(e) => updateField(f.id, { multiSelect: e.target.checked })}
                                          className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                                        />
                                        Multi-select — users can pick several choices
                                      </label>
                                    ))}
                                    {f.type === 'button' && (
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <Input
                                          value={f.caption ?? ''}
                                          onChange={(e) => updateField(f.id, { caption: e.target.value })}
                                          placeholder="Button label (text on the button)"
                                          aria-label={`Button label for ${f.name || 'unnamed field'}`}
                                          className="h-7 text-xs"
                                        />
                                      </div>
                                    )}
                                    {f.type === 'radio' && (
                                      <p className="text-[10px] text-muted-foreground">
                                        Group {f.name} · button value {f.value}
                                      </p>
                                    )}
                                    {f.type === 'radio' && moreOptions(f, (
                                      <Input
                                        value={f.value}
                                        onChange={(e) => updateField(f.id, { value: e.target.value })}
                                        placeholder="Export value (what this choice submits)"
                                        aria-label={`Export value for ${f.name || 'unnamed radio button'}`}
                                        className="h-7 text-xs"
                                      />
                                    ))}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Mobile settings pill */}
                        <button
                          type="button"
                          onClick={openSettingsNow}
                          className="lg:hidden fixed bottom-20 right-4 z-[180] inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold shadow-lg"
                        >
                          <Settings2 className="h-4 w-4" /> Fields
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to a Fillable Form</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Makes Fillable PDF Forms?</h2>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Prepare That Form?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Draw fields on the page, download a fillable PDF. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <ClipboardList className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-form-filler/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Form Filler</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Signature</a>{' · '}
              <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-form-maker/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
