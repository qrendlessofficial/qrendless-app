/**
 * i18n Config — Multi-language configuration for QREndless (25 languages)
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
 * ARABIC REMOVED (per user request):
 * - RTL complexity deferred to future phase
 * - All 25 languages are LTR (simpler CSS/layout)
 *
 * 25 LANGUAGES (matches iLovePDF — industry standard):
 * Phase 1 (12): en, de, es, fr, it, pt, ja, ru, ko, zh, nl, hi
 * Phase 2 (13): zh-TW, id, pl, tr, sv, uk, vi, th, ms, el, bg, ca, sw
 *
 * Total speakers: 5B+ | Total pages: 116 × 25 = 2,900
 */

export type Locale =
  // Phase 1
  | 'en' | 'de' | 'es' | 'fr' | 'it' | 'pt'
  | 'ja' | 'ru' | 'ko' | 'zh' | 'nl' | 'hi'
  // Phase 2
  | 'zh-TW' | 'id' | 'pl' | 'tr' | 'sv' | 'uk'
  | 'vi' | 'th' | 'ms' | 'el' | 'bg' | 'ca' | 'sw';

export interface LocaleConfig {
  code: Locale;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  htmlLang: string;
  flag: string;
  phase: 1 | 2;
}

export const LOCALES: LocaleConfig[] = [
  // ─── Phase 1 (12 languages — highest CPC + largest markets) ───
  { code: 'en',    name: 'English',              nativeName: 'English',     dir: 'ltr', htmlLang: 'en',    flag: '🇺🇸', phase: 1 },
  { code: 'de',    name: 'German',               nativeName: 'Deutsch',     dir: 'ltr', htmlLang: 'de',    flag: '🇩🇪', phase: 1 },
  { code: 'es',    name: 'Spanish',              nativeName: 'Español',      dir: 'ltr', htmlLang: 'es',    flag: '🇪🇸', phase: 1 },
  { code: 'fr',    name: 'French',               nativeName: 'Français',     dir: 'ltr', htmlLang: 'fr',    flag: '🇫🇷', phase: 1 },
  { code: 'it',    name: 'Italian',              nativeName: 'Italiano',     dir: 'ltr', htmlLang: 'it',    flag: '🇮🇹', phase: 1 },
  { code: 'pt',    name: 'Portuguese',           nativeName: 'Português',    dir: 'ltr', htmlLang: 'pt',    flag: '🇧🇷', phase: 1 },
  { code: 'ja',    name: 'Japanese',             nativeName: '日本語',       dir: 'ltr', htmlLang: 'ja',    flag: '🇯🇵', phase: 1 },
  { code: 'ru',    name: 'Russian',              nativeName: 'Pусский',      dir: 'ltr', htmlLang: 'ru',    flag: '🇷🇺', phase: 1 },
  { code: 'ko',    name: 'Korean',               nativeName: '한국어',       dir: 'ltr', htmlLang: 'ko',    flag: '🇰🇷', phase: 1 },
  { code: 'zh',    name: 'Chinese (Simplified)', nativeName: '中文 (简体)',  dir: 'ltr', htmlLang: 'zh-CN', flag: '🇨🇳', phase: 1 },
  { code: 'nl',    name: 'Dutch',                nativeName: 'Nederlands',   dir: 'ltr', htmlLang: 'nl',    flag: '🇳🇱', phase: 1 },
  { code: 'hi',    name: 'Hindi',                nativeName: 'हिन्दी',      dir: 'ltr', htmlLang: 'hi',    flag: '🇮🇳', phase: 1 },
  // ─── Phase 2 (13 languages — growing markets) ───
  { code: 'zh-TW', name: 'Chinese (Traditional)',nativeName: '中文 (繁體)',  dir: 'ltr', htmlLang: 'zh-TW', flag: '🇹🇼', phase: 2 },
  { code: 'id',    name: 'Indonesian',           nativeName: 'Bahasa Indonesia', dir: 'ltr', htmlLang: 'id', flag: '🇮🇩', phase: 2 },
  { code: 'pl',    name: 'Polish',               nativeName: 'Polski',       dir: 'ltr', htmlLang: 'pl',    flag: '🇵🇱', phase: 2 },
  { code: 'tr',    name: 'Turkish',              nativeName: 'Türkçe',       dir: 'ltr', htmlLang: 'tr',    flag: '🇹🇷', phase: 2 },
  { code: 'sv',    name: 'Swedish',              nativeName: 'Svenska',      dir: 'ltr', htmlLang: 'sv',    flag: '🇸🇪', phase: 2 },
  { code: 'uk',    name: 'Ukrainian',            nativeName: 'Українська',  dir: 'ltr', htmlLang: 'uk',    flag: '🇺🇦', phase: 2 },
  { code: 'vi',    name: 'Vietnamese',           nativeName: 'Tiếng Việt',   dir: 'ltr', htmlLang: 'vi',    flag: '🇻🇳', phase: 2 },
  { code: 'th',    name: 'Thai',                 nativeName: 'ภาษาไทย',      dir: 'ltr', htmlLang: 'th',    flag: '🇹🇭', phase: 2 },
  { code: 'ms',    name: 'Malay',                nativeName: 'Bahasa Melayu',dir: 'ltr', htmlLang: 'ms',    flag: '🇲🇾', phase: 2 },
  { code: 'el',    name: 'Greek',                nativeName: 'Ελληνικά',     dir: 'ltr', htmlLang: 'el',    flag: '🇬🇷', phase: 2 },
  { code: 'bg',    name: 'Bulgarian',            nativeName: 'Български',    dir: 'ltr', htmlLang: 'bg',    flag: '🇧🇬', phase: 2 },
  { code: 'ca',    name: 'Catalan',              nativeName: 'Català',       dir: 'ltr', htmlLang: 'ca',    flag: '🇪🇸', phase: 2 },
  { code: 'sw',    name: 'Swahili',              nativeName: 'Kiswahili',    dir: 'ltr', htmlLang: 'sw',    flag: '🇰🇪', phase: 2 },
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
      result[locale.htmlLang] = `${BASE_URL}/${cleanPath}/`;
    } else {
      // Non-English with prefix
      result[locale.htmlLang] = `${BASE_URL}/${locale.code}/${cleanPath}/`;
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
  return LOCALES.find(l => l.code === code || l.htmlLang === code);
}
