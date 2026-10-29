'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowLeft, QrCode } from '@/components/shared/sprite-icons';
import { ContactForm } from '@/components/shared/ContactForm';
import { useScrollLock } from '@/lib/scroll';
import {
  type LegalPage,
  LEGAL_TITLES,
  LEGAL_ICONS,
  PrivacyPolicyContent,
  TermsOfServiceContent,
  AboutUsContent,
  DisclaimerContent,
  CookiePolicyContent,
  ContactUsContent,
} from '@/components/shared/LegalContent';

// Re-export LegalPage type for consumers
export type { LegalPage } from '@/components/shared/LegalContent';

// ─── Full-Screen Legal Page Overlay ──────────────────────────────────────

interface LegalPageOverlayProps {
  page: LegalPage | null;
  open: boolean;
  onClose: () => void;
}

export default function LegalPageOverlay({ page, open, onClose }: LegalPageOverlayProps) {
  const title = page ? LEGAL_TITLES[page] : '';
  const Icon = page ? LEGAL_ICONS[page] : QrCode;

  // Lock scroll on the inner container while overlay is open
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();

  useEffect(() => {
    if (open) {
      lockScroll();
    }
    return () => {
      if (open) unlockScroll();
    };
  }, [open, lockScroll, unlockScroll]);

  return (
    <AnimatePresence>
      {open && page && (
        <motion.div
          key={`legal-overlay-${page}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
          className="fixed inset-0 z-50 bg-background"
        >
          <div className="h-full flex flex-col">
            {/* Sticky header with back button */}
            <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md" data-mobile-solid-bg>
              <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="text-sm font-medium">Back</span>
                </Button>
                <div className="h-5 w-px bg-border/40 shrink-0" />
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 shrink-0">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-foreground truncate">{title}</h2>
                </div>
              </div>
            </header>

            {/* Scrollable content area — full screen */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
            >
              <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
                {page === 'privacy' && <PrivacyPolicyContent />}
                {page === 'terms' && <TermsOfServiceContent />}
                {page === 'about' && <AboutUsContent />}
                {page === 'disclaimer' && <DisclaimerContent />}
                {page === 'cookies' && <CookiePolicyContent />}
                {page === 'contact' && <ContactUsContent contactForm={<ContactForm />} />}

                {/* Footer inside legal page */}
                <div className="mt-10 pt-6 border-t border-border/20 text-center">
                  <p className="text-[11px] text-muted-foreground/40">
                    © {new Date().getFullYear()} QREndless by Digital Tools Inc. All rights reserved.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Hook for managing legal overlay state ────────────────────────────────

export function useLegalDialog() {
  const [page, setPage] = useState<LegalPage | null>(null);
  const [open, setOpen] = useState(false);

  const openPage = useCallback((p: LegalPage) => {
    setPage(p);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // Delay clearing page so overlay can animate out
    setTimeout(() => setPage(null), 300);
  }, []);

  return { page, open, openPage, close };
}
