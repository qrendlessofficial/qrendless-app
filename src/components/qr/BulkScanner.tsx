'use client';

/**
 * QRForge PRO — Enterprise Bulk Scanner (v5 - Destructive Engineering Hardened)
 *
 * v5 hardening over v4:
 *   - Parallel processing: processes N images concurrently (N = worker count)
 *     instead of sequentially, keeping all workers busy
 *   - AbortController: instantly cancels in-progress bulk scan on unmount
 *     or when user navigates away (Test 1.2: Instant Unmount Spike)
 *   - ObjectURL cleanup: all URLs revoked on unmount to prevent memory leaks
 *   - Zero-byte file rejection: skips empty files during validation
 *   - CSV injection escape: prefixes formula characters with single quote
 *   - UTF-8 BOM: ensures non-ASCII characters render in Excel/Sheets
 *   - Worker pool termination: terminates pool on unmount for clean cleanup
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  useScannerStore,
  createScanResult,
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
  MAX_BULK_FILES,
  type BulkJob,
  type ScanResult,
  type BarcodeFormat,
} from '@/lib/scanner-store';
import { getScannerPool } from '@/lib/worker-pool';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Upload,
  X,
  Check,
  AlertTriangle,
  FileText,
  Download,
  Trash2,
  Loader2,
  ImageIcon,
  Search,
  FileSpreadsheet,
  Braces,
  Scan,
  Plus,
  Image as ImageLucide,
  StopCircle,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Image Downscale Utility (VECTOR 1 hardened) ─────────────────────────

/**
 * VECTOR 1 FIX: Verify canvas has non-blank pixel data after drawImage.
 */
function isCanvasBlank(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  if (w === 0 || h === 0) return true;
  const points = [
    { x: 0, y: 0 },
    { x: w - 1, y: 0 },
    { x: 0, y: h - 1 },
    { x: w - 1, y: h - 1 },
    { x: Math.floor(w / 2), y: Math.floor(h / 2) },
  ];
  let allBlack = true;
  let allWhite = true;
  let allTransparent = true;
  for (const p of points) {
    const d = ctx.getImageData(p.x, p.y, 1, 1).data;
    if (d[0] !== 0 || d[1] !== 0 || d[2] !== 0) allBlack = false;
    if (d[0] !== 255 || d[1] !== 255 || d[2] !== 255) allWhite = false;
    if (d[3] !== 0) allTransparent = false;
  }
  return allTransparent || allBlack || allWhite;
}

function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number; ctx: CanvasRenderingContext2D | null } {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, width: w, height: h, ctx: null };

  // SAFETY NET: Fill with solid white background FIRST — guarantees zero transparent
  // pixels in the buffer. PNG QR codes with transparent backgrounds will composite
  // correctly onto white instead of becoming "gray sludge" from premultiplied alpha.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.drawImage(img, 0, 0, w, h);
  // VECTOR 1: Verify canvas received pixel data
  if (isCanvasBlank(ctx, w, h)) {
    return { canvas, width: w, height: h, ctx: null };
  }
  return { canvas, width: w, height: h, ctx };
}

// ─── CSV Export for Bulk Results ─────────────────────────────────────────────

/**
 * Escape a CSV cell value to prevent CSV injection attacks.
 * Prefixes =, +, -, @ with a single quote so Excel/Sheets treats as text.
 * PENTEST FIX 4.1: Also catches space-prefixed formulas (e.g., " =CMD(...)")
 */
function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  const trimmedStart = escaped.trimStart();
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
}

function bulkResultsToCSV(jobs: BulkJob[]): string {
  const headers = ['FileName', 'Status', 'Content', 'Type', 'Format', 'Error'];
  const rows = jobs.map((job) => {
    if (job.results.length > 0) {
      return job.results.map((r) =>
        [
          escapeCsvCell(job.fileName),
          job.status,
          escapeCsvCell(r.content),
          r.type,
          r.format,
          '',
        ].join(',')
      );
    }
    return [
      escapeCsvCell(job.fileName),
      job.status,
      '',
      '',
      '',
      job.error || (job.status === 'no-code' ? 'No code found' : ''),
    ].join(',');
  });
  // UTF-8 BOM for correct rendering of non-ASCII characters
  const bom = '\uFEFF';
  return bom + [headers.join(','), ...rows.flat()].join('\n');
}

function bulkResultsToJSON(jobs: BulkJob[]): string {
  const data = jobs.map((job) => ({
    fileName: job.fileName,
    fileSize: job.fileSize,
    status: job.status,
    results: job.results.map((r) => ({
      content: r.content,
      type: r.type,
      format: r.format,
      timestamp: new Date(r.timestamp).toISOString(),
    })),
    error: job.error || undefined,
  }));
  return JSON.stringify(data, null, 2);
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Format Display Helper ──────────────────────────────────────────────────

function formatLabel(fmt: BarcodeFormat): string {
  const labels: Record<string, string> = {
    QR_CODE: 'QR Code',
    DATA_MATRIX: 'Data Matrix',
    AZTEC: 'Aztec',
    PDF_417: 'PDF417',
    CODE_128: 'Code 128',
    CODE_39: 'Code 39',
    CODE_93: 'Code 93',
    EAN_13: 'EAN-13',
    EAN_8: 'EAN-8',
    UPC_A: 'UPC-A',
    UPC_E: 'UPC-E',
    ITF: 'ITF',
    CODABAR: 'Codabar',
    UNKNOWN: 'Unknown',
  };
  return labels[fmt] || fmt;
}

// ─── Status Badge Component ─────────────────────────────────────────────────

function JobStatusBadge({ status, resultCount }: { status: BulkJob['status']; resultCount: number }) {
  switch (status) {
    case 'success':
      return (
        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-500 text-[10px] gap-1 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700">
          <Check className="h-3 w-3" /> {resultCount} {resultCount === 1 ? 'code' : 'codes'}
        </Badge>
      );
    case 'error':
      return (
        <Badge className="bg-red-50 text-red-700 border-red-300 text-[10px] gap-1 dark:bg-red-950/40 dark:text-red-300 dark:border-red-700">
          <AlertTriangle className="h-3 w-3" /> Error
        </Badge>
      );
    case 'no-code':
      return (
        <Badge className="bg-gray-50 text-gray-600 border-gray-300 text-[10px] gap-1 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600">
          <Search className="h-3 w-3" /> None
        </Badge>
      );
    case 'processing':
      return (
        <Badge className="bg-amber-50 text-amber-700 border-amber-400 text-[10px] gap-1 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700">
          <Loader2 className="h-3 w-3 animate-spin" /> Scanning
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-[10px] gap-1">
          <ImageIcon className="h-3 w-3" /> Pending
        </Badge>
      );
  }
}

// ─── Result Card Component ──────────────────────────────────────────────────

const JobResultCard = React.memo(function JobResultCard({ job, onCopy }: { job: BulkJob; onCopy: (text: string) => void }) {
  const borderColor =
    job.status === 'success'
      ? 'border-emerald-500'
      : job.status === 'error'
        ? 'border-red-300'
        : job.status === 'no-code'
          ? 'border-gray-300'
          : 'border-border';

  const bgColor =
    job.status === 'success'
      ? 'bg-emerald-50 dark:bg-emerald-950/20'
      : job.status === 'error'
        ? 'bg-red-50 dark:bg-red-950/20'
        : job.status === 'no-code'
          ? 'bg-gray-50 dark:bg-gray-800/40'
          : 'bg-card';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`rounded-xl border-2 ${borderColor} ${bgColor} overflow-hidden transition-colors`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-square bg-muted/30 overflow-hidden">
        {job.previewUrl ? (
          <img
            src={job.previewUrl}
            alt={`Preview of ${job.fileName}`}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
          </div>
        )}

        {/* Status overlay */}
        {job.status === 'processing' && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-2 space-y-1.5">
        <div className="flex items-start justify-between gap-1">
          <p className="text-[10px] font-medium text-foreground truncate min-w-0" title={job.fileName}>
            {job.fileName}
          </p>
          <JobStatusBadge status={job.status} resultCount={job.results.length} />
        </div>

        {/* Decoded results */}
        {job.results.length > 0 && (
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {job.results.map((result, idx) => (
              <div
                key={result.id}
                className="flex items-center gap-1 px-1.5 py-1 rounded-md bg-white/60 dark:bg-black/20"
              >
                <span className="text-[9px] font-mono text-muted-foreground shrink-0">{idx + 1}.</span>
                <p className="text-[10px] text-foreground truncate min-w-0 flex-1" title={result.content}>
                  {result.content}
                </p>
                <button
                  onClick={() => onCopy(result.content)}
                  className="shrink-0 h-4 w-4 rounded flex items-center justify-center hover:bg-muted transition-colors"
                  aria-label={`Copy result ${idx + 1}`}
                >
                  <FileText className="h-2.5 w-2.5 text-muted-foreground" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Error message */}
        {job.error && (
          <p className="text-[9px] text-red-600 dark:text-red-400 truncate" title={job.error}>
            {job.error}
          </p>
        )}
      </div>
    </motion.div>
  );
})

// ─── Main BulkScanner Component ─────────────────────────────────────────────

export default function BulkScanner({ onMethodChange }: { onMethodChange?: (method: 'upload' | 'camera' | 'bulk') => void }) {
  // ── Refs ─────────────────────────────────────────────────────────────────
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  // ── Local State ──────────────────────────────────────────────────────────
  const [dragActive, setDragActive] = useState(false);
  const [progressCompleted, setProgressCompleted] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);

  // ── Store Selectors ──────────────────────────────────────────────────────
  const bulkJobs = useScannerStore((s) => s.bulkJobs);
  const isBulkProcessing = useScannerStore((s) => s.isBulkProcessing);
  const addBulkFiles = useScannerStore((s) => s.addBulkFiles);
  const updateBulkJob = useScannerStore((s) => s.updateBulkJob);
  const removeBulkJob = useScannerStore((s) => s.removeBulkJob);
  const clearBulkJobs = useScannerStore((s) => s.clearBulkJobs);
  const setIsBulkProcessing = useScannerStore((s) => s.setIsBulkProcessing);
  const setBulkAbortController = useScannerStore((s) => s.setBulkAbortController);
  const cancelBulkScan = useScannerStore((s) => s.cancelBulkScan);

  // ── Derived State ────────────────────────────────────────────────────────
  const hasFiles = bulkJobs.length > 0;
  const completedJobs = bulkJobs.filter(
    (j) => j.status === 'success' || j.status === 'error' || j.status === 'no-code'
  ).length;
  const successfulJobs = bulkJobs.filter((j) => j.status === 'success');
  const allResults = bulkJobs.flatMap((j) => j.results);
  const hasCompletedWork = completedJobs > 0;
  const progressPercent = progressTotal > 0 ? Math.round((progressCompleted / progressTotal) * 100) : 0;

  // ── File Validation & Addition ───────────────────────────────────────────
  // NOTE: Must be defined before the paste useEffect below (TDZ — temporal dead zone)

  const validateAndAddFiles = useCallback(
    (files: File[]) => {
      const validFiles: File[] = [];
      let oversizedCount = 0;
      let invalidTypeCount = 0;
      let zeroByteCount = 0;

      for (const file of files) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          invalidTypeCount++;
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          oversizedCount++;
          continue;
        }
        if (file.size === 0) {
          zeroByteCount++;
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length > 0) {
        const prevCount = useScannerStore.getState().bulkJobs.length;
        addBulkFiles(validFiles);

        // Generate preview URLs for each new file
        const store = useScannerStore.getState();
        const currentJobs = store.bulkJobs;
        const actuallyAdded = currentJobs.length - prevCount;
        const newJobStart = prevCount;
        for (let i = 0; i < actuallyAdded; i++) {
          const job = currentJobs[newJobStart + i];
          if (job) {
            const url = URL.createObjectURL(validFiles[i]);
            objectUrlsRef.current.add(url);
            useScannerStore.getState().updateBulkJob(job.id, { previewUrl: url });
          }
        }

        toast.success(`${actuallyAdded} image${actuallyAdded === 1 ? '' : 's'} added`);

        // PENTEST FIX 1.3: Warn if some files were truncated by the cap
        if (actuallyAdded < validFiles.length) {
          toast.warning(`${validFiles.length - actuallyAdded} file(s) skipped: maximum ${MAX_BULK_FILES} images allowed`);
        }
      }

      if (invalidTypeCount > 0) {
        toast.warning(`${invalidTypeCount} file${invalidTypeCount === 1 ? '' : 's'} skipped: unsupported format`);
      }
      if (oversizedCount > 0) {
        toast.warning(`${oversizedCount} file${oversizedCount === 1 ? '' : 's'} skipped: exceeds ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB limit`);
      }
      if (zeroByteCount > 0) {
        toast.warning(`${zeroByteCount} file${zeroByteCount === 1 ? '' : 's'} skipped: empty (zero bytes)`);
      }
    },
    [addBulkFiles]
  );

  // ── Paste from clipboard ──────────────────────────────────────────────
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isBulkProcessing) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        validateAndAddFiles(imageFiles);
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [isBulkProcessing, validateAndAddFiles]);

  // ── Mount tracking (Test 1.2: Instant Unmount Spike) ────────────────────
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Cancel any in-progress bulk scan on unmount
      const store = useScannerStore.getState();
      if (store.isBulkProcessing && store.bulkAbortController) {
        store.bulkAbortController.abort();
      }
      // Terminate worker pool to clean up orphaned workers
      getScannerPool().terminate();
      // Revoke all ObjectURLs
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
    };
  }, []);

  // ── Drag & Drop Handlers ────────────────────────────────────────────────

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length === 0) return;
      validateAndAddFiles(files);
    },
    [validateAndAddFiles]
  );

  // ── File Input Handler ───────────────────────────────────────────────────

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length > 0) validateAndAddFiles(files);
      e.target.value = ''; // Reset so same files can be re-selected
    },
    [validateAndAddFiles]
  );

  // ─── Process a single job ────────────────────────────────────────────────

  const processJob = useCallback(async (job: BulkJob, abortSignal: AbortSignal): Promise<void> => {
    // Check abort before starting
    if (abortSignal.aborted) return;

    try {
      useScannerStore.getState().updateBulkJob(job.id, { status: 'processing' });

      // Load image
      const img = new Image();
      const objectUrl = job.previewUrl || URL.createObjectURL(job.file);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image. File may be corrupted.'));
        img.src = objectUrl;
      });

      if (abortSignal.aborted) return;

      // PENTEST FIX 1.1: Decompression Bomb Defense (v2 — Smarter threshold)
      // Only reject truly dangerous images, not valid high-res photos from modern phones.
      const pixelArea = img.naturalWidth * img.naturalHeight;
      const ABSOLUTE_MAX_DIM = 16384;
      const SUSPICIOUS_RATIO = 0.5;
      const minExpectedBytes = pixelArea * SUSPICIOUS_RATIO;

      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        throw new Error('Invalid image dimensions.');
      }
      if (img.naturalWidth > ABSOLUTE_MAX_DIM || img.naturalHeight > ABSOLUTE_MAX_DIM) {
        throw new Error(
          `Image too large (${img.naturalWidth}×${img.naturalHeight}). Maximum dimension is ${ABSOLUTE_MAX_DIM}px.`
        );
      }
      if (job.fileSize < minExpectedBytes && pixelArea > 4_000_000) {
        throw new Error(
          `Image too large (${img.naturalWidth}×${img.naturalHeight}). File size is suspiciously small — possible decompression bomb.`
        );
      }

      // Downscale to prevent OOM
      // VECTOR 1: downscaleImage now returns ctx directly (or null if canvas is blank)
      const { canvas, width, height, ctx } = downscaleImage(img, MAX_IMAGE_DIMENSION);

      if (!ctx) {
        throw new Error(
          'Canvas blank or unavailable — image may not have fully decoded before scanning (VECTOR 1 race condition). Try again.'
        );
      }

      const imageData = ctx.getImageData(0, 0, width, height);

      // VECTOR 2: Verify imageData has non-zero buffer before sending to worker
      if (imageData.data.buffer.byteLength === 0) {
        throw new Error('Image buffer is empty (0 bytes) — possible buffer neutering (VECTOR 2).');
      }

      // Scan via worker pool with abort support
      const decodedResults = await getScannerPool().scan(imageData, width, height, true, abortSignal);

      if (abortSignal.aborted) return;

      if (decodedResults.length > 0) {
        // CRITICAL FIX: Use createScanResult instead of addResult.
        // addResult overwrites currentResult/history — catastrophic during parallel bulk scans.
        const scanResults: ScanResult[] = decodedResults.map((dr) =>
          createScanResult(dr.content, 'bulk', dr.format as BarcodeFormat, dr.bounds)
        );

        useScannerStore.getState().updateBulkJob(job.id, {
          status: 'success',
          results: scanResults,
          error: undefined,
        });
      } else {
        useScannerStore.getState().updateBulkJob(job.id, {
          status: 'no-code',
          results: [],
          error: 'No barcode or QR code found in this image',
        });
      }
    } catch (err: unknown) {
      if (abortSignal.aborted) return;

      const message = err instanceof Error ? err.message : 'Unknown error processing image';
      useScannerStore.getState().updateBulkJob(job.id, {
        status: 'error',
        results: [],
        error: message,
      });
    }
  }, []);

  // ── Bulk Processing (v5: Parallel with concurrency control) ──────────────

  const startBulkScan = useCallback(async () => {
    const store = useScannerStore.getState();
    const jobs = store.bulkJobs;
    const pendingJobs = jobs.filter((j) => j.status === 'pending');

    if (pendingJobs.length === 0) {
      toast.info('No pending images to scan');
      return;
    }

    if (store.isBulkProcessing) return;

    // Create AbortController for this bulk scan session
    const abortController = new AbortController();
    store.setBulkAbortController(abortController);
    store.setIsBulkProcessing(true);

    const total = pendingJobs.length;
    setProgressCompleted(0);
    setProgressTotal(total);

    // Process with concurrency = worker count
    const concurrency = Math.max(2, getScannerPool().workerCount || 4);
    let completed = 0;

    // Use a semaphore-like pattern: process N at a time
    const queue = [...pendingJobs];

    const processNext = async (): Promise<void> => {
      while (queue.length > 0 && !abortController.signal.aborted && mountedRef.current) {
        const job = queue.shift()!;
        await processJob(job, abortController.signal);
        completed++;
        if (mountedRef.current) {
          setProgressCompleted(completed);
        }
      }
    };

    // Launch concurrent workers
    const workers: Promise<void>[] = [];
    for (let i = 0; i < Math.min(concurrency, queue.length); i++) {
      workers.push(processNext());
    }

    await Promise.all(workers);

    // Clean up
    if (mountedRef.current) {
      useScannerStore.getState().setIsBulkProcessing(false);
      useScannerStore.getState().setBulkAbortController(null);

      const finalJobs = useScannerStore.getState().bulkJobs;
      const successCount = finalJobs.filter((j) => j.status === 'success').length;
      const noCodeCount = finalJobs.filter((j) => j.status === 'no-code').length;
      const errorCount = finalJobs.filter((j) => j.status === 'error').length;
      const totalCodes = finalJobs.reduce((sum, j) => sum + j.results.length, 0);

      if (!abortController.signal.aborted) {
        toast.success(
          `Scan complete: ${totalCodes} code${totalCodes === 1 ? '' : 's'} found across ${successCount} image${successCount === 1 ? '' : 's'}${noCodeCount > 0 ? ` · ${noCodeCount} empty` : ''}${errorCount > 0 ? ` · ${errorCount} error${errorCount === 1 ? '' : 's'}` : ''}`
        );
      } else {
        toast.info('Bulk scan cancelled');
      }
    }
  }, [processJob]);

  // ── Cancel Bulk Scan ─────────────────────────────────────────────────────

  const handleCancelScan = useCallback(() => {
    cancelBulkScan();
    toast.info('Cancelling bulk scan...');
  }, [cancelBulkScan]);

  // ── Remove Job (revoke ObjectURL) ───────────────────────────────────────

  const handleRemoveJob = useCallback(
    (id: string) => {
      const job = useScannerStore.getState().bulkJobs.find((j) => j.id === id);
      if (job?.previewUrl) {
        URL.revokeObjectURL(job.previewUrl);
        objectUrlsRef.current.delete(job.previewUrl);
      }
      removeBulkJob(id);
    },
    [removeBulkJob]
  );

  // ── Clear All Jobs ───────────────────────────────────────────────────────

  const handleClearAll = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current.clear();
    clearBulkJobs();
    setProgressCompleted(0);
    setProgressTotal(0);
    toast.info('All results cleared');
  }, [clearBulkJobs]);

  // ── Export Handlers ──────────────────────────────────────────────────────

  const handleExportCSV = useCallback(() => {
    const jobs = useScannerStore.getState().bulkJobs;
    const completed = jobs.filter((j) => j.status !== 'pending' && j.status !== 'processing');
    if (completed.length === 0) {
      toast.info('No results to export');
      return;
    }
    const csv = bulkResultsToCSV(completed);
    downloadBlob(csv, `qrforge-bulk-scan-${Date.now()}.csv`, 'text/csv;charset=utf-8');
    toast.success('CSV exported successfully');
  }, []);

  const handleExportJSON = useCallback(() => {
    const jobs = useScannerStore.getState().bulkJobs;
    const completed = jobs.filter((j) => j.status !== 'pending' && j.status !== 'processing');
    if (completed.length === 0) {
      toast.info('No results to export');
      return;
    }
    const json = bulkResultsToJSON(completed);
    downloadBlob(json, `qrforge-bulk-scan-${Date.now()}.json`, 'application/json');
    toast.success('JSON exported successfully');
  }, []);

  // ── Copy to Clipboard ────────────────────────────────────────────────────

  const handleCopyResult = useCallback(async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Failed to copy');
    }
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* ── Drop Zone (shown when no files) ──────────────────────────────── */}
      {!hasFiles && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            absolute inset-0 flex flex-col items-center justify-center gap-2
            cursor-pointer transition-all duration-300 p-3 sm:p-5
            rounded-2xl border-2 border-dashed
            ${dragActive
              ? 'border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/20'
              : 'border-muted-foreground/25 bg-muted/20 hover:border-emerald-400/60 hover:bg-emerald-50/30 dark:bg-muted/10 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-950/10'
            }
          `}
          role="button"
          tabIndex={0}
          aria-label="Drop images or click to browse for bulk QR code scanning"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            {/* Folder + Layers icon */}
            <motion.div
              animate={dragActive ? { y: [0, -3, 0], scale: 1.05 } : { y: 0, scale: 1 }}
              transition={dragActive ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
              className="relative"
            >
              {/* Folder body */}
              <div className={`h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center transition-all duration-200 ${
                dragActive
                  ? 'bg-amber-400 shadow-lg shadow-amber-500/30'
                  : 'bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/50'
              }`}>
                <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                  <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-amber-600' : 'fill-amber-400 dark:fill-amber-600'} />
                  <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-amber-500' : 'fill-amber-300 dark:fill-amber-700'} />
                </svg>
              </div>
              {/* Green bulk/layers overlay */}
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive
                  ? 'bg-emerald-500 shadow-emerald-500/40'
                  : 'bg-emerald-500 shadow-emerald-500/20'
              }`}>
                <Layers className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
              </div>
            </motion.div>

            <div className="text-center">
              {/* Main headline */}
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                {dragActive ? 'Drop QR images here' : 'Drop QR images here, or browse'}
              </p>
              {/* Paste shortcut line */}
              <div className="flex items-center justify-center gap-1 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                <span>or paste</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  Ctrl
                </kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  ⌘
                </kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  V
                </kbd>
              </div>
              {/* Supporting text */}
              <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                Multiple images · PNG, JPG, WebP, GIF, BMP
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
            multiple
            onChange={handleFileInput}
            className="hidden"
            aria-hidden="true"
          />
        </div>
      )}

      {/* ── Header Bar (when files exist) ────────────────────────────────── */}
      {hasFiles && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 p-3 pb-2">
          <div className="flex items-center gap-2">
            <Scan className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-foreground">Bulk Scanner</h3>
            <Badge variant="secondary" className="text-[10px]">
              {bulkJobs.length} image{bulkJobs.length === 1 ? '' : 's'}
            </Badge>
            {allResults.length > 0 && (
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-500 text-[10px] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700">
                {allResults.length} code{allResults.length === 1 ? '' : 's'} found
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Add more files */}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBulkProcessing}
              aria-label="Add more images"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add</span>
            </Button>

            {/* Start Scan / Cancel */}
            {!isBulkProcessing && bulkJobs.some((j) => j.status === 'pending') && (
              <Button
                size="sm"
                className="gap-1.5 text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={startBulkScan}
                aria-label="Start bulk scan"
              >
                <Search className="h-3.5 w-3.5" />
                Start Scan
              </Button>
            )}

            {isBulkProcessing && (
              <Button
                size="sm"
                className="gap-1.5 text-xs h-8 bg-red-500 hover:bg-red-600 text-white"
                onClick={handleCancelScan}
                aria-label="Cancel bulk scan"
              >
                <StopCircle className="h-3.5 w-3.5" />
                Cancel
              </Button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
            multiple
            onChange={handleFileInput}
            className="hidden"
            aria-hidden="true"
          />
        </div>
      )}

      {/* ── Progress Bar ─────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isBulkProcessing && progressTotal > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="shrink-0 px-3"
          >
            <div className="p-3 rounded-xl bg-muted/30 border border-border/30">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    Processing images...
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {progressCompleted}/{progressTotal} ({progressPercent}%)
                  </span>
                </div>
                <Progress
                  value={progressPercent}
                  className="h-2 [&>[data-slot=progress-indicator]]:bg-emerald-500"
                  aria-label={`Bulk scan progress: ${progressPercent}%`}
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Results Grid ─────────────────────────────────────────────────── */}
      {hasFiles && (
        <div
          className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-3 gap-2 px-3 pb-2 overflow-y-auto"
          style={{
            scrollbarWidth: 'thin',
          }}
          role="list"
          aria-label="Bulk scan results"
        >
          <AnimatePresence mode="popLayout">
            {bulkJobs.map((job) => (
              <motion.div
                key={job.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative group"
                role="listitem"
              >
                <JobResultCard job={job} onCopy={handleCopyResult} />

                {/* Remove button */}
                {!isBulkProcessing && (
                  <button
                    onClick={() => handleRemoveJob(job.id)}
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center
                      opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-sm hover:bg-destructive/90 z-10"
                    aria-label={`Remove ${job.fileName}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* ── Bottom toolbar (summary + export) ─────────────────────────────── */}
      {hasFiles && (
        <div className="shrink-0 px-3 pb-3 space-y-2">
          {/* Summary Stats */}
          {hasCompletedWork && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Check className="h-3 w-3 text-emerald-500" />
                {successfulJobs.length} decoded
              </span>
              <span className="flex items-center gap-1">
                <Search className="h-3 w-3 text-gray-400" />
                {bulkJobs.filter((j) => j.status === 'no-code').length} empty
              </span>
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-red-400" />
                {bulkJobs.filter((j) => j.status === 'error').length} error{bulkJobs.filter((j) => j.status === 'error').length === 1 ? '' : 's'}
              </span>
              <span className="flex items-center gap-1">
                <ImageLucide className="h-3 w-3" />
                {allResults.length} total code{allResults.length === 1 ? '' : 's'}
              </span>
              {allResults.length > 0 && (
                <span className="flex items-center gap-1">
                  {(() => {
                    const formats = [...new Set(allResults.map((r) => r.format))];
                    return formats.map((f) => (
                      <Badge key={f} variant="outline" className="text-[8px] px-1 py-0 h-4">
                        {formatLabel(f)}
                      </Badge>
                    ));
                  })()}
                </span>
              )}
            </div>
          )}

          {/* Export Toolbar */}
          {hasCompletedWork && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-7"
                onClick={handleExportCSV}
                disabled={isBulkProcessing}
                aria-label="Export results as CSV"
              >
                <FileSpreadsheet className="h-3 w-3" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-7"
                onClick={handleExportJSON}
                disabled={isBulkProcessing}
                aria-label="Export results as JSON"
              >
                <Braces className="h-3 w-3" />
                JSON
              </Button>
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={handleClearAll}
                disabled={isBulkProcessing}
                aria-label="Clear all results"
              >
                <Trash2 className="h-3 w-3" />
                Clear All
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
