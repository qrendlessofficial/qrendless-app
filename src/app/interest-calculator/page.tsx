import type { Metadata } from 'next';
import InterestCalculatorClient from './InterestCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Interest Calculator Online — Simple vs Compound Growth';
const SEO_DESC = 'Free interest calculator comparing simple interest with compound growth at two rates across annual, quarterly, monthly, daily, or continuous compounding.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is simple interest different from compound interest?', a: 'Simple interest is linear: interest = principal × rate × years, and it never earns interest on itself. Compound interest reinvests each period, so the balance grows geometrically: principal × (1 + r/n)^(n×t). Over 10 years at 5%, $10,000 earns $5,000 with simple interest but about $6,470 compounded monthly.' },
  { q: 'What does the compounding frequency actually change?', a: 'The frequency n determines how often interest is added to the balance. Annual (n=1) adds it once a year; quarterly (4), monthly (12), and daily (365) add it progressively more often, so the effective return rises slightly each time — $10,000 at 5% for 10 years grows to $16,289 annually but $16,487 daily. Continuous compounding uses Pe^(rt), the mathematical limit.' },
  { q: 'Why compare two rates side by side?', a: 'Most real decisions come down to choosing between offers — a 5% savings account versus a 7% index fund, or two loan quotes. Running rate A and rate B through the same compounding schedule shows the exact dollar gap at the end of the term, which is far more persuasive than percentages alone.' },
  { q: 'Do taxes and inflation affect these numbers?', a: 'The calculator shows gross, pre-tax interest in nominal dollars. Taxes on interest income and inflation reduce the real return, and withdrawals or extra deposits are not modeled — the math assumes a single deposit that sits untouched for the whole term.' },
  { q: 'Is my financial data sent anywhere?', a: 'No. Every calculation runs locally in your browser with plain JavaScript math. Your principal, rates, and results are never uploaded, stored, or logged — everything runs locally in your browser once loaded.' },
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
  name: 'Interest Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/interest-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/interest-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/interest-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <InterestCalculatorClient faqs={FAQS} />
    </>
  );
}
