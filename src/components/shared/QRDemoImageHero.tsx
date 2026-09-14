'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2 } from 'lucide-react';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { fadeUp } from '@/lib/animation-variants';
import Image from 'next/image';

// ─── Tool Demo Config Registry ───────────────────────────────────────────────

interface QRDemoConfig {
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  badge: string;
  features: string[];
}

const DEMO_CONFIGS: Record<string, QRDemoConfig> = {
  single: {
    imageSrc: '/demo-images/generator-demo.png',
    imageAlt: 'Free QR Code Generator online tool illustration showing how to create QR codes for URLs, WiFi, vCard, UPI payments, email, phone, SMS, and 1,421+ types with real-time preview, smart form validation, custom colors, logo overlay, 7 export formats PNG SVG PDF JPG WebP EPS Transparent PNG, and download all as ZIP — 100% free, no sign-up, no watermark, browser-based by QREndlessPro',
    title: 'Generate Any QR Code Instantly',
    description: 'Create QR codes for 1,421+ types with real-time preview, smart forms, and 7 export formats — all 100% free and browser-based.',
    badge: 'Live Preview',
    features: [
      '1,421+ QR code types across 38 categories',
      'Real-time QR preview as you type',
      'Smart forms with auto-validation',
      '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      'Custom colors, logo overlay, ECC protection',
      'Download all formats as ZIP in one click',
    ],
  },
  bulk: {
    imageSrc: '/demo-images/bulk-demo.png',
    imageAlt: 'Free Bulk QR Code Generator online tool illustration showing how to create up to 5,000 QR codes at once from CSV import, Power Paste from spreadsheets, UTM Sequencer for marketing, Grid PDF layouts 3x3 4x4 5x5 for printing, ZIP archive export PNG SVG JPG WebP, smart filename templates, repeat for duplicates, error report CSV — 100% free, no watermark, browser-based by QREndlessPro',
    title: 'Generate Thousands of QR Codes at Once',
    description: 'Import CSV data, Power Paste from spreadsheets, or use the UTM Sequencer. Export up to 5,000 QR codes as ZIP or print-ready Grid PDF.',
    badge: 'Batch Processing',
    features: [
      'Up to 5,000 QR codes in one batch',
      'CSV import with auto column mapping',
      'Power Paste from spreadsheets',
      'UTM Sequencer for marketing campaigns',
      'Grid PDF: 3×3, 4×4, 5×5 badge layouts',
      'ZIP archive with PNG, SVG, JPG, WebP',
    ],
  },
  customize: {
    imageSrc: '/demo-images/customize-demo.png',
    imageAlt: 'Free QR Code Customizer online tool illustration showing how to customize QR codes with brand colors, logo overlay, 61 dot styles, 46 finder eye patterns, 25 premium SVG frame templates, gradient fills linear radial conic, 35+ fonts, Smart Palette from Logo, Scannability Score 0-100%, Environment Simulator, brand style templates, 7 export formats — 100% free, no sign-up, browser-based by QREndlessPro',
    title: 'Design QR Codes That Match Your Brand',
    description: 'Customize every visual detail: 61 dot styles, 46 finder patterns, 25 frame templates, gradient colors, logo overlay, and brand templates.',
    badge: 'Full Styling',
    features: [
      '61 dot styles — shape every pixel',
      '46 finder/eye styles — frame the corners',
      '25 premium SVG frame templates',
      'Gradient support (linear, radial, conic)',
      'Logo upload with Smart ECC H protection',
      'Scannability Score (0–100%) with live preview',
    ],
  },
  scanner: {
    imageSrc: '/demo-images/scanner-demo.png',
    imageAlt: 'Free QR Code Scanner and Barcode Reader online tool illustration showing how to scan QR codes from image upload drag and drop, live camera scanning at 30fps with bounding box overlays, bulk scanning up to 100 images, triple-engine decoding BarcodeDetector ZXing WASM jsQR, 13+ barcode formats QR Data Matrix Aztec EAN-13 UPC-A Code 128, torch toggle, CSV JSON export — 100% free, no sign-up, browser-based by QREndlessPro',
    title: 'Scan Any QR Code or Barcode Instantly',
    description: 'Upload images, use live camera scanning, or bulk scan up to 100 images. Triple-engine decoding reads 13+ barcode formats.',
    badge: 'Triple Engine',
    features: [
      'Upload scanning — drag & drop or file select',
      'Camera scanning — live at up to 30fps',
      'Bulk scanning — up to 100 images at once',
      '13+ barcode formats auto-detected',
      'Live bounding box overlays on detected codes',
      'CSV / JSON export with UTF-8 BOM for Excel',
    ],
  },
  decoder: {
    imageSrc: '/demo-images/decoder-demo.png',
    imageAlt: 'Free QR Code Decoder and Barcode to Code Converter online tool illustration showing how to decode any QR code or barcode to text, URLs, WiFi credentials, vCard contacts, email, phone, SMS, and convert decoded content to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw text with deep vCard WiFi URL parsing, WASM-powered ZXing engine, 14 barcode types, security sanitization — 100% free, no sign-up, browser-based by QREndlessPro',
    title: 'Decode QR Codes into 9 Code Formats',
    description: 'Upload any barcode image and decode it instantly. Convert decoded content to JSON, Python, JavaScript, SVG, HTML, and 6 more formats.',
    badge: '9 Code Formats',
    features: [
      'Decode QR codes, Data Matrix, Aztec, EAN-13, and 14 formats',
      'Convert decoded content to 9 code formats',
      'Deep vCard, WiFi, and URL parsing',
      'WASM-powered ZXing decoding engine',
      'Auto content type detection (URL, email, phone, WiFi)',
      '100% browser-based — data never leaves your device',
    ],
  },
  converter: {
    imageSrc: '/demo-images/enhancer-demo.png',
    imageAlt: 'Free QR Code Enhancer and Upscaler online tool illustration showing before and after comparison of fixing blurry QR codes, sharpening to pure black and white pixels, upscaling to 4K 3840px resolution, repairing damaged codes with ECC Level H 30% recovery, quiet zone injection, logo removal, 7 download formats PNG SVG PDF JPG WebP EPS Transparent PNG, bulk ZIP export up to 500 codes — 100% free, no sign-up, browser-based by QREndlessPro',
    title: 'Fix, Enhance, and Upscale Any QR Code',
    description: 'Sharpen blurry codes, upscale to 4K, repair with ECC H, or apply all three at once. 7 download formats and bulk ZIP export.',
    badge: '4K Upscale',
    features: [
      'Sharpen — forces pure black/white, strips JPEG artifacts',
      'Upscale — 2x to 8x resolution boost for printing',
      'Repair — ECC Level H (30% damage recovery)',
      'All — full enhancement in one click',
      '7 download formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      'Bulk ZIP export — up to 500 QR codes in one batch',
    ],
  },
  expiry: {
    imageSrc: '/demo-images/expiry-demo.png',
    imageAlt: 'Free QR Code Expiry Checker online tool illustration showing how to upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire), detecting 10+ QR types WiFi vCard URL SMS geo crypto event, automatic PII masking for phone email passwords, URL reachability check, side-by-side static vs dynamic comparison table, 100% browser-based decoding with jsQR, zero server uploads, privacy shield and lock icons, works offline — 100% free, no sign-up, browser-based by QREndlessPro',
    title: 'Is Your QR Code Static or Dynamic?',
    description: 'Upload any QR code image and instantly see if it will last forever (static) or may expire (dynamic). 10+ QR types detected, URL reachability checked, PII auto-masked.',
    badge: 'Static vs Dynamic',
    features: [
      'Instant static vs dynamic detection',
      '10+ QR types: WiFi, vCard, URL, SMS, geo, crypto, event',
      'Live URL reachability check',
      'Automatic PII masking — phone, email, passwords',
      '5 image formats: PNG, JPG, WebP, SVG, PDF',
      '100% browser-based — zero server uploads',
    ],
  },
  home: {
    imageSrc: '/demo-images/home-demo.png',
    imageAlt: 'Free QR Code Generator online platform by QREndlessPro — create QR codes for 1,421+ types including URL, WiFi, vCard, UPI payment, email, phone, SMS, geo location across 38 categories, customize with brand colors, logo overlay, 61 dot styles, 46 finder patterns, 25 frame templates, scan from camera and images, decode to 9 code formats JSON Python JavaScript SVG HTML, enhance and upscale to 4K, bulk generate up to 5,000 QR codes, 7 export formats PNG SVG PDF JPG WebP EPS Transparent PNG, 100% free, no sign-up, no watermark, no data collection, browser-based privacy-first tool',
    title: 'The Free QR Code Platform for Everything',
    description: '7 powerful tools — Generate, Bulk, Customize, Scan, Decode, Enhance, Expiry Check — all 100% free, browser-based, and privacy-first. No sign-up, no watermarks, no limits.',
    badge: 'All-in-One',
    features: [
      '1,421+ QR code types across 38 categories',
      '7 free tools: Generator, Bulk, Customize, Scanner, Decoder, Enhancer, Expiry Checker',
      'Premium customization: 61 dot styles, 46 finder patterns, 25 frames',
      '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      '100% browser-based — your data never leaves your device',
      'No sign-up, no watermarks, no usage limits — free forever',
    ],
  },
};

// ─── Hero Demo Section ───────────────────────────────────────────────────────

interface QRDemoImageHeroProps {
  /** The AppMode key — maps to DEMO_CONFIGS */
  currentMode: string;
}

export function QRDemoImageHero({ currentMode }: QRDemoImageHeroProps) {
  const config = DEMO_CONFIGS[currentMode];
  const vp = useInViewViewport({ once: true, margin: '-40px' });

  if (!config) return null;

  // Generate a unique ID for aria-describedby linking
  const descriptionId = `demo-description-${currentMode}`;
  const sectionId = `demo-preview-${currentMode}`;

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
        {/* ── Demo Image (semantic <figure>) ── */}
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
              className="object-cover object-top"
              priority={currentMode === 'home'}
              itemProp="contentUrl"
            />
            {/* Decorative gradient overlay — hidden from assistive tech */}
            <div
              className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-muted/30 to-transparent"
              aria-hidden="true"
            />
          </div>
          {/* Semantic caption — hidden visually, visible to screen readers */}
          <figcaption className="sr-only">
            {config.imageAlt}
          </figcaption>
        </motion.figure>

        {/* ── Feature Highlights ── */}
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

        {/* ── Schema.org microdata (hidden metadata) ── */}
        <meta itemProp="url" content={`https://qrendless.pro${config.imageSrc}`} />
        <meta itemProp="width" content="864" />
        <meta itemProp="height" content="1152" />
        <meta itemProp="encodingFormat" content="image/png" />
        <meta itemProp="representativeOfPage" content="true" />
      </div>
    </SectionWrapper>
  );
}

export default QRDemoImageHero;
