#!/usr/bin/env python3
"""
Build src/components/barcode/QualityConverterApp.tsx from
src/components/qr/QualityConverterApp.tsx.

Same-to-same UI engine copy. Only changes:
  - store/engine imports → barcode variants (+ symbologyToBwip)
  - qr-generator regen helpers → local bwip-js barcode implementations
  - ShareButton → local BarcodeShareButton (shares enhanced PNG blob)
  - detectType on content-edit removed (symbology persists)
  - visible text: QR → Barcode where the string is user-facing
"""
import re

SRC = 'src/components/qr/QualityConverterApp.tsx'
OUT = 'src/components/barcode/QualityConverterApp.tsx'

with open(SRC, 'r', encoding='utf-8') as f:
    code = f.read()

def rep(old, new, n=1):
    global code
    c = code.count(old)
    assert c == n, f'anchor found {c}x (expected {n}): {old[:90]!r}'
    code = code.replace(old, new)

# ─── 1. Header comment ───────────────────────────────────────────────────────
old_header = """/**
 * QREndless — QR Quality Converter / Enhancer (v10 — Original Preview Preserve)
 *"""
new_header = """/**
 * QREndless — Barcode Quality Converter / Enhancer (same engine as QR Enhancer)
 *
 * SAME-TO-SAME copy of the QR Enhancer engine UI. Only the decode
 * (ZXing all-format) + regeneration (bwip-js symbology-aware) stages are
 * barcode-specific. Everything else — BlobCache pipeline, worker pure
 * upscale, bulk 500, compare mode, ZIP export — is identical.
 *"""
rep(old_header, new_header)

# ─── 2. Imports ──────────────────────────────────────────────────────────────
rep("} from '@/lib/converter-store';", "} from '@/lib/barcode-converter-store';")
rep("""import {
  processFilesForConversion,
  regenerateItem,
  reEnhanceOriginal,
  cancelBulkProcessing,
  detectType,
  getTypeEmoji,
} from '@/lib/qr-processing-engine';""",
"""import {
  processFilesForConversion,
  regenerateItem,
  reEnhanceOriginal,
  cancelBulkProcessing,
  getTypeEmoji,
  symbologyToBwip,
} from '@/lib/barcode-enhancer-engine';""")

rep("""import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { ShareButton } from '@/components/shared/ShareButton';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  sanitizeFilename,
  downloadPNG,
  downloadSVG,
  downloadJPG,
  downloadWebP,
  downloadTransparentPNG,
  downloadPDF,
  downloadEPS,
  generateSVGString,
  generateEPSString,
  printQR as printQRUtil,
  copyToClipboard as copyQRImageToClipboard,
  copyRawData,
  copySVGCode,
  copyBase64,
  copyEmbedCode,
} from '@/lib/qr-generator';
import QRCodeMod from 'qrcode';
import JSZipMod from 'jszip';
// v30: Static imports — Turbopack dynamic import fails with ChunkLoadError
// Simplified interface for the qrcode module — avoids overload-resolution issues
interface QRCodeModule {
  create(text: string | unknown[], options?: unknown): unknown;
  toCanvas(text: string | unknown[], options?: unknown): Promise<HTMLCanvasElement>;
  toDataURL(text: string | unknown[], options?: unknown): Promise<string>;
  toString(text: string | unknown[], options?: unknown): Promise<string>;
}
async function getQRCode() { return QRCodeMod as unknown as QRCodeModule; }
""",
"""import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import { Share2 } from '@/components/shared/sprite-icons';
import {
  sanitizeFilename,
  printQR as printQRUtil,
  copyRawData,
} from '@/lib/qr-generator';
import JSZipMod from 'jszip';
""")

# ─── 3. Barcode regen utilities (insert after getJSZip) ──────────────────────
anchor = "async function getJSZip() { return JSZipMod as unknown as { new(): { file: (name: string, data: unknown, opts?: unknown) => void; generateAsync: (opts: unknown) => Promise<unknown> } }; }\n"
assert anchor in code
barcode_utils = anchor + '''
// ─── Barcode regeneration utilities (bwip-js) ────────────────────────────────
// Symbology-aware equivalents of the QR generator helpers. Same download
// pipeline (triggerDownload-style blob anchors), same 7 formats.

interface BwipModule {
  toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => HTMLCanvasElement;
  toSVG: (opts: Record<string, unknown>) => string;
}

let _bwipPromise: Promise<BwipModule> | null = null;

function getBwip(): Promise<BwipModule> {
  if (!_bwipPromise) {
    _bwipPromise = import('bwip-js').then((mod) => ((mod as { default?: BwipModule }).default ?? mod) as BwipModule);
  }
  return _bwipPromise;
}

const TWO_D_SYMBOLOGIES = new Set(['qrcode', 'datamatrix', 'pdf417', 'aztec']);

function applyEclevelOpts(bcid: string, ecc: string, opts: Record<string, unknown>): void {
  if (bcid === 'qrcode') {
    opts.eclevel = ecc;
  } else if (bcid === 'pdf417') {
    opts.eclevel = ecc === 'L' ? 1 : ecc === 'Q' ? 5 : ecc === 'H' ? 7 : 3;
  } else if (bcid === 'aztec') {
    opts.eclevel = ecc === 'L' ? 15 : ecc === 'Q' ? 33 : ecc === 'H' ? 45 : 23;
  }
}

interface BarcodeRenderOptions {
  width: number;
  margin?: number;
  foregroundColor?: string;
  backgroundColor?: string;
  errorCorrectionLevel?: string;
  /** png-transparent renders WITHOUT background color */
  transparent?: boolean;
}

/** Render a barcode symbol (content only) to a canvas at ~options.width px. */
async function renderBarcodeToCanvas(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions,
): Promise<HTMLCanvasElement> {
  const bwip = await getBwip();
  const bcid = symbologyToBwip(symbologyLabel);
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);

  const baseOpts = (scale: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      bcid,
      text: content,
      scale,
      barcolor: options.foregroundColor || '#000000',
    };
    if (!options.transparent && options.backgroundColor) o.backgroundcolor = options.backgroundColor;
    if (!is2D) {
      o.includetext = true;
      o.textxalign = 'center';
    }
    applyEclevelOpts(bcid, options.errorCorrectionLevel ?? 'M', o);
    return o;
  };

  // Probe pass — measure natural symbol width at scale 2
  const probe = document.createElement('canvas');
  bwip.toCanvas(probe, baseOpts(2));
  const naturalW = probe.width || 100;
  probe.width = 0;
  probe.height = 0;

  const contentW = Math.max(64, Math.min(4096, options.width));
  let scale = contentW / (naturalW / 2);
  scale = Math.max(0.5, Math.min(scale, 24));

  const out = document.createElement('canvas');
  bwip.toCanvas(out, baseOpts(scale));
  return out;
}

/** Full barcode render including quiet-zone padding (margin units → 2% each). */
async function renderBarcodeFull(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions,
): Promise<HTMLCanvasElement> {
  const symbol = await renderBarcodeToCanvas(content, symbologyLabel, options);
  const margin = Math.min(options.margin ?? 0, 5);
  const padPx = margin > 0 ? Math.round(symbol.width * margin * 0.02) : 0;
  if (padPx <= 0) return symbol;
  const padded = document.createElement('canvas');
  padded.width = symbol.width + padPx * 2;
  padded.height = symbol.height + padPx * 2;
  const pctx = padded.getContext('2d');
  if (pctx && !options.transparent) {
    pctx.fillStyle = options.backgroundColor || '#ffffff';
    pctx.fillRect(0, 0, padded.width, padded.height);
  }
  if (pctx) pctx.drawImage(symbol, padPx, padPx);
  symbol.width = 0;
  symbol.height = 0;
  return padded;
}

/** Barcode PNG/JPEG data URL at the requested size. */
async function barcodeDataUrl(
  content: string,
  symbologyLabel: string,
  options: BarcodeRenderOptions & { type?: 'image/png' | 'image/jpeg' },
): Promise<string> {
  const canvas = await renderBarcodeFull(content, symbologyLabel, options);
  const url = canvas.toDataURL(options.type ?? 'image/png', 0.95);
  canvas.width = 0;
  canvas.height = 0;
  return url;
}

/** Vector SVG string via bwip-js (best-effort). */
async function barcodeSvgString(
  content: string,
  symbologyLabel: string,
  options: { foregroundColor?: string; errorCorrectionLevel?: string },
): Promise<string> {
  const bwip = await getBwip();
  const bcid = symbologyToBwip(symbologyLabel);
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);
  const opts: Record<string, unknown> = {
    bcid,
    text: content,
    barcolor: options.foregroundColor || '#000000',
  };
  if (!is2D) {
    opts.includetext = true;
    opts.textxalign = 'center';
  }
  applyEclevelOpts(bcid, options.errorCorrectionLevel ?? 'M', opts);
  return bwip.toSVG(opts);
}

/** Canvas → Blob helper */
function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob conversion failed'))), type, quality);
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** EPS with an embedded 8-bit grayscale raster (professional print fallback). */
async function barcodeEpsString(
  content: string,
  symbologyLabel: string,
  options: { foregroundColor?: string; backgroundColor?: string; sizeMM: number },
): Promise<string> {
  const renderPx = Math.max(600, Math.min(2400, options.sizeMM * 12));
  const canvas = await renderBarcodeFull(content, symbologyLabel, {
    width: renderPx,
    margin: 2,
    foregroundColor: options.foregroundColor || '#000000',
    backgroundColor: options.backgroundColor || '#ffffff',
  });
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('EPS render failed');
  const img = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < w * h; i += 4, j++) {
    gray[j] = (img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114) | 0;
  }
  canvas.width = 0;
  canvas.height = 0;
  let hex = '';
  const CHARS = '0123456789ABCDEF';
  for (let i = 0; i < gray.length; i++) {
    hex += CHARS[gray[i] >> 4] + CHARS[gray[i] & 15];
  }
  const lines: string[] = [];
  for (let i = 0; i < hex.length; i += 120) lines.push(hex.slice(i, i + 120));
  return [
    '%!PS-Adobe-3.0 EPSF-3.0',
    '%%Creator: QREndless Barcode Enhancer',
    `%%BoundingBox: 0 0 ${w} ${h}`,
    '%%EndComments',
    'gsave',
    `${w} ${h} 8 [${w} 0 0 -${h} 0 ${h}]`,
    '{ currentfile graydata readhexstring pop }',
    '/graydata <',
    ...lines,
    '> def',
    'image',
    'grestore',
    '%%EOF',
    '',
  ].join('\\n');
}

/** Download a barcode in any of the 7 output formats. */
async function downloadInFormat(
  format: OutputFormat,
  content: string,
  symbologyLabel: string,
  options: {
    errorCorrectionLevel: ErrorCorrection;
    margin: number;
    foregroundColor: string;
    backgroundColor: string;
    filename: string;
    size: number;
  }
): Promise<void> {
  const renderOpts: BarcodeRenderOptions = {
    width: options.size,
    margin: options.margin,
    foregroundColor: options.foregroundColor,
    backgroundColor: options.backgroundColor,
    errorCorrectionLevel: options.errorCorrectionLevel,
  };

  switch (format) {
    case 'png': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, renderOpts);
      triggerBlobDownload(await canvasToBlob(canvas, 'image/png'), `${options.filename}.png`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'jpg': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, { ...renderOpts, backgroundColor: options.backgroundColor || '#ffffff' });
      triggerBlobDownload(await canvasToBlob(canvas, 'image/jpeg', 0.92), `${options.filename}.jpg`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'webp': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, renderOpts);
      triggerBlobDownload(await canvasToBlob(canvas, 'image/webp', 0.92), `${options.filename}.webp`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'png-transparent': {
      const canvas = await renderBarcodeFull(content, symbologyLabel, { ...renderOpts, transparent: true });
      triggerBlobDownload(await canvasToBlob(canvas, 'image/png'), `${options.filename}.png`);
      canvas.width = 0;
      canvas.height = 0;
      break;
    }
    case 'svg': {
      const svgStr = await barcodeSvgString(content, symbologyLabel, {
        foregroundColor: options.foregroundColor,
        errorCorrectionLevel: options.errorCorrectionLevel,
      });
      const blob = new Blob([svgStr], { type: 'image/svg+xml' });
      triggerBlobDownload(blob, `${options.filename}.svg`);
      break;
    }
    case 'pdf': {
      const { default: jsPDF } = await import('jspdf');
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      const renderPx = Math.max(1024, Math.round((sizeMM * 300) / 25.4));
      const dataUrl = await barcodeDataUrl(content, symbologyLabel, { ...renderOpts, width: renderPx });
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const drawW = Math.min(sizeMM + 10, pageW - 20);
      const drawH = drawW * 0.5;
      doc.addImage(dataUrl, 'PNG', (pageW - drawW) / 2, (pageH - drawH) / 2, drawW, drawH);
      doc.save(`${options.filename}.pdf`);
      break;
    }
    case 'eps': {
      const sizeMM = Math.max(10, Math.round((options.size / 300) * 25.4));
      const epsStr = await barcodeEpsString(content, symbologyLabel, {
        foregroundColor: options.foregroundColor,
        backgroundColor: options.backgroundColor,
        sizeMM,
      });
      const blob = new Blob([epsStr], { type: 'application/postscript' });
      triggerBlobDownload(blob, `${options.filename}.eps`);
      break;
    }
  }
}

/** Copy the regenerated barcode image to the clipboard (PNG). */
async function copyBarcodeImage(
  content: string,
  symbologyLabel: string,
  options: { width: number; margin: number; foregroundColor: string; backgroundColor: string },
): Promise<boolean> {
  try {
    const canvas = await renderBarcodeFull(content, symbologyLabel, options);
    const blob = await canvasToBlob(canvas, 'image/png');
    canvas.width = 0;
    canvas.height = 0;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

/** Copy SVG markup to clipboard */
async function copyBarcodeSvg(content: string, symbologyLabel: string, options: { foregroundColor?: string }): Promise<boolean> {
  try {
    const svg = await barcodeSvgString(content, symbologyLabel, options);
    return await safeCopyToClipboard(svg);
  } catch {
    return false;
  }
}

/** Copy base64 data URL to clipboard */
async function copyBarcodeBase64(content: string, symbologyLabel: string, options: BarcodeRenderOptions): Promise<boolean> {
  try {
    const dataUrl = await barcodeDataUrl(content, symbologyLabel, options);
    return await safeCopyToClipboard(dataUrl);
  } catch {
    return false;
  }
}

/** Copy HTML embed snippet to clipboard */
async function copyBarcodeEmbed(content: string, symbologyLabel: string, options: BarcodeRenderOptions): Promise<boolean> {
  try {
    const dataUrl = await barcodeDataUrl(content, symbologyLabel, { ...options, width: Math.min(options.width, 1024) });
    const html = `<img src="${dataUrl}" alt="Barcode" width="${Math.min(options.width, 1024)}" />`;
    return await safeCopyToClipboard(html);
  } catch {
    return false;
  }
}

// ─── Local Share button (shares the enhanced barcode PNG) ────────────────────

function BarcodeShareButton({ item, className }: { item: ConverterItem; className?: string }) {
  const handleShare = useCallback(async () => {
    if (!item.decodedContent) return;
    try {
      if (item.hqBlobKey && typeof navigator !== 'undefined' && 'canShare' in navigator) {
        const blob = blobCache.getBlob(item.hqBlobKey);
        if (blob) {
          const file = new File([blob], 'barcode.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Enhanced Barcode' });
            return;
          }
        }
      }
      if (typeof navigator !== 'undefined' && 'share' in navigator) {
        await navigator.share({ title: 'Enhanced Barcode', text: item.decodedContent });
        return;
      }
      const ok = await safeCopyToClipboard(item.decodedContent);
      if (ok) toast.success('Copied!', { description: 'Sharing not supported — barcode content copied instead' });
    } catch {
      // user cancelled the share sheet
    }
  }, [item.decodedContent, item.hqBlobKey]);

  return (
    <Button variant="outline" size="sm" onClick={handleShare} disabled={!item.decodedContent} className={className}>
      <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      <span className="hidden sm:inline">Share</span>
    </Button>
  );
}
'''

code = code.replace(anchor, barcode_utils, 1)

# ─── 4. useConverterPreviewImages — bwip regen ───────────────────────────────
rep("""    const generateMissing = async () => {
      const QRCode = await getQRCode();
      for (const item of itemsToPreview) {
        if (cancelled) break;
        if (generatingRef.current.has(item.id)) continue;
        generatingRef.current.add(item.id);
        try {
          // margin: 0 — quiet zone shown via QuietZoneWrapper CSS instead
          const dataUrl = await QRCode.toDataURL(item.decodedContent!, {
            errorCorrectionLevel: ecc,
            width: previewWidth,
            margin: 0,
            color: { dark: fg, light: bg },
          });""",
"""    const generateMissing = async () => {
      for (const item of itemsToPreview) {
        if (cancelled) break;
        if (generatingRef.current.has(item.id)) continue;
        generatingRef.current.add(item.id);
        try {
          // margin: 0 — quiet zone shown via QuietZoneWrapper CSS instead
          const dataUrl = await barcodeDataUrl(item.decodedContent!, item.decodedType ?? 'Code 128', {
            width: previewWidth,
            foregroundColor: fg,
            backgroundColor: bg,
            errorCorrectionLevel: ecc,
          });""")

# hook item type — add decodedType
rep("function useConverterPreviewImages(items: Array<{ id: string; decodedContent: string | null; status: string }>, maxImages: number = 50) {",
    "function useConverterPreviewImages(items: Array<{ id: string; decodedContent: string | null; decodedType?: string; status: string }>, maxImages: number = 50) {")

# ─── 5. UploadZone / showcase text ───────────────────────────────────────────
rep('aria-label="Upload QR code images"', 'aria-label="Upload barcode images"')
rep('<p className="text-[8px] text-muted-foreground mt-0.5">Processing QR codes</p>',
    '<p className="text-[8px] text-muted-foreground mt-0.5">Processing barcodes</p>')
rep("{dragActive ? 'Drop QR image here' : 'Drop QR image here, or browse'}",
    "{dragActive ? 'Drop barcode image here' : 'Drop barcode image here, or browse'}")
rep('Screenshots, photos & QR images', 'Screenshots, photos & barcode images')
rep('alt="Enhanced QR Zoom"', 'alt="Enhanced Barcode Zoom"')
rep('aria-label="Enhanced QR code showcase preview"', 'aria-label="Enhanced barcode showcase preview"')
rep("<span>{item.moduleCount ? `${item.moduleCount}&times;${item.moduleCount}` : 'QR'}</span>",
    "<span>{item.moduleCount ? `${item.moduleCount}&times;${item.moduleCount}` : 'Barcode'}</span>")

# ─── 6. ErrorItem ────────────────────────────────────────────────────────────
rep('<span className="text-xs font-semibold text-red-600 dark:text-red-400">QR Decode Failed</span>',
    '<span className="text-xs font-semibold text-red-600 dark:text-red-400">Barcode Decode Failed</span>')

# ─── 7. SettingsPanel download call site ─────────────────────────────────────
rep("""      await downloadInFormat(outputFormat, item.decodedContent, {
        errorCorrectionLevel: errorCorrection, margin,
        foregroundColor, backgroundColor, filename: finalFilename, size: downloadSize,
      });""",
"""      await downloadInFormat(outputFormat, item.decodedContent, item.decodedType, {
        errorCorrectionLevel: errorCorrection, margin,
        foregroundColor, backgroundColor, filename: finalFilename, size: downloadSize,
      });""")

# ─── 8. handleDownloadAll ────────────────────────────────────────────────────
rep("""  const handleDownloadAll = useCallback(async () => {
    const QRCode = await getQRCode();
    const JSZip = await getJSZip();""",
"""  const handleDownloadAll = useCallback(async () => {
    const JSZip = await getJSZip();""")

rep("""        doc.setProperties({
          title: 'QREndless - Batch QR Codes',
          subject: 'Batch Generated QR Codes',
          author: 'QREndless',
          creator: 'QREndless',
        });""",
"""        doc.setProperties({
          title: 'QREndless - Batch Barcodes',
          subject: 'Batch Generated Barcodes',
          author: 'QREndless',
          creator: 'QREndless',
        });""")

rep("""            // Generate QR data URL for embedding
            const renderWidth = Math.max(1024, Math.round(qrSizeMM * 300 / 25.4));
            const dataUrl = await QRCode.toDataURL(di.decodedContent ?? '', {
              errorCorrectionLevel: errorCorrection,
              margin,
              width: renderWidth,
              color: { dark: foregroundColor, light: backgroundColor },
            });
            doc.addImage(dataUrl, 'PNG', totalX + paddingMM, totalY + paddingMM, qrSizeMM, qrSizeMM);""",
"""            // Generate barcode image for embedding
            const renderWidth = Math.max(1024, Math.round(qrSizeMM * 300 / 25.4));
            const dataUrl = await barcodeDataUrl(di.decodedContent ?? '', di.decodedType, {
              width: renderWidth,
              margin,
              foregroundColor,
              backgroundColor,
              errorCorrectionLevel: errorCorrection,
            });
            doc.addImage(dataUrl, 'PNG', totalX + paddingMM, totalY + paddingMM, qrSizeMM, qrSizeMM);""")

rep("const footerText = `QR ${idx + 1}/${doneItems.length} — ${di.fileName} | QREndless | ${new Date().toLocaleString()}`;",
    "const footerText = `Barcode ${idx + 1}/${doneItems.length} — ${di.fileName} | QREndless | ${new Date().toLocaleString()}`;")

rep("toast.success(`Downloaded ${doneItems.length - skippedCount} QR codes as PDF`);",
    "toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as PDF`);")

rep("""            const svgStr = await generateSVGString(di.decodedContent ?? '', {
              errorCorrectionLevel: errorCorrection,
              margin,
              color: { dark: foregroundColor, light: backgroundColor },
            });""",
"""            const svgStr = await barcodeSvgString(di.decodedContent ?? '', di.decodedType, {
              foregroundColor,
              errorCorrectionLevel: errorCorrection,
            });""")

rep("toast.success(`Downloaded ${doneItems.length - skippedCount} QR codes as ZIP`);",
    "toast.success(`Downloaded ${doneItems.length - skippedCount} barcodes as ZIP`);", 3)

rep("""            const epsStr = await generateEPSString(di.decodedContent ?? '', {
              errorCorrectionLevel: errorCorrection,
              margin,
              color: { dark: foregroundColor, light: backgroundColor },
              sizeMM,
            });""",
"""            const epsStr = await barcodeEpsString(di.decodedContent ?? '', di.decodedType, {
              foregroundColor,
              backgroundColor,
              sizeMM,
            });""")

rep("toast.warning(`Skipped ${skippedCount} QR code${skippedCount > 1 ? 's' : ''} (data unavailable)`);",
    "toast.warning(`Skipped ${skippedCount} barcode${skippedCount > 1 ? 's' : ''} (data unavailable)`);")

# ─── 9. handleCopy ───────────────────────────────────────────────────────────
rep("""      const opts = { errorCorrectionLevel: errorCorrection, color: { dark: foregroundColor, light: backgroundColor }, margin };
      let success = false;
      let description = '';
      switch (copyMode) {
        case 'image': success = await copyQRImageToClipboard(item.decodedContent, opts); description = 'QR image copied'; break;
        case 'raw': success = await copyRawData(item.decodedContent); description = 'QR data copied'; break;
        case 'svg': success = await copySVGCode(item.decodedContent, opts); description = 'SVG code copied'; break;
        case 'base64': success = await copyBase64(item.decodedContent, opts); description = 'Base64 string copied'; break;
        case 'embed': success = await copyEmbedCode(item.decodedContent, opts); description = 'HTML embed code copied'; break;
      }
      if (success) { toast.success('Copied to clipboard!', { description }); }
      else {
        const ok = await safeCopyToClipboard(item.decodedContent);
        if (ok) toast.success('Copied!', { description: 'QR content copied (text mode)' });""",
"""      const opts = { width: 1024, margin, foregroundColor, backgroundColor, errorCorrectionLevel: errorCorrection };
      let success = false;
      let description = '';
      switch (copyMode) {
        case 'image': success = await copyBarcodeImage(item.decodedContent, item.decodedType, opts); description = 'Barcode image copied'; break;
        case 'raw': success = await copyRawData(item.decodedContent); description = 'Barcode data copied'; break;
        case 'svg': success = await copyBarcodeSvg(item.decodedContent, item.decodedType, { foregroundColor, errorCorrectionLevel: errorCorrection }); description = 'SVG code copied'; break;
        case 'base64': success = await copyBarcodeBase64(item.decodedContent, item.decodedType, opts); description = 'Base64 string copied'; break;
        case 'embed': success = await copyBarcodeEmbed(item.decodedContent, item.decodedType, opts); description = 'HTML embed code copied'; break;
      }
      if (success) { toast.success('Copied to clipboard!', { description }); }
      else {
        const ok = await safeCopyToClipboard(item.decodedContent);
        if (ok) toast.success('Copied!', { description: 'Barcode content copied (text mode)' });""")

# ─── 10. ShareButton → BarcodeShareButton ────────────────────────────────────
rep("""          <ShareButton data={item.decodedContent ?? ''} disabled={!item.decodedContent} errorCorrectionLevel={errorCorrection} foregroundColor={foregroundColor} backgroundColor={backgroundColor} title="Enhanced QR Code" className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium" />""",
"""          <BarcodeShareButton item={item} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium" />""")

rep('<p className="text-xs">Print QR code</p>', '<p className="text-xs">Print barcode</p>')

# ─── 11. handleContentEdit — keep symbology ──────────────────────────────────
rep("""  const handleContentEdit = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    updateItem(item.id, {
      decodedContent: newContent,
      decodedType: detectType(newContent),
    });
  }, [updateItem, item.id]);""",
"""  const handleContentEdit = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    updateItem(item.id, {
      decodedContent: newContent,
    });
  }, [updateItem, item.id]);""")

# ─── 12. SettingsPanel header / edit copy / technical details ────────────────
rep('<h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">QR Code Ready</h2>',
    '<h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">Barcode Ready</h2>')
rep("<p className=\"text-[10px] text-muted-foreground truncate\">{emoji} {item.decodedType} \u00b7 {item.moduleCount || '?'}&times;{item.moduleCount || '?'} \u00b7 ECC {errorCorrection}</p>",
    "<p className=\"text-[10px] text-muted-foreground truncate\">{emoji} {item.decodedType} \u00b7 ECC {errorCorrection}</p>")
rep('<textarea value={item.decodedContent || \'\'} onChange={handleContentEdit} className="w-full h-20 rounded-lg border border-border/50 bg-background px-3 py-2 text-[12px] font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" placeholder="QR code content..." disabled={isBulkProcessing} />',
    '<textarea value={item.decodedContent || \'\'} onChange={handleContentEdit} className="w-full h-20 rounded-lg border border-border/50 bg-background px-3 py-2 text-[12px] font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" placeholder="Barcode content..." disabled={isBulkProcessing} />')
rep("<p className=\"text-[9px] text-muted-foreground\">{emoji} {item.decodedType} \u00b7 Edit content to regenerate QR in real-time</p>",
    "<p className=\"text-[9px] text-muted-foreground\">{emoji} {item.decodedType} \u00b7 Edit content to regenerate the barcode in real-time</p>")
rep('<span className="text-muted-foreground">Modules</span><span className="font-medium text-foreground tabular-nums">{item.moduleCount || \'?\'}&times;{item.moduleCount || \'?\'}</span>',
    '<span className="text-muted-foreground">Symbology</span><span className="font-medium text-foreground tabular-nums">{item.decodedType}</span>')

# ─── 13. Empty state texts ───────────────────────────────────────────────────
rep('<h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">QR Code Enhancer</h2>',
    '<h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">Barcode Enhancer</h2>')
rep('<p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">Transform blurry, low-res, or damaged QR codes into flawless, high-resolution prints.</p>',
    '<p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">Transform blurry, low-res, or damaged barcodes into flawless, high-resolution prints.</p>')
rep('How it works: We extract the hidden data from your QR and regenerate it perfectly. <strong>Logos, colors, and frames are automatically removed</strong> to guarantee 100% instant scanning on all devices.',
    'How it works: We extract the hidden data from your barcode and regenerate it perfectly clean. <strong>Logos, colors, and frames are automatically removed</strong> to guarantee 100% instant scanning on all devices.')

# ─── 14. Download All button label ───────────────────────────────────────────
rep('Download All {doneItemsCount} QRs', 'Download All {doneItemsCount} Barcodes')

# ─── 15. ConverterErrorBoundary / misc ───────────────────────────────────────
rep("console.warn('[QualityConverterApp] copy failed:', error);", "console.warn('[BarcodeQualityConverterApp] copy failed:', error);")
rep("console.warn('[QualityConverterApp] PDF page generation failed:', error);", "console.warn('[BarcodeQualityConverterApp] PDF page generation failed:', error);")

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(code)

print('OK — wrote', OUT, len(code.splitlines()), 'lines')
