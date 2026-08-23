/**
 * QR Generator Type Route — /qr-generator/[category]/[type]
 * v8: Loads actual QR tool (AppPageShell) + SEO content below.
 * Reads type data from pre-generated JSON (avoids OOM during build).
 * No more ?type= query param — URL is the type slug directly.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readFileSync } from 'fs';
import { join } from 'path';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

const BASE_URL = 'https://qrendless.pro';

function loadTypeData(): Record<string, any> {
  try {
    const dataPath = join(process.cwd(), 'public', 'type-data.json');
    return JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch {
    return {};
  }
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
  const key = `${category}/${type}`;
  const td = data[key];

  if (!td) return { title: 'Type Not Found | QREndlessPro' };

  const cleanName = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';
  const fullTitle = `${cleanName} QR Code Generator — Free, No Sign-up | QREndlessPro`;
  const description = `Create ${article} ${cleanName} QR code for free. ${td.typeDescription} No sign-up, no watermark, 100% browser-based. Part of ${td.categoryName} QR codes.`;
  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/${type}/`;

  return {
    title: fullTitle,
    description,
    keywords: [
      `${cleanName.toLowerCase()} QR code`,
      `${cleanName.toLowerCase()} QR code generator`,
      `free ${cleanName.toLowerCase()} QR code`,
      `create ${cleanName.toLowerCase()} QR code`,
      `${td.categoryName.toLowerCase()} QR code`,
      'free QR code generator',
      'no sign-up QR code',
      'browser-based QR code',
    ],
    creator: 'QREndlessPro',
    publisher: 'QREndlessPro',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: canonicalUrl, languages: { en: canonicalUrl, 'x-default': canonicalUrl } },
    openGraph: { title: fullTitle, description, url: canonicalUrl, siteName: 'QREndlessPro', type: 'website', locale: 'en_US', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${cleanName} QR Code Generator — QREndlessPro` }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: ['/og-image.png'] },
  };
}

export default async function QRGeneratorTypePage({
  params,
}: {
  params: Promise<{ category: string; type: string }>;
}) {
  const { category, type } = await params;
  const data = loadTypeData();
  const key = `${category}/${type}`;
  const td = data[key];

  if (!td) notFound();

  const cleanName = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const canonicalUrl = `${BASE_URL}/qr-generator/${category}/${type}/`;

  const article = /^[AEIOUaeiou]/.test(cleanName) ? 'an' : 'a';
  const seoParagraph = `The ${cleanName} QR code generator on QREndlessPro lets you create a scannable ${cleanName} QR code in seconds — entirely in your browser, with no sign-up, no watermark, and no data ever leaving your device. ${td.typeDescription} This QR code is part of the ${td.categoryName} category, which contains dozens of related QR types you can also generate for free.

To create your ${cleanName} QR code, simply fill in the required fields in the form above and the QR image updates in real time. You can then download it as a high-resolution PNG for digital use, an SVG vector for print and scaling, a PDF for documents, an EPS for professional design software, a JPG for social media, a WebP for modern websites, or a transparent PNG for overlaying on branded materials. Every export is free, instant, and processed locally on your device — your ${cleanName} data is never uploaded to any server.

${cleanName} QR codes are static, meaning the encoded data is fixed at generation time and the QR will never expire, never break, and never incur a per-scan fee. This makes them ideal for printed materials like business cards, product packaging, restaurant menus, event tickets, real-estate signage, and outdoor advertising where durability matters.`;

  const howToSteps = [
    `Choose the ${cleanName} option from the QR type selector above.`,
    `Fill in the required ${cleanName} details in the form fields — the QR code preview updates instantly as you type.`,
    `Optionally customize the QR appearance using the Customize tool: change colors, add a logo, choose a dot style, or apply a branded frame.`,
    `Test the QR code by scanning it with your phone camera before downloading.`,
    `Click Download and choose your preferred format — PNG, SVG, PDF, or transparent PNG. No sign-up, no watermark, no limits.`,
  ];

  const benefits = [
    `100% free ${cleanName.toLowerCase()} QR code generation — no subscription, no credit card, no hidden fees`,
    `No sign-up required — generate and download instantly without creating an account`,
    `Browser-based privacy — your ${cleanName.toLowerCase()} data is processed locally and never sent to any server`,
    `Seven export formats — PNG, SVG, PDF, EPS, JPG, WebP, and transparent PNG — all free`,
    `Static QR that never expires — once generated, the ${cleanName.toLowerCase()} QR works forever with no per-scan cost`,
    `Works offline as a PWA — install QREndlessPro on your phone and generate ${cleanName.toLowerCase()} QR codes without internet`,
  ];

  const faqs = [
    { q: `Is the ${cleanName} QR code generator really free?`, a: `Yes, the ${cleanName} QR code generator is 100% free forever. There is no sign-up, no subscription, no watermark, and no per-scan fee. You can generate unlimited ${cleanName.toLowerCase()} QR codes and download them in all seven export formats without ever paying or creating an account.` },
    { q: `Does the ${cleanName} QR code expire?`, a: `No, the ${cleanName} QR code is static and never expires. Once generated, the QR code encodes the ${cleanName.toLowerCase()} data directly in the image — there is no server lookup, no short-link redirect, and no expiry date.` },
    { q: `Is my ${cleanName} data private?`, a: `Yes, your data is 100% private. All ${cleanName.toLowerCase()} QR code generation happens in your browser — your data is never uploaded to any server, never stored in a database, and never logged.` },
    { q: `What export formats are available?`, a: `You can download your ${cleanName} QR code in seven formats: PNG, SVG, PDF, EPS, JPG, WebP, and transparent PNG. All formats are free and downloadable instantly.` },
  ];

  const features = [
    `Free ${cleanName} QR code`,
    'No sign-up required',
    'No watermark',
    '100% browser-based',
    'Export PNG, SVG, PDF, EPS',
    'Works offline (PWA)',
  ];

  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `${cleanName} QR Code Generator`, description: td.typeDescription, url: canonicalUrl, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndlessPro', url: BASE_URL } };
  const faqJsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  const howToJsonLd = { '@context': 'https://schema.org', '@type': 'HowTo', name: `How to Create a ${cleanName} QR Code`, description: `Step-by-step guide to creating a free ${cleanName.toLowerCase()} QR code.`, totalTime: 'PT2M', step: howToSteps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: `Step ${i + 1}`, text: s })) };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />

      {/* v10: Lightweight — CTA link to tool (no AppPageShell = no build OOM) */}
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 pb-8">
          <Link href={`/qr-generator/${category}/`} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors">
            Create {cleanName} QR Code →
          </Link>
        </div>

      <ToolSeoContent h1={`${cleanName} QR Code Generator`} description={seoParagraph} features={features} useCases={[]} />

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">How to Create a {cleanName} QR Code</h2>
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
              <h3 className="font-semibold text-base sm:text-lg mb-1">{faq.q}</h3>
              <p className="text-sm sm:text-base text-muted-foreground">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
      </div>
    </>
  );
}
