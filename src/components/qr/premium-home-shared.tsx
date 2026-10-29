'use client';

/**
 * P3.2 shared data + components for the premium home experience.
 * Extracted from PremiumHomePage so PremiumHomePage and PremiumHomeBelowFold
 * (below-fold island) can both import them WITHOUT a circular dependency.
 */
import type { BeforeInstallPromptEvent } from '@/lib/pwa-install';
import { CATEGORIES } from '@/lib/qr-types';
import {
  Chrome, Download, QrCode, Zap,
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

export const DEFAULT_CATEGORY_DEMO = CATEGORY_DEMO_IMAGES[33]; // URL — most universal


// ─── Lazy QR Code Generation ────────────────────────────────────────────────
// v52: Dynamic import — moves the 200KB+ 'qrcode' library to a separate chunk
// that only loads when the user actually generates a QR code.
// Previously: static import loaded 200KB on EVERY page load (even home page
// which doesn't need QR generation on initial render).

export const FEATURE_CARDS = [
  {
    icon: QrCode,
    title: 'Generate QR Code',
    description: 'Create any QR code for free — URL, WiFi, UPI, vCard, email, SMS & 1,421+ more types. No watermark.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    mode: 'single' as const,
  },

export const MARKETING_STATS = [
  { icon: Zap, label: '1,421+ QR Types', detail: 'Biggest free type library online' },

export const WHATS_NEW_CARDS = [
  {
    icon: Puzzle,
    badge: 'v1.0 · GPL',
    title: 'Chrome Extension',
    body: 'Generate, scan & customize QR codes from any web page. 6 tabs — Page QR, Text QR, Scan, WiFi, vCard & Batch. Runs 100% offline, no Web Store account required.',
    cta: 'View extension',
    href: '/chrome-extension/',
    mode: '' as const,
    accent: 'from-violet-600 to-violet-500',
  },

export const SAFETY_BADGES = [
  { icon: Github, label: 'GPL Open Source', detail: 'Source viewable, no proprietary lock-in' },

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
