'use client';

/**
 * ContactWaveBody — WAVE THEME contact layout.
 * ─────────────────────────────────────────────────────────────────────────────
 * Ports the AI Studio "Wave" Contact page 1:1
 * (incoming/wave/pages/Contact.tsx):
 *
 *   Top bar        — Back to Home link (COLOR_LOCK.surface.backLink parity)
 *   Hero header    — Mail pill · uppercase display H1 ("Us" accent) · lead copy
 *   Info cards     — Email (+ Copy Email) / Response Time / Languages /
 *                    Support Hours (RESPONSIVE_LOCK.grid.statsStack4)
 *   Main grid      — guidance sub-cards (left) + form card (right), lg:grid-cols-2
 *   Below          — original Quick Answers FAQ + Before You Write sections,
 *                    restyled into the WAVE card system (content verbatim).
 *
 * ZERO-BACKEND-HARM: the form is the ORIGINAL ContactForm (Turnstile +
 * honeypot + rate limits + /api/contact POST) with WAVE styling only.
 * Zero URL/metadata/SEO change — visible content text stays verbatim.
 */

import { useState } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, Copy, Mail } from '@/components/shared/sprite-icons';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { ContactForm } from '@/components/shared/ContactForm';

const SUPPORT_EMAIL = 'hello@qrendless.pro';

/* ─── Original page content (verbatim) — arranged into the WAVE layout ─── */
const GUIDANCE_CARDS = [
  { title: 'Technical issues', desc: "If a tool isn't working as expected, describe the steps you took and what happened. Include your browser name and version if possible." },
  { title: 'Feature requests', desc: "We're always improving QREndless. Let us know what QR code types, export formats, or features you'd like to see added." },
  { title: 'Bug reports', desc: 'Found something broken? Tell us the page URL, what you expected to happen, and what actually happened. Screenshots help too.' },
  { title: 'Business inquiries', desc: 'Questions about using QREndless for your organization, custom deployments, or partnership opportunities.' },
  { title: 'Extension & plugin support', desc: 'Issues with the Chrome extension or WordPress plugin? Tell us the product version, your browser or WordPress version, and what went wrong.' },
];

const FAQS = [
  { q: 'QR Code not generating?', a: 'Check that your input data is valid and within the character limit for the selected QR type. URL-type QR codes hold up to 2,953 bytes, so very long URLs may not fit. If your data is too long, try shortening it or using a URL shortener first.' },
  { q: 'Scanner not detecting codes?', a: 'Ensure good lighting and a clear, unobstructed view of the QR code. High-resolution codes scan more reliably. If scanning from a screen, increase the QR code size and avoid glare. Our scanner supports 13+ barcode formats including QR, EAN-13, UPC-A, Code 128, Data Matrix, Aztec, and PDF417.' },
  { q: 'Bulk download issues?', a: "Large batches (100+) may take a few moments. Each QR is generated individually for quality. If your download doesn't start, check your browser's download settings and popup blocker. Bulk exports are available as Grid PDFs for printing and ZIP archives for digital use." },
  { q: 'Customize tool not saving?', a: "Your settings are auto-saved locally using browser storage. If you cleared browser data or are using incognito mode, settings may need to be reconfigured. Customized designs (colors, logos, frames) are saved per session and can be re-applied anytime." },
  { q: 'Decoder showing wrong data?', a: 'Some QR codes use custom encoding or encryption. Our decoder extracts raw data and attempts to parse common formats (vCard, WiFi, UPI, URL). If parsing fails, you can view the raw byte content in the "Raw Text" export format.' },
  { q: 'Enhancer not improving quality?', a: 'For best results, the input image should be at least 100×100 pixels. Extremely blurry or damaged QR codes may need error correction boosting before upscaling. Try increasing the error correction level to H (30%) first, then upscale to your target resolution.' },
  { q: 'Chrome extension or WordPress plugin issue?', a: 'For the Chrome extension, remove it and re-load it via chrome://extensions/ (Developer mode → Load unpacked). For the WordPress plugin, deactivate and re-activate it, then clear any caching plugin. Still stuck? Mention your browser version or WordPress version in your message and we will help.' },
];

export default function ContactWaveBody() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SUPPORT_EMAIL;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* Top Bar — WAVE back link */}
      <div className="mb-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary text-xs font-black uppercase tracking-widest group transition-colors no-underline"
        >
          <ChevronLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>
      </div>

      {/* WAVE Hero Header */}
      <header className="mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800 mb-5">
          <Mail className="h-3.5 w-3.5" /> QREndless · Support &amp; Inquiries
        </div>

        <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-5">
          Contact <span className="text-primary-500">Us</span>
        </h1>

        <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-3xl">
          We&apos;re here to help. Whether you have a question about our QR code tools, need technical support, or want to report a bug — our team is ready to assist.
        </p>
      </header>

      {/* WAVE Info Cards — Email / Response Time / Languages / Support Hours */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-10 sm:mb-12">
        <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Email</dt>
          <dd className="flex flex-col items-start gap-2">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-sm font-black tracking-tight text-primary-600 dark:text-primary-400 hover:underline underline-offset-4 break-all"
            >
              {SUPPORT_EMAIL}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/50 border border-border text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:border-primary-500 hover:text-primary transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy Email'}</span>
            </button>
          </dd>
        </div>

        <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Response Time</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-foreground">
            Within 48 Hours
          </dd>
        </div>

        <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Languages</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-foreground">
            English
          </dd>
        </div>

        <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Support Hours</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-foreground">
            Mon–Fri, 9–6 IST
          </dd>
        </div>
      </dl>

      {/* Main Content + Form — WAVE two-column grid */}
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
          {GUIDANCE_CARDS.map((item) => (
            <div
              key={item.title}
              className="bg-card rounded-3xl border border-border p-6 shadow-sm"
            >
              <p className="text-xs font-black uppercase tracking-tight text-foreground mb-1.5 break-words">
                {item.title}
              </p>
              <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <ContactForm />
      </div>

      {/* ─── Original content below — WAVE card system (text verbatim) ─── */}

      {/* Quick Answers — FAQ Accordion */}
      <div className="mt-12 sm:mt-16">
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">Quick Answers</h2>
        <Accordion type="single" collapsible className="space-y-2">
          {FAQS.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border border-border rounded-2xl shadow-sm px-4 sm:px-5 data-[state=open]:shadow-md transition-shadow"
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
      </div>

      {/* Before You Write — WAVE section card */}
      <div className="mt-8 sm:mt-10 bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">Before You Write</h2>
        <div className="space-y-1.5 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground">
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Check the Quick Answers above — your question may already be answered.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Try refreshing the page or clearing your browser cache — many issues resolve with a fresh load.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Make sure you&apos;re using a modern browser (Chrome, Firefox, Safari, Edge) — QREndless works best on the latest versions.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> If you installed QREndless as an app (PWA), make sure you have an internet connection and open the site once — the installed app always loads the newest version from the network.</p>
        </div>
      </div>

      {/* Privacy & data callout — WAVE primary callout card (original text) */}
      <div className="mt-4 rounded-2xl bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 p-4 sm:p-5 text-center">
        <p className="text-xs sm:text-sm text-muted-foreground">
          <strong className="text-foreground">Privacy &amp; data:</strong> Questions about how we handle your data. Your QR data is never uploaded — the tools run entirely in your browser. Full details in our <Link href="/privacy/" className="text-primary-600 dark:text-primary-400 underline underline-offset-4">Privacy Policy</Link>.
        </p>
      </div>
    </article>
  );
}
