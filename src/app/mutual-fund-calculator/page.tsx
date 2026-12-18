import type { Metadata } from 'next';
import MutualFundCalculatorClient from './MutualFundCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mutual Fund Calculator Online — Growth Net of Fees';
const SEO_DESC = 'Project a mutual fund or SIP net of its expense ratio: future value, total invested, gain, and the dollar cost of fees versus the same gross-return path.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator handle the expense ratio?', a: 'It subtracts the expense ratio from the gross return — a 8% fund with a 0.75% expense ratio compounds at 7.25% net — then projects the future value of the initial investment plus every monthly SIP payment at that net rate. The gross-return projection runs in parallel so the fee drag is priced in dollars, not just basis points.' },
  { q: 'Is deducting the expense ratio from the return accurate?', a: 'For long horizons it is the standard and well-behaved approximation. Fees accrue daily on assets-under-management, which compounds to nearly the same effect as a constant annual drag on the return. Fund prospectuses themselves report after-fee performance this way, so net = gross − expense matches how your statements will look.' },
  { q: 'What is the SIP contribution timing?', a: 'Monthly contributions are modeled as end-of-month deposits into the fund, the ordinary-annuity convention that matches how most automatic investment plans execute — money is debited, then bought, then grows. $500/month over 15 years is $90,000 of principal before any growth.' },
  { q: 'Why does the fee drag look so large?', a: 'Fees compound against you: the drag of 0.75% is not 0.75% of your final balance but the difference between two full compounding paths. On the default inputs ($10,000 initial, $500/month, 15 years) gross growth reaches $206,088 while net growth reaches $191,543 — the expense ratio quietly costs $14,545, about 7% of the gross outcome.' },
  { q: 'Do you save or transmit the investment figures I enter?', a: 'No. All projection math executes locally in your browser with plain JavaScript — no network request, no database row, no analytics on your numbers. What you enter stays on your device and disappears when you close the tab.' },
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
  name: 'Mutual Fund Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mutual-fund-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mutual-fund-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mutual-fund-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MutualFundCalculatorClient faqs={FAQS} />
    </>
  );
}
