'use client';

import { Fragment, memo, useCallback, useState, useEffect } from 'react';
import { QRErrorBoundary } from '@/components/shared/QRErrorBoundary';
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
  Bookmark,
  History as HistoryIcon,
  ChevronDown,
  LayoutGrid,
  Info,
  BookOpen,
  Barcode,
  Search,
  FileDown,
  // ── Icons for the 7 new Tier 1 barcode compliance & utility tools (Sep 2026) ──
  Calculator,
  Globe,
  Package,
  Link2,
  Gauge,
  // ── Icons for the 5 image tools (Image Resizer category) ──
  Maximize,
  Crop,
  RotateCw,
  FileCode,
  Unlock,
  Hash,
  Droplets,
  ArrowUpDown,
  Trash2,
  FlipHorizontal,
  Images,
  Minimize2,
  Merge,
  Scissors,
  FileImage,
  FileText,
  Lock,
  EyeOff,
  GitCompareArrows,
  // ── Icons for the 3 new batch-7 PDF tools (pdf-to-markdown, pdf-extract-pages, pdf-add-text) ──
  Type,
  FileInput,
  Braces,
  Contrast,
  Aperture,
  Brush,
  Grid3x3,
  // ── Icons for the 16 PDFCraft-parity PDF tools (booklet, form-filler, form-maker, grayscale, header-footer, image-extract, annotate, sign, ocr, text-to-pdf, blank-pdf, word-count, links, attachments, bookmarks, add-image) ──
  Columns2,
  ClipboardList,
  AlignCenter,
  PenTool,
  FileType,
  FileStack,
  ListOrdered,
  FileArchive,
  ImagePlus,
  // ── Icons for the 15 new generator tools ──
  KeyRound,
  Fingerprint,
  AlignLeft,
  Blend,
  Square,
  Binary,
  Database,
  Bot,
  Tag,
  Link,
  Pipette,
  Camera,
  // ── Icons for the 15 new calculator tools ──
  Percent,
  FunctionSquare,
  Scale,
  DollarSign,
  Landmark,
  TrendingUp,
  Receipt,
  BadgePercent,
  Divide,
  GraduationCap,
  CalendarDays,
  Ruler,
  BarChart3,
  // ── Icons for the 12 more calculator tools ──
  PiggyBank,
  Car,
  Wallet,
  Hammer,
  Clock,
  Fuel,
  Sigma,
  // ── Icon for the Barcode Billing Scanner tool ──
  ShoppingCart,
} from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { MobileDrawerHeader } from '@/components/shared/MobileDrawerHeader';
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

// ─── Theme Toggle (exact copy from AppPageShell) ─────────────────────────────
function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="h-11 w-11 sm:h-10 sm:w-10 rounded-lg text-muted-foreground"
        aria-label="Toggle theme"
      >
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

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

// ─── Animated Hamburger (exact copy from AppPageShell) ───────────────────────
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
            top: isOpen ? '8px' : '2px',
            transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
            transition: 'all 0.2s ease',
          }}
        />
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: '8px',
            opacity: isOpen ? 0 : 1,
            transition: 'all 0.15s ease',
          }}
        />
        <span
          className="absolute left-0 h-[2px] w-full rounded-full bg-current origin-center"
          style={{
            top: isOpen ? '8px' : '14px',
            transform: isOpen ? 'rotate(-45deg)' : 'rotate(0deg)',
            transition: 'all 0.2s ease',
          }}
        />
      </span>
    </button>
  );
}

// ─── Tool metadata (mirrors AppPageShell's TOOL_META) ────────────────────────
interface ToolItem {
  href: string;
  label: string;
  icon: React.ElementType;
  title: string;
}

// ── Category arrays for the header dropdowns ──
// Easy to add new categories: just create a new array + add a dropdown in the nav

const QR_TOOLS_NAV: ToolItem[] = [
  { href: '/qr-generator/', label: 'QR Generator', icon: QrCode, title: 'Free QR Code Generator' },
  { href: '/qr-customize/', label: 'Customize', icon: Palette, title: 'Free QR Code Customizer' },
  { href: '/bulk-qr/', label: 'Bulk QR', icon: Layers, title: 'Free Bulk QR Code Generator' },
  { href: '/qr-scanner/', label: 'Scanner', icon: ScanLine, title: 'Free QR Code Scanner' },
  { href: '/qr-enhancer/', label: 'Enhancer', icon: Sparkles, title: 'Free QR Code Enhancer' },
  { href: '/qr-decoder/', label: 'Decoder', icon: Code2, title: 'Free QR Code Decoder' },
  { href: '/qr-expiry-checker/', label: 'Expiry Checker', icon: ShieldCheck, title: 'Free QR Code Expiry Checker' },
];

const BARCODE_TOOLS_NAV: ToolItem[] = [
  { href: '/barcode-generator/', label: 'Barcode Generator', icon: Barcode, title: 'Free Barcode Generator' },
  { href: '/barcode-scanner/', label: 'Barcode Scanner', icon: ScanLine, title: 'Free Barcode Scanner' },
  { href: '/barcode-billing-scanner/', label: 'Billing Scanner', icon: ShoppingCart, title: 'Free Barcode Billing Scanner — POS Cart, UPI QR & Receipts' },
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
  { href: '/barcode-enhancer/', label: 'Barcode Enhancer', icon: Sparkles, title: 'Free Barcode Enhancer' },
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
  { href: '/label-cover-designer/', label: 'Label Designer', icon: Palette, title: 'Free Label & Cover Designer' },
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
  { href: '/pdf/', label: 'View All PDF Tools', icon: FileText, title: 'Free PDF Tools — 40 Browser-Based Tools' },
  { href: '/pdf-viewer/', label: 'Viewer', icon: BookOpen, title: 'Free PDF Viewer Online — Read with Search' },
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
  { href: '/pdf-add-image/', label: 'Add Image', icon: ImagePlus, title: 'Free Add Image to PDF Online — Put Logo or Photo in PDF' },
  { href: '/pdf-booklet/', label: 'Booklet', icon: Columns2, title: 'Free PDF Booklet Maker Online — Saddle-Stitch and N-Up' },
  { href: '/pdf-form-filler/', label: 'Form Filler', icon: ClipboardList, title: 'Free PDF Form Filler Online' },
  { href: '/pdf-form-maker/', label: 'Form Maker', icon: Square, title: 'Free PDF Form Maker Online — Create Fillable Forms' },
  { href: '/pdf-grayscale/', label: 'Grayscale', icon: Contrast, title: 'Free PDF Grayscale Converter Online' },
  { href: '/pdf-header-footer/', label: 'Header-Footer', icon: AlignCenter, title: 'Free PDF Header and Footer Online — with Bates Numbering' },
  { href: '/pdf-image-extract/', label: 'Image Extract', icon: Images, title: 'Free PDF Image Extractor Online' },
  { href: '/pdf-annotate/', label: 'Annotate', icon: Brush, title: 'Free PDF Annotate Online — Highlight, Draw, Notes' },
  { href: '/pdf-sign/', label: 'Sign', icon: PenTool, title: 'Free PDF Sign Online — Type, Draw or Upload a Signature' },
  { href: '/pdf-ocr/', label: 'OCR', icon: ScanLine, title: 'Free PDF OCR Online — Make Scans Searchable' },
  { href: '/text-to-pdf/', label: 'Text→PDF', icon: FileType, title: 'Free Text to PDF Converter Online' },
  { href: '/blank-pdf/', label: 'Blank PDF', icon: FileStack, title: 'Free Blank PDF Maker Online' },
  { href: '/pdf-word-count/', label: 'Word Count', icon: ListOrdered, title: 'Free PDF Word Counter Online — Words per Page' },
  { href: '/pdf-links/', label: 'Links', icon: Link2, title: 'Free PDF Link Editor Online — Add or Remove Links' },
  { href: '/pdf-attachments/', label: 'Attachments', icon: FileArchive, title: 'Free PDF Attachments Manager Online' },
  { href: '/pdf-bookmarks/', label: 'Bookmarks', icon: Bookmark, title: 'Free PDF Bookmarks Editor Online' },
];

// ALL_TOOLS_NAV kept for reference / external use; no longer used in the header.
const ALL_TOOLS_NAV: ToolItem[] = [
  { href: '/qr-generator/', label: 'QR Generator', icon: QrCode, title: 'Free QR Code Generator' },
  { href: '/qr-customize/', label: 'Customize', icon: Palette, title: 'Free QR Code Customizer' },
  { href: '/bulk-qr/', label: 'Bulk QR', icon: Layers, title: 'Free Bulk QR Code Generator' },
  { href: '/qr-scanner/', label: 'Scanner', icon: ScanLine, title: 'Free QR Code Scanner' },
  { href: '/qr-enhancer/', label: 'Enhancer', icon: Sparkles, title: 'Free QR Code Enhancer' },
  { href: '/qr-decoder/', label: 'Decoder', icon: Code2, title: 'Free QR Code Decoder' },
  { href: '/qr-expiry-checker/', label: 'Expiry Checker', icon: ShieldCheck, title: 'Free QR Code Expiry Checker' },
  { href: '/barcode-generator/', label: 'Barcode Generator', icon: Barcode, title: 'Free Barcode Generator' },
  { href: '/barcode-scanner/', label: 'Barcode Scanner', icon: ScanLine, title: 'Free Barcode Scanner' },
  { href: '/barcode-billing-scanner/', label: 'Billing Scanner', icon: ShoppingCart, title: 'Free Barcode Billing Scanner — POS Cart, UPI QR & Receipts' },
  { href: '/barcode-embed/', label: 'Barcode Embed', icon: Code2, title: 'Free Barcode Embed Widget' },
  { href: '/barcode-lookup/', label: 'Barcode Lookup', icon: Search, title: 'Free Barcode Lookup' },
  { href: '/bulk-barcode/', label: 'Bulk Barcode', icon: Layers, title: 'Free Bulk Barcode Generator' },
  { href: '/barcode-labels/', label: 'Barcode Labels', icon: FileDown, title: 'Free Barcode Label Generator' },
  // ── New Tier 1 compliance & utility tools (Sep 2026) ──
  { href: '/check-digit-calculator/', label: 'Check Digit Calculator', icon: Calculator, title: 'Free Barcode Check Digit Calculator — GTIN, EAN, UPC, ISBN' },
  { href: '/gs1-prefix-lookup/', label: 'GS1 Prefix Lookup', icon: Globe, title: 'Free GS1 Prefix Lookup — Identify Barcode Country & Company' },
  { href: '/barcode-validator/', label: 'Barcode Validator', icon: ShieldCheck, title: 'Free Barcode Validator — Validate GTIN, EAN, UPC, ISBN' },
  { href: '/sscc-generator/', label: 'SSCC-18 Generator', icon: Package, title: 'Free SSCC-18 Generator — Serial Shipping Container Code' },
  { href: '/gs1-digital-link/', label: 'GS1 Digital Link', icon: Link2, title: 'Free GS1 Digital Link Generator — Sunrise 2027 QR Codes' },
  { href: '/zpl-generator/', label: 'ZPL Generator', icon: Code2, title: 'Free ZPL Generator — Zebra Programming Language Labels' },
  { href: '/barcode-verifier/', label: 'Barcode Verifier', icon: Gauge, title: 'Free Soft Barcode Verifier — ISO-Style Quality Grade' },
  // ── Image Tools (Image Resizer category — 100% browser-based) ──
  { href: '/image-resizer/', label: 'Image Resizer', icon: Maximize, title: 'Free Image Resizer Online — Resize by Pixels or Percentage' },
  { href: '/image-cropper/', label: 'Image Cropper', icon: Crop, title: 'Free Image Cropper Online — Crop to Any Size' },
  { href: '/image-rotator/', label: 'Image Rotator', icon: RotateCw, title: 'Free Image Rotator Online — Rotate 90 180 270 Degrees' },
  { href: '/image-flipper/', label: 'Image Flipper', icon: FlipHorizontal, title: 'Free Image Flipper Online — Flip Horizontally or Vertically' },
  { href: '/bulk-image-resizer/', label: 'Bulk Image Resizer', icon: Images, title: 'Free Bulk Image Resizer — Resize Multiple Images at Once' },
  { href: '/image-to-pixel/', label: 'Pixel Art', icon: Grid3x3, title: 'Free Image to Pixel Art Converter Online' },
  { href: '/image-to-bw/', label: 'B&W Converter', icon: Contrast, title: 'Free Image to Black and White Converter Online' },
  { href: '/image-to-blur/', label: 'Image Blur', icon: Aperture, title: 'Free Image to Blur Converter Online' },
  { href: '/image-upscaler/', label: 'Image Upscaler', icon: Maximize, title: 'Free Image Upscaler Online — 2x 3x 4x' },
  { href: '/image-to-oil-painting/', label: 'Oil Painting', icon: Brush, title: 'Free Image to Oil Painting Converter Online' },
  { href: '/image-to-pdf/', label: 'Image to PDF', icon: FileText, title: 'Free Image to PDF Converter Online' },
  // ── New high-demand image editor/maker/utility tools ──
  { href: '/image-watermark/', label: 'Watermark', icon: Type, title: 'Free Image Watermark Online — Add Text Watermark to Photos' },
  { href: '/image-border/', label: 'Image Border', icon: Square, title: 'Free Image Border Adder Online — Add Frame to Photo' },
  { href: '/image-color-picker/', label: 'Color Picker', icon: Pipette, title: 'Free Image Color Picker Online — Eyedropper From Image' },
  { href: '/image-combiner/', label: 'Image Combiner', icon: Layers, title: 'Free Image Combiner Online — Stitch Images Side by Side' },
  { href: '/image-collage/', label: 'Image Collage', icon: LayoutGrid, title: 'Free Image Collage Maker Online — Combine Photos into Grid' },
  { href: '/image-splitter/', label: 'Image Splitter', icon: Grid3x3, title: 'Free Image Splitter Online — Cut Image into Grid Pieces' },
  { href: '/image-exif-remover/', label: 'EXIF Remover', icon: ShieldCheck, title: 'Free Image EXIF Remover Online — Strip Metadata for Privacy' },
  { href: '/image-exif-viewer/', label: 'EXIF Viewer', icon: Camera, title: 'Free Image EXIF Viewer Online — View Photo Metadata & Camera Settings' },
  // ── Generators (100% browser-based, Web Crypto API + pure JS) ──
  { href: '/password-generator/', label: 'Password Generator', icon: KeyRound, title: 'Free Password Generator Online — Strong Secure Passwords' },
  { href: '/passphrase-generator/', label: 'Passphrase Generator', icon: ShieldCheck, title: 'Free Passphrase Generator Online — Diceware Word Passphrases' },
  { href: '/uuid-generator/', label: 'UUID Generator', icon: Fingerprint, title: 'Free UUID Generator Online — UUID v4 v1 v7' },
  { href: '/lorem-ipsum-generator/', label: 'Lorem Ipsum', icon: AlignLeft, title: 'Free Lorem Ipsum Generator Online — Placeholder Text' },
  { href: '/color-palette-generator/', label: 'Color Palette', icon: Palette, title: 'Free Color Palette Generator Online — Hex RGB HSL' },
  { href: '/css-gradient-generator/', label: 'CSS Gradient', icon: Blend, title: 'Free CSS Gradient Generator Online — Linear Radial Conic' },
  { href: '/box-shadow-generator/', label: 'Box Shadow', icon: Square, title: 'Free CSS Box Shadow Generator Online' },
  { href: '/hash-generator/', label: 'Hash Generator', icon: Hash, title: 'Free Hash Generator Online — MD5 SHA-1 SHA-256 SHA-512' },
  { href: '/base64-encoder-decoder/', label: 'Base64', icon: Binary, title: 'Free Base64 Encoder Decoder Online — UTF-8 Safe' },
  { href: '/url-encoder-decoder/', label: 'URL Encoder', icon: Link, title: 'Free URL Encoder Decoder Online — Percent Encoding' },
  { href: '/slug-generator/', label: 'Slug Generator', icon: Link2, title: 'Free Slug Generator Online — URL Slugs from Text' },
  { href: '/text-case-converter/', label: 'Text Case', icon: Type, title: 'Free Text Case Converter Online — UPPER lower Title camelCase' },
  { href: '/dummy-data-generator/', label: 'Dummy Data', icon: Database, title: 'Free Dummy Data Generator Online — Fake Test Data' },
  { href: '/robots-txt-generator/', label: 'Robots.txt', icon: Bot, title: 'Free Robots.txt Generator Online — SEO Crawler Rules' },
  { href: '/meta-tag-generator/', label: 'Meta Tags', icon: Tag, title: 'Free Meta Tag Generator Online — SEO Open Graph Twitter' },
  // ── Calculators (100% browser-based, pure JS math) ──
  { href: '/basic-calculator/', label: 'Basic Calculator', icon: Calculator, title: 'Free Basic Calculator Online — Simple Math Calculator' },
  { href: '/percentage-calculator/', label: 'Percentage Calculator', icon: Percent, title: 'Free Percentage Calculator Online — % of Number, % Change' },
  { href: '/scientific-calculator/', label: 'Scientific Calculator', icon: FunctionSquare, title: 'Free Scientific Calculator Online — Trig, Log, Powers' },
  { href: '/bmi-calculator/', label: 'BMI Calculator', icon: Scale, title: 'Free BMI Calculator Online — Body Mass Index, Healthy Weight' },
  { href: '/age-calculator/', label: 'Age Calculator', icon: CalendarDays, title: 'Free Age Calculator Online — Calculate Age from Birthdate' },
  { href: '/loan-calculator/', label: 'Loan Calculator', icon: DollarSign, title: 'Free Loan Calculator Online — Monthly Payment, Interest' },
  { href: '/mortgage-calculator/', label: 'Mortgage Calculator', icon: Landmark, title: 'Free Mortgage Calculator Online — Home Loan Payment, PITI' },
  { href: '/compound-interest-calculator/', label: 'Compound Interest', icon: TrendingUp, title: 'Free Compound Interest Calculator Online — Investment Growth' },
  { href: '/tip-calculator/', label: 'Tip Calculator', icon: Receipt, title: 'Free Tip Calculator Online — Split Bill, Calculate Gratuity' },
  { href: '/discount-calculator/', label: 'Discount Calculator', icon: BadgePercent, title: 'Free Discount Calculator Online — Sale Price, Markdown, Savings' },
  { href: '/fraction-calculator/', label: 'Fraction Calculator', icon: Divide, title: 'Free Fraction Calculator Online — Add, Subtract, Multiply, Divide' },
  { href: '/gpa-calculator/', label: 'GPA Calculator', icon: GraduationCap, title: 'Free GPA Calculator Online — College Grade Point Average' },
  { href: '/date-calculator/', label: 'Date Calculator', icon: CalendarDays, title: 'Free Date Calculator Online — Date Difference, Add/Subtract Days' },
  { href: '/unit-converter/', label: 'Unit Converter', icon: Ruler, title: 'Free Unit Converter Online — Length, Weight, Temperature, Volume' },
  { href: '/statistics-calculator/', label: 'Statistics Calculator', icon: BarChart3, title: 'Free Statistics Calculator Online — Mean, Median, Mode, Std Dev' },
  // ── More high-demand calculators (finance/business/construction/math/utility) ──
  { href: '/retirement-calculator/', label: 'Retirement Calculator', icon: PiggyBank, title: 'Free Retirement Calculator Online — Plan Your Retirement Savings' },
  { href: '/auto-loan-calculator/', label: 'Auto Loan Calculator', icon: Car, title: 'Free Auto Loan Calculator Online — Car Loan Payment, Interest' },
  { href: '/salary-calculator/', label: 'Salary Calculator', icon: Wallet, title: 'Free Salary Calculator Online — Hourly to Annual, Annual to Hourly' },
  { href: '/roi-calculator/', label: 'ROI Calculator', icon: TrendingUp, title: 'Free ROI Calculator Online — Return on Investment, Annualized ROI' },
  { href: '/income-calculator/', label: 'Income Tax Calculator', icon: Receipt, title: 'Free Income Tax Calculator Online — Federal Tax, Take-Home Pay' },
  { href: '/sales-tax-calculator/', label: 'Sales Tax Calculator', icon: BadgePercent, title: 'Free Sales Tax Calculator Online — Add Tax, Reverse Tax' },
  { href: '/markup-calculator/', label: 'Markup Calculator', icon: Tag, title: 'Free Markup Calculator Online — Profit Margin, Selling Price' },
  { href: '/square-footage-calculator/', label: 'Square Footage', icon: Ruler, title: 'Free Square Footage Calculator Online — Area in Sq Ft, Sq M' },
  { href: '/concrete-calculator/', label: 'Concrete Calculator', icon: Hammer, title: 'Free Concrete Calculator Online — Yards, Bags, Cubic Meters for Slab' },
  { href: '/quadratic-equation-calculator/', label: 'Quadratic Equation', icon: FunctionSquare, title: 'Free Quadratic Equation Calculator Online — Solve ax² + bx + c = 0' },
  { href: '/time-card-calculator/', label: 'Time Card Calculator', icon: Clock, title: 'Free Time Card Calculator Online — Work Hours, Pay, Timesheet' },
  { href: '/fuel-cost-calculator/', label: 'Fuel Cost Calculator', icon: Fuel, title: 'Free Fuel Cost Calculator Online — Trip Fuel, MPG, Liters, Price' },
  // ── PDF Tools (100% browser-based) ──
  { href: '/pdf-compressor/', label: 'PDF Compressor', icon: Minimize2, title: 'Free PDF Compressor Online' },
  { href: '/pdf-merger/', label: 'PDF Merger', icon: Merge, title: 'Free PDF Merger Online' },
  { href: '/pdf-splitter/', label: 'PDF Splitter', icon: Scissors, title: 'Free PDF Splitter Online' },
  { href: '/pdf-to-jpg/', label: 'PDF to JPG', icon: FileImage, title: 'Free PDF to JPG Converter' },
  { href: '/jpg-to-pdf/', label: 'JPG to PDF', icon: FileText, title: 'Free JPG to PDF Converter' },
  { href: '/pdf-rotator/', label: 'PDF Rotator', icon: RotateCw, title: 'Free PDF Rotator Online' },
  { href: '/pdf-crop/', label: 'PDF Crop', icon: Crop, title: 'Free PDF Crop Online — Crop PDF Pages' },
  { href: '/pdf-page-remover/', label: 'PDF Page Remover', icon: Trash2, title: 'Free PDF Page Remover Online' },
  { href: '/pdf-page-reorder/', label: 'PDF Page Reorder', icon: ArrowUpDown, title: 'Free PDF Page Reorder Online' },
  { href: '/pdf-watermark/', label: 'PDF Watermark', icon: Droplets, title: 'Free PDF Watermark Online' },
  { href: '/pdf-page-numbers/', label: 'PDF Page Numbers', icon: Hash, title: 'Free PDF Page Numbers Online' },
  { href: '/pdf-protect/', label: 'PDF Protect', icon: Lock, title: 'Free PDF Password Protect Online' },
  { href: '/pdf-unlock/', label: 'PDF Unlock', icon: Unlock, title: 'Free PDF Unlock Online' },
  { href: '/pdf-to-html/', label: 'PDF to HTML', icon: Code2, title: 'Free PDF to HTML Converter' },
  { href: '/html-to-pdf/', label: 'HTML to PDF', icon: FileCode, title: 'Free HTML to PDF Converter' },
  { href: '/pdf-metadata/', label: 'PDF Metadata', icon: Info, title: 'Free PDF Metadata Editor' },
  { href: '/pdf-organizer/', label: 'PDF Organizer', icon: LayoutGrid, title: 'Free PDF Organizer Online' },
  { href: '/pdf-redact/', label: 'PDF Redact', icon: EyeOff, title: 'Free PDF Redaction Online — Black Out Text in PDF' },
  { href: '/pdf-compare/', label: 'PDF Compare', icon: GitCompareArrows, title: 'Free PDF Compare Online — Compare Two PDFs Side by Side' },
  // ── New batch-7 PDF tools (Sep 2026) ──
  { href: '/pdf-to-markdown/', label: 'PDF to Markdown', icon: Braces, title: 'Free PDF to Markdown Converter Online' },
  { href: '/pdf-extract-pages/', label: 'PDF Extract Pages', icon: FileInput, title: 'Free PDF Extract Pages Online' },
  { href: '/pdf-add-text/', label: 'Add Text to PDF', icon: Type, title: 'Free Add Text to PDF Online' },
  { href: '/pdf-add-image/', label: 'Add Image to PDF', icon: ImagePlus, title: 'Free Add Image to PDF Online — Put Logo or Photo in PDF' },
  { href: '/pdf-viewer/', label: 'PDF Viewer', icon: BookOpen, title: 'Free PDF Viewer Online — Read with Search' },
  // ── PDFCraft-parity PDF tools (Nov 2026) ──
  { href: '/pdf-booklet/', label: 'PDF Booklet', icon: Columns2, title: 'Free PDF Booklet Maker Online — Saddle-Stitch and N-Up' },
  { href: '/pdf-form-filler/', label: 'PDF Form Filler', icon: ClipboardList, title: 'Free PDF Form Filler Online' },
  { href: '/pdf-form-maker/', label: 'PDF Form Maker', icon: Square, title: 'Free PDF Form Maker Online — Create Fillable Forms' },
  { href: '/pdf-grayscale/', label: 'PDF Grayscale', icon: Contrast, title: 'Free PDF Grayscale Converter Online' },
  { href: '/pdf-header-footer/', label: 'PDF Header & Footer', icon: AlignCenter, title: 'Free PDF Header and Footer Online — with Bates Numbering' },
  { href: '/pdf-image-extract/', label: 'PDF Image Extract', icon: Images, title: 'Free PDF Image Extractor Online' },
  { href: '/pdf-annotate/', label: 'PDF Annotate', icon: Brush, title: 'Free PDF Annotate Online — Highlight, Draw, Notes' },
  { href: '/pdf-sign/', label: 'PDF Sign', icon: PenTool, title: 'Free PDF Sign Online — Type, Draw or Upload a Signature' },
  { href: '/pdf-ocr/', label: 'PDF OCR', icon: ScanLine, title: 'Free PDF OCR Online — Make Scans Searchable' },
  { href: '/text-to-pdf/', label: 'Text to PDF', icon: FileType, title: 'Free Text to PDF Converter Online' },
  { href: '/blank-pdf/', label: 'Blank PDF Maker', icon: FileStack, title: 'Free Blank PDF Maker Online' },
  { href: '/pdf-word-count/', label: 'PDF Word Count', icon: ListOrdered, title: 'Free PDF Word Counter Online — Words per Page' },
  { href: '/pdf-links/', label: 'PDF Link Editor', icon: Link2, title: 'Free PDF Link Editor Online — Add or Remove Links' },
  { href: '/pdf-attachments/', label: 'PDF Attachments', icon: FileArchive, title: 'Free PDF Attachments Manager Online' },
  { href: '/pdf-bookmarks/', label: 'PDF Bookmarks', icon: Bookmark, title: 'Free PDF Bookmarks Editor Online' },
];

// ── Reusable category dropdown for the header ──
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

// ─── ContentPageHeader — identical look to AppPageShell's AppHeader ───────────
function ContentPageHeaderImpl() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState<string | null>(null);

  useEffect(() => {
    // Defer to avoid cascading renders lint
    queueMicrotask(() => setCurrentPath(window.location.pathname));
  }, []);

  const handleOpenMyDesigns = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  }, []);
  const handleOpenHistory = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  }, []);

  // Check if a tool is active based on URL path (null-safe)
  const isActive = (href: string) => currentPath === href;

  return (
    <Fragment>
    {/* sticky top-0: no-op inside ContentPageShell (header sits in a fixed-height
        h-dvh overflow-hidden flex shell that never scrolls — main scrolls instead),
        but on body-scrolling pages that mount ContentPageHeader directly (blog
        article pages, blog index) it pins the header to the viewport top, matching
        the always-visible header behavior users see on tool pages. */}
    <header className="sticky top-0 shrink-0 w-full bg-background/95 border-b border-border/40 z-50 pt-[max(0px,env(safe-area-inset-top))]" style={{ contain: 'style paint' }}>
      <div className="flex h-14 sm:h-14 w-full items-center px-2 sm:px-4 lg:px-6 xl:px-8 gap-1 sm:gap-3">
        {/* Brand / Home link */}
        <a
          href="/"
          className="flex items-center gap-2 sm:gap-2.5 shrink-0 rounded-lg px-1.5 sm:px-2 py-1.5 sm:py-1 hover:bg-accent/50 active:scale-[0.97] transition-transform duration-100 touch-manipulation min-h-[44px] sm:min-h-[36px] no-underline"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shrink-0 shadow-sm shadow-primary/20">
            <QrCode className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-xs sm:text-sm font-bold tracking-[-0.03em] text-foreground leading-none">QREndless</span>
        </a>

        {/* ── Desktop navigation: category-based dropdowns ── */}
        <nav className="hidden lg:flex items-center gap-1 ml-4" role="navigation" aria-label="Tool navigation">
          {/* SEO FIX: Changed QR Tools from direct link to CategoryDropdown —
              matches AppPageShell (QR tools header) so the header is consistent
              across ALL tool pages. Before: QR Tools was a link on PDF/image/calc
              pages but a dropdown on QR pages → header looked different/glitchy. */}
          <CategoryDropdown label="QR Tools" icon={QrCode} items={QR_TOOLS_NAV} currentPath={currentPath} />

          {/* Category dropdowns */}
          <CategoryDropdown label="Barcode" icon={Barcode} items={BARCODE_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Calculators" icon={Calculator} items={CALCULATOR_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Image Tools" icon={Maximize} items={IMAGE_TOOLS_NAV} currentPath={currentPath} />
          <CategoryDropdown label="Generators" icon={KeyRound} items={GENERATOR_TOOLS_NAV} currentPath={currentPath} />

          {/* PDF Tools dropdown — consistent with other categories */}
          <CategoryDropdown label="PDF Tools" icon={FileText} items={PDF_TOOLS_NAV} currentPath={currentPath} />
        </nav>

        <div className="flex-1" />

        {/* Right side: same as AppPageShell */}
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

    {/* ── Mobile Navigation Drawer ──
        z-[100]: above the floating tool Settings pill (z-[80]) and PWA banner
        (z-[70]) so neither overlaps the open menu; still below the tool
        settings drawers (z-[180]/z-[200]). Desktop unaffected (lg:hidden).
        Panel padding + brand/home header are same-to-same with AppPageShell:
        p-0 px-4 pb-4 + safe-area top → logo at exactly 28px from the viewport
        edge, identical to the home drawer on every device. */}
    {mobileMenuOpen && (
      <div className="fixed inset-0 z-[100] lg:hidden" onClick={() => setMobileMenuOpen(false)}>
        <div className="absolute inset-0 bg-black/50" />
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-y-0 right-0 h-full w-64 max-h-dvh bg-background border-l border-border/40 p-0 px-4 pb-4 pt-[max(0px,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Brand header + Home link — ONE shared component (MobileDrawerHeader)
              used by both mobile drawers (AppPageShell + ContentPageShell) so the
              logo/home position is permanently identical on every page. */}
          <MobileDrawerHeader homeActive={isActive('/')} />

          {/* Mobile menu — category sections (scrollable below the brand header, same-to-same padding with AppPageShell) */}
          <div className="px-3 pb-3 space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-contain">
            {/* QR Tools */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">QR Tools</p>
              <div className="grid grid-cols-2 gap-1.5">
                {QR_TOOLS_NAV.map(t => (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${isActive(t.href) ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    {(() => { const I = t.icon; return <I className="h-3.5 w-3.5 shrink-0" />; })()}
                    <span className="truncate">{t.label}</span>
                  </a>
                ))}
              </div>
            </div>
            {/* Barcode */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Barcode</p>
              <div className="grid grid-cols-2 gap-1.5">
                {BARCODE_TOOLS_NAV.map(t => (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${isActive(t.href) ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    {(() => { const I = t.icon; return <I className="h-3.5 w-3.5 shrink-0" />; })()}
                    <span className="truncate">{t.label}</span>
                  </a>
                ))}
              </div>
            </div>
            {/* Calculators */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Calculators</p>
              <div className="grid grid-cols-2 gap-1.5">
                {CALCULATOR_TOOLS_NAV.map(t => (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${isActive(t.href) ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    {(() => { const I = t.icon; return <I className="h-3.5 w-3.5 shrink-0" />; })()}
                    <span className="truncate">{t.label}</span>
                  </a>
                ))}
              </div>
            </div>
            {/* Image Tools */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Image Tools</p>
              <div className="grid grid-cols-2 gap-1.5">
                {IMAGE_TOOLS_NAV.map(t => (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${isActive(t.href) ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    {(() => { const I = t.icon; return <I className="h-3.5 w-3.5 shrink-0" />; })()}
                    <span className="truncate">{t.label}</span>
                  </a>
                ))}
              </div>
            </div>
            {/* Generators */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Generators</p>
              <div className="grid grid-cols-2 gap-1.5">
                {GENERATOR_TOOLS_NAV.map(t => (
                  <a key={t.href} href={t.href} title={t.title} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium no-underline ${isActive(t.href) ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'}`}>
                    {(() => { const I = t.icon; return <I className="h-3.5 w-3.5 shrink-0" />; })()}
                    <span className="truncate">{t.label}</span>
                  </a>
                ))}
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
                      {(() => { const Icon = I; return <Icon className="h-3.5 w-3.5 shrink-0" />; })()}
                      <span className="truncate">{t.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </nav>
      </div>
    )}
    </Fragment>
  );
}

const ContentPageHeader = memo(ContentPageHeaderImpl);

// ─── ContentPageShell — identical layout to AppPageShell ──────────────────────
export default function ContentPageShell({ children }: { children: React.ReactNode }) {
  // Lock html/body scroll to prevent blank space below the viewport.
  // The h-dvh overflow-hidden wrapper clips its own content, but the html
  // element's scrollHeight can still exceed the viewport when nested scroll
  // containers (main overflow-y-auto) exist — this creates a scrollable area
  // in the html that shows blank space below the shell. Locking html/body
  // overflow: hidden on mount eliminates this. Safe because utility pages
  // (about, privacy, blog) don't use ContentPageShell and scroll via body.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const savedHtmlOverflowY = html.style.overflowY;
    const savedBodyOverflowY = body.style.overflowY;
    html.style.overflowY = 'hidden';
    body.style.overflowY = 'hidden';
    return () => {
      html.style.overflowY = savedHtmlOverflowY;
      body.style.overflowY = savedBodyOverflowY;
    };
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <div className="h-dvh overflow-hidden flex flex-col bg-background text-foreground" data-scroll-root>
        <ContentPageHeader />
        <main className="flex-1 min-h-0 overflow-y-auto">
          {/* COVERAGE (audit: boundary coverage 3/103): every ContentPageShell tool
              now renders inside an error boundary — a crash shows a recovery UI
              (Reload / Go Home) instead of the whole-page error screen. */}
          <QRErrorBoundary toolLabel="This page" logPrefix="[ContentPageShell Boundary]">
            {children}
          </QRErrorBoundary>
        </main>
      </div>
    </TooltipProvider>
  );
}

export { ContentPageHeader };
