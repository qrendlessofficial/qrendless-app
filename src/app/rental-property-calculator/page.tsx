import type { Metadata } from 'next';
import RentalPropertyCalculatorClient from './RentalPropertyCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Rental Property Calculator Online — Cap Rate & CoC';
const SEO_DESC = 'Analyze any rental deal: mortgage payment, NOI, cap rate, monthly cash flow, cash invested, and cash-on-cash return after vacancy and operating costs.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How are the five metrics defined?', a: 'Loan = price × (1 − down%); closing costs are paid in cash at purchase and counted in cash invested (they are not financed into the loan). NOI = effective gross income (rent × 12 × (1 − vacancy) + other income) minus operating expenses (maintenance, management, tax, insurance, HOA). Cap rate = NOI ÷ price. Cash flow = collected rent − monthly opex − P&I. Cash invested = down payment + closing costs. Cash-on-cash = annual cash flow ÷ cash invested.' },
  { q: 'Why is the cap rate divided by price rather than total invested?', a: 'Convention. Cap rate is a property-level, all-cash metric — it answers "what does the building itself earn?" independent of financing. That is why it uses the purchase price in the denominator. Your financing-adjusted return is the cash-on-cash figure, which uses down payment + closing costs. Lenders and appraisers quote cap rates on price for comparables.' },
  { q: 'What vacancy and maintenance numbers are realistic?', a: 'Single-family rentals commonly run 5-8% vacancy (one month empty every 1-2 years) and 8-12% of rent for maintenance and repairs, with another 8-12% for management if you use an agent. Self-managing lets you set management to 0% — but do not set maintenance to 0; roofs and HVAC do not care.' },
  { q: 'My default example shows negative cash flow — is that wrong?', a: 'No, it is honest. At 7% rates many financed single-family deals are near break-even or negative while still building equity through amortization and appreciation. The metric cards render negative cash flow and cash-on-cash in red; raise rent, cut the rate, increase the down payment, or find a lower-priced property to flip them positive.' },
  { q: 'Do my deal numbers leave my browser?', a: 'Never. The analysis is plain client-side JavaScript — no network requests, no server storage, no analytics on your figures. Refresh and everything resets.' },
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
  name: 'Rental Property Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/rental-property-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/rental-property-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/rental-property-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RentalPropertyCalculatorClient faqs={FAQS} />
    </>
  );
}
