'use client';

import { IMAGE_MAX_FILE_BYTES } from '@/lib/image-size-guard';

/**
 * QREndless — Barcode Quality Converter / Enhancer (same engine as QR Enhancer)
 *
 * SAME-TO-SAME copy of the QR Enhancer engine UI. Only the decode
 * (ZXing all-format) + regeneration (bwip-js symbology-aware) stages are
 * barcode-specific. Everything else — BlobCache pipeline, worker pure
 * upscale, bulk 500, compare mode, ZIP export — is identical.
 *
 * v10 UPDATE (v17 engine):
 * - Main preview ALWAYS shows original uploaded QR (originalDataUrl)
 * - Enhanced version (previewDataUrl) shown only in compare mode + download
 * - User always sees their original QR unchanged after enhancement
 *
 * PHASE 4 HARDENING:
 * - React.memo on ALL sub-components
 * - useCallback on ALL handlers
 * - Granular Zustand selectors (no full items[] subscription in parent)
 * - BlobCache integration (hqDataUrl → on-demand retrieval)
 * - Stress test function built-in
 * - Proper bulk layout: left panel has small QR preview + scrollable item list
 * - Disable guards: upload/settings locked during bulk processing
 * - Bulletproof download: streaming Blob from BlobCache
 * - Progress accuracy: completedItems/totalItems with smooth animation
 */

import React, { useRef, useState, useCallback, useEffect, useMemo, memo, Component } from 'react';
import NextImage from 'next/image';
import { useShallow } from 'zustand/react/shallow';
import {
  useConverterStore,
  FORMAT_INFO,
  ENHANCEMENT_LEVEL_INFO,
  ENHANCEMENT_TYPE_INFO,
  blobCache,
  benchmarkDeviceSpeed,
  type OutputFormat,
  type ErrorCorrection,
  type EnhancementLevel,
  type EnhancementType,
  type ConverterItem,
} from '@/lib/barcode-converter-store';
import {
  processFilesForConversion,
  regenerateItem,
  reEnhanceOriginal,
  cancelBulkProcessing,
  getTypeEmoji,
  symbologyToBwip,
  oneDNormalizeCodabarContent,
} from '@/lib/barcode-enhancer-engine';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import { Share2 } from '@/components/shared/sprite-icons';
import {
  sanitizeFilename,
  printQR as printQRUtil,
  copyRawData,
} from '@/lib/qr-generator';
import JSZipMod from 'jszip';

async function getJSZip() { return JSZipMod as unknown as { new(): { file: (name: string, data: unknown, opts?: unknown) => void; generateAsync: (opts: unknown) => Promise<unknown> } }; }

// ─── Barcode regeneration utilities (bwip-js) ────────────────────────────────
// Symbology-aware equivalents of the QR generator helpers. Same download
// pipeline (triggerDownload-style blob anchors), same 7 formats.

interface BwipModule {
  toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => HTMLCanvasElement;
  toSVG: (opts: Record<string, unknown>) => string;
}

let _bwipPromise: Promise<BwipModule> | null = null;

function getBwip(): Promise<BwipModule> {
  if (!_bwipPromise) {
    _bwipPromise = import('bwip-js').then((mod) => ((mod as { default?: BwipModule }).default ?? mod) as BwipModule);
  }
  return _bwipPromise;
}

const TWO_D_SYMBOLOGIES = new Set(['qrcode', 'datamatrix', 'pdf417', 'azteccode']);

function applyEclevelOpts(bcid: string, ecc: string, opts: Record<string, unknown>): void {
  if (bcid === 'qrcode') {
    opts.eclevel = ecc;
  } else if (bcid === 'pdf417') {
    opts.eclevel = ecc === 'L' ? 1 : ecc === 'Q' ? 5 : ecc === 'H' ? 7 : 3;
  } else if (bcid === 'azteccode') {
    opts.eclevel = ecc === 'L' ? 15 : ecc === 'Q' ? 33 : ecc === 'H' ? 45 : 23;
  }
}

interface BarcodeRenderOptions {
  width: number;
  margin?: number;
  foregroundColor?: string;
  backgroundColor?: string;
  errorCorrectionLevel?: string;
  /** png-transparent renders WITHOUT background color */
  transparent?: boolean;
}

/** Render a barcode symbol (content only) to a canvas at ~options.width px. */
async function renderBarcodeToCanvas(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions,
): Promise<HTMLCanvasElement> {
  const bwip = await getBwip();
  const bcid = symbologyToBwip(symbologyLabel);
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);

  const baseOpts = (scale: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      bcid,
      text: bcid === 'rationalizedCodabar' ? oneDNormalizeCodabarContent(content) : content,
      scale,
      barcolor: options.foregroundColor || '#000000',
    };
    if (!options.transparent && options.backgroundColor) o.backgroundcolor = options.backgroundColor;
    if (!is2D) {
      o.includetext = true;
      o.textxalign = 'center';
    }
    applyEclevelOpts(bcid, options.errorCorrectionLevel ?? 'M', o);
    return o;
  };

  // Probe pass — measure natural symbol width at scale 2
  const probe = document.createElement('canvas');
  bwip.toCanvas(probe, baseOpts(2));
  const naturalW = probe.width || 100;
  probe.width = 0;
  probe.height = 0;

  const contentW = Math.max(64, Math.min(4096, options.width));
  let scale = contentW / (naturalW / 2);
  scale = Math.max(0.5, Math.min(scale, 24));

  const out = document.createElement('canvas');
  bwip.toCanvas(out, baseOpts(scale));
  return out;
}

/** Full barcode render including quiet-zone padding (margin units → 2% each). */
async function renderBarcodeFull(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions,
): Promise<HTMLCanvasElement> {
  const symbol = await renderBarcodeToCanvas(content, symbologyLabel, options);
  const margin = Math.min(options.margin ?? 0, 5);
  const padPx = margin > 0 ? Math.round(symbol.width * margin * 0.02) : 0;
  if (padPx <= 0) return symbol;
  const padded = document.createElement('canvas');
  padded.width = symbol.width + padPx * 2;
  padded.height = symbol.height + padPx * 2;
  const pctx = padded.getContext('2d');
  if (pctx && !options.transparent) {
    pctx.fillStyle = options.backgroundColor || '#ffffff';
    pctx.fillRect(0, 0, padded.width, padded.height);
  }
  if (pctx) pctx.drawImage(symbol, padPx, padPx);
  symbol.width = 0;
  symbol.height = 0;
  return padded;
}

/** Barcode PNG/JPEG data URL at the requested size. */
async function barcodeDataUrl(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions & { type?: 'image/png' | 'image/jpeg' },
): Promise<string> {
  const canvas = await renderBarcodeFull(content, symbologyLabel, options);
  const url = canvas.toDataURL(options.type ?? 'image/png', 0.95);
  canvas.width = 0;
  canvas.height = 0;
  return url;
}

/** Vector SVG string via bwip-js (best-effort). */
async function barcodeSvgString(
  content: string,
  symbologyLabel: string,
  options: { foregroundColor?: string; errorCorrectionLevel?: string },
): Promise<string> {
  const bwip = await getBwip();
  const bcid = symbologyToBwip(symbologyLabel);
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);
  const opts: Record<string, unknown> = {
    bcid,
    text: bcid === 'rationalizedCodabar' ? oneDNormalizeCodabarContent(content) : content,
    barcolor: options.foregroundColor || '#000000',
  };
  if (!is2D) {
    opts.includetext = true;
    opts.textxalign = 'center';
  }
  applyEclevelOpts(bcid, options.errorCorrectionLevel ?? 'M', opts);
  return bwip.toSVG(opts);
}

/** Canvas → Blob helper */
function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob conversion failed'))), type, quality);
  });
}

/**
 * v23 AUDIT FIX (accuracy): the enhancement engine always emits PNG blobs —
 * so JPG and WebP selections were receiving PNG bytes with a mismatched file
 * extension (single download, Download Both, and the bulk ZIP). This helper
 * converts the stored PNG to the user's actual selected format. JPG flattens
 * alpha onto white (JPEG has no alpha channel); WebP keeps transparency.
 */
async function ensureFormatBlob(blob: Blob, format: OutputFormat): Promise<Blob> {
  if (format !== 'jpg' && format !== 'webp') return blob;
  if (typeof createImageBitmap !== 'function') return blob; // ancient browser — keep bytes as-is
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return blob;
    }
    if (format === 'jpg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const out = await canvasToBlob(canvas, format === 'jpg' ? 'image/jpeg' : 'image/webp', 0.92);
    canvas.width = 0;
    canvas.height = 0;
    return out;
  } catch {
    return blob; // never fail a download over a conversion hiccup
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** EPS with an embedded 8-bit grayscale raster (professional print fallback). */
async function barcodeEpsString(
  content: string,
  symbologyLabel: string,
  options: { foregroundColor?: string; backgroundColor?: string; sizeMM: number },
): Promise<string> {
  const renderPx = Math.max(600, Math.min(2400, options.sizeMM * 12));
  const canvas = await renderBarcodeFull(content, symbologyLabel, {
    width: renderPx,
    margin: 2,
    foregroundColor: options.foregroundColor || '#000000',
    backgroundColor: options.backgroundColor || '#ffffff',
  });
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('EPS render failed');
  const img = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < w * h; i += 4, j++) {
    gray[j] = (img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114) | 0;
  }
  canvas.width = 0;
  canvas.height = 0;
  let hex = '';
  const CHARS = '0123456789ABCDEF';
  for (let i = 0; i < gray.length; i++) {
    hex += CHARS[gray[i] >> 4] + CHARS[gray[i] & 15];
  }
  const lines: string[] = [];
  for (let i = 0; i < hex.length; i += 120) lines.push(hex.slice(i, i + 120));
  return [
    '%!PS-Adobe-3.0 EPSF-3.0',
    '%%Creator: QREndless Barcode Enhancer',
    `%%BoundingBox: 0 0 ${w} ${h}`,
    '%%EndComments',
    'gsave',
    `${w} ${h} 8 [${w} 0 0 -${h} 0 ${h}]`,
    '{ currentfile graydata readhexstring pop }',
    '/graydata <',
    ...lines,
    '> def',
    'image',
    'grestore',
    '%%EOF',
    '',
  ].join('\n');
}

/** Download a barcode in any of the 7 output formats. */
async function downloadInFormat(
  format: OutputFormat,
  content: string,
  symbologyLabel: string,
  options: {
    errorCorrectionLevel: ErrorCorrection;
    margin: number;
    foregroundColor: string;
    backgroundColor: string;
    filename: string;
    size: number;
  }
): Promise<void> {
  const renderOpts: BarcodeRenderOptions = {
    width: options.size,
    margin: options.margin,
    foregroundColor: options.foregroundColor,
    backgroundColor: options.backgroundColor,
    errorCorrectionLevel: options.errorCorrectionLevel,
  };

  switch (format) {
    case 'png': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, renderOpts);
      triggerBlobDownload(await canvasToBlob(canvas, 'image/png'), `${options.filename}.png`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'jpg': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, { ...renderOpts, backgroundColor: options.backgroundColor || '#ffffff' });
      triggerBlobDownload(await canvasToBlob(canvas, 'image/jpeg', 0.92), `${options.filename}.jpg`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'webp': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, renderOpts);
      triggerBlobDownload(await canvasToBlob(canvas, 'image/webp', 0.92), `${options.filename}.webp`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'png-transparent': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, { ...renderOpts, transparent: true });
      triggerBlobDownload(await canvasToBlob(canvas, 'image/png'), `${options.filename}.png`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'svg': {
      const svgStr = await barcodeSvgString(content, symbologyLabel, {
        foregroundColor: options.foregroundColor,
        errorCorrectionLevel: options.errorCorrectionLevel,
      });
      const blob = new Blob([svgStr], { type: 'image/svg+xml' });
      triggerBlobDownload(blob, `${options.filename}.svg`);
      break;
    }
    case 'pdf': {
      const { default: jsPDF } = await import('jspdf');
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      const renderPx = Math.max(1024, Math.round((sizeMM * 300) / 25.4));
      // v23 AUDIT FIX: preserve the REAL symbol aspect ratio. The old code
      // hardcoded drawH = drawW * 0.5 — correct for 1D barcodes but it
      // squished square 2D codes (QR / Data Matrix / Aztec) to half height.
      const canvas = await renderBarcodeFull(content, symbologyLabel, { ...renderOpts, width: renderPx });
      const aspect = canvas.height / canvas.width;
      const dataUrl = canvas.toDataURL('image/png');
      canvas.width = 0;
      canvas.height = 0;
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const drawW = Math.min(sizeMM, pageW - 20, (pageH - 30) / aspect);
      const drawH = drawW * aspect;
      doc.addImage(dataUrl, 'PNG', (pageW - drawW) / 2, (pageH - drawH) / 2, drawW, drawH);
      doc.save(`${options.filename}.pdf`);
      break;
    }
    case 'eps': {
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      const epsStr = await barcodeEpsString(content, symbologyLabel, {
        foregroundColor: options.foregroundColor,
        backgroundColor: options.backgroundColor,
        sizeMM,
      });
      const blob = new Blob([epsStr], { type: 'application/postscript' });
      triggerBlobDownload(blob, `${options.filename}.eps`);
      break;
    }
  }
}

/** Copy the regenerated barcode image to the clipboard (PNG). */
async function copyBarcodeImage(
  content: string,
  symbologyLabel: string,
  options: { width: number; margin: number; foregroundColor: string; backgroundColor: string },
): Promise<boolean> {
  try {
    const canvas = await renderBarcodeFull(content, symbologyLabel, options);
    const blob = await canvasToBlob(canvas, 'image/png');
    canvas.width = 0;
    canvas.height = 0;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

/** Copy SVG markup to clipboard */
async function copyBarcodeSvg(content: string, symbologyLabel: string, options: { foregroundColor?: string }): Promise<boolean> {
  try {
    const svg = await barcodeSvgString(content, symbologyLabel, options);
    return await safeCopyToClipboard(svg);
  } catch {
    return false;
  }
}

/** Copy base64 data URL to clipboard */
async function copyBarcodeBase64(content: string, symbologyLabel: string, options: BarcodeRenderOptions): Promise<boolean> {
  try {
    const dataUrl = await barcodeDataUrl(content, symbologyLabel, options);
    return await safeCopyToClipboard(dataUrl);
  } catch {
    return false;
  }
}

/** Copy HTML embed snippet to clipboard */
async function copyBarcodeEmbed(content: string, symbologyLabel: string, options: BarcodeRenderOptions): Promise<boolean> {
  try {
    const dataUrl = await barcodeDataUrl(content, symbologyLabel, { ...options, width: Math.min(options.width, 1024) });
    const html = `<img src="${dataUrl}" alt="Barcode" width="${Math.min(options.width, 1024)}" />`;
    return await safeCopyToClipboard(html);
  } catch {
    return false;
  }
}

// ─── Local Share button (shares the enhanced barcode PNG) ────────────────────

function BarcodeShareButton({ item, className }: { item: ConverterItem; className?: string }) {
  const handleShare = useCallback(async () => {
    if (!item.decodedContent) return;
    try {
      if (item.hqBlobKey && typeof navigator !== 'undefined' && 'canShare' in navigator) {
        const blob = blobCache.getBlob(item.hqBlobKey);
        if (blob) {
          const file = new File([blob], 'barcode.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Enhanced Barcode' });
            return;
          }
        }
      }
      if (typeof navigator !== 'undefined' && 'share' in navigator) {
        await navigator.share({ title: 'Enhanced Barcode', text: item.decodedContent });
        return;
      }
      const ok = await safeCopyToClipboard(item.decodedContent);
      if (ok) toast.success('Copied!', { description: 'Sharing not supported — barcode content copied instead' });
    } catch {
      // user cancelled the share sheet
    }
  }, [item.decodedContent, item.hqBlobKey]);

  return (
    <Button variant="outline" size="sm" onClick={handleShare} disabled={!item.decodedContent} className={className}>
      <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      <span className="hidden sm:inline">Share</span>
    </Button>
  );
}
import {
  Upload, Download, Zap, Shield, QrCode, Sparkles, Trash2, XCircle,
  Loader2, FileImage, FileCode, FileCode2, Code, AlertCircle,
  Image as ImageIcon, Globe, Eye, FileText, PenTool, Copy, Printer,
  Plus, CheckCircle2, ChevronDown, ZoomIn, MessageCircle, Archive,
  ChevronLeft, ChevronRight, X, Wrench, ArrowUpRight, Layers,
  History as HistoryIcon, Ruler, ScanLine, FileOutput, AlertTriangle,
  Square, Info, ImageOff, Eraser,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { safeCopyToClipboard } from '@/lib/clipboard';
import {
  calculateScanDistance,
  downloadSizeToVisualFraction,
  downloadSizeToVisualPercent,
  getSizeLabel,
  pxToMm,
  mmToPx,
  getPrintSizeCategory,
  recommendECC,
} from '@/lib/qr-visual-utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useScrollLock } from '@/lib/scroll';

// ─── Size Presets (same as QR Generator) ──────────────────────────────────────

const SIZE_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium \u2605' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '\uD83D\uDCB3' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '\uD83D\uDEAA' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '\uD83C\uDF96\uFE0F' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '\uD83C\uDFF7\uFE0F' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '\uD83D\uDCF1' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '\uD83D\uDCAC' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '\uD83D\uDCC4' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '\uD83D\uDC55' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '\uD83D\uDEAA' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '\uD83D\uDDBC\uFE0F' },
];

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: FileImage, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: ImageIcon, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-emerald-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: PenTool, desc: 'Pro', color: 'text-pink-500' },
];

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Med \u2605' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

const ENHANCEMENT_LEVELS: { value: EnhancementLevel; label: string; desc: string }[] = [
  { value: 'low', label: 'Low', desc: '2x' },
  { value: 'medium', label: 'Medium', desc: '3x' },
  { value: 'high', label: 'High', desc: '4x' },
  { value: 'ultra', label: 'Ultra', desc: '8x' },
];

const ENHANCEMENT_TYPES: { value: EnhancementType; label: string; icon: typeof Sparkles; desc: string }[] = [
  { value: 'sharpen', label: 'Sharpen', icon: ZoomIn, desc: 'Max res' },
  { value: 'upscale', label: 'Upscale', icon: ArrowUpRight, desc: 'Size+' },
  { value: 'repair', label: 'Repair', icon: Wrench, desc: 'High ECC' },
  { value: 'all', label: 'All', icon: Sparkles, desc: 'Full' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function pxToMmNum(px: number): number {
  return Math.round((px / 300) * 25.4);
}

// HONEST FEEDBACK (audit H-7): the shared util (src/lib/clipboard.ts) replaces
// the previous local safeCopyToClipboard whose execCommand fallback ignored
// the result — it returns true only when the copy actually succeeded.

// ─── Enterprise: Just-in-time preview image generation (Converter) ──────────────
// Mirrors usePreviewImages from BulkQRPreview.tsx but uses converter store settings.
// Generates QR preview images from decodedContent + current converter settings.
// When settings change (color, ECC, size, margin), ALL items' previews update instantly
// because the hook re-generates images based on the new settingsKey.

function useConverterPreviewImages(items: Array<{ id: string; decodedContent: string | null; decodedType?: string; status: string }>, maxImages: number = 50) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const contentVersionRef = useRef<Record<string, string>>({});
  const generatingRef = useRef<Set<string>>(new Set());
  const lastSettingsRef = useRef<string>('');

  // Read settings from converter store (reactive)
  const fg = useConverterStore((s) => s.foregroundColor);
  const bg = useConverterStore((s) => s.backgroundColor);
  const ecc = useConverterStore((s) => s.errorCorrection);
  const downloadSize = useConverterStore((s) => s.downloadSize);

  // Filter to done items with decoded content
  const itemsToPreview = items.filter(i => i.decodedContent && i.status === 'done').slice(0, maxImages);

  // Settings key for detecting changes
  // Use margin: 0 for preview generation, show quiet zone via CSS (QuietZoneWrapper)
  const settingsKey = `${ecc}|${fg}|${bg}|${downloadSize}|0`;

  // Preview width scales with downloadSize (same as BulkQRPreview)
  const previewWidth = useMemo(() => {
    const min = 256, max = 4096;
    const normalized = Math.max(0, Math.min(1, (downloadSize - min) / (max - min)));
    const curved = Math.pow(normalized, 0.6);
    return Math.round(256 + curved * (1024 - 256));
  }, [downloadSize]);

  // Content key for tracking changes
  const contentKey = itemsToPreview.map(i => `${i.id}:${(i.decodedContent || '').slice(0, 50)}`).join('|');

  useEffect(() => {
    let cancelled = false;
    const settingsChanged = lastSettingsRef.current !== '' && lastSettingsRef.current !== settingsKey;
    lastSettingsRef.current = settingsKey;
    generatingRef.current.clear();

    const currentContent = new Map<string, string>();
    for (const item of itemsToPreview) {
      currentContent.set(item.id, item.decodedContent!);
    }

    // Invalidate stale images
    const staleIds: string[] = [];
    for (const [itemId, prevContent] of Object.entries(contentVersionRef.current)) {
      const newContent = currentContent.get(itemId);
      if (newContent !== undefined && newContent !== prevContent) {
        staleIds.push(itemId);
      }
    }
    if (staleIds.length > 0 || settingsChanged) {
      setImageMap(prev => {
        const next = { ...prev };
        for (const id of staleIds) {
          delete next[id];
        }
        // When settings changed, we do NOT wipe all cached images. Instead,
        // generateMissing() below regenerates every row and overwrites each
        // old image one at a time. This keeps old images visible during
        // regeneration — no "flash to placeholder".
        return next;
      });
      for (const id of staleIds) {
        delete contentVersionRef.current[id];
      }
    }

    const generateMissing = async () => {
      for (const item of itemsToPreview) {
        if (cancelled) break;
        if (generatingRef.current.has(item.id)) continue;
        generatingRef.current.add(item.id);
        try {
          // margin: 0 — quiet zone shown via QuietZoneWrapper CSS instead
          const dataUrl = await barcodeDataUrl(item.decodedContent!, item.decodedType ?? 'Code 128', {
            width: previewWidth,
            foregroundColor: fg,
            backgroundColor: bg,
            errorCorrectionLevel: ecc,
          });
          if (!cancelled) {
            contentVersionRef.current[item.id] = item.decodedContent!;
            setImageMap(prev => ({ ...prev, [item.id]: dataUrl }));
          }
        } catch {
          // Skip failed generations
        } finally {
          generatingRef.current.delete(item.id);
        }
      }
    };

    generateMissing();
    return () => { cancelled = true; };
  }, [contentKey, settingsKey, previewWidth, ecc, fg, bg]);

  // Clean up stale entries
  useEffect(() => {
    const currentIds = new Set(itemsToPreview.map(i => i.id));
    const staleKeys = Object.keys(imageMap).filter(k => !currentIds.has(k));
    if (staleKeys.length > 0) {
      setImageMap(prev => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (currentIds.has(k)) next[k] = v;
        }
        return next;
      });
      for (const key of staleKeys) {
        delete contentVersionRef.current[key];
        generatingRef.current.delete(key);
      }
    }
  }, [contentKey]);

  const getImage = useCallback((id: string) => imageMap[id], [imageMap]);
  return { getImage, imageMap };
}

// ─── Quiet Zone Wrapper ────────────────────────────────────────────────────────
// Mirrors QuietZoneWrapper from BulkQRPreview.tsx.
// When qrMargin > 0, shows a visual indicator of the quiet zone area via CSS
// (tinted background + dashed border), with the QR rendered at margin:0 inside.
// This lets users clearly see how much area the quiet zone occupies.

function QuietZoneWrapper({
  children,
  qrMargin,
}: {
  children: React.ReactNode;
  qrMargin: number;
}) {
  // If margin is 0, no quiet zone to show — just render the QR directly
  if (qrMargin <= 0) return <>{children}</>;

  // Map qrMargin (0-5 modules) to a proportional padding percentage.
  // QR spec: quiet zone = 4 modules (standard). We scale proportionally.
  const paddingPercent = Math.min(15, qrMargin * 2.2 + 1);

  return (
    <div className="w-full aspect-square relative rounded-md sm:rounded-lg overflow-hidden">
      {/* Quiet zone background — light tint to show occupied area */}
      <div
        className="absolute inset-0 bg-slate-100 dark:bg-slate-800/40"
      />

      {/* QR content boundary — clean thin solid line */}
      <div
        className="absolute rounded-sm border border-slate-300/80 dark:border-slate-600/60 bg-white dark:bg-slate-900"
        style={{
          top: `${paddingPercent}%`,
          left: `${paddingPercent}%`,
          right: `${paddingPercent}%`,
          bottom: `${paddingPercent}%`,
        }}
      >
        {/* QR code content */}
        {children}
      </div>

      {/* Quiet zone label — bottom-right corner, compact on mobile */}
      <div className="absolute bottom-0.5 right-0.5 sm:bottom-1 sm:right-1 z-10">
        <div className="flex items-center gap-0.5 px-1 py-px sm:px-1.5 sm:py-0.5 rounded bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
          <Ruler className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-slate-400 dark:text-slate-500" />
          <span className="text-[6px] sm:text-[8px] font-bold text-slate-400 dark:text-slate-500 leading-none uppercase tracking-wide">
            QZ {qrMargin}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────

const UploadZone = memo(function UploadZone() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const isBulkProcessing = useConverterStore((s) => s.isBulkProcessing);

  const handleFiles = useCallback((files: File[]) => {
    if (isBulkProcessing) {
      toast.warning('Please wait for current batch to finish');
      return;
    }
    const oversize = files.find((f) => f.size > IMAGE_MAX_FILE_BYTES);
    if (oversize) {
      toast.error(`"${oversize.name}" is too large (over 50 MB). This limit keeps the browser tab safe from memory crashes — compress the image first.`);
      return;
    }
    processFilesForConversion(files);
  }, [isBulkProcessing]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleFiles([file]);
          return;
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handleFiles]);

  return (
    <div className="w-full flex flex-col items-center justify-center relative">
      {/* Same-to-same with the /barcode-scanner/ Upload tab box: identical
          rounded-xl dashed surface, identical circular icon tile (static
          bg-primary/10), identical idle/drag copy and classes, and identical
          effective height (26rem mobile / 20rem desktop — the scanner's zone
          is 30rem/24rem minus its ~4rem tab bar). Only the processing label
          stays enhancer-specific ("Enhancing barcodes…"). */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length > 0) handleFiles(files);
        }}
        onClick={() => !isBulkProcessing && fileInputRef.current?.click()}
        className={`h-[26rem] sm:h-[20rem] w-full flex flex-col items-center justify-center text-center cursor-pointer rounded-xl border-2 border-dashed p-4 transition-all ${
          isBulkProcessing ? 'pointer-events-none cursor-wait' : ''
        } ${
          dragActive
            ? 'border-primary bg-primary/10 scale-[1.01]'
            : 'border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10'
        }`}
        role="button"
        tabIndex={0}
        aria-label="Upload barcode images"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length > 0) handleFiles(files);
            e.target.value = '';
          }}
          className="hidden"
          aria-hidden="true"
        />
        <div className="mx-auto mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-primary/10">
          {isBulkProcessing ? (
            <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-full border-[2px] border-muted-foreground/15 border-t-primary animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-6 w-6 sm:h-7 sm:w-7 text-primary" aria-hidden="true" />
          )}
        </div>
        <p className="text-sm font-semibold text-foreground mb-1">
          {isBulkProcessing ? 'Enhancing barcodes…' : dragActive ? 'Drop barcode images here' : 'Drop barcode images or click to upload'}
        </p>
        <p className="text-[11px] text-muted-foreground max-w-xs">
          {isBulkProcessing ? 'Processing batch — this finishes automatically' : 'PNG · JPG · WebP · GIF · BMP · 500+ bulk upload supported'}
        </p>
      </div>
    </div>
  );
});

// ─── Zoom Modal ───────────────────────────────────────────────────────────────

const ZoomModal = memo(function ZoomModal({ dataUrl, onClose }: { dataUrl: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Lock scroll on the inner container while zoom modal is open
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();
  useEffect(() => {
    lockScroll();
    return () => unlockScroll();
  }, [lockScroll, unlockScroll]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.max(0.5, Math.min(10, z - e.deltaY * 0.001)));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging) return;
    setPan({
      x: dragStart.current.panX + (e.clientX - dragStart.current.x),
      y: dragStart.current.panY + (e.clientY - dragStart.current.y),
    });
  }, [dragging]);

  const handleMouseUp = useCallback(() => setDragging(false), []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
      onClick={onClose}
    >
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <span className="text-white/60 text-xs font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setZoom(1); setPan({ x: 0, y: 0 }); }} className="h-8 text-[11px] bg-white/10 border-white/20 text-white hover:bg-white/20">Reset</Button>
        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); onClose(); }} className="h-8 bg-white/10 border-white/20 text-white hover:bg-white/20"><X className="h-4 w-4" /></Button>
      </div>
      <div
        className="cursor-grab active:cursor-grabbing select-none"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <NextImage src={dataUrl} alt="Enhanced Barcode Zoom" width={512} height={512} className="max-w-none" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: 'center center', transition: dragging ? 'none' : 'transform 0.1s ease-out' }} draggable={false} />
      </div>
      <p className="absolute bottom-4 text-white/60 text-[10px]">Scroll to zoom · Drag to pan · ESC to close</p>
    </motion.div>
  );
});

// ─── Comparison Slider ────────────────────────────────────────────────────────

const ComparisonSlider = memo(function ComparisonSlider({ originalUrl, enhancedUrl }: { originalUrl: string; enhancedUrl: string }) {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    setPosition(Math.max(0, Math.min(100, (x / rect.width) * 100)));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => { setDragging(true); updatePosition(e.clientX); }, [updatePosition]);
  const handleMouseMove = useCallback((e: React.MouseEvent) => { if (dragging) updatePosition(e.clientX); }, [dragging, updatePosition]);
  const handleMouseUp = useCallback(() => setDragging(false), []);

  return (
    <div ref={containerRef} className="relative w-full aspect-square rounded-xl overflow-hidden cursor-col-resize select-none border border-white/20" onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
      onTouchStart={(e) => { setDragging(true); updatePosition(e.touches[0].clientX); }}
      onTouchMove={(e) => { if (dragging && e.touches.length === 1) updatePosition(e.touches[0].clientX); }}
      onTouchEnd={() => setDragging(false)}
    >
      <NextImage src={enhancedUrl} alt="Enhanced" width={512} height={512} className="absolute inset-0 w-full h-full object-contain p-1.5 sm:p-2.5" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        <NextImage src={originalUrl} alt="Original" width={512} height={512} className="w-full h-full object-contain p-1.5 sm:p-2.5" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
      </div>
      <div className="absolute top-0 bottom-0 w-0.5 bg-white/80 z-10 pointer-events-none" style={{ left: `${position}%` }} />
      <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center justify-center" style={{ left: `${position}%` }}>
        <div className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-full bg-white/90 shadow-lg flex items-center justify-center gap-0 border-2 border-white">
          <ChevronLeft className="h-3 w-3 text-gray-700 -mr-1" />
          <ChevronRight className="h-3 w-3 text-gray-700 -ml-1" />
        </div>
      </div>
      <div className="absolute top-2 left-2 bg-black/50 text-white/80 text-[8px] font-bold px-1.5 py-0.5 rounded z-10 pointer-events-none">BEFORE</div>
      <div className="absolute top-2 right-2 bg-primary/10 text-white text-[8px] font-bold px-1.5 py-0.5 rounded z-10 pointer-events-none">AFTER</div>
    </div>
  );
});

// ─── QR Showcase (Left Panel — gradient background) ──────────────────────────

const QRShowcase = memo(function QRShowcase({ item }: { item: ConverterItem }) {
  // Individual primitive selectors — avoids useShallow with object returns
  // which causes "getSnapshot should be cached" infinite loop error
  const outputFormat = useConverterStore((s) => s.outputFormat);
  const backgroundColor = useConverterStore((s) => s.backgroundColor);
  const downloadSize = useConverterStore((s) => s.downloadSize);
  const selectedItemId = useConverterStore((s) => s.selectedItemId);
  const setSelectedItemId = useConverterStore((s) => s.setSelectedItemId);
  const compareMode = useConverterStore((s) => s.compareMode);
  const errorCorrection = useConverterStore((s) => s.errorCorrection);
  const margin = useConverterStore((s) => s.margin);

  // Stable selectors — only primitive values
  const doneItemCount = useConverterStore((s) => s.items.reduce((acc, i) => i.status === 'done' ? acc + 1 : acc, 0));
  const hasMultiple = doneItemCount > 1;

  // Carousel state — mirrors Bulk QR's SingleQRCarousel pattern
  const carouselRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const [activeCarouselIdx, setActiveCarouselIdx] = useState(0);

  // Get done items for carousel (subscribe reactively so carousel re-renders when items change)
  const doneItems = useConverterStore(useShallow((s) => s.items.filter(i => i.status === 'done')));
  const carouselTotal = doneItems.length;

  // Just-in-time preview images — updates instantly when settings change
  const { getImage: getPreviewImage } = useConverterPreviewImages(doneItems);

  const isMobile = useIsMobile();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomDataUrl, setZoomDataUrl] = useState<string | null>(null);

  // Visual scaling — same as QR Generator
  const sizeInfo = useMemo(() => getSizeLabel(downloadSize), [downloadSize]);
  const visualPercent = useMemo(() => downloadSizeToVisualPercent(downloadSize), [downloadSize]);
  const mmSize = useMemo(() => pxToMm(downloadSize), [downloadSize]);
  const scanDist = useMemo(() => calculateScanDistance(downloadSize), [downloadSize]);
  const printCategory = useMemo(() => getPrintSizeCategory(mmSize), [mmSize]);

  const boxPercent = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);
    if (isMobile) {
      // Consistent with QRPreview.tsx / CustomizeQRPreview.tsx mobile mapping
      const mobileMin = 25;
      const mobileMax = 88;
      const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
      return mobileMin + t * (mobileMax - mobileMin);
    }
    return fraction * 100;
  }, [downloadSize, isMobile]);

  const [heightMaxPx, setHeightMaxPx] = useState(() => {
    if (typeof window === 'undefined') return 9999;
    return Math.max(100, window.innerHeight * 0.4 - 60);
  });

  // ── Mobile: dynamic maxWidth that scales with downloadSize ──
  // Mirrors QRPreview.tsx: scales proportionally so 2K/4K are visibly larger.
  const mobileMaxWidthPx = useMemo(() => {
    if (!isMobile) return 9999;
    const fraction = downloadSizeToVisualFraction(downloadSize);
    const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
    const ratio = 0.25 + t * (0.92 - 0.25);
    const scaledPx = Math.round(heightMaxPx * ratio);
    const vwCap = typeof window !== 'undefined' ? window.innerWidth * 0.92 : 9999;
    return Math.min(scaledPx, vwCap);
  }, [downloadSize, isMobile, heightMaxPx]);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMobile) return;
    let rafId = 0;
    let debounceTimer = 0;
    const measure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = containerRef.current;
        if (!el) return;
        const { height } = el.getBoundingClientRect();
        if (height > 0) {
          setHeightMaxPx((prev) => {
            const newMax = Math.floor(height * 0.95);
            return Math.abs(newMax - prev) > 2 ? newMax : prev;
          });
        }
      });
    };
    const debouncedMeasure = () => { clearTimeout(debounceTimer); debounceTimer = window.setTimeout(measure, 150); };
    let ro: ResizeObserver | null = null;
    const timer2 = requestAnimationFrame(() => {
      measure();
      const el = containerRef.current;
      if (el) { ro = new ResizeObserver(debouncedMeasure); ro.observe(el); }
    });
    return () => { cancelAnimationFrame(rafId); clearTimeout(debounceTimer); cancelAnimationFrame(timer2); if (ro) ro.disconnect(); };
  }, [isMobile]);

  // v17 TRUE-PRESERVE FIX: ALWAYS show the actual ORIGINAL uploaded QR in the
  // main preview — NEVER the enhanced/processed version. The originalDataUrl is a
  // JPEG thumbnail of the exact uploaded image (no B&W contrast forcing, no upscaling,
  // no color changes). This ensures the user always sees their original QR exactly
  // as they uploaded it. The enhanced version (previewDataUrl) is shown ONLY in:
  //   - Compare mode (as the "Enhanced" side of the slider)
  //   - Download (HQ blob from BlobCache)
  //   - Zoom (HQ blob from BlobCache)
  const displayImageUrl = item.originalDataUrl;

  const isValid = item.status === 'done' && item.decodedContent;

  // Handle zoom — need to materialize from BlobCache
  const handleZoom = useCallback(async () => {
    if (!item.hqBlobKey) return;
    const dataUrl = await blobCache.getDataUrl(item.hqBlobKey);
    if (dataUrl) {
      setZoomDataUrl(dataUrl);
      setZoomOpen(true);
    }
  }, [item.hqBlobKey]);

  // ── Carousel navigation (mirrors Bulk QR's SingleQRCarousel) ──
  const goToSlide = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(carouselTotal - 1, idx));
    setActiveCarouselIdx(clamped);
    // Update selectedItemId in store so SettingsPanel shows the right item
    const targetItem = doneItems[clamped];
    if (targetItem) setSelectedItemId(targetItem.id);
    if (carouselRef.current) {
      const child = carouselRef.current.children[clamped] as HTMLElement;
      if (child) {
        carouselRef.current.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
      }
    }
  }, [carouselTotal, doneItems, setSelectedItemId]);

  const goPrev = useCallback(() => goToSlide(activeCarouselIdx - 1), [activeCarouselIdx, goToSlide]);
  const goNext = useCallback(() => goToSlide(activeCarouselIdx + 1), [activeCarouselIdx, goToSlide]);

  // Sync active index from scroll position
  const handleCarouselScroll = useCallback(() => {
    if (!carouselRef.current) return;
    const container = carouselRef.current;
    const scrollLeft = container.scrollLeft;
    const childWidth = container.children[0]?.clientWidth || container.clientWidth;
    const newIdx = Math.round(scrollLeft / childWidth);
    if (newIdx !== activeCarouselIdx && newIdx >= 0 && newIdx < carouselTotal) {
      setActiveCarouselIdx(newIdx);
      const targetItem = doneItems[newIdx];
      if (targetItem) setSelectedItemId(targetItem.id);
    }
  }, [activeCarouselIdx, carouselTotal, doneItems, setSelectedItemId]);

  // Swipe support (mirrors Bulk QR — 40px threshold, touchAction: pan-y)
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    isDragging.current = true;
    startX.current = e.clientX;
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const diff = e.clientX - startX.current;
    if (Math.abs(diff) > 40) {
      if (diff < 0) goNext();
      else goPrev();
    }
  }, [goNext, goPrev]);

  // Keep activeCarouselIdx synced with selectedItemId when it changes externally (e.g. from settings panel)
  useEffect(() => {
    if (!hasMultiple) return;
    const idx = doneItems.findIndex(i => i.id === selectedItemId);
    if (idx >= 0 && idx !== activeCarouselIdx) {
      requestAnimationFrame(() => {
        setActiveCarouselIdx(idx);
        if (carouselRef.current) {
          const child = carouselRef.current.children[idx] as HTMLElement;
          if (child) carouselRef.current.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
        }
      });
    }
  }, [selectedItemId, hasMultiple, doneItems]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-0 sm:py-4" aria-label="Enhanced barcode showcase preview">
      {!isMobile && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
        </div>
      )}

      {/* Top badges */}
      <div className={`relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'}`}>
        <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><Zap className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />LIVE</Badge>
        {isValid ? (
          <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><CheckCircle2 className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />VALID</Badge>
        ) : item.status === 'error' ? (
          <Badge className={`bg-red-400/20 text-red-100 border-red-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><AlertTriangle className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />!!</Badge>
        ) : (
          <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><Loader2 className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'} animate-spin`} />{item.status === 'decoding' ? 'DECODING' : 'ENHANCING'}</Badge>
        )}
        <Badge className={`bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground border-primary/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><FileOutput className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />{outputFormat.toUpperCase()}</Badge>
        {hasMultiple && (
          <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}><Layers className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />{activeCarouselIdx + 1}/{carouselTotal}</Badge>
        )}
      </div>

      {/* QR Code Box — single item OR carousel slider */}
      <div ref={containerRef} className={`relative z-10 flex items-center justify-center w-full flex-1 min-h-0 ${isMobile ? 'px-3' : 'px-3 sm:px-6'}`}>
        <div className="relative flex items-center justify-center overflow-hidden" style={{
          width: `${boxPercent}%`,
          maxWidth: isMobile ? `${mobileMaxWidthPx}px` : '380px',
          maxHeight: isMobile ? `${mobileMaxWidthPx}px` : undefined,
          aspectRatio: '1',
          transition: 'width 120ms ease-out, max-width 120ms ease-out, max-height 120ms ease-out',
        }}>
          <div className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200" style={{
            border: '2px dashed rgba(255,255,255,0.22)',
            backgroundColor: outputFormat === 'png-transparent'
              ? 'repeating-conic-gradient(rgba(255,255,255,0.06) 0% 25%, transparent 0% 50%) 50% / 16px 16px'
              : 'rgba(255,255,255,0.04)',
          }} />

          {/* Carousel mode: multiple items with swipe + arrows — mirrors Bulk QR's SingleQRCarousel fillParent mode */}
          {hasMultiple ? (
            <>
              {/* Left arrow */}
              {activeCarouselIdx > 0 && (
                <button
                  onClick={goPrev}
                  className="absolute left-0 z-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-8 w-8 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 active:scale-90 transition-all shadow-md"
                  aria-label="Previous QR"
                >
                  <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                </button>
              )}

              {/* Scroll container — all items in horizontal flex */}
              <div
                className="absolute inset-0 overflow-hidden"
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                style={{ touchAction: 'pan-y' }}
              >
                <div className="flex h-full" style={{ width: `${carouselTotal * 100}%` }}>
                  {doneItems.map((carouselItem, idx) => {
                    // v17 TRUE-PRESERVE: Carousel ALWAYS shows actual original image (never enhanced)
                    const src = carouselItem.originalDataUrl || carouselItem.previewDataUrl;
                    return (
                      <div
                        key={carouselItem.id}
                        className="flex-shrink-0 flex items-center justify-center h-full"
                        style={{ width: `${100 / carouselTotal}%` }}
                      >
                        <div
                          className="w-full h-full overflow-hidden cursor-pointer hover:opacity-95 transition-opacity"
                          onClick={() => { setSelectedItemId(carouselItem.id); }}
                          role="button"
                          tabIndex={0}
                          aria-label={`QR Code ${idx + 1} of ${carouselTotal}`}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedItemId(carouselItem.id); } }}
                        >
                          <QuietZoneWrapper qrMargin={margin}>
                            {src ? (
                              <NextImage src={src} alt={`Enhanced QR ${idx + 1}`} width={512} height={512} className="w-full h-full object-contain p-0.5 sm:p-1" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <QrCode className="h-12 w-12 text-muted-foreground/20" />
                              </div>
                            )}
                          </QuietZoneWrapper>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right arrow */}
              {activeCarouselIdx < carouselTotal - 1 && (
                <button
                  onClick={goNext}
                  className="absolute right-0 z-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-8 w-8 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 active:scale-90 transition-all shadow-md"
                  aria-label="Next QR"
                >
                  <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
                </button>
              )}
            </>
          ) : (
            /* Single item mode — with QuietZoneWrapper */
            <>
              {compareMode && item.status === 'done' && item.previewDataUrl && item.originalDataUrl ? (
                <div className="relative w-[88%] h-[88%]">
                  <ComparisonSlider originalUrl={item.originalDataUrl} enhancedUrl={item.previewDataUrl} />
                </div>
              ) : (
                <div className="relative flex items-center justify-center" style={{ width: '88%', height: '88%', transition: 'width 120ms ease-out, height 120ms ease-out' }}>
                  {item.status === 'done' && displayImageUrl && !isMobile && (
                    <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
                  )}
                  <div className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20" style={{ backgroundColor: outputFormat === 'png-transparent' ? 'transparent' : backgroundColor }}>
                    <QuietZoneWrapper qrMargin={margin}>
                      {displayImageUrl ? (
                        <NextImage key={item.id} src={displayImageUrl} alt="Original QR code" width={512} height={512} className="w-full h-full object-contain p-0.5 sm:p-1" style={{ imageRendering: 'crisp-edges', opacity: item.status === 'decoding' ? 0.5 : item.status === 'converting' ? 0.7 : 1, transition: 'opacity 200ms ease-out' }} draggable={false} />
                      ) : item.status === 'error' ? (
                        <div className="w-full h-full flex items-center justify-center gap-2"><AlertCircle className="h-8 w-8 text-red-300" /><span className="text-xs text-red-300">Failed</span></div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <QrCode className="h-12 w-12 text-muted-foreground/20" />
                        </div>
                      )}
                    </QuietZoneWrapper>
                    {(item.status === 'decoding' || item.status === 'converting') && displayImageUrl && (
                      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                        <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5">
                          <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                          <span className="text-[10px] font-medium text-white/90">{item.status === 'decoding' ? 'Decoding' : 'Enhancing'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {item.status === 'done' && displayImageUrl && (
                    <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 flex items-center gap-0.5 sm:gap-1 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-1 sm:px-2 py-0 sm:py-1 shadow-lg z-10">
                      <span className="text-[9px] sm:text-[10px] font-bold text-primary dark:text-foreground tabular-nums">{sizeInfo.label}</span>
                      <span className="text-[7px] sm:text-[8px] text-muted-foreground tabular-nums hidden sm:inline">{downloadSize}px</span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1 py-0' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
            <span className={`${isMobile ? 'text-[8px]' : 'text-[10px]'}`}>{printCategory.emoji}</span>
            <span className={`${isMobile ? 'text-[6px]' : 'text-[8px]'} font-semibold text-white/75`}>{printCategory.label}</span>
          </div>

          {item.status === 'done' && displayImageUrl && !hasMultiple && (
            <button onClick={handleZoom} className="absolute top-2 right-2 z-20 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-10 w-10 sm:h-7 sm:w-7 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/30 active:scale-90 transition-all" aria-label="Zoom in">
              <ZoomIn className="h-3.5 w-3.5 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Dot indicators (carousel mode only) */}
      {hasMultiple && carouselTotal > 1 && (
        <div className={`relative z-10 flex items-center justify-center gap-1 sm:gap-2 ${isMobile ? 'mt-0.5' : 'mt-2 sm:mt-3'}`}>
          <div className="flex items-center gap-0.5 sm:gap-1">
            {doneItems.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToSlide(idx)}
                className={`h-1 sm:h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeCarouselIdx
                    ? 'w-4 sm:w-5 bg-primary'
                    : 'w-1 sm:w-1.5 bg-muted-foreground/20 hover:bg-muted-foreground/40'
                }`}
                aria-label={`Go to QR ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Bottom info strip (desktop only — shows info for current item) */}
      {item.status === 'done' && !isMobile && (
        <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3">
          <div className="w-full max-w-[280px] sm:max-w-[300px]">
            <div className="flex items-center justify-between mb-0.5 sm:mb-1">
              <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-0.5 sm:gap-1"><Ruler className="h-2.5 w-2.5 sm:h-3 sm:w-3" />{sizeInfo.desc}</span>
              <span className="text-[10px] text-white/50 tabular-nums">{downloadSize}&times;{downloadSize}px &middot; {mmSize}&times;{mmSize}mm</span>
            </div>
            <div className="h-1 sm:h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40" style={{ width: `${Math.max(5, visualPercent)}%`, transition: 'width 120ms ease-out' }} />
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 text-[10px] text-white/50 flex-wrap">
            <span className="flex items-center gap-0.5"><QrCode className="h-2.5 w-2.5 text-white/40" />Enhanced</span>
            <span className="text-white/50">|</span>
            <span className="flex items-center gap-0.5"><ScanLine className="h-2.5 w-2.5 text-white/40" />{scanDist}</span>
            <span className="text-white/50">|</span>
            <span>{item.moduleCount ? `${item.moduleCount}&times;${item.moduleCount}` : 'Barcode'}</span>
            <span className="text-white/50">|</span>
            <span>ECC {errorCorrection}</span>
            <span className="text-white/50">|</span>
            <span className="uppercase font-medium">{outputFormat}</span>
          </div>
          <div className="flex items-center gap-0.5 sm:gap-1">
            <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
            <span className="text-[9px] text-white/60">100% browser-based &middot; Zero server processing</span>
          </div>
        </div>
      )}

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomOpen && zoomDataUrl && (
          <ZoomModal dataUrl={zoomDataUrl} onClose={() => { setZoomOpen(false); setZoomDataUrl(null); }} />
        )}
      </AnimatePresence>
    </div>
  );
});

// ─── Error Item ───────────────────────────────────────────────────────────────

const ErrorItem = memo(function ErrorItem({ item }: { item: ConverterItem }) {
  const removeItem = useConverterStore((s) => s.removeItem);

  const handleRemove = useCallback(() => {
    removeItem(item.id);
  }, [removeItem, item.id]);

  return (
    <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
      <div className="flex items-center gap-2 mb-2">
        <XCircle className="h-4 w-4 text-red-500" />
        <span className="text-xs font-semibold text-red-600 dark:text-red-400">Barcode Decode Failed</span>
        <div className="flex-1" />
        <button onClick={handleRemove} className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-10 w-10 sm:h-6 sm:w-6 rounded flex items-center justify-center text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors" aria-label="Remove failed item"><Trash2 className="h-4 w-4 sm:h-3 sm:w-3" /></button>
      </div>
      <p className="text-[10px] text-red-600 dark:text-red-400 mb-2">{item.error || 'No QR code found in this image.'}</p>
      <p className="text-[9px] text-muted-foreground">File: {item.fileName}</p>
    </div>
  );
});

// ─── Add More Bar ─────────────────────────────────────────────────────────────

const AddMoreBar = memo(function AddMoreBar() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const clearItems = useConverterStore((s) => s.clearItems);
  const isBulkProcessing = useConverterStore((s) => s.isBulkProcessing);
  // Stable primitive selectors — avoid creating new arrays/objects
  const doneCount = useConverterStore((s) => s.items.reduce((acc, i) => i.status === 'done' ? acc + 1 : acc, 0));
  const totalCount = useConverterStore((s) => s.items.length);
  const compareMode = useConverterStore((s) => s.compareMode);
  const setCompareMode = useConverterStore((s) => s.setCompareMode);

  // Check if current selected item can compare (returns boolean primitive — stable)
  const canCompare = useConverterStore((s) => {
    const item = s.items.find(i => i.id === s.selectedItemId);
    return !!item && item.status === 'done' && !!item.previewDataUrl && !!item.originalDataUrl;
  });

  const handleAdd = useCallback((files: File[]) => {
    if (isBulkProcessing) {
      toast.warning('Please wait for current processing to finish');
      return;
    }
    processFilesForConversion(files);
  }, [isBulkProcessing]);

  return (
    <div className="shrink-0 flex items-center gap-2">
      {totalCount > 1 && (
        <Badge variant="outline" className="text-[9px] gap-0.5 px-1.5 py-0 shrink-0 h-9">
          <Layers className="h-2.5 w-2.5" />{doneCount}/{totalCount}
        </Badge>
      )}
      <div className={`flex-1 h-9 rounded-lg border border-dashed border-border/30 bg-muted/5 flex items-center justify-center cursor-pointer hover:border-primary/40/40 hover:bg-muted/10 transition-all gap-1.5 ${isBulkProcessing ? 'pointer-events-none opacity-50' : ''}`}
        onClick={() => { if (!isBulkProcessing) fileInputRef.current?.click(); }}>
        <Plus className="h-3 w-3 text-muted-foreground" />
        <span className="text-[10px] font-semibold text-muted-foreground">Add more</span>
        <input ref={fileInputRef} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.bmp" multiple className="hidden" onChange={(e) => { const files = Array.from(e.target.files ?? []); if (files.length > 0) handleAdd(files); e.target.value = ''; }} />
      </div>
      {canCompare && (
        <label className="flex items-center gap-1 cursor-pointer shrink-0 h-9 px-1.5 rounded-lg hover:bg-muted/40 transition-colors">
          <Switch checked={compareMode} onCheckedChange={setCompareMode} className="scale-[0.7]" />
          <span className="text-[10px] font-medium text-muted-foreground">Compare</span>
        </label>
      )}
      <Button variant="ghost" size="sm" onClick={clearItems} disabled={isBulkProcessing} className="h-9 gap-1 text-[10px] text-muted-foreground hover:text-destructive shrink-0">
        <Trash2 className="h-3 w-3" />Clear
      </Button>
    </div>
  );
});

// ─── Bulk Progress Overlay ────────────────────────────────────────────────────

const BulkProgressOverlay = memo(function BulkProgressOverlay() {
  const isBulkProcessing = useConverterStore((s) => s.isBulkProcessing);
  const bulkProgress = useConverterStore((s) => s.bulkProgress);
  const bulkCurrentFile = useConverterStore((s) => s.bulkCurrentFile);
  const bulkTotalFiles = useConverterStore((s) => s.bulkTotalFiles);
  const currentChunk = useConverterStore((s) => s.currentChunk);
  const totalChunks = useConverterStore((s) => s.totalChunks);

  const handleCancel = useCallback(() => {
    cancelBulkProcessing();
  }, []);

  if (!isBulkProcessing) return null;

  return (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md">
      <div className="bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-xl p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-md">
            <Loader2 className="h-4 w-4 text-white animate-spin" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-foreground">Bulk Enhancement</p>
            <p className="text-[10px] text-muted-foreground">Enhancing image {bulkCurrentFile}/{bulkTotalFiles}...</p>
          </div>
          <span className="text-xs font-bold text-primary dark:text-foreground tabular-nums">{bulkProgress}%</span>
          <Button variant="ghost" size="sm" onClick={handleCancel} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0">
            <Square className="h-3 w-3" />
          </Button>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to" initial={{ width: 0 }} animate={{ width: `${bulkProgress}%` }} transition={{ duration: 0.3 }} />
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-[9px] text-muted-foreground">Chunk {currentChunk}/{totalChunks}</span>
          <span className="text-[9px] text-muted-foreground">Press square to cancel</span>
        </div>
        <div className="flex items-center gap-0.5 mt-2">
          {Array.from({ length: Math.min(totalChunks, 20) }, (_, i) => (
            <div key={i} className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${i < currentChunk - 1 ? 'bg-emerald-400' : i === currentChunk - 1 ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
          ))}
        </div>
      </div>
    </motion.div>
  );
});



// ─── Settings Panel (Right side — all controls) ──────────────────────────────

const SettingsPanel = memo(function SettingsPanel({ item }: { item: ConverterItem }) {
  // Individual selectors — avoids useShallow object instability
  const outputFormat = useConverterStore((s) => s.outputFormat);
  const setOutputFormat = useConverterStore((s) => s.setOutputFormat);
  const errorCorrection = useConverterStore((s) => s.errorCorrection);
  const setErrorCorrection = useConverterStore((s) => s.setErrorCorrection);
  const downloadSize = useConverterStore((s) => s.downloadSize);
  const setDownloadSize = useConverterStore((s) => s.setDownloadSize);
  const foregroundColor = useConverterStore((s) => s.foregroundColor);
  const setForegroundColor = useConverterStore((s) => s.setForegroundColor);
  const backgroundColor = useConverterStore((s) => s.backgroundColor);
  const setBackgroundColor = useConverterStore((s) => s.setBackgroundColor);
  const margin = useConverterStore((s) => s.margin);
  const filename = useConverterStore((s) => s.filename);
  const setFilename = useConverterStore((s) => s.setFilename);
  const includeDate = useConverterStore((s) => s.includeDate);
  const setIncludeDate = useConverterStore((s) => s.setIncludeDate);
  const clearItems = useConverterStore((s) => s.clearItems);
  const enhancementLevel = useConverterStore((s) => s.enhancementLevel);
  const setEnhancementLevel = useConverterStore((s) => s.setEnhancementLevel);
  const enhancementType = useConverterStore((s) => s.enhancementType);
  const setEnhancementType = useConverterStore((s) => s.setEnhancementType);
  const enhanceHistory = useConverterStore((s) => s.enhanceHistory);
  const updateItem = useConverterStore((s) => s.updateItem);
  // Stable primitive selectors — no useShallow needed for primitives
  const doneItemsCount = useConverterStore((s) => s.items.reduce((acc, i) => i.status === 'done' ? acc + 1 : acc, 0));
  const totalItemsCount = useConverterStore((s) => s.items.length);
  const isBulkProcessing = useConverterStore((s) => s.isBulkProcessing);

  const [downloading, setDownloading] = useState(false);
  const [batchDownloading, setBatchDownloading] = useState(false);

  // Copy mode — local state for cycling between copy formats
  const [copyMode, setCopyMode] = useState<'image' | 'raw' | 'svg' | 'base64' | 'embed'>('image');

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

  const mmDisplay = useMemo(() => pxToMm(downloadSize), [downloadSize]);
  const info = FORMAT_INFO[outputFormat];
  const emoji = useMemo(() => getTypeEmoji(item.decodedType), [item.decodedType]);

  // Download handler — v14: uses BlobCache for preserve mode (zero-change)
  const handleDownload = useCallback(async () => {
    if (!item.decodedContent) return;
    setDownloading(true);
    const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
    const finalFilename = sanitizeFilename(filename + dateSuffix);
    try {
      // v21 FIX: NEVER regenerate from decodedContent — this produces a DIFFERENT QR.
      // Instead, always use the enhanced original blob. If the enhanced blob was GC'd,
      // re-enhance the original on-the-fly using reEnhanceOriginal().
      const isRepairMode = useConverterStore.getState().enhancementType === 'repair';
      const isRasterFormat = ['png', 'jpg', 'webp', 'png-transparent'].includes(outputFormat);

      if (!isRepairMode && isRasterFormat) {
        // Try to get the enhanced blob from cache
        let hqBlob = item.hqBlobKey ? blobCache.getBlob(item.hqBlobKey) : null;

        // v21: If enhanced blob is GC'd, re-enhance the original on-the-fly
        // (NEVER regenerate from content — that produces a different QR)
        if (!hqBlob) {
          console.log("[Download] Enhanced blob GC'd, re-enhancing original...");
          hqBlob = await reEnhanceOriginal(item.id);
        }

        if (hqBlob) {
          const ext = outputFormat === 'png-transparent' ? 'png' : outputFormat;
          // v23 AUDIT FIX: convert to the selected format (JPG/WebP) — the
          // engine stores PNG; shipping PNG bytes as .jpg broke file accuracy.
          const outBlob = await ensureFormatBlob(hqBlob, outputFormat);
          const url = URL.createObjectURL(outBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${finalFilename}.${ext}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success(`Downloaded ${info.label} (${mmDisplay}) — enhanced`);
          setDownloading(false);
          return;
        }
        // If reEnhanceOriginal also failed (original blob gone), fall through to last resort
        console.warn('[Download] reEnhanceOriginal failed, falling back to regeneration');
      }

      // Last resort fallback: regenerate from decodedContent
      // (only for repair mode, vector formats, or when original blob is unavailable)
      await downloadInFormat(outputFormat, item.decodedContent, item.decodedType, {
        errorCorrectionLevel: errorCorrection, margin,
        foregroundColor, backgroundColor, filename: finalFilename, size: downloadSize,
      });
      toast.success(`Downloaded ${info.label} (${mmDisplay})`);
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Unknown error' });
    }
    setDownloading(false);
  }, [item.decodedContent, item.hqBlobKey, item.id, outputFormat, errorCorrection, margin, foregroundColor, backgroundColor, filename, includeDate, downloadSize, info.label, mmDisplay]);

  // Download All — handles all 7 output formats
  const handleDownloadAll = useCallback(async () => {
    const JSZip = await getJSZip();
    const allItems = useConverterStore.getState().items;
    const doneItems = allItems.filter((i: ConverterItem) => i.status === 'done' && i.decodedContent);
    if (doneItems.length === 0) return;

    setBatchDownloading(true);
    toast.info('Generating batch file...');

    try {
      const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
      const format = outputFormat;
      const ext = info.extension;
      let skippedCount = 0;

      if (format === 'pdf') {
        // ── Multi-page PDF ──
        const { default: jsPDF } = await import('jspdf');
        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        doc.setProperties({
          title: 'QREndless - Batch Barcodes',
          subject: 'Batch Generated Barcodes',
          author: 'QREndless',
          creator: 'QREndless',
        });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const marginH = 20;
        const marginTop = 20;
        const marginBottom = 25;
        const maxQRSize = Math.min(pageWidth - marginH * 2, pageHeight - marginTop - marginBottom);
        const qrSizeMM = Math.min(80, maxQRSize);
        const paddingMM = qrSizeMM < 50 ? 5 : 2;
        const totalSizeMM = qrSizeMM + paddingMM * 2;

        for (let idx = 0; idx < doneItems.length; idx++) {
          const di = doneItems[idx];
          try {
            if (idx > 0) doc.addPage();

            // Draw white background behind QR with padding
            const totalX = (pageWidth - totalSizeMM) / 2;
            const totalY = (pageHeight - totalSizeMM) / 2 - 5;
            doc.setFillColor(255, 255, 255);
            doc.rect(totalX, totalY, totalSizeMM, totalSizeMM, 'F');

            // Generate barcode image for embedding
            const renderWidth = Math.max(1024, Math.round(qrSizeMM * 300 / 25.4));
            const dataUrl = await barcodeDataUrl(di.decodedContent ?? '', di.decodedType, {
              width: renderWidth,
              margin,
              foregroundColor,
              backgroundColor,
              errorCorrectionLevel: errorCorrection,
            });
            // v23 AUDIT FIX: preserve the symbol's real aspect ratio inside the
            // white square — 1D barcodes (≈2:1) were stretched to fill a square.
            let drawWm = qrSizeMM;
            let drawHm = qrSizeMM;
            try {
              const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
              const imgAspect = bitmap.height / bitmap.width;
              bitmap.close();
              if (imgAspect >= 1) {
                drawHm = qrSizeMM;
                drawWm = qrSizeMM / imgAspect;
              } else {
                drawWm = qrSizeMM;
                drawHm = qrSizeMM * imgAspect;
              }
            } catch { /* keep square on decode failure */ }
            doc.addImage(dataUrl, 'PNG', totalX + paddingMM + (qrSizeMM - drawWm) / 2, totalY + paddingMM + (qrSizeMM - drawHm) / 2, drawWm, drawHm);

            // Footer
            const footerText = `Barcode ${idx + 1}/${doneItems.length} — ${di.fileName} | QREndless | ${new Date().toLocaleString()}`;
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });
          } catch (error) {
            console.warn('[BarcodeQualityConverterApp] PDF page generation failed:', error);
            skippedCount++;
            // Remove the failed page if it was just added
            if (idx > 0) {
              doc.deletePage(doc.getNumberOfPages());
            } else if (doneItems.length > 1) {
              // Can't delete first page, but will be overwritten by next addPage
            }
          }
        }
        doc.save('qrendlesspro-enhanced-batch.pdf');
        toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as PDF`);

      } else if (format === 'svg') {
        // ── SVG ZIP ──
        const zip = new JSZip();
        for (const di of doneItems) {
          try {
            const svgStr = await barcodeSvgString(di.decodedContent ?? '', di.decodedType, {
              foregroundColor,
              errorCorrectionLevel: errorCorrection,
            });
            const fname = sanitizeFilename(filename + dateSuffix + '-' + di.fileName.replace(/\.[^.]+$/, ''));
            zip.file(`${fname}${ext}`, svgStr);
          } catch (error) {
            console.warn('[QualityConverterApp] SVG generation failed:', error);
            skippedCount++;
          }
        }
        const content = await zip.generateAsync({ type: 'blob' }) as Blob;
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'qrendlesspro-enhanced-batch.zip';
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as ZIP`);

      } else if (format === 'eps') {
        // ── EPS ZIP ──
        const zip = new JSZip();
        const sizeMM = Math.max(10, Math.round((downloadSize / 300) * 25.4));
        for (const di of doneItems) {
          try {
            const epsStr = await barcodeEpsString(di.decodedContent ?? '', di.decodedType, {
              foregroundColor,
              backgroundColor,
              sizeMM,
            });
            const fname = sanitizeFilename(filename + dateSuffix + '-' + di.fileName.replace(/\.[^.]+$/, ''));
            zip.file(`${fname}${ext}`, epsStr);
          } catch (error) {
            console.warn('[QualityConverterApp] EPS generation failed:', error);
            skippedCount++;
          }
        }
        const content = await zip.generateAsync({ type: 'blob' }) as Blob;
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'qrendlesspro-enhanced-batch.zip';
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as ZIP`);

      } else {
        // ── Raster formats (PNG / JPG / WebP / Transparent PNG) — ZIP from BlobCache ──
        // v21: If enhanced blob is GC'd, re-enhance the original on-the-fly
        const zip = new JSZip();
        for (const di of doneItems) {
          let blob = di.hqBlobKey ? blobCache.getBlob(di.hqBlobKey) as Blob : null;
          // v21: Re-enhance if blob was GC'd
          if (!blob) {
            console.log(`[Download All] Re-enhancing item ${di.id} (blob was GC'd)`);
            blob = await reEnhanceOriginal(di.id);
          }
          if (blob) {
            const fname = sanitizeFilename(filename + dateSuffix + '-' + di.fileName.replace(/\.[^.]+$/, ''));
            // v23 AUDIT FIX: convert to the selected format — see ensureFormatBlob.
            zip.file(`${fname}${ext}`, await ensureFormatBlob(blob, format));
          } else {
            skippedCount++;
          }
        }
        const content = await zip.generateAsync({ type: 'blob' }) as Blob;
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'qrendlesspro-enhanced-batch.zip';
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as ZIP`);
      }

      // Show warning if any items were skipped
      if (skippedCount > 0) {
        toast.warning(`Skipped ${skippedCount} barcode${skippedCount > 1 ? 's' : ''} (data unavailable)`);
      }
    } catch (err) {
      toast.error('Batch download failed', { description: err instanceof Error ? err.message : 'Unknown error' });
    }
    setBatchDownloading(false);
  }, [outputFormat, info.extension, filename, includeDate, errorCorrection, margin, foregroundColor, backgroundColor, downloadSize]);

  // Download Both
  const handleDownloadBoth = useCallback(async () => {
    const JSZip = await getJSZip();
    if (!item.originalDataUrl) return;
    setDownloading(true);
    try {
      const zip = new JSZip();
      const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
      const fname = sanitizeFilename(filename + dateSuffix);

      // v21: Try enhanced blob from cache, or re-enhance on-the-fly
      let hqBlob = item.hqBlobKey ? blobCache.getBlob(item.hqBlobKey) as Blob | null : null;
      if (!hqBlob) {
        console.log("[Download Both] Enhanced blob GC'd, re-enhancing...");
        hqBlob = await reEnhanceOriginal(item.id);
      }
      if (hqBlob) zip.file(`enhanced/${fname}${info.extension}`, await ensureFormatBlob(hqBlob, outputFormat));

      const origRes = await fetch(item.originalDataUrl);
      const origBlob = await origRes.blob();
      zip.file(`original/${fname}-original.png`, origBlob);

      const content = await zip.generateAsync({ type: 'blob' } as Record<string, unknown>) as Blob;
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fname}-both.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded original + enhanced');
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Unknown error' });
    }
    setDownloading(false);
  }, [item.hqBlobKey, item.id, item.originalDataUrl, filename, includeDate, info.extension]);

  // Copy handler
  const handleCopy = useCallback(async () => {
    if (!item.decodedContent) return;
    try {
      const opts = { width: 1024, margin, foregroundColor, backgroundColor, errorCorrectionLevel: errorCorrection };
      let success = false;
      let description = '';
      switch (copyMode) {
        case 'image': success = await copyBarcodeImage(item.decodedContent, item.decodedType, opts); description = 'Barcode image copied'; break;
        case 'raw': success = await copyRawData(item.decodedContent); description = 'Barcode data copied'; break;
        case 'svg': success = await copyBarcodeSvg(item.decodedContent, item.decodedType, { foregroundColor, errorCorrectionLevel: errorCorrection }); description = 'SVG code copied'; break;
        case 'base64': success = await copyBarcodeBase64(item.decodedContent, item.decodedType, opts); description = 'Base64 string copied'; break;
        case 'embed': success = await copyBarcodeEmbed(item.decodedContent, item.decodedType, opts); description = 'HTML embed code copied'; break;
      }
      if (success) { toast.success('Copied to clipboard!', { description }); }
      else {
        const ok = await safeCopyToClipboard(item.decodedContent);
        if (ok) toast.success('Copied!', { description: 'Barcode content copied (text mode)' });
        else toast.error('Copy failed', { description: 'Please check clipboard permissions' });
      }
    } catch (error) { console.warn('[BarcodeQualityConverterApp] copy failed:', error); toast.error('Copy failed'); }
  }, [item.decodedContent, copyMode, errorCorrection, foregroundColor, backgroundColor, margin]);

  // WhatsApp share
  const handleWhatsAppShare = useCallback(() => {
    if (!item.decodedContent) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(item.decodedContent)}`, '_blank');
  }, [item.decodedContent]);

  // Print handler
  const handlePrint = useCallback(async () => {
    if (!item.decodedContent) return;
    // v21: Try enhanced blob, re-enhance if GC'd
    let hqDataUrl: string | null = item.hqBlobKey ? await blobCache.getDataUrl(item.hqBlobKey) : null;
    if (!hqDataUrl) {
      console.log("[Print] Enhanced blob GC'd, re-enhancing...");
      const blob = await reEnhanceOriginal(item.id);
      if (blob) {
        hqDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      }
    }
    if (hqDataUrl) {
      printQRUtil(hqDataUrl, item.hqSvgString ?? undefined, pxToMmNum(downloadSize));
    }
  }, [item.hqBlobKey, item.id, item.hqSvgString, item.decodedContent, downloadSize]);

  // Copy mode cycle
  const handleCycleCopyMode = useCallback(() => {
    const modes: typeof copyMode[] = ['image', 'raw', 'svg', 'base64', 'embed'];
    const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
    setCopyMode(modes[nextIdx]);
    toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
  }, [copyMode]);

  // Content edit handler
  const handleContentEdit = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    updateItem(item.id, {
      decodedContent: newContent,
    });
  }, [updateItem, item.id]);

  return (
    <div className="flex flex-col gap-2.5 sm:gap-4 max-w-2xl mx-auto w-full">
      {/* Premium Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">Barcode Ready</h2>
            <p className="text-[10px] text-muted-foreground truncate">{emoji} {item.decodedType} · ECC {errorCorrection}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {totalItemsCount > 1 && (
            <Badge variant="outline" className="text-[9px] gap-1 px-1.5 py-0.5"><Layers className="h-2.5 w-2.5" />{doneItemsCount}/{totalItemsCount}</Badge>
          )}
          <Button variant="ghost" size="sm" onClick={clearItems} disabled={isBulkProcessing} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      </motion.div>

      {/* Batch Progress */}
      {totalItemsCount > 1 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-primary dark:text-foreground">Batch Mode</span>
            <span className="text-[10px] text-muted-foreground tabular-nums">{doneItemsCount}/{totalItemsCount} Enhanced</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to" initial={{ width: 0 }} animate={{ width: `${(doneItemsCount / totalItemsCount) * 100}%` }} transition={{ duration: 0.3 }} />
          </div>
        </div>
      )}

      {/* Edit Content */}
      <div>
        <details open className="group">
          <summary className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors flex items-center gap-1 min-h-[36px] select-none list-none">
            <PenTool className="h-3 w-3" />Edit Content<ChevronDown className="h-3 w-3 ml-auto transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-1.5 space-y-2">
            <textarea value={item.decodedContent || ''} onChange={handleContentEdit} className="w-full h-20 rounded-lg border border-border/50 bg-background px-3 py-2 text-[12px] font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" placeholder="Barcode content..." disabled={isBulkProcessing} />
            <p className="text-[9px] text-muted-foreground">{emoji} {item.decodedType} · Edit content to regenerate the barcode in real-time</p>
          </div>
        </details>
      </div>

      {/* Size Section */}
      <div>
        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {SIZE_PRESETS.map((preset) => {
            const isActive = downloadSize === preset.value;
            return (
              <button key={preset.value} type="button" aria-pressed={isActive} onClick={() => setDownloadSize(preset.value)} disabled={isBulkProcessing}
                className={`flex flex-col items-center justify-center py-2 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                <span className={`text-[12px] sm:text-[13px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{preset.label}</span>
                <span className={`text-[8px] leading-tight tabular-nums ${isActive ? 'text-primary dark:text-foreground' : 'text-muted-foreground'}`}>{preset.value}px</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1.5 flex-1">
            <Input type="number" value={sizeInput} onChange={(e) => { const raw = e.target.value; setSizeInput(raw); if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current); const parsed = parseInt(raw, 10); if (!isNaN(parsed) && parsed >= 0 && parsed <= 4096) { setDownloadSize(parsed); } }} onBlur={() => { if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current); commitSize(sizeInput); }} min={0} max={4096} className="h-7 text-[11px] tabular-nums w-[80px] sm:w-[90px] font-bold text-primary dark:text-foreground" aria-label="Custom size in pixels" disabled={isBulkProcessing} />
            <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">px</span>
            <span className="text-[9px] text-muted-foreground/60 tabular-nums shrink-0">({Math.round((downloadSize / 300) * 25.4)}mm)</span>
            {Math.round((downloadSize / 300) * 25.4) >= 25 ? <span className="text-[9px] text-emerald-600 dark:text-emerald-400 shrink-0">✓</span> : <span className="text-[9px] text-amber-500 shrink-0">⚠</span>}
          </div>
          {errorCorrection !== recommendECC(downloadSize) && (
            <button type="button" onClick={() => setErrorCorrection(recommendECC(downloadSize))} disabled={isBulkProcessing}
              className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-primary text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 hover:opacity-80 transition-opacity shrink-0 disabled:opacity-50">
              Fix ECC → {recommendECC(downloadSize)}
            </button>
          )}
        </div>
        <div className="mt-1.5">
          <p className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">🖨️ Print Sizes</p>
          <div className="grid grid-cols-5 gap-1">
            {PRINT_PRESETS.map((preset) => {
              const presetPx = mmToPx(preset.mm);
              const isExact = downloadSize === presetPx;
              const isClosest = !isExact && !PRINT_PRESETS.some(p => Math.abs(downloadSize - mmToPx(p.mm)) < Math.abs(downloadSize - presetPx));
              const isActive = isExact || isClosest;
              return (
                <button key={preset.id} type="button" aria-pressed={isExact} onClick={() => setDownloadSize(presetPx)} disabled={isBulkProcessing}
                  className={`flex flex-col items-center justify-center py-1.5 sm:py-1 rounded-md border transition-all duration-100 min-h-[36px] sm:min-h-0 ${isActive ? 'border-solid border-primary bg-primary/10 dark:bg-primary/15' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                  <span className="text-[12px] sm:text-[11px] leading-none">{preset.emoji}</span>
                  <span className={`text-[8px] sm:text-[7px] font-bold leading-tight mt-0.5 ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{preset.name}</span>
                  <span className="text-[7px] sm:text-[6px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quality */}
      <div>
        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrection === level.value;
            return (
              <button key={level.value} type="button" aria-pressed={isActive} onClick={() => setErrorCorrection(level.value)} disabled={isBulkProcessing}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                <span className={`text-[13px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{level.label}</span>
                <span className="text-[9px] sm:text-[8px] text-muted-foreground leading-tight">{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Enhancement Level */}
      <div>
        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">⚡ Enhancement</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ENHANCEMENT_LEVELS.map((level) => {
            const isActive = enhancementLevel === level.value;
            return (
              <button key={level.value} type="button" aria-pressed={isActive} onClick={() => setEnhancementLevel(level.value)} disabled={isBulkProcessing}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                <span className={`text-[13px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{level.label}</span>
                <span className="text-[9px] sm:text-[8px] text-muted-foreground leading-tight">{level.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Enhancement Type */}
      <div>
        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🔧 Type</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ENHANCEMENT_TYPES.map((type) => {
            const isActive = enhancementType === type.value;
            const Icon = type.icon;
            return (
              <button key={type.value} type="button" aria-pressed={isActive} onClick={() => { setEnhancementType(type.value); if (type.value === 'repair') setErrorCorrection('H'); }} disabled={isBulkProcessing}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{type.label}</span>
                <span className={`text-[8px] leading-tight hidden sm:block ${isActive ? 'text-primary dark:text-foreground' : 'text-muted-foreground'}`}>{type.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Format */}
      <div>
        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = outputFormat === fmt.key;
            return (
              <button key={fmt.key} type="button" aria-pressed={isActive} onClick={() => setOutputFormat(fmt.key)} disabled={isBulkProcessing}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95 disabled:opacity-50'}`}>
                <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : fmt.color}`} />
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>{fmt.label}</span>
                <span className={`text-[8px] leading-tight hidden sm:block ${isActive ? 'text-primary dark:text-foreground' : 'text-muted-foreground'}`}>{fmt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Format info banners */}
      {outputFormat === 'eps' && <div className="rounded-lg bg-pink-50 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-800/30 px-3 py-2"><p className="text-[11px] sm:text-[10px] text-pink-700 dark:text-pink-300 font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p></div>}
      {outputFormat === 'jpg' && <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2"><p className="text-[11px] sm:text-[10px] text-amber-700 dark:text-amber-300 font-medium">📱 JPG = Best for WhatsApp, Social Media & Email sharing</p></div>}
      {outputFormat === 'webp' && <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-3 py-2"><p className="text-[11px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">🌐 WebP = Modern web format, smaller file size</p></div>}
      {outputFormat === 'png-transparent' && <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2"><p className="text-[11px] sm:text-[10px] text-primary dark:text-foreground font-medium">👁️ Transparent PNG = For designers, colored backgrounds & overlays</p></div>}

      {/* Colors */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">🎨 Colors</Label>
          {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
            <button type="button" onClick={() => { setForegroundColor('#000000'); setBackgroundColor('#ffffff'); }} disabled={isBulkProcessing}
              className="flex items-center gap-1 text-[10px] sm:text-[9px] font-medium text-primary dark:text-foreground hover:underline underline-offset-2 transition-colors min-h-[36px] min-w-[36px] disabled:opacity-50"><Trash2 className="h-2.5 w-2.5" />Reset</button>
          )}
        </div>
        <div className="flex items-center gap-4 sm:gap-3">
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={foregroundColor} onChange={(e) => setForegroundColor(e.target.value)} className="h-10 w-12 sm:h-8 sm:w-10 rounded-lg border-2 border-border cursor-pointer" aria-label="Foreground color" disabled={isBulkProcessing} />
            <span className="text-[11px] sm:text-[9px] text-muted-foreground">FG</span>
          </div>
          <div className="flex items-center gap-2 min-h-[44px]">
            <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} className="h-10 w-12 sm:h-8 sm:w-10 rounded-lg border-2 border-border cursor-pointer disabled:opacity-50" aria-label="Background color" disabled={outputFormat === 'png-transparent' || isBulkProcessing} />
            <span className="text-[11px] sm:text-[9px] text-muted-foreground">BG</span>
            {outputFormat === 'png-transparent' && <span className="text-[9px] text-primary font-medium ml-1">None</span>}
          </div>
        </div>
      </div>

      {/* Filename */}
      <div className="flex flex-wrap items-center gap-2">
        <Input type="text" value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="qrendlesspro-qr-code" className="h-10 sm:h-8 text-[13px] sm:text-[11px] flex-1 min-w-[140px]" disabled={isBulkProcessing} />
        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">{info.extension}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[36px]">
          <Checkbox id="enhance-include-date" checked={includeDate} onCheckedChange={(checked) => setIncludeDate(checked === true)} className="h-3.5 w-3.5" />
          <span className="text-[11px] sm:text-[10px] text-muted-foreground">Date</span>
        </label>
      </div>

      {/* Download Button */}
      <motion.div whileTap={{ scale: 0.98 }} data-download-section>
        <Button onClick={handleDownload} disabled={downloading || item.status !== 'done'} data-download-btn
          className="w-full h-11 sm:h-12 rounded-xl text-[14px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50">
          {downloading ? <span className="flex items-center gap-2"><Loader2 className="h-4.5 w-4.5 animate-spin" />Preparing...</span> : (
            <span className="flex items-center gap-2"><Download className="h-4.5 w-4.5" />Download {info.label}{['png', 'jpg', 'webp', 'png-transparent'].includes(outputFormat) ? ` (${downloadSize}px)` : outputFormat === 'pdf' ? ` (${pxToMmNum(downloadSize)}mm)` : outputFormat === 'eps' ? ` (${pxToMmNum(downloadSize)}mm)` : ' (Vector)'}</span>
          )}
        </Button>
      </motion.div>

      {/* Download Both + Download All */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={handleDownloadBoth} disabled={downloading || batchDownloading || item.status !== 'done' || !item.hqBlobKey} className="flex-1 h-10 gap-1.5 text-[11px] font-medium"><Archive className="h-3.5 w-3.5" />Download Both</Button>
        {doneItemsCount >= 2 && (
          <Button size="sm" onClick={handleDownloadAll} disabled={batchDownloading || downloading}
            className="flex-1 h-10 gap-1.5 text-[11px] font-bold bg-primary text-primary-foreground shadow-md shadow-primary/20 transition-all duration-200 disabled:opacity-50">
            {batchDownloading ? <span className="flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" />Generating...</span> : (
              <span className="flex items-center gap-1.5"><Download className="h-3.5 w-3.5" />Download All {doneItemsCount} Barcodes</span>
            )}
          </Button>
        )}
      </div>

      {/* Quick Actions — 5 buttons (Remove Logo moved to dedicated Logo Remover tool) */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        <TooltipProvider>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="sm" onClick={handleCopy} disabled={item.status !== 'done'} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"><Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" /><span className="hidden sm:inline">Copy</span></Button></TooltipTrigger><TooltipContent><p className="text-xs">Copy as {copyMode === 'image' ? 'PNG' : copyMode === 'raw' ? 'data' : copyMode.toUpperCase()}</p></TooltipContent></Tooltip>
          <BarcodeShareButton item={item} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium" />
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={item.status !== 'done'} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"><MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" /><span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span></Button></TooltipTrigger><TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="sm" onClick={handlePrint} disabled={item.status !== 'done'} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"><Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" /><span className="hidden sm:inline">Print</span></Button></TooltipTrigger><TooltipContent><p className="text-xs">Print barcode</p></TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="sm" disabled={item.status !== 'done'} onClick={handleCycleCopyMode} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">{copyMode === 'embed' ? <Code className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <FileCode2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}<span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span><span className="hidden sm:inline">{copyMode === 'image' ? 'Image' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span></Button></TooltipTrigger><TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent></Tooltip>
        </TooltipProvider>
      </div>

      {/* Design File Buttons */}
      <DesignJsonButtons store={useConverterStore} saveDisabled={item.status !== 'done'} label="Enhance" className="grid grid-cols-2 gap-1 sm:gap-1.5" />

      {/* Enhancement History */}
      {enhanceHistory.length > 0 && (
        <details className="group">
          <summary className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 min-h-[44px] py-2 select-none" onClick={(e) => { e.preventDefault(); }}>
            <HistoryIcon className="h-3.5 w-3.5" />Recent Enhancements
            <Badge variant="outline" className="text-[8px] ml-1 px-1 py-0">{enhanceHistory.length}</Badge>
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180 ml-auto" />
          </summary>
          <div className="mt-1.5 space-y-1.5 max-h-40 overflow-y-auto overscroll-y-contain">
            {enhanceHistory.map((entry, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-1.5 text-[10px]">
                <span className="font-medium text-foreground truncate flex-1">{entry.fileName}</span>
                <span className="text-muted-foreground tabular-nums shrink-0">{entry.originalSize} → {entry.enhancedSize}</span>
                <span className="text-muted-foreground/60 uppercase shrink-0">{entry.format}</span>
                <span className="text-muted-foreground/40 shrink-0">{new Date(entry.date).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Technical Details */}
      <details className="group">
        <summary className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 min-h-[44px] py-2 select-none">
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />Technical Details
        </summary>
        <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:text-[10px] bg-muted/30 rounded-lg px-3 py-2">
          <span className="text-muted-foreground">Content Type</span><span className="font-medium text-foreground">{emoji} {item.decodedType}</span>
          <span className="text-muted-foreground">Symbology</span><span className="font-medium text-foreground tabular-nums">{item.decodedType}</span>
          <span className="text-muted-foreground">Original Size</span><span className="font-medium text-foreground tabular-nums">{item.originalWidth}&times;{item.originalHeight}px</span>
          <span className="text-muted-foreground">Export Size</span><span className="font-medium text-foreground tabular-nums">{downloadSize}px · {pxToMmNum(downloadSize)}mm</span>
          <span className="text-muted-foreground">Scan Distance</span><span className="font-medium text-foreground tabular-nums">~{calculateScanDistance(downloadSize)}</span>
          <span className="text-muted-foreground">Enhancement</span><span className="font-medium text-foreground">{ENHANCEMENT_LEVEL_INFO[enhancementLevel].label} ({ENHANCEMENT_LEVEL_INFO[enhancementLevel].description})</span>
          <span className="text-muted-foreground">Enh. Type</span><span className="font-medium text-foreground">{ENHANCEMENT_TYPE_INFO[enhancementType].label}</span>
          <span className="text-muted-foreground">File Name</span><span className="font-medium text-foreground truncate">{item.fileName}</span>
        </div>
      </details>
    </div>
  );
});

// ─── Live Regeneration Hook ──────────────────────────────────────────────────

function useLiveConverterRegeneration() {
  const selectedItemId = useConverterStore((s) => s.selectedItemId);
  const downloadSize = useConverterStore((s) => s.downloadSize);
  const errorCorrection = useConverterStore((s) => s.errorCorrection);
  const foregroundColor = useConverterStore((s) => s.foregroundColor);
  const backgroundColor = useConverterStore((s) => s.backgroundColor);
  const margin = useConverterStore((s) => s.margin);
  const enhancementLevel = useConverterStore((s) => s.enhancementLevel);
  const enhancementType = useConverterStore((s) => s.enhancementType);
  const outputFormat = useConverterStore((s) => s.outputFormat);

  // Subscribe to selected item's decodedContent + status (returns primitive — no useShallow needed)
  const decodedContent = useConverterStore((s) => {
    const item = s.items.find(i => i.id === s.selectedItemId);
    return item?.decodedContent ?? null;
  });

  // v11 FIX: Subscribe to item status so we skip regeneration while processing
  const itemStatus = useConverterStore((s) => {
    const item = s.items.find(i => i.id === s.selectedItemId);
    return item?.status ?? null;
  });

  const generationRef = useRef(0);

  useEffect(() => {
    // v11 FIX: Only regenerate when item is fully done — skip during decoding/converting
    // [REGEN-DEBUG] removed — stray dev log cleaned up for production
    if (!selectedItemId || !decodedContent || itemStatus !== 'done') return;
    // [REGEN-DEBUG] removed — stray dev log cleaned up for production

    const gen = ++generationRef.current;

    const timeoutId = setTimeout(async () => {
      if (gen !== generationRef.current) return;
      await regenerateItem(selectedItemId, gen);
    }, 500); // v11 FIX: 500ms debounce — prevents rapid re-processing on setting changes

    return () => clearTimeout(timeoutId);
  }, [selectedItemId, decodedContent, itemStatus, downloadSize, errorCorrection, foregroundColor, backgroundColor, margin, enhancementLevel, enhancementType, outputFormat]);
}

// ─── Error Boundary ──────────────────────────────────────────────────────────

interface ErrorBoundaryState { hasError: boolean; error: Error | null; }

class ConverterErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[200px] p-6 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
          <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
          <p className="text-sm font-bold text-red-600 dark:text-red-400">Something went wrong</p>
          <p className="text-[10px] text-muted-foreground mt-1 text-center max-w-xs">{this.state.error?.message || 'An unexpected error occurred during processing.'}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => this.setState({ hasError: false, error: null })}>Try Again</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Main Converter App ──────────────────────────────────────────────────────

export function QualityConverterApp() {
  // Granular selectors — subscribe to item IDs + statuses, NOT full items array
  const itemCount = useConverterStore((s) => s.items.length);
  const selectedItemId = useConverterStore((s) => s.selectedItemId);
  const isBulkProcessing = useConverterStore((s) => s.isBulkProcessing);

  // Get the selected item ID — subscribe to a stable primitive, then look up item outside selector
  const activeItemId = useConverterStore((s) => {
    if (s.selectedItemId) {
      const found = s.items.find(i => i.id === s.selectedItemId);
      if (found && found.status !== 'error') return s.selectedItemId;
    }
    const done = s.items.find(i => i.status === 'done');
    if (done) return done.id;
    return s.items.length > 0 && s.items[0].status !== 'error' ? s.items[0].id : null;
  });

  // Subscribe to a reactive "fingerprint" of the active item so the component
  // re-renders when the item's status or preview changes (decoding → converting → done).
  // Without this, selectedItem would be stale because getState() doesn't subscribe.
  const activeItemFingerprint = useConverterStore((s) => {
    if (!activeItemId) return '';
    const item = s.items.find(i => i.id === activeItemId);
    if (!item) return '';
    return `${item.status}:${item.previewDataUrl ? 'y' : 'n'}:${item.hqBlobKey ? 'y' : 'n'}:${item.error ?? ''}`;
  });

  // Derive item from ID — now reactive because activeItemFingerprint forces re-render on change
  const selectedItem = activeItemId ? useConverterStore.getState().items.find(i => i.id === activeItemId) ?? null : null;

  // Mark reactive subscriptions as intentionally unused (they force re-renders)
  void selectedItemId; void isBulkProcessing; void activeItemFingerprint;

  // Error item IDs (primitives only — avoids creating new object arrays)
  const errorItemIds = useConverterStore(useShallow((s) =>
    s.items.filter(i => i.status === 'error').map(i => i.id)
  ));

  // Device benchmark on mount
  const benchmarkRef = useRef(false);
  useEffect(() => {
    if (benchmarkRef.current) return;
    benchmarkRef.current = true;
    const speed = benchmarkDeviceSpeed();
    useConverterStore.getState().setDeviceSpeed(speed);
  }, []);

  // ── Memory Safety: Stop BlobCache GC timer on unmount ──
  // The BlobCache singleton runs a setInterval GC every 60 seconds that never stops.
  // Without this, navigating away from the Enhancer leaves a background timer ticking.
  useEffect(() => {
    return () => {
      blobCache.destroy();
    };
  }, []);

  // Live regeneration
  useLiveConverterRegeneration();

  return (
    <ConverterErrorBoundary>
      <div className={`w-full${itemCount > 0 ? ' h-full' : ''}`}>
        <AnimatePresence><BulkProgressOverlay /></AnimatePresence>

        {itemCount === 0 ? (
          /* ── Empty State — Premium Landing ── */
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-4 sm:pt-6 pb-4">
            <div className="w-full">

              {/* Title bar — same-to-same with the /barcode-scanner/ header:
                  icon tile + title side by side, tagline below, and on the
                  right the "100% on-device" pill + StarButton.
                  (h2 not h1: the page's primary h1 is server-rendered for SEO.) */}
              <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h2 className="text-left text-2xl font-bold tracking-tight text-foreground leading-[1.15] sm:text-3xl">Barcode Enhancer</h2>
                  </div>
                  <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">Transform blurry, low-res, or damaged barcodes into flawless, high-resolution prints.</p>
                </div>
                <div className="mt-1 flex shrink-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                  <StarButton />
                </div>
              </div>

              {/* TOOL SPLIT VIEW — same-to-same with the /barcode-scanner/
                  tool section: input card (left) | results card (right),
                  stacked on mobile, equal-height two columns on desktop. */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">

              {/* Input card — same-to-same with the /barcode-scanner/ LEFT input
                  card (user request): identical rounded-xl border bg-card p-5
                  wrapper with the mono "Input" header row. The saved-design
                  loader sits in the header's right slot — the same place the
                  scanner puts its sound/camera toggles. */}
              <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Input</div>
                  <UploadJsonButton store={useConverterStore} label="Enhancer" size="sm" className="text-[11px] sm:text-xs" />
                </div>

                {/* Upload Zone — same-to-same with the /barcode-scanner/ Upload
                    tab box. */}
                <UploadZone />
              </div>

              {/* RIGHT: Results card — same-to-same with the /barcode-scanner/
                  RIGHT results card: mono "Results" header, stats row with
                  actions on the border line, and the empty-state placeholder. */}
              <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Results</div>
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2.5 sm:pb-3 border-b border-border/60">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-foreground">0 enhanced</span>
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> 0
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled
                      className="gap-1.5 border-primary/30 text-primary h-7 px-2 text-[11px]"
                    >
                      <Download className="h-3 w-3" /> Download All
                    </Button>
                    <Button size="sm" variant="ghost" disabled className="gap-1.5 h-7 px-2 text-[11px]">
                      <Trash2 className="h-3 w-3" /> Clear
                    </Button>
                  </div>
                </div>
                <div className="flex-1 min-h-0 p-2">
                  <div className="h-full min-h-[12rem] flex flex-col items-center justify-center text-center gap-2 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/60">
                      <ScanLine className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      No barcodes yet — upload an image to enhance.
                    </p>
                  </div>
                </div>
              </div>
              </div>

              {/* Before & After Social Proof — below the split tool area, the
                  same slot the scanner keeps its sections in. */}
              <div className="grid grid-cols-2 gap-2 mt-3 max-w-3xl mx-auto w-full">
                <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-muted-foreground/10">
                  <div className="h-10 w-10 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                    <ImageOff className="h-5 w-5 text-muted-foreground/40" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">Before</span>
                  <span className="text-[9px] text-muted-foreground/50 text-center leading-tight">Low Resolution</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-primary/10 dark:bg-primary/15 border border-primary/30 dark:border-primary/20">
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-sm shadow-primary/20">
                    <Sparkles className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-[10px] font-bold text-primary dark:text-foreground uppercase tracking-wider">After</span>
                  <span className="text-[9px] text-primary/70 dark:text-foreground/60 text-center leading-tight">4K Enhanced</span>
                </div>
              </div>

              {/* Expectation Box — Shown after Before/After for context */}
              <div className="mt-3 p-2.5 sm:p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 max-w-3xl mx-auto w-full">
                <div className="flex items-start gap-2">
                  <Info className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] sm:text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
                    How it works: We extract the hidden data from your barcode and regenerate it perfectly clean. <strong>Logos, colors, and frames are automatically removed</strong> to guarantee 100% instant scanning on all devices.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ── Loaded State ── */
          <div className="h-full flex flex-col">
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
              {/* Desktop: Left — QR Showcase (gradient background) */}
              <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
                {selectedItem && selectedItem.status !== 'error' && (
                  <QRShowcase item={selectedItem} />
                )}
              </div>
              {/* Desktop: Right — Settings Controls */}
              <div className="hidden lg:flex flex-1 flex-col overflow-y-auto bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
                <div className="shrink-0 px-8 xl:px-12 pt-3">
                  <AddMoreBar />
                </div>
                <div className="flex-1 flex flex-col justify-start px-8 xl:px-12 pt-3 pb-6">
                  {selectedItem && selectedItem.status !== 'error' && (
                    <SettingsPanel item={selectedItem} />
                  )}
                  {errorItemIds.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {errorItemIds.map((id) => {
                        const item = useConverterStore.getState().items.find(i => i.id === id);
                        return item ? <ErrorItem key={id} item={item} /> : null;
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Layout */}
              <div className="flex-1 min-h-0 flex flex-col lg:hidden">
                <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '40vh' }}>
                  {selectedItem && selectedItem.status !== 'error' && (
                    <QRShowcase item={selectedItem} />
                  )}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
>
                  <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                    <div className="mb-3"><AddMoreBar /></div>
                    {selectedItem && selectedItem.status !== 'error' && (
                      <SettingsPanel item={selectedItem} />
                    )}
                    {errorItemIds.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {errorItemIds.map((id) => {
                          const item = useConverterStore.getState().items.find(i => i.id === id);
                          return item ? <ErrorItem key={id} item={item} /> : null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ConverterErrorBoundary>
  );
}
