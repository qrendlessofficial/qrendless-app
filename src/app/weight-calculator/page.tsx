import type { Metadata } from 'next';
import WeightCalculatorClient from './WeightCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Weight Calculator Online — W = mg on Any Planet';
const SEO_DESC = 'Calculate weight from mass on Earth, the Moon, Mars, Jupiter and five more worlds — newtons and kgf side by side, with a live nine-body gravity table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the weight calculator use?',
    a: 'Weight is a force: W = m × g, where m is mass in kilograms and g is surface gravity in m/s². A 70 kg person on Earth weighs 70 × 9.80665 = 686.47 N. The kilogram-force column divides newtons by 9.80665 (standard Earth gravity) to express that force in everyday "kg-equivalent" units.',
  },
  {
    q: 'Why does my weight change while my mass stays the same?',
    a: 'Mass is the amount of matter in you and never changes with location. Weight is the gravitational pull on that mass, so it scales with local g: on the Moon (1.62 m/s²) the same 70 kg person weighs about 113 N instead of 686 N — roughly one-sixth of their Earth weight.',
  },
  {
    q: 'Do my inputs stay private?',
    a: 'Completely. All calculations run in your browser — your mass and unit choices never leave your device, no account is needed, and nothing is uploaded or stored.',
  },
  {
    q: 'How accurate are the gravity values for other planets?',
    a: 'Each g is the standard surface gravity used in physics references (Mars 3.71, Jupiter 24.79, Pluto 0.62 m/s²). Gas giants like Jupiter and Saturn have no solid surface, so their values refer to the 1-bar cloud-top level — treat them as reference figures rather than ground-level readings.',
  },
  {
    q: 'When do I need weight in newtons instead of kilograms?',
    a: 'Newtons are required in physics and engineering: spacecraft thrust sizing, structural load calculations, and homework problems. A bathroom scale actually measures force (newtons) and then labels the result in kg or lb by dividing by Earth gravity — this calculator shows both forms at once.',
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
  name: 'Weight Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/weight-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/weight-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/weight-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <WeightCalculatorClient faqs={FAQS} />
    </>
  );
}
