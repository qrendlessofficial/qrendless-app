'use client';

/**
 * QREndlessPro — Cookie Consent Provider (Geo-Targeted)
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
 * └──────────────────────┴───────────────────────────────────────────────┘
 *
 * GDPR/ePrivacy only requires consent for EU/EEA/UK/CH visitors.
 * India, US, and most countries have no cookie consent requirement.
 */

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { detectIsEU } from '@/lib/geo-detect';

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
      // Check consent expiry — re-prompt after 6 months (iLovePDF approach)
      if (Date.now() - parsed.timestamp > CONSENT_TTL) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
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
  // Read consent from storage synchronously during first render
  const [consentData, setConsentData] = useState<CookieConsentData | null>(
    typeof window === 'undefined' ? null : readConsentFromStorage()
  );

  // If consent already exists on mount, we don't need geo-detection
  const hasExistingConsent = typeof window !== 'undefined' && readConsentFromStorage() !== null;

  const [isEU, setIsEU] = useState<boolean | null>(hasExistingConsent ? null : null);
  const [isGeoLoading, setIsGeoLoading] = useState(!hasExistingConsent);

  // ── Geo-detection on mount ────────────────────────────────────────────────
  useEffect(() => {
    // If consent already exists in storage, skip geo-detection
    // (user already made a choice on a previous visit)
    if (readConsentFromStorage()) {
      // Already initialized via useState defaults above
      return;
    }

    // No consent yet → detect region
    detectIsEU().then((eu) => {
      setIsEU(eu);
      setIsGeoLoading(false);

      // Non-EU visitors: auto-accept all cookies (no banner needed)
      // This is legal because India, US, and most countries don't require cookie consent
      if (!eu) {
        const autoAcceptData: CookieConsentData = {
          analytics: true,
          advertising: true,
          essential: true,
          timestamp: Date.now(),
        };
        writeConsentToStorage(autoAcceptData);
        setConsentData(autoAcceptData);
      }
      // EU visitors: don't set consent → banner will appear → user must choose
    });
  }, []);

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

  const resetConsent = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // localStorage unavailable
    }
    setConsentData(null);
    // Re-trigger geo-detection so banner shows for EU users
    setIsEU(null);
    setIsGeoLoading(true);
    detectIsEU().then((eu) => {
      setIsEU(eu);
      setIsGeoLoading(false);
      // Non-EU: auto-accept again
      if (!eu) {
        const autoAcceptData: CookieConsentData = {
          analytics: true,
          advertising: true,
          essential: true,
          timestamp: Date.now(),
        };
        writeConsentToStorage(autoAcceptData);
        setConsentData(autoAcceptData);
      }
    });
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
