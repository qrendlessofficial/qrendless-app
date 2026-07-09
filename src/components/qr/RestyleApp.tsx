'use client';

/**
 * QRForge PRO - QR Restyle Tool
 * Upload any styled QR → extract colors & data → generate new QR with your data
 *
 * Layout matches QR Generator download page exactly:
 * Desktop: 45/43% left (QR showcase, gradient, no scroll) + flex-1 right (controls, scrollable)
 * Mobile: 40vh QR top (no scroll) + rounded card overlay controls (scrollable)
 */

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  useRestyleStore,
  compileContent,
  parseToCustomSchema,
  type DotStyle,
  type CornerStyle,
  type ErrorCorrection,
  type QuickType,
  type EntryMode,
} from '@/lib/restyle-store';
import { generateQR } from '@/lib/qr-generator';
import { getScannerPool } from '@/lib/worker-pool';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import {
  Upload,
  Palette,
  QrCode,
  Pipette,
  Download,
  Zap,
  Wrench,
  Plus,
  X,
  Copy,
  Check,
  RotateCcw,
  Link2,
  Type,
  User,
  Wifi,
  Mail,
  Phone,
  MessageSquare,
  Shield,
  Sparkles,
  CheckCircle2,
  Braces,
  Info,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

// ─── Color Extraction Engine ─────────────────────────────────────────────────

/**
 * Extract foreground and background colors from a QR code image.
 * Strategy:
 *   Background: sample top-left corner grid (likely quiet zone)
 *   Foreground: sample center of top-left finder pattern (dark area)
 */
function extractColors(
  imageData: ImageData,
  width: number,
  height: number
): { fg: string; bg: string } {
  const data = imageData.data;

  // Helper: get pixel RGB at (x, y)
  const getPixel = (x: number, y: number): [number, number, number] => {
    const idx = (y * width + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Helper: average color of a rectangular region
  const avgColor = (
    x1: number, y1: number, x2: number, y2: number
  ): [number, number, number] => {
    let r = 0, g = 0, b = 0, count = 0;
    const step = Math.max(1, Math.floor((x2 - x1) / 10));
    for (let y = y1; y < y2; y += step) {
      for (let x = x1; x < x2; x += step) {
        const [pr, pg, pb] = getPixel(x, y);
        r += pr; g += pg; b += pb; count++;
      }
    }
    return count > 0
      ? [Math.round(r / count), Math.round(g / count), Math.round(b / count)]
      : [0, 0, 0];
  };

  // Helper: RGB to HEX
  const toHex = (r: number, g: number, b: number): string =>
    '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');

  // Background: top-left corner (quiet zone area)
  const bgSample = avgColor(0, 0, Math.min(width, 40), Math.min(height, 40));
  const bg = toHex(...bgSample);

  // Foreground: sample center of the image (likely finder pattern or dark module area)
  // QR finder patterns are at: top-left, top-right, bottom-left
  // We sample the center of the top-left finder pattern region
  const moduleSize = Math.max(1, Math.floor(Math.min(width, height) / 25));
  const fgCx = moduleSize * 4;
  const fgCy = moduleSize * 4;
  const fgSample = avgColor(
    Math.max(0, fgCx - moduleSize),
    Math.max(0, fgCy - moduleSize),
    Math.min(width, fgCx + moduleSize),
    Math.min(height, fgCy + moduleSize)
  );
  const fg = toHex(...fgSample);

  // Validate: fg should be darker than bg. If not, swap.
  const bgLum = bgSample[0] * 0.299 + bgSample[1] * 0.587 + bgSample[2] * 0.114;
  const fgLum = fgSample[0] * 0.299 + fgSample[1] * 0.587 + fgSample[2] * 0.114;
  if (fgLum > bgLum) {
    return { fg: bg, bg: fg };
  }

  return { fg, bg };
}

/**
 * Downscale image to max dimension for faster processing
 */
function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  }
  return { canvas, width: w, height: h };
}

// ─── Upload Zone Component (standalone, used in full-page empty state) ────────

function UploadZone() {
  const setOriginalImageUrl = useRestyleStore((s) => s.setOriginalImageUrl);
  const setExtractedData = useRestyleStore((s) => s.setExtractedData);
  const setEntryMode = useRestyleStore((s) => s.setEntryMode);
  const addCustomField = useRestyleStore((s) => s.addCustomField);
  const updateCustomFormData = useRestyleStore((s) => s.updateCustomFormData);
  const processing = useRestyleStore((s) => s.processing);
  const setProcessing = useRestyleStore((s) => s.setProcessing);
  const resetAll = useRestyleStore((s) => s.resetAll);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Unsupported image format. Use PNG, JPG, WEBP, or SVG.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`File too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB).`);
      return;
    }

    setProcessing(true);
    const objectUrl = URL.createObjectURL(file);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = objectUrl;
      });

      // Downscale for faster processing
      const { canvas, width, height } = downscaleImage(img, 800);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not available');

      const imageData = ctx.getImageData(0, 0, width, height);

      // 1. Extract colors
      const { fg, bg } = extractColors(imageData, width, height);

      // 2. Decode data using worker pool
      let decodedText: string | null = null;
      try {
        const pool = getScannerPool();
        await pool.preWarm();
        const results = await pool.scan(imageData, width, height, false);
        if (results.length > 0) {
          decodedText = results[0].content;
        }
      } catch {
        // Worker pool might not be available, try BarcodeDetector
        try {
          if ('BarcodeDetector' in window) {
            const bd = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
            const detected = await bd.detect(canvas);
            if (detected.length > 0 && detected[0].rawValue) {
              decodedText = detected[0].rawValue;
            }
          }
        } catch { /* fallback silently */ }
      }

      // 3. Set extracted data + colors (auto-fills quick mode)
      setExtractedData(decodedText, fg, bg);

      // 4. Set original image URL for preview
      try {
        const dataUrl = canvas.toDataURL('image/png');
        setOriginalImageUrl(dataUrl);
      } catch {
        setOriginalImageUrl(objectUrl);
      }

      // 5. Smart auto-detect: if not standard format, switch to custom mode
      if (decodedText) {
        const isStandardFormat =
          /^https?:\/\//i.test(decodedText) ||
          /^mailto:/i.test(decodedText) ||
          /^tel:/i.test(decodedText) ||
          /^WIFI:/i.test(decodedText) ||
          /BEGIN:VCARD/i.test(decodedText) ||
          /^smsto:/i.test(decodedText);

        if (!isStandardFormat) {
          // Auto-switch to custom mode and parse the data
          setEntryMode('custom');
          const { schema, formData } = parseToCustomSchema(decodedText);
          // Clear default schema and set parsed one
          const store = useRestyleStore.getState();
          store.resetAll();
          setExtractedData(decodedText, fg, bg);
          setOriginalImageUrl(useRestyleStore.getState().originalImageUrl);
          // Re-apply parsed schema
          schema.forEach((field) => {
            addCustomField(field.label, field.key);
          });
          Object.entries(formData).forEach(([key, value]) => {
            updateCustomFormData(key, value);
          });
        }
      }

      if (decodedText) {
        toast.success('QR decoded & style extracted!', {
          description: 'Colors and data detected. Customize your new QR on the right.',
          duration: 3000,
        });
      } else {
        toast.warning('Could not decode QR data', {
          description: 'Style colors were extracted. Enter your own data on the right.',
          duration: 4000,
        });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setProcessing(false);
    }
  }, [setExtractedData, setOriginalImageUrl, setEntryMode, setProcessing, addCustomField, updateCustomFormData, resetAll]);

  // Paste support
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
    <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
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
        aria-label="Upload QR code image"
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
              <p className="text-[11px] font-bold text-foreground">Analyzing...</p>
              <p className="text-[8px] text-muted-foreground mt-0.5">Extracting style</p>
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
                {dragActive ? 'Drop QR image here' : 'Drop QR image here, or browse'}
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
                Styled QR codes & screenshots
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
    </div>
  );
}

// ─── QR Showcase (gradient background, no scroll — like Generator download page) ─

function QRShowcase() {
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);
  const bgColor = useRestyleStore((s) => s.bgColor);
  const fgColor = useRestyleStore((s) => s.fgColor);
  const extractedFgColor = useRestyleStore((s) => s.extractedFgColor);
  const extractedBgColor = useRestyleStore((s) => s.extractedBgColor);
  const resetAll = useRestyleStore((s) => s.resetAll);

  const displayUrl = generatedQrDataUrl || originalImageUrl;
  const displayBgColor = generatedQrDataUrl ? bgColor : extractedBgColor;

  return (
    <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-0 sm:py-4">
      {/* Reset button — top left */}
      <button
        onClick={resetAll}
        className="absolute top-3 left-3 z-20 h-7 w-7 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors"
        aria-label="Start over"
      >
        <RotateCcw className="h-3.5 w-3.5 text-white/80" />
      </button>

      {/* Decorative glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary-foreground/6 blur-3xl" />
      </div>

      {/* Top badges */}
      <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
        <Badge className="bg-white/15 text-white border-white/20 backdrop-blur-sm text-[9px] sm:text-[10px]">
          <Sparkles className="h-2.5 w-2.5 mr-1" />
          RESTYLED
        </Badge>
        {generatedQrDataUrl && (
          <Badge className="bg-emerald-400/20 text-emerald-100 border-emerald-400/30 backdrop-blur-sm text-[9px] sm:text-[10px]">
            <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
            LIVE
          </Badge>
        )}
        <Badge className="bg-primary-foreground/20 text-primary-foreground/80 border-primary-foreground/30 backdrop-blur-sm text-[9px] sm:text-[10px]">
          <Pipette className="h-2.5 w-2.5 mr-1" />
          {extractedFgColor}
        </Badge>
      </div>

      {/* QR Code container — fills available space, no scroll */}
      <div className="relative z-10 flex items-center justify-center w-full flex-1 min-h-0 px-3 sm:px-6">
        <div className="relative flex items-center justify-center overflow-hidden"
          style={{
            width: '70%',
            maxWidth: '380px',
            aspectRatio: '1',
          }}>

          {/* Semi-transparent dashed box (like Generator showcase) */}
          <div className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200"
            style={{
              border: '2px dashed rgba(255,255,255,0.22)',
              backgroundColor: 'rgba(255,255,255,0.04)',
            }} />

          {/* QR Code — 88% of box */}
          <div className="relative flex items-center justify-center"
            style={{ width: '88%', height: '88%' }}>
            {/* Glow behind QR */}
            <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />

            {/* THE QR IMAGE — backgroundColor rendered HERE */}
            <div className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20"
              style={{ backgroundColor: displayBgColor }}>
              {displayUrl ? (
                <img
                  src={displayUrl}
                  alt={generatedQrDataUrl ? 'Restyled QR code' : 'Original QR code'}
                  className="w-full h-full object-contain p-2 sm:p-3"
                  style={{ imageRendering: 'crisp-edges' }}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <QrCode className="h-12 w-12 text-white/30" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom info strip */}
      <div className="relative z-10 flex items-center gap-2 mt-1 sm:mt-2">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: fgColor }} />
          <span className="text-[9px] font-medium text-white/70">FG: {fgColor}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: bgColor }} />
          <span className="text-[9px] font-medium text-white/70">BG: {bgColor}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Right Panel: Customization & Generation ─────────────────────────────────

function RightPanel() {
  const entryMode = useRestyleStore((s) => s.entryMode);
  const setEntryMode = useRestyleStore((s) => s.setEntryMode);
  const quickType = useRestyleStore((s) => s.quickType);
  const setQuickType = useRestyleStore((s) => s.setQuickType);
  const fgColor = useRestyleStore((s) => s.fgColor);
  const bgColor = useRestyleStore((s) => s.bgColor);
  const setFgColor = useRestyleStore((s) => s.setFgColor);
  const setBgColor = useRestyleStore((s) => s.setBgColor);
  const dotStyle = useRestyleStore((s) => s.dotStyle);
  const setDotStyle = useRestyleStore((s) => s.setDotStyle);
  const cornerStyle = useRestyleStore((s) => s.cornerStyle);
  const setCornerStyle = useRestyleStore((s) => s.setCornerStyle);
  const errorCorrection = useRestyleStore((s) => s.errorCorrection);
  const setErrorCorrection = useRestyleStore((s) => s.setErrorCorrection);
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);
  const setGeneratedQR = useRestyleStore((s) => s.setGeneratedQR);
  const processing = useRestyleStore((s) => s.processing);

  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = useCallback(async () => {
    const store = useRestyleStore.getState();
    const content = compileContent(store);

    if (!content || !content.trim()) {
      toast.error('Enter some data first to generate a QR code');
      return;
    }

    setGenerating(true);
    try {
      const result = await generateQR(content, {
        errorCorrectionLevel: errorCorrection,
        width: 512,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      });

      if (result.success) {
        setGeneratedQR(result.dataUrl ?? null, result.svgString ?? null);
        toast.success('QR generated!', { duration: 2000 });
      } else {
        toast.error(result.error || 'Failed to generate QR code');
      }
    } catch {
      toast.error('QR generation failed unexpectedly');
    } finally {
      setGenerating(false);
    }
  }, [fgColor, bgColor, errorCorrection, setGeneratedQR]);

  const handleDownload = useCallback(() => {
    if (!generatedQrDataUrl) return;
    const link = document.createElement('a');
    link.href = generatedQrDataUrl;
    link.download = 'restyled-qr.png';
    link.click();
  }, [generatedQrDataUrl]);

  const handleCopySvg = useCallback(async () => {
    const svgString = useRestyleStore.getState().generatedQrSvgString;
    if (!svgString) return;
    try {
      await navigator.clipboard.writeText(svgString);
      setCopied(true);
      toast.success('SVG copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy SVG');
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
            <Palette className="h-3 w-3 text-primary-foreground" />
          </div>
          <h3 className="text-sm font-bold text-foreground">Customize Your New QR</h3>
        </div>
        <p className="text-[10px] text-muted-foreground">Change the data while keeping the detected style</p>
      </div>

      {/* Entry Mode Toggle */}
      <div className="flex gap-1.5 p-1 bg-muted/50 rounded-lg border border-border/30">
        <button
          onClick={() => setEntryMode('quick')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-all ${
            entryMode === 'quick'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          Quick Modes
        </button>
        <button
          onClick={() => setEntryMode('custom')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-all ${
            entryMode === 'custom'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Custom Schema
        </button>
      </div>

      {/* Color & Style Settings */}
      <div className="space-y-3">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Style Settings</p>

        {/* Colors */}
        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <Label className="text-[10px] font-medium text-muted-foreground">Foreground</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="h-8 w-8 rounded-md border border-border/40 cursor-pointer shrink-0"
              />
              <Input
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="h-8 text-[11px] font-mono"
                maxLength={7}
              />
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-[10px] font-medium text-muted-foreground">Background</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-8 w-8 rounded-md border border-border/40 cursor-pointer shrink-0"
              />
              <Input
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-8 text-[11px] font-mono"
                maxLength={7}
              />
            </div>
          </div>
        </div>

        {/* Dot & Corner Style */}
        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <Label className="text-[10px] font-medium text-muted-foreground">Dot Style</Label>
            <Select value={dotStyle} onValueChange={(v) => setDotStyle(v as DotStyle)}>
              <SelectTrigger className="h-8 text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="rounded">Rounded</SelectItem>
                <SelectItem value="dots">Dots</SelectItem>
                <SelectItem value="classy">Classy</SelectItem>
                <SelectItem value="classy-rounded">Classy Rounded</SelectItem>
                <SelectItem value="extra-rounded">Extra Rounded</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-[10px] font-medium text-muted-foreground">Corner Style</Label>
            <Select value={cornerStyle} onValueChange={(v) => setCornerStyle(v as CornerStyle)}>
              <SelectTrigger className="h-8 text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="dot">Dot</SelectItem>
                <SelectItem value="extra-rounded">Extra Rounded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Error Correction */}
        <div className="space-y-1.5">
          <Label className="text-[10px] font-medium text-muted-foreground">Error Correction</Label>
          <Select value={errorCorrection} onValueChange={(v) => setErrorCorrection(v as ErrorCorrection)}>
            <SelectTrigger className="h-8 text-[11px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="L">Low (7%)</SelectItem>
              <SelectItem value="M">Medium (15%)</SelectItem>
              <SelectItem value="Q">Quartile (25%)</SelectItem>
              <SelectItem value="H">High (30%)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-border/30" />

      {/* Form Area */}
      {entryMode === 'quick' ? (
        <QuickModeForm />
      ) : (
        <CustomSchemaForm />
      )}

      {/* Generate Button */}
      <Button
        onClick={handleGenerate}
        disabled={generating || processing}
        className="w-full h-11 gap-2 bg-primary text-primary-foreground shadow-md shadow-primary/20 text-sm font-semibold"
      >
        {generating ? (
          <>
            <div className="h-4 w-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <QrCode className="h-4 w-4" />
            Generate Styled QR
          </>
        )}
      </Button>

      {/* Download & Actions (shown after generation) */}
      {generatedQrDataUrl && (
        <div className="space-y-3">
          <div className="border-t border-border/30" />
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Download & Export</p>
          <div className="flex gap-2">
            <Button
              onClick={handleDownload}
              className="flex-1 gap-1.5 h-9 text-xs font-semibold bg-primary text-primary-foreground"
            >
              <Download className="h-4 w-4" />
              PNG
            </Button>
            <Button
              onClick={handleCopySvg}
              variant="outline"
              className="flex-1 gap-1.5 h-9 text-xs font-semibold"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              SVG
            </Button>
            <DesignJsonButtons store={useRestyleStore} size="sm" className="h-9 text-xs" />
          </div>
        </div>
      )}

      {/* Security notice */}
      <div className="flex items-center justify-center gap-1.5 pt-2">
        <Shield className="h-3 w-3 text-muted-foreground/40" />
        <span className="text-[9px] text-muted-foreground/40 font-medium">100% browser-based · Zero server processing</span>
      </div>
    </div>
  );
}

// ─── Quick Mode Form ─────────────────────────────────────────────────────────

const QUICK_TYPES: Array<{ type: QuickType; icon: React.ElementType; label: string }> = [
  { type: 'url', icon: Link2, label: 'URL' },
  { type: 'text', icon: Type, label: 'Text' },
  { type: 'vcard', icon: User, label: 'vCard' },
  { type: 'wifi', icon: Wifi, label: 'WiFi' },
  { type: 'email', icon: Mail, label: 'Email' },
  { type: 'phone', icon: Phone, label: 'Phone' },
  { type: 'sms', icon: MessageSquare, label: 'SMS' },
];

function QuickModeForm() {
  const quickType = useRestyleStore((s) => s.quickType);
  const setQuickType = useRestyleStore((s) => s.setQuickType);

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Data Type</p>

      {/* Type Pills */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TYPES.map(({ type, icon: Icon, label }) => (
          <button
            key={type}
            onClick={() => setQuickType(type)}
            className={`
              inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition-all
              ${quickType === type
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/30'
              }
            `}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Form Fields */}
      <div className="space-y-2.5">
        <QuickTypeFields type={quickType} />
      </div>
    </div>
  );
}

function QuickTypeFields({ type }: { type: QuickType }) {
  const urlData = useRestyleStore((s) => s.urlData);
  const setUrlData = useRestyleStore((s) => s.setUrlData);
  const textData = useRestyleStore((s) => s.textData);
  const setTextData = useRestyleStore((s) => s.setTextData);
  const vcardData = useRestyleStore((s) => s.vcardData);
  const setVcardData = useRestyleStore((s) => s.setVcardData);
  const wifiData = useRestyleStore((s) => s.wifiData);
  const setWifiData = useRestyleStore((s) => s.setWifiData);
  const emailData = useRestyleStore((s) => s.emailData);
  const setEmailData = useRestyleStore((s) => s.setEmailData);
  const phoneData = useRestyleStore((s) => s.phoneData);
  const setPhoneData = useRestyleStore((s) => s.setPhoneData);
  const smsData = useRestyleStore((s) => s.smsData);
  const setSmsData = useRestyleStore((s) => s.setSmsData);

  const fieldClass = 'h-8 text-[11px]';

  switch (type) {
    case 'url':
      return (
        <div className="space-y-1.5">
          <Label className="text-[10px] font-medium text-muted-foreground">Website URL</Label>
          <div className="relative">
            <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
            <Input
              value={urlData}
              onChange={(e) => setUrlData(e.target.value)}
              placeholder="https://example.com"
              className={`${fieldClass} pl-8`}
            />
          </div>
        </div>
      );

    case 'text':
      return (
        <div className="space-y-1.5">
          <Label className="text-[10px] font-medium text-muted-foreground">Text Content</Label>
          <textarea
            value={textData}
            onChange={(e) => setTextData(e.target.value)}
            placeholder="Enter any text..."
            className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-[11px] placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
          />
        </div>
      );

    case 'vcard':
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">First Name</Label>
              <Input value={vcardData.firstName} onChange={(e) => setVcardData({ firstName: e.target.value })} className={fieldClass} placeholder="John" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Last Name</Label>
              <Input value={vcardData.lastName} onChange={(e) => setVcardData({ lastName: e.target.value })} className={fieldClass} placeholder="Doe" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Phone</Label>
              <Input value={vcardData.phone} onChange={(e) => setVcardData({ phone: e.target.value })} className={fieldClass} placeholder="+1234567890" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Email</Label>
              <Input value={vcardData.email} onChange={(e) => setVcardData({ email: e.target.value })} className={fieldClass} placeholder="john@example.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Organization</Label>
              <Input value={vcardData.org} onChange={(e) => setVcardData({ org: e.target.value })} className={fieldClass} placeholder="Company" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Website</Label>
              <Input value={vcardData.website} onChange={(e) => setVcardData({ website: e.target.value })} className={fieldClass} placeholder="https://..." />
            </div>
          </div>
        </div>
      );

    case 'wifi':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Network Name (SSID)</Label>
            <Input value={wifiData.ssid} onChange={(e) => setWifiData({ ssid: e.target.value })} className={fieldClass} placeholder="MyNetwork" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Password</Label>
            <Input value={wifiData.password} onChange={(e) => setWifiData({ password: e.target.value })} className={fieldClass} placeholder="Password" type="password" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Encryption</Label>
            <Select value={wifiData.encryption} onValueChange={(v) => setWifiData({ encryption: v })}>
              <SelectTrigger className={`${fieldClass}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WPA">WPA/WPA2</SelectItem>
                <SelectItem value="WEP">WEP</SelectItem>
                <SelectItem value="nopass">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'email':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Email Address</Label>
            <Input value={emailData.email} onChange={(e) => setEmailData({ email: e.target.value })} className={fieldClass} placeholder="user@example.com" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Subject</Label>
            <Input value={emailData.subject} onChange={(e) => setEmailData({ subject: e.target.value })} className={fieldClass} placeholder="Hello" />
          </div>
        </div>
      );

    case 'phone':
      return (
        <div className="space-y-1.5">
          <Label className="text-[10px] font-medium text-muted-foreground">Phone Number</Label>
          <Input value={phoneData} onChange={(e) => setPhoneData(e.target.value)} className={fieldClass} placeholder="+1234567890" />
        </div>
      );

    case 'sms':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Phone Number</Label>
            <Input value={smsData.phone} onChange={(e) => setSmsData({ phone: e.target.value })} className={fieldClass} placeholder="+1234567890" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Message</Label>
            <Input value={smsData.message} onChange={(e) => setSmsData({ message: e.target.value })} className={fieldClass} placeholder="Hello!" />
          </div>
        </div>
      );

    default:
      return null;
  }
}

// ─── Custom Schema Form ──────────────────────────────────────────────────────

function CustomSchemaForm() {
  const customSchema = useRestyleStore((s) => s.customSchema);
  const customFormData = useRestyleStore((s) => s.customFormData);
  const removeCustomField = useRestyleStore((s) => s.removeCustomField);
  const updateCustomFormData = useRestyleStore((s) => s.updateCustomFormData);

  const [newLabel, setNewLabel] = useState('');

  // Pre-built quick-add templates (5 presets)
  const PRESET_FIELDS = [
    { label: 'URL', key: 'url', icon: Link2, placeholder: 'https://example.com' },
    { label: 'Email', key: 'email', icon: Mail, placeholder: 'user@gmail.com' },
    { label: 'Phone', key: 'phone', icon: Phone, placeholder: '+1234567890' },
    { label: 'Name', key: 'name', icon: User, placeholder: 'John Doe' },
    { label: 'ID', key: 'id', icon: Braces, placeholder: 'Enter ID...' },
  ] as const;

  function handleAddField() {
    const label = newLabel.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
    const store = useRestyleStore.getState();
    if (store.customSchema.some((f) => f.key === key)) return;
    store.addCustomField(label, key);
    // Initialize empty form data so the row renders immediately
    store.updateCustomFormData(key, '');
    setNewLabel('');
  }

  function handleAddPreset(preset: { label: string; key: string }) {
    const store = useRestyleStore.getState();
    if (store.customSchema.some((f) => f.key === preset.key)) return;
    store.addCustomField(preset.label, preset.key);
    // Initialize empty form data so the row renders immediately
    store.updateCustomFormData(preset.key, '');
  }

  // Compute preview string - show what will actually be encoded in the QR
  const entryMode = useRestyleStore((s) => s.entryMode);
  const previewStr = useMemo(() => {
    if (entryMode !== 'custom') return '';
    return compileContent(useRestyleStore.getState());
  }, [entryMode, customSchema, customFormData]);

  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Custom Schema</p>

      {/* Quick Add Presets */}
      <div className="space-y-1.5">
        <p className="text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Quick Add</p>
        {/* Row 1: URL, Email, Phone */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_FIELDS.slice(0, 3).map((preset) => {
            const Icon = preset.icon;
            const alreadyAdded = customSchema.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => !alreadyAdded && handleAddPreset(preset)}
                disabled={alreadyAdded}
                className={`
                  inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition-all
                  ${alreadyAdded
                    ? 'bg-primary/10 text-primary/40 border border-primary/10 cursor-default'
                    : 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground shadow-sm shadow-primary/10 cursor-pointer active:scale-95'
                  }
                `}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
                {alreadyAdded && <Check className="h-2.5 w-2.5 ml-0.5" />}
              </button>
            );
          })}
        </div>
        {/* Row 2: Name, ID */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_FIELDS.slice(3).map((preset) => {
            const Icon = preset.icon;
            const alreadyAdded = customSchema.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => !alreadyAdded && handleAddPreset(preset)}
                disabled={alreadyAdded}
                className={`
                  inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition-all
                  ${alreadyAdded
                    ? 'bg-primary/10 text-primary/40 border border-primary/10 cursor-default'
                    : 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground shadow-sm shadow-primary/10 cursor-pointer active:scale-95'
                  }
                `}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
                {alreadyAdded && <Check className="h-2.5 w-2.5 ml-0.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Field Input */}
      <div className="space-y-1.5">
        <p className="text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Custom Field</p>
        <div className="flex gap-1.5">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddField(); } }}
            placeholder="Enter field name (e.g. Company, Address)"
            className="h-8 text-[11px] flex-1"
          />
          <button
            type="button"
            onClick={handleAddField}
            className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Field Entries — each with label, input, and remove button */}
      {customSchema.length > 0 && (
      <div className="space-y-2">
        <p className="text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Fields</p>
        {customSchema.map((field) => {
          // Find matching preset for smart placeholder
          const preset = PRESET_FIELDS.find((p) => p.key === field.key);
          return (
            <div key={field.key} className="flex items-end gap-1.5">
              <div className="flex-1 space-y-0.5">
                <Label className="text-[10px] font-medium text-muted-foreground">{field.label}</Label>
                <Input
                  value={customFormData[field.key] || ''}
                  onChange={(e) => updateCustomFormData(field.key, e.target.value)}
                  placeholder={preset?.placeholder || `Enter ${field.label.toLowerCase()}...`}
                  className="h-8 text-[11px]"
                />
              </div>
              <button
                onClick={() => removeCustomField(field.key)}
                className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center text-muted-foreground/50 hover:bg-destructive/10 hover:text-destructive transition-colors border border-border/30"
                title={`Remove ${field.label}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
      )}

      {/* Auto-Preview — only show when there's actual data */}
      {previewStr && previewStr.trim() && (
        <div className="space-y-1">
          <p className="text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">QR Content Preview</p>
          <pre className="p-2.5 rounded-lg bg-muted/40 border border-border/30 text-[10px] font-mono text-foreground/70 whitespace-pre-wrap break-all max-h-[80px] overflow-y-auto">
            {previewStr}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─── Main App Component ──────────────────────────────────────────────────────

export function RestyleApp() {
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);

  // Pre-warm scanner pool on mount
  useEffect(() => {
    getScannerPool().preWarm();
  }, []);

  // No image uploaded: Full-page upload layout
  if (!originalImageUrl) {
    return (
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-4 overflow-y-auto scroll-smooth">
          <div className="max-w-lg mx-auto">
            {/* Header — Trust & Clarity */}
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1.5 mb-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md shadow-primary/20"><Palette className="h-3.5 w-3.5 text-white" /></div>
                <h2 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">QR Restyle</h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">Upload any styled QR code, extract its style & data, generate a new one.</p>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Shield className="h-2.5 w-2.5" />100% Secure</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Zap className="h-2.5 w-2.5" />Instant</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Pipette className="h-2.5 w-2.5" />Style Extract</span>
              </div>
              <div className="flex justify-center mt-2">
                <UploadJsonButton store={useRestyleStore} label="Restyle" size="sm" className="text-[11px] sm:text-xs" />
              </div>
            </div>

            {/* Upload Zone */}
            <UploadZone />

            {/* Supported QR Types — Social Proof */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
                <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm shadow-primary/20">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-bold text-primary dark:text-foreground uppercase tracking-wider">Quick Modes</span>
                <span className="text-[9px] text-primary/60 dark:text-primary/50 text-center leading-tight">URL · Text · vCard · WiFi</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-muted-foreground/10">
                <div className="h-10 w-10 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                  <Eye className="h-5 w-5 text-muted-foreground/40" />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">Custom Schema</span>
                <span className="text-[9px] text-muted-foreground/50 text-center leading-tight">Email · Phone · SMS · Any</span>
              </div>
            </div>

            {/* Info Box — What gets extracted */}
            <div className="mt-3 p-2.5 sm:p-3 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/20">
              <div className="flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-[10px] sm:text-[11px] text-primary/80 dark:text-primary/70 leading-relaxed">
                  Upload any styled QR code. We auto-extract <strong>foreground & background colors</strong>, decode the data, and let you generate a new QR with your own content using the detected style.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Image uploaded: Split layout (matching QR Generator download page exactly)
  // Desktop: 45/43% left (QR showcase, gradient, no scroll) + flex-1 right (controls, scrollable)
  // Mobile: 40vh QR top (no scroll) + rounded card overlay controls (scrollable)
  return (
    <div className="h-full flex flex-col lg:flex-row">
      {/* Left Panel — QR Showcase (gradient background, no scroll, overflow-hidden) */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        <QRShowcase />
      </div>
      {/* Right Panel — Form Controls (subtle gradient, scrollable) */}
      <div className="hidden lg:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
        <div className="flex-1 flex flex-col justify-center px-8 xl:px-12 py-6">
          <RightPanel />
        </div>
      </div>
      {/* Mobile: QR stays visible at top, controls scroll below */}
      <div className="flex-1 min-h-0 flex flex-col lg:hidden">
        {/* QR area — 40% of viewport (consistent with QR Generator) */}
        <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '40vh' }}>
          <QRShowcase />
        </div>
        {/* Controls area — scrolls within remaining space */}
        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
            <RightPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
