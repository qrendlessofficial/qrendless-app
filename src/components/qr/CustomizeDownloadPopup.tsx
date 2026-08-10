'use client';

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
  Download, Copy, Share2, Printer, Image, FileText, FileCode2,
  Palette, Bookmark, X, CheckCircle2, AlertTriangle,
  Pencil, Globe, Eye, MessageCircle, ChevronDown,
  Shield, Zap, ArrowLeft,
} from 'lucide-react';
import { calculateScanDistance } from '@/lib/qr-visual-utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import PrintSizeSelector from '@/components/qr/PrintSizeSelector';
import CustomizeQRPreview from '@/components/qr/CustomizeQRPreview';
import CustomizeDownloadPanel from '@/components/qr/CustomizeDownloadPanel';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Format Config (matching bulk) ────────────────────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-primary' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-primary' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-primary' },
];

// ─── ECC Levels (matching bulk) ───────────────────────────────────────────────

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Medium' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

// ─── Pixel Presets (matching bulk) ────────────────────────────────────────────

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Best' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 4096, label: '4K', desc: 'Ultra HD' },
];

// ─── Margin Presets (matching bulk) ───────────────────────────────────────────

const MARGIN_PRESETS = [
  { value: 0, label: '0', desc: 'None' },
  { value: 1, label: '1x', desc: 'Tight' },
  { value: 2, label: '2x', desc: 'Std' },
  { value: 4, label: '4x', desc: 'Safe' },
  { value: 5, label: '5x', desc: 'Max' },
];

// ─── Props ────────────────────────────────────────────────────────────────────

interface CustomizeDownloadPageProps {
  onBack: () => void;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CustomizeDownloadPage({ onBack }: CustomizeDownloadPageProps) {
  const {
    encodedContent,
    qrGenerated,
    downloadFormat,
    setDownloadFormat,
    downloadSize,
    setDownloadSize,
    errorCorrectionLevel,
    setErrorCorrectionLevel,
    qrMargin,
    setQrMargin,
    filename,
    setFilename,
    includeDate,
    setIncludeDate,
    selectedTypeId,
    foregroundColor,
    backgroundColor,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    finderStyle, finderInnerStyle, finderScale,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    finderColor, finderInnerColor, finderCornerRadius, finderOffset,
    logoShadowColor, logoShadowBlur, logoShadowOffsetX, logoShadowOffsetY,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth,
    noiseEnabled, noiseIntensity,
    qrVersion, qrModuleCount, qrDataLength, qrGenerationTime,
  } = useCustomizeStore();

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [, setDownloadPhase] = useState<'idle' | 'generating' | 'done'>('idle');
  const [copyMode, setCopyMode] = useState<'image' | 'raw' | 'svg' | 'base64' | 'embed'>('image');
  const [showSizeEditor, setShowSizeEditor] = useState(false);
  const [pageMode, setPageMode] = useState<'customize' | 'download'>('customize');

  // ─── Build Custom Options ─────────────────────────────────────────────────

  const buildCustomOptions = useCallback((): CustomQROptions => ({
    data: encodedContent || '',
    errorCorrectionLevel,
    size: downloadSize,
    foregroundColor,
    backgroundColor,
    dotStyle,
    dotSizeRatio,
    dotGapSize,
    dotCornerRadius,
    finderStyle,
    finderInnerStyle,
    finderScale,
    fgGradientEnabled,
    fgGradientType,
    fgGradientStartColor,
    fgGradientEndColor,
    fgGradientAngle,
    fgGradientMidColor,
    finderGradientEnabled,
    finderGradientType,
    finderGradientStartColor,
    finderGradientEndColor,
    finderGradientAngle,
    finderGradientMidColor,
    bgGradientEnabled,
    bgGradientType,
    bgGradientStartColor,
    bgGradientEndColor,
    bgPattern,
    bgPatternColor,
    bgPatternOpacity,
    bgPatternScale,
    logoEnabled,
    logoDataUrl,
    logoSize,
    logoPadding,
    logoBgColor,
    logoRounded,
    logoBgShape,
    logoBorderEnabled,
    logoBorderColor,
    logoBorderWidth,
    logoOpacity,
    logoShadowEnabled,
    qrMargin: qrMargin,
    finderColor,
    finderInnerColor,
    finderCornerRadius,
    finderOffset,
    logoShadowColor,
    logoShadowBlur,
    logoShadowOffsetX,
    logoShadowOffsetY,
    frameEnabled,
    frameStyle,
    frameColor,
    frameTextColor,
    frameText,
    framePadding,
    frameBorderWidth,
    frameCornerRadius,
    shadowEnabled,
    shadowColor,
    shadowBlur,
    shadowOffsetX,
    shadowOffsetY,
    glowEnabled,
    glowColor,
    glowIntensity,
    glowSpread,
    embossEnabled,
    embossDepth,
    noiseEnabled,
    noiseIntensity,
  }), [
    encodedContent, errorCorrectionLevel, downloadSize,
    foregroundColor, backgroundColor, dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    finderStyle, finderInnerStyle, finderScale,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    qrMargin, finderColor, finderInnerColor, finderCornerRadius, finderOffset,
    logoShadowColor, logoShadowBlur, logoShadowOffsetX, logoShadowOffsetY,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
  ]);

  // ─── Filename ───────────────────────────────────────────────────────────────

  const getFilename = useCallback(() => {
    let name = filename || 'qrendless-custom-qr';
    if (includeDate) name += `_${new Date().toISOString().split('T')[0]}`;
    return name;
  }, [filename, includeDate]);

  // ─── Estimated file size ────────────────────────────────────────────────────

  const estimatedFileSize = useMemo(() => {
    if (downloadFormat === 'svg' || downloadFormat === 'eps') return '~2KB';
    const pixels = downloadSize * downloadSize;
    const bytesPerPixel = downloadFormat === 'png-transparent' ? 4 : 3;
    const rawBytes = pixels * bytesPerPixel;
    const compressedRatio = downloadFormat === 'jpg' ? 0.08 : downloadFormat === 'webp' ? 0.06 : 0.15;
    const estimated = rawBytes * compressedRatio;
    if (estimated < 1024) return `~${Math.round(estimated)}B`;
    if (estimated < 1024 * 1024) return `~${Math.round(estimated / 1024)}KB`;
    return `~${(estimated / (1024 * 1024)).toFixed(1)}MB`;
  }, [downloadFormat, downloadSize]);

  // ─── Format extension helper ────────────────────────────────────────────────

  const getFormatExtension = () => {
    switch (downloadFormat) {
      case 'png-transparent': return 'png';
      case 'jpg': return 'jpg';
      case 'webp': return 'webp';
      case 'svg': return 'svg';
      case 'pdf': return 'pdf';
      case 'eps': return 'eps';
      default: return 'png';
    }
  };

  // ─── Download ───────────────────────────────────────────────────────────────

  const handleDownload = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setDownloading(true);
    setDownloadProgress(0);
    setDownloadPhase('generating');
    try {
      const progressInterval = setInterval(() => {
        setDownloadProgress(prev => Math.min(prev + Math.random() * 15, 85));
      }, 200);

      const { downloadCustomFormat } = await import('@/lib/qr-custom-renderer');

      await downloadCustomFormat({
        ...buildCustomOptions(),
        filename: getFilename(),
        format: downloadFormat,
      });

      clearInterval(progressInterval);
      setDownloadProgress(100);
      setDownloadPhase('done');
      setTimeout(() => { setDownloadPhase('idle'); setDownloadProgress(0); }, 1500);
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`, { description: `${getFilename()}.${getFormatExtension()}` });
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Please try again' });
      setDownloadPhase('idle');
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, getFilename, buildCustomOptions, downloadFormat, getFormatExtension]);

  // ─── Copy ───────────────────────────────────────────────────────────────────

  const handleCopy = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const success = await copyCustomToClipboard(buildCustomOptions());
      if (success) toast.success('Copied to clipboard!');
      else toast.error('Copy failed', { description: 'Check clipboard permissions' });
    } catch (err) { toast.error('Copy failed'); logger.warn('customize-download', 'Copy to clipboard failed', err); }
  }, [encodedContent, buildCustomOptions]);

  // ─── Share ──────────────────────────────────────────────────────────────────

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
    } catch { /* cancelled — user dismissed share sheet */ }
  }, [encodedContent, buildCustomOptions, getFilename, selectedType]);

  // ─── WhatsApp Share ─────────────────────────────────────────────────────────

  const handleWhatsAppShare = useCallback(() => {
    const text = encodeURIComponent(encodedContent || '');
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }, [encodedContent]);

  // ─── Print ──────────────────────────────────────────────────────────────────

  const handlePrint = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) return;
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;
      printWindow.document.write(`<html><head><title>Print QR</title></head><body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;"><img src="${result.dataUrl}" alt="QR Code" style="max-width:80vh;max-height:80vh;" /></body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } catch (err) { toast.error('Print failed'); logger.warn('customize-download', 'Print failed', err); }
  }, [encodedContent, buildCustomOptions]);

  // ─── Save to History ────────────────────────────────────────────────────────

  const handleSaveToHistory = useCallback(async () => {
    if (!encodedContent || !selectedType) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) { toast.error('Save failed'); return; }
      const thumbnail = await new Promise<string>((resolve) => {
        try {
          const img = document.createElement('img');
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 128; canvas.height = 128;
            const ctx = canvas.getContext('2d');
            if (!ctx) { resolve(result.dataUrl!); return; }
            ctx.drawImage(img, 0, 0, 128, 128);
            resolve(canvas.toDataURL('image/png', 0.7));
          };
          img.onerror = () => resolve(result.dataUrl!);
          img.src = result.dataUrl!;
        } catch (error) { console.warn('[CustomizeDownloadPopup] canvas toBlob failed:', error); resolve(result.dataUrl!); }  // Canvas toBlob failed — use dataUrl directly
      });
      const historyItem = {
        id: Date.now().toString(), typeId: selectedType.id, typeName: selectedType.name,
        typeIcon: selectedType.icon, encodedContent, dataUrl: thumbnail,
        createdAt: new Date().toISOString(), formData: useCustomizeStore.getState().formData,
        selectedTypeId: selectedType.id, downloadSize, foregroundColor, backgroundColor,
        errorCorrectionLevel, downloadFormat, isCustomized: true, dotStyle, finderStyle,
      };
      const existing = JSON.parse(localStorage.getItem('qrendless-history') || '[]');
      existing.unshift(historyItem);
      if (existing.length > 50) existing.splice(50);
      localStorage.setItem('qrendless-history', JSON.stringify(existing));
      toast.success('Saved to history!', { description: 'Find it in your QR History' });
    } catch (err) {
      toast.error('Save failed', { description: 'Could not save to local storage' });
      logger.warn('customize-download', 'Save to history failed', err);
    }
  }, [encodedContent, selectedType, buildCustomOptions, downloadSize, foregroundColor, backgroundColor, errorCorrectionLevel, downloadFormat, dotStyle, finderStyle]);

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="h-full flex flex-col lg:flex-row">

      {/* Desktop: Left — QR Showcase */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        <CustomizeQRPreview showcase />
        {/* Header: Back button overlay */}
        <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="gap-1.5 text-white/80 hover:text-white hover:bg-white/10 h-9 px-3"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>
        {/* Privacy badge overlay */}
        <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-white/50" />
          <p className="text-[10px] text-white/40">
            🛡️ 100% browser-based · Your data never leaves your device
          </p>
        </div>
      </div>

      {/* Desktop: Right — Mode Toggle + Content */}
      <div className="hidden lg:flex flex-1 flex-col overflow-hidden bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
        {/* Mode Toggle Bar */}
        <div className="flex items-center gap-2 px-6 pt-4 pb-0 shrink-0">
          <button
            type="button"
            onClick={() => setPageMode('customize')}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
              pageMode === 'customize'
                ? 'bg-primary/10 dark:bg-primary/20 text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Palette className="h-4 w-4" />
            Customize
          </button>
          <button
            type="button"
            onClick={() => setPageMode('download')}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
              pageMode === 'download'
                ? 'bg-primary/10 dark:bg-primary/20 text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Download className="h-4 w-4" />
            Download
          </button>
        </div>
        {/* Content area */}
        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
          <AnimatePresence mode="wait">
            {pageMode === 'customize' && (
              <motion.div key="customize" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.15 }} className="px-6 py-4">
                <CustomizeDownloadPanel />
              </motion.div>
            )}
            {pageMode === 'download' && (
              <motion.div key="download" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.15 }} className="flex flex-col justify-center px-8 xl:px-12 py-6">
                <div className="max-w-2xl mx-auto w-full flex flex-col gap-3 sm:gap-4">
                  <DownloadPageContent
                    selectedType={selectedType ?? undefined}
                    downloadFormat={downloadFormat}
                    setDownloadFormat={setDownloadFormat}
                    downloadSize={downloadSize}
                    setDownloadSize={setDownloadSize}
                    errorCorrectionLevel={errorCorrectionLevel}
                    setErrorCorrectionLevel={setErrorCorrectionLevel}
                    qrMargin={qrMargin}
                    setQrMargin={setQrMargin}
                    filename={filename}
                    setFilename={setFilename}
                    includeDate={includeDate}
                    setIncludeDate={setIncludeDate}
                    qrGenerated={qrGenerated}
                    downloading={downloading}
                    downloadProgress={downloadProgress}
                    handleDownload={handleDownload}
                    handleCopy={handleCopy}
                    handleShare={handleShare}
                    handleWhatsAppShare={handleWhatsAppShare}
                    handlePrint={handlePrint}
                    handleSaveToHistory={handleSaveToHistory}
                    copyMode={copyMode}
                    setCopyMode={setCopyMode}
                    showSizeEditor={showSizeEditor}
                    setShowSizeEditor={setShowSizeEditor}
                    estimatedFileSize={estimatedFileSize}
                    getFormatExtension={getFormatExtension}
                    qrVersion={qrVersion}
                    qrModuleCount={qrModuleCount}
                    qrDataLength={qrDataLength}
                    qrGenerationTime={qrGenerationTime}
                    dotStyle={dotStyle}
                    finderStyle={finderStyle}
                    foregroundColor={foregroundColor}
                    backgroundColor={backgroundColor}
                    onCancelDownload={() => { setDownloading(false); setDownloadPhase('idle'); setDownloadProgress(0); }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile: Full scroll layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:hidden">
        {/* QR Showcase — compact at top */}
        <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '30vh' }}>
          <CustomizeQRPreview showcase />
          {/* Header: Back button overlay */}
          <div className="absolute top-3 left-3 right-3 z-10 flex items-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="gap-1 text-white/80 hover:text-white hover:bg-white/10 h-8 px-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>
          </div>
        </div>
        {/* Controls area — scrolls within remaining space */}
        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-3xl sm:rounded-t-3xl -mt-4 relative z-10 shadow-[0_-2px_12px_rgba(0,0,0,0.08)]" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
          <div className="px-3 sm:px-5 pt-3 sm:pt-5 pb-[max(2rem,env(safe-area-inset-bottom)+1rem)]">
            {/* Mobile Mode Toggle */}
            <div className="flex items-center gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => setPageMode('customize')}
                className={`flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded-md transition-all whitespace-nowrap min-h-[36px] ${
                  pageMode === 'customize'
                    ? 'bg-primary/10 dark:bg-primary/20 text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                style={{ touchAction: 'manipulation' }}
              >
                <Palette className="h-3 w-3" />
                Customize
              </button>
              <button
                type="button"
                onClick={() => setPageMode('download')}
                className={`flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded-md transition-all whitespace-nowrap min-h-[36px] ${
                  pageMode === 'download'
                    ? 'bg-primary/10 dark:bg-primary/20 text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                style={{ touchAction: 'manipulation' }}
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
            <div className="max-w-2xl mx-auto w-full flex flex-col gap-3 sm:gap-4">
              <AnimatePresence mode="wait">
                {pageMode === 'customize' && (
                  <motion.div key="customize" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.15 }}>
                    <CustomizeDownloadPanel />
                  </motion.div>
                )}
                {pageMode === 'download' && (
                  <motion.div key="download" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.15 }}>
                    <DownloadPageContent
                      selectedType={selectedType ?? undefined}
                      downloadFormat={downloadFormat}
                      setDownloadFormat={setDownloadFormat}
                      downloadSize={downloadSize}
                      setDownloadSize={setDownloadSize}
                      errorCorrectionLevel={errorCorrectionLevel}
                      setErrorCorrectionLevel={setErrorCorrectionLevel}
                      qrMargin={qrMargin}
                      setQrMargin={setQrMargin}
                      filename={filename}
                      setFilename={setFilename}
                      includeDate={includeDate}
                      setIncludeDate={setIncludeDate}
                      qrGenerated={qrGenerated}
                      downloading={downloading}
                      downloadProgress={downloadProgress}
                      handleDownload={handleDownload}
                      handleCopy={handleCopy}
                      handleShare={handleShare}
                      handleWhatsAppShare={handleWhatsAppShare}
                      handlePrint={handlePrint}
                      handleSaveToHistory={handleSaveToHistory}
                      copyMode={copyMode}
                      setCopyMode={setCopyMode}
                      showSizeEditor={showSizeEditor}
                      setShowSizeEditor={setShowSizeEditor}
                      estimatedFileSize={estimatedFileSize}
                      getFormatExtension={getFormatExtension}
                      qrVersion={qrVersion}
                      qrModuleCount={qrModuleCount}
                      qrDataLength={qrDataLength}
                      qrGenerationTime={qrGenerationTime}
                      dotStyle={dotStyle}
                      finderStyle={finderStyle}
                      foregroundColor={foregroundColor}
                      backgroundColor={backgroundColor}
                      onCancelDownload={() => { setDownloading(false); setDownloadPhase('idle'); setDownloadProgress(0); }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Download Page Content (shared between desktop & mobile) ──────────────────

function DownloadPageContent({
  selectedType,
  downloadFormat, setDownloadFormat,
  downloadSize, setDownloadSize,
  errorCorrectionLevel, setErrorCorrectionLevel,
  qrMargin, setQrMargin,
  filename, setFilename,
  includeDate, setIncludeDate,
  qrGenerated,
  downloading, downloadProgress,
  handleDownload, handleCopy, handleShare, handleWhatsAppShare, handlePrint, handleSaveToHistory,
  copyMode, setCopyMode,
  showSizeEditor, setShowSizeEditor,
  estimatedFileSize, getFormatExtension,
  qrVersion, qrModuleCount, qrDataLength, qrGenerationTime,
  dotStyle, finderStyle,
  foregroundColor, backgroundColor,
  onCancelDownload,
}: {
  selectedType: ReturnType<typeof getTypeById>;
  downloadFormat: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent'; setDownloadFormat: (f: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent') => void;
  downloadSize: number; setDownloadSize: (s: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'; setErrorCorrectionLevel: (l: 'L' | 'M' | 'Q' | 'H') => void;
  qrMargin: number; setQrMargin: (m: number) => void;
  filename: string; setFilename: (n: string) => void;
  includeDate: boolean; setIncludeDate: (d: boolean) => void;
  qrGenerated: boolean;
  downloading: boolean; downloadProgress: number;
  handleDownload: () => void;
  handleCopy: () => void;
  handleShare: () => void;
  handleWhatsAppShare: () => void;
  handlePrint: () => void;
  handleSaveToHistory: () => void;
  copyMode: 'image' | 'raw' | 'svg' | 'base64' | 'embed'; setCopyMode: (m: 'image' | 'raw' | 'svg' | 'base64' | 'embed') => void;
  showSizeEditor: boolean; setShowSizeEditor: (s: boolean) => void;
  estimatedFileSize: string; getFormatExtension: () => string;
  qrVersion: number | null; qrModuleCount: number | null;
  qrDataLength: number | null; qrGenerationTime: number | null;
  dotStyle: string; finderStyle: string;
  foregroundColor: string; backgroundColor: string;
  onCancelDownload: () => void;
}) {
  return (
    <>
      {/* ── Premium Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-primary dark:text-foreground" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">
              ✅ QR Ready
            </h2>
            <p className="text-[10px] text-muted-foreground truncate">
              {selectedType?.icon} {selectedType?.name || 'QR Code'} · ECC {errorCorrectionLevel} · {downloadSize}px
            </p>
          </div>
        </div>
        {/* Color preview chips */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 rounded-lg border border-border/50 bg-muted/30 px-2 py-1">
            <div className="h-3.5 w-3.5 rounded-full border border-border/30" style={{ backgroundColor: foregroundColor }} />
            <div className="h-3.5 w-3.5 rounded-full border border-border/30" style={{ backgroundColor: backgroundColor }} />
          </div>
        </div>
      </motion.div>

      {/* ── 1. Size ── */}
      <AnimatePresence mode="wait">
        {!showSizeEditor ? (
          <motion.div key="size-simple" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
            <Label className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
            <div className="grid grid-cols-6 gap-1">
              {PIXEL_PRESETS.map((preset) => {
                const isActive = downloadSize === preset.value;
                return (
                  <button key={preset.value} type="button" aria-pressed={isActive} onClick={() => setDownloadSize(preset.value)}
                    className={`flex flex-col items-center justify-center py-1.5 sm:py-1.5 rounded-md border-2 transition-all duration-100 min-h-[38px] sm:min-h-0 ${
                      isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                    }`}>
                    <span className={`text-[11px] sm:text-[11px] font-bold leading-tight`}>{preset.label}</span>
                    <span className={`text-[8px] sm:text-[7px] leading-tight ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{preset.value}px</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 mt-1.5 px-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[12px] sm:text-[11px] font-bold tabular-nums text-foreground">{downloadSize}px</span>
                <span className="text-[10px] sm:text-[9px] text-muted-foreground tabular-nums">{Math.round((downloadSize / 300) * 25.4)}mm</span>
                {Math.round((downloadSize / 300) * 25.4) >= 25 ? (
                  <span className="text-[9px] text-emerald-600 dark:text-emerald-400">✓</span>
                ) : (
                  <span className="text-[9px] text-amber-500 dark:text-amber-400">⚠</span>
                )}
              </div>
              <button type="button" onClick={() => setShowSizeEditor(true)}
                className="flex items-center gap-1 text-[9px] font-medium text-foreground hover:underline underline-offset-2 shrink-0 transition-colors min-h-[32px] min-w-[32px]">
                <Pencil className="h-2.5 w-2.5" /> Edit
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="size-editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Pencil className="h-3 w-3 text-foreground" /> Edit Size
              </Label>
              <button type="button" onClick={() => setShowSizeEditor(false)}
                className="flex items-center gap-1 text-[10px] font-semibold text-foreground hover:underline underline-offset-2 shrink-0 transition-colors">
                <X className="h-3 w-3" /> Done
              </button>
            </div>
            <PrintSizeSelector downloadSize={downloadSize} setDownloadSize={setDownloadSize} errorCorrectionLevel={errorCorrectionLevel} setErrorCorrectionLevel={setErrorCorrectionLevel} accentColor="primary" />
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <Label className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrectionLevel === level.value;
            return (
              <button key={level.value} type="button" aria-pressed={isActive} onClick={() => setErrorCorrectionLevel(level.value)}
                className={`flex flex-col items-center justify-center py-1.5 sm:py-1.5 rounded-md border-2 transition-all duration-100 min-h-[38px] sm:min-h-0 ${
                  isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}>
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight`}>{level.label}</span>
                <span className="text-[8px] sm:text-[7px] text-muted-foreground leading-tight">{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Quiet Zone (Margin)</Label>
        <div className="grid grid-cols-5 gap-1">
          {MARGIN_PRESETS.map((opt) => {
            const isActive = qrMargin === opt.value;
            return (
              <button key={opt.value} type="button" aria-pressed={isActive} onClick={() => setQrMargin(opt.value)}
                className={`flex flex-col items-center justify-center py-1.5 sm:py-1.5 rounded-md border-2 transition-all duration-100 min-h-[38px] sm:min-h-0 ${
                  isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}>
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight`}>{opt.label}</span>
                <span className="text-[8px] sm:text-[7px] text-muted-foreground leading-tight">{opt.desc}</span>
              </button>
            );
          })}
        </div>
        {qrMargin < 2 && (
          <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" /> Low margin may cause scan failures on label printers
          </p>
        )}
      </div>

      {/* ── Format ── */}
      <div>
        <Label className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-0.5 sm:gap-1">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = downloadFormat === fmt.key;
            return (
              <button key={fmt.key} type="button" aria-pressed={isActive} onClick={() => setDownloadFormat(fmt.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 sm:py-1.5 rounded-md border-2 transition-all duration-100 min-h-[38px] sm:min-h-0 ${
                  isActive ? 'border-primary bg-primary/10 dark:bg-primary/20' : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}>
                <Icon className={`h-3 w-3 shrink-0 ${isActive ? 'text-foreground' : fmt.color}`} />
                <span className={`text-[9px] sm:text-[10px] font-bold leading-tight`}>{fmt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── EPS info ── */}
      {downloadFormat === 'eps' && (
        <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2">
          <p className="text-[11px] sm:text-[10px] text-primary dark:text-foreground font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}

      {/* ── Print Ready badge ── */}
      {(downloadFormat === 'pdf' || downloadFormat === 'png') && Math.round((downloadSize / 300) * 25.4) >= 25 && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 dark:border-primary/30">
            <CheckCircle2 className="h-3 w-3" /> ✓ Print Ready
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 dark:border-primary/30">
            <Zap className="h-3 w-3" /> Custom Style
          </span>
        </div>
      )}

      {/* ── Filename ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input type="text" value={filename} onChange={(e) => setFilename(e.target.value)}
          placeholder={selectedType?.filenamePrefix || 'qrendless-custom-qr'}
          className="h-9 sm:h-8 text-[12px] sm:text-[11px] flex-1 min-w-[120px]" />
        <span className="text-[9px] text-muted-foreground shrink-0 tabular-nums">.{getFormatExtension()}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[32px]">
          <Checkbox id="customize-include-date" checked={includeDate} onCheckedChange={(checked) => setIncludeDate(checked === true)} className="h-3 w-3" />
          <span className="text-[10px] sm:text-[9px] text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── Download Button ── */}
      <motion.div whileTap={{ scale: downloading ? 1 : 0.98 }} data-download-section>
        {downloading ? (
          <div className="w-full rounded-xl overflow-hidden bg-primary shadow-lg shadow-primary/25">
            <div className="relative h-10 sm:h-10 flex items-center">
              <motion.div className="absolute inset-0 bg-primary/10" initial={{ width: 0 }} animate={{ width: `${downloadProgress}%` }} transition={{ duration: 0.3 }} />
              <div className="relative z-10 w-full px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-white text-[12px] sm:text-[13px] font-bold tabular-nums">{Math.round(downloadProgress)}%</span>
                </div>
                <button onClick={onCancelDownload}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white text-[11px] font-medium transition-colors">
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            </div>
            <div className="h-1 bg-primary/10">
              <motion.div className="h-full bg-white/60" initial={{ width: 0 }} animate={{ width: `${downloadProgress}%` }} transition={{ duration: 0.3 }} />
            </div>
          </div>
        ) : (
          <Button onClick={handleDownload} disabled={!qrGenerated} data-download-btn
            className="w-full h-10 sm:h-10 rounded-xl text-[13px] sm:text-[13px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50">
            <span className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Download {downloadFormat.toUpperCase()}
              {(downloadFormat === 'png' || downloadFormat === 'jpg' || downloadFormat === 'webp' || downloadFormat === 'png-transparent') && ` (${downloadSize}px)`}
              {(downloadFormat === 'pdf' || downloadFormat === 'eps') && ` (${Math.round((downloadSize / 300) * 25.4)}mm)`}
            </span>
          </Button>
        )}
        {estimatedFileSize && !downloading && (
          <p className="text-[9px] text-muted-foreground text-center mt-1">{estimatedFileSize} estimated</p>
        )}
      </motion.div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-3 sm:flex sm:items-center gap-0.5 sm:gap-1">
        <TooltipProvider>
          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleCopy} data-copy-btn disabled={!qrGenerated} className="h-9 sm:h-8 gap-1 sm:gap-1 text-[11px] sm:text-[10px] font-medium">
              <Copy className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Copy
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Copy as {copyMode === 'image' ? 'PNG' : copyMode === 'raw' ? 'data' : copyMode.toUpperCase()}</p></TooltipContent></Tooltip>

          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleShare} disabled={!qrGenerated} className="h-9 sm:h-8 gap-1 sm:gap-1 text-[11px] sm:text-[10px] font-medium">
              <Share2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Share
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Share via system</p></TooltipContent></Tooltip>

          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={!qrGenerated} className="h-9 sm:h-8 gap-1 sm:gap-1 text-[11px] sm:text-[10px] font-medium">
              <MessageCircle className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              <span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span>
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent></Tooltip>

          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handlePrint} disabled={!qrGenerated} className="h-9 sm:h-8 gap-1 sm:gap-1 text-[11px] sm:text-[10px] font-medium">
              <Printer className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Print
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Print QR code</p></TooltipContent></Tooltip>

          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleSaveToHistory} disabled={!qrGenerated} className="h-9 sm:h-8 gap-1 sm:gap-1 text-[11px] sm:text-[10px] font-medium">
              <Bookmark className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Save
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Save to history</p></TooltipContent></Tooltip>

          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="sm"
              onClick={() => {
                const modes: typeof copyMode[] = ['image', 'raw', 'svg', 'base64', 'embed'];
                const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
                setCopyMode(modes[nextIdx]);
                toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
              }}
              className="h-9 sm:h-8 px-2 sm:px-2 text-[11px] sm:text-[10px] font-medium gap-1"
            >
              <FileCode2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              <span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
            </Button>
          </TooltipTrigger><TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent></Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Technical Details ── */}
      <details className="group">
        <summary className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 min-h-[36px] py-1.5 select-none">
          <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" /> Technical Details
        </summary>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] sm:text-[9px] bg-muted/30 rounded-lg px-3 py-2">
          {qrVersion && (<><span className="text-muted-foreground">QR Version</span><span className="font-medium text-foreground tabular-nums">{qrVersion}</span></>)}
          {qrModuleCount && (<><span className="text-muted-foreground">Modules</span><span className="font-medium text-foreground tabular-nums">{qrModuleCount}×{qrModuleCount}</span></>)}
          <span className="text-muted-foreground">Print Size</span><span className="font-medium text-foreground tabular-nums">{Math.round((downloadSize / 300) * 25.4)}mm</span>
          <span className="text-muted-foreground">Scan Distance</span><span className="font-medium text-foreground tabular-nums">~{calculateScanDistance(downloadSize)}</span>
          <span className="text-muted-foreground">ECC Level</span><span className="font-medium text-foreground tabular-nums">{errorCorrectionLevel}</span>
          <span className="text-muted-foreground">Format</span><span className="font-medium text-foreground tabular-nums">{downloadFormat.toUpperCase()}</span>
          <span className="text-muted-foreground">Dot Style</span><span className="font-medium text-foreground tabular-nums capitalize">{dotStyle}</span>
          <span className="text-muted-foreground">Finder Style</span><span className="font-medium text-foreground tabular-nums capitalize">{finderStyle}</span>
          {selectedType && (<><span className="text-muted-foreground">QR Type</span><span className="font-medium text-foreground">{selectedType.name}</span></>)}
          {qrDataLength && (<><span className="text-muted-foreground">Data Size</span><span className="font-medium text-foreground tabular-nums">{qrDataLength} bytes</span></>)}
          {qrGenerationTime && (<><span className="text-muted-foreground">Gen. Time</span><span className="font-medium text-foreground tabular-nums">{qrGenerationTime}ms</span></>)}
        </div>
      </details>

      {/* ── Privacy Badge (mobile only — desktop shows in showcase) ── */}
      <div className="flex items-center justify-center gap-1.5 py-2 lg:hidden">
        <Shield className="h-3.5 w-3.5 text-primary/70" />
        <p className="text-[10px] text-muted-foreground/50">🛡️ 100% browser-based · Your data never leaves your device</p>
      </div>
    </>
  );
}
