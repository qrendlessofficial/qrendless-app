/**
 * i18n Config — Multi-language configuration for QREndless
 *
 * ARCHITECTURE:
 * - English stays at ROOT (no prefix): qrendless.pro/image-resizer/
 * - Non-English languages use /{lang}/ prefix: qrendless.pro/de/image-resizer/
 * - All pages pre-rendered at build time (static export)
 * - NO server, NO API, NO middleware — 100% static
 * - Language detection: client-side JavaScript (navigator.language)
 *
 * ZERO HARM TO ENGLISH:
 * - English page.tsx files are NEVER touched
 * - English URLs never change
 * - English SEO rankings preserved
 *
 * LANGUAGES (ranked by CPC + market size):
 * 1. en (English) — root, no prefix
 * 2. de (German) — highest EU CPC
 * 3. es (Spanish) — 500M+ speakers
 * 4. ja (Japanese) — highest global CPC
 * 5. fr (French) — high CPC
 * 6. pt (Portuguese) — Brazil traffic
 * 7. hi (Hindi) — India, user's location
 * 8. ar (Arabic) — RTL, growing market
 */

export type Locale = 'en' | 'de' | 'es' | 'ja' | 'fr' | 'pt' | 'hi' | 'ar';

export interface LocaleConfig {
  code: Locale;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  htmlLang: string;
  flag: string;
}

export const LOCALES: LocaleConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', htmlLang: 'en', flag: '🇺🇸' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', htmlLang: 'de', flag: '🇩🇪' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', htmlLang: 'es', flag: '🇪🇸' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', htmlLang: 'ja', flag: '🇯🇵' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', htmlLang: 'fr', flag: '🇫🇷' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', htmlLang: 'pt', flag: '🇧🇷' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', htmlLang: 'hi', flag: '🇮🇳' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', htmlLang: 'ar', flag: '🇸🇦' },
];

// Non-English locales (used for [lang] route generation)
export const NON_EN_LOCALES: Locale[] = LOCALES.filter(l => l.code !== 'en').map(l => l.code);

// All locale codes
export const ALL_LOCALES: Locale[] = LOCALES;

// Default locale (English at root)
export const DEFAULT_LOCALE: Locale = 'en';

// Base URL for hreflang tags
export const BASE_URL = 'https://qrendless.pro';

/**
 * Generate hreflang alternate links for a given path
 * @param path - tool path without language prefix (e.g., 'image-resizer')
 * @returns Object of hreflang → URL pairs for metadata.alternates.languages
 */
export function generateHreflang(path: string): Record<string, string> {
  const cleanPath = path.replace(/^\/|\/$/g, '');
  const result: Record<string, string> = {};

  for (const locale of LOCALES) {
    if (locale.code === 'en') {
      // English at root (no prefix)
      result[locale.code] = `${BASE_URL}/${cleanPath}/`;
    } else {
      // Non-English with prefix
      result[locale.code] = `${BASE_URL}/${locale.code}/${cleanPath}/`;
    }
  }

  // x-default → English
  result['x-default'] = `${BASE_URL}/${cleanPath}/`;

  return result;
}

/**
 * Get locale config by code
 */
export function getLocaleConfig(code: string): LocaleConfig | undefined {
  return LOCALES.find(l => l.code === code);
}
