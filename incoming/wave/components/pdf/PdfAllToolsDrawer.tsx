import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, LayoutGrid, Search, X } from 'lucide-react';
import {
  PDF_CATEGORY_META,
  PDF_HUB_META,
  PDF_TOOLS_REGISTRY,
  type PdfToolCategory,
  type PdfToolDefinition,
} from '../../config/pdfToolsRegistry';
import { renderQrendlessIcon } from '../qrendlessIconMap';

interface PdfAllToolsDrawerProps {
  open: boolean;
  onClose: () => void;
  currentMode?: string;
}

const ORDERED_CATEGORIES = PDF_CATEGORY_META.filter(
  (c): c is { key: PdfToolCategory; label: string; description: string } => c.key !== 'all'
);

/**
 * Persistent left-side All 49 PDF Tools rail for the desktop PDF studio.
 * Displays every tool grouped by category with instant search, active tool
 * highlight, and independent vertical scrolling (zero outer page scroll).
 */
export function PdfToolsSidebarRail({
  currentMode,
  fullscreen = false,
  onNavigate,
}: {
  currentMode: string;
  fullscreen?: boolean;
  onNavigate?: () => void;
}) {
  const [query, setQuery] = useState('');
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [currentMode]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORDERED_CATEGORIES.map((cat) => ({
      ...cat,
      tools: PDF_TOOLS_REGISTRY.filter((t) => {
        if (t.category !== cat.key) return false;
        if (!q) return true;
        return (
          t.label.toLowerCase().includes(q) ||
          t.shortLabel.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }),
    })).filter((g) => g.tools.length > 0);
  }, [query]);

  return (
    <aside
      aria-label={`All ${PDF_TOOLS_REGISTRY.length} PDF tools`}
      data-lenis-prevent="true"
      className={`hidden lg:flex lg:flex-col w-[236px] xl:w-[256px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-0 ${
        fullscreen ? 'h-full overflow-hidden' : 'max-h-[780px]'
      }`}
    >
      {/* Rail Header + Live Search */}
      <div className="px-3 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <LayoutGrid className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            All {PDF_TOOLS_REGISTRY.length} PDF Tools
          </span>
          <Link
            to={PDF_HUB_META.path}
            onClick={onNavigate}
            className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap"
          >
            Hub
          </Link>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools..."
            aria-label="Filter PDF tools list"
            className="w-full min-w-0 bg-transparent border-none outline-none px-2 py-1.5 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="text-slate-400 hover:text-primary-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Category-Grouped Tool List */}
      <nav
        data-lenis-prevent="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-2.5 space-y-4"
      >
        {grouped.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No tools match &ldquo;{query.trim()}&rdquo;.
          </p>
        ) : (
          grouped.map((group) => (
            <div key={group.key}>
              <p className="px-2.5 pb-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 flex items-center justify-between">
                <span>{group.label}</span>
                <span className="tabular-nums">{group.tools.length}</span>
              </p>
              <div className="space-y-0.5">
                {group.tools.map((item) => {
                  const isCurrent = item.mode === currentMode;
                  return (
                    <Link
                      key={item.mode}
                      ref={isCurrent ? activeRef : undefined}
                      to={item.path}
                      onClick={onNavigate}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-primary-600 text-white shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-white/20 text-white'
                            : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {renderQrendlessIcon(item.icon, 'w-3.5 h-3.5')}
                      </span>
                      <span className="truncate flex-1">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </nav>
    </aside>
  );
}

/**
 * Shared searchable "All 49 PDF Tools" switcher overlay.
 * Used on mobile/tablet inside the studio and from every pre-upload landing hero.
 */
export function PdfAllToolsDrawer({ open, onClose, currentMode }: PdfAllToolsDrawerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PdfToolCategory>('all');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const filtered = useMemo<readonly PdfToolDefinition[]>(() => {
    const q = query.trim().toLowerCase();
    return PDF_TOOLS_REGISTRY.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.shortLabel.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All 49 PDF Tools"
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] sm:max-h-[84vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                All {PDF_TOOLS_REGISTRY.length} PDF Tools
              </h2>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Jump straight to any QREndless browser PDF tool
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={PDF_HUB_META.path}
              onClick={onClose}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap"
            >
              PDF Hub
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close all tools switcher"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Category Tabs */}
        <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0 bg-white dark:bg-slate-900">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search all ${PDF_TOOLS_REGISTRY.length} PDF tools...`}
              aria-label="Search all PDF tools"
              className="w-full min-w-0 bg-transparent border-none outline-none px-2.5 py-2.5 text-base sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-1.5 text-slate-400 hover:text-primary-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5">
            {PDF_CATEGORY_META.map((cat) => {
              const active = category === cat.key;
              const count =
                cat.key === 'all'
                  ? PDF_TOOLS_REGISTRY.length
                  : PDF_TOOLS_REGISTRY.filter((t) => t.category === cat.key).length;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-primary-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat.key === 'all' ? `All (${count})` : `${cat.label} (${count})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable 49-tool Directory Grid */}
        <div
          data-lenis-prevent="true"
          className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 bg-slate-50/70 dark:bg-slate-950/60"
        >
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                No PDF tools matched &ldquo;{query.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 transition-colors cursor-pointer"
              >
                Show all {PDF_TOOLS_REGISTRY.length} tools
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {filtered.map((item) => {
                const isCurrent = item.mode === currentMode;
                return (
                  <Link
                    key={item.mode}
                    to={item.path}
                    onClick={onClose}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                      isCurrent
                        ? 'border-primary-500 bg-primary-50/80 dark:bg-primary-950/50'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-500'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-primary-600 text-white'
                          : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {renderQrendlessIcon(item.icon, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {isCurrent ? 'Open now' : item.shortLabel}
                      </p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
