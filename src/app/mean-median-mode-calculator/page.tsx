import type { Metadata } from 'next';
import MeanMedianModeCalculatorClient from './MeanMedianModeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mean Median Mode Calculator Online — Full Stats';
const SEO_DESC = 'Paste a list of numbers to get mean, median, mode (multimodal-aware), range, min, max, quartiles Q1/Q3, and IQR, with sorted data and a live value chart.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'When should I trust the median over the mean?',
    a: 'The mean divides the sum by the count, so a few extreme values drag it — one billionaire in a room moves the mean income enormously while the median barely shifts. With the default set (9 to 20) the mean 13.78 sits above the median 12, a mild right skew. For skewed data like incomes, response times, or house prices, report the median.',
  },
  {
    q: 'How is the mode determined, and what if there is none?',
    a: 'The mode is the most frequent value. If several values tie for the highest frequency you get a multimodal answer like "12, 15 (multimodal)". If every value appears exactly once — all frequencies equal 1 — the honest answer is "no mode", which is what this calculator reports rather than pretending every value is a mode.',
  },
  {
    q: 'Is my data set uploaded?',
    a: 'No. Your numbers are parsed and analyzed in memory by your own browser — nothing is transmitted, saved, or logged, and a refresh wipes everything.',
  },
  {
    q: 'Why do quartiles differ between calculators?',
    a: 'There are several quartile conventions. This tool uses the simple "median of the halves" (exclusive) method: for an odd count the overall median is excluded from both halves before taking their medians. Excel\'s QUARTILE.INC or the "include the median" method can give different Q1/Q3 for small odd-sized sets — the difference vanishes as n grows.',
  },
  {
    q: 'What can I analyze with it?',
    a: 'Class grades, sales order values, page-load times, sensor or lab readings, sports statistics — any list where you need a five-number summary (min, Q1, median, Q3, max), central tendency, and spread (IQR, range) in one shot.',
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
  name: 'Mean, Median, Mode, Range Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mean-median-mode-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mean-median-mode-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mean-median-mode-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MeanMedianModeCalculatorClient faqs={FAQS} />
    </>
  );
}
