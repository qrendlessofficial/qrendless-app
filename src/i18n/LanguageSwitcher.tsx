/**
 * LanguageSwitcher — Dropdown for switching between languages
 *
 * HOW IT WORKS:
 * - Shows current language with flag
 * - Dropdown lists all 25 languages
 * - On select: navigate to the same page in the new language
 * - English → root URL (no prefix): /image-resizer/
 * - Non-English → /{lang}/image-resizer/
 *
 * ZERO HARM:
 * - Does NOT modify existing English pages
 * - Does NOT redirect or change URLs automatically
 * - Only acts when user explicitly selects a language
 *
 * 25 LANGUAGES (Arabic removed — all LTR):
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { LOCALES, NON_EN_LOCALES, type Locale } from '@/i18n/config';
import { ChevronDown, Globe } from 'lucide-react';

// Build regex for non-English locale detection
// Matches: /de/, /es/, /zh-TW/, /pt/, /hi/, etc.
const langCodes = NON_EN_LOCALES.map(l => l.code.replace('-', '\\-'));
const langRegex = new RegExp(`^\\/(${langCodes.join('|')})\\/`);

export function LanguageSwitcher({ currentLang }: { currentLang?: Locale }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get current language from pathname or prop
  function detectLang(): Locale {
    if (currentLang) return currentLang;
    const match = pathname?.match(langRegex);
    return (match?.[1] as Locale) || 'en';
  }

  const current = detectLang();
  const currentConfig = LOCALES.find(l => l.code === current) || LOCALES[0];

  function switchTo(lang: Locale) {
    setOpen(false);

    if (lang === current) return;

    // Remove existing language prefix from pathname
    let path = pathname || '/';
    path = path.replace(langRegex, '/');

    if (lang === 'en') {
      // English → root (no prefix)
      router.push(path);
    } else {
      // Non-English → /{lang}/path
      const cleanPath = path.replace(/^\//, '');
      router.push(`/${lang}/${cleanPath}`);
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        aria-label="Switch language"
        aria-expanded={open}
      >
        <Globe className="h-4 w-4" />
        <span className="hidden sm:inline">{currentConfig.nativeName}</span>
        <span className="sm:hidden">{currentConfig.code.toUpperCase()}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 max-h-80 overflow-y-auto rounded-xl border border-border/40 bg-card shadow-lg overflow-hidden z-50">
          {LOCALES.map(locale => (
            <button
              key={locale.code}
              onClick={() => switchTo(locale.code)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors ${
                locale.code === current
                  ? 'bg-primary/10 text-primary font-bold'
                  : 'text-foreground hover:bg-muted/60'
              }`}
            >
              <span className="text-base">{locale.flag}</span>
              <span className="flex-1 truncate">{locale.nativeName}</span>
              {locale.code === current && (
                <span className="text-xs text-primary">●</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
