import type { Metadata } from 'next';
import RandomNumberGeneratorClient from './RandomNumberGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Random Number Generator Online — Secure & Uniform';
const SEO_DESC = 'Generate 1 to 1,000 secure random numbers in any range, with duplicate or unique-only modes, sorting, and instant summary stats.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How random are the numbers?',
    a: 'Values are drawn with crypto.getRandomValues — your browser\'s cryptographically secure random source, the same one behind HTTPS session keys — not Math.random(). Every value in your range is equally likely on each draw.',
  },
  {
    q: 'What is rejection sampling and why does it matter?',
    a: 'A naive "value modulo range" is slightly biased because 2³² doesn\'t divide evenly into most ranges. The generator discards any raw draw above the largest exact multiple of the range, which restores perfect uniformity — the same technique cryptographic libraries use to remove modulo bias.',
  },
  {
    q: 'Are my draws recorded anywhere?',
    a: 'No. Everything happens on your device: the draws are generated locally in your browser, and no numbers, ranges, or history are ever transmitted or stored.',
  },
  {
    q: 'What happens in unique-only mode?',
    a: 'The generator draws without replacement — like lottery balls. If you ask for more unique values than the range contains (say 7 unique numbers between 1 and 5), it refuses with a clear error instead of repeating a value or hanging.',
  },
  {
    q: 'What do people use this generator for?',
    a: 'Raffle and prize draws, picking who goes first, sampling rows for an audit, generating quick test data, tabletop games, and classroom activities — anywhere you need fair randomness without downloading an app.',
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
  name: 'Random Number Generator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/random-number-generator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/random-number-generator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/random-number-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RandomNumberGeneratorClient faqs={FAQS} />
    </>
  );
}
