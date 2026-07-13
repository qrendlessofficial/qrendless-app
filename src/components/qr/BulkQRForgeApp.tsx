'use client';

import { useCallback, useEffect, useRef, useState, Component, type ReactNode, type ErrorInfo } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Download,
  Copy,
  AlertTriangle,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { useBulkStore, type BulkRow } from '@/lib/bulk-store';
import { getTypeById } from '@/lib/qr-types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import { get, set, del } from 'idb-keyval';
import { toast } from 'sonner';

import BulkCategoryGrid from '@/components/qr/BulkCategoryGrid';
// ✅ Performance: Lazy-load BulkTypeList — it depends on the 800KB QR_TYPES dictionary.
// Using next/dynamic prevents the heavy array from loading until the user
// actually clicks a category (Step 1 → Step 2 transition).
const BulkTypeList = dynamic(() => import('@/components/qr/BulkTypeList'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/20 border-t-primary" />
      <p className="text-xs text-muted-foreground">Loading types…</p>
    </div>
  ),
});
import BulkDataEntry from '@/components/qr/BulkDataEntry';
import BulkQRPreview from '@/components/qr/BulkQRPreview';
import BulkDownloadPanel from '@/components/qr/BulkDownloadPanel';

// ─── Error Boundary ──────────────────────────────────────────────────────────

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class BulkErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[BulkQR ErrorBoundary]', error, errorInfo);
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
            The bulk QR generator encountered an error. Your data may not be lost — try refreshing or going back.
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
              onClick={() => useBulkStore.getState().resetAll()}
              className="gap-2"
            >
              Start Over
            </Button>
          </div>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <pre className="mt-4 max-w-lg overflow-auto rounded-lg bg-muted p-3 text-xs text-left text-red-600 dark:text-red-400">
              {this.state.error.message}
              {this.state.error.stack}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Hero Header (matches QR Generator style) ────────────────────────────

function BulkHeroHeader() {
  const step = useBulkStore((s) => s.step);
  const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);

  // ── Design JSON load hook ──
  // After applyDesignState restores the design fields, sync selectedTypeId +
  // selectedCategoryId and advance to the bulk-data step so the user sees the
  // data entry view with the restored QR type (instead of staying on the
  // category grid).
  const handleDesignAfterApply = useCallback((_storeState: unknown, parsed: unknown) => {
    const restoredTypeId = (parsed as Record<string, unknown>)?.selectedTypeId;
    if (typeof restoredTypeId === 'number' && restoredTypeId > 0) {
      const typeData = getTypeById(restoredTypeId);
      useBulkStore.setState({
        selectedTypeId: restoredTypeId,
        selectedCategoryId: typeData?.categoryId ?? null,
        step: 'bulk-data',
      });
    }
  }, []);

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
          <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground" />
          <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
            Bulk · Fast · Secure
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-0.5 sm:mb-1">
          Bulk QR Code Generator
        </h1>
        <p className="text-[13px] sm:text-sm text-muted-foreground max-w-md mx-auto">
          Create thousands of QR codes at once. CSV import, print Grid PDFs, and ZIP download.
        </p>
        <div className="flex justify-center mt-2.5 sm:mt-3">
          <UploadJsonButton
            store={useBulkStore}
            onAfterApply={handleDesignAfterApply}
            label="Bulk QR"
            size="sm"
            className="text-[11px] sm:text-xs"
          />
        </div>
      </motion.div>
    </div>
  );
}

// ─── Step Indicator removed — cleaner UI without numbered steps ──────────────

// ─── SEO Content Block removed — now handled by BulkQRLandingPage.tsx ───────

// ─── Content Area ────────────────────────────────────────────────────────────

function BulkStepContent() {
  const step = useBulkStore((s) => s.step);
  const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);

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
                <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 px-3 sm:px-4 py-1.5 sm:py-1.5 text-[11px] sm:text-xs text-primary dark:text-foreground">
                  <Shield className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-primary" />
                  <span>CSV Import · Grid PDFs · ZIP Export · All Free</span>
                </div>
              </motion.div>
            )}
            {selectedCategoryId === null ? (
              <div>
                <BulkCategoryGrid />
              </div>
            ) : (
              <BulkTypeList />
            )}
          </div>
        )}

        {step === 'bulk-data' && (
          <div className="h-full flex flex-col md:flex-row gap-0 md:gap-0">
            <div className="flex-1 min-h-0 md:max-w-[60%] overflow-y-auto scroll-smooth overscroll-contain"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className="mx-auto max-w-4xl px-3 sm:px-6 py-3 sm:py-5">
                <BulkDataEntry />
              </div>
            </div>
            <div className="hidden md:flex md:w-[40%] border-l border-border/40 bg-muted/20 flex-col">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <BulkQRPreview />
              </div>
            </div>
            <div className="md:hidden shrink-0 border-t border-border/40 bg-background/95 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 max-h-[180px] sm:max-h-[160px] overflow-y-auto">
              <BulkQRPreview compact />
            </div>
          </div>
        )}

        {step === 'download' && (
          <div className="h-full flex flex-col md:flex-row">
            <div className="hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
              <BulkQRPreview showcase />
            </div>
            <div className="hidden md:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
              <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 xl:px-12 py-6">
                <BulkDownloadPanel />
              </div>
            </div>
            {/* Mobile: QR stays visible at top, controls scroll below */}
            <div className="flex-1 min-h-0 flex flex-col md:hidden">
              {/* QR area — 40% of viewport (consistent with Single QR) */}
              <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '40vh' }}>
                <BulkQRPreview showcase />
              </div>
              {/* Controls area — scrolls within remaining space */}
              <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
                  <BulkDownloadPanel />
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

function BulkFooter() {
  const step = useBulkStore((s) => s.step);

  // No footer on download step — full-screen premium layout
  if (step === 'download') return null;

  if (step === 'bulk-data') {
    return (
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-1.5 sm:py-2">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-500/70" />
            <p className="text-xs sm:text-xs text-muted-foreground/50">
              🔒 Your data never leaves your device
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-border/40 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2 sm:py-4">
        <div className="flex flex-col items-center gap-1.5 sm:gap-2.5 text-center">
          <Badge
            variant="outline"
            className="h-5 sm:h-6 gap-1 px-2 sm:px-2.5 text-xs sm:text-xs font-medium text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/30 bg-emerald-50/50 dark:bg-emerald-950/20"
          >
            <Shield className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
            Privacy First
          </Badge>
          <p className="text-[11px] sm:text-xs text-muted-foreground/60 leading-relaxed">
            🔒 Zero-knowledge · No server processing · Your data never leaves your device
          </p>
          <p className="text-xs sm:text-xs text-muted-foreground/40">
            QRForge BULK &middot; Free Bulk QR Code Generator &middot; No Watermarks &middot; 100% Browser-Based
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Sticky Bottom Action Bar (Mobile Only) ─────────────────────────────────

function BulkBottomActionBar() {
  const step = useBulkStore((s) => s.step);
  const rows = useBulkStore((s) => s.rows);
  const downloadFormat = useBulkStore((s) => s.downloadFormat);
  // ✅ FIX: Use encodedContent instead of status === 'done' — option changes
  // no longer reset row status, but for robustness, check encodedContent directly.
  const shouldShow = step === 'download' && rows.some((r) => r.encodedContent);
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const handleQuickDownload = useCallback(() => {
    const downloadBtn = document.querySelector('[data-download-btn]') as HTMLButtonElement;
    downloadBtn?.click();
  }, []);

  const handleQuickCopy = useCallback(() => {
    const copyBtn = document.querySelector('[data-copy-btn]') as HTMLButtonElement;
    copyBtn?.click();
  }, []);

  useEffect(() => {
    if (!shouldShow) {
      requestAnimationFrame(() => setVisible(false));
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      return;
    }

    const timer = setTimeout(() => {
      const downloadBtn = document.querySelector('[data-download-section]');
      if (!downloadBtn) {
        requestAnimationFrame(() => setVisible(true));
        return;
      }

      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          requestAnimationFrame(() => setVisible(!entry.isIntersecting));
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
  }, [shouldShow]);

  if (!shouldShow || !visible) return null;

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/40 bg-background/95 backdrop-blur-lg pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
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

function useBulkKeyboardShortcuts() {
  const step = useBulkStore((s) => s.step);
  const goBack = useBulkStore((s) => s.goBack);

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

      if (e.ctrlKey && e.key === 's' && step === 'download') {
        e.preventDefault();
        const downloadBtn = document.querySelector('[data-download-btn]') as HTMLButtonElement;
        downloadBtn?.click();
      }

      if (e.ctrlKey && e.key === 'c' && step === 'download') {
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
  }, [step, goBack]);
}

// ─── Session Persistence (Auto-save to IndexedDB — Enterprise Grade) ──────────

const IDB_KEY = 'qrforge-bulk-session';

function useSessionPersistence() {
  const hasRestored = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>('');

  // SAVE to IndexedDB (debounced 2 seconds) — unlimited storage, survives tab close
  useEffect(() => {
    // 🔴 FIX L1: Raised from 500 → 2000 rows. Previously a user with 3,000 rows would
    // refresh and get back only 500 rows with a toast saying "500 rows recovered" —
    // giving no indication that 2,500 rows were lost. Now we save up to 2,000 rows
    // and always show an explicit truncation toast when rows are dropped.
    const MAX_SAVED_ROWS = 2000;
    let hasWarnedLargeBatch = false;

    const unsub = useBulkStore.subscribe((state) => {
      // Skip saving during generation (rows are rapidly changing)
      if (state.isGenerating) return;

      // Debounce: clear any pending save and schedule a new one
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(async () => {
        try {
          // 🔴 FIX L1: Always save up to MAX_SAVED_ROWS (2000) regardless of total count.
          // Removed the old `> 1000 ? slice(500) : slice(5000)` branch that silently capped at 500.
          const rowsToSave = state.rows.slice(0, MAX_SAVED_ROWS).map((r: { id: string; data: Record<string, string>; encodedContent: string; status: BulkRow['status']; _filename?: string }) => ({
            id: r.id,
            data: r.data,
            encodedContent: r.encodedContent,
            // ✅ Keep 'done' status if encodedContent exists — prevents re-encoding on restore
            status: (r.status === 'done' && r.encodedContent) ? 'done' as const : 'pending' as const,
            _filename: r._filename,
          }));

          // 🔴 FIX L1: Always warn when truncating — explicit toast naming the exact numbers.
          if (state.rows.length > MAX_SAVED_ROWS && !hasWarnedLargeBatch) {
            hasWarnedLargeBatch = true;
            toast.warning('Session save truncated', {
              description: `Saved first ${MAX_SAVED_ROWS.toLocaleString()} of ${state.rows.length.toLocaleString()} rows — download your work before closing.`,
              duration: 6000,
            });
          }

          const toSave = {
            selectedTypeId: state.selectedTypeId,
            selectedCategoryId: state.selectedCategoryId,
            step: state.step,
            rows: rowsToSave,
            totalRows: state.rows.length,
            downloadFormat: state.downloadFormat,
            downloadSize: state.downloadSize,
            errorCorrectionLevel: state.errorCorrectionLevel,
            filename: state.filename,
            includeDate: state.includeDate,
            foregroundColor: state.foregroundColor,
            backgroundColor: state.backgroundColor,
            pdfLayout: state.pdfLayout,
            pdfGridSize: state.pdfGridSize,
            qrMargin: state.qrMargin,
            // 🔴 FIX: Save rowTypes to IDB so Mixed Mode type overrides survive restore.
            // Without this, rowTypes was never persisted, so after a page refresh,
            // all rows reverted to the global type regardless of per-row overrides.
            rowTypes: state.rowTypes,
            mixedMode: state.mixedMode,
            // 🟢 NEW: Save filenameTemplate so Smart Filename Templates survive restore
            filenameTemplate: state.filenameTemplate,
          };

          const json = JSON.stringify(toSave);
          // Skip if nothing changed since last save
          if (json === lastSavedRef.current) return;
          lastSavedRef.current = json;

          await set(IDB_KEY, toSave);
        } catch (e) {
          console.error('[BulkQR] Failed to save session to IndexedDB:', e);
          // 🔴 FIX L3: Add a recovery action button to the quota-exceeded toast.
          // Previously the user saw a warning but had no way to clear old session data,
          // reduce saved rows, or retry. Now they can clear the saved session directly.
          toast.warning('Session could not be saved — storage quota exceeded', {
            description: 'Your work is safe in this tab, but won\'t persist if you close it.',
            duration: 8000,
            action: {
              label: 'Clear saved session',
              onClick: () => {
                del(IDB_KEY).then(() => {
                  toast.success('Saved session cleared', {
                    description: 'Next change will retry the auto-save automatically.',
                    duration: 4000,
                  });
                }).catch(() => {
                  toast.error('Could not clear saved session');
                });
              },
            },
          });
        }
      }, 2000);
    });

    return () => {
      unsub();
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // RESTORE from IndexedDB on mount
  useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;

    (async () => {
      try {
        const data: any = await get(IDB_KEY);
        if (!data || !data.selectedTypeId) return;

        const store = useBulkStore.getState();
        // Only restore if we're still at initial state
        if (store.step === 'choose-type' && store.selectedTypeId === null) {
          store.setSelectedCategory(data.selectedCategoryId);
          store.setSelectedType(data.selectedTypeId);
          store.setStep(data.step || 'bulk-data');
          store.setDownloadFormat(data.downloadFormat || 'png');
          store.setDownloadSize(data.downloadSize || 512);
          store.setErrorCorrectionLevel(data.errorCorrectionLevel || 'M');
          store.setFilename(data.filename || 'qrforge-bulk');
          store.setIncludeDate(data.includeDate || false);
          store.setForegroundColor(data.foregroundColor || '#000000');
          store.setBackgroundColor(data.backgroundColor || '#ffffff');
          store.setPdfLayout(data.pdfLayout || 'single');
          store.setPdfGridSize(data.pdfGridSize || 3);
          store.setQrMargin(data.qrMargin ?? 4);
          // 🔴 FIX: Restore mixedMode so Mixed QR type toggles survive page refresh
          if (data.mixedMode) store.setMixedMode(data.mixedMode);
          // 🟢 NEW: Restore filenameTemplate so Smart Filename Templates survive page refresh
          if (data.filenameTemplate) store.setFilenameTemplate(data.filenameTemplate);

          // Restore rows with preserved 'done' status and encodedContent
          // ✅ SESSION RESTORE FIX: Previously, addMultipleRowsWithDifferentData() stripped both
          // status and encodedContent, forcing all rows to re-encode even if already done.
          // Now we directly create rows with the correct status so 'done' rows survive page refresh.
          //
          // 🔴 FIX: IDB Row ID Trap — Previously generated BRAND NEW IDs on restore, which broke
          // rowTypes (Mixed Mode). If row "row-abc-123" had type "WiFi" (rowTypes: {"row-abc-123": 16}),
          // after restore with a new ID "row-xyz-789", the rowTypes mapping still pointed to the old ID,
          // silently losing the custom type override.
          // FIX: Keep original IDs but add a tab-session prefix to prevent collisions across tabs.
          if (data.rows && Array.isArray(data.rows)) {
            const tabPrefix = `t${Date.now().toString(36)}-`;
            const restoredRows: BulkRow[] = data.rows.map((r: any) => ({
              ...r,
              id: tabPrefix + r.id, // Prefix original ID with tab session to prevent multi-tab collisions
              data: r.data || {},
              encodedContent: r.encodedContent || '',
              dataUrl: null, // Never persist dataUrl — too large for IndexedDB
              // ✅ Keep 'done' status if encodedContent exists — prevents unnecessary re-encoding
              status: (r.status === 'done' && r.encodedContent)
                ? 'done' as const
                : 'pending' as const,
              _filename: r._filename,
              _typeId: r._typeId,
            }));

            // Also update rowTypes keys to match the new prefixed IDs
            const updatedRowTypes: Record<string, number> = {};
            if (data.rowTypes && typeof data.rowTypes === 'object') {
              for (const [oldId, typeId] of Object.entries(data.rowTypes as Record<string, number>)) {
                updatedRowTypes[tabPrefix + oldId] = typeId;
              }
            }

            useBulkStore.setState({
              rows: restoredRows,
              ...(Object.keys(updatedRowTypes).length > 0 ? { rowTypes: updatedRowTypes } : {}),
            });
          }

          toast.success('Previous session restored!', {
            description: `${data.rows?.length ?? 0} rows recovered`,
            duration: 3000,
          });
        }
      } catch {
        // Invalid data — ignore silently
      }
    })();
  }, []);
}

// ─── Main Bulk App ────────────────────────────────────────────────────────

export function BulkQRForgeApp() {
  const step = useBulkStore((s) => s.step);
  const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);
  useBulkKeyboardShortcuts();
  useSessionPersistence();

  // When on the landing page (choose-type with no category selected),
  // render without overflow constraints so the parent scroll container
  // can scroll through the category grid AND the SEO content below.
  // When in data/download steps, use fixed-height layout with own scroll.
  const isLanding = step === 'choose-type' && selectedCategoryId === null;

  return (
    <BulkErrorBoundary>
      <div className={isLanding ? 'flex flex-col' : 'flex-1 min-h-0 overflow-hidden flex flex-col'}>
        <BulkHeroHeader />

        {step === 'choose-type' && (
          isLanding ? (
            <>
              <BulkStepContent />
              {/* Footer removed on landing — BulkQRLandingPage has SEO content + CTA footer */}
            </>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <BulkStepContent />
              <BulkFooter />
            </div>
          )
        )}
        {step !== 'choose-type' && (
          <>
            <BulkStepContent />
            <BulkFooter />
          </>
        )}
        <AnimatePresence>
          <BulkBottomActionBar />
        </AnimatePresence>
      </div>
    </BulkErrorBoundary>
  );
}

export default BulkQRForgeApp;
