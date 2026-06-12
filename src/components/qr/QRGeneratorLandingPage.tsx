'use client';

/**
 * QRForge PRO — QR Generator Page
 *
 * Clean tool page with the QR Generator and footer.
 * Landing page SEO sections have been removed.
 */

import { useEffect } from 'react';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';

// ─── Main Component ────────────────────────────────────────────────────────

export default function QRGeneratorLandingPage() {
  const setMode = useModeStore((s) => s.setMode);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode);
      requestAnimationFrame(() => {
        const scrollable = document.querySelector('.overflow-y-auto');
        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    };
    window.addEventListener('qrforge-navigate', handler);
    return () => window.removeEventListener('qrforge-navigate', handler);
  }, [setMode]);

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* ===== FUNCTIONAL QR GENERATOR TOOL ===== */}
      <div className="flex flex-col h-[70vh] shrink-0">
        <QRForgeApp />
      </div>

      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
