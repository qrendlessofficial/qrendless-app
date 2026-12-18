import type { Metadata } from 'next';
import DensityCalculatorClient from './DensityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Density Calculator Online — Solve ρ = m ÷ V Instantly';
const SEO_DESC =
  'Solve for density, mass or volume in g, kg, lb, cm³, L, m³ or in³ — with a water float-or-sink check and material references.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the density calculator use?',
    a: 'ρ = m ÷ V, rearranged as m = ρ × V or V = m ÷ ρ depending on what you solve for. Internally everything converts to grams and cubic centimetres, so mixing units — say kilograms against litres — still produces a correct result.',
  },
  {
    q: 'Why does the float-or-sink check work in any unit combination?',
    a: 'Water is 1 g/cm³, which is exactly 1 kg/L and 1,000 kg/m³ — the same number in the units people actually use. The tool converts your sample’s density to g/cm³ and compares it to that reference, so the verdict holds no matter which units you typed.',
  },
  {
    q: 'Is anything I enter uploaded or saved?',
    a: 'No — it is plain JavaScript running in your browser tab. Your measurements and material choices are never sent over the network and vanish when you close the page.',
  },
  {
    q: 'What are the limits of this calculation?',
    a: 'It assumes a uniform material at constant temperature. Density drifts with temperature — room-temperature water is 0.998 g/cm³, near freezing 1.000, near boiling about 0.972 — and alloys or porous materials vary batch to batch, so treat listed values as typical references.',
  },
  {
    q: 'How do I identify an unknown metal with it?',
    a: 'Weigh the sample, measure its volume by water displacement, and solve for density. Around 2.7 g/cm³ points to aluminium, 7.87 to iron or steel, and 19.3 to gold — which is also how you unmask pyrite, the “fool’s gold” that looks similar but sits near 5 g/cm³.',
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
  name: 'Density Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/density-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/density-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/density-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DensityCalculatorClient faqs={FAQS} />
    </>
  );
}
