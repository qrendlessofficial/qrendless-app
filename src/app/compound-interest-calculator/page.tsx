import type { Metadata } from 'next';
import CompoundInterestClient from './CompoundInterestClient';
export const metadata: Metadata = {
  title: 'Free Compound Interest Calculator Online — Investment Growth | QREndlessPro',
  description: 'Free compound interest calculator. Enter principal, annual rate, compounding frequency (daily/weekly/monthly/quarterly/annually), years, and optional monthly contributions. See final amount, total interest, total contributions, and year-by-year growth. 100% browser-based.',
  alternates: { canonical: 'https://qrendless.pro/compound-interest-calculator/' },
  openGraph: {
    title: 'Free Compound Interest Calculator Online — Investment Growth | QREndlessPro',
    description: 'Calculate compound interest with regular contributions. Principal, rate, daily/weekly/monthly/quarterly/annual compounding, years. Year-by-year growth table. 100% browser-based, free.',
    url: 'https://qrendless.pro/compound-interest-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <CompoundInterestClient />; }
