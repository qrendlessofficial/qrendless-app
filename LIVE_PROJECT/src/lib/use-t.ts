'use client';

/**
 * useT — React hook for the i18n translation function.
 *
 * Returns a tuple `[t, locale]` where `t(key, vars?)` is the translation
 * function bound to the current locale, and `locale` is the active locale
 * code (handy for `<html lang={locale}>` and conditionals).
 *
 * Usage:
 *   const [t, locale] = useT();
 *   return <button lang={locale}>{t('action.download')}</button>;
 */

import { useCallback } from 'react';
import { useI18n, translate, type LocaleCode } from '@/lib/i18n';

export function useT(): readonly [(key: string, vars?: Record<string, string | number>) => string, LocaleCode] {
  const locale = useI18n((s) => s.locale);
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );
  return [t, locale] as const;
}
