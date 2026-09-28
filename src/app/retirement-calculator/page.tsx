import type { Metadata } from 'next';
import RetirementCalculatorClient from './RetirementCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Retirement Calculator Online — Plan Your Retirement Savings | QREndlessPro',
  description: 'Free retirement calculator. Enter current age, retirement age, current savings, annual contribution, expected return, and years in retirement. See total at retirement, monthly withdrawal, inflation-adjusted income, and year-by-year growth. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/retirement-calculator/' },
  openGraph: {
    title: 'Free Retirement Calculator Online — Plan Your Retirement Savings | QREndlessPro',
    description: 'Plan your retirement savings. Calculate future value, monthly withdrawal, and inflation-adjusted income. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/retirement-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <RetirementCalculatorClient />; }
