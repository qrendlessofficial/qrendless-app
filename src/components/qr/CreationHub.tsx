'use client';

import { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQRStore } from '@/lib/qr-store';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { CATEGORIES, searchTypes, isCategoryActive, getActivePopularTypes } from '@/lib/qr-types';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  QrCode,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  ArrowLeft,
  Search,
  X,
  Pencil,
  Code2,
  ChevronRight,
} from 'lucide-react';

// ─── Mode Cards Config ──────────────────────────────────────────────────────

const MODE_CARDS = [
  {
    mode: 'customize' as AppMode,
    icon: Palette,
    label: 'Customize',
    desc: 'Design with colors, shapes & logos',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
  {
    mode: 'bulk' as AppMode,
    icon: Layers,
    label: 'Bulk QR',
    desc: 'Generate hundreds at once',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
  {
    mode: 'scanner' as AppMode,
    icon: ScanLine,
    label: 'Scanner',
    desc: 'Scan & decode QR codes',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
  {
    mode: 'converter' as AppMode,
    icon: Sparkles,
    label: 'Enhancer',
    desc: 'Upgrade QR quality & format',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
  {
    mode: 'decoder' as AppMode,
    icon: Code2,
    label: 'Decoder',
    desc: 'Decode QR to raw data',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
  {
    mode: 'renamer' as AppMode,
    icon: Pencil,
    label: 'Renamer',
    desc: 'Batch rename QR files',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    bg: 'bg-primary/10 dark:bg-primary/15',
    border: 'border-primary/30',
    textColor: 'text-primary dark:text-foreground',
  },
] as const;

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.02, duration: 0.25, ease: [0.25, 0.4, 0.25, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.02 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.25, 0.4, 0.25, 1] } },
};

// ─── Main CreationHub Component ──────────────────────────────────────────────

export default function CreationHub() {
  const isMobile = useIsMobile();
  const setSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const setShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);
  const searchQuery = useQRStore((s) => s.searchQuery);
  const setSearchQuery = useQRStore((s) => s.setSearchQuery);
  const setMode = useModeStore((s) => s.setMode);

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchQuery(localSearch);
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [localSearch, setSearchQuery]);

  // Search results
  const searchResults = useMemo(() => {
    if (!localSearch.trim()) return [];
    return searchTypes(localSearch).filter((t) => isCategoryActive(t.categoryId));
  }, [localSearch]);

  const handleCategoryClick = useCallback(
    (categoryId: number) => {
      setSelectedCategory(categoryId);
    },
    [setSelectedCategory]
  );

  const handleSearchTypeClick = useCallback(
    (typeId: number) => {
      setSelectedType(typeId);
      setStep('enter-data');
    },
    [setSelectedType, setStep]
  );

  const handleModeClick = useCallback(
    (mode: AppMode) => {
      setMode(mode);
    },
    [setMode]
  );

  const handleBack = useCallback(() => {
    setShowCategoryGrid(false);
    setSearchQuery('');
    setLocalSearch('');
  }, [setShowCategoryGrid, setSearchQuery]);

  // Active categories only
  const activeCategories = useMemo(
    () => CATEGORIES.filter((c) => c.id !== 39 && isCategoryActive(c.id)),
    []
  );

  const isSearching = localSearch.trim().length > 0;

  return (
    <div className="w-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 sm:backdrop-blur-md border-b border-border/40 px-3 sm:px-4 py-2.5 sm:py-3">
        <div className="mx-auto max-w-5xl flex items-center gap-2 sm:gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            className="shrink-0 gap-1 text-muted-foreground hover:text-foreground -ml-1 sm:-ml-2 min-h-[40px] text-[13px] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Home</span>
          </Button>

          <div className="flex-1 relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
            <input
              ref={searchInputRef}
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search 1,469+ QR types..."
              className="w-full h-9 sm:h-10 pl-8 pr-8 rounded-lg border border-border/60 bg-muted/30 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
            />
            {localSearch && (
              <button
                onClick={() => {
                  setLocalSearch('');
                  setSearchQuery('');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-muted/60 flex items-center justify-center hover:bg-muted transition-colors"
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-3 sm:px-4 py-4 sm:py-5">
        <AnimatePresence mode="wait">
          {isSearching ? (
            /* ── Search Results ── */
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {searchResults.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <p className="text-[11px] text-muted-foreground mb-1">
                    {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} across all categories
                  </p>
                  {searchResults.map((type, i) => {
                    const category = CATEGORIES.find((c) => c.id === type.categoryId);
                    return (
                      <motion.button
                        key={type.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02 }}
                        onClick={() => handleSearchTypeClick(type.id)}
                        className="group flex items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-3 text-left shadow-xs transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] dark:hover:bg-primary/10"
                        style={{ touchAction: 'manipulation' }}
                      >
                        <span className="text-xl sm:text-2xl shrink-0">{type.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] sm:text-sm font-semibold text-foreground">
                              {type.name}
                            </span>
                            {category && (
                              <Badge variant="outline" className="shrink-0 text-[9px] px-1 py-0">
                                {category.icon} {category.name}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {type.description}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <span className="text-3xl">🔍</span>
                  <p className="mt-2 text-sm font-medium text-foreground">No results found</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Try a different search term</p>
                </div>
              )}
            </motion.div>
          ) : (
            /* ── Main Content ── */
            <motion.div
              key="main"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {/* Mode Cards Section */}
              <div className="mb-5 sm:mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to">
                    <QrCode className="h-3 w-3 text-white" />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-foreground">Quick Tools</h2>
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">6 tools</Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                  {MODE_CARDS.map((tool, i) => {
                    const Icon = tool.icon;
                    return (
                      <motion.button
                        key={tool.mode}
                        variants={fadeUp}
                        initial="hidden"
                        animate="visible"
                        custom={i}
                        onClick={() => handleModeClick(tool.mode)}
                        className={`group flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-3.5 rounded-xl border ${tool.border} ${tool.bg} hover:shadow-md transition-all active:scale-95`}
                        style={{ touchAction: 'manipulation' }}
                      >
                        <div className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-gradient-to-br ${tool.color} text-white shadow-sm`}>
                          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </div>
                        <span className={`text-[11px] sm:text-xs font-semibold ${tool.textColor}`}>{tool.label}</span>
                        <span className="text-[9px] sm:text-[10px] text-muted-foreground leading-tight text-center line-clamp-1">{tool.desc}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Popular Quick Types */}
              <div className="mb-5 sm:mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm">⚡</span>
                  <h2 className="text-sm sm:text-base font-bold text-foreground">Popular Types</h2>
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {getActivePopularTypes().slice(0, isMobile ? 8 : 12).map((type) => (
                    <button
                      key={type.id}
                      onClick={() => handleSearchTypeClick(type.id)}
                      className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full border border-border/50 bg-card hover:bg-accent/50 hover:border-border transition-all active:scale-95"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <span className="text-[11px]">{type.icon}</span>
                      <span className="text-[10px] sm:text-[11px] font-medium text-foreground">{type.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* All Categories */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm">📂</span>
                  <h2 className="text-sm sm:text-base font-bold text-foreground">All Categories</h2>
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                    {activeCategories.length} categories
                  </Badge>
                </div>

                <motion.div
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5"
                >
                  {activeCategories.map((cat, i) => (
                    <motion.button
                      key={cat.id}
                      variants={scaleIn}
                      custom={i}
                      onClick={() => handleCategoryClick(cat.id)}
                      className="group flex items-center gap-2 sm:gap-2.5 p-2.5 sm:p-3 rounded-xl border border-border/40 bg-card hover:bg-accent/40 hover:border-border/80 transition-all text-left active:scale-[0.98]"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <span className="text-lg sm:text-xl shrink-0">{cat.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] sm:text-xs font-semibold text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                            {cat.name}
                          </span>
                          <ChevronRight className="h-2.5 w-2.5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <span className="text-[9px] sm:text-[10px] text-muted-foreground/60 tabular-nums">
                          {cat.typeCount} types
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
