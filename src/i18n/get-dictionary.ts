/**
 * Dictionary Loader — Server-side (build-time) translation loader
 *
 * HOW IT WORKS:
 * - At build time, Next.js calls generateStaticParams() which lists all languages
 * - For each language, this function loads the JSON dictionary file
 * - The translated content is baked into static HTML
 * - At runtime: NO loading, NO API calls — pure static HTML
 *
 * FLOW:
 * 1. generateStaticParams() → lists ['de', 'es', 'ja', 'fr', 'pt', 'hi', 'ar']
 * 2. Page component calls getDictionary(lang)
 * 3. getDictionary reads /src/i18n/dictionaries/{lang}.json
 * 4. Returns translated strings
 * 5. Next.js bakes strings into static HTML at build time
 */

import type { Locale } from './config';

export type Dictionary = Record<string, string>;

// Cache for loaded dictionaries (build-time only)
const dictCache: Partial<Record<Locale, Dictionary>> = {};

/**
 * Load a dictionary for a given locale.
 * Falls back to English if the language file is missing.
 */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  // Check cache first
  if (dictCache[locale]) {
    return dictCache[locale]!;
  }

  try {
    // Dynamic import — Next.js bundles this at build time
    const dict = (await import(`./dictionaries/${locale}.json`)).default as Dictionary;
    dictCache[locale] = dict;
    return dict;
  } catch {
    // Fallback to English
    if (locale !== 'en') {
      console.warn(`Dictionary not found for locale "${locale}", falling back to English`);
      return getDictionary('en');
    }
    return {};
  }
}

/**
 * Get a translated string by key.
 * Falls back to the key itself if not found.
 */
export function t(dict: Dictionary, key: string, params?: Record<string, string>): string {
  let value = dict[key] ?? key;

  // Simple {placeholder} interpolation
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replace(`{${k}}`, v);
    }
  }

  return value;
}
