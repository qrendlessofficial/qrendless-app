'use client';

/**
 * PWAInstallBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * A small, fixed-bottom banner that invites the user to install QREndless as
 * a Progressive Web App. It leverages the browser's native `beforeinstallprompt`
 * event (Chrome/Edge/Android) and degrades gracefully on browsers that don't
 * support it (Safari/iOS — no banner shown; users add-to-home-screen manually).
 *
 * Behaviour:
 *   • Captures the `beforeinstallprompt` event and stashes the deferred prompt.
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

// Minimal type for the BeforeInstallPromptEvent (not in standard TS DOM libs).
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [animatingOut, setAnimatingOut] = useState(false);
  const installedRef = useRef(false);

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

    // ── Guard 3: browser doesn't support install prompts (e.g. iOS Safari) ──
    // beforeinstallprompt never fires on iOS; the banner simply won't appear.
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // stop the browser's default mini-infobar
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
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

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt as EventListener
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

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
      className={`fixed bottom-0 left-0 right-0 z-[70] flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${animatingOut ? 'animate-pwa-banner-out' : 'animate-pwa-banner-in'}`}
      role="dialog"
      aria-label="Install QREndlessPro app"
    >
      <div className="w-full max-w-md flex items-center gap-3 rounded-2xl border border-border/60 bg-background/95 backdrop-blur-sm shadow-lg shadow-black/20 px-3 py-2.5 sm:px-4">
        {/* Brand icon */}
        <div className="shrink-0 h-10 w-10 rounded-xl bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to flex items-center justify-center shadow-md shadow-primary/30">
          <QrCode className="h-5 w-5 text-white" />
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-foreground leading-tight">
            Install QREndlessPro
          </p>
          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
            Add to your home screen for offline access
          </p>
        </div>

        {/* Install button */}
        <button
          type="button"
          onClick={handleInstall}
          className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-primary text-primary-foreground text-[12px] font-semibold hover:bg-primary/90 active:scale-95 transition-all shadow-sm"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install</span>
        </button>

        {/* Dismiss button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="shrink-0 h-9 w-9 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-95 transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
