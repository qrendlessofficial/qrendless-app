import type { Metadata } from 'next';
import TireSizeCalculatorClient from './TireSizeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Tire Size Calculator Online — Diameter, Speedo & Fitment';
const SEO_DESC = 'Free tire size calculator: turn 225/45R17 into sidewall, overall diameter, circumference and revs per mile, then compare speedometer error against stock.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What do the numbers in 225/45R17 mean?',
    a: '225 is the section width in millimetres, 45 is the aspect ratio — sidewall height as a percentage of width (225 × 0.45 = 101.25 mm) — R marks radial construction, and 17 is the rim diameter in inches (17 × 25.4 = 431.8 mm). Overall diameter = 431.8 + 2 × 101.25 = 634.3 mm.',
  },
  {
    q: 'Why does a different tire size change my speedometer?',
    a: 'The speedometer counts wheel revolutions and multiplies them by the factory tire circumference. A taller tire covers more road per revolution, so it turns fewer times and the dash reads low; a shorter tire reads high. A +0.38% diameter change is only 0.2 mph at 60 — past the ±3% rule of thumb, errors become ticket-worthy.',
  },
  {
    q: 'Do my tire sizes get uploaded anywhere?',
    a: 'No. Parsing and geometry run entirely in this browser tab with plain JavaScript — nothing is sent, logged or stored, and everything runs locally in your browser once loaded.',
  },
  {
    q: 'Which sizes can the parser handle?',
    a: 'Standard metric sizes in width/aspectRim form — three digits, slash, two digits, R, two digits (225/45R17). ZR-rated sizes work if you drop the Z (225/45ZR17 becomes 225/45R17). Flotation sizes like 31X10.50R15 and old alphanumeric sizes are out of scope.',
  },
  {
    q: 'Will 225/45R17 physically fit in place of 205/55R16?',
    a: 'On paper yes — the diameters differ just +0.38% (+2.4 mm), ride height rises about 1.2 mm, and the speedometer error stays well inside the ±3% tolerance. But diameter is only one constraint: also confirm wheel width and offset, load index, and real fender clearance at full steering lock and full compression.',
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
  name: 'Tire Size Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/tire-size-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/tire-size-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/tire-size-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TireSizeCalculatorClient faqs={FAQS} />
    </>
  );
}
