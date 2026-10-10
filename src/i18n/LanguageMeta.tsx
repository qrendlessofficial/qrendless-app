/**
 * LanguageMeta — Client component that sets <html lang> and <html dir>
 * based on the current language route.
 *
 * WHY CLIENT-SIDE:
 * - Site uses `output: 'export'` (static export, no server)
 * - Can't set <html lang> in nested layout (App Router limitation)
 * - This component runs on mount and updates the DOM attributes
 * - Google still sees the correct lang in the pre-rendered HTML
 *   (set via generateMetadata on each page)
 *
 * ALL 25 LANGUAGES ARE LTR (Arabic removed):
 * - No RTL handling needed
 * - dir="ltr" for all languages
 */

'use client';

import { useEffect } from 'react';
import type { Locale } from '@/i18n/config';
import { getLocaleConfig } from '@/i18n/config';

export function LanguageMeta({ lang }: { lang: Locale }) {
  useEffect(() => {
    const config = getLocaleConfig(lang);
    if (config) {
      document.documentElement.lang = config.htmlLang;
      document.documentElement.dir = config.dir; // Always 'ltr' (Arabic removed)
    }
  }, [lang]);

  return null; // No visible output — just sets DOM attributes
}
