import type { Metadata } from 'next';
import MarriageTaxCalculatorClient from './MarriageTaxCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Marriage Tax Calculator — Bonus or Penalty 2025';
const SEO_DESC = 'Compare 2025 federal income tax as a married couple filing jointly versus two single filers, and see whether marriage is a bonus or a penalty in dollars.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the marriage bonus or penalty calculated?',
    a: 'The tool computes tax twice with the official 2025 IRS brackets (Rev. Proc. 2024-40). Married filing jointly: both incomes are added, the $30,000 joint standard deduction is subtracted, and the combined taxable income is taxed on the MFJ brackets. Unmarried: each income is taxed alone on the single brackets with a $15,000 deduction. The difference (MFJ tax − two-singles tax) is the bonus when negative, the penalty when positive.',
  },
  {
    q: 'Why do two similar incomes often pay more married?',
    a: 'The MFJ bracket widths are not exactly double the single brackets throughout. Two equal incomes stack on top of each other, pushing more of the combined income into higher brackets than two separate single filers would reach — the classic marriage penalty. Couples with very different incomes get the opposite effect: the lower earner effectively fills the unused low brackets, producing a bonus.',
  },
  {
    q: 'What does the custom deduction option mean?',
    a: 'Standard mode uses the real 2025 standard deductions ($30,000 joint, $15,000 per single). Custom mode lets you enter an itemized deduction amount per return — the married return subtracts twice your entry (mirroring the doubled standard deduction) and each single return subtracts it once, keeping the comparison apples-to-apples.',
  },
  {
    q: 'Does anything I enter leave my browser?',
    a: 'No. All bracket math runs locally in your browser. Both incomes and the deduction choice never reach a server, are never stored, and disappear when you close the page.',
  },
  {
    q: 'What does this calculator leave out?',
    a: 'It compares federal income tax on wages only — no payroll taxes, credits (Child Tax Credit, EITC), capital gains, head-of-household status, or state income tax, several of which also create marriage bonuses or penalties. The result is the pure bracket-structure effect on 2025 federal income tax.',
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
  name: 'Marriage Tax Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/marriage-tax-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/marriage-tax-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/marriage-tax-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MarriageTaxCalculatorClient faqs={FAQS} />
    </>
  );
}
