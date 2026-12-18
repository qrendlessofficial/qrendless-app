#!/usr/bin/env python3
"""
Build src/lib/barcode-enhancer-engine.ts from src/lib/qr-processing-engine.ts.
Same-to-same engine copy; ONLY the decode (ZXing all formats) + regen (bwip-js)
stages are symbology-aware. Everything else (blob cache pipeline, worker
upscale, bulk engine, reEnhanceOriginal) is byte-identical.
"""
import re, sys

SRC = 'src/lib/qr-processing-engine.ts'
OUT = 'src/lib/barcode-enhancer-engine.ts'

with open(SRC, 'r', encoding='utf-8') as f:
    code = f.read()

# ─── 1. Header comment ───────────────────────────────────────────────────────
header_end = code.find("import {\n  useConverterStore,")
assert header_end > 0, 'header anchor not found'
new_header = '''/**
 * QREndless — Barcode Enhancer Processing Engine
 *
 * SAME-TO-SAME copy of the QR Enhancer engine (qr-processing-engine.ts v20)
 * running on the same architecture: BlobCache pipeline, Web-Worker pure
 * upscale, bulk chunking, reEnhanceOriginal. Only two stages are
 * symbology-aware:
 *
 *   1. DECODE  — ZXing MultiFormatReader reads ALL 1D + 2D symbologies
 *                (Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF,
 *                Codabar, Data Matrix, QR, PDF417, Aztec), then jsQR and
 *                the robust QR pipeline as fallbacks.
 *   2. REGEN   — repair mode regenerates via bwip-js using the detected
 *                symbology (instead of the qrcode library).
 *
 * Everything else is identical to the QR Enhancer engine.
 */

import {
  useConverterStore,'''

code = new_header + code[header_end:]

# ─── 2. Store import ─────────────────────────────────────────────────────────
code = code.replace("} from '@/lib/converter-store';", "} from '@/lib/barcode-converter-store';", 1)

# ─── 3. Replace generateQR import with the bwip-js regen section ─────────────
qr_gen_import = "import { generateQR } from '@/lib/qr-generator';"
assert qr_gen_import in code, 'generateQR import not found'
bwip_section = '''import { forceContrast, forceBWContrast, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';

// ─── Symbology mapping (ZXing format → bwip-js bcid + display label) ─────────

const ZXING_TO_BWIP: Record<string, string> = {
  CODE_128: 'code128',
  CODE_39: 'code39',
  CODE_93: 'code93',
  EAN_13: 'ean13',
  EAN_8: 'ean8',
  UPC_A: 'upca',
  UPC_E: 'upce',
  ITF: 'itf',
  CODABAR: 'codabar',
  DATA_MATRIX: 'datamatrix',
  QR_CODE: 'qrcode',
  PDF_417: 'pdf417',
  AZTEC: 'aztec',
};

const ZXING_TO_LABEL: Record<string, string> = {
  CODE_128: 'Code 128',
  CODE_39: 'Code 39',
  CODE_93: 'Code 93',
  EAN_13: 'EAN-13',
  EAN_8: 'EAN-8',
  UPC_A: 'UPC-A',
  UPC_E: 'UPC-E',
  ITF: 'ITF',
  CODABAR: 'Codabar',
  DATA_MATRIX: 'Data Matrix',
  QR_CODE: 'QR Code',
  PDF_417: 'PDF417',
  AZTEC: 'Aztec',
};

/** Display label → bwip-js bcid (used by repair-mode regeneration) */
const LABEL_TO_BWIP: Record<string, string> = {
  'Code 128': 'code128',
  'Code 39': 'code39',
  'Code 93': 'code93',
  'EAN-13': 'ean13',
  'EAN-8': 'ean8',
  'UPC-A': 'upca',
  'UPC-E': 'upce',
  'ITF': 'itf',
  'ITF-14': 'itf14',
  'Codabar': 'codabar',
  'Data Matrix': 'datamatrix',
  'QR Code': 'qrcode',
  'PDF417': 'pdf417',
  'Aztec': 'aztec',
};

/** Map a ZXing BarcodeFormat name + content to a display label. */
export function getSymbologyLabel(format: string, content: string): string {
  if (format === 'ITF' && /^\\d{14}$/.test(content.trim())) return 'ITF-14';
  return ZXING_TO_LABEL[format] ?? 'Barcode';
}

/** Map a display label back to the bwip-js bcid for regeneration. */
export function symbologyToBwip(label: string): string {
  return LABEL_TO_BWIP[label] ?? 'code128';
}

// ─── bwip-js regeneration (repair mode) ──────────────────────────────────────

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

/** ECC → bwip-js eclevel mapping per symbology family */
function applyEclevel(bcid: string, ecc: string, opts: Record<string, unknown>): void {
  if (bcid === 'qrcode') {
    opts.eclevel = ecc; // L | M | Q | H
  } else if (bcid === 'pdf417') {
    opts.eclevel = ecc === 'L' ? 1 : ecc === 'Q' ? 5 : ecc === 'H' ? 7 : 3;
  } else if (bcid === 'aztec') {
    opts.eclevel = ecc === 'L' ? 15 : ecc === 'Q' ? 33 : ecc === 'H' ? 45 : 23;
  }
  // datamatrix + 1D symbologies have fixed ECC — no option needed
}

/**
 * Render a barcode symbol to a canvas at approximately opts.targetWidth px
 * wide (content only, no padding). Uses a probe pass at scale 2 to measure
 * the natural symbol size, then re-renders at the computed scale.
 */
async function renderBarcodeCanvas(
  bcid: string,
  content: string,
  opts: { targetWidth: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<HTMLCanvasElement> {
  const bwip = await getBwip();
  const is2D = TWO_D_SYMBOLOGIES.has(bcid);

  const baseOpts = (scale: number): Record<string, unknown> => {
    const o: Record<string, unknown> = {
      bcid,
      text: content,
      scale,
      barcolor: opts.foregroundColor,
      backgroundcolor: opts.backgroundColor,
    };
    if (!is2D) {
      o.includetext = true;
      o.textxalign = 'center';
    }
    applyEclevel(bcid, opts.eclevel ?? 'M', o);
    return o;
  };

  // Probe pass — measure natural symbol width at scale 2
  const probe = document.createElement('canvas');
  bwip.toCanvas(probe, baseOpts(2));
  const naturalW = probe.width || 100;
  probe.width = 0;
  probe.height = 0;

  const contentW = Math.max(64, Math.min(4096, opts.targetWidth));
  let scale = contentW / (naturalW / 2);
  scale = Math.max(0.5, Math.min(scale, 24));

  const out = document.createElement('canvas');
  bwip.toCanvas(out, baseOpts(scale));
  return out;
}

/**
 * Regenerate a clean barcode from decoded content using bwip-js.
 * Returns PNG dataUrl + optional SVG string (vector).
 */
export async function generateBarcode(
  content: string,
  symbologyLabel: string,
  opts: { targetWidth: number; margin: number; foregroundColor: string; backgroundColor: string; eclevel?: string },
): Promise<{ success: boolean; dataUrl?: string; svgString?: string; error?: string }> {
  try {
    const bcid = symbologyToBwip(symbologyLabel);
    const canvas = await renderBarcodeCanvas(bcid, content, opts);

    // Quiet-zone padding (repair mode) — margin units → 2% of content width each
    let finalCanvas: HTMLCanvasElement = canvas;
    const padPx = Math.round(Math.max(64, Math.min(4096, opts.targetWidth)) * Math.min(opts.margin, 5) * 0.02);
    if (padPx > 0) {
      const padded = document.createElement('canvas');
      padded.width = canvas.width + padPx * 2;
      padded.height = canvas.height + padPx * 2;
      const pctx = padded.getContext('2d');
      if (pctx) {
        pctx.fillStyle = opts.backgroundColor;
        pctx.fillRect(0, 0, padded.width, padded.height);
        pctx.drawImage(canvas, padPx, padPx);
        finalCanvas = padded;
      }
    }

    const dataUrl = finalCanvas.toDataURL('image/png');
    finalCanvas.width = 0;
    finalCanvas.height = 0;
    if (finalCanvas !== canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }

    // Vector SVG (best-effort — repair mode fallback)
    const bwip = await getBwip();
    const is2D = TWO_D_SYMBOLOGIES.has(bcid);
    const svgOpts: Record<string, unknown> = {
      bcid,
      text: content,
      barcolor: opts.foregroundColor,
    };
    if (!is2D) {
      svgOpts.includetext = true;
      svgOpts.textxalign = 'center';
    }
    applyEclevel(bcid, opts.eclevel ?? 'M', svgOpts);
    let svgString: string | undefined;
    try {
      svgString = bwip.toSVG(svgOpts);
    } catch {
      // SVG optional — PNG dataUrl is the primary output
    }

    return { success: true, dataUrl, svgString };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Barcode generation failed. The decoded content may not match the detected symbology.',
    };
  }
}'''
code = code.replace(qr_gen_import + "\nimport { forceContrast, forceBWContrast, injectQuietZone, upscaleImage } from '@/lib/enhance-utils';", bwip_section, 1)

# ─── 4. Replace decodeQR with decodeBarcode (all-format ZXing first) ─────────
decode_start = code.find("/**\n * v13: Fast multi-engine QR decode with deadline.")
decode_end_marker = "/** Detect content type from decoded string */"
decode_end = code.find(decode_end_marker)
assert decode_start > 0 and decode_end > decode_start, 'decodeQR anchors not found'

new_decode = '''/**
 * Fast multi-symbology barcode decode with deadline.
 *
 * Pipeline:
 * 1. ZXing MultiFormatReader — ALL 1D + 2D symbologies (Code 128, Code 39,
 *    EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Data Matrix, QR, PDF417,
 *    Aztec), normal/inverted × hybrid/global binarizer combinations.
 * 2. jsQR — fast QR-symbology fallback.
 * 3. robustQRDecode with deadline — power path for complex QR images.
 *
 * Returns { content, format } or null.
 */
async function decodeBarcode(img: HTMLImageElement): Promise<{ content: string; format: string } | null> {
  const startTime = performance.now();

  // ── Stage 1: ZXing MultiFormatReader (all symbologies) ──
  try {
    const scanData = downscaleForScan(img, 2048);
    if (scanData) {
      const {
        MultiFormatReader,
        LuminanceSource,
        InvertedLuminanceSource,
        HybridBinarizer,
        GlobalHistogramBinarizer,
        BinaryBitmap,
        DecodeHintType,
        BarcodeFormat,
      } = await import('@zxing/library');

      // Custom LuminanceSource from RGBA data
      class QuickRGBALuminanceSource extends LuminanceSource {
        private luminances: Uint8ClampedArray;
        constructor(rgbaData: Uint8ClampedArray, width: number, height: number) {
          super(width, height);
          this.luminances = new Uint8ClampedArray(width * height);
          const size = width * height;
          for (let i = 0, j = 0; i < rgbaData.length && j < size; i += 4, j++) {
            const a = rgbaData[i + 3];
            if (a === 0) {
              this.luminances[j] = 255;
            } else {
              this.luminances[j] = (rgbaData[i] * 0.299 + rgbaData[i + 1] * 0.587 + rgbaData[i + 2] * 0.114) | 0;
            }
          }
        }
        getRow(y: number, row?: Uint8ClampedArray): Uint8ClampedArray {
          if (y < 0 || y >= this.getHeight()) throw new Error('Row outside image: ' + y);
          const width = this.getWidth();
          if (!row || row.length < width) row = new Uint8ClampedArray(width);
          const start = y * width;
          for (let i = 0; i < width; i++) row[i] = this.luminances[start + i];
          return row;
        }
        getMatrix(): Uint8ClampedArray { return this.luminances; }
        isCropSupported(): boolean { return true; }
        crop(): LuminanceSource { return this; }
        invert(): LuminanceSource { return new InvertedLuminanceSource(this); }
      }

      const source = new QuickRGBALuminanceSource(scanData.data, scanData.width, scanData.height);

      // All barcode format keys (strip numeric reverse-mapping keys)
      const allFormats = Object.keys(BarcodeFormat)
        .filter((k) => isNaN(Number(k)))
        .map((k) => (BarcodeFormat as unknown as Record<string, number>)[k]);

      // Try combinations: normal/inverted × hybrid/globalHistogram
      const combinations = [
        { inv: false, hybrid: true },
        { inv: true, hybrid: true },
        { inv: false, hybrid: false },
        { inv: true, hybrid: false },
      ];

      for (const { inv, hybrid } of combinations) {
        try {
          const lumSource = inv ? new InvertedLuminanceSource(source) : source;
          const binarizer = hybrid
            ? new HybridBinarizer(lumSource)
            : new GlobalHistogramBinarizer(lumSource);
          const bitmap = new BinaryBitmap(binarizer);
          const reader = new MultiFormatReader();
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, allFormats);
          hints.set(DecodeHintType.TRY_HARDER, true);
          reader.setHints(hints);
          const result = reader.decode(bitmap);
          if (result?.getText()) {
            const fmt = (BarcodeFormat as unknown as Record<number, string>)[result.getBarcodeFormat()] ?? 'UNKNOWN';
            logger.info('barcode-enhancer', `ZXing decode succeeded (${fmt}) in ${Math.round(performance.now() - startTime)}ms`);
            return { content: result.getText(), format: fmt };
          }
        } catch {
          // Try next combination
        }
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'ZXing MultiFormat decode failed', err);
  }

  // ── Stage 2: jsQR (QR-symbology fast path) ──
  try {
    const scanData = downscaleForScan(img, 2048);
    if (scanData) {
      const jsQR = (await import('jsqr')).default;
      const code = jsQR(scanData.data, scanData.width, scanData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (code?.data) {
        logger.info('barcode-enhancer', `jsQR decode succeeded in ${Math.round(performance.now() - startTime)}ms`);
        return { content: code.data, format: 'QR_CODE' };
      }
    }
  } catch (err) {
    logger.warn('barcode-enhancer', 'jsQR decode failed', err);
  }

  // ── Stage 3: Robust decode with deadline (power path) ──
  // Only if we still have time left
  const elapsed = performance.now() - startTime;
  const remainingBudget = ROBUST_DECODE_DEADLINE_MS - elapsed;

  if (remainingBudget > 500) { // Only if at least 500ms budget remains
    try {
      const robustResult = robustQRDecode(img);
      if (robustResult?.data) {
        logger.info('barcode-enhancer', `Robust decode succeeded via ${robustResult.engine} strategy: ${robustResult.strategy} in ${Math.round(performance.now() - startTime)}ms`);
        return { content: robustResult.data, format: 'QR_CODE' };
      }
    } catch (err) {
      logger.warn('barcode-enhancer', 'Robust decode failed', err);
    }
  }

  logger.info('barcode-enhancer', `All decode attempts failed in ${Math.round(performance.now() - startTime)}ms`);
  return null;
}

'''
code = code[:decode_start] + new_decode + code[decode_end:]

# ─── 5. processFilesForConversion — decode call sites (single + bulk) ────────
old_call = "      const decodedContent = await decodeQR(img);"
new_call = "      const decoded = await decodeBarcode(img);\n      const decodedContent = decoded?.content ?? null;"
count = code.count(old_call)
assert count == 2, f'expected 2 decode call sites, found {count}'
code = code.replace(old_call, new_call)

# decodedType: detectType(decodedContent) → symbology label (2 occurrences)
old_type = "          decodedType: detectType(decodedContent),"
new_type = "          decodedType: decoded ? getSymbologyLabel(decoded.format, decodedContent) : 'text',"
count = code.count(old_type)
assert count == 2, f'expected 2 decodedType sites, found {count}'
code = code.replace(old_type, new_type)

# Error message (2 occurrences)
code = code.replace("No QR code found in this image.", "No barcode found in this image.")

# ─── 6. convertItemToHQ regen block ──────────────────────────────────────────
old_regen1 = '''      const result = await generateQR(content, {
        errorCorrectionLevel: effectiveECC,
        width: effectiveSize,
        margin: store.margin,
        color: { dark: store.foregroundColor, light: store.backgroundColor },
      });'''
new_regen1 = '''      const symbology = store.items.find(i => i.id === id)?.decodedType ?? 'Code 128';
      const result = await generateBarcode(content, symbology, {
        targetWidth: effectiveSize,
        margin: store.margin,
        foregroundColor: store.foregroundColor,
        backgroundColor: store.backgroundColor,
        eclevel: effectiveECC,
      });'''
assert old_regen1 in code, 'convertItemToHQ regen block not found'
code = code.replace(old_regen1, new_regen1, 1)

# error string in convertItemToHQ
code = code.replace("result.error ?? 'QR generation failed.'", "result.error ?? 'Barcode generation failed.'")

# ─── 7. regenerateItem regen block ───────────────────────────────────────────
old_regen2 = '''      const result = await generateQR(item.decodedContent, {
        errorCorrectionLevel: sEffectiveECC,
        width: sEffectiveSize,
        margin: store.margin,
        color: { dark: store.foregroundColor, light: store.backgroundColor },
      });'''
new_regen2 = '''      const result = await generateBarcode(item.decodedContent, item.decodedType, {
        targetWidth: sEffectiveSize,
        margin: store.margin,
        foregroundColor: store.foregroundColor,
        backgroundColor: store.backgroundColor,
        eclevel: sEffectiveECC,
      });'''
assert old_regen2 in code, 'regenerateItem regen block not found'
code = code.replace(old_regen2, new_regen2, 1)

# ─── 8. Toast copy ───────────────────────────────────────────────────────────
code = code.replace("toast.success(`Enhanced ${processedCount} QR codes`);", "toast.success(`Enhanced ${processedCount} barcodes`);")

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(code)

print('OK — wrote', OUT, len(code.splitlines()), 'lines')
