'use client';

import { useCallback, useEffect, useRef, useState, Component, type ReactNode, type ErrorInfo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import {
  QrCode,
  Shield,
  Zap,
  Download,
  Copy,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { useQRStore } from '@/lib/qr-store';
import { getTypeById } from '@/lib/qr-types';
import { generateQR } from '@/lib/qr-generator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// Lazy-load TypeList — it's only shown when a user clicks a category.
// This keeps the massive QR_TYPES array out of the initial page bundle,
// significantly improving Core Web Vitals (LCP/TTI).
const TypeList = dynamic(() => import('@/components/qr/TypeList'), {
  loading: () => (
    <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
    </div>
  ),
});

import DynamicForm from '@/components/qr/DynamicForm';
import QRPreview from '@/components/qr/QRPreview';
import DownloadPanel from '@/components/qr/DownloadPanel';
import SingleCategoryGrid from '@/components/qr/SingleCategoryGrid';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';

// ─── Haptic Feedback ────────────────────────────────────────────────────────

function haptic(ms: number = 10) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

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
    console.error('[QRForge ErrorBoundary]', error, errorInfo);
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
            The QR generator encountered an error. Try refreshing or starting over.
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
              onClick={() => useQRStore.getState().resetAll()}
              className="gap-2"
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

// ─── Content Area ────────────────────────────────────────────────────────────

// ─── Hero Header (matches Bulk/Customize style) ────────────────────────────

function HeroHeader() {
  const step = useQRStore((s) => s.step);
  const selectedCategoryId = useQRStore((s) => s.selectedCategoryId);
  const showCategoryGrid = useQRStore((s) => s.showCategoryGrid);

  // ── Design JSON load hooks ──
  // onBeforeApply: QR Generator's setFormData merges instead of replacing, so
  // we clear it first to ensure the loaded design's formData is applied cleanly.
  // onAfterApply:  selectedTypeId is restored via direct set() (bypassing
  // setSelectedType, which would clear formData), so we derive + sync
  // selectedCategoryId afterwards.
  const handleDesignBeforeApply = useCallback((storeState: { resetFormData?: () => void }) => {
    storeState.resetFormData?.();
  }, []);

  const handleDesignAfterApply = useCallback((_storeState: unknown, parsed: unknown) => {
    const restoredTypeId = (parsed as Record<string, unknown>)?.selectedTypeId;
    const restoredContent = (parsed as Record<string, unknown>)?.encodedContent;
    if (typeof restoredTypeId === 'number' && restoredTypeId > 0) {
      const typeData = getTypeById(restoredTypeId);
      // Set BOTH selectedTypeId and selectedCategoryId — applyDesignState's
      // fallback now uses setState() so selectedTypeId IS applied, but we set
      // it again here to be certain (belt + suspenders). We use setState()
      // directly instead of setSelectedType() because setSelectedType() clears
      // formData + encodedContent (side effects we DON'T want during restore).
      useQRStore.setState({
        selectedTypeId: restoredTypeId,
        selectedCategoryId: typeData?.categoryId ?? null,
      });
      // If the design has encoded content, jump straight to the data-entry
      // view so the user immediately sees their restored QR code (instead of
      // staying on the category grid / type list).
      if (typeof restoredContent === 'string' && restoredContent.length > 0) {
        useQRStore.setState({ step: 'enter-data' });
      }
    }
  }, []);

  if (step !== 'choose-type') return null;
  if (selectedCategoryId !== null) return null;
  // Auto-show header when in choose-type with no category (same logic as StepContent)
  const effectiveShowCategoryGrid = showCategoryGrid || (step === 'choose-type' && selectedCategoryId === null);
  if (!effectiveShowCategoryGrid) return null;

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 pt-3 sm:pt-5 pb-1.5 sm:pb-1.5 shrink-0">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
          <QrCode className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground" />
          <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
            Single · Fast · Secure
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-0.5 sm:mb-1">
          QR Code Generator
        </h1>
        <p className="text-[13px] sm:text-sm text-muted-foreground max-w-md mx-auto">
          Choose from 1,469+ QR types across 38 categories. Generate, customize, and download.
        </p>
        <div className="flex justify-center mt-2.5 sm:mt-3">
          <UploadJsonButton
            store={useQRStore}
            onBeforeApply={handleDesignBeforeApply}
            onAfterApply={handleDesignAfterApply}
            label="QR Generator"
            size="sm"
            className="text-[11px] sm:text-xs"
          />
        </div>
      </motion.div>
    </div>
  );
}

// ─── Content Area ────────────────────────────────────────────────────────────

function StepContent() {
  const step = useQRStore((s) => s.step);
  const selectedCategoryId = useQRStore((s) => s.selectedCategoryId);
  const showCategoryGrid = useQRStore((s) => s.showCategoryGrid);

  // When inside the QR Generator tool (not home page), auto-show the category grid
  // instead of rendering PremiumHomePage which would be a confusing duplicate
  const effectiveShowCategoryGrid = showCategoryGrid || (step === 'choose-type' && selectedCategoryId === null);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${step}-${effectiveShowCategoryGrid}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className={step === 'choose-type' ? '' : 'flex-1 min-h-0 overflow-hidden'}
      >
        {step === 'choose-type' && selectedCategoryId === null && effectiveShowCategoryGrid && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2 sm:py-5">
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="mb-2 sm:mb-4 flex justify-center"
            >
              <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 px-3 sm:px-4 py-1.5 sm:py-1.5 text-[10px] sm:text-xs text-primary dark:text-foreground">
                <Shield className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-primary dark:text-foreground" />
                <span>1,469+ Types · 38 Categories · All Free</span>
              </div>
            </motion.div>
            <SingleCategoryGrid />
          </div>
        )}
        {step === 'choose-type' && selectedCategoryId !== null && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2 sm:py-5">
            <TypeList />
          </div>
        )}

        {step === 'enter-data' && (
          <div className="h-full flex flex-col md:flex-row gap-0 md:gap-0">
            {/* Form area - scrolls independently */}
            <div className="flex-1 min-h-0 md:max-w-[55%] xl:max-w-[58%] overflow-y-auto scroll-smooth overscroll-contain"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className="mx-auto max-w-2xl px-4 sm:px-6 py-4 sm:py-5 pb-4 sm:pb-6">
                <DynamicForm />
              </div>
            </div>
            {/* Desktop/Tablet: Sidebar preview */}
            <div className="hidden md:flex md:w-[45%] xl:w-[42%] border-l border-border/40 bg-muted/20 flex-col">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <QRPreview />
              </div>
            </div>
            {/* Mobile: Inline bottom preview strip — takes real space (like Bulk/Customize) */}
            <div className="md:hidden shrink-0 border-t border-border/40 bg-background/95 backdrop-blur-md px-3 sm:px-4 py-3 sm:py-3 max-h-[200px] sm:max-h-[180px] overflow-y-auto">
              <QRPreview compact />
            </div>
          </div>
        )}

        {step === 'download' && (
          <div className="h-full flex flex-col md:flex-row">
            {/* Desktop/Tablet: Left — QR Showcase */}
            <div className="hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
              <QRPreview showcase />
            </div>
            {/* Desktop/Tablet: Right — Download Controls */}
            <div className="hidden md:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
              <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 xl:px-12 py-6">
                <DownloadPanel />
              </div>
            </div>
            {/* Mobile: QR stays visible at top, controls scroll below */}
            <div className="flex-1 min-h-0 flex flex-col md:hidden">
              {/* QR area — 42vh on mobile to show info strip below QR with buffer */}
              <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '42vh' }}>
                <QRPreview showcase />
              </div>
              {/* Controls area — scrolls within remaining space */}
              <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                  <DownloadPanel />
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
  const step = useQRStore((s) => s.step);

  // No footer on download step — full-screen premium layout
  if (step === 'download') return null;

  if (step === 'enter-data') {
    return (
      <footer aria-label="Security notice" className="border-t border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 sm:py-2">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <Shield className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-emerald-500/70" />
            <p className="text-[10px] sm:text-[10px] text-muted-foreground/50">
              🔒 Your data never leaves your device
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer aria-label="Privacy information" className="border-t border-border/40 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex flex-col items-center gap-2 sm:gap-2.5 text-center">
          <Badge
            variant="outline"
            className="h-6 sm:h-5 gap-1 px-3 sm:px-2.5 text-[10px] sm:text-[10px] font-medium text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/30 bg-emerald-50/50 dark:bg-emerald-950/20"
          >
            <Shield className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            Privacy First
          </Badge>
          <p className="text-[11px] sm:text-[11px] text-muted-foreground/60 leading-relaxed">
            🔒 Zero-knowledge · No server processing · Your data never leaves your device
          </p>
          <p className="text-[10px] sm:text-[10px] text-muted-foreground/40">
            QRForge PRO · 100% Browser-Based QR Generation
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Sticky Bottom Action Bar (Mobile Only) ─────────────────────────────────

function BottomActionBar() {
  // Use individual selectors to avoid re-rendering on unrelated store changes
  const step = useQRStore((s) => s.step);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const encodedContent = useQRStore((s) => s.encodedContent);
  const downloadFormat = useQRStore((s) => s.downloadFormat);
  const downloadSize = useQRStore((s) => s.downloadSize);
  const errorCorrectionLevel = useQRStore((s) => s.errorCorrectionLevel);
  const foregroundColor = useQRStore((s) => s.foregroundColor);
  const backgroundColor = useQRStore((s) => s.backgroundColor);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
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
    const qrGenerator = await import('@/lib/qr-generator');
    const fname = `qrforge-${downloadFormat}`;
    const colorOpts = { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } };
    switch (downloadFormat) {
      case 'png':
        await qrGenerator.downloadPNG(encodedContent, { ...colorOpts, size: downloadSize, filename: fname });
        break;
      case 'jpg':
        await qrGenerator.downloadJPG(encodedContent, { ...colorOpts, size: downloadSize, filename: fname });
        break;
      case 'webp':
        await qrGenerator.downloadWebP(encodedContent, { ...colorOpts, size: downloadSize, filename: fname });
        break;
      case 'png-transparent':
        await qrGenerator.downloadTransparentPNG(encodedContent, { ...colorOpts, size: downloadSize, filename: fname });
        break;
      case 'svg':
        await qrGenerator.downloadSVG(encodedContent, { ...colorOpts, filename: fname });
        break;
      case 'pdf':
        await qrGenerator.downloadPDF(encodedContent, { ...colorOpts, filename: fname });
        break;
      case 'eps': {
        const epsSizeMM = Math.round((downloadSize / 300) * 25.4);
        await qrGenerator.downloadEPS(encodedContent, { ...colorOpts, filename: fname, sizeMM: Math.max(10, epsSizeMM) });
        break;
      }
    }
    haptic(10);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 1000);
  }, [encodedContent, downloadFormat, downloadSize, errorCorrectionLevel, foregroundColor, backgroundColor]);

  const handleQuickCopy = useCallback(async () => {
    if (!encodedContent) return;
    const { copyToClipboard } = await import('@/lib/qr-generator');
    await copyToClipboard(encodedContent, { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } });
    haptic(5);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [encodedContent, errorCorrectionLevel, foregroundColor, backgroundColor]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="bottom-action-bar"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/40 bg-background/95 backdrop-blur-lg pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <div className="mx-auto max-w-lg flex gap-2.5 sm:gap-2 px-4 sm:px-3 py-2.5 sm:py-3">
            <Button
              variant="outline"
              aria-label="Copy QR code to clipboard"
              onClick={handleQuickCopy}
              className={`flex-1 h-12 gap-1.5 sm:gap-2 text-sm font-medium rounded-xl active:scale-95 transition-transform ${copied ? 'border-emerald-400 text-emerald-600 dark:text-emerald-400' : ''}`}
            >
              <Copy className="h-4.5 w-4.5 sm:h-4 sm:w-4" />
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button
              aria-label={`Download QR code as ${downloadFormat.toUpperCase()}`}
              onClick={handleQuickDownload}
              className={`flex-1 h-12 gap-1.5 sm:gap-2 text-sm font-semibold rounded-xl active:scale-95 transition-transform ${downloadSuccess ? 'bg-emerald-600 text-white' : 'bg-primary text-primary-foreground'}`}
            >
              <Download className="h-5 w-5 sm:h-4 sm:w-4" />
              {downloadSuccess ? 'Saved!' : downloadFormat.toUpperCase()}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Keyboard Shortcuts ────────────────────────────────────────────────────────

function useKeyboardShortcuts() {
  const step = useQRStore((s) => s.step);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const setStep = useQRStore((s) => s.setStep);
  const goBack = useQRStore((s) => s.goBack);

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
        // Don't navigate back if user is in an input field — Escape should clear/blur the input instead
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
          (target as HTMLElement).blur();
          return;
        }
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

  // Save state on changes — debounced, selective
  useEffect(() => {
    const unsub = useQRStore.subscribe(
      (state) => {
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
          };
          const serialized = JSON.stringify(toSave);
          // Skip if nothing changed
          if (serialized === lastSavedRef.current) return;
          lastSavedRef.current = serialized;

          // Debounce writes
          if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = setTimeout(() => {
            try {
              sessionStorage.setItem('qrforge-single-session', serialized);
            } catch {
              // Storage full or unavailable
            }
          }, 300);
        } catch {
          // Serialization failed
        }
      }
    );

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
      const saved = sessionStorage.getItem('qrforge-single-session');
      if (!saved) return;

      const data = JSON.parse(saved);
      if (!data) return;

      const store = useQRStore.getState();
      // Only restore if we're still at initial state
      if (store.step === 'choose-type' && store.selectedTypeId === null && (data.selectedTypeId || data.selectedCategoryId)) {
        // Validate that the restored typeId still exists
        if (data.selectedTypeId) {
          const restoredType = getTypeById(data.selectedTypeId);
          if (!restoredType || (data.selectedCategoryId && restoredType.categoryId !== data.selectedCategoryId)) {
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
      }
    } catch {
      // Invalid JSON
    }
  }, []);
}

// ─── Live QR Regeneration Hook ──────────────────────────────────────────────

function useLiveQRRegeneration() {
  const step = useQRStore((s) => s.step);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const encodedContent = useQRStore((s) => s.encodedContent);
  const foregroundColor = useQRStore((s) => s.foregroundColor);
  const backgroundColor = useQRStore((s) => s.backgroundColor);
  const errorCorrectionLevel = useQRStore((s) => s.errorCorrectionLevel);
  const downloadSize = useQRStore((s) => s.downloadSize);
  const setQRResult = useQRStore((s) => s.setQRResult);

  const regenerateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // Use a generation counter instead of isCancelledRef to prevent race conditions.
  // When a new effect runs, it increments the counter. The async callback checks
  // if the counter still matches — if it doesn't, a newer effect has started
  // and this result should be discarded.
  const generationRef = useRef(0);

  useEffect(() => {
    // Only regenerate in the download step, when QR is already generated
    if (step !== 'download' || !qrGenerated || !encodedContent) return;

    // Increment generation counter — any in-flight async work from a previous
    // effect will see a stale value and discard its result
    const thisGeneration = ++generationRef.current;

    // Debounce to avoid rapid regeneration while dragging sliders
    if (regenerateTimeoutRef.current) {
      clearTimeout(regenerateTimeoutRef.current);
    }

    regenerateTimeoutRef.current = setTimeout(async () => {
      // Check if a newer effect has started since we were scheduled
      if (generationRef.current !== thisGeneration) return;
      // NOTE: We intentionally do NOT call setQRGenerating(true) here.
      // Live regeneration (settings changes) should update silently —
      // the existing QR stays visible until the new one replaces it.
      // Calling setQRGenerating(true) causes a visible blink/flash
      // where the spinner replaces the image then the image reappears.
      try {
        const result = await generateQR(encodedContent, {
          errorCorrectionLevel,
          width: downloadSize,
          color: { dark: foregroundColor, light: backgroundColor },
        });

        // Check again after async operation — a newer effect may have started
        if (generationRef.current !== thisGeneration) return;

        if (result.success && result.dataUrl && result.svgString) {
          setQRResult({
            dataUrl: result.dataUrl,
            svgString: result.svgString,
            generated: true,
            generationTime: result.generationTime ?? 0,
            version: result.version ?? 1,
            moduleCount: result.moduleCount ?? 0,
            dataLength: result.dataLength ?? 0,
          });
        }
      } catch {
        // Silently fail — keep existing QR visible
      }
    }, 150);

    return () => {
      if (regenerateTimeoutRef.current) {
        clearTimeout(regenerateTimeoutRef.current);
      }
    };
  }, [step, qrGenerated, encodedContent, foregroundColor, backgroundColor, errorCorrectionLevel, downloadSize, setQRResult]);
}

// ─── Main App ────────────────────────────────────────────────────────────────

export function QRForgeApp() {
  const step = useQRStore((s) => s.step);
  useKeyboardShortcuts();
  useSessionPersistence();
  useLiveQRRegeneration();

  // When in choose-type step, render content at natural height so the
  // outer page scroll handles everything. This ensures all categories
  // and type tags are visible without nested scroll containers.
  // For enter-data/download steps, use fixed height with internal scroll.
  const isChoosingType = step === 'choose-type';

  return (
    <QRErrorBoundary>
      <div className={isChoosingType ? 'flex flex-col' : 'flex-1 min-h-0 overflow-hidden flex flex-col'}>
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
        <BottomActionBar />
      </div>
    </QRErrorBoundary>
  );
}

export default QRForgeApp;
