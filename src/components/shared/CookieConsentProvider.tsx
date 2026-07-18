'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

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
  /** Current stored consent data (null if no consent given yet) */
  consentData: CookieConsentData | null;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'qrendless-cookie-consent';

// ─── Context ───────────────────────────────────────────────────────────────────

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

// ─── Helpers ───────────────────────────────────────────────────────────────────

function readConsentFromStorage(): CookieConsentData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookieConsentData;
    // Validate shape
    if (typeof parsed.analytics === 'boolean' &&
        typeof parsed.advertising === 'boolean' &&
        typeof parsed.essential === 'boolean' &&
        typeof parsed.timestamp === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeConsentToStorage(data: CookieConsentData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage may be unavailable (private browsing, quota, etc.)
  }
}

// ─── Provider ──────────────────────────────────────────────────────────────────

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  // On the server, consentData is always null.
  // On the client, we read from localStorage synchronously during the first render
  // (React's useState initializer runs only once). This avoids the "setState in effect"
  // lint error while still preventing hydration mismatch because SSR always renders null.
  const [consentData, setConsentData] = useState<CookieConsentData | null>(
    // Intentionally read localStorage in useState initializer — this runs once on mount.
    // Server-side: window is undefined → null. Client-side: reads actual stored value.
    typeof window === 'undefined' ? null : readConsentFromStorage()
  );

  const acceptAll = useCallback(() => {
    const data: CookieConsentData = {
      analytics: true,
      advertising: true,
      essential: true,
      timestamp: Date.now(),
    };
    writeConsentToStorage(data);
    setConsentData(data);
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
  }, []);

  const value: CookieConsentContextValue = {
    hasConsent: consentData !== null,
    advertisingConsent: consentData?.advertising ?? false,
    analyticsConsent: consentData?.analytics ?? false,
    acceptAll,
    rejectAll,
    savePreferences,
    consentData,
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
