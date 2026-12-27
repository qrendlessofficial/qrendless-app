import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Facebook,
  Link2,
  Linkedin,
  Loader2,
  Search,
  Share2,
  Twitter,
  User,
} from 'lucide-react';
import {
  QRENDLESS_BLOG_META,
  filterQrendlessBlogPosts,
  getQrendlessBlogMeta,
} from '../data/qrendlessBlogMeta';
import { renderQrendlessIcon } from '../components/qrendlessIconMap';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { RESPONSIVE_LOCK } from '../config/designTokens';
import { scrollToElementWave } from '../config/scrollUtils';

function ShareButtons({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${BRAND_LOCK.siteUrl}${APP_ROUTES.blog}${slug}/`;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  const shareActions = [
    {
      name: 'Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      icon: <Twitter className="h-4 w-4" />,
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <Facebook className="h-4 w-4" />,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <Linkedin className="h-4 w-4" />,
    },
  ];

  return (
    <section
      className="mt-12 p-8 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6"
      aria-label="Share this article"
    >
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Share2 className="h-4 w-4 text-primary-500" />
          <h4 className="font-black uppercase tracking-tight text-slate-900 dark:text-white text-base">
            Did you find this helpful?
          </h4>
        </div>
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
          Share this guide with your network.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {shareActions.map((action) => (
          <a
            key={action.name}
            href={action.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${action.name}`}
            className="inline-flex items-center justify-center h-11 w-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600 transition-colors"
          >
            {action.icon}
          </a>
        ))}
        <button
          type="button"
          onClick={handleCopyLink}
          className={`inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${
            copied
              ? 'bg-green-600 text-white'
              : 'bg-primary-600 hover:bg-primary-700 text-white shadow-lg shadow-primary-500/20'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" />
              Copy Link
            </>
          )}
        </button>
      </div>
    </section>
  );
}

export default function BlogPostPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const meta = getQrendlessBlogMeta(slug);

  const [rawContent, setRawContent] = useState<string>('');
  const [loadingContent, setLoadingContent] = useState<boolean>(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadingContent(true);
    import('../data/qrendlessBlogContent')
      .then((mod) => {
        if (!cancelled) {
          setRawContent(mod.QRENDLESS_BLOG_CONTENT[slug] ?? '');
          setLoadingContent(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingContent(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const safeContent = useMemo(() => {
    if (!rawContent) return '';
    return DOMPurify.sanitize(rawContent);
  }, [rawContent]);

  const handleArticleClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;

      if (href.startsWith('#')) {
        const target = document.getElementById(href.slice(1));
        if (target) {
          e.preventDefault();
          scrollToElementWave(target);
        }
        return;
      }

      if (href.startsWith('/')) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }
    },
    [navigate]
  );

  const relatedPosts = useMemo(() => {
    if (!meta) return [];
    const sameCat = QRENDLESS_BLOG_META.filter(
      (p) => p.category === meta.category && p.slug !== meta.slug
    );
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const others = QRENDLESS_BLOG_META.filter(
      (p) => p.category !== meta.category && p.slug !== meta.slug
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [meta]);

  const sidebarPosts = useMemo(() => {
    if (!meta) return [];
    return filterQrendlessBlogPosts(
      QRENDLESS_BLOG_META.filter((p) => p.slug !== meta.slug),
      query
    );
  }, [meta, query]);

  if (!meta) {
    return <Navigate to="/blog" replace />;
  }

  return (
    <div className={RESPONSIVE_LOCK.pageContainer}>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">
          <Link
            to="/blog/"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-primary-600 text-xs font-black uppercase tracking-widest mb-8 group transition-colors"
          >
            <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> Back to Blog
          </Link>

          <header className="mb-10">
            <div className="inline-flex items-center gap-2 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-5">
              {renderQrendlessIcon(meta.icon, 'h-3 w-3')}
              <span>{meta.category}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-6 leading-tight tracking-tighter">
              {meta.title}
            </h1>

            <p className="text-base md:text-lg font-medium text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
              {meta.description}
            </p>

            <div className="flex flex-wrap items-center gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white shadow-md">
                  <User size={18} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-900 dark:text-white">
                    QREndless Team
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Editorial Guides
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-widest">
                <Clock size={14} className="text-primary-500" />
                <span>{meta.readTime}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-widest">
                <Calendar size={14} className="text-primary-500" />
                <span>
                  {new Date(meta.publishedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </header>

          <figure className="mb-10">
            <div className="aspect-video bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <img
                src={meta.coverImage}
                alt={meta.coverImageAlt}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-center text-xs font-medium text-slate-500 mt-3">
              {meta.coverImageAlt}
            </figcaption>
          </figure>

          {loadingContent ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
            </div>
          ) : (
            <article
              onClick={handleArticleClick}
              className="max-w-none min-w-0 break-words text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-loose font-medium [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-black [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-10 [&_h2]:mb-4 [&_h3]:text-lg [&_h3]:font-black [&_h3]:text-slate-900 [&_h3]:dark:text-white [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-5 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-5 [&_ol]:space-y-2 [&_a]:text-primary-600 [&_a]:dark:text-primary-400 [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-4 [&_a]:break-words [&_img]:rounded-2xl [&_img]:sm:rounded-3xl [&_img]:border [&_img]:border-slate-200 [&_img]:dark:border-slate-800 [&_img]:my-6 [&_img]:w-full [&_img]:h-auto [&_table]:block [&_table]:overflow-x-auto [&_table]:w-full [&_table]:my-6 [&_table]:text-sm [&_table]:border-collapse [&_th]:bg-slate-100 [&_th]:dark:bg-slate-800 [&_th]:font-black [&_th]:uppercase [&_th]:text-xs [&_th]:tracking-wider [&_th]:text-left [&_th]:p-3 [&_td]:p-3 [&_td]:border-b [&_td]:border-slate-200 [&_td]:dark:border-slate-800 [&_blockquote]:rounded-2xl [&_blockquote]:bg-slate-50 [&_blockquote]:dark:bg-slate-800/60 [&_blockquote]:p-4 [&_blockquote]:sm:p-5 [&_blockquote]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:p-4 [&_code]:bg-slate-100 [&_code]:dark:bg-slate-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:break-words"
              dangerouslySetInnerHTML={{ __html: safeContent }}
            />
          )}

          <ShareButtons title={meta.title} slug={meta.slug} />

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <Link
              to="/blog/"
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary-600 hover:text-primary-500 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Blog
            </Link>
          </div>

          {relatedPosts.length > 0 && (
            <section className="mt-12" aria-label="Related articles">
              <h2 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-6">
                Related Articles
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedPosts.map((relPost) => (
                  <Link
                    key={relPost.slug}
                    to={`/blog/${relPost.slug}/`}
                    className="group block rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-500 hover:shadow-xl transition-all overflow-hidden"
                  >
                    <div className="relative w-full aspect-video overflow-hidden bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900">
                      <img
                        src={relPost.coverImage}
                        alt={relPost.coverImageAlt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 shrink-0">
                          {renderQrendlessIcon(relPost.icon, 'h-4 w-4')}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors leading-tight mb-1 line-clamp-2">
                            {relPost.title}
                          </h3>
                          <p className="text-[11px] font-medium text-slate-500 leading-snug line-clamp-2">
                            {relPost.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Sidebar Card */}
        <aside className="lg:sticky lg:top-24 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-5 shadow-sm" aria-label="Blog search and all articles">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-primary-500 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              aria-label="Search blog articles"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3 text-base sm:text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
            />
          </div>

          <nav aria-label="All blog articles">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-900 dark:text-white">
                All Articles
              </h2>
              <Link
                to="/blog/"
                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-primary-600 hover:text-primary-500 transition-colors"
              >
                View all <ChevronRight size={12} />
              </Link>
            </div>
            <div
              data-lenis-prevent="true"
              className="max-h-[460px] overflow-y-auto overscroll-contain custom-scrollbar space-y-2.5 pr-1"
            >
              {sidebarPosts.map((p) => (
                <Link
                  key={p.slug}
                  to={`/blog/${p.slug}/`}
                  className="group flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-2.5 hover:border-primary-500 transition-all"
                >
                  <span className="relative h-12 w-16 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900">
                    <img
                      src={p.coverImage}
                      alt={p.coverImageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-black tracking-tight text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors leading-snug line-clamp-2">
                      {p.title}
                    </span>
                    <span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      {p.readTime}
                    </span>
                  </span>
                </Link>
              ))}
              {sidebarPosts.length === 0 && (
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 py-6 text-center">
                  No articles match your search.
                </p>
              )}
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}
