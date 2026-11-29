/**
 * CategoryMarketingSections — Professional split-layout marketing sections
 * for Barcode, Calculators, Image Tools, PDF Tools, and Generators.
 *
 * Design: Alternating split layout (image one side, info other side)
 * Style: Matches iLovePDF/Smallpdf — clean, professional, not AI-generated
 *
 * Inserted between SECTION 4 (Categories) and SECTION 5 (Popular QR Types)
 * in PremiumHomePage. The QR hero section is NOT touched.
 */

import { ArrowRight, Check, Barcode, Calculator, Maximize, FileText, KeyRound } from '@/components/shared/sprite-icons';

interface CategorySection {
  badge: string;
  title: string;
  description: string;
  features: string[];
  ctaText: string;
  ctaLink: string;
  image?: string;
  icon: typeof Barcode;
  tools: { name: string; link: string }[];
}

const SECTIONS: CategorySection[] = [
  {
    badge: 'Barcode Tools',
    title: '100+ Barcode Types — Retail, Shipping, 2D & More',
    description: 'Generate EAN-13, UPC-A, Code 128, GS1-128, Data Matrix, PDF417, Aztec, and 90+ more barcode types. All generated in your browser — no server, no signup, no watermark. Download as PNG, SVG, or GIF.',
    features: ['100+ barcode symbologies', 'PNG, SVG, GIF export', 'GS1 composite barcodes', '100% browser-based'],
    ctaText: 'Open Barcode Generator',
    ctaLink: '/barcode-generator/',
    image: '/images/barcode-tools/barcode-generator.webp',
    icon: Barcode,
    tools: [
      { name: 'Barcode Generator', link: '/barcode-generator/' },
      { name: 'Barcode Scanner', link: '/barcode-scanner/' },
      { name: 'Bulk Barcode', link: '/bulk-barcode/' },
      { name: 'Barcode Labels', link: '/barcode-labels/' },
    ],
  },
  {
    badge: 'Calculators',
    title: '28 Free Online Calculators',
    description: 'Basic, scientific, mortgage, BMI, loan, compound interest, tip, GPA, age, unit converter, and 18 more. Pure JavaScript math — no eval, no server, instant results with full keyboard support.',
    features: ['28 calculator types', 'Pure JS math (no eval)', 'Keyboard support', 'Live results'],
    ctaText: 'Browse Calculators',
    ctaLink: '/basic-calculator/',
    icon: Calculator,
    tools: [
      { name: 'Basic Calculator', link: '/basic-calculator/' },
      { name: 'Scientific Calculator', link: '/scientific-calculator/' },
      { name: 'Mortgage Calculator', link: '/mortgage-calculator/' },
      { name: 'BMI Calculator', link: '/bmi-calculator/' },
    ],
  },
  {
    badge: 'Image Tools',
    title: '18 Image Tools — Resize, Crop, Convert & More',
    description: 'Resize by pixels/cm/mm, crop with 12 platform presets, rotate, flip, compress, convert between 6 formats, remove EXIF, upscale, add watermark, and more. All processing happens locally — your images never leave your device.',
    features: ['18 image tools', '6 output formats (PNG, JPG, WebP, PDF, BMP)', '12 platform presets', 'EXIF removal & viewing'],
    ctaText: 'Browse Image Tools',
    ctaLink: '/image-resizer/',
    icon: Maximize,
    tools: [
      { name: 'Image Resizer', link: '/image-resizer/' },
      { name: 'Image Cropper', link: '/image-cropper/' },
      { name: 'Image to PDF', link: '/image-to-pdf/' },
      { name: 'Image Upscaler', link: '/image-upscaler/' },
      { name: 'Book Cover & Label Designer', link: '/book-cover-designer/' },
      { name: 'Label & Cover Designer', link: '/label-cover-designer/' },
    ],
  },
  {
    badge: 'PDF Tools',
    title: '45 PDF Tools — Merge, Split, Compress & More',
    description: 'Merge multiple PDFs, split by pages, compress file size, rotate, crop, watermark, password-protect, unlock, add page numbers, redact text, extract pages, and 34 more tools. Powered by pdf-lib — 100% browser-based, no upload, no signup.',
    features: ['45 PDF tools', 'pdf-lib powered', 'No upload — all local', 'Password protect & unlock'],
    ctaText: 'Browse PDF Tools',
    ctaLink: '/pdf/',
    image: '/images/pdf-home/hero-illustration.png',
    icon: FileText,
    tools: [
      { name: 'PDF Merger', link: '/pdf-merger/' },
      { name: 'PDF Compressor', link: '/pdf-compressor/' },
      { name: 'PDF Splitter', link: '/pdf-splitter/' },
      { name: 'PDF Watermark', link: '/pdf-watermark/' },
    ],
  },
  {
    badge: 'Generators',
    title: '15+ Free Online Generators',
    description: 'Generate strong passwords with Web Crypto API, UUID v4/v1/v7, lorem ipsum, color palettes, CSS gradients, box shadows, hash values (MD5/SHA-256), Base64, URL-encoded strings, slugs, dummy data, robots.txt, meta tags, and more.',
    features: ['15+ generator tools', 'Web Crypto API for passwords', 'UUID v4/v1/v7', 'No signup required'],
    ctaText: 'Browse Generators',
    ctaLink: '/password-generator/',
    icon: KeyRound,
    tools: [
      { name: 'Password Generator', link: '/password-generator/' },
      { name: 'UUID Generator', link: '/uuid-generator/' },
      { name: 'Color Palette Generator', link: '/color-palette-generator/' },
      { name: 'Hash Generator', link: '/hash-generator/' },
    ],
  },
];

export default function CategoryMarketingSections() {
  return (
    <>
      {SECTIONS.map((section, index) => {
        const isReversed = index % 2 === 1; // Alternate: even = image left, odd = image right
        const Icon = section.icon;
        const hasImage = !!section.image;

        return (
          <section
            key={section.badge}
            data-scroll-section
            className={`relative ${index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}`}
          >
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14 lg:py-16">
              <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">

                {/* ── Info side ── */}
                <div className={isReversed ? 'lg:order-2' : ''}>
                  {/* Badge */}
                  <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 mb-3 bg-primary/10 border border-primary/20">
                    <Icon className="h-3 w-3 text-primary" />
                    <span className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider">{section.badge}</span>
                  </div>

                  {/* Title */}
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-[-0.03em] text-foreground leading-tight mb-3">
                    {section.title}
                  </h2>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-5 max-w-lg">
                    {section.description}
                  </p>

                  {/* Features */}
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
                    {section.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2">
                        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 shrink-0">
                          <Check className="h-2.5 w-2.5 text-primary" />
                        </div>
                        <span className="text-xs sm:text-sm text-foreground font-medium">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Tool links */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {section.tools.map((tool) => (
                      <a
                        key={tool.name}
                        href={tool.link}
                        className="inline-flex items-center min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-md bg-muted/40 hover:bg-primary/10 hover:text-primary text-[10px] sm:text-xs font-medium text-foreground transition-colors no-underline"
                      >
                        {tool.name}
                      </a>
                    ))}
                  </div>

                  {/* CTA */}
                  <a
                    href={section.ctaLink}
                    className="inline-flex items-center min-h-[44px] sm:min-h-0 gap-1.5 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform no-underline shadow-sm"
                  >
                    {section.ctaText}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* ── Visual side ── */}
                <div className={isReversed ? 'lg:order-1' : ''}>
                  {hasImage ? (
                    <div className="relative rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/10">
                      <img
                        src={section.image}
                        alt={`${section.badge} — ${section.title}`}
                        width={600}
                        height={400}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  ) : (
                    /* Icon grid for categories without images */
                    <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl border border-border/40 bg-muted/10">
                      {section.tools.map((tool, i) => (
                        <a
                          key={tool.name}
                          href={tool.link}
                          className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-background border border-border/30 hover:border-primary/30 hover:bg-primary/5 transition-all no-underline text-center"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Icon className="h-5 w-5 text-primary" />
                          </div>
                          <span className="text-xs font-medium text-foreground">{tool.name}</span>
                        </a>
                      ))}
                      <div className="col-span-2 text-center py-2">
                        <span className="text-[10px] text-muted-foreground">+ more tools</span>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
