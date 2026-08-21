'use client';

import { useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQRStore } from '@/lib/qr-store';
import { listContainerVariants, listItemVariants, searchResultVariants } from '@/lib/animation-variants';
import { getCategorySlugById } from '@/lib/category-seo-config';
import {
  CATEGORIES,
  getCategoryTypeCount,
  getTypesByCategory,
  isCategoryActive,
  searchTypes,
  type QRType,
} from '@/lib/qr-types';

// ─── Type Card ──────────────────────────────────────────────────────────────

function TypeCard({
  type,
  onClick,
}: {
  type: QRType;
  onClick: (type: QRType) => void;
}) {
  return (
    <motion.button
      type="button"
      variants={listItemVariants}
      onClick={() => onClick(type)}
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-3 sm:p-3 text-left shadow-xs transition-all min-h-[56px] sm:min-h-[48px] hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] dark:hover:bg-primary/10"
    >
      <span className="text-[22px] sm:text-2xl leading-none shrink-0 transition-transform group-hover:scale-110">
        {type.icon}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="truncate text-[13px] sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {type.popular && (
            <Badge className="shrink-0 bg-primary/10 text-primary text-[9px] sm:text-[9px] px-1 sm:px-1.5 py-0 dark:bg-primary/15 dark:text-foreground">
              Popular
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[11px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
      <ChevronRight className="size-4 sm:size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </motion.button>
  );
}

// ── Search Result Item ─────────────────────────────────────────────────────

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
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-3 sm:p-3 text-left shadow-xs transition-all min-h-[52px] hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] dark:hover:bg-primary/10"
    >
      <span className="text-[22px] sm:text-2xl leading-none shrink-0">{type.icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="truncate text-[13px] sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {category && (
            <Badge variant="outline" className="shrink-0 text-[10px] sm:text-[10px] px-1 py-0">
              {category.name}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[11px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
      <ChevronRight className="size-4 sm:size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </motion.button>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function TypeList() {
  const router = useRouter();
  const selectedCategoryId = useQRStore((s) => s.selectedCategoryId);
  const searchQuery = useQRStore((s) => s.searchQuery);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const goBack = useQRStore((s) => s.goBack);

  // v5: Navigate to /qr-generator/ URL when "All Categories" clicked
  // so URL stays consistent with what's displayed (fixes SEO mismatch)
  const handleAllCategoriesClick = useCallback(() => {
    goBack(); // Clear Zustand state
    router.push('/qr-generator/'); // Navigate to tool root URL
  }, [goBack, router]);

  const category = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId),
    [selectedCategoryId]
  );

  const types = useMemo(
    () => (selectedCategoryId ? getTypesByCategory(selectedCategoryId) : []),
    [selectedCategoryId]
  );

  // Group types by subcategory when present
  const groupedTypes = useMemo(() => {
    const groups: { subcategory: string | null; types: QRType[] }[] = [];
    let currentGroup: { subcategory: string | null; types: QRType[] } | null = null;
    for (const type of types) {
      const sub = type.subcategory ?? null;
      if (!currentGroup || currentGroup.subcategory !== sub) {
        currentGroup = { subcategory: sub, types: [type] };
        groups.push(currentGroup);
      } else {
        currentGroup.types.push(type);
      }
    }
    return groups;
  }, [types]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchTypes(searchQuery).filter(t => isCategoryActive(t.categoryId));
  }, [searchQuery]);

  const handleTypeClick = useCallback(
    (type: QRType) => {
      // Navigate to the SEO type URL (/qr-generator/[category]/[type]/)
      // This creates unique indexable URLs for every QR type for massive SEO growth.
      const catSlug = getCategorySlugById(type.categoryId);
      if (catSlug) {
        router.push(`/qr-generator/${catSlug}/${type.filenamePrefix}/`);
      }
      // Also set state immediately (for instant UI feedback before navigation completes)
      setSelectedType(type.id);
      setStep('enter-data');
      // Save to recently used (consistent with SingleCategoryGrid)
      try {
        const existing = JSON.parse(localStorage.getItem('qrendless-recent-types') || '[]');
        const filtered = existing.filter((id: number) => id !== type.id);
        filtered.unshift(type.id);
        localStorage.setItem('qrendless-recent-types', JSON.stringify(filtered.slice(0, 10)));
      } catch {
        // Storage full or unavailable
      }
    },
    [router, setSelectedType, setStep]
  );

  if (!category) return null;

  const isActive = isCategoryActive(category.id);

  // ── Inactive Category: Coming Soon Panel ────────────────────────────────
  if (!isActive && !searchQuery.trim()) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={`coming-soon-${category.id}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-5 sm:p-6 text-center dark:border-amber-700 dark:bg-amber-950/20">
            <span className="text-3xl sm:text-4xl">🚧</span>
            <h3 className="text-base sm:text-lg font-bold text-foreground">Coming Soon</h3>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{getCategoryTypeCount(category.id)}</span> QR types will be available here
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // ── Search Mode ───────────────────────────────────────────────────────
  if (searchQuery.trim()) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="type-search"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col gap-2 sm:gap-3"
        >
          {searchResults.length > 0 ? (
            <motion.div
              initial="hidden"
              animate="visible"
              className="flex flex-col gap-1.5 sm:gap-2"
            >
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} across all categories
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
      </AnimatePresence>
    );
  }

  // ── Normal Mode (Category Types) ──────────────────────────────────────
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`category-${category.id}`}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
        className="flex flex-col gap-2 sm:gap-2.5"
      >
        {/* Back to categories */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAllCategoriesClick}
          className="w-fit gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground -ml-2 min-h-[44px] text-[13px] sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          All Categories
        </Button>

        {/* Category description */}
        <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1">
          {category.description}
        </p>

        {/* Type Cards Grid — with optional subcategory headers */}
        <div className="flex flex-col gap-4">
          {groupedTypes.map((group) => (
            <div key={group.subcategory ?? '__all__'}>
              {group.subcategory && (
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-foreground/80 uppercase tracking-wider">
                    {group.subcategory}
                  </h4>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] sm:text-xs text-muted-foreground">
                    {group.types.length} type{group.types.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              <motion.div
                variants={listContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 gap-1.5 sm:gap-2 md:grid-cols-2 lg:grid-cols-3"
              >
                {group.types.map((type) => (
                  <TypeCard key={type.id} type={type} onClick={handleTypeClick} />
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
