import type { Metadata } from 'next';
import BillingAppClient from './BillingAppClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Billing POS App Online — Barcode Cart, UPI QR & Receipts'),
  description: buildSeoDescription(
    'Free browser-based billing POS app. Scan product barcodes to build a cart, manage products & shop details, show a UPI Scan-to-Pay QR, and print 80mm thermal-style receipts — 100% offline, nothing uploaded.'
  ),
  alternates: { canonical: 'https://qrendless.pro/billing-app/' },
  openGraph: {
    title: buildSeoTitle('Free Billing POS App Online — Barcode Cart, UPI QR & Receipts'),
    description: buildSeoDescription(
      'Free browser-based billing POS app: barcode scanning, cart & checkout, product management, shop details, UPI Scan-to-Pay QR and printable receipts. Offline-first, private.'
    ),
    url: 'https://qrendless.pro/billing-app/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <BillingAppClient />;
}
