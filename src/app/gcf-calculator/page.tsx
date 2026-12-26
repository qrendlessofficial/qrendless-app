import type { Metadata } from 'next';
import GcfCalculatorClient from './GcfCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Greatest Common Factor Online — GCF with Euclid Steps';
const SEO_DESC = 'Find the greatest common factor of 2–4 numbers with Euclid steps, full factor lists for every input, common factors, and the LCM as a bonus.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the greatest common factor found?', a: 'With Euclid\u2019s algorithm: replace (a, b) with (b, a mod b) until the remainder is 0 — the last non-zero remainder is the GCD. For more than two numbers the result folds across the list: gcd(48, 180) = 12, then gcd(12, next) and so on. The actual division steps for the first pair are shown in the panel.' },
  { q: 'What is the relationship between GCF and LCM?', a: 'For two numbers, GCF × LCM = product: 12 × 720 = 48 × 180 = 8,640. That identity is a quick self-check, and it is why the calculator reports the LCM of your set as a bonus.' },
  { q: 'Is anything stored or uploaded?', a: 'Nothing at all. The Euclid steps, factor lists, and LCM run locally in your browser — your numbers never touch a server, and no cookies or accounts are involved.' },
  { q: 'Why do the factor lists have a size cap?', a: 'Listing every factor requires trial division up to √n, so factor chips are drawn for inputs up to 10,000,000. The GCF itself uses Euclid and stays instant for inputs up to 10^15; longer lists would simply flood the page without adding insight.' },
  { q: 'Where is the GCF actually useful?', a: 'Reducing fractions to lowest terms (48/180 → 4/15), splitting items into the largest equal groups, tiling and cutting layouts without offcuts, and simplifying ratios in recipes or scale drawings.' },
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
  name: 'Greatest Common Factor Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/gcf-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/gcf-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/gcf-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GcfCalculatorClient faqs={FAQS} />
    </>
  );
}
