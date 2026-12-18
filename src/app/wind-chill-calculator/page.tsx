import type { Metadata } from 'next';
import WindChillClient from './WindChillClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Wind Chill Calculator Online — NWS Formula + Frostbite Times';
const SEO_DESC = 'Compute wind chill from air temperature and wind speed with the official NWS equation, plus frostbite risk timing and an instant °C ↔ °F toggle.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Which formula does this wind chill calculator use?',
    a: 'The official NWS/OSC wind chill index in effect since 2001: WC = 35.74 + 0.6215T − 35.75V^0.16 + 0.4275·T·V^0.16, where T is air temperature in °F and V is wind speed in mph. It models how fast moving air strips heat from exposed skin.',
  },
  {
    q: 'Why is no wind chill shown below 3 mph of wind?',
    a: 'The NWS formula is only defined for wind speeds of 3 mph or more and air temperatures of 50 °F or below. At calmer winds the calculator shows an em dash, because with little or no wind the "feels-like" temperature is simply the measured air temperature itself.',
  },
  {
    q: 'When does frostbite become a risk?',
    a: 'NWS guidance ties wind chill to exposed-skin freeze times: near −19 °F frostbite can begin in about 30 minutes, around −28 °F in roughly 15 minutes, −35 °F in about 10 minutes, and below −60 °F in as little as 5 minutes. The risk chip on the page updates live with your inputs.',
  },
  {
    q: 'Does anything I type get uploaded?',
    a: 'No. Every calculation runs locally in your browser with plain JavaScript — your temperature and wind readings never touch a server, are never logged, and vanish when you close the tab.',
  },
  {
    q: 'What should I actually use the wind chill value for?',
    a: 'Dress for the wind chill, not the air temperature. Runners, cyclists, commuters and dog walkers can use it to size gloves and face coverage, and coaches can use the frostbite tiers to shorten or move outdoor practice when the chill drops toward −19 °F.',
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
  name: 'Wind Chill Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/wind-chill-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/wind-chill-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/wind-chill-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <WindChillClient faqs={FAQS} />
    </>
  );
}
