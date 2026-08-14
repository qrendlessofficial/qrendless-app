'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { QREndlessApp } from '@/components/qr/QREndlessApp';
import { useQRStore } from '@/lib/qr-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Sliders,
  Ruler,
  FileDown,
  Palette,
  ImagePlus,
  Copy,
  Eye,
  Gauge,
  Maximize2,
  Shield,
  Settings,
  Type,
  BadgeCheck,
  Zap,
  Layers,
  CheckCircle2,
  Save,
  RotateCcw,
  Keyboard,
  Gift,
  Share2,
  Smartphone,
  Link,
  Wifi,
  CreditCard,
  User,
  Mail,
  Phone,
  MapPin,
  ArrowRight,
  Megaphone,
  UtensilsCrossed,
  ShoppingBag,
  HeartPulse,
  XCircle,
  QrCode,
  Download,
  Search,
  Building2,
  GraduationCap,
  Lock,
  Globe,
  Sparkles,
  Gamepad2,
  Bot,
  Cloud,
  Package,
  Car,
} from 'lucide-react';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';
import { SectionWrapper } from '@/components/shared/SectionWrapper';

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
        name: 'How do I create a QR code for free online?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Simply choose a QR code type from 1,459+ options, enter your data in the smart form, preview your QR code live, then download it in any of 7 formats — all completely free, no sign-up required.',
        },
      },
      {
        '@type': 'Question',
        name: 'What types of QR codes can I generate for free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can generate 1,459+ QR code types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, Phone, SMS, Google Maps, App Store links, and many more specialized types.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this QR code generator really 100% free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps.',
        },
      },
      {
        '@type': 'Question',
        name: 'What download sizes are available?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can download QR codes in any size from 64px to 3840px. There are 6 quick presets (S/M/L/XL/2K/4K), a custom pixel input, a continuous zoom slider, 8 drag handles, and keyboard arrow controls.',
        },
      },
      {
        '@type': 'Question',
        name: 'What are the print size presets?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'There are 10 print size presets: Card (25mm), Badge (35mm), Sticker (51mm), Phone (70mm), Post (105mm), Flyer (148mm), Tee (152mm), Door (200mm), A4 (210mm), and Banner (600mm).',
        },
      },
      {
        '@type': 'Question',
        name: 'What file formats can I download?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can download in 7 formats: PNG, SVG, PDF (A4/300DPI), JPG, WebP (30% smaller), EPS, and Transparent PNG. You can also download all 7 formats at once as a ZIP file.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I add my logo to a QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a PNG or JPG image up to 5MB. Adjust logo size from 10-35% with a slider. The tool automatically suggests ECC Level H for maximum protection and adds a white background behind the logo for better scanning.',
        },
      },
      {
        '@type': 'Question',
        name: 'What color presets are available?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'There are 36 color presets organized in three groups. High-contrast (WCAG AAA): Classic, Charcoal, Midnight, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Crimson, Emerald, Copper, and Inverted. High-scan (WCAG AA): Navy Mist, Pine, Cherry, Plum, Rust, Steel, Espresso, Berry, Arctic, Moss, Mahogany, Graphite, Marine, Volcano, and Storm. Industry-specific (WCAG AA+): Bitcoin, Medical, Cafe, Campus, Legal, and Tech. You can also use custom hex color pickers with contrast checking and a one-click reset button.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I customize beyond colors?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, beyond colors you can upload a logo, adjust size from 64-3840px, choose from 4 error correction levels, use 10 print size presets, and copy in 5 different clipboard modes.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is error correction?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Error correction allows a QR code to be read even when partially damaged. There are 4 levels: L (7% recovery), M (15% recovery), Q (25% recovery), and H (30% recovery). Higher levels make the QR code more resilient but denser.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does live preview work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The live preview updates in real-time as you type data, change colors, adjust size, or modify any setting. You see exactly what your QR code will look like before downloading, with instant validation feedback.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I copy to clipboard?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'There are 5 clipboard copy modes: Image (PNG bitmap), Raw (binary data), SVG code (markup), Base64 (data URI), and HTML embed (img tag). You can also use the Ctrl+C keyboard shortcut for quick copying.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I share directly from the tool?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can share via the Web Share API on supported devices or share directly to WhatsApp with smart message formatting.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does drag-to-resize work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The drag-to-resize feature provides 8 handles around the QR code preview. Drag any handle to resize the QR code in real-time. You can also use keyboard arrows for fine adjustments: ±16px or ±64px per press.',
        },
      },
      {
        '@type': 'Question',
        name: 'What keyboard shortcuts are available?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Keyboard shortcuts include: Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to focus search, and arrow keys to adjust size.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does it save my work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the tool auto-saves your session. When you return, your previous QR code type, form data, settings, and preferences are automatically restored. QR history also stores up to 50 previously generated codes with thumbnails.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does search work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Type any keyword in the search bar to instantly filter through all 1,459+ QR code types across 38 categories. Results update in real-time as you type, making it easy to find the exact QR type you need.',
        },
      },
      {
        '@type': 'Question',
        name: 'What size should I use for printing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'For printing, use the 10 print size presets: Card (25mm) for business cards, Sticker (51mm) for product labels, Flyer (148mm) for flyers, or larger sizes for posters and banners. Always use ECC Level H for printed QR codes.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to generate a UPI payment QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Select the UPI Payment category, choose from 24+ payment types, enter your UPI ID, amount, and transaction note. The tool generates a scannable UPI QR code compatible with all major payment apps.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to create a WiFi QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Select the WiFi category, enter your network name (SSID), select security type (WPA2 is the smart default), and enter the password. The tool auto-generates a scannable WiFi QR code that connects devices instantly.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use generated QR codes commercially?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, all generated QR codes can be used for any purpose including commercial use. There are no licensing restrictions, no attribution required, and no watermarks on any QR codes.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does it work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The QR code generation is 100% browser-based. Once the page loads, it works without an internet connection. No data is uploaded to any server — everything is processed locally on your device.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download all 7 formats at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the "Download All as ZIP" feature lets you download all 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG) in a single ZIP file with one click.',
        },
      },
      {
        '@type': 'Question',
        name: 'What validation does it perform?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The tool performs three-state validation: Valid (green — safe to use), Near Capacity (amber — close to data limit, may affect scannability), and Invalid (red — data exceeds QR code capacity). It also checks color contrast for readability.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does it work on all smartphones?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the tool is fully mobile-optimized with a sticky bottom action bar, touch-friendly drag handles, haptic vibration feedback, and responsive layouts that work on all screen sizes and devices.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndlessPro QR Code Generator',
    url: 'https://qrendless.pro/qr-generator/',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code generator with 1,459+ types across 38 categories. Generate, customize, and download QR codes in 7 formats with live preview, logo upload, color presets, and print size controls. 100% browser-based, no sign-up required.',
    featureList: [
      '1,459+ QR code types across 38 categories',
      '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      'Download all formats as ZIP',
      '36 color presets + custom color pickers',
      'Logo upload with smart ECC protection',
      '64px to 3840px size control',
      '10 print size presets',
      '5 clipboard copy modes',
      'Live real-time preview',
      'Three-state validation',
      'Drag-to-resize with 8 handles',
      '4 error correction levels (L/M/Q/H)',
      'QR history with 50 items',
      'Session auto-save and restore',
      'Keyboard shortcuts',
      'Web Share and WhatsApp sharing',
      '100% free with no watermarks',
      '100% browser-based, no server processing',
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
        item: 'https://qrendless.pro/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'QR Code Generator',
        item: 'https://qrendless.pro/qr-generator/',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'QR Code Generator',
    description:
      'Create free QR codes for URL, WiFi, vCard, UPI payment and more. No sign-up, no watermarks.',
    url: 'https://qrendless.pro/qr-generator/',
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
      title: 'Choose Your QR Code Type',
      description: 'Browse 1,459+ types across 38 categories. Search by keyword, explore by industry, or pick from popular types.',
      icon: Search,
      details: ['1,459+ QR types', '38 industry categories', 'Instant keyword search', 'Popular type shortcuts'],
    },
    {
      num: '02',
      title: 'Enter Your Data',
      description: 'Fill in smart forms with real-time validation, auto-complete, and sensible defaults for every QR type.',
      icon: Type,
      details: ['Custom form per type', 'Real-time validation', 'Smart defaults (WPA2, https://)', 'Section grouping'],
    },
    {
      num: '03',
      title: 'Preview & Customize',
      description: 'See your QR code update live as you type. Check validation status, adjust colors, add your logo, and set the perfect size.',
      icon: Eye,
      details: ['Live real-time preview', 'Three-state validation', '36 color presets', 'Logo upload + ECC H'],
    },
    {
      num: '04',
      title: 'Download, Copy, or Share',
      description: 'Export in 7 formats, copy in 5 modes, share via Web Share or WhatsApp, or print directly. All free.',
      icon: Download,
      details: ['7 export formats', '5 copy modes', 'Download All as ZIP', 'Web Share + WhatsApp'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Create Your QR Code in 4 Simple Steps"
        description="From choosing a type to downloading your finished QR code — the entire process takes under 30 seconds."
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

// ─── Section 2: Download Panel — Total Control ───────────────────────────────

function DownloadPanelSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: Sliders,
      title: 'Complete Size Control — 64px to 3840px',
      description:
        'Full control over your QR code dimensions with intuitive controls. Whether you need a tiny 64px icon or a massive 3840px 4K QR code, every size is available with zero quality loss.',
      details: [
        '6 quick presets: S (256px), M (512px), L (1024px), XL (1536px), 2K (2048px), 4K (3840px)',
        'Custom pixel input: type any value from 64 to 3840px',
        'Continuous zoom slider for smooth adjustments',
        '8 drag handles for visual resizing',
        'Keyboard arrows: ±16px fine, ±64px coarse adjustments',
        'Status bar with size check and ECC recommendations',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['64px–3840px', '6 Presets', 'Zoom Slider'],
    },
    {
      icon: Ruler,
      title: '10 Print Size Presets — Business Card to Banner',
      description:
        'Stop guessing what size your QR code should be. Our 10 print-optimized presets map directly to real-world physical dimensions with recommended scan distances.',
      details: [
        'Card (25mm) — Business cards, name badges',
        'Badge (35mm) — ID badges, event passes',
        'Sticker (51mm) — Product labels, packaging',
        'Phone (70mm) — Phone case, device screen',
        'Post (105mm) — Postcards, mailers',
        'Flyer (148mm) — A6 flyers, handouts',
        'Tee (152mm) — T-shirt printing',
        'Door (200mm) — Door signs, window displays',
        'A4 (210mm) — Full A4 page prints',
        'Banner (600mm) — Large banners, posters',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['10 Presets', 'mm Dimensions', 'Scan Distance'],
    },
    {
      icon: FileDown,
      title: '7 Export Formats + Download All as ZIP',
      description:
        'Export your QR code in any format you need — from web-ready PNG and SVG to print-ready PDF and EPS. Download all 7 formats at once in a single ZIP file.',
      details: [
        'PNG — Universal raster format, lossless quality',
        'SVG — Scalable vector, infinite resolution',
        'PDF — A4 page at 300DPI, print-ready',
        'JPG — Compressed for email and web',
        'WebP — 30% smaller than PNG, modern format',
        'EPS — Professional print and signage',
        'Transparent PNG — No background, overlay-ready',
        'Download All as ZIP — All 7 formats in one click',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['7 Formats', 'ZIP Download', '300DPI PDF'],
    },
    {
      icon: Palette,
      title: '36 Color Presets + Custom Color Pickers',
      description:
        'Choose from 36 professionally designed color presets or create your own with custom hex color pickers. Every preset includes a contrast check to ensure your QR code remains scannable.',
      details: [
        '36 curated presets: Classic, Charcoal, Midnight, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Crimson, Emerald, Copper, Inverted, Navy Mist, Pine, Cherry, Plum, Rust, Steel, Espresso, Berry, Arctic, Moss, Mahogany, Graphite, Marine, Volcano, Storm, Bitcoin, Medical, Cafe, Campus, Legal, Tech',
        'Custom hex color pickers for foreground and background',
        'Automatic contrast check for scannability',
        'One-click Reset button to restore defaults',
        'Real-time preview updates as you pick colors',
        'WCAG-compliant contrast validation',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['36 Presets', 'Custom Hex', 'Contrast Check'],
    },
    {
      icon: ImagePlus,
      title: 'Upload Your Logo — With Smart ECC Protection',
      description:
        'Add your brand logo to any QR code. The tool automatically recommends Error Correction Level H to ensure the QR code remains scannable even with a logo overlay.',
      details: [
        'Upload PNG or JPG images up to 5MB',
        'SVG files blocked for security (prevents code injection)',
        'Logo size slider from 10% to 35% of QR code area',
        'Automatic white background behind logo for contrast',
        'Smart ECC Level H suggestion when logo is added',
        'One-click logo removal to restore original QR code',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['5MB Upload', 'ECC H Auto', 'Logo Slider'],
    },
    {
      icon: Copy,
      title: '5 Clipboard Copy Modes + Share + Print',
      description:
        'Copy your QR code to clipboard in 5 different modes, share via native Web Share API or WhatsApp, or print directly from the browser. Every sharing option is free.',
      details: [
        'Image mode — Copy as PNG bitmap for pasting into docs',
        'Raw mode — Copy raw binary QR data',
        'SVG code — Copy SVG markup for web embedding',
        'Base64 — Copy data URI for inline embedding',
        'HTML embed — Copy complete <img> tag',
        'Ctrl+C keyboard shortcut for instant copying',
        'Web Share API on supported devices',
        'WhatsApp sharing with smart message formatting',
        'Direct print from browser',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['5 Copy Modes', 'Web Share', 'Print'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="download-panel">
      <SectionHeader
        badge="Download Panel"
        title="Total Control Over Every Detail"
        description="Every download, size, format, color, and sharing option — all free, all powerful, all yours."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <div className="space-y-12 sm:space-y-16">
        {features.map((feature, idx) => {
          const Icon = feature.icon;
          const isEven = idx % 2 === 0;
          return (
            <motion.div
              key={feature.title}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              variants={fadeUp}
              className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-6 lg:gap-10 items-center`}
            >
              {/* Text Side */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${feature.lightBg} dark:bg-gradient-to-br ${feature.darkBg} shrink-0`}>
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-foreground">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
                <ul className="space-y-2">
                  {feature.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <Badge
                  variant="outline"
                  className="mt-2 border-primary/20 dark:border-primary/30 bg-primary/10 dark:bg-primary/15 text-primary dark:text-foreground text-xs font-medium"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  100% Free — No Premium Unlock Needed
                </Badge>
              </div>
              {/* Visual Card Side */}
              <div className="flex-1 w-full max-w-md">
                <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-muted/30">
                  <CardContent className="p-8 flex flex-col items-center gap-5 text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${feature.color} shadow-lg`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-foreground">{feature.title.split('—')[0].trim()}</h4>
                    <div className="flex flex-wrap justify-center gap-2">
                      {feature.badges.map((badge) => (
                        <Badge
                          key={badge}
                          variant="secondary"
                          className="text-xs font-medium"
                        >
                          {badge}
                        </Badge>
                      ))}
                    </div>
                    <div className="w-full h-1 rounded-full bg-gradient-to-r from-muted via-muted-foreground/20 to-muted" />
                    <p className="text-xs text-muted-foreground">
                      Fully customizable — no restrictions, no paywalls
                    </p>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 3: Live Preview & Validation ────────────────────────────────────

function LivePreviewSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Eye,
      title: 'Live Real-Time Preview',
      description: 'See your QR code update instantly as you type data, change colors, adjust size, or modify any setting. No waiting, no refresh needed.',
    },
    {
      icon: Gauge,
      title: 'Three-State Validation',
      description: 'Real-time data capacity check with three states: Valid (green), Near Capacity (amber), and Invalid (red). Always know if your QR code will scan reliably.',
    },
    {
      icon: Maximize2,
      title: 'Drag-to-Resize',
      description: '8 drag handles around the QR code let you visually resize in real-time. Drag any corner or edge to get the exact dimensions you need.',
    },
    {
      icon: Ruler,
      title: 'Print Size Display',
      description: 'See physical dimensions in millimeters alongside pixel size. Get recommended scan distances for each print size preset.',
    },
    {
      icon: Shield,
      title: 'Color Contrast Check',
      description: 'WCAG-compliant contrast validation ensures your foreground and background colors produce a scannable QR code. Never worry about unreadable codes.',
    },
    {
      icon: Settings,
      title: '4 Error Correction Levels',
      description: 'Choose from L (7% recovery), M (15%), Q (25%), or H (30%). Higher levels protect against damage but increase density. Auto-suggests H when logo is added.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="live-preview">
      <SectionHeader
        badge="Live Preview"
        title="See Your QR Code Come to Life"
        description="Real-time preview, instant validation, and visual controls — everything updates as you work."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: Smart Form System ────────────────────────────────────────────

function SmartFormSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Type,
      title: '16 Field Types',
      description: 'Text, URL, email, phone, select, checkbox, slider, color picker, textarea, number, date, time, password, hidden, range, and group fields — each optimized for its data type.',
    },
    {
      icon: BadgeCheck,
      title: 'Real-Time Validation',
      description: 'Instant error messages as you type with shake effects on invalid fields. Email format, URL structure, phone patterns, and custom rules all checked live.',
    },
    {
      icon: Zap,
      title: 'Smart Defaults',
      description: 'WPA2 auto-selected for WiFi, https:// auto-added for URLs, country code pre-filled for phones. Every form starts with the most common sensible defaults.',
    },
    {
      icon: Layers,
      title: 'Section Grouping',
      description: 'Related fields organized in logical sections: WiFi Network and Security for WiFi, Personal/Work/Address for vCard, making complex forms easy to navigate.',
    },
    {
      icon: Eye,
      title: 'Encoded Preview',
      description: 'See the raw QR data string before generation. Understand exactly what data your QR code contains and verify encoding is correct.',
    },
    {
      icon: Zap,
      title: 'Live QR Generation',
      description: 'QR code updates instantly as you modify any field. No need to click "generate" — the preview refreshes automatically on every keystroke.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="smart-forms">
      <SectionHeader
        badge="Smart Forms"
        title="Intelligent Forms for Every QR Type"
        description="Custom-built forms with validation, smart defaults, and section grouping make entering data fast and error-free."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Productivity Features ────────────────────────────────────────

function ProductivitySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Save,
      title: 'Session Save',
      description: 'Your work auto-saves to session storage. Close the tab and come back — your QR type, form data, and settings are all restored automatically.',
    },
    {
      icon: RotateCcw,
      title: 'QR History — 50 Items',
      description: 'Browse up to 50 previously generated QR codes with thumbnails. Restore any past QR code with one click, including all its data and settings.',
    },
    {
      icon: Keyboard,
      title: 'Keyboard Shortcuts',
      description: 'Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to focus search, arrow keys to adjust size. Power users rejoice.',
    },
    {
      icon: Gift,
      title: 'Custom Filenames',
      description: 'Automatic filename generation with type prefix and optional date stamp. Download organized files like "qrendlesspro-url-2025-01-15.png" every time.',
    },
    {
      icon: Share2,
      title: 'Native Sharing',
      description: 'Share directly via Web Share API on supported devices. WhatsApp sharing with smart message formatting. One tap to send your QR code anywhere.',
    },
    {
      icon: Smartphone,
      title: 'Mobile Optimized',
      description: 'Sticky bottom action bar, haptic vibration feedback, touch-friendly drag handles, and responsive layouts that work perfectly on any screen size.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="productivity">
      <SectionHeader
        badge="Productivity"
        title="Built for Speed and Efficiency"
        description="Session persistence, keyboard shortcuts, QR history, and mobile-first design — every detail saves you time."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Popular QR Code Types ────────────────────────────────────────

function PopularTypesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    {
      icon: Link,
      title: 'URL / Website',
      description: 'Link to any webpage, landing page, or online resource. Supports short URLs, UTM parameters, and deep links.',
      count: '20+',
    },
    {
      icon: Wifi,
      title: 'WiFi',
      description: 'Let customers connect to your WiFi instantly. Supports WPA/WPA2/WEP with auto-security detection.',
      count: '3',
    },
    {
      icon: CreditCard,
      title: 'UPI Payment',
      description: 'Accept payments via UPI QR codes. Compatible with all major payment apps and banks in India.',
      count: '25+',
    },
    {
      icon: User,
      title: 'vCard Contact',
      description: 'Share your complete contact information. Phone, email, address, social profiles — all in one scan.',
      count: '5+',
    },
    {
      icon: Mail,
      title: 'Email',
      description: 'Pre-fill email recipients, subject lines, and body text. One scan opens a ready-to-send email.',
      count: '3',
    },
    {
      icon: Phone,
      title: 'Phone / SMS',
      description: 'Initiate phone calls or pre-fill SMS messages. Perfect for customer support and feedback collection.',
      count: '4',
    },
    {
      icon: MapPin,
      title: 'Google Maps',
      description: 'Share precise locations, directions, or place info. Supports coordinates, plus codes, and business listings.',
      count: '5+',
    },
    {
      icon: Smartphone,
      title: 'App Store',
      description: 'Direct users to your app on App Store, Google Play, or any app marketplace. Smart platform detection.',
      count: '4',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="popular-types">
      <SectionHeader
        badge="Popular Types"
        title="The Most Used QR Code Types"
        description="From URLs to UPI payments — these are the QR code types people generate most often."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div key={type.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15 shrink-0">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-semibold text-foreground">{type.title}</h3>
                      <Badge variant="secondary" className="text-xs font-medium shrink-0">
                        {type.count} types
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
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

// ─── Section 7: 38 Industry Categories ───────────────────────────────────────

function IndustryCategoriesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const highlights = [
    { icon: UtensilsCrossed, name: 'Food & Restaurant', count: 162, desc: 'Menus, ordering, reservations, reviews, loyalty programs' },
    { icon: Package, name: 'Smart Packaging', count: 107, desc: 'Product info, authenticity, supply chain tracking' },
    { icon: Car, name: 'Automotive', count: 102, desc: 'Vehicle info, service records, parts tracking' },
    { icon: Building2, name: 'Real Estate', count: 96, desc: 'Property tours, virtual open houses, agent contacts' },
    { icon: Megaphone, name: 'Marketing & Analytics', count: 86, desc: 'Campaign tracking, UTM codes, conversion pixels' },
    { icon: Sparkles, name: 'Creative & Design', count: 69, desc: 'Portfolios, AR experiences, interactive art' },
    { icon: Gamepad2, name: 'Gaming & Esports', count: 77, desc: 'Tournament signups, team profiles, live streams' },
    { icon: ShoppingBag, name: 'E-Commerce', count: 41, desc: 'Product pages, checkout links, wishlist sharing' },
    { icon: Bot, name: 'AI & Automation', count: 31, desc: 'Chatbot links, AI tool access, automation triggers' },
    { icon: Cloud, name: 'Cloud Kitchen & Delivery', count: 30, desc: 'Order links, delivery tracking, kitchen menus' },
    { icon: GraduationCap, name: 'Education', count: 25, desc: 'Course links, attendance, resource sharing' },
    { icon: HeartPulse, name: 'Healthcare', count: 25, desc: 'Patient records, appointment booking, health cards' },
  ];

  return (
    <SectionWrapper className="bg-background" id="categories">
      <SectionHeader
        badge="38 Categories"
        title="A QR Code Type for Every Industry"
        description="1,459+ specialized QR code types organized across 38 industry-specific categories."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {highlights.map((cat) => {
          const Icon = cat.icon;
          return (
            <motion.div key={cat.name} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-medium">
                      {cat.count} types
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{cat.name}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{cat.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
      <p className="text-center text-sm text-muted-foreground mt-8">
        …and 26 more categories covering Business, Finance, Travel, Legal, Environment, Music, and more.
      </p>
    </SectionWrapper>
  );
}

// ─── Section 8: Use Cases ────────────────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: UtensilsCrossed,
      title: 'Restaurants & Cafes',
      description: 'Replace paper menus with scannable QR codes. Link to digital menus, ordering systems, Google reviews, and loyalty programs. Update instantly without reprinting.',
      tags: ['Digital Menu', 'Ordering', 'Reviews'],
    },
    {
      icon: Megaphone,
      title: 'Marketing Campaigns',
      description: 'Track every campaign with UTM-tagged QR codes. Measure scan rates, geographic data, and conversion. A/B test different codes for different channels.',
      tags: ['UTM Tracking', 'A/B Testing', 'Analytics'],
    },
    {
      icon: Building2,
      title: 'Real Estate',
      description: 'Property tour QR codes on "For Sale" signs. Virtual walkthroughs, agent contact, mortgage calculators, and scheduling — all from one scan.',
      tags: ['Property Tour', 'Agent Contact', 'Scheduling'],
    },
    {
      icon: HeartPulse,
      title: 'Healthcare',
      description: 'Patient ID QR codes, appointment scheduling, prescription info, and emergency contacts. HIPAA-friendly with zero server data processing.',
      tags: ['Patient ID', 'Appointments', 'Emergency'],
    },
    {
      icon: GraduationCap,
      title: 'Education',
      description: 'Course material links, attendance tracking, event registration, and campus navigation. Students scan once, access everything.',
      tags: ['Course Links', 'Attendance', 'Campus Nav'],
    },
    {
      icon: ShoppingBag,
      title: 'Retail & E-Commerce',
      description: 'Product detail pages, review collection, loyalty signups, and checkout links. Bridge in-store and online shopping seamlessly.',
      tags: ['Product Info', 'Loyalty', 'Checkout'],
    },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/15 text-white/90">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            QR Codes Powering Every Industry
          </h2>
          <p className="text-white/70 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From restaurants to hospitals, see how businesses use QR codes to connect, engage, and grow.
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
                      <Icon className="h-6 w-6 text-white/90" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-white/70 leading-relaxed">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs font-medium bg-white/15 text-white/80 hover:bg-white/25">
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

// ─── Section 9: Problems Solved ──────────────────────────────────────────────

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'QR codes too small or blurry for printing',
      solution: '10 print size presets from Card (25mm) to Banner (600mm) with 300DPI PDF output ensures crisp prints every time.',
    },
    {
      problem: 'QR codes become unreadable with logo overlay',
      solution: 'Smart ECC Level H auto-suggestion when logo is added. 30% error correction keeps codes scannable even with branding.',
    },
    {
      problem: 'No idea what size QR code to use',
      solution: '6 quick presets (S/M/L/XL/2K/4K) plus physical dimension display in millimeters with recommended scan distances.',
    },
    {
      problem: 'Need different formats for different uses',
      solution: '7 export formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) plus Download All as ZIP — one click, all formats.',
    },
    {
      problem: 'Custom colors make QR codes unscannable',
      solution: '30 curated color presets with WCAG contrast validation. Custom pickers include real-time contrast checking.',
    },
    {
      problem: 'Too many QR code types to find what you need',
      solution: 'Instant keyword search across 1,459+ types. 38 industry categories. Popular type shortcuts for the most common needs.',
    },
    {
      problem: 'Lost work when browser tab closes',
      solution: 'Session auto-save restores your QR type, form data, and settings. QR history stores 50 previously generated codes with thumbnails.',
    },
    {
      problem: 'Need to share QR codes quickly',
      solution: '5 clipboard copy modes, Web Share API, WhatsApp sharing with smart formatting, and direct print — all built in.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every QR Challenge Has a Solution"
        description="Real problems, real solutions — built into every feature of this QR code generator."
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
                  <ArrowRight className="h-5 w-5 text-primary dark:text-foreground" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary dark:text-foreground shrink-0" />
                    <h4 className="text-sm font-semibold text-primary dark:text-foreground">Solution</h4>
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

// ─── Section 10: Every Feature Is Free ───────────────────────────────────────

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const freeItems = [
    '1,459+ QR code types — all unlocked',
    '7 export formats including SVG, PDF, EPS',
    'Download All as ZIP',
    '36 color presets + custom color pickers',
    'Logo upload with ECC H protection',
    '64px to 3840px size control',
    '10 print size presets',
    '5 clipboard copy modes',
    'Live real-time preview',
    'Three-state validation',
    'QR history with 50 items',
    'Session auto-save and restore',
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
            <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              This tool will never charge you. No premium tiers will ever be added. Every feature you see today will remain free tomorrow, next month, and forever.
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

// ─── Section 11: FAQ ─────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'How do I create a QR code for free online?',
      a: 'Simply choose a QR code type from 1,459+ options, enter your data in the smart form, preview your QR code live, then download it in any of 7 formats — all completely free, no sign-up required.',
    },
    {
      q: 'What types of QR codes can I generate for free?',
      a: 'You can generate 1,459+ QR code types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, Phone, SMS, Google Maps, App Store links, and many more specialized types.',
    },
    {
      q: 'Is this QR code generator really 100% free?',
      a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps.',
    },
    {
      q: 'What download sizes are available?',
      a: 'You can download QR codes in any size from 64px to 3840px. There are 6 quick presets (S/M/L/XL/2K/4K), a custom pixel input, a continuous zoom slider, 8 drag handles, and keyboard arrow controls.',
    },
    {
      q: 'What are the print size presets?',
      a: 'There are 10 print size presets: Card (25mm), Badge (35mm), Sticker (51mm), Phone (70mm), Post (105mm), Flyer (148mm), Tee (152mm), Door (200mm), A4 (210mm), and Banner (600mm).',
    },
    {
      q: 'What file formats can I download?',
      a: 'You can download in 7 formats: PNG, SVG, PDF (A4/300DPI), JPG, WebP (30% smaller), EPS, and Transparent PNG. You can also download all 7 formats at once as a ZIP file.',
    },
    {
      q: 'How do I add my logo to a QR code?',
      a: 'Upload a PNG or JPG image up to 5MB. Adjust logo size from 10-35% with a slider. The tool automatically suggests ECC Level H for maximum protection and adds a white background behind the logo for better scanning.',
    },
    {
      q: 'What color presets are available?',
      a: 'There are 36 color presets organized in three groups. High-contrast (WCAG AAA): Classic, Charcoal, Midnight, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Crimson, Emerald, Copper, and Inverted. High-scan (WCAG AA): Navy Mist, Pine, Cherry, Plum, Rust, Steel, Espresso, Berry, Arctic, Moss, Mahogany, Graphite, Marine, Volcano, and Storm. Industry-specific (WCAG AA+): Bitcoin, Medical, Cafe, Campus, Legal, and Tech. You can also use custom hex color pickers with contrast checking and a one-click reset button.',
    },
    {
      q: 'What is error correction?',
      a: 'Error correction allows a QR code to be read even when partially damaged. There are 4 levels: L (7% recovery), M (15% recovery), Q (25% recovery), and H (30% recovery). Higher levels make the QR code more resilient but denser.',
    },
    {
      q: 'How does live preview work?',
      a: 'The live preview updates in real-time as you type data, change colors, adjust size, or modify any setting. You see exactly what your QR code will look like before downloading, with instant validation feedback.',
    },
    {
      q: 'How do I copy to clipboard?',
      a: 'There are 5 clipboard copy modes: Image (PNG bitmap), Raw (binary data), SVG code (markup), Base64 (data URI), and HTML embed (img tag). You can also use the Ctrl+C keyboard shortcut for quick copying.',
    },
    {
      q: 'Does it save my work?',
      a: 'Yes, the tool auto-saves your session. When you return, your previous QR code type, form data, settings, and preferences are automatically restored. QR history also stores up to 50 previously generated codes with thumbnails.',
    },
    {
      q: 'How does search work?',
      a: 'Type any keyword in the search bar to instantly filter through all 1,459+ QR code types across 38 categories. Results update in real-time as you type, making it easy to find the exact QR type you need.',
    },
    {
      q: 'What size should I use for printing?',
      a: 'For printing, use the 10 print size presets: Card (25mm) for business cards, Sticker (51mm) for product labels, Flyer (148mm) for flyers, or larger sizes for posters and banners. Always use ECC Level H for printed QR codes.',
    },
    {
      q: 'How to generate a UPI payment QR code?',
      a: 'Select the UPI Payment category, choose from 24+ payment types, enter your UPI ID, amount, and transaction note. The tool generates a scannable UPI QR code compatible with all major payment apps.',
    },
    {
      q: 'How to create a WiFi QR code?',
      a: 'Select the WiFi category, enter your network name (SSID), select security type (WPA2 is the smart default), and enter the password. The tool auto-generates a scannable WiFi QR code that connects devices instantly.',
    },
    {
      q: 'Can I use generated QR codes commercially?',
      a: 'Yes, all generated QR codes can be used for any purpose including commercial use. There are no licensing restrictions, no attribution required, and no watermarks on any QR codes.',
    },
    {
      q: 'Does it work offline?',
      a: 'The QR code generation is 100% browser-based. Once the page loads, it works without an internet connection. No data is uploaded to any server — everything is processed locally on your device.',
    },
    {
      q: 'Can I download all 7 formats at once?',
      a: 'Yes, the "Download All as ZIP" feature lets you download all 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG) in a single ZIP file with one click.',
    },
    {
      q: 'What validation does it perform?',
      a: 'The tool performs three-state validation: Valid (green — safe to use), Near Capacity (amber — close to data limit, may affect scannability), and Invalid (red — data exceeds QR code capacity). It also checks color contrast for readability.',
    },
    {
      q: 'Does it work on all smartphones?',
      a: 'Yes, the tool is fully mobile-optimized with a sticky bottom action bar, touch-friendly drag handles, haptic vibration feedback, and responsive layouts that work on all screen sizes and devices.',
    },
    {
      q: 'How does drag-to-resize work?',
      a: 'The drag-to-resize feature provides 8 handles around the QR code preview. Drag any handle to resize the QR code in real-time. You can also use keyboard arrows for fine adjustments: ±16px or ±64px per press.',
    },
    {
      q: 'What keyboard shortcuts are available?',
      a: 'Keyboard shortcuts include: Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to focus search, and arrow keys to adjust size.',
    },
    {
      q: 'Can I share directly from the tool?',
      a: 'Yes, you can share via the Web Share API on supported devices or share directly to WhatsApp with smart message formatting.',
    },
    {
      q: 'Is my data safe?',
      a: 'Absolutely. QR code generation happens 100% in your browser. No data is ever uploaded to any server. Your QR code content, form data, and settings never leave your device.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free QR code generator."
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
    { icon: Lock, text: 'Zero Data Collection' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: QrCode, text: '1,459+ QR Types' },
    { icon: Download, text: '7 Export Formats' },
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
            Ready to Create Your QR Code?
          </h2>
          <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            1,459+ QR code types. 7 export formats. Live preview. Logo upload. All free, forever. No sign-up required.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-white/80" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-white/40 text-xs">
          QREndlessPro · 100% Browser-Based QR Generation · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function QRGeneratorLandingPage() {
  const step = useQRStore((s) => s.step);
  const selectedCategoryId = useQRStore((s) => s.selectedCategoryId);

  // When user is still choosing a type (category grid visible), let the
  // category grid render at natural height so ALL categories and type tags
  // are visible. The entire page scrolls together with SEO content below.
  // When they've selected a type and are entering data or downloading, give
  // the tool full viewport height for the form/preview layout and hide SEO.
  const isChoosingType = step === 'choose-type' && selectedCategoryId === null;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={
          isChoosingType
            ? 'shrink-0 flex flex-col'
            : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col'
        }
        data-scroll-pass
      >
        <QREndlessApp />
      </div>
      {isChoosingType && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero H1 ─── Must be the first heading on the page for Google */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                QR Code Generator
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Free online QR code generator with 1,459+ types. Create URL, WiFi, vCard, UPI QR codes instantly. PNG, SVG, PDF export. No watermarks, no sign-up.
              </p>
            </div>
          </section>
          <QRDemoImageHero currentMode="single" />
          <HowItWorksSection />
          <DownloadPanelSection />
          <LivePreviewSection />
          <SmartFormSection />
          <ProductivitySection />
          <PopularTypesSection />
          <IndustryCategoriesSection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection currentMode="single" />
          <FinalCTASection />
        </div>
      )}
      {isChoosingType && <PremiumFooter />}
    </div>
  );
}
