import type { Metadata } from 'next';
import PaymentCalculatorClient from './PaymentCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Payment Calculator Online — Payment or Payoff Time';
const SEO_DESC =
  'Compute the monthly payment for any loan amount, rate and term — or solve payoff time and total interest from a fixed monthly payment. Live amortization math, fully private.';

const FAQS = [
  {
    q: 'How is the monthly payment calculated?',
    a: 'For a fixed term the calculator uses the standard amortizing payment formula: payment = P·i / (1 − (1+i)^−n), where P is the principal, i is the monthly rate (APR ÷ 12) and n is the number of months. At 0% interest it simply divides the principal by the term.',
  },
  {
    q: 'What does the Fixed Payment mode actually solve for?',
    a: 'It inverts the same formula: given your target monthly payment, it finds how many months the loan takes to retire using n = ln(pmt / (pmt − P·i)) / ln(1+i). If your payment does not exceed the first month\u2019s interest, the balance never shrinks and the field shows a red warning instead of a number.',
  },
  {
    q: 'Why is total interest higher on a longer term?',
    a: 'Interest accrues on the outstanding balance every month. A longer term keeps the balance high for more months, so even at the same APR you pay more interest in total — the trade-off is a smaller monthly payment.',
  },
  {
    q: 'Does my financial information leave my device?',
    a: 'No. All calculations run entirely inside your browser with plain JavaScript — nothing is uploaded, stored or shared, and there is no account or signup involved.',
  },
  {
    q: 'Which kinds of loans does this work for?',
    a: 'Any fixed-rate, fully amortizing loan: car loans, personal loans, student loans, mortgages and business term loans. It does not model variable rates, interest-only periods, or revolving credit cards where the minimum payment changes each month.',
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
  name: 'Payment Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/payment-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/payment-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/payment-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PaymentCalculatorClient faqs={FAQS} />
    </>
  );
}
