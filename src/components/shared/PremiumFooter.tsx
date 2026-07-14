'use client';

/**
 * QRForge PRO — Premium AdSense-Approval Footer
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
 * - All legal pages rendered in Dialog modals (no routing needed)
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

// ─── Legal Page Content ────────────────────────────────────────────────────

const PRIVACY_POLICY = `
QRForge PRO — Privacy Policy
Last updated: June 2025

1. Introduction
QRForge PRO ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our website at qrforge.pro (the "Service").

2. Data Collection
QRForge PRO is a 100% browser-based application. We do NOT collect, store, transmit, or process any personal data on our servers. All QR code generation, scanning, customization, encryption, and enhancement operations occur entirely within your web browser using client-side JavaScript and WebAssembly.

Specifically, we DO NOT:
- Collect personal identification information (name, email, phone number)
- Collect payment or financial information
- Track your QR code content or scanned data
- Store uploaded images or files on any server
- Use cookies for tracking or advertising
- Share any data with third parties

3. Local Storage
The Service uses your browser's local storage (localStorage) to save your preferences such as theme selection, recent QR code settings, and tool state. This data remains exclusively on your device and is never transmitted to any server.

4. Third-Party Services
QRForge PRO does not integrate with any third-party analytics, advertising, or tracking services. We do not use Google Analytics, Facebook Pixel, or any similar tracking technologies.

5. Data Security
Since all processing occurs in your browser and no data is transmitted to our servers, the risk of data breaches through our infrastructure is eliminated. Your data security is guaranteed by design, not by policy.

6. Children's Privacy
Our Service does not address anyone under the age of 13. We do not knowingly collect personal information from children under 13.

7. Changes to This Policy
We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date.

8. Contact Us
If you have questions about this Privacy Policy, please contact us at privacy@qrforge.pro.
`;

const TERMS_OF_SERVICE = `
QRForge PRO — Terms of Service
Last updated: June 2025

1. Acceptance of Terms
By accessing and using QRForge PRO at qrforge.pro (the "Service"), you agree to be bound by these Terms of Service. If you do not agree with these terms, please do not use the Service.

2. Description of Service
QRForge PRO is a free, browser-based QR code toolkit that provides tools for generating, customizing, scanning, enhancing, decoding, and password-protecting QR codes and barcodes. All processing occurs entirely within your web browser.

3. Use of the Service
You may use the Service for personal, educational, and commercial purposes. You agree NOT to:
- Use the Service for any illegal or unauthorized purpose
- Generate QR codes that contain malicious content, malware, or phishing links
- Attempt to reverse-engineer, decompile, or disrupt the Service
- Use the Service in any way that could damage, disable, or impair the Service

4. Intellectual Property
The QRForge PRO application, including its design, code, and visual elements, is the intellectual property of QRForge PRO. QR codes generated using the Service belong to the user who created them.

5. Disclaimer of Warranties
THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.

We do not guarantee that:
- The Service will be uninterrupted or error-free
- QR codes generated will be scannable by all devices
- The Service will meet your specific requirements

6. Limitation of Liability
IN NO EVENT SHALL QRFORGE PRO BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING OUT OF YOUR USE OF THE SERVICE.

7. Modifications
We reserve the right to modify or discontinue the Service at any time without notice. We may also update these Terms from time to time.

8. Governing Law
These Terms shall be governed by and construed in accordance with applicable laws.

9. Contact
For questions about these Terms, please contact us at legal@qrforge.pro.
`;

const COOKIE_POLICY = `
QRForge PRO — Cookie Policy
Last updated: June 2025

1. What Are Cookies?
Cookies are small text files stored on your device when you visit a website. They are widely used to make websites work more efficiently and to provide information to website owners.

2. Our Cookie Usage
QRForge PRO has a minimal cookie footprint. We believe in privacy by design.

Essential Local Storage (Not Cookies):
- Theme Preference: Stores your light/dark mode preference
- Tool State: Remembers your last-used tool and settings
- Session Data: Maintains your current session state

We DO NOT Use Cookies For:
- Tracking or analytics
- Advertising or marketing
- Third-party data sharing
- Behavioral profiling
- Cross-site tracking

3. Third-Party Cookies
QRForge PRO does not load any third-party cookies. We do not use Google Analytics, Facebook Pixel, ad networks, or any other third-party tracking services.

4. Managing Local Storage
You can clear local storage data at any time through your browser settings:
- Chrome: Settings → Privacy → Clear browsing data
- Firefox: Settings → Privacy & Security → Clear Data
- Safari: Preferences → Privacy → Manage Website Data
- Edge: Settings → Privacy → Clear browsing data

5. Changes to This Policy
We may update this Cookie Policy from time to time. Any changes will be reflected on this page.

6. Contact
For questions about this Cookie Policy, please contact us at privacy@qrforge.pro.
`;

const DISCLAIMER = `
QRForge PRO — Disclaimer
Last updated: June 2025

1. General Disclaimer
QRForge PRO is a free, browser-based QR code toolkit provided "as is" without any representations or warranties, express or implied. We make no representations or warranties in relation to the completeness, accuracy, reliability, or suitability of the Service.

2. No Professional Advice
The content and functionality of QRForge PRO do not constitute professional advice of any kind. You should not rely on the Service as a substitute for professional advice relevant to your specific situation.

3. QR Code Accuracy
While we strive to generate and decode QR codes accurately, we cannot guarantee that:
- Generated QR codes will be readable by all scanning devices
- Scanned QR codes will always decode correctly, especially if the source image is damaged, blurry, or low quality
- The decoded content matches the original intent of the QR code creator

4. Security Disclaimer
Although QRForge PRO processes all data locally in your browser and implements security features such as AES-256-GCM encryption for the Password Protect tool, no system is completely secure. You are responsible for:
- Keeping your encryption passwords safe
- Verifying the content of scanned QR codes before taking action
- Not scanning QR codes from untrusted sources

5. Third-Party Links
QR codes generated or decoded by the Service may contain links to third-party websites. We are not responsible for the content, privacy practices, or security of those external sites.

6. Use at Your Own Risk
Your use of QRForge PRO is at your sole risk. We disclaim all liability for any loss, damage, or harm arising from your use of the Service.

7. Contact
For questions about this Disclaimer, please contact us at legal@qrforge.pro.
`;

// ─── Footer Data ───────────────────────────────────────────────────────────

type LegalPage = 'privacy' | 'terms' | 'cookies' | 'disclaimer';

const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  cookies: 'Cookie Policy',
  disclaimer: 'Disclaimer',
};

const LEGAL_CONTENT: Record<LegalPage, string> = {
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_SERVICE,
  cookies: COOKIE_POLICY,
  disclaimer: DISCLAIMER,
};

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
  { icon: Lightbulb, title: 'How QR Codes Work', desc: 'Learn the science behind QR code scanning and generation' },
  { icon: Zap, title: '10 Ways to Use QR for Business', desc: 'Boost engagement with smart QR strategies' },
  { icon: BookOpen, title: 'QR Code Error Correction', desc: 'Understand L, M, Q, H levels for reliable scanning' },
  { icon: Shield, title: 'Is Your QR Code Secure?', desc: 'Best practices for safe QR code sharing' },
  { icon: Heart, title: 'Creative QR Code Designs', desc: 'Stand out with branded QR codes that get scanned' },
];

const SHARE_PLATFORMS = [
  { name: 'Twitter / X', icon: '𝕏', url: 'https://twitter.com/intent/tweet?text=Check%20out%20QRForge%20PRO%20-%20Free%20QR%20Code%20Toolkit%20with%201%2C469%2B%20types!&url=https://qrforge.pro' },
  { name: 'Facebook', icon: 'f', url: 'https://www.facebook.com/sharer/sharer.php?u=https://qrforge.pro' },
  { name: 'LinkedIn', icon: 'in', url: 'https://www.linkedin.com/sharing/share-offsite/?url=https://qrforge.pro' },
  { name: 'WhatsApp', icon: '💬', url: 'https://wa.me/?text=Check%20out%20QRForge%20PRO%20-%20Free%20QR%20Code%20Toolkit!%20https://qrforge.pro' },
  { name: 'Reddit', icon: 'R', url: 'https://reddit.com/submit?url=https://qrforge.pro&title=QRForge%20PRO%20-%20Free%20QR%20Code%20Toolkit' },
];

// ─── Legal Dialog Component ────────────────────────────────────────────────

function LegalDialog({
  open,
  onOpenChange,
  page,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: LegalPage | null;
}) {
  if (!page) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle className="text-lg font-bold text-foreground">
            {LEGAL_TITLES[page]}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Last updated: June 2025
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <ScrollArea className="h-[60vh]">
          <div className="px-6 py-4">
            {LEGAL_CONTENT[page].split('\n').map((line, i) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={i} className="h-3" />;
              if (/^\d+\.\s+[A-Z]/.test(trimmed)) {
                return (
                  <h3 key={i} className="text-sm font-bold text-foreground mt-5 mb-2">
                    {trimmed}
                  </h3>
                );
              }
              if (trimmed.startsWith('-')) {
                return (
                  <p key={i} className="text-xs text-muted-foreground leading-relaxed pl-4 py-0.5">
                    {trimmed}
                  </p>
                );
              }
              return (
                <p key={i} className="text-xs text-muted-foreground leading-relaxed mb-1">
                  {trimmed}
                </p>
              );
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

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
  const [legalPage, setLegalPage] = useState<LegalPage | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const setMode = useModeStore((s) => s.setMode);

  const handleLegalClick = useCallback((page: LegalPage) => {
    setLegalPage(page);
    setLegalOpen(true);
  }, []);

  const handleLegalClose = useCallback((open: boolean) => {
    setLegalOpen(open);
    if (!open) {
      setTimeout(() => setLegalPage(null), 200);
    }
  }, []);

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
    navigator.clipboard.writeText('https://qrforge.pro').then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = 'https://qrforge.pro';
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
        title: 'QRForge PRO — Free QR Code Toolkit',
        text: 'Generate 1,469+ QR types, scan barcodes, decode, enhance, encrypt. 100% browser-based, no sign-up.',
        url: 'https://qrforge.pro',
      }).catch(() => {});
    } else {
      handleCopyLink();
    }
  }, [handleCopyLink]);

  return (
    <>
      <footer className="bg-muted/40 border-t border-border/50 mt-auto" role="contentinfo">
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
                    QRForge{' '}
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
                  <li key={post.title}>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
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
                    onClick={() => handleLegalClick('privacy')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <FileText className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleLegalClick('terms')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <Scale className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleLegalClick('cookies')}
                    className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px]"
                  >
                    <Cookie className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    Cookie Policy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleLegalClick('disclaimer')}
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
                  href="mailto:contact@qrforge.pro"
                  className="group flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[28px] break-all sm:break-normal"
                >
                  <Mail className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
                  contact@qrforge.pro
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
              Share QRForge PRO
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
              &copy; {new Date().getFullYear()} QRForge PRO. All rights reserved. Free, open-source QR code toolkit. 100% browser-based.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
              <button
                onClick={() => handleLegalClick('privacy')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Privacy
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => handleLegalClick('terms')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Terms
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => handleLegalClick('cookies')}
                className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground transition-colors min-h-[44px] sm:min-h-[28px] px-2 sm:px-0"
              >
                Cookies
              </button>
              <span className="text-muted-foreground/30">|</span>
              <button
                onClick={() => handleLegalClick('disclaimer')}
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

      {/* Legal Dialog Modal */}
      <LegalDialog
        open={legalOpen}
        onOpenChange={handleLegalClose}
        page={legalPage}
      />
    </>
  );
}
