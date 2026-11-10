import type { Metadata } from 'next';
import ContentPageShell from '@/components/shared/ContentPageShell';
import DocumentScannerLandingPage from '@/components/scan/DocumentScannerLandingPage';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

/**
 * /document-scanner — privacy-first document scanner.
 *
 * Follows the exact route pattern of the Barcode Enhancer:
 *   ContentPageShell → sr-only h1 → DocumentScannerLandingPage
 *   (tool app on top, full a-to-z SEO landing below, PremiumFooter).
 *
 * 100% client-side processing: camera/upload → edge detect → straighten →
 * enhance → multi-page PDF. Zero upload, zero server processing, zero
 * third-party API.
 */

export const metadata: Metadata = {
  title: buildSeoTitle('Document Scanner — Scan to PDF Free'),
  description: buildSeoDescription('Free document scanner — scan with camera or upload photos & PDFs. Auto edge detection, Magic Color & B&W enhancement, multi-page PDF, A4/Letter sizes. 100% browser-based. No sign-up.'),
  keywords: [
    'document scanner',
    'document scanner online free',
    'scan to pdf',
    'scan document online',
    'free pdf scanner',
    'camera document scanner',
    'scan photos to pdf',
    'document edge detection',
    'magic color scanner',
    'black and white document scan',
    'multi page pdf scanner',
    'a4 pdf scanner',
    'receipt scanner online',
    'private document scanner',
    'browser document scanner',
    'no upload document scanner',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Document Scanner — Scan to PDF Free | 100% Private',
    description: 'Scan documents to PDF in your browser. Auto edge detection, perspective correction, Magic Color enhancement. 100% private — no upload, no sign-up.',
    type: 'website',
    siteName: 'QREndless',
    url: '/document-scanner/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Document Scanner — Scan to PDF Free | 100% Private',
    description: 'Scan documents to PDF in your browser. Auto edge detection, Magic Color enhancement, multi-page PDF. No upload, no sign-up.',
  },
  alternates: {
    canonical: '/document-scanner/',
  },
};

export default function DocumentScannerPage() {
  return (
    <ContentPageShell>
      {/* Screen-reader-only page heading: keeps a valid h1 document outline
          while the visible SEO block (below the tool) uses h2, matching the
          Barcode Enhancer route pattern exactly. */}
      <h1 className="sr-only">Document Scanner — Scan Documents to PDF Free Online</h1>
      <DocumentScannerLandingPage />
    </ContentPageShell>
  );
}
