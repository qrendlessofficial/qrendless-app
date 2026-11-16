'use client';

/*
 * BillingLandingPage — same-to-same landing pattern as EnhancerLandingPage
 * (barcode-enhancer): the live tool renders at the top at natural height,
 * then the SEO content sections follow below and the whole page scrolls
 * together inside ContentPageShell (site header + footer included).
 */

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  ScanLine,
  ShoppingCart,
  CreditCard,
  Printer,
  Store,
  QrCode,
  Receipt,
  Package,
  Lock,
  Shield,
  CheckCircle2,
  ArrowRight,
  Globe,
  RefreshCw,
  Monitor,
  Sparkles,
} from '@/components/shared/sprite-icons';
import { staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { ALL_BARCODE_TOOLS } from '@/components/shared/RelatedBarcodeTools';
import ToolMoreNav from '@/components/shared/ToolMoreNav';

const BillingAppClient = dynamic(
  () => import('@/app/barcode-billing-scanner/BillingAppClient'),
  { ssr: true }
);

// ─── Section Header (identical to EnhancerLandingPage) ───────────────────────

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

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Scan Product Barcode',
      description: 'Point the camera at any product barcode — EAN-13, UPC-A, Code 128 and more are detected instantly. No barcode? Type the code manually or pick from saved products.',
      icon: ScanLine,
      details: ['Live camera scanning', 'Instant beep + vibration feedback', 'Manual barcode entry fallback', 'Duplicate scans merge into cart'],
    },
    {
      num: '02',
      title: 'Build the Cart',
      description: 'Every scan adds the item to the cart with quantity, unit price and line total — exactly like a supermarket POS terminal. Adjust quantities with one tap.',
      icon: ShoppingCart,
      details: ['Auto quantity merge', 'Per-item totals updated live', 'Remove or clear items anytime', 'Cart survives page refresh'],
    },
    {
      num: '03',
      title: 'Checkout — Cash or UPI',
      description: 'Review the order, adjust quantities, then accept cash or show the UPI Scan-to-Pay QR. The QR encodes the exact total with your shop UPI ID — any UPI app can pay it.',
      icon: CreditCard,
      details: ['Subtotal, tax & grand total', 'Cash payment flow', 'UPI QR generated from upi:// string', 'Works with GPay, PhonePe, Paytm & more'],
    },
    {
      num: '04',
      title: 'Print the Receipt',
      description: 'One tap prints an 80mm thermal-style receipt with shop details, itemized lines and totals — straight from the browser print dialog to any receipt printer.',
      icon: Printer,
      details: ['80mm thermal receipt layout', 'Shop name, address & phone printed', 'Itemized lines with quantities', 'Print to paper or save as PDF'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Ring Up a Sale in 4 Simple Steps"
        description="From scanning the first barcode to handing over the printed receipt — the full checkout flow takes seconds, entirely in your browser."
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
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to dark:from-primary-gradient-from dark:to-primary-gradient-to" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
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
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-foreground shrink-0" />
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

// ─── Section 2: Billing Features ─────────────────────────────────────────────

function BillingFeaturesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: ScanLine,
      title: 'Camera Barcode Scanning',
      description:
        'Uses your device camera with a fast in-browser decoder. Scan retail barcodes to add products to the cart — the same workflow as handheld POS scanners, no hardware needed.',
      details: ['EAN-13, EAN-8, UPC-A, UPC-E', 'Code 128, Code 39, ITF, Codabar', 'Flashlight toggle for dark stores', 'Manual code entry fallback'],
      badges: ['Live Camera', 'Multi-Format', 'Beep Feedback'],
    },
    {
      icon: ShoppingCart,
      title: 'Smart Cart & Totals',
      description:
        'Scanned items merge into a live cart with quantity steppers and per-line totals. Subtotal, tax and grand total are computed exactly like the original billing app.',
      details: ['Quantity merge on duplicate scans', 'Per-item line totals', 'Subtotal → tax → grand total', 'Clear cart or remove single items'],
      badges: ['Live Totals', 'Tax Aware', 'One-Tap Edit'],
    },
    {
      icon: QrCode,
      title: 'UPI Scan-to-Pay QR',
      description:
        'Enter your shop UPI ID once and every checkout generates a payment QR encoding the exact amount. Customers scan with any UPI app — money lands in your account directly.',
      details: ['upi:// payment string', 'Exact amount pre-filled', 'Shop UPI ID saved once', 'Any UPI app compatible'],
      badges: ['upi:// Standard', 'Exact Amount', 'All UPI Apps'],
    },
    {
      icon: Receipt,
      title: '80mm Thermal Receipts',
      description:
        'Print itemized receipts through the standard browser print dialog — perfect for 80mm thermal printers, or save receipts as PDF for digital records.',
      details: ['Shop header with address & phone', 'Itemized lines with qty & price', 'Totals, tax and footer message', 'Paper or PDF output'],
      badges: ['80mm Layout', 'PDF Export', 'Branded'],
    },
    {
      icon: Package,
      title: 'Product Management',
      description:
        'Add, edit and delete products with barcode, name, price and details. Scan-ready — saved products are found instantly when their barcode comes up.',
      details: ['Full add / edit / delete flow', 'Barcode & price validation', 'Search your catalog', 'Instant cart integration'],
      badges: ['CRUD', 'Validated', 'Searchable'],
    },
    {
      icon: Store,
      title: 'Shop Details & Settings',
      description:
        'Configure your shop name, address, phone, UPI ID and receipt footer once — every receipt and payment QR uses them automatically from then on.',
      details: ['Shop profile saved on device', 'UPI ID for payment QRs', 'Custom receipt footer text', 'Persistent across sessions'],
      badges: ['Shop Profile', 'UPI Ready', 'Persistent'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="features">
      <SectionHeader
        badge="Features"
        title="Everything a Counter-Top POS Needs"
        description="A complete point-of-sale workflow — scanning, cart, payments, receipts and catalog — converted screen-for-screen from the original Flutter billing app."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <motion.div key={feature.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground leading-snug">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                  <ul className="space-y-1.5">
                    {feature.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-foreground shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 mt-auto">
                    {feature.badges.map((badge) => (
                      <Badge
                        key={badge}
                        variant="outline"
                        className="text-xs border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
                      >
                        {badge}
                      </Badge>
                    ))}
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

// ─── Section 3: Security & Privacy ───────────────────────────────────────────

function SecuritySection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const items = [
    {
      icon: Lock,
      title: '100% On-Device Storage',
      description: 'Products, shop details and cart live in your browser local storage — the same offline-first model as the original Hive database. Nothing is transmitted.',
    },
    {
      icon: Shield,
      title: 'No Server Uploads',
      description: 'Barcodes are decoded inside your browser tab. Product data, prices and payment QRs never leave your device — there is no backend to leak them.',
    },
    {
      icon: Globe,
      title: 'Works Offline',
      description: 'Once the page is loaded, scanning, billing and receipt printing keep working without an internet connection. Ideal for market stalls and weak-signal shops.',
    },
    {
      icon: RefreshCw,
      title: 'Refresh-Proof Data',
      description: 'Close the tab, refresh, or come back tomorrow — your catalog, shop profile and last cart are restored automatically from local storage.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="security">
      <SectionHeader
        badge="Privacy & Security"
        title="Your Shop Data Never Leaves Your Device"
        description="No account, no cloud, no tracking — the entire POS runs locally in your browser."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: Use Cases (gradient band, same style as enhancer) ────────────

function UseCasesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cases = [
    {
      icon: ShoppingCart,
      title: 'Kirana & Retail Shops',
      description: 'Turn any phone or tablet at the counter into a barcode-billing terminal with UPI payments and printed receipts.',
    },
    {
      icon: Store,
      title: 'Cafés & Food Counters',
      description: 'Build quick product lists for menu items, bill customers in seconds, and print or share receipts instantly.',
    },
    {
      icon: Package,
      title: 'Market Stalls & Pop-Ups',
      description: 'No POS hardware needed — scan, bill and accept UPI payments even with no signal, fully offline.',
    },
    {
      icon: Monitor,
      title: 'Home & Small Business',
      description: 'Track products, prices and sales on a spare laptop or tablet — a zero-cost POS that stays private.',
    },
  ];

  return (
    <section id="use-cases" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="mx-auto"
      >
        <div className="text-center mb-12 sm:mb-16">
          <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/10 text-white">
            Use Cases
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Built for Every Counter
          </h2>
          <p className="text-white/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            One browser tab replaces a full billing terminal — anywhere you sell, it bills.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cases.map((c) => {
            const Icon = c.icon;
            return (
              <motion.div key={c.title} variants={staggerChild}>
                <div className="h-full rounded-2xl bg-white/10 backdrop-blur-sm p-6 flex flex-col gap-3 hover:bg-white/15 transition-colors">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 shrink-0">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{c.title}</h3>
                  <p className="text-sm text-white/80 leading-relaxed">{c.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}

// ─── Section 5: FAQ ──────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'Is the barcode billing scanner free to use?',
      a: 'Yes — 100% free with no signup, no watermark and no usage limits. Open the page and start billing immediately.',
    },
    {
      q: 'Does it work offline?',
      a: 'Yes. After the page loads, scanning, cart, checkout, UPI QR generation and receipt printing all work without an internet connection. Your data is stored locally on the device.',
    },
    {
      q: 'What barcode types can the camera scanner read?',
      a: 'The in-browser decoder reads common retail symbologies including EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF and Codabar. If a code will not scan, you can type it manually.',
    },
    {
      q: 'Is my product or sales data uploaded anywhere?',
      a: 'No. Everything — products, shop details, cart and receipts — is stored in your browser local storage on your own device. There are no accounts and no servers holding your data.',
    },
    {
      q: 'How does the UPI Scan-to-Pay QR work?',
      a: 'Save your shop UPI ID in Shop Details once. At checkout the app builds a standard upi:// payment string with the exact grand total and renders it as a QR code. Customers scan it with any UPI app — GPay, PhonePe, Paytm, BHIM — and the amount is pre-filled.',
    },
    {
      q: 'Can I print real thermal receipts?',
      a: 'Yes. Print Receipt opens the browser print dialog with an 80mm thermal-style layout. With an 80mm receipt printer connected to your device, choose the printer and it prints like a real POS receipt. You can also save receipts as PDF.',
    },
    {
      q: 'Can I add my own products with prices?',
      a: 'Yes. Product Management lets you add, edit and delete products with barcode, name and price. Saved products are matched instantly when their barcode is scanned at the counter.',
    },
    {
      q: 'Will my data survive a page refresh or browser restart?',
      a: 'Yes. Products, shop details and the current cart are persisted in local storage and restored automatically when you return — just like the Hive database in the original app.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about the browser-based barcode billing scanner."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Final CTA (gradient band) ────────────────────────────────────

function FinalCTASection() {
  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="mx-auto text-center max-w-3xl">
        <Badge variant="outline" className="mb-4 px-3 py-1 text-xs font-medium border-0 bg-white/10 text-white">
          <Sparkles className="h-3.5 w-3.5 mr-1.5 inline" />
          Free Forever
        </Badge>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
          Turn Your Browser Into a Billing Terminal
        </h2>
        <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-8">
          Scan barcodes, build carts, accept cash or UPI, and print receipts — all free, all offline, all on your device.
        </p>
        <a
          href="#billing-tool"
          className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 text-sm font-bold text-foreground shadow-lg hover:shadow-xl transition-shadow"
        >
          Start Billing Now
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}

// ─── Default export: tool at top + landing content below ─────────────────────

export default function BillingLandingPage() {
  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* Live billing POS tool — natural height, scrolls together with the page */}
      <div id="billing-tool" className="shrink-0 flex flex-col" data-scroll-pass>
        <BillingAppClient />
      </div>

      {/* ─── SEO Hero heading ─── Rendered as <h2>; the page's sr-only <h1> is
          server-rendered in page.tsx (same outline as the enhancer page). */}
      <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
        <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-foreground mb-3">
            Free Barcode Billing Scanner Online
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Scan product barcodes to build a cart, accept cash or UPI Scan-to-Pay, and print 80mm thermal-style receipts — 100% in your browser, offline-first, nothing uploaded.
          </p>
        </div>
      </section>

      <HowItWorksSection />
      <BillingFeaturesSection />
      <SecuritySection />
      <UseCasesSection />
      <FAQSection />
      <ToolMoreNav tools={ALL_BARCODE_TOOLS} currentHref="/barcode-billing-scanner/" family="Barcode Tools" />
      <FinalCTASection />

      <PremiumFooter />
    </div>
  );
}
