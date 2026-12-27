/**
 * FEATURE REGISTRY — WAVE design parity (ported from the AI Studio source of
 * truth: incoming/wave/config/featuresRegistry.ts).
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for the homepage's Wave-design sections:
 * HUB_MODULES (6 Core Hubs strip), QR_FLAGSHIP_TOOLS (Complete QR Code Suite),
 * WHATS_NEW_CARDS, SUITE_DEEP_DIVES (All-in-One Browser Suites),
 * PLATFORM_HIGHLIGHTS (Why QREndless), TOOL_FILTER_TABS + POPULAR_TOOL_SLUGS
 * (Popular Modules grid), QR_CATEGORY_ICONS and HOME_WAVE_FAQS.
 *
 * Content is locked 1:1 to the Wave reference — do not paraphrase strings.
 */

import type { LucideIcon } from 'lucide-react';
import { Infinity as InfinityIcon, Blocks } from 'lucide-react';
import {
  QrCode,
  Barcode,
  Calculator,
  FileText,
  KeyRound,
  Layers,
  Palette,
  ScanLine,
  Sparkles,
  Code2,
  ShieldCheck,
  Globe,
  Lock,
  Download,
  Zap,
  Mail,
  Share2,
  CreditCard,
  Briefcase,
  Users,
  CalendarDays,
  GraduationCap,
  Heart,
} from '@/components/shared/sprite-icons';

// ─── 6 Core Hubs strip (home, right below the hero) ──────────────────────────

export interface HubCardItem {
  key: 'qr' | 'barcode' | 'calculator' | 'image' | 'generator' | 'pdf';
  name: string;
  countLabel: string;
  href: string;
  /** Solid tile background class (Wave hubAccents). */
  color: string;
  icon: LucideIcon;
}

export const HUB_MODULES: HubCardItem[] = [
  { key: 'qr', name: 'QR Tools', countLabel: '7 Core Tools', href: '/qr-generator/', color: 'bg-primary', icon: QrCode },
  { key: 'barcode', name: 'Barcode Tools', countLabel: '16 Tools', href: '/barcode/', color: 'bg-indigo-600', icon: Barcode },
  { key: 'calculator', name: 'Calculators', countLabel: '160+ Modules', href: '/calculators/', color: 'bg-emerald-600', icon: Calculator },
  { key: 'image', name: 'Image Tools', countLabel: '21+ Editors', href: '/image-tools/', color: 'bg-amber-600', icon: FileText },
  { key: 'generator', name: 'Generators', countLabel: '15+ Utilities', href: '/generators/', color: 'bg-violet-600', icon: KeyRound },
  { key: 'pdf', name: 'PDF Tools', countLabel: '49 Tools', href: '/pdf/', color: 'bg-rose-600', icon: FileText },
];

// ─── Complete QR Code Suite — 7 flagship tools (Wave order + copy) ───────────

export interface FlagshipQrTool {
  href: string;
  title: string;
  desc: string;
  badge: string;
  icon: LucideIcon;
  /** AppMode mapping for instant QR-shell navigation (same 7 tools). */
  mode: 'single' | 'bulk' | 'customize' | 'scanner' | 'converter' | 'decoder' | 'expiry';
}

export const QR_FLAGSHIP_TOOLS: FlagshipQrTool[] = [
  {
    href: '/qr-generator/',
    title: 'QR Code Generator',
    desc: 'Create static QR codes across 1,420+ presets for links, WiFi, vCards, payments, and events.',
    badge: 'Flagship',
    icon: QrCode,
    mode: 'single',
  },
  {
    href: '/bulk-qr/',
    title: 'Bulk QR Generator',
    desc: 'Generate up to 5,000 QR codes in one batch from CSV or spreadsheets and download ZIP.',
    badge: 'Up to 5,000',
    icon: Layers,
    mode: 'bulk',
  },
  {
    href: '/qr-customize/',
    title: 'QR Customizer',
    desc: 'Brand codes with embedded center logos, custom dot modules, eyes, gradients, and frames.',
    badge: 'Logo & Style',
    icon: Palette,
    mode: 'customize',
  },
  {
    href: '/qr-scanner/',
    title: 'QR Code Scanner',
    desc: 'Scan QR codes and retail barcodes live via webcam or uploaded PNG, JPG, and WebP files.',
    badge: 'Camera + File',
    icon: ScanLine,
    mode: 'scanner',
  },
  {
    href: '/qr-enhancer/',
    title: 'QR Code Enhancer',
    desc: 'Sharpen, upscale, and restore blurry or low-resolution QR images back to crisp vector output.',
    badge: 'Upscale',
    icon: Sparkles,
    mode: 'converter',
  },
  {
    href: '/qr-decoder/',
    title: 'QR Code Decoder',
    desc: 'Inspect raw payload strings, encoding versions, error correction levels, and structured fields.',
    badge: 'Inspector',
    icon: Code2,
    mode: 'decoder',
  },
  {
    href: '/qr-expiry-checker/',
    title: 'QR Expiry Checker',
    desc: 'Verify whether any QR code points directly to static data or uses an expiring redirect shortener.',
    badge: 'Audit',
    icon: ShieldCheck,
    mode: 'expiry',
  },
];

// ─── All-in-One Browser Suites — 3 deep dives (Wave order + copy) ────────────

export const SUITE_DEEP_DIVES = [
  {
    title: 'Barcode & GS1 Logistics',
    subtitle: '16 specialized retail & supply-chain tools',
    hubHref: '/barcode/',
    hubLabel: 'Open Barcode Hub',
    color: 'bg-indigo-600',
    icon: Barcode,
    links: [
      { label: 'Barcode Generator (EAN, UPC, Code128)', href: '/barcode-generator/' },
      { label: 'POS Barcode Billing Scanner + UPI', href: '/barcode-billing-scanner/' },
      { label: 'Bulk Barcode Generator', href: '/bulk-barcode/' },
      { label: 'GS1 Digital Link & SSCC-18', href: '/gs1-digital-link/' },
      { label: 'ZPL Thermal Label Generator', href: '/zpl-generator/' },
      { label: 'Check Digit & Verifier', href: '/check-digit-calculator/' },
    ],
  },
  {
    title: 'PDF Document Studio',
    subtitle: '49 fast client-side document utilities',
    hubHref: '/pdf/',
    hubLabel: 'Open PDF Studio',
    color: 'bg-rose-600',
    icon: FileText,
    links: [
      { label: 'Merge & Split PDF Pages', href: '/pdf-merger/' },
      { label: 'Compress PDF Size Locally', href: '/pdf-compressor/' },
      { label: 'PDF Editor, Annotate & Sign', href: '/pdf-edit/' },
      { label: 'PDF to JPG / Word / Markdown', href: '/pdf-to-jpg/' },
      { label: 'Protect, Unlock & Redact PDF', href: '/pdf-protect/' },
      { label: 'PDF OCR Text Recognition', href: '/pdf-ocr/' },
    ],
  },
  {
    title: 'Image, Math & Dev Suite',
    subtitle: '190+ image editors, calculators & generators',
    hubHref: '/calculators/',
    hubLabel: 'Open All Calculators',
    color: 'bg-emerald-600',
    icon: Calculator,
    links: [
      { label: 'Image Compressor & Resizer', href: '/image-resizer/' },
      { label: 'Bulk Image Resizer & EXIF Remover', href: '/bulk-image-resizer/' },
      { label: 'Finance, Mortgage & ROI Calculators', href: '/mortgage-calculator/' },
      { label: 'Password & Passphrase Generator', href: '/password-generator/' },
      { label: 'UUID, Hash & Base64 Toolkit', href: '/uuid-generator/' },
      { label: 'CSS Gradient & Color Palette', href: '/color-palette-generator/' },
    ],
  },
];

// ─── Why QREndless — 6 platform highlights (Wave copy) ───────────────────────

export const PLATFORM_HIGHLIGHTS = [
  {
    title: 'Static & Never Expires',
    desc: 'Every QR code encodes your data directly inside the pattern. Zero intermediary redirects, zero scan limits.',
    icon: InfinityIcon as LucideIcon,
  },
  {
    title: 'Zero-Upload Browser Privacy',
    desc: 'Files, photos, PDFs, and CSV sheets are processed strictly in your browser memory — nothing hits our servers.',
    icon: Lock,
  },
  {
    title: 'Print-Ready SVG & 300 DPI PNG',
    desc: 'Export razor-sharp scalable vector SVG graphics or high-resolution PNG files tailored for flyers, signage, and packaging.',
    icon: Download,
  },
  {
    title: 'Bulk CSV Generation',
    desc: 'Turn spreadsheet columns into thousands of labeled QR codes or retail barcodes in seconds with ZIP archive export.',
    icon: Layers,
  },
  {
    title: 'No Sign-Up or Paywall',
    desc: 'All 264+ utilities, custom logo styling, scanners, and GS1 barcode tools work immediately with no account required.',
    icon: ShieldCheck,
  },
  {
    title: 'Instant Native Speed',
    desc: 'Built directly for browser engines so QR encoding, PDF merging, and image compression complete without network lag.',
    icon: Zap,
  },
];

// ─── What's New — 4 platform cards (Wave copy) ───────────────────────────────

export const WHATS_NEW_WAVE_CARDS = [
  {
    tag: 'Extension',
    title: 'Chrome Extension',
    description:
      'Generate QR codes for any open browser tab, right-click highlighted text, or decode on-screen QR codes instantly.',
    href: '/chrome-extension/',
    cta: 'Get Extension',
    color: 'bg-primary',
    icon: Blocks as LucideIcon,
  },
  {
    tag: 'Web App',
    title: 'QREndless Web Studio',
    description:
      'Upgraded zero-upload browser engine powering 264+ QR, barcode, PDF, image, and calculator modules locally.',
    href: '/qr-generator/',
    cta: 'Open Web Studio',
    color: 'bg-indigo-600',
    icon: QrCode,
  },
  {
    tag: 'Plugin',
    title: 'WordPress Plugin',
    description:
      'Embed crisp QR shortcodes, WooCommerce product barcodes, and digital cards directly in WordPress pages.',
    href: '/wordpress-plugin/',
    cta: 'View Plugin',
    color: 'bg-emerald-600',
    icon: Globe,
  },
  {
    tag: 'Tool Updates',
    title: 'Billing & QR Upgrades',
    description:
      'Added POS Barcode Billing Scanner with UPI QR receipts, Batch QR Enhancer, and GS1 Digital Link tools.',
    href: '/barcode-billing-scanner/',
    cta: 'Explore Updates',
    color: 'bg-amber-600',
    icon: Sparkles,
  },
];

// ─── Popular Modules grid (Wave filter tabs + slug set) ──────────────────────

export const POPULAR_TOOL_SLUGS = new Set([
  '/qr-generator/',
  '/bulk-qr/',
  '/qr-customize/',
  '/qr-scanner/',
  '/qr-enhancer/',
  '/barcode-generator/',
  '/barcode-scanner/',
  '/pdf-merger/',
  '/pdf-compressor/',
  '/image-resizer/',
  '/image-compressor/',
  '/bmi-calculator/',
  '/mortgage-calculator/',
  '/password-generator/',
  '/uuid-generator/',
  '/age-calculator/',
]);

export const TOOL_FILTER_TABS: Array<{
  key: 'popular' | 'qr' | 'barcode' | 'calculator' | 'image' | 'generator' | 'pdf';
  label: string;
}> = [
  { key: 'popular', label: 'Popular' },
  { key: 'qr', label: 'QR' },
  { key: 'barcode', label: 'Barcode' },
  { key: 'calculator', label: 'Calculators' },
  { key: 'image', label: 'Image' },
  { key: 'generator', label: 'Generators' },
  { key: 'pdf', label: 'PDF' },
];

// ─── QR Code Categories strip icons (Wave map, ids 1-8) ──────────────────────

export const QR_CATEGORY_ICONS: Record<number, LucideIcon> = {
  1: Mail,
  2: Share2,
  3: CreditCard,
  4: Briefcase,
  5: Users,
  6: CalendarDays,
  7: GraduationCap,
  8: Heart,
};
