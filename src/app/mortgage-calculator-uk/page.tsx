import type { Metadata } from 'next';
import MortgageUkCalculatorClient from './MortgageUkCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free UK Mortgage Calculator — Repayment & Interest-Only';
// 150 UTF-8 bytes — inside the 155-byte display window, no truncation needed.
const SEO_DESC =
  'Calculate UK mortgage payments in pounds for repayment or interest-only loans, with loan-to-value, total interest and a capital versus interest split.';

// 5 FAQs — REAL, UK-specific, original copy for this tool. Same array feeds the
// visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the difference between a repayment and an interest-only mortgage?',
    a: 'On a repayment mortgage each monthly payment covers the interest plus a slice of the capital, so the balance reaches zero on the last day of the term and the property is fully yours. On interest-only you pay just the interest each month, so the payment is much lower — but the original loan is still owed in full when the term ends, usually from savings, investments, a pension or selling the property.',
  },
  {
    q: 'What does loan-to-value (LTV) actually mean?',
    a: 'LTV is the size of the loan as a percentage of the property price. A £225,000 mortgage on a £250,000 home is 90% LTV. Lower LTVs attract cheaper rates because the lender is taking less risk, and dropping below a band such as 90%, 85% or 75% can unlock a better deal when you remortgage.',
  },
  {
    q: 'How much does a bigger deposit change the monthly payment?',
    a: 'Twice over. Every extra pound of deposit is a pound you do not borrow, so the payment shrinks directly — and a lower LTV often qualifies for a lower rate, which shrinks it again. Moving the default example here from a 10% deposit to a 15% one trims roughly £70 off the monthly payment and over £8,000 off the total interest, before any rate improvement for the lower band.',
  },
  {
    q: 'How does the calculator apply the interest rate each month?',
    a: 'UK mortgages are quoted as an annual rate but charged monthly: the annual figure is divided by twelve, and each month the interest is charged on the balance still owed. That is exactly the convention used here — the same monthly-compounding amortisation maths a UK lender applies to a standard fixed or variable deal, so a payment quoted here lines up with a lender illustration.',
  },
  {
    q: 'Is this calculator giving me financial advice?',
    a: 'No. It is an estimate built from the rate and term you type in. It ignores insurance, arrangement-fee refunds, early-repayment charges, overpayments and future rate moves — most deals roll onto the lender\'s standard variable rate once an initial fixed or tracker period ends. Always ask a lender or an FCA-regulated adviser for a full illustration before committing to a mortgage.',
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
  name: 'UK Mortgage Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mortgage-calculator-uk/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mortgage-calculator-uk/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mortgage-calculator-uk/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MortgageUkCalculatorClient faqs={FAQS} />
    </>
  );
}
