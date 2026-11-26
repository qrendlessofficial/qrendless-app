import type { Metadata } from 'next';
import TimeDurationCalculatorClient from './TimeDurationCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Time Duration Calculator — Every Unit + Business Days';
const SEO_DESC = 'Measure the span between two datetimes in days, hours, minutes, seconds, weeks, and business days, with a full unit breakdown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the breakdown computed?', a: 'The gap between the two datetimes is measured in exact milliseconds, floored to whole seconds, then split by successive division-and-remainder: full days (÷ 86,400), then hours (÷ 3,600), minutes (÷ 60), and leftover seconds. The decimal totals — 11.4 days, 273.5 hours, 16,410 minutes for the defaults — all come from the same raw millisecond count, so they always agree.' },
  { q: 'How are business days counted?', a: 'Calendar dates falling Monday–Friday from the start date through the end date, inclusive of both endpoint days. A 9 a.m. Monday start still counts Monday in full. Weekends are excluded; public holidays are not — subtract those for your region separately. The defaults (Mon Jan 6 → Fri Jan 17, 2025) count 10 business days.' },
  { q: 'Do daylight saving shifts affect the result?', a: 'The total is the true elapsed time, so a span crossing a spring-forward transition contains one 23-hour "day" and fall-back contains a 25-hour one. The seconds-based breakdown reflects that exactly; only the weeks+days form, which chops at fixed 24-hour blocks, can sit an hour off a calendar-day reading.' },
  { q: 'Is anything I enter uploaded or kept?', a: 'No — the two datetimes never leave the page. All math runs in local JavaScript inside your browser, with no server call, storage, or cookie involved, so the tool is equally usable offline.' },
  { q: 'When would I need this instead of a date calculator?', a: 'Any time precision below whole days matters: SLA and turnaround clocks in hours, rental or booking spans in exact minutes, sprint and build durations in seconds, contract terms in weeks + days, and countdown-style stats where "2 weeks, 4 days" reads better than 11.4.' },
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
  name: 'Time Duration Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/time-duration-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/time-duration-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/time-duration-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TimeDurationCalculatorClient faqs={FAQS} />
    </>
  );
}
