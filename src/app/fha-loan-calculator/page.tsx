import type { Metadata } from 'next';
import FhaLoanCalculatorClient from './FhaLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free FHA Loan Calculator Online — MIP & True Payment';
const SEO_DESC = 'Free FHA loan calculator. Enter price, down payment, and rate to see the financed upfront MIP, monthly MIP, taxes, insurance, and your true monthly payment.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the upfront MIP and why is it financed?',
    a: 'Every FHA loan charges an Upfront Mortgage Insurance Premium of 1.75% of the base loan amount, due at closing. Nearly all borrowers finance it instead of paying cash, so it is added to the loan balance and amortizes over the term. On the default $350,000 purchase with 3.5% down, the base loan is $337,750 and the financed UFMIP adds $5,910.63, making the total loan $343,660.63 — the principal-and-interest payment is computed on that larger figure.',
  },
  {
    q: 'How long do I pay the annual FHA MIP?',
    a: 'For most 30-year FHA loans, the annual MIP lasts the life of the loan — it does not fall off at 78% LTV unless you put at least 10% down, in which case it ends after 11 years. The only way out early is to refinance (typically once your LTV is under 80% for a conventional loan) or pay the balance off. That permanence is the main cost of FHA\'s low 3.5% down payment minimum.',
  },
  {
    q: 'Which annual MIP rate applies to me?',
    a: 'The rate depends on loan term and loan-to-value: 30-year loans with LTV above 95% pay 0.55% per year, and LTV at or below 90% also pays 0.55% under current FHA pricing; loans of 15 years or less pay 0.35%–0.55% depending on LTV. This tool lets you pick 0.35%, 0.55%, or 0.75% (the tier used for certain cash-out refinances) so you can match your FHA case number\'s pricing.',
  },
  {
    q: 'Does this calculator send my purchase details anywhere?',
    a: 'No. Everything — price, down payment, MIP tiers, taxes — is computed locally in your browser. No lender inquiry, no credit pull, no data leaves your device.',
  },
  {
    q: 'Can I use FHA with less than 3.5% down?',
    a: 'No — 3.5% is the minimum down payment for borrowers with a 580+ credit score. Between 500 and 579, FHA requires 10% down. If you enter less than 3.5%, this tool flags the input in red rather than pretending the deal qualifies. Note the down payment is measured against the purchase price, and the UFMIP is then added on top of the resulting base loan.',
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
  name: 'FHA Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/fha-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/fha-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/fha-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <FhaLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
