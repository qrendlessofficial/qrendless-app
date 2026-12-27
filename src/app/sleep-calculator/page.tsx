import type { Metadata } from 'next';
import SleepCalculatorClient from './SleepCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Sleep Calculator — Wake Up Rested';
const SEO_DESC = 'Work out the best bedtime to wake up refreshed: enter your alarm time and fall-asleep lag to see bedtimes for 3-6 complete 90-minute sleep cycles.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the calculator compute bedtimes?',
    a: 'Bedtime = wake time − fall-asleep latency − (n × 90 minutes), for n = 6, 5, 4 and 3 cycles. With the defaults (wake at 7:00 AM, 14-minute latency) that is 9:46 PM for 6 cycles (9 h), 11:16 PM for 5 (7.5 h), 12:46 AM for 4 (6 h) and 2:16 AM for 3 (4.5 h). The "Go to bed now" mode runs the same math in reverse: wake time = now + latency + n × 90.',
  },
  {
    q: 'What is fall-asleep latency?',
    a: 'The time it takes you to actually drift off after lights out — about 14 minutes on average for healthy adults. Because the goal is cycle-aligned wake-ups, the calculator subtracts that lag from bedtimes (or adds it in bed-now mode), so the listed time is when to get into bed, not when to hope you are asleep.',
  },
  {
    q: 'Does this tool send my times anywhere?',
    a: 'No. The clock math runs locally in your browser as you type — no requests, no storage, no tracking. The "Go to bed now" mode reads your device clock once to anchor the wake-time list and nothing else.',
  },
  {
    q: 'Is 90 minutes exact for everyone?',
    a: 'No — 90 minutes is the population average; individual cycles run roughly 80-100 minutes and vary night to night. Treat the listed times as a target zone rather than a guarantee, and note this is a planning aid, not medical advice: persistent insomnia or daytime sleepiness deserves a doctor, not a calculator.',
  },
  {
    q: 'Can I use it for naps?',
    a: 'Yes. Pick "Wake up at", enter your nap deadline as the wake time, and read the 3- or 4-cycle rows only if you want a full sleep-block nap; for a short nap, one cycle (90 min) plus your latency tells you when to lie down — e.g. asleep by 2:30 PM for a 4:00 PM wake-up.',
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
  name: 'Sleep Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/sleep-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/sleep-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/sleep-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SleepCalculatorClient faqs={FAQS} />
    </>
  );
}
