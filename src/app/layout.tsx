import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { OfflineBanner, BrowserCompatBanner } from "@/components/shared/OfflineBanner";
import { PWAInstallBanner } from "@/components/shared/PWAInstallBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://qrforge.pro"),
  title: "Free Bulk QR Code Generator — Print-Ready Grids & Labels | QRForge PRO",
  description:
    "Generate 5,000+ QR codes instantly. Free Bulk QR Generator with Print-Ready Grid PDFs (3x3, 4x4), Custom Text Labels, UTM Sequencer, and CSV Import. 100% Private & No Watermarks.",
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
    "QR code password protect",
    "encrypted QR code",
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
    "AES-256 QR code",
    "secure QR code",
    "QRForge PRO",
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
  authors: [{ name: "QRForge PRO" }],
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
    canonical: "https://qrforge.pro",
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
    title: "Free Bulk QR Code Generator — No Watermarks | QRForge PRO",
    description:
      "Generate thousands of QR codes at once. Print Grid PDFs, add labels, auto-sequence URLs. 100% Free & Browser-Based.",
    url: "https://qrforge.pro",
    siteName: "QRForge PRO",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free Bulk QR Code Generator — Print-Ready Grids & Labels | QRForge PRO",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Bulk QR Code Generator with Print Labels",
    description:
      "Generate 5,000+ QR codes instantly. Grid PDFs, Labels, CSV Import. 100% Free.",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Explicit favicon + PWA icon link tags for maximum browser compatibility */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="application-name" content="QRForge PRO" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="QRForge" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Premium font pack for the Customize QR "Text Logo" feature (35 families).
            Weights 400 + 700 loaded for each. document.fonts.load() in
            buildTextLogoCanvas() resolves these by family name. Browser only
            fetches the woff2 files for glyphs actually used (unicode-range
            subsetting), so the total payload stays small. Display=swap means
            text renders immediately with a fallback and re-renders crisp once
            the web font arrives.
            NOTE: we intentionally use a <link> instead of next/font here.
            next/font self-hosts every family at build time, which would
            generate 35 woff2 files and massively slow the build for an
            on-demand font picker. The Google Fonts CDN with unicode-range
            subsetting is the right delivery model for this use case. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&family=Montserrat:wght@400;700&family=Inter:wght@400;700&family=Roboto:wght@400;700&family=Open+Sans:wght@400;700&family=Lato:wght@400;700&family=Raleway:wght@400;700&family=Nunito:wght@400;700&family=Work+Sans:wght@400;700&family=Playfair+Display:wght@400;700&family=Merriweather:wght@400;700&family=Lora:wght@400;700&family=Cormorant+Garamond:wght@400;700&family=PT+Serif:wght@400;700&family=Bebas+Neue&family=Anton&family=Archivo+Black&family=Righteous&family=Audiowide&family=Bungee&family=Russo+One&family=Permanent+Marker&family=Pacifico&family=Lobster&family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Sacramento&family=JetBrains+Mono:wght@400;700&family=Fira+Code:wght@400;700&family=Source+Code+Pro:wght@400;700&family=Rubik:wght@400;700&family=Jost:wght@400;700&family=Questrial&family=Oswald:wght@400;700&family=Quicksand:wght@400;700&display=swap"
        />
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "QRForge Bulk QR Generator",
              description:
                "Generate 5,000+ QR codes instantly. Free Bulk QR Generator with Print-Ready Grid PDFs, Custom Text Labels, UTM Sequencer, and CSV Import. 100% Private & No Watermarks.",
              url: "https://qrforge.pro",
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
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: "4.9",
                ratingCount: "12500",
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "QRForge PRO QR Generator",
              description:
                "Free QR code generator with 1469+ types. Create URL, WiFi, UPI, vCard QR codes instantly.",
              url: "https://qrforge.pro",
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
              name: "QRForge PRO QR Code Enhancer",
              description:
                "Free online QR code enhancer. Fix blurry QR codes, upscale to 4K/8K resolution, increase error correction. Works 100% in browser.",
              url: "https://qrforge.pro",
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
              name: "QRForge PRO QR Code Decoder",
              description:
                "Free online QR code decoder and barcode to code converter. Upload any barcode or QR code image and convert decoded content to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw. Deep vCard, WiFi, and URL parsing. 14 barcode format support. 100% browser-based.",
              url: "https://qrforge.pro",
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
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <OfflineBanner />
        <BrowserCompatBanner />
        {children}
        <Toaster richColors position="bottom-right" />
        <PWAInstallBanner />
      </body>
    </html>
  );
}
