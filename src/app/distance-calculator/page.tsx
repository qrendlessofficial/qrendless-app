import type { Metadata } from 'next';
import DistanceCalculatorClient from './DistanceCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Distance Calculator — 2D & 3D with Worked Steps';
const SEO_DESC = 'Compute the straight-line distance between two points in 2D or 3D with the full worked formula and the midpoint coordinates.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What formula does the calculator use?', a: 'The Pythagorean theorem extended to coordinates. In 2D: d = √((x₂ − x₁)² + (y₂ − y₁)²). With the defaults (1, 2) → (4, 6) that is √(3² + 4²) = √25 = 5. In 3D a z-term is added: √(9 + 16 + 49) = √74 ≈ 8.6023 for (1, 2, 3) → (4, 6, 10).' },
  { q: 'How does the 3D version differ from 2D?', a: 'Only by one more squared term under the root — the same right-triangle logic applied twice. Each extra dimension adds Δ-axis² inside the square root; the midpoint simply averages the extra coordinate too: (2.5, 4, 6.5) for the 3D defaults.' },
  { q: 'Is anything sent to a server?', a: 'No. Coordinates, formula steps, midpoint, and the plotted segment are computed with plain JavaScript inside your browser tab. Nothing is uploaded, logged, or stored — the tool runs entirely on your device once the page is loaded.' },
  { q: 'Why is this "as the crow flies" distance?', a: 'The formula measures straight-line (Euclidean) displacement — the shortest path between the two points. Road routes, walking paths, and geodesic distances over the curved Earth will all be longer; use this value for geometry, vector length, or offset checks.' },
  { q: 'Where is a 2D/3D point distance useful?', a: 'Checking GPS waypoints or drone telemetry separations, sizing sprite movement in game maps, verifying CAD model gaps, QA on survey coordinates, and any physics problem that asks for displacement magnitude between two positions.' },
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
  name: 'Distance Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/distance-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/distance-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/distance-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DistanceCalculatorClient faqs={FAQS} />
    </>
  );
}
