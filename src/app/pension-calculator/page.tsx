import type { Metadata } from 'next';
import PensionCalculatorClient from './PensionCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Pension Calculator Online — Annual + Lifetime Value';
const SEO_DESC = 'Compute a defined-benefit pension: annual and monthly payments, COLA growth, lifetime nominal total, and present value at retirement.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the annual pension amount calculated?',
    a: 'The tool uses the standard final-average-salary defined-benefit formula: annual pension = final average salary × years of service × multiplier. A 30-year career with a 2% multiplier replaces 60% of salary — $80,000 × 30 × 2.0 / 100 = $48,000 per year, or $4,000 per month. Enter the salary average your plan actually uses (highest 1, 3, or 5 years), not your current pay.',
  },
  {
    q: 'How does the COLA (cost-of-living adjustment) work here?',
    a: 'Payments compound at your COLA percent every year from the first retirement-year payment: year t pays annual × (1 + COLA)^t. The lifetime nominal total sums every grown payment, and the present value discounts each one by (1 + discount rate)^t back to your retirement date. Many public plans cap or delay COLA, so check your plan\'s exact rules before relying on the figure.',
  },
  {
    q: 'Do my salary and plan details stay private?',
    a: 'Yes — everything is computed in your browser with plain JavaScript. Nothing is uploaded, stored, or transmitted; no cookies, no accounts, no analytics on your inputs. Refresh or close the page and your numbers disappear.',
  },
  {
    q: 'What does the present value figure mean, and why does the discount rate matter so much?',
    a: 'Present value is what the whole COLA-growing payment stream is worth today in lump-sum terms, using your discount rate as the opportunity cost of money. A higher discount rate shrinks the present value; a lower one inflates it. When a plan offers a lump-sum rollover, compare their offer to this figure — but note plans must use IRS-mandated rates and mortality tables, which often differ from a market-rate assumption.',
  },
  {
    q: 'What real-world details does this calculator not model?',
    a: 'It assumes a single-life annuity paid for exactly your chosen retirement span. It does not model survivor/joint options (which reduce the payment), early-retirement reduction factors, integration with Social Security, taxes on pension income, or ad-hoc COLAs granted only in high-inflation years. Treat the output as a straight-line plan-formula estimate.',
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
  name: 'Pension Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/pension-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/pension-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/pension-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PensionCalculatorClient faqs={FAQS} />
    </>
  );
}
