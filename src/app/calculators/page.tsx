import type { Metadata } from 'next';
import CategoryHubClient from '@/components/shared/CategoryHubClient';
import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';
import { hubItemListJsonLd, hubFaqJsonLd } from '@/lib/category-hub-seo';

const SEO_TITLE = 'Free Calculators — 50+ Browser-Based Tools | QREndless'; // 55 raw chars (≤60)
const SEO_DESC =
  '50+ free online calculators — mortgage, loan, percentage, BMI, GPA, age, concrete and more. 100% browser-based, no sign-up, answers as you type.';

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  keywords: [
    'free calculators',
    'online calculator',
    'mortgage calculator',
    'loan calculator',
    'percentage calculator',
    'bmi calculator',
    'gpa calculator',
    'compound interest calculator',
    'age calculator',
    'browser calculators',
    'calculator no signup',
    'financial calculators free',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://qrendless.pro/calculators/',
    languages: {
      en: 'https://qrendless.pro/calculators/',
      'x-default': 'https://qrendless.pro/calculators/',
    },
  },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/calculators/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
  },
};

export default function CalculatorsHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubItemListJsonLd('calculators')) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubFaqJsonLd('calculators')) }}
      />
      <CategoryHubClient kind="calculators" />
    </>
  );
}
