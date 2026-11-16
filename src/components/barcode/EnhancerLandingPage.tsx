'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
const QualityConverterApp = dynamic(() => import('@/components/barcode/QualityConverterApp').then(m => ({ default: m.QualityConverterApp })), { ssr: true });
import { useConverterStore } from '@/lib/barcode-converter-store';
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
  Zap,
  Eye,
  Download,
  Shield,
  CheckCircle2,
  QrCode,
  ArrowRight,
  Lock,
  Globe,
  ScanLine,
  Sparkles,
  Maximize2,
  Wrench,
  FileDown,
  Palette,
  Ruler,
  Layers,
  FileImage,
  Cpu,
  Printer,
  Monitor,
  ZoomIn,
  Grid3x3,
  PenTool,
  CircleDot,
  FileCode2,
  XCircle,
  Factory,
  ShoppingCart,
  GraduationCap,
} from '@/components/shared/sprite-icons';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';
import ToolMoreNav from '@/components/shared/ToolMoreNav';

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
        name: 'How to enhance barcode quality?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload any barcode image (PNG, JPG, WebP, BMP, or GIF) to the enhancer tool. It automatically decodes the Barcode data, regenerates a crisp new barcode at your chosen resolution (up to 4K/3840px), applies black and white contrast forcing to remove JPEG artifacts, and adds a proper quiet zone border for reliable scanning. The entire process takes under 3 seconds.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to fix blurry barcode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload your blurry barcode image to the enhancer. The tool decodes the Barcode data from even blurry images using ZXing multi-symbology detection, then regenerates a brand new crisp barcode at high resolution. Black and white contrast forcing strips all gray pixels, JPEG artifacts, and anti-aliasing, producing a razor-sharp barcode that scans instantly on any phone camera.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to upscale barcode to higher resolution?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload your barcode image and select your target size from 6 presets: Small (256px), Medium (512px), Large (1024px), Extra Large (1536px), 2K Full HD (2048px), or 4K Ultra (3840px). The enhancer regenerates the barcode at your chosen resolution with enhancement multipliers up to 8x. For print, 4K resolution produces a barcode that is 325mm wide at 300 DPI.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download barcode as PNG, SVG, or PDF?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the enhancer supports 7 download formats: PNG (standard raster), JPG (for social media and email), WebP (modern web format), Transparent PNG (no white background), SVG (vector for infinite scaling), PDF (print-ready document), and EPS (professional print format). SVG and PDF formats are ideal for printing because they scale without any quality loss.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this barcode enhancer free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no resolution limits, and no usage caps. Upload enhancement, bulk processing, Download All bulk export, all 7 download formats, live regeneration, and compare mode are all free.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does the barcode enhancer work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The enhancer works in 3 steps: First, it decodes the Barcode data from your uploaded image using ZXing multi-symbology detection. Second, it regenerates a brand new barcode at your chosen resolution with your selected error correction level. Third, it applies post-processing including black and white contrast forcing (removes all gray pixels and JPEG artifacts) and quiet zone injection (adds the required white border for reliable scanning). The result is a crisp, high-resolution barcode that scans perfectly every time.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is black and white contrast forcing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Black and white contrast forcing is a pixel processing technique that converts every pixel in the barcode to either pure black or pure white. It removes all gray pixels, JPEG compression artifacts, anti-aliasing blur, and color variations. This is important because phone cameras need strong contrast between the black modules and white background to scan reliably. Without contrast forcing, blurry or compressed barcodes often fail to scan.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is a quiet zone in barcodes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A quiet zone is the mandatory white border around a barcode, at least 4 modules wide on all sides, as required by the barcode specification. Without a quiet zone, phone cameras cannot distinguish where the barcode starts and ends, causing scan failures. The enhancer automatically detects if your barcode is missing a quiet zone and adds one. This is especially helpful for barcodes that were cropped too closely.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the enhancer work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the enhancer is 100% browser-based. All decoding, barcode generation, and image processing happen locally in your browser using JavaScript and OffscreenCanvas Web Workers. No data is uploaded to any server. The only exception is a server-side fallback for Barcode decoding if the browser-based ZXing engine fails, but this is rarely needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I enhance multiple barcodes at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, upload multiple barcode images at once by selecting multiple files or dragging and dropping a batch. The enhancer processes them one at a time with yield points between each file to keep the user interface responsive. A progress overlay shows current file and completion percentage. Each enhanced barcode is available for individual download, or use the Download All button to export them all at once as a ZIP or multi-page PDF.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to make barcode scan better on printed materials?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'For print, use these settings: Select 2K Full HD (2048px) or 4K Ultra (3840px) resolution. Choose High or Ultra enhancement level. Set error correction to H (High, 30% recovery). Enable the Repair enhancement type which forces maximum error correction. Download as SVG or PDF for vector quality that never gets pixelated no matter how much you enlarge it. These settings produce barcodes that scan reliably even on low-quality prints.',
        },
      },
      {
        '@type': 'Question',
        name: 'What image formats can I upload?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The enhancer accepts PNG, JPEG, WebP, BMP, and GIF image files up to 50MB each. Screenshots, camera photos, scanned documents, and downloaded barcode images all work. SVG files are not accepted for security reasons. The maximum processing dimension is 4096 pixels, with larger images automatically downscaled while preserving barcode detail.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I change barcode colors after enhancing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the enhancer lets you customize the foreground (module) color and background color of the regenerated barcode. You can choose any color combination. The tool applies black and white contrast forcing by default for maximum scan reliability, but custom colors are preserved if you change them. Keep in mind that high contrast between foreground and background is important for reliable scanning.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is error correction in barcodes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Error correction allows a barcode to be read even when part of it is damaged, dirty, or covered. There are 4 levels: L (7% recovery), M (15% recovery), Q (25% recovery), and H (30% recovery). Higher error correction makes the barcode more durable but also more dense. For printed materials and outdoor use, H level is recommended. The enhancer lets you choose any error correction level, and the Repair mode automatically sets it to H.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to compare original and enhanced barcode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'After enhancing a barcode, toggle the Compare switch in the toolbar. This shows a side-by-side comparison of your original uploaded image and the enhanced version. The original appears on the left and the enhanced high-resolution version appears on the right. This lets you see exactly how much quality improvement the enhancer achieved.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the enhancer change my barcode data?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No, the enhancer never changes the data encoded in your barcode. It reads the exact data (URL, text, WiFi config, email, phone number, etc.) and regenerates a new barcode with the identical data. Only the visual quality changes: higher resolution, cleaner pixels, better contrast, and proper quiet zone. The decoded content is displayed so you can verify it matches your original.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download all enhanced barcodes at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, when you have 2 or more enhanced barcodes, the Download All button exports them all in one click. Raster formats (PNG, JPG, WebP) are bundled into a ZIP file. SVG and EPS formats are bundled into a ZIP. PDF format creates a multi-page PDF with one barcode per page. This makes batch export fast — no need to download each file individually.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to download multiple barcodes as one PDF?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Enhance your barcodes, select PDF as the download format, then click the Download All button. This creates a single multi-page PDF document with one enhanced barcode on each page. Each page is properly sized for printing. This is ideal for print shops, product packaging, or any project that needs multiple barcodes in one document.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is batch export for barcodes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Batch export (Download All) lets you export all enhanced barcodes at once instead of downloading them one by one. Raster image formats (PNG, JPG, WebP) are bundled into a single ZIP file. Vector formats (SVG, EPS) are bundled into a ZIP. PDF format creates a multi-page PDF with one barcode per page. The Download All button appears when you have 2 or more enhanced barcodes.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to export barcodes as ZIP file?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'When you have multiple enhanced barcodes, click the Download All button. If your selected format is PNG, JPG, or WebP, all files are bundled into a single ZIP archive. If your format is SVG or EPS, they are also bundled into a ZIP. Each file in the ZIP is named with a numbered suffix so you can identify them easily. Extract the ZIP to get all individual image files.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to fix cropped barcode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A cropped barcode is missing the quiet zone — the white border required around the code for reliable scanning. The enhancer automatically detects when a quiet zone is missing and adds the mandatory 4-module white border on all sides. Upload your cropped barcode image and the enhancer fixes it instantly. No manual adjustment needed — the quiet zone injection is applied automatically.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to fix barcode that will not scan?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload the barcode image to the enhancer. It decodes the data from even blurry, compressed, or low-contrast images. Then it regenerates a brand new crisp barcode with pure black and white pixels, proper quiet zone border, and your chosen error correction level. The enhanced barcode will scan instantly on any phone camera. For the best results, use the All enhancement type which applies sharpening, upscaling, and maximum error correction together.',
        },
      },
      {
        '@type': 'Question',
        name: 'Why did my barcode logo or colors disappear after enhancing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The enhancer extracts the hidden data from your barcode and regenerates a brand new clean barcode. Logos, custom colors, decorative frames, and background images are automatically removed. This is intentional — it guarantees 100% reliable scanning on all devices. A barcode with a logo or frame in the center may look nice but can fail to scan on many phones, especially in low light or at a distance. The enhanced version focuses on what matters most: scanning instantly every time.',
        },
      },
      {
        '@type': 'Question',
        name: 'How many barcodes can I enhance at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can enhance up to 500 barcodes in a single batch. Upload multiple images by selecting or dragging a group of files. Each barcode is processed one at a time with progress tracking. The browser stays responsive during batch processing. When all barcodes are enhanced, use the Download All button to export them all at once as a ZIP file or multi-page PDF. No other free browser-based Barcode tool supports 500 barcodes in one batch.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the maximum batch size for barcode enhancement?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The maximum batch size is 500 barcodes per session. This limit is carefully chosen for optimal browser performance. At 500 items, the browser uses about 130MB of RAM (well within safe limits even on mobile devices). The processing engine keeps the user interface smooth at 60fps during batch enhancement using background Web Workers and main thread yielding. For most users, enhancing 10-50 barcodes at a time is typical and completes in seconds.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndless Barcode Enhancer',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online barcode enhancer that fixes blurry barcodes, upscales to 4K resolution, applies black and white contrast forcing, adds quiet zone borders, and exports in 7 formats (PNG, JPG, WebP, SVG, PDF, EPS, Transparent PNG). Download All bulk export as ZIP or multi-page PDF. Process up to 500 barcodes in one batch. Logos and frames automatically removed for 100% scanning reliability. 100% browser-based processing with no server uploads. No sign-up required.',
    featureList: [
      'Fix blurry and low-quality barcodes instantly',
      'Upscale barcodes to 4K (3840px) resolution',
      '6 size presets: Small, Medium, Large, XL, 2K, 4K',
      '7 download formats: PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS',
      'Download All bulk export as ZIP or multi-page PDF',
      'Batch export as ZIP (PNG/JPG/WebP/SVG/EPS) or multi-page PDF',
      'Process up to 500 barcodes in a single batch',
      'Logos, colors, and frames automatically removed for 100% scanning',
      'Black and white contrast forcing removes JPEG artifacts',
      'Quiet zone auto-detection and injection',
      '4 enhancement types: Sharpen, Upscale, Repair, All',
      '4 error correction levels: L, M, Q, H',
      'Custom foreground and background colors',
      'Adjustable margin (quiet zone width)',
      'Compare mode: original vs enhanced side by side',
      'Live regeneration when settings change',
      'Bulk enhancement for up to 500 barcodes at once',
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
        name: 'Barcode Enhancer',
        item: 'https://qrendless.pro/barcode-enhancer/',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Barcode Enhancer',
    description:
      'Fix blurry, damaged or low-quality barcodes. Upscale to 4K resolution free.',
    url: 'https://qrendless.pro/barcode-enhancer/',
    applicationCategory: 'UtilityApplication',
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


// ─── Barcode Demo Image Hero (same layout as BarcodeDemoImageHero, barcode content) ─

const BARCODE_DEMO_CONFIG = {
  imageSrc: '/demo-images/barcode-enhancer-demo.png',
  imageAlt: 'Free Barcode Enhancer and Upscaler online tool illustration showing a before and after comparison of fixing a blurry barcode — Code 128, EAN-13, UPC-A, ITF, Data Matrix — decoding the data and regenerating a clean high-resolution barcode with human-readable text and correct quiet zones, 7 download formats PNG SVG PDF JPG WebP EPS Transparent PNG, bulk ZIP export up to 500 barcodes — 100% free, no sign-up, browser-based by QREndless',
  title: 'Fix Blurry Barcodes Into Scan-Ready Prints',
  description: 'Upload any barcode image — Code 128, EAN-13, UPC-A, ITF, Data Matrix and more. The tool decodes the data and regenerates a clean, high-resolution barcode with correct quiet zones.',
  badge: '13 Symbologies',
  features: [
    'Auto-decodes 13 barcode symbologies via ZXing',
    'Regenerates clean, crisp barcodes via bwip-js',
    'Human-readable text + correct quiet zones',
    'Upscale originals up to 4K (3840px)',
    '7 download formats: PNG, JPG, WebP, SVG, PDF, EPS, Transparent',
    'Bulk enhance up to 500 barcodes — ZIP export',
  ],
};

function BarcodeDemoImageHero() {
  const config = BARCODE_DEMO_CONFIG;
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const descriptionId = 'demo-description-barcode-enhancer';
  const sectionId = 'demo-preview-barcode-enhancer';

  return (
    <SectionWrapper
      className="bg-muted/30"
      id={sectionId}
      aria-label={config.title}
    >
      <div
        className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12"
        itemScope
        itemType="https://schema.org/ImageObject"
      >
        <motion.figure
          variants={fadeUp}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="w-full lg:w-1/2 shrink-0 m-0"
        >
          <div className="relative aspect-[3/4] w-full max-w-md mx-auto rounded-2xl overflow-hidden shadow-2xl border border-border/20 bg-background">
            <Image
              src={config.imageSrc}
              alt={config.imageAlt}
              title={config.title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              itemProp="contentUrl"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-muted/30 to-transparent"
              aria-hidden="true"
            />
          </div>
          <figcaption className="sr-only">
            {config.imageAlt}
          </figcaption>
        </motion.figure>

        <motion.div
          variants={fadeUp}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="w-full lg:w-1/2 space-y-6"
          aria-describedby={descriptionId}
        >
          <Badge
            variant="outline"
            className="px-3 py-1 text-xs font-medium border-0 bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
          >
            {config.badge}
          </Badge>
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground"
            itemProp="name"
          >
            {config.title}
          </h2>
          <p
            id={descriptionId}
            className="text-muted-foreground text-sm sm:text-base leading-relaxed"
            itemProp="description"
          >
            {config.description}
          </p>
          <ul className="space-y-3" role="list">
            {config.features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm text-foreground"
              >
                <CheckCircle2
                  className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{feature}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <meta itemProp="url" content={`https://qrendless.pro${config.imageSrc}`} />
        <meta itemProp="width" content="864" />
        <meta itemProp="height" content="1152" />
        <meta itemProp="encodingFormat" content="image/png" />
        <meta itemProp="representativeOfPage" content="true" />
      </div>
    </SectionWrapper>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Upload Barcode Image',
      description: 'Drag and drop, paste from clipboard, or browse to select any barcode image. Screenshots, photos, and downloaded images all work.',
      icon: Upload,
      details: ['Drag & drop images', 'Paste from clipboard (Ctrl+V)', 'File browser select', 'PNG, JPG, WebP, BMP, GIF supported'],
    },
    {
      num: '02',
      title: 'Auto Decode & Enhance',
      description: 'The Barcode data is decoded instantly, then a new crisp barcode is generated at your chosen resolution. Logos and frames are removed. B&W contrast forcing cleans all artifacts.',
      icon: Zap,
      details: ['Instant Barcode data decoding', 'Regenerate at up to 4K resolution', 'Logos & frames auto-removed', 'Black & white contrast forcing', 'Quiet zone auto-injection'],
    },
    {
      num: '03',
      title: 'Customize Settings',
      description: 'Adjust size, format, error correction, colors, and enhancement level. Changes apply instantly with live regeneration — no re-upload needed.',
      icon: PenTool,
      details: ['6 size presets up to 4K', '7 output formats', 'Custom colors & margins', '4 enhancement types'],
    },
    {
      num: '04',
      title: 'Download Enhanced Barcode',
      description: 'Download your enhanced barcode in your chosen format. PNG for web, SVG for print, PDF for documents — every format is free. Download All for bulk export.',
      icon: Download,
      details: ['PNG, JPG, WebP raster', 'SVG, EPS vector formats', 'PDF print-ready output', 'Download All as ZIP or multi-page PDF'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Enhance Any Barcode in 4 Simple Steps"
        description="From uploading a blurry image to downloading a crisp 4K barcode — the entire process takes under 3 seconds."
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
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to dark:from-primary-gradient-from dark:to-primary-gradient-to" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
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
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-foreground shrink-0" />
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

// ─── Section 2: Enhancement Features ─────────────────────────────────────────

function EnhancementFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: Maximize2,
      title: 'Upscale to 4K Resolution',
      description:
        'Regenerate your barcode at up to 3840 pixels (4K Ultra). At 300 DPI, that produces a barcode 325mm wide — large enough for any print material, billboard, or packaging. Six presets from 256px to 3840px cover every use case.',
      details: [
        '6 size presets: S(256px) to 4K(3840px)',
        'Enhancement multipliers up to 8x',
        'Safe canvas dimension limits for memory',
        'Print size guide: 22mm to 325mm at 300 DPI',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['6 Presets', '4K Max', 'Print Ready'],
    },
    {
      icon: ScanLine,
      title: 'Black & White Contrast Forcing',
      description:
        'Every pixel in the enhanced barcode is forced to pure black or pure white. This removes JPEG compression artifacts, anti-aliasing blur, gray sub-pixels, and color variations. The result is a razor-sharp barcode that phone cameras read instantly, even in low light or at a distance.',
      details: [
        'Removes all JPEG artifacts',
        'Eliminates anti-aliasing and gray pixels',
        'Pure black/white for maximum contrast',
        'Guaranteed reliable phone scanning',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['Artifact Removal', 'Pure B&W', 'Scan Fix'],
    },
    {
      icon: Grid3x3,
      title: 'Quiet Zone Auto-Injection',
      description:
        'The barcode specification requires a white border (quiet zone) at least 4 modules wide on all sides. Without it, phone cameras cannot detect where the barcode starts. The enhancer automatically checks if a quiet zone exists and adds one if missing — especially helpful for closely cropped barcodes.',
      details: [
        'Auto-detects missing quiet zone',
        'Adds 4-module white border automatically',
        'Checks all 4 sides of the barcode',
        'Fixes cropped barcodes instantly',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['Auto Detect', '4-Module Border', 'Spec Compliant'],
    },
    {
      icon: Eye,
      title: 'Logos & Frames Auto-Removed',
      description:
        'The enhancer extracts only the encoded data and regenerates a clean barcode. Logos, custom colors, decorative frames, and background images are automatically removed. This is intentional — a barcode with a logo or frame may look nice but can fail to scan on many phones. The enhanced version guarantees 100% instant scanning on every device, every time.',
      details: [
        'Logos in the center are automatically removed',
        'Decorative frames and borders are stripped',
        'Custom background images are replaced with solid white',
        'Guaranteed 100% scan reliability on all devices',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['Auto Clean', '100% Scan Rate', 'No Surprises'],
    },
    {
      icon: Layers,
      title: '500 Barcodes in One Batch',
      description:
        'Upload up to 500 barcode images at once and the enhancer processes them all without crashing your browser. The processing engine uses background Web Workers and smart main thread yielding to keep the user interface smooth at 60fps during batch enhancement. Download all enhanced barcodes in one click as a ZIP or multi-page PDF.',
      details: [
        'Up to 500 barcodes per batch',
        'Browser stays responsive during processing',
        'Progress overlay with file count and percentage',
        'Download All as ZIP or multi-page PDF',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['500 Max', 'Smooth UI', 'One-Click Export'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="enhancement-features">
      <SectionHeader
        badge="Enhancement Features"
        title="Powerful Enhancements That Fix Any Barcode"
        description="Every enhancement is applied automatically. No configuration needed — just upload and get a perfect barcode."
      />
      <div className="space-y-8">
        {features.map((feature, _idx) => {
          const Icon = feature.icon;
          return (
            <motion.div
              key={feature.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
            >
              <Card className="overflow-hidden border-0 shadow-lg bg-card">
                <CardContent className="p-0">
                  <div className={`grid grid-cols-1 lg:grid-cols-5 gap-0`}>
                    <div className={`lg:col-span-2 bg-gradient-to-br ${feature.lightBg} dark:bg-gradient-to-br ${feature.darkBg} p-8 lg:p-10 flex flex-col justify-center`}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} text-white shadow-lg`}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {feature.badges.map((badge) => (
                            <Badge key={badge} variant="outline" className="text-[10px] px-2 py-0.5 border-border/50 bg-background/50">
                              {badge}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-3">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                    </div>
                    <div className="lg:col-span-3 p-8 lg:p-10">
                      <ul className="space-y-3">
                        {feature.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                            <span className="text-sm text-foreground leading-relaxed">{detail}</span>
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
      </div>
    </SectionWrapper>
  );
}

// ─── Section 3: Download Formats ─────────────────────────────────────────────

function DownloadFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const formats = [
    { icon: FileImage, name: 'PNG', label: 'Standard Raster', description: 'Universal image format for web, email, and digital use. Lossless quality with every pixel sharp.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: FileImage, name: 'JPG', label: 'Social & Email', description: 'Compressed format ideal for sharing on social media, email attachments, and messaging apps.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: FileImage, name: 'WebP', label: 'Modern Web', description: 'Next-gen web format with smaller file sizes. Perfect for websites and web applications.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: CircleDot, name: 'Transparent PNG', label: 'No Background', description: 'PNG with transparent background. Place your barcode on any colored surface, poster, or design.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: FileCode2, name: 'SVG', label: 'Vector', description: 'Scalable vector format that never pixelates. Ideal for large prints, signs, and any size display.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: FileDown, name: 'PDF', label: 'Print Ready', description: 'Document format ready for professional printing. Embed in reports, flyers, and business cards.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
    { icon: FileDown, name: 'EPS', label: 'Pro Print', description: 'Professional print format used by designers and print shops. Maximum quality for commercial printing.', color: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground' },
  ];

  return (
    <SectionWrapper className="bg-background" id="download-formats">
      <SectionHeader
        badge="Download Formats"
        title="7 Download Formats for Every Use Case"
        description="From web images to professional print — download your enhanced barcode in the exact format you need. All formats are free."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
      >
        {formats.map((format) => {
          const Icon = format.icon;
          return (
            <motion.div key={format.name} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card">
                <CardContent className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${format.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{format.name}</h3>
                      <p className="text-[10px] text-muted-foreground">{format.label}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{format.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: Enhancement Types ────────────────────────────────────────────

function EnhancementTypesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    {
      icon: ZoomIn,
      title: 'Sharpen — Maximum Resolution',
      description: 'Forces pure black and white pixels with a minimum 2048px resolution. Strips all JPEG artifacts, anti-aliasing, and gray sub-pixels. Best for fixing blurry barcodes that fail to scan.',
      when: 'barcode looks blurry, has gray edges, or fails to scan',
      color: 'bg-primary',
    },
    {
      icon: Maximize2,
      title: 'Upscale — Size Boost',
      description: 'Regenerates the barcode at 2x to 8x the base resolution without changing error correction. Produces a larger, sharper barcode ideal for printing on posters, signs, and packaging.',
      when: 'barcode is too small for printing or looks pixelated when enlarged',
      color: 'bg-primary',
    },
    {
      icon: Wrench,
      title: 'Repair — High Error Correction',
      description: 'Forces the highest error correction level (H = 30% recovery) so the barcode can survive damage, dirt, partial covering, or poor print quality. Best for outdoor and industrial use.',
      when: 'barcode will be printed on materials that get damaged or dirty',
      color: 'bg-primary',
    },
    {
      icon: Sparkles,
      title: 'All — Full Enhancement',
      description: 'Applies all three enhancements at once: sharpening, upscaling, and maximum error correction. The ultimate fix for any barcode problem. Recommended for most situations.',
      when: 'You want the best possible barcode quality — this is the default',
      color: 'from-primary-gradient-from to-primary-gradient-to',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="enhancement-types">
      <SectionHeader
        badge="Enhancement Types"
        title="4 Enhancement Types for Every Barcode Problem"
        description="Choose the right enhancement for your situation, or use 'All' for the best result."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div
              key={type.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
            >
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${type.color} text-white shadow-md`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-foreground">{type.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border/30">
                    <ArrowRight className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">When to use</span>
                      <p className="text-xs text-foreground leading-relaxed mt-0.5">{type.when}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 5: Live Regeneration ────────────────────────────────────────────

function LiveRegenerationSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const controls = [
    { icon: Maximize2, title: 'Size Presets', description: '6 presets from Small (256px) to 4K Ultra (3840px). Each preset shows the exact print size at 300 DPI.' },
    { icon: Shield, title: 'Error Correction', description: '4 levels from L (7% recovery) to H (30% recovery). Higher levels make the barcode more durable against damage.' },
    { icon: Palette, title: 'Custom Colors', description: 'Set custom foreground and background colors. High contrast between colors ensures reliable scanning.' },
    { icon: Ruler, title: 'Margin Control', description: 'Adjust the quiet zone width (white border) around the barcode. More margin means easier scanning from a distance.' },
  ];

  return (
    <SectionWrapper className="bg-background" id="live-regeneration">
      <SectionHeader
        badge="Live Controls"
        title="Change Any Setting and See Results Instantly"
        description="No need to re-upload your image. Adjust any setting and the enhanced barcode regenerates automatically in real time."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {controls.map((control) => {
          const Icon = control.icon;
          return (
            <motion.div key={control.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card text-center">
                <CardContent className="p-6 flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{control.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{control.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Compare Mode ─────────────────────────────────────────────────

function CompareModeSection() {
  return (
    <SectionWrapper className="bg-muted/30" id="compare-mode">
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <Badge variant="outline" className="px-3 py-1 text-xs font-medium border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground">
              Compare Mode
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              See the Difference Side by Side
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Toggle Compare mode to see your original blurry barcode next to the enhanced version. The difference is dramatic — gray artifacts disappear, pixels become razor sharp, and the quiet zone border ensures reliable scanning.
            </p>
            <ul className="space-y-2 pt-2">
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                Original image on the left, enhanced on the right
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                One toggle switch to turn compare mode on and off
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                Zoom in on both images to see pixel-level detail
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                Works with any enhancement setting and format
              </li>
            </ul>
          </div>
          <div className="flex items-center justify-center">
            <Card className="w-full max-w-sm border-0 shadow-xl bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
              <CardContent className="p-6 flex flex-col items-center gap-4">
                <div className="flex items-center gap-4 w-full">
                  <div className="flex-1 bg-white/10 rounded-lg p-3 text-center">
                    <p className="text-[10px] sm:text-xs font-medium text-white/80 mb-2">BEFORE</p>
                    <div className="w-16 h-16 mx-auto rounded bg-white/20 flex items-center justify-center">
                      <QrCode className="h-8 w-8 text-white/40" />
                    </div>
                    <p className="text-[10px] sm:text-xs text-white/50 mt-1">Blurry, artifacts</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-white/40 shrink-0" />
                  <div className="flex-1 bg-white/10 rounded-lg p-3 text-center">
                    <p className="text-[10px] sm:text-xs font-medium text-white/80 mb-2">AFTER</p>
                    <div className="w-16 h-16 mx-auto rounded bg-white flex items-center justify-center p-2">
                      <QrCode className="h-10 w-10 text-primary" />
                    </div>
                    <p className="text-[10px] sm:text-xs text-white/50 mt-1">Sharp, 4K, clean</p>
                  </div>
                </div>
                <p className="text-xs text-white/85 text-center">Side-by-side comparison</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 7: Security & Privacy ──────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const points = [
    { icon: Lock, title: '100% Browser-Based', description: 'All barcode decoding, enhancement, and generation happens in your browser. No images are uploaded to any server.' },
    { icon: Shield, title: 'Zero Data Uploads', description: 'Your barcode images and decoded content never leave your device. No server processing, no API calls for enhancement.' },
    { icon: Globe, title: 'Works Offline', description: 'Once the page loads, the enhancer works without an internet connection. Barcode generation and enhancement are fully local.' },
    { icon: Cpu, title: 'Web Worker Processing', description: 'Heavy pixel processing runs in a background Web Worker using OffscreenCanvas, keeping the main thread smooth at 60fps.' },
  ];

  return (
    <SectionWrapper className="bg-background" id="security">
      <SectionHeader
        badge="Security & Privacy"
        title="Your Barcode Images Never Leave Your Device"
        description="No server uploads. No cloud processing. No data collection. Everything runs locally in your browser."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {points.map((point) => {
          const Icon = point.icon;
          return (
            <motion.div key={point.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm bg-card">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-1">{point.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{point.description}</p>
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

// ─── Section 8: Industry Use Cases (UPGRADED — dark gradient, tags) ──────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: Printer,
      title: 'Print & Packaging',
      description: 'Enhance barcodes for product packaging, business cards, flyers, and brochures. Download as SVG or PDF for perfect print quality at any size. 4K resolution produces a 325mm barcode at 300 DPI — large enough for any packaging. Download All exports multiple product barcodes as one multi-page PDF for your print shop.',
      tags: ['SVG', 'PDF', '4K', 'Print Ready'],
    },
    {
      icon: Monitor,
      title: 'Digital Marketing',
      description: 'Create high-resolution barcodes for websites, digital ads, email signatures, and social media posts. PNG and WebP formats are optimized for screens and fast loading. Transparent PNG lets you overlay barcodes on any background. Batch export all your campaign barcodes as a ZIP file for quick distribution.',
      tags: ['PNG', 'WebP', 'Social Media', 'Email'],
    },
    {
      icon: Factory,
      title: 'Manufacturing & Industrial',
      description: 'Use Repair mode with H error correction (30% recovery) to create barcodes that survive harsh environments — dirt, scratches, chemicals, and UV exposure. Download as SVG or EPS for laser engraving and industrial marking. Quiet zone injection ensures reliable scanning even on rough surfaces.',
      tags: ['Repair Mode', 'H ECC', 'Durable', 'Outdoor'],
    },
    {
      icon: ShoppingCart,
      title: 'Retail & E-Commerce',
      description: 'Enhance product label barcodes in bulk and download all at once with the Download All button. PNG files are bundled into a ZIP for quick import into product management systems. Multi-page PDF export sends all barcodes to your label printer in one document. Fast batch processing handles hundreds of product codes.',
      tags: ['Batch Download', 'ZIP', 'Product Labels', 'Fast'],
    },
    {
      icon: GraduationCap,
      title: 'Education & Events',
      description: 'Bulk enhance barcodes for event tickets, course materials, and attendance sheets. The Download All button exports all enhanced barcodes in one click — as ZIP or multi-page PDF. Free with no limits, perfect for schools and event organizers on a budget. Each barcode scans reliably even from a distance.',
      tags: ['Bulk Enhance', 'Multi-Page PDF', 'Quick', 'Free'],
    },
    {
      icon: Palette,
      title: 'Design & Branding',
      description: 'Set custom foreground and background colors to match your brand identity. Download transparent PNG for overlaying on any design. SVG format integrates with Adobe Illustrator and Figma. Save your color settings as a JSON design file and apply the same brand look to every barcode you enhance.',
      tags: ['Custom Colors', 'Transparent PNG', 'SVG', 'Brand Match'],
    },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-primary/10 text-emerald-300">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Barcode Enhancement for Every Industry
          </h2>
          <p className="text-emerald-300/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From print shops to factories, see how professionals use QREndless enhancer to fix, upscale, and export barcodes faster.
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
                <Card className="h-full border border-primary/30 shadow-lg bg-primary/10 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-6 w-6 text-emerald-300" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-emerald-300/70 leading-relaxed">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs font-medium bg-primary/10 text-emerald-300 hover:bg-primary/60">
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

// ─── Section 9: Problems Solved (UPGRADED — problem → solution arrow layout) ─

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'barcode is blurry and phones cannot scan it',
      solution: 'Black and white contrast forcing strips all gray pixels and artifacts, producing a razor-sharp barcode that scans instantly on any phone camera.',
    },
    {
      problem: 'barcode is too small for printing',
      solution: 'Upscale to 4K resolution (3840px) — produces a 325mm barcode at 300 DPI for any print size, from business cards to billboards.',
    },
    {
      problem: 'barcode has no white border (quiet zone)',
      solution: 'Auto-detects missing quiet zone and adds the required 4-module white border for reliable scanning on all devices.',
    },
    {
      problem: 'barcode gets damaged or dirty in real use',
      solution: 'Repair mode forces highest error correction (H = 30% recovery) so the code survives damage, dirt, and partial covering.',
    },
    {
      problem: 'barcode has JPEG compression artifacts',
      solution: 'Contrast forcing converts every pixel to pure black or white, removing all compression artifacts and anti-aliasing blur.',
    },
    {
      problem: 'Need barcode in SVG or PDF for print',
      solution: '7 download formats including SVG, PDF, and EPS for professional print production with infinite scaling quality.',
    },
    {
      problem: 'barcode was cropped too closely',
      solution: 'Quiet zone injection adds the mandatory white border that scanning apps need to detect the code — automatic, no manual adjustment.',
    },
    {
      problem: 'Need to match brand colors',
      solution: 'Custom foreground and background colors with transparent PNG support for any design overlay or brand requirement.',
    },
    {
      problem: 'Need to download all enhanced barcodes at once',
      solution: 'Download All button exports all enhanced barcodes in one click — raster formats (PNG, JPG, WebP) as ZIP, SVG/EPS as ZIP, or all as a multi-page PDF.',
    },
    {
      problem: 'Downloading barcodes one by one takes too long',
      solution: 'Batch export with Download All bundles all enhanced barcodes into a single ZIP or multi-page PDF. No more clicking download on each file individually.',
    },
    {
      problem: 'My barcode has a logo and now it will not scan',
      solution: 'The enhancer automatically removes logos, frames, and decorations from the center of your barcode. This guarantees 100% scanning reliability on all devices. Your encoded data (URL, text, etc.) stays exactly the same.',
    },
    {
      problem: 'Need to enhance hundreds of barcodes at once',
      solution: 'Upload up to 500 barcodes in one batch. The browser stays smooth during processing using background Web Workers. Download All exports them as one ZIP or multi-page PDF when done.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Barcode Quality Problem — Fixed"
        description="Real problems that real people have with barcodes, and exactly how the enhancer solves each one."
        badgeColor="bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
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
                  <ArrowRight className="h-5 w-5 text-primary dark:text-foreground" />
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

// ─── Section 10: Free Features (UPGRADED — checklist + Free Forever Guarantee) ─

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const freeItems = [
    'barcode quality enhancement — upload and enhance instantly',
    'Upscale to 4K (3840px) resolution — 6 size presets',
    'Black and white contrast forcing — removes JPEG artifacts',
    'Quiet zone auto-detection and injection',
    'Logos and frames auto-removed for 100% scanning',
    '7 download formats: PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS',
    'Download All bulk export — ZIP or multi-page PDF',
    'Up to 500 barcodes in one batch',
    '4 enhancement types: Sharpen, Upscale, Repair, All',
    '4 error correction levels: L, M, Q, H',
    'Custom foreground and background colors',
    'Adjustable margin (quiet zone width)',
    'Compare mode: original vs enhanced side by side',
    'Live regeneration when settings change',
    'Bulk enhancement for multiple barcodes',
    'Save and restore enhancement settings as JSON',
    'Works offline — 100% browser-based processing',
    'Zero data uploads — your images never leave your device',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Feature Is Free — No Exceptions"
        description="No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no resolution limits, no usage caps."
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
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/10 dark:bg-primary/15 border border-primary/20 dark:border-primary/30">
              <CheckCircle2 className="h-5 w-5 text-primary dark:text-foreground shrink-0" />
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
        <Card className="border-0 shadow-lg bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to text-white">
          <CardContent className="p-8 text-center space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold">Free Forever Guarantee</h3>
            <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              This enhancer will never charge you. No premium tiers will ever be added. Every feature you see today — including Download All bulk export, 4K upscaling, and all 7 formats — will remain free tomorrow, next month, and forever.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Badge className="bg-white/20 text-white border-0 text-xs">No Credit Card</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Sign-Up</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Watermarks</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Limits</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Expiry</Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: FAQ (UPGRADED — 22 items) ───────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    { q: 'How to enhance barcode quality?', a: 'Upload any barcode image to the enhancer. It decodes the Barcode data, regenerates a crisp new barcode at your chosen resolution (up to 4K), applies contrast forcing to remove artifacts, and adds a quiet zone border. The process takes under 3 seconds.' },
    { q: 'How to fix blurry barcode?', a: 'Upload your blurry barcode. The enhancer decodes the data even from blurry images, then regenerates a brand new crisp barcode. Black and white contrast forcing strips all gray pixels, JPEG artifacts, and anti-aliasing, producing a sharp barcode that scans instantly.' },
    { q: 'How to upscale barcode resolution?', a: 'Upload your barcode and select your target size from 6 presets: Small (256px) to 4K Ultra (3840px). The enhancer regenerates the barcode at your chosen resolution with enhancement multipliers up to 8x.' },
    { q: 'Can I download barcode as PNG, SVG, or PDF?', a: 'Yes, 7 formats are supported: PNG, JPG, WebP, Transparent PNG, SVG, PDF, and EPS. SVG and PDF are ideal for printing because they scale without quality loss.' },
    { q: 'Is this barcode enhancer free?', a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no sign-up needed, no watermarks, no resolution limits, and no usage caps. Download All bulk export is also free.' },
    { q: 'What is black and white contrast forcing?', a: 'It converts every pixel to pure black or pure white, removing all JPEG artifacts, anti-aliasing blur, and gray sub-pixels. This guarantees maximum contrast for reliable phone scanning.' },
    { q: 'What is a quiet zone in barcodes?', a: 'The quiet zone is the mandatory white border (at least 4 modules wide) around a barcode. Without it, phone cameras cannot detect the barcode. The enhancer auto-detects and adds missing quiet zones.' },
    { q: 'Does the enhancer work offline?', a: 'Yes, all processing happens locally in your browser using JavaScript and Web Workers. No data is uploaded to any server. The only server call is a fallback for Barcode decoding if the browser engine fails.' },
    { q: 'Can I enhance multiple barcodes at once?', a: 'Yes, upload multiple images by selecting or dragging a batch. Each is processed with progress tracking, and all enhanced barcodes are available for individual download or bulk export with Download All.' },
    { q: 'How to make barcode scan better when printed?', a: 'Use 2K or 4K resolution, High or Ultra enhancement, H error correction, and download as SVG or PDF for vector print quality. These settings produce barcodes that scan reliably even on low-quality prints.' },
    { q: 'What image formats can I upload?', a: 'PNG, JPEG, WebP, BMP, and GIF up to 50MB each. Screenshots, camera photos, and downloaded images all work. SVG is not accepted for security reasons.' },
    { q: 'Can I change barcode colors?', a: 'Yes, set custom foreground and background colors. High contrast is important for reliable scanning. Black and white is recommended for maximum compatibility.' },
    { q: 'What is error correction in barcodes?', a: 'Error correction allows a barcode to be read even when partially damaged. Levels range from L (7% recovery) to H (30% recovery). Higher levels make the barcode more durable but denser.' },
    { q: 'Does the enhancer change my barcode data?', a: 'No, it reads the exact encoded data and regenerates a new barcode with identical data. Only the visual quality changes. The decoded content is displayed so you can verify it matches.' },
    { q: 'How to compare original and enhanced barcode?', a: 'Toggle the Compare switch to see a side-by-side view of your original image and the enhanced version. You can also zoom in on both images for pixel-level detail.' },
    { q: 'Can I download all enhanced barcodes at once?', a: 'Yes, when you have 2 or more enhanced barcodes, the Download All button exports them all in one click. Raster formats (PNG, JPG, WebP) are bundled into a ZIP. SVG and EPS are bundled into a ZIP. PDF creates a multi-page PDF with one barcode per page.' },
    { q: 'How to download multiple barcodes as one PDF?', a: 'Enhance your barcodes, select PDF as the download format, then click Download All. This creates a single multi-page PDF with one enhanced barcode on each page, ready for your print shop or label printer.' },
    { q: 'What is batch export for barcodes?', a: 'Batch export (Download All) lets you export all enhanced barcodes at once instead of downloading them one by one. Raster formats are bundled into a ZIP. Vector formats are bundled into a ZIP. PDF creates a multi-page document. The button appears when you have 2 or more enhanced barcodes.' },
    { q: 'How to export barcodes as ZIP file?', a: 'When you have multiple enhanced barcodes, click Download All. If your selected format is PNG, JPG, or WebP, all files are bundled into a single ZIP archive. SVG and EPS formats are also bundled into a ZIP. Each file is named with a numbered suffix.' },
    { q: 'How to fix cropped barcode?', a: 'A cropped barcode is missing the quiet zone — the white border required for scanning. The enhancer automatically detects and adds the mandatory 4-module white border. Upload your cropped barcode and it is fixed instantly, no manual adjustment needed.' },
    { q: 'How to fix barcode that will not scan?', a: 'Upload the barcode to the enhancer. It decodes the data from even blurry or low-contrast images, then regenerates a brand new crisp barcode with pure black and white pixels, proper quiet zone, and high error correction. Use the All enhancement type for the best result.' },
    { q: 'What is the maximum image size I can upload?', a: 'The maximum file size is 50MB per image. Images larger than 4096px are automatically downscaled. The absolute maximum dimension is 32768px with a 256MB canvas memory limit to prevent crashes from very large images.' },
    { q: 'Why did my barcode logo or colors disappear after enhancing?', a: 'The enhancer extracts the hidden data from your barcode and regenerates a brand new clean barcode. Logos, custom colors, decorative frames, and background images are automatically removed. This is intentional — it guarantees 100% reliable scanning on all devices. A barcode with a logo or frame in the center may look nice but can fail to scan on many phones, especially in low light or at a distance. The enhanced version focuses on what matters most: scanning instantly every time.' },
    { q: 'How many barcodes can I enhance at once?', a: 'You can enhance up to 500 barcodes in a single batch. Upload multiple images by selecting or dragging a group of files. Each barcode is processed one at a time with progress tracking. The browser stays responsive during batch processing. When done, use the Download All button to export them all at once as a ZIP or multi-page PDF.' },
    { q: 'What is the maximum batch size for barcode enhancement?', a: 'The maximum batch size is 500 barcodes per session. This limit is chosen for optimal browser performance. At 500 items, the browser uses about 130MB of RAM which is safe even on mobile devices. The processing engine keeps the user interface smooth at 60fps using background Web Workers. For most users, enhancing 10-50 barcodes at a time is typical and completes in seconds.' },
    { q: 'Will my barcode still work after logos are removed?', a: 'Yes, your barcode will work even better. The enhancer reads the exact data encoded in your original barcode (URL, text, WiFi config, etc.) and regenerates a new barcode with the same data — but without the logo. barcodes without logos scan faster and more reliably on all devices, especially in low light or at a distance.' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free barcode enhancer."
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

// ─── Section 12: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: QrCode, text: '7 Download Formats' },
    { icon: Maximize2, text: 'Up to 4K Resolution' },
    { icon: Layers, text: '500 Barcode Batch' },
    { icon: Shield, text: '100% Browser-Based' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Enhance Now
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Fix Your Blurry Barcode?
          </h2>
          <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload any barcode image and get a crisp, high-resolution, scan-ready barcode in seconds. Up to 4K resolution, 7 formats, logos auto-removed, 500 batch, Download All bulk export. All free, forever. No sign-up required.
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
        <p className="text-emerald-300/60 text-xs">
          QREndless · 100% Browser-Based Enhancement · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function EnhancerLandingPage() {
  const itemCount = useConverterStore((s) => s.items.length);

  // When the user hasn't uploaded anything yet (initial state), render the
  // enhancer at natural height so the tool is visible, then show comprehensive
  // SEO content below. The entire page scrolls together.
  // Once they start enhancing, give the enhancer full viewport height and
  // hide SEO content so they can focus on results.
  const isInitialState = itemCount === 0;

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
        <QualityConverterApp />
      </div>
      {isInitialState && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero heading ─── Rendered as <h2> because the page's
              primary <h1> is server-rendered by ToolSeoContent (in static HTML
              for Googlebot). Keeping this as h2 avoids a double-h1 after the
              client shell hydrates. */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-foreground mb-3">
                Barcode Enhancer
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Free online barcode enhancer. Fix blurry barcodes, upscale to 4K resolution, increase error correction. 100% browser-based, no sign-up.
              </p>
            </div>
          </section>
          <BarcodeDemoImageHero />
          <HowItWorksSection />
          <EnhancementFeaturesSection />
          <DownloadFormatsSection />
          <EnhancementTypesSection />
          <LiveRegenerationSection />
          <CompareModeSection />
          <SecuritySection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-enhancer/" family="Barcode Tools" />
          <FinalCTASection />
        </div>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
