'use client';

/**
 * PdfHomePageClient — marketing landing page for the PDF tools category.
 *
 * Route: /pdf/
 *
 * Purpose:
 *  - Introduces all 22 PDF tools organized by category
 *  - Boosts SEO + ranking via internal links to every PDF tool
 *  - Helps users discover the right tool for their task
 *  - Provides long-form SEO content (browser-based PDF tools, privacy, etc.)
 *
 * Layout:
 *  - Hero (large marketing-style, NOT the small PdfToolHero used on per-tool pages)
 *  - Stats bar (4 marketing stats for SEO)
 *  - Categories grid (6 categories × ~3-4 tools each = 22 tools total)
 *  - Why browser-based (SEO content)
 *  - How it works (3 steps)
 *  - FAQ (8 questions)
 *  - Final CTA
 *  - PremiumFooter (sticky)
 *
 * Uses ContentPageShell (same wrapper as the per-tool pages) for nav consistency.
 */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Minimize2, Merge, Scissors, FileImage, FileText, RotateCw,
  Code2, FileCode, Crop, Trash2, ArrowUpDown, Stamp,
  Hash, Lock, Unlock, Info, LayoutGrid, EyeOff,
  GitCompareArrows, Braces, FileInput, Type,
  Shield, Zap, Globe, Star, ArrowRight,
  Layers, FileDown, MousePointerClick, Search,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import ContentPageShell from '@/components/shared/ContentPageShell';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const MARKETING_STATS = [
  { icon: Layers, label: '22 Free Tools', detail: 'One for every PDF job' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No upload, no server' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Globe, label: 'Works Anywhere', detail: 'Mac, Windows, Linux, mobile' },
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
  tools: ToolEntry[];
};

const CATEGORIES: CategoryEntry[] = [
  {
    id: 'organize',
    name: 'Organize & Manage Pages',
    blurb: 'Combine, split, reorder, delete, or number the pages of any PDF.',
    icon: LayoutGrid,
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
    tools: [
      { href: '/pdf-compressor/', label: 'PDF Compressor', desc: 'Three compression levels — pick the size you need.', icon: Minimize2 },
    ],
  },
  {
    id: 'convert',
    name: 'Convert To & From PDF',
    blurb: 'Switch between PDF and other formats — JPG, PNG, HTML, Markdown.',
    icon: FileCode,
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
    tools: [
      { href: '/pdf-metadata/', label: 'PDF Metadata', desc: 'Edit title, author, subject, keywords, dates. See file info.', icon: Info },
      { href: '/pdf-compare/', label: 'PDF Compare', desc: 'Side-by-side diff of two PDFs. Green = added, red = removed.', icon: GitCompareArrows },
    ],
  },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast — Real Time', desc: 'Click a button and get the result in seconds. pdf-lib + pdf.js do all the work inside your browser. No waiting in a queue, no page reload, no upload progress bar.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. All processing happens locally in your browser. No uploads, no tracking, no server-side copy of your file saved anywhere.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. macOS, Windows, Linux, ChromeOS, iOS, Android. No install, no plugin, no extension needed.', color: 'from-teal-600 to-teal-500' },
  { icon: Star, title: 'Free Forever', desc: 'All 22 tools are 100% free with no sign-up, no watermark, no file limits, no daily quota. Use them as much as you want, for personal or commercial work.', color: 'from-amber-600 to-amber-500' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Pick a Tool', desc: 'Browse the categories above and pick the tool that matches your task. Every tool page shows you exactly what to do.' },
  { icon: FileDown, title: '2. Upload Your PDF', desc: 'Click the dropzone, drag and drop, or paste from clipboard. Your PDF stays on your device — no upload to any server.' },
  { icon: Zap, title: '3. Get the Result', desc: 'Pick your options, click the action button, and the new PDF is ready in seconds. Download it to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Are these PDF tools really free?', a: 'Yes. All 22 PDF tools on QREndlessPro are 100% free with no sign-up, no watermark, and no upload limits. Use them as many times as you want, on as many files as you want, forever.' },
  { q: 'Do these PDF tools upload my files to a server?', a: 'No. Every PDF tool runs entirely inside your browser using pdf-lib, pdf.js, and JSZip. Your PDF files never leave your device. There is no server upload, no tracking, no copy of your file saved anywhere.' },
  { q: 'Do I need to install any software?', a: 'No. All you need is a modern web browser (Chrome, Firefox, Safari, Edge, Brave, or any other). The tools work on desktop, laptop, tablet, and mobile. No install, no plugin, no extension.' },
  { q: 'Do these tools work on Mac, Windows, and Linux?', a: 'Yes. Because the tools run in your browser, they work on any operating system — macOS, Windows, Linux, ChromeOS, iOS, Android. The only requirement is a modern web browser.' },
  { q: 'Can I use these tools offline?', a: 'After the page loads, the tools work offline because all processing happens locally in your browser. You need an internet connection only to load the page the first time.' },
  { q: 'Is there a file size or page limit?', a: 'There is no artificial limit. The only limit is your device memory. Files up to a few hundred MB and PDFs with thousands of pages work fine on most modern computers.' },
  { q: 'Will my PDF have a watermark after editing?', a: 'No. None of our tools add a watermark to your PDF. The only exception is the PDF Watermark tool, which adds a watermark only if you explicitly type one in.' },
  { q: 'Can I use these tools for commercial use?', a: 'Yes. The tools are free for personal and commercial use. Process contracts, invoices, reports, slide decks — anything you need for your work or business.' },
];

const POPULAR_TOOLS = [
  { href: '/pdf-compressor/', label: 'PDF Compressor', desc: 'Most used — shrink any PDF in seconds.' },
  { href: '/pdf-merger/', label: 'PDF Merger', desc: 'Combine many PDFs into one file.' },
  { href: '/pdf-splitter/', label: 'PDF Splitter', desc: 'Break one PDF into many files.' },
  { href: '/pdf-to-jpg/', label: 'PDF to JPG', desc: 'Convert PDF pages to images.' },
];

// ─── Page Component ──────────────────────────────────────────────────────────

export default function PdfHomePageClient() {
  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (large marketing-style for the category landing)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-gradient-to-br from-primary-gradient-from/10 via-background to-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-16 lg:py-20">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4 sm:mb-5">
                <FileText className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-2">
                22 Free Online PDF Tools
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.05] mb-3 sm:mb-4">
                Free PDF Tools —<br className="hidden sm:block" /> 100% Browser-Based
              </h1>
              <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-5 sm:mb-7">
                Compress, merge, split, convert, edit, protect, redact, compare — 22 free PDF tools that run entirely inside your browser. No sign-up, no upload, no watermark. Your PDF never leaves your device.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <Link
                  href="/pdf-compressor/"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-lg no-underline"
                >
                  <Minimize2 className="h-4 w-4" /> Try PDF Compressor
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
                <a
                  href="#categories"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-background border border-border text-foreground hover:bg-muted text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform no-underline"
                >
                  Browse all 22 tools
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 max-w-5xl mx-auto">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: FEATURE CARDS
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{card.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: CATEGORIES GRID (the main tool index)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="categories" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">All 22 Tools</div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground mb-2 sm:mb-3">
                Pick the Right Tool for the Job
              </h2>
              <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Every tool is free, browser-based, and works on any device. Pick a category to jump straight to the tool you need.
              </p>
            </div>

            <div className="space-y-6 sm:space-y-8 max-w-6xl mx-auto">
              {CATEGORIES.map((cat) => {
                const CatIcon = cat.icon;
                return (
                  <div key={cat.id} id={cat.id} className="scroll-mt-14">
                    <div className="flex items-center gap-3 mb-3 sm:mb-4">
                      <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                        <CatIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight">{cat.name}</h3>
                        <p className="text-[11px] sm:text-xs text-muted-foreground leading-tight">{cat.blurb}</p>
                      </div>
                      <div className="ml-auto text-[10px] sm:text-xs text-muted-foreground/60 shrink-0">
                        {cat.tools.length} tool{cat.tools.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className={`grid gap-3 sm:gap-4 ${cat.tools.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                      {cat.tools.map((tool) => {
                        const ToolIcon = tool.icon;
                        return (
                          <Link key={tool.href} href={tool.href} className="group no-underline">
                            <Card className="border-border/40 hover:border-primary/60 hover:shadow-md transition-all h-full">
                              <CardContent className="p-4 sm:p-5">
                                <div className="flex items-start gap-3">
                                  <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                    <ToolIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors">{tool.label}</h4>
                                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary transition-all shrink-0" />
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
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS (3 steps)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Three Steps. No Sign-up.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              {HOW_IT_WORKS.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="text-center p-4 sm:p-5 rounded-xl border border-border/40 bg-card">
                    <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{step.title}</h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: SEO CONTENT — Why browser-based PDF tools
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Browser-Based</div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Why Use Browser-Based PDF Tools?
                </h2>
              </div>
              <div className="space-y-4 text-[12px] sm:text-sm text-muted-foreground leading-relaxed">
                <p>
                  Browser-based PDF tools run entirely inside your web browser using JavaScript libraries like <strong className="text-foreground">pdf-lib</strong>, <strong className="text-foreground">pdf.js</strong>, and <strong className="text-foreground">JSZip</strong>. Your PDF file never leaves your device. There is no server upload, no copy of your file saved anywhere, and no tracking. This is fundamentally different from online PDF services that upload your file to a remote server, process it there, and send it back to you.
                </p>
                <p>
                  The privacy benefit is the biggest reason to choose browser-based PDF tools. When you process a contract, an invoice, a tax form, or any sensitive document, the file stays on your device the entire time. No third party ever sees it. No server log records that you processed it. No copy of your file sits on a server waiting to be hacked, leaked, or subpoenaed. For anyone working with confidential, regulated, or personal information — lawyers, accountants, doctors, HR teams, small business owners — this is not a nice-to-have. It is a requirement.
                </p>
                <p>
                  The speed benefit is the second reason. Because there is no upload step, there is no waiting for a 50 MB PDF to crawl to a server. There is no queue. There is no progress bar. You click a button, the JavaScript library does the work, and the result is ready in seconds. On a modern computer, compressing a 100-page PDF takes about the same time as opening it in a viewer.
                </p>
                <p>
                  The cross-platform benefit is the third reason. Browser-based PDF tools work on any operating system — macOS, Windows, Linux, ChromeOS, iOS, Android — and on any modern browser — Chrome, Firefox, Safari, Edge, Brave. There is nothing to install. There is no plugin to update. There is no extension to whitelist. You open a URL, the tool works. For IT teams that do not want to push PDF software to every employee, for travelers who use public computers, for students on Chromebooks, for grandparents who do not know how to install software — browser-based PDF tools just work.
                </p>
                <p>
                  The free-forever benefit is the fourth reason. None of these tools require a sign-up. None of them watermark your output. None of them limit you to 2 files per day or 5 MB per upload. You can use them as many times as you want, on as many files as you want, for personal or commercial work, forever. No subscription, no credit card, no email required.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: POPULAR TOOLS (shortcuts to the most-used)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Most Popular</div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                The 4 Most-Used PDF Tools
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto">
              {POPULAR_TOOLS.map((tool) => (
                <Link key={tool.href} href={tool.href} className="group no-underline">
                  <Card className="border-border/40 hover:border-primary/60 hover:shadow-md transition-all h-full text-center">
                    <CardContent className="p-4 sm:p-5">
                      <h4 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors mb-1">{tool.label}</h4>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight">{tool.desc}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 9: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14 text-center">
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-white mb-2 sm:mb-3">
              Ready to Work on Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-5 sm:mb-6 max-w-xl mx-auto">
              Pick any of the 22 free PDF tools above. No sign-up, no upload, no watermark. Your PDF never leaves your device.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <Link
                href="/pdf-compressor/"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline"
              >
                <Minimize2 className="h-4 w-4" /> Start with PDF Compressor
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white/10 text-white border border-white/30 hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform no-underline"
              >
                Browse all 22 tools
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
