import type { Metadata } from 'next';
import SavingsCalculatorClient from './SavingsCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Savings Calculator Online — Monthly Deposits & Compound APY';
const SEO_DESC = 'Project savings growth from a starting balance and monthly contributions: future value, total deposited, interest earned, and a year-by-year table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the future value computed?', a: 'Each monthly contribution compounds at the exact monthly rate for the advertised APY — (1 + APY)^(1/12) − 1 — from the month it is deposited until the end of the term, and the starting balance compounds the full term — the standard future-value-of-an-annuity formula. With contributions of $250/month, a $5,000 start, and 4% APY for 10 years the balance reaches $44,075.20, of which $9,075.20 is interest.' },
  { q: 'Does contribution timing really matter?', a: 'Yes, by one month of growth on every deposit. End-of-month deposits (ordinary annuity) sit uninvested until the month closes; beginning-of-month deposits (annuity due) earn a full month of interest immediately, which multiplies the contribution stream by (1 + i). On the default inputs that is worth about $120 extra over 10 years.' },
  { q: 'What is the difference between APY and APR here?', a: 'APY (annual percentage yield) already includes compounding, so the exact effective monthly rate is (1 + APY)^(1/12) − 1 — that is what this calculator uses. Dividing APY by 12 would silently model an APR and overstate growth. If your bank quotes APR instead, the effective yield will be slightly higher than the APR at the same number; convert first or you will understate growth.' },
  { q: 'Why does the yearly table show interest accelerating?', a: 'Interest is computed on a balance that keeps rising — your deposits plus everything previously earned. Early years are dominated by your own contributions; by year 10 of the default scenario the account earns roughly $1,600 a year in interest without you adding a cent more.' },
  { q: 'Do you keep or transmit anything I enter?', a: 'Nothing at all. The projection math runs entirely inside your browser tab with plain JavaScript — no account, no cookies for the numbers, no server round-trip. Your savings plan stays on your device.' },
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
  name: 'Savings Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/savings-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/savings-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/savings-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SavingsCalculatorClient faqs={FAQS} />
    </>
  );
}
