'use client';

/**
 * ExpiryCheckerLandingPage — Landing page for QR Expiry Checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Follows the SAME structure as ScannerLandingPage, EnhancerLandingPage, etc.
 * - Scrollable container
 * - Tool embed
 * - Hero header with badge
 * - How It Works (4 steps)
 * - Features grid
 * - Use Cases
 * - FAQ with JSON-LD
 * - SEO content
 */

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import Link from 'next/link';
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
  CheckCircle,
  Search,
  Link2,
  FileImage,
  Globe,
  Lock,
  Zap,
  Eye,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

const QRExpiryChecker = dynamic(() => import('@/components/qr/QRExpiryChecker'));

// ─── JSON-LD Structured Data ──────────────────────────────────────────────────
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Does this tool upload my QR code to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The QR code image is processed entirely in your browser using JavaScript. No image data is sent to any server. Your QR code never leaves your device.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can this tool tell me when my dynamic QR code will expire?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working.',
      },
    },
    {
      '@type': 'Question',
      name: 'What types of QR codes never expire?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Static QR codes never expire. These include WiFi QR codes, contact QR codes, text QR codes, and direct URL QR codes where the full URL is encoded in the QR pattern.',
      },
    },
    {
      '@type': 'Question',
      name: 'My QR code is dynamic and expired. What do I do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'If your dynamic QR code has expired, you need to create a new QR code. Use a static QR code generator to create a QR code that will never expire.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool accepts PNG, JPG, WebP, SVG, and PDF files. All processing happens in your browser — no file is uploaded to any server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All processing happens in your browser. Sensitive data like phone numbers, email addresses, and WiFi passwords are automatically masked in the results to protect your privacy.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I know if my QR code is static or dynamic?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your QR code image to this tool. It decodes the data and checks if it contains a direct URL, WiFi string, or text (static) or a short redirect URL from a QR service like bit.ly or qrco.de (dynamic).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I check multiple QR codes at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Currently the tool checks one QR code at a time. After checking, click "Check Another QR Code" to upload a new one.',
      },
    },
  ],
};

const howToJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to Check if a QR Code Expires',
  step: [
    { '@type': 'HowToStep', position: 1, name: 'Upload your QR code image', text: 'Click the upload area and select a PNG, JPG, WebP, SVG, or PDF file containing a QR code.' },
    { '@type': 'HowToStep', position: 2, name: 'Wait for decoding', text: 'The tool decodes the QR code in your browser using JavaScript. No data is sent to any server.' },
    { '@type': 'HowToStep', position: 3, name: 'Review the results', text: 'The tool shows the QR type, decoded content, and whether it is static (never expires) or dynamic (may expire).' },
    { '@type': 'HowToStep', position: 4, name: 'Check URL reachability', text: 'If the QR code contains a URL, the tool checks if the URL is currently reachable.' },
  ],
};

// ─── Hero Section ─────────────────────────────────────────────────────────────
function HeroSection() {
  return (
    <div className="text-center mb-8 sm:mb-12">
      <Badge variant="secondary" className="mb-3 text-[10px] sm:text-xs">
        <Shield className="h-3 w-3 mr-1" />
        100% Browser-Based
      </Badge>
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
        QR Code Expiry Checker
      </h1>
      <p className="mt-2 sm:mt-3 text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        Upload any QR code image to check if it is static (never expires) or dynamic (may expire). Instant results, no sign-up, your image never leaves your device.
      </p>
    </div>
  );
}

// ─── How It Works ─────────────────────────────────────────────────────────────
const STEPS = [
  { icon: Upload, title: 'Upload QR Code', desc: 'Select any QR code image — PNG, JPG, WebP, SVG, or PDF. Drag and drop or click to browse.' },
  { icon: Search, title: 'Decode in Browser', desc: 'The tool reads the QR code data entirely in your browser. No image is uploaded to any server.' },
  { icon: CheckCircle, title: 'See the Results', desc: 'Get instant results: QR type, decoded content, and whether it is static or dynamic.' },
  { icon: Globe, title: 'URL Reachability', desc: 'If the QR code contains a URL, the tool checks if the URL is currently working.' },
];

function HowItWorks() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        Check Your QR Code in 4 Simple Steps
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <Card key={i} className="border-border/40">
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 mb-3">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    {i + 1}
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground">{step.title}</h3>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

// ─── Features ─────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Shield, title: 'Static vs Dynamic', desc: 'Detects whether your QR code stores data directly (static) or uses a redirect service (dynamic).' },
  { icon: Globe, title: 'URL Reachability', desc: 'Checks if the URL in your QR code is currently working or has expired.' },
  { icon: Lock, title: 'PII Masking', desc: 'Passwords, phone numbers, and emails are automatically masked in results for privacy.' },
  { icon: FileImage, title: '5 Format Support', desc: 'Accepts PNG, JPG, WebP, SVG, and PDF — all common image formats.' },
  { icon: Zap, title: 'Instant Results', desc: 'Decoding happens in milliseconds. No waiting, no loading screens.' },
  { icon: Eye, title: '10+ QR Types', desc: 'Detects WiFi, Contact, Phone, Email, SMS, URL, Dynamic URL, Location, Crypto, and more.' },
];

function FeaturesSection() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        Powerful Features for QR Code Checking
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {FEATURES.map((feature, i) => {
          const Icon = feature.icon;
          return (
            <Card key={i} className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{feature.title}</h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{feature.desc}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

// ─── Use Cases ────────────────────────────────────────────────────────────────
const USE_CASES = [
  { title: 'Print Audit', desc: 'Check QR codes before printing to avoid expensive reprints.' },
  { title: 'Event Tickets', desc: 'Verify that event ticket QR codes will not expire before the event.' },
  { title: 'Product Packaging', desc: 'Ensure packaging QR codes will work for the product lifetime.' },
  { title: 'Competitor Research', desc: 'Check if competitor QR codes are static or dynamic.' },
  { title: 'Menu QR Codes', desc: 'Verify restaurant menu QR codes are static and permanent.' },
  { title: 'Business Cards', desc: 'Confirm business card QR codes will never expire.' },
];

function UseCasesSection() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        When to Use the QR Expiry Checker
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {USE_CASES.map((uc, i) => (
          <Card key={i} className="border-border/40">
            <CardContent className="p-4">
              <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{uc.title}</h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{uc.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const FAQS = [
  { q: 'Does this tool upload my QR code to a server?', a: 'No. The QR code image is processed entirely in your browser using JavaScript. No image data is sent to any server. Your QR code never leaves your device.' },
  { q: 'Can this tool tell me when my dynamic QR code will expire?', a: 'It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working.' },
  { q: 'What types of QR codes never expire?', a: 'Static QR codes never expire. These include WiFi QR codes, contact QR codes, text QR codes, and direct URL QR codes where the full URL is encoded in the QR pattern. Create free static QR codes with QREndlessPro\'s QR Generator.' },
  { q: 'My QR code is dynamic and expired. What do I do?', a: 'If your dynamic QR code has expired, you need to create a new QR code. Use QREndlessPro\'s free QR generator to create a static QR code that will never expire. If the old QR code image is blurry, run it through the QR Enhancer first.' },
  { q: 'What image formats are supported?', a: 'The tool accepts PNG, JPG, WebP, SVG, and PDF files. All processing happens in your browser — no file is uploaded to any server.' },
  { q: 'Is my data safe?', a: 'Yes. All processing happens in your browser. Sensitive data like phone numbers, email addresses, and WiFi passwords are automatically masked in the results to protect your privacy.' },
];

function FAQSection() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        Frequently Asked Questions
      </h2>
      <Accordion type="single" collapsible className="max-w-2xl mx-auto">
        {FAQS.map((faq, i) => (
          <AccordionItem key={i} value={`item-${i}`}>
            <AccordionTrigger className="text-sm sm:text-base font-semibold text-foreground text-left">
              {faq.q}
            </AccordionTrigger>
            <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {faq.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

// ─── Benefits Section ────────────────────────────────────────────────────────
const BENEFITS = [
  { icon: Shield, title: 'Avoid Costly Reprints', desc: 'Printing 10,000 product labels with a dynamic QR code that expires in 6 months costs thousands to replace. Check before you print and use static codes for permanent materials.' },
  { icon: CheckCircle, title: 'Verify Before Launch', desc: 'Before launching a marketing campaign, check that your QR codes will work for the entire campaign duration. Static codes are permanent; dynamic codes depend on the service.' },
  { icon: Lock, title: 'Complete Privacy', desc: 'Your QR code image is processed entirely in your browser. No data is uploaded to any server. Sensitive information is automatically masked in the results.' },
  { icon: Zap, title: 'Instant Results', desc: 'No waiting, no sign-up, no loading bars. Upload your QR code and get results in milliseconds. The tool decodes and analyzes in real time.' },
  { icon: Globe, title: 'Works on Any Device', desc: 'The tool runs in your browser on any device — phone, tablet, or computer. No app to install, no software to download. Just open the page and upload.' },
  { icon: Eye, title: 'Transparent Analysis', desc: 'See exactly what data is stored in your QR code. The tool shows the decoded content, QR type, and expiry risk so you can make informed decisions.' },
];

function BenefitsSection() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        Why Check Your QR Code Expiry?
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {BENEFITS.map((benefit, i) => {
          const Icon = benefit.icon;
          return (
            <Card key={i} className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{benefit.title}</h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{benefit.desc}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

// ─── Comparison Table ─────────────────────────────────────────────────────────
function ComparisonSection() {
  return (
    <section className="mt-8 sm:mt-12">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6 text-center">
        Static vs Dynamic QR Codes — What is the Difference?
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm border border-border/30 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-muted/50">
              <th className="text-left p-3 text-foreground font-semibold">Feature</th>
              <th className="text-left p-3 text-foreground font-semibold">Static QR Code</th>
              <th className="text-left p-3 text-foreground font-semibold">Dynamic QR Code</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            <tr>
              <td className="p-3 text-muted-foreground">Expiration</td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400 font-medium">Never expires</td>
              <td className="p-3 text-amber-600 dark:text-amber-400 font-medium">May expire</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Data storage</td>
              <td className="p-3 text-foreground">Stored in QR pattern</td>
              <td className="p-3 text-foreground">Stored on server</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Edit after printing</td>
              <td className="p-3 text-red-500">Cannot edit</td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400">Can edit destination</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Scan tracking</td>
              <td className="p-3 text-red-500">Not available</td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400">Available</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Cost</td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400 font-medium">Free forever</td>
              <td className="p-3 text-amber-600 dark:text-amber-400">Subscription required</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Best for</td>
              <td className="p-3 text-foreground">WiFi, contacts, permanent links</td>
              <td className="p-3 text-foreground">Campaigns, A/B testing</td>
            </tr>
            <tr>
              <td className="p-3 text-muted-foreground">Internet required</td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400">Works offline</td>
              <td className="p-3 text-red-500">Requires internet</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ─── SEO Content ──────────────────────────────────────────────────────────────
function SEOContent() {
  return (
    <section className="mt-8 sm:mt-12 max-w-2xl mx-auto">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4">
        How the QR Code Expiry Checker Works
      </h2>
      <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
        <p>
          This tool reads the data stored inside any QR code image and tells you whether it is a <strong className="text-foreground">static QR code</strong> (which never expires) or a <strong className="text-foreground">dynamic QR code</strong> (which may expire if the service subscription ends). Everything runs in your browser — no image is uploaded to any server.
        </p>
        <p>
          <strong className="text-foreground">Static QR codes</strong> store the data directly inside the QR pattern. They never expire because the data is permanent. Examples: WiFi QR, contact QR, plain text QR, direct URL QR.
        </p>
        <p>
          <strong className="text-foreground">Dynamic QR codes</strong> store a short redirect URL instead of the real data. The redirect service controls where the QR code points. If the service shuts down or the subscription ends, the QR code stops working.
        </p>
        <p>
          The tool also checks <strong className="text-foreground">URL reachability</strong> — if your QR code contains a URL, it sends a request to check if the URL is currently working. This helps you identify QR codes that have already expired.
        </p>
        <p>
          For sensitive data like phone numbers, email addresses, and WiFi passwords, the tool automatically <strong className="text-foreground">masks the content</strong> in the results. This protects your privacy when checking QR codes in public or sharing results with others.
        </p>
        <p>
          Create free static QR codes that never expire with <Link href="/qr-generator/" className="text-primary underline">QREndlessPro&apos;s QR Generator</Link>. If your old QR code image is blurry or low quality, fix it first with the <Link href="/qr-enhancer/" className="text-primary underline">QR Enhancer</Link>. You can also <Link href="/qr-decoder/" className="text-primary underline">decode any QR code</Link> to see its full content.
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ExpiryCheckerLandingPage() {
  return (
    <div className="h-full overflow-y-auto overscroll-y-contain" style={{ touchAction: 'pan-y' }}>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* Hero */}
        <HeroSection />

        {/* The Tool */}
        <QRExpiryChecker />

        {/* How It Works */}
        <HowItWorks />

        {/* Benefits */}
        <BenefitsSection />

        {/* Features */}
        <FeaturesSection />

        {/* Comparison Table */}
        <ComparisonSection />

        {/* Use Cases */}
        <UseCasesSection />

        {/* FAQ */}
        <FAQSection />

        {/* SEO Content */}
        <SEOContent />

        {/* CTA */}
        <section className="mt-8 sm:mt-12 text-center">
          <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/5 p-6 sm:p-8">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-2">
              Need a QR Code That Never Expires?
            </h2>
            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
              Create free static QR codes with QREndlessPro. No sign-up, no watermarks, no expiration.
            </p>
            <Link
              href="/qr-generator/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              Create Free QR Code
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
