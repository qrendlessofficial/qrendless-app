import type { Metadata } from 'next';
import CreditCardCalculatorClient from './CreditCardCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Credit Card Calculator Online — Payoff & Interest';
const SEO_DESC = 'Estimate months to pay off credit card debt and total interest for a fixed or minimum monthly payment, and see what paying only the minimum really costs.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the payoff calculated with a fixed payment?',
    a: 'The calculator uses the standard amortization formula: months = −ln(1 − i·B/P) ÷ ln(1 + i), where i is the monthly rate (APR ÷ 12), B is your balance and P is your fixed monthly payment. Interest is charged monthly on the remaining balance, and total interest is everything you pay above the original balance.',
  },
  {
    q: 'Why does paying the minimum take so much longer?',
    a: 'Card minimums are typically 1–3% of the balance. Early on, most of that goes to interest: on $5,000 at 18.9% APR the first $125 minimum payment includes about $79 of interest, so only around $46 actually reduces the debt. The balance shrinks slowly, so interest keeps accruing for years longer than with a fixed payment.',
  },
  {
    q: 'Does anything I type get uploaded anywhere?',
    a: 'No. Every calculation runs entirely in your browser with JavaScript — your balance, APR and payment figures never leave your device. Nothing is stored, logged or sent to a server.',
  },
  {
    q: 'What happens if my payment does not cover the interest?',
    a: 'If the payment is less than one month of interest, the balance grows instead of shrinking and the debt can never be paid off at that rate. The calculator detects this and shows a red warning with the break-even payment instead of a meaningless payoff date.',
  },
  {
    q: 'What is not included in the estimate?',
    a: 'The model assumes a constant APR with no late fees, annual fees, cash-advance rates, or promotional 0% periods, and it compounds monthly. Real issuers often compute interest on the average daily balance, so treat the result as a close planning estimate rather than a statement-level prediction.',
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
  name: 'Credit Card Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/credit-card-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/credit-card-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/credit-card-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CreditCardCalculatorClient faqs={FAQS} />
    </>
  );
}
