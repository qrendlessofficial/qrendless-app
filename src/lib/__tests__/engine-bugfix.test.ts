// Regression tests for the PdfEditEngine bug-fix round.
//
// Proves — with the REAL production functions (no mocks, no copies):
//   1. Bug claim "blocks merge visually" cannot happen: typing in a top
//      block pushes the block below by EXACTLY the growth and never creates
//      a vertical overlap (min-gap/pitch behavior of solveDerivedLayout).
//   2. Bug claim "images squeeze text into 20 pt columns" cannot happen:
//      the smart-wrap floor (SMART_WRAP_MIN_PT) degrades to a clean
//      push-below instead of wrapping into an unreadable sliver.
//   3. Rotated images use their AABB — text never overlaps them.
//   4. computeOverflowingBlocks flags exactly the blocks the export's
//      bottom-overflow warning would flag (one shared rule).
//   5. splitTableRows edge behavior for the reflow continuation.
//
// Run with: bun test src/lib/__tests__/engine-bugfix.test.ts

import { describe, expect, test } from 'bun:test';
import {
  computeOverflowingBlocks, solveDerivedLayout, splitTableRows,
  SMART_WRAP_MIN_PT,
  type SolverBlock, type SolverObstacle, type SolverOffset,
} from '../doc-stage';

const blk = (id: string, x: number, y: number, w: number, h: number, h0 = h, canPush = true): SolverBlock => ({
  id, x, y, w, h, h0, canPush,
});
const obs = (x: number, y: number, w: number, h: number, mode: SolverObstacle['mode'], rotation = 0): SolverObstacle => ({
  x, y, w, h, mode, rotation,
});

/** Rect of a block AFTER the solve (final on-screen geometry, pt). */
const finalRect = (b: SolverBlock, offsets: Map<string, SolverOffset>) => {
  const o = offsets.get(b.id) ?? { dx: 0, dy: 0, dw: 0 };
  return { left: b.x + o.dx, top: b.y + o.dy, right: b.x + o.dx + b.w + o.dw, bottom: b.y + o.dy + b.h, w: b.w + o.dw };
};

describe('no-merge regression — typed text pushes, never merges', () => {
  test('typing 10 lines into the top block pushes the bottom block cleanly with the original gap preserved', () => {
    // Two stacked blocks: gap between them is 12 pt (A bottom 100, B top 112).
    const a = blk('a', 36, 40, 500, 60);
    const b = blk('b', 36, 112, 500, 80);
    // "Type 10 lines": a grows from 60 pt to 60 + 10 * 15.5 = 215 pt.
    const grown = { ...a, h: 215 };
    const out = solveDerivedLayout([grown, b], []);
    const ra = finalRect(grown, out);
    const rb = finalRect(b, out);
    // No vertical overlap (the definition of "merged visually").
    expect(rb.top).toBeGreaterThanOrEqual(ra.bottom);
    // The ORIGINAL 12 pt pitch is preserved exactly — the push equals growth.
    expect(rb.top - ra.bottom).toBeCloseTo(12, 6);
    // And the top block itself never moved.
    expect(out.get('a')?.dy ?? 0).toBe(0);
  });

  test('a 30-line paste pushes EVERY block below with no overlap anywhere', () => {
    // h0 = 60 (the imported baseline), h = 60 + 30 * 15.5 (30 typed lines).
    const grown = blk('a', 36, 40, 500, 60 + 30 * 15.5, 60);
    const b = blk('b', 36, 112, 500, 80);
    const c = blk('c', 36, 204, 500, 50);
    const out = solveDerivedLayout([grown, b, c], []);
    const ra = finalRect(grown, out);
    const rb = finalRect(b, out);
    const rc = finalRect(c, out);
    expect(rb.top).toBeGreaterThanOrEqual(ra.bottom);
    expect(rc.top).toBeGreaterThanOrEqual(rb.bottom);
  });

  test('side-by-side blocks never push each other when one grows (no false merge)', () => {
    const left = { ...blk('L', 36, 40, 240, 100), h: 300 };
    const right = blk('R', 300, 40, 240, 100);
    const out = solveDerivedLayout([left, right], []);
    expect(out.get('R')?.dy ?? 0).toBe(0);
    expect(out.get('R')?.dx ?? 0).toBe(0);
  });
});

describe('image wrap floor — text never squeezed into an unreadable column', () => {
  test('a wide image degrades to push-below instead of wrapping into a sliver', () => {
    const text = blk('t', 36, 40, 500, 120);
    // Image over most of the block's width: wrapping would leave 90 pt.
    const img = obs(36, 60, 400, 120, 'smart');
    const out = solveDerivedLayout([text], [img]);
    const o = out.get('t')!;
    // Either NOT wrapped at all (clean push below)...
    if (o.dx === 0 && o.dw === 0) {
      expect(40 + o.dy).toBeGreaterThanOrEqual(img.y + img.h + 12);
    } else {
      // ...or wrapped with at least the floor width remaining.
      expect(500 + o.dw).toBeGreaterThanOrEqual(Math.max(0.45 * 500, SMART_WRAP_MIN_PT) - 0.001);
    }
  });

  test('a narrow 50 pt image wraps without violating the floor', () => {
    const text = blk('t', 36, 40, 500, 120);
    const img = obs(36, 60, 50, 120, 'smart');
    const out = solveDerivedLayout([text], [img]);
    const o = out.get('t')!;
    // Wrapped beside the small image (or pushed — both are safe), but the
    // resulting column is never narrower than the floor.
    if (o.dx !== 0) {
      expect(500 + o.dw).toBeGreaterThanOrEqual(Math.max(0.45 * 500, SMART_WRAP_MIN_PT) - 0.001);
    }
  });
});

describe('rotated images — text does not overlap the rotated box', () => {
  test('a 50×200 image rotated 90° becomes a 200×50 AABB and text clears it', () => {
    // AABB of 50×200 rotated 90° about its center (125, 200):
    // w = 200, h = 50 → spans x[25, 225], y[175, 225]. The UNROTATED box
    // spans x[100,150], y[100,300] — a text row that only hits the ROTATED
    // footprint must be resolved against the AABB, not the raw box.
    const text = blk('t', 30, 190, 300, 50); // overlaps y[175,225] × x[25,225]
    const img = obs(100, 100, 50, 200, 'push', 90);
    const out = solveDerivedLayout([text], [img]);
    const r = finalRect(text, out);
    // Pushed below the AABB bottom (225) + gap (12) → top ≥ 237.
    expect(r.top).toBeGreaterThanOrEqual(225 + 12 - 0.5);
    // And the final rect does not intersect the AABB.
    const overlap = r.top < 225 && r.bottom > 175 && r.left < 225 && r.right > 25;
    expect(overlap).toBe(false);
  });

  test('an unrotated push image keeps its raw box (control)', () => {
    const text = blk('t', 30, 190, 300, 50);
    const img = obs(100, 100, 50, 200, 'push');
    const out = solveDerivedLayout([text], [img]);
    const r = finalRect(text, out);
    // Unrotated box spans y[100,300] → push to 312.
    expect(r.top).toBeCloseTo(312, 1);
  });
});

describe('computeOverflowingBlocks — one shared rule for banner + export', () => {
  const H = 792;

  test('a block that fits is not flagged', () => {
    const blocks = [blk('fits', 36, 700, 500, 60)];
    const out = computeOverflowingBlocks(blocks, new Map(), H, 4);
    expect(out.size).toBe(0);
  });

  test('a block whose natural bottom crosses the limit is flagged', () => {
    const blocks = [blk('tall', 36, 700, 500, 100)];
    const out = computeOverflowingBlocks(blocks, new Map(), H, 4);
    expect(out.has('tall')).toBe(true);
  });

  test('a block pushed below the limit by the solver is flagged (offset-aware)', () => {
    // Grown predecessor pushes 'b' down: b natural bottom = 780+dy — the
    // growth (700-60=640) lands b's final bottom at 780+640 = 1420 > 788.
    const grown = blk('a', 36, 40, 500, 700);
    const pushed = blk('b', 36, 712, 500, 80);
    const offsets = solveDerivedLayout([grown, pushed], []);
    const out = computeOverflowingBlocks([grown, pushed], offsets, H, 4);
    expect(out.has('b')).toBe(true);   // pushed past the limit by the growth
    expect(out.has('a')).toBe(false);  // 40 + 700 = 740 ≤ 788 — fits
  });

  test('the export margin convention (height - 4) matches the default', () => {
    const blocks = [blk('edge', 36, 786, 500, 4)]; // bottom 790 = 792 - 2 → over
    const out = computeOverflowingBlocks(blocks, new Map(), H);
    expect(out.has('edge')).toBe(true);
    const ok = computeOverflowingBlocks([blk('edge2', 36, 784, 500, 4)], new Map(), H); // bottom 788 = limit → not over
    expect(ok.size).toBe(0);
  });
});

describe('splitTableRows — reflow continuation edges', () => {
  const table = (rows: number, cols: number): { rows: number; cols: number; cells: string[] } => ({
    rows, cols, cells: Array.from({ length: rows * cols }, (_, i) => `c${i}`),
  });

  test('a tall table splits into full head rows + remainder tail rows', () => {
    const sp = splitTableRows(table(6, 3), 2);
    expect(sp?.headRows).toBe(2);
    expect(sp?.tailRows).toBe(4);
    expect(sp?.headCells.length).toBe(6);
    expect(sp?.tailCells.length).toBe(12);
    expect([...(sp?.headCells ?? []), ...(sp?.tailCells ?? [])]).toEqual(table(6, 3).cells);
  });

  test('a single-row table can never split (null)', () => {
    expect(splitTableRows(table(1, 4), 0)).toBeNull();
    expect(splitTableRows(table(1, 4), 1)).toBeNull();
  });

  test('maxRows equal to the row count means it already fits (null)', () => {
    expect(splitTableRows(table(4, 2), 4)).toBeNull();
    expect(splitTableRows(table(4, 2), 10)).toBeNull();
  });

  test('missing cells are treated as empty strings (never crashes)', () => {
    const sp = splitTableRows({ rows: 3, cols: 2 }, 1);
    expect(sp?.headCells).toEqual(['', '']);
    expect(sp?.tailCells).toEqual(['', '', '', '']);
  });
});
