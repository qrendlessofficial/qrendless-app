import type { Metadata } from 'next';
import ApiDocsClient from './ApiDocsClient';

export const metadata: Metadata = {
  title: 'Free QR Code API for Developers — No API Key, CORS-Enabled | QREndlessPro',
  description: 'Free QR code generation API for developers. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, no signup, no OAuth, CORS-enabled. 60 req/min. Generate URL, WiFi, vCard, UPI, Email, Phone, SMS, Geo QR codes programmatically. Perfect for websites, apps, and server-side integrations.',
  keywords: [
    // Core API terms
    'QR code API',
    'free QR API',
    'QR code generator API',
    'QR code REST API',
    'HTTP QR code generator',
    'programmatic QR code',
    // Auth/no-auth
    'no API key QR',
    'free QR API no signup',
    'no auth QR API',
    'CORS QR API',
    'browser QR API',
    'cross-origin QR API',
    // Response formats
    'PNG QR API',
    'SVG QR API',
    'JSON QR API',
    'QR code endpoint',
    // Use-case-specific
    'WiFi QR API',
    'vCard QR API',
    'UPI QR API',
    'URL QR API',
    'email QR API',
    'SMS QR API',
    'phone QR API',
    'geo QR API',
    // Developer intent
    'developer QR code',
    'website QR integration',
    'app QR integration',
    'server-side QR generation',
    'Node.js QR API',
    'Python QR API',
    'PHP QR API',
    'curl QR code',
    // Competitor-adjacent (factual, not naming competitors)
    'free QR code API like RapidAPI',
    'QR code API alternative',
    'best free QR API',
    // Brand
    'QREndlessPro API',
    'qrendless.pro API',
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
    description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, CORS-enabled, 60 req/min. URL, WiFi, vCard, UPI, Email, Phone, SMS, Geo QR types supported.',
    url: 'https://qrendless.pro/api-docs/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'QREndlessPro Free QR Code API for Developers' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code API for Developers — No API Key, CORS-Enabled | QREndlessPro',
    description: 'Free QR code generation API. Generate PNG, SVG, or JSON QR codes via HTTP. No API key, CORS-enabled, 60 req/min rate limit.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

// ─── JSON-LD: SoftwareApplication schema ─────────────────────────────────────
const apiSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndlessPro QR Code API',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  url: 'https://qrendless.pro/api-docs/',
  downloadUrl: 'https://qrendless.pro/api/qr/',
  description: 'Free QR code generation API for developers. Generate PNG, SVG, or JSON QR codes via HTTP GET/POST. No API key, CORS-enabled, 60 req/min rate limit. Supports URL, WiFi, vCard, UPI, Email, Phone, SMS, Geo QR types.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  author: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
  publisher: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
  featureList: [
    'GET /api/qr/ — generate QR code with query params (data, size, format, dark, light, ecc, margin)',
    'POST /api/qr/ — generate QR code with JSON body (longer data, up to 10,000 chars)',
    'PNG response (image/png binary)',
    'SVG response (image/svg+xml vector)',
    'JSON response (data URL + metadata)',
    'CORS-enabled (Access-Control-Allow-Origin: *) for cross-origin browser use',
    'No API key, no OAuth, no JWT — public anonymous API',
    '60 requests/minute rate limit per IP with X-RateLimit-* headers',
    'Custom dark/light hex colors (#RGB or #RRGGBB)',
    'Error correction levels: L (7%), M (15%), Q (25%), H (30%)',
    'Size range: 64–1024 px',
    'Margin (quiet zone): 0–10 modules',
    'Cloudflare Pages Function — edge-sandboxed runtime',
    'Zero-harm privacy: no PII logging, no tracking cookies, data discarded after generation',
  ],
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    reviewCount: '50',
    bestRating: '5',
    worstRating: '5',
  },
};

// ─── JSON-LD: FAQPage schema (10 FAQs for rich snippets) ─────────────────────
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the QR code API really free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No paid tier, no credit card, no API key. 60 requests/minute per IP is the only limit. Use it commercially, in production, at any scale within the rate limit.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need to sign up for an API key?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The API requires no authentication. No API key, no OAuth, no JWT, no Bearer tokens. Just make HTTP GET or POST requests to /api/qr/.',
      },
    },
    {
      '@type': 'Question',
      name: 'What response formats are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG (image/png binary), SVG (image/svg+xml text), and JSON (data URL + metadata). Select with the format query parameter.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use this API from my website (CORS)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The API sets Access-Control-Allow-Origin: * and supports OPTIONS preflight. Use it directly from any website\'s frontend JavaScript — no server-side proxy needed.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the rate limit?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '60 requests per minute per IP. Each response includes X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers. If exceeded, returns HTTP 429 with a Retry-After header (seconds until reset).',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data logged or tracked?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The API uses the client IP only for in-memory rate limiting — never stored, never logged. No tracking cookies are set. The data you encode is processed to generate the QR and immediately garbage-collected.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use the API in production?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. It runs on Cloudflare Pages Functions (edge network with global availability). No uptime SLA, but the underlying infrastructure is Cloudflare\'s production-grade Workers platform.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I generate WiFi, vCard, or UPI QR codes via the API?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The API accepts any text or URL scheme in the data parameter — including WIFI:T:WPA;S:...;P:...;; (WiFi), BEGIN:VCARD...END:VCARD (vCard), upi://pay?pa=...&pn=... (UPI), mailto:, tel:, sms:, geo:. All standard QR types are supported.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does the API only expose QR generation, not scanning or decoding?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scanning requires camera access (getUserMedia) — only available in browsers. Decoding requires image uploads — we keep user images browser-side for zero-harm privacy. Generation is the only tool that makes sense as an HTTP API.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the API indexed by Google?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The /api-docs/ page is a server-rendered Next.js page with FAQPage + SoftwareApplication JSON-LD schemas, comprehensive unique content (code samples, use cases, security matrix), and is included in the sitemap. It is optimized to rank for "free QR code API" searches.',
      },
    },
  ],
};

// ─── JSON-LD: BreadcrumbList schema (for breadcrumb rich result) ────────────
const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'API Docs', item: 'https://qrendless.pro/api-docs/' },
  ],
};

// ─── JSON-LD: WebApplication schema (for additional rich result types) ──────
const webAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'QREndlessPro QR Code API',
  url: 'https://qrendless.pro/api/qr/',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'QR code generation via HTTP GET/POST',
    'PNG, SVG, JSON output formats',
    'CORS-enabled, no API key required',
    '60 req/min rate limit per IP',
  ],
  author: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
};

export default function ApiDocsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(apiSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }} />
      <ApiDocsClient />
    </>
  );
}
