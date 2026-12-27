import type { Metadata } from 'next';
import ElectricityCalculatorClient from './ElectricityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Electricity Calculator — kWh & Cost Per Appliance';
const SEO_DESC = 'Add appliances with wattage, hours per day and count to get kWh and cost per day and month at your electricity rate, and spot the biggest consumer.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is appliance energy use calculated?', a: 'Energy in kilowatt-hours is watts × hours × count ÷ 1000 — for example four 60 W bulbs running 5 hours a day draw 60 × 5 × 4 ÷ 1000 = 1.2 kWh per day. Monthly figures multiply the daily kWh by 30, and cost is simply kWh × your tariff rate in dollars per kWh.' },
  { q: 'Why does my actual bill differ from the estimate?', a: 'Nameplate wattage is a worst-case figure — a fridge compressor cycles on and off, a heater modulates once the room is warm, and chargers draw far less as batteries fill. Time-of-use tariffs and tiered pricing also change the effective rate. Treat the result as a flat-rate approximation of continuous usage.' },
  { q: 'Does my appliance list get uploaded anywhere?', a: 'No. Everything is computed on your device in the browser — your appliance names, wattages and rates never touch a server, are not saved, and disappear when you close the tab.' },
  { q: 'What counts as the "biggest consumer"?', a: 'The appliance row with the highest monthly cost, which is the same as the highest monthly kWh at a single flat rate. Because the ranking is proportional, it stays the same even if you change the rate — only the dollar figures move.' },
  { q: 'What is a practical way to use this calculator?', a: 'Rank your five biggest loads before a rate increase, estimate what a new space heater or dryer adds per month, or compare a 60 W incandescent against a 9 W LED: same hours, same count, about 85% less cost on that row.' },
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
  name: 'Electricity Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/electricity-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/electricity-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/electricity-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ElectricityCalculatorClient faqs={FAQS} />
    </>
  );
}
