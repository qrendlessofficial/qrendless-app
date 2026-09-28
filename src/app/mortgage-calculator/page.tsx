import type { Metadata } from 'next';
import MortgageCalculatorClient from './MortgageCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndlessPro',
  description: 'Free mortgage calculator with PITI. Enter home price, down payment ($ or %), loan term, interest rate, property tax, home insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/mortgage-calculator/' },
  openGraph: {
    title: 'Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndlessPro',
    description: 'Calculate mortgage PITI: principal, interest, property tax, insurance, HOA. Home price, down payment $ or %, term, rate. 100% browser-based, free.',
    url: 'https://qrendless.pro/mortgage-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <MortgageCalculatorClient />; }
