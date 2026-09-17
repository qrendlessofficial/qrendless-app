'use client';

import { Fragment, memo, useCallback, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  QrCode,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  Code2,
  ShieldCheck,
  Sun,
  Moon,
  Monitor,
  Check,
  Home as HomeIcon,
  Bookmark,
  History as HistoryIcon,
  ChevronDown,
  LayoutGrid,
  Info,
  BookOpen,
  Barcode,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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

// ─── Theme Toggle ────────────────────────────────────────────────────────────
function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
          aria-label="Toggle theme"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')} className="gap-2 cursor-pointer">
          <Sun className="h-4 w-4" /> Light
          {theme === 'light' && <Check className="h-3.5 w-3.5 ml-auto" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="gap-2 cursor-pointer">
          <Moon className="h-4 w-4" /> Dark
          {theme === 'dark' && <Check className="h-3.5 w-3.5 ml-auto" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="gap-2 cursor-pointer">
          <Monitor className="h-4 w-4" /> System
          {theme === 'system' && <Check className="h-3.5 w-3.5 ml-auto" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Animated Hamburger ──────────────────────────────────────────────────────
function AnimatedHamburger({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden h-11 w-11 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
      aria-label="Toggle menu"
      aria-expanded={isOpen}
    >
      <div className="flex flex-col gap-1">
        <span className={`block h-0.5 w-5 bg-current transition-all duration-200 ${isOpen ? 'rotate-45 translate-y-1.5' : ''}`} />
        <span className={`block h-0.5 w-5 bg-current transition-all duration-200 ${isOpen ? 'opacity-0' : 'opacity-100'}`} />
        <span className={`block h-0.5 w-5 bg-current transition-all duration-200 ${isOpen ? '-rotate-45 -translate-y-1.5' : ''}`} />
      </div>
    </button>
  );
}

// ─── ContentPageHeader — Shared header for non-AppPageShell pages ──────────────
// Used by: /barcode-generator/, /barcode-embed/, /barcode-scanner/
// Same look as AppHeader from AppPageShell — logo, nav, theme toggle.
// But uses regular <a href> navigation (no Zustand mode switching).
function ContentPageHeaderImpl() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenMyDesigns = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  }, []);
  const handleOpenHistory = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  }, []);

  const navItems = [
    { href: '/qr-generator/', icon: QrCode, label: 'Generate' },
    { href: '/qr-customize/', icon: Palette, label: 'Customize' },
    { href: '/bulk-qr/', icon: Layers, label: 'Bulk' },
  ];

  const toolsDropdown = [
    { href: '/qr-generator/', icon: QrCode, label: 'QR Generator' },
    { href: '/qr-customize/', icon: Palette, label: 'QR Customizer' },
    { href: '/bulk-qr/', icon: Layers, label: 'Bulk Generator' },
    { href: '/qr-scanner/', icon: ScanLine, label: 'QR Scanner' },
    { href: '/qr-decoder/', icon: Code2, label: 'QR Decoder' },
    { href: '/qr-enhancer/', icon: Sparkles, label: 'QR Enhancer' },
    { href: '/qr-expiry-checker/', icon: ShieldCheck, label: 'QR Expiry Checker' },
    { href: '/barcode-generator/', icon: Barcode, label: 'Barcode Generator' },
    { href: '/barcode-scanner/', icon: ScanLine, label: 'Barcode Scanner' },
  ];

  return (
    <Fragment>
    <header className="shrink-0 w-full bg-background/95 border-b border-border/40 z-50" style={{ contain: 'style paint' }}>
      <div className="flex h-14 sm:h-14 w-full items-center px-2 sm:px-4 lg:px-6 xl:px-8 gap-1 sm:gap-3">
        {/* Brand / Home link */}
        <a
          href="/"
          className="flex items-center gap-2 sm:gap-2.5 shrink-0 rounded-lg px-1.5 sm:px-2 py-1.5 sm:py-1 hover:bg-accent/50 active:scale-[0.97] transition-transform duration-100 touch-manipulation min-h-[44px] sm:min-h-[36px] no-underline"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-sm shadow-primary/20">
            <QrCode className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-foreground leading-none">
              QREndlessPro
            </span>
            <span className="hidden sm:block text-[10px] text-primary/70 font-semibold leading-tight tabular-nums">
              qrendless.pro
            </span>
          </div>
        </a>

        {/* Desktop navigation */}
        <nav className="hidden lg:flex items-center gap-1 ml-4" role="navigation" aria-label="Tool navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                title={item.label}
                className="flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] no-underline text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{item.label}</span>
              </a>
            );
          })}

          {/* Tools dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] text-muted-foreground hover:text-foreground hover:bg-accent">
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Tools</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              {toolsDropdown.map((tool) => {
                const Icon = tool.icon;
                return (
                  <DropdownMenuItem key={tool.href} className="gap-2 cursor-pointer" asChild>
                    <a href={tool.href} title={tool.label}>
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{tool.label}</span>
                    </a>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Blog link */}
          <a
            href="/blog/"
            className="flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-transform duration-100 active:scale-[0.97]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Blog</span>
          </a>
        </nav>

        <div className="flex-1" />

        {/* Right side */}
        <div className="flex items-center gap-1 sm:gap-1 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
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
                className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100"
                onClick={handleOpenHistory}
                aria-label="History"
              >
                <HistoryIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">History</p></TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border/50 mx-0.5 hidden sm:block" />

          <ThemeToggle />
          <AnimatedHamburger
            isOpen={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          />
        </div>
      </div>
    </header>

    {/* Mobile menu drawer */}
    {mobileMenuOpen && (
      <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setMobileMenuOpen(false)}>
        <div className="absolute inset-0 bg-black/50" />
        <div
          className="absolute right-0 top-0 h-full w-64 bg-background border-l border-border/40 p-4 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="space-y-1">
            {toolsDropdown.map((tool) => {
              const Icon = tool.icon;
              return (
                <a
                  key={tool.href}
                  href={tool.href}
                  className="flex items-center gap-2 p-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors no-underline"
                >
                  <Icon className="h-4 w-4" />
                  {tool.label}
                </a>
              );
            })}
            <a href="/blog/" className="flex items-center gap-2 p-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors no-underline">
              <BookOpen className="h-4 w-4" />
              Blog
            </a>
          </div>
        </div>
      </div>
    )}
    </Fragment>
  );
}

const ContentPageHeader = memo(ContentPageHeaderImpl);

// ─── ContentPageShell — Wrapper for non-QR pages with shared header ───────────
// Usage: wrap any standalone page (barcode, api-docs, etc.) with this
// to get the same header as QR tools.
//
// import { ContentPageShell } from '@/components/shared/ContentPageShell';
// export default function MyPage() {
//   return <ContentPageShell>{pageContent}</ContentPageShell>;
// }

export default function ContentPageShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="h-dvh overflow-hidden flex flex-col bg-background text-foreground" data-scroll-root>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ContentPageHeader />
        <main id="main-content" className="flex-1 min-h-0 overflow-y-auto">
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}

export { ContentPageHeader };
