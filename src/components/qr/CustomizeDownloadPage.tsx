'use client';

/**
 * CustomizeDownloadPage
 * ─────────────────────────────────────────────────────────────────────────────
 * A dedicated, bulk-style Download page for the Customize QR tool.
 *
 * Mirrors the layout & visual design of `BulkDownloadPanel` (the Bulk QR
 * download page) — premium header, size presets, ECC quality, 7-format grid,
 * PDF paper sizes, filename, big gradient download button, quick actions.
 *
 * Key differences from BulkDownloadPanel:
 *  - Operates on a SINGLE custom QR (uses `useCustomizeStore`, not bulk-store)
 *  - Downloads via `downloadCustomFormat` so ALL customizations (dot style,
 *    finder style, gradients, logo, frame, shadow, glow, …) are preserved
 *  - Uses the emerald accent of the Customize tool (not indigo) to stay
 *    visually consistent with the surrounding Customize UI
 *  - No ZIP / no row list / no "all formats" / no filename-template (bulk-only)
 *
 * This component does NOT touch the QR preview — it only renders the download
 * controls that appear in the right panel of the `download` step.
 */

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCustomizeStore } from '@/lib/customize-store';
import { getTypeById } from '@/lib/qr-types';
import {
  generateCustomQR,
  copyCustomToClipboard,
} from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Download,
  Copy,
  Share2,
  Printer,
  Bookmark,
  CheckCircle2,
  QrCode,
  Image,
  FileText,
  FileCode2,
  Palette,
  Loader2,
  Pencil,
  X,
  Globe,
  Eye,
  Info,
  RotateCcw,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import PrintSizeSelector from '@/components/qr/PrintSizeSelector';
import { toast } from 'sonner';

// ─── Format Config (mirrors BulkDownloadPanel) ──────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-indigo-500' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-indigo-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-violet-500' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-purple-500' },
];

// ─── ECC Levels ──────────────────────────────────────────────────────────────

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Med ★' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

// ─── PDF Paper Sizes (single QR — single-per-page only) ──────────────────────

const PDF_PAPER_SIZES = [
  { value: 'a4' as const, label: 'A4', width: 210, height: 297 },
  { value: 'letter' as const, label: 'Letter', width: 215.9, height: 279.4 },
  { value: 'legal' as const, label: 'Legal', width: 215.9, height: 355.6 },
];

// ─── Pixel Presets ───────────────────────────────────────────────────────────

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium ★' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 2048, label: 'XL', desc: 'Extra Large' },
  { value: 4096, label: '4K', desc: 'Ultra HD' },
];

// ─── Indigo accent (matches main website theme) ─────────────────────────────

const AC = {
  border: 'border-indigo-500',
  bg: 'bg-indigo-50 dark:bg-indigo-950/30',
  text: 'text-indigo-700 dark:text-indigo-300',
  textSub: 'text-indigo-600 dark:text-indigo-400',
  hover: 'hover:border-indigo-300',
};

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CustomizeDownloadPage() {
  const {
    qrDataUrl, qrGenerated, encodedContent, formData,
    downloadFormat, setDownloadFormat, downloadSize, setDownloadSize,
    errorCorrectionLevel, setErrorCorrectionLevel, filename, setFilename,
    includeDate, setIncludeDate, qrMargin, setQrMargin, goBack, selectedTypeId,
    qrModuleCount, qrDataLength, qrVersion, qrGenerationTime,
    foregroundColor, backgroundColor,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
    resetAll,
  } = useCustomizeStore();

  const [downloading, setDownloading] = useState(false);
  const [showSizeEditor, setShowSizeEditor] = useState(false);
  const [pdfPaperSize, setPdfPaperSize] = useState<'a4' | 'letter' | 'legal'>('a4');

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  // ─── Build CustomQROptions (preserves ALL customizations) ──────────────────
  const buildCustomOptions = useCallback((): CustomQROptions => ({
    data: encodedContent,
    errorCorrectionLevel,
    size: downloadSize,
    foregroundColor, backgroundColor,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
    qrMargin,
  }), [
    encodedContent, errorCorrectionLevel, downloadSize,
    foregroundColor, backgroundColor, dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
    qrMargin,
  ]);

  // ─── Filename ──────────────────────────────────────────────────────────────
  const getFilename = useCallback(() => {
    let name = filename || 'qrforge-custom-qr';
    if (includeDate) name += `_${new Date().toISOString().split('T')[0]}`;
    return name;
  }, [filename, includeDate]);

  // ─── Estimated file size (raster formats) ──────────────────────────────────
  const estimatedFileSize = useMemo(() => {
    if (!qrGenerated) return null;
    const px = downloadSize * downloadSize;
    // rough bytes: PNG ~0.4 * pixels; JPG ~0.12; WebP ~0.1; transparent ~0.5
    let bytes = 0;
    switch (downloadFormat) {
      case 'png': bytes = px * 0.4; break;
      case 'jpg': bytes = px * 0.12; break;
      case 'webp': bytes = px * 0.1; break;
      case 'png-transparent': bytes = px * 0.5; break;
      case 'svg': case 'pdf': case 'eps': return null; // vector — size varies
    }
    if (bytes < 1024) return `${bytes.toFixed(0)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }, [qrGenerated, downloadSize, downloadFormat]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setDownloading(true);
    try {
      const { downloadCustomFormat } = await import('@/lib/qr-custom-renderer');
      await downloadCustomFormat({
        ...buildCustomOptions(),
        size: downloadSize,
        format: downloadFormat,
        filename: getFilename(),
        frameEnabled,
        frameStyle,
        frameColor,
        frameTextColor,
        frameText,
        frameTextOptions: {
          font: frameTextFont,
          sizeMultiplier: frameTextSize,
          bold: frameTextBold,
          italic: frameTextItalic,
          uppercase: frameTextUppercase,
          curve: frameTextCurve,
          arc: frameTextArc,
          position: frameTextPosition,
          letterSpacing: frameTextLetterSpacing,
        },
      });
      const ext = (downloadFormat || 'PNG').toLowerCase().replace('png-transparent', 'png');
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`, { description: `${getFilename()}.${ext}` });
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Please try again' });
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, getFilename, buildCustomOptions, downloadSize, downloadFormat, frameEnabled, frameStyle, frameColor, frameTextColor, frameText, frameTextFont, frameTextSize, frameTextBold, frameTextItalic, frameTextUppercase, frameTextCurve, frameTextArc, frameTextPosition, frameTextLetterSpacing]);

  // ─── Copy ──────────────────────────────────────────────────────────────────
  const handleCopy = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const success = await copyCustomToClipboard(buildCustomOptions());
      if (success) toast.success('Copied to clipboard!');
      else toast.error('Copy failed', { description: 'Check clipboard permissions' });
    } catch { toast.error('Copy failed'); }
  }, [encodedContent, buildCustomOptions]);

  // ─── Share ─────────────────────────────────────────────────────────────────
  const handleShare = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) { toast.error('Share failed'); return; }
      if (navigator.share) {
        const response = await fetch(result.dataUrl);
        const blob = await response.blob();
        const file = new File([blob], `${getFilename()}.png`, { type: 'image/png' });
        await navigator.share({ title: `${selectedType?.name || 'QR'} Code`, files: [file] });
      } else {
        const success = await copyCustomToClipboard(buildCustomOptions());
        if (success) toast.success('QR copied to clipboard!');
        else toast.info('Share not available');
      }
    } catch { /* cancelled */ }
  }, [encodedContent, buildCustomOptions, getFilename, selectedType]);

  // ─── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) return;
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;
      printWindow.document.write(`<html><head><title>Print QR</title></head><body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;"><img src="${result.dataUrl}" style="max-width:80vh;max-height:80vh;" /></body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } catch { toast.error('Print failed'); }
  }, [encodedContent, buildCustomOptions]);

  // ─── Save to History ───────────────────────────────────────────────────────
  const createThumbnail = useCallback((dataUrl: string, maxSize = 128): Promise<string> => {
    return new Promise((resolve) => {
      try {
        const img = document.createElement('img');
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = maxSize; canvas.height = maxSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(dataUrl); return; }
          ctx.drawImage(img, 0, 0, maxSize, maxSize);
          resolve(canvas.toDataURL('image/png', 0.7));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      } catch { resolve(dataUrl); }
    });
  }, []);

  const handleSaveToHistory = useCallback(async () => {
    if (!encodedContent || !selectedType) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) { toast.error('Save failed'); return; }
      const thumbnail = await createThumbnail(result.dataUrl, 128);
      const historyItem = {
        id: Date.now().toString(), typeId: selectedType.id, typeName: selectedType.name,
        typeIcon: selectedType.icon, encodedContent, dataUrl: thumbnail,
        createdAt: new Date().toISOString(), formData,
        selectedTypeId: selectedType.id, downloadSize, foregroundColor, backgroundColor,
        errorCorrectionLevel, downloadFormat, isCustomized: true, dotStyle, finderStyle,
      };
      const existing = JSON.parse(localStorage.getItem('qrforge-history') || '[]');
      existing.unshift(historyItem);
      if (existing.length > 50) existing.splice(50);
      localStorage.setItem('qrforge-history', JSON.stringify(existing));
      toast.success('Saved to history!');
    } catch {
      toast.error('Save failed');
    }
  }, [encodedContent, selectedType, buildCustomOptions, createThumbnail, formData, downloadSize, foregroundColor, backgroundColor, errorCorrectionLevel, downloadFormat, dotStyle, finderStyle]);

  // ─── Empty State ───────────────────────────────────────────────────────────
  if (!qrGenerated || !qrDataUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <QrCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No QR Code Generated</h2>
        <p className="text-sm text-muted-foreground mb-6">Go back and fill in the form to generate your QR code</p>
        <Button onClick={goBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Go Back
        </Button>
      </div>
    );
  }

  const sizeMM = Math.round((downloadSize / 300) * 25.4);

  // ─── Main Render (mirrors BulkDownloadPanel layout) ────────────────────────
  return (
    <div className="flex flex-col gap-2.5 sm:gap-4 max-w-2xl mx-auto w-full">
      {/* ── Premium Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/30">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">
              ✅ Ready to Download
            </h2>
            <p className="text-[10px] text-muted-foreground truncate">
              {selectedType?.icon} {selectedType?.name} · ECC {errorCorrectionLevel} · {downloadSize}px
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={goBack} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <Button variant="ghost" size="sm" onClick={resetAll} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.div>

      {/* ── 1. Size ── */}
      <AnimatePresence mode="wait">
        {!showSizeEditor ? (
          <motion.div
            key="size-simple"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
            <div className="grid grid-cols-5 gap-1.5">
              {PIXEL_PRESETS.map((preset) => {
                const isActive = downloadSize === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setDownloadSize(preset.value)}
                    className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                      isActive
                        ? `${AC.border} ${AC.bg} shadow-sm scale-[1.03]`
                        : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                    }`}
                  >
                    <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{preset.label}</span>
                    <span className={`text-[9px] sm:text-[8px] leading-tight ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{preset.value}px</span>
                  </button>
                );
              })}
            </div>
            {/* Inline size info + Edit link */}
            <div className="flex items-center justify-between gap-2 mt-1.5 px-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[12px] sm:text-[11px] font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {downloadSize}px
                </span>
                <span className="text-[10px] sm:text-[9px] text-muted-foreground tabular-nums">
                  {sizeMM}mm
                </span>
                {sizeMM >= 25 ? (
                  <span className="text-[9px] text-indigo-600 dark:text-indigo-400">✓</span>
                ) : (
                  <span className="text-[9px] text-amber-500">⚠</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowSizeEditor(true)}
                className="flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline underline-offset-2 shrink-0 transition-colors min-h-[36px] min-w-[36px]"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="size-editor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <div className="flex items-center justify-between mb-2">
              <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Pencil className="h-3 w-3 text-indigo-500" />
                Edit Size
              </Label>
              <button
                type="button"
                onClick={() => setShowSizeEditor(false)}
                className="flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline underline-offset-2 shrink-0 transition-colors"
              >
                <X className="h-3 w-3" />
                Done
              </button>
            </div>
            <PrintSizeSelector
              downloadSize={downloadSize}
              setDownloadSize={setDownloadSize}
              errorCorrectionLevel={errorCorrectionLevel}
              setErrorCorrectionLevel={setErrorCorrectionLevel}
              accentColor="emerald"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 2. Quality — Full width, 4 buttons in a row ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrectionLevel === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setErrorCorrectionLevel(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg} shadow-sm scale-[1.03]`
                    : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}
              >
                <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{level.label}</span>
                <span className={`text-[9px] sm:text-[8px] leading-tight ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Format — Full width, format buttons ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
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
                className={`flex flex-col items-center justify-center gap-0.5 py-2 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg} shadow-sm scale-[1.03]`
                    : 'border-border hover:border-indigo-300 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3 w-3 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : fmt.color}`} />
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>
                  {fmt.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── EPS info — compact ── */}
      {downloadFormat === 'eps' && (
        <div className="rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-purple-700 dark:text-purple-300 font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}

      {/* ── PDF Print Ready badge + paper size selector ── */}
      {downloadFormat === 'pdf' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {sizeMM >= 25 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-800/30">
                <CheckCircle2 className="h-3 w-3" />
                ✓ Print Ready
              </span>
            )}
          </div>
          <div>
            <Label className="text-[10px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📄 Paper Size</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {PDF_PAPER_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  aria-pressed={pdfPaperSize === size.value}
                  onClick={() => setPdfPaperSize(size.value)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-md border-2 transition-all min-h-[36px] ${
                    pdfPaperSize === size.value
                      ? `${AC.border} ${AC.bg}`
                      : 'border-border hover:border-indigo-300 active:scale-95'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${pdfPaperSize === size.value ? AC.text : 'text-foreground'}`}>{size.label}</span>
                  <span className="text-[7px] text-muted-foreground leading-tight">{size.width}×{size.height}mm</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 px-1">
              <Info className="h-3 w-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="text-[9px] sm:text-[10px] text-indigo-700 dark:text-indigo-300 font-medium">
                ℹ️ QR auto-scaled to fill {pdfPaperSize.toUpperCase()} page for printing
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── Quiet Zone / Margin Control (Print Safety) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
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
                className={`flex flex-col items-center justify-center py-2.5 sm:py-2 rounded-lg border-2 transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg} shadow-sm scale-[1.03]`
                    : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}
              >
                <span className={`text-[13px] sm:text-[13px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{opt.label}</span>
                <span className="text-[9px] sm:text-[8px] text-muted-foreground leading-tight">{opt.desc}</span>
              </button>
            );
          })}
        </div>
        {qrMargin < 2 && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Low margin may cause scan failures on label printers
          </p>
        )}
      </div>

      {/* ── Filename — inline compact ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="qrforge-custom-qr"
          className="h-10 sm:h-8 text-[13px] sm:text-[11px] flex-1 min-w-[140px]"
        />
        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">.{(downloadFormat || 'png').replace('png-transparent', 'png')}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[36px]">
          <Checkbox
            id="customize-include-date"
            checked={includeDate}
            onCheckedChange={(checked) => setIncludeDate(checked === true)}
            className="h-3.5 w-3.5"
          />
          <span className="text-[11px] sm:text-[10px] text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── QR Info ── */}
      {qrModuleCount && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
          {qrVersion && <span>Version {qrVersion}</span>}
          <span>{qrModuleCount}×{qrModuleCount} modules</span>
          {qrDataLength && <span>{qrDataLength} bytes</span>}
          {qrGenerationTime && <span>{qrGenerationTime}ms</span>}
        </div>
      )}

      {/* ── Download Button ── */}
      <motion.div whileTap={{ scale: downloading ? 1 : 0.98 }} data-download-section>
        <Button
          onClick={handleDownload}
          disabled={downloading || !qrGenerated}
          data-download-btn
          className="w-full h-11 sm:h-12 rounded-xl text-[14px] sm:text-[14px] font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/25 transition-all duration-200 disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            {downloading ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Download className="h-4.5 w-4.5" />}
            Download {downloadFormat.toUpperCase()}
            {downloadFormat === 'png' && ` (${downloadSize}px)`}
            {downloadFormat === 'jpg' && ` (${downloadSize}px)`}
            {downloadFormat === 'webp' && ` (${downloadSize}px)`}
            {downloadFormat === 'png-transparent' && ` (${downloadSize}px)`}
            {downloadFormat === 'pdf' && ` (${sizeMM}mm)`}
            {downloadFormat === 'eps' && ` (${sizeMM}mm)`}
            {downloadFormat === 'svg' && ` (Vector)`}
          </span>
        </Button>
        {/* File size estimate */}
        {estimatedFileSize && !downloading && (
          <p className="text-[9px] text-muted-foreground text-center mt-1">
            ~{estimatedFileSize} estimated
          </p>
        )}
      </motion.div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-4 gap-1.5">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleCopy} data-copy-btn disabled={!qrGenerated} className="h-11 sm:h-9 gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden xs:inline sm:inline">Copy</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Copy QR to clipboard</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleShare} disabled={!qrGenerated} className="h-11 sm:h-9 gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden xs:inline sm:inline">Share</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Share via system</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handlePrint} disabled={!qrGenerated} className="h-11 sm:h-9 gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden xs:inline sm:inline">Print</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Print QR code</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleSaveToHistory} disabled={!qrGenerated} className="h-11 sm:h-9 gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Bookmark className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden xs:inline sm:inline">Save</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Save to history</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
