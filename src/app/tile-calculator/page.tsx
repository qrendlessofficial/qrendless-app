import type { Metadata } from 'next';
import TileCalculatorClient from './TileCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Tile Calculator Online — Tiles, Boxes and Total Cost';
const SEO_DESC =
  'Estimate how many tiles and boxes any room needs and what they cost — enter room size, tile size, price each, waste and layout.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the tile calculator work?',
    a: 'Room area in square inches (length × width × 144) is divided by the tile area in square inches (tile length × tile width), then rounded up to whole tiles. That base count is multiplied by your waste percentage and the layout multiplier (straight ×1.00, brick ×1.05, diagonal ×1.15), then rounded up again.',
  },
  {
    q: 'How much waste should I add for cuts and breakage?',
    a: 'The industry rule of thumb is 10% for straight-lay layouts and 15% for diagonal or brick patterns, which produce more offcuts. Odd-shaped rooms, herringbone layouts and first-time installs should budget higher. The default here starts at 15% so diagonal patterns are covered from the very first calculation.',
  },
  {
    q: 'Are my room dimensions stored or sent anywhere?',
    a: 'No. Every calculation runs locally in your browser — your room size, tile dimensions and prices never leave your device, and nothing is saved once you close the tab.',
  },
  {
    q: 'Does it handle L-shaped rooms or partial tiles?',
    a: 'The calculator treats the space as one rectangle and rounds up per rectangle. For an L-shaped room, split it into two rectangles, run each through the calculator, then add the two tile counts. Partial tiles are always rounded up to whole tiles, never split.',
  },
  {
    q: 'Can I plan the order in boxes instead of single tiles?',
    a: 'Yes — enter the tiles per box (commonly 9–11 for 12 × 12 in ceramic) and the calculator rounds the tile count up to full boxes so you know exactly how many boxes to order. Total cost is computed as tiles × price each.',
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
  name: 'Tile Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/tile-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/tile-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/tile-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <TileCalculatorClient faqs={FAQS} />
    </>
  );
}
