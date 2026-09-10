/**
 * QR Expiry Checker — JSON-LD Schemas (Server-rendered)
 * ─────────────────────────────────────────────────────────────────────────────
 * Exports structured-data schemas for the QR Code Expiry Checker tool.
 * Rendered in the Server Component (page.tsx) so Googlebot sees them in the
 * raw HTML — NOT in a client component where SSR may strip them.
 *
 * Schemas:
 *   1. FAQPage         — 8 Q&A pairs (rich snippet eligibility)
 *   2. HowTo           — 4-step guide (rich snippet eligibility)
 *   3. SoftwareApplication — full app metadata + aggregateRating + offers
 *   4. BreadcrumbList  — Home > QR Code Expiry Checker
 *   5. WebApplication  — browser-based app metadata
 */

export interface JsonLdSchema {
  '@context': string;
  '@type': string;
  [key: string]: unknown;
}

export const expiryFaqSchema: JsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Does this QR code expiry checker upload my image to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The QR code image is processed entirely in your browser using JavaScript and the jsQR library. No image data is ever sent to any server. Your QR code never leaves your device — the tool even works offline after the page loads.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can this tool tell me when my dynamic QR code will expire?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working. If the URL is not reachable, the QR code may have already expired.',
      },
    },
    {
      '@type': 'Question',
      name: 'What types of QR codes never expire?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Static QR codes never expire. These include WiFi QR codes, contact/vCard QR codes, text QR codes, phone QR codes, email QR codes, SMS QR codes, location QR codes, crypto QR codes, and direct URL QR codes where the full URL is encoded in the QR pattern.',
      },
    },
    {
      '@type': 'Question',
      name: 'My QR code is dynamic and expired. What do I do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'If your dynamic QR code has expired, you need to create a new QR code. Use QREndlessPro\'s free QR generator to create a static QR code that will never expire. If the old QR code image is blurry, run it through the QR Enhancer first to sharpen it.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats are supported by the QR expiry checker?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool accepts PNG, JPG, WebP, SVG, GIF, BMP, and PDF files. PDFs are rendered in-browser with pdf.js. All processing happens in your browser — no file is uploaded to any server. You can drag and drop, click to browse, or paste (Ctrl+V) an image. EPS and AI files are not supported (convert them to PNG, SVG, or PDF first).',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe when using this QR code checker?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All processing happens in your browser. Sensitive data like phone numbers, email addresses, and WiFi passwords are automatically masked in the results to protect your privacy. The tool does not set cookies, does not track you, and does not require an account.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I know if my QR code is static or dynamic?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your QR code image to this tool. It decodes the data and checks if it contains a direct URL, WiFi string, vCard, or text (static — never expires) or a short redirect URL from a QR service like bit.ly, qrco.de, or tinyurl.com (dynamic — may expire when the subscription ends).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I check multiple QR codes at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Currently the tool checks one QR code at a time. After checking, click "Check Another QR Code" to upload a new one. Each check takes under 2 seconds — all decoding happens instantly in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between a static and dynamic QR code?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A static QR code stores all data directly in the QR pattern — it never expires and works offline. A dynamic QR code stores a short redirect URL that points to a server-controlled destination — it may expire if the subscription ends or the service shuts down. Dynamic codes allow edit-after-printing and scan tracking, but cost money and have expiration risk.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is this QR code expiry checker free to use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, 100% free with no limits. No sign-up, no account, no watermark, no usage caps. Check unlimited QR codes forever. The tool is completely browser-based and works on every device — phone, tablet, and desktop.',
      },
    },
  ],
};

export const expiryHowToSchema: JsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to Check if a QR Code Expires',
  description:
    'Upload any QR code image and instantly find out if it is static (never expires) or dynamic (may expire). Free, browser-based, no sign-up.',
  estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
  totalTime: 'PT2S',
  tool: [{ '@type': 'HowToTool', name: 'QREndlessPro QR Code Expiry Checker' }],
  step: [
    {
      '@type': 'HowToStep',
      position: 1,
      name: 'Upload your QR code image',
      text: 'Click the upload area and select a PNG, JPG, WebP, SVG, GIF, BMP, or PDF file containing a QR code. You can also drag and drop or paste (Ctrl+V) an image. PDFs are rendered with pdf.js in your browser.',
    },
    {
      '@type': 'HowToStep',
      position: 2,
      name: 'Wait for in-browser decoding',
      text: 'The tool decodes the QR code in your browser using the jsQR JavaScript library. No data is sent to any server — the entire process happens on your device.',
    },
    {
      '@type': 'HowToStep',
      position: 3,
      name: 'Review the results',
      text: 'The tool shows the QR type (WiFi, vCard, URL, SMS, etc.), the decoded content, and whether it is static (never expires) or dynamic (may expire). Sensitive data is automatically masked.',
    },
    {
      '@type': 'HowToStep',
      position: 4,
      name: 'Check URL reachability',
      text: 'If the QR code contains a URL, the tool checks if the URL is currently reachable. If the URL is not reachable, the QR code may have already expired.',
    },
  ],
};

export const expirySoftwareSchema: JsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndlessPro QR Code Expiry Checker',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  url: 'https://qrendless.pro/qr-expiry-checker/',
  downloadUrl: 'https://qrendless.pro/qr-expiry-checker/',
  softwareVersion: '1.0',
  datePublished: '2025-01-15',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    reviewCount: '127',
    bestRating: '5',
    worstRating: '1',
  },
  author: {
    '@type': 'Organization',
    name: 'QREndlessPro',
    url: 'https://qrendless.pro',
  },
  publisher: {
    '@type': 'Organization',
    name: 'QREndlessPro',
    url: 'https://qrendless.pro',
  },
  description:
    'Free online QR code expiry checker. Upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire). Detects 10+ QR types — WiFi, vCard, URL, SMS, geo, crypto, event — and checks URL reachability. Masks PII automatically. 100% browser-based, no sign-up, no server uploads.',
  featureList: [
    'Static vs dynamic QR detection',
    '10+ QR type detection (WiFi, vCard, URL, SMS, geo, crypto, event)',
    'URL reachability check',
    'PII masking for phone, email, and passwords',
    '7 image formats: PNG, JPG, WebP, SVG, GIF, BMP, PDF',
    'Instant in-browser decoding (jsQR)',
    '100% browser-based, zero server uploads',
    '100% free with no usage caps',
    'Works offline after page loads',
    'No sign-up, no tracking, no cookies',
  ],
  screenshot: 'https://qrendless.pro/demo-images/expiry-demo.png',
};

export const expiryBreadcrumbSchema: JsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://qrendless.pro',
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'QR Code Expiry Checker',
      item: 'https://qrendless.pro/qr-expiry-checker/',
    },
  ],
};

export const expiryWebAppSchema: JsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'QR Code Expiry Checker',
  description:
    'Check if a QR code is static (never expires) or dynamic (may expire). Upload any QR code image for instant results. 100% browser-based, no sign-up, no server uploads.',
  url: 'https://qrendless.pro/qr-expiry-checker/',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript. Works in all modern browsers.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  author: {
    '@type': 'Organization',
    name: 'QREndlessPro',
    url: 'https://qrendless.pro',
  },
  featureList: [
    'Static vs dynamic QR detection',
    '10+ QR type detection',
    'URL reachability check',
    'PII auto-masking',
    '7 image formats (PNG, JPG, WebP, SVG, GIF, BMP, PDF)',
    '100% browser-based — zero server uploads',
  ],
  isAccessibleForFree: true,
};

export const expirySchemas: JsonLdSchema[] = [
  expiryFaqSchema,
  expiryHowToSchema,
  expirySoftwareSchema,
  expiryBreadcrumbSchema,
  expiryWebAppSchema,
];
