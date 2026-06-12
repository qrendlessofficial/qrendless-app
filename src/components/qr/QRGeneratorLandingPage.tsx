'use client';

/**
 * QRForge PRO — QR Generator Landing Page
 *
 * Landing page for the QR Generator tool with the "How It Works" section.
 * No other tools mentioned. No footer.
 */

import { useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { QRForgeApp } from '@/components/qr/QRForgeApp';
import { Badge } from '@/components/ui/badge';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import {
  QrCode, Zap, Download, Eye, Type,
} from 'lucide-react';

// ─── Animation Variants ────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ─── How It Works Steps ────────────────────────────────────────────────────

const howItWorksSteps = [
  {
    step: '01',
    icon: QrCode,
    title: 'Choose Your QR Code Type',
    desc: 'Browse 1,469+ QR types across 38 categories or search by keyword. Pick from popular types (URL, WiFi, UPI, vCard, Email) or explore categories like Food & Restaurant (162 types), Smart Packaging (107 types), or Marketing (86 types). Each type has a dedicated form with smart defaults.',
  },
  {
    step: '02',
    icon: Type,
    title: 'Enter Your Data',
    desc: 'Fill in the custom form with real-time validation, character counters, and tips. WiFi forms have SSID + encryption + password fields. UPI forms have UPI ID + amount + note. vCard forms have name + phone + email + company sections. Every field validates as you go.',
  },
  {
    step: '03',
    icon: Eye,
    title: 'Preview & Customize',
    desc: 'Watch your QR code generate live as you type. The preview shows your code with a three-state check (Valid / Near Capacity / Invalid). In the download panel, customize colors (12 presets + custom), upload your logo, adjust size (5 presets + custom + drag-to-resize), and choose error correction.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Download, Copy, or Share',
    desc: 'Download in any of 7 formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) or all at once as ZIP. Copy in 5 modes (Image, Raw, SVG code, Base64, HTML embed). Share via Web Share or WhatsApp. Print with SVG quality. Custom filename with optional date.',
  },
];

// ─── JSON-LD for SEO ───────────────────────────────────────────────────────

const softwareAppJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QRForge PRO — Free QR Code Generator',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web Browser',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description: 'Free online QR code generator with 1,469+ types, 7 export formats, 12 color presets, logo upload, 10 print size presets, drag-to-resize, live preview, session save, and QR history. 100% browser-based, no data uploads, no signup needed.',
  featureList: [
    '1,469+ QR code types across 38 categories with dedicated forms',
    '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
    '12 color presets: Classic, Dark, Ocean, Forest, Sunset, Royal, Rose, Amber, Teal, Slate, Neon, Inverted',
    'Logo upload with size control (10-35%) and smart ECC upgrade',
    '5 size presets (S/M/L/XL/4K) + custom sizes 64-4096px + drag-to-resize',
    '10 print size presets: Card, Badge, Sticker, Phone, Post, Flyer, Tee, Door, A4, Banner',
    '5 clipboard copy modes: Image, Raw, SVG code, Base64, HTML embed',
    'Real-time live preview with smooth updates and validation',
    '4 error correction levels with smart recommendations',
    'QR History with 50 saved items, session save, keyboard shortcuts',
    'No data uploads — 100% browser-based, works offline',
    'No watermarks, no signup, no limits, free forever',
  ],
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '2847',
    bestRating: '5',
    worstRating: '1',
  },
};

// ─── Section Wrapper ───────────────────────────────────────────────────────

function SectionWrapper({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4 }}
      variants={fadeUp}
      className={className}
    >
      {children}
    </motion.section>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function QRGeneratorLandingPage() {
  const softwareJsonLdString = useMemo(() => JSON.stringify(softwareAppJsonLd), []);
  const setMode = useModeStore((s) => s.setMode);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<AppMode>;
      const mode = customEvent.detail;
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode);
      requestAnimationFrame(() => {
        const scrollable = document.querySelector('.overflow-y-auto');
        if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    };
    window.addEventListener('qrforge-navigate', handler);
    return () => window.removeEventListener('qrforge-navigate', handler);
  }, [setMode]);

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* JSON-LD Schema for SEO */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: softwareJsonLdString }} />

      {/* Semantic headings for SEO */}
      <h1 className="sr-only">Free QR Code Generator Online — 1,469+ Types, 7 Formats, All Free | QRForge PRO</h1>
      <h2 className="sr-only">Create free QR codes for URL, WiFi, UPI Payment, vCard, Email, Phone, Maps, WhatsApp, Instagram, and 1,400+ more types. 7 export formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG), 12 color presets, custom colors, logo upload, all sizes 64-4096px, 10 print presets, drag-to-resize, 5 copy modes, live preview, QR history, and session save. 100% browser-based, no data uploads, no signup, no watermarks, free forever.</h2>

      {/* ===== FUNCTIONAL QR GENERATOR TOOL ===== */}
      <div className="flex flex-col h-[70vh] shrink-0">
        <QRForgeApp />
      </div>

      {/* ===== 1. HOW IT WORKS ===== */}
      <SectionWrapper className="py-14 sm:py-18 bg-background border-t border-border/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1 text-xs dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
              <Zap className="h-3 w-3 mr-1" />
              How It Works
            </Badge>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Generate Your Free QR Code in 4 Simple Steps
            </h3>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
              From choosing a type to downloading your finished code — the entire process takes under 10 seconds. No signup, no payment, no complexity.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {howItWorksSteps.map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  {index < 3 && <div className="hidden lg:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] h-px bg-border/50" aria-hidden="true" />}
                  <div className="text-center">
                    <div className="relative inline-flex items-center justify-center size-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 mb-4">
                      <Icon className="h-7 w-7" />
                      <span className="absolute -top-2 -right-2 flex items-center justify-center size-6 rounded-full bg-background border-2 border-emerald-500 text-[10px] font-bold text-emerald-600">{item.step}</span>
                    </div>
                    <h4 className="text-sm font-bold text-foreground mb-2">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionWrapper>
    </div>
  );
}
