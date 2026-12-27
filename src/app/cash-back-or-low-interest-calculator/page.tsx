import type { Metadata } from 'next';
import CashBackOrLowInterestCalculatorClient from './CashBackOrLowInterestCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Cash Back or Low Interest Calculator Online — Car Deal';
const SEO_DESC = 'Compare dealer financing offers: a cash rebate at a higher APR against a low APR on the full price, with monthly payments, total cost, and the break-even month.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How are the two financing offers compared?', a: 'Option A finances price − rebate at the higher APR; Option B finances the full price at the low APR. Each payment comes from the standard amortizing formula P·i ÷ (1 − (1+i)^−n). The total cost is payment × term for each, and the cheaper option wins on total dollars out the door — the rebate is already reflected in Option A\'s smaller loan.' },
  { q: 'What does the break-even month mean?', a: 'It is the first month where the cumulative cost of keeping the rebate loan (payments made + remaining payoff balance) exceeds the low-APR loan. If you sell or pay off the car before that month, the rebate wins; keep the loan past it and the low APR wins. When the tool reports no break-even, the rebate option is cheaper at every point in the term.' },
  { q: 'Why does the rebate usually win on short holds?', a: 'The rebate shrinks the principal on day one, so you owe $3,000 less immediately. The low APR\'s advantage is interest saved over time — it accumulates month by month. Short ownership never gives the low rate enough months to catch up, which is exactly what the break-even month quantifies.' },
  { q: 'Does this account for taxes on the rebate or gap insurance?', a: 'No. In some states sales tax is computed before the rebate (raising the effective cost of the rebate path) and some lenders cap how rebates interact with incentives. The comparison also assumes both loans carry the same fees. Check your state\'s tax treatment — it can shift the answer by a few hundred dollars.' },
  { q: 'Is any of this sent to a server?', a: 'No. All payment and break-even math runs in your browser with plain JavaScript — no network requests, no storage, no tracking. The numbers disappear when you close the tab.' },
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
  name: 'Cash Back or Low Interest Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/cash-back-or-low-interest-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/cash-back-or-low-interest-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/cash-back-or-low-interest-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CashBackOrLowInterestCalculatorClient faqs={FAQS} />
    </>
  );
}
