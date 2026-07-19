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

import Image from 'next/image';
import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import {
  useDecoderStore,
  getCodeFormatLabel,
  getCodeFormatExtension,
  getBarcodeFormatLabel,
  is1DBarcode,
  parseVCard,
  parseWiFi,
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
  ChevronDown,
  ArrowRight,
  Barcode,
  Scan,
  Info,
  Image as ImageIcon,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  Eye,
  EyeOff,
  Globe,
  Hash,
  AtSign,
  Building2,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';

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

function getFormatIcon(format: CodeFormat, size = 13) {
  const s = size;
  switch (format) {
    case 'raw': return <FileText style={{ width: s, height: s }} />;
    case 'json': return <Braces style={{ width: s, height: s }} />;
    case 'svg': return <Code2 style={{ width: s, height: s }} />;
    case 'html': return <FileCode style={{ width: s, height: s }} />;
    case 'base64': return <FileType style={{ width: s, height: s }} />;
    case 'css': return <Code2 style={{ width: s, height: s }} />;
    case 'markdown': return <FileText style={{ width: s, height: s }} />;
    case 'python': return <Terminal style={{ width: s, height: s }} />;
    case 'javascript': return <Terminal style={{ width: s, height: s }} />;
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

// ─── Format Selector (kept for empty state / compat, but not used in loaded state) ──

const FORMATS: CodeFormat[] = ['raw', 'json', 'svg', 'html', 'base64', 'css', 'markdown', 'python', 'javascript'];

function FormatSelector() {
  const format = useDecoderStore((s) => s.format);
  const setFormat = useDecoderStore((s) => s.setFormat);
  const content = useDecoderStore((s) => s.content);
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
        {FORMAT_CARDS.map((f) => {
          const Icon = f.icon;
          const isActive = format === f.key && !!content;
          return (
            <button
              key={f.key}
              onClick={() => setFormat(f.key)}
              disabled={!content}
              className={`flex items-center gap-1 px-2.5 py-2 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : content
                    ? 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/60'
                    : 'bg-muted/20 text-muted-foreground/40 cursor-not-allowed'
              }`}
            >
              <Icon className="h-3 w-3" />
              {f.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-1.5">
      {FORMAT_CARDS.map((f) => {
        const Icon = f.icon;
        const isActive = format === f.key && !!content;
        return (
          <button
            key={f.key}
            onClick={() => setFormat(f.key)}
            disabled={!content}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border-2 transition-all duration-100 min-h-[44px] text-left ${
              isActive
                ? 'border-primary bg-primary/10 dark:bg-primary/20'
                : content
                  ? 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-[0.98] disabled:opacity-50'
                  : 'border-border/50 opacity-50 cursor-not-allowed'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : f.color}`} />
            <div className="flex flex-col min-w-0">
              <span className={`text-[11px] font-bold leading-tight ${isActive ? 'text-primary dark:text-foreground' : 'text-foreground'}`}>
                {f.label}
              </span>
              <span className={`text-[8px] leading-tight ${isActive ? 'text-primary/70 dark:text-foreground/70' : 'text-muted-foreground'}`}>
                {f.desc}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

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
      const img = new Image();
      objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image.'));
        img.src = objectUrl;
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

        // Save original uploaded image for preview (especially for barcodes)
        try {
          const origDataUrl = canvas.toDataURL('image/png');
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
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">Ctrl</kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">⌘</kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">V</kbd>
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

  // Preview: for barcodes always show original image; for QR codes show regenerated QR
  const previewImage = isBarcode ? (originalImage || null) : qrDataUrl;
  const previewAlt = isBarcode ? `Decoded ${formatLabel} barcode image` : 'Regenerated QR code from decoded data';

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
        const img = new Image();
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
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/6 blur-3xl" />
        </div>
      )}

      {/* Top badges */}
      <div className={`relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'}`}>
        <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><Zap className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />LIVE</Badge>
        <Badge className={`bg-white/20 text-white border-white/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><CheckCircle2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />DECODED</Badge>
        <Badge className={`bg-white/20 text-white border-white/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}><Code2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />{typeLabel.toUpperCase()}</Badge>
        <Badge className={`bg-primary/20 text-white border-primary/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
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
            <div className="absolute inset-0 rounded-2xl backdrop-blur-sm" style={{ border: '2px dashed rgba(255,255,255,0.22)', backgroundColor: 'rgba(255,255,255,0.04)' }} />
            {/* Decoded image preview */}
            <div className="relative flex items-center justify-center w-full h-full">
              <div className={`${isBarcode ? 'w-full' : 'w-[88%] h-[88%]'} relative`} style={{ aspectRatio: isBarcode ? 'auto' : '1' }}>
                {previewImage && !isMobile && !isBarcode && (
                  <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
                )}
                <div className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20 bg-white">
                  <Image
                    src={previewImage}
                    alt={previewAlt}
                    width={512}
                    height={512}
                    unoptimized={true}
                    className={`w-full h-full object-contain ${isBarcode ? 'p-1 sm:p-2' : 'p-2 sm:p-3'}`}
                    style={isBarcode ? {} : { imageRendering: 'crisp-edges' }}
                    draggable={false}
                  />
                </div>
                {/* Format badge — bottom right */}
                <div className={`absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg shadow-lg z-10 ${isMobile ? 'px-1 py-0' : 'px-1.5 py-0.5'}`}>
                  {barcodeFormat === 'QR_CODE' ? <QrCode className={`text-primary ${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} /> : <Barcode className={`text-primary ${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />}
                  <span className={`text-[9px] sm:text-[10px] font-bold text-foreground tabular-nums`}>{formatLabel}</span>
                </div>
                {/* Content type badge — top left */}
                <div className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1.5 py-0.5' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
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
              <Code2 className="h-2.5 w-2.5 text-white/30" />
              <span className="text-[8px] sm:text-[9px] text-white/30 font-medium">9 code formats still work</span>
            </div>
          </div>
        ) : (
          <div className={`${isMobile ? 'w-[160px] h-[160px]' : 'w-[200px] h-[200px]'} rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 flex flex-col items-center justify-center gap-2`}>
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
            <span className="text-white/20">|</span>
            <span className="flex items-center gap-0.5">
              <QrCode className="h-2 w-2 text-white/40" />
              <span>{formatLabel}</span>
            </span>
            <span className="text-white/20">|</span>
            <span className="uppercase font-medium">{content?.length ?? 0} chars</span>
          </div>
          {/* Privacy */}
          <div className="flex items-center gap-0.5">
            <Shield className="h-2 w-2 text-emerald-400/50" />
            <span className="text-[7px] text-white/30">100% browser-based · Zero server processing</span>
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
            <span className="text-white/20">|</span>
            <span className="flex items-center gap-0.5">
              <QrCode className="h-2.5 w-2.5 text-white/40" />
              <span>{formatLabel}</span>
            </span>
            <span className="text-white/20">|</span>
            <span className="uppercase font-medium">{content?.length ?? 0} chars</span>
          </div>
          {/* Privacy footer */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
            <span className="text-[9px] text-white/30">100% browser-based · Zero server processing</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Parsed Fields for JSON Preview ────────────────────────────────────────

interface ParsedField {
  label: string;
  value: string;
  icon: LucideIcon;
}

function parseDecodedData(content: string, type: QRContentType): ParsedField[] {
  switch (type) {
    case 'url': {
      try {
        const url = new URL(content);
        const fields: ParsedField[] = [
          { label: 'Protocol', value: url.protocol.replace(':', ''), icon: Globe },
          { label: 'Hostname', value: url.hostname, icon: Link2 },
        ];
        if (url.pathname && url.pathname !== '/') fields.push({ label: 'Path', value: url.pathname, icon: Hash });
        if (url.search) fields.push({ label: 'Query', value: url.search, icon: Code2 });
        if (url.hash) fields.push({ label: 'Fragment', value: url.hash, icon: Hash });
        return fields;
      } catch (error) {
        console.warn('[DecoderApp] URL parse failed:', error);
        return [{ label: 'URL', value: content, icon: Link2 }];
      }
    }
    case 'wifi': {
      const wifi = parseWiFi(content);
      const fields: ParsedField[] = [
        { label: 'SSID', value: wifi.ssid, icon: Wifi },
        { label: 'Encryption', value: wifi.encryption, icon: Lock },
      ];
      if (wifi.password) fields.push({ label: 'Password', value: '•'.repeat(Math.min(wifi.password.length, 16)), icon: Shield });
      if (wifi.hidden) fields.push({ label: 'Hidden', value: 'Yes', icon: EyeOff });
      return fields;
    }
    case 'vcard': {
      const vcard = parseVCard(content);
      const fields: ParsedField[] = [];
      if (vcard.fn) fields.push({ label: 'Name', value: vcard.fn, icon: User });
      if (vcard.org) fields.push({ label: 'Organization', value: vcard.org, icon: Building2 });
      if (vcard.title) fields.push({ label: 'Title', value: vcard.title, icon: FileText });
      vcard.phone.forEach((p, i) => fields.push({ label: `Phone${vcard.phone.length > 1 ? ` ${i + 1}` : ''}`, value: p, icon: Phone }));
      vcard.email.forEach((e, i) => fields.push({ label: `Email${vcard.email.length > 1 ? ` ${i + 1}` : ''}`, value: e, icon: Mail }));
      vcard.url.forEach((u, i) => fields.push({ label: `URL${vcard.url.length > 1 ? ` ${i + 1}` : ''}`, value: u, icon: Link2 }));
      vcard.adr.forEach((a, i) => fields.push({ label: `Address${vcard.adr.length > 1 ? ` ${i + 1}` : ''}`, value: a, icon: MapPin }));
      if (vcard.note) fields.push({ label: 'Note', value: vcard.note.slice(0, 80), icon: FileText });
      return fields.length > 0 ? fields : [{ label: 'Content', value: content.slice(0, 100), icon: FileText }];
    }
    case 'email': {
      const emailContent = content.replace(/^mailto:/i, '');
      const parts = emailContent.split('?');
      const fields: ParsedField[] = [{ label: 'To', value: parts[0], icon: Mail }];
      const subjectMatch = emailContent.match(/[?&]subject=([^&]*)/i);
      if (subjectMatch) fields.push({ label: 'Subject', value: decodeURIComponent(subjectMatch[1]), icon: FileText });
      const bodyMatch = emailContent.match(/[?&]body=([^&]*)/i);
      if (bodyMatch) fields.push({ label: 'Body', value: decodeURIComponent(bodyMatch[1]).slice(0, 80), icon: FileText });
      return fields;
    }
    case 'phone': {
      return [{ label: 'Number', value: content.replace(/^tel:/i, ''), icon: Phone }];
    }
    case 'sms': {
      const smsContent = content.replace(/^smsto:/i, '');
      const parts = smsContent.split(':');
      const fields: ParsedField[] = [{ label: 'Number', value: parts[0] || '', icon: Phone }];
      if (parts[1]) fields.push({ label: 'Message', value: parts[1].slice(0, 80), icon: MessageSquare });
      return fields;
    }
    case 'geo': {
      const geoMatch = content.match(/^geo:([^,]+),([^,?]+)/i);
      if (geoMatch) {
        return [
          { label: 'Latitude', value: geoMatch[1], icon: MapPin },
          { label: 'Longitude', value: geoMatch[2], icon: MapPin },
        ];
      }
      return [{ label: 'Location', value: content, icon: MapPin }];
    }
    default:
      return [{ label: 'Content', value: content.slice(0, 200), icon: FileText }];
  }
}

// ─── JSON Preview Box (Enhanced DecodedDataBox) ────────────────────────────

function JSONPreviewBox() {
  const content = useDecoderStore((s) => s.content);
  const detectedType = useDecoderStore((s) => s.detectedType);
  const barcodeFormat = useDecoderStore((s) => s.barcodeFormat);
  const originalImage = useDecoderStore((s) => s.originalImage);
  const qrDataUrl = useDecoderStore((s) => s.qrDataUrl);

  if (!content) return null;

  const fields = parseDecodedData(content, detectedType);
  const typeLabel = getTypeLabel(detectedType);
  const formatLabel = getBarcodeFormatLabel(barcodeFormat);
  const byteSize = new TextEncoder().encode(content).length;

  // Check for image/logo data
  const hasImageData = content.startsWith('data:image/') || content.startsWith('<svg');
  const isBase64Image = content.startsWith('data:image/');
  const isSvgImage = content.startsWith('<svg');

  // Don't show for plain text with no structured fields
  const hasStructuredData = detectedType !== 'text' && fields.length > 0;

  return (
    <div className="rounded-xl border border-border/40 bg-card overflow-hidden shadow-sm">
      {/* Header — content type icon + label */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/30 bg-gradient-to-r from-muted/40 to-muted/20">
        <div className={`h-6 w-6 rounded-md flex items-center justify-center ${getTypeColor(detectedType)}`}>
          {getTypeIcon(detectedType, 12)}
        </div>
        <span className="text-[11px] font-bold text-foreground uppercase tracking-wider">
          {hasStructuredData ? `${typeLabel} Data` : 'Decoded Content'}
        </span>
        <Badge variant="secondary" className="text-[8px] h-4 ml-auto">{formatLabel}</Badge>
      </div>

      {/* Structured fields — key-value rows */}
      {hasStructuredData && (
        <div className="p-2.5 space-y-0.5 max-h-48 overflow-y-auto custom-scrollbar">
          {fields.map((field, i) => {
            const Icon = field.icon;
            return (
              <div key={i} className="flex items-start gap-2 py-1.5 px-2 rounded-lg hover:bg-muted/40 transition-colors">
                <div className="h-5 w-5 rounded flex items-center justify-center bg-muted/50 shrink-0 mt-0.5">
                  <Icon className="h-2.5 w-2.5 text-muted-foreground" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[8px] font-semibold text-muted-foreground uppercase tracking-wider leading-tight">{field.label}</span>
                  <span className="text-[11px] text-foreground font-medium break-all leading-snug">{field.value}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Data — image preview and metadata */}
      {(hasImageData || originalImage) && (
        <div className={`border-t border-border/30 ${hasStructuredData ? '' : ''}`}>
          <div className="p-2.5 space-y-2">
            {/* Image preview */}
            <div className="flex items-start gap-2.5">
              {originalImage && (
                <div className="shrink-0 w-12 h-12 rounded-lg border border-border/30 overflow-hidden bg-muted/30">
                  <Image
                    src={originalImage}
                    alt="Original uploaded barcode/QR"
                    width={48}
                    height={48}
                    unoptimized={true}
                    className="w-full h-full object-contain p-0.5"
                    draggable={false}
                  />
                </div>
              )}
              {isBase64Image && (
                <div className="shrink-0 w-12 h-12 rounded-lg border border-border/30 overflow-hidden bg-muted/30">
                  <Image
                    src={content.slice(0, 200)}
                    alt="Decoded base64 image"
                    width={48}
                    height={48}
                    unoptimized={true}
                    className="w-full h-full object-contain p-0.5"
                    draggable={false}
                  />
                </div>
              )}
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">QR Data</span>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-0.5"><FileText className="h-2.5 w-2.5" />{content.length} chars</span>
                  <span className="text-muted-foreground/30">·</span>
                  <span className="flex items-center gap-0.5"><Code2 className="h-2.5 w-2.5" />{byteSize} bytes</span>
                  <span className="text-muted-foreground/30">·</span>
                  <span className="flex items-center gap-0.5">
                    {isSvgImage ? <Code2 className="h-2.5 w-2.5" /> : isBase64Image ? <ImageIcon className="h-2.5 w-2.5" /> : <FileText className="h-2.5 w-2.5" />}
                    {isSvgImage ? 'SVG' : isBase64Image ? 'Base64' : 'Text'}
                  </span>
                </div>
              </div>
            </div>
            {/* Scrollable raw content preview */}
            {!hasStructuredData && (
              <div className="max-h-32 overflow-y-auto custom-scrollbar rounded-md bg-muted/20 p-2">
                <pre className="text-[10px] font-mono text-muted-foreground whitespace-pre-wrap break-all leading-relaxed">{content.slice(0, 500)}{content.length > 500 ? '...' : ''}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Metadata strip for non-image content without structured data */}
      {!hasImageData && !originalImage && !hasStructuredData && (
        <div className="border-t border-border/30 p-2.5">
          <div className="max-h-32 overflow-y-auto custom-scrollbar rounded-md bg-muted/20 p-2">
            <pre className="text-[10px] font-mono text-muted-foreground whitespace-pre-wrap break-all leading-relaxed">{content.slice(0, 500)}{content.length > 500 ? '...' : ''}</pre>
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-[9px] text-muted-foreground">
            <span>{content.length} chars</span>
            <span className="text-muted-foreground/30">·</span>
            <span>{byteSize} bytes</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Single Format Accordion Section ───────────────────────────────────────

function FormatAccordionSection({
  formatKey,
  content,
  detectedType,
  barcodeFormat,
  qrSvgString,
  qrDataUrl,
  isExpanded,
  onToggle,
}: {
  formatKey: CodeFormat;
  content: string;
  detectedType: QRContentType;
  barcodeFormat: BarcodeFormat;
  qrSvgString: string | null;
  qrDataUrl: string | null;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const codeOutput = useMemo(
    () => generateCodeOutput(content, detectedType, formatKey, qrSvgString, qrDataUrl, barcodeFormat),
    [content, detectedType, formatKey, qrSvgString, qrDataUrl, barcodeFormat]
  );

  const handleCopy = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!codeOutput) return;
    const ok = await safeCopyToClipboard(codeOutput);
    if (ok) {
      setCopied(true);
      toast.success(`${getCodeFormatLabel(formatKey)} copied!`);
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Copy failed.');
    }
  }, [codeOutput, formatKey]);

  const handleDownload = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (!codeOutput) return;
    const ext = getCodeFormatExtension(formatKey);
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
  }, [codeOutput, formatKey, detectedType, barcodeFormat]);

  const formatInfo = FORMAT_CARDS.find(f => f.key === formatKey);
  if (!formatInfo) return null;

  const Icon = formatInfo.icon;
  const lineCount = codeOutput.split('\n').length;
  const previewLines = codeOutput.split('\n').slice(0, 2).join('\n');
  const isTruncated = lineCount > 2;

  return (
    <div className={`rounded-lg border transition-all duration-200 ${isExpanded ? 'border-border/60 shadow-sm' : 'border-border/30 hover:border-border/50'}`}>
      {/* Collapsed header — always visible */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors rounded-lg"
      >
        <div className={`h-6 w-6 rounded-md flex items-center justify-center shrink-0 ${isExpanded ? 'bg-primary/10' : 'bg-muted/40'}`}>
          <Icon className={`h-3 w-3 ${isExpanded ? 'text-primary' : formatInfo.color}`} />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-bold ${isExpanded ? 'text-primary' : 'text-foreground'}`}>
              {formatInfo.label}
            </span>
            <span className="text-[9px] text-muted-foreground">{formatInfo.desc}</span>
          </div>
          {!isExpanded && (
            <pre className="text-[9px] text-muted-foreground/60 font-mono truncate mt-0.5 leading-tight">{previewLines}{isTruncated ? '...' : ''}</pre>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            aria-label={`Copy ${formatInfo.label}`}
          >
            {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
          </button>
          {/* Download button */}
          <button
            onClick={handleDownload}
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            aria-label={`Download ${formatInfo.label}`}
          >
            <Download className="h-3 w-3" />
          </button>
          {/* Chevron */}
          <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Expanded code section */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="mx-2 mb-2 rounded-lg border border-border/20 bg-[#0d1117] dark:bg-[#161b22] overflow-hidden">
              {/* macOS-style title bar */}
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-[#ff5f57]" />
                    <div className="h-2 w-2 rounded-full bg-[#febc2e]" />
                    <div className="h-2 w-2 rounded-full bg-[#28c840]" />
                  </div>
                  <span className="text-[9px] text-white/40 font-mono">
                    {formatInfo.label.toLowerCase()}{getCodeFormatExtension(formatKey)}
                  </span>
                </div>
                <span className="text-[8px] text-white/30 font-mono">{lineCount} lines</span>
              </div>
              {/* Code content */}
              <div className="max-h-64 overflow-auto p-3 custom-scrollbar">
                <pre className="text-[10px] sm:text-[11px] leading-relaxed font-mono whitespace-pre-wrap break-all text-gray-200">
                  <code dangerouslySetInnerHTML={{ __html: highlightCode(codeOutput, formatKey) }} />
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
  const isMobile = useIsMobile();

  // Generate code output for the currently active format
  const codeOutput = useMemo(
    () => generateCodeOutput(content, detectedType, activeFormat, qrSvgString, qrDataUrl, barcodeFormat),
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
          <span className="text-[8px] text-white/30 font-mono">{lineCount} lines</span>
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
          filename="qrendless-decoder"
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
  const detectedType = useDecoderStore((s) => s.detectedType);
  const barcodeFormat = useDecoderStore((s) => s.barcodeFormat);

  return (
    <div className={`${content ? 'h-full' : ''} flex flex-col min-h-0 relative`}>
      {!content ? (
        /* ── Empty State — Premium Landing ── */
        <div className="scroll-smooth">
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
