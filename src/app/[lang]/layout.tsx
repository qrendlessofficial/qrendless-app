/**
 * [lang] Layout — Nested layout for non-English language routes
 *
 * ARCHITECTURE:
 * - Root layout (src/app/layout.tsx) renders <html lang="en"> for ALL routes
 * - This nested layout runs INSIDE the root layout for /{lang}/* routes
 * - LanguageMeta client component updates <html lang> and <html dir> after mount
 * - LanguageSwitcher in the header allows language switching
 *
 * STATIC EXPORT COMPATIBLE:
 * - generateStaticParams pre-renders all 7 non-English languages at build time
 * - NO server needed at runtime — pure static HTML
 * - Translated content baked into HTML at build time
 *
 * ZERO HARM:
 * - English pages (root) use root layout directly — this layout never runs for them
 * - No English page.tsx is modified
 */

import type { Metadata } from 'next';
import { NON_EN_LOCALES, BASE_URL, LOCALES } from '@/i18n/config';
import { LanguageMeta } from '@/i18n/LanguageMeta';

// ─── Pre-render all non-English languages at build time ────────────────────
export function generateStaticParams() {
  return NON_EN_LOCALES.map(lang => ({ lang }));
}

// ─── Metadata for language routes ─────────────────────────────────────────
export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
  },
};

export default function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { lang: string };
}) {
  const lang = params.lang as typeof NON_EN_LOCALES[number];

  return (
    <>
      {/* Updates <html lang> and <html dir> for this language */}
      <LanguageMeta lang={lang} />
      {children}
    </>
  );
}
