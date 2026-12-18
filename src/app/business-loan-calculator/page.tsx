import type { Metadata } from 'next';
import BusinessLoanCalculatorClient from './BusinessLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Business Loan Calculator Online — Fees, APR & Cost';
const SEO_DESC =
  'Work out a business loan monthly payment, total interest, closing-fee-inclusive APR and total cost of financing, with a year-by-year schedule. All math runs locally.';

const FAQS = [
  {
    q: 'How does the calculator compute the business loan APR?',
    a: 'Closing fees reduce the capital you actually deploy: borrow $250,000 with $2,000 of fees and only $248,000 reaches the business. The APR is the rate that equates the full payment stream to that reduced amount, found by bisection on the annuity present-value formula — the same logic regulators use for fee-inclusive APR.',
  },
  {
    q: 'Which fees should I enter here?',
    a: 'One-time, up-front charges: origination or underwriting fees, closing costs, packaging fees and guarantees. Do NOT include ongoing costs like annual servicing fees, late fees or prepayment penalties — those are outside a standard amortizing model.',
  },
  {
    q: 'Why is the APR higher than the stated interest rate?',
    a: 'Because the stated rate is applied to the full principal while the APR is priced against the smaller net proceeds. The shorter the term, the more a fixed dollar fee inflates the APR — a $2,000 fee on a 1-year loan adds far more APR than on a 10-year loan.',
  },
  {
    q: 'Does anything I type get sent to a server?',
    a: 'No. Every figure stays in your browser tab — the calculations are plain local JavaScript with zero network requests, so sensitive financing terms never leave your machine.',
  },
  {
    q: 'How can I use this for loan shopping?',
    a: 'Run each offer with its true amount, rate and fee stack, then compare the APR column and the total cost bar — not the monthly payment. A lower payment over a longer term usually means more total interest even at the same rate.',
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
  name: 'Business Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/business-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/business-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/business-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BusinessLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
