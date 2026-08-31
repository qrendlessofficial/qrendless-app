/**
 * QR Decoder Layout — prevents dual canonical emission
 * ─────────────────────────────────────────────────────────────────────────────
 * Without this layout, Next.js emits TWO <link rel="canonical"> tags:
 *   1. https://qrendless.pro/qr-decoder  (without trailing slash)
 *   2. https://qrendless.pro/qr-decoder/ (with trailing slash — correct)
 *
 * This layout creates a clean metadata boundary so only the page-level
 * canonical (with trailing slash) is emitted.
 */

import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: undefined,
};

export default function QRDecoderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
