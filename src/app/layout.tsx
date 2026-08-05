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
  title: "Free QR Code Generator, Scanner & Toolkit | QREndlessPro",
  description:
    "Free QR code generator with 1,469+ types. Create, customize, scan, enhance, and decode QR codes. 100% browser-based, no sign-up, no watermarks.",
  keywords: [
    "bulk qr code generator",
    "free bulk qr generator",
    "qr code grid pdf",
    "print qr codes with labels",
    "qr code sequencer",
    "bulk qr code download",
    "multiple qr code generator",
    "batch qr code maker",
    "utm qr generator",
    "bulk qr codes for restaurants",
    "bulk qr codes for marketing",
    "bulk qr codes for real estate",
    "bulk qr codes for healthcare",
    "bulk qr codes for education",
    "bulk qr codes for retail",
    "bulk wifi qr codes",
    "bulk upi qr codes",
    "bulk vcard qr codes",
    "qr code sticker printer",
    "csv qr code generator",
    "qr code batch generator",
    "QR code generator",
    "free QR code",
    "QR code scanner",
    "QR code enhancer",
    "QR code customization",
    "QR code decoder",
    "barcode to code converter",
    "QR code to JSON",
    "QR code to Python",
    "QR code to JavaScript",
    "QR code to SVG",
    "QR code to HTML",
    "QR code to Base64",
    "QR code to CSS",
    "QR code to Markdown",
    "QREndlessPro",
    "decode QR code from image",
    "free online QR decoder",
    "online barcode decoder",
    "vCard QR code parser",
    "WiFi QR code password extractor",
    "QR code content extractor",
    "QR code security checker",
    "decode Data Matrix online",
    "decode Aztec code online",
    "decode PDF417 online",
    "EAN-13 barcode decoder",
    "Code 128 barcode decoder",
    "Code 39 barcode decoder",
    "UPC-A barcode decoder",
    "WASM QR code decoder",
    "browser-based QR decoder",
    "offline QR code decoder",
    "mobile QR code decoder",
    "XSS safe QR decoder",
    "no signup QR decoder",
    "free barcode to code",
    "QR code to Python script",
    "QR code to JavaScript code",
    "QR code to structured data",
    "vCard decoder online free",
    "WiFi password from QR code",
    "URL parser from QR code",
  ],
  authors: [{ name: "QREndlessPro" }],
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
    canonical: "https://qrendless.pro",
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
    title: "Free QR Code Generator, Scanner & Toolkit | QREndlessPro",
    description:
      "Create QR codes for free — 1,469+ types, 6 tools, 7 export formats. Generate, customize, scan, enhance, decode, and bulk generate. 100% browser-based.",
    url: "https://qrendless.pro",
    siteName: "QREndlessPro",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free Bulk QR Code Generator — Print-Ready Grids & Labels | QREndlessPro",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free QR Code Generator & Toolkit — QREndlessPro",
    description:
      "Create QR codes for free — 1,469+ types, 30 color presets, 7 formats. 100% browser-based, no sign-up.",
    images: ["/og-image.png"],
  },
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
        <meta name="apple-mobile-web-app-title" content="QREndlessPro" />
        <meta name="mobile-web-app-capable" content="yes" />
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
        {/* Organization schema — Google Knowledge Panel eligibility */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "QREndlessPro",
              url: "https://qrendless.pro",
              logo: "https://qrendless.pro/icon-512.png",
              description:
                "Free QR code generator, scanner, and toolkit. 1,469+ QR types, 6 tools, 7 export formats. 100% browser-based, no sign-up, no watermarks.",
              sameAs: [],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                url: "https://qrendless.pro",
              },
            }),
          }}
        />
        {/* FAQPage schema — Google Rich Snippets (FAQs in search results) */}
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
