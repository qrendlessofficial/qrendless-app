'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, Settings, ChevronDown, ChevronUp, X } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';
import Link from 'next/link';

// ─── Mobile space-reservation (mis-tap prevention) ───────────────────────────
//
// BUG THIS FIXES (permanent, root-cause): the mobile banner is a fixed
// bottom strip. Every page scrolls in an INNER container (h-dvh app shells),
// so tool cards / links physically slid UNDER the banner. The banner's
// inline "Learn more about cookies" link sat exactly where users tap tool
// titles on mobile → tapping ANY tool near the bottom of the screen opened
// /cookies/ instead. Users perceived the site as broken and left.
//
// FIX: the banner measures its own height (ResizeObserver) and publishes it
// as the CSS custom property `--qre-consent-h` on <html>, mobile-only
// (<640px — on desktop the banner is a top-right side card, not a strip).
// Page-level scrollers (AppPageShell, ContentPageShell) consume the var as
// `margin-bottom`, so the scrollable column SHRINKS and content can NEVER
// slide under the banner. When the banner closes, the var resets to 0px and
// the layout releases — pixel-identical to the pre-banner state.
//
// Defense-in-depth: the mobile info paragraph is pointer-events-none (only
// the compact link itself re-enables pointer events), so a stray tap on the
// descriptive text can never navigate — it hits the banner container and
// does nothing.

const CONSENT_HEIGHT_VAR = '--qre-consent-h';
const MOBILE_MEDIA_QUERY = '(max-width: 639.98px)'; // sm: breakpoint — matches the sm:hidden mobile bar

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CookieConsentBanner() {
  const { hasConsent, isEU, isGeoLoading, acceptAll, rejectAll, savePreferences } = useCookieConsent();
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(false);
  const mobileBarRef = useRef<HTMLDivElement | null>(null);

  // Computed BEFORE the early return so the space-reservation effect below
  // can depend on it (hooks must run on every render — never conditional).
  // ── Client-only gate (hydration-mismatch elimination) ──────────────────
  // THE DEEPEST ROOT CAUSE of the /cookies/ mis-tap bug: consent state is
  // inherently client-only (localStorage + cookies read synchronously in the
  // useState initializer). On the server it is ALWAYS null, so the banner
  // rendered into the SSR HTML for EVERY visitor. On hydration the client
  // resolved consent → mismatch → React recovery left an ORPHANED unhydrated
  // SSR banner in the DOM on every page load (verified: banner node with no
  // React fiber). That static orphan intercepted taps during the
  // pre/re-hydration window and its "Learn more about cookies" is a real
  // <a href="/cookies/"> that navigates WITHOUT JavaScript → tapping tools
  // near the bottom of the screen opened the Cookie Policy page. On slow
  // mobile connections/CPU the window is hundreds of ms, on every page.
  //
  // FIX: never render the banner on the server. Both server and the first
  // client render produce null → zero mismatch → zero orphans → the banner
  // appears (with correct consent state) only after hydration, when it also
  // reserves its space via --qre-consent-h. Pre-hydration the page is fully
  // tappable — no interception window can exist at all.
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const bannerVisible = isMounted && !(isGeoLoading || hasConsent || isEU === false);

  // ── Publish banner height as --qre-consent-h (mobile only) ──────────────
  // Page-level scrollers consume this as margin-bottom so content can never
  // slide under the fixed strip. See the block comment at the top of this
  // file for the full root-cause story.
  useEffect(() => {
    const root = document.documentElement;
    const setVar = (px: number) => {
      root.style.setProperty(CONSENT_HEIGHT_VAR, `${px}px`);
    };

    if (!bannerVisible) {
      setVar(0);
      return;
    }

    // Mobile only: on ≥640px the banner is a fixed top-right side card, not
    // a bottom strip — no space must be reserved there.
    const mobileMQ = window.matchMedia(MOBILE_MEDIA_QUERY);
    let observer: ResizeObserver | null = null;

    const update = () => {
      if (!mobileMQ.matches) {
        setVar(0);
        return;
      }
      const el = mobileBarRef.current;
      setVar(el ? Math.ceil(el.getBoundingClientRect().height) : 0);
    };

    update();
    observer = new ResizeObserver(update);
    if (mobileBarRef.current) observer.observe(mobileBarRef.current);
    mobileMQ.addEventListener('change', update);

    return () => {
      observer?.disconnect();
      mobileMQ.removeEventListener('change', update);
      // Release the reserved space on close/unmount — layout returns to the
      // exact pre-banner state (0px), including after consent is given.
      setVar(0);
    };
  }, [bannerVisible]);

  // Banner render logic (v2 — race-condition-free + fail-closed):
  //
  // 1. isGeoLoading — never true in v2 (cookie is read sync), but kept for
  //    API compat. If somehow true, hide to avoid flash.
  // 2. hasConsent — user already chose (accept/reject). Don't re-show.
  // 3. isEU === false — non-GDPR country in cookie. Auto-accepted, no banner.
  //
  // In all OTHER cases, SHOW the banner:
  //  - isEU === true  → GDPR country → must show banner (legal requirement)
  //  - isEU === null  → cookie missing (Tor/proxy/local dev) → FAIL-CLOSED
  //                     → show banner → never track without explicit consent
  // Client-only render: never during SSR (see the hydration-mismatch block
  // above). isMounted flips in a mount effect → first client render matches
  // the server (null) → zero mismatch, then the banner mounts normally.
  if (!isMounted || isGeoLoading || hasConsent || isEU === false) return null;
  // Note: when isEU === null, we DO show the banner (fail-closed).
  // The previous line already returned for isEU === false, so reaching
  // here means isEU is true OR null — both should show the banner.

  const handleAcceptAll = () => {
    acceptAll();
  };

  const handleRejectAll = () => {
    rejectAll();
  };

  const handleSavePreferences = () => {
    savePreferences({ analytics: analyticsEnabled, advertising: advertisingEnabled });
  };

  const togglePreferences = () => {
    setShowPreferences((prev) => !prev);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -100, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:top-0 sm:left-auto sm:right-0 z-40 pb-[max(0px,env(safe-area-inset-bottom))] sm:pb-0"
      >
        {/* Mobile: Compact bottom bar — space-reserving (ref feeds the
            ResizeObserver that publishes --qre-consent-h) */}
        <div ref={mobileBarRef} className="sm:hidden bg-card/95 backdrop-blur-md border-t border-border/40 shadow-lg" data-mobile-solid-bg>
          <div className="px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Cookie className="h-4 w-4 text-primary shrink-0" />
              {/* pointer-events-none on the paragraph + pointer-events-auto on
                  the link itself: a stray tap on the descriptive text can
                  never navigate — it lands on the banner container and does
                  nothing. Only a precise tap on the link opens /cookies/. */}
              <p className="text-[11px] text-muted-foreground flex-1 min-w-0 pointer-events-none">
                We use cookies.{' '}
                <Link href="/cookies/" className="text-primary underline underline-offset-2 pointer-events-auto">Learn more about cookies</Link>
              </p>
              <Button
                variant="default"
                size="sm"
                onClick={handleAcceptAll}
                className="text-[11px] h-10 px-3 shrink-0"
              >
                Accept
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRejectAll}
                className="text-[11px] h-10 px-3 shrink-0"
              >
                Essential Only
              </Button>
            </div>

            {/* Preference toggles (expandable) */}
            <AnimatePresence>
              {showPreferences && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 pt-2 border-t border-border/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-foreground">Essential</span>
                      <Switch checked disabled aria-label="Essential cookies always enabled" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-foreground">Performance</span>
                      <Switch
                        checked={analyticsEnabled}
                        onCheckedChange={setAnalyticsEnabled}
                        aria-label="Toggle performance cookies"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-foreground">Advertising</span>
                      <Switch
                        checked={advertisingEnabled}
                        onCheckedChange={setAdvertisingEnabled}
                        aria-label="Toggle advertising cookies"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSavePreferences}
                      className="w-full text-xs h-8 mt-1"
                    >
                      Save Preferences
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex justify-end mt-1">
              <button
                onClick={togglePreferences}
                className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-0.5"
                aria-label="Manage cookie preferences"
              >
                <Settings className="h-3 w-3" />
                {showPreferences ? 'Less' : 'Manage'}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop: Side card (original position) */}
        <div className="hidden sm:block">
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 sm:max-w-md">
            <div className="bg-card/95 backdrop-blur-md border border-border/40 rounded-xl shadow-lg p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5">
                  <Cookie className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground font-medium">
                    We value your privacy
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    We use cookies to enhance your experience and serve relevant ads. By clicking Accept All, you consent to our use of cookies.{' '}
                    <Link
                      href="/cookies/"
                      className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                    >
                      Cookie Policy
                    </Link>
                  </p>
                </div>
              </div>

              <AnimatePresence>
                {showPreferences && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 pt-3 border-t border-border/30 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">Essential</p>
                          <p className="text-[11px] text-muted-foreground">Required for the site to function</p>
                        </div>
                        <Switch checked disabled aria-label="Essential cookies always enabled" />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">Performance</p>
                          <p className="text-[11px] text-muted-foreground">Help us improve site speed & reliability</p>
                        </div>
                        <Switch
                          checked={analyticsEnabled}
                          onCheckedChange={setAnalyticsEnabled}
                          aria-label="Toggle performance cookies"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">Advertising</p>
                          <p className="text-[11px] text-muted-foreground">Used for personalised ads (AdSense)</p>
                        </div>
                        <Switch
                          checked={advertisingEnabled}
                          onCheckedChange={setAdvertisingEnabled}
                          aria-label="Toggle advertising cookies"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-3 pt-3 border-t border-border/30 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
                <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleAcceptAll}
                    className="flex-1 text-xs h-9"
                  >
                    Accept All
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={showPreferences ? handleSavePreferences : handleRejectAll}
                    className="flex-1 text-xs h-9"
                  >
                    {showPreferences ? 'Save Preferences' : 'Essential Only'}
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={togglePreferences}
                  className="text-xs h-9 gap-1 shrink-0"
                >
                  <Settings className="h-3.5 w-3.5" />
                  {showPreferences ? (
                    <>{'Less'}<ChevronDown className="h-3 w-3" /></>
                  ) : (
                    <>{'Manage'}<ChevronUp className="h-3 w-3" /></>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
