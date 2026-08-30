'use client';

/**
 * QREndless — Enterprise Bulk Scanner (v5 - Destructive Engineering Hardened)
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
  ABSOLUTE_MAX_DIM,
  MAX_CANVAS_BYTES,
  MAX_BULK_FILES,
  maskSensitiveData,
  sanitizeContent,
  getSafeUrl,
  type BulkJob,
  type ScanResult,
  type BarcodeFormat,
} from '@/lib/scanner-store';
import { type QRContentType, detectQRType, getBarcodeFormatLabel } from '@/lib/barcode-types';
import { getScannerPool, resetScannerPoolSingleton, type DecodedResult } from '@/lib/worker-pool';
import jsQR from 'jsqr'; // v54: Direct import — same fix as camera scanner (v53b)
import { downloadString } from '@/lib/download-utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  X,
  Check,
  AlertTriangle,
  FileText,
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
  Layers,
  Link2,
  Mail,
  Phone,
  Wifi,
  User,
  MessageSquare,
  MapPin,
  ExternalLink,
  Copy,
  // Globe, // v59: unused — removed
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
  for (const p of points) {
    const d = ctx.getImageData(p.x, p.y, 1, 1).data;
    if (d[3] !== 0) return false; // Has non-transparent pixel = not blank
  }
  return true; // All sampled pixels are fully transparent
}

/**
 * Progressive downscale for VERY large images.
 * Browsers can't downscale >4096px images reliably in one step —
 * they silently produce blank canvases. This function downscales
 * in steps (each halving dimensions) for reliable results.
 */
function progressiveDownscale(
  img: HTMLImageElement | HTMLCanvasElement,
  targetMaxDim: number,
  sourceWidth: number,
  sourceHeight: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  let w = sourceWidth;
  let h = sourceHeight;
  if (w > targetMaxDim || h > targetMaxDim) {
    const ratio = Math.min(targetMaxDim / w, targetMaxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  if (sourceWidth <= targetMaxDim && sourceHeight <= targetMaxDim) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { canvas, width: w, height: h };
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas, width: w, height: h };
  }

  let current: HTMLImageElement | HTMLCanvasElement = img;
  let currentW = sourceWidth;
  let currentH = sourceHeight;

  while (currentW > targetMaxDim * 2 || currentH > targetMaxDim * 2) {
    const halfW = Math.max(1, Math.round(currentW / 2));
    const halfH = Math.max(1, Math.round(currentH / 2));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = halfW;
    stepCanvas.height = halfH;
    const stepCtx = stepCanvas.getContext('2d', { willReadFrequently: true });
    if (!stepCtx) break;
    stepCtx.fillStyle = '#FFFFFF';
    stepCtx.fillRect(0, 0, halfW, halfH);
    stepCtx.drawImage(current, 0, 0, halfW, halfH);
    current = stepCanvas;
    currentW = halfW;
    currentH = halfH;
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = w;
  finalCanvas.height = h;
  const finalCtx = finalCanvas.getContext('2d', { willReadFrequently: true });
  if (!finalCtx) return { canvas: finalCanvas, width: w, height: h };
  finalCtx.fillStyle = '#FFFFFF';
  finalCtx.fillRect(0, 0, w, h);
  finalCtx.drawImage(current, 0, 0, w, h);
  return { canvas: finalCanvas, width: w, height: h };
}

function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number; ctx: CanvasRenderingContext2D | null } {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;

  // For very large images (>4096px), use progressive downscaling to avoid
  // browser canvas OOM. Drawing a 8192×8192 image directly onto a 4096×4096
  // canvas causes Chrome to silently produce a BLANK canvas.
  if (srcW > 4096 || srcH > 4096) {
    const result = progressiveDownscale(img, maxDim, srcW, srcH);
    const ctx = result.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { canvas: result.canvas, width: result.width, height: result.height, ctx: null };
    if (isCanvasBlank(ctx, result.width, result.height)) {
      return { canvas: result.canvas, width: result.width, height: result.height, ctx: null };
    }
    return { canvas: result.canvas, width: result.width, height: result.height, ctx };
  }

  let w = srcW;
  let h = srcH;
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

// ─── Type Helpers (shared with ScannerApp for consistent result display) ────

function getTypeIcon(type: QRContentType, size = 14) {
  const s = size;
  switch (type) {
    case 'url': return <Link2 style={{ width: s, height: s }} />;
    case 'email': return <Mail style={{ width: s, height: s }} />;
    case 'phone': return <Phone style={{ width: s, height: s }} />;
    case 'wifi': return <Wifi style={{ width: s, height: s }} />;
    case 'vcard': return <User style={{ width: s, height: s }} />;
    case 'sms': return <MessageSquare style={{ width: s, height: s }} />;
    case 'geo': return <MapPin style={{ width: s, height: s }} />;
    default: return <FileText style={{ width: s, height: s }} />;
  }
}

function getTypeLabel(type: QRContentType): string {
  switch (type) {
    case 'url': return 'URL';
    case 'email': return 'Email';
    case 'phone': return 'Phone';
    case 'wifi': return 'WiFi';
    case 'vcard': return 'vCard';
    case 'sms': return 'SMS';
    case 'geo': return 'Location';
    case 'other': return 'Calendar';
    default: return 'Text';
  }
}

function getTypeColor(type: QRContentType): string {
  switch (type) {
    case 'url': return 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400';
    case 'email': return 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400';
    case 'phone': return 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400';
    case 'wifi': return 'bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400';
    case 'vcard': return 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400';
    case 'sms': return 'bg-pink-500/10 text-pink-600 dark:bg-pink-500/20 dark:text-pink-400';
    case 'geo': return 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400';
    default: return 'bg-muted text-muted-foreground';
  }
}

function parseContent(content: string, type: QRContentType): { label: string; link?: string } {
  switch (type) {
    case 'url': {
      const safeUrl = getSafeUrl(content);
      if (safeUrl) {
        try {
          const url = new URL(safeUrl);
          return { label: url.hostname + url.pathname, link: safeUrl };
        } catch { return { label: content }; }
      }
      return { label: content };
    }
    case 'email':
      return { label: content.replace(/^mailto:/i, '').split('?')[0] };
    case 'phone':
      return { label: content.replace(/^tel:/i, '') };
    case 'wifi': {
      const ssid = content.match(/S:([^;]*)/)?.[1] || 'WiFi Network';
      return { label: ssid };
    }
    case 'vcard': {
      const name = content.match(/^FN:(.+)/m)?.[1] || 'Contact';
      return { label: name };
    }
    case 'sms': {
      const num = content.replace(/^smsto:/i, '').split(',')[0];
      return { label: num };
    }
    case 'geo': {
      const coords = content.replace(/^geo:/i, '').split(',')[0];
      return { label: coords };
    }
    default:
      return { label: content.length > 80 ? content.slice(0, 80) + '…' : content };
  }
}

// ─── Status Badge Component ─────────────────────────────────────────────────

function JobStatusBadge({ status, resultCount }: { status: BulkJob['status']; resultCount: number }) {
  switch (status) {
    case 'success':
      return (
        <Badge className="bg-primary/10 text-primary border-primary/40 text-[10px] gap-1 dark:bg-primary/20 dark:border-primary/50">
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
        <Badge className="bg-primary/10 text-primary border-primary/30 text-[10px] gap-1 dark:bg-primary/20 dark:text-foreground dark:border-primary/40">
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
      ? 'border-primary'
      : job.status === 'error'
        ? 'border-red-300'
        : job.status === 'no-code'
          ? 'border-gray-300'
          : 'border-border';

  const bgColor =
    job.status === 'success'
      ? 'bg-primary/5 dark:bg-primary/10'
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
      // v58: flex-row on mobile (thumbnail LEFT, info RIGHT — wider text area)
      // flex-col on sm+ (thumbnail TOP, info BOTTOM — card style)
      className={`rounded-xl border-2 ${borderColor} ${bgColor} overflow-hidden transition-colors flex flex-row sm:flex-col`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-square bg-muted/30 overflow-hidden shrink-0 w-24 sm:w-full">
        {job.previewUrl ? (
          <img
            src={job.previewUrl}
            alt={`Preview of ${job.fileName}`}
            width={512}
            height={512}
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

      {/* Info — v58: flex-1 so it takes remaining space on mobile (flex-row) */}
      <div className="p-2 sm:p-2 space-y-1.5 flex-1 min-w-0">
        <div className="flex items-start justify-between gap-1">
          <p className="text-[11px] sm:text-[10px] font-medium text-foreground truncate min-w-0" title={job.fileName}>
            {job.fileName}
          </p>
          <JobStatusBadge status={job.status} resultCount={job.results.length} />
        </div>

        {/* Decoded results — rich display with type icon, label, PII masking, actions */}
        {job.results.length > 0 && (
          // v58: Bigger max-height on mobile so results are readable
          <div className="space-y-1.5 max-h-48 sm:max-h-40 overflow-y-auto overscroll-y-contain scrollbar-thin">
            {job.results.map((result, idx) => {
              const detectedType = detectQRType(result.content);
              const parsed = parseContent(result.content, detectedType);
              return (
                <div
                  key={result.id}
                  className="px-2 py-1.5 rounded-lg bg-white/60 dark:bg-black/20 space-y-1"
                >
                  {/* Type icon + label + format badge */}
                  <div className="flex items-center gap-1.5">
                    <div className={`shrink-0 h-5 w-5 rounded flex items-center justify-center ${getTypeColor(detectedType)}`}>
                      {getTypeIcon(detectedType, 11)}
                    </div>
                    <Badge variant="secondary" className="text-[8px] px-1 py-0 h-4">{getTypeLabel(detectedType)}</Badge>
                    {result.format && result.format !== 'UNKNOWN' && (
                      <Badge variant="outline" className="text-[8px] px-1 py-0 h-4 gap-0.5 border-primary/30 text-primary">
                        <Layers className="h-2 w-2" />
                        {getBarcodeFormatLabel(result.format)}
                      </Badge>
                    )}
                    <span className="ml-auto text-[8px] text-muted-foreground font-mono">#{idx + 1}</span>
                  </div>
                  {/* Parsed human-readable label — v58: bigger text on mobile */}
                  <p className="text-[11px] sm:text-[10px] font-semibold text-foreground truncate min-w-0" title={parsed.label}>
                    {parsed.label}
                  </p>
                  {/* PII-masked content preview — v58: bigger text + more lines on mobile */}
                  {result.content.length > 40 && (
                    <p className="text-[9px] sm:text-[8px] text-muted-foreground break-all leading-tight line-clamp-3 sm:line-clamp-2 font-mono" title={result.content}>
                      {maskSensitiveData(sanitizeContent(result.content))}
                    </p>
                  )}
                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onCopy(result.content)}
                      className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      aria-label={`Copy result ${idx + 1}`}
                    >
                      <Copy className="h-2.5 w-2.5" /> Copy
                    </button>
                    {parsed.link && (
                      <button
                        onClick={() => { const u = getSafeUrl(parsed.link!); if (u) window.open(u, '_blank', 'noopener,noreferrer'); }}
                        className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors"
                        aria-label={`Open link ${idx + 1}`}
                      >
                        <ExternalLink className="h-2.5 w-2.5" /> Open
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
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

// ─── Cached BarcodeDetector for Bulk Scanning ─────────────────────────────────
// Creating a new BarcodeDetector per job was wasteful (~2ms each × 100 jobs = 200ms).
// Now we cache one instance and reuse it across all bulk jobs.

type BulkBarcodeDetector = {
  detect(image: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement | Blob | ImageBitmap): Promise<Array<{
    rawValue: string;
    format: string;
    boundingBox: DOMRectReadOnly;
    cornerPoints: Array<{ x: number; y: number }>;
  }>>;
};

let _bulkDetector: BulkBarcodeDetector | null = null;
let _bulkDetectorChecked = false;

function getBulkDetector(): BulkBarcodeDetector | null {
  if (_bulkDetectorChecked) return _bulkDetector;
  _bulkDetectorChecked = true;
  if (typeof window === 'undefined') return null;
  if (!('BarcodeDetector' in window)) return null;
  try {
    const BDClass = BarcodeDetector;
    _bulkDetector = new BDClass({
      formats: ['qr_code', 'aztec', 'data_matrix', 'pdf417',
        'code_128', 'code_39', 'code_93',
        'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'codabar'],
    }) as BulkBarcodeDetector;
  } catch (error) {
    console.warn('[BulkScanner] BarcodeDetector init failed:', error);
    _bulkDetector = null;
  }
  return _bulkDetector;
}

/** Reset bulk detector — called on unmount */
function resetBulkDetector(): void {
  _bulkDetector = null;
  _bulkDetectorChecked = false;
}

// ─── Main BulkScanner Component ─────────────────────────────────────────────

export default function BulkScanner() {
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
  const removeBulkJob = useScannerStore((s) => s.removeBulkJob);
  const clearBulkJobs = useScannerStore((s) => s.clearBulkJobs);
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
        // v59: Create preview URLs BEFORE adding jobs — prevents race condition
        // where job.previewUrl is undefined when scanning starts
        const jobsWithPreviews = validFiles.map((file) => {
          const url = URL.createObjectURL(file);
          objectUrlsRef.current.add(url);
          return { file, previewUrl: url };
        });

        // Add files to store
        const prevCount = useScannerStore.getState().bulkJobs.length;
        addBulkFiles(validFiles);

        // Set preview URLs on the newly added jobs
        const store = useScannerStore.getState();
        const currentJobs = store.bulkJobs;
        const actuallyAdded = currentJobs.length - prevCount;
        const newJobStart = prevCount;
        for (let i = 0; i < actuallyAdded; i++) {
          const job = currentJobs[newJobStart + i];
          if (job && jobsWithPreviews[i]) {
            useScannerStore.getState().updateBulkJob(job.id, { previewUrl: jobsWithPreviews[i].previewUrl });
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

  // ── Mount tracking ──
  // v55 Fix X1: Removed getScannerPool().preWarm() — BulkScanner no longer uses the worker pool
  // (switched to direct jsQR in v54). Only reset bulk detector on unmount.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const store = useScannerStore.getState();
      if (store.isBulkProcessing && store.bulkAbortController) {
        store.bulkAbortController.abort();
      }
      // v55: Don't reset scanner pool here — ScannerApp (parent) manages it
      resetBulkDetector();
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
      if (files.length > 0) {
        // v59: Auto-clear old results if there are completed jobs
        const hasCompleted = useScannerStore.getState().bulkJobs.some(
          (j) => j.status === 'success' || j.status === 'error' || j.status === 'no-code'
        );
        if (hasCompleted && !isBulkProcessing) {
          objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
          objectUrlsRef.current.clear();
          clearBulkJobs();
          setProgressCompleted(0);
          setProgressTotal(0);
        }
        validateAndAddFiles(files);
      }
      e.target.value = ''; // Reset so same files can be re-selected
    },
    [validateAndAddFiles, isBulkProcessing, clearBulkJobs]
  );

  // ─── Process a single job ────────────────────────────────────────────────

  const processJob = useCallback(async (job: BulkJob, abortSignal: AbortSignal): Promise<void> => {
    // Check abort before starting
    if (abortSignal.aborted) return;

    try {
      useScannerStore.getState().updateBulkJob(job.id, { status: 'processing' });

      // Load image
      const img = document.createElement('img');
      const objectUrl = job.previewUrl || URL.createObjectURL(job.file);
      const shouldRevokeObjectUrl = !job.previewUrl; // v55 Fix C2: only revoke if we created it

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image. File may be corrupted.'));
        img.src = objectUrl;
      });

      if (abortSignal.aborted) {
        if (shouldRevokeObjectUrl) URL.revokeObjectURL(objectUrl); // v55 Fix C2
        return;
      }

      // ── Smart Image Validation (v12 — No False Positives) ──
      const pixelArea = img.naturalWidth * img.naturalHeight;
      const canvasBytes = pixelArea * 4;

      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        throw new Error('Invalid image dimensions.');
      }
      if (img.naturalWidth > ABSOLUTE_MAX_DIM || img.naturalHeight > ABSOLUTE_MAX_DIM) {
        throw new Error(
          `Image too large (${img.naturalWidth}×${img.naturalHeight}). Maximum dimension is ${ABSOLUTE_MAX_DIM.toLocaleString()}px.`
        );
      }
      if (canvasBytes > MAX_CANVAS_BYTES) {
        throw new Error(
          `Image requires too much memory (${(canvasBytes / 1024 / 1024).toFixed(0)}MB). Maximum is ${MAX_CANVAS_BYTES / 1024 / 1024}MB.`
        );
      }

      // Downscale to prevent OOM
      // v56: Use MAX_IMAGE_DIMENSION (4096) for BD (hardware-accelerated, handles large images)
      // But for jsQR, cap at 720px (same as camera) — jsQR on 4096px takes 500-2000ms!
      const { canvas, width, height, ctx } = downscaleImage(img, MAX_IMAGE_DIMENSION);

      if (!ctx) {
        throw new Error(
          'Canvas blank or unavailable — image may not have fully decoded before scanning. Try again.'
        );
      }

      // v56: Create a SMALL (720px) version for jsQR — it's 50× faster than 4096px
      const MAX_JSQR_DIM = 720;
      let jsqrCanvas = canvas;
      let jsqrW = width;
      let jsqrH = height;
      if (Math.max(width, height) > MAX_JSQR_DIM) {
        const jsqrScale = MAX_JSQR_DIM / Math.max(width, height);
        jsqrW = Math.round(width * jsqrScale);
        jsqrH = Math.round(height * jsqrScale);
        jsqrCanvas = document.createElement('canvas');
        jsqrCanvas.width = jsqrW;
        jsqrCanvas.height = jsqrH;
        const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
        if (jsqrCtx) {
          jsqrCtx.drawImage(canvas, 0, 0, jsqrW, jsqrH);
        } else {
          jsqrCanvas = canvas; // fallback to full-size if small canvas fails
          jsqrW = width;
          jsqrH = height;
        }
      }

      // v56: BD uses full-size canvas (hardware-accelerated, handles 4096px).
      // jsQR uses the 720px version (fast — <5ms instead of 500-2000ms).
      const scanImageData = ctx.getImageData(0, 0, width, height);
      if (scanImageData.data.buffer.byteLength === 0) {
        throw new Error('Canvas image data is empty — cannot scan.');
      }

      // v56: Get image data from the SMALL canvas for jsQR
      let jsqrImageData = scanImageData;
      if (jsqrCanvas !== canvas) {
        const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
        if (jsqrCtx) {
          jsqrImageData = jsqrCtx.getImageData(0, 0, jsqrW, jsqrH);
        }
      }

      const formatMap: Record<string, string> = {
        'qr_code': 'QR_CODE', 'aztec': 'AZTEC', 'data_matrix': 'DATA_MATRIX',
        'pdf417': 'PDF_417', 'code_128': 'CODE_128', 'code_39': 'CODE_39',
        'code_93': 'CODE_93', 'ean_13': 'EAN_13', 'ean_8': 'EAN_8',
        'upc_a': 'UPC_A', 'upc_e': 'UPC_E', 'itf': 'ITF', 'codabar': 'CODABAR',
      };

      // Use cached BD instance (not created per job anymore)
      const bdPromise = (async (): Promise<DecodedResult[]> => {
        const detector = getBulkDetector();
        if (!detector) return [];
        try {
          const detected = await detector.detect(canvas);
          if (detected.length > 0) {
            return detected.filter((b) => b.rawValue).map((b) => {
              const corners = b.cornerPoints && b.cornerPoints.length >= 4
                ? b.cornerPoints.map((pt) => ({ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 }))
                : [
                    { x: b.boundingBox.x, y: b.boundingBox.y },
                    { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y },
                    { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y + b.boundingBox.height },
                    { x: b.boundingBox.x, y: b.boundingBox.y + b.boundingBox.height },
                  ];
              return {
                content: b.rawValue,
                format: formatMap[b.format] || b.format.toUpperCase(),
                bounds: corners,
              };
            });
          }
          return [];
        } catch (error) {
          console.warn('[BulkScanner] BarcodeDetector scan failed:', error);
          return [];
        }
      })();

      // v54: Direct jsQR call (same as camera scanner v53b + enhancer).
      // Worker pool was the bottleneck: postMessage + 5s timeout + queue backlog.
      // jsQR runs directly on main thread — <5ms for standard QRs.
      const jsqrPromise = (async (): Promise<DecodedResult[]> => {
        try {
          // v56: Use the 720px version — 50× faster than full-size
          const code = jsQR(jsqrImageData.data, jsqrW, jsqrH, {
            inversionAttempts: 'attemptBoth',
          });
          if (code?.data) {
            return [{
              content: code.data,
              format: 'QR_CODE',
              bounds: [
                { x: code.location.topLeftCorner.x, y: code.location.topLeftCorner.y },
                { x: code.location.topRightCorner.x, y: code.location.topRightCorner.y },
                { x: code.location.bottomRightCorner.x, y: code.location.bottomRightCorner.y },
                { x: code.location.bottomLeftCorner.x, y: code.location.bottomLeftCorner.y },
              ],
            }];
          }
        } catch {
          // jsQR failed — BD may still find it
        }
        return [];
      })();

      // Race: first engine to find codes wins
      const raceResult = await Promise.race([
        bdPromise.then(r => ({ source: 'bd' as const, results: r })),
        jsqrPromise.then(r => ({ source: 'jsqr' as const, results: r })),
      ]);

      let decodedResults: DecodedResult[] = raceResult.results;

      // If the first engine found nothing, use the other engine's result
      if (decodedResults.length === 0) {
        const otherResult = raceResult.source === 'bd'
          ? await jsqrPromise
          : await bdPromise;
        decodedResults = otherResult;
      }

      if (abortSignal.aborted) return;

      if (decodedResults.length > 0) {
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
    } finally {
      // v55 Fix C2: Clean up ObjectURL if we created it
      if (shouldRevokeObjectUrl) {
        try { URL.revokeObjectURL(objectUrl); } catch {}
      }
      // v56: Clean up the small jsQR canvas to free memory
      if (jsqrCanvas !== canvas && jsqrCanvas.width > 0) {
        jsqrCanvas.width = 0;
        jsqrCanvas.height = 0;
      }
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

    // v54: No longer limited by worker count — jsQR runs on main thread.
    // Use 4 concurrent jobs (balance between speed and not freezing the UI).
    const concurrency = 4;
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
          // v58: Yield to main thread so React can paint the progress bar update.
          // jsQR runs synchronously, blocking the main thread — without this yield,
          // the progress bar stays at 0% until ALL jobs complete.
          await new Promise(r => setTimeout(r, 0));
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
    downloadString(csv, `qrendlesspro-bulk-scan-${Date.now()}.csv`, 'text/csv;charset=utf-8');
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
    downloadString(json, `qrendlesspro-bulk-scan-${Date.now()}.json`, 'application/json');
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
    } catch (error) {
      console.warn('[BulkScanner] copy to clipboard failed:', error);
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
              ? 'border-primary bg-primary/5 dark:bg-primary/10'
              : 'border-muted-foreground/25 bg-muted/20 hover:border-primary/60 hover:bg-primary/5 dark:bg-muted/10 dark:hover:border-primary/40 dark:hover:bg-primary/5'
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
                  ? 'bg-primary shadow-lg shadow-primary/30'
                  : 'bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30'
              }`}>
                <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                  <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-primary-foreground' : 'fill-primary/60 dark:fill-primary/70'} />
                  <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-primary-foreground/80' : 'fill-primary/30 dark:fill-primary/50'} />
                </svg>
              </div>
              {/* Green bulk/layers overlay */}
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive
                  ? 'bg-primary shadow-primary/40'
                  : 'bg-primary shadow-primary/20'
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
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  Ctrl
                </kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  ⌘
                </kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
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
            <Scan className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Bulk Scanner</h3>
            <Badge variant="secondary" className="text-[10px]">
              {bulkJobs.length} image{bulkJobs.length === 1 ? '' : 's'}
            </Badge>
            {allResults.length > 0 && (
              <Badge className="bg-primary/10 text-primary border-primary/40 text-[10px] dark:bg-primary/20 dark:border-primary/50">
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
                className="gap-1.5 text-xs h-8 bg-primary hover:bg-primary/90 text-primary-foreground"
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

            {/* v59: Always-visible Clear All button when results exist */}
            {hasCompletedWork && !isBulkProcessing && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-8 text-destructive border-destructive/30 hover:bg-destructive/5"
                onClick={handleClearAll}
                aria-label="Clear all results"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear All</span>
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
                  className="h-2 [&>[data-slot=progress-indicator]]:bg-primary"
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
          // v58: On mobile use 1 column (bigger, easier to read).
          // On sm+ use 3 columns. On lg use 4.
          // Original was grid-cols-2 which was too cramped on mobile.
          className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 px-3 pb-2 overflow-y-auto"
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
                <Check className="h-3 w-3 text-primary" />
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
