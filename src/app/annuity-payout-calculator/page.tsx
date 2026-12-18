import type { Metadata } from 'next';
import AnnuityPayoutCalculatorClient from './AnnuityPayoutCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Annuity Payout Calculator — Periodic Withdrawals';
const SEO_DESC = 'Turn a lump sum into fixed monthly, quarterly, or annual payouts for a set term or to a target age, with a schedule.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the payout amount calculated?',
    a: 'With the fully-amortizing payment formula M = P·i / (1 − (1+i)^−n), where n is the total number of payouts (years × payouts per year) and i is the rate per payout period. Each payment first covers the interest accrued on the remaining balance, then retires principal — so the balance hits exactly zero with the final payment. That is the same equation as a fixed-rate mortgage, run from the other side.',
  },
  {
    q: 'What happens at the end of a fixed-period payout?',
    a: 'The account is designed to reach $0 with the last payment — the term and payment size are mathematically linked. This differs from a life annuity (pays until death, no matter how long), a systematic withdrawal (you choose the amount, and the balance may last longer or run out early), and a min-per-period contract. If you need the money to outlive a fixed window, this is the wrong contract shape.',
  },
  {
    q: 'Is my balance and payout data stored anywhere?',
    a: 'No. The payout math, schedule, and chart all compute locally in your browser with plain JavaScript. Nothing is transmitted, logged, or saved — no cookies, no accounts, no server round-trips. The page runs entirely on your device once loaded.',
  },
  {
    q: 'Why would an insurance company quote a different payment than this?',
    a: 'Real annuity payouts blend the credited rate with mortality credits (pooled longevity) and subtract fees, commissions, and riders. Fixed-period contracts track this math closely, but life-contingent payouts can pay far more per month because payments stop at death. Also check whether the quoted rate is net of M&E and administrative charges.',
  },
  {
    q: 'When would I use "to age" instead of "fixed years"?',
    a: 'When the payout must last to a planning horizon — say your age 85 or 90 — rather than for an arbitrary term. The tool converts target age minus current age into the payout period. At $300,000, 5%, monthly: a 20-year window pays about $1,980, while stretching to age 90 from 65 pays meaningfully less per month but for longer.',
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
  name: 'Annuity Payout Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/annuity-payout-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/annuity-payout-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/annuity-payout-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AnnuityPayoutCalculatorClient faqs={FAQS} />
    </>
  );
}
