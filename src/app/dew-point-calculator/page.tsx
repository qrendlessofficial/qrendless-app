import type { Metadata } from 'next';
import DewPointClient from './DewPointClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Dew Point Calculator Online — Magnus Formula Comfort';
const SEO_DESC = 'Convert air temperature and relative humidity into dew point with the Magnus equation, mapped to dry-through-oppressive comfort bands in °C or °F.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula computes the dew point here?',
    a: 'The Magnus equation with the Alduchov–Eskridge constants (a = 17.62, b = 243.12 °C): γ = ln(RH/100) + aT/(b+T), then dew point = b·γ/(a−γ). This fit stays accurate to a few tenths of a degree across roughly −40 °C to +50 °C, which is why weather services use it.',
  },
  {
    q: 'Why is dew point better than relative humidity?',
    a: 'Relative humidity depends on the current air temperature, so the same air can read 70% RH at noon and 95% after sunset without any moisture added. Dew point is an absolute moisture measure — a 13 °C dew point means the same mugginess on any day, at any hour.',
  },
  {
    q: 'What dew point actually feels comfortable?',
    a: 'Below about 10 °C (50 °F) most people call the air dry and crisp; 13–18 °C is the comfortable sweet spot, 18–21 °C feels noticeably humid, 21–24 °C very humid, and above 24 °C (75 °F) is oppressive — the range where summer heat advisories usually fire.',
  },
  {
    q: 'Do my readings leave this page?',
    a: 'No — the logarithm math runs entirely on your device inside the browser. Nothing is transmitted, logged, or stored, even between visits; refreshing the page resets every field.',
  },
  {
    q: 'When is dew point more useful than RH?',
    a: 'Comparing days ("was it muggier today or last week?"), tuning greenhouses, wine cellars and humidors, predicting morning fog when the spread (temperature − dew point) drops under 3 °C, and judging indoor condensation risk on windows and ductwork.',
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
  name: 'Dew Point Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/dew-point-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/dew-point-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/dew-point-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DewPointClient faqs={FAQS} />
    </>
  );
}
