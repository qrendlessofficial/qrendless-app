import type { Metadata } from 'next';
import FinanceClient from './FinanceClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Finance Calculator Online — TVM Solver (N, I%, PV, PMT, FV)';
const SEO_DESC =
  'Solve any time-value-of-money variable — periods, rate, present value, payment, or future value — from the other four with the standard TVM equation.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the sign convention for PV, PMT, and FV?',
    a: 'Cash you pay out is negative; cash you receive is positive. Borrowing $20,000 means PV = +20,000 (you receive it), and making a $400 monthly payment means PMT = −400 (you pay it). The solver enforces the standard equation PV(1+i)^N + PMT·((1+i)^N−1)/i + FV = 0 with end-of-period payments, so entering all values positive will produce a sign-flipped or unsolvable result.',
  },
  {
    q: 'How does the solver find N and the interest rate?',
    a: 'The closed-form variables (PV, PMT, FV) come from algebraic rearrangement of the TVM equation. N is found by iterating the balance period by period — PV growing at i with PMT added at the end of each period — until it reaches −FV, interpolating the final partial period, capped at 1,200 periods. I% uses bisection on the full equation between −99% and 500% per period, where the balance crosses zero exactly once.',
  },
  {
    q: 'Is anything I enter uploaded or logged?',
    a: 'No. The whole solver is client-side JavaScript running in your browser — the five TVM values never leave your device, and nothing is stored when you close the tab.',
  },
  {
    q: 'Why do my results differ slightly from my bank\u2019s figures?',
    a: 'Banks use day-count conventions (actual/365, 30/360), rounding rules, and payment-date effects this textbook solver does not model; some also quote APR versus effective annual rate. Compounding frequency here is exact — 12, 4, or 1 periods per year with end-of-period payments — which is the standard basis financial calculators like the BA II Plus use.',
  },
  {
    q: 'What can I actually solve for with this?',
    a: 'Loan sizing (PV), the payment a loan or savings plan requires (PMT), how long money needs to compound (N), the true rate implied by a deal (I%), and the balance after a plan runs its course (FV) — e.g. finding that $20,000 at 6% with $400/month payments leaves a $931 surplus after 5 years.',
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
  name: 'Finance Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/finance-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/finance-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/finance-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <FinanceClient faqs={FAQS} />
    </>
  );
}
