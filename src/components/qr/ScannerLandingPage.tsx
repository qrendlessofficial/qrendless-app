'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import dynamic from 'next/dynamic';
const ScannerApp = dynamic(() => import('@/components/qr/ScannerApp').then(m => ({ default: m.ScannerApp })), { ssr: false });
import { useScannerStore } from '@/lib/scanner-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Upload,
  Camera,
  Zap,
  Eye,
  Copy,
  FileDown,
  Shield,
  CheckCircle2,
  QrCode,
  Scan,
  Layers,
  XCircle,
  ArrowRight,
  Lock,
  Globe,
  Share2,
  CreditCard,
  FileWarning,
  Flashlight,
  ZoomIn,
  Usb,
  Smartphone,
  MapPin,
  Wifi,
  Mail,
  Phone,
  User,
  Link,
  Search,
  ImagePlus,
  Factory,
  ShoppingCart,
  HeartPulse,
  Ticket,
  GraduationCap,
  Truck,
  Cpu,
  BarChart3,
  FileSpreadsheet,
  ScanLine,
} from 'lucide-react';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';
import { QRDemoImageHero } from '@/components/shared/QRDemoImageHero';

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}
      >
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── JSON-LD Schemas ─────────────────────────────────────────────────────────

function JsonLdSchemas() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How to scan QR code from image?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload any image file (PNG, JPG, WebP, BMP, or GIF) by dragging and dropping it onto the scanner or clicking to select a file. Three parallel decoding engines (BarcodeDetector API, ZXing WASM, and jsQR) race to decode the QR code — the first result wins. You see the decoded content instantly with format detection and auto-link detection.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to scan QR code with camera?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Switch to Camera mode and point your device camera at any QR code or barcode. The scanner runs at up to 30fps with live bounding box overlays highlighting detected codes in real-time. Green rectangles appear around each code as it is detected. Torch control, zoom slider, and front/rear camera switching are all available for difficult scanning conditions.',
        },
      },
      {
        '@type': 'Question',
        name: 'What barcode formats are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner supports 13+ barcode formats: QR Code, Micro QR, Data Matrix, Aztec Code, PDF417 (2D formats) and Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar (1D formats). Auto-detection means no format selection is needed — just scan and the correct format is identified automatically.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this QR scanner free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps. Upload scanning, camera scanning, bulk scanning, CSV export, JSON export — all free.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the scanner work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the scanner is 100% browser-based. Once the page loads, it works without an internet connection. All decoding happens locally using WebAssembly (ZXing) and JavaScript (jsQR) engines running in your browser. No data is ever uploaded to any server — your images and decoded content never leave your device.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is my data safe when scanning QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Absolutely. All processing happens 100% in your browser — no server uploads, no API calls, no cloud processing. PII masking automatically detects and masks credit card numbers using Luhn validation. Safe URL validation checks decoded URLs before opening them to prevent phishing. CSV injection prevention escapes dangerous formula characters in exports.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to scan multiple QR codes at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use the Bulk Scanner mode to process up to 100 images simultaneously. Drag and drop or select multiple files, and a parallel Web Worker pool (using navigator.hardwareConcurrency workers) processes them all at once. A visual progress grid shows per-image thumbnails and status. Results can be exported as CSV or JSON.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I scan barcodes as well as QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the scanner automatically detects and decodes 13+ barcode formats including both 2D codes (QR Code, Data Matrix, Aztec Code, PDF417) and 1D barcodes (Code 128, Code 39, EAN-13, UPC-A, ITF, Codabar, and more). No format selection is needed — just scan and the correct format is identified.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the bulk scanner?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The Bulk Scanner lets you process up to 100 images in a single batch. It uses a parallel Web Worker pool sized to your CPU core count for maximum speed. A visual progress grid shows thumbnails and per-image status. When complete, export all results as CSV or JSON with UTF-8 BOM encoding for Excel compatibility.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to export scanned results to Excel?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Click the CSV export button to download a CSV file with columns for Content, Type, Format, Method, and Timestamp. The file includes UTF-8 BOM encoding so Excel and Google Sheets display all characters correctly. CSV injection prevention escapes dangerous formula characters (=, +, -, @) to keep your spreadsheets safe.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to copy QR code content?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'After scanning, click the Copy button to copy the decoded content to your clipboard in one click. The original unmasked content is copied (even if PII masking is shown on screen for display), so you always get the full accurate data.',
        },
      },
      {
        '@type': 'Question',
        name: 'Why does this scanner work on blurry images?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner uses three parallel decoding engines that race to decode each image. The ZXing WASM engine and jsQR library both include distortion tolerance algorithms that can handle blurry, rotated, and partially damaged codes. If one engine fails, another may still succeed — giving you the best possible chance of decoding difficult images.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I scan QR code from screenshot?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, simply upload the screenshot image file using the Upload mode. The scanner supports PNG, JPG, WebP, BMP, and GIF images up to 50MB. Screenshots work well because they capture the QR code at screen resolution, which is typically sufficient for reliable decoding.',
        },
      },
      {
        '@type': 'Question',
        name: 'What image formats are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner supports PNG, JPEG, WebP, BMP, and GIF image formats. Files up to 50MB are accepted. SVG files are intentionally blocked for security reasons (SVG can contain JavaScript which poses XSS risks). The maximum image dimension is 4096px — larger images are automatically downscaled while preserving QR code detail.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does camera torch help scanning?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The torch (flashlight) toggle illuminates QR codes and barcodes in dark environments like warehouses, dimly lit stores, or nighttime events. Simply tap the torch button to turn your device flashlight on or off while scanning. Combined with the hardware zoom slider, you can scan codes that are far away or in poor lighting.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is CSV injection prevention?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'CSV injection is a security attack where malicious formulas are embedded in CSV data. When opened in Excel, formulas starting with =, +, -, or @ can execute commands. Our scanner prevents this by prefixing dangerous characters with a single quote, forcing Excel to treat them as plain text rather than executable formulas.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I scan QR codes from PDF?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner works with image files (PNG, JPG, WebP, BMP, GIF), not PDF files directly. To scan a QR code from a PDF, take a screenshot of the QR code area and upload the screenshot image. This works reliably because screenshots capture the code at full screen resolution.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to scan EAN-13 barcode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Point your camera at the EAN-13 barcode or upload an image of it. The scanner auto-detects the barcode format — no need to select EAN-13 specifically. EAN-13 barcodes (used on retail products worldwide) are decoded instantly and the 13-digit product number is displayed. Use camera mode with torch for barcodes in low light.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is PII masking in scanner?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'PII (Personally Identifiable Information) masking automatically detects and hides sensitive data in scan results for display. Credit card numbers that pass Luhn validation are masked as ****-****-****-XXXX, showing only the last four digits. Social Security numbers are also masked. The original unmasked content is preserved for clipboard copy.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does scanner work on mobile?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the scanner is fully mobile-optimized. Camera mode uses your device camera with touch-friendly controls for torch, zoom, and camera switching. Upload mode works with your device photo library and camera roll. The responsive layout adapts to all screen sizes. Web Share API integration lets you share results using native mobile sharing.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use USB barcode scanner?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner includes USB hot-plug detection that automatically detects USB barcode scanners when they are connected to your device. USB barcode scanners typically act as keyboard input devices, and the scanner can receive and process their input directly without any additional configuration.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to scan Data Matrix code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Data Matrix codes are scanned the same way as QR codes — point your camera or upload an image. The scanner auto-detects Data Matrix format without any manual selection. Data Matrix codes are commonly used in healthcare (medication labels), manufacturing (part marking), and logistics for their small size and high data density.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the maximum image size?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The maximum file size is 50MB per image. Images larger than 4096px in either dimension are automatically downscaled to 4096px while preserving QR code detail for reliable decoding. The absolute maximum dimension is 32768px, with a canvas memory limit of 256MB to prevent decompression bomb attacks.',
        },
      },
      {
        '@type': 'Question',
        name: 'How accurate is the QR scanner?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner uses three parallel decoding engines (BarcodeDetector API, ZXing WASM, and jsQR) that race to decode each image. This triple-engine approach maximizes accuracy — if one engine misses a code, another may still find it. For camera mode, the scanner runs at up to 30fps with smart 3-second deduplication to prevent repeated results while ensuring no code is missed.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndlessPro QR Code & Barcode Scanner',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code and barcode scanner with 3 scanning modes (upload, camera, bulk), 13+ barcode format support, live camera scanning with bounding box overlays, PII masking, CSV/JSON export, and 100% browser-based processing. No sign-up required.',
    featureList: [
      '3 scanning modes: Upload, Camera, Bulk',
      '13+ barcode formats: QR Code, Data Matrix, Aztec, PDF417, Code 128, EAN-13, UPC-A, and more',
      'Live camera scanning at up to 30fps with bounding box overlays',
      'Torch/flashlight toggle and hardware zoom slider',
      'Bulk scanner: up to 100 images with parallel Web Worker pool',
      'PII masking with Luhn credit card validation',
      'CSV injection prevention in exports',
      'Safe URL validation before opening decoded links',
      'CSV and JSON export with UTF-8 BOM for Excel compatibility',
      'Auto type detection: URLs, emails, phones, WiFi, vCards, geo locations',
      'One-click actions: open URL, send email, dial phone, connect WiFi',
      'Smart 3-second deduplication for camera mode',
      'USB barcode scanner hot-plug detection',
      'SVG upload blocked for XSS prevention',
      'Decompression bomb protection with canvas memory limits',
      '100% browser-based, zero server uploads',
      '100% free with no usage caps',
    ],
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://qrendless.pro',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'QR Code Scanner',
        item: 'https://qrendless.pro/qr-scanner/',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'QR Code Scanner',
    description:
      'Scan QR codes and barcodes from camera or images. Free, no app needed.',
    url: 'https://qrendless.pro/qr-scanner/',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    browserRequirements: 'Requires JavaScript. Works in all modern browsers.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
    </>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Upload or Point Camera',
      description: 'Drag and drop an image, select a file from your device, or point your camera at any QR code or barcode. No format selection needed.',
      icon: Upload,
      details: ['Drag & drop images', 'File browser select', 'Live camera scanning', 'Auto format detection'],
    },
    {
      num: '02',
      title: 'Instant Decoding',
      description: 'Three parallel engines (BarcodeDetector API, ZXing WASM, jsQR) race to decode — first result wins. Even blurry or damaged codes are handled.',
      icon: Zap,
      details: ['Triple-engine decoding', 'BarcodeDetector API', 'ZXing WASM engine', 'jsQR fallback engine'],
    },
    {
      num: '03',
      title: 'View Results',
      description: 'See decoded content with format detection, content type icons, and auto-link detection. URLs, emails, phone numbers, and WiFi configs are parsed automatically.',
      icon: Eye,
      details: ['Format identification', 'Content type icons', 'Auto-link detection', 'PII masking for display'],
    },
    {
      num: '04',
      title: 'Copy, Export, or Share',
      description: 'Copy decoded content to clipboard, export all results as CSV or JSON with UTF-8 BOM, or share via Web Share API on supported devices.',
      icon: Copy,
      details: ['One-click copy', 'CSV export for Excel', 'JSON export', 'Web Share API sharing'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Scan Any QR Code or Barcode in 4 Simple Steps"
        description="From uploading an image to copying decoded content — the entire process takes under 2 seconds."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary/40 to-primary/40 dark:from-primary/30 dark:to-primary/30" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/10 dark:from-primary/20 dark:to-primary/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                  <ul className="space-y-1.5 w-full">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 2: Three Scanning Modes ─────────────────────────────────────────

function ScanningModesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const modes = [
    {
      icon: Upload,
      title: 'Upload Mode — Image File Scanning',
      description:
        'Drag and drop or select image files from your device. Supports PNG, JPG, WebP, BMP, and GIF images up to 50MB. Perfect for scanning QR codes from screenshots, saved photos, or downloaded images. Three parallel decoding engines work together to maximize the chance of successful decoding, even on blurry or low-quality images.',
      details: [
        'Drag & drop or file browser upload',
        'PNG, JPG, WebP, BMP, GIF supported',
        'Up to 50MB per image file',
        'Auto downscale for images over 4096px',
        'Triple-engine parallel decoding',
        'Distortion tolerance for blurry images',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['5 Formats', '50MB Limit', 'Drag & Drop'],
    },
    {
      icon: Camera,
      title: 'Camera Mode — Live Real-Time Scanning',
      description:
        'Point your device camera at any QR code or barcode for instant decoding at up to 30 frames per second. Live green bounding box overlays highlight detected codes in real-time. Torch toggle illuminates codes in dark environments. Hardware zoom slider lets you scan distant or small codes. Front and rear camera switching for maximum flexibility.',
      details: [
        'Up to 30fps continuous scanning',
        'Green bounding box overlays on detected codes',
        'Torch / flashlight toggle for dark environments',
        'Hardware zoom slider (1x to 5x)',
        'Front / rear camera switching',
        'Smart 3-second deduplication cooldown',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['30fps', 'Live Overlay', 'Torch + Zoom'],
    },
    {
      icon: Layers,
      title: 'Bulk Scanner — Batch Image Processing',
      description:
        'Process up to 100 images simultaneously with a parallel Web Worker pool sized to your CPU core count. A visual progress grid shows per-image thumbnails and real-time status updates. When complete, export all results as CSV or JSON with UTF-8 BOM encoding for perfect Excel compatibility. Cancel in-progress scans with one click.',
      details: [
        'Up to 100 images per batch',
        'Parallel Web Worker pool (navigator.hardwareConcurrency)',
        'Visual progress grid with thumbnails',
        'Per-image status: pending, processing, success, error, no-code',
        'CSV and JSON export with UTF-8 BOM',
        'One-click cancellation with AbortController',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['100 Images', 'Parallel Workers', 'CSV + JSON'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="scanning-modes">
      <SectionHeader
        badge="Three Scanning Modes"
        title="Upload, Camera, or Bulk — Choose Your Mode"
        description="Three powerful scanning modes cover every use case, from a single image to a hundred at once."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="space-y-8"
      >
        {modes.map((mode) => {
          const Icon = mode.icon;
          return (
            <motion.div key={mode.title} variants={staggerChild}>
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-card overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex flex-col lg:flex-row">
                    <div className={`hidden lg:flex lg:w-2/5 bg-gradient-to-br ${mode.lightBg} dark:${mode.darkBg} items-center justify-center p-8`}>
                      <div className={`flex h-20 w-20 items-center justify-center rounded-2xl ${mode.color} shadow-lg`}>
                        <Icon className="h-10 w-10 text-white" />
                      </div>
                    </div>
                    <div className="flex-1 p-6 lg:p-8 space-y-4">
                      <div className="flex items-start gap-4">
                        <div className={`lg:hidden flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${mode.lightBg} dark:${mode.darkBg} shrink-0`}>
                          <Icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="space-y-1 flex-1">
                          <h3 className="text-base sm:text-lg font-semibold text-foreground">{mode.title}</h3>
                          <div className="flex flex-wrap gap-2">
                            {mode.badges.map((badge) => (
                              <Badge key={badge} variant="secondary" className="text-xs font-medium">
                                {badge}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {mode.description}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {mode.details.map((detail) => (
                          <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 3: 13+ Barcode Formats ─────────────────────────────────────────

function BarcodeFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const formats2D = [
    { name: 'QR Code', desc: 'The most popular 2D barcode. Used for URLs, WiFi configs, vCards, payments, and more.', use: 'Marketing, payments, WiFi, contact sharing' },
    { name: 'Micro QR', desc: 'Compact version of QR Code for smaller spaces. Holds less data but takes up less room.', use: 'Small product labels, circuit boards' },
    { name: 'Data Matrix', desc: 'High-density 2D code that can be very small while holding significant data. Extremely robust against damage.', use: 'Healthcare, pharma, manufacturing part marking' },
    { name: 'Aztec Code', desc: '2D barcode that does not require a quiet zone, making it ideal for limited space.', use: 'Transport tickets, boarding passes' },
    { name: 'PDF417', desc: 'Stacked linear barcode format capable of encoding large amounts of data including binary and text.', use: 'ID cards, boarding passes, shipping labels' },
  ];

  const formats1D = [
    { name: 'Code 128', desc: 'High-density linear barcode supporting all 128 ASCII characters. The most versatile 1D format.', use: 'Logistics, shipping, supply chain' },
    { name: 'Code 39', desc: 'Alphanumeric barcode supporting 43 characters. Widely used in non-retail applications.', use: 'Automotive, defense, inventory tracking' },
    { name: 'Code 93', desc: 'Compact version of Code 39 with improved data density and built-in error checking.', use: 'Postal services, inventory management' },
    { name: 'EAN-13', desc: '13-digit barcode standard for retail products worldwide. The most common product barcode.', use: 'Retail products, grocery stores, e-commerce' },
    { name: 'EAN-8', desc: 'Compact 8-digit version of EAN for small products where EAN-13 is too large.', use: 'Small retail items, cigarettes, chewing gum' },
    { name: 'UPC-A', desc: '12-digit barcode used primarily in the United States and Canada for retail scanning.', use: 'US retail products, point-of-sale systems' },
    { name: 'UPC-E', desc: 'Compressed 8-digit version of UPC-A for very small packages.', use: 'Small US retail products' },
    { name: 'ITF', desc: 'Interleaved 2 of 5 barcode for encoding pairs of digits. High density for numeric data.', use: 'Cartons, packaging, warehousing' },
    { name: 'Codabar', desc: 'Numeric barcode supporting a few special characters. Used in libraries and blood banks.', use: 'Libraries, blood banks, air parcels' },
  ];

  return (
    <SectionWrapper className="bg-background" id="barcode-formats">
      <SectionHeader
        badge="13+ Formats"
        title="QR Codes, Barcodes, and More — All Auto-Detected"
        description="No format selection needed. The scanner automatically identifies and decodes 13+ barcode formats simultaneously."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <div className="space-y-10">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            2D Barcode Formats
          </h3>
          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {formats2D.map((fmt) => (
              <motion.div key={fmt.name} variants={staggerChild}>
                <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">{fmt.name}</h4>
                      <Badge variant="secondary" className="text-xs font-medium">2D</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      {fmt.use}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            1D Barcode Formats
          </h3>
          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {formats1D.map((fmt) => (
              <motion.div key={fmt.name} variants={staggerChild}>
                <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-foreground">{fmt.name}</h4>
                      <Badge variant="secondary" className="text-xs font-medium">1D</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      {fmt.use}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
            <ScanLine className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-foreground">Auto-detection — no format selection needed, just scan</span>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 4: Camera Features ──────────────────────────────────────────────

function CameraFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: Scan,
      title: 'Live Bounding Box Overlays',
      description: 'Green rectangles highlight detected QR codes and barcodes in real-time as you scan. Each detection is visually confirmed so you know exactly which codes have been read. The bounding boxes scale and position correctly even when the camera zooms or the code is at an angle.',
    },
    {
      icon: Flashlight,
      title: 'Torch / Flashlight Toggle',
      description: 'Turn your device flashlight on or off while scanning. Essential for dark warehouses, dimly lit retail stores, nighttime events, or any environment with poor lighting. The torch button is always accessible in the camera toolbar for quick toggling.',
    },
    {
      icon: ZoomIn,
      title: 'Hardware Zoom Slider',
      description: 'Smooth hardware zoom from 1x to 5x using your device camera native zoom. Zoom in on distant QR codes or small barcodes without losing image quality. The zoom slider provides continuous control for precise framing of the code you want to scan.',
    },
    {
      icon: Smartphone,
      title: 'Front / Rear Camera Switch',
      description: 'Toggle between front and rear cameras with one tap. Use the rear camera for standard scanning of printed codes, or switch to the front camera when scanning codes displayed on another screen. The transition is smooth with automatic refocusing.',
    },
    {
      icon: Zap,
      title: 'Smart Deduplication',
      description: 'A 3-second cooldown prevents the same QR code or barcode from being reported multiple times during continuous camera scanning. After a code is detected, the same content is ignored for 3 seconds, then the scanner can detect it again. This keeps your scan history clean and accurate.',
    },
    {
      icon: Usb,
      title: 'USB Hot-Plug Detection',
      description: 'Automatically detects USB barcode scanners when they are plugged into your device. USB barcode scanners act as keyboard input devices, and the scanner receives and processes their input directly. No additional configuration or driver installation needed.',
    },
    {
      icon: Shield,
      title: 'Permission Recovery',
      description: 'Graceful handling if camera permission is revoked mid-stream. If another app or system setting disables camera access while scanning, the scanner detects the permission loss and shows a clear message with instructions to re-enable access, rather than crashing or hanging.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="camera-features">
      <SectionHeader
        badge="Camera Features"
        title="Professional Camera Scanning with Live Overlays"
        description="Live bounding boxes, torch control, hardware zoom, and smart deduplication — everything you need for reliable camera scanning."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <motion.div key={feature.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/10 dark:from-primary/20 dark:to-primary/20">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Bulk Scanner ─────────────────────────────────────────────────

function BulkScannerSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: ImagePlus,
      title: 'Up to 100 Images Per Batch',
      description: 'Process up to 100 images in a single bulk scanning session. Drag and drop multiple files or use the file browser to select them. Each image gets its own status indicator in the visual progress grid.',
    },
    {
      icon: Cpu,
      title: 'Parallel Web Worker Pool',
      description: 'The bulk scanner uses a parallel Web Worker pool sized to your CPU core count (navigator.hardwareConcurrency). Multiple images are decoded simultaneously for maximum throughput, using the same triple-engine approach as single-image scanning.',
    },
    {
      icon: Eye,
      title: 'Visual Progress Grid',
      description: 'A real-time progress grid shows thumbnail previews of each uploaded image with its current status: pending, processing, success, error, or no-code-found. You can see exactly which images have been processed and what was found.',
    },
    {
      icon: FileSpreadsheet,
      title: 'CSV Export with UTF-8 BOM',
      description: 'Export all bulk scan results as a CSV file with columns for Content, Type, Format, Method, and Timestamp. The UTF-8 BOM encoding ensures that Excel and Google Sheets correctly display all characters, including non-ASCII text.',
    },
    {
      icon: FileDown,
      title: 'JSON Export for Integration',
      description: 'Export results as structured JSON for integration with other tools, databases, or custom workflows. The JSON format includes content, type, barcode format, scan method, and ISO timestamp for each result.',
    },
    {
      icon: Shield,
      title: 'CSV Injection Prevention',
      description: 'Dangerous formula characters (=, +, -, @, tab, carriage return) at the start of cell values are escaped by prefixing with a single quote. This forces Excel and Google Sheets to treat them as plain text, preventing CSV injection attacks.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="bulk-scanner">
      <SectionHeader
        badge="Bulk Scanner"
        title="Scan 100 Images at Once with Parallel Processing"
        description="Batch process up to 100 images simultaneously with visual progress tracking and complete export options."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <motion.div key={feature.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Security & Privacy ───────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const items = [
    {
      icon: Lock,
      title: '100% Browser-Based Processing',
      description: 'No server uploads, no API calls, no cloud processing. All image decoding happens locally in your browser using WebAssembly and JavaScript engines. Your images and decoded content never leave your device. There are no network requests containing your data.',
      badge: 'Zero Uploads',
    },
    {
      icon: CreditCard,
      title: 'PII Visual Masking',
      description: 'Credit card numbers are automatically detected using Luhn validation and masked for display as ****-****-****-XXXX, showing only the last four digits. Social Security numbers (XXX-XX-XXXX format) are also masked. The original unmasked content is preserved for clipboard copy so you always get the full data.',
      badge: 'Auto Masking',
    },
    {
      icon: FileWarning,
      title: 'CSV Injection Prevention',
      description: 'Dangerous formula characters (=, +, -, @) at the start of CSV cell values are escaped by prefixing with a single quote. This prevents CSV injection attacks where malicious formulas could execute when the export file is opened in Excel or Google Sheets.',
      badge: 'Escape Formulas',
    },
    {
      icon: Shield,
      title: 'SVG Upload Blocked',
      description: 'SVG image files are intentionally not accepted for upload. SVG files can contain embedded JavaScript which poses XSS (cross-site scripting) attack risks. Blocking SVG uploads prevents this entire class of security vulnerability.',
      badge: 'XSS Blocked',
    },
    {
      icon: XCircle,
      title: 'Zero-Byte File Rejection',
      description: 'Empty files (zero bytes) are rejected immediately before any processing begins. This prevents potential edge-case bugs and errors that could arise from attempting to decode an image with no data content.',
      badge: 'Empty Files Rejected',
    },
    {
      icon: Cpu,
      title: 'Decompression Bomb Protection',
      description: 'A canvas memory limit of 256MB prevents out-of-memory (OOM) crashes from malicious images that use compression to appear small on disk but expand to enormous dimensions when decoded. The maximum image dimension is capped at 4096px for processing, with an absolute limit of 32768px.',
      badge: 'Memory Safe',
    },
    {
      icon: Link,
      title: 'Safe URL Validation',
      description: 'Decoded URLs are validated before they can be opened. The scanner blocks dangerous URL schemes (javascript:, data:, vbscript:, file:) and strips control characters that could be used to bypass scheme checks. Only http: and https: URLs are permitted for opening.',
      badge: 'Anti-Phishing',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="security">
      <SectionHeader
        badge="Security & Privacy"
        title="Your Data Never Leaves Your Device"
        description="Enterprise-grade security built into every scan. Zero uploads, PII masking, and injection prevention — all automatic."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/10 dark:from-primary/20 dark:to-primary/20">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-medium">{item.badge}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 7: Smart Result Handling ────────────────────────────────────────

function SmartResultSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const items = [
    {
      icon: Search,
      title: 'Auto Type Detection',
      description: 'Decoded content is automatically parsed and categorized. URLs (http/https), email addresses (mailto:), phone numbers (tel:), WiFi configurations (WIFI:), vCards (BEGIN:VCARD), SMS messages (smsto:), and geo locations (geo:) are all detected and typed automatically without any manual classification.',
    },
    {
      icon: Zap,
      title: 'One-Click Actions',
      description: 'Each detected content type gets a smart action button. Open URLs in a new tab, send emails with your default client, dial phone numbers directly, connect to WiFi networks instantly, or copy any content to your clipboard — all with a single click.',
    },
    {
      icon: Eye,
      title: 'Content Type Icons',
      description: 'Visual indicators show the content type at a glance. A globe icon for URLs, envelope for emails, phone for phone numbers, WiFi symbol for network configs, user icon for vCards, and map pin for geo locations. No more guessing what type of data is inside a QR code.',
    },
    {
      icon: Link,
      title: 'Safe URL Validation',
      description: 'Before opening any decoded URL, the scanner validates it to prevent phishing attacks. Dangerous URL schemes (javascript:, data:, vbscript:, file:) are blocked. Control characters and whitespace that could bypass scheme detection are stripped. Only safe http: and https: links are opened.',
    },
    {
      icon: MapPin,
      title: 'Geo Coordinate Parsing',
      description: 'QR codes containing geo: URIs are automatically parsed and linked to Google Maps. Tap the map pin action to open the latitude and longitude coordinates directly in Google Maps, making it easy to navigate to any location encoded in a QR code.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="smart-results">
      <SectionHeader
        badge="Smart Results"
        title="Decoded Content Is Parsed, Typed, and Actionable"
        description="Auto type detection, one-click actions, and safe URL validation — your scan results are ready to use instantly."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/10 dark:from-primary/20 dark:to-primary/20">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp2}
        variants={fadeUp}
        className="mt-10"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { icon: Globe, label: 'URLs' },
            { icon: Mail, label: 'Emails' },
            { icon: Phone, label: 'Phones' },
            { icon: Wifi, label: 'WiFi' },
            { icon: User, label: 'vCards' },
            { icon: MapPin, label: 'Geo' },
            { icon: Scan, label: 'Other' },
          ].map((type) => {
            const Icon = type.icon;
            return (
              <div key={type.label} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-muted/50">
                <Icon className="h-5 w-5 text-primary" />
                <span className="text-xs font-medium text-muted-foreground">{type.label}</span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 8: Export Options ───────────────────────────────────────────────

function ExportOptionsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const options = [
    {
      icon: Copy,
      title: 'Copy to Clipboard',
      description: 'Single click to copy the decoded content to your clipboard. The original unmasked content is copied even when PII masking is shown on screen, so you always get the complete accurate data for pasting into other applications.',
    },
    {
      icon: FileSpreadsheet,
      title: 'CSV Export',
      description: 'Full results table with columns for Content, Type, Format, Method, and Timestamp. The CSV file includes UTF-8 BOM encoding for correct display in Excel and Google Sheets, and all cells are sanitized against CSV injection attacks.',
    },
    {
      icon: FileDown,
      title: 'JSON Export',
      description: 'Structured data export for integration with other tools, databases, and custom workflows. The JSON format includes content, type, barcode format, scan method, and ISO 8601 timestamp for each scan result, formatted with proper indentation.',
    },
    {
      icon: Share2,
      title: 'Web Share API',
      description: 'Share scan results via the native sharing interface on supported devices. On mobile, this opens the system share sheet with options for Messages, Mail, AirDrop, and other installed apps. On desktop, the Web Share API is available in supported browsers.',
    },
    {
      icon: Globe,
      title: 'UTF-8 BOM Encoding',
      description: 'Both CSV and JSON exports use UTF-8 BOM (Byte Order Mark) encoding. This ensures that Microsoft Excel and Google Sheets correctly identify the character encoding and display all characters properly, including non-ASCII text, accented characters, and emojis.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="export-options">
      <SectionHeader
        badge="Export Options"
        title="Copy, Export, or Share Your Scan Results"
        description="Five ways to get your decoded data where you need it — clipboard, CSV, JSON, native sharing, or direct action."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <motion.div key={option.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/10 dark:from-primary/20 dark:to-primary/20">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{option.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{option.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 9: Industry Use Cases ───────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: Truck,
      title: 'Logistics & Warehousing',
      description: 'Scan shipping labels encoded in Code 128 and Code 39 formats for package tracking and inventory management. The torch feature enables scanning in dimly lit warehouses. Bulk scanner processes hundreds of package labels at once with CSV export for integration with warehouse management systems.',
      tags: ['Code 128', 'Code 39', 'Bulk Scan', 'Torch Mode'],
    },
    {
      icon: ShoppingCart,
      title: 'Retail & E-Commerce',
      description: 'Decode product barcodes in EAN-13 and UPC-A formats for price lookup and inventory checks. Camera scanning with auto-deduplication enables high-speed shelf audits. JSON export integrates with product databases and pricing systems for seamless retail operations.',
      tags: ['EAN-13', 'UPC-A', 'Price Lookup', 'Shelf Audit'],
    },
    {
      icon: HeartPulse,
      title: 'Healthcare & Pharma',
      description: 'Scan medication barcodes encoded in Data Matrix format for patient safety verification. Patient wristband scanning with deduplication prevents double-reads. 100% browser-based processing ensures no sensitive health data is ever uploaded to any server, maintaining strict data privacy.',
      tags: ['Data Matrix', 'Patient Safety', 'No Uploads', 'Dedup'],
    },
    {
      icon: Ticket,
      title: 'Event Management',
      description: 'High-speed ticket scanning with camera mode and smart 3-second deduplication prevents duplicate entries. The live bounding box overlays confirm each scan visually. Scan hundreds of tickets per hour with continuous camera mode that never stops between scans.',
      tags: ['High Speed', 'Dedup', 'Live Overlay', 'Continuous Scan'],
    },
    {
      icon: GraduationCap,
      title: 'Education',
      description: 'Scan QR codes on course materials, classroom resources, and attendance tracking sheets. Camera mode makes scanning quick for students and teachers. WiFi QR codes let new students connect to campus networks instantly without typing passwords.',
      tags: ['QR Codes', 'WiFi Connect', 'Attendance', 'Quick Scan'],
    },
    {
      icon: Factory,
      title: 'Manufacturing',
      description: 'Scan ITF and Codabar barcodes on packaging lines for production tracking and quality control. USB barcode scanner hot-plug detection enables plug-and-play hardware scanning. Bulk scanner processes label batches for end-of-line quality checks.',
      tags: ['ITF', 'Codabar', 'USB Scanner', 'Bulk Processing'],
    },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Barcode Scanning for Every Industry
          </h2>
          <p className="text-white/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From warehouses to hospitals, see how professionals use QREndlessPro scanner to decode barcodes faster and safer.
          </p>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {cases.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <motion.div key={useCase.title} variants={staggerChild}>
                <Card className="h-full border border-primary/30 shadow-lg bg-primary/20 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
                      <Icon className="h-6 w-6 text-emerald-300" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-white/85 leading-relaxed">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs font-medium bg-white/20 text-white hover:bg-white/30">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Section 10: Problems Solved ─────────────────────────────────────────────

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'Online scanners upload my images to a server',
      solution: '100% browser-based processing with zero uploads. All decoding happens locally using WebAssembly and JavaScript engines. Your images and decoded content never leave your device.',
    },
    {
      problem: 'My QR code is blurry and won\'t scan',
      solution: 'Three parallel decoding engines (BarcodeDetector API, ZXing WASM, jsQR) race to decode each image. The engines include distortion tolerance algorithms that handle blurry, rotated, and partially damaged codes.',
    },
    {
      problem: 'Need to scan hundreds of barcodes at once',
      solution: 'Bulk scanner mode processes up to 100 images simultaneously with a parallel Web Worker pool sized to your CPU core count. Visual progress grid and CSV/JSON export make batch processing simple.',
    },
    {
      problem: 'Camera scanner keeps finding the same code',
      solution: 'Smart 3-second deduplication cooldown prevents duplicate results during continuous camera scanning. The same content is ignored for 3 seconds, then can be detected again.',
    },
    {
      problem: 'Scanning in dark warehouse fails',
      solution: 'Torch toggle turns your device flashlight on for illuminating codes in dark environments. Combined with the hardware zoom slider, you can scan distant or small codes in any lighting condition.',
    },
    {
      problem: 'Exported CSV breaks in Excel',
      solution: 'UTF-8 BOM encoding ensures Excel and Google Sheets correctly identify the character encoding and display all characters. CSV injection prevention escapes dangerous formula characters for safety.',
    },
    {
      problem: 'Worried about malicious QR codes',
      solution: 'Safe URL validation blocks dangerous schemes (javascript:, data:, vbscript:, file:) and strips control characters before opening links. PII masking protects credit card numbers in displayed results.',
    },
    {
      problem: 'Need to scan different barcode formats',
      solution: 'Auto-detects 13+ barcode formats simultaneously — no format selection needed. QR Code, Data Matrix, Aztec, PDF417, Code 128, EAN-13, UPC-A, and more are all decoded automatically.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Scanning Challenge Has a Solution"
        description="Real problems, real solutions — built into every feature of this QR code and barcode scanner."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="space-y-6"
      >
        {problems.map((item, idx) => (
          <motion.div key={idx} variants={staggerChild}>
            <Card className="border-0 shadow-md bg-card">
              <CardContent className="p-6 flex flex-col sm:flex-row gap-4 sm:gap-6">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                    <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Problem</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.problem}</p>
                </div>
                <div className="hidden sm:flex flex-col items-center justify-center">
                  <ArrowRight className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <h4 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Solution</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.solution}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: Every Feature Is Free ───────────────────────────────────────

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const freeItems = [
    'Upload scanning — drag & drop or file select',
    'Camera scanning — live at up to 30fps',
    'Bulk scanning — up to 100 images at once',
    '13+ barcode formats auto-detected',
    'Live bounding box overlays',
    'Torch / flashlight toggle',
    'Hardware zoom slider (1x–5x)',
    'Front / rear camera switching',
    'Smart 3-second deduplication',
    'USB barcode scanner detection',
    'PII masking with Luhn validation',
    'Safe URL validation',
    'CSV export with UTF-8 BOM',
    'JSON export for integration',
    'CSV injection prevention',
    'Auto type detection (URL, email, phone, WiFi, vCard, geo)',
    'One-click actions for each type',
    'Web Share API sharing',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Feature Is Free — No Exceptions"
        description="No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no feature limits, no usage caps."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {freeItems.map((item) => (
          <motion.div key={item} variants={staggerChild}>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">{item}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp2}
        variants={fadeUp}
        className="mt-10"
      >
        <Card className="border-0 shadow-lg bg-primary text-primary-foreground">
          <CardContent className="p-8 text-center space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold">Free Forever Guarantee</h3>
            <p className="text-primary-foreground text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              This scanner will never charge you. No premium tiers will ever be added. Every feature you see today will remain free tomorrow, next month, and forever.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 text-xs">No Credit Card</Badge>
              <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 text-xs">No Sign-Up</Badge>
              <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 text-xs">No Watermarks</Badge>
              <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 text-xs">No Limits</Badge>
              <Badge className="bg-primary-foreground/15 text-primary-foreground border-0 text-xs">No Expiry</Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 12: FAQ ─────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'How to scan QR code from image?',
      a: 'Upload any image file (PNG, JPG, WebP, BMP, or GIF) by dragging and dropping it onto the scanner or clicking to select a file. Three parallel decoding engines (BarcodeDetector API, ZXing WASM, and jsQR) race to decode the QR code — the first result wins. You see the decoded content instantly.',
    },
    {
      q: 'How to scan QR code with camera?',
      a: 'Switch to Camera mode and point your device camera at any QR code or barcode. The scanner runs at up to 30fps with live bounding box overlays highlighting detected codes in real-time. Torch control, zoom slider, and front/rear camera switching are all available.',
    },
    {
      q: 'What barcode formats are supported?',
      a: 'The scanner supports 13+ barcode formats: QR Code, Micro QR, Data Matrix, Aztec Code, PDF417 (2D) and Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar (1D). Auto-detection means no format selection is needed.',
    },
    {
      q: 'Is this QR scanner free?',
      a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps.',
    },
    {
      q: 'Does the scanner work offline?',
      a: 'Yes, the scanner is 100% browser-based. Once the page loads, it works without an internet connection. All decoding happens locally using WebAssembly and JavaScript engines running in your browser.',
    },
    {
      q: 'Is my data safe when scanning QR codes?',
      a: 'Absolutely. All processing happens 100% in your browser — no server uploads, no API calls, no cloud processing. PII masking automatically detects and masks credit card numbers. Safe URL validation prevents phishing.',
    },
    {
      q: 'How to scan multiple QR codes at once?',
      a: 'Use the Bulk Scanner mode to process up to 100 images simultaneously. A parallel Web Worker pool processes them all at once with a visual progress grid showing per-image thumbnails and status.',
    },
    {
      q: 'Can I scan barcodes as well as QR codes?',
      a: 'Yes, the scanner automatically detects and decodes 13+ barcode formats including both 2D codes (QR Code, Data Matrix, Aztec, PDF417) and 1D barcodes (Code 128, Code 39, EAN-13, UPC-A, and more).',
    },
    {
      q: 'What is the bulk scanner?',
      a: 'The Bulk Scanner lets you process up to 100 images in a single batch using a parallel Web Worker pool sized to your CPU core count. When complete, export all results as CSV or JSON.',
    },
    {
      q: 'How to export scanned results to Excel?',
      a: 'Click the CSV export button to download a CSV file with columns for Content, Type, Format, Method, and Timestamp. The file includes UTF-8 BOM encoding so Excel and Google Sheets display all characters correctly.',
    },
    {
      q: 'How to copy QR code content?',
      a: 'After scanning, click the Copy button to copy the decoded content to your clipboard in one click. The original unmasked content is copied even if PII masking is shown on screen.',
    },
    {
      q: 'Why does this scanner work on blurry images?',
      a: 'Three parallel decoding engines race to decode each image. The ZXing WASM engine and jsQR library both include distortion tolerance algorithms that can handle blurry, rotated, and partially damaged codes.',
    },
    {
      q: 'Can I scan QR code from screenshot?',
      a: 'Yes, simply upload the screenshot image file using the Upload mode. The scanner supports PNG, JPG, WebP, BMP, and GIF images up to 50MB.',
    },
    {
      q: 'What image formats are supported?',
      a: 'The scanner supports PNG, JPEG, WebP, BMP, and GIF image formats. Files up to 50MB are accepted. SVG files are intentionally blocked for security reasons (XSS risk). The maximum image dimension is 4096px.',
    },
    {
      q: 'How does camera torch help scanning?',
      a: 'The torch (flashlight) toggle illuminates QR codes and barcodes in dark environments like warehouses, dimly lit stores, or nighttime events. Combined with the hardware zoom slider, you can scan codes in any lighting.',
    },
    {
      q: 'What is CSV injection prevention?',
      a: 'CSV injection is a security attack where malicious formulas are embedded in CSV data. Our scanner prevents this by prefixing dangerous characters (=, +, -, @) with a single quote, forcing Excel to treat them as plain text.',
    },
    {
      q: 'Can I scan QR codes from PDF?',
      a: 'The scanner works with image files, not PDF files directly. To scan a QR code from a PDF, take a screenshot of the QR code area and upload the screenshot image.',
    },
    {
      q: 'How to scan EAN-13 barcode?',
      a: 'Point your camera at the EAN-13 barcode or upload an image. The scanner auto-detects the format — no need to select EAN-13 specifically. The 13-digit product number is decoded and displayed instantly.',
    },
    {
      q: 'What is PII masking in scanner?',
      a: 'PII masking automatically detects and hides sensitive data in scan results. Credit card numbers that pass Luhn validation are masked as ****-****-****-XXXX. Social Security numbers are also masked. The original content is preserved for copy.',
    },
    {
      q: 'Does scanner work on mobile?',
      a: 'Yes, the scanner is fully mobile-optimized. Camera mode uses your device camera with touch-friendly controls. Upload mode works with your photo library. Web Share API integration enables native mobile sharing.',
    },
    {
      q: 'Can I use USB barcode scanner?',
      a: 'The scanner includes USB hot-plug detection that automatically detects USB barcode scanners when connected. USB barcode scanners act as keyboard input devices, and the scanner processes their input directly.',
    },
    {
      q: 'How to scan Data Matrix code?',
      a: 'Data Matrix codes are scanned the same way as QR codes — point your camera or upload an image. Auto-detection handles the format. Data Matrix is commonly used in healthcare, manufacturing, and logistics.',
    },
    {
      q: 'What is the maximum image size?',
      a: 'The maximum file size is 50MB per image. Images larger than 4096px are automatically downscaled. The absolute maximum dimension is 32768px with a 256MB canvas memory limit to prevent decompression bomb attacks.',
    },
    {
      q: 'How accurate is the QR scanner?',
      a: 'The scanner uses three parallel decoding engines that race to decode each image. This triple-engine approach maximizes accuracy — if one engine misses a code, another may still find it. Camera mode runs at up to 30fps with smart deduplication.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free QR code and barcode scanner."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 13: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: QrCode, text: '13+ Barcode Formats' },
    { icon: Scan, text: '3 Scanning Modes' },
    { icon: Shield, text: '100% Browser-Based' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Now
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Scan Your QR Code or Barcode?
          </h2>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload an image, point your camera, or bulk scan 100 images at once. 13+ barcode formats. PII masking. CSV export. All free, forever. No sign-up required.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-emerald-300" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-white/80 text-xs">
          QREndlessPro · 100% Browser-Based Scanning · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ScannerLandingPage() {
  const currentResult = useScannerStore((s) => s.currentResult);
  const history = useScannerStore((s) => s.history);
  const bulkJobCount = useScannerStore((s) => s.bulkJobs.length);

  // When the user hasn't scanned anything yet (initial state), let the
  // scanner render at natural height so the tool is visible, then show
  // comprehensive SEO content below. The entire page scrolls together.
  // Once they start scanning OR upload bulk files, give the scanner full
  // viewport height (matching QR Generator download page) and hide SEO content.
  const isInitialState = history.length === 0 && !currentResult && bulkJobCount === 0;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={
          isInitialState
            ? 'shrink-0 flex flex-col'
            : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col'
        }
        data-scroll-pass
      >
        <ScannerApp />
      </div>
      {isInitialState && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero H1 ─── Must be the first heading on the page for Google */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                QR Code Scanner
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Free online QR code and barcode scanner. Scan from images or camera, 13+ formats, bulk scanning, CSV export. 100% browser-based, no sign-up.
              </p>
            </div>
          </section>
          <QRDemoImageHero currentMode="scanner" />
          <HowItWorksSection />
          <ScanningModesSection />
          <BarcodeFormatsSection />
          <CameraFeaturesSection />
          <BulkScannerSection />
          <SecuritySection />
          <SmartResultSection />
          <ExportOptionsSection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection currentMode="scanner" />
          <FinalCTASection />
        </div>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
