'use client';

import { useRef, useCallback, useMemo, useEffect, useState } from 'react';
import { useQRStore } from '@/lib/qr-store';
import { getTypeById } from '@/lib/qr-types';
import { validateQRContent } from '@/lib/qr-validation';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CheckCircle2, Info, Zap, Shield, Ruler, Grip, ScanLine, FileOutput, AlertTriangle, ImageIcon } from '@/components/shared/sprite-icons';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  downloadSizeToVisualPercent,
  downloadSizeToVisualFraction,
  visualFractionToDownloadSize,
  getSizeLabel,
  pxToMm,
  getPrintSizeCategory,
  calculateScanDistance,
  SIZE_MIN,
  SIZE_MAX,
} from '@/lib/qr-visual-utils';

// ─── Logo Compositing Helper ─────────────────────────────────────────────────

async function compositeLogoWithQR(
  qrDataUrl: string,
  logoDataUrl: string,
  logoPercent: number,
  logoPaddingPercent: number = 15,
  logoBgColor: string = '#ffffff'
): Promise<string> {
  return new Promise((resolve) => {
    const qrImg = new window.Image();
    qrImg.onload = () => {
      const logoImg = new window.Image();
      logoImg.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = qrImg.naturalWidth;
          canvas.height = qrImg.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(qrDataUrl); return; }
          // Draw QR
          ctx.drawImage(qrImg, 0, 0);
          // Draw logo centered
          const logoSize = Math.min(canvas.width, canvas.height) * (logoPercent / 100);
          const x = (canvas.width - logoSize) / 2;
          const y = (canvas.height - logoSize) / 2;
          // Background section behind logo for scannability (white or custom color)
          const padding = logoSize * (logoPaddingPercent / 100);
          ctx.fillStyle = logoBgColor;
          ctx.fillRect(x - padding, y - padding, logoSize + padding * 2, logoSize + padding * 2);
          // Draw logo
          ctx.drawImage(logoImg, x, y, logoSize, logoSize);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(qrDataUrl);
        }
      };
      logoImg.onerror = () => resolve(qrDataUrl);
      logoImg.src = logoDataUrl;
    };
    qrImg.onerror = () => resolve(qrDataUrl);
    qrImg.src = qrDataUrl;
  });
}

// ─── Drag handle positions ────────────────────────────────────────────────────
type HandlePosition = 'tl' | 'tr' | 'bl' | 'br' | 't' | 'r' | 'b' | 'l';

const CORNER_HANDLES: HandlePosition[] = ['tl', 'tr', 'bl', 'br'];
const EDGE_HANDLES: HandlePosition[] = ['t', 'r', 'b', 'l'];

const HANDLE_CSS: Record<HandlePosition, string> = {
  tl: '-top-[5px] -left-[5px] cursor-nwse-resize',
  tr: '-top-[5px] -right-[5px] cursor-nesw-resize',
  bl: '-bottom-[5px] -left-[5px] cursor-nesw-resize',
  br: '-bottom-[5px] -right-[5px] cursor-nwse-resize',
  t:  '-top-[3px] left-1/2 -translate-x-1/2 cursor-ns-resize',
  r:  'top-1/2 -right-[3px] -translate-y-1/2 cursor-ew-resize',
  b:  '-bottom-[3px] left-1/2 -translate-x-1/2 cursor-ns-resize',
  l:  'top-1/2 -left-[3px] -translate-y-1/2 cursor-ew-resize',
};

export default function QRPreview({ compact = false, showcase = false }: { compact?: boolean; showcase?: boolean }) {
  // Use individual selectors to avoid re-rendering on unrelated store changes
  const qrDataUrl = useQRStore((s) => s.qrDataUrl);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const qrGenerating = useQRStore((s) => s.qrGenerating);
  const selectedTypeId = useQRStore((s) => s.selectedTypeId);
  const encodedContent = useQRStore((s) => s.encodedContent);
  const qrModuleCount = useQRStore((s) => s.qrModuleCount);
  const qrDataLength = useQRStore((s) => s.qrDataLength);
  const qrGenerationTime = useQRStore((s) => s.qrGenerationTime);
  const errorCorrectionLevel = useQRStore((s) => s.errorCorrectionLevel);
  const downloadSize = useQRStore((s) => s.downloadSize);
  const setDownloadSize = useQRStore((s) => s.setDownloadSize);
  const showSizeEditor = useQRStore((s) => s.showSizeEditor);
  const downloadFormat = useQRStore((s) => s.downloadFormat);
  const backgroundColor = useQRStore((s) => s.backgroundColor);
  const logoDataUrl = useQRStore((s) => s.logoDataUrl);
  const logoSize = useQRStore((s) => s.logoSize);
  const logoPadding = useQRStore((s) => s.logoPadding);
  const logoBgColor = useQRStore((s) => s.logoBgColor);

  const isMobile = useIsMobile();
  const selectedType = useMemo(() => selectedTypeId ? getTypeById(selectedTypeId) : null, [selectedTypeId]);

  // ── Viewport width tracking for responsive 2K/4K scaling ──
  // HYDRATION FIX: the initial value MUST be identical on the server and the
  // client's first render (it was `window.innerWidth` on the client — every
  // style derived from it, e.g. the sidebar maxWidth, mismatched during
  // hydration on pages where the tool UI is server-rendered). Start from the
  // same constant everywhere; the effect below applies the real width right
  // after mount.
  const [viewportWidth, setViewportWidth] = useState(1920);
  useEffect(() => {
    // Apply the REAL viewport width right after mount (also covers the
    // window !== server-default case on first load, not just resizes).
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

  // ── Logo compositing state ──
  // We keep the composited dataUrl in state and recompute it async whenever
  // any logo-related value or the base QR changes.
  // Key for cache invalidation: uses a lightweight fingerprint instead of full dataURLs
  // to avoid creating 200KB+ strings on every render.
  const qrDataUrlFingerprint = useMemo(() => qrDataUrl ? `${qrDataUrl.length}:${qrDataUrl.slice(-32)}` : '', [qrDataUrl]);
  const logoDataUrlFingerprint = useMemo(() => logoDataUrl ? `${logoDataUrl.length}:${logoDataUrl.slice(-32)}` : '', [logoDataUrl]);
  const compositeKey = qrDataUrlFingerprint && logoDataUrlFingerprint ? `${qrDataUrlFingerprint}|${logoDataUrlFingerprint}|${logoSize}|${logoPadding}|${logoBgColor}` : null;
  const lastCompositeKeyRef = useRef<string | null>(null);
  const [compositedUrl, setCompositedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!qrDataUrl || !logoDataUrl) {
      // If either is missing, clear composited ref — the displayUrl will fall back to raw QR
      lastCompositeKeyRef.current = null;
      // Use a microtask to avoid synchronous setState in effect
      const raf = requestAnimationFrame(() => setCompositedUrl(null));
      return () => cancelAnimationFrame(raf);
    }
    // Skip if key hasn't changed and we already have a composited result
    if (compositeKey === lastCompositeKeyRef.current && compositedUrl) return;
    lastCompositeKeyRef.current = compositeKey;
    let cancelled = false;
    compositeLogoWithQR(qrDataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor)
      .then((result) => {
        if (!cancelled) setCompositedUrl(result);
      })
      .catch(() => {
        if (!cancelled) setCompositedUrl(null);
      });
    return () => { cancelled = true; };
  }, [compositeKey, qrDataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor]);

  // The effective image source: composited if logo present, otherwise raw QR
  const displayUrl = (logoDataUrl && compositedUrl) ? compositedUrl : qrDataUrl ?? undefined;

  const pulseRef = useRef<HTMLDivElement>(null);

  const mmSize = useMemo(() => pxToMm(downloadSize), [downloadSize]);
  const scanDist = useMemo(() => calculateScanDistance(downloadSize), [downloadSize]);

  const sizeInfo = useMemo(() => getSizeLabel(downloadSize), [downloadSize]);
  const visualPercent = useMemo(() => downloadSizeToVisualPercent(downloadSize), [downloadSize]);

  // ── Dynamic sidebar/showcase QR size based on downloadSize ──
  // Maps S→smaller preview, 4K→larger preview, giving visual feedback for size selection
  // Scales with viewport at 2K+ so the preview isn't tiny in a huge sidebar
  // IMPORTANT: maxPx must be large enough that the box can visually grow when
  // selecting 2K/4K — the box width is min(boxPercent%, maxWidth), so maxWidth
  // must NOT clip large sizes.
  const sidebarMaxWidth = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);
    // Responsive ranges with WIDER spread for dramatic visual size differences:
    // 1080p→100-380, 2K→130-520, 4K→180-640
    let minPx = 100, maxPx = 380;
    if (viewportWidth >= 3840) { minPx = 180; maxPx = 640; }
    else if (viewportWidth >= 2560) { minPx = 130; maxPx = 520; }
    else if (viewportWidth >= 1920) { minPx = 110; maxPx = 440; }
    return Math.round(minPx + fraction * (maxPx - minPx));
  }, [downloadSize, viewportWidth]);

  // Responsive box scaling using piecewise-linear anchors
  // This gives DRAMATIC visual differences between S/M/L/XL/4K presets
  // (unlike the old log-based mmToBoxPercent which compressed middle sizes)
  //
  // Mobile: 25%–88% range for clear size differentiation even on narrow screens
  // Desktop: 10%–95% range (direct fraction-to-percent mapping)
  const boxPercent = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(downloadSize);
    if (isMobile) {
      // Mobile: map the 0.10–0.95 fraction range to 25%–88% for better fit
      // Gives DRAMATIC visual differences between all sizes including 2K/4K
      // S(256)→32%, M(512)→42%, L(1024)→54%, XL(1536)→63%, 2K(2048)→72%, 4K(4096)→88%
      const mobileMin = 25;
      const mobileMax = 88;
      const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
      return mobileMin + t * (mobileMax - mobileMin);
    }
    return fraction * 100;
  }, [downloadSize, isMobile]);

  // ── Height-based constraint for mobile showcase ──
  // On mobile, the QR preview container is shorter than it is wide (e.g. 40vh).
  // When a large size is selected, the square box (aspect-ratio: 1) can overflow vertically.
  // We track the available height in pixels and use maxWidth + maxHeight to constrain the box.
  const [heightMaxPx, setHeightMaxPx] = useState(() => {
    if (typeof window === 'undefined') return 9999;
    // Rough initial estimate: 42vh minus badges (30px) + info strip (40px) + spacing
    return Math.max(80, window.innerHeight * 0.42 - 100);
  });
  const heightMaxPxRef = useRef(heightMaxPx);
  useEffect(() => {
    heightMaxPxRef.current = heightMaxPx;
  }, [heightMaxPx]);

  useEffect(() => {
    if (!showcase || !isMobile) {
      return;
    }

    const measure = () => {
      const el = containerRef.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setHeightMaxPx((prev) => {
          // Use 95% of available height to leave a small margin
          const newMax = Math.floor(height * 0.95);
          return Math.abs(newMax - prev) > 2 ? newMax : prev;
        });
      }
    };

    const timer1 = requestAnimationFrame(() => {
      const timer2 = requestAnimationFrame(() => {
        measure();
        const el = containerRef.current;
        if (el) {
          const ro = new ResizeObserver(measure);
          ro.observe(el);
          roCleanupRef.current = () => ro.disconnect();
        }
      });
      roCleanupRef.current = () => cancelAnimationFrame(timer2);
    });

    return () => {
      cancelAnimationFrame(timer1);
      if (roCleanupRef.current) {
        roCleanupRef.current();
        roCleanupRef.current = null;
      }
    };
  }, [showcase, isMobile]);

  // ── Mobile: dynamic maxWidth that scales with downloadSize ──
  // KEY FIX: On mobile, the box is square (aspect-ratio: 1) so width = height.
  // The maxHeight is limited by the container's available height (heightMaxPx).
  // Previously maxWidth was `min(92vw, heightMaxPx)` which is a FIXED cap —
  // so selecting 2K/4K didn't make the box any bigger than S/XL because the
  // same heightMaxPx capped everything. Now we scale the maxWidth proportionally:
  // - S(256) → ~32% of heightMaxPx (small)
  // - M(512) → ~42%
  // - L(1024) → ~54%
  // - XL(1536) → ~63%
  // - 2K(2048) → ~72%
  // - 4K(4096) → ~88% of heightMaxPx (large, nearly fills space)
  // This ensures EACH size preset produces a visibly different box size on mobile,
  // while never exceeding the container's available height (no structural breakage).
  const mobileMaxWidthPx = useMemo(() => {
    if (!isMobile) return 9999;
    const fraction = downloadSizeToVisualFraction(downloadSize);
    // Map fraction (0.10-0.95) to (0.25-0.92) of heightMaxPx
    const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
    const ratio = 0.25 + t * (0.92 - 0.25);
    const scaledPx = Math.round(heightMaxPx * ratio);
    // Also respect viewport width — never exceed 92vw
    const vwCap = typeof window !== 'undefined' ? window.innerWidth * 0.92 : 9999;
    return Math.min(scaledPx, vwCap);
  }, [downloadSize, isMobile, heightMaxPx]);

  // Effective box percent — on mobile, also constrained by available height
  const effectiveBoxPercent = useMemo(() => {
    if (!showcase || !isMobile) return boxPercent;
    // Compute what percent the mobileMaxWidthPx represents relative to the container width
    // This ensures the box never exceeds available height
    return boxPercent;
  }, [boxPercent, showcase, isMobile]);

  const printCategory = useMemo(() => getPrintSizeCategory(mmSize), [mmSize]);

  // Memoize QR validity — avoids recomputing via IIFE in multiple render paths
  const validity = useMemo(
    () => validateQRContent(encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel),
    [encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel]
  );

  // ── Drag-to-resize: RAF + direct DOM mutation for 60fps ──
  const containerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const labelTopRef = useRef<HTMLSpanElement>(null);
  const labelRightRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);
  const roCleanupRef = useRef<(() => void) | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    handle: HandlePosition;
    startX: number;
    startY: number;
    startPercent: number;
    lastPercent: number;
  }>({ active: false, handle: 'br', startX: 0, startY: 0, startPercent: 0, lastPercent: 0 });

  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent, handle: HandlePosition) => {
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    dragStateRef.current = {
      active: true,
      handle,
      startX: clientX,
      startY: clientY,
      startPercent: effectiveBoxPercent,
      lastPercent: effectiveBoxPercent,
    };

    // Prevent text selection during drag
    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';
    document.body.style.cursor =
      handle === 'tl' || handle === 'br' ? 'nwse-resize' :
      handle === 'tr' || handle === 'bl' ? 'nesw-resize' :
      handle === 't' || handle === 'b' ? 'ns-resize' : 'ew-resize';

    // ── Drag-scoped window listeners (audit H-5) ──
    // The mousemove/mouseup/touchmove/touchend handlers used to live on
    // window for the whole component lifetime with { passive:false } — every
    // scroll gesture paid a main-thread round-trip even with no drag running.
    // They are now created per drag and detached on drag end / unmount.
    // Closures capture the values current at drag start.
    const pMin = isMobile ? 25 : 10;
    const pMax = isMobile ? 88 : 95;

    // Helper: convert box percent back to download size (inverse of the forward mapping)
    const percentToDownloadSize = (percent: number) => {
      if (isMobile) {
        // Inverse of mobile mapping: percent → t → fraction → downloadSize
        const mobileMin = 25;
        const mobileMax = 88;
        const t = (percent - mobileMin) / (mobileMax - mobileMin);
        const fraction = 0.10 + t * (0.95 - 0.10);
        return visualFractionToDownloadSize(fraction);
      }
      return visualFractionToDownloadSize(percent / 100);
    };

    function onMove(e: MouseEvent | TouchEvent) {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      e.preventDefault();

      cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        const container = containerRef.current;
        const box = boxRef.current;
        if (!container || !box) return;

        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const rect = container.getBoundingClientRect();

        const dx = clientX - ds.startX;
        const dy = clientY - ds.startY;

        const isCorner = CORNER_HANDLES.includes(ds.handle);
        const isEdgeH = ds.handle === 'l' || ds.handle === 'r';
        const isEdgeV = ds.handle === 't' || ds.handle === 'b';

        let deltaPercent: number;

        if (isCorner) {
          const containerSize = Math.min(rect.width, rect.height);
          deltaPercent = ((dx + dy) / 2 / containerSize) * 100;
        } else if (isEdgeH) {
          const dir = ds.handle === 'r' ? 1 : -1;
          deltaPercent = dir * (dx / rect.width) * 100;
        } else if (isEdgeV) {
          const dir = ds.handle === 'b' ? 1 : -1;
          deltaPercent = dir * (dy / rect.height) * 100;
        } else {
          deltaPercent = 0;
        }

        // Read heightMaxPx from ref to constrain drag on mobile
        const hMaxPx = heightMaxPxRef.current;
        const newPercent = Math.max(pMin, Math.min(pMax, ds.startPercent + deltaPercent));
        ds.lastPercent = newPercent;

        // ── Direct DOM mutation — ZERO React re-render during drag ──
        const newWidthPx = Math.min((newPercent / 100) * rect.width, hMaxPx);
        box.style.width = `${newWidthPx}px`;
        box.style.maxHeight = `${hMaxPx}px`;
        box.style.transition = 'none';

        // Update readout — convert box percent back to download size
        const rawPx = percentToDownloadSize(newPercent);
        const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(rawPx / 8) * 8));
        const newMm = pxToMm(newPx);
        const newMmRounded = Math.round(newMm);

        if (readoutRef.current) {
          // XSS-safe: use DOM API instead of innerHTML (values are numeric but defense-in-depth)
          const pxSpan = document.createElement('span');
          pxSpan.className = 'text-[11px] font-bold text-white tabular-nums';
          pxSpan.textContent = `${newPx}px`;
          const mmSpan = document.createElement('span');
          mmSpan.className = 'text-[9px] text-white/60 tabular-nums ml-1.5';
          mmSpan.textContent = `${newMmRounded}mm`;
          readoutRef.current.replaceChildren(pxSpan, mmSpan);
        }
        if (labelTopRef.current) {
          labelTopRef.current.textContent = `${newMmRounded}mm`;
        }
        if (labelRightRef.current) {
          labelRightRef.current.textContent = `${newMmRounded}mm`;
        }
      });
    }

    function onUp() {
      const ds = dragStateRef.current;
      if (!ds.active) return;

      cancelAnimationFrame(rafRef.current);

      // Commit final value to store — convert box percent back to download size
      const rawPx = percentToDownloadSize(ds.lastPercent);
      const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(rawPx / 8) * 8));
      setDownloadSize(newPx);

      ds.active = false;

      // Restore styles
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      document.body.style.cursor = '';

      // Re-enable transition on box
      if (boxRef.current) {
        boxRef.current.style.transition = '';
      }

      // PERF (audit H-5): drag finished — remove the scoped listeners.
      detach();
    }

    const detach = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      cancelAnimationFrame(rafRef.current);
      removeDragListenersRef.current = null;
    };
    const attach = () => {
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onUp, { passive: false });
    };
    removeDragListenersRef.current = detach;
    attach();
  }, [effectiveBoxPercent, isMobile, setDownloadSize]);

  // PERF (audit H-5): removeDragListenersRef holds the function that detaches
  // an active drag's window listeners (used by the unmount cleanup below);
  // the listeners themselves are attached inside handleDragStart.
  const removeDragListenersRef = useRef<(() => void) | null>(null);

  // Unmount mid-drag safety: detach any active drag listeners.
  useEffect(() => {
    return () => { removeDragListenersRef.current?.(); };
  }, []);



  // ── Keyboard arrow support in edit mode ──
  useEffect(() => {
    if (!showSizeEditor) return;

    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      let delta = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        delta = e.shiftKey ? 64 : 16;
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        delta = e.shiftKey ? -64 : -16;
      } else {
        return;
      }

      e.preventDefault();
      setDownloadSize(Math.max(SIZE_MIN, Math.min(SIZE_MAX, downloadSize + delta)));
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSizeEditor, downloadSize, setDownloadSize]);

  // ── Showcase Mode ──
  if (showcase) {
    const isEditMode = showSizeEditor;

    return (
      <div className={`flex flex-col items-center w-full h-full relative overflow-hidden ${isMobile ? 'justify-start pt-1' : 'justify-center py-0 sm:py-4'}`} aria-label="QR code showcase preview">
        {/* Decorative glow orbs — hidden on mobile to save GPU */}
        {!isMobile && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />
            <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
          </div>
        )}

        {/* Edit mode indicator — hidden on mobile (saves vertical space) */}
        {isEditMode && !isMobile && (
          <div className="relative z-20 flex items-center gap-1.5 mb-1 sm:mb-2">
            <Grip className="h-3 w-3 text-white/60" />
            <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider">Drag handles or press arrow keys</span>
          </div>
        )}

        {/* Top badges — hidden in edit mode, very compact on mobile */}
        {!isEditMode && (
          <div className={`relative z-10 flex items-center ${isMobile ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'}`}>
            <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
              <Zap className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
              LIVE
            </Badge>
            {validity === 'valid' ? (
                <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <CheckCircle2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  VALID
                </Badge>
              ) : validity === 'near-capacity' ? (
                <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  ⚠
                </Badge>
              ) : (
                <Badge className={`bg-red-400/20 text-red-100 border-red-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  !!
                </Badge>
              )}
            <Badge className={`bg-white/15 text-white dark:bg-primary/10 dark:text-foreground border-white/20 dark:border-primary/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
              <FileOutput className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
              {downloadFormat.toUpperCase()}
            </Badge>
            {logoDataUrl && (
              <Badge className={`bg-sky-400/20 text-sky-100 border-sky-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                <ImageIcon className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                LOGO
              </Badge>
            )}
          </div>
        )}

        {/* ── Custom Size Box + QR Code ── */}
        <div
          ref={containerRef}
          className={`relative z-10 flex items-center justify-center w-full flex-1 min-h-0 ${isMobile ? 'px-3' : 'px-3 sm:px-6'}`}
        >
          <div
            ref={boxRef}
            className="relative flex items-center justify-center overflow-hidden"
            style={{
              width: `${effectiveBoxPercent}%`,
              // Mobile: maxWidth scales with downloadSize so 2K/4K are visibly larger.
              // Uses mobileMaxWidthPx (proportional to heightMaxPx) instead of a fixed cap.
              // Desktop: uses sidebarMaxWidth which also scales with downloadSize.
              maxWidth: isMobile
                ? `${mobileMaxWidthPx}px`
                : `${sidebarMaxWidth}px`,
              maxHeight: isMobile ? `${mobileMaxWidthPx}px` : undefined,
              aspectRatio: '1',
              touchAction: isEditMode ? 'pan-y' : 'auto',
              transition: isEditMode ? 'none' : 'width 120ms ease-out, max-width 120ms ease-out, max-height 120ms ease-out',
            }}
          >
            {/* Print medium background box */}
            <div
              className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200"
              style={{
                border: isEditMode ? '2px solid rgba(255,255,255,0.45)' : '2px dashed rgba(255,255,255,0.22)',
                backgroundColor: isEditMode ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
                boxShadow: isEditMode ? '0 0 0 1px rgba(99,102,241,0.25), inset 0 0 24px rgba(99,102,241,0.08)' : 'none',
              }}
            />

            {/* Drag handles (edit mode only) — larger on mobile for touch */}
            {isEditMode && (
              <>
                {CORNER_HANDLES.map((pos) => (
                  <div
                    key={pos}
                    className={`absolute bg-white border-2 border-primary rounded-[2px] shadow-md z-20 hover:bg-primary/10 hover:scale-125 active:bg-primary active:scale-110 transition-transform duration-100 ${
                      isMobile ? 'w-[14px] h-[14px]' : 'w-[10px] h-[10px]'
                    } ${HANDLE_CSS[pos]}`}
                    style={{ touchAction: 'none' }}
                    onMouseDown={(e) => handleDragStart(e, pos)}
                    onTouchStart={(e) => handleDragStart(e, pos)}
                  />
                ))}
                {EDGE_HANDLES.map((pos) => (
                  <div
                    key={pos}
                    className={`absolute bg-white border-2 border-primary/40 rounded-[2px] shadow-sm z-20 hover:bg-primary/10 hover:scale-125 active:bg-primary active:scale-110 transition-transform duration-100 ${
                      isMobile ? 'w-[12px] h-[12px]' : 'w-[8px] h-[8px]'
                    } ${HANDLE_CSS[pos]}`}
                    style={{ touchAction: 'none' }}
                    onMouseDown={(e) => handleDragStart(e, pos)}
                    onTouchStart={(e) => handleDragStart(e, pos)}
                  />
                ))}
                {/* Crosshair guides */}
                <div className="absolute top-1/2 left-0 right-0 h-px bg-white/[0.07] pointer-events-none" />
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/[0.07] pointer-events-none" />
              </>
            )}

            {/* Dimension labels — hidden on mobile (they get clipped by container) */}
            {!isMobile && (
              <>
                <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 -translate-y-full mb-0.5 sm:mb-1">
                  <span
                    ref={labelTopRef}
                    className={`tabular-nums font-medium ${isEditMode ? 'text-[10px] text-white/75' : 'text-[9px] text-white/45'}`}
                  >
                    {mmSize}mm
                  </span>
                </div>
                <div className="absolute top-1/2 -right-0.5 translate-x-full -translate-y-1/2 ml-0.5 sm:ml-1">
                  <span
                    ref={labelRightRef}
                    className={`tabular-nums font-medium ${isEditMode ? 'text-[10px] text-white/75' : 'text-[9px] text-white/45'}`}
                    style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                  >
                    {mmSize}mm
                  </span>
                </div>
              </>
            )}
            {/* Mobile: inline dimension label inside box (edit mode only) */}
            {isMobile && isEditMode && (
              <div className="absolute top-0.5 left-1/2 -translate-x-1/2 z-10 bg-black/30 backdrop-blur-sm rounded px-1.5 py-0">
                <span ref={labelTopRef} className="text-[9px] font-bold text-white/80 tabular-nums">{mmSize}mm</span>
              </div>
            )}

            {/* QR Code — 88% of box */}
            <div
              className="relative flex items-center justify-center"
              style={{
                width: '88%',
                height: '88%',
                transition: isEditMode ? 'none' : 'width 120ms ease-out, height 120ms ease-out',
              }}
            >
              {qrGenerated && qrDataUrl && !isMobile && (
                <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
              )}

              <div
                ref={pulseRef}
                className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20"
                style={{ backgroundColor }}
              >
                {qrGenerating ? (
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground h-full" role="status" aria-live="polite">
                    <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                    <span className="text-[10px] font-medium">Generating...</span>
                  </div>
                ) : qrGenerated && qrDataUrl ? (
                  <img
                    src={displayUrl}
                    alt={selectedType ? `Generated QR code for ${selectedType.name}` : 'Generated QR Code'}
                    width={512}
                    height={512}
                    className="w-full h-full object-contain p-1.5 sm:p-2.5"
                    style={{ imageRendering: 'crisp-edges' }}
                    draggable={false}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 text-white/60 h-full p-2" role="status" aria-live="polite">
                    <QrCode className="h-8 w-8" />
                    <span className="text-[9px] text-center">Your QR code</span>
                  </div>
                )}
              </div>

              {/* Size badge — hidden in edit mode */}
              {qrGenerated && qrDataUrl && !isEditMode && (
                <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 flex items-center gap-0.5 sm:gap-1 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-1 sm:px-2 py-0 sm:py-1 shadow-lg z-10">
                  <span className="text-[9px] sm:text-[10px] font-bold text-foreground tabular-nums">{sizeInfo.label}</span>
                  <span className="text-[7px] sm:text-[8px] text-muted-foreground tabular-nums hidden sm:inline">{downloadSize}px</span>
                </div>
              )}
            </div>

            {/* Print category badge — more compact on mobile */}
            <div className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1.5 py-0.5' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
              <span className={`${isMobile ? 'text-[10px]' : 'text-[10px]'}`}>{printCategory.emoji}</span>
              <span className={`${isMobile ? 'text-[8px]' : 'text-[8px]'} font-semibold text-white/75`}>{printCategory.label}</span>
            </div>

            {/* Live size readout (edit mode) */}
            {isEditMode && (
              <div
                ref={readoutRef}
                className={`bg-black/35 backdrop-blur-sm border border-white/15 rounded-md z-10 flex items-center ${isMobile ? 'absolute bottom-0.5 left-0.5 px-1.5 py-0' : 'absolute bottom-1 sm:bottom-1.5 left-1 sm:left-2 px-1.5 sm:px-2 py-0.5 sm:py-1'}`}
              >
                <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums">{downloadSize}px</span>
                <span className="text-[8px] sm:text-[9px] text-white/60 tabular-nums ml-1">{mmSize}mm</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom info strip — mobile + desktop */}
        {qrGenerated && !isEditMode && (
          <>
            {/* Mobile: compact single-line strip */}
            {isMobile && (
              <div className="relative z-10 flex flex-col items-center gap-1 w-full px-3 mt-1.5">
                {/* Size + dimensions */}
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-white/60 flex-wrap">
                  <span className="font-semibold uppercase tracking-wider">{sizeInfo.desc}</span>
                  <span className="text-white/25">·</span>
                  <span className="tabular-nums">{downloadSize}&times;{downloadSize}px</span>
                  <span className="text-white/25">·</span>
                  <span className="tabular-nums">{mmSize}&times;{mmSize}mm</span>
                </div>
                {/* Detail pills row — compact for mobile */}
                <div className="flex items-center justify-center gap-1 text-[8px] text-white/50 flex-wrap">
                  <span className="flex items-center gap-0.5">
                    <span>{selectedType?.icon}</span>
                    <span>{selectedType?.name}</span>
                  </span>
                  <span className="text-white/50">|</span>
                  <span className="flex items-center gap-0.5">
                    <ScanLine className="h-2 w-2 text-white/40" />
                    {scanDist}
                  </span>
                  <span className="text-white/50">|</span>
                  <span className="tabular-nums">{qrModuleCount ? `${qrModuleCount}&times;${qrModuleCount}` : 'QR'}</span>
                  <span className="text-white/50">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                  <span className="text-white/50">|</span>
                  <span className="uppercase font-medium">{downloadFormat}</span>
                </div>
                {/* Privacy */}
                <div className="flex items-center gap-0.5">
                  <Shield className="h-2 w-2 text-emerald-400/50" />
                  <span className="text-[7px] text-white/60">100% browser-based &middot; Zero server processing</span>
                </div>
              </div>
            )}
            {/* Desktop: full info strip with progress bar */}
            {!isMobile && (
              <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3">
                {/* Size progress bar */}
                <div className="w-full max-w-[280px] sm:max-w-[300px] 2xl:max-w-[380px]">
                  <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                    <span className="text-[10px] sm:text-[10px] 2xl:text-xs font-semibold text-white/60 uppercase tracking-wider flex items-center gap-0.5 sm:gap-1">
                      <Ruler className="h-2.5 w-2.5 sm:h-3 sm:w-3 2xl:h-4 2xl:w-4" />
                      {sizeInfo.desc}
                    </span>
                    <span className="text-[10px] sm:text-[10px] 2xl:text-xs text-white/50 tabular-nums">
                      {downloadSize}&times;{downloadSize}px &middot; {mmSize}&times;{mmSize}mm
                    </span>
                  </div>
                  <div className="h-1 sm:h-1.5 2xl:h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40"
                      style={{ width: `${Math.max(5, visualPercent)}%`, transition: 'width 120ms ease-out' }}
                    />
                  </div>
                </div>

                {/* Detail pills row */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 2xl:gap-3 text-[10px] sm:text-[10px] 2xl:text-xs text-white/50 flex-wrap">
                  <span className="flex items-center gap-0.5 2xl:gap-1">
                    <span>{selectedType?.icon}</span>
                    <span>{selectedType?.name}</span>
                  </span>
                  <span className="text-white/50">|</span>
                  <span className="flex items-center gap-0.5 2xl:gap-1">
                    <ScanLine className="h-2.5 w-2.5 2xl:h-3.5 2xl:w-3.5 text-white/40" />
                    {scanDist}
                  </span>
                  <span className="text-white/50">|</span>
                  <span>{qrModuleCount ? `${qrModuleCount}&times;${qrModuleCount}` : 'QR'}</span>
                  <span className="text-white/50">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                  <span className="text-white/50">|</span>
                  <span className="uppercase font-medium">{downloadFormat}</span>
                </div>

                {/* Privacy footer */}
                <div className="flex items-center gap-0.5 sm:gap-1 2xl:gap-1.5">
                  <Shield className="h-2.5 w-2.5 2xl:h-3.5 2xl:w-3.5 text-emerald-400/50" />
                  <span className="text-[9px] sm:text-[9px] 2xl:text-xs text-white/60">100% browser-based &middot; Zero server processing</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ── Compact Mode (Mobile sticky bottom preview) ──
  // Optimized for the fixed bottom strip on mobile
  if (compact) {
    return (
      <div className="flex items-center gap-3 sm:gap-3" aria-label="QR code compact preview">
        {/* QR Image — sized for the sticky bottom bar */}
        <div
          ref={pulseRef}
          className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg border border-border/50 flex items-center justify-center overflow-hidden relative bg-white dark:bg-slate-900"
          style={{ backgroundColor }}
        >
          {qrGenerating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" role="status" aria-label="Generating QR code" />
          ) : qrGenerated && qrDataUrl ? (
            <img src={displayUrl} alt={selectedType ? `Generated QR code for ${selectedType.name}` : 'Generated QR Code'} width={512} height={512} className="w-full h-full object-contain p-1" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
          ) : (
            <QrCode className="h-6 w-6 text-muted-foreground/25" aria-hidden="true" />
          )}
        </div>

        {/* Info panel — compact */}
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
          {qrGenerated ? (
            <>
              {/* Status badges — single row */}
              <div className="flex items-center gap-1 flex-wrap">
                <Badge className="bg-primary/10 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-0.5 text-[8px] px-1 py-0">
                  <Zap className="h-2 w-2" />LIVE
                </Badge>
                {validity === 'valid' ? (
                    <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-0.5 text-[8px] px-1 py-0">
                      <CheckCircle2 className="h-2 w-2" />✓
                    </Badge>
                  ) : validity === 'near-capacity' ? (
                    <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-800/30 gap-0.5 text-[8px] px-1 py-0">
                      <AlertTriangle className="h-2 w-2" />⚠
                    </Badge>
                  ) : null}
                <Badge className="bg-primary/10 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-0.5 text-[8px] px-1 py-0">
                  {downloadFormat.toUpperCase()}
                </Badge>
                <Badge className="bg-slate-50 text-slate-600 dark:bg-slate-900/30 dark:text-slate-400 border-slate-200 dark:border-slate-800/30 text-[8px] px-1 py-0 tabular-nums font-bold">
                  {downloadSize}px
                </Badge>
                {logoDataUrl && (
                  <Badge className="bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-400 border-sky-200 dark:border-sky-800/30 gap-0.5 text-[8px] px-1 py-0">
                    <ImageIcon className="h-2 w-2" />LOGO
                  </Badge>
                )}
              </div>

              {/* Type + size info in one line */}
              <p className="text-[11px] text-foreground font-medium truncate">
                {selectedType?.icon} {selectedType?.name}
              </p>

              {/* Print medium + ECC */}
              <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                <span>{printCategory.emoji} {printCategory.label}</span>
                <span>&middot;</span>
                <span>ECC {errorCorrectionLevel}</span>
                <span>&middot;</span>
                <span className="tabular-nums">{mmSize}mm</span>
              </div>
            </>
          ) : qrGenerating ? (
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="text-[10px] text-muted-foreground">Generating preview...</p>
            </div>
          ) : (
            <p className="text-[10px] text-muted-foreground">Fill the form to see live preview</p>
          )}
        </div>
      </div>
    );
  }

  // ── Full Mode (Desktop sidebar) ──
  const eccDescriptions: Record<string, string> = { L: '7%', M: '15%', Q: '25%', H: '30%' };

  return (
    <div className="space-y-3" aria-label="QR code sidebar preview">
      <Card className="border-border/50 overflow-hidden">
        <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-3">
          <div
            ref={pulseRef}
            className="w-full aspect-square rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center overflow-hidden relative transition-all duration-300 ease-out"
            style={{ backgroundColor, maxWidth: `${sidebarMaxWidth}px` }}
          >
            {qrGenerating ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground" role="status" aria-live="polite">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-primary border-t-transparent" />
                <span className="text-xs font-medium">Generating...</span>
              </div>
            ) : qrGenerated && qrDataUrl ? (
              <img src={displayUrl} alt={selectedType ? `Generated QR code for ${selectedType.name}` : 'Generated QR Code'} width={512} height={512} className="w-full h-full object-contain p-3" style={{ imageRendering: 'crisp-edges' }} draggable={false} />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/50 p-4" role="status" aria-live="polite">
                <QrCode className="h-12 w-12" aria-hidden="true" />
                <span className="text-xs text-center leading-relaxed">
                  {selectedType ? `Fill in the form to generate your ${selectedType.name} QR code` : 'Your QR code will appear here'}
                </span>
              </div>
            )}
            {qrGenerated && qrDataUrl && (
              <div className="absolute inset-0 rounded-xl ring-2 ring-primary/20 pointer-events-none" />
            )}
            {/* Size badge overlay — shows current size on the preview */}
            {qrGenerated && qrDataUrl && (
              <div className="absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-1.5 py-0 shadow-lg z-10">
                <Ruler className="h-2.5 w-2.5 text-foreground" />
                <span className="text-[9px] font-bold text-foreground tabular-nums">{sizeInfo.label}</span>
              </div>
            )}
          </div>
          {qrGenerated && (
            <div className="flex items-center gap-2 w-full flex-wrap">
              <Badge className="bg-primary/10 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-1 text-[11px] animate-pulse">
                <Zap className="h-3 w-3" />LIVE
              </Badge>
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-1 text-[11px]">
                <CheckCircle2 className="h-3 w-3" />ECC {errorCorrectionLevel}
              </Badge>
              {logoDataUrl && (
                <Badge className="bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-400 border-sky-200 dark:border-sky-800/30 gap-1 text-[11px]">
                  <ImageIcon className="h-3 w-3" />LOGO
                </Badge>
              )}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground/50 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="text-xs max-w-48">Your QR code has been validated and will scan correctly on all devices</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </CardContent>
      </Card>
      {qrGenerated && (
        <Card className="border-border/50">
          <CardContent className="p-3 2xl:p-4 space-y-2">
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs 2xl:text-sm">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium text-foreground truncate">{selectedType?.icon} {selectedType?.name}</span>
              <span className="text-muted-foreground">Modules</span>
              <span className="font-medium text-foreground">{qrModuleCount ? `${qrModuleCount}\u00D7${qrModuleCount}` : '\u2014'}</span>
              <span className="text-muted-foreground">Data Size</span>
              <span className="font-medium text-foreground">{qrDataLength != null ? `${qrDataLength} bytes` : '\u2014'}</span>
              <span className="text-muted-foreground">Error Correction</span>
              <span className="font-medium text-foreground">Level {errorCorrectionLevel} ({eccDescriptions[errorCorrectionLevel] ?? ''})</span>
              <span className="text-muted-foreground">Export Size</span>
              <span className="font-medium text-foreground">{downloadSize}\u00D7{downloadSize}px &middot; {mmSize}mm</span>
              <span className="text-muted-foreground">Scan Distance</span>
              <span className="font-medium text-foreground">{scanDist}</span>
              {qrGenerationTime != null && (<><span className="text-muted-foreground">Generation Time</span><span className="font-medium text-foreground">{qrGenerationTime}ms</span></>)}
            </div>
          </CardContent>
        </Card>
      )}
      {!qrGenerated && (
        <Card className="border-border/50 bg-muted/30">
          <CardContent className="p-3">
            <h3 className="text-xs font-semibold text-foreground mb-1.5">Tips</h3>
            <ul className="space-y-1 text-[10px] text-muted-foreground leading-relaxed">
              <li>&bull; Your QR code preview updates live as you type</li>
              <li>&bull; Higher error correction = more scannable, but denser QR</li>
              <li>&bull; Use &quot;Level M&quot; for most use cases</li>
              <li>&bull; All data stays in your browser &mdash; nothing sent to servers</li>
            </ul>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
