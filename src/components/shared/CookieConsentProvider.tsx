'use client';

/**
 * QREndless — Cookie Consent Provider (Geo-Targeted, Race-Condition-Free v2)
 *
 * v2 FIX (this component): reads the country cookie SYNCHRONOUSLY in the
 * useState initializer (during initial render / hydration), NOT in a
 * useEffect. This means consent is known BEFORE GoogleAnalytics's
 * useEffect fires the page_view → no race condition → GA4 counts every
 * visitor.
 *
 * Same approach as iLovePDF, Smallpdf, and other major tool sites:
 *
 * ┌──────────────────────┬───────────────────────────────────────────────┐
 * │ Non-EU visitors      │ Auto-accept all cookies → No banner shown    │
 * │                      │ → Personalized ads served (higher revenue)   │
 * ├──────────────────────┼───────────────────────────────────────────────┤
 * │ EU/EEA/UK/CH visitors│ Cookie banner shown → User must choose       │
 * │                      │ Accept → Personalized ads                    │
 * │                      │ Reject → Non-personalized (NPA) ads          │
 * ├──────────────────────┼───────────────────────────────────────────────┤
 * │ Cookie missing       │ FAIL-CLOSED → banner shown (treat as GDPR)   │
 * │ (Tor, proxy, dev)    │ Never track without explicit consent         │
 * └──────────────────────┴───────────────────────────────────────────────┘
 *
 * GDPR/ePrivacy only requires consent for EU/EEA/UK/CH visitors.
 * India, US, and most countries have no cookie consent requirement.
 *
 * The async /cdn-cgi/trace fetch has been DELETED. The cookie is set at
 * the Cloudflare edge by `functions/_middleware.js` BEFORE the browser
 * receives any HTML, so reading it is synchronous and zero-latency.
 */

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { isGDPRRegionSync } from '@/lib/geo-detect';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface CookieConsentData {
  analytics: boolean;
  advertising: boolean;
  essential: boolean;
  timestamp: number;
}

interface CookieConsentContextValue {
  /** Whether the user has given any consent (accepted or rejected) */
  hasConsent: boolean;
  /** Whether the user consented to advertising cookies (for AdSense) */
  advertisingConsent: boolean;
  /** Whether the user consented to analytics cookies */
  analyticsConsent: boolean;
  /** Accept all cookie categories */
  acceptAll: () => void;
  /** Reject all non-essential cookies */
  rejectAll: () => void;
  /** Save custom preferences */
  savePreferences: (prefs: Omit<CookieConsentData, 'essential' | 'timestamp'>) => void;
  /** Reset consent — clears stored consent and re-shows banner for EU users */
  resetConsent: () => void;
  /** Current stored consent data (null if no consent given yet) */
  consentData: CookieConsentData | null;
  /** Whether the visitor is in a GDPR region (EU/EEA/UK/CH) */
  isEU: boolean | null;
  /** Whether geo-detection is still in progress */
  isGeoLoading: boolean;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'qrendless-cookie-consent';
const CONSENT_TTL = 6 * 30 * 24 * 60 * 60 * 1000; // 6 months — re-prompt after this (iLovePDF approach)

// Cookie fallback (v3 — persistence hardening):
// Many mobile in-app browsers (Instagram/Facebook/WhatsApp/WebView variants)
// BLOCK localStorage. Without a fallback, consent could never persist there →
// the banner re-appeared on EVERY page → the fixed strip intercepted tool
// taps on every page (the /cookies/ mis-tap bug amplifier). The consent
// record is therefore ALSO mirrored into a first-party cookie, which those
// browsers DO honor. This stores only the user's own consent choice (GDPR
// Art. 7(1) record) — strictly necessary, not a tracking cookie.
const CONSENT_COOKIE = 'qrendless-consent';
const CONSENT_COOKIE_MAX_AGE = 180 * 24 * 60 * 60; // 180 days — matches CONSENT_TTL

// Compact encoding: "<analytics><advertising>.<timestamp>"
// e.g. "11.1730000000000" = analytics on, advertising on. essential is always 1.
function encodeConsentCookie(data: CookieConsentData): string {
  return `${data.analytics ? 1 : 0}${data.advertising ? 1 : 0}.${data.timestamp}`;
}

function writeConsentCookie(data: CookieConsentData): void {
  if (typeof document === 'undefined') return;
  try {
    const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
    document.cookie =
      `${CONSENT_COOKIE}=${encodeConsentCookie(data)}; Path=/; Max-Age=${CONSENT_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  } catch {
    // Cookie writes can fail (rare) — localStorage remains the primary store.
  }
}

function readConsentCookie(): CookieConsentData | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(new RegExp(`${CONSENT_COOKIE}=([01]{2})\\.(\\d+)`));
    if (!match) return null;
    const data: CookieConsentData = {
      analytics: match[1][0] === '1',
      advertising: match[1][1] === '1',
      essential: true,
      timestamp: parseInt(match[2], 10),
    };
    // Honor the same 6-month TTL as localStorage.
    if (!Number.isFinite(data.timestamp) || Date.now() - data.timestamp > CONSENT_TTL) {
      eraseConsentCookie();
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function eraseConsentCookie(): void {
  if (typeof document === 'undefined') return;
  try {
    const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  } catch {
    // noop
  }
}

// ─── Context ───────────────────────────────────────────────────────────────────

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Instantly applies the user's consent choice to GA4 / Consent Mode v2.
 *
 * The inline consent-default script in layout.tsx <head> only runs on PAGE
 * LOAD — without this call, a click on Accept/Essential Only would not take
 * effect until the NEXT navigation, so the first consenting page_view would
 * still go out denied (GA4 data loss + wrong ad personalisation on the very
 * page the user consented on).
 *
 * Uses the window.gtag shim defined by the inline script (real gtag.js takes
 * over the same dataLayer after load). Called ONLY from explicit user clicks
 * (Accept All / Essential Only / Save Preferences) — never from geo
 * auto-accept — so Global Privacy Control semantics are untouched.
 */
function pushConsentUpdate(analytics: boolean, advertising: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    if (typeof w.gtag !== 'function') return; // gtag shim not ready yet —
    // layout.tsx inline script re-applies stored consent on next page load.
    w.gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: advertising ? 'granted' : 'denied',
      ad_user_data: advertising ? 'granted' : 'denied',
      ad_personalization: advertising ? 'granted' : 'denied',
    });
  } catch {
    // Never let consent-UI errors break the page.
  }
}

function readConsentFromStorage(): CookieConsentData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // localStorage empty (first visit OR blocked by the browser) — fall
      // back to the consent cookie so in-app-browser users don't see the
      // banner on every page after choosing once.
      return readConsentCookie();
    }
    const parsed = JSON.parse(raw) as CookieConsentData;
    // Validate shape
    if (typeof parsed.analytics === 'boolean' &&
        typeof parsed.advertising === 'boolean' &&
        typeof parsed.essential === 'boolean' &&
        typeof parsed.timestamp === 'number') {
      // Check consent expiry — re-prompt after 6 months (iLovePDF approach)
      if (Date.now() - parsed.timestamp > CONSENT_TTL) {
        localStorage.removeItem(STORAGE_KEY);
        eraseConsentCookie();
        return null;
      }
      return parsed;
    }
    return null;
  } catch {
    // localStorage threw (private mode / blocked) — fall back to the cookie.
    return readConsentCookie();
  }
}

function writeConsentToStorage(data: CookieConsentData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage may be unavailable (private browsing, quota, etc.)
  }
  // ALWAYS mirror into the cookie as well — it is the persistence channel
  // that survives localStorage-blocked browsers.
  writeConsentCookie(data);
}

// ─── Provider ──────────────────────────────────────────────────────────────────

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  // ── v2 FIX: Read consent + geo SYNCHRONOUSLY in the useState initializer ─
  // This runs during React's initial render (hydration), BEFORE any
  // useEffect fires. So when GoogleAnalytics's useEffect runs and reads
  // `analyticsConsent` from this context, the value is already correct —
  // no async race, no "first page_view fires denied" bug.
  //
  // Resolution order INSIDE the initializer (sync, no awaits):
  //   1. Check localStorage for prior banner choice (EU visitors who
  //      accepted/rejected before) → return that choice
  //   2. Check country cookie (set by Cloudflare Pages Function):
  //      - non-GDPR country → auto-accept (no banner)
  //      - GDPR country → return null (banner will show)
  //      - cookie missing → return null (fail-closed, banner shows)
  const [consentData, setConsentData] = useState<CookieConsentData | null>(
    () => {
      if (typeof window === 'undefined') return null;
      // 1. localStorage has prior choice?
      const stored = readConsentFromStorage();
      if (stored) return stored;
      // 2. Cookie says non-GDPR? → auto-accept immediately
      const isGDPR = isGDPRRegionSync();
      if (isGDPR === false) {
        // false = non-GDPR country in cookie → auto-accept
        return {
          analytics: true,
          advertising: true,
          essential: true,
          timestamp: Date.now(),
        };
      }
      // 3. GDPR country (true) OR cookie missing (null) → fail-closed
      //    → return null → banner will show → user must explicitly choose
      return null;
    }
  );

  // ── isEU is also read synchronously from the cookie ─────────────────────
  // isGeoLoading is now always false — the cookie is read instantly, no
  // async fetch to wait for. (Kept the field for API compat with
  // CookieConsentBanner which uses it to decide whether to render.)
  const [isEU] = useState<boolean | null>(() => {
    if (typeof window === 'undefined') return null;
    return isGDPRRegionSync(); // true | false | null
  });
  // isGeoLoading is false once we have a consent (from storage OR auto-accept)
  // OR if we determined isEU from the cookie. If the cookie is missing (null),
  // we treat as GDPR and show the banner — no "loading" state anymore.
  const [isGeoLoading] = useState<boolean>(false);

  // ── No useEffect for geo-detection anymore ───────────────────────────────
  // The old useEffect that called detectIsEU() → fetch /cdn-cgi/trace →
  // then auto-accept was the SOURCE OF THE BUG. It caused a 100-2000ms
  // delay during which the GA4 page_view fired with consent=denied.
  //
  // Now consent is resolved synchronously in the useState initializer
  // above. No useEffect, no async, no race.

  const acceptAll = useCallback(() => {
    const data: CookieConsentData = {
      analytics: true,
      advertising: true,
      essential: true,
      timestamp: Date.now(),
    };
    writeConsentToStorage(data);
    setConsentData(data);
    pushConsentUpdate(true, true);
  }, []);

  const rejectAll = useCallback(() => {
    const data: CookieConsentData = {
      analytics: false,
      advertising: false,
      essential: true,
      timestamp: Date.now(),
    };
    writeConsentToStorage(data);
    setConsentData(data);
    pushConsentUpdate(false, false);
  }, []);

  const savePreferences = useCallback((prefs: Omit<CookieConsentData, 'essential' | 'timestamp'>) => {
    const data: CookieConsentData = {
      analytics: prefs.analytics,
      advertising: prefs.advertising,
      essential: true,
      timestamp: Date.now(),
    };
    writeConsentToStorage(data);
    setConsentData(data);
    pushConsentUpdate(prefs.analytics, prefs.advertising);
  }, []);

  const resetConsent = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // localStorage unavailable
    }
    eraseConsentCookie();
    setConsentData(null);
    // Re-read geo from the cookie synchronously (no async fetch).
    // isEU/isGeoLoading are now derived from the cookie at useState
    // init time, so we don't need to touch them — they'll be fresh on
    // next mount. For GDPR visitors, the banner will re-appear because
    // consentData is now null. For non-GDPR visitors, the cookie still
    // says non-GDPR so on next render they'll auto-accept again.
  }, []);

  const value: CookieConsentContextValue = {
    hasConsent: consentData !== null,
    advertisingConsent: consentData?.advertising ?? false,
    analyticsConsent: consentData?.analytics ?? false,
    acceptAll,
    rejectAll,
    savePreferences,
    resetConsent,
    consentData,
    isEU,
    isGeoLoading,
  };

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
    </CookieConsentContext.Provider>
  );
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider');
  }
  return ctx;
}
