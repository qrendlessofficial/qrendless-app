import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
// headers() removed — not available in static export mode.
// Security headers are set via Cloudflare Pages _headers file instead.
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { OfflineBanner, BrowserCompatBanner } from "@/components/shared/OfflineBanner";
import { PWAInstallBanner } from "@/components/shared/PWAInstallBanner";
import { SWCustomRegister } from "@/components/shared/SWCustomRegister";
import { CookieConsentProvider } from "@/components/shared/CookieConsentProvider";
import CookieConsentBanner from "@/components/shared/CookieConsentBanner";
import { StoragePersistenceInit } from "@/components/shared/StoragePersistenceProvider";
import { PWAAnalyticsInit } from "@/components/shared/PWAAnalyticsInit";
import { GoogleAnalytics } from "@/components/shared/GoogleAnalytics";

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
    "70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private.",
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
    "QR code offline",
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
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/favicon.svg" },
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
      "70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private.",
    url: "https://qrendless.pro/",
    siteName: "QREndless — Free Online Tools",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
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
      "70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no upload, 100% private.",
    images: ["/og-image.png"],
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
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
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
        <meta property="og:image" content="https://qrendless.pro/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Free 70+ Tools — QR, Barcode, Calculator, Image & PDF | QREndless" />
        <meta name="twitter:image" content="https://qrendless.pro/og-image.png" />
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
        <link rel="manifest" href="/manifest.json" />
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
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/js/ga-consent-default.js" />
        {/* ─── Google AdSense loader (site ownership verification) ───
            Publisher ID: ca-pub-2238618379690676 (QREndless AdSense account).
            This loader tag is what AdSense's site verifier crawls for — it must
            exist in the raw HTML of every page (static, NOT consent-gated),
            which is why it lives in the layout <head> as a plain async script.
            GDPR is still fully respected: the loader itself renders nothing and
            sets no ad cookies until an actual ad request happens — ad requests
            only fire from AdSenseFooter AFTER the cookie-consent decision
            (personalized for consent, data-npa="1" for EU rejections).
            CSP: pagead2.googlesyndication.com is already allow-listed in
            script-src/img-src/connect-src/frame-src of the Cloudflare _headers. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2238618379690676"
          crossOrigin="anonymous"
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
              description: "70+ free browser-based tools: QR & barcode generator, 28 calculators, 18 image tools, 15 generators, 22 PDF tools. No sign-up, no watermarks, 100% browser-based.",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "QREndless",
              url: "https://qrendless.pro",
              logo: "https://qrendless.pro/icon-512.png",
              description:
                "Free QR, barcode, calculator, image & PDF tools. 70+ browser-based tools, no sign-up, no watermarks, 100% private.",
              // sameAs empty — no social media accounts yet. When you create them, add URLs here:
              // sameAs: ["https://twitter.com/QREndless", "https://www.youtube.com/@QREndless", ...]
              sameAs: [],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                url: "https://qrendless.pro/contact/",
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
        {/* FAQPage schema — Google Rich Snippets */}
        {/* SEO FIX: Made GENERIC (not QR-specific) so schema matches page content
            on ALL tool pages (calculator, PDF, image, barcode, etc.) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "Is QREndless free to use?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes, QREndless is 100% free forever. There are no sign-ups, no subscriptions, no watermarks, and no hidden fees. All 70+ tools work entirely in your browser — your data never leaves your device.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Do I need to create an account?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "No. QREndless requires no account, no email, and no sign-up. Simply open the tool page and start using it immediately. Your data stays private on your device.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Does QREndless work offline?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes. After the first visit, QREndless can be installed as a PWA (Progressive Web App) and works offline. All tools run 100% in your browser using JavaScript, Canvas API, and Web Workers — no server processing required.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Is my data safe with QREndless?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes. All processing happens locally in your browser. Your data is never uploaded to any server, never stored, and never collected. There are no tracking cookies, no analytics on your data, and no third-party access to your information.",
                  },
                },
                {
                  "@type": "Question",
                  name: "What file formats can I export?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "QREndless supports multiple export formats including PNG, SVG, PDF, JPEG, WebP, EPS, and Base64. Each tool offers the formats most relevant to its purpose — image tools export raster and vector formats, PDF tools export merged or split PDFs, and QR/barcode tools export print-ready formats.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Can I use QREndless on mobile?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes. QREndless is fully responsive and works on all devices — desktop, tablet, and mobile. The tools are touch-friendly and optimized for small screens. You can also install it as a PWA on your phone's home screen for app-like experience.",
                  },
                },
                {
                  "@type": "Question",
                  name: "How many tools does QREndless offer?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "QREndless offers 70+ free tools across 6 categories: QR tools (generator, scanner, decoder, customizer, enhancer, bulk generator), barcode tools (100+ barcode types), calculators (basic, scientific, mortgage, BMI, and more), image tools (resizer, cropper, converter, and more), PDF tools (merger, splitter, compressor, and more), and generators (password, UUID, lorem ipsum, and more).",
                  },
                },
              ],
            }),
          }}
        />
        {/* ─── HowTo schema — Rich snippet with step-by-step instructions ─── */}
        {/* SEO FIX: Made GENERIC so it matches ALL tool pages, not just QR */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "HowTo",
              name: "How to Use Free Online Tools",
              description: "Use any of QREndless's 70+ free online tools in seconds — QR codes, barcodes, calculators, image tools, PDF tools, and more.",
              totalTime: "PT30S",
              step: [
                {
                  "@type": "HowToStep",
                  position: 1,
                  name: "Choose a Tool",
                  text: "Select from 70+ free tools — QR generator, barcode generator, image resizer, PDF merger, calculator, password generator, and more.",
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
              description: "Free QR Code Generator online platform by QREndless — create QR codes for 1,421+ types including URL, WiFi, vCard, UPI payment, email, phone, SMS, geo location across 38 categories, customize with brand colors, logo overlay, 61 dot styles, 46 finder patterns, 25 frame templates, scan from camera and images, decode to 9 code formats JSON Python JavaScript SVG HTML, enhance and upscale to 4K, bulk generate up to 5,000 QR codes, 7 export formats PNG SVG PDF JPG WebP EPS Transparent PNG, 100% free, no sign-up, no watermark, no data collection, browser-based privacy-first tool",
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
        {/* Skip-to-content link — WCAG 2.1 Level A (2.4.1 Bypass Blocks) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-none"
        >
          Skip to content
        </a>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <CookieConsentProvider>
            <StoragePersistenceInit />
            <OfflineBanner />
            <BrowserCompatBanner />
            <SWCustomRegister />
            <PWAAnalyticsInit />
            <GoogleAnalytics />
            {children}
            <Script src="/update-guard.js" strategy="afterInteractive" />
            <CookieConsentBanner />
            <Toaster richColors position="bottom-right" />
            <PWAInstallBanner />
          </CookieConsentProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
