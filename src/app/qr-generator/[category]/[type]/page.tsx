/**
 * QR Generator Type Route — /qr-generator/[category]/[type]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each QR TYPE.
 * Renders the shared AppPage shell with initialMode="single",
 * initialCategory pre-selected, and initialType pre-selected.
 *
 * This creates 1,320+ new indexable URLs (one per unique QR type) for
 * massive SEO growth. Each URL targets a unique long-tail keyword like
 * "WhatsApp QR code generator", "UPI payment QR code", "WiFi QR code".
 *
 * Example URLs:
 *   /qr-generator/communication/whatsapp/        → "WhatsApp QR Code Generator"
 *   /qr-generator/payment/upi-payment/           → "UPI Payment QR Code Generator"
 *   /qr-generator/communication/email-address/    → "Email Address QR Code Generator"
 *
 * Pattern follows /qr-generator/[category]/page.tsx:
 *   - generateStaticParams() for SSG
 *   - generateMetadata() for dynamic meta per type
 *   - notFound() for invalid slugs
 *   - JSON-LD structured data
 *
 * SEO STRATEGY:
 *   Each URL targets "{TypeName} QR code generator" + "free {TypeName} QR code"
 *   long-tail keywords. This multiplies the QR Generator tool's SEO surface
 *   from 39 URLs (1 + 38 categories) to 1,359+ URLs (39 + 1,320 types).
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import {
  getTypeBySlugs,
  getAllTypeSlugs,
  getTypeSeoTitle,
  getTypeSeoDescription,
  getTypeSeoKeywords,
} from '@/lib/type-seo-config';
import { getCategorySeoBySlug } from '@/lib/category-seo-config';

const BASE_URL = 'https://qrendless.pro';

// ─── Static Params (SSG) ────────────────────────────────────────────────────────

export function generateStaticParams() {
  return getAllTypeSlugs().map(({ category, type }) => ({
    category,
    type,
  }));
}

// ─── Dynamic Metadata ───────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}): Promise<Metadata> {
  const { category, type } = await params;
  const typeSeo = getTypeBySlugs(category, type);

  if (!typeSeo) {
    return { title: 'Type Not Found | QREndlessPro' };
  }

  const catSeo = getCategorySeoBySlug(category);
  if (!catSeo) {
    return { title: 'Category Not Found | QREndlessPro' };
  }

  const fullTitle = getTypeSeoTitle(typeSeo);
  const description = getTypeSeoDescription(typeSeo);
  const keywords = getTypeSeoKeywords(typeSeo);
  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/${type}/`;

  return {
    title: fullTitle,
    description,
    keywords,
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
          alt: `${typeSeo.typeName} QR Code Generator — QREndlessPro`,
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

// ─── Page Component ─────────────────────────────────────────────────────────────

export default async function QRGeneratorTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const typeSeo = getTypeBySlugs(category, type);

  if (!typeSeo) {
    notFound();
  }

  const catSeo = getCategorySeoBySlug(category);
  if (!catSeo) {
    notFound();
  }

  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/${type}/`;

  // Clean name (strip trailing "QR" to avoid duplication)
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();

  // Type-specific SEO paragraph
  const seoParagraph = `Create a ${cleanName.toLowerCase()} QR code instantly. ${typeSeo.typeDescription} This ${typeSeo.categoryName.toLowerCase()} QR code is free to generate, requires no sign-up, and works entirely in your browser — your data never leaves your device. Part of the ${typeSeo.categoryName} category with ${catSeo.features.length > 0 ? 'multiple' : 'various'} QR types available.`;

  // Type-specific features
  const features = [
    `Free ${cleanName} QR code`,
    'No sign-up required',
    'No watermark',
    '100% browser-based',
    'Export PNG, SVG, PDF',
    'Works offline (PWA)',
  ];

  // Type-specific use cases (derived from category)
  const useCases = catSeo.useCases.slice(0, 3).map(uc =>
    uc.replace(' QR', ` ${cleanName} QR`)
  );

  // JSON-LD structured data for rich results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${cleanName} QR Code Generator`,
    description: typeSeo.typeDescription,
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
      name: 'QREndlessPro',
      url: BASE_URL,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AppPageShell
        initialMode="single"
        initialCategory={typeSeo.categoryId}
        initialType={typeSeo.typeId}
      />
      <ToolSeoContent
        h1={`${cleanName} QR Code Generator`}
        description={seoParagraph}
        features={features}
        useCases={useCases}
      />
    </>
  );
}
