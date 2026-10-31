/**
 * QR Generator Category Route — /qr-generator/[category]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each category.
 * Renders the shared AppPage shell with initialMode="single" and
 * initialCategory pre-selected in Zustand.
 *
 * Pattern follows /blog/[slug]/page.tsx exactly:
 *   - generateStaticParams() for SSG
 *   - generateMetadata() for dynamic meta per category
 *   - notFound() for invalid slugs
 *   - JSON-LD structured data
 *
 * Covers all 38 real QR code categories (ids 1-38).
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import {
  SEO_CATEGORY_SLUGS,
  getCategorySeoBySlug,
} from '@/lib/category-seo-config';
import { buildSeoDescription, buildSeoTitle } from '@/lib/meta-length';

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

  // TASK B: seo.title doubles as the on-page H1 and stays untouched; the
  // metadata title/description go through the shared length helpers so the
  // brand suffix drops when it no longer fits ≤60 / ≤155 chars.
  const fullTitle = buildSeoTitle(seo.title);
  const metaDescription = buildSeoDescription(seo.description);
  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/`;

  return {
    title: fullTitle,
    description: metaDescription,
    keywords: seo.keywords,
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
      description: metaDescription,
      url: canonicalUrl,
      siteName: 'QREndless — Free Online Tools',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: `${seo.name} QR Code Generator — QREndless`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: metaDescription,
      images: ['/og-image.jpg'],
    },
  };
}

// ─── Page Component ─────────────────────────────────────────────────────────────

export default async function QRGeneratorCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const seo = getCategorySeoBySlug(category);

  if (!seo) {
    notFound();
  }

  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/`;

  // JSON-LD structured data for rich results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${seo.name} QR Code Generator`,
    description: seo.description,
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
      <AppPageShell initialMode="single" initialCategory={seo.categoryId} />
      <ToolSeoContent
        toolPath={`/qr-generator/${category}/`}
        h1={seo.title}
        description={seo.seoParagraph}
        features={seo.features}
        useCases={seo.useCases}
      />
    </>
  );
}
