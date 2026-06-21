'use client';

import { useCallback, useEffect, useRef, useState, Component, type ReactNode, type ErrorInfo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode,
  Shield,
  Zap,
  Download,
  Copy,
  AlertTriangle,
  RotateCcw,
  Palette,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { useCustomizeStore } from '@/lib/customize-store';
import { QR_TYPES, CATEGORIES, getTypeById } from '@/lib/qr-types';
import { generateCustomQR, isSvgTemplateFrame } from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { QR_FRAME_TEMPLATES, FRAME_FONTS_GOOGLE_URL } from '@/lib/qr-frame-templates';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

import CustomizeCategoryGrid from '@/components/qr/CustomizeCategoryGrid';
import CustomizeTypeList from '@/components/qr/CustomizeTypeList';
import CustomizeDynamicForm from '@/components/qr/CustomizeDynamicForm';
import CustomizeQRPreview from '@/components/qr/CustomizeQRPreview';
import CustomizeDownloadPanel from '@/components/qr/CustomizeDownloadPanel';
import CustomizeDownloadPage from '@/components/qr/CustomizeDownloadPage';

// ─── Error Boundary ──────────────────────────────────────────────────────────

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class QRErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[CustomizeQR ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4 px-4">
          <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Something went wrong</h2>
          <p className="text-sm text-muted-foreground max-w-md">
            The premium QR customizer encountered an error. Try refreshing or starting over.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </Button>
            <Button
              onClick={() => useCustomizeStore.getState().resetAll()}
              className="gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white"
            >
              Start Over
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Hero Header ─────────────────────────────────────────────────────────────

function HeroHeader() {
  const { step, selectedCategoryId } = useCustomizeStore();

  if (step !== 'choose-type') return null;
  if (selectedCategoryId !== null) return null;

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 pt-3 sm:pt-5 pb-1.5 sm:pb-1.5 shrink-0">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
          <Palette className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-500" />
          <span className="text-[11px] sm:text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            Premium · Custom · Branded
          </span>
          <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-violet-500" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-0.5 sm:mb-1">
          Customize QR Code
        </h1>
        <p className="text-[13px] sm:text-sm text-muted-foreground max-w-md mx-auto">
          Choose from {QR_TYPES.length} types, then style with premium colors, logos, frames & effects.
        </p>
      </motion.div>
    </div>
  );
}

// ─── Content Area ────────────────────────────────────────────────────────────

// Download-step view toggle: switches the right panel between the full
// 12-tab customization panel and the dedicated bulk-style Download page.
// Single-line bar: [Customize] [Download]    [Back] [Reset All]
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
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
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
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
      </div>
      <div className="flex-1" />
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
  const { step, selectedCategoryId } = useCustomizeStore();
  const downloadView = useCustomizeStore((s) => s.downloadView);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={step === 'choose-type' ? '' : 'flex-1 min-h-0 overflow-hidden'}
      >
        {step === 'choose-type' && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2 sm:py-5">
            {selectedCategoryId === null && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="mb-2 sm:mb-4 flex justify-center"
              >
                <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-indigo-200/50 dark:border-indigo-800/30 bg-indigo-50/50 dark:bg-indigo-950/20 px-3 sm:px-4 py-1.5 sm:py-1.5 text-[10px] sm:text-xs text-indigo-700 dark:text-indigo-400">
                  <Sparkles className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-indigo-500" />
                  <span>Logos · Gradients · Frames · Custom Styles · All Free</span>
                </div>
              </motion.div>
            )}
            {selectedCategoryId === null ? (
              <CustomizeCategoryGrid />
            ) : (
              <CustomizeTypeList />
            )}
          </div>
        )}

        {step === 'enter-data' && (
          <div className="h-full flex flex-col lg:flex-row gap-0 lg:gap-0">
            <div className="flex-1 min-h-0 lg:max-w-[55%] xl:max-w-[58%] overflow-y-auto scroll-smooth overscroll-contain"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className="mx-auto max-w-2xl px-4 sm:px-6 py-4 sm:py-5">
                <CustomizeDynamicForm />
              </div>
            </div>
            <div className="hidden lg:flex lg:w-[45%] xl:w-[42%] border-l border-border/40 bg-muted/20 flex-col">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <CustomizeQRPreview />
              </div>
            </div>
            {/* Mobile preview — compact always-visible bottom strip */}
            <div className="lg:hidden shrink-0 border-t border-border/40 bg-muted/5 px-4 sm:px-4 py-3 sm:py-3 max-h-[220px] sm:max-h-[220px] overflow-y-auto">
              <CustomizeQRPreview compact />
            </div>
          </div>
        )}

        {step === 'download' && (
          <div className="h-full flex flex-col lg:flex-row">
            {/* Desktop: Left — QR Showcase */}
            <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 dark:from-indigo-900 dark:via-violet-950 dark:to-indigo-950">
              <CustomizeQRPreview showcase />
            </div>
            {/* Desktop: Right — Download Controls */}
            <div className="hidden lg:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-indigo-50/30 dark:from-slate-950 dark:via-background dark:to-indigo-950/10 relative">
              <div className="flex-1 flex flex-col justify-start px-8 xl:px-12 pt-0 pb-6">
                <DownloadViewToggle />
                <div className="mt-2">
                  {downloadView === 'customize' ? <CustomizeDownloadPanel /> : <CustomizeDownloadPage />}
                </div>
              </div>
            </div>
            {/* Mobile: QR stays visible at top, controls scroll below */}
            <div className="flex-1 min-h-0 flex flex-col lg:hidden">
              {/* Compact sticky QR area — about 40% of viewport */}
              <div className="shrink-0 bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 dark:from-indigo-900 dark:via-violet-950 dark:to-indigo-950 relative overflow-hidden" style={{ height: '40vh' }}>
                <CustomizeQRPreview showcase />
              </div>
              {/* Controls area — scrolls within remaining space */}
              <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
                <div className="px-4 sm:px-5 pt-0 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                  <DownloadViewToggle />
                  <div className="mt-2">
                    {downloadView === 'customize' ? <CustomizeDownloadPanel /> : <CustomizeDownloadPage />}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer() {
  const { step } = useCustomizeStore();

  // No footer on download step — full-screen premium layout
  if (step === 'download') return null;

  if (step === 'enter-data') {
    return (
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 sm:py-2">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <Shield className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-indigo-500/70" />
            <p className="text-[10px] sm:text-[10px] text-muted-foreground/50">
              🔒 Your data never leaves your device
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-border/40 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex flex-col items-center gap-2 sm:gap-2.5 text-center">
          <Badge
            variant="outline"
            className="h-6 sm:h-5 gap-1 px-3 sm:px-2.5 text-[10px] sm:text-[10px] font-medium text-indigo-600 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-800/30 bg-indigo-50/50 dark:bg-indigo-950/20"
          >
            <Sparkles className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            Premium Customize
          </Badge>
          <p className="text-[11px] sm:text-[11px] text-muted-foreground/60 leading-relaxed">
            🔒 Zero-knowledge · No server processing · Your data never leaves your device
          </p>
          <p className="text-[10px] sm:text-[10px] text-muted-foreground/40">
            QRForge PRO · Premium QR Customization
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Sticky Bottom Action Bar (Mobile Only) ─────────────────────────────────

function BottomActionBar() {
  const { step, qrGenerated, encodedContent, downloadFormat, downloadSize, errorCorrectionLevel } = useCustomizeStore();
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
          setVisible(!entry.isIntersecting);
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
      console.error('[CustomizeQR] Failed to load qr-generator module:', e);
      toast.error('Download failed', { description: 'Could not load export module. Check your connection or browser extensions.' });
      return;
    }
    const fname = `qrforge-custom-${downloadFormat}`;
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
      console.error('[CustomizeQR] Download failed:', e);
      toast.error('Download failed', { description: 'Please try a different format or refresh the page.' });
    }
  }, [encodedContent, downloadFormat, downloadSize, errorCorrectionLevel]);

  const handleQuickCopy = useCallback(async () => {
    if (!encodedContent) return;
    let copyToClipboard;
    try {
      ({ copyToClipboard } = await import('@/lib/qr-generator'));
    } catch (e) {
      console.error('[CustomizeQR] Failed to load qr-generator module:', e);
      toast.error('Copy failed', { description: 'Could not load clipboard module.' });
      return;
    }
    try {
      await copyToClipboard(encodedContent, { errorCorrectionLevel });
    } catch (e) {
      console.error('[CustomizeQR] Copy failed:', e);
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
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/40 bg-background/95 backdrop-blur-lg pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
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
          className="flex-1 h-13 sm:h-12 gap-1.5 sm:gap-2 text-[15px] sm:text-sm font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl"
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
  const { step, qrGenerated, setStep, goBack } = useCustomizeStore();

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
        const serialized = JSON.stringify(toSave);
        // Skip if nothing changed
        if (serialized === lastSavedRef.current) return;
        lastSavedRef.current = serialized;

        // Debounce writes
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
          try {
            sessionStorage.setItem('qrforge-customize-session', serialized);
          } catch (e: unknown) {
            // QuotaExceededError — typically caused by a large base64 logo
            // accumulating across changes. Purge the bad key and disable
            // future writes for this tab session so the UI stays responsive.
            const errName = (e as { name?: string })?.name || '';
            if (errName === 'QuotaExceededError' || errName === 'NS_ERROR_DOM_QUOTA_REACHED' || errName === 'QuotaExceeded') {
              console.warn('[CustomizeQR] sessionStorage quota exceeded — disabling session persistence for this tab.');
              try { sessionStorage.removeItem('qrforge-customize-session'); } catch { /* ignore */ }
              persistenceDisabledRef.current = true;
            } else {
              // SecurityError (private mode) or other — silently disable.
              persistenceDisabledRef.current = true;
            }
          }
        }, 300);
      } catch {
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
      const saved = sessionStorage.getItem('qrforge-customize-session');
      if (!saved) return;

      const data = JSON.parse(saved);
      if (!data || typeof data !== 'object') {
        // Stored value isn't a valid object — purge it.
        sessionStorage.removeItem('qrforge-customize-session');
        return;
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
        if (data.frameEnabled !== undefined) store.setFrameEnabled(data.frameEnabled);
        if (data.shadowEnabled !== undefined) store.setShadowEnabled(data.shadowEnabled);
        if (data.qrMargin !== undefined) store.setQrMargin(data.qrMargin);
      }
    } catch (e) {
      // Corrupted JSON (e.g., browser crashed mid-write, or partial string).
      // Purge the poison so the next reload starts clean instead of crashing again.
      console.warn('[CustomizeQR] Corrupted session data detected, clearing.', e);
      try { sessionStorage.removeItem('qrforge-customize-session'); } catch { /* ignore */ }
    }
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
            const qrImg = new Image();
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

                // Rasterize the framed SVG back to a preview canvas
                const previewSize = 400; // preview size
                const finalCanvas = await rasterizeSvgToCanvas(framedSvg, previewSize);
                const framedDataUrl = finalCanvas.toDataURL('image/png');

                if (!isCancelledRef.current) {
                  setQRResult({
                    dataUrl: framedDataUrl,
                    svgString: framedSvg,
                    generated: true,
                    generationTime: 0,
                    version: 0,
                    moduleCount: 0,
                    dataLength: 0,
                  });
                }
                return; // Skip the non-framed setQRResult below
              }
            } catch (frameErr) {
              // If frame rendering fails, fall through to raw QR display
              console.warn('SVG frame rendering failed, showing raw QR:', frameErr);
            }
          }

          // ── Non-framed path — use the (cached or fresh) dataURL directly ──
          setQRResult({
            dataUrl: qrDataUrl,
            svgString: '', // Custom renderer doesn't produce SVG
            generated: true,
            generationTime: 0,
            version: 0,
            moduleCount: 0,
            dataLength: 0,
          });
        } catch {
          // Silently fail — keep existing QR visible
        }
      });
    }, debounceMs);

    return () => {
      isCancelledRef.current = true;
      if (regenerateTimeoutRef.current) {
        clearTimeout(regenerateTimeoutRef.current);
      }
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
    setQRResult,
  ]);
}

// ─── Main App ────────────────────────────────────────────────────────────────

export function CustomizeQRApp() {
  const step = useCustomizeStore((s) => s.step);
  useKeyboardShortcuts();
  useSessionPersistence();
  useLiveQRRegeneration();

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

  return (
    <QRErrorBoundary>
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {step === 'choose-type' && (
          <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <HeroHeader />
            <StepContent />
            <Footer />
          </div>
        )}
        {step !== 'choose-type' && (
          <>
            <StepContent />
            <Footer />
          </>
        )}
        <AnimatePresence>
          <BottomActionBar />
        </AnimatePresence>
      </div>
    </QRErrorBoundary>
  );
}

export default CustomizeQRApp;
