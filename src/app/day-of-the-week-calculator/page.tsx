import type { Metadata } from 'next';
import DayOfTheWeekCalculatorClient from './DayOfTheWeekCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Day of the Week Calculator — Any Date';
const SEO_DESC =
  'Finds the weekday for any date plus ISO 8601 week number, day-of-year, days left in the year, and a leap-year check — instantly in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the ISO week number calculated?',
    a: 'The calculator follows ISO 8601: weeks start on Monday, and week 1 is the week containing the first Thursday of January (equivalently, the week containing January 4). Internally, each date is anchored at the Thursday of its week, and the week number is the count of 7-day steps from the Thursday of the week that holds January 4.',
  },
  {
    q: 'Why can a late-December date show Week 1 of next year?',
    a: 'ISO week years do not match calendar years at the boundaries. Dates from December 29 through January 3 can belong to week 52 or 53 of the old year or week 1 of the new one, depending on where the Thursday falls. The stat card shows the ISO week year alongside the week number so there is no ambiguity.',
  },
  {
    q: 'What does the day-of-year number mean?',
    a: 'It counts the date position starting at 1 on January 1. In common years December 31 is day 365; in leap years it is day 366, and every date after February 28 shifts up by one. The leap-year test uses the full Gregorian rule: divisible by 4, except centuries, except centuries divisible by 400.',
  },
  {
    q: 'Does it work for dates far in the past or future?',
    a: 'Yes. JavaScript Dates use the proleptic Gregorian calendar for every year, so historical dates resolve correctly — for example July 4, 1776 lands on a Thursday. Very extreme years (roughly before 100 or after 275760) fall outside the reliable range of the underlying Date implementation.',
  },
  {
    q: 'Does the tool see or store my dates?',
    a: 'No network activity is involved at all. The weekday, week number, and countdowns are computed locally in your browser tab — nothing is transmitted, saved, or shared with any server.',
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
  name: 'Day of the Week Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/day-of-the-week-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/day-of-the-week-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/day-of-the-week-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <DayOfTheWeekCalculatorClient faqs={FAQS} />
    </>
  );
}
