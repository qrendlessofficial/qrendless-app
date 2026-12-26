import type { Metadata } from 'next';
import CurrencyCalculatorClient from './CurrencyCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Currency Calculator Online — 20 Currencies Converted';
const SEO_DESC = 'Convert between 20 world currencies from a dated ECB reference table, with an editable rate override so you can plug in your bank\u2019s live quote.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Are these exchange rates live?',
    a: 'No — and we say so plainly. The table is a set of static reference rates (ECB reference rates expressed via USD) dated November 2026. Markets move continuously, so treat every result as a snapshot, not a tradable quote. The rate-override field exists precisely for this: paste the live rate from your bank or broker and the conversion updates instantly.',
  },
  {
    q: 'How is the conversion computed?',
    a: 'All rates are stored per 1 USD. A direct conversion between any two currencies uses the cross rate: result = amount × rate(to) ÷ rate(from). For example, 100 USD to EUR is 100 × 0.92 ÷ 1 = 92 EUR, and 100 EUR to GBP is 100 × 0.79 ÷ 0.92 = 85.87 GBP. The inverse rate is simply 1 ÷ cross rate.',
  },
  {
    q: 'Why does my bank give me a worse rate than this shows?',
    a: 'Banks and card networks add a margin on top of the mid-market rate — typically 1–3% for cards, more for cash exchanges — plus flat fees on small transfers. The table shows interbank-style reference numbers, so expect your actual received amount to be a few percent lower.',
  },
  {
    q: 'Does anything I enter get sent to a server?',
    a: 'No. The rate table is baked into the page and every conversion runs locally in your browser. Amounts and custom rates never leave your device — the tool runs entirely on your device once loaded.',
  },
  {
    q: 'What is the rate override for?',
    a: 'It lets you replace the stored cross rate with any rate you choose — your bank\u2019s quote, a rate you found on a live tracker, or yesterday\u2019s close. Enter it as the amount of the target currency per 1 unit of the source currency (e.g. 0.9134 means 1 USD = 0.9134 EUR) and every figure on the page recalculates.',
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
  name: 'Currency Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/currency-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/currency-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/currency-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CurrencyCalculatorClient faqs={FAQS} />
    </>
  );
}
