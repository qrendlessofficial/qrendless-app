'use client';

import { useMemo, useCallback, memo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, X } from '@/components/shared/sprite-icons';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useQRStore } from '@/lib/qr-store';
import { searchResultVariants } from '@/lib/animation-variants';
import { getCategorySlugById } from '@/lib/category-seo-config';
import { searchTools, type SearchableTool } from '@/lib/tools-search';
import {
  CATEGORIES,
  getActivePopularTypes,
  getCategoryTypeCount,
  getTypeById,
  isCategoryActive,
  searchTypes,
  type QRType,
} from '@/lib/qr-types';

// ─── Popular Type Pill ──────────────────────────────────────────────────────

const PopularTypePill = memo(function PopularTypePill({
  type,
  onClick,
  onHover,
}: {
  type: QRType;
  onClick: (type: QRType) => void;
  onHover?: (type: QRType) => void;
}) {
  return (
    <Link
      href={`/qr-generator/${getCategorySlugById(type.categoryId)}/${type.filenamePrefix}/`}
      prefetch={false}
      onClick={(e) => { e.preventDefault(); onClick(type); }}
      onMouseEnter={() => onHover?.(type)}
      className="flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-background px-3 py-2.5 sm:py-2 text-sm font-medium shadow-xs transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 dark:hover:bg-primary/10 min-h-[44px]"
    >
      <span className="text-base sm:text-base leading-none">{type.icon}</span>
      <span className="text-[13px] sm:text-sm">{type.name}</span>
    </Link>
  );
});

// ─── Category Card ──────────────────────────────────────────────────────────

const CategoryCard = memo(function CategoryCard({
  category,
  onClick,
  onHover,
}: {
  category: (typeof CATEGORIES)[number];
  onClick: (id: number) => void;
  onHover?: (id: number) => void;
}) {
  const isActive = category.active;

  return (
    <div
      className={!isActive ? 'opacity-60' : ''}
      onMouseEnter={() => isActive && onHover?.(category.id)}
      onFocus={() => isActive && onHover?.(category.id)}
    >
      <button
        type="button"
        onClick={() => isActive && onClick(category.id)}
        className={!isActive ? 'cursor-default' : 'cursor-pointer group w-full'}
      >
        <div
          className={
            'flex items-center gap-2.5 sm:gap-3 rounded-xl border bg-card p-3 sm:p-3 text-left shadow-xs transition-all min-h-[52px] sm:min-h-[44px] ' +
            (isActive
              ? 'hover:border-primary/40 hover:bg-primary/5 active:scale-[0.97] dark:bg-card/80 dark:hover:bg-primary/10'
              : 'dark:bg-card/40')
          }
        >
          <span className={'text-[24px] sm:text-[28px] leading-none shrink-0 ' + (isActive ? 'transition-transform group-hover:scale-110' : '')}>
            {category.icon}
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center gap-1">
              {/* Mobile: allow wrapping to show full name; Desktop: truncate */}
              <span className="text-[13px] sm:text-sm font-semibold text-foreground leading-tight line-clamp-2 sm:truncate">
                {category.name}
              </span>
              {isActive ? (
                <span className="inline-flex size-2 shrink-0 rounded-full bg-primary" title="Active" />
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-1">
              <Badge
                variant="secondary"
                className="text-[10px] font-medium tabular-nums px-1 sm:px-1.5 py-0"
              >
                {getCategoryTypeCount(category.id)}
              </Badge>
              {!isActive && (
                <Badge
                  className="bg-amber-100 text-amber-700 text-[9px] px-1 py-0 dark:bg-amber-900/50 dark:text-amber-300"
                >
                  Soon
                </Badge>
              )}
            </div>
          </div>
        </div>
      </button>
    </div>
  );
});

// ─── Search Result Item ─────────────────────────────────────────────────────

const SearchResultItem = memo(function SearchResultItem({
  type,
  index,
  onClick,
}: {
  type: QRType;
  index: number;
  onClick: (type: QRType) => void;
}) {
  const category = CATEGORIES.find((c) => c.id === type.categoryId);

  return (
    <motion.button
      type="button"
      custom={index}
      variants={searchResultVariants}
      onClick={() => onClick(type)}
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] dark:hover:bg-primary/10 min-h-[52px] sm:min-h-[48px]"
    >
      <span className="text-xl sm:text-2xl leading-none shrink-0">{type.icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="truncate text-[13px] sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {category && (
            <Badge variant="outline" className="shrink-0 text-[10px] px-1 py-0 hidden sm:inline-flex">
              {category.name}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[11px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
    </motion.button>
  );
});

// ─── Cross-category Tool Result Item (ADD-ONLY: QR results stay untouched) ──

const TOOL_CATEGORY_LABEL: Record<string, string> = {
  qr: 'QR',
  barcode: 'Barcode',
  calculators: 'Calculator',
  image: 'Image',
  generators: 'Generator',
  pdf: 'PDF',
  design: 'Design',
  more: 'More',
};

const ToolResultItem = memo(function ToolResultItem({ tool }: { tool: SearchableTool }) {
  return (
    <a
      href={tool.path}
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] dark:hover:bg-primary/10 min-h-[52px] sm:min-h-[48px] no-underline"
    >
      <span className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[9px] sm:text-[10px] font-bold tracking-wide text-muted-foreground" aria-hidden="true">
        {TOOL_CATEGORY_LABEL[tool.category] || 'TOOL'}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="truncate text-[13px] sm:text-sm font-semibold text-foreground">
          {tool.name}
        </div>
        {tool.blurb && (
          <p className="mt-0.5 truncate text-[11px] sm:text-xs text-muted-foreground">
            {tool.blurb}
          </p>
        )}
      </div>
    </a>
  );
});

// ─── Main Component ─────────────────────────────────────────────────────────

export default function SingleCategoryGrid() {
  const searchQuery = useQRStore((s) => s.searchQuery);
  const setSearchQuery = useQRStore((s) => s.setSearchQuery);
  const setSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);

  const popularTypes = useMemo(() => getActivePopularTypes(), []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    return searchTypes(searchQuery).filter(t => isCategoryActive(t.categoryId));
  }, [searchQuery]);

  // Smart cross-category matches — the SAME search box also finds any tool on
  // the site (PDF, calculators, image, barcode, generators). QR results above
  // stay 100% unchanged; this section is purely additive.
  const otherToolMatches = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    return searchTools(searchQuery, 4);
  }, [searchQuery]);

  // Filter categories when searching (show matching categories in grid)
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return CATEGORIES;
    const q = searchQuery.toLowerCase().trim();
    return CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const router = useRouter();

  const handleCategoryClick = useCallback(
    (id: number) => {
      // v15: pushState + Zustand (stay in tool, no RSC fetch)
      const slug = getCategorySlugById(id);
      if (slug) {
        window.history.pushState({}, '', `/qr-generator/${slug}/`);
      }
      setSelectedCategory(id);
    },
    [setSelectedCategory]
  );

  // v14: Prefetch category pages on hover (RSC payload cached = instant click)
  const handleCategoryHover = useCallback(
    (id: number) => {
      const slug = getCategorySlugById(id);
      if (slug) {
        router.prefetch(`/qr-generator/${slug}/`);
      }
    },
    [router]
  );

  // Recently used types — read from localStorage on every mount
  const recentTypes = useMemo<QRType[]>(() => {
    try {
      const recentIds = JSON.parse(localStorage.getItem('qrendless-recent-types') || '[]');
      const types = recentIds.map((id: number) => getTypeById(id)).filter(Boolean) as QRType[];
      return types.slice(0, 5);
    } catch {
      return [];
    }
  }, []);

  const handleTypeClick = useCallback(
    (type: QRType) => {
      // v15: pushState + Zustand (shows form, not SEO page)
      const catSlug = getCategorySlugById(type.categoryId);
      if (catSlug) {
        window.history.pushState({}, '', `/qr-generator/${catSlug}/${type.filenamePrefix}/`);
      }
      setSelectedType(type.id);
      setStep('enter-data');
      try {
        const existing = JSON.parse(localStorage.getItem('qrendless-recent-types') || '[]');
        const filtered = existing.filter((id: number) => id !== type.id);
        filtered.unshift(type.id);
        localStorage.setItem('qrendless-recent-types', JSON.stringify(filtered.slice(0, 10)));
      } catch {
      }
    },
    [setSelectedType, setStep]
  );

  // v14: Prefetch type pages on hover
  const handleTypeHover = useCallback(
    (type: QRType) => {
      const catSlug = getCategorySlugById(type.categoryId);
      if (catSlug) {
        router.prefetch(`/qr-generator/${catSlug}/${type.filenamePrefix}/`);
      }
    },
    [router]
  );

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, [setSearchQuery]);

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* ── Sticky Search Bar + Popular Types ─────────────────────────── */}
      <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-2.5 sm:pb-3 bg-background/95 sm:bg-background/80 sm:backdrop-blur-sm border-b border-border/30" data-mobile-solid-bg>
        <div className="pt-1">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search QR types & tools… (wifi, merge pdf, bmi)"
              className="h-11 sm:h-10 w-full rounded-full pl-10 pr-9 text-[15px] sm:text-sm"
              data-search-input
              aria-label="Search QR types"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Popular Types Row */}
        {!searchQuery && (
          <div className="mt-2.5 sm:mt-3">
            <h3 className="mb-1.5 sm:mb-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Popular Types
            </h3>
            <ScrollArea className="w-full scroll-area-x">
              <div className="flex gap-1.5 sm:gap-2 pb-1">
                {popularTypes.map((type) => (
                  <PopularTypePill
                    key={type.id}
                    type={type}
                    onClick={handleTypeClick}
                    onHover={handleTypeHover}
                  />
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        )}

        {/* Recently Used */}
        {recentTypes.length > 0 && !searchQuery && (
          <div className="mt-2">
            <h3 className="mb-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent
            </h3>
            <ScrollArea className="w-full scroll-area-x">
              <div className="flex gap-1.5 sm:gap-2 pb-1">
                {recentTypes.map((type) => (
                  <PopularTypePill key={type.id} type={type} onClick={handleTypeClick} onHover={handleTypeHover} />
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        )}
      </div>

      {/* ── Content: Search Results or Category Grid ───────────────────── */}
      {/* No AnimatePresence mode="wait" — it causes visible "dual reflect" / blank */}
      {/* flash on mobile when switching between search results and category grid. */}
      {/* Content swaps instantly instead, which feels much snappier. */}
      {searchQuery.trim() ? (
        <div>
          {searchResults.length > 0 ? (
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <p className="mb-0.5 sm:mb-1 text-[10px] sm:text-xs text-muted-foreground">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
              </p>
              {searchResults.map((type, i) => (
                <SearchResultItem
                  key={type.id}
                  type={type}
                  index={i}
                  onClick={handleTypeClick}
                />
              ))}
            </div>
          ) : filteredCategories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredCategories.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  onClick={handleCategoryClick}
                  onHover={handleCategoryHover}
                />
              ))}
            </div>
          ) : null}

          {/* ── ADD-ONLY: tools from every other category ── */}
          {otherToolMatches.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-1.5 sm:mb-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {searchResults.length > 0 || filteredCategories.length > 0
                  ? 'Tools from other categories'
                  : 'Matching tools on QREndless'}
              </h3>
              <div className="flex flex-col gap-1.5 sm:gap-2">
                {otherToolMatches.map((tool) => (
                  <ToolResultItem key={tool.path} tool={tool} />
                ))}
              </div>
            </div>
          )}

          {searchResults.length === 0 && filteredCategories.length === 0 && otherToolMatches.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 sm:py-12 text-center">
              <span className="text-3xl sm:text-4xl">🔍</span>
              <p className="mt-2 sm:mt-3 text-sm font-medium text-foreground">
                No results found
              </p>
              <p className="mt-0.5 sm:mt-1 text-xs text-muted-foreground">
                Try a different search term
              </p>
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* Section heading */}
          <h3 className="mb-1.5 sm:mb-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            All Categories
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {CATEGORIES.map((cat) => (
              <CategoryCard
                key={cat.id}
                category={cat}
                onClick={handleCategoryClick}
                onHover={handleCategoryHover}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
