'use client';

/**
 * Document Scanner — full landing page.
 *
 * Follows the exact structure of the Barcode Enhancer landing page
 * (src/components/barcode/EnhancerLandingPage.tsx):
 *   tool app on top → SEO hero → demo hero → how-it-works → features →
 *   download formats → security → use cases → problems solved →
 *   free features → FAQ → related tools → final CTA → PremiumFooter.
 *
 * Uses the same design tokens (SectionWrapper, SectionHeader, sprite-icons,
 * animation-variants, ContentPageShell-compatible layout) so there is zero
 * visual mismatch with the rest of the site.
 *
 * Safety: self-contained new file. Does not modify any existing component.
 */

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Camera,
  CheckCircle2,
  Zap,
  Lock,
  Globe,
  Shield,
  ScanLine,
  FileText,
  FileImage,
  Layers,
  ArrowRight,
  XCircle,
  Printer,
  Cpu,
  RotateCw,
  Crop,
  Wand2,
  FileDown,
  GraduationCap,
  Factory,
  ShoppingCart,
} from '@/components/shared/sprite-icons';
import { fadeUp } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { useScanStore } from '@/lib/scan/scan-store';

// Dynamic import — the tool itself (ssr:false because it uses camera/canvas).
const DocumentScannerApp = dynamic(
  () => import('@/components/scan/DocumentScannerClient'),
  { ssr: false, loading: () => (
    <div className="flex items-center justify-center py-24" aria-live="polite">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/15 border-t-primary" />
        <p className="mt-3 text-sm text-muted-foreground">Loading document scanner…</p>
      </div>
    </div>
  )},
);

// ─── Section Header (same pattern as Barcode Enhancer) ──────────────────────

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

// ─── JSON-LD Schemas (same pattern as Barcode Enhancer) ─────────────────────

function JsonLdSchemas() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How do I scan a document to PDF online?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a photo of your document or use your device camera directly in the browser. The scanner automatically detects the document edges, corrects the perspective, and enhances the page with Magic Color tone mapping. Add as many pages as you need and download a multi-page PDF. The entire process runs in your browser — nothing is uploaded to any server.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is this document scanner really free and private?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. The scanner is 100% free with no sign-up, no watermark, and no usage limits. Every scan is processed entirely in your browser using your device\u2019s own CPU — your documents never leave your device. You can verify this yourself: open your browser DevTools network tab while scanning and you will see zero outbound image requests.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does automatic edge detection work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scanner converts your photo to grayscale, applies a Gaussian blur, runs Sobel edge detection, finds the strongest connected contour using Otsu thresholding, and extracts the four document corners via a convex hull. If automatic detection does not find the right edges on a cluttered background, simply drag the four corner handles to the correct positions and the page is re-processed instantly.',
        },
      },
      {
        '@type': 'Question',
        name: 'My document was scanned sideways. Can I rotate it?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Use the Rotate buttons to turn the capture 90 degrees clockwise or counter-clockwise. Rotation re-runs the full pipeline (edge detection, perspective correction, and enhancement) on the rotated image, so the final page comes out perfectly straight.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is Magic Color enhancement?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Magic Color is a local tone-mapping enhancement built on CLAHE (Contrast Limited Adaptive Histogram Equalization). It splits the image into brightness and color channels, equalizes contrast locally across tiles, and boosts saturation — producing the bright, clean, white-paper look of a professional scan from a phone photo.',
        },
      },
      {
        '@type': 'Question',
        name: 'When should I use Black & White mode?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Black & White mode uses Sauvola adaptive binarization — the gold standard for document text. It computes a local threshold for every pixel region, making it ideal for receipts, printed text, and documents photographed in uneven lighting. Global thresholding fails on uneven light; Sauvola handles it.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I upload a multi-page PDF and enhance it?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Upload a PDF and every page is rendered in your browser, enhanced, and added to your document automatically. PDF pages are already rectangular, so edge detection is skipped and enhancement is applied directly. Choose Magic Color for color pages or Black & White for text pages.',
        },
      },
      {
        '@type': 'Question',
        name: 'What page sizes can I export?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Three options: Fit to Image keeps the native pixel size of the scan; A4 (210 × 297 mm) and US Letter (8.5 × 11 in) scale your page onto a print-standard sheet with margins and automatic portrait/landscape orientation matching. All options produce a valid multi-page PDF.',
        },
      },
      {
        '@type': 'Question',
        name: 'How many pages can I scan into one PDF?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'There is no hard limit on page count. Each page is processed individually and stored in your browser. For most documents, 1–50 pages is typical and processes in seconds. Reorder pages with the move buttons, delete unwanted pages, and apply your enhancement settings to all pages at once with the Apply to All button.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does the scanner work offline?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Once the page has loaded, the scanner works fully offline. All processing — edge detection, perspective correction, enhancement, and PDF assembly — runs on your device. No internet connection is required during scanning.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndless Document Scanner',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online document scanner that turns phone photos and PDF uploads into clean, straight, enhanced multi-page PDFs. Automatic edge detection, perspective correction, Magic Color and Black & White enhancement, shadow removal, page rotation, auto-crop, and A4/Letter page sizes. 100% browser-based processing with no server uploads. No sign-up required.',
    featureList: [
      'Scan with camera or upload images and PDFs',
      'Automatic document edge detection',
      'Draggable corner adjustment for manual control',
      'Perspective correction with sub-pixel bilinear warping',
      'Magic Color enhancement (CLAHE local tone mapping)',
      'Black & White mode (Sauvola adaptive binarization)',
      'Shadow removal, brightness, contrast, sharpen controls',
      'Auto-crop to content',
      'Rotate pages 90° clockwise and counter-clockwise',
      'Multi-page PDF assembly with page reorder and delete',
      'PDF page sizes: Fit to image, A4, US Letter',
      'Apply enhancement settings to all pages at once',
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
        name: 'Document Scanner',
        item: 'https://qrendless.pro/document-scanner/',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Document Scanner',
    description:
      'Scan documents to PDF in your browser. Auto edge detection, perspective correction, Magic Color enhancement. 100% private.',
    url: 'https://qrendless.pro/document-scanner/',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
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

// ─── Section 2: Demo Image Hero (same layout as BarcodeDemoImageHero) ────────

const SCANNER_DEMO_CONFIG = {
  badge: 'Free Document Scanner',
  title: 'Scan Anything into a Clean, Straight PDF',
  description:
    'Turn phone photos into professional-quality document scans. Automatic edge detection, perspective correction, Magic Color enhancement, and multi-page PDF assembly — all inside your browser. Your documents never leave your device.',
  imageSrc: '/demo-images/document-scanner-demo.png',
  imageAlt: 'Document scanner turning a paper document into a clean PDF file',
  title_meta: 'Document Scanner',
  features: [
    'Camera or upload — images and multi-page PDFs',
    'Automatic edge detection with draggable corner control',
    'Magic Color and Black & White enhancement',
    'Shadow removal, rotate, and auto-crop',
    'Multi-page PDF with A4 / Letter page sizes',
    '100% browser-based — zero uploads, no sign-up',
  ],
};

function ScannerDemoImageHero() {
  const config = SCANNER_DEMO_CONFIG;
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const descriptionId = 'demo-description-document-scanner';
  const sectionId = 'demo-preview-document-scanner';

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
          <div className="relative aspect-[7/4] w-full max-w-md mx-auto rounded-2xl overflow-hidden shadow-2xl border border-border/20 bg-background">
            <Image
              src={config.imageSrc}
              alt={config.imageAlt}
              title={config.title_meta}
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
        <meta itemProp="representativeOfPage" content="true" />
      </div>
    </SectionWrapper>
  );
}

// ─── Section 3: How It Works ─────────────────────────────────────────────────

const HOW_IT_WORKS = [
  {
    icon: Camera,
    step: '1',
    title: 'Capture or Upload',
    description: 'Use your device camera directly in the browser, or upload photos (JPG, PNG, HEIC) and PDF files. Multi-page PDFs are imported page by page automatically.',
  },
  {
    icon: ScanLine,
    step: '2',
    title: 'Auto Edge Detection',
    description: 'The scanner finds the document boundary automatically — Sobel edge detection, Otsu thresholding, and convex hull corner extraction. Drag the corner handles if you want manual control.',
  },
  {
    icon: Wand2,
    step: '3',
    title: 'Straighten & Enhance',
    description: 'Perspective correction squares up the page. Then choose Magic Color for a clean white-paper look, Black & White for crisp text, or Grayscale — with shadow removal, brightness, contrast, and sharpen controls.',
  },
  {
    icon: FileDown,
    step: '4',
    title: 'Build & Download PDF',
    description: 'Add pages, reorder or delete them, apply your enhancement settings to every page at once, and download a multi-page PDF in Fit-to-image, A4, or US Letter size.',
  },
];

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Four Steps to a Perfect Scan"
        description="From phone photo to print-ready PDF in under a minute. No account, no upload, no waiting."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {HOW_IT_WORKS.map((step, i) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.step}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              transition={{ delay: i * 0.08 }}
            >
              <Card className="h-full rounded-xl border bg-card shadow-sm">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" aria-hidden="true" />
                    </div>
                    <span className="text-3xl font-bold text-muted-foreground/20">{step.step}</span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 4: Scanner Features ─────────────────────────────────────────────

const SCANNER_FEATURES = [
  { icon: ScanLine, title: 'Automatic Edge Detection', description: 'Sobel + Otsu + convex-hull corner extraction finds the document boundary in your photo automatically.' },
  { icon: Crop, title: 'Draggable Corner Control', description: 'Auto-detection not perfect on a cluttered desk? Drag the four corner handles to the exact page edges and re-process instantly.' },
  { icon: Wand2, title: 'Magic Color Enhancement', description: 'CLAHE local tone mapping turns dull phone photos into bright, white-paper scans — the classic "scanned document" look.' },
  { icon: FileText, title: 'Black & White Mode', description: 'Sauvola adaptive binarization makes text razor-sharp for printing and archiving, even under uneven lighting.' },
  { icon: RotateCw, title: 'Rotate & Straighten', description: 'Scanned sideways? Rotate 90° either way — the full pipeline re-runs so the page comes out perfectly straight.' },
  { icon: Layers, title: 'Multi-Page Documents', description: 'Add unlimited pages, reorder them, delete mistakes, and apply your enhancement settings to every page at once.' },
  { icon: FileDown, title: 'A4 / Letter / Fit-to-Image', description: 'Export print-standard page sizes with automatic portrait/landscape matching, or keep the native scan dimensions.' },
  { icon: Shield, title: '100% Private by Design', description: 'Every pixel is processed on your device. Zero uploads, zero server processing, zero tracking — verifiable in DevTools.' },
];

function FeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-muted/30" id="scanner-features">
      <SectionHeader
        badge="Features"
        title="Everything a Document Scanner Should Do"
        description="A complete scan pipeline — capture, detect, straighten, enhance, assemble — running entirely in your browser."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {SCANNER_FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <motion.div
              key={f.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              transition={{ delay: i * 0.06 }}
            >
              <Card className="h-full rounded-xl border bg-card shadow-sm">
                <CardContent className="p-6 space-y-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 5: Download Formats ─────────────────────────────────────────────

const EXPORT_FORMATS = [
  { icon: FileDown, title: 'Multi-Page PDF', description: 'All scanned pages assembled into one PDF. Choose Fit-to-image, A4, or US Letter with automatic orientation matching.' },
  { icon: FileImage, title: 'Per-Page JPEG', description: 'Download any page as a high-quality JPEG image for use in other apps.' },
  { icon: Printer, title: 'Print-Ready Output', description: 'A4 and Letter modes add proper margins and center your scan on a standard sheet for direct printing.' },
];

function DownloadFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-background" id="download-formats">
      <SectionHeader
        badge="Export"
        title="Download Exactly What You Need"
        description="One multi-page PDF or individual page images — your choice."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
        {EXPORT_FORMATS.map((f, i) => {
          const Icon = f.icon;
          return (
            <motion.div
              key={f.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              transition={{ delay: i * 0.08 }}
            >
              <Card className="h-full rounded-xl border bg-card shadow-sm text-center">
                <CardContent className="p-6 space-y-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center mx-auto">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 6: Security ─────────────────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  const points = [
    { icon: Lock, title: 'Zero Data Uploads', description: 'Scans never leave your device. There is no server to upload to — the scanner has no upload endpoint at all.' },
    { icon: Cpu, title: 'On-Device Processing', description: 'Edge detection, perspective correction, and enhancement all run on your device CPU via Canvas and typed arrays.' },
    { icon: Globe, title: 'Works Offline', description: 'Once loaded, the scanner works without an internet connection. Perfect for sensitive documents anywhere.' },
    { icon: Shield, title: 'No Tracking', description: 'No cookies, no analytics on scan content, no third-party requests during processing. Your documents stay yours.' },
  ];
  return (
    <SectionWrapper className="bg-muted/30" id="security">
      <SectionHeader
        badge="Privacy & Security"
        title="Your Documents Never Leave Your Device"
        description="Unlike cloud scanners that upload your documents to remote servers, this scanner processes everything locally."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {points.map((p, i) => {
          const Icon = p.icon;
          return (
            <motion.div
              key={p.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              transition={{ delay: i * 0.06 }}
            >
              <Card className="h-full rounded-xl border bg-card shadow-sm">
                <CardContent className="p-6 flex gap-4">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-foreground">{p.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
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

// ─── Section 7: Use Cases ────────────────────────────────────────────────────

const USE_CASES = [
  { icon: FileText, title: 'Receipts & Invoices', description: 'Scan expense receipts with Black & White mode for crisp, archival-quality records.' },
  { icon: GraduationCap, title: 'Notes & Assignments', description: 'Digitize handwritten notes, lecture handouts, and homework — straightened and cleaned up.' },
  { icon: Factory, title: 'Business Documents', description: 'Contracts, forms, and ID documents — scan, enhance, and file as multi-page PDFs.' },
  { icon: ShoppingCart, title: 'Books & Articles', description: 'Scan book pages and magazine articles with Magic Color for a clean reading copy.' },
];

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-background" id="use-cases">
      <SectionHeader
        badge="Use Cases"
        title="One Scanner, Every Document"
        description="From expense receipts to business contracts — if you can photograph it, you can scan it."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {USE_CASES.map((u, i) => {
          const Icon = u.icon;
          return (
            <motion.div
              key={u.title}
              variants={fadeUp}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              transition={{ delay: i * 0.06 }}
            >
              <Card className="h-full rounded-xl border bg-card shadow-sm">
                <CardContent className="p-6 space-y-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{u.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{u.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 8: Problems Solved ──────────────────────────────────────────────

const PROBLEMS = [
  { problem: 'Phone photos look dull and gray', solution: 'Magic Color tone mapping produces the bright, white-paper look of a real scanner.' },
  { problem: 'Document is at an angle in the photo', solution: 'Automatic perspective correction squares the page using detected corners.' },
  { problem: 'Edges detected wrong on a messy desk', solution: 'Drag the corner handles manually and the page re-processes instantly.' },
  { problem: 'Text is washed out by uneven lighting', solution: 'Sauvola adaptive binarization computes a local threshold for every region.' },
  { problem: 'Shadows across the page', solution: 'Illumination-ratio shadow removal evens out lighting while preserving text detail.' },
  { problem: 'Scanned the page sideways', solution: 'Rotate 90° in either direction — the pipeline re-runs and re-straightens.' },
];

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="From Messy Photo to Clean Scan"
        description="Every common phone-photo problem, fixed automatically — with manual controls for full control."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {PROBLEMS.map((p, i) => (
          <motion.div
            key={p.problem}
            variants={fadeUp}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="h-full rounded-xl border bg-card shadow-sm">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-2.5">
                  <XCircle className="h-4 w-4 text-red-500/80 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">{p.problem}</p>
                </div>
                <div className="flex items-start gap-2.5 pl-6">
                  <CheckCircle2 className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground leading-relaxed">{p.solution}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 9: Free Features ────────────────────────────────────────────────

const FREE_FEATURES = [
  'No sign-up or account required',
  'No watermarks on any page',
  'Unlimited scans and pages',
  'No page count limits',
  'Works on desktop and mobile',
  'Camera and file upload',
  'Multi-page PDF export',
  'A4 and Letter page sizes',
  'Runs fully offline after load',
];

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Feature, Completely Free"
        description="No freemium tiers, no locked features, no watermarks. Everything works for everyone, forever."
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3"
      >
        {FREE_FEATURES.map((f) => (
          <div key={f} className="flex items-start gap-2.5 text-sm text-foreground">
            <CheckCircle2 className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-relaxed">{f}</span>
          </div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 10: FAQ ─────────────────────────────────────────────────────────

const FAQS = [
  { q: 'How do I scan a document to PDF online?', a: 'Upload a photo of your document or use your device camera directly in the browser. The scanner automatically detects the document edges, corrects the perspective, and enhances the page with Magic Color tone mapping. Add as many pages as you need and download a multi-page PDF. The entire process runs in your browser — nothing is uploaded to any server.' },
  { q: 'Is this document scanner really free and private?', a: 'Yes. The scanner is 100% free with no sign-up, no watermark, and no usage limits. Every scan is processed entirely in your browser using your device\u2019s own CPU — your documents never leave your device. You can verify this yourself: open your browser DevTools network tab while scanning and you will see zero outbound image requests.' },
  { q: 'How does automatic edge detection work?', a: 'The scanner converts your photo to grayscale, applies a Gaussian blur, runs Sobel edge detection, finds the strongest connected contour using Otsu thresholding, and extracts the four document corners via a convex hull. If automatic detection does not find the right edges on a cluttered background, simply drag the four corner handles to the correct positions and the page is re-processed instantly.' },
  { q: 'My document was scanned sideways. Can I rotate it?', a: 'Yes. Use the Rotate buttons to turn the capture 90 degrees clockwise or counter-clockwise. Rotation re-runs the full pipeline (edge detection, perspective correction, and enhancement) on the rotated image, so the final page comes out perfectly straight.' },
  { q: 'What is Magic Color enhancement?', a: 'Magic Color is a local tone-mapping enhancement built on CLAHE (Contrast Limited Adaptive Histogram Equalization). It splits the image into brightness and color channels, equalizes contrast locally across tiles, and boosts saturation — producing the bright, clean, white-paper look of a professional scan from a phone photo.' },
  { q: 'When should I use Black & White mode?', a: 'Black & White mode uses Sauvola adaptive binarization — the gold standard for document text. It computes a local threshold for every pixel region, making it ideal for receipts, printed text, and documents photographed in uneven lighting. Global thresholding fails on uneven light; Sauvola handles it.' },
  { q: 'Can I upload a multi-page PDF and enhance it?', a: 'Yes. Upload a PDF and every page is rendered in your browser, enhanced, and added to your document automatically. PDF pages are already rectangular, so edge detection is skipped and enhancement is applied directly. Choose Magic Color for color pages or Black & White for text pages.' },
  { q: 'What page sizes can I export?', a: 'Three options: Fit to Image keeps the native pixel size of the scan; A4 (210 × 297 mm) and US Letter (8.5 × 11 in) scale your page onto a print-standard sheet with margins and automatic portrait/landscape orientation matching. All options produce a valid multi-page PDF.' },
  { q: 'How many pages can I scan into one PDF?', a: 'There is no hard limit on page count. Each page is processed individually and stored in your browser. For most documents, 1–50 pages is typical and processes in seconds. Reorder pages with the move buttons, delete unwanted pages, and apply your enhancement settings to all pages at once with the Apply to All button.' },
  { q: 'Does the scanner work offline?', a: 'Yes. Once the page has loaded, the scanner works fully offline. All processing — edge detection, perspective correction, enhancement, and PDF assembly — runs on your device. No internet connection is required during scanning.' },
];

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about this free document scanner."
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
          {FAQS.map((faq, idx) => (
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

// ─── Section 11: Related Tools (manual — real routes on this site) ───────────

const RELATED_TOOLS = [
  { href: '/image-to-pdf/', title: 'Image to PDF', description: 'Convert images into a PDF without scanning.' },
  { href: '/pdf-merger/', title: 'PDF Merger', description: 'Combine multiple PDF files into one document.' },
  { href: '/pdf-splitter/', title: 'PDF Splitter', description: 'Split a PDF into separate pages or ranges.' },
  { href: '/image-to-bw/', title: 'Image to B&W', description: 'Convert any image to clean black and white.' },
];

function RelatedToolsSection() {
  const vp = useInViewViewport({ once: true, margin: '-60px' });
  return (
    <SectionWrapper className="bg-muted/30" id="related-tools">
      <SectionHeader
        badge="Related Tools"
        title="More Free PDF & Image Tools"
        description="Everything runs in your browser — the same privacy promise across the whole toolbox."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {RELATED_TOOLS.map((t, i) => (
          <motion.div
            key={t.href}
            variants={fadeUp}
            initial="visible"
            whileInView="visible"
            viewport={vp}
            transition={{ delay: i * 0.06 }}
          >
            <Link
              href={t.href}
              className="block h-full rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CardContent className="p-6 space-y-2">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-1.5">
                  {t.title}
                  <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t.description}</p>
              </CardContent>
            </Link>
          </motion.div>
        ))}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 12: Final CTA (same pattern as Barcode Enhancer) ────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: FileText, text: 'Multi-Page PDF' },
    { icon: Layers, text: 'Unlimited Pages' },
    { icon: ScanLine, text: 'Auto Edge Detection' },
    { icon: Shield, text: '100% Browser-Based' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Scan Now
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Scan Your First Document?
          </h2>
          <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Capture with your camera or upload a photo — get a clean, straight, enhanced multi-page PDF in seconds. A4 and Letter page sizes, unlimited pages, auto edge detection. All free, forever. No sign-up required.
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
          QREndless · 100% Browser-Based Scanning · No Server Processing · Your Documents Never Leave Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DocumentScannerLandingPage() {
  const working = useScanStore((s) => s.working);
  const isInitialState = !working;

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
        <DocumentScannerApp />
      </div>
      {isInitialState && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero heading ─── Rendered as <h2> because the page's
              primary <h1> is server-rendered by the route (sr-only). Keeping
              this as h2 avoids a double-h1. */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-foreground mb-3">
                Document Scanner
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Free online document scanner. Scan with your camera or upload photos and PDFs — auto edge detection, perspective correction, Magic Color enhancement, multi-page PDF. 100% browser-based, no sign-up.
              </p>
            </div>
          </section>
          <ScannerDemoImageHero />
          <HowItWorksSection />
          <FeaturesSection />
          <DownloadFormatsSection />
          <SecuritySection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection />
          <FinalCTASection />
        </div>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
