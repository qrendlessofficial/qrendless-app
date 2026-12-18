#!/usr/bin/env python3
"""
Build src/components/barcode/EnhancerLandingPage.tsx from
src/components/qr/EnhancerLandingPage.tsx.

Same-to-same landing copy. Changes:
  - engine/store imports → barcode variants
  - QRDemoImageHero → local BarcodeDemoImageHero (same markup, barcode content,
    dedicated barcode demo image)
  - RelatedToolsSection (QR tools) → RelatedBarcodeTools
  - all user-facing text QR→Barcode (brand + jsQR protected)
  - schema URLs → /barcode-enhancer/
"""
import re

SRC = 'src/components/qr/EnhancerLandingPage.tsx'
OUT = 'src/components/barcode/EnhancerLandingPage.tsx'

with open(SRC, 'r', encoding='utf-8') as f:
    code = f.read()

def rep(old, new, n=1):
    global code
    c = code.count(old)
    assert c == n, f'anchor found {c}x (expected {n}): {old[:90]!r}'
    code = code.replace(old, new)

# ─── 1. Engine + store imports ───────────────────────────────────────────────
rep("const QualityConverterApp = dynamic(() => import('@/components/qr/QualityConverterApp').then(m => ({ default: m.QualityConverterApp })), { ssr: true });",
    "const QualityConverterApp = dynamic(() => import('@/components/barcode/QualityConverterApp').then(m => ({ default: m.QualityConverterApp })), { ssr: true });")
rep("import { useConverterStore } from '@/lib/converter-store';",
    "import { useConverterStore } from '@/lib/barcode-converter-store';")
rep("import { motion } from 'framer-motion';",
    "import Image from 'next/image';\nimport { motion } from 'framer-motion';")
rep("import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';\nimport { QRDemoImageHero } from '@/components/shared/QRDemoImageHero';",
    "import RelatedBarcodeTools from '@/components/shared/RelatedBarcodeTools';")

# ─── 2. Local BarcodeDemoImageHero (same markup as QRDemoImageHero) ──────────
hero_component = '''
// ─── Barcode Demo Image Hero (same layout as QRDemoImageHero, barcode content) ─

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

// ─── Section 1: How It Works ─────────────────────────────────────────────────'''
rep('// ─── Section 1: How It Works ─────────────────────────────────────────────────', hero_component)

# usage swap
rep('<QRDemoImageHero currentMode="converter" />', '<BarcodeDemoImageHero />')

# ─── 3. Related tools swap ───────────────────────────────────────────────────
rep('<RelatedToolsSection currentMode="converter" />', '<RelatedBarcodeTools currentHref="/barcode-enhancer/" />')

# ─── 4. Global text: QR → Barcode (brand + engine names protected) ──────────
code = code.replace('using jsQR with dual inversion scanning', 'using ZXing multi-symbology detection')
code = code.replace('QREndless', '@@BRAND@@')
code = code.replace('jsQR', 'ZXing')
code = code.replace('QR codes', 'barcodes')
code = code.replace('QR code', 'barcode')
code = code.replace('QR Code', 'Barcode')
code = code.replace('QRs', 'Barcodes')
code = code.replace('QR', 'Barcode')
code = code.replace('@@BRAND@@', 'QREndless')

# ─── 5. Canonical URLs ───────────────────────────────────────────────────────
code = code.replace('https://qrendless.pro/qr-enhancer/', 'https://qrendless.pro/barcode-enhancer/')

# ─── 6. Post-fix oddities from global replace ────────────────────────────────
code = code.replace('BarcodeBarcode', 'Barcode')  # safety net
code = code.replace("'Barcode '@@BRAND@@", "'QREndless")  # safety net

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(code)

print('OK — wrote', OUT, len(code.splitlines()), 'lines')
