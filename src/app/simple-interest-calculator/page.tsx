import type { Metadata } from 'next';
import SimpleInterestCalculatorClient from './SimpleInterestCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Simple Interest Calculator Online — Year-by-Year Table';
const SEO_DESC = 'Compute simple interest I = P×r×t: total interest, final balance, flat daily rate, and a year-by-year table from principal, rate, and years plus months.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What is the simple interest formula?', a: 'I = P × r/100 × t, where P is principal, r the annual rate in percent, and t the term in years. The calculator accepts years plus optional extra months (12 months = 1.0 years) so a 30-month loan is t = 2.5. Total to repay = principal + interest.' },
  { q: 'Why is every year of the table the same amount?', a: 'Simple interest never reinvests: each year earns exactly P × r/100 regardless of what has already accrued. That is why the per-year bars are perfectly flat — 5% on $10,000 pays $500 in year 1 and also $500 in year 10. Compounding would make later bars taller.' },
  { q: 'How is the daily interest figure computed?', a: 'Daily interest = P × r/100 ÷ 365, a flat per-day accrual used for payoff quotes and partial months. At the defaults ($10,000 at 5%) it is $1.37 per day. Lenders may use 360-day or exact-day conventions, so real payoff letters can differ by a few cents.' },
  { q: 'When is simple interest actually used in real life?', a: 'Auto loans (US precomputed contracts), short-term personal loans, many bonds and coupons, legal judgment interest, and classroom finance problems all use simple interest. Mortgages and savings accounts are almost always compound, so this tool is the wrong fit for those.' },
  { q: 'Does anything I type get uploaded?', a: 'Nothing leaves your device. The arithmetic is plain JavaScript executed in your browser tab — no network calls, no analytics on the inputs, no saved history. Close the page and every number is gone.' },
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
  name: 'Simple Interest Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/simple-interest-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/simple-interest-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/simple-interest-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SimpleInterestCalculatorClient faqs={FAQS} />
    </>
  );
}
