/**
 * Blog Article Route — /blog/[slug]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each blog article.
 * Renders the BlogArticlePage client component with full article content.
 * Includes JSON-LD structured data for Google Discover and rich results.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BLOG_POSTS, getBlogPost } from '@/lib/blog-data';
import { buildSeoDescription, buildSeoTitle } from '@/lib/meta-length';
import BlogArticlePage from '@/components/blog/BlogArticlePage';

/**
 * Strip HTML tags and decode the handful of entities our content uses, so
 * FAQPage schema text matches the visible page content as Google requires.
 */
function stripTagsToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract visible FAQ Q&A pairs from an article body. Posts mark their FAQ
 * section with <h2 id="faq"> (or any h2 id containing "faq") and questions as
 * <h3> elements followed by their answer paragraphs. Returns [] when a post
 * has no FAQ section, in which case no FAQPage schema is emitted.
 */
function extractFaqPairs(html: string): { q: string; a: string }[] {
  const sectionMatch = html.match(
    /<h2[^>]*id="[^"]*faq[^"]*"[^>]*>[\s\S]*?<\/h2>([\s\S]*?)(?=<h2[\s>]|$)/i
  );
  if (!sectionMatch) return [];
  const pairs: { q: string; a: string }[] = [];
  const questionRe = /<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3[\s>]|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = questionRe.exec(sectionMatch[1])) !== null) {
    const q = stripTagsToText(match[1]);
    const a = stripTagsToText(match[2]);
    if (q && a) pairs.push({ q, a });
    if (pairs.length >= 25) break;
  }
  return pairs;
}

// Generate static params for all blog posts (SSG)
export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({
    slug: post.slug,
  }));
}

// Dynamic metadata per article
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) {
    return { title: 'Article Not Found | QREndless' };
  }

  // P4: metaTitle is a verbatim ≤60-char SERP title override; the default
  // pattern appends the " | QREndless Blog" suffix to the (long) article title.
  // TASK B: both paths go through the shared helper — the brand suffix drops
  // when the result would exceed 60 bytes; description is sentence-greedy
  // truncated to ≤155 bytes. The article H1 (post.title) is untouched.
  const serpTitle = buildSeoTitle(post.metaTitle || post.title, undefined, ' | QREndless Blog');
  const metaDescription = buildSeoDescription(post.description);

  return {
    title: serpTitle,
    description: metaDescription,
    robots: { index: true, follow: true },
    keywords: [
      post.category.toLowerCase(),
      'QR code',
      post.title.toLowerCase().split(' ').slice(0, 5).join(' '),
      // WiFi QR code specific long-tail keywords for SEO
      ...(slug === 'wifi-qr-code-generator' ? [
        'wifi qr code generator',
        'wifi qr code',
        'create wifi qr code',
        'wifi qr code for guests',
        'wifi qr code for cafe',
        'wifi qr code for hotel',
        'static vs dynamic wifi qr code',
        'wifi qr code WPA3',
        'wifi qr code 2.4ghz 5ghz',
        'wifi qr code security',
        'wifi qr code troubleshooting',
        'guest network qr code',
        'free wifi qr code generator',
      ] : []),
    ],
    alternates: {
      canonical: `https://qrendless.pro/blog/${post.slug}/`,
    },
    openGraph: {
      title: serpTitle,
      description: metaDescription,
      url: `https://qrendless.pro/blog/${post.slug}/`,
      siteName: 'QREndless — Free Online Tools',
      type: 'article',
      publishedTime: post.publishedAt,
      // P4: article:modified_time — real revision date when present,
      // else the publish date (truthful: unmodified since publish).
      modifiedTime: post.updatedAt || post.publishedAt,
      images: [
        {
          url: `https://qrendless.pro${post.coverImage}`,
          width: 1344,
          height: 768,
          alt: post.coverImageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      // Reviewer WARN fix: only overridden posts get serpTitle here — posts
      // WITHOUT metaTitle keep their previous suffix-free twitter:title.
      title: post.metaTitle ? serpTitle : post.title,
      description: metaDescription,
      images: [`https://qrendless.pro${post.coverImage}`],
    },
  };
}

export default async function BlogArticleRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) {
    notFound();
  }

  // JSON-LD structured data for Google Discover and rich results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    image: [
      `https://qrendless.pro${post.coverImage}`,
      `https://qrendless.pro${post.contentImage}`,
    ],
    datePublished: post.publishedAt,
    // P4: dateModified present on every article — real revision date when
    // the meta carries updatedAt, else the publish date (truthful fallback).
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      '@type': 'Organization',
      name: 'QREndless',
      url: 'https://qrendless.pro',
    },
    publisher: {
      '@type': 'Organization',
      name: 'QREndless',
      url: 'https://qrendless.pro',
      logo: {
        '@type': 'ImageObject',
        url: 'https://qrendless.pro/favicon.svg',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://qrendless.pro/blog/${post.slug}/`,
    },
    articleSection: post.category,
    wordCount: post.content.split(/\s+/).length,
  };

  // Additional structured data — FAQPage schema for every post with a visible
  // FAQ section (auto-extracted so schema always matches on-page content),
  // plus the WiFi QR code post's HowTo schema.
  const additionalSchemas: object[] = [];

  const faqPairs = extractFaqPairs(post.content);
  if (faqPairs.length > 0) {
    additionalSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqPairs.map((pair) => ({
        '@type': 'Question',
        name: pair.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: pair.a,
        },
      })),
    });
  }

  // WiFi QR code post keeps its HowTo schema (its visible step-by-step
  // section stays eligible for step-by-step rich results).
  if (slug === 'wifi-qr-code-generator') {
    // HowTo schema — drives step-by-step rich results in Google
    additionalSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'How to Create a WiFi QR Code',
      description: 'Create a free WiFi QR code that lets guests connect to your WiFi network instantly by scanning a QR code — no password typing needed.',
      totalTime: 'PT30S',
      tool: {
        '@type': 'HowToTool',
        name: 'QREndless Free QR Code Generator',
      },
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Open the QR Code Generator',
          text: 'Go to the QREndless Free QR Code Generator. The tool runs entirely in your browser — your WiFi password is never sent to any server.',
          url: 'https://qrendless.pro/qr-generator/',
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Select WiFi Network as the QR Type',
          text: 'Click "WiFi Network" in the Popular Types row near the top of the page, or type "wifi" in the search bar.',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Enter Your WiFi Details',
          text: 'Fill in your Network Name (SSID) exactly as it appears on your phone\'s WiFi list, your Password, select the Encryption type (WPA/WPA2 for most routers), and check Hidden Network only if applicable.',
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Click Generate QR Code',
          text: 'Click the "Generate QR Code" button. The tool generates the QR code instantly in your browser — no waiting, no server processing.',
        },
        {
          '@type': 'HowToStep',
          position: 5,
          name: 'Customize the Design (Optional)',
          text: 'Customize size, error correction level, colors, and add a logo. Use error correction level H when adding a logo.',
        },
        {
          '@type': 'HowToStep',
          position: 6,
          name: 'Download and Print',
          text: 'Choose your format (PNG for screens and small prints, SVG for large prints, PDF for print shops) and click Download.',
        },
      ],
    });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {additionalSchemas.map((schema, i) => (
        <script
          key={`schema-${i}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      {/* PERF (audit H-3): content flows through this page's RSC payload
          (this article only) instead of the client bundling the whole corpus. */}
      <BlogArticlePage slug={slug} contentHtml={post.content} />
    </>
  );
}
