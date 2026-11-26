import type { Metadata } from 'next';
import HeatIndexClient from './HeatIndexClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Heat Index Calculator Online — NWS Heat Risk Bands';
const SEO_DESC = 'Calculate how hot it feels from air temperature and relative humidity using the NWS Rothfusz regression, with caution-to-extreme-danger heat risk bands.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Which heat index formula does this use?',
    a: 'The NWS Rothfusz multiple regression of Steadman\'s apparent-temperature table — the nine-term equation in T (°F) and RH (%) — plus its two standard corrections: a dry-air subtraction when RH is under 13% (80–112 °F) and a high-humidity addition when RH exceeds 85% (80–87 °F).',
  },
  {
    q: 'Is the heat index measured in the shade?',
    a: 'Yes — the NWS heat index assumes shade and light wind. In direct summer sun, apparent temperature can run up to 15 °F higher than the calculated value, so treat the result as a conservative floor for open-sun activities like fields, courts, and worksites.',
  },
  {
    q: 'What do the risk bands mean?',
    a: 'Below 80 °F is normal. 80–90 °F is caution — fatigue possible with prolonged exposure. 90–103 °F is extreme caution — heat cramps and heat exhaustion likely, heat stroke possible. 103–124 °F is danger — heat stroke highly likely. 125 °F and above is extreme danger.',
  },
  {
    q: 'Is anything I type sent to a server?',
    a: 'Never. The regression runs entirely in your browser as plain JavaScript — your weather inputs stay on your device, are not logged anywhere, and disappear when you close the tab.',
  },
  {
    q: 'Who actually uses a heat index calculator?',
    a: 'Coaches scheduling practice under heat rules, construction and warehouse managers applying OSHA-style rest-break guidance, runners choosing easy days, and parents checking whether it is safe for kids to play outside — all rely on heat index rather than the raw thermometer.',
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
  name: 'Heat Index Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/heat-index-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/heat-index-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/heat-index-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HeatIndexClient faqs={FAQS} />
    </>
  );
}
