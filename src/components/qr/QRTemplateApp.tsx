'use client';

/**
 * QREndless — QR Template Generator (v2 — Power Engine)
 * ─────────────────────────────────────────────────────────────────────────────
 * 3-Step Wizard: Input Data → Generate Unlimited Unique Designs → Download/Settings
 *
 * POWER ENGINE v2:
 * - Uses ALL Customize QR renderer elements via buildTemplateOptions()
 * - Auto-boosts ECC to H for non-square dot styles → SCANNABLE QRs guaranteed
 * - Sets optimal dotSizeRatio/dotGapSize/dotCornerRadius per dot style
 * - Step 3 download page mirrors CustomizeDownloadPage layout:
 *   Size presets, ECC quality, 7-format grid, print sizes, margin, filename,
 *   quick actions, download button
 */

import { useState, useCallback, useEffect, useRef, startTransition } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTemplateStore } from '@/lib/template-store';
import type { TemplateStep } from '@/lib/template-store';
import {
  generateCustomQR,
  downloadCustomFormat,
  generateCustomSVG,
} from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { QRErrorBoundary } from '@/components/shared/QRErrorBoundary';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { ShareButton } from '@/components/shared/ShareButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  QrCode, Sparkles, Download, ArrowLeft, ArrowRight,
  RotateCcw, Palette, Copy, Check, Loader2,
  Image, FileCode2, FileText, Globe, Eye,
  Wand2, RefreshCw, ChevronRight, Shield,
  Printer, CheckCircle2, Code,
  MessageCircle,
} from 'lucide-react';
import { recommendECC, mmToPx } from '@/lib/qr-visual-utils';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Animation Variants ─────────────────────────────────────────────────────

const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
    transition: { duration: 0.2 },
  }),
};

// ─── Format Config (mirrors CustomizeDownloadPage) ──────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-primary' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-primary' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-primary' },
];

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Medium' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '💳' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '🪪' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '🎖️' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '🏷️' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '📱' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '📬' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '📄' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '👕' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '🚪' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '🖼️' },
];

const PDF_PAPER_SIZES = [
  { value: 'a4' as const, label: 'A4', width: 210, height: 297 },
  { value: 'letter' as const, label: 'Letter', width: 215.9, height: 279.4 },
  { value: 'legal' as const, label: 'Legal', width: 215.9, height: 355.6 },
];

// ─── Accent Colors (matches CustomizeDownloadPage) ──────────────────────────

const AC = {
  border: 'border-primary',
  bg: 'bg-primary/5 dark:bg-primary/10',
  text: 'text-primary dark:text-foreground',
  textSub: 'text-primary dark:text-foreground',
  hover: 'hover:border-primary/30',
};

// ─── Copy Modes ──────────────────────────────────────────────────────────────

const COPY_MODES = ['image', 'raw', 'svg', 'base64', 'embed'] as const;
type CopyMode = typeof COPY_MODES[number];

// ─── Helper: Build CustomQROptions from store (ALL elements) ────────────────

function buildTemplateOptions(store: ReturnType<typeof useTemplateStore.getState>): CustomQROptions {
  return {
    data: store.text || 'https://qrendless.pro',
    errorCorrectionLevel: store.errorCorrection,
    size: store.downloadSize,

    // Colors
    foregroundColor: store.dotsColor,
    backgroundColor: store.backgroundColor,

    // Dot style + params
    dotStyle: store.dotStyle,
    dotSizeRatio: store.dotSizeRatio,
    dotGapSize: store.dotGapSize,
    dotCornerRadius: store.dotCornerRadius,

    // Dot separate color
    dotColorEnabled: false,

    // Finder styles
    finderStyle: store.finderStyle,
    finderInnerStyle: store.finderInnerStyle,
    finderScale: store.finderScale,

    // Finder (eye) separate colors
    finderColorEnabled: store.finderColorEnabled || store.cornersSquareColor !== store.dotsColor,
    finderColor: store.finderColorEnabled ? store.finderColor : store.cornersSquareColor,
    innerEyeColorEnabled: store.innerEyeColorEnabled || (store.cornersDotColor !== store.cornersSquareColor && store.cornersDotColor !== store.dotsColor),
    innerEyeColor: store.innerEyeColorEnabled ? store.innerEyeColor : store.cornersDotColor,

    // Finder gradient
    finderGradientEnabled: store.finderGradientEnabled,
    finderGradientType: store.finderGradientType,
    finderGradientStartColor: store.finderGradientStartColor,
    finderGradientEndColor: store.finderGradientEndColor,
    finderGradientAngle: Math.floor(Math.random() * 360),

    // Foreground gradient
    fgGradientEnabled: store.fgGradientEnabled,
    fgGradientType: store.fgGradientType,
    fgGradientStartColor: store.fgGradientStartColor,
    fgGradientEndColor: store.fgGradientEndColor,
    fgGradientAngle: store.fgGradientAngle,
    fgGradientMidColor: null,

    // Background gradient
    bgGradientEnabled: store.bgGradientEnabled,
    bgGradientType: store.bgGradientType,
    bgGradientStartColor: store.bgGradientStartColor,
    bgGradientEndColor: store.bgGradientEndColor,

    // Background pattern
    bgPattern: store.bgPattern,
    bgPatternColor: store.bgPatternColor,
    bgPatternOpacity: store.bgPatternOpacity,
    bgPatternScale: store.bgPatternScale,

    // Dot arrangement
    dotArrangementEnabled: store.dotArrangementEnabled,
    dotArrangement: store.dotArrangement,
    dotArrangementStyle1: store.dotArrangementStyle1,
    dotArrangementStyle2: store.dotArrangementStyle2,

    // Logo (template doesn't use logo by default)
    logoEnabled: false,
    logoDataUrl: null,
    logoSize: 0.2,
    logoPadding: 2,
    logoBgColor: '#ffffff',
    logoRounded: true,
    logoBgShape: 'circle' as const,
    logoBorderEnabled: false,
    logoBorderColor: '#000000',
    logoBorderWidth: 1,
    logoOpacity: 1,
    logoShadowEnabled: false,

    // Frame (template doesn't use frame by default)
    frameEnabled: false,
    frameStyle: 'bottom-frame' as const,
    frameColor: '#000000',
    frameTextColor: '#ffffff',
    frameText: '',
    framePadding: 10,
    frameBorderWidth: 2,
    frameCornerRadius: 10,

    // Shadow
    shadowEnabled: store.shadowEnabled,
    shadowColor: store.shadowColor,
    shadowBlur: store.shadowBlur,
    shadowOffsetX: store.shadowOffsetX,
    shadowOffsetY: store.shadowOffsetY,

    // Glow
    glowEnabled: store.glowEnabled,
    glowColor: store.glowColor,
    glowIntensity: store.glowIntensity,
    glowSpread: store.glowSpread,

    // Emboss
    embossEnabled: store.embossEnabled,
    embossDepth: store.embossDepth,

    // Noise
    noiseEnabled: store.noiseEnabled,
    noiseIntensity: store.noiseIntensity,

    // Margin
    qrMargin: store.qrMargin,
  };
}

// ─── Step Indicator ─────────────────────────────────────────────────────────

function StepIndicator({ step, onStepClick }: { step: TemplateStep; onStepClick: (s: TemplateStep) => void }) {
  const steps = [
    { n: 1, label: 'Data' },
    { n: 2, label: 'Design' },
    { n: 3, label: 'Download' },
  ];

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              if (s.n <= step) onStepClick(s.n as TemplateStep);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
              s.n === step
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                : s.n < step
                  ? 'bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer'
                  : 'bg-muted text-muted-foreground cursor-not-allowed'
            }`}
          >
            <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
              s.n === step
                ? 'bg-primary-foreground/20 text-primary-foreground'
                : s.n < step
                  ? 'bg-primary/20 text-primary'
                  : 'bg-muted-foreground/20 text-muted-foreground'
            }`}>
              {s.n < step ? '✓' : s.n}
            </span>
            <span className="hidden sm:inline">{s.label}</span>
          </button>
          {i < steps.length - 1 && (
            <ChevronRight className={`h-3.5 w-3.5 ${s.n < step ? 'text-primary' : 'text-muted-foreground/50'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── QR Preview Component ───────────────────────────────────────────────────

function QRPreview({
  dataUrl,
  isGenerating,
  backgroundColor,
}: {
  dataUrl: string | null;
  isGenerating: boolean;
  backgroundColor: string;
}) {
  if (isGenerating) {
    return (
      <div
        className="w-full aspect-square max-w-[320px] mx-auto rounded-2xl flex items-center justify-center"
        style={{ backgroundColor }}
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
          <span className="text-xs text-muted-foreground">Generating...</span>
        </div>
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className="w-full aspect-square max-w-[320px] mx-auto rounded-2xl flex items-center justify-center border-2 border-dashed border-border/50"
        style={{ backgroundColor }}
      >
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <QrCode className="h-12 w-12 opacity-30" />
          <span className="text-xs">Your QR design will appear here</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full aspect-square max-w-[320px] mx-auto rounded-2xl overflow-hidden shadow-lg shadow-black/5 dark:shadow-black/20"
      style={{ backgroundColor }}
    >
      <img
        src={dataUrl}
        alt="Generated QR code"
        className="w-full h-full object-contain"
        loading="lazy"
      />
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function QRTemplateApp() {
  const store = useTemplateStore();
  const {
    step, setStep,
    text, setText,
    dotStyle, finderStyle, finderInnerStyle, finderScale,
    dotsColor, cornersSquareColor, cornersDotColor,
    backgroundColor,
    finderColorEnabled, finderGradientEnabled,
    fgGradientEnabled,
    bgGradientEnabled,
    bgPattern,
    dotArrangementEnabled,
    shadowEnabled, glowEnabled, embossEnabled, noiseEnabled,
    errorCorrection, downloadSize, downloadFormat,
    generateUniqueStyle, generationCount,
    setErrorCorrection, setDownloadSize, setDownloadFormat,
    setQrMargin, qrMargin,
    resetAll,
    qrDataUrl, setQrDataUrl,
  } = store;

  // ── Local State ──
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [direction, setDirection] = useState(1);
  const [copied, setCopied] = useState(false);
  const [copyMode, setCopyMode] = useState<CopyMode>('image');
  const [pdfPaperSize, setPdfPaperSize] = useState<'a4' | 'letter' | 'legal'>('a4');
  const [filename, setFilename] = useState('qrendless-template');
  const [includeDate, setIncludeDate] = useState(true);
  const [shareLink] = useState('');
  const prevStepRef = useRef(step);

  // Local state for custom size input
  const [sizeInput, setSizeInput] = useState(String(downloadSize));
  const prevDownloadSize = useRef(downloadSize);
  const sizeDebounceRef = useRef<NodeJS.Timeout | null>(null);
  if (prevDownloadSize.current !== downloadSize) {
    prevDownloadSize.current = downloadSize;
    setSizeInput(String(downloadSize));
  }

  // ── Step Direction Tracking ──
  useEffect(() => {
    if (step !== prevStepRef.current) {
      setDirection(step > prevStepRef.current ? 1 : -1);
      prevStepRef.current = step;
    }
  }, [step]);

  // ── Generate QR Preview ──
  const generatePreview = useCallback(async () => {
    if (!text.trim()) return;
    setIsGenerating(true);
    try {
      const options = buildTemplateOptions(useTemplateStore.getState());
      const result = await generateCustomQR({ ...options, size: 512, previewMode: true });
      if (result.success && result.dataUrl) {
        setQrDataUrl(result.dataUrl);
      } else {
        logger.warn('template', 'QR generation warning:', result.error || result.warnings);
        if (result.dataUrl) setQrDataUrl(result.dataUrl);
      }
    } catch (err) {
      logger.error('template', 'QR generation failed:', err);
      toast.error('Failed to generate QR code. Try a different style.');
    } finally {
      setIsGenerating(false);
    }
  }, [text, setQrDataUrl]);

  // ── Auto-generate on style change (Step 2 & 3) ──
  // We re-generate whenever any visual setting changes. The store subscription
  // triggers re-render when these change, which then calls generatePreview.
  useEffect(() => {
    if (step >= 2 && text.trim()) {
      generatePreview();
    }
  }, [step, dotStyle, finderStyle, finderInnerStyle, finderScale,
    dotsColor, cornersSquareColor, cornersDotColor, backgroundColor,
    fgGradientEnabled, finderColorEnabled, finderGradientEnabled, bgGradientEnabled, bgPattern,
    dotArrangementEnabled,
    shadowEnabled, glowEnabled, embossEnabled, noiseEnabled,
    errorCorrection, generatePreview, text]);

  // ── Handle Generate New Design ──
  const handleGenerate = useCallback(() => {
    generateUniqueStyle();
  }, [generateUniqueStyle]);

  // ── Handle Step Navigation ──
  const goToStep = useCallback((newStep: TemplateStep) => {
    if (newStep === 2 && !text.trim()) {
      toast.error('Please enter some text or URL first');
      return;
    }
    if (newStep === 3 && !qrDataUrl) {
      toast.error('Please generate a design first');
      return;
    }
    setStep(newStep);
  }, [text, qrDataUrl, setStep]);

  // ── Get Filename ──
  const getFilename = useCallback(() => {
    const base = filename || 'qrendless-template';
    const date = includeDate ? `-${new Date().toISOString().slice(0, 10)}` : '';
    return `${base}${date}`;
  }, [filename, includeDate]);

  // ── Handle Download ──
  const handleDownload = useCallback(async () => {
    if (!text.trim()) return;
    setIsDownloading(true);
    try {
      const storeState = useTemplateStore.getState();
      const options = buildTemplateOptions(storeState);
      const fmt = storeState.downloadFormat;

      if (fmt === 'png-transparent') {
        // Transparent PNG: set transparent background
        const transOptions = { ...options, transparentBg: true };
        const result = await generateCustomQR(transOptions);
        if (result.success && result.dataUrl) {
          const a = document.createElement('a');
          a.href = result.dataUrl;
          a.download = `${getFilename()}.png`;
          a.click();
        }
      } else if (fmt === 'svg') {
        const svgString = await generateCustomSVG(options);
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${getFilename()}.svg`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        await downloadCustomFormat({ ...options, format: fmt as 'png' | 'jpg' | 'webp' | 'pdf' | 'eps', filename: getFilename() });
      }
      toast.success(`Downloaded as ${fmt.toUpperCase()}`);
    } catch (err) {
      logger.error('template', 'Download failed:', err);
      toast.error('Download failed. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  }, [text, getFilename]);

  // ── Handle Copy ──
  const handleCopy = useCallback(async () => {
    if (!qrDataUrl) return;
    try {
      if (copyMode === 'image') {
        const response = await fetch(qrDataUrl);
        const blob = await response.blob();
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      } else if (copyMode === 'raw') {
        await navigator.clipboard.writeText(text);
      } else if (copyMode === 'svg') {
        const options = buildTemplateOptions(useTemplateStore.getState());
        const svgStr = await generateCustomSVG(options);
        await navigator.clipboard.writeText(svgStr);
      } else if (copyMode === 'base64') {
        await navigator.clipboard.writeText(qrDataUrl);
      } else if (copyMode === 'embed') {
        const options = buildTemplateOptions(useTemplateStore.getState());
        const svgStr = await generateCustomSVG(options);
        const embed = `<img src="data:image/svg+xml;base64,${typeof window !== 'undefined' ? window.btoa(unescape(encodeURIComponent(svgStr))) : ''}" alt="QR Code" />`;
        await navigator.clipboard.writeText(embed);
      }
      setCopied(true);
      toast.success(`Copied as ${copyMode}!`);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      logger.warn('template', 'Copy failed:', err);
      toast.error('Copy failed. Try downloading instead.');
    }
  }, [qrDataUrl, copyMode, text]);

  // ── Handle Print ──
  const handlePrint = useCallback(async () => {
    if (!qrDataUrl) return;
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;
      printWindow.document.write(`<html><head><title>Print QR</title></head><body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;"><img src="${qrDataUrl}" style="max-width:80vh;max-height:80vh;" /></body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } catch (_err) { toast.error('Print failed'); }
  }, [qrDataUrl]);

  // ── Handle WhatsApp Share ──
  const handleWhatsAppShare = useCallback(() => {
    if (!qrDataUrl) return;
    const message = shareLink || text || '';
    if (!message) { toast.error('Nothing to share yet'); return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    toast.success('Opening WhatsApp…', { description: 'Paste into any chat to share' });
  }, [qrDataUrl, shareLink, text]);

  // ── Handle Start Over ──
  const handleStartOver = useCallback(() => {
    resetAll();
    setQrDataUrl(null);
  }, [resetAll, setQrDataUrl]);

  // ── Size helper ──
  const commitSize = useCallback((raw: string) => {
    const trimmed = raw.trim();
    const val = parseInt(trimmed, 10);
    if (!isNaN(val) && val >= 64 && val <= 4096) {
      startTransition(() => setDownloadSize(val));
    } else {
      setSizeInput(String(downloadSize));
    }
  }, [downloadSize, setDownloadSize]);

  const sizeMM = Math.round((downloadSize / 300) * 25.4);

  return (
    <QRErrorBoundary toolLabel="QR Template Generator" onReset={handleStartOver} logPrefix="[Template ErrorBoundary]">
      <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
        <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 dark:bg-primary/15 mb-3">
              <Wand2 className="h-6 w-6 text-primary dark:text-foreground" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              QR Template Generator
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Input your data, generate unlimited unique designs, download your favorite
            </p>
          </div>

          {/* Step Indicator */}
          <div className="mb-8">
            <StepIndicator step={step} onStepClick={goToStep} />
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait" custom={direction}>
            {/* ─── STEP 1: Input Your Data ─────────────────────────────────── */}
            {step === 1 && (
              <motion.div
                key="step-1"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-6"
              >
                <div className="text-center mb-2">
                  <h2 className="text-lg font-bold text-foreground">Input Your Data</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Enter any URL, email, phone number, or plain text
                  </p>
                </div>

                {/* Universal Text Input */}
                <div className="space-y-3">
                  <div className="relative">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Enter URL, email, phone, or any text..."
                      rows={4}
                      className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 resize-none transition-all"
                      maxLength={2048}
                    />
                    <span className="absolute bottom-2 right-3 text-[10px] text-muted-foreground/50">
                      {text.length}/2048
                    </span>
                  </div>

                  {/* Quick-fill buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'URL', value: 'https://example.com' },
                      { label: 'Email', value: 'mailto:hello@example.com' },
                      { label: 'Phone', value: 'tel:+1234567890' },
                      { label: 'WiFi', value: 'WIFI:T:WPA;S:MyNetwork;P:password;;' },
                    ].map((qf) => (
                      <button
                        key={qf.label}
                        type="button"
                        onClick={() => setText(qf.value)}
                        className="px-2 py-1 text-[10px] rounded-full bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {qf.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Start Designing Button */}
                <Button
                  onClick={() => {
                    if (!text.trim()) {
                      toast.error('Please enter some text or URL first');
                      return;
                    }
                    generateUniqueStyle();
                    goToStep(2);
                  }}
                  className="w-full h-12 rounded-xl text-sm font-semibold gap-2"
                  size="lg"
                  disabled={!text.trim()}
                >
                  <Sparkles className="h-4 w-4" />
                  Start Designing
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {/* ─── STEP 2: Generate Your Design ────────────────────────────── */}
            {step === 2 && (
              <motion.div
                key="step-2"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-6"
              >
                <div className="text-center mb-2">
                  <h2 className="text-lg font-bold text-foreground">Generate Your Design</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click the button for a new unique design — never the same twice!
                  </p>
                </div>

                {/* QR Preview */}
                <QRPreview
                  dataUrl={qrDataUrl}
                  isGenerating={isGenerating}
                  backgroundColor={backgroundColor}
                />

                {/* Style Info Badges */}
                {qrDataUrl && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-wrap items-center justify-center gap-1.5"
                  >
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground">
                      {dotStyle}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      {finderStyle}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                      #{generationCount} design
                    </Badge>
                    {fgGradientEnabled && (
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-purple-500/10 text-purple-700 dark:text-purple-300">
                        gradient
                      </Badge>
                    )}
                    {shadowEnabled && (
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-gray-500/10 text-gray-700 dark:text-gray-300">
                        shadow
                      </Badge>
                    )}
                    {glowEnabled && (
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-blue-500/10 text-blue-700 dark:text-blue-300">
                        glow
                      </Badge>
                    )}
                    {errorCorrection === 'H' && (
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-red-500/10 text-red-700 dark:text-red-300">
                        ECC H
                      </Badge>
                    )}
                  </motion.div>
                )}

                {/* Color Preview Strip */}
                {qrDataUrl && (
                  <div className="flex items-center justify-center gap-2">
                    <div className="flex items-center gap-1">
                      <div className="h-4 w-4 rounded-full border border-border/50" style={{ backgroundColor: dotsColor }} />
                      <span className="text-[10px] text-muted-foreground">Dots</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-4 w-4 rounded-full border border-border/50" style={{ backgroundColor: cornersSquareColor }} />
                      <span className="text-[10px] text-muted-foreground">Eyes</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-4 w-4 rounded-full border border-border/50" style={{ backgroundColor: cornersDotColor }} />
                      <span className="text-[10px] text-muted-foreground">Inner</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-4 w-4 rounded-full border border-border/50" style={{ backgroundColor }} />
                      <span className="text-[10px] text-muted-foreground">BG</span>
                    </div>
                  </div>
                )}

                {/* Generate Button — the star of the show */}
                <Button
                  onClick={handleGenerate}
                  className="w-full h-14 rounded-xl text-base font-bold gap-2.5 bg-gradient-to-r from-primary via-primary to-primary/80 hover:from-primary/90 hover:via-primary/90 hover:to-primary/70 shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
                  size="lg"
                  disabled={isGenerating}
                >
                  <motion.div
                    animate={{ rotate: isGenerating ? 360 : 0 }}
                    transition={{ duration: 0.5, repeat: isGenerating ? Infinity : 0, ease: 'linear' }}
                  >
                    {isGenerating ? <Loader2 className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                  </motion.div>
                  ✨ Generate New Design
                </Button>

                {/* Navigation Buttons */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => goToStep(1)}
                    className="flex-1 h-11 rounded-xl gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    onClick={() => goToStep(3)}
                    className="flex-1 h-11 rounded-xl gap-1.5"
                    disabled={!qrDataUrl}
                  >
                    Approve & Download
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 3: Download & Settings (mirrors CustomizeDownloadPage) ─ */}
            {step === 3 && (
              <motion.div
                key="step-3"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-3"
              >
                {/* Final QR Preview */}
                <QRPreview
                  dataUrl={qrDataUrl}
                  isGenerating={isGenerating}
                  backgroundColor={backgroundColor}
                />

                {/* Quick Actions Row */}
                <div className="flex gap-2">
                  <Button
                    onClick={() => goToStep(2)}
                    variant="outline"
                    className="flex-1 h-10 rounded-xl gap-1.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    More Designs
                  </Button>
                  <Button
                    onClick={handleStartOver}
                    variant="ghost"
                    className="flex-1 h-10 rounded-xl gap-1.5 text-xs text-muted-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Start Over
                  </Button>
                </div>

                {/* ─── Download Page (mirrors CustomizeDownloadPage layout) ─── */}
                <div className="flex flex-col gap-2 sm:gap-3">

                  {/* ── 1. Size — presets + custom input + print sizes ── */}
                  <div>
                    <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
                    <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
                      {PIXEL_PRESETS.map((preset) => {
                        const isActive = downloadSize === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => startTransition(() => setDownloadSize(preset.value))}
                            className={`flex flex-col items-center justify-center py-2 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                              isActive
                                ? `${AC.border} ${AC.bg}`
                                : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                            }`}
                          >
                            <span className={`text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{preset.label}</span>
                            <span className={`text-[10px] leading-tight tabular-nums ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{preset.value}px</span>
                          </button>
                        );
                      })}
                    </div>
                    {/* Custom size input + ECC recommendation */}
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex items-center gap-1.5 flex-1">
                        <Input
                          type="number"
                          value={sizeInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setSizeInput(raw);
                            if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                            const parsed = parseInt(raw, 10);
                            if (!isNaN(parsed) && parsed >= 0 && parsed <= 4096) {
                              startTransition(() => setDownloadSize(parsed));
                            }
                          }}
                          onBlur={() => {
                            if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                            commitSize(sizeInput);
                          }}
                          min={0}
                          max={4096}
                          className="h-10 text-sm tabular-nums w-[90px] font-bold text-primary dark:text-foreground"
                          aria-label="Custom size in pixels"
                        />
                        <span className="text-xs text-muted-foreground tabular-nums shrink-0">px</span>
                        <span className="text-xs text-muted-foreground/60 tabular-nums shrink-0">({sizeMM}mm)</span>
                        {sizeMM >= 25 ? (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 shrink-0">✓</span>
                        ) : (
                          <span className="text-xs text-amber-500 shrink-0">⚠</span>
                        )}
                      </div>
                      {errorCorrection !== recommendECC(downloadSize) && (
                        <button
                          type="button"
                          onClick={() => setErrorCorrection(recommendECC(downloadSize))}
                          className="text-xs font-bold px-2 py-0.5 rounded-full border border-primary text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 hover:opacity-80 transition-opacity shrink-0"
                        >
                          Fix ECC → {recommendECC(downloadSize)}
                        </button>
                      )}
                    </div>
                    {/* Print Size presets */}
                    <div className="mt-1.5">
                      <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 flex items-center gap-1">
                        🖨️ Print Sizes
                      </p>
                      <div className="grid grid-cols-5 gap-0.5 sm:gap-1">
                        {PRINT_PRESETS.map((preset) => {
                          const presetPx = mmToPx(preset.mm);
                          const isExact = downloadSize === presetPx;
                          const isClosest = !isExact && !PRINT_PRESETS.some(p => Math.abs(downloadSize - mmToPx(p.mm)) < Math.abs(downloadSize - presetPx));
                          const isActive = isExact || isClosest;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={isExact}
                              onClick={() => startTransition(() => setDownloadSize(presetPx))}
                              className={`flex flex-col items-center justify-center py-1 sm:py-1.5 rounded-md border transition-all duration-100 min-h-[40px] sm:min-h-[44px] ${
                                isActive
                                  ? `${AC.border} ${AC.bg}`
                                  : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                              }`}
                              style={{ touchAction: 'manipulation' }}
                            >
                              <span className="text-[12px] leading-none">{preset.emoji}</span>
                              <span className={`text-[8px] font-bold leading-tight mt-0.5 ${isActive ? AC.text : 'text-foreground'}`}>{preset.name}</span>
                              <span className="text-[7px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* ── 2. Quality — ECC levels ── */}
                  <div>
                    <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {ECC_LEVELS.map((level) => {
                        const isActive = errorCorrection === level.value;
                        return (
                          <button
                            key={level.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setErrorCorrection(level.value)}
                            className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                              isActive
                                ? `${AC.border} ${AC.bg}`
                                : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                            }`}
                          >
                            <span className={`text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{level.label}</span>
                            <span className={`text-[10px] leading-tight ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{level.percent}</span>
                          </button>
                        );
                      })}
                    </div>
                    {errorCorrection === 'H' && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                        <Shield className="h-3 w-3 shrink-0" />
                        High ECC auto-applied for decorative dot style — ensures scannability
                      </p>
                    )}
                  </div>

                  {/* ── 3. Format — 7 format buttons ── */}
                  <div>
                    <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 sm:gap-1.5">
                      {FORMATS.map((fmt) => {
                        const Icon = fmt.icon;
                        const isActive = downloadFormat === fmt.key;
                        return (
                          <button
                            key={fmt.key}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setDownloadFormat(fmt.key)}
                            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                              isActive
                                ? `${AC.border} ${AC.bg}`
                                : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                            }`}
                          >
                            <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : fmt.color}`} />
                            <span className={`text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>
                              {fmt.label}
                            </span>
                            <span className={`text-[9px] leading-tight hidden sm:block ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                              {fmt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* EPS info */}
                  {downloadFormat === 'eps' && (
                    <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2">
                      <p className="text-xs text-primary dark:text-foreground font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
                    </div>
                  )}

                  {/* PDF paper size */}
                  {downloadFormat === 'pdf' && (
                    <div className="space-y-1.5">
                      {sizeMM >= 25 && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 dark:border-primary/30">
                          <CheckCircle2 className="h-3 w-3" />
                          ✓ Print Ready
                        </span>
                      )}
                      <div>
                        <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📄 Paper Size</Label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {PDF_PAPER_SIZES.map((size) => (
                            <button
                              key={size.value}
                              type="button"
                              aria-pressed={pdfPaperSize === size.value}
                              onClick={() => setPdfPaperSize(size.value)}
                              className={`flex flex-col items-center justify-center py-1.5 rounded-md border transition-all min-h-[44px] ${
                                pdfPaperSize === size.value
                                  ? `${AC.border} ${AC.bg}`
                                  : 'border-border hover:border-primary/30 active:scale-95'
                              }`}
                            >
                              <span className={`text-xs font-bold ${pdfPaperSize === size.value ? AC.text : 'text-foreground'}`}>{size.label}</span>
                              <span className="text-xs text-muted-foreground leading-tight">{size.width}×{size.height}mm</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Quiet Zone / Margin ── */}
                  <div>
                    <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
                      📐 Quiet Zone (Margin)
                    </Label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { value: 0, label: '0', desc: 'None' },
                        { value: 1, label: '1x', desc: 'Tight' },
                        { value: 2, label: '2x', desc: 'Std' },
                        { value: 4, label: '4x', desc: 'Safe ★' },
                        { value: 5, label: '5x', desc: 'Max' },
                      ].map((opt) => {
                        const isActive = qrMargin === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setQrMargin(opt.value)}
                            className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                              isActive
                                ? `${AC.border} ${AC.bg}`
                                : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                            }`}
                          >
                            <span className={`text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{opt.label}</span>
                            <span className="text-[10px] text-muted-foreground leading-tight">{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                    {qrMargin < 2 && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                        ⚠️ Low margin may cause scan failures
                      </p>
                    )}
                  </div>

                  {/* ── Filename ── */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="text"
                      value={filename}
                      onChange={(e) => setFilename(e.target.value)}
                      placeholder="qrendless-template"
                      className="h-10 sm:h-7 text-[12px] sm:text-[11px] flex-1 min-w-[140px]"
                    />
                    <span className="text-xs text-muted-foreground shrink-0 tabular-nums">.{(downloadFormat || 'png').replace('png-transparent', 'png')}</span>
                    <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[44px]">
                      <Checkbox
                        id="template-include-date"
                        checked={includeDate}
                        onCheckedChange={(checked) => setIncludeDate(checked === true)}
                        className="h-3.5 w-3.5"
                      />
                      <span className="text-xs text-muted-foreground">Date</span>
                    </label>
                  </div>

                  {/* ── Download Button ── */}
                  <motion.div whileTap={{ scale: isDownloading ? 1 : 0.98 }}>
                    <Button
                      onClick={handleDownload}
                      disabled={isDownloading || !qrDataUrl}
                      className="w-full h-10 sm:h-11 rounded-lg text-[13px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2">
                        {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        Download {downloadFormat.toUpperCase()}
                        {downloadFormat === 'png' && ` (${downloadSize}px)`}
                        {downloadFormat === 'jpg' && ` (${downloadSize}px)`}
                        {downloadFormat === 'webp' && ` (${downloadSize}px)`}
                        {downloadFormat === 'png-transparent' && ` (${downloadSize}px)`}
                        {downloadFormat === 'pdf' && ` (${sizeMM}mm)`}
                        {downloadFormat === 'eps' && ` (${sizeMM}mm)`}
                        {downloadFormat === 'svg' && ' (Vector)'}
                      </span>
                    </Button>
                  </motion.div>

                  {/* ── Quick Actions (5 buttons) ── */}
                  <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!qrDataUrl} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                            {copied ? <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-emerald-500" /> : <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                            <span className="hidden sm:inline">Copy</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent><p className="text-xs">Copy as {copyMode === 'image' ? 'PNG' : copyMode === 'raw' ? 'data' : copyMode.toUpperCase()}</p></TooltipContent>
                      </Tooltip>
                      <ShareButton
                        data={text}
                        disabled={!qrDataUrl}
                        errorCorrectionLevel={errorCorrection}
                        foregroundColor={dotsColor}
                        backgroundColor={backgroundColor}
                        title="QR Template"
                        className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
                      />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={!qrDataUrl} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                            <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            <span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="outline" size="sm" onClick={handlePrint} disabled={!qrDataUrl} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                            <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            <span className="hidden sm:inline">Print</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent><p className="text-xs">Print QR code</p></TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!qrDataUrl}
                            onClick={() => {
                              const modes: CopyMode[] = [...COPY_MODES];
                              const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
                              setCopyMode(modes[nextIdx]);
                              toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
                            }}
                            className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
                          >
                            {copyMode === 'embed' ? <Code className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <FileCode2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                            <span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
                            <span className="hidden sm:inline">{copyMode === 'image' ? 'Image' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* ── Design File (Save / Load JSON) ── */}
                  <DesignJsonButtons
                    store={useTemplateStore}
                    saveDisabled={!qrDataUrl}
                    className="grid grid-cols-2 gap-1 sm:gap-1.5"
                  />

                  {/* ── Style Summary Card ── */}
                  <div className="rounded-xl border border-border/50 bg-card p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Design Summary</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-full border border-border/50" style={{ backgroundColor: dotsColor }} />
                        <span className="text-muted-foreground">Dots: <span className="text-foreground font-medium">{dotStyle}</span></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-full border border-border/50" style={{ backgroundColor: cornersSquareColor }} />
                        <span className="text-muted-foreground">Eyes: <span className="text-foreground font-medium">{finderStyle}</span></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-full border border-border/50" style={{ backgroundColor: cornersDotColor }} />
                        <span className="text-muted-foreground">Inner: <span className="text-foreground font-medium">{finderInnerStyle}</span></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-full border border-border/50" style={{ backgroundColor }} />
                        <span className="text-muted-foreground">BG: <span className="text-foreground font-medium">{backgroundColor}</span></span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {fgGradientEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-purple-500/10 text-purple-700 dark:text-purple-300">FG Gradient</Badge>}
                      {finderGradientEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-blue-500/10 text-blue-700 dark:text-blue-300">Eye Gradient</Badge>}
                      {bgGradientEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">BG Gradient</Badge>}
                      {bgPattern !== 'none' && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-teal-500/10 text-teal-700 dark:text-teal-300">BG Pattern</Badge>}
                      {dotArrangementEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-orange-500/10 text-orange-700 dark:text-orange-300">Dot Pattern</Badge>}
                      {shadowEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-gray-500/10 text-gray-700 dark:text-gray-300">Shadow</Badge>}
                      {glowEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-blue-500/10 text-blue-700 dark:text-blue-300">Glow</Badge>}
                      {embossEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-amber-500/10 text-amber-700 dark:text-amber-300">Emboss</Badge>}
                      {noiseEnabled && <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-0 bg-neutral-500/10 text-neutral-700 dark:text-neutral-300">Noise</Badge>}
                    </div>
                  </div>
                </div>

                {/* Privacy Badge */}
                <div className="flex justify-center pt-2 pb-4">
                  <Badge variant="outline" className="text-[10px] px-3 py-1 rounded-full border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <Shield className="h-3 w-3 mr-1" />
                    100% browser-based — your data never leaves your device
                  </Badge>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </QRErrorBoundary>
  );
}
