import type { Metadata } from 'next';
import TimeCalculatorClient from './TimeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Time Calculator — Add/Subtract Durations & Clock Math';
const SEO_DESC = 'Add or subtract days, hours, minutes, and seconds with borrowing, plus clock-time math that wraps correctly across midnight.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the duration math normalize units?', a: 'Everything is converted to seconds first — days × 86,400 + hours × 3,600 + minutes × 60 + seconds — added or subtracted in one number, then split back with division and remainder. That automatically handles "borrowing": 1 d 8 h 30 m 45 s + 4 h 45 m 50 s becomes 1 d 13 h 16 m 35 s without manual carrying.' },
  { q: 'What if subtraction goes below zero?', a: 'The result is shown with a minus sign and its absolute breakdown — for example 30 m − 45 m gives −15 m 0 s — plus a note flagging the negative duration. That is genuinely useful when the "base" value is an estimate, but treat it as an overshoot rather than a length of time.' },
  { q: 'How does the clock section handle midnight?', a: 'Clock times are minutes since midnight, the offset is applied, then the total wraps modulo 1,440 minutes (24 hours). 23:30 + 2 h 30 m lands on 02:00, and a "next day" chip appears; subtracting past 00:00 shows a "previous day" chip instead.' },
  { q: 'Does any of this data leave my device?', a: 'Never. Durations, clock arithmetic, and totals are computed with plain JavaScript in your browser session — nothing is transmitted, saved, or shared, and closing the tab erases everything you typed.' },
  { q: 'When is this more practical than a spreadsheet?', a: 'Media editing (adding clip lengths), cooking schedules (chain multiple timers), lab timing (seconds-level precision), and shift handovers (who takes over at 01:30 next day) — anywhere quick, borrowing-safe time arithmetic beats typing custom formulas.' },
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
  name: 'Time Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/time-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/time-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/time-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TimeCalculatorClient faqs={FAQS} />
    </>
  );
}
