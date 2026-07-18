'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, Settings, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useCookieConsent } from '@/components/shared/CookieConsentProvider';
import Link from 'next/link';

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CookieConsentBanner() {
  const { hasConsent, acceptAll, rejectAll, savePreferences } = useCookieConsent();
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(false);

  // Don't render if consent already given.
  // On SSR, hasConsent is always false (consentData is null), so nothing renders.
  // On client first render, hasConsent may be true if localStorage has consent →
  // nothing renders (correct). If no consent stored, banner appears immediately.
  // This avoids hydration mismatch because SSR renders nothing and the client
  // either also renders nothing (consent stored) or shows the banner after
  // React hydration, which is the expected UX.
  if (hasConsent) return null;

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
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed bottom-4 left-4 right-4 z-40 sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-md"
      >
        <div className="bg-card/95 backdrop-blur-md border border-border/40 rounded-xl shadow-lg p-4 sm:p-5">
          {/* Header with icon */}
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
                  href="/cookies"
                  className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                >
                  Cookie Policy
                </Link>
              </p>
            </div>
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
                <div className="mt-3 pt-3 border-t border-border/30 space-y-3">
                  {/* Essential cookies — always on */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground">Essential</p>
                      <p className="text-[11px] text-muted-foreground">Required for the site to function</p>
                    </div>
                    <Switch checked disabled aria-label="Essential cookies always enabled" />
                  </div>

                  {/* Analytics cookies */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground">Analytics</p>
                      <p className="text-[11px] text-muted-foreground">Help us improve by tracking usage</p>
                    </div>
                    <Switch
                      checked={analyticsEnabled}
                      onCheckedChange={setAnalyticsEnabled}
                      aria-label="Toggle analytics cookies"
                    />
                  </div>

                  {/* Advertising cookies */}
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

          {/* Action buttons */}
          <div className="mt-3 pt-3 border-t border-border/30 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row">
              <Button
                variant="default"
                size="sm"
                onClick={handleAcceptAll}
                className="flex-1 text-xs h-8"
              >
                Accept All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={showPreferences ? handleSavePreferences : handleRejectAll}
                className="flex-1 text-xs h-8"
              >
                {showPreferences ? 'Save Preferences' : 'Essential Only'}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={togglePreferences}
              className="text-xs h-8 gap-1 shrink-0"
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
      </motion.div>
    </AnimatePresence>
  );
}
