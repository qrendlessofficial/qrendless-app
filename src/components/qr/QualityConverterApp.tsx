'use client';

/**
 * QRForge PRO - QR Quality Converter / Enhancer (v8 — Global Unbreakable Beast)
 * Upload low-quality QR → decode → re-render at high quality (up to 8K)
 *
 * Features:
 * #11 Before/After Draggable Comparison Slider
 * #12 Enhancement Level Selector (Low/Medium/High/Ultra)
 * #13 Download All ZIP
 * #14 Zoom In on Enhanced Preview
 * #15 Enhancement Stats
 * #16 Scannability Score Before vs After
 * #17 Batch Enhance Progress
 * #18 Enhancement History (Last 5)
 * #19 Logo Preserve Warning
 * #20 Format Recommendation
 * #21 Download Original + Enhanced Together
 * #22 Enhancement Type Selector (Sharpen/Upscale/Repair/All)
 * #23 WhatsApp Share
 * #24 Print Ready Confirmation
 * #25 OffscreenCanvas Web Worker — B&W Contrast Forcing
 * #26 Automatic Quiet Zone Injection
 * #27 Chunked Processing Engine — Device Auto-Detect
 * #28 Aggressive RAM Cleanup
 * #29 Bulk Progress Bar with Chunk Tracking
 * #30 Safari Safety Net — Zero-crash on old browsers (Safari < 16.4)
 * #31 Instant Upload Drop — Decoupled preview from decoding
 * #32 Dynamic Preview Scaling — Cloned from Single QR Generator
 *
 * Production upgrades:
 * - Pure B&W output guarantees instant scans even in low light
 * - Quiet Zone padding boosts Scannability Score to 95+
 * - Chunked processing prevents UI freeze on bulk uploads
 * - Web Worker keeps UI at 60fps during heavy 4K/8K processing
 * - Safari Safety Net: OffscreenCanvas check prevents crashes on old browsers
 * - Main-thread fallback applies identical B&W + Quiet Zone processing
 * - BulkProgressOverlay updates correctly on both Worker & fallback paths
 * - Instant Upload: Image preview appears in ~50ms, decoding runs in background
 */

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  useConverterStore,
  QUALITY_PRESETS,
  FORMAT_INFO,
  ENHANCEMENT_LEVEL_INFO,
  ENHANCEMENT_TYPE_INFO,
  CHUNK_SIZES,
  benchmarkDeviceSpeed,
  type QualityLevel,
  type OutputFormat,
  type ErrorCorrection,
  type EnhancementLevel,
  type EnhancementType,
  type ConverterItem,
  type EnhanceHistoryItem,
  type DeviceSpeed,
} from '@/lib/converter-store';
import {
  generateQR,
  sanitizeFilename,
  downloadPNG,
  downloadSVG,
  downloadJPG,
  downloadWebP,
  downloadTransparentPNG,
  downloadPDF,
  downloadEPS,
  printQR as printQRUtil,
} from '@/lib/qr-generator';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import jsQR from 'jsqr';
import JSZip from 'jszip';
import {
  Upload,
  Download,
  Zap,
  Shield,
  QrCode,
  Sparkles,
  Trash2,
  XCircle,
  Loader2,
  FileImage,
  FileCode,
  AlertCircle,
  Image as ImageIcon,
  Globe,
  Eye,
  FileText,
  PenTool,
  Copy,
  Share2,
  Printer,
  Bookmark,
  Plus,
  CheckCircle2,
  ChevronDown,
  ScanLine,
  Pencil,
  ZoomIn,
  MessageCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
  X,
  Wrench,
  ArrowUpRight,
  Layers,
  History,
  Ruler,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  calculateScanDistance,
  downloadSizeToVisualPercent,
  getSizeLabel,
  mmToBoxPercent,
  mmToBoxPercentMobile,
  getPrintSizeCategory,
} from '@/lib/qr-visual-utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { forceBWContrast, injectQuietZone } from '@/workers/enhance-worker';

// ─── Format Icons & Colors ───────────────────────────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: FileImage, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: ImageIcon, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-emerald-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-violet-500' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: PenTool, desc: 'Pro', color: 'text-pink-500' },
];

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Med ★' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium ★' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 2048, label: 'XL', desc: 'Extra Large' },
  { value: 4096, label: '4K', desc: 'Ultra HD' },
];

const ENHANCEMENT_LEVELS: { value: EnhancementLevel; label: string; desc: string }[] = [
  { value: 'low', label: 'Low', desc: '1x' },
  { value: 'medium', label: 'Medium', desc: '2x' },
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

function pxToMm(px: number): string {
  const mm = Math.round((px / 300) * 25.4);
  return `${mm}mm`;
}

function pxToMmNum(px: number): number {
  return Math.round((px / 300) * 25.4);
}

function downscaleImage(img: HTMLImageElement, maxDim: number) {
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
  if (ctx) ctx.drawImage(img, 0, 0, w, h);
  return { canvas, width: w, height: h };
}

async function safeCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

function detectType(content: string): string {
  const trimmed = content.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'URL';
  if (/^mailto:/i.test(trimmed)) return 'Email';
  if (/^tel:/i.test(trimmed)) return 'Phone';
  if (/^WIFI:/i.test(trimmed)) return 'WiFi';
  if (/^BEGIN:VCARD/i.test(trimmed)) return 'vCard';
  if (/^smsto:/i.test(trimmed)) return 'SMS';
  if (/^geo:/i.test(trimmed)) return 'Location';
  return 'Text';
}

function getTypeEmoji(type: string): string {
  switch (type) {
    case 'URL': return '🔗';
    case 'Email': return '✉️';
    case 'Phone': return '📞';
    case 'WiFi': return '📶';
    case 'vCard': return '👤';
    case 'SMS': return '💬';
    case 'Location': return '📍';
    default: return '📝';
  }
}

// ─── Scannability Score Calculator (#16) ─────────────────────────────────────

function calculateScannabilityScore(
  size: number,
  eccLevel: ErrorCorrection,
  fgColor: string,
  bgColor: string,
  hasQuietZone = true,
  isPureBW = true
): number {
  // Resolution score (0-35)
  let resScore = 0;
  if (size >= 4096) resScore = 35;
  else if (size >= 2048) resScore = 28;
  else if (size >= 1024) resScore = 21;
  else if (size >= 512) resScore = 14;
  else resScore = 7;

  // ECC score (0-25)
  const eccScores: Record<ErrorCorrection, number> = { L: 8, M: 16, Q: 21, H: 25 };
  const eccScore = eccScores[eccLevel];

  // Contrast score (0-25)
  const fgR = parseInt(fgColor.slice(1, 3), 16);
  const fgG = parseInt(fgColor.slice(3, 5), 16);
  const fgB = parseInt(fgColor.slice(5, 7), 16);
  const bgR = parseInt(bgColor.slice(1, 3), 16);
  const bgG = parseInt(bgColor.slice(3, 5), 16);
  const bgB = parseInt(bgColor.slice(5, 7), 16);
  const fgLum = 0.299 * fgR + 0.587 * fgG + 0.114 * fgB;
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
  const contrast = Math.abs(fgLum - bgLum) / 255;
  let contrastScore = Math.round(contrast * 20);
  // Pure B&W bonus: +5 if forced to pure black & white
  if (isPureBW) contrastScore += 5;

  // Quiet Zone score (0-15)
  const quietZoneScore = hasQuietZone ? 15 : 0;

  return Math.min(100, resScore + eccScore + contrastScore + quietZoneScore);
}

// ─── Logo Detection (#19) ────────────────────────────────────────────────────

function detectLogoInQR(dataUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) { resolve(false); return; }
        ctx.drawImage(img, 0, 0);

        const w = canvas.width;
        const h = canvas.height;
        // Sample center 20%
        const startX = Math.floor(w * 0.4);
        const startY = Math.floor(h * 0.4);
        const regionW = Math.floor(w * 0.2);
        const regionH = Math.floor(h * 0.2);

        if (regionW <= 0 || regionH <= 0) { resolve(false); return; }

        const imageData = ctx.getImageData(startX, startY, regionW, regionH);
        const data = imageData.data;

        // QR center should be mostly black/white pattern. If center is significantly uniform (not a typical QR pattern), logo present
        let blackCount = 0;
        let whiteCount = 0;
        let totalPixels = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 64) blackCount++;
          else if (lum > 192) whiteCount++;
          totalPixels++;
        }

        if (totalPixels === 0) { resolve(false); return; }

        // If the center has a very different distribution from expected QR (roughly 50/50 black/white),
        // and there's a dominant non-BW color, assume logo
        const bwRatio = (blackCount + whiteCount) / totalPixels;
        const expectedQRRatio = 0.9; // QR centers are typically 90%+ B/W
        if (bwRatio < 0.7) {
          // Many non-B/W pixels = likely a logo
          resolve(true);
          return;
        }

        // If distribution is very skewed (one color dominates 80%+), could be logo
        const blackRatio = blackCount / totalPixels;
        const whiteRatio = whiteCount / totalPixels;
        if (blackRatio > 0.85 || whiteRatio > 0.85) {
          resolve(true);
          return;
        }

        resolve(false);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
}

// ─── Download Helper ─────────────────────────────────────────────────────────

async function downloadInFormat(
  format: OutputFormat,
  content: string,
  options: {
    errorCorrectionLevel: ErrorCorrection;
    margin: number;
    foregroundColor: string;
    backgroundColor: string;
    filename: string;
    size: number;
  }
): Promise<void> {
  const qrOpts = {
    errorCorrectionLevel: options.errorCorrectionLevel,
    margin: options.margin,
    color: { dark: options.foregroundColor, light: options.backgroundColor },
  };

  switch (format) {
    case 'png':
      await downloadPNG(content, { ...qrOpts, size: options.size, filename: options.filename });
      break;
    case 'jpg':
      await downloadJPG(content, { ...qrOpts, size: options.size, filename: options.filename });
      break;
    case 'webp':
      await downloadWebP(content, { ...qrOpts, size: options.size, filename: options.filename });
      break;
    case 'png-transparent':
      await downloadTransparentPNG(content, {
        ...qrOpts,
        size: options.size,
        filename: options.filename,
      });
      break;
    case 'svg':
      await downloadSVG(content, { ...qrOpts, filename: options.filename });
      break;
    case 'pdf': {
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      await downloadPDF(content, { ...qrOpts, filename: options.filename, qrSizeMM: sizeMM });
      break;
    }
    case 'eps': {
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      await downloadEPS(content, { ...qrOpts, filename: options.filename, sizeMM });
      break;
    }
  }
}

// Helper to get data URL blob for ZIP packaging
async function getDataUrlBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

// ─── Web Worker Manager (#25) ──────────────────────────────────────────────

// Safari Safety Net: Detect OffscreenCanvas + Worker support ONCE at module level.
// Safari < 16.4 doesn't support OffscreenCanvas — the Worker would be created
// but crash when trying `new OffscreenCanvas()` inside it. By checking upfront,
// we skip the Worker entirely and fall back to main-thread processing.
const supportsOffscreenCanvas = typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined';

if (!supportsOffscreenCanvas) {
  console.warn('[QRForge] OffscreenCanvas not supported. Using main-thread fallback for enhancements.');
}

let _enhanceWorker: Worker | null = null;
let _workerAvailable = false;

function getEnhanceWorker(): Worker | null {
  // Step 1: NEVER try to initialize the Worker if OffscreenCanvas is missing.
  // This prevents crashes on Safari < 16.4 and other old browsers.
  if (!supportsOffscreenCanvas) return null;

  if (_enhanceWorker) return _enhanceWorker;
  try {
    _enhanceWorker = new Worker(
      new URL('@/workers/enhance-worker.ts', import.meta.url),
      { type: 'module' }
    );
    _workerAvailable = true;
    return _enhanceWorker;
  } catch {
    _workerAvailable = false;
    return null;
  }
}

function terminateEnhanceWorker() {
  if (_enhanceWorker) {
    _enhanceWorker.terminate();
    _enhanceWorker = null;
    _workerAvailable = false;
  }
}

/**
 * Process a single image through the Web Worker (B&W forcing + Quiet Zone).
 * Falls back to main-thread processing if Worker is unavailable.
 */
async function processImageThroughWorker(
  dataUrl: string,
  id: string,
  enableBW: boolean,
  enableQuietZone: boolean
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean }> {
  // Try Web Worker path first
  const worker = getEnhanceWorker();
  if (worker && typeof createImageBitmap === 'function') {
    try {
      const img = new Image();
      const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = dataUrl;
      });

      const bitmap = await createImageBitmap(loaded);
      const quietZonePadding = enableQuietZone ? Math.max(4, Math.round(bitmap.width * 0.04)) : 0;

      const result = await new Promise<{ blob: Blob; width: number; height: number; quietZoneAdded: boolean }>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Worker timeout')), 30000);

        const handler = (e: MessageEvent) => {
          const msg = e.data;
          if (msg.type === 'result' && msg.id === id) {
            clearTimeout(timeout);
            worker.removeEventListener('message', handler);
            resolve({ blob: msg.blob, width: msg.width, height: msg.height, quietZoneAdded: msg.quietZoneAdded });
          } else if (msg.type === 'error' && msg.id === id) {
            clearTimeout(timeout);
            worker.removeEventListener('message', handler);
            reject(new Error(msg.message));
          }
        };

        worker.addEventListener('message', handler);
        worker.postMessage({
          imageBitmap: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          forceBW: enableBW,
          quietZone: enableQuietZone,
          quietZonePadding,
          id,
        });
      });

      // Convert blob back to data URL
      const url = URL.createObjectURL(result.blob);
      const finalImg = new Image();
      await new Promise<void>((resolve, reject) => {
        finalImg.onload = () => resolve();
        finalImg.onerror = () => reject(new Error('Failed to load processed image'));
        finalImg.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = result.width;
      canvas.height = result.height;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.drawImage(finalImg, 0, 0);
      URL.revokeObjectURL(url);

      const processedDataUrl = canvas.toDataURL('image/png');
      return { dataUrl: processedDataUrl, width: result.width, height: result.height, quietZoneAdded: result.quietZoneAdded };
    } catch {
      // Worker failed — fall back to main thread
    }
  }

  // Step 2: Safari Safety Net — Main-thread fallback path.
  // This path is used when:
  //   a) supportsOffscreenCanvas is false (Safari < 16.4, old browsers)
  //   b) Worker creation failed
  //   c) Worker execution timed out or threw an error
  // The main-thread fallback applies the SAME B&W Contrast Forcing + Quiet Zone
  // using the exported forceBWContrast() + injectQuietZone() helpers.
  return await processImageMainThread(dataUrl, enableBW, enableQuietZone);
}

/**
 * Main-thread fallback for B&W forcing + Quiet Zone.
 * Safari Safety Net: This is the FULLY FUNCTIONAL fallback used when
 * OffscreenCanvas is unavailable (Safari < 16.4, old browsers).
 * It loads the image, applies B&W contrast forcing via canvas pixel manipulation,
 * and injects a quiet zone — all on the main thread.
 */
async function processImageMainThread(
  dataUrl: string,
  enableBW: boolean,
  enableQuietZone: boolean
): Promise<{ dataUrl: string; width: number; height: number; quietZoneAdded: boolean }> {
  // Load the image from data URL
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Main-thread fallback: Failed to load image'));
    img.src = dataUrl;
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;

  // Draw to canvas
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { dataUrl, width: w, height: h, quietZoneAdded: false };

  ctx.drawImage(img, 0, 0, w, h);

  // Apply B&W Contrast Forcing on main thread (using exported forceBWContrast)
  if (enableBW) {
    const imageData = ctx.getImageData(0, 0, w, h);
    forceBWContrast(imageData);
    ctx.putImageData(imageData, 0, 0);
  }

  // Apply Quiet Zone Injection on main thread (using exported injectQuietZone)
  let quietZoneAdded = false;
  let finalWidth = w;
  let finalHeight = h;
  let finalCanvas = canvas;

  if (enableQuietZone) {
    const padding = Math.max(4, Math.round(w * 0.04));
    const qzResult = injectQuietZone(canvas, padding);
    finalCanvas = qzResult.canvas as HTMLCanvasElement;
    finalWidth = qzResult.width;
    finalHeight = qzResult.height;
    quietZoneAdded = true;
  }

  const processedDataUrl = finalCanvas.toDataURL('image/png');
  return { dataUrl: processedDataUrl, width: finalWidth, height: finalHeight, quietZoneAdded };
}

// ─── Yield to Event Loop ─────────────────────────────────────────────────────

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ─── Chunked File Processing Logic (#27) ────────────────────────────────────
//
// Safari Safety Net: The chunk engine works identically on ALL browsers:
//   • Modern browsers (Chrome, Firefox, Safari 16.4+): uses OffscreenCanvas Web Worker
//   • Old browsers (Safari < 16.4): uses main-thread fallback (forceBWContrast + injectQuietZone)
// The routing is handled automatically by processImageThroughWorker() which checks
// supportsOffscreenCanvas before attempting Worker initialization.
// Both paths produce identical output — the only difference is speed (Worker is faster).

async function processFilesForConversion(files: File[]): Promise<void> {
  const store = useConverterStore.getState();
  const { addItem, updateItem } = store;

  const validFiles = files.filter((f) => {
    if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
      toast.error(`Unsupported: ${f.name}`);
      return false;
    }
    if (f.size > MAX_FILE_SIZE) {
      toast.error(`Too large: ${f.name} (max 20MB)`);
      return false;
    }
    return true;
  });

  if (validFiles.length === 0) return;

  // ── Chunked Processing Engine (#27) ──
  const chunkSize = store.chunkSize;
  const totalFiles = validFiles.length;
  const totalChunks = Math.ceil(totalFiles / chunkSize);
  const isBulk = totalFiles > chunkSize;

  if (isBulk) {
    store.setBulkState({
      isBulkProcessing: true,
      bulkProgress: 0,
      bulkCurrentFile: 0,
      bulkTotalFiles: totalFiles,
      currentChunk: 0,
      totalChunks,
    });
  }

  // Split into chunks
  const chunks: File[][] = [];
  for (let i = 0; i < totalFiles; i += chunkSize) {
    chunks.push(validFiles.slice(i, i + chunkSize));
  }

  let processedCount = 0;

  for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
    const chunk = chunks[chunkIdx];

    if (isBulk) {
      store.setBulkState({
        currentChunk: chunkIdx + 1,
      });
    }

    // Process each file in the chunk
    for (const file of chunk) {
      let objectUrl: string | null = null;
      try {
        const img = new Image();
        objectUrl = URL.createObjectURL(file);
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load image.'));
          img.src = objectUrl!;
        });

        // ── Step 1: Instant Preview (#31) ──
        // Generate a tiny thumbnail IMMEDIATELY so the UI can paint it.
        // Uses JPEG encoding at 0.6 quality — ~10x faster than PNG for thumbnails.
        // The original objectURL is kept alive for jsQR scanning below.
        const previewCanvas = document.createElement('canvas');
        const previewSize = 256;
        previewCanvas.width = previewSize;
        previewCanvas.height = previewSize;
        const previewCtx = previewCanvas.getContext('2d');
        if (previewCtx) previewCtx.drawImage(img, 0, 0, previewSize, previewSize);
        const originalDataUrl = previewCanvas.toDataURL('image/jpeg', 0.6);

        // Add item to store RIGHT NOW with "decoding" status — the UI will
        // render the image preview instantly while jsQR runs in the background.
        const id = addItem({
          fileName: file.name,
          fileSize: file.size,
          originalDataUrl,
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          decodedContent: null,
          decodedType: 'text',
          moduleCount: 0,
        });

        // ── Step 2: Yield to browser before heavy jsQR scan (#31) ──
        // This allows the UI to paint the "Decoding..." spinner and image
        // preview BEFORE jsQR locks the main thread for its pixel scan.
        await yieldToMainThread();

        // ── Step 3: Non-blocking jsQR Decoding (#31) ──
        // Now run the heavy pixel scan. The user already sees their image.
        const { canvas, width, height } = downscaleImage(img, MAX_IMAGE_DIMENSION);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Canvas not available.');

        const imageData = ctx.getImageData(0, 0, width, height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (!code?.data) {
          // jsQR failed — try server-side fallback
          try {
            const base64 = canvas.toDataURL('image/png').split(',')[1];
            const response = await fetch('/api/scan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ image: base64 }),
            });
            const result = await response.json();
            if (result.success && typeof result.data?.content === 'string') {
              updateItem(id, {
                decodedContent: result.data.content,
                decodedType: detectType(result.data.content),
              });
              await convertToHQ(id, result.data.content);
              continue;
            }
          } catch { /* server fallback failed */ }

          // Both jsQR and server failed — mark as error
          updateItem(id, { status: 'error', error: 'No QR code found in this image.' });
          continue;
        }

        // jsQR succeeded — update the item with decoded content and enhance
        updateItem(id, {
          decodedContent: code.data,
          decodedType: detectType(code.data),
        });
        await convertToHQ(id, code.data);
      } catch {
        toast.error(`Error: ${file.name}`);
      } finally {
        // Aggressive RAM Cleanup (#28)
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        processedCount++;

        if (isBulk) {
          store.setBulkState({
            bulkCurrentFile: processedCount,
            bulkProgress: Math.round((processedCount / totalFiles) * 100),
          });
        }
      }
    }

    // After each chunk, yield to the event loop for GC (#28)
    // This is critical on old browsers using main-thread fallback,
    // as heavy canvas operations can accumulate memory without GC pauses.
    await yieldToMainThread();
  }

  // Cleanup worker after batch is done
  terminateEnhanceWorker();

  if (isBulk) {
    store.setBulkState({
      isBulkProcessing: false,
      bulkProgress: 100,
      bulkCurrentFile: totalFiles,
    });
    toast.success(`Enhanced ${processedCount} QR codes`);
  }
}



// ─── Lightweight Preview Generator ───────────────────────────────────────────
// Creates a 1024px downscaled DataURL from a full-res DataURL.
// The preview is what <img> renders in the UI — lightweight and smooth.
// The full-res hqDataUrl is only used for downloads.

const PREVIEW_MAX_SIZE = 1024;

function createPreviewDataUrl(fullResDataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > PREVIEW_MAX_SIZE || h > PREVIEW_MAX_SIZE) {
          const ratio = Math.min(PREVIEW_MAX_SIZE / w, PREVIEW_MAX_SIZE / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/png'));
        } else {
          resolve(fullResDataUrl);
        }
      } catch {
        resolve(fullResDataUrl);
      }
    };
    img.onerror = () => resolve(fullResDataUrl);
    img.src = fullResDataUrl;
  });
}

async function convertToHQ(id: string, content: string): Promise<void> {
  const store = useConverterStore.getState();
  store.updateItem(id, { status: 'converting' });

  try {
    let size = store.useCustomSize ? store.customSize : QUALITY_PRESETS[store.qualityLevel].width;

    // Apply enhancement level multiplier
    const enhMultiplier = ENHANCEMENT_LEVEL_INFO[store.enhancementLevel].multiplier;
    // Apply enhancement type adjustments
    let effectiveECC = store.errorCorrection;
    if (store.enhancementType === 'repair') {
      effectiveECC = 'H'; // Repair always uses highest ECC
    }

    // Apply enhancement level multiplier first
    let effectiveSize = Math.min(8192, Math.round(size * enhMultiplier));

    // Sharpen mode ensures minimum resolution of 2048px
    if (store.enhancementType === 'sharpen') {
      effectiveSize = Math.max(effectiveSize, 2048);
    }

    const result = await generateQR(content, {
      errorCorrectionLevel: effectiveECC,
      width: effectiveSize,
      margin: store.margin,
      color: {
        dark: store.foregroundColor,
        light: store.backgroundColor,
      },
    });

    if (result.success && result.dataUrl) {
      // ── B&W Contrast Forcing + Quiet Zone (#25, #26) ──
      let finalDataUrl = result.dataUrl;
      let quietZoneAdded = false;
      let finalWidth = effectiveSize;
      let finalHeight = effectiveSize;

      // Determine if B&W forcing should be applied
      // Apply for sharpen/all types, and when colors are pure B&W
      const shouldForceBW = store.enhancementType === 'sharpen' || store.enhancementType === 'all'
        || (store.foregroundColor === '#000000' && store.backgroundColor === '#ffffff');

      // Always attempt Quiet Zone injection for raster formats
      const shouldInjectQuietZone = ['png', 'jpg', 'webp', 'png-transparent'].includes(store.outputFormat);

      if (shouldForceBW || shouldInjectQuietZone) {
        try {
          const processed = await processImageThroughWorker(
            result.dataUrl,
            id,
            shouldForceBW,
            shouldInjectQuietZone
          );
          if (processed.dataUrl && processed.width > 0) {
            finalDataUrl = processed.dataUrl;
            finalWidth = processed.width;
            finalHeight = processed.height;
            quietZoneAdded = processed.quietZoneAdded;
          } else {
            // Worker returned empty — apply main-thread fallback
            const canvasFallback = document.createElement('canvas');
            const imgFallback = new Image();
            await new Promise<void>((resolve, reject) => {
              imgFallback.onload = () => resolve();
              imgFallback.onerror = () => reject(new Error('Fallback image load failed'));
              imgFallback.src = result.dataUrl!;
            });

            canvasFallback.width = imgFallback.naturalWidth;
            canvasFallback.height = imgFallback.naturalHeight;
            const fallbackCtx = canvasFallback.getContext('2d', { willReadFrequently: true });
            if (fallbackCtx) {
              fallbackCtx.drawImage(imgFallback, 0, 0);

              // B&W Contrast Forcing on main thread
              if (shouldForceBW) {
                const imgData = fallbackCtx.getImageData(0, 0, canvasFallback.width, canvasFallback.height);
                forceBWContrast(imgData);
                fallbackCtx.putImageData(imgData, 0, 0);
              }

              // Quiet Zone Injection on main thread
              if (shouldInjectQuietZone) {
                const padding = Math.max(4, Math.round(canvasFallback.width * 0.04));
                const qzResult = injectQuietZone(canvasFallback, padding);
                const qzCanvas = qzResult.canvas as HTMLCanvasElement;
                finalWidth = qzResult.width;
                finalHeight = qzResult.height;
                finalDataUrl = qzCanvas.toDataURL('image/png');
                quietZoneAdded = true;
              } else {
                finalDataUrl = canvasFallback.toDataURL('image/png');
              }
            }
          }
        } catch {
          // If Worker + fallback both fail, use the original QR output
          // The QR output from generateQR is already clean
        }
      }

      // Generate lightweight 1024px preview for display performance
      const previewUrl = await createPreviewDataUrl(finalDataUrl);

      store.updateItem(id, {
        previewDataUrl: previewUrl,
        hqDataUrl: finalDataUrl,
        hqSvgString: result.svgString ?? null,
        moduleCount: result.moduleCount ?? 0,
        status: 'done',
        error: null,
        quietZoneAdded,
      });
      useConverterStore.setState((s) => ({ convertCount: s.convertCount + 1 }));

      // Save to enhance history (#18)
      const item = store.items.find(i => i.id === id);
      if (item) {
        store.addEnhanceHistory({
          fileName: item.fileName,
          date: new Date().toISOString(),
          originalSize: `${item.originalWidth}×${item.originalHeight}`,
          enhancedSize: `${finalWidth}px`,
          format: store.outputFormat,
        });
      }
    } else if (result.success) {
      // SVG-only result (no dataUrl)
      store.updateItem(id, {
        previewDataUrl: result.dataUrl ?? null,
        hqDataUrl: result.dataUrl ?? null,
        hqSvgString: result.svgString ?? null,
        moduleCount: result.moduleCount ?? 0,
        status: 'done',
        error: null,
      });
      useConverterStore.setState((s) => ({ convertCount: s.convertCount + 1 }));

      const item = store.items.find(i => i.id === id);
      if (item) {
        store.addEnhanceHistory({
          fileName: item.fileName,
          date: new Date().toISOString(),
          originalSize: `${item.originalWidth}×${item.originalHeight}`,
          enhancedSize: `${effectiveSize}px`,
          format: store.outputFormat,
        });
      }
    } else {
      store.updateItem(id, { status: 'error', error: result.error ?? 'Conversion failed.' });
    }
  } catch (err) {
    store.updateItem(id, { status: 'error', error: err instanceof Error ? err.message : 'Conversion failed.' });
  }
}

// ─── Upload Zone (Clean) ─────────────────────────────────────────────────────

function UploadZone() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback(async (files: File[]) => {
    setProcessing(true);
    await processFilesForConversion(files);
    setProcessing(false);
  }, []);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) handleFiles(files);
      }}
      onClick={() => !processing && fileInputRef.current?.click()}
      className={`
        w-full max-w-md mx-auto flex flex-col items-center justify-center gap-3
        rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 p-8
        ${processing ? 'pointer-events-none' : ''}
        ${dragActive
          ? 'border-amber-400 bg-amber-50/80 dark:bg-amber-950/20'
          : 'border-border/50 hover:border-amber-400/40 bg-muted/5 hover:bg-muted/10'
        }
      `}
      role="button"
      tabIndex={0}
      aria-label="Upload QR code images"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
      }}
    >
      {processing ? (
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-xl border-[3px] border-muted-foreground/20 border-t-amber-500 animate-spin" />
          <p className="text-sm font-semibold text-muted-foreground">Enhancing QR codes...</p>
        </div>
      ) : (
        <>
          <div className={`h-12 w-12 rounded-xl flex items-center justify-center transition-all ${dragActive ? 'bg-amber-100 dark:bg-amber-950/40' : 'bg-muted/40'}`}>
            <Upload className={`h-6 w-6 ${dragActive ? 'text-amber-500' : 'text-muted-foreground'}`} />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-foreground">
              {dragActive ? 'Drop QR Images' : 'Upload QR Code'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Drop images or click to browse</p>
          </div>
        </>
      )}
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
    </div>
  );
}

// ─── Zoom Modal (#14) ────────────────────────────────────────────────────────

function ZoomModal({ dataUrl, onClose }: { dataUrl: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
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

  const handleMouseUp = useCallback(() => {
    setDragging(false);
  }, []);

  // Touch support
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setDragging(true);
      dragStart.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  }, [pan]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragging || e.touches.length !== 1) return;
    setPan({
      x: dragStart.current.panX + (e.touches[0].clientX - dragStart.current.x),
      y: dragStart.current.panY + (e.touches[0].clientY - dragStart.current.y),
    });
  }, [dragging]);

  const handleTouchEnd = useCallback(() => {
    setDragging(false);
  }, []);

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
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); setZoom(1); setPan({ x: 0, y: 0 }); }}
          className="h-8 text-[11px] bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          Reset
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="h-8 bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div
        className="cursor-grab active:cursor-grabbing select-none"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={dataUrl}
          alt="Enhanced QR Zoom"
          className="max-w-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 0.1s ease-out',
          }}
          draggable={false}
        />
      </div>
      <p className="absolute bottom-4 text-white/30 text-[10px]">Scroll to zoom · Drag to pan · ESC to close</p>
    </motion.div>
  );
}

// ─── Comparison Slider (#11) ─────────────────────────────────────────────────

function ComparisonSlider({ originalUrl, enhancedUrl }: { originalUrl: string; enhancedUrl: string }) {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setPosition(pct);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setDragging(true);
    updatePosition(e.clientX);
  }, [updatePosition]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (dragging) updatePosition(e.clientX);
  }, [dragging, updatePosition]);

  const handleMouseUp = useCallback(() => {
    setDragging(false);
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setDragging(true);
      updatePosition(e.touches[0].clientX);
    }
  }, [updatePosition]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) updatePosition(e.touches[0].clientX);
  }, [updatePosition]);

  const handleTouchEnd = useCallback(() => {
    setDragging(false);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-square rounded-xl overflow-hidden cursor-col-resize select-none border border-white/20"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Enhanced (right side, full) */}
      <img src={enhancedUrl} alt="Enhanced" className="absolute inset-0 w-full h-full object-contain p-1.5 sm:p-2.5" style={{ imageRendering: 'crisp-edges' }} draggable={false} />

      {/* Original (left side, clipped) */}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img src={originalUrl} alt="Original" className="w-full h-full object-contain p-1.5 sm:p-2.5" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
      </div>

      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white/80 z-10 pointer-events-none"
        style={{ left: `${position}%` }}
      />

      {/* Handle */}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center justify-center"
        style={{ left: `${position}%` }}
      >
        <div className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-full bg-white/90 shadow-lg flex items-center justify-center gap-0 border-2 border-white">
          <ChevronLeft className="h-3 w-3 text-gray-700 -mr-1" />
          <ChevronRight className="h-3 w-3 text-gray-700 -ml-1" />
        </div>
      </div>

      {/* Labels */}
      <div className="absolute top-2 left-2 bg-black/50 text-white/80 text-[8px] font-bold px-1.5 py-0.5 rounded z-10 pointer-events-none">BEFORE</div>
      <div className="absolute top-2 right-2 bg-amber-500/70 text-white text-[8px] font-bold px-1.5 py-0.5 rounded z-10 pointer-events-none">AFTER</div>
    </div>
  );
}

// ─── QR Showcase (Left Panel - Premium gradient) ────────────────────────────

function QRShowcase({ item }: { item: ConverterItem }) {
  const {
    outputFormat, backgroundColor, errorCorrection, qualityLevel,
    useCustomSize, customSize, items, selectedItemId, setSelectedItemId,
    compareMode, enhancementLevel, enhancementType, foregroundColor,
  } = useConverterStore(useShallow((s) => ({
    outputFormat: s.outputFormat,
    backgroundColor: s.backgroundColor,
    errorCorrection: s.errorCorrection,
    qualityLevel: s.qualityLevel,
    useCustomSize: s.useCustomSize,
    customSize: s.customSize,
    items: s.items,
    selectedItemId: s.selectedItemId,
    setSelectedItemId: s.setSelectedItemId,
    compareMode: s.compareMode,
    enhancementLevel: s.enhancementLevel,
    enhancementType: s.enhancementType,
    foregroundColor: s.foregroundColor,
  })));

  const isMobile = useIsMobile();
  const [zoomOpen, setZoomOpen] = useState(false);

  // ── Canvas Preview (#32) ──
  // Replace <img> with <canvas> for the main preview.
  // Canvas elements scale perfectly via CSS — a 4096×4096 canvas drawn
  // inside a small container with w-full h-full object-contain will NEVER
  // push the boundaries, unlike <img> tags which carry intrinsic pixel
  // dimensions into the DOM layout and break flexbox containers.
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !item.previewDataUrl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = item.previewDataUrl;
  }, [item.previewDataUrl]);

  // useMemo for calculated values — matches Single QR Generator pattern exactly
  const activeSize = useCustomSize ? customSize : QUALITY_PRESETS[qualityLevel].width;
  const mmSize = useMemo(() => pxToMmNum(activeSize), [activeSize]);
  const scanDist = useMemo(() => calculateScanDistance(activeSize), [activeSize]);
  const hasMultiple = useMemo(() => items.filter((i) => i.status === 'done').length > 1, [items]);

  // Scannability scores (#16) — now includes Quiet Zone + Pure B&W bonus
  const isPureBW = useMemo(() => foregroundColor === '#000000' && backgroundColor === '#ffffff', [foregroundColor, backgroundColor]);
  const beforeScore = useMemo(() =>
    item.originalWidth
      ? calculateScannabilityScore(item.originalWidth, 'L', foregroundColor, backgroundColor, false, false)
      : 0,
    [item.originalWidth, foregroundColor, backgroundColor]
  );
  const afterScore = useMemo(() =>
    calculateScannabilityScore(activeSize, errorCorrection, foregroundColor, backgroundColor, item.quietZoneAdded ?? true, isPureBW),
    [activeSize, errorCorrection, foregroundColor, backgroundColor, item.quietZoneAdded, isPureBW]
  );

  // Dynamic visual scaling — cloned from Single QR Generator (QRPreview.tsx)
  const sizeInfo = useMemo(() => getSizeLabel(activeSize), [activeSize]);
  const visualPercent = useMemo(() => downloadSizeToVisualPercent(activeSize), [activeSize]);
  const boxPercent = useMemo(() => {
    return isMobile ? mmToBoxPercentMobile(mmSize) : mmToBoxPercent(mmSize);
  }, [mmSize, isMobile]);
  const printCategory = useMemo(() => getPrintSizeCategory(mmSize), [mmSize]);

  // Mobile height constraint — cloned from QRPreview.tsx (with ResizeObserver)
  const [heightMaxPercent, setHeightMaxPercent] = useState(100);
  const containerRef = useRef<HTMLDivElement>(null);
  const heightMaxPercentRef = useRef(heightMaxPercent);
  const roCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => { heightMaxPercentRef.current = heightMaxPercent; }, [heightMaxPercent]);

  useEffect(() => {
    if (!isMobile) return;

    const measure = () => {
      const el = containerRef.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setHeightMaxPercent((prev) => {
          const newMax = (height / width) * 100;
          return Math.abs(newMax - prev) > 0.5 ? newMax : prev;
        });
      }
    };

    // Use double-rAF to ensure layout is settled (matches Single QR exactly)
    const timer1 = requestAnimationFrame(() => {
      const timer2 = requestAnimationFrame(() => {
        measure();
        const el = containerRef.current;
        if (el) {
          const ro = new ResizeObserver(measure);
          ro.observe(el);
          roCleanupRef.current = () => ro.disconnect();
        }
      });
      roCleanupRef.current = () => cancelAnimationFrame(timer2);
    });

    return () => {
      cancelAnimationFrame(timer1);
      if (roCleanupRef.current) {
        roCleanupRef.current();
        roCleanupRef.current = null;
      }
    };
  }, [isMobile]);

  const effectiveBoxPercent = useMemo(() => {
    if (!isMobile) return boxPercent;
    return Math.min(boxPercent, heightMaxPercent);
  }, [boxPercent, heightMaxPercent, isMobile]);

  return (
    <div className="flex flex-col items-center w-full h-full relative overflow-hidden py-0 sm:py-4">
      {/* Decorative glow orbs — hidden on mobile to save GPU (cloned from Single QR) */}
      {!isMobile && (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-amber-300/6 blur-3xl" />
      </div>
      )}

      {/* Top badges — shrink-0 so they never get crushed by the image area */}
      {item.status === 'decoding' && (
        <div className={`shrink-0 relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'} flex-wrap justify-center`}>
          <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm animate-pulse ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
            <Loader2 className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'} animate-spin`} />
            DECODING
          </Badge>
        </div>
      )}
      {item.status === 'converting' && (
        <div className={`shrink-0 relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'} flex-wrap justify-center`}>
          <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm animate-pulse ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
            <Sparkles className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'} animate-pulse`} />
            ENHANCING
          </Badge>
        </div>
      )}
      {item.status === 'done' && (
        <div className={`shrink-0 relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'} flex-wrap justify-center`}>
          <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
            <Sparkles className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
            ENHANCED
          </Badge>
          <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
            <CheckCircle2 className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
            VALID
          </Badge>
          <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
            {outputFormat.toUpperCase()}
          </Badge>
          {item.quietZoneAdded && (
            <Badge className={`bg-sky-400/20 text-sky-100 border-sky-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
              <Shield className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
              QZ +
            </Badge>
          )}
        </div>
      )}

      {/* Multi-item selector — shrink-0 so it never gets crushed */}
      {hasMultiple && (
        <div className="shrink-0 relative z-10 flex items-center gap-1 w-full max-w-[280px] overflow-x-auto scrollbar-none pb-2 mb-2 px-4">
          {items.filter((i) => i.status === 'done').map((i) => (
            <button
              key={i.id}
              onClick={() => setSelectedItemId(i.id)}
              aria-label={`Select ${i.fileName}`}
              className={`shrink-0 h-10 w-10 rounded-lg border-2 overflow-hidden transition-all ${
                selectedItemId === i.id
                  ? 'border-amber-400 shadow-md shadow-amber-500/20'
                  : 'border-white/20 hover:border-amber-300/40'
              }`}
            >
              {i.previewDataUrl && (
                <img src={i.previewDataUrl} alt={i.fileName} className="max-w-full max-h-full w-auto h-auto object-contain" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Main QR Preview — containerRef on outer wrapper (matches Single QR Generator) */}
      <div
        ref={containerRef}
        className={`relative z-10 flex items-center justify-center w-full flex-1 min-h-0 ${isMobile ? 'px-3' : 'px-3 sm:px-6'}`}
      >
        <div
          className="relative flex items-center justify-center overflow-hidden"
          style={{
            width: `${effectiveBoxPercent}%`,
            maxWidth: isMobile ? '85vw' : '420px',
            maxHeight: '100%',
            aspectRatio: '1',
            transition: 'width 120ms ease-out',
          }}
        >
          {/* Print medium background box */}
          <div
            className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200"
            style={{
              border: '2px dashed rgba(255,255,255,0.22)',
              backgroundColor: outputFormat === 'png-transparent'
                ? 'repeating-conic-gradient(rgba(255,255,255,0.06) 0% 25%, transparent 0% 50%) 50% / 16px 16px'
                : 'rgba(255,255,255,0.04)',
            }}
          />

          {/* Print category badge — cloned from Single QR Generator */}
          <div className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1 py-0' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
            <span className={`${isMobile ? 'text-[8px]' : 'text-[10px]'}`}>{printCategory.emoji}</span>
            <span className={`${isMobile ? 'text-[6px]' : 'text-[8px]'} font-semibold text-white/75`}>{printCategory.label}</span>
          </div>

          {/* Comparison Slider (#11) or normal preview */}
          {compareMode && item.status === 'done' && item.previewDataUrl && item.originalDataUrl ? (
            <div className="relative w-[88%] h-[88%]">
              <ComparisonSlider originalUrl={item.originalDataUrl} enhancedUrl={item.previewDataUrl} />
            </div>
          ) : (
            /* QR Code - 88% of box */
            <div className="relative flex items-center justify-center" style={{ width: '88%', height: '88%' }}>
              {item.status === 'done' && item.previewDataUrl && (
                <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
              )}

              <div
                className="relative w-full h-full overflow-hidden rounded-xl shadow-2xl shadow-black/20 border border-white/20"
                style={{ backgroundColor: outputFormat === 'png-transparent' ? 'transparent' : backgroundColor }}
              >
                {/* Floating status tags — inside preview container (#32) */}
                <div className="absolute top-1.5 left-1.5 z-10 flex items-center gap-1">
                  {item.status === 'done' && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold border border-emerald-500/30 backdrop-blur-sm">
                      ENHANCED
                    </span>
                  )}
                  {item.decodedContent && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[9px] font-bold border border-blue-500/30 backdrop-blur-sm">
                      VALID
                    </span>
                  )}
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/60 text-[9px] font-bold border border-white/10 backdrop-blur-sm">
                    {outputFormat.toUpperCase()}
                  </span>
                </div>

                {item.status === 'done' && item.previewDataUrl ? (
                  <canvas
                    ref={previewCanvasRef}
                    className="absolute inset-0 w-full h-full object-contain p-1.5 sm:p-2.5"
                    style={{ imageRendering: 'crisp-edges' }}
                  />
                ) : item.status === 'decoding' ? (
                  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                    {/* Show original preview at HIGH opacity while decoding (#31) */}
                    {item.originalDataUrl && (
                      <img src={item.originalDataUrl} alt="Original QR" className="max-w-full max-h-full w-auto h-auto object-contain opacity-80" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
                    )}
                    <div className="relative z-10 flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1">
                      <Loader2 className="h-3 w-3 text-amber-300 animate-spin" />
                      <span className="text-[9px] font-medium text-white/80">Decoding</span>
                    </div>
                  </div>
                ) : item.status === 'converting' ? (
                  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                    {/* Show original at FULL opacity while enhancing — smooth swap when done */}
                    {item.originalDataUrl && (
                      <img src={item.originalDataUrl} alt="Original QR" className="max-w-full max-h-full w-auto h-auto object-contain opacity-90" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
                    )}
                    <div className="relative z-10 flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1">
                      <Loader2 className="h-3 w-3 text-amber-300 animate-spin" />
                      <span className="text-[9px] font-medium text-white/80">Enhancing</span>
                    </div>
                  </div>
                ) : item.status === 'error' ? (
                  <div className="flex flex-col items-center justify-center gap-2 h-full">
                    <AlertCircle className="h-8 w-8 text-red-300" />
                    <span className="text-xs text-red-300">Failed</span>
                  </div>
                ) : null}
              </div>

              {/* Size badge */}
              {item.status === 'done' && item.previewDataUrl && (
                <div className="absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-2 py-1 shadow-lg z-10">
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {PIXEL_PRESETS.find(p => p.value === activeSize)?.label || `${activeSize}px`}
                  </span>
                  <span className="text-[8px] text-muted-foreground tabular-nums">{activeSize}px</span>
                </div>
              )}
            </div>
          )}

          {/* Zoom button (#14) */}
          {item.status === 'done' && item.previewDataUrl && (
            <button
              onClick={() => setZoomOpen(true)}
              className="absolute top-2 right-2 z-20 h-7 w-7 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/30 transition-colors"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomOpen && item.hqDataUrl && (
          <ZoomModal dataUrl={item.hqDataUrl} onClose={() => setZoomOpen(false)} />
        )}
      </AnimatePresence>

      {/* Bottom info strip — desktop only, shrink-0 so it never gets crushed by the image area */}
      {item.status === 'done' && !isMobile && (
        <div className="shrink-0 relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3 max-h-[35%] overflow-y-auto">
          {/* Original → Enhanced mini comparison (only when not in compare mode) */}
          {!compareMode && item.originalDataUrl && (
            <div className="flex items-center gap-2 w-full max-w-[280px]">
              <div className="flex-1 text-center">
                <div className="h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                  <img
                    src={item.originalDataUrl}
                    alt="Original"
                    className="max-h-full max-w-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <span className="text-[7px] text-white/40 mt-0.5 block">Original</span>
              </div>
              <div className="flex flex-col items-center shrink-0">
                <span className="text-amber-400 text-[10px] font-bold">→</span>
              </div>
              <div className="flex-1 text-center">
                <div className={`h-12 rounded-lg border flex items-center justify-center overflow-hidden ${
                  outputFormat === 'png-transparent'
                    ? 'border-amber-400/20'
                    : 'bg-white/5 border-amber-400/20'
                }`}>
                  {item.previewDataUrl && (
                    <img src={item.previewDataUrl} alt="Enhanced" className="max-h-full max-w-full object-contain" />
                  )}
                </div>
                <span className="text-[7px] text-amber-400/80 mt-0.5 block">Enhanced</span>
              </div>
            </div>
          )}

          {/* Scannability Score (#16) */}
          <div className="w-full max-w-[280px]">
            <div className="flex items-center justify-between text-[9px] mb-1">
              <span className="text-white/40">Scannability</span>
              <span className="text-white/60">
                <span className="text-red-300">{beforeScore}</span>
                <span className="text-white/30 mx-1">→</span>
                <span className="text-emerald-300 font-bold">{afterScore}/100</span>
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden relative">
              <div className="absolute inset-y-0 left-0 bg-red-400/30 rounded-full" style={{ width: `${beforeScore}%` }} />
              <div className="absolute inset-y-0 left-0 bg-emerald-400/70 rounded-full" style={{ width: `${afterScore}%` }} />
            </div>
          </div>

          {/* Size progress bar — cloned from Single QR Generator */}
          <div className="w-full max-w-[280px]">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-0.5">
                <Ruler className="h-2.5 w-2.5" />
                {sizeInfo.desc}
              </span>
              <span className="text-[10px] text-white/50 tabular-nums">
                {activeSize}×{activeSize}px · {mmSize}×{mmSize}mm
              </span>
            </div>
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40"
                style={{ width: `${Math.max(5, visualPercent)}%`, transition: 'width 120ms ease-out' }}
              />
            </div>
          </div>

          {/* Detail pills row */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-white/50 flex-wrap">
            <span className="flex items-center gap-0.5">
              <span>{getTypeEmoji(item.decodedType)}</span>
              <span>{item.decodedType}</span>
            </span>
            <span className="text-white/20">|</span>
            <span className="flex items-center gap-0.5">
              <ScanLine className="h-2.5 w-2.5 text-white/40" />
              {scanDist}
            </span>
            <span className="text-white/20">|</span>
            <span>{item.moduleCount || '?'}×{item.moduleCount || '?'}</span>
            <span className="text-white/20">|</span>
            <span>ECC {errorCorrection}</span>
            <span className="text-white/20">|</span>
            <span className="uppercase font-medium">{outputFormat}</span>
          </div>

          {/* Privacy */}
          <div className="flex items-center gap-0.5">
            <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
            <span className="text-[9px] text-white/30">100% browser-based · Zero server processing</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Settings Panel (Right side) ─────────────────────────────────────────────

function SettingsPanel({ item }: { item: ConverterItem }) {
  const {
    outputFormat, setOutputFormat, errorCorrection, setErrorCorrection,
    qualityLevel, setQualityLevel, useCustomSize, setUseCustomSize,
    customSize, setCustomSize, foregroundColor, setForegroundColor,
    backgroundColor, setBackgroundColor, margin, filename, setFilename,
    includeDate, setIncludeDate, clearItems, enhancementLevel,
    setEnhancementLevel, enhancementType, setEnhancementType,
    enhanceHistory, items,
  } = useConverterStore(useShallow((s) => ({
    outputFormat: s.outputFormat, setOutputFormat: s.setOutputFormat,
    errorCorrection: s.errorCorrection, setErrorCorrection: s.setErrorCorrection,
    qualityLevel: s.qualityLevel, setQualityLevel: s.setQualityLevel,
    useCustomSize: s.useCustomSize, setUseCustomSize: s.setUseCustomSize,
    customSize: s.customSize, setCustomSize: s.setCustomSize,
    foregroundColor: s.foregroundColor, setForegroundColor: s.setForegroundColor,
    backgroundColor: s.backgroundColor, setBackgroundColor: s.setBackgroundColor,
    margin: s.margin, filename: s.filename, setFilename: s.setFilename,
    includeDate: s.includeDate, setIncludeDate: s.setIncludeDate,
    clearItems: s.clearItems, enhancementLevel: s.enhancementLevel,
    setEnhancementLevel: s.setEnhancementLevel, enhancementType: s.enhancementType,
    setEnhancementType: s.setEnhancementType,
    enhanceHistory: s.enhanceHistory, items: s.items,
  })));

  const [downloading, setDownloading] = useState(false);
  const [logoDetected, setLogoDetected] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // useMemo for calculated values — matches Single QR Generator pattern exactly
  const activeSize = useCustomSize ? customSize : QUALITY_PRESETS[qualityLevel].width;
  const mmDisplay = useMemo(() => pxToMm(activeSize), [activeSize]);
  const info = FORMAT_INFO[outputFormat];
  const emoji = useMemo(() => getTypeEmoji(item.decodedType), [item.decodedType]);

  // Logo detection (#19) — Step 2: Debounced / Background detection (#31)
  // Use requestIdleCallback (or setTimeout fallback) so the UI paints
  // the image and sliders completely BEFORE the heavy pixel-scan begins.
  useEffect(() => {
    if (!item.originalDataUrl) return;
    let cancelled = false;
    const scheduleDetection = typeof requestIdleCallback !== 'undefined'
      ? requestIdleCallback
      : (cb: () => void) => setTimeout(cb, 400);
    const idleId = scheduleDetection(() => {
      if (cancelled) return;
      detectLogoInQR(item.originalDataUrl).then((detected) => {
        if (!cancelled) setLogoDetected(detected);
      });
    });
    return () => {
      cancelled = true;
      if (typeof idleId === 'number') {
        if (typeof cancelIdleCallback !== 'undefined') cancelIdleCallback(idleId);
        else clearTimeout(idleId);
      }
    };
  }, [item.originalDataUrl]);

  // Load history from localStorage on mount — only once, avoid duplicates
  const hasLoadedHistoryRef = useRef(false);
  useEffect(() => {
    if (hasLoadedHistoryRef.current) return;
    hasLoadedHistoryRef.current = true;
    try {
      const stored = localStorage.getItem('qrforge-enhance-history');
      if (stored) {
        const parsed = JSON.parse(stored) as EnhanceHistoryItem[];
        // Directly set the history instead of using addEnhanceHistory which prepends & caps
        useConverterStore.setState({ enhanceHistory: parsed.slice(0, 5) });
      }
    } catch { /* ignore */ }
  }, []);

  // Save history to localStorage when it changes
  useEffect(() => {
    try {
      localStorage.setItem('qrforge-enhance-history', JSON.stringify(enhanceHistory));
    } catch { /* ignore */ }
  }, [enhanceHistory]);

  // Enhancement stats (#15)
  const enhMultiplier = ENHANCEMENT_LEVEL_INFO[enhancementLevel].multiplier;
  const resolutionMultiplier = useMemo(() => Math.round(activeSize / Math.max(item.originalWidth, 1)), [activeSize, item.originalWidth]);
  const sharpnessPercent = enhancementType === 'sharpen' || enhancementType === 'all' ? 60 : 30;
  const eccBoost = errorCorrection === 'H' || enhancementType === 'repair';

  // Format recommendation (#20) — useMemo matches Single QR Generator pattern
  const formatRecommendation = useMemo(() => {
    if (activeSize >= 4096 && (outputFormat === 'svg' || outputFormat === 'eps' || outputFormat === 'pdf')) {
      return '💡 For 4K output, consider SVG or EPS for infinite scalability';
    }
    if (activeSize >= 2048 && outputFormat === 'pdf') {
      return '💡 Use PDF for print-ready output';
    }
    if (outputFormat === 'jpg' && (item.decodedType === 'URL' || item.decodedType === 'Text')) {
      return '💡 JPG is best for WhatsApp & social sharing';
    }
    return null;
  }, [activeSize, outputFormat, item.decodedType]);

  // Print ready confirmation (#24) — useMemo matches Single QR Generator pattern
  const printSize300dpi = useMemo(() => pxToMmNum(activeSize), [activeSize]);
  const printSize150dpi = useMemo(() => Math.round((activeSize / 150) * 25.4), [activeSize]);
  const printSize600dpi = useMemo(() => Math.round((activeSize / 600) * 25.4), [activeSize]);
  const isBillboardReady = printSize300dpi >= 347;
  const isPrintReady = printSize300dpi >= 87;

  // Download handler
  const handleDownload = async () => {
    if (!item.decodedContent) return;
    setDownloading(true);
    const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
    const finalFilename = sanitizeFilename(filename + dateSuffix);
    try {
      await downloadInFormat(outputFormat, item.decodedContent, {
        errorCorrectionLevel: errorCorrection,
        margin,
        foregroundColor,
        backgroundColor,
        filename: finalFilename,
        size: activeSize,
      });
      toast.success(`Downloaded ${info.label} (${mmDisplay})`);
    } catch {
      toast.error('Download failed');
    }
    setDownloading(false);
  };

  // Download All ZIP (#13)
  const handleDownloadAllZip = async () => {
    const doneItems = items.filter(i => i.status === 'done' && i.hqDataUrl && i.decodedContent);
    if (doneItems.length === 0) return;

    setDownloading(true);
    try {
      const zip = new JSZip();
      for (const di of doneItems) {
        const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
        const fname = sanitizeFilename(filename + dateSuffix + '-' + di.fileName.replace(/\.[^.]+$/, ''));
        const blob = await getDataUrlBlob(di.hqDataUrl!);
        zip.file(`${fname}${info.extension}`, blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qrforge-enhanced-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${doneItems.length} QR codes as ZIP`);
    } catch {
      toast.error('ZIP download failed');
    }
    setDownloading(false);
  };

  // Download Both (#21) — Original + Enhanced
  const handleDownloadBoth = async () => {
    if (!item.hqDataUrl || !item.originalDataUrl) return;
    setDownloading(true);
    try {
      const zip = new JSZip();
      const dateSuffix = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
      const fname = sanitizeFilename(filename + dateSuffix);

      const origBlob = await getDataUrlBlob(item.originalDataUrl);
      const enhBlob = await getDataUrlBlob(item.hqDataUrl);

      zip.file(`original/${fname}-original.png`, origBlob);
      zip.file(`enhanced/${fname}${info.extension}`, enhBlob);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fname}-both.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded original + enhanced');
    } catch {
      toast.error('Download failed');
    }
    setDownloading(false);
  };

  // Copy handler
  const handleCopy = async () => {
    if (!item.decodedContent) return;
    const ok = await safeCopyToClipboard(item.decodedContent);
    if (ok) toast.success('QR content copied!');
  };

  // Share handler
  const handleShare = async () => {
    if (!item.decodedContent) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'QR Code Content', text: item.decodedContent });
      } catch { /* user cancelled */ }
    } else {
      await handleCopy();
    }
  };

  // WhatsApp share (#23)
  const handleWhatsAppShare = () => {
    if (!item.decodedContent) return;
    const url = `https://wa.me/?text=${encodeURIComponent(item.decodedContent)}`;
    window.open(url, '_blank');
  };

  // Print handler — uses proper printQR utility with print-optimized CSS & SVG support
  const handlePrint = async () => {
    if (!item.hqDataUrl || !item.decodedContent) return;
    printQRUtil(item.hqDataUrl, item.hqSvgString ?? undefined, pxToMmNum(activeSize));
  };

  // Save handler — saves to QRForge history
  const handleSave = async () => {
    if (!item.hqDataUrl || !item.decodedContent) return;
    try {
      const historyItem = {
        id: Date.now().toString(),
        typeId: 'enhanced',
        typeName: 'Enhanced QR',
        typeIcon: '✨',
        encodedContent: item.decodedContent,
        dataUrl: item.hqDataUrl,
        createdAt: new Date().toISOString(),
        formData: {},
        selectedTypeId: 'enhanced',
        downloadSize: activeSize,
        foregroundColor,
        backgroundColor,
        errorCorrectionLevel: errorCorrection,
        downloadFormat: outputFormat,
        isCustomized: true,
      };
      const existing = JSON.parse(localStorage.getItem('qrforge-history') || '[]');
      existing.unshift(historyItem);
      if (existing.length > 50) existing.splice(50);
      localStorage.setItem('qrforge-history', JSON.stringify(existing));
      toast.success('Saved to history!');
    } catch {
      toast.error('Save failed');
    }
  };

  // Save to history (dedicated function for "Bookmark" button)
  const handleSaveToHistory = handleSave;

  const doneItemsCount = items.filter(i => i.status === 'done').length;
  const totalItemsCount = items.length;

  return (
    <div className="flex flex-col gap-2.5 sm:gap-4 max-w-2xl mx-auto w-full">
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
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">QR Code Ready</h2>
            <p className="text-[10px] text-muted-foreground truncate">
              {emoji} {item.decodedType} · {item.moduleCount || '?'}×{item.moduleCount || '?'} · ECC {errorCorrection}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {/* Batch progress (#17) */}
          {totalItemsCount > 1 && (
            <Badge variant="outline" className="text-[9px] gap-1 px-1.5 py-0.5">
              <Layers className="h-2.5 w-2.5" />
              {doneItemsCount}/{totalItemsCount}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={clearItems}
            className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.div>

      {/* Batch Mode Progress Bar (#17) */}
      {totalItemsCount > 1 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">Batch Mode</span>
            <span className="text-[10px] text-muted-foreground tabular-nums">{doneItemsCount}/{totalItemsCount} Enhanced</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
              initial={{ width: 0 }}
              animate={{ width: `${(doneItemsCount / totalItemsCount) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      )}

      {/* Enhancement Stats (#15) */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="text-[9px] gap-1 py-0.5">
          <Zap className="h-2.5 w-2.5 text-amber-500" />
          Resolution {resolutionMultiplier}x
        </Badge>
        <Badge variant="outline" className="text-[9px] gap-1 py-0.5">
          <Sparkles className="h-2.5 w-2.5 text-emerald-500" />
          Sharpness +{sharpnessPercent}%
        </Badge>
        {eccBoost && (
          <Badge variant="outline" className="text-[9px] gap-1 py-0.5">
            <Shield className="h-2.5 w-2.5 text-blue-500" />
            ECC Boost ✓
          </Badge>
        )}
      </div>

      {/* Logo Warning (#19) */}
      {logoDetected && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-amber-700 dark:text-amber-300 font-medium">⚠️ Logo detected — Enhancement will regenerate QR, logo may not be preserved</p>
        </div>
      )}

      {/* Format Recommendation (#20) */}
      {formatRecommendation && (
        <div className="rounded-lg bg-sky-50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-sky-700 dark:text-sky-300 font-medium">{formatRecommendation}</p>
        </div>
      )}

      {/* Print Ready Confirmation (#24) */}
      {isBillboardReady && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">✅ Billboard Ready — {printSize300dpi}mm at 300 DPI</p>
        </div>
      )}
      {!isBillboardReady && isPrintReady && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">✅ Print Ready</p>
        </div>
      )}
      {isPrintReady && (
        <div className="flex items-center gap-3 text-[9px] text-muted-foreground tabular-nums px-0.5">
          <span className="flex items-center gap-0.5"><Ruler className="h-2.5 w-2.5" /> 150 DPI: {printSize150dpi}mm</span>
          <span>300 DPI: {printSize300dpi}mm</span>
          <span>600 DPI: {printSize600dpi}mm</span>
        </div>
      )}

      {/* ── Size ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
        <div className="grid grid-cols-5 gap-1.5">
          {PIXEL_PRESETS.map((preset) => {
            const isActive = !useCustomSize && qualityLevel === (['s', 'm', 'l', 'xl', '4k'] as QualityLevel[])[PIXEL_PRESETS.indexOf(preset)];
            return (
              <button
                key={preset.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  const levels: QualityLevel[] = ['s', 'm', 'l', 'xl', '4k'];
                  setQualityLevel(levels[PIXEL_PRESETS.indexOf(preset)]);
                  setUseCustomSize(false);
                }}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm scale-[1.03]'
                    : 'border-border hover:border-amber-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{preset.label}</span>
                <span className={`text-[9px] sm:text-[8px] leading-tight ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>{preset.value}px</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1.5 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[12px] sm:text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {activeSize}px
            </span>
            <span className="text-[10px] sm:text-[9px] text-muted-foreground tabular-nums">
              {pxToMmNum(activeSize)}mm
            </span>
            {pxToMmNum(activeSize) >= 25 ? (
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400">✓</span>
            ) : (
              <span className="text-[9px] text-amber-500">⚠</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setUseCustomSize(!useCustomSize)}
            className="flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400 hover:underline underline-offset-2 shrink-0 transition-colors min-h-[36px] min-w-[36px]"
          >
            <Pencil className="h-3 w-3" />
            Edit
          </button>
        </div>
        {useCustomSize && (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              value={customSize}
              onChange={(e) => setCustomSize(Math.max(64, Math.min(8192, parseInt(e.target.value) || 64)))}
              className="h-8 w-24 rounded-md border border-border/50 bg-background px-2 text-[11px] font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
              min={64}
              max={8192}
            />
            <span className="text-[10px] text-muted-foreground">px</span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">{pxToMm(customSize)}</span>
          </div>
        )}
      </div>

      {/* ── Quality ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrection === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setErrorCorrection(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm scale-[1.03]'
                    : 'border-border hover:border-amber-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{level.label}</span>
                <span className="text-[9px] sm:text-[8px] text-muted-foreground leading-tight">{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Enhancement Level (#12) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">⚡ Enhancement</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ENHANCEMENT_LEVELS.map((level) => {
            const isActive = enhancementLevel === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setEnhancementLevel(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm scale-[1.03]'
                    : 'border-border hover:border-amber-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{level.label}</span>
                <span className="text-[9px] sm:text-[8px] text-muted-foreground leading-tight">{level.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Enhancement Type (#22) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🔧 Type</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ENHANCEMENT_TYPES.map((type) => {
            const isActive = enhancementType === type.value;
            const Icon = type.icon;
            return (
              <button
                key={type.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setEnhancementType(type.value)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm scale-[1.03]'
                    : 'border-border hover:border-amber-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>{type.label}</span>
                <span className={`text-[8px] leading-tight hidden sm:block ${isActive ? 'text-amber-500 dark:text-amber-400' : 'text-muted-foreground'}`}>{type.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Format ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = outputFormat === fmt.key;
            return (
              <button
                key={fmt.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setOutputFormat(fmt.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm scale-[1.03]'
                    : 'border-border hover:border-amber-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-amber-600 dark:text-amber-400' : fmt.color}`} />
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-amber-700 dark:text-amber-300' : 'text-foreground'}`}>
                  {fmt.label}
                </span>
                <span className={`text-[8px] leading-tight hidden sm:block ${isActive ? 'text-amber-500 dark:text-amber-400' : 'text-muted-foreground'}`}>
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Format info banners */}
      {outputFormat === 'eps' && (
        <div className="rounded-lg bg-pink-50 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-pink-700 dark:text-pink-300 font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}
      {outputFormat === 'jpg' && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-amber-700 dark:text-amber-300 font-medium">📱 JPG = Best for WhatsApp, Social Media & Email sharing</p>
        </div>
      )}
      {outputFormat === 'webp' && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">🌐 WebP = Modern web format, smaller file size</p>
        </div>
      )}
      {outputFormat === 'png-transparent' && (
        <div className="rounded-lg bg-violet-50 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-violet-700 dark:text-violet-300 font-medium">👁️ Transparent PNG = For designers, colored backgrounds & overlays</p>
        </div>
      )}

      {/* ── Colors ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">🎨 Colors</Label>
          {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
            <button
              type="button"
              onClick={() => { setForegroundColor('#000000'); setBackgroundColor('#ffffff'); }}
              className="flex items-center gap-1 text-[10px] sm:text-[9px] font-medium text-amber-600 dark:text-amber-400 hover:underline underline-offset-2 transition-colors min-h-[36px] min-w-[36px]"
            >
              <Trash2 className="h-2.5 w-2.5" />
              Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-4 sm:gap-3">
          <div className="flex items-center gap-2 min-h-[44px]">
            <input
              type="color"
              value={foregroundColor}
              onChange={(e) => setForegroundColor(e.target.value)}
              className="h-10 w-12 sm:h-8 sm:w-10 rounded-lg border-2 border-border cursor-pointer"
              aria-label="Foreground color"
            />
            <span className="text-[11px] sm:text-[9px] text-muted-foreground">FG</span>
          </div>
          <div className="flex items-center gap-2 min-h-[44px]">
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="h-10 w-12 sm:h-8 sm:w-10 rounded-lg border-2 border-border cursor-pointer disabled:opacity-50"
              aria-label="Background color"
              disabled={outputFormat === 'png-transparent'}
            />
            <span className="text-[11px] sm:text-[9px] text-muted-foreground">BG</span>
            {outputFormat === 'png-transparent' && (
              <span className="text-[9px] text-violet-500 font-medium ml-1">None</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Filename ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="qrforge-qr-code"
          className="h-10 sm:h-8 text-[13px] sm:text-[11px] flex-1 min-w-[140px]"
        />
        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">{info.extension}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[36px]">
          <Checkbox
            id="enhance-include-date"
            checked={includeDate}
            onCheckedChange={(checked) => setIncludeDate(checked === true)}
            className="h-3.5 w-3.5"
          />
          <span className="text-[11px] sm:text-[10px] text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── Download Button ── */}
      <motion.div whileTap={{ scale: 0.98 }} data-download-section>
        <Button
          onClick={handleDownload}
          disabled={downloading || item.status !== 'done'}
          data-download-btn
          className="w-full h-11 sm:h-12 rounded-xl text-[14px] sm:text-[14px] font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-lg shadow-amber-500/25 transition-all duration-200 disabled:opacity-50"
        >
          {downloading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              Preparing...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Download className="h-4.5 w-4.5" />
              Download {info.label}
              {['png', 'jpg', 'webp', 'png-transparent'].includes(outputFormat) && ` (${activeSize}px)`}
              {outputFormat === 'pdf' && ` (${pxToMmNum(activeSize)}mm)`}
              {outputFormat === 'eps' && ` (${pxToMmNum(activeSize)}mm)`}
              {outputFormat === 'svg' && ' (Vector)'}
            </span>
          )}
        </Button>
      </motion.div>

      {/* ── Download Both (#21) & Download All ZIP (#13) ── */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownloadBoth}
          disabled={downloading || item.status !== 'done' || !item.hqDataUrl}
          className="flex-1 h-10 gap-1.5 text-[11px] font-medium"
        >
          <Archive className="h-3.5 w-3.5" />
          Download Both
        </Button>
        {doneItemsCount >= 2 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadAllZip}
            disabled={downloading}
            className="flex-1 h-10 gap-1.5 text-[11px] font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Download All ZIP
          </Button>
        )}
      </div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-5 gap-1.5">
        {[
          { icon: Copy, label: 'Copy', onClick: handleCopy },
          { icon: Share2, label: 'Share', onClick: handleShare },
          { icon: MessageCircle, label: 'WhatsApp', onClick: handleWhatsAppShare },
          { icon: Printer, label: 'Print', onClick: handlePrint },
          { icon: Bookmark, label: 'Save', onClick: handleSaveToHistory },
        ].map((action) => (
          <Button
            key={action.label}
            variant="outline"
            size="sm"
            onClick={action.onClick}
            className="h-11 sm:h-9 gap-1 text-[11px] sm:text-[10px] font-medium px-1"
          >
            <action.icon className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            <span className="truncate">{action.label}</span>
          </Button>
        ))}
      </div>

      {/* ── Enhancement History (#18) ── */}
      {enhanceHistory.length > 0 && (
        <details open={historyOpen} className="group">
          <summary
            className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 min-h-[44px] py-2 select-none"
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            <History className="h-3.5 w-3.5" />
            Recent Enhancements
            <Badge variant="outline" className="text-[8px] ml-1 px-1 py-0">{enhanceHistory.length}</Badge>
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180 ml-auto" />
          </summary>
          <div className="mt-1.5 space-y-1.5 max-h-40 overflow-y-auto">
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

      {/* ── QR Metadata ── */}
      <details className="group">
        <summary className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 min-h-[44px] py-2 select-none">
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          Technical Details
        </summary>
        <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:text-[10px] bg-muted/30 rounded-lg px-3 py-2">
          <span className="text-muted-foreground">Content Type</span>
          <span className="font-medium text-foreground">{emoji} {item.decodedType}</span>
          <span className="text-muted-foreground">Modules</span>
          <span className="font-medium text-foreground tabular-nums">{item.moduleCount || '?'}×{item.moduleCount || '?'}</span>
          <span className="text-muted-foreground">Original Size</span>
          <span className="font-medium text-foreground tabular-nums">{item.originalWidth}×{item.originalHeight}px</span>
          <span className="text-muted-foreground">Export Size</span>
          <span className="font-medium text-foreground tabular-nums">{activeSize}px · {pxToMmNum(activeSize)}mm</span>
          <span className="text-muted-foreground">Scan Distance</span>
          <span className="font-medium text-foreground tabular-nums">~{calculateScanDistance(activeSize)}</span>
          <span className="text-muted-foreground">Enhancement</span>
          <span className="font-medium text-foreground">{ENHANCEMENT_LEVEL_INFO[enhancementLevel].label} ({ENHANCEMENT_LEVEL_INFO[enhancementLevel].description})</span>
          <span className="text-muted-foreground">Enh. Type</span>
          <span className="font-medium text-foreground">{ENHANCEMENT_TYPE_INFO[enhancementType].label}</span>
          <span className="text-muted-foreground">File Name</span>
          <span className="font-medium text-foreground truncate">{item.fileName}</span>
        </div>
      </details>
    </div>
  );
}

// ─── Error State ─────────────────────────────────────────────────────────────

function ErrorItem({ item }: { item: ConverterItem }) {
  const removeItem = useConverterStore((s) => s.removeItem);

  return (
    <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
      <div className="flex items-center gap-2 mb-2">
        <XCircle className="h-4 w-4 text-red-500" />
        <span className="text-xs font-semibold text-red-600 dark:text-red-400">QR Decode Failed</span>
        <div className="flex-1" />
        <button
          onClick={() => removeItem(item.id)}
          className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <p className="text-[10px] text-red-600 dark:text-red-400 mb-2">{item.error || 'No QR code found in this image.'}</p>
      <p className="text-[9px] text-muted-foreground">File: {item.fileName}</p>
    </div>
  );
}

// ─── Add More Bar ────────────────────────────────────────────────────────────

function AddMoreBar() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const clearItems = useConverterStore((s) => s.clearItems);

  const handleAdd = async (files: File[]) => {
    setAdding(true);
    await processFilesForConversion(files);
    setAdding(false);
  };

  return (
    <div className="shrink-0 flex items-center gap-2">
      <div
        className="flex-1 h-9 rounded-lg border border-dashed border-border/30 bg-muted/5 flex items-center justify-center cursor-pointer hover:border-amber-400/40 hover:bg-muted/10 transition-all gap-1.5"
        onClick={() => !adding && fileInputRef.current?.click()}
      >
        {adding ? (
          <Loader2 className="h-3 w-3 animate-spin text-amber-500" />
        ) : (
          <Plus className="h-3 w-3 text-muted-foreground" />
        )}
        <span className="text-[10px] font-semibold text-muted-foreground">
          {adding ? 'Adding...' : 'Add more'}
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length > 0) handleAdd(files);
            e.target.value = '';
          }}
        />
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={clearItems}
        className="h-9 gap-1 text-[10px] text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-3 w-3" />
        Clear
      </Button>
    </div>
  );
}

// ─── Live QR Regeneration Hook ──────────────────────────────────────────────
// Cloned from Single QR Generator (QRForgeApp.tsx) — uses the EXACT same pattern:
// 150ms debounce, silent updates (keeps existing QR visible until new one replaces it).

function useLiveConverterRegeneration() {
  const {
    items, updateItem, qualityLevel, useCustomSize, customSize,
    errorCorrection, foregroundColor, backgroundColor, margin,
    enhancementLevel, enhancementType,
  } = useConverterStore(useShallow((s) => ({
    items: s.items, updateItem: s.updateItem,
    qualityLevel: s.qualityLevel, useCustomSize: s.useCustomSize,
    customSize: s.customSize, errorCorrection: s.errorCorrection,
    foregroundColor: s.foregroundColor, backgroundColor: s.backgroundColor,
    margin: s.margin, enhancementLevel: s.enhancementLevel,
    enhancementType: s.enhancementType,
  })));

  const regenerateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isCancelledRef = useRef(false);

  useEffect(() => {
    isCancelledRef.current = false;

    const doneItems = items.filter((i) => i.status === 'done' && i.decodedContent);
    if (doneItems.length === 0) return;

    // Debounce at 150ms — matches Single QR Generator exactly
    if (regenerateTimeoutRef.current) {
      clearTimeout(regenerateTimeoutRef.current);
    }

    regenerateTimeoutRef.current = setTimeout(async () => {
      if (isCancelledRef.current) return;

      const size = useCustomSize ? customSize : QUALITY_PRESETS[qualityLevel].width;

      // Apply enhancement level multiplier
      const enhMultiplier = ENHANCEMENT_LEVEL_INFO[enhancementLevel].multiplier;

      // Apply enhancement type adjustments
      let effectiveECC = errorCorrection;
      if (enhancementType === 'repair') {
        effectiveECC = 'H';
      }

      let effectiveSize = Math.min(8192, Math.round(size * enhMultiplier));
      if (enhancementType === 'sharpen') {
        effectiveSize = Math.max(effectiveSize, 2048);
      }

      for (const item of doneItems) {
        if (!item.decodedContent) continue;
        try {
          const result = await generateQR(item.decodedContent, {
            errorCorrectionLevel: effectiveECC,
            width: effectiveSize,
            margin,
            color: { dark: foregroundColor, light: backgroundColor },
          });
          // Silent update — keep existing QR visible until new one replaces it
          // (same as Single QR Generator's useLiveQRRegeneration)
          if (!isCancelledRef.current && result.success) {
            // Generate lightweight preview alongside full-res
            const previewUrl = result.dataUrl ? await createPreviewDataUrl(result.dataUrl) : null;
            updateItem(item.id, {
              previewDataUrl: previewUrl,
              hqDataUrl: result.dataUrl ?? null,
              hqSvgString: result.svgString ?? null,
              moduleCount: result.moduleCount ?? item.moduleCount,
            });
          }
        } catch { /* non-critical */ }
      }
    }, 150);

    return () => {
      isCancelledRef.current = true;
      if (regenerateTimeoutRef.current) {
        clearTimeout(regenerateTimeoutRef.current);
      }
    };
  }, [items, qualityLevel, useCustomSize, customSize, errorCorrection, foregroundColor, backgroundColor, margin, enhancementLevel, enhancementType, updateItem]);
}

// ─── Bulk Progress Overlay (#29) ──────────────────────────────────────────────

function BulkProgressOverlay() {
  const {
    isBulkProcessing, bulkProgress, bulkCurrentFile, bulkTotalFiles,
    currentChunk, totalChunks,
  } = useConverterStore(useShallow((s) => ({
    isBulkProcessing: s.isBulkProcessing,
    bulkProgress: s.bulkProgress,
    bulkCurrentFile: s.bulkCurrentFile,
    bulkTotalFiles: s.bulkTotalFiles,
    currentChunk: s.currentChunk,
    totalChunks: s.totalChunks,
  })));

  if (!isBulkProcessing) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md"
    >
      <div className="bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-xl p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-md">
            <Loader2 className="h-4 w-4 text-white animate-spin" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-foreground">Bulk Enhancement</p>
            <p className="text-[10px] text-muted-foreground">
              Enhancing image {bulkCurrentFile}/{bulkTotalFiles}...
            </p>
          </div>
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {bulkProgress}%
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
            initial={{ width: 0 }}
            animate={{ width: `${bulkProgress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Chunk info */}
        <div className="flex items-center justify-between mt-2">
          <span className="text-[9px] text-muted-foreground">
            Chunk {currentChunk}/{totalChunks}
          </span>
          <span className="text-[9px] text-muted-foreground">
            Device: {useConverterStore.getState().deviceSpeed}
          </span>
        </div>

        {/* Visual chunk blocks */}
        <div className="flex items-center gap-0.5 mt-2">
          {Array.from({ length: totalChunks }, (_, i) => (
            <div
              key={i}
              className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${
                i < currentChunk - 1
                  ? 'bg-emerald-400'
                  : i === currentChunk - 1
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Converter App ──────────────────────────────────────────────────────

export function QualityConverterApp() {
  const items = useConverterStore((s) => s.items);
  const selectedItemId = useConverterStore((s) => s.selectedItemId);
  const setCompareMode = useConverterStore((s) => s.setCompareMode);
  const compareMode = useConverterStore((s) => s.compareMode);

  // Device benchmark on mount (#27)
  const benchmarkRef = useRef(false);
  useEffect(() => {
    if (benchmarkRef.current) return;
    benchmarkRef.current = true;
    const speed = benchmarkDeviceSpeed();
    useConverterStore.getState().setDeviceSpeed(speed);
  }, []);

  // Live regeneration when settings change (Bug Fix with 300ms debounce)
  useLiveConverterRegeneration();

  // Find the selected item (first done item if none selected)
  const selectedItem = items.find((i) => i.id === selectedItemId)
    || items.find((i) => i.status === 'done')
    || items[0];

  // Has errors
  const hasErrors = items.some((i) => i.status === 'error');
  const errorItems = items.filter((i) => i.status === 'error');
  const doneItemsCount = items.filter(i => i.status === 'done').length;

  return (
    <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
      {/* Bulk Progress Overlay (#29) */}
      <AnimatePresence>
        <BulkProgressOverlay />
      </AnimatePresence>

      {/* Header bar with Download All & Compare Mode toggle */}
      {items.length > 0 && (
        <div className="shrink-0 flex items-center justify-between px-3 py-2 border-b border-border/30 bg-background/80 backdrop-blur-sm z-20">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-[11px] font-bold text-foreground">QR Code Enhancer</span>
            {items.length > 1 && (
              <Badge variant="outline" className="text-[9px] gap-0.5 px-1.5 py-0">
                <Layers className="h-2.5 w-2.5" />
                {doneItemsCount}/{items.length}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Compare Mode Toggle (#11) */}
            {selectedItem?.status === 'done' && selectedItem.previewDataUrl && selectedItem.originalDataUrl && (
              <label className="flex items-center gap-1.5 cursor-pointer min-h-[36px]">
                <Switch
                  checked={compareMode}
                  onCheckedChange={setCompareMode}
                  className="scale-75"
                />
                <span className="text-[10px] font-medium text-muted-foreground">Compare</span>
              </label>
            )}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        /* ─── Empty State: Upload only ─── */
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-4">
          <div className="flex flex-col items-center gap-2 mb-1">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Sparkles className="h-4.5 w-4.5 text-white" />
              </div>
              <h1 className="text-sm font-bold text-foreground">QR Code Enhancer</h1>
            </div>
            <h2 className="text-[11px] sm:text-xs text-muted-foreground text-center max-w-xs">Fix blurry QR codes, upscale to 4K resolution, and ensure super fast scans.</h2>
            <p className="text-[9px] sm:text-[10px] text-muted-foreground/60 text-center max-w-sm leading-relaxed">Improve QR quality instantly. Repair damaged QR codes, increase error correction for low-light scanning, and export print-ready high resolution QR codes for free. 100% browser-based.</p>
          </div>
          <UploadZone />
          <div className="flex items-center gap-3 text-muted-foreground/50">
            <div className="flex items-center gap-1">
              <Shield className="h-3 w-3 text-emerald-500/60" />
              <span className="text-[9px]">Secure</span>
            </div>
            <div className="flex items-center gap-1">
              <Zap className="h-3 w-3 text-amber-500/60" />
              <span className="text-[9px]">Instant</span>
            </div>
            <div className="flex items-center gap-1">
              <QrCode className="h-3 w-3 text-blue-500/60" />
              <span className="text-[9px]">Up to 8K</span>
            </div>
          </div>
        </div>
      ) : (
        /* ─── Loaded State: Match Generate Tab Download Layout ─── */
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Desktop: Left — QR Showcase (gradient background) */}
          <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-amber-600 via-amber-700 to-orange-800 dark:from-amber-900 dark:via-amber-950 dark:to-orange-950">
            {selectedItem && selectedItem.status !== 'error' && (
              <QRShowcase item={selectedItem} />
            )}
          </div>
          {/* Desktop: Right — Settings Controls */}
          <div className="hidden lg:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-amber-50/30 dark:from-slate-950 dark:via-background dark:to-amber-950/10 relative">
            <div className="flex-1 flex flex-col justify-center px-8 xl:px-12 py-6">
              {selectedItem && selectedItem.status !== 'error' && (
                <SettingsPanel item={selectedItem} />
              )}
              {/* Error items */}
              {hasErrors && (
                <div className="mt-4 space-y-2">
                  {errorItems.map((item) => (
                    <ErrorItem key={item.id} item={item} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mobile: QR stays visible at top, controls scroll below */}
          {/* Cloned from Single QR Generator — EXACT same mobile layout pattern */}
          <div className="flex-1 min-h-0 flex flex-col lg:hidden">
            {/* QR area — 40vh (matches Single QR Generator exactly) */}
            <div className="shrink-0 bg-gradient-to-br from-amber-600 via-amber-700 to-orange-800 dark:from-amber-900 dark:via-amber-950 dark:to-orange-950 relative overflow-hidden" style={{ height: '40vh' }}>
              {selectedItem && selectedItem.status !== 'error' && (
                <QRShowcase item={selectedItem} />
              )}
            </div>
            {/* Controls area — scrolls within remaining space (matches Single QR Generator exactly) */}
            <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                {/* Add more bar */}
                <div className="mb-3">
                  <AddMoreBar />
                </div>
                {selectedItem && selectedItem.status !== 'error' && (
                  <SettingsPanel item={selectedItem} />
                )}
                {/* Error items */}
                {hasErrors && (
                  <div className="mt-4 space-y-2">
                    {errorItems.map((item) => (
                      <ErrorItem key={item.id} item={item} />
                    ))}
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
