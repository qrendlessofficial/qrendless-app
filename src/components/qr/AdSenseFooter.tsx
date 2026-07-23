'use client';

import { useCallback } from 'react';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { useLegalDialog, type LegalPage } from './LegalPageDialog';
import LegalPageOverlay from './LegalPageDialog';
import {
  QrCode,
  Shield,
  Globe,
  Lock,
  Mail,
  FileText,
  Scale,
  AlertCircle,
  Copyright,
  Heart,
  Cookie,
} from 'lucide-react';

// ─── Footer Link Data ────────────────────────────────────────────────────

const PRODUCT_TOOLS = [
  { mode: 'single' as AppMode, label: 'QR Generator', desc: 'Create any QR code' },
  { mode: 'customize' as AppMode, label: 'Customize', desc: 'Design with style' },
  { mode: 'bulk' as AppMode, label: 'Bulk QR', desc: 'Batch generation' },
  { mode: 'scanner' as AppMode, label: 'Scanner', desc: 'Scan & decode' },
  { mode: 'converter' as AppMode, label: 'Enhancer', desc: 'Upgrade quality' },
  { mode: 'decoder' as AppMode, label: 'Decoder', desc: 'Decode to code' },
  { mode: 'protect' as AppMode, label: 'Password Protect', desc: 'Encrypt & secure' },
];

const LEGAL_LINKS: { page: LegalPage; label: string; icon: React.ElementType }[] = [
  { page: 'privacy', label: 'Privacy Policy', icon: Lock },
  { page: 'terms', label: 'Terms of Service', icon: FileText },
  { page: 'cookies', label: 'Cookie Policy', icon: Cookie },
  { page: 'disclaimer', label: 'Disclaimer', icon: AlertCircle },
  { page: 'dmca', label: 'DMCA / Copyright', icon: Scale },
  { page: 'about', label: 'About Us', icon: Globe },
  { page: 'contact', label: 'Contact Us', icon: Mail },
];

const TRUST_BADGES = [
  { icon: Shield, label: '100% Browser-Based' },
  { icon: Lock, label: 'Zero Server Data' },
  { icon: Globe, label: 'Works Offline' },
  { icon: Heart, label: 'Free Forever' },
];

const CATEGORY_LINKS = [
  { label: 'URL & Website', id: 33 },
  { label: 'Payment / UPI', id: 3 },
  { label: 'WiFi & Network', id: 8 },
  { label: 'Social Media', id: 2 },
  { label: 'vCard & Contact', id: 5 },
  { label: 'Business', id: 4 },
];

// ─── Helper: scroll the main content area to top ─────────────────────────

function scrollMainToTop() {
  // Multiple strategies to find and scroll the correct container
  requestAnimationFrame(() => {
    // Strategy 1: Find scrollable containers inside main-content
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      const scrollables = mainEl.querySelectorAll('.overflow-y-auto');
      scrollables.forEach((el) => {
        (el as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    }
    // Strategy 2: Also try any scrollable element in the app
    const allScrollable = document.querySelectorAll('[class*="overflow-y-auto"]');
    allScrollable.forEach((el) => {
      (el as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  });
}

// ─── Main Footer Component ───────────────────────────────────────────────

export default function AdSenseFooter() {
  const setMode = useModeStore((s) => s.setMode);
  const qrSetSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const qrSetStep = useQRStore((s) => s.setStep);
  const qrSetShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);
  const bulkResetAll = useBulkStore((s) => s.resetAll);
  const customizeResetAll = useCustomizeStore((s) => s.resetAll);
  const qrResetAll = useQRStore((s) => s.resetAll);
  const { page, open, openPage, close } = useLegalDialog();

  const handleToolClick = useCallback(
    (mode: AppMode) => {
      // Reset the target mode's store so it starts fresh
      if (mode === 'single') {
        qrResetAll();
        qrSetShowCategoryGrid(true);
      } else if (mode === 'bulk') {
        bulkResetAll();
      } else if (mode === 'customize') {
        customizeResetAll();
      }
      setMode(mode);
      scrollMainToTop();
    },
    [setMode, qrResetAll, qrSetShowCategoryGrid, bulkResetAll, customizeResetAll]
  );

  const handleCategoryClick = useCallback(
    (categoryId: number) => {
      // Switch to QR Generator mode and select the category
      qrResetAll();
      qrSetStep('choose-type');
      qrSetSelectedCategory(categoryId);
      setMode('single');
      scrollMainToTop();
    },
    [qrResetAll, qrSetStep, qrSetSelectedCategory, setMode]
  );

  return (
    <>
      <footer className="bg-muted/40 border-t border-border/30" role="contentinfo">
        {/* Main Footer Content */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Top section: Brand + Trust */}
          <div className="py-6 sm:py-8 border-b border-border/20">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              {/* Brand */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shadow-sm shadow-primary/20">
                    <QrCode className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="text-base font-bold text-foreground tracking-tight">
                    QREndless{' '}
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-primary">
                      PRO
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground/60 max-w-xs leading-relaxed">
                  The most comprehensive free QR code generator with 1,469+ types, premium customization, and zero data collection.
                </p>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3">
                {TRUST_BADGES.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <div
                      key={badge.label}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-background/60 border border-border/20"
                    >
                      <Icon className="h-3.5 w-3.5 text-emerald-500/70 shrink-0" />
                      <span className="text-[10px] font-medium text-muted-foreground/70 whitespace-nowrap">
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Middle section: Links Grid */}
          <div className="py-6 sm:py-8 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
            {/* Column 1: Products */}
            <div className="col-span-2 sm:col-span-1">
              <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wider">
                Products
              </h4>
              <ul className="space-y-1.5">
                {PRODUCT_TOOLS.map((tool) => (
                  <li key={tool.mode}>
                    <button
                      onClick={() => handleToolClick(tool.mode)}
                      className="text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors text-left leading-snug"
                    >
                      {tool.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: QR Categories */}
            <div>
              <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wider">
                QR Categories
              </h4>
              <ul className="space-y-1.5">
                {CATEGORY_LINKS.map((cat) => (
                  <li key={cat.id}>
                    <button
                      onClick={() => handleCategoryClick(cat.id)}
                      className="text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors text-left leading-snug"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Legal */}
            <div>
              <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wider">
                Legal
              </h4>
              <ul className="space-y-1.5">
                {LEGAL_LINKS.map((link) => {
                  const Icon = link.icon;
                  return (
                    <li key={link.page}>
                      <button
                        onClick={() => openPage(link.page)}
                        className="flex items-center gap-1.5 text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors text-left leading-snug"
                      >
                        <Icon className="h-3 w-3 shrink-0 opacity-50" />
                        {link.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Column 4: Resources */}
            <div>
              <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wider">
                Resources
              </h4>
              <ul className="space-y-1.5">
                {[
                  { label: 'How QR Codes Work', page: 'about' as LegalPage },
                  { label: 'QR Code Best Practices', page: 'about' as LegalPage },
                  { label: 'Bulk Generation Guide', page: 'about' as LegalPage },
                  { label: 'Customization Tips', page: 'about' as LegalPage },
                  { label: 'FAQ', page: 'contact' as LegalPage },
                  { label: 'Sitemap', page: 'about' as LegalPage },
                ].map((item) => (
                  <li key={item.label}>
                    <button
                      onClick={() => openPage(item.page)}
                      className="text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors text-left leading-snug"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom section: Copyright & Legal Bar */}
          <div className="py-4 sm:py-5 border-t border-border/20">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/40">
                <Copyright className="h-3 w-3 shrink-0" />
                <span>{new Date().getFullYear()} QREndless by Digital Tools Inc. All rights reserved.</span>
              </div>
              <div className="flex items-center gap-3 flex-wrap justify-center">
                <button
                  onClick={() => openPage('privacy')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  Privacy
                </button>
                <span className="text-muted-foreground/20">·</span>
                <button
                  onClick={() => openPage('terms')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  Terms
                </button>
                <span className="text-muted-foreground/20">·</span>
                <button
                  onClick={() => openPage('cookies')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  Cookies
                </button>
                <span className="text-muted-foreground/20">·</span>
                <button
                  onClick={() => openPage('disclaimer')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  Disclaimer
                </button>
                <span className="text-muted-foreground/20">·</span>
                <button
                  onClick={() => openPage('dmca')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  DMCA
                </button>
                <span className="text-muted-foreground/20">·</span>
                <button
                  onClick={() => openPage('contact')}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  Contact
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Full-Screen Legal Page Overlay */}
      <LegalPageOverlay page={page} open={open} onClose={close} />
    </>
  );
}
