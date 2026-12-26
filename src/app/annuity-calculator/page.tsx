import type { Metadata } from 'next';
import AnnuityCalculatorClient from './AnnuityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Annuity Calculator Online — PV + Payout Amounts';
const SEO_DESC = 'Value a fixed annuity both ways: present value of a payment stream, or the periodic payout a lump sum generates, with totals.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formulas does this annuity calculator use?',
    a: 'Two textbook ones. Present Value of Payments: PV = PMT × (1 − (1+i)^−n) / i, the ordinary annuity formula with payments at the end of each period. Payout From Lump Sum solves the same equation for PMT: PMT = P·i / (1 − (1+i)^−n), the fully-amortizing payment that exactly exhausts the balance over the term — the same math as a fixed-rate loan, run in reverse.',
  },
  {
    q: 'What kind of annuity does this model — and what doesn\'t it cover?',
    a: 'It models a fixed ordinary annuity: level payments, a constant credited rate, and a defined term. Variable and indexed annuities credit market-linked returns that this cannot predict; annuity-due contracts (payments at the start of each period) pay slightly more per period; and life annuities keep paying until death rather than exhausting a fixed term. Commercial quotes also embed insurer fees and mortality credits.',
  },
  {
    q: 'Is anything I enter uploaded or saved?',
    a: 'No. All math runs inside your browser tab with plain JavaScript — your amounts, rates, and terms never touch a server, and nothing is written to storage. You can load the page and keep calculating with no server round-trips; closing the tab erases everything.',
  },
  {
    q: 'How should I choose the discount/interest rate?',
    a: 'For present value, use your opportunity cost — the return you could reasonably earn investing the lump sum elsewhere (a conservative portfolio yield, not a hoped-for one). A 5% rate says future dollars are worth about 4.9% less for every year they arrive later. For payout mode, enter the rate the annuity actually credits, net of fees; a 1% fee difference moves a 20-year payout noticeably.',
  },
  {
    q: 'When is this calculator useful in real life?',
    a: 'Valuing structured settlements or lottery prizes paid over time, comparing a pension lump-sum offer against the payment stream it replaces, sizing the monthly draw from an inherited lump sum for a fixed window, or checking whether an annuity quote\'s payout is consistent with the rate it advertises.',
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
  name: 'Annuity Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/annuity-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/annuity-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/annuity-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AnnuityCalculatorClient faqs={FAQS} />
    </>
  );
}
