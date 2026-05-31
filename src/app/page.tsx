'use client';

import { useEffect, useMemo, useRef, useState, Component, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { ThemeProvider } from 'next-themes';
import { useModeStore } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { CATEGORIES } from '@/lib/qr-types';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import { BulkQRForgeApp } from '@/components/qr/BulkQRForgeApp';
import { CustomizeQRApp } from '@/components/qr/CustomizeQRApp';
import { ScannerApp } from '@/components/qr/ScannerApp';
import { RenamerApp } from '@/components/qr/RenamerApp';
import { DecoderApp } from '@/components/qr/DecoderApp';
import { QualityConverterApp } from '@/components/qr/QualityConverterApp';
import QRHistoryPanel from '@/components/qr/QRHistoryPanel';
import {
  QrCode,
  Sun,
  Moon,
  Monitor,
  Shield,
  Check,
  RotateCcw,
  Trash2,
  Layers,
  Palette,
  AlertTriangle,
  ScanLine,
  Pencil,
  Code2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { motion } from 'framer-motion';

// ─── useHasMounted hook ────────────────────────────────────────────────────

function useHasMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(() => {
      setMounted(true);
    });
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return mounted;
}

// ─── Theme Toggle ──────────────────────────────────────────────────────────

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
        <Sun className="h-4 w-4" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Toggle theme
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={() => setTheme('light')} className="gap-2">
          <Sun className="h-4 w-4" />
          Light
          {theme === 'light' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="gap-2">
          <Moon className="h-4 w-4" />
          Dark
          {theme === 'dark' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="gap-2">
          <Monitor className="h-4 w-4" />
          System
          {theme === 'system' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Shared Unified Header ──────────────────────────────────────────────────

function SharedAppHeader() {
  const { mode, setMode } = useModeStore();
  const singleStep = useQRStore((s) => s.step);
  const singleCategoryId = useQRStore((s) => s.selectedCategoryId);
  const singleResetAll = useQRStore((s) => s.resetAll);
  const bulkStep = useBulkStore((s) => s.step);
  const bulkCategoryId = useBulkStore((s) => s.selectedCategoryId);
  const bulkResetAll = useBulkStore((s) => s.resetAll);
  const customStep = useCustomizeStore((s) => s.step);
  const customCategoryId = useCustomizeStore((s) => s.selectedCategoryId);
  const customResetAll = useCustomizeStore((s) => s.resetAll);

  const step = mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter' ? 'choose-type' : mode === 'single' ? singleStep : mode === 'bulk' ? bulkStep : customStep;
  const selectedCategoryId = mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter' ? null : mode === 'single' ? singleCategoryId : mode === 'bulk' ? bulkCategoryId : customCategoryId;
  const resetAll = mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter' ? () => setMode('single') : mode === 'single' ? singleResetAll : mode === 'bulk' ? bulkResetAll : customResetAll;

  const selectedCategory = useMemo(() => {
    if (!selectedCategoryId) return null;
    return CATEGORIES.find((c) => c.id === selectedCategoryId);
  }, [selectedCategoryId]);

  // Reset button
  const [showConfirm, setShowConfirm] = useState(false);
  const isHidden = step === 'choose-type' && selectedCategoryId === null;

  const handleReset = () => {
    resetAll();
    setShowConfirm(false);
  };

  // Helper to check if current mode is a tool mode
  const isToolMode = mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter';

  return (
    <header className="shrink-0 w-full bg-background border-b border-border/30">
      {/* Row 1: Brand + Right controls */}
      <div className="mx-auto flex h-11 sm:h-14 max-w-7xl items-center px-2 sm:px-5 gap-1 sm:gap-2">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            if (isToolMode) {
              setMode('single');
            } else {
              resetAll();
            }
          }}
          className="flex items-center gap-1 sm:gap-2 shrink-0 rounded-lg px-1 py-1 hover:bg-accent/50 active:scale-95 transition-all min-h-[36px] sm:min-h-[40px]"
          aria-label="Go to home"
        >
          <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-gradient-to-br from-indigo-600 to-indigo-700 shrink-0">
            <QrCode className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
          </div>
          <span className="text-[11px] sm:text-sm font-bold tracking-tight text-foreground">
            QRForge <span className="text-[7px] sm:text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">PRO</span>
          </span>
        </button>

        {/* Category breadcrumb (step 1 only) */}
        {step === 'choose-type' && selectedCategory && (
          <div className="hidden sm:flex items-center gap-1.5 min-w-0 ml-1 pl-2 border-l border-border/40">
            <span className="text-lg shrink-0">{selectedCategory.icon}</span>
            <span className="text-sm font-semibold text-foreground truncate">
              {selectedCategory.name}
            </span>
            <Badge variant="secondary" className="tabular-nums text-[10px] shrink-0 px-1.5 py-0">
              {selectedCategory.typeCount}
            </Badge>
          </div>
        )}

        {/* Tool mode badges - hidden on mobile, shown on sm+ */}
        {mode === 'scanner' && (
          <Badge className="hidden sm:flex bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-0 gap-1 text-[10px]">
            <Shield className="h-3 w-3" /> Secure Scanner
          </Badge>
        )}
        {mode === 'renamer' && (
          <Badge className="hidden sm:flex bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-0 gap-1 text-[10px]">
            <Pencil className="h-3 w-3" /> QR Renamer
          </Badge>
        )}
        {mode === 'decoder' && (
          <Badge className="hidden sm:flex bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 border-0 gap-1 text-[10px]">
            <Code2 className="h-3 w-3" /> QR → Code
          </Badge>
        )}
        {mode === 'converter' && (
          <Badge className="hidden sm:flex bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-0 gap-1 text-[10px]">
            <Sparkles className="h-3 w-3" /> Quality Enhancer
          </Badge>
        )}

        <div className="flex-1" />

        {/* Right section */}
        <div className="flex items-center gap-0.5 shrink-0">
          {!isHidden && !isToolMode && !showConfirm && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowConfirm(true)}
                    className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="sr-only">Reset all</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Reset all
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {!isHidden && !isToolMode && showConfirm && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1"
            >
              <Button variant="destructive" size="sm" onClick={handleReset} className="h-7 text-[10px] sm:text-xs px-2 sm:px-2.5">
                <Trash2 className="h-3 w-3 mr-0.5" /> Yes
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowConfirm(false)} className="h-7 text-[10px] sm:text-xs px-2 sm:px-2.5">
                No
              </Button>
            </motion.div>
          )}
          {!isToolMode && <QRHistoryPanel />}
          <ThemeToggle />
        </div>
      </div>

      {/* Row 2: Scrollable Mode Tabs */}
      <div className="mx-auto max-w-7xl px-2 sm:px-5 pb-1 sm:pb-1.5">
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/60 border border-border/40 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setMode('single')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'single'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <QrCode className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>QR</span>
          </button>
          <button
            onClick={() => setMode('customize')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'customize'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Palette className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="hidden xs:inline sm:inline">Custom</span>
          </button>
          <button
            onClick={() => setMode('bulk')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'bulk'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Bulk</span>
          </button>
          <button
            onClick={() => setMode('scanner')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'scanner'
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ScanLine className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Scan</span>
          </button>
          <button
            onClick={() => setMode('renamer')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'renamer'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Pencil className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Rename</span>
          </button>
          <button
            onClick={() => setMode('decoder')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'decoder'
                ? 'bg-violet-500 text-white shadow-md shadow-violet-500/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Code2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Code</span>
          </button>
          <button
            onClick={() => setMode('converter')}
            className={`relative flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              mode === 'converter'
                ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>Enhance</span>
          </button>
        </div>
      </div>
    </header>
  );
}

// ─── Page Error Boundary ──────────────────────────────────────────────────

interface PageErrorBoundaryState {
  hasError: boolean;
}

class PageErrorBoundary extends Component<{ children: ReactNode }, PageErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground gap-4 p-6">
          <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="text-sm text-muted-foreground max-w-md text-center">
            The application encountered an unexpected error. Try refreshing the page.
          </p>
          <Button onClick={() => { this.setState({ hasError: false }); useQRStore.getState().resetAll(); }} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Start Over
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <PageErrorBoundary>
        <div className="h-screen overflow-hidden flex flex-col bg-background text-foreground">
          <SharedAppHeader />
          <AppRouter />
        </div>
      </PageErrorBoundary>
    </ThemeProvider>
  );
}

function AppRouter() {
  const mode = useModeStore((s) => s.mode);

  if (mode === 'scanner') {
    return <ScannerApp />;
  }

  if (mode === 'renamer') {
    return <RenamerApp />;
  }

  if (mode === 'decoder') {
    return <DecoderApp />;
  }

  if (mode === 'converter') {
    return <QualityConverterApp />;
  }

  if (mode === 'bulk') {
    return <BulkQRForgeApp />;
  }

  if (mode === 'customize') {
    return <CustomizeQRApp />;
  }

  return <QRForgeApp />;
}
