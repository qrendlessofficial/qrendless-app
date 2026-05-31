import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QRForge PRO — Free QR Code Generator | 1100+ Types | Instant",
  description:
    "Create professional QR codes instantly. 1100+ types across 33 categories. PNG, SVG, PDF, EPS export. Zero data leaves your browser. Free forever.",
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
  openGraph: {
    title: "QRForge PRO — Free QR Code Generator | 1100+ Types",
    description:
      "Create professional QR codes instantly. 1100+ types across 33 categories. Zero data leaves your browser. Free forever.",
    url: "https://qrforge.com",
    siteName: "QRForge PRO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QRForge PRO — Free QR Code Generator | 1100+ Types",
    description:
      "Create professional QR codes instantly. 1100+ types, PNG/SVG/PDF/EPS export. Free forever.",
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
