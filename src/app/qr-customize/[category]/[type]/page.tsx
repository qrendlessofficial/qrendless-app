/**
 * QR Customize Type Route — /qr-customize/[category]/[type]
 * Lightweight — reads type data from pre-generated JSON (no OOM on Cloudflare's 8GB build)
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readFileSync } from 'fs';
import { join } from 'path';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

const BASE_URL = 'https://qrendless.pro';

function loadTypeData(): Record<string, any> {
  try {
    const dataPath = join(process.cwd(), 'public', 'type-data.json');
    return JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch { return {}; }
}

export function generateStaticParams() {
  const data = loadTypeData();
  return Object.keys(data).map(key => {
    const [category, type] = key.split('/');
    return { category, type };
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}): Promise<Metadata> {
  const { category, type } = await params;
  const data = loadTypeData();
  const td = data[`${category}/${type}`];
  if (!td) return { title: 'Type Not Found | QREndlessPro' };

  const cleanName = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';
  const fullTitle = `Custom ${cleanName} QR Code Designer — Add Logo, Colors & Frames | QREndlessPro`;
  const description = `Design ${article} ${cleanName} QR code with your logo, brand colors, gradients, frames & 35+ fonts. ${td.typeDescription} No sign-up, no watermark, 100% browser-based.`;
  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/${type}/`;

  return {
    title: fullTitle, description,
    keywords: [`custom ${cleanName.toLowerCase()} QR code`, `${cleanName.toLowerCase()} QR code designer`, `branded ${cleanName.toLowerCase()} QR code`, `${cleanName.toLowerCase()} QR code with logo`, `${td.categoryName.toLowerCase()} QR code`, 'QR code customizer'],
    creator: 'QREndlessPro', publisher: 'QREndlessPro',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: canonicalUrl, languages: { en: canonicalUrl, 'x-default': canonicalUrl } },
    openGraph: { title: fullTitle, description, url: canonicalUrl, siteName: 'QREndlessPro', type: 'website', locale: 'en_US', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${cleanName} QR Code Designer — QREndlessPro` }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/og-image.png'] },
  };
}

export default async function QRCustomizeTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const data = loadTypeData();
  const td = data[`${category}/${type}`];
  if (!td) notFound();

  const cleanName = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const canonicalUrl = `${BASE_URL}/qr-customize/${category}/${type}/`;
  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';

  const seoParagraph = `The Custom ${cleanName} QR Code Designer on QREndlessPro lets you design ${article} ${cleanName} QR code with your own branding — add a logo, choose brand colors, apply gradients, select from 35+ fonts, and add decorative frames. ${td.typeDescription} This QR code is part of the ${td.categoryName} category.`;

  const features = [`Custom ${cleanName} QR design`, 'Add logo & brand colors', '35+ fonts & dot styles', 'Gradient & frame options', 'Export PNG, SVG, PDF', 'No sign-up, no watermark'];

  const faqs = [
    { q: `Is the ${cleanName} QR code customizer really free?`, a: `Yes, the ${cleanName} QR code customizer is 100% free forever. No sign-up, no subscription, no watermark.` },
    { q: `Can I add my logo to a ${cleanName} QR code?`, a: `Yes! The Customizer lets you embed a logo in the center of your ${cleanName} QR code with automatic error correction.` },
    { q: `Is my ${cleanName} data private?`, a: `Yes, all ${cleanName.toLowerCase()} QR code customization happens in your browser. Your data is never uploaded.` },
    { q: `What export formats are available?`, a: `PNG, SVG, PDF, and transparent PNG. All free and instant.` },
  ];

  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `Custom ${cleanName} QR Code Designer`, description: td.typeDescription, url: canonicalUrl, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndlessPro', url: BASE_URL } };
  const faqJsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <AppPageShell initialMode="customize" initialCategory={td.categoryId} initialType={td.typeId} />
      <ToolSeoContent h1={`Custom ${cleanName} QR Code Designer`} description={seoParagraph} features={features} useCases={[]} />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{cleanName} QR Code — Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, i) => (<div key={i}><h3 className="font-semibold text-base sm:text-lg mb-1">{faq.q}</h3><p className="text-sm sm:text-base text-muted-foreground">{faq.a}</p></div>))}
        </div>
      </section>
    </>
  );
}
