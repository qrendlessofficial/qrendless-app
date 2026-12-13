'use client';

import { useModeStore, type AppMode } from '@/lib/mode-store';
import {
  TooltipProvider,
} from '@/components/ui/tooltip';

import { useState, useCallback, useEffect, memo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ScrollRootProvider } from '@/lib/scroll-root-context';
import { ScrollContainerProvider, useScrollRestoration, saveScrollPosition, isNestedScrollBlocker as cachedIsNestedScrollBlocker, setupBlockerCacheInvalidation } from '@/lib/scroll';

// ─── Lazy-loaded tool components ────────────────────────────────────────────
// Each tool is loaded on-demand when its mode is activated. This dramatically
// reduces the initial JS bundle size and avoids rendering heavy components
// that the user hasn't navigated to yet. Home page loads instantly.

const PremiumHomePage = dynamic(() => import('@/components/qr/PremiumHomePage'));
const QRGeneratorLandingPage = dynamic(() => import('@/components/qr/QRGeneratorLandingPage'));
const BulkQRLandingPage = dynamic(() => import('@/components/qr/BulkQRLandingPage'));
const CustomizeLandingPage = dynamic(() => import('@/components/qr/CustomizeLandingPage'));
const ScannerLandingPage = dynamic(() => import('@/components/qr/ScannerLandingPage'));
const EnhancerLandingPage = dynamic(() => import('@/components/qr/EnhancerLandingPage'));
const DecoderLandingPage = dynamic(() => import('@/components/qr/DecoderLandingPage'));
const ExpiryCheckerLandingPage = dynamic(() => import('@/components/qr/ExpiryCheckerLandingPage'));

import { useQRStore } from '@/lib/qr-store';
import { useBulkStore } from '@/lib/bulk-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { getCategorySeoBySlug } from '@/lib/category-seo-config';
import { useConverterStore } from '@/lib/converter-store';
import { useScannerStore } from '@/lib/scanner-store';
import { useDecoderStore } from '@/lib/decoder-store';
import { useExpiryStore } from '@/lib/expiry-store';
import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';
import { syncServerSnapshot } from '@/lib/auto-save';
import { loadCustomizeFonts } from '@/lib/lazy-fonts';
import { ToolPersistenceUI } from '@/components/shared/ToolPersistenceUI';
import { GlobalPersistenceUI } from '@/components/shared/GlobalPersistenceUI';
// ONE global header + mobile drawer (single source of truth for the whole site)
import { SiteHeader } from '@/components/shared/SiteNav';


import type { AutoSaveStoreApi } from '@/lib/auto-save';

// ─── App Header — thin wrapper around the ONE global SiteHeader ─────────────
// Owns only the QR mode-store wiring (instant mode-switch navigation, no page
// reload). All presentation — desktop header, dropdowns, mobile drawer, theme
// toggle, hamburger — lives in SiteNav.tsx: ONE implementation shared by every
// page on the site (fixes the 4-drifting-shells problem).
function AppHeader() {
  const mode = useModeStore((s) => s.mode);
  const setMode = useModeStore((s) => s.setMode);

  // Instant mode switch — used by BOTH the desktop QR Tools dropdown and the
  // mobile drawer (SiteHeader closes the drawer itself after the callback).
  const handleToolNav = useCallback((toolMode: AppMode) => {
    const currentMode = useModeStore.getState().mode;

    // Same-mode click: just scroll to top
    if (toolMode === currentMode) {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    // v14: Clear ALL tool states before switching (prevents stuck/2-click issue)
    useQRStore.getState().setSelectedCategory(null);
    useQRStore.getState().setStep('choose-type');
    useQRStore.getState().setShowCategoryGrid(true);
    useBulkStore.getState().setSelectedCategory(null);
    useBulkStore.getState().setStep('choose-type');
    useCustomizeStore.getState().setSelectedCategory(null);
    useCustomizeStore.getState().setStep('choose-type');

    const prevModePath = MODE_PATH[currentMode] || '/';
    saveScrollPosition(prevModePath);
    setMode(toolMode);

    // v17: pushState for instant cross-tool navigation (no RSC fetch, no
    // re-mount blink). SEO preserved — each URL is a real, crawlable route.
    const targetPath = MODE_PATH[toolMode];
    if (targetPath && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    if (toolMode === 'customize') loadCustomizeFonts();
  }, [setMode]);

  // Brand/home click: instant home navigation (scroll-to-top when already home)
  const handleHomeNav = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow modifier-clicks (cmd/ctrl, middle-click) to open in new tab
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const currentMode = useModeStore.getState().mode;
    if (currentMode === 'home') {
      const scrollable = document.querySelector('[data-scroll-root] .overflow-y-auto');
      if (scrollable) (scrollable as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    // v14: Clear ALL tool states before going home
    useQRStore.getState().setSelectedCategory(null);
    useQRStore.getState().setStep('choose-type');
    useQRStore.getState().setShowCategoryGrid(true);
    useBulkStore.getState().setSelectedCategory(null);
    useBulkStore.getState().setStep('choose-type');
    useCustomizeStore.getState().setSelectedCategory(null);
    useCustomizeStore.getState().setStep('choose-type');
    saveScrollPosition(MODE_PATH[currentMode] || '/');
    setMode('home');
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }, [setMode]);

  return (
    <SiteHeader
      qrMode={{ mode, onToolClick: handleToolNav, onHomeClick: handleHomeNav }}
    />
  );
}

// Memoize AppHeader — the qrMode object is re-created per render of this tiny
// wrapper only; SiteHeader is memo'd against its props.
const AppHeaderMemo = memo(AppHeader);


// ─── Persistent Tool Wrapper ─────────────────────────────────────────────────
// Connects a tool's store to the 5 persistence UI features (draft age banner,
// reset confirm, My Designs, History, Share Link) via one hook + wrapper.
// Each tool mode renders this with its store + autoSaveKey. Auto-save itself
// is wired in each store file via `createAutoSave` (unchanged) — this wrapper
// ─── Home page scroll container with ScrollRoot context ───────────────────────
// The home page needs the same ScrollRootProvider context so that
// Framer Motion `whileInView` animations work correctly.
function HomeScrollContainer() {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Scroll event forwarder: ensures both mouse-wheel AND touch scrolling work
  // even when the root container has overflow:hidden which can swallow events
  // before they reach the inner scroll container. Also handles nested elements
  // inside the scroll container that have overflow:hidden/overflow-x-auto which
  // can "steal" touch events from the parent scroll container on mobile.
  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const root = scrollEl.closest('[data-scroll-root]') as HTMLElement | null;
    if (!root) return;

    // ─── Cached blocker check ─────────────────────────────────────────────
    // Uses WeakMap cache to avoid getComputedStyle + layout reads on every
    // scroll frame. After the first touch per unique element, all subsequent
    // frames are zero-layout-read O(1) lookups.
    const isBlocker = (el: HTMLElement) =>
      cachedIsNestedScrollBlocker(el, scrollEl, root, Date.now());

    // Set up MutationObserver to invalidate cache on DOM changes
    const cleanupCacheObserver = setupBlockerCacheInvalidation(scrollEl);

    // --- Wheel event forwarding (desktop mouse scroll) ---
    const onWheel = (e: WheelEvent) => {
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // When an overlay (legal page, dialog, drawer) locks the scroll container
      // by setting overflow:hidden via useScrollLock(), skip ALL event
      // interception. The locked container must not receive forwarded scroll,
      // and calling e.preventDefault() would block overlays' own scroll.
      //
      // Key insight: a position:fixed overlay (e.g. LegalPageOverlay) is a
      // DOM child of the scroll container even though it visually escapes via
      // fixed positioning. So isOutside=false for wheel events inside the
      // overlay. We must check the lock state FIRST, before any other logic.
      // Checking inline style is O(1) — no layout thrash.
      if (scrollEl.style.overflow === 'hidden') return;

      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const target = e.target as HTMLElement;
      // Forward if target is outside scroll container OR on a nested scroll blocker
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocked = !isOutside && isBlocker(target);
      if (!isOutside && !isBlocked) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      if (e.deltaY < 0 && atTop) return;
      if (e.deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += e.deltaY;
      e.preventDefault();
    };

    // --- Touch event forwarding (mobile touch scroll) ---
    // Mobile Safari/Chrome use touch events for scrolling, not wheel events.
    // Without this, overflow-hidden on the root kills touch scroll.
    let touchStartY = 0;
    let isTouchDragging = false;

    const onTouchStart = (e: TouchEvent) => {
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // When the scroll container is locked, don't intercept ANY touches.
      // Let them reach overlays (legal pages, dialogs, drawers).
      if (scrollEl.style.overflow === 'hidden') return;

      const target = e.target as HTMLElement;
      const isOutside = !scrollEl.contains(target) && target !== scrollEl;
      const isBlocked = !isOutside && isBlocker(target);
      // Intercept touches from outside the scroll container OR on nested blockers
      if (isOutside || isBlocked) {
        touchStartY = e.touches[0].clientY;
        isTouchDragging = true;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isTouchDragging) return;
      // ─── Scroll-lock guard ─────────────────────────────────────────────
      // If the container became locked during an active touch (e.g. overlay
      // opened mid-drag), stop intercepting and release the touch gesture
      // so the browser can route it to the overlay's scroll container.
      if (scrollEl.style.overflow === 'hidden') {
        isTouchDragging = false;
        return;
      }
      const touchY = e.touches[0].clientY;
      const deltaY = touchStartY - touchY;
      touchStartY = touchY;

      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll <= 0) return;

      const atTop = scrollEl.scrollTop <= 0;
      const atBottom = scrollEl.scrollTop >= maxScroll - 1;

      // Prevent overscroll: don't scroll past boundaries
      if (deltaY < 0 && atTop) return;
      if (deltaY > 0 && atBottom) return;

      scrollEl.scrollTop += deltaY;
    };

    const onTouchEnd = () => {
      isTouchDragging = false;
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: true });
    root.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
      root.removeEventListener('touchend', onTouchEnd);
      cleanupCacheObserver();
    };
  }, []);

  return (
    <ScrollContainerProvider scrollRef={scrollRef}>
      <ScrollRootProvider scrollRef={scrollRef}>
        <div
          ref={scrollRef}
          className="relative flex-1 min-h-0 overflow-y-auto overscroll-y-contain"
        >
          <PremiumHomePage />
        </div>
      </ScrollRootProvider>
    </ScrollContainerProvider>
  );
}

// only adds the UI layer on top.
function PersistentTool({
  store,
  autoSaveKey,
  toolKey,
  scrollable = false,
  hideDraftBanner = false,
  children,
}: {
  store: AutoSaveStoreApi<unknown>;
  autoSaveKey: string;
  toolKey: string;
  scrollable?: boolean;
  hideDraftBanner?: boolean;
  children: React.ReactNode;
}) {
  const persistence = useAutoSaveRestore(store, autoSaveKey, { toolKey });
  return (
    <ToolPersistenceUI
      store={store}
      persistence={persistence}
      toolKey={toolKey}
      scrollable={scrollable}
      hideDraftBanner={hideDraftBanner}
    >
      {children}
    </ToolPersistenceUI>
  );
}

// ─── Tool Content Router ──────────────────────────────────────────────────────

function ToolContentRouter() {
  const mode = useModeStore((s) => s.mode);

  // Home page is scrollable, no persistence UI
  if (mode === 'home') {
    return (
      <HomeScrollContainer />
    );
  }

  // Scanner: scrollable landing page with embedded scanner + SEO content
  // v67: hideDraftBanner — scanner doesn't benefit from draft restoration
  // (scanning is transient, not a creative draft). Suppresses the amber banner.
  if (mode === 'scanner') {
    return (
      <PersistentTool
        store={useScannerStore as unknown as AutoSaveStoreApi<unknown>}
        autoSaveKey="qrendless-autosave-scanner"
        toolKey="scanner"
        scrollable
        hideDraftBanner
      >
        <ScannerLandingPage />
      </PersistentTool>
    );
  }

  // QR Generator: scrollable landing page with embedded generator + SEO content
  if (mode === 'single') {
    return (
      <PersistentTool
        store={useQRStore as unknown as AutoSaveStoreApi<unknown>}
        autoSaveKey="qrendless-autosave-qr"
        toolKey="single"
        scrollable
      >
        <QRGeneratorLandingPage />
      </PersistentTool>
    );
  }

  // Bulk QR: scrollable landing page with embedded generator + SEO content
  if (mode === 'bulk') {
    return (
      <PersistentTool
        store={useBulkStore as unknown as AutoSaveStoreApi<unknown>}
        autoSaveKey="qrendless-autosave-bulk"
        toolKey="bulk"
        scrollable
      >
        <BulkQRLandingPage />
      </PersistentTool>
    );
  }

  // Customize QR: scrollable landing page with embedded customizer + SEO content
  if (mode === 'customize') {
    return (
      <PersistentTool
        store={useCustomizeStore as unknown as AutoSaveStoreApi<unknown>}
        autoSaveKey="qrendless-autosave-customize"
        toolKey="customize"
        scrollable
      >
        <CustomizeLandingPage />
      </PersistentTool>
    );
  }

  // Other tool views: fixed height, tool handles its own layout
  return (
    <>
      {mode === 'converter' && (
        <PersistentTool
          store={useConverterStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-enhance"
          toolKey="converter"
          scrollable
        >
          <EnhancerLandingPage />
        </PersistentTool>
      )}
      {mode === 'decoder' && (
        <PersistentTool
          store={useDecoderStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-decoder"
          toolKey="decoder"
          scrollable
        >
          <DecoderLandingPage />
        </PersistentTool>
      )}
      {mode === 'expiry' && (
        <PersistentTool
          store={useExpiryStore as unknown as AutoSaveStoreApi<unknown>}
          autoSaveKey="qrendless-autosave-expiry"
          toolKey="expiry"
          scrollable
          hideDraftBanner
        >
          <ExpiryCheckerLandingPage />
        </PersistentTool>
      )}
    </>
  );
}

// ─── Dynamic SEO Head ─────────────────────────────────────────────────────────
// Updates <title>, <meta description>, OG tags, and canonical URL based on the
// current tool mode. This is necessary because the app is a 'use client' SPA
// with state-based routing — Next.js Metadata API only works in Server Components.

// Map each mode to its canonical URL path — used by DynamicSEO and route pages
const MODE_CANONICAL: Record<AppMode, string> = {
  home: 'https://qrendless.pro/',
  single: 'https://qrendless.pro/qr-generator/',
  bulk: 'https://qrendless.pro/bulk-qr/',
  customize: 'https://qrendless.pro/qr-customize/',
  scanner: 'https://qrendless.pro/qr-scanner/',
  converter: 'https://qrendless.pro/qr-enhancer/',
  decoder: 'https://qrendless.pro/qr-decoder/',
  expiry: 'https://qrendless.pro/qr-expiry-checker/',
  'print-sheet': 'https://qrendless.pro/bulk-qr/',
};

// Map each mode to its URL path — used for browser URL bar updates on tool switch
// This ensures the URL reflects the current tool, enabling:
//   • Users can bookmark/share specific tool URLs
//   • Browser back button works for tool navigation
//   • SEO: each tool has a unique crawlable URL
const MODE_PATH: Record<AppMode, string> = {
  home: '/',
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  expiry: '/qr-expiry-checker/',
  'print-sheet': '/bulk-qr/',
};

// Reverse mapping: URL path → mode (for popstate/back-button sync)
const PATH_TO_MODE: Record<string, AppMode> = Object.fromEntries(
  Object.entries(MODE_PATH).filter(([k]) => k !== 'home').map(([mode, path]) => [path, mode as AppMode])
) as Record<string, AppMode>;

// ─── Tool-specific SEO configs ──────────────────────────────────────────────
// Strategy: ilovepdf uses action-verb titles + tool names in description + use-case keywords
// Each mode gets a rich title, long description (150-160 chars), and comprehensive keywords
const TOOL_SEO: Record<AppMode, { title: string; description: string; keywords: string }> = {
  home: {
    // CRITICAL: This title MUST match the static <title> in src/app/page.tsx metadata.
    // Mismatch between <title> (static) and og:title (set here) caused Google to
    // show only "qrendless" (bare brand) in search results instead of the full tag.
    // When Google sees conflicting titles, it falls back to the brand-only suffix.
    title: 'Free QR, Barcode, Calculator, Image & PDF Tools | QREndless',
    description: 'Generate, scan, decode, enhance & bulk-create QR codes free. 1,420+ types, WiFi vCard UPI, 7 export formats. No sign-up, no watermarks, 100% browser-based.',
    keywords: 'free QR code generator, QR code scanner, QR code decoder, bulk QR code generator, QR code maker, QR code customizer, QR code enhancer, barcode scanner online, create QR code free, QREndless, QR code toolkit, QR code no watermark, QR code no sign up, QR code browser-based, QR code offline',
  },
  single: {
    title: 'Free QR Code Generator — URL, WiFi, vCard & 1,420+ Types',
    description: 'Create free QR codes for URLs, WiFi, vCards, UPI payments & 1,420+ types. 7 export formats. No sign-up, no watermarks, 100% browser-based.',
    keywords: 'QR code generator, free QR code maker, URL QR code, WiFi QR code, vCard QR code, UPI QR code, email QR code, SMS QR code, phone QR code, geo QR code, QR code creator, make QR code, create QR code free, QR code no watermark, QR code PNG, QR code SVG, QR code PDF, QR code for business card, QR code for restaurant menu, QR code for real estate, QR code for marketing, QR code for event ticket, QR code for payment, 1459 QR types',
  },
  bulk: {
    // CRITICAL: Must match static <title> in src/app/bulk-qr/page.tsx metadata.
    title: 'Bulk QR Code Generator — 5,000+ Codes, CSV, Free Online',
    description: 'Generate up to 5,000 QR codes at once. Print-ready Grid PDFs, CSV import, sequential numbering, ZIP download. Free & browser-based.',
    keywords: 'bulk QR code generator, batch QR code maker, multiple QR code generator, QR code grid PDF, print QR codes with labels, QR code sticker printer, CSV QR code generator, UTM QR generator, QR code sequencer, batch QR code download, QR code ZIP download, bulk QR codes for restaurants, bulk QR codes for marketing, bulk QR codes for real estate, bulk QR codes for hotels, bulk QR codes for healthcare, bulk QR codes for education, bulk WiFi QR codes, bulk UPI QR codes, bulk vCard QR codes, 5000 QR codes, QR code batch generator',
  },
  customize: {
    // CRITICAL: Must match static <title> in src/app/qr-customize/page.tsx metadata.
    title: 'QR Code Customizer with Logo — Free Online Designer',
    description: 'Customize QR codes with brand colors, logo, gradients, frames & 35+ fonts. Export PNG, SVG, PDF. Free, no sign-up, no watermarks.',
    keywords: 'QR code customizer, custom QR code design, QR code with logo, colored QR code, branded QR code, QR code with gradient, QR code with frame, QR code designer, QR code branding, QR code colors, QR code dot style, QR code finder pattern, QR code with image, QR code maker with logo, branded QR code generator, QR code marketing, QR code for business, custom QR code free, QR code personalization',
  },
  scanner: {
    // CRITICAL: Must match static <title> in src/app/qr-scanner/page.tsx metadata.
    title: 'QR Code Scanner Online — Free Camera & Image Scanner',
    description: 'Scan QR codes & barcodes from camera or images. 13+ formats, bulk scan, CSV export, PII masking. Free, no app needed, 100% browser-based.',
    keywords: 'QR code scanner, barcode scanner, scan QR code from image, camera QR scanner, bulk barcode scanner, QR code reader, barcode reader online, scan QR code free, QR code scanner camera, image QR scanner, EAN scanner, UPC scanner, Code 128 scanner, Data Matrix scanner, Aztec scanner, PDF417 scanner, bulk QR scanner, QR code scanner no sign up, QR code scanner browser, mobile QR scanner, online barcode reader free',
  },
  converter: {
    title: 'QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online',
    description: 'Free QR code enhancer online — fix blurry QR codes, upscale to 4K, boost error correction & quiet zones. Export PNG, SVG, PDF. No sign-up, browser-based.',
    keywords: 'QR code enhancer, fix blurry QR code, upscale QR code, QR code quality improver, QR code repair, enhance QR code resolution, QR code 4K, QR code error correction, QR code quiet zone, QR code print quality, improve QR code scanning, QR code sharpness, QR code super resolution, blurry QR fix, QR code enhancer free, QR code enhancer online, QR code quality checker',
  },
  decoder: {
    // CRITICAL: Must match static <title> in src/app/qr-decoder/page.tsx metadata.
    title: 'Free QR Code Decoder Online — Read QR & Export 9 Formats',
    description: 'Decode any QR code or barcode from images. Export to JSON, Python, SVG & 6 more formats. Free, unlimited, no sign-up, 100% browser-based.',
    keywords: 'free QR code decoder, barcode decoder online free, decode QR code from image, QR code to JSON, QR code to Python, QR code to JavaScript, QR code to SVG, QR code to HTML, QR code to CSS, QR code to Markdown, QR code to Base64, vCard QR decoder, WiFi QR decoder, URL parser from QR code, decode Data Matrix online, decode Aztec code online, decode PDF417 online, EAN-13 decoder, Code 128 decoder, Code 39 decoder, UPC-A decoder, barcode to code converter, read all barcode types free, decode any QR code free, free unlimited QR code reader, QR code content extractor, vCard parser online, WiFi password from QR code',
  },
  expiry: {
    title: 'QR Code Expiry Checker — Is My QR Code Static or Dynamic?',
    description: 'Free QR code expiry checker — upload any QR code image and find out if it is static (never expires) or dynamic (may expire). 100% browser-based, no sign-up, instant results.',
    keywords: 'QR code expiry checker, check if QR code expires, static vs dynamic QR code, QR code expiration test, does my QR code expire, QR code type checker, free QR code checker, QR code status checker',
  },
  'print-sheet': {
    title: 'Bulk QR Code Generator — Print Sheet',
    description: 'Generate bulk QR codes with print-ready grid layouts.',
    keywords: 'bulk QR, print sheet, QR grid',
  },
};

function DynamicSEO() {
  const mode = useModeStore((s) => s.mode);
  const seo = TOOL_SEO[mode];

  useEffect(() => {
    // Update <title>
    if (document.title !== seo.title) {
      document.title = seo.title;
    }

    // Helper: set or create a meta tag
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Update core meta tags
    setMeta('name', 'description', seo.description);
    setMeta('name', 'keywords', seo.keywords);

    // ─── Dublin Core removed — ilovepdf/smallpdf don't use them. Bing uses og: tags now. ───

    // ─── OpenGraph tags (full set like ilovepdf) ───
    const canonicalUrl = MODE_CANONICAL[mode];
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'QREndless — Free Online Tools');
    setMeta('property', 'og:locale', 'en_US');
    setMeta('property', 'og:image', 'https://qrendless.pro/og-image.jpg');

    // ─── Twitter Card tags (full set like ilovepdf) ───
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);
    // twitter:site removed — create @QREndless account first, then re-add: setMeta('name', 'twitter:site', '@QREndless');
    setMeta('name', 'twitter:image', 'https://qrendless.pro/og-image.jpg');

    // ─── Update canonical link — unique per tool mode ───
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // ─── hreflang — self-referencing for en (helps Google understand language) ───
    let hreflang = document.querySelector('link[rel="alternate"][hreflang="en"]');
    if (!hreflang) {
      hreflang = document.createElement('link');
      hreflang.setAttribute('rel', 'alternate');
      hreflang.setAttribute('hreflang', 'en');
      document.head.appendChild(hreflang);
    }
    hreflang.setAttribute('href', canonicalUrl);
  }, [mode, seo.title, seo.description, seo.keywords]);

  return null; // No visual output
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AppPageShell({ initialMode, initialCategory, initialType }: { initialMode?: AppMode; initialCategory?: number; initialType?: number }) {
  // ════════════════════════════════════════════════════════════════════════════
  // v16 SYNC INITIALIZATION (eliminates "2 blinks" navigation bug)
  // ────────────────────────────────────────────────────────────────────────────
  // Previously: mode was set synchronously, but category & type were set in
  // useEffect (which runs AFTER first paint). This caused the FIRST render to
  // show SingleCategoryGrid (selectedCategoryId=null) and only the SECOND
  // render (after useEffect fired) to show TypeList — a visible "blink".
  //
  // Now: ALL three (mode, category, type) are set SYNCHRONOUSLY during render,
  // BEFORE any useStore() read. The first render already uses the correct
  // state → no blink.
  //
  // We use a ref to track which (mode, category, type) we've initialized for,
  // so we only run setState when props actually change (cross-route nav).
  // ════════════════════════════════════════════════════════════════════════════
  const initSignatureRef = useRef<string>('');

  // Compute a signature so we only re-init when props actually change.
  // CRITICAL: All sync init (mode + category + type) MUST be inside this
  // signature check. If mode sync runs on EVERY render, then when the user
  // clicks the brand link → setMode('home') → AppPageShell re-renders (due
  // to useModeStore subscription) → the OLD initialMode prop is still
  // 'single' → my sync would REVERT the mode back to 'single'. This was
  // the v16 blink/revert bug. Now: sync only runs when props actually
  // change (i.e., when navigating to a new route).
  const initSignature = `${initialMode || '-'}|${initialCategory ?? '-'}|${initialType ?? '-'}`;
  if (initSignatureRef.current !== initSignature) {
    initSignatureRef.current = initSignature;

    // ── Sync mode ──
    // syncServerSnapshot: updates BOTH the frozen initial-state object (what
    // zustand v5's useSyncExternalStore getServerSnapshot reads during server
    // render + client hydration — see src/lib/auto-save.ts) AND the live
    // store state (post-hydration reactivity). Without the initial-state
    // half, the static export ignores everything set here and bakes the
    // default home view into every page (~450 KB × ~1,971 pages).
    if (initialMode) {
      syncServerSnapshot(useModeStore, { mode: initialMode });
    } else {
      // ── SSR determinism reset ──
      // Static export renders pages sequentially in the same build worker,
      // so module-level store state PERSISTS between pages. Pages without
      // initialMode are always the home view — reset everything the previous
      // page (e.g. a type page) may have left behind.
      if (useModeStore.getState().mode !== 'home') {
        syncServerSnapshot(useModeStore, { mode: 'home' });
      }
      const qr = useQRStore.getState();
      if (qr.selectedCategoryId !== null || qr.selectedTypeId !== null || qr.step !== 'choose-type' || qr.showCategoryGrid) {
        syncServerSnapshot(useQRStore, {
          selectedCategoryId: null,
          selectedTypeId: null,
          step: 'choose-type',
          showCategoryGrid: false,
        });
      }
      const bulk = useBulkStore.getState();
      if (bulk.selectedCategoryId !== null || bulk.selectedTypeId !== null || bulk.step !== 'choose-type') {
        syncServerSnapshot(useBulkStore, {
          selectedCategoryId: null,
          selectedTypeId: null,
          step: 'choose-type',
        });
      }
      const cust = useCustomizeStore.getState();
      if (cust.selectedCategoryId !== null || cust.selectedTypeId !== null || cust.step !== 'choose-type') {
        syncServerSnapshot(useCustomizeStore, {
          selectedCategoryId: null,
          selectedTypeId: null,
          step: 'choose-type',
        });
      }
    }

    // ── Sync category across all 3 stores ──
    if (initialCategory != null) {
      // QR Generator store (setSelectedCategory equivalent)
      // step is set EXPLICITLY (not left to whatever the previous page left
      // behind) — hub pages must always land on the category's type list.
      if (useQRStore.getState().selectedCategoryId !== initialCategory) {
        syncServerSnapshot(useQRStore, {
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
          showCategoryGrid: false,
          step: 'choose-type',
        });
      }
      // Bulk QR store
      if (useBulkStore.getState().selectedCategoryId !== initialCategory) {
        syncServerSnapshot(useBulkStore, {
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
          step: 'choose-type',
        });
      }
      // Customize store
      if (useCustomizeStore.getState().selectedCategoryId !== initialCategory) {
        syncServerSnapshot(useCustomizeStore, {
          selectedCategoryId: initialCategory,
          selectedTypeId: null,
          step: 'choose-type',
        });
      }
    } else if (initialMode === 'single' || initialMode === 'bulk' || initialMode === 'customize') {
      // Tool root URL (e.g., /qr-generator/) — show category grid for that tool
      if (initialMode === 'single') {
        const qr = useQRStore.getState();
        if (qr.selectedCategoryId !== null || qr.step !== 'choose-type' || !qr.showCategoryGrid) {
          syncServerSnapshot(useQRStore, {
            selectedCategoryId: null,
            selectedTypeId: null,
            step: 'choose-type',
            showCategoryGrid: true,
          });
        }
      } else if (initialMode === 'bulk') {
        const bulk = useBulkStore.getState();
        if (bulk.selectedCategoryId !== null || bulk.selectedTypeId !== null || bulk.step !== 'choose-type') {
          syncServerSnapshot(useBulkStore, {
            selectedCategoryId: null,
            selectedTypeId: null,
            step: 'choose-type',
          });
        }
      } else if (initialMode === 'customize') {
        const cust = useCustomizeStore.getState();
        if (cust.selectedCategoryId !== null || cust.selectedTypeId !== null || cust.step !== 'choose-type') {
          syncServerSnapshot(useCustomizeStore, {
            selectedCategoryId: null,
            selectedTypeId: null,
            step: 'choose-type',
          });
        }
      }
    }

    // ── Sync type across all 3 stores ──
    if (initialType != null) {
      // QR Generator store (setSelectedType + step='enter-data')
      if (useQRStore.getState().selectedTypeId !== initialType) {
        syncServerSnapshot(useQRStore, {
          selectedTypeId: initialType,
          step: 'enter-data',
          showCategoryGrid: false,
        });
      }
      // Bulk QR store
      if (useBulkStore.getState().selectedTypeId !== initialType) {
        syncServerSnapshot(useBulkStore, {
          selectedTypeId: initialType,
          step: 'bulk-data',
        });
      }
      // Customize store
      if (useCustomizeStore.getState().selectedTypeId !== initialType) {
        syncServerSnapshot(useCustomizeStore, {
          selectedTypeId: initialType,
          step: 'customize-data',
        });
      }
    }
  }

  // ── Auto-redirect to Customize mode when a share link is detected ──
  // Two formats:
  //   ?s=<id>        — server-side short link (D1), fetched by useShareLinkRestore
  //   #design=<lz>   — inline compressed design, decompressed by useShareLinkRestore
  // Both are handled inside CustomizeQRApp, so we must switch to customize mode
  // first or the hook never runs and the link just loads the home page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hasServerLink = new URLSearchParams(window.location.search).has('s');
    const hasInlineLink = (window.location.hash || '').includes('design=');
    if (hasServerLink || hasInlineLink) {
      const currentMode = useModeStore.getState().mode;
      if (currentMode !== 'customize') {
        useModeStore.setState({ mode: 'customize' });
      }
    }
  }, []);

  // ── Scroll position save/restore on route change ──
  // Saves scrollTop of the inner scroll container before forward navigation,
  // restores on browser back/forward (popstate).
  const mode = useModeStore((s) => s.mode);
  const currentPath = MODE_PATH[mode] || '/';
  const [pendingScrollRestore, setPendingScrollRestore] = useState(false);

  // Sync mode store with browser URL when user presses back/forward.
  // Without this, the URL would change but the displayed tool wouldn't.
  // IMPORTANT: We save scroll position BEFORE calling setState,
  // because Zustand's useSyncExternalStore can trigger a synchronous
  // re-render that unmounts the scroll container before later handlers run.
  useEffect(() => {
    function onPopState() {
      const pathname = window.location.pathname;

      // v7: Handle category-level URLs (e.g., /qr-generator/communication/)
      // When user navigates back/forward, sync the URL with Zustand state
      if (pathname.startsWith('/qr-generator/') && pathname !== '/qr-generator/') {
        // QR Generator category page — extract slug from URL
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 3) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useQRStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'single' });
            return;
          }
        }
      }
      if (pathname.startsWith('/bulk-qr/') && pathname !== '/bulk-qr/') {
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useBulkStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'bulk' });
            return;
          }
        }
      }
      if (pathname.startsWith('/qr-customize/') && pathname !== '/qr-customize/') {
        const parts = pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          const slug = parts[1];
          const cat = getCategorySeoBySlug(slug);
          if (cat) {
            useCustomizeStore.getState().setSelectedCategory(cat.categoryId);
            useModeStore.setState({ mode: 'customize' });
            return;
          }
        }
      }

      // Tool root URLs — clear category selection (back to category grid)
      if (pathname === '/qr-generator/') {
        useQRStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'single' });
        return;
      }
      if (pathname === '/bulk-qr/') {
        useBulkStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'bulk' });
        return;
      }
      if (pathname === '/qr-customize/') {
        useCustomizeStore.getState().setSelectedCategory(null);
        useModeStore.setState({ mode: 'customize' });
        return;
      }

      // Cross-tool navigation (e.g., going to home)
      const modeFromUrl = PATH_TO_MODE[pathname] || 'home';
      const currentMode = useModeStore.getState().mode;
      if (currentMode !== modeFromUrl) {
        const currentPathNow = MODE_PATH[currentMode] || '/';
        saveScrollPosition(currentPathNow);
        useModeStore.setState({ mode: modeFromUrl });
        setPendingScrollRestore(true);
      }
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Clear the pending restore flag after it's been consumed
  useEffect(() => {
    if (pendingScrollRestore) {
      // The flag will be consumed by useScrollRestoration on this render
      requestAnimationFrame(() => setPendingScrollRestore(false));
    }
  }, [pendingScrollRestore]);

  useScrollRestoration(currentPath, pendingScrollRestore);

  return (
    <TooltipProvider delayDuration={300}>
        <div className="h-dvh overflow-hidden flex flex-col bg-background text-foreground" data-scroll-root>
          <DynamicSEO />
          <AppHeaderMemo />
          {/* id="qre-main" — target of the layout's skip-to-content link
              (SAGE a11y fix). tabIndex={-1} lets the skip link move real
              keyboard focus here — the standard WCAG bypass-blocks pattern.
              AppPageShell hosts the single <main> landmark for the whole app. */}
          <main id="qre-main" tabIndex={-1} className="flex-1 min-h-0 flex flex-col outline-none">
            <ToolContentRouter />
          </main>
          {/* Global persistence drawers (My Designs / History) — always mounted
              so any page can open them via window CustomEvents. */}
          <GlobalPersistenceUI />
          {/* AdSense: Auto Ads (dashboard-driven) via the single head loader in layout.tsx — no manual footer unit. FIX2 P0 */}
        </div>
      </TooltipProvider>
  );
}
