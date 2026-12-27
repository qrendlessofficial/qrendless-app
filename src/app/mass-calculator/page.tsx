import type { Metadata } from 'next';
import MassCalculatorClient from './MassCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mass Calculator Online — Weight from Volume and Density';
const SEO_DESC =
  'Convert any volume in m³, L, cm³ or in³ into mass using ten built-in material densities or a custom value — shown in kg, g, lb and tons.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the mass calculator use?',
    a: 'm = ρ × V. Your volume is converted to cubic metres and multiplied by the material’s density in kg/m³, giving mass in kilograms — then displayed simultaneously in grams, pounds and metric tons.',
  },
  {
    q: 'Why do material densities matter so much?',
    a: 'The same 2 m³ is 2,000 kg as water, 5,400 kg as aluminium, 15,740 kg as iron and 38,600 kg as gold. Density is the entire multiplier — which is also why switching material in the select changes the result instantly.',
  },
  {
    q: 'Is anything I calculate stored or transmitted?',
    a: 'No uploads, no accounts, no storage — the conversion happens entirely in your browser and disappears when you close the tab. Nothing about your volumes or materials ever reaches a server.',
  },
  {
    q: 'How accurate are the built-in densities?',
    a: 'They are typical room-temperature reference values. Real stock varies: concrete runs 2,300–2,500 kg/m³ depending on mix and reinforcement, moisture swells wood well past 750 kg/m³, and alloys shift with composition — use the custom density input when you know your material’s real value.',
  },
  {
    q: 'What is a practical use for this calculator?',
    a: 'Load planning: a 2 m³ aquarium of water weighs 2,000 kg (about 4,409 lb) before the tank and stand, so you can check a floor can take it. It is equally handy for estimating shipping weights of metal stock or the payload a truck bed can legally carry.',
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
  name: 'Mass Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mass-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mass-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mass-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MassCalculatorClient faqs={FAQS} />
    </>
  );
}
