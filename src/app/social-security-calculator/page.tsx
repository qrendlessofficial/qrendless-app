import type { Metadata } from 'next';
import SocialSecurityCalculatorClient from './SocialSecurityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Social Security Calculator — Benefits by Claiming Age';
const SEO_DESC = 'Estimate Social Security monthly benefits at claiming ages 62-70, with break-even vs FRA 67 and COLA-adjusted cumulative totals.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How are benefits computed for each claiming age?',
    a: 'The tool uses the SSA\'s published claiming factors for Full Retirement Age 67 (born 1960 or later): claiming at 62 pays 70% of your PIA, at 67 pays 100%, and delaying to 70 pays 124% — rising 6.7–8% per year in between. Monthly benefit = PIA × factor. Get your PIA (primary insurance amount) from the estimate on ssa.gov and enter it here.',
  },
  {
    q: 'What is the break-even age and how is it computed?',
    a: 'The break-even age is where the cumulative COLA-grown benefits of one strategy overtake the other. The tool simulates payments month by month up to age 100 and reports the crossover: at the default 2% COLA, waiting until 67 overtakes claiming at 62 at about age 81 (78.7 with no COLA), while claiming at 70 overtakes claiming at 67 at about age 85 (82.5 with no COLA). Earlier break-even ages favor early claiming; later ones favor waiting.',
  },
  {
    q: 'Does the COLA simulation match the SSA\'s?',
    a: 'It is a simplification: your benefit grows at a constant, user-chosen COLA (default 2%) compounded monthly from your claiming date, whereas real COLAs are announced each autumn based on CPI-W and apply to every beneficiary at once. The relative comparison between ages stays meaningful, but dollar totals will drift from actuals when inflation varies.',
  },
  {
    q: 'What stays on my device when I use this page?',
    a: 'Everything. The claiming-factor table and all math live in the page itself, so your benefit estimate never leaves your browser — no uploads, no server calls, no stored history. It runs entirely on your device once loaded, and nothing is retained when you close the tab.',
  },
  {
    q: 'What does this estimate leave out?',
    a: 'It models your own retirement benefit only — no spousal or survivor benefits, no earnings-test withholding if you claim before FRA and keep working, no WEP/GPO adjustments, and no taxation of benefits (up to 85% can be taxable at higher incomes). It also assumes FRA of 67; people born before 1960 have slightly different factors.',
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
  name: 'Social Security Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/social-security-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/social-security-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/social-security-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SocialSecurityCalculatorClient faqs={FAQS} />
    </>
  );
}
