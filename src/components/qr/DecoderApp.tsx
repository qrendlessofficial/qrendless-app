'use client';

/**
 * QREndless - Universal Barcode to Code Decoder (v2 - WASM Powered)
 * Upload ANY barcode/QR code → convert to real code in multiple formats
 *
 * v2 upgrades over v1:
 *   - WASM Worker Pool: Zero main-thread blocking, smooth 60fps UI
 *   - 14 barcode formats: QR, Data Matrix, Aztec, PDF417, Code 128, EAN-13, etc.
 *   - Barcode format badge in UI showing detected format
 *   - White background downscale (shared with Scanner)
 *   - Deep code generation powered by decoder-store v2
 *   - No server fallback needed — WASM ZXing is superior
 */

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import {
  useDecoderStore,
  getCodeFormatLabel,
  getCodeFormatExtension,
  getBarcodeFormatLabel,
  is1DBarcode,
  generateCodeOutput,
  type CodeFormat,
  type QRContentType,
  type BarcodeFormat,
} from '@/lib/decoder-store';
import { generateQR, sanitizeFilename } from '@/lib/qr-generator';
import { getScannerPool } from '@/lib/worker-pool';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
  ABSOLUTE_MAX_DIM,
  MAX_CANVAS_BYTES,
} from '@/lib/scanner-store';
import {
  Upload,
  Code2,
  Copy,
  Check,
  Download,
  Zap,
  Shield,
  QrCode,
  CheckCircle2,
  Link2,
  Wifi,
  Mail,
  Phone,
  MapPin,
  User,
  MessageSquare,
  FileText,
  XCircle,
  Braces,
  FileCode,
  FileType,
  Terminal,
  ArrowRight,
  Barcode,
  Scan,
  Info,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';
import { trackQRScan } from '@/lib/analytics';

// ─── Type helpers ──────────────────────────────────────────────────────────

function getTypeIcon(type: QRContentType, size = 16) {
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

function getTypeLabel(type: QRContentType) {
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

function getTypeColor(type: QRContentType) {
  switch (type) {
    case 'url': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'email': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'phone': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'wifi': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'vcard': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'sms': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'geo': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'other': return 'bg-primary/10 text-primary dark:bg-primary/20';
    default: return 'bg-primary/10 text-primary dark:bg-primary/20';
  }
}

function getBarcodeFormatColor(format: BarcodeFormat) {
  if (format === 'QR_CODE') return 'bg-primary/10 text-primary dark:bg-primary/20';
  if (format === 'DATA_MATRIX') return 'bg-primary/10 text-primary dark:bg-primary/20';
  if (format === 'AZTEC') return 'bg-primary/10 text-primary dark:bg-primary/20';
  if (format === 'PDF_417') return 'bg-primary/10 text-primary dark:bg-primary/20';
  if (is1DBarcode(format)) return 'bg-primary/10 text-primary dark:bg-primary/20';
  return 'bg-primary/10 text-primary dark:bg-primary/20';
}

// ─── Image downscale with white background ──────────────────────────────────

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

function downscaleImage(img: HTMLImageElement, maxDim: number) {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;

  // For very large images (>4096px), use progressive downscaling
  if (srcW > 4096 || srcH > 4096) {
    const result = progressiveDownscale(img, maxDim, srcW, srcH);
    const ctx = result.canvas.getContext('2d', { willReadFrequently: true });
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
  if (ctx) {
    // White background — prevents transparent PNGs from becoming "gray sludge"
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  }
  return { canvas, width: w, height: h, ctx };
}

// ─── Code Syntax Highlighting (simple) ──────────────────────────────────────

function highlightCode(code: string, format: CodeFormat): string {
  let highlighted = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (format === 'json') {
    highlighted = highlighted
      .replace(/"([^"]+)":/g, '<span style="color:var(--primary)">"$1"</span>:')
      .replace(/: "([^"]*)"/g, ': <span style="color:var(--primary);opacity:0.7">"$1"</span>')
      .replace(/: (\d+)/g, ': <span style="color:var(--primary);opacity:0.6">$1</span>')
      .replace(/: (true|false|null)/g, ': <span style="color:var(--primary);opacity:0.5">$1</span>');
  } else if (format === 'html' || format === 'svg') {
    highlighted = highlighted
      .replace(/&lt;(\/?[\w-]+)/g, '&lt;<span style="color:var(--primary)">$1</span>')
      .replace(/([\w-]+)=/g, '<span style="color:var(--primary);opacity:0.8">$1</span>=')
      .replace(/"([^"]*)"/g, '<span style="color:var(--primary);opacity:0.7">"$1"</span>');
  } else if (format === 'css') {
    highlighted = highlighted
      .replace(/([\w-]+):/g, '<span style="color:var(--primary)">$1</span>:')
      .replace(/(\/\*.*?\*\/)/g, '<span style="color:var(--primary);opacity:0.4">$1</span>');
  } else if (format === 'python' || format === 'javascript') {
    highlighted = highlighted
      .replace(/(\/\/.*$|#.*$)/gm, '<span style="color:var(--primary);opacity:0.4">$1</span>')
      .replace(/\b(const|let|var|if|elif|else|switch|case|break|import|from|def|return|print|console|log|match|group|replace|json|urlparse)\b/g, '<span style="color:var(--primary)">$1</span>')
      .replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, '<span style="color:var(--primary);opacity:0.7">$&</span>')
      .replace(/\b(\d+)\b/g, '<span style="color:var(--primary);opacity:0.6">$1</span>');
  }

  return highlighted;
}

// ─── Clipboard utility ──────────────────────────────────────────────────────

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
  } catch (error) {
    console.warn('[DecoderApp] clipboard fallback failed:', error);
    return false;
  }
}

// ─── Format Data ────────────────────────────────────────────────────────────

interface FormatInfo {
  key: CodeFormat;
  label: string;
  icon: LucideIcon;
  desc: string;
  color: string;
}

const FORMAT_CARDS: FormatInfo[] = [
  { key: 'raw', label: 'Raw', icon: FileText, desc: 'Plain text', color: 'text-gray-500' },
  { key: 'json', label: 'JSON', icon: Braces, desc: 'Structured data', color: 'text-amber-500' },
  { key: 'svg', label: 'SVG', icon: Code2, desc: 'Vector image', color: 'text-orange-500' },
  { key: 'html', label: 'HTML', icon: FileCode, desc: 'Web page', color: 'text-red-500' },
  { key: 'base64', label: 'Base64', icon: FileType, desc: 'Data URL', color: 'text-purple-500' },
  { key: 'css', label: 'CSS', icon: Code2, desc: 'Stylesheet', color: 'text-blue-500' },
  { key: 'markdown', label: 'MD', icon: FileText, desc: 'Markdown', color: 'text-green-500' },
  { key: 'python', label: 'Python', icon: Terminal, desc: 'Script', color: 'text-yellow-600' },
  { key: 'javascript', label: 'JS', icon: Terminal, desc: 'Script', color: 'text-yellow-500' },
];

const FORMATS: CodeFormat[] = ['raw', 'json', 'svg', 'html', 'base64', 'css', 'markdown', 'python', 'javascript'];

// ─── Upload Zone ────────────────────────────────────────────────────────────

function UploadZone() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // INSTANT: Pre-warm worker pool on mount
  useEffect(() => { getScannerPool().preWarm(); }, []);

  const setContent = useDecoderStore((s) => s.setContent);
  const setQROutput = useDecoderStore((s) => s.setQROutput);
  const setOriginalImage = useDecoderStore((s) => s.setOriginalImage);
  const setError = useDecoderStore((s) => s.setError);
  const error = useDecoderStore((s) => s.error);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File too large. Max ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`);
      return;
    }

    setProcessing(true);
    setError(null);
    let objectUrl: string | null = null;

    try {
      const img = document.createElement('img');
      objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image.'));
        img.src = objectUrl as string;
      });

      // ── Smart Image Validation (canvas memory limit, no false positives) ──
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

      // Downscale with white background (prevents transparent PNG gray sludge)
      const { canvas, width, height, ctx } = downscaleImage(img, MAX_IMAGE_DIMENSION);
      if (!ctx) throw new Error('Canvas not available.');

      // ── PARALLEL SCAN: Race BarcodeDetector + Worker Pool ──
      const scanImageData = ctx.getImageData(0, 0, width, height);

      const bdPromise = (async () => {
        if (!('BarcodeDetector' in window)) return [] as Array<{ content: string; format: string; bounds: { x: number; y: number }[] }>;
        try {
          const bd = new BarcodeDetector({
            formats: ['qr_code', 'aztec', 'data_matrix', 'pdf417',
              'code_128', 'code_39', 'code_93',
              'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'codabar'],
          });
          const detected = await bd.detect(canvas);
          const formatMap: Record<string, string> = {
            'qr_code': 'QR_CODE', 'aztec': 'AZTEC', 'data_matrix': 'DATA_MATRIX',
            'pdf417': 'PDF_417', 'code_128': 'CODE_128', 'code_39': 'CODE_39',
            'code_93': 'CODE_93', 'ean_13': 'EAN_13', 'ean_8': 'EAN_8',
            'upc_a': 'UPC_A', 'upc_e': 'UPC_E', 'itf': 'ITF', 'codabar': 'CODABAR',
          };
          return detected.filter((b) => b.rawValue).map((b) => ({
            content: b.rawValue,
            format: formatMap[b.format] || b.format.toUpperCase(),
            bounds: b.cornerPoints?.length >= 4
              ? b.cornerPoints.map((pt) => ({ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 }))
              : [
                  { x: b.boundingBox.x, y: b.boundingBox.y },
                  { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y },
                  { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y + b.boundingBox.height },
                  { x: b.boundingBox.x, y: b.boundingBox.y + b.boundingBox.height },
                ],
          }));
        } catch (error) { console.warn('[DecoderApp] BarcodeDetector scan failed:', error); return [] as Array<{ content: string; format: string; bounds: { x: number; y: number }[] }>; }
      })();

      const workerPromise = getScannerPool().scan(scanImageData, width, height, false)
        .then(r => r.map((d) => ({ content: d.content, format: d.format, bounds: d.bounds })));

      // Race: first to find codes wins
      const raceResult = await Promise.race([
        bdPromise.then(r => ({ source: 'bd' as const, results: r })),
        workerPromise.then(r => ({ source: 'worker' as const, results: r })),
      ]);

      let results: Array<{ content: string; format: string; bounds: { x: number; y: number }[] }> = raceResult.results;
      if (results.length === 0) {
        // Wait for the other engine briefly
        const otherResult = raceResult.source === 'bd'
          ? await workerPromise
          : await bdPromise;
        results = otherResult;
      }

      if (results.length > 0) {
        const decoded = results[0];
        const barcodeFormat = (decoded.format || 'UNKNOWN') as BarcodeFormat;
        setContent(decoded.content, barcodeFormat);

        // Track decode event in GA4
        trackQRScan({ method: 'upload', tool: 'decoder' });

        // v47: Save the ACTUAL ORIGINAL uploaded file (not the downscaled canvas).
        // Previous code: canvas.toDataURL('image/png') → stored downscaled + white-flattened
        // version which destroyed transparent PNGs, custom colors, logos, dots.
        // Fix: Use FileReader to read the original file as data URL.
        try {
          const origDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('FileReader failed'));
            reader.readAsDataURL(file);
          });
          setOriginalImage(origDataUrl);
        } catch (error) { console.warn('[DecoderApp] originalImage extraction failed:', error); }

        // Re-generate QR from decoded content — ONLY for QR codes.
        if (barcodeFormat === 'QR_CODE' || barcodeFormat === 'DATA_MATRIX' || barcodeFormat === 'AZTEC' || barcodeFormat === 'PDF_417') {
          try {
            const dataBytes = new TextEncoder().encode(decoded.content).length;
            let qrResult: import('@/lib/qr-generator').QRGenerationResult | null = null;

            if (dataBytes <= 2331) {
              qrResult = await generateQR(decoded.content, {
                errorCorrectionLevel: 'M',
                width: 512,
              });
            } else if (dataBytes <= 2953) {
              qrResult = await generateQR(decoded.content, {
                errorCorrectionLevel: 'L',
                width: 512,
              });
            }

            if (qrResult?.success) {
              setQROutput(qrResult.dataUrl ?? null, qrResult.svgString ?? null);
            } else {
              setQROutput(null, null);
              setError(
                `Text too long for QR standard (max ~2,953 bytes, current: ${dataBytes.toLocaleString()} bytes). Code formats are still available below.`
              );
            }
          } catch (error) {
            console.warn('[DecoderApp] QR regeneration failed:', error);
            setQROutput(null, null);
          }
        } else {
          // 1D barcode — skip QR generation, clear QR output
          setQROutput(null, null);
        }
        return;
      }

      // No server fallback needed! WASM ZXing is more powerful than jsQR.
      setError('No barcode or QR code found. We support QR, Data Matrix, Aztec, PDF417, and 1D barcodes (EAN, UPC, Code 128, etc.).');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setProcessing(false);
    }
  }, [setContent, setQROutput, setOriginalImage, setError]);

  // Paste from clipboard support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file && !processing) processImage(file);
          return;
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [processImage, processing]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file) processImage(file);
        }}
        onClick={() => !processing && fileInputRef.current?.click()}
        className={`
          absolute inset-0 flex flex-col items-center justify-center gap-2
          cursor-pointer transition-all duration-300 p-3 sm:p-5
          rounded-2xl border-2 border-dashed
          ${processing ? 'pointer-events-none cursor-wait' : ''}
          ${dragActive
            ? 'border-primary bg-primary/5 dark:bg-primary/10 scale-[1.005]'
            : 'border-muted-foreground/25 bg-muted/20 hover:border-primary/60 hover:bg-primary/5 dark:bg-muted/10 dark:hover:border-primary/40 dark:hover:bg-primary/5'
          }
        `}
        role="button"
        tabIndex={0}
        aria-label="Upload barcode or QR code image"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        {processing ? (
          <div className="flex flex-col items-center gap-3 relative z-10">
            <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
            <div className="text-center">
              <p className="text-[11px] font-bold text-foreground">Decoding...</p>
              <p className="text-[8px] text-muted-foreground mt-0.5">WASM Worker Pool</p>
            </div>
          </div>
        ) : (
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
                  <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-primary' : 'fill-primary/60 dark:fill-primary/70'} />
                  <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-primary/80' : 'fill-primary/30 dark:fill-primary/50'} />
                </svg>
              </div>
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive ? 'bg-primary shadow-primary/40' : 'bg-primary shadow-primary/20'
              }`}>
                <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
              </div>
            </motion.div>

            <div className="text-center">
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                {dragActive ? 'Drop barcode image here' : 'Drop barcode image here, or browse'}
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
                QR codes, barcodes & screenshots
              </p>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processImage(file);
            e.target.value = '';
          }}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3"
            role="alert"
          >
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── QR Preview Showcase (Decoder) ────────────────────────────────────────────

function QRPreviewShowcase() {
  const qrDataUrl = useDecoderStore((s) => s.qrDataUrl);
  const barcodeFormat = useDecoderStore((s) => s.barcodeFormat);
  const detectedType = useDecoderStore((s) => s.detectedType);
  const content = useDecoderStore((s) => s.content);
  const error = useDecoderStore((s) => s.error);
  const originalImage = useDecoderStore((s) => s.originalImage);
  const isMobile = useIsMobile();

  // For non-QR barcodes, show the original uploaded image instead of the regenerated QR
  const isBarcode = barcodeFormat !== 'QR_CODE' && barcodeFormat !== 'UNKNOWN';
  const formatLabel = getBarcodeFormatLabel(barcodeFormat);
  const typeLabel = getTypeLabel(detectedType);

  // v47: Always show the ORIGINAL uploaded image (not regenerated QR).
  // User uploads original QR → we decode it → we show the ORIGINAL image.
  // The regenerated QR is available in the download/export section if needed.
  const previewImage = originalImage || qrDataUrl;
  const previewAlt = `Decoded ${formatLabel || 'QR'} image — original upload`;

  // Whether QR capacity was exceeded (qrDataUrl null + content present + specific error)
  const qrCapacityExceeded = !qrDataUrl && !!content && !!error && error.includes('too long for QR');

  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState<'idle' | 'pass' | 'fail'>('idle');

  const handleVerifyScan = useCallback(async () => {
    if (!qrDataUrl) {
      toast.error('Cannot verify: Text exceeds maximum QR capacity.');
      return;
    }
    if (!content) return;
    setVerifying(true);
    setVerified('idle');

    requestAnimationFrame(async () => {
      try {
        const img = document.createElement('img');
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setVerified('fail');
            setVerifying(false);
            toast.error('Failed to create canvas context');
            return;
          }
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const jsQR = (await import('jsqr')).default;
          const code = jsQR(imageData.data, imageData.width, imageData.height);

          canvas.width = 0;
          canvas.height = 0;

          if (code && code.data === content) {
            setVerified('pass');
            toast.success('✓ Scan Verified — 100% Accurate', {
              description: 'Regenerated QR matches original decoded data perfectly.',
            });
          } else if (code) {
            setVerified('fail');
            toast.error('✗ Warning: Regenerated QR data mismatch', {
              description: 'The re-generated QR contains different data than the original.',
            });
          } else {
            setVerified('fail');
            toast.error('✗ Could not read regenerated QR', {
              description: 'The re-generated image could not be scanned. It may be too small or corrupted.',
            });
          }
          setVerifying(false);
        };
        img.onerror = () => {
          setVerified('fail');
          setVerifying(false);
          toast.error('Failed to load QR image for verification');
        };
        img.src = qrDataUrl;
      } catch (error) {
        console.warn('[DecoderApp] verification failed:', error);
        setVerified('fail');
        setVerifying(false);
        toast.error('Verification failed unexpectedly');
      }
    });
  }, [qrDataUrl, content]);

  return (
    <div className={`flex flex-col items-center w-full h-full relative overflow-hidden ${isMobile ? 'justify-start pt-1' : 'justify-center py-0 sm:py-4'}`} aria-label="Decoded QR code preview">
      {/* Background glow — uses primary theme color */}
      {!isMobile && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.10) 0%, transparent 70%)' }} />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.06) 0%, transparent 70%)' }} />
        </div>
      )}

      {/* Top badges */}
      <div className={`relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'}`}>
        <Badge data-mobile-solid-bg className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><Zap className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />LIVE</Badge>
        <Badge data-mobile-solid-bg className={`bg-white/20 text-white border-white/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><CheckCircle2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />DECODED</Badge>
        <Badge data-mobile-solid-bg className={`bg-white/20 text-white border-white/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><Code2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />{typeLabel.toUpperCase()}</Badge>
        <Badge data-mobile-solid-bg className={`bg-primary/20 text-white border-primary/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
          {barcodeFormat === 'QR_CODE' ? <QrCode className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} /> : <Barcode className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />}
          {formatLabel.toUpperCase()}
        </Badge>
      </div>

      {/* Decoded Image Preview — square aspect ratio matching QR Generator */}
      <div className={`relative z-10 flex items-center justify-center ${isMobile ? 'px-3' : 'flex-1 min-h-0 w-full px-3 sm:px-6'}`}>
        {previewImage ? (
          <div className="relative" style={{
            width: isMobile ? '62%' : '58%',
            maxWidth: isMobile ? '240px' : '360px',
            aspectRatio: '1',
          }}>
            {/* Print medium background box */}
            <div data-mobile-solid-bg className="absolute inset-0 rounded-2xl backdrop-blur-sm" style={{ border: '2px dashed rgba(255,255,255,0.22)', backgroundColor: 'rgba(255,255,255,0.04)' }} />
            {/* Decoded image preview */}
            <div className="relative flex items-center justify-center w-full h-full">
              <div className={`${isBarcode ? 'w-full' : 'w-[88%] h-[88%]'} relative`} style={{ aspectRatio: isBarcode ? 'auto' : '1' }}>
                {previewImage && !isMobile && !isBarcode && (
                  <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
                )}
                <div className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20 bg-white">
                  <img
                    src={previewImage}
                    alt={previewAlt}
                    width={512}
                    height={512}
                    className={`w-full h-full object-contain ${isBarcode ? 'p-1 sm:p-2' : 'p-2 sm:p-3'}`}
                    style={isBarcode ? {} : { imageRendering: 'crisp-edges' }}
                    draggable={false}
                  />
                </div>
                {/* Format badge — bottom right */}
                <div data-mobile-solid-bg className={`absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg shadow-lg z-10 ${isMobile ? 'px-1 py-0' : 'px-1.5 py-0.5'}`}>
                  {barcodeFormat === 'QR_CODE' ? <QrCode className={`text-primary ${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} /> : <Barcode className={`text-primary ${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />}
                  <span className={`text-[9px] sm:text-[10px] font-bold text-foreground tabular-nums`}>{formatLabel}</span>
                </div>
                {/* Content type badge — top left */}
                <div data-mobile-solid-bg className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1.5 py-0.5' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
                  <span className={`${isMobile ? 'text-[10px]' : 'text-[8px]'} font-semibold text-white/75`}>{barcodeFormat === 'QR_CODE' ? typeLabel.toUpperCase() : formatLabel.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        ) : qrCapacityExceeded ? (
          <div className={`${isMobile ? 'w-[62%] max-w-[240px]' : 'w-[58%] max-w-[360px]'} aspect-square flex flex-col items-center justify-center gap-2.5 rounded-2xl p-4 sm:p-6 text-center`} style={{ border: '2px dashed rgba(255,255,255,0.22)', backgroundColor: 'rgba(255,255,255,0.04)' }}>
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-amber-300" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-white/90 leading-snug">Text exceeds max QR capacity</p>
            <p className="text-[9px] sm:text-[10px] text-white/50 leading-relaxed max-w-[200px] sm:max-w-[260px]">
              QR codes hold max ~2,953 bytes. Raw, JSON, Python, and other text formats are still available below.
            </p>
            <div className="flex items-center gap-1 mt-1">
              <Code2 className="h-2.5 w-2.5 text-white/60" />
              <span className="text-[8px] sm:text-[9px] text-white/60 font-medium">9 code formats still work</span>
            </div>
          </div>
        ) : (
          <div data-mobile-solid-bg className={`${isMobile ? 'w-[160px] h-[160px]' : 'w-[200px] h-[200px]'} rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex flex-col items-center justify-center gap-2`}>
            <Barcode className="h-6 w-6 text-white/40" />
            <span className="text-[9px] text-white/50 font-medium">{formatLabel}</span>
          </div>
        )}
      </div>

      {/* Verify Scan button */}
      {qrDataUrl && content && barcodeFormat === 'QR_CODE' && (
        <div className="relative z-10 mt-1.5 sm:mt-2">
          <button
            onClick={handleVerifyScan}
            disabled={verifying}
            className={`
              inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium
              transition-all duration-200
              ${verified === 'pass'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : verified === 'fail'
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : 'bg-white/10 text-white/60 border border-white/15 hover:bg-white/15 hover:text-white/80'
              }
              ${verifying ? 'opacity-70 cursor-wait' : 'cursor-pointer'}
            `}
          >
            {verifying ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : verified === 'pass' ? (
              <ShieldCheck className="h-3 w-3" />
            ) : verified === 'fail' ? (
              <XCircle className="h-3 w-3" />
            ) : (
              <ShieldCheck className="h-3 w-3" />
            )}
            {verifying ? 'Verifying...' : verified === 'pass' ? 'Verified' : verified === 'fail' ? 'Mismatch' : 'Verify Scan'}
          </button>
        </div>
      )}

      {/* Bottom info strip — mobile + desktop */}
      {isMobile ? (
        <div className="relative z-10 flex flex-col items-center gap-1 w-full px-3 mt-1.5">
          {/* Detail pills row — compact for mobile */}
          <div className="flex items-center justify-center gap-1 text-[8px] text-white/50 flex-wrap">
            <span className="flex items-center gap-0.5">
              <Code2 className="h-2 w-2 text-white/40" />
              <span>{typeLabel}</span>
            </span>
            <span className="text-white/50">|</span>
            <span className="flex items-center gap-0.5">
              <QrCode className="h-2 w-2 text-white/40" />
              <span>{formatLabel}</span>
            </span>
            <span className="text-white/50">|</span>
            <span className="uppercase font-medium">{content?.length ?? 0} chars</span>
          </div>
          {/* Privacy */}
          <div className="flex items-center gap-0.5">
            <Shield className="h-2 w-2 text-emerald-400/50" />
            <span className="text-[7px] text-white/60">100% browser-based · Zero server processing</span>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3">
          {/* Detail pills row */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 text-[10px] text-white/50 flex-wrap">
            <span className="flex items-center gap-0.5">
              <Code2 className="h-2.5 w-2.5 text-white/40" />
              <span>{typeLabel}</span>
            </span>
            <span className="text-white/50">|</span>
            <span className="flex items-center gap-0.5">
              <QrCode className="h-2.5 w-2.5 text-white/40" />
              <span>{formatLabel}</span>
            </span>
            <span className="text-white/50">|</span>
            <span className="uppercase font-medium">{content?.length ?? 0} chars</span>
          </div>
          {/* Privacy footer */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
            <span className="text-[9px] text-white/60">100% browser-based · Zero server processing</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Code Output Panel — Single Viewbox with Format Selector ─────────────

function CodeOutputPanel() {
  const content = useDecoderStore((s) => s.content);
  const detectedType = useDecoderStore((s) => s.detectedType);
  const barcodeFormat = useDecoderStore((s) => s.barcodeFormat);
  const qrDataUrl = useDecoderStore((s) => s.qrDataUrl);
  const qrSvgString = useDecoderStore((s) => s.qrSvgString);
  const resetAll = useDecoderStore((s) => s.resetAll);
  const [copied, setCopied] = useState(false);
  const [activeFormat, setActiveFormat] = useState<CodeFormat>('json');

  // Generate code output for the currently active format
  const codeOutput = useMemo(
    () => generateCodeOutput(content!, detectedType, activeFormat, qrSvgString, qrDataUrl, barcodeFormat),
    [content, detectedType, activeFormat, qrSvgString, qrDataUrl, barcodeFormat]
  );

  const handleCopy = useCallback(async () => {
    if (!codeOutput) return;
    const ok = await safeCopyToClipboard(codeOutput);
    if (ok) {
      setCopied(true);
      toast.success(`${getCodeFormatLabel(activeFormat)} copied!`);
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Copy failed.');
    }
  }, [codeOutput, activeFormat]);

  const handleDownload = useCallback(() => {
    if (!codeOutput) return;
    const ext = getCodeFormatExtension(activeFormat);
    const typePart = getTypeLabel(detectedType).toLowerCase();
    const formatPart = barcodeFormat !== 'UNKNOWN' && barcodeFormat !== 'QR_CODE'
      ? `-${barcodeFormat.toLowerCase().replace(/_/g, '-')}`
      : '';
    const filename = sanitizeFilename(`qr-${typePart}${formatPart}-${Date.now()}`) + ext;
    const blob = new Blob([codeOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    requestAnimationFrame(() => {
      setTimeout(() => {
        URL.revokeObjectURL(url);
        try { document.body.removeChild(link); } catch (error) { console.warn('[DecoderApp] removeChild cleanup failed:', error); }
      }, 100);
    });
    toast.success(`Downloaded as ${filename}`);
  }, [codeOutput, activeFormat, detectedType, barcodeFormat]);

  if (!content) return null;

  const formatLabel = getBarcodeFormatLabel(barcodeFormat);
  const showFormatBadge = barcodeFormat !== 'UNKNOWN' && barcodeFormat !== 'QR_CODE';
  const activeFormatInfo = FORMAT_CARDS.find(f => f.key === activeFormat);
  const lineCount = codeOutput.split('\n').length;

  return (
    <div className="h-full flex flex-col min-h-0 gap-2">
      {/* Header bar — type badge + action buttons */}
      <div className="shrink-0 flex items-center gap-2 flex-wrap">
        <div className={`h-6 w-6 rounded-md flex items-center justify-center ${getTypeColor(detectedType)}`}>
          {getTypeIcon(detectedType, 12)}
        </div>
        <Badge variant="secondary" className="text-[10px] h-5">{getTypeLabel(detectedType)}</Badge>
        {showFormatBadge && (
          <Badge className={`text-[10px] h-5 border-0 ${getBarcodeFormatColor(barcodeFormat)}`}>
            {formatLabel}
          </Badge>
        )}
        {barcodeFormat === 'QR_CODE' && (
          <Badge variant="secondary" className="text-[10px] gap-0.5 h-5">
            <QrCode className="h-2.5 w-2.5" /> QR
          </Badge>
        )}
        <span className="text-[10px] text-muted-foreground">{content.length} chars</span>
        <div className="flex-1" />
        {/* Copy + Download for active format */}
        <button
          onClick={handleCopy}
          className="h-7 px-2 rounded-md flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors border border-border/30"
        >
          {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          onClick={handleDownload}
          className="h-7 px-2 rounded-md flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors border border-border/30"
        >
          <Download className="h-3 w-3" />
          Save
        </button>
        <button
          onClick={resetAll}
          className="h-7 px-2 rounded-md flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors border border-border/30"
        >
          <ArrowRight className="h-3 w-3 rotate-180" />
          New
        </button>
      </div>

      {/* 9 Format selector pills — horizontal scrollable row */}
      <div className="shrink-0 flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
        {FORMAT_CARDS.map((f) => {
          const Icon = f.icon;
          const isActive = activeFormat === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setActiveFormat(f.key)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 border-primary'
                  : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30 hover:border-border/60'
              }`}
            >
              <Icon className="h-3 w-3" />
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Single viewbox — fills remaining space, code scrolls inside */}
      <div className="flex-1 min-h-0 rounded-lg border border-border/20 bg-[#0d1117] dark:bg-[#161b22] overflow-hidden flex flex-col">
        {/* macOS-style title bar */}
        <div className="shrink-0 flex items-center justify-between px-3 py-1.5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-[#ff5f57]" />
              <div className="h-2 w-2 rounded-full bg-[#febc2e]" />
              <div className="h-2 w-2 rounded-full bg-[#28c840]" />
            </div>
            {activeFormatInfo && (
              <>
                <activeFormatInfo.icon className={`h-3 w-3 ${activeFormatInfo.color}`} />
                <span className="text-[9px] text-white/40 font-mono">
                  {activeFormatInfo.label.toLowerCase()}{getCodeFormatExtension(activeFormat)}
                </span>
              </>
            )}
          </div>
          <span className="text-[8px] text-white/60 font-mono">{lineCount} lines</span>
        </div>
        {/* Code content — scrolls internally, never the page */}
        <div className="flex-1 min-h-0 overflow-auto p-3 custom-scrollbar">
          <pre className="text-[10px] sm:text-[11px] leading-relaxed font-mono whitespace-pre-wrap break-all text-gray-200">
            <code dangerouslySetInnerHTML={{ __html: highlightCode(codeOutput, activeFormat) }} />
          </pre>
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="shrink-0 flex items-center gap-1.5">
        <DesignJsonButtons
          store={useDecoderStore}
          saveDisabled={!content}
          filename="qrendlesspro-decoder"
          label="Decoder"
          className="flex-1 grid grid-cols-2 gap-1 sm:gap-1.5"
        />
        <Button
          onClick={async () => {
            const allOutput = FORMATS.map(fmt => {
              const output = generateCodeOutput(content, detectedType, fmt, qrSvgString, qrDataUrl, barcodeFormat);
              return `// ── ${getCodeFormatLabel(fmt)} ──\n${output}`;
            }).join('\n\n');
            const ok = await safeCopyToClipboard(allOutput);
            if (ok) toast.success('All 9 formats copied!');
            else toast.error('Copy failed.');
          }}
          className="gap-1 text-xs min-h-[44px] sm:h-9 bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy All
        </Button>
      </div>
    </div>
  );
}

// ─── Main Decoder App ──────────────────────────────────────────────────────

export function DecoderApp() {
  const content = useDecoderStore((s) => s.content);

  return (
    <div className={`${content ? 'h-full' : ''} flex flex-col min-h-0 relative`}>
      {!content ? (
        /* ── Empty State — Premium Landing ── */
        <div>
          <div className="mx-auto max-w-lg px-4 sm:px-6 pt-4 sm:pt-6 pb-4">

            {/* Header — Trust & Clarity */}
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1.5 mb-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md shadow-primary/20"><Code2 className="h-3.5 w-3.5 text-white" /></div>
                <h2 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">QR Code Decoder</h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">Scan any QR code or barcode and convert it to clean, usable code in 9 formats.</p>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Shield className="h-2.5 w-2.5" />100% Secure</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Zap className="h-2.5 w-2.5" />Instant</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Scan className="h-2.5 w-2.5" />14 Formats</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Code2 className="h-2.5 w-2.5" />9 Outputs</span>
              </div>
              <div className="flex justify-center mt-2">
                <UploadJsonButton store={useDecoderStore} label="Decoder" size="sm" className="text-[11px] sm:text-xs" />
              </div>
            </div>

            {/* Upload Zone */}
            <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
              <UploadZone />
            </div>

            {/* Supported Barcode Formats */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-muted-foreground/10">
                <div className="h-10 w-10 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                  <QrCode className="h-5 w-5 text-muted-foreground/40" />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">2D Codes</span>
                <span className="text-[9px] text-muted-foreground/50 text-center leading-tight">QR · Aztec · Data Matrix</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
                <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm shadow-primary/20">
                  <Barcode className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-bold text-primary dark:text-foreground uppercase tracking-wider">1D Barcodes</span>
                <span className="text-[9px] text-primary/60 dark:text-primary/50 text-center leading-tight">EAN · UPC · Code 128</span>
              </div>
            </div>

            {/* Info Box */}
            <div className="mt-3 p-2.5 sm:p-3 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/20">
              <div className="flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-[10px] sm:text-[11px] text-primary/80 dark:text-primary/70 leading-relaxed">
                  Upload any QR code or barcode image. We decode it instantly using WASM and convert to <strong>9 code formats</strong> — JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript, and raw text.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Loaded State — Split Layout matching QR Generator Download Page ── */
        <div className="h-full flex flex-col md:flex-row">
          {/* Desktop: Left 45% — gradient background with square QR preview, badges, info strip */}
          <div className="hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <QRPreviewShowcase />
          </div>
          {/* Desktop: Right 55% — fixed panel, no page scroll (viewbox scrolls internally) */}
          <div className="hidden md:flex flex-1 flex-col bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
            <div className="flex-1 min-h-0 px-6 sm:px-8 xl:px-12 py-4">
              <CodeOutputPanel />
            </div>
          </div>

          {/* Mobile: Top fixed-height gradient with QR preview, bottom code panel fills remaining */}
          <div className="flex-1 min-h-0 flex flex-col md:hidden">
            <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '35vh' }}>
              <QRPreviewShowcase />
            </div>
            <div className="flex-1 min-h-0 bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] overflow-hidden">
              <div className="h-full px-4 sm:px-5 pt-3 sm:pt-4 pb-2">
                <CodeOutputPanel />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
