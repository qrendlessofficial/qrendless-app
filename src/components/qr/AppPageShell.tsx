'use client';

import { useTheme } from 'next-themes';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { Button } from '@/components/ui/button';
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
  // ── Category header + barcode tools icons ──
  Barcode,
  Search,
  FileDown,
  Globe,
  Package,
  Link2,
  Gauge,
  // ── Calculator tools icons ──
  Calculator,
  Percent,
  FunctionSquare,
  Scale,
  DollarSign,
  Landmark,
  TrendingUp,
  Receipt,
  Wallet,
  BadgePercent,
  Divide,
  GraduationCap,
  CalendarDays,
  Ruler,
  BarChart3,
  PiggyBank,
  Car,
  Hammer,
  Clock,
  Fuel,
  // ── Image tools icons ──
  Maximize,
  Crop,
  RotateCw,
  Hash,
  FlipHorizontal,
  Images,
  FileText,
  Type,
  Contrast,
  Aperture,
  Brush,
  Grid3x3,
  Pipette,
  Camera,
  Square,
  // ── Generator tools icons ──
  KeyRound,
  Fingerprint,
  AlignLeft,
  Blend,
  Binary,
  Database,
  Bot,
  Tag,
  Link,
  // ── PDF tools icons (for PDF_TOOLS_NAV dropdown) ──
  Merge,
  Scissors,
  Minimize2,
  Droplets,
  Trash2,
  ArrowUpDown,
  Lock,
  Unlock,
  FileImage,
  FileCode,
  Braces,
  Info,
  EyeOff,
  GitCompareArrows,
  FileInput,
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

import { useState, useCallback, useEffect, memo, useRef, Fragment, startTransition } from 'react';
import dynamic from 'next/dynamic';
import { ScrollRootProvider } from '@/lib/scroll-root-context';
import { useScrollLock, ScrollContainerProvider, useScrollRestoration, saveScrollPosition, isNestedScrollBlocker as cachedIsNestedScrollBlocker, setupBlockerCacheInvalidation } from '@/lib/scroll';

// ─── Lazy-loaded tool components ────────────────────────────────────────────
// Each tool is loaded on-demand when its mode is activated. This dramatically
// reduces the initial JS bundle size and avoids rendering heavy components
// that the user hasn't navigated to yet. Home page loads instantly.

const PremiumHomePage = dynamic(() => import('@/components/qr/PremiumHomePage'));
const AdSenseFooter = dynamic(() => import('@/components/qr/AdSenseFooter'));
const QRGeneratorLandingPage = dynamic(() => import('@/components/qr/QRGeneratorLandingPage'));
const BulkQRLandingPage = dynamic(() => import('@/components/qr/BulkQRLandingPage'));
const CustomizeLandingPage = dynamic(() => import('@/components/qr/CustomizeLandingPage'));
const ScannerLandingPage = dynamic(() => import('@/components/qr/ScannerLandingPage'));
const EnhancerLandingPage = dynamic(() => import('@/components/qr/EnhancerLandingPage'));
const DecoderLandingPage = dynamic(() => import('@/components/qr/DecoderLandingPage'));
const ExpiryCheckerLandingPage = dynamic(() => import('@/components/qr/ExpiryCheckerLandingPage'));

import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { getCategorySeoBySlug } from '@/lib/category-seo-config';
import { useConverterStore } from '@/lib/converter-store';
import { useScannerStore } from '@/lib/scanner-store';
import { useDecoderStore } from '@/lib/decoder-store';
import { useExpiryStore } from '@/lib/expiry-store';
import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';
import { loadCustomizeFonts } from '@/lib/lazy-fonts';
import { ToolPersistenceUI } from '@/components/shared/ToolPersistenceUI';
import { GlobalPersistenceUI } from '@/components/shared/GlobalPersistenceUI';


import type { AutoSaveStoreApi } from '@/lib/auto-save';

// ─── Tool Meta ────────────────────────────────────────────────────────────────

// ─── Tool metadata with SEO-rich labels and title attributes ───────────────
// ilovepdf uses title attributes on every tool link for double keyword reinforcement
const TOOL_META: Record<AppMode, { label: string; icon: React.ElementType; color: string; gradient: string; title: string }> = {
  home: { label: 'Home', icon: HomeIcon, color: 'text-foreground', gradient: '', title: 'QREndlessPro — Free QR Code Toolkit Home' },
  single: { label: 'QR Generator', icon: QrCode, color: 'text-primary', gradient: '', title: 'Free QR Code Generator — 1,421+ Types' },
  bulk: { label: 'Bulk QR', icon: Layers, color: 'text-primary', gradient: '', title: 'Free Bulk QR Code Generator — Print-Ready Grids' },
  customize: { label: 'Customize', icon: Palette, color: 'text-primary', gradient: '', title: 'Free QR Code Customizer — Logo, Colors, Frames' },
  scanner: { label: 'Scanner', icon: ScanLine, color: 'text-primary', gradient: '', title: 'Free QR Code & Barcode Scanner — 13+ Formats' },
  converter: { label: 'Enhancer', icon: Sparkles, color: 'text-primary', gradient: '', title: 'Free QR Code Enhancer — Fix Blurry & Upscale to 4K' },
  decoder: { label: 'Decoder', icon: Code2, color: 'text-primary', gradient: '', title: 'Free QR Code & Barcode Decoder — 9 Code Formats' },
  expiry: { label: 'Expiry Checker', icon: ShieldCheck, color: 'text-primary', gradient: '', title: 'Free QR Code Expiry Checker — Static or Dynamic?' },
  'print-sheet': { label: 'Print Sheet', icon: Layers, color: 'text-primary', gradient: '', title: 'Bulk QR Print Sheet' },
};

// ─── Category arrays for the header dropdowns ────────────────────────────────
// Mirrors ContentPageShell.tsx. QR tools are NOT here — AppPageShell keeps its
// own mode-switching (QUICK_TOOLS + TOOL_META + MODE_PATH) for the QR tools.

interface ToolItem {
  href: string;
  label: string;
  icon: React.ElementType;
  title: string;
}

const BARCODE_TOOLS_NAV: ToolItem[] = [
  { href: '/barcode-generator/', label: 'Barcode Generator', icon: Barcode, title: 'Free Barcode Generator' },
  { href: '/barcode-scanner/', label: 'Barcode Scanner', icon: ScanLine, title: 'Free Barcode Scanner' },
  { href: '/barcode-embed/', label: 'Barcode Embed', icon: Code2, title: 'Free Barcode Embed Widget' },
  { href: '/barcode-lookup/', label: 'Barcode Lookup', icon: Search, title: 'Free Barcode Lookup' },
  { href: '/bulk-barcode/', label: 'Bulk Barcode', icon: Layers, title: 'Free Bulk Barcode Generator' },
  { href: '/barcode-labels/', label: 'Barcode Labels', icon: FileDown, title: 'Free Barcode Label Generator' },
  { href: '/check-digit-calculator/', label: 'Check Digit', icon: Calculator, title: 'Free Check Digit Calculator' },
  { href: '/gs1-prefix-lookup/', label: 'GS1 Lookup', icon: Globe, title: 'Free GS1 Prefix Lookup' },
  { href: '/barcode-validator/', label: 'Validator', icon: ShieldCheck, title: 'Free Barcode Validator' },
  { href: '/sscc-generator/', label: 'SSCC-18', icon: Package, title: 'Free SSCC-18 Generator' },
  { href: '/gs1-digital-link/', label: 'GS1 Digital Link', icon: Link2, title: 'Free GS1 Digital Link' },
  { href: '/zpl-generator/', label: 'ZPL Generator', icon: Code2, title: 'Free ZPL Generator' },
  { href: '/barcode-verifier/', label: 'Verifier', icon: Gauge, title: 'Free Barcode Verifier' },
];

const CALCULATOR_TOOLS_NAV: ToolItem[] = [
  { href: '/basic-calculator/', label: 'Basic', icon: Calculator, title: 'Free Basic Calculator' },
  { href: '/scientific-calculator/', label: 'Scientific', icon: FunctionSquare, title: 'Free Scientific Calculator' },
  { href: '/percentage-calculator/', label: 'Percentage', icon: Percent, title: 'Free Percentage Calculator' },
  { href: '/bmi-calculator/', label: 'BMI', icon: Scale, title: 'Free BMI Calculator' },
  { href: '/mortgage-calculator/', label: 'Mortgage', icon: Landmark, title: 'Free Mortgage Calculator' },
  { href: '/loan-calculator/', label: 'Loan', icon: DollarSign, title: 'Free Loan Calculator' },
  { href: '/auto-loan-calculator/', label: 'Auto Loan', icon: Car, title: 'Free Auto Loan Calculator' },
  { href: '/compound-interest-calculator/', label: 'Compound Interest', icon: TrendingUp, title: 'Free Compound Interest Calculator' },
  { href: '/roi-calculator/', label: 'ROI', icon: TrendingUp, title: 'Free ROI Calculator' },
  { href: '/income-calculator/', label: 'Income Tax', icon: Receipt, title: 'Free Income Tax Calculator' },
  { href: '/salary-calculator/', label: 'Salary', icon: Wallet, title: 'Free Salary Calculator' },
  { href: '/tip-calculator/', label: 'Tip', icon: Receipt, title: 'Free Tip Calculator' },
  { href: '/discount-calculator/', label: 'Discount', icon: BadgePercent, title: 'Free Discount Calculator' },
  { href: '/sales-tax-calculator/', label: 'Sales Tax', icon: BadgePercent, title: 'Free Sales Tax Calculator' },
  { href: '/markup-calculator/', label: 'Markup', icon: Tag, title: 'Free Markup Calculator' },
  { href: '/retirement-calculator/', label: 'Retirement', icon: PiggyBank, title: 'Free Retirement Calculator' },
  { href: '/age-calculator/', label: 'Age', icon: CalendarDays, title: 'Free Age Calculator' },
  { href: '/date-calculator/', label: 'Date', icon: CalendarDays, title: 'Free Date Calculator' },
  { href: '/time-card-calculator/', label: 'Time Card', icon: Clock, title: 'Free Time Card Calculator' },
  { href: '/gpa-calculator/', label: 'GPA', icon: GraduationCap, title: 'Free GPA Calculator' },
  { href: '/fraction-calculator/', label: 'Fraction', icon: Divide, title: 'Free Fraction Calculator' },
  { href: '/quadratic-equation-calculator/', label: 'Quadratic', icon: FunctionSquare, title: 'Free Quadratic Equation Calculator' },
  { href: '/statistics-calculator/', label: 'Statistics', icon: BarChart3, title: 'Free Statistics Calculator' },
  { href: '/fuel-cost-calculator/', label: 'Fuel Cost', icon: Fuel, title: 'Free Fuel Cost Calculator' },
  { href: '/square-footage-calculator/', label: 'Square Footage', icon: Ruler, title: 'Free Square Footage Calculator' },
  { href: '/concrete-calculator/', label: 'Concrete', icon: Hammer, title: 'Free Concrete Calculator' },
  { href: '/unit-converter/', label: 'Unit Converter', icon: Ruler, title: 'Free Unit Converter' },
];

const IMAGE_TOOLS_NAV: ToolItem[] = [
  { href: '/image-resizer/', label: 'Resizer', icon: Maximize, title: 'Free Image Resizer' },
  { href: '/image-cropper/', label: 'Cropper', icon: Crop, title: 'Free Image Cropper' },
  { href: '/image-rotator/', label: 'Rotator', icon: RotateCw, title: 'Free Image Rotator' },
  { href: '/image-flipper/', label: 'Flipper', icon: FlipHorizontal, title: 'Free Image Flipper' },
  { href: '/bulk-image-resizer/', label: 'Bulk Resizer', icon: Images, title: 'Free Bulk Image Resizer' },
  { href: '/image-to-pixel/', label: 'Pixel Art', icon: Grid3x3, title: 'Free Image to Pixel Art' },
  { href: '/image-to-bw/', label: 'B&W', icon: Contrast, title: 'Free B&W Converter' },
  { href: '/image-to-blur/', label: 'Blur', icon: Aperture, title: 'Free Image Blur' },
  { href: '/image-upscaler/', label: 'Upscaler', icon: Maximize, title: 'Free Image Upscaler' },
  { href: '/image-to-oil-painting/', label: 'Oil Painting', icon: Brush, title: 'Free Oil Painting' },
  { href: '/image-to-pdf/', label: 'Image→PDF', icon: FileText, title: 'Free Image to PDF' },
  { href: '/image-watermark/', label: 'Watermark', icon: Type, title: 'Free Image Watermark' },
  { href: '/image-border/', label: 'Border', icon: Square, title: 'Free Image Border' },
  { href: '/image-color-picker/', label: 'Color Picker', icon: Pipette, title: 'Free Color Picker' },
  { href: '/image-combiner/', label: 'Combiner', icon: Layers, title: 'Free Image Combiner' },
  { href: '/image-collage/', label: 'Collage', icon: LayoutGrid, title: 'Free Image Collage' },
  { href: '/image-splitter/', label: 'Splitter', icon: Grid3x3, title: 'Free Image Splitter' },
  { href: '/image-exif-remover/', label: 'EXIF Remover', icon: ShieldCheck, title: 'Free EXIF Remover' },
  { href: '/image-exif-viewer/', label: 'EXIF Viewer', icon: Camera, title: 'Free EXIF Viewer' },
];

const GENERATOR_TOOLS_NAV: ToolItem[] = [
  { href: '/password-generator/', label: 'Password', icon: KeyRound, title: 'Free Password Generator' },
  { href: '/passphrase-generator/', label: 'Passphrase', icon: ShieldCheck, title: 'Free Passphrase Generator' },
  { href: '/uuid-generator/', label: 'UUID', icon: Fingerprint, title: 'Free UUID Generator' },
  { href: '/hash-generator/', label: 'Hash', icon: Hash, title: 'Free Hash Generator' },
  { href: '/color-palette-generator/', label: 'Color Palette', icon: Palette, title: 'Free Color Palette Generator' },
  { href: '/css-gradient-generator/', label: 'CSS Gradient', icon: Blend, title: 'Free CSS Gradient Generator' },
  { href: '/box-shadow-generator/', label: 'Box Shadow', icon: Square, title: 'Free Box Shadow Generator' },
  { href: '/lorem-ipsum-generator/', label: 'Lorem Ipsum', icon: AlignLeft, title: 'Free Lorem Ipsum Generator' },
  { href: '/base64-encoder-decoder/', label: 'Base64', icon: Binary, title: 'Free Base64 Encoder/Decoder' },
  { href: '/url-encoder-decoder/', label: 'URL Encoder', icon: Link, title: 'Free URL Encoder/Decoder' },
  { href: '/slug-generator/', label: 'Slug', icon: Link2, title: 'Free Slug Generator' },
  { href: '/text-case-converter/', label: 'Text Case', icon: Type, title: 'Free Text Case Converter' },
  { href: '/dummy-data-generator/', label: 'Dummy Data', icon: Database, title: 'Free Dummy Data Generator' },
  { href: '/robots-txt-generator/', label: 'Robots.txt', icon: Bot, title: 'Free Robots.txt Generator' },
  { href: '/meta-tag-generator/', label: 'Meta Tags', icon: Tag, title: 'Free Meta Tag Generator' },
];

const PDF_TOOLS_NAV: ToolItem[] = [
  { href: '/pdf/', label: 'View All PDF Tools', icon: FileText, title: 'Free PDF Tools — 22 Browser-Based Tools' },
  { href: '/pdf-merger/', label: 'Merger', icon: Merge, title: 'Free PDF Merger Online' },
  { href: '/pdf-splitter/', label: 'Splitter', icon: Scissors, title: 'Free PDF Splitter Online' },
  { href: '/pdf-compressor/', label: 'Compressor', icon: Minimize2, title: 'Free PDF Compressor Online' },
  { href: '/pdf-rotator/', label: 'Rotator', icon: RotateCw, title: 'Free PDF Rotator Online' },
  { href: '/pdf-crop/', label: 'Crop', icon: Crop, title: 'Free PDF Crop Online' },
  { href: '/pdf-watermark/', label: 'Watermark', icon: Droplets, title: 'Free PDF Watermark Online' },
  { href: '/pdf-page-numbers/', label: 'Page Numbers', icon: Hash, title: 'Free PDF Page Numbers Online' },
  { href: '/pdf-page-remover/', label: 'Page Remover', icon: Trash2, title: 'Free PDF Page Remover Online' },
  { href: '/pdf-page-reorder/', label: 'Page Reorder', icon: ArrowUpDown, title: 'Free PDF Page Reorder Online' },
  { href: '/pdf-protect/', label: 'Protect', icon: Lock, title: 'Free PDF Password Protect Online' },
  { href: '/pdf-unlock/', label: 'Unlock', icon: Unlock, title: 'Free PDF Unlock Online' },
  { href: '/pdf-to-jpg/', label: 'PDF→JPG', icon: FileImage, title: 'Free PDF to JPG Converter' },
  { href: '/jpg-to-pdf/', label: 'JPG→PDF', icon: FileText, title: 'Free JPG to PDF Converter' },
  { href: '/pdf-to-html/', label: 'PDF→HTML', icon: Code2, title: 'Free PDF to HTML Converter' },
  { href: '/html-to-pdf/', label: 'HTML→PDF', icon: FileCode, title: 'Free HTML to PDF Converter' },
  { href: '/pdf-to-markdown/', label: 'PDF→Markdown', icon: Braces, title: 'Free PDF to Markdown Converter' },
  { href: '/pdf-metadata/', label: 'Metadata', icon: Info, title: 'Free PDF Metadata Editor' },
  { href: '/pdf-organizer/', label: 'Organizer', icon: LayoutGrid, title: 'Free PDF Organizer Online' },
  { href: '/pdf-redact/', label: 'Redact', icon: EyeOff, title: 'Free PDF Redaction Online' },
  { href: '/pdf-compare/', label: 'Compare', icon: GitCompareArrows, title: 'Free PDF Compare Online' },
  { href: '/pdf-extract-pages/', label: 'Extract Pages', icon: FileInput, title: 'Free PDF Extract Pages Online' },
  { href: '/pdf-add-text/', label: 'Add Text', icon: Type, title: 'Free Add Text to PDF Online' },
];

// ─── Reusable category dropdown for the header ───────────────────────────────
// To add a new category: create a ToolItem[] array + add a <CategoryDropdown> in the nav
function CategoryDropdown({ label, icon: Icon, items, currentPath }: { label: string; icon: React.ElementType; items: ToolItem[]; currentPath: string | null }) {
  const isActive = items.some(t => t.href === currentPath);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] ${
            isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="whitespace-nowrap">{label}</span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 max-h-[60vh] overflow-y-auto">
        {items.map((tool) => {
          const ToolIcon = tool.icon;
          const active = currentPath === tool.href;
          return (
            <DropdownMenuItem key={tool.href} asChild className="gap-2 cursor-pointer">
              <a href={tool.href} title={tool.title}>
                <ToolIcon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{tool.label}</span>
                {active && <Check className="h-3.5 w-3.5 text-primary" />}
              </a>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Theme Toggle ─────────────────────────────────────────────────────────────

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg">
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent">
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-[transform,opacity] dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-[transform,opacity] dark:rotate-0 dark:scale-100" />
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

// ─── Tool nav items (the 6 actual tools) ──────────────────────────────────────

const TOOL_NAV_ITEMS: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'expiry'];

// 3 most-used QR tools shown directly in the header (mode-switched).
// The other 4 QR tools live in the Mobile drawer; category dropdowns (Barcode,
// Calculators, Image Tools, Generators) cover all other tool categories.
const QUICK_TOOLS: AppMode[] = ['single', 'customize', 'bulk'];

// ─── App Header (always visible) ──────────────────────────────────────────────

// ─── Animated Hamburger (3-line → X) ────────────────────────────────────
// Pure CSS/transform animation. GPU-composited, zero layout thrashing.
// No debounce — instant response for buttery feel.

function AnimatedHamburger({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="lg:hidden h-11 w-11 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center active:scale-[0.93] transition-transform duration-75 touch-manipulation"
      style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
      aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={isOpen}
    >
      <span className="relative h-[18px] w-5" style={{ willChange: 'transform' }}>
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '1px',
            transform: isOpen ? 'translateY(8px) rotate(45deg)' : 'translateY(0) rotate(0deg)',
            transition: 'transform 180ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        />
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '8px',
            transform: isOpen ? 'scaleX(0)' : 'scaleX(1)',
            opacity: isOpen ? 0 : 1,
            transition: 'transform 150ms cubic-bezier(0.4, 0, 0.2, 1), opacity 120ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform, opacity',
            backfaceVisibility: 'hidden',
          }}
        />
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '15px',
            transform: isOpen ? 'translateY(-8px) rotate(-45deg)' : 'translateY(0) rotate(0deg)',
            transition: 'transform 180ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        />
      </span>
    </button>
  );
}

// ─── GPU-Accelerated Mobile Navigation Drawer ────────────────────────────
// Custom replacement for Radix Sheet. Uses pure transform + opacity (GPU-composited)
// for buttery 60fps animation on mobile. No focus trap, no scroll lock, no Portal —
// those are what make Radix Dialog feel laggy/stuttery.

function MobileNavDrawer({
  isOpen,
  onClose,
  mode,
  onNavClick,
  currentPath,
}: {
  isOpen: boolean;
  onClose: () => void;
  mode: AppMode;
  onNavClick: (toolMode: AppMode) => void;
  currentPath: string | null;
}) {
  const isHome = mode === 'home';
  // Track animation state to prevent premature DOM removal
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const prevOpenRef = useRef(false);

  // Lock scroll on the inner container while drawer is open
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (isOpen && !wasOpen) {
      // Opening: lock scroll, mount immediately, then animate in on next frame
      lockScroll();
      startTransition(() => setIsVisible(true));
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsAnimating(true));
      });
    } else if (!isOpen && wasOpen) {
      // Closing: unlock scroll, animate out, then unmount after animation completes
      unlockScroll();
      startTransition(() => setIsAnimating(false));
    }
  }, [isOpen, lockScroll, unlockScroll]);

  // Unmount after close animation finishes
  const handleTransitionEnd = useCallback(() => {
    if (!isAnimating && !isOpen) {
      setIsVisible(false);
    }
  }, [isAnimating, isOpen]);

  const handleNavClick = useCallback((toolMode: AppMode) => {
    // Apply mode switch INSTANTLY — no waiting for drawer animation
    onNavClick(toolMode);
    // Just close — the useEffect will handle isAnimating=false
    onClose();
  }, [onNavClick, onClose]);

  if (!isVisible) return null;

  return (
    <>
      {/* Overlay — pure opacity transition (GPU-composited) */}
      <div
        onClick={handleNavClick.bind(null, mode)}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 40,
          backgroundColor: 'rgba(0,0,0,0.4)',
          opacity: isAnimating ? 1 : 0,
          transition: 'opacity 160ms cubic-bezier(0.4, 0, 0.2, 1)',
          willChange: 'opacity',
          backfaceVisibility: 'hidden',
        }}
        aria-hidden="true"
      />
      {/* Drawer panel — pure translateX (GPU-composited) */}
      <nav
        onTransitionEnd={handleTransitionEnd}
        className="fixed inset-y-0 right-0 z-50 h-full w-64 max-h-dvh bg-background border-l border-border/40 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain"
        style={{
          // Animation-only inline styles — kept for GPU-composited transform/opacity.
          // All static visual properties (position, size, bg, border, padding,
          // overflow) moved to Tailwind classes above to match ContentPageShell.
          // Transform direction flipped to translateX(100%) since the drawer is
          // now anchored right-0 (was left:0 with translateX(-100%)).
          transform: isAnimating ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 200ms cubic-bezier(0.32, 0.72, 0, 1), box-shadow 200ms ease',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          boxShadow: isAnimating ? '-4px 0 24px rgba(0,0,0,0.15)' : 'none',
          // Layout (not in ContentPageShell because ContentPageShell has no
          // fixed header/home-link — kept inline for the inner flex layout).
          display: 'flex',
          flexDirection: 'column',
        }}
        aria-label="Mobile navigation"
      >
        {/* Header */}
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <div style={{ display: 'flex', height: '32px', width: '32px', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', backgroundColor: 'var(--primary)', flexShrink: 0 }}>
            <QrCode style={{ height: '16px', width: '16px', color: 'var(--primary-foreground)' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--foreground)', lineHeight: 1 }}>
              QREndlessPro
            </span>
            <span style={{ fontSize: '10px', color: 'var(--primary)', fontWeight: 600, lineHeight: '1.2', opacity: 0.7 }}>qrendless.pro</span>
          </div>
        </div>

        {/* Home link — v16: instant nav (handleNavClick('home')) instead of full reload */}
        <div style={{ padding: '12px' }}>
          <a
            href="/"
            onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              handleNavClick('home' as AppMode);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              width: '100%',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 500,
              backgroundColor: isHome ? 'var(--primary)' : 'transparent',
              color: isHome ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
              border: 'none',
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              transition: 'background-color 100ms ease',
              textDecoration: 'none',
            }}
          >
            <HomeIcon style={{ height: '20px', width: '20px' }} />
            <span>Home</span>
          </a>
        </div>

        {/* QR Tools section header */}
        <div style={{ padding: '0 12px 4px' }}>
          <p style={{ padding: '0 12px', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', margin: 0 }}>QR Tools</p>
        </div>
        {/* Scrollable area: QR tools (mode-switched) + category sections */}
        <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto' }}>
          {/* QR Tools list — mode-switched (kept as-is) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {TOOL_NAV_ITEMS.map((toolMode) => {
              const toolMeta = TOOL_META[toolMode];
              const ToolIcon = toolMeta.icon;
              const isActive = mode === toolMode;
              return (
                <a
                  key={toolMode}
                  href={MODE_PATH[toolMode]}
                  onClick={(e: React.MouseEvent<HTMLAnchorElement>) => { e.preventDefault(); handleNavClick(toolMode); }}
                  title={toolMeta.title}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: '100%',
                    borderRadius: '12px',
                    padding: '12px',
                    fontSize: '14px',
                    fontWeight: 500,
                    backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                    color: isActive ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                    border: 'none',
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                    WebkitTapHighlightColor: 'transparent',
                    transition: 'background-color 100ms ease',
                    textDecoration: 'none',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    height: '32px',
                    width: '32px',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px',
                    flexShrink: 0,
                    backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : 'var(--accent)',
                  }}>
                    <ToolIcon style={{ height: '16px', width: '16px' }} />
                  </div>
                  <span>{toolMeta.label}</span>
                </a>
              );
            })}
          </div>

          {/* Barcode category */}
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Barcode</p>
            <div className="grid grid-cols-2 gap-1.5">
              {BARCODE_TOOLS_NAV.map((t) => {
                const I = t.icon;
                const active = currentPath === t.href;
                return (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Calculators category */}
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Calculators</p>
            <div className="grid grid-cols-2 gap-1.5">
              {CALCULATOR_TOOLS_NAV.map((t) => {
                const I = t.icon;
                const active = currentPath === t.href;
                return (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Image Tools category */}
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Image Tools</p>
            <div className="grid grid-cols-2 gap-1.5">
              {IMAGE_TOOLS_NAV.map((t) => {
                const I = t.icon;
                const active = currentPath === t.href;
                return (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Generators category */}
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Generators</p>
            <div className="grid grid-cols-2 gap-1.5">
              {GENERATOR_TOOLS_NAV.map((t) => {
                const I = t.icon;
                const active = currentPath === t.href;
                return (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* PDF Tools category */}
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">PDF Tools</p>
            <div className="grid grid-cols-2 gap-1.5">
              {PDF_TOOLS_NAV.map((t) => {
                const I = t.icon;
                const active = currentPath === t.href;
                return (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    <I className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

      </nav>
    </>
  );
}

function AppHeader() {
  const mode = useModeStore((s) => s.mode);
  const setMode = useModeStore((s) => s.setMode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ── Active path for category dropdown highlighting ──
  // SSR-safe (null on first render, set via queueMicrotask on mount).
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  useEffect(() => {
    queueMicrotask(() => setCurrentPath(window.location.pathname));
  }, []);

  // ── Global persistence buttons (My Designs / History) ──
  const handleOpenMyDesigns = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  }, []);
  const handleOpenHistory = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  }, []);

  // Desktop: immediate mode switch
  const handleDesktopNavClick = useCallback((toolMode: AppMode) => {
    const currentMode = useModeStore.getState().mode;

    // Same-mode click: just scroll to top
    if (toolMode === currentMode) {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    // v14: Clear ALL tool states before switching (prevents stuck/2-click issue)
    useQRStore.getState().setSelectedCategory(null);
    useQRStore.getState().setStep('choose-type');
    useQRStore.getState().setShowCategoryGrid(true);
    useBulkStore.getState().setSelectedCategory(null);
    useBulkStore.getState().setStep('choose-type');
    useCustomizeStore.getState().setSelectedCategory(null);
    useCustomizeStore.getState().setStep('choose-type');

    const prevModePath = MODE_PATH[currentMode] || '/';
    saveScrollPosition(prevModePath);
    setMode(toolMode);

    // v17: Use window.history.pushState instead of router.push for INSTANT
    // cross-tool navigation. router.push fetches a new RSC payload from the
    // server, which causes a ~200ms re-mount of AppPageShell and a visible
    // "blink" (home page content flashes before tool content settles).
    // pushState just updates the URL bar — no RSC fetch, no re-mount. The
    // existing AppPageShell reacts to the Zustand mode change and renders
    // the new tool instantly. SEO is preserved because each URL is a real,
    // crawlable route (Googlebot gets the full RSC payload on direct visit).
    const targetPath = MODE_PATH[toolMode];
    if (targetPath && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    if (toolMode === 'customize') loadCustomizeFonts();
  }, [setMode]);

  // Mobile: INSTANT mode switch + close drawer simultaneously.
  const handleMobileNavClick = useCallback((toolMode: AppMode) => {
    const currentMode = useModeStore.getState().mode;
    if (toolMode === currentMode) {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    // v14: Clear ALL tool states before switching
    useQRStore.getState().setSelectedCategory(null);
    useQRStore.getState().setStep('choose-type');
    useQRStore.getState().setShowCategoryGrid(true);
    useBulkStore.getState().setSelectedCategory(null);
    useBulkStore.getState().setStep('choose-type');
    useCustomizeStore.getState().setSelectedCategory(null);
    useCustomizeStore.getState().setStep('choose-type');

    const prevModePath = MODE_PATH[currentMode] || '/';
    saveScrollPosition(prevModePath);
    setMode(toolMode);
    setMobileMenuOpen(false);

    // v17: pushState for instant nav (no RSC fetch, no re-mount blink)
    const targetPath = MODE_PATH[toolMode];
    if (targetPath && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    if (toolMode === 'customize') loadCustomizeFonts();
  }, [setMode]);

  return (
    <Fragment>
    <header className="shrink-0 w-full bg-background/95 border-b border-border/40 z-50 pt-[max(0px,env(safe-area-inset-top))]" style={{ contain: 'style paint' }}>
      <div className="flex h-14 sm:h-14 w-full items-center px-2 sm:px-4 lg:px-6 xl:px-8 gap-1 sm:gap-3">
        {/* Brand / Home link — v16: instant nav (setMode + router.push) instead of
            full-page reload. Same pattern as tool clicks: sync state first for
            instant UI, then router.push for URL/SEO. Eliminates the visible
            "flash" of a full page reload. */}
        <a
          href="/"
          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
            // Allow modifier-clicks (cmd/ctrl, middle-click) to open in new tab
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            const currentMode = useModeStore.getState().mode;
            if (currentMode === 'home') {
              // Already home — just scroll to top
              const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
              if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              return;
            }
            // v14: Clear ALL tool states before going home
            useQRStore.getState().setSelectedCategory(null);
            useQRStore.getState().setStep('choose-type');
            useQRStore.getState().setShowCategoryGrid(true);
            useBulkStore.getState().setSelectedCategory(null);
            useBulkStore.getState().setStep('choose-type');
            useCustomizeStore.getState().setSelectedCategory(null);
            useCustomizeStore.getState().setStep('choose-type');
            saveScrollPosition(MODE_PATH[currentMode] || '/');
            setMode('home');
            // v17: pushState for instant home nav (no RSC fetch, no blink)
            if (window.location.pathname !== '/') {
              window.history.pushState({}, '', '/');
            }
          }}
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

        {/* ── Desktop navigation: QR quick tools + category dropdowns ── */}
        <nav className="hidden lg:flex items-center gap-1 ml-4" role="navigation" aria-label="Tool navigation">
          {/* QR Tools dropdown — all 7 QR tools */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-transform duration-100 active:scale-[0.97] ${
                ['single','customize','bulk','scanner','converter','decoder','expiry'].includes(mode)
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`}>
                <QrCode className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">QR Tools</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 max-h-[60vh] overflow-y-auto">
              {/* Mode-switched QR tools (Generator, Customize, Bulk QR) */}
              {QUICK_TOOLS.map((toolMode) => {
                const toolMeta = TOOL_META[toolMode];
                const ToolIcon = toolMeta.icon;
                const isActive = mode === toolMode;
                return (
                  <DropdownMenuItem key={toolMode} asChild className="gap-2 cursor-pointer">
                    <a href={MODE_PATH[toolMode]} title={toolMeta.title}
                      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => { e.preventDefault(); handleDesktopNavClick(toolMode); }}>
                      <ToolIcon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{toolMeta.label}</span>
                      {isActive && <Check className="h-3.5 w-3.5 text-primary" />}
                    </a>
                  </DropdownMenuItem>
                );
              })}
              {/* Other QR tools (external pages) */}
              <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                <a href="/qr-scanner/" title="Free QR Code Scanner">
                  <ScanLine className="h-4 w-4 shrink-0" />
                  <span className="flex-1">Scanner</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                <a href="/qr-enhancer/" title="Free QR Code Enhancer">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span className="flex-1">Enhancer</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                <a href="/qr-decoder/" title="Free QR Code Decoder">
                  <Code2 className="h-4 w-4 shrink-0" />
                  <span className="flex-1">Decoder</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                <a href="/qr-expiry-checker/" title="Free QR Code Expiry Checker">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span className="flex-1">Expiry Checker</span>
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Category dropdowns — same as ContentPageShell */}
          <CategoryDropdown label="Barcode" icon={Barcode} items={BARCODE_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Calculators" icon={Calculator} items={CALCULATOR_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Image Tools" icon={Maximize} items={IMAGE_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Generators" icon={KeyRound} items={GENERATOR_TOOLS_NAV} currentPath={currentPath} />

          {/* PDF Tools dropdown — consistent with other categories */}
          <CategoryDropdown label="PDF Tools" icon={FileText} items={PDF_TOOLS_NAV} currentPath={currentPath} />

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
    {/* ── GPU-Accelerated Mobile Navigation Drawer ── */}
    {/* Rendered OUTSIDE <header> because header has `contain: layout style paint` 
        which clips position:fixed children to the header's bounds. */}
    <MobileNavDrawer
      isOpen={mobileMenuOpen}
      onClose={() => setMobileMenuOpen(false)}
      mode={mode}
      onNavClick={handleMobileNavClick}
      currentPath={currentPath}
    />
    </Fragment>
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

  // Scroll event forwarder: ensures both mouse-wheel AND touch scrolling work
  // even when the root container has overflow:hidden which can swallow events
  // before they reach the inner scroll container. Also handles nested elements
  // inside the scroll container that have overflow:hidden/overflow-x-auto which
  // can "steal" touch events from the parent scroll container on mobile.
  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const root = scrollEl.closest('[data-scroll-root]') as HTMLElement | null;
    if (!root) return;

    // ─── Cached blocker check ─────────────────────────────────────────────
    // Uses WeakMap cache to avoid getComputedStyle + layout reads on every
    // scroll frame. After the first touch per unique element, all subsequent
    // frames are zero-layout-read O(1) lookups.
    const isBlocker = (el: HTMLElement) =>
      cachedIsNestedScrollBlocker(el, scrollEl, root, Date.now());

    // Set up MutationObserver to invalidate cache on DOM changes
    const cleanupCacheObserver = setupBlockerCacheInvalidation(scrollEl);

    // --- Wheel event forwarding (desktop mouse scroll) ---
    const onWheel = (e: WheelEvent) => {
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // When an overlay (legal page, dialog, drawer) locks the scroll container
      // by setting overflow:hidden via useScrollLock(), skip ALL event
      // interception. The locked container must not receive forwarded scroll,
      // and calling e.preventDefault() would block overlays' own scroll.
      //
      // Key insight: a position:fixed overlay (e.g. LegalPageOverlay) is a
      // DOM child of the scroll container even though it visually escapes via
      // fixed positioning. So isOutside=false for wheel events inside the
      // overlay. We must check the lock state FIRST, before any other logic.
      // Checking inline style is O(1) — no layout thrash.
      if (scrollEl.style.overflow === 'hidden') return;

      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const target = e.target as HTMLElement;
      // Forward if target is outside scroll container OR on a nested scroll blocker
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocked = !isOutside && isBlocker(target);
      if (!isOutside && !isBlocked) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      if (e.deltaY < 0 && atTop) return;
      if (e.deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += e.deltaY;
      e.preventDefault();
    };

    // --- Touch event forwarding (mobile touch scroll) ---
    // Mobile Safari/Chrome use touch events for scrolling, not wheel events.
    // Without this, overflow-hidden on the root kills touch scroll.
    let touchStartY = 0;
    let isTouchDragging = false;

    const onTouchStart = (e: TouchEvent) => {
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // When the scroll container is locked, don't intercept ANY touches.
      // Let them reach overlays (legal pages, dialogs, drawers).
      if (scrollEl.style.overflow === 'hidden') return;

      const target = e.target as HTMLElement;
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocked = !isOutside && isBlocker(target);
      // Intercept touches from outside the scroll container OR on nested blockers
      if (isOutside || isBlocked) {
        touchStartY = e.touches[0].clientY;
        isTouchDragging = true;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isTouchDragging) return;
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // If the container became locked during an active touch (e.g. overlay
      // opened mid-drag), stop intercepting and release the touch gesture
      // so the browser can route it to the overlay's scroll container.
      if (scrollEl.style.overflow === 'hidden') {
        isTouchDragging = false;
        return;
      }
      const touchY = e.touches[0].clientY;
      const deltaY = touchStartY - touchY;
      touchStartY = touchY;

      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      // Prevent overscroll: don't scroll past boundaries
      if (deltaY < 0 && atTop) return;
      if (deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += deltaY;
    };

    const onTouchEnd = () => {
      isTouchDragging = false;
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: true });
    root.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
      root.removeEventListener('touchend', onTouchEnd);
      cleanupCacheObserver();
    };
  }, []);

  return (
    <ScrollContainerProvider scrollRef={scrollRef}>
      <ScrollRootProvider scrollRef={scrollRef}>
        <div
          ref={scrollRef}
          className="relative flex-1 min-h-0 overflow-y-auto overscroll-y-contain"
        >
          <PremiumHomePage />
        </div>
      </ScrollRootProvider>
    </ScrollContainerProvider>
  );
}

// only adds the UI layer on top.
function PersistentTool({
  store,
  autoSaveKey,
  toolKey,
  scrollable = false,
  hideDraftBanner = false,
  children,
}: {
  store: AutoSaveStoreApi<unknown>;
  autoSaveKey: string;
  toolKey: string;
  scrollable?: boolean;
  hideDraftBanner?: boolean;
  children: React.ReactNode;
}) {
  const persistence = useAutoSaveRestore(store, autoSaveKey, { toolKey });
  return (
    <ToolPersistenceUI
      store={store}
      persistence={persistence}
      toolKey={toolKey}
      scrollable={scrollable}
      hideDraftBanner={hideDraftBanner}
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
  // v67: hideDraftBanner — scanner doesn't benefit from draft restoration
  // (scanning is transient, not a creative draft). Suppresses the amber banner.
  if (mode === 'scanner') {
    return (
      <PersistentTool
        store={useScannerStore as unknown as AutoSaveStoreApi<unknown>}
        autoSaveKey="qrendless-autosave-scanner"
        toolKey="scanner"
        scrollable
        hideDraftBanner
      >
        <ScannerLandingPage />
      </PersistentTool>
    );
  }

  // QR Generator: scrollable landing page with embedded generator + SEO content
  if (mode === 'single') {
    return (
      <PersistentTool
        store={useQRStore as unknown as AutoSaveStoreApi<unknown>}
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
        store={useBulkStore as unknown as AutoSaveStoreApi<unknown>}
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
        store={useCustomizeStore as unknown as AutoSaveStoreApi<unknown>}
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
          store={useConverterStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-enhance"
          toolKey="converter"
          scrollable
        >
          <EnhancerLandingPage />
        </PersistentTool>
      )}
      {mode === 'decoder' && (
        <PersistentTool
          store={useDecoderStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-decoder"
          toolKey="decoder"
          scrollable
        >
          <DecoderLandingPage />
        </PersistentTool>
      )}
      {mode === 'expiry' && (
        <PersistentTool
          store={useExpiryStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-expiry"
          toolKey="expiry"
          scrollable
          hideDraftBanner
        >
          <ExpiryCheckerLandingPage />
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
  home: 'https://qrendless.pro/',
  single: 'https://qrendless.pro/qr-generator/',
  bulk: 'https://qrendless.pro/bulk-qr/',
  customize: 'https://qrendless.pro/qr-customize/',
  scanner: 'https://qrendless.pro/qr-scanner/',
  converter: 'https://qrendless.pro/qr-enhancer/',
  decoder: 'https://qrendless.pro/qr-decoder/',
  expiry: 'https://qrendless.pro/qr-expiry-checker/',
  'print-sheet': 'https://qrendless.pro/bulk-qr/',
};

// Map each mode to its URL path — used for browser URL bar updates on tool switch
// This ensures the URL reflects the current tool, enabling:
//   • Users can bookmark/share specific tool URLs
//   • Browser back button works for tool navigation
//   • SEO: each tool has a unique crawlable URL
const MODE_PATH: Record<AppMode, string> = {
  home: '/',
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  expiry: '/qr-expiry-checker/',
  'print-sheet': '/bulk-qr/',
};

// Reverse mapping: URL path → mode (for popstate/back-button sync)
const PATH_TO_MODE: Record<string, AppMode> = Object.fromEntries(
  Object.entries(MODE_PATH).filter(([k]) => k !== 'home').map(([mode, path]) => [path, mode as AppMode])
) as Record<string, AppMode>;

// ─── Tool-specific SEO configs ──────────────────────────────────────────────
// Strategy: ilovepdf uses action-verb titles + tool names in description + use-case keywords
// Each mode gets a rich title, long description (150-160 chars), and comprehensive keywords
const TOOL_SEO: Record<AppMode, { title: string; description: string; keywords: string }> = {
  home: {
    title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
    description: 'Generate, scan, decode, enhance & bulk-create QR codes free. 1,421+ types, WiFi vCard UPI, 7 export formats. No sign-up, no watermarks, 100% browser-based.',
    keywords: 'free QR code generator, QR code scanner, QR code decoder, bulk QR code generator, QR code maker, QR code customizer, QR code enhancer, barcode scanner online, create QR code free, QREndlessPro, QR code toolkit, QR code no watermark, QR code no sign up, QR code browser-based, QR code offline',
  },
  single: {
    title: 'Free QR Code Generator — URL, WiFi, vCard & 1,421+ Types',
    description: 'Create free QR codes for URLs, WiFi, vCards, UPI payments & 1,421+ types. 7 export formats. No sign-up, no watermarks, 100% browser-based.',
    keywords: 'QR code generator, free QR code maker, URL QR code, WiFi QR code, vCard QR code, UPI QR code, email QR code, SMS QR code, phone QR code, geo QR code, QR code creator, make QR code, create QR code free, QR code no watermark, QR code PNG, QR code SVG, QR code PDF, QR code for business card, QR code for restaurant menu, QR code for real estate, QR code for marketing, QR code for event ticket, QR code for payment, 1459 QR types',
  },
  bulk: {
    title: 'Bulk QR Code Generator: Create 5,000+ Codes with Grid PDFs',
    description: 'Generate up to 5,000 QR codes at once. Print-ready Grid PDFs, CSV import, sequential numbering, ZIP download. Free & browser-based.',
    keywords: 'bulk QR code generator, batch QR code maker, multiple QR code generator, QR code grid PDF, print QR codes with labels, QR code sticker printer, CSV QR code generator, UTM QR generator, QR code sequencer, batch QR code download, QR code ZIP download, bulk QR codes for restaurants, bulk QR codes for marketing, bulk QR codes for real estate, bulk QR codes for hotels, bulk QR codes for healthcare, bulk QR codes for education, bulk WiFi QR codes, bulk UPI QR codes, bulk vCard QR codes, 5000 QR codes, QR code batch generator',
  },
  customize: {
    title: 'QR Code Customizer: Add Logo, Colors, Gradients & Frames',
    description: 'Customize QR codes with brand colors, logo, gradients, frames & 35+ fonts. Export PNG, SVG, PDF. Free, no sign-up, no watermarks.',
    keywords: 'QR code customizer, custom QR code design, QR code with logo, colored QR code, branded QR code, QR code with gradient, QR code with frame, QR code designer, QR code branding, QR code colors, QR code dot style, QR code finder pattern, QR code with image, QR code maker with logo, branded QR code generator, QR code marketing, QR code for business, custom QR code free, QR code personalization',
  },
  scanner: {
    title: 'QR Code Scanner: Scan QR & Barcodes Free from Camera',
    description: 'Scan QR codes & barcodes from camera or images. 13+ formats, bulk scan, CSV export, PII masking. Free, no app needed, 100% browser-based.',
    keywords: 'QR code scanner, barcode scanner, scan QR code from image, camera QR scanner, bulk barcode scanner, QR code reader, barcode reader online, scan QR code free, QR code scanner camera, image QR scanner, EAN scanner, UPC scanner, Code 128 scanner, Data Matrix scanner, Aztec scanner, PDF417 scanner, bulk QR scanner, QR code scanner no sign up, QR code scanner browser, mobile QR scanner, online barcode reader free',
  },
  converter: {
    title: 'QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online',
    description: 'Free QR code enhancer online — fix blurry QR codes, upscale to 4K, boost error correction & quiet zones. Export PNG, SVG, PDF. No sign-up, browser-based.',
    keywords: 'QR code enhancer, fix blurry QR code, upscale QR code, QR code quality improver, QR code repair, enhance QR code resolution, QR code 4K, QR code error correction, QR code quiet zone, QR code print quality, improve QR code scanning, QR code sharpness, QR code super resolution, blurry QR fix, QR code enhancer free, QR code enhancer online, QR code quality checker',
  },
  decoder: {
    title: 'QR Code Decoder: Read Any QR, Export to 9 Formats Free',
    description: 'Decode any QR code or barcode from images. Export to JSON, Python, SVG & 6 more formats. Free, unlimited, no sign-up, 100% browser-based.',
    keywords: 'free QR code decoder, barcode decoder online free, decode QR code from image, QR code to JSON, QR code to Python, QR code to JavaScript, QR code to SVG, QR code to HTML, QR code to CSS, QR code to Markdown, QR code to Base64, vCard QR decoder, WiFi QR decoder, URL parser from QR code, decode Data Matrix online, decode Aztec code online, decode PDF417 online, EAN-13 decoder, Code 128 decoder, Code 39 decoder, UPC-A decoder, barcode to code converter, read all barcode types free, decode any QR code free, free unlimited QR code reader, QR code content extractor, vCard parser online, WiFi password from QR code',
  },
  expiry: {
    title: 'QR Code Expiry Checker — Is My QR Code Static or Dynamic?',
    description: 'Free QR code expiry checker — upload any QR code image and find out if it is static (never expires) or dynamic (may expire). 100% browser-based, no sign-up, instant results.',
    keywords: 'QR code expiry checker, check if QR code expires, static vs dynamic QR code, QR code expiration test, does my QR code expire, QR code type checker, free QR code checker, QR code status checker',
  },
  'print-sheet': {
    title: 'Bulk QR Code Generator — Print Sheet',
    description: 'Generate bulk QR codes with print-ready grid layouts.',
    keywords: 'bulk QR, print sheet, QR grid',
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

    // Helper: set or create a meta tag
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Update core meta tags
    setMeta('name', 'description', seo.description);
    setMeta('name', 'keywords', seo.keywords);

    // ─── Dublin Core removed — ilovepdf/smallpdf don't use them. Bing uses og: tags now. ───

    // ─── OpenGraph tags (full set like ilovepdf) ───
    const canonicalUrl = MODE_CANONICAL[mode];
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'QREndlessPro');
    setMeta('property', 'og:locale', 'en_US');
    setMeta('property', 'og:image', 'https://qrendless.pro/og-image.png');

    // ─── Twitter Card tags (full set like ilovepdf) ───
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);
    setMeta('name', 'twitter:site', '@QREndlessPro');
    setMeta('name', 'twitter:image', 'https://qrendless.pro/og-image.png');

    // ─── Update canonical link — unique per tool mode ───
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // ─── hreflang — self-referencing for en (helps Google understand language) ───
    let hreflang = document.querySelector('link[rel="alternate"][hreflang="en"]');
    if (!hreflang) {
      hreflang = document.createElement('link');
      hreflang.setAttribute('rel', 'alternate');
      hreflang.setAttribute('hreflang', 'en');
      document.head.appendChild(hreflang);
    }
    hreflang.setAttribute('href', canonicalUrl);
  }, [mode, seo.title, seo.description, seo.keywords]);

  return null; // No visual output
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppPageShell({ initialMode, initialCategory, initialType }: { initialMode?: AppMode; initialCategory?: number; initialType?: number }) {
  // ════════════════════════════════════════════════════════════════════════════
  // v16 SYNC INITIALIZATION (eliminates "2 blinks" navigation bug)
  // ────────────────────────────────────────────────────────────────────────────
  // Previously: mode was set synchronously, but category & type were set in
  // useEffect (which runs AFTER first paint). This caused the FIRST render to
  // show SingleCategoryGrid (selectedCategoryId=null) and only the SECOND
  // render (after useEffect fired) to show TypeList — a visible "blink".
  //
  // Now: ALL three (mode, category, type) are set SYNCHRONOUSLY during render,
  // BEFORE any useStore() read. The first render already uses the correct
  // state → no blink.
  //
  // We use a ref to track which (mode, category, type) we've initialized for,
  // so we only run setState when props actually change (cross-route nav).
  // ════════════════════════════════════════════════════════════════════════════
  const initSignatureRef = useRef<string>('');

  // Compute a signature so we only re-init when props actually change.
  // CRITICAL: All sync init (mode + category + type) MUST be inside this
  // signature check. If mode sync runs on EVERY render, then when the user
  // clicks the brand link → setMode('home') → AppPageShell re-renders (due
  // to useModeStore subscription) → the OLD initialMode prop is still
  // 'single' → my sync would REVERT the mode back to 'single'. This was
  // the v16 blink/revert bug. Now: sync only runs when props actually
  // change (i.e., when navigating to a new route).
  const initSignature = `${initialMode || '-'}|${initialCategory ?? '-'}|${initialType ?? '-'}`;
  if (initSignatureRef.current !== initSignature) {
    initSignatureRef.current = initSignature;

    // ── Sync mode ──
    if (initialMode) {
      const currentMode = useModeStore.getState().mode;
      if (currentMode !== initialMode) {
        useModeStore.setState({ mode: initialMode });
      }
    }

    // ── Sync category across all 3 stores ──
    if (initialCategory != null) {
      // QR Generator store (setSelectedCategory equivalent)
      if (useQRStore.getState().selectedCategoryId !== initialCategory) {
        useQRStore.setState({
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
          showCategoryGrid: false,
        });
      }
      // Bulk QR store
      if (useBulkStore.getState().selectedCategoryId !== initialCategory) {
        useBulkStore.setState({
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
        });
      }
      // Customize store
      if (useCustomizeStore.getState().selectedCategoryId !== initialCategory) {
        useCustomizeStore.setState({
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
        });
      }
    } else if (initialMode === 'single' || initialMode === 'bulk' || initialMode === 'customize') {
      // Tool root URL (e.g., /qr-generator/) — show category grid for that tool
      if (initialMode === 'single') {
        const qr = useQRStore.getState();
        if (qr.selectedCategoryId !== null || qr.step !== 'choose-type' || !qr.showCategoryGrid) {
          useQRStore.setState({
            selectedCategoryId: null,
            selectedTypeId: null,
            step: 'choose-type',
            showCategoryGrid: true,
          });
        }
      } else if (initialMode === 'bulk') {
        const bulk = useBulkStore.getState();
        if (bulk.selectedCategoryId !== null) {
          useBulkStore.setState({
            selectedCategoryId: null,
            selectedTypeId: null,
          });
        }
      } else if (initialMode === 'customize') {
        const cust = useCustomizeStore.getState();
        if (cust.selectedCategoryId !== null) {
          useCustomizeStore.setState({
            selectedCategoryId: null,
            selectedTypeId: null,
          });
        }
      }
    }

    // ── Sync type across all 3 stores ──
    if (initialType != null) {
      // QR Generator store (setSelectedType + step='enter-data')
      if (useQRStore.getState().selectedTypeId !== initialType) {
        useQRStore.setState({
          selectedTypeId: initialType,
          step: 'enter-data',
          showCategoryGrid: false,
        });
      }
      // Bulk QR store
      if (useBulkStore.getState().selectedTypeId !== initialType) {
        useBulkStore.setState({
          selectedTypeId: initialType,
          step: 'bulk-data',
        });
      }
      // Customize store
      if (useCustomizeStore.getState().selectedTypeId !== initialType) {
        useCustomizeStore.setState({
          selectedTypeId: initialType,
          step: 'customize-data',
        });
      }
    }
  }

  // ── Auto-redirect to Customize mode when a share link is detected ──
  // Two formats:
  //   ?s=<id>        — server-side short link (D1), fetched by useShareLinkRestore
  //   #design=<lz>   — inline compressed design, decompressed by useShareLinkRestore
  // Both are handled inside CustomizeQRApp, so we must switch to customize mode
  // first or the hook never runs and the link just loads the home page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hasServerLink = new URLSearchParams(window.location.search).has('s');
    const hasInlineLink = (window.location.hash || '').includes('design=');
    if (hasServerLink || hasInlineLink) {
      const currentMode = useModeStore.getState().mode;
      if (currentMode !== 'customize') {
        useModeStore.setState({ mode: 'customize' });
      }
    }
  }, []);

  // ── Scroll position save/restore on route change ──
  // Saves scrollTop of the inner scroll container before forward navigation,
  // restores on browser back/forward (popstate).
  const mode = useModeStore((s) => s.mode);
  const currentPath = MODE_PATH[mode] || '/';
  const [pendingScrollRestore, setPendingScrollRestore] = useState(false);

  // Sync mode store with browser URL when user presses back/forward.
  // Without this, the URL would change but the displayed tool wouldn't.
  // IMPORTANT: We save scroll position BEFORE calling setState,
  // because Zustand's useSyncExternalStore can trigger a synchronous
  // re-render that unmounts the scroll container before later handlers run.
  useEffect(() => {
    function onPopState() {
      const pathname = window.location.pathname;

      // v7: Handle category-level URLs (e.g., /qr-generator/communication/)
      // When user navigates back/forward, sync the URL with Zustand state
      if (pathname.startsWith('/qr-generator/') && pathname !== '/qr-generator/') {
        // QR Generator category page — extract slug from URL
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 3) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useQRStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'single' });
            return;
          }
        }
      }
      if (pathname.startsWith('/bulk-qr/') && pathname !== '/bulk-qr/') {
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useBulkStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'bulk' });
            return;
          }
        }
      }
      if (pathname.startsWith('/qr-customize/') && pathname !== '/qr-customize/') {
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useCustomizeStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'customize' });
            return;
          }
        }
      }

      // Tool root URLs — clear category selection (back to category grid)
      if (pathname === '/qr-generator/') {
        useQRStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'single' });
        return;
      }
      if (pathname === '/bulk-qr/') {
        useBulkStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'bulk' });
        return;
      }
      if (pathname === '/qr-customize/') {
        useCustomizeStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'customize' });
        return;
      }

      // Cross-tool navigation (e.g., going to home)
      const modeFromUrl = PATH_TO_MODE[pathname] || 'home';
      const currentMode = useModeStore.getState().mode;
      if (currentMode !== modeFromUrl) {
        const currentPathNow = MODE_PATH[currentMode] || '/';
        saveScrollPosition(currentPathNow);
        useModeStore.setState({ mode: modeFromUrl });
        setPendingScrollRestore(true);
      }
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Clear the pending restore flag after it's been consumed
  useEffect(() => {
    if (pendingScrollRestore) {
      // The flag will be consumed by useScrollRestoration on this render
      requestAnimationFrame(() => setPendingScrollRestore(false));
    }
  }, [pendingScrollRestore]);

  useScrollRestoration(currentPath, pendingScrollRestore);

  return (
    <TooltipProvider delayDuration={300}>
        <div className="h-dvh overflow-hidden flex flex-col bg-background text-foreground" data-scroll-root>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            Skip to main content
          </a>
          <DynamicSEO />
          <AppHeaderMemo />
          <main id="main-content" className="flex-1 min-h-0 flex flex-col">
            <ToolContentRouter />
          </main>
          {/* Global persistence drawers (My Designs / History) — always mounted
              so any page can open them via window CustomEvents. */}
          <GlobalPersistenceUI />
          {/* AdSense ad unit — consent-gated (personalized for non-EU, NPA for EU reject) */}
          <AdSenseFooter />
        </div>
      </TooltipProvider>
  );
}
