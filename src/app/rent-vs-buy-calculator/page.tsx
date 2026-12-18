import type { Metadata } from 'next';
import RentVsBuyCalculatorClient from './RentVsBuyCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Rent vs. Buy Calculator Online — True Net Cost';
const SEO_DESC = 'Compare the total net cost of buying vs renting over your stay: mortgage, taxes, upkeep and selling costs against rent invested at a market return.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the "owning net cost" computed?', a: 'Owning net cost = down payment + every mortgage payment (P&I) over your stay + property tax + maintenance + insurance − recovered equity at sale. Recovered equity = home value at year N − remaining loan balance − 7% selling costs. That last term is what makes owning different from renting: part of every payment comes back at closing.' },
  { q: 'How is the "renting net cost" computed?', a: 'The renter pays rent that grows with rent inflation, and invests what a buyer would have spent: the down payment on day one, plus the monthly difference between the owner\'s payment (P&I + tax + maintenance + insurance) and the rent, each month. Renting net cost = down payment equivalent + those owner-level outlays − the investment pot, all grown at your investment return. This keeps both sides on identical out-of-pocket footing.' },
  { q: 'Why does buying often lose in year 1 and win by year 8?', a: 'Transaction frictions. Selling costs of 7% and a loan balance that amortizes slowly mean equity recovers gradually, while the renter\'s investment pot compounds immediately. The year-by-year table shows the exact crossover year where the cumulative cost lines cross — for typical assumptions that happens between years 4 and 8.' },
  { q: 'What does the model leave out?', a: 'It is nominal dollars: no income-tax deductions for mortgage interest, no PMI below 20% down, no renter\'s insurance, and property tax and maintenance are held constant on the purchase price rather than escalating with value. Appreciation and rent inflation are steady annual rates, not volatile markets. Treat the output as a structural comparison, not a forecast.' },
  { q: 'Does anything I type get uploaded?', a: 'No. The whole simulation runs in your browser tab with plain JavaScript — no server, no storage, no network calls. Your numbers never leave the device.' },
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
  name: 'Rent vs. Buy Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/rent-vs-buy-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/rent-vs-buy-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/rent-vs-buy-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RentVsBuyCalculatorClient faqs={FAQS} />
    </>
  );
}
