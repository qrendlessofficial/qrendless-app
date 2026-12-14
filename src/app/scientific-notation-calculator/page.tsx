import type { Metadata } from 'next';
import ScientificNotationCalculatorClient from './ScientificNotationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Scientific Notation Calculator — Convert and Compute';
const SEO_DESC = 'Convert decimals to scientific and engineering notation, expand a×10^b back to decimal, and multiply or divide in notation — exact and free.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What counts as proper scientific notation?', a: 'A value written as a×10^b with 1 ≤ |a| < 10 and b an integer — 45,200 becomes 4.52×10⁴, never 45.2×10³. The calculator always normalizes first, and separately shows the engineering form (exponent a multiple of 3) when you need unit prefixes like kilo or milli.' },
  { q: 'How does multiply/divide in notation work?', a: 'Multiply the mantissas and add the exponents; divide the mantissas and subtract the exponents — then renormalize. For example 6.2×10³ × 5×10⁴ = 31×10⁷, which renormalizes to 3.1×10⁸. Each of those steps is printed in the panel.' },
  { q: 'Is any of this computed on a server?', a: 'No — every conversion and operation runs on-device in plain JavaScript. Nothing is uploaded, nothing is logged, and everything runs locally in your browser once loaded.' },
  { q: 'What are the range and precision limits?', a: 'Results live in 64-bit float space: roughly ±1.8×10³⁰⁸ with 15–17 significant digits. Inputs beyond that range are flagged rather than silently returning Infinity, and exponents are capped where the float would underflow to zero.' },
  { q: 'Who uses scientific notation day to day?', a: 'Chemistry (Avogadro\u2019s number 6.022×10²³), physics constants and astronomy distances, engineering unit conversions, and students checking that a hand-normalized answer matches the machine.' },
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
  name: 'Scientific Notation Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/scientific-notation-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/scientific-notation-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/scientific-notation-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ScientificNotationCalculatorClient faqs={FAQS} />
    </>
  );
}
