import type { Metadata } from 'next';
import CircleCalculatorClient from './CircleCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Circle Calculator Online — r, d, C & Area at Once';
const SEO_DESC = 'Enter any one of radius, diameter, circumference, or area and instantly get all four, with each formula worked out using your numbers.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator work backwards from circumference or area?', a: 'It reduces everything to the radius first. Circumference C gives r = C / 2π; area A gives r = √(A / π); diameter d gives r = d / 2. From the radius the other three follow directly: d = 2r, C = 2πr, and A = πr².' },
  { q: 'Why does the area grow so much faster than the circumference?', a: 'Area scales with the square of the radius while circumference scales linearly. Double the radius and the circumference merely doubles, but the area quadruples — a 20 cm pizza has four times the food of a 10 cm one, not twice.' },
  { q: 'Is anything I enter uploaded or tracked?', a: 'No. The four values come from a handful of JavaScript multiplications in your own browser. Nothing is sent over the network, stored, or shared — refresh the page and everything is gone.' },
  { q: 'What units should I use for the input?', a: 'Any single unit, used consistently. Enter the radius in centimeters and the diameter comes back in centimeters, the circumference in centimeters, and the area in square centimeters (cm²). Mixing units (e.g. radius in inches, area in feet) gives wrong magnitudes, so convert first.' },
  { q: 'What do people use a circle calculator for?', a: 'Common jobs include comparing pizza or pan sizes, estimating fencing or edging from a circumference budget, working out material area for round tables, rugs, pipes, and garden beds, and checking spec sheets that quote only one measurement.' },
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
  name: 'Circle Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/circle-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/circle-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/circle-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CircleCalculatorClient faqs={FAQS} />
    </>
  );
}
