import type { Metadata } from 'next';
import InvestmentClient from './InvestmentClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Investment Calculator Online — Nominal vs Real Future Value';
const SEO_DESC =
  'Grow an initial investment with monthly contributions, subtract fee drag, adjust for inflation, and compare nominal vs real future value with a yearly table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How are fees and inflation applied here?',
    a: 'Fees are subtracted from your return first: net return = gross return − expense ratio, so an 8% fund with 0.5% fees compounds at 7.5%. Inflation is applied only at the end — real FV = nominal FV ÷ (1 + inflation)^years — which converts the final balance into today\u2019s purchasing power rather than modeling rising contributions.',
  },
  {
    q: 'Why does the fee number look so small but cost so much?',
    a: 'Fees compound against you every single month, the mirror image of returns compounding for you. 0.5% a year on a 20-year plan quietly removes five figures from the final balance — that is why the calculator keeps the fee input visible instead of burying it in the rate.',
  },
  {
    q: 'Does my financial information get stored or shared?',
    a: 'No. Every projection is computed locally in your browser the moment you type — balances, contributions, and rates are never uploaded, logged, or persisted beyond the open tab.',
  },
  {
    q: 'What are the limits of this projection?',
    a: 'It assumes a constant return every month, which real markets never deliver; it does not model taxes on gains or dividends; and inflation-adjusting only the final balance slightly overstates real results when your contributions rise with salary over time. Use the real FV figure as a conservative planning anchor, not a promise.',
  },
  {
    q: 'When would I use this over a plain future value tool?',
    a: 'When costs and purchasing power matter — comparing an expensive fund against a cheap index fund, sanity-checking a 401(k) trajectory in today\u2019s dollars, or seeing whether a $500/month plan for 20 years actually funds the retirement you have in mind after fees and inflation.',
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
  name: 'Investment Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/investment-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/investment-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/investment-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <InvestmentClient faqs={FAQS} />
    </>
  );
}
