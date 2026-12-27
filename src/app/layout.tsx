import type { Metadata, Viewport } from "next";
// UI Redesign 2026 — FONTS UNTOUCHED: original Geist + Geist_Mono kept exactly
// (owner rule: fonts & colours never change; also build-safe — bundled fonts,
// no Google fetch on Cloudflare's build server).
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
// headers() removed — not available in static export mode.
// Security headers are set via Cloudflare Pages _headers file instead.
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { BrowserCompatBanner } from "@/components/shared/BrowserCompatBanner";
import { PWAInstallBanner } from "@/components/shared/PWAInstallBanner";
import { SWCustomRegister } from "@/components/shared/SWCustomRegister";
import { StoragePersistenceInit } from "@/components/shared/StoragePersistenceProvider";
import { PWAAnalyticsInit } from "@/components/shared/PWAAnalyticsInit";
import { GoogleAnalytics } from "@/components/shared/GoogleAnalytics";
import { CrashMonitor } from "@/components/crash/CrashMonitor";
import { CrashBoundary } from "@/components/crash/CrashBoundary";
import { CookieConsentProvider } from "@/components/shared/CookieConsentProvider";
import CookieConsentBanner from "@/components/shared/CookieConsentBanner";
import WaveSmoothScroll from "@/components/shared/WaveSmoothScroll";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  fallback: ["'Geist Sans Fallback'", "Arial", "sans-serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});


export const metadata: Metadata = {
  metadataBase: new URL("https://qrendless.pro"),
  // ─── Title: Brand in home only (ilovepdf/smallpdf pattern). Tool pages omit brand for max keyword space. ───
  // ─── Rule: title = og:title = twitter:title on every page (ilovepdf/smallpdf standard) ───
  title: "Free QR, Barcode, Calculator, Image & PDF Tools | QREndless",
  // ─── Description: 154 chars, action-oriented, lists top tools, CTA (ilovepdf pattern) ───
  description:
    "260+ free browser-based tools: QR & barcode suite, 150+ calculators, 19 image tools, 20+ generators, 43 PDF tools. No sign-up, no upload, 100% private.",
  // ─── Keywords: Organized by search intent (Bing/Yahoo still use these) ───
  // Group 1: Core tool names (highest search volume)
  // Group 2: Use-case & industry keywords (long-tail)
  // Group 3: Format & technical keywords
  // Group 4: Competitor & alternative keywords
  // Group 5: Feature & trust keywords
  keywords: [
    // ── Core tool names ──
    "QR code generator",
    "free QR code generator",
    "QR code maker",
    "QR code scanner",
    "QR code reader",
    "QR code decoder",
    "QR code enhancer",
    "QR code customizer",
    "bulk QR code generator",
    "batch QR code generator",
    "multiple QR code generator",
    "barcode scanner online",
    "barcode decoder online",
    "QR code creator",
    "make QR code",
    "create QR code",
    "scan QR code",
    "read QR code",
    // ── Use-case & industry keywords ──
    "QR code for business card",
    "QR code for WiFi",
    "QR code for restaurant menu",
    "QR code for real estate",
    "QR code for marketing",
    "QR code for event ticket",
    "QR code for healthcare",
    "QR code for education",
    "QR code for retail",
    "QR code for packaging",
    "QR code for payment",
    "QR code for URL",
    "QR code for vCard",
    "QR code for UPI payment",
    "QR code for email",
    "QR code for SMS",
    "QR code for phone",
    "QR code for geo location",
    "bulk QR codes for restaurants",
    "bulk QR codes for marketing",
    "bulk QR codes for real estate",
    "bulk QR codes for hotels",
    "bulk QR codes for healthcare",
    "bulk QR codes for education",
    "bulk QR codes for retail",
    "bulk WiFi QR codes",
    "bulk UPI QR codes",
    "bulk vCard QR codes",
    // ── Format & technical keywords ──
    "QR code to JSON",
    "QR code to Python",
    "QR code to JavaScript",
    "QR code to SVG",
    "QR code to HTML",
    "QR code to CSS",
    "QR code to Markdown",
    "QR code to Base64",
    "QR code grid PDF",
    "QR code sticker printer",
    "print QR codes with labels",
    "QR code PNG download",
    "QR code PDF download",
    "QR code SVG download",
    "decode QR code from image",
    "decode Data Matrix online",
    "decode Aztec code online",
    "decode PDF417 online",
    "EAN-13 barcode decoder",
    "Code 128 barcode decoder",
    "Code 39 barcode decoder",
    "UPC-A barcode decoder",
    "barcode to code converter",
    "vCard QR code parser",
    "WiFi QR code password extractor",
    "URL parser from QR code",
    "utm QR generator",
    "csv QR code generator",
    "QR code sequencer",
    // ── Feature & trust keywords ──
    "free QR code no watermark",
    "QR code no sign up",
    "QR code no watermark",
    "QR code browser-based",
    "QR code privacy",
    "QR code no data collection",
    "QR code WASM",
    "QR code error correction",
    "fix blurry QR code",
    "upscale QR code",
    "QR code with logo",
    "QR code with colors",
    "QR code with gradient",
    "QR code with frame",
    "branded QR code",
    "custom QR code design",
    "QR code security checker",
    "QREndless",
    "qrendless",
  ],
  authors: [{ name: "QREndless", url: "https://qrendless.pro" }],
  creator: "QREndless",
  publisher: "QREndless",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      // P4: exactly ONE apple-touch-icon — the 180×180 PNG. The SVG entry was
      // removed (SVG apple-touch-icons are ignored/mishandled by iOS and were
      // flagged by the SEO audit). Renders a single <link rel="apple-touch-icon">.
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  alternates: {
    canonical: "https://qrendless.pro/",
    languages: {
      "en": "https://qrendless.pro/",
      "x-default": "https://qrendless.pro/",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Free QR, Barcode, Calculator, Image & PDF Tools | QREndless",
    description:
      "260+ free browser-based tools: QR & barcode suite, 150+ calculators, 19 image tools, 20+ generators, 43 PDF tools. No sign-up, no upload, 100% private.",
    url: "https://qrendless.pro/",
    siteName: "QREndless — Free Online Tools",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Free 70+ Tools — QR, Barcode, Calculator, Image & PDF | QREndless",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QR, Barcode, Calculator, Image & PDF Tools | QREndless",
    description:
      "260+ free browser-based tools: QR & barcode suite, 150+ calculators, 19 image tools, 20+ generators, 43 PDF tools. No sign-up, no upload, 100% private.",
    images: ["/og-image.jpg"],
    // ─── twitter:site removed — create @QREndless account first, then re-add as: site: "@QREndless" ───
  },
  // ─── Category for app directories (Bing/Google Discover) ───
  category: "Utilities",
};

// PWA theme color — Next.js 16 requires this in the viewport export (not metadata).
// Matches the manifest theme_color so the browser address bar / splash screen
// stays consistent across install + standalone display modes.
export const viewport: Viewport = {
  themeColor: "#2224d4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Static export: no server-side nonce generation.
  // CSP headers are set via Cloudflare Pages _headers file.
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Explicit favicon + PWA icon link tags for maximum browser compatibility */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        {/* P4: manual <link rel="apple-touch-icon"> REMOVED — metadata.icons.apple
            above already renders exactly one; the duplicate link was flagged
            by the SEO audit. */}
        {/* Sitemap reference — helps Google/Bing discover all 1673+ URLs including
            the 104 /barcode-generator/<slug>/ type pages and 104 /barcode/<slug>/ SEO landing pages */}
        <link rel="sitemap" type="application/xml" title="QREndless Sitemap" href="/sitemap.xml" />
        <meta name="application-name" content="QREndless" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        {/* apple-mobile-web-app-title removed from layout — set per-page in metadata (smallpdf pattern) */}
        <meta name="mobile-web-app-capable" content="yes" />
        {/* Dublin Core removed — ilovepdf/smallpdf don't use them. Bing uses og: tags now. */}
        {/* Classification meta — helps Bing categorize the site */}
        <meta name="classification" content="Utilities, Productivity, Developer Tools" />
        <meta name="subject" content="QR Code Generator, Barcode Scanner, QR Code Decoder" />
        {/* Geo meta — helps local search ranking */}
        <meta name="geo.region" content="GLOBAL" />
        <meta name="geo.placename" content="Online" />
        {/* Rating claim — shown in some search snippets (Bing) */}
        <meta name="rating" content="General" />
        {/* ─── Google Search Console Verification ─── */}
        {/* STEP: Go to https://search.google.com/search-console → Add property → qrendless.pro
            → Choose HTML tag method → Copy the content value → Replace below */}
        {/* After verifying, you can remove this comment and the meta stays forever */}
        <meta name="google-site-verification" content="ZUq_BJuUt6HrWq3js1FkB3EDpt1E2ReIw0aHhvlcn_8" />

        {/* ─── Bing Webmaster Tools Verification ─── */}
        {/* To verify: Go to https://www.bing.com/webmasters → Add site →
            Choose Meta Tag method → Copy the content value → Replace below */}
        {/* <meta name="msvalidate.01" content="YOUR_BING_VERIFICATION_CODE" /> */}

        {/* ─── Yandex Webmaster Verification ─── */}
        {/* To verify: Go to https://webmaster.yandex.com → Add site →
            Choose Meta Tag method → Copy the content value → Replace below */}
        {/* <meta name="yandex-verification" content="YOUR_YANDEX_CODE" /> */}

        {/* ─── OG Image (explicit — ensures social media previews work) ─── */}
        {/* Next.js metadata should generate this, but static export sometimes
            omits it. Adding explicitly as a fallback. */}
        <meta property="og:site_name" content="QREndless — Free Online Tools" />
        <meta property="og:image" content="https://qrendless.pro/og-image.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Free 70+ Tools — QR, Barcode, Calculator, Image & PDF | QREndless" />
        <meta name="twitter:image" content="https://qrendless.pro/og-image.jpg" />
        <meta name="twitter:image:alt" content="Free 70+ Tools — QR, Barcode, Calculator, Image & PDF | QREndless" />
        {/* CSP nonce — exposed via meta tag so client components (ThemeProvider)
            can read it and pass it to their inline <script> tags. The nonce is
            unique per request and validated by the CSP header, so exposing it
            in a meta tag is safe — it's already in the HTML source. */}
        {/* CSP nonce removed — static export doesn't support per-request nonces.
            CSP is set via Cloudflare Pages _headers file instead. */}
        {/* Google Fonts for the Customize QR "Text Logo" feature are now
            lazy-loaded on demand via loadCustomizeFonts() in lazy-fonts.ts.
            This saves ~50 HTTP requests on initial page load. The preconnect
            hints are kept so the browser can establish the connection early. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Preconnect to analytics origins — saves DNS+TLS round-trip when GA4/GTM loads after consent */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="preconnect" href="https://static.cloudflareinsights.com" />
        {/* P4: manual <link rel="manifest"> REMOVED — metadata.manifest above
            already renders exactly one; the duplicate link was flagged by the
            SEO audit. */}
        {/* ─── GA4 Consent Default (GDPR Consent Mode v2) ───
            MUST be the FIRST Google tag on the page — sets default consent
            to 'denied' before any Google scripts load. This ensures no
            analytics data is collected until the user explicitly consents.

            EXTERNAL SCRIPT (not inline) — allows CSP script-src WITHOUT
            'unsafe-inline', which is a major XSS defense improvement.
            The script is covered by 'self' in the CSP script-src directive.

            Loaded synchronously (no async/defer) to guarantee it executes
            BEFORE any async/defer Google scripts. It runs on EVERY page
            load, regardless of cookie consent status.

            Production optimizations (matching Vercel/Spotify/Notion pattern):
            • url_passthrough: true — passes UTM/gclid params to GA4 even
              before consent, enabling proper ad click attribution
            • cookie_flags: 'SameSite=None;Secure' — ensures GA cookies
              work correctly across all environments (cross-origin embeds, etc.)

            When GoogleAnalytics component loads gtag.js (after consent is
            given), it calls gtag('consent', 'update', { analytics_storage: 'granted' })
            to enable tracking. */}
        {/* GA consent default MUST execute synchronously BEFORE any Google scripts.
            This is the Google-recommended pattern (https://developers.google.com/tag-platform/security/guides/consent). */}
        {/* v50 PERF: consent default is now INLINE (was external /js/ga-consent-default.js).
            The external file was RENDER-BLOCKING (synchronous <script src> in <head> —
            Lighthouse wasted ~500ms on throttled mobile) and was flagged by the
            unminified-javascript audit. The inline version:
              • runs at the exact same point in the parse order (BEFORE every Google
                script — async gtag/AdSense can never jump ahead of it), so consent
                ordering semantics are byte-identical;
              • costs zero network requests (the old file cost one blocking fetch);
              • is allowed by CSP script-src 'unsafe-inline' (already required by
                Next.js App Router inline flight scripts).
            The public/js/ga-consent-default.js file stays on disk so any long-cached
            HTML copies that reference it keep working.

            v51 GEO FALLBACK (GA4 data-loss fix): the Cloudflare Pages edge
            middleware that sets the qrendless-country cookie is BYPASSED whenever
            the HTML is served from the CDN cache (cf-cache-status: HIT/
            REVALIDATED) — which is nearly every page load. Without the cookie,
            the sync geo auto-grant could never fire and EVERY non-EU pageview
            was sent as gcs=G100 (analytics_storage=denied) — GA4 standard
            reports dropped ~all traffic. Fix: when the cookie is missing, this
            script fetches the same-origin /cdn-cgi/trace endpoint (served by
            Cloudflare's edge, never cached, zero Functions quota) to read
            loc=XX, writes the cookie client-side (same 30-day spec as the
            middleware) and applies the same geo auto-grant rules (non-EU only,
            GPC respected, legacy stored choices never overridden). EU visitors
            stay denied — Google's certified CMP owns their consent. The script
            also dispatches a 'qre-geo-settled' event + sets
            window.__qreGeoSettled so GoogleAnalytics can hold the first
            page_view until the geo decision is final (no more denied first
            hits for non-EU visitors). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};var GDPR_COUNTRIES={AT:1,BE:1,BG:1,HR:1,CY:1,CZ:1,DK:1,EE:1,FI:1,FR:1,DE:1,GR:1,HU:1,IE:1,IT:1,LV:1,LT:1,LU:1,MT:1,NL:1,PL:1,PT:1,RO:1,SK:1,SI:1,ES:1,SE:1,IS:1,LI:1,NO:1,GB:1,CH:1};gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500,url_passthrough:true,ads_data_redaction:true,cookie_flags:'SameSite=None;Secure'});var gpcActive=false;try{if(navigator.globalPrivacyControl===true)gpcActive=true}catch(e){}var visitorCountry='';try{var m=document.cookie.match(/qrendless-country=([A-Z]{2})/);if(m)visitorCountry=m[1]}catch(e){}if(!gpcActive&&visitorCountry&&visitorCountry!=='XX'&&visitorCountry!=='T1'&&!GDPR_COUNTRIES[visitorCountry]){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'})}try{var stored=localStorage.getItem('qrendless-cookie-consent');if(stored){var p=JSON.parse(stored);if(p&&typeof p==='object'){if(p.analytics===true){gtag('consent','update',{analytics_storage:'granted'})}else if(p.analytics===false){gtag('consent','update',{analytics_storage:'denied'})}if(p.advertising===true){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'})}else if(p.advertising===false){gtag('consent','update',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})}}}}catch(e){}function __qreGeoDone(){if(!window.__qreGeoSettled){window.__qreGeoSettled=true;try{window.dispatchEvent(new Event('qre-geo-settled'))}catch(e){}}}if(visitorCountry){__qreGeoDone()}else{try{fetch('/cdn-cgi/trace').then(function(r){return r.text()}).then(function(t){try{var m2=t.match(/loc=([A-Z]{2})/);var c2=m2?m2[1]:'';if(c2&&c2!=='XX'&&c2!=='T1'){document.cookie='qrendless-country='+c2+'; Path=/; Max-Age=2592000; SameSite=Lax; Secure';var p2=null;try{var l2=localStorage.getItem('qrendless-cookie-consent');p2=l2?JSON.parse(l2):null}catch(e2){}if(!gpcActive&&!GDPR_COUNTRIES[c2]){var up={};if(!p2||p2.analytics!==false){up.analytics_storage='granted'}if(!p2||p2.advertising!==false){up.ad_storage='granted';up.ad_user_data='granted';up.ad_personalization='granted'}if(Object.keys(up).length){gtag('consent','update',up)}}}}catch(e3){}__qreGeoDone()}).catch(function(){__qreGeoDone()})}catch(e4){__qreGeoDone()}}})();`,
          }}
        />
        {/* ─── Google AdSense loader (site ownership verification) ───
            Publisher ID: ca-pub-2238618379690676 (QREndless AdSense account).
            This loader tag is what AdSense's site verifier crawls for — it must
            exist in the raw HTML of every page (static, NOT consent-gated),
            which is why it lives in the layout <head> (id="adsense-loader" —
            the ONLY ad loader on any page; FIX2 removed the dormant
            second-loader component). GDPR is respected via Consent Mode v2 +
            the Google CMP (fundingchoicesmessages) for EEA/UK.
            CSP: pagead2.googlesyndication.com is already allow-listed in
            script-src/img-src/connect-src/frame-src of the Cloudflare _headers.

            v52 HYDRATION-SAFETY FIX (critical): the plain <script async src>
            tag made the AdSense loader execute DURING React hydration. The
            loader immediately injects a second script (pagead/managed/js/
            adsense/…/show_ads…) at the top of <head>, shifting every sibling
            one position. React's hydration walk then hit attribute mismatches
            and ABORTED for the entire app ("This won't be patched up") — every
            button, tab and file-upload on every tool page stayed dead static
            HTML (server DOM without React fibers). It was a race: fast devices
            sometimes won (page worked), slow devices / cold caches lost (page
            silently dead — "sometimes shows, sometimes doesn't").

            Fix: keep the loader tag in the raw HTML (the inline bootstrap
            contains the full adsbygoogle.js?client=ca-pub-… URL string, so
            source-based site verification still matches), but actually fetch
            the loader only AFTER the load event + idle — i.e. strictly after
            React hydration finished. Injections then land post-hydration and
            are invisible to React. Consent ordering is preserved (the consent
            default script above still runs first; the real gtag/adsbygoogle
            requests now happen later, which is GDPR-safer, not worse). */}
        <script
          id="adsense-loader"
          dangerouslySetInnerHTML={{
            __html: `(function(){var PUB='ca-pub-2238618379690676';var SRC='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+PUB;function go(){if(window.__qreAdsenseLoaded)return;window.__qreAdsenseLoaded=true;var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src=SRC;document.head.appendChild(s);}function schedule(){if('requestIdleCallback' in window){requestIdleCallback(go,{timeout:4000})}else{setTimeout(go,0)}}if(document.readyState==='complete'){schedule()}else{window.addEventListener('load',function(){schedule()},{once:true})}})();`,
          }}
        />
        {/* ─── WebSite JSON-LD + SearchAction — Google Sitelinks Searchbox ─── */}
        {/* This is THE #1 missing schema ilovepdf and smallpdf both have. */}
        {/* It enables the search box in Google sitelinks, massively improving CTR. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "QREndless",
              alternateName: "Free QR Code Generator & Toolkit",
              url: "https://qrendless.pro",
              description: "260+ free browser-based tools: QR & barcode suite, 150+ calculators, 19 image tools, 20+ generators, 43 PDF tools. No sign-up, no watermarks, 100% browser-based.",
              inLanguage: "en",
              isAccessibleForFree: true,
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: "https://qrendless.pro/?q={search_term_string}",
                },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        {/* ─── Per-tool schemas REMOVED from layout — they now live in each landing page ─── */}
        {/* Each tool page renders its own SoftwareApplication/WebApplication schema ─── */}
        {/* with the correct url pointing to its own route (e.g. /qr-generator/) ─── */}
        {/* This prevents Google from collapsing all tools into one result ─── */}

        {/* Organization schema — Google Knowledge Panel eligibility (enhanced like smallpdf) */}
        {/* SAGE AEO/GEO audit: enriched with publishingPrinciples + full ContactPoint.
            address/telephone intentionally omitted — no public postal address exists;
            fabricating one would be a false claim. sameAs stays empty until real
            social profiles exist (empty array is honest; fake profiles are a
            Google structured-data violation). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "QREndless",
              url: "https://qrendless.pro",
              logo: {
                "@type": "ImageObject",
                url: "https://qrendless.pro/icon-512.png",
                width: 512,
                height: 512,
              },
              description:
                "Free QR, barcode, calculator, image & PDF tools. 260+ browser-based tools, no sign-up, no watermarks, 100% private.",
              publishingPrinciples: "https://qrendless.pro/about/",
              // sameAs empty — no social media accounts yet. When you create them, add URLs here:
              // sameAs: ["https://twitter.com/QREndless", "https://www.youtube.com/@QREndless", ...]
              sameAs: [],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                url: "https://qrendless.pro/contact/",
                availableLanguage: ["English"],
                areaServed: "Worldwide",
              },
              // Awards/trust signals (like smallpdf's awards field)
              knowsAbout: [
                "QR Code Generation",
                "Barcode Scanning",
                "QR Code Customization",
                "Bulk QR Code Production",
                "QR Code Decoding",
                "QR Code Enhancement",
                "Online Calculators",
                "Image Editing",
                "Image Resizing",
                "Image Cropping",
                "PDF Tools",
                "Password Generation",
                "Unit Conversion",
                "Developer Tools",
              ],
            }),
          }}
        />
        {/* ─── HowTo schema — Rich snippet with step-by-step instructions ─── */}
        {/* SEO FIX: Made GENERIC so it matches ALL tool pages, not just QR */}
        {/* SAGE AEO/GEO audit: added image + estimatedCost (required/recommended
            HowTo properties — Google's HowTo rich-result validator flags their
            absence). estimatedCost is genuinely 0 — every tool is free. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "HowTo",
              name: "How to Use Free Online Tools",
              description: "Use any of QREndless's 260+ free online tools in seconds — QR codes, barcodes, calculators, image tools, PDF tools, and more.",
              image: {
                "@type": "ImageObject",
                url: "https://qrendless.pro/demo-images/home-demo.png",
                width: 864,
                height: 1152,
              },
              estimatedCost: {
                "@type": "MonetaryAmount",
                currency: "USD",
                value: "0",
              },
              totalTime: "PT30S",
              step: [
                {
                  "@type": "HowToStep",
                  position: 1,
                  name: "Choose a Tool",
                  text: "Select from 260+ free tools — QR generator, barcode generator, image resizer, PDF merger, calculator, password generator, and more.",
                },
                {
                  "@type": "HowToStep",
                  position: 2,
                  name: "Enter Your Data",
                  text: "Type, paste, or upload your data. All processing happens in your browser — nothing is uploaded to any server.",
                },
                {
                  "@type": "HowToStep",
                  position: 3,
                  name: "Process and Customize",
                  text: "The tool processes your input instantly. Customize colors, sizes, formats, or options as needed.",
                },
                {
                  "@type": "HowToStep",
                  position: 4,
                  name: "Download or Copy",
                  text: "Click Download to save your result as PNG, SVG, PDF, JPEG, or other formats. No sign-up required, no watermarks added.",
                },
              ],
            }),
          }}
        />
        {/* ImageObject schema — home page QR demo image for Google Image Search */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ImageObject",
              name: "Free QR Code Generator online platform by QREndless",
              description: "Free QR Code Generator online platform by QREndless — create QR codes for 1,420+ types including URL, WiFi, vCard, UPI payment, email, phone, SMS, geo location across 38 categories, customize with brand colors, logo overlay, 61 dot styles, 46 finder patterns, 25 frame templates, scan from camera and images, decode to 9 code formats JSON Python JavaScript SVG HTML, enhance and upscale to 4K, bulk generate up to 5,000 QR codes, 7 export formats PNG SVG PDF JPG WebP EPS Transparent PNG, 100% free, no sign-up, no watermark, no data collection, browser-based privacy-first tool",
              url: "https://qrendless.pro/demo-images/home-demo.png",
              contentUrl: "https://qrendless.pro/demo-images/home-demo.png",
              width: 864,
              height: 1152,
              encodingFormat: "image/png",
              representativeOfPage: true,
              creditText: "QREndless",
              copyrightNotice: "QREndless",
              acquireLicensePage: "https://qrendless.pro",
            }),
          }}
        />
        {/* SEO FIX: Removed broken global BreadcrumbList (always showed "Home > Tools"
            with both items pointing to homepage, never included current page).
            Per-page BreadcrumbList is now rendered by ToolSeoContent component with
            the correct current page name and URL. */}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {/* ─── WAVE THEME smooth scroll (Lenis, SCROLL_LOCK parity) ───
              Root-document inertia scrolling exactly like the Wave reference;
              nested scrollers (tool shells, viewers, rails) stay native.
              Zero UI, zero URL/SEO/security impact, reduced-motion safe. */}
          <WaveSmoothScroll />
          {/* Cookie consent (GDPR): owns the banner UI + consent storage.
              gtag consent is updated instantly on user choice (see Provider). */}
          <CookieConsentProvider>
          <StoragePersistenceInit />
          <BrowserCompatBanner />
          <SWCustomRegister />
          <PWAAnalyticsInit />
          <GoogleAnalytics />
          {/* ─── Crash Monitor (self-hosted, zero-UI, zero-SEO, additive-only) ──
              CrashMonitor installs the global error capture agent (client-only).
              CrashBoundary reports React render crashes + auto-retries once,
              then shows a minimal fallback. Both are try/caught internally and
              cannot affect page rendering, URLs, SEO or security headers. */}
          <CrashMonitor />
          <CrashBoundary>
            {children}
          </CrashBoundary>
          <Script src="/update-guard.js" strategy="afterInteractive" />
          {/* Clean dead "#main-content" URL fragments — owner request. The skip-link
              pattern was fully removed site-wide, but old links/bookmarks ending in
              #main-content kept the hash visible in the address bar. This swaps it to
              the clean URL (no reload, no history entry, no scroll). Exact-match only,
              so design= hashes, tool modes and every real in-page anchor are untouched.
              EXTERNALIZED (was next/script inline): runtime-injected inline scripts
              never appear in static HTML, so a build-time CSP hash scanner can never
              cover them — under a hash-only script-src this would be silently blocked.
              The external file is covered by script-src 'self'. Code is byte-identical
              (public/js/clean-dead-hash.js). */}
          <Script id="clean-dead-hash" src="/js/clean-dead-hash.js" strategy="afterInteractive" />
          {/* Kill ALL bare in-page hash URLs permanently (owner request, NO.3/NO.4):
              scrubs legacy fragments (#qre-main, #tool, #qr-code-comparison, ...)
              from the address bar (no reload, no redirect, no 404) and intercepts
              clicks on in-page anchors so fragments are never written to the URL.
              Bare-word fragments only — design=/tool-mode hashes are untouched.
              External file = covered by CSP script-src 'self'. */}
          <Script id="clean-bare-hash" src="/js/clean-bare-hash.js" strategy="afterInteractive" />
          <Toaster richColors position="bottom-right" />
          <PWAInstallBanner />
          {/* GDPR cookie banner — mobile: bottom bar; desktop: top-right card.
              Renders only for GDPR/unknown regions or until a choice is stored. */}
          <CookieConsentBanner />
          </CookieConsentProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
