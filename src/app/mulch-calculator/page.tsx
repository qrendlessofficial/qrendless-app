import type { Metadata } from 'next';
import MulchCalculatorClient from './MulchCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mulch Calculator Online — Bags, Volume and Cost';
const SEO_DESC =
  'Work out mulch volume in cubic feet and yards, the exact number of bags and the total cost for any garden bed and depth.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the mulch volume calculated?',
    a: 'Volume in cubic feet = bed length (ft) × bed width (ft) × depth (in) ÷ 12. Divide by 27 for cubic yards. Bags needed = volume ÷ bag size, rounded up to a whole bag, and total cost = bags × price per bag.',
  },
  {
    q: 'How deep should mulch be?',
    a: '2–3 inches is the sweet spot for weed suppression around established plants; 4 inches suits brand-new beds where you are smothering bare soil for the first time. Never pile mulch against tree trunks or stems — the so-called volcano mulch rots bark and invites pests.',
  },
  {
    q: 'Do my garden measurements get uploaded anywhere?',
    a: 'No. The math happens entirely inside this page in your browser — your bed dimensions and prices never reach a server, and nothing is stored once you close the tab.',
  },
  {
    q: 'What about irregular beds and bag settling?',
    a: 'The calculator assumes a simple rectangle. For L-shaped or curved beds, split them into rectangles, add the volumes, then divide by bag size. Real mulch settles and bags can be short-filled, so many landscapers round up one or two bags per job.',
  },
  {
    q: 'Can I budget for several beds at once?',
    a: 'Yes — add the bed areas together (or measure the total planted square footage) and enter that as one combined length × width. The cost per square foot shown under the results makes it easy to compare bulk delivery quotes against bagged prices.',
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
  name: 'Mulch Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mulch-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mulch-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mulch-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MulchCalculatorClient faqs={FAQS} />
    </>
  );
}
