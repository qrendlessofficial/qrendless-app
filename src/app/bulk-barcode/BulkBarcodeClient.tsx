'use client';

import { useState, useCallback, useRef, useEffect, useMemo, type DragEvent } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import ContentPageShell from '@/components/shared/ContentPageShell';
import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Loader2,
  Download,
  Upload,
  Settings2,
  Zap,
  Shield,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  Users,
  Boxes,
  ArrowRight,
  FileSpreadsheet,
  Image as ImageIcon,
  AlertCircle,
  Grid3x3,
  Archive,
  Barcode,
  ScanLine,
  Camera,
  Keyboard,
  Link2,
  Copy,
  Trash2,
  Volume2,
  VolumeX,
  Square,
  Play,
  SwitchCamera,
  Check,
  Layers,
  FileDown,
  FolderOpen,
} from '@/components/shared/sprite-icons';
import { BARCODE_CATEGORIES, findBarcodeType, TOTAL_BARCODE_TYPES } from '@/lib/barcode-catalog';
import { ZX_FORMAT_NAMES } from '@/lib/barcode-decode';
import { decodeScanImage, fetchScanUrl, loadScanBlob, makeThumb, type ScanHit } from './scan-engine';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Types ────────────────────────────────────────────────────────────────
interface GeneratedBarcode {
  data: string;
  dataUrl: string; // PNG data URL
  width: number;
  height: number;
  ok: boolean;
  error?: string;
}

/** One row in the Scan-mode results list. */
interface ScanItem {
  id: string;
  kind: 'file' | 'url' | 'camera' | 'keyboard';
  /** Display name: file name / Camera #N / full URL / Keyboard #N. */
  source: string;
  thumb?: string;
  status: 'pending' | 'working' | 'done' | 'fail';
  hits: ScanHit[];
  ms?: number;
  error?: string;
}

/** Same-code cooldown in camera live mode (retail dedup — mirrors barcode-scanner). */
const SCAN_COOLDOWN_MS = 800;

// ─── Marketing data ───────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Bulk Generation',
    desc: 'Paste a list or upload a CSV — get hundreds of barcodes rendered in seconds, entirely in your browser via bwip-js WebAssembly.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Archive,
    title: 'ZIP of PNGs',
    desc: 'Download every barcode as an individual high-resolution PNG, zipped into a single archive — perfect for import into your WMS or PIM.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Grid3x3,
    title: 'Print-Ready Grid PDF',
    desc: 'Alternatively, export all barcodes laid out in a grid on a single PDF — print-ready, no further formatting needed.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Your data never leaves your browser. CSV uploads are parsed client-side. Bulk generation runs entirely in your browser.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: FileSpreadsheet,
    title: '1. Paste or Upload Data',
    desc: 'Type or paste one barcode value per line into the textarea, or upload a CSV with one value per line / first column. We strip empty lines and trim whitespace.',
  },
  {
    icon: Settings2,
    title: '2. Pick Type & Scale',
    desc: `Select from ${TOTAL_BARCODE_TYPES}+ barcode types — Code128, EAN-13, UPC-A, Data Matrix, PDF417, GS1-128, ISBN, and more. Adjust scale (1-10) for the output resolution.`,
  },
  {
    icon: Download,
    title: '3. Generate & Download',
    desc: 'Click Generate. Watch progress bar move ("Processing 5 of 50…"). Preview the first 10 thumbnails. Then download all barcodes as a ZIP of PNGs or a grid PDF.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'Retail Products', desc: 'Bulk-generate EAN-13 / UPC-A barcodes for an entire SKU catalog from a CSV exported by your POS or PIM system.' },
  { icon: Package, name: 'Shipping & Logistics', desc: 'Create Code128 / GS1-128 tracking barcodes in bulk for shipping labels, carton IDs, and warehouse pick lists.' },
  { icon: Building2, name: 'Manufacturing', desc: 'Batch-generate Data Matrix codes for parts tracking, production line identification, and quality-control workflows.' },
  { icon: Smartphone, name: 'Event Tickets', desc: 'Generate unique Aztec / PDF417 codes for thousands of event tickets, boarding passes, or one-time coupons.' },
  { icon: Users, name: 'Libraries & Schools', desc: 'Print Codabar / Telepen labels for book collections and student ID cards — one batch per shelf or class.' },
  { icon: Boxes, name: 'Warehouse Inventory', desc: 'Bulk-create ITF-14 / GS1-128 carton labels for inbound shipments — print the grid PDF straight to a label printer.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the bulk barcode generator free?',
    a: `Yes. No signup, no API key, no watermark. Generate as many barcodes as you want in one batch — 100, 500, 1,000 — all for free, all in your browser.`,
  },
  {
    q: 'How many barcodes can I generate at once?',
    a: 'The tool processes as many lines as your browser can render. For best performance, keep batches under ~500 barcodes. The ZIP will include one PNG per barcode and the grid PDF will lay them all out automatically.',
  },
  {
    q: `What barcode types can I generate in bulk?`,
    a: `Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, GS1 Data Matrix, ISBN, and ${TOTAL_BARCODE_TYPES}+ more — all from the same dropdown, all rendered in your browser via bwip-js.`,
  },
  {
    q: 'How does the CSV upload work?',
    a: 'Click "Upload CSV" and select a file. The tool parses it client-side: if a row has multiple columns, the first column is used. Empty lines and whitespace are stripped. No data is sent to a server.',
  },
  {
    q: 'What download formats are supported?',
    a: 'Two formats: (1) a ZIP archive with one PNG per barcode — perfect for importing into inventory systems or printing individually; (2) a single grid PDF with all barcodes laid out in rows and columns — print-ready.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Every barcode is rendered 100% in your browser via bwip-js (WebAssembly). No CSV upload, no list data, no barcode text ever leaves your device. The ZIP and PDF are generated client-side too.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function BulkBarcodeClient() {
  const [dataText, setDataText] = useState('ABC-001\nABC-002\nABC-003\nABC-004\nABC-005\nABC-006\nABC-007\nABC-008\nABC-009\nABC-010');
  const [selectedType, setSelectedType] = useState('code128');
  const [scale, setScale] = useState(3);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [generated, setGenerated] = useState<GeneratedBarcode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const [pdfing, setPdfing] = useState(false);
  const bwipjsRef = useRef<unknown>(null);
  const [bwipReady, setBwipReady] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Tracks whether the user has manually edited the data (typed / pasted /
  // uploaded CSV) so the type-change effect never wipes their data.
  const userEditedRef = useRef(false);

  // Load bwip-js
  useEffect(() => {
    let cancelled = false;
    import('bwip-js')
      .then((mod) => {
        if (cancelled) return;
        bwipjsRef.current = mod.default || mod;
        setBwipReady(true);
      })
      .catch(() => {
        if (!cancelled) setError('Barcode engine failed to load — please refresh the page.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentType = useMemo(() => findBarcodeType(selectedType), [selectedType]);

  // Parse the textarea into a clean list of barcode values
  const parseData = useCallback((raw: string): string[] => {
    return raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }, []);

  const dataCount = useMemo(() => parseData(dataText).length, [dataText, parseData]);

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      // Safety: a huge CSV list would hang generation for hours and exhaust
      // memory. 20 MB of CSV text is far more rows than generation can finish.
      if (file.size > 20 * 1024 * 1024) {
        setError('CSV file is too large (over 20 MB). Paste the codes directly into the editor instead — it handles very large lists better.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      try {
        const text = (await file.text()).replace(/^\uFEFF/, '');
        // Parse CSV: take the first column of each row
        const rawLines = text.split(/\r?\n/);
        // Skip an obvious header row (e.g. "barcode,qty,value") — but only when
        // the file has more than one line so single-value files are untouched.
        if (rawLines.length > 1 && /barcode|code|value|data|qty|quantity/i.test(rawLines[0])) {
          rawLines.shift();
        }
        const lines = rawLines.map((line) => {
          // Naive CSV parse — first column only
          const firstComma = line.indexOf(',');
          if (firstComma === -1) return line.trim();
          return line.slice(0, firstComma).trim().replace(/^"|"$/g, '');
        });
        const cleaned = lines.filter((l) => l.length > 0).join('\n');
        userEditedRef.current = true;
        setDataText(cleaned || '');
        setError(null);
      } catch {
        setError('Failed to read the CSV file. Make sure it is a valid UTF-8 text file.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [],
  );

  // Render a single barcode to a temp canvas and return its PNG data URL
  const renderBarcode = useCallback(
    (text: string): GeneratedBarcode => {
      const bwipjs = bwipjsRef.current as {
        toCanvas: (c: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      } | null;
      if (!bwipjs) {
        return { data: text, dataUrl: '', width: 0, height: 0, ok: false, error: 'bwip-js not loaded' };
      }
      const canvas = document.createElement('canvas');
      try {
        const opts: Record<string, unknown> = {
          bcid: selectedType,
          text,
          scale,
          height: 10,
          includetext: true,
          barcolor: '#000000',
          backgroundcolor: '#ffffff',
          paddingwidth: 4,
          paddingheight: 2,
        };
        // Merge per-type default options (e.g. d3aqr needs category:0)
        const typeDef = findBarcodeType(selectedType);
        if (typeDef?.options) Object.assign(opts, typeDef.options);
        bwipjs.toCanvas(canvas, opts);
        return {
          data: text,
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
          ok: true,
        };
      } catch (err) {
        return {
          data: text,
          dataUrl: '',
          width: 0,
          height: 0,
          ok: false,
          error: err instanceof Error ? err.message : 'Render failed',
        };
      }
    },
    [selectedType, scale],
  );

  // Auto-fill sample data when barcode type changes — but never wipe data the
  // user typed/pasted/uploaded (userEditedRef) unless the editor is empty.
  useEffect(() => {
    const t = findBarcodeType(selectedType);
    if (t && (!userEditedRef.current || dataText.trim().length === 0)) setDataText(t.sample);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run on type change
  }, [selectedType]);

  const handleGenerate = useCallback(async () => {
    if (!bwipReady || !bwipjsRef.current) {
      setError('Barcode engine is still loading — please try again in a moment.');
      return;
    }
    const items = parseData(dataText);
    if (items.length === 0) {
      setError('Enter at least one barcode value (one per line) to generate.');
      setGenerated([]);
      return;
    }
    if (items.length > 1000) {
      setError('Too many barcodes — please limit batches to 1,000 at a time for browser performance.');
      return;
    }
    setError(null);
    setGenerating(true);
    setProgress({ current: 0, total: items.length });
    setGenerated([]);

    const results: GeneratedBarcode[] = [];
    for (let i = 0; i < items.length; i++) {
      const r = renderBarcode(items[i]);
      results.push(r);
      setProgress({ current: i + 1, total: items.length });
      // Yield to the event loop every 5 barcodes so the UI updates
      if (i % 5 === 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
    setGenerated(results);
    setGenerating(false);
  }, [bwipReady, parseData, dataText, renderBarcode]);

  // Download all as ZIP of individual PNGs
  const handleDownloadZip = useCallback(async () => {
    if (generated.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const folderName = `bulk-barcode-${selectedType}`;
      const folder = zip.folder(folderName);
      if (!folder) throw new Error('Failed to create ZIP folder');
      generated.forEach((b, i) => {
        if (b.ok && b.dataUrl) {
          const base64 = b.dataUrl.split(',')[1] || '';
          const safeName = (b.data || `barcode-${i + 1}`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 40);
          folder.file(`${String(i + 1).padStart(4, '0')}-${safeName}.png`, base64, { base64: true });
        }
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? `ZIP creation failed: ${e.message}` : 'ZIP creation failed');
    } finally {
      setZipping(false);
    }
  }, [generated, selectedType]);

  // Download all as a grid PDF
  const handleDownloadGridPdf = useCallback(async () => {
    if (generated.length === 0) return;
    setPdfing(true);
    try {
      const { jsPDF } = await import('jspdf');
      const ok = generated.filter((b) => b.ok && b.dataUrl);
      if (ok.length === 0) {
        setError('No successful barcodes to export.');
        return;
      }
      // Compute grid layout
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const cols = 4;
      const rowsPerPage = 8;
      const cellW = (pageW - margin * 2) / cols;
      const cellH = (pageH - margin * 2) / rowsPerPage;
      const maxW = cellW - 4;
      const maxH = cellH - 6;

      let idx = 0;
      ok.forEach((b) => {
        if (idx > 0 && idx % (cols * rowsPerPage) === 0) {
          pdf.addPage();
        }
        const onPageIdx = idx % (cols * rowsPerPage);
        const r = Math.floor(onPageIdx / cols);
        const c = onPageIdx % cols;
        const x = margin + c * cellW;
        const y = margin + r * cellH;
        // Fit barcode into cell preserving aspect ratio
        const aspect = b.width > 0 && b.height > 0 ? b.width / b.height : 2;
        let w = maxW;
        let h = w / aspect;
        if (h > maxH) {
          h = maxH;
          w = h * aspect;
        }
        const xOff = x + (cellW - w) / 2;
        const yOff = y + 1;
        pdf.addImage(b.dataUrl, 'PNG', xOff, yOff, w, h, undefined, 'FAST');
        // Add a tiny caption with the data
        pdf.setFontSize(5);
        pdf.setTextColor(80, 80, 80);
        pdf.text((b.data || '').slice(0, 30), x + 1, y + cellH - 1.5);
        idx++;
      });
      pdf.save(`bulk-barcode-${selectedType}-${Date.now()}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? `PDF creation failed: ${e.message}` : 'PDF creation failed');
    } finally {
      setPdfing(false);
    }
  }, [generated, selectedType]);

  // ─────────────────────────────────────────────────────────────────────────
  // Scan mode — bulk barcode scanning (upload / camera / URL / keyboard HID / bulk folder).
  // Runs 100% on-device through the shared barcode-decode ladder plus this
  // tool's own damage-rescue passes (see ./scan-engine.ts). Existing generate
  // logic above is untouched.
  // ─────────────────────────────────────────────────────────────────────────
  const [toolMode, setToolMode] = useState<'generate' | 'scan'>('generate');
  const [scanTab, setScanTab] = useState<'upload' | 'camera' | 'url' | 'keyboard' | 'bulk'>('upload');
  const [scanItems, setScanItems] = useState<ScanItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [beepOn, setBeepOn] = useState(true);
  const [multiMode, setMultiMode] = useState(false);
  const [showAllScan, setShowAllScan] = useState(false);
  const [scanDragging, setScanDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const scanQueueRef = useRef<ScanItem[]>([]);
  const scanCancelRef = useRef(false);
  const scanRunningRef = useRef(false);
  const scanIdRef = useRef(0);
  const scanBlobMapRef = useRef<Map<string, Blob>>(new Map());
  const scanInputRef = useRef<HTMLInputElement>(null);
  const bulkFolderRef = useRef<HTMLInputElement>(null);
  const bulkFilesRef = useRef<HTMLInputElement>(null);

  // Camera live mode
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraReaderRef = useRef<{ reset: () => void } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const facingRef = useRef<'environment' | 'user'>('environment');
  const cameraCountRef = useRef(0);
  const lastCamTextRef = useRef<string | null>(null);
  const lastCamTimeRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // URL + keyboard HID input
  const [urlText, setUrlText] = useState('');
  const [hidValue, setHidValue] = useState('');
  const hidCountRef = useRef(0);
  const hidInputRef = useRef<HTMLInputElement>(null);

  const beepRef = useRef(true);
  useEffect(() => {
    beepRef.current = beepOn;
  }, [beepOn]);

  /** Retail beep — WebAudio, initialized on first user gesture. */
  const playBeep = useCallback(() => {
    if (!beepRef.current) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(1245, ctx.currentTime);
      g.gain.setValueAtTime(0.07, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.13);
    } catch {
      /* audio unavailable — scanning continues silently */
    }
  }, []);

  const updateScanItem = useCallback((id: string, patch: Partial<ScanItem>) => {
    setScanItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  /** Decode one queued item (file blob or remote URL) via the rescue engine. */
  const processScanItem = useCallback(
    async (item: ScanItem): Promise<Partial<ScanItem>> => {
      const t0 = performance.now();
      try {
        let img: HTMLImageElement;
        if (item.kind === 'file') {
          const blob = scanBlobMapRef.current.get(item.id);
          if (!blob) throw new Error('File data missing — please select the images again.');
          img = await loadScanBlob(blob);
        } else if (item.kind === 'url') {
          img = await fetchScanUrl(item.source);
        } else {
          return {};
        }
        const thumb = makeThumb(img);
        const hits = await decodeScanImage(img, { multi: multiMode });
        scanBlobMapRef.current.delete(item.id);
        const ms = Math.round(performance.now() - t0);
        if (hits.length > 0) {
          return { status: 'done', hits, thumb, ms };
        }
        return { status: 'fail', hits: [], thumb, ms, error: 'No barcode found in this image' };
      } catch (e) {
        scanBlobMapRef.current.delete(item.id);
        const ms = Math.round(performance.now() - t0);
        return {
          status: 'fail',
          hits: [],
          ms,
          error: e instanceof Error ? e.message : 'Decode failed',
        };
      }
    },
    [multiMode],
  );

  /**
   * Sequential worker loop — one image at a time with an event-loop yield
   * after every item, so the UI stays responsive (no freeze / no lag) even
   * with thousands of files queued.
   */
  const runScanQueue = useCallback(async () => {
    if (scanRunningRef.current) return;
    scanRunningRef.current = true;
    setScanning(true);
    try {
      for (;;) {
        if (scanCancelRef.current) break;
        const item = scanQueueRef.current.shift();
        if (!item) break;
        updateScanItem(item.id, { status: 'working' });
        const patch = await processScanItem(item);
        updateScanItem(item.id, patch);
        if ((patch.hits?.length ?? 0) > 0) playBeep();
        // Yield to the event loop — keeps input at 60fps during bulk runs.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    } finally {
      scanRunningRef.current = false;
      setScanning(false);
    }
  }, [processScanItem, playBeep, updateScanItem]);

  /** Queue image files (upload tab + drag & drop + clipboard paste). */
  const addScanFiles = useCallback(
    (list: FileList | File[] | null) => {
      if (!list) return;
      const files = Array.from(list);
      const imgs = files.filter(
        (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name),
      );
      if (imgs.length === 0) {
        setScanError('Those files are not images — drop PNG, JPG, WebP, GIF or BMP barcode photos.');
        return;
      }
      setScanError(null);
      const items: ScanItem[] = imgs.map((f) => {
        const id = `s${++scanIdRef.current}`;
        scanBlobMapRef.current.set(id, f);
        return { id, kind: 'file', source: f.name || 'image', status: 'pending', hits: [] };
      });
      scanQueueRef.current.push(...items);
      setScanItems((prev) => [...prev, ...items]);
      void runScanQueue();
    },
    [runScanQueue],
  );

  /**
   * Recursively collect image Files from dropped folders (Bulk tab).
   * Entries MUST be read synchronously inside the drop handler — the
   * DataTransferItemList is neutered once the event returns — but the
   * recursive walk itself is async and safe to await afterwards.
   */
  const collectDroppedEntries = useCallback(async (dt: DataTransfer): Promise<File[]> => {
    const items = Array.from(dt.items ?? []);
    const entries = items
      .map((it) => (typeof it.webkitGetAsEntry === 'function' ? it.webkitGetAsEntry() : null))
      .filter((e): e is FileSystemEntry => e != null);
    if (entries.length === 0) return Array.from(dt.files ?? []);
    const out: File[] = [];
    const walk = async (entry: FileSystemEntry, depth: number): Promise<void> => {
      if (depth > 10) return;
      if (entry.isFile) {
        const file = await new Promise<File | null>((resolve) =>
          (entry as FileSystemFileEntry).file(
            (f) => resolve(f),
            () => resolve(null),
          ),
        );
        if (file) out.push(file);
      } else if (entry.isDirectory) {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        for (;;) {
          const batch = await new Promise<FileSystemEntry[]>((resolve) =>
            reader.readEntries(
              (res) => resolve(res),
              () => resolve([]),
            ),
          );
          if (batch.length === 0) break;
          for (const sub of batch) await walk(sub, depth + 1);
        }
      }
    };
    for (const e of entries) await walk(e, 0);
    return out;
  }, []);

  /** Bulk-tab drop handler — folders or loose files, unlimited. */
  const addBulkDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setScanDragging(false);
      const dt = e.dataTransfer;
      void collectDroppedEntries(dt).then((files) => addScanFiles(files));
    },
    [collectDroppedEntries, addScanFiles],
  );

  /** Queue remote image URLs (Paste URL tab). */
  const addScanUrls = useCallback(() => {
    const urls = urlText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && /^https?:\/\//i.test(s));
    const rejected = urlText.split(/\r?\n/).filter((s) => s.trim().length > 0).length - urls.length;
    if (urls.length === 0) {
      setScanError('Paste at least one image URL (one per line, starting with http:// or https://).');
      return;
    }
    setScanError(null);
    const items: ScanItem[] = urls.map((u) => ({
      id: `s${++scanIdRef.current}`,
      kind: 'url',
      source: u,
      status: 'pending',
      hits: [],
    }));
    scanQueueRef.current.push(...items);
    setScanItems((prev) => [...prev, ...items]);
    setUrlText('');
    if (rejected > 0) setScanError(`${rejected} line${rejected === 1 ? '' : 's'} skipped — URLs must start with http:// or https://.`);
    void runScanQueue();
  }, [urlText, runScanQueue]);

  // Clipboard paste of screenshots into the Upload tab.
  useEffect(() => {
    if (toolMode !== 'scan' || scanTab !== 'upload') return;
    const onPaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith('image/'))) {
        e.preventDefault();
        addScanFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [toolMode, scanTab, addScanFiles]);

  const stopScanCamera = useCallback(() => {
    try {
      cameraReaderRef.current?.reset();
    } catch {
      /* already stopped */
    }
    cameraReaderRef.current = null;
    setCameraActive(false);
  }, []);

  const startScanCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStarting(true);
    lastCamTextRef.current = null;
    lastCamTimeRef.current = 0;
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();
      cameraReaderRef.current = reader;
      await reader.decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: facingRef.current },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        videoRef.current as HTMLVideoElement,
        (result: unknown) => {
          if (!result || typeof result !== 'object') return;
          const r = result as { getText?: () => string; getBarcodeFormat?: () => unknown };
          const text = r.getText?.();
          if (!text) return;
          const now = Date.now();
          // Cooldown: same code still in frame — skip (retail dedup).
          if (text === lastCamTextRef.current && now - lastCamTimeRef.current < SCAN_COOLDOWN_MS) return;
          lastCamTextRef.current = text;
          lastCamTimeRef.current = now;
          cameraCountRef.current += 1;
          const fmtRaw: unknown = r.getBarcodeFormat?.();
          const fmt =
            typeof fmtRaw === 'number' ? (ZX_FORMAT_NAMES[fmtRaw] ?? 'Unknown') : 'Unknown';
          const id = `s${++scanIdRef.current}`;
          setScanItems((prev) => [
            ...prev,
            {
              id,
              kind: 'camera',
              source: `Camera #${cameraCountRef.current}`,
              status: 'done',
              hits: [{ text, format: fmt, pass: 'camera-live' }],
            },
          ]);
          playBeep();
        },
      );
      setCameraActive(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Camera access failed';
      setCameraError(
        /denied|permission/i.test(msg)
          ? 'Camera permission denied — allow camera access in your browser settings, then tap Start camera again.'
          : `Camera error: ${msg}`,
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  }, [playBeep]);

  const flipScanCamera = useCallback(() => {
    const next = facingRef.current === 'environment' ? 'user' : 'environment';
    facingRef.current = next;
    setFacingMode(next);
    stopScanCamera();
    setTimeout(() => void startScanCamera(), 150);
  }, [startScanCamera, stopScanCamera]);

  // Camera lifecycle: live only while the Camera tab is open; always stops
  // when the mode/tab changes or the component unmounts.
  useEffect(() => {
    if (toolMode === 'scan' && scanTab === 'camera') {
      void startScanCamera();
    } else {
      stopScanCamera();
    }
    return () => {
      stopScanCamera();
    };
  }, [toolMode, scanTab, startScanCamera, stopScanCamera]);

  // Keyboard HID mode: focus the capture input when the tab opens.
  useEffect(() => {
    if (toolMode === 'scan' && scanTab === 'keyboard') {
      const t = setTimeout(() => hidInputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [toolMode, scanTab]);

  /** Keyboard HID scan — Enter terminates the scanner's keystrokes. */
  const handleHidKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;
      const v = e.currentTarget.value.trim();
      if (!v) return;
      e.preventDefault();
      hidCountRef.current += 1;
      const id = `s${++scanIdRef.current}`;
      setScanItems((prev) => [
        ...prev,
        {
          id,
          kind: 'keyboard',
          source: `Keyboard #${hidCountRef.current}`,
          status: 'done',
          hits: [{ text: v, format: 'Keyboard Input', pass: 'hid' }],
        },
      ]);
      setHidValue('');
      playBeep();
    },
    [playBeep],
  );

  // Scan summary stats (memoized — drives the summary card + exports).
  const scanStats = useMemo(() => {
    const done = scanItems.filter((i) => i.status === 'done');
    const hits = done.flatMap((i) => i.hits);
    const uniq = new Set(hits.map((h) => h.text));
    return {
      total: scanItems.length,
      pending: scanItems.filter((i) => i.status === 'pending' || i.status === 'working').length,
      decoded: done.filter((i) => i.hits.length > 0).length,
      fails: scanItems.filter((i) => i.status === 'fail').length,
      hits: hits.length,
      unique: uniq.size,
      uniqueValues: Array.from(uniq),
    };
  }, [scanItems]);

  const handleScanCancel = useCallback(() => {
    scanCancelRef.current = true;
  }, []);

  const handleScanResume = useCallback(() => {
    scanCancelRef.current = false;
    void runScanQueue();
  }, [runScanQueue]);

  const handleScanClear = useCallback(() => {
    scanCancelRef.current = scanRunningRef.current ? scanCancelRef.current : false;
    scanQueueRef.current = [];
    scanBlobMapRef.current.clear();
    setScanItems([]);
    setShowAllScan(false);
    cameraCountRef.current = 0;
    hidCountRef.current = 0;
    lastCamTextRef.current = null;
  }, []);

  const copyText = useCallback(async (text: string, id: string | null) => {
    try {
      await navigator.clipboard.writeText(text);
      if (id === null) {
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 1500);
      } else {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1200);
      }
    } catch {
      setScanError('Clipboard blocked by the browser — select the value and copy manually.');
    }
  }, []);

  /** UTF-8 BOM CSV — Excel / Google Sheets safe (same convention as barcode-scanner). */
  const handleScanCsv = useCallback(() => {
    const rows = scanItems
      .filter((i) => i.status === 'done' && i.hits.length > 0)
      .flatMap((i) => i.hits.map((h) => [h.text, h.format, i.source, h.pass, String(i.ms ?? '')]));
    if (rows.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv =
      '\uFEFF' +
      ['value,format,source,engine pass,time ms', ...rows.map((r) => r.map(esc).join(','))].join(
        '\r\n',
      );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bulk-barcode-scan-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [scanItems]);

  // Show first 10 as preview
  const previewItems = useMemo(() => generated.slice(0, 10), [generated]);
  const okCount = useMemo(() => generated.filter((b) => b.ok).length, [generated]);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection
          className="relative scroll-clip bg-background"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            {/* Title bar — Blueprint Bench parity: brand icon tile beside the H1 */}
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                <Barcode className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                  Bulk Barcode Generator
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed max-w-xl">
                  Generate 100+ Barcodes at Once — Paste a list (one barcode per line) or upload a CSV. Pick a type, set the scale, hit Generate.
                </p>
              </div>
            </div>
            <div className="mt-1 flex shrink-0 items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <StarButton />
            </div>
            </div>
          </div>
        </ScrollFadeSection>


        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: BULK TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="qre-grid scroll-mt-14" id="bulk-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  {/* Mode switch — Generate | Scan */}
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1" role="tablist" aria-label="Bulk barcode tool mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={toolMode === 'generate'}
                        onClick={() => setToolMode('generate')}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 text-xs font-bold transition-all ${toolMode === 'generate' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <Zap className="h-3.5 w-3.5" /> Generate barcodes
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={toolMode === 'scan'}
                        onClick={() => setToolMode('scan')}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 text-xs font-bold transition-all ${toolMode === 'scan' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <ScanLine className="h-3.5 w-3.5" /> Scan barcodes
                      </button>
                    </div>
                    {toolMode === 'scan' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBeepOn((v) => !v)}
                          aria-pressed={beepOn}
                          title={beepOn ? 'Beep on scan — on' : 'Beep on scan — off'}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${beepOn ? 'border-border bg-background text-foreground' : 'border-border bg-muted/40 text-muted-foreground'}`}
                        >
                          {beepOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Beep
                        </button>
                        <button
                          type="button"
                          onClick={() => setMultiMode((v) => !v)}
                          aria-pressed={multiMode}
                          title="Scan every region of the image — finds multiple barcodes per photo (slower)"
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${multiMode ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}`}
                        >
                          <Layers className="h-3.5 w-3.5" /> Multi-code
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Error */}
                  {(toolMode === 'generate' ? error : scanError) && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{toolMode === 'generate' ? error : scanError}</p>
                      </div>
                    </div>
                  )}

                  {toolMode === 'generate' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                    {/* ── Left: data input ── */}
                    <div className="lg:col-span-2 space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label htmlFor="bulk-data" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <FileSpreadsheet className="h-4 w-4" /> Barcode Data
                            <Badge variant="secondary" className="ml-1 text-[10px] font-mono">
                              {dataCount} value{dataCount === 1 ? '' : 's'}
                            </Badge>
                          </Label>
                          <div className="flex gap-1.5">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".csv,.txt,text/csv,text/plain"
                              onChange={handleFileUpload}
                              className="hidden"
                              id="bulk-csv-upload"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                              className="h-8 text-xs"
                            >
                              <Upload className="h-3.5 w-3.5 mr-1.5" /> Upload CSV
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                userEditedRef.current = false;
                                setDataText('');
                              }}
                              className="h-8 text-xs"
                            >
                              Clear
                            </Button>
                          </div>
                        </div>
                        <Textarea
                          id="bulk-data"
                          value={dataText}
                          onChange={(e) => {
                            userEditedRef.current = true;
                            setDataText(e.target.value);
                          }}
                          placeholder={'Enter one barcode value per line\nABC-001\nABC-002\nABC-003\n...'}
                          className="text-xs font-mono h-44 sm:h-56 resize-y"
                          spellCheck={false}
                        />
                        <p className="mt-2 text-[10px] text-muted-foreground/70">
                          {currentType ? `Format: ${currentType.hint}` : 'One barcode value per line. Empty lines and whitespace are stripped.'}
                        </p>
                      </div>

                      {/* Preview grid */}
                      {previewItems.length > 0 && (
                        <div>
                          <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <ImageIcon className="h-3.5 w-3.5" /> Preview
                            <span className="text-muted-foreground/60 normal-case font-medium">
                              (first 10 of {generated.length})
                            </span>
                          </div>
                          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                            {previewItems.map((b, i) => (
                              <div
                                key={i}
                                className={`aspect-square rounded border bg-white p-0.5 flex items-center justify-center overflow-hidden ${
                                  b.ok ? 'border-border/60' : 'border-red-300'
                                }`}
                                title={b.ok ? b.data : b.error}
                              >
                                {b.ok && b.dataUrl ? (
                                  <img
                                    src={b.dataUrl}
                                    alt={b.data}
                                    className="max-w-full max-h-full object-contain"
                                  />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-red-500" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ── Right: settings + actions ── */}
                    <div className="space-y-4">
                      {/* Barcode type */}
                      <div>
                        <Label htmlFor="bulk-type" className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
                          <Barcode className="h-4 w-4" /> Barcode Type
                        </Label>
                        <select
                          id="bulk-type"
                          value={selectedType}
                          onChange={(e) => setSelectedType(e.target.value)}
                          className="w-full h-10 rounded-md border border-input bg-background px-3 text-xs font-medium"
                        >
                          {BARCODE_CATEGORIES.map((cat) => (
                            <optgroup key={cat.label} label={cat.label}>
                              {cat.types.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {currentType && (
                          <p className="mt-1.5 text-[10px] text-muted-foreground/70 leading-tight">
                            {currentType.desc}
                          </p>
                        )}
                      </div>

                      {/* Scale */}
                      <div>
                        <Label htmlFor="bulk-scale" className="text-xs font-bold text-foreground mb-2 block">
                          Scale (Resolution)
                        </Label>
                        <div className="flex items-center gap-2">
                          <input
                            id="bulk-scale"
                            type="range"
                            min={1}
                            max={10}
                            value={scale}
                            onChange={(e) => setScale(parseInt(e.target.value, 10))}
                            className="flex-1 h-2 cursor-pointer accent-primary"
                          />
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            value={scale}
                            onChange={(e) => setScale(Math.min(10, Math.max(1, parseInt(e.target.value || '3', 10) || 3)))}
                            className="w-16 h-9 text-xs"
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground/70">
                          Higher scale = sharper PNG, larger file size.
                        </p>
                      </div>

                      {/* Generate */}
                      <Button
                        onClick={handleGenerate}
                        disabled={generating || !bwipReady || dataCount === 0}
                        className="w-full h-11 font-semibold"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating…
                          </>
                        ) : (
                          <>
                            <Zap className="h-4 w-4 mr-2" /> Generate {dataCount > 0 ? dataCount : ''} Barcode{dataCount === 1 ? '' : 's'}
                          </>
                        )}
                      </Button>

                      {/* Progress */}
                      {generating && (
                        <div className="rounded-lg border border-border/40 bg-card p-3">
                          <div className="flex items-center justify-between text-[10px] font-mono text-foreground mb-1.5">
                            <span>
                              Processing {progress.current} of {progress.total}…
                            </span>
                            <span>{progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to transition-all duration-150"
                              style={{
                                width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Result summary + downloads */}
                      {generated.length > 0 && !generating && (
                        <div className="rounded-lg border border-border/40 bg-card p-3 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Generated</span>
                            <span className="font-mono font-bold text-foreground">{okCount}/{generated.length}</span>
                          </div>
                          {okCount < generated.length && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed">
                              {generated.length - okCount} barcode{generated.length - okCount === 1 ? '' : 's'} failed to render — likely invalid data for the selected type.
                            </p>
                          )}
                          <div className="flex flex-col gap-2 pt-1">
                            <Button
                              onClick={handleDownloadZip}
                              disabled={okCount === 0 || zipping}
                              size="sm"
                              className="w-full h-9"
                            >
                              {zipping ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Archive className="h-4 w-4 mr-2" />
                              )}
                              Download ZIP ({okCount} PNGs)
                            </Button>
                            <Button
                              onClick={handleDownloadGridPdf}
                              disabled={okCount === 0 || pdfing}
                              variant="outline"
                              size="sm"
                              className="w-full h-9"
                            >
                              {pdfing ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Grid3x3 className="h-4 w-4 mr-2" />
                              )}
                              Download Grid PDF
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {toolMode === 'scan' && (
                  <div className="space-y-4">
                    {/* Engine chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px] font-mono">All 1D + 2D formats auto-detected</Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono">Damaged &amp; low-quality rescue</Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono">Unlimited · on-device</Badge>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                      {/* Left: input tabs */}
                      <div className="lg:col-span-2">
                        <Tabs value={scanTab} onValueChange={(v) => setScanTab(v as typeof scanTab)}>
                          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 bg-muted/40 p-1 sm:grid-cols-5">
                            <TabsTrigger value="upload" className="min-h-[40px] gap-1.5 text-xs"><Upload className="h-3.5 w-3.5" /> Upload</TabsTrigger>
                            <TabsTrigger value="camera" className="min-h-[40px] gap-1.5 text-xs"><Camera className="h-3.5 w-3.5" /> Camera</TabsTrigger>
                            <TabsTrigger value="url" className="min-h-[40px] gap-1.5 text-xs"><Link2 className="h-3.5 w-3.5" /> Paste URL</TabsTrigger>
                            <TabsTrigger value="keyboard" className="min-h-[40px] gap-1.5 text-xs"><Keyboard className="h-3.5 w-3.5" /> Keyboard</TabsTrigger>
                            <TabsTrigger value="bulk" className="min-h-[40px] gap-1.5 text-xs"><FolderOpen className="h-3.5 w-3.5" /> Bulk</TabsTrigger>
                          </TabsList>

                          {/* ── Upload tab ── */}
                          <TabsContent value="upload" className="mt-3">
                            <div
                              role="button"
                              tabIndex={0}
                              aria-label="Drop barcode images here or click to browse"
                              onClick={() => scanInputRef.current?.click()}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  scanInputRef.current?.click();
                                }
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setScanDragging(true);
                              }}
                              onDragLeave={() => setScanDragging(false)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setScanDragging(false);
                                addScanFiles(e.dataTransfer.files);
                              }}
                              className={`flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${scanDragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 hover:bg-muted/40'}`}
                            >
                              <Upload className="h-6 w-6 text-muted-foreground" />
                              <p className="text-xs font-semibold text-foreground">Drop barcode images here — unlimited</p>
                              <p className="max-w-sm text-[10px] leading-relaxed text-muted-foreground">
                                PNG, JPG, WebP, GIF, BMP. Every format is auto-detected — clean scans, photos, screenshots, damaged and low-quality images. You can also paste a screenshot with Ctrl+V.
                              </p>
                            </div>
                            <input
                              ref={scanInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                addScanFiles(e.target.files);
                                e.target.value = '';
                              }}
                              aria-hidden="true"
                            />
                          </TabsContent>

                          {/* ── Bulk tab: whole-folder mass scanning ── */}
                          <TabsContent value="bulk" className="mt-3">
                            <div className="space-y-3">
                              <div
                                role="button"
                                tabIndex={0}
                                aria-label="Drop a folder of barcode images or click to choose"
                                onClick={() => bulkFolderRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    bulkFolderRef.current?.click();
                                  }
                                }}
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  setScanDragging(true);
                                }}
                                onDragLeave={() => setScanDragging(false)}
                                onDrop={addBulkDrop}
                                className={`flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${scanDragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 hover:bg-muted/40'}`}
                              >
                                <FolderOpen className="h-7 w-7 text-muted-foreground" />
                                <p className="text-xs font-semibold text-foreground">Drop an entire folder of barcode images — unlimited</p>
                                <p className="max-w-md text-[10px] leading-relaxed text-muted-foreground">
                                  Every image inside — including subfolders — is queued automatically and decoded one by one through the damage-rescue engine. Results list every code with value, format, engine pass and timing. 100% on-device, nothing uploads.
                                </p>
                                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                                  <Button type="button" size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); bulkFolderRef.current?.click(); }} className="min-h-[36px]">
                                    <FolderOpen className="h-3.5 w-3.5 mr-1.5" /> Choose folder
                                  </Button>
                                  <Button type="button" size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); bulkFilesRef.current?.click(); }} className="min-h-[36px]">
                                    <Upload className="h-3.5 w-3.5 mr-1.5" /> Choose files
                                  </Button>
                                </div>
                              </div>
                              {scanning && scanStats.total > 0 && (
                                <div className="space-y-1">
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full bg-primary transition-all duration-300"
                                      style={{ width: `${Math.round(((scanStats.total - scanStats.pending) / Math.max(scanStats.total, 1)) * 100)}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-muted-foreground">
                                    Scanning {scanStats.total - scanStats.pending}/{scanStats.total} — {scanStats.unique} unique code{scanStats.unique === 1 ? '' : 's'} found so far
                                  </p>
                                </div>
                              )}
                              <input
                                ref={(el) => {
                                  bulkFolderRef.current = el;
                                  if (el) {
                                    el.setAttribute('webkitdirectory', '');
                                    el.setAttribute('directory', '');
                                  }
                                }}
                                type="file"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  addScanFiles(e.target.files);
                                  e.target.value = '';
                                }}
                                aria-hidden="true"
                              />
                              <input
                                ref={bulkFilesRef}
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  addScanFiles(e.target.files);
                                  e.target.value = '';
                                }}
                                aria-hidden="true"
                              />
                            </div>
                          </TabsContent>

                          {/* ── Camera tab ── */}
                          <TabsContent value="camera" className="mt-3">
                            <div className="relative overflow-hidden rounded-lg border border-border bg-black">
                              <video ref={videoRef} className="aspect-video w-full object-cover" playsInline muted />
                              {cameraActive && (
                                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-transparent via-primary to-transparent opacity-70" />
                              )}
                              {(!cameraActive || cameraStarting) && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-center">
                                  <Camera className="h-6 w-6 text-muted-foreground" />
                                  <p className="text-xs text-muted-foreground">{cameraStarting ? 'Starting camera…' : 'Camera preview'}</p>
                                </div>
                              )}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              {!cameraActive ? (
                                <Button type="button" size="sm" onClick={() => void startScanCamera()} disabled={cameraStarting} className="min-h-[40px]">
                                  {cameraStarting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                                  {cameraStarting ? 'Starting…' : 'Start camera'}
                                </Button>
                              ) : (
                                <Button type="button" size="sm" variant="outline" onClick={stopScanCamera} className="min-h-[40px]">
                                  <Square className="h-3.5 w-3.5" /> Stop
                                </Button>
                              )}
                              <Button type="button" size="sm" variant="ghost" onClick={flipScanCamera} disabled={cameraStarting} className="min-h-[40px]" title={facingMode === 'environment' ? 'Switch to front camera' : 'Switch to rear camera'}>
                                <SwitchCamera className="h-3.5 w-3.5" /> Flip
                              </Button>
                              <p className="text-[10px] text-muted-foreground">Point at any barcode — each unique read is captured automatically with a beep.</p>
                            </div>
                            {cameraError && (
                              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
                                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {cameraError}
                              </p>
                            )}
                          </TabsContent>

                          {/* ── Paste URL tab ── */}
                          <TabsContent value="url" className="mt-3 space-y-2">
                            <Label htmlFor="scan-url" className="text-xs font-bold text-foreground">Image URLs — one per line</Label>
                            <Textarea
                              id="scan-url"
                              value={urlText}
                              onChange={(e) => setUrlText(e.target.value)}
                              placeholder={'https://example.com/label.png\nhttps://example.com/shelf-photo.jpg'}
                              className="h-28 text-xs font-mono resize-y"
                              spellCheck={false}
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <Button type="button" size="sm" onClick={addScanUrls} disabled={scanning} className="min-h-[40px]">
                                <Download className="h-3.5 w-3.5 mr-1" /> Fetch &amp; scan
                              </Button>
                              <p className="max-w-xs text-[10px] leading-relaxed text-muted-foreground">Images are fetched directly by your browser — hosts that block cross-origin requests (CORS) are reported per line.</p>
                            </div>
                          </TabsContent>

                          {/* ── Keyboard HID tab ── */}
                          <TabsContent value="keyboard" className="mt-3 space-y-2">
                            <Label htmlFor="scan-hid" className="text-xs font-bold text-foreground">USB / Bluetooth HID scanner input</Label>
                            <Input
                              id="scan-hid"
                              ref={hidInputRef}
                              value={hidValue}
                              onChange={(e) => setHidValue(e.target.value)}
                              onKeyDown={handleHidKeyDown}
                              placeholder="Click here, then pull the scanner trigger — Enter captures the code"
                              className="h-11 font-mono text-sm"
                              autoComplete="off"
                            />
                            <p className="text-[10px] leading-relaxed text-muted-foreground">
                              Works with any USB or Bluetooth scanner that emulates a keyboard (Honeywell, Zebra, Datalogic, Netum…). Pull the trigger — each Enter lands the value in the results with a beep.
                            </p>
                          </TabsContent>
                        </Tabs>
                      </div>

                      {/* Right: summary + actions */}
                      <div className="space-y-3">
                        <div className="rounded-lg border border-border/40 bg-card p-3">
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="rounded-md bg-muted/40 p-2">
                              <div className="font-mono text-lg font-bold text-foreground">{scanStats.total}</div>
                              <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Scanned</div>
                            </div>
                            <div className="rounded-md bg-muted/40 p-2">
                              <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{scanStats.unique}</div>
                              <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Unique codes</div>
                            </div>
                            <div className="rounded-md bg-muted/40 p-2">
                              <div className="font-mono text-sm font-bold text-foreground">{scanStats.decoded}/{scanStats.total}</div>
                              <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Decoded</div>
                            </div>
                            <div className="rounded-md bg-muted/40 p-2">
                              <div className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400">{scanStats.fails}</div>
                              <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Failed</div>
                            </div>
                          </div>
                          {scanStats.pending > 0 && (
                            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                              <Loader2 className="h-3 w-3 animate-spin" /> {scanStats.pending} in queue — processing in the background
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-2">
                          {scanning && (
                            <Button type="button" variant="outline" size="sm" onClick={handleScanCancel} className="min-h-[40px]">
                              <Square className="h-3.5 w-3.5 mr-1.5" /> Stop after current
                            </Button>
                          )}
                          {!scanning && scanStats.pending > 0 && (
                            <Button type="button" size="sm" onClick={handleScanResume} className="min-h-[40px]">
                              <Play className="h-3.5 w-3.5 mr-1.5" /> Resume scan
                            </Button>
                          )}
                          <Button type="button" size="sm" onClick={() => void copyText(scanStats.uniqueValues.join('\n'), null)} disabled={scanStats.unique === 0} className="min-h-[40px]">
                            {copiedAll ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                            {copiedAll ? 'Copied' : `Copy all unique (${scanStats.unique})`}
                          </Button>
                          <Button type="button" size="sm" variant="outline" onClick={handleScanCsv} disabled={scanStats.hits === 0} className="min-h-[40px]">
                            <FileDown className="h-3.5 w-3.5 mr-1.5" /> Download CSV
                          </Button>
                          <Button type="button" size="sm" variant="ghost" onClick={handleScanClear} disabled={scanItems.length === 0} className="min-h-[40px]">
                            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Clear results
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Results list */}
                    {scanItems.length > 0 && (
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">Results</div>
                          {scanItems.length > 150 && !showAllScan && (
                            <button type="button" onClick={() => setShowAllScan(true)} className="text-[10px] font-bold text-primary hover:underline">
                              Showing 150 of {scanItems.length} — show all
                            </button>
                          )}
                        </div>
                        <div className="hidden grid-cols-[13rem_1fr_5.5rem] gap-3 border-b border-border px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground sm:grid">
                          <span>Source</span>
                          <span>Decoded result</span>
                          <span className="text-right">Status</span>
                        </div>
                        <div className="max-h-96 divide-y divide-border/60 overflow-y-auto rounded-lg border-border sm:rounded-t-none sm:border-t-0">
                          {(showAllScan ? scanItems : scanItems.slice(0, 150)).map((item) => (
                            <div key={item.id} className="grid grid-cols-[auto_1fr] items-start gap-3 px-3 py-2 sm:grid-cols-[13rem_1fr_5.5rem]">
                              {item.thumb ? (
                                <img src={item.thumb} alt="" className="h-10 w-10 shrink-0 rounded border border-border/60 bg-white object-contain" />
                              ) : (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border/60 bg-muted/40 text-muted-foreground">
                                  {item.kind === 'camera' ? <Camera className="h-4 w-4" /> : item.kind === 'keyboard' ? <Keyboard className="h-4 w-4" /> : item.kind === 'url' ? <Link2 className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div className="truncate text-[11px] font-semibold text-foreground">{item.source}</div>
                                {item.status === 'pending' && <div className="text-[10px] text-muted-foreground">Queued…</div>}
                                {item.status === 'working' && (
                                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                    <Loader2 className="h-3 w-3 animate-spin" /> Decoding…
                                  </div>
                                )}
                                {item.status === 'fail' && (
                                  <div className="text-[10px] leading-relaxed text-amber-600 dark:text-amber-400">{item.error}</div>
                                )}
                                {item.status === 'done' && (
                                  <div className="space-y-0.5">
                                    {item.hits.length === 0 && <div className="text-[10px] text-muted-foreground">No barcode found</div>}
                                    {item.hits.map((h) => (
                                      <div key={`${h.format}|${h.text}`} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="break-all font-mono text-[11px] text-foreground">{h.text}</span>
                                        <Badge variant="secondary" className="text-[9px] font-mono">{h.format}</Badge>
                                        <button
                                          type="button"
                                          onClick={() => void copyText(h.text, item.id)}
                                          className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                          aria-label={`Copy ${h.text}`}
                                          title="Copy value"
                                        >
                                          {copiedId === item.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                        </button>
                                        {item.ms != null && <span className="font-mono text-[9px] text-muted-foreground">{item.ms} ms</span>}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="hidden items-center justify-end gap-1.5 sm:flex">
                                {item.status === 'done' && item.hits.length > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"><Check className="h-3 w-3" /> OK</span>
                                )}
                                {item.status === 'done' && item.hits.length === 0 && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400"><AlertCircle className="h-3 w-3" /> Miss</span>
                                )}
                                {item.status === 'fail' && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400"><AlertCircle className="h-3 w-3" /> Fail</span>
                                )}
                                {item.status === 'working' && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Scan</span>
                                )}
                                {item.status === 'pending' && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Queue</span>
                                )}
                                {item.ms != null && <span className="font-mono text-[9px] text-muted-foreground">{item.ms}ms</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Bulk barcode generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/bulk-barcode.webp"
                  alt="Free bulk barcode generator creating hundreds of barcodes at once from CSV data — batch EAN-13, UPC-A, Code 128 download as ZIP"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: paste CSV data or a list of values and generate hundreds of barcodes at once. Download as ZIP of PNGs or a single grid PDF. 100% browser-based.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList title="The Best Free Bulk Barcode Generator" sub="More types than most paid bulk generators. CSV upload, ZIP download, grid PDF — all free." features={FEATURE_CARDS} band="light" />



        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps title="Generate 100 Barcodes in 3 Steps" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />



        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList title="Bulk Barcodes for Every Industry" sub="From retail catalogs to event tickets — generate the right barcodes in bulk for any workflow." useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />



        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to bulk barcode generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Bulk Barcode Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about bulk barcode generation, CSV input, and how to make hundreds of barcodes at once free.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a Bulk Barcode Generator?</h3>
                <p>
                  A <strong>bulk barcode generator</strong> is a tool that takes many barcode values at once and
                  makes one barcode picture for each value. Instead of typing one value, clicking generate, and
                  downloading one barcode at a time, you can paste a list of 100 or 1,000 values and the tool
                  makes a barcode for every line. This saves a lot of time when you need many barcodes for
                  products, boxes, tickets, or labels.
                </p>
                <p>
                  Think of it like a copy machine for barcodes. You give the tool a big list of numbers, and it
                  gives you back a folder of barcode pictures, ready to print. You do not need to install
                  anything or sign up. You just open the page in your browser, paste your list, pick a barcode
                  type, and click a button.
                </p>

                <h3>Why Use Our Free Bulk Barcode Generator?</h3>
                <p>Here are five reasons people choose our tool:</p>
                <ul>
                  <li>
                    <strong>Hundreds of barcodes at once.</strong> Paste a list with 100, 500, or 1,000 lines and
                    the tool makes one barcode for every line in a single click.
                  </li>
                  <li>
                    <strong>CSV input.</strong> You can paste your list right into a text box, or upload a CSV
                    file from Excel, Google Sheets, or your inventory system.
                  </li>
                  <li>
                    <strong>Download as ZIP or grid PDF.</strong> Get one PNG per barcode in a ZIP folder, or one
                    big PDF with all barcodes laid out in rows and columns for printing.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No data leaves your
                    computer. Every barcode is drawn right inside your browser.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Make as many batches as you want. No watermarks. No
                    hidden fees. No limit on the number of barcodes per day.
                  </li>
                </ul>

                <h3>How Bulk Barcode Generation Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses a small open-source library called <strong>bwip-js</strong>.
                  This library knows the rules for more than 100 different barcode types. When you give the tool
                  a list of values, it does three things for every line:
                </p>
                <p>
                  First, it reads the value and checks the barcode type you picked. Second, it draws the
                  barcode on a small canvas using the rules for that type. Third, it turns the canvas into a
                  PNG picture. After every line is drawn, the tool bundles all the PNGs into one ZIP folder and
                  also lays them out in a grid PDF.
                </p>
                <p>
                  All of this happens inside your browser. The list of values never gets sent to a server. That
                  means your product codes, ticket numbers, or asset tags stay private on your own computer.
                </p>

                <h3>Step-by-Step: Using the Bulk Barcode Generator</h3>
                <p>Follow these four steps to make a big batch of barcodes:</p>
                <ol>
                  <li>
                    <strong>Paste your list of values or upload a CSV.</strong> Put one value on each line in
                    the text box, or click the Upload CSV button and pick a CSV file with one value in the first
                    column.
                  </li>
                  <li>
                    <strong>Pick a barcode type.</strong> Choose from Code 128, EAN-13, UPC-A, ITF-14, Data
                    Matrix, PDF417, and 100+ more. Each type has its own rules for length and characters.
                  </li>
                  <li>
                    <strong>Set the output format.</strong> Pick ZIP for one PNG per barcode, or pick Grid PDF
                    for a single print-ready file. You can also pick both.
                  </li>
                  <li>
                    <strong>Click Generate and download.</strong> The tool draws every barcode in your browser
                    and bundles them into a ZIP or PDF. Then your browser saves the file to your downloads
                    folder.
                  </li>
                </ol>

                <h3>Real-World Examples of Bulk Barcode Generation</h3>
                <p>Here are three real jobs where a bulk generator saves hours of work:</p>
                <ul>
                  <li>
                    <strong>100 product EAN-13s for a small shop.</strong> A small grocery store gets 100 new
                    items. The owner pastes 100 EAN-13 numbers into the tool, picks EAN-13, and gets a ZIP of
                    100 PNGs. Each one is ready to print on a sticky label.
                  </li>
                  <li>
                    <strong>1,000 SSCC-18s for a warehouse.</strong> A warehouse ships 1,000 pallets a week.
                    Each pallet needs a unique SSCC-18 label. The team uploads a CSV of 1,000 numbers, picks
                    SSCC-18, and downloads a single grid PDF. Print one page, cut, and stick.
                  </li>
                  <li>
                    <strong>500 asset tag Code 128s for an office.</strong> An office tags 500 laptops and
                    chairs. The IT team pastes a list like <code>LAP-001</code> through <code>LAP-500</code>,
                    picks Code 128, and downloads a ZIP. Each PNG goes onto an asset tag sticker.
                  </li>
                </ul>

                <h3>Who Uses a Bulk Barcode Generator? Industries and Roles</h3>
                <p>Lots of people need many barcodes at the same time. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Retail — product labels.</strong> Stores that add new SKUs every week use bulk
                    EAN-13 or UPC-A generators to print price tags and shelf labels.
                  </li>
                  <li>
                    <strong>Logistics — pallet labels.</strong> Shipping companies print SSCC-18 labels for
                    every pallet. A bulk tool makes 500 labels in one batch.
                  </li>
                  <li>
                    <strong>Manufacturing — asset tags.</strong> Factories tag tools, machines, and parts with
                    Code 128 or Code 39 barcodes. One CSV can tag a whole factory floor.
                  </li>
                  <li>
                    <strong>Education — student IDs.</strong> Schools print student ID cards with a unique
                    Code 39 barcode for every student. Upload a CSV of student numbers and get all barcodes at
                    once.
                  </li>
                  <li>
                    <strong>Events — ticket barcodes.</strong> Event organizers make 1,000 tickets for a
                    festival. Each ticket gets a unique Code 128 barcode so the gate scanner can check them in
                    one by one.
                  </li>
                </ul>

                <h3>Bulk Barcode Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about bulk barcodes. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Bulk</strong></dt>
                    <dd>Doing many things at once. In barcodes, bulk means making 100 or more barcodes in one
                    batch instead of one at a time.</dd>
                  </div>
                  <div>
                    <dt><strong>CSV</strong></dt>
                    <dd>Short for Comma-Separated Values. A CSV is a plain text file with one row of data per
                    line. Excel and Google Sheets can open and save CSV files.</dd>
                  </div>
                  <div>
                    <dt><strong>ZIP Archive</strong></dt>
                    <dd>A ZIP is one file that holds many files inside. Our tool bundles one PNG per barcode
                    into a single ZIP so you only download one file.</dd>
                  </div>
                  <div>
                    <dt><strong>Grid PDF</strong></dt>
                    <dd>A single PDF page with many barcodes laid out in rows and columns. You print the page
                    once and cut the barcodes apart.</dd>
                  </div>
                  <div>
                    <dt><strong>Sequence</strong></dt>
                    <dd>A list of numbers that go up by one each line, like 001, 002, 003. Useful when you
                    need barcodes for a series of items.</dd>
                  </div>
                  <div>
                    <dt><strong>Prefix</strong></dt>
                    <dd>A short code added at the start of every value, like <code>SKU-</code> before each
                    product number. Saves typing when every barcode shares the same start.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your barcodes will scan cleanly every time:</p>
                <ul>
                  <li>
                    <strong>Validate check digits first.</strong> EAN-13, UPC-A, ITF-14, and SSCC-18 all use a
                    final check digit. If your numbers are wrong, the barcodes will not scan. Use our
                    check-digit calculator first.
                  </li>
                  <li>
                    <strong>Use sequential numbers when possible.</strong> A clean list like 001 to 500 is easy
                    to manage and easy to track. Random numbers are harder to audit later.
                  </li>
                  <li>
                    <strong>Pick a high-resolution format for printing.</strong> PNG at 300 DPI or higher looks
                    sharp on a printed label. Low-resolution barcodes may blur and fail to scan.
                  </li>
                  <li>
                    <strong>Test a small batch first.</strong> Run 10 barcodes before you run 1,000. Confirm
                    the type, size, and check digits look right, then scale up.
                  </li>
                  <li>
                    <strong>Organize files by category.</strong> Group your CSVs by product line, warehouse, or
                    month. This makes it easy to find the right ZIP later.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most bulk barcode problems:</p>
                <ul>
                  <li>
                    <strong>Wrong barcode type for the data.</strong> EAN-13 needs exactly 12 digits (plus a
                    check digit). Code 128 takes letters and numbers. Picking the wrong type means broken
                    barcodes.
                  </li>
                  <li>
                    <strong>Too many barcodes in one batch.</strong> Browsers have memory limits. If you try
                    to draw 10,000 barcodes at once, the page may freeze. Keep batches under 500 to be safe.
                  </li>
                  <li>
                    <strong>Missing check digits.</strong> If you paste EAN-13 numbers without the final check
                    digit, the tool will reject them. Always include the full, valid number.
                  </li>
                  <li>
                    <strong>Wrong CSV format.</strong> The CSV must have one value per line in the first column.
                    Extra columns, header rows, or stray commas can confuse the parser.
                  </li>
                </ul>

                <h3>Bulk Barcode Generator vs Single Generation</h3>
                <p>
                  A <strong>single barcode generator</strong> is great when you need one or two barcodes. You
                  type a value, see the preview, tweak the size, and download. It is fast and visual. The
                  downside is that you have to repeat every step for each new barcode, which is slow if you
                  need 100 of them.
                </p>
                <p>
                  A <strong>bulk barcode generator</strong> is the better choice when you need many barcodes
                  at once. You paste a list once, pick a type once, and click once. You get a ZIP or PDF with
                  every barcode inside. The trade-off is that you do not see a live preview for each one — so
                  always run a small test batch first to make sure the type and size are right. Most teams use
                  both tools: the single generator to design and test, then the bulk tool to print the final
                  batch.
                </p>

                <h3>Ready to Generate Barcodes in Bulk?</h3>
                <p>
                  You now know what a bulk barcode generator is, how it works, who uses it, and what mistakes
                  to avoid. The next step is to try it yourself. Open the tool above, paste your list of
                  values, pick a barcode type, and click Generate. In a few seconds you will have a ZIP of
                  PNGs or a grid PDF with every barcode ready to print. It is free, private, and runs fully
                  inside your browser.
                </p>
                <p>
                  <a href="#bulk-tool">Jump back to the bulk generator above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: RELATED BARCODE TOOLS
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedBarcodeTools currentHref="/bulk-barcode/" />


        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Generate in Bulk?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              {TOTAL_BARCODE_TYPES}+ barcode types. ZIP of PNGs and grid PDF export. No watermark, no account needed.
            </p>
            <a
              href="#bulk-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Zap className="h-4 w-4" /> Start Bulk Generate
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Need a single barcode?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the Single Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-labels/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Avery Label Generator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
