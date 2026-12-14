'use client';

/**
 * usePdfPageThumbs — lazy, memory-safe page thumbnails for PDF tool GRIDS
 * (page reorder, rotate, organize …).
 * ─────────────────────────────────────────────────────────────────────────────
 * ONE hook that powers an UNLIMITED page grid without crashes or lag:
 *
 *   - LAZY: a cell only renders its thumbnail when it scrolls into view.
 *     An IntersectionObserver (viewport root — respects every ancestor
 *     scroller) registers the grid cells the host attaches via `refFor(n)`.
 *   - ONE sequential render queue: thumbnails render strictly one at a time,
 *     so a 1000-page PDF never floods the pdf.js worker (no lag, no jank).
 *   - CAPPED CACHE: encoded JPEG data URLs (~200px wide) are kept for at most
 *     `cacheCap` pages; the oldest entries are evicted in batches. Re-rendering
 *     an evicted page on scroll-back is cheap and automatic.
 *   - REUSES an already-open pdf.js document via `pdfDoc` when the host has
 *     one (zero extra memory); otherwise opens its own document from `file`
 *     and destroys it on file change / unmount (worker terminated).
 *   - Generation-guarded: switching documents mid-render discards all
 *     in-flight work — nothing ever writes across documents.
 *
 * The thumbnails are keyed by SOURCE page number, so reordering the grid
 * (drag & drop) never invalidates them — each page keeps its own preview.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/* Duck-typed pdf.js proxies (same approach as PdfPageThumbRail — no
   pdfjs-dist type import needed; keeps the hook decoupled from the library). */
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

export type PdfPageThumbsOptions = {
  /** The PDF file — used only when no `pdfDoc` is provided (self-load). */
  file?: File | null;
  /** Already-open pdf.js document to reuse (preferred — zero extra memory). */
  pdfDoc?: unknown;
  /** Total pages (from the SAME document as pdfDoc/file). */
  numPages: number;
  /** Encoded thumbnail width in px (crisp at 4-column grid sizes). Default 200. */
  targetW?: number;
  /** Max cached thumbnails (JPEG ~200px each). Default 600. */
  cacheCap?: number;
};

const EVICT_BATCH = 100;

export function usePdfPageThumbs({ file, pdfDoc, numPages, targetW = 200, cacheCap = 600 }: PdfPageThumbsOptions) {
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
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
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

  // ─── Thumbnail cache + work queue (generation-guarded) ──────────────────────
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const thumbsRef = useRef<Record<number, string>>({});
  thumbsRef.current = thumbs;
  const orderRef = useRef<number[]>([]);
  const queueRef = useRef<number[]>([]);
  const queuedRef = useRef<Set<number>>(new Set());
  const pumpingRef = useRef(false);
  const genRef = useRef(0);
  const optsRef = useRef({ targetW, cacheCap });
  optsRef.current = { targetW, cacheCap };

  // Reset all cache/work state when the source document changes.
  useEffect(() => {
    genRef.current += 1;
    queueRef.current = [];
    queuedRef.current = new Set();
    orderRef.current = [];
    setThumbs({});
  }, [docIdentity]);

  const enqueue = useCallback((n: number) => {
    if (n < 1 || thumbsRef.current[n] || queuedRef.current.has(n)) return;
    queuedRef.current.add(n);
    queueRef.current.push(n);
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
          const scale = Math.min(1.5, Math.max(0.05, optsRef.current.targetW / Math.max(1, vp1.width)));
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
            if (orderRef.current.length > optsRef.current.cacheCap) {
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

  // ─── Lazy visibility: observe the grid cells the host registers ─────────────
  const cellsRef = useRef<Map<number, HTMLElement>>(new Map());
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!doc || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        let touched = false;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const n = Number((e.target as HTMLElement).dataset.thumbPage);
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
      { root: null, rootMargin: '400px 0px' } // viewport root — respects every ancestor scroller
    );
    cellsRef.current.forEach((el) => io.observe(el));
    observerRef.current = io;
    return () => {
      io.disconnect();
      if (observerRef.current === io) observerRef.current = null;
    };
  }, [doc, numPages, enqueue, pump]);

  /** Stable callback ref for a grid cell — attach to EVERY page cell. */
  const refFor = useCallback((n: number) => (el: HTMLElement | null) => {
    if (el) {
      el.dataset.thumbPage = String(n);
      cellsRef.current.set(n, el);
      if (observerRef.current) observerRef.current.observe(el);
    } else {
      cellsRef.current.delete(n);
    }
  }, []);

  return { thumbs, refFor };
}

export default usePdfPageThumbs;
