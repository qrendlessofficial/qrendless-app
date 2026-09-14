'use client';

/**
 * PWAInstallBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * A small, fixed-bottom banner that invites the user to install QREndless as
 * a Progressive Web App. It leverages the browser's native `beforeinstallprompt`
 * event (Chrome/Edge/Android) and degrades gracefully on browsers that don't
 * support it (Safari/iOS — no banner shown; users add-to-home-screen manually).
 *
 * Engagement Gate (Big-Site Pattern):
 *   The banner does NOT show immediately on first visit. It waits for the
 *   user to show genuine engagement before prompting. This avoids annoying
 *   casual visitors and follows the pattern of major PWA sites:
 *
 *   Twitter/X    → Shows after 30s of engagement
 *   Spotify      → Shows after user completes an action
 *   Pinterest    → Shows after 2 page interactions
 *   YouTube Music→ Shows after playing a song
 *
 *   Our gate: Show if ANY of these conditions are met:
 *     1. Returning visitor (2+ sessions) — they already know the site
 *     2. User has spent ≥ 30 seconds on the site — genuine engagement
 *     3. User navigated to a tool page — intent to use the app
 *
 * Behaviour:
 *   • Captures the `beforeinstallprompt` event and stashes the deferred prompt.
 *   • Waits for engagement gate to be satisfied before showing the banner.
 *   • Shows the banner only if the user hasn't previously dismissed it
 *     (persisted in localStorage so it never re-appears after dismissal).
 *   • "Install" button triggers the native install prompt. After the user
 *     responds (installed / dismissed / dismissed-native), the banner hides.
 *   • "X" dismiss button saves the dismissal to localStorage — the banner
 *     won't show again on future visits.
 *   • If the app is already installed (`appinstalled` event or
 *     `display-mode: standalone`), the banner never shows.
 *
 * NOTE: Uses pure CSS animations instead of framer-motion to avoid pulling
 * ~30-40KB into the root hydration bundle. The visual result is identical.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { Download, X, QrCode } from 'lucide-react';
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
  const installedRef = useRef(false);
  const engagementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [engagementMet, setEngagementMet] = useState(false);

  useEffect(() => {
    // ── Guard 1: already running as an installed PWA → never show ──
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      // iOS Safari uses navigator.standalone
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    ) {
      installedRef.current = true;
      return;
    }

    // ── Guard 2: user previously dismissed → never show again ──
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // localStorage can throw in private mode — treat as "not dismissed"
    }

    // ── Engagement Gate ────────────────────────────────────────────────
    // Big-site pattern: don't show install prompt immediately.
    // Wait for genuine engagement to avoid annoying first-time visitors.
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

    // ── Guard 3: browser doesn't support install prompts (e.g. iOS Safari) ──
    // beforeinstallprompt never fires on iOS; the banner simply won't appear.
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // stop the browser's default mini-infobar
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Don't show immediately — wait for engagement gate
      // The visibility check happens in a separate useEffect below
    };

    const handleAppInstalled = () => {
      installedRef.current = true;
      setVisible(false);
      setDeferredPrompt(null);
      // Track the successful install
      trackPWAInstall();
    };

    window.addEventListener(
      'beforeinstallprompt',
      handleBeforeInstallPrompt as EventListener
    );
    window.addEventListener('appinstalled', handleAppInstalled);

    // ── Condition 3: user navigated to a tool page ────────────────────
    // If they clicked on a tool, they're engaging with the app
    const handleToolNavigation = () => {
      const path = window.location.pathname;
      // Tool pages indicate engagement
      const isToolPage = [
        '/qr-generator/', '/bulk-qr/', '/qr-customize/', '/qr-scanner/',
        '/qr-enhancer/', '/qr-decoder/', '/qr-business-card/',
      ].some(tool => path.startsWith(tool));

      if (isToolPage && !engagementMet) {
        setEngagementMet(true);
        // Clear the timer — no need to wait anymore
        if (engagementTimerRef.current) {
          clearTimeout(engagementTimerRef.current);
          engagementTimerRef.current = null;
        }
      }
    };

    // Check on popstate (SPA navigation)
    window.addEventListener('popstate', handleToolNavigation);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt as EventListener
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('popstate', handleToolNavigation);
      if (engagementTimerRef.current) {
        clearTimeout(engagementTimerRef.current);
      }
    };
  }, []);

  // ── Show banner when both prompt AND engagement are ready ────────────
  useEffect(() => {
    if (deferredPrompt && engagementMet && !installedRef.current) {
      setVisible(true);
    }
  }, [deferredPrompt, engagementMet]);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    // Track that the prompt was shown to the user
    trackPWAInstallPromptShown();
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      // Track the user's choice (accepted / dismissed)
      trackPWAInstallChoice(choice.outcome);
      if (choice.outcome === 'accepted') {
        installedRef.current = true;
      }
      // Either way, the native prompt was shown — clear the deferred event.
    } catch {
      // Non-fatal — the user can retry later.
    } finally {
      setDeferredPrompt(null);
      dismiss();
    }
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setAnimatingOut(true);
    // Wait for CSS animation to complete before removing from DOM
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
  if (!visible || !deferredPrompt) return null;

  return (
    <div
      className={`fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-[70] flex justify-end pb-[max(0,env(safe-area-inset-bottom))] max-w-[calc(100vw-1.5rem)] ${animatingOut ? 'animate-pwa-banner-out' : 'animate-pwa-banner-in'}`}
      role="dialog"
      aria-label="Install QREndlessPro app"
    >
      <div className="w-full max-w-[22rem] sm:max-w-sm flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/95 backdrop-blur-md shadow-xl shadow-black/25 px-3 py-2 sm:px-3.5 sm:py-2.5">
        {/* Brand icon — smaller */}
        <div className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-md shadow-primary/30">
          <QrCode className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-white" />
        </div>

        {/* Text — more compact */}
        <div className="flex-1 min-w-0">
          <p className="text-[12px] sm:text-[13px] font-semibold text-foreground leading-tight">
            Install QREndlessPro
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
            Add to home screen for offline access
          </p>
        </div>

        {/* Install button — compact */}
        <button
          type="button"
          onClick={handleInstall}
          className="shrink-0 inline-flex items-center gap-1 h-8 sm:h-9 px-3 sm:px-3.5 rounded-lg bg-primary text-primary-foreground text-[11px] sm:text-[12px] font-semibold hover:bg-primary/90 active:scale-95 transition-all shadow-sm"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Install</span>
          <span className="sm:hidden">Get</span>
        </button>

        {/* Dismiss button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-95 transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
