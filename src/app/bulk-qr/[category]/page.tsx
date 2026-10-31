/**
 * Bulk QR Category Route — /bulk-qr/[category]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each category.
 * Renders the shared AppPage shell with initialMode="bulk" and
 * initialCategory pre-selected in Zustand.
 *
 * This creates 38 new indexable URLs (one per category) for the Bulk QR
 * Generator tool, each with unique SEO content targeting "bulk {category}
 * QR code" keywords.
 *
 * Example URLs:
 *   /bulk-qr/communication/   → "Bulk Communication QR Code Generator"
 *   /bulk-qr/payment/        → "Bulk Payment QR Code Generator"
 *   /bulk-qr/social-media/   → "Bulk Social Media QR Code Generator"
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
 *   Each URL targets "bulk {category} QR code" + "batch {category} QR code"
 *   long-tail keywords. This multiplies the Bulk QR tool's SEO surface from
 *   1 URL (/bulk-qr/) to 39 URLs (1 + 38 categories), each targeting a
 *   unique keyword cluster.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import { buildSeoDescription, buildSeoTitle } from '@/lib/meta-length';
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

  // Mode-specific SEO: "Bulk {Category} QR Code Generator"
  // Strip trailing "QR" from name to avoid "QR QR Code" duplication
  // (e.g., "Real Estate QR" → "Real Estate", "Food & Restaurant QR" → "Food & Restaurant")
  const cleanName = seo.name.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();
  // TASK B: suffixes are droppable — brand/benefit only stay when the result
  // fits ≤60 bytes; description is sentence-greedy truncated to ≤155 bytes.
  const fullTitle = buildSeoTitle(`Bulk ${cleanName} QR Code Generator`, 'Create 5,000+ Codes');
  const bulkDescription = buildSeoDescription(
    `Generate up to 5,000 ${lowerName} QR codes at once. CSV import, sequential numbering, print-ready Grid PDFs, ZIP download. ${seo.description}`
  );
  const bulkKeywords = [
    `bulk ${lowerName} QR code`,
    `batch ${lowerName} QR code`,
    `multiple ${lowerName} QR code`,
    `${lowerName} QR code grid PDF`,
    `bulk ${lowerName} QR generator`,
    `${lowerName} QR code sticker printer`,
    ...seo.keywords.slice(0, 5), // Top 5 base keywords
    'bulk QR code generator',
    'batch QR code maker',
    'CSV QR code generator',
  ];

  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/`;

  return {
    title: fullTitle,
    description: bulkDescription,
    keywords: bulkKeywords,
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
      description: bulkDescription,
      url: canonicalUrl,
      siteName: 'QREndless — Free Online Tools',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: `Bulk ${seo.name} QR Code Generator — QREndless`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: bulkDescription,
      images: ['/og-image.jpg'],
    },
  };
}

// ─── Page Component ─────────────────────────────────────────────────────────────

export default async function BulkQRCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const seo = getCategorySeoBySlug(category);

  if (!seo) {
    notFound();
  }

  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/`;

  // Strip trailing "QR" from name to avoid "QR QR Code" duplication
  const cleanName = seo.name.replace(/\s+QR$/i, '').trim();
  const lowerName = cleanName.toLowerCase();

  // Bulk-specific SEO paragraph (unique per category × mode)
  const bulkSeoParagraph = `Generate bulk ${lowerName} QR codes in seconds. Upload a CSV with up to 5,000 entries, and download print-ready Grid PDFs, sequential ZIP files, or individual PNG/SVG/PDF files. ${seo.seoParagraph.replace(/Generate free /i, 'Bulk generate free ')}`;

  // Bulk-specific features
  const bulkFeatures = [
    `5,000+ ${lowerName} QR codes`,
    'CSV import & export',
    'Sequential numbering',
    'Print-ready Grid PDFs',
    'ZIP download (PNG/SVG/PDF)',
    'No sign-up, 100% browser-based',
  ];

  // Bulk-specific use cases
  const bulkUseCases = seo.useCases.map((uc) => uc.replace(' QR', ' bulk QR'));

  // JSON-LD structured data for rich results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `Bulk ${cleanName} QR Code Generator`,
    description: `Generate up to 5,000 ${lowerName} QR codes at once with CSV import and Grid PDF export.`,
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
      <AppPageShell initialMode="bulk" initialCategory={seo.categoryId} />
      <ToolSeoContent
        toolPath={`/bulk-qr/${category}/`}
        h1={`Bulk ${cleanName} QR Code Generator`}
        description={bulkSeoParagraph}
        features={bulkFeatures}
        useCases={bulkUseCases}
      />
      {/* AdSense readiness fix #6: per-category type links — unique content, all valid static URLs */}
      <CategoryTypeLinks categorySlug={category} cleanName={cleanName} mode="bulk" />
    </>
  );
}
