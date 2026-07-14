'use client';

import { useEffect } from 'react';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { motion } from 'framer-motion';
import { RestyleApp } from '@/components/qr/RestyleApp';
import { useRestyleStore } from '@/lib/restyle-store';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Palette,
  Upload,
  Pipette,
  Zap,
  Wrench,
  QrCode,
  Shield,
  CheckCircle2,
  Sparkles,
  Type,
  Link2,
  User,
  Wifi,
  ArrowRight,
  Copy,
  Download,
  Lock,
  Globe,
  ScanLine,
  Layers,
  Braces,
  Plus,
} from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── SEO Meta Tags ──────────────────────────────────────────────────────────

function RestyleMetaTags() {
  useEffect(() => {
    const title = 'Free QR Restyle Tool — Extract Style, Change Data | QREndless PRO';
    const description =
      'Upload any styled QR code, automatically extract its colors and data, then generate a new QR with your own content keeping the original style. 100% browser-based, free.';

    document.title = title;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);
  }, []);

  return null;
}

// ─── Animation Variants ─────────────────────────────────────────────────────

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

// ─── Hero Section ───────────────────────────────────────────────────────────

function HeroSection() {
  const setMode = useModeStore((s) => s.setMode);
  const vp = useInViewViewport({ once: true });

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to py-16 sm:py-20 lg:py-24">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center">
        <motion.div
          initial="visible"
          whileInView="visible"
          viewport={vp}
          variants={staggerContainer}
        >
          <motion.div variants={fadeUp} custom={0} className="mb-4">
            <Badge className="bg-white/15 text-white border-white/25 gap-1 backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              New Tool
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            custom={1}
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4"
          >
            QR Restyle
            <span className="block text-lg sm:text-xl lg:text-2xl font-semibold text-white/80 mt-2">
              Extract Style · Change Data · Keep the Look
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            custom={2}
            className="text-sm sm:text-base text-white/85 max-w-2xl mx-auto leading-relaxed mb-6"
          >
            Upload any styled or branded QR code. We automatically detect its colors and decode its data.
            Then generate a new QR with your own content — keeping the original visual style.
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {[
              { icon: Pipette, label: 'Auto Color Extract' },
              { icon: Zap, label: 'Quick Modes' },
              { icon: Wrench, label: 'Custom Schema' },
              { icon: Shield, label: '100% Private' },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-[11px] sm:text-[11px] font-medium bg-white/10 text-white/90 border border-white/15 backdrop-blur-sm">
                <Icon className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                {label}
              </span>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} custom={4}>
            <button
              onClick={() => {
                setMode('restyle');
                requestAnimationFrame(() => {
                  const scrollable = document.querySelector('.overflow-y-auto');
                  if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                });
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 sm:py-3 rounded-xl bg-white text-primary font-bold text-sm shadow-lg shadow-black/10 hover:bg-white/90 transition-all active:scale-95 min-h-[44px]"
            >
              <Palette className="h-4 w-4" />
              Start Restyling
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── How It Works ───────────────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true });
  const steps = [
    {
      num: '1',
      icon: Upload,
      title: 'Upload Any QR',
      desc: 'Drag & drop or paste any QR code image — colored, branded, or styled.',
    },
    {
      num: '2',
      icon: Pipette,
      title: 'Auto-Extract Style',
      desc: 'We detect foreground/background colors and decode the QR data instantly.',
    },
    {
      num: '3',
      icon: Palette,
      title: 'Customize & Generate',
      desc: 'Change the data, tweak colors, pick dot styles, and generate a new QR.',
    },
  ];

  return (
    <section className="py-12 sm:py-16 bg-background">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center mb-8">
          <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 mb-3">
            <Zap className="h-3 w-3" />
            3 Simple Steps
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">How QR Restyle Works</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              variants={fadeUp}
              custom={i}
            >
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-card h-full">
                <CardContent className="p-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-white font-bold text-lg shrink-0 shadow-md mx-auto mb-4">
                    {step.num}
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 flex items-center justify-center mx-auto mb-3">
                    <step.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground mb-2">{step.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Smart Color Extraction ─────────────────────────────────────────────────

function ColorExtractionSection() {
  return (
    <section className="py-12 sm:py-16 bg-muted/20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div>
            <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 mb-3">
              <Pipette className="h-3 w-3" />
              Smart Detection
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-4">Automatic Color Extraction</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Our engine samples the QR code image to detect foreground and background colors with high accuracy.
              No manual color picking needed — just upload and go.
            </p>
            <ul className="space-y-2">
              {[
                'Detects foreground (dark module) color',
                'Detects background (quiet zone) color',
                'Auto-syncs detected colors to the new QR',
                'Override detected colors anytime',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span className="text-xs text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Card className="border-0 shadow-lg bg-card">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Uploaded QR</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">Any style or brand colors</p>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <ArrowRight className="h-5 w-5 text-primary/40" />
              </div>
              <div className="flex items-center gap-3">
                <div className="flex -space-x-1">
                  <div className="h-8 w-8 rounded-lg border-2 border-background shadow-sm" style={{ backgroundColor: '#1e7a4e' }} />
                  <div className="h-8 w-8 rounded-lg border-2 border-background shadow-sm" style={{ backgroundColor: '#f0fdf4' }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Colors Detected</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">FG: #1e7a4e · BG: #f0fdf4</p>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <ArrowRight className="h-5 w-5 text-primary/40" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">New QR Generated</p>
                  <p className="text-[11px] sm:text-[10px] text-muted-foreground">Same style, your data</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

// ─── Quick Modes vs Custom Schema ───────────────────────────────────────────

function ModesSection() {
  const vp = useInViewViewport({ once: true });
  return (
    <section className="py-12 sm:py-16 bg-background">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center mb-8">
          <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 mb-3">
            <Layers className="h-3 w-3" />
            80/20 Design
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Two Modes for Every User</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-2xl mx-auto">
            Quick Modes handle 80% of use cases with pre-built forms. Custom Schema handles the remaining 20% with infinite flexibility.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          {/* Quick Modes */}
          <motion.div initial="visible" whileInView="visible" viewport={vp} variants={fadeUp} custom={0}>
            <Card className="border-0 shadow-md bg-card h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                    <Zap className="h-4 w-4 text-white" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">Quick Modes</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                  Pre-built forms for the most common QR types. Auto-filled from the uploaded QR data.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { icon: Link2, label: 'URL' },
                    { icon: Type, label: 'Text' },
                    { icon: User, label: 'vCard' },
                    { icon: Wifi, label: 'WiFi' },
                    { icon: Globe, label: 'Email' },
                    { icon: ScanLine, label: 'Phone' },
                    { icon: Braces, label: 'SMS' },
                  ].map(({ icon: Icon, label }) => (
                    <span key={label} className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 rounded-full text-[11px] sm:text-[10px] font-medium bg-primary/10 text-primary border border-primary/15">
                      <Icon className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
                      {label}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Custom Schema */}
          <motion.div initial="visible" whileInView="visible" viewport={vp} variants={fadeUp} custom={1}>
            <Card className="border-0 shadow-md bg-card h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
                    <Wrench className="h-4 w-4 text-white" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">Custom Schema</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                  Define your own field structure. Add labels and keys, fill in data, and the QR content is auto-compiled. Smart auto-parse for non-standard formats.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 rounded-md bg-muted/30 border border-border/20">
                    <span className="text-[11px] sm:text-[10px] font-semibold text-foreground">Name</span>
                    <span className="text-[11px] sm:text-[9px] font-mono text-muted-foreground/50">name</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 rounded-md bg-muted/30 border border-border/20">
                    <span className="text-[11px] sm:text-[10px] font-semibold text-foreground">VIN</span>
                    <span className="text-[11px] sm:text-[9px] font-mono text-muted-foreground/50">vin</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-[9px] text-primary font-medium">
                    <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> Add unlimited fields
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Use Cases ──────────────────────────────────────────────────────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true });
  const useCases = [
    { icon: Lock, title: 'Re-brand Company QRs', desc: 'Replace outdated URLs in branded QR codes while keeping company colors and style.' },
    { icon: Wifi, title: 'Update WiFi Credentials', desc: 'Change the password in a WiFi QR without redesigning the whole code.' },
    { icon: User, title: 'Clone vCard QRs', desc: 'Copy a colleague\'s styled vCard QR and update it with your own contact details.' },
    { icon: Globe, title: 'Multi-language QR Campaigns', desc: 'Generate QR codes in different languages using the same visual identity.' },
    { icon: Palette, title: 'Style Match Across Assets', desc: 'Ensure all QR codes in a campaign share the exact same color palette.' },
    { icon: Copy, title: 'Batch Template Workflow', desc: 'Use one styled QR as a template, then change the data for each use case.' },
  ];

  return (
    <section className="py-12 sm:py-16 bg-muted/20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center mb-8">
          <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 mb-3">
            <Sparkles className="h-3 w-3" />
            Real-World Uses
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Who Uses QR Restyle?</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {useCases.map((uc, i) => (
            <motion.div
              key={uc.title}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              variants={fadeUp}
              custom={i}
            >
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-card h-full">
                <CardContent className="p-5">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                    <uc.icon className="h-4 w-4 text-primary" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground mb-1.5">{uc.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{uc.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FAQ Section ────────────────────────────────────────────────────────────

function FAQSection() {
  const faqs = [
    {
      q: 'How does the color extraction work?',
      a: 'We sample pixels from the QR code image — specifically from the quiet zone (background) and the finder pattern area (foreground). The average colors are converted to HEX and applied to your new QR automatically.',
    },
    {
      q: 'Can I override the detected colors?',
      a: 'Yes! The detected colors are just a starting point. You can change the foreground, background, dot style, corner style, and error correction level before generating your new QR.',
    },
    {
      q: 'What is the Custom Schema mode?',
      a: 'If your QR data doesn\'t match a standard format (URL, vCard, WiFi, etc.), the tool auto-switches to Custom Schema mode. It splits the data into labeled fields that you can edit individually, then recompiles into a QR string.',
    },
    {
      q: 'Does it work with non-QR barcodes?',
      a: 'The tool is optimized for QR codes. It may work with other 2D barcodes (Data Matrix, Aztec) but the color extraction is designed for QR code layouts.',
    },
    {
      q: 'Is my data safe?',
      a: 'Absolutely. All processing happens in your browser — zero server uploads, zero tracking. Your images and data never leave your device.',
    },
    {
      q: 'Can I download the restyled QR as SVG?',
      a: 'Yes! You can download as PNG or copy the SVG markup to clipboard for use in design tools.',
    },
  ];

  return (
    <section className="py-12 sm:py-16 bg-background">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Frequently Asked Questions</h2>
        </div>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="bg-card border-0 rounded-lg shadow-sm px-4">
              <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline py-3.5">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-xs text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

// ─── Final CTA ──────────────────────────────────────────────────────────────

function FinalCTASection() {
  const setMode = useModeStore((s) => s.setMode);

  return (
    <section className="py-12 sm:py-16 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">Ready to Restyle Your QR Codes?</h2>
        <p className="text-sm text-white/85 mb-6 leading-relaxed">
          Upload any QR, extract its style, and generate a new one with your data. Free, instant, and 100% browser-based.
        </p>
        <button
          onClick={() => {
            setMode('restyle');
            requestAnimationFrame(() => {
              const scrollable = document.querySelector('.overflow-y-auto');
              if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            });
          }}
          className="inline-flex items-center gap-2 px-6 py-3.5 sm:py-3 rounded-xl bg-white text-primary font-bold text-sm shadow-lg shadow-black/10 hover:bg-white/90 transition-all active:scale-95 min-h-[44px]"
        >
          <Palette className="h-4 w-4" />
          Try QR Restyle Now
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function RestyleLandingPage() {
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);

  const isInitialState = !originalImageUrl && !generatedQrDataUrl;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <RestyleMetaTags />
      <div
        className={
          isInitialState
            ? 'shrink-0 flex flex-col'
            : 'h-[calc(100dvh-57px)] shrink-0 flex flex-col'
        }
      >
        <RestyleApp />
      </div>
      {isInitialState && (
        <main>
          <HeroSection />
          <HowItWorksSection />
          <ColorExtractionSection />
          <ModesSection />
          <UseCasesSection />
          <FAQSection />
          <FinalCTASection />
        </main>
      )}
      {isInitialState && <PremiumFooter />}
    </div>
  );
}
