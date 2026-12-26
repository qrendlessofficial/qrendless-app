import type { Metadata } from 'next';
import CreditCardPayoffCalculatorClient from './CreditCardPayoffCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Credit Card Payoff Calculator — Avalanche vs Snowball';
const SEO_DESC = 'Compare avalanche and snowball payoff plans across three credit cards with one monthly budget — months to debt-free, total interest, and the winning strategy.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the difference between avalanche and snowball?',
    a: 'Both strategies pay the minimum (max of 2% of the balance or $25) on every card and throw the entire budget surplus at one card, re-targeting whenever a card dies. Avalanche aims the surplus at the highest APR first — mathematically cheapest. Snowball aims it at the smallest balance first, which kills whole cards sooner and many people find easier to stick with.',
  },
  {
    q: 'How does the simulation apply payments each month?',
    a: 'Every month each card first accrues interest at APR ÷ 12 on its balance. Non-target cards then receive their minimum payment, and the leftover budget (your budget minus what the minimums actually consumed) pays the target card. The order is re-evaluated every month, and a freed-up minimum automatically rolls into the surplus.',
  },
  {
    q: 'Why can avalanche win by hundreds of dollars on the same budget?',
    a: 'Interest accrues proportionally to each card\u2019s rate. Directing every spare dollar at the highest-APR balance removes debt from the most expensive bucket first, so less interest compounds overall. With a $300 budget on typical cards the gap versus snowball is often $500–$1,000 — snowball\u2019s advantage is psychological, not financial.',
  },
  {
    q: 'Does anything I enter get sent to a server?',
    a: 'No — all simulation runs locally in your browser. Card balances and APRs stay on your device and are never transmitted, stored, or logged anywhere.',
  },
  {
    q: 'What are the limits of this estimate?',
    a: 'It assumes fixed APRs, a constant monthly budget, minimums of 2% with a $25 floor, and monthly compounding — no late fees, balance-transfer promos, new purchases, or credit-score effects. If the budget cannot cover the interest being charged, the tool shows a red failure state instead of pretending the debt is payable.',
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
  name: 'Credit Cards Payoff Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/credit-card-payoff-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/credit-card-payoff-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/credit-card-payoff-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CreditCardPayoffCalculatorClient faqs={FAQS} />
    </>
  );
}
