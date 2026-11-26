import type { Metadata } from 'next';
import TriangleCalculatorClient from './TriangleCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Triangle Calculator — Free SSS, SAS & AAS Solver';
const SEO_DESC = 'Solves any triangle from three sides, two sides plus the included angle, or two angles plus a side: all sides, angles, area, and type. Free.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'Which formulas does each mode use?', a: 'Three sides: the Law of Cosines for each angle (cos A = (b² + c² − a²)/2bc) and Heron\'s formula for area, √(s(s−a)(s−b)(s−c)) with s = (a+b+c)/2 — for the default 5-6-7 triangle that gives s = 9 and area = √216 ≈ 14.697. Two sides + included angle: c² = a² + b² − 2ab·cos C and area = ½ab·sin C. Two angles + side: the third angle is 180° minus the other two, then the Law of Sines a/sin A = b/sin B = c/sin C sizes the remaining sides.' },
  { q: 'Why does 5, 6, 12 fail as a triangle?', a: 'The triangle inequality: every two sides must add to strictly more than the third. 5 + 6 = 11 < 12, so the two shorter sides cannot reach — no triangle exists. The calculator rejects such inputs with a clear message rather than producing imaginary angles, and angles that do not sum to exactly 180° are rejected the same way.' },
  { q: 'Is the drawing accurate?', a: 'Yes — the triangle is plotted to scale from your solved sides: vertex A at the origin, B on the baseline at distance c, and vertex C placed by its Law of Cosines coordinates, then fitted into the panel with aspect ratio preserved. If the shape looks flat or lopsided, your numbers genuinely describe that shape.' },
  { q: 'Does anything I enter get sent to a server?', a: 'No. The solver and the scale drawing both run entirely in your browser with plain trigonometry — sides, angles, and results never leave your device and are never stored.' },
  { q: 'Can I solve SSA — two sides and a non-included angle?', a: 'Deliberately not. SSA is the ambiguous case: it can describe two different triangles (or none), so a single answer would be misleading. Use two sides with the angle between them (SAS mode), or restate your problem as two angles plus a side.' },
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
  name: 'Triangle Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/triangle-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/triangle-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/triangle-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TriangleCalculatorClient faqs={FAQS} />
    </>
  );
}
