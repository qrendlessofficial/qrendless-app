/**
 * QR Customize Type Route — /qr-customize/[category]/[type]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each QR TYPE
 * in Customize mode. Creates 1,320 new indexable URLs for the Customizer.
 *
 * Example URLs:
 *   /qr-customize/communication/whatsapp/     → "Custom WhatsApp QR Code Designer"
 *   /qr-customize/payment/upi-payment/        → "Custom UPI Payment QR Code Designer"
 *
 * Each URL targets "custom {type} QR code" + "branded {type} QR code" keywords.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import {
  getTypeBySlugs,
  getAllTypeSlugs,
  getTypeSeoTitleByMode,
  getTypeSeoDescriptionByMode,
  getTypeSeoKeywordsByMode,
  getTypeSeoParagraphByMode,
  getTypeHowToSteps,
  getTypeBenefits,
  getTypeUseCases,
  getTypeFaqs,
  getTypeFaqJsonLd,
  getTypeHowToJsonLd,
  type ToolMode,
} from '@/lib/type-seo-config';
import { getCategorySeoBySlug } from '@/lib/category-seo-config';

const BASE_URL = 'https://qrendless.pro';
const MODE: ToolMode = 'customize';

export function generateStaticParams() {
  return getAllTypeSlugs().map(({ category, type }) => ({ category, type }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}): Promise<Metadata> {
  const { category, type } = await params;
  const typeSeo = getTypeBySlugs(category, type);
  if (!typeSeo) return { title: 'Type Not Found | QREndlessPro' };

  const catSeo = getCategorySeoBySlug(category);
  if (!catSeo) return { title: 'Category Not Found | QREndlessPro' };

  const fullTitle = getTypeSeoTitleByMode(typeSeo, MODE);
  const description = getTypeSeoDescriptionByMode(typeSeo, MODE);
  const keywords = getTypeSeoKeywordsByMode(typeSeo, MODE);
  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/${type}/`;

  return {
    title: fullTitle,
    description,
    keywords,
    creator: 'QREndlessPro',
    publisher: 'QREndlessPro',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: canonicalUrl, languages: { 'en': canonicalUrl, 'x-default': canonicalUrl } },
    openGraph: { title: fullTitle, description, url: canonicalUrl, siteName: 'QREndlessPro', type: 'website', locale: 'en_US', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${typeSeo.typeName} QR Code Designer — QREndlessPro` }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/og-image.png'] },
  };
}

export default async function QRCustomizeTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const typeSeo = getTypeBySlugs(category, type);
  if (!typeSeo) notFound();
  const catSeo = getCategorySeoBySlug(category);
  if (!catSeo) notFound();

  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/${type}/`;
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const seoParagraph = getTypeSeoParagraphByMode(typeSeo, MODE);
  const howToSteps = getTypeHowToSteps(typeSeo);
  const benefits = getTypeBenefits(typeSeo);
  const useCases = getTypeUseCases(typeSeo);
  const faqs = getTypeFaqs(typeSeo);
  const features = [`Custom ${cleanName} QR design`, 'Add logo & brand colors', '35+ fonts & dot styles', 'Gradient & frame options', 'Export PNG, SVG, PDF', 'No sign-up, no watermark'];

  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `Custom ${cleanName} QR Code Designer`, description: typeSeo.typeDescription, url: canonicalUrl, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndlessPro', url: BASE_URL } };
  const faqJsonLd = getTypeFaqJsonLd(typeSeo);
  const howToJsonLd = getTypeHowToJsonLd(typeSeo);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <AppPageShell initialMode="customize" initialCategory={typeSeo.categoryId} initialType={typeSeo.typeId} />
      <ToolSeoContent h1={`Custom ${cleanName} QR Code Designer`} description={seoParagraph} features={features} useCases={useCases} />

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">How to Design a Custom {cleanName} QR Code</h2>
        <ol className="space-y-3">
          {howToSteps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <span className="text-sm sm:text-base text-muted-foreground pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{cleanName} QR Code — Key Benefits</h2>
        <ul className="grid sm:grid-cols-2 gap-3">
          {benefits.map((benefit, i) => (
            <li key={i} className="flex gap-2 text-sm sm:text-base text-muted-foreground">
              <span className="text-primary flex-shrink-0">✓</span>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{cleanName} QR Code — Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i}>
              <h3 className="font-semibold text-base sm:text-lg mb-1">{faq.question}</h3>
              <p className="text-sm sm:text-base text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
