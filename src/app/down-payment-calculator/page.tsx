import type { Metadata } from 'next';
import DownPaymentCalculatorClient from './DownPaymentCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Down Payment Calculator Online — Timeline + PMI';
const SEO_DESC = 'Work out the down payment target for any home price, how long your savings need to grow at APY, the remaining gap, and the monthly PMI below 20% down.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the months-to-goal figure computed?', a: 'Month by month: each month the balance earns the exact monthly rate implied by your APY — (1 + APY)^(1/12) − 1, so a 4% APY compounds to exactly 4% over the year — then your contribution is added; the loop stops the first month the balance reaches the target (capped at 600 months). This matches how savings accounts actually post interest — contributions made during a month earn from the following month.' },
  { q: 'What down payment percent should I target?', a: '20% avoids PMI entirely and usually buys a better rate. 3-5% is the conventional minimum for first-time buyers; FHA allows 3.5%. The presets (3/5/10/15/20%) let you compare timelines — note the tool automatically shows the PMI cost that applies below 20%.' },
  { q: 'How much does PMI actually cost?', a: 'Lender-paid quotes typically land between 0.5% and 1.5% of the loan amount per year, commonly ~0.8% for average credit. On a $380,000 loan that is roughly $253/month. PMI is recalculateable annually and must be removed once you reach 22% equity (or at your request at 20% on conventional loans).' },
  { q: 'Why does my timeline not match my bank statement?', a: 'The model assumes a fixed APY converted to its exact equivalent monthly rate, plus a fixed monthly contribution. Real APYs float with the Fed rate, bonuses can be lumpy, and some accounts compound daily. Treat the result as a planning estimate — a 1-point APY change on a 5-year goal shifts the finish date by a couple of months.' },
  { q: 'Is my savings information stored anywhere?', a: 'No. Everything is computed locally in your browser with plain JavaScript — no uploads, no accounts, no tracking. Nothing is saved when you close the tab.' },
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
  name: 'Down Payment Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/down-payment-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/down-payment-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/down-payment-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DownPaymentCalculatorClient faqs={FAQS} />
    </>
  );
}
