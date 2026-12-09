/**
 * CategoryMarketingSections — Professional split-layout marketing sections
 * for Barcode, Calculators, Image Tools, PDF Tools, and Generators.
 *
 * Design: Alternating split layout (image one side, info other side)
 * Style: Matches iLovePDF/Smallpdf — clean, professional, not AI-generated
 *
 * v2 (user request): Removed the oversized centered icon boxes — they read as
 * "AI template". Every tool is now a compact horizontal card (small icon tile
 * left + name right), exactly like the reference layout the owner approved.
 * Copy rewritten with benefit-first hooks while keeping the SEO keywords.
 * Tool links are real routes only. QR hero section is NOT touched.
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
  moreLabel: string;
}

const SECTIONS: CategorySection[] = [
  {
    badge: 'Barcode Tools',
    title: '100+ Barcode Types — Print-Ready in Seconds',
    description: 'Skip the label software. Pick EAN-13, UPC-A, Code 128, GS1-128, Data Matrix, PDF417, Aztec, or 90+ more symbologies, type your data, and download a crisp PNG, SVG, or GIF instantly. Every barcode is generated right in your browser — no server, no signup, no watermark.',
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
      { name: 'Barcode Verifier', link: '/barcode-verifier/' },
      { name: 'Barcode Lookup', link: '/barcode-lookup/' },
      { name: 'Barcode Embed Widget', link: '/barcode-embed/' },
      { name: 'Check Digit Calculator', link: '/check-digit-calculator/' },
    ],
    moreLabel: '+ more barcode tools',
  },
  {
    badge: 'Calculators',
    title: '28 Free Calculators — Answers as You Type',
    description: 'Mortgage payments, loan cost, BMI, tip split, GPA, age, percentages, compound interest — get the number you need the moment you type it. Real-time results, full keyboard support, pure JavaScript math. Nothing is sent anywhere; your numbers stay on your device.',
    features: ['28 calculator types', 'Pure JS math (no eval)', 'Keyboard support', 'Live results'],
    ctaText: 'Browse Calculators',
    ctaLink: '/basic-calculator/',
    icon: Calculator,
    tools: [
      { name: 'Basic Calculator', link: '/basic-calculator/' },
      { name: 'Scientific Calculator', link: '/scientific-calculator/' },
      { name: 'Mortgage Calculator', link: '/mortgage-calculator/' },
      { name: 'BMI Calculator', link: '/bmi-calculator/' },
      { name: 'Loan Calculator', link: '/loan-calculator/' },
      { name: 'Percentage Calculator', link: '/percentage-calculator/' },
      { name: 'Compound Interest', link: '/compound-interest-calculator/' },
      { name: 'Age Calculator', link: '/age-calculator/' },
    ],
    moreLabel: '+ 20 more calculators',
  },
  {
    badge: 'Image Tools',
    title: '18 Image Tools — Resize, Crop, Convert & More',
    description: 'Resize by pixels, cm or mm, crop with 12 social-platform presets, rotate, flip, compress, convert between 6 formats, strip EXIF, upscale, and watermark — all without uploading a single byte. Your images are processed on your device and never leave it.',
    features: ['18 image tools', '6 output formats (PNG, JPG, WebP, PDF, BMP)', '12 platform presets', 'EXIF removal & viewing'],
    ctaText: 'Browse Image Tools',
    ctaLink: '/image-resizer/',
    icon: Maximize,
    tools: [
      { name: 'Image Resizer', link: '/image-resizer/' },
      { name: 'Image Cropper', link: '/image-cropper/' },
      { name: 'Image to PDF', link: '/image-to-pdf/' },
      { name: 'Image Upscaler', link: '/image-upscaler/' },
      { name: 'Image Rotator', link: '/image-rotator/' },
      { name: 'Bulk Image Resizer', link: '/bulk-image-resizer/' },
      { name: 'Image Watermark', link: '/image-watermark/' },
      { name: 'EXIF Remover', link: '/image-exif-remover/' },
    ],
    moreLabel: '+ 10 more image tools',
  },
  {
    badge: 'PDF Tools',
    title: '45 PDF Tools — Merge, Split, Compress & More',
    description: 'Merge PDFs, split out pages, shrink file size, rotate, crop, watermark, password-protect, unlock, add page numbers, redact, extract — 45 tools that work on files up to hundreds of pages. Powered by pdf-lib, fully in your browser: no upload, no signup.',
    features: ['45 PDF tools', 'pdf-lib powered', 'No upload — all local', 'Password protect & unlock'],
    ctaText: 'Browse PDF Tools',
    ctaLink: '/pdf/',
    image: '/images/pdf-home/hero-illustration.png',
    icon: FileText,
    tools: [
      { name: 'PDF Merger', link: '/pdf-merger/' },
      { name: 'PDF Compressor', link: '/pdf-compressor/' },
      { name: 'PDF Splitter', link: '/pdf-splitter/' },
      { name: 'PDF to JPG', link: '/pdf-to-jpg/' },
      { name: 'JPG to PDF', link: '/jpg-to-pdf/' },
      { name: 'PDF Watermark', link: '/pdf-watermark/' },
      { name: 'PDF Page Numbers', link: '/pdf-page-numbers/' },
      { name: 'PDF Protect', link: '/pdf-protect/' },
    ],
    moreLabel: '+ 37 more PDF tools',
  },
  {
    badge: 'Generators',
    title: '15+ Generators — Passwords, UUIDs, Colors & More',
    description: 'Unbreakable passwords from the Web Crypto API, UUID v4/v1/v7, lorem ipsum, color palettes, CSS gradients, box shadows, MD5/SHA-256 hashes, Base64, slugs, dummy data, robots.txt and meta tags. One click, instant copy — the fastest way to get the text or code you need.',
    features: ['15+ generator tools', 'Web Crypto API for passwords', 'UUID v4/v1/v7', 'No signup required'],
    ctaText: 'Browse Generators',
    ctaLink: '/password-generator/',
    icon: KeyRound,
    tools: [
      { name: 'Password Generator', link: '/password-generator/' },
      { name: 'UUID Generator', link: '/uuid-generator/' },
      { name: 'Lorem Ipsum', link: '/lorem-ipsum-generator/' },
      { name: 'Color Palette', link: '/color-palette-generator/' },
      { name: 'CSS Gradient', link: '/css-gradient-generator/' },
      { name: 'Hash Generator', link: '/hash-generator/' },
      { name: 'Base64 Encode/Decode', link: '/base64-encoder-decoder/' },
      { name: 'Meta Tag Generator', link: '/meta-tag-generator/' },
    ],
    moreLabel: '+ 7 more generators',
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
                      {/* Compact tool quick-links under the image — keeps real
                          crawlable anchors without big empty boxes */}
                      <div className="p-3 sm:p-4 bg-card border-t border-border/30">
                        <div className="grid grid-cols-2 gap-1.5">
                          {section.tools.slice(0, 4).map((tool) => (
                            <a
                              key={tool.name}
                              href={tool.link}
                              className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-muted/40 hover:bg-primary/10 hover:text-primary text-[11px] sm:text-xs font-medium text-foreground transition-colors no-underline min-w-0"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-primary/50 shrink-0" />
                              <span className="truncate">{tool.name}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Compact tool cards — icon tile left + name right, like the
                       owner-approved reference grid. No oversized icon boxes. */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 sm:p-4 rounded-2xl border border-border/40 bg-muted/10">
                      {section.tools.map((tool) => (
                        <a
                          key={tool.name}
                          href={tool.link}
                          className="group flex items-center gap-2.5 p-2.5 rounded-lg bg-background border border-border/30 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm transition-all no-underline min-w-0"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 group-hover:bg-primary/15 transition-colors">
                            <Icon className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {tool.name}
                          </span>
                        </a>
                      ))}
                      <div className="col-span-full flex justify-center pt-1.5 pb-0.5">
                        <a
                          href={section.ctaLink}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline no-underline"
                        >
                          {section.moreLabel} — browse all
                          <ArrowRight className="h-3 w-3" />
                        </a>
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
