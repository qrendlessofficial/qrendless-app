'use client';

/**
 * PdfPagePreview — shared, memory-safe PDF page preview for tool left panes.
 * ─────────────────────────────────────────────────────────────────────────────
 * ONE consistent preview chrome for every PDF tool (same-to-same with the
 * overlay tools like PDF Sign / Annotate / Form Maker):
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ ‹ Prev  Page [1] of N  Next ›   Rendering…  │  ← nav bar (auto-hides
 *   ├──────────────────────────────────────────────┤    when the doc has 1 page)
 *   │                                             │
 *   │              rendered page canvas           │  ← fit-width, DPR-aware
 *   │                                             │
 *   ├──────────────────────────────────────────────┤
 *   │        595 × 842 pt · Page 1 of N           │  ← caption (optional)
 *   └──────────────────────────────────────────────┘
 *
 * Engineering guarantees (100/1000-page PDF safety):
 *   - The pdf.js document is loaded ONCE per file and kept open for page
 *     navigation — re-parsing a 1000-page file on every page change would be
 *     slow and memory-hungry. The doc is destroyed on file change/unmount.
 *   - In-flight page.render tasks are cancelled before starting a new one
 *     (fast page flipping never queues work or leaks canvases).
 *   - page.cleanup() after every render; loadingTask.destroy() when the doc
 *     is no longer needed (terminates the worker → frees worker memory).
 *   - No object URLs, no blob churn, no image caches — canvases only.
 *   - ResizeObserver refits on container width change (disconnect on unmount).
 *
 * ADD-ONLY for tool pages: nothing changes unless a tool renders this
 * component. Tools keep full control via props (controlled page number,
 * captions, grayscale filter, hidden nav, onRendered geometry callback).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from '@/components/shared/sprite-icons';
import PdfPageThumbRail from '@/components/shared/PdfPageThumbRail';

export interface PdfPageRenderInfo {
  pageNum: number;
  numPages: number;
  widthPt: number;
  heightPt: number;
  scale: number;
}

type PdfPagePreviewProps = {
  /** The PDF file to preview. null renders nothing (parent shows its own empty state). */
  file: File | null;
  /** Controlled page number (1-based). Omit for internal navigation state. */
  pageNum?: number;
  /** Change handler for the page number (with controlled pageNum). */
  onPageChange?: (n: number) => void;
  /** Show the ‹ Page x of y › nav bar. Auto-hidden for single-page docs. Default true. */
  nav?: boolean;
  /** Show the "595 × 842 pt" caption under the canvas. Default true. */
  caption?: boolean;
  /** Replace the default caption text (e.g. "Page 2 has 34 words"). null hides the caption. */
  captionText?: string | null;
  /** Render the page in grayscale (CSS filter on the canvas). Default false. */
  grayFilter?: boolean;
  /** Extra hint line under the caption (e.g. drag instructions). null hides it. */
  hint?: string | null;
  /** Called after each successful page render with page geometry in PDF points. */
  onRendered?: (info: PdfPageRenderInfo) => void;
  /** Upper cap for the internal render scale (DPR-aware fit-width). Default 2. */
  maxScale?: number;
  /** Accessible label for the canvas. */
  ariaLabel?: string;
  /** Hide the whole preview when true (lets parents collapse it cleanly). */
  className?: string;
  /**
   * Show the scrollable page-thumbnail rail beside the canvas (multi-page
   * docs only; hidden below sm; single-page docs never render it). Default true.
   */
  rail?: boolean;
};

export default function PdfPagePreview({
  file,
  pageNum: controlledPage,
  onPageChange,
  nav = true,
  caption = true,
  captionText,
  grayFilter = false,
  hint = null,
  onRendered,
  maxScale = 2,
  ariaLabel = 'PDF page preview',
  className,
  rail = true,
}: PdfPagePreviewProps) {
  const [internalPage, setInternalPage] = useState(1);
  const pageNum = controlledPage ?? internalPage;
  const [numPages, setNumPages] = useState(0);
  const [isRendering, setIsRendering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fitTick, setFitTick] = useState(0);
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const docRef = useRef<{
    task: { destroy: () => Promise<void> };
    pdf: { getPage: (n: number) => Promise<unknown> };
    numPages: number;
  } | null>(null);
  const docFileRef = useRef<File | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void; promise: Promise<unknown> } | null>(null);
  const onRenderedRef = useRef(onRendered);
  onRenderedRef.current = onRendered;

  const goToPage = useCallback(
    (n: number) => {
      const clamped = Math.max(1, Math.min(n, numPages || 1));
      if (controlledPage !== undefined) onPageChange?.(clamped);
      else setInternalPage(clamped);
    },
    [controlledPage, numPages, onPageChange]
  );

  // ─── Load the document once per file ────────────────────────────────────────
  useEffect(() => {
    if (!file) {
      // Reset when the file goes away
      docFileRef.current = null;
      setNumPages(0);
      setPageSize(null);
      setFailed(false);
      setInternalPage(1);
      return;
    }
    if (docFileRef.current === file) return; // same file object — doc already open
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
        // Destroy any previous doc before adopting the new one
        const prev = docRef.current;
        docRef.current = { task, pdf, numPages: pdf.numPages };
        docFileRef.current = file;
        setNumPages(pdf.numPages);
        setFailed(false);
        if (controlledPage === undefined) setInternalPage(1);
        if (prev) { try { await prev.task.destroy(); } catch { /* ignore */ } }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [file, controlledPage]);

  // ─── Destroy the document on unmount ────────────────────────────────────────
  useEffect(() => {
    return () => {
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      const d = docRef.current;
      docRef.current = null;
      if (d) { try { d.task.destroy(); } catch { /* ignore */ } }
    };
  }, []);

  // ─── Render the current page ────────────────────────────────────────────────
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || numPages <= 0) return;
    let cancelled = false;
    (async () => {
      // Cancel any in-flight render before starting a new one
      try { renderTaskRef.current?.cancel(); } catch { /* ignore */ }
      renderTaskRef.current = null;
      setIsRendering(true);
      try {
        const pdf = doc.pdf as {
          getPage: (n: number) => Promise<{
            cleanup: () => Promise<void>;
            getViewport: (o: { scale: number }) => { width: number; height: number };
            render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown; canvas?: HTMLCanvasElement }) => { promise: Promise<void>; cancel: () => void };
          }>;
        };
        if (cancelled) return;
        const pageToRender = Math.max(1, Math.min(pageNum, doc.numPages));
        const page = await pdf.getPage(pageToRender);
        if (cancelled) { try { await page.cleanup(); } catch { /* ignore */ } return; }
        const vp1 = page.getViewport({ scale: 1 });
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const box = pageBoxRef.current;
        const cssW = Math.max(220, Math.min((box?.clientWidth ?? 640) - 24, 900));
        const scale = Math.min(maxScale, Math.max(0.3, (cssW * dpr) / Math.max(1, vp1.width)));
        const vp = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        canvas.style.width = `${Math.round(vp.width / dpr)}px`;
        canvas.style.height = `${Math.round(vp.height / dpr)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) { try { await page.cleanup(); } catch { /* ignore */ } return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const renderTask = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        renderTaskRef.current = null;
        if (!cancelled) {
          setPageSize({ w: Math.round(vp1.width), h: Math.round(vp1.height) });
          onRenderedRef.current?.({
            pageNum: pageToRender,
            numPages: doc.numPages,
            widthPt: vp1.width,
            heightPt: vp1.height,
            scale,
          });
        }
        try { await page.cleanup(); } catch { /* ignore */ }
      } catch {
        // Cancelled renders land here too — only surface real failures.
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file, pageNum, numPages, fitTick, maxScale]);

  // ─── Refit on container resize ──────────────────────────────────────────────
  useEffect(() => {
    const box = pageBoxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let last = box.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (Math.abs(w - last) > 8) {
        last = w;
        setFitTick((t) => t + 1);
      }
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  if (!file) return null;

  const showNav = nav && numPages > 1;
  const navBtnCls =
    'inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  const captionToShow =
    captionText !== undefined && captionText !== null
      ? captionText
      : pageSize
        ? `${pageSize.w} × ${pageSize.h} pt${numPages > 1 ? ` · Page ${pageNum} of ${numPages}` : ''}`
        : null;

  return (
    <div className={'flex flex-col h-full w-full min-h-0 ' + (className ?? '')}>
      {showNav && (
        <div className="flex items-center justify-center gap-2 py-2 px-3 border-b border-white/15 bg-black/10 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => goToPage(pageNum - 1)}
            disabled={pageNum <= 1}
            className={navBtnCls}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
            Page
            <input
              type="number"
              min={1}
              max={numPages || 1}
              value={pageNum}
              onChange={(e) => goToPage(parseInt(e.target.value, 10) || 1)}
              className="w-14 h-7 rounded-md border border-white/30 bg-white/10 px-1.5 text-center text-xs text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-white/50"
              aria-label="Go to page number"
            />
            of {numPages || '—'}
          </span>
          <button
            type="button"
            onClick={() => goToPage(pageNum + 1)}
            disabled={numPages <= 0 || pageNum >= numPages}
            className={navBtnCls}
            aria-label="Next page"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
          {isRendering && (
            <span className="inline-flex items-center gap-1 text-[10px] text-white/80">
              <Loader2 className="h-3 w-3 animate-spin" /> Rendering…
            </span>
          )}
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-hidden flex">
        <div ref={pageBoxRef} className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-start justify-center">
          <div className="relative shrink-0 shadow-[0_10px_40px_rgba(0,0,0,0.25)] bg-white">
            <canvas
              ref={canvasRef}
              className="block bg-white"
              style={grayFilter ? { filter: 'grayscale(1)' } : undefined}
              aria-label={ariaLabel}
            />
          </div>
        </div>
        {/* Scrollable page-thumbnail rail (multi-page docs only — ADD-ONLY:
            single-page previews and phones render exactly as before). */}
        {rail && numPages > 1 && !failed ? (
          <PdfPageThumbRail
            pdfDoc={docRef.current?.pdf}
            numPages={numPages}
            pageNum={pageNum}
            onSelect={goToPage}
          />
        ) : null}
      </div>
      {(caption && captionToShow) || hint || failed ? (
        <div className="shrink-0 py-2 text-center">
          {failed ? (
            <p className="text-[11px] text-white/90">
              Preview unavailable for this PDF — the tool still works. Try the action button.
            </p>
          ) : (
            <>
              {caption && captionToShow ? (
                <p className="text-[11px] text-white/80">{captionToShow}</p>
              ) : null}
              {hint ? <p className="text-[11px] text-white/80 mt-0.5">{hint}</p> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
