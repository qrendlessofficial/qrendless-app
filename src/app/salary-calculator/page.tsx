import type { Metadata } from 'next';
import SalaryCalculatorClient from './SalaryCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Salary Calculator Online — Hourly to Annual, Annual to Hourly | QREndlessPro',
  description: 'Free salary calculator. Enter an amount and pay frequency (hourly, daily, weekly, bi-weekly, monthly, annual). See equivalents in all 6 frequencies plus take-home after tax. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/salary-calculator/' },
  openGraph: {
    title: 'Free Salary Calculator Online — Hourly to Annual, Annual to Hourly | QREndlessPro',
    description: 'Convert hourly to annual, annual to hourly, and all 6 pay frequencies instantly. Configurable tax rate for take-home pay. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/salary-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SalaryCalculatorClient />; }
