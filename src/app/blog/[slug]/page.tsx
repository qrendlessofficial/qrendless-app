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
import BlogArticlePage from '@/components/blog/BlogArticlePage';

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
    return { title: 'Article Not Found | QREndlessPro' };
  }

  return {
    title: `${post.title} | QREndlessPro Blog`,
    description: post.description,
    robots: { index: true, follow: true },
    keywords: [
      post.category.toLowerCase(),
      'QR code',
      post.title.toLowerCase().split(' ').slice(0, 5).join(' '),
    ],
    alternates: {
      canonical: `https://qrendless.pro/blog/${post.slug}/`,
    },
    openGraph: {
      title: `${post.title} | QREndlessPro Blog`,
      description: post.description,
      url: `https://qrendless.pro/blog/${post.slug}/`,
      siteName: 'QREndlessPro',
      type: 'article',
      publishedTime: post.publishedAt,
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
      title: post.title,
      description: post.description,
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
    dateModified: post.publishedAt,
    author: {
      '@type': 'Organization',
      name: 'QREndlessPro',
      url: 'https://qrendless.pro',
    },
    publisher: {
      '@type': 'Organization',
      name: 'QREndlessPro',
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogArticlePage slug={slug} />
    </>
  );
}
