import type { Metadata } from 'next';
import ExponentCalculatorClient from './ExponentCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Exponent Calculator Online — Powers & n-th Roots';
const SEO_DESC = 'Compute base^exponent for decimals and negatives, plus n-th roots, with real-number guards and a laws-of-exponents reference.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the exponent calculation work?',
    a: 'The calculator evaluates base^exponent directly. The default 2^10 = 1,024 — two multiplied by itself ten times. Exponents may be negative (2^−10 = 1/1,024 ≈ 0.0009766) or decimal (2^0.5 ≈ 1.4142, the square root of 2).',
  },
  {
    q: 'What about negative bases?',
    a: 'A negative base is fine with whole-number exponents — (−2)^3 = −8. But a negative base with a fractional exponent is generally not a real number (it implies an even root of a negative), so the tool reports "not a real number" instead of showing a misleading decimal.',
  },
  {
    q: 'Is any of this computed on a server?',
    a: 'No — all math runs locally in your browser. No inputs or results are sent over the network, logged, or saved anywhere.',
  },
  {
    q: 'What are the limits of the result?',
    a: 'Results display with up to 12 significant digits. Values beyond roughly 1.8 × 10³⁰⁸ overflow the 64-bit float range and are reported as undefined rather than shown as a fake "Infinity". 0 raised to a negative power is undefined (division by zero) and is flagged too.',
  },
  {
    q: 'When would I use the n-th root mode?',
    a: 'Whenever you know the result of a power and need the rate back: cube roots for volumes, fourth roots for finance-style geometric means, or any index n. It computes base^(1/n) — including real odd roots of negatives, like the cube root of −27 = −3.',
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
  name: 'Exponent Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/exponent-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/exponent-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/exponent-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ExponentCalculatorClient faqs={FAQS} />
    </>
  );
}
