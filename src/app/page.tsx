'use client';

import { useEffect, useMemo, useRef, useState, useCallback, Component, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { ThemeProvider } from 'next-themes';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { CATEGORIES } from '@/lib/qr-types';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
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
  Menu,
  Loader2,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Haptic Feedback ──────────────────────────────────────────────────────

function haptic(ms: number = 10) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

// ─── Dynamic Imports (non-Single mode components) ──────────────────────────

const BulkQRForgeApp = dynamic(
  () => import('@/components/qr/BulkQRForgeApp').then((m) => m.BulkQRForgeApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-sky-500 dark:text-sky-400" />
      </div>
    ),
    ssr: false,
  }
);

const CustomizeQRApp = dynamic(
  () => import('@/components/qr/CustomizeQRApp').then((m) => m.CustomizeQRApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500 dark:text-emerald-400" />
      </div>
    ),
    ssr: false,
  }
);

const ScannerApp = dynamic(
  () => import('@/components/qr/ScannerApp').then((m) => m.ScannerApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500 dark:text-emerald-400" />
      </div>
    ),
    ssr: false,
  }
);

const RenamerApp = dynamic(
  () => import('@/components/qr/RenamerApp').then((m) => m.RenamerApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-rose-500 dark:text-rose-400" />
      </div>
    ),
    ssr: false,
  }
);

const DecoderApp = dynamic(
  () => import('@/components/qr/DecoderApp').then((m) => m.DecoderApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-500 dark:text-violet-400" />
      </div>
    ),
    ssr: false,
  }
);

const QualityConverterApp = dynamic(
  () => import('@/components/qr/QualityConverterApp').then((m) => m.QualityConverterApp),
  {
    loading: () => (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500 dark:text-amber-400" />
      </div>
    ),
    ssr: false,
  }
);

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
                className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-90 transition-transform"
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

// ─── Nav Items Configuration ──────────────────────────────────────────────────

interface NavItem {
  mode: AppMode;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
  colorClass: string;
  activeColorClass: string;
  description: string;
  mobile?: boolean; // whether to show in mobile inline nav tabs (false = drawer-only on mobile)
}

const NAV_ITEMS: NavItem[] = [
  {
    mode: 'single',
    label: 'QR Generator',
    shortLabel: 'QR',
    icon: QrCode,
    colorClass: 'text-foreground',
    activeColorClass: 'bg-foreground/10 text-foreground',
    description: 'Create single QR codes from 1469+ types',
    mobile: true,
  },
  {
    mode: 'customize',
    label: 'Customize',
    shortLabel: 'Custom',
    icon: Palette,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    activeColorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    description: 'Design with colors, shapes, logos & frames',
    mobile: true,
  },
  {
    mode: 'bulk',
    label: 'Bulk QR',
    shortLabel: 'Bulk',
    icon: Layers,
    colorClass: 'text-sky-600 dark:text-sky-400',
    activeColorClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    description: 'Generate hundreds of QR codes at once',
    mobile: true,
  },
  {
    mode: 'scanner',
    label: 'Scanner',
    shortLabel: 'Scan',
    icon: ScanLine,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    activeColorClass: 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20',
    description: 'Scan & decode QR codes from camera or image',
    mobile: false,
  },
  {
    mode: 'renamer',
    label: 'Renamer',
    shortLabel: 'Rename',
    icon: Pencil,
    colorClass: 'text-rose-600 dark:text-rose-400',
    activeColorClass: 'bg-rose-500 text-white shadow-md shadow-rose-500/20',
    description: 'Batch rename QR code files',
    mobile: false,
  },
  {
    mode: 'decoder',
    label: 'Decoder',
    shortLabel: 'Code',
    icon: Code2,
    colorClass: 'text-violet-600 dark:text-violet-400',
    activeColorClass: 'bg-violet-500 text-white shadow-md shadow-violet-500/20',
    description: 'Decode QR codes to raw data & code',
    mobile: false,
  },
  {
    mode: 'converter',
    label: 'Enhancer',
    shortLabel: 'Enhance',
    icon: Sparkles,
    colorClass: 'text-amber-600 dark:text-amber-400',
    activeColorClass: 'bg-amber-500 text-white shadow-md shadow-amber-500/20',
    description: 'Fix blurry QR codes, upscale to 4K resolution',
    mobile: false,
  },
];

// ─── Mobile Navigation Drawer ──────────────────────────────────────────────────

function MobileNavDrawer({
  open,
  onClose,
  activeMode,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  activeMode: AppMode;
  onNavigate: (mode: AppMode) => void;
}) {
  const handleNavigate = useCallback(
    (mode: AppMode) => {
      haptic(3);
      onNavigate(mode);
      onClose();
    },
    [onNavigate, onClose]
  );

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-[300px] sm:w-[340px] p-0">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border/40">
          <SheetTitle className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-700 shrink-0">
              <QrCode className="h-4 w-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight">
                QRForge{' '}
                <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  PRO
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground font-normal">
                All-in-One QR Toolkit
              </span>
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Navigation menu for QRForge PRO tools
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col py-2 px-3 gap-0.5 overflow-y-auto flex-1">
          {/* Primary tools */}
          {NAV_ITEMS.filter((item) => item.mobile !== false).map((item) => {
            const isActive = activeMode === item.mode;
            const Icon = item.icon;

            return (
              <button
                key={item.mode}
                onClick={() => handleNavigate(item.mode)}
                style={{ touchAction: 'manipulation' }}
                className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all active:scale-[0.98] ${
                  isActive
                    ? item.activeColorClass
                    : 'hover:bg-accent/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 transition-colors ${
                    isActive
                      ? item.mode === 'customize'
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : item.mode === 'bulk'
                        ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                        : 'bg-foreground/10 text-foreground'
                      : 'bg-muted/60 group-hover:bg-accent'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{item.label}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0 opacity-60" />
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground leading-snug line-clamp-1">
                    {item.description}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Separator */}
          <div className="my-1.5 mx-3 border-t border-border/40" />

          {/* Tools section label */}
          <div className="px-3 pt-1 pb-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              Tools
            </span>
          </div>

          {/* Secondary tools */}
          {NAV_ITEMS.filter((item) => item.mobile === false).map((item) => {
            const isActive = activeMode === item.mode;
            const Icon = item.icon;

            return (
              <button
                key={item.mode}
                onClick={() => handleNavigate(item.mode)}
                style={{ touchAction: 'manipulation' }}
                className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-all active:scale-[0.98] ${
                  isActive
                    ? item.activeColorClass
                    : 'hover:bg-accent/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 transition-colors ${
                    isActive
                      ? item.mode === 'scanner'
                        ? 'bg-emerald-500 text-white'
                        : item.mode === 'renamer'
                        ? 'bg-rose-500 text-white'
                        : item.mode === 'decoder'
                        ? 'bg-violet-500 text-white'
                        : item.mode === 'converter'
                        ? 'bg-amber-500 text-white'
                        : 'bg-muted/60 group-hover:bg-accent'
                      : 'bg-muted/60 group-hover:bg-accent'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{item.label}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0 opacity-60" />
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground leading-snug line-clamp-1">
                    {item.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer in drawer */}
        <div className="mt-auto px-5 py-4 border-t border-border/40" aria-label="Security notice">
          <div className="flex items-center justify-center gap-1.5">
            <Shield className="h-3 w-3 text-emerald-500/70" />
            <p className="text-[10px] text-muted-foreground/50">
              100% Browser-Based · Zero Server Data
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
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

  const step =
    mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter'
      ? 'choose-type'
      : mode === 'single'
      ? singleStep
      : mode === 'bulk'
      ? bulkStep
      : customStep;
  const selectedCategoryId =
    mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter'
      ? null
      : mode === 'single'
      ? singleCategoryId
      : mode === 'bulk'
      ? bulkCategoryId
      : customCategoryId;
  const resetAll = useMemo(() => {
    if (mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter') {
      return () => setMode('single');
    }
    if (mode === 'single') return singleResetAll;
    if (mode === 'bulk') return bulkResetAll;
    return customResetAll;
  }, [mode, setMode, singleResetAll, bulkResetAll, customResetAll]);

  const selectedCategory = useMemo(() => {
    if (!selectedCategoryId) return null;
    return CATEGORIES.find((c) => c.id === selectedCategoryId);
  }, [selectedCategoryId]);

  // Reset button
  const [showConfirm, setShowConfirm] = useState(false);
  const isHidden = step === 'choose-type' && selectedCategoryId === null;

  const handleReset = useCallback(() => {
    resetAll();
    setShowConfirm(false);
  }, [resetAll]);

  // Helper to check if current mode is a tool mode
  const isToolMode =
    mode === 'scanner' || mode === 'renamer' || mode === 'decoder' || mode === 'converter';

  // Mobile drawer
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header className="shrink-0 w-full bg-background/95 backdrop-blur-md border-b border-border/40 supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-12 sm:h-14 max-w-7xl items-center px-2 sm:px-4 gap-1 sm:gap-2">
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
          className="flex items-center gap-1 sm:gap-2 shrink-0 rounded-lg px-1 sm:px-2 py-1 hover:bg-accent/50 active:scale-95 transition-all min-h-[36px] sm:min-h-[38px]"
          aria-label="Go to home"
        >
          <div className="flex h-6 w-6 sm:h-7.5 sm:w-7.5 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-700 shrink-0 shadow-sm shadow-indigo-600/20">
            <QrCode className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
          </div>
          <span className="hidden sm:inline text-xs sm:text-sm font-bold tracking-tight text-foreground">
            QRForge{' '}
            <span className="text-[7px] sm:text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              PRO
            </span>
          </span>
        </button>

        {/* Mobile: Inline nav tabs (primary tools only — secondary tools in drawer) */}
        <div className="flex lg:hidden items-center gap-1 overflow-x-auto scrollbar-none flex-1 min-w-0">
          {NAV_ITEMS.filter((item) => item.mobile !== false).map((item) => {
            const isActive = mode === item.mode;
            const Icon = item.icon;

            return (
              <button
                key={item.mode}
                onClick={() => {
                  haptic(3);
                  setMode(item.mode);
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-all whitespace-nowrap shrink-0 active:scale-95 ${
                  isActive
                    ? item.activeColorClass
                    : 'text-muted-foreground/70 hover:text-muted-foreground'
                }`}
                aria-label={item.label}
              >
                <Icon className="h-3 w-3" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          {/* Show active secondary tool badge on mobile */}
          {isToolMode && (() => {
            const activeItem = NAV_ITEMS.find((i) => i.mode === mode);
            if (!activeItem) return null;
            const Icon = activeItem.icon;
            return (
              <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium whitespace-nowrap shrink-0 ${activeItem.activeColorClass}`}>
                <Icon className="h-2.5 w-2.5" />
                <span>{activeItem.shortLabel}</span>
              </div>
            );
          })()}
        </div>

        {/* Category breadcrumb (step 1 only) - shown on desktop between brand and nav */}
        {step === 'choose-type' && selectedCategory && (
          <div className="hidden lg:flex items-center gap-1.5 min-w-0 ml-1 pl-3 border-l border-border/40">
            <span className="text-lg shrink-0">{selectedCategory.icon}</span>
            <span className="text-sm font-semibold text-foreground truncate">
              {selectedCategory.name}
            </span>
            <Badge
              variant="secondary"
              className="tabular-nums text-[10px] shrink-0 px-1.5 py-0"
            >
              {selectedCategory.typeCount}
            </Badge>
          </div>
        )}

        {/* Tool mode badges - desktop only */}
        {mode === 'scanner' && (
          <Badge className="hidden lg:flex bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-0 gap-1 text-[10px]">
            <Shield className="h-3 w-3" /> Secure Scanner
          </Badge>
        )}
        {mode === 'renamer' && (
          <Badge className="hidden lg:flex bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-0 gap-1 text-[10px]">
            <Pencil className="h-3 w-3" /> QR Renamer
          </Badge>
        )}
        {mode === 'decoder' && (
          <Badge className="hidden lg:flex bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300 border-0 gap-1 text-[10px]">
            <Code2 className="h-3 w-3" /> QR → Code
          </Badge>
        )}
        {mode === 'converter' && (
          <Badge className="hidden lg:flex bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-0 gap-1 text-[10px]">
            <Sparkles className="h-3 w-3" /> QR Code Enhancer
          </Badge>
        )}

        <div className="hidden lg:flex flex-1" />

        {/* Desktop: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = mode === item.mode;
            const Icon = item.icon;

            return (
              <TooltipProvider key={item.mode}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => {
                        haptic(3);
                        setMode(item.mode);
                      }}
                      className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                        isActive
                          ? item.activeColorClass
                          : 'text-muted-foreground hover:text-foreground hover:bg-accent/60'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.shortLabel}</span>
                      {isActive && (
                        <motion.div
                          layoutId="nav-active-indicator"
                          className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-current opacity-40"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    {item.description}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </nav>

        {/* Separator before right actions - desktop only */}
        <div className="hidden lg:block h-5 w-px bg-border/40 mx-1" />

        {/* Right section - always visible, compact on mobile */}
        <div className="flex items-center gap-0.5 shrink-0">
          {!isHidden && !isToolMode && !showConfirm && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowConfirm(true)}
                    className="hidden sm:flex h-8 w-8 sm:h-9 sm:w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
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
              <Button
                variant="destructive"
                size="sm"
                onClick={handleReset}
                className="h-7 text-[10px] sm:text-xs px-2 sm:px-2.5"
              >
                <Trash2 className="h-3 w-3 mr-0.5" /> Yes
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowConfirm(false)}
                className="h-7 text-[10px] sm:text-xs px-2 sm:px-2.5"
              >
                No
              </Button>
            </motion.div>
          )}
          {!isToolMode && <div className="hidden sm:block"><QRHistoryPanel /></div>}
          <ThemeToggle />
          {/* Mobile: Hamburger Menu Button — right side */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
            onClick={() => {
              haptic(3);
              setDrawerOpen(true);
            }}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeMode={mode}
        onNavigate={setMode}
      />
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
          <Button
            onClick={() => {
              this.setState({ hasError: false });
              // Reset ALL stores so recovery works regardless of which mode errored
              useQRStore.getState().resetAll();
              useBulkStore.getState().resetAll();
              useCustomizeStore.getState().resetAll();
              useModeStore.getState().setMode('single');
            }}
            className="gap-2"
          >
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
          <main id="main-content" className="flex-1 min-h-0 flex flex-col">
            <AppRouter />
          </main>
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
