import type { Metadata } from 'next';
import CategoryHubClient from '@/components/shared/CategoryHubClient';
import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';
import { hubItemListJsonLd, hubFaqJsonLd } from '@/lib/category-hub-seo';

const SEO_TITLE = 'Free Barcode Tools — Generate, Scan, Verify | QREndless'; // 56 raw chars (≤60)
const SEO_DESC =
  '16 free barcode tools — generate 105+ symbologies, scan with camera or images, verify print quality, fix blurry codes. 100% browser-based, no sign-up.';

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  keywords: [
    'free barcode tools',
    'barcode generator',
    'barcode scanner online',
    'ean-13 generator',
    'code 128 generator',
    'gs1-128 generator',
    'data matrix generator',
    'bulk barcode generator',
    'barcode labels',
    'barcode verifier',
    'barcode check digit calculator',
    'barcode tools no signup',
    'print barcode labels free',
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
    canonical: 'https://qrendless.pro/barcode/',
    languages: {
      en: 'https://qrendless.pro/barcode/',
      'x-default': 'https://qrendless.pro/barcode/',
    },
  },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/barcode/',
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

export default function BarcodeHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubItemListJsonLd('barcode')) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubFaqJsonLd('barcode')) }}
      />
      <CategoryHubClient kind="barcode" />
    </>
  );
}
