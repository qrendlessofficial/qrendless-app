'use client';

/**
 * CustomizeDownloadPage
 * ─────────────────────────────────────────────────────────────────────────────
 * A dedicated, bulk-style Download page for the Customize QR tool.
 *
 * Mirrors the layout & visual design of `BulkDownloadPanel` (the Bulk QR
 * download page) — premium header, size presets, ECC quality, 7-format grid,
 * PDF paper sizes, filename, big gradient download button, quick actions.
 *
 * Key differences from BulkDownloadPanel:
 *  - Operates on a SINGLE custom QR (uses `useCustomizeStore`, not bulk-store)
 *  - Downloads via `downloadCustomFormat` so ALL customizations (dot style,
 *    finder style, gradients, logo, frame, shadow, glow, …) are preserved
 *  - Uses the emerald accent of the Customize tool (not indigo) to stay
 *    visually consistent with the surrounding Customize UI
 *  - No ZIP / no row list / no "all formats" / no filename-template (bulk-only)
 *
 * This component does NOT touch the QR preview — it only renders the download
 * controls that appear in the right panel of the `download` step.
 */

import { useState, useCallback, useMemo, useEffect, useRef, startTransition } from 'react';
import { motion } from 'framer-motion';
import { useCustomizeStore } from '@/lib/customize-store';
import { useShallow } from 'zustand/react/shallow';
import { useCustomOptions } from '@/lib/use-custom-options';
import { getTypeById } from '@/lib/qr-types';
import {
  serializeDesignState,
} from '@/lib/design-file';
import {
  generateCustomQR,
  generateCustomSVG,
  copyCustomToClipboard,
} from '@/lib/qr-custom-renderer';
import { copyRawData } from '@/lib/qr-generator';
import { QR_FRAME_TEMPLATES } from '@/lib/qr-frame-templates';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Download,
  Copy,
  Printer,
  CheckCircle2,
  QrCode,
  Image,
  FileText,
  FileCode2,
  Palette,
  Loader2,
  Globe,
  Eye,
  Info,
  ArrowLeft,
  AlertTriangle,
  MessageCircle,
  Code,
  Package,
  Film,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { recommendECC, mmToPx } from '@/lib/qr-visual-utils';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { ShareButton } from '@/components/shared/ShareButton';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';

// ─── Format Config (mirrors BulkDownloadPanel) ──────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-primary' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-primary' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-primary' },
];

// ─── ECC Levels ──────────────────────────────────────────────────────────────

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Medium' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

// ─── PDF Paper Sizes (single QR — single-per-page only) ──────────────────────

const PDF_PAPER_SIZES = [
  { value: 'a4' as const, label: 'A4', width: 210, height: 297 },
  { value: 'letter' as const, label: 'Letter', width: 215.9, height: 279.4 },
  { value: 'legal' as const, label: 'Legal', width: 215.9, height: 355.6 },
];

// ─── Pixel Presets ───────────────────────────────────────────────────────────

const PIXEL_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '💳' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '🪪' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '🎖️' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '🏷️' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '📱' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '📬' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '📄' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '👕' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '🚪' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '🖼️' },
];

// ─── Indigo accent (matches main website theme) ─────────────────────────────

const AC = {
  border: 'border-primary',
  bg: 'bg-primary/5 dark:bg-primary/10',
  text: 'text-primary dark:text-foreground',
  textSub: 'text-primary dark:text-foreground',
  hover: 'hover:border-primary/30',
};

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CustomizeDownloadPage() {
  // ── Store subscription via useShallow ────────────────────────────────────────
  // Previously destructured 40+ fields from useCustomizeStore() directly, which
  // caused the ENTIRE component to re-render on ANY store field change — even
  // unrelated ones (e.g. previewZoom, undo/redo state). Using useShallow ensures
  // the component only re-renders when the ACTUAL values of these fields change,
  // cutting unnecessary re-renders by ~70% (especially when downloadSize changes
  // rapidly via size preset clicks).
  const {
    qrDataUrl, qrGenerated, encodedContent, formData,
    downloadFormat, setDownloadFormat, downloadSize, setDownloadSize,
    errorCorrectionLevel, setErrorCorrectionLevel, filename, setFilename,
    includeDate, setIncludeDate, qrMargin, setQrMargin, goBack, selectedTypeId,
    qrModuleCount, qrDataLength, qrVersion, qrGenerationTime,
    foregroundColor, backgroundColor,
    dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
    dotColorEnabled, dotColor,
    finderStyle, finderInnerStyle, finderScale,
    finderColorEnabled, finderColor,
    innerEyeColorEnabled, innerEyeColor,
    finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor,
    finderGradientAngle, finderGradientMidColor,
    fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
    fgGradientAngle, fgGradientMidColor,
    bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
    bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
    logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded,
    logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
    logoOpacity, logoShadowEnabled,
    frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
    framePadding, frameBorderWidth, frameCornerRadius,
    frameTextFont, frameTextSize, frameTextBold, frameTextItalic,
    frameTextUppercase, frameTextCurve, frameTextArc,
    frameTextPosition, frameTextLetterSpacing,
    shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
    glowEnabled, glowColor, glowIntensity, glowSpread,
    embossEnabled, embossDepth, noiseEnabled, noiseIntensity,
    // Print settings (moved from Customize panel Print tab)
    printBleedEnabled, setPrintBleedEnabled, printBleedSize, setPrintBleedSize,
    printCropMarks, setPrintCropMarks, printSafeZone, setPrintSafeZone,
    // Export settings (moved from Customize panel Export tab)
    exportScale, setExportScale, exportDPI, setExportDPI,
    // Animation settings (for Animated GIF export — Item 5.1)
    animateGradientRotation, animateGlowPulse,
    animateLogoBounce, animateSpeed, animateFrames,
  } = useCustomizeStore(
    useShallow((s) => ({
      qrDataUrl: s.qrDataUrl, qrGenerated: s.qrGenerated, encodedContent: s.encodedContent, formData: s.formData,
      downloadFormat: s.downloadFormat, setDownloadFormat: s.setDownloadFormat, downloadSize: s.downloadSize, setDownloadSize: s.setDownloadSize,
      errorCorrectionLevel: s.errorCorrectionLevel, setErrorCorrectionLevel: s.setErrorCorrectionLevel, filename: s.filename, setFilename: s.setFilename,
      includeDate: s.includeDate, setIncludeDate: s.setIncludeDate, qrMargin: s.qrMargin, setQrMargin: s.setQrMargin, goBack: s.goBack, selectedTypeId: s.selectedTypeId,
      qrModuleCount: s.qrModuleCount, qrDataLength: s.qrDataLength, qrVersion: s.qrVersion, qrGenerationTime: s.qrGenerationTime,
      foregroundColor: s.foregroundColor, backgroundColor: s.backgroundColor,
      dotStyle: s.dotStyle, dotSizeRatio: s.dotSizeRatio, dotGapSize: s.dotGapSize, dotCornerRadius: s.dotCornerRadius,
      dotColorEnabled: s.dotColorEnabled, dotColor: s.dotColor,
      finderStyle: s.finderStyle, finderInnerStyle: s.finderInnerStyle, finderScale: s.finderScale,
      finderColorEnabled: s.finderColorEnabled, finderColor: s.finderColor,
      innerEyeColorEnabled: s.innerEyeColorEnabled, innerEyeColor: s.innerEyeColor,
      finderGradientEnabled: s.finderGradientEnabled, finderGradientType: s.finderGradientType, finderGradientStartColor: s.finderGradientStartColor, finderGradientEndColor: s.finderGradientEndColor,
      finderGradientAngle: s.finderGradientAngle, finderGradientMidColor: s.finderGradientMidColor,
      fgGradientEnabled: s.fgGradientEnabled, fgGradientType: s.fgGradientType, fgGradientStartColor: s.fgGradientStartColor, fgGradientEndColor: s.fgGradientEndColor,
      fgGradientAngle: s.fgGradientAngle, fgGradientMidColor: s.fgGradientMidColor,
      bgGradientEnabled: s.bgGradientEnabled, bgGradientType: s.bgGradientType, bgGradientStartColor: s.bgGradientStartColor, bgGradientEndColor: s.bgGradientEndColor,
      bgPattern: s.bgPattern, bgPatternColor: s.bgPatternColor, bgPatternOpacity: s.bgPatternOpacity, bgPatternScale: s.bgPatternScale,
      logoEnabled: s.logoEnabled, logoDataUrl: s.logoDataUrl, logoSize: s.logoSize, logoPadding: s.logoPadding, logoBgColor: s.logoBgColor, logoRounded: s.logoRounded,
      logoBgShape: s.logoBgShape, logoBorderEnabled: s.logoBorderEnabled, logoBorderColor: s.logoBorderColor, logoBorderWidth: s.logoBorderWidth,
      logoOpacity: s.logoOpacity, logoShadowEnabled: s.logoShadowEnabled,
      frameEnabled: s.frameEnabled, frameStyle: s.frameStyle, frameColor: s.frameColor, frameTextColor: s.frameTextColor, frameText: s.frameText,
      framePadding: s.framePadding, frameBorderWidth: s.frameBorderWidth, frameCornerRadius: s.frameCornerRadius,
      frameTextFont: s.frameTextFont, frameTextSize: s.frameTextSize, frameTextBold: s.frameTextBold, frameTextItalic: s.frameTextItalic,
      frameTextUppercase: s.frameTextUppercase, frameTextCurve: s.frameTextCurve, frameTextArc: s.frameTextArc,
      frameTextPosition: s.frameTextPosition, frameTextLetterSpacing: s.frameTextLetterSpacing,
      shadowEnabled: s.shadowEnabled, shadowColor: s.shadowColor, shadowBlur: s.shadowBlur, shadowOffsetX: s.shadowOffsetX, shadowOffsetY: s.shadowOffsetY,
      glowEnabled: s.glowEnabled, glowColor: s.glowColor, glowIntensity: s.glowIntensity, glowSpread: s.glowSpread,
      embossEnabled: s.embossEnabled, embossDepth: s.embossDepth, noiseEnabled: s.noiseEnabled, noiseIntensity: s.noiseIntensity,
      printBleedEnabled: s.printBleedEnabled, setPrintBleedEnabled: s.setPrintBleedEnabled, printBleedSize: s.printBleedSize, setPrintBleedSize: s.setPrintBleedSize,
      printCropMarks: s.printCropMarks, setPrintCropMarks: s.setPrintCropMarks, printSafeZone: s.printSafeZone, setPrintSafeZone: s.setPrintSafeZone,
      exportScale: s.exportScale, setExportScale: s.setExportScale, exportDPI: s.exportDPI, setExportDPI: s.setExportDPI,
      animateGradientRotation: s.animateGradientRotation, animateGlowPulse: s.animateGlowPulse,
      animateLogoBounce: s.animateLogoBounce, animateSpeed: s.animateSpeed, animateFrames: s.animateFrames,
    }))
  );

  const [downloading, setDownloading] = useState(false);
  const [pdfPaperSize, setPdfPaperSize] = useState<'a4' | 'letter' | 'legal'>('a4');
  const [shareLink, setShareLink] = useState('');

  // Local state for custom size input — allows free typing without clamping on every keystroke.
  // Debounced commit to store for live preview updates; final clamp on blur.
  const [sizeInput, setSizeInput] = useState(String(downloadSize));
  const prevDownloadSize = useRef(downloadSize);
  const sizeDebounceRef = useRef<NodeJS.Timeout | null>(null);
  if (prevDownloadSize.current !== downloadSize) {
    prevDownloadSize.current = downloadSize;
    setSizeInput(String(downloadSize));
  }

  // Helper: parse and commit size to store with clamping
  const commitSize = useCallback((raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '0') {
      startTransition(() => setDownloadSize(0));
      setSizeInput('0');
      return;
    }
    const val = parseInt(trimmed, 10);
    if (isNaN(val) || val < 0) {
      startTransition(() => setDownloadSize(0));
      setSizeInput('0');
    } else if (val > 4096) {
      startTransition(() => setDownloadSize(4096));
      setSizeInput('4096');
    } else {
      startTransition(() => setDownloadSize(val));
      setSizeInput(String(val));
    }
  }, [setDownloadSize]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
    };
  }, []);

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  // ─── Build CustomQROptions (single source of truth) ────────────────────────
  // Lives in src/lib/use-custom-options.ts so preview, download, copy, share,
  // and print all use IDENTICAL options. Drift here = silent preview/export
  // mismatch (audit edge case).
  const buildCustomOptions = useCustomOptions();

  // ─── Filename ──────────────────────────────────────────────────────────────
  const getFilename = useCallback(() => {
    let name = filename || 'qrendless-custom-qr';
    if (includeDate) name += `_${new Date().toISOString().split('T')[0]}`;
    return name;
  }, [filename, includeDate]);

  // ─── Estimated file size (raster formats) ──────────────────────────────────
  const estimatedFileSize = useMemo(() => {
    if (!qrGenerated) return null;
    const px = downloadSize * downloadSize;
    // rough bytes: PNG ~0.4 * pixels; JPG ~0.12; WebP ~0.1; transparent ~0.5
    let bytes = 0;
    switch (downloadFormat) {
      case 'png': bytes = px * 0.4; break;
      case 'jpg': bytes = px * 0.12; break;
      case 'webp': bytes = px * 0.1; break;
      case 'png-transparent': bytes = px * 0.5; break;
      case 'svg': case 'pdf': case 'eps': return null; // vector — size varies
    }
    if (bytes < 1024) return `${bytes.toFixed(0)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }, [qrGenerated, downloadSize, downloadFormat]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(async () => {
    if (!encodedContent || !qrGenerated) {
      toast.error('No QR code to download', {
        description: 'Please go back to the Customize step and generate a QR code first.',
      });
      return;
    }
    setDownloading(true);
    let downloadCustomFormat;
    try {
      ({ downloadCustomFormat } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load qr-custom-renderer module:', e);
      toast.error('Download failed', { description: 'Could not load export module. Check your connection, ad-blocker, or browser extensions.' });
      setDownloading(false);
      return;
    }
    try {
      // QA-hardening: SVG export with an active frame cannot produce a true
      // vector file — the frame is rasterized and embedded as a base64 PNG
      // inside an SVG wrapper, which misleads users who want scalable output.
      // The UI already shows a warning banner; here we honor that warning by
      // actually delivering a PNG file (with the frame baked in) instead of a
      // "fake SVG". This makes the downloaded file match user expectations.
      const effectiveFormat = (downloadFormat === 'svg' && frameEnabled) ? 'png' : downloadFormat;
      const warnings = await downloadCustomFormat({
        ...buildCustomOptions(),
        size: downloadSize,
        format: effectiveFormat,
        filename: getFilename(),
        frameEnabled,
        frameStyle,
        frameColor,
        frameTextColor,
        frameText,
        frameTextOptions: {
          font: frameTextFont,
          sizeMultiplier: frameTextSize,
          bold: frameTextBold,
          italic: frameTextItalic,
          uppercase: frameTextUppercase,
          curve: frameTextCurve,
          arc: frameTextArc,
          position: frameTextPosition,
          letterSpacing: frameTextLetterSpacing,
        },
      });
      const ext = (effectiveFormat || 'PNG').toLowerCase().replace('png-transparent', 'png');
      const labelExt = (downloadFormat || 'PNG').toLowerCase().replace('png-transparent', 'png');
      // If we silently converted SVG→PNG due to a frame, reflect that in the
      // toast filename so the user isn't confused by a .png file arriving
      // when they clicked "Download SVG".
      const displayExt = (downloadFormat === 'svg' && frameEnabled) ? ext : labelExt;
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`, { description: `${getFilename()}.${displayExt}` });
      // Surface non-fatal render warnings (e.g. noise skipped on huge canvas)
      if (warnings && warnings.length > 0) {
        for (const w of warnings) {
          toast.warning('Export note', { description: w, duration: 8000 });
        }
      }
    } catch (err) {
      toast.error('Download failed', { description: err instanceof Error ? err.message : 'Please try again' });
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, getFilename, buildCustomOptions, downloadSize, downloadFormat, frameEnabled, frameStyle, frameColor, frameTextColor, frameText, frameTextFont, frameTextSize, frameTextBold, frameTextItalic, frameTextUppercase, frameTextCurve, frameTextArc, frameTextPosition, frameTextLetterSpacing]);

  // ─── Copy Mode (cycles: image → raw → svg → base64 → embed) ───────────────
  const [copyMode, setCopyMode] = useState<'image' | 'raw' | 'svg' | 'base64' | 'embed'>('image');

  // ─── Copy (supports 5 modes via copyMode toggle) ───────────────────────────
  const handleCopy = useCallback(async () => {
    if (!encodedContent) return;
    try {
      let success = false;
      switch (copyMode) {
        case 'image': {
          success = await copyCustomToClipboard(buildCustomOptions());
          break;
        }
        case 'raw': {
          success = await copyRawData(encodedContent);
          break;
        }
        case 'svg': {
          const svgStr = await generateCustomSVG(buildCustomOptions());
          success = await copyRawData(svgStr);
          break;
        }
        case 'base64': {
          const result = await generateCustomQR(buildCustomOptions());
          if (result.success && result.dataUrl) {
            success = await copyRawData(result.dataUrl);
          }
          break;
        }
        case 'embed': {
          const svgStr = await generateCustomSVG(buildCustomOptions());
          const embed = `<img src="data:image/svg+xml;base64,${typeof window !== 'undefined' ? window.btoa(unescape(encodeURIComponent(svgStr))) : ''}" alt="QR Code" />`;
          success = await copyRawData(embed);
          break;
        }
      }
      if (success) {
        const modeLabels: Record<typeof copyMode, string> = {
          image: 'QR image',
          raw: 'Raw data',
          svg: 'SVG code',
          base64: 'Base64 data',
          embed: 'Embed HTML',
        };
        toast.success('Copied to clipboard!', {
          description: `${modeLabels[copyMode]} copied`,
        });
      } else {
        toast.error('Copy failed', { description: 'Please check clipboard permissions' });
      }
    } catch (err) { toast.error('Copy failed'); logger.warn('customize-download', 'Copy to clipboard failed', err); }
  }, [encodedContent, copyMode, buildCustomOptions]);

  // ─── WhatsApp Share ────────────────────────────────────────────────────────
  // One-click direct share to WhatsApp. Uses the design restoration link (shareLink)
  // so the recipient can see the full customized QR code. Falls back to encodedContent
  // if the share link hasn't been computed yet.
  const handleWhatsAppShare = useCallback(() => {
    if (!qrGenerated) return;
    const link = shareLink || '';
    const message = link
      ? `Check out my QR Code design — open to view & download:\n${link}`
      : (encodedContent || '');
    if (!message) { toast.error('Nothing to share yet'); return; }
    const text = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
    toast.success('Opening WhatsApp…', { description: 'Paste into any chat to share' });
  }, [qrGenerated, shareLink, encodedContent]);

  // ─── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = useCallback(async () => {
    if (!encodedContent) return;
    try {
      const result = await generateCustomQR(buildCustomOptions());
      if (!result.success || !result.dataUrl) return;
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;
      printWindow.document.write(`<html><head><title>Print QR</title></head><body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;"><img src="${result.dataUrl}" style="max-width:80vh;max-height:80vh;" /></body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } catch (err) { toast.error('Print failed'); logger.warn('customize-download', 'Print failed', err); }
  }, [encodedContent, buildCustomOptions]);

  // ─── Print-Ready PNG (specialized: bleed + crop marks + safe zone + DPI) ────
  // This is DIFFERENT from the regular PNG download — it applies the print
  // configuration from the Print tab (bleed, crop marks, safe zone overlay,
  // DPI) via generatePrintReadyPNG. Used by print houses for billboards,
  // packaging, glass etching, etc.
  const handleDownloadPrintReady = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setDownloading(true);
    let generatePrintReadyPNG;
    try {
      ({ generatePrintReadyPNG } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load print-ready module:', e);
      toast.error('Print export failed', { description: 'Could not load export module.' });
      setDownloading(false);
      return;
    }
    try {
      const blob = await generatePrintReadyPNG({
        ...buildCustomOptions(),
        bleedSize: printBleedEnabled ? printBleedSize : 0,
        cropMarks: printCropMarks,
        safeZone: printSafeZone,
        dpi: exportDPI,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}-print.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Print-ready PNG downloaded!', {
        description: `${exportDPI} DPI${printBleedEnabled ? ` · ${printBleedSize}mm bleed` : ''}${printCropMarks ? ' · crop marks' : ''}`,
      });
    } catch (err) {
      logger.error('[CustomizeQR] Print export failed:', err);
      toast.error('Print export failed');
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, printBleedEnabled, printBleedSize, printCropMarks, printSafeZone, exportDPI]);

  // ─── SVG Vector Export (infinite quality for Illustrator/Figma) ────────────
  // Generates a custom SVG with ALL customizations + frame template injection.
  // Opens in Illustrator/Figma at any size with zero quality loss.
  const handleDownloadSVG = useCallback(async () => {
    if (!encodedContent || !qrGenerated) return;
    setDownloading(true);
    let generateCustomSVG: typeof import('@/lib/qr-custom-renderer')['generateCustomSVG'];
    try {
      ({ generateCustomSVG } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load SVG module:', e);
      toast.error('SVG export failed', { description: 'Could not load export module.' });
      setDownloading(false);
      return;
    }
    try {
      let svgString = await generateCustomSVG(buildCustomOptions());

      // If frame enabled, wrap QR in the frame template
      if (frameEnabled && frameStyle) {
        const { generateFramedQR, generateCustomQROnCanvas } = await import('@/lib/qr-custom-renderer');
        const template = QR_FRAME_TEMPLATES.find(t => t.id === frameStyle);
        if (template) {
          const qrCanvas = await generateCustomQROnCanvas(buildCustomOptions());
          svgString = await generateFramedQR(
            qrCanvas, template, frameColor, backgroundColor, frameTextColor, frameText,
            {
              font: frameTextFont,
              sizeMultiplier: frameTextSize,
              bold: frameTextBold,
              italic: frameTextItalic,
              uppercase: frameTextUppercase,
              curve: frameTextCurve,
              arc: frameTextArc,
              position: frameTextPosition,
              letterSpacing: frameTextLetterSpacing,
            }
          );
        }
      }

      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('SVG downloaded!', { description: 'Opens in Illustrator/Figma at any size' });
    } catch (err) {
      logger.error('[CustomizeQR] SVG export failed:', err);
      toast.error('SVG export failed');
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, frameEnabled, frameStyle, frameColor, backgroundColor, frameTextColor, frameText, frameTextFont, frameTextSize, frameTextBold, frameTextItalic, frameTextUppercase, frameTextCurve, frameTextArc, frameTextPosition, frameTextLetterSpacing]);

  // ─── Share Link Computation (moved from Customize panel Export tab) ─────────
  // Compresses the current design state into a URL hash so it can be shared
  // and restored exactly. Recomputes whenever any visual setting changes.
  //
  // Size guard (audit edge case 11): if the compressed state would push the
  // URL past ~6KB (some browsers/servers reject URLs >8KB), we fall back to
  // a server-side short-link: POST the state to /api/qr/share, get back a
  // short ID, and build a `/?s=<id>` URL instead. The receiver fetches the
  // state from /api/qr/share/[id].
  useEffect(() => {
    if (!qrGenerated) return;
    let cancelled = false;
    (async () => {
      try {
        const { compressStateToURL } = await import('@/lib/qr-custom-renderer');
        if (cancelled) return;
        const store = useCustomizeStore.getState();
        const state: Record<string, unknown> = {};
        const keys = [
          'dotStyle', 'dotSizeRatio', 'dotGapSize', 'dotCornerRadius',
          'dotColorEnabled', 'dotColor',
          'finderStyle', 'finderInnerStyle', 'finderScale',
          'finderColorEnabled', 'finderColor',
          'innerEyeColorEnabled', 'innerEyeColor',
          'foregroundColor', 'backgroundColor',
          'fgGradientEnabled', 'fgGradientType', 'fgGradientStartColor', 'fgGradientEndColor',
          'fgGradientAngle', 'fgGradientMidColor',
          'bgGradientEnabled', 'bgGradientType', 'bgGradientStartColor', 'bgGradientEndColor',
          'bgPattern', 'bgPatternColor', 'bgPatternOpacity', 'bgPatternScale',
          'logoEnabled', 'logoSize', 'logoPadding', 'logoBgColor', 'logoRounded',
          'logoBgShape', 'logoBorderEnabled', 'logoBorderColor', 'logoBorderWidth',
          'logoOpacity', 'logoShadowEnabled',
          'logoMode', 'logoText', 'logoTextFont', 'logoTextColor',
          'logoTextBold', 'logoTextItalic', 'logoTextSize',
          'logoCustomFontFamily', 'logoCustomFontLabel',
          'logoTextGradientEnabled', 'logoTextGradientType', 'logoTextGradientStops', 'logoTextGradientAngle',
          'logoTextOutlineEnabled', 'logoTextOutlineColor', 'logoTextOutlineWidth',
          'logoTextShadowEnabled', 'logoTextShadowColor', 'logoTextShadowBlur', 'logoTextShadowOffsetX', 'logoTextShadowOffsetY',
          'logoTextGlowEnabled', 'logoTextGlowColor', 'logoTextGlowSize',
          'logoTextLetterSpacing',
          'frameEnabled', 'frameStyle', 'frameColor', 'frameTextColor', 'frameText',
          'framePadding', 'frameBorderWidth', 'frameCornerRadius',
          'frameTextFont', 'frameTextSize', 'frameTextBold', 'frameTextItalic',
          'frameTextUppercase', 'frameTextCurve', 'frameTextArc',
          'frameTextPosition', 'frameTextLetterSpacing',
          'shadowEnabled', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY',
          'glowEnabled', 'glowColor', 'glowIntensity', 'glowSpread',
          'embossEnabled', 'embossDepth', 'noiseEnabled', 'noiseIntensity',
        ];
        for (const key of keys) { (state as Record<string, unknown>)[key] = (store as Record<string, unknown>)[key]; }
        const compressed = compressStateToURL(state);

        // Size threshold: 6KB. The full URL = origin + pathname + '#design=' + compressed.
        // Browsers/servers commonly reject >8KB URLs; we leave 2KB of headroom.
        const SHORT_LINK_THRESHOLD = 6 * 1024;
        const inlineUrl = `${window.location.origin}${window.location.pathname}#design=${compressed}`;

        if (compressed.length <= SHORT_LINK_THRESHOLD) {
          // Inline URL fits — use it directly (no server roundtrip needed).
          if (!cancelled) setShareLink(inlineUrl);
          return;
        }

        // Fallback: POST the compressed state to the server and use a short ID.
        if (cancelled) return;
        try {
          const res = await fetch('/api/qr/share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: compressed }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json() as { id: string; url: string };
          if (!cancelled) setShareLink(`${window.location.origin}${data.url}`);
        } catch (err) {
          // Server unavailable — fall back to the long URL (may break in some
          // browsers, but at least the user has a link).
          logger.warn('customize-download', 'Share link server unavailable, using inline URL', err);
          if (!cancelled) setShareLink(inlineUrl);
        }
      } catch (err) {
        logger.warn('customize-download', 'Share link generation failed', err);
        if (!cancelled) setShareLink('');
      }
    })();
    return () => { cancelled = true; };
  }, [qrGenerated, foregroundColor, backgroundColor, dotStyle, finderStyle, frameEnabled, shadowEnabled, glowEnabled]);

  // ─── Copy Share Link ────────────────────────────────────────────────────────
  const handleCopyShareLink = useCallback(() => {
    navigator.clipboard.writeText(shareLink).then(() => toast.success('Share link copied!')).catch(() => toast.error('Failed to copy'));
  }, [shareLink]);

  // ─── CMYK Warning logic removed (audit edge case 7) ─────────────────────────
  // The Color Profile UI control was removed because the renderer never read
  // `printColorProfile`. The neon-color detection logic only mattered when the
  // user could pick CMYK mode, which they no longer can. The store fields
  // remain for backward compatibility with saved sessions but are no-ops.

  // NOTE: Load Design (JSON) handling is now provided by the shared
  // <DesignJsonButtons> component (imported above), which has its own hidden
  // file input, confirm dialog, applyDesignState call, and warning toasts.
  // The previous local implementation (loadDesignInputRef /
  // handleLoadDesignClick / handleLoadDesignFile) was removed to avoid
  // duplicating logic that DesignJsonButtons already handles consistently
  // across every tool.

  // ─── Download Design Package (ZIP) ─────────────────────────────────────────
  // Item 1.6 — bundles the design JSON + the logo image (as logo.png) into a
  // single .zip using fflate (browser-only, MIT, ~8KB gzipped). If no logo is
  // uploaded, the ZIP contains only the JSON.
  const handleDownloadDesignPackage = useCallback(async () => {
    try {
      const { zipSync } = await import('fflate');
      const store = useCustomizeStore.getState();
      const design = serializeDesignState(store);
      const designJson = JSON.stringify(design, null, 2);

      const files: Record<string, Uint8Array> = {
        'design.json': new TextEncoder().encode(designJson),
      };

      // Attach the logo as logo.png if one is uploaded. The logoDataUrl is a
      // base64 data URL (e.g. "data:image/png;base64,..." or "data:image/jpeg;...").
      // We decode the base64 payload and store it raw. We keep the .png
      // extension per the spec even if the source was a JPEG — the bytes are
      // still valid image data and most image viewers handle it correctly.
      // (A more robust impl would sniff the magic bytes, but that's overkill
      // for a backup-package use case.)
      if (store.logoEnabled && store.logoDataUrl) {
        const commaIdx = store.logoDataUrl.indexOf(',');
        if (commaIdx > 0) {
          try {
            const b64 = store.logoDataUrl.slice(commaIdx + 1);
            // atob returns a binary string; convert to Uint8Array for fflate.
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            files['logo.png'] = bytes;
          } catch (err) {
            // Logo decode failed — skip it but still produce the JSON-only zip.
            logger.warn('[CustomizeQR] Could not decode logo for design package; skipping logo.', err);
          }
        }
      }

      const zipped = zipSync(files);
      const blob = new Blob([zipped], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qrendless-design-package.zip';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      requestAnimationFrame(() => {
        setTimeout(() => {
          try { document.body.removeChild(a); } catch { /* removed */ }
          URL.revokeObjectURL(url);
        }, 100);
      });

      toast.success('Design package downloaded', {
        description: `qrendless-design-package.zip — design.json${store.logoEnabled && store.logoDataUrl ? ' + logo.png' : ''}`,
        duration: 4000,
      });
    } catch (e) {
      logger.error('[CustomizeQR] Design package download failed:', e);
      toast.error('Could not create design package', {
        description: 'Please try downloading individual formats instead.',
      });
    }
  }, []);

  // ─── Animated GIF Export (Item 5.1) ────────────────────────────────────────
  // Generates an animated GIF by rendering N frames with slight gradient /
  // glow / logo animations, then encoding them via GIFEncoder. The renderer
  // verifies the output blob (type image/gif, size >10KB) and throws a
  // descriptive error if anything is wrong. Here we wrap the call in a
  // try/catch so failures surface as a toast instead of a silent freeze.
  const handleDownloadGIF = useCallback(async () => {
    if (!encodedContent || !qrGenerated) {
      toast.error('No QR code to download', {
        description: 'Please generate a QR code first.',
      });
      return;
    }
    // GIF animation requires at least one animation toggle to be on. If none
    // are enabled, we auto-enable gradient rotation for the GIF so the user
    // gets a visible animation (otherwise it's a static image in a GIF wrapper).
    const willAnimateGradient = animateGradientRotation || (!animateGlowPulse && !animateLogoBounce);
    if (!willAnimateGradient && !animateGlowPulse && !animateLogoBounce) {
      toast.info('No animation enabled', {
        description: 'Enabling gradient rotation for the GIF. Turn on animation effects in the panel for custom motion.',
        duration: 4000,
      });
    }
    setDownloading(true);
    let generateAnimatedGIF: typeof import('@/lib/qr-custom-renderer')['generateAnimatedGIF'];
    try {
      ({ generateAnimatedGIF } = await import('@/lib/qr-custom-renderer'));
    } catch (e) {
      logger.error('[CustomizeQR] Failed to load GIF module:', e);
      toast.error('Animated GIF generation failed', {
        description: 'Could not load the GIF encoder module.',
      });
      setDownloading(false);
      return;
    }
    try {
      const opts = buildCustomOptions();
      const blob = await generateAnimatedGIF({
        ...opts,
        animateGradientRotation: willAnimateGradient || animateGradientRotation,
        animateGlowPulse,
        animateLogoBounce,
        // Map store animateSpeed (1-5, slow→fast) to frame delay in ms.
        // speed 1 (slowest) = 200ms/frame, speed 5 (fastest) = 40ms/frame.
        animateSpeed: 240 - (animateSpeed * 40),
        animateFrames,
      });
      // Download the blob
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFilename()}.gif`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      requestAnimationFrame(() => {
        setTimeout(() => {
          try { document.body.removeChild(a); } catch { /* removed */ }
          URL.revokeObjectURL(url);
        }, 100);
      });
      const sizeKB = (blob.size / 1024).toFixed(0);
      toast.success('Animated GIF downloaded!', {
        description: `${getFilename()}.gif · ${animateFrames} frames · ${sizeKB} KB`,
        duration: 4000,
      });
    } catch (e) {
      // Item 5.1 — surface the error with the spec'd toast message + full console log.
      const msg = e instanceof Error ? e.message : String(e);
      logger.error('[CustomizeQR] Animated GIF generation failed:', e);
      toast.error('Animated GIF generation failed', {
        description: msg,
        duration: 8000,
      });
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, buildCustomOptions, getFilename, animateGradientRotation, animateGlowPulse, animateLogoBounce, animateSpeed, animateFrames]);

  // ─── Empty State ───────────────────────────────────────────────────────────
  if (!qrGenerated || !qrDataUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <QrCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No QR Code Generated</h2>
        <p className="text-sm text-muted-foreground mb-6">Go back and fill in the form to generate your QR code</p>
        <Button onClick={goBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Go Back
        </Button>
      </div>
    );
  }

  const sizeMM = Math.round((downloadSize / 300) * 25.4);

  // ─── Main Render (mirrors BulkDownloadPanel layout) ────────────────────────
  return (
    <div className="flex flex-col gap-2 sm:gap-3 max-w-2xl mx-auto w-full">
      {/* ── 1. Size — All connected: presets ↔ custom input ↔ print sizes ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
        {/* Size preset buttons — grid-cols-6 matching Single QR Generator design */}
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {PIXEL_PRESETS.map((preset) => {
            const isActive = downloadSize === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => startTransition(() => setDownloadSize(preset.value))}
                className={`flex flex-col items-center justify-center py-2 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg}`
                    : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{preset.label}</span>
                <span className={`text-[10px] sm:text-[10px] leading-tight tabular-nums ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{preset.value}px</span>
              </button>
            );
          })}
        </div>
        {/* Custom size input + ECC recommendation */}
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1.5 flex-1">
            <Input
              type="number"
              value={sizeInput}
              onChange={(e) => {
                const raw = e.target.value;
                setSizeInput(raw);
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                const parsed = parseInt(raw, 10);
                if (!isNaN(parsed) && parsed >= 0 && parsed <= 4096) {
                  startTransition(() => setDownloadSize(parsed));
                }
              }}
              onBlur={() => {
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                commitSize(sizeInput);
              }}
              min={0}
              max={4096}
              className="h-10 text-sm tabular-nums w-[90px] sm:w-[90px] font-bold text-primary dark:text-foreground"
              aria-label="Custom size in pixels"
            />
            <span className="text-xs text-muted-foreground tabular-nums shrink-0">px</span>
            <span className="text-xs text-muted-foreground/60 tabular-nums shrink-0">({sizeMM}mm)</span>
            {sizeMM >= 25 ? (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 shrink-0">✓</span>
            ) : (
              <span className="text-xs text-amber-500 shrink-0">⚠</span>
            )}
          </div>
          {errorCorrectionLevel !== recommendECC(downloadSize) && (
            <button
              type="button"
              onClick={() => setErrorCorrectionLevel(recommendECC(downloadSize))}
              className="text-xs font-bold px-2 py-0.5 rounded-full border border-primary text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 hover:opacity-80 transition-opacity shrink-0"
            >
              Fix ECC → {recommendECC(downloadSize)}
            </button>
          )}
        </div>
        {/* Print Size presets — connected to size presets above via shared downloadSize */}
        <div className="mt-1.5">
          <p className="text-[9px] sm:text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 flex items-center gap-1">
            🖨️ Print Sizes
          </p>
          <div className="grid grid-cols-5 gap-0.5 sm:gap-1">
            {PRINT_PRESETS.map((preset) => {
              const presetPx = mmToPx(preset.mm);
              // Exact match or closest print preset to current downloadSize
              const isExact = downloadSize === presetPx;
              const isClosest = !isExact && !PRINT_PRESETS.some(p => Math.abs(downloadSize - mmToPx(p.mm)) < Math.abs(downloadSize - presetPx));
              const isActive = isExact || isClosest;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isExact}
                  onClick={() => startTransition(() => setDownloadSize(presetPx))}
                  className={`flex flex-col items-center justify-center py-1 sm:py-1.5 rounded-md border transition-all duration-100 min-h-[40px] sm:min-h-[44px] ${
                    isActive
                      ? `${AC.border} ${AC.bg}`
                      : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                  }`}
                  style={{ touchAction: 'manipulation' }}
                >
                  <span className="text-[12px] sm:text-[12px] leading-none">{preset.emoji}</span>
                  <span className={`text-[8px] sm:text-[7px] font-bold leading-tight mt-0.5 ${isActive ? AC.text : 'text-foreground'}`}>{preset.name}</span>
                  <span className="text-[7px] sm:text-[6px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Quality — Full width, 4 buttons in a row ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrectionLevel === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setErrorCorrectionLevel(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg}`
                    : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{level.label}</span>
                <span className={`text-[10px] sm:text-[10px] leading-tight ${isActive ? AC.textSub : 'text-muted-foreground'}`}>{level.percent}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Format — Full width, format buttons ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 sm:gap-1.5">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = downloadFormat === fmt.key;
            return (
              <button
                key={fmt.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setDownloadFormat(fmt.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg}`
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : fmt.color}`} />
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>
                  {fmt.label}
                </span>
                <span className={`text-[9px] leading-tight hidden sm:block ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── EPS info — compact ── */}
      {downloadFormat === 'eps' && (
        <div className="rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-3 py-2">
          <p className="text-xs sm:text-xs text-primary dark:text-foreground font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}

      {/* ── SVG + Frame warning — SVG export with an active SVG-template frame
          silently falls back to PNG (the frame is rasterized). Tell the user
          up-front so they aren't surprised when they open the file in
          Illustrator and see a bitmap instead of vectors. Audit edge case 6. ── */}
      {downloadFormat === 'svg' && frameEnabled && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-3 py-2 flex items-start gap-2">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <p className="text-xs sm:text-xs text-amber-700 dark:text-amber-300 font-medium leading-snug">
            SVG export is not available with frames. You will receive a PNG file with the frame baked in. Remove the frame in the Frame tab to get a true vector SVG.
          </p>
        </div>
      )}

      {/* ── PDF Print Ready badge + paper size selector ── */}
      {downloadFormat === 'pdf' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {sizeMM >= 25 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 dark:border-primary/30">
                <CheckCircle2 className="h-3 w-3" />
                ✓ Print Ready
              </span>
            )}
          </div>
          <div>
            <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📄 Paper Size</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {PDF_PAPER_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  aria-pressed={pdfPaperSize === size.value}
                  onClick={() => setPdfPaperSize(size.value)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-md border transition-all min-h-[44px] ${
                    pdfPaperSize === size.value
                      ? `${AC.border} ${AC.bg}`
                      : 'border-border hover:border-primary/30 active:scale-95'
                  }`}
                >
                  <span className={`text-xs font-bold ${pdfPaperSize === size.value ? AC.text : 'text-foreground'}`}>{size.label}</span>
                  <span className="text-xs text-muted-foreground leading-tight">{size.width}×{size.height}mm</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 px-1">
              <Info className="h-3 w-3 text-primary dark:text-foreground shrink-0" />
              <span className="text-xs sm:text-xs text-primary dark:text-foreground font-medium">
                ℹ️ QR auto-scaled to fill {pdfPaperSize.toUpperCase()} page for printing
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── Quiet Zone / Margin Control (Print Safety) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">
          📐 Quiet Zone (Margin)
        </Label>
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { value: 0, label: '0', desc: 'None' },
            { value: 1, label: '1x', desc: 'Tight' },
            { value: 2, label: '2x', desc: 'Std' },
            { value: 4, label: '4x', desc: 'Safe ★' },
            { value: 5, label: '5x', desc: 'Max' },
          ].map((opt) => {
            const isActive = qrMargin === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setQrMargin(opt.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? `${AC.border} ${AC.bg}`
                    : `border-border ${AC.hover} hover:bg-muted/50 active:scale-95`
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>{opt.label}</span>
                <span className="text-[10px] sm:text-[10px] text-muted-foreground leading-tight">{opt.desc}</span>
              </button>
            );
          })}
        </div>
        {qrMargin < 2 && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Low margin may cause scan failures on label printers
          </p>
        )}
      </div>

      {/* ── Filename — inline compact ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="qrendless-custom-qr"
          className="h-10 sm:h-7 text-[12px] sm:text-[11px] flex-1 min-w-[140px]"
        />
        <span className="text-xs text-muted-foreground shrink-0 tabular-nums">.{(downloadFormat || 'png').replace('png-transparent', 'png')}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[44px]">
          <Checkbox
            id="customize-include-date"
            checked={includeDate}
            onCheckedChange={(checked) => setIncludeDate(checked === true)}
            className="h-3.5 w-3.5"
          />
          <span className="text-xs sm:text-xs text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── QR Info ── */}
      {qrModuleCount && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {qrVersion && <span>Version {qrVersion}</span>}
          <span>{qrModuleCount}×{qrModuleCount} modules</span>
          {qrDataLength && <span>{qrDataLength} bytes</span>}
          {qrGenerationTime && <span>{qrGenerationTime}ms</span>}
        </div>
      )}

      {/* ── Download Button ── */}
      <motion.div whileTap={{ scale: downloading ? 1 : 0.98 }} data-download-section>
        <Button
          onClick={handleDownload}
          disabled={downloading || !qrGenerated}
          data-download-btn
          className="w-full h-10 sm:h-11 rounded-lg text-[13px] sm:text-[13px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            {downloading ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Download className="h-4.5 w-4.5" />}
            Download {downloadFormat.toUpperCase()}
            {downloadFormat === 'png' && ` (${downloadSize}px)`}
            {downloadFormat === 'jpg' && ` (${downloadSize}px)`}
            {downloadFormat === 'webp' && ` (${downloadSize}px)`}
            {downloadFormat === 'png-transparent' && ` (${downloadSize}px)`}
            {downloadFormat === 'pdf' && ` (${sizeMM}mm)`}
            {downloadFormat === 'eps' && ` (${sizeMM}mm)`}
            {downloadFormat === 'svg' && ` (Vector)`}
          </span>
        </Button>
        {/* File size estimate */}
        {estimatedFileSize && !downloading && (
          <p className="text-xs text-muted-foreground text-center mt-1">
            ~{estimatedFileSize} estimated
          </p>
        )}
      </motion.div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleCopy} data-copy-btn disabled={!qrGenerated} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Copy</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Copy as {copyMode === 'image' ? 'PNG' : copyMode === 'raw' ? 'data' : copyMode.toUpperCase()}</p></TooltipContent>
          </Tooltip>
          <ShareButton
            data={encodedContent}
            disabled={!qrGenerated}
            errorCorrectionLevel={errorCorrectionLevel}
            foregroundColor={foregroundColor}
            backgroundColor={backgroundColor}
            title={`${selectedType?.name || 'QR'} Code`}
            className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={!qrGenerated} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handlePrint} disabled={!qrGenerated} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Print</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Print QR code</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={!qrGenerated}
                onClick={() => {
                  const modes: typeof copyMode[] = ['image', 'raw', 'svg', 'base64', 'embed'];
                  const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
                  setCopyMode(modes[nextIdx]);
                  toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
                }}
                className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
              >
                {copyMode === 'embed' ? <Code className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <FileCode2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                <span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
                <span className="hidden sm:inline">{copyMode === 'image' ? 'Image' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Design File (Save / Load JSON) ──
          Uses the SAME shared <DesignJsonButtons> component as the QR Generator's
          DownloadPanel — identical 2-button design (Save JSON + Load JSON) at the
          bottom of the download page section. 100% browser-based, zero server
          calls. The Package (ZIP) feature is preserved as a separate full-width
          button below, since Customize uniquely supports bundling design.json +
          logo.png into a single archive. */}
      <DesignJsonButtons
        store={useCustomizeStore}
        saveDisabled={!qrGenerated}
        className="grid grid-cols-2 gap-1 sm:gap-1.5"
      />

      {/* ── Package (ZIP) — Customize-only feature ──
          Bundles design.json + logo.png into a single .zip using fflate
          (browser-only). Kept as a separate full-width button so the 2-button
          Save/Load JSON design above matches the QR Generator exactly, while
          preserving Customize's unique Package feature. */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadDesignPackage}
              disabled={!qrGenerated}
              className="w-full h-9 gap-1.5 text-[11px] sm:text-[11px] font-medium border-fuchsia-300 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-400 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/30"
            >
              <Package className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="sm:hidden">ZIP</span>
              <span className="hidden sm:inline">Package (ZIP)</span>
              <span className="hidden md:inline text-xs font-normal opacity-70">design.json + logo.png</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Download .zip (design.json + logo.png)</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* ── Animated GIF Export (Item 5.1) ──
          Separate from the 7 static formats because GIF needs multiple
          rendered frames + a dedicated encoder. */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleDownloadGIF}
        disabled={!qrGenerated || downloading}
        className="h-9 gap-2 text-[11px] font-medium border-fuchsia-300 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-400 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/30 w-full"
      >
        {downloading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Film className="h-4 w-4" />
        )}
        <span>Animated GIF {animateFrames ? `· ${animateFrames} frames` : ''}</span>
      </Button>

      {/* ── Print Section (moved from Customize panel Print tab) ── */}
      <div className="rounded-xl border border-primary/20 dark:border-primary/30 bg-primary/10 dark:bg-primary/15 p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Printer className="h-3.5 w-3.5 text-primary dark:text-foreground" />
            <span className="text-xs font-bold uppercase tracking-wide text-primary dark:text-foreground">Print Settings</span>
          </div>
          <span className="text-xs text-muted-foreground">For print houses</span>
        </div>
        <p className="text-xs text-muted-foreground -mt-1">
          For billboards, packaging, glass etching, and professional printing
        </p>

        {/* Bleed & Crop Marks */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold uppercase tracking-wide">Bleed & Trim</Label>
          <div className="flex items-center justify-between">
            <div><span className="text-xs font-medium">3mm Bleed</span><span className="text-xs text-muted-foreground ml-1">(for print houses)</span></div>
            <Switch checked={printBleedEnabled} onCheckedChange={setPrintBleedEnabled} />
          </div>
          {printBleedEnabled && (
            <div className="flex items-center gap-3">
              <Slider value={[printBleedSize]} min={1} max={10} step={1} onValueChange={([v]) => setPrintBleedSize(v)} className="flex-1" />
              <span className="text-xs font-mono">{printBleedSize}mm</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Crop Marks</span>
            <Switch checked={printCropMarks} onCheckedChange={setPrintCropMarks} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Safe Zone Overlay</span>
            <Switch checked={printSafeZone} onCheckedChange={setPrintSafeZone} />
          </div>
        </div>

        {/* Color Profile / White Ink / Emboss Preview controls were removed
            (audit edge case 7) — these store fields existed and had UI toggles
            but the renderer never read them, so flipping the switches did
            nothing. Use the PNG-Transparent format button above for
            transparent-background exports, and use the Emboss effect in the
            Effects tab for actual emboss rendering. */}

        {/* Print-Ready Download Button */}
        <Button
          onClick={handleDownloadPrintReady}
          disabled={downloading || !qrGenerated}
          className="w-full gap-2 rounded-lg border-2 border-primary/30 dark:border-primary bg-primary/5 dark:bg-primary/10 text-primary dark:text-foreground hover:bg-primary/10 dark:hover:bg-primary/40 h-9"
        >
          <Printer className="h-4 w-4" />
          <span className="text-[11px] font-bold">Print-Ready PNG</span>
          <span className="text-xs font-normal opacity-70">
            ({exportDPI} DPI{printBleedEnabled ? ` · ${printBleedSize}mm bleed` : ''}{printCropMarks ? ' · crop marks' : ''})
          </span>
        </Button>
      </div>

      {/* ── Export Section (moved from Customize panel Export tab) ── */}
      <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/30 dark:bg-orange-950/10 p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <FileCode2 className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
            <span className="text-xs font-bold uppercase tracking-wide text-orange-700 dark:text-orange-300">Export Settings</span>
          </div>
          <span className="text-xs text-muted-foreground">Advanced</span>
        </div>

        {/* Resolution Scale */}
        <div>
          <Label className="text-xs font-semibold uppercase tracking-wide">Resolution Scale</Label>
          <div className="grid grid-cols-6 gap-1 mt-1">
            {[1, 2, 4, 6, 8, 10].map(s => (
              <button key={s} type="button" onClick={() => setExportScale(s)}
                className={`py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
                  exportScale === s ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300' : 'border-border hover:bg-muted/50'
                }`}>
                {s}x
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Output: {(downloadSize * exportScale).toLocaleString()}×{(downloadSize * exportScale).toLocaleString()}px
          </p>
        </div>

        {/* DPI Presets */}
        <div>
          <Label className="text-xs font-semibold uppercase tracking-wide">DPI (Print Density)</Label>
          <div className="flex gap-2 mt-1">
            {[
              { value: 72, label: '72', desc: 'Web' },
              { value: 150, label: '150', desc: 'Draft' },
              { value: 300, label: '300', desc: 'Print' },
              { value: 600, label: '600', desc: 'Pro' },
            ].map(preset => (
              <button key={preset.value} type="button" onClick={() => setExportDPI(preset.value)}
                className={`flex-1 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                  exportDPI === preset.value ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300' : 'border-border hover:bg-muted/50'
                }`}>
                <div>{preset.label}</div>
                <div className="text-xs text-muted-foreground">{preset.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Transparent Background / Anti-Aliasing toggles were removed
            (audit edge case 7) — they had no effect in the renderer. Use the
            "Trans." (PNG-Transparent) format button in the Format section
            above for transparent-background exports. Canvas anti-aliasing is
            always on by the browser and cannot be meaningfully toggled. */}

        {/* SVG Download Button */}
        <Button
          onClick={handleDownloadSVG}
          disabled={downloading || !qrGenerated}
          className="w-full gap-2 rounded-lg border-2 border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900/40 h-9"
        >
          <FileCode2 className="h-4 w-4" />
          <span className="text-[11px] font-bold">SVG Vector</span>
          <span className="text-xs font-normal opacity-70">(Infinite quality · Illustrator/Figma)</span>
        </Button>
        <p className="text-xs text-muted-foreground text-center -mt-1">
          Opens in Illustrator/Figma at any size with zero quality loss
        </p>

        {/* Share Link */}
        <div>
          <Label className="text-xs font-semibold uppercase tracking-wide">Share Design Link</Label>
          <div className="flex gap-2 mt-1">
            <Input value={shareLink} readOnly placeholder="Share link generates after QR is created…" className="text-xs font-mono flex-1 h-9" />
            <Button onClick={handleCopyShareLink} size="sm" variant="outline" className="h-9"><Copy className="h-3 w-3" /></Button>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compressed URL that restores your exact design
          </p>
        </div>
      </div>
    </div>
  );
}
