'use client';

/**
 * QREndless — QR Logo Remover Tool
 * ─────────────────────────────────────────────────────────────────────────────
 * Upload a QR code with a logo → decode the data → regenerate a clean QR code
 * without the logo. Output is pixel-perfect, same-to-same, and scans 100%.
 *
 * Engine Logic:
 *   1. Upload image → draw to off-screen Canvas → get ImageData
 *   2. jsQR decodes the raw data (URL/text) from the image
 *   3. qrcode regenerates a brand-new, perfectly clean QR code from that data
 *   4. Render onto display Canvas at same resolution (min 1024px)
 *   5. If jsQR cannot read (logo covers too much), show clear warning
 *
 * 100% browser-based. No server. No uploads.
 */

import { useRef, useState, useCallback } from 'react';
import {
  Upload,
  Download,
  CheckCircle2,
  XCircle,
  Loader2,
  ImageIcon,
  AlertTriangle,
  RotateCcw,
  FileImage,
  QrCode,
  Shield,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { trackQRGenerate, trackQRDownload } from '@/lib/analytics';
import { downloadBlob } from '@/lib/download-utils';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/svg+xml'];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const MIN_OUTPUT_SIZE = 1024;

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProcessResult {
  success: boolean;
  data?: string;
  error?: string;
  originalWidth: number;
  originalHeight: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function LogoRemoverApp() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // ─── Process uploaded image ───────────────────────────────────────────────

  const processImage = useCallback(async (file: File) => {
    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setResult({ success: false, error: 'Unsupported file type. Please upload PNG, JPG, WebP, GIF, BMP, or SVG.', originalWidth: 0, originalHeight: 0 });
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setResult({ success: false, error: `File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`, originalWidth: 0, originalHeight: 0 });
      return;
    }

    setProcessing(true);
    setResult(null);
    setFileName(file.name.replace(/\.[^.]+$/, ''));

    try {
      // 1. Load image onto off-screen canvas
      const img = document.createElement('img');
      const objectUrl = URL.createObjectURL(file);
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image. The file may be corrupted.'));
        img.src = objectUrl;
      });

      const w = img.naturalWidth;
      const h = img.naturalHeight;

      if (w < 10 || h < 10) {
        throw new Error('Image is too small to contain a QR code.');
      }

      // Draw to off-screen canvas to get pixel data
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) throw new Error('Canvas not supported in this browser.');
      offCtx.drawImage(img, 0, 0, w, h);
      const imageData = offCtx.getImageData(0, 0, w, h);

      URL.revokeObjectURL(objectUrl);

      // 2. Decode with jsQR
      const jsQR = (await import('jsqr')).default;
      const code = jsQR(imageData.data, w, h);

      if (!code || !code.data) {
        setResult({
          success: false,
          error: 'Could not read QR code. The logo may cover too much data for decoding. Try a QR code with a smaller logo or higher error correction.',
          originalWidth: w,
          originalHeight: h,
        });
        setProcessing(false);
        return;
      }

      const decodedData = code.data;

      // 3. Regenerate clean QR code with qrcode library
      const QRCode = await import('qrcode');

      // Calculate output size: same as original, min 1024px
      const outputSize = Math.max(w, h, MIN_OUTPUT_SIZE);

      // Generate QR code to a Data URL
      const qrDataUrl: string = await QRCode.toDataURL(decodedData, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: outputSize,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      // 4. Render onto display canvas
      const displayCanvas = displayCanvasRef.current;
      const hiddenCanvas = hiddenCanvasRef.current;

      if (displayCanvas && hiddenCanvas) {
        const qrImg = document.createElement('img');
        qrImg.src = qrDataUrl;
        await new Promise<void>((resolve) => { qrImg.onload = () => resolve(); });

        // Display canvas (for visible preview)
        displayCanvas.width = outputSize;
        displayCanvas.height = outputSize;
        const ctx = displayCanvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, outputSize, outputSize);
          ctx.drawImage(qrImg, 0, 0, outputSize, outputSize);
        }

        // Hidden canvas for high-res PNG download
        hiddenCanvas.width = outputSize;
        hiddenCanvas.height = outputSize;
        const hCtx = hiddenCanvas.getContext('2d');
        if (hCtx) {
          hCtx.clearRect(0, 0, outputSize, outputSize);
          hCtx.drawImage(qrImg, 0, 0, outputSize, outputSize);
        }

        setPreviewUrl(qrDataUrl);
      }

      setResult({
        success: true,
        data: decodedData,
        originalWidth: w,
        originalHeight: h,
      });

      trackQRGenerate({ tool: 'logo-remover' });
      toast.success('Logo removed! Clean QR code generated.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setResult({ success: false, error: message, originalWidth: 0, originalHeight: 0 });
    } finally {
      setProcessing(false);
    }
  }, []);

  // ─── File input handler ───────────────────────────────────────────────────

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
  }, [processImage]);

  // ─── Drag & Drop ──────────────────────────────────────────────────────────

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processImage(file);
  }, [processImage]);

  // ─── Download PNG ─────────────────────────────────────────────────────────

  const handleDownloadPNG = useCallback(() => {
    const canvas = hiddenCanvasRef.current;
    if (!canvas || !result?.success) return;

    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `${fileName || 'clean-qr'}.png`);
        trackQRDownload({ format: 'png', tool: 'logo-remover' });
        toast.success('PNG downloaded!');
      }
    }, 'image/png');
  }, [result, fileName]);

  // ─── Download SVG ─────────────────────────────────────────────────────────

  const handleDownloadSVG = useCallback(async () => {
    if (!result?.success || !result.data) return;

    try {
      const QRCode = await import('qrcode');
      const svgString: string = await QRCode.toString(result.data, {
        type: 'svg',
        errorCorrectionLevel: 'M',
        margin: 2,
        width: Math.max(result.originalWidth, result.originalHeight, MIN_OUTPUT_SIZE),
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      downloadBlob(blob, `${fileName || 'clean-qr'}.svg`);
      trackQRDownload({ format: 'svg', tool: 'logo-remover' });
      toast.success('SVG downloaded!');
    } catch {
      toast.error('Failed to generate SVG.');
    }
  }, [result, fileName]);

  // ─── Reset ────────────────────────────────────────────────────────────────

  const handleReset = useCallback(() => {
    setResult(null);
    setPreviewUrl(null);
    setFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    const displayCanvas = displayCanvasRef.current;
    if (displayCanvas) {
      const ctx = displayCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);
    }
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <QrCode className="h-5 w-5 text-primary" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">QR Code Logo Remover</h1>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Upload a QR code with a logo, get a perfectly clean QR code that scans 100%. No uploads, 100% browser-based.
        </p>
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* ── Left Panel: Upload ── */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Upload QR Code
            </h2>

            {/* Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200
                flex flex-col items-center justify-center min-h-[240px] sm:min-h-[280px]
                ${dragActive
                  ? 'border-primary bg-primary/5 scale-[1.02]'
                  : 'border-muted-foreground/25 bg-muted/30 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_TYPES.join(',')}
                onChange={handleFileInput}
                className="hidden"
                aria-label="Upload QR code image"
              />

              <AnimatePresence mode="wait">
                {processing ? (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center gap-3"
                  >
                    <Loader2 className="h-10 w-10 text-primary animate-spin" />
                    <p className="text-sm font-medium text-foreground">Processing your QR code...</p>
                    <p className="text-xs text-muted-foreground">Decoding data and rebuilding clean QR</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center gap-3 px-4 text-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                      <ImageIcon className="h-7 w-7 text-primary" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      Drag & drop your QR code here
                    </p>
                    <p className="text-xs text-muted-foreground">
                      or click to browse — PNG, JPG, WebP, SVG
                    </p>
                    <Badge variant="secondary" className="text-[10px]">
                      <Shield className="h-3 w-3 mr-1" />
                      Processed locally — nothing uploaded
                    </Badge>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Info note */}
            <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary/70" />
              <span>
                <strong>How it works:</strong> We read the data from your QR code (even with a logo),
                then rebuild a perfectly clean QR code from that exact data. The result scans 100% every time.
              </span>
            </div>
          </div>

          {/* Error Display */}
          <AnimatePresence>
            {result && !result.success && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-xl border border-destructive/30 bg-destructive/5 p-4"
              >
                <div className="flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-destructive">Could not process QR code</p>
                    <p className="text-xs text-muted-foreground mt-1">{result.error}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Right Panel: Preview & Download ── */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Clean QR Code
            </h2>

            {/* Canvas Preview */}
            <div className="relative flex items-center justify-center rounded-xl bg-white border border-border min-h-[240px] sm:min-h-[280px] overflow-hidden">
              {result?.success && previewUrl ? (
                <canvas
                  ref={displayCanvasRef}
                  className="max-w-full max-h-[280px] sm:max-h-[340px]"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <QrCode className="h-12 w-12 opacity-20" />
                  <p className="text-xs">Clean QR code will appear here</p>
                </div>
              )}
            </div>

            {/* Hidden canvas for PNG download */}
            <canvas ref={hiddenCanvasRef} className="hidden" />

            {/* Success Info */}
            <AnimatePresence>
              {result?.success && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-4 space-y-3"
                >
                  {/* Data preview */}
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">QR data decoded successfully</span>
                    </div>
                    <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 font-mono truncate">
                      {result.data}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-emerald-600/60 dark:text-emerald-400/60">
                      <span>Original: {result.originalWidth}×{result.originalHeight}px</span>
                      <span>•</span>
                      <span>Output: {Math.max(result.originalWidth, result.originalHeight, MIN_OUTPUT_SIZE)}px</span>
                    </div>
                  </div>

                  {/* Download Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      onClick={handleDownloadPNG}
                      className="flex-1 gap-2"
                      size="lg"
                    >
                      <Download className="h-4 w-4" />
                      Download PNG
                    </Button>
                    <Button
                      onClick={handleDownloadSVG}
                      variant="outline"
                      className="flex-1 gap-2"
                      size="lg"
                    >
                      <FileImage className="h-4 w-4" />
                      Download SVG
                    </Button>
                  </div>

                  {/* Reset */}
                  <Button
                    onClick={handleReset}
                    variant="ghost"
                    className="w-full gap-2 text-muted-foreground"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Process another QR code
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Empty state hint */}
            {!result && (
              <div className="mt-4 text-center text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 inline mr-1 opacity-50" />
                Upload a QR code with a logo to get started
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom trust badges */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Badge variant="secondary" className="text-[10px] gap-1">
          <Shield className="h-3 w-3" /> Zero Upload
        </Badge>
        <Badge variant="secondary" className="text-[10px] gap-1">
          <QrCode className="h-3 w-3" /> 100% Scan Rate
        </Badge>
        <Badge variant="secondary" className="text-[10px] gap-1">
          <CheckCircle2 className="h-3 w-3" /> Same Data
        </Badge>
        <Badge variant="secondary" className="text-[10px] gap-1">
          <ImageIcon className="h-3 w-3" /> Min 1024px
        </Badge>
      </div>
    </div>
  );
}
