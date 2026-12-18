import type { Metadata } from 'next';
import CollegeCostCalculatorClient from './CollegeCostCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free College Cost Calculator Online — Savings Gap Plan';
const SEO_DESC =
  'Project future college costs with inflation, grow your existing savings and monthly contributions, and see the gap plus the monthly contribution that closes it.';

const FAQS = [
  {
    q: 'How are future college costs projected?',
    a: 'Today\u2019s annual cost is inflated forward: future annual = cost × (1 + inflation)^years until enrollment, and each subsequent college year grows by inflation again. College tuition has historically run 4–6% above general CPI, so the 5% default is a reasonable middle ground.',
  },
  {
    q: 'How is the projected savings amount computed?',
    a: 'Your existing savings grow as a lump sum at the investment return (FV = PV·(1+i)^n), and monthly contributions compound as an ordinary annuity — contributions made at the end of each month. Both use the monthly rate (return ÷ 12) over the months until enrollment.',
  },
  {
    q: 'What does the "required monthly" figure mean?',
    a: 'It is the level monthly contribution needed so your savings reach the projected 4-year cost exactly at enrollment, solved from the future-value-of-annuity formula: required = gap × i / ((1+i)^n − 1). If your current plan already covers the cost, the card shows your surplus instead.',
  },
  {
    q: 'Does anything I enter get uploaded?',
    a: 'No — the projection runs entirely in your browser using local JavaScript. Your family\u2019s savings figures and college plans never touch a server.',
  },
  {
    q: 'Should I aim to cover 100% of the projected cost?',
    a: 'Many families plan to cover a share and let student loans, scholarships, work-study or grandparent gifts fill the rest. A common rule is to save one-third of the projected cost and treat the gap calculator\u2019s "required monthly" as the figure for full coverage, then decide your own target percentage.',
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
  name: 'College Cost Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/college-cost-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/college-cost-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/college-cost-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CollegeCostCalculatorClient faqs={FAQS} />
    </>
  );
}
