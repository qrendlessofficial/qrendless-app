import type { Metadata } from 'next';
import CdCalculatorClient from './CdCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free CD Calculator Online — Maturity, Renewals & Penalties';
const SEO_DESC = 'Calculate CD maturity value from APY or APR, project three renewal terms at the same rate, and price an early-withdrawal penalty in months of interest.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator handle APY versus APR?', a: 'APY is the effective yield after compounding, so maturity = deposit × (1 + APY)^(months/12) directly. APR is a nominal rate that must be compounded yourself: maturity = deposit × (1 + APR/m)^(m·months/12) — m compounding periods per year over months/12 years — where m is your chosen frequency (monthly, quarterly, annually, or daily). A 4.35% APR compounded monthly actually matures slightly higher than 4.35% APY would suggest — the table lets you see both conventions.' },
  { q: 'How is the early-withdrawal penalty computed?', a: 'Penalty = total interest × (penalty months ÷ term months). On the defaults, $25,000 at 4.35% APY for 12 months earns $1,087.50 of interest, so a 3-month penalty costs $271.88. Real banks also round to days and may dip into principal if interest accrued is small — always confirm against your disclosure.' },
  { q: 'What does the renewal projection assume?', a: 'It rolls the matured balance into three identical consecutive terms at the same rate — the standard "auto-renew at prevailing rate" scenario, except held constant so you can see pure compounding: $25,000 becomes $26,087.50 after one term and $28,406.48 after three back-to-back 12-month terms. Real renewals use whatever rate the bank offers at each maturity date.' },
  { q: 'Why can a longer CD earn more than twice a shorter one?', a: 'Because interest compounds on interest: after the first term the whole balance — not just the original deposit — re-earns the rate. Two consecutive 12-month terms at 4.35% yield more than one 24-month CD at half the rate would; comparing term lengths with this calculator exposes that trade-off.' },
  { q: 'Is anything I type stored or shared?', a: 'No. The calculator is static client-side JavaScript — your deposit, rate, and term never touch a server, database, or log file. Reload the page and every field returns to its default.' },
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
  name: 'CD Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/cd-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/cd-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/cd-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CdCalculatorClient faqs={FAQS} />
    </>
  );
}
