import type { Metadata } from 'next';
import RepaymentCalculatorClient from './RepaymentCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Repayment Calculator Online — Compare Loan Plans';
const SEO_DESC =
  'Compare 10-year standard, 25-year extended, custom fixed payment and income-driven repayment plans side by side: payment, payoff time, interest and total paid.';

const FAQS = [
  {
    q: 'What\u2019s the difference between the Standard and Extended plans?',
    a: 'The Standard plan amortizes the balance over 10 years, so you pay the most per month but the least interest overall. The Extended plan stretches to 25 years — the payment drops by roughly 40% in the default scenario, but total interest nearly triples because the balance accrues for two and a half times as long.',
  },
  {
    q: 'How is the income-driven (IDR) estimate computed?',
    a: 'The calculator uses the classic 10% discretionary formula: IDR monthly = discretionary income × 10% ÷ 12. It is only an estimate — real plans (IBR, PAYE, SAVE-style formulas) differ in percentage, use AGI minus poverty-line adjustments, and forgive any remaining balance after 20–25 years, which this tool does not model.',
  },
  {
    q: 'Why does the IDR row show a dash for payoff and interest?',
    a: 'Because at low discretionary incomes the IDR payment can fall below the monthly interest charge — with the defaults, $25/month versus $162.50 of interest — so the balance would grow instead of shrinking. Rather than invent an infinite number, the calculator flags it and you should check forgiveness terms with your servicer.',
  },
  {
    q: 'Does this page store my balance or income figures?',
    a: 'No. Everything is computed locally in your browser the moment you type it. Nothing is transmitted, logged, or saved anywhere — reloading the page clears all inputs.',
  },
  {
    q: 'Which plan should I actually pick?',
    a: 'If cash flow allows, the shortest amortizing plan is mathematically cheapest — the highlighted "lowest total cost" row shows why. Choose Extended or an IDR plan when the Standard payment would strain your budget, or when you\u2019re pursuing forgiveness and want to pay as little as the rules allow.',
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
  name: 'Repayment Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/repayment-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/repayment-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/repayment-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RepaymentCalculatorClient faqs={FAQS} />
    </>
  );
}
