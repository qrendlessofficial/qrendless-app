/**
 * Bulk QR Type Route — /bulk-qr/[category]/[type]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each QR TYPE
 * in Bulk mode. Creates 1,320 new indexable URLs for the Bulk Generator.
 *
 * Example URLs:
 *   /bulk-qr/communication/whatsapp/     → "Bulk WhatsApp QR Code Generator"
 *   /bulk-qr/payment/upi-payment/        → "Bulk UPI Payment QR Code Generator"
 *
 * Each URL targets "bulk {type} QR code" + "batch {type} QR code" keywords.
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
const MODE: ToolMode = 'bulk';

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
  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/${type}/`;

  return {
    title: fullTitle,
    description,
    keywords,
    creator: 'QREndlessPro',
    publisher: 'QREndlessPro',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: canonicalUrl, languages: { 'en': canonicalUrl, 'x-default': canonicalUrl } },
    openGraph: { title: fullTitle, description, url: canonicalUrl, siteName: 'QREndlessPro', type: 'website', locale: 'en_US', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `Bulk ${typeSeo.typeName} QR Code Generator — QREndlessPro` }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/og-image.png'] },
  };
}

export default async function BulkQRTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const typeSeo = getTypeBySlugs(category, type);
  if (!typeSeo) notFound();
  const catSeo = getCategorySeoBySlug(category);
  if (!catSeo) notFound();

  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/${type}/`;
  const cleanName = typeSeo.typeName.replace(/\s+QR$/i, '').trim();
  const seoParagraph = getTypeSeoParagraphByMode(typeSeo, MODE);
  const howToSteps = getTypeHowToSteps(typeSeo);
  const benefits = getTypeBenefits(typeSeo);
  const useCases = getTypeUseCases(typeSeo);
  const faqs = getTypeFaqs(typeSeo);
  const features = [`5,000+ ${cleanName} QR codes`, 'CSV import & export', 'Sequential numbering', 'Print-ready Grid PDFs', 'ZIP download (PNG/SVG/PDF)', 'No sign-up, 100% browser-based'];

  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `Bulk ${cleanName} QR Code Generator`, description: typeSeo.typeDescription, url: canonicalUrl, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndlessPro', url: BASE_URL } };
  const faqJsonLd = getTypeFaqJsonLd(typeSeo);
  const howToJsonLd = getTypeHowToJsonLd(typeSeo);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <AppPageShell initialMode="bulk" initialCategory={typeSeo.categoryId} initialType={typeSeo.typeId} />
      <ToolSeoContent h1={`Bulk ${cleanName} QR Code Generator`} description={seoParagraph} features={features} useCases={useCases} />

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">How to Create Bulk {cleanName} QR Codes</h2>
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
