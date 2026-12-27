// Fontkit-first text metrics — shared by the PDF edit engine.
//
// The browser measures block heights with the SAME fonts and CSS as the
// preview; pdf-lib measures its own embedded fonts when it draws the saved
// PDF. For CUSTOM fonts (Roboto, Inter, Poppins, …) those two measurements
// can disagree by a line, silently overflowing the saved page even though
// the preview looked right. This module closes that gap: the font's actual
// TTF bytes (the exact bytes pdf-lib embeds) are laid out with fontkit and
// produce an independent line count. The engine takes the MAX of the two
// measurements — it can never UNDER-report height, so preview and export
// agree on line count for every block.
//
// Standard PDF fonts (Helvetica/Times/Courier) are pdf-lib built-ins with
// no bundled TTF; for them the browser measurement stays authoritative
// (their substitutes — Arial/Times New Roman/Courier New — share the same
// metric origins). Everything here is pure JS and safe on the client; the
// fontkit module is imported lazily so it never enters the initial bundle.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- fontkit Font type is loosely typed across the pdf-lib fork
type FontkitFont = any;

// fontId → parsed font. Module-level: parsed fonts are immutable and shared
// across engine mounts (re-uploads, Keep-editing remounts).
const fontCache = new Map<string, FontkitFont>();
// fontId → in-flight load (one fetch per font per document session).
const pendingLoads = new Map<string, Promise<boolean>>();

async function importFontkit(): Promise<typeof import('@pdf-lib/fontkit')> {
  return (await import('@pdf-lib/fontkit')) as unknown as typeof import('@pdf-lib/fontkit');
}

/**
 * Parse and cache a fontkit font directly from bytes (used by the fetch-based
 * loader below AND by the unit tests, which read the bundled TTFs from disk).
 */
export async function loadFontkitFontFromBytes(fontId: string, bytes: ArrayBuffer | Uint8Array): Promise<boolean> {
  if (fontCache.has(fontId)) return true;
  try {
    const fk = await importFontkit();
    const font = (fk as unknown as { create(b: ArrayBuffer | Uint8Array): FontkitFont }).create(bytes as ArrayBuffer);
    if (!font || !font.unitsPerEm) return false;
    fontCache.set(fontId, font);
    return true;
  } catch {
    return false;
  }
}

/**
 * Parse and cache the fontkit font for a bundled custom font
 * (`/fonts/<ttfFile>` — the exact bytes pdf-lib embeds on save).
 * Resolves false when the font cannot be fetched/parsed (the engine then
 * keeps its browser-only measurement — never worse than before).
 */
export async function preloadFontkitFont(fontId: string, ttfFile: string): Promise<boolean> {
  if (fontCache.has(fontId)) return true;
  const inflight = pendingLoads.get(fontId);
  if (inflight) return inflight;
  const load = (async (): Promise<boolean> => {
    try {
      const res = await fetch(`/fonts/${ttfFile}`);
      if (!res.ok) return false;
      const buf = await res.arrayBuffer();
      return await loadFontkitFontFromBytes(fontId, buf);
    } finally {
      pendingLoads.delete(fontId);
    }
  })();
  pendingLoads.set(fontId, load);
  return load;
}

/** TRUE when the fontkit font for `fontId` is parsed and ready. */
export function fontkitFontLoaded(fontId: string): boolean {
  return fontCache.has(fontId);
}

/** Advance width of `text` at `sizePt` in pt, or null when the font is absent. */
export function fontkitMeasureWidthPt(fontId: string, text: string, sizePt: number): number | null {
  const f = fontCache.get(fontId);
  if (!f) return null;
  try {
    const run = f.layout(text, { features: { liga: false } });
    const scale = sizePt / f.unitsPerEm;
    return (run.advanceWidth ?? 0) * scale;
  } catch {
    return null;
  }
}

/** Width of the widest glyph — the floor for unbreakable-token splitting. */
export function fontkitGlyphWidthCeil(fontId: string, sizePt: number): number | null {
  const f = fontCache.get(fontId);
  if (!f) return null;
  try {
    const scale = sizePt / f.unitsPerEm;
    let w = 0;
    const g = f.glyphs;
    if (!g) return null;
    for (let i = 0; i < g.length; i++) {
      try {
        const gi = g.get(i);
        if (gi?.advanceWidth) w = Math.max(w, gi.advanceWidth * scale);
      } catch { /* skip a glyph */ }
    }
    return w;
  } catch {
    return null;
  }
}

/**
 * The character offset at which the visual line width first exceeds
 * `maxWidthPt` (binary search; backs off to the last whitespace so a word
 * is never cut mid-glyph, unless the token is one unbreakable run).
 * Returns null when the font is absent.
 */
export function fontkitFindBreakOffset(
  fontId: string,
  text: string,
  sizePt: number,
  maxWidthPt: number,
): { splitAt: number; widthPt: number } | null {
  const f = fontCache.get(fontId);
  if (!f) return null;
  try {
    const scale = sizePt / f.unitsPerEm;
    const widthOf = (s: string): number => {
      const run = f.layout(s, { features: { liga: false } });
      return (run.advanceWidth ?? 0) * scale;
    };
    if (widthOf(text) <= maxWidthPt) return { splitAt: text.length, widthPt: widthOf(text) };
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (widthOf(text.slice(0, mid)) <= maxWidthPt) lo = mid;
      else hi = mid - 1;
    }
    let cut = lo;
    while (cut > 0 && !/\s/.test(text[cut - 1] ?? '')) cut -= 1;
    if (cut === 0) cut = lo; // no whitespace → forced break (long URL/word)
    return { splitAt: cut, widthPt: widthOf(text.slice(0, cut)) };
  } catch {
    return null;
  }
}

/**
 * Greedy word-wrap line count of `text` at `wrapWidthPt`, using the SAME
 * rule as the export's wrap (whole words first, hard character split only
 * for an oversized token). Returns null when the font is absent — callers
 * fall back to the browser measurement.
 */
export function fontkitMeasureLineCount(
  fontId: string,
  text: string,
  sizePt: number,
  wrapWidthPt: number,
): number | null {
  const f = fontCache.get(fontId);
  if (!f || !(wrapWidthPt > 0)) return null;
  try {
    const scale = sizePt / f.unitsPerEm;
    const widthOf = (s: string): number => {
      if (!s) return 0;
      const run = f.layout(s, { features: { liga: false } });
      return (run.advanceWidth ?? 0) * scale;
    };
    const lines = text.split('\n');
    let count = 0;
    for (const raw of lines) {
      const line = raw.replace(/\s+$/, '');
      if (!line) { count += 1; continue; }
      const tokens = line.split(/(\s+)/).filter((t) => t.length > 0);
      let curW = 0;
      let curHas = false;
      for (const tok of tokens) {
        const isSpace = /^\s+$/.test(tok);
        const w = widthOf(tok);
        if (isSpace) {
          if (!curHas) continue; // no leading space on a line
          curW += w;
          continue;
        }
        if (curHas && curW + w > wrapWidthPt) { count += 1; curW = 0; curHas = false; }
        if (w > wrapWidthPt && !curHas) {
          // Oversized token — hard character split (matches export wrap).
          let bufW = 0;
          for (const ch of Array.from(tok)) {
            const cw = widthOf(ch);
            if (bufW > 0 && bufW + cw > wrapWidthPt) { count += 1; bufW = cw; }
            else bufW += cw;
          }
          curW = bufW;
          curHas = bufW > 0;
          continue;
        }
        curW += w;
        curHas = true;
      }
      count += 1; // the final line of this hard line
    }
    return Math.max(1, count);
  } catch {
    return null;
  }
}
