import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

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
  title: "QRForge PRO — Free QR Code Generator | 1469+ Types | Instant",
  description:
    "Create professional QR codes instantly. 1469+ types across 38 categories. PNG, SVG, PDF, EPS export. Zero data leaves your browser. Free forever.",
  keywords: [
    "QR code generator",
    "QR code",
    "QR code maker",
    "free QR code",
    "QR code creator",
    "QR code download",
    "PNG QR code",
    "SVG QR code",
    "PDF QR code",
    "EPS QR code",
    "QR code types",
    "vCard QR",
    "WiFi QR",
    "URL QR",
    "email QR",
    "batch QR code",
    "QR code designer",
    "QR code enhancer",
    "improve QR quality",
    "fix blurry QR code",
    "QR code repair online",
    "high resolution QR code",
    "QR code quality improver",
    "enhance QR code free",
    "4K QR code generator",
    "QR code upscaler",
    "print ready QR code",
    "super fast scan QR",
    "low light QR code fix",
    "QRForge",
    "QRForge PRO",
  ],
  authors: [{ name: "QRForge PRO" }],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/favicon.svg",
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
    title: "QRForge PRO — Free QR Code Generator | 1469+ Types",
    description:
      "Create professional QR codes instantly. 1469+ types across 38 categories. Zero data leaves your browser. Free forever.",
    url: "https://qrforge.pro",
    siteName: "QRForge PRO",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1152,
        height: 864,
        alt: "QRForge PRO — Free QR Code Generator",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "QRForge PRO — Free QR Code Generator | 1469+ Types",
    description:
      "Create professional QR codes instantly. 1469+ types, PNG/SVG/PDF/EPS export. Free forever.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Explicit favicon link tags for maximum browser compatibility */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <meta name="theme-color" content="#4f46e5" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="manifest" href="/manifest.json" />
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
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: "4.9",
                ratingCount: "12450",
                bestRating: "5",
                worstRating: "1",
              },
            }),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
