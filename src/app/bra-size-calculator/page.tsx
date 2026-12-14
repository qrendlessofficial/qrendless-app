import type { Metadata } from 'next';
import BraSizeCalculatorClient from './BraSizeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Bra Size Calculator — US UK EU Band and Cup';
const SEO_DESC = 'Find your band and cup size from underbust and bust measurements in inches or cm, with US, UK and EU sizing plus sister-size suggestions.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the band size calculated?',
    a: 'Your underbust is rounded to the nearest even number, floored at 28 — so 31 in becomes a 32 band (the standard US/UK convention). The EU size is shown as the band number plus 15 (a 32 band reads EU 47); many EU brands additionally tag by underbust in centimetres rounded to the nearest 5, which this tool shows as a cross-check.',
  },
  {
    q: 'Why do UK and US cup letters differ?',
    a: 'Same volume, different alphabet. For a 5-inch difference the US writes DD (also sold as E) and the 6th inch DDD (also F), while UK sizing runs DD, E, F, FF, G, GG. This calculator maps the letters per system so the tag you see matches the rack you are shopping from.',
  },
  {
    q: 'Do you keep my measurements?',
    a: 'Not at all. The sizing math runs entirely in your browser the moment you type — nothing is transmitted, logged or saved. Close the tab and the numbers are gone.',
  },
  {
    q: 'The size does not feel right — what now?',
    a: 'Brands grade differently, so treat the result as a starting point. First try the sister size shown below your result (same cup volume on a smaller band, e.g. 32D becomes 30DD). If the band rides up go down a band; if cups wrinkle go down a cup; if tissue spills go up a cup.',
  },
  {
    q: 'How often should I re-measure?',
    a: 'Every 6-12 months, and any time your weight shifts noticeably, you start a new sport regime, or your current band feels loose even on the tightest hook. Elastic also relaxes with wear, so a six-month-old bra can measure differently than the day you bought it.',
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
  name: 'Bra Size Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/bra-size-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/bra-size-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/bra-size-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BraSizeCalculatorClient faqs={FAQS} />
    </>
  );
}
