import type { Metadata } from 'next';
import InflationClient from './InflationClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Inflation Calculator Online — Buying Power & Future Prices';
const SEO_DESC =
  'Convert money between years at an assumed inflation rate, project what prices become over time, and see how long inflation takes to double them.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formulas does the inflation calculator use?',
    a: 'Buying power: equivalent value = amount × (1 + r)^(toYear − fromYear), and purchasing power lost = 1 − amount ÷ equivalent. Future price: price × (1 + r)^years. Years to double = ln(2) ÷ ln(1 + r) — the same compounding math as finance, applied to prices. The rate is whatever you enter, so you can use a historical decade average, a forward assumption, or a single country\u2019s CPI trend.',
  },
  {
    q: 'What inflation rate should I use?',
    a: 'The US long-run average has been roughly 3% per year over the past century, and the Federal Reserve targets 2%. For precision, pull the actual CPI-U all-items index for your two years from the Bureau of Labor Statistics (bls.gov) and derive the compound annual rate between them — this tool\u2019s default 2.5% sits between those anchors.',
  },
  {
    q: 'Does anything I enter get transmitted or stored?',
    a: 'No. All compounding runs locally in your browser with plain JavaScript — amounts, years, and rates never leave your device, and nothing persists after the tab closes.',
  },
  {
    q: 'Why doesn\u2019t this use actual CPI data automatically?',
    a: 'Live CPI feeds need a network call, which would compromise the tool\u2019s fully on-device behavior, and official CPI revisions make single-source figures brittle. Letting you enter the rate keeps the math transparent: the results are exactly (1 + r)^n, no hidden adjustments — and it works for any country\u2019s inflation history, not just the US.',
  },
  {
    q: 'How do I interpret "purchasing power lost"?',
    a: 'It is the share of value inflation erases over the period: $100 from 2000 is worth $185.39 in 2025 money, so a 2025 dollar buys only about 53.9% of what a 2000 dollar bought — 46.1% of purchasing power gone. The years-to-double figure puts it in perspective: at 2.5%, prices double roughly every 28 years.',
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
  name: 'Inflation Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/inflation-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/inflation-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/inflation-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <InflationClient faqs={FAQS} />
    </>
  );
}
