import type { Metadata } from 'next';
import DebtRatioCalculatorClient from './DebtRatioCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free DTI Calculator Online — Front-End & Back-End Ratios';
const SEO_DESC = 'Compute your front-end and back-end debt-to-income ratios from monthly income and payments, with lender classification bands and the paydown needed to qualify.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What is the difference between front-end and back-end DTI?', a: 'Front-end DTI = total housing payment (mortgage or rent principal and interest, property tax, insurance, HOA) ÷ gross monthly income. Back-end DTI = that housing payment plus all recurring debt (car loans, credit card minimums, student loans) ÷ gross monthly income. Conventional underwriting looks at both, with 28% and 36% as the classic guideposts.' },
  { q: 'What counts as debt in the back-end ratio?', a: 'Recurring obligations that appear on your credit report: car payments, credit card minimum payments (not balances), student loans, personal loans, child support, and co-signed loans — even if someone else pays. Not counted: utilities, phone, insurance premiums, groceries, and other living expenses.' },
  { q: 'Can I get a mortgage above 36% back-end DTI?', a: 'Often yes, with trade-offs. Automated approvals commonly allow up to 43-45%, FHA can reach the mid-50s with compensating factors, and manual underwrites above 45% usually need strong reserves or a history of paying similar housing costs. Above 50% most conventional programs decline — which is why the tool flags that band as "declined".' },
  { q: 'How much debt do I need to pay off to reach a target ratio?', a: 'The tool computes it exactly: (current total payments − income × target%) = the monthly payment reduction required. For example, at $8,000 income and $3,050 in payments, reaching 36% requires freeing up $170 per month — pay down a card whose minimum drops by that amount, or pay off a small loan entirely.' },
  { q: 'Do you send my income or debt figures anywhere?', a: 'No. The ratios are computed entirely in your browser with plain JavaScript — nothing is transmitted, logged, or stored. Your financial picture stays on your device.' },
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
  name: 'Debt-to-Income Ratio Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/debt-ratio-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/debt-ratio-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/debt-ratio-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DebtRatioCalculatorClient faqs={FAQS} />
    </>
  );
}
