import type { Metadata } from 'next';
import AreaCalculatorClient from './AreaCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Area Calculator Online — 9 Shapes + Perimeter';
const SEO_DESC = 'Area of a square, rectangle, triangle, circle, trapezoid, parallelogram, rhombus, pentagon, or sector — plus perimeter where the inputs allow it.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'Which formula does each shape use?', a: 'Square: s². Rectangle: l × w. Triangle: ½ × b × h. Circle: πr². Trapezoid: ½(a + b) × h. Parallelogram: b × h. Rhombus: ½ × d₁ × d₂. Regular pentagon: ¼√(5(5 + 2√5)) × s². Sector: (θ/360) × πr². Each result shows the formula with your numbers plugged in.' },
  { q: 'Why is there no perimeter for the triangle, trapezoid, or parallelogram?', a: 'Base and height alone do not determine those perimeters — infinitely many shapes share the same base and height but have different side lengths, so any number would be a guess. The calculator shows a dash instead. Square, rectangle, circle, rhombus (sides recovered from the diagonals), pentagon, and sector perimeters are exact, so those are shown.' },
  { q: 'How does the rhombus get a perimeter from its diagonals?', a: 'The diagonals of a rhombus bisect each other at right angles, so each side is the hypotenuse of a right triangle with legs d₁/2 and d₂/2: side = √((d₁/2)² + (d₂/2)²). Perimeter is then just 4 × side — with d₁ = 6 and d₂ = 8 every side is exactly 5 and the perimeter is 20.' },
  { q: 'Are my measurements uploaded anywhere?', a: 'No. The whole calculator is a few lines of JavaScript running in your browser — no server request, no cookies, no history. Once you close the tab, the numbers are gone for good.' },
  { q: 'What do people use it for?', a: 'Buying flooring, paint, or turf by area, estimating land on trapezoid-shaped plots, comparing pizza and pan sizes, working out pie-chart sector areas, sizing fabric or sheet-material cuts, and checking homework across every 2D shape in one place.' },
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
  name: 'Area Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/area-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/area-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/area-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <AreaCalculatorClient faqs={FAQS} />
    </>
  );
}
