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
 * - generateStaticParams pre-renders all 24 non-English languages at build time
 * - NO server needed at runtime — pure static HTML
 * - Translated content baked into HTML at build time
 *
 * ZERO HARM:
 * - English pages (root) use root layout directly — this layout never runs for them
 * - No English page.tsx is modified
 *
 * 25 LANGUAGES (Arabic removed — all LTR):
 * Phase 1: de, es, fr, it, pt, ja, ru, ko, zh, nl, hi
 * Phase 2: zh-TW, id, pl, tr, sv, uk, vi, th, ms, el, bg, ca, sw
 */

import type { Metadata } from 'next';
import { NON_EN_LOCALES } from '@/i18n/config';
import { LanguageMeta } from '@/i18n/LanguageMeta';
import type { Locale } from '@/i18n/config';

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
  const lang = params.lang as Locale;

  return (
    <>
      {/* Updates <html lang> and <html dir> for this language */}
      <LanguageMeta lang={lang} />
      {children}
    </>
  );
}
