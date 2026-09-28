import type { Metadata } from 'next';
import AutoLoanCalculatorClient from './AutoLoanCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Auto Loan Calculator Online — Car Loan Payment, Interest | QREndlessPro',
  description: 'Free auto loan calculator. Enter vehicle price, down payment, trade-in value, loan term (24-84 months), interest rate, and sales tax. See loan amount, monthly payment, total interest, and total cost. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/auto-loan-calculator/' },
  openGraph: {
    title: 'Free Auto Loan Calculator Online — Car Loan Payment, Interest | QREndlessPro',
    description: 'Calculate your monthly car payment and total loan cost. Vehicle price, down payment, trade-in, term, APR, sales tax. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/auto-loan-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <AutoLoanCalculatorClient />; }
