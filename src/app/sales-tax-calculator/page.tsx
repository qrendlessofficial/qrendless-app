import type { Metadata } from 'next';
import SalesTaxCalculatorClient from './SalesTaxCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Sales Tax Calculator Online — Add Tax, Reverse Tax, Price After Tax | QREndlessPro',
  description: 'Free online sales tax calculator. Add tax mode: pre-tax amount + rate → tax amount + total. Reverse tax mode: total + rate → pre-tax amount. Quick state buttons (CA 7.25%, NY 8%, TX 6.25%, FL 6%). 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/sales-tax-calculator/' },
  openGraph: {
    title: 'Free Sales Tax Calculator Online — Add Tax, Reverse Tax, Price After Tax | QREndlessPro',
    description: 'Add or reverse sales tax instantly. Enter pre-tax amount and rate to get total with tax, or enter a total and rate to recover the pre-tax amount. Quick state buttons for CA, NY, TX, FL. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/sales-tax-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SalesTaxCalculatorClient />; }
