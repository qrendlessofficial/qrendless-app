import type { Metadata } from 'next';
import CategoryHubClient from '@/components/shared/CategoryHubClient';
import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';
import { hubItemListJsonLd, hubFaqJsonLd } from '@/lib/category-hub-seo';

const SEO_TITLE = 'Free Generators — Passwords, UUIDs, Palettes | QREndless'; // 56 raw chars (≤60)
const SEO_DESC =
  '16 free generators — secure passwords, passphrases, UUIDs, hashes, color palettes, CSS gradients, lorem ipsum. Created on your device with one-click copy.';

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  keywords: [
    'free generators',
    'password generator online',
    'strong password generator',
    'passphrase generator',
    'uuid generator online',
    'hash generator sha256',
    'lorem ipsum generator',
    'color palette generator',
    'css gradient generator',
    'box shadow generator',
    'dummy data generator',
    'generators no signup',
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
    canonical: 'https://qrendless.pro/generators/',
    languages: {
      en: 'https://qrendless.pro/generators/',
      'x-default': 'https://qrendless.pro/generators/',
    },
  },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/generators/',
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

export default function GeneratorsHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubItemListJsonLd('generators')) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubFaqJsonLd('generators')) }}
      />
      <CategoryHubClient kind="generators" />
    </>
  );
}
