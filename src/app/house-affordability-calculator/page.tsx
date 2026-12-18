import type { Metadata } from 'next';
import HouseAffordabilityCalculatorClient from './HouseAffordabilityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free House Affordability Calculator Online — 28/36 Rule Estimator';
const SEO_DESC = 'Estimate how much house you can afford from income, debts, down payment, and DTI caps. Shows max price, loan amount, and the monthly P&I budget.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the 28/36 rule determine what I can afford?', a: 'Lenders cap two ratios: housing costs (mortgage P&I + tax + insurance + HOA) at 28% of gross monthly income (front-end), and all debt including housing at 36% (back-end). The calculator computes both ceilings, takes the lower one, subtracts your estimated tax/insurance/HOA, and converts the remaining P&I budget into a loan amount.' },
  { q: 'How is the loan amount derived from a monthly P&I budget?', a: 'It inverts the standard amortizing payment formula: loan = P&I × (1 − (1+i)^−n) ÷ i, where i is the monthly rate (APR ÷ 12) and n is the number of monthly payments. That is the exact present value of the payment stream, so a $1,750 P&I budget at 6.5% for 30 years supports roughly a $277,000 loan.' },
  { q: 'Why did my budget follow the front-end cap instead of the back-end?', a: 'Whichever ceiling is lower binds. With low existing debts the 28% front-end usually limits you; with a car loan and credit card minimums the 36% back-end can bite first. The result card labels which cap is binding so you know whether paying off debt actually raises your budget.' },
  { q: 'What costs does this estimate leave out?', a: 'It excludes closing costs (2-5% of price), mortgage insurance below 20% down, moving costs, and utilities. Property tax, insurance, and HOA are approximated with a single monthly figure — check actual rates for your area, since a $150 error per month swings the affordable price by roughly $25,000.' },
  { q: 'Is my income or debt information sent anywhere?', a: 'No. Every calculation runs locally in your browser using plain JavaScript math — nothing is uploaded, logged, or stored on a server. Close the tab and the numbers are gone.' },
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
  name: 'House Affordability Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/house-affordability-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/house-affordability-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/house-affordability-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HouseAffordabilityCalculatorClient faqs={FAQS} />
    </>
  );
}
