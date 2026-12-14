import type { Metadata } from 'next';
import StudentLoanCalculatorClient from './StudentLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Student Loan Calculator Online — Extra Payment Savings';
const SEO_DESC =
  'See how extra monthly payments shorten a student loan: payoff dates with and without extra principal, total interest saved, and a side-by-side comparison. Runs entirely in your browser.';

const FAQS = [
  {
    q: 'How does the calculator handle extra payments?',
    a: 'It simulates the loan month by month: each period the interest is charged on the current balance, your regular payment is applied, and the extra amount goes straight to principal. Because interest is computed on a smaller balance every month after, the loan pays off earlier and total interest falls — the tool reports both payoff dates and the exact dollars saved.',
  },
  {
    q: 'Do federal and private student loans work differently?',
    a: 'The amortization math is identical, but the surroundings differ: federal loans offer income-driven plans, deferment, forbearance and forgiveness programs that private lenders generally do not. Use this tool to model the standard amortizing path — check with your servicer before assuming an income-driven or forgiven balance will follow it.',
  },
  {
    q: 'What does subsidized deferment mean for my balance?',
    a: 'On subsidized federal loans, the government pays the interest during deferment, so the balance does not grow while payments are paused. Unsubsidized and private loans keep accruing interest during deferment or forbearance, which is then capitalized — added to principal — so you pay interest on interest afterward.',
  },
  {
    q: 'Where does my data go when I use this page?',
    a: 'Nowhere. The simulation runs locally in your browser with no server round-trips — your balance, rate and payment details are never transmitted, logged or stored.',
  },
  {
    q: 'Is an extra $50 a month actually worth it?',
    a: 'On a typical $35,000 balance at 5.8% over 10 years, $50 extra per month retires the loan 17 months early and saves roughly $1,780 in interest. Small extras have outsized effect early in the loan, when the balance — and therefore the monthly interest — is largest.',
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
  name: 'Student Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/student-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/student-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/student-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <StudentLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
