'use client';

/**
 * PWAInstallBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * A small, fixed-bottom banner that invites the user to install QREndless as
 * a Progressive Web App.
 *
 * TWO PLATFORM PATHS:
 *   1. Chromium (Android/Windows/Edge) — uses the native `beforeinstallprompt`
 *      event → "Install" button calls `deferredPrompt.prompt()`.
 *   2. iOS Safari (iPhone/iPad/iPod, incl. iPadOS 13+ Mac+touch) — NEVER fires
 *      `beforeinstallprompt`. iOS requires the user to tap Share → "Add to Home
 *      Screen" manually. So on iOS we show an EDUCATIONAL banner with a Share
 *      icon and the step-by-step instructions (no Install button, since iOS
 *      doesn't allow programmatic install). The banner is dismissable +
 *      persisted so it never re-annoys.
 *
 * Engagement Gate (Big-Site Pattern):
 *   The banner does NOT show immediately on first visit. It waits for the
 *   user to show genuine engagement before prompting.
 *
 *   Our gate: Show if ANY of these conditions are met:
 *     1. Returning visitor (2+ sessions) — they already know the site
 *     2. User has spent ≥ 30 seconds on the site — genuine engagement
 *     3. User navigated to a tool page — intent to use the app
 *
 * Behaviour:
 *   • Captures the `beforeinstallprompt` event (Chromium only) + stashes the
 *     deferred prompt.
 *   • On iOS, no event is needed — the banner shows once the engagement gate
 *     is met.
 *   • Shows the banner only if the user hasn't previously dismissed it
 *     (persisted in localStorage so it never re-appears after dismissal).
 *   • "Install" button (Chromium) triggers the native install prompt.
 *   • "X" dismiss button saves the dismissal to localStorage — the banner
 *     won't show again on future visits.
 *   • If the app is already installed (`appinstalled` event or
 *     `display-mode: standalone` or iOS `navigator.standalone`), never show.
 *
 * NOTE: Uses pure CSS animations instead of framer-motion to avoid pulling
 * ~30-40KB into the root hydration bundle. The visual result is identical.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { Download, X, QrCode, Share } from '@/components/shared/sprite-icons';
import { trackPWAInstall, trackPWAInstallPromptShown, trackPWAInstallChoice } from '@/lib/pwa-analytics';

const DISMISS_KEY = 'qrendless-pwa-install-dismissed';
const SESSION_COUNT_KEY = 'qrendless-pwa-sessions';

// Engagement gate timing
const ENGAGEMENT_DELAY_MS = 30 * 1000; // 30 seconds of engagement

// Minimal type for the BeforeInstallPromptEvent (not in standard TS DOM libs).
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// ─── Platform Detection ──────────────────────────────────────────────────────

/** Detect iOS Safari (iPhone/iPad/iPod). iPadOS 13+ reports as "Macintosh"
 *  with touch, so we also catch that case via `maxTouchPoints`. */
function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  // iPadOS 13+ spoofs as Macintosh but has touch
  if (ua.includes('Macintosh') && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0) return true;
  return false;
}

/** Is the app already running as an installed PWA (standalone mode)? */
function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch {
    // matchMedia can throw in weird environments
  }
  // iOS Safari uses navigator.standalone
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true;
}

// ─── Engagement Helpers ──────────────────────────────────────────────────────

function getSessionCount(): number {
  try {
    const raw = localStorage.getItem(SESSION_COUNT_KEY);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function incrementSessionCount(): void {
  try {
    const count = getSessionCount() + 1;
    localStorage.setItem(SESSION_COUNT_KEY, String(count));
  } catch {
    // Ignore
  }
}

export function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [animatingOut, setAnimatingOut] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const installedRef = useRef(false);
  const engagementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [engagementMet, setEngagementMet] = useState(false);

  useEffect(() => {
    // ── Guard 1: already running as an installed PWA → never show ──
    if (isStandalone()) {
      installedRef.current = true;
      return;
    }

    // ── Guard 2: user previously dismissed → never show again ──
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // localStorage can throw in private mode — treat as "not dismissed"
    }

    // ── Detect platform (iOS vs Chromium) ──
    const ios = detectIOS();
    setIsIOS(ios);

    // ── Engagement Gate ────────────────────────────────────────────────
    incrementSessionCount();
    const sessions = getSessionCount();

    // Condition 1: Returning visitor (2+ sessions) — they know the site
    if (sessions >= 2) {
      setEngagementMet(true);
    } else {
      // Condition 2: 30 seconds of engagement — genuine interest
      engagementTimerRef.current = setTimeout(() => {
        setEngagementMet(true);
      }, ENGAGEMENT_DELAY_MS);
    }

    // ── Chromium path: capture beforeinstallprompt ──
    // (iOS never fires this — the iOS banner shows on engagement alone)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // stop the browser's default mini-infobar
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      installedRef.current = true;
      setVisible(false);
      setDeferredPrompt(null);
      trackPWAInstall();
    };

    if (!ios) {
      window.addEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt as EventListener
      );
    }
    window.addEventListener('appinstalled', handleAppInstalled);

    // ── Condition 3: user navigated to a tool page ────────────────────
    const handleToolNavigation = () => {
      const path = window.location.pathname;
      const isToolPage = [
        '/qr-generator/', '/bulk-qr/', '/qr-customize/', '/qr-scanner/',
        '/qr-enhancer/', '/qr-decoder/', '/qr-expiry-checker/',
      ].some(tool => path.startsWith(tool));

      if (isToolPage && !engagementMet) {
        setEngagementMet(true);
        if (engagementTimerRef.current) {
          clearTimeout(engagementTimerRef.current);
          engagementTimerRef.current = null;
        }
      }
    };

    window.addEventListener('popstate', handleToolNavigation);

    return () => {
      if (!ios) {
        window.removeEventListener(
          'beforeinstallprompt',
          handleBeforeInstallPrompt as EventListener
        );
      }
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('popstate', handleToolNavigation);
      if (engagementTimerRef.current) {
        clearTimeout(engagementTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Show banner when engagement is ready ────────────────────────────
  // iOS: show on engagement alone (no beforeinstallprompt needed)
  // Chromium: show when deferredPrompt captured + engagement met
  useEffect(() => {
    if (engagementMet && !installedRef.current) {
      if (isIOS || deferredPrompt) {
        setVisible(true);
      }
    }
  }, [deferredPrompt, engagementMet, isIOS]);

  // ── Design-studio guard ─────────────────────────────────────────────
  // The full-screen designer studio (Book Cover & Label Designer) owns the
  // whole viewport — its top bar (back / undo / redo / status chips) and
  // bottom layer bar leave NO safe corner for a floating banner, so the
  // banner would silently cover real controls. While the studio is mounted
  // the banner stands down entirely; it returns when the studio closes.
  // Lightweight DOM poll (500 ms) that only runs while the banner is visible.
  const [studioOpen, setStudioOpen] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const probe = () => setStudioOpen(!!document.querySelector('nav[aria-label="Studio sections"]'));
    probe();
    const id = window.setInterval(probe, 500);
    return () => window.clearInterval(id);
  }, [visible]);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    trackPWAInstallPromptShown();
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      trackPWAInstallChoice(choice.outcome);
      if (choice.outcome === 'accepted') {
        installedRef.current = true;
      }
    } catch {
      // Non-fatal — the user can retry later.
    } finally {
      setDeferredPrompt(null);
      dismiss();
    }
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setAnimatingOut(true);
    setTimeout(() => {
      setVisible(false);
      setAnimatingOut(false);
      setDeferredPrompt(null);
    }, 300);
  }, []);

  const handleDismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // localStorage unavailable — just hide for this session
    }
    dismiss();
  }, [dismiss]);

  // Don't render anything if there's nothing to show (keeps DOM clean and
  // avoids SSR/hydration mismatches — the banner is client-only).
  if (!visible || studioOpen) return null;
  // iOS path: show instructions banner even without deferredPrompt
  // Chromium path: require deferredPrompt
  if (!isIOS && !deferredPrompt) return null;

  // ── iOS banner: educational "Share → Add to Home Screen" ──
  if (isIOS && !deferredPrompt) {
    return (
      <div
        className={`fixed z-[70] flex justify-end max-w-[calc(100vw-1.5rem)] top-[64px] right-3 bottom-auto left-10 sm:top-auto sm:bottom-4 sm:left-4 sm:right-auto pb-[max(0,env(safe-area-inset-bottom))] ${animatingOut ? 'animate-pwa-banner-out' : 'animate-pwa-banner-in'}`}
        role="dialog"
        aria-label="Install QREndless on iPhone — instructions"
      >
        <div className="w-full max-w-[22rem] sm:max-w-sm flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/95 backdrop-blur-md shadow-xl shadow-black/25 px-3 py-2 sm:px-3.5 sm:py-2.5">
          <div className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-md shadow-primary/30">
            <QrCode className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] sm:text-[13px] font-semibold text-foreground leading-tight">
              Install QREndless
            </p>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight mt-0.5 flex items-center gap-1">
              <Share className="h-3 w-3 shrink-0" />
              <span>Tap Share, then &ldquo;Add to Home Screen&rdquo;</span>
            </p>
          </div>
          {/* Dismiss button — 44px touch target for iOS HIG compliance */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install instructions"
            className="shrink-0 h-11 w-11 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-95 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ── Chromium banner: native install prompt ──
  return (
    <div
      className={`fixed z-[70] flex justify-end max-w-[calc(100vw-1.5rem)] top-[64px] right-3 bottom-auto left-10 sm:top-auto sm:bottom-4 sm:left-4 sm:right-auto pb-[max(0,env(safe-area-inset-bottom))] ${animatingOut ? 'animate-pwa-banner-out' : 'animate-pwa-banner-in'}`}
      role="dialog"
      aria-label="Install QREndless app"
    >
      <div className="w-full max-w-[22rem] sm:max-w-sm flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/95 backdrop-blur-md shadow-xl shadow-black/25 px-3 py-2 sm:px-3.5 sm:py-2.5">
        {/* Brand icon — smaller */}
        <div className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-md shadow-primary/30">
          <QrCode className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-white" />
        </div>

        {/* Text — more compact */}
        <div className="flex-1 min-w-0">
          <p className="text-[12px] sm:text-[13px] font-semibold text-foreground leading-tight">
            Install QREndless
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
            Add to home screen for one-tap access
          </p>
        </div>

        {/* Install button — 44px min touch target (iOS HIG) + h-9 desktop */}
        <button
          type="button"
          onClick={handleInstall}
          className="shrink-0 inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-4 sm:px-3.5 rounded-lg bg-primary text-primary-foreground text-[12px] font-semibold hover:bg-primary/90 active:scale-95 transition-all shadow-sm"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install</span>
        </button>

        {/* Dismiss button — 44px touch target */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="shrink-0 h-11 w-11 sm:h-9 sm:w-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-95 transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
