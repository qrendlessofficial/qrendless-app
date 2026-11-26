import type { Metadata } from 'next';
import HelocCalculatorClient from './HelocCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free HELOC Calculator Online — Draw & Repayment Payments';
const SEO_DESC = 'Free HELOC calculator. See your interest-only payment during the draw period, the higher amortized payment when repayment begins, and total interest across both phases.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why does my payment jump when the draw period ends?',
    a: 'During the draw period most HELOCs require interest only, so nothing touches the principal balance. When repayment begins, the entire balance amortizes over the remaining term. On the defaults — $40,000 drawn at 8.5% — the draw-phase payment is $283.33 per month, and the repayment-phase payment jumps to about $347.13 amortized over 20 years. Budget for the higher number now, not when the jump hits.',
  },
  {
    q: 'Are HELOC rates fixed like this calculator assumes?',
    a: 'No — HELOC rates are usually variable, indexed to the prime rate plus a margin, so they move whenever the Fed moves. This tool applies a fixed-rate assumption so the two phases are directly comparable; treat the outputs as a snapshot at today\'s rate. If prime rises 1 point, every figure scales roughly with it — rerun the numbers at a rate 1–2 points higher to stress-test affordability.',
  },
  {
    q: 'How is my maximum line size determined?',
    a: 'The same combined loan-to-value cap as any secured borrowing: home value × max LTV minus your current mortgage balance. At the default $450,000 value, $250,000 balance, and 85% LTV, the maximum line is $132,500. If your planned draw exceeds the line, the tool shows a red warning — lenders also weigh income, credit score, and debt-to-income on top of the LTV math.',
  },
  {
    q: 'Does this calculator send my home value or balances anywhere?',
    a: 'No. Everything is computed locally in your browser with plain JavaScript — no property records lookup, no credit pull, no server contact at all.',
  },
  {
    q: 'What happens if I only pay interest for the whole draw period?',
    a: 'Exactly what the name says: the balance never shrinks. In the default scenario you pay $34,000 of interest over 10 draw years and still owe the full $40,000 when repayment starts — the calculator adds that draw-phase interest to the repayment-phase interest so the true lifetime cost (about $77,000 on the defaults) is visible, not just the low monthly minimum.',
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
  name: 'HELOC Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/heloc-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/heloc-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/heloc-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HelocCalculatorClient faqs={FAQS} />
    </>
  );
}
