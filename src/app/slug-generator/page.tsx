import type { Metadata } from 'next';
import SlugGeneratorClient from './SlugGeneratorClient';

export const metadata: Metadata = {
  title: 'Free Slug Generator Online — URL Slugs from Text | QREndlessPro',
  description:
    'Generate clean, URL-friendly slugs from any text instantly. Choose hyphen, underscore or dot separator. Lowercase, strip diacritics, stop words, emojis and symbols. Optional max length. 100% browser-based, free, no signup.',
  alternates: { canonical: 'https://qrendless.pro/slug-generator/' },
  openGraph: {
    title: 'Free Slug Generator Online — URL Slugs from Text | QREndlessPro',
    description:
      'Turn any title, heading or product name into a clean URL slug. Hyphen / underscore / dot separators, lowercase, diacritic & emoji stripping, stop word removal, max length. 100% browser-based, free.',
    url: 'https://qrendless.pro/slug-generator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <SlugGeneratorClient />;
}
