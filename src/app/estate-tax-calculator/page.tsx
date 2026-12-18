import type { Metadata } from 'next';
import EstateTaxCalculatorClient from './EstateTaxCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Estate Tax Calculator Online — 40% Above Exemption';
const SEO_DESC = 'Estimate federal estate tax: taxable estate after deductions, amount above the 2025 exemption, 40% top-rate tax due, and the effective rate on the gross estate.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the federal estate tax computed here?',
    a: 'Taxable estate = gross estate − allowable deductions (debts, charitable bequests, funeral and admin costs, state taxes paid). Taxable transfers = taxable estate − the federal exemption. This tool applies the top rate of 40% to that entire excess. In reality the tax is graduated in 18–40% brackets, so 40% on everything above the exemption is the conservative ceiling — actual liability is somewhat lower.',
  },
  {
    q: 'What is the 2025 federal exemption?',
    a: 'The estate and gift tax exclusion for 2025 is $13.99 million per person. It is adjustable — enter a different figure if planning across years (it was $13.61M in 2024 and is scheduled to drop after 2025 absent new law). Married couples can also port a deceased spouse\u2019s unused exemption onto the survivor\u2019s with Form 706, effectively doubling the shelter.',
  },
  {
    q: 'Are state estate or inheritance taxes included?',
    a: 'No — this calculator models the federal tax only. About a dozen states impose their own estate or inheritance taxes with far lower exemptions (some below $2 million), and those are separate liabilities computed on separate state forms. Check your state\u2019s rules independently; they can apply even when no federal tax is due.',
  },
  {
    q: 'Does anything I enter get uploaded or stored?',
    a: 'No. Every figure runs through plain arithmetic in your browser. Estate values, deductions, and the exemption never leave your device and nothing is persisted after you close the page.',
  },
  {
    q: 'What belongs in each deduction box?',
    a: 'Debts: mortgages, loans, and outstanding bills owed by the estate. Charitable bequests: anything left to qualified charities, which is fully deductible. Funeral and admin: burial costs, executor fees, legal and accounting expenses. State taxes paid: any estate or inheritance tax actually paid to a state, deductible on the federal return. Use fair-market values at the date of death (or the alternate valuation date).',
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
  name: 'Estate Tax Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/estate-tax-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/estate-tax-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/estate-tax-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <EstateTaxCalculatorClient faqs={FAQS} />
    </>
  );
}
