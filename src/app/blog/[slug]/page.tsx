export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * Blog Article Route — /blog/[slug]
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports dynamic SEO metadata for each blog article.
 * Renders the BlogArticlePage client component with full article content.
 *
 * Note: Uses 'force-dynamic' instead of generateStaticParams because
 * Edge Runtime does not support static generation (generateStaticParams).
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlogPost } from '@/lib/blog-data';
import BlogArticlePage from '@/components/blog/BlogArticlePage';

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
    keywords: [
      post.category.toLowerCase(),
      'QR code',
      post.title.toLowerCase().split(' ').slice(0, 5).join(' '),
    ],
    alternates: {
      canonical: `https://qrendless.pro/blog/${post.slug}`,
    },
    openGraph: {
      title: `${post.title} | QREndlessPro Blog`,
      description: post.description,
      url: `https://qrendless.pro/blog/${post.slug}`,
      siteName: 'QREndlessPro',
      type: 'article',
      publishedTime: post.publishedAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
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

  return <BlogArticlePage slug={slug} />;
}
