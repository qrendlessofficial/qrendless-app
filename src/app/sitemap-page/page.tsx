/**
 * QREndless — HTML Sitemap Page
 * ─────────────────────────────────────────────────────────────────────────────
 * A crawlable HTML sitemap for Googlebot with proper <Link> tags to every page.
 * This provides:
 *   1. Crawlable <a href> links that Googlebot can follow
 *   2. PageRank distribution to all pages
 *   3. Discovery hub for orphan pages
 *
 * Server Component — no 'use client' directive.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from '@/components/shared/sprite-icons';
import { BLOG_POSTS } from '@/lib/blog-data';
import { TOOL_ROUTES, UTILITY_ROUTES, BASE_URL } from '@/lib/route-config';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── Metadata ────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'Sitemap | QREndless',
  description:
    'Complete HTML sitemap for QREndless — find all QR code tools, blog articles, and legal pages. Every page on the site listed with direct links.',
  alternates: {
    canonical: `${BASE_URL}/sitemap-page/`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

// ─── Tool Display Names ──────────────────────────────────────────────────────

const TOOL_DISPLAY: Record<string, { label: string; desc: string }> = {
  single: { label: 'QR Code Generator', desc: 'Create QR codes for URLs, text, WiFi, vCards, and 30+ more types' },
  bulk: { label: 'Bulk QR Code Generator', desc: 'Generate hundreds of QR codes at once from a spreadsheet' },
  customize: { label: 'QR Code Customizer', desc: 'Add logos, colors, gradients, and custom shapes to QR codes' },
  scanner: { label: 'QR Code Scanner', desc: 'Scan QR codes and barcodes using your camera or uploaded images' },
  converter: { label: 'QR Code Enhancer', desc: 'Upscale, sharpen, and improve low-quality QR code images' },
  decoder: { label: 'QR Code Decoder', desc: 'Decode and extract data from existing QR code images' },
};

const UTILITY_DISPLAY: Record<string, { label: string; desc: string }> = {
  about: { label: 'About Us', desc: 'Learn about QREndless and our mission' },
  contact: { label: 'Contact Us', desc: 'Get in touch with our team' },
  privacy: { label: 'Privacy Policy', desc: 'How we handle your data and privacy' },
  terms: { label: 'Terms of Service', desc: 'Terms and conditions for using QREndless' },
  disclaimer: { label: 'Disclaimer', desc: 'Legal disclaimer and limitations' },
  cookies: { label: 'Cookie Policy', desc: 'How we use cookies and tracking technologies' },
};

// ─── Page Component ──────────────────────────────────────────────────────────

export default function SitemapPage() {
  // Group blog posts by category
  const blogCategories = BLOG_POSTS.reduce<Record<string, typeof BLOG_POSTS>>(
    (acc, post) => {
      const cat = post.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(post);
      return acc;
    },
    {}
  );

  const totalPages =
    1 + // Home
    TOOL_ROUTES.length +
    1 + // Blog index
    BLOG_POSTS.length +
    UTILITY_ROUTES.length +
    1; // Sitemap page itself

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* ── Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. ── */}
      <ContentPageHeader />
      <main id="main-content" className="flex-1">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* ── Back to Home (same pattern as /about/ and other content pages) ── */}
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        {/* ── Page Heading ── */}
        <div className="mb-10 sm:mb-12">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-sm shadow-primary/20">
              <svg
                className="h-5 w-5 text-primary-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground">
                Sitemap
              </h1>
              <p className="text-sm text-muted-foreground">
                QREndless
              </p>
            </div>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
            A complete index of every page on QREndless. All{' '}
            <Badge variant="secondary" className="text-xs font-semibold">
              {totalPages}
            </Badge>{' '}
            pages are listed below with direct, crawlable links for easy navigation and search engine discovery.
          </p>
        </div>

        {/* ── Home ── */}
        <section className="mb-8">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-[10px] px-1.5 py-0">HOME</Badge>
                <CardTitle className="text-base sm:text-lg">Homepage</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
              >
                <span className="group-hover:underline">QREndless — Free QR Code Toolkit</span>
                <svg
                  className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              <p className="text-xs text-muted-foreground mt-1">
                The most comprehensive free QR code toolkit on the web
              </p>
            </CardContent>
          </Card>
        </section>

        {/* ── Tools ── */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">QR Code Tools</h2>
            <Badge variant="outline" className="text-[10px]">
              {TOOL_ROUTES.length} tools
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TOOL_ROUTES.map((tool) => {
              const display = TOOL_DISPLAY[tool.mode];
              return (
                <Card key={tool.mode} className="py-4 gap-3 hover:border-primary/30 transition-colors">
                  <CardContent className="px-4">
                    <Link
                      href={tool.path}
                      className="group block"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 shrink-0">
                          <svg
                            className="h-3.5 w-3.5 text-primary"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="3" y="3" width="7" height="7" rx="1" />
                            <rect x="14" y="3" width="7" height="7" rx="1" />
                            <rect x="3" y="14" width="7" height="7" rx="1" />
                            <rect x="14" y="14" width="7" height="7" rx="1" />
                          </svg>
                        </div>
                        <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors group-hover:underline">
                          {display?.label ?? tool.mode}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed pl-8">
                        {display?.desc ?? ''}
                      </p>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <Separator className="my-8 bg-border/30" />

        {/* ── Blog ── */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">Blog &amp; Resources</h2>
            <Badge variant="outline" className="text-[10px]">
              {BLOG_POSTS.length + 1} pages
            </Badge>
          </div>

          {/* Blog Index */}
          <Card className="mb-4 py-4 gap-3 hover:border-primary/30 transition-colors">
            <CardContent className="px-4">
              <Link
                href="/blog/"
                className="group block"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 shrink-0">
                    <svg
                      className="h-3.5 w-3.5 text-primary"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                    </svg>
                  </div>
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors group-hover:underline">
                    Blog Index
                  </span>
                  <Badge variant="secondary" className="text-[10px] ml-auto">
                    {BLOG_POSTS.length} articles
                  </Badge>
                </div>
              </Link>
            </CardContent>
          </Card>

          {/* Blog posts grouped by category */}
          {Object.entries(blogCategories).map(([category, posts]) => (
            <div key={category} className="mb-6">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                {category}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {posts.map((post) => (
                  <div
                    key={post.slug}
                    className="group rounded-lg border border-border/50 bg-card px-4 py-3 hover:border-primary/30 hover:bg-primary/5 transition-all"
                  >
                    <Link
                      href={`/blog/${post.slug}/`}
                      className="block"
                    >
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors group-hover:underline leading-tight block">
                        {post.title}
                      </span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] text-muted-foreground">
                          {post.readTime}
                        </span>
                        <span className="text-muted-foreground/30">·</span>
                        <time
                          dateTime={post.publishedAt}
                          className="text-[10px] text-muted-foreground"
                        >
                          {new Date(post.publishedAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </time>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <Separator className="my-8 bg-border/30" />

        {/* ── Legal & Utility ── */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">Legal &amp; Information</h2>
            <Badge variant="outline" className="text-[10px]">
              {UTILITY_ROUTES.length} pages
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UTILITY_ROUTES.map((route) => {
              const display = UTILITY_DISPLAY[route.mode];
              return (
                <div
                  key={route.mode}
                  className="group rounded-lg border border-border/50 bg-card px-4 py-3 hover:border-primary/30 hover:bg-primary/5 transition-all"
                >
                  <Link
                    href={route.path}
                    className="block"
                  >
                    <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors group-hover:underline">
                      {display?.label ?? route.mode}
                    </span>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {display?.desc ?? ''}
                    </p>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        <Separator className="my-8 bg-border/30" />

        {/* ── Back to Home (bottom) ── */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            Back to Home
          </Link>
          <p className="text-xs text-muted-foreground">
            {totalPages} pages indexed
          </p>
        </div>
      </div>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
