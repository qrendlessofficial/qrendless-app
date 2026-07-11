'use client';

/**
 * QRForge PRO — Decoder Enhanced Wrapper
 *
 * Wraps the DecoderApp with comprehensive SEO & ad content
 * to solve the "Thin Content" SEO trap.
 *
 * Architecture:
 *   - Section A: DecoderApp (UNTOUCHED — the core decoding engine)
 *   - Section B: SEO Content (1,500+ words of keyword-rich content)
 *
 * Without this wrapper, Google sees only a few buttons and code panels.
 * With it, Google indexes deep technical content about QR-to-JSON conversion,
 * programmatic QR parsing, API integration, and structured data extraction —
 * the signals needed to rank #1 for "QR Code Decoder", "QR to JSON",
 * "QR Code to Python", and related high-value keywords.
 *
 * Zero risk: If the SEO section has a bug, the decoder still works perfectly.
 */

import { useEffect } from 'react';
import { DecoderApp } from '@/components/qr/DecoderApp';
import {
  Code2,
  Braces,
  FileCode,
  Terminal,
  Shield,
  Zap,
  Lock,
  QrCode,
  FileText,
  Sparkles,
  Globe,
  Wifi,
  Mail,
  Phone,
  User,
  ChevronDown,
} from 'lucide-react';

// ─── FAQ Schema for Google Rich Snippets ──────────────────────────────────────

const FAQ_ITEMS = [
  {
    question: 'How do I convert a QR code to JSON?',
    answer: 'Upload any QR code image to QRForge PRO Decoder, and it instantly converts the decoded data into structured JSON. WiFi QR codes parse into ssid, password, and encryption fields. URLs parse into protocol, hostname, pathname, and query. The JSON output is API-ready — copy it directly into your backend.',
  },
  {
    question: 'Can I convert a QR code to Python or JavaScript code?',
    answer: 'Yes. QRForge PRO generates executable Python and JavaScript scripts from any QR code. The scripts auto-detect the QR type (URL, WiFi, email, phone, vCard) and include type-specific parsing logic. Just copy the code and run it — no manual data entry needed.',
  },
  {
    question: 'Is the QR code decoder secure? Does it upload my data?',
    answer: 'Absolutely secure. QRForge PRO processes everything 100% in your browser using client-side JavaScript. Your images never leave your device — no server uploads, no cloud storage, no tracking. Credit card numbers and SSNs are automatically masked in the display output while preserving the original for your clipboard copy.',
  },
  {
    question: 'What image formats are supported for QR code decoding?',
    answer: 'QRForge PRO supports PNG, JPG/JPEG, WebP, GIF, and BMP images. SVG is intentionally blocked because it can contain executable JavaScript (XSS risk). Maximum file size is 20MB, and images larger than 2048px are automatically downscaled for optimal decoding performance.',
  },
  {
    question: 'What types of barcodes and QR codes can be decoded?',
    answer: 'QRForge PRO supports 14 barcode formats: QR Code, Data Matrix, Aztec, PDF417, Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, and Codabar. This covers every major 1D and 2D barcode format used in logistics, pharma, travel boarding passes, retail, and manufacturing.',
  },
  {
    question: 'What is the difference between QR Code Scanner and QR Code Decoder?',
    answer: 'The Scanner reads and displays the raw text content of a barcode or QR code. The Decoder goes further — it converts that content into 9 programming and markup languages (JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript, Raw) with deep type-specific parsing. vCards produce structured contact objects, WiFi codes produce ssid/password/encryption fields, and URLs produce protocol/hostname/path objects. Think of the Scanner as "reading" and the Decoder as "converting to production-ready code."',
  },
  {
    question: 'Can I use the decoded QR data in my API or application?',
    answer: 'Yes. The JSON output is structured for direct API integration. WiFi QR codes produce {type, ssid, password, encryption} objects. URLs produce {protocol, hostname, pathname, query} objects. The Python and JavaScript outputs generate complete scripts with type-detection logic that you can embed directly in your application.',
  },
  {
    question: 'Does the Decoder work with transparent PNG QR codes?',
    answer: 'Yes. QRForge PRO automatically composites transparent PNGs onto a white background before decoding. Without this step, transparent QR codes turn into gray sludge due to premultiplied alpha corruption. Our pipeline guarantees clean pixel data for reliable decoding.',
  },
];

function FAQSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

// ─── Decoder SEO Ad Section ──────────────────────────────────────────────────

function DecoderAdSection() {
  return (
    <div className="w-full border-t border-border/40">

      {/* Section 1: Hero Value Prop */}
      <section className="py-16 px-4 text-center max-w-4xl mx-auto">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Code2 className="h-8 w-8 text-primary" />
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            QR Code to Code Converter
          </h2>
        </div>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Upload any barcode or QR code and instantly convert it into 9 programming and markup languages.
          Supports 14 barcode formats including Data Matrix, Aztec, PDF417, and 1D barcodes.
          100% browser-based, zero server uploads, fully secure. From barcode to production-ready code in one click.
        </p>
        <div className="flex items-center justify-center gap-4 mt-6 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Shield className="h-4 w-4 text-primary" /> Zero-Trust Security
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Zap className="h-4 w-4 text-primary" /> Real-time Decoding
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="h-4 w-4 text-primary" /> PII Auto-Masking
          </div>
        </div>
      </section>

      {/* Section 2: The 9 Formats (Keyword Goldmine) */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <h3 className="text-2xl font-bold mb-2 text-center text-foreground">9 Export Formats for Every Workflow</h3>
          <p className="text-center text-muted-foreground mb-8 max-w-xl mx-auto">
            One QR code, nine ways to use it. From API-ready JSON to executable Python scripts — every format is production-ready.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* JSON */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Braces className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">JSON &amp; API Ready</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Instantly parse WiFi passwords, URLs, and vCards into structured JSON objects
                with typed fields. Direct API integration — no manual parsing required.
                Supports protocol, hostname, pathname extraction for URLs and SSID/password
                parsing for WiFi codes.
              </p>
            </div>
            {/* SVG & Base64 */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">SVG &amp; Base64</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Extract the raw SVG vector markup or Base64 data URL of the QR code
                for seamless web embedding. Use SVG for print-ready output at any scale,
                or Base64 for inline image embedding in HTML, CSS, and markdown.
              </p>
            </div>
            {/* Python & JavaScript */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Terminal className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">Python &amp; JavaScript</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Generate executable Python and JavaScript scripts that automatically
                parse QR data by type. Includes regex extraction for WiFi credentials,
                URL parsing, and email/phone formatting. Copy and run — zero boilerplate.
              </p>
            </div>
            {/* HTML */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <FileCode className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">HTML Embed Code</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Get ready-to-paste HTML with sanitized href attributes and XSS protection.
                URL QR codes automatically generate safe anchor tags. Image QR codes
                produce responsive img elements with proper alt text and dimensions.
              </p>
            </div>
            {/* CSS */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Code2 className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">CSS Background</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Generate CSS classes with Base64-encoded QR codes as background images.
                Includes responsive sizing, contain scaling, and center positioning.
                PII is automatically masked in CSS comments for safe sharing.
              </p>
            </div>
            {/* Markdown */}
            <div className="p-6 bg-card rounded-xl border border-border/40 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-5 w-5 text-primary" />
                <h4 className="font-bold text-foreground">Markdown &amp; Raw</h4>
              </div>
              <p className="text-sm text-muted-foreground">
                Produce markdown image syntax with type metadata, or extract the raw
                decoded text directly. Perfect for documentation, README files, and
                knowledge bases. Content is PII-masked in display output.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Supported QR Types */}
      <section className="py-12 px-4 max-w-5xl mx-auto">
        <h3 className="text-2xl font-bold mb-2 text-center text-foreground">8 Auto-Detected Content Types + 14 Barcode Formats</h3>
        <p className="text-center text-muted-foreground mb-8 max-w-xl mx-auto">
          Every content type gets specialized parsing logic. Every barcode format is auto-detected and labeled.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: Globe, label: 'URL', desc: 'Protocol, hostname, path, query', color: 'text-primary' },
            { icon: Wifi, label: 'WiFi', desc: 'SSID, password, encryption', color: 'text-primary' },
            { icon: Mail, label: 'Email', desc: 'To, subject, body parsing', color: 'text-primary' },
            { icon: Phone, label: 'Phone', desc: 'Number extraction & formatting', color: 'text-primary' },
            { icon: User, label: 'vCard', desc: 'Contact info structured data', color: 'text-primary' },
            { icon: Code2, label: 'SMS', desc: 'Number + message body', color: 'text-primary' },
            { icon: QrCode, label: 'Location', desc: 'Latitude, longitude, query', color: 'text-primary' },
            { icon: FileText, label: 'Text', desc: 'Raw content with escaping', color: 'text-primary' },
          ].map((t) => (
            <div key={t.label} className="p-4 bg-card rounded-xl border border-border/40 text-center">
              <t.icon className={`h-6 w-6 mx-auto mb-2 ${t.color}`} />
              <h4 className="font-bold text-sm text-foreground">{t.label}</h4>
              <p className="text-xs sm:text-[11px] text-muted-foreground mt-1">{t.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Security (Enterprise Trust) */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Shield className="h-7 w-7 text-primary" />
            <h3 className="text-2xl font-bold text-foreground">Secure Zero-Trust Decoding</h3>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
            Your images never leave your device. Our client-side engine processes everything
            in your browser&apos;s sandbox, automatically masking PII like credit card numbers
            and SSNs while blocking malicious URLs that could execute JavaScript.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            <div className="p-4 bg-card rounded-xl border border-border/40">
              <Lock className="h-5 w-5 mx-auto mb-2 text-primary" />
              <h4 className="font-semibold text-sm text-foreground">XSS Prevention</h4>
              <p className="text-xs sm:text-[11px] text-muted-foreground mt-1">
                javascript: and data: URLs are blocked in HTML output. All hrefs are sanitized before rendering.
              </p>
            </div>
            <div className="p-4 bg-card rounded-xl border border-border/40">
              <Shield className="h-5 w-5 mx-auto mb-2 text-primary" />
              <h4 className="font-semibold text-sm text-foreground">PII Masking</h4>
              <p className="text-xs sm:text-[11px] text-muted-foreground mt-1">
                Credit cards (Luhn-validated) and SSNs are auto-masked in display. Original data preserved for clipboard copy.
              </p>
            </div>
            <div className="p-4 bg-card rounded-xl border border-border/40">
              <Zap className="h-5 w-5 mx-auto mb-2 text-primary" />
              <h4 className="font-semibold text-sm text-foreground">Canvas Race Fix</h4>
              <p className="text-xs sm:text-[11px] text-muted-foreground mt-1">
                Our requestAnimationFrame pipeline guarantees pixels are fully composited before reading — no blank canvas bugs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: How It Works */}
      <section className="py-12 px-4 max-w-4xl mx-auto">
        <h3 className="text-2xl font-bold mb-8 text-center text-foreground">How QR Code to Code Conversion Works</h3>
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="shrink-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">1</div>
            <div>
              <h4 className="font-bold text-foreground">Upload Your QR Code Image</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Drag and drop or click to upload any PNG, JPG, WebP, GIF, or BMP image containing a QR code.
                Images larger than 2048px are automatically downscaled. Transparent PNGs are composited onto
                a white background to prevent alpha corruption. The image never leaves your browser.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="shrink-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">2</div>
            <div>
              <h4 className="font-bold text-foreground">Client-Side Decoding &amp; Type Detection</h4>
              <p className="text-sm text-muted-foreground mt-1">
                The QR code is decoded entirely in your browser using jsQR. Our pipeline then auto-detects
                the content type — URL, WiFi, email, phone, vCard, SMS, geo location, or plain text.
                Each type triggers specialized parsing logic for structured output.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="shrink-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">3</div>
            <div>
              <h4 className="font-bold text-foreground">Choose Your Output Format</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Select from 9 formats: Raw text, structured JSON, SVG markup, HTML embed code, Base64 data URL,
                CSS background class, Markdown syntax, Python script, or JavaScript module. Each format is
                generated with type-specific parsing, PII masking, and XSS protection built in.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="shrink-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">4</div>
            <div>
              <h4 className="font-bold text-foreground">Copy or Download</h4>
              <p className="text-sm text-muted-foreground mt-1">
                One-click copy to clipboard with format label, or download as a properly-named file
                (.json, .py, .js, .html, .css, .md, .svg, .txt). The code is production-ready — paste
                it directly into your API, application, or documentation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Use Cases */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-5xl mx-auto px-4">
          <h3 className="text-2xl font-bold mb-2 text-center text-foreground">Built for Developers, IT Teams &amp; Automation</h3>
          <p className="text-center text-muted-foreground mb-8 max-w-xl mx-auto">
            From WiFi provisioning to API integration — real workflows that save hours.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-card rounded-xl border border-border/40">
              <h4 className="font-bold text-foreground mb-2">WiFi Provisioning at Scale</h4>
              <p className="text-sm text-muted-foreground">
                Scan WiFi QR codes from routers and access points, then export the SSID, password, and
                encryption type as JSON for your MDM or network automation tools. No manual typing of
                complex WPA3 passwords.
              </p>
            </div>
            <div className="p-5 bg-card rounded-xl border border-border/40">
              <h4 className="font-bold text-foreground mb-2">API Integration &amp; Webhooks</h4>
              <p className="text-sm text-muted-foreground">
                Decode QR codes from event tickets, shipping labels, or inventory tags and instantly
                generate the JSON payload for your REST API or webhook. Type-specific parsing means
                URLs, emails, and phone numbers are already structured.
              </p>
            </div>
            <div className="p-5 bg-card rounded-xl border border-border/40">
              <h4 className="font-bold text-foreground mb-2">Documentation &amp; Knowledge Bases</h4>
              <p className="text-sm text-muted-foreground">
                Convert QR codes to Markdown or HTML for embedding in wikis, README files, and
                documentation sites. The SVG format gives you print-ready vector output at any
                resolution — perfect for technical documentation.
              </p>
            </div>
            <div className="p-5 bg-card rounded-xl border border-border/40">
              <h4 className="font-bold text-foreground mb-2">Security Auditing &amp; Compliance</h4>
              <p className="text-sm text-muted-foreground">
                Inspect QR codes for malicious URLs before rendering them. Our XSS prevention blocks
                javascript: and data: scheme URLs. PII masking ensures sensitive data like credit
                card numbers is never displayed in cleartext.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: FAQ Schema (Crucial for Google Snippets) */}
      <section className="py-12 px-4 max-w-3xl mx-auto">
        <h3 className="text-2xl font-bold mb-8 text-center text-foreground">Frequently Asked Questions</h3>
        <div className="space-y-4">
          {FAQ_ITEMS.map((item, index) => (
            <details
              key={index}
              className="group bg-card rounded-xl border border-border/40 overflow-hidden"
            >
              <summary className="flex items-center justify-between gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors">
                <span className="font-semibold text-sm text-foreground text-left">{item.question}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-4 pb-4 pt-0">
                <p className="text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Section 8: Bottom CTA */}
      <section className="py-10 px-4 text-center border-t border-border/40">
        <p className="text-sm text-muted-foreground">
          QRForge PRO Decoder — 100% free, unlimited, browser-based QR code to code conversion.
          No sign-up required. No data leaves your device.
        </p>
      </section>
    </div>
  );
}

// ─── Main Enhanced Wrapper ────────────────────────────────────────────────────

export function DecoderEnhanced() {
  // Inject FAQ schema for Google Rich Snippets
  useEffect(() => {
    const existing = document.getElementById('decoder-faq-schema');
    if (existing) existing.remove();

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'decoder-faq-schema';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => {
      const el = document.getElementById('decoder-faq-schema');
      if (el) el.remove();
    };
  }, []);

  return (
    <div className="flex flex-col w-full overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION A: THE CORE DECODER TOOL (UNTOUCHED)
          This is the enterprise-grade decoding engine with 9 output formats,
          canvas race condition fix, white background compositing, PII masking,
          and XSS-safe URL validation. DO NOT MODIFY.
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 min-h-0">
        <DecoderApp />
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION B: SEO & ADVERTISEMENT CONTENT
          Deep, keyword-rich technical content that transforms this page from
          "Thin Content" to "Authoritative Landing Page".

          Why this matters:
          1. Google Ranking: 1,500+ words of semantic content about QR-to-JSON,
             QR-to-Python, API integration, structured data extraction
          2. AdSense: Context keywords (JSON, API, Python, JavaScript, WiFi,
             vCard, Enterprise) for high-CPM developer/B2B ad targeting
          3. Dwell Time: FAQ + Feature sections keep users on page longer
          4. Rich Snippets: FAQ schema for Google answer boxes
          5. Zero Risk: Bug in SEO text ≠ broken decoder
          ═══════════════════════════════════════════════════════════════════════ */}
      <DecoderAdSection />

    </div>
  );
}

export default DecoderEnhanced;
