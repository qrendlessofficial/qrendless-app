/**
 * Barcode Generator Type Route — /barcode-generator/[type]
 * ─────────────────────────────────────────────────────────────────────────────
 * Clean path-based URL for generating a specific barcode type.
 *
 *   /barcode-generator/ean-13/   ← NO query param, NO hash, fully clean SEO URL
 *
 * Renders the shared BarcodeGeneratorClient in TOOL view with the type
 * pre-selected (passed via props, not via ?type= query string).
 *
 * This is the destination of the "Generate {Name} Barcode" CTA on every
 * /barcode/[slug]/ SEO landing page.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BarcodeGeneratorClient from '../BarcodeGeneratorClient';
import BarcodeTypeGuide from '@/components/shared/BarcodeTypeGuide';
import { buildSeoDescription, buildSeoTitle } from '@/lib/meta-length';
import {
  ALL_BARCODE_SLUGS,
  BARCODE_CATEGORIES,
  TOTAL_BARCODE_TYPES,
  findBarcodeTypeBySlug,
  getBarcodeSlug,
} from '@/lib/barcode-catalog';

const BASE_URL = 'https://qrendless.pro';

export const dynamic = 'force-static';

// ─── Static Params (SSG) — all 105 barcode type slugs ──────────────────────────

export function generateStaticParams() {
  return ALL_BARCODE_SLUGS.map((slug) => ({ type: slug }));
}

// ─── Dynamic Metadata — clean SEO per type (tool page) ────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const t = findBarcodeTypeBySlug(type);

  if (!t) {
    return { title: 'Barcode Type Not Found | QREndless' };
  }

  const nameLower = t.name.toLowerCase();
  // TASK B: suffixes are droppable — brand/benefit only stay when the result
  // fits ≤60 raw chars; description is sentence-greedy truncated to ≤155.
  const fullTitle = buildSeoTitle(`Generate ${t.name} Barcodes`, 'Free Online Tool');
  const description = buildSeoDescription(
    `Generate ${t.name} barcodes online for free. ${t.desc} No signup, no watermark. Download PNG or SVG. 100% browser-based. ${TOTAL_BARCODE_TYPES}+ barcode types.`
  );
  const canonicalUrl = `${BASE_URL}/barcode-generator/${getBarcodeSlug(t.id)}/`;

  return {
    title: fullTitle,
    description,
    keywords: [
      `generate ${nameLower}`,
      `${nameLower} generator`,
      `free ${nameLower} barcode`,
      `online ${nameLower} maker`,
      `${nameLower} barcode tool`,
      `create ${nameLower} online`,
    ],
    creator: 'QREndless',
    publisher: 'QREndless',
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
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
      siteName: 'QREndless — Free Online Tools',
      type: 'website',
      locale: 'en_US',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: `${t.name} Barcode Generator — QREndless` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: ['/og-image.jpg'],
    },
  };
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default async function BarcodeGeneratorTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const t = findBarcodeTypeBySlug(type);

  if (!t) {
    notFound();
  }

  // Render the generator in TOOL view with the type pre-selected (via props).
  // isTypeRoute=true so "Back to Overview" links cleanly to /barcode-generator/.
  // AdSense readiness fix #1: data-driven content section (guide + FAQ schema
  // + sibling links) rendered below the tool UI — additive only, tool untouched.
  const category = BARCODE_CATEGORIES.find((c) => c.types.some((x) => x.id === t.id));
  const siblings = (category?.types ?? []).filter((x) => x.id !== t.id);

  return (
    <>
      <BarcodeGeneratorClient initialTypeSlug={getBarcodeSlug(t.id)} initialView="tool" isTypeRoute />
      <BarcodeTypeGuide type={t} categoryLabel={category?.label ?? 'Barcode'} siblings={siblings} />
    </>
  );
}
