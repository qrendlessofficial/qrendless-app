/**
 * PWA Analytics — Install & Engagement Tracking
 * ─────────────────────────────────────────────────────────────────────────────
 * Tracks PWA install events and basic engagement metrics.
 *
 * • Installs are persisted in localStorage so the count survives page reloads.
 * • When Google Analytics 4 (gtag) is available, events are forwarded
 *   automatically — no extra wiring needed.
 * • All operations are wrapped in try/catch to never break the app.
 *
 * GA4 Custom Events (visible in Google Analytics → Events):
 *   pwa_install              → Fires when user completes PWA install
 *   pwa_session              → Fires each time app opens in standalone mode
 *   pwa_install_prompt_shown → Fires when install button is clicked
 *   pwa_install_choice       → Fires with outcome: accepted | dismissed
 *   pwa_update_available     → New SW version detected, notification shown
 *   pwa_update_applied       → User clicked "Update Now" and page reloaded
 *   pwa_update_dismissed     → User dismissed the update notification
 *
 * Storage keys:
 *   `qrendless-pwa-installs`  → JSON array of { timestamp, source }
 *   `qrendless-pwa-sessions`  → number (total sessions in standalone mode)
 */

const INSTALLS_KEY = 'qrendless-pwa-installs';
const SESSIONS_KEY = 'qrendless-pwa-sessions';

// ─── Types ────────────────────────────────────────────────────────────────────

interface InstallRecord {
  /** ISO timestamp of the install event */
  timestamp: string;
  /** URL the user was on when they installed */
  source: string;
}

// ─── Safe localStorage helpers ───────────────────────────────────────────────

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage unavailable (private mode, quota exceeded) — non-fatal
  }
}

// ─── gtag helper (no-op when GA4 not loaded yet) ─────────────────────────────

function emitEvent(eventName: string, params: Record<string, unknown> = {}): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gtag = (window as any).gtag;
    if (typeof gtag === 'function') {
      gtag('event', eventName, params);
      if (process.env.NODE_ENV === 'development') {
        console.log(`[PWA Analytics → GA4] Event sent: ${eventName}`, params);
      }
    } else if (process.env.NODE_ENV === 'development') {
      console.warn(
        `[PWA Analytics] Event "${eventName}" NOT sent to GA4 — gtag not loaded. ` +
        'Set NEXT_PUBLIC_GA_MEASUREMENT_ID in .env to enable GA4 tracking.'
      );
    }
  } catch {
    // GA4 not loaded — silently skip
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Record a PWA install event.
 * Saves to localStorage and forwards to GA4 (if available).
 */
export function trackPWAInstall(source?: string): void {
  const record: InstallRecord = {
    timestamp: new Date().toISOString(),
    source: source || (typeof location !== 'undefined' ? location.href : 'unknown'),
  };

  // Persist in localStorage
  const installs: InstallRecord[] = safeRead<InstallRecord[]>(INSTALLS_KEY, []);
  installs.push(record);
  safeWrite(INSTALLS_KEY, installs);

  // Emit to GA4 (auto-works when GA4 is set up later)
  emitEvent('pwa_install', {
    event_category: 'PWA',
    event_label: 'install',
    value: installs.length,
    source: record.source,
  });

  // Dev log (removed in production by tree-shaking if needed)
  if (process.env.NODE_ENV === 'development') {
    console.log('[PWA Analytics] Install tracked:', record);
    console.log('[PWA Analytics] Total installs:', installs.length);
  }
}

/**
 * Track a PWA session (each time the app opens in standalone mode).
 */
export function trackPWASession(): void {
  const count = safeRead<number>(SESSIONS_KEY, 0) + 1;
  safeWrite(SESSIONS_KEY, count);

  emitEvent('pwa_session', {
    event_category: 'PWA',
    event_label: 'session',
    value: count,
  });
}

/**
 * Track when user clicks the install button (before they accept/deny).
 */
export function trackPWAInstallPromptShown(): void {
  emitEvent('pwa_install_prompt_shown', {
    event_category: 'PWA',
    event_label: 'prompt_shown',
  });
}

/**
 * Track the user's choice after the install prompt.
 */
export function trackPWAInstallChoice(outcome: 'accepted' | 'dismissed'): void {
  emitEvent('pwa_install_choice', {
    event_category: 'PWA',
    event_label: outcome,
    value: outcome === 'accepted' ? 1 : 0,
  });
}

/**
 * Get total install count from localStorage.
 */
export function getInstallCount(): number {
  const installs: InstallRecord[] = safeRead<InstallRecord[]>(INSTALLS_KEY, []);
  return installs.length;
}

/**
 * Get all install records (for dashboard/debugging).
 */
export function getInstallRecords(): InstallRecord[] {
  return safeRead<InstallRecord[]>(INSTALLS_KEY, []);
}

/**
 * Get total PWA session count.
 */
export function getSessionCount(): number {
  return safeRead<number>(SESSIONS_KEY, 0);
}

/**
 * Check if the app is currently running as an installed PWA.
 */
export function isRunningAsPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Initialize PWA analytics — call once on app load.
 * Tracks session if running as PWA.
 */
export function initPWAAnalytics(): void {
  if (isRunningAsPWA()) {
    trackPWASession();
  }
}

// ─── SW Update Tracking ──────────────────────────────────────────────────────

/**
 * Track when a new SW version is detected and notification is shown.
 */
export function trackPWAUpdateAvailable(): void {
  emitEvent('pwa_update_available', {
    event_category: 'PWA',
    event_label: 'update_available',
  });
}

/**
 * Track when the user clicks "Update Now" to apply the update.
 */
export function trackPWAUpdateApplied(): void {
  emitEvent('pwa_update_applied', {
    event_category: 'PWA',
    event_label: 'update_applied',
  });
}

/**
 * Track when the user dismisses the update notification.
 */
export function trackPWAUpdateDismissed(): void {
  emitEvent('pwa_update_dismissed', {
    event_category: 'PWA',
    event_label: 'update_dismissed',
  });
}
