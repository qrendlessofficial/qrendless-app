'use client';

import { useState, useCallback, useRef, useEffect, useMemo, type DragEvent } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  Building2,
  Camera,
  Check,
  ClipboardList,
  Copy,
  Download,
  FileDown,
  FileText,
  Image as ImageIcon,
  Keyboard,
  Layers,
  Link2,
  Loader2,
  Package,
  Play,
  ScanLine,
  Settings2,
  Shield,
  Smartphone,
  Square,
  SwitchCamera,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
  FolderOpen,
} from '@/components/shared/sprite-icons';
import { ZX_FORMAT_NAMES } from '@/lib/barcode-decode';
import {
  decodeScanImage,
  startCameraRescue,
  fetchScanUrl,
  loadScanBlob,
  makeThumb,
  type ScanHit,
} from '@/lib/scan-engine';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Types ────────────────────────────────────────────────────────────────
/** One row in the results list (file / URL decode job or instant camera/HID hit). */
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
  /** Capture timestamp (Date.now) shown per row in the results list. */
  at: number;
}

/** Same-code cooldown in camera live mode (retail dedup — mirrors barcode-scanner). */
const SCAN_COOLDOWN_MS = 800;
/** Render cap for the results list — the rest stays one "show all" away. */
const RESULTS_RENDER_CAP = 150;

const KIND_LABEL: Record<ScanItem['kind'], string> = {
  file: 'File',
  url: 'URL',
  camera: 'Camera',
  keyboard: 'HID',
};

// ─── Marketing data ───────────────────────────────────────────────────────
const FEATURE_CARDS = [
  {
    icon: ScanLine,
    title: 'Four Input Channels',
    desc: 'Upload a folder of photos, scan live with the camera, paste image URLs, or fire a USB/Bluetooth HID scanner gun — every channel feeds one shared results list.',
  },
  {
    icon: Layers,
    title: 'Damage-Rescue Engine',
    desc: 'Contrast stretch, Otsu binarization, quiet-zone repair, 2x upscale, rotation, a ZBar second engine, and a dedicated Code 93 decoder rescue faded, sideways, and worn codes.',
  },
  {
    icon: ClipboardList,
    title: 'Tidy Bulk Results',
    desc: 'Every hit shows the decoded value, format, source, and timestamp — with duplicate flagging, per-row copy, and honest fail counts. Export everything to CSV or TXT.',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'Images are decoded on-device by ZXing and ZBar WebAssembly. Nothing is uploaded, no account is needed, and the whole queue never leaves your browser.',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Upload,
    title: '1. Pick a Channel',
    desc: 'Drop barcode photos into the Upload tab, open the Camera tab, paste image URLs one per line, or click the Keyboard tab and fire your scanner gun.',
  },
  {
    icon: Settings2,
    title: '2. Tune the Scan',
    desc: 'Toggle Beep for audible feedback on every hit. Switch on Multi-code to sweep every region of each photo when several barcodes share one image (slower but thorough).',
  },
  {
    icon: Download,
    title: '3. Copy or Export',
    desc: 'Watch the summary chips update live. Copy all unique codes with one click, or download the full run as a spreadsheet-friendly CSV or a plain TXT list.',
  },
];

const USE_CASES = [
  { icon: Camera, name: 'Stockroom Sweeps', desc: 'Photograph a shelf of boxed stock, drop the whole folder in, and get every EAN-13 / UPC-A in one CSV for your inventory sheet.' },
  { icon: Package, name: 'Receiving & Putaway', desc: 'Point the camera at inbound cartons and let the live mode collect SSCC / ITF-14 codes hands-free as each label enters the frame.' },
  { icon: Boxes, name: 'Asset Audits', desc: 'Walk the floor with a Bluetooth scanner gun in Keyboard mode — every trigger pull lands in the list, deduped and timestamped.' },
  { icon: Users, name: 'Library & Archive Intake', desc: 'Batch-scan Codabar / Code 39 spine labels from photos or a wand scanner and export the accession list to TXT in one pass.' },
  { icon: Building2, name: 'Manufacturing QC', desc: 'Verify Data Matrix codes on parts with Multi-code mode — the rescue ladder reads marked, low-contrast DPM surfaces that plain decoders miss.' },
  { icon: Smartphone, name: 'Ticket Gate Prep', desc: 'Screenshot whole sheets of PDF417 / Aztec tickets, paste them in, and pull every code out with duplicates flagged before the event.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the bulk barcode scanner free?',
    a: 'Yes. No signup, no API key, no watermark. Scan as many images, camera frames, URLs, or HID trigger pulls as you want — unlimited, free, right in your browser.',
  },
  {
    q: 'How do I scan many barcodes at once?',
    a: 'Four ways: drop a whole folder of photos into the Upload tab, sweep codes live with the Camera tab, paste image URLs one per line, or plug a USB/Bluetooth scanner into the Keyboard tab. Results from every channel pile into the same list.',
  },
  {
    q: 'Which barcode types can it read?',
    a: 'Every common 1D and 2D symbology is auto-detected — Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Interleaved 2 of 5, GS1-128, Data Matrix, PDF417, Aztec, and QR — with no type selection needed.',
  },
  {
    q: 'Can it read damaged or low-quality barcode photos?',
    a: 'Yes — that is what the rescue engine is for. When the standard decoder fails, the tool escalates through contrast stretching, Otsu binarization, synthetic quiet zones, 2x upscaling, 90/270-degree rotation, a ZBar second engine, a vertical median filter, and a dedicated Code 93 decoder. Failed images are counted honestly — never faked.',
  },
  {
    q: 'How does the keyboard (HID) mode work?',
    a: 'Most USB and Bluetooth barcode guns (Honeywell, Zebra, Datalogic, Netum and others) type into the focused field and press Enter. Click the field once, then pull the trigger — each scan lands in the results with a beep.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Images are decoded 100% on-device with ZXing and ZBar WebAssembly. Files, URLs, and scanned values never leave your browser, and CSV/TXT exports are generated client-side.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────
export default function BulkBarcodeScannerClient() {
  const [scanTab, setScanTab] = useState<'upload' | 'camera' | 'url' | 'keyboard'>('upload');
  const [scanItems, setScanItems] = useState<ScanItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [beepOn, setBeepOn] = useState(true);
  const [multiMode, setMultiMode] = useState(false);
  const [showAllScan, setShowAllScan] = useState(false);
  const [scanDragging, setScanDragging] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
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
  const cameraRescueStopRef = useRef<(() => void) | null>(null);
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
        return { id, kind: 'file', source: f.name || 'image', status: 'pending', hits: [], at: Date.now() };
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
      at: Date.now(),
    }));
    scanQueueRef.current.push(...items);
    setScanItems((prev) => [...prev, ...items]);
    setUrlText('');
    if (rejected > 0) setScanError(`${rejected} line${rejected === 1 ? '' : 's'} skipped — URLs must start with http:// or https://.`);
    void runScanQueue();
  }, [urlText, runScanQueue]);

  // Clipboard paste of screenshots into the Upload tab.
  useEffect(() => {
    if (scanTab !== 'upload') return;
    const onPaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith('image/'))) {
        e.preventDefault();
        addScanFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [scanTab, addScanFiles]);

  const stopScanCamera = useCallback(() => {
    cameraRescueStopRef.current?.();
    cameraRescueStopRef.current = null;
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
      // Instant cadence: ZXing default 500 ms -> 90 ms (5x faster first hit).
      const reader = new BrowserMultiFormatReader(undefined, 90);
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
              at: now,
            },
          ]);
          playBeep();
        },
      );
      setCameraActive(true);

      // Damage-rescue camera pass — catches worn / low-contrast / stylized
      // codes the live reader misses. Same ladder as the single QR scanner fix.
      cameraRescueStopRef.current?.();
      cameraRescueStopRef.current = startCameraRescue(
        () => videoRef.current as HTMLVideoElement | null,
        (hit) => {
          const now = Date.now();
          if (hit.text === lastCamTextRef.current && now - lastCamTimeRef.current < SCAN_COOLDOWN_MS)
            return;
          lastCamTextRef.current = hit.text;
          lastCamTimeRef.current = now;
          cameraCountRef.current += 1;
          const id = `s${++scanIdRef.current}`;
          setScanItems((prev) => [
            ...prev,
            {
              id,
              kind: 'camera' as const,
              source: `Camera #${cameraCountRef.current}`,
              status: 'done' as const,
              hits: [{ text: hit.text, format: hit.format, pass: hit.pass }],
              at: now,
            },
          ]);
          playBeep();
        },
      );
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
  // when the tab changes or the component unmounts.
  useEffect(() => {
    if (scanTab === 'camera') {
      void startScanCamera();
    } else {
      stopScanCamera();
    }
    return () => {
      stopScanCamera();
    };
  }, [scanTab, startScanCamera, stopScanCamera]);

  // Keyboard HID mode: focus the capture input when the tab opens.
  useEffect(() => {
    if (scanTab === 'keyboard') {
      const t = setTimeout(() => hidInputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [scanTab]);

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
          at: Date.now(),
        },
      ]);
      setHidValue('');
      playBeep();
    },
    [playBeep],
  );

  // Scan summary stats (memoized — drives the summary chips + exports).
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
      duplicates: hits.length - uniq.size,
      uniqueValues: Array.from(uniq),
    };
  }, [scanItems]);

  /** Values already decoded once before this row (scan order) — drives the dup flag. */
  const dupIndex = useMemo(() => {
    const seen = new Map<string, number>();
    const marks = new Set<string>();
    for (const item of scanItems) {
      if (item.status !== 'done') continue;
      item.hits.forEach((h, hi) => {
        const prior = seen.get(h.text) ?? 0;
        if (prior > 0) marks.add(`${item.id}|${hi}`);
        seen.set(h.text, prior + 1);
      });
    }
    return marks;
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

  const copyText = useCallback(async (text: string, key: string | null) => {
    try {
      await navigator.clipboard.writeText(text);
      if (key === null) {
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 1500);
      } else {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 1200);
      }
    } catch {
      setScanError('Clipboard blocked by the browser — select the value and copy manually.');
    }
  }, []);

  /** UTF-8 BOM CSV — Excel / Google Sheets safe (same convention as barcode-scanner). */
  const handleScanCsv = useCallback(() => {
    const rows = scanItems
      .filter((i) => i.status === 'done' && i.hits.length > 0)
      .flatMap((i) =>
        i.hits.map((h) => [h.text, h.format, i.source, h.pass, String(i.ms ?? ''), new Date(i.at).toISOString()]),
      );
    if (rows.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv =
      '\uFEFF' +
      ['value,format,source,engine pass,time ms,captured at', ...rows.map((r) => r.map(esc).join(','))].join(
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

  /** Plain TXT — one unique value per line, ready for any text workflow. */
  const handleScanTxt = useCallback(() => {
    if (scanStats.uniqueValues.length === 0) return;
    const txt = `${scanStats.uniqueValues.join('\r\n')}\r\n`;
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bulk-barcode-scan-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [scanStats.uniqueValues]);

  const visibleItems = useMemo(
    () => (showAllScan ? scanItems : scanItems.slice(0, RESULTS_RENDER_CAP)),
    [scanItems, showAllScan],
  );

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: THE SCANNER TOOL
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="qre-grid scroll-mt-14" id="scanner-tool">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="w-full">
            <Card className="border-border/40 shadow-sm">
              <CardContent className="p-4 sm:p-6">
                {/* Header row — engine chips + feedback toggles */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px] font-mono">All 1D + 2D formats auto-detected</Badge>
                    <Badge variant="secondary" className="text-[10px] font-mono">Damaged &amp; low-quality rescue</Badge>
                    <Badge variant="secondary" className="text-[10px] font-mono">Unlimited · on-device</Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBeepOn((v) => !v)}
                      aria-pressed={beepOn}
                      title={beepOn ? 'Beep on scan — on' : 'Beep on scan — off'}
                      className={`inline-flex min-h-[44px] sm:min-h-9 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${beepOn ? 'border-border bg-background text-foreground' : 'border-border bg-muted/40 text-muted-foreground'}`}
                    >
                      {beepOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Beep
                    </button>
                    <button
                      type="button"
                      onClick={() => setMultiMode((v) => !v)}
                      aria-pressed={multiMode}
                      title="Scan every region of the image — finds multiple barcodes per photo (slower)"
                      className={`inline-flex min-h-[44px] sm:min-h-9 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${multiMode ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}`}
                    >
                      <Layers className="h-3.5 w-3.5" /> Multi-code
                    </button>
                  </div>
                </div>

                {/* Error */}
                {scanError && (
                  <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{scanError}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                  {/* ── Left: input tabs ── */}
                  <div className="lg:col-span-2">
                    <Tabs value={scanTab} onValueChange={(v) => setScanTab(v as typeof scanTab)}>
                      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 bg-muted/40 p-1 sm:grid-cols-5">
                        <TabsTrigger value="upload" className="min-h-[44px] sm:min-h-10 gap-1.5 text-xs"><Upload className="h-3.5 w-3.5" /> Upload</TabsTrigger>
                        <TabsTrigger value="camera" className="min-h-[44px] sm:min-h-10 gap-1.5 text-xs"><Camera className="h-3.5 w-3.5" /> Camera</TabsTrigger>
                        <TabsTrigger value="url" className="min-h-[44px] sm:min-h-10 gap-1.5 text-xs"><Link2 className="h-3.5 w-3.5" /> Paste URL</TabsTrigger>
                        <TabsTrigger value="keyboard" className="min-h-[44px] sm:min-h-10 gap-1.5 text-xs"><Keyboard className="h-3.5 w-3.5" /> Keyboard</TabsTrigger>
                        <TabsTrigger value="bulk" className="min-h-[44px] sm:min-h-10 gap-1.5 text-xs"><FolderOpen className="h-3.5 w-3.5" /> Bulk</TabsTrigger>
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
                            <Button type="button" size="sm" onClick={() => void startScanCamera()} disabled={cameraStarting} className="min-h-[44px] sm:min-h-9">
                              {cameraStarting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                              {cameraStarting ? 'Starting…' : 'Start camera'}
                            </Button>
                          ) : (
                            <Button type="button" size="sm" variant="outline" onClick={stopScanCamera} className="min-h-[44px] sm:min-h-9">
                              <Square className="h-3.5 w-3.5" /> Stop
                            </Button>
                          )}
                          <Button type="button" size="sm" variant="ghost" onClick={flipScanCamera} disabled={cameraStarting} className="min-h-[44px] sm:min-h-9" title={facingMode === 'environment' ? 'Switch to front camera' : 'Switch to rear camera'}>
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
                          <Button type="button" size="sm" onClick={addScanUrls} disabled={scanning} className="min-h-[44px] sm:min-h-9">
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
                    </Tabs>
                  </div>

                  {/* ── Right: live queue status ── */}
                  <div className="space-y-3">
                    <div className="rounded-lg border border-border/40 bg-card p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-foreground mb-2">Queue</div>
                      {scanning || scanStats.pending > 0 ? (
                        <div className="space-y-2">
                          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {scanStats.pending} in queue — decoding one image at a time
                          </p>
                          {scanning && (
                            <Button type="button" variant="outline" size="sm" onClick={handleScanCancel} className="min-h-[44px] sm:min-h-9 w-full">
                              <Square className="h-3.5 w-3.5 mr-1.5" /> Stop after current
                            </Button>
                          )}
                          {!scanning && scanStats.pending > 0 && (
                            <Button type="button" size="sm" onClick={handleScanResume} className="min-h-[44px] sm:min-h-9 w-full">
                              <Play className="h-3.5 w-3.5 mr-1.5" /> Resume scan
                            </Button>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          Idle. Drop files, start the camera, paste URLs, or fire your scanner — every code lands in the Results list below.
                        </p>
                      )}
                    </div>
                    <p className="px-1 text-[10px] leading-relaxed text-muted-foreground/70">
                      Failed images are counted honestly — nothing is ever invented. Re-shoot or switch on Multi-code for hard photos.
                    </p>
                  </div>
                </div>

                {/* ═══ Results — summary chips, actions, tidy list ═══ */}
                <div className="mt-5 sm:mt-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
                      <ScanLine className="h-3.5 w-3.5" /> Results
                      {scanStats.total > 0 && (
                        <span className="font-medium normal-case text-muted-foreground/60">
                          ({scanStats.total} item{scanStats.total === 1 ? '' : 's'} · {scanStats.hits} value{scanStats.hits === 1 ? '' : 's'})
                        </span>
                      )}
                    </div>
                    {scanItems.length > RESULTS_RENDER_CAP && !showAllScan && (
                      <button
                        type="button"
                        onClick={() => setShowAllScan(true)}
                        className="min-h-[44px] sm:min-h-6 text-[10px] font-bold text-primary hover:underline"
                      >
                        Showing {RESULTS_RENDER_CAP} of {scanItems.length} — show all
                      </button>
                    )}
                  </div>

                  {scanItems.length === 0 ? (
                    /* Empty state */
                    <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center sm:p-8">
                      <ScanLine className="mx-auto h-7 w-7 text-muted-foreground/50" />
                      <p className="mt-2 text-xs font-semibold text-foreground">Nothing scanned yet</p>
                      <p className="mx-auto mt-1 max-w-md text-[11px] leading-relaxed text-muted-foreground">
                        Results pile up here from all four channels — mixed freely, in scan order, with duplicates flagged. Pick a channel above to start:
                      </p>
                      <div className="mx-auto mt-4 grid max-w-lg grid-cols-1 gap-2 text-left sm:grid-cols-2">
                        <div className="flex items-start gap-2 rounded-md border border-border/40 bg-background/60 p-2.5">
                          <Upload className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <p className="text-[10px] leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">Upload</span> — drop or paste a folder of barcode photos (PNG, JPG, WebP, GIF, BMP).</p>
                        </div>
                        <div className="flex items-start gap-2 rounded-md border border-border/40 bg-background/60 p-2.5">
                          <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <p className="text-[10px] leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">Camera</span> — sweep codes live; each unique read beeps and lands in the list.</p>
                        </div>
                        <div className="flex items-start gap-2 rounded-md border border-border/40 bg-background/60 p-2.5">
                          <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <p className="text-[10px] leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">Paste URL</span> — fetch images from http(s) links, one per line.</p>
                        </div>
                        <div className="flex items-start gap-2 rounded-md border border-border/40 bg-background/60 p-2.5">
                          <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <p className="text-[10px] leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">Keyboard</span> — fire a USB/Bluetooth HID scanner gun into the focused field.</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Summary chips */}
                      <div className="mb-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                          Total scanned <span className="font-mono font-bold text-foreground">{scanStats.total}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                          Unique found <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{scanStats.unique}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                          Duplicates filtered <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{scanStats.duplicates}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                          Failed to read <span className={`font-mono font-bold ${scanStats.fails > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>{scanStats.fails}</span>
                        </span>
                        {scanStats.pending > 0 && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" /> {scanStats.pending} in queue
                          </span>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="mb-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void copyText(scanStats.uniqueValues.join('\n'), null)}
                          disabled={scanStats.unique === 0}
                          className="min-h-[44px] sm:min-h-9"
                        >
                          {copiedAll ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                          {copiedAll ? 'Copied' : `Copy all unique (${scanStats.unique})`}
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={handleScanCsv} disabled={scanStats.hits === 0} className="min-h-[44px] sm:min-h-9">
                          <FileDown className="h-3.5 w-3.5 mr-1.5" /> Download CSV
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={handleScanTxt} disabled={scanStats.unique === 0} className="min-h-[44px] sm:min-h-9">
                          <FileText className="h-3.5 w-3.5 mr-1.5" /> Download TXT
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={handleScanClear} disabled={scanItems.length === 0} className="min-h-[44px] sm:min-h-9">
                          <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Clear results
                        </Button>
                      </div>

                      {/* Results list */}
                      <div className="max-h-[420px] overflow-y-auto rounded-lg border border-border bg-card lg:max-h-[480px] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent">
                        <ul className="divide-y divide-border/60">
                          {visibleItems.map((item) => {
                            const at = new Date(item.at);
                            const time = Number.isNaN(at.getTime())
                              ? ''
                              : at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                            return (
                              <li key={item.id} className="flex items-start gap-3 px-3 py-2.5 sm:px-4">
                                {item.thumb ? (
                                  <img src={item.thumb} alt="" className="h-10 w-10 shrink-0 rounded border border-border/60 bg-white object-contain" />
                                ) : (
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border/60 bg-muted/40 text-muted-foreground">
                                    {item.kind === 'camera' ? <Camera className="h-4 w-4" /> : item.kind === 'keyboard' ? <Keyboard className="h-4 w-4" /> : item.kind === 'url' ? <Link2 className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                                  </span>
                                )}
                                <div className="min-w-0 flex-1">
                                  {/* Meta line: source + channel + timestamp + multi-code count */}
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className="max-w-[14rem] truncate text-[11px] font-semibold text-foreground sm:max-w-xs" title={item.source}>
                                      {item.source}
                                    </span>
                                    <Badge variant="outline" className="px-1.5 py-0 text-[9px] font-mono">{KIND_LABEL[item.kind]}</Badge>
                                    {time && <span className="font-mono text-[9px] text-muted-foreground">{time}</span>}
                                    {item.status === 'done' && item.hits.length > 1 && (
                                      <Badge variant="secondary" className="px-1.5 py-0 text-[9px] font-mono">{item.hits.length} codes</Badge>
                                    )}
                                    {item.ms != null && <span className="font-mono text-[9px] text-muted-foreground/70">{item.ms} ms</span>}
                                  </div>

                                  {item.status === 'pending' && <div className="mt-0.5 text-[10px] text-muted-foreground">Queued…</div>}
                                  {item.status === 'working' && (
                                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                      <Loader2 className="h-3 w-3 animate-spin" /> Decoding…
                                    </div>
                                  )}
                                  {item.status === 'fail' && (
                                    <div className="mt-0.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-amber-600 dark:text-amber-400">
                                      <XCircle className="mt-0.5 h-3 w-3 shrink-0" /> {item.error}
                                    </div>
                                  )}
                                  {item.status === 'done' && (
                                    <div className="mt-1 space-y-1">
                                      {item.hits.length === 0 && <div className="text-[10px] text-muted-foreground">No barcode found</div>}
                                      {item.hits.map((h, hi) => {
                                        const isDup = dupIndex.has(`${item.id}|${hi}`);
                                        const rowKey = `${item.id}|${hi}`;
                                        return (
                                          <div key={rowKey} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                            <span className="break-all font-mono text-xs leading-snug text-foreground">{h.text}</span>
                                            <Badge variant="secondary" className="px-1.5 py-0 text-[9px] font-mono">{h.format}</Badge>
                                            {isDup && (
                                              <Badge variant="outline" className="px-1.5 py-0 text-[9px] font-mono text-amber-600 dark:text-amber-400">dup</Badge>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => void copyText(h.text, rowKey)}
                                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:min-h-[28px] sm:min-w-[28px]"
                                              aria-label={`Copy ${h.text}`}
                                              title="Copy value"
                                            >
                                              {copiedKey === rowKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                            </button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      {scanItems.length > RESULTS_RENDER_CAP && showAllScan && (
                        <button
                          type="button"
                          onClick={() => setShowAllScan(false)}
                          className="mt-2 min-h-[44px] text-[10px] font-bold text-primary hover:underline sm:min-h-6"
                        >
                          Collapse list
                        </button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: FEATURES
          ═══════════════════════════════════════════════════════════════════ */}
      <ScrollFadeSection className="bg-background">
        <FeatureList
          title="The Free Bulk Barcode Scanner"
          sub="Four input channels, a damage-rescue decode ladder, and one tidy results list — all free, all on-device."
          features={FEATURE_CARDS}
          band="light"
        />
      </ScrollFadeSection>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: HOW IT WORKS
          ═══════════════════════════════════════════════════════════════════ */}
      <ScrollFadeSection className="bg-muted/20">
        <HowItWorksSteps
          title="Scan a Whole Shelf in 3 Steps"
          steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
          band="muted"
        />
      </ScrollFadeSection>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: USE CASES
          ═══════════════════════════════════════════════════════════════════ */}
      <ScrollFadeSection className="bg-background">
        <UseCaseList
          title="Bulk Scanning for Every Industry"
          sub="From stockroom shelves to asset audits — collect hundreds of codes in one pass with the right input channel."
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />
      </ScrollFadeSection>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: A-TO-Z GUIDE (long-form SEO content)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to the bulk barcode scanner">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Complete Guide
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Bulk Barcode Scanner: The Complete A-to-Z Guide
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Everything you need to know about scanning many barcodes at once — input channels, the rescue engine, duplicate filtering, and exports.
              </p>
            </div>

            <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
              <h3>What Is a Bulk Barcode Scanner?</h3>
              <p>
                A <strong>bulk barcode scanner</strong> is a tool that reads many barcodes in one session and
                collects every decoded value in a single list. Instead of photographing one label, opening a
                scanner app, copying the number, and repeating that loop a hundred times, you feed the tool a
                whole folder of photos — or sweep with your camera — and it pulls every code out in one pass.
              </p>
              <p>
                The results list is the point. Each entry shows the decoded value, the barcode format, where
                it came from, and when it was captured. Duplicates are flagged so a shelf photographed twice
                does not double-count, and the whole list can be copied or exported to CSV or TXT for your
                spreadsheet, WMS, or asset register.
              </p>

              <h3>Four Ways to Feed the Scanner</h3>
              <p>Every workflow starts differently, so the tool ships four input channels that all share one results list:</p>
              <ul>
                <li><strong>Upload.</strong> Drop or paste a folder of barcode photos — PNG, JPG, WebP, GIF, or BMP. Clean scans, phone photos, and screenshots all work, and a screenshot pasted with Ctrl+V jumps straight into the queue.</li>
                <li><strong>Camera.</strong> Open the live preview and sweep. Each unique read is captured automatically with a retail-style beep, and a short cooldown keeps a code sitting in frame from being logged twice.</li>
                <li><strong>Paste URL.</strong> Put image links one per line and the tool fetches each one in your browser. Hosts that block cross-origin requests are reported per line — nothing is proxied through a server.</li>
                <li><strong>Keyboard (HID).</strong> Any USB or Bluetooth scanner that emulates a keyboard lands its value in the focused field with Enter — the classic wedge workflow, with a beep on every pull.</li>
              </ul>

              <h3>How the Damage-Rescue Engine Works</h3>
              <p>
                Real-world barcode photos are rarely clean: washed-out thermal prints, tight crops, glare
                streaks, sideways snapshots. When the standard decoder fails, the tool escalates through a
                ladder of rescue passes — each one is a different way of re-reading the same pixels:
              </p>
              <ul>
                <li><strong>Contrast stretch</strong> — pulls faded prints back to full black/white range.</li>
                <li><strong>Otsu binarization (plus inversion)</strong> — clean global threshold for uneven exposure, JPEG mush, and white-on-black codes.</li>
                <li><strong>Synthetic quiet zone</strong> — pads the image with white margin so worn stickers and tight crops can breathe.</li>
                <li><strong>2x upscale and 90/270-degree rotation</strong> — rescues tiny renders and handheld photos that were never upright.</li>
                <li><strong>ZBar second engine</strong> — an independent WASM decoder that often agrees where ZXing hesitates, especially on UPC-E.</li>
                <li><strong>Vertical median filter</strong> — erases horizontal scratches, sensor noise, and glare before re-decoding.</li>
                <li><strong>Dedicated Code 93 scanner</strong> — a row-scanner built for the one symbology both main engines miss.</li>
              </ul>
              <p>
                With Multi-code on, a 2x2 overlapping region scan also sweeps every quadrant, so a photo
                holding five labels yields five hits. Failed images stay failed — they are counted honestly
                in the summary, never padded with invented values.
              </p>

              <h3>Duplicate Filtering, CSV and TXT Exports</h3>
              <p>
                The summary chips update live as the queue drains: <strong>Total scanned</strong> counts every
                image, frame, URL, and trigger pull; <strong>Unique found</strong> counts distinct decoded
                values; <strong>Duplicates filtered</strong> is the difference — repeated reads of the same
                code; <strong>Failed to read</strong> is the honest miss count. Repeated values keep a small
                dup badge in the list so you can see exactly where a double came from.
              </p>
              <p>
                <strong>Copy all unique</strong> puts one value per line on your clipboard. The
                <strong> CSV export</strong> carries the full detail — value, format, source, engine pass,
                decode time, and timestamp — with a UTF-8 BOM so Excel and Google Sheets open it cleanly.
                The <strong>TXT export</strong> is the stripped-down version: unique values, one per line,
                ready for any text workflow.
              </p>

              <h3>Using USB and Bluetooth Scanner Guns (HID)</h3>
              <p>
                Wired and wireless scanner guns almost all ship in HID mode: the gun pretends to be a
                keyboard, types the decoded value, and presses Enter. Open the Keyboard tab, click the field
                once to focus it, and pull the trigger — each scan appends to the results, beeps, and clears
                the field for the next pull. Because the field stays focused, you can audit a whole aisle
                without touching the mouse. Anything that types — including a phone keyboard app or a
                Bluetooth ring scanner — feeds the same list.
              </p>

              <h3>Who Uses a Bulk Barcode Scanner?</h3>
              <p>Lots of teams need many codes at once. Here are five common groups:</p>
              <ul>
                <li><strong>Retail and grocery.</strong> Photograph a delivery pallet and reconcile every EAN-13 / UPC-A against the invoice in one CSV.</li>
                <li><strong>Warehouses.</strong> Sweep SSCC and ITF-14 carton labels during receiving, then push the export straight into the WMS.</li>
                <li><strong>IT departments.</strong> Audit laptop and monitor asset tags with a scanner gun, deduped and timestamped automatically.</li>
                <li><strong>Libraries and archives.</strong> Batch-read Codabar and Code 39 spine labels from photos for accession lists.</li>
                <li><strong>Events.</strong> Verify PDF417 and Aztec ticket sheets before the gates open, with every code extracted and flagged for duplicates.</li>
              </ul>

              <h3>Ready to Scan?</h3>
              <p>
                You now know the four channels, how the rescue ladder salvages hard photos, and how the
                summary and exports keep the results honest. The next step is to try it: open the tool,
                drop in a handful of photos or start the camera, and watch the chips fill in. It is free,
                private, and runs fully inside your browser.
              </p>
              <p>
                <a href="#scanner-tool">Jump back to the scanner above ↑</a>
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: RELATED BARCODE TOOLS
          ═══════════════════════════════════════════════════════════════════ */}
      <RelatedBarcodeTools currentHref="/bulk-barcode-scanner/" />

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: FAQ
          ═══════════════════════════════════════════════════════════════════ */}
      <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION: FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
          <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Scan in Bulk?</h2>
          <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
            Four input channels, a damage-rescue engine, and CSV/TXT export. No watermark, no account needed.
          </p>
          <a
            href="#scanner-tool"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
          >
            <Zap className="h-4 w-4" /> Start Bulk Scanning
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </a>
          <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
            Need to print barcodes instead?{' '}
            <a
              href="/bulk-barcode/"
              className="text-white/80 underline underline-offset-2 hover:text-white"
            >
              Open the Bulk Barcode Generator
            </a>{' '}
            ·{' '}
            <a
              href="/barcode-scanner/"
              className="text-white/80 underline underline-offset-2 hover:text-white"
            >
              Single Barcode Scanner
            </a>
          </div>
        </div>
      </section>

      <PremiumFooter />
    </>
  );
}
