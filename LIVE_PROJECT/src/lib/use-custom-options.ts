'use client';

/**
 * useCustomOptions — single source of truth for building CustomQROptions.
 *
 * Why this hook exists
 * ────────────────────
 * Before this hook, `buildCustomOptions()` was duplicated across three
 * components (CustomizeDownloadPage, CustomizeDownloadPanel, CustomizeDownloadPopup).
 * Each copy drifted: the Page copy omitted the dot-arrangement + single-dot-pattern
 * fields, while the Panel copy included them. The result: preview and download
 * produced DIFFERENT renders for the same settings (audit edge case, "preview vs
 * download drift").
 *
 * This hook subscribes to the customize-store once and exposes a single
 * memoized `buildCustomOptions()` callback that ALWAYS includes every
 * customization field the renderer knows about. Every consumer must use it.
 *
 * Usage
 * ─────
 *   const buildCustomOptions = useCustomOptions();
 *   const result = await generateCustomQR(buildCustomOptions());
 */

import { useCallback } from 'react';
import { useCustomizeStore } from '@/lib/customize-store';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';

export function useCustomOptions(): () => CustomQROptions {
  // Pull every field the renderer reads. Subscribing via individual selectors
  // would be slightly faster, but a single shallow subscription is simpler and
  // still only re-runs when one of these fields actually changes.
  const s = useCustomizeStore();

  return useCallback((): CustomQROptions => ({
    data: s.encodedContent,
    errorCorrectionLevel: s.errorCorrectionLevel,
    size: s.downloadSize,
    foregroundColor: s.foregroundColor,
    backgroundColor: s.backgroundColor,

    // Dot style & sizing
    dotStyle: s.dotStyle,
    dotSizeRatio: s.dotSizeRatio,
    dotGapSize: s.dotGapSize,
    dotCornerRadius: s.dotCornerRadius,

    // Dot separate color
    dotColorEnabled: s.dotColorEnabled,
    dotColor: s.dotColor,

    // Dot pattern arrangement (2-style)
    dotArrangementEnabled: s.dotArrangementEnabled,
    dotArrangement: s.dotArrangement,
    dotArrangementStyle1: s.dotArrangementStyle1,
    dotArrangementStyle2: s.dotArrangementStyle2,

    // Single dot pattern (size-modulation)
    singleDotPatternEnabled: s.singleDotPatternEnabled,
    singleDotPattern: s.singleDotPattern,
    singleDotPatternRatio: s.singleDotPatternRatio,

    // Finder
    finderStyle: s.finderStyle,
    finderInnerStyle: s.finderInnerStyle,
    finderScale: s.finderScale,
    finderColorEnabled: s.finderColorEnabled,
    finderColor: s.finderColor,
    innerEyeColorEnabled: s.innerEyeColorEnabled,
    innerEyeColor: s.innerEyeColor,
    finderGradientEnabled: s.finderGradientEnabled,
    finderGradientType: s.finderGradientType,
    finderGradientStartColor: s.finderGradientStartColor,
    finderGradientEndColor: s.finderGradientEndColor,
    finderGradientAngle: s.finderGradientAngle,
    finderGradientMidColor: s.finderGradientMidColor,

    // Foreground gradient
    fgGradientEnabled: s.fgGradientEnabled,
    fgGradientType: s.fgGradientType,
    fgGradientStartColor: s.fgGradientStartColor,
    fgGradientEndColor: s.fgGradientEndColor,
    fgGradientAngle: s.fgGradientAngle,
    fgGradientMidColor: s.fgGradientMidColor,

    // Background gradient
    bgGradientEnabled: s.bgGradientEnabled,
    bgGradientType: s.bgGradientType,
    bgGradientStartColor: s.bgGradientStartColor,
    bgGradientEndColor: s.bgGradientEndColor,

    // Background pattern
    bgPattern: s.bgPattern,
    bgPatternColor: s.bgPatternColor,
    bgPatternOpacity: s.bgPatternOpacity,
    bgPatternScale: s.bgPatternScale,

    // Logo
    logoEnabled: s.logoEnabled,
    logoDataUrl: s.logoDataUrl,
    logoSize: s.logoSize,
    logoPadding: s.logoPadding,
    logoBgColor: s.logoBgColor,
    logoRounded: s.logoRounded,
    logoBgShape: s.logoBgShape,
    logoBorderEnabled: s.logoBorderEnabled,
    logoBorderColor: s.logoBorderColor,
    logoBorderWidth: s.logoBorderWidth,
    logoOpacity: s.logoOpacity,
    logoShadowEnabled: s.logoShadowEnabled,

    // Frame
    frameEnabled: s.frameEnabled,
    frameStyle: s.frameStyle,
    frameColor: s.frameColor,
    frameTextColor: s.frameTextColor,
    frameText: s.frameText,
    framePadding: s.framePadding,
    frameBorderWidth: s.frameBorderWidth,
    frameCornerRadius: s.frameCornerRadius,
    frameTextFont: s.frameTextFont,
    frameTextSize: s.frameTextSize,
    frameTextBold: s.frameTextBold,
    frameTextItalic: s.frameTextItalic,
    frameTextUppercase: s.frameTextUppercase,
    frameTextCurve: s.frameTextCurve,
    frameTextArc: s.frameTextArc,
    frameTextPosition: s.frameTextPosition,
    frameTextLetterSpacing: s.frameTextLetterSpacing,

    // Shadow
    shadowEnabled: s.shadowEnabled,
    shadowColor: s.shadowColor,
    shadowBlur: s.shadowBlur,
    shadowOffsetX: s.shadowOffsetX,
    shadowOffsetY: s.shadowOffsetY,

    // Glow
    glowEnabled: s.glowEnabled,
    glowColor: s.glowColor,
    glowIntensity: s.glowIntensity,
    glowSpread: s.glowSpread,

    // Emboss + Noise
    embossEnabled: s.embossEnabled,
    embossDepth: s.embossDepth,
    noiseEnabled: s.noiseEnabled,
    noiseIntensity: s.noiseIntensity,

    // Quiet zone
    qrMargin: s.qrMargin,

    // ── Advanced export options (Items 4.2 / 4.3 / 4.4) ──
    // These flow from the store through to the renderer's export pipeline:
    //   - transparentBg: removes the background fill on PNG export (4.2)
    //   - dpi: sets PDF image resolution metadata (4.3)
    //   - antiAlias: toggles canvas imageSmoothingEnabled (4.4)
    transparentBg: s.exportTransparentBg,
    antiAlias: s.exportAntiAlias,
    dpi: s.exportDPI,
  }), [s]);
}
