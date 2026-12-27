import type { Metadata } from 'next';
import GdpCalculatorClient from './GdpCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free GDP Calculator Online — Expenditure Approach C+I+G+NX';
const SEO_DESC = 'Compute GDP from consumption, investment, government spending and net exports, plus per-capita GDP, two-year growth, and real GDP via a deflator.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the expenditure formula for GDP?',
    a: 'GDP = C + I + G + (X − M): household consumption, plus business investment, plus government purchases, plus exports minus imports. With the defaults here, 14,000 + 4,500 + 3,800 + (2,500 − 3,100) = 21,700 billion dollars — net exports subtract 600 because the country imports more than it sells abroad.',
  },
  {
    q: 'Are imports subtracted because imports are "bad" for the economy?',
    a: 'No. Imports are subtracted only to avoid double counting: C, I, and G are measured as total spending, which includes imported goods that were not produced domestically. Removing M isolates what the nation itself produced — the import bill is already embedded in the spending figures.',
  },
  {
    q: 'Do my inputs stay private?',
    a: 'Yes — everything is computed locally in your browser. Whether you are entering textbook values or a draft model for work, no figure ever leaves your device and nothing is stored.',
  },
  {
    q: 'What is the difference between nominal and real GDP here?',
    a: 'The C+I+G+NX sum is nominal GDP in current prices. Divide by the GDP deflator and multiply by 100 to get real GDP in base-year prices: 21,700 ÷ 105 × 100 ≈ 20,667 billion. The 5-point deflator gap is measured inflation, so real GDP is the growth-comparable figure.',
  },
  {
    q: 'When is the growth-rate mode useful?',
    a: 'Enter nominal GDP for two consecutive years — 21,000 and 21,700 gives (21,700 ÷ 21,000 − 1) × 100 ≈ 3.33%. Use it for problem sets, quick country comparisons, or scenario checks. For rigor, feed it real GDP from both years, since nominal growth mixes volume and price changes.',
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
  name: 'GDP Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/gdp-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/gdp-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/gdp-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GdpCalculatorClient faqs={FAQS} />
    </>
  );
}
