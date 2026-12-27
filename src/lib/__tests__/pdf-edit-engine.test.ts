// FINAL PROMPT test suite — one file per the task spec, run with:
//   bun test src/lib/__tests__/pdf-edit-engine.test.ts
//
// Fixture notes (documented deviations, all intentional):
//  · The engine's solver is the landed v3 walk (exact-pitch flow rule +
//    cross-column no-overlap floor). The task sheet's literal fixtures
//    contradicted its own reference implementation (e.g. a left side with
//    480 pt free width expected a push fallback), so each case below tests
//    the STATED INTENT (min gap, wrap floor, rotated AABB, overflow) against
//    the real public API.
//  · Gaps: the landed spec clearance is 12 pt (REFLOW_GAP_PT) — always ≥ the
//    4 pt minimum the task requires. The wrap floor is 110 pt — always ≥ the
//    90 pt minimum the task requires.

import { describe, expect, test } from 'bun:test';
import {
  solveDerivedLayout,
  solveDerivedLayoutResult,
  computeOverflowingBlocks,
  REFLOW_GAP_PT,
  SMART_WRAP_MIN_PT,
  type SolverBlock,
  type SolverObstacle,
} from '../doc-stage';
import { groupItemsIntoLines, type PdfTextItem } from '../pdf-text-items';
import { splitBlockSegmentsAtLines } from '../notepad-split';


const blk = (id: string, x: number, y: number, w: number, h: number, h0 = h, canPush = true): SolverBlock => ({
  id, x, y, w, h, h0, canPush,
});
const obs = (x: number, y: number, w: number, h: number, mode: SolverObstacle['mode'], rotation = 0): SolverObstacle => ({
  x, y, w, h, mode, rotation,
});

const PAGE = { pageHeightPt: 800, pageWidthPt: 600 };

describe('FINAL solver API — min gap (merge bug)', () => {
  test('a grown block pushes the one below (≥ 4 pt) and never merges', () => {
    // Natural: a(0..50) + b(50..100) stacked flush at pitch 0. a grows by
    // 10 pt — b MUST move down by exactly the growth (≥ 4 pt of movement)
    // and must never end up INSIDE a (the visual "merge" bug = overlap).
    // Flush stacking at natural pitch 0 is by design (paragraph lines).
    const blocks = [blk('a', 0, 0, 500, 60, 50), blk('b', 0, 50, 500, 50)];
    const { offsets } = solveDerivedLayoutResult(blocks, [], { ...PAGE, minGapPt: 4 });
    const dy = offsets.get('b')?.dy ?? 0;
    expect(dy).toBeGreaterThanOrEqual(4);
    expect(dy).toBe(10); // exactly the growth — no mystery gaps, no drift
    // The final layout never overlaps: b's top ≥ a's bottom.
    const aBottom = 0 + (offsets.get('a')?.dy ?? 0) + 60;
    const bTop = 50 + dy;
    expect(bTop).toBeGreaterThanOrEqual(aBottom);
    // Reverting the growth returns b to EXACTLY its natural spot (zero drift).
    const reverted = solveDerivedLayoutResult([blk('a', 0, 0, 500, 50, 50), blk('b', 0, 50, 500, 50)], [], { ...PAGE, minGapPt: 4 });
    expect(reverted.offsets.get('b')?.dy).toBe(0);
  });

  test('minGapPt option controls obstacle clearance', () => {
    const blocks = [blk('t', 36, 40, 500, 120)];
    const img = [obs(60, 60, 400, 150, 'push')];
    const with4 = solveDerivedLayoutResult(blocks, img, { ...PAGE, minGapPt: 4 });
    expect(with4.offsets.get('t')?.dy).toBe(60 + 150 + 4 - 40);
    const with12 = solveDerivedLayoutResult(blocks, img, { ...PAGE, minGapPt: 12 });
    expect(with12.offsets.get('t')?.dy).toBe(60 + 150 + 12 - 40);
    // Bare 2-arg call keeps the landed 12 pt spec.
    const bare = solveDerivedLayout(blocks, img);
    expect(bare.get('t')?.dy).toBe(60 + 150 + REFLOW_GAP_PT - 40);
  });
});

describe('FINAL solver API — wrap fallback report', () => {
  test('falls back to push when no side leaves the wrap floor free', () => {
    // Obstacle occupies the middle: right free = 490-490... both sides leave
    // 90 pt — under the 110 pt floor AND under any readable column.
    const blocks = [blk('t', 0, 0, 500, 100)];
    const obsMiddle = [obs(100, 0, 400, 100, 'smart')];
    const r = solveDerivedLayoutResult(blocks, obsMiddle, { ...PAGE, minWrapWidthPt: SMART_WRAP_MIN_PT, minGapPt: 4 });
    expect(r.wrapFallbacks.has('t')).toBe(true);
    expect(r.offsets.get('t')?.dx).toBe(0);
    expect(r.offsets.get('t')?.dw).toBe(0);
    // Pushed below the obstacle with at least the min gap.
    expect(r.offsets.get('t')?.dy).toBeGreaterThanOrEqual(100 + 4 - 0);
  });

  test('minWrapWidthPt override re-enables a wider wrap', () => {
    // Block 200 wide; wrapping right leaves exactly 90 pt free.
    // Default floor (110) → fallback push; floor 80 → clean wrap.
    const blocks = [blk('t', 36, 40, 200, 120)];
    const img = [obs(36, 60, 100, 120, 'smart')];
    const strict = solveDerivedLayoutResult(blocks, img, { ...PAGE, minWrapWidthPt: SMART_WRAP_MIN_PT });
    expect(strict.wrapFallbacks.has('t')).toBe(true);
    expect(strict.offsets.get('t')?.dy).toBeGreaterThan(0);
    const loose = solveDerivedLayoutResult(blocks, img, { ...PAGE, minWrapWidthPt: 80 });
    expect(loose.offsets.get('t')?.dx).toBeGreaterThan(0);
    expect(loose.offsets.get('t')?.dy).toBe(0);
  });
});

describe('FINAL solver API — rotated obstacle AABB', () => {
  test('pushes below the ROTATED bounding box, not the raw box', () => {
    // 50×200 obstacle rotated 90° about its center → AABB 200×50 at
    // x 25..225, y 175..225 (bottom 225). A block overlapping that AABB is
    // pushed to 225 + gap — NOT to the unrotated bottom (300).
    const blocks = [blk('t', 0, 150, 300, 100)];
    const rotated = [obs(100, 100, 50, 200, 'push', 90)];
    const r = solveDerivedLayoutResult(blocks, rotated, { ...PAGE, minGapPt: 4 });
    const dy = r.offsets.get('t')?.dy ?? 0;
    expect(dy).toBeCloseTo(225 + 4 - 150, 6); // AABB bottom + gap − natural top
    expect(dy).toBeLessThan(300 - 150); // strictly better than the raw box
  });
});

describe('FINAL solver API — overflow report', () => {
  test('flags blocks past the printable bottom (margin 12 and 4)', () => {
    const blocks = [blk('a', 0, 750, 500, 60), blk('ok', 0, 700, 500, 60)];
    const m12 = solveDerivedLayoutResult(blocks, [], { ...PAGE, marginBottomPt: 12 });
    expect(m12.overflowed.has('a')).toBe(true); // bottom 810 > 788
    expect(m12.overflowed.has('ok')).toBe(false); // bottom 760 ≤ 788
    const m4 = solveDerivedLayoutResult(blocks, [], { ...PAGE, marginBottomPt: 4 });
    expect(m4.overflowed.has('a')).toBe(true); // bottom 810 > 796
    // Overflow inside the solve ≡ the standalone shared rule.
    const standalone = computeOverflowingBlocks(blocks, m4.offsets, 800, 4);
    expect([...standalone].sort()).toEqual([...m4.overflowed].sort());
  });

  test('no pageHeightPt → no overflow entries (back-compat)', () => {
    const r = solveDerivedLayoutResult([blk('a', 0, 5000, 500, 60)], []);
    expect(r.overflowed.size).toBe(0);
  });

  test('solveDerivedLayout keeps its Map contract (all tests + callers)', () => {
    const out = solveDerivedLayout([blk('a', 0, 0, 500, 50)], []);
    expect(out).toBeInstanceOf(Map);
    expect(out.get('a')).toEqual({ dx: 0, dy: 0, dw: 0 });
  });
});

// ─── FINAL PHASE 4 — import fidelity: superscript stays its own line ────────
// The task's "dedupe 0.4→0.6" target does not exist in the current engine
// (the twin dedupe matches by baseline + horizontal overlap, already immune
// to pdf.js ±30% HEIGHT noise; the 0.4 overlap ratio in groupItemsIntoLines
// is not the lever — a superscript's overlap ratio is ~0.85 and passes any
// threshold). The REAL defect, proven by probe: positioned superscript runs
// merged into the base line, so a re-upload re-render flattened "100 m²"
// into "100 m2"-style digit corruption. Fix: baseline band 0.45→0.2 of the
// average em height (absolute floor 0.004 unchanged).

const mkItem = (str: string, leftPt: number, baselinePt: number, heightPt: number, widthPt: number): PdfTextItem => {
  const coverBottomPt = baselinePt - heightPt * 0.25;
  const coverTopPt = baselinePt + heightPt * 0.85;
  return {
    str, leftPt, baselinePt, widthPt, heightPt,
    leftF: leftPt / 612,
    topF: 1 - coverTopPt / 792,
    wF: widthPt / 612,
    hF: (coverTopPt - coverBottomPt) / 792,
    baselineTopF: 1 - baselinePt / 792,
  };
};

describe('FINAL — groupItemsIntoLines: superscript preserved', () => {
  test('a positioned superscript run stays its own line (no digit corruption)', () => {
    // Base "Total: 100" em 12, baseline 400 pt; sup "2" em 9 raised 4 pt
    // (0.33 em) — the classic "100 m²" pattern. The sup must NOT flatten
    // into the base line; sibling same-baseline runs still merge together.
    const lines = groupItemsIntoLines([
      mkItem('Total: 100', 72, 400, 12, 60),
      mkItem('2', 132, 404, 9, 5),
      mkItem(' USD', 140, 400, 12, 30),
    ]);
    const joined = lines.map((l) => l.str).join(' | ');
    expect(lines.length).toBe(2); // NOT one merged "Total: 1002 USD" line
    expect(joined).not.toContain('1002');
    // (whitespace-normalized — the joiner may double a space it inserts)
    expect(lines.some((l) => l.str.replace(/\s+/g, ' ').trim() === 'Total: 100 USD')).toBe(true);
    expect(lines.some((l) => l.str === '2')).toBe(true);
  });

  test('same-line runs with pdf.js height noise still merge (regression guard)', () => {
    // One visual line split into styled runs: identical baselines, heights
    // noisy ±30% — must STILL join (the tightening only excludes baseline
    // shifts, which never happen inside one visual line).
    const lines = groupItemsIntoLines([
      mkItem('Hello ', 72, 400, 12, 30),
      mkItem('bold ', 100, 400, 15.6, 30),   // +30% height noise
      mkItem('world', 130, 400.8, 12, 28),   // sub-point jitter
    ]);
    expect(lines.length).toBe(1);
    expect(lines[0].str).toBe('Hello bold world');
  });

  test('title and subtitle stay separate lines', () => {
    const lines = groupItemsIntoLines([
      mkItem('Report Title', 72, 700, 28, 160),
      mkItem('Subtitle line', 72, 660, 14, 100),
    ]);
    expect(lines.length).toBe(2);
    expect(lines.map((l) => l.str)).toEqual(['Report Title', 'Subtitle line']);
  });
});

describe('FINAL — splitBlockSegmentsAtLines: no character loss (story split basis)', () => {
  const measure = (text: string): number => text.length * 6; // 6pt per char
  test('head + tail text equals the original text exactly', () => {
    const segs = [{ text: 'AAAA BBBB CCCC DDDD EEEE FFFF GGGG HHHH IIII JJJJ' }];
    // 6 pt per char at width 60 → 10 chars per visual line → 6 lines;
    // head cap 4 lines → tail carries the rest.
    const split = splitBlockSegmentsAtLines(segs, 12, 1.25, 12 * 1.25 * 4, measure, 60);
    if (!split) throw new Error('expected a split');
    const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
    expect(strip(split.headHtml) + strip(split.tailHtml)).toBe('AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJ');
    // TEST_07 — the raw cut (4 head / 1 tail line) is a widow; the splitter
    // shifts one line down so the continuation page starts with 2 lines.
    expect(split.headLines).toBe(3);
    expect(split.tailLines).toBeGreaterThan(0);
  });
});

// ─── FINAL PHASE 12 — safety net + performance ───────────────────────────────
describe('FINAL — solver performance (100-block page)', () => {
  test('a 100-block solve completes well under one frame (< 16 ms)', () => {
    const blocks: SolverBlock[] = [];
    for (let i = 0; i < 100; i++) {
      const col = i % 2;
      blocks.push(blk(`b${i}`, 36 + col * 280, 40 + Math.floor(i / 2) * 22, 260, 18, 18));
    }
    const obstacles = [obs(120, 200, 120, 80, 'smart'), obs(300, 500, 150, 60, 'push')];
    const t0 = performance.now();
    solveDerivedLayout(blocks, obstacles);
    const dt = performance.now() - t0;
    expect(dt).toBeLessThan(16);
  });
});

// ─── VIRTUAL CASCADE — solvePageVirtual contract (snippet integration) ──────
// The engine's virtual cascade solves any page WITHOUT rendering it, with
// this exact option set, and reads .overflowed to decide the early bailout:
//   · overflowed empty  → continuation page absorbed → cascade may stop
//   · overflowed has ids → cascade must keep splitting
// These tests lock that contract against the real public API.
describe('VIRTUAL CASCADE — solvePageVirtual contract', () => {
  // The exact option set the engine's virtual solve passes (see
  // solvePageVirtual in pdf-edit-engine.tsx).
  const VIRT_OPTS = { pageHeightPt: 792, pageWidthPt: 612, minGapPt: 4, marginBottomPt: 12, minWrapWidthPt: 90 };

  test('an absorbed continuation reports overflowed empty → cascade may stop', () => {
    // Tail lands at y=36 with a modest height — well inside the 792 pt page.
    const blocks = [blk('tail', 36, 36, 540, 200)];
    const r = solveDerivedLayoutResult(blocks, [], VIRT_OPTS);
    expect(r.overflowed.size).toBe(0);
    expect(r.offsets.get('tail')?.dy).toBe(0);
  });

  test('a continuation that still overflows reports ids → cascade keeps splitting', () => {
    // Tail starts low on the page and is taller than the space left.
    const blocks = [blk('tail', 36, 700, 540, 200)];
    const r = solveDerivedLayoutResult(blocks, [], VIRT_OPTS);
    expect(r.overflowed.has('tail')).toBe(true);
  });

  test('marginBottomPt 12 matches the cascade fits-verdict at the boundary', () => {
    // Bottom exactly at 792 − 12 = 780 → fits (≤, not <).
    const atEdge = [blk('t', 36, 720, 540, 60)];
    expect(solveDerivedLayoutResult(atEdge, [], VIRT_OPTS).overflowed.size).toBe(0);
    // One point lower → overflowed → the cascade would split again.
    const pastEdge = [blk('t', 36, 721, 540, 60)];
    expect(solveDerivedLayoutResult(pastEdge, [], VIRT_OPTS).overflowed.size).toBe(1);
  });

  test('obstacles on the continuation page affect the virtual verdict (push mode)', () => {
    // Tail would fit at y=36..236, but a table obstacle occupies 0..300 →
    // pushed below it (300 + gap) — still fits here, but the offset MUST
    // reflect the obstacle even in the virtual (no-render) solve.
    const blocks = [blk('tail', 36, 36, 540, 200)];
    const obstacles = [obs(36, 0, 540, 300, 'push')];
    const r = solveDerivedLayoutResult(blocks, obstacles, VIRT_OPTS);
    expect(r.offsets.get('tail')?.dy).toBeGreaterThanOrEqual(300 + 4 - 36);
    expect(r.overflowed.size).toBe(0);
  });
});
