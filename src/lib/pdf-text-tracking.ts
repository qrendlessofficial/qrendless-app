// Real letter-spacing (tracking) support for pdf-lib.
//
// pdf-lib 1.17 has NO charSpacing option — the Tc operator is never emitted
// and unknown drawText options are silently ignored. So "letter spacing" must
// be drawn per character: each glyph is placed at its measured width plus the
// tracking gap, stepping along the (possibly rotated) baseline direction —
// exactly how a true Tc-spaced string renders. Kerning pairs are not applied
// while tracking is active (irrelevant for stamps and short labels).
//
// Used by the PDF Watermark and PDF Add Text tools.

export interface TrackedFont {
  widthOfTextAtSize: (text: string, size: number) => number;
}

export interface TrackedDrawOptions {
  x: number;
  y: number;
  size: number;
  font: unknown;
  color: unknown;
  opacity: number;
  rotate: unknown;
}

type DrawTextFn = (text: string, options: Record<string, unknown>) => void;

function charWidth(font: TrackedFont, ch: string, size: number): number {
  try {
    return font.widthOfTextAtSize(ch, size);
  } catch {
    return ch.length * size * 0.55; // rough fallback (matches tools' legacy estimate)
  }
}

// Total advance width of `str` at `size` including `spacing` points between
// characters. spacing === 0 → plain widthOfTextAtSize (identical to before).
export function measureTextTracked(
  str: string,
  font: TrackedFont,
  size: number,
  spacing: number,
): number {
  if (spacing === 0) {
    try {
      return font.widthOfTextAtSize(str, size);
    } catch {
      return Array.from(str).length * size * 0.55;
    }
  }
  const chars = Array.from(str);
  let total = 0;
  for (const ch of chars) total += charWidth(font, ch, size);
  return total + spacing * Math.max(0, chars.length - 1);
}

// Draw `str` with tracking. (x, y) is the baseline START in UNROTATED page
// space; `rotateDeg` is the total draw rotation (user rotation + page
// rotation) in degrees. Characters step along the rotated baseline — the
// per-glyph rotate pivot is each glyph's own baseline start, which is exactly
// how a single Tc-spaced drawText renders. spacing === 0 → one drawText call
// (byte-for-byte identical output to the previous single-call path).
export function drawTextTracked(
  drawText: DrawTextFn,
  font: TrackedFont,
  str: string,
  opts: {
    x: number;
    y: number;
    size: number;
    rotateDeg: number;
    degreesFn: (deg: number) => unknown;
    color: unknown;
    opacity: number;
    spacing: number;
  },
): void {
  const rotate = opts.degreesFn(opts.rotateDeg);
  if (opts.spacing === 0) {
    drawText(str, {
      x: opts.x,
      y: opts.y,
      size: opts.size,
      font,
      color: opts.color,
      opacity: opts.opacity,
      rotate,
    });
    return;
  }
  const rad = (opts.rotateDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  let cursor = 0;
  for (const ch of Array.from(str)) {
    drawText(ch, {
      x: opts.x + dx * cursor,
      y: opts.y + dy * cursor,
      size: opts.size,
      font,
      color: opts.color,
      opacity: opts.opacity,
      rotate,
    });
    cursor += charWidth(font, ch, opts.size) + opts.spacing;
  }
}
