import type { Metadata } from 'next';
import RentCalculatorClient from './RentCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Rent Calculator Online — Rent-to-Income Budget';
const SEO_DESC = 'Find the maximum rent you can afford from monthly income and a target rent-to-income percent, with a 50/30/20 take-home check and a 40% DTI warning.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the maximum rent calculated?', a: 'Max rent = gross monthly income × your target rent-to-income percent. At the default 30% on $6,000 income, that is $1,800 per month or $21,600 per year. The slider covers 20-40% because landlords and screener services use different cutoffs — many require rent to be no more than 3× the monthly rent in income (33%).' },
  { q: 'What is the 50/30/20 view based on?', a: 'The 50/30/20 budget applies to take-home pay, not gross. This calculator estimates take-home at 75% of gross (a typical single-filer figure after federal tax, Social Security, and Medicare) and shows the 50% needs bucket — which includes rent, utilities, groceries, and transport, not rent alone. Adjust your own numbers if your effective tax rate differs.' },
  { q: 'Why does the 40% DTI check matter when renting?', a: 'Some landlords and co-signer services compute a debt-to-income ratio: rent plus recurring debt payments divided by gross income. Above roughly 40% you may fail screening or need a guarantor. The warning card compares your chosen rent plus debts against 40% of income and tells you the dollar overage.' },
  { q: 'Does a 30% rent target still make sense in expensive cities?', a: 'It is a guideline, not law. In high-cost metros many renters sit at 35-45%; the tool surfaces the trade-off rather than hiding it — the 50/30/20 view shows how much is left for other needs once rent is set. If the needs bucket cannot cover your real costs, lower the target percent or add income.' },
  { q: 'Do you store the income I enter?', a: 'No. All math runs in your browser with plain JavaScript — your income is never transmitted, logged, or saved. Nothing leaves the page.' },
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
  name: 'Rent Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/rent-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/rent-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/rent-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RentCalculatorClient faqs={FAQS} />
    </>
  );
}
