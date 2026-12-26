import type { Metadata } from 'next';
import DebtConsolidationCalculatorClient from './DebtConsolidationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Debt Consolidation Calculator Online — Savings Check';
const SEO_DESC =
  'Compare your current debts paid over the same term against one consolidation loan: payment, total interest, fees and the exact savings or extra cost. Runs entirely in your browser.';

const FAQS = [
  {
    q: 'How does the calculator compare consolidation against keeping my debts?',
    a: 'Both scenarios run over the exact same term (5 years by default). Your current debts are each amortized at their own APR over that term, and the consolidation loan is amortized at its rate. Comparing total interest on identical timelines isolates the rate-and-fee effect from any term-shortening effect.',
  },
  {
    q: 'Why compare over the same 60 months instead of each debt\u2019s real payoff?',
    a: 'Credit card minimum payments never amortize on a fixed schedule, so "what you pay now" has no single answer. Pinning both sides to the same 60 months answers the cleaner question: if I\u2019m done in 5 years either way, does consolidating cost less?',
  },
  {
    q: 'What about the 0% APR card in the debt list?',
    a: 'At 0% interest the payment is simply the balance divided by the months — $3,000 over 60 months is $50/month with zero interest. Consolidating that debt at 12% would lose money on it, which is exactly the kind of trade the verdict card exposes.',
  },
  {
    q: 'Is anything I enter sent to your servers?',
    a: 'No. The comparison is computed entirely in your browser with local JavaScript. Your balances and rates never leave the page — no uploads, no storage, no cookies.',
  },
  {
    q: 'When does debt consolidation actually make sense?',
    a: 'When the blended interest of your existing debts clearly exceeds the consolidation rate plus fees, and you won\u2019t re-run up the cleared cards. If the verdict shows savings near zero or negative, a rate-reduction call to your lenders or a longer runway on the avalanche method may beat a new loan.',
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
  name: 'Debt Consolidation Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/debt-consolidation-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/debt-consolidation-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/debt-consolidation-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DebtConsolidationCalculatorClient faqs={FAQS} />
    </>
  );
}
