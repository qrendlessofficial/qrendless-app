import type { Metadata } from 'next';
import ApiDocsClient from './ApiDocsClient';

export const metadata: Metadata = {
  title: 'Free QR Code API for Developers — No API Key, CORS-Enabled | QREndlessPro',
  description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, no signup, CORS-enabled. 60 req/min rate limit. Server-side rendering via qrcode npm package. Perfect for developers building websites, apps, and integrations.',
  keywords: [
    'QR code API',
    'free QR API',
    'QR code generator API',
    'no API key QR',
    'CORS QR API',
    'PNG QR API',
    'SVG QR API',
    'JSON QR API',
    'QR code endpoint',
    'developer QR code',
    'REST QR code',
    'HTTP QR generator',
    'programmatic QR code',
    'website QR integration',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/api-docs/',
    languages: {
      'en': 'https://qrendless.pro/api-docs/',
      'x-default': 'https://qrendless.pro/api-docs/',
    },
  },
  openGraph: {
    title: 'Free QR Code API for Developers — No API Key, CORS-Enabled | QREndlessPro',
    description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, CORS-enabled. 60 req/min rate limit.',
    url: 'https://qrendless.pro/api-docs/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'QREndlessPro Free QR Code API' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code API for Developers — No API Key, CORS-Enabled | QREndlessPro',
    description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP. No API key, CORS-enabled.',
    images: ['/og-image.png'],
  },
};

// JSON-LD schema for SEO — marks this as a SoftwareApplication + API documentation
const apiSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndlessPro QR Code API',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  url: 'https://qrendless.pro/api-docs/',
  description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, CORS-enabled.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  author: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
  featureList: [
    'GET /api/qr — generate QR code with query params',
    'POST /api/qr — generate QR code with JSON body (longer data)',
    'PNG, SVG, JSON response formats',
    'CORS-enabled for cross-origin browser use',
    'No API key required',
    '60 requests/minute rate limit per IP',
    'Custom colors, ECC levels, margin, size up to 1024px',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Is the QR code API free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, completely free. No API key, no signup, no credit card. 60 requests/minute per IP on the free tier.' } },
    { '@type': 'Question', name: 'Do I need to sign up for an API key?', acceptedAnswer: { '@type': 'Answer', text: 'No. The API requires no authentication. Just make HTTP GET or POST requests to /api/qr/.' } },
    { '@type': 'Question', name: 'What response formats are supported?', acceptedAnswer: { '@type': 'Answer', text: 'PNG (image/png binary), SVG (image/svg+xml text), and JSON (data URL + metadata). Select with the format query param.' } },
    { '@type': 'Question', name: 'Can I use this API from my website (CORS)?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. The API sets Access-Control-Allow-Origin: * and supports OPTIONS preflight. Use it directly from browser JavaScript.' } },
    { '@type': 'Question', name: 'What is the rate limit?', acceptedAnswer: { '@type': 'Answer', text: '60 requests per minute per IP. Each response includes X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers. If exceeded, returns HTTP 429 with Retry-After.' } },
    { '@type': 'Question', name: 'Is my data logged or tracked?', acceptedAnswer: { '@type': 'Answer', text: 'No. The API uses the client IP only for in-memory rate limiting — it is never stored or logged. No tracking cookies are set. The data you encode is processed to generate the QR and immediately discarded.' } },
  ],
};

export default function ApiDocsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(apiSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <ApiDocsClient />
    </>
  );
}
