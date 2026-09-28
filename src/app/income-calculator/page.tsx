import type { Metadata } from 'next';
import IncomeCalculatorClient from './IncomeCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Income Tax Calculator Online — Federal Tax, Take-Home Pay | QREndlessPro',
  description: 'Free online income tax calculator. Enter gross annual income, filing status, and deductions. See taxable income, federal tax, effective rate, marginal rate, and take-home pay using 2024 US federal tax brackets. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/income-calculator/' },
  openGraph: {
    title: 'Free Income Tax Calculator Online — Federal Tax, Take-Home Pay | QREndlessPro',
    description: 'Estimate your 2024 US federal income tax. Enter gross income, filing status (single, married jointly, married separately, head of household), and deductions. See taxable income, federal tax, effective rate, marginal rate, take-home pay. 100% browser-based.',
    url: 'https://qrendless.pro/income-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <IncomeCalculatorClient />; }
