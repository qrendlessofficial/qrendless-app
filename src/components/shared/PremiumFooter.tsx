'use client';

/**
 * QREndless — Premium AdSense-Approval Footer
 *
 * Redesigned with:
 * - Brand + About section with trust badges
 * - Tools navigation (7 tools)
 * - QR Categories (top 8 active categories that navigate to QR Generator)
 * - Blog & Resources (helpful articles / guides)
 * - Share & Connect (social sharing, link copy)
 * - Legal links (Privacy Policy, Terms of Service, Cookie Policy, Disclaimer)
 * - Contact information
 * - Copyright notice
 * - All legal pages rendered in full-screen overlay (no routing needed)
 * - Dark/light mode support
 * - Responsive design
 */

import { useState, useCallback } from 'react';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { useI18n, LOCALES, type LocaleCode } from '@/lib/i18n';
import { CATEGORIES } from '@/lib/qr-categories';
import {
  QrCode,
  Shield,
  Lock,
  Mail,
  Globe,
  FileText,
  Scale,
  Cookie,
  AlertCircle,
  ScanLine,
  Layers,
  Palette,
  Sparkles,
  Code2,
  ChevronRight,
  Share2,
  Copy,
  Check,
  BookOpen,
  Lightbulb,
  Zap,
  Heart,
  ExternalLink,
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useLegalDialog, type LegalPage } from '@/components/qr/LegalPageDialog';
import LegalPageOverlay from '@/components/qr/LegalPageDialog';

// ─── Footer Data ───────────────────────────────────────────────────────────

// Legal pages are now rendered via full-screen LegalPageOverlay from LegalPageDialog.tsx

const TOOLS_LIST = [
  { icon: QrCode, label: 'QR Generator', mode: 'single' as const },
  { icon: Layers, label: 'Bulk QR', mode: 'bulk' as const },
  { icon: Palette, label: 'Customize', mode: 'customize' as const },
  { icon: ScanLine, label: 'Scanner', mode: 'scanner' as const },
  { icon: Sparkles, label: 'Enhancer', mode: 'converter' as const },
  { icon: Code2, label: 'Decoder', mode: 'decoder' as const },
  { icon: Lock, label: 'Password Protect', mode: 'protect' as const },
];

// Top 8 popular categories for footer (excluding Customize QR id=39)
const FOOTER_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39 && c.active).slice(0, 8);

const BLOG_POSTS = [
  { icon: Lightbulb, title: 'How QR Codes Work', desc: 'Learn the science behind QR code scanning and generation', slug: 'how-qr-codes-work' },
  { icon: Zap, title: '10 Ways to Use QR for Business', desc: 'Boost engagement with smart QR strategies', slug: '10-ways-qr-for-business' },
  { icon: BookOpen, title: 'QR Code Error Correction', desc: 'Understand L, M, Q, H levels for reliable scanning', slug: 'qr-code-error-correction' },
  { icon: Shield, title: 'Is Your QR Code Secure?', desc: 'Best practices for safe QR code sharing', slug: 'is-your-qr-code-secure' },
  { icon: Heart, title: 'Creative QR Code Designs', desc: 'Stand out with branded QR codes that get scanned', slug: 'creative-qr-code-designs' },
];

const SHARE_PLATFORMS = [
  { name: 'Twitter / X', icon: '𝕏', url: 'https://twitter.com/intent/tweet?text=Check%20out%20QREndless%20-%20Free%20QR%20Code%20Toolkit%20with%201%2C469%2B%20types!&url=https://qrendless.pro' },
  { name: 'Facebook', icon: 'f', url: 'https://www.facebook.com/sharer/sharer.php?u=https://qrendless.pro' },
  { name: 'LinkedIn', icon: 'in', url: 'https://www.linkedin.com/sharing/share-offsite/?url=https://qrendless.pro' },
  { name: 'WhatsApp', icon: '💬', url: 'https://wa.me/?text=Check%20out%20QREndless%20-%20Free%20QR%20Code%20Toolkit!%20https://qrendless.pro' },
  { name: 'Reddit', icon: 'R', url: 'https://reddit.com/submit?url=https://qrendless.pro&title=QREndless%20-%20Free%20QR%20Code%20Toolkit' },
];

// ─── Main PremiumFooter Component ──────────────────────────────────────────

function LocaleSwitcher() {
  const locale = useI18n((s) => s.locale);
  const setLocale = useI18n((s) => s.setLocale);
  return (
    <select
      aria-label="Language"
      value={locale}
      onChange={(e) => setLocale(e.target.value as LocaleCode)}
      className="bg-transparent text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground border border-border/40 rounded px-2 py-1 sm:px-1 sm:py-0.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-ring min-h-[28px]"
    >
      {(Object.keys(LOCALES) as LocaleCode[]).map((code) => (
        <option key={code} value={code} className="bg-background text-foreground">
          {LOCALES[code].name}
        </option>
      ))}
    </select>
  );
}

export default function PremiumFooter() {
  const { page: legalPage, open: legalOpen, openPage: openLegalPage, close: closeLegalPage } = useLegalDialog();
  const [linkCopied, setLinkCopied] = useState(false);
  const setMode = useModeStore((s) => s.setMode);

  const handleCategoryClick = useCallback((categoryId: number) => {
    setMode('single');
    const qrState = useQRStore.getState();
    if (qrState.step !== 'choose-type' || qrState.selectedCategoryId !== null) {
      useQRStore.getState().setSelectedCategory(null);
      useQRStore.getState().setStep('choose-type');
    }
    if (!qrState.showCategoryGrid) {
      useQRStore.getState().setShowCategoryGrid(true);
    }
    // After a tick, select the category so the user lands on its types
    requestAnimationFrame(() => {
      useQRStore.getState().setSelectedCategory(categoryId);
    });
    requestAnimationFrame(() => {
      const scrollable = document.querySelector('.overflow-y-auto');
      if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, [setMode]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText('https://qrendless.pro').then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = 'https://qrendless.pro';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  }, []);

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({
        title: 'QREndless — Free QR Code Toolkit',
        text: 'Generate 1,469+ QR types, scan barcodes, decode, enhance, encrypt. 100% browser-based, no sign-up.',
        url: 'https://qrendless.pro',
      }).catch(() => {});
    } else {
      handleCopyLink();
    }
  }, [handleCopyLink]);

  return (
    <>
      <footer className="bg-muted/40 border-t border-border/50 mt-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]" role="contentinfo">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* ═══════════════════════════════════════════════════════════════════
              TOP SECTION: Brand + 5 columns
              Mobile: 2-col grid
              Tablet+: 6-col grid (brand spans 2)
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="py-8 sm:py-10 lg:py-12 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-6">

            {/* ── Column 1: Brand & About (spans 2) ── */}
            <div className="col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-sm shadow-primary/20">
                  <QrCode className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <span className="text-base font-extrabold tracking-tight text-foreground">
                    QREndless{' '}
                    <span className="text-[10px] sm:text-[10px] font-bold uppercase tracking-wider text-primary dark:text-foreground">
                      PRO
                    </span>
                  </span>
                  <p className="text-[10px] sm:text-[10px] text-muted-foreground font-medium leading-tight">
                    Free QR Code Toolkit
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xs sm:max-w-sm mb-4">
                The most comprehensive free QR code toolkit on the web. Generate, customize, scan,
                enhance, decode, and encrypt — all 100% browser-based with zero data uploads.
              </p>
              {/* Trust badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[28px]">
                  <Shield className="h-3 w-3" />
                  Zero-Upload
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[28px]">
                  <Lock className="h-3 w-3" />
                  Client-Side
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-1.5 sm:py-1 border border-emerald-200/50 dark:border-emerald-800/50 min-h-[28px]">
                  <Globe className="h-3 w-3" />
                  Works Offline
                </div>
              </div>
              {/* Share + Copy */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium rounded-full px-3 py-1.5 min-h-[32px] bg-primary/10 text-primary dark:bg-primary/15 dark:text-foreground hover:bg-primary/20 transition-colors border border-primary/20 dark:border-primary/10"
                >
                  <Share2 className="h-3 w-3" />
                  Share
                </button>
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium rounded-full px-3 py-1.5 min-h-[32px] bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border/40"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ── Column 2: Tools ── */}
            <div>
              <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Tools
              </h4>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                {TOOLS_LIST.map((tool) => (
                  <li key={tool.mode}>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (tool.mode === 'single') {
                          const qrState = useQRStore.getState();
                          if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
                            useQRStore.getState().setShowCategoryGrid(true);
                          }
                        }
                        setMode(tool.mode as AppMode);
                        requestAnimationFrame(() => {
                          const scrollable = document.querySelector('.overflow-y-auto');
                          if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                        });
                      }}
                      className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                    >
                      <ChevronRight className="h-2.5 w-2.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      {tool.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 3: QR Categories ── */}
            <div>
              <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Categories
              </h4>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                {FOOTER_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        handleCategoryClick(cat.id);
                      }}
                      className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                    >
                      <span className="text-[13px] leading-none shrink-0">{cat.icon}</span>
                      <span className="truncate">{cat.name}</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setMode('single');
                      const qrState = useQRStore.getState();
                      if (!qrState.showCategoryGrid) {
                        useQRStore.getState().setShowCategoryGrid(true);
                      }
                      useQRStore.getState().setSelectedCategory(null);
                      useQRStore.getState().setStep('choose-type');
                      requestAnimationFrame(() => {
                        const scrollable = document.querySelector('.overflow-y-auto');
                        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                      });
                    }}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-primary font-medium hover:text-primary/80 transition-colors min-h-[28px]"
                  >
                    <span className="text-[13px] leading-none shrink-0">📂</span>
                    All 38 Categories
                  </a>
                </li>
              </ul>
            </div>

            {/* ── Column 4: Blog & Resources ── */}
            <div>
              <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Blog & Resources
              </h4>
              <ul className="space-y-2.5 sm:space-y-3" role="list">
                {BLOG_POSTS.map((post) => (
                  <li key={post.slug}>
                    <a
                      href={`/blog/${post.slug}`}
                      className="group block"
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 dark:bg-primary/15 shrink-0 mt-0.5">
                          <post.icon className="h-3 w-3 text-primary dark:text-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] sm:text-xs font-medium text-foreground group-hover:text-primary transition-colors leading-tight">
                            {post.title}
                          </p>
                          <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-1">
                            {post.desc}
                          </p>
                        </div>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Column 5: Legal & Contact ── */}
            <div>
              <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-3">
                Legal
              </h4>
              <ul className="space-y-1.5 sm:space-y-2" role="list">
                <li>
                  <button
                    onClick={() => openLegalPage('privacy')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => openLegalPage('terms')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => openLegalPage('cookies')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <Cookie className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Cookie Policy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => openLegalPage('disclaimer')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <AlertCircle className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Disclaimer
                  </button>
                </li>
              </ul>

              {/* Contact */}
              <div className="mt-4 sm:mt-5">
                <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground mb-2">
                  Contact
                </h4>
                <a
                  href="mailto:contact@qrendless.pro"
                  className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px] break-all sm:break-normal"
                >
                  <Mail className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                  contact@qrendless.pro
                </a>
              </div>
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              SHARE BAR: Social sharing platforms
          ═══════════════════════════════════════════════════════════════════ */}
          <Separator className="bg-border/30" />
          <div className="py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] sm:text-xs font-medium text-foreground/70">
              Share QREndless
            </p>
            <div className="flex items-center gap-2 sm:gap-2.5">
              {SHARE_PLATFORMS.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Share on ${platform.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-background border border-border/40 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-all text-xs font-bold"
                >
                  {platform.icon}
                </a>
              ))}
              <button
                onClick={handleShare}
                aria-label="Share via native share"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-background border border-border/40 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-all"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              BOTTOM BAR: Copyright + Legal links + Language
          ═══════════════════════════════════════════════════════════════════ */}
          <Separator className="bg-border/30" />
          <div className="py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[10px] sm:text-[11px] text-muted-foreground text-center sm:text-left leading-relaxed">
              &copy; {new Date().getFullYear()} QREndless. All rights reserved. Free, open-source QR code toolkit. 100% browser-based.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
              <button
                onClick={() => openLegalPage('privacy')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Privacy
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => openLegalPage('terms')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Terms
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => openLegalPage('cookies')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Cookies
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => openLegalPage('disclaimer')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Disclaimer
              </button>
              <span className="text-muted-foreground/30">|</span>
              <LocaleSwitcher />
            </div>
          </div>
        </div>
      </footer>

      {/* Full-Screen Legal Page Overlay */}
      <LegalPageOverlay
        page={legalPage}
        open={legalOpen}
        onClose={closeLegalPage}
      />
    </>
  );
}
