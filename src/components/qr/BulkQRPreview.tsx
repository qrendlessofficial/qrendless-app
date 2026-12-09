'use client';

import { useRef, useCallback, useMemo, useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
// v30: Static import — Turbopack dynamic import fails with ChunkLoadError
async function getQRCode() { return QRCode as typeof import('qrcode'); }
import { useBulkStore } from '@/lib/bulk-store';
import { getTypeById } from '@/lib/qr-types';
import { downloadSizeToVisualFraction } from '@/lib/qr-visual-utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CheckCircle2, Info, Zap, Package, XCircle, X, Shield, Ruler, Maximize2, Eye, ChevronLeft, ChevronRight } from '@/components/shared/sprite-icons';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useScrollLock } from '@/lib/scroll';

// ─── Enterprise: Just-in-time preview image generation ────────────────────────

function usePreviewImages(rows: Array<{ id: string; encodedContent: string; status: string }>, maxImages: number = 50) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  // Track what encodedContent each image was generated from, so we can detect
  // when a row's content changed and invalidate the stale cached image.
  const contentVersionRef = useRef<Record<string, string>>({});
  const generatingRef = useRef<Set<string>>(new Set());
  const lastSettingsRef = useRef<string>('');

  const fg = useBulkStore((s) => s.foregroundColor);
  const bg = useBulkStore((s) => s.backgroundColor);
  const ecc = useBulkStore((s) => s.errorCorrectionLevel);
  const downloadSize = useBulkStore((s) => s.downloadSize);

  const rowsToPreview = rows.filter(r => r.encodedContent).slice(0, maxImages);
  // ✅ Quiet Zone Visual: Generate preview with margin=0 so quiet zone is NOT baked into image.
  // Instead, the quiet zone is shown as a CSS-based visual indicator (tinted area + dashed border)
  // so users can clearly see how much area the quiet zone occupies.
  const settingsKey = `${ecc}|${fg}|${bg}|${downloadSize}|0`;

  // Preview raster width — scales with downloadSize so the generated preview
  // image reflects the user's selected size. Previously capped at 128–512px,
  // which made L/2K/4K selections look identical. Now scales 256–1024px so
  // larger sizes produce visibly sharper preview rasters.
  const previewWidth = useMemo(() => {
    const min = 256, max = 4096;
    const normalized = Math.max(0, Math.min(1, (downloadSize - min) / (max - min)));
    const curved = Math.pow(normalized, 0.6);
    return Math.round(256 + curved * (1024 - 256));
  }, [downloadSize]);

  // Content key includes encodedContent so the effect re-fires when data changes.
  const contentKey = rowsToPreview.map(r => `${r.id}:${r.encodedContent.slice(0, 50)}`).join('|');

  useEffect(() => {
    let cancelled = false;
    const settingsChanged = lastSettingsRef.current !== '' && lastSettingsRef.current !== settingsKey;
    lastSettingsRef.current = settingsKey;

    // 🔴 FIX: Live Preview Bug — Clear generatingRef when a new effect fires.
    // The previous effect was cancelled (React cleanup), so any in-flight generation
    // is stale. Without this, the new effect sees rows as "already generating" and
    // skips them, causing the preview to never update when data changes rapidly.
    generatingRef.current.clear();

    // Build a quick lookup of current content per row
    const currentContent = new Map<string, string>();
    for (const row of rowsToPreview) {
      currentContent.set(row.id, row.encodedContent);
    }

    // Invalidate stale images: if a row's encodedContent changed since we last
    // generated its image, remove the old entry so it gets regenerated.
    const staleIds: string[] = [];
    for (const [rowId, prevContent] of Object.entries(contentVersionRef.current)) {
      const newContent = currentContent.get(rowId);
      if (newContent !== undefined && newContent !== prevContent) {
        staleIds.push(rowId);
      }
    }
    if (staleIds.length > 0 || settingsChanged) {
      setImageMap(prev => {
        const next = { ...prev };
        // Remove stale images for rows whose content changed
        for (const id of staleIds) {
          delete next[id];
        }
        // NOTE: When settings changed (colors, size, ECC), we do NOT wipe all
        // cached images. Instead, generateMissing() below regenerates every
        // row and overwrites each old image one at a time. This keeps old
        // images visible during regeneration — no "flash to placeholder".
        return next;
      });
      // Clean up content version tracking for stale rows
      for (const id of staleIds) {
        delete contentVersionRef.current[id];
      }
    }

    const generateMissing = async () => {
      const QRCode = await getQRCode();
      for (const row of rowsToPreview) {
        if (cancelled) break;
        // Skip if already generating this row (in THIS effect invocation)
        if (generatingRef.current.has(row.id)) continue;

        generatingRef.current.add(row.id);
        try {
          // ✅ margin: 0 — quiet zone shown via CSS instead of baked into image
          const dataUrl = await QRCode.toDataURL(row.encodedContent, {
            errorCorrectionLevel: ecc,
            width: previewWidth,
            margin: 0,
            color: { dark: fg, light: bg },
          });
          if (!cancelled) {
            // Track the content this image was generated from
            contentVersionRef.current[row.id] = row.encodedContent;
            setImageMap(prev => ({ ...prev, [row.id]: dataUrl }));
          }
        } catch {
          // Skip failed generations
        } finally {
          generatingRef.current.delete(row.id);
        }
      }
    };

    generateMissing();
    return () => { cancelled = true; };
  }, [contentKey, settingsKey, previewWidth]);

  useEffect(() => {
    const currentRowIds = new Set(rowsToPreview.map(r => r.id));
    const staleKeys = Object.keys(imageMap).filter(k => !currentRowIds.has(k));
    if (staleKeys.length > 0) {
      setImageMap(prev => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (currentRowIds.has(k)) next[k] = v;
        }
        return next;
      });
      // 🔴 FIX M1/M2: Clean up ALL tracking refs for deleted rows — imageMap entries,
      // contentVersionRef, AND generatingRef. Previously generatingRef retained deleted
      // row IDs forever within a session, and on many add/delete cycles imageMap could
      // grow unbounded if this effect didn't fire (e.g. when the deleted row was beyond
      // the 50-row preview cap). Now all three structures are cleaned together.
      for (const key of staleKeys) {
        delete contentVersionRef.current[key];
        generatingRef.current.delete(key);
      }
    }
  }, [contentKey]);

  const getImage = useCallback((rowId: string) => {
    return imageMap[rowId];
  }, [imageMap]);

  return { getImage, imageMap };
}

// ─── Quiet Zone Visual Wrapper ────────────────────────────────────────────────
// Shows the quiet zone as a visually distinct area around the QR code so users
// can clearly see how much space the quiet zone occupies. PREVIEW ONLY — this
// visual indicator is CSS-based and does NOT appear in downloaded QR codes.
// Downloads use the actual qrMargin baked into the image via the qrcode library.

function QuietZoneWrapper({
  children,
  qrMargin,
}: {
  children: React.ReactNode;
  qrMargin: number;
}) {
  // If margin is 0, no quiet zone to show — just render the QR directly
  if (qrMargin <= 0) return <>{children}</>;

  // Map qrMargin (0-5 modules) to a proportional padding percentage.
  // QR spec: quiet zone = 4 modules (standard). We scale proportionally.
  const paddingPercent = Math.min(15, qrMargin * 2.2 + 1);

  return (
    <div className="w-full aspect-square relative rounded-md sm:rounded-lg overflow-hidden">
      {/* Quiet zone background — light tint to show occupied area */}
      <div
        className="absolute inset-0 bg-slate-100 dark:bg-slate-800/40"
      />

      {/* QR content boundary — clean thin solid line */}
      <div
        className="absolute rounded-sm border border-slate-300/80 dark:border-slate-600/60 bg-white dark:bg-slate-900"
        style={{
          top: `${paddingPercent}%`,
          left: `${paddingPercent}%`,
          right: `${paddingPercent}%`,
          bottom: `${paddingPercent}%`,
        }}
      >
        {/* QR code content */}
        {children}
      </div>

      {/* Quiet zone label — bottom-right corner, compact on mobile */}
      <div className="absolute bottom-0.5 right-0.5 sm:bottom-1 sm:right-1 z-10">
        <div className="flex items-center gap-0.5 px-1 py-px sm:px-1.5 sm:py-0.5 rounded bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 shadow-sm">
          <Ruler className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-slate-400 dark:text-slate-500" />
          <span className="text-[6px] sm:text-[8px] font-bold text-slate-400 dark:text-slate-500 leading-none uppercase tracking-wide">
            QZ {qrMargin}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Single QR Carousel with horizontal scroll ───────────────────────────────
// Shows ONE QR at a time. Left/right arrows + dot indicators + horizontal scroll.

function SingleQRCarousel({
  validRows,
  getImage,
  onExpand,
  containerClassName = '',
  qrClassName = 'w-full h-full object-contain p-1',
  showNavigation = true,
  maxHeight = 'auto',
  downloadSize = 512,
  qrMargin = 4,
  fillParent = false,
}: {
  validRows: Array<{ id: string; encodedContent: string }>;
  getImage: (id: string) => string | undefined;
  onExpand: (idx: number) => void;
  containerClassName?: string;
  qrClassName?: string;
  showNavigation?: boolean;
  maxHeight?: string;
  downloadSize?: number;
  qrMargin?: number;
  /** When true, the carousel fills its square parent container without
   *  applying its own maxWidth/maxHeight to inner cards. Used when the
   *  parent already enforces a square (showcase mode). */
  fillParent?: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);

  const total = validRows.length;

  // ── Dynamic QR visual size based on downloadSize ──
  // Maps downloadSize (64-4096) to a visual max-width for the QR card.
  // S (256) → small, M (512) → medium, L (1024) → large, XL (2048) → extra large, 4K (4096) → max
  //
  // ── STRUCTURAL FIX (mirrors QRPreview.tsx / CustomizeQRPreview.tsx) ──
  // Previously the white card had `maxWidth: qrMaxWidthPx` but NO aspect-ratio,
  // so the inner `aspect-square` QuietZoneWrapper could grow taller than the
  // parent's available height — breaking the page structure on mobile showcase
  // (40vh area is shorter than it is wide, so a 320px-wide square overflowed
  // vertically).
  //
  // Fix: cap maxWidth with `min(92vw, heightMaxPx)` on mobile AND apply
  // `aspectRatio: '1'` + `maxHeight` to the white card itself. This keeps the
  // box a true square that never exceeds either viewport width or available
  // height, exactly like the single QR Generator.
  const heightMaxPx = useMemo(() => {
    if (!maxHeight || maxHeight === 'auto') return 9999;
    const parsed = parseInt(maxHeight, 10);
    return isNaN(parsed) || parsed <= 0 ? 9999 : parsed;
  }, [maxHeight]);

  // ── Mobile: dynamic maxWidth that scales with downloadSize ──
  // Mirrors QRPreview.tsx / CustomizeQRPreview.tsx: instead of using a fixed
  // heightMaxPx cap (which makes 2K/4K look identical to S/XL), we scale
  // proportionally so each size preset produces a visibly different box size.
  const mobileMaxWidthPx = useMemo(() => {
    if (!maxHeight || maxHeight === 'auto') return 9999;
    const fraction = downloadSizeToVisualFraction(downloadSize);
    const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
    const ratio = 0.25 + t * (0.92 - 0.25);
    const scaledPx = Math.round(heightMaxPx * ratio);
    const vwCap = typeof window !== 'undefined' ? window.innerWidth * 0.92 : 9999;
    return Math.min(scaledPx, vwCap);
  }, [downloadSize, maxHeight, heightMaxPx]);

  const qrMaxWidthPx = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);

    // When maxHeight is constrained (mobile showcase), use PROPORTIONAL scaling
    // so all sizes S→4K show clear visual progression within available space.
    // Fixed pixel ranges get clamped to the same value for XL/4K, destroying the effect.
    if (maxHeight && maxHeight !== 'auto') {
      const maxH = parseInt(maxHeight, 10);
      if (!isNaN(maxH) && maxH > 0) {
        // fraction ranges 0.10-0.95, map to 25%-92% of available height
        // Consistent with QRPreview.tsx / CustomizeQRPreview.tsx mobile range
        const normalizedFraction = (fraction - 0.10) / (0.95 - 0.10);
        const ratio = 0.25 + normalizedFraction * (0.92 - 0.25);
        return Math.max(50, Math.round(maxH * ratio));
      }
    }

    // Desktop: wider range for dramatic visual differences (100-380px)
    // so 2K/4K are visibly larger than S/M
    return Math.round(100 + fraction * (380 - 100));
  }, [downloadSize, maxHeight]);

  const goTo = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(total - 1, idx));
    setActiveIdx(clamped);
    if (scrollRef.current) {
      const child = scrollRef.current.children[clamped] as HTMLElement;
      if (child) {
        scrollRef.current.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
      }
    }
  }, [total]);

  const goPrev = useCallback(() => goTo(activeIdx - 1), [activeIdx, goTo]);
  const goNext = useCallback(() => goTo(activeIdx + 1), [activeIdx, goTo]);

  // Sync active index from scroll position
  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const container = scrollRef.current;
    const scrollLeft = container.scrollLeft;
    const childWidth = container.children[0]?.clientWidth || container.clientWidth;
    const newIdx = Math.round(scrollLeft / childWidth);
    if (newIdx !== activeIdx && newIdx >= 0 && newIdx < total) {
      setActiveIdx(newIdx);
    }
  }, [activeIdx, total]);

  // Swipe support
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    isDragging.current = true;
    startX.current = e.clientX;
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const diff = e.clientX - startX.current;
    if (Math.abs(diff) > 40) {
      if (diff < 0) goNext();
      else goPrev();
    }
  }, [goNext, goPrev]);

  if (total === 0) return null;

  // ── fillParent mode: carousel fills its square parent container ──
  // When the parent already enforces a square (showcase mode), we skip the
  // inner card's maxWidth/maxHeight and just let it fill the available width.
  // The parent's aspectRatio: '1' keeps everything square.
  if (fillParent) {

    return (
      <div className={`w-full h-full flex flex-col ${containerClassName}`}>
        {/* QR display — fills the square parent */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center w-full">
          {/* Left arrow */}
          {showNavigation && total > 1 && activeIdx > 0 && (
            <button
              onClick={goPrev}
              className="absolute left-0 z-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-10 w-10 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 active:scale-90 transition-all shadow-md"
              aria-label="Previous QR"
            >
              <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
            </button>
          )}

          {/* Scroll container */}
          <div
            className="w-full h-full overflow-hidden"
            ref={scrollRef}
            onScroll={handleScroll}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            style={{ touchAction: 'pan-y' }}
          >
            <div className="flex h-full" style={{ width: `${total * 100}%` }}>
              {validRows.map((row, idx) => {
                const src = getImage(row.id);
                return (
                  <div
                    key={row.id}
                    className="flex-shrink-0 flex items-center justify-center h-full"
                    style={{ width: `${100 / total}%` }}
                  >
                    <div
                      className="w-full h-full overflow-hidden cursor-pointer"
                      onClick={() => onExpand(idx)}
                      role="button"
                      tabIndex={0}
                      aria-label={`QR Code ${idx + 1} of ${total}. Click to expand.`}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onExpand(idx); } }}
                    >
                      <QuietZoneWrapper qrMargin={qrMargin}>
                        {src ? (
                          <Image src={src} alt={`QR Code ${idx + 1}`} width={512} height={512} loading="lazy" className={qrClassName} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <QrCode className="h-12 w-12 text-muted-foreground/20" />
                          </div>
                        )}
                      </QuietZoneWrapper>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right arrow */}
          {showNavigation && total > 1 && activeIdx < total - 1 && (
            <button
              onClick={goNext}
              className="absolute right-0 z-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-10 w-10 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 active:scale-90 transition-all shadow-md"
              aria-label="Next QR"
            >
              <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
            </button>
          )}
        </div>

        {/* Dot indicators + counter — compact at bottom */}
        {total > 1 && (
          <div className="flex items-center justify-center gap-1 sm:gap-2 py-0.5 sm:py-1 shrink-0">
            <div className="flex items-center gap-0.5 sm:gap-1">
              {validRows.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => goTo(idx)}
                  className={`h-1 sm:h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIdx
                      ? 'w-4 sm:w-5 bg-primary'
                      : 'w-1 sm:w-1.5 bg-muted-foreground/20 hover:bg-muted-foreground/40'
                  }`}
                  aria-label={`Go to QR ${idx + 1}`}
                />
              ))}
            </div>
            <span className="text-[8px] sm:text-[10px] text-muted-foreground/60 font-medium tabular-nums ml-0.5 sm:ml-1">
              {activeIdx + 1}/{total}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-1 sm:gap-2 ${containerClassName}`}>
      {/* Single QR display with arrows */}
      <div className="relative w-full flex items-center justify-center" style={{ maxHeight }}>
        {/* Left arrow */}
        {showNavigation && total > 1 && activeIdx > 0 && (
          <button
            onClick={goPrev}
            className="absolute left-0 z-10 h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 transition-all shadow-md"
            aria-label="Previous QR"
          >
            <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
          </button>
        )}

        {/* QR Image — single visible */}
        <div
          className="w-full overflow-hidden"
          ref={scrollRef}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          style={{ touchAction: 'pan-y' }}
        >
          <div className="flex" style={{ width: `${total * 100}%` }}>
            {validRows.map((row, idx) => {
              const src = getImage(row.id);
              return (
                <div
                  key={row.id}
                  className="flex-shrink-0 flex items-center justify-center"
                  style={{ width: `${100 / total}%` }}
                >
                  <div
                    className="w-full rounded-md sm:rounded-lg border border-slate-200/60 dark:border-slate-700/40 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 transition-all"
                    style={{
                      // ── Structural fix (mirrors QRPreview.tsx) ──
                      // aspectRatio: 1 keeps the card a true square. Combined
                      // with maxWidth capped by both viewport width AND available
                      // height (via min(92vw, heightMaxPx) on mobile), the card
                      // can NEVER overflow vertically and break the layout —
                      // even when the QR size is set to XL/2K/4K and the
                      // showcase area is shorter than wide (mobile 40vh).
                      aspectRatio: '1',
                      maxWidth: maxHeight && maxHeight !== 'auto'
                        ? `${mobileMaxWidthPx}px`
                        : `${qrMaxWidthPx}px`,
                      maxHeight: maxHeight && maxHeight !== 'auto' ? `${mobileMaxWidthPx}px` : undefined,
                      transition: 'max-width 200ms ease-out, max-height 200ms ease-out',
                    }}
                    onClick={() => onExpand(idx)}
                    role="button"
                    tabIndex={0}
                    aria-label={`QR Code ${idx + 1} of ${total}. Click to expand.`}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onExpand(idx); } }}
                  >
                    <QuietZoneWrapper qrMargin={qrMargin}>
                      {src ? (
                        <Image src={src} alt={`QR Code ${idx + 1}`} width={512} height={512} loading="lazy" className={qrClassName} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <QrCode className="h-12 w-12 text-muted-foreground/20" />
                        </div>
                      )}
                    </QuietZoneWrapper>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right arrow */}
        {showNavigation && total > 1 && activeIdx < total - 1 && (
          <button
            onClick={goNext}
            className="absolute right-0 z-10 h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-black/20 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/30 dark:hover:bg-white/20 transition-all shadow-md"
            aria-label="Next QR"
          >
            <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
          </button>
        )}
      </div>

      {/* Dot indicators + counter */}
      {total > 1 && (
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5 sm:gap-1">
            {validRows.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goTo(idx)}
                className={`h-1 sm:h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIdx
                    ? 'w-4 sm:w-5 bg-primary'
                    : 'w-1 sm:w-1.5 bg-muted-foreground/20 hover:bg-muted-foreground/40'
                }`}
                aria-label={`Go to QR ${idx + 1}`}
              />
            ))}
          </div>
          <span className="text-[8px] sm:text-[10px] text-muted-foreground/60 font-medium tabular-nums ml-0.5 sm:ml-1">
            {activeIdx + 1}/{total}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BulkQRPreview({ compact = false, showcase = false }: { compact?: boolean; showcase?: boolean }) {
  const {
    rows,
    isGenerating,
    selectedTypeId,
    errorCorrectionLevel,
    downloadSize,
    qrMargin,
  } = useBulkStore();

  const isMobile = useIsMobile();
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;
  const pulseRef = useRef<HTMLDivElement>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [showViewAll, setShowViewAll] = useState(false);

  // Lock scroll on inner container while any custom overlay is open
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();
  const isAnyOverlayOpen = showViewAll || expandedIdx !== null;
  useEffect(() => {
    if (isAnyOverlayOpen) lockScroll();
    return () => { if (isAnyOverlayOpen) unlockScroll(); };
  }, [isAnyOverlayOpen, lockScroll, unlockScroll]);

  // Close view-all modal on Escape
  useEffect(() => {
    if (!showViewAll) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowViewAll(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showViewAll]);

  const validRows = useMemo(() => rows.filter((r) => r.encodedContent), [rows]);
  const errorRows = useMemo(() => rows.filter((r) => r.status === 'error'), [rows]);

  const { getImage } = usePreviewImages(rows, 50);

  const hasGenerated = validRows.length > 0;
  const mmSize = Math.round((downloadSize / 300) * 25.4);

  const sizeLabel = useMemo(() => {
    if (downloadSize <= 256) return 'S';
    if (downloadSize <= 512) return 'M';
    if (downloadSize <= 1024) return 'L';
    if (downloadSize <= 1536) return 'XL';
    if (downloadSize <= 2048) return '2K';
    return '4K';
  }, [downloadSize]);

  const sizeDescription = useMemo(() => {
    if (downloadSize <= 256) return 'Small';
    if (downloadSize <= 512) return 'Medium';
    if (downloadSize <= 1024) return 'Large';
    if (downloadSize <= 1536) return 'Extra Large';
    if (downloadSize <= 2048) return 'Full HD';
    return 'Ultra HD';
  }, [downloadSize]);

  // ── Viewport width tracking for responsive 2K/4K scaling ──
  // HYDRATION FIX: start from the same constant on server + client first
  // render (styles derived from this were mismatching during hydration on
  // pages where the tool UI is server-rendered). The effect applies the real
  // width right after mount.
  const [viewportWidth, setViewportWidth] = useState(1920);
  useEffect(() => {
    let rafId: number | null = null;
    rafId = requestAnimationFrame(() => setViewportWidth(window.innerWidth));
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => setViewportWidth(window.innerWidth));
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // ── Responsive box scaling (MIRRORS QRPreview.tsx exactly) ──
  // Uses piecewise-linear anchors so S/M/L/XL/2K/4K each get a visibly
  // different box size. Mobile uses a wider percentage range (25%-88%)
  // for clear differentiation on narrow screens.
  const boxPercent = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);
    if (isMobile) {
      // Mobile: map 0.10–0.95 fraction to 25%–88% — same as QRPreview.tsx
      const mobileMin = 25;
      const mobileMax = 88;
      const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
      return mobileMin + t * (mobileMax - mobileMin);
    }
    return fraction * 100;
  }, [downloadSize, isMobile]);

  // Max-width cap that also scales with viewport for 2K/4K displays
  // (mirrors QRPreview.tsx sidebarMaxWidth exactly)
  const sidebarMaxWidth = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);
    let minPx = 100, maxPx = 380;
    if (viewportWidth >= 3840) { minPx = 180; maxPx = 640; }
    else if (viewportWidth >= 2560) { minPx = 130; maxPx = 520; }
    else if (viewportWidth >= 1920) { minPx = 110; maxPx = 440; }
    return Math.round(minPx + fraction * (maxPx - minPx));
  }, [downloadSize, viewportWidth]);

  // ── Mobile height constraint for showcase ──
  // On mobile, the showcase area is 40vh which is shorter than it is wide.
  // The white container + QR must fit within this height to avoid overflow.
  const showcaseContainerRef = useRef<HTMLDivElement>(null);
  const [showcaseHeightMax, setShowcaseHeightMax] = useState(() => {
    if (typeof window === 'undefined') return 9999;
    return Math.max(100, window.innerHeight * 0.42 - 100);
  });

  useEffect(() => {
    if (!showcase || !isMobile) return;

    const measure = () => {
      const el = showcaseContainerRef.current;
      if (!el) return;
      const { height } = el.getBoundingClientRect();
      if (height > 0) {
        setShowcaseHeightMax((prev) => {
          // Reserve ~8px for padding, leave 92% for the white container
          const newMax = Math.floor(height * 0.92);
          return Math.abs(newMax - prev) > 2 ? newMax : prev;
        });
      }
    };

    const timer1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        measure();
        const el = showcaseContainerRef.current;
        if (el) {
          const ro = new ResizeObserver(measure);
          ro.observe(el);
        }
      });
    });

    return () => cancelAnimationFrame(timer1);
  }, [showcase, isMobile]);

  // Mobile: dynamic maxWidth that scales with downloadSize (mirrors QRPreview.tsx)
  const mobileMaxWidthPx = useMemo(() => {
    if (!isMobile) return 9999;
    const fraction = downloadSizeToVisualFraction(downloadSize);
    const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
    const ratio = 0.25 + t * (0.92 - 0.25);
    const scaledPx = Math.round(showcaseHeightMax * ratio);
    const vwCap = typeof window !== 'undefined' ? window.innerWidth * 0.92 : 9999;
    return Math.min(scaledPx, vwCap);
  }, [downloadSize, isMobile, showcaseHeightMax]);

  // (showcaseEffectiveMaxWidth removed — now using boxPercent + sidebarMaxWidth
  //  approach matching QRPreview.tsx for identical frame scaling behavior)

  // Close expanded view on Escape
  const handleExpandedKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setExpandedIdx(null);
    }
  }, []);

  // ── Showcase Mode (Download step — premium hero, single QR with scroll) ──
  if (showcase) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-2 sm:py-5">
        {/* Decorative glow orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-16 -left-16 w-48 sm:w-72 h-48 sm:h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />
          <div className="absolute -bottom-12 -right-12 w-40 sm:w-64 h-40 sm:h-64 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[500px] h-[280px] sm:h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
        </div>

        {/* Status badges — top (mirrors QRPreview.tsx badge styling) */}
        <div className="relative z-10 flex items-center gap-1 sm:gap-2 mb-0.5 sm:mb-3 shrink-0">
          <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-2 py-0.5'} font-semibold tracking-wide`}>
            <Zap className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
            LIVE
          </Badge>
          <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-2 py-0.5'} font-semibold`}>
            <CheckCircle2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
            {validRows.length} OK
          </Badge>
          <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-2 py-0.5'}`}>
            <Ruler className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
            {sizeLabel}
          </Badge>
        </div>

        {/* Single QR Carousel — white container */}
        <div
          ref={showcaseContainerRef}
          className="relative z-10 flex items-center justify-center w-full flex-1 min-h-0 px-3 sm:px-8"
        >
          <div
            ref={pulseRef}
            className="relative rounded-lg sm:rounded-2xl bg-white/[0.97] dark:bg-slate-900/[0.97] shadow-2xl shadow-black/25 overflow-hidden border border-white/20 p-2 sm:p-5"
            style={{
              width: `${boxPercent}%`,
              // ── STRUCTURAL FIX (mirrors QRPreview.tsx) ──
              // aspectRatio: 1 keeps the container a true square. Without this,
              // the container becomes wider than tall on mobile (the showcase
              // area is 42vh which is shorter than it is wide), resulting in
              // rectangular QR display. Combined with maxWidth + maxHeight caps,
              // the box NEVER overflows vertically.
              aspectRatio: '1',
              maxWidth: isMobile
                ? `${mobileMaxWidthPx}px`
                : `${sidebarMaxWidth}px`,
              maxHeight: isMobile ? `${mobileMaxWidthPx}px` : undefined,
              transition: 'width 120ms ease-out, max-width 120ms ease-out, max-height 120ms ease-out',
            }}
          >
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground py-6 sm:py-10">
                <div className="h-8 w-8 sm:h-12 sm:w-12 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                <span className="text-[10px] sm:text-sm font-medium">Generating {validRows.length}/{rows.length}...</span>
              </div>
            ) : hasGenerated ? (
              <SingleQRCarousel
                key={validRows.map(r => r.id).join(',')}
                validRows={validRows}
                getImage={getImage}
                onExpand={setExpandedIdx}
                qrClassName="w-full h-full object-contain p-0.5 sm:p-1"
                downloadSize={downloadSize}
                qrMargin={qrMargin}
                fillParent
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground/40 py-6 sm:py-10">
                <Package className="h-8 w-8 sm:h-14 sm:w-14" />
                <span className="text-[10px] sm:text-sm text-center">Your QR codes will appear here</span>
              </div>
            )}
          </div>
        </div>

        {/* Expanded QR overlay */}
        {expandedIdx !== null && validRows[expandedIdx] && (
          <ExpandedQROverlay
            row={validRows[expandedIdx]}
            idx={expandedIdx}
            total={validRows.length}
            imageSrc={getImage(validRows[expandedIdx].id)}
            onClose={() => setExpandedIdx(null)}
            onKeyDown={handleExpandedKeyDown}
            qrMargin={qrMargin}
          />
        )}

        {/* Bottom info strip — mirrors QRPreview.tsx layout */}
        {hasGenerated && (
          <>
            {/* Mobile: compact info strip */}
            {isMobile && (
              <div className="relative z-10 flex flex-col items-center gap-1 w-full px-3 mt-1.5 shrink-0">
                {/* Size + dimensions */}
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-white/80 flex-wrap">
                  <span className="font-semibold uppercase tracking-wider">{sizeDescription}</span>
                  <span className="text-white/60">·</span>
                  <span className="tabular-nums">{downloadSize}px</span>
                  <span className="text-white/60">·</span>
                  <span className="tabular-nums">{mmSize}mm</span>
                </div>
                {/* Detail pills row */}
                <div className="flex items-center justify-center gap-1 text-[8px] text-white/70 flex-wrap">
                  <span className="flex items-center gap-0.5">
                    <span>{selectedType?.icon}</span>
                    <span>{selectedType?.name}</span>
                  </span>
                  <span className="text-white/25">|</span>
                  <span className="tabular-nums">{validRows.length}/{rows.length}</span>
                  <span className="text-white/25">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                </div>
                {/* Privacy */}
                <div className="flex items-center gap-0.5">
                  <Shield className="h-2 w-2 text-emerald-400/60" />
                  <span className="text-[7px] text-white/50">100% browser-based · Zero server processing</span>
                </div>
              </div>
            )}
            {/* Desktop: full info strip with progress bar */}
            {!isMobile && (
              <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3 shrink-0">
                {/* Size progress bar */}
                <div className="w-full max-w-[280px] sm:max-w-[300px]">
                  <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-white/80 uppercase tracking-wider flex items-center gap-0.5 sm:gap-1">
                      <Ruler className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      {sizeDescription}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-white/70 tabular-nums font-medium">
                      {downloadSize}px · {mmSize}mm
                    </span>
                  </div>
                  <div className="h-1 sm:h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40"
                      style={{ width: `${Math.max(5, ((downloadSize - 200) / (4000 - 200)) * 100)}%`, transition: 'width 120ms ease-out' }}
                    />
                  </div>
                </div>

                {/* Detail pills row */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 text-[10px] text-white/70 flex-wrap">
                  <span className="flex items-center gap-0.5">
                    <span>{selectedType?.icon}</span>
                    <span>{selectedType?.name}</span>
                  </span>
                  <span className="text-white/25">|</span>
                  <span className="tabular-nums">{validRows.length}/{rows.length}</span>
                  <span className="text-white/25">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                </div>

                {/* Privacy footer */}
                <div className="flex items-center gap-0.5 sm:gap-1">
                  <Shield className="h-2.5 w-2.5 text-emerald-400/60" />
                  <span className="text-[9px] text-white/50">100% browser-based · Zero server processing</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ── Compact Mode (Mobile bottom bar — single QR thumbnail) ──
  if (compact) {
    const firstImage = validRows[0] ? getImage(validRows[0].id) : null;
    return (
      <div className="flex items-center gap-3">
        <div
          ref={pulseRef}
          className="w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 rounded-lg border border-primary/20 dark:border-primary/30 flex items-center justify-center bg-white dark:bg-slate-900 overflow-hidden shadow-sm"
        >
          {isGenerating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          ) : hasGenerated && firstImage ? (
            <Image src={firstImage} alt="QR Code 1" width={68} height={68} loading="lazy" className="w-full h-full object-contain p-0.5" />
          ) : hasGenerated ? (
            <QrCode className="h-5 w-5 text-primary/60" />
          ) : (
            <QrCode className="h-5 w-5 text-muted-foreground/30" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          {hasGenerated ? (
            <>
              <div className="flex items-center gap-1.5 mb-1">
                <Badge className="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-0.5 text-[8px] sm:text-[9px] px-1.5 py-0 font-semibold">
                  <Zap className="h-2.5 w-2.5" />
                  LIVE
                </Badge>
                <Badge className="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-0.5 text-[8px] sm:text-[9px] px-1.5 py-0 font-semibold">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {validRows.length} OK
                </Badge>
                <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 border-slate-200 dark:border-slate-700/50 gap-0.5 text-[8px] sm:text-[9px] px-1.5 py-0 font-medium">
                  {sizeLabel}
                </Badge>
              </div>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate font-medium">
                {selectedType?.icon} {selectedType?.name} · ECC {errorCorrectionLevel}
              </p>
            </>
          ) : (
            <p className="text-[10px] sm:text-[11px] text-muted-foreground">
              {isGenerating ? 'Generating...' : 'Fill the form to see preview'}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── Full Mode (Desktop sidebar — single QR with horizontal scroll) ──
  const eccDescriptions: Record<string, string> = {
    L: '7%',
    M: '15%',
    Q: '25%',
    H: '30%',
  };

  return (
    <div className="space-y-3">
      {/* ── QR Code Display Card ── */}
      <Card className="border-border/40 overflow-hidden shadow-sm">
        <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-3">
          {/* Single QR Carousel Container */}
          <div
            ref={pulseRef}
            className="w-full rounded-xl border border-border/30 bg-white dark:bg-slate-900 overflow-hidden relative transition-all duration-500 shadow-sm"
          >
            {isGenerating ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground p-6">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-primary border-t-transparent" />
                <span className="text-xs font-medium">Generating {validRows.length}/{rows.length}...</span>
              </div>
            ) : hasGenerated ? (
              <div className="w-full p-3 sm:p-4">
                <SingleQRCarousel
                  key={validRows.slice(0, 50).map(r => r.id).join(',')}
                  validRows={validRows.slice(0, 50)}
                  getImage={getImage}
                  onExpand={setExpandedIdx}
                  qrClassName="w-full h-full object-contain p-1.5"
                  showNavigation={true}
                  downloadSize={downloadSize}
                  qrMargin={qrMargin}
                />
                {validRows.length > 50 && (
                  <div className="flex flex-col items-center gap-1 mt-3">
                    <button
                      onClick={() => setShowViewAll(true)}
                      className="text-[10px] sm:text-[11px] text-primary dark:text-foreground hover:text-primary dark:hover:text-foreground font-semibold hover:underline transition-colors"
                    >
                      View All {validRows.length} Codes
                    </button>
                  </div>
                )}
                {/* ✅ Fix: Show preview count so users don't think app is broken for rows 51+ */}
                {validRows.length > 50 && (
                  <p className="text-[10px] text-muted-foreground text-center mt-1">
                    Previewing first 50 of {validRows.length} rows
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground/40 p-6">
                <Package className="h-12 w-12" />
                <span className="text-xs text-center leading-relaxed">
                  {selectedType
                    ? `Fill in the data to generate your bulk ${selectedType.name} QR codes`
                    : 'Your QR codes will appear here'}
                </span>
              </div>
            )}
          </div>

          {/* Expanded QR overlay */}
          {expandedIdx !== null && validRows[expandedIdx] && (
            <ExpandedQROverlay
              row={validRows[expandedIdx]}
              idx={expandedIdx}
              total={validRows.length}
              imageSrc={getImage(validRows[expandedIdx].id)}
              onClose={() => setExpandedIdx(null)}
              onKeyDown={handleExpandedKeyDown}
              qrMargin={qrMargin}
            />
          )}

          {/* ── Status Bar ── */}
          {hasGenerated && (
            <div className="flex items-center gap-1.5 sm:gap-2 w-full flex-wrap">
              <Badge className="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-1 text-[10px] sm:text-[11px] animate-pulse font-semibold px-2 py-0.5">
                <Zap className="h-3 w-3" />
                LIVE
              </Badge>
              <Badge className="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-1 text-[10px] sm:text-[11px] font-semibold px-2 py-0.5">
                <CheckCircle2 className="h-3 w-3" />
                Scan OK
              </Badge>
              <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 border-slate-200 dark:border-slate-700/50 gap-1 text-[10px] sm:text-[11px] font-medium px-2 py-0.5">
                <Ruler className="h-3 w-3" />
                {sizeLabel} · {downloadSize}px
              </Badge>
              <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 border-slate-200 dark:border-slate-700/50 gap-1 text-[10px] sm:text-[11px] font-medium px-2 py-0.5">
                <Eye className="h-3 w-3" />
                {validRows.length}/{rows.length}
              </Badge>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground/40 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="text-xs max-w-48">
                    {validRows.length} QR code{validRows.length !== 1 ? 's' : ''} validated and ready to scan
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── QR Info Card ── */}
      {hasGenerated && (
        <Card className="border-border/40 shadow-sm">
          <CardContent className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium text-foreground truncate">
                {selectedType?.icon} {selectedType?.name}
              </span>
              <span className="text-muted-foreground">Total Codes</span>
              <span className="font-medium text-foreground">{validRows.length}</span>
              <span className="text-muted-foreground">Errors</span>
              <span className="font-medium text-foreground">
                {errorRows.length > 0 ? (
                  <span className="text-red-600 dark:text-red-400">{errorRows.length} failed</span>
                ) : (
                  <span className="text-primary dark:text-foreground">None</span>
                )}
              </span>
              <span className="text-muted-foreground">Error Correction</span>
              <span className="font-medium text-foreground">
                Level {errorCorrectionLevel} ({eccDescriptions[errorCorrectionLevel] ?? ''})
              </span>
              <span className="text-muted-foreground">Data Rows</span>
              <span className="font-medium text-foreground tabular-nums">{rows.length}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Error rows info ── */}
      {errorRows.length > 0 && (
        <Card className="border-red-200 dark:border-red-800/30 bg-red-50/50 dark:bg-red-950/10">
          <CardContent className="p-3 space-y-1">
            <div className="flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5 text-red-500" />
              <span className="text-xs font-medium text-red-700 dark:text-red-400">
                {errorRows.length} Error{errorRows.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="max-h-20 overflow-y-auto overscroll-y-contain space-y-0.5">
              {errorRows.map((row) => {
                const idx = rows.indexOf(row);
                return (
                  <p key={row.id} className="text-[10px] text-red-600 dark:text-red-300">
                    Row #{idx + 1}: {row.error || 'Unknown error'}
                  </p>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Quick Tips ── */}
      {!hasGenerated && !isGenerating && (
        <Card className="border-border/40 bg-muted/30">
          <CardContent className="p-3">
            <h3 className="text-xs font-semibold text-foreground mb-1.5">💡 Tips</h3>
            <ul className="space-y-1 text-[10px] text-muted-foreground leading-relaxed">
              <li>• Fill in data for each row to generate QR codes</li>
              <li>• Higher error correction = more scannable, but denser QR</li>
              <li>• Customize colors in the download panel</li>
              <li>• All data stays in your browser - nothing sent to servers</li>
            </ul>
          </CardContent>
        </Card>
      )}

      {/* ── View All Grid Modal ── */}
      <AnimatePresence>
        {showViewAll && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setShowViewAll(false)}
            role="dialog"
            aria-modal="true"
            aria-label="View all QR codes"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative bg-background rounded-xl border border-border/60 shadow-2xl p-4 max-w-3xl w-full max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Maximize2 className="h-4 w-4 text-primary" />
                  All QR Codes ({validRows.length})
                </h3>
                <button
                  onClick={() => setShowViewAll(false)}
                  className="h-8 w-8 rounded-full bg-muted/80 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Close view all"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-y-contain min-h-0">
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                  {validRows.map((row, idx) => (
                    <div
                      key={row.id}
                      className="aspect-square rounded-lg border border-slate-200/60 dark:border-slate-700/40 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 transition-all"
                      onClick={() => { setExpandedIdx(idx); setShowViewAll(false); }}
                      role="button"
                      tabIndex={0}
                      aria-label={`QR Code ${idx + 1}`}
                    >
                      {(() => {
                        const src = getImage(row.id);
                        return src ? (
                          <Image src={src} alt={`QR Code ${idx + 1}`} width={512} height={512} loading="lazy" className="w-full h-full object-contain p-1" />
                        ) : (
                          <QrCode className="w-full h-full text-muted-foreground/20 p-3" />
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-center mt-3 pt-2 border-t border-border/40">
                <p className="text-[10px] text-muted-foreground">
                  {selectedType?.icon} {selectedType?.name} · {validRows.length} codes · Click to expand
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

// ─── Expanded QR Overlay Component ──────────────────────────────────────────

function ExpandedQROverlay({
  row,
  idx,
  total,
  imageSrc,
  onClose,
  onKeyDown,
  qrMargin = 4,
}: {
  row: { id: string; encodedContent: string };
  idx: number;
  total: number;
  imageSrc: string | undefined;
  onClose: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  qrMargin?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
      onKeyDown={onKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label={`QR Code ${idx + 1} expanded view`}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.85, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="relative bg-background rounded-xl border border-border/60 shadow-2xl p-5 max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2.5 right-2.5 h-7 w-7 rounded-full bg-muted/80 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close expanded QR"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-col items-center gap-3">
          {imageSrc ? (
            <div className="w-full max-w-[280px] rounded-lg border border-border/30 bg-white dark:bg-slate-900 overflow-hidden">
              <QuietZoneWrapper qrMargin={qrMargin}>
                <Image
                  src={imageSrc}
                  alt={`QR Code ${idx + 1}: ${row.encodedContent?.slice(0, 50)}`}
                  width={512}
                  height={512}
                  className="w-full h-full object-contain"
                />
              </QuietZoneWrapper>
            </div>
          ) : (
            <div className="w-full max-w-[280px] aspect-square rounded-lg border border-border/30 bg-white dark:bg-slate-900 p-2 flex items-center justify-center">
              <QrCode className="h-16 w-16 text-muted-foreground/40" />
            </div>
          )}
          <div className="text-center w-full">
            <p className="text-xs font-semibold text-foreground">
              QR #{idx + 1} of {total}
            </p>
            {row.encodedContent && (
              <p className="text-[10px] text-muted-foreground truncate mt-0.5 max-w-[260px] mx-auto">
                {row.encodedContent}
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
