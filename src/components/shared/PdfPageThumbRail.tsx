'use client';

/**
 * PdfPageThumbRail — vertical, scrollable rail of PDF page thumbnails.
 * ─────────────────────────────────────────────────────────────────────────────
 * ONE shared page rail for PDF tool preview stages (sits on the right edge of
 * the preview canvas, next to the settings rail):
 *
 *   ┌──────────────────────────┬────┐
 *   │                          │ ▣ 1│  ← thumbnail buttons, vertical scroll
 *   │      rendered page       │ ▢ 2│  ← active page = ring highlight
 *   │      canvas              │ ▣ 3│  ← click → jumps the tool to that page
 *   │                          │ ▢ 4│
 *   └──────────────────────────┴────┘
 *
 * Engineering guarantees (100/1000-page PDF safety):
 *   - Thumbnails are LAZY: only pages near the viewport are rendered, driven
 *     by an IntersectionObserver on the rail's own scroll container.
 *   - Renders run through ONE sequential queue (never floods the pdf.js
 *     worker even while the main preview is rendering).
 *   - The rail REUSES an already-open document via the `pdfDoc` prop when the
 *     host tool has one (zero extra memory). Tools without a persistent doc
 *     pass `file` instead — the rail opens its own document and destroys it
 *     on file change / unmount (worker terminated, memory freed).
 *   - Thumbnail canvases are offscreen and released immediately after
 *     encoding to a small JPEG data URL (~128px wide); the cache is capped
 *     (oldest evicted beyond 600 entries).
 *   - Generation-guarded: changing the document mid-render discards all
 *     in-flight work — nothing writes across documents.
 *
 * Styling: uses the existing neutral tokens only (border, muted, primary
 * ring). Hidden below `sm` — phones keep the compact layout untouched.
 * Hidden entirely for single-page documents — nothing changes for those tools.
 *
 * ADD-ONLY by design: tools adopt it by rendering <PdfPageThumbRail …/> next
 * to their preview box; it never mutates host layout beyond the strip it
 * occupies and never disables host interactions.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPdfjs } from '@/lib/pdfjs';

/* Duck-typed pdf.js document proxy (same approach as PdfPagePreview — no
   pdfjs-dist type import needed; keeps the rail decoupled from the library). */
type PdfPageLike = {
  cleanup: () => Promise<void>;
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: {
    canvasContext: CanvasRenderingContext2D;
    viewport: unknown;
    canvas?: HTMLCanvasElement;
  }) => { promise: Promise<void>; cancel: () => void };
};

type PdfDocLike = {
  numPages: number;
  getPage: (n: number) => Promise<PdfPageLike>;
  destroy?: () => Promise<void>;
};

type OwnDoc = { task: { destroy: () => Promise<void> }; pdf: PdfDocLike };

export type PdfPageThumbRailProps = {
  /** Already-open pdf.js document to reuse (preferred — zero extra memory). */
  pdfDoc?: unknown;
  /** Or a File the rail opens itself (destroyed on change/unmount). */
  file?: File | null;
  /** Total pages (from the SAME document as pdfDoc/file). */
  numPages: number;
  /** Active page (1-based) — highlighted and scrolled into view. */
  pageNum: number;
  /** Click handler — host tool navigates to this page. */
  onSelect: (n: number) => void;
  /** Accessible label for the rail. */
  ariaLabel?: string;
  className?: string;
  /**
   * Optional per-page badge count (e.g. how many links sit on that page).
   * Returns a small number rendered as a tiny badge on the thumbnail;
   * 0 / undefined return = NO badge. Purely additive: leaving it undefined
   * renders exactly what the rail rendered before this prop existed.
   */
  badgeFor?: (pageNum: number) => number;
  /**
   * FIX 6 — LIVE repaint key. The host bumps it (debounced) whenever the
   * document's edit state changes (text edits, reflow, image move/crop,
   * page ops). Any change discards the cached thumbnails and re-renders the
   * visible ones through the host's live overlay painter, so the rail never
   * shows a stale page. Leave undefined → cache-once behavior (unchanged).
   */
  revision?: number | string;
};

const THUMB_TARGET_PX = 128; // encode width (crisp at rail sizes, small payload)
const CACHE_CAP = 600; // max cached thumbs (~JPEG 128px each)
const EVICT_BATCH = 100;

export default function PdfPageThumbRail({
  pdfDoc,
  file,
  numPages,
  pageNum,
  onSelect,
  ariaLabel = 'Page thumbnails',
  className,
  badgeFor,
  revision,
}: PdfPageThumbRailProps) {
  // ─── Resolved document (external proxy wins over self-loaded) ───────────────
  const [ownDoc, setOwnDoc] = useState<OwnDoc | null>(null);
  const ownDocRef = useRef<OwnDoc | null>(null);
  ownDocRef.current = ownDoc;

  const doc: PdfDocLike | null = pdfDoc ? (pdfDoc as PdfDocLike) : ownDoc ? ownDoc.pdf : null;
  const docRef = useRef<PdfDocLike | null>(null);
  docRef.current = doc;

  // Identity of the thumbnail source — resets all caches/work when it changes.
  const docIdentity = pdfDoc ?? file;

  // ─── Self-load a document from `file` (only when no pdfDoc was passed) ──────
  useEffect(() => {
    if (pdfDoc || !file) {
      if (!pdfDoc) setOwnDoc(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const pdfjsLib = await loadPdfjs();
        const buf = await file.arrayBuffer();
        const task = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await task.promise;
        if (cancelled) {
          try { await task.destroy(); } catch { /* ignore */ }
          return;
        }
        const prev = ownDocRef.current;
        ownDocRef.current = { task, pdf: pdf as unknown as PdfDocLike };
        setOwnDoc({ task, pdf: pdf as unknown as PdfDocLike });
        if (prev) { try { await prev.task.destroy(); } catch { /* ignore */ } }
      } catch {
        if (!cancelled) setOwnDoc(null);
      }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, file]);

  // ─── Destroy the self-loaded document on unmount ────────────────────────────
  useEffect(() => {
    return () => {
      const d = ownDocRef.current;
      if (d) { try { d.task.destroy(); } catch { /* ignore */ } }
    };
  }, []);

  // ─── Thumbnail cache + work queue (all guarded by a generation counter) ─────
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const thumbsRef = useRef<Record<number, string>>({});
  thumbsRef.current = thumbs;
  const orderRef = useRef<number[]>([]);
  const queueRef = useRef<number[]>([]);
  const queuedRef = useRef<Set<number>>(new Set());
  const pumpingRef = useRef(false);
  const genRef = useRef(0);
  const pageNumRef = useRef(pageNum);
  pageNumRef.current = pageNum;

  // Reset all cache/work state when the source document changes — or when
  // the host's FIX 6 `revision` key bumps (a text edit / reflow / image
  // move / page op): cached thumbs must repaint from the LIVE state.
  useEffect(() => {
    genRef.current += 1;
    queueRef.current = [];
    queuedRef.current = new Set();
    orderRef.current = [];
    thumbsRef.current = {}; // sync the ref too — the pump can run mid-commit
    setThumbs({});
  }, [docIdentity, revision]);

  const enqueue = useCallback((n: number, front = false) => {
    if (n < 1 || thumbsRef.current[n] || queuedRef.current.has(n)) return;
    queuedRef.current.add(n);
    if (front) queueRef.current.unshift(n);
    else queueRef.current.push(n);
  }, []);

  // Sequential pump — one thumbnail render at a time, generation-guarded.
  const pump = useCallback(async () => {
    if (pumpingRef.current) return;
    pumpingRef.current = true;
    try {
      for (;;) {
        const n = queueRef.current.shift();
        if (n === undefined) break;
        queuedRef.current.delete(n);
        const gen = genRef.current;
        const d = docRef.current;
        if (!d || n < 1 || n > (d.numPages || 0)) continue;
        if (thumbsRef.current[n]) continue;
        try {
          const page = await d.getPage(n);
          if (gen !== genRef.current) {
            try { await page.cleanup(); } catch { /* ignore */ }
            break;
          }
          const vp1 = page.getViewport({ scale: 1 });
          const scale = Math.min(1.5, Math.max(0.05, THUMB_TARGET_PX / Math.max(1, vp1.width)));
          const vp = page.getViewport({ scale });
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.floor(vp.width));
          cv.height = Math.max(1, Math.floor(vp.height));
          const ctx = cv.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cv.width, cv.height);
          const task = page.render({ canvasContext: ctx, viewport: vp, canvas: cv });
          await task.promise;
          if (gen !== genRef.current) break;
          const url = cv.toDataURL('image/jpeg', 0.62);
          cv.width = 0;
          cv.height = 0;
          if (!thumbsRef.current[n]) {
            setThumbs((prev) => ({ ...prev, [n]: url }));
            orderRef.current.push(n);
            if (orderRef.current.length > CACHE_CAP) {
              const evict = orderRef.current.splice(0, EVICT_BATCH);
              setThumbs((prev) => {
                const next = { ...prev };
                for (const k of evict) delete next[k];
                return next;
              });
            }
          }
          try { await page.cleanup(); } catch { /* ignore */ }
        } catch {
          // cancelled or failed — skip this thumbnail quietly
        }
      }
    } finally {
      pumpingRef.current = false;
    }
  }, []);

  // ─── Lazy visibility: observe the rail's own scroll container ───────────────
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLElement>>(new Map());
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !doc || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        let touched = false;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const n = Number((e.target as HTMLElement).dataset.page);
          if (n >= 1 && !thumbsRef.current[n] && !queuedRef.current.has(n)) {
            enqueue(n);
            touched = true;
          }
        }
        if (touched) {
          queueRef.current.sort((a, b) => a - b);
          void pump();
        }
      },
      { root, rootMargin: '320px 0px' }
    );
    itemRefs.current.forEach((el) => io.observe(el));
    observerRef.current = io;
    return () => {
      io.disconnect();
      if (observerRef.current === io) observerRef.current = null;
    };
    // FIX 6 — `revision` re-creates the observer: a fresh IntersectionObserver
    // fires immediately with the CURRENT intersection state, so the pages the
    // user is looking at re-enqueue and repaint after every edit bump.
  }, [doc, numPages, enqueue, pump, revision]);

  // ─── Active page: prioritise its thumbnail + keep it scrolled into view ─────
  useEffect(() => {
    if (!doc || pageNum < 1 || pageNum > numPages) return;
    enqueue(pageNum, true);
    void pump();
    const el = itemRefs.current.get(pageNum);
    if (el) {
      try { el.scrollIntoView({ block: 'nearest' }); } catch { /* ignore */ }
    }
    // FIX 6 — revision bumps re-prioritise the active page's repaint too.
  }, [pageNum, doc, numPages, enqueue, pump, revision]);

  // ─── Render ─────────────────────────────────────────────────────────────────
  if (numPages <= 1 || !doc) return null;

  const pages: number[] = [];
  for (let i = 1; i <= numPages; i++) pages.push(i);

  return (
    <div
      ref={scrollRef}
      role="navigation"
      aria-label={ariaLabel}
      className={
        'hidden sm:flex shrink-0 flex-col gap-2 w-[76px] lg:w-[84px] py-2 px-1.5 ' +
        'border-l border-border/60 bg-muted/30 dark:bg-slate-950/30 ' +
        // Self-bounded height: the rail must NEVER grow with the document's
        // page count. h-full stretches to the host row when the host chain is
        // height-definite; max-h-[calc(100dvh-57px)] is an absolute viewport
        // cap that stays correct even when percentage heights fail to resolve
        // (flex/grid ancestor quirks) — with 100+ pages the rail always keeps
        // its fixed width, never squashes the thumbnails, and scrolls.
        'h-full max-h-[calc(100dvh-57px)] min-h-0 ' +
        'overflow-y-auto overscroll-contain custom-scrollbar ' +
        (className ?? '')
      }
    >
      {pages.map((n) => {
        const active = n === pageNum;
        const url = thumbs[n];
        // ADDITIVE badge: only rendered when a badgeFor callback is provided
        // AND it returns a positive count for this page.
        const badgeCount = badgeFor ? badgeFor(n) : 0;
        return (
          <button
            key={n}
            type="button"
            data-page={n}
            ref={(el) => {
              if (el) itemRefs.current.set(n, el);
              else itemRefs.current.delete(n);
            }}
            onClick={() => onSelect(n)}
            aria-label={`Go to page ${n}`}
            aria-current={active ? 'page' : undefined}
            className={
              // shrink-0 is CRITICAL: in a bounded-height flex column, flex
              // items default to flex-shrink:1 — with 100+ pages every
              // thumbnail squashes into a sliver instead of overflowing, so
              // the rail never scrolls. Zero shrink keeps natural thumb size
              // and hands overflow to the rail's own scrollbar.
              'group relative w-full shrink-0 overflow-hidden rounded-md bg-white shadow-sm transition-all cursor-pointer ' +
              (active
                ? 'border border-primary ring-2 ring-primary'
                : 'border border-border/70 hover:border-primary/50 hover:shadow-md')
            }
          >
            {url ? (
              <img src={url} alt={`Page ${n} thumbnail`} className="block w-full h-auto" draggable={false} />
            ) : (
              <div className="w-full aspect-[1/1.414] rounded-sm bg-slate-200/80 dark:bg-slate-700/60 animate-pulse" aria-hidden="true" />
            )}
            <span className="absolute top-1 left-1 rounded bg-black/60 px-1 py-px text-[9px] font-bold text-white tabular-nums leading-none">
              {n}
            </span>
            {badgeCount > 0 ? (
              <span
                className="absolute top-1 right-1 rounded-full bg-primary px-1.5 py-px text-[9px] font-bold leading-none text-primary-foreground"
                aria-hidden="true"
              >
                {badgeCount > 99 ? '99+' : badgeCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
