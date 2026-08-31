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
<<<<<<< HEAD
import jsQR from 'jsqr'; // v76: Direct import for instant QR scanning (no worker overhead)
=======
import jsQR from 'jsqr'; // v54: Direct import — same fix as camera scanner (v53b)
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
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
<<<<<<< HEAD
  Globe,
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  LayoutGrid,
  Grid3x3,
  List as ListIcon,
  Rows3,
=======
  // Globe, // v59: unused — removed
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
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

// ─── Result Card Component (v70: 4 view modes — grid/small/list/detailed) ──

const JobResultCard = React.memo(function JobResultCard({ job, onCopy, viewMode = 'grid' }: { job: BulkJob; onCopy: (text: string) => void; viewMode?: 'grid' | 'small' | 'list' | 'detailed' }) {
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

  // ── SMALL mode: compact grid (small thumbnail + filename only) ──
  if (viewMode === 'small') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.15 }}
        className={`rounded-lg border ${borderColor} ${bgColor} overflow-hidden transition-colors cursor-pointer`}
      >
        <div className="relative aspect-square bg-muted/30 overflow-hidden">
          {job.previewUrl ? (
            <img src={job.previewUrl} alt={job.fileName} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-5 w-5 text-muted-foreground/40" />
            </div>
          )}
          {job.status === 'processing' && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <Loader2 className="h-4 w-4 text-white animate-spin" />
            </div>
          )}
          {/* Status corner dot */}
          <div className={`absolute top-1 right-1 h-2.5 w-2.5 rounded-full shadow-sm ${
            job.status === 'success' ? 'bg-emerald-500' :
            job.status === 'error' ? 'bg-red-500' :
            job.status === 'no-code' ? 'bg-gray-400' :
            job.status === 'processing' ? 'bg-primary animate-pulse' : 'bg-white/40'
          }`} />
        </div>
        <div className="p-1.5">
          <p className="text-[9px] font-medium text-foreground truncate" title={job.fileName}>{job.fileName}</p>
          {job.results.length > 0 && (
            <p className="text-[8px] text-primary font-semibold truncate">
              {(() => { const t = detectQRType(job.results[0].content); return getTypeLabel(t); })()}
            </p>
          )}
        </div>
      </motion.div>
    );
  }

  // ── LIST mode: horizontal row (small thumbnail LEFT + data RIGHT) ──
  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.15 }}
        className={`rounded-lg border ${borderColor} ${bgColor} overflow-hidden transition-colors flex flex-row`}
      >
        {/* Thumbnail — left, fixed size */}
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-muted/30 overflow-hidden">
          {job.previewUrl ? (
            <img src={job.previewUrl} alt={job.fileName} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-5 w-5 text-muted-foreground/40" />
            </div>
          )}
          {job.status === 'processing' && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <Loader2 className="h-4 w-4 text-white animate-spin" />
            </div>
          )}
        </div>
        {/* Data — right */}
        <div className="flex-1 min-w-0 p-2 sm:p-2.5 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <p className="text-[11px] font-medium text-foreground truncate min-w-0" title={job.fileName}>{job.fileName}</p>
            <JobStatusBadge status={job.status} resultCount={job.results.length} />
          </div>
          {job.results.length > 0 ? (
            job.results.slice(0, 1).map((result) => {
              const detectedType = detectQRType(result.content);
              const parsed = parseContent(result.content, detectedType);
              return (
                <div key={result.id} className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <div className={`shrink-0 h-4 w-4 rounded flex items-center justify-center ${getTypeColor(detectedType)}`}>
                      {getTypeIcon(detectedType, 10)}
                    </div>
                    <Badge variant="secondary" className="text-[8px] px-1 py-0 h-3.5">{getTypeLabel(detectedType)}</Badge>
                    <button onClick={() => onCopy(result.content)} className="ml-auto px-1 py-0.5 rounded text-[8px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0">
                      <Copy className="h-2.5 w-2.5" />
                    </button>
                  </div>
                  <p className="text-[10px] font-semibold text-foreground truncate" title={parsed.label}>{parsed.label || maskSensitiveData(sanitizeContent(result.content))}</p>
                </div>
              );
            })
          ) : job.status === 'no-code' ? (
            <p className="text-[10px] text-muted-foreground italic">No QR code found</p>
          ) : job.status === 'error' ? (
            <p className="text-[10px] text-red-500 italic truncate">{job.error || 'Scan failed'}</p>
          ) : job.status === 'pending' ? (
            <p className="text-[10px] text-muted-foreground italic">Waiting to scan...</p>
          ) : null}
        </div>
      </motion.div>
    );
  }

  // ── DETAILED mode: expanded card with full content (all results visible) ──
  if (viewMode === 'detailed') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className={`rounded-xl border-2 ${borderColor} ${bgColor} overflow-hidden transition-colors flex flex-row`}
      >
        {/* Thumbnail — left, larger */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-muted/30 overflow-hidden">
          {job.previewUrl ? (
            <img src={job.previewUrl} alt={job.fileName} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
            </div>
          )}
          {job.status === 'processing' && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <Loader2 className="h-6 w-6 text-white animate-spin" />
            </div>
          )}
        </div>
        {/* Full data — right, expanded */}
        <div className="flex-1 min-w-0 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground truncate min-w-0" title={job.fileName}>{job.fileName}</p>
            <JobStatusBadge status={job.status} resultCount={job.results.length} />
          </div>
          {/* Show ALL results, fully expanded */}
          {job.results.length > 0 ? (
            <div className="space-y-2">
              {job.results.map((result, idx) => {
                const detectedType = detectQRType(result.content);
                const parsed = parseContent(result.content, detectedType);
                return (
                  <div key={result.id} className="px-2.5 py-2 rounded-lg bg-white/70 dark:bg-black/20 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className={`shrink-0 h-5 w-5 rounded flex items-center justify-center ${getTypeColor(detectedType)}`}>
                        {getTypeIcon(detectedType, 12)}
                      </div>
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{getTypeLabel(detectedType)}</Badge>
                      {result.format && result.format !== 'UNKNOWN' && (
                        <Badge variant="outline" className="text-[8px] px-1 py-0 h-4 gap-0.5 border-primary/30 text-primary">
                          <Layers className="h-2 w-2" />
                          {getBarcodeFormatLabel(result.format)}
                        </Badge>
                      )}
                      <span className="ml-auto text-[8px] text-muted-foreground font-mono">#{idx + 1}</span>
                    </div>
                    <p className="text-xs font-semibold text-foreground break-all leading-snug" title={result.content}>
                      {parsed.label || maskSensitiveData(sanitizeContent(result.content))}
                    </p>
                    {result.content !== parsed.label && (
                      <p className="text-[10px] text-muted-foreground break-all leading-tight font-mono" title={result.content}>
                        {maskSensitiveData(sanitizeContent(result.content))}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button onClick={() => onCopy(result.content)} className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                      {parsed.link && (
                        <button onClick={() => { const u = getSafeUrl(parsed.link!); if (u) window.open(u, '_blank', 'noopener,noreferrer'); }} className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors">
                          <ExternalLink className="h-3 w-3" /> Open
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : job.status === 'no-code' ? (
            <p className="text-xs text-muted-foreground italic">No QR code found in this image</p>
          ) : job.status === 'error' ? (
            <p className="text-xs text-red-500 italic">{job.error || 'Scan failed'}</p>
          ) : job.status === 'pending' ? (
            <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin opacity-50" />
              Waiting to scan...
            </p>
          ) : null}
        </div>
      </motion.div>
    );
  }

  // ── GRID mode (default — current large icon + details below) ──
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`rounded-xl border-2 ${borderColor} ${bgColor} overflow-hidden transition-colors flex flex-row`}
    >
      {/* Thumbnail */}
      <div className="relative bg-muted/30 overflow-hidden shrink-0 w-20 h-20 sm:w-24 sm:h-24">
        {job.previewUrl ? (
          <img src={job.previewUrl} alt={`Preview of ${job.fileName}`} width={256} height={256} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
          </div>
        )}
        {job.status === 'processing' && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <Loader2 className="h-5 w-5 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Data area */}
      <div className="flex-1 min-w-0 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[11px] font-medium text-foreground truncate min-w-0" title={job.fileName}>{job.fileName}</p>
          <JobStatusBadge status={job.status} resultCount={job.results.length} />
        </div>

        {job.results.length > 0 ? (
          <div className="space-y-1.5">
            {job.results.map((result, idx) => {
              const detectedType = detectQRType(result.content);
              const parsed = parseContent(result.content, detectedType);
              return (
                <div key={result.id} className="px-2 py-1.5 rounded-lg bg-white/60 dark:bg-black/20 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`shrink-0 h-4 w-4 rounded flex items-center justify-center text-[10px] ${getTypeColor(detectedType)}`}>{getTypeIcon(detectedType, 10)}</span>
                    <span className="text-[10px] font-bold text-foreground">{getTypeLabel(detectedType)}</span>
                    <button onClick={() => onCopy(result.content)} className="ml-auto flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" aria-label="Copy">
                      <Copy className="h-2.5 w-2.5" /> Copy
                    </button>
                    {parsed.link && (
                      <button onClick={() => { const u = getSafeUrl(parsed.link!); if (u) window.open(u, '_blank', 'noopener,noreferrer'); }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors" aria-label="Open link">
                        <ExternalLink className="h-2.5 w-2.5" /> Open
                      </button>
                    )}
                  </div>
                  <p className="text-[12px] font-semibold text-foreground break-all leading-tight" title={result.content}>
                    {parsed.label || maskSensitiveData(sanitizeContent(result.content))}
                  </p>
                  {parsed.label && result.content !== parsed.label && result.content.length > 20 && (
                    <p className="text-[10px] text-muted-foreground break-all leading-tight font-mono line-clamp-2" title={result.content}>
                      {maskSensitiveData(sanitizeContent(result.content))}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : job.status === 'no-code' ? (
          <p className="text-[11px] text-muted-foreground italic">No QR code found in this image</p>
        ) : job.status === 'error' ? (
          <p className="text-[11px] text-red-500 italic">{job.error || 'Scan failed'}</p>
        ) : job.status === 'pending' ? (
          <p className="text-[11px] text-muted-foreground italic">Waiting to scan...</p>
        ) : null}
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
  // v70: View mode switcher (like music apps — grid/small/list/detailed)
  const [viewMode, setViewMode] = useState<'grid' | 'small' | 'list' | 'detailed'>('grid');
  // v71b: State flag to trigger auto-scan from a useEffect (avoids TDZ)
  const [autoScanSignal, setAutoScanSignal] = useState(0);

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
<<<<<<< HEAD
        // v80c: Use blob URLs for preview + pass File directly to processJob.
        // Blob URLs work for <img> display. For scanning, processJob creates
        // a FRESH blob URL from job.file if previewUrl fails to load.
        // This avoids the slow FileReader (data URLs) while still being reliable.
        const previewUrls = validFiles.map((file) => {
          const url = URL.createObjectURL(file);
          objectUrlsRef.current.add(url);
          return url;
        });

        addBulkFiles(validFiles, previewUrls);

        toast.success(`${validFiles.length} image${validFiles.length === 1 ? '' : 's'} added`);

        // v80c: INSTANT auto-scan — dispatch immediately
        const store = useScannerStore.getState();
        if (!store.isBulkProcessing && store.bulkJobs.some((j) => j.status === 'pending')) {
          window.dispatchEvent(new CustomEvent('bulk-scanner-autostart'));
=======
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
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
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

  // v71: Auto-scan ref (set after startBulkScan is defined, avoids TDZ)
  const autoScanTriggeredRef = useRef<Set<string>>(new Set());
  const autoScanRef = useRef<(() => void) | null>(null);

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
      objectUrlsRef.current.forEach((url) => { if(!url.startsWith("data:")) URL.revokeObjectURL(url); });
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
<<<<<<< HEAD
      if (files.length > 0) validateAndAddFiles(files);
      // v73 PERMANENT FIX: DO NOT clear e.target.value.
      // Clearing the input's FileList (even via setTimeout) can INVALIDATE the
      // File objects in some browsers — their internal data references are freed
      // when the FileList is cleared. This causes ALL blob URLs created from those
      // File objects to fail loading → broken image icons in both preview + result.
      // The input will be naturally replaced when the user navigates away or
      // clicks Back/Reset (which clears all jobs and re-renders the drop zone).
=======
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
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
    },
    [validateAndAddFiles, isBulkProcessing, clearBulkJobs]
  );

  // ─── Process a single job ────────────────────────────────────────────────

  const processJob = useCallback(async (jobId: string, abortSignal: AbortSignal): Promise<void> => {
    // Check abort before starting
    if (abortSignal.aborted) return;

<<<<<<< HEAD
    // v76: Hoist cleanup vars OUTSIDE try block (fixes TDZ ReferenceError in finally)
    let objectUrl: string | undefined;
    let shouldRevokeObjectUrl = false;
    let jsqrCanvas: HTMLCanvasElement | null = null;
=======
    // v61: Read fresh job from store (not stale snapshot from startBulkScan)
    const job = useScannerStore.getState().bulkJobs.find((j) => j.id === jobId);
    if (!job) return;
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b

    try {
      useScannerStore.getState().updateBulkJob(job.id, { status: 'processing' });

      // Load image — use previewUrl if available, otherwise create from file
      const img = document.createElement('img');
<<<<<<< HEAD
=======
      const objectUrl = job.previewUrl || URL.createObjectURL(job.file);
      const shouldRevokeObjectUrl = !job.previewUrl; // v55 Fix C2: only revoke if we created it
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b

      // v80c: Try previewUrl first; if it fails, try fresh blob URL; if that fails, try FileReader.
      // Each attempt has a 1-second timeout — prevents hanging forever on broken images.
      try {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('_preview_load_failed')), 1000);
          img.onload = () => { clearTimeout(timer); resolve(); };
          img.onerror = () => { clearTimeout(timer); reject(new Error('_preview_load_failed')); };
          if (objectUrl) {
            img.src = objectUrl;
          } else {
            clearTimeout(timer);
            reject(new Error('_preview_load_failed'));
          }
        });
      } catch {
        // Preview URL failed — try fresh blob URL from File object
        objectUrl = URL.createObjectURL(job.file);
        shouldRevokeObjectUrl = true;
        try {
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('_blob_load_failed')), 1000);
            img.onload = () => { clearTimeout(timer); resolve(); };
            img.onerror = () => { clearTimeout(timer); reject(new Error('_blob_load_failed')); };
            img.src = objectUrl!;
          });
        } catch {
          // v80c: Last resort — FileReader to data URL
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Failed to load image. File may be corrupted.'));
            reader.readAsDataURL(job.file);
          });
          objectUrl = dataUrl;
          shouldRevokeObjectUrl = false;
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Failed to load image. File may be corrupted.')), 1000);
            img.onload = () => { clearTimeout(timer); resolve(); };
            img.onerror = () => { clearTimeout(timer); reject(new Error('Failed to load image. File may be corrupted.')); };
            img.src = objectUrl!;
          });
        }
      }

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

<<<<<<< HEAD
      // ── v76: INSTANT SCAN with multi-resolution jsQR + BD fallback ──
      // Strategy: Try jsQR at multiple resolutions (1024 → 2048 → original) for
      // maximum detection accuracy. BarcodeDetector as backup for non-QR codes.
      // All canvases are freed after use to prevent memory leaks.

      // v76: Get full-size image data for BD + fallback jsQR
=======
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
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
      const scanImageData = ctx.getImageData(0, 0, width, height);
      if (scanImageData.data.buffer.byteLength === 0) {
        throw new Error('Canvas image data is empty — cannot scan.');
      }

<<<<<<< HEAD
      // v76: Create SMALL (1024px) canvas for fast first-pass jsQR
      const MAX_JSQR_DIM = 720; // v80: 720px for instant jsQR (<5ms)
      let jsqrW = width;
      let jsqrH = height;
      // jsqrCanvas is hoisted outside try block (for cleanup in finally)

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
          jsqrCanvas = null; // fallback to full canvas
=======
      // v56: Get image data from the SMALL canvas for jsQR
      let jsqrImageData = scanImageData;
      if (jsqrCanvas !== canvas) {
        const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
        if (jsqrCtx) {
          jsqrImageData = jsqrCtx.getImageData(0, 0, jsqrW, jsqrH);
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
        }
      }

      const formatMap: Record<string, string> = {
        'qr_code': 'QR_CODE', 'aztec': 'AZTEC', 'data_matrix': 'DATA_MATRIX',
        'pdf417': 'PDF_417', 'code_128': 'CODE_128', 'code_39': 'CODE_39',
        'code_93': 'CODE_93', 'ean_13': 'EAN_13', 'ean_8': 'EAN_8',
        'upc_a': 'UPC_A', 'upc_e': 'UPC_E', 'itf': 'ITF', 'codabar': 'CODABAR',
      };

      // Use cached BD instance — runs on full-size canvas for best accuracy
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

<<<<<<< HEAD
      // v76: jsQR at MULTIPLE resolutions for maximum detection rate
      // Tries: 1024px (fast) → full-size → white-composited (for transparent PNGs)
      const jsqrPromise = (async (): Promise<DecodedResult[]> => {
        const tryDecode = (data: Uint8ClampedArray, w: number, h: number): DecodedResult[] | null => {
          try {
            const code = jsQR(data, w, h, { inversionAttempts: 'attemptBoth' });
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
          } catch { /* try next */ }
          return null;
        };

        // Resolution 1: 1024px (fastest, good for standard QR codes)
        if (jsqrCanvas) {
          const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
          if (jsqrCtx) {
            const imgData = jsqrCtx.getImageData(0, 0, jsqrW, jsqrH);
            const result = tryDecode(imgData.data, jsqrW, jsqrH);
            if (result) return result;
          }
        }

        // Resolution 2: Full-size canvas
        const result2 = tryDecode(scanImageData.data, width, height);
        if (result2) return result2;

        // Resolution 3: v78 — White-composited canvas for TRANSPARENT PNGs
        // Transparent PNGs have alpha=0 pixels that jsQR reads as black → can't decode.
        // Re-draw image onto a fresh white canvas to eliminate transparency.
        try {
          const whiteCanvas = document.createElement('canvas');
          whiteCanvas.width = width;
          whiteCanvas.height = height;
          const whiteCtx = whiteCanvas.getContext('2d', { willReadFrequently: true });
          if (whiteCtx) {
            whiteCtx.fillStyle = '#FFFFFF';
            whiteCtx.fillRect(0, 0, width, height);
            whiteCtx.drawImage(img, 0, 0, width, height);
            const whiteData = whiteCtx.getImageData(0, 0, width, height);
            const result3 = tryDecode(whiteData.data, width, height);
            if (result3) return result3;
            // Cleanup
            whiteCanvas.width = 0;
            whiteCanvas.height = 0;
          }
        } catch { /* BD may still find it */ }

        return [];
      })();

      // v80: Race BD + jsQR FIRST (instant), then worker as FALLBACK only.
      // The worker pool (ZXing) uses postMessage which is slow + can hang.
      // Strategy: Run BD + jsQR in parallel (both fast). Only if BOTH fail,
      // try the worker pool for barcode formats (EAN, Code128, etc.).
      const [bdResult, jsqrResult] = await Promise.all([
        bdPromise.catch(() => [] as DecodedResult[]),
        jsqrPromise.catch(() => [] as DecodedResult[]),
=======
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
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
      ]);

      let decodedResults: DecodedResult[] = bdResult.length > 0
        ? bdResult
        : jsqrResult;

      // v80: If BD + jsQR both failed, try worker pool (ZXing) for barcodes.
      // This is the ONLY path that can decode EAN-13, Code128, UPC, etc.
      // Runs as fallback only — doesn't delay QR codes (which jsQR handles instantly).
      // v80b: 2-second timeout — worker pool can hang; don't block forever.
      if (decodedResults.length === 0) {
<<<<<<< HEAD
        try {
          const workerScanPromise = getScannerPool().scan(
            scanImageData, width, height, true, abortSignal
          );
          const timeoutPromise = new Promise<DecodedResult[]>((resolve) =>
            setTimeout(() => resolve([] as DecodedResult[]), 2000)
          );
          decodedResults = await Promise.race([workerScanPromise, timeoutPromise]);
        } catch {
          // Worker failed — leave as no-code
        }
=======
        const otherResult = raceResult.source === 'bd'
          ? await jsqrPromise
          : await bdPromise;
        decodedResults = otherResult;
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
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
<<<<<<< HEAD
      // v73: Clean up the fallback blob URL if we created one
      if (shouldRevokeObjectUrl && objectUrl) {
        try { URL.revokeObjectURL(objectUrl); } catch {}
      }
      // v76: Free canvas memory to prevent leaks (especially important for
      // large images — a 4096×4096 canvas uses 67MB of memory)
      if (jsqrCanvas && jsqrCanvas.width > 0) {
=======
      // v55 Fix C2: Clean up ObjectURL if we created it
      if (shouldRevokeObjectUrl) {
        try { URL.revokeObjectURL(objectUrl); } catch {}
      }
      // v56: Clean up the small jsQR canvas to free memory
      if (jsqrCanvas !== canvas && jsqrCanvas.width > 0) {
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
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

<<<<<<< HEAD
    // v75: Wrap in try/finally to GUARANTEE isBulkProcessing is always reset
    try {
      // v77: Process with concurrency = worker count, but DYNAMICALLY pick up new jobs
      const concurrency = Math.max(2, getScannerPool().workerCount || 4);
      let completed = 0;

      // v77: Dynamic queue — reads pending jobs from STORE each iteration, not a snapshot.
      // This ensures newly uploaded files (added during scan) are automatically processed
      // without needing to manually click Scan again.
      const processingIds = new Set<string>();

      const processNext = async (): Promise<void> => {
        while (!abortController.signal.aborted && mountedRef.current) {
          // v77: Dynamically fetch pending jobs from store (not from a snapshot)
          const currentPending = useScannerStore.getState().bulkJobs.filter(
            (j) => j.status === 'pending' && !processingIds.has(j.id)
          );
          if (currentPending.length === 0) break; // No more pending jobs

          const job = currentPending[0];
          processingIds.add(job.id);
          await processJob(job, abortController.signal);
          completed++;
          if (mountedRef.current) {
            setProgressCompleted(completed);
          }
        }
      };

      // Launch concurrent workers
      const workers: Promise<void>[] = [];
      for (let i = 0; i < Math.min(concurrency, pendingJobs.length); i++) {
        workers.push(processNext());
      }

      await Promise.all(workers);
    } finally {
      // v75: ALWAYS reset isBulkProcessing — even if Promise.all throws or hangs
=======
    // v60: Process ALL jobs sequentially (1 at a time) — simpler, no race condition,
    // no missed jobs. jsQR is <5ms per image so sequential is fast enough.
    // v61: Pass jobId (not job object) so processJob reads fresh state from store.
    let completed = 0;
    const queue = pendingJobs.map((j) => j.id);
    for (const jobId of queue) {
      if (abortController.signal.aborted || !mountedRef.current) break;
      await processJob(jobId, abortController.signal);
      completed++;
      if (mountedRef.current) {
        setProgressCompleted(completed);
        // Yield to main thread so React can paint progress bar
        await new Promise(r => setTimeout(r, 0));
      }
    }

    // Clean up
    if (mountedRef.current) {
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
      useScannerStore.getState().setIsBulkProcessing(false);
      useScannerStore.getState().setBulkAbortController(null);

      if (mountedRef.current) {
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
    }
  }, [processJob]);

  // v71: Wire autoScanRef to startBulkScan so validateAndAddFiles can trigger it
  autoScanRef.current = startBulkScan;

  // v71c: Auto-scan via CustomEvent listener — triggered by validateAndAddFiles
  // Starts scanning automatically when images are uploaded (no manual Scan click needed)
  // v77: If a scan is already running, the new pending jobs are AUTOMATICALLY picked up
  // by the existing scan loop (queue.shift() continues until queue is empty).
  // If no scan is running, start a new one for all pending jobs.
  useEffect(() => {
    const handler = () => {
      if (!mountedRef.current) return;
      const store = useScannerStore.getState();
      // v77: Don't return early if isBulkProcessing — check if there are NEW pending jobs
      // that weren't in the original queue. If so, they'll be picked up automatically.
      if (store.isBulkProcessing) {
        // Scan already running — new jobs will be processed by the existing loop
        // because processNext() checks store.bulkJobs for pending status dynamically
        return;
      }
      if (store.bulkJobs.some((j) => j.status === 'pending')) {
        startBulkScan();
      }
    };
    window.addEventListener('bulk-scanner-autostart', handler);
    return () => window.removeEventListener('bulk-scanner-autostart', handler);
  }, [startBulkScan]);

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
        // v74: Only revoke blob URLs, not data URLs
        if (!job.previewUrl.startsWith('data:')) {
          URL.revokeObjectURL(job.previewUrl);
        }
        objectUrlsRef.current.delete(job.previewUrl);
      }
      removeBulkJob(id);
    },
    [removeBulkJob]
  );

  // ── Clear All Jobs ───────────────────────────────────────────────────────

  const handleClearAll = useCallback(() => {
    objectUrlsRef.current.forEach((url) => { if(!url.startsWith("data:")) URL.revokeObjectURL(url); });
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

  // ── Close/clear handler (v65: inline layout — clears all + returns to drop zone) ──
  // Wired to the Back button. Clears all jobs and returns to the small scanner box.
  const handleCloseModal = useCallback(() => {
    if (useScannerStore.getState().isBulkProcessing) {
      toast.warning('Please wait — scan in progress, or click Cancel first');
      return;
    }
    objectUrlsRef.current.forEach((url) => { if(!url.startsWith("data:")) URL.revokeObjectURL(url); });
    objectUrlsRef.current.clear();
    clearBulkJobs();
    setProgressCompleted(0);
    setProgressTotal(0);
  }, [clearBulkJobs]);

  // ── Reset handler (v77: FULLY clears ALL old QR for fresh upload) ──
  // Unlike handleCloseModal (which returns to the small scanner box), Reset
  // clears all jobs AND revokes URLs but STAYS in the 2-column layout ready
  // for new uploads via the Add button.
  const handleReset = useCallback(() => {
    if (useScannerStore.getState().isBulkProcessing) {
      toast.warning('Please wait — scan in progress, or click Cancel first');
      return;
    }
    // v77: Full clear — revoke all URLs, clear all jobs, reset progress
    objectUrlsRef.current.forEach((url) => { if(!url.startsWith("data:")) URL.revokeObjectURL(url); });
    objectUrlsRef.current.clear();
    clearBulkJobs();
    setProgressCompleted(0);
    setProgressTotal(0);
    toast.info('All cleared — ready for fresh upload');
  }, [clearBulkJobs]);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full h-full flex flex-col">
      {/* Hidden file input — shared by drop zone + Add Images button */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.svg,.avif,.tiff,.ico"
        multiple
        onChange={handleFileInput}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* ── Drop Zone (shown when no files) — fills the small scanner box ─── */}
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
            <motion.div
              animate={dragActive ? { y: [0, -3, 0], scale: 1.05 } : { y: 0, scale: 1 }}
              transition={dragActive ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
              className="relative"
            >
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
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive ? 'bg-primary shadow-primary/40' : 'bg-primary shadow-primary/20'
              }`}>
                <Layers className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
              </div>
            </motion.div>

            <div className="text-center">
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                {dragActive ? 'Drop QR images here' : 'Drop QR images here, or browse'}
              </p>
              <div className="flex items-center justify-center gap-1 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                <span>or paste</span>
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">Ctrl</kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">⌘</kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">V</kbd>
              </div>
              <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                Multiple images · PNG, JPG, WebP, GIF, BMP, SVG, AVIF, TIFF
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── v67: 2-column download-page layout (EXACT match to QR Generator download page) ── */}
      {/* Desktop: LEFT gradient showcase (thumbnails) + RIGHT scrollable results */}
      {/* Mobile: top showcase (42vh) + bottom scrollable controls with rounded top */}
      {/* NO "Back to Scanner" top bar — back button is inside the right panel */}
      {hasFiles && (
<<<<<<< HEAD
        <div className="h-full flex flex-col md:flex-row">
          {/* ════════ Desktop LEFT — Gradient Showcase with Thumbnails ════════ */}
          <div className="hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 xl:px-10 py-6 overflow-y-auto">
              {/* Title */}
              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-2 mb-2">
                  <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg">
                    <Scan className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">Bulk Scanner</h2>
=======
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
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b
                </div>
                <p className="text-white/80 text-xs sm:text-sm">
                  {bulkJobs.length} image{bulkJobs.length === 1 ? '' : 's'} uploaded
                  {allResults.length > 0 && ` \u00b7 ${allResults.length} code${allResults.length === 1 ? '' : 's'} found`}
                </p>
              </div>

<<<<<<< HEAD
              {/* Thumbnail grid — images ARE visible (no full-cover overlay) */}
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-h-[45vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                {bulkJobs.map((job) => (
                  <div key={job.id} className="relative rounded-lg overflow-hidden bg-white/10 backdrop-blur-sm border border-white/20 aspect-square">
                    {job.previewUrl ? (
                      <img src={job.previewUrl} alt={job.fileName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-white/40" />
                      </div>
                    )}
                    {/* Status badge — small corner badge, NOT full-cover overlay */}
                    <div className="absolute top-1 right-1 h-5 w-5 rounded-full flex items-center justify-center shadow-md ${
                      job.status === 'success' ? 'bg-emerald-500' :
                      job.status === 'error' ? 'bg-red-500' :
                      job.status === 'no-code' ? 'bg-gray-500' :
                      job.status === 'processing' ? 'bg-primary' :
                      'bg-white/30'
                    }">
                      {job.status === 'processing' && <Loader2 className="h-3 w-3 text-white animate-spin" />}
                      {job.status === 'success' && <Check className="h-3 w-3 text-white" />}
                      {job.status === 'no-code' && <Search className="h-2.5 w-2.5 text-white" />}
                      {job.status === 'error' && <AlertTriangle className="h-3 w-3 text-white" />}
                    </div>
                  </div>
                ))}
              </div>
=======
      {/* ── Results — v61: 2-panel split: QR preview LEFT, decoded data RIGHT ── */}
      {hasFiles && (
        <div
          className="flex-1 min-h-0 flex flex-col gap-2 px-3 pb-2 overflow-y-auto"
          style={{ scrollbarWidth: 'thin' }}
          role="list"
          aria-label="Bulk scan results"
        >
          <AnimatePresence mode="popLayout">
            {bulkJobs.map((job) => (
              <motion.div
                key={job.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative group"
                role="listitem"
              >
                <JobResultCard job={job} onCopy={handleCopyResult} />
>>>>>>> 611efa61ec9cdb36023de48f4b76218f00f3569b

              {/* Progress bar */}
              {isBulkProcessing && progressTotal > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-white">
                      <span className="font-medium flex items-center gap-1.5">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Processing...
                      </span>
                      <span className="tabular-nums text-white/80">{progressCompleted}/{progressTotal} ({progressPercent}%)</span>
                    </div>
                    <Progress
                      value={progressPercent}
                      className="h-1.5 bg-white/20 [&>[data-slot=progress-indicator]]:bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Summary stats */}
              {hasCompletedWork && (
                <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs text-white/90">
                  <span className="flex items-center gap-1"><Check className="h-3 w-3" /> {successfulJobs.length} decoded</span>
                  <span className="flex items-center gap-1"><Search className="h-3 w-3" /> {bulkJobs.filter((j) => j.status === 'no-code').length} empty</span>
                  {bulkJobs.filter((j) => j.status === 'error').length > 0 && (
                    <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {bulkJobs.filter((j) => j.status === 'error').length} err</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ════════ Desktop RIGHT — Results + Controls (flows naturally, no scroll box) ════════ */}
          <div className="hidden md:flex flex-1 flex-col overflow-y-auto bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
            <div className="flex-1 flex flex-col px-6 sm:px-8 xl:px-12 py-6">
              {/* v69: Premium header — Back + Reset + Add + Scan ALL in ONE row (like DownloadPanel) */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between gap-3 mb-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
                    <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">Bulk Scanner Ready</h2>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {bulkJobs.length} image{bulkJobs.length === 1 ? '' : 's'} · {allResults.length} code{allResults.length === 1 ? '' : 's'} found
                    </p>
                  </div>
                </div>
                {/* v69: ALL action buttons in ONE row — Back, Reset, Add, Scan/Cancel */}
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={handleCloseModal} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleReset} disabled={isBulkProcessing} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isBulkProcessing} className="h-8 gap-1.5 text-[11px] px-2.5" aria-label="Add more images">
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                  {!isBulkProcessing && bulkJobs.some((j) => j.status === 'pending') && (
                    <Button size="sm" onClick={startBulkScan} className="h-8 gap-1.5 text-[11px] px-3 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm" aria-label="Start bulk scan">
                      <Search className="h-3.5 w-3.5" />
                      Scan
                    </Button>
                  )}
                  {isBulkProcessing && (
                    <Button size="sm" onClick={handleCancelScan} className="h-8 gap-1.5 text-[11px] px-3 bg-red-500 hover:bg-red-600 text-white" aria-label="Cancel bulk scan">
                      <StopCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  )}
                </div>
              </motion.div>

              {/* v70: View Mode Switcher + Results — like music apps */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Results</span>
                {/* View mode toggle — grid/small/list/detailed */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/50 border border-border/30">
                  {([
                    { mode: 'grid', icon: LayoutGrid, label: 'Grid' },
                    { mode: 'small', icon: Grid3x3, label: 'Small' },
                    { mode: 'list', icon: ListIcon, label: 'List' },
                    { mode: 'detailed', icon: Rows3, label: 'Detailed' },
                  ] as const).map(({ mode, icon: Icon, label }) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      className={`flex items-center justify-center h-6 w-6 rounded transition-all ${
                        viewMode === mode
                          ? 'bg-background shadow-sm text-primary'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      aria-label={`${label} view`}
                      aria-pressed={viewMode === mode}
                      title={`${label} view`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>

              {/* v70: Results — grid CSS changes based on viewMode, flows naturally */}
              <div className={
                viewMode === 'small' ? 'grid grid-cols-3 sm:grid-cols-4 gap-2'
                : viewMode === 'list' ? 'flex flex-col gap-2'
                : viewMode === 'detailed' ? 'flex flex-col gap-2.5'
                : 'grid grid-cols-2 gap-2.5' // grid (default)
              } role="list" aria-label="Bulk scan results">
                {bulkJobs.length === 0 ? (
                  <div className="col-span-full text-center text-muted-foreground py-10 text-sm">No images yet</div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {bulkJobs.map((job) => (
                      <motion.div key={job.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.15 }} role="listitem">
                        <JobResultCard job={job} onCopy={handleCopyResult} viewMode={viewMode} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>

              {/* Export toolbar */}
              {hasCompletedWork && (
                <div className="mt-4 pt-4 border-t border-border/40 flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportCSV} disabled={isBulkProcessing} aria-label="Export CSV"><FileSpreadsheet className="h-3.5 w-3.5" /> CSV</Button>
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportJSON} disabled={isBulkProcessing} aria-label="Export JSON"><Braces className="h-3.5 w-3.5" /> JSON</Button>
                </div>
              )}
            </div>
          </div>

          {/* ════════ MOBILE — top showcase + bottom scrollable controls ════════ */}
          <div className="flex-1 min-h-0 flex flex-col md:hidden">
            {/* Top — showcase (42vh, same as QR Generator) */}
            <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '42vh' }}>
              <div className="h-full flex flex-col justify-center px-4 py-3">
                <div className="text-center mb-2">
                  <div className="inline-flex items-center gap-1.5 mb-1">
                    <div className="h-7 w-7 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Scan className="h-3.5 w-3.5 text-white" />
                    </div>
                    <h2 className="text-sm font-extrabold text-white">Bulk Scanner</h2>
                  </div>
                  <p className="text-white/80 text-[10px]">
                    {bulkJobs.length} image{bulkJobs.length === 1 ? '' : 's'}
                    {allResults.length > 0 && ` \u00b7 ${allResults.length} code${allResults.length === 1 ? '' : 's'}`}
                  </p>
                </div>
                {/* Thumbnail grid — 4 cols, images visible */}
                <div className="grid grid-cols-4 gap-1.5 max-h-[22vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                  {bulkJobs.map((job) => (
                    <div key={job.id} className="relative rounded-md overflow-hidden bg-white/10 border border-white/20 aspect-square">
                      {job.previewUrl ? <img src={job.previewUrl} alt={job.fileName} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="h-3 w-3 text-white/40" /></div>}
                      {/* Corner badge — NOT full-cover */}
                      <div className={`absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full flex items-center justify-center shadow-sm ${
                        job.status === 'success' ? 'bg-emerald-500' :
                        job.status === 'error' ? 'bg-red-500' :
                        job.status === 'no-code' ? 'bg-gray-500' :
                        job.status === 'processing' ? 'bg-primary' : 'bg-white/30'
                      }`}>
                        {job.status === 'processing' && <Loader2 className="h-2 w-2 text-white animate-spin" />}
                        {job.status === 'success' && <Check className="h-2 w-2 text-white" />}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Mobile progress */}
                {isBulkProcessing && progressTotal > 0 && (
                  <div className="mt-2 px-1">
                    <div className="flex items-center justify-between text-[10px] text-white mb-0.5">
                      <span>{progressCompleted}/{progressTotal}</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <Progress value={progressPercent} className="h-1 bg-white/20 [&>[data-slot=progress-indicator]]:bg-white" />
                  </div>
                )}
              </div>
            </div>
            {/* Bottom — scrollable controls with rounded top (same as QR Generator) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
              <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                {/* v69: Single header row — Back + Reset + Add + Scan ALL in one line */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30 shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-foreground leading-tight truncate">Bulk Scanner</h3>
                      <p className="text-[9px] text-muted-foreground truncate">{bulkJobs.length} img{allResults.length > 0 && ` · ${allResults.length} code`}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="sm" onClick={handleCloseModal} className="h-7 gap-1 text-[10px] px-1.5 text-muted-foreground hover:text-foreground">
                      <ArrowLeft className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleReset} disabled={isBulkProcessing} className="h-7 gap-1 text-[10px] px-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                      <RotateCcw className="h-3 w-3" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isBulkProcessing} className="h-7 gap-1 text-[10px] px-2" aria-label="Add">
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                    {!isBulkProcessing && bulkJobs.some((j) => j.status === 'pending') && (
                      <Button size="sm" onClick={startBulkScan} className="h-7 gap-1 text-[10px] px-2 bg-primary hover:bg-primary/90 text-primary-foreground" aria-label="Start scan">
                        <Search className="h-3 w-3" /> Scan
                      </Button>
                    )}
                    {isBulkProcessing && (
                      <Button size="sm" onClick={handleCancelScan} className="h-7 gap-1 text-[10px] px-2 bg-red-500 hover:bg-red-600 text-white" aria-label="Cancel">
                        <StopCircle className="h-3 w-3" /> Stop
                      </Button>
                    )}
                  </div>
                </div>
                {/* v70: View Mode Switcher (mobile) — compact icons */}
                <div className="mb-2 flex items-center justify-end gap-0.5 p-0.5 rounded-lg bg-muted/50 border border-border/30 w-fit ml-auto">
                  {([
                    { mode: 'grid', icon: LayoutGrid },
                    { mode: 'small', icon: Grid3x3 },
                    { mode: 'list', icon: ListIcon },
                    { mode: 'detailed', icon: Rows3 },
                  ] as const).map(({ mode, icon: Icon }) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      className={`flex items-center justify-center h-6 w-6 rounded transition-all ${
                        viewMode === mode ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'
                      }`}
                      aria-label={`${mode} view`}
                      aria-pressed={viewMode === mode}
                    >
                      <Icon className="h-3 w-3" />
                    </button>
                  ))}
                </div>
                {/* v70: Results — grid CSS changes based on viewMode */}
                <div className={
                  viewMode === 'small' ? 'grid grid-cols-3 gap-1.5'
                  : viewMode === 'list' ? 'flex flex-col gap-1.5'
                  : viewMode === 'detailed' ? 'flex flex-col gap-2'
                  : 'grid grid-cols-2 gap-2'
                } role="list" aria-label="Bulk scan results">
                  <AnimatePresence mode="popLayout">
                    {bulkJobs.map((job) => (
                      <motion.div key={job.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.15 }} role="listitem">
                        <JobResultCard job={job} onCopy={handleCopyResult} viewMode={viewMode} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {/* Export toolbar */}
                {hasCompletedWork && (
                  <div className="mt-3 pt-3 border-t border-border/40 flex items-center gap-1.5">
                    <Button variant="outline" size="sm" className="gap-1 text-[10px] h-7 px-2" onClick={handleExportCSV} disabled={isBulkProcessing}><FileSpreadsheet className="h-3 w-3" /> CSV</Button>
                    <Button variant="outline" size="sm" className="gap-1 text-[10px] h-7 px-2" onClick={handleExportJSON} disabled={isBulkProcessing}><Braces className="h-3 w-3" /> JSON</Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
