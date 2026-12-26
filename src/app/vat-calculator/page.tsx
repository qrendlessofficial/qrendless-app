import type { Metadata } from 'next';
import VatCalculatorClient from './VatCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free VAT Calculator Online — Add or Remove VAT Instantly';
const SEO_DESC = 'Compute VAT both ways: add tax to a net price or strip it out of a gross price, with net, VAT and gross amounts shown live.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the formula for adding VAT?',
    a: 'Multiply the net price by (1 + rate ÷ 100). At a 20% rate, a $100 net price becomes a $120 gross price, of which $20 is VAT. Removing VAT reverses it: net = gross ÷ (1 + rate ÷ 100), so $120 gross works back out to $100 net and $20 tax.',
  },
  {
    q: 'Why is VAT removed by dividing instead of subtracting the rate?',
    a: 'The rate applies to the net price, but a gross price already contains the tax. Subtracting 20% of $120 would remove $24 and leave $96 — wrong. Dividing $120 by 1.2 correctly recovers the $100 net and $20 VAT, because the VAT is 20% of the net, not of the gross.',
  },
  {
    q: 'Does this VAT calculator store my prices?',
    a: 'No. Everything is computed locally in your browser with plain JavaScript — no amounts are sent to a server, logged, or saved. Close the tab and your figures are gone.',
  },
  {
    q: 'Does it handle reduced rates and invoices with mixed items?',
    a: 'It applies one rate to one amount, which is how a single VAT line works. For invoices mixing reduced and standard rates, run each line separately and add the VAT parts. The quick presets cover common rates like 5%, 7%, 10%, 20% and 21%, or type any custom rate.',
  },
  {
    q: 'When would I need to remove VAT from a price?',
    a: 'When a receipt or catalog shows a tax-inclusive total and you need the net figure for bookkeeping, a VAT return, or margin analysis. Retailers in VAT countries quote gross prices, so stripping the tax back out is a daily accounting task.',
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
  name: 'VAT Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/vat-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/vat-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/vat-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <VatCalculatorClient faqs={FAQS} />
    </>
  );
}
