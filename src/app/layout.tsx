import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
// headers() removed — not available in static export mode.
// Security headers are set via Cloudflare Pages _headers file instead.
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { OfflineBanner, BrowserCompatBanner } from "@/components/shared/OfflineBanner";
import { PWAInstallBanner } from "@/components/shared/PWAInstallBanner";
import { SWUpdateNotifier } from "@/components/shared/SWUpdateNotifier";
import { CookieConsentProvider } from "@/components/shared/CookieConsentProvider";
import CookieConsentBanner from "@/components/shared/CookieConsentBanner";
import { StoragePersistenceInit } from "@/components/shared/StoragePersistenceProvider";
import { initPWAAnalytics } from "@/lib/pwa-analytics";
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
  title: "Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro",
  // ─── Description: 155 chars, action-oriented, lists top tools, CTA (ilovepdf pattern) ───
  description:
    "Generate, scan, decode, enhance & bulk-create QR codes free. 1,469+ types, WiFi vCard UPI, 7 export formats. No sign-up, no watermarks, 100% browser-based.",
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
    "QREndlessPro",
    "qrendless",
  ],
  authors: [{ name: "QREndlessPro", url: "https://qrendless.pro" }],
  creator: "QREndlessPro",
  publisher: "QREndlessPro",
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
    title: "Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro",
    description:
      "Generate, scan, decode & customize QR codes free. 1,469+ types, WiFi vCard UPI, 7 export formats. No sign-up, no watermarks, 100% browser-based.",
    url: "https://qrendless.pro/",
    siteName: "QREndlessPro",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free QR Code Generator, Scanner & Bulk Tools — QREndlessPro",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro",
    description:
      "Generate, scan, decode & customize QR codes free. 1,469+ types, WiFi vCard UPI, 7 export formats. No sign-up, no watermarks, 100% browser-based.",
    images: ["/og-image.png"],
    site: "@QREndlessPro",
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
        <meta name="application-name" content="QREndlessPro" />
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
        <meta name="google-site-verification" content="PENDING_VERIFICATION_FROM_SEARCH_CONSOLE" />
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
        <link rel="manifest" href="/manifest.json" />
        {/* ─── GA4 Consent Default (GDPR Consent Mode v2) ───
            MUST be the FIRST Google tag on the page — sets default consent
            to 'denied' before any Google scripts load. This ensures no
            analytics data is collected until the user explicitly consents.

            This is a plain <script> in <head> (not next/script) to guarantee
            it executes synchronously BEFORE any async/defer Google scripts.
            It runs on EVERY page load, regardless of cookie consent status.

            Production optimizations (matching Vercel/Spotify/Notion pattern):
            • url_passthrough: true — passes UTM/gclid params to GA4 even
              before consent, enabling proper ad click attribution
            • cookie_flags: 'SameSite=None;Secure' — ensures GA cookies
              work correctly across all environments (cross-origin embeds, etc.)

            When GoogleAnalytics component loads gtag.js (after consent is
            given), it calls gtag('consent', 'update', { analytics_storage: 'granted' })
            to enable tracking. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'analytics_storage': 'denied',
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'wait_for_update': 500,
                'url_passthrough': true,
                'cookie_flags': 'SameSite=None;Secure'
              });
            `,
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
              name: "QREndlessPro",
              alternateName: "Free QR Code Generator & Toolkit",
              url: "https://qrendless.pro",
              description: "Free QR code generator, scanner, decoder, enhancer, customizer & bulk toolkit. 1,469+ QR types, 7 export formats. No sign-up, no watermarks, 100% browser-based.",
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
        {/* Cloudflare Web Analytics — NO manual script needed.
            Cloudflare Pages auto-injects beacon.min.js at the CDN edge when
            Web Analytics is enabled in the dashboard:
              Cloudflare Dashboard → Analytics & Logs → Web Analytics → Add site
            The CSP in _headers already allows:
              script-src  → static.cloudflareinsights.com (beacon.min.js)
              connect-src → cloudflareinsights.com + *.cloudflareinsights.com (metrics POST)
              connect-src → 'self' (/cdn-cgi/rum POST on own domain)
            If you ever need manual injection (e.g. non-Pages hosting), add:
              NEXT_PUBLIC_CF_BEACON_TOKEN env var → then uncomment the script below.
        */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "QREndlessPro Bulk QR Generator",
              description:
                "Generate 5,000+ QR codes instantly. Free Bulk QR Generator with Print-Ready Grid PDFs, Custom Text Labels, UTM Sequencer, and CSV Import. 100% Private & No Watermarks.",
              url: "https://qrendless.pro",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
              },
              featureList: [
                "Bulk QR code generation",
                "Print-Ready Grid PDFs (3x3, 4x4, 5x5)",
                "Custom Text Labels under QR codes",
                "URL / UTM Sequencer",
                "Smart CSV Import with auto-mapping",
                "Power Paste from spreadsheets",
                "Enterprise Error Reports",
                "Repeat xN for identical QRs",
                "Sequential Numbering (BADGE-001, BADGE-002...)",
                "Smart ZIP naming with date and count",
                "Mixed Mode: different QR types per row",
                "1469+ QR code types across 38 categories",
                "PNG, SVG, PDF, EPS formats",
                "Custom colors and error correction",
                "Logo embedding with auto Level H",
                "UPI payment QR codes in bulk",
                "Bulk WiFi QR codes for hotels",
                "Bulk vCard QR codes for teams",
                "No signup required",
                "100% browser-based",
                "Free forever",
                "No watermarks",
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "QREndlessPro QR Generator",
              description:
                "Free QR code generator with 1469+ types. Create URL, WiFi, UPI, vCard QR codes instantly.",
              url: "https://qrendless.pro",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
              },
              featureList: [
                "1469+ QR code types",
                "PNG, SVG, PDF, EPS formats",
                "No signup required",
                "100% browser-based",
                "Free forever",
                "WiFi QR codes",
                "UPI QR codes",
                "vCard QR codes",
                "Bulk QR generation",
                "QR code scanner",
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "QREndlessPro QR Code Enhancer",
              description:
                "Free online QR code enhancer. Fix blurry QR codes, upscale to 4K/8K resolution, increase error correction. Works 100% in browser.",
              url: "https://qrendless.pro",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              featureList: [
                "Fix blurry QR codes",
                "4K and 8K QR upscaling",
                "QR code repair online",
                "High error correction QR",
                "Super fast scan optimization",
                "Low light QR enhancement",
                "Print-ready QR code export",
                "100% browser-based and secure",
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "QREndlessPro QR Code Decoder",
              description:
                "Free online QR code decoder and barcode to code converter. Upload any barcode or QR code image and convert decoded content to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw. Deep vCard, WiFi, and URL parsing. 14 barcode format support. 100% browser-based.",
              url: "https://qrendless.pro",
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              datePublished: "2024-06-01",
              dateModified: new Date().toISOString().split("T")[0],
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              featureList: [
                "Decode QR code from image",
                "Convert QR code to JSON",
                "Convert QR code to Python",
                "Convert QR code to JavaScript",
                "Convert QR code to SVG",
                "Convert QR code to HTML",
                "Convert QR code to CSS",
                "Convert QR code to Markdown",
                "Convert QR code to Base64",
                "Deep vCard QR parsing",
                "Deep WiFi QR parsing",
                "Deep URL QR parsing",
                "14 barcode format support",
                "WASM-powered ZXing decoding",
                "XSS protection with sanitizeHref",
                "escapeHtml prevents script injection",
                "escapeForCode ensures valid Python/JS syntax",
                "ECC fallback M to L level",
                "100% browser-based decoding",
                "Free forever no sign-up",
              ],
            }),
          }}
        />
        {/* Organization schema — Google Knowledge Panel eligibility (enhanced like smallpdf) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "QREndlessPro",
              alternateName: "QREndless",
              url: "https://qrendless.pro",
              logo: "https://qrendless.pro/icon-512.png",
              description:
                "Free QR code generator, scanner, decoder, enhancer, customizer & bulk toolkit. 1,469+ QR types, 6 tools, 7 export formats. 100% browser-based, no sign-up, no watermarks.",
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
              ],
            }),
          }}
        />
        {/* FAQPage schema — Google Rich Snippets (7 FAQs for max snippet coverage) */}
        {/* ilovepdf & smallpdf both heavily invest in FAQ snippets for CTR */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "What is a QR code?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "A QR code (Quick Response code) is a two-dimensional barcode that stores data — URLs, text, WiFi credentials, contact info (vCard), payment details (UPI), and more. When scanned with a smartphone camera or QR reader app, it instantly opens the encoded information. QREndlessPro supports 1,469+ QR code types across 38 categories.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Is QREndlessPro free?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes, QREndlessPro is 100% free forever. There are no sign-ups, no subscriptions, no watermarks, and no hidden fees. All 6 tools (Generator, Bulk Generator, Customizer, Scanner, Enhancer, and Decoder) work entirely in your browser — your data never leaves your device.",
                  },
                },
                {
                  "@type": "Question",
                  name: "What formats does QREndlessPro support?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "QREndlessPro supports 7 export formats: PNG, SVG, PDF, EPS, JPEG, WebP, and Base64. QR codes can be generated in any size from 100px to 4096px, with custom colors, logos, and error correction levels (L, M, Q, H). Bulk QR codes can be exported as print-ready Grid PDFs or ZIP archives.",
                  },
                },
                {
                  "@type": "Question",
                  name: "How do I create a QR code for WiFi?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Select 'WiFi' as the QR type in QREndlessPro, enter your network name (SSID), password, and encryption type (WPA/WEP). Click Generate — your WiFi QR code is ready instantly. Guests can scan it to connect without typing the password. You can also bulk-generate WiFi QR codes for hotels, offices, or events.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Can I add my logo to a QR code?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes! QREndlessPro's Customizer tool lets you embed a logo in the center of your QR code. It automatically upgrades error correction to Level H so the QR code remains scannable even with 30% of the code covered. You can also add custom colors, gradients, dot styles, and branded frames.",
                  },
                },
                {
                  "@type": "Question",
                  name: "How do I scan a QR code from an image?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Use QREndlessPro's Scanner tool — either drag & drop an image file or use your device camera. It reads QR codes and 13+ barcode formats (EAN-13, Code 128, UPC-A, Data Matrix, Aztec, PDF417, etc.). Bulk scanning is supported — upload multiple images and export results as CSV.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Is my data safe? Does QREndlessPro collect my information?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "QREndlessPro is 100% browser-based — all QR code generation, scanning, and decoding happens on your device. Your data is never uploaded to any server. There are no accounts, no tracking, no data collection. The tool even works offline after the first load as a PWA (Progressive Web App).",
                  },
                },
              ],
            }),
          }}
        />
        {/* ─── HowTo schema — Rich snippet with step-by-step instructions ─── */}
        {/* HowTo snippets get special visual treatment in Google SERPs */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "HowTo",
              name: "How to Create a Free QR Code",
              description: "Generate a free QR code for any URL, WiFi, vCard, UPI payment, email, or text in seconds using QREndlessPro.",
              totalTime: "PT30S",
              step: [
                {
                  "@type": "HowToStep",
                  position: 1,
                  name: "Choose QR Type",
                  text: "Select the type of QR code you need — URL, WiFi, vCard, UPI, Email, SMS, Phone, Geo, or plain text.",
                },
                {
                  "@type": "HowToStep",
                  position: 2,
                  name: "Enter Your Data",
                  text: "Type or paste the content for your QR code. For WiFi, enter SSID and password. For vCard, enter contact details.",
                },
                {
                  "@type": "HowToStep",
                  position: 3,
                  name: "Customize Appearance",
                  text: "Optionally change colors, add a logo, adjust error correction, or choose a dot style and frame.",
                },
                {
                  "@type": "HowToStep",
                  position: 4,
                  name: "Download QR Code",
                  text: "Click Download to save your QR code as PNG, SVG, PDF, or EPS. No sign-up required, no watermarks added.",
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
              name: "Free QR Code Generator online platform by QREndlessPro",
              description: "Free QR Code Generator online platform by QREndlessPro — create QR codes for 1,469+ types including URL, WiFi, vCard, UPI payment, email, phone, SMS, geo location across 38 categories, customize with brand colors, logo overlay, 61 dot styles, 46 finder patterns, 25 frame templates, scan from camera and images, decode to 9 code formats JSON Python JavaScript SVG HTML, enhance and upscale to 4K 8K, bulk generate up to 5,000 QR codes, 7 export formats PNG SVG PDF JPG WebP EPS Transparent PNG, 100% free, no sign-up, no watermark, no data collection, browser-based privacy-first tool",
              url: "https://qrendless.pro/demo-images/home-demo.png",
              contentUrl: "https://qrendless.pro/demo-images/home-demo.png",
              width: 864,
              height: 1152,
              encodingFormat: "image/png",
              representativeOfPage: true,
              creditText: "QREndlessPro",
              copyrightNotice: "QREndlessPro",
              acquireLicensePage: "https://qrendless.pro",
            }),
          }}
        />
        {/* BreadcrumbList schema — site hierarchy for search engines */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Home",
                  item: "https://qrendless.pro",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Tools",
                  item: "https://qrendless.pro",
                },
              ],
            }),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground h-dvh overflow-hidden flex flex-col`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <CookieConsentProvider>
            <StoragePersistenceInit />
            <OfflineBanner />
            <BrowserCompatBanner />
            <SWUpdateNotifier />
            <PWAAnalyticsInit />
            <GoogleAnalytics />
            {children}
            <CookieConsentBanner />
            <Toaster richColors position="bottom-right" />
            <PWAInstallBanner />
          </CookieConsentProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
