import type { Metadata } from 'next';
import HexCalculatorClient from './HexCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Hex Calculator Online — Hex Math + Base Converter';
const SEO_DESC = 'Do hexadecimal arithmetic (+ − × ÷) with results in hex, decimal, binary, and octal, plus a converter across all four bases for any single value.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How do hexadecimal digits map to bits?',
    a: 'One hex digit is exactly 4 bits (a nibble): 8 = 1000, F = 1111. Two hex digits are one byte, which is why memory addresses, color codes (#RRGGBB), and MAC addresses are written in hex. The reference table on the right lists all sixteen digits with their decimal and binary values.',
  },
  {
    q: 'Why do results show a 0x, 0b, or 0o prefix?',
    a: 'Prefixes prevent ambiguity between bases: 0x49 is hex, 0b1001001 is binary, 0o111 is octal, and 49 alone would be decimal. The calculator prints every result with its base prefix, and it accepts an optional 0x on your hex input as well.',
  },
  {
    q: 'Does anything get transmitted or stored?',
    a: 'No. Parsing and arithmetic happen on-device with JavaScript BigInt — nothing is uploaded, nothing is cached, and closing the tab erases everything.',
  },
  {
    q: 'What are the limits of the hex calculator?',
    a: 'Inputs are unsigned whole numbers (no negative or fractional hex). Division truncates toward zero and shows the remainder separately — 0x1A ÷ 0x07 gives quotient 0x3 with remainder 0x5. For negative values, work in two\'s complement separately.',
  },
  {
    q: 'When do I actually need hex arithmetic?',
    a: 'Offset and address math (0x1A00 + 0xFF), summing byte fields in checksums and protocol headers, adjusting color channels, and converting values a debugger printed in hex into decimal or binary on the spot.',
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
  name: 'Hex Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/hex-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/hex-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/hex-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HexCalculatorClient faqs={FAQS} />
    </>
  );
}
