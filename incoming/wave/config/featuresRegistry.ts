/**
 * FEATURE REGISTRY — EASY-TO-UPDATE PRODUCT & MODULE CONFIGURATION
 * ---------------------------------------------------------------------------
 * Add, reorder, or edit homepage hubs, flagship QR cards, suite deep dives,
 * platform highlights, FAQs, sitemap tool descriptions, and About tool cards
 * cleanly in one modular file without touching JSX components.
 */

import {
  Barcode,
  Blocks,
  Briefcase,
  Calculator,
  CalendarDays,
  Code2,
  CreditCard,
  Download,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Infinity as InfinityIcon,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Palette,
  QrCode,
  ScanLine,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { HeaderCategorySection } from '../data/qrendlessHeaderData';
import { COLOR_LOCK } from './designTokens';

export interface HubCardItem {
  key: HeaderCategorySection['key'];
  name: string;
  countLabel: string;
  href: string;
  color: string;
  icon: LucideIcon;
}

export const HUB_MODULES: HubCardItem[] = [
  {
    key: 'qr',
    name: 'QR Tools',
    countLabel: '7 Core Tools',
    href: '/qr-generator/',
    color: COLOR_LOCK.hubAccents.qr,
    icon: QrCode,
  },
  {
    key: 'barcode',
    name: 'Barcode Tools',
    countLabel: '16 Tools',
    href: '/barcode/',
    color: COLOR_LOCK.hubAccents.barcode,
    icon: Barcode,
  },
  {
    key: 'calculator',
    name: 'Calculators',
    countLabel: '160+ Modules',
    href: '/calculators/',
    color: COLOR_LOCK.hubAccents.calculator,
    icon: Calculator,
  },
  {
    key: 'image',
    name: 'Image Tools',
    countLabel: '21+ Editors',
    href: '/image-tools/',
    color: COLOR_LOCK.hubAccents.image,
    icon: FileText,
  },
  {
    key: 'generator',
    name: 'Generators',
    countLabel: '15+ Utilities',
    href: '/generators/',
    color: COLOR_LOCK.hubAccents.generator,
    icon: KeyRound,
  },
  {
    key: 'pdf',
    name: 'PDF Tools',
    countLabel: '49 Tools',
    href: '/pdf/',
    color: COLOR_LOCK.hubAccents.pdf,
    icon: FileText,
  },
];

export interface FlagshipQrTool {
  href: string;
  title: string;
  desc: string;
  badge: string;
  icon: LucideIcon;
}

export const QR_FLAGSHIP_TOOLS: FlagshipQrTool[] = [
  {
    href: '/qr-generator/',
    title: 'QR Code Generator',
    desc: 'Create static QR codes across 1,420+ presets for links, WiFi, vCards, payments, and events.',
    badge: 'Flagship',
    icon: QrCode,
  },
  {
    href: '/bulk-qr/',
    title: 'Bulk QR Generator',
    desc: 'Generate up to 5,000 QR codes in one batch from CSV or spreadsheets and download ZIP.',
    badge: 'Up to 5,000',
    icon: Layers,
  },
  {
    href: '/qr-customize/',
    title: 'QR Customizer',
    desc: 'Brand codes with embedded center logos, custom dot modules, eyes, gradients, and frames.',
    badge: 'Logo & Style',
    icon: Palette,
  },
  {
    href: '/qr-scanner/',
    title: 'QR Code Scanner',
    desc: 'Scan QR codes and retail barcodes live via webcam or uploaded PNG, JPG, and WebP files.',
    badge: 'Camera + File',
    icon: ScanLine,
  },
  {
    href: '/qr-enhancer/',
    title: 'QR Code Enhancer',
    desc: 'Sharpen, upscale, and restore blurry or low-resolution QR images back to crisp vector output.',
    badge: 'Upscale',
    icon: Sparkles,
  },
  {
    href: '/qr-decoder/',
    title: 'QR Code Decoder',
    desc: 'Inspect raw payload strings, encoding versions, error correction levels, and structured fields.',
    badge: 'Inspector',
    icon: Code2,
  },
  {
    href: '/qr-expiry-checker/',
    title: 'QR Expiry Checker',
    desc: 'Verify whether any QR code points directly to static data or uses an expiring redirect shortener.',
    badge: 'Audit',
    icon: ShieldCheck,
  },
];

export const SUITE_DEEP_DIVES = [
  {
    title: 'Barcode & GS1 Logistics',
    subtitle: '16 specialized retail & supply-chain tools',
    hubHref: '/barcode/',
    hubLabel: 'Open Barcode Hub',
    color: COLOR_LOCK.hubAccents.barcode,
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
    color: COLOR_LOCK.hubAccents.pdf,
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
    color: COLOR_LOCK.hubAccents.calculator,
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

export const PLATFORM_HIGHLIGHTS = [
  {
    title: 'Static & Never Expires',
    desc: 'Every QR code encodes your data directly inside the pattern. Zero intermediary redirects, zero scan limits.',
    icon: InfinityIcon,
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

export const HOME_FAQS = [
  {
    q: 'Do QR codes created on QREndless ever expire?',
    a: 'No. QREndless generates 100% static QR codes where your URL, WiFi credentials, vCard, or payment payload is embedded directly inside the QR matrix. Static QR codes never expire and work forever without any subscription.',
  },
  {
    q: 'Is my data or uploaded document sent to a server?',
    a: 'Never. All QR generation, PDF editing, barcode verification, image compression, and calculator math run strictly in your browser RAM with zero data uploads.',
  },
  {
    q: 'Can I add logos, colors, or generate thousands of QR codes in bulk?',
    a: 'Yes. Open the QR Customizer (/qr-customize/) to add center logos, brand colors, and gradients, or use Bulk QR (/bulk-qr/) to generate up to 5,000 QR codes from a spreadsheet in a single download.',
  },
  {
    q: 'Which export formats are supported for print and digital design?',
    a: 'You can export instant high-resolution PNG raster images as well as crisp lossless vector SVG files for Adobe Illustrator, Figma, Canva, posters, and product packaging.',
  },
  {
    q: 'Does QREndless include retail barcode and GS1 standards?',
    a: 'Yes. QREndless provides 16 dedicated barcode utilities including EAN-13, UPC-A, Code 128, ITF-14, SSCC-18, GS1 Digital Link, ZPL thermal label generation, check-digit calculation, and a POS Billing Scanner.',
  },
  {
    q: 'How do the Chrome Extension and WordPress Plugin work?',
    a: 'The Chrome Extension creates or decodes QR codes for any browser tab with one click, while the WordPress Plugin adds lightweight shortcodes and WooCommerce barcodes directly inside your WordPress site.',
  },
];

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

export const WHATS_NEW_CARDS = [
  {
    tag: 'Extension',
    title: 'Chrome Extension',
    description:
      'Generate QR codes for any open browser tab, right-click highlighted text, or decode on-screen QR codes instantly.',
    href: '/chrome-extension/',
    cta: 'Get Extension',
    color: COLOR_LOCK.hubAccents.qr,
    icon: Blocks,
  },
  {
    tag: 'Web App',
    title: 'QREndless Web Studio',
    description:
      'Upgraded zero-upload browser engine powering 264+ QR, barcode, PDF, image, and calculator modules locally.',
    href: '/qr-generator/',
    cta: 'Open Web Studio',
    color: COLOR_LOCK.hubAccents.barcode,
    icon: QrCode,
  },
  {
    tag: 'Plugin',
    title: 'WordPress Plugin',
    description:
      'Embed crisp QR shortcodes, WooCommerce product barcodes, and digital cards directly in WordPress pages.',
    href: '/wordpress-plugin/',
    cta: 'View Plugin',
    color: COLOR_LOCK.hubAccents.calculator,
    icon: Globe,
  },
  {
    tag: 'Tool Updates',
    title: 'Billing & QR Upgrades',
    description:
      'Added POS Barcode Billing Scanner with UPI QR receipts, Batch QR Enhancer, and GS1 Digital Link tools.',
    href: '/barcode-billing-scanner/',
    cta: 'Explore Updates',
    color: COLOR_LOCK.hubAccents.image,
    icon: Sparkles,
  },
];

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

export const TOOL_FILTER_TABS: Array<{ key: 'popular' | HeaderCategorySection['key']; label: string }> = [
  { key: 'popular', label: 'Popular' },
  { key: 'qr', label: 'QR' },
  { key: 'barcode', label: 'Barcode' },
  { key: 'calculator', label: 'Calculators' },
  { key: 'image', label: 'Image' },
  { key: 'generator', label: 'Generators' },
  { key: 'pdf', label: 'PDF' },
];

export const ABOUT_CORE_QR_TOOLS = [
  { name: 'QR Generator', desc: 'Create any of 1,420+ QR code types across 39 categories with real-time preview and smart forms.' },
  { name: 'Bulk QR', desc: 'Generate up to 5,000 QR codes at once from CSV import, Power Paste, and UTM Sequencer.' },
  { name: 'Customize', desc: 'Design with 65+ dot styles, 85+ finder & eye styles, 140+ frames, gradients, and logo overlay.' },
  { name: 'Scanner', desc: 'Scan QR codes & barcodes from camera or images with triple-engine decoding (13+ formats).' },
  { name: 'Decoder', desc: 'Decode any QR/barcode to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw.' },
  { name: 'Enhancer', desc: 'Fix blurry QR codes, upscale to 4K resolution, and repair damaged codes with ECC Level H.' },
  { name: 'Expiry Checker', desc: 'Check if any QR code is static (never expires) or dynamic (may expire) — 100% browser-based.' },
];

export const SITEMAP_TOOL_DESCRIPTIONS: Record<string, string> = {
  single: 'Create QR codes for URLs, text, WiFi, vCards, and 1,420+ types',
  bulk: 'Generate up to 5,000 QR codes at once from a spreadsheet',
  customize: 'Add logos, colors, gradients, and custom shapes to QR codes',
  scanner: 'Scan QR codes and barcodes using your camera or uploaded images',
  converter: 'Upscale, sharpen, and improve low-quality QR code images',
  decoder: 'Decode and extract data from existing QR code images',
  expiry: 'Check whether a QR code is static (never expires) or dynamic',
};
