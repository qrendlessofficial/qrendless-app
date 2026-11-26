import type { Metadata } from 'next';
import LeaseCalculatorClient from './LeaseCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Lease Calculator Online — Payments, Residual & Total Cost';
const SEO_DESC = 'Calculate lease payments for equipment or assets from value, residual percentage, rate, and term, with the per-payment depreciation and interest split.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the lease payment derived?', a: 'The payment amortizes only the part of the asset you actually use. The residual value is discounted to today (residual ÷ (1+i)^n), subtracted from the asset value, and the remainder is level-paid over the term: payment = (value − PV of residual) × i / (1 − (1+i)^−n). On the defaults — $60,000 asset, 30% residual, 7% over 5 years monthly — that is $936.65 per month.' },
  { q: 'What does the residual percentage mean?', a: 'It is the share of the original value the asset is still worth at lease end — the part you never pay for unless you buy it out. A 30% residual on $60,000 means $18,000 is excluded from your payments; a higher residual lowers every payment but raises the end-of-term buyout.' },
  { q: 'Residual buyout or full-payout lease — which total should I compare?', a: 'The buyout (operating-style) total adds the $18,000 residual to the 60 payments, showing the true cost of eventually owning the asset. The full-payout (finance-lease) total is payments only, for leases written to recover the entire value through rent. Compare buyout totals against a loan, and full-payout totals against renting equivalents.' },
  { q: 'Why does the donut show depreciation and interest separately?', a: 'Each payment splits into the portion that pays down the asset value you consume — (value − PV of residual) ÷ number of payments, $788.38 here — and the financing cost on the unpaid balance, $148.27. That split is what lessors mean by "money factor" pricing, and it lets you judge whether the rate is fair.' },
  { q: 'Is anything I enter uploaded or saved?', a: 'No. Every payment, present value, and split is computed with plain JavaScript inside your browser tab. Nothing is transmitted, logged, or stored — the tool even works offline once loaded.' },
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
  name: 'Lease Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/lease-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/lease-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/lease-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <LeaseCalculatorClient faqs={FAQS} />
    </>
  );
}
