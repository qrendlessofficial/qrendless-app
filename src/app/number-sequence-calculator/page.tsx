import type { Metadata } from 'next';
import NumberSequenceCalculatorClient from './NumberSequenceCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Number Sequence Calculator Online — nth Term & Sum';
const SEO_DESC = 'Compute arithmetic, geometric, and Fibonacci-like sequences: every term as chips, the nth term, and the partial sum, with a live term-by-term chart.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the sum of an arithmetic sequence calculated?',
    a: 'With the closed-form formula Sn = n(2a1 + (n−1)d)/2 — pairing terms from both ends of the sequence, each pair averages to the same value, so n/2 pairs give the sum without adding term by term. For a1 = 2, d = 3, n = 10: S = 10 × (2×2 + 9×3) / 2 = 155.',
  },
  {
    q: 'What happens when the common ratio r = 1 in a geometric sequence?',
    a: 'The standard geometric sum formula a1(rⁿ − 1)/(r − 1) would divide by zero, but the sequence is simply constant. The calculator switches to the limit form Sn = a1 · n, so 5 repeated 10 times correctly sums to 50. The nth-term formula a1·rⁿ⁻¹ works unchanged since r⁰ = 1.',
  },
  {
    q: 'Does anything I type get uploaded?',
    a: 'No. Terms, nth values, and sums are produced by plain JavaScript running in your browser — nothing is sent to a server, saved, or logged. Once the page has loaded, everything runs entirely on your device.',
  },
  {
    q: 'How large can the terms get?',
    a: 'The calculator uses IEEE-754 doubles: exact integers up to 2⁵³ and magnitudes up to about 1.8 × 10³⁰⁸. Geometric sequences overflow fastest — with ratio 3 the nth term passes that limit near n = 190. Overflowing terms and sums are shown as a dash instead of a wrong number, and the chips stop at the last representable term.',
  },
  {
    q: 'When would I use a Fibonacci-like sequence?',
    a: 'Anywhere each new value is the sum of the previous two: the staircase ways-to-climb counting problem, simplified population models, phyllotaxis spirals, and the classic rabbit-breeding puzzle. Your two starting terms define the entire sequence — 1, 3 gives the Lucas numbers, 2, 2 gives doubled Fibonacci.',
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
  name: 'Number Sequence Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/number-sequence-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/number-sequence-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/number-sequence-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <NumberSequenceCalculatorClient faqs={FAQS} />
    </>
  );
}
