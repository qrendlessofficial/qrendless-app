import type { Metadata } from 'next';
import HomeEquityLoanCalculatorClient from './HomeEquityLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Home Equity Loan Calculator Online — Borrow Limit';
const SEO_DESC = 'Free home equity loan calculator. Check your borrowing limit at 80-90% LTV, cap the loan to available equity, and see the fixed payment and total interest.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How much can I actually borrow with a home equity loan?',
    a: 'Lenders cap the combined loan-to-value — first mortgage plus the new equity loan — typically at 80%, 85%, or 90% of your home\'s value. Your maximum is value × max LTV minus the current mortgage balance. On the defaults ($450,000 home, $250,000 mortgage, 85% LTV) that is $382,500 − $250,000 = $132,500 of available equity. If you request more than that, this tool caps the loan at the available figure and shows a red warning.',
  },
  {
    q: 'How is the monthly payment calculated?',
    a: 'As a standard fixed-rate fully amortizing loan: payment = loan × i ÷ (1 − (1+i)^−n) over the term you pick — 15 years at 8% on $50,000 works out to about $477.83 per month and roughly $36,000 in total interest. Unlike a HELOC, the rate and payment are locked for the entire term, which is why the schedule is a single clean amortization.',
  },
  {
    q: 'What is the difference between a home equity loan and a HELOC?',
    a: 'A home equity loan is a one-time lump sum at a fixed rate with a fixed payment; a HELOC is a revolving credit line — usually variable-rate — that you draw from as needed, often with an interest-only draw period. Choose the loan for a single known expense (roof, debt consolidation); choose the HELOC for ongoing or unpredictable draws. This page models the lump-sum fixed version.',
  },
  {
    q: 'Does this tool check my credit or contact my lender?',
    a: 'Never. There is no property lookup, no soft credit pull, and no data transmission — the LTV math and amortization run entirely in your browser and disappear when you close the tab.',
  },
  {
    q: 'Why does my available equity differ from my home\'s appreciation?',
    a: 'Equity on paper (value minus balance) is not the same as borrowable equity, because lenders keep a safety cushion — that is the LTV cap. On the default example you have $200,000 of raw equity, but only $132,500 is accessible at 85% combined LTV. Appraisal value matters too: the lender\'s appraised figure, not a listing estimate, is what sets the cap.',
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
  name: 'Home Equity Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/home-equity-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/home-equity-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/home-equity-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HomeEquityLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
