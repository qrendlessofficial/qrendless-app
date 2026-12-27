import type { Metadata } from 'next';
import DayCounterClient from './DayCounterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Day Counter Online — Days Between Two Dates';
const SEO_DESC =
  'Counts total days, weekdays, weekend days, and full weeks between two dates, with an inclusive end-date toggle and a per-weekday breakdown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Does the count include the end date itself?',
    a: "By default yes — the toggle counts both the start and the end date, so a range from today to 30 days out reads 31 days. Turn the toggle off to exclude the end date, which is what you want for elapsed-time questions like how many days have passed since a deadline.",
  },
  {
    q: 'Are public holidays excluded from the weekday count?',
    a: 'No. Weekdays here are every Monday through Friday regardless of holidays, and weekend days are every Saturday and Sunday. If your range spans fixed-date holidays, count them separately and subtract — the per-weekday breakdown makes it easy to see how many of each day fall in your window.',
  },
  {
    q: 'How are full weeks calculated?',
    a: 'Full weeks = floor(total days ÷ 7). A 31-day span contains 4 full weeks plus 3 leftover days. Note that full weeks counted this way measure complete 7-day blocks from the start date, so they can differ from calendar weeks that reset every Monday.',
  },
  {
    q: 'Why is there a 20,000-day limit?',
    a: 'The calculator iterates day-by-day for exact results instead of dividing by averages, which keeps weekday and weekend counts precise across DST and leap-year boundaries. 20,000 days is about 54.8 years — beyond that, the tool shows a red note rather than freezing your browser tab.',
  },
  {
    q: 'Is any of my date data uploaded?',
    a: 'Never. The counting runs as plain JavaScript inside your browser tab — your dates are not sent to any server, stored, or logged. Close the tab and the inputs are gone.',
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
  name: 'Day Counter',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/day-counter/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/day-counter/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/day-counter/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DayCounterClient faqs={FAQS} />
    </>
  );
}
