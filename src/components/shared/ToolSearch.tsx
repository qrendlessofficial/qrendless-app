'use client';

/**
 * QREndless — Global Tool Search (⌘K / Ctrl+K).
 *
 * ONE instant search across EVERY tool on the site, in ALL categories
 * (QR, Barcode, Calculators, Image, Generators, PDF, Design, hub pages).
 *
 * - Trigger pills/buttons dispatch OPEN_TOOL_SEARCH (same pattern as
 *   OPEN_MY_DESIGNS / OPEN_HISTORY in SiteNav).
 * - <ToolSearchOverlay/> is mounted ONCE in SiteNav (outside the <header>,
 *   which uses `contain: paint` and would clip fixed children).
 * - 100% client-side filtering over src/lib/tools-search.ts — zero network,
 *   zero deps on store state. Results are plain <a href> anchors so SEO and
 *   cmd/ctrl-click behavior stay intact.
 *
 * ADD-ONLY: nothing existing is removed or restyled.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight } from '@/components/shared/sprite-icons';
import { useScrollLock } from '@/lib/scroll';
import {
  searchTools,
  hotTools,
  type SearchableTool,
} from '@/lib/tools-search';

// ─── Overlay-wide scroll guard (PERMANENT background-scroll fix) ─────────────
// The old guard only covered the backdrop; touches/wheel on the PANEL (input
// row, footer, edges) still chained into the page behind — the exact bug users
// reported as "when I search, the background also scrolls".
//
// Now a non-passive guard sits on the WHOLE overlay root and blocks touchmove
// AND wheel everywhere EXCEPT inside the results listbox (which owns its own
// scrolling and carries overscroll-contain). Combined with the hardened
// useScrollLock (container + html/body), the page behind cannot move on any
// platform (iOS Safari included) in any shell (nested-scroll or body-scrolled).
function useOverlayScrollGuard(active: boolean) {
  useEffect(() => {
    if (!active) return; // effect runs after commit — overlay DOM exists
    const root = document.querySelector('[data-tool-search-overlay]');
    if (!root) return;
    const insideList = (t: EventTarget | null) =>
      t instanceof Node && !!root.querySelector('#tool-search-listbox')?.contains(t);
    const onTouchMove = (e: Event) => {
      if (!insideList(e.target)) e.preventDefault();
    };
    const onWheel = (e: Event) => {
      if (!insideList(e.target)) e.preventDefault();
    };
    root.addEventListener('touchmove', onTouchMove, { passive: false });
    root.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      root.removeEventListener('touchmove', onTouchMove);
      root.removeEventListener('wheel', onWheel);
    };
  }, [active]);
}

// ─── Event plumbing ────────────────────────────────────────────────────────────

export const OPEN_TOOL_SEARCH_EVENT = 'OPEN_TOOL_SEARCH';

export function openToolSearch(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_TOOL_SEARCH_EVENT));
  }
}

// ─── Triggers ──────────────────────────────────────────────────────────────────

/** Desktop pill trigger — caller controls visibility via className (e.g. hidden lg:flex). */
export function ToolSearchPill({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openToolSearch}
      aria-label="Search tools"
      aria-keyshortcuts="Control+K Meta+K"
      className={
        'group flex h-10 w-full min-w-0 max-w-md items-center gap-2 rounded-full border bg-background px-3.5 text-left shadow-xs transition-all hover:border-primary/40 hover:bg-accent/50 active:scale-[0.98] ' +
        className
      }
    >
      <Search className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">Search any tool…</span>
      <kbd className="hidden shrink-0 items-center rounded-md border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground sm:inline-flex">
        Ctrl K
      </kbd>
    </button>
  );
}

/** Compact 44px icon trigger — used in the mobile header row + drawer. */
export function ToolSearchIconButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openToolSearch}
      aria-label="Search tools"
      aria-keyshortcuts="Control+K Meta+K"
      className={
        'flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.97] transition-transform duration-100 touch-manipulation ' +
        className
      }
    >
      <Search className="size-4" />
    </button>
  );
}

// ─── Category tag chip (small letter badge) ────────────────────────────────────

const CATEGORY_TAG: Record<string, string> = {
  qr: 'QR',
  barcode: 'BAR',
  calculators: 'CALC',
  image: 'IMG',
  generators: 'GEN',
  pdf: 'PDF',
  design: 'DES',
  more: 'MORE',
};

function CategoryBadge({ category }: { category: string }) {
  return (
    <span
      className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[9px] sm:text-[10px] font-bold tracking-wide text-muted-foreground"
      aria-hidden="true"
    >
      {CATEGORY_TAG[category] || 'TOOL'}
    </span>
  );
}

// ─── Match highlighting ────────────────────────────────────────────────────────

function highlightName(name: string, tokens: string[]) {
  if (tokens.length === 0) return name;
  // NOTE: no /g flag — split() already splits on ALL matches, and a global
  // regex would carry stateful lastIndex into .test() below.
  const re = new RegExp(`(${tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'i');
  const parts = name.split(re);
  return parts.map((part, i) =>
    re.test(part) ? (
      <mark key={i} className="rounded-sm bg-primary/15 px-0.5 text-primary">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

// ─── Result row ────────────────────────────────────────────────────────────────

function ResultRow({
  tool,
  index,
  active,
  tokens,
  onHover,
}: {
  tool: SearchableTool;
  index: number;
  active: boolean;
  tokens: string[];
  onHover: (i: number) => void;
}) {
  return (
    // next/link — instant SPA navigation (segment-cache prefetch, no MPA
    // reload). Still a real <a> underneath: SEO crawlers, middle-click and
    // cmd/ctrl-click "open in new tab" all keep working.
    <Link
      href={tool.path}
      data-idx={index}
      role="option"
      id={`tool-search-opt-${index}`}
      aria-selected={active}
      onMouseEnter={() => onHover(index)}
      onClick={() => {
        // Close the overlay; the router completes the soft navigation.
        closeToolSearchFromDom();
      }}
      className={
        'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors min-h-[52px] ' +
        (active ? 'bg-accent' : 'bg-transparent')
      }
    >
      <CategoryBadge category={tool.category} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-foreground">
          {highlightName(tool.name, tokens)}
        </div>
        {tool.blurb && (
          <div className="truncate text-xs text-muted-foreground">{tool.blurb}</div>
        )}
      </div>
      <ArrowRight
        className={
          'size-4 shrink-0 text-muted-foreground transition-opacity ' +
          (active ? 'opacity-100' : 'opacity-0')
        }
        aria-hidden="true"
      />
    </Link>
  );
}

// ─── Overlay ───────────────────────────────────────────────────────────────────

let closeToolSearchFromDom = () => {};

export function ToolSearchOverlay() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(false);
  // Keep the ref in sync outside render (react-hooks/refs) — the global
  // Escape handler reads it from a window listener, never during render.
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const router = useRouter();
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();

  const close = useCallback(() => setOpen(false), []);

  // Expose a way for anchor clicks to close without re-render storms.
  useEffect(() => {
    closeToolSearchFromDom = close;
    return () => { closeToolSearchFromDom = () => {}; };
  }, [close]);

  // Open event (from pills/buttons). Reset happens in the event callback
  // (not in an effect) so opening never cascades renders.
  useEffect(() => {
    const onOpen = () => {
      setQuery('');
      setActive(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_TOOL_SEARCH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TOOL_SEARCH_EVENT, onOpen);
  }, []);

  // Global shortcuts: Ctrl/Cmd+K toggles, Escape closes.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const willOpen = !openRef.current;
        if (willOpen) {
          setQuery('');
          setActive(0);
        }
        setOpen(willOpen);
      } else if (e.key === 'Escape' && openRef.current) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // On open: remember focus + lock scroll + focus input (external systems
  // only — state resets live in the open handlers above).
  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    lockScroll();
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(raf);
      unlockScroll();
      restoreFocusRef.current?.focus?.();
    };
  }, [open, lockScroll, unlockScroll]);

  const hot = useMemo(() => hotTools(), []);
  const searching = query.trim().length > 0;
  const results = useMemo(
    () => (searching ? searchTools(query, 18) : []),
    [query, searching]
  );
  const list: SearchableTool[] = searching ? results : hot;
  const tokens = useMemo(
    () => query.toLowerCase().trim().split(/\s+/).filter(Boolean),
    [query]
  );

  // Derived (render-time) clamp — the list can shrink under the active index
  // after typing; no effect needed to keep the highlight in range.
  const activeIdx = Math.min(active, Math.max(list.length - 1, 0));

  // Scroll active row into view — CONTAINED to the results list. Manual math
  // instead of scrollIntoView: scrollIntoView walks EVERY ancestor scroller
  // (overflow:hidden shells included, plus iOS rubber-band zones) and can
  // nudge the page behind the overlay. Only the listbox may ever move here.
  useEffect(() => {
    if (!open) return;
    const listEl = listRef.current;
    const el = listEl?.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    if (!listEl || !el) return;
    const listRect = listEl.getBoundingClientRect();
    const rowTop = el.getBoundingClientRect().top - listRect.top + listEl.scrollTop;
    const rowBottom = rowTop + el.offsetHeight;
    if (rowTop < listEl.scrollTop) {
      listEl.scrollTop = rowTop;
    } else if (rowBottom > listEl.scrollTop + listEl.clientHeight) {
      listEl.scrollTop = rowBottom - listEl.clientHeight;
    }
  }, [activeIdx, open, query]);

  const navigateTo = useCallback(
    (path: string) => {
      close();
      // SPA soft navigation (segment-cache payload fetch + client render).
      // window.location.assign() was a full MPA reload — the tool re-downloaded
      // and re-hydrated from zero on every Enter keypress.
      router.push(path);
    },
    [close, router]
  );

  const onInputKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, Math.max(list.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = list[activeIdx];
        if (item) navigateTo(item.path);
      }
    },
    [list, activeIdx, navigateTo]
  );

  useOverlayScrollGuard(open);

  if (!open) return null;

  // Group results by category for display (flat keyboard order preserved).
  const groups: Array<{ category: string; label: string; items: Array<{ tool: SearchableTool; flatIdx: number }> }> = [];
  list.forEach((tool, flatIdx) => {
    const last = groups[groups.length - 1];
    if (last && last.category === tool.category) {
      last.items.push({ tool, flatIdx });
    } else {
      groups.push({
        category: tool.category,
        label: categoryLabel(tool.category),
        items: [{ tool, flatIdx }],
      });
    }
  });

  return (
    <div className="fixed inset-0 z-[90]" data-tool-search-overlay>
      {/* Backdrop — touch-none + non-passive touchmove guard stop iOS
          background scroll-through; click still closes. */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm touch-none"
        onClick={close}
        aria-hidden="true"
      />
      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
        className="absolute left-1/2 top-[6vh] sm:top-[9vh] w-[calc(100vw-16px)] sm:w-[600px] -translate-x-1/2 flex flex-col overflow-hidden overscroll-contain rounded-2xl border bg-card shadow-xl z-[95] max-h-[78vh] sm:max-h-[72vh]"
      >
        {/* Input row */}
        <div className="flex items-center gap-2.5 border-b px-3.5 py-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onInputKeyDown}
            placeholder="Search any tool — merge pdf, resize image, bmi…"
            aria-label="Search tools"
            role="combobox"
            aria-expanded="true"
            aria-controls="tool-search-listbox"
            aria-activedescendant={list.length ? `tool-search-opt-${activeIdx}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="h-8 w-full min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus(); }}
              aria-label="Clear search"
              className="rounded-full p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded-md border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground sm:inline-flex">
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2" role="listbox" id="tool-search-listbox" aria-label="Tools">
          {!searching && (
            <p className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Popular tools
            </p>
          )}
          {searching && list.length === 0 && (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <span className="text-3xl" aria-hidden="true">🔍</span>
              <p className="mt-2 text-sm font-medium text-foreground">No tools found</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Try “merge pdf”, “resize image”, “password” or “bmi”.
              </p>
            </div>
          )}
          {groups.map((g) => (
            <div key={`${g.category}-${g.items[0].flatIdx}`}>
              {searching && (
                <p className="px-3 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {g.label}
                </p>
              )}
              {g.items.map(({ tool, flatIdx }) => (
                <ResultRow
                  key={tool.path}
                  tool={tool}
                  index={flatIdx}
                  active={flatIdx === activeIdx}
                  tokens={tokens}
                  onHover={setActive}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Footer hints */}
        <div className="hidden sm:flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground">
          <span><kbd className="rounded border bg-muted px-1">↑</kbd> <kbd className="rounded border bg-muted px-1">↓</kbd> navigate</span>
          <span><kbd className="rounded border bg-muted px-1">↵</kbd> open</span>
          <span><kbd className="rounded border bg-muted px-1">Esc</kbd> close</span>
          <span className="ml-auto">{list.length} tool{list.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>
  );
}

function categoryLabel(category: string): string {
  switch (category) {
    case 'qr': return 'QR Tools';
    case 'barcode': return 'Barcode Tools';
    case 'calculators': return 'Calculators';
    case 'image': return 'Image Tools';
    case 'generators': return 'Generators';
    case 'pdf': return 'PDF Tools';
    case 'design': return 'Design';
    default: return 'More';
  }
}
