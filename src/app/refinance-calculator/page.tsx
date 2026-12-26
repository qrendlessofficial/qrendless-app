import type { Metadata } from 'next';
import RefinanceCalculatorClient from './RefinanceCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Refinance Calculator Online — Break-Even & Savings';
const SEO_DESC = 'Free refinance calculator. Compare current and new loan payments, monthly savings, the break-even month on closing costs, and lifetime interest impact.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What exactly is the break-even month?',
    a: 'It is how long the monthly savings need to run before they repay your closing costs: break-even = closing costs ÷ monthly savings. On the defaults — $250,000 balance refinancing from 7.25% to 5.75% with $3,500 in costs — the payment drops about $348 per month, so break-even arrives in roughly 10 months. Sell or refinance again before that month and the refinance lost you money; stay past it and every month is pure savings.',
  },
  {
    q: 'Why can a lower payment still cost more over the life of the loan?',
    a: 'Because stretching the term restarts the interest clock. In the default example the new loan runs 30 years while your current loan only has 25 remaining, so 60 extra payments are added even at the lower rate. That is why the tool compares remaining interest on both loans side by side, not just the monthly payment — judge a refinance by break-even time plus lifetime interest, never by payment alone.',
  },
  {
    q: 'Which closing costs should I enter?',
    a: 'Enter everything you must pay to obtain the new loan: origination or underwriting fee, discount points, appraisal, credit report, flood cert, lender title work, and recording. Exclude costs you would pay anyway (like county taxes) and anything rolled into the balance — if you roll costs into the new loan, add them to the balance field instead of the costs field so the math stays honest.',
  },
  {
    q: 'Is my loan data kept private?',
    a: 'Yes — the entire calculation happens locally in your browser with JavaScript math. No lender receives your figures, nothing is uploaded or logged, and refreshing the page clears every input.',
  },
  {
    q: 'When does refinancing actually make sense?',
    a: 'The classic threshold is a rate drop of at least 0.75–1 percentage point combined with a horizon that comfortably passes break-even — typically planning to keep the loan at least a few times longer than the break-even months. This tool gives you the exact numbers for your situation instead of a rule of thumb: savings per month, break-even month, and the lifetime interest difference.',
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
  name: 'Refinance Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/refinance-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/refinance-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/refinance-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RefinanceCalculatorClient faqs={FAQS} />
    </>
  );
}
