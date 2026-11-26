import type { Metadata } from 'next';
import GasMileageClient from './GasMileageClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Gas Mileage Calculator Online — MPG + Cost per Mile';
const SEO_DESC = 'Calculate MPG from one fill-up or a run of fills, with cost per mile, total trip fuel cost, and a live comparison against a 25 mpg EPA benchmark.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is MPG calculated from a single trip?',
    a: 'MPG = miles driven ÷ gallons used. Note the odometer (or trip meter) at fill-up, drive normally, then divide the miles traveled by the gallons it took to refill. The defaults here — 420 miles on 12.5 gallons — work out to 33.6 mpg.',
  },
  {
    q: 'Why does the multi-fill mode use total miles ÷ total gallons?',
    a: 'Averaging each tank\'s MPG separately weights a short, city-heavy fill the same as a long highway run. Dividing total miles by total gallons gives the true fuel economy of the whole period — it is the same math fleets and hypermilers use, and it is what the average row reports.',
  },
  {
    q: 'Is 25 mpg a good target?',
    a: 'The 25 mpg EPA combined figure is a fair mid-size-vehicle benchmark: above it means your driving or vehicle beats a typical new crossover, below it suggests checking tire pressure, idling time, roof racks, and highway speed. Hybrids sit in the 40s; big trucks can be legitimately in the teens.',
  },
  {
    q: 'Does this tool store or send my odometer readings?',
    a: 'No. The math happens entirely in your browser — nothing is uploaded, saved to a database, or shared. Refreshing the page clears every field, so private commute logs stay private.',
  },
  {
    q: 'What can cost-per-mile actually tell me?',
    a: 'At $3.65 a gallon and 33.6 mpg, fuel costs about 10.9¢ per mile — enough to compare commute routes, sanity-check whether carpooling saves real money, budget a road trip, or see how many years a thriftier car needs to pay for its own price premium.',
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
  name: 'Gas Mileage Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/gas-mileage-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/gas-mileage-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/gas-mileage-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <GasMileageClient faqs={FAQS} />
    </>
  );
}
