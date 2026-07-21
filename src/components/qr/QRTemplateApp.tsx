'use client';

/**
 * QREndless — QR Template Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * 3-Step Wizard: Input Data → Generate Unlimited Unique Designs → Download/Settings
 *
 * Uses the custom Canvas renderer (61 dot styles, 46+ finder styles) for
 * massive design variety. generateUniqueStyle() never repeats the same
 * combination — unlimited unique designs guaranteed.
 *
 * Step 1: Universal text input (URLs, emails, phone, plain text, anything)
 * Step 2: Click "Generate New Design" repeatedly — each click = unique style
 * Step 3: Download popup with format selection, color tweaks, ECC level
 */

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTemplateStore } from '@/lib/template-store';
import type { TemplateStep, DesignSnapshot } from '@/lib/template-store';
import {
  generateCustomQR,
  downloadCustomFormat,
  generateCustomSVG,
} from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { QRErrorBoundary } from '@/components/shared/QRErrorBoundary';
import { sanitizeSVG } from '@/lib/secure-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  QrCode, Sparkles, Download, ArrowLeft, ArrowRight,
  RotateCcw, Palette, Copy, Check, Loader2,
  Image, FileCode2, FileText, Globe, Eye,
  Wand2, RefreshCw, X, ChevronRight, Shield,
} from 'lucide-react';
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

// ─── Format Config ──────────────────────────────────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-primary' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
];

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Medium' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

const SIZE_PRESETS = [
  { value: 256, label: 'S', desc: '256px' },
  { value: 512, label: 'M', desc: '512px' },
  { value: 1024, label: 'L', desc: '1024px' },
  { value: 2048, label: '2K', desc: '2048px' },
  { value: 3840, label: '4K', desc: '3840px' },
];

// ─── Helper: Build CustomQROptions from store ───────────────────────────────

function buildTemplateOptions(store: ReturnType<typeof useTemplateStore.getState>): CustomQROptions {
  return {
    data: store.text || 'https://qrendless.pro',
    errorCorrectionLevel: store.errorCorrection,
    size: store.downloadSize,
    foregroundColor: store.dotsColor,
    backgroundColor: store.backgroundColor,
    dotStyle: store.dotStyle,
    dotSizeRatio: 1,
    dotGapSize: 0,
    dotCornerRadius: 0,
    finderStyle: store.finderStyle,
    finderInnerStyle: store.finderInnerStyle,
    finderScale: 1,
    // Finder colors
    finderColorEnabled: store.cornersSquareColor !== store.dotsColor,
    finderColor: store.cornersSquareColor,
    innerEyeColorEnabled: store.cornersDotColor !== store.cornersSquareColor && store.cornersDotColor !== store.dotsColor,
    innerEyeColor: store.cornersDotColor,
    // Foreground gradient
    fgGradientEnabled: store.fgGradientEnabled,
    fgGradientType: store.fgGradientType,
    fgGradientStartColor: store.fgGradientStartColor,
    fgGradientEndColor: store.fgGradientEndColor,
    fgGradientAngle: Math.floor(Math.random() * 360),
    // Disable features not in template generator
    dotColorEnabled: false,
    dotArrangementEnabled: false,
    singleDotPatternEnabled: false,
    finderGradientEnabled: false,
    bgGradientEnabled: false,
    bgPattern: 'none',
    logoEnabled: false,
    frameEnabled: false,
    shadowEnabled: false,
    glowEnabled: false,
    embossEnabled: false,
    noiseEnabled: false,
    qrMargin: 4,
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
              // Can only go to completed steps or current step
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

// ─── Color Picker ───────────────────────────────────────────────────────────

function ColorPickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground min-w-[70px]">{label}</Label>
      <div className="relative">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 rounded-md border border-border cursor-pointer appearance-none bg-transparent [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded-sm"
        />
      </div>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-[80px] text-xs font-mono"
        maxLength={7}
      />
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
    dotStyle, finderStyle, finderInnerStyle,
    dotsColor, cornersSquareColor, cornersDotColor,
    backgroundColor, fgGradientEnabled, fgGradientType,
    fgGradientStartColor, fgGradientEndColor,
    errorCorrection, downloadSize, downloadFormat,
    generateUniqueStyle, generationCount,
    setDotsColor, setCornersSquareColor, setCornersDotColor,
    setBackgroundColor, setFgGradientEnabled,
    setFgGradientType, setFgGradientStartColor, setFgGradientEndColor,
    setErrorCorrection, setDownloadSize, setDownloadFormat,
    resetAll,
  } = store;

  // ── Local State ──
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [direction, setDirection] = useState(1);
  const [copied, setCopied] = useState(false);
  const [showDownloadPopup, setShowDownloadPopup] = useState(false);
  const prevStepRef = useRef(step);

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
      const result = await generateCustomQR({ ...options, size: 512 });
      if (result.success && result.dataUrl) {
        setQrDataUrl(result.dataUrl);
      } else {
        logger.warn('template', 'QR generation warning:', result.error || result.warnings);
        // Still set the data URL if available despite warnings
        if (result.dataUrl) setQrDataUrl(result.dataUrl);
      }
    } catch (err) {
      logger.error('template', 'QR generation failed:', err);
      toast.error('Failed to generate QR code. Try a different style.');
    } finally {
      setIsGenerating(false);
    }
  }, [text]);

  // ── Auto-generate on style change (Step 2 & 3) ──
  useEffect(() => {
    if (step >= 2 && text.trim()) {
      generatePreview();
    }
  }, [step, dotStyle, finderStyle, finderInnerStyle, dotsColor, cornersSquareColor, cornersDotColor, backgroundColor, fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor, errorCorrection, generatePreview, text]);

  // ── Handle Generate New Design ──
  const handleGenerate = useCallback(() => {
    generateUniqueStyle();
    // The useEffect above will trigger re-render with new style
  }, [generateUniqueStyle]);

  // ── Handle Step Navigation ──
  const goToStep = useCallback((newStep: TemplateStep) => {
    // Validation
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

  // ── Handle Download ──
  const handleDownload = useCallback(async (format: 'png' | 'jpg' | 'webp' | 'svg' | 'pdf') => {
    if (!text.trim()) return;
    setIsDownloading(true);
    try {
      const options = buildTemplateOptions(useTemplateStore.getState());
      const filename = `qrendless-template-${Date.now()}`;
      await downloadCustomFormat({ ...options, format, filename });
      toast.success(`Downloaded as ${format.toUpperCase()}`);
    } catch (err) {
      logger.error('template', 'Download failed:', err);
      toast.error('Download failed. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  }, [text]);

  // ── Handle Copy ──
  const handleCopy = useCallback(async () => {
    if (!qrDataUrl) return;
    try {
      const response = await fetch(qrDataUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setCopied(true);
      toast.success('QR code copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      logger.warn('template', 'Copy failed:', err);
      toast.error('Copy failed. Try downloading instead.');
    }
  }, [qrDataUrl]);

  // ── Handle Start Over ──
  const handleStartOver = useCallback(() => {
    resetAll();
    setQrDataUrl(null);
    setShowDownloadPopup(false);
  }, [resetAll]);

  // ── Style name display ──
  const styleLabel = useMemo(() => {
    const parts: string[] = [];
    if (dotStyle !== 'square') parts.push(dotStyle);
    if (finderStyle !== 'square') parts.push(finderStyle);
    if (finderInnerStyle !== 'square') parts.push(finderInnerStyle);
    if (fgGradientEnabled) parts.push('gradient');
    return parts.length > 0 ? parts.join(' · ') : 'Default';
  }, [dotStyle, finderStyle, finderInnerStyle, fgGradientEnabled]);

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

                {/* Style Info Badge */}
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
                    Approve Design & Download
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 3: Download & Settings ─────────────────────────────── */}
            {step === 3 && (
              <motion.div
                key="step-3"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-6"
              >
                <div className="text-center mb-2">
                  <h2 className="text-lg font-bold text-foreground">Download & Settings</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Download your QR or tweak colors before saving
                  </p>
                </div>

                {/* Final QR Preview */}
                <QRPreview
                  dataUrl={qrDataUrl}
                  isGenerating={isGenerating}
                  backgroundColor={backgroundColor}
                />

                {/* Quick Actions */}
                <div className="flex gap-2">
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="flex-1 h-10 rounded-xl gap-1.5 text-xs"
                    disabled={!qrDataUrl || copied}
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                  <Button
                    onClick={() => goToStep(2)}
                    variant="outline"
                    className="flex-1 h-10 rounded-xl gap-1.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    More Designs
                  </Button>
                </div>

                {/* ─── Settings Card ─────────────────────────────────────── */}
                <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
                  {/* Color Tweaks */}
                  <div className="p-4 space-y-3 border-b border-border/30">
                    <div className="flex items-center gap-2 mb-2">
                      <Palette className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Color Tweaks</span>
                    </div>
                    <ColorPickerField label="Dots" value={dotsColor} onChange={setDotsColor} />
                    <ColorPickerField label="Outer Eyes" value={cornersSquareColor} onChange={setCornersSquareColor} />
                    <ColorPickerField label="Inner Eyes" value={cornersDotColor} onChange={setCornersDotColor} />
                    <ColorPickerField label="Background" value={backgroundColor} onChange={setBackgroundColor} />

                    {/* Gradient Toggle */}
                    <div className="flex items-center justify-between pt-1">
                      <Label className="text-xs text-muted-foreground">Foreground Gradient</Label>
                      <button
                        type="button"
                        onClick={() => setFgGradientEnabled(!fgGradientEnabled)}
                        className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                          fgGradientEnabled ? 'bg-primary' : 'bg-muted'
                        }`}
                      >
                        <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          fgGradientEnabled ? 'translate-x-[22px]' : 'translate-x-0.5'
                        }`} />
                      </button>
                    </div>

                    {fgGradientEnabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3 pl-2 border-l-2 border-primary/20"
                      >
                        <ColorPickerField label="Start" value={fgGradientStartColor} onChange={setFgGradientStartColor} />
                        <ColorPickerField label="End" value={fgGradientEndColor} onChange={setFgGradientEndColor} />
                      </motion.div>
                    )}
                  </div>

                  {/* Error Correction */}
                  <div className="p-4 border-b border-border/30">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Error Correction</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {ECC_LEVELS.map((level) => (
                        <button
                          key={level.value}
                          type="button"
                          onClick={() => setErrorCorrection(level.value)}
                          className={`flex flex-col items-center p-2 rounded-lg border transition-all text-center ${
                            errorCorrection === level.value
                              ? 'border-primary bg-primary/10 text-primary dark:text-foreground'
                              : 'border-border/50 bg-transparent text-muted-foreground hover:bg-accent/50'
                          }`}
                        >
                          <span className="text-sm font-bold">{level.label}</span>
                          <span className="text-[9px] opacity-70">{level.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Size Selection */}
                  <div className="p-4 border-b border-border/30">
                    <div className="flex items-center gap-2 mb-2">
                      <QrCode className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Download Size</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {SIZE_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setDownloadSize(preset.value)}
                          className={`flex flex-col items-center p-2 rounded-lg border transition-all text-center ${
                            downloadSize === preset.value
                              ? 'border-primary bg-primary/10 text-primary dark:text-foreground'
                              : 'border-border/50 bg-transparent text-muted-foreground hover:bg-accent/50'
                          }`}
                        >
                          <span className="text-sm font-bold">{preset.label}</span>
                          <span className="text-[9px] opacity-70">{preset.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Download Format */}
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Download className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">Download Format</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 mb-4">
                      {FORMATS.map((fmt) => {
                        const Icon = fmt.icon;
                        return (
                          <button
                            key={fmt.key}
                            type="button"
                            onClick={() => setDownloadFormat(fmt.key)}
                            className={`flex flex-col items-center p-2 rounded-lg border transition-all text-center ${
                              downloadFormat === fmt.key
                                ? 'border-primary bg-primary/10 text-primary dark:text-foreground'
                                : 'border-border/50 bg-transparent text-muted-foreground hover:bg-accent/50'
                            }`}
                          >
                            <Icon className={`h-4 w-4 mb-0.5 ${fmt.color}`} />
                            <span className="text-[10px] font-bold">{fmt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Download Button */}
                    <Button
                      onClick={() => handleDownload(downloadFormat)}
                      className="w-full h-12 rounded-xl text-sm font-semibold gap-2"
                      size="lg"
                      disabled={isDownloading || !qrDataUrl}
                    >
                      {isDownloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      Download {downloadFormat.toUpperCase()}
                    </Button>
                  </div>
                </div>

                {/* Back & Start Over */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => goToStep(2)}
                    className="flex-1 h-11 rounded-xl gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Designs
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={handleStartOver}
                    className="flex-1 h-11 rounded-xl gap-1.5 text-muted-foreground"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Start Over
                  </Button>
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
