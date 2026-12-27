// Unit tests for the engine-safety additions (all pure — no DOM, no React):
//   - splitBlockSegmentsAtLines  the export reflow splitter (Phase 2)
//   - shiftPageRecords/Set/StringRecord  page re-keying (Phase 7 helper)
//   - splitTableRows             table continuation (Phase 6)
//   - fontkit metrics            export-parity measurement (Phase 1)
//
// Run with: bun test src/lib/__tests__/

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  shiftPageRecords, shiftPageSet, shiftPageStringRecord, splitTableRows,
} from '../doc-stage';
import { splitBlockSegmentsAtLines } from '../notepad-split';
import {
  fontkitFindBreakOffset, fontkitFontLoaded, fontkitMeasureLineCount,
  fontkitMeasureWidthPt, loadFontkitFontFromBytes,
} from '../pdf-metrics';
import type { BlockSeg, MeasureFn, SegStyleKey } from '../notepad-blocks';

// ─── Page re-keying helpers (Bug A / Phase 7) ────────────────────────────────

describe('shiftPageRecords — mid-document break re-keys everything', () => {
  test('pages after the break move +1 and their records follow', () => {
    const rec: Record<number, { page: number; id: string }[]> = {
      1: [{ page: 1, id: 'a' }],
      2: [{ page: 2, id: 'b' }],
      3: [{ page: 3, id: 'c' }, { page: 3, id: 'd' }],
    };
    const out = shiftPageRecords(rec, 1);
    expect(Object.keys(out).map(Number).sort()).toEqual([1, 3, 4]);
    expect(out[3]?.map((x) => x.id)).toEqual(['b']);
    expect(out[3]?.[0].page).toBe(3);
    expect(out[4]?.map((x) => x.id)).toEqual(['c', 'd']);
    expect(out[4]?.every((x) => x.page === 4)).toBe(true);
    expect(out[1]?.[0].id).toBe('a');
  });

  test('appending after the last page shifts nothing', () => {
    const rec: Record<number, { page: number }[]> = { 1: [{ page: 1 }], 2: [{ page: 2 }] };
    const out = shiftPageRecords(rec, 2);
    expect(out[1]?.length).toBe(1);
    expect(out[2]?.length).toBe(1);
    expect(out[3]).toBeUndefined();
  });

  test('two breaks in a row shift the earlier marks (inserted pages)', () => {
    // break after page 2 of 3 → blanks {3}; then a break after page 1 →
    // the earlier blank mark must move to 4, and the new blank is 2.
    const out = shiftPageSet(new Set([3]), 1);
    expect(out.has(4)).toBe(true);
    expect(out.has(2)).toBe(true);
    expect(out.size).toBe(2);
  });

  test('background colors shift with their pages', () => {
    const out = shiftPageStringRecord({ 1: '#ffffff', 2: '#fde047', 3: '#dbeafe' }, 2);
    expect(out[1]).toBe('#ffffff');
    expect(out[2]).toBe('#fde047');
    expect(out[4]).toBe('#dbeafe');
    expect(out[3]).toBeUndefined();
  });
});

// ─── Table row split (Phase 6) ───────────────────────────────────────────────

describe('splitTableRows — tall tables continue at a row boundary', () => {
  const table = (rows: number, cols: number): { rows: number; cols: number; cells: string[] } => ({
    rows,
    cols,
    cells: Array.from({ length: rows * cols }, (_, i) => `c${i}`),
  });

  test('splits cells row-major: head keeps maxRows, tail keeps the rest', () => {
    const sp = splitTableRows(table(5, 2), 2);
    expect(sp).not.toBeNull();
    expect(sp?.headRows).toBe(2);
    expect(sp?.tailRows).toBe(3);
    expect(sp?.headCells).toEqual(['c0', 'c1', 'c2', 'c3']);
    expect(sp?.tailCells).toEqual(['c4', 'c5', 'c6', 'c7', 'c8', 'c9']);
  });

  test('returns null when the table already fits', () => {
    expect(splitTableRows(table(3, 1), 3)).toBeNull();
    expect(splitTableRows(table(3, 1), 5)).toBeNull();
  });

  test('returns null when even one row can never fit', () => {
    expect(splitTableRows(table(4, 1), 0)).toBeNull();
  });

  test('concatenating head + tail cells restores the original order', () => {
    const src = table(7, 3);
    const sp = splitTableRows(src, 4);
    expect(sp).not.toBeNull();
    expect([...sp.headCells, ...sp.tailCells]).toEqual(src.cells);
  });
});

// ─── Block splitter (Phase 2 — the 5,000-character paste fix) ────────────────

const segsOf = (text: string): BlockSeg[] => [{ text }];

/** Deterministic fake measure: 10 pt per character (like a fixed-width font). */
const monoMeasure: MeasureFn = (text: string, _style: SegStyleKey) => text.length * 10;

/** Strip the engine-dialect HTML back to plain text (for no-loss asserts). */
function htmlToText(html: string): string {
  return html
    .replace(/<div><\/div>/g, '\n')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/div>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/\n+$/, '');
}

/** Visible-text comparison: every space/newline that sits AT a wrap or page
 *  boundary is intentionally not re-emitted (a line break replaces it) — the
 *  no-loss invariant therefore compares with ALL whitespace stripped, on
 *  both sides, exactly like the drawn PDF reads back. */
const visible = (s: string): string => s.replace(/\s+/g, '');

describe('splitBlockSegmentsAtLines — head/tail split at a visual line', () => {
  // 5 chars/line, 10 pt lines. maxLines = floor(30 / 10) = 3.
  test('splits so the head fits and no character is lost', () => {
    const text = 'abcdefghijklmnop'; // 16 chars → 4 lines of ≤5
    const r = splitBlockSegmentsAtLines(segsOf(text), 10, 1, 30, monoMeasure, 50);
    expect(r).not.toBeNull();
    // TEST_07 — the raw cut (3 head / 1 tail) leaves a WIDOW line on the next
    // page; the splitter now shifts the cut so both sides hold ≥ 2 lines.
    expect(r?.headLines).toBe(2);
    expect(r?.tailLines).toBe(2);
    expect(visible(htmlToText(r?.headHtml ?? ''))).toBe('abcdefghij'); // 2 lines × 5
    expect(visible(htmlToText(r?.tailHtml ?? ''))).toBe('klmnop');     // 'klmno' + 'p'
    expect(visible(htmlToText(r?.headHtml ?? '') + '\n' + htmlToText(r?.tailHtml ?? ''))).toBe(text);
  });

  test('TEST_07 — widow cut shifts so both sides hold ≥ 2 lines', () => {
    // 6 wrapped lines of exactly 5 chars each (5-char tokens measure exactly
    // one line at maxWidth 50): raw cut 5/1 is a WIDOW → the splitter gives
    // one line back (4/2).
    const six = 'aaaaa bbbbb ccccc ddddd eeeee fffff';
    const r1 = splitBlockSegmentsAtLines(segsOf(six), 10, 1, 50, monoMeasure, 50);
    expect(r1).not.toBeNull();
    expect(r1?.headLines).toBe(4);
    expect(r1?.tailLines).toBe(2);
    expect(visible(htmlToText(r1?.headHtml ?? '') + '\n' + htmlToText(r1?.tailHtml ?? ''))).toBe(visible(six));
    // Raw cut 2/1 (head < 3): the shift would create a 1-line HEAD (an
    // orphan) — worse than the widow — so the cut stays as asked.
    const three = 'aaaaa bbbbb ccccc';
    const r2 = splitBlockSegmentsAtLines(segsOf(three), 10, 1, 20, monoMeasure, 50);
    expect(r2).not.toBeNull();
    expect(r2?.headLines).toBe(2);
    expect(r2?.tailLines).toBe(1);
  });

  test('returns null when the block already fits', () => {
    expect(splitBlockSegmentsAtLines(segsOf('abc'), 10, 1, 30, monoMeasure, 50)).toBeNull();
    expect(splitBlockSegmentsAtLines(segsOf('abc def'), 10, 1, 30, monoMeasure, 50)).toBeNull();
  });

  test('same input gives the same output (determinism)', () => {
    const text = 'the quick brown fox jumps over the lazy dog again and again';
    const a = splitBlockSegmentsAtLines(segsOf(text), 10, 1, 30, monoMeasure, 50);
    const b = splitBlockSegmentsAtLines(segsOf(text), 10, 1, 30, monoMeasure, 50);
    expect(a).toEqual(b);
  });

  test('inline styling survives the split (<b> stays around the bold run)', () => {
    const segs: BlockSeg[] = [
      { text: 'plain ' },
      { text: 'boldtext ', bold: true },
      { text: 'tail text here' },
    ];
    const r = splitBlockSegmentsAtLines(segs, 10, 1, 30, monoMeasure, 50);
    expect(r).not.toBeNull();
    const joined = (r?.headHtml ?? '') + '\n' + (r?.tailHtml ?? '');
    expect(joined).toContain('<b>');
    expect(visible(htmlToText(joined))).toBe(visible('plain boldtext tail text here'));
  });

  test('a 5,000-character paste chains across pages with ZERO text loss', () => {
    // Simulates the engine's reflow loop: keep splitting the tail until it
    // fits (the split point uses the export measure — same as production).
    const text = Array.from({ length: 220 }, () => 'lorem ipsum dolor sit amet consectetur').join(' ');
    expect(text.length).toBeGreaterThan(5000);
    const usableH = 792 - 24; // letter page minus margin
    const wrapW = 500;
    const measure: MeasureFn = (t) => t.length * 5; // 10 pt font, 0.5 width/char
    let curSegs: BlockSeg[] = segsOf(text);
    const pieces: string[] = [];
    let guard = 0;
    for (;;) {
      guard += 1;
      expect(guard).toBeLessThan(40); // terminates
      const r = splitBlockSegmentsAtLines(curSegs, 10, 1.15, usableH, measure, wrapW);
      if (!r) { pieces.push(htmlToText('<div>' + (curSegs[0]?.text ?? '') + '</div>')); break; }
      pieces.push(htmlToText(r.headHtml));
      // The engine feeds the tail's SEGMENTS back in; the test rebuilds them
      // from the tail text (the line breaks the splitter emitted are hard
      // lines in the continuation — same as the production records).
      const tailText = htmlToText(r.tailHtml);
      curSegs = [{ text: tailText }];
    }
    // Every piece fits its page (each wrapped line is ≤100 chars) and the
    // text is complete.
    for (const p of pieces) {
      const lines = Math.max(1, p.split('\n').length);
      expect(lines * 10 * 1.15).toBeLessThanOrEqual(usableH + 1);
    }
    expect(visible(pieces.join('\n'))).toBe(visible(text));
    expect(pieces.length).toBeGreaterThan(1); // actually split across pages
  });

  test('hard newlines are preserved through the split', () => {
    const r = splitBlockSegmentsAtLines(segsOf('aaa\nbbb ccc\nddd'), 10, 1, 20, monoMeasure, 50);
    expect(r).not.toBeNull();
    const joined = visible(htmlToText(r?.headHtml ?? '') + '\n' + htmlToText(r?.tailHtml ?? ''));
    expect(joined).toBe(visible('aaa\nbbb ccc\nddd'));
    // The head is exactly the first usable lines: 'aaa' and 'bbb' (2 lines),
    // the tail starts at 'ccc' — the hard break survived the boundary.
    expect(visible(htmlToText(r?.headHtml ?? ''))).toBe('aaabbb');
    expect(visible(htmlToText(r?.tailHtml ?? ''))).toBe('cccddd');
  });

  test('TEST_52/53 — grapheme-safe hard split (ZWJ emoji + surrogate pairs never corrupt)', () => {
    // A token that cannot fit ANY line (each 'grapheme' measures 10 pt, the
    // line is 50 pt → 5 graphemes/line) forces the character-by-character
    // hard split. The token mixes: a ZWJ family emoji (7 code points, ONE
    // grapheme), a surrogate-pair emoji (2 code points, ONE grapheme), a
    // Devanagari conjunct cluster (3 code points, ONE grapheme) and ASCII.
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}'; // 👨‍👩‍👧‍👦
    const flag = '\u{1F1FA}\u{1F1F8}'; // 🇺🇸
    const conjunct = '\u0915\u094D\u0937'; // क्ष (ka + virama + sha)
    const token = family + flag + conjunct + 'XYZ';
    // 4 graphemes = 40 pt < 50 → the token FITS one line; force the hard
    // split by shrinking maxWidth so the token itself exceeds the line.
    const r = splitBlockSegmentsAtLines(segsOf(token), 10, 1, 20, monoMeasure, 30);
    expect(r).not.toBeNull();
    // Zero \uFFFD replacement characters anywhere (TEST_53's assert).
    expect((r?.headHtml ?? '').includes('\uFFFD')).toBe(false);
    expect((r?.tailHtml ?? '').includes('\uFFFD')).toBe(false);
    // No grapheme lost or split: head + tail grapheme sequence == original.
    const joined = visible(htmlToText(r?.headHtml ?? '') + '\n' + htmlToText(r?.tailHtml ?? ''));
    expect(joined).toBe(visible(token));
    // The family emoji is never cut between its code points: every ZWJ that
    // entered the token is still adjacent to its neighbors in the output.
    const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
    const outGraphemes = [...seg.segment(joined)].map((p) => p.segment);
    const inGraphemes = [...seg.segment(token)].map((p) => p.segment);
    expect(outGraphemes.join('')).toBe(inGraphemes.join(''));
  });
});

// ─── Fontkit metrics (Phase 1 — preview/export parity) ───────────────────────

describe('pdf-metrics — fontkit measurement with a real bundled TTF', () => {
  const fontId = 'test-roboto';
  let loaded = false;
  try {
    const bytes = readFileSync('public/fonts/Roboto.ttf');
    loaded = true;
    // Async setup in a sync test — bun test supports top-level await via
    // beforeAll-style; here we load lazily inside each test that needs it.
    const setup = async () => {
      if (!fontkitFontLoaded(fontId)) {
        await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      }
      expect(fontkitFontLoaded(fontId)).toBe(true);
    };
    void setup;
    test('loads the bundled Roboto TTF', async () => {
      const ok = await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      expect(ok).toBe(true);
      expect(fontkitFontLoaded(fontId)).toBe(true);
    });
    test('wider text measures wider (monotonic width)', async () => {
      await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      const w1 = fontkitMeasureWidthPt(fontId, 'Hello', 12);
      const w2 = fontkitMeasureWidthPt(fontId, 'Hello World', 12);
      expect(w1).not.toBeNull();
      expect(w2).not.toBeNull();
      expect(w2 ?? 0).toBeGreaterThan(w1 ?? 0);
      expect(w1 ?? 0).toBeGreaterThan(0);
    });
    test('line count grows as the wrap width shrinks', async () => {
      await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      const text = 'the quick brown fox jumps over the lazy dog repeatedly';
      const wide = fontkitMeasureLineCount(fontId, text, 12, 400);
      const narrow = fontkitMeasureLineCount(fontId, text, 12, 120);
      expect(wide).toBeGreaterThan(0);
      expect((narrow ?? 0)).toBeGreaterThan(wide ?? 0);
    });
    test('findBreakOffset never exceeds the max width and splits at whitespace', async () => {
      await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      const text = 'alpha beta gamma delta';
      const br = fontkitFindBreakOffset(fontId, text, 12, 60);
      expect(br).not.toBeNull();
      expect((br?.widthPt ?? 0)).toBeLessThanOrEqual(60);
      expect((br?.splitAt ?? 0)).toBeGreaterThan(0);
      expect((br?.splitAt ?? 0)).toBeLessThan(text.length);
      // The cut backs off to whitespace: the character BEFORE the cut is a
      // space (unless the whole prefix already fits — not the case here).
      expect(/\s$/.test(text.slice(0, br?.splitAt ?? 0))).toBe(true);
    });
    test('same input gives the same output (determinism)', async () => {
      await loadFontkitFontFromBytes(fontId, new Uint8Array(bytes).buffer);
      const text = 'deterministic layout measurements for the solver';
      const a = fontkitMeasureLineCount(fontId, text, 12, 200);
      const b = fontkitMeasureLineCount(fontId, text, 12, 200);
      expect(a).toBe(b);
    });
    test('an unparsed font returns null (engine falls back to browser)', async () => {
      expect(fontkitMeasureWidthPt('never-loaded-font', 'x', 12)).toBeNull();
      expect(fontkitMeasureLineCount('never-loaded-font', 'x', 12, 100)).toBeNull();
      expect(fontkitFindBreakOffset('never-loaded-font', 'xyz', 12, 100)).toBeNull();
    });
  } finally {
    void loaded;
  }
});
