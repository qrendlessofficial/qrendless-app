import type { Metadata } from 'next';
import PaybackPeriodClient from './PaybackPeriodClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Payback Period Calculator Online — Simple & Discounted';
const SEO_DESC =
  'Work out simple and discounted payback periods in years and months, with a cumulative discounted cashflow table showing exactly when you break even.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the payback period computed?',
    a: 'Cashflows are accumulated year by year starting from the negative initial outlay. The payback point is the year where the running total crosses zero, with fractional interpolation inside that year: if $20,000 of a $25,000 inflow is still needed when the year begins, the payback lands at that year minus 1 plus 20,000/25,000. This tool reports the result as years and months.',
  },
  {
    q: 'Why is the discounted payback always longer than the simple one?',
    a: 'Discounting shrinks each future inflow to its present value before accumulating, so the running total climbs more slowly and crosses zero later. The gap between the two figures is a direct measure of how much the time value of money costs this project — a big gap on a long project means most of the recovery happens far in the future.',
  },
  {
    q: 'Does anything I enter get uploaded or saved?',
    a: 'No. The discounting, accumulation, and interpolation all run locally in your browser session — nothing is transmitted, cached remotely, or written to storage. Closing the tab erases everything.',
  },
  {
    q: 'What are the limits of payback as a metric?',
    a: 'Payback ignores everything after the break-even point, so a project that repays quickly and then stalls can outrank one that repays later and earns for a decade. It is a liquidity and risk gauge, not a profitability measure — pair it with NPV or IRR before committing capital, and note the tool flags when inflows never repay the outlay.',
  },
  {
    q: 'When do I actually use this?',
    a: 'Screening equipment purchases, energy retrofits, or small business investments where recovering the cash quickly matters more than squeezing maximum return — e.g. comparing a $80,000 machine against a $120,000 one to see which recoups its cost sooner in today\u2019s dollars.',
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
  name: 'Payback Period Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/payback-period-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/payback-period-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/payback-period-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PaybackPeriodClient faqs={FAQS} />
    </>
  );
}
