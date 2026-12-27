import type { Metadata } from 'next';
import SlopeCalculatorClient from './SlopeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Slope Calculator — Two Points or Point + Angle';
const SEO_DESC = 'Find the slope of a line from two points or a point plus angle, with the angle in degrees, point distance, and the y = mx + b equation.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is slope computed from two points?', a: 'Slope is rise over run: m = (y₂ − y₁) / (x₂ − x₁). With the defaults (1, 2) and (4, 8) that is (8 − 2) / (4 − 1) = 6 / 3 = 2. The calculator also reports the line angle as atan(m) in degrees — 63.435° for m = 2 — and the straight-line distance between the two points.' },
  { q: 'What happens when the line is vertical?', a: 'If the two x-values are equal the run is zero and division is impossible, so the slope is undefined — the panel shows a red "undefined (vertical line)" state instead of a number. The same guard fires in Point + Angle mode if you enter exactly 90° (or −90°), where the tangent blows up.' },
  { q: 'How does the Point + Angle mode work?', a: 'It uses m = tan(angle). A line through (1, 2) at 63.435° has tan(63.435°) ≈ 2, so the resulting slope matches the two-point example. Angles are measured counter-clockwise from the positive x-axis; negative angles give downhill (negative) slopes.' },
  { q: 'How do I get the line equation y = mx + b?', a: 'The intercept comes from b = y₁ − m·x₁ — plug either known point into y = mx + b and solve for b. For the defaults, b = 2 − 2 × 1 = 0, so the equation is y = 2x. In Point + Angle mode the same formula uses your single point.' },
  { q: 'Is anything uploaded or stored?', a: 'No. Every calculation — slope, angle, distance, intercept, and the plotted graph — runs entirely in your browser with plain JavaScript. Your coordinates never leave the page; there is no server call, cookie, or account involved.' },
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
  name: 'Slope Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/slope-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/slope-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/slope-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SlopeCalculatorClient faqs={FAQS} />
    </>
  );
}
