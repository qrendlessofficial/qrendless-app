import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar, Clock, Search, BookOpen } from 'lucide-react';
import {
  BARCODE_BLOG_CATEGORIES,
  CALCULATOR_BLOG_CATEGORIES,
  GENERATOR_BLOG_CATEGORIES,
  IMAGE_BLOG_CATEGORIES,
  PDF_BLOG_CATEGORIES,
  QR_BLOG_CATEGORIES,
  QRENDLESS_BLOG_META,
  filterQrendlessBlogPosts,
} from '../data/qrendlessBlogMeta';
import { renderQrendlessIcon } from '../components/qrendlessIconMap';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';

type BlogType = 'all' | 'qr' | 'barcode' | 'calculator' | 'generator' | 'image' | 'pdf';

const FEATURED_POST = [...QRENDLESS_BLOG_META].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt)
)[0];

const BLOG_TYPE_TABS: Array<{ key: BlogType; label: string }> = [
  { key: 'all', label: 'All Posts' },
  { key: 'qr', label: 'QR Blog' },
  { key: 'barcode', label: 'Barcode Blog' },
  { key: 'calculator', label: 'Calculator Blog' },
  { key: 'generator', label: 'Generator Blog' },
  { key: 'image', label: 'Image Blog' },
  { key: 'pdf', label: 'PDF Blog' },
];

export default function BlogPage() {
  const [blogType, setBlogType] = useState<BlogType>('all');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const handleTypeChange = (type: BlogType) => {
    setBlogType(type);
    setActiveCategory(null);
  };

  const subCategories: readonly string[] = useMemo(() => {
    switch (blogType) {
      case 'qr':
        return QR_BLOG_CATEGORIES;
      case 'barcode':
        return BARCODE_BLOG_CATEGORIES;
      case 'calculator':
        return CALCULATOR_BLOG_CATEGORIES;
      case 'generator':
        return GENERATOR_BLOG_CATEGORIES;
      case 'image':
        return IMAGE_BLOG_CATEGORIES;
      case 'pdf':
        return PDF_BLOG_CATEGORIES;
      default:
        return [];
    }
  }, [blogType]);

  const filteredPosts = useMemo(() => {
    let posts = QRENDLESS_BLOG_META;
    if (blogType !== 'all') {
      posts = posts.filter((p) => subCategories.includes(p.category));
    }
    if (activeCategory) {
      posts = posts.filter((p) => p.category === activeCategory);
    }
    const matched = filterQrendlessBlogPosts(posts, query);
    return [...matched].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }, [blogType, activeCategory, query, subCategories]);

  const isSearching = query.trim().length > 0;

  const filterBtnClass = (active: boolean) =>
    `px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
      active
        ? 'bg-primary-600 text-white border-primary-600 shadow-lg shadow-primary-500/20'
        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-primary-500 hover:border-primary-500 border-slate-200 dark:border-slate-700'
    }`;

  return (
    <div className={RESPONSIVE_LOCK.pageContainer}>
      <div className="mb-8">
        <Link
          to={APP_ROUTES.home}
          className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-primary-600 transition-colors"
        >
          <ChevronLeft size={16} /> Back to Home
        </Link>
      </div>

      {/* Centered Hero Header */}
      <div className="text-center mb-10 sm:mb-14">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest mb-5 sm:mb-6 border border-primary-100 dark:border-primary-800">
          <BookOpen className="w-3.5 h-3.5" /> {QRENDLESS_BLOG_META.length} Guides &amp; Tutorials
        </div>
        <h1 className={`${FONT_LOCK.role.heroH1} mb-4 sm:mb-5`}>
          {BRAND_LOCK.name} <span className="text-primary-500">Blog</span>
        </h1>
        <p className={`${FONT_LOCK.role.leadCopy} max-w-2xl mx-auto`}>
          Expert guides, tutorials, and workflows for QR codes, barcodes, calculators, generators, image tools, and PDF utilities.
        </p>
      </div>

      {/* Featured Latest Article Card */}
      {FEATURED_POST && (
        <Link
          to={`/blog/${FEATURED_POST.slug}/`}
          className="group mb-12 grid grid-cols-1 md:grid-cols-2 gap-8 items-center rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 md:p-8 hover:border-primary-500 hover:shadow-2xl transition-all overflow-hidden"
        >
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900">
            <img
              src={FEATURED_POST.coverImage}
              alt={FEATURED_POST.coverImageAlt}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute top-4 left-4 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
              Featured
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-3">
              <span>{FEATURED_POST.category}</span>
              <span>·</span>
              <span>
                {new Date(FEATURED_POST.publishedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors leading-tight mb-4 break-words">
              {FEATURED_POST.title}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 font-medium leading-relaxed mb-6 line-clamp-3">
              {FEATURED_POST.description}
            </p>
            <div className="inline-flex items-center gap-2 text-primary-600 font-black uppercase text-xs tracking-widest group-hover:translate-x-1 transition-transform">
              Read Article <ChevronRight size={18} />
            </div>
          </div>
        </Link>
      )}

      {/* Search Input Bar */}
      <div className="max-w-2xl mx-auto mb-8">
        <div className="relative flex items-center bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 p-1.5 sm:p-2 gap-1">
          <Search className="ml-2.5 sm:ml-3 text-slate-400 shrink-0" size={20} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles — try “qr”, “barcode”, “pdf”..."
            aria-label="Search blog articles"
            className={`w-full min-w-0 bg-transparent border-none outline-none px-2.5 sm:px-4 py-2.5 ${RESPONSIVE_LOCK.inputText} font-bold text-slate-900 dark:text-white placeholder:text-slate-400`}
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 sm:px-4 min-h-[40px] py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-primary-600 transition-colors cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {isSearching && (
        <p className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-6" aria-live="polite">
          {filteredPosts.length === 0
            ? 'No articles match your search.'
            : `${filteredPosts.length} article${filteredPosts.length === 1 ? '' : 's'} found`}
        </p>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
        {BLOG_TYPE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => handleTypeChange(tab.key)}
            className={filterBtnClass(blogType === tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subCategories.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className={filterBtnClass(activeCategory === null)}
          >
            All {blogType}
          </button>
          {subCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
              className={filterBtnClass(activeCategory === cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* 2/3-Column Blog Article Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
        {filteredPosts.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}/`}
            className="group flex flex-col bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:shadow-2xl transition-all"
          >
            <div className="aspect-video bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900 relative overflow-hidden">
              <img
                src={post.coverImage}
                alt={post.coverImageAlt}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-4 left-4 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                {post.category}
              </div>
            </div>

            <div className="p-7 flex-1 flex flex-col">
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-4">
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} />
                  {new Date(post.publishedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={13} /> {post.readTime}
                </span>
              </div>

              <div className="flex items-start gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                  {renderQrendlessIcon(post.icon, 'h-4 w-4')}
                </div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors tracking-tight leading-snug">
                  {post.title}
                </h2>
              </div>

              <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-6 leading-relaxed line-clamp-3 flex-1">
                {post.description}
              </p>

              <div className="flex items-center gap-2 text-primary-600 font-black uppercase text-xs tracking-widest group-hover:translate-x-1 transition-transform">
                Read Article <ChevronRight size={16} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filteredPosts.length === 0 && (
        <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 mt-8">
          <p className="text-sm font-black uppercase tracking-widest text-slate-500 mb-4">
            {isSearching
              ? 'No articles match your search.'
              : 'No articles found in this category.'}
          </p>
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-6 py-3 rounded-xl bg-primary-600 text-white text-xs font-black uppercase tracking-widest hover:bg-primary-700 transition-colors cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
