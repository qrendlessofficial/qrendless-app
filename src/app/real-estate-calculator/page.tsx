import type { Metadata } from 'next';
import RealEstateCalculatorClient from './RealEstateCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Real Estate Calculator Online — ROI Through Exit';
const SEO_DESC = 'Model a full real estate hold: cash flow, cap rate, and cash-on-cash while you own, then sale value, remaining loan, selling costs, total profit, and annualized ROI.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is total profit computed at the exit?', a: 'Total profit = net equity at sale − cash you put in + cumulative cash flow during the hold. Net equity = future value (price × (1 + appreciation)^N) − remaining loan balance − selling costs (% of sale value). Cash in = down payment + closing costs. Negative cash-flow years subtract from profit; positive ones add.' },
  { q: 'What is the difference between total ROI and annualized ROI?', a: 'Total ROI is the whole profit divided by cash invested — 73% over ten years, say. Annualized ROI converts that to the compound rate you actually earned per year (the CAGR of your invested cash), which is the number you can compare directly against stocks or bonds. A 73% ten-year return is only about 5.7% per year.' },
  { q: 'Why are selling costs 7% by default?', a: 'It approximates the full exit friction: roughly 5-6% in agent commissions split between sides plus 1-2% in transfer taxes, title, and concessions. If you sell FSBO or to an investor, drop it — but never model an exit at 0%; closing costs exist even in cash sales.' },
  { q: 'Does the loan balance use exact amortization?', a: 'Yes. The remaining balance at sale comes from a full month-by-month amortization schedule at your rate and term, so a 10-year hold on a 30-year loan shows the true unpaid balance — not a straight-line approximation that would overstate mid-hold equity.' },
  { q: 'Is any of my deal data transmitted?', a: 'No. Every number is computed inside your browser session with plain JavaScript. There is no backend, no storage, and no network call involved — the model resets when you leave the page.' },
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
  name: 'Real Estate Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/real-estate-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/real-estate-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/real-estate-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RealEstateCalculatorClient faqs={FAQS} />
    </>
  );
}
