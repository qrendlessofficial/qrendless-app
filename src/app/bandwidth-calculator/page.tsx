import type { Metadata } from 'next';
import BandwidthCalculatorClient from './BandwidthCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Bandwidth Calculator — Download Time & Mbps';
const SEO_DESC = 'Convert file size and connection speed into download time, find the Mbps needed to hit a deadline, and total the data a streaming habit really uses.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What formula does the download-time mode use?', a: 'Seconds = file size in GB × 8,000,000,000 bits ÷ (speed in Mbps × 1,000,000). A byte is 8 bits, so 10 GB is 80,000,000,000 bits; at 50 Mbps that is 1,600 seconds, shown as 0:26:40. The Mbps-needed mode is the same equation rearranged: Mbps = size × 8,000 ÷ seconds.' },
  { q: 'Are GB here decimal or binary?', a: 'Decimal, on purpose: 1 GB = 10^9 bytes and 1 Mbps = 10^6 bits per second — the units ISPs and drive manufacturers sell in. Operating systems often report GiB instead (1 GiB = 2^30 bytes ≈ 1.074 GB), which is why a "931 GB" drive shows as 868 "GB" in Windows: the bytes are identical, only the unit differs.' },
  { q: 'Is any of this data sent to a server?', a: 'No. Every conversion runs locally in your browser with plain JavaScript — file sizes, speeds and streaming hours never leave the page and nothing is stored.' },
  { q: 'Why will my real download take longer than the estimate?', a: 'The math gives the theoretical floor. Real transfers add TCP/IP overhead (roughly 3–10%), Wi-Fi retransmissions, disk write speed, and other devices sharing the connection — plan on the quoted time plus 10–20% for a realistic window.' },
  { q: 'What are practical uses for each mode?', a: 'Download Time checks if a 60 GB game finishes overnight on your line; Required Bandwidth works backwards from a deadline — e.g. 10 GB in 30 minutes needs about 44.4 Mbps; Streaming totals a habit: 8 Mbps for 2 hours a day is 7.2 GB per session, and 60 hours a month is 216 GB against your data cap.' },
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
  name: 'Bandwidth Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/bandwidth-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/bandwidth-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/bandwidth-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BandwidthCalculatorClient faqs={FAQS} />
    </>
  );
}
