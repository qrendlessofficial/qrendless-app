import type { Metadata } from 'next';
import ShoeSizeConversionClient from './ShoeSizeConversionClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Shoe Size Conversion — US UK EU and CM';
const SEO_DESC = 'Convert shoe sizes between US, UK and EU for men and women from foot length in centimeters or any known size — instant, accurate, on-device.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How are the conversions computed?',
    a: 'Foot length drives everything: US men\'s size uses the standard length formula (US ≈ 3 × length in inches − 22), UK = US − 1, and EU ≈ 1.27 × US + 31 — the same relationships found in published conversion charts, rounded to half sizes. Women\'s numbers follow the standard shift: US W ≈ US M + 1.5 and UK W = US W − 2 for the same foot.',
  },
  {
    q: 'Why do different brands disagree?',
    a: 'Every brand builds shoes on its own last (the foot-shaped mould), so a "42" from two factories can differ by half a size or more. This tool gives the midpoint of published charts — buy the computed size from one brand, then adjust by half a size up or down based on how that brand fits you.',
  },
  {
    q: 'Is anything uploaded when I convert?',
    a: 'No. The conversion tables ship with the page and every calculation happens locally in your browser — no requests, no logging, no cookies. Everything runs locally in your browser once the page has loaded.',
  },
  {
    q: 'Why do men\'s and women\'s sizes differ for the same foot?',
    a: 'The numbering systems diverged historically: the same 26 cm foot is about US M 8.5 but US W 10 (women\'s US runs 1.5 higher, and women\'s UK 0.5 lower than the men\'s equivalent). The men\'s/women\'s toggle switches the mapping so the grid and chart always match your shelf.',
  },
  {
    q: 'When is this most useful?',
    a: 'Ordering from international stores (EU sites listing only EU sizes), buying running shoes from a brand that prints UK only, checking growing kids\' feet against adult charts, or converting a foot-length measurement from a scan or a Brannock device into a size you can actually order.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

const appSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Shoe Size Conversion',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/shoe-size-conversion/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/shoe-size-conversion/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/shoe-size-conversion/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ShoeSizeConversionClient faqs={FAQS} />
    </>
  );
}
