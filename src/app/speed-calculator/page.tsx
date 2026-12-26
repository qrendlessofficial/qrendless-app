import type { Metadata } from 'next';
import SpeedCalculatorClient from './SpeedCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Speed Calculator Online — Solve Speed, Distance & Time';
const SEO_DESC = 'Solve for speed, distance, or time and see km/h, mph, m/s, and knots at once — trip math with km, miles, and meter units plus h/min/s durations.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Which formulas does the solver use?',
    a: 'The constant-speed triangle: speed = distance ÷ time, distance = speed × time, and time = distance ÷ speed. Internally everything converts to meters and seconds (1 mi = 1609.344 m, 1 kn = 1852 m/h), then the answer is rendered in every supported unit at once.',
  },
  {
    q: 'Why do I see four speed units instead of one?',
    a: 'The same speed is meaningful in different contexts: km/h for road signs, mph in the US and UK, m/s in physics, and knots in marine and aviation. All four are exact conversions of one result — 66.67 km/h is always 41.42 mph, 18.52 m/s, and 36.00 kn, never approximations.',
  },
  {
    q: 'Is anything sent to a server when I use it?',
    a: 'No. Every conversion and solve happens locally in your browser tab — your trip numbers never leave your device, and the tool runs entirely on your device once the page has loaded.',
  },
  {
    q: 'Is the result my average speed or my instantaneous speed?',
    a: 'It is your average speed over the whole distance: total distance divided by total time. Real trips include stops, traffic, and hills, so instantaneous speed along the way varies — the result is the single constant pace that would cover the same distance in the same time.',
  },
  {
    q: 'What are practical uses for this calculator?',
    a: 'Estimate a road-trip ETA (240 km at 60 km/h = 4 hours), convert treadmill pace between km/h and mph, work out a cycling average, or solve physics homework where m/s is required — all with the same inputs.',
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
  name: 'Speed Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/speed-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/speed-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/speed-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SpeedCalculatorClient faqs={FAQS} />
    </>
  );
}
