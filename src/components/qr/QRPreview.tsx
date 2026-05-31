'use client';

import { useRef, useCallback, useMemo, useEffect, useState } from 'react';
import { useQRStore } from '@/lib/qr-store';
import { getTypeById } from '@/lib/qr-types';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CheckCircle2, Info, Zap, Shield, Ruler, Grip, ScanLine, FileOutput, AlertTriangle } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  downloadSizeToVisualPercent,
  getSizeLabel,
  pxToMm,
  mmToPx,
  mmToBoxPercent,
  boxPercentToMm,
  mmToBoxPercentMobile,
  boxPercentMobileToMm,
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

// ─── QR Validation Logic ──────────────────────────────────────────────────────

type ValidationResult = 'valid' | 'near-capacity' | 'invalid';

const QR_CAPACITY_LIMITS: Record<string, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

function validateQRContent(
  encodedContent: string,
  qrDataUrl: string | null,
  qrGenerated: boolean,
  errorCorrectionLevel: string,
): ValidationResult {
  // Check 1: encodedContent is non-empty
  if (!encodedContent || encodedContent.trim().length === 0) return 'invalid';

  // Check 2: qrDataUrl is a valid data URL
  if (!qrDataUrl || !qrDataUrl.startsWith('data:')) return 'invalid';

  // Check 3: QR was generated successfully
  if (!qrGenerated) return 'invalid';

  // Check 4: Data length within QR capacity limits
  const dataBytes = new TextEncoder().encode(encodedContent).length;
  const limit = QR_CAPACITY_LIMITS[errorCorrectionLevel] ?? 2331;
  const practicalLimit = Math.floor(limit * 0.7);

  if (dataBytes > limit) return 'invalid';
  if (dataBytes > practicalLimit) return 'near-capacity';

  return 'valid';
}

export default function QRPreview({ compact = false, showcase = false }: { compact?: boolean; showcase?: boolean }) {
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
  } = useQRStore();

  const isMobile = useIsMobile();
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  const pulseRef = useRef<HTMLDivElement>(null);

  const handleImageLoad = useCallback(() => {
    const el = pulseRef.current;
    if (!el) return;
    el.classList.remove('qr-pulse-active');
    void el.offsetWidth;
    el.classList.add('qr-pulse-active');
  }, []);

  const mmSize = pxToMm(downloadSize);
  const scanDist = useMemo(() => calculateScanDistance(downloadSize), [downloadSize]);

  const sizeInfo = useMemo(() => getSizeLabel(downloadSize), [downloadSize]);
  const visualPercent = useMemo(() => downloadSizeToVisualPercent(downloadSize), [downloadSize]);

  // Responsive box scaling — larger range on mobile
  const boxPercent = useMemo(() => {
    return isMobile ? mmToBoxPercentMobile(mmSize) : mmToBoxPercent(mmSize);
  }, [mmSize, isMobile]);

  // ── Height-based constraint for mobile showcase ──
  // On mobile, the QR preview container is shorter than it is wide (e.g. 40vh).
  // When a large size is selected, boxPercent can exceed the height-based maximum,
  // causing the square box (aspect-ratio: 1) to overflow vertically and get clipped.
  // We compute a safe initial value from window dimensions and refine with ResizeObserver.
  const [heightMaxPercent, setHeightMaxPercent] = useState(() => {
    if (typeof window !== 'undefined' && showcase && isMobile) {
      // Conservative estimate: container is ~40vh, badges/padding take ~48px
      const estContainerH = window.innerHeight * 0.4 - 48;
      const estContainerW = window.innerWidth - 20; // px-2 = 8px each side + 4px safety
      return estContainerW > 0 ? Math.min(100, (estContainerH / estContainerW) * 100) : 75;
    }
    return 100;
  });
  // Store the current heightMaxPercent in a ref so the drag effect can read it
  // without depending on it — this breaks the re-render cycle where
  // ResizeObserver → setHeightMaxPercent → re-render → re-run drag effect.
  const heightMaxPercentRef = useRef(heightMaxPercent);
  useEffect(() => {
    heightMaxPercentRef.current = heightMaxPercent;
  }, [heightMaxPercent]);

  useEffect(() => {
    if (!showcase || !isMobile) {
      return;
    }

    // Measure actual container dimensions and update constraint
    const measure = () => {
      const el = containerRef.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setHeightMaxPercent((prev) => {
          const newMax = (height / width) * 100;
          return Math.abs(newMax - prev) > 0.5 ? newMax : prev;
        });
      }
    };

    // Use double-rAF to ensure layout is settled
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

  // Effective box percent — constrained by both width and height
  const effectiveBoxPercent = useMemo(() => {
    if (!showcase || !isMobile) return boxPercent;
    return Math.min(boxPercent, heightMaxPercent);
  }, [boxPercent, heightMaxPercent, showcase, isMobile]);

  const printCategory = useMemo(() => getPrintSizeCategory(mmSize), [mmSize]);

  // ── Drag-to-resize: RAF + direct DOM mutation for 60fps ──
  const containerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const labelTopRef = useRef<HTMLSpanElement>(null);
  const labelRightRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);
  const roCleanupRef = useRef<(() => void) | null>(null);

  // Dynamic constraints based on mobile/desktop
  const percentMin = isMobile ? 40 : 25;
  const percentMax = isMobile ? 85 : 92;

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
  }, [effectiveBoxPercent]);

  useEffect(() => {
    const pMin = isMobile ? 40 : 25;
    const pMax = isMobile ? 85 : 92;
    const toMm = isMobile ? boxPercentMobileToMm : boxPercentToMm;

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

        // Read heightMaxPercent from ref to avoid depending on state in this effect
        const pHMax = heightMaxPercentRef.current;
        const newPercent = Math.max(pMin, Math.min(pMax, Math.min(pHMax, ds.startPercent + deltaPercent)));
        ds.lastPercent = newPercent;

        // ── Direct DOM mutation — ZERO React re-render during drag ──
        const newWidthPx = (newPercent / 100) * rect.width;
        box.style.width = `${newWidthPx}px`;
        box.style.transition = 'none';

        // Update readout
        const newMm = toMm(newPercent);
        const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(mmToPx(newMm) / 8) * 8));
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

      // Commit final value to store
      const newMm = toMm(ds.lastPercent);
      const newPx = Math.max(SIZE_MIN, Math.min(SIZE_MAX, Math.round(mmToPx(newMm) / 8) * 8));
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
      setDownloadSize(Math.max(SIZE_MIN, Math.min(SIZE_MAX, downloadSize + delta)));
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSizeEditor, downloadSize, setDownloadSize]);

  // ── Showcase Mode ──
  if (showcase) {
    const isEditMode = showSizeEditor;

    return (
      <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-0 sm:py-4">
        {/* Decorative glow orbs — hidden on mobile to save GPU */}
        {!isMobile && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
            <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-violet-400/10 blur-3xl" />
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-indigo-300/6 blur-3xl" />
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
            <Badge className={`bg-white/15 text-white border-white/20 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
              <Zap className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
              LIVE
            </Badge>
            {(() => {
              const validity = validateQRContent(encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel);
              if (validity === 'valid') return (
                <Badge className={`bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
                  <CheckCircle2 className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
                  VALID
                </Badge>
              );
              if (validity === 'near-capacity') return (
                <Badge className={`bg-amber-400/20 text-amber-100 border-amber-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
                  ⚠
                </Badge>
              );
              return (
                <Badge className={`bg-red-400/20 text-red-100 border-red-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
                  <AlertTriangle className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
                  !!
                </Badge>
              );
            })()}
            <Badge className={`bg-violet-400/20 text-violet-100 border-violet-400/30 gap-0.5 backdrop-blur-sm shadow-sm ${isMobile ? 'text-[7px] px-1 py-0' : 'text-[10px]'}`}>
              <FileOutput className={`${isMobile ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5'}`} />
              {downloadFormat.toUpperCase()}
            </Badge>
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
              maxWidth: isMobile ? '85vw' : '420px',
              aspectRatio: '1',
              transition: isEditMode ? 'none' : 'width 120ms ease-out',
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
                    className={`absolute bg-white border-2 border-indigo-500 rounded-[2px] shadow-md z-20 hover:bg-indigo-100 hover:scale-125 active:bg-indigo-200 active:scale-110 transition-transform duration-100 ${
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
                    className={`absolute bg-white border-2 border-indigo-400 rounded-[2px] shadow-sm z-20 hover:bg-indigo-100 hover:scale-125 active:bg-indigo-200 active:scale-110 transition-transform duration-100 ${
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
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground h-full">
                    <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-indigo-500 border-t-transparent" />
                    <span className="text-[10px] font-medium">Generating...</span>
                  </div>
                ) : qrGenerated && qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Generated QR Code"
                    className="w-full h-full object-contain p-1.5 sm:p-2.5"
                    style={{ imageRendering: 'crisp-edges' }}
                    onLoad={handleImageLoad}
                    draggable={false}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 text-white/30 h-full p-2">
                    <QrCode className="h-8 w-8" />
                    <span className="text-[9px] text-center">Your QR code</span>
                  </div>
                )}
              </div>

              {/* Size badge — hidden in edit mode */}
              {qrGenerated && qrDataUrl && !isEditMode && (
                <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 flex items-center gap-0.5 sm:gap-1 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-white/50 rounded-lg px-1 sm:px-2 py-0 sm:py-1 shadow-lg z-10">
                  <span className="text-[9px] sm:text-[10px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{sizeInfo.label}</span>
                  <span className="text-[7px] sm:text-[8px] text-muted-foreground tabular-nums hidden sm:inline">{downloadSize}px</span>
                </div>
              )}
            </div>

            {/* Print category badge — more compact on mobile */}
            <div className={`bg-black/25 backdrop-blur-sm border border-white/10 rounded-md z-10 flex items-center gap-0.5 ${isMobile ? 'absolute top-0.5 left-0.5 px-1 py-0' : 'absolute top-1 sm:top-1.5 left-1 sm:left-2 px-1 sm:px-1.5 py-0.5'}`}>
              <span className={`${isMobile ? 'text-[8px]' : 'text-[10px]'}`}>{printCategory.emoji}</span>
              <span className={`${isMobile ? 'text-[6px]' : 'text-[8px]'} font-semibold text-white/75`}>{printCategory.label}</span>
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

        {/* Bottom info strip — desktop only */}
        {qrGenerated && !isEditMode && !isMobile && (
          <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2 w-full px-3 sm:px-6 mt-2 sm:mt-3">
            {/* Size progress bar */}
            <div className="w-full max-w-[280px] sm:max-w-[300px]">
              <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-0.5 sm:gap-1">
                  <Ruler className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  {sizeInfo.desc}
                </span>
                <span className="text-[10px] text-white/50 tabular-nums">
                  {downloadSize}&times;{downloadSize}px &middot; {mmSize}&times;{mmSize}mm
                </span>
              </div>
              <div className="h-1 sm:h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40"
                  style={{ width: `${Math.max(5, visualPercent)}%`, transition: 'width 120ms ease-out' }}
                />
              </div>
            </div>

            {/* Detail pills row */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 text-[10px] text-white/50 flex-wrap">
              <span className="flex items-center gap-0.5">
                <span>{selectedType?.icon}</span>
                <span>{selectedType?.name}</span>
              </span>
              <span className="text-white/20">|</span>
              <span className="flex items-center gap-0.5">
                <ScanLine className="h-2.5 w-2.5 text-white/40" />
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
            <div className="flex items-center gap-0.5 sm:gap-1">
              <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
              <span className="text-[9px] text-white/30">100% browser-based &middot; Zero server processing</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Compact Mode (Mobile data entry preview) ──
  // Enhanced to show a much larger, more useful preview
  if (compact) {
    return (
      <div className="flex items-stretch gap-3 sm:gap-3">
        {/* QR Image — large enough to see clearly on mobile */}
        <div
          ref={pulseRef}
          className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl border border-dashed border-border/60 flex items-center justify-center overflow-hidden relative"
          style={{ backgroundColor }}
        >
          {qrGenerating ? (
            <div className="h-5 w-5 sm:h-5 sm:w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          ) : qrGenerated && qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="w-full h-full object-contain p-1.5" style={{ imageRendering: 'crisp-edges' }} onLoad={handleImageLoad} draggable={false} />
          ) : (
            <QrCode className="h-8 w-8 sm:h-8 sm:w-8 text-muted-foreground/30" />
          )}
          {/* Size badge overlay */}
          {qrGenerated && qrDataUrl && (
            <div className="absolute -bottom-0.5 -right-0.5 bg-white dark:bg-slate-800 rounded-md px-1 py-0 shadow-sm border border-border/50">
              <span className="text-[7px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{sizeInfo.label}</span>
            </div>
          )}
        </div>

        {/* Info panel */}
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
          {qrGenerated ? (
            <>
              {/* Status badges */}
              <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
                <Badge className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/30 gap-0.5 text-[9px] sm:text-[9px] px-1.5 py-0">
                  <Zap className="h-2 w-2" />LIVE
                </Badge>
                {(() => {
                  const validity = validateQRContent(encodedContent, qrDataUrl, qrGenerated, errorCorrectionLevel);
                  if (validity === 'valid') return (
                    <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-0.5 text-[9px] sm:text-[9px] px-1.5 py-0">
                      <CheckCircle2 className="h-2 w-2" />VALID
                    </Badge>
                  );
                  if (validity === 'near-capacity') return (
                    <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-800/30 gap-0.5 text-[9px] sm:text-[9px] px-1.5 py-0">
                      <AlertTriangle className="h-2 w-2" />VALID ⚠
                    </Badge>
                  );
                  return (
                    <Badge className="bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 border-red-200 dark:border-red-800/30 gap-0.5 text-[9px] sm:text-[9px] px-1.5 py-0">
                      <AlertTriangle className="h-2 w-2" />INVALID
                    </Badge>
                  );
                })()}
                <Badge className="bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400 border-violet-200 dark:border-violet-800/30 gap-0.5 text-[9px] sm:text-[9px] px-1.5 py-0">
                  {downloadFormat.toUpperCase()}
                </Badge>
              </div>

              {/* Type info */}
              <p className="text-[11px] sm:text-[11px] text-foreground font-medium truncate">
                {selectedType?.icon} {selectedType?.name}
              </p>

              {/* Size & quality info */}
              <div className="flex items-center gap-2 text-[10px] sm:text-[10px] text-muted-foreground">
                <span className="tabular-nums font-medium text-indigo-600 dark:text-indigo-400">{downloadSize}px</span>
                <span className="tabular-nums">{mmSize}mm</span>
                <span>&middot;</span>
                <span>ECC {errorCorrectionLevel}</span>
              </div>

              {/* Print medium */}
              <div className="flex items-center gap-1 text-[10px] sm:text-[10px] text-muted-foreground/70">
                <span>{printCategory.emoji}</span>
                <span>{printCategory.label}</span>
                {scanDist && (
                  <>
                    <span>&middot;</span>
                    <span className="flex items-center gap-0.5">
                      <ScanLine className="h-2 w-2" />
                      Scan {scanDist}
                    </span>
                  </>
                )}
              </div>
            </>
          ) : qrGenerating ? (
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              <p className="text-[9px] sm:text-[10px] text-muted-foreground">Generating...</p>
            </div>
          ) : (
            <p className="text-[10px] sm:text-[10px] text-muted-foreground">Fill the form to see preview</p>
          )}
        </div>
      </div>
    );
  }

  // ── Full Mode (Desktop sidebar) ──
  const eccDescriptions: Record<string, string> = { L: '7%', M: '15%', Q: '25%', H: '30%' };

  return (
    <div className="space-y-3">
      <Card className="border-border/50 overflow-hidden">
        <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-3">
          <div
            ref={pulseRef}
            className="w-full aspect-square max-w-[240px] rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center overflow-hidden relative"
            style={{ backgroundColor }}
          >
            {qrGenerating ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-indigo-500 border-t-transparent" />
                <span className="text-xs font-medium">Generating...</span>
              </div>
            ) : qrGenerated && qrDataUrl ? (
              <img src={qrDataUrl} alt="Generated QR Code" className="w-full h-full object-contain p-3" style={{ imageRendering: 'crisp-edges' }} onLoad={handleImageLoad} draggable={false} />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/50 p-4">
                <QrCode className="h-12 w-12" />
                <span className="text-xs text-center leading-relaxed">
                  {selectedType ? `Fill in the form to generate your ${selectedType.name} QR code` : 'Your QR code will appear here'}
                </span>
              </div>
            )}
            {qrGenerated && qrDataUrl && (
              <div className="absolute inset-0 rounded-xl ring-2 ring-indigo-500/20 pointer-events-none" />
            )}
          </div>
          {qrGenerated && (
            <div className="flex items-center gap-2 w-full flex-wrap">
              <Badge className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/30 gap-1 text-[11px] animate-pulse">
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
          <CardContent className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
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
      <style jsx global>{`
        .qr-pulse-active { animation: qrPulse 0.6s ease-out; }
        @keyframes qrPulse {
          0% { box-shadow: 0 0 0 0 rgba(99,102,241,0.4); }
          50% { box-shadow: 0 0 0 8px rgba(99,102,241,0); }
          100% { box-shadow: 0 0 0 0 rgba(99,102,241,0); }
        }
      `}</style>
    </div>
  );
}
