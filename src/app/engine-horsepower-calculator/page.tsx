import type { Metadata } from 'next';
import EngineHorsepowerClient from './EngineHorsepowerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Engine HP Calculator Online — From ET & Trap Speed';
const SEO_DESC = 'Estimate crank horsepower from drag-strip results — quarter-mile ET, eighth-mile ET, and trap-speed racer formulas scaled to your vehicle weight.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula turns a quarter-mile time into horsepower?',
    a: 'Hale\'s racer formula: HP = weight ÷ (ET ÷ 5.825)³. It inverts the physics relation ET = 5.825 × (weight/HP)^⅓, so a 3,400 lb car running 13.5 seconds works out to roughly 273 hp at the crank. The eighth-mile version uses the 3.839 constant instead.',
  },
  {
    q: 'Why does the trap-speed number differ from the ET number?',
    a: 'ET is vulnerable to launch quality, traction, gearing, and reaction time, while trap speed reflects power at the top end of the strip. Fox\'s speed formula, HP = weight × (mph/234)³, usually reads a bit lower on hook-heavy street cars — treat the gap between methods as the margin of error.',
  },
  {
    q: 'Is this crank hp or wheel hp?',
    a: 'The classic formulas approximate flywheel (crank) horsepower. To compare with a chassis dyno, remember a typical drivetrain eats 10–15% before the wheels, so a 273 hp crank estimate corresponds to roughly 235–245 whp on a rear-wheel dyno.',
  },
  {
    q: 'Are my time slips uploaded anywhere?',
    a: 'No — the estimates are computed entirely in your browser with plain JavaScript. Your vehicle weight and ETs never leave the page, are not stored, and disappear on refresh.',
  },
  {
    q: 'When do racers actually use these estimates?',
    a: 'Sanity-checking a build before buying parts, verifying whether a "400 hp" car genuinely pulls like 400 hp, predicting bracket-race class performance, and reading weather swings — cooler, denser air lowers ET with zero mechanical change, which is why slips vary between rounds.',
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
  name: 'Engine Horsepower Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/engine-horsepower-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/engine-horsepower-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/engine-horsepower-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <EngineHorsepowerClient faqs={FAQS} />
    </>
  );
}
