import type { Metadata } from 'next';
import BulkBarcodeScannerClient from './BulkBarcodeScannerClient';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import { ScanLine } from '@/components/shared/sprite-icons';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Bulk Barcode Scanner — Scan Multiple Barcodes at Once'),
  description: buildSeoDescription(
    'Free bulk barcode scanner. Scan multiple barcodes at once by uploading images, using your camera, pasting image URLs, or a USB/Bluetooth HID scanner gun. Damage-rescue engine, CSV export, 100% browser-based.'
  ),
  keywords: [
    'bulk barcode scanner',
    'batch barcode scanner',
    'scan multiple barcodes at once',
    'barcode scanner upload images',
    'barcode scanner camera online',
    'bulk barcode scanner free',
    'multi barcode scanner',
    'barcode scanner CSV export',
    'scan barcodes from photos',
    'barcode scanner keyboard wedge',
    'usb barcode scanner web app',
    'bluetooth barcode scanner online',
    'barcode scanner paste url',
    'mass barcode scanner',
    'zxing barcode scanner online',
    'damaged barcode rescue decoder',
    'barcode scanner for inventory',
    'bulk qr and barcode scanner',
    'scan barcode list to text',
    'barcode scanner no upload',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://qrendless.pro/bulk-barcode-scanner/',
    languages: {
      en: 'https://qrendless.pro/bulk-barcode-scanner/',
      'x-default': 'https://qrendless.pro/bulk-barcode-scanner/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Bulk Barcode Scanner — Scan Multiple Barcodes at Once'),
    description: buildSeoDescription(
      'Scan many barcodes at once: upload photos, use the camera, paste image URLs, or plug in an HID scanner gun. Damage-rescue decoding, CSV/TXT export, 100% in your browser.'
    ),
    url: 'https://qrendless.pro/bulk-barcode-scanner/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Bulk Barcode Scanner — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Bulk Barcode Scanner — Scan Multiple Barcodes at Once'),
    description: buildSeoDescription(
      'Upload photos, sweep with the camera, paste URLs, or fire an HID scanner gun. Every code lands in one tidy list with CSV export. Free, browser-based.'
    ),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the bulk barcode scanner free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no watermark. Scan as many images, camera frames, URLs, or HID trigger pulls as you want — unlimited, free, right in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I scan many barcodes at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Four ways: drop a whole folder of photos into the Upload tab, sweep codes live with the Camera tab, paste image URLs one per line, or plug a USB/Bluetooth scanner into the Keyboard tab. Results from every channel pile into the same list.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which barcode types can it read?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Every common 1D and 2D symbology is auto-detected — Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Interleaved 2 of 5, GS1-128, Data Matrix, PDF417, Aztec, and QR — with no type selection needed.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can it read damaged or low-quality barcode photos?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — that is what the rescue engine is for. When the standard decoder fails, the tool escalates through contrast stretching, Otsu binarization, synthetic quiet zones, 2x upscaling, 90/270-degree rotation, a ZBar second engine, a vertical median filter, and a dedicated Code 93 decoder. Failed images are counted honestly — never faked.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the keyboard (HID) mode work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Most USB and Bluetooth barcode guns (Honeywell, Zebra, Datalogic, Netum and others) type into the focused field and press Enter. Click the field once, then pull the trigger — each scan lands in the results with a beep.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Images are decoded 100% on-device with ZXing and ZBar WebAssembly. Files, URLs, and scanned values never leave your browser, and CSV/TXT exports are generated client-side.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Bulk Barcode Scanner',
  description:
    'Free bulk barcode scanner. Upload images, scan live with the camera, paste image URLs, or use a USB/Bluetooth HID scanner gun. Damage-rescue engine decodes faded, sideways, and low-quality photos. Copy all unique codes or export to CSV/TXT. 100% browser-based.',
  url: 'https://qrendless.pro/bulk-barcode-scanner/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Bulk Barcode Scanner', item: 'https://qrendless.pro/bulk-barcode-scanner/' },
  ],
};

export default function BulkBarcodeScannerPage() {
  return (
    <ContentPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="flex min-h-dvh flex-col">
        {/* Hero — SSR h1 + unique intro for Googlebot */}
        <section
          className="relative scroll-clip bg-background"
          aria-label="Bulk Barcode Scanner tool"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                  <ScanLine className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                    Bulk Barcode Scanner
                  </h1>
                  <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed max-w-xl">
                    Scan many barcodes in one pass — drop in a folder of photos, sweep with your camera, paste image URLs, or fire a USB/Bluetooth scanner gun. Every code lands in one tidy results list you can copy or export to CSV. Runs 100% in your browser.
                  </p>
                </div>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        <BulkBarcodeScannerClient />
      </div>
    </ContentPageShell>
  );
}
