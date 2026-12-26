import type { Metadata } from 'next';
import AprCalculatorClient from './AprCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free APR Calculator Online — True Loan Cost With Fees';
const SEO_DESC = 'Free APR calculator. Enter loan amount, note rate, term, and fees to see the monthly payment and the true APR that folds origination fees and points into the rate.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why is the APR higher than the note rate?',
    a: 'Fees reduce what you actually receive while the payments stay the same, so the rate that reconciles the smaller proceeds is higher. The math: APR is the rate where the present value of all payments equals loan amount minus fees. On the defaults — $350,000 at a 6.50% note rate with $4,500 in fees — you effectively receive $345,500 but still pay $2,212.24 per month, which solves to an APR of about 6.63%. The wider the gap, the more the fees cost you.',
  },
  {
    q: 'Which fees belong in the APR calculation?',
    a: 'Lender-controlled charges count: origination or underwriting fees, discount points, broker compensation, and most lender title or processing charges. Third-party fees you would pay regardless — appraisal, credit report, county recording — are excluded under TRID rules. When comparing Loan Estimates, enter the origination charges and points rows; entering everything overstates the APR.',
  },
  {
    q: 'How do I compare two lenders fairly using APR?',
    a: 'Hold the loan amount, rate, and term identical across quotes, then compare APRs — the lender with the lower APR is cheaper overall for the same note rate because fewer dollars go to fees. Watch for lenders quoting a longer term or different amount, which makes APRs incomparable. This calculator reproduces that comparison: keep the terms, change only the fees, and watch the APR move.',
  },
  {
    q: 'Does this calculator send my loan terms to anyone?',
    a: 'No. The APR solver runs entirely in your browser via JavaScript — no lender inquiry, no credit check, no network request; your figures vanish when you close the page.',
  },
  {
    q: 'What are the limits of APR as a cost measure?',
    a: 'APR assumes you hold the loan for its full term — if you sell or refinance early, the per-year cost of prepaid fees is higher than the APR suggests. It also treats all fees as if paid at closing and does not capture escrowed taxes or insurance. Use APR to rank offers on the same day for the same loan, and use the total-cost figures here to see raw dollars: $800,905.71 with fees versus $796,405.71 without on the defaults.',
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
  name: 'APR Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/apr-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/apr-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/apr-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AprCalculatorClient faqs={FAQS} />
    </>
  );
}
