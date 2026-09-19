/**
 * Barcode Type Route — /barcode/[type]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for EVERY barcode type
 * (105 types — matching TEC-IT's per-type indexable pages like /Code128, /EAN13).
 *
 * Each page targets "{type} generator" / "free {type} barcode" keywords and
 * links to the main /barcode-generator/ tool with the type pre-selected.
 *
 * Pattern follows /qr-generator/[category]/page.tsx exactly:
 *   - generateStaticParams() for SSG (all 105 types)
 *   - generateMetadata() for dynamic meta per type
 *   - notFound() for invalid type ids
 *   - SoftwareApplication + FAQPage + BreadcrumbList JSON-LD
 *
 * 100% static-export compatible (output: 'export').
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ContentPageShell from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import {
  BARCODE_CATEGORIES,
  ALL_BARCODE_SLUGS,
  TOTAL_BARCODE_TYPES,
  findBarcodeTypeBySlug,
  getBarcodeSlug,
  type BarcodeType,
} from '@/lib/barcode-catalog';
import { Barcode, ArrowRight, Shield, Zap, Download, Globe, Check } from 'lucide-react';

const BASE_URL = 'https://qrendless.pro';

// ─── Static Params (SSG) — all 105 barcode types (clean slugs) ────────────────

export function generateStaticParams() {
  return ALL_BARCODE_SLUGS.map((slug) => ({ type: slug }));
}

// ─── Dynamic Metadata — unique SEO per barcode type ─────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const t = findBarcodeTypeBySlug(type);

  if (!t) {
    return { title: 'Barcode Type Not Found | QREndlessPro' };
  }

  const nameLower = t.name.toLowerCase();
  const fullTitle = `Free ${t.name} Barcode Generator Online — No Signup | QREndlessPro`;
  const description = `Generate ${t.name} barcodes online for free. ${t.desc}. No signup, no watermark. Download as PNG or SVG. 100% browser-based. ${TOTAL_BARCODE_TYPES}+ barcode types supported.`;
  const canonicalUrl = `${BASE_URL}/barcode/${getBarcodeSlug(t.id)}/`;

  return {
    title: fullTitle,
    description,
    keywords: [
      `${nameLower} generator`,
      `free ${nameLower} barcode`,
      `online ${nameLower} maker`,
      `${nameLower} barcode generator`,
      `create ${nameLower} online`,
      `generate ${nameLower}`,
      `${nameLower} barcode free`,
      `${nameLower} barcode creator`,
      `online ${nameLower} generator`,
      `free barcode generator`,
    ],
    creator: 'QREndlessPro',
    publisher: 'QREndlessPro',
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: 'QREndlessPro',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${t.name} Barcode Generator — QREndlessPro`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: ['/og-image.png'],
    },
  };
}

// ─── JSON-LD structured data per type ───────────────────────────────────────────

function buildJsonLd(t: BarcodeType) {
  const canonicalUrl = `${BASE_URL}/barcode/${getBarcodeSlug(t.id)}/`;

  const softwareApp = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${t.name} Barcode Generator`,
    description: `Free online ${t.name} barcode generator. ${t.desc} No signup, no watermark. 100% browser-based.`,
    url: canonicalUrl,
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Any (Web Browser)',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
    publisher: {
      '@type': 'Organization',
      name: 'QREndlessPro',
      url: BASE_URL,
    },
    featureList: [
      `Generate ${t.name} barcodes`,
      'PNG + SVG download',
      '100% browser-based (no server processing)',
      'No signup, no watermark',
      'Unlimited free generation',
    ],
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Is the ${t.name} barcode generator free?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. No signup, no API key, no credit card. Generate unlimited ${t.name} barcodes free forever. Download as PNG or SVG with no watermark.`,
        },
      },
      {
        '@type': 'Question',
        name: `What data format does ${t.name} use?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${t.name} requires: ${t.hint}. The sample "${t.sample}" is a valid example you can use to test generation immediately.`,
        },
      },
      {
        '@type': 'Question',
        name: `Can I download ${t.name} barcodes as SVG?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. Download ${t.name} as PNG (raster for web) or SVG (vector, scalable for print). Both formats are free with no watermark.`,
        },
      },
      {
        '@type': 'Question',
        name: `Is my ${t.name} barcode data safe?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. All ${t.name} barcode generation happens 100% in your browser. No data is sent to any server. Your information stays private and secure.`,
        },
      },
      {
        '@type': 'Question',
        name: `What is ${t.name} used for?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${t.desc} ${t.name} is one of ${TOTAL_BARCODE_TYPES}+ barcode types supported by QREndlessPro's free browser-based generator.`,
        },
      },
    ],
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Barcode Generator', item: `${BASE_URL}/barcode-generator/` },
      { '@type': 'ListItem', position: 3, name: t.name, item: canonicalUrl },
    ],
  };

  return { softwareApp, faq, breadcrumb };
}

// ─── Page Component ─────────────────────────────────────────────────────────────

export default async function BarcodeTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const t = findBarcodeTypeBySlug(type);

  if (!t) {
    notFound();
  }

  const jsonLd = buildJsonLd(t);
  // Clean path-based URL (NO ? query param, NO # hash) — fully clean SEO URL
  const generatorLink = `/barcode-generator/${getBarcodeSlug(t.id)}/`;

  // Related types (same category) for internal linking
  const category = BARCODE_CATEGORIES.find((c) => c.types.some((x) => x.id === t.id));
  const related = category ? category.types.filter((x) => x.id !== t.id).slice(0, 8) : [];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.softwareApp) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.faq) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.breadcrumb) }}
      />

      <ContentPageShell>
        <main className="flex-1">
          {/* ── Hero ── */}
          <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14 lg:py-20">
              <div className="max-w-3xl mx-auto text-center">
                <div className="flex justify-center mb-3">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-4 py-1.5 border border-white/[0.08] bg-white/10">
                    <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-300" />
                    <span className="text-[10px] sm:text-xs text-white/80 font-semibold">Free · No Signup · No Watermark</span>
                  </div>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-3">
                  Free {t.name} Barcode Generator
                </h1>
                <p className="text-xs sm:text-sm md:text-base text-white/70 max-w-2xl mx-auto leading-snug mb-5">
                  {t.desc}. Generate free {t.name} barcodes online — 100% browser-based, unlimited, no signup. Download as PNG or SVG.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <a
                    href={generatorLink}
                    className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-white text-primary hover:bg-white/90 text-sm sm:text-base font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
                  >
                    <Barcode className="h-5 w-5" /> Generate {t.name} Barcode
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </a>
                  <a
                    href="/barcode-generator/"
                    className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-sm sm:text-base font-semibold rounded-xl active:scale-95 transition-all"
                  >
                    All Barcode Types
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* ── About this barcode type ── */}
          <section className="bg-background">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-3xl mx-auto">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-3">
                  About the {t.name} Barcode
                </h2>
                <div className="prose prose-sm sm:prose-base max-w-none text-muted-foreground leading-relaxed space-y-3">
                  <p>
                    <strong className="text-foreground">{t.name}</strong> {t.desc.toLowerCase().includes(t.name.toLowerCase()) ? t.desc : `is a barcode symbology. ${t.desc}`} QREndlessPro lets you generate unlimited {t.name} barcodes for free, entirely in your browser — no server processing, no signup, no watermark.
                  </p>
                  <p>
                    Our {t.name} generator uses the industry-standard BWIPP (Barcode Writer in Pure PostScript) engine, rendered 100% client-side via bwip-js. This means your data never leaves your device, and barcodes are generated instantly with print-ready accuracy.
                  </p>
                </div>

                {/* Format spec box */}
                <div className="mt-5 p-4 sm:p-5 rounded-xl border border-border/40 bg-muted/30">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-2">{t.name} Format</div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm">
                    <div><dt className="text-muted-foreground inline">Data format: </dt><dd className="text-foreground font-medium inline">{t.hint}</dd></div>
                    <div><dt className="text-muted-foreground inline">Sample data: </dt><dd className="text-foreground font-mono inline">{t.sample}</dd></div>
                    <div><dt className="text-muted-foreground inline">Category: </dt><dd className="text-foreground font-medium inline">{category?.label || 'Barcode'}</dd></div>
                    <div><dt className="text-muted-foreground inline">Export formats: </dt><dd className="text-foreground font-medium inline">PNG, SVG</dd></div>
                  </dl>
                </div>
              </div>
            </div>
          </section>

          {/* ── How to generate ── */}
          <section className="bg-muted/20">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-3xl mx-auto">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-5">
                  How to Generate a {t.name} Barcode
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  {[
                    { step: '1', title: 'Open the Generator', desc: `Click "Generate ${t.name} Barcode" — the tool opens with ${t.name} pre-selected.` },
                    { step: '2', title: 'Enter Your Data', desc: `Type the data to encode. ${t.hint}.` },
                    { step: '3', title: 'Download Free', desc: 'Download as PNG for web or SVG for print. No watermark, no signup.' },
                  ].map((s) => (
                    <div key={s.step} className="p-4 rounded-lg border border-border/40 bg-card">
                      <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold mb-2">{s.step}</div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{s.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 text-center">
                  <a
                    href={generatorLink}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-sm"
                  >
                    <Barcode className="h-4 w-4" /> Open {t.name} Generator
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* ── Features ── */}
          <section className="bg-background">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-5 text-center">
                  Why Generate {t.name} Barcodes with QREndlessPro
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {[
                    { icon: Zap, title: 'Instant Generation', desc: `${t.name} barcodes render instantly as you type. No waiting, no page reload.` },
                    { icon: Shield, title: '100% Private', desc: 'All generation happens in your browser. No data uploads. No tracking.' },
                    { icon: Download, title: 'Free PNG + SVG', desc: 'Download print-ready barcodes. No watermark, no attribution required.' },
                    { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser. Offline with PWA. No install needed.' },
                  ].map((f) => {
                    const Icon = f.icon;
                    return (
                      <div key={f.title} className="p-4 rounded-lg border border-border/40 bg-card">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white mb-2">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{f.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* ── FAQ ── */}
          <section className="bg-muted/20">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-3xl mx-auto">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-5 text-center">
                  {t.name} Barcode FAQ
                </h2>
                <div className="space-y-2">
                  {jsonLd.faq.mainEntity.map((item: { name: string; acceptedAnswer: { text: string } }, i: number) => (
                    <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                      <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                        <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.name}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                      </summary>
                      <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.acceptedAnswer.text}</p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── Related barcode types (internal linking for SEO) ── */}
          {related.length > 0 && (
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-4xl mx-auto">
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-1">
                    Other {category?.label || 'Barcode'} Types
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                    Generate {TOTAL_BARCODE_TYPES}+ barcode types — all free, browser-based.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {related.map((r) => (
                      <a
                        key={r.id}
                        href={`/barcode/${getBarcodeSlug(r.id)}/`}
                        className="p-2.5 rounded-lg border border-border/40 bg-card hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
                      >
                        <div className="text-[11px] sm:text-xs font-semibold text-foreground leading-tight">{r.name}</div>
                        <div className="text-[9px] sm:text-[10px] text-muted-foreground/70 leading-tight mt-0.5 line-clamp-2">{r.desc}</div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ── All categories index (internal linking) ── */}
          <section className="bg-muted/20">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground mb-4">
                  All Barcode Categories
                </h2>
                <div className="space-y-3">
                  {BARCODE_CATEGORIES.map((cat) => (
                    <div key={cat.label}>
                      <div className="text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wider mb-1.5">{cat.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.types.map((x) => (
                          <a
                            key={x.id}
                            href={`/barcode/${getBarcodeSlug(x.id)}/`}
                            className={`px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-medium transition-colors ${
                              x.id === t.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground'
                            }`}
                          >
                            {x.name}
                            {x.id === t.id && <Check className="inline h-2.5 w-2.5 ml-1" />}
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── Final CTA ── */}
          <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
                Ready to Generate {t.name} Barcodes?
              </h2>
              <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                Free, no signup, no watermark. {t.name} + {TOTAL_BARCODE_TYPES}+ more types. Download PNG or SVG. 100% browser-based.
              </p>
              <a
                href={generatorLink}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20"
              >
                <Barcode className="h-4 w-4" /> Start Generating {t.name}
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </a>
            </div>
          </section>

          <PremiumFooter />
        </main>
      </ContentPageShell>
    </>
  );
}
