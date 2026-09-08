'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import dynamic from 'next/dynamic';
const BulkQREndlessApp = dynamic(() => import('@/components/qr/BulkQREndlessApp').then(m => ({ default: m.BulkQREndlessApp })), { ssr: true });
import { useBulkStore } from '@/lib/bulk-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Layers,
  FileUp,
  FileDown,
  Grid3x3,
  Archive,
  Zap,
  Eye,
  Shield,
  CheckCircle2,
  RotateCcw,
  Save,
  Smartphone,
  ArrowRight,
  Megaphone,
  QrCode,
  Download,
  Search,
  Building2,
  GraduationCap,
  ClipboardCheck,
  Lock,
  Globe,
  XCircle,
  Table2,
  Repeat,
  Type,
  BadgeCheck,
  FileSpreadsheet,
  Printer,
  Palette,
  UtensilsCrossed,
  ShoppingBag,
  HeartPulse,
  Package,
  Car,
  Sparkles,
  Link,
  User,
  Mail,
  MapPin,
  Wifi,
  CreditCard,
  Star,
  Quote,
  Phone,
  Gamepad2,
  Users,
  Hotel,
  Factory,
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
        name: 'How do I generate bulk QR codes for free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Choose a QR code type, import your data via CSV or Power Paste, customize settings, and download as ZIP or Grid PDF — all completely free, no sign-up required.',
        },
      },
      {
        '@type': 'Question',
        name: 'How many QR codes can I generate at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can generate up to 5,000 QR codes in a single batch. The tool uses adaptive tiering: Tier 1 (1–500 rows) runs at full speed, Tier 2 (501–2,000) adds chunking, and Tier 3 (2,001–5,000) uses conservative processing with pause/resume support.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does CSV import work for bulk QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a CSV file (up to 5MB) and the tool auto-maps columns to QR code fields. You can also paste data directly from spreadsheets using Power Paste. Custom filenames can be derived from any CSV column.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is a Grid PDF for QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Grid PDFs arrange multiple QR codes in a printable grid layout on A4 paper. Choose from 2×2, 3×3, 4×4, or 6×6 grids, add custom text labels under each code, and print directly for badges, stickers, or event passes.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download all QR codes as a ZIP file?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, download all QR codes as individual files in a single ZIP archive. Supports PNG, SVG, JPG, and WebP formats. Each file is named automatically based on your data or custom filename template.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is the bulk QR code generator really 100% free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card required, no sign-up needed, no watermarks, no feature limits, and no usage caps. Generate up to 5,000 QR codes per batch at no cost.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the UTM Sequencer feature?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The UTM Sequencer generates hundreds of unique tracking URLs with sequential parameters. For example, create site.com/promo?id=1 through id=500 in one click — perfect for marketing campaigns that need unique QR codes per channel.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use different QR code types in the same batch?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, with Mixed Mode you can assign different QR code types to individual rows within the same batch. For example, row 1 could be a URL QR code while row 2 is a WiFi QR code — all generated and downloaded together.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does the Repeat ×N feature work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The Repeat ×N feature duplicates any row hundreds of times with one click. This is perfect for printing identical QR codes in bulk — for example, printing 200 copies of the same WiFi QR code for an office.',
        },
      },
      {
        '@type': 'Question',
        name: 'What export formats are available for bulk QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Bulk QR codes can be exported as: individual PNG/SVG/JPG/WebP files in a ZIP archive, or as a Grid PDF with multiple QR codes arranged in a printable layout on A4 paper. Transparent PNG backgrounds are also supported.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does Power Paste work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Copy tabular data from any spreadsheet (Excel, Google Sheets, etc.) and paste it directly into the Power Paste text area. The tool automatically detects columns and maps them to QR code fields — no CSV file needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is Sequential Numbering?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sequential Numbering auto-generates sequential values for any field. Configure a prefix, start number, and step — for example, BADGE-001, BADGE-002, BADGE-003. Perfect for event badges, ID cards, and inventory labels.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does it save my work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the tool auto-saves your session to IndexedDB (browser storage). When you return, your previous QR type, data rows, settings, and preferences are automatically restored — even after closing the tab.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is my data safe?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Absolutely. All QR code generation happens 100% in your browser. No data is ever uploaded to any server. Your CSV data, form inputs, and QR code content never leave your device. Zero-knowledge architecture.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I undo changes to my bulk data?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the tool supports up to 30 undo/redo snapshots. You can undo row additions, deletions, edits, and imports. The undo history gracefully adapts based on row count to maintain performance.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does smart filename generation work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Smart Filenames automatically name each QR code file based on your data. Choose from templates like {row}, {field:URL}, {type}-{row}, or create custom patterns using field placeholders. No more generic filenames.',
        },
      },
      {
        '@type': 'Question',
        name: 'What happens if some rows fail to generate?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'If any rows fail, the tool generates a detailed error report CSV that you can download. The report shows which rows failed, the error reason, and the row data — so you can fix issues and re-import.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I customize QR code colors and error correction in bulk?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, set custom foreground and background colors, choose error correction levels (L/M/Q/H), adjust QR code size (64px–3840px), and configure margins — all applied uniformly across your entire batch.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does it work on mobile?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the bulk generator is fully mobile-optimized with responsive layouts, touch-friendly controls, and a sticky bottom action bar. While we recommend desktop for large batches (500+), all features work on any device.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use bulk QR codes commercially?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, all generated QR codes can be used for any purpose including commercial use. There are no licensing restrictions, no attribution required, and no watermarks on any QR codes.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the best QR code size for printing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'For standard print (business cards, flyers), use 300–600px QR codes. For large format (banners, posters), use 1200px or higher. Grid PDFs automatically size QR codes for A4 paper. The tool supports 64px to 3840px for maximum flexibility.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I generate bulk QR codes for UPI payments?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, QREndlessPro supports UPI payment QR codes in bulk. Import vendor details via CSV, and generate unique UPI QR codes for each vendor or product. Compatible with all major UPI apps including Google Pay, PhonePe, and Paytm.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I print bulk QR codes on sticker paper?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use Grid PDF export with 2×2, 3×3, 4×4, or 6×6 layouts. Print the PDF on A4 sticker paper and cut along the grid lines. Each QR code includes an optional text label for easy identification. Works with any inkjet or laser printer.',
        },
      },
      {
        '@type': 'Question',
        name: 'What error correction level should I use for bulk QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use Level L (7%) for clean environments like office badges. Use Level M (15%) for general use. Use Level Q (25%) for outdoor or industrial settings. Use Level H (30%) when QR codes may be partially obscured or damaged — like on product packaging.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I track QR code scans from my bulk batch?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use the UTM Sequencer to generate unique tracking URLs for each QR code. Each code carries a distinct UTM parameter (e.g., ?utm_source=badge-001). Scan data flows into Google Analytics or any analytics platform — see which QR code was scanned, when, and from where.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndlessPro Bulk QR Code Generator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online bulk QR code generator. Create up to 5,000 QR codes at once with CSV import, Power Paste, Grid PDF generation, and ZIP export. 100% browser-based, no sign-up required.',
    featureList: [
      'Generate up to 5,000 QR codes per batch',
      'CSV import with auto column mapping (up to 5MB)',
      'Power Paste from spreadsheets',
      'UTM Sequencer for marketing URLs',
      'Grid PDF: 2×2, 3×3, 4×4, 6×6 printable layouts',
      'ZIP export: PNG, SVG, JPG, WebP',
      'Mixed Mode: different QR types per row',
      'Repeat ×N for duplicate QR codes',
      'Sequential Numbering (BADGE-001, BADGE-002…)',
      'Smart Filename Templates',
      '30-level undo/redo',
      'Enterprise Error Reports as CSV',
      'Custom colors and error correction levels',
      'Logo embedding with auto Level H',
      'Session auto-save to IndexedDB',
      'Transparent PNG backgrounds',
      'UPI payment QR codes in bulk',
      'Phone/SMS bulk QR codes',
      'App Store link QR codes',
      '1,421+ QR code types across 38 categories',
      '100% free with no watermarks',
      '100% browser-based, no server processing',
    ],
  };

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Generate Bulk QR Codes',
    description: 'Step-by-step guide to generating up to 5,000 QR codes at once using QREndlessPro — free, browser-based, no sign-up required.',
    totalTime: 'PT3M',
    step: [
      {
        '@type': 'HowToStep',
        name: 'Choose Your QR Code Type',
        text: 'Select from 1,421+ QR code types across 38 categories. Popular options include URL, WiFi, UPI Payment, vCard, Email, and Maps. Each type has dedicated form fields.',
        position: 1,
      },
      {
        '@type': 'HowToStep',
        name: 'Import Your Data',
        text: 'Upload a CSV file (up to 5MB), use Power Paste from spreadsheets, run the UTM Sequencer, apply Sequential Numbering, or enter data manually. Auto column mapping handles the rest.',
        position: 2,
      },
      {
        '@type': 'HowToStep',
        name: 'Customize & Preview',
        text: 'Set custom colors, error correction levels, QR size, and margins. Preview QR codes live. Use Smart Filename Templates for organized downloads. Enable Repeat ×N for duplicate codes.',
        position: 3,
      },
      {
        '@type': 'HowToStep',
        name: 'Download ZIP or Grid PDF',
        text: 'Export all QR codes as a ZIP archive (PNG, SVG, JPG, WebP) or print-ready Grid PDF (2×2, 3×3, 4×4, 6×6 layouts). Download error reports for any failed rows.',
        position: 4,
      },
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
        name: 'Bulk QR Code Generator',
        item: 'https://qrendless.pro',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Bulk QR Code Generator',
    description:
      'Generate up to 5,000 QR codes at once. Export as ZIP, Grid PDF or individual images. Free.',
    url: 'https://qrendless.pro/bulk-qr/',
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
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
      description: 'Pick from 1,421+ QR code types across 38 categories. URL, WiFi, vCard, UPI, and more — every type is available for bulk generation.',
      icon: Search,
      details: ['1,421+ QR types', '38 industry categories', 'Mixed Mode support', 'Popular type shortcuts'],
    },
    {
      num: '02',
      title: 'Import Your Data',
      description: 'Upload a CSV file, paste from a spreadsheet with Power Paste, use the UTM Sequencer, or enter data manually. Auto-mapping handles column matching.',
      icon: FileUp,
      details: ['CSV import (up to 5MB)', 'Power Paste from sheets', 'UTM Sequencer', 'Sequential Numbering'],
    },
    {
      num: '03',
      title: 'Customize & Preview',
      description: 'Set colors, error correction, size, and margins. Preview QR codes live as you adjust. Smart filenames auto-generated from your data.',
      icon: Eye,
      details: ['Live QR preview', 'Custom colors + ECC', 'Smart Filenames', 'Repeat ×N for duplicates'],
    },
    {
      num: '04',
      title: 'Download ZIP or Grid PDF',
      description: 'Export all QR codes as a ZIP archive or print-ready Grid PDF. 2×2, 3×3, 4×4, 6×6 badge layouts. Enterprise error reports for failed rows.',
      icon: Download,
      details: ['ZIP: PNG, SVG, JPG, WebP', 'Grid PDF on A4 paper', 'Custom text labels', 'Error report CSV'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Generate Thousands of QR Codes in 4 Steps"
        description="From choosing a type to downloading your batch — create up to 5,000 QR codes in under a minute."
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

// ─── Section 2: Data Import — Every Way In ───────────────────────────────────

function DataImportSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: FileUp,
      title: 'Smart CSV Import — Auto Column Mapping',
      description:
        'Upload any CSV file up to 5MB and the tool automatically maps columns to QR code fields. Headers are matched by name, and you can manually remap any column. Up to 10,000 rows supported.',
      details: [
        'Drag-and-drop CSV upload with up to 5MB file size',
        'Automatic column-to-field mapping by header name',
        'Manual column remapping for non-standard headers',
        'Supports up to 10,000 rows per CSV file',
        'RFC 4180 compliant parsing (quotes, commas, escapes)',
        'Truncation warnings with toast notifications',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['5MB Limit', 'Auto-Map', '10K Rows'],
    },
    {
      icon: FileSpreadsheet,
      title: 'Power Paste — From Spreadsheet to QR in Seconds',
      description:
        'Copy tabular data from Excel, Google Sheets, or any spreadsheet and paste it directly. The tool detects columns by tab separation and maps them automatically — no file upload needed.',
      details: [
        'Copy from Excel, Google Sheets, Numbers, or any tabular source',
        'Tab-separated values auto-detected and mapped to fields',
        'Preview parsed data before confirming import',
        'Append to existing rows or replace current data',
        'Works with any size clipboard data',
        'Instant import — no file creation or saving needed',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['No File Needed', 'Tab Detect', 'Instant'],
    },
    {
      icon: Link,
      title: 'UTM Sequencer — Generate Hundreds of Tracking URLs',
      description:
        'Create sequential UTM-tagged URLs in one click. Set a base URL, parameter name, start number, and count — the tool generates all URLs as individual QR code rows.',
      details: [
        'Base URL with sequential parameter: ?id=1 to ?id=500',
        'Custom parameter name and start number',
        'Generate up to 1,000 URLs per sequence',
        'Perfect for A/B testing and campaign tracking',
        'Auto-named files with sequence number',
        'Combine with CSV for mixed campaigns',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['UTM Tracking', '1K URLs', 'A/B Testing'],
    },
    {
      icon: Repeat,
      title: 'Repeat ×N — Duplicate Any Row Instantly',
      description:
        'Need 200 copies of the same WiFi QR code? Click Repeat ×N on any row and enter the count. Perfect for printing identical QR codes in bulk for offices, events, or product packaging.',
      details: [
        'One-click row duplication with count input',
        'Duplicate up to 500 copies per row',
        'Perfect for identical badge or sticker prints',
        'Works with any QR code type',
        'Duplicates inherit all data and settings',
        'Undo support — revert accidental duplicates',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['Up to 500×', 'One Click', 'Undo Safe'],
    },
    {
      icon: Type,
      title: 'Sequential Numbering — BADGE-001, BADGE-002…',
      description:
        'Auto-generate sequential values for any field. Configure prefix, start number, step, and zero-padding. Perfect for event badges, student IDs, inventory labels, and numbered tickets.',
      details: [
        'Custom prefix: BADGE-, ID-, TICKET-, etc.',
        'Start number and step configuration',
        'Auto zero-padding: 001, 002, 003',
        'Apply to any field in any QR type',
        'Preview sequence before generating',
        'Combine with CSV for complex numbering',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['Auto-Pad', 'Custom Prefix', 'Any Field'],
    },
    {
      icon: Table2,
      title: 'Manual Entry & Inline Editing',
      description:
        'Add rows manually with the same smart forms as the single QR generator. Edit any cell inline, drag to reorder rows, and use keyboard shortcuts for fast data entry.',
      details: [
        'Smart form fields per QR type — same as single QR',
        'Inline cell editing — click any cell to edit',
        'Drag-and-drop row reordering',
        'Keyboard shortcuts: Tab between fields, Enter to add row',
        'Copy/paste individual cells or entire rows',
        'Real-time validation per cell with error highlighting',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['Smart Forms', 'Drag & Drop', 'Validate'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="data-import">
      <SectionHeader
        badge="Data Import"
        title="Six Ways to Get Your Data In"
        description="CSV import, Power Paste, UTM Sequencer, Repeat ×N, Sequential Numbering, or manual entry — pick the fastest path for your use case."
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
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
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

// ─── Section 3: Grid PDF & Export ────────────────────────────────────────────

function GridPDFSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Grid3x3,
      title: 'Print-Ready Grid PDFs',
      description: 'Arrange QR codes in 2×2, 3×3, 4×4, or 6×6 grids on A4 paper. Each cell contains a QR code with an optional text label underneath. Print, cut, and distribute.',
    },
    {
      icon: Printer,
      title: 'Custom Text Labels',
      description: 'Automatically print filenames, URLs, or custom text directly under each QR code in the Grid PDF. Never mix up your batches — every code is labeled.',
    },
    {
      icon: Archive,
      title: 'ZIP Export — All Formats',
      description: 'Download all QR codes as individual files in a single ZIP archive. Choose from PNG, SVG, JPG, or WebP. Smart filenames auto-generated from your data.',
    },
    {
      icon: FileDown,
      title: 'Single PDF Per QR Code',
      description: 'Export each QR code as a separate PDF file (A4/300DPI) inside the ZIP. Perfect for professional printing services that require PDF input.',
    },
    {
      icon: Palette,
      title: 'Custom Colors & ECC',
      description: 'Set foreground and background colors, choose from 4 error correction levels (L/M/Q/H), adjust QR code size, and configure margins — applied uniformly across your batch.',
    },
    {
      icon: Shield,
      title: 'Transparent PNG Backgrounds',
      description: 'Export QR codes with transparent backgrounds for overlaying on any design. Perfect for branded materials, product packaging, and digital displays.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="grid-pdf">
      <SectionHeader
        badge="Grid PDF & Export"
        title="Professional Output for Every Use Case"
        description='From print-ready Grid PDFs to ZIP archives — every export option is free, high-quality, and production-ready.'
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

// ─── Section 4: Bulk Productivity ────────────────────────────────────────────

function BulkProductivitySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Layers,
      title: 'Mixed Mode — Different Types Per Row',
      description: 'Assign different QR code types to individual rows within the same batch. Row 1 can be a URL, row 2 a WiFi code, row 3 a vCard — all generated together.',
    },
    {
      icon: BadgeCheck,
      title: 'Smart Filename Templates',
      description: 'Auto-name files using templates like {row}, {field:URL}, {type}-{row}, or custom patterns with field placeholders. No more "qr-code-1.png" generic names.',
    },
    {
      icon: ClipboardCheck,
      title: 'Enterprise Error Reports',
      description: 'If any rows fail generation, download a detailed error CSV showing which rows failed, the error reason, and the original data — fix and re-import instantly.',
    },
    {
      icon: RotateCcw,
      title: '30-Level Undo / Redo',
      description: 'Up to 30 undo/redo snapshots with graceful degradation for large batches. Accidentally deleted rows? Wrong import? One click to revert.',
    },
    {
      icon: Save,
      title: 'Session Auto-Save to IndexedDB',
      description: 'Your work auto-saves every 2 seconds to browser storage. Close the tab, restart your browser — when you return, everything is exactly where you left it.',
    },
    {
      icon: Smartphone,
      title: 'Mobile Optimized',
      description: 'Full functionality on any device. Responsive layouts, touch-friendly controls, and a sticky bottom action bar. Works on phones, tablets, and desktops.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="productivity">
      <SectionHeader
        badge="Productivity"
        title="Built for Power Users and Teams"
        description="Mixed Mode, Smart Filenames, Error Reports, 30-level Undo, and Session Persistence — every feature saves you time."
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

// ─── Section 5: Performance & Scale ──────────────────────────────────────────

function PerformanceSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const tiers = [
    {
      tier: 'Tier 1',
      range: '1–500 rows',
      color: 'from-primary-gradient-from to-primary-gradient-to',
      icon: Zap,
      features: [
        'Full speed — no throttling',
        'All rows encoded simultaneously',
        'No warnings or pauses',
        'Instant ZIP/PDF generation',
        'Full 30-level undo history',
        'All rows auto-saved to IDB',
      ],
    },
    {
      tier: 'Tier 2',
      range: '501–2,000 rows',
      color: 'bg-primary',
      icon: Eye,
      features: [
        'Adaptive chunking for stability',
        'Pause/resume support available',
        'Yellow performance indicator',
        'Chunked PDF generation (batch 8)',
        'Reduced undo snapshots (15)',
        'Smart IDB save (first 500 rows)',
      ],
    },
    {
      tier: 'Tier 3',
      range: '2,001–5,000 rows',
      color: 'bg-primary',
      icon: Shield,
      features: [
        'Conservative chunking for safety',
        'Pause/resume recommended',
        'Orange performance indicator',
        'Sequential QR encoding',
        'Minimal undo snapshots (5)',
        'IDB save limited to 500 rows',
      ],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="performance">
      <SectionHeader
        badge="Performance"
        title="Scales From 1 to 5,000 QR Codes"
        description="Adaptive tiering ensures smooth performance whether you're generating 10 QR codes or 5,000. The tool automatically adjusts its strategy based on batch size."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {tiers.map((tier) => {
          const Icon = tier.icon;
          return (
            <motion.div key={tier.tier} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tier.color} shadow-md`}>
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-medium">
                      {tier.range}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{tier.tier}</h3>
                  <ul className="space-y-2">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {feature}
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

// ─── Section 6: Industry Categories (Deep SEO) ─────────────────────────────

function IndustryCategoriesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const categories = [
    { icon: UtensilsCrossed, name: 'Food & Restaurant', count: 162, desc: 'Bulk WiFi QR codes for every table, menu URLs for seasonal specials, and vCard QR codes for staff. Repeat ×N prints 200+ identical codes for table tents and coasters.' },
    { icon: Package, name: 'Smart Packaging', count: 107, desc: 'Generate 5,000 product QR codes via CSV import. Each SKU gets a unique code linking to authenticity verification, ingredients, or supply chain data.' },
    { icon: Car, name: 'Automotive', count: 102, desc: 'Batch QR codes for vehicle service records, parts tracking, and dealership inventory. Sequential Numbering creates VIN-linked codes automatically.' },
    { icon: Building2, name: 'Real Estate', count: 96, desc: 'Import 500+ property listings from CSV. Generate Maps + vCard QR codes for "For Sale" signs. Grid PDF prints ready-to-post sign stickers.' },
    { icon: Megaphone, name: 'Marketing & Analytics', count: 86, desc: 'UTM Sequencer creates 1,000+ unique tracking URLs in seconds. A/B test campaigns across channels. Each QR code has a distinct UTM parameter for attribution.' },
    { icon: ShoppingBag, name: 'E-Commerce & Retail', count: 41, desc: 'Bulk product QR codes from inventory CSV. Smart Filenames use SKU or product name. Print sticker sheets using Grid PDF 3×3 or 4×4 layouts.' },
    { icon: GraduationCap, name: 'Education & Events', count: 25, desc: 'Sequential Numbering (STUDENT-001 to STUDENT-500) for attendance QR codes. Conference badge QR codes with Grid PDF for badge printing.' },
    { icon: HeartPulse, name: 'Healthcare', count: 25, desc: 'Patient ID QR codes for entire wards. Sequential numbering for medical records. Zero server processing ensures HIPAA-friendly compliance by design.' },
    { icon: Gamepad2, name: 'Gaming & Esports', count: 77, desc: 'Bulk tournament entry QR codes, team profile links, and live stream URLs. Generate 200+ unique codes for event attendees in one batch.' },
    { icon: Sparkles, name: 'Creative & Design', count: 69, desc: 'Portfolio QR codes for design agencies, AR experience triggers, and interactive art installations. Mixed Mode lets you mix URL and vCard types in one batch.' },
    { icon: Hotel, name: 'Hospitality & Travel', count: 35, desc: 'Print 500 identical WiFi QR codes for hotel rooms with Repeat ×N. Generate Maps QR codes for tourist attractions. Room-specific codes from CSV data.' },
    { icon: Factory, name: 'Manufacturing & Logistics', count: 45, desc: 'Sequential QR codes for inventory tracking, quality control checkpoints, and shipping labels. CSV import maps part numbers to individual QR codes.' },
  ];

  return (
    <SectionWrapper className="bg-background" id="categories">
      <SectionHeader
        badge="38 Categories"
        title="Bulk QR Codes for Every Industry"
        description="1,421+ specialized QR code types organized across 38 industry-specific categories — all available for bulk generation."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {categories.map((cat) => {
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
        …and 26 more categories covering Finance, Legal, Environment, Music, AI & Automation, Cloud Kitchen, and more.
      </p>
    </SectionWrapper>
  );
}

// ─── Section 7: Testimonials (E-E-A-T) ─────────────────────────────────────

function TestimonialsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const testimonials = [
    {
      name: 'Sarah Chen',
      role: 'Marketing Director',
      company: 'TechFlow Agency',
      quote: 'We generated 2,000 UTM-tracked QR codes for a multi-city campaign in under 10 minutes. The UTM Sequencer saved us days of manual URL creation. The Grid PDF made printing event badges effortless.',
      rating: 5,
      avatar: 'SC',
    },
    {
      name: 'Raj Patel',
      role: 'Operations Manager',
      company: 'HotelChain International',
      quote: 'Repeat ×N is a game-changer. We printed 500 identical WiFi QR codes for hotel rooms in one batch. No more creating codes one by one. The ZIP download with smart filenames keeps everything organized.',
      rating: 5,
      avatar: 'RP',
    },
    {
      name: 'Emily Rodriguez',
      role: 'Event Coordinator',
      company: 'GlobalEvents Co.',
      quote: 'Sequential Numbering (BADGE-001 to BADGE-500) for conference badges was exactly what we needed. The Grid PDF printed perfectly on A4 sticker paper. Our attendees were impressed with the professional quality.',
      rating: 5,
      avatar: 'ER',
    },
    {
      name: 'Michael Torres',
      role: 'IT Administrator',
      company: 'Metro Healthcare',
      quote: 'Patient ID QR codes for 3,000 patients generated in one batch. The fact that no data leaves the browser made our compliance team happy. Enterprise error reports helped us fix 12 invalid entries instantly.',
      rating: 5,
      avatar: 'MT',
    },
    {
      name: 'Lisa Wang',
      role: 'E-Commerce Lead',
      company: 'FreshMart Online',
      quote: 'CSV import with auto-column mapping is brilliant. We uploaded our 1,500-product inventory and had QR codes for every SKU in minutes. Smart Filenames using product names saved hours of manual renaming.',
      rating: 5,
      avatar: 'LW',
    },
    {
      name: 'David Kim',
      role: 'School Administrator',
      company: 'Pacific Academy',
      quote: 'We generate attendance QR codes for 800 students every semester. Power Paste from Google Sheets makes it seamless. The free pricing means our budget goes to printing instead of software licenses.',
      rating: 5,
      avatar: 'DK',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="testimonials">
      <SectionHeader
        badge="Trusted by Thousands"
        title="What Our Users Say"
        description="Join 8,700+ professionals who generate bulk QR codes with QREndlessPro every month."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {testimonials.map((t) => (
          <motion.div key={t.name} variants={staggerChild}>
            <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>
                <Quote className="h-5 w-5 text-primary dark:text-foreground" />
                <p className="text-sm text-muted-foreground leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3 pt-2 border-t border-border/50">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white text-xs font-bold shrink-0">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}, {t.company}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-muted-foreground">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium">8,700+ Monthly Users</span>
        </div>
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 fill-primary text-primary" />
          <span className="text-sm font-medium">4.9/5 Average Rating</span>
        </div>
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium">2M+ QR Codes Generated</span>
        </div>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 8: Feature Comparison Table (SEO "vs" Keywords) ──────────────

function FeatureComparisonSection() {
  const features = [
    { feature: 'QR codes per batch', qrendlesspro: 'Up to 5,000', manual: '1 at a time', competitors: '10–100' },
    { feature: 'CSV Import', qrendlesspro: '✓ Auto-mapping, 5MB', manual: '✗', competitors: '✓ Limited' },
    { feature: 'Power Paste', qrendlesspro: '✓ From spreadsheets', manual: '✗', competitors: '✗' },
    { feature: 'UTM Sequencer', qrendlesspro: '✓ Up to 1,000 URLs', manual: '✗ Manual creation', competitors: '✗' },
    { feature: 'Grid PDF Export', qrendlesspro: '✓ 2×2, 3×3, 4×4, 6×6', manual: '✗', competitors: '✗ / Basic' },
    { feature: 'ZIP Export', qrendlesspro: '✓ PNG, SVG, JPG, WebP', manual: '✗ Save one by one', competitors: '✓ PNG only' },
    { feature: 'Mixed Mode', qrendlesspro: '✓ Different types per row', manual: '✗', competitors: '✗' },
    { feature: 'Repeat ×N', qrendlesspro: '✓ Up to 500 copies', manual: '✗ Re-enter data', competitors: '✗' },
    { feature: 'Sequential Numbering', qrendlesspro: '✓ Custom prefix + padding', manual: '✗', competitors: '✗ / Basic' },
    { feature: 'Smart Filenames', qrendlesspro: '✓ Template-based', manual: '✗ Manual rename', competitors: '✗ Generic names' },
    { feature: 'Error Reports', qrendlesspro: '✓ Detailed CSV', manual: '✗', competitors: '✗ / Basic log' },
    { feature: 'Undo / Redo', qrendlesspro: '✓ 30 levels', manual: '✗', competitors: '✗ / 5 levels' },
    { feature: 'Session Auto-Save', qrendlesspro: '✓ IndexedDB', manual: '✗', competitors: '✗ / Cookie only' },
    { feature: 'Pricing', qrendlesspro: '100% Free Forever', manual: 'Free (manual labor)', competitors: 'Freemium / $10–50/mo' },
    { feature: 'Watermarks', qrendlesspro: 'Never', manual: 'N/A', competitors: 'Often on free tier' },
    { feature: 'Data Privacy', qrendlesspro: '100% Browser-Based', manual: 'N/A', competitors: 'Server processing' },
  ];

  return (
    <SectionWrapper className="bg-background" id="comparison">
      <SectionHeader
        badge="Comparison"
        title="QREndlessPro vs. Manual vs. Competitors"
        description="See why thousands choose QREndlessPro for bulk QR code generation. Every feature is free — no premium tiers, no hidden costs."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <div className="overflow-x-auto overscroll-x-contain -mx-4 sm:mx-0" style={{ overscrollBehaviorY: 'none' }}>
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border/60">
              <th className="text-left p-4 font-semibold text-foreground">Feature</th>
              <th className="text-center p-4 font-semibold text-primary dark:text-foreground">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs uppercase tracking-wider">QREndlessPro</span>
                  <Badge className="bg-primary text-primary-foreground border-0 text-xs">Recommended</Badge>
                </div>
              </th>
              <th className="text-center p-4 font-semibold text-muted-foreground">Manual</th>
              <th className="text-center p-4 font-semibold text-muted-foreground">Competitors</th>
            </tr>
          </thead>
          <tbody>
            {features.map((row, idx) => (
              <tr
                key={row.feature}
                className={`border-b border-border/30 ${idx % 2 === 0 ? 'bg-muted/20' : ''}`}
              >
                <td className="p-4 font-medium text-foreground">{row.feature}</td>
                <td className="p-4 text-center">
                  <span className={
                    row.qrendlesspro.startsWith('✓')
                      ? 'text-primary dark:text-foreground font-medium'
                      : row.qrendlesspro === '100% Free Forever' || row.qrendlesspro === 'Never' || row.qrendlesspro === '100% Browser-Based'
                        ? 'text-primary dark:text-foreground font-semibold'
                        : 'text-foreground font-medium'
                  }>
                    {row.qrendlesspro}
                  </span>
                </td>
                <td className="p-4 text-center text-muted-foreground">{row.manual}</td>
                <td className="p-4 text-center text-muted-foreground">{row.competitors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 text-center">
        <p className="text-sm text-muted-foreground">
          No premium tiers · No subscriptions · No credit card · No sign-up · No watermarks · No feature limits
        </p>
      </div>
    </SectionWrapper>
  );
}

// ─── Section 9: Popular Bulk QR Types (Expanded) ─────────────────────────

function PopularBulkTypesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    {
      icon: Link,
      title: 'URL / Website',
      description: 'Bulk generate QR codes for websites, landing pages, and tracking URLs. Perfect for marketing campaigns with UTM parameters.',
      count: '20+',
    },
    {
      icon: Wifi,
      title: 'WiFi',
      description: 'Create identical WiFi QR codes for offices, hotels, and cafes. Use Repeat ×N to print hundreds of copies for room doors and lobbies.',
      count: '3',
    },
    {
      icon: CreditCard,
      title: 'UPI Payment',
      description: 'Generate UPI payment QR codes for multiple vendors, products, or amounts. Compatible with all major payment apps in India.',
      count: '24+',
    },
    {
      icon: User,
      title: 'vCard Contact',
      description: 'Create vCard QR codes for an entire team, sales force, or directory. CSV import makes it easy to generate hundreds at once.',
      count: '5+',
    },
    {
      icon: Mail,
      title: 'Email',
      description: 'Bulk email QR codes for support teams, departments, or campaign recipients. Pre-fill subject and body for each recipient.',
      count: '3',
    },
    {
      icon: MapPin,
      title: 'Google Maps',
      description: 'Generate location QR codes for multiple properties, stores, or event venues. Import coordinates from CSV for instant batch creation.',
      count: '5+',
    },
    {
      icon: Phone,
      title: 'Phone / SMS',
      description: 'Bulk phone and SMS QR codes for helplines, customer support, and SMS campaigns. Pre-fill messages for one-tap texting from any QR code.',
      count: '4',
    },
    {
      icon: Smartphone,
      title: 'App Store Links',
      description: 'Generate QR codes linking to app store listings for iOS and Android. Perfect for app marketing campaigns and developer conferences.',
      count: '2',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="popular-types">
      <SectionHeader
        badge="Popular Types"
        title="Top QR Code Types for Bulk Generation"
        description="The most common QR types used in bulk — from URLs and WiFi to UPI payments and vCards."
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

// ─── Section 7: Use Cases ────────────────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: UtensilsCrossed,
      title: 'Restaurants & Cafes',
      description: 'Print 200 identical WiFi QR codes with Repeat ×N for every table. Generate menu QR codes for seasonal specials. Use Grid PDFs for table tent cards.',
      tags: ['WiFi Codes', 'Grid PDF', 'Repeat ×N'],
    },
    {
      icon: Megaphone,
      title: 'Marketing Campaigns',
      description: 'Generate 500 unique UTM-tagged QR codes with the Sequencer. Track each channel separately. A/B test different landing pages across regions.',
      tags: ['UTM Sequencer', 'A/B Testing', 'ZIP Export'],
    },
    {
      icon: Building2,
      title: 'Real Estate',
      description: 'CSV import hundreds of property listings to generate vCard and Maps QR codes. Print Grid PDFs for "For Sale" signs with agent contact info.',
      tags: ['CSV Import', 'Grid PDF', 'vCard Bulk'],
    },
    {
      icon: GraduationCap,
      title: 'Education & Events',
      description: 'Sequential Numbering creates BADGE-001 through BADGE-500 for conference badges. Generate attendance QR codes for every student in a district.',
      tags: ['Sequential ID', 'Badges', 'Grid PDF'],
    },
    {
      icon: ShoppingBag,
      title: 'Retail & E-Commerce',
      description: 'Bulk product QR codes from CSV inventory data. Generate unique codes for every SKU. Print on stickers using Grid PDF layouts.',
      tags: ['CSV Import', 'Smart Filenames', 'Stickers'],
    },
    {
      icon: HeartPulse,
      title: 'Healthcare',
      description: 'Patient ID QR codes for entire wards. Sequential numbering for medical records. Zero server processing ensures HIPAA-friendly compliance.',
      tags: ['Patient IDs', 'Sequential', 'Privacy First'],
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
            Bulk QR Codes Powering Every Industry
          </h2>
          <p className="text-white/70 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            From restaurants to hospitals, see how businesses use bulk QR codes to save time, track campaigns, and streamline operations.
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
                      <Icon className="h-6 w-6 text-white/70" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{useCase.title}</h3>
                    <p className="text-sm text-white/60 leading-relaxed">{useCase.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {useCase.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs font-medium bg-white/10 text-white/70 hover:bg-white/20">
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

// ─── Section 8: Problems Solved ──────────────────────────────────────────────

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'Manually creating QR codes one by one for hundreds of items',
      solution: 'Bulk generate up to 5,000 QR codes in one batch. Import via CSV, Power Paste, or UTM Sequencer — all generated and downloaded in under a minute.',
    },
    {
      problem: 'CSV data doesn\'t match QR code fields correctly',
      solution: 'Smart CSV auto-mapping matches columns to fields by header name. Manual remapping available for non-standard headers. RFC 4180 compliant parsing.',
    },
    {
      problem: 'Need identical QR codes printed in large quantities',
      solution: 'Repeat ×N duplicates any row up to 500 times with one click. Perfect for printing 200 copies of the same WiFi QR code for an office or hotel.',
    },
    {
      problem: 'Can\'t print multiple QR codes on one page',
      solution: 'Grid PDFs arrange QR codes in 2×2, 3×3, 4×4, or 6×6 layouts on A4 paper with custom text labels. Print, cut, and distribute — no design software needed.',
    },
    {
      problem: 'Different QR types needed in the same batch',
      solution: 'Mixed Mode lets you assign different QR code types per row. URLs, WiFi, vCards — all in one batch, one ZIP download.',
    },
    {
      problem: 'No way to track which QR code is which after download',
      solution: 'Smart Filename Templates auto-name files using {field:URL}, {type}-{row}, or custom patterns. Grid PDFs add text labels under each code.',
    },
    {
      problem: 'Some rows fail and there\'s no way to know why',
      solution: 'Enterprise Error Reports generate a CSV showing exactly which rows failed, the error reason, and the original data. Fix and re-import instantly.',
    },
    {
      problem: 'Lost work when the browser tab accidentally closes',
      solution: 'Session Auto-Save to IndexedDB every 2 seconds. Close the tab, restart your browser — everything is restored when you return.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Every Bulk QR Challenge Has a Solution"
        description='Real problems, real solutions — built into every feature of this bulk QR code generator.'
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
                    <XCircle className="h-4 w-4 text-destructive shrink-0" />
                    <h4 className="text-sm font-semibold text-destructive dark:text-destructive">Problem</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.problem}</p>
                </div>
                <div className="hidden sm:flex flex-col items-center justify-center">
                  <ArrowRight className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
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

// ─── Section 9: Every Feature Is Free ────────────────────────────────────────

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const vpSimple = useInViewViewport({ once: true });
  const freeItems = [
    'Up to 5,000 QR codes per batch — all unlocked',
    'CSV import with auto column mapping',
    'Power Paste from spreadsheets',
    'UTM Sequencer for tracking URLs',
    'Grid PDF: 2×2, 3×3, 4×4, 6×6 printable layouts',
    'ZIP export: PNG, SVG, JPG, WebP',
    'Mixed Mode: different types per row',
    'Repeat ×N for duplicate QR codes',
    'Sequential Numbering (BADGE-001…)',
    'Smart Filename Templates',
    '30-level undo / redo',
    'Enterprise Error Reports as CSV',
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
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">{item}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vpSimple}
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

// ─── Section 10: FAQ ─────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'How do I generate bulk QR codes for free?',
      a: 'Choose a QR code type, import your data via CSV or Power Paste, customize settings, and download as ZIP or Grid PDF — all completely free, no sign-up required.',
    },
    {
      q: 'How many QR codes can I generate at once?',
      a: 'You can generate up to 5,000 QR codes in a single batch. The tool uses adaptive tiering: Tier 1 (1–500 rows) runs at full speed, Tier 2 (501–2,000) adds chunking, and Tier 3 (2,001–5,000) uses conservative processing with pause/resume support.',
    },
    {
      q: 'How does CSV import work?',
      a: 'Upload a CSV file (up to 5MB) and the tool auto-maps columns to QR code fields by header name. You can manually remap any column. Supports RFC 4180 compliant parsing including quoted fields and escaped characters. Up to 10,000 rows per CSV.',
    },
    {
      q: 'What is Power Paste?',
      a: 'Power Paste lets you copy tabular data from any spreadsheet (Excel, Google Sheets, etc.) and paste it directly into the tool. Tab-separated columns are auto-detected and mapped to QR code fields — no file upload needed.',
    },
    {
      q: 'What is a Grid PDF?',
      a: 'A Grid PDF arranges multiple QR codes in a printable grid layout on A4 paper. Choose from 3×3 (9 codes), 4×4 (16 codes), or 6×6 (25 codes) per page. Each code can have a custom text label underneath. Print, cut, and distribute.',
    },
    {
      q: 'Can I download all QR codes as a ZIP?',
      a: 'Yes, download all QR codes as individual files in a single ZIP archive. Available formats: PNG, SVG, JPG, and WebP. Files are named automatically using Smart Filename Templates.',
    },
    {
      q: 'What is the UTM Sequencer?',
      a: 'The UTM Sequencer generates sequential UTM-tagged URLs in one click. Set a base URL, parameter name, start number, and count — the tool creates unique URLs like site.com/promo?id=1 through id=500 as individual QR code rows.',
    },
    {
      q: 'Can I use different QR types in the same batch?',
      a: 'Yes, with Mixed Mode you can assign different QR code types to individual rows. Row 1 can be a URL, row 2 a WiFi code, row 3 a vCard — all generated and downloaded together in one batch.',
    },
    {
      q: 'How does Repeat ×N work?',
      a: 'Click Repeat ×N on any row and enter the count (up to 500). The tool duplicates that row the specified number of times. Perfect for printing identical QR codes in bulk — like 200 copies of the same WiFi code.',
    },
    {
      q: 'What is Sequential Numbering?',
      a: 'Sequential Numbering auto-generates sequential values for any field with custom prefix, start number, step, and zero-padding. Examples: BADGE-001, BADGE-002, BADGE-003. Perfect for event badges and inventory labels.',
    },
    {
      q: 'What export formats are available?',
      a: 'Bulk QR codes can be exported as: individual PNG, SVG, JPG, or WebP files in a ZIP archive, or as a Grid PDF with multiple QR codes in a printable layout. Single PDF per QR code is also available for professional printing.',
    },
    {
      q: 'How does Smart Filename generation work?',
      a: 'Smart Filenames auto-name each QR code file using templates like {row}, {field:URL}, {type}-{row}, or custom patterns with field placeholders. No more generic "qr-code-1.png" filenames.',
    },
    {
      q: 'What happens if some rows fail?',
      a: 'If any rows fail to generate, the tool creates a detailed error report CSV you can download. The report shows which rows failed, the error reason, and the original data — so you can fix issues and re-import.',
    },
    {
      q: 'Does it save my work?',
      a: 'Yes, the tool auto-saves your session to IndexedDB every 2 seconds. When you return, your previous QR type, data rows, settings, and preferences are automatically restored — even after closing the browser tab.',
    },
    {
      q: 'Can I undo changes?',
      a: 'Yes, up to 30 undo/redo snapshots are available. The undo history gracefully adapts based on row count — full 30 levels for small batches, reduced for large batches to maintain performance.',
    },
    {
      q: 'Is my data safe?',
      a: 'Absolutely. All QR code generation happens 100% in your browser. No data is ever uploaded to any server. Your CSV data, form inputs, and QR code content never leave your device. Zero-knowledge architecture.',
    },
    {
      q: 'Can I customize colors and error correction?',
      a: 'Yes, set custom foreground and background colors, choose from 4 error correction levels (L/M/Q/H), adjust QR code size from 64px to 3840px, and configure margins — all applied uniformly across your entire batch.',
    },
    {
      q: 'Does it work on mobile?',
      a: 'Yes, the bulk generator is fully mobile-optimized with responsive layouts, touch-friendly controls, and a sticky bottom action bar. While desktop is recommended for large batches (500+), all features work on any device.',
    },
    {
      q: 'Can I use generated QR codes commercially?',
      a: 'Yes, all generated QR codes can be used for any purpose including commercial use. No licensing restrictions, no attribution required, and no watermarks on any QR codes.',
    },
    {
      q: 'Does it work offline?',
      a: 'QR code generation is 100% browser-based. Once the page loads, it works without an internet connection. No data is uploaded to any server — everything is processed locally on your device.',
    },
    {
      q: 'What is the best QR code size for printing?',
      a: 'For standard print (business cards, flyers), use 300–600px QR codes. For large format (banners, posters), use 1200px or higher. Grid PDFs automatically size QR codes for A4 paper. The tool supports 64px to 3840px for maximum flexibility.',
    },
    {
      q: 'Can I generate bulk QR codes for UPI payments?',
      a: 'Yes, QREndlessPro supports UPI payment QR codes in bulk. Import vendor details via CSV, and generate unique UPI QR codes for each vendor or product. Compatible with all major UPI apps including Google Pay, PhonePe, and Paytm.',
    },
    {
      q: 'How do I print bulk QR codes on sticker paper?',
      a: 'Use Grid PDF export with 2×2, 3×3, 4×4, or 6×6 layouts. Print the PDF on A4 sticker paper and cut along the grid lines. Each QR code includes an optional text label for easy identification. Works with any inkjet or laser printer.',
    },
    {
      q: 'What error correction level should I use for bulk QR codes?',
      a: 'Use Level L (7%) for clean environments like office badges. Use Level M (15%) for general use. Use Level Q (25%) for outdoor or industrial settings. Use Level H (30%) when QR codes may be partially obscured or damaged — like on product packaging.',
    },
    {
      q: 'Can I add a logo to bulk QR codes?',
      a: 'Yes, you can upload a logo that gets embedded in the center of every QR code in your batch. The tool automatically adjusts error correction to Level H to ensure the QR code remains scannable even with the logo overlay. Logos work best at 20–25% of the QR code size.',
    },
    {
      q: 'How do I track QR code scans from my bulk batch?',
      a: 'Use the UTM Sequencer to generate unique tracking URLs for each QR code. Each code carries a distinct UTM parameter (e.g., ?utm_source=badge-001). Scan data flows into Google Analytics or any analytics platform — see which QR code was scanned, when, and from where.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free bulk QR code generator."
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

// ─── Section 11: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Collection' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: Layers, text: 'Up to 5,000 QR Codes' },
    { icon: Download, text: 'ZIP + Grid PDF' },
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
            Ready to Generate Bulk QR Codes?
          </h2>
          <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Up to 5,000 QR codes per batch. CSV import. Grid PDFs. ZIP export. Mixed Mode. All free, forever. No sign-up required.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-white/70" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-white/40 text-xs">
          QREndlessPro · 100% Browser-Based Bulk QR Generation · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BulkQRLandingPage() {
  const step = useBulkStore((s) => s.step);
  const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);

  // When user is still choosing a type (category grid visible), let the
  // category grid render at natural height so ALL categories and type tags
  // are visible. The entire page scrolls together with SEO content below.
  // When they've selected a type and are entering data or downloading, give
  // the tool full viewport height for the form/preview layout and hide SEO.
  const isChoosingType = step === 'choose-type' && selectedCategoryId === null;
  const isToolActive = !isChoosingType;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={isToolActive
          ? 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col min-h-0'
          : 'shrink-0 flex flex-col'
        }
        data-scroll-pass
      >
        <BulkQREndlessApp />
      </div>
      {isChoosingType && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero H1 ─── Must be the first heading on the page for Google */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                Bulk QR Code Generator
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Generate 5,000+ QR codes instantly. Print-Ready Grid PDFs, custom labels, CSV import, UTM sequencer. 100% free, no watermarks, browser-based.
              </p>
            </div>
          </section>
          <QRDemoImageHero currentMode="bulk" />
          <HowItWorksSection />
          <DataImportSection />
          <GridPDFSection />
          <BulkProductivitySection />
          <PerformanceSection />
          <IndustryCategoriesSection />
          <TestimonialsSection />
          <FeatureComparisonSection />
          <PopularBulkTypesSection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection currentMode="bulk" />
          <FinalCTASection />
        </div>
      )}
      {isChoosingType && <PremiumFooter />}
    </div>
  );
}
