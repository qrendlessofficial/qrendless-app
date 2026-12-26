import type { Metadata } from 'next';
import PythagoreanTheoremCalculatorClient from './PythagoreanTheoremCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Pythagorean Theorem Calculator — Solve for a, b, or c';
const SEO_DESC = 'Solve a² + b² = c² for any missing side. Enter two of a, b, c to get the third, with a worked equation, verification, and triple detection.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How do I solve for each side?', a: 'The dropdown rearranges the same equation. Hypotenuse: c = √(a² + b²). Leg a: a = √(c² − b²). Leg b: b = √(c² − a²). You always enter the two sides you know and the calculator returns the third, then verifies a² + b² = c² on the result.' },
  { q: 'Why does the calculator reject a hypotenuse shorter than a leg?', a: 'If c ≤ b, then c² − b² is zero or negative and √(c² − b²) has no real answer. Geometrically, the hypotenuse is the side opposite the 90° angle, so it must be the longest side — anything shorter cannot form a right triangle.' },
  { q: 'Does the theorem work with decimals and fractions?', a: 'Yes — a² + b² = c² holds for any positive real lengths, not just integers. What changes is whether the result is "nice": 3 and 4 give exactly 5, while 1 and 1 give √2 ≈ 1.4142. The worked-equation line shows your actual numbers either way.' },
  { q: 'What counts as a Pythagorean triple?', a: 'Three whole numbers that satisfy the theorem exactly, like 3-4-5, 5-12-13, and 8-15-17 — plus every uniform multiple of them (6-8-10 is 3-4-5 × 2). When your inputs land on one of these families, the calculator shows a detection chip; decimal sides like 1.5-2-2.5 count as the 3-4-5 family scaled by 0.5.' },
  { q: 'Is anything I enter sent to a server?', a: 'Never. The squaring, adding, and square roots happen in your browser with plain JavaScript. Nothing is uploaded, logged, or stored — the page runs entirely on your device once loaded.' },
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
  name: 'Pythagorean Theorem Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/pythagorean-theorem-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/pythagorean-theorem-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/pythagorean-theorem-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PythagoreanTheoremCalculatorClient faqs={FAQS} />
    </>
  );
}
