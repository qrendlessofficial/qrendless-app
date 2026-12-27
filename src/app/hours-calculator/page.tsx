import type { Metadata } from 'next';
import HoursCalculatorClient from './HoursCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Hours Calculator — Timesheet Totals & Overtime';
const SEO_DESC = 'Total worked hours across daily shifts with break deductions, overnight handling, decimal and h:mm totals, and overtime versus a threshold.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the worked time for each row computed?', a: 'Worked = (out − in) − break, all in minutes. The default rows give 09:00→17:00 with a 30-minute break = 7 h 30 m, 08:45→17:30 with 45 minutes = 8 h 00 m, and 10:00→16:30 with no break = 6 h 30 m — 22 hours across the three days.' },
  { q: 'How are overnight shifts handled?', a: 'If the out time is earlier than the in time, the shift is assumed to cross midnight and 24 hours are added before subtracting the break — a 22:00→06:00 shift with a 30-minute break computes as 7 h 30 m and gets an "overnight" chip so you can spot it.' },
  { q: 'Why are both decimal and h:mm totals shown?', a: 'Payroll systems usually want decimals (22 h × rate), while schedules read better as 22:00. Both come from the same minute count — the decimal is minutes ÷ 60, so 7 h 30 m is exactly 7.5 with no rounding drift.' },
  { q: 'Does anything I type get stored or sent?', a: 'No. The timesheet lives only in this browser tab — the math runs in local JavaScript and nothing touches a server. Refresh or close the page and every entered time is gone.' },
  { q: 'What counts as overtime here?', a: 'Any row whose paid hours exceed the daily threshold you set (8 h/day by default). Overtime is computed per row, so a 4-hour Monday cannot offset a 10-hour Tuesday — matching how most daily-OT policies work. Public holidays or weekly OT rules need separate handling.' },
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
  name: 'Hours Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/hours-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/hours-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/hours-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HoursCalculatorClient faqs={FAQS} />
    </>
  );
}
