import type { Metadata } from 'next';
import QuadraticEquationCalculatorClient from './QuadraticEquationCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Quadratic Equation Calculator Online — Solve ax² + bx + c = 0 | QREndlessPro',
  description: 'Solve any quadratic equation ax² + bx + c = 0 online free. Enter the coefficients a, b, c and instantly get the discriminant (b²−4ac), the two roots (real or complex), and a full step-by-step breakdown of the quadratic formula. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/quadratic-equation-calculator/' },
  openGraph: {
    title: 'Free Quadratic Equation Calculator Online — Solve ax² + bx + c = 0 | QREndlessPro',
    description: 'Free online quadratic equation solver. Enter a, b, c. Get the discriminant and both roots (real or complex) with a step-by-step quadratic-formula breakdown. 100% browser-based.',
    url: 'https://qrendless.pro/quadratic-equation-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <QuadraticEquationCalculatorClient />; }
