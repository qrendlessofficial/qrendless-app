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
import { useState, useCallback, useEffect, useMemo, memo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ScrollRootProvider } from '@/lib/scroll-root-context';

// ─── Lazy-loaded tool components ────────────────────────────────────────────
// Each tool is loaded on-demand when its mode is activated. This dramatically
// reduces the initial JS bundle size and avoids rendering 10+ heavy components
// that the user hasn't navigated to yet. Home page loads instantly.

const PremiumHomePage = dynamic(() => import('@/components/qr/PremiumHomePage'));
const QRGeneratorLandingPage = dynamic(() => import('@/components/qr/QRGeneratorLandingPage'));
const BulkQRLandingPage = dynamic(() => import('@/components/qr/BulkQRLandingPage'));
const CustomizeLandingPage = dynamic(() => import('@/components/qr/CustomizeLandingPage'));
const ScannerLandingPage = dynamic(() => import('@/components/qr/ScannerLandingPage'));
const EnhancerLandingPage = dynamic(() => import('@/components/qr/EnhancerLandingPage'));
const DecoderLandingPage = dynamic(() => import('@/components/qr/DecoderLandingPage'));
const RestyleLandingPage = dynamic(() => import('@/components/qr/RestyleLandingPage'));
const QRProtectApp = dynamic(() => import('@/components/qr-protect/QRProtectApp'));

// Small loading indicator shared by all lazy tools
const ToolLoader = () => (
  <div className="flex-1 min-h-0 flex items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
  </div>
);
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { useConverterStore } from '@/lib/converter-store';
import { useScannerStore } from '@/lib/scanner-store';
import { useDecoderStore } from '@/lib/decoder-store';
import { useRestyleStore } from '@/lib/restyle-store';
import { useProtectStore } from '@/lib/qr-protect-store';
import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';
import { loadCustomizeFonts } from '@/lib/lazy-fonts';
import { ToolPersistenceUI } from '@/components/shared/ToolPersistenceUI';
import { GlobalPersistenceUI } from '@/components/shared/GlobalPersistenceUI';
import type { AutoSaveStoreApi } from '@/lib/auto-save';

// ─── Tool Meta ────────────────────────────────────────────────────────────────

const TOOL_META: Record<AppMode, { label: string; icon: React.ElementType; color: string; gradient: string }> = {
  home: { label: 'Home', icon: HomeIcon, color: 'text-foreground', gradient: '' },
  single: { label: 'QR Generator', icon: QrCode, color: 'text-primary', gradient: '' },
  bulk: { label: 'Bulk QR', icon: Layers, color: 'text-primary', gradient: '' },
  customize: { label: 'Customize', icon: Palette, color: 'text-primary', gradient: '' },
  scanner: { label: 'Scanner', icon: ScanLine, color: 'text-primary', gradient: '' },
  converter: { label: 'Enhancer', icon: Sparkles, color: 'text-primary', gradient: '' },
  decoder: { label: 'Decoder', icon: Code2, color: 'text-primary', gradient: '' },
  restyle: { label: 'Restyle', icon: Palette, color: 'text-primary', gradient: '' },
  protect: { label: 'Password Protect', icon: Lock, color: 'text-primary', gradient: '' },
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
      <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-8 sm:w-8 rounded-lg">
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-8 sm:w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent">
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

const TOOL_NAV_ITEMS: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'restyle', 'protect'];

// 3 most-used tools shown directly in the header for quick access.
// All 7 tools live in the "Tools" dropdown next to them.
const QUICK_TOOLS: AppMode[] = ['single', 'customize', 'bulk'];
const MORE_TOOLS: AppMode[] = TOOL_NAV_ITEMS.filter((t) => !QUICK_TOOLS.includes(t));

// ─── App Header (always visible) ──────────────────────────────────────────────

// ─── Animated Hamburger ─────────────────────────────────────────────────────
// Pure CSS/transform-based 3-line hamburger → X animation.
// Uses ONLY transform + opacity (GPU-composited, zero layout thrashing).
// 200ms cubic-bezier for buttery-smooth feel on mobile.

function AnimatedHamburger({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) {
  // Debounce clicks to prevent double-tap jank
  const lastClickRef = useRef(0);

  const handleClick = useCallback(() => {
    const now = Date.now();
    if (now - lastClickRef.current < 180) return; // 180ms debounce
    lastClickRef.current = now;
    onClick();
  }, [onClick]);

  return (
    <button
      type="button"
      onClick={handleClick}
      className="lg:hidden h-11 w-11 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center active:scale-[0.97] transition-transform duration-100 touch-manipulation"
      style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
      aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={isOpen}
    >
      <span className="relative h-5 w-5" style={{ willChange: 'transform' }}>
        {/* Line 1 — rotates 45deg + translates down to center */}
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '2px',
            transform: isOpen ? 'translateY(7px) rotate(45deg)' : 'translateY(0) rotate(0deg)',
            opacity: 1,
            transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        />
        {/* Line 2 — fades out + scales X to 0 */}
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '9px',
            transform: isOpen ? 'scaleX(0)' : 'scaleX(1)',
            opacity: isOpen ? 0 : 1,
            transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform, opacity',
            backfaceVisibility: 'hidden',
          }}
        />
        {/* Line 3 — rotates -45deg + translates up to center */}
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '16px',
            transform: isOpen ? 'translateY(-7px) rotate(-45deg)' : 'translateY(0) rotate(0deg)',
            opacity: 1,
            transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        />
      </span>
    </button>
  );
}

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

  // Desktop: immediate mode switch (no Sheet to close)
  const handleDesktopNavClick = useCallback((toolMode: AppMode) => {
    setMode(toolMode);
    if (toolMode === 'customize') {
      loadCustomizeFonts();
    }
    if (toolMode === 'single') {
      const qrState = useQRStore.getState();
      if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
        useQRStore.getState().setShowCategoryGrid(true);
      }
    }
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('.overflow-y-auto');
      if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, [setMode]);

  // Mobile: close Sheet AND switch mode simultaneously.
  // Previously we deferred setMode until after Sheet finished closing,
  // which caused a visible "dual reflect": old content → Sheet closing → old
  // content still → spinner → new tool. Now we apply mode IMMEDIATELY on
  // click so the new tool starts loading while the Sheet is still animating
  // closed. By the time Sheet finishes its 150ms exit, new content is ready.
  const handleMobileNavClick = useCallback((toolMode: AppMode) => {
    setMobileMenuOpen(false);
    setMode(toolMode);
    if (toolMode === 'customize') loadCustomizeFonts();
    if (toolMode === 'single') {
      const qrState = useQRStore.getState();
      if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
        useQRStore.getState().setShowCategoryGrid(true);
      }
    }
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('.overflow-y-auto');
      if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, [setMode]);

  return (
    <header className="shrink-0 w-full bg-background/95 border-b border-border/40 z-50" style={{ contain: 'layout style paint' }}>
      <div className="mx-auto flex h-14 sm:h-14 max-w-7xl items-center px-2 sm:px-4 gap-1 sm:gap-3">
        {/* Brand / Home link — always visible */}
        <button
          onClick={() => handleDesktopNavClick('home')}
          className="flex items-center gap-2 sm:gap-2.5 shrink-0 rounded-lg px-1.5 sm:px-2 py-1.5 sm:py-1 hover:bg-accent/50 active:scale-[0.97] transition-transform duration-100 touch-manipulation min-h-[44px] sm:min-h-[36px]"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-sm shadow-primary/20">
            <QrCode className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-foreground leading-none">
              QREndless{' '}
              <span className="text-[10px] sm:text-[8px] font-bold uppercase tracking-wider text-primary dark:text-foreground">
                PRO
              </span>
            </span>
            <span className="hidden sm:block text-[10px] text-muted-foreground font-medium leading-tight">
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
                onClick={() => handleDesktopNavClick(toolMode)}
                className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] ${
                  isActive
                    ? `bg-primary text-primary-foreground shadow-sm`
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
                className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] ${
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
                    onClick={() => handleDesktopNavClick(toolMode)}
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
        <div className="flex items-center gap-1 sm:gap-1 shrink-0">
          {/* My Designs / History / Share — globally accessible from header */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 sm:h-8 sm:w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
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
                className="h-11 w-11 sm:h-8 sm:w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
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
                className="h-11 w-11 sm:h-8 sm:w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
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
          {/* Mobile hamburger menu — animated 3-line → X */}
          <AnimatedHamburger
            isOpen={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          />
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
                  QREndless{' '}
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary dark:text-foreground">
                    PRO
                  </span>
                </span>
                <span className="text-[10px] text-muted-foreground font-medium leading-tight">
                  Free QR Code Toolkit
                </span>
              </div>
            </SheetTitle>
            <SheetDescription className="sr-only">Navigation menu for QREndless tools</SheetDescription>
          </SheetHeader>

          {/* Home link */}
          <div className="p-3">
            <button
              onClick={() => handleMobileNavClick('home')}
              className={`flex items-center gap-3 w-full rounded-xl px-3 py-3 text-sm font-medium transition-transform duration-100 active:scale-[0.97] touch-manipulation ${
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
                  onClick={() => handleMobileNavClick(toolMode)}
                  className={`flex items-center gap-3 w-full rounded-xl px-3 py-3 text-sm font-medium transition-transform duration-100 active:scale-[0.97] touch-manipulation ${
                    isActive
                      ? `bg-primary text-primary-foreground shadow-sm`
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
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

// Memoize AppHeader — mode and mobileMenuOpen are the only reactive deps,
// and both are already read via Zustand/useState so re-renders are minimal.
const AppHeaderMemo = memo(AppHeader);

// ─── Persistent Tool Wrapper ─────────────────────────────────────────────────
// Connects a tool's store to the 5 persistence UI features (draft age banner,
// reset confirm, My Designs, History, Share Link) via one hook + wrapper.
// Each tool mode renders this with its store + autoSaveKey. Auto-save itself
// is wired in each store file via `createAutoSave` (unchanged) — this wrapper
// ─── Home page scroll container with ScrollRoot context ───────────────────────
// The home page needs the same ScrollRootProvider context so that
// Framer Motion `whileInView` animations work correctly.
function HomeScrollContainer() {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  return (
    <ScrollRootProvider scrollRef={scrollRef}>
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
        <PremiumHomePage />
      </div>
    </ScrollRootProvider>
  );
}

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
      <HomeScrollContainer />
    );
  }

  // Scanner: scrollable landing page with embedded scanner + SEO content
  if (mode === 'scanner') {
    return (
      <PersistentTool
        store={useScannerStore}
        autoSaveKey="qrendless-autosave-scanner"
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
        autoSaveKey="qrendless-autosave-qr"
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
        autoSaveKey="qrendless-autosave-bulk"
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
        autoSaveKey="qrendless-autosave-customize"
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
          autoSaveKey="qrendless-autosave-enhance"
          toolKey="converter"
          scrollable
        >
          <EnhancerLandingPage />
        </PersistentTool>
      )}
      {mode === 'decoder' && (
        <PersistentTool
          store={useDecoderStore}
          autoSaveKey="qrendless-autosave-decoder"
          toolKey="decoder"
          scrollable
        >
          <DecoderLandingPage />
        </PersistentTool>
      )}
      {mode === 'restyle' && (
        <PersistentTool
          store={useRestyleStore}
          autoSaveKey="qrendless-autosave-restyle"
          toolKey="restyle"
          scrollable
        >
          <RestyleLandingPage />
        </PersistentTool>
      )}
      {mode === 'protect' && (
        <PersistentTool
          store={useProtectStore}
          autoSaveKey="qrendless-autosave-protect"
          toolKey="protect"
        >
          <QRProtectApp />
        </PersistentTool>
      )}
    </>
  );
}

// ─── Dynamic SEO Head ─────────────────────────────────────────────────────────
// Updates <title>, <meta description>, OG tags, and canonical URL based on the
// current tool mode. This is necessary because the app is a 'use client' SPA
// with state-based routing — Next.js Metadata API only works in Server Components.

// Map each mode to its canonical URL path — used by DynamicSEO and route pages
const MODE_CANONICAL: Record<AppMode, string> = {
  home: 'https://qrendless.pro',
  single: 'https://qrendless.pro/qr-generator',
  bulk: 'https://qrendless.pro/bulk-qr',
  customize: 'https://qrendless.pro/qr-customize',
  scanner: 'https://qrendless.pro/qr-scanner',
  converter: 'https://qrendless.pro/qr-enhancer',
  decoder: 'https://qrendless.pro/qr-decoder',
  restyle: 'https://qrendless.pro/qr-restyle',
  protect: 'https://qrendless.pro/qr-encrypt',
  renamer: 'https://qrendless.pro',
};

const TOOL_SEO: Record<AppMode, { title: string; description: string; keywords: string }> = {
  home: {
    title: 'Free QR Code Generator, Scanner & Decoder — All-in-One Toolkit | QREndless',
    description: 'Free QR code toolkit: Generate 1,469+ QR types, scan barcodes, decode QR to 9 code formats, enhance quality, password protect. 100% browser-based, no sign-up.',
    keywords: 'free QR code generator, QR code scanner, QR code decoder, barcode scanner, QR code maker, QREndless',
  },
  single: {
    title: 'Free QR Code Generator — 1,469+ Types, No Watermarks | QREndless',
    description: 'Generate QR codes for URLs, WiFi, vCard, UPI, email, phone, SMS, geo, and 1,469+ types. PNG, SVG, PDF export. 100% free, no watermarks, no sign-up.',
    keywords: 'QR code generator, free QR code maker, URL QR code, WiFi QR code, vCard QR code, UPI QR code',
  },
  bulk: {
    title: 'Free Bulk QR Code Generator — Print-Ready Grids & Labels | QREndless',
    description: 'Generate 5,000+ QR codes instantly. Print Grid PDFs, custom labels, UTM sequencer, CSV import. 100% free, no watermarks, browser-based.',
    keywords: 'bulk QR code generator, batch QR maker, QR code grid PDF, print QR codes, QR code labels',
  },
  customize: {
    title: 'Free QR Code Customizer — Colors, Logos, Gradients & Frames | QREndless',
    description: 'Customize QR codes with brand colors, logo embedding, gradient fills, custom frames, and 35+ fonts. PNG, SVG, PDF export. Free, no sign-up.',
    keywords: 'QR code customizer, custom QR code design, QR code with logo, colored QR code, branded QR code',
  },
  scanner: {
    title: 'Free QR Code & Barcode Scanner — 13+ Formats, Camera & Bulk | QREndless',
    description: 'Scan QR codes and barcodes from images or camera. 13+ formats, bulk scanning, CSV export, PII masking. 100% browser-based, free, no sign-up.',
    keywords: 'QR code scanner, barcode scanner, scan QR code from image, camera QR scanner, bulk barcode scanner',
  },
  converter: {
    title: 'Free QR Code Enhancer — Fix Blurry Codes, Upscale to 8K | QREndless',
    description: 'Fix blurry QR codes, upscale to 4K/8K, increase error correction, add quiet zones. Print-ready export. 100% browser-based, free, no sign-up.',
    keywords: 'QR code enhancer, fix blurry QR code, upscale QR code, QR code quality, improve QR code',
  },
  decoder: {
    title: 'Free QR Code & Barcode Decoder — Read All Types Free & Unlimited | QREndless',
    description: 'Decode any QR code or barcode for free, unlimited. Upload an image and get the data in 9 formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, and raw text. Reads all types of QR codes and barcodes: QR Code, Data Matrix, Aztec, PDF417, Code 128, EAN-13, UPC-A, and 8 more. 100% free, no sign up, unlimited use, works offline.',
    keywords: 'free QR code decoder, barcode reader online free, decode QR code free unlimited, all types of QR barcode decoder, QR code to JSON free, online barcode decoder no sign up, QR to Python, QR to JavaScript, vCard QR decoder, WiFi QR decoder, read all barcode types free, decode any QR code free, free unlimited QR code reader',
  },
  restyle: {
    title: 'Free QR Restyle Tool — Extract Style, Change Data | QREndless',
    description: 'Upload any styled QR code, auto-extract colors and data, generate new QR with your content keeping the original style. Quick modes for URLs, vCard, WiFi. Custom schema for any format. 100% browser-based, free.',
    keywords: 'QR restyle, restyle QR code, QR code color extractor, change QR data, QR code style transfer, branded QR code, QR code rebrand',
  },
  protect: {
    title: 'Free QR Code Password Protect — AES-256 Encryption | QREndless',
    description: 'Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan. 100% browser-based, free, no sign-up.',
    keywords: 'QR code password protect, encrypted QR code, secure QR code, AES-256 QR code, QR code lock',
  },
  renamer: {
    title: 'QREndless',
    description: 'Free QR code toolkit.',
    keywords: 'QR code',
  },
};

function DynamicSEO() {
  const mode = useModeStore((s) => s.mode);
  const seo = TOOL_SEO[mode];

  useEffect(() => {
    // Update <title>
    if (document.title !== seo.title) {
      document.title = seo.title;
    }

    // Update or create <meta name="description">
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seo.description);

    // Update or create <meta name="keywords">
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', seo.keywords);

    // Update OG tags
    const ogTags: Record<string, string> = {
      'og:title': seo.title,
      'og:description': seo.description,
      'og:url': 'https://qrendless.pro',
      'twitter:title': seo.title,
      'twitter:description': seo.description,
    };
    for (const [prop, content] of Object.entries(ogTags)) {
      let el = document.querySelector(`meta[property="${prop}"]`) || document.querySelector(`meta[name="${prop}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(prop.startsWith('twitter:') ? 'name' : 'property', prop);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    }

    // Update canonical link — unique per tool mode for SEO
    const canonicalUrl = MODE_CANONICAL[mode];
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [mode, seo.title, seo.description, seo.keywords]);

  return null; // No visual output
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppPage({ initialMode }: { initialMode?: AppMode }) {
  // Initialize mode from prop SYNCHRONOUSLY before first render.
  // This avoids the flash-of-wrong-content that useEffect causes,
  // because useEffect runs after the browser paint. Zustand's setState
  // is synchronous, so the correct mode is set before ToolContentRouter
  // reads it on the very first render.
  if (initialMode) {
    const currentMode = useModeStore.getState().mode;
    if (currentMode !== initialMode) {
      useModeStore.setState({ mode: initialMode });
    }
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider delayDuration={300}>
        <div className="h-screen overflow-hidden flex flex-col bg-background text-foreground">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            Skip to main content
          </a>
          <DynamicSEO />
          <AppHeaderMemo />
          <div id="main-content" className="flex-1 min-h-0 flex flex-col">
            <ToolContentRouter />
          </div>
          {/* Global persistence drawers (My Designs / History) — always mounted
              so any page can open them via window CustomEvents. */}
          <GlobalPersistenceUI />
        </div>
      </TooltipProvider>
    </ThemeProvider>
  );
}
