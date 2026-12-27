import type { Metadata } from 'next';
import DebtPayoffCalculatorClient from './DebtPayoffCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Debt Payoff Calculator Online — Extra Payment Savings';
const SEO_DESC = 'See how an extra monthly payment shortens your debt payoff: months saved, interest saved, and the faster debt-free date at your payment plus the extra.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How are the payoff months and interest calculated?',
    a: 'The tool uses the closed-form amortization solution: months = −ln(1 − i·B/P) ÷ ln(1 + i) with i = APR ÷ 12, B = total debt, P = monthly payment. Total interest is the sum of every payment minus the original balance, with the final payment prorated to the exact payoff month. It runs twice — once at your payment, once at payment plus extra.',
  },
  {
    q: 'Why does a small extra payment save so much interest?',
    a: 'Every extra dollar goes straight to principal, which permanently lowers the balance that interest accrues on in every future month. Early in a loan almost all of your fixed payment is interest, so extra principal early compounds into a large interest saving — on $18,000 at 14.5%, $100 extra per month cuts months, not just dollars.',
  },
  {
    q: 'Does the extra payment apply automatically every month?',
    a: 'The model treats payment + extra as one larger fixed monthly payment until the balance reaches zero, which is how most lenders apply recurring extra principal. If you make one-off lump sums instead, they shorten the payoff similarly but this calculator does not model irregular timing.',
  },
  {
    q: 'Is my financial data stored or shared?',
    a: 'No. All math executes locally in your browser — the debt amount, APR, and payment figures never leave your device, and nothing is persisted after you close the page.',
  },
  {
    q: 'What debts does this work for?',
    a: 'Any amortizing installment debt: personal loans, auto loans, private student loans, or a single credit card you pay at a fixed amount. It is not designed for revolving minimums, variable-rate debt, or debts with prepayment penalties — check your loan terms before scheduling extra payments.',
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
  name: 'Debt Payoff Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/debt-payoff-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/debt-payoff-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/debt-payoff-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DebtPayoffCalculatorClient faqs={FAQS} />
    </>
  );
}
