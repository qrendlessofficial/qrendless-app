/**
 * QR Customize Category Route — /qr-customize/[category]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each category.
 * Renders the shared AppPage shell with initialMode="customize" and
 * initialCategory pre-selected in Zustand.
 *
 * This creates 38 new indexable URLs (one per category) for the QR Customizer
 * tool, each with unique SEO content targeting "custom {category} QR code"
 * keywords.
 *
 * Example URLs:
 *   /qr-customize/communication/   → "Custom Communication QR Code Designer"
 *   /qr-customize/payment/         → "Custom Payment QR Code Designer"
 *   /qr-customize/social-media/    → "Custom Social Media QR Code Designer"
 *
 * Pattern follows /qr-generator/[category]/page.tsx exactly:
 *   - generateStaticParams() for SSG
 *   - generateMetadata() for dynamic meta per category
 *   - notFound() for invalid slugs
 *   - JSON-LD structured data
 *
 * Covers all 38 real QR code categories (ids 1-38).
 *
 * SEO STRATEGY:
 *   Each URL targets "custom {category} QR code" + "branded {category} QR code"
 *   long-tail keywords. This multiplies the Customize tool's SEO surface from
 *   1 URL (/qr-customize/) to 39 URLs (1 + 38 categories), each targeting a
 *   unique keyword cluster.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import CategoryTypeLinks from '@/components/shared/CategoryTypeLinks';
import {
  SEO_CATEGORY_SLUGS,
  getCategorySeoBySlug,
} from '@/lib/category-seo-config';

const BASE_URL = 'https://qrendless.pro';

// ─── Static Params (SSG) ────────────────────────────────────────────────────────

export function generateStaticParams() {
  return SEO_CATEGORY_SLUGS.map((slug) => ({
    category: slug,
  }));
}

// ─── Dynamic Metadata ───────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const seo = getCategorySeoBySlug(category);

  if (!seo) {
    return { title: 'Category Not Found | QREndless' };
  }

  // Mode-specific SEO: "Custom {Category} QR Code Designer"
  // Strip trailing "QR" from name to avoid "QR QR Code" duplication
  // (e.g., "Real Estate QR" → "Real Estate", "Food & Restaurant QR" → "Food & Restaurant")
  const cleanName = seo.name.replace(/\s+QR$/i, '').trim();
  // TASK B (template-level metadata): "&" renders as "&amp;" in HTML (+4 chars
  // each) — titles use "and" so raw length stays inside Google's ~60-char window.
  const andName = cleanName.replace(/&/g, 'and');
  const titleBase = `Custom ${andName} QR Designer`;
  // Brand appended only when it fits: base + " | QREndless" (12) ≤ 60 raw.
  const fullTitle = titleBase.length <= 48 ? `${titleBase} | QREndless` : titleBase;
  // Description cap: greedy sentence join ≤155 raw chars (HTML-escaped measure).
  // Sentence-boundary safe — no mid-word truncation; first sentence always kept
  // with a word-boundary+period fallback for pathological single-sentence data.
  const descSentences = seo.description
    .split('. ')
    .map((s, i, arr) => (i < arr.length - 1 ? `${s}.` : s))
    .filter(Boolean);
  let customizeDescription = '';
  for (const sentence of descSentences) {
    const candidate = customizeDescription ? `${customizeDescription} ${sentence}` : sentence;
    if (candidate.replace(/&/g, '&amp;').length > 155) break;
    customizeDescription = candidate;
  }
  if (!customizeDescription) {
    customizeDescription = `${seo.description.slice(0, 152).replace(/\s+\S*$/, '')}.`;
  }
  const lowerName = cleanName.toLowerCase();
  const customizeKeywords = [
    `custom ${lowerName} QR code`,
    `${lowerName} QR code designer`,
    `branded ${lowerName} QR code`,
    `${lowerName} QR code with logo`,
    `colored ${lowerName} QR code`,
    `${lowerName} QR code branding`,
    ...seo.keywords.slice(0, 5), // Top 5 base keywords
    'QR code customizer',
    'custom QR code design',
    'QR code with logo',
    'branded QR code generator',
  ];

  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/`;

  return {
    title: fullTitle,
    description: customizeDescription,
    keywords: customizeKeywords,
    creator: 'QREndless',
    publisher: 'QREndless',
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
      description: customizeDescription,
      url: canonicalUrl,
      siteName: 'QREndless — Free Online Tools',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: `Custom ${seo.name} QR Code Designer — QREndless`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: customizeDescription,
      images: ['/og-image.jpg'],
    },
  };
}

// ─── Page Component ─────────────────────────────────────────────────────────────

export default async function QRCustomizeCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const seo = getCategorySeoBySlug(category);

  if (!seo) {
    notFound();
  }

  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/`;

  // Strip trailing "QR" from name to avoid "QR QR Code" duplication
  const cleanName = seo.name.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();

  // Customize-specific SEO paragraph (unique per category × mode)
  const customizeSeoParagraph = `Design custom ${lowerName} QR codes that match your brand. Add your logo, choose brand colors, apply gradients, select from 35+ fonts, and add decorative frames. ${seo.seoParagraph.replace(/Generate free /i, 'Customize free ')}`;

  // Customize-specific features
  const customizeFeatures = [
    `Custom ${lowerName} QR design`,
    'Add logo & brand colors',
    '35+ fonts & dot styles',
    'Gradient & frame options',
    'Export PNG, SVG, PDF',
    'No sign-up, no watermark',
  ];

  // Customize-specific use cases
  const customizeUseCases = seo.useCases.map((uc) => uc.replace(' QR', ' branded QR'));

  // JSON-LD structured data for rich results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `Custom ${cleanName} QR Code Designer`,
    description: `Design custom ${lowerName} QR codes with logo, colors, gradients and frames.`,
    url: canonicalUrl,
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    creator: {
      '@type': 'Organization',
      name: 'QREndless',
      url: BASE_URL,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AppPageShell initialMode="customize" initialCategory={seo.categoryId} />
      <ToolSeoContent
        toolPath={`/qr-customize/${category}/`}
        h1={`Custom ${cleanName} QR Code Designer`}
        description={customizeSeoParagraph}
        features={customizeFeatures}
        useCases={customizeUseCases}
      />
      {/* AdSense readiness fix #6: per-category type links — unique content, all valid static URLs */}
      <CategoryTypeLinks categorySlug={category} cleanName={cleanName} mode="customize" />
    </>
  );
}
