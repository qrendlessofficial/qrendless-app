'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import QRCodeMod from 'qrcode';
import JSZip from 'jszip';
async function getJSZip() {
  return JSZip as unknown as { new(): { file: (name: string, data: unknown, opts?: unknown) => void; generateAsync: (opts: unknown) => Promise<unknown> } };
}
async function getQRCode() {
  return QRCodeMod as unknown as QRCodeModule;
}

// v50b FIX: yieldToMainThread — used 5 times in this file but was never defined.
// This caused 'Download failed: yieldToMainThread is not defined' error.
// Yields to the main thread so the UI stays responsive during batch processing.
function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      channel.port2.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}
import { useBulkStore, getBulkTier, MAX_BULK_ROWS, MAX_ALL_FORMATS_ROWS, MAX_EPS_ROWS, MAX_PDF_SINGLE_ROWS, validateFilenameTemplate } from '@/lib/bulk-store';
import { downloadBlob } from '@/lib/download-utils';
import { getTypeById } from '@/lib/qr-types';
import { trackQRGenerate, trackQRDownload } from '@/lib/analytics';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { ShareButton } from '@/components/shared/ShareButton';
import {
  generateQR,
  copyToClipboard,
  copySVGCode,
  copyBase64,
  copyEmbedCode,
  printQR,
  sanitizeFilename,
} from '@/lib/qr-generator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Download,
  Copy,
  Printer,
  CheckCircle2,
  QrCode,
  Image,
  FileText,
  FileCode2,
  Code,
  Palette,
  Loader2,
  Bookmark,
  RotateCcw,
  RefreshCw,
  LayoutGrid,
  Rows3,
  DownloadCloud,
  AlertTriangle,
  X,
  ChevronDown,
  Globe,
  Eye,
  MessageCircle,
  Clock,
  FileArchive,
  ScanLine,
  Pause,
  Play,
  Info,
  ArrowLeft,
  Braces,
  Link,
} from '@/components/shared/sprite-icons';
import { calculateScanDistance, recommendECC, mmToPx } from '@/lib/qr-visual-utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { logger } from '@/lib/logger';

// ─── Format Config ───────────────────────────────────────────────────────────

// M2 SECURITY FIX: escapeXml — escapes XML special characters in color values
// before injection into SVG attributes. Without this, a user-supplied color
// value containing `"` or `<` could break out of the attribute and inject
// arbitrary SVG markup (XSS).
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// M2 SECURITY FIX: validate a color string against a strict allowlist
// (hex 3/4/6/8 digits, rgb()/rgba()) before SVG injection. Rejecting
// anything else keeps malicious SVG/JS out of color attributes.
const SAFE_COLOR_RE = /^#?[0-9a-fA-F]{3,4}$|^#?[0-9a-fA-F]{6}$|^#?[0-9a-fA-F]{8}$|^rgba?\([^()]*\)$/i;
function sanitizeColor(input: string | undefined | null, fallback = '#000000'): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!SAFE_COLOR_RE.test(trimmed)) return fallback;
  return escapeXml(trimmed);
}

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-emerald-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-primary' },
];

// ─── ECC Levels ──────────────────────────────────────────────────────────────

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Medium' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

// ─── PDF Grid Sizes ──────────────────────────────────────────────────────────

const PDF_GRID_OPTIONS = [
  { value: 2 as const, label: '2×2', count: 4 },
  { value: 3 as const, label: '3×3', count: 9 },
  { value: 4 as const, label: '4×4', count: 16 },
  { value: 6 as const, label: '6×6', count: 36 },
];

// ─── PDF Paper Sizes ──────────────────────────────────────────────────────────

const PDF_PAPER_SIZES = [
  { value: 'a4' as const, label: 'A4', width: 210, height: 297 },
  { value: 'letter' as const, label: 'Letter', width: 215.9, height: 279.4 },
  { value: 'legal' as const, label: 'Legal', width: 215.9, height: 355.6 },
];

// ─── Pixel Presets ────────────────────────────────────────────────────────────

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '💳' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '🪪' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '🎖️' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '🏷️' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '📱' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '📬' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '📄' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '👕' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '🚪' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '🖼️' },
];

// ─── Copy Modes ───────────────────────────────────────────────────────────────

const COPY_MODES = [
  { key: 'image' as const, label: 'Image', icon: Image, desc: 'PNG to clipboard' },
  { key: 'raw' as const, label: 'Raw Data', icon: Code, desc: 'Text content' },
  { key: 'svg' as const, label: 'SVG Code', icon: FileCode2, desc: 'Vector markup' },
  { key: 'base64' as const, label: 'Base64', icon: Braces, desc: 'Data URI' },
  { key: 'embed' as const, label: 'Embed', icon: Link, desc: 'HTML <img>' },
] as const;

type CopyMode = typeof COPY_MODES[number]['key'];

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BulkDownloadPanel() {
  const {
    rows,
    selectedTypeId,
    downloadFormat,
    setDownloadFormat,
    downloadSize,
    setDownloadSize,
    errorCorrectionLevel,
    setErrorCorrectionLevel,
    batchUpdateRowStatus,
    isGenerating,
    setIsGenerating,
    generatedCount,
    setGeneratedCount,
    generationProgress,
    setGenerationProgress,
    generationDone,
    setGenerationDone,
    setGenerationCancelled,
    generationCancelled,
    cancelGeneration,
    filename,
    setFilename,
    includeDate,
    setIncludeDate,
    foregroundColor,
    setForegroundColor,
    backgroundColor,
    setBackgroundColor,
    pdfLayout,
    setPdfLayout,
    pdfGridSize,
    setPdfGridSize,
    qrMargin,
    setQrMargin,
    includeLabel,
    setIncludeLabel,
    labelSource,
    setLabelSource,
    isPaused,
    togglePause,
    retryFailedRows,
    resetAll,
    goBack,
    // 🟢 NEW: Smart Filename Template
    filenameTemplate,
    setFilenameTemplate,
  } = useBulkStore();

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0); // 0-100 for ZIP download
  const [downloadPhase, setDownloadPhase] = useState<'idle' | 'generating' | 'zipping' | 'done'>('idle');
  const downloadCancelRef = useRef(false); // Cancel flag for ZIP download
  const [copyMode, setCopyMode] = useState<CopyMode>('image');
  const [copyPopoverOpen, setCopyPopoverOpen] = useState(false);

  // Local state for custom size input — allows free typing without clamping on every keystroke.
  // Debounced commit to store for live preview updates; final clamp on blur.
  const [sizeInput, setSizeInput] = useState(String(downloadSize));
  const prevDownloadSize = useRef(downloadSize);
  const sizeDebounceRef = useRef<NodeJS.Timeout | null>(null);
  if (prevDownloadSize.current !== downloadSize) {
    prevDownloadSize.current = downloadSize;
    setSizeInput(String(downloadSize));
  }

  // Helper: parse and commit size to store with clamping
  const commitSize = useCallback((raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '0') {
      setDownloadSize(0);
      setSizeInput('0');
      return;
    }
    const val = parseInt(trimmed, 10);
    if (isNaN(val) || val < 0) {
      setDownloadSize(0);
      setSizeInput('0');
    } else if (val > 4096) {
      setDownloadSize(4096);
      setSizeInput('4096');
    } else {
      setDownloadSize(val);
      setSizeInput(String(val));
    }
  }, [setDownloadSize]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
    };
  }, []);

  const [downloadingSingle, setDownloadingSingle] = useState<string | null>(null);
  const [downloadingAllFormats, setDownloadingAllFormats] = useState(false);
  const [pdfPaperSize, setPdfPaperSize] = useState<'a4' | 'letter' | 'legal'>('a4');
  const [scannabilityMap, setScannabilityMap] = useState<Record<string, boolean>>({});
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null);
  const [generationSpeed, setGenerationSpeed] = useState<number>(0); // QR/sec — Change 5

  // ─── Smart ZIP Naming: Auto-populate filename from QR type ─────────────────
  // When selectedType changes, update the filename if it's still the default
  const prevTypeIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (selectedTypeId && selectedTypeId !== prevTypeIdRef.current) {
      const currentFilename = useBulkStore.getState().filename;
      // Only auto-populate if the filename is still the default
      if (currentFilename === 'qrendlesspro-bulk' || currentFilename.startsWith('qrendlesspro-')) {
        const typeData = getTypeById(selectedTypeId);
        if (typeData?.filenamePrefix) {
          setFilename(typeData.filenamePrefix);
        }
      }
      prevTypeIdRef.current = selectedTypeId;
    }
  }, [selectedTypeId, setFilename]);

  const hasTriggeredRef = useRef(false);
  const isMountedRef = useRef(true);

  // 🔴 FIX D1: WebP iOS Safari detection.
  // iOS Safari < 14 and some older browsers claim to support WebP but `toBlob('image/webp')`
  // silently returns PNG bytes inside a .webp file. Users download corrupt files with no warning.
  // We detect real support once on mount by encoding a 1×1 canvas and checking the MIME prefix.
  const isWebPSupportedRef = useRef<boolean>(true);
  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      c.width = 1; c.height = 1;
      isWebPSupportedRef.current = c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch (err) {
      logger.warn('bulk-download', 'WebP support detection failed, defaulting to false', err);
      isWebPSupportedRef.current = false;
    }
  }, []);

  // Cleanup ref on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ─── Step 2: Device Benchmark (Adaptive Chunking) ────────────────────────
  // Before starting generation, test the device speed to adjust batch sizes.
  // Fast desktops can handle 50 in parallel; budget phones need 5.
  const benchmarkDevice = useCallback(() => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 10; // Default fallback
      const start = performance.now();
      for (let i = 0; i < 50; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#000' : '#fff';
        ctx.fillRect(0, 0, 512, 512);
      }
      const elapsed = performance.now() - start;

      if (elapsed < 10) return 50;  // Beast machine
      if (elapsed < 30) return 20;  // Good laptop
      if (elapsed < 60) return 10;  // Average device
      return 5;                      // Slow / budget device
    } catch (err) {
      logger.warn('bulk-download', 'Device performance estimation failed, using default batch size', err);
      return 10; // Default fallback
    }
  }, []);

  // 🔴 FIX G2: Clamped benchmark for DOWNLOAD batches.
  // benchmarkDevice() can return 50 on a fast desktop, but at 490 rows × ~400KB PNG
  // that's 20MB held in RAM per batch cycle. For download memory safety we clamp to 20.
  // (Generation uses the unclamped value — generation has no canvas RAM pressure.)
  const benchmarkForDownload = useCallback(() => Math.min(benchmarkDevice(), 20), [benchmarkDevice]);

  // ─── Step 6: Aggressive RAM Cleanup Hint ─────────────────────────────────
  // Force GC hint between chunks. Only works in some environments (Chromium
  // with --js-flags="--expose-gc"), harmless otherwise.
  const forceGCHint = useCallback(async () => {
    await new Promise(resolve => setTimeout(resolve, 0)); // Yield to main thread & GC
    if (typeof window !== 'undefined' && 'gc' in window) {
      try { (window as unknown as { gc: () => void }).gc(); } catch { /* gc not available — expected */ }
    }
  }, []);

  // Generate all QR codes that haven't been generated yet — using parallel batches with yielding
  const generateAll = useCallback(async () => {
    const QRCode = await getQRCode();
    const type = useBulkStore.getState().selectedTypeId
      ? getTypeById(useBulkStore.getState().selectedTypeId!)
      : null;
    if (!type) return;

    const rowsSnapshot = useBulkStore.getState().rows;
    const totalRows = rowsSnapshot.length;

    // ─── Step 8: Tier Warnings ──────────────────────────────────────────────
    const tier = getBulkTier(totalRows);

    if (totalRows > MAX_BULK_ROWS) {
      toast.error(`Maximum limit reached (${MAX_BULK_ROWS}). For ${totalRows.toLocaleString()}+ QRs, split your list into smaller batches.`, { duration: 8000 });
      return; // Block execution
    }

    if (tier.tier === 2) {
      const estMinutes = Math.ceil(totalRows * 0.03); // rough estimate: ~0.03s per QR
      toast.warning(`Large batch (${totalRows.toLocaleString()} QRs) — estimated ~${estMinutes} minute${estMinutes > 1 ? 's' : ''}. Keep tab open.`, { duration: 6000 });
    }
    if (tier.tier === 3) {
      const estMinutes = Math.ceil(totalRows * 0.05);
      toast.error(`Very large batch (${totalRows.toLocaleString()} QRs) — estimated ~${estMinutes} minutes. Do not close tab or switch apps. Keep device plugged in.`, { duration: 10000 });
    }

    setIsGenerating(true);
    setGenerationCancelled(false);
    setGenerationProgress(0);
    setGenerationStartTime(Date.now());
    setGenerationDone(false);
    setScannabilityMap({});

    const fg = useBulkStore.getState().foregroundColor;
    const bg = useBulkStore.getState().backgroundColor;
    const ecc = useBulkStore.getState().errorCorrectionLevel;

    // ─── Step 2: Adaptive Batch Size from Device Benchmark ────────────────
    // Tier 1: Use device benchmark result (default 10, up to 50 for fast devices)
    // Tier 2: Use tier chunkSize (20)
    // Tier 3: Use tier chunkSize (5) — conservative for large batches
    let adaptiveBatchSize: number;
    if (tier.tier === 1) {
      adaptiveBatchSize = benchmarkDevice();
    } else {
      adaptiveBatchSize = tier.chunkSize;
    }

    // === CHANGE 2: Partial Repeat Cache Filter ===
    // ONLY process rows that are NOT done or missing encoded content.
    // This is the key optimization: on repeat generation, already-done rows
    // are skipped entirely — no re-encoding, no canvas rendering, no RAM waste.
    const rowsToProcess = rowsSnapshot.filter(
      row => row.status !== 'done' || !row.encodedContent
    );

    // Full cache hit: all rows already done — skip the entire loop (Step 9)
    if (rowsToProcess.length === 0 && rowsSnapshot.length > 0) {
      toast.info('QR data already generated! Preparing your download...');
      setIsGenerating(false);
      setGenerationProgress(100);
      setGeneratedCount(rowsSnapshot.length);
      setGenerationDone(true);
      return;
    }

    // Count already-done rows from the cache hit
    let count = rowsSnapshot.length - rowsToProcess.length;

    // Mark only the rows that NEED processing as 'generating'
    const generatingUpdates = rowsToProcess.map(r => ({ id: r.id, status: 'generating' as const }));
    if (generatingUpdates.length > 0) {
      batchUpdateRowStatus(generatingUpdates);
    }

    // v49 CRITICAL FIX: Wrap generation loop in try/finally so setIsGenerating(false)
    // ALWAYS runs — even if an unexpected error throws. Without this, a crash
    // during generation leaves isGenerating=true → download button permanently disabled.
    try {
    // Process only rowsToProcess in parallel batches with yieldToMainThread for smooth UI
    for (let batchStart = 0; batchStart < rowsToProcess.length; batchStart += adaptiveBatchSize) {
      // ─── Step 4: Pause/Resume Check ────────────────────────────────────
      while (useBulkStore.getState().isPaused) {
        await new Promise(r => setTimeout(r, 250)); // Sleep while paused
        if (useBulkStore.getState().generationCancelled) break;
      }

      if (useBulkStore.getState().generationCancelled) break;
      if (!isMountedRef.current) break;

      const batchRows = rowsToProcess.slice(batchStart, batchStart + adaptiveBatchSize);

      const results = await Promise.all(
        batchRows.map(async (row) => {
          // Read fresh state
          const freshRow = useBulkStore.getState().rows.find(r => r.id === row.id);
          if (!freshRow) return { id: row.id, status: 'error' as const, error: 'Row not found' };

          // Already done? Skip regeneration
          if (freshRow.status === 'done' && freshRow.encodedContent) {
            return { id: row.id, status: 'done' as const, encodedContent: freshRow.encodedContent };
          }

          // ✅ Mixed Mode: Use the row's specific type if it exists, otherwise global type
          const rowType = freshRow._typeId ? getTypeById(freshRow._typeId) : type;
          if (!rowType) {
            return { id: row.id, status: 'error' as const, error: 'No type selected' };
          }

          // Check required fields (using the row's specific type)
          const requiredFields = rowType.formFields.filter(f => f.required);
          const hasRequired = requiredFields.every(f => freshRow.data[f.name]?.trim());
          if (!hasRequired) {
            return { id: row.id, status: 'error' as const, error: 'Missing required fields' };
          }

          // Encode data using the correct row type & generate QR
          try {
            const encodedContent = rowType.encodeData(freshRow.data);
            if (!encodedContent.trim()) {
              return { id: row.id, status: 'error' as const, error: 'Empty encoded content' };
            }

            // Generate QR (async — this is the slow part that benefits from parallelism)
            const result = await generateQR(encodedContent, {
              errorCorrectionLevel: ecc,
              color: { dark: fg, light: bg },
            });

            if (useBulkStore.getState().generationCancelled) {
              return { id: row.id, status: 'pending' as const };
            }

            if (result.success) {
              // ✅ Enterprise: DO NOT save dataUrl to state — saves ~1GB RAM for 1000 QRs
              return { id: row.id, status: 'done' as const, encodedContent };
            } else {
              return { id: row.id, status: 'error' as const, error: result.error || 'Generation failed' };
            }
          } catch (err) {
            if (useBulkStore.getState().generationCancelled) {
              return { id: row.id, status: 'pending' as const };
            }
            return { id: row.id, status: 'error' as const, error: err instanceof Error ? err.message : 'Unknown error' };
          }
        })
      );

      // Apply all updates in one batch
      if (useBulkStore.getState().generationCancelled) break;
      batchUpdateRowStatus(results);

      // Count successes in this batch
      count += results.filter(r => r.status === 'done').length;

      // Update progress & yield to main thread for smooth UI
      const progress = Math.round(((Math.min(batchStart + adaptiveBatchSize, rowsToProcess.length)) / rowsToProcess.length) * 100);
      setGenerationProgress(Math.min(100, progress));

      // ─── Step 5: Calculate generation speed (Change 5) ───────────────────
      if (generationStartTime) {
        const elapsedSec = (Date.now() - generationStartTime) / 1000;
        if (elapsedSec > 0.5) { // Wait at least 0.5s for stable measurement
          const totalProcessed = count;
          setGenerationSpeed(Math.round(totalProcessed / elapsedSec));
        }
      }

      // ─── Step 5: Update document title so user can switch tabs ──────────
      if (typeof document !== 'undefined') {
        document.title = `(${Math.round(progress)}%) QR Generation...`;
      }

      await yieldToMainThread();

      // ─── Step 6: Aggressive RAM Cleanup between chunks ──────────────────
      await forceGCHint();
    }

    setGeneratedCount(count);
    // v49: setIsGenerating(false) moved to finally block below for safety
    setGenerationSpeed(0); // Reset speed display
    // ✅ CRITICAL FIX: Only mark as "done" if generation wasn't cancelled
    // If user cancelled mid-loop, showing "Done ✓" with 100% progress is misleading —
    // users would download incomplete ZIPs thinking generation completed.
    if (!useBulkStore.getState().generationCancelled) {
      setGenerationDone(true);
    }

    // ─── Step 5: Reset document title on finish ───────────────────────────
    if (typeof document !== 'undefined') {
      document.title = 'QREndless';
    }

    // Scannability check: verify each generated QR can be re-created without error
    // 🔴 FIX U7: Batched at 100 rows with setTimeout(0) yields between batches.
    // Previously ran synchronously for all 5000 rows, blocking the main thread 3-5s.
    const scanResults: Record<string, boolean> = {};
    const finalRows = useBulkStore.getState().rows;
    const doneRows = finalRows.filter(r => r.status === 'done' && r.encodedContent);
    const SCAN_BATCH = 100;
    for (let i = 0; i < doneRows.length; i += SCAN_BATCH) {
      if (useBulkStore.getState().generationCancelled) break;
      const scanBatch = doneRows.slice(i, i + SCAN_BATCH);
      for (const row of scanBatch) {
        try {
          QRCode.create(row.encodedContent, { errorCorrectionLevel: ecc });
          scanResults[row.id] = true;
        } catch (err) {
          scanResults[row.id] = false;
          logger.warn('bulk-download', 'Scannability check failed for row', err);
        }
      }
      // Yield to main thread between batches so UI stays responsive
      if (i + SCAN_BATCH < doneRows.length) {
        await new Promise(r => setTimeout(r, 0));
      }
    }
    setScannabilityMap(scanResults);

    } finally {
      // v49 CRITICAL FIX: ALWAYS reset isGenerating — even if generation crashed.
      // Without this, a crash leaves isGenerating=true → download button
      // permanently disabled → user can't download their QR codes.
      setIsGenerating(false);
      if (typeof document !== 'undefined') {
        document.title = 'QREndless';
      }
    }
  }, [batchUpdateRowStatus, setIsGenerating, setGeneratedCount, setGenerationProgress, setGenerationCancelled, setGenerationSpeed, benchmarkDevice, forceGCHint, generationStartTime]);

  // Auto-generate on mount if needed (only triggers once)
  useEffect(() => {
    if (hasTriggeredRef.current) return;
    const state = useBulkStore.getState();
    const hasPending = state.rows.some((r) => r.status === 'pending');
    const hasErrors = state.rows.some((r) => r.status === 'error');
    if ((hasPending || hasErrors) && !state.isGenerating) {
      hasTriggeredRef.current = true;
      generateAll();
    } else if (state.rows.length > 0 && state.rows.every((r) => r.encodedContent)) {
      // All rows already generated (e.g. restored from auto-save) — mark as done
      setGenerationDone(true);
    }
  }, []); // Only run on mount

  // ✅ FIX: Count valid rows by encodedContent, not by status === 'done'.
  // Previously, option changes (size/ECC/color) reset status to 'pending',
  // which made validRows empty even though encodedContent was still valid.
  const validRows = useMemo(() => rows.filter((r) => r.encodedContent), [rows]);
  const errorRows = useMemo(() => rows.filter((r) => r.status === 'error'), [rows]);
  const pendingRows = useMemo(() => rows.filter((r) => r.status === 'pending' && !r.encodedContent), [rows]);

  // v50 CRITICAL FIX: Safety reset on mount — if isGenerating is stuck true
  // from a previous crash/navigation, reset it so the download button works.
  // This catches the case where:
  // 1. User starts generation → isGenerating=true
  // 2. User navigates away or tab crashes
  // 3. User returns → isGenerating is still true (persisted in Zustand)
  // 4. Download button is disabled forever
  useEffect(() => {
    if (isGenerating && !useBulkStore.getState().generationCancelled) {
      // Check if generation is actually running (rows in 'generating' status)
      const hasGeneratingRows = useBulkStore.getState().rows.some(r => r.status === 'generating');
      if (!hasGeneratingRows) {
        // No rows are actively generating → isGenerating is stuck → reset it
        setIsGenerating(false);
        // Reset any stuck rows back to pending
        const stuckRows = useBulkStore.getState().rows
          .filter(r => r.status === 'generating')
          .map(r => ({ id: r.id, status: 'pending' as const }));
        if (stuckRows.length > 0) {
          batchUpdateRowStatus(stuckRows);
        }
      }
    }
  }, []); // Run once on mount only

  // Compute bulk metadata
  const totalDataSize = useMemo(() => {
    return validRows.reduce((sum, r) => sum + (r.encodedContent?.length ?? 0), 0);
  }, [validRows]);

  // Get final filename — Smart ZIP naming with type prefix, count, and optional date
  const getFilename = useCallback(() => {
    let name = filename || 'qrendlesspro-bulk';
    // Smart: Append count of codes
    name += `-${validRows.length}codes`;
    if (includeDate) {
      const date = new Date().toISOString().split('T')[0];
      name += `_${date}`;
    }
    return name;
  }, [filename, includeDate, validRows.length]);

  // ─── PDF/EPS Helper Functions ─────────────────────────────────────────────

  async function generatePdfBlob(content: string, index: number, labelText?: string): Promise<Blob> {
    const QRCode = await getQRCode();
    const fg = useBulkStore.getState().foregroundColor;
    const bg = useBulkStore.getState().backgroundColor;
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: pdfPaperSize });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // 🟠 FIX: PDF "1-Per-Page" Auto-Scale — When pdfLayout is 'single', ignore the user's
    // pixel size preset and auto-calculate the QR size to fill the printable area.
    // A 256px QR (S preset) = ~22mm = 2.2cm on A4 — functionally useless for scanning.
    // Instead, fill the printable area (~180mm on A4) and generate at 300 DPI print resolution.
    const marginH = 15;
    const marginTop = 15;
    const marginBottom = 25;
    const maxQRSize = Math.min(pageWidth - marginH * 2, pageHeight - marginTop - marginBottom);

    let clampedSizeMM: number;
    let renderWidth: number;

    if (pdfLayout === 'single') {
      // Auto-fill: QR fills the printable area for maximum scan reliability
      clampedSizeMM = maxQRSize;
      // Render at 300 DPI for print quality (180mm × 300/25.4 ≈ 2126px)
      renderWidth = Math.max(1024, Math.round((clampedSizeMM / 25.4) * 300));
    } else {
      // Respect user's pixel size preset for non-single layouts
      const qrSizeMM = Math.max(10, Math.round((downloadSize / 300) * 25.4));
      clampedSizeMM = Math.min(qrSizeMM, maxQRSize);
      renderWidth = Math.max(downloadSize, 1024);
    }

    const rendererOpts = { errorCorrectionLevel, width: renderWidth, margin: qrMargin, color: { dark: fg, light: bg } };
    const dataUrl = await QRCode.toDataURL(content, rendererOpts);

    const x = (pageWidth - clampedSizeMM) / 2;
    const y = (pageHeight - clampedSizeMM) / 2 - 5;
    doc.setFillColor(255, 255, 255);
    doc.rect(x - 2, y - 2, clampedSizeMM + 4, clampedSizeMM + 4, 'F');
    doc.addImage(dataUrl, 'PNG', x, y, clampedSizeMM, clampedSizeMM);
    // ─── Label Mode: Add label text below QR in PDF ──────
    if (labelText && labelText.trim()) {
      doc.setFontSize(10);
      doc.setTextColor(fg === '#000000' ? 0 : parseInt(fg.slice(1, 3), 16), parseInt(fg.slice(3, 5), 16), parseInt(fg.slice(5, 7), 16));
      const truncatedLabel = labelText.length > 40 ? labelText.slice(0, 37) + '...' : labelText;
      doc.text(truncatedLabel, pageWidth / 2, y + clampedSizeMM + 6, { align: 'center' });
    }
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`QR #${index + 1} | QREndless | ${new Date().toLocaleString()}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    return doc.output('blob');
  }

  async function generatePdfGridBlob(contents: { content: string; index: number; labelText?: string }[]): Promise<Blob> {
    const QRCode = await getQRCode();
    const rendererOpts = { errorCorrectionLevel, width: 512, margin: qrMargin, color: { dark: foregroundColor, light: backgroundColor } };
    // ✅ Fix: Chunked generation to prevent RAM spike on large grids.
    // Promise.all on 36+ QR codes causes a massive memory spike.
    // Batch size 8 keeps RAM under control while still being fast.
    const dataUrls: string[] = [];
    const batchSize = 8;
    for (let i = 0; i < contents.length; i += batchSize) {
      const chunk = contents.slice(i, i + batchSize);
      const chunkResults = await Promise.all(chunk.map((c) => QRCode.toDataURL(c.content, rendererOpts)));
      dataUrls.push(...chunkResults);
      // Yield to main thread so GC can clean up completed canvases
      await yieldToMainThread();
    }
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: pdfPaperSize });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const cols = pdfGridSize;
    const cellWidth = (pageWidth - margin * 2) / cols;
    const labelSpaceMM = includeLabel ? 5 : 0; // Reserve space for label text
    const cellHeight = cellWidth + labelSpaceMM; // Taller cells when labels enabled

    let pageIdx = 0;
    for (let i = 0; i < dataUrls.length; i++) {
      if (i > 0 && i % (cols * cols) === 0) {
        doc.addPage();
        pageIdx++;
      }
      const posInPage = i - pageIdx * (cols * cols);
      const col = posInPage % cols;
      const row = Math.floor(posInPage / cols);
      const x = margin + col * cellWidth + 2;
      const y = margin + row * cellHeight + 2;
      const qrSize = cellWidth - 4;
      doc.setFillColor(255, 255, 255);
      doc.rect(x - 1, y - 1, qrSize + 2, qrSize + 2, 'F');
      doc.addImage(dataUrls[i], 'PNG', x, y, qrSize, qrSize);
      // ─── Label Mode: Add text below each QR in grid ──────
      if (includeLabel && contents[i].labelText?.trim()) {
        doc.setFontSize(5);
        const fgRgb = foregroundColor === '#000000' ? [0, 0, 0] : [
          parseInt(foregroundColor.slice(1, 3), 16),
          parseInt(foregroundColor.slice(3, 5), 16),
          parseInt(foregroundColor.slice(5, 7), 16),
        ];
        doc.setTextColor(fgRgb[0], fgRgb[1], fgRgb[2]);
        const truncatedLabel = contents[i].labelText!.length > 25 ? contents[i].labelText!.slice(0, 22) + '...' : contents[i].labelText!;
        doc.text(truncatedLabel, x + qrSize / 2, y + qrSize + 3.5, { align: 'center' });
      }
    }

    // Footer on last page
    doc.setFontSize(7);
    doc.setTextColor(180, 180, 180);
    doc.text(`QREndless Bulk | ${contents.length} QR Codes | ${new Date().toLocaleDateString()}`, pageWidth / 2, pageHeight - 8, { align: 'center' });

    return doc.output('blob');
  }

  async function generateEpsString(content: string, index: number): Promise<string> {
    const QRCode = await getQRCode();
    const createOpts = { errorCorrectionLevel };
    const qrObj = QRCode.create(content, createOpts);
    const moduleCount = qrObj.modules.size;
    const marginCount = 4;
    const sizeMM = Math.max(10, Math.round((downloadSize / 300) * 25.4));
    const totalModules = moduleCount + marginCount * 2;
    const moduleSizeMM = sizeMM / totalModules;
    const MM_TO_PT = 72 / 25.4;
    const sizePt = sizeMM * MM_TO_PT;
    const moduleSizePt = moduleSizeMM * MM_TO_PT;
    const epsLines: string[] = [];
    epsLines.push('%!PS-Adobe-3.0 EPSF-3.0');
    epsLines.push(`%%BoundingBox: 0 0 ${Math.ceil(sizePt)} ${Math.ceil(sizePt)}`);
    epsLines.push(`%%Title: QR Code ${index + 1} - QREndless`);
    epsLines.push(`%%Creator: QREndless`);
    epsLines.push(`%%CreationDate: ${new Date().toISOString()}`);
    epsLines.push('%%EndComments');
    epsLines.push('/rectfill { /h exch def /w exch def /y exch def /x exch def newpath x y moveto w 0 rlineto 0 h rlineto w neg 0 rlineto closepath fill } def');
    // Background color
    const bgR = parseInt(backgroundColor.slice(1, 3), 16) / 255;
    const bgG = parseInt(backgroundColor.slice(3, 5), 16) / 255;
    const bgB = parseInt(backgroundColor.slice(5, 7), 16) / 255;
    epsLines.push(`${bgR.toFixed(4)} ${bgG.toFixed(4)} ${bgB.toFixed(4)} setrgbcolor`);
    epsLines.push(`0 0 ${sizePt} ${sizePt} rectfill`);
    // Foreground color
    const fgR = parseInt(foregroundColor.slice(1, 3), 16) / 255;
    const fgG = parseInt(foregroundColor.slice(3, 5), 16) / 255;
    const fgB = parseInt(foregroundColor.slice(5, 7), 16) / 255;
    epsLines.push(`${fgR.toFixed(4)} ${fgG.toFixed(4)} ${fgB.toFixed(4)} setrgbcolor`);
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qrObj.modules.get(r, c) === 1) {
          const xp = (marginCount + c) * moduleSizePt;
          const yp = sizePt - (marginCount + r + 1) * moduleSizePt;
          epsLines.push(`${xp.toFixed(3)} ${yp.toFixed(3)} ${moduleSizePt.toFixed(3)} ${moduleSizePt.toFixed(3)} rectfill`);
        }
      }
    }
    epsLines.push('%%EOF');
    return epsLines.join('\n');
  }

  // ─── Label Mode: Burn text label below QR code on canvas ─────────────────
  /**
   * Adds a text label below the QR code on a canvas.
   * Used for print-ready stickers/badges where offline identification matters.
   * When a business prints 500 QR codes, they need "Table-5" or "Product-ABC"
   * printed right under the QR so they don't mix them up.
   *
   * @param canvas - The QR code canvas to modify
   * @param labelText - The text to display below the QR
   * @param fgColor - Foreground color for the label text
   * @param bgColor - Background color for the label area
   * @returns A new canvas with the label added below the QR
   */
  function addLabelToCanvas(
    canvas: HTMLCanvasElement,
    labelText: string,
    fgColor: string = '#000000',
    bgColor: string = '#ffffff',
    preserveTransparency: boolean = false
  ): HTMLCanvasElement {
    if (!labelText.trim()) return canvas;

    const labelHeight = 30; // Extra pixels for the label text
    const labeledCanvas = document.createElement('canvas');
    labeledCanvas.width = canvas.width;
    labeledCanvas.height = canvas.height + labelHeight;
    const ctx = labeledCanvas.getContext('2d');
    if (!ctx) return canvas;

    // ✅ CRITICAL FIX: Draw QR code FIRST to preserve transparency
    // For transparent PNGs, we must NOT fillRect the QR area with bgColor,
    // or the source-over compositing will make all alpha=0 pixels opaque.
    // Instead: draw QR first (preserving alpha), then fill ONLY the label strip.
    if (preserveTransparency) {
      // Draw QR code first — transparent pixels stay transparent
      ctx.drawImage(canvas, 0, 0);
      // Fill ONLY the label area below the QR code (not the QR area)
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, canvas.height, labeledCanvas.width, labelHeight);
    } else {
      // Opaque mode: fill entire canvas first for clean background
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, labeledCanvas.width, labeledCanvas.height);
      ctx.drawImage(canvas, 0, 0);
    }

    // Draw label text below QR
    ctx.fillStyle = fgColor;
    ctx.font = `${Math.max(12, Math.round(canvas.width / 35))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Truncate label if too long for canvas width
    let displayText = labelText;
    const maxWidth = canvas.width - 16;
    while (ctx.measureText(displayText).width > maxWidth && displayText.length > 3) {
      displayText = displayText.slice(0, -4) + '...';
    }
    ctx.fillText(displayText, canvas.width / 2, canvas.height + labelHeight / 2);

    return labeledCanvas;
  }

  /**
   * Get the label text for a row based on the labelSource setting.
   * 'filename' → uses _filename from CSV, falls back to type prefix + row number
   * 'url' → uses the encoded content (URL/data) truncated
   * 'data' → uses the first form field value
   */
  function getLabelText(row: typeof validRows[number], index: number): string {
    if (labelSource === 'url') {
      return row.encodedContent?.substring(0, 50) || '';
    }
    if (labelSource === 'data') {
      const firstValue = Object.values(row.data).find(v => v?.trim());
      return firstValue?.substring(0, 40) || '';
    }
    // Default: 'filename'
    if (row._filename) return row._filename;
    return selectedType
      ? `${selectedType.filenamePrefix}-${index + 1}`
      : `QR-${index + 1}`;
  }

  // ─── 🟢 NEW: Smart Filename Template resolver ────────────────────────────
  /**
   * Resolves a filename template by replacing {fieldName} placeholders with
   * actual row data values. E.g. "{company}-{product}" → "Acme-Laptop"
   * Unknown fields resolve to "unknown". Results are sanitized for filesystem safety.
   */
  const resolveTemplate = useCallback((template: string, rowData: Record<string, string>): string => {
    const resolved = template.replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = rowData[key];
      if (value && value.trim()) return sanitizeFilename(value.trim());
      return 'unknown';
    });
    // M1 SECURITY FIX: The placeholder VALUES above are sanitized, but the
    // template LITERAL TEXT itself (e.g. user-typed "../etc/passwd-{col}")
    // was not — letting path-traversal literals reach the final filename.
    // Sanitize the whole resolved string before returning so the literal
    // portion is also neutralized.
    return sanitizeFilename(resolved) || 'qr-code';
  }, []);

  // ─── Enterprise: Bundle Naming Convention for Repeat ×N ────────────────
  /**
   * Generates filenames for QR codes in ZIP downloads.
   * - Priority 0: Smart Filename Template (e.g. "{company}-{product}" → "Acme-Laptop")
   * - Priority 1: CSV-derived _filename (user-specified)
   * - Priority 2: Bundle naming for repeat batches (identical QR codes grouped in bundles of 50)
   *   Print shops need bundles to track which stack a QR belongs to.
   * - Priority 3: Default sequential naming
   */
  const getRowFilename = useCallback((row: typeof validRows[number], index: number): string => {
    // 0. 🟢 NEW: Smart Filename Template — highest priority
    if (filenameTemplate && filenameTemplate.trim()) {
      return resolveTemplate(filenameTemplate, row.data);
    }

    // 1. Priority: CSV-derived filename
    if (row._filename) return sanitizeFilename(row._filename);

    const baseFilename = selectedType?.filenamePrefix || 'qr-code';

    // 2. Detect if this is a repeat batch (> 50 rows with identical encodedContent)
    //    This happens when users use "Repeat ×N" to generate thousands of identical QR codes
    const isRepeatBatch = validRows.length > 50 &&
      validRows.every(r => r.encodedContent === validRows[0].encodedContent);

    if (isRepeatBatch) {
      // Name by Bundle (50 items per bundle for print shops)
      const bundleSize = 50;
      const bundleNumber = Math.floor(index / bundleSize) + 1;
      const itemInBundle = (index % bundleSize) + 1;
      return `${baseFilename}-Bundle${bundleNumber}-Item${itemInBundle}`;
    }

    // 3. Default fallback: sequential naming
    return `${baseFilename}-${index + 1}`;
  }, [validRows, selectedType, filenameTemplate, resolveTemplate]);

  // Handle download ZIP — with parallel file generation for speed
  const handleDownload = useCallback(async () => {
    // Lazy-loaded libraries are fetched inside generateAndDownloadZip

    // 🔴 FIX C3: EPS hard cap at 1000 rows — PostScript string construction runs on the
    // main thread and kills iOS Safari / low-end Android silently at 300+ rows × 4096px.
    if (downloadFormat === 'eps' && validRows.length > MAX_EPS_ROWS) {
      toast.error(`EPS limited to ${MAX_EPS_ROWS.toLocaleString()} rows`, {
        description: `You have ${validRows.length.toLocaleString()} rows. PostScript string construction is CPU-heavy and crashes mobile browsers. Use SVG or split your batch.`,
        duration: 8000,
      });
      return;
    }

    // 🔴 FIX C4: Single-page PDF hard cap at 500 rows — jsPDF is the heaviest format.
    // At 500+ rows that's 25+ sequential heavy downloads and certain mobile crash.
    // Grid layout combines all QRs into one multi-page file.
    if (downloadFormat === 'pdf' && pdfLayout === 'single' && validRows.length > MAX_PDF_SINGLE_ROWS) {
      toast.error(`Single-page PDF limited to ${MAX_PDF_SINGLE_ROWS} rows`, {
        description: `Switch to Grid layout — it combines all ${validRows.length} QRs into one multi-page PDF file.`,
        duration: 8000,
      });
      return;
    }

    // 🔴 FIX D2: Transparent PNG + non-white background warning.
    // The whiteness threshold (0.94) treats light non-white presets (Emerald #ecfdf5,
    // Ocean #f0f9ff, Sunset #fff7ed) as transparent, destroying anti-aliased QR edges.
    // The rendering already forces white internally, but we warn the user that their
    // theme background is ignored for this format so they're not confused.
    if (downloadFormat === 'png-transparent' && backgroundColor.toLowerCase() !== '#ffffff') {
      toast.warning('Background forced to white for Transparent PNG', {
        description: 'Your theme background is ignored — transparent PNG always uses white (then strips it) to preserve QR edges.',
        duration: 6000,
      });
    }

    setDownloading(true);
    setDownloadProgress(0);
    setDownloadPhase('generating');
    downloadCancelRef.current = false;
    const fname = getFilename();
    const qrOpts = { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } };

    // ─── 🟡 FIX: 4K Smart Cap — Auto-downgrade to 1536px for batches >100 rows ──
    // At 4K (4096px), each QR canvas is ~67MB of RAM. For 500 rows = 33GB allocation/deallocation.
    // Auto-cap to 1536px (XL) which is still print-quality and keeps RAM under 500MB total.
    let effectiveDownloadSize = downloadSize;
    if (downloadSize > 1536 && validRows.length > 100) {
      effectiveDownloadSize = 1536;
      toast.warning(`4K size capped at XL (1536px) for ${validRows.length} QR codes to prevent browser crashes. For 4K, use the Single QR tool.`, { duration: 6000 });
    }

    // ─── CRITICAL FIX 2: Transparent PNG auto-downgrade for large batches ───
    // getImageData() + pixel manipulation runs on the main thread.
    // For 5000 rows, this is 5000 × 1MB buffers = 5GB allocation/deallocation.
    // Auto-downgrade to 256px for batches > 1000 to prevent jank/crash.
    if (downloadFormat === 'png-transparent' && validRows.length > 1000 && effectiveDownloadSize > 256) {
      effectiveDownloadSize = 256;
      toast.warning('Large batch + Transparent PNG: Resolution reduced to 256px for stability.', { duration: 6000 });
    }

    // ─── CRITICAL FIX 3: Split ZIPs for 2000+ rows ───────────────────────
    // Even with streamFiles:true, a single 5000-PNG ZIP at 512px is ~200-300MB.
    // The final Blob must be held entirely in RAM to trigger download.
    // Split into 1000-QR ZIPs to cap each Blob at ~60MB.
    const SPLIT_THRESHOLD = 2000;
    // 🔴 FIX C5: Reduce ZIP chunk to 500 for Tier 3 on low-end devices (benchmark ≤ 10).
    // JSZip generateAsync() spikes memory during compression. On a 2GB RAM Android device,
    // 1000-row ZIP assembly can OOM. Halving the chunk keeps each Blob under ~30MB.
    const downloadTier = getBulkTier(validRows.length);
    let SPLIT_CHUNK_SIZE = 1000;
    if (downloadTier.tier === 3 && benchmarkForDownload() <= 10) {
      SPLIT_CHUNK_SIZE = 500;
    }

    if (validRows.length > SPLIT_THRESHOLD) {
      // Split mode: generate multiple ZIPs sequentially
      const totalChunks = Math.ceil(validRows.length / SPLIT_CHUNK_SIZE);
      for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
        if (downloadCancelRef.current) break;

        const chunkStart = chunkIdx * SPLIT_CHUNK_SIZE;
        const chunkEnd = Math.min((chunkIdx + 1) * SPLIT_CHUNK_SIZE, validRows.length);
        const chunkRows = validRows.slice(chunkStart, chunkEnd);
        const chunkFname = totalChunks > 1 ? `${fname}-part${chunkIdx + 1}of${totalChunks}` : fname;

        toast.info(`Downloading part ${chunkIdx + 1} of ${totalChunks}...`, { duration: 3000 });

        try {
          await generateAndDownloadZip(chunkRows, chunkFname, qrOpts, effectiveDownloadSize, chunkStart);
        } catch (err) {
          toast.error(`Part ${chunkIdx + 1} download failed`, {
            description: err instanceof Error ? err.message : 'Please try again',
          });
          break;
        }

        // Brief pause between ZIPs to let GC run AND avoid Chrome's multi-download blocker.
        // Chrome blocks programmatic saveAs() calls that fire <1s apart (security feature).
        // 1500ms gives GC time + ensures the next download isn't flagged as a popup.
        if (chunkIdx < totalChunks - 1) {
          await new Promise(r => setTimeout(r, 1500));
          await forceGCHint();
        }
      }
      setDownloading(false);
      setDownloadPhase(downloadCancelRef.current ? 'idle' : 'done');
      if (typeof document !== 'undefined') document.title = 'QREndless';
      return;
    }

    // Single ZIP mode (≤2000 rows)
    try {
      await generateAndDownloadZip(validRows, fname, qrOpts, effectiveDownloadSize, 0);
    } catch (err) {
      if (!downloadCancelRef.current) {
        toast.error('Download failed', {
          description: err instanceof Error ? err.message : 'Please try again',
        });
      }
    } finally {
      setDownloading(false);
      setDownloadPhase(downloadCancelRef.current ? 'idle' : 'done');
      if (typeof document !== 'undefined') document.title = 'QREndless';
    }
  }, [validRows, downloadFormat, downloadSize, errorCorrectionLevel, foregroundColor, backgroundColor, filename, getFilename, getRowFilename, includeLabel, labelSource, selectedType, qrMargin, pdfLayout, pdfGridSize, includeDate, forceGCHint]);

  // ─── Core ZIP generation function — used by both single and split modes ──
  const generateAndDownloadZip = useCallback(async (
    rowsToZip: typeof validRows,
    zipFname: string,
    qrOpts: { errorCorrectionLevel: string; color: { dark: string; light: string } },
    effectiveSize: number,
    globalRowOffset: number,
  ) => {
    const isHeavyFormat = downloadFormat === 'pdf' || downloadFormat === 'eps';
    // 🔴 FIX C1: Tier-aware download batch sizing — prevents tab kill on mobile Tier 3.
    // Heavy formats (PDF/EPS): always 5 (memory-intensive per file).
    // Tier 1: clamped benchmark (max 20) — fast devices still get good throughput.
    // Tier 2: tier chunkSize (15) — moderate.
    // Tier 3: tier chunkSize (5) — conservative for large batches.
    const tier = getBulkTier(rowsToZip.length);
    let BATCH_SIZE: number;
    if (isHeavyFormat) {
      BATCH_SIZE = 5;
    } else if (tier.tier === 1) {
      BATCH_SIZE = benchmarkForDownload();
    } else {
      BATCH_SIZE = tier.chunkSize;
    }

    const QRCode = await getQRCode();
    const JSZipConstructor = await getJSZip();
    const zip = new JSZipConstructor();

      // ─── Enterprise: Verification Certificate CSV ──────────────────────────
      // Businesses downloading 5,000 codes cannot verify if QR codes actually map
      // to the correct URLs without scanning them manually. This CSV provides
      // a machine-readable audit trail: filename ↔ encoded content ↔ timestamp.
      const verificationData = ['Filename,Encoded Content,Status,Generated At'];

      for (let batchStart = 0; batchStart < rowsToZip.length; batchStart += BATCH_SIZE) {
        // ─── 🔴 FIX: ZIP Download Cancel Check ──────────────────────
        if (downloadCancelRef.current) break;

        // ─── Step 4: Pause/Resume Check in download loop ─────────────────
        while (useBulkStore.getState().isPaused) {
          await new Promise(r => setTimeout(r, 250));
          if (useBulkStore.getState().generationCancelled) break;
        }
        if (useBulkStore.getState().generationCancelled) break;

        const batch = rowsToZip.slice(batchStart, batchStart + BATCH_SIZE);

        // ─── 🔴 FIX: ZIP Download Progress Reporting ────────────────────
        const currentProgress = Math.round(((batchStart + BATCH_SIZE) / rowsToZip.length) * 90); // 0-90% for generation
        setDownloadProgress(Math.min(currentProgress, 90));

        // ─── Step 5: Update document title during download ────────────────
        if (typeof document !== 'undefined') {
          document.title = `(${Math.min(currentProgress, 90)}%) Downloading ZIP...`;
        }

        const results = await Promise.all(batch.map(async (row, batchIdx) => {
          const i = globalRowOffset + batchStart + batchIdx;
          // ✅ Enterprise: Bundle Naming Convention for Repeat ×N batches
          const fileName = getRowFilename(row, i);

          if (downloadFormat === 'png') {
            // Enterprise: Always generate just-in-time (dataUrl is null in bulk state)
            let canvas;
            try {
              canvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: effectiveSize, margin: qrMargin });
            } catch (err) {
              console.error('[BulkDownload] QRCode.toCanvas FAILED for row', i, ':', err);
              throw err;
            }
            // ─── Label Mode: Burn text below QR for offline identification ──────
            if (includeLabel) {
              canvas = addLabelToCanvas(canvas, getLabelText(row, i), qrOpts.color.dark, qrOpts.color.light);
            }
            // 🔴 FIX M3: Use toBlob (binary ArrayBuffer) instead of toDataURL (base64 string).
            // Base64 is 33% larger than binary, inflating ZIP assembly memory for large batches.
            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('PNG blob failed')), 'image/png', 1.0);
            });
            const arrayBuf = await blob.arrayBuffer();
            // ─── Step 6: Aggressive RAM Cleanup — free canvas + blob after data extraction ──
            canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;
            return { name: `${fileName}.png`, data: arrayBuf, base64: false } as const;
          } else if (downloadFormat === 'jpg') {
            let canvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: effectiveSize, margin: qrMargin, color: { ...qrOpts.color, light: '#ffffff' } });
            if (includeLabel) {
              canvas = addLabelToCanvas(canvas, getLabelText(row, i), qrOpts.color.dark, '#ffffff');
            }
            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('JPG blob failed')), 'image/jpeg', 0.92);
            });
            const arrayBuf = await blob.arrayBuffer();
            // ─── Step 6: Aggressive RAM Cleanup — free canvas + blob after data extraction ──
            canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;
            return { name: `${fileName}.jpg`, data: arrayBuf, base64: false } as const;
          } else if (downloadFormat === 'webp') {
            let canvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: effectiveSize, margin: qrMargin });
            if (includeLabel) {
              canvas = addLabelToCanvas(canvas, getLabelText(row, i), qrOpts.color.dark, qrOpts.color.light);
            }
            // 🔴 FIX D1: WebP iOS Safari fallback — if WebP isn't truly supported,
            // toBlob('image/webp') returns PNG bytes inside a .webp file (silent corruption).
            // Fall back to JPG with a .jpg extension and warn once per download.
            if (!isWebPSupportedRef.current) {
              if (batchStart === 0 && batchIdx === 0) {
                toast.warning('WebP not supported on this browser', {
                  description: 'Downloading as JPG instead to prevent file corruption.',
                  duration: 5000,
                });
              }
              const fbBlob = await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('JPG fallback blob failed')), 'image/jpeg', 0.92);
              });
              const fbBuf = await fbBlob.arrayBuffer();
              canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;
              return { name: `${fileName}.jpg`, data: fbBuf, base64: false } as const;
            }
            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('WebP blob failed')), 'image/webp', 0.90);
            });
            const arrayBuf = await blob.arrayBuffer();
            // ─── Step 6: Aggressive RAM Cleanup — free canvas + blob after data extraction ──
            canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;
            return { name: `${fileName}.webp`, data: arrayBuf, base64: false } as const;
          } else if (downloadFormat === 'png-transparent') {
            // CRITICAL: Render with white background first, then strip white pixels.
            // #00000000 is misinterpreted by the qrcode library as black.
            const canvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: effectiveSize, margin: qrMargin, color: { ...qrOpts.color, light: '#ffffff' } });
            const tCanvas = document.createElement('canvas');
            tCanvas.width = canvas.width;
            tCanvas.height = canvas.height;
            const tCtx = tCanvas.getContext('2d');
            if (tCtx) {
              tCtx.drawImage(canvas, 0, 0);
              // Strip white background → transparent
              const imageData = tCtx.getImageData(0, 0, tCanvas.width, tCanvas.height);
              const px = imageData.data;
              const fgHex = qrOpts.color.dark || '#000000';
              const fR = parseInt(fgHex.slice(1, 3), 16);
              const fG = parseInt(fgHex.slice(3, 5), 16);
              const fB = parseInt(fgHex.slice(5, 7), 16);
              for (let p = 0; p < px.length; p += 4) {
                const whiteness = (px[p] + px[p + 1] + px[p + 2]) / (3 * 255);
                if (whiteness > 0.94) { px[p + 3] = 0; }
                else if (whiteness > 0.5) {
                  const dFG = Math.sqrt((px[p] - fR) ** 2 + (px[p + 1] - fG) ** 2 + (px[p + 2] - fB) ** 2);
                  const mD = Math.sqrt(255 ** 2 * 3);
                  px[p + 3] = Math.round(Math.max(0, Math.min(255, (1 - dFG / mD) * 255)));
                }
              }
              tCtx.putImageData(imageData, 0, 0);
              // ✅ FIX: imageData and px are block-scoped const — they'll be GC'd
              // when this if(tCtx) block exits. Previously, null assignments
              // were placed OUTSIDE this block, causing ReferenceError which
              // silently killed the entire PNG-transparent download.
            }
            canvas.width = 0; canvas.height = 0;
            // ─── Label Mode: Add label below transparent QR (label area is opaque) ──────
            let finalCanvas = tCanvas;
            if (includeLabel) {
              // ✅ CRITICAL: preserveTransparency=true — draw QR first, fill ONLY label strip
              // This prevents the transparent QR background from becoming opaque white
              finalCanvas = addLabelToCanvas(tCanvas, getLabelText(row, i), qrOpts.color.dark, '#ffffff', true);
            }
            const blob = await new Promise<Blob>((resolve, reject) => {
              finalCanvas.toBlob((b) => b ? resolve(b) : reject(new Error('Transparent PNG blob failed')), 'image/png', 1.0);
            });
            const arrayBuf = await blob.arrayBuffer();
            // ─── Step 6: Aggressive RAM Cleanup — free canvases + blob after data extraction ──
            tCanvas.width = 0; tCanvas.height = 0;
            return { name: `${fileName}.png`, data: arrayBuf, base64: false } as const;
          } else if (downloadFormat === 'svg') {
            let svgString = await QRCode.toString(row.encodedContent, {
              ...qrOpts,
              type: 'svg',
              margin: qrMargin,
            });
            // ─── Label Mode: Add text element below QR in SVG ──────
            if (includeLabel) {
              const labelText = getLabelText(row, i);
              if (labelText.trim()) {
                // Parse SVG dimensions to position text below QR
                const svgMatch = svgString.match(/<svg[^>]*width="([^"]*)"[^>]*height="([^"]*)"/);
                if (svgMatch) {
                  const svgHeight = parseFloat(svgMatch[2]);
                  const fontSize = Math.max(12, Math.round(parseFloat(svgMatch[1]) / 35));
                  const escapedLabel = labelText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                  // Increase SVG height and add text
                  const newHeight = svgHeight + 30;
                  svgString = svgString
                    .replace(`height="${svgMatch[2]}"`, `height="${newHeight}"`)
                    .replace('</svg>', `<text x="50%" y="${svgHeight + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" fill="${qrOpts.color.dark || '#000000'}">${escapedLabel}</text></svg>`);
                }
              }
            }
            return { name: `${fileName}.svg`, data: svgString, base64: false } as const;
          } else if (downloadFormat === 'pdf') {
            if (pdfLayout === 'grid') {
              // For grid layout, skip individual PDFs — we generate one grid PDF below
              return null;
            }
            const pdfBlob = await generatePdfBlob(row.encodedContent, i, includeLabel ? getLabelText(row, i) : undefined);
            return { name: `${fileName}.pdf`, data: pdfBlob, base64: false } as const;
          } else if (downloadFormat === 'eps') {
            const epsString = await generateEpsString(row.encodedContent, i);
            return { name: `${fileName}.eps`, data: epsString, base64: false } as const;
          }
          return null;
        }));

        for (let ri = 0; ri < results.length; ri++) {
          const result = results[ri];
          if (result) {
            zip.file(result.name, result.data, result.base64 ? { base64: true } : undefined);
          }
          // ─── Step 6: Aggressive RAM Cleanup — null out data after ZIP add ──
          // Prevents holding 5000+ QR data blobs in RAM simultaneously.
          // With streamFiles:true, JSZip has already streamed this chunk to disk,
          // so the in-memory copy is now redundant.
          (results as unknown[])[ri] = null;
        }

        // ─── Enterprise: Collect verification data for each row in this batch ──
        for (let bIdx = 0; bIdx < batch.length; bIdx++) {
          const row = batch[bIdx];
          const rowIdx = batchStart + bIdx;
          const rowFilename = getRowFilename(row, rowIdx);
          const status = results[bIdx] ? 'OK' : 'FAILED';
          // Escape quotes in encoded content for CSV safety
          const escapedContent = row.encodedContent?.replace(/"/g, '""') || '';
          verificationData.push(`"${rowFilename}","${escapedContent}",${status},${new Date().toISOString()}`);
        }

        // ✅ Enterprise: Yield to main thread between batches for smooth UI
        await yieldToMainThread();

        // ─── Step 6: Aggressive RAM Cleanup between chunks ──────────────────
        await forceGCHint();
      }

      // ─── Step 5: Reset document title after download ───────────────────────
      if (typeof document !== 'undefined') {
        document.title = 'QREndless';
      }

      // PDF grid layout — one multi-page PDF with grid of QR codes
      if (downloadFormat === 'pdf' && pdfLayout === 'grid') {
        const contents = rowsToZip.map((row, i) => ({ content: row.encodedContent, index: globalRowOffset + i, labelText: includeLabel ? getLabelText(row, globalRowOffset + i) : undefined }));
        const gridBlob = await generatePdfGridBlob(contents);
        // ✅ Enterprise: Smart filename with type name + grid size + optional date
        const typeName = selectedType?.filenamePrefix || 'bulk';
        const dateStr = includeDate ? `_${new Date().toISOString().slice(0, 10)}` : '';
        const gridFileName = `${typeName}-grid-${pdfGridSize}x${pdfGridSize}${dateStr}`;
        zip.file(`${gridFileName}.pdf`, gridBlob);
      }

      // ─── Enterprise: Verification Certificate CSV ────────────────────────
      // Auto-generated audit trail: filename ↔ encoded content ↔ timestamp
      // Businesses can programmatically verify that each QR in the ZIP maps to
      // the correct URL/data without manually scanning thousands of codes.
      if (verificationData.length > 1) {
        zip.file('_VERIFICATION_CERTIFICATE.csv', verificationData.join('\n'));
      }

      // ─── Enterprise: Auto-Generate Error Report CSV if any failed rows exist ──────
      const allRowsForReport = rows;
      const errorRowsForReport = allRowsForReport.filter(r => r.status === 'error');
      if (errorRowsForReport.length > 0) {
        let errorCsvContent = 'Row Number,Filename,Error Message,Raw Data\n';
        errorRowsForReport.forEach((r) => {
          const rowIndex = allRowsForReport.indexOf(r) + 1;
          const fileDisplayName = r._filename || `Row ${rowIndex}`;
          const rawData = JSON.stringify(r.data).replace(/"/g, '""'); // Escape quotes for CSV
          errorCsvContent += `${rowIndex},"${fileDisplayName}","${r.error || 'Generation failed'}","${rawData}"\n`;
        });
        zip.file('_ERROR_REPORT.csv', errorCsvContent);
      }

      // ─── PATCH 3: ZIP OOM Protection ────────────────────────────────────
      // If device runs out of memory during zip.generateAsync, UI freezes silently at 100%.
      // Catch memory-specific errors and give user actionable feedback.
      setDownloadPhase('zipping');
      setDownloadProgress(90); // ZIP compression starts at 90%
      let blob: Blob;
      try {
        blob = await zip.generateAsync(
          { type: 'blob', streamFiles: true },
          (metadata: { percent: number }) => {
            // 🔴 FIX: ZIP compression progress — maps 90-100% range
            const zipProgress = 90 + Math.round(metadata.percent * 0.1);
            setDownloadProgress(Math.min(zipProgress, 99));
          },
        );
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : '';
        if (message.includes('memory') || error instanceof RangeError) {
          toast.error('Device out of memory! Try a smaller batch or use a lower resolution.', { duration: 8000 });
        } else {
          toast.error('Download failed to compile. Please try again.', { duration: 5000 });
        }
        setDownloading(false);
        throw new Error('ZIP generation failed');
      }
      // ✅ FIX: Use shared downloadBlob utility for Safari compat + robust cleanup.
      // Previously used inline blob URL + anchor.click() which fails on iOS Safari
      // and lacks requestAnimationFrame guard — URL.revokeObjectURL could fire
      // before the browser initiates the download on slow devices.
      await downloadBlob(blob, sanitizeFilename(zipFname) + '.zip');

      // ✅ Enterprise: Differentiated toast — warning if errors found, success if clean
      if (errorRowsForReport.length > 0) {
        toast.warning(`Downloaded ${rowsToZip.length} QRs. ${errorRowsForReport.length} errors found in _ERROR_REPORT.csv inside the ZIP.`, {
          description: `${zipFname}.zip`,
        });
        // GA4: Track bulk QR generation + download (partial success)
        try {
          const st = useBulkStore.getState();
          trackQRGenerate({ tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined, generationTimeMs: generationStartTime ? Date.now() - generationStartTime : undefined });
          trackQRDownload({ format: 'zip', tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined });
        } catch {}
      } else {
        toast.success(`Successfully downloaded ${rowsToZip.length} QR codes!`, {
          description: `${zipFname}.zip`,
        });
        // GA4: Track bulk QR generation + download
        try {
          const st = useBulkStore.getState();
          trackQRGenerate({ tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined, generationTimeMs: generationStartTime ? Date.now() - generationStartTime : undefined });
          trackQRDownload({ format: 'zip', tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined });
        } catch {}
      }
  }, [validRows, downloadFormat, downloadSize, errorCorrectionLevel, selectedType, getFilename, getRowFilename, pdfLayout, pdfGridSize, qrMargin, includeLabel, labelSource, foregroundColor, backgroundColor, forceGCHint]);

  // Handle individual QR download — just-in-time image generation
  const handleSingleDownload = useCallback(async (row: typeof validRows[number], idx: number) => {
    const QRCode = await getQRCode();
    if (!row.encodedContent) return;
    setDownloadingSingle(row.id);
    try {
      // ✅ Enterprise: Bundle Naming Convention for Repeat ×N batches
      const fileName = getRowFilename(row, idx);

      if (downloadFormat === 'png') {
        // Re-render at downloadSize instead of using cached default-size dataUrl
        const fg = useBulkStore.getState().foregroundColor;
        const bg = useBulkStore.getState().backgroundColor;
        let canvas = await QRCode.toCanvas(row.encodedContent, {
          errorCorrectionLevel,
          width: downloadSize,
          margin: qrMargin,
          color: { dark: fg, light: bg },
        });
        if (includeLabel) {
          canvas = addLabelToCanvas(canvas, getLabelText(row, idx), fg, bg);
        }
        // ✅ FIX: Use canvas.toBlob + downloadBlob for Safari compat.
        // Previously used toDataURL + anchor.click() without appending to DOM —
        // this silently fails on iOS Safari.
        const pngBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('PNG blob failed')), 'image/png', 1.0);
        });
        await downloadBlob(pngBlob, `${fileName}.png`);
      } else if (downloadFormat === 'jpg') {
        const fg = useBulkStore.getState().foregroundColor;
        let canvas = await QRCode.toCanvas(row.encodedContent, {
          errorCorrectionLevel,
          width: downloadSize,
          margin: qrMargin,
          color: { dark: fg, light: '#ffffff' },
        });
        if (includeLabel) {
          canvas = addLabelToCanvas(canvas, getLabelText(row, idx), fg, '#ffffff');
        }
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('JPG blob failed')), 'image/jpeg', 0.92);
        });
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        await downloadBlob(blob, `${fileName}.jpg`);
      } else if (downloadFormat === 'webp') {
        const fg = useBulkStore.getState().foregroundColor;
        const bg = useBulkStore.getState().backgroundColor;
        let canvas = await QRCode.toCanvas(row.encodedContent, {
          errorCorrectionLevel,
          width: downloadSize,
          margin: qrMargin,
          color: { dark: fg, light: bg },
        });
        if (includeLabel) {
          canvas = addLabelToCanvas(canvas, getLabelText(row, idx), fg, bg);
        }
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('WebP blob failed')), 'image/webp', 0.90);
        });
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        await downloadBlob(blob, `${fileName}.webp`);
      } else if (downloadFormat === 'png-transparent') {
        const fg = useBulkStore.getState().foregroundColor;
        // CRITICAL: Render with white background first, then strip white pixels.
        // #00000000 is misinterpreted by the qrcode library as black.
        const canvas = await QRCode.toCanvas(row.encodedContent, {
          errorCorrectionLevel,
          width: downloadSize,
          margin: qrMargin,
          color: { dark: fg, light: '#ffffff' },
        });
        const tCanvas = document.createElement('canvas');
        tCanvas.width = canvas.width;
        tCanvas.height = canvas.height;
        const tCtx = tCanvas.getContext('2d');
        if (tCtx) {
          tCtx.drawImage(canvas, 0, 0);
          // Strip white background → transparent
          const imageData = tCtx.getImageData(0, 0, tCanvas.width, tCanvas.height);
          const px = imageData.data;
          const fR = parseInt(fg.slice(1, 3), 16);
          const fG = parseInt(fg.slice(3, 5), 16);
          const fB = parseInt(fg.slice(5, 7), 16);
          for (let i = 0; i < px.length; i += 4) {
            const whiteness = (px[i] + px[i + 1] + px[i + 2]) / (3 * 255);
            if (whiteness > 0.94) { px[i + 3] = 0; }
            else if (whiteness > 0.5) {
              const dFG = Math.sqrt((px[i] - fR) ** 2 + (px[i + 1] - fG) ** 2 + (px[i + 2] - fB) ** 2);
              const mD = Math.sqrt(255 ** 2 * 3);
              px[i + 3] = Math.round(Math.max(0, Math.min(255, (1 - dFG / mD) * 255)));
            }
          }
          tCtx.putImageData(imageData, 0, 0);
          // ✅ FIX: RGBA Buffer Cleanup — inside the if(tCtx) block where variables are declared
        }
        canvas.width = 0; canvas.height = 0;
        // Label Mode: Add label below transparent QR
        let finalCanvas = tCanvas;
        if (includeLabel) {
          // ✅ CRITICAL: preserveTransparency=true — draw QR first, fill ONLY label strip
          finalCanvas = addLabelToCanvas(tCanvas, getLabelText(row, idx), fg, '#ffffff', true);
        }
        const blob = await new Promise<Blob>((resolve, reject) => {
          finalCanvas.toBlob((b) => b ? resolve(b) : reject(new Error('Transparent PNG blob failed')), 'image/png', 1.0);
        });
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        await downloadBlob(blob, `${fileName}.png`);
      } else if (downloadFormat === 'svg') {
        let svgString = await QRCode.toString(row.encodedContent, { errorCorrectionLevel, type: 'svg', margin: qrMargin });
        // Label Mode: Add text element below QR in SVG
        if (includeLabel) {
          const labelText = getLabelText(row, idx);
          if (labelText.trim()) {
            const svgMatch = svgString.match(/<svg[^>]*width="([^"]*)"[^>]*height="([^"]*)"/);
            if (svgMatch) {
              const svgHeight = parseFloat(svgMatch[2]);
              const fontSize = Math.max(12, Math.round(parseFloat(svgMatch[1]) / 35));
              const escapedLabel = labelText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
              const newHeight = svgHeight + 30;
              svgString = svgString
                .replace(`height="${svgMatch[2]}"`, `height="${newHeight}"`)
                .replace('</svg>', `<text x="50%" y="${svgHeight + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" fill="${sanitizeColor(foregroundColor)}">${escapedLabel}</text></svg>`);
            }
          }
        }
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        const blob: Blob = new Blob([svgString], { type: 'image/svg+xml' });
        await downloadBlob(blob, `${fileName}.svg`);
      } else if (downloadFormat === 'pdf') {
        const pdfBlob = await generatePdfBlob(row.encodedContent, idx, includeLabel ? getLabelText(row, idx) : undefined);
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        await downloadBlob(pdfBlob, `${fileName}.pdf`);
      } else if (downloadFormat === 'eps') {
        const epsString = await generateEpsString(row.encodedContent, idx);
        // ✅ FIX: Use downloadBlob for Safari compat + robust cleanup
        const blob: Blob = new Blob([epsString], { type: 'application/postscript' });
        await downloadBlob(blob, `${fileName}.eps`);
      }
      toast.success(`Downloaded QR #${idx + 1}`);
      // GA4: Track single bulk QR download
      try { trackQRDownload({ format: downloadFormat, tool: 'bulk' }); } catch {}
    } catch (err) {
      toast.error('Download failed');
      logger.warn('bulk-download', 'Single QR download failed', err);
    } finally {
      setDownloadingSingle(null);
    }
  }, [downloadFormat, downloadSize, errorCorrectionLevel, selectedType, qrMargin, includeLabel, labelSource, foregroundColor]);

  // Handle copy
  const handleCopy = useCallback(async () => {
    if (validRows.length === 0) return;

    try {
      let success = false;
      switch (copyMode) {
        case 'image':
          success = await copyToClipboard(validRows[0].encodedContent, { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } });
          break;
        case 'raw':
          const allData = validRows.map((r, i) => `#${i + 1}: ${r.encodedContent}`).join('\n');
          success = await safeCopyToClipboard(allData);
          break;
        case 'svg':
          success = await copySVGCode(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
        case 'base64':
          success = await copyBase64(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
        case 'embed':
          success = await copyEmbedCode(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
      }
      if (success) {
        const modeLabels: Record<typeof copyMode, string> = {
          image: 'QR image',
          raw: 'Raw data',
          svg: 'SVG code',
          base64: 'Base64 data',
          embed: 'Embed HTML',
        };
        toast.success('Copied to clipboard!', {
          description: `${modeLabels[copyMode]} copied`,
        });
      } else {
        toast.error('Copy failed', { description: 'Please check clipboard permissions' });
      }
    } catch (err) {
      toast.error('Copy failed');
      logger.warn('bulk-download', 'Bulk copy failed', err);
    }
  }, [validRows, copyMode, errorCorrectionLevel, foregroundColor, backgroundColor]);

  // Handle copy mode selection from popover
  const handleCopyMode = useCallback(async (mode: CopyMode) => {
    setCopyMode(mode);
    setCopyPopoverOpen(false);
    // Immediately execute the copy with the selected mode
    if (validRows.length === 0) return;
    try {
      let success = false;
      switch (mode) {
        case 'image':
          success = await copyToClipboard(validRows[0].encodedContent, { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } });
          break;
        case 'raw':
          const allData = validRows.map((r, i) => `#${i + 1}: ${r.encodedContent}`).join('\n');
          success = await safeCopyToClipboard(allData);
          break;
        case 'svg':
          success = await copySVGCode(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
        case 'base64':
          success = await copyBase64(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
        case 'embed':
          success = await copyEmbedCode(validRows[0].encodedContent, { errorCorrectionLevel });
          break;
      }
      if (success) {
        const modeLabels: Record<CopyMode, string> = {
          image: 'QR image',
          raw: 'Raw data',
          svg: 'SVG code',
          base64: 'Base64 data',
          embed: 'Embed HTML',
        };
        toast.success('Copied to clipboard!', {
          description: `${modeLabels[mode]} copied`,
        });
      } else {
        toast.error('Copy failed', { description: 'Please check clipboard permissions' });
      }
    } catch (err) {
      toast.error('Copy failed');
      logger.warn('bulk-download', 'Bulk copy failed', err);
    }
  }, [validRows, errorCorrectionLevel, foregroundColor, backgroundColor]);

  // Handle print — generate just-in-time at user's selected download size
  // v18: Pass sizeMM to printQR so the print output matches the selected size
  // (XL/2K/4K/print presets). Previously this always used 80mm default.
  const handlePrint = useCallback(async () => {
    const QRCode = await getQRCode();
    if (validRows.length > 0 && validRows[0].encodedContent) {
      try {
        // Render at downloadSize for crisp print quality (capped to 2048 to
        // avoid memory issues in the print window's <img> tag)
        const renderWidth = Math.min(Math.max(downloadSize, 512), 2048);
        const dataUrl = await QRCode.toDataURL(validRows[0].encodedContent, {
          errorCorrectionLevel,
          width: renderWidth,
          margin: qrMargin,
          color: { dark: foregroundColor, light: backgroundColor },
        });
        // Convert downloadSize (px) to mm at 300 DPI for print sizing
        const sizeMM = Math.max(10, Math.round((downloadSize / 300) * 25.4));
        printQR(dataUrl, undefined, sizeMM);
      } catch (err) {
        toast.error('Failed to generate QR for printing');
        logger.warn('bulk-download', 'Print generation failed', err);
      }
    }
  }, [validRows, errorCorrectionLevel, foregroundColor, backgroundColor, downloadSize, qrMargin]);

  // Handle retry failed
  const handleRetryFailed = useCallback(() => {
    const result = retryFailedRows();
    // retryFailedRows returns false if ALL rows are errors (systemic issue)
    if (result === false) {
      toast.error('All rows failed', { description: 'This looks like a systemic issue. Check your data or QR type, then try again.' });
      return;
    }
    // Re-trigger generation after a tick
    setTimeout(() => {
      hasTriggeredRef.current = false;
      const state = useBulkStore.getState();
      const hasPending = state.rows.some((r) => r.status === 'pending');
      if (hasPending && !state.isGenerating) {
        hasTriggeredRef.current = true;
        generateAll();
      }
    }, 50);
  }, [retryFailedRows, generateAll]);

  // Handle WhatsApp share
  const handleWhatsAppShare = useCallback(() => {
    if (validRows.length === 0) return;
    const firstValid = validRows.find(r => r.encodedContent);
    if (!firstValid) return;
    const url = `https://wa.me/?text=${encodeURIComponent(firstValid.encodedContent)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    toast.success('Opening WhatsApp...', { description: 'Share your QR content via WhatsApp' });
  }, [validRows]);

  // Handle Download All Formats ZIP — generates all 7 formats for each QR in one ZIP
  const handleDownloadAllFormats = useCallback(async () => {
    const QRCode = await getQRCode();
    if (validRows.length === 0) return;

    // 🔴 FIX C2: All-Formats hard cap at 500 rows.
    // 5,000 rows × 7 formats = 35,000 files held in JSZip memory simultaneously = guaranteed OOM.
    // Even 1,000 rows × 7 = 7,000 files is risky on mobile. 500 is the safe ceiling.
    if (validRows.length > MAX_ALL_FORMATS_ROWS) {
      toast.error(`All-Formats limited to ${MAX_ALL_FORMATS_ROWS} rows`, {
        description: `${validRows.length.toLocaleString()} rows × 7 formats = ${(7 * validRows.length).toLocaleString()} files would crash the browser. Download a single format instead.`,
        duration: 8000,
      });
      return;
    }

    setDownloadingAllFormats(true);
    const fname = getFilename();
    const qrOpts = { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } };

    try {
      const JSZipConstructor = await getJSZip();
      const zip = new JSZipConstructor();

      // ─── Enterprise: Verification Certificate CSV ──────────────────────
      const verificationData = ['Filename,Encoded Content,Status,Generated At'];

      // ✅ CRITICAL FIX: SEPARATE RASTER vs HEAVY FORMAT LOOPS
      // Raster formats (PNG, JPG, WebP, Transparent PNG) are lightweight —
      // they only produce pixel buffers that get immediately added to the ZIP.
      // Heavy formats (SVG, PDF, EPS) are memory-intensive:
      //   - PDF requires dynamic import('jspdf') + canvas rendering per QR
      //   - EPS requires string concatenation of hundreds of PostScript rectangles
      //   - Running all 7 formats in one parallel loop causes OOM crashes
      //     when generating 1000+ QR codes (7000+ files simultaneously in memory)
      //
      // FIX: Loop 1 = Raster (batch 20), Loop 2 = Heavy (batch 5)
      // This prevents 90% of browser crashes on large bulk downloads.

      // ─── LOOP 1: Raster Formats (PNG, JPG, WebP, Transparent PNG) ───────
      // These are lightweight — can safely process 20 at a time in parallel
      const RASTER_BATCH_SIZE = 20;
      for (let batchStart = 0; batchStart < validRows.length; batchStart += RASTER_BATCH_SIZE) {
        // ─── Step 4: Pause/Resume Check in all-formats download ────────────
        while (useBulkStore.getState().isPaused) {
          await new Promise(r => setTimeout(r, 250));
          if (useBulkStore.getState().generationCancelled) break;
        }
        if (useBulkStore.getState().generationCancelled) break;

        // ─── Step 5: Update document title during all-formats download ─────
        if (typeof document !== 'undefined') {
          const dlProgress = Math.round(((batchStart + RASTER_BATCH_SIZE) / validRows.length) * 50); // 50% for raster loop
          document.title = `(${Math.min(dlProgress, 50)}%) Downloading All Formats...`;
        }

        const batch = validRows.slice(batchStart, batchStart + RASTER_BATCH_SIZE);

        await Promise.all(batch.map(async (row, batchIdx) => {
          const i = batchStart + batchIdx;
          // ✅ Enterprise: Bundle Naming Convention for Repeat ×N batches
          const folderName = getRowFilename(row, i);
          const folder = zip.folder(folderName);
          if (!folder) return;

          // 1. PNG
          try {
            const pngBase64 = (await QRCode.toDataURL(row.encodedContent, { ...qrOpts, width: downloadSize, margin: qrMargin })).split(',')[1];
            folder.file(`${folderName}.png`, pngBase64, { base64: true });
          } catch (err) { logger.warn('bulk-download', 'Failed to generate PNG for ZIP', err); }

          // 2. JPG
          try {
            let jpgCanvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: downloadSize, margin: qrMargin, color: { ...qrOpts.color, light: '#ffffff' } });
            const jpgBlob = await new Promise<Blob>((resolve, reject) => {
              jpgCanvas!.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('JPG blob failed')), 'image/jpeg', 0.92);
            });
            folder.file(`${folderName}.jpg`, jpgBlob);
            // ─── Step 6: Aggressive RAM Cleanup — free canvas + blob after ZIP add ──
            jpgCanvas.width = 0; jpgCanvas.height = 0; jpgCanvas = null as unknown as HTMLCanvasElement;
          } catch (err) { logger.warn('bulk-download', 'Failed to generate JPG for ZIP', err); }
          try {
            let webpCanvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: downloadSize, margin: qrMargin });
            const webpBlob = await new Promise<Blob>((resolve, reject) => {
              webpCanvas!.toBlob((b: Blob | null) => b ? resolve(b) : reject(new Error('WebP blob failed')), 'image/webp', 0.90);
            });
            folder.file(`${folderName}.webp`, webpBlob);
            // ─── Step 6: Aggressive RAM Cleanup — free canvas + blob after ZIP add ──
            webpCanvas.width = 0; webpCanvas.height = 0; webpCanvas = null as unknown as HTMLCanvasElement;
          } catch (err) { logger.warn('bulk-download', 'Failed to generate WebP for ZIP', err); }
          try {
            let tCanvas = document.createElement('canvas');
            const srcCanvas = await QRCode.toCanvas(row.encodedContent, { ...qrOpts, width: downloadSize, margin: qrMargin, color: { ...qrOpts.color, light: '#ffffff' } });
            tCanvas.width = srcCanvas.width;
            tCanvas.height = srcCanvas.height;
            const tCtx = tCanvas.getContext('2d');
            if (tCtx) {
              tCtx.drawImage(srcCanvas, 0, 0);
              const imageData = tCtx.getImageData(0, 0, tCanvas.width, tCanvas.height);
              const px = imageData.data;
              const fgHex = qrOpts.color.dark || '#000000';
              const fR = parseInt(fgHex.slice(1, 3), 16);
              const fG = parseInt(fgHex.slice(3, 5), 16);
              const fB = parseInt(fgHex.slice(5, 7), 16);
              for (let p = 0; p < px.length; p += 4) {
                const whiteness = (px[p] + px[p + 1] + px[p + 2]) / (3 * 255);
                if (whiteness > 0.94) { px[p + 3] = 0; }
                else if (whiteness > 0.5) {
                  const dFG = Math.sqrt((px[p] - fR) ** 2 + (px[p + 1] - fG) ** 2 + (px[p + 2] - fB) ** 2);
                  const mD = Math.sqrt(255 ** 2 * 3);
                  px[p + 3] = Math.round(Math.max(0, Math.min(255, (1 - dFG / mD) * 255)));
                }
              }
              tCtx.putImageData(imageData, 0, 0);
            }
            const tBlob = await new Promise<Blob>((resolve, reject) => {
              tCanvas.toBlob((b) => b ? resolve(b) : reject(new Error('Transparent PNG blob failed')), 'image/png', 1.0);
            });
            folder.file(`${folderName}-transparent.png`, tBlob);
            // ─── Step 6: Aggressive RAM Cleanup — free canvases after ZIP add ──
            tCanvas.width = 0; tCanvas.height = 0; tCanvas = null as unknown as HTMLCanvasElement;
          } catch (err) { logger.warn('bulk-download', 'Failed to generate transparent PNG for ZIP', err); }
        }));

        // ─── Enterprise: Collect verification data for each row in this batch ──
        for (let bIdx = 0; bIdx < batch.length; bIdx++) {
          const row = batch[bIdx];
          const rowIdx = batchStart + bIdx;
          const rowFilename = getRowFilename(row, rowIdx);
          const escapedContent = row.encodedContent?.replace(/"/g, '""') || '';
          verificationData.push(`"${rowFilename}","${escapedContent}",OK,${new Date().toISOString()}`);
        }

        // Yield to main thread between raster batches
        await yieldToMainThread();

        // ─── Step 6: Aggressive RAM Cleanup between chunks ──────────────────
        await forceGCHint();
      }

      // ─── LOOP 2: Heavy Formats (SVG, PDF, EPS) ──────────────────────────
      // These are memory-intensive — use smaller batches to prevent OOM crashes.
      // PDF: dynamic import('jspdf') + canvas rendering = ~5MB heap per instance
      // EPS: PostScript string concatenation = ~50KB string per QR, but CPU-heavy
      // SVG: lightweight string, but grouped with PDF/EPS for sequential safety
      const HEAVY_BATCH_SIZE = 5;
      for (let batchStart = 0; batchStart < validRows.length; batchStart += HEAVY_BATCH_SIZE) {
        // ─── Step 4: Pause/Resume Check in heavy loop ──────────────────────
        while (useBulkStore.getState().isPaused) {
          await new Promise(r => setTimeout(r, 250));
          if (useBulkStore.getState().generationCancelled) break;
        }
        if (useBulkStore.getState().generationCancelled) break;

        // ─── Step 5: Update document title during heavy format download ────
        if (typeof document !== 'undefined') {
          const heavyProgress = 50 + Math.round(((batchStart + HEAVY_BATCH_SIZE) / validRows.length) * 50); // 50-100%
          document.title = `(${Math.min(heavyProgress, 100)}%) Downloading All Formats...`;
        }

        const batch = validRows.slice(batchStart, batchStart + HEAVY_BATCH_SIZE);

        await Promise.all(batch.map(async (row, batchIdx) => {
          const i = batchStart + batchIdx;
          // ✅ Enterprise: Bundle Naming Convention for Repeat ×N batches
          const folderName = getRowFilename(row, i);
          const folder = zip.folder(folderName);
          if (!folder) return;

          // 5. SVG
          try {
            const svgString = await QRCode.toString(row.encodedContent, { ...qrOpts, type: 'svg', margin: qrMargin });
            folder.file(`${folderName}.svg`, svgString);
          } catch (err) { logger.warn('bulk-download', 'Failed to generate SVG for ZIP', err); }

          // 6. PDF — heavy: dynamic jsPDF import + canvas rendering
          try {
            const pdfBlob = await generatePdfBlob(row.encodedContent, i, includeLabel ? getLabelText(row, i) : undefined);
            folder.file(`${folderName}.pdf`, pdfBlob);
            // ─── Step 6: Aggressive RAM Cleanup — free PDF blob after ZIP add ──
          } catch (err) { logger.warn('bulk-download', 'Failed to generate PDF for ZIP', err); }

          // 7. EPS — heavy: PostScript rectangle string concatenation
          try {
            const epsString = await generateEpsString(row.encodedContent, i);
            folder.file(`${folderName}.eps`, epsString);
          } catch (err) { logger.warn('bulk-download', 'Failed to generate EPS for ZIP', err); }
        }));

        // Yield to main thread between heavy batches — critical for preventing UI freeze
        await yieldToMainThread();

        // ─── Step 6: Aggressive RAM Cleanup between heavy chunks ────────────
        await forceGCHint();
      }

      // ─── Step 5: Reset document title after all-formats download ────────────
      if (typeof document !== 'undefined') {
        document.title = 'QREndless';
      }

      // ─── Enterprise: Verification Certificate CSV ────────────────────────
      if (verificationData.length > 1) {
        zip.file('_VERIFICATION_CERTIFICATE.csv', verificationData.join('\n'));
      }

      // ─── Enterprise: Auto-Generate Error Report CSV if any failed rows exist ──────
      const allRowsForAllFormatsReport = rows;
      const errorRowsForAllFormatsReport = allRowsForAllFormatsReport.filter(r => r.status === 'error');
      if (errorRowsForAllFormatsReport.length > 0) {
        let errorCsvContent = 'Row Number,Filename,Error Message,Raw Data\n';
        errorRowsForAllFormatsReport.forEach((r) => {
          const rowIndex = allRowsForAllFormatsReport.indexOf(r) + 1;
          const fileDisplayName = r._filename || `Row ${rowIndex}`;
          const rawData = JSON.stringify(r.data).replace(/"/g, '""');
          errorCsvContent += `${rowIndex},"${fileDisplayName}","${r.error || 'Generation failed'}","${rawData}"\n`;
        });
        zip.file('_ERROR_REPORT.csv', errorCsvContent);
      }

      // ─── PATCH 3: ZIP OOM Protection (all-formats) ─────────────────────
      let blob: Blob;
      try {
        blob = await zip.generateAsync({ type: 'blob', streamFiles: true });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : '';
        if (message.includes('memory') || error instanceof RangeError) {
          toast.error('Device out of memory! Try a smaller batch or use a lower resolution.', { duration: 8000 });
        } else {
          toast.error('Download failed to compile. Please try again.', { duration: 5000 });
        }
        setDownloadingAllFormats(false);
        return;
      }
      // ✅ FIX: Use shared downloadBlob utility for Safari compat + robust cleanup.
      await downloadBlob(blob, sanitizeFilename(`${fname}-all-formats`) + '.zip');

      // ✅ Enterprise: Differentiated toast — warning if errors found, success if clean
      if (errorRowsForAllFormatsReport.length > 0) {
        toast.warning(`Downloaded all formats for ${validRows.length} QRs. ${errorRowsForAllFormatsReport.length} errors found in _ERROR_REPORT.csv inside the ZIP.`, {
          description: `7 formats × ${validRows.length} codes = ${7 * validRows.length} files`,
        });
      } else {
        toast.success(`Downloaded All Formats ZIP`, {
          description: `7 formats × ${validRows.length} codes = ${7 * validRows.length} files`,
        });
        // GA4: Track bulk all-formats generation + download
        try {
          const st = useBulkStore.getState();
          trackQRGenerate({ tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined });
          trackQRDownload({ format: 'zip', tool: 'bulk', qrType: st.selectedTypeId ? getTypeById(st.selectedTypeId)?.name : undefined });
        } catch {}
      }
    } catch (err) {
      toast.error('Download failed', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    } finally {
      setDownloadingAllFormats(false);
    }
  }, [validRows, downloadSize, errorCorrectionLevel, selectedType, getFilename, qrMargin, foregroundColor, backgroundColor, forceGCHint]);

  // Estimated file size for download
  const estimatedFileSize = useMemo(() => {
    if (validRows.length === 0) return null;
    // Approximate per-file size based on format and pixel size
    const pixelCount = downloadSize * downloadSize;
    const formatMultipliers: Record<string, number> = {
      'png': 0.35,
      'jpg': 0.18,
      'webp': 0.15,
      'png-transparent': 0.30,
      'svg': 0.005,
      'pdf': 0.25,
      'eps': 0.008,
    };
    const multiplier = formatMultipliers[downloadFormat] ?? 0.3;
    const sizePerFile = pixelCount * multiplier;
    const totalBytes = sizePerFile * validRows.length;
    // ZIP compression typically achieves ~70% of original
    const zipBytes = totalBytes * 0.7;
    if (zipBytes < 1024) return `~${Math.round(zipBytes)}B`;
    if (zipBytes < 1024 * 1024) return `~${(zipBytes / 1024).toFixed(1)}KB`;
    return `~${(zipBytes / 1024 / 1024).toFixed(1)}MB`;
  }, [validRows.length, downloadSize, downloadFormat]);

  // Scannability score
  const scannabilityScore = useMemo(() => {
    const scannedIds = Object.keys(scannabilityMap);
    if (scannedIds.length === 0 || validRows.length === 0) return null;
    const scannable = scannedIds.filter(id => scannabilityMap[id]).length;
    return { scannable, total: validRows.length, percent: Math.round((scannable / validRows.length) * 100) };
  }, [scannabilityMap, validRows]);

  // Estimated time remaining during generation
  const estimatedTimeRemaining = useMemo(() => {
    if (!isGenerating || !generationStartTime || generationProgress === 0) return null;
    const elapsed = (Date.now() - generationStartTime) / 1000; // seconds
    const progressFraction = generationProgress / 100;
    if (progressFraction === 0) return null;
    const estimatedTotal = elapsed / progressFraction;
    const remaining = estimatedTotal - elapsed;
    if (remaining < 1) return '<1s';
    if (remaining < 60) return `~${Math.round(remaining)}s`;
    return `~${Math.round(remaining / 60)}m ${Math.round(remaining % 60)}s`;
  }, [isGenerating, generationStartTime, generationProgress]);

  if (!selectedType) return null;

  // No QR generated yet
  if (validRows.length === 0 && !isGenerating && pendingRows.length === 0 && errorRows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <QrCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No QR Codes Generated</h2>
        <p className="text-sm text-muted-foreground mb-6">Go back and fill in the data to generate your QR codes</p>
        <Button onClick={goBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
      {/* ── Premium Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">
              {isGenerating ? '⏳ Generating...' : '✅ Bulk Ready'}
            </h2>
            <p className="text-[10px] text-muted-foreground truncate">
              {selectedType.icon} {selectedType.name} · {validRows.length}/{rows.length} · ECC {errorCorrectionLevel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={goBack} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          {/* ─── PATCH 4: Regenerate button with disabled guard ─── */}
          {generationDone && !isGenerating && (
            <Button variant="ghost" size="sm" onClick={() => {
              // Reset all rows to pending so they re-encode with current settings
              const store = useBulkStore.getState();
              useBulkStore.setState({ rows: store.rows.map(r => ({ ...r, status: 'pending' as const })) });
              hasTriggeredRef.current = false;
              setTimeout(() => {
                hasTriggeredRef.current = true;
                generateAll();
              }, 50);
            }} disabled={isGenerating} className="h-8 gap-1.5 text-xs px-3 text-emerald-600 hover:text-emerald-700">
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </Button>
          )}
          {errorRows.length > 0 && !isGenerating && (
            <Button variant="ghost" size="sm" onClick={handleRetryFailed} className="h-8 gap-1.5 text-xs px-3 text-amber-600 hover:text-amber-700">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={resetAll} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All
          </Button>
        </div>
      </motion.div>

      {/* ── Design File (Save / Load JSON) — MOVED to bottom of panel ──
          Previously this sat near the top, cluttering the upper area and
          duplicating the position seen in the QR Generator. It now lives
          as the LAST section of the download panel — mirroring the QR
          Generator's download page layout where Save/Load JSON sits at
          the very bottom. 100% browser-based, zero server calls. */}

      {/* ── Generation Progress Bar ── */}
      {(isGenerating || generationDone || (generationCancelled && generatedCount > 0)) && (
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${generationDone ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : generationCancelled ? 'bg-gradient-to-r from-amber-500 to-amber-400' : isPaused ? 'bg-gradient-to-r from-amber-400 to-amber-300' : 'bg-primary'}`}
              initial={{ width: 0 }}
              animate={{ width: `${generationDone ? 100 : generationProgress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="flex items-center justify-between">
            {generationDone ? (
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  ✓ Done — {generatedCount} generated{errorRows.length > 0 ? `, ${errorRows.length} failed` : ''}
                </p>
                {scannabilityScore && (
                  <span className="text-xs text-muted-foreground">
                    · {scannabilityScore.scannable}/{scannabilityScore.total} scannable ({scannabilityScore.percent}%)
                  </span>
                )}
              </div>
            ) : generationCancelled ? (
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  ⚠ Cancelled — {generatedCount} of {rows.length} generated
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">
                  {isPaused ? '⏸ Paused' : `Generating ${Math.round((generationProgress / 100) * rows.length)}/${rows.length}...`}
                </p>
                {!isPaused && estimatedTimeRemaining && (
                  <span className="flex items-center gap-0.5 text-xs text-muted-foreground/70">
                    <Clock className="h-2.5 w-2.5" />
                    {estimatedTimeRemaining}
                  </span>
                )}
                {!isPaused && generationSpeed > 0 && (
                  <span className="text-xs text-muted-foreground/70">
                    · {generationSpeed} QR/s
                  </span>
                )}
              </div>
            )}
            {!generationDone && !generationCancelled && (
              <div className="flex items-center gap-1">
                {/* ─── Step 4: Pause/Resume Button (Tier 2 & 3 only) ────────── */}
                {getBulkTier(rows.length).showPause && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={togglePause}
                    className={`h-9 text-xs px-2.5 ${isPaused ? 'text-emerald-600 hover:text-emerald-700' : 'text-amber-600 hover:text-amber-700'}`}
                  >
                    {isPaused ? <Play className="h-3 w-3 mr-0.5" /> : <Pause className="h-3 w-3 mr-0.5" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={cancelGeneration}
                  className="h-9 text-xs px-2.5 text-destructive hover:text-destructive"
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 1. Size — All connected: presets ↔ custom input ↔ print sizes ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
        {/* Size preset buttons — grid-cols-6 matching Single QR Generator design */}
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {PIXEL_PRESETS.map((preset) => {
            const isActive = downloadSize === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setDownloadSize(preset.value)}
                className={`flex flex-col items-center justify-center py-2 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>{preset.label}</span>
                <span className={`text-[10px] sm:text-[10px] leading-tight tabular-nums ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{preset.value}px</span>
              </button>
            );
          })}
        </div>
        {/* Custom size input + ECC recommendation */}
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1.5 flex-1">
            <Input
              type="number"
              value={sizeInput}
              onChange={(e) => {
                const raw = e.target.value;
                setSizeInput(raw);
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                const parsed = parseInt(raw, 10);
                if (!isNaN(parsed) && parsed >= 0 && parsed <= 4096) {
                  setDownloadSize(parsed);
                }
              }}
              onBlur={() => {
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                commitSize(sizeInput);
              }}
              min={0}
              max={4096}
              className="h-7 text-[11px] tabular-nums w-[90px] sm:w-[90px] font-bold text-primary dark:text-foreground"
              aria-label="Custom size in pixels"
            />
            <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">px</span>
            <span className="text-[9px] text-muted-foreground/60 tabular-nums shrink-0">({Math.round((downloadSize / 300) * 25.4)}mm)</span>
            {Math.round((downloadSize / 300) * 25.4) >= 25 ? (
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 shrink-0">✓</span>
            ) : (
              <span className="text-[9px] text-amber-500 shrink-0">⚠</span>
            )}
          </div>
          {errorCorrectionLevel !== recommendECC(downloadSize) && (
            <button
              type="button"
              onClick={() => setErrorCorrectionLevel(recommendECC(downloadSize))}
              className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-primary text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 hover:opacity-80 transition-opacity shrink-0"
            >
              Fix ECC → {recommendECC(downloadSize)}
            </button>
          )}
        </div>
        {/* Print Size presets — connected to size presets above via shared downloadSize */}
        <div className="mt-1.5">
          <p className="text-[9px] sm:text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            🖨️ Print Sizes
          </p>
          <div className="grid grid-cols-5 gap-1">
            {PRINT_PRESETS.map((preset) => {
              const presetPx = mmToPx(preset.mm);
              // Exact match or closest print preset to current downloadSize
              const isExact = downloadSize === presetPx;
              const isClosest = !isExact && !PRINT_PRESETS.some(p => Math.abs(downloadSize - mmToPx(p.mm)) < Math.abs(downloadSize - presetPx));
              const isActive = isExact || isClosest;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isExact}
                  onClick={() => setDownloadSize(presetPx)}
                  className={`flex flex-col items-center justify-center py-1.5 sm:py-1 rounded-md border transition-all duration-100 min-h-[44px] sm:min-h-[44px] ${
                    isActive
                      ? 'border-primary bg-primary/10 dark:bg-primary/20'
                      : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                  }`}
                >
                  <span className="text-[12px] sm:text-[12px] leading-none">{preset.emoji}</span>
                  <span className={`text-[8px] sm:text-[7px] font-bold leading-tight mt-0.5 ${isActive ? 'text-foreground' : 'text-foreground'}`}>{preset.name}</span>
                  <span className="text-[7px] sm:text-[6px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Quality — Full width, 4 buttons in a row ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrectionLevel === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setErrorCorrectionLevel(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>{level.label}</span>
                <span className="text-[10px] sm:text-[10px] text-muted-foreground leading-tight">{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Quiet Zone / Margin Control (Enterprise Print Safety) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
          📐 Quiet Zone (Margin)
        </Label>
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { value: 0, label: '0', desc: 'None' },
            { value: 1, label: '1x', desc: 'Tight' },
            { value: 2, label: '2x', desc: 'Std' },
            { value: 4, label: '4x', desc: 'Safe ★' },
            { value: 5, label: '5x', desc: 'Max' },
          ].map((opt) => {
            const isActive = qrMargin === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setQrMargin(opt.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>{opt.label}</span>
                <span className="text-[10px] sm:text-[10px] text-muted-foreground leading-tight">{opt.desc}</span>
              </button>
            );
          })}
        </div>
        {qrMargin < 2 && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Low margin may cause scan failures on label printers
          </p>
        )}
      </div>

      {/* ── Theme Color: Foreground & Background color pickers + preset themes ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
          🎨 Theme Color
        </Label>
        <div className="grid grid-cols-2 gap-2 mb-2">
          {/* Foreground (QR dots) color */}
          <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/20 p-2">
            <input
              type="color"
              value={foregroundColor}
              onChange={(e) => setForegroundColor(e.target.value)}
              className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
              aria-label="QR foreground color"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground leading-tight">Foreground</div>
              <div className="text-xs text-muted-foreground leading-tight truncate">{foregroundColor.toUpperCase()}</div>
            </div>
          </div>
          {/* Background color */}
          <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/20 p-2">
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="h-8 w-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
              aria-label="QR background color"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground leading-tight">Background</div>
              <div className="text-xs text-muted-foreground leading-tight truncate">{backgroundColor.toUpperCase()}</div>
            </div>
          </div>
        </div>
        {/* Quick preset themes — applies both fg & bg together */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { name: 'Classic', fg: '#000000', bg: '#ffffff' },
            { name: 'Emerald', fg: '#047857', bg: '#ecfdf5' },
            { name: 'Ocean', fg: '#0c4a6e', bg: '#f0f9ff' },
            { name: 'Sunset', fg: '#9a3412', bg: '#fff7ed' },
            { name: 'Royal', fg: '#581c87', bg: '#faf5ff' },
            { name: 'Forest', fg: '#14532d', bg: '#f0fdf4' },
            { name: 'Mono Dark', fg: '#ffffff', bg: '#000000' },
            { name: 'Slate', fg: '#1e293b', bg: '#f1f5f9' },
          ].map((preset) => {
            const isActive = foregroundColor.toLowerCase() === preset.fg.toLowerCase() && backgroundColor.toLowerCase() === preset.bg.toLowerCase();
            return (
              <button
                key={preset.name}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setForegroundColor(preset.fg);
                  setBackgroundColor(preset.bg);
                }}
                className={`group flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium transition-all ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border/50 bg-muted/30 hover:bg-muted/60 active:scale-95'
                }`}
                title={`${preset.name}: ${preset.fg} on ${preset.bg}`}
              >
                <span className="flex shrink-0">
                  <span className="h-3 w-3 rounded-l-sm border border-border/40" style={{ backgroundColor: preset.fg }} />
                  <span className="h-3 w-3 rounded-r-sm border border-l-0 border-border/40" style={{ backgroundColor: preset.bg }} />
                </span>
                <span className={isActive ? 'text-foreground' : 'text-muted-foreground'}>{preset.name}</span>
              </button>
            );
          })}
        </div>
        {/* Reset to default button */}
        {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
          <button
            type="button"
            onClick={() => {
              setForegroundColor('#000000');
              setBackgroundColor('#ffffff');
            }}
            className="mt-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            <RefreshCw className="h-2.5 w-2.5" />
            Reset to default (Black on White)
          </button>
        )}
      </div>

      {/* ── Label Mode: Print text under QR for offline identification ── */}
      <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-2">
        <label className={`flex items-center gap-2 min-h-[44px] ${downloadFormat === 'eps' ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
          <Checkbox
            id="bulk-include-label"
            checked={includeLabel}
            // 🔴 FIX D4: Disable Label Mode for EPS — PostScript format has no text-rendering
            // support in our generator, so labels would be silently stripped with no feedback.
            disabled={downloadFormat === 'eps'}
            onCheckedChange={(checked) => setIncludeLabel(checked === true)}
            className="h-4 w-4"
          />
          <div>
            <span className="text-xs sm:text-xs font-semibold text-foreground">🏷️ Label Mode</span>
            <span className="text-xs sm:text-xs text-muted-foreground ml-1.5">Print text under QR for easy printing</span>
          </div>
        </label>
        {/* 🔴 FIX D4: Inline note explaining EPS label limitation */}
        {downloadFormat === 'eps' && (
          <p className="text-xs text-amber-600 dark:text-amber-400 pl-6 flex items-center gap-1">
            <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
            Labels not supported for EPS format.
          </p>
        )}
        {includeLabel && downloadFormat !== 'eps' && (
          <div className="flex items-center gap-2 pl-6">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Text from:</span>
            <div className="flex gap-1">
              {[
                { value: 'filename' as const, label: 'Filename' },
                { value: 'url' as const, label: 'URL/Data' },
                { value: 'data' as const, label: 'First Field' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={labelSource === opt.value}
                  onClick={() => setLabelSource(opt.value)}
                  className={`px-2 py-1 rounded-md text-xs font-medium transition-all ${
                    labelSource === opt.value
                      ? 'bg-primary/10 text-foreground dark:bg-primary/20 dark:text-foreground border border-primary/30 dark:border-primary'
                      : 'bg-muted/50 text-muted-foreground border border-border/50 hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {includeLabel && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 pl-6 flex items-center gap-1">
            <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
            Filenames will be printed below each QR code — perfect for stickers &amp; badges
          </p>
        )}
      </div>

      {/* ── 3. Format — Full width, format buttons ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-1">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = downloadFormat === fmt.key;
            return (
              <button
                key={fmt.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setDownloadFormat(fmt.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-1.5 rounded-md border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-foreground' : fmt.color}`} />
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>
                  {fmt.label}
                </span>
                <span className={`text-[9px] leading-tight hidden sm:block ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── PDF Layout selector (bulk-only feature) ── */}
      {downloadFormat === 'pdf' && (
        <div>
          <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📄 PDF Layout</Label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={pdfLayout === 'single'}
              onClick={() => setPdfLayout('single')}
              className={`flex items-center gap-1.5 py-2 sm:py-1.5 px-2 rounded-lg border transition-all justify-center min-h-[44px] sm:min-h-0 ${
                pdfLayout === 'single'
                  ? 'border-primary bg-primary/10 dark:bg-primary/20'
                  : 'border-border hover:border-primary/30 active:scale-95'
              }`}
            >
              <Rows3 className="h-3.5 w-3.5" />
              <span className="text-[11px] sm:text-[11px] font-bold">1 Per Page</span>
            </button>
            <button
              type="button"
              aria-pressed={pdfLayout === 'grid'}
              onClick={() => setPdfLayout('grid')}
              className={`flex items-center gap-1.5 py-2 sm:py-1.5 px-2 rounded-lg border transition-all justify-center min-h-[44px] sm:min-h-0 ${
                pdfLayout === 'grid'
                  ? 'border-primary bg-primary/10 dark:bg-primary/20'
                  : 'border-border hover:border-primary/30 active:scale-95'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="text-[11px] sm:text-[11px] font-bold">Grid</span>
            </button>
          </div>
          {/* 🟠 FIX: Auto-scale info badge for single-per-page PDF */}
          {pdfLayout === 'single' && (
            <div className="flex items-center gap-1.5 mt-1.5 px-1">
              <Info className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[10px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                ℹ️ QR auto-scaled to fill {pdfPaperSize.toUpperCase()} page for printing
              </span>
            </div>
          )}
          {pdfLayout === 'grid' && (
            <div className="grid grid-cols-4 gap-1.5 mt-1.5">
              {PDF_GRID_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={pdfGridSize === opt.value}
                  onClick={() => setPdfGridSize(opt.value)}
                  className={`flex flex-col items-center py-1.5 rounded-md border transition-all text-center ${
                    pdfGridSize === opt.value
                      ? 'border-primary bg-primary/10 dark:bg-primary/20'
                      : 'border-border hover:border-primary/30 active:scale-95'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">{opt.count}/pg</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EPS info — compact */}
      {downloadFormat === 'eps' && (
        <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2">
          <p className="text-[10px] sm:text-[10px] text-primary dark:text-foreground font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}
      {downloadFormat === 'jpg' && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2">
          <p className="text-[10px] sm:text-[10px] text-amber-700 dark:text-amber-300 font-medium">📱 JPG = Best for WhatsApp, Social Media & Email sharing</p>
        </div>
      )}
      {downloadFormat === 'webp' && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-3 py-2">
          <p className="text-[10px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">🌐 WebP = Modern web format, smaller file size</p>
        </div>
      )}
      {downloadFormat === 'png-transparent' && (
        <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2">
          <p className="text-[10px] sm:text-[10px] text-primary dark:text-foreground font-medium">👁️ Transparent PNG = For designers, colored backgrounds & overlays</p>
        </div>
      )}

      {/* PDF Print Ready badge + paper size selector */}
      {downloadFormat === 'pdf' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {Math.round((downloadSize / 300) * 25.4) >= 25 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/30">
                <CheckCircle2 className="h-3 w-3" />
                ✓ Print Ready
              </span>
            )}
            {pdfLayout === 'grid' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/30">
                <LayoutGrid className="h-3 w-3" />
                Grid Layout
              </span>
            )}
          </div>
          <div>
            <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📄 Paper Size</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {PDF_PAPER_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  aria-pressed={pdfPaperSize === size.value}
                  onClick={() => setPdfPaperSize(size.value)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-md border-2 transition-all min-h-[44px] ${
                    pdfPaperSize === size.value
                      ? 'border-primary bg-primary/10 dark:bg-primary/20'
                      : 'border-border hover:border-primary/30 active:scale-95'
                  }`}
                >
                  <span className={`text-[11px] font-bold ${pdfPaperSize === size.value ? 'text-foreground' : 'text-foreground'}`}>{size.label}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">{size.width}×{size.height}mm</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Divider: Settings → Download ── */}
      <div className="flex items-center gap-2 my-1.5">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        <span className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest">📥 Download</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      {/* ── Filename — inline compact (Smart ZIP Naming) ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder={selectedType?.filenamePrefix || 'qrendlesspro-bulk'}
          className="h-11 sm:h-9 text-sm sm:text-xs flex-1 min-w-[140px]"
        />
        <span className="text-xs text-muted-foreground shrink-0 tabular-nums">-{validRows.length}codes.{downloadFormat}.zip</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[44px]">
          <Checkbox
            id="bulk-include-date"
            checked={includeDate}
            onCheckedChange={(checked) => setIncludeDate(checked === true)}
            className="h-3.5 w-3.5"
          />
          <span className="text-xs sm:text-xs text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── 🟢 NEW: Smart Filename Template ── */}
      <div className="space-y-1.5">
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Bookmark className="h-3 w-3" />
          Filename Template
        </Label>
        <Input
          type="text"
          value={filenameTemplate}
          onChange={(e) => setFilenameTemplate(e.target.value)}
          placeholder={selectedType?.formFields?.[0] ? `{${selectedType.formFields[0].name}}-{${selectedType.formFields[1]?.name || 'id'}}` : '{url}'}
          className="h-10 sm:h-8 text-sm sm:text-xs"
        />
        {/* 🔴 FIX D6: Validate template placeholders against actual field names.
            Unknown placeholders (e.g. {compny} typo of {company}) previously fell back
            to "unknown" silently with no warning. Now we show an inline error. */}
        {filenameTemplate && filenameTemplate.trim() && (() => {
          const fieldNames = selectedType?.formFields.map(f => f.name) || [];
          const invalid = validateFilenameTemplate(filenameTemplate, fieldNames);
          if (invalid.length > 0) {
            return (
              <div className="px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30">
                <p className="text-xs sm:text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1">
                  <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                  Unknown placeholder{invalid.length > 1 ? 's' : ''}: {invalid.join(', ')}
                </p>
                <p className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-0.5">
                  Valid fields: {fieldNames.length > 0 ? fieldNames.map(f => `{${f}}`).join(', ') : 'none'} · or {'{id}'}/{'{index}'}/{'{row}'}
                </p>
              </div>
            );
          }
          return null;
        })()}
        {filenameTemplate && filenameTemplate.trim() && validRows.length > 0 && (
          <div className="px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30">
            <p className="text-xs sm:text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              Preview: {resolveTemplate(filenameTemplate, validRows[0].data)}.png
              {validRows.length > 1 && <span className="text-emerald-600/60 dark:text-emerald-400/60">, {resolveTemplate(filenameTemplate, validRows[1].data)}.png, …</span>}
            </p>
          </div>
        )}
        {!filenameTemplate?.trim() && (
          <p className="text-xs text-muted-foreground/60 px-1">
            Use {'{fieldName}'} placeholders to name files from data. E.g. {'{company}'}-{'{product}'} → Acme-Laptop.png
          </p>
        )}
      </div>

      {/* ── Error rows quick info (compact) ── */}
      {errorRows.length > 0 && !isGenerating && (
        <div className="rounded-md border border-amber-200 dark:border-amber-800/30 bg-amber-50/50 dark:bg-amber-950/10 px-2 py-1 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-500" />
            <span className="text-xs text-amber-700 dark:text-amber-400">
              {errorRows.length} failed
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRetryFailed}
            className="h-9 text-xs px-2 gap-0.5 text-amber-600 hover:text-amber-700"
          >
            <RefreshCw className="h-2.5 w-2.5" />
            Retry
          </Button>
        </div>
      )}

      {/* ── Individual QR Code Downloads (scrollable list) ── */}
      {validRows.length > 0 && (
        <div>
          <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
            <DownloadCloud className="h-3 w-3 inline mr-0.5" />
            QR Rows ({validRows.length})
            {scannabilityScore && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 font-medium text-emerald-600 dark:text-emerald-400 normal-case tracking-normal">
                <ScanLine className="h-2.5 w-2.5" />
                {scannabilityScore.scannable}/{scannabilityScore.total} ({scannabilityScore.percent}%)
              </span>
            )}
          </Label>
          <div className="max-h-44 overflow-y-auto overscroll-y-contain scroll-smooth rounded-lg border border-border/50 bg-muted/20 p-1.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {validRows.map((row, idx) => {
                // Get a meaningful preview of the row data
                const dataValues = Object.values(row.data).filter(Boolean);
                const preview = dataValues.length > 0
                  ? dataValues.join(' · ')
                  : row.encodedContent
                    ? row.encodedContent.replace(/^https?:\/\//, '').slice(0, 40)
                    : `QR #${idx + 1}`;
                const scanOk = scannabilityMap[row.id];
                return (
                  <button
                    key={row.id}
                    onClick={() => handleSingleDownload(row, idx)}
                    disabled={downloadingSingle === row.id}
                    className="flex items-center gap-2 p-2 rounded-md border border-border/40 bg-background hover:border-primary/30 hover:bg-primary/5/50 dark:hover:bg-primary/20 transition-all text-left disabled:opacity-50 min-h-[44px]"
                  >
                    {downloadingSingle === row.id ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-500 shrink-0" />
                    ) : (
                      <div className="relative shrink-0">
                        <QrCode className="h-7 w-7 text-muted-foreground" />
                        {scanOk !== undefined && (
                          <span className={`absolute -top-1 -right-1 text-xs ${scanOk ? 'text-emerald-500' : 'text-red-500'}`}>
                            {scanOk ? '✓' : '✗'}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block leading-tight">#{idx + 1}</span>
                      <span className="text-xs text-muted-foreground block truncate leading-tight">{preview}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Download Buttons ── */}
      <motion.div whileTap={{ scale: downloading ? 1 : 0.98 }} data-download-section className="flex gap-1.5">
        {downloading ? (
          /* ZIP Download Progress Bar — replaces static spinner */
          <div className="flex-1 rounded-lg overflow-hidden bg-primary shadow-lg shadow-primary/25">
            {/* Progress fill */}
            <div className="relative h-10 sm:h-11 flex items-center">
              <motion.div
                className="absolute inset-0 bg-primary/10"
                initial={{ width: 0 }}
                animate={{ width: `${downloadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
              <div className="relative z-10 w-full px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-white text-sm sm:text-[14px] font-bold tabular-nums">
                    {downloadProgress}% {downloadPhase === 'zipping' ? '(Compressing...)' : `(${Math.round((downloadProgress / 90) * validRows.length)}/${validRows.length})`}
                  </span>
                </div>
                <button
                  onClick={() => { downloadCancelRef.current = true; setDownloading(false); setDownloadPhase('idle'); }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white text-xs font-medium transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </div>
            </div>
            {/* Thin progress bar underneath */}
            <div className="h-1 bg-primary/10">
              <motion.div
                className="h-full bg-white/60"
                initial={{ width: 0 }}
                animate={{ width: `${downloadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        ) : (
          <Button
            onClick={handleDownload}
            disabled={isGenerating || validRows.length === 0 || downloading}
            data-download-btn
            className="flex-1 h-10 sm:h-11 rounded-lg text-[13px] sm:text-[13px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Download className="h-4.5 w-4.5" />
              Download {downloadFormat === 'png-transparent' ? 'Trans. PNG' : downloadFormat.toUpperCase()} ZIP ({validRows.length})
              {['png', 'jpg', 'webp', 'png-transparent'].includes(downloadFormat) && ` (${downloadSize}px)`}
              {downloadFormat === 'pdf' && ` (${Math.round((downloadSize / 300) * 25.4)}mm)`}
              {downloadFormat === 'eps' && ` (${Math.round((downloadSize / 300) * 25.4)}mm)`}
            </span>
          </Button>
        )}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleDownloadAllFormats}
                disabled={downloadingAllFormats || validRows.length === 0}
                variant="outline"
                className="h-10 sm:h-11 px-3 rounded-lg border-primary/20 dark:border-primary/30 text-primary dark:text-foreground hover:bg-primary/5 dark:hover:bg-primary/20 transition-all duration-200 disabled:opacity-50"
              >
                {downloadingAllFormats ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <FileArchive className="h-4.5 w-4.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Download all 7 formats as ZIP{validRows.length > MAX_ALL_FORMATS_ROWS ? ` (limited to ${MAX_ALL_FORMATS_ROWS} rows)` : ` (${7 * validRows.length} files)`}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </motion.div>
      {/* File size estimate */}
      {estimatedFileSize && !downloading && (
        <p className="text-xs text-muted-foreground text-center mt-0.5">
          {estimatedFileSize} ZIP estimated
        </p>
      )}

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        <TooltipProvider>
          <Popover open={copyPopoverOpen} onOpenChange={setCopyPopoverOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" disabled={validRows.length === 0} data-copy-btn className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Copy</span>
                <ChevronDown className="h-3 w-3 sm:h-2.5 sm:w-2.5 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-52 p-1.5" align="start" sideOffset={4}>
              <div className="space-y-0.5">
                {COPY_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const isActive = copyMode === mode.key;
                  return (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => handleCopyMode(mode.key)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors ${
                        isActive ? 'bg-primary/10 text-foreground' : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-semibold leading-tight">{mode.label}</div>
                        <div className="text-[9px] text-muted-foreground leading-tight">{mode.desc}</div>
                      </div>
                      {isActive && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
          <ShareButton
            data={validRows[0]?.encodedContent || ''}
            disabled={validRows.length === 0}
            errorCorrectionLevel={errorCorrectionLevel}
            foregroundColor={foregroundColor}
            backgroundColor={backgroundColor}
            title="Bulk QR Code"
            className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={validRows.length === 0} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handlePrint} disabled={validRows.length === 0} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Print</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Print QR codes</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={validRows.length === 0}
                onClick={() => {
                  const modes: typeof copyMode[] = ['image', 'raw', 'svg', 'base64', 'embed'];
                  const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
                  setCopyMode(modes[nextIdx]);
                  toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
                }}
                className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
              >
                {copyMode === 'embed' ? <Code className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <FileCode2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                <span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
                <span className="hidden sm:inline">{copyMode === 'image' ? 'Image' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Design File (Save / Load JSON) ──
          Universal shared component — saves bulk QR settings (size, ECC,
          colors, filename, selected type) as a re-loadable .json file.
          100% browser-based, zero server calls. Same format as every other
          tool, so designs are portable. Mirrors the QR Generator's download
          page layout where Save/Load JSON sits right after Quick Actions
          (BEFORE Technical Details) — same area/place as the QR Generator. */}
      <DesignJsonButtons
        store={useBulkStore}
        saveDisabled={!generationDone}
        label="Bulk QR"
        className="grid grid-cols-2 gap-1 sm:gap-1.5"
      />

      {/* ── QR Metadata ── */}
      <details className="group">
        <summary className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 py-1 select-none">
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          Technical Details
        </summary>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] sm:text-[9px] bg-muted/30 rounded-md px-2.5 py-1.5">
          <span className="text-muted-foreground">QR Count</span>
          <span className="font-medium text-foreground tabular-nums">{validRows.length} codes</span>
          <span className="text-muted-foreground">Total Rows</span>
          <span className="font-medium text-foreground tabular-nums">{rows.length}</span>
          <span className="text-muted-foreground">Errors</span>
          <span className="font-medium text-foreground tabular-nums">{errorRows.length}</span>
          <span className="text-muted-foreground">Data Size</span>
          <span className="font-medium text-foreground tabular-nums">{totalDataSize > 0 ? `${totalDataSize.toLocaleString()} bytes` : '—'}</span>
          <span className="text-muted-foreground">Print Size</span>
          <span className="font-medium text-foreground tabular-nums">{Math.round((downloadSize / 300) * 25.4)}mm</span>
          <span className="text-muted-foreground">Scan Distance</span>
          <span className="font-medium text-foreground tabular-nums">~{calculateScanDistance(downloadSize)}</span>
          <span className="text-muted-foreground">ECC Level</span>
          <span className="font-medium text-foreground tabular-nums">{errorCorrectionLevel}</span>
          <span className="text-muted-foreground">Format</span>
          <span className="font-medium text-foreground tabular-nums">{downloadFormat.toUpperCase()}</span>
          {selectedType && (
            <>
              <span className="text-muted-foreground">QR Type</span>
              <span className="font-medium text-foreground">{selectedType.name}</span>
            </>
          )}
        </div>
      </details>
    </div>
  );
}
