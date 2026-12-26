import type { Metadata } from 'next';
import SurfaceAreaCalculatorClient from './SurfaceAreaCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Surface Area Calculator Online — 6 3D Shapes';
const SEO_DESC = 'Total surface area of a cube, box, cylinder, sphere, cone, or square pyramid, with the lateral-vs-base split, slant heights, and the exact formula shown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is total surface area built up for each shape?', a: 'It is the sum of every boundary face. Cube: 6s². Box: 2(lw + lh + wh). Cylinder: 2πr² + 2πrh. Sphere: 4πr². Cone: πr² + πr·l with slant l = √(r² + h²). Square pyramid: a² + 2a·l with slant l = √((a/2)² + h²). The tool prints the formula with your numbers substituted.' },
  { q: 'What is slant height and why does the cone need it?', a: 'Slant height l is the straight-line distance from the apex to the rim of the base, computed by Pythagoras from the vertical height and the radius. When you unroll a cone\'s side it becomes a flat sector whose area is πr·l — the vertical height h alone cannot give you that area, which is why l appears in the formula.' },
  { q: 'Does the total include the base?', a: 'Yes — every total is the full closed surface. The breakdown cards separate base from lateral area, so if you are pricing an open tank, an open cone, or a lidless box you can subtract the base portion yourself and pay for only the lateral part.' },
  { q: 'Is anything I type sent over the network?', a: 'No. All six formulas are plain JavaScript evaluated on your device the moment you type. There is no server call, no cookie, and nothing saved after you close the tab — everything runs locally in your browser.' },
  { q: 'What is surface area used for in practice?', a: 'Estimating sheet metal for ducts and tanks, paint or coating coverage for silos and spheres, wrapping and packaging material, insulation sizing, and heat-dissipation estimates — radiators and heat sinks work better with more surface, not more volume.' },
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
  name: 'Surface Area Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/surface-area-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/surface-area-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/surface-area-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SurfaceAreaCalculatorClient faqs={FAQS} />
    </>
  );
}
