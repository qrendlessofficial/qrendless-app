import type { Metadata } from 'next';
import BmiCalculatorClient from './BmiCalculatorClient';
export const metadata: Metadata = {
  title: 'Free BMI Calculator Online — Body Mass Index, Healthy Weight | QREndlessPro',
  description: 'Free online BMI calculator. Metric or imperial. Enter height and weight to get your Body Mass Index, category (underweight/normal/overweight/obese), and healthy weight range. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/bmi-calculator/' },
  openGraph: { title: 'Free BMI Calculator Online — Body Mass Index, Healthy Weight | QREndlessPro', description: 'Free online BMI calculator. Metric or imperial. Body Mass Index, category, and healthy weight range. 100% browser-based, no signup.', url: 'https://qrendless.pro/bmi-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <BmiCalculatorClient />; }
