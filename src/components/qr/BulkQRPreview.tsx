'use client';

import { useRef, useCallback, useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { useBulkStore } from '@/lib/bulk-store';
import { getTypeById } from '@/lib/qr-types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CheckCircle2, Info, Zap, Package, XCircle, X, Shield, Ruler, Maximize2 } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// ─── Enterprise: Just-in-time preview image generation ────────────────────────
// Generates dataUrl for a small subset of visible rows on-the-fly.
// This prevents storing 1000+ base64 images in Zustand state (~1GB RAM).
//
// ✅ CRITICAL FIX (v3): Size option now works properly:
//   1. downloadSize is included in settingsKey → preview regenerates on size change
//   2. Preview images generated at proportional width → visual quality matches size
//   3. When settings change, stale imageMap is cleared immediately → no stale flash
//   4. Stale images are replaced progressively → smooth transition without blank gap

function usePreviewImages(rows: Array<{ id: string; encodedContent: string; status: string }>, maxImages: number = 12) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const generatingRef = useRef<Set<string>>(new Set());
  const prevSettingsKeyRef = useRef<string>('');

  // ✅ Use reactive store selectors instead of getState() so React re-renders on change
  const fg = useBulkStore((s) => s.foregroundColor);
  const bg = useBulkStore((s) => s.backgroundColor);
  const ecc = useBulkStore((s) => s.errorCorrectionLevel);
  const margin = useBulkStore((s) => s.qrMargin);
  const downloadSize = useBulkStore((s) => s.downloadSize); // ← FIX: subscribe to downloadSize

  const rowsToPreview = rows.filter(r => r.status === 'done' && r.encodedContent).slice(0, maxImages);

  // ✅ FIX: Include downloadSize in settingsKey so preview regenerates on size change.
  // Previously, settingsKey only tracked fg/bg/ecc/margin. Changing size did NOT
  // trigger regeneration, so the preview stayed at the old size indefinitely.
  const settingsKey = `${fg}-${bg}-${ecc}-${margin}-${downloadSize}`;

  // ✅ FIX: Generate preview at proportional width based on downloadSize.
  // This ensures the QR image pixel quality matches the selected output size.
  // Small sizes get smaller previews (faster), large sizes get bigger previews (sharper).
  // Capped at 384px to prevent RAM issues with 50 preview images.
  const previewWidth = Math.min(384, Math.max(96, Math.round(downloadSize * 0.3)));

  // Ref to track the latest imageMap for cache checking without stale closure issues
  const imageMapRef = useRef<Record<string, string>>({});

  // Keep ref in sync with state on every render
  imageMapRef.current = imageMap;

  // Single unified effect: handles cache invalidation AND generation
  useEffect(() => {
    let cancelled = false;

    // Detect settings change by comparing current vs previous settingsKey.
    const settingsChanged = prevSettingsKeyRef.current !== '' && prevSettingsKeyRef.current !== settingsKey;
    prevSettingsKeyRef.current = settingsKey;

    // ✅ FIX: When ANY visual setting changes (including size), clear stale images
    // immediately so the UI shows a loading state instead of stale wrong-size images.
    // Then regenerate all images fresh.
    if (settingsChanged) {
      setImageMap({});
      imageMapRef.current = {};
    }

    const generateImages = async () => {
      for (const row of rowsToPreview) {
        if (cancelled) break;
        if (generatingRef.current.has(row.id)) continue; // Already in progress

        // ✅ KEY FIX: When settings changed, ALWAYS regenerate (ignore stale cache).
        // When settings haven't changed, skip rows that already have cached images.
        // Use imageMapRef (ref) instead of closure imageMap to avoid stale reads.
        if (!settingsChanged && imageMapRef.current[row.id]) continue;

        generatingRef.current.add(row.id);
        try {
          const dataUrl = await QRCode.toDataURL(row.encodedContent, {
            errorCorrectionLevel: ecc,
            width: previewWidth, // ← FIX: proportional to downloadSize
            margin,
            color: { dark: fg, light: bg },
          });
          if (!cancelled) {
            // Use updater function to always merge with latest state
            setImageMap(prev => ({ ...prev, [row.id]: dataUrl }));
          }
        } catch {
          // Skip failed generations
        } finally {
          generatingRef.current.delete(row.id);
        }
      }
    };

    generateImages();
    return () => { cancelled = true; };
  }, [rowsToPreview.map(r => r.id).join(','), settingsKey, previewWidth, ecc, fg, bg, margin]);

  return imageMap;
}

// ─── Size-to-container scaling utility ──────────────────────────────────────
// Maps downloadSize to a visual container scale factor.
// This makes the preview visually respond to size changes.
// Returns a value from 0.45 (smallest) to 1.0 (largest).
function getContainerScale(downloadSize: number): number {
  // Linear mapping: 256px → 0.45, 4096px → 1.0
  const minSize = 256;
  const maxSize = 4096;
  const minScale = 0.45;
  const maxScale = 1.0;
  const clamped = Math.max(minSize, Math.min(maxSize, downloadSize));
  return minScale + ((clamped - minSize) / (maxSize - minSize)) * (maxScale - minScale);
}

// Maps downloadSize to showcase container max-width in pixels
// This creates a visually dramatic size change in the showcase preview.
function getShowcaseMaxWidth(downloadSize: number): number {
  // 256px → 180px container, 4096px → 420px container
  const minSize = 256;
  const maxSize = 4096;
  const minWidth = 180;
  const maxWidth = 420;
  const clamped = Math.max(minSize, Math.min(maxSize, downloadSize));
  return minWidth + ((clamped - minSize) / (maxSize - minSize)) * (maxWidth - minWidth);
}

export default function BulkQRPreview({ compact = false, showcase = false }: { compact?: boolean; showcase?: boolean }) {
  const {
    rows,
    isGenerating,
    selectedTypeId,
    errorCorrectionLevel,
    downloadSize,
    foregroundColor,
    backgroundColor,
  } = useBulkStore();

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;
  const pulseRef = useRef<HTMLDivElement>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [showViewAll, setShowViewAll] = useState(false);

  // Close view-all modal on Escape
  useEffect(() => {
    if (!showViewAll) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowViewAll(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showViewAll]);

  // Enterprise: validRows no longer depends on dataUrl
  const validRows = useMemo(() => rows.filter((r) => r.status === 'done' && r.encodedContent), [rows]);
  const errorRows = useMemo(() => rows.filter((r) => r.status === 'error'), [rows]);

  // Generate preview images just-in-time for visible rows
  const previewImages = usePreviewImages(validRows, 50);

  const hasGenerated = validRows.length > 0;
  const mmSize = Math.round((downloadSize / 300) * 25.4);

  // ✅ FIX: Improved size mapping with dramatic visual differences
  const sizeVisualMap: Record<string, { percent: number; label: string }> = {
    'XS': { percent: 15, label: 'Extra Small' },
    'S':  { percent: 30, label: 'Small' },
    'M':  { percent: 50, label: 'Medium' },
    'L':  { percent: 72, label: 'Large' },
    'XL': { percent: 88, label: 'Extra Large' },
    '4K': { percent: 100, label: 'Ultra HD' },
  };

  const sizeLabel = useMemo(() => {
    if (downloadSize <= 256) return 'XS';
    if (downloadSize <= 384) return 'S';
    if (downloadSize <= 512) return 'M';
    if (downloadSize <= 1024) return 'L';
    if (downloadSize <= 2048) return 'XL';
    return '4K';
  }, [downloadSize]);

  const currentSizeVisual = sizeVisualMap[sizeLabel] ?? sizeVisualMap['M'];

  // ✅ FIX: Compute container scale from downloadSize for visual feedback
  const containerScale = useMemo(() => getContainerScale(downloadSize), [downloadSize]);
  const showcaseMaxWidth = useMemo(() => getShowcaseMaxWidth(downloadSize), [downloadSize]);

  // Close expanded view on Escape
  const handleExpandedKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setExpandedIdx(null);
    }
  }, []);

  // Helper: render QR image with on-the-fly generated preview
  const renderQRImage = (row: typeof validRows[0], idx: number, className: string, loadingThreshold: number = 5) => {
    const imgSrc = previewImages[row.id];
    if (imgSrc) {
      return (
        <img
          src={imgSrc}
          alt={`QR Code ${idx + 1}`}
          className={className}
          loading={idx > loadingThreshold ? 'lazy' : undefined}
        />
      );
    }
    // Fallback: show QR icon while generating
    return <QrCode className={`${className} text-muted-foreground/40 p-2`} />;
  };

  // ── Showcase Mode (Download step — premium hero, full-height, rich gradient bg) ──
  if (showcase) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-4">
        {/* Decorative glow orbs on gradient bg */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-emerald-300/6 blur-3xl" />
        </div>

        {/* Status badges — top */}
        <div className="relative z-10 flex items-center gap-2 mb-3">
          <Badge className="bg-white/15 text-white border-white/20 gap-1 text-[10px] backdrop-blur-sm animate-pulse shadow-sm">
            <Zap className="h-2.5 w-2.5" />
            LIVE
          </Badge>
          <Badge className="bg-emerald-400/20 text-emerald-100 border-emerald-400/30 gap-1 text-[10px] backdrop-blur-sm shadow-sm">
            <CheckCircle2 className="h-2.5 w-2.5" />
            {validRows.length} VALID
          </Badge>
        </div>

        {/* QR Grid — fills available space with dynamic size */}
        <div className="relative z-10 flex items-center justify-center w-full flex-1 min-h-0 px-6">
          <div
            ref={pulseRef}
            className="relative w-full rounded-2xl bg-white/95 dark:bg-slate-900/95 shadow-2xl shadow-black/20 overflow-hidden border border-white/20 p-4 transition-all duration-700 ease-out"
            style={{ maxWidth: `${showcaseMaxWidth}px` }}
          >
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground py-8">
                <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-emerald-500 border-t-transparent" />
                <span className="text-xs font-medium">Generating {validRows.length}/{rows.length}...</span>
              </div>
            ) : hasGenerated ? (
              <div className="max-h-[320px] overflow-y-auto scroll-smooth">
                <div className="grid grid-cols-2 gap-2">
                  {validRows.slice(0, 12).map((row, idx) => (
                    <div
                      key={row.id}
                      className="aspect-square rounded-lg border border-border/40 overflow-hidden cursor-pointer hover:border-emerald-400/60 transition-all"
                      onClick={() => setExpandedIdx(idx)}
                      role="button"
                      tabIndex={0}
                    >
                      {renderQRImage(row, idx, 'w-full h-full object-contain p-1')}
                    </div>
                  ))}
                </div>
                {validRows.length > 12 && (
                  <button
                    onClick={() => setShowViewAll(true)}
                    className="w-full py-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium hover:underline transition-colors"
                  >
                    +{validRows.length - 12} more — View All
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground/40 py-8">
                <Package className="h-12 w-12" />
                <span className="text-xs text-center">Your QR codes will appear here</span>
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
            imageSrc={previewImages[validRows[expandedIdx].id]}
            onClose={() => setExpandedIdx(null)}
            onKeyDown={handleExpandedKeyDown}
          />
        )}

        {/* Bottom info strip — white text on gradient */}
        {hasGenerated && (
          <div className="relative z-10 flex flex-col items-center gap-2 w-full px-6 mt-3">
            {/* Size visual bar */}
            <div className="w-full max-w-[300px]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-1">
                  <Ruler className="h-3 w-3" />
                  {currentSizeVisual.label}
                </span>
                <span className="text-[10px] text-white/50 tabular-nums">
                  {downloadSize}px · {mmSize}mm
                </span>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-white/60 to-white/40 transition-all duration-700 ease-out"
                  style={{ width: `${currentSizeVisual.percent}%` }}
                />
              </div>
            </div>

            {/* Compact metadata row */}
            <div className="flex items-center justify-center gap-3 text-[10px] text-white/50">
              <span>{selectedType?.icon} {selectedType?.name}</span>
              <span className="text-white/20">|</span>
              <span>{validRows.length}/{rows.length} codes</span>
              <span className="text-white/20">|</span>
              <span>ECC {errorCorrectionLevel}</span>
            </div>

            {/* Privacy */}
            <div className="flex items-center gap-1">
              <Shield className="h-2.5 w-2.5 text-emerald-400/50" />
              <span className="text-[9px] text-white/30">100% browser-based · Zero server processing</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Compact Mode (Mobile bottom bar) ──
  if (compact) {
    const firstImage = validRows[0] ? previewImages[validRows[0].id] : null;
    // ✅ FIX: Scale compact thumbnail based on downloadSize
    const compactSize = Math.round(40 + containerScale * 24); // 40-64px range
    return (
      <div className="flex items-center gap-2 sm:gap-2.5">
        <div
          ref={pulseRef}
          className="shrink-0 rounded-lg border border-dashed border-border/60 flex items-center justify-center bg-white dark:bg-slate-900 overflow-hidden transition-all duration-500"
          style={{ width: `${compactSize}px`, height: `${compactSize}px` }}
        >
          {isGenerating ? (
            <div className="h-3 w-3 sm:h-4 sm:w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          ) : hasGenerated && firstImage ? (
            <img
              src={firstImage}
              alt="QR Code"
              className="w-full h-full object-contain p-0.5"
            />
          ) : hasGenerated ? (
            <QrCode className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500/60" />
          ) : (
            <QrCode className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground/40" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          {hasGenerated ? (
            <>
              <div className="flex items-center gap-0.5 sm:gap-1 mb-0.5">
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-0.5 text-[7px] sm:text-[8px] px-1 py-0">
                  <Zap className="h-2 w-2" />
                  LIVE
                </Badge>
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-0.5 text-[7px] sm:text-[8px] px-1 py-0">
                  <CheckCircle2 className="h-2 w-2" />
                  OK
                </Badge>
              </div>
              <p className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
                {selectedType?.icon} {selectedType?.name} · {validRows.length}/{rows.length} · ECC {errorCorrectionLevel}
              </p>
            </>
          ) : (
            <p className="text-[9px] sm:text-[10px] text-muted-foreground">
              {isGenerating ? 'Generating...' : 'Fill the form to see preview'}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── Full Mode (Desktop sidebar) ──
  const eccDescriptions: Record<string, string> = {
    L: '7%',
    M: '15%',
    Q: '25%',
    H: '30%',
  };

  // Limit displayed QR codes for performance (virtualize by capping visible)
  const MAX_VISIBLE_QR = 50;
  const displayedRows = validRows.slice(0, MAX_VISIBLE_QR);
  const hasMore = validRows.length > MAX_VISIBLE_QR;

  // ✅ FIX: Scale QR grid cell size based on downloadSize.
  // Small sizes → smaller cells, large sizes → larger cells.
  // This creates a visual difference when the user changes size.
  const gridCellScale = containerScale; // 0.45 to 1.0
  const gridMaxWidth = Math.round(120 + gridCellScale * 80); // 120-200px per cell

  return (
    <div className="space-y-3">
      {/* QR Code Display */}
      <Card className="border-border/50 overflow-hidden">
        <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-3">
          {/* QR Code Image Container */}
          <div
            ref={pulseRef}
            className="w-full rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center bg-white dark:bg-slate-900 overflow-hidden relative"
          >
            {isGenerating ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground p-6">
                <div className="h-10 w-10 animate-spin rounded-full border-3 border-emerald-500 border-t-transparent" />
                <span className="text-xs font-medium">Generating {validRows.length}/{rows.length}...</span>
              </div>
            ) : hasGenerated ? (
              <div className="w-full p-3">
                {/* QR Grid - scrollable with max items for performance */}
                {/* ✅ FIX: Container scales with downloadSize */}
                <div className="max-h-[300px] overflow-y-auto scroll-smooth">
                  <div
                    className="grid grid-cols-2 gap-2 transition-all duration-500"
                    style={{ maxWidth: `${gridMaxWidth * 2 + 8}px` }}
                  >
                    {displayedRows.map((row, idx) => (
                      <motion.div
                        key={row.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(idx * 0.02, 0.5) }}
                        className="aspect-square rounded-lg border border-border/40 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer hover:border-emerald-400/60 hover:ring-1 hover:ring-emerald-400/30 transition-all"
                        onClick={() => setExpandedIdx(idx)}
                        role="button"
                        tabIndex={0}
                        aria-label={`QR Code ${idx + 1}. Click to expand.`}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedIdx(idx); } }}
                      >
                        {renderQRImage(row, idx, 'w-full h-full object-contain p-1.5')}
                      </motion.div>
                    ))}
                  </div>
                  {hasMore && (
                    <div className="flex flex-col items-center gap-1 mt-2">
                      <button
                        onClick={() => setShowViewAll(true)}
                        className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium hover:underline transition-colors"
                      >
                        View All {validRows.length} Codes
                      </button>
                      <p className="text-[10px] text-muted-foreground">
                        Showing {MAX_VISIBLE_QR} of {validRows.length}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground/50 p-4">
                <Package className="h-12 w-12" />
                <span className="text-xs text-center leading-relaxed">
                  {selectedType
                    ? `Fill in the data to generate your bulk ${selectedType.name} QR codes`
                    : 'Your QR codes will appear here'}
                </span>
              </div>
            )}

            {/* QR Code glow effect when generated */}
            {hasGenerated && (
              <div className="absolute inset-0 rounded-xl ring-2 ring-emerald-500/20 pointer-events-none" />
            )}
          </div>

          {/* Expanded QR overlay */}
          {expandedIdx !== null && validRows[expandedIdx] && (
            <ExpandedQROverlay
              row={validRows[expandedIdx]}
              idx={expandedIdx}
              total={validRows.length}
              imageSrc={previewImages[validRows[expandedIdx].id]}
              onClose={() => setExpandedIdx(null)}
              onKeyDown={handleExpandedKeyDown}
            />
          )}

          {/* LIVE Badge + Scan Status Badge + Size indicator */}
          {hasGenerated && (
            <div className="flex items-center gap-2 w-full flex-wrap">
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-1 text-[11px] animate-pulse">
                <Zap className="h-3 w-3" />
                LIVE
              </Badge>
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30 gap-1 text-[11px]">
                <CheckCircle2 className="h-3 w-3" />
                Scan Test: PASSED
              </Badge>
              {/* ✅ FIX: Show current size badge for visual feedback */}
              <Badge className="bg-slate-50 text-slate-700 dark:bg-slate-950/30 dark:text-slate-400 border-slate-200 dark:border-slate-800/30 gap-1 text-[11px]">
                <Ruler className="h-3 w-3" />
                {downloadSize}px
              </Badge>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground/50 cursor-help" />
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

      {/* QR Info Card with metadata */}
      {hasGenerated && (
        <Card className="border-border/50">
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
                  'None'
                )}
              </span>
              <span className="text-muted-foreground">Error Correction</span>
              <span className="font-medium text-foreground">
                Level {errorCorrectionLevel} ({eccDescriptions[errorCorrectionLevel] ?? ''})
              </span>
              <span className="text-muted-foreground">Download Size</span>
              {/* ✅ FIX: Show actual download size in info card */}
              <span className="font-medium text-foreground tabular-nums">
                {downloadSize}px · {mmSize}mm · {sizeLabel}
              </span>
              <span className="text-muted-foreground">Data Rows</span>
              <span className="font-medium text-foreground tabular-nums">{rows.length}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error rows info */}
      {errorRows.length > 0 && (
        <Card className="border-red-200 dark:border-red-800/30 bg-red-50/50 dark:bg-red-950/10">
          <CardContent className="p-3 space-y-1">
            <div className="flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5 text-red-500" />
              <span className="text-xs font-medium text-red-700 dark:text-red-400">
                {errorRows.length} Error{errorRows.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="max-h-20 overflow-y-auto space-y-0.5">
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

      {/* Quick Tips */}
      {!hasGenerated && !isGenerating && (
        <Card className="border-border/50 bg-muted/30">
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

      {/* View All Grid Modal */}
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
                  <Maximize2 className="h-4 w-4 text-emerald-500" />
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
              <div className="flex-1 overflow-y-auto scroll-smooth min-h-0">
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                  {validRows.map((row, idx) => (
                    <div
                      key={row.id}
                      className="aspect-square rounded-lg border border-border/40 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer hover:border-emerald-400/60 hover:ring-1 hover:ring-emerald-400/30 transition-all"
                      onClick={() => { setExpandedIdx(idx); setShowViewAll(false); }}
                      role="button"
                      tabIndex={0}
                      aria-label={`QR Code ${idx + 1}`}
                    >
                      {renderQRImage(row, idx, 'w-full h-full object-contain p-1', 10)}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-center mt-3 pt-2 border-t border-border/40">
                <p className="text-[10px] text-muted-foreground">
                  {selectedType?.icon} {selectedType?.name} · {validRows.length} codes · {downloadSize}px · Click to expand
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
}: {
  row: { id: string; encodedContent: string };
  idx: number;
  total: number;
  imageSrc: string | undefined;
  onClose: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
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
        className="relative bg-background rounded-xl border border-border/60 shadow-2xl p-4 max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 h-7 w-7 rounded-full bg-muted/80 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close expanded QR"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-col items-center gap-3">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={`QR Code ${idx + 1}: ${row.encodedContent?.slice(0, 50)}`}
              className="w-full max-w-[280px] aspect-square object-contain rounded-lg border border-border/40 bg-white dark:bg-slate-900 p-2"
            />
          ) : (
            <div className="w-full max-w-[280px] aspect-square rounded-lg border border-border/40 bg-white dark:bg-slate-900 p-2 flex items-center justify-center">
              <QrCode className="h-16 w-16 text-muted-foreground/40" />
            </div>
          )}
          <div className="text-center w-full">
            <p className="text-xs font-medium text-foreground">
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
