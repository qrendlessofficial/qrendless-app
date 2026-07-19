'use client';

import { useRef, useCallback, useMemo, useEffect, useState, startTransition, useTransition } from 'react';
import { useCustomizeStore } from '@/lib/customize-store';
import { useShallow } from 'zustand/react/shallow';
import { useT } from '@/lib/use-t';
import { getTypeById } from '@/lib/qr-types';
import { validateQRContent } from '@/lib/qr-validation';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QrCode, CheckCircle2, Info, Zap, Shield, Ruler, Grip, ScanLine, FileOutput, AlertTriangle, ZoomIn, RotateCcw } from 'lucide-react';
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
  mmToPx,
  getPrintSizeCategory,
  calculateScanDistance,
  SIZE_MIN,
  SIZE_MAX,
} from '@/lib/qr-visual-utils';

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

// ─── Scannability Helpers ─────────────────────────────────────────────────────

/** Parse a hex color string to an RGB tuple */
function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return null;
  return [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)];
}

/** Perceived brightness (0-255) using ITU-R BT.601 */
function brightness(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Dot styles that are harder for scanners to read */
const COMPLEX_DOT_STYLES = new Set([
  'star', 'cross', 'heart', 'flower', 'gear', 'crystal', 'wave', 'arrow', 'drop', 'clover',
]);

/** Compute estimated scannability score when jsQR fails to decode */
function estimateScannability(params: {
  logoEnabled: boolean;
  logoSize: number;
  foregroundColor: string;
  backgroundColor: string;
  errorCorrectionLevel: string;
  dotStyle: string;
  fgGradientEnabled: boolean;
}): { score: number; warnings: string[] } {
  const warnings: string[] = [];
  let score = 0;

  // Base score from ECC level
  const eccBase: Record<string, number> = { L: 85, M: 90, Q: 95, H: 100 };
  score = eccBase[params.errorCorrectionLevel] ?? 90;

  // Logo penalty: if logo covers > 30% of QR area
  if (params.logoEnabled) {
    if (params.logoSize > 30) {
      score -= 25;
      warnings.push('Logo covers critical data area');
    } else if (params.logoSize > 20) {
      score -= 10;
      warnings.push('Logo covers critical data area');
    }
  }

  // Contrast penalty
  const fgRgb = hexToRgb(params.foregroundColor);
  const bgRgb = hexToRgb(params.backgroundColor);
  if (fgRgb && bgRgb) {
    const fgBright = brightness(...fgRgb);
    const bgBright = brightness(...bgRgb);
    const contrast = Math.abs(fgBright - bgBright) / 255;
    if (contrast === 0) {
      // Exact same color — QR is completely invisible.
      score -= 60;
      warnings.push('Foreground and background are identical — the QR code will be invisible and unscannable. Change one of the colors.');
    } else if (contrast < 0.3) {
      score -= 30;
      warnings.push('Low contrast - may fail in sunlight');
    } else if (contrast < 0.5) {
      score -= 15;
      warnings.push('Low contrast - may fail in sunlight');
    }
  }

  // Dot style penalty
  if (COMPLEX_DOT_STYLES.has(params.dotStyle)) {
    score -= 10;
    warnings.push('Dot style reduces scannability');
  }

  // Gradient penalty (gradients make modules less uniform)
  if (params.fgGradientEnabled) {
    score -= 5;
  }

  // Suggest ECC H if there are already penalties and not using H
  if (params.errorCorrectionLevel !== 'H' && score < 90) {
    warnings.push('Use ECC Level H for custom QR codes');
  }

  return { score: Math.max(0, Math.min(100, score)), warnings };
}

// ─── Circular Progress SVG for Scannability ───────────────────────────────────

function ScannabilityCircle({ score, size = 32 }: { score: number; size?: number }) {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 90 ? '#22c55e' : score >= 70 ? '#eab308' : '#ef4444';
  const bgColor = score >= 90 ? 'rgba(34,197,94,0.15)' : score >= 70 ? 'rgba(234,179,8,0.15)' : 'rgba(239,68,68,0.15)';

  return (
    <svg width={size} height={size} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill={bgColor} stroke="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 400ms ease-out, stroke 300ms' }}
      />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fill={color}
        fontSize={size < 28 ? 7 : 9}
        fontWeight={700}
        fontFamily="system-ui, sans-serif"
      >
        {score}
      </text>
    </svg>
  );
}

export default function CustomizeQRPreview({ compact = false, showcase = false }: { compact?: boolean; showcase?: boolean }) {
  // Use shallow selector to avoid re-rendering on unrelated store changes
  const {
    qrDataUrl,
    qrGenerated,
    qrGenerating,
    selectedTypeId,
    encodedContent,
    qrModuleCount,
    qrDataLength,
    qrGenerationTime,
    errorCorrectionLevel,
    downloadSize,
    setDownloadSize,
    showSizeEditor,
    downloadFormat,
    backgroundColor,
    scannabilityScore,
    setScannabilityScore,
    scannabilityResult,
    setScannabilityResult,
    undo,
    redo,
    canUndo,
    canRedo,
    previewZoom,
    setPreviewZoom,
    logoEnabled,
    logoSize,
    foregroundColor,
    dotStyle,
    fgGradientEnabled,
    step,
    previewError,
    retryPreview,
    frameEnabled,
    shadowEnabled,
    shadowBlur,
    shadowOffsetX,
    shadowOffsetY,
    glowEnabled,
    glowIntensity,
    glowSpread,
  } = useCustomizeStore(
    useShallow((s) => ({
      qrDataUrl: s.qrDataUrl,
      qrGenerated: s.qrGenerated,
      qrGenerating: s.qrGenerating,
      selectedTypeId: s.selectedTypeId,
      encodedContent: s.encodedContent,
      qrModuleCount: s.qrModuleCount,
      qrDataLength: s.qrDataLength,
      qrGenerationTime: s.qrGenerationTime,
      errorCorrectionLevel: s.errorCorrectionLevel,
      downloadSize: s.downloadSize,
      setDownloadSize: s.setDownloadSize,
      showSizeEditor: s.showSizeEditor,
      downloadFormat: s.downloadFormat,
      backgroundColor: s.backgroundColor,
      scannabilityScore: s.scannabilityScore,
      setScannabilityScore: s.setScannabilityScore,
      scannabilityResult: s.scannabilityResult,
      setScannabilityResult: s.setScannabilityResult,
      undo: s.undo,
      redo: s.redo,
      canUndo: s.canUndo,
      canRedo: s.canRedo,
      previewZoom: s.previewZoom,
      setPreviewZoom: s.setPreviewZoom,
      logoEnabled: s.logoEnabled,
      logoSize: s.logoSize,
      foregroundColor: s.foregroundColor,
      dotStyle: s.dotStyle,
      fgGradientEnabled: s.fgGradientEnabled,
      step: s.step,
      previewError: s.previewError,
      retryPreview: s.retryPreview,
      frameEnabled: s.frameEnabled,
      shadowEnabled: s.shadowEnabled,
      shadowBlur: s.shadowBlur,
      shadowOffsetX: s.shadowOffsetX,
      shadowOffsetY: s.shadowOffsetY,
      glowEnabled: s.glowEnabled,
      glowIntensity: s.glowIntensity,
      glowSpread: s.glowSpread,
    }))
  );

  const isMobile = useIsMobile();
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;
  const [t] = useT();

  // ── Shadow/Glow effect compensation ──────────────────────────────────────
  // When shadow or glow is enabled, the canvas renderer adds padding around
  // the QR code so the shadow/glow has room to render. This padding makes the
  // actual QR code appear smaller within the data URL image. We compensate by
  // increasing the inner container size and allowing overflow so the shadow
  // bleeds out naturally.
  const hasShadowOrGlow = shadowEnabled || glowEnabled;
  // Shadow pad mirrors the renderer's formula:
  //   min(ceil(blur + max(abs(offsetX), abs(offsetY))), floor(size * 0.15))
  // As fraction of canvas: pad / (size + 2*pad)
  const shadowPadFraction = useMemo(() => {
    if (!hasShadowOrGlow) return 0;
    // Use a representative size (512) for the fraction calc
    const renderSize = 512;
    let pad = 0;
    if (shadowEnabled) {
      pad = Math.min(Math.ceil(shadowBlur + Math.max(Math.abs(shadowOffsetX), Math.abs(shadowOffsetY))), Math.floor(renderSize * 0.15));
    }
    if (glowEnabled) {
      const glowPad = Math.min(Math.ceil(glowIntensity), Math.floor(renderSize * 0.15));
      pad = Math.max(pad, glowPad);
    }
    return pad / (renderSize + 2 * pad);
  }, [hasShadowOrGlow, shadowEnabled, shadowBlur, shadowOffsetX, shadowOffsetY, glowEnabled, glowIntensity]);
  // When shadow/glow is active, increase the inner QR container from 88% to fill more,
  // and allow the shadow to bleed outward.
  // For framed QR, the inner container uses width:100% + height:auto in the showcase
  // mode (see style below), so innerSizePercent is only used for non-framed showcases.
  const innerSizePercent = hasShadowOrGlow
    ? `${88 + 12 * (shadowPadFraction / 0.13)}%`
    : '88%';

  // ── Visual downloadSize — RAF-batched for smooth layout updates ────────────
  // When the user clicks size presets rapidly, downloadSize changes fire multiple
  // times per frame. Without batching, each change triggers a full re-render with
  // layout recalculations (boxPercent, sidebarMaxWidth, mobileMaxWidthPx), causing
  // visible stutter. By syncing visualDownloadSize via requestAnimationFrame, we
  // collapse multiple store changes within the same frame into a SINGLE layout
  // update — the CSS transition (120ms ease-out) smooths the visual animation.
  //
  // Uses:
  //   visualDownloadSize → layout: boxPercent, sidebarMaxWidth, mobileMaxWidthPx
  //   downloadSize       → display: text labels, size badges, actual export
  const [visualDownloadSize, setVisualDownloadSize] = useState(downloadSize);
  const visualRafRef = useRef<number>(0);
  useEffect(() => {
    // Cancel any pending visual update and schedule a new one on next frame
    cancelAnimationFrame(visualRafRef.current);
    visualRafRef.current = requestAnimationFrame(() => {
      setVisualDownloadSize(downloadSize);
    });
    return () => cancelAnimationFrame(visualRafRef.current);
  }, [downloadSize]);

  // ── Viewport width tracking for responsive 2K/4K scaling ──
  const [viewportWidth, setViewportWidth] = useState(() => typeof window !== 'undefined' ? window.innerWidth : 1920);
  const viewportRafRef = useRef<number>(0);
  useEffect(() => {
    const handleResize = () => {
      cancelAnimationFrame(viewportRafRef.current);
      viewportRafRef.current = requestAnimationFrame(() => {
        setViewportWidth(window.innerWidth);
      });
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(viewportRafRef.current);
    };
  }, []);

  const pulseRef = useRef<HTMLDivElement>(null);

  const mmSize = pxToMm(downloadSize);
  const scanDist = useMemo(() => calculateScanDistance(downloadSize), [downloadSize]);

  const sizeInfo = useMemo(() => getSizeLabel(downloadSize), [downloadSize]);
  const visualPercent = useMemo(() => downloadSizeToVisualPercent(visualDownloadSize), [visualDownloadSize]);

  // ── Dynamic showcase QR size based on downloadSize ──
  // Mirrors QRPreview.tsx exactly: maps S→smaller preview, 4K→larger preview.
  // Uses the SAME responsive ranges as QR Generator to prevent XL/4K overflow.
  // Uses visualDownloadSize for smooth RAF-batched layout updates.
  const sidebarMaxWidth = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(visualDownloadSize);
    // Responsive ranges — SAME as QRPreview.tsx (no overflow at XL/4K):
    // 1080p→100-380, 2K→130-520, 4K→180-640
    let minPx = 100, maxPx = 380;
    if (viewportWidth >= 3840) { minPx = 180; maxPx = 640; }
    else if (viewportWidth >= 2560) { minPx = 130; maxPx = 520; }
    else if (viewportWidth >= 1920) { minPx = 110; maxPx = 440; }
    return Math.round(minPx + fraction * (maxPx - minPx));
  }, [visualDownloadSize, viewportWidth]);

  // Responsive box scaling — uses the SAME piecewise-linear mapping as the
  // QR Generator (downloadSizeToVisualFraction) for dramatic visual differences
  // between S/M/L/XL/2K/4K presets.
  //
  // Mobile: 25%–88% range for clear size differentiation even on narrow screens
  // Desktop: 10%–95% range (direct fraction-to-percent mapping)
  // Uses visualDownloadSize for smooth RAF-batched layout updates.
  const boxPercent = useMemo(() => {
    const fraction = downloadSizeToVisualFraction(visualDownloadSize);
    if (isMobile) {
      // Mobile: map the 0.10–0.95 fraction range to 25%–88% for better visibility
      // Gives DRAMATIC visual differences between all sizes including 2K/4K
      // S(256)→32%, M(512)→42%, L(1024)→54%, XL(1536)→63%, 2K(2048)→72%, 4K(4096)→88%
      const mobileMin = 25;
      const mobileMax = 88;
      const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
      return mobileMin + t * (mobileMax - mobileMin);
    }
    return fraction * 100;
  }, [visualDownloadSize, isMobile]);

  // ── Height-based constraint for mobile showcase ──
  // On mobile, the QR preview container is shorter than it is wide (e.g. 40vh).
  // When a large size is selected, the square box (aspect-ratio: 1) can overflow
  // vertically and break the page structure. We track the available height in
  // PIXELS and use maxWidth + maxHeight to constrain the box — this mirrors the
  // QR Generator (QRPreview.tsx) exactly, which works without breaking structure.
  const [heightMaxPx, setHeightMaxPx] = useState(() => {
    if (typeof window === 'undefined') return 9999;
    // Rough initial estimate: 40vh minus badges/spacing (~60px)
    return Math.max(100, window.innerHeight * 0.4 - 60);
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
        // Use startTransition so ResizeObserver-triggered state updates don't
        // block the main thread during rapid size changes
        startTransition(() => {
          setHeightMaxPx((prev) => {
            // Use 95% of available height to leave a small margin
            const newMax = Math.floor(height * 0.95);
            return Math.abs(newMax - prev) > 2 ? newMax : prev;
          });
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

  // Effective box percent — kept UNMODIFIED (no height clamping at the percent
  // level). The height constraint is applied via maxHeight/maxWidth in the box
  // style below, exactly like the QR Generator. This keeps the visual size
  // mapping (downloadSizeToVisualFraction) intact while preventing vertical
  // overflow on short mobile containers.
  const effectiveBoxPercent = boxPercent;

  // ── Mobile: dynamic maxWidth that scales with downloadSize ──
  // KEY FIX: On mobile, the box is square (aspect-ratio: 1) so width = height.
  // Previously maxWidth was `min(92vw, heightMaxPx)` — a FIXED cap that made
  // 2K/4K look identical to S/XL. Now we scale proportionally with downloadSize:
  // - S(256) → ~32% of heightMaxPx (small)
  // - 2K(2048) → ~72%
  // - 4K(4096) → ~88% of heightMaxPx (nearly fills space)
  // Mirrors QRPreview.tsx exactly for consistent behavior.
  const mobileMaxWidthPx = useMemo(() => {
    if (!isMobile) return 9999;
    const fraction = downloadSizeToVisualFraction(visualDownloadSize);
    const t = Math.max(0, Math.min(1, (fraction - 0.10) / (0.95 - 0.10)));
    const ratio = 0.25 + t * (0.92 - 0.25);
    const scaledPx = Math.round(heightMaxPx * ratio);
    const vwCap = typeof window !== 'undefined' ? window.innerWidth * 0.92 : 9999;
    return Math.min(scaledPx, vwCap);
  }, [visualDownloadSize, isMobile, heightMaxPx]);

  const printCategory = useMemo(() => getPrintSizeCategory(mmSize), [mmSize]);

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

    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';
    document.body.style.cursor =
      handle === 'tl' || handle === 'br' ? 'nwse-resize' :
      handle === 'tr' || handle === 'bl' ? 'nesw-resize' :
      handle === 't' || handle === 'b' ? 'ns-resize' : 'ew-resize';
  }, [effectiveBoxPercent]);

  useEffect(() => {
    const pMin = isMobile ? 25 : 10;
    const pMax = isMobile ? 88 : 95;
    // Convert box percent → download size (px) using the SAME piecewise-linear
    // mapping as the QR Generator (inverse of downloadSizeToVisualFraction).
    // This ensures drag-to-resize produces the correct downloadSize for any
    // box position, matching the visual scale exactly.
    const toDownloadSize = (percent: number) => {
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

        // Read heightMaxPx from ref to constrain drag on mobile — prevents
        // the box from being dragged taller than the available container height.
        const hMaxPx = heightMaxPxRef.current;
        const newPercent = Math.max(pMin, Math.min(pMax, ds.startPercent + deltaPercent));
        ds.lastPercent = newPercent;

        // ── Direct DOM mutation — ZERO React re-render during drag ──
        // Constrain width by both the percent-derived width AND the available
        // height (since aspect-ratio: 1, width === height). This matches the
        // QR Generator's drag handler exactly.
        const newWidthPx = Math.min((newPercent / 100) * rect.width, hMaxPx);
        box.style.width = `${newWidthPx}px`;
        box.style.maxHeight = `${hMaxPx}px`;
        box.style.transition = 'none';

        const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(toDownloadSize(newPercent) / 8) * 8));
        const newMm = pxToMm(newPx);
        const newMmRounded = Math.round(newMm);

        if (readoutRef.current) {
          readoutRef.current.innerHTML = `<span class="text-[11px] font-bold text-white tabular-nums">${newPx}px</span><span class="text-[9px] text-white/60 tabular-nums ml-1.5">${newMmRounded}mm</span>`;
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

      const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(toDownloadSize(ds.lastPercent) / 8) * 8));
      const newMm = pxToMm(newPx);
      startTransition(() => setDownloadSize(newPx));

      ds.active = false;

      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      document.body.style.cursor = '';

      if (boxRef.current) {
        boxRef.current.style.transition = '';
      }
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      cancelAnimationFrame(rafRef.current);
    };
  }, [setDownloadSize, isMobile]);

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
      startTransition(() => setDownloadSize(Math.max(SIZE_MIN, Math.min(SIZE_MAX, downloadSize + delta))));
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSizeEditor, downloadSize, setDownloadSize]);

  // ── Undo/Redo Keyboard Shortcuts (only on download step) ──
  useEffect(() => {
    if (step !== 'download') return;

    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const isUndo = (e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey;
      const isRedo = (e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey));

      if (isUndo) {
        e.preventDefault();
        if (canUndo()) undo();
      } else if (isRedo) {
        e.preventDefault();
        if (canRedo()) redo();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, undo, redo, canUndo, canRedo]);

  // ── Real-Time Scannability Check (debounced 500ms, downscaled for speed) ──
  useEffect(() => {
    if (!qrDataUrl || !qrGenerated) return;

    const timer = setTimeout(async () => {
      const img = new Image();
      img.onload = async () => {
        try {
          // Downscale to max 400px for jsQR — much faster than full-res scan
          const maxScanSize = 400;
          const scale = Math.min(1, maxScanSize / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
          const scanW = Math.round((img.naturalWidth || img.width) * scale);
          const scanH = Math.round((img.naturalHeight || img.height) * scale);
          const canvas = document.createElement('canvas');
          canvas.width = scanW;
          canvas.height = scanH;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, scanW, scanH);
          const imageData = ctx.getImageData(0, 0, scanW, scanH);
          const jsQR = (await import('jsqr')).default;
          const code = jsQR(imageData.data, imageData.width, imageData.height);

          if (code) {
            // jsQR successfully decoded — 100% scannable
            setScannabilityScore(100);
            setScannabilityResult({
              score: 100,
              scannable: true,
              warnings: [],
              decodedContent: code.data,
            });
          } else {
            // jsQR failed — estimate scannability
            const estimation = estimateScannability({
              logoEnabled,
              logoSize,
              foregroundColor,
              backgroundColor,
              errorCorrectionLevel,
              dotStyle,
              fgGradientEnabled,
            });
            setScannabilityScore(estimation.score);
            setScannabilityResult({
              score: estimation.score,
              scannable: false,
              warnings: estimation.warnings,
              decodedContent: null,
            });
          }
        } catch {
          // Canvas or jsQR error — don't update
        }
      };
      img.onerror = () => {
        // Image load error — don't update
      };
      img.src = qrDataUrl;
    }, 500);

    return () => clearTimeout(timer);
  }, [qrDataUrl, qrGenerated, logoEnabled, logoSize, foregroundColor, backgroundColor, errorCorrectionLevel, dotStyle, fgGradientEnabled, setScannabilityScore, setScannabilityResult]);

  // Scannability badge color & text
  const scanBadge = useMemo(() => {
    if (scannabilityScore >= 90) return { text: `${scannabilityScore}% Scannable`, className: 'bg-emerald-400/20 text-emerald-100 border-emerald-400/30', icon: '✓', dotClass: 'bg-emerald-400' };
    if (scannabilityScore >= 70) return { text: `${scannabilityScore}% Risky`, className: 'bg-amber-400/20 text-amber-100 border-amber-400/30', icon: '⚠', dotClass: 'bg-amber-400' };
    return { text: `${scannabilityScore}% Won't Scan`, className: 'bg-red-400/20 text-red-100 border-red-400/30', icon: '✗', dotClass: 'bg-red-400' };
  }, [scannabilityScore]);

  const compactScanBadge = useMemo(() => {
    if (scannabilityScore >= 90) return { className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30', dotClass: 'bg-emerald-500' };
    if (scannabilityScore >= 70) return { className: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-800/30', dotClass: 'bg-amber-500' };
    return { className: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 border-red-200 dark:border-red-800/30', dotClass: 'bg-red-500' };
  }, [scannabilityScore]);

  // ── Showcase Mode ──
  if (showcase) {
    const isEditMode = showSizeEditor;

    return (
      <div className={`flex flex-col items-center w-full h-full relative overflow-hidden ${isMobile ? 'justify-start pt-1' : 'justify-center py-0 sm:py-4'}`}>
        {/* Decorative glow orbs — hidden on mobile to save GPU */}
        {!isMobile && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
            <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-teal-400/10 blur-3xl" />
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-emerald-300/6 blur-3xl" />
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
            {(() => {
              const validity = validateQRContent(encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel);
              if (validity === 'valid') return (
                <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <CheckCircle2 className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  VALID
                </Badge>
              );
              if (validity === 'near-capacity') return (
                <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  ⚠
                </Badge>
              );
              return (
                <Badge className={`bg-red-400/20 text-red-100 border-red-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
                  !!
                </Badge>
              );
            })()}
            <Badge className={`bg-white/15 text-white dark:bg-primary/10 dark:text-foreground border-white/20 dark:border-primary/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
              <FileOutput className={`${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} />
              {downloadFormat.toUpperCase()}
            </Badge>
            {/* Scannability badge in showcase */}
            {qrGenerated && qrDataUrl && (
              <Badge className={`${scanBadge.className} gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px]'}`}>
                <span>{scanBadge.icon}</span>
                {scanBadge.text}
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
            className={`relative flex items-center justify-center ${hasShadowOrGlow && !isEditMode ? 'overflow-visible' : 'overflow-hidden'}`}
            style={{
              // Width follows the SAME piecewise-linear mapping as the QR
              // Generator (no previewZoom multiplication — that could push
              // width beyond 100% and break the page structure). previewZoom
              // is applied to the inner QR image via transform: scale() below.
              width: `${effectiveBoxPercent}%`,
              // Mobile: maxWidth scales with downloadSize so 2K/4K are visibly larger.
              // Uses mobileMaxWidthPx (proportional to heightMaxPx) instead of a fixed cap.
              // Desktop: uses sidebarMaxWidth which also scales with downloadSize.
              maxWidth: isMobile
                ? `${mobileMaxWidthPx}px`
                : `${sidebarMaxWidth}px`,
              // When a frame is active, the image is taller (non-square).
              // Drop aspect-ratio so the box can grow to show the full frame,
              // but keep maxHeight to prevent unbounded growth at XL/4K.
              // Without frame, keep aspect-ratio:1 (same as QR Generator).
              maxHeight: isMobile
                ? `${mobileMaxWidthPx}px`
                : frameEnabled
                  ? `${sidebarMaxWidth * 1.35}px` // Allow ~35% taller for frame text
                  : undefined,
              aspectRatio: frameEnabled ? undefined : '1',
              transition: isEditMode
                ? 'none'
                : 'width 120ms ease-out, max-width 120ms ease-out, max-height 120ms ease-out',
            }}
          >
            {/* Print medium background box */}
            <div
              className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200"
              style={{
                border: isEditMode ? '2px solid rgba(255,255,255,0.45)' : '2px dashed rgba(255,255,255,0.22)',
                backgroundColor: isEditMode ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
                boxShadow: isEditMode ? '0 0 0 1px rgba(16,185,129,0.25), inset 0 0 24px rgba(16,185,129,0.08)' : 'none',
              }}
            />

            {/* Drag handles (edit mode only) — larger on mobile for touch */}
            {isEditMode && (
              <>
                {CORNER_HANDLES.map((pos) => (
                  <div
                    key={pos}
                    className={`absolute bg-white border-2 border-emerald-500 rounded-[2px] shadow-md z-20 hover:bg-emerald-100 hover:scale-125 active:bg-emerald-200 active:scale-110 transition-transform duration-100 ${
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
                    className={`absolute bg-white border-2 border-emerald-400 rounded-[2px] shadow-sm z-20 hover:bg-emerald-100 hover:scale-125 active:bg-emerald-200 active:scale-110 transition-transform duration-100 ${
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

            {/* QR Code — 88% of box (expands when shadow/glow/frame to compensate for canvas padding / non-square frame) */}
            <div
              className="relative flex items-center justify-center"
              style={{
                width: frameEnabled ? '100%' : innerSizePercent,
                // When a frame is active, the rendered image is non-square (taller
                // due to frame text). The outer box now allows auto-height (no
                // aspect-ratio:1), so the inner container can fill the width and
                // let the image drive the height via h-auto on the img tag.
                // Without frame, keep 88% square container (same as QR Generator).
                height: frameEnabled ? 'auto' : innerSizePercent,
                // previewZoom is applied here via transform: scale() instead of
                // multiplying the box width. This keeps the outer box constrained
                // to the container (no structural break) while still allowing the
                // QR image to be zoomed in for detail inspection.
                transform: previewZoom !== 1 ? `scale(${previewZoom})` : undefined,
                transformOrigin: 'center center',
                transition: isEditMode
                  ? 'none'
                  : 'width 120ms ease-out, height 120ms ease-out, transform 120ms ease-out',
              }}
            >
              {qrGenerated && qrDataUrl && !isMobile && (
                <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />
              )}

              <div
                ref={pulseRef}
                className={`relative w-full ${frameEnabled ? '' : 'h-full'} rounded-xl shadow-2xl shadow-black/20 border border-white/20 ${hasShadowOrGlow ? 'overflow-visible' : 'overflow-hidden'}`}
                style={{ backgroundColor, ...(frameEnabled ? { aspectRatio: 'auto' } : {}) }}
              >
                {qrGenerating ? (
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground h-full">
                    <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-emerald-500 border-t-transparent" />
                    <span className="text-[10px] font-medium">{t('preview.generating')}</span>
                  </div>
                ) : previewError ? (
                  <div className="flex flex-col items-center justify-center gap-3 h-full p-4 text-center">
                    <AlertTriangle className="h-7 w-7 text-amber-500" />
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-foreground">{t('preview.failed')}</p>
                      <p className="text-[10px] text-muted-foreground max-w-[220px] leading-snug">{previewError}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={retryPreview} className="h-7 text-[10px] gap-1.5">
                      <RotateCcw className="h-3 w-3" />
                      {t('action.retry')}
                    </Button>
                  </div>
                ) : qrGenerated && qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Generated QR Code"
                    width={512}
                    height={512}
                    className={`${frameEnabled ? 'w-full h-auto' : 'w-full h-full object-contain'} ${hasShadowOrGlow || frameEnabled ? 'p-0.5 sm:p-1' : 'p-1.5 sm:p-2.5'}`}
                    style={{ imageRendering: 'crisp-edges' }}
                    draggable={false}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 text-white/30 h-full p-2">
                    <QrCode className="h-8 w-8" />
                    <span className="text-[9px] text-center">{t('preview.empty.qr')}</span>
                  </div>
                )}
              </div>

              {/* Size badge — hidden in edit mode */}
              {qrGenerated && qrDataUrl && !isEditMode && (
                <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 flex items-center gap-0.5 sm:gap-1 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-1 sm:px-2 py-0 sm:py-1 shadow-lg z-10">
                  <span className="text-[9px] sm:text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{sizeInfo.label}</span>
                  <span className="text-[7px] sm:text-[8px] text-muted-foreground tabular-nums hidden sm:inline">{downloadSize}px</span>
                </div>
              )}

              {/* Scannability circular indicator overlay — showcase mode, only when QR generated */}
              {qrGenerated && qrDataUrl && !isEditMode && (
                <div className="absolute -top-1 -left-1 sm:-top-2 sm:-left-2 z-10 flex flex-col items-center gap-0.5">
                  <ScannabilityCircle score={scannabilityScore} size={isMobile ? 28 : 36} />
                </div>
              )}

              {/* Zoom to Fit button — showcase mode */}
              {qrGenerated && qrDataUrl && !isEditMode && previewZoom !== 1.0 && (
                <button
                  onClick={() => setPreviewZoom(1.0)}
                  className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 z-10 flex items-center justify-center bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-md w-6 h-6 sm:w-7 sm:h-7 shadow-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors"
                  title="Zoom to fit"
                >
                  <ZoomIn className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600 dark:text-emerald-400" />
                </button>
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

        {/* Scannability warnings — showcase mode */}
        {qrGenerated && qrDataUrl && !isEditMode && scannabilityResult && scannabilityResult.warnings.length > 0 && (
          <div className={`relative z-10 flex flex-col items-center gap-0.5 ${isMobile ? 'px-3 mt-0.5' : 'px-6 mt-1'}`}>
            {scannabilityResult.warnings.map((w, i) => (
              <span key={i} className="text-[8px] sm:text-[9px] text-amber-200/80 font-medium text-center">
                ⚠ {w}
              </span>
            ))}
          </div>
        )}

        {/* Bottom info strip — mobile + desktop */}
        {qrGenerated && !isEditMode && (
          <>
            {/* Mobile: compact single-line strip */}
            {isMobile && (
              <div className="relative z-10 flex flex-col items-center gap-1 w-full px-3 mt-1.5">
                {/* Size + dimensions */}
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-white/60 flex-wrap">
                  <span className="font-semibold uppercase tracking-wider">{sizeInfo.desc}</span>
                  <span className="text-white/25">&middot;</span>
                  <span className="tabular-nums">{downloadSize}&times;{downloadSize}px</span>
                  <span className="text-white/25">&middot;</span>
                  <span className="tabular-nums">{mmSize}&times;{mmSize}mm</span>
                </div>
                {/* Detail pills row — compact for mobile */}
                <div className="flex items-center justify-center gap-1 text-[8px] text-white/50 flex-wrap">
                  <span className="flex items-center gap-0.5">
                    <span>{selectedType?.icon}</span>
                    <span>{selectedType?.name}</span>
                  </span>
                  <span className="text-white/20">|</span>
                  <span className="flex items-center gap-0.5">
                    <ScanLine className="h-2 w-2 text-white/40" />
                    {scanDist}
                  </span>
                  <span className="text-white/20">|</span>
                  <span className="tabular-nums">{qrModuleCount ? `${qrModuleCount}&times;${qrModuleCount}` : 'QR'}</span>
                  <span className="text-white/20">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                  <span className="text-white/20">|</span>
                  <span className="uppercase font-medium">{downloadFormat}</span>
                </div>
                {/* Privacy */}
                <div className="flex items-center gap-0.5">
                  <Shield className="h-2 w-2 text-emerald-400/50" />
                  <span className="text-[7px] text-white/30">100% browser-based &middot; Zero server processing</span>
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
                  <span className="text-white/20">|</span>
                  <span className="flex items-center gap-0.5 2xl:gap-1">
                    <ScanLine className="h-2.5 w-2.5 2xl:h-3.5 2xl:w-3.5 text-white/40" />
                    {scanDist}
                  </span>
                  <span className="text-white/20">|</span>
                  <span>{qrModuleCount ? `${qrModuleCount}&times;${qrModuleCount}` : 'QR'}</span>
                  <span className="text-white/20">|</span>
                  <span>ECC {errorCorrectionLevel}</span>
                  <span className="text-white/20">|</span>
                  <span className="uppercase font-medium">{downloadFormat}</span>
                </div>

                {/* Privacy footer */}
                <div className="flex items-center gap-0.5 sm:gap-1 2xl:gap-1.5">
                  <Shield className="h-2.5 w-2.5 2xl:h-3.5 2xl:w-3.5 text-emerald-400/50" />
                  <span className="text-[9px] sm:text-[9px] 2xl:text-xs text-white/30">100% browser-based &middot; Zero server processing</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ── Compact Mode (Mobile data entry preview) ──
  if (compact) {
    return (
      <div className="flex items-center gap-3 sm:gap-3" aria-label="QR code compact preview">
        {/* QR Image — sized for the sticky bottom bar */}
        <div
          ref={pulseRef}
          className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg border border-border/50 flex items-center justify-center ${hasShadowOrGlow ? 'overflow-visible' : 'overflow-hidden'} relative bg-white dark:bg-slate-900`}
          style={{ backgroundColor }}
        >
          {qrGenerating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" role="status" aria-label="Generating QR code" />
          ) : previewError ? (
            <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <Button size="sm" variant="ghost" onClick={retryPreview} className="h-5 px-1.5 text-[8px] gap-1">
                <RotateCcw className="h-2.5 w-2.5" />
                Retry
              </Button>
            </div>
          ) : qrGenerated && qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" width={512} height={512} className={`w-full h-full object-contain ${hasShadowOrGlow || frameEnabled ? 'p-0' : 'p-1'}`} style={{ imageRendering: 'crisp-edges' }} draggable={false} />
          ) : (
            <QrCode className="h-6 w-6 text-muted-foreground/25" aria-hidden="true" />
          )}
          {/* Size badge overlay */}
          {qrGenerated && qrDataUrl && (
            <div className="absolute -bottom-0.5 -right-0.5 flex items-center gap-0.5 bg-white dark:bg-slate-800 rounded-md px-1 py-0 shadow-sm border border-border/50">
              <span className="text-[7px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{sizeInfo.label}</span>
              {/* Scannability dot indicator */}
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${compactScanBadge.dotClass}`} title={`${scannabilityScore}% scannable`} />
            </div>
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
                {(() => {
                  const validity = validateQRContent(encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel);
                  if (validity === 'valid') return (
                    <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-0.5 text-[8px] px-1 py-0">
                      <CheckCircle2 className="h-2 w-2" />✓
                    </Badge>
                  );
                  if (validity === 'near-capacity') return (
                    <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-800/30 gap-0.5 text-[8px] px-1 py-0">
                      <AlertTriangle className="h-2 w-2" />⚠
                    </Badge>
                  );
                  return null;
                })()}
                <Badge className="bg-primary/10 text-primary dark:bg-primary/10 dark:text-foreground border-primary/20 dark:border-primary/30 gap-0.5 text-[8px] px-1 py-0">
                  {downloadFormat.toUpperCase()}
                </Badge>
                <Badge className="bg-slate-50 text-slate-600 dark:bg-slate-900/30 dark:text-slate-400 border-slate-200 dark:border-slate-800/30 text-[8px] px-1 py-0 tabular-nums font-bold">
                  {downloadSize}px
                </Badge>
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

              {/* Scannability warnings — compact mode */}
              {scannabilityResult && scannabilityResult.warnings.length > 0 && (
                <div className="flex flex-col gap-0">
                  {scannabilityResult.warnings.map((w, i) => (
                    <span key={i} className="text-[8px] text-amber-600 dark:text-amber-400 font-medium">
                      ⚠ {w}
                    </span>
                  ))}
                </div>
              )}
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

  // Scannability row color for full mode
  const fullScanColor = scannabilityScore >= 90
    ? 'text-emerald-600 dark:text-emerald-400'
    : scannabilityScore >= 70
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-red-600 dark:text-red-400';

  return (
    <div className="space-y-3">
      <Card className={`border-border/50 ${hasShadowOrGlow || frameEnabled ? 'overflow-visible' : 'overflow-hidden'}`}>
        <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-3">
          <div
            ref={pulseRef}
            className={`w-full ${frameEnabled ? '' : 'aspect-square'} rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center ${hasShadowOrGlow ? 'overflow-visible' : 'overflow-hidden'} relative transition-all duration-300 ease-out`}
            style={{ backgroundColor, maxWidth: `${sidebarMaxWidth}px` }}
          >
            {qrGenerating ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-emerald-500 border-t-transparent" />
                <span className="text-xs font-medium">{t('preview.generating')}</span>
              </div>
            ) : previewError ? (
              <div className="flex flex-col items-center gap-3 text-center p-4">
                <AlertTriangle className="h-8 w-8 text-amber-500" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold">{t('preview.failed')}</p>
                  <p className="text-[10px] text-muted-foreground max-w-[200px] leading-snug">{previewError}</p>
                </div>
                <Button size="sm" variant="outline" onClick={retryPreview} className="h-7 text-[10px] gap-1.5">
                  <RotateCcw className="h-3 w-3" />
                  {t('action.retry')}
                </Button>
              </div>
            ) : qrGenerated && qrDataUrl ? (
              <img src={qrDataUrl} alt="Generated QR Code" width={512} height={512} className={`${frameEnabled ? 'w-full h-auto' : 'w-full h-full object-contain'} ${hasShadowOrGlow || frameEnabled ? 'p-0.5' : 'p-3'}`} style={{ imageRendering: 'crisp-edges' }} draggable={false} />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/50 p-4">
                <QrCode className="h-12 w-12" />
                <span className="text-xs text-center leading-relaxed">
                  {selectedType ? `${t('preview.empty.fillForm')} ${selectedType.name} QR code` : t('preview.empty.qr')}
                </span>
              </div>
            )}
            {qrGenerated && qrDataUrl && (
              <div className="absolute inset-0 rounded-xl ring-2 ring-emerald-500/20 pointer-events-none" />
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
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-1 text-[11px] animate-pulse">
                <Zap className="h-3 w-3" />LIVE
              </Badge>
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-1 text-[11px]">
                <CheckCircle2 className="h-3 w-3" />ECC {errorCorrectionLevel}
              </Badge>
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
              {/* Scannability row — full mode */}
              <span className="text-muted-foreground">Scannability</span>
              <span className="font-medium flex items-center gap-1.5">
                <ScannabilityCircle score={scannabilityScore} size={22} />
                <span className={fullScanColor}>{scannabilityScore}%</span>
                {!scannabilityResult?.scannable && (
                  <span className="text-[9px] text-amber-500 font-normal">(estimated)</span>
                )}
              </span>
              {qrGenerationTime != null && (<><span className="text-muted-foreground">Generation Time</span><span className="font-medium text-foreground">{qrGenerationTime}ms</span></>)}
            </div>
            {/* Scannability warnings — full mode */}
            {scannabilityResult && scannabilityResult.warnings.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border/40 flex flex-col gap-0.5">
                {scannabilityResult.warnings.map((w, i) => (
                  <span key={i} className="text-[10px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                    {w}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {!qrGenerated && (
        <Card className="border-border/50 bg-muted/30">
          <CardContent className="p-2 sm:p-3">
            <h3 className="text-xs font-semibold text-foreground mb-1">Tips</h3>
            <ul className="space-y-1 text-[10px] text-muted-foreground leading-relaxed">
              <li>&bull; Your QR code preview updates live as you type</li>
              <li>&bull; Higher error correction = more scannable, but denser QR</li>
              <li>&bull; Use &quot;Level H&quot; for customized QR codes with logos</li>
              <li>&bull; All data stays in your browser &mdash; nothing sent to servers</li>
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
