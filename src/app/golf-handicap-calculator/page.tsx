import type { Metadata } from 'next';
import GolfHandicapCalculatorClient from './GolfHandicapCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Golf Handicap Calculator — WHS Index';
const SEO_DESC = 'Compute a WHS-style golf handicap index from five rounds: score differentials, lowest-two average times 0.96, and course handicap for any slope.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is a score differential computed?',
    a: 'Differential = (gross score − course rating) × 113 ÷ slope rating. The 113 is the standard slope. Example with the defaults: an 85 on a course rated 72.5 with slope 131 gives (85 − 72.5) × 113 ÷ 131 = 10.78. Each round produces one differential, and lower is better.',
  },
  {
    q: 'WHS uses the best 8 of 20 — why only the lowest 2 here?',
    a: 'A full World Handicap System index needs 20 acceptable scores, from which the best 8 differentials are averaged × 0.96. With only five rounds that is impossible, so this tool uses the standard five-round shortcut documented for new players: average the lowest 2 differentials and multiply by 0.96. Treat the result as an estimate of your index — an official one comes from a licensed club, association or handicap app as your score history grows.',
  },
  {
    q: 'Do my scores go anywhere?',
    a: 'No. Every differential, average and stroke number is computed in your browser as you type. Nothing is uploaded, nothing is stored, and refreshing the page clears all five rounds.',
  },
  {
    q: 'Why is my course handicap bigger than my index?',
    a: 'Course handicap translates your index into strokes for a specific set of tees: index × (slope ÷ 113), rounded. On an average course (slope 113) they match; on the default slope of 131 — harder than average for a bogey golfer — an 8.7 index becomes about 10 strokes.',
  },
  {
    q: 'Can I update it during the season?',
    a: 'Yes — that is the point of the five inputs. Type each new round\'s gross score as you play it; the differentials table, the highlighted lowest two and the index recompute instantly. Over a season you will watch the index drop (or drift) as better rounds replace weak ones in the lowest-two window.',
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
  name: 'Golf Handicap Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/golf-handicap-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/golf-handicap-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/golf-handicap-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GolfHandicapCalculatorClient faqs={FAQS} />
    </>
  );
}
