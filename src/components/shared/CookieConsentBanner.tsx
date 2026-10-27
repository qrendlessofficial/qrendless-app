'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, Settings, ChevronDown, ChevronUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';
import Link from 'next/link';

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CookieConsentBanner() {
  const { hasConsent, isEU, isGeoLoading, acceptAll, rejectAll, savePreferences } = useCookieConsent();
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(false);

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
  if (isGeoLoading || hasConsent || isEU === false) return null;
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
        {/* Mobile: Compact bottom bar — doesn't push hero content */}
        <div className="sm:hidden bg-card/95 backdrop-blur-md border-t border-border/40 shadow-lg" data-mobile-solid-bg>
          <div className="px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Cookie className="h-4 w-4 text-primary shrink-0" />
              <p className="text-[11px] text-muted-foreground flex-1 min-w-0">
                We use cookies.{' '}
                <Link href="/cookies/" className="text-primary underline underline-offset-2">Learn more about cookies</Link>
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
