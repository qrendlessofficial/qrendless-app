/**
 * Bulk QR Type Route — /bulk-qr/[category]/[type]
 * v9: Lightweight — reads type data from pre-generated JSON (no OOM)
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
  const fullTitle = `Bulk ${cleanName} QR Code Generator — Create 5,000+ Codes | QREndlessPro`;
  const description = `Generate up to 5,000 ${cleanName} QR codes at once. CSV import, sequential numbering, print-ready Grid PDFs, ZIP download. ${td.typeDescription} Free, browser-based.`;
  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/${type}/`;

  return {
    title: fullTitle, description,
    keywords: [`bulk ${cleanName.toLowerCase()} QR code`, `batch ${cleanName.toLowerCase()} QR code`, `multiple ${cleanName.toLowerCase()} QR code`, `${cleanName.toLowerCase()} QR code grid PDF`, `${td.categoryName.toLowerCase()} QR code`, 'bulk QR code generator', 'batch QR code maker'],
    creator: 'QREndlessPro', publisher: 'QREndlessPro',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: canonicalUrl, languages: { en: canonicalUrl, 'x-default': canonicalUrl } },
    openGraph: { title: fullTitle, description, url: canonicalUrl, siteName: 'QREndlessPro', type: 'website', locale: 'en_US', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `Bulk ${cleanName} QR Code Generator — QREndlessPro` }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/og-image.png'] },
  };
}

export default async function BulkQRTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const data = loadTypeData();
  const td = data[`${category}/${type}`];
  if (!td) notFound();

  const cleanName = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const canonicalUrl = `${BASE_URL}/bulk-qr/${category}/${type}/`;

  const seoParagraph = `The Bulk ${cleanName} QR Code Generator on QREndlessPro lets you create up to 5,000 ${cleanName} QR codes at once — from a CSV upload, power-paste from spreadsheets, or sequential numbering. ${td.typeDescription} This QR code is part of the ${td.categoryName} category.`;

  const features = [`5,000+ ${cleanName} QR codes`, 'CSV import & export', 'Sequential numbering', 'Print-ready Grid PDFs', 'ZIP download (PNG/SVG/PDF)', 'No sign-up, 100% browser-based'];

  const faqs = [
    { q: `Is the bulk ${cleanName} QR code generator really free?`, a: `Yes, the bulk ${cleanName} QR code generator is 100% free forever. No sign-up, no subscription, no watermark.` },
    { q: `How many ${cleanName} QR codes can I generate at once?`, a: `You can generate up to 5,000 ${cleanName} QR codes in a single batch using CSV import, power-paste, or sequential numbering.` },
    { q: `Can I export bulk ${cleanName} QR codes as PDF?`, a: `Yes, you can export as print-ready Grid PDFs (3×3, 4×4, or 5×5 layouts), ZIP archives of individual PNG/SVG/PDF files, or a single multi-page PDF.` },
    { q: `Is my ${cleanName} data private?`, a: `Yes, all bulk ${cleanName.toLowerCase()} QR code generation happens in your browser. Your data is never uploaded to any server.` },
  ];

  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `Bulk ${cleanName} QR Code Generator`, description: td.typeDescription, url: canonicalUrl, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndlessPro', url: BASE_URL } };
  const faqJsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <AppPageShell initialMode="bulk" initialCategory={td.categoryId} initialType={td.typeId} />
      <ToolSeoContent h1={`Bulk ${cleanName} QR Code Generator`} description={seoParagraph} features={features} useCases={[]} />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{cleanName} QR Code — Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, i) => (<div key={i}><h3 className="font-semibold text-base sm:text-lg mb-1">{faq.q}</h3><p className="text-sm sm:text-base text-muted-foreground">{faq.a}</p></div>))}
        </div>
      </section>
    </>
  );
}
