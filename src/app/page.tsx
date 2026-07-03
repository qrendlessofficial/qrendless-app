'use client';

import { ThemeProvider, useTheme } from 'next-themes';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { Button } from '@/components/ui/button';
import {
  QrCode,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  Code2,
  Lock,
  Sun,
  Moon,
  Monitor,
  Check,
  Home as HomeIcon,
  Zap,
  Shield,
  Menu,
  Bookmark,
  History as HistoryIcon,
  Share2,
  ChevronDown,
  LayoutGrid,
} from 'lucide-react';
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
import { useState, useCallback, useEffect } from 'react';

// ─── Direct imports for reliability ─────────────────────────────────────────

import PremiumHomePage from '@/components/qr/PremiumHomePage';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import { BulkQRForgeApp } from '@/components/qr/BulkQRForgeApp';
import BulkQRLandingPage from '@/components/qr/BulkQRLandingPage';
import CustomizeLandingPage from '@/components/qr/CustomizeLandingPage';
import ScannerLandingPage from '@/components/qr/ScannerLandingPage';
import QRGeneratorLandingPage from '@/components/qr/QRGeneratorLandingPage';
import EnhancerLandingPage from '@/components/qr/EnhancerLandingPage';
import DecoderLandingPage from '@/components/qr/DecoderLandingPage';
import QRProtectApp from '@/components/qr-protect/QRProtectApp';
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { useConverterStore } from '@/lib/converter-store';
import { useScannerStore } from '@/lib/scanner-store';
import { useDecoderStore } from '@/lib/decoder-store';
import { useProtectStore } from '@/lib/qr-protect-store';
import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';
import { ToolPersistenceUI } from '@/components/shared/ToolPersistenceUI';
import { GlobalPersistenceUI } from '@/components/shared/GlobalPersistenceUI';
import type { AutoSaveStoreApi } from '@/lib/auto-save';

// ─── Tool Meta ────────────────────────────────────────────────────────────────

const TOOL_META: Record<AppMode, { label: string; icon: React.ElementType; color: string; gradient: string }> = {
  home: { label: 'Home', icon: HomeIcon, color: 'text-foreground', gradient: '' },
  single: { label: 'QR Generator', icon: QrCode, color: 'text-rose-500', gradient: 'from-rose-500 to-pink-600' },
  bulk: { label: 'Bulk QR', icon: Layers, color: 'text-indigo-500', gradient: 'from-indigo-500 to-indigo-600' },
  customize: { label: 'Customize', icon: Palette, color: 'text-emerald-500', gradient: 'from-emerald-500 to-teal-600' },
  scanner: { label: 'Scanner', icon: ScanLine, color: 'text-primary', gradient: 'from-primary to-primary/80' },
  converter: { label: 'Enhancer', icon: Sparkles, color: 'text-indigo-500', gradient: 'from-indigo-500 to-violet-600' },
  decoder: { label: 'Decoder', icon: Code2, color: 'text-primary', gradient: 'from-primary to-primary/80' },
  protect: { label: 'Password Protect', icon: Lock, color: 'text-rose-500', gradient: 'from-rose-500 to-pink-600' },
  renamer: { label: 'Renamer', icon: QrCode, color: 'text-muted-foreground', gradient: '' },
};

// ─── Theme Toggle ─────────────────────────────────────────────────────────────

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent">
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={() => setTheme('light')} className="gap-2">
          <Sun className="h-4 w-4" /> Light {theme === 'light' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="gap-2">
          <Moon className="h-4 w-4" /> Dark {theme === 'dark' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="gap-2">
          <Monitor className="h-4 w-4" /> System {theme === 'system' && <Check className="ml-auto h-3 w-3" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Tool nav items (the 7 actual tools) ──────────────────────────────────────

const TOOL_NAV_ITEMS: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'protect'];

// 3 most-used tools shown directly in the header for quick access.
// All 7 tools live in the "Tools" dropdown next to them.
const QUICK_TOOLS: AppMode[] = ['single', 'customize', 'bulk'];
const MORE_TOOLS: AppMode[] = TOOL_NAV_ITEMS.filter((t) => !QUICK_TOOLS.includes(t));

// ─── App Header (always visible) ──────────────────────────────────────────────

function AppHeader() {
  const mode = useModeStore((s) => s.mode);
  const setMode = useModeStore((s) => s.setMode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = mode === 'home';

  // ── Global persistence buttons (My Designs / History / Share) ──
  // These dispatch window CustomEvents that <GlobalPersistenceUI> (mounted
  // once at the page root) listens for. This is the ONLY place these labels
  // appear — all tool download pages have been cleaned of them.
  const handleOpenMyDesigns = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  }, []);
  const handleOpenHistory = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  }, []);
  const handleOpenShare = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_SHARE'));
  }, []);

  const handleNavClick = useCallback((toolMode: AppMode) => {
    setMode(toolMode);
    setMobileMenuOpen(false);
    // When navigating to QR Generator, ensure the category grid is shown
    // (not the PremiumHomePage which is the same as home mode)
    if (toolMode === 'single') {
      const qrState = useQRStore.getState();
      if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
        useQRStore.getState().setShowCategoryGrid(true);
      }
    }
    // Scroll the main content area to top on any navigation
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('.overflow-y-auto');
      if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, [setMode]);

  return (
    <header className="shrink-0 w-full bg-background/95 backdrop-blur-md border-b border-border/40 supports-[backdrop-filter]:bg-background/80 z-50">
      <div className="mx-auto flex h-12 sm:h-14 max-w-7xl items-center px-3 sm:px-4 gap-2 sm:gap-3">
        {/* Brand / Home link — always visible */}
        <button
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2 sm:gap-2.5 shrink-0 rounded-lg px-1.5 sm:px-2 py-1 hover:bg-accent/50 active:scale-95 transition-all min-h-[36px]"
        >
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-sm shadow-primary/20">
            <QrCode className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-foreground leading-none">
              QRForge{' '}
              <span className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wider text-primary">
                PRO
              </span>
            </span>
            <span className="hidden sm:block text-[9px] text-muted-foreground font-medium leading-tight">
              Free QR Code Toolkit
            </span>
          </div>
        </button>

        {/* ── Desktop navigation: 3 quick tools + Tools dropdown ── */}
        <nav className="hidden lg:flex items-center gap-1 ml-4" role="navigation" aria-label="Tool navigation">
          {/* Quick-access tools (top 3) */}
          {QUICK_TOOLS.map((toolMode) => {
            const toolMeta = TOOL_META[toolMode];
            const ToolIcon = toolMeta.icon;
            const isActive = mode === toolMode;

            return (
              <button
                key={toolMode}
                onClick={() => handleNavClick(toolMode)}
                className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                  isActive
                    ? `bg-gradient-to-r ${toolMeta.gradient} text-white shadow-sm`
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                <ToolIcon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{toolMeta.label}</span>
              </button>
            );
          })}

          {/* Tools dropdown — contains ALL 7 tools for easy access */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                  MORE_TOOLS.includes(mode)
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Tools</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              {TOOL_NAV_ITEMS.map((toolMode) => {
                const toolMeta = TOOL_META[toolMode];
                const ToolIcon = toolMeta.icon;
                const isActive = mode === toolMode;
                return (
                  <DropdownMenuItem
                    key={toolMode}
                    onClick={() => handleNavClick(toolMode)}
                    className="gap-2 cursor-pointer"
                  >
                    <ToolIcon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{toolMeta.label}</span>
                    {isActive && <Check className="h-3.5 w-3.5 text-primary" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <div className="flex-1" />

        {/* Right side: Persistence buttons + Theme toggle + Mobile hamburger */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {/* My Designs / History / Share — globally accessible from header */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition-all"
                onClick={handleOpenMyDesigns}
                aria-label="My Designs"
              >
                <Bookmark className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">My Designs</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition-all"
                onClick={handleOpenHistory}
                aria-label="History"
              >
                <HistoryIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">History</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition-all"
                onClick={handleOpenShare}
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Share</p></TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border/50 mx-0.5 hidden sm:block" />

          <ThemeToggle />
          {/* Mobile hamburger menu */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-95 transition-all"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* ── Mobile Sheet Menu ── */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="p-4 pb-2 border-b border-border/40">
            <SheetTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-sm shadow-primary/20">
                <QrCode className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold tracking-tight text-foreground leading-none">
                  QRForge{' '}
                  <span className="text-[8px] font-bold uppercase tracking-wider text-primary">
                    PRO
                  </span>
                </span>
                <span className="text-[9px] text-muted-foreground font-medium leading-tight">
                  Free QR Code Toolkit
                </span>
              </div>
            </SheetTitle>
            <SheetDescription className="sr-only">Navigation menu for QRForge PRO tools</SheetDescription>
          </SheetHeader>

          {/* Home link */}
          <div className="p-3">
            <button
              onClick={() => handleNavClick('home')}
              className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.98] ${
                isHome
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}
            >
              <HomeIcon className="h-5 w-5" />
              <span>Home</span>
            </button>
          </div>

          {/* Tools section */}
          <div className="px-3 pb-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Tools</p>
          </div>
          <div className="px-3 pb-3 flex flex-col gap-0.5">
            {TOOL_NAV_ITEMS.map((toolMode) => {
              const toolMeta = TOOL_META[toolMode];
              const ToolIcon = toolMeta.icon;
              const isActive = mode === toolMode;

              return (
                <button
                  key={toolMode}
                  onClick={() => handleNavClick(toolMode)}
                  className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.98] ${
                    isActive
                      ? `bg-gradient-to-r ${toolMeta.gradient} text-white shadow-sm`
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  <div className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                    isActive ? 'bg-white/20' : 'bg-accent/60'
                  }`}>
                    <ToolIcon className="h-4 w-4" />
                  </div>
                  <span>{toolMeta.label}</span>
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}

// ─── Persistent Tool Wrapper ─────────────────────────────────────────────────
// Connects a tool's store to the 5 persistence UI features (draft age banner,
// reset confirm, My Designs, History, Share Link) via one hook + wrapper.
// Each tool mode renders this with its store + autoSaveKey. Auto-save itself
// is wired in each store file via `createAutoSave` (unchanged) — this wrapper
// only adds the UI layer on top.
function PersistentTool({
  store,
  autoSaveKey,
  toolKey,
  scrollable = false,
  children,
}: {
  store: AutoSaveStoreApi<Record<string, unknown>>;
  autoSaveKey: string;
  toolKey: string;
  scrollable?: boolean;
  children: React.ReactNode;
}) {
  const persistence = useAutoSaveRestore(store, autoSaveKey, { toolKey });
  return (
    <ToolPersistenceUI
      store={store}
      persistence={persistence}
      toolKey={toolKey}
      scrollable={scrollable}
    >
      {children}
    </ToolPersistenceUI>
  );
}

// ─── Tool Content Router ──────────────────────────────────────────────────────

function ToolContentRouter() {
  const mode = useModeStore((s) => s.mode);

  // Home page is scrollable, no persistence UI
  if (mode === 'home') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
        <PremiumHomePage />
      </div>
    );
  }

  // Scanner: scrollable landing page with embedded scanner + SEO content
  if (mode === 'scanner') {
    return (
      <PersistentTool
        store={useScannerStore}
        autoSaveKey="qrforge-autosave-scanner"
        toolKey="scanner"
        scrollable
      >
        <ScannerLandingPage />
      </PersistentTool>
    );
  }

  // QR Generator: scrollable landing page with embedded generator + SEO content
  if (mode === 'single') {
    return (
      <PersistentTool
        store={useQRStore}
        autoSaveKey="qrforge-autosave-qr"
        toolKey="single"
        scrollable
      >
        <QRGeneratorLandingPage />
      </PersistentTool>
    );
  }

  // Bulk QR: scrollable landing page with embedded generator + SEO content
  if (mode === 'bulk') {
    return (
      <PersistentTool
        store={useBulkStore}
        autoSaveKey="qrforge-autosave-bulk"
        toolKey="bulk"
        scrollable
      >
        <BulkQRLandingPage />
      </PersistentTool>
    );
  }

  // Customize QR: scrollable landing page with embedded customizer + SEO content
  if (mode === 'customize') {
    return (
      <PersistentTool
        store={useCustomizeStore}
        autoSaveKey="qrforge-autosave-customize"
        toolKey="customize"
        scrollable
      >
        <CustomizeLandingPage />
      </PersistentTool>
    );
  }

  // Other tool views: fixed height, tool handles its own layout
  return (
    <>
      {mode === 'converter' && (
        <PersistentTool
          store={useConverterStore}
          autoSaveKey="qrforge-autosave-enhance"
          toolKey="converter"
          scrollable
        >
          <EnhancerLandingPage />
        </PersistentTool>
      )}
      {mode === 'decoder' && (
        <PersistentTool
          store={useDecoderStore}
          autoSaveKey="qrforge-autosave-decoder"
          toolKey="decoder"
          scrollable
        >
          <DecoderLandingPage />
        </PersistentTool>
      )}
      {mode === 'protect' && (
        <PersistentTool
          store={useProtectStore}
          autoSaveKey="qrforge-autosave-protect"
          toolKey="protect"
        >
          <QRProtectApp />
        </PersistentTool>
      )}
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppPage() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider delayDuration={300}>
        <div className="h-screen overflow-hidden flex flex-col bg-background text-foreground">
          <AppHeader />
          <ToolContentRouter />
          {/* Global persistence drawers (My Designs / History) — always mounted
              so any page can open them via window CustomEvents. */}
          <GlobalPersistenceUI />
        </div>
      </TooltipProvider>
    </ThemeProvider>
  );
}
