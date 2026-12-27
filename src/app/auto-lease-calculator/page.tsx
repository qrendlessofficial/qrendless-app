import type { Metadata } from 'next';
import AutoLeaseCalculatorClient from './AutoLeaseCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Auto Lease Calculator Online — Payment & Due at Signing';
const SEO_DESC =
  'Compute a car lease payment from MSRP, cap cost, down payment, residual, money factor, term, fees and tax — plus due-at-signing and total lease cost. Runs entirely in your browser.';

const FAQS = [
  {
    q: 'How is the lease payment calculated?',
    a: 'Payment = depreciation + rent charge. Depreciation is (net cap cost − residual value) ÷ term months. The rent charge is (net cap cost + residual value) × money factor — interest on the average amount the lessor has tied up in the car. Sales tax is applied on top where your state taxes lease payments.',
  },
  {
    q: 'How do I convert a money factor to an APR?',
    a: 'Multiply by 2,400: a money factor of 0.0025 equals a 6.0% APR. To go the other way, divide the APR by 2,400. The calculator shows this APR-equivalent live next to the money factor input so you can tell whether the dealer is quoting a fair rate.',
  },
  {
    q: 'What exactly is "due at signing" here?',
    a: 'It totals your cap cost reduction (down payment), the first monthly payment, and the acquisition (bank) fee — the amount typically collected before you drive off. Registration, documentation fees and any dealer add-ons are separate and vary by state.',
  },
  {
    q: 'Does anything I enter get uploaded or stored?',
    a: 'No. The lease math runs entirely in your browser tab with local JavaScript. Your negotiated price, residual and money factor never leave your device — useful while negotiating at the desk.',
  },
  {
    q: 'Why is leasing usually cheaper monthly but costlier overall?',
    a: 'You only pay for the depreciation the car suffers during the term plus rent charge and tax — not the whole vehicle. But at lease end you own nothing, so buying and keeping the car often wins total-cost-wise. Use the "total lease cost" figure to compare against a purchase loan of the same length.',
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
  name: 'Auto Lease Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/auto-lease-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/auto-lease-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/auto-lease-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AutoLeaseCalculatorClient faqs={FAQS} />
    </>
  );
}
