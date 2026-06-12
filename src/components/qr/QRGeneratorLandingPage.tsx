'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import { useModeStore, type AppMode } from '@/lib/mode-store';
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
  BookOpen,
  UtensilsCrossed,
  ShoppingBag,
  Ticket,
  HeartPulse,
  XCircle,
  QrCode,
  Download,
  Search,
} from 'lucide-react';

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

// ─── Section Wrapper ─────────────────────────────────────────────────────────

function SectionWrapper({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      variants={fadeUp}
      className={`py-16 sm:py-20 lg:py-24 px-4 sm:px-6 ${className}`}
    >
      <div className="mx-auto max-w-7xl">{children}</div>
    </motion.section>
  );
}

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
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
          text: 'Simply choose a QR code type from 1,469+ options, enter your data in the smart form, preview your QR code live, then download it in any of 7 formats — all completely free, no sign-up required.',
        },
      },
      {
        '@type': 'Question',
        name: 'What types of QR codes can I generate for free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can generate 1,469+ QR code types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, Phone, SMS, Google Maps, App Store links, and many more specialized types.',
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
          text: 'You can download QR codes in any size from 64px to 4096px. There are 5 quick presets (S/M/L/XL/4K), a custom pixel input, a continuous zoom slider, 8 drag handles, and keyboard arrow controls.',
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
          text: 'There are 12 color presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, and Inverted. You can also use custom hex color pickers with contrast checking and a one-click reset button.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I customize beyond colors?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, beyond colors you can upload a logo, adjust size from 64-4096px, choose from 4 error correction levels, use 10 print size presets, and copy in 5 different clipboard modes.',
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
          text: 'Type any keyword in the search bar to instantly filter through all 1,469+ QR code types across 38 categories. Results update in real-time as you type, making it easy to find the exact QR type you need.',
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
          text: 'Select the UPI Payment category, choose from 25+ payment types, enter your UPI ID, amount, and transaction note. The tool generates a scannable UPI QR code compatible with all major payment apps.',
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
    name: 'QRForge QR Code Generator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code generator with 1,469+ types across 38 categories. Generate, customize, and download QR codes in 7 formats with live preview, logo upload, color presets, and print size controls. 100% browser-based, no sign-up required.',
    featureList: [
      '1,469+ QR code types across 38 categories',
      '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      'Download all formats as ZIP',
      '12 color presets + custom color pickers',
      'Logo upload with smart ECC protection',
      '64px to 4096px size control',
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
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      ratingCount: '12500',
    },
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
    </>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      title: 'Choose Your QR Code Type',
      description: 'Browse 1,469+ types across 38 categories. Search by keyword, explore by industry, or pick from popular types.',
      icon: Search,
      details: ['1,469+ QR types', '38 industry categories', 'Instant keyword search', 'Popular type shortcuts'],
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
      details: ['Live real-time preview', 'Three-state validation', '12 color presets', 'Logo upload + ECC H'],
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
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {/* Connector line (desktop only) */}
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-emerald-300 to-teal-300 dark:from-emerald-700 dark:to-teal-700" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/10 to-teal-600/10 dark:from-emerald-500/20 dark:to-teal-600/20 shrink-0">
                      <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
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
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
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
  const features = [
    {
      icon: Sliders,
      title: 'Complete Size Control — 64px to 4096px',
      description:
        'Full control over your QR code dimensions with intuitive controls. Whether you need a tiny 64px icon or a massive 4096px billboard, every size is available with zero quality loss.',
      details: [
        '5 quick presets: S (256px), M (512px), L (1024px), XL (2048px), 4K (4096px)',
        'Custom pixel input: type any value from 64 to 4096px',
        'Continuous zoom slider for smooth adjustments',
        '8 drag handles for visual resizing',
        'Keyboard arrows: ±16px fine, ±64px coarse adjustments',
        'Status bar with size check and ECC recommendations',
      ],
      color: 'from-indigo-500 to-indigo-600',
      lightBg: 'from-indigo-500/10 to-indigo-600/10',
      darkBg: 'from-indigo-500/20 to-indigo-600/20',
      badges: ['64px–4096px', '5 Presets', 'Zoom Slider'],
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
      color: 'from-emerald-500 to-teal-600',
      lightBg: 'from-emerald-500/10 to-teal-600/10',
      darkBg: 'from-emerald-500/20 to-teal-600/20',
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
      color: 'from-rose-500 to-pink-600',
      lightBg: 'from-rose-500/10 to-pink-600/10',
      darkBg: 'from-rose-500/20 to-pink-600/20',
      badges: ['7 Formats', 'ZIP Download', '300DPI PDF'],
    },
    {
      icon: Palette,
      title: '12 Color Presets + Custom Color Pickers',
      description:
        'Choose from 12 professionally designed color presets or create your own with custom hex color pickers. Every preset includes a contrast check to ensure your QR code remains scannable.',
      details: [
        '12 curated presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
        'Custom hex color pickers for foreground and background',
        'Automatic contrast check for scannability',
        'One-click Reset button to restore defaults',
        'Real-time preview updates as you pick colors',
        'WCAG-compliant contrast validation',
      ],
      color: 'from-amber-500 to-orange-600',
      lightBg: 'from-amber-500/10 to-orange-600/10',
      darkBg: 'from-amber-500/20 to-orange-600/20',
      badges: ['12 Presets', 'Custom Hex', 'Contrast Check'],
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
      color: 'from-sky-500 to-cyan-600',
      lightBg: 'from-sky-500/10 to-cyan-600/10',
      darkBg: 'from-sky-500/20 to-cyan-600/20',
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
      color: 'from-violet-500 to-purple-600',
      lightBg: 'from-violet-500/10 to-purple-600/10',
      darkBg: 'from-violet-500/20 to-purple-600/20',
      badges: ['5 Copy Modes', 'Web Share', 'Print'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="download-panel">
      <SectionHeader
        badge="Download Panel"
        title="Total Control Over Every Detail"
        description="Every download, size, format, color, and sharing option — all free, all powerful, all yours."
        badgeColor="bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400"
      />
      <div className="space-y-12 sm:space-y-16">
        {features.map((feature, idx) => {
          const Icon = feature.icon;
          const isEven = idx % 2 === 0;
          return (
            <motion.div
              key={feature.title}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
              variants={fadeUp}
              className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-6 lg:gap-10 items-center`}
            >
              {/* Text Side */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${feature.lightBg} dark:bg-gradient-to-br ${feature.darkBg} shrink-0`}>
                    <Icon className={`h-5 w-5 bg-gradient-to-br ${feature.color} bg-clip-text`} style={{ color: 'inherit' }} />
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
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <Badge
                  variant="outline"
                  className="mt-2 border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  100% Free — No Premium Unlock Needed
                </Badge>
              </div>
              {/* Visual Card Side */}
              <div className="flex-1 w-full max-w-md">
                <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-muted/30">
                  <CardContent className="p-8 flex flex-col items-center gap-5 text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.color} shadow-lg`}>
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
        badgeColor="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20">
                    <Icon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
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
        badgeColor="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20">
                    <Icon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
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
      description: 'Automatic filename generation with type prefix and optional date stamp. Download organized files like "qrforge-url-2025-01-15.png" every time.',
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
        badgeColor="bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 dark:bg-violet-500/20">
                    <Icon className="h-6 w-6 text-violet-600 dark:text-violet-400" />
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
        badgeColor="bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div key={type.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card group">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 dark:bg-rose-500/20 shrink-0 group-hover:bg-rose-500/20 dark:group-hover:bg-rose-500/30 transition-colors">
                    <Icon className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-foreground">{type.title}</h3>
                      <Badge variant="secondary" className="text-xs font-medium">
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
  const categories = [
    { emoji: '💬', name: 'Communication', count: 24, description: 'Phone, SMS, email, and messaging QR codes for instant communication.' },
    { emoji: '🌐', name: 'URL & Website', count: 20, description: 'Website links, landing pages, and deep links for online destinations.' },
    { emoji: '💳', name: 'Payment', count: 25, description: 'UPI, Bitcoin, PayPal, and other payment QR codes for transactions.' },
    { emoji: '📱', name: 'Social Media', count: 22, description: 'Instagram, Twitter, LinkedIn, TikTok, and social profile QR codes.' },
    { emoji: '🍽️', name: 'Food & Restaurant', count: 162, description: 'Menus, ordering, reservations, nutritional info, and restaurant QR codes.' },
    { emoji: '🤖', name: 'AI & Automation', count: 31, description: 'ChatGPT links, AI tool integrations, and automation workflow QR codes.' },
    { emoji: '📈', name: 'Marketing', count: 86, description: 'Campaign tracking, UTM codes, A/B testing, and marketing QR codes.' },
    { emoji: '📦', name: 'Smart Packaging', count: 107, description: 'Product info, authenticity verification, and packaging QR codes.' },
    { emoji: '🏠', name: 'Real Estate', count: 96, description: 'Property listings, virtual tours, and real estate QR codes.' },
    { emoji: '🚗', name: 'Automotive', count: 102, description: 'Vehicle info, service records, and automotive QR codes.' },
    { emoji: '🖥️', name: 'Websites', count: 21, description: 'Website builders, CMS links, and web platform QR codes.' },
    { emoji: '💹', name: 'Finance', count: 18, description: 'Banking, investment, insurance, and financial QR codes.' },
  ];

  return (
    <SectionWrapper className="bg-background" id="categories">
      <SectionHeader
        badge="38 Categories"
        title="Every Industry, Every Use Case"
        description="Organized into 38 industry-specific categories with 1,469+ QR code types — find exactly what you need."
        badgeColor="bg-teal-50 text-teal-700 dark:bg-teal-950/30 dark:text-teal-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
      >
        {categories.map((cat) => (
          <motion.div key={cat.name} variants={staggerChild}>
            <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card group cursor-default">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl" role="img" aria-label={cat.name}>
                    {cat.emoji}
                  </span>
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate">{cat.name}</h3>
                    <Badge
                      variant="secondary"
                      className="text-xs font-medium shrink-0 bg-teal-50 text-teal-700 dark:bg-teal-950/30 dark:text-teal-400"
                    >
                      {cat.count}
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{cat.description}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 8: Use Cases ────────────────────────────────────────────────────

function UseCasesSection() {
  const useCases = [
    {
      icon: Megaphone,
      title: 'Digital Marketing',
      description: 'Create campaign tracking QR codes with UTM parameters. Run A/B tests with different QR codes. Track scans, measure ROI, and optimize your marketing funnel — all from free, static QR codes.',
    },
    {
      icon: BookOpen,
      title: 'Print & Publishing',
      description: 'Add QR codes to magazines, books, newspapers, and brochures. Link to supplementary content, author pages, or subscription forms. Print-ready PDF export at 300DPI.',
    },
    {
      icon: UtensilsCrossed,
      title: 'Restaurants & Hospitality',
      description: 'Generate digital menu QR codes, online ordering links, reservation systems, and feedback forms. 162 food & restaurant QR types available across 10 subcategories.',
    },
    {
      icon: ShoppingBag,
      title: 'Retail & E-Commerce',
      description: 'Product information QR codes, payment links, review collection, loyalty programs, and return processing. 107 smart packaging types for product labels and boxes.',
    },
    {
      icon: Ticket,
      title: 'Events & Conferences',
      description: 'Event tickets, schedules, speaker profiles, networking vCards, and venue maps. Generate all event QR codes at once with ZIP download.',
    },
    {
      icon: HeartPulse,
      title: 'Healthcare',
      description: 'Patient information, appointment booking, prescription details, medical records access, and emergency contact QR codes. Privacy-first with 100% browser-based processing.',
    },
  ];

  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-12 sm:mb-16">
          <Badge
            variant="outline"
            className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/10 text-white/80"
          >
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Trusted Across Every Industry
          </h2>
          <p className="text-white/60 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From digital marketing to healthcare — see how professionals use our free QR code generator in their daily workflows.
          </p>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {useCases.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <motion.div key={useCase.title} variants={staggerChild}>
                <Card className="h-full border-0 shadow-lg bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-colors">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-white/70 leading-relaxed">{useCase.description}</p>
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
  const problems = [
    {
      problem: 'Watermarks on free QR codes',
      solution: 'No watermarks ever — clean, professional output',
    },
    {
      problem: 'Only 5-10 QR types available',
      solution: '1,469+ types across 38 categories',
    },
    {
      problem: 'SVG and EPS locked behind paywalls',
      solution: 'All 7 formats free — PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
    },
    {
      problem: 'Data uploaded to external servers',
      solution: '100% browser-based — your data never leaves your device',
    },
    {
      problem: 'QR codes expire after limited time',
      solution: 'Static codes work forever — no expiration, no renewal',
    },
    {
      problem: 'Customization requires paid plan',
      solution: 'All customization free — colors, logo, size, ECC levels',
    },
    {
      problem: 'Sign-up required to generate',
      solution: 'No account needed — generate immediately, zero friction',
    },
    {
      problem: 'No size control — stuck with default',
      solution: 'Full size control: 64-4096px + 10 print presets',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Frustration, Solved"
        description="We built this tool because we were tired of the limitations other QR generators impose. Here's what we fixed."
        badgeColor="bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="space-y-4"
      >
        {problems.map((item, idx) => {
          const isEven = idx % 2 === 0;
          return (
            <motion.div
              key={item.problem}
              variants={staggerChild}
              className={`flex flex-col ${isEven ? 'sm:flex-row' : 'sm:flex-row-reverse'} gap-4 items-stretch`}
            >
              {/* Problem */}
              <div className="flex-1 flex items-start gap-3 p-5 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/30 dark:border-red-800/20">
                <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 uppercase tracking-wider mb-1">Problem</p>
                  <p className="text-sm text-red-700 dark:text-red-300 font-medium">{item.problem}</p>
                </div>
              </div>
              {/* Arrow (desktop) */}
              <div className="hidden sm:flex items-center justify-center">
                <ArrowRight className="h-5 w-5 text-muted-foreground/40" />
              </div>
              {/* Solved */}
              <div className="flex-1 flex items-start gap-3 p-5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/20">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">Solved</p>
                  <p className="text-sm text-emerald-700 dark:text-emerald-300 font-medium">{item.solution}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 10: Every Feature Is Free ───────────────────────────────────────

function EveryFeatureFreeSection() {
  const checklist = [
    'All 1,469+ QR code types',
    'All 7 export formats',
    'All 12 color presets',
    'Logo upload with ECC protection',
    'All sizes from 64px to 4096px',
    'All 10 print size presets',
    'Drag-to-resize with 8 handles',
    '5 clipboard copy modes',
    'Live real-time preview',
    'QR history with 50 items',
    'Session auto-save and restore',
    'Keyboard shortcuts',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Feature Is Free"
        description='No premium tiers, no feature gates, no "upgrade to unlock" messages. Every single feature is available to every user, forever.'
        badgeColor="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12"
      >
        {checklist.map((item) => (
          <motion.div
            key={item}
            variants={staggerChild}
            className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50/30 dark:bg-emerald-950/10 border border-emerald-200/20 dark:border-emerald-800/10"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            <span className="text-sm font-medium text-foreground">{item}</span>
          </motion.div>
        ))}
      </motion.div>
      {/* Free Forever Guarantee Banner */}
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={fadeUp}
        className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-8 sm:p-10 text-center shadow-xl"
      >
        <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">
          Free Forever Guarantee
        </h3>
        <p className="text-emerald-100 text-sm sm:text-base leading-relaxed max-w-3xl mx-auto">
          No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks,
          no feature limits, no usage caps, no trial period. Every feature is free forever.
        </p>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: FAQ ──────────────────────────────────────────────────────────

function FAQSection() {
  const faqs = [
    {
      q: 'How do I create a QR code for free online?',
      a: 'Simply choose a QR code type from 1,469+ options, enter your data in the smart form, preview your QR code live, then download it in any of 7 formats — all completely free, no sign-up required.',
    },
    {
      q: 'What types of QR codes can I generate for free?',
      a: 'You can generate 1,469+ QR code types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, Phone, SMS, Google Maps, App Store links, and many more specialized types for every industry.',
    },
    {
      q: 'Is this QR code generator really 100% free?',
      a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps. We believe QR code generation should be free for everyone.',
    },
    {
      q: 'What download sizes are available?',
      a: 'You can download QR codes in any size from 64px to 4096px. There are 5 quick presets (S/256px, M/512px, L/1024px, XL/2048px, 4K/4096px), a custom pixel input, a continuous zoom slider, 8 drag handles, and keyboard arrow controls for precise adjustments.',
    },
    {
      q: 'What are the print size presets?',
      a: 'There are 10 print size presets calibrated for real-world use: Card (25mm), Badge (35mm), Sticker (51mm), Phone (70mm), Post (105mm), Flyer (148mm), Tee (152mm), Door (200mm), A4 (210mm), and Banner (600mm). Each includes recommended scan distance.',
    },
    {
      q: 'What file formats can I download?',
      a: 'You can download in 7 formats: PNG (lossless raster), SVG (scalable vector), PDF (A4 page at 300DPI for print), JPG (compressed for email/web), WebP (30% smaller than PNG), EPS (professional print/signage), and Transparent PNG (no background). You can also download all 7 formats at once as a ZIP file.',
    },
    {
      q: 'How do I add my logo to a QR code?',
      a: 'Upload a PNG or JPG image up to 5MB using the logo upload feature. Adjust logo size from 10% to 35% of the QR code area with a slider. The tool automatically suggests Error Correction Level H for maximum protection and adds a white background behind the logo for better contrast. Remove the logo anytime with one click.',
    },
    {
      q: 'What color presets are available?',
      a: 'There are 12 professionally designed color presets: Classic (black on white), Dark (white on black), Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, and Inverted. You can also use custom hex color pickers with automatic contrast checking and a one-click reset button.',
    },
    {
      q: 'Can I customize beyond colors?',
      a: 'Yes, beyond colors you can upload your brand logo, adjust dimensions from 64px to 4096px, choose from 4 error correction levels (L/M/Q/H), use 10 print size presets with real-world dimensions, and copy your QR code in 5 different clipboard modes.',
    },
    {
      q: 'What is error correction?',
      a: 'Error correction allows a QR code to be read even when partially damaged or obscured. There are 4 levels: L (7% data recovery), M (15% recovery), Q (25% recovery), and H (30% recovery). Higher levels make the QR code more resilient but also denser. We recommend Level H when adding a logo.',
    },
    {
      q: 'How does live preview work?',
      a: 'The live preview updates in real-time as you type data, change colors, adjust size, or modify any setting. You see exactly what your QR code will look like before downloading, with instant three-state validation feedback (Valid/Near Capacity/Invalid).',
    },
    {
      q: 'How do I copy to clipboard?',
      a: 'There are 5 clipboard copy modes: Image (PNG bitmap for pasting into documents), Raw (binary QR data), SVG code (markup for web embedding), Base64 (data URI for inline use), and HTML embed (complete <img> tag). Use the Ctrl+C keyboard shortcut for instant copying in Image mode.',
    },
    {
      q: 'Can I share directly from the tool?',
      a: 'Yes, you can share via the Web Share API on supported devices (mobile browsers) or share directly to WhatsApp with smart message formatting. Both sharing options work with any QR code type.',
    },
    {
      q: 'How does drag-to-resize work?',
      a: 'The drag-to-resize feature provides 8 handles around the QR code preview (4 corners + 4 edges). Drag any handle to resize the QR code in real-time with visual feedback. You can also use keyboard arrows for fine adjustments: Shift+Arrow for ±64px, regular arrows for ±16px.',
    },
    {
      q: 'What keyboard shortcuts are available?',
      a: 'Keyboard shortcuts include: Ctrl+Enter to generate the QR code, Ctrl+S to download in the current format, Ctrl+C to copy to clipboard (when no text is selected), Escape to go back one step, / to focus the search bar, and arrow keys to adjust size.',
    },
    {
      q: 'Does it save my work?',
      a: 'Yes, the tool auto-saves your session to browser storage. When you return, your previous QR code type, form data, customization settings, and preferences are automatically restored. The QR history feature also stores up to 50 previously generated codes with thumbnails that you can restore anytime.',
    },
    {
      q: 'How does search work?',
      a: 'Type any keyword in the search bar to instantly filter through all 1,469+ QR code types across 38 categories. Results update in real-time as you type, making it easy to find the exact QR type you need. Press / on your keyboard to focus the search bar instantly.',
    },
    {
      q: 'What size should I use for printing?',
      a: 'For printing, use the 10 print size presets: Card (25mm) for business cards, Sticker (51mm) for product labels, Flyer (148mm) for handouts, or larger sizes for posters and banners. Always use Error Correction Level H for printed QR codes to ensure they remain scannable even if partially damaged.',
    },
    {
      q: 'How to generate a UPI payment QR code?',
      a: 'Navigate to the Payment category, choose from 25+ UPI payment types, enter your UPI ID (like name@bank), payment amount, and transaction note. The tool generates a scannable UPI QR code compatible with all major payment apps including Google Pay, PhonePe, and Paytm.',
    },
    {
      q: 'How to create a WiFi QR code?',
      a: 'Select the WiFi category from the Communication section, enter your network name (SSID), select security type (WPA2 is the smart default), and enter the password. The tool auto-generates a scannable WiFi QR code that connects devices instantly when scanned — no manual typing required.',
    },
    {
      q: 'Can I use generated QR codes commercially?',
      a: 'Yes, all generated QR codes can be used for any purpose including commercial use. There are no licensing restrictions, no attribution required, and no watermarks on any QR codes. Use them on business cards, product packaging, billboards, or any commercial material.',
    },
    {
      q: 'Does it work offline?',
      a: 'The QR code generation is 100% browser-based using client-side JavaScript. Once the page has loaded, it works without an internet connection. No data is uploaded to any server — everything is processed locally on your device, ensuring privacy and reliability.',
    },
    {
      q: 'Can I download all 7 formats at once?',
      a: 'Yes, the "Download All as ZIP" feature lets you download all 7 formats (PNG, SVG, PDF at 300DPI, JPG, WebP, EPS, and Transparent PNG) in a single ZIP file with one click. Each file is named with the QR type and date stamp.',
    },
    {
      q: 'What validation does it perform?',
      a: 'The tool performs three-state validation in real-time: Valid (green — data fits safely within QR capacity), Near Capacity (amber — close to data limit, may affect scannability at small sizes), and Invalid (red — data exceeds QR code maximum capacity). It also checks color contrast for readability and validates individual form fields.',
    },
    {
      q: 'Does it work on all smartphones?',
      a: 'Yes, the tool is fully mobile-optimized with a sticky bottom action bar for quick copy/download, touch-friendly drag handles for resizing, haptic vibration feedback for interactions, and responsive layouts that adapt perfectly to any screen size from phones to tablets.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about our free QR code generator — answered in detail."
        badgeColor="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400"
      />
      <div className="max-w-3xl mx-auto">
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card rounded-xl border-0 shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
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
      </div>
    </SectionWrapper>
  );
}

// ─── Section 12: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    '100% Free',
    'Zero data collection',
    'No watermarks',
    'Instant generation',
    'No signup',
    'Codes never expire',
  ];

  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700">
      <div className="mx-auto max-w-4xl text-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          className="space-y-6"
        >
          <QrCode className="h-12 w-12 text-white/80 mx-auto" />
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Start Generating Free QR Codes Now
          </h2>
          <p className="text-indigo-100 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            Choose from 1,469+ types, customize colors and logo, download in 7 formats — all free, all instant, all browser-based. No sign-up required.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-4">
            {badges.map((badge) => (
              <div
                key={badge}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-sm font-medium text-white"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {badge}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Main Landing Page ───────────────────────────────────────────────────────

export default function QRGeneratorLandingPage() {
  const setMode = useModeStore((s) => s.setMode);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode);
      requestAnimationFrame(() => {
        const scrollable = document.querySelector('.overflow-y-auto');
        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    };
    window.addEventListener('qrforge-navigate', handler);
    return () => window.removeEventListener('qrforge-navigate', handler);
  }, [setMode]);

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* SEO H1 — visually hidden */}
      <h1 className="sr-only">Free QR Code Generator — 1,469+ Types, 7 Formats, 100% Free</h1>

      {/* JSON-LD Structured Data */}
      <JsonLdSchemas />

      {/* QR Generator Tool — sticky at top */}
      <div className="flex flex-col h-[70vh] shrink-0">
        <QRForgeApp />
      </div>

      {/* Landing Page Sections */}
      <div className="flex flex-col">
        {/* SEO H2 — visually hidden */}
        <h2 className="sr-only">QR Code Generator Features, Use Cases, and FAQ</h2>

        {/* Section 1: How It Works */}
        <HowItWorksSection />

        {/* Section 2: Download Panel — Total Control */}
        <DownloadPanelSection />

        {/* Section 3: Live Preview & Validation */}
        <LivePreviewSection />

        {/* Section 4: Smart Form System */}
        <SmartFormSection />

        {/* Section 5: Productivity Features */}
        <ProductivitySection />

        {/* Section 6: Popular QR Code Types */}
        <PopularTypesSection />

        {/* Section 7: 38 Industry Categories */}
        <IndustryCategoriesSection />

        {/* Section 8: Use Cases */}
        <UseCasesSection />

        {/* Section 9: Problems Solved */}
        <ProblemsSolvedSection />

        {/* Section 10: Every Feature Is Free */}
        <EveryFeatureFreeSection />

        {/* Section 11: FAQ */}
        <FAQSection />

        {/* Section 12: Final CTA */}
        <FinalCTASection />
      </div>
    </div>
  );
}
