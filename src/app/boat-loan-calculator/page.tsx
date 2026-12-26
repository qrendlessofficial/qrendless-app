import type { Metadata } from 'next';
import BoatLoanCalculatorClient from './BoatLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Boat Loan Calculator Online — Down, Tax & Payment';
const SEO_DESC =
  'Estimate a boat loan payment from price, down payment, sales tax, rate and term — with total interest and a year-by-year balance table. Private, in-browser math.';

const FAQS = [
  {
    q: 'How is the amount financed calculated?',
    a: 'Loan = price × (1 − down%) × (1 + tax%). The down payment comes off first, and sales tax is financed along with the hull — the way many marine lenders structure the deal when you roll taxes into the note rather than paying them at closing.',
  },
  {
    q: 'Why are boat loan terms so long?',
    a: 'Marine lenders commonly stretch 10–20 years to keep payments affordable on six-figure vessels. A longer term lowers the monthly number but raises total interest sharply — compare the year-by-year table before choosing a 12- or 15-year note.',
  },
  {
    q: 'Does the calculator include insurance and storage?',
    a: 'No. It models principal and interest only. Budget separately for marine insurance, slip or dry-stack storage, winterization and maintenance — owners often plan 10% of the boat\u2019s value per year for these running costs.',
  },
  {
    q: 'Is my data kept private?',
    a: 'Completely. The figures you enter never leave your browser — there are no accounts, no uploads and no tracking of the amounts or rates you explore.',
  },
  {
    q: 'What credit score do I need for the rate I enter?',
    a: 'Top-tier marine rates generally require strong credit (roughly 700+ FICO) and loan amounts above $25,000; weaker credit or older boats push rates several points higher. Enter the rate you were actually quoted to get a realistic payment.',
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
  name: 'Boat Loan Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/boat-loan-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/boat-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/boat-loan-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BoatLoanCalculatorClient faqs={FAQS} />
    </>
  );
}
