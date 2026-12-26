import type { Metadata } from 'next';
import AverageReturnClient from './AverageReturnClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Average Return Calculator Online — Arithmetic vs Geometric';
const SEO_DESC =
  'Compute the arithmetic mean, geometric mean, volatility, and cumulative growth of a list of yearly returns — instantly in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the difference between arithmetic and geometric average return?',
    a: 'The arithmetic mean is the simple sum of yearly returns divided by the count. The geometric mean compounds them: (product of (1 + r))^(1/n) − 1. Only the geometric mean reflects what an actual dollar balance would do over the period, because losses and gains compound multiplicatively.',
  },
  {
    q: 'Why is the geometric mean always lower than the arithmetic mean?',
    a: 'Volatility drag. A −50% year needs a +100% year just to break even, so big swings pull the compounded result below the simple average. The gap grows with the standard deviation of the returns — roughly by σ²/2 per year for small σ. The calculator shows a warning chip whenever the arithmetic figure overstates the compounded one.',
  },
  {
    q: 'Does anything I type leave my device?',
    a: 'No. The parsing, averaging, and compounding all run as plain JavaScript in your browser session. Your return series is never uploaded, logged, or stored anywhere — refresh the page and it is gone.',
  },
  {
    q: 'How should I interpret the standard deviation figure?',
    a: 'It is the population standard deviation of the yearly returns you entered, in percentage points. It measures how widely the individual years swing around the arithmetic mean — a rough proxy for risk. Two series with the same average can end with very different balances, and the standard deviation is usually why.',
  },
  {
    q: 'When would I use this calculator?',
    a: 'Sanity-checking a fund fact sheet that only quotes the average annual return, comparing an erratic strategy against a smoother one, or teaching the difference between the average of returns and the return of an average — e.g. pasting in 10 years of portfolio returns to see the compounded result of $10,000.',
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
  name: 'Average Return Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/average-return-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/average-return-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/average-return-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AverageReturnClient faqs={FAQS} />
    </>
  );
}
