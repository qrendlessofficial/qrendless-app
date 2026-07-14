'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { useQRStore } from '@/lib/qr-store';
import { useModeStore } from '@/lib/mode-store';
import { CATEGORIES, QR_TYPES, getActivePopularTypes } from '@/lib/qr-types';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  QrCode,
  Zap,
  Shield,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  ArrowRight,
  Globe,
  Download,
  Lock,
  ChevronRight,
  Star,
  Users,
  Clock,
  CheckCircle2,
  Pencil,
  Code2,
} from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── Constants ──────────────────────────────────────────────────────────────

const TOTAL_TYPES = QR_TYPES.length;
const TOTAL_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39).length;

const FEATURE_CARDS = [
  {
    icon: QrCode,
    title: '1,469+ QR Types',
    description: 'Create QR codes for websites, WiFi, payments, contacts, emails, and 1,400+ more types. The biggest free QR code type library online.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: Palette,
    title: 'Premium Customization',
    description: 'Change colors with 36 presets, add your logo, pick dot styles, add frames and glow. Make your QR code look exactly how you want.',
    color: 'bg-primary',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: Layers,
    title: 'Bulk Generation',
    description: 'Make thousands of QR codes at once. Import from CSV or spreadsheet, print on labels, and download as Grid PDFs. Free bulk QR code maker.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: ScanLine,
    title: 'QR Scanner',
    description: 'Point your camera at any QR code to read it. Or upload a photo of a QR code. See what data is inside any QR code instantly.',
    color: 'bg-primary',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: Sparkles,
    title: 'Quality Enhancer',
    description: 'Fix blurry QR codes. Make small QR codes bigger and sharper. Convert to any format. Get print-ready quality in one click.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: Code2,
    title: 'QR Decoder',
    description: 'Read any QR code and see the data inside. Export decoded content as JSON, Python, JavaScript, SVG, and 5 more formats.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    shadowColor: 'shadow-primary/20',
  },
  {
    icon: Lock,
    title: 'Password Protect',
    description: 'Add a password to any QR code. Only people with the password can read it. Encrypt unlimited QR codes for free.',
    color: 'bg-primary',
    shadowColor: 'shadow-primary/20',
  },
] as const;

const QUICK_CATEGORIES = [
  { id: 1, icon: '💬', name: 'Communication', types: 24 },
  { id: 33, icon: '🌐', name: 'URL & Website', types: 20 },
  { id: 3, icon: '💳', name: 'Payment', types: 25 },
  { id: 9, icon: '🍽️', name: 'Food & Restaurant', types: 162 },
  { id: 4, icon: '🏢', name: 'Business', types: 28 },
  { id: 2, icon: '📱', name: 'Social Media', types: 22 },
  { id: 5, icon: '👤', name: 'Networking', types: 25 },
  { id: 28, icon: '🤖', name: 'AI & Automation', types: 31 },
  { id: 12, icon: '🏠', name: 'Real Estate', types: 96 },
  { id: 29, icon: '📈', name: 'Marketing', types: 86 },
  { id: 10, icon: '📦', name: 'Smart Packaging', types: 107 },
  { id: 13, icon: '🚗', name: 'Automotive', types: 102 },
] as const;

const STATS = [
  { value: TOTAL_TYPES.toLocaleString(), label: 'QR Types', icon: QrCode },
  { value: TOTAL_CATEGORIES.toString(), label: 'Categories', icon: Layers },
  { value: '8', label: 'Power Tools', icon: Zap },
  { value: '100%', label: 'Browser-Based', icon: Shield },
] as const;

const TOOLS = [
  { mode: 'single' as const, icon: QrCode, label: 'QR Generator', desc: 'Create any QR code', color: 'bg-primary' },
  { mode: 'customize' as const, icon: Palette, label: 'Customize', desc: 'Design with style', color: 'bg-fuchsia-600' },
  { mode: 'bulk' as const, icon: Layers, label: 'Bulk QR', desc: 'Batch generation', color: 'bg-amber-600' },
  { mode: 'scanner' as const, icon: ScanLine, label: 'Scanner', desc: 'Scan & decode', color: 'bg-teal-600' },
  { mode: 'converter' as const, icon: Sparkles, label: 'Enhancer', desc: 'Upgrade quality', color: 'bg-rose-600' },
  { mode: 'decoder' as const, icon: Code2, label: 'Decoder', desc: 'Decode to code', color: 'bg-sky-600' },
  { mode: 'restyle' as const, icon: Palette, label: 'Restyle QR', desc: 'Extract & restyle', color: 'bg-emerald-600' },
  { mode: 'protect' as const, icon: Lock, label: 'Password Protect', desc: 'Encrypt & secure', color: 'bg-slate-700' },
] as const;

const POPULAR_TYPES = getActivePopularTypes();

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.5, ease: [0.25, 0.4, 0.25, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: [0.25, 0.4, 0.25, 1] } },
};

// ─── Animated Counter ────────────────────────────────────────────────────────

function AnimatedCounter({ target, suffix = '' }: { target: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const numericTarget = parseInt(target.replace(/,/g, ''), 10);
  const isNumeric = !isNaN(numericTarget);
  const [display, setDisplay] = useState(() => (isNumeric ? '0' : target));

  useEffect(() => {
    if (!isInView || !isNumeric) return;
    const duration = 1200;
    const start = performance.now();
    let raf: number;
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * numericTarget);
      setDisplay(current.toLocaleString() + suffix);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isInView, isNumeric, numericTarget, suffix]);

  return <span ref={ref}>{display}</span>;
}

// ─── Floating QR Code Animation ─────────────────────────────────────────────

/** Deterministic pseudo-random — same output on server & client (no hydration mismatch) */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

/** Round to N decimals — ensures SSR & client serialize identical CSS values */
const r1 = (n: number) => +n.toFixed(1);
const r2 = (n: number) => +n.toFixed(2);

/** Pre-computed floating positions — deterministic, no Math.random(), no hydration mismatch */
const FLOATING_ITEMS = Array.from({ length: 12 }, (_, i) => ({
  size: r1(6 + seededRandom(i * 5 + 1) * 10),
  left: r1(55 + seededRandom(i * 5 + 2) * 40),
  top: r1(10 + seededRandom(i * 5 + 3) * 70),
  delay: r2(seededRandom(i * 5 + 4) * 3),
  duration: r1(4 + seededRandom(i * 5 + 5) * 4),
}));

function FloatingQR() {
  const isMobile = useIsMobile();
  if (isMobile) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Floating QR modules */}
      {FLOATING_ITEMS.map((item, i) => (
        <motion.div
          key={i}
          className="absolute rounded-sm bg-white/[0.07]"
          style={{
            width: item.size,
            height: item.size,
            left: `${item.left}%`,
            top: `${item.top}%`,
          }}
          animate={{
            y: [0, -15, 0],
            opacity: [0.3, 0.7, 0.3],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
      {/* Central glow */}
      <div className="absolute top-1/2 right-[15%] -translate-y-1/2 w-80 h-80 rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute top-1/3 right-[25%] w-48 h-48 rounded-full bg-primary/5 blur-2xl" />
    </div>
  );
}

// ─── Main PremiumHomePage Component ─────────────────────────────────────────

export default function PremiumHomePage() {
  const isMobile = useIsMobile();
  const setSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const setShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);
  const setMode = useModeStore((s) => s.setMode);

  // Viewport config for whileInView — uses scroll container root from context
  const vp50 = useInViewViewport({ once: true, margin: '-50px' });
  const vp30 = useInViewViewport({ once: true, margin: '-30px' });
  const vpSimple = useInViewViewport({ once: true });

  // Scroll progress for hero parallax
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97]);

  const handleCategoryClick = useCallback(
    (categoryId: number) => {
      setSelectedCategory(categoryId);
      setMode('single');
    },
    [setSelectedCategory, setMode]
  );

  const handlePopularTypeClick = useCallback(
    (typeId: number) => {
      setSelectedType(typeId);
      setStep('enter-data');
      setMode('single');
    },
    [setSelectedType, setStep, setMode]
  );

  const handleToolClick = useCallback(
    (mode: string) => {
      if (mode === 'single') {
        // Ensure QR Generator shows the category grid, not a duplicate home page
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode as 'home' | 'single' | 'customize' | 'bulk' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect' | 'restyle');
    },
    [setMode]
  );

  const handleGetStarted = useCallback(() => {
    // Open creation hub — switch to QR Generator with category grid
    // Clear any previous category/type selection so the grid is shown fresh
    const qr = useQRStore.getState();
    qr.setSelectedCategory(null);
    qr.setStep('choose-type');
    setShowCategoryGrid(true);
    setMode('single');
  }, [setShowCategoryGrid, setMode]);

  // Note: Footer navigation now uses Zustand store directly (useModeStore).
  // The old qrendless-navigate custom event pattern has been removed.

  return (
    <div className="w-full">
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: HERO
          ═══════════════════════════════════════════════════════════════════ */}
      <motion.section
        ref={heroRef}
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-primary-gradient-via to-primary-gradient-to dark:from-slate-950 dark:via-primary-gradient-via/80 dark:to-primary-gradient-to"
      >
        <FloatingQR />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 md:py-20 lg:py-24">
          <div className="flex flex-col items-center text-center">
            {/* Social proof bar */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-3"
            >
              <div className="flex items-center gap-3 bg-white/[0.06] backdrop-blur-sm rounded-full px-4 py-1.5">
                <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-white/70 font-medium">
                  <Users className="h-3 w-3 text-indigo-300/80" />
                  Trusted by <AnimatedCounter target="50000" suffix="+" /> users
                </span>
                <span className="w-px h-3 bg-white/20" />
                <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-white/70 font-medium">
                  <Star className="h-3 w-3 text-amber-400" />
                  4.9 ★★★★★
                </span>
              </div>
            </motion.div>

            {/* Trust badge */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="mb-5 sm:mb-7"
            >
              <Badge className="bg-white/10 text-white/80 border-white/20 gap-1.5 backdrop-blur-sm px-4 py-1.5 text-[11px] sm:text-xs font-medium">
                <Shield className="h-3 w-3 text-indigo-300" />
                100% Free · Zero Server Data · No Signup
              </Badge>
            </motion.div>

            {/* Main headline */}
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1] sm:leading-[1.1]"
            >
              Free QR Code
              <br />
              <span className="bg-gradient-to-r from-white/90 to-white/60 bg-clip-text text-transparent">
                Generator
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg text-white/80 max-w-xl sm:max-w-2xl leading-relaxed"
            >
              {TOTAL_TYPES}+ QR code types across {TOTAL_CATEGORIES} categories.
              Create any QR code for free — URL, WiFi, payment, contact, and more.
              Download in 7 formats. No sign-up needed. Works in your browser.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center gap-3 sm:gap-4"
            >
              <Button
                size="lg"
                onClick={handleGetStarted}
                className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 rounded-xl active:scale-95 transition-transform"
              >
                <QrCode className="h-4.5 w-4.5 sm:h-5 sm:w-5 mr-2" />
                Create QR Code
                <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5 ml-1.5" />
              </Button>
              <Button
                size="lg"
                onClick={() => setMode('customize')}
                className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 hover:border-white/50 rounded-xl active:scale-95 transition-all backdrop-blur-sm"
              >
                <Palette className="h-4.5 w-4.5 sm:h-5 sm:w-5 mr-2" />
                Customize Design
              </Button>
            </motion.div>

            {/* Popular type pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-lg sm:max-w-2xl"
            >
              <span className="text-[10px] sm:text-[11px] text-white/70 font-medium mr-1 hidden sm:inline">Quick:</span>
              {POPULAR_TYPES.slice(0, isMobile ? 4 : 7).map((type) => (
                <button
                  key={type.id}
                  onClick={() => handlePopularTypeClick(type.id)}
                  className="flex items-center gap-1 px-2.5 sm:px-2.5 py-2 sm:py-1.5 rounded-full bg-white/[0.08] border border-white/[0.15] text-[10px] sm:text-[11px] text-white/90 hover:bg-white/[0.15] hover:text-white transition-all active:scale-95 min-h-[36px]"
                  style={{ touchAction: 'manipulation' }}
                >
                  <span>{type.icon}</span>
                  <span className="font-medium">{type.name}</span>
                </button>
              ))}
            </motion.div>

            {/* Stats row */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 w-full max-w-xs sm:max-w-lg md:max-w-xl"
            >
              {STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-center gap-0.5 sm:gap-1">
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-300/70" />
                    <span className="text-base sm:text-xl md:text-2xl font-bold text-white tabular-nums">
                      <AnimatedCounter target={stat.value} />
                    </span>
                    <span className="text-[10px] sm:text-[10px] text-white/70 font-medium">{stat.label}</span>
                  </div>
                );
              })}
            </motion.div>

            {/* Live QR Preview - desktop only */}
            <div className="hidden lg:flex absolute right-[8%] top-1/2 -translate-y-1/2 flex-col items-center gap-3">
              <div className="relative">
                <div className="w-28 h-28 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-3 flex items-center justify-center">
                  {/* Simulated QR pattern */}
                  <div className="grid grid-cols-5 gap-[3px] w-full h-full">
                    {Array.from({length: 25}, (_, i) => (
                      <div
                        key={i}
                        className={`rounded-[2px] ${
                          [0,1,3,4,5,9,10,14,15,19,20,21,23,24].includes(i)
                            ? 'bg-white/80'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary-foreground" />
                </div>
              </div>
              <span className="text-[10px] text-white/50 font-medium">Generates in &lt;1 second</span>
            </div>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent" />
      </motion.section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: TOOLS
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <SectionHeader
            badge="All-in-One Toolkit"
            title="Everything You Need"
            subtitle="8 powerful tools — from generation to scanning, customization to encryption."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp50}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2 sm:gap-3 mt-6 sm:mt-8"
          >
            {TOOLS.map((tool, i) => {
              const Icon = tool.icon;
              return (
                <motion.button
                  key={tool.mode}
                  variants={fadeUp}
                  custom={i}
                  onClick={() => handleToolClick(tool.mode)}
                  className="group flex flex-col items-center gap-2 sm:gap-2.5 p-3 sm:p-4 rounded-xl border border-border/50 bg-card hover:bg-accent/50 hover:border-border transition-all active:scale-95 min-h-[80px] sm:min-h-0"
                  style={{ touchAction: 'manipulation' }}
                >
                  <div className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg ${tool.color} shadow-sm text-white`}>
                    <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-semibold text-foreground">{tool.label}</span>
                  <span className="text-[10px] sm:text-[10px] text-muted-foreground leading-tight text-center">{tool.desc}</span>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: FEATURES
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <SectionHeader
            badge="Why QREndless PRO"
            title="Built for Professionals"
            subtitle="Professional features, completely free. No hidden costs, no data collection, no sign-up required."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp50}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-6 sm:mt-8 max-w-full"
          >
            {FEATURE_CARDS.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.div key={feature.title} variants={fadeUp} custom={i}>
                  <Card className="group h-full border-border/40 hover:border-border/80 hover:shadow-lg transition-all duration-300 overflow-hidden">
                    <CardContent className="p-4 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-gradient-to-br ${feature.color} text-white shadow-sm ${feature.shadowColor} mb-3`}>
                        <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">{feature.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4: CATEGORIES
          ═══════════════════════════════════════════════════════════════════ */}
      <section id="categories-section" className="relative bg-background scroll-mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <SectionHeader
            badge={`${TOTAL_CATEGORIES} Categories`}
            title="Choose Your Category"
            subtitle="From payments to packaging, social media to smart cities — we've got it all."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp30}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 mt-6 sm:mt-8"
          >
            {QUICK_CATEGORIES.map((cat, i) => (
              <motion.button
                key={cat.id}
                variants={fadeUp}
                custom={i}
                onClick={() => handleCategoryClick(cat.id)}
                className="group flex items-start gap-2 sm:gap-3 p-3 sm:p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/40 hover:border-border/80 transition-all text-left active:scale-[0.98] min-h-[60px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-xl sm:text-2xl shrink-0 mt-0.5">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                      {cat.name}
                    </span>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <span className="text-[10px] sm:text-[10px] text-muted-foreground/60 tabular-nums">
                    {cat.types} types
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>

          {/* View all categories button */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={vpSimple}
            className="mt-5 sm:mt-6 flex justify-center"
          >
            <Button
              variant="outline"
              onClick={() => {
                const el = document.getElementById('all-categories');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="gap-2 text-xs sm:text-sm rounded-xl active:scale-95 transition-transform"
            >
              View All {TOTAL_CATEGORIES} Categories
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 5: ALL CATEGORIES GRID (Expanded)
          ═══════════════════════════════════════════════════════════════════ */}
      <section id="all-categories" className="relative bg-muted/20 scroll-mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <SectionHeader
            badge="Browse All"
            title="All Categories"
            subtitle="Explore every category — from everyday essentials to niche industries."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp30}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-1.5 sm:gap-2.5 mt-6 sm:mt-8"
          >
            {CATEGORIES.filter((c) => c.id !== 39).map((cat, i) => (
              <motion.button
                key={cat.id}
                variants={scaleIn}
                onClick={() => handleCategoryClick(cat.id)}
                className="group flex items-center gap-2 p-2 sm:p-3 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[48px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-lg sm:text-xl shrink-0">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate block group-hover:text-primary dark:group-hover:text-primary transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[10px] sm:text-[10px] text-muted-foreground/50 tabular-nums">
                    {cat.typeCount} types
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 6: TRUST & PRIVACY
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <SectionHeader
            badge="Privacy First"
            title="Your Data Stays Yours"
            subtitle="Zero server processing. Everything runs in your browser. No tracking, no ads, no data collection."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp50}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-6 sm:mt-8"
          >
            {[
              {
                icon: Lock,
                title: 'End-to-End Encryption',
                desc: 'QR codes are generated entirely in your browser. No data ever leaves your device.',
                color: 'text-primary',
              },
              {
                icon: Shield,
                title: 'Zero Server Processing',
                desc: 'We don\'t have servers processing your data. There\'s literally nothing to hack or leak.',
                color: 'text-primary',
              },
              {
                icon: Globe,
                title: 'Works Offline',
                desc: 'Once loaded, the app works without internet. True progressive web app experience.',
                color: 'text-primary',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.title} variants={fadeUp} custom={i}>
                  <Card className="h-full border-border/30 text-center">
                    <CardContent className="p-5 sm:p-6 flex flex-col items-center">
                      <div className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-muted/60 mb-3`}>
                        <Icon className={`h-5 w-5 sm:h-5.5 sm:w-5.5 ${item.color}`} />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5">{item.title}</h3>
                      <p className="text-[11px] sm:text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 6.5: WHAT IS A QR CODE? (Educational — AdSense + SEO)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-3xl mx-auto">
            <SectionHeader
              badge="Learn"
              title="What Is a QR Code?"
              subtitle="A simple guide to QR codes — what they are, how they work, and why they matter."
            />

            <div className="space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
              <p>
                A QR code (Quick Response code) is a square barcode that stores information. When you scan it with your phone camera, it opens a website, connects to WiFi, makes a payment, or shows contact details — instantly.
              </p>
              <p>
                QR codes were invented in 1994 by a Japanese company called Denso Wave. They were originally used to track car parts in factories. Today, you see QR codes everywhere — on restaurant menus, business cards, product packaging, event tickets, and payment apps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
                <Card className="border-border/40">
                  <CardContent className="p-4">
                    <h4 className="text-sm font-bold text-foreground mb-2">Static QR Codes</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      The data inside a static QR code is fixed. Once you create it, the content cannot be changed. Static QR codes are best for WiFi passwords, contact details, and permanent links.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardContent className="p-4">
                    <h4 className="text-sm font-bold text-foreground mb-2">How QR Codes Work</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      A QR code stores data as black and white squares in a grid pattern. Your phone camera reads these squares and decodes the information. Error correction lets QR codes work even when partially damaged.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-foreground pt-2">Common QR Code Uses</h3>
              <ul className="space-y-2">
                {[
                  'Website links — Scan to open a webpage without typing',
                  'WiFi sharing — Let guests connect to your WiFi instantly',
                  'UPI payments — Accept digital payments by scanning',
                  'Business cards — Share your contact info with one scan',
                  'Restaurant menus — Show your menu on phones',
                  'Event tickets — Scan to enter events and venues',
                  'Product info — Show details, reviews, and origin',
                  'App downloads — Link directly to app stores',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <p className="pt-2">
                QREndless PRO lets you create all of these QR code types and 1,400+ more — completely free, right in your browser. No sign-up needed, no watermarks, and no data ever leaves your device.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 7: FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        {/* Decorative elements */}
        {!isMobile && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-primary/5 blur-3xl" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={vpSimple}
              transition={{ duration: 0.5 }}
            >
              <Badge className="bg-white/15 text-white/90 border-white/20 gap-1.5 mb-3 sm:mb-4 backdrop-blur-sm text-[10px] sm:text-[11px] min-h-[32px]">
                <Zap className="h-3 w-3" />
                Start Creating — It&apos;s Free
              </Badge>

              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                Ready to Create Your QR Code?
              </h2>
              <p className="mt-2 sm:mt-3 text-sm sm:text-base text-white/80 max-w-lg mx-auto">
                No sign-up. No limits. No cost. Create any QR code free in your browser.
              </p>

              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-center gap-3">
                <Button
                  size="lg"
                  onClick={handleGetStarted}
                  className="h-12 sm:h-13 px-8 text-sm sm:text-base font-semibold bg-white text-primary hover:bg-white/90 shadow-lg shadow-black/20 rounded-xl active:scale-95 transition-transform"
                >
                  <QrCode className="h-5 w-5 mr-2" />
                  Create QR Code Now
                </Button>
                <Button
                  size="lg"
                  onClick={() => setMode('bulk')}
                  className="h-12 sm:h-13 px-6 text-sm sm:text-base font-medium bg-transparent border-2 border-white/30 text-white hover:bg-white/15 hover:border-white/50 rounded-xl active:scale-95 transition-all"
                >
                  <Layers className="h-4.5 w-4.5 mr-2" />
                  Try Bulk Mode
                </Button>
              </div>

              {/* Trust line */}
              <div className="mt-5 sm:mt-6 flex flex-col items-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-4 text-[10px] sm:text-[11px] text-white/70">
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No signup
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No watermarks
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No data collection
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-white/60">
                  Need many codes at once? Try our <button onClick={() => setMode('bulk')} className="text-white/90 underline underline-offset-2 hover:text-white transition-colors">Free Bulk QR Code Maker</button>
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Premium AdSense-Approval Footer */}
      <PremiumFooter />
    </div>
  );
}

// ─── Reusable Section Header ────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <Badge
        variant="secondary"
        className="mb-2 sm:mb-3 text-[10px] sm:text-[10px] font-medium gap-1 px-2.5 py-0.5"
      >
        {badge}
      </Badge>
      <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
