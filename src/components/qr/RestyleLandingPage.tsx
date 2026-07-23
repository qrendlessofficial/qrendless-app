'use client';

import { useInViewViewport } from '@/lib/scroll-root-context';
import { motion } from 'framer-motion';
import { RestyleApp } from '@/components/qr/RestyleApp';
import { useRestyleStore } from '@/lib/restyle-store';
import { useModeStore } from '@/lib/mode-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Palette,
  Upload,
  Pipette,
  Zap,
  Wrench,
  QrCode,
  Shield,
  CheckCircle2,
  Type,
  Link2,
  User,
  Wifi,
  ArrowRight,
  Copy,
  Download,
  Lock,
  Globe,
  ScanLine,
  Layers,
  Braces,
  Plus,
  Eye,
  PenTool,
  SplitSquareHorizontal,
} from 'lucide-react';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { SectionWrapper } from '@/components/shared/SectionWrapper';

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
        name: 'How does QR code style extraction work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The tool analyzes pixels from your uploaded QR code image — sampling the quiet zone (background color), finder patterns (foreground color), and data modules (dot shapes and corner styles). All detected colors and styles are automatically locked so your new QR code looks identical to the original.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I change the style of the new QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The restyle tool preserves the original style 100% — colors, dot shapes, and corner styles stay the same. Only the data inside the QR code gets replaced. If you want to change the style, use the QR Customize tool instead which offers 61 dot styles, 46 finder styles, and more.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the Custom Schema mode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'If your QR data doesn\'t match a standard format (URL, vCard, WiFi, etc.), the tool auto-switches to Custom Schema mode. You can add your own labeled fields, fill in new data, and the QR content is auto-compiled for you. Smart auto-parse handles non-standard formats automatically.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does QR Restyle work with non-QR barcodes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The tool is optimized for QR codes. It may work with other 2D barcodes (Data Matrix, Aztec) but the color extraction is designed for QR code layouts. Standard 1D barcodes (Code 128, EAN) are not supported.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is my data safe when using QR Restyle?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Absolutely. All processing happens in your browser — zero server uploads, zero tracking. Your images and data never leave your device. The tool uses client-side JavaScript for all decoding and generation.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download the restyled QR code as SVG?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! You can download as PNG or copy the SVG markup to clipboard for use in design tools like Figma, Illustrator, or Inkscape.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to restyle a branded QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload the branded QR code image. The tool auto-detects the brand colors, dot styles, and corner patterns. Enter your new data (URL, text, WiFi, vCard, etc.) and download. The new QR code will have the same brand colors and style but contain your updated data.',
        },
      },
      {
        '@type': 'Question',
        name: 'What QR data types does the restyle tool support?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The tool auto-detects and supports 7 Quick Mode types: URL, Text, vCard (contact), WiFi, Email, Phone, and SMS. For any other data format, Custom Schema mode lets you define your own fields with unlimited flexibility.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to update a WiFi QR code password?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload the existing WiFi QR code. The tool decodes the SSID, encryption type, and password. Change the password field to the new one and download. The new QR code keeps the same visual style as the original but connects to WiFi with the updated password.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I restyle multiple QR codes at once?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Currently, the restyle tool processes one QR code at a time. However, since the style is locked from the first upload, you can quickly change the data and download again for each new QR code you need — the style stays the same without re-uploading.',
        },
      },
      {
        '@type': 'Question',
        name: 'How accurate is the color extraction?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The color extraction engine samples multiple regions of the QR code image — the quiet zone for background color, the finder patterns for foreground color, and data modules for dot shapes. It handles JPEG compression artifacts, slight color variations, and anti-aliasing to produce accurate results even from low-quality images.',
        },
      },
      {
        '@type': 'Question',
        name: 'What image formats can I upload?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can upload PNG, JPEG, WebP, BMP, and GIF images. Screenshots, camera photos, and downloaded QR code images all work. The tool decodes the QR data from even blurry or low-quality images using dual-inversion scanning.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the restyle tool change the QR code error correction level?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The restyled QR code is generated with the same error correction level as the original when possible. If the new data requires a different level for proper encoding, the tool automatically adjusts while maintaining the visual style.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to replace a URL in a styled QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload the styled QR code. The tool decodes the current URL and displays it. Change the URL to your new destination and download. The new QR code has the same colors, dot styles, and corner patterns but points to your new URL.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I restyle a QR code with a logo in the center?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can upload a QR code with a logo. The tool decodes the data from the QR code (ignoring the logo area) and locks the visual style. However, the restyled QR code will not include the original logo — it generates a clean QR code with the same color scheme and dot style. To add a logo to the new QR, use the Customize tool.',
        },
      },
      {
        '@type': 'Question',
        name: 'What dot styles can the restyle tool detect?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The restyle tool can detect and replicate common dot styles including square, rounded, circle (dots), classy, and diamond. It also detects corner square and corner dot styles. The detected styles are locked automatically for the new QR code.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is QR code restyling free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, and no usage caps. Style extraction, color detection, data decoding, and all download formats are free.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to clone a vCard QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload the vCard QR code. The tool decodes the contact information and switches to vCard Quick Mode. Update the name, phone, email, and other fields with your own details, then download. The new QR code keeps the same visual style as the original.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the restyled QR code scan reliably?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, the restyled QR code is generated fresh using the QR code generation library with proper error correction. Unlike the original uploaded image which may have been blurry or compressed, the new QR code has clean, sharp modules that scan reliably on all devices.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use the restyled QR code for print?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can download the restyled QR code as PNG at high resolution or copy the SVG markup for vector quality. SVG is ideal for print because it scales to any size without pixelation. The clean generation ensures reliable scanning even on printed materials.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndless QR Code Restyler',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code restyler that uploads any styled QR code, auto-extracts colors and dot styles, decodes the data, and generates a new QR code with your own content while preserving the original visual style. Supports 7 Quick Mode types (URL, Text, vCard, WiFi, Email, Phone, SMS) and Custom Schema for unlimited flexibility. PNG and SVG export. 100% browser-based, no sign-up required.',
    featureList: [
      'Auto-extract foreground and background colors from any QR code',
      'Auto-detect dot styles (square, rounded, circle, classy, diamond)',
      'Auto-detect corner square and corner dot styles',
      'Decode QR data from any image (PNG, JPG, WebP, BMP, GIF)',
      '7 Quick Mode types: URL, Text, vCard, WiFi, Email, Phone, SMS',
      'Custom Schema mode with unlimited user-defined fields',
      'Smart auto-parse for non-standard QR data formats',
      'Style Lock technology preserves original visual identity',
      'PNG download at high resolution',
      'SVG markup copy to clipboard for vector use',
      'Replace URLs while keeping brand colors and style',
      'Update WiFi passwords without redesigning QR codes',
      'Clone vCard QR codes with new contact details',
      'Multi-language QR campaigns with consistent style',
      'Batch template workflow — one style, multiple data sets',
      '100% browser-based, zero server uploads',
      '100% free with no watermarks or usage caps',
    ],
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

// ─── Hero Section ──────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto max-w-7xl text-center">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
          QR Code Restyle
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
          Upload any styled QR code. We lock its colors and design, decode the data, and let you generate a new QR with your own content — the original style stays untouched. 100% browser-based, no sign-up.
        </p>
      </div>
    </section>
  );
}

// ─── How It Works ───────────────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Upload Any QR',
      description: 'Drag & drop or paste any QR code image — colored, branded, or styled. All common image formats supported.',
      icon: Upload,
      details: ['Drag & drop images', 'Paste from clipboard', 'PNG, JPG, WebP, BMP, GIF', 'Any style or brand colors'],
    },
    {
      num: '02',
      title: 'Auto-Extract Style',
      description: 'We detect foreground/background colors, dot shapes, and corner styles instantly. All styles are automatically locked.',
      icon: Pipette,
      details: ['Foreground color detected', 'Background color detected', 'Dot style identified', 'Corner styles preserved'],
    },
    {
      num: '03',
      title: 'Enter New Data',
      description: 'Replace the data with your own content — URL, text, WiFi, vCard, or custom schema. Quick modes auto-detect the type.',
      icon: Type,
      details: ['7 Quick Mode types', 'Custom Schema flexibility', 'Auto-type detection', 'Smart form validation'],
    },
    {
      num: '04',
      title: 'Download Restyled QR',
      description: 'Download as PNG or copy SVG markup. Same visual style as the original, but with your new data inside. Scans perfectly every time.',
      icon: Download,
      details: ['PNG high-resolution', 'SVG markup to clipboard', 'Same style, new data', 'Reliable scanning guaranteed'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Restyle Your QR Code in 4 Simple Steps"
        description="From uploading a styled QR to downloading a restyled version with new data — the entire process takes under 10 seconds."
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

// ─── Smart Color Extraction ─────────────────────────────────────────────────

function ColorExtractionSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  return (
    <SectionWrapper className="bg-muted/30" id="style-lock">
      <SectionHeader
        badge="Style Lock"
        title="Style Auto-Locked — Colors, Dots, Corners Preserved"
        description="Our engine analyzes the QR code image to detect foreground color, background color, dot shapes, and corner styles with high accuracy. All detected styles are automatically locked."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid md:grid-cols-2 gap-6 items-center"
      >
        <motion.div variants={staggerChild}>
          <ul className="space-y-3">
            {[
              { icon: Pipette, text: 'Locks foreground (dark module) color', detail: 'Auto-sampled from finder patterns' },
              { icon: Eye, text: 'Locks background (quiet zone) color', detail: 'Detected from border regions' },
              { icon: PenTool, text: 'Locks dot style (square, rounded, dots, classy, etc.)', detail: 'Shape analysis of data modules' },
              { icon: SplitSquareHorizontal, text: 'Locks corner square and corner dot styles', detail: 'Pattern matching on finder patterns' },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <span className="text-sm font-medium text-foreground">{item.text}</span>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div variants={staggerChild}>
          <Card className="border-0 shadow-lg bg-card">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Uploaded QR</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">Any style or brand colors</p>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <ArrowRight className="h-5 w-5 text-primary/40" />
              </div>
              <div className="flex items-center gap-3">
                <div className="flex -space-x-1">
                  <div className="h-8 w-8 rounded-lg border-2 border-background shadow-sm" style={{ backgroundColor: '#1e7a4e' }} />
                  <div className="h-8 w-8 rounded-lg border-2 border-background shadow-sm" style={{ backgroundColor: '#f0fdf4' }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Style Locked</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">Colors · Dots · Corners preserved</p>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <ArrowRight className="h-5 w-5 text-primary/40" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">New QR — Same Style</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">Only data changed, design untouched</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Quick Modes vs Custom Schema ───────────────────────────────────────────

function ModesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  return (
    <SectionWrapper className="bg-background" id="modes">
      <SectionHeader
        badge="80/20 Design"
        title="Two Modes for Every User"
        description="Quick Modes handle 80% of use cases with pre-built forms. Custom Schema handles the remaining 20% with infinite flexibility."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid md:grid-cols-2 gap-4 sm:gap-6"
      >
        {/* Quick Modes */}
        <motion.div variants={staggerChild}>
          <Card className="border-0 shadow-md bg-card h-full">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <Zap className="h-4 w-4 text-white" />
                </div>
                <h3 className="text-base font-bold text-foreground">Quick Modes</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                  Pre-built forms for the most common QR types. Auto-detects the type from the uploaded QR data.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { icon: Link2, label: 'URL' },
                  { icon: Type, label: 'Text' },
                  { icon: User, label: 'vCard' },
                  { icon: Wifi, label: 'WiFi' },
                  { icon: Globe, label: 'Email' },
                  { icon: ScanLine, label: 'Phone' },
                  { icon: Braces, label: 'SMS' },
                ].map(({ icon: Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 rounded-full text-[11px] sm:text-[10px] font-medium bg-primary/10 text-primary border border-primary/15">
                    <Icon className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
                    {label}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Custom Schema */}
        <motion.div variants={staggerChild}>
          <Card className="border-0 shadow-md bg-card h-full">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <Wrench className="h-4 w-4 text-white" />
                </div>
                <h3 className="text-base font-bold text-foreground">Custom Schema</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                Define your own field structure. Add labels and keys, fill in data, and the QR content is auto-compiled. Smart auto-parse for non-standard formats.
              </p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 rounded-md bg-muted/30 border border-border/20">
                  <span className="text-[11px] sm:text-[10px] font-semibold text-foreground">Name</span>
                  <span className="text-[11px] sm:text-[9px] font-mono text-muted-foreground/50">name</span>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 rounded-md bg-muted/30 border border-border/20">
                  <span className="text-[11px] sm:text-[10px] font-semibold text-foreground">VIN</span>
                  <span className="text-[11px] sm:text-[9px] font-mono text-muted-foreground/50">vin</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-[9px] text-primary font-medium">
                  <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Add unlimited fields
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Use Cases ──────────────────────────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const useCases = [
    { icon: Lock, title: 'Re-brand Company QRs', desc: 'Replace outdated URLs in branded QR codes while keeping company colors and style.' },
    { icon: Wifi, title: 'Update WiFi Credentials', desc: 'Change the password in a WiFi QR without redesigning the whole code.' },
    { icon: User, title: 'Clone vCard QRs', desc: 'Copy a colleague\'s styled vCard QR and update it with your own contact details.' },
    { icon: Globe, title: 'Multi-language QR Campaigns', desc: 'Generate QR codes in different languages using the same visual identity.' },
    { icon: Palette, title: 'Style Match Across Assets', desc: 'Ensure all QR codes in a campaign share the exact same color palette.' },
    { icon: Copy, title: 'Batch Template Workflow', desc: 'Use one styled QR as a template, then change the data for each use case.' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="use-cases">
      <SectionHeader
        badge="Real-World Uses"
        title="Who Uses QR Restyle?"
        description="From marketing teams updating campaign URLs to IT departments changing WiFi passwords — QR Restyle handles every scenario where you need new data in the same visual style."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {useCases.map((uc) => {
          const Icon = uc.icon;
          return (
            <motion.div key={uc.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-foreground mb-1.5">{uc.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{uc.desc}</p>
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

// ─── FAQ Section (20 items) ─────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    { q: 'How does QR code style extraction work?', a: 'The tool analyzes pixels from your uploaded QR code image — sampling the quiet zone (background color), finder patterns (foreground color), and data modules (dot shapes and corner styles). All detected colors and styles are automatically locked so your new QR code looks identical to the original.' },
    { q: 'Can I change the style of the new QR code?', a: 'The restyle tool preserves the original style 100% — colors, dot shapes, and corner styles stay the same. Only the data inside the QR code gets replaced. If you want to change the style, use the QR Customize tool instead which offers 61 dot styles, 46 finder styles, and more.' },
    { q: 'What is the Custom Schema mode?', a: 'If your QR data doesn\'t match a standard format (URL, vCard, WiFi, etc.), the tool auto-switches to Custom Schema mode. You can add your own labeled fields, fill in new data, and the QR content is auto-compiled for you. Smart auto-parse handles non-standard formats automatically.' },
    { q: 'Does QR Restyle work with non-QR barcodes?', a: 'The tool is optimized for QR codes. It may work with other 2D barcodes (Data Matrix, Aztec) but the color extraction is designed for QR code layouts. Standard 1D barcodes (Code 128, EAN) are not supported.' },
    { q: 'Is my data safe when using QR Restyle?', a: 'Absolutely. All processing happens in your browser — zero server uploads, zero tracking. Your images and data never leave your device. The tool uses client-side JavaScript for all decoding and generation.' },
    { q: 'Can I download the restyled QR code as SVG?', a: 'Yes! You can download as PNG or copy the SVG markup to clipboard for use in design tools like Figma, Illustrator, or Inkscape.' },
    { q: 'How to restyle a branded QR code?', a: 'Upload the branded QR code image. The tool auto-detects the brand colors, dot styles, and corner patterns. Enter your new data (URL, text, WiFi, vCard, etc.) and download. The new QR code will have the same brand colors and style but contain your updated data.' },
    { q: 'What QR data types does the restyle tool support?', a: 'The tool auto-detects and supports 7 Quick Mode types: URL, Text, vCard (contact), WiFi, Email, Phone, and SMS. For any other data format, Custom Schema mode lets you define your own fields with unlimited flexibility.' },
    { q: 'How to update a WiFi QR code password?', a: 'Upload the existing WiFi QR code. The tool decodes the SSID, encryption type, and password. Change the password field to the new one and download. The new QR code keeps the same visual style as the original but connects to WiFi with the updated password.' },
    { q: 'Can I restyle multiple QR codes at once?', a: 'Currently, the restyle tool processes one QR code at a time. However, since the style is locked from the first upload, you can quickly change the data and download again for each new QR code you need — the style stays the same without re-uploading.' },
    { q: 'How accurate is the color extraction?', a: 'The color extraction engine samples multiple regions of the QR code image — the quiet zone for background color, the finder patterns for foreground color, and data modules for dot shapes. It handles JPEG compression artifacts, slight color variations, and anti-aliasing to produce accurate results even from low-quality images.' },
    { q: 'What image formats can I upload?', a: 'You can upload PNG, JPEG, WebP, BMP, and GIF images. Screenshots, camera photos, and downloaded QR code images all work. The tool decodes the QR data from even blurry or low-quality images using dual-inversion scanning.' },
    { q: 'Does the restyle tool change the QR code error correction level?', a: 'The restyled QR code is generated with the same error correction level as the original when possible. If the new data requires a different level for proper encoding, the tool automatically adjusts while maintaining the visual style.' },
    { q: 'How to replace a URL in a styled QR code?', a: 'Upload the styled QR code. The tool decodes the current URL and displays it. Change the URL to your new destination and download. The new QR code has the same colors, dot styles, and corner patterns but points to your new URL.' },
    { q: 'Can I restyle a QR code with a logo in the center?', a: 'Yes, you can upload a QR code with a logo. The tool decodes the data from the QR code (ignoring the logo area) and locks the visual style. However, the restyled QR code will not include the original logo — it generates a clean QR code with the same color scheme and dot style. To add a logo to the new QR, use the Customize tool.' },
    { q: 'What dot styles can the restyle tool detect?', a: 'The restyle tool can detect and replicate common dot styles including square, rounded, circle (dots), classy, and diamond. It also detects corner square and corner dot styles. The detected styles are locked automatically for the new QR code.' },
    { q: 'Is QR code restyling free?', a: 'Yes, every feature is completely free forever. No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, and no usage caps. Style extraction, color detection, data decoding, and all download formats are free.' },
    { q: 'How to clone a vCard QR code?', a: 'Upload the vCard QR code. The tool decodes the contact information and switches to vCard Quick Mode. Update the name, phone, email, and other fields with your own details, then download. The new QR code keeps the same visual style as the original.' },
    { q: 'Does the restyled QR code scan reliably?', a: 'Yes, the restyled QR code is generated fresh using the QR code generation library with proper error correction. Unlike the original uploaded image which may have been blurry or compressed, the new QR code has clean, sharp modules that scan reliably on all devices.' },
    { q: 'Can I use the restyled QR code for print?', a: 'Yes, you can download the restyled QR code as PNG at high resolution or copy the SVG markup for vector quality. SVG is ideal for print because it scales to any size without pixelation. The clean generation ensures reliable scanning even on printed materials.' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about restyling QR codes with this free tool."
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

// ─── Final CTA ──────────────────────────────────────────────────────────────

function FinalCTASection() {
  const setMode = useModeStore((s) => s.setMode);

  const badges = [
    { icon: Lock, text: 'Zero Data Collection' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: Pipette, text: 'Auto Style Lock' },
    { icon: Layers, text: '7 Quick Modes' },
    { icon: Shield, text: '100% Browser-Based' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="mx-auto max-w-4xl text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Restyling
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Replace QR Data — Keep the Style
          </h2>
          <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload any QR, lock its style, and generate a new one with your data. Auto color detection, 7 Quick Modes, Custom Schema, PNG & SVG export. Free, instant, and 100% browser-based.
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
        <button
          onClick={() => {
            setMode('restyle');
            requestAnimationFrame(() => {
              const scrollable = document.querySelector('.overflow-y-auto');
              if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            });
          }}
          className="inline-flex items-center gap-2 px-6 py-3.5 sm:py-3 rounded-xl bg-white text-primary font-bold text-sm shadow-lg shadow-black/10 hover:bg-white/90 transition-all active:scale-95 min-h-[44px]"
        >
          <Palette className="h-4 w-4" />
          Try QR Restyle Now
          <ArrowRight className="h-4 w-4" />
        </button>
        <p className="text-white/40 text-xs">
          QREndless PRO · 100% Browser-Based QR Restyling · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function RestyleLandingPage() {
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);

  const isInitialState = !originalImageUrl && !generatedQrDataUrl;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={
          isInitialState
            ? 'shrink-0 flex flex-col'
            : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col'
        }
      >
        <RestyleApp />
      </div>
      {isInitialState && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          <HeroSection />
          <HowItWorksSection />
          <ColorExtractionSection />
          <ModesSection />
          <UseCasesSection />
          <FAQSection />
          <FinalCTASection />
        </div>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
