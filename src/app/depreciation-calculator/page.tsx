import type { Metadata } from 'next';
import DepreciationCalculatorClient from './DepreciationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Depreciation Calculator Online — 3 Methods, Year by Year';
const SEO_DESC = 'Build a year-by-year depreciation schedule with straight line, declining balance, or sum-of-years-digits and see the book value every year.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formulas does each depreciation method use?',
    a: 'Straight line spreads (cost − salvage) evenly: a $50,000 asset with $5,000 salvage over 5 years costs $9,000 per year. Declining balance applies (factor ÷ life) to the remaining book value each year — 40% per year at a 2× factor over 5 years. Sum-of-years-digits weights each year by its remaining life divided by the digit sum (5+4+3+2+1 = 15).',
  },
  {
    q: 'Why does the declining balance stop at (or just above) the salvage value?',
    a: 'A pure declining-balance curve never quite reaches the salvage floor on its own. This calculator clamps any year\u2019s charge that would push the book value below the salvage floor, so depreciation never overshoots it — when the curve would cross the floor (as a 2\u00d7 factor over 5 years does), the final charge is trimmed to land exactly on salvage; schedules that stay above the floor simply end just above it. Real book schedules often switch to straight line near the end — run the straight-line mode to compare.',
  },
  {
    q: 'Is any of my asset data uploaded or saved?',
    a: 'No. Cost, salvage, useful life, and the whole schedule are computed entirely in your browser — nothing is transmitted, stored, or logged anywhere. The table and chart live only on your screen.',
  },
  {
    q: 'Which depreciation method should I choose?',
    a: 'Straight line suits assets that wear evenly, like furniture or buildings. Declining balance front-loads expense for vehicles and tech that lose most value early. Sum-of-years-digits sits between the two. Note that tax regimes (like US MACRS) use their own tables — this tool produces book/planning schedules, not tax filings.',
  },
  {
    q: 'Can I model a mid-year placed-in-service date?',
    a: 'Not directly — schedules run in whole years starting at year 1. For an asset placed in service mid-year, halve year 1 manually and extend into the following year, or run the tool twice for adjacent fiscal years and allocate the charges to each period.',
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
  name: 'Depreciation Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/depreciation-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/depreciation-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/depreciation-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DepreciationCalculatorClient faqs={FAQS} />
    </>
  );
}
