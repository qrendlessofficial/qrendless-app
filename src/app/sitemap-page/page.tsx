/**
 * QREndless — HTML Sitemap Page (WAVE THEME)
 * ─────────────────────────────────────────────────────────────────────────────
 * A crawlable HTML sitemap for Googlebot with proper <Link> tags to every page.
 * This provides:
 *   1. Crawlable <a href> links that Googlebot can follow
 *   2. PageRank distribution to all pages
 *   3. Discovery hub for orphan pages
 *
 * Server Component shell (metadata + data stay server-side; SEO untouched).
 * The visible design is the WAVE sitemap (SitemapPageWave — same-to-same port
 * of the Wave ZIP SitemapPage) rendered from the ORIGINAL QREndless route
 * data below. All links remain server-rendered crawlable anchors.
 */

import type { Metadata } from 'next';
import { BLOG_POSTS } from '@/lib/blog-data';
import { TOOL_ROUTES, UTILITY_ROUTES, BASE_URL } from '@/lib/route-config';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import SitemapPageWave, {
  type SitemapToolEntry,
} from './SitemapPageWave';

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

// ─── Tool Display Names (original content — unchanged) ──────────────────────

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
  // Group blog posts by category (original data, original grouping)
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

  const tools: SitemapToolEntry[] = TOOL_ROUTES.map((tool) => ({
    mode: tool.mode,
    path: tool.path,
    label: TOOL_DISPLAY[tool.mode]?.label ?? tool.mode,
    desc: TOOL_DISPLAY[tool.mode]?.desc ?? '',
  }));

  const utilityRoutes: SitemapToolEntry[] = UTILITY_ROUTES.map((route) => ({
    mode: route.mode,
    path: route.path,
    label: UTILITY_DISPLAY[route.mode]?.label ?? route.mode,
    desc: UTILITY_DISPLAY[route.mode]?.desc ?? '',
  }));

  const blogCategoryData = Object.entries(blogCategories).map(([category, posts]) => ({
    category,
    posts: posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      readTime: post.readTime,
      publishedAt: post.publishedAt,
    })),
  }));

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* ── Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. ── */}
      <ContentPageHeader />
      <main className="flex-1">
        <SitemapPageWave
          tools={tools}
          utilityRoutes={utilityRoutes}
          blogCategories={blogCategoryData}
          blogTotal={BLOG_POSTS.length}
          totalPages={totalPages}
        />
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
