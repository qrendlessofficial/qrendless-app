'use client';

/**
 * LegalWaveShell — WAVE THEME legal/about/contact document layout.
 * ─────────────────────────────────────────────────────────────────────────────
 * Ports the AI Studio "Wave" LegalDocumentLayout 1:1
 * (incoming/wave/components/LegalDocumentLayout.tsx):
 *
 *   Top bar        — Back to Home link + Print Page button (print:hidden)
 *   Hero header    — pill · uppercase display H1 · lead summary · 4 metadata
 *                    cards (Effective Date / Last Updated / Applies To / Support)
 *   Table of contents — mobile card + desktop sticky sidebar (auto-extracted
 *                    from the content's <section><h3> structure, so the
 *                    original content stays 100% untouched)
 *   Related pages  — sidebar list (desktop) + chip card (mobile)
 *   Section cards  — every <section> renders as a WAVE numbered card via the
 *                    .legal-wave CSS layer in globals.css (CSS counters —
 *                    zero content changes).
 *
 * ZERO-SEO-HARM: children are rendered verbatim; the shell adds no headings,
 * links or metadata beyond the visual chrome. Links stay plain crawlable
 * anchors with their exact routes.
 */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Printer, ShieldCheck, QrCode, Mail } from '@/components/shared/sprite-icons';

const PILL_ICONS = {
  shield: ShieldCheck,
  qr: QrCode,
  mail: Mail,
} as const;

export interface LegalWaveShellProps {
  title: string;
  category?: string;
  summary: string;
  effectiveDate: string;
  lastUpdated: string;
  /** Pill icon key — WAVE parity: legal pages → 'shield' (default),
   *  About → 'qr', Contact → 'mail' (incoming/wave pages pass per-page
   *  lucide icons). String key keeps the server→client boundary serializable. */
  icon?: 'shield' | 'qr' | 'mail';
  children: React.ReactNode;
}

const RELATED_PAGES = [
  { label: 'About Us', href: '/about/' },
  { label: 'Contact Us', href: '/contact/' },
  { label: 'Privacy Policy', href: '/privacy/' },
  { label: 'Terms of Service', href: '/terms/' },
  { label: 'Disclaimer', href: '/disclaimer/' },
  { label: 'Cookie Policy', href: '/cookies/' },
  { label: 'Sitemap', href: '/sitemap-page/' },
];

interface TocEntry {
  id: string;
  title: string;
}

function slugify(text: string, fallbackIndex: number): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return slug || `section-${fallbackIndex + 1}`;
}

export default function LegalWaveShell({
  title,
  category = 'Legal',
  summary,
  effectiveDate,
  lastUpdated,
  icon: iconKey = 'shield',
  children,
}: LegalWaveShellProps) {
  const PillIcon = PILL_ICONS[iconKey];
  const contentRef = useRef<HTMLDivElement>(null);
  const [toc, setToc] = useState<TocEntry[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [mounted, setMounted] = useState(false);
  const [currentPath, setCurrentPath] = useState<string>('');

  // Build the On-This-Page index from the ORIGINAL content's <section><h3>
  // structure (read-only DOM walk — the content itself is never modified
  // server-side, keeping SSR output byte-identical).
  useEffect(() => {
    requestAnimationFrame(() => {
      setMounted(true);
      setCurrentPath(window.location.pathname.replace(/\/$/, '/'));
    });
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = contentRef.current;
    if (!root) return;
    const sections = Array.from(root.querySelectorAll(':scope section'));
    const entries: TocEntry[] = sections
      .map((section, idx) => {
        const heading = section.querySelector('h2, h3');
        if (!heading) return null;
        if (!section.id) section.id = slugify(heading.textContent || '', idx);
        // Original headings already carry their own "1. / 2. …" numbering —
        // strip it in the TOC display so numbers never double up.
        const rawTitle = (heading.textContent || '').trim();
        return { id: section.id, title: rawTitle.replace(/^\d+\.\s*/, '') };
      })
      .filter((e): e is TocEntry => e !== null);
    setToc(entries);
    if (entries.length > 0) setActiveId(entries[0].id);
  }, [mounted, children]);

  // Active section highlight (lightweight scroll observer, top-most visible)
  useEffect(() => {
    if (toc.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: 0 }
    );
    toc.forEach((entry) => {
      const el = document.getElementById(entry.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [toc]);

  const jumpToSection = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = (window as unknown as { lenis?: { scrollTo: (t: HTMLElement, o?: object) => void } }).lenis;
    if (lenis) {
      lenis.scrollTo(el, { offset: -96, duration: 0.8 });
    } else {
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  return (
    <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* Top Bar — WAVE: back link + Print button */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10 print:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary text-xs font-black uppercase tracking-widest group transition-colors no-underline"
        >
          <ChevronLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground hover:border-primary-500 hover:text-primary rounded-2xl text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer min-h-[44px] sm:min-h-[40px]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print Page</span>
        </button>
      </div>

      {/* WAVE Hero Header */}
      <header className="mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800 mb-5">
          <PillIcon className="h-3.5 w-3.5" />
          <span>QREndless · {category}</span>
        </div>

        <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-5">
          {title}
        </h1>

        <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-3xl mb-8">
          {summary}
        </p>

        {/* WAVE Metadata Cards */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1.5">
              Effective Date
            </dt>
            <dd className="text-sm font-black uppercase tracking-tight text-foreground">
              {effectiveDate}
            </dd>
          </div>
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1.5">
              Last Updated
            </dt>
            <dd className="text-sm font-black uppercase tracking-tight text-foreground">
              {lastUpdated}
            </dd>
          </div>
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1.5">
              Applies To
            </dt>
            <dd className="text-sm font-black uppercase tracking-tight text-foreground">
              QREndless Web Studio
            </dd>
          </div>
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1.5">
              Support Contact
            </dt>
            <dd>
              <a
                href="mailto:hello@qrendless.pro"
                className="text-sm font-black tracking-tight text-primary-600 dark:text-primary-400 hover:underline underline-offset-4 break-all"
              >
                hello@qrendless.pro
              </a>
            </dd>
          </div>
        </dl>
      </header>

      {/* Mobile Table of Contents Card */}
      {toc.length > 0 && (
        <nav
          aria-label="Table of contents"
          className="lg:hidden mb-8 bg-card rounded-3xl border border-border p-6 shadow-sm print:hidden"
        >
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            On This Page
          </p>
          <ol className="space-y-2.5">
            {toc.map((section, idx) => (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => jumpToSection(section.id)}
                  className="text-left text-xs font-black uppercase tracking-tight text-foreground/80 hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="text-primary-600 dark:text-primary-400 mr-2">{idx + 1}.</span>
                  {section.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Main Content + WAVE Sidebar */}
      <div className="grid lg:grid-cols-[250px_minmax(0,1fr)] gap-8 items-start">
        <aside className="hidden lg:block sticky top-24 bg-card rounded-3xl border border-border p-6 shadow-sm print:hidden">
          <nav aria-label="On this page">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
              On This Page
            </p>
            <ol className="space-y-1.5">
              {toc.map((section, idx) => {
                const isActive = activeId === section.id;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => jumpToSection(section.id)}
                      className={`text-left w-full px-3 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                      }`}
                    >
                      <span className="mr-1.5 opacity-60">{idx + 1}.</span>
                      {section.title}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
              Related Pages
            </p>
            <ul className="space-y-2">
              {RELATED_PAGES.map((item) => {
                const isCurrent = currentPath !== '' && (currentPath === item.href.slice(0, -1) || currentPath + '/' === item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`block px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-colors no-underline ${
                        isCurrent
                          ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30'
                          : 'text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* ORIGINAL content — rendered verbatim inside the WAVE card system */}
        <div ref={contentRef} className="legal-wave min-w-0 space-y-6">
          {children}
        </div>
      </div>

      {/* Mobile Related Pages Card */}
      <footer className="lg:hidden mt-10 bg-card rounded-3xl border border-border p-6 print:hidden">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
          Related Pages
        </p>
        <div className="flex flex-wrap gap-2">
          {RELATED_PAGES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-3.5 py-2 rounded-xl bg-muted/50 border border-border text-[10px] font-black uppercase tracking-widest text-foreground/70 hover:border-primary-500 hover:text-primary transition-colors no-underline"
            >
              <ChevronRight className="inline h-3 w-3 mr-1 -mt-0.5" />
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </article>
  );
}
