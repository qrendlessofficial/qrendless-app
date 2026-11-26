import type { Metadata } from 'next';
import VolumeCalculatorClient from './VolumeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Volume Calculator Online — 8 Shapes in One Tool';
const SEO_DESC = 'Volume for cube, box, cylinder, cone, sphere, pyramid, prism, or ellipsoid — enter dimensions and see the formula with your numbers plugged in.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'Which formula does each shape use?', a: 'Cube: V = s³. Rectangular box: V = l × w × h. Cylinder: V = πr²h. Cone: V = ⅓πr²h. Sphere: V = ⁴⁄₃πr³. Square pyramid: V = ⅓a²h. Triangular prism: V = ½bh × l. Ellipsoid: V = ⁴⁄₃πabc. The tool shows the exact formula with your numbers substituted on every result.' },
  { q: 'Why is a cone exactly one-third of its cylinder?', a: 'A cone with the same base radius and height as a cylinder always fills exactly one-third of it — provable by integrating cross-sectional areas from tip to base, and demoable by pouring three conefuls of water to fill the cylinder. That is why the formula carries the ⅓ factor.' },
  { q: 'What units is the answer in?', a: 'The cube of whatever unit you typed. Enter side lengths in centimeters and the volume is in cubic centimeters (cm³); enter meters and you get cubic meters. Do not mix units inside one shape — convert everything to the same unit first, or the result is meaningless.' },
  { q: 'Why can dimensions be zero or negative in the result?', a: 'They cannot — the calculator rejects any dimension ≤ 0 with a red warning instead of computing, because a box with a negative width or a sphere with no radius has no physical volume. Every shown value is guarded against NaN and division by zero.' },
  { q: 'What do people use a volume calculator for?', a: 'Concrete pours (prisms and boxes), water tank and pool capacity (cylinders and boxes), soil or mulch orders for raised beds, shipping cubic weight for parcels, recipe scaling for round pans (cylinders), and ball or dome sizing (spheres).' },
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
  name: 'Volume Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/volume-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/volume-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/volume-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <VolumeCalculatorClient faqs={FAQS} />
    </>
  );
}
