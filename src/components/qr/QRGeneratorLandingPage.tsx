'use client';

/**
 * QRForge PRO — QR Generator Landing Page
 *
 * Comprehensive, SEO-optimized landing page for the QR Generator tool.
 * Includes the functional tool at the top with extensive marketing/SEO content below.
 * Designed for Google ranking with detailed feature explanations,
 * benefits analysis, FAQ, and structured data.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import {
  QrCode, Shield, Zap, Download, Layers, Palette,
  ChevronDown, Lock, Globe, Cpu, FileText, Image,
  Smartphone, Printer, ScanLine, Code2, Sparkles,
  CheckCircle2, ArrowRight, Eye, Copy, Share2,
  Settings, RotateCcw, Link, Wifi, CreditCard,
  User, Mail, Phone, MapPin, Star, Users,
  Clock, Award, Box, Gauge, Puzzle, MousePointerClick,
} from 'lucide-react';

// ─── Animation Variants ────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

// ─── FAQ Data ──────────────────────────────────────────────────────────────

const faqData = [
  {
    question: 'How do I create a QR code for free?',
    answer: 'Simply visit QRForge PRO, choose from 1,469+ QR code types across 38 categories, enter your data, and click Generate. No sign-up, no payment, no watermarks. Your QR code is ready in under 2 seconds, and you can download it in PNG, SVG, PDF, JPG, WebP, or EPS format — all completely free.',
  },
  {
    question: 'What types of QR codes can I generate?',
    answer: 'QRForge PRO supports 1,469+ QR code types across 38 categories including URL, WiFi, UPI Payment, vCard, Email, Phone, WhatsApp, Instagram, Google Maps, PDF, App Store links, and hundreds more. From simple website links to complex vCard contact cards and UPI payment codes, every type is supported with dedicated input forms.',
  },
  {
    question: 'Is the QR code generator really 100% free?',
    answer: 'Yes, absolutely. QRForge PRO is free forever with no hidden costs, no premium tiers, no watermarks, and no sign-up required. We generate revenue through non-intrusive advertising, not by charging users. Every feature — including bulk generation, customization, AES-256 encryption, and all export formats — is available at no cost.',
  },
  {
    question: 'Can I customize the design of my QR code?',
    answer: 'Yes! QRForge PRO offers extensive customization: custom foreground and background colors, gradient fills, dot styles (square, rounded, dots, diamond), logo insertion, custom frames and borders, shadow effects, glow effects, and opacity control. All customizations maintain QR code scannability through proper error correction.',
  },
  {
    question: 'What formats can I download my QR code in?',
    answer: 'QRForge PRO supports 7 export formats: PNG (raster, universal), SVG (vector, scalable), PDF (print-ready), JPG (compressed raster), WebP (modern web format), EPS (professional printing), and transparent PNG (no background). SVG and EPS are ideal for large-format printing like billboards and banners.',
  },
  {
    question: 'Is my data safe when generating QR codes?',
    answer: 'Absolutely. QRForge PRO uses a Zero-Upload Privacy architecture. All QR code generation happens entirely within your browser using client-side JavaScript. No data is ever transmitted to any server — no API calls, no cloud uploads, no server logs. Your sensitive information (WiFi passwords, payment details, contact info) never leaves your device.',
  },
  {
    question: 'What error correction levels are available?',
    answer: 'QRForge PRO supports all 4 standard error correction levels: Low (7% recovery), Medium (15% recovery), Quartile (25% recovery), and High (30% recovery). Higher levels allow the QR code to be read even when partially damaged or obscured. For QR codes with embedded logos, High error correction is recommended.',
  },
  {
    question: 'Can I generate QR codes in bulk?',
    answer: 'Yes! The Bulk QR Generator lets you create thousands of QR codes at once. Import data from CSV files, use the URL/UTM sequencer for marketing campaigns, or use the repeat function for identical codes. Export as a ZIP file with individual PNGs, or generate print-ready Grid PDFs (3x3, 4x4, 5x5 layouts) with custom text labels.',
  },
  {
    question: 'How do I password-protect a QR code?',
    answer: 'Use the Password Protect tool to encrypt your QR code with AES-256-GCM encryption and PBKDF2 key derivation. Anyone scanning the encrypted QR code will need to enter the password to reveal the content. This is ideal for sensitive information like WiFi passwords, private contact details, or confidential links.',
  },
  {
    question: 'Will my QR code work on all devices?',
    answer: 'Yes. QRForge PRO generates standard-compliant QR codes following the ISO/IEC 18004 specification. They are scannable by any smartphone camera (iPhone, Android), dedicated QR scanner apps, and built-in browser scanners. The codes work across all operating systems and require no special software to read.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqData.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

// ─── Feature Data ──────────────────────────────────────────────────────────

const coreFeatures = [
  {
    icon: QrCode,
    title: '1,469+ QR Code Types',
    description: 'The largest QR code type library available anywhere. From simple URLs to complex UPI payment codes, vCard contacts, WiFi credentials, and industry-specific formats — every type you need is here.',
    details: ['38 organized categories', 'Dedicated input forms for each type', 'Auto-validation for every field', 'Smart defaults and suggestions'],
    color: 'from-indigo-500 to-indigo-600',
  },
  {
    icon: Download,
    title: '7 Export Formats',
    description: 'Download your QR code in any format you need — from web-optimized PNG to print-ready SVG and professional EPS. Every format is generated at no extra cost.',
    details: ['PNG — universal raster format', 'SVG — scalable vector for any size', 'PDF — print-ready document', 'JPG, WebP, EPS, Transparent PNG'],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Palette,
    title: 'Premium Customization',
    description: 'Make your QR code uniquely yours with extensive design options. Custom colors, gradients, dot styles, logos, frames, and effects — all while maintaining full scannability.',
    details: ['Custom colors and gradient fills', '6 dot styles (square, rounded, dots, diamond)', 'Logo and image insertion', 'Frames, shadows, and glow effects'],
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: Shield,
    title: 'Zero-Upload Privacy',
    description: 'Your data never leaves your device. All QR code generation happens 100% in your browser. No server processing, no API calls, no data collection. Privacy by design, not by policy.',
    details: ['100% client-side processing', 'No server uploads or API calls', 'No tracking or analytics', 'Works offline once loaded'],
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: Layers,
    title: 'Bulk Generation',
    description: 'Create thousands of QR codes simultaneously. Import CSV data, auto-sequence URLs with UTM parameters, and export as ZIP or print-ready Grid PDFs with custom labels.',
    details: ['CSV import with auto-mapping', 'URL/UTM sequencer for campaigns', 'Grid PDF with text labels (3x3, 4x4, 5x5)', 'Smart ZIP with date and count naming'],
    color: 'from-sky-500 to-cyan-600',
  },
  {
    icon: Lock,
    title: 'AES-256 Encryption',
    description: 'Password-protect your QR codes with military-grade AES-256-GCM encryption. PBKDF2 key derivation with 100,000 iterations ensures brute-force resistance. Decrypt on any device with the password.',
    details: ['AES-256-GCM authenticated encryption', 'PBKDF2 with 100,000 iterations', 'Bulk encrypt unlimited QR codes', 'Cross-platform decryption support'],
    color: 'from-violet-500 to-purple-600',
  },
];

const formatDetails = [
  { icon: Image, title: 'PNG', desc: 'Universal raster format. Perfect for websites, social media, and digital displays. Supports custom sizes from 128px to 4096px.', useCase: 'Websites, Social Media, Digital Displays' },
  { icon: Code2, title: 'SVG', desc: 'Scalable vector format. Infinitely zoomable without quality loss. Ideal for large-format printing and professional design work.', useCase: 'Billboards, Banners, Print Materials' },
  { icon: FileText, title: 'PDF', desc: 'Print-ready document format. Embedded QR code with proper margins and alignment for professional printing workflows.', useCase: 'Business Cards, Flyers, Brochures' },
  { icon: Smartphone, title: 'JPG', desc: 'Compressed raster format. Small file size with good quality. Compatible with virtually every device and platform.', useCase: 'Email Signatures, Messaging, Documents' },
  { icon: Globe, title: 'WebP', desc: 'Modern web format. 30% smaller than PNG at equivalent quality. Recommended for web performance optimization.', useCase: 'Web Pages, Progressive Web Apps' },
  { icon: Printer, title: 'EPS', desc: 'Professional printing format. Industry-standard for offset and large-format printing. Precise vector output with proper color spaces.', useCase: 'Offset Printing, Packaging, Merchandise' },
  { icon: Layers, title: 'Transparent PNG', desc: 'QR code with no background. Perfect for overlaying on images, colored surfaces, and design compositions without any white box behind the code.', useCase: 'Overlays, Design Compositions, Colored Backgrounds' },
];

const popularTypes = [
  { icon: Link, title: 'URL / Website', desc: 'Link to any webpage, landing page, or online resource. Supports UTM parameters for campaign tracking.', count: '20+ types' },
  { icon: Wifi, title: 'WiFi', desc: 'Share WiFi credentials instantly. Users scan and connect without typing passwords. Supports WPA2/WPA3.', count: '3 types' },
  { icon: CreditCard, title: 'UPI Payment', desc: 'Generate UPI payment QR codes for Google Pay, PhonePe, Paytm, and all UPI apps. Include amount and note.', count: '25+ types' },
  { icon: User, title: 'vCard Contact', desc: 'Share contact information digitally. Supports name, phone, email, address, company, and social profiles.', count: '5+ types' },
  { icon: Mail, title: 'Email', desc: 'Pre-filled email with recipient, subject, and body. One scan to compose and send.', count: '3 types' },
  { icon: Phone, title: 'Phone / SMS', desc: 'Direct dial or pre-filled SMS messages. Ideal for customer support and feedback collection.', count: '4 types' },
  { icon: MapPin, title: 'Google Maps', desc: 'Share precise location coordinates. Users scan to navigate via Google Maps, Apple Maps, or any GPS app.', count: '5+ types' },
  { icon: Smartphone, title: 'App Store', desc: 'Link to App Store or Google Play listings. Auto-detects user platform for correct store redirect.', count: '4+ types' },
];

const categoryHighlights = [
  { emoji: '💬', name: 'Communication', types: 24, desc: 'WhatsApp, Telegram, Signal, Discord, Zoom — connect instantly' },
  { emoji: '🌐', name: 'URL & Website', types: 20, desc: 'Dynamic URLs, deep links, UTM tracking, geo-redirects' },
  { emoji: '💳', name: 'Payment', types: 25, desc: 'UPI, PayPal, Stripe, Bitcoin, Ethereum — all payment methods' },
  { emoji: '📱', name: 'Social Media', types: 22, desc: 'Instagram, TikTok, LinkedIn, X/Twitter, YouTube — grow your following' },
  { emoji: '🍽️', name: 'Food & Restaurant', types: 162, desc: 'Menus, ordering, reservations, delivery — the largest food QR library' },
  { emoji: '🤖', name: 'AI & Automation', types: 31, desc: 'ChatGPT, Gemini, Claude, Copilot, Midjourney — AI tool links' },
  { emoji: '📈', name: 'Marketing', types: 86, desc: 'Campaigns, analytics, SEO, lead capture, A/B testing — marketing power' },
  { emoji: '📦', name: 'Smart Packaging', types: 107, desc: 'Product info, authenticity, supply chain, anti-counterfeit' },
];

const whyChooseData = [
  {
    icon: Zap,
    title: 'Instant Generation',
    desc: 'Generate any QR code in under 2 seconds. No loading screens, no server waits — pure browser speed with optimized algorithms.',
  },
  {
    icon: Eye,
    title: 'Live Preview',
    desc: 'See your QR code update in real-time as you type. Instant visual feedback means zero guesswork and perfect results every time.',
  },
  {
    icon: Shield,
    title: 'Privacy by Design',
    desc: 'No data ever leaves your device. Unlike competitors who process your data on their servers, QRForge PRO keeps everything local.',
  },
  {
    icon: Award,
    title: 'No Watermarks',
    desc: 'Every QR code is yours — clean, professional, and watermark-free. Use them commercially without any attribution required.',
  },
  {
    icon: Settings,
    title: 'Full Error Correction',
    desc: 'Choose from 4 error correction levels (L, M, Q, H). Higher levels let your QR code survive damage, printing errors, and overlays.',
  },
  {
    icon: RotateCcw,
    title: 'Session Persistence',
    desc: 'Your work is automatically saved in your browser. Close the tab and come back later — your QR code is still there.',
  },
  {
    icon: Copy,
    title: 'One-Click Copy',
    desc: 'Copy your QR code directly to the clipboard. Paste it into presentations, documents, or design tools instantly.',
  },
  {
    icon: Share2,
    title: 'Keyboard Shortcuts',
    desc: 'Power users rejoice: Ctrl+Enter to generate, Ctrl+S to download, Ctrl+C to copy, Escape to go back, / to search.',
  },
];

const useCases = [
  { icon: Globe, title: 'Digital Marketing', desc: 'Create campaign QR codes with UTM parameters. Track scans, measure conversions, and optimize your marketing funnel with data-driven QR codes.' },
  { icon: Printer, title: 'Print & Packaging', desc: 'Generate print-ready QR codes in SVG, PDF, and EPS. Perfect for business cards, product packaging, brochures, and large-format banners.' },
  { icon: Smartphone, title: 'Restaurant & Hospitality', desc: 'Digital menus, contactless ordering, reservation links, WiFi access, and payment QR codes — everything a modern restaurant needs.' },
  { icon: CreditCard, title: 'Retail & E-Commerce', desc: 'Product information QR codes, payment links, review collection, loyalty programs, and promotional offers on product packaging.' },
  { icon: Users, title: 'Events & Conferences', desc: 'Attendee check-in, session schedules, speaker profiles, networking vCards, and feedback collection — all through scannable QR codes.' },
  { icon: Shield, title: 'Security & Authentication', desc: '2FA codes, digital signatures, authenticity verification, and encrypted QR codes for sensitive information sharing.' },
];

// ─── Section Wrapper ───────────────────────────────────────────────────────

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
      transition={{ duration: 0.4 }}
      variants={fadeUp}
      className={className}
    >
      {children}
    </motion.section>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function QRGeneratorLandingPage() {
  const jsonLdString = useMemo(() => JSON.stringify(faqJsonLd), []);
  const setMode = useModeStore((s) => s.setMode);

  // Listen for footer navigation events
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
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* JSON-LD Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />

      {/* Semantic headings for SEO (visually hidden) */}
      <h1 className="sr-only">Free QR Code Generator — 1,469+ Types, 7 Formats, Zero Upload | QRForge PRO</h1>
      <h2 className="sr-only">Create QR codes for URL, WiFi, UPI Payment, vCard, Email, and 1,400+ more types. 100% browser-based, no signup, free forever.</h2>

      {/* ===== FUNCTIONAL QR GENERATOR TOOL ===== */}
      <div className="flex-1 min-h-0 flex flex-col">
        <QRForgeApp />
      </div>

      {/* ===== 1. WHY CHOOSE QRFORGE PRO ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Zap className="h-3 w-3 mr-1" />
              Why QRForge PRO
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The Most Powerful Free QR Code Generator
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              1,469+ QR types, 7 export formats, zero-upload privacy, and premium customization — all 100% free. Built for professionals who demand more than a basic QR maker.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
          >
            {whyChooseData.map((item) => (
              <motion.div key={item.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                      <item.icon className="h-4.5 w-4.5" />
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 2. CORE FEATURES (Alternating layout) ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Sparkles className="h-3 w-3 mr-1" />
              Core Features
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Everything You Need in a QR Code Generator
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Professional features that go far beyond basic black-and-white QR codes — detailed deep-dive into every capability.
            </p>
          </div>

          <div className="space-y-12 sm:space-y-16">
            {coreFeatures.map((feature, index) => {
              const Icon = feature.icon;
              const isEven = index % 2 === 0;
              return (
                <div key={feature.title} className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                  {/* Content side */}
                  <div className={isEven ? 'order-1' : 'order-1 lg:order-2'}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`flex items-center justify-center size-10 rounded-xl bg-gradient-to-br ${feature.color} text-white shadow-sm`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <h4 className="text-lg sm:text-xl font-bold text-foreground">{feature.title}</h4>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">{feature.description}</p>
                    <ul className="space-y-2.5" role="list">
                      {feature.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />
                          <span className="text-muted-foreground">{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {/* Visual side */}
                  <div className={`${isEven ? 'order-2' : 'order-2 lg:order-1'}`}>
                    <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[4/3] flex items-center justify-center">
                      <div className="text-center p-6 sm:p-8">
                        <div className={`inline-flex items-center justify-center size-16 sm:size-20 rounded-2xl bg-gradient-to-br ${feature.color} text-white shadow-lg mb-4`}>
                          <Icon className="h-8 w-8 sm:h-10 sm:w-10" />
                        </div>
                        <span className="text-base sm:text-lg font-bold text-foreground mb-1 block">{feature.title}</span>
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-xs mx-auto">{feature.description.slice(0, 80)}...</p>
                        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                          {feature.details.map((d) => (
                            <Badge key={d} variant="secondary" className="text-[10px] px-2 py-0.5">{d.split('—')[0].trim()}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 3. EXPORT FORMATS DEEP DIVE ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Download className="h-3 w-3 mr-1" />
              Export Formats
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              7 Professional Export Formats
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From web-optimized PNG to print-ready EPS — every format you need for digital and physical applications.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {formatDetails.map((fmt) => (
              <motion.div key={fmt.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                        <fmt.icon className="h-4.5 w-4.5" />
                      </div>
                      <h4 className="text-base font-bold text-foreground">{fmt.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{fmt.desc}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                      <Star className="h-3 w-3" />
                      Best for: {fmt.useCase}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 4. POPULAR QR CODE TYPES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <QrCode className="h-3 w-3 mr-1" />
              Popular QR Types
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The Most Used QR Code Types
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From WiFi sharing to UPI payments — the QR code types that power businesses and everyday users worldwide.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
          >
            {popularTypes.map((pt) => (
              <motion.div key={pt.title} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center justify-center size-9 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                        <pt.icon className="h-4.5 w-4.5" />
                      </div>
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{pt.count}</Badge>
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{pt.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{pt.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 5. CATEGORY HIGHLIGHTS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Layers className="h-3 w-3 mr-1" />
              38 Categories
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Industry-Specific QR Code Categories
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Organized by industry and use case — find exactly the QR code type you need in seconds.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
          >
            {categoryHighlights.map((cat) => (
              <motion.div key={cat.name} variants={staggerChild}>
                <Card className="h-full rounded-xl border border-border/40 bg-card/80 hover:border-indigo-400/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{cat.emoji}</span>
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{cat.types} types</Badge>
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{cat.name}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{cat.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 6. USE CASES ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950 dark:from-slate-950 dark:via-black dark:to-indigo-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 px-3 py-1 text-xs mb-4">
              <Globe className="h-3 w-3 mr-1" />
              Built For Everyone
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              QR Codes for Every Industry
            </h3>
            <p className="mt-3 text-indigo-100/60 text-sm sm:text-base max-w-2xl mx-auto">
              From marketing campaigns to restaurant menus — QR codes power the physical-to-digital bridge across every industry.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {useCases.map((uc) => (
              <motion.div key={uc.title} variants={staggerChild}>
                <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-5 space-y-3 h-full">
                  <div className="flex items-center justify-center size-10 rounded-lg bg-indigo-500/20 text-indigo-400">
                    <uc.icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-bold text-white">{uc.title}</h4>
                  <p className="text-xs text-white/50 leading-relaxed">{uc.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 7. FAQ ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-indigo-300 bg-indigo-50 text-indigo-700 px-3 py-1 text-xs dark:border-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-4">
              <Sparkles className="h-3 w-3 mr-1" />
              FAQ
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions
            </h3>
          </div>

          <Card className="rounded-2xl border border-border/40 bg-card/80">
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqData.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`faq-${index}`}
                    className="border-border/40"
                  >
                    <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </SectionWrapper>

      {/* ===== 8. FINAL CTA ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 dark:from-indigo-800 dark:via-indigo-900 dark:to-violet-900">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }} />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 text-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h3 variants={staggerChild} className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Start Generating QR Codes Now
            </motion.h3>
            <motion.p variants={staggerChild} className="mt-3 text-base sm:text-lg text-indigo-100/80 max-w-xl mx-auto">
              1,469+ types, 7 formats, zero uploads. Free forever with no watermarks and no sign-up required.
            </motion.p>

            <motion.div variants={staggerChild} className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <CheckCircle2 className="h-4 w-4" />
                No sign-up
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Shield className="h-4 w-4" />
                Zero data collection
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Award className="h-4 w-4" />
                No watermarks
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Zap className="h-4 w-4" />
                Instant generation
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <PremiumFooter />
    </div>
  );
}
