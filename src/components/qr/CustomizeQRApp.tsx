'use client';

import { useCallback, useEffect, useRef, useState, startTransition } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Download,
  Copy,
  Palette,
  Sparkles,
  ArrowLeft,
  RotateCcw,
} from '@/components/shared/sprite-icons';
import { useCustomizeStore } from '@/lib/customize-store';
import { TOTAL_TYPES, getTypeById } from '@/lib/qr-types';
import { generateCustomQR, isSvgTemplateFrame } from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { QR_FRAME_TEMPLATES, FRAME_FONTS_GOOGLE_URL } from '@/lib/qr-frame-templates';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import { QRErrorBoundary } from '@/components/shared/QRErrorBoundary';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

import CustomizeCategoryGrid from '@/components/qr/CustomizeCategoryGrid';
import CustomizeTypeList from '@/components/qr/CustomizeTypeList';
import CustomizeDynamicForm from '@/components/qr/CustomizeDynamicForm';
import CustomizeQRPreview from '@/components/qr/CustomizeQRPreview';
import CustomizeDownloadPanel from '@/components/qr/CustomizeDownloadPanel';
import CustomizeDownloadPage from '@/components/qr/CustomizeDownloadPage';

// ─── Hero Header ─────────────────────────────────────────────────────────────

function HeroHeader() {
  const step = useCustomizeStore((s) => s.step);
  const selectedCategoryId = useCustomizeStore((s) => s.selectedCategoryId);

  // ── Design JSON load hook ──
  // After applyDesignState restores the design fields, sync selectedTypeId +
  // selectedCategoryId (which aren't applied via setters) and advance to the
  // data-entry view if the design has encoded content — so the user immediately
  // sees their restored QR code instead of staying on the category grid.
  const handleDesignAfterApply = useCallback((_storeState: unknown, parsed: unknown) => {
    const restoredTypeId = (parsed as Record<string, unknown>)?.selectedTypeId;
    const restoredContent = (parsed as Record<string, unknown>)?.encodedContent;
    if (typeof restoredTypeId === 'number' && restoredTypeId > 0) {
      const typeData = getTypeById(restoredTypeId);
      useCustomizeStore.setState({
        selectedTypeId: restoredTypeId,
        selectedCategoryId: typeData?.categoryId ?? null,
      });
      if (typeof restoredContent === 'string' && restoredContent.length > 0) {
        useCustomizeStore.setState({ step: 'enter-data' });
      }
    }
  }, []);

  if (step !== 'choose-type') return null;
  if (selectedCategoryId !== null) return null;

  return (
    <div className="px-3 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-3 sm:pt-5 pb-1.5 sm:pb-1.5 shrink-0">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
          <Palette className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground" />
          <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
            Premium · Custom · Branded
          </span>
          <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-primary dark:text-foreground" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-0.5 sm:mb-1">
          Customize QR Code
        </h2>
        <p className="text-[13px] sm:text-sm text-muted-foreground max-w-md mx-auto">
          Choose from {TOTAL_TYPES} types, then style with premium colors, logos, frames & effects.
        </p>
        <div className="flex justify-center mt-2.5 sm:mt-3">
          <UploadJsonButton
            store={useCustomizeStore}
            onAfterApply={handleDesignAfterApply}
            label="Customize QR"
            size="sm"
            className="text-[11px] sm:text-xs"
          />
        </div>
      </motion.div>
    </div>
  );
}

// ─── Content Area ────────────────────────────────────────────────────────────

// Download-step view toggle: switches the right panel between the full
// 12-tab customization panel and the dedicated bulk-style Download page.
// Single-line bar: [Customize] [Download]    [Save JSON] [Load JSON] [Back] [Reset All]
//
// Both Save JSON and Load JSON buttons are visible, matching the QR
// Generator download page layout. My Designs + History drawers (in the
// bottom action bar and the download page Quick Actions) also handle
// persistence. Load JSON remains for importing .json files.
function DownloadViewToggle() {
  const downloadView = useCustomizeStore((s) => s.downloadView);
  const setDownloadView = useCustomizeStore((s) => s.setDownloadView);
  const goBack = useCustomizeStore((s) => s.goBack);
  const resetAll = useCustomizeStore((s) => s.resetAll);

  return (
    <div className="flex items-center gap-2">
      {/* Customize / Download toggle (compact, same styling as before) */}
      <div className="flex p-0.5 rounded-lg bg-muted/60 border border-border/60 gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => setDownloadView('customize')}
          aria-pressed={downloadView === 'customize'}
          className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-all active:scale-95 ${
            downloadView === 'customize'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          Customize
        </button>
        <button
          type="button"
          onClick={() => setDownloadView('download')}
          aria-pressed={downloadView === 'download'}
          className={`flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-all active:scale-95 ${
            downloadView === 'download'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
      </div>
      <div className="flex-1" />

      {/* ── Save JSON / Load JSON REMOVED from upper bar ──
          These now live ONLY at the bottom of the Download page
          (CustomizeDownloadPage.tsx → <DesignJsonButtons>), matching the
          QR Generator layout. Removed here to avoid duplicate controls
          cluttering the upper dual-show toggle. */}

      <Button variant="ghost" size="sm" onClick={goBack} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-foreground shrink-0">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </Button>
      <Button variant="ghost" size="sm" onClick={resetAll} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive shrink-0">
        <RotateCcw className="h-3.5 w-3.5" />
        Reset All
      </Button>
    </div>
  );
}

function StepContent() {
  const step = useCustomizeStore((s) => s.step);
  const selectedCategoryId = useCustomizeStore((s) => s.selectedCategoryId);
  const downloadView = useCustomizeStore((s) => s.downloadView);

  return (
    <div className="flex-1 min-h-0">
      {step === 'choose-type' && (
        <div className="px-3 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-5">
          {selectedCategoryId === null && (
            <div className="mb-2 sm:mb-4 flex justify-center">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 px-3 sm:px-4 py-1.5 sm:py-1.5 text-xs sm:text-xs text-primary dark:text-foreground">
                <Sparkles className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-primary dark:text-foreground" />
                <span>Logos · Gradients · Frames · Custom Styles · All Free</span>
              </div>
            </div>
          )}
          {selectedCategoryId === null ? (
            <CustomizeCategoryGrid />
          ) : (
            <CustomizeTypeList />
          )}
        </div>
      )}

      {step === 'enter-data' && (
        <div className="h-full flex flex-col md:flex-row gap-0 md:gap-0">
          <div className="flex-1 min-h-0 md:max-w-[55%] xl:max-w-[58%] overflow-y-auto overscroll-contain"
          >
            <div className="mx-auto max-w-2xl px-4 sm:px-6 py-4 sm:py-5 pb-4 sm:pb-6">
              <CustomizeDynamicForm />
            </div>
          </div>
          <div className="hidden md:flex md:w-[45%] xl:w-[42%] border-l border-border/40 bg-muted/20 flex-col">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <CustomizeQRPreview />
            </div>
          </div>
          {/* Mobile: Inline bottom preview strip — takes real space (like QR Generator) */}
          <div className="md:hidden shrink-0 border-t border-border/40 bg-background/95 sm:bg-background/80 sm:backdrop-blur-md px-3 sm:px-4 py-3 sm:py-3 max-h-[200px] sm:max-h-[180px] overflow-y-auto" data-mobile-solid-bg>
            <CustomizeQRPreview compact />
          </div>
        </div>
      )}

      {step === 'download' && (
        <div className="h-full flex flex-col md:flex-row">
          {/* Desktop/Tablet: Left — QR Showcase */}
          <div className="hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <CustomizeQRPreview showcase />
          </div>
          {/* Desktop: Right — Download Controls */}
          <div className="hidden md:flex flex-1 flex-col overflow-y-auto bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative border-l border-border/40">
            <div className="flex-1 flex flex-col justify-start px-6 sm:px-8 xl:px-12 pt-2 pb-6">
              <DownloadViewToggle />
              <div className="mt-2">
                {downloadView === 'customize' ? <CustomizeDownloadPanel /> : <CustomizeDownloadPage />}
              </div>
            </div>
          </div>
          {/* Mobile: QR stays visible at top, controls scroll below */}
          <div className="flex-1 min-h-0 flex flex-col md:hidden">
            {/* QR area — 35vh on mobile (compact, gives more room for controls to scroll) */}
            <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '35vh' }}>
              <CustomizeQRPreview showcase />
            </div>
            {/* Controls area — scrolls within remaining space (~65vh) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
            >
              <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-6">
                <DownloadViewToggle />
                <div className="mt-2">
                  {downloadView === 'customize' ? <CustomizeDownloadPanel /> : <CustomizeDownloadPage />}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer() {
  const step = useCustomizeStore((s) => s.step);

  // No footer on download step — full-screen premium layout
  if (step === 'download') return null;

  if (step === 'enter-data') {
    return (
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm" data-mobile-solid-bg>
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2.5 sm:py-2">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <Shield className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-primary/70" />
            <p className="text-xs sm:text-xs text-muted-foreground/50">
              🔒 Your data never leaves your device
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-border/40 bg-background/50 backdrop-blur-sm" data-mobile-solid-bg>
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-3 sm:py-4">
        <div className="flex flex-col items-center gap-2 sm:gap-2.5 text-center">
          <Badge
            variant="outline"
            className="h-9 sm:h-7 gap-1 px-3 sm:px-2.5 text-xs sm:text-xs font-medium text-primary dark:text-foreground border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15"
          >
            <Sparkles className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            Premium Customize
          </Badge>
          <p className="text-[11px] sm:text-[11px] text-muted-foreground/60 leading-relaxed">
            🔒 Zero-knowledge · No server processing · Your data never leaves your device
          </p>
          <p className="text-xs sm:text-xs text-muted-foreground/40">
            QREndless · Premium QR Customization
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Sticky Bottom Action Bar (Mobile Only) ─────────────────────────────────

function BottomActionBar() {
  const step = useCustomizeStore((s) => s.step);
  const qrGenerated = useCustomizeStore((s) => s.qrGenerated);
  const encodedContent = useCustomizeStore((s) => s.encodedContent);
  const downloadFormat = useCustomizeStore((s) => s.downloadFormat);
  const downloadSize = useCustomizeStore((s) => s.downloadSize);
  const errorCorrectionLevel = useCustomizeStore((s) => s.errorCorrectionLevel);
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (step !== 'download' || !qrGenerated) {
      setVisible(false);
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      return;
    }

    const timer = setTimeout(() => {
      const downloadBtn = document.querySelector('[data-download-section]');
      if (!downloadBtn) {
        setVisible(true);
        return;
      }

      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          // Batch state update via RAF to avoid sync re-render inside observer callback
          requestAnimationFrame(() => {
            setVisible(!entry.isIntersecting);
          });
        },
        { threshold: 0.1 }
      );

      observer.observe(downloadBtn);
      observerRef.current = observer;
    }, 200);

    return () => {
      clearTimeout(timer);
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [step, qrGenerated]);

  const handleQuickDownload = useCallback(async () => {
    if (!encodedContent) return;
    let qrGenerator;
    try {
      qrGenerator = await import('@/lib/qr-generator');
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load qr-generator module:', e);
      toast.error('Download failed', { description: 'Could not load export module. Check your connection or browser extensions.' });
      return;
    }
    const fname = `qrendlesspro-custom-${downloadFormat}`;
    try {
      switch (downloadFormat) {
        case 'png':
          await qrGenerator.downloadPNG(encodedContent, { errorCorrectionLevel, size: downloadSize, filename: fname });
          break;
        case 'svg':
          await qrGenerator.downloadSVG(encodedContent, { errorCorrectionLevel, filename: fname });
          break;
        case 'pdf':
          await qrGenerator.downloadPDF(encodedContent, { errorCorrectionLevel, filename: fname });
          break;
        case 'eps': {
          // Proper DPI-based conversion: px → mm at 300 DPI
          const epsSizeMM = Math.round((downloadSize / 300) * 25.4);
          await qrGenerator.downloadEPS(encodedContent, { errorCorrectionLevel, filename: fname, sizeMM: Math.max(10, epsSizeMM) });
          break;
        }
      }
    } catch (e) {
      logger.error('[CustomizeQR] Download failed:', e);
      toast.error('Download failed', { description: 'Please try a different format or refresh the page.' });
    }
  }, [encodedContent, downloadFormat, downloadSize, errorCorrectionLevel]);

  const handleQuickCopy = useCallback(async () => {
    if (!encodedContent) return;
    let copyToClipboard;
    try {
      ({ copyToClipboard } = await import('@/lib/qr-generator'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load qr-generator module:', e);
      toast.error('Copy failed', { description: 'Could not load clipboard module.' });
      return;
    }
    try {
      await copyToClipboard(encodedContent, { errorCorrectionLevel });
    } catch (e) {
      logger.error('[CustomizeQR] Copy failed:', e);
      toast.error('Copy failed', { description: 'Clipboard permission denied or unavailable.' });
    }
  }, [encodedContent, errorCorrectionLevel]);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/40 bg-background/95 sm:bg-background/80 sm:backdrop-blur-sm pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      data-mobile-solid-bg
    >
      <div className="mx-auto max-w-lg flex gap-2.5 sm:gap-2 px-4 sm:px-3 py-2.5 sm:py-3">
        <Button
          variant="outline"
          onClick={handleQuickCopy}
          className="flex-1 h-13 sm:h-12 gap-1.5 sm:gap-2 text-[15px] sm:text-sm font-medium rounded-xl"
        >
          <Copy className="h-5 w-5 sm:h-4 sm:w-4" />
          Copy
        </Button>
        <Button
          onClick={handleQuickDownload}
          className="flex-1 h-13 sm:h-12 gap-1.5 sm:gap-2 text-[15px] sm:text-sm font-semibold bg-primary text-primary-foreground rounded-xl"
        >
          <Download className="h-5 w-5 sm:h-4 sm:w-4" />
          {downloadFormat.toUpperCase()}
        </Button>
      </div>
    </motion.div>
  );
}

// ─── Keyboard Shortcuts ────────────────────────────────────────────────────────

function useKeyboardShortcuts() {
  const step = useCustomizeStore((s) => s.step);
  const qrGenerated = useCustomizeStore((s) => s.qrGenerated);
  const setStep = useCustomizeStore((s) => s.setStep);
  const goBack = useCustomizeStore((s) => s.goBack);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        if (e.ctrlKey && e.key === 'Enter') {
          e.preventDefault();
          const generateBtn = document.querySelector('[data-generate-btn]') as HTMLButtonElement;
          generateBtn?.click();
        }
        return;
      }

      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        const generateBtn = document.querySelector('[data-generate-btn]') as HTMLButtonElement;
        generateBtn?.click();
      }

      if (e.ctrlKey && e.key === 's' && step === 'download' && qrGenerated) {
        e.preventDefault();
        const downloadBtn = document.querySelector('[data-download-btn]') as HTMLButtonElement;
        downloadBtn?.click();
      }

      if (e.ctrlKey && e.key === 'c' && step === 'download' && qrGenerated) {
        const selection = window.getSelection();
        if (!selection || selection.toString().length === 0) {
          e.preventDefault();
          const copyBtn = document.querySelector('[data-copy-btn]') as HTMLButtonElement;
          copyBtn?.click();
        }
      }

      if (e.key === 'Escape') {
        goBack();
      }

      if (e.key === '/' && step === 'choose-type') {
        e.preventDefault();
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
        searchInput?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, qrGenerated, setStep, goBack]);
}

// ─── Session Persistence ──────────────────────────────────────────────────────

function useSessionPersistence() {
  const hasRestored = useRef(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedRef = useRef<string>('');
  // Once quota is exceeded, stop attempting future writes for the rest of the
  // tab session — repeatedly catching the same error on every store change is wasteful.
  const persistenceDisabledRef = useRef(false);
  // Item 3.2 — one-time toast flag. When sessionStorage quota is exceeded,
  // we warn the user ONCE per tab session (not on every store change).
  const quotaWarnedRef = useRef(false);

  // Save state on changes — debounced to avoid jank during rapid interactions
  useEffect(() => {
    const unsub = useCustomizeStore.subscribe((state) => {
      if (persistenceDisabledRef.current) return;
      try {
        const toSave = {
          step: state.step,
          selectedCategoryId: state.selectedCategoryId,
          selectedTypeId: state.selectedTypeId,
          formData: state.formData,
          downloadFormat: state.downloadFormat,
          downloadSize: state.downloadSize,
          errorCorrectionLevel: state.errorCorrectionLevel,
          filename: state.filename,
          includeDate: state.includeDate,
          encodedContent: state.encodedContent,
          foregroundColor: state.foregroundColor,
          backgroundColor: state.backgroundColor,
          dotStyle: state.dotStyle,
          dotColorEnabled: state.dotColorEnabled,
          dotColor: state.dotColor,
          finderStyle: state.finderStyle,
          finderColorEnabled: state.finderColorEnabled,
          finderColor: state.finderColor,
          innerEyeColorEnabled: state.innerEyeColorEnabled,
          innerEyeColor: state.innerEyeColor,
          finderGradientEnabled: state.finderGradientEnabled,
          finderGradientStartColor: state.finderGradientStartColor,
          finderGradientEndColor: state.finderGradientEndColor,
          fgGradientEnabled: state.fgGradientEnabled,
          logoEnabled: state.logoEnabled,
          logoMode: state.logoMode,
          logoText: state.logoText,
          logoTextFont: state.logoTextFont,
          logoTextColor: state.logoTextColor,
          logoTextBold: state.logoTextBold,
          logoTextItalic: state.logoTextItalic,
          logoTextSize: state.logoTextSize,
          // Premium text-logo fields
          logoCustomFontFamily: state.logoCustomFontFamily,
          logoCustomFontSrc: state.logoCustomFontSrc,
          logoCustomFontLabel: state.logoCustomFontLabel,
          logoTextGradientEnabled: state.logoTextGradientEnabled,
          logoTextGradientType: state.logoTextGradientType,
          logoTextGradientStops: state.logoTextGradientStops,
          logoTextGradientAngle: state.logoTextGradientAngle,
          logoTextOutlineEnabled: state.logoTextOutlineEnabled,
          logoTextOutlineColor: state.logoTextOutlineColor,
          logoTextOutlineWidth: state.logoTextOutlineWidth,
          logoTextShadowEnabled: state.logoTextShadowEnabled,
          logoTextShadowColor: state.logoTextShadowColor,
          logoTextShadowBlur: state.logoTextShadowBlur,
          logoTextShadowOffsetX: state.logoTextShadowOffsetX,
          logoTextShadowOffsetY: state.logoTextShadowOffsetY,
          logoTextGlowEnabled: state.logoTextGlowEnabled,
          logoTextGlowColor: state.logoTextGlowColor,
          logoTextGlowSize: state.logoTextGlowSize,
          logoTextLetterSpacing: state.logoTextLetterSpacing,
          frameEnabled: state.frameEnabled,
          frameStyle: state.frameStyle,
          frameColor: state.frameColor,
          frameTextColor: state.frameTextColor,
          frameText: state.frameText,
          frameTextFont: state.frameTextFont,
          frameTextSize: state.frameTextSize,
          frameTextBold: state.frameTextBold,
          frameTextItalic: state.frameTextItalic,
          frameTextUppercase: state.frameTextUppercase,
          frameTextCurve: state.frameTextCurve,
          frameTextArc: state.frameTextArc,
          frameTextPosition: state.frameTextPosition,
          frameTextLetterSpacing: state.frameTextLetterSpacing,
          shadowEnabled: state.shadowEnabled,
          qrMargin: state.qrMargin,
        };

        // ── Item 3.3 — savedFormData: per-typeId form data, capped to 10 ──
        // We snapshot formData for EVERY type the user has touched into a
        // single map so that, after a reload, switching types still restores
        // each type's previously-typed form values. The store's real-time
        // setSelectedType writes to scattered `qrendless-customize-formdata-*`
        // keys; here we consolidate them into the session JSON and cap to the
        // last 10 typeIds to prevent unbounded growth.
        try {
          const savedFormData: Record<string, Record<string, string>> = {};
          // Include the CURRENT type's formData (most up-to-date).
          if (state.selectedTypeId !== null && state.formData && Object.keys(state.formData).length > 0) {
            savedFormData[String(state.selectedTypeId)] = state.formData;
          }
          // Pull in other types' saved formData from the scattered keys.
          for (let i = 0; i < sessionStorage.length; i++) {
            const k = sessionStorage.key(i);
            if (!k || !k.startsWith('qrendless-customize-formdata-')) continue;
            const typeId = k.slice('qrendless-customize-formdata-'.length);
            if (typeId === String(state.selectedTypeId)) continue; // already included
            try {
              const v = sessionStorage.getItem(k);
              if (v) {
                const parsed = JSON.parse(v);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                  savedFormData[typeId] = parsed as Record<string, string>;
                }
              }
            } catch (error) { console.warn('[CustomizeQRApp] corrupt entry skipped:', error); }
          }
          // Cap to 10 typeIds (keep the lowest numeric IDs for determinism —
          // we don't have timestamps, and numeric order is stable across saves).
          const ids = Object.keys(savedFormData).sort((a, b) => Number(a) - Number(b));
          if (ids.length > 10) {
            for (const id of ids.slice(10)) delete savedFormData[id];
          }
          (toSave as Record<string, unknown>).savedFormData = savedFormData;
        } catch (error) {
          console.warn('[CustomizeQRApp] sessionStorage formData read failed:', error);
          // sessionStorage access can throw in private mode — skip the map.
        }

        const serialized = JSON.stringify(toSave);
        // Skip if nothing changed
        if (serialized === lastSavedRef.current) return;
        lastSavedRef.current = serialized;

        // Debounce writes
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
          try {
            sessionStorage.setItem('qrendless-customize-session', serialized);
          } catch (e: unknown) {
            // QuotaExceededError — typically caused by a large base64 logo
            // accumulating across changes. Purge the bad key and disable
            // future writes for this tab session so the UI stays responsive.
            const errName = (e as { name?: string })?.name || '';
            if (errName === 'QuotaExceededError' || errName === 'NS_ERROR_DOM_QUOTA_REACHED' || errName === 'QuotaExceeded') {
              logger.warn('[CustomizeQR] sessionStorage quota exceeded — disabling session persistence for this tab.');
              try { sessionStorage.removeItem('qrendless-customize-session'); } catch (error) { console.warn('[CustomizeQRApp] sessionStorage removeItem failed:', error); }
              persistenceDisabledRef.current = true;
              // Item 3.2 — one-time toast warning so the user knows their
              // work won't be auto-restored and they should Save JSON.
              if (!quotaWarnedRef.current) {
                quotaWarnedRef.current = true;
                toast.warning('Session auto-save disabled', {
                  description: 'Your session is too large to auto-save, likely due to a large logo. Your current work is safe but will not be restored if you close this tab. Consider using Save JSON to keep a local backup.',
                  duration: 10000,
                });
              }
            } else {
              // SecurityError (private mode) or other — silently disable.
              persistenceDisabledRef.current = true;
            }
          }
        }, 300);
      } catch (error) {
        console.warn('[CustomizeQRApp] session serialization failed:', error);
        // Serialization failed (shouldn't happen for plain objects) — ignore.
      }
    });

    return () => {
      unsub();
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  // Restore on mount
  useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;

    try {
      const saved = sessionStorage.getItem('qrendless-customize-session');
      if (!saved) return;

      const data = JSON.parse(saved);
      if (!data || typeof data !== 'object') {
        // Stored value isn't a valid object — purge it.
        sessionStorage.removeItem('qrendless-customize-session');
        return;
      }

      // ── Item 3.1 — clamp every numeric value before it reaches the store ──
      // An old session (or a manually-edited one) may contain out-of-range
      // values that the store setters would reject or that would break the
      // renderer. We run the same clamp ranges used for JSON design files.
      const NUMERIC_CLAMP: Record<string, [number, number]> = {
        downloadSize: [64, 4096],
        qrMargin: [0, 5],
        frameTextSize: [0.3, 1.5],
        frameTextArc: [80, 360],
        frameTextLetterSpacing: [-2, 10],
        logoTextSize: [0.5, 1.5],
        logoTextGradientAngle: [0, 360],
        logoTextOutlineWidth: [0, 8],
        logoTextShadowBlur: [0, 20],
        logoTextShadowOffsetX: [-10, 10],
        logoTextShadowOffsetY: [-10, 10],
        logoTextGlowSize: [0, 30],
        logoTextLetterSpacing: [-3, 12],
      };
      for (const [key, [min, max]] of Object.entries(NUMERIC_CLAMP)) {
        if (key in data && typeof data[key] === 'number') {
          const v = data[key] as number;
          if (!Number.isFinite(v)) data[key] = min;
          else data[key] = Math.min(Math.max(v, min), max);
        }
      }

      const store = useCustomizeStore.getState();
      // Only restore if we're still at initial state
      if (store.step === 'choose-type' && store.selectedTypeId === null && (data.selectedTypeId || data.selectedCategoryId)) {
        // Validate that the restored typeId still exists (type may have been removed after code update)
        if (data.selectedTypeId) {
          const restoredType = getTypeById(data.selectedTypeId);
          if (!restoredType || (data.selectedCategoryId && restoredType.categoryId !== data.selectedCategoryId)) {
            // typeId no longer valid or resolves to wrong type — clear it
            data.selectedTypeId = null;
            data.selectedCategoryId = null;
            data.step = 'choose-type';
            data.formData = {};
            data.encodedContent = '';
          }
        }

        // ── Item 3.3 — restore savedFormData (per-typeId form data map) ──
        // Write each typeId's formData back to the scattered sessionStorage
        // keys so the store's setSelectedType picks them up when the user
        // switches types. Then the active typeId's formData is restored
        // explicitly below (data.formData takes precedence).
        if (data.savedFormData && typeof data.savedFormData === 'object' && !Array.isArray(data.savedFormData)) {
          const map = data.savedFormData as Record<string, Record<string, string>>;
          for (const [typeId, formData] of Object.entries(map)) {
            if (formData && typeof formData === 'object' && !Array.isArray(formData)) {
              try {
                sessionStorage.setItem(
                  `qrendless-customize-formdata-${typeId}`,
                  JSON.stringify(formData)
                );
              } catch (error) { console.warn('[CustomizeQRApp] sessionStorage write full, skipped:', error); }
            }
          }
        }

        if (data.selectedCategoryId) store.setSelectedCategory(data.selectedCategoryId);
        if (data.selectedTypeId) store.setSelectedType(data.selectedTypeId);
        if (data.step) store.setStep(data.step);
        if (data.formData && Object.keys(data.formData).length > 0) store.setFormData(data.formData);
        if (data.downloadFormat) store.setDownloadFormat(data.downloadFormat);
        if (data.downloadSize) store.setDownloadSize(data.downloadSize);
        if (data.errorCorrectionLevel) store.setErrorCorrectionLevel(data.errorCorrectionLevel);
        if (data.filename) store.setFilename(data.filename);
        if (data.includeDate !== undefined) store.setIncludeDate(data.includeDate);
        if (data.encodedContent) store.setEncodedContent(data.encodedContent);
        if (data.foregroundColor) store.setForegroundColor(data.foregroundColor);
        if (data.backgroundColor) store.setBackgroundColor(data.backgroundColor);
        if (data.dotStyle) store.setDotStyle(data.dotStyle);
        if (data.finderStyle) store.setFinderStyle(data.finderStyle);
        if (data.finderColorEnabled !== undefined) store.setFinderColorEnabled(data.finderColorEnabled);
        if (data.finderColor) store.setFinderColor(data.finderColor);
        if (data.finderGradientEnabled !== undefined) store.setFinderGradientEnabled(data.finderGradientEnabled);
        if (data.finderGradientStartColor) store.setFinderGradientStartColor(data.finderGradientStartColor);
        if (data.finderGradientEndColor) store.setFinderGradientEndColor(data.finderGradientEndColor);
        if (data.fgGradientEnabled !== undefined) store.setFgGradientEnabled(data.fgGradientEnabled);
        if (data.logoEnabled !== undefined) store.setLogoEnabled(data.logoEnabled);
        if (data.logoMode) store.setLogoMode(data.logoMode);
        if (data.logoText !== undefined) store.setLogoText(data.logoText);
        if (data.logoTextFont) store.setLogoTextFont(data.logoTextFont);
        if (data.logoTextColor) store.setLogoTextColor(data.logoTextColor);
        if (data.logoTextBold !== undefined) store.setLogoTextBold(data.logoTextBold);
        if (data.logoTextItalic !== undefined) store.setLogoTextItalic(data.logoTextItalic);
        if (data.logoTextSize !== undefined) store.setLogoTextSize(data.logoTextSize);
        // Premium text-logo fields
        if (data.logoCustomFontFamily !== undefined) store.setLogoCustomFontFamily(data.logoCustomFontFamily);
        if (data.logoCustomFontSrc !== undefined) store.setLogoCustomFontSrc(data.logoCustomFontSrc);
        if (data.logoCustomFontLabel !== undefined) store.setLogoCustomFontLabel(data.logoCustomFontLabel);
        if (data.logoTextGradientEnabled !== undefined) store.setLogoTextGradientEnabled(data.logoTextGradientEnabled);
        if (data.logoTextGradientType) store.setLogoTextGradientType(data.logoTextGradientType);
        if (data.logoTextGradientStops) store.setLogoTextGradientStops(data.logoTextGradientStops);
        if (data.logoTextGradientAngle !== undefined) store.setLogoTextGradientAngle(data.logoTextGradientAngle);
        if (data.logoTextOutlineEnabled !== undefined) store.setLogoTextOutlineEnabled(data.logoTextOutlineEnabled);
        if (data.logoTextOutlineColor) store.setLogoTextOutlineColor(data.logoTextOutlineColor);
        if (data.logoTextOutlineWidth !== undefined) store.setLogoTextOutlineWidth(data.logoTextOutlineWidth);
        if (data.logoTextShadowEnabled !== undefined) store.setLogoTextShadowEnabled(data.logoTextShadowEnabled);
        if (data.logoTextShadowColor) store.setLogoTextShadowColor(data.logoTextShadowColor);
        if (data.logoTextShadowBlur !== undefined) store.setLogoTextShadowBlur(data.logoTextShadowBlur);
        if (data.logoTextShadowOffsetX !== undefined) store.setLogoTextShadowOffsetX(data.logoTextShadowOffsetX);
        if (data.logoTextShadowOffsetY !== undefined) store.setLogoTextShadowOffsetY(data.logoTextShadowOffsetY);
        if (data.logoTextGlowEnabled !== undefined) store.setLogoTextGlowEnabled(data.logoTextGlowEnabled);
        if (data.logoTextGlowColor) store.setLogoTextGlowColor(data.logoTextGlowColor);
        if (data.logoTextGlowSize !== undefined) store.setLogoTextGlowSize(data.logoTextGlowSize);
        if (data.logoTextLetterSpacing !== undefined) store.setLogoTextLetterSpacing(data.logoTextLetterSpacing);
        // If a custom font was restored, re-register it via FontFace API so the
        // next canvas render can use it. (Silent — if it fails, canvas falls
        // back to the system font stack.)
        if (data.logoCustomFontFamily && data.logoCustomFontSrc) {
          import('@/lib/logo-presets').then(({ loadCustomFont }) => {
            loadCustomFont(data.logoCustomFontFamily!, data.logoCustomFontSrc!).catch(() => { /* silent */ });
          }).catch(() => { /* silent */ });
        }
        if (data.frameEnabled !== undefined) store.setFrameEnabled(data.frameEnabled);
        if (data.shadowEnabled !== undefined) store.setShadowEnabled(data.shadowEnabled);
        if (data.qrMargin !== undefined) store.setQrMargin(data.qrMargin);
      }
    } catch (e) {
      // Corrupted JSON (e.g., browser crashed mid-write, or partial string).
      // Purge the poison so the next reload starts clean instead of crashing again.
      logger.warn('[CustomizeQR] Corrupted session data detected, clearing.', e);
      try { sessionStorage.removeItem('qrendless-customize-session'); } catch (error) { console.warn('[CustomizeQRApp] sessionStorage removeItem failed:', error); }
    }
  }, []);
}

// ─── Share Link Restore Hook ──────────────────────────────────────────────────
// On mount, checks the URL for either:
//   (a) `#design=<compressed>` — inline LZ-String-compressed design state
//   (b) `?s=<id>`              — server-side short-link ID (audit edge case 11)
//
// If found, decompresses/fetches the design state and applies it to the
// customize store so the receiver sees the exact design the sender shared.
// Then clears the URL so the user doesn't re-apply the same state on refresh.
function useShareLinkRestore() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    async function applyState(state: Record<string, unknown>) {
      const store = useCustomizeStore.getState();
      // Apply QR content & type first so the QR code renders,
      // then apply visual customization settings.
      if (state.selectedTypeId != null) store.setSelectedTypeId(state.selectedTypeId as number);
      if (state.selectedCategoryId != null) store.setSelectedCategoryId(state.selectedCategoryId as number);
      if (state.encodedContent && typeof state.encodedContent === 'string' && state.encodedContent.length > 0) {
        store.setEncodedContent(state.encodedContent);
        store.setQrGenerated(true);
      }
      if (state.step && typeof state.step === 'string') store.setStep(state.step as 'choose-type' | 'enter-data' | 'download');
      // Apply each known visual field if present.
      const setters = {
        dotStyle: store.setDotStyle,
        dotSizeRatio: store.setDotSizeRatio,
        dotGapSize: store.setDotGapSize,
        dotCornerRadius: store.setDotCornerRadius,
        dotColorEnabled: store.setDotColorEnabled,
        dotColor: store.setDotColor,
        finderStyle: store.setFinderStyle,
        finderInnerStyle: store.setFinderInnerStyle,
        finderScale: store.setFinderScale,
        finderColorEnabled: store.setFinderColorEnabled,
        finderColor: store.setFinderColor,
        innerEyeColorEnabled: store.setInnerEyeColorEnabled,
        innerEyeColor: store.setInnerEyeColor,
        foregroundColor: store.setForegroundColor,
        backgroundColor: store.setBackgroundColor,
        fgGradientEnabled: store.setFgGradientEnabled,
        fgGradientType: store.setFgGradientType,
        fgGradientStartColor: store.setFgGradientStartColor,
        fgGradientEndColor: store.setFgGradientEndColor,
        fgGradientAngle: store.setFgGradientAngle,
        bgGradientEnabled: store.setBgGradientEnabled,
        bgGradientType: store.setBgGradientType,
        bgGradientStartColor: store.setBgGradientStartColor,
        bgGradientEndColor: store.setBgGradientEndColor,
        bgPattern: store.setBgPattern,
        bgPatternColor: store.setBgPatternColor,
        bgPatternOpacity: store.setBgPatternOpacity,
        bgPatternScale: store.setBgPatternScale,
        logoEnabled: store.setLogoEnabled,
        logoSize: store.setLogoSize,
        logoPadding: store.setLogoPadding,
        logoBgColor: store.setLogoBgColor,
        logoRounded: store.setLogoRounded,
        logoBgShape: store.setLogoBgShape,
        logoBorderEnabled: store.setLogoBorderEnabled,
        logoBorderColor: store.setLogoBorderColor,
        logoBorderWidth: store.setLogoBorderWidth,
        logoOpacity: store.setLogoOpacity,
        logoShadowEnabled: store.setLogoShadowEnabled,
        logoMode: store.setLogoMode,
        logoText: store.setLogoText,
        logoTextFont: store.setLogoTextFont,
        logoTextColor: store.setLogoTextColor,
        logoTextBold: store.setLogoTextBold,
        logoTextItalic: store.setLogoTextItalic,
        logoTextSize: store.setLogoTextSize,
        logoCustomFontFamily: store.setLogoCustomFontFamily,
        logoCustomFontSrc: store.setLogoCustomFontSrc,
        logoCustomFontLabel: store.setLogoCustomFontLabel,
        logoTextGradientEnabled: store.setLogoTextGradientEnabled,
        logoTextGradientType: store.setLogoTextGradientType,
        logoTextGradientStops: store.setLogoTextGradientStops,
        logoTextGradientAngle: store.setLogoTextGradientAngle,
        logoTextOutlineEnabled: store.setLogoTextOutlineEnabled,
        logoTextOutlineColor: store.setLogoTextOutlineColor,
        logoTextOutlineWidth: store.setLogoTextOutlineWidth,
        logoTextShadowEnabled: store.setLogoTextShadowEnabled,
        logoTextShadowColor: store.setLogoTextShadowColor,
        logoTextShadowBlur: store.setLogoTextShadowBlur,
        logoTextShadowOffsetX: store.setLogoTextShadowOffsetX,
        logoTextShadowOffsetY: store.setLogoTextShadowOffsetY,
        logoTextGlowEnabled: store.setLogoTextGlowEnabled,
        logoTextGlowColor: store.setLogoTextGlowColor,
        logoTextGlowSize: store.setLogoTextGlowSize,
        logoTextLetterSpacing: store.setLogoTextLetterSpacing,
        frameEnabled: store.setFrameEnabled,
        frameStyle: store.setFrameStyle,
        frameColor: store.setFrameColor,
        frameTextColor: store.setFrameTextColor,
        frameText: store.setFrameText,
        framePadding: store.setFramePadding,
        frameBorderWidth: store.setFrameBorderWidth,
        frameCornerRadius: store.setFrameCornerRadius,
        frameTextFont: store.setFrameTextFont,
        frameTextSize: store.setFrameTextSize,
        frameTextBold: store.setFrameTextBold,
        frameTextItalic: store.setFrameTextItalic,
        frameTextUppercase: store.setFrameTextUppercase,
        frameTextCurve: store.setFrameTextCurve,
        frameTextArc: store.setFrameTextArc,
        frameTextPosition: store.setFrameTextPosition,
        frameTextLetterSpacing: store.setFrameTextLetterSpacing,
        shadowEnabled: store.setShadowEnabled,
        shadowColor: store.setShadowColor,
        shadowBlur: store.setShadowBlur,
        shadowOffsetX: store.setShadowOffsetX,
        shadowOffsetY: store.setShadowOffsetY,
        glowEnabled: store.setGlowEnabled,
        glowColor: store.setGlowColor,
        glowIntensity: store.setGlowIntensity,
        glowSpread: store.setGlowSpread,
        embossEnabled: store.setEmbossEnabled,
        embossDepth: store.setEmbossDepth,
        noiseEnabled: store.setNoiseEnabled,
        noiseIntensity: store.setNoiseIntensity,
      };
      for (const [key, setter] of Object.entries(setters as Record<string, (v: unknown) => void>)) {
        if (key in state && state[key] !== undefined) {
          try { setter(state[key]); } catch (error) { console.warn('[CustomizeQRApp] state setter skipped invalid value:', error); }
        }
      }
    }

    (async () => {
      try {
        // (a) Inline design hash
        const hash = window.location.hash || '';
        const designMatch = hash.match(/[#&]design=([^&]+)/);
        if (designMatch) {
          const { decompressStateFromURL } = await import('@/lib/qr-custom-renderer');
          if (cancelled) return;
          const compressed = decodeURIComponent(designMatch[1]);
          const state = decompressStateFromURL(compressed);
          if (Object.keys(state).length > 0) {
            await applyState(state);
          }
          // Clear the hash so reload doesn't re-apply.
          if (!cancelled) window.history.replaceState(null, '', window.location.pathname + window.location.search);
          return;
        }

        // (b) Server-side short link (?s=<id>) — Cloudflare Pages Function + D1.
        // Fetches the compressed design state from the D1 database.
        const params = new URLSearchParams(window.location.search);
        const shareId = params.get('s');
        if (shareId) {
          const res = await fetch(`/api/qr/share/${encodeURIComponent(shareId)}`);
          if (cancelled) return;
          if (res.ok) {
            const data = await res.json() as { state: string };
            const { decompressStateFromURL } = await import('@/lib/qr-custom-renderer');
            if (cancelled) return;
            const state = decompressStateFromURL(data.state);
            if (Object.keys(state).length > 0) {
              await applyState(state);
            }
          }
          // Clear ?s= from URL.
          if (!cancelled) {
            params.delete('s');
            const qs = params.toString();
            window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
          }
        }
      } catch (err) {
        logger.warn('[CustomizeQR] Share-link restore failed:', err);
      }
    })();

    return () => { cancelled = true; };
  }, []);
}

// ─── Live QR Regeneration Hook ──────────────────────────────────────────────
// Regenerates the QR data URL when ANY visual setting changes.
// Uses the premium custom renderer (generateCustomQR) with all customization options.
// This is essential for the download step where CustomizeDynamicForm is not mounted.

function useLiveQRRegeneration() {
  // Use individual selectors to avoid re-rendering on unrelated store changes
  const step = useCustomizeStore((s) => s.step);
  const qrGenerated = useCustomizeStore((s) => s.qrGenerated);
  const encodedContent = useCustomizeStore((s) => s.encodedContent);
  const foregroundColor = useCustomizeStore((s) => s.foregroundColor);
  const backgroundColor = useCustomizeStore((s) => s.backgroundColor);
  const errorCorrectionLevel = useCustomizeStore((s) => s.errorCorrectionLevel);
  const downloadSize = useCustomizeStore((s) => s.downloadSize);
  const dotStyle = useCustomizeStore((s) => s.dotStyle);
  const dotSizeRatio = useCustomizeStore((s) => s.dotSizeRatio);
  const dotGapSize = useCustomizeStore((s) => s.dotGapSize);
  const dotCornerRadius = useCustomizeStore((s) => s.dotCornerRadius);
  const finderStyle = useCustomizeStore((s) => s.finderStyle);
  const finderInnerStyle = useCustomizeStore((s) => s.finderInnerStyle);
  const finderScale = useCustomizeStore((s) => s.finderScale);
  const finderColorEnabled = useCustomizeStore((s) => s.finderColorEnabled);
  const finderColor = useCustomizeStore((s) => s.finderColor);
  const finderGradientEnabled = useCustomizeStore((s) => s.finderGradientEnabled);
  const finderGradientType = useCustomizeStore((s) => s.finderGradientType);
  const finderGradientStartColor = useCustomizeStore((s) => s.finderGradientStartColor);
  const finderGradientEndColor = useCustomizeStore((s) => s.finderGradientEndColor);
  const finderGradientAngle = useCustomizeStore((s) => s.finderGradientAngle);
  const finderGradientMidColor = useCustomizeStore((s) => s.finderGradientMidColor);
  const fgGradientEnabled = useCustomizeStore((s) => s.fgGradientEnabled);
  const fgGradientType = useCustomizeStore((s) => s.fgGradientType);
  const fgGradientStartColor = useCustomizeStore((s) => s.fgGradientStartColor);
  const fgGradientEndColor = useCustomizeStore((s) => s.fgGradientEndColor);
  const fgGradientAngle = useCustomizeStore((s) => s.fgGradientAngle);
  const fgGradientMidColor = useCustomizeStore((s) => s.fgGradientMidColor);
  const bgGradientEnabled = useCustomizeStore((s) => s.bgGradientEnabled);
  const bgGradientType = useCustomizeStore((s) => s.bgGradientType);
  const bgGradientStartColor = useCustomizeStore((s) => s.bgGradientStartColor);
  const bgGradientEndColor = useCustomizeStore((s) => s.bgGradientEndColor);
  const bgPattern = useCustomizeStore((s) => s.bgPattern);
  const bgPatternColor = useCustomizeStore((s) => s.bgPatternColor);
  const bgPatternOpacity = useCustomizeStore((s) => s.bgPatternOpacity);
  const bgPatternScale = useCustomizeStore((s) => s.bgPatternScale);
  const logoEnabled = useCustomizeStore((s) => s.logoEnabled);
  const logoDataUrl = useCustomizeStore((s) => s.logoDataUrl);
  const logoSize = useCustomizeStore((s) => s.logoSize);
  const logoPadding = useCustomizeStore((s) => s.logoPadding);
  const logoBgColor = useCustomizeStore((s) => s.logoBgColor);
  const logoRounded = useCustomizeStore((s) => s.logoRounded);
  const logoBgShape = useCustomizeStore((s) => s.logoBgShape);
  const logoBorderEnabled = useCustomizeStore((s) => s.logoBorderEnabled);
  const logoBorderColor = useCustomizeStore((s) => s.logoBorderColor);
  const logoBorderWidth = useCustomizeStore((s) => s.logoBorderWidth);
  const logoOpacity = useCustomizeStore((s) => s.logoOpacity);
  const logoShadowEnabled = useCustomizeStore((s) => s.logoShadowEnabled);
  const frameEnabled = useCustomizeStore((s) => s.frameEnabled);
  const frameStyle = useCustomizeStore((s) => s.frameStyle);
  const frameColor = useCustomizeStore((s) => s.frameColor);
  const frameTextColor = useCustomizeStore((s) => s.frameTextColor);
  const frameText = useCustomizeStore((s) => s.frameText);
  const framePadding = useCustomizeStore((s) => s.framePadding);
  const frameBorderWidth = useCustomizeStore((s) => s.frameBorderWidth);
  const frameCornerRadius = useCustomizeStore((s) => s.frameCornerRadius);
  const shadowEnabled = useCustomizeStore((s) => s.shadowEnabled);
  const shadowColor = useCustomizeStore((s) => s.shadowColor);
  const shadowBlur = useCustomizeStore((s) => s.shadowBlur);
  const shadowOffsetX = useCustomizeStore((s) => s.shadowOffsetX);
  const shadowOffsetY = useCustomizeStore((s) => s.shadowOffsetY);
  const glowEnabled = useCustomizeStore((s) => s.glowEnabled);
  const glowColor = useCustomizeStore((s) => s.glowColor);
  const glowIntensity = useCustomizeStore((s) => s.glowIntensity);
  const glowSpread = useCustomizeStore((s) => s.glowSpread);
  const embossEnabled = useCustomizeStore((s) => s.embossEnabled);
  const embossDepth = useCustomizeStore((s) => s.embossDepth);
  const noiseEnabled = useCustomizeStore((s) => s.noiseEnabled);
  const noiseIntensity = useCustomizeStore((s) => s.noiseIntensity);
  const qrMargin = useCustomizeStore((s) => s.qrMargin);
  // New: separate inner eye + dot colors
  const innerEyeColorEnabled = useCustomizeStore((s) => s.innerEyeColorEnabled);
  const innerEyeColor = useCustomizeStore((s) => s.innerEyeColor);
  const dotColorEnabled = useCustomizeStore((s) => s.dotColorEnabled);
  const dotColor = useCustomizeStore((s) => s.dotColor);
  // Dot pattern arrangement (2 dot-STYLE pattern across data dots)
  const dotArrangementEnabled = useCustomizeStore((s) => s.dotArrangementEnabled);
  const dotArrangement = useCustomizeStore((s) => s.dotArrangement);
  const dotArrangementStyle1 = useCustomizeStore((s) => s.dotArrangementStyle1);
  const dotArrangementStyle2 = useCustomizeStore((s) => s.dotArrangementStyle2);
  // Single dot pattern (1 dot shape, size-modulation pattern across data dots)
  const singleDotPatternEnabled = useCustomizeStore((s) => s.singleDotPatternEnabled);
  const singleDotPattern = useCustomizeStore((s) => s.singleDotPattern);
  const singleDotPatternRatio = useCustomizeStore((s) => s.singleDotPatternRatio);
  // New: frame text advanced styling
  const frameTextFont = useCustomizeStore((s) => s.frameTextFont);
  const frameTextSize = useCustomizeStore((s) => s.frameTextSize);
  const frameTextBold = useCustomizeStore((s) => s.frameTextBold);
  const frameTextItalic = useCustomizeStore((s) => s.frameTextItalic);
  const frameTextUppercase = useCustomizeStore((s) => s.frameTextUppercase);
  const frameTextCurve = useCustomizeStore((s) => s.frameTextCurve);
  const frameTextArc = useCustomizeStore((s) => s.frameTextArc);
  const frameTextPosition = useCustomizeStore((s) => s.frameTextPosition);
  const frameTextLetterSpacing = useCustomizeStore((s) => s.frameTextLetterSpacing);
  const setQRResult = useCustomizeStore((s) => s.setQRResult);
  const setPreviewError = useCustomizeStore((s) => s.setPreviewError);
  const previewRetryNonce = useCustomizeStore((s) => s.previewRetryNonce);

  const regenerateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isCancelledRef = useRef(false);

  // ── Raw-QR canvas cache (FRAME LAG FIX) ──────────────────────────────────────
  // The QR code itself only depends on QR-affecting options (data, dots, finder,
  // colors, logo, etc.). Frame text / font / size / position / curve / arc / padding
  // do NOT change the underlying QR canvas — yet the old code regenerated the whole
  // QR + loaded it as an Image + drew it to a fresh canvas on EVERY frame setting
  // change. That's ~80-120ms of wasted work per keystroke.
  //
  // We now cache the last-rendered QR canvas + its dataURL keyed by a hash of
  // ONLY the QR-affecting options. When the user changes a frame-only setting,
  // the cache hits and we skip generateCustomQR + Image load entirely, going
  // straight to the SVG frame injection + rasterize step (~30-40ms).
  const cachedQrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cachedQrDataUrlRef = useRef<string>('');
  const cachedQrOptionsKeyRef = useRef<string>('');

  useEffect(() => {
    isCancelledRef.current = false;

    // Centralized live regeneration: fires during BOTH the enter-data step
    // (when the user types in form fields) AND the download step (when the
    // user adjusts visual customization). This eliminates the duplicate
    // 150ms-debounced render loop that previously lived in CustomizeDynamicForm.
    // The hook always uses previewMode:true (2x render + skip noise) so it's
    // cheap enough to run continuously.
    if (!encodedContent) return;
    // During choose-type step there's nothing to preview — skip.
    if (step === 'choose-type') return;

    // ── Compute QR-affecting options key (excludes ALL frame text/style) ──
    // Frame-only changes (text, font, size, position, curve, arc, padding,
    // border, radius, colors) do NOT alter the underlying QR canvas, so they
    // should never trigger a full generateCustomQR call. We hash only the
    // options that actually affect the QR pixels.
    const qrOptionsKey = JSON.stringify([
      encodedContent, errorCorrectionLevel, downloadSize,
      foregroundColor, backgroundColor,
      dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
      dotColorEnabled, dotColor,
      dotArrangementEnabled, dotArrangement, dotArrangementStyle1, dotArrangementStyle2,
      singleDotPatternEnabled, singleDotPattern, singleDotPatternRatio,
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
      shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
      glowEnabled, glowColor, glowIntensity, glowSpread,
      embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
      qrMargin,
    ]);

    // Frame-only change → cache hit possible → use a much shorter debounce
    // (60ms ≈ 1 frame at 60fps feels instant for typing) so text changes feel
    // snappy. QR-affecting change → cache miss → keep 150ms to coalesce slider
    // drags.
    const isQrCached = cachedQrOptionsKeyRef.current === qrOptionsKey && cachedQrCanvasRef.current;
    const debounceMs = isQrCached ? 60 : 150;

    if (regenerateTimeoutRef.current) {
      clearTimeout(regenerateTimeoutRef.current);
    }

    regenerateTimeoutRef.current = setTimeout(() => {
      // Use requestAnimationFrame for smooth frame-aligned rendering
      requestAnimationFrame(async () => {
        if (isCancelledRef.current) return;
        // NOTE: Don't call setQRGenerating(true) for live regeneration.
        // The existing QR stays visible until the new one silently replaces it.
        // Showing a spinner causes a visible blink/flash on every settings change.
        try {
          // ── Resolve the raw QR canvas (cached or freshly generated) ──
          let qrCanvas: HTMLCanvasElement;
          let qrDataUrl: string;

          if (isQrCached) {
            // ✅ Frame-only change — reuse cached QR canvas + dataURL, skip
            //    generateCustomQR (saves ~50-100ms) + skip Image load (saves
            //    ~10-20ms). This is the key optimization that makes frame
            //    text / font / slider changes feel instant.
            qrCanvas = cachedQrCanvasRef.current!;
            qrDataUrl = cachedQrDataUrlRef.current;
          } else {
            // ❌ QR-affecting change — full regeneration required.
            const options: CustomQROptions = {
              data: encodedContent,
              errorCorrectionLevel,
              size: downloadSize,
              foregroundColor, backgroundColor,
              dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
              dotColorEnabled, dotColor,
              dotArrangementEnabled, dotArrangement, dotArrangementStyle1, dotArrangementStyle2,
              singleDotPatternEnabled, singleDotPattern, singleDotPatternRatio,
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
              previewMode: true,  // Use 2x render + skip noise for live preview performance
            };

            const result = await generateCustomQR(options);
            if (isCancelledRef.current) return;
            if (!result.success || !result.dataUrl) return;
            qrDataUrl = result.dataUrl;

            // Load the freshly rendered QR dataURL into a canvas so we can pass
            // it to generateFramedQR later (if framing is active).
            const qrImg = document.createElement('img');
            qrImg.crossOrigin = 'anonymous';
            qrImg.src = qrDataUrl;
            await new Promise<void>((resolve, reject) => {
              qrImg.onload = () => resolve();
              qrImg.onerror = () => reject(new Error('Failed to load QR image'));
            });
            if (isCancelledRef.current) return;

            qrCanvas = document.createElement('canvas');
            qrCanvas.width = qrImg.naturalWidth;
            qrCanvas.height = qrImg.naturalHeight;
            const qrCtx = qrCanvas.getContext('2d');
            if (qrCtx) qrCtx.drawImage(qrImg, 0, 0);

            // Cache for subsequent frame-only changes
            cachedQrCanvasRef.current = qrCanvas;
            cachedQrDataUrlRef.current = qrDataUrl;
            cachedQrOptionsKeyRef.current = qrOptionsKey;
          }

          if (isCancelledRef.current) return;

          // ── Frame injection (if active) ──
          if (frameEnabled && frameStyle && isSvgTemplateFrame(frameStyle)) {
            try {
              const { generateFramedQR, rasterizeSvgToCanvas } = await import('@/lib/qr-custom-renderer');
              const template = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
              if (template) {
                // Inject QR into SVG template with full text styling.
                // Pass frameText as-is (including empty string). The renderer handles:
                //   • baked-text frame + empty text  → keep baked CTA as default
                //   • baked-text frame + custom text → replace baked CTA with user text
                //   • non-baked frame + empty text   → no text
                //   • non-baked frame + custom text  → show user text
                const framedSvg = await generateFramedQR(
                  qrCanvas, template, frameColor, backgroundColor, frameTextColor, frameText,
                  {
                    font: frameTextFont,
                    sizeMultiplier: frameTextSize,
                    bold: frameTextBold,
                    italic: frameTextItalic,
                    uppercase: frameTextUppercase,
                    curve: frameTextCurve,
                    arc: frameTextArc,
                    position: frameTextPosition,
                    letterSpacing: frameTextLetterSpacing,
                  }
                );

                // Rasterize the framed SVG back to a preview canvas.
                // Use full downloadSize resolution so framed previews are just as
                // sharp as non-framed ones. The previous /4 divisor caused framed
                // previews to render at ~400px — 1/7th the non-framed quality —
                // making them appear dramatically smaller/blurrier.
                const previewSize = Math.min(2048, Math.max(512, downloadSize));
                const finalCanvas = await rasterizeSvgToCanvas(framedSvg, previewSize);
                const framedDataUrl = finalCanvas.toDataURL('image/png');

                if (!isCancelledRef.current) {
                  startTransition(() => {
                    setQRResult({
                      dataUrl: framedDataUrl,
                      svgString: framedSvg,
                      generated: true,
                      generationTime: 0,
                      version: 0,
                      moduleCount: 0,
                      dataLength: 0,
                    });
                  });
                }
                return; // Skip the non-framed setQRResult below
              }
            } catch (frameErr) {
              // If frame rendering fails, fall through to raw QR display
              logger.warn('SVG frame rendering failed, showing raw QR:', frameErr);
            }
          }

          // ── Non-framed path — use the (cached or fresh) dataURL directly ──
          startTransition(() => {
            setQRResult({
              dataUrl: qrDataUrl,
              svgString: '', // Custom renderer doesn't produce SVG
              generated: true,
              generationTime: 0,
              version: 0,
              moduleCount: 0,
              dataLength: 0,
            });
          });
          // Successful render — clear any previous preview error.
          if (!isCancelledRef.current) startTransition(() => setPreviewError(null));
        } catch (err) {
          // Surface the failure to the user instead of silently keeping the
          // last QR visible. The preview UI shows a retry banner.
          if (!isCancelledRef.current) {
            const msg = err instanceof Error ? err.message : 'Unknown render error';
            logger.warn('[CustomizeQR] Preview render failed:', msg);
            startTransition(() => {
              setPreviewError(
                msg.includes('logo')
                  ? 'Logo image failed to load. Try removing and re-uploading the logo.'
                  : `Preview failed: ${msg}`
              );
            });
          }
        }
      });
    }, debounceMs);

    return () => {
      isCancelledRef.current = true;
      if (regenerateTimeoutRef.current) {
        clearTimeout(regenerateTimeoutRef.current);
      }
      // ── Memory Safety: Release cached QR canvas on unmount ──
      // The cached canvas can be up to 8192×8192 at 4K export (~268MB GPU memory).
      // Without this, navigating away from the Customize tool leaves a massive
      // canvas in memory until GC eventually collects it.
      if (cachedQrCanvasRef.current) {
        cachedQrCanvasRef.current.width = 0;
        cachedQrCanvasRef.current.height = 0;
        cachedQrCanvasRef.current = null;
      }
      cachedQrDataUrlRef.current = '';
      cachedQrOptionsKeyRef.current = '';
    };
  }, [
    step, qrGenerated, encodedContent,
    foregroundColor, backgroundColor, errorCorrectionLevel, downloadSize,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    dotArrangementEnabled, dotArrangement, dotArrangementStyle1, dotArrangementStyle2,
    singleDotPatternEnabled, singleDotPattern, singleDotPatternRatio,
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
    setQRResult, setPreviewError, previewRetryNonce,
  ]);
}

// ─── Main App ────────────────────────────────────────────────────────────────

export function CustomizeQRApp() {
  const step = useCustomizeStore((s) => s.step);
  useKeyboardShortcuts();
  useSessionPersistence();
  useLiveQRRegeneration();
  useShareLinkRestore();

  // ── Load Google Fonts for frame text (26 fonts) ──
  // Injects a <link> tag once on mount so all frame-text fonts are available
  // for both the live preview and the downloaded SVG/PNG.
  useEffect(() => {
    const linkId = 'customize-google-fonts';
    if (document.getElementById(linkId)) return;
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = FRAME_FONTS_GOOGLE_URL;
    document.head.appendChild(link);
  }, []);

  // When in choose-type step, render content at natural height so the
  // outer page scroll handles everything. This ensures all categories
  // and type tags are visible without nested scroll containers.
  // For enter-data/download steps, use fixed height with internal scroll.
  const isChoosingType = step === 'choose-type';

  // v30: Toggle ToolSeoContent visibility
  useEffect(() => {
    const seoContent = document.getElementById('tool-seo-content');
    if (seoContent) {
      seoContent.style.display = isChoosingType ? '' : 'none';
    }
    // Unified QR landing block (guide + more tools + FAQ) below the shell:
    // shown only while the user is inside the tool, hidden on the category
    // grid (the in-shell landing covers that state).
    const landing = document.getElementById('qr-tool-landing');
    if (landing) {
      landing.style.display = isChoosingType ? 'none' : '';
    }
  }, [isChoosingType]);

  return (
    <QRErrorBoundary toolLabel="QR Customizer" logPrefix="[CustomizeQR ErrorBoundary]" onReset={() => useCustomizeStore.getState().resetAll()}>
      <div className={isChoosingType ? 'flex flex-col' : 'flex-1 min-h-0 overflow-hidden flex flex-col'} data-scroll-pass>
        {step === 'choose-type' && (
          <div>
            <HeroHeader />
            <StepContent />
            <Footer />
          </div>
        )}
        {step !== 'choose-type' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <StepContent />
            <Footer />
          </div>
        )}
        <AnimatePresence>
          <BottomActionBar />
        </AnimatePresence>
      </div>
    </QRErrorBoundary>
  );
}

export default CustomizeQRApp;
