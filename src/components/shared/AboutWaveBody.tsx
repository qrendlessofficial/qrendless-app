import Link from 'next/link';
import { ChevronLeft, ChevronRight, QrCode } from '@/components/shared/sprite-icons';
import { AboutUsContent } from '@/components/shared/LegalContent';

/**
 * AboutWaveBody — WAVE THEME about layout.
 * ─────────────────────────────────────────────────────────────────────────────
 * Ports the AI Studio "Wave" About page 1:1
 * (incoming/wave/pages/About.tsx):
 *
 *   Top bar     — Back to Home link (Wave About has NO print button)
 *   Hero header — QrCode pill · uppercase display H1 · lead summary
 *   Content     — full-width WAVE cards: stats row (1,420+ / 260+ / 7 / 100%),
 *                 mission, founder note, differentiators, 7 tools, export
 *                 formats, privacy, ecosystem, contact (all original text)
 *   Footer row  — email CTA (primaryBtn) + Privacy / Terms / Sitemap
 *                 secondary buttons — exactly Wave's footer navigation row.
 *
 * Server Component. Zero URL/metadata/SEO change — content text verbatim.
 */

export default function AboutWaveBody() {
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
          <QrCode className="h-3.5 w-3.5" /> QREndless · About Us
        </div>

        <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-5">
          About Us
        </h1>

        <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-3xl">
          QREndless offers 260+ free browser tools — QR generator, customizer, scanner &amp; more, plus PDF, image and calculator tools. 100% browser-based, no sign-up.
        </p>
      </header>

      {/* WAVE About content — original text, full-width Wave card system
          (stats row, mission, founder note, differentiators, tools, export,
          privacy, ecosystem, contact) */}
      <AboutUsContent />

      {/* WAVE Footer Navigation Row — email CTA + related page buttons */}
      <footer className="mt-12 pt-8 border-t border-border flex flex-wrap items-center justify-between gap-4">
        <a
          href="mailto:hello@qrendless.pro"
          className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] max-w-full break-all bg-primary-600 hover:bg-primary-700 text-primary-foreground rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 transition-colors no-underline"
        >
          <span>hello@qrendless.pro</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </a>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Privacy Policy', href: '/privacy/' },
            { label: 'Terms of Service', href: '/terms/' },
            { label: 'Sitemap', href: '/sitemap-page/' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center px-4 py-2.5 min-h-[44px] bg-card border border-border text-foreground hover:border-primary-500 hover:text-primary rounded-2xl text-[10px] font-black uppercase tracking-widest transition-colors no-underline"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </article>
  );
}
