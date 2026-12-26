import type { Metadata } from 'next';
import HorsepowerClient from './HorsepowerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Horsepower Calculator Online — Torque, Force, or Watts';
const SEO_DESC = 'Get horsepower from torque and RPM, force and speed, or kilowatts — with metric PS, kW, and ft-lb/s equivalents computed side by side.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why is horsepower torque × RPM ÷ 5252?',
    a: 'One horsepower is 33,000 ft-lb of work per minute, and a shaft spinning at 1 RPM moves a point 2π feet per minute, so 33,000 ÷ 2π ≈ 5252. The same constant explains why horsepower and lb-ft curves always cross on a dyno graph: at 5,252 rpm the two numbers are equal.',
  },
  {
    q: 'How do force and speed become horsepower?',
    a: 'Power = force × velocity. In imperial units, HP = force(lb) × speed(ft/s) ÷ 550, which simplifies to force × mph ÷ 375 because 60 mph = 88 ft/s. Pushing 800 lb at 60 mph therefore takes 128 hp — the same answer from both forms of the equation.',
  },
  {
    q: 'What is the difference between mechanical hp and metric PS?',
    a: 'US mechanical horsepower is 745.7 watts; metric horsepower (PS, Pferdestärke) is 735.5 watts. So a motor rated 201 hp is also 203.9 PS — European spec sheets look slightly bigger only because the PS unit is about 1.4% smaller.',
  },
  {
    q: 'Does this calculator send anything anywhere?',
    a: 'No. Everything is computed locally with plain JavaScript in your browser — no network requests, no accounts, and no record of the numbers you type.',
  },
  {
    q: 'When would I use each mode?',
    a: 'Torque + RPM for engine and dyno sheets where lb-ft and revs are given. Force + velocity for drawbar, winch, or thrust problems — how fast can 800 lb of pull actually move a load? Watts for EV motors, pumps, and industrial nameplates rated in kilowatts.',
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
  name: 'Horsepower Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/horsepower-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/horsepower-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/horsepower-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HorsepowerClient faqs={FAQS} />
    </>
  );
}
