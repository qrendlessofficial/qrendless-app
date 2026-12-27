import type { Metadata } from 'next';
import PersonalLoanCalculatorClient from './PersonalLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Personal Loan Calculator Online — Payment & True APR';
const SEO_DESC =
  'Estimate a personal loan monthly payment, total interest and the fee-inclusive APR, with a year-by-year balance table. Runs entirely in your browser.';

const FAQS = [
  {
    q: 'How is the fee-inclusive APR different from the interest rate?',
    a: 'The interest rate prices the loan itself; the APR prices what you actually received. An origination fee is deducted from the proceeds, so you borrow $15,000 but receive maybe $14,850 — while still repaying the full payment stream. Solving APR = the rate that equates those payments to the smaller amount received (here via bisection on the annuity formula) captures that hidden cost.',
  },
  {
    q: 'How is the origination fee applied in this calculator?',
    a: 'The fee is charged up front and deducted from the money you receive — it is not added to the balance you pay interest on. The monthly payment is computed on the full requested amount, and the APR reflects the fee\u2019s effect on your effective proceeds.',
  },
  {
    q: 'What does the yearly summary table show?',
    a: 'Each row aggregates twelve months of the amortization schedule: principal retired, interest paid that year, and the balance remaining at year end. Early rows are interest-heavy; the split flips as the balance falls.',
  },
  {
    q: 'Is any of my loan data uploaded or stored?',
    a: 'Nothing leaves your device. The math runs locally in your browser tab with no network calls, cookies or history — close the tab and every figure you typed is gone.',
  },
  {
    q: 'When is a personal loan a sensible tool?',
    a: 'Commonly for consolidating higher-APR credit card debt into one fixed payment, covering a large one-time expense with a known payoff date, or refinancing. Compare the fee-inclusive APR (not just the headline rate) against your alternatives before committing.',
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
  name: 'Personal Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/personal-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/personal-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/personal-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PersonalLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
