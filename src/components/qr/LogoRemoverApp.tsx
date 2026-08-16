'use client';

/**
 * QREndless — QR Logo Remover Tool (v5 — RS Erasure + Structure Map + Validation)
 * ─────────────────────────────────────────────────────────────────────────────
 * Upload a QR code with a logo → remove ONLY the logo → keep original style.
 *
 * v5 ENGINE (per PRD §3–§7):
 *   - QR Structure Map: classify every module (finder/separator/timing/alignment/etc)
 *   - Full-grid logo detection with color/alpha + structural entropy (§3 Step 2)
 *   - Fixed-pattern redraw for structural modules (§4.1)
 *   - RS erasure decoding for exact data module reconstruction (§3 Step 3)
 *   - Mandatory validation gate: dual-decoder + payload match (§6)
 *   - Graceful fallbacks: EC capacity check → regenerate clean QR (§7)
 *
 * Decoding:
 *   - Multi-engine: jsQR (fast) + ZXing (powerful) + VLM (last resort)
 *   - 12 preprocessing strategies for any QR style
 *
 * Layout:
 *   - Initial state: natural height, SEO content visible, page scrolls
 *   - Active state (result): full viewport height, split-panel, overflow-hidden
 *   - Desktop: 45% left preview + flex-1 right controls
 *   - Mobile: 35vh top preview + flex-1 bottom controls
 */

import { useRef, useState, useCallback } from 'react';
import {
  Upload,
  Download,
  CheckCircle2,
  XCircle,
  Loader2,
  ImageIcon,
  RotateCcw,
  FileImage,
  QrCode,
  Shield,
  ShieldCheck,
  Info,
  Eraser,
  Zap,
  Brain,
  Cpu,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { trackQRGenerate, trackQRDownload } from '@/lib/analytics';
import { downloadBlob } from '@/lib/download-utils';
import { useLogoRemoverStore } from '@/lib/logo-remover-store';
import { robustQRDecode, type DecodeResult } from '@/lib/logo-remover-decode';
import { inpaintLogo } from '@/lib/logo-remover-inpaint';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/svg+xml'];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const MIN_OUTPUT_SIZE = 1024;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProcessResult {
  success: boolean;
  data?: string;
  error?: string;
  originalWidth: number;
  originalHeight: number;
  /** Which decoding strategy succeeded */
  strategy?: string;
  /** Which decoding engine succeeded */
  engine?: 'jsqr' | 'zxing' | 'vlm';
  /** Whether VLM fallback was used */
  vlmFallback?: boolean;
  /** Whether logo was detected and removed */
  logoDetected?: boolean;
  /** Logo region bounds */
  logoBounds?: { x: number; y: number; w: number; h: number } | null;
  /** Module shape detected */
  moduleShape?: string;
  /** Which logo detection strategy was used */
  detectionStrategy?: string;
  /** §6: Whether validation gate passed */
  validationPassed?: boolean;
  /** §6: Whether decoded payload matches original */
  payloadMatch?: boolean;
  /** Detection confidence (0-1) */
  confidence?: number;
  /** §7: % of data/EC modules covered by logo */
  moduleCoverage?: number;
  /** §7: % of modules that EC can recover */
  ecCapacity?: number;
  /** §7: Diagnostic message if any */
  diagnosticMessage?: string | null;
  /** Which fallback was used */
  fallbackUsed?: string | null;
  /** Logo position classification */
  logoPosition?: 'center' | 'corner' | 'edge' | 'off-center' | 'multi' | null;
  /** Fix 4: Alpha blending tier counts */
  alphaTiers?: { full: number; soft: number; readable: number } | null;
  /** Fix 2: Decoded mask pattern (0-7) */
  maskPattern?: number | null;
  /** Fix 1: Whether per-block de-interleaved RS was used */
  perBlockRSUsed?: boolean;
  /** Fix 5: Whether enhanced preprocessing retry was used */
  enhancedRetryUsed?: boolean;
  /** Fix 6: Measured quiet zone width in modules */
  quietZoneWidth?: number | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function LogoRemoverApp() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const [processing, setProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const hasResult = result !== null;

  // ─── Process uploaded image ───────────────────────────────────────────────

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      setResult({ success: false, error: 'Unsupported file type. Please upload PNG, JPG, WebP, GIF, BMP, or SVG.', originalWidth: 0, originalHeight: 0 });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setResult({ success: false, error: `File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`, originalWidth: 0, originalHeight: 0 });
      return;
    }

    setProcessing(true);
    setResult(null);
    setPreviewUrl(null);
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    setProcessingStage('Loading image...');

    try {
      // 1. Load image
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

      URL.revokeObjectURL(objectUrl);

      // 2. Try robust multi-strategy decode (jsQR + ZXing + preprocessing)
      setProcessingStage('Decoding with multi-engine pipeline...');

      let decodedResult: DecodeResult | null = null;

      // Use requestAnimationFrame to allow UI to update before heavy computation
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          decodedResult = robustQRDecode(img);
          resolve();
        });
      });

      // 3. If all client-side strategies fail, try VLM fallback
      if (!decodedResult) {
        setProcessingStage('Trying AI vision fallback...');
        try {
          // Convert image to base64 for VLM API
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const base64 = canvas.toDataURL('image/png').split(',')[1];

            const response = await fetch('/api/qr-vlm-decode', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ imageBase64: base64 }),
            });

            const data = await response.json();
            if (data.success && data.data) {
              decodedResult = {
                data: data.data,
                strategy: 'vlm-fallback',
                engine: 'vlm',
              };
            }
          }
        } catch {
          // VLM fallback failed — continue to error
        }
      }

      if (!decodedResult || !decodedResult.data) {
        setResult({
          success: false,
          error: 'Could not read QR code data. The logo or styling may cover too much data for any decoder. Try a QR code with higher error correction (Level H) or a smaller logo.',
          originalWidth: w,
          originalHeight: h,
        });
        setProcessing(false);
        setProcessingStage('');
        return;
      }

      const decodedData = decodedResult.data;

      // 4. Pixel-level logo removal (preserves original style)
      // Instead of regenerating a new QR code, we:
      //   - Detect the logo region in the original image
      //   - Fill only the logo area with correct QR module data
      //   - Keep everything else (pattern, colors, shape) exactly as-is
      setProcessingStage('Detecting and removing logo...');

      // Draw original onto a canvas for inpainting
      const origCanvas = document.createElement('canvas');
      origCanvas.width = w;
      origCanvas.height = h;
      const origCtx = origCanvas.getContext('2d');
      if (!origCtx) throw new Error('Canvas context not available');
      origCtx.drawImage(img, 0, 0, w, h);

      const inpaintResult = await inpaintLogo(origCanvas, decodedData);

      // 5. Set up download canvas and preview
      const hiddenCanvas = hiddenCanvasRef.current;
      if (hiddenCanvas) {
        hiddenCanvas.width = inpaintResult.width;
        hiddenCanvas.height = inpaintResult.height;
        const hCtx = hiddenCanvas.getContext('2d');
        if (hCtx) {
          hCtx.clearRect(0, 0, inpaintResult.width, inpaintResult.height);
          hCtx.drawImage(inpaintResult.canvas, 0, 0);
        }
      }

      // Generate preview URL from result canvas
      const previewDataUrl = inpaintResult.canvas.toDataURL('image/png');
      setPreviewUrl(previewDataUrl);

      // Classify logo position from module coordinates
      let logoPosition: ProcessResult['logoPosition'] = null;
      if (inpaintResult.logoPosition && inpaintResult.logoBounds) {
        const lb = inpaintResult.logoBounds;
        const cx = lb.x + lb.w / 2;
        const cy = lb.y + lb.h / 2;
        const relX = cx / w;
        const relY = cy / h;
        const margin = 0.15;
        if ((relX < margin || relX > 1 - margin) && (relY < margin || relY > 1 - margin)) {
          logoPosition = 'corner';
        } else if (relX < margin || relX > 1 - margin || relY < margin || relY > 1 - margin) {
          logoPosition = 'edge';
        } else if (Math.abs(relX - 0.5) < 0.12 && Math.abs(relY - 0.5) < 0.12) {
          logoPosition = 'center';
        } else {
          logoPosition = 'off-center';
        }
      }

      setResult({
        success: true,
        data: decodedData,
        originalWidth: w,
        originalHeight: h,
        strategy: decodedResult.strategy,
        engine: decodedResult.engine,
        vlmFallback: decodedResult.engine === 'vlm',
        logoDetected: inpaintResult.logoDetected,
        logoBounds: inpaintResult.logoBounds,
        detectionStrategy: inpaintResult.detectionStrategy,
        validationPassed: inpaintResult.validationPassed,
        payloadMatch: inpaintResult.payloadMatch,
        confidence: inpaintResult.confidence,
        moduleCoverage: inpaintResult.moduleCoverage,
        ecCapacity: inpaintResult.ecCapacity,
        diagnosticMessage: inpaintResult.diagnosticMessage,
        fallbackUsed: inpaintResult.fallbackUsed,
        logoPosition,
        alphaTiers: inpaintResult.alphaTiers,
        maskPattern: inpaintResult.maskPattern,
        perBlockRSUsed: inpaintResult.perBlockRSUsed,
        enhancedRetryUsed: inpaintResult.enhancedRetryUsed,
        quietZoneWidth: inpaintResult.quietZoneWidth,
      });

      trackQRGenerate({ tool: 'logo-remover' });
      useLogoRemoverStore.getState().setLastFile(file.name.replace(/\.[^.]+$/, ''), decodedData);

      const engineLabel = decodedResult.engine === 'zxing' ? 'ZXing' : decodedResult.engine === 'vlm' ? 'AI Vision' : 'jsQR';
      if (inpaintResult.logoDetected) {
        if (inpaintResult.validationPassed) {
          toast.success(`Logo removed & validated! Decoded via ${engineLabel}`);
        } else if (inpaintResult.fallbackUsed) {
          toast.success(`Logo removed (fallback: ${inpaintResult.fallbackUsed}). Decoded via ${engineLabel}`);
        } else {
          toast.success(`Logo removed — validation pending. Decoded via ${engineLabel}`);
        }
      } else {
        toast.success(`No logo detected — QR code is already clean. Decoded via ${engineLabel}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setResult({ success: false, error: message, originalWidth: 0, originalHeight: 0 });
    } finally {
      setProcessing(false);
      setProcessingStage('');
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
        color: { dark: '#000000', light: '#FFFFFF' },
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
    useLogoRemoverStore.getState().setLastFile('', '');
  }, []);

  // ─── Gradient backgrounds (matching main site) ────────────────────────────

  const leftGradient = 'bg-gradient-to-br from-primary/5 via-background to-background';
  const rightGradient = 'bg-gradient-to-bl from-emerald-500/5 via-background to-background';

  // ─── Engine badge ────────────────────────────────────────────────────────

  const engineBadge = result?.engine ? (
    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary/10 text-primary">
      {result.engine === 'jsqr' && <Zap className="h-3 w-3" />}
      {result.engine === 'zxing' && <Cpu className="h-3 w-3" />}
      {result.engine === 'vlm' && <Brain className="h-3 w-3" />}
      {result.engine === 'jsqr' ? 'jsQR' : result.engine === 'zxing' ? 'ZXing' : 'AI Vision'}
    </div>
  ) : null;

  // ─── QR Preview Component ─────────────────────────────────────────────────

  const qrPreview = (
    <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden">
      {previewUrl && result?.success ? (
        <div className="flex items-center justify-center w-full h-full p-4 sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Clean QR code without logo"
            className="w-full h-full object-contain"
            style={{ aspectRatio: '1', maxWidth: '380px', imageRendering: 'crisp-edges' }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
            <QrCode className="h-10 w-10 text-primary/40" />
          </div>
          <p className="text-sm text-muted-foreground">Clean QR code preview</p>
          <p className="text-xs text-muted-foreground/70">Upload a logoed QR to see the clean result</p>
        </div>
      )}
    </div>
  );

  // ─── Right Panel Content ──────────────────────────────────────────────────

  const rightPanel = (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain">
      <div className="px-5 sm:px-6 xl:px-8 py-5 sm:py-6 space-y-5">
        {/* Header */}
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Eraser className="h-5 w-5 text-primary" />
            QR Logo Remover
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Upload any QR code with a logo → get a clean one that scans 100%
          </p>
        </div>

        {/* Upload Drop Zone */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200
            flex flex-col items-center justify-center min-h-[180px]
            ${dragActive
              ? 'border-primary bg-primary/5 scale-[1.01]'
              : 'border-muted-foreground/20 bg-muted/20 hover:border-primary/40 hover:bg-muted/40'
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
              <motion.div key="proc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
                <p className="text-xs font-medium text-foreground">{processingStage || 'Decoding & rebuilding...'}</p>
              </motion.div>
            ) : hasResult ? (
              <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                <p className="text-xs font-medium text-foreground">Logo removed!</p>
                <p className="text-[10px] text-muted-foreground">Drop another to process again</p>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2 px-4 text-center">
                <Upload className="h-8 w-8 text-primary/60" />
                <p className="text-xs font-medium text-foreground">Drag & drop or click to upload</p>
                <p className="text-[10px] text-muted-foreground">Any QR style: standard, rounded, custom, logoed</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error Display */}
        <AnimatePresence>
          {result && !result.success && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <div className="flex items-start gap-2">
                <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-destructive">Could not read QR code</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{result.error}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Result */}
        <AnimatePresence>
          {result?.success && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-3">
              {/* Validation badge */}
              {result.validationPassed !== undefined && result.logoDetected && (
                <div className={`flex items-center gap-2 rounded-lg p-2.5 ${result.validationPassed ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30' : 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/30'}`}>
                  {result.validationPassed ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className={`text-[11px] font-medium ${result.validationPassed ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
                      {result.validationPassed
                        ? result.payloadMatch ? 'Validation passed — payload matches exactly' : 'Validated (payload encoding differs)'
                        : result.fallbackUsed ? `Fallback used: ${result.fallbackUsed}` : 'Validation pending — verify output scans correctly'}
                    </p>
                    {result.moduleCoverage !== undefined && result.moduleCoverage > 0 && result.ecCapacity !== undefined && (
                      <p className={`text-[10px] mt-0.5 ${result.validationPassed ? 'text-emerald-600/60 dark:text-emerald-400/60' : 'text-amber-600/60 dark:text-amber-400/60'}`}>
                        Logo covers {(result.moduleCoverage * 100).toFixed(1)}% of modules • EC recovery capacity: {(result.ecCapacity * 100).toFixed(0)}%
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Decoded data */}
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-lg p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {result.logoDetected
                      ? 'Logo removed — original style preserved'
                      : 'No logo detected — QR is already clean'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 font-mono truncate">{result.data}</p>
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1.5 text-[10px] text-emerald-600/60 dark:text-emerald-400/60">
                  <span>{result.originalWidth}×{result.originalHeight}px</span>
                  {result.logoBounds && (
                    <>
                      <span>•</span>
                      <span>Logo: {result.logoBounds.w}×{result.logoBounds.h}px</span>
                    </>
                  )}
                  {result.logoPosition && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Layers className="h-2.5 w-2.5" />
                        {result.logoPosition}
                      </span>
                    </>
                  )}
                  {result.detectionStrategy && (
                    <>
                      <span>•</span>
                      <span>Detect: {result.detectionStrategy}</span>
                    </>
                  )}
                </div>
                {/* Diagnostic message */}
                {result.diagnosticMessage && (
                  <p className="text-[10px] text-amber-600/80 dark:text-amber-400/80 mt-1.5">{result.diagnosticMessage}</p>
                )}
                {/* Fix badges for v6 gap fixes */}
                <div className="flex items-center flex-wrap gap-1 mt-1.5">
                  {result.perBlockRSUsed && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300">
                      Per-block RS
                    </span>
                  )}
                  {result.maskPattern !== null && result.maskPattern !== undefined && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300">
                      Mask {result.maskPattern}
                    </span>
                  )}
                  {result.enhancedRetryUsed && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300">
                      Enhanced retry
                    </span>
                  )}
                  {result.alphaTiers && (result.alphaTiers.soft > 0 || result.alphaTiers.readable > 0) && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300">
                      α: {result.alphaTiers.full}F/{result.alphaTiers.soft}S/{result.alphaTiers.readable}R
                    </span>
                  )}
                  {result.quietZoneWidth !== null && result.quietZoneWidth !== undefined && result.quietZoneWidth < 4 && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                      Quiet zone {result.quietZoneWidth}&lt;4
                    </span>
                  )}
                </div>
                {/* Strategy info */}
                {result.strategy && (
                  <div className="flex items-center flex-wrap gap-1.5 mt-2">
                    {engineBadge}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                      {result.strategy}
                    </span>
                    {result.vlmFallback && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                        <Brain className="h-3 w-3" />
                        AI fallback
                      </span>
                    )}
                    {result.fallbackUsed && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                        Fallback: {result.fallbackUsed}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Download buttons */}
              <div className="flex gap-2">
                <Button onClick={handleDownloadPNG} className="flex-1 gap-1.5" size="sm">
                  <Download className="h-3.5 w-3.5" />
                  PNG
                </Button>
                <Button onClick={handleDownloadSVG} variant="outline" className="flex-1 gap-1.5" size="sm">
                  <FileImage className="h-3.5 w-3.5" />
                  SVG
                </Button>
                <Button onClick={handleReset} variant="ghost" className="gap-1.5 text-muted-foreground" size="sm">
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Engine info */}
        <div className="flex items-start gap-2 text-[10px] text-muted-foreground bg-muted/30 rounded-lg p-3">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
          <span>
            <strong>v5 Engine (PRD §3–§7):</strong> Structure map → full-grid detection → RS erasure decoding → fixed-pattern redraw → validation gate.
            Only the logo area is modified — your QR&apos;s pattern, colors, and style are preserved.
            Decoded via jsQR → ZXing → AI Vision fallback.
            <strong> 100% browser-based</strong> — nothing uploaded unless AI fallback is needed.
          </span>
        </div>
      </div>
    </div>
  );

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className={`${hasResult ? 'h-full' : ''} flex flex-col min-h-0 relative`}>
      {/* Hidden canvas for PNG download */}
      <canvas ref={hiddenCanvasRef} className="hidden" />

      {hasResult ? (
        /* ── Active mode: Full-height split-panel (like Decoder/Enhancer) ── */
        <div className="h-full flex flex-col lg:flex-row">
          {/* Desktop Left: QR Preview (45%) */}
          <div className={`hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden ${leftGradient}`}>
            {qrPreview}
          </div>

          {/* Desktop Right: Controls (flex-1) */}
          <div className={`hidden lg:flex flex-1 flex-col ${rightGradient} relative`}>
            {rightPanel}
          </div>

          {/* Mobile: 35vh top preview + flex-1 bottom controls */}
          <div className="flex-1 min-h-0 flex flex-col lg:hidden">
            <div style={{ height: '35vh' }} className={`shrink-0 ${leftGradient} overflow-hidden`}>
              {qrPreview}
            </div>
            <div className="flex-1 min-h-0 bg-background rounded-t-[28px] -mt-5 z-10 overflow-hidden">
              {rightPanel}
            </div>
          </div>
        </div>
      ) : (
        /* ── Initial mode: Natural height, side-by-side cards ── */
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 mb-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Eraser className="h-4.5 w-4.5 text-primary" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">QR Code Logo Remover</h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
              Upload any QR code with a logo — works with all styles &amp; patterns
            </p>
          </div>

          {/* Two-panel layout for initial state */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left: Upload */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Upload className="h-4 w-4 text-primary" />
                Upload QR Code
              </h3>

              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200
                  flex flex-col items-center justify-center min-h-[200px]
                  ${dragActive
                    ? 'border-primary bg-primary/5 scale-[1.01]'
                    : 'border-muted-foreground/20 bg-muted/20 hover:border-primary/40 hover:bg-muted/40'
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
                    <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                      <Loader2 className="h-8 w-8 text-primary animate-spin" />
                      <p className="text-xs font-medium">{processingStage || 'Processing...'}</p>
                    </motion.div>
                  ) : (
                    <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2 text-center">
                      <ImageIcon className="h-8 w-8 text-primary/50" />
                      <p className="text-xs font-medium">Drag & drop or click to upload</p>
                      <p className="text-[10px] text-muted-foreground">Any QR style: standard, rounded, custom, logoed</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-3 flex items-start gap-1.5 text-[10px] text-muted-foreground">
                <Shield className="h-3 w-3 shrink-0 mt-0.5 text-primary/50" />
                <span>RS erasure decoding + validation gate — exact reconstruction, any logo position</span>
              </div>
            </div>

            {/* Right: Preview placeholder */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Clean QR Code
              </h3>

              <div className="flex flex-col items-center justify-center rounded-xl bg-white border border-border min-h-[200px] gap-2">
                <QrCode className="h-10 w-10 text-muted-foreground/20" />
                <p className="text-xs text-muted-foreground">Clean QR preview will appear here</p>
              </div>

              {/* Error display (initial mode) */}
              <AnimatePresence>
                {result && !result.success && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                    <div className="flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      <p className="text-[10px] text-muted-foreground">{result.error}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Supported QR styles */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-muted-foreground">
            <span>Works with:</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Standard</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Rounded dots</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Circles</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Diamonds</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Custom colors</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Any position</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Multiple logos</span>
            <span className="px-2 py-0.5 rounded-full bg-muted/50">Corner/edge logos</span>
          </div>
        </div>
      )}
    </div>
  );
}
