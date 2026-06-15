'use client';

import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useBulkStore } from '@/lib/bulk-store';
// ✅ Performance: Import ONLY lightweight types/categories from qr-categories (5KB).
// NEVER import from qr-types at top level — it bundles the 800KB dictionary.
import {
  CATEGORIES,
  isCategoryActive,
  type QRType,
  type QRCategory,
} from '@/lib/qr-categories';
// ✅ Lazy access: getQRTypes() is a Proxy that only loads the 800KB array on first call.
// By wrapping it in useMemo, the heavy import is deferred until the component renders.
import { getQRTypes, POPULAR_TYPE_IDS } from '@/lib/qr-types';

// ─── Animation Variants ─────────────────────────────────────────────────────

const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.03 },
  },
};

const gridItemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
};

const searchResultVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, type: 'spring', stiffness: 400, damping: 30 },
  }),
};

// ─── Debounce Hook ──────────────────────────────────────────────────────────

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ─── Popular Type Pill ──────────────────────────────────────────────────────

function PopularTypePill({
  type,
  onClick,
}: {
  type: QRType;
  onClick: (type: QRType) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(type)}
      className="flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-background px-3 py-2 text-sm font-medium shadow-xs transition-all hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 dark:hover:bg-emerald-950 dark:hover:text-emerald-300"
    >
      <span className="text-base leading-none">{type.icon}</span>
      <span className="text-xs sm:text-sm">{type.name}</span>
    </button>
  );
}

// ─── Category Card ──────────────────────────────────────────────────────────

function CategoryCard({
  category,
  onClick,
}: {
  category: (typeof CATEGORIES)[number];
  onClick: (id: number) => void;
}) {
  const isActive = category.active;

  return (
    <motion.div
      variants={gridItemVariants}
      className={!isActive ? 'opacity-60' : ''}
    >
      <button
        type="button"
        onClick={() => isActive && onClick(category.id)}
        className={!isActive ? 'cursor-default' : 'cursor-pointer group w-full'}
      >
        <div
          className={
            'flex items-center gap-2.5 sm:gap-3 rounded-xl border bg-[#F8FAFC] p-2.5 sm:p-3 text-left shadow-xs transition-all min-h-[44px] ' +
            (isActive
              ? 'hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.97] dark:bg-slate-800/40 dark:hover:bg-emerald-950/40'
              : 'dark:bg-slate-800/20')
          }
        >
          <span className={'text-[22px] sm:text-[28px] leading-none shrink-0 ' + (isActive ? 'transition-transform group-hover:scale-110' : '')}>
            {category.icon}
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center gap-1">
              <span className="truncate text-xs sm:text-sm font-semibold text-foreground leading-tight">
                {category.name}
              </span>
              {isActive ? (
                <span className="inline-flex size-1.5 sm:size-2 shrink-0 rounded-full bg-emerald-500" title="Active" />
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-1">
              <Badge
                variant="secondary"
                className="text-[9px] sm:text-[10px] font-medium tabular-nums px-1 sm:px-1.5 py-0"
              >
                {category.typeCount}
              </Badge>
              {!isActive && (
                <Badge
                  className="bg-amber-100 text-amber-700 text-[8px] sm:text-[9px] px-1 py-0 dark:bg-amber-900/50 dark:text-amber-300"
                >
                  Soon
                </Badge>
              )}
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
}

// ─── Search Result Item ─────────────────────────────────────────────────────

function SearchResultItem({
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
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.98] dark:hover:bg-emerald-950/40"
    >
      <span className="text-xl sm:text-2xl leading-none shrink-0">{type.icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {category && (
            <Badge variant="outline" className="shrink-0 text-[9px] sm:text-[10px] px-1 py-0">
              {category.name}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[10px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
    </motion.button>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function BulkCategoryGrid() {
  const searchQuery = useBulkStore((s) => s.searchQuery);
  const setSearchQuery = useBulkStore((s) => s.setSearchQuery);
  const setSelectedCategory = useBulkStore((s) => s.setSelectedCategory);
  const setSelectedType = useBulkStore((s) => s.setSelectedType);
  const setStep = useBulkStore((s) => s.setStep);

  // Debounce search query for performance - results use debounced value
  const debouncedSearch = useDebouncedValue(searchQuery, 250);

  // ✅ Fix: Defer 800KB QR_TYPES loading until AFTER initial paint.
  // useMemo loads synchronously on first render, which blocks LCP.
  // Using useState + requestAnimationFrame defers the heavy load
  // so the category grid renders instantly, then popular types pop in.
  const [popularTypes, setPopularTypes] = useState<QRType[]>([]);
  const popularTypesLoadedRef = useRef<boolean>(null);

  if (popularTypesLoadedRef.current == null) {
    // Defer to next frame so the category grid renders first
    popularTypesLoadedRef.current = true;
    requestAnimationFrame(() => {
      const types = getQRTypes();
      setPopularTypes(types.filter(t => t.popular && isCategoryActive(t.categoryId)));
    });
  }

  const searchResults = useMemo(() => {
    if (!debouncedSearch.trim()) return [];
    // ✅ Lazy: Inline search using getQRTypes() — no top-level 800KB import
    const types = getQRTypes();
    const q = debouncedSearch.toLowerCase().trim();
    return types.filter(t =>
      isCategoryActive(t.categoryId) && (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.filenamePrefix.toLowerCase().includes(q) ||
        t.subcategory?.toLowerCase().includes(q)
      )
    );
  }, [debouncedSearch]);

  const filteredCategories = useMemo(() => {
    if (!debouncedSearch.trim()) return CATEGORIES;
    const q = debouncedSearch.toLowerCase().trim();
    return CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [debouncedSearch]);

  const handleCategoryClick = useCallback(
    (id: number) => {
      setSelectedCategory(id);
    },
    [setSelectedCategory]
  );

  const handleTypeClick = useCallback(
    (type: QRType) => {
      setSelectedType(type.id);
      setStep('bulk-data');
    },
    [setSelectedType, setStep]
  );

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, [setSearchQuery]);

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* ── Sticky Search Bar + Popular Types ─────────────────────────── */}
      <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-2.5 sm:pb-3 bg-background/95 backdrop-blur-xl border-b border-border/30">
        <div className="pt-1">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search QR type for bulk... (wifi, vcard, upi)"
              className="h-10 w-full rounded-full pl-10 pr-9 text-sm"
              data-search-input
              aria-label="Search QR types for bulk generation"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Popular Types Row */}
        {!searchQuery && (
          <div className="mt-2.5 sm:mt-3">
            <h3 className="mb-1.5 sm:mb-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Popular Types
            </h3>
            <ScrollArea className="w-full">
              <div className="flex gap-1.5 sm:gap-2 pb-1">
                {popularTypes.map((type) => (
                  <PopularTypePill
                    key={type.id}
                    type={type}
                    onClick={handleTypeClick}
                  />
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        )}
      </div>

      {/* ── Content: Search Results or Category Grid ───────────────────── */}
      <AnimatePresence mode="wait">
        {debouncedSearch.trim() ? (
          <motion.div
            key="search"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {searchResults.length > 0 ? (
              <motion.div
                initial="hidden"
                animate="visible"
                className="flex flex-col gap-1.5 sm:gap-2"
              >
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
              </motion.div>
            ) : filteredCategories.length > 0 ? (
              <motion.div
                variants={gridContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              >
                {filteredCategories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    onClick={handleCategoryClick}
                  />
                ))}
              </motion.div>
            ) : (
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
          </motion.div>
        ) : (
          <motion.div
            key="categories"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {/* Section heading */}
            <h3 className="mb-1.5 sm:mb-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              All Categories
            </h3>
            <motion.div
              variants={gridContainerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {CATEGORIES.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  onClick={handleCategoryClick}
                />
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
