import type { Metadata } from 'next';
import AmortizationCalculatorClient from './AmortizationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Amortization Calculator Online — Full Loan Breakdown';
const SEO_DESC = 'Free amortization calculator. Enter loan amount, rate, and term to see the monthly payment, total interest, and a year-by-year principal vs interest table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why do early payments go mostly to interest?',
    a: 'Amortization front-loads interest: each month the interest charge is the remaining balance times the monthly rate, and the balance is largest at the very start. On the default $300,000 loan at 6.5% for 30 years, the first payment is about $1,625 interest and only $271 principal. The interest share shrinks every month as the balance falls, and the split does not flip to mostly principal until roughly year 20.',
  },
  {
    q: 'What happens if I add an extra monthly principal payment?',
    a: 'The extra amount is applied straight to principal after your regular payment, so the balance drops faster and every later interest charge is smaller. Enter $100 in the extra principal field and you will see the payoff shorten and total interest fall by tens of thousands of dollars — the schedule below recalculates year by year exactly like a lender would apply it.',
  },
  {
    q: 'Does this amortization table include taxes, insurance, or escrow?',
    a: 'No. This calculator models pure principal and interest on a fixed-rate loan, which is what the amortization schedule itself is made of. Property taxes, homeowners insurance, HOA dues, and PMI are collected in the same monthly check but do not amortize — use a full mortgage or FHA calculator for the all-in payment.',
  },
  {
    q: 'Is my loan information private?',
    a: 'Yes. Every calculation runs entirely in your browser using plain JavaScript math — your loan amount, rate, and any extra payments are never sent to a server, stored, or shared.',
  },
  {
    q: 'What is this amortization schedule useful for in practice?',
    a: 'Comparing a 15-year versus 30-year term side by side, checking a lender\'s Loan Estimate against an independent calculation, planning how extra payments shorten payoff, and seeing exactly when you cross milestones like 20% equity where PMI can usually be dropped.',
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
  name: 'Amortization Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/amortization-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/amortization-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/amortization-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AmortizationCalculatorClient faqs={FAQS} />
    </>
  );
}
