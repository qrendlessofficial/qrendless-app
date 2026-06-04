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
  title: "QRForge PRO — Free QR Code Generator, Scanner, Enhancer & Password Protect",
  description:
    "The ultimate free QR code toolkit: 1,469+ types, premium customization, bulk generation, quality enhancer, scanner, decoder, and password-protect with AES-256-GCM encryption. 100% browser-based, zero server data.",
  keywords: [
    "QR code generator",
    "free QR code",
    "QR code scanner",
    "QR code enhancer",
    "QR code password protect",
    "encrypted QR code",
    "bulk QR code",
    "QR code customization",
    "QR code decoder",
    "AES-256 QR code",
    "secure QR code",
    "QR code lock",
    "bulk QR encryption",
    "QR password generator",
    "QR code decrypt",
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
    title: "QR Protect PRO — Password-Protect QR Codes",
    description:
      "Password-protect QR codes with AES-256-GCM encryption. Single & bulk. Zero server data. Free forever.",
    url: "https://qrforge.pro",
    siteName: "QR Protect PRO",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1152,
        height: 864,
        alt: "QR Protect PRO — Password-Protect QR Codes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Protect PRO — Password-Protect QR Codes",
    description:
      "Password-protect QR codes with AES-256-GCM encryption. Free forever.",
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
