'use client';

/**
 * PdfHomePageClient — premium marketing landing page for the PDF tools category.
 *
 * Route: /pdf/
 *
 * Design philosophy (researched from smallpdf.com + ilovepdf.com):
 *  - SPLIT-LAYOUT HERO: left = emotional hook text + CTAs, right = premium demo illustration.
 *    Pattern observed on smallpdf.com ("We make PDF easy." + right-side SVG illustration)
 *    and ilovepdf.com (H1 + desktop.png demo image).
 *  - EMOTIONAL COPY: brand-focused hook ("PDF tools that just work"), not feature-list.
 *    Speak to user pain points (slow online tools, sign-up walls, watermarks, uploads).
 *  - VISUAL DEPTH: gradient backgrounds, soft shadows, floating elements, layered cards.
 *  - CLEAN EXPLANATION: visual storytelling with illustrations, not just bullet lists.
 *  - 3-VIEW-MODE CATEGORIES GRID: user can switch between "By Category" (grouped),
 *    "A-Z List" (flat alphabetical), and "Compact" (icon-led dense grid) — lets
 *    users pick the view that fits their workflow (browsing vs searching vs scanning).
 *
 * Layout:
 *  1. HERO (split: text-left + illustration-right) — emotional hook + 2 CTAs + trust badges
 *  2. POPULAR TOOLS strip (8 shortcuts — most-used tools first, like smallpdf)
 *  3. STATS BAR (4 marketing stats with icons)
 *  4. CATEGORIES GRID with 3-view-mode switcher (6 categories × ~3-4 tools = 22 tools)
 *  5. HOW IT WORKS (with workflow illustration)
 *  5.5. WHAT YOU CAN DO (4 visual feature cards — smallpdf "Keep Your Simple Tasks Simple")
 *  6. SEO CONTENT (long-form, ~500 words with bold keyword highlights)
 *  6.5. WHY CHOOSE US (6 trust signals — smallpdf "Why Choose Smallpdf?")
 *  7. FAQ (8 questions matching JSON-LD FAQPage schema)
 *  8. FINAL CTA (gradient)
 *  9. PremiumFooter (sticky)
 *
 * Uses ContentPageShell for nav consistency with the rest of the site.
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  Minimize2, Merge, Scissors, FileImage, FileText, RotateCw,
  Code2, FileCode, Crop, Trash2, ArrowUpDown, Stamp,
  Hash, Lock, Unlock, Info, LayoutGrid, EyeOff,
  GitCompareArrows, Braces, FileInput, Type,
  Shield, Zap, Globe, Star, ArrowRight, Sparkles,
  Layers, MousePointerClick, Search, Grid3x3,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import ContentPageShell from '@/components/shared/ContentPageShell';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const TRUST_BADGES = [
  { icon: Shield, label: '100% Private' },
  { icon: Zap, label: 'Real-time' },
  { icon: Star, label: 'Free Forever' },
  { icon: Globe, label: 'Any Device' },
];

const POPULAR_TOOLS = [
  { href: '/pdf-compressor/', label: 'Compress PDF', desc: 'Shrink any PDF in seconds', icon: Minimize2, accent: 'from-rose-500 to-red-500' },
  { href: '/pdf-merger/', label: 'Merge PDF', desc: 'Combine many into one', icon: Merge, accent: 'from-violet-500 to-purple-500' },
  { href: '/pdf-splitter/', label: 'Split PDF', desc: 'Break into many files', icon: Scissors, accent: 'from-amber-500 to-orange-500' },
  { href: '/pdf-to-jpg/', label: 'PDF to JPG', desc: 'Pages to images', icon: FileImage, accent: 'from-emerald-500 to-teal-500' },
  { href: '/pdf-rotator/', label: 'Rotate PDF', desc: 'Fix sideways pages', icon: RotateCw, accent: 'from-sky-500 to-blue-500' },
  { href: '/pdf-watermark/', label: 'Watermark', desc: 'Stamp DRAFT or CONFIDENTIAL', icon: Stamp, accent: 'from-pink-500 to-rose-500' },
  { href: '/pdf-protect/', label: 'Protect PDF', desc: 'Add a password', icon: Lock, accent: 'from-indigo-500 to-violet-500' },
  { href: '/pdf-organizer/', label: 'Organize', desc: 'Drag, rotate, delete pages', icon: LayoutGrid, accent: 'from-teal-500 to-cyan-500' },
];

// "What You Can Do" — 4 visual feature cards explaining use cases (smallpdf "Keep Your Simple Tasks Simple" pattern)
const USE_CASE_FEATURES = [
  {
    icon: Type,
    title: 'Edit & Annotate',
    desc: 'Add text, watermarks, page numbers, or redact sensitive content. Stamp DRAFT or CONFIDENTIAL on every page. Black out text you do not want anyone to read.',
    accent: 'from-amber-500 to-orange-500',
    tools: ['Add Text', 'Watermark', 'Page Numbers', 'Redact'],
  },
  {
    icon: FileCode,
    title: 'Convert & Export',
    desc: 'Switch between PDF and any format — JPG, PNG, HTML, Markdown. Convert pages to images for sharing. Turn HTML into a clean PDF. Extract text into Markdown.',
    accent: 'from-emerald-500 to-teal-500',
    tools: ['PDF to JPG', 'JPG to PDF', 'PDF to HTML', 'HTML to PDF', 'PDF to Markdown'],
  },
  {
    icon: LayoutGrid,
    title: 'Organize & Manage',
    desc: 'Combine many PDFs into one. Split a big PDF into pieces. Reorder pages by drag and drop. Delete the pages you do not need. Crop margins to clean up the layout.',
    accent: 'from-violet-500 to-purple-500',
    tools: ['Merger', 'Splitter', 'Organizer', 'Reorder', 'Remover', 'Crop'],
  },
  {
    icon: Lock,
    title: 'Secure & Protect',
    desc: 'Add a password to lock your PDF. Remove passwords and restrictions. Black out sensitive text permanently. Compare two PDFs side by side to see what changed.',
    accent: 'from-blue-500 to-indigo-500',
    tools: ['Protect', 'Unlock', 'Redact', 'Compare'],
  },
];

// "Why Choose Us" — 6 trust signals (smallpdf "Why Choose Smallpdf?" pattern)
const TRUST_SIGNALS = [
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. No uploads, no tracking, no server-side copy. Everything runs in your browser.' },
  { icon: Zap, title: 'Real-time Speed', desc: 'No upload step, no queue, no progress bar. Click a button — the result is ready in seconds. pdf-lib + pdf.js do all the work locally.' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Mac, Windows, Linux, ChromeOS, iOS, Android. Any modern browser. No install, no plugin, no extension needed.' },
  { icon: Star, title: 'Free Forever', desc: 'No sign-up. No watermark. No daily quota. No file size limits. Use every tool as much as you want, for personal or commercial work.' },
  { icon: EyeOff, title: 'No Watermark', desc: 'We never watermark your output. The PDF you download is clean and ready to use — the only watermark is one you explicitly add.' },
  { icon: Layers, title: 'Open Source Powered', desc: 'Built on trusted, audited open-source libraries: pdf-lib, pdf.js, and JSZip. No proprietary black box. Transparent and verifiable.' },
];

const STATS = [
  { value: '22', label: 'Free Tools', detail: 'One for every PDF job' },
  { value: '0', label: 'Server Uploads', detail: 'Your PDF stays on your device' },
  { value: '100%', label: 'Browser-Based', detail: 'pdf-lib + pdf.js + JSZip' },
  { value: '∞', label: 'No Limits', detail: 'No sign-up, no watermark, no quota' },
];

type ToolEntry = {
  href: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
};

type CategoryEntry = {
  id: string;
  name: string;
  blurb: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  tools: ToolEntry[];
};

const CATEGORIES: CategoryEntry[] = [
  {
    id: 'organize',
    name: 'Organize & Manage Pages',
    blurb: 'Combine, split, reorder, delete, or number the pages of any PDF.',
    icon: LayoutGrid,
    accent: 'from-violet-500 to-purple-500',
    tools: [
      { href: '/pdf-merger/', label: 'PDF Merger', desc: 'Combine many PDFs into one file, in any order.', icon: Merge },
      { href: '/pdf-splitter/', label: 'PDF Splitter', desc: 'Split a PDF by ranges, by size, or one page per file.', icon: Scissors },
      { href: '/pdf-organizer/', label: 'PDF Organizer', desc: 'Drag, rotate, and delete pages in one visual grid.', icon: LayoutGrid },
      { href: '/pdf-page-reorder/', label: 'PDF Page Reorder', desc: 'Move pages up or down to a new order.', icon: ArrowUpDown },
      { href: '/pdf-page-remover/', label: 'PDF Page Remover', desc: 'Click thumbnails to delete unwanted pages.', icon: Trash2 },
      { href: '/pdf-page-numbers/', label: 'PDF Page Numbers', desc: 'Add page numbers in 6 positions, 4 formats.', icon: Hash },
    ],
  },
  {
    id: 'optimize',
    name: 'Optimize & Compress',
    blurb: 'Shrink PDF file size for email, web upload, or storage.',
    icon: Minimize2,
    accent: 'from-rose-500 to-red-500',
    tools: [
      { href: '/pdf-compressor/', label: 'PDF Compressor', desc: 'Three compression levels — pick the size you need.', icon: Minimize2 },
    ],
  },
  {
    id: 'convert',
    name: 'Convert To & From PDF',
    blurb: 'Switch between PDF and other formats — JPG, PNG, HTML, Markdown.',
    icon: FileCode,
    accent: 'from-emerald-500 to-teal-500',
    tools: [
      { href: '/pdf-to-jpg/', label: 'PDF to JPG', desc: 'Convert PDF pages to JPG or PNG images, ZIP download.', icon: FileImage },
      { href: '/jpg-to-pdf/', label: 'JPG to PDF', desc: 'Combine JPG, PNG, WebP images into one PDF.', icon: FileText },
      { href: '/pdf-to-html/', label: 'PDF to HTML', desc: 'Extract text from PDF into clean, readable HTML.', icon: Code2 },
      { href: '/html-to-pdf/', label: 'HTML to PDF', desc: 'Paste HTML or enter a URL, get a clean PDF.', icon: FileCode },
      { href: '/pdf-to-markdown/', label: 'PDF to Markdown', desc: 'Extract text into a single .md file with headings.', icon: Braces },
    ],
  },
  {
    id: 'edit',
    name: 'Edit Pages & Content',
    blurb: 'Crop, watermark, add text, extract pages, or rotate — without re-making the PDF.',
    icon: Crop,
    accent: 'from-amber-500 to-orange-500',
    tools: [
      { href: '/pdf-crop/', label: 'PDF Crop', desc: 'Crop margins on every page or specific pages.', icon: Crop },
      { href: '/pdf-watermark/', label: 'PDF Watermark', desc: 'Stamp DRAFT, CONFIDENTIAL, or your brand on every page.', icon: Stamp },
      { href: '/pdf-add-text/', label: 'Add Text to PDF', desc: 'Add notes, labels, dates, or names to any page.', icon: Type },
      { href: '/pdf-extract-pages/', label: 'PDF Extract Pages', desc: 'Pick specific pages, get a new PDF with only those.', icon: FileInput },
      { href: '/pdf-rotator/', label: 'PDF Rotator', desc: 'Rotate all pages or specific pages by 90°, 180°, or 270°.', icon: RotateCw },
    ],
  },
  {
    id: 'secure',
    name: 'Secure & Protect',
    blurb: 'Add passwords, remove passwords, or black out sensitive text.',
    icon: Lock,
    accent: 'from-blue-500 to-indigo-500',
    tools: [
      { href: '/pdf-protect/', label: 'PDF Protect', desc: 'Add user + owner password to lock print, copy, edit.', icon: Lock },
      { href: '/pdf-unlock/', label: 'PDF Unlock', desc: 'Remove password and restrictions from a PDF.', icon: Unlock },
      { href: '/pdf-redact/', label: 'PDF Redact', desc: 'Black out text — find any word and redact every match.', icon: EyeOff },
    ],
  },
  {
    id: 'inspect',
    name: 'Inspect & Compare',
    blurb: 'See metadata, file size, page count, or compare two PDFs side by side.',
    icon: Search,
    accent: 'from-cyan-500 to-sky-500',
    tools: [
      { href: '/pdf-metadata/', label: 'PDF Metadata', desc: 'Edit title, author, subject, keywords, dates. See file info.', icon: Info },
      { href: '/pdf-compare/', label: 'PDF Compare', desc: 'Side-by-side diff of two PDFs. Green = added, red = removed.', icon: GitCompareArrows },
    ],
  },
];

const FAQ_ITEMS = [
  { q: 'Are these PDF tools really free?', a: 'Yes. All 22 PDF tools are 100% free with no sign-up, no watermark, and no upload limits. Use them as many times as you want, on as many files as you want, forever — for personal or commercial work.' },
  { q: 'Do these PDF tools upload my files to a server?', a: 'No. Every tool runs entirely inside your browser using pdf-lib, pdf.js, and JSZip. Your PDF files never leave your device. There is no server upload, no tracking, no copy of your file saved anywhere.' },
  { q: 'Do I need to install any software?', a: 'No. All you need is a modern web browser (Chrome, Firefox, Safari, Edge, Brave). The tools work on desktop, laptop, tablet, and mobile. No install, no plugin, no extension.' },
  { q: 'Do these tools work on Mac, Windows, and Linux?', a: 'Yes. Because the tools run in your browser, they work on any operating system — macOS, Windows, Linux, ChromeOS, iOS, Android. The only requirement is a modern web browser.' },
  { q: 'Can I use these tools offline?', a: 'After the page loads, the tools work offline because all processing happens locally in your browser. You need an internet connection only to load the page the first time.' },
  { q: 'Is there a file size or page limit?', a: 'There is no artificial limit. The only limit is your device memory. Files up to a few hundred MB and PDFs with thousands of pages work fine on most modern computers.' },
  { q: 'Will my PDF have a watermark after editing?', a: 'No. None of our tools add a watermark to your PDF. The only exception is the PDF Watermark tool, which adds a watermark only if you explicitly type one in.' },
  { q: 'Can I use these tools for commercial use?', a: 'Yes. The tools are free for personal and commercial use. Process contracts, invoices, reports, slide decks — anything you need for your work or business.' },
];

// ─── Page Component ──────────────────────────────────────────────────────────

// Flat alphabetised list of all 22 tools (for the A-Z view mode)
const ALL_TOOLS_FLAT = CATEGORIES.flatMap((cat) => cat.tools).sort((a, b) =>
  a.label.localeCompare(b.label)
);

// View-mode tabs for the categories grid (3-view-mode switcher)
type ViewMode = 'category' | 'az' | 'compact';
const VIEW_TABS: { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'category', label: 'By Category', icon: LayoutGrid },
  { id: 'az', label: 'A-Z List', icon: Layers },
  { id: 'compact', label: 'Compact', icon: Grid3x3 },
];

export default function PdfHomePageClient() {
  const [viewMode, setViewMode] = useState<ViewMode>('category');

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: PREMIUM SPLIT-LAYOUT HERO
            Left = emotional hook + CTAs + trust badges
            Right = floating illustration with gradient blob background
            Pattern: smallpdf.com + ilovepdf.com
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from/10 via-background to-background">
          {/* Soft gradient blob backgrounds for depth */}
          <div className="absolute top-0 -right-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl opacity-60 pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl opacity-40 pointer-events-none" aria-hidden="true" />

          <div className="relative px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-16 lg:py-20">
            <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">

              {/* LEFT: Text + CTAs + trust badges */}
              <div className="text-center lg:text-left max-w-xl mx-auto lg:mx-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-4 sm:mb-5">
                  <Sparkles className="h-3.5 w-3.5" />
                  22 Free Browser-Based PDF Tools
                </div>
                <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.05] mb-4 sm:mb-5">
                  PDF tools that{' '}
                  <span className="relative inline-block">
                    <span className="relative z-10 bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to bg-clip-text text-transparent">
                      just work
                    </span>
                    <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 200 12" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M2 9C50 4 150 4 198 9" stroke="url(#underline-grad)" strokeWidth="3" strokeLinecap="round" fill="none" />
                      <defs>
                        <linearGradient id="underline-grad" x1="0" y1="0" x2="200" y2="0" gradientUnits="userSpaceOnUse">
                          <stop stopColor="var(--tw-gradient-from, #6366f1)" />
                          <stop offset="1" stopColor="var(--tw-gradient-to, #8b5cf6)" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </span>
                  .
                  <br className="hidden sm:block" /> In your browser.
                </h1>
                <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-lg mx-auto lg:mx-0">
                  Compress, merge, split, convert, edit, protect — 22 tools that run entirely on your device. No uploads, no sign-up, no watermark. Your PDF never leaves your browser.
                </p>

                {/* CTAs */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <a
                    href="#categories"
                    className="inline-flex items-center gap-1.5 px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-lg shadow-primary/30 no-underline"
                  >
                    Browse all 22 tools
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                  <Link
                    href="/pdf-compressor/"
                    className="inline-flex items-center gap-1.5 px-6 py-3 bg-background border border-border hover:border-primary/60 hover:bg-muted text-foreground text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-all no-underline"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Try Compressor
                  </Link>
                </div>

                {/* Trust badges */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
                  {TRUST_BADGES.map((badge) => {
                    const Icon = badge.icon;
                    return (
                      <div key={badge.label} className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground">
                        <div className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Icon className="h-3 w-3" />
                        </div>
                        <span className="font-semibold text-foreground/80">{badge.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: Premium illustration with floating effect */}
              <div className="relative mx-auto max-w-md lg:max-w-lg w-full">
                <div className="relative aspect-square">
                  {/* Glow background behind image */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-gradient-from/30 to-primary-gradient-to/30 rounded-3xl blur-2xl scale-110 opacity-70" aria-hidden="true" />

                  {/* The illustration */}
                  <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-2xl ring-1 ring-border/40 bg-gradient-to-br from-primary-gradient-from/5 to-primary-gradient-to/10">
                    <Image
                      src="/images/pdf-home/hero-illustration.png"
                      alt="Animated illustration of a PDF document with motion lines and floating tool icons — compression, merge, split, convert, edit, protect. Clean, browser-based, no upload to server."
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-contain p-3 sm:p-4"
                      priority
                    />
                  </div>

                  {/* Floating tool chip — top right */}
                  <div className="absolute top-4 -right-2 sm:-right-4 bg-card border border-border/60 rounded-full pl-2 pr-3 py-1.5 shadow-xl flex items-center gap-1.5">
                    <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">
                      <Minimize2 className="h-3 w-3" />
                    </div>
                    <span className="text-[10px] font-semibold text-foreground">Compress</span>
                  </div>

                  {/* Floating tool chip — bottom left */}
                  <div className="absolute bottom-6 -left-2 sm:-left-4 bg-card border border-border/60 rounded-full pl-2 pr-3 py-1.5 shadow-xl flex items-center gap-1.5">
                    <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Shield className="h-3 w-3" />
                    </div>
                    <span className="text-[10px] font-semibold text-foreground">100% Private</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: POPULAR TOOLS STRIP (8 most-used tools — smallpdf pattern)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-4 sm:mb-6">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Most Popular</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Start with the 8 most-used tools
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {POPULAR_TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link key={tool.href} href={tool.href} className="group no-underline">
                      <Card className="border-border/40 hover:border-primary/60 hover:shadow-xl hover:-translate-y-0.5 transition-all h-full overflow-hidden">
                        <CardContent className="p-4 sm:p-5 relative">
                          <div className={`inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent} text-white mb-3 shadow-md`}>
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors mb-0.5">
                            {tool.label}
                          </h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{tool.desc}</p>
                          <ArrowRight className="absolute top-1/2 right-3 sm:right-4 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: STATS BAR (4 big-number stats with icons)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 max-w-5xl mx-auto">
              {STATS.map((stat, idx) => (
                <div key={stat.label} className={`text-center ${idx < STATS.length - 1 ? 'lg:border-r lg:border-border/40' : ''}`}>
                  <div className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to bg-clip-text text-transparent mb-1.5">
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-foreground mb-0.5">{stat.label}</div>
                  <div className="text-[10px] sm:text-[11px] text-muted-foreground/70 leading-tight max-w-[20ch] mx-auto">{stat.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: CATEGORIES GRID — main tool index (22 tools) with 3-view-mode switcher
            Modes: "By Category" (grouped) | "A-Z List" (flat alphabetical) | "Compact" (dense icon grid)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="categories" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">All 22 Tools</div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-2 sm:mb-3">
                Pick the right tool for the job
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Every tool is free, browser-based, and works on any device. Switch views to browse by category, scan an alphabetical list, or use the compact icon grid.
              </p>
            </div>

            {/* 3-view-mode switcher (sticky-ish pill bar) */}
            <div className="flex justify-center mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-muted/60 border border-border/40">
                {VIEW_TABS.map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = viewMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewMode(tab.id)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-background text-foreground shadow-sm border border-border/60'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <TabIcon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ─── VIEW MODE 1: BY CATEGORY (grouped — default) ─── */}
            {viewMode === 'category' && (
              <div className="space-y-10 sm:space-y-14 max-w-6xl mx-auto">
                {CATEGORIES.map((cat) => {
                  const CatIcon = cat.icon;
                  return (
                    <div key={cat.id} id={cat.id} className="scroll-mt-14">
                      {/* Category header */}
                      <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
                        <div className={`inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accent} text-white shrink-0 shadow-md`}>
                          <CatIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-foreground leading-tight">{cat.name}</h3>
                          <p className="text-[11px] sm:text-xs text-muted-foreground leading-tight">{cat.blurb}</p>
                        </div>
                        <div className="ml-auto text-[10px] sm:text-xs text-muted-foreground/60 shrink-0 font-semibold uppercase tracking-wider">
                          {cat.tools.length} tool{cat.tools.length === 1 ? '' : 's'}
                        </div>
                      </div>

                      {/* Tool cards grid */}
                      <div className={`grid gap-3 sm:gap-4 ${cat.tools.length === 1 ? 'grid-cols-1 max-w-md' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                        {cat.tools.map((tool) => {
                          const ToolIcon = tool.icon;
                          return (
                            <Link key={tool.href} href={tool.href} className="group no-underline">
                              <Card className="border-border/40 hover:border-primary/60 hover:shadow-lg hover:-translate-y-0.5 transition-all h-full">
                                <CardContent className="p-4 sm:p-5">
                                  <div className="flex items-start gap-3">
                                    <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 group-hover:bg-primary/15 transition-colors">
                                      <ToolIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors">
                                          {tool.label}
                                        </h4>
                                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                      </div>
                                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1">{tool.desc}</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ─── VIEW MODE 2: A-Z LIST (flat alphabetical — uniform card grid) ─── */}
            {viewMode === 'az' && (
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {ALL_TOOLS_FLAT.map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                      <Link key={tool.href} href={tool.href} className="group no-underline">
                        <Card className="border-border/40 hover:border-primary/60 hover:shadow-lg hover:-translate-y-0.5 transition-all h-full">
                          <CardContent className="p-4 sm:p-5">
                            <div className="flex items-start gap-3">
                              <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 group-hover:bg-primary/15 transition-colors">
                                <ToolIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors">
                                    {tool.label}
                                  </h4>
                                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </div>
                                <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1">{tool.desc}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── VIEW MODE 3: COMPACT (icon-led dense grid — for scanners) ─── */}
            {viewMode === 'compact' && (
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
                  {ALL_TOOLS_FLAT.map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                      <Link
                        key={tool.href}
                        href={tool.href}
                        title={tool.desc}
                        className="group no-underline"
                      >
                        <Card className="border-border/40 hover:border-primary/60 hover:shadow-md hover:-translate-y-0.5 transition-all h-full">
                          <CardContent className="p-3 sm:p-4 text-center">
                            <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-2 group-hover:bg-primary/15 transition-colors">
                              <ToolIcon className="h-4 w-4 sm:h-5 w-5" />
                            </div>
                            <h4 className="text-[10px] sm:text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                              {tool.label}
                            </h4>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS — with workflow illustration
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">

              {/* Left: Workflow illustration */}
              <div className="relative order-2 lg:order-1">
                <div className="relative aspect-[1344/768] w-full max-w-xl mx-auto">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-gradient-from/20 to-primary-gradient-to/20 rounded-2xl blur-2xl scale-110 opacity-60" aria-hidden="true" />
                  <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl ring-1 ring-border/40 bg-card">
                    <Image
                      src="/images/pdf-home/workflow-illustration.png"
                      alt="Three-step workflow: upload your PDF, pick a tool, download the result"
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Right: 3 steps text */}
              <div className="order-1 lg:order-2">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mb-3 sm:mb-4">
                  Three steps. No sign-up.
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-md">
                  Pick a tool. Drop your PDF. Get the result. Everything runs inside your browser — no waiting in a queue, no upload progress bar, no email confirmation.
                </p>
                <div className="space-y-4">
                  {[
                    { icon: MousePointerClick, num: '01', title: 'Pick a Tool', desc: 'Browse the 6 categories above and pick the tool that matches your task. Every tool page shows you exactly what to do.' },
                    { icon: FileText, num: '02', title: 'Drop Your PDF', desc: 'Click the dropzone, drag and drop, or paste from clipboard. Your PDF stays on your device — no upload to any server.' },
                    { icon: Zap, num: '03', title: 'Get the Result', desc: 'Pick your options, click the action button, and the new PDF is ready in seconds. Download it straight to your device.' },
                  ].map((step) => {
                    const Icon = step.icon;
                    return (
                      <div key={step.num} className="flex items-start gap-4">
                        <div className="relative shrink-0">
                          <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <div className="absolute -top-1.5 -right-1.5 text-[9px] sm:text-[10px] font-bold text-primary/60 bg-background rounded-full px-1.5 py-0.5 border border-primary/20">
                            {step.num}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm sm:text-base font-bold text-foreground mb-1">{step.title}</h4>
                          <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5.5: WHAT YOU CAN DO — 4 visual feature cards (smallpdf "Keep Your Simple Tasks Simple" pattern)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-6xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">What You Can Do</div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-2 sm:mb-3">
                  Keep your simple tasks simple
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Four big things you can do with our 22 tools. Pick a category — every tool inside runs in your browser, free, with no sign-up.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {USE_CASE_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <Card key={feature.title} className="border-border/40 hover:border-primary/60 hover:shadow-lg transition-all h-full overflow-hidden">
                      <CardContent className="p-5 sm:p-6">
                        <div className="flex items-start gap-4 mb-3 sm:mb-4">
                          <div className={`inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.accent} text-white shrink-0 shadow-md`}>
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight">{feature.title}</h3>
                          </div>
                        </div>
                        <p className="text-[12px] sm:text-sm text-muted-foreground leading-relaxed mb-4">
                          {feature.desc}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {feature.tools.map((tool) => (
                            <span key={tool} className="inline-flex items-center px-2.5 py-1 rounded-full bg-muted/60 text-[10px] sm:text-[11px] font-semibold text-foreground/80 border border-border/40">
                              {tool}
                            </span>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: SEO CONTENT — Why browser-based PDF tools
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-6 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Browser-Based</div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Why use browser-based PDF tools?
                </h2>
              </div>
              <div className="space-y-4 text-[12px] sm:text-sm text-muted-foreground leading-relaxed">
                <p>
                  Browser-based PDF tools run entirely inside your web browser using JavaScript libraries like <strong className="text-foreground">pdf-lib</strong>, <strong className="text-foreground">pdf.js</strong>, and <strong className="text-foreground">JSZip</strong>. Your PDF file never leaves your device. There is no server upload, no copy of your file saved anywhere, and no tracking. This is fundamentally different from online PDF services that upload your file to a remote server, process it there, and send it back to you.
                </p>
                <p>
                  The <strong className="text-foreground">privacy benefit</strong> is the biggest reason to choose browser-based PDF tools. When you process a contract, an invoice, a tax form, or any sensitive document, the file stays on your device the entire time. No third party ever sees it. No server log records that you processed it. No copy of your file sits on a server waiting to be hacked, leaked, or subpoenaed. For anyone working with confidential, regulated, or personal information — lawyers, accountants, doctors, HR teams, small business owners — this is not a nice-to-have. It is a requirement.
                </p>
                <p>
                  The <strong className="text-foreground">speed benefit</strong> is the second reason. Because there is no upload step, there is no waiting for a 50 MB PDF to crawl to a server. There is no queue. There is no progress bar. You click a button, the JavaScript library does the work, and the result is ready in seconds. On a modern computer, compressing a 100-page PDF takes about the same time as opening it in a viewer.
                </p>
                <p>
                  The <strong className="text-foreground">cross-platform benefit</strong> is the third reason. Browser-based PDF tools work on any operating system — macOS, Windows, Linux, ChromeOS, iOS, Android — and on any modern browser — Chrome, Firefox, Safari, Edge, Brave. There is nothing to install. There is no plugin to update. There is no extension to whitelist. You open a URL, the tool works. For IT teams that do not want to push PDF software to every employee, for travelers who use public computers, for students on Chromebooks, for grandparents who do not know how to install software — browser-based PDF tools just work.
                </p>
                <p>
                  The <strong className="text-foreground">free-forever benefit</strong> is the fourth reason. None of these tools require a sign-up. None of them watermark your output. None of them limit you to 2 files per day or 5 MB per upload. You can use them as many times as you want, on as many files as you want, for personal or commercial work, forever. No subscription, no credit card, no email required.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: WHY CHOOSE US — 6 trust signals (smallpdf "Why Choose Smallpdf?" pattern)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-6xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-2 sm:mb-3">
                  Trusted by people who hate slow PDF tools
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Six reasons over a million people pick browser-based PDF tools over slow, sign-up-walled, watermark-heavy online services.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {TRUST_SIGNALS.map((signal) => {
                  const Icon = signal.icon;
                  return (
                    <div key={signal.title} className="group relative p-5 sm:p-6 rounded-2xl bg-card border border-border/40 hover:border-primary/40 hover:shadow-md transition-all">
                      <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3 sm:mb-4 group-hover:bg-primary/15 transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{signal.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{signal.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to free online PDF tools">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Free PDF Tools: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about browser-based PDF tools — what they are, how they work, who uses them, and how to pick the right one for your task.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Are Browser-Based PDF Tools?</h3>
                <p>
                  <strong>Browser-based PDF tools</strong> are web apps that read, write, and
                  edit PDF files entirely inside your web browser, with no software install
                  and no server upload. Instead of downloading Adobe Acrobat or paying for
                  Smallpdf, you open a web page, drop your PDF onto the page, click a button,
                  and get back the result — a compressed PDF, a split file, a merged document,
                  or a converted image, all generated on your device.
                </p>
                <p>
                  Think of them as a free workshop for PDF files. You bring the file, the
                  browser does the work, and you walk away with the result. Nothing is
                  uploaded. Nothing is tracked. Every operation runs locally with open-source
                  JavaScript libraries like pdf-lib, pdf.js, and jsPDF.
                </p>

                <h3>Why Use Our Free PDF Tools?</h3>
                <p>Here are five reasons people pick our tools:</p>
                <ul>
                  <li>
                    <strong>22 tools in one place.</strong> Compress, merge, split, rotate,
                    crop, watermark, redact, add text, add image, number pages, OCR, and
                    convert to and from JPG, HTML, Markdown, and more. One site, one bookmark,
                    every PDF task covered.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up.
                    No PDF is ever uploaded to a server. Every operation runs inside your
                    browser with pdf-lib, pdf.js, and jsPDF — perfect for contracts, IDs, and
                    other sensitive documents.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Use any tool as many times as you
                    want. No watermarks. No daily limits. No hidden fees. No free-tier
                    paywall like the cloud converters. The tools are free forever for everyone.
                  </li>
                  <li>
                    <strong>Works on any device.</strong> Desktop, laptop, tablet, mobile.
                    Mac, Windows, Linux, ChromeOS, iOS, Android. Any modern browser. No
                    install, no plugin, no extension. Open the page and the tool is ready.
                  </li>
                  <li>
                    <strong>Works offline after load.</strong> After the page loads, the tools
                    run offline because all processing happens locally in your browser. You
                    need an internet connection only to load the page the first time.
                  </li>
                </ul>

                <h3>How Browser-Based PDF Tools Work: A Simple Explanation</h3>
                <p>
                  Behind the screen, our tools use three open-source JavaScript libraries:
                  <strong>pdf-lib</strong> for writing and editing PDFs, <strong>pdf.js</strong>
                  for reading PDF content, and <strong>jsPDF</strong> for generating PDFs from
                  scratch. Each library runs entirely inside your browser, with no server
                  calls.
                </p>
                <p>
                  When you drop a PDF onto a tool, the browser reads the file from your disk
                  into memory (called an ArrayBuffer). The relevant library then parses the
                  PDF structure — pages, fonts, images, metadata — and applies the operation
                  you requested. For a compress, pdf-lib re-encodes images at lower quality.
                  For a split, pdf-lib writes selected pages to a new file. For a merge,
                  pdf-lib concatenates pages from multiple files. For a conversion, pdf.js
                  reads the text or renders each page to a canvas, and a second library like
                  jsPDF or JSZip writes the result.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, bank statements, tax forms, medical
                  records, or client documents stay completely private — perfect for sensitive
                  material you do not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using Any PDF Tool</h3>
                <p>Follow these four steps to use any tool on the site:</p>
                <ol>
                  <li>
                    <strong>Pick your tool.</strong> Scroll up to the categories grid and
                    click the tool that matches your task — Compress to shrink, Merge to
                    combine, Split to break apart, and so on. Each tool has its own page with
                    a drop zone and controls.
                  </li>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste from your clipboard with
                    Ctrl/Cmd + V. Most tools also accept multiple files for batch operations.
                  </li>
                  <li>
                    <strong>Set your options.</strong> Pick page size, orientation, margins,
                    quality, or any other options the tool exposes. Each tool shows only the
                    controls relevant to its task — no clutter.
                  </li>
                  <li>
                    <strong>Click the action button.</strong> Watch the progress bar move
                    (Processing…). When done, the result file downloads to your device. Most
                    tools finish in a few seconds even on a phone.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Tools in Action</h3>
                <p>Here are three real jobs where the right PDF tool saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 50 MB contract package shrunk to 5 MB.</strong> A lawyer has a
                    50 MB PDF contract package full of high-resolution scans that is too big
                    to email. They drop it into the PDF Compressor, pick medium quality, and
                    click Compress. The result is a 5 MB PDF that attaches cleanly to any
                    email — same content, one-tenth the size.
                  </li>
                  <li>
                    <strong>10 PDF reports merged into one quarterly review.</strong> A
                    consultant has 10 separate PDF reports from each business unit and needs
                    one combined quarterly review for the client. They drop all 10 into the
                    PDF Merger, click Merge, and get back one 100-page PDF in the right order —
                    no copy-paste, no re-typing.
                  </li>
                  <li>
                    <strong>A 200-page PDF split into 5 chapter files.</strong> A teacher has
                    a 200-page textbook PDF and wants to share only chapter 3 (pages 51 to 90)
                    with their class. They drop the PDF into the PDF Splitter, pick pages 51
                    to 90, click Split, and get back a clean 40-page PDF for the class.
                  </li>
                </ul>

                <h3>Who Uses PDF Tools? Industries and Roles</h3>
                <p>Lots of people need to work with PDFs every day. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal &amp; contracts.</strong> Lawyers compress, merge, split,
                    watermark, and redact contracts, briefs, and filings. They also compare
                    revised contracts to spot changes a counterparty made before signing.
                  </li>
                  <li>
                    <strong>HR &amp; compliance.</strong> HR leads merge signed offer letters,
                    split employee handbooks into chapter files, redact sensitive data from
                    compliance docs, and compare revised policy PDFs to brief the team.
                  </li>
                  <li>
                    <strong>Office workers &amp; admins.</strong> Office workers merge scanned
                    receipts into expense reports, compress large PDFs for email, split big
                    files for the file-size limit, and rotate sideways pages for printing.
                  </li>
                  <li>
                    <strong>Students &amp; teachers.</strong> Students merge lecture notes,
                    split textbook chapters, add page numbers, and convert PDFs to images for
                    slide decks. Teachers do the same with handouts and worksheets.
                  </li>
                  <li>
                    <strong>Designers &amp; marketers.</strong> Designers compress portfolio
                    PDFs, watermark pitch decks, and add images to brand books. Marketers
                    convert PDFs to images for social posts and to HTML for blog content.
                  </li>
                </ul>

                <h3>PDF Tools Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about PDF tools. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDF is the standard for shared
                    documents because it looks the same on every phone, tablet, and computer.</dd>
                  </div>
                  <div>
                    <dt><strong>Browser-Based</strong></dt>
                    <dd>A tool that runs entirely inside your web browser, with no software
                    install and no server upload. All processing happens locally with
                    JavaScript libraries. The opposite is a cloud converter that uploads your
                    file to a server.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>An open-source JavaScript library that creates and edits PDF files in
                    the browser. We use it for compress, merge, split, rotate, crop,
                    watermark, redact, and add-text operations — all on your device.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and reads
                    PDF files inside a browser. We use it for text extraction (PDF to HTML,
                    PDF to Markdown, PDF Compare) and for rendering pages to images (PDF to
                    JPG).</dd>
                  </div>
                  <div>
                    <dt><strong>jsPDF</strong></dt>
                    <dd>An open-source JavaScript library that writes PDF files from scratch
                    in the browser. We use it for generating PDFs from images (JPG to PDF,
                    Image to PDF) and from HTML or text content (HTML to PDF).</dd>
                  </div>
                  <div>
                    <dt><strong>Lossless vs Lossy</strong></dt>
                    <dd>Two ways to compress data. Lossless keeps every detail exactly (PNG
                    images, PDF text). Lossy throws away some detail to make smaller files
                    (JPG images, compressed PDFs with image quality reduction). Most PDF
                    compress tools use lossy compression on embedded images.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your PDF work will be fast and painless:</p>
                <ul>
                  <li>
                    <strong>Pick the right tool for the task.</strong> Compress to shrink file
                    size, Merge to combine files, Split to break them apart, Rotate to fix
                    sideways pages, Watermark to brand, Redact to hide sensitive data. Pick
                    the tool that matches your goal.
                  </li>
                  <li>
                    <strong>Test on a small file first.</strong> Drop a 3-page PDF, run the
                    tool, and check the output. Confirm the result looks right before you run
                    a 200-page document through.
                  </li>
                  <li>
                    <strong>Use the right page size for your region.</strong> A4 outside the
                    US, Letter in the US and Canada. When in doubt, ask the recipient — the
                    wrong page size will print with awkward scaling.
                  </li>
                  <li>
                    <strong>Compress before you email.</strong> Email attachment limits are
                    usually 10 MB to 25 MB. Run large PDFs through the Compressor first so
                    they fit comfortably under the limit.
                  </li>
                  <li>
                    <strong>Keep originals safe.</strong> Most tools produce a new file rather
                    than editing the original. Keep your original PDF safe in case you need
                    to undo or rerun the operation with different settings.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF problems:</p>
                <ul>
                  <li>
                    <strong>Uploading sensitive PDFs to cloud converters.</strong> Cloud
                    converters like Smallpdf and iLovePDF upload your file to a third-party
                    server. For sensitive contracts, IDs, or medical records, use a
                    browser-based tool instead so your file never leaves your device.
                  </li>
                  <li>
                    <strong>Picking the wrong tool for the task.</strong> Split when you
                    should Merge, Compress when you should Redact, or Rotate when you should
                    Crop. Read the tool name and description carefully before you click.
                  </li>
                  <li>
                    <strong>Forgetting to check the result.</strong> Always open the output
                    PDF after the tool runs to confirm the result looks right. Catch missing
                    pages, wrong orientation, or oversized files before you share.
                  </li>
                  <li>
                    <strong>Expecting scanned PDFs to have a text layer.</strong> A scanned
                    PDF is just photos of pages with no text inside. Tools that read text (PDF
                    to HTML, PDF to Markdown, PDF Compare) will return empty results on
                    scans. Run an OCR tool first to add a text layer.
                  </li>
                </ul>

                <h3>Browser-Based PDF Tools vs Cloud Converters</h3>
                <p>
                  <strong>Cloud converters</strong> like Smallpdf, iLovePDF, and Adobe online
                  offer many of the same operations. The trade-off is that every file is
                  uploaded to a third-party server, free tiers are limited (often 2 tasks per
                  day), watermarks are common, and queues happen during peak hours. They
                  also require an account after a few uses.
                </p>
                <p>
                  <strong>Browser-based PDF tools</strong> like ours run every operation
                  locally inside your browser. The trade-off is that very large files (over
                  a few hundred MB) can strain your device memory. The upside is instant,
                  private, free, and unlimited — no uploads, no account, no watermark, no
                  daily limit. Use a cloud converter when you need advanced features like OCR
                  on scanned PDFs or server-side rendering; use our browser-based tools for
                  everything else.
                </p>

                <h3>Ready to Get Started with Our PDF Tools?</h3>
                <p>
                  You now know what browser-based PDF tools are, how pdf-lib, pdf.js, and
                  jsPDF work together inside your browser, who uses them, and what mistakes
                  to avoid. The next step is to try one yourself. Scroll up to the categories
                  grid, pick the tool that matches your task, drop your PDF onto the upload
                  zone, and click the action button. In a few seconds you will have the
                  result file on your device. Every tool is free, private, and runs fully
                  inside your browser.
                </p>
                <p>
                  <a href="#categories">Jump back to the PDF tools grid above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to free online PDF tools">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Free PDF Tools: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about browser-based PDF tools — what they are, how they work, who uses them, and how to pick the right one for your task.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Are Browser-Based PDF Tools?</h3>
                <p>
                  <strong>Browser-based PDF tools</strong> are web apps that read, write, and
                  edit PDF files entirely inside your web browser, with no software install
                  and no server upload. Instead of downloading Adobe Acrobat or paying for
                  Smallpdf, you open a web page, drop your PDF onto the page, click a button,
                  and get back the result — a compressed PDF, a split file, a merged document,
                  or a converted image, all generated on your device.
                </p>
                <p>
                  Think of them as a free workshop for PDF files. You bring the file, the
                  browser does the work, and you walk away with the result. Nothing is
                  uploaded. Nothing is tracked. Every operation runs locally with open-source
                  JavaScript libraries like pdf-lib, pdf.js, and jsPDF.
                </p>

                <h3>Why Use Our Free PDF Tools?</h3>
                <p>Here are five reasons people pick our tools:</p>
                <ul>
                  <li>
                    <strong>22 tools in one place.</strong> Compress, merge, split, rotate,
                    crop, watermark, redact, add text, add image, number pages, OCR, and
                    convert to and from JPG, HTML, Markdown, and more. One site, one bookmark,
                    every PDF task covered.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up.
                    No PDF is ever uploaded to a server. Every operation runs inside your
                    browser with pdf-lib, pdf.js, and jsPDF — perfect for contracts, IDs, and
                    other sensitive documents.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Use any tool as many times as you
                    want. No watermarks. No daily limits. No hidden fees. No free-tier
                    paywall like the cloud converters. The tools are free forever for everyone.
                  </li>
                  <li>
                    <strong>Works on any device.</strong> Desktop, laptop, tablet, mobile.
                    Mac, Windows, Linux, ChromeOS, iOS, Android. Any modern browser. No
                    install, no plugin, no extension. Open the page and the tool is ready.
                  </li>
                  <li>
                    <strong>Works offline after load.</strong> After the page loads, the tools
                    run offline because all processing happens locally in your browser. You
                    need an internet connection only to load the page the first time.
                  </li>
                </ul>

                <h3>How Browser-Based PDF Tools Work: A Simple Explanation</h3>
                <p>
                  Behind the screen, our tools use three open-source JavaScript libraries:
                  <strong>pdf-lib</strong> for writing and editing PDFs, <strong>pdf.js</strong>
                  for reading PDF content, and <strong>jsPDF</strong> for generating PDFs from
                  scratch. Each library runs entirely inside your browser, with no server
                  calls.
                </p>
                <p>
                  When you drop a PDF onto a tool, the browser reads the file from your disk
                  into memory (called an ArrayBuffer). The relevant library then parses the
                  PDF structure — pages, fonts, images, metadata — and applies the operation
                  you requested. For a compress, pdf-lib re-encodes images at lower quality.
                  For a split, pdf-lib writes selected pages to a new file. For a merge,
                  pdf-lib concatenates pages from multiple files. For a conversion, pdf.js
                  reads the text or renders each page to a canvas, and a second library like
                  jsPDF or JSZip writes the result.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, bank statements, tax forms, medical
                  records, or client documents stay completely private — perfect for sensitive
                  material you do not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using Any PDF Tool</h3>
                <p>Follow these four steps to use any tool on the site:</p>
                <ol>
                  <li>
                    <strong>Pick your tool.</strong> Scroll up to the categories grid and
                    click the tool that matches your task — Compress to shrink, Merge to
                    combine, Split to break apart, and so on. Each tool has its own page with
                    a drop zone and controls.
                  </li>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste from your clipboard with
                    Ctrl/Cmd + V. Most tools also accept multiple files for batch operations.
                  </li>
                  <li>
                    <strong>Set your options.</strong> Pick page size, orientation, margins,
                    quality, or any other options the tool exposes. Each tool shows only the
                    controls relevant to its task — no clutter.
                  </li>
                  <li>
                    <strong>Click the action button.</strong> Watch the progress bar move
                    (Processing…). When done, the result file downloads to your device. Most
                    tools finish in a few seconds even on a phone.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Tools in Action</h3>
                <p>Here are three real jobs where the right PDF tool saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 50 MB contract package shrunk to 5 MB.</strong> A lawyer has a
                    50 MB PDF contract package full of high-resolution scans that is too big
                    to email. They drop it into the PDF Compressor, pick medium quality, and
                    click Compress. The result is a 5 MB PDF that attaches cleanly to any
                    email — same content, one-tenth the size.
                  </li>
                  <li>
                    <strong>10 PDF reports merged into one quarterly review.</strong> A
                    consultant has 10 separate PDF reports from each business unit and needs
                    one combined quarterly review for the client. They drop all 10 into the
                    PDF Merger, click Merge, and get back one 100-page PDF in the right order —
                    no copy-paste, no re-typing.
                  </li>
                  <li>
                    <strong>A 200-page PDF split into 5 chapter files.</strong> A teacher has
                    a 200-page textbook PDF and wants to share only chapter 3 (pages 51 to 90)
                    with their class. They drop the PDF into the PDF Splitter, pick pages 51
                    to 90, click Split, and get back a clean 40-page PDF for the class.
                  </li>
                </ul>

                <h3>Who Uses PDF Tools? Industries and Roles</h3>
                <p>Lots of people need to work with PDFs every day. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal &amp; contracts.</strong> Lawyers compress, merge, split,
                    watermark, and redact contracts, briefs, and filings. They also compare
                    revised contracts to spot changes a counterparty made before signing.
                  </li>
                  <li>
                    <strong>HR &amp; compliance.</strong> HR leads merge signed offer letters,
                    split employee handbooks into chapter files, redact sensitive data from
                    compliance docs, and compare revised policy PDFs to brief the team.
                  </li>
                  <li>
                    <strong>Office workers &amp; admins.</strong> Office workers merge scanned
                    receipts into expense reports, compress large PDFs for email, split big
                    files for the file-size limit, and rotate sideways pages for printing.
                  </li>
                  <li>
                    <strong>Students &amp; teachers.</strong> Students merge lecture notes,
                    split textbook chapters, add page numbers, and convert PDFs to images for
                    slide decks. Teachers do the same with handouts and worksheets.
                  </li>
                  <li>
                    <strong>Designers &amp; marketers.</strong> Designers compress portfolio
                    PDFs, watermark pitch decks, and add images to brand books. Marketers
                    convert PDFs to images for social posts and to HTML for blog content.
                  </li>
                </ul>

                <h3>PDF Tools Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about PDF tools. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDF is the standard for shared
                    documents because it looks the same on every phone, tablet, and computer.</dd>
                  </div>
                  <div>
                    <dt><strong>Browser-Based</strong></dt>
                    <dd>A tool that runs entirely inside your web browser, with no software
                    install and no server upload. All processing happens locally with
                    JavaScript libraries. The opposite is a cloud converter that uploads your
                    file to a server.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>An open-source JavaScript library that creates and edits PDF files in
                    the browser. We use it for compress, merge, split, rotate, crop,
                    watermark, redact, and add-text operations — all on your device.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and reads
                    PDF files inside a browser. We use it for text extraction (PDF to HTML,
                    PDF to Markdown, PDF Compare) and for rendering pages to images (PDF to
                    JPG).</dd>
                  </div>
                  <div>
                    <dt><strong>jsPDF</strong></dt>
                    <dd>An open-source JavaScript library that writes PDF files from scratch
                    in the browser. We use it for generating PDFs from images (JPG to PDF,
                    Image to PDF) and from HTML or text content (HTML to PDF).</dd>
                  </div>
                  <div>
                    <dt><strong>Lossless vs Lossy</strong></dt>
                    <dd>Two ways to compress data. Lossless keeps every detail exactly (PNG
                    images, PDF text). Lossy throws away some detail to make smaller files
                    (JPG images, compressed PDFs with image quality reduction). Most PDF
                    compress tools use lossy compression on embedded images.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your PDF work will be fast and painless:</p>
                <ul>
                  <li>
                    <strong>Pick the right tool for the task.</strong> Compress to shrink file
                    size, Merge to combine files, Split to break them apart, Rotate to fix
                    sideways pages, Watermark to brand, Redact to hide sensitive data. Pick
                    the tool that matches your goal.
                  </li>
                  <li>
                    <strong>Test on a small file first.</strong> Drop a 3-page PDF, run the
                    tool, and check the output. Confirm the result looks right before you run
                    a 200-page document through.
                  </li>
                  <li>
                    <strong>Use the right page size for your region.</strong> A4 outside the
                    US, Letter in the US and Canada. When in doubt, ask the recipient — the
                    wrong page size will print with awkward scaling.
                  </li>
                  <li>
                    <strong>Compress before you email.</strong> Email attachment limits are
                    usually 10 MB to 25 MB. Run large PDFs through the Compressor first so
                    they fit comfortably under the limit.
                  </li>
                  <li>
                    <strong>Keep originals safe.</strong> Most tools produce a new file rather
                    than editing the original. Keep your original PDF safe in case you need
                    to undo or rerun the operation with different settings.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF problems:</p>
                <ul>
                  <li>
                    <strong>Uploading sensitive PDFs to cloud converters.</strong> Cloud
                    converters like Smallpdf and iLovePDF upload your file to a third-party
                    server. For sensitive contracts, IDs, or medical records, use a
                    browser-based tool instead so your file never leaves your device.
                  </li>
                  <li>
                    <strong>Picking the wrong tool for the task.</strong> Split when you
                    should Merge, Compress when you should Redact, or Rotate when you should
                    Crop. Read the tool name and description carefully before you click.
                  </li>
                  <li>
                    <strong>Forgetting to check the result.</strong> Always open the output
                    PDF after the tool runs to confirm the result looks right. Catch missing
                    pages, wrong orientation, or oversized files before you share.
                  </li>
                  <li>
                    <strong>Expecting scanned PDFs to have a text layer.</strong> A scanned
                    PDF is just photos of pages with no text inside. Tools that read text (PDF
                    to HTML, PDF to Markdown, PDF Compare) will return empty results on
                    scans. Run an OCR tool first to add a text layer.
                  </li>
                </ul>

                <h3>Browser-Based PDF Tools vs Cloud Converters</h3>
                <p>
                  <strong>Cloud converters</strong> like Smallpdf, iLovePDF, and Adobe online
                  offer many of the same operations. The trade-off is that every file is
                  uploaded to a third-party server, free tiers are limited (often 2 tasks per
                  day), watermarks are common, and queues happen during peak hours. They
                  also require an account after a few uses.
                </p>
                <p>
                  <strong>Browser-based PDF tools</strong> like ours run every operation
                  locally inside your browser. The trade-off is that very large files (over
                  a few hundred MB) can strain your device memory. The upside is instant,
                  private, free, and unlimited — no uploads, no account, no watermark, no
                  daily limit. Use a cloud converter when you need advanced features like OCR
                  on scanned PDFs or server-side rendering; use our browser-based tools for
                  everything else.
                </p>

                <h3>Ready to Get Started with Our PDF Tools?</h3>
                <p>
                  You now know what browser-based PDF tools are, how pdf-lib, pdf.js, and
                  jsPDF work together inside your browser, who uses them, and what mistakes
                  to avoid. The next step is to try one yourself. Scroll up to the categories
                  grid, pick the tool that matches your task, drop your PDF onto the upload
                  zone, and click the action button. In a few seconds you will have the
                  result file on your device. Every tool is free, private, and runs fully
                  inside your browser.
                </p>
                <p>
                  <a href="#categories">Jump back to the PDF tools grid above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to overflow-hidden">
          {/* Decorative floating shapes for depth */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl opacity-50 pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white/10 rounded-full blur-3xl opacity-30 pointer-events-none" aria-hidden="true" />

          <div className="relative px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-12 sm:py-16 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Ready to start?
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white mb-3 sm:mb-4 leading-tight">
              Your PDF is one click away.
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-white/80 mb-6 sm:mb-8 max-w-xl mx-auto leading-relaxed">
              Pick any of the 22 free PDF tools. No sign-up, no upload, no watermark. Your PDF never leaves your device.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <Link
                href="/pdf-compressor/"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-xl no-underline"
              >
                <Minimize2 className="h-4 w-4" /> Start with PDF Compressor
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-white/10 text-white border border-white/30 hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-all no-underline"
              >
                Browse all 22 tools
              </a>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ (8 questions matching JSON-LD FAQPage schema)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-6 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Common questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-xl border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
