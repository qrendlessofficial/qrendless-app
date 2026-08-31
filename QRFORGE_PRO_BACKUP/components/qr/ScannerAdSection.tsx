'use client'

import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion'
import {
  Shield,
  Cpu,
  ScanLine,
  Layers,
  Zap,
  Eye,
  Package,
  FileDown,
  Camera,
  Flashlight,
  ZoomIn,
  Usb,
  KeyRound,
  Lock,
  CreditCard,
  FileWarning,
  Bug,
  Truck,
  HeartPulse,
  Ticket,
  ShoppingCart,
  Users,
  ArrowUp,
  QrCode,
  Barcode,
  Grid3x3,
  Scan,
  Fingerprint,
} from 'lucide-react'
import { motion } from 'framer-motion'

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
}

function SectionWrapper({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.3 }}
      variants={fadeUp}
      className={className}
    >
      {children}
    </motion.section>
  )
}

function HeadingGradient({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent">
      {children}
    </h2>
  )
}

const faqData = [
  {
    question: 'Can I scan multiple QR codes at once?',
    answer:
      'Yes. The QRForge PRO Bulk Scanner supports concurrent processing with a Web Worker Pool (up to 6 simultaneous workers). You can drag-and-drop hundreds of images and scan them all in parallel without freezing your browser. Additionally, the camera-based Multi-Code "Warehouse Shelf" mode can detect and decode multiple QR codes within a single camera frame using multi-region-of-interest decoding.',
  },
  {
    question: 'Is my data safe when scanning QR codes online?',
    answer:
      'Absolutely. QRForge PRO uses a Zero-Upload, Zero-Trust architecture. Every barcode and QR code is decoded entirely within your browser sandbox. No image data is ever transmitted to any server. There are no API calls, no cloud uploads, and no server-side processing. Your sensitive documents, patient records, shipping labels, and financial barcodes never leave your device. Additionally, PII Visual Masking automatically redacts credit card numbers using the Luhn algorithm, and CSV injection prevention escapes dangerous formula characters.',
  },
  {
    question: 'What barcode formats are supported?',
    answer:
      'QRForge PRO supports 13+ barcode formats across both 1D and 2D symbologies. 2D formats: QR Code, Micro QR, Data Matrix, Aztec Code, and PDF417. 1D formats: Code 128, Code 39, EAN-13, UPC-A, ITF (Interleaved 2 of 5), and Codabar. The WebAssembly-powered decoding engine handles all these formats simultaneously without any configuration needed.',
  },
  {
    question: 'Why does this scanner work when others fail on blurry images?',
    answer:
      'QRForge PRO uses two advanced techniques for extreme distortion and blur tolerance. First, Dual-Inversion Scanning processes every image twice: once with normal luminance and once with inverted luminance, catching codes that have reversed contrast ratios. Second, Advanced Error Correction leverages the WASM-powered binarization engine with adaptive thresholding, which reconstructs valid barcode patterns even from heavily degraded, blurred, or low-contrast images that cause standard JavaScript scanners to fail silently.',
  },
  {
    question: 'Can I export scanned barcodes to Excel?',
    answer:
      'Yes. QRForge PRO provides one-click export to both CSV and JSON formats. The CSV export includes a UTF-8 BOM (Byte Order Mark) so that Excel and Google Sheets correctly handle non-ASCII characters like accented letters and CJK text. Additionally, CSV injection prevention escapes dangerous formula prefix characters (=, +, -, @) to protect against spreadsheet-based attacks when sharing export files with colleagues.',
  },
]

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
}

export default function ScannerAdSection() {
  const jsonLdString = useMemo(() => JSON.stringify(faqJsonLd), [])

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6">
      {/* JSON-LD Schema for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />

      {/* ===== 1. Hero Section ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 bg-clip-text text-transparent">
            QRForge PRO: The Ultimate Enterprise QR Code &amp; Barcode Scanner
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Stop uploading sensitive documents to random servers. The world&apos;s
            first 100% browser-based, Zero-Trust Enterprise Scanner is
            here&apos;and it&apos;s completely free.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Badge
              variant="outline"
              className="gap-1.5 border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1.5 text-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <Shield className="size-4" aria-hidden="true" />
              Zero-Upload Privacy
            </Badge>
            <Badge
              variant="outline"
              className="gap-1.5 border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1.5 text-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <Cpu className="size-4" aria-hidden="true" />
              WebAssembly Engine
            </Badge>
            <Badge
              variant="outline"
              className="gap-1.5 border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1.5 text-sm dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <ScanLine className="size-4" aria-hidden="true" />
              13+ Barcode Formats
            </Badge>
          </div>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 2. The QRForge PRO Difference ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-6">
          <HeadingGradient>
            Why This Isn&apos;t Just Another Scanner
          </HeadingGradient>
          <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
            Most online scanners upload your images to a remote server for
            decoding. QRForge PRO takes a fundamentally different approach,
            delivering enterprise-grade performance entirely within your browser.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Cpu className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  WebAssembly (WASM) Engine
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  C++ compiled WebAssembly delivers near-native decoding speed
                  directly in your browser. No plugins, no installations, no
                  server round-trips&apos;just blazing-fast barcode recognition.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Layers className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Multi-Threaded Web Workers
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Background scanning via a Web Worker Pool means your browser
                  never freezes. Each worker runs on a separate CPU thread,
                  keeping the UI buttery smooth even during bulk operations.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Shield className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Zero-Upload Privacy (Zero-Trust)
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  All processing happens locally inside your browser sandbox.
                  Zero data leaves your device. No servers, no APIs, no cloud.
                  Your documents stay exactly where they belong&apos;on your
                  machine.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 3. Unmatched Features ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-8">
          <HeadingGradient>Unmatched Features</HeadingGradient>

          {/* 3a. Enterprise Bulk Scanner */}
          <Card className="rounded-2xl border border-border/40 bg-card/50">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Package className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  Enterprise Bulk Scanner
                </h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Process hundreds of barcode images simultaneously with
                enterprise-grade throughput and reliability.
              </p>
              <ul className="space-y-3" role="list" aria-label="Bulk scanner features">
                <li className="flex items-start gap-3 text-sm">
                  <Zap
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Concurrent Processing with Web Worker Pool
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— up to 6 simultaneous workers for maximum throughput
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <Cpu
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Zero-Copy Memory with Transferable Arrays
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— image buffers transfer directly to workers without
                      cloning, cutting overhead
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <Eye
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Visual Progress Grid with Live Thumbnails
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— watch each image get scanned in real time with
                      instant visual feedback
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <FileDown
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      One-Click Export to CSV (UTF-8 BOM) and JSON
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— Excel and Sheets compatible with full Unicode
                      support
                    </span>
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* 3b. Multi-Code "Warehouse Shelf" Scanning */}
          <Card className="rounded-2xl border border-border/40 bg-card/50">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Grid3x3 className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  Multi-Code &quot;Warehouse Shelf&quot; Scanning
                </h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Point your camera at an entire shelf of products and decode every
                barcode in a single frame.
              </p>
              <ul className="space-y-3" role="list" aria-label="Multi-code scanning features">
                <li className="flex items-start gap-3 text-sm">
                  <Scan
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Multi-ROI Decoder
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— detects and decodes multiple barcodes across
                      different regions of a single frame simultaneously
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <Fingerprint
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Live Bounding Boxes with Green Rectangles
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— each detected code is highlighted in real time so
                      you can see exactly what was recognized
                    </span>
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* 3c. Universal Format Support */}
          <Card className="rounded-2xl border border-border/40 bg-card/50">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Barcode className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  Universal Format Support
                </h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                One scanner for every barcode symbology in your workflow. No
                format switching, no configuration.
              </p>
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">
                    2D Symbologies
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-800">
                      QR Code
                    </Badge>
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-800">
                      Micro QR
                    </Badge>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800">
                      Data Matrix
                    </Badge>
                    <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-800">
                      Aztec
                    </Badge>
                    <Badge className="bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-900 dark:text-purple-300 dark:border-purple-800">
                      PDF417
                    </Badge>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">
                    1D Symbologies
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-800">
                      Code 128
                    </Badge>
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-800">
                      Code 39
                    </Badge>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800">
                      EAN-13
                    </Badge>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800">
                      UPC-A
                    </Badge>
                    <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-800">
                      ITF
                    </Badge>
                    <Badge className="bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-900 dark:text-purple-300 dark:border-purple-800">
                      Codabar
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3d. Extreme Distortion & Blur Tolerance */}
          <Card className="rounded-2xl border border-border/40 bg-card/50">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                  <Eye className="size-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  Extreme Distortion &amp; Blur Tolerance
                </h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                When other scanners return nothing, QRForge PRO keeps decoding.
                Purpose-built for real-world conditions: motion blur, low
                contrast, wrinkled labels, and faded prints.
              </p>
              <ul className="space-y-3" role="list" aria-label="Distortion tolerance features">
                <li className="flex items-start gap-3 text-sm">
                  <Scan
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Dual-Inversion Scanning
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— every image is processed twice: normal luminance and
                      inverted luminance, catching reversed-contrast codes that
                      standard decoders silently skip
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <Bug
                    className="size-4 mt-0.5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-medium text-foreground">
                      Advanced Error Correction with WASM Binarization
                    </span>
                    <span className="text-muted-foreground">
                      {' '}— adaptive thresholding and multi-pass binarization
                      reconstruct valid barcode patterns even from heavily
                      degraded or low-contrast images
                    </span>
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 4. Professional Camera Hardware Integration ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-6">
          <HeadingGradient>
            Professional Camera Hardware Integration
          </HeadingGradient>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            Built for real-world scanning environments where you need direct
            control over camera hardware, not just a basic viewfinder.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Flashlight className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Torch / Flashlight Toggle
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Instant on/off control of the device flashlight for scanning in
                  dark warehouses and low-light environments.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <ZoomIn className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Hardware Zoom
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Smooth hardware-level zoom for focusing on distant or small
                  barcodes without losing image quality.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <KeyRound className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Smart Deduplication
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  3-second cooldown prevents the same barcode from being
                  reported dozens of times during continuous camera scanning.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Usb className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Hot-Plug USB Detection
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Plug in or unplug a USB barcode scanner and the app
                  automatically detects the device change with a toast
                  notification.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Camera className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Instant Permission Recovery
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  If camera permissions are revoked mid-stream, the app detects
                  the track ending and provides a clear recovery path instead of
                  a frozen screen.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 5. Uncompromising Security & Data Privacy ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-6">
          <HeadingGradient>
            Uncompromising Security &amp; Data Privacy
          </HeadingGradient>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            Enterprise security doesn&apos;t stop at encryption. QRForge PRO
            defends against real-world attack vectors that most scanners
            completely ignore.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Lock className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    100% Client-Side Processing
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  No image data is ever transmitted to any server. Decoding runs
                  entirely in your browser sandbox using WebAssembly. Zero
                  network requests, zero server logs, zero data leaks.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <CreditCard className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    PII Visual Masking
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Automatically detects and masks credit card numbers using the
                  Luhn algorithm validation. Sensitive data is hidden on screen
                  while the original content remains available for secure copy
                  operations.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <FileWarning className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    CSV Injection Prevention
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Escapes dangerous formula prefix characters (=, +, -, @) in CSV
                  exports by prepending a single quote. Prevents spreadsheet-based
                  code execution attacks when sharing export files.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Bug className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    SVG &amp; Zero-Byte Blocking
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Rejects SVG file uploads and zero-byte payloads at the gate,
                  preventing XSS and SSRF attacks that exploit image parsers.
                  Your browser stays safe, always.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 6. Who Is This Built For? ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-6">
          <HeadingGradient>Who Is This Built For?</HeadingGradient>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            From warehouse floors to hospital corridors, QRForge PRO is
            engineered for professionals who cannot afford scanning failures or
            data breaches.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Truck className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Logistics &amp; Warehousing
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Bulk scan shipping labels, track inventory with multi-code
                  camera scanning, and export results directly to your WMS. No
                  server uploads means no compliance risk.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <HeartPulse className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Healthcare &amp; Pharma
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Scan patient wristbands, medication barcodes, and lab samples
                  with zero data leaving the device. HIPAA-friendly by
                  architecture, not by policy.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Ticket className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Event Management
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  High-speed check-in with smart deduplication and torch support
                  for dimly lit venues. Scan thousands of tickets without
                  server dependency or network outages.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <ShoppingCart className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Retail &amp; E-Commerce
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Decode product barcodes (EAN, UPC, Code 128) instantly with
                  real-time bounding box feedback. Export pricing and SKU data
                  to CSV for inventory reconciliation.
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/40 bg-card/50 sm:col-span-2 lg:col-span-1">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center size-9 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400">
                    <Users className="size-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Everyday Users
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  No sign-up, no install, no cost. Open the page, point your
                  camera or upload an image, and get results. Privacy is the
                  default, not a premium feature.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </SectionWrapper>

      <Separator className="my-2" />

      {/* ===== 7. FAQ Section ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="space-y-6">
          <HeadingGradient>Frequently Asked Questions</HeadingGradient>
          <Card className="rounded-2xl border border-border/40 bg-card/50">
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqData.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`faq-${index}`}
                    className="border-border/40"
                  >
                    <AccordionTrigger
                      className="text-sm sm:text-base font-medium text-left hover:no-underline hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      aria-label={item.question}
                    >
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

      <Separator className="my-2" />

      {/* ===== CTA ===== */}
      <SectionWrapper className="py-8 sm:py-12">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <QrCode
              className="size-6 text-emerald-500"
              aria-hidden="true"
            />
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Ready to Scan?
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
            Try the scanner above. Upload an image or open your camera. No
            sign-up, no server, no risk. 100% free, 100% private.
          </p>
          <button
            onClick={() => {
              const uploadArea = document.querySelector(
                '[data-scanner-upload]'
              )
              if (uploadArea) {
                uploadArea.scrollIntoView({ behavior: 'smooth', block: 'center' })
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }
            }}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 transition-colors"
            aria-label="Scroll to scanner tool"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
            Go to Scanner
          </button>
        </div>
      </SectionWrapper>
    </article>
  )
}
