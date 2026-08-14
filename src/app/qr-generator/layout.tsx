/**
 * QR Generator Layout — prevents canonical leakage from parent page
 * ─────────────────────────────────────────────────────────────────────────────
 * Without this layout, Next.js merges the /qr-generator/ page metadata
 * (including its canonical) into /qr-generator/[category]/ child pages,
 * resulting in TWO <link rel="canonical"> tags per sub-route page.
 *
 * This layout provides a clean metadata boundary so each category sub-route
 * only emits its own canonical — not the parent page's.
 */

import type { Metadata } from 'next';

export const metadata: Metadata = {
  // Explicitly set alternates to undefined so child pages fully control
  // their own canonical URLs without inheriting a stale one from the parent.
  alternates: undefined,
};

export default function QRGeneratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
