import type { Metadata } from 'next';
import MortgagePayoffCalculatorClient from './MortgagePayoffCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mortgage Payoff Calculator Online — Pay Off Early';
const SEO_DESC = 'Free mortgage payoff calculator. Add an extra monthly payment and see how many years sooner you pay off and how much interest you save on your remaining balance.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does a small extra payment cut years off a mortgage?',
    a: 'Every extra dollar is applied directly to principal, so the balance that accrues interest next month is smaller. The saving then compounds in reverse: less interest means more of each future payment hits principal. On the default $250,000 balance at 6% with 25 years left, just $100 extra per month drops the payoff from 25 years to about 22 years and saves roughly $33,000 in interest.',
  },
  {
    q: 'Is paying extra each month better than refinancing to a shorter term?',
    a: 'Extra payments are the flexible version of a 20-year refinance: there are no closing costs, you can pause or change the amount anytime, and you are not locked into a higher required payment. Refinancing can win when the rate drop is large, but for pure payoff acceleration, voluntary extra principal achieves a similar effect at zero transaction cost.',
  },
  {
    q: 'Will my lender automatically apply the extra amount to principal?',
    a: 'Most servicers apply any amount above the required payment to principal by default, but some apply it to escrow or next-month\'s payment instead. Check your monthly statement for the principal reduction, and write "apply to principal" on the payment if your servicer requires it. This calculator assumes full application to principal, which is the fastest legal payoff.',
  },
  {
    q: 'Does this tool send my mortgage balance anywhere?',
    a: 'No. The comparison runs entirely in your browser — your balance, rate, and payment strategy never leave your device, and nothing is stored or submitted to any lender or server.',
  },
  {
    q: 'What does the calculator not account for?',
    a: 'It assumes a fixed interest rate for the remaining term and does not model prepayment penalties, escrow changes, biweekly-payment programs, or lump-sum windfalls applied once. It also shows the pure principal-and-interest loan; property taxes and insurance continue until paid separately regardless of payoff speed.',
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
  name: 'Mortgage Payoff Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mortgage-payoff-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mortgage-payoff-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mortgage-payoff-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MortgagePayoffCalculatorClient faqs={FAQS} />
    </>
  );
}
