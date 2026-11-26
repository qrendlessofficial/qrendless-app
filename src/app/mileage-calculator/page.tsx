import type { Metadata } from 'next';
import MileageCalculatorClient from './MileageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Mileage Calculator Online — Fuel Cost & IRS-Style Rate';
const SEO_DESC = 'Free mileage calculator: fuel needed and trip cost from distance, MPG and gas price, plus IRS-style per-mile reimbursement and monthly commute cost.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is trip fuel cost calculated?',
    a: 'Gallons = trip miles ÷ MPG, and cost = gallons × price per gallon — 240 mi at 30 MPG and $3.65 needs 8.0 gallons, or $29.20. With round trip on, the miles double, so gallons and cost double too. Cost per passenger divides the total by riders; cost per mile divides it by total miles driven.',
  },
  {
    q: 'What does the IRS-style mileage rate cover?',
    a: 'A standard-style per-mile rate (the 2025 figure is $0.70, editable here) approximates the full cost of owning and driving a car — fuel plus depreciation, maintenance, insurance and registration — so it normally exceeds fuel alone. Use it to sanity-check an employer payout or a mileage expense claim.',
  },
  {
    q: 'Where does my data go when I use this calculator?',
    a: 'Nowhere. Every figure is computed locally in your browser with plain JavaScript — no uploads, no server calls, no analytics on your inputs. Trip distances, commuting habits and reimbursement amounts never leave the device.',
  },
  {
    q: 'Why is my real MPG lower than the window sticker?',
    a: 'Official MPG assumes ideal conditions. Short trips, cold starts, idling in traffic, sustained highway speed, heavy loads, roof racks and under-inflated tires all reduce efficiency. Enter the number you actually average between fill-ups for honest cost estimates.',
  },
  {
    q: 'How do I split a road trip fairly between passengers?',
    a: 'Enter the number of people sharing the drive and the calculator divides total fuel cost evenly — a $58.40 round trip across 4 people is $14.60 each. Tolls, parking and lodging are separate; the tool intentionally keeps to fuel math.',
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
  name: 'Mileage Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/mileage-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/mileage-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/mileage-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MileageCalculatorClient faqs={FAQS} />
    </>
  );
}
