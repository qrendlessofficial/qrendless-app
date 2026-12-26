import type { Metadata } from 'next';
import InterestRateCalculatorClient from './InterestRateCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Interest Rate Calculator Online — Solve Rate, Nominal & APY';
const SEO_DESC = 'Solve the rate behind any growth: enter principal, final amount, years and compounding to get the periodic rate, nominal annual rate, and effective APY.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator reverse-engineer the rate?', a: 'For compound mode it inverts the growth equation: periodic rate i = (A/P)^(1/(n·t)) − 1, where A is the final amount, P the principal, n compounds per year, and t the years in fractional form (e.g. 2 years 6 months = 2.5). The nominal annual rate is i×n, and the effective APY is (1+i)^n − 1.' },
  { q: 'What is the difference between nominal rate and APY?', a: 'The nominal rate is the periodic rate times the number of periods (the quoted headline number). APY is what you actually earn once compounding is included — $10,000 growing to $15,000 in 5 years at monthly compounding implies a 8.14% nominal rate but an 8.45% APY. Banks must disclose APY precisely because the two diverge.' },
  { q: 'When should I use simple mode instead of compound?', a: 'Simple mode solves r = (A−P)/(P·t) and is right for instruments that never reinvest: short-term loans, precomputed auto contracts, coupon bonds held to a single payment, or legal interest on judgments. If the balance earns interest on interest, use compound mode or the answer will be understated.' },
  { q: 'What are the limits of a solved rate?', a: 'The rate is a point estimate from exactly two balance observations — it assumes no deposits, no withdrawals, no fees, and no taxes between the start and end dates. If anything touched the balance in between, the solved rate blends those flows into the number and no longer matches any quoted product rate.' },
  { q: 'Is any of my data transmitted or stored?', a: 'No — the page performs every computation with in-browser JavaScript only. There is no API call, no database, and no analytics hook on the numbers; your principal and final amount never leave the tab.' },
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
  name: 'Interest Rate Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/interest-rate-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/interest-rate-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/interest-rate-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <InterestRateCalculatorClient faqs={FAQS} />
    </>
  );
}
