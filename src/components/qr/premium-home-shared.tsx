'use client';

/**
 * P3.2 shared data + components for the premium home experience.
 * Extracted from PremiumHomePage so PremiumHomePage and PremiumHomeBelowFold
 * (below-fold island) can both import them WITHOUT a circular dependency.
 */
import { useEffect, useState, useCallback } from 'react';
import type { BeforeInstallPromptEvent } from '@/lib/pwa-install';
import { CATEGORIES } from '@/lib/qr-types';
import {
  BadgeCheck, Code2, Download, EyeOff, Github, Layers, Lock, Package,
  Palette, Puzzle, QrCode, ScanLine, Shield, ShieldCheck, Smartphone,
  Sparkles, Star, Wrench, Zap,
} from '@/components/shared/sprite-icons';

export const TOTAL_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39).length;

export const TOOL_HREF: Record<string, string> = {
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  // v50 SEO FIX: 'expiry' card existed in FEATURE_CARDS but had no entry here,
  // so its <a href={TOOL_HREF['expiry']}> rendered WITHOUT an href — an
  // uncrawlable anchor (Lighthouse crawlable-anchors failure) and the only
  // tool card Googlebot couldn't follow. Real destination, same as the tool.
  expiry: '/qr-expiry-checker/',
};

export const QUICK_CATEGORIES = [
  { id: 1, icon: '💬', name: 'Communication', types: 24 },
  { id: 33, icon: '🌐', name: 'URL & Website', types: 20 },
  { id: 3, icon: '💳', name: 'Payment', types: 24 },
  { id: 9, icon: '🍽️', name: 'Food & Restaurant', types: 162 },
  { id: 4, icon: '🏢', name: 'Business', types: 28 },
  { id: 2, icon: '📱', name: 'Social Media', types: 22 },
  { id: 5, icon: '👤', name: 'Networking', types: 25 },
  { id: 28, icon: '🤖', name: 'AI & Automation', types: 31 },
  { id: 12, icon: '🏠', name: 'Real Estate', types: 96 },
  { id: 29, icon: '📈', name: 'Marketing', types: 86 },
  { id: 10, icon: '📦', name: 'Smart Packaging', types: 106 },
  { id: 13, icon: '🚗', name: 'Automotive', types: 102 },
] as const;

// ─── Category Demo Images — static QR demos for SEO + UX ─────────────────────
// Maps category id → demo image path + descriptive alt text (SEO-critical)
export const CATEGORY_DEMO_IMAGES: Record<number, { src: string; alt: string; label: string }> = {
  1:  { src: '/images/category-demos/communication.png', alt: 'QR code for email communication — scan to send email instantly', label: 'Email QR Code' },
  33: { src: '/images/category-demos/url-website.png', alt: 'QR code for website URL — scan to open qrendless.pro', label: 'Website URL QR Code' },
  3:  { src: '/images/category-demos/payment.png', alt: 'QR code for UPI payment — scan to pay ₹100 via UPI', label: 'UPI Payment QR Code' },
  9:  { src: '/images/category-demos/food-restaurant.png', alt: 'QR code for restaurant menu — scan to view digital menu', label: 'Restaurant Menu QR Code' },
  4:  { src: '/images/category-demos/business.png', alt: 'QR code for business vCard — scan to save contact details', label: 'Business vCard QR Code' },
  2:  { src: '/images/category-demos/social-media.png', alt: 'QR code for Instagram social media — scan to follow profile', label: 'Social Media QR Code' },
  5:  { src: '/images/category-demos/networking.png', alt: 'QR code for networking contact — scan to connect on LinkedIn', label: 'Networking QR Code' },
  28: { src: '/images/category-demos/ai-automation.png', alt: 'QR code for AI automation API — scan to trigger smart action', label: 'AI Automation QR Code' },
  12: { src: '/images/category-demos/real-estate.png', alt: 'QR code for real estate virtual tour — scan to view property', label: 'Real Estate QR Code' },
  29: { src: '/images/category-demos/marketing.png', alt: 'QR code for marketing campaign — scan to claim special offer', label: 'Marketing QR Code' },
  10: { src: '/images/category-demos/smart-packaging.png', alt: 'QR code for smart packaging — scan to track shipment', label: 'Packaging QR Code' },
  13: { src: '/images/category-demos/automotive.png', alt: 'QR code for automotive service — scan to view vehicle info', label: 'Automotive QR Code' },
};

// Default demo shown when no category is hovered
export const DEFAULT_CATEGORY_DEMO = CATEGORY_DEMO_IMAGES[33]; // URL — most universal

// ─── Feature Cards — main tool grid ─────────────────────────────────────────
export const FEATURE_CARDS = [
  {
    icon: QrCode,
    title: 'Generate QR Code',
    description: 'Create any QR code for free — URL, WiFi, UPI, vCard, email, SMS & 1,421+ more types. No watermark.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    mode: 'single' as const,
  },
  {
    icon: Palette,
    title: 'Customize QR Design',
    description: 'Add logo, change colors, pick dot styles, add frames & gradients. Branded QR codes for business.',
    color: 'from-fuchsia-600 to-fuchsia-500',
    mode: 'customize' as const,
  },
  {
    icon: Layers,
    title: 'Bulk QR Generator',
    description: 'Create up to 5,000 QR codes at once from CSV data. Sequential numbering, split-ZIP downloads.',
    color: 'from-amber-600 to-amber-500',
    mode: 'bulk' as const,
  },
  {
    icon: ScanLine,
    title: 'QR Code Scanner',
    description: 'Scan QR codes & barcodes with camera or image upload. URL validation, PII masking & bulk scan.',
    color: 'from-teal-600 to-teal-500',
    mode: 'scanner' as const,
  },
  {
    icon: Code2,
    title: 'QR Code Decoder',
    description: 'Decode QR codes from images — extract data, analyze encoding, export to 9 formats including JSON & SVG.',
    color: 'from-rose-600 to-rose-500',
    mode: 'decoder' as const,
  },
  {
    icon: Sparkles,
    title: 'QR Code Enhancer',
    description: 'Fix blurry QR codes, upscale to 4K, force B&W contrast, repair quiet zones. Restore scannability.',
    color: 'from-violet-600 to-violet-500',
    mode: 'converter' as const,
  },
  {
    icon: ShieldCheck,
    title: 'QR Expiry Checker',
    description: 'Check if your QR code is static (never expires) or dynamic (may expire). Upload any QR image, instant results.',
    color: 'from-teal-600 to-teal-500',
    mode: 'expiry' as const,
  },
] as const;

// ─── Marketing Stats — non-clickable, informational only ────────────────────
export const MARKETING_STATS = [
  { icon: Zap, label: '1,421+ QR Types', detail: 'Biggest free type library online' },
  { icon: Layers, label: '38 Categories', detail: 'Payment, Business, AI, Real Estate & more' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server processing. Your data stays on device' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever. No watermarks, no tracking' },
] as const;

// ─── What's New — Extension, PWA & Tool Updates ──────────────────────────────
// AdSense-safe, factual marketing copy. No aggressive CTAs, no clickbait,
// no misleading claims. Each card links to a real, accessible destination.
export const WHATS_NEW_CARDS = [
  {
    icon: Puzzle,
    badge: 'v1.0 · GPL',
    title: 'Chrome Extension',
    body: 'Generate, scan & customize QR codes from any web page. 6 tabs — Page QR, Text QR, Scan, WiFi, vCard & Batch. Runs 100% locally in your browser, no Web Store account required.',
    cta: 'View extension',
    href: '/chrome-extension/',
    mode: '' as const,
    accent: 'from-violet-600 to-violet-500',
  },
  {
    icon: Smartphone,
    badge: 'Free · No app store',
    title: 'Install as Web App',
    body: 'Add QREndless to your home screen. Installs straight from the browser, push notifications for tool updates, instant launch from app icon — no app store needed.',
    cta: '', // handled by PWAInstallCard (dynamic install button)
    href: '',
    mode: '' as const,
    accent: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Wrench,
    badge: 'Updated',
    title: 'New in QR Tools',
    body: 'QR Expiry Checker now decodes PDF files (renders first page), supports transparent PNG QR codes, and reads 6 image formats + SVG + PDF. Improved race-condition safety for async decoding.',
    cta: 'Try updated tool',
    href: '/qr-expiry-checker/',
    mode: 'expiry' as const,
    accent: 'from-amber-600 to-amber-500',
  },
  {
    icon: Package,
    badge: 'v1.0 · GPL v2',
    title: 'WordPress Plugin',
    body: '6 free QR tools as Gutenberg blocks + shortcodes. Auto-creates SEO pages, WP Cron automation for new posts & WooCommerce products. 100% browser-based, zero server processing.',
    cta: 'View plugin',
    href: '/wordpress-plugin/',
    mode: '' as const,
    accent: 'from-rose-600 to-rose-500',
  },
] as const;

// ─── Safety Badges — zero-harm guarantee strip ───────────────────────────────
// AdSense-safe: factual disclosures about how the site operates, not
// marketing fluff. Reinforces user trust and policy compliance.
export const SAFETY_BADGES = [
  { icon: Github, label: 'GPL Open Source', detail: 'Source viewable, no proprietary lock-in' },
  { icon: Lock, label: 'All On-Device', detail: 'No server processing of your data' },
  { icon: EyeOff, label: 'No Tracking', detail: 'No cross-site cookies, no fingerprinting' },
  { icon: BadgeCheck, label: 'No Ads in Tools', detail: 'Tools stay clean, ads only on content pages' },
] as const;

export function PWAInstallCardContent() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installState, setInstallState] = useState<{ installed: boolean; isIOS: boolean; isStandalone: boolean }>({ installed: false, isIOS: false, isStandalone: false });
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    // Defer all setState calls out of the synchronous effect body to avoid
    // cascading renders. The values are only needed after mount anyway.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      // Guard: already running as installed PWA — show "thanks" state
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

      // Detect iOS Safari (no beforeinstallprompt event there)
      const ua = navigator.userAgent;
      const ios = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;

      setInstallState({ installed: standalone, isIOS: ios, isStandalone: standalone });
    });

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // stop browser's default mini-infobar
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallState((prev) => ({ ...prev, installed: true, isStandalone: true }));
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt as EventListener);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt as EventListener);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallClick = useCallback(async () => {
    // If we have a native deferred prompt — trigger it
    if (deferred) {
      try {
        await deferred.prompt();
        await deferred.userChoice;
      } catch {
        // Some browsers throw if prompt() is called twice — safe to ignore.
      }
      setDeferred(null);
      return;
    }
    // Otherwise — toggle the inline help panel showing platform-specific instructions
    setShowHelp((v) => !v);
  }, [deferred]);

  const { installed, isIOS, isStandalone } = installState;

  // Already installed — show "Installed" pill (no button)
  if (installed || isStandalone) {
    return (
      <div className="mt-2 flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] sm:text-xs font-semibold w-fit border border-emerald-200 dark:border-emerald-800">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Installed — thanks for adding QREndless
        </span>
      </div>
    );
  }

  // Build the right button label/icon based on state
  const buttonLabel = deferred ? 'Add to Home Screen' : (isIOS ? 'View Install Steps' : 'Install Web App');
  const helpText = isIOS
    ? <>In Safari, tap the <span className="font-semibold text-foreground">Share</span> icon, then choose <span className="font-semibold text-foreground">Add to Home Screen</span>.</>
    : <>Use your browser menu&apos;s <span className="font-semibold text-foreground">Install</span> or <span className="font-semibold text-foreground">Add to Home Screen</span> option.</>;

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleInstallClick}
        aria-expanded={showHelp}
        aria-controls="pwa-install-help"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-semibold transition-all active:scale-[0.98] w-fit min-h-[32px] shadow-sm"
        style={{ touchAction: 'manipulation' }}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        {buttonLabel}
      </button>
      {/* Inline platform-specific instructions — shown when user clicks the button
          AND no native install prompt is available. Always rendered (collapsed)
          for screen readers; visible only when showHelp is true. */}
      <p
        id="pwa-install-help"
        className={`text-[10px] sm:text-[11px] text-muted-foreground leading-snug transition-all ${showHelp ? 'block opacity-100' : 'hidden opacity-0'}`}
      >
        {helpText}
      </p>
    </div>
  );
}
