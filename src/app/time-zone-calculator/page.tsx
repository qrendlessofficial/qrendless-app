import type { Metadata } from 'next';
import TimeZoneCalculatorClient from './TimeZoneCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Time Zone Calculator — Convert Any IANA Zone Instantly';
const SEO_DESC = 'Convert a date and time between 22 major IANA time zones with automatic DST handling, offset differences, and a live world clock.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the conversion actually work?', a: 'It uses Intl.DateTimeFormat with the timeZone option — your browser ships the full IANA tz database, so nothing is faked. The same instant is formatted in both zones, each zone\u2019s UTC offset is recovered with the formatToParts trick (zoned wall time minus instant = offset), and the difference between the two offsets is the conversion gap, e.g. New York −5 h → Tokyo +9 h = 14 hours.' },
  { q: 'Does it handle daylight saving time?', a: 'Yes — because the offsets come from your browser\u2019s tz database, each conversion uses the rules in force at that exact moment. New York is UTC−5 in January but UTC−4 in July, and the New York → Tokyo difference flips between 14 and 13 hours accordingly. A wall time that does not exist (spring-forward gap) is snapped to the moment Intl resolves it to, with a note.' },
  { q: 'Is any time data sent over the network?', a: 'Not a single request. The zone tables are built into your browser and all formatting runs in JavaScript on this page — you can convert times with Wi-Fi turned off, and no timestamps are logged or stored anywhere.' },
  { q: 'How should I read the date & time input?', a: 'It is wall-clock time in the From zone — type 2025-03-09 01:30 while New York is selected and you are asking "what moment is 1:30 a.m. in New York?". The default fills with the current wall time in the From zone; clearing the field makes the tool follow your browser\u2019s live clock.' },
  { q: 'What is this tool best for?', a: 'Scheduling cross-timezone meetings without a spreadsheet ("9 a.m. in New York is what in Sydney?"), checking shift handovers across offices, deadline planning for distributed teams, and a quick glance at the live world clock for 22 major business hubs.' },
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
  name: 'Time Zone Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/time-zone-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/time-zone-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/time-zone-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TimeZoneCalculatorClient faqs={FAQS} />
    </>
  );
}
