'use client';

/**
 * QRForge PRO — Scanner Landing Page
 * Premium, SEO-friendly marketing landing page for the QR scanner tool.
 * Features a hero with embedded scanner toggle, feature sections with images,
 * FAQ with JSON-LD, and full dark/light mode support.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScannerApp } from '@/components/qr/ScannerApp';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  QrCode, Shield, Zap, Scan, Camera, Upload, Layers,
  ChevronDown, ArrowRight, Lock, Eye,
  Download, FileSpreadsheet, Cpu, Globe, Package,
  Hospital, Ticket, ShoppingCart, User, CheckCircle2,
  Flashlight, ZoomIn, Usb, ShieldCheck, FileWarning,
  AlertTriangle, BarChart3, X, ScanLine, Code2,
  Fingerprint, Bug, CreditCard, Truck, HeartPulse,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useModeStore, type AppMode } from '@/lib/mode-store';

// ─── Animation Variants ────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const staggerChild = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

// ─── FAQ Data ──────────────────────────────────────────────────────────────

const faqData = [
  {
    question: 'Can I scan multiple QR codes at once?',
    answer:
      'Yes! The QRForge PRO Bulk Scanner supports concurrent processing with a Web Worker Pool (up to 6 simultaneous workers). Drag-and-drop hundreds of images and scan them all in parallel without freezing your browser. The camera-based Multi-Code mode can also detect and decode multiple QR codes within a single frame using multi-region-of-interest decoding.',
  },
  {
    question: 'Is my data safe when scanning QR codes online?',
    answer:
      'Absolutely. QRForge PRO uses a Zero-Upload, Zero-Trust architecture. Every barcode and QR code is decoded entirely within your browser sandbox. No image data is ever transmitted to any server — no API calls, no cloud uploads, no server-side processing. Your sensitive documents never leave your device. PII Visual Masking automatically redacts credit card numbers, and CSV injection prevention escapes dangerous formula characters.',
  },
  {
    question: 'What barcode formats are supported?',
    answer:
      'QRForge PRO supports 13+ barcode formats across both 1D and 2D symbologies. 2D formats: QR Code, Micro QR, Data Matrix, Aztec Code, and PDF417. 1D formats: Code 128, Code 39, EAN-13, UPC-A, ITF (Interleaved 2 of 5), and Codabar. The decoding engine handles all these formats simultaneously without any configuration.',
  },
  {
    question: 'Why does this scanner work when others fail on blurry images?',
    answer:
      'QRForge PRO uses two advanced techniques for extreme distortion and blur tolerance. First, Dual-Inversion Scanning processes every image twice — once with normal luminance and once with inverted luminance — catching codes with reversed contrast ratios. Second, Advanced Error Correction with adaptive thresholding reconstructs valid barcode patterns even from heavily degraded, blurred, or low-contrast images.',
  },
  {
    question: 'Can I export scanned barcodes to Excel?',
    answer:
      'Yes! QRForge PRO provides one-click export to both CSV and JSON formats. The CSV export includes a UTF-8 BOM so that Excel and Google Sheets correctly handle non-ASCII characters. CSV injection prevention also escapes dangerous formula prefix characters (=, +, -, @) to protect against spreadsheet-based attacks.',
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

// ─── Feature Cards Data ────────────────────────────────────────────────────

const featureCards = [
  {
    icon: Package,
    title: 'Enterprise Bulk Scanner',
    description: 'Process hundreds of barcode images simultaneously with enterprise-grade throughput.',
    points: [
      { icon: Zap, label: 'Concurrent Processing', detail: '— Web Worker Pool with up to 6 simultaneous workers' },
      { icon: Cpu, label: 'Zero-Copy Memory', detail: '— Transferable Arrays transfer buffers directly without cloning' },
      { icon: Eye, label: 'Live Progress Grid', detail: '— Real-time thumbnails with instant visual feedback' },
      { icon: FileSpreadsheet, label: 'CSV & JSON Export', detail: '— UTF-8 BOM for Excel/Sheets, CSV injection prevention' },
    ],
  },
  {
    icon: Camera,
    title: 'Multi-Code Camera Scanning',
    description: 'Point your camera at an entire shelf of products and decode every barcode in a single frame.',
    points: [
      { icon: Scan, label: 'Multi-ROI Decoder', detail: '— detects and decodes multiple barcodes across different regions' },
      { icon: Fingerprint, label: 'Live Bounding Boxes', detail: '— green rectangles highlight each detected code in real time' },
    ],
  },
  {
    icon: QrCode,
    title: 'Universal Format Support',
    description: 'One scanner for every barcode symbology. No format switching, no configuration needed.',
    formats2d: ['QR Code', 'Micro QR', 'Data Matrix', 'Aztec', 'PDF417'],
    formats1d: ['Code 128', 'Code 39', 'EAN-13', 'UPC-A', 'ITF', 'Codabar'],
  },
  {
    icon: Eye,
    title: 'Extreme Distortion & Blur Tolerance',
    description: 'When other scanners return nothing, QRForge PRO keeps decoding. Built for real-world conditions.',
    points: [
      { icon: Scan, label: 'Dual-Inversion Scanning', detail: '— normal + inverted luminance for reversed-contrast codes' },
      { icon: Bug, label: 'Advanced Error Correction', detail: '— adaptive thresholding reconstructs patterns from degraded images' },
    ],
  },
];

const cameraFeatures = [
  { icon: Flashlight, title: 'Torch Toggle', description: 'On/off control of the device flashlight for dark warehouses and low-light environments.' },
  { icon: ZoomIn, title: 'Hardware Zoom', description: 'Smooth hardware-level zoom for focusing on distant or small barcodes without losing quality.' },
  { icon: ScanLine, title: 'Smart Deduplication', description: '3-second cooldown prevents the same barcode from being reported dozens of times during continuous scanning.' },
  { icon: Usb, title: 'Hot-Plug USB Detection', description: 'Plug in or unplug a USB barcode scanner and the app detects the change with a toast notification.' },
  { icon: ShieldCheck, title: 'Instant Permission Recovery', description: 'If camera permissions are revoked mid-stream, the app detects the track ending and provides a clear recovery path.' },
];

const securityFeatures = [
  { icon: Lock, title: '100% Client-Side Processing', description: 'No image data is ever transmitted to any server. Decoding runs entirely in your browser sandbox. Zero network requests, zero server logs.' },
  { icon: CreditCard, title: 'PII Visual Masking', description: 'Automatically detects and masks credit card numbers using Luhn algorithm validation. Sensitive data is hidden on screen while original content remains for secure copy.' },
  { icon: FileWarning, title: 'CSV Injection Prevention', description: 'Escapes dangerous formula prefix characters (=, +, -, @) in CSV exports by prepending a single quote. Prevents spreadsheet-based code execution attacks.' },
  { icon: Shield, title: 'SVG & Zero-Byte Blocking', description: 'Rejects SVG file uploads and zero-byte payloads at the gate, preventing XSS and SSRF attacks that exploit image parsers.' },
];

const useCases = [
  { icon: Truck, title: 'Logistics & Warehousing', description: 'Bulk scan shipping labels, track inventory with multi-code camera scanning, and export results directly to your WMS. No server uploads means no compliance risk.' },
  { icon: HeartPulse, title: 'Healthcare & Pharma', description: 'Scan patient wristbands, medication barcodes, and lab samples with zero data leaving the device. HIPAA-friendly by architecture, not by policy.' },
  { icon: Ticket, title: 'Event Management', description: 'High-speed check-in with smart deduplication and torch support for dimly lit venues. Scan thousands of tickets without server dependency.' },
  { icon: ShoppingCart, title: 'Retail & E-Commerce', description: 'Decode product barcodes (EAN, UPC, Code 128) instantly. Export pricing and SKU data to CSV for inventory reconciliation.' },
  { icon: User, title: 'Everyday Users', description: 'No sign-up, no install, no cost. Open the page, point your camera or upload an image, and get results. Privacy is the default, not a premium feature.' },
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

export default function ScannerLandingPage() {
  const [showScanner, setShowScanner] = useState(false);
  const jsonLdString = useMemo(() => JSON.stringify(faqJsonLd), []);
  const setMode = useModeStore((s) => s.setMode);

  const handleStartScanning = useCallback(() => {
    setShowScanner(true);
    // Scroll to top after a tick so the scanner is visible
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  const handleBackToLanding = useCallback(() => {
    setShowScanner(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, []);

  // Listen for footer navigation events
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      setMode(mode);
      requestAnimationFrame(() => {
        const scrollable = document.querySelector('.overflow-y-auto');
        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    };
    window.addEventListener('qrforge-navigate', handler);
    return () => window.removeEventListener('qrforge-navigate', handler);
  }, [setMode]);

  // ─── Full Scanner Mode ─────────────────────────────────────────────────

  if (showScanner) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        {/* Back to landing bar */}
        <div className="sticky top-0 z-50 bg-emerald-600 text-white px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4" />
            <span className="text-sm font-medium">QRForge PRO Scanner</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToLanding}
            className="text-white hover:bg-emerald-700 gap-1.5 text-xs h-7"
          >
            <ArrowRight className="h-3 w-3 rotate-180" />
            Back to Overview
          </Button>
        </div>
        <div className="flex-1">
          <ScannerApp />
        </div>
      </div>
    );
  }

  // ─── Landing Page ─────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* JSON-LD Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />

      {/* Semantic headings for SEO (visually hidden) */}
      <h1 className="sr-only">QRForge PRO Scanner — Free Enterprise QR Code & Barcode Scanner</h1>
      <h2 className="sr-only">100% Browser-Based, Zero-Upload Privacy Scanner</h2>

      {/* ===== 1. HERO SECTION ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-gray-950 dark:from-emerald-950 dark:via-gray-950 dark:to-black">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-[0.04]" aria-hidden="true">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }} />
        </div>

        {/* Gradient glow */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/4" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-teal-500/10 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/4" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left side — Text */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="text-center lg:text-left"
            >
              <motion.div variants={staggerChild}>
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 px-3 py-1 text-xs font-medium mb-6">
                  <Zap className="h-3 w-3 mr-1" />
                  Enterprise-Grade Scanner
                </Badge>
              </motion.div>

              <motion.h2 variants={staggerChild} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
                QRForge PRO{' '}
                <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                  Scanner
                </span>
              </motion.h2>

              <motion.p variants={staggerChild} className="mt-5 text-base sm:text-lg text-emerald-100/80 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                The ultimate enterprise QR code &amp; barcode scanner. 100% browser-based,
                zero data uploads, and 13+ format support — completely free.
              </motion.p>

              {/* Trust badges */}
              <motion.div variants={staggerChild} className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-emerald-200/90 bg-white/5 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/10">
                  <Shield className="h-3.5 w-3.5 text-emerald-400" />
                  Zero-Upload Privacy
                </div>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-emerald-200/90 bg-white/5 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/10">
                  <Cpu className="h-3.5 w-3.5 text-emerald-400" />
                  Advanced Decoding
                </div>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-emerald-200/90 bg-white/5 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/10">
                  <Scan className="h-3.5 w-3.5 text-emerald-400" />
                  13+ Formats
                </div>
              </motion.div>

              {/* CTA Buttons */}
              <motion.div variants={staggerChild} className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <Button
                  size="lg"
                  onClick={handleStartScanning}
                  className="bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold gap-2 px-6 h-12 text-sm shadow-lg shadow-emerald-500/25 transition-all active:scale-95"
                >
                  <Scan className="h-4 w-4" />
                  Start Scanning
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="border-white/20 text-white hover:bg-white/10 hover:text-white gap-2 h-12 text-sm bg-white/5 backdrop-blur-sm"
                >
                  Learn More
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </motion.div>
            </motion.div>

            {/* Right side — Scanner preview card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-md shadow-2xl shadow-black/30">
                {/* Fake header bar */}
                <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-white/5">
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="flex-1 flex justify-center">
                    <div className="flex items-center gap-1 bg-white/10 rounded-full px-3 py-0.5 text-[10px] text-white/60">
                      <QrCode className="h-2.5 w-2.5" />
                      QRForge PRO Scanner
                    </div>
                  </div>
                </div>

                {/* Scanner preview content */}
                <div className="p-4 sm:p-6">
                  {/* Mode tabs */}
                  <div className="flex items-center gap-1 mb-4 bg-white/5 rounded-xl p-1">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-medium">
                      <Upload className="h-3 w-3" />
                      Upload
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/50 text-xs font-medium">
                      <Camera className="h-3 w-3" />
                      Camera
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/50 text-xs font-medium">
                      <Layers className="h-3 w-3" />
                      Bulk
                    </div>
                  </div>

                  {/* Drop zone */}
                  <div className="border-2 border-dashed border-white/15 rounded-xl p-8 flex flex-col items-center gap-3 bg-white/[0.02] hover:border-emerald-400/40 transition-colors">
                    <div className="relative">
                      <div className="h-12 w-14 rounded-lg flex items-center justify-center bg-emerald-500/20 border border-emerald-400/30">
                        <Upload className="h-6 w-6 text-emerald-400" />
                      </div>
                      <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                        <Scan className="h-2.5 w-2.5 text-white" />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-white/90">Drop image or click to scan</p>
                      <p className="text-xs text-white/40 mt-1">QR codes, barcodes, Data Matrix, and 10+ more formats</p>
                    </div>
                  </div>

                  {/* Supported formats strip */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {['QR Code', 'Code 128', 'EAN-13', 'Data Matrix', 'PDF417', 'UPC-A'].map((f) => (
                      <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40 border border-white/5">
                        {f}
                      </span>
                    ))}
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300/80 border border-emerald-500/20">
                      +7 more
                    </span>
                  </div>
                </div>
              </div>

              {/* Decorative glow behind card */}
              <div className="absolute -inset-4 bg-emerald-500/10 rounded-3xl blur-2xl -z-10" aria-hidden="true" />
            </motion.div>
          </div>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0" aria-hidden="true">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 60V30C240 0 480 0 720 30C960 60 1200 60 1440 30V60H0Z" className="fill-background" />
          </svg>
        </div>
      </section>

      {/* ===== 2. WHY THIS ISN'T JUST ANOTHER SCANNER ===== */}
      <SectionWrapper className="py-16 sm:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left — Image */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative order-2 lg:order-1"
            >
              <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[4/3]">
                <Image
                  src="/scanner-images/privacy-shield.png"
                  alt="Zero-upload privacy shield — your data never leaves your device"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              </div>
              {/* Decorative accent */}
              <div className="absolute -bottom-3 -right-3 w-24 h-24 bg-emerald-500/10 rounded-2xl -z-10" aria-hidden="true" />
            </motion.div>

            {/* Right — Text */}
            <div className="order-1 lg:order-2">
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
                <Shield className="h-3 w-3 mr-1" />
                Privacy-First Architecture
              </Badge>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
                Why This Isn&apos;t Just Another Scanner
              </h3>
              <p className="mt-4 text-muted-foreground text-sm sm:text-base leading-relaxed max-w-xl">
                Most online scanners upload your images to a remote server for decoding.
                QRForge PRO takes a fundamentally different approach — delivering
                enterprise-grade performance entirely within your browser. Your data
                never leaves your device.
              </p>

              <div className="mt-8 space-y-5">
                {[
                  { icon: Cpu, title: 'Advanced Decoding Engine', desc: 'Multi-format ZXing decoder with Web Worker parallelism for near-native speed directly in your browser.' },
                  { icon: Layers, title: 'Multi-Threaded Processing', desc: 'Background scanning via a Web Worker Pool means your browser never freezes, even during bulk operations.' },
                  { icon: Shield, title: 'Zero-Upload Privacy', desc: 'All processing happens locally inside your browser sandbox. Zero data leaves your device. No servers, no APIs, no cloud.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4">
                    <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400 shrink-0">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
                      <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 3. UNMATCHED FEATURES ===== */}
      <SectionWrapper id="features" className="py-16 sm:py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Zap className="h-3 w-3 mr-1" />
              Powerful Features
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Unmatched Features
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              Enterprise-grade capabilities that go far beyond a simple QR code reader.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Feature cards — left 2 columns */}
            <div className="lg:col-span-2 space-y-6">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={staggerContainer}
                className="grid sm:grid-cols-2 gap-6"
              >
                {featureCards.map((card) => (
                  <motion.div key={card.title} variants={staggerChild}>
                    <Card className="h-full rounded-2xl border border-border/40 bg-card/80 hover:border-emerald-400/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
                      <CardContent className="p-5 sm:p-6 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                            <card.icon className="h-5 w-5" />
                          </div>
                          <h4 className="text-sm font-bold text-foreground">{card.title}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{card.description}</p>

                        {/* Bullet points */}
                        {card.points && (
                          <ul className="space-y-2.5" role="list">
                            {card.points.map((pt) => (
                              <li key={pt.label} className="flex items-start gap-2 text-xs">
                                <pt.icon className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-500" />
                                <div>
                                  <span className="font-medium text-foreground">{pt.label}</span>
                                  <span className="text-muted-foreground">{` ${pt.detail}`}</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}

                        {/* Format badges */}
                        {card.formats2d && (
                          <div className="space-y-2">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">2D Symbologies</p>
                              <div className="flex flex-wrap gap-1.5">
                                {card.formats2d.map((f) => (
                                  <Badge key={f} className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-[10px] px-2 py-0 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800">
                                    {f}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">1D Symbologies</p>
                              <div className="flex flex-wrap gap-1.5">
                                {card.formats1d.map((f) => (
                                  <Badge key={f} className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 text-[10px] px-2 py-0 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800">
                                    {f}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            {/* Right — Image */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="hidden lg:block"
            >
              <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[3/4]">
                <Image
                  src="/scanner-images/formats-grid.png"
                  alt="Supported barcode and QR code formats grid"
                  fill
                  className="object-cover"
                  sizes="33vw"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 4. PROFESSIONAL CAMERA HARDWARE ===== */}
      <SectionWrapper className="py-16 sm:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left — Text */}
            <div>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
                <Camera className="h-3 w-3 mr-1" />
                Camera Integration
              </Badge>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Professional Camera Hardware
              </h3>
              <p className="mt-4 text-muted-foreground text-sm sm:text-base leading-relaxed max-w-xl">
                Built for real-world scanning environments where you need direct
                control over camera hardware — not just a basic viewfinder.
              </p>

              <div className="mt-8 space-y-4">
                {cameraFeatures.map((feat) => (
                  <div key={feat.title} className="flex gap-3.5">
                    <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400 shrink-0">
                      <feat.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{feat.title}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{feat.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Image */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-muted/30 aspect-[4/3]">
                <Image
                  src="/scanner-images/camera-pro.png"
                  alt="Professional camera hardware controls — torch, zoom, deduplication"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              {/* Decorative accent */}
              <div className="absolute -top-3 -left-3 w-24 h-24 bg-emerald-500/10 rounded-2xl -z-10" aria-hidden="true" />
            </motion.div>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 5. SECURITY & DATA PRIVACY ===== */}
      <SectionWrapper className="py-16 sm:py-20 bg-gradient-to-br from-emerald-950 via-gray-950 to-emerald-950 dark:from-gray-950 dark:via-black dark:to-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left — Image */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative order-2 lg:order-1"
            >
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 aspect-[4/3]">
                <Image
                  src="/scanner-images/security-vault.png"
                  alt="Security vault — your data is processed 100% client-side"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              {/* Decorative glow */}
              <div className="absolute -inset-4 bg-emerald-500/5 rounded-3xl blur-xl -z-10" aria-hidden="true" />
            </motion.div>

            {/* Right — Text */}
            <div className="order-1 lg:order-2">
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 px-3 py-1 text-xs mb-4">
                <Lock className="h-3 w-3 mr-1" />
                Security First
              </Badge>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                Security &amp; Data Privacy
              </h3>
              <p className="mt-4 text-emerald-100/70 text-sm sm:text-base leading-relaxed max-w-xl">
                Enterprise security doesn&apos;t stop at encryption. QRForge PRO
                defends against real-world attack vectors that most scanners ignore.
              </p>

              <div className="mt-8 grid sm:grid-cols-2 gap-4">
                {securityFeatures.map((feat) => (
                  <div key={feat.title} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm p-4 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center justify-center size-8 rounded-lg bg-emerald-500/20 text-emerald-400">
                        <feat.icon className="h-4 w-4" />
                      </div>
                      <h4 className="text-xs font-semibold text-white">{feat.title}</h4>
                    </div>
                    <p className="text-[11px] text-white/50 leading-relaxed">{feat.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SectionWrapper>

      {/* ===== 6. WHO IS THIS BUILT FOR ===== */}
      <SectionWrapper className="py-16 sm:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Globe className="h-3 w-3 mr-1" />
              Built For Everyone
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Who Is This Built For?
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From warehouse floors to hospital corridors — engineered for professionals
              who cannot afford scanning failures or data breaches.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {useCases.map((uc) => (
              <motion.div key={uc.title} variants={staggerChild}>
                <Card className="h-full rounded-2xl border border-border/40 bg-card/80 hover:border-emerald-400/30 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
                  <CardContent className="p-5 sm:p-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                        <uc.icon className="h-5 w-5" />
                      </div>
                      <h4 className="text-sm font-bold text-foreground">{uc.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{uc.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </SectionWrapper>

      {/* ===== 7. FAQ SECTION ===== */}
      <SectionWrapper className="py-16 sm:py-20 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <AlertTriangle className="h-3 w-3 mr-1" />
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
                    <AccordionTrigger className="text-sm sm:text-base font-medium text-left hover:no-underline hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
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
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }} />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 text-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h3 variants={staggerChild} className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              QRForge PRO Scanner
            </motion.h3>
            <motion.p variants={staggerChild} className="mt-3 text-base sm:text-lg text-emerald-100/90 max-w-xl mx-auto">
              Free, private, and powerful. Start scanning QR codes and barcodes in seconds — no sign-up required.
            </motion.p>

            <motion.div variants={staggerChild} className="mt-8">
              <Button
                size="lg"
                onClick={handleStartScanning}
                className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold gap-2 px-8 h-13 text-sm shadow-xl shadow-black/10 transition-all active:scale-95"
              >
                <Scan className="h-4 w-4" />
                Start Scanning Now
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>

            {/* Trust badges */}
            <motion.div variants={staggerChild} className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <CheckCircle2 className="h-4 w-4" />
                No sign-up
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Shield className="h-4 w-4" />
                No data collected
              </div>
              <div className="flex items-center gap-1.5 text-sm text-white/90">
                <Globe className="h-4 w-4" />
                Works offline
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Premium AdSense-Approval Footer */}
      <PremiumFooter />
    </div>
  );
}
