import type { Metadata } from 'next';
import GravelCalculatorClient from './GravelCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Gravel Calculator Online — Tons, Yards and Cost';
const SEO_DESC =
  'Convert driveway or path dimensions into cubic yards, tons by gravel type with compaction, and total delivery cost per ton.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the gravel calculator convert volume to tons?',
    a: 'Volume in cubic yards = length (ft) × width (ft) × depth (in) ÷ 12 ÷ 27. Tons = cubic yards × the material density (crushed stone ≈ 1.35, pea gravel 1.4, river rock 1.5, base rock 1.3 tons per cubic yard). With the compaction toggle on, tons are multiplied by 1.05 before pricing.',
  },
  {
    q: 'Why do densities differ between gravel types?',
    a: 'Weight depends on stone size, shape and voids: angular crushed stone interlocks tightly (~1.35 t/yd³), pea gravel and river rock round out with air gaps (1.4–1.5 t/yd³), and fine compacted base rock runs heavier per loose yard. Quarries vary, so treat these as planning densities.',
  },
  {
    q: 'Is anything I type sent to a server?',
    a: 'No — the calculator is pure client-side JavaScript. Your project dimensions, gravel choice and prices stay on your device and are never transmitted, logged or stored.',
  },
  {
    q: 'Should I order the exact tonnage shown?',
    a: 'Round up. Dumped loads settle as fines pack into voids (the 5% compaction factor covers typical settling), delivery minimums often apply, and running short mid-project costs a second delivery fee. Many suppliers round to the nearest half or full ton anyway.',
  },
  {
    q: 'How deep should a gravel driveway be?',
    a: 'A decorative top dressing over firm ground works at 2–3 inches; a driveway that carries cars wants 4–6 inches of compacted base rock in lifts. For a 4″ compacted driveway, enter 4 as the depth and leave compaction on to budget the extra material.',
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
  name: 'Gravel Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/gravel-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/gravel-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/gravel-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GravelCalculatorClient faqs={FAQS} />
    </>
  );
}
