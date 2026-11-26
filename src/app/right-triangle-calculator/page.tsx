import type { Metadata } from 'next';
import RightTriangleCalculatorClient from './RightTriangleCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Right Triangle Calculator Online — Solve Sides & Angles';
const SEO_DESC = 'Solve any right triangle from two knowns — legs, leg + hypotenuse, or leg + angle. Missing sides, both acute angles, area, and perimeter, instantly.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator find the missing sides?', a: 'It picks the right formula for your two knowns. Two legs: the hypotenuse comes from the Pythagorean theorem, c = √(a² + b²). A leg plus the hypotenuse: the other leg is √(c² − a²). A leg plus an acute angle: plain trigonometry — b = a / tan(A) and c = a / sin(A).' },
  { q: 'Why must the hypotenuse be longer than the leg?', a: 'In a right triangle the hypotenuse always sits opposite the 90° angle, so it is the longest side by definition. If you enter c ≤ a, the lengths cannot close into a right triangle and c² − a² would go negative — the calculator flags this instead of inventing a fake result.' },
  { q: 'Which angle is A and which is B?', a: 'Side a sits opposite angle A and side b opposite angle B, with the 90° angle at C. With legs a = 3 and b = 4 you get A = arctan(3/4) ≈ 36.87° and B ≈ 53.13°. The two acute angles of any right triangle always sum to exactly 90°.' },
  { q: 'What are Pythagorean triples?', a: 'Triples are whole-number sets like 3-4-5, 5-12-13, and 8-15-17 that satisfy a² + b² = c² exactly. Any uniform scaling of one also qualifies — 30-40-50 is the 3-4-5 triple × 10. When your triangle matches one of these families, a chip names it next to the results.' },
  { q: 'Is anything I type uploaded or stored?', a: 'No. All of the math is a few lines of JavaScript running inside your browser tab. Your measurements never touch a server, and nothing persists after you close the page.' },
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
  name: 'Right Triangle Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/right-triangle-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/right-triangle-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/right-triangle-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RightTriangleCalculatorClient faqs={FAQS} />
    </>
  );
}
