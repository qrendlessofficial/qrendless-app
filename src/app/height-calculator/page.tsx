import type { Metadata } from 'next';
import HeightCalculatorClient from './HeightCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Height Calculator Online — Predict a Child’s Adult Height';
const SEO_DESC =
  'Predict a child’s adult height with the mid-parental method from both parents’ heights, plus a typical ±2 in range, in cm or inches.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the height calculator use?',
    a: 'The mid-parental method: add the mother’s and father’s heights and divide by two, then add 2.5 in (6.4 cm) for a boy or subtract 2.5 in for a girl. The statistical range shown is ±2 in (±5 cm) around that midpoint.',
  },
  {
    q: 'Why is the adjustment different for boys and girls?',
    a: 'Adult men average about 5 in (13 cm) taller than adult women, and the mid-parental formula splits that average difference evenly — hence +2.5 in toward the male mean for boys and −2.5 in toward the female mean for girls.',
  },
  {
    q: 'Is my family’s height data stored or shared?',
    a: 'Fully private — the page does all the math on your own device. Heights are never sent to a server, never logged, and disappear the moment you close the browser tab.',
  },
  {
    q: 'How accurate is the prediction?',
    a: 'It is a population-level statistical estimate, not a measurement of your child. Most children land within ±2 in of the mid-parental figure and nearly all within ±4 in; nutrition, sleep, health conditions and puberty timing all shift the outcome, so treat it as a talking point rather than a forecast.',
  },
  {
    q: 'When is the current height and age input useful?',
    a: 'Enter your child’s current height (and age for context) to see the growth remaining between today and the predicted adult height — for example, an 8-year-old at 50 in is about 19.5 in short of a 69.5 in prediction, most of which arrives during the adolescent growth spurt.',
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
  name: 'Height Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/height-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/height-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/height-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HeightCalculatorClient faqs={FAQS} />
    </>
  );
}
