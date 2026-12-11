/**
 * Shared still-image barcode decode ladder — mobile-audit fix.
 *
 * Evidence from real mobile upload tests (this audit):
 *  1. Tight-cropped screenshot uploads (extremely common on phones) have NO
 *     white quiet zone. EAN-13 / UPC-A readers enforce quiet zones and reject
 *     those images outright ("No barcode found"). A synthetic white border
 *     restores the zone and rescues them (proven: marginless EAN-13 that failed
 *     plain + PURE + TRY_HARDER decoded immediately after a 6% white border).
 *  2. Marginless 2D renders (Data Matrix etc.) decode only with
 *     PURE_BARCODE + TRY_HARDER.
 *  3. White-on-black (inverted) codes: the still path never tries inversion —
 *     the video path alternates inversion per frame, stills never did.
 *
 * Stage 1 is exactly the old single attempt (browser-identical grayscale), so
 * normal uploads keep the same speed; the ladder only escalates on failure.
 * Used by barcode-scanner (upload + URL modes) and barcode-verifier.
 *
 * FREEZE FIX (this audit): grabGray used to rasterize at FULL natural
 * resolution — a 12 MP phone photo cost 5 full-size canvas rasters per ladder
 * run (each ~48 MB of RGBA), all on the main thread. Bulk uploads of failing
 * images froze the tab for seconds. Rasters are now capped at RASTER_MAX_SIDE
 * (the same cap the rescue ladder in scan-engine.ts has always used), which
 * bounds every stage to ≤ 4 MP of pixels. Images ≤ 2000 px are drawn
 * pixel-identical to before; only oversized photos are smoothed-downscaled —
 * and the rescue ladder already proved that cap decodes every real barcode
 * the full-size path found.
 */

/** Shared raster cap (px on the long side) — matches scan-engine's MAX_SIDE. */
const RASTER_MAX_SIDE = 2000;

export interface DecodedBarcodeImage {
  text: string;
  format: string;
}

/** Numeric ZXing BarcodeFormat enum -> readable label (same table tools used). */
export const ZX_FORMAT_NAMES: Record<number, string> = {
  0: 'Aztec',
  1: 'Codabar',
  2: 'Code 39',
  3: 'Code 93',
  4: 'Code 128',
  5: 'Data Matrix',
  6: 'EAN-8',
  7: 'EAN-13',
  8: 'ITF',
  9: 'MaxiCode',
  10: 'PDF417',
  11: 'QR Code',
  12: 'RSS 14',
  13: 'RSS Expanded',
  14: 'UPC-A',
  15: 'UPC-E',
  16: 'UPC/EAN Extension',
  17: 'Micro QR Code',
};

interface GrayBuf {
  gray: Uint8ClampedArray;
  w: number;
  h: number;
}

/**
 * Decode a barcode from a loaded <img>. Throws Error('No barcode found in
 * this image') after the full ladder fails — callers keep their own message.
 */
export async function decodeBarcodeFromImage(img: HTMLImageElement): Promise<DecodedBarcodeImage> {
  const zx = await import('@zxing/library');

  if (!img.naturalWidth || !img.naturalHeight) {
    throw new Error('No barcode found in this image');
  }

  // Rasterize to grayscale with the browser-identical mapping ZXing uses for
  // still images (fully transparent pixels read as white), optionally on a
  // synthetic white/black border and optionally inverted.
  const grabGray = (borderPx: number, invert: boolean): GrayBuf => {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    // FREEZE FIX: cap the raster like the rescue ladder does (see header note).
    const scale = Math.min(1, RASTER_MAX_SIDE / Math.max(iw, ih));
    const drawW = Math.max(1, Math.round(iw * scale));
    const drawH = Math.max(1, Math.round(ih * scale));
    const w = drawW + borderPx * 2;
    const h = drawH + borderPx * 2;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable in this browser.');
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = invert ? '#000000' : '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, borderPx, borderPx, drawW, drawH);
    if (invert) {
      const region = ctx.getImageData(0, 0, w, h);
      const d = region.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = 255 - d[i];
        d[i + 1] = 255 - d[i + 1];
        d[i + 2] = 255 - d[i + 2];
      }
      ctx.putImageData(region, 0, 0);
    }
    const data = ctx.getImageData(0, 0, w, h).data;
    const gray = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      gray[j] =
        data[i + 3] === 0 ? 0xff : (306 * data[i] + 601 * data[i + 1] + 117 * data[i + 2] + 0x200) >> 10;
    }
    return { gray, w, h };
  };

  const attempt = (buf: GrayBuf, hints?: Map<number, unknown>): DecodedBarcodeImage => {
    const bin = new zx.BinaryBitmap(new zx.HybridBinarizer(new zx.RGBLuminanceSource(buf.gray, buf.w, buf.h)));
    const result = new zx.MultiFormatReader().decode(bin, hints as never);
    const fmtRaw: unknown = result.getBarcodeFormat?.();
    return {
      text: result.getText(),
      format: (typeof fmtRaw === 'number' ? ZX_FORMAT_NAMES[fmtRaw] : undefined) ?? 'Unknown',
    };
  };

  // ── Ladder ────────────────────────────────────────────────────────────────
  // Stage 1: image as-is (identical to the previous single-attempt behavior).
  try {
    return attempt(grabGray(0, false));
  } catch {
    /* escalate */
  }

  // Stage 2: quiet-zone rescue — tight screenshot crops and marginless renders.
  const pad = Math.max(20, Math.round(Math.max(img.naturalWidth, img.naturalHeight) * 0.06));
  const bordered = grabGray(pad, false);
  try {
    return attempt(bordered);
  } catch {
    /* escalate */
  }

  // Stage 3: border + TRY_HARDER (skewed / low-contrast renders).
  try {
    return attempt(bordered, new Map([[zx.DecodeHintType.TRY_HARDER, true]]));
  } catch {
    /* escalate */
  }

  // Stage 4: border + PURE_BARCODE (marginless 2D codes: Data Matrix etc.).
  try {
    return attempt(
      bordered,
      new Map([
        [zx.DecodeHintType.TRY_HARDER, true],
        [zx.DecodeHintType.PURE_BARCODE, true],
      ]),
    );
  } catch {
    /* escalate */
  }

  // Stage 5: inverted (white-on-black codes — e.g. photo negatives, dark themes).
  const inverted = grabGray(pad, true);
  try {
    return attempt(inverted, new Map([[zx.DecodeHintType.TRY_HARDER, true]]));
  } catch {
    /* final failure */
  }

  throw new Error('No barcode found in this image');
}
