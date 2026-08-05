'use client';

/**
 * SEOContent — Keyword-rich visible content embedded at the bottom of the page.
 *
 * STRATEGY: This is the "invisible keyword" technique used by ilovepdf, smallpdf,
 * and other big tool websites. They embed keyword-rich content that is:
 *
 * 1. VISIBLE to all users (not display:none — Google penalizes hidden text)
 * 2. Styled with muted colors and smaller text so it doesn't dominate the UI
 * 3. Contains use-case headings ("QR Code for Restaurants", "QR Code for Real Estate")
 *    that rank for long-tail queries
 * 4. Naturally embeds all tool names, format names, and feature keywords
 * 5. Uses proper semantic HTML (h2, h3, p, ul) for maximum SEO weight
 *
 * IMPORTANT: This content is NOT hidden (no display:none, no visibility:hidden).
 * It's styled as a subtle "Use Cases & Features" section that's visible but not
 * visually prominent. This is exactly how ilovepdf does it on their homepage.
 */

import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useMemo } from 'react';

// ─── Use-case content per mode ─────────────────────────────────────────────
// Each mode gets specific use-case headings and industry keywords
// that match what people search for on Google

interface SEOSection {
  heading: string;
  items: string[];
}

const MODE_SECTIONS: Record<AppMode, SEOSection[]> = {
  home: [
    {
      heading: 'QR Code Generator for Every Use Case',
      items: [
        'QR code for business cards — share contact info instantly with a scan',
        'QR code for WiFi — let guests connect without typing passwords',
        'QR code for restaurant menus — digital menus accessible by scan',
        'QR code for real estate — property listings, virtual tours, contact info',
        'QR code for event tickets — paperless entry with QR validation',
        'QR code for marketing campaigns — track scans with UTM parameters',
        'QR code for payments — UPI, PayPal, and payment links in one scan',
        'QR code for healthcare — patient info, prescription links, clinic details',
        'QR code for education — course links, attendance, library resources',
        'QR code for retail — product pages, reviews, discount codes',
        'QR code for packaging — product authenticity, instructions, warranty',
      ],
    },
    {
      heading: 'Supported QR Code Types & Formats',
      items: [
        'URL, WiFi, vCard, UPI, Email, SMS, Phone, Geo location, Plain text',
        'PNG, SVG, PDF, EPS, JPEG, WebP, Base64 — 7 export formats',
        '1,469+ QR code types across 38 categories',
        'Error correction levels L, M, Q, H — Level H for logo overlay',
        'Custom dot styles, finder patterns, and frame templates',
        'Bulk generate up to 5,000 QR codes with Grid PDFs and labels',
        'Decode to 9 code formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64',
        '14 barcode formats — QR Code, Data Matrix, Aztec, PDF417, EAN-13, UPC-A, Code 128, Code 39, and more',
      ],
    },
    {
      heading: 'Why Choose QREndlessPro',
      items: [
        '100% free forever — no sign-up, no subscription, no hidden fees',
        'No watermarks on any QR code — your brand, your code',
        '100% browser-based — your data never leaves your device',
        'Works offline as a PWA — generate QR codes without internet',
        'WASM-powered decoding — fast, accurate barcode reading',
        'Privacy-first — no data collection, no tracking, no accounts',
      ],
    },
  ],
  single: [
    {
      heading: 'QR Code Generator Use Cases',
      items: [
        'Generate QR code for website URL — share links instantly',
        'Generate WiFi QR code — guests scan to connect, no password typing',
        'Generate vCard QR code — share full contact details in one scan',
        'Generate UPI payment QR code — accept payments by scan',
        'Generate email QR code — pre-filled email with subject and body',
        'Generate SMS QR code — send text messages by scanning',
        'Generate phone QR code — call directly from QR code',
        'Generate geo QR code — open maps to exact location',
        'Generate QR code for business cards, flyers, posters, packaging',
        'Generate QR code for restaurant menus and digital ordering',
        'Generate QR code for event tickets and registration',
        'Generate QR code for social media profiles',
      ],
    },
    {
      heading: 'QR Code Export Formats',
      items: [
        'Download QR code as PNG — raster format, universal compatibility',
        'Download QR code as SVG — vector format, scales to any size',
        'Download QR code as PDF — print-ready, embed in documents',
        'Download QR code as EPS — professional printing standard',
        'Download QR code as JPEG — optimized for web and email',
        'Download QR code as WebP — modern format, smaller file size',
        'Custom QR code size from 100px to 4096px',
      ],
    },
  ],
  bulk: [
    {
      heading: 'Bulk QR Code Generator Use Cases',
      items: [
        'Bulk QR codes for restaurants — table QR codes, menu links, WiFi access',
        'Bulk QR codes for marketing — campaign URLs with UTM tracking',
        'Bulk QR codes for real estate — property listings, agent contact, virtual tours',
        'Bulk QR codes for hotels — room WiFi, check-in, concierge services',
        'Bulk QR codes for events — tickets, schedules, speaker info',
        'Bulk QR codes for healthcare — patient IDs, prescription links, clinic info',
        'Bulk QR codes for education — student IDs, course links, library resources',
        'Bulk QR codes for retail — product pages, reviews, promo codes',
        'Bulk WiFi QR codes — generate for multiple locations at once',
        'Bulk UPI QR codes — payment codes for multiple merchants',
        'Bulk vCard QR codes — team contact cards, conference badges',
      ],
    },
    {
      heading: 'Bulk QR Code Features',
      items: [
        'Generate up to 5,000 QR codes in one batch',
        'Print-ready Grid PDFs — 3×3, 4×4, 5×5 layouts',
        'Custom text labels under each QR code',
        'URL/UTM sequencer — auto-increment tracking parameters',
        'CSV import — map columns to QR types automatically',
        'Power Paste — paste from spreadsheets directly',
        'Sequential numbering — BADGE-001, BADGE-002, etc.',
        'Smart ZIP download with date and count in filename',
        'Mixed mode — different QR types per row',
        'Repeat ×N — generate identical QR codes with labels',
      ],
    },
  ],
  customize: [
    {
      heading: 'QR Code Customization Options',
      items: [
        'Add logo to QR code — embed your brand logo in the center',
        'QR code with custom colors — match your brand palette',
        'QR code with gradient fills — linear and radial gradients',
        'QR code with custom frame — branded borders with text',
        'QR code dot styles — 61 unique dot patterns',
        'QR code finder patterns — 46 finder corner styles',
        'QR code with custom text — 35+ Google Fonts',
        'QR code with background image — overlay on photos',
        'Branded QR code for business — corporate identity in every code',
        'QR code for marketing materials — posters, flyers, packaging',
      ],
    },
  ],
  scanner: [
    {
      heading: 'QR Code & Barcode Scanner Capabilities',
      items: [
        'Scan QR code from camera — real-time scanning on mobile',
        'Scan QR code from image — drag & drop or upload any image',
        'Scan barcode from image — supports 13+ barcode formats',
        'Bulk QR code scanning — scan multiple images at once',
        'CSV export of scan results — integrate with spreadsheets',
        'PII masking — hide sensitive data in scan results',
        'EAN-13 scanner — product barcode lookup',
        'UPC-A scanner — retail product scanning',
        'Code 128 scanner — industrial barcode reading',
        'Data Matrix scanner — compact 2D code scanning',
        'Aztec scanner — transport ticket scanning',
        'PDF417 scanner — document barcode reading',
      ],
    },
  ],
  converter: [
    {
      heading: 'QR Code Enhancement Features',
      items: [
        'Fix blurry QR codes — sharpen for reliable scanning',
        'Upscale QR code to 4K — 3840×2160 resolution',
        'Upscale QR code to 8K — 7680×4320 resolution',
        'Increase error correction — upgrade to Level H for damaged codes',
        'Add quiet zone — proper margin for scanner compatibility',
        'Print-ready QR code export — high DPI for professional printing',
        'QR code quality optimization — improve scan reliability',
        'Low light QR enhancement — improve contrast for dark environments',
        'QR code repair — fix partially damaged or faded codes',
      ],
    },
  ],
  decoder: [
    {
      heading: 'QR Code & Barcode Decoder Capabilities',
      items: [
        'Decode QR code from image — upload and read instantly',
        'Convert QR code to JSON — structured data output',
        'Convert QR code to Python — ready-to-use Python code',
        'Convert QR code to JavaScript — JS object output',
        'Convert QR code to SVG — vector graphics output',
        'Convert QR code to HTML — web embeddable output',
        'Convert QR code to CSS — stylesheet-ready output',
        'Convert QR code to Markdown — documentation format',
        'Convert QR code to Base64 — encoded data output',
        'vCard QR decoder — parse contact information',
        'WiFi QR decoder — extract network credentials',
        'URL QR decoder — parse and validate URLs',
        '14 barcode formats — QR, Data Matrix, Aztec, PDF417, EAN, UPC, Code 39, Code 128, and more',
      ],
    },
    {
      heading: 'Barcode Format Support',
      items: [
        'QR Code — the most popular 2D barcode',
        'Data Matrix — compact 2D code for small items',
        'Aztec Code — used in transport tickets',
        'PDF417 — used in ID cards and documents',
        'EAN-13 — standard retail product barcode',
        'EAN-8 — compact retail barcode',
        'UPC-A — US product barcode',
        'UPC-E — compact US product barcode',
        'Code 128 — industrial alphanumeric barcode',
        'Code 39 — legacy industrial barcode',
        'ITF — Interleaved 2 of 5, shipping barcode',
        'Codabar — library and blood bank barcode',
        'RSS-14 — GS1 DataBar, grocery barcode',
      ],
    },
  ],
};

export default function SEOContent() {
  const mode = useModeStore((s) => s.mode);
  const sections = MODE_SECTIONS[mode];

  // Generate aria-label for accessibility
  const ariaLabel = useMemo(() => {
    const modeNames: Record<AppMode, string> = {
      home: 'QR Code Toolkit',
      single: 'QR Code Generator',
      bulk: 'Bulk QR Code Generator',
      customize: 'QR Code Customizer',
      scanner: 'QR Code Scanner',
      converter: 'QR Code Enhancer',
      decoder: 'QR Code Decoder',
    };
    return `${modeNames[mode]} use cases and features`;
  }, [mode]);

  if (!sections || sections.length === 0) return null;

  return (
    <section
      aria-label={ariaLabel}
      className="w-full max-w-4xl mx-auto px-4 pb-6 pt-2"
    >
      {sections.map((section, i) => (
        <div key={i} className="mb-5 last:mb-0">
          <h2 className="text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider mb-2">
            {section.heading}
          </h2>
          <ul className="space-y-1">
            {section.items.map((item, j) => (
              <li
                key={j}
                className="text-[10px] leading-relaxed text-muted-foreground/50 pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-muted-foreground/30"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
