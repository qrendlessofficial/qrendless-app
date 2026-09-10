'use client';

/**
 * ExpiryCheckerLandingPage — Landing page for QR Code Expiry Checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Follows the SAME structure as ScannerLandingPage, EnhancerLandingPage,
 * DecoderLandingPage, etc.:
 *   - Shared `SectionWrapper` + `SectionHeader` for consistent spacing
 *   - Framer Motion fade-up + stagger animations
 *   - Locked design-token system (bg-background / bg-muted/30 / bg-card / text-primary)
 *   - `isInitialState` toggle: SEO content shown only when no result yet
 *     (gives the tool full viewport height once a result is available)
 *   - `PremiumFooter` (sticky) + `RelatedToolsSection` + `QRDemoImageHero`
 *   - The H1 lives ONLY in the landing page HeroSection (never duplicated in the
 *     embedded tool component).
 */

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Upload,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Search,
  Link2,
  FileImage,
  Globe,
  Lock,
  Zap,
  Eye,
  ArrowRight,
  Wifi,
  User,
  Mail,
  Phone,
  MapPin,
  Bitcoin,
  Calendar,
} from 'lucide-react';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';
import { QRDemoImageHero } from '@/components/shared/QRDemoImageHero';
import { useExpiryStore } from '@/lib/expiry-store';

const QRExpiryChecker = dynamic(() => import('@/components/qr/QRExpiryChecker'));

// ─── Section Header (locked design-token helper — matches other landing pages) ──

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}
      >
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── Hero Section (SEO: H1 tag with primary keyword) ──
// NOTE: This is the ONLY place the H1 lives. The embedded QRExpiryChecker
// component renders its own visible h2 tool header + intro paragraph, so this
// H1 is visually hidden (sr-only) to avoid the "dual show" duplicate text.
// The H1 is kept here for SEO — Google and screen readers still see it.
//
// JSON-LD schemas are rendered in the Server Component (page.tsx) — NOT here —
// so they always appear in the raw HTML (SSR). See src/components/qr/expiry-schemas.ts.

function HeroSection() {
  return (
    <h1 className="sr-only">
      QR Code Expiry Checker
    </h1>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Upload QR Code',
      description: 'Drag and drop any QR code image, or click to pick a file. Works with PNG, JPG, WebP, SVG, and PDF — all free.',
      icon: Upload,
      details: ['Drag & drop any image', 'Click to browse files', '6 image formats + PDF', 'Free and unlimited uploads'],
    },
    {
      num: '02',
      title: 'Decode in Browser',
      description: 'The tool reads the QR code data entirely in your browser using jsQR. No image is uploaded to any server — ever.',
      icon: Search,
      details: ['100% browser-based decoding', 'Zero server uploads', 'Reads in under 2 seconds', 'Can read slightly damaged codes'],
    },
    {
      num: '03',
      title: 'See the Results',
      description: 'Get instant results: QR type, decoded content, and whether it is static (never expires) or dynamic (may expire).',
      icon: CheckCircle2,
      details: ['QR type detection', 'Static vs dynamic verdict', 'Expiry risk level', 'Decoded content preview'],
    },
    {
      num: '04',
      title: 'Check URL Reachability',
      description: 'If the QR code contains a URL, the tool checks if the URL is currently working — so you know if it has already expired.',
      icon: Globe,
      details: ['Live URL reachability check', 'Identifies already-expired codes', 'Detects redirect services', 'PII masking for privacy'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Check if Your QR Code Expires in 4 Simple Steps"
        description="From uploading an image to knowing your QR code's fate — the entire process takes under 2 seconds."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary/40 to-primary/30 dark:from-primary/30 dark:to-primary/20" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                  <ul className="space-y-1.5 w-full">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 2: Static vs Dynamic Comparison ─────────────────────────────────

function StaticVsDynamicSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const rows = [
    { feature: 'Expiration', static: 'Never expires', dynamic: 'May expire', staticGood: true, dynamicBad: true },
    { feature: 'Data storage', static: 'Stored in QR pattern', dynamic: 'Stored on server', staticGood: false, dynamicBad: false },
    { feature: 'Edit after printing', static: 'Cannot edit', dynamic: 'Can edit destination', staticGood: false, dynamicBad: false, staticBad: true, dynamicGood: true },
    { feature: 'Scan tracking', static: 'Not available', dynamic: 'Available', staticGood: false, dynamicBad: false, staticBad: true, dynamicGood: true },
    { feature: 'Cost', static: 'Free forever', dynamic: 'Subscription required', staticGood: true, dynamicBad: true },
    { feature: 'Internet required', static: 'Works offline', dynamic: 'Requires internet', staticGood: true, dynamicBad: true },
    { feature: 'Best for', static: 'WiFi, contacts, permanent links', dynamic: 'Campaigns, A/B testing', staticGood: false, dynamicBad: false },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="static-vs-dynamic">
      <SectionHeader
        badge="The Difference"
        title="Static vs Dynamic QR Codes — What is the Difference?"
        description="Understanding the difference is the key to picking a QR code that lasts. Here is the side-by-side comparison."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-4xl mx-auto"
      >
        <div className="overflow-x-auto rounded-xl shadow-md">
          <table className="w-full text-sm bg-card">
            <thead>
              <tr className="bg-primary/5 dark:bg-primary/10">
                <th className="text-left p-4 text-foreground font-semibold">Feature</th>
                <th className="text-left p-4 text-foreground font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Static QR Code
                  </span>
                </th>
                <th className="text-left p-4 text-foreground font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    Dynamic QR Code
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {rows.map((row) => (
                <tr key={row.feature} className="hover:bg-muted/40 transition-colors">
                  <td className="p-4 text-muted-foreground font-medium">{row.feature}</td>
                  <td className={`p-4 ${row.staticGood ? 'text-emerald-600 dark:text-emerald-400 font-medium' : row.staticBad ? 'text-red-500' : 'text-foreground'}`}>
                    {row.static}
                  </td>
                  <td className={`p-4 ${row.dynamicGood ? 'text-emerald-600 dark:text-emerald-400 font-medium' : row.dynamicBad ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-foreground'}`}>
                    {row.dynamic}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 3: Features ─────────────────────────────────────────────────────

function FeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    { icon: Shield, title: 'Static vs Dynamic', desc: 'Detects whether your QR code stores data directly (static) or uses a redirect service (dynamic).' },
    { icon: Globe, title: 'URL Reachability', desc: 'Checks if the URL in your QR code is currently working or has already expired.' },
    { icon: Lock, title: 'PII Masking', desc: 'Passwords, phone numbers, and emails are automatically masked in results for privacy.' },
    { icon: FileImage, title: '6 Format Support', desc: 'Accepts PNG, JPG, WebP, SVG, GIF, BMP, and PDF — all common image formats plus print-quality PDFs.' },
    { icon: Zap, title: 'Instant Results', desc: 'Decoding happens in milliseconds. No waiting, no loading screens, no sign-up.' },
    { icon: Eye, title: '10+ QR Types', desc: 'Detects WiFi, Contact, Phone, Email, SMS, URL, Dynamic URL, Location, Crypto, and more.' },
  ];

  return (
    <SectionWrapper className="bg-background" id="features">
      <SectionHeader
        badge="Features"
        title="Powerful Features for QR Code Checking"
        description="Every feature you need to audit a QR code before you print it, ship it, or share it."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <motion.div key={feature.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: QR Types Detected ────────────────────────────────────────────

function QrTypesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    { icon: Wifi, name: 'WiFi QR', status: 'Static' },
    { icon: User, name: 'Contact / vCard', status: 'Static' },
    { icon: Phone, name: 'Phone QR', status: 'Static' },
    { icon: Mail, name: 'Email QR', status: 'Static' },
    { icon: Link2, name: 'Direct URL QR', status: 'Static' },
    { icon: MapPin, name: 'Location QR', status: 'Static' },
    { icon: Bitcoin, name: 'Crypto QR', status: 'Static' },
    { icon: Calendar, name: 'Event QR', status: 'Static' },
    { icon: Globe, name: 'Dynamic URL QR', status: 'May Expire' },
    { icon: Link2, name: 'Short Link QR', status: 'May Expire' },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="qr-types">
      <SectionHeader
        badge="QR Types"
        title="10+ QR Code Types Detected"
        description="The tool auto-detects the QR type from the decoded data and tells you whether each type is static or dynamic."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
      >
        {types.map((type) => {
          const Icon = type.icon;
          const isStatic = type.status === 'Static';
          return (
            <motion.div key={type.name} variants={staggerChild}>
              <Card className="h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card text-center">
                <CardContent className="p-5 flex flex-col items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground leading-tight">{type.name}</h3>
                    <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full ${
                      isStatic
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}>
                      {type.status}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section: Supported Formats ──────────────────────────────────────────────

function SupportedFormatsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const formats = [
    { ext: 'PNG', label: 'Raster', desc: 'Screenshots, photos, standard QR images', supported: true },
    { ext: 'JPG', label: 'Social', desc: 'Photos from phones, social media images', supported: true },
    { ext: 'WebP', label: 'Modern', desc: 'Modern web format, smaller file size', supported: true },
    { ext: 'Trans.', label: 'No BG', desc: 'Transparent PNG with alpha channel', supported: true },
    { ext: 'SVG', label: 'Vector', desc: 'Scalable vector, infinite resolution', supported: true },
    { ext: 'PDF', label: 'Print', desc: 'Print-quality PDF (first page rendered)', supported: true },
    { ext: 'EPS', label: 'Vector', desc: 'Not supported — convert to PNG/SVG/PDF first', supported: false },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="supported-formats">
      <SectionHeader
        badge="Supported Formats"
        title="6 Image Formats Supported — Plus PDF"
        description="Upload any QR code image in any common format. PDFs are rendered in-browser with pdf.js. EPS/AI files need conversion first (no browser-based PostScript interpreter exists)."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-5xl mx-auto"
      >
        {formats.map((fmt) => (
          <motion.div key={fmt.ext} variants={staggerChild}>
            <Card className={`h-full border-0 shadow-sm hover:shadow-md transition-shadow bg-card text-center ${fmt.supported ? '' : 'opacity-60'}`}>
              <CardContent className="p-5 flex flex-col items-center gap-2">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xs font-extrabold tracking-tight ${
                  fmt.supported
                    ? 'bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 text-primary'
                    : 'bg-muted/50 text-muted-foreground'
                }`}>
                  {fmt.ext}
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground leading-tight">
                    {fmt.label}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-muted-foreground leading-relaxed">
                    {fmt.desc}
                  </p>
                </div>
                {fmt.supported ? (
                  <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    Supported
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-3 w-3" />
                    Convert first
                  </span>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Security ─────────────────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const items = [
    {
      icon: Lock,
      title: 'Zero Server Uploads',
      desc: 'Your QR code image is decoded entirely in your browser. No image data is ever sent to a server. The tool works even with your internet disconnected.',
    },
    {
      icon: Eye,
      title: 'Automatic PII Masking',
      desc: 'Phone numbers, email addresses, and WiFi passwords are automatically masked in the on-screen results so you can safely share the screen or take a screenshot.',
    },
    {
      icon: Shield,
      title: 'No Tracking, No Sign-Up',
      desc: 'No account needed, no cookies set, no analytics on your QR content. The tool is completely free and respects your privacy.',
    },
    {
      icon: Globe,
      title: 'Works Offline',
      desc: 'Once the page loads, the tool runs entirely on your device. You can check QR codes without an internet connection — perfect for sensitive environments.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="security">
      <SectionHeader
        badge="Security & Privacy"
        title="Your QR Code Never Leaves Your Device"
        description="Privacy is built into the architecture — not bolted on. Every byte of your QR code image stays on your device."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Use Cases (gradient — matches other landing pages) ───────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const useCases = [
    { title: 'Print Audit', desc: 'Check QR codes before printing to avoid expensive reprints of 10,000+ labels.' },
    { title: 'Event Tickets', desc: 'Verify that event ticket QR codes will not expire before the event date.' },
    { title: 'Product Packaging', desc: 'Ensure packaging QR codes will work for the entire product lifetime.' },
    { title: 'Menu QR Codes', desc: 'Verify restaurant menu QR codes are static and permanent — no subscription risk.' },
    { title: 'Business Cards', desc: 'Confirm business card QR codes will never expire, even years later.' },
    { title: 'Competitor Research', desc: 'Check if competitor QR codes are static or dynamic — useful for market analysis.' },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16">
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            When to Use the QR Expiry Checker
          </h2>
          <p className="text-white/90 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Any time you are about to print, ship, or share a QR code, run it through this tool first.
          </p>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="visible"
          whileInView="visible"
          viewport={vp}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {useCases.map((uc) => (
            <motion.div key={uc.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-white/10 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h3 className="text-base font-semibold text-white mb-2">{uc.title}</h3>
                  <p className="text-sm text-white/85 leading-relaxed">{uc.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Section 7: Problems Solved ──────────────────────────────────────────────

function ProblemsSolvedSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const problems = [
    {
      problem: 'Printed 10,000 labels with a dynamic QR code that expires in 6 months',
      solution: 'Run the QR code through this tool before printing. If it says "Dynamic — May Expire", switch to a static QR code first.',
    },
    {
      problem: 'Old marketing materials have QR codes that no longer work',
      solution: 'Upload the old QR image. The tool checks URL reachability and tells you if the QR code has already expired.',
    },
    {
      problem: 'Not sure if a QR code is static or dynamic before a campaign launch',
      solution: 'Upload the QR image. The tool detects the QR type and tells you instantly whether it is static or dynamic.',
    },
    {
      problem: 'Need to verify a vendor-provided QR code before paying',
      solution: 'Upload the vendor\'s QR code. If it is dynamic and depends on a paid subscription, you will know before signing the contract.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="problems-solved">
      <SectionHeader
        badge="Problems Solved"
        title="Real Problems This Tool Solves"
        description="Stop guessing about QR code expiration. Here are the common scenarios this tool prevents."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
      >
        {problems.map((p, idx) => (
          <motion.div key={idx} variants={staggerChild}>
            <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/10 shrink-0">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  </div>
                  <p className="text-sm font-medium text-foreground leading-snug">{p.problem}</p>
                </div>
                <div className="flex items-start gap-3 pl-11">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 shrink-0 -ml-11">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{p.solution}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 8: Free Features ────────────────────────────────────────────────

function FreeFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    '100% free forever — no subscriptions, no premium tiers',
    'No sign-up required — no email, no account',
    'No watermarks on results',
    'No usage limits — check unlimited QR codes',
    'No ads, no tracking, no cookies on your data',
    'Works on every device — phone, tablet, desktop',
    'Works offline after the page loads',
    '5 image formats supported (PNG, JPG, WebP, SVG, PDF)',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="Free Forever"
        title="Every Feature is 100% Free"
        description="No hidden costs, no premium tiers, no surprise paywalls. The entire tool is free, forever."
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Card className="border-0 shadow-md bg-card">
          <CardContent className="p-6 sm:p-8">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-sm text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 9: FAQ ──────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'Does this tool upload my QR code to a server?',
      a: 'No. The QR code image is processed entirely in your browser using JavaScript. No image data is sent to any server. Your QR code never leaves your device.',
    },
    {
      q: 'Can this tool tell me when my dynamic QR code will expire?',
      a: 'It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working.',
    },
    {
      q: 'What types of QR codes never expire?',
      a: 'Static QR codes never expire. These include WiFi QR codes, contact QR codes, text QR codes, and direct URL QR codes where the full URL is encoded in the QR pattern. Create free static QR codes with QREndlessPro\'s QR Generator.',
    },
    {
      q: 'My QR code is dynamic and expired. What do I do?',
      a: 'If your dynamic QR code has expired, you need to create a new QR code. Use QREndlessPro\'s free QR generator to create a static QR code that will never expire. If the old QR code image is blurry, run it through the QR Enhancer first.',
    },
    {
      q: 'What image formats are supported?',
      a: 'The tool accepts PNG, JPG, WebP, SVG, GIF, BMP, and PDF files. PDFs are rendered in-browser with pdf.js. All processing happens in your browser — no file is uploaded to any server. EPS and AI files are not supported (they require a PostScript interpreter). Convert them to PNG, SVG, or PDF first.',
    },
    {
      q: 'Is my data safe?',
      a: 'Yes. All processing happens in your browser. Sensitive data like phone numbers, email addresses, and WiFi passwords are automatically masked in the results to protect your privacy.',
    },
    {
      q: 'How do I know if my QR code is static or dynamic?',
      a: 'Upload your QR code image to this tool. It decodes the data and checks if it contains a direct URL, WiFi string, or text (static) or a short redirect URL from a QR service like bit.ly or qrco.de (dynamic).',
    },
    {
      q: 'Can I check multiple QR codes at once?',
      a: 'Currently the tool checks one QR code at a time. After checking, click "Check Another QR Code" to upload a new one.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about checking if a QR code expires."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 10: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: Shield, text: '100% Browser-Based' },
    { icon: Eye, text: '10+ QR Types' },
    { icon: FileImage, text: '5 Image Formats' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Now
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Check Your QR Code?
          </h2>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Upload your QR code image and find out instantly if it is static (never expires) or dynamic (may expire). 100% free, browser-based, no sign-up.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-emerald-300" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <Link
          href="/qr-generator/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-primary text-sm font-semibold hover:bg-white/90 transition-colors shadow-lg"
        >
          Create a Free Static QR Code
          <ArrowRight className="h-4 w-4" />
        </Link>
        <p className="text-white/80 text-xs">
          QREndlessPro · 100% Browser-Based Checking · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ExpiryCheckerLandingPage() {
  const result = useExpiryStore((s) => s.result);
  const [prevHadResult, setPrevHadResult] = useState(false);

  // When no result yet, show tool at natural height + full SEO content below.
  // When a result is available, give the tool full viewport height and hide
  // SEO content so the user can focus on the result panel.
  const isInitialState = !result;

  // Scroll to top when a result appears (user was browsing SEO content,
  // now needs to see the result panel at the top of the viewport).
  useEffect(() => {
    if (result && !prevHadResult) {
      queueMicrotask(() => setPrevHadResult(true));
      const mainEl = document.getElementById('main-content');
      if (mainEl) {
        const scrollables = mainEl.querySelectorAll('.overflow-y-auto');
        scrollables.forEach((el) => {
          (el as HTMLElement).scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        });
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else if (!result && prevHadResult) {
      queueMicrotask(() => setPrevHadResult(false));
    }
  }, [result, prevHadResult]);

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={
          isInitialState
            ? 'shrink-0 flex flex-col'
            : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col overflow-hidden'
        }
        data-scroll-pass
      >
        <QRExpiryChecker />
      </div>
      {isInitialState && (
        <div className="flex-shrink-0">
          {/* ─── SEO Hero H1 ─── Must be the first heading on the page for Google */}
          <HeroSection />
          <QRDemoImageHero currentMode="expiry" />
          <HowItWorksSection />
          <StaticVsDynamicSection />
          <FeaturesSection />
          <SupportedFormatsSection />
          <QrTypesSection />
          <SecuritySection />
          <UseCasesSection />
          <ProblemsSolvedSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection currentMode="expiry" />
          <FinalCTASection />
        </div>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
