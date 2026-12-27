import type { Metadata } from 'next';
import BudgetCalculatorClient from './BudgetCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Budget Calculator Online — 50/30/20 Breakdown';
const SEO_DESC = 'Split your take-home pay across needs, wants, and savings, compare each category to 50/30/20 targets, and see what share of your income you actually save.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the 50/30/20 rule work?',
    a: 'Popularized by Senator Elizabeth Warren, it splits take-home pay into three buckets: no more than 50% for needs (housing, utilities, groceries, transport, insurance), no more than 30% for wants (dining, entertainment, shopping), and at least 20% for savings and extra debt payments. The calculator computes your actual percentage per bucket and shows the dollar gap to each target.',
  },
  {
    q: 'What counts as needs versus wants?',
    a: 'Needs are expenses you cannot avoid without materially changing your life: rent or mortgage, utilities, groceries, basic transport, insurance minimums. Wants improve your lifestyle: restaurants, streaming, hobbies, non-essential shopping. The line is personal — a car payment for a job you cannot reach otherwise is a need; the sports trim is a want.',
  },
  {
    q: 'Why do extra debt payments count as savings?',
    a: 'A debt payment above the required minimum permanently reduces what you owe, exactly like a deposit permanently raises your net worth. Economically both build net worth, so 50/30/20 treats retirement contributions, emergency-fund deposits, and extra principal as the same 20% bucket.',
  },
  {
    q: 'Does anything I type get uploaded or stored?',
    a: 'No. All math runs entirely in your browser. Your income and expense figures never leave your device — nothing is transmitted, logged, or saved when you close the page.',
  },
  {
    q: 'My needs exceed 50% — is the budget broken?',
    a: 'Not necessarily. High-cost cities routinely push housing alone past 40%. Treat 50/30/20 as a diagnostic: if needs run over, first check whether any needs are actually wants, then see whether wants can shrink to fund the savings bucket. The deviation chips show exactly which bucket is out of line and by how many dollars.',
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
  name: 'Budget Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/budget-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/budget-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/budget-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BudgetCalculatorClient faqs={FAQS} />
    </>
  );
}
