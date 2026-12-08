import type { Metadata } from 'next';
import CanadianMortgageCalculatorClient from './CanadianMortgageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Canadian Mortgage Calculator — Semi-Annual Compounding';
const SEO_DESC = 'Canadian mortgage payments with true semi-annual compounding, accelerated bi-weekly savings, and total interest in C$ — computed entirely on-device.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why do Canadian mortgage rates compound semi-annually?',
    a: 'Canadian fixed-rate convention — set by the federal Interest Act for advertised mortgage rates — compounds the posted rate every six months even though payments come monthly. The tool converts each posted rate to the true effective monthly rate, (1 + r/2)^(1/6) − 1: at 5.14% posted that is 0.4238% per month, not the 0.4283% a US-style r/12 shortcut would give, and the effective annual rate works out to 5.21%. The difference is a few dollars a month on a typical balance, but it is the convention lenders actually charge.',
  },
  {
    q: 'What does an accelerated bi-weekly payment actually change?',
    a: 'Half of the monthly payment is charged every two weeks. Because a year holds 26 fortnights, you make the equivalent of 13 monthly payments instead of 12, and the extra goes straight to principal. On the default example — C$400,000 at 5.14% over 25 years — the loan clears about 3 years 7 months earlier and saves roughly C$50,800 of interest. Plain bi-weekly (26 payments sized to amortize on schedule) runs the same 25-year schedule and costs nearly the same as monthly; only the accelerated version shortens payoff.',
  },
  {
    q: 'What is the minimum down payment in Canada?',
    a: 'It is banded: below C$500,000 the minimum is 5% of the purchase price; from C$500,000 up to C$1,000,000 it is 5% of the first C$500,000 plus 10% of the remainder (a C$750,000 home needs C$50,000); at C$1,000,000 and above it is 20%. Down payments under 20% generally require mortgage default insurance, whose premium is added to the loan. The tool shows the computed minimum for your price as general guidance only — confirm specifics with a lender.',
  },
  {
    q: 'What is the difference between amortization and term?',
    a: 'Amortization is the entire time it takes to retire the loan — up to 30 years, and commonly capped at 25 when the down payment is under 20%. A term is only the length of one rate contract, often five years or less, after which you renew at whatever rates then apply. This calculator holds one constant posted rate across the full amortization to show the underlying math, rather than simulating a chain of renewing terms.',
  },
  {
    q: 'Does anything I enter leave my device?',
    a: 'No. Every payment, total, rate conversion, and chart is computed with plain browser math — no account, no network request, no stored history. Your home price, down payment, and rate stay on your device from the moment you type them.',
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
  name: 'Canadian Mortgage Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'CAD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/canadian-mortgage-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/canadian-mortgage-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/canadian-mortgage-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CanadianMortgageCalculatorClient faqs={FAQS} />
    </>
  );
}
